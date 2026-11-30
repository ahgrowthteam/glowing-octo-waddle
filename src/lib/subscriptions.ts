import { getEnv } from '@/lib/env';
import { isPlanId, type PaidPlanId, type PlanId } from '@/lib/plans';

export interface SubscriptionRecord {
    id: string;
    userId: string | null;
    email: string;
    plan: PlanId;
    status: string;
    licenseKey: string | null;
    /** The extension installation this key is locked to. Null until first activation. */
    installId?: string | null;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    stripeCheckoutSessionId: string | null;
    stripePriceId: string | null;
    amountPaidCents: number | null;
    currency: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: number;
    createdAt: string;
    updatedAt: string;
}

export interface ExtensionUsageRecord {
    id: string;
    userId: string | null;
    email: string | null;
    lastIp: string | null;
    plan: string;
    todayDate: string;
    todayCount: number;
    totalCount: number;
    lastModel: string | null;
    lastUsedAt: string;
    createdAt: string;
}

export function generateLicenseKey(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const seg = (start: number) =>
        Array.from(bytes.slice(start, start + 4))
            .map((b) => chars[b % chars.length])
            .join('');
    return `EG-${seg(0)}-${seg(4)}-${seg(8)}`;
}

export function todayUtcDate(): string {
    return new Date().toISOString().slice(0, 10);
}

/**
 * The one definition of "has paid access". Plans granted by an admin have no Stripe subscription,
 * so nothing will ever flip their status: their end date has to be checked here.
 */
export function isSubscriptionActive(
    sub: Pick<SubscriptionRecord, 'plan' | 'status' | 'stripeSubscriptionId' | 'currentPeriodEnd'> | null | undefined
): boolean {
    if (!sub || sub.plan === 'free') return false;
    if (sub.status !== 'active' && sub.status !== 'trialing') return false;
    if (sub.plan !== 'lifetime' && !sub.stripeSubscriptionId && sub.currentPeriodEnd) {
        return Date.parse(sub.currentPeriodEnd) > Date.now();
    }
    return true;
}

/** True while Stripe may still charge this subscription. */
export function hasLiveStripeSubscription(sub: SubscriptionRecord | null | undefined): boolean {
    return Boolean(sub?.stripeSubscriptionId && sub.status !== 'canceled' && sub.status !== 'incomplete_expired');
}

export async function getSubscriptionByLicenseKey(licenseKey: string): Promise<SubscriptionRecord | null> {
    const row = await getEnv()
        .DB.prepare(`SELECT * FROM "subscription" WHERE "licenseKey" = ?1 LIMIT 1`)
        .bind(licenseKey)
        .first<SubscriptionRecord>();
    return row ?? null;
}

export const LICENSE_IN_USE_MESSAGE =
    'This license key is already used by another extension. To move it here, click "Regenerate key" in your ExamGhost dashboard and enter the new key.';

export const EXTENSION_UPDATE_MESSAGE = 'Please update your ExamGhost extension to use a license key.';

/** The extension sends the random UUID it created when it was installed. */
export function parseInstallId(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const id = value.trim().toLowerCase();
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id) ? id : null;
}

/**
 * Locks the key to the first installation that uses it. False means another installation has it.
 * A single statement, so two installations activating at once can't both win.
 */
export async function claimLicenseForInstall(subscriptionId: string, installId: string): Promise<boolean> {
    const row = await getEnv()
        .DB.prepare(
            `UPDATE "subscription" SET "installId" = ?2
             WHERE "id" = ?1 AND ("installId" IS NULL OR "installId" = ?2)
             RETURNING "id"`
        )
        .bind(subscriptionId, installId)
        .first<{ id: string }>();
    return Boolean(row);
}

export async function getUserSubscription(userId: string, email: string): Promise<SubscriptionRecord | null> {
    const db = getEnv().DB;
    try {
        const row = await db
            .prepare(
                `SELECT * FROM "subscription"
                 WHERE "userId" = ?1 OR lower("email") = lower(?2)
                 ORDER BY CASE "status" WHEN 'active' THEN 0 WHEN 'trialing' THEN 1 ELSE 2 END, "updatedAt" DESC
                 LIMIT 1`
            )
            .bind(userId, email)
            .first<SubscriptionRecord>();
        return row ?? null;
    } catch {
        return null;
    }
}

export interface LicenseCheckResult {
    valid: boolean;
    reason?: string;
    statusCode?: 403 | 404;
    subscription?: SubscriptionRecord;
}

