import { AI_TOOL_IDS, type AiToolId, isAiToolId } from '@/data/tools';

export const MAX_BODY_BYTES = 16_384;
export const MAX_TOTAL_INPUT_CHARS = 12_500;
export const MAX_PRIMARY_TEXT_CHARS = 8_000;

export const BURST_LIMIT = 12;
export const BURST_WINDOW_MS = 60_000;
export const SUSTAINED_LIMIT = 40;
export const SUSTAINED_WINDOW_MS = 900_000;

const MAX_TRACKED_IPS = 10_000;

interface RateLimitBucket {
    timestamps: number[];
    lastSeen: number;
}

const ipStore = new Map<string, RateLimitBucket>();

export interface RateLimitDecision {
    allowed: boolean;
    limit: number;
    remaining: number;
    retryAfterSeconds: number;
    resetSeconds: number;
}

/**
 * Extracts the client IP for sliding-window rate limiting.
 * Precedence:
 *   1. Edge-managed non-spoofable headers (`x-vercel-forwarded-for`, `cf-connecting-ip`, `x-real-ip`)
 *   2. Rightmost non-empty hop in `x-forwarded-for` (the hop appended by the trusted reverse proxy,
 *      preventing leftmost-header spoofing while preserving single-IP localhost E2E test isolation).
 */
