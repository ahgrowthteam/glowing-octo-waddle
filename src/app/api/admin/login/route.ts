import { NextRequest, NextResponse } from 'next/server';
import {
    ADMIN_COOKIE_NAME,
    createAdminSessionToken,
    isAdminConfigured,
    verifyAdminSecret,
} from '@/lib/admin-auth';
import { checkSlidingWindowRateLimit, extractClientIp } from '@/lib/tools/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    if (!isAdminConfigured()) {
        return NextResponse.json(
            { ok: false, error: 'ADMIN_SECRET is not configured on the server.' },
            { status: 503 }
        );
    }

    // Slows down guessing of the admin secret.
    const rate = checkSlidingWindowRateLimit(`admin-login:${extractClientIp(req.headers)}`);
    if (!rate.allowed) {
        return NextResponse.json(
            { ok: false, error: 'Too many attempts. Please wait and try again.' },
            { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
        );
    }

    let secret = '';
    try {
        const body = (await req.json()) as { secret?: unknown };
        if (typeof body.secret === 'string') secret = body.secret.trim();
    } catch {
        return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
    }

    if (!verifyAdminSecret(secret)) {
        return NextResponse.json({ ok: false, error: 'Invalid admin secret.' }, { status: 401 });
    }

    const token = await createAdminSessionToken();
    if (!token) {
        return NextResponse.json({ ok: false, error: 'Failed to create admin session.' }, { status: 500 });
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.nextUrl.protocol === 'https:',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
    });
    return res;
}
