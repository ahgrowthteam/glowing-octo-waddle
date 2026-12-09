import { NextRequest, NextResponse } from 'next/server';
import {
    getBearerToken,
    getExtensionAccount,
    getExtensionUser,
    SIGN_IN_REQUIRED_MESSAGE,
    SIGNED_OUT_MESSAGE,
} from '@/lib/extension-auth';
import { corsHeaders, isAllowedOrigin, preflight } from '@/lib/extension-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const OPTIONS = preflight;

/** Who is signed in, their plan, and what is left today. */
export async function GET(req: NextRequest) {
    const origin = req.headers.get('origin');
    const headers = corsHeaders(origin);
    const fail = (error: string, status: number, code?: string) =>
        NextResponse.json({ ok: false, error, code }, { status, headers });

    if (!isAllowedOrigin(origin)) return fail('Origin not allowed.', 403);
    const token = getBearerToken(req.headers);
    if (!token) return fail(SIGN_IN_REQUIRED_MESSAGE, 401, 'SIGN_IN_REQUIRED');

    try {
        const user = await getExtensionUser(token);
        if (!user) return fail(SIGNED_OUT_MESSAGE, 401, 'SIGNED_OUT');
        return NextResponse.json({ ok: true, account: await getExtensionAccount(user) }, { headers });
    } catch (err) {
        console.error('Extension account lookup failed:', err);
        return fail('Could not load your account. Please try again.', 503);
    }
}
