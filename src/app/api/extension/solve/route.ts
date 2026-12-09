import { NextRequest, NextResponse } from 'next/server';
import { getEnv } from '@/lib/env';
import {
    getActivePlan,
    getBearerToken,
    getExtensionUser,
    SIGN_IN_REQUIRED_MESSAGE,
    SIGNED_OUT_MESSAGE,
    type ExtensionUser,
} from '@/lib/extension-auth';
import { corsHeaders, isAllowedOrigin, preflight } from '@/lib/extension-http';
import { logAiUsage, parseUsage, type TokenUsage } from '@/lib/ai-usage';
import { getPlanDefinition, type PlanId } from '@/lib/plans';
import { raceModels } from '@/lib/race-models';
import { recordSolveModel, refundSolve, reserveSolve } from '@/lib/subscriptions';
import { checkSlidingWindowRateLimit, extractClientIp } from '@/lib/tools/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Strongest first. The second one is a fast model, so it can step in when the first is slow.
const MODELS = [
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.7-flash',
    'gemini-3.1-flash-lite',
    'gemini-flash-lite-latest',
];

const REQUEST_TIMEOUT_MS = 90_000;
// The strongest models are sometimes very slow (30 to 70 seconds). After this long without an
// answer, the next model starts too, and the first answer wins. Lower it for speed, raise it for accuracy.
const HEDGE_MS = 7_000;
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 MB (supports snipped screenshot base64)
const MAX_PARTS = 10;

interface TextPart {
    text: string;
}

interface InlineDataPart {
    inlineData: {
        mimeType: string;
        data: string;
    };
}

type GeminiPart = TextPart | InlineDataPart;

function getGeminiApiKey(): string {
    try {
        const cfKey = getEnv().GEMINI_API_KEY?.trim();
        if (cfKey) return cfKey;
    } catch {
        // Fallback to process.env outside Cloudflare runtime
    }
    return process.env.GEMINI_API_KEY?.trim() || '';
}

function buildGenerationConfig(
    opts: { schema?: Record<string, unknown>; thinkingBudget?: number },
    minimal: boolean
): Record<string, unknown> {
    if (minimal) {
        return { temperature: 0.2, responseMimeType: 'application/json' };
    }
    const config: Record<string, unknown> = { responseMimeType: 'application/json' };
    if (opts.schema) config.responseSchema = opts.schema;
    if (typeof opts.thinkingBudget === 'number' && opts.thinkingBudget > 0) {
        config.thinkingConfig = { thinkingBudget: opts.thinkingBudget };
    }
    return config;
}

function parseModelJson(rawText: string): unknown {
    const clean = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    try {
        return JSON.parse(clean);
    } catch (err) {
        const start = clean.indexOf('{');
        const end = clean.lastIndexOf('}');
        if (start !== -1 && end > start) {
            return JSON.parse(clean.slice(start, end + 1));
        }
        throw err;
    }
}

async function requestOnce(
    model: string,
    apiKey: string,
    parts: GeminiPart[],
    generationConfig: Record<string, unknown>,
    cancel?: AbortSignal
): Promise<{ value: unknown; usage: TokenUsage }> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    cancel?.addEventListener('abort', () => controller.abort(), { once: true });

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts }], generationConfig }),
            signal: controller.signal,
        });

        if (!response.ok) {
            const errJson = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
            const err = new Error(errJson.error?.message || `API error ${response.status}`) as Error & {
                status?: number;
            };
            err.status = response.status;
            throw err;
        }

        const data = (await response.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ thought?: boolean; text?: string }> } }>;
            usageMetadata?: unknown;
        };
        const rawText = (data.candidates?.[0]?.content?.parts || [])
            .filter((p) => !p.thought && typeof p.text === 'string')
            .map((p) => p.text as string)
            .join('');

        if (!rawText) {
            throw new Error('No response from AI model');
        }

        return { value: parseModelJson(rawText), usage: parseUsage(data.usageMetadata) };
    } finally {
        clearTimeout(timer);
    }
}

type ModelError = Error & { status?: number };

function validateParts(rawParts: unknown): GeminiPart[] | null {
    if (!Array.isArray(rawParts) || rawParts.length === 0 || rawParts.length > MAX_PARTS) {
        return null;
    }

    const validated: GeminiPart[] = [];
    for (const part of rawParts) {
        if (!part || typeof part !== 'object' || Array.isArray(part)) return null;
        const p = part as Record<string, unknown>;
        if (typeof p.text === 'string' && p.text.length > 0) {
            validated.push({ text: p.text });
        } else if (p.inlineData && typeof p.inlineData === 'object' && !Array.isArray(p.inlineData)) {
            const inline = p.inlineData as Record<string, unknown>;
            if (
                typeof inline.mimeType === 'string' &&
                inline.mimeType.startsWith('image/') &&
                typeof inline.data === 'string' &&
                inline.data.length > 0
            ) {
                validated.push({ inlineData: { mimeType: inline.mimeType, data: inline.data } });
            } else {
                return null;
            }
        } else {
            return null;
        }
    }
    return validated;
}

export const OPTIONS = preflight;