export async function verifyLicenseKeyInDb(rawKey: string): Promise<LicenseCheckResult> {
    const normalized = rawKey.trim().toUpperCase();
    if (!normalized) {
        return { valid: false, statusCode: 404, reason: 'Please enter a license key.' };
    }

    const db = getEnv().DB;
    const row = await db
        .prepare(`SELECT * FROM "subscription" WHERE upper("licenseKey") = ?1 LIMIT 1`)
        .bind(normalized)
        .first<SubscriptionRecord>();

    if (!row) {
        return {
            valid: false,
            statusCode: 404,
            reason: 'Invalid license key. Check your key in your ExamGhost dashboard.',
        };
    }

    if (row.status !== 'active' && row.status !== 'trialing') {
        return {
            valid: false,
            statusCode: 403,
            reason: `This license is not active (status: ${row.status}).`,
            subscription: row,
        };
    }

    if (row.plan !== 'lifetime' && row.currentPeriodEnd) {
        const exp = new Date(row.currentPeriodEnd).getTime();
        if (Number.isFinite(exp) && exp < Date.now()) {
            return {
                valid: false,
                statusCode: 403,
                reason: 'This subscription has expired. Please renew in your dashboard.',
                subscription: row,
            };
        }
    }

    return { valid: true, subscription: row };
}

export async function getUserUsage(userId: string, email: string): Promise<ExtensionUsageRecord | null> {
    const db = getEnv().DB;
    try {
        const row = await db
            .prepare(
                `SELECT * FROM "extension_usage"
                 WHERE "userId" = ?1 OR lower("email") = lower(?2)
                 ORDER BY "lastUsedAt" DESC
                 LIMIT 1`
            )
            .bind(userId, email)
            .first<ExtensionUsageRecord>();
        return row ?? null;
    } catch {
        return null;
    }
}

export async function upsertSubscriptionFromCheckout(input: {
    userId: string | null;
    email: string;
    plan: PaidPlanId;
    status: string;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    stripeCheckoutSessionId: string;
    stripePriceId: string | null;
    amountPaidCents: number | null;
    currency: string | null;
    currentPeriodEnd: string | null;
}): Promise<SubscriptionRecord> {
    const db = getEnv().DB;
    const now = new Date().toISOString();
    const normalizedEmail = input.email.toLowerCase();

    // Link userId by email if not provided in metadata
    let resolvedUserId = input.userId;
    if (!resolvedUserId && normalizedEmail) {
        const userRow = await db
            .prepare(`SELECT "id" FROM "user" WHERE lower("email") = lower(?1) LIMIT 1`)
            .bind(normalizedEmail)
            .first<{ id: string }>();
        resolvedUserId = userRow?.id ?? null;
    }

    const existing = await db
        .prepare(
            `SELECT * FROM "subscription"
             WHERE ("stripeSubscriptionId" IS NOT NULL AND "stripeSubscriptionId" = ?1)
                OR ("userId" IS NOT NULL AND "userId" = ?2)
                OR lower("email") = lower(?3)
             ORDER BY "updatedAt" DESC
             LIMIT 1`
        )
        .bind(input.stripeSubscriptionId, resolvedUserId, normalizedEmail)
        .first<SubscriptionRecord>();

    const id = existing?.id ?? crypto.randomUUID();
    const licenseKey = existing?.licenseKey ?? generateLicenseKey();

    if (existing) {
        await db
            .prepare(
                `UPDATE "subscription"
                 SET "userId" = COALESCE(?2, "userId"),
                     "email" = ?3,
                     "plan" = ?4,
                     "status" = ?5,
                     "licenseKey" = ?6,
                     "stripeCustomerId" = COALESCE(?7, "stripeCustomerId"),
                     "stripeSubscriptionId" = CASE WHEN ?4 = 'lifetime' THEN NULL ELSE COALESCE(?8, "stripeSubscriptionId") END,
                     "stripeCheckoutSessionId" = ?9,
                     "stripePriceId" = COALESCE(?10, "stripePriceId"),
                     "amountPaidCents" = COALESCE(?11, "amountPaidCents"),
                     "currency" = COALESCE(?12, "currency"),
                     "currentPeriodEnd" = ?13,
                     "cancelAtPeriodEnd" = 0,
                     "updatedAt" = ?14
                 WHERE "id" = ?1`
            )
            .bind(
                id,
                resolvedUserId,
                normalizedEmail,
                input.plan,
                input.status,
                licenseKey,
                input.stripeCustomerId,
                input.stripeSubscriptionId,
                input.stripeCheckoutSessionId,
                input.stripePriceId,
                input.amountPaidCents,
                input.currency ?? 'usd',
                input.currentPeriodEnd,
                now
            )
            .run();
    } else {
        await db
            .prepare(
                `INSERT INTO "subscription" (
                    "id", "userId", "email", "plan", "status", "licenseKey",
                    "stripeCustomerId", "stripeSubscriptionId", "stripeCheckoutSessionId",
                    "stripePriceId", "amountPaidCents", "currency", "currentPeriodEnd",
                    "cancelAtPeriodEnd", "createdAt", "updatedAt"
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, 0, ?14, ?14)`
            )
            .bind(
                id,
                resolvedUserId,
                normalizedEmail,
                input.plan,
                input.status,
                licenseKey,
                input.stripeCustomerId,
                input.stripeSubscriptionId,
                input.stripeCheckoutSessionId,
                input.stripePriceId,
                input.amountPaidCents,
                input.currency ?? 'usd',
                input.currentPeriodEnd,
                now
            )
            .run();
    }

    return {
        id,
        userId: resolvedUserId,
        email: normalizedEmail,
        plan: input.plan,
        status: input.status,
        licenseKey,
        stripeCustomerId: input.stripeCustomerId,
        stripeSubscriptionId: input.stripeSubscriptionId,
        stripeCheckoutSessionId: input.stripeCheckoutSessionId,
        stripePriceId: input.stripePriceId,
        amountPaidCents: input.amountPaidCents,
        currency: input.currency ?? 'usd',
        currentPeriodEnd: input.currentPeriodEnd,
        cancelAtPeriodEnd: 0,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
    };
}

