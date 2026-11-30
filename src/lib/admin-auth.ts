import { cookies } from 'next/headers';
import { getEnv } from '@/lib/env';

export const ADMIN_COOKIE_NAME = 'eg_admin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getConfiguredSecrets(): string[] {
    let raw = '';
    try {
        raw = getEnv().ADMIN_SECRET ?? '';
    } catch {
        // Fallback outside Cloudflare runtime
    }
    if (!raw) raw = process.env.ADMIN_SECRET ?? '';
    return raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
}

export function isAdminConfigured(): boolean {
    return getConfiguredSecrets().length > 0;
}

function constantTimeEqual(a: string, b: string): boolean {
    const enc = new TextEncoder();
    const aBytes = enc.encode(a);
    const bBytes = enc.encode(b);
    const len = Math.max(aBytes.length, bBytes.length);
    let diff = aBytes.length ^ bBytes.length;
    for (let i = 0; i < len; i++) {
        diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
    }
    return diff === 0;
}

export function verifyAdminSecret(candidate: string): boolean {
    const secrets = getConfiguredSecrets();
    if (secrets.length === 0 || !candidate) return false;
    let matched = false;
    for (const secret of secrets) {
        if (constantTimeEqual(candidate, secret)) {
            matched = true;
        }
    }
    return matched;
}

async function signPayload(payload: string, signingKey: string): Promise<string> {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(signingKey),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
    return Array.from(new Uint8Array(sig))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

export async function createAdminSessionToken(): Promise<string | null> {
    const secrets = getConfiguredSecrets();
    if (secrets.length === 0) return null;
    const exp = String(Date.now() + SESSION_TTL_MS);
    const sig = await signPayload(exp, secrets[0]);
    return `${exp}.${sig}`;
}

export async function verifyAdminSessionToken(token: string | undefined): Promise<boolean> {
    if (!token) return false;
    const secrets = getConfiguredSecrets();
    if (secrets.length === 0) return false;

    const [exp, sig] = token.split('.');
    if (!exp || !sig) return false;
    const expNum = Number(exp);
    if (!Number.isFinite(expNum) || expNum < Date.now()) return false;

    const expected = await signPayload(exp, secrets[0]);
    return constantTimeEqual(sig, expected);
}

export async function isAdminAuthenticated(): Promise<boolean> {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminSessionToken(token);
}