export async function POST(req: NextRequest) {
    const origin = req.headers.get('origin');
    const headers = corsHeaders(origin);

    if (!isAllowedOrigin(origin)) {
        return NextResponse.json({ ok: false, error: 'Origin not allowed.' }, { status: 403, headers });
    }

    // Every solve needs a signed-in account. This is checked here, not trusted to the extension.
    const token = getBearerToken(req.headers);
    if (!token) {
        return NextResponse.json(
            { ok: false, code: 'SIGN_IN_REQUIRED', error: SIGN_IN_REQUIRED_MESSAGE },
            { status: 401, headers }
        );
    }
    let user: ExtensionUser | null;
    let planId: PlanId;
    try {
        user = await getExtensionUser(token);
        if (!user) {
            return NextResponse.json(
                { ok: false, code: 'SIGNED_OUT', error: SIGNED_OUT_MESSAGE },
                { status: 401, headers }
            );
        }
        planId = await getActivePlan(user);
    } catch (err) {
        console.error('Extension sign-in check failed:', err);
        return NextResponse.json(
            { ok: false, error: 'Could not check your account. Please try again.' },
            { status: 503, headers }
        );
    }

    const apiKey = getGeminiApiKey();
    if (!apiKey) {
        return NextResponse.json(
            { ok: false, error: 'AI service unavailable: missing server GEMINI_API_KEY.' },
            { status: 503, headers }
        );
    }

    const ip = extractClientIp(req.headers);
    const rate = checkSlidingWindowRateLimit(ip);
    if (!rate.allowed) {
        return NextResponse.json(
            { ok: false, error: 'Rate limit exceeded. Please wait a moment and try again.' },
            {
                status: 429,
                headers: {
                    ...headers,
                    'Retry-After': String(rate.retryAfterSeconds),
                },
            }
        );
    }

    const contentLength = Number(req.headers.get('content-length') || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
        return NextResponse.json(
            { ok: false, error: 'Request payload too large.' },
            { status: 413, headers }
        );
    }

    let body: Record<string, unknown>;
    try {
        const rawText = await req.text();
        if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
            return NextResponse.json(
                { ok: false, error: 'Request payload too large.' },
                { status: 413, headers }
            );
        }
        const parsed = JSON.parse(rawText) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400, headers });
        }
        body = parsed as Record<string, unknown>;
    } catch {
        return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400, headers });
    }

    const parts = validateParts(body.parts);
    if (!parts) {
        return NextResponse.json(
            { ok: false, error: 'Field "parts" must be a non-empty array of text or image parts.' },
            { status: 400, headers }
        );
    }

    const schema =
        body.schema && typeof body.schema === 'object' && !Array.isArray(body.schema)
            ? (body.schema as Record<string, unknown>)
            : undefined;
    const thinkingBudget =
        typeof body.thinkingBudget === 'number' && Number.isFinite(body.thinkingBudget)
            ? body.thinkingBudget
            : undefined;

    const plan = getPlanDefinition(planId);
    const reservation = await reserveSolve({ ip, user, plan: plan.id, dailyLimit: plan.dailyLimit });
    if (!reservation.allowed) {
        return NextResponse.json(
            {
                ok: false,
                code: 'DAILY_LIMIT_REACHED',
                error: `Daily limit reached: the free plan includes ${plan.dailyLimit} solves a day.`,
                pricingUrl: 'https://www.examghost.com/#pricing',
            },
            { status: 429, headers }
        );
    }

    const account: ExtensionUser = user;
    const succeed = async (model: string, result: unknown, usage: TokenUsage) => {
        await Promise.all([
            recordSolveModel(reservation.usageId, model),
            logAiUsage({ user: account, model, usage }),
        ]);
        const remaining =
            plan.dailyLimit === null || reservation.usedToday === null
                ? null
                : Math.max(0, plan.dailyLimit - reservation.usedToday);
        return NextResponse.json({ ok: true, model, result, plan: plan.id, remaining }, { status: 200, headers });
    };

    let answer: { model: string; result: unknown } | null = null;
    let lastError: ModelError | null = null;
    try {
        answer = await raceModels(MODELS, HEDGE_MS, async (model, signal) => {
            try {
                return await requestOnce(model, apiKey, parts, buildGenerationConfig({ schema, thinkingBudget }, false), signal);
            } catch (err) {
                // 400 usually means this model doesn't accept thinkingConfig/responseSchema: retry it plainly.
                if ((err as ModelError).status === 400) {
                    return await requestOnce(model, apiKey, parts, buildGenerationConfig({}, true), signal);
                }
                throw err;
            }
        });
    } catch (err) {
        lastError = err as ModelError;
    }
    if (answer) {
        const { value, usage } = answer.result as { value: unknown; usage: TokenUsage };
        return await succeed(answer.model, value, usage);
    }

    // Only successful answers count against the allowance.
    await refundSolve(reservation.usageId);

    const status = lastError?.status && lastError.status >= 400 && lastError.status < 600 ? lastError.status : 502;
    return NextResponse.json(
        { ok: false, error: lastError?.message || 'Failed to get a response from the Gemini API.' },
        { status, headers }
    );
}