export async function updateSubscriptionByStripeId(input: {
    stripeSubscriptionId: string;
    status: string;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
}): Promise<void> {
    const db = getEnv().DB;
    const now = new Date().toISOString();
    // A lifetime purchase outranks whatever happens to an older recurring subscription.
    await db
        .prepare(
            `UPDATE "subscription"
             SET "status" = ?2,
                 "currentPeriodEnd" = COALESCE(?3, "currentPeriodEnd"),
                 "cancelAtPeriodEnd" = ?4,
                 "updatedAt" = ?5
             WHERE "stripeSubscriptionId" = ?1 AND "plan" <> 'lifetime'`
        )
        .bind(input.stripeSubscriptionId, input.status, input.currentPeriodEnd, input.cancelAtPeriodEnd ? 1 : 0, now)
        .run();
}

export interface SolveReservation {
    allowed: boolean;
    /** Usage row to refund if solving fails. Null when nothing was counted. */
    usageId: string | null;
    usedToday: number | null;
}

/**
 * Counts one solve before the model is called. The limit check and the increment are a single
 * statement, so parallel requests can't both take the last free solve.
 */
export async function reserveSolve(input: {
    ip: string;
    subscription: SubscriptionRecord | null;
    dailyLimit: number | null; // null = unlimited
}): Promise<SolveReservation> {
    const sub = input.subscription;
    const id = !sub ? `ip:${input.ip}` : sub.userId ? `user:${sub.userId}` : `license:${sub.id}`;
    const now = new Date().toISOString();
    const today = todayUtcDate();

    try {
        const row = await getEnv()
            .DB.prepare(
                `INSERT INTO "extension_usage" (
                    "id", "userId", "email", "lastIp", "plan",
                    "todayDate", "todayCount", "totalCount", "lastUsedAt", "createdAt"
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, 1, ?7, ?7)
                ON CONFLICT("id") DO UPDATE SET
                    "userId" = COALESCE(excluded."userId", "userId"),
                    "email" = COALESCE(excluded."email", "email"),
                    "lastIp" = excluded."lastIp",
                    "plan" = excluded."plan",
                    "todayCount" = CASE WHEN "todayDate" = excluded."todayDate" THEN "todayCount" + 1 ELSE 1 END,
                    "todayDate" = excluded."todayDate",
                    "totalCount" = "totalCount" + 1,
                    "lastUsedAt" = excluded."lastUsedAt"
                WHERE ?8 IS NULL OR "todayDate" <> excluded."todayDate" OR "todayCount" < ?8
                RETURNING "todayCount"`
            )
            .bind(id, sub?.userId ?? null, sub?.email ?? null, input.ip, sub?.plan ?? 'free', today, now, input.dailyLimit)
            .first<{ todayCount: number }>();

        // No row back means the WHERE clause blocked the update: the limit is used up.
        if (!row) return { allowed: false, usageId: null, usedToday: input.dailyLimit };
        return { allowed: true, usageId: id, usedToday: row.todayCount };
    } catch (err) {
        // Never block solving because the usage table is unavailable, but leave a trace.
        console.error('Usage tracking failed:', err);
        return { allowed: true, usageId: null, usedToday: null };
    }
}

