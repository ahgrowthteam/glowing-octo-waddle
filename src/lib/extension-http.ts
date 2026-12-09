/** CORS shared by the /api/extension routes. */
import { NextRequest, NextResponse } from 'next/server';

export function isAllowedOrigin(origin: string | null): boolean {
    if (!origin) return true;
    if (origin.startsWith('chrome-extension://')) return true;
    if (origin === 'https://www.examghost.com' || origin === 'https://examghost.com') return true;
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
    return false;
}

export function corsHeaders(origin: string | null): Record<string, string> {
    const headers: Record<string, string> = {
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Cache-Control': 'no-store',
        Vary: 'Origin',
    };
    if (origin && isAllowedOrigin(origin)) {
        headers['Access-Control-Allow-Origin'] = origin;
    }
    return headers;
}

export function preflight(req: NextRequest) {
    const origin = req.headers.get('origin');
    if (!isAllowedOrigin(origin)) {
        return new NextResponse(null, { status: 403 });
    }
    return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}