export function extractClientIp(headers: Headers): string {
    const vercelIp = headers.get('x-vercel-forwarded-for')?.split(',').pop()?.trim();
    if (vercelIp) return vercelIp;
    const cfIp = headers.get('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp;
    const realIp = headers.get('x-real-ip')?.trim();
    if (realIp) return realIp;
    const forwarded = headers.get('x-forwarded-for');
    if (forwarded) {
        const hops = forwarded
            .split(',')
            .map((h) => h.trim())
            .filter(Boolean);
        if (hops.length > 0) {
            return hops[hops.length - 1];
        }
    }
    return '127.0.0.1';
}

function pruneExpiredBuckets(now: number): void {
    const cutoff = now - SUSTAINED_WINDOW_MS;
    for (const [ip, bucket] of ipStore.entries()) {
        const recent = bucket.timestamps.filter((ts) => ts > cutoff);
        if (recent.length === 0 || bucket.lastSeen <= cutoff) {
            ipStore.delete(ip);
        } else {
            bucket.timestamps = recent;
        }
    }
}

function ensureStoreCapacity(ip: string, now: number): void {
    if (ipStore.has(ip) || ipStore.size < MAX_TRACKED_IPS) return;
    pruneExpiredBuckets(now);
    while (ipStore.size >= MAX_TRACKED_IPS) {
        const oldestKey = ipStore.keys().next().value;
        if (oldestKey === undefined) break;
        ipStore.delete(oldestKey);
    }
}

function setIpBucket(ip: string, bucket: RateLimitBucket): void {
    ipStore.delete(ip);
    ipStore.set(ip, bucket);
}

export function checkSlidingWindowRateLimit(ip: string, now = Date.now()): RateLimitDecision {
    ensureStoreCapacity(ip, now);

    const bucket = ipStore.get(ip) ?? { timestamps: [], lastSeen: now };
    const sustainedCutoff = now - SUSTAINED_WINDOW_MS;
    const burstCutoff = now - BURST_WINDOW_MS;

    const recentSustained = bucket.timestamps.filter((ts) => ts > sustainedCutoff);
    const recentBurst = recentSustained.filter((ts) => ts > burstCutoff);

    if (recentBurst.length >= BURST_LIMIT) {
        const oldestBurst = recentBurst[0] ?? now;
        const retryAfterMs = Math.max(1_000, BURST_WINDOW_MS - (now - oldestBurst));
        const retryAfterSeconds = Math.ceil(retryAfterMs / 1_000);
        bucket.timestamps = recentSustained;
        bucket.lastSeen = now;
        setIpBucket(ip, bucket);
        return {
            allowed: false,
            limit: BURST_LIMIT,
            remaining: 0,
            retryAfterSeconds,
            resetSeconds: retryAfterSeconds,
        };
    }

    if (recentSustained.length >= SUSTAINED_LIMIT) {
        const oldestSustained = recentSustained[0] ?? now;
        const retryAfterMs = Math.max(1_000, SUSTAINED_WINDOW_MS - (now - oldestSustained));
        const retryAfterSeconds = Math.ceil(retryAfterMs / 1_000);
        bucket.timestamps = recentSustained;
        bucket.lastSeen = now;
        setIpBucket(ip, bucket);
        return {
            allowed: false,
            limit: SUSTAINED_LIMIT,
            remaining: 0,
            retryAfterSeconds,
            resetSeconds: retryAfterSeconds,
        };
    }

    recentSustained.push(now);
    bucket.timestamps = recentSustained;
    bucket.lastSeen = now;
    setIpBucket(ip, bucket);

    const burstRemaining = Math.max(0, BURST_LIMIT - (recentBurst.length + 1));
    const sustainedRemaining = Math.max(0, SUSTAINED_LIMIT - recentSustained.length);
    const remaining = Math.min(burstRemaining, sustainedRemaining);
    const oldestBurst = recentBurst[0] ?? now;
    const resetSeconds = Math.max(1, Math.ceil((BURST_WINDOW_MS - (now - oldestBurst)) / 1_000));

    return {
        allowed: true,
        limit: BURST_LIMIT,
        remaining,
        retryAfterSeconds: 0,
        resetSeconds,
    };
}

export class RequestValidationError extends Error {
    status: 400 | 413;
    code: string;

    constructor(status: 400 | 413, code: string, message: string) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

export interface ValidatedAiRequest {
    tool: AiToolId;
    input: Record<string, unknown>;
}

const PRIMARY_TEXT_KEYS = [
    'prompt',
    'problem',
    'notes',
    'draft',
    'question',
    'topic',
    'syllabus',
    'observations',
    'concept',
    'sourceText',
    'topicsOrNotes',
] as const;

function asPlainObject(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
}

function readRequiredText(
    obj: Record<string, unknown>,
    key: string,
    maxLen: number = MAX_PRIMARY_TEXT_CHARS
): string {
    const raw = obj[key];
    if (typeof raw !== 'string') {
        throw new RequestValidationError(400, 'BAD_REQUEST', `Field "${key}" must be a non-empty string.`);
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
        throw new RequestValidationError(400, 'BAD_REQUEST', `Field "${key}" cannot be empty.`);
    }
    if (trimmed.length > maxLen) {
        throw new RequestValidationError(
            413,
            'INPUT_TOO_LARGE',
            `Field "${key}" exceeds the ${maxLen.toLocaleString('en-US')} character limit.`
        );
    }
    return trimmed;
}

function readOptionalText(obj: Record<string, unknown>, key: string, maxLen: number): string | undefined {
    const raw = obj[key];
    if (raw === undefined || raw === null || raw === '') return undefined;
    if (typeof raw !== 'string') {
        throw new RequestValidationError(400, 'BAD_REQUEST', `Field "${key}" must be a string.`);
    }
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    if (trimmed.length > maxLen) {
        throw new RequestValidationError(
            413,
            'INPUT_TOO_LARGE',
            `Field "${key}" exceeds the ${maxLen.toLocaleString('en-US')} character limit.`
        );
    }
    return trimmed;
}

function readOptionalEnum<T extends string>(
    obj: Record<string, unknown>,
    key: string,
    allowed: readonly T[],
    fallback?: T
): T | undefined {
    const raw = obj[key];
    if (raw === undefined || raw === null || raw === '') return fallback;
    if (typeof raw !== 'string' || !(allowed as readonly string[]).includes(raw)) {
        throw new RequestValidationError(
            400,
            'BAD_REQUEST',
            `Field "${key}" must be one of: ${allowed.join(', ')}.`
        );
    }
    return raw as T;
}

function readOptionalBoolean(obj: Record<string, unknown>, key: string): boolean | undefined {
    const raw = obj[key];
    if (raw === undefined || raw === null) return undefined;
    if (typeof raw !== 'boolean') {
        throw new RequestValidationError(400, 'BAD_REQUEST', `Field "${key}" must be a boolean.`);
    }
    return raw;
}

function readOptionalNumber(
    obj: Record<string, unknown>,
    key: string,
    min: number,
    max: number,
    options: { integer?: boolean; fallback?: number } = {}
): number | undefined {
    const raw = obj[key];
    if (raw === undefined || raw === null || raw === '') return options.fallback;
    const num = typeof raw === 'number' ? raw : Number.NaN;
    if (!Number.isFinite(num)) {
        throw new RequestValidationError(400, 'BAD_REQUEST', `Field "${key}" must be a finite number.`);
    }
    if (options.integer && !Number.isInteger(num)) {
        throw new RequestValidationError(400, 'BAD_REQUEST', `Field "${key}" must be an integer.`);
    }
    if (num < min || num > max) {
        throw new RequestValidationError(
            400,
            'BAD_REQUEST',
            `Field "${key}" must be between ${min} and ${max}.`
        );
    }
    return num;
}

function countInputStringChars(value: unknown, depth = 0): number {
    if (depth > 8 || value === null || value === undefined) return 0;
    if (typeof value === 'string') return value.length;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value).length;
    if (Array.isArray(value)) {
        let total = 0;
        for (const item of value) {
            total += countInputStringChars(item, depth + 1);
        }
        return total;
    }
    if (typeof value === 'object') {
        let total = 0;
        for (const v of Object.values(value as Record<string, unknown>)) {
            total += countInputStringChars(v, depth + 1);
        }
        return total;
    }
    return 0;
}

export function validateAiRequestPayload(rawBody: string): ValidatedAiRequest {
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
        throw new RequestValidationError(
            413,
            'PAYLOAD_TOO_LARGE',
            'Request payload exceeds 16 KB limit.'
        );
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(rawBody);
    } catch {
        throw new RequestValidationError(400, 'BAD_REQUEST', 'Request body must be valid JSON.');
    }

    const root = asPlainObject(parsed);
    if (!root) {
        throw new RequestValidationError(400, 'BAD_REQUEST', 'Request body must be a JSON object.');
    }

    if (!isAiToolId(root.tool)) {
        throw new RequestValidationError(
            400,
            'BAD_REQUEST',
            `Unknown or missing tool ID. Expected one of: ${AI_TOOL_IDS.join(', ')}.`
        );
    }

    const rawInput = asPlainObject(root.input);
    if (!rawInput) {
        throw new RequestValidationError(400, 'BAD_REQUEST', 'Field "input" must be a JSON object.');
    }

    if (countInputStringChars(rawInput) > MAX_TOTAL_INPUT_CHARS) {
        throw new RequestValidationError(
            413,
            'INPUT_TOO_LARGE',
            `Total input exceeds ${MAX_TOTAL_INPUT_CHARS.toLocaleString('en-US')} character limit.`
        );
    }

    for (const key of PRIMARY_TEXT_KEYS) {
        const val = rawInput[key];
        if (typeof val === 'string' && val.length > MAX_PRIMARY_TEXT_CHARS) {
            throw new RequestValidationError(
                413,
                'INPUT_TOO_LARGE',
                `Input field "${key}" exceeds ${MAX_PRIMARY_TEXT_CHARS.toLocaleString('en-US')} character limit.`
            );
        }
    }

    const tool = root.tool;
    let normalizedInput: Record<string, unknown>;

    switch (tool) {
        case 'word-problem-solver': {
            normalizedInput = {
                problem: readRequiredText(rawInput, 'problem', 8_000),
                subject: readOptionalEnum(
                    rawInput,
                    'subject',
                    ['algebra', 'calculus', 'geometry', 'statistics', 'physics', 'chemistry', 'general'] as const,
                    'general'
                ),
                showVerification: readOptionalBoolean(rawInput, 'showVerification') ?? true,
            };
            break;
        }
        case 'ai-answer-generator': {
            normalizedInput = {
                question: readRequiredText(rawInput, 'question', 8_000),
                subject: readOptionalText(rawInput, 'subject', 120),
                level: readOptionalEnum(rawInput, 'level', ['high-school', 'undergrad', 'grad'] as const, 'undergrad'),
                mode: readOptionalEnum(rawInput, 'mode', ['concise', 'step-by-step'] as const, 'step-by-step'),
            };
            break;
        }
        case 'ai-study-guide-generator': {
            normalizedInput = {
                notes: readRequiredText(rawInput, 'notes', 8_000),
                courseName: readOptionalText(rawInput, 'courseName', 150),
                examFocus: readOptionalEnum(
                    rawInput,
                    'examFocus',
                    ['broad', 'definitions', 'problem-solving'] as const,
                    'broad'
                ),
            };
            break;
        }
        case 'ai-quiz-generator': {
            normalizedInput = {
                sourceText: readRequiredText(rawInput, 'sourceText', 8_000),
                questionCount: readOptionalNumber(rawInput, 'questionCount', 3, 10, { integer: true, fallback: 5 }),
                difficulty: readOptionalEnum(rawInput, 'difficulty', ['easy', 'medium', 'hard'] as const, 'medium'),
            };
            break;
        }
        case 'ai-study-schedule-generator': {
            const syllabus = readRequiredText(rawInput, 'syllabus', 8_000);
            const examDate = readRequiredText(rawInput, 'examDate', 20);
            const dateMatch = examDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            if (!dateMatch) {
                throw new RequestValidationError(
                    400,
                    'BAD_REQUEST',
                    'Field "examDate" must be formatted as YYYY-MM-DD.'
                );
            }
            const year = Number(dateMatch[1]);
            const month = Number(dateMatch[2]);
            const day = Number(dateMatch[3]);
            const probe = new Date(Date.UTC(year, month - 1, day));
            if (
                !Number.isInteger(year) ||
                !Number.isInteger(month) ||
                !Number.isInteger(day) ||
                month < 1 ||
                month > 12 ||
                day < 1 ||
                day > 31 ||
                probe.getUTCFullYear() !== year ||
                probe.getUTCMonth() + 1 !== month ||
                probe.getUTCDate() !== day
            ) {
                throw new RequestValidationError(
                    400,
                    'BAD_REQUEST',
                    'Field "examDate" must be a valid calendar date (YYYY-MM-DD).'
                );
            }
            const now = new Date();
            const minAllowedMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1);
            if (probe.getTime() < minAllowedMs) {
                throw new RequestValidationError(
                    400,
                    'BAD_REQUEST',
                    'Field "examDate" cannot be in the past.'
                );
            }
            normalizedInput = {
                syllabus,
                examDate,
                hoursPerDay: readOptionalNumber(rawInput, 'hoursPerDay', 0.5, 12, { fallback: 2 }),
                studyDaysPerWeek: readOptionalNumber(rawInput, 'studyDaysPerWeek', 1, 7, {
                    integer: true,
                    fallback: 5,
                }),
            };
            break;
        }
        case 'ai-flashcard-generator': {
            normalizedInput = {
                sourceText: readRequiredText(rawInput, 'sourceText', 8_000),
                cardCount: readOptionalNumber(rawInput, 'cardCount', 4, 20, { integer: true, fallback: 10 }),
                style: readOptionalEnum(rawInput, 'style', ['qa', 'cloze', 'mixed'] as const, 'mixed'),
            };
            break;
        }
        case 'ai-cornell-notes-generator': {
            normalizedInput = {
                notes: readRequiredText(rawInput, 'notes', 8_000),
                topic: readOptionalText(rawInput, 'topic', 200),
            };
            break;
        }
        case 'ai-cheat-sheet-generator': {
            normalizedInput = {
                topicsOrNotes: readRequiredText(rawInput, 'topicsOrNotes', 8_000),
                subject: readOptionalText(rawInput, 'subject', 150),
                density: readOptionalEnum(rawInput, 'density', ['compact', 'standard'] as const, 'standard'),
            };
            break;
        }
        case 'ai-rubric-checker': {
            normalizedInput = {
                draft: readRequiredText(rawInput, 'draft', 6_000),
                rubric: readRequiredText(rawInput, 'rubric', 4_000),
            };
            break;
        }
        case 'ai-feynman-explainer': {
            const mode = readOptionalEnum(rawInput, 'mode', ['eli5', 'teach-back'] as const, 'eli5')!;
            const concept = readRequiredText(rawInput, 'concept', 8_000);
            const userExplanation =
                mode === 'teach-back'
                    ? readRequiredText(rawInput, 'userExplanation', 4_000)
                    : readOptionalText(rawInput, 'userExplanation', 4_000);
            normalizedInput = {
                concept,
                mode,
                userExplanation,
            };
            break;
        }
        case 'ai-lab-report-helper': {
            normalizedInput = {
                observations: readRequiredText(rawInput, 'observations', 8_000),
                hypothesis: readOptionalText(rawInput, 'hypothesis', 1_500),
                courseSubject: readOptionalEnum(
                    rawInput,
                    'courseSubject',
                    ['chemistry', 'physics', 'biology', 'engineering'] as const,
                    'chemistry'
                ),
            };
            break;
        }
        case 'ai-discussion-post-helper': {
            normalizedInput = {
                prompt: readRequiredText(rawInput, 'prompt', 8_000),
                mode: readOptionalEnum(rawInput, 'mode', ['initial-post', 'peer-reply'] as const, 'initial-post'),
                courseTopic: readOptionalText(rawInput, 'courseTopic', 200),
            };
            break;
        }
        case 'thesis-statement-generator': {
            normalizedInput = {
                topic: readRequiredText(rawInput, 'topic', 4_000),
                stance: readOptionalText(rawInput, 'stance', 2_000),
                reasons: readOptionalText(rawInput, 'reasons', 2_000),
                essayType: readOptionalEnum(
                    rawInput,
                    'essayType',
                    ['argumentative', 'analytical', 'expository'] as const,
                    'argumentative'
                ),
            };
            break;
        }
        case 'essay-outline-generator': {
            normalizedInput = {
                prompt: readRequiredText(rawInput, 'prompt', 8_000),
                targetWordCount: readOptionalNumber(rawInput, 'targetWordCount', 300, 5_000, {
                    integer: true,
                    fallback: 1_200,
                }),
                style: readOptionalEnum(
                    rawInput,
                    'style',
                    ['argumentative', 'analytical', 'compare-contrast'] as const,
                    'argumentative'
                ),
            };
            break;
        }
        case 'ai-venn-diagram-generator': {
            const rawItems = rawInput.items;
            const circleCount = readOptionalNumber(rawInput, 'circleCount', 2, 3, { integer: true });
            const prompt = readOptionalText(rawInput, 'prompt', 8_000);

            let items: string[] | undefined;
            if (rawItems !== undefined && rawItems !== null) {
                if (!Array.isArray(rawItems) || rawItems.length < 2 || rawItems.length > 3) {
                    throw new RequestValidationError(
                        400,
                        'BAD_REQUEST',
                        'Field "items" must be an array of 2 or 3 non-empty topic strings.'
                    );
                }
                items = rawItems.map((entry, idx) => {
                    if (typeof entry !== 'string' || !entry.trim()) {
                        throw new RequestValidationError(
                            400,
                            'BAD_REQUEST',
                            `Field "items[${idx}]" must be a non-empty string.`
                        );
                    }
                    if (entry.trim().length > 2_000) {
                        throw new RequestValidationError(
                            413,
                            'INPUT_TOO_LARGE',
                            `Field "items[${idx}]" exceeds the 2,000 character limit.`
                        );
                    }
                    return entry.trim();
                });
            }

            if (!items && !prompt) {
                throw new RequestValidationError(
                    400,
                    'BAD_REQUEST',
                    'Provide either "items" (2–3 topics) or "prompt".'
                );
            }

            normalizedInput = {
                items,
                prompt,
                circleCount: circleCount ?? (items ? items.length : 2),
            };
            break;
        }
    }

    return { tool, input: normalizedInput };
}
