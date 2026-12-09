import { NextRequest, NextResponse } from 'next/server';
import { deleteExtensionSessionByToken, getBearerToken } from '@/lib/extension-auth';
import { corsHeaders, isAllowedOrigin, preflight } from '@/lib/extension-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const OPTIONS = preflight;

export async function POST(req: NextRequest) {
    const origin = req.headers.get('origin');
    const headers = corsHeaders(origin);
    if (!isAllowedOrigin(origin)) {
        return NextResponse.json({ ok: false, error: 'Origin not allowed.' }, { status: 403, headers });
    }
    const token = getBearerToken(req.headers);
    if (token) await deleteExtensionSessionByToken(token);
    return NextResponse.json({ ok: true }, { headers });
}
