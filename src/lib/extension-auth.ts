/**
 * Sign-in for the Chrome extension. It gets its own token, which only the /api/extension routes
 * accept, so a token taken from the extension can't be used on the website account.
 */
import { getEnv } from '@/lib/env';
import { getPlanDefinition, type PlanId } from '@/lib/plans';
import { getUserSubscription, isSubscriptionActive, todayUtcDate } from '@/lib/subscriptions';

const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_MS = 2 * 60 * 1000;

export const SIGN_IN_REQUIRED_MESSAGE =
    'Please sign in to use ExamGhost. Click the ExamGhost icon in your toolbar. If you see no sign-in screen, update the extension.';
export const SIGNED_OUT_MESSAGE =
    'You were signed out. This happens when your account signs in on another extension, or after 30 days without use. Please sign in again.';

export interface ExtensionUser {
    id: string;
    email: string;
    name: string;
}

function base64Url(bytes: Uint8Array): string {
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomToken(): string {
    return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

async function sha256(value: string): Promise<string> {
    return base64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}

/** Signs this account in to one extension. Any extension signed in before is signed out. */
export async function createExtensionSession(userId: string): Promise<string> {
    const token = randomToken();
    const now = Date.now();
    await getEnv()
        .DB.prepare(
            `INSERT INTO "extension_session" ("userId", "tokenHash", "createdAt", "expiresAt")
             VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT("userId") DO UPDATE SET
                "tokenHash" = excluded."tokenHash",
                "createdAt" = excluded."createdAt",
                "expiresAt" = excluded."expiresAt"`
        )
        .bind(userId, await sha256(token), new Date(now).toISOString(), new Date(now + SESSION_MS).toISOString())
        .run();
    return token;
}

export function getBearerToken(headers: Headers): string {
    const match = /^Bearer ([A-Za-z0-9_-]{20,100})$/.exec(headers.get('authorization') ?? '');
    return match ? match[1] : '';
}

/** The signed-in user for a token, or null. Using the extension keeps the session alive. */
export async function getExtensionUser(token: string): Promise<ExtensionUser | null> {
    const db = getEnv().DB;
    const row = await db
        .prepare(
            `SELECT u."id", u."email", u."name", s."expiresAt"
             FROM "extension_session" s JOIN "user" u ON u."id" = s."userId"
             WHERE s."tokenHash" = ?1 AND u."emailVerified" = 1`
        )
        .bind(await sha256(token))
        .first<ExtensionUser & { expiresAt: string }>();
    if (!row) return null;

    const expires = Date.parse(row.expiresAt);
    if (!(expires > Date.now())) return null;

    // At most one write a day
    if (expires - Date.now() < SESSION_MS - 24 * 60 * 60 * 1000) {
        await db
            .prepare(`UPDATE "extension_session" SET "expiresAt" = ?2 WHERE "userId" = ?1`)
            .bind(row.id, new Date(Date.now() + SESSION_MS).toISOString())
            .run();
    }
    return { id: row.id, email: row.email, name: row.name };
}

export async function deleteExtensionSessionByToken(token: string): Promise<void> {
    await getEnv()
        .DB.prepare(`DELETE FROM "extension_session" WHERE "tokenHash" = ?1`)
        .bind(await sha256(token))
        .run();
}

export async function deleteExtensionSessionForUser(userId: string): Promise<void> {
    await getEnv().DB.prepare(`DELETE FROM "extension_session" WHERE "userId" = ?1`).bind(userId).run();
}

/**
 * Chrome only delivers this address to the extension with that ID. Listing our IDs stops any other
 * extension from asking a visitor to connect their account.
 */
export function isAllowedExtensionRedirect(redirectUri: string): boolean {
    const match = /^https:\/\/([a-p]{32})\.chromiumapp\.org\/[A-Za-z0-9_-]*$/.exec(redirectUri);
    if (!match) return false;
    const env = getEnv();
    const allowed = (env.EXTENSION_IDS ?? '').split(',').map((id) => id.trim()).filter(Boolean);
    if (allowed.includes(match[1])) return true;
    // Local development: an unpacked extension's ID differs from computer to computer.
    return /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(env.BETTER_AUTH_URL ?? '');
}

/** A SHA-256 digest in base64url, as PKCE defines it. */
export function isCodeChallenge(value: unknown): value is string {
    return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export async function createAuthCode(userId: string, codeChallenge: string): Promise<string> {
    const db = getEnv().DB;
    const code = randomToken();
    await db.batch([
        db.prepare(`DELETE FROM "extension_auth_code" WHERE "userId" = ?1 OR "expiresAt" < ?2`)
            .bind(userId, new Date().toISOString()),
        db.prepare(
            `INSERT INTO "extension_auth_code" ("codeHash", "userId", "codeChallenge", "expiresAt")
             VALUES (?1, ?2, ?3, ?4)`
        ).bind(await sha256(code), userId, codeChallenge, new Date(Date.now() + CODE_MS).toISOString()),
    ]);
    return code;
}

/** Returns the user ID if the code is unused, fresh, and sent by whoever started the sign-in. */
export async function redeemAuthCode(code: string, codeVerifier: string): Promise<string | null> {
    // Deleting while reading means a code works only once.
    const row = await getEnv()
        .DB.prepare(
            `DELETE FROM "extension_auth_code" WHERE "codeHash" = ?1
             RETURNING "userId", "codeChallenge", "expiresAt"`
        )
        .bind(await sha256(code))
        .first<{ userId: string; codeChallenge: string; expiresAt: string }>();
    if (!row || !(Date.parse(row.expiresAt) > Date.now())) return null;
    return (await sha256(codeVerifier)) === row.codeChallenge ? row.userId : null;
}

export interface ExtensionAccount {
    email: string;
    name: string;
    plan: PlanId;
    planName: string;
    /** Null means unlimited. */
    dailyLimit: number | null;
    remaining: number | null;
}

/** The plan always comes from the database, never from the extension. */
export async function getActivePlan(user: ExtensionUser): Promise<PlanId> {
    const sub = await getUserSubscription(user.id, user.email);
    return sub && isSubscriptionActive(sub) ? sub.plan : 'free';
}

export async function getExtensionAccount(user: ExtensionUser): Promise<ExtensionAccount> {
    const plan = await getActivePlan(user);
    const { name: planName, dailyLimit } = getPlanDefinition(plan);
    let remaining: number | null = null;
    if (dailyLimit !== null) {
        const usage = await getEnv()
            .DB.prepare(`SELECT "todayCount" FROM "extension_usage" WHERE "id" = ?1 AND "todayDate" = ?2`)
            .bind(`user:${user.id}`, todayUtcDate())
            .first<{ todayCount: number }>();
        remaining = Math.max(0, dailyLimit - (usage?.todayCount ?? 0));
    }
    return { email: user.email, name: user.name, plan, planName, dailyLimit, remaining };
}
