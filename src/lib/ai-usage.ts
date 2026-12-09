import type { D1Database } from '@cloudflare/workers-types';
import { getEnv } from '@/lib/env';

export interface TokenUsage {
    promptTokens: number;
    outputTokens: number;
    thinkingTokens: number;
    totalTokens: number;
}

// US dollars per 1 million tokens. These are ESTIMATES: check the current Gemini price list
// (https://ai.google.dev/pricing) and edit the numbers here. Thinking tokens are billed as output.
const PRICE_PER_MILLION = {
    flash: { input: 0.3, output: 2.5 },
    lite: { input: 0.1, output: 0.4 },
} as const;

function priceFor(model: string) {
    return model.includes('lite') ? PRICE_PER_MILLION.lite : PRICE_PER_MILLION.flash;
}

/** Estimated cost in millionths of a dollar (1_000_000 = $1). */
export function estimateCostMicros(model: string, usage: TokenUsage): number {
    const price = priceFor(model);
    // dollars per million tokens × tokens = micro-dollars
    return Math.round(
        usage.promptTokens * price.input + (usage.outputTokens + usage.thinkingTokens) * price.output
    );
}

/** Reads Gemini's usageMetadata. Missing numbers count as 0. */
export function parseUsage(meta: unknown): TokenUsage {
    const m = (meta && typeof meta === 'object' ? meta : {}) as Record<string, unknown>;
    const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
    const promptTokens = n(m.promptTokenCount);
    const outputTokens = n(m.candidatesTokenCount);
    const thinkingTokens = n(m.thoughtsTokenCount);
    return {
        promptTokens,
        outputTokens,
        thinkingTokens,
        totalTokens: n(m.totalTokenCount) || promptTokens + outputTokens + thinkingTokens,
    };
}

export async function logAiUsage(input: {
    user: { id: string; email: string };
    model: string;
    usage: TokenUsage;
}): Promise<void> {
    try {
        await getEnv()
            .DB.prepare(
                `INSERT INTO "ai_usage_log"
                 ("id", "userId", "email", "model", "promptTokens", "outputTokens", "thinkingTokens", "totalTokens", "costMicros", "createdAt")
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
            )
            .bind(
                crypto.randomUUID(),
                input.user.id,
                input.user.email.toLowerCase(),
                input.model,
                input.usage.promptTokens,
                input.usage.outputTokens,
                input.usage.thinkingTokens,
                input.usage.totalTokens,
                estimateCostMicros(input.model, input.usage),
                new Date().toISOString()
            )
            .run();
    } catch (err) {
        // Never fail a solve because the log table is missing
        console.error('AI usage log failed:', err);
    }
}

export interface AiUsageTotals {
    calls: number;
    promptTokens: number;
    outputTokens: number; // answer + thinking
    totalTokens: number;
    costMicros: number;
}
export interface AiUsageByUser extends AiUsageTotals {
    userId: string | null;
    email: string | null;
    lastAt: string;
}
export interface AiUsageByModel extends AiUsageTotals {
    model: string;
}
export interface AiUsageByDay extends AiUsageTotals {
    day: string;
}
export interface AiUsageReport {
    total: AiUsageTotals;
    today: AiUsageTotals;
    last30Days: AiUsageTotals;
    byUser: AiUsageByUser[];
    byModel: AiUsageByModel[];
    byDay: AiUsageByDay[];
}

const SUMS = `COUNT(*) AS calls,
    COALESCE(SUM("promptTokens"), 0) AS promptTokens,
    COALESCE(SUM("outputTokens" + "thinkingTokens"), 0) AS outputTokens,
    COALESCE(SUM("totalTokens"), 0) AS totalTokens,
    COALESCE(SUM("costMicros"), 0) AS costMicros`;

const EMPTY: AiUsageTotals = { calls: 0, promptTokens: 0, outputTokens: 0, totalTokens: 0, costMicros: 0 };

export async function getAiUsageReport(db: D1Database): Promise<AiUsageReport> {
    const now = Date.now();
    const today = new Date(now).toISOString().slice(0, 10);
    const since30 = new Date(now - 29 * 86_400_000).toISOString().slice(0, 10);
    const totals = async (where: string, ...args: string[]) =>
        (await db
            .prepare(`SELECT ${SUMS} FROM "ai_usage_log" ${where}`)
            .bind(...args)
            .first<AiUsageTotals>()) ?? EMPTY;

    const [total, todayTotals, last30Days, byUser, byModel, byDay] = await Promise.all([
        totals(''),
        totals(`WHERE "createdAt" >= ?1`, today),
        totals(`WHERE "createdAt" >= ?1`, since30),
        db
            .prepare(
                `SELECT "userId", MAX("email") AS email, MAX("createdAt") AS lastAt, ${SUMS}
                 FROM "ai_usage_log" GROUP BY "userId" ORDER BY costMicros DESC LIMIT 300`
            )
            .all<AiUsageByUser>(),
        db
            .prepare(`SELECT "model", ${SUMS} FROM "ai_usage_log" GROUP BY "model" ORDER BY costMicros DESC`)
            .all<AiUsageByModel>(),
        db
            .prepare(
                `SELECT substr("createdAt", 1, 10) AS day, ${SUMS} FROM "ai_usage_log"
                 WHERE "createdAt" >= ?1 GROUP BY day ORDER BY day DESC`
            )
            .bind(since30)
            .all<AiUsageByDay>(),
    ]);

    return {
        total,
        today: todayTotals,
        last30Days,
        byUser: byUser.results ?? [],
        byModel: byModel.results ?? [],
        byDay: byDay.results ?? [],
    };
}
