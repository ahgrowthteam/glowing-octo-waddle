import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { OpenRouterError, runOpenRouterTool } from '@/lib/tools/openrouter';
import {
    MAX_BODY_BYTES,
    RequestValidationError,
    checkSlidingWindowRateLimit,
    extractClientIp,
    validateAiRequestPayload,
} from '@/lib/tools/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CACHE_TTL_MS = 24 * 60 * 60 * 1_000;
const CACHE_MAX_ENTRIES = 200;

interface CacheEntry {
    model: string;
    result: Record<string, unknown>;
    expiresAt: number;
}

const responseCache = new Map<string, CacheEntry>();

function buildCacheKey(tool: string, input: Record<string, unknown>): string {
    const hash = crypto
        .createHash('sha256')
        .update(`${tool}:${JSON.stringify(input)}`)
        .digest('hex');
    return hash;
}

function getCachedEntry(key: string, now: number): CacheEntry | null {
    const entry = responseCache.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
        responseCache.delete(key);
        return null;
    }
    // Refresh LRU order
    responseCache.delete(key);
    responseCache.set(key, entry);
    return entry;
}

function setCachedEntry(key: string, model: string, result: Record<string, unknown>, now: number): void {
    if (responseCache.size >= CACHE_MAX_ENTRIES) {
        const oldestKey = responseCache.keys().next().value;
        if (oldestKey) responseCache.delete(oldestKey);
    }
    responseCache.set(key, {
        model,
        result,
        expiresAt: now + CACHE_TTL_MS,
    });
}

export async function POST(req: NextRequest) {
    if (!process.env.OPENROUTER_API_KEY?.trim()) {
        return NextResponse.json(
            { ok: false, error: 'AI service unavailable.', code: 'SERVICE_UNAVAILABLE' },
            { status: 503 }
        );
    }

    const contentLengthHeader = req.headers.get('content-length');
    if (contentLengthHeader) {
        const declaredBytes = Number(contentLengthHeader);
        if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
            return NextResponse.json(
                { ok: false, error: 'Request payload exceeds 16 KB limit.', code: 'PAYLOAD_TOO_LARGE' },
                { status: 413 }
            );
        }
    }

    let rawBody: string;
    try {
        if (req.body) {
            const reader = req.body.getReader();
            const chunks: Uint8Array[] = [];
            let totalBytes = 0;
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value && value.byteLength > 0) {
                    totalBytes += value.byteLength;
                    if (totalBytes > MAX_BODY_BYTES) {
                        await reader.cancel().catch(() => undefined);
                        return NextResponse.json(
                            { ok: false, error: 'Request payload exceeds 16 KB limit.', code: 'PAYLOAD_TOO_LARGE' },
                            { status: 413 }
                        );
                    }
                    chunks.push(value);
                }
            }
            const merged = new Uint8Array(totalBytes);
            let offset = 0;
            for (const c of chunks) {
                merged.set(c, offset);
                offset += c.byteLength;
            }
            rawBody = new TextDecoder('utf-8').decode(merged);
        } else {
            rawBody = await req.text();
        }
    } catch {
        return NextResponse.json(
            { ok: false, error: 'Unable to read request body.', code: 'BAD_REQUEST' },
            { status: 400 }
        );
    }

    let validated;
    try {
        validated = validateAiRequestPayload(rawBody);
    } catch (err) {
        if (err instanceof RequestValidationError) {
            return NextResponse.json(
                { ok: false, error: err.message, code: err.code },
                { status: err.status }
            );
        }
        return NextResponse.json(
            { ok: false, error: 'Invalid request payload.', code: 'BAD_REQUEST' },
            { status: 400 }
        );
    }

    const ip = extractClientIp(req.headers);
    const rateDecision = checkSlidingWindowRateLimit(ip);
    const rateHeaders = {
        'X-RateLimit-Limit': String(rateDecision.limit),
        'X-RateLimit-Remaining': String(rateDecision.remaining),
        'X-RateLimit-Reset': String(rateDecision.resetSeconds),
    };

    if (!rateDecision.allowed) {
        return NextResponse.json(
            {
                ok: false,
                error: 'Too many requests. Please wait before trying again.',
                code: 'RATE_LIMITED',
                retryAfterSeconds: rateDecision.retryAfterSeconds,
            },
            {
                status: 429,
                headers: {
                    ...rateHeaders,
                    'Retry-After': String(rateDecision.retryAfterSeconds),
                },
            }
        );
    }

    const now = Date.now();
    const cacheKey = buildCacheKey(validated.tool, validated.input);
    const cached = getCachedEntry(cacheKey, now);
    if (cached) {
        return NextResponse.json(
            {
                ok: true,
                tool: validated.tool,
                model: cached.model,
                cached: true,
                result: cached.result,
            },
            { status: 200, headers: rateHeaders }
        );
    }

    try {
        const ai = await runOpenRouterTool(validated.tool, validated.input);
        setCachedEntry(cacheKey, ai.model, ai.result as unknown as Record<string, unknown>, now);
        return NextResponse.json(
            {
                ok: true,
                tool: validated.tool,
                model: ai.model,
                cached: false,
                result: ai.result,
            },
            { status: 200, headers: rateHeaders }
        );
    } catch (err) {
        if (err instanceof OpenRouterError) {
            return NextResponse.json(
                { ok: false, error: err.message, code: err.code },
                { status: err.status, headers: rateHeaders }
            );
        }
        return NextResponse.json(
            { ok: false, error: 'AI request failed.', code: 'UPSTREAM_AI_ERROR' },
            { status: 502, headers: rateHeaders }
        );
    }
}
