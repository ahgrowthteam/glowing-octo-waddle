import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';
import { getEnv } from '@/lib/env';
import { createExtensionSession, getExtensionAccount } from '@/lib/extension-auth';
import { corsHeaders, isAllowedOrigin, preflight } from '@/lib/extension-http';
import { checkSlidingWindowRateLimit, extractClientIp } from '@/lib/tools/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const OPTIONS = preflight;

/** Email and password sign-in from the extension popup. */
export async function POST(req: NextRequest) {
    const origin = req.headers.get('origin');
    const headers = corsHeaders(origin);
    const fail = (error: string, status: number, code?: string) =>
        NextResponse.json({ ok: false, error, code }, { status, headers });

    if (!isAllowedOrigin(origin)) return fail('Origin not allowed.', 403);

    const tooMany = 'Too many attempts. Wait a minute, then try again.';
    if (!checkSlidingWindowRateLimit(extractClientIp(req.headers)).allowed) return fail(tooMany, 429);

    let email = '';
    let password = '';
    try {
        const body = (await req.json()) as { email?: unknown; password?: unknown };
        if (typeof body?.email === 'string') email = body.email.trim().toLowerCase();
        if (typeof body?.password === 'string') password = body.password;
    } catch {
        return fail('Invalid JSON body.', 400);
    }
    if (!email || !password || email.length > 254 || password.length > 128) {
        return fail('Enter your email and password.', 400);
    }

    try {
        // Goes through Better Auth's own request handler, so its sign-in rate limit applies too.
        const base = getEnv().BETTER_AUTH_URL || req.nextUrl.origin;
        const authHeaders = new Headers({ 'content-type': 'application/json', origin: new URL(base).origin });
        const ip = req.headers.get('cf-connecting-ip');
        if (ip) authHeaders.set('cf-connecting-ip', ip);

        const auth = getAuth();
        const response = await auth.handler(
            new Request(new URL('/api/auth/sign-in/email', base), {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({ email, password }),
            })
        );
        const data = (await response.json().catch(() => null)) as {
            code?: string;
            token?: string;
            user?: { id: string; email: string; name: string };
        } | null;

        if (!response.ok || !data?.user) {
            if (response.status === 429) return fail(tooMany, 429);
            if (data?.code === 'EMAIL_NOT_VERIFIED') {
                return fail(
                    'Confirm your email first. Sign in on the website, enter the code we email you, then try again here.',
                    403,
                    'EMAIL_NOT_VERIFIED'
                );
            }
            if (response.status === 401) {
                return fail(
                    'Wrong email or password. If you signed up with Google, use “Continue with Google”.',
                    401
                );
            }
            console.error('Extension sign-in failed:', response.status, data?.code);
            return fail('Could not sign in right now. Please try again.', 502);
        }

        // Only the password check was needed. The extension gets its own session, not a website one.
        // The three database steps do not depend on each other, so they run together.
        const [, token, account] = await Promise.all([
            data.token ? auth.$context.then((ctx) => ctx.internalAdapter.deleteSession(data.token!)) : null,
            createExtensionSession(data.user.id),
            getExtensionAccount(data.user),
        ]);
        return NextResponse.json({ ok: true, token, account }, { headers });
    } catch (err) {
        console.error('Extension sign-in failed:', err);
        return fail('Could not sign in right now. Please try again.', 500);
    }
}
