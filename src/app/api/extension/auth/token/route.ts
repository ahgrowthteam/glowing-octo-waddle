import { NextRequest, NextResponse } from 'next/server';
import { getEnv } from '@/lib/env';
import { createExtensionSession, getExtensionAccount, redeemAuthCode } from '@/lib/extension-auth';
import { corsHeaders, isAllowedOrigin, preflight } from '@/lib/extension-http';
import { checkSlidingWindowRateLimit, extractClientIp } from '@/lib/tools/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const OPTIONS = preflight;

/** The extension swaps the one-time code from the website for its own token. */
export async function POST(req: NextRequest) {
    const origin = req.headers.get('origin');
    const headers = corsHeaders(origin);
    const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status, headers });

    if (!isAllowedOrigin(origin)) return fail('Origin not allowed.', 403);
    if (!checkSlidingWindowRateLimit(extractClientIp(req.headers)).allowed) {
        return fail('Too many attempts. Wait a minute, then try again.', 429);
    }

    let code = '';
    let codeVerifier = '';
    try {
        const body = (await req.json()) as { code?: unknown; codeVerifier?: unknown };
        if (typeof body?.code === 'string') code = body.code;
        if (typeof body?.codeVerifier === 'string') codeVerifier = body.codeVerifier;
    } catch {
        return fail('Invalid JSON body.', 400);
    }
    if (!code || !codeVerifier || code.length > 100 || codeVerifier.length > 128) {
        return fail('Missing sign-in code.', 400);
    }

    try {
        const userId = await redeemAuthCode(code, codeVerifier);
        const user = userId
            ? await getEnv()
                  .DB.prepare(`SELECT "id", "email", "name" FROM "user" WHERE "id" = ?1`)
                  .bind(userId)
                  .first<{ id: string; email: string; name: string }>()
            : null;
        if (!user) return fail('This sign-in has expired. Please try again.', 400);

        const token = await createExtensionSession(user.id);
        return NextResponse.json({ ok: true, token, account: await getExtensionAccount(user) }, { headers });
    } catch (err) {
        console.error('Extension token exchange failed:', err);
        return fail('Could not sign in right now. Please try again.', 500);
    }
}
