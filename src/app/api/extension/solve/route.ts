import { NextRequest, NextResponse } from 'next/server';
import { getEnv } from '@/lib/env';
import { getPlanDefinition } from '@/lib/plans';
import {
    claimLicenseForInstall,
    EXTENSION_UPDATE_MESSAGE,
    getSubscriptionByLicenseKey,
    LICENSE_IN_USE_MESSAGE,
    parseInstallId,
    isSubscriptionActive,
    recordSolveModel,
    refundSolve,
    reserveSolve,
    type SubscriptionRecord,
} from '@/lib/subscriptions';
import { checkSlidingWindowRateLimit, extractClientIp } from '@/lib/tools/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MODELS = [
    'gemini-3.8-flash',
    'gemini-3.7-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-flash-lite-latest',
];

const REQUEST_TIMEOUT_MS = 90_000;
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

function isAllowedOrigin(origin: string | null): boolean {
    if (!origin) return true;
    if (origin.startsWith('chrome-extension://')) return true;
    if (origin === 'https://www.examghost.com' || origin === 'https://examghost.com') return true;
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
    return false;
}

function corsHeaders(origin: string | null): Record<string, string> {
    const headers: Record<string, string> = {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        Vary: 'Origin',
    };
    if (origin && isAllowedOrigin(origin)) {
        headers['Access-Control-Allow-Origin'] = origin;
    }
    return headers;
}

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
    generationConfig: Record<string, unknown>
): Promise<unknown> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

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
        };
        const rawText = (data.candidates?.[0]?.content?.parts || [])
            .filter((p) => !p.thought && typeof p.text === 'string')
            .map((p) => p.text as string)
            .join('');

        if (!rawText) {
            throw new Error('No response from AI model');
        }

        return parseModelJson(rawText);
    } finally {
        clearTimeout(timer);
    }
}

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

export async function OPTIONS(req: NextRequest) {
    const origin = req.headers.get('origin');
    if (!isAllowedOrigin(origin)) {
        return new NextResponse(null, { status: 403 });
    }
    return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(req: NextRequest) {
    const origin = req.headers.get('origin');
    const headers = corsHeaders(origin);

    if (!isAllowedOrigin(origin)) {
        return NextResponse.json({ ok: false, error: 'Origin not allowed.' }, { status: 403, headers });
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

    // The plan comes from the database. Nothing the client says about its own plan is trusted.
    const licenseKey = typeof body.licenseKey === 'string' ? body.licenseKey.trim().toUpperCase() : '';
    let subscription: SubscriptionRecord | null = null;
    if (licenseKey) {
        try {
            subscription = await getSubscriptionByLicenseKey(licenseKey);
        } catch (err) {
            console.error('License lookup failed:', err);
            return NextResponse.json(
                { ok: false, error: 'Could not check your license. Please try again.' },
                { status: 503, headers }
            );
        }
        if (!isSubscriptionActive(subscription)) {
            return NextResponse.json(
                {
                    ok: false,
                    code: 'LICENSE_INVALID',
                    error: 'This license key is not valid or the plan is no longer active. Check your dashboard.',
                },
                { status: 403, headers }
            );
        }

        // A paid solve is only served to the installation the key is locked to.
        const installId = parseInstallId(body.installId);
        if (!installId) {
            return NextResponse.json({ ok: false, error: EXTENSION_UPDATE_MESSAGE }, { status: 426, headers });
        }
        let claimed = false;
        try {
            claimed = await claimLicenseForInstall(subscription!.id, installId);
        } catch (err) {
            console.error('License binding failed:', err);
            return NextResponse.json(
                { ok: false, error: 'Could not check your license. Please try again.' },
                { status: 503, headers }
            );
        }
        if (!claimed) {
            return NextResponse.json(
                { ok: false, code: 'LICENSE_IN_USE', error: LICENSE_IN_USE_MESSAGE },
                { status: 409, headers }
            );
        }
    }

    const plan = getPlanDefinition(subscription?.plan);
    const reservation = await reserveSolve({ ip, subscription, dailyLimit: plan.dailyLimit });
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

    const succeed = async (model: string, result: unknown) => {
        await recordSolveModel(reservation.usageId, model);
        const remaining =
            plan.dailyLimit === null || reservation.usedToday === null
                ? null
                : Math.max(0, plan.dailyLimit - reservation.usedToday);
        return NextResponse.json({ ok: true, model, result, plan: plan.id, remaining }, { status: 200, headers });
    };

    let lastError: (Error & { status?: number }) | null = null;
    for (const model of MODELS) {
        try {
            const result = await requestOnce(
                model,
                apiKey,
                parts,
                buildGenerationConfig({ schema, thinkingBudget }, false)
            );
            return await succeed(model, result);
        } catch (err) {
            lastError = err as Error & { status?: number };
            if (lastError.status === 400) {
                try {
                    const result = await requestOnce(model, apiKey, parts, buildGenerationConfig({}, true));
                    return await succeed(model, result);
                } catch (retryErr) {
                    lastError = retryErr as Error & { status?: number };
                }
            }
        }
    }

    // Only successful answers count against the allowance.
    await refundSolve(reservation.usageId);

    const status = lastError?.status && lastError.status >= 400 && lastError.status < 600 ? lastError.status : 502;
    return NextResponse.json(
        { ok: false, error: lastError?.message || 'Failed to get a response from the Gemini API.' },
        { status, headers }
    );
}
