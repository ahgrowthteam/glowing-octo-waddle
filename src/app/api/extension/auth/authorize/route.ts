import { NextRequest, NextResponse } from 'next/server';
import { createAuthCode, isAllowedExtensionRedirect, isCodeChallenge } from '@/lib/extension-auth';
import { isSameOrigin } from '@/lib/same-origin';
import { getSession } from '@/lib/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function fail(error: string, status: number) {
    return NextResponse.json({ ok: false, error }, { status });
}

/** The "Connect" button on /extension/connect. Uses the website session, so same-origin only. */
export async function POST(req: NextRequest) {
    if (!req.headers.get('origin') || !isSameOrigin(req)) return fail('Origin not allowed.', 403);
    const session = await getSession();
    if (!session?.user.emailVerified) return fail('Please sign in again.', 401);

    let body: { redirectUri?: unknown; state?: unknown; codeChallenge?: unknown };
    try {
        body = (await req.json()) as typeof body;
    } catch {
        return fail('Invalid JSON body.', 400);
    }
    const { redirectUri, state, codeChallenge } = body;
    if (
        typeof redirectUri !== 'string' ||
        !isAllowedExtensionRedirect(redirectUri) ||
        !isCodeChallenge(codeChallenge) ||
        typeof state !== 'string' ||
        !/^[A-Za-z0-9_-]{16,100}$/.test(state)
    ) {
        return fail('This connection request is not valid. Start again from the extension.', 400);
    }

    const url = new URL(redirectUri);
    url.searchParams.set('code', await createAuthCode(session.user.id, codeChallenge));
    url.searchParams.set('state', state);
    return NextResponse.json({ ok: true, redirectTo: url.toString() });
}