export async function refundSolve(usageId: string | null): Promise<void> {
    if (!usageId) return;
    try {
        await getEnv()
            .DB.prepare(
                `UPDATE "extension_usage"
                 SET "todayCount" = "todayCount" - 1, "totalCount" = "totalCount" - 1
                 WHERE "id" = ?1 AND "todayDate" = ?2 AND "todayCount" > 0`
            )
            .bind(usageId, todayUtcDate())
            .run();
    } catch (err) {
        console.error('Usage refund failed:', err);
    }
}

export async function recordSolveModel(usageId: string | null, model: string): Promise<void> {
    if (!usageId) return;
    try {
        await getEnv()
            .DB.prepare(`UPDATE "extension_usage" SET "lastModel" = ?2 WHERE "id" = ?1`)
            .bind(usageId, model)
            .run();
    } catch (err) {
        console.error('Usage model update failed:', err);
    }
}

/** Replaces the license key, so a leaked or shared key stops working, and frees it for a new installation. */
export async function rotateLicenseKey(subscriptionId: string): Promise<string> {
    const licenseKey = generateLicenseKey();
    await getEnv()
        .DB.prepare(`UPDATE "subscription" SET "licenseKey" = ?2, "installId" = NULL, "updatedAt" = ?3 WHERE "id" = ?1`)
        .bind(subscriptionId, licenseKey, new Date().toISOString())
        .run();
    return licenseKey;
}

const GRANT_DAYS: Record<Exclude<PaidPlanId, 'lifetime'>, number> = { monthly: 30, yearly: 365 };

/** A free-of-charge plan given by an admin. Monthly and yearly grants expire on their own. */
export async function grantPlan(input: {
    userId: string;
    email: string;
    plan: PaidPlanId;
    existing: SubscriptionRecord | null;
}): Promise<void> {
    const db = getEnv().DB;
    const now = new Date().toISOString();
    const periodEnd =
        input.plan === 'lifetime'
            ? null
            : new Date(Date.now() + GRANT_DAYS[input.plan] * 24 * 60 * 60 * 1000).toISOString();

    if (input.existing) {
        // The old Stripe subscription id goes too, so its late webhooks can't overwrite the grant.
        await db
            .prepare(
                `UPDATE "subscription"
                 SET "userId" = ?2, "plan" = ?3, "status" = 'active', "stripeSubscriptionId" = NULL,
                     "currentPeriodEnd" = ?4, "cancelAtPeriodEnd" = 0,
                     "licenseKey" = COALESCE("licenseKey", ?5), "updatedAt" = ?6
                 WHERE "id" = ?1`
            )
            .bind(input.existing.id, input.userId, input.plan, periodEnd, generateLicenseKey(), now)
            .run();
        return;
    }

    await db
        .prepare(
            `INSERT INTO "subscription" (
                "id", "userId", "email", "plan", "status", "licenseKey",
                "currentPeriodEnd", "cancelAtPeriodEnd", "createdAt", "updatedAt"
            ) VALUES (?1, ?2, ?3, ?4, 'active', ?5, ?6, 0, ?7, ?7)`
        )
        .bind(
            crypto.randomUUID(),
            input.userId,
            input.email.toLowerCase(),
            input.plan,
            generateLicenseKey(),
            periodEnd,
            now
        )
        .run();
}

export async function revokePlan(subscriptionId: string): Promise<void> {
    await getEnv()
        .DB.prepare(
            `UPDATE "subscription" SET "status" = 'canceled', "cancelAtPeriodEnd" = 0, "updatedAt" = ?2 WHERE "id" = ?1`
        )
        .bind(subscriptionId, new Date().toISOString())
        .run();
}

export async function resetTodayUsage(userId: string, email: string): Promise<void> {
    await getEnv()
        .DB.prepare(
            `UPDATE "extension_usage" SET "todayCount" = 0 WHERE "userId" = ?1 OR lower("email") = lower(?2)`
        )
        .bind(userId, email)
        .run();
}
