import type { NextRequest } from 'next/server';

/**
 * Blocks cross-site requests to cookie-authenticated actions. Browsers always send Origin on a
 * cross-origin POST. It is compared with the Host header, which is what the visitor actually used.
 */
export function isSameOrigin(req: NextRequest): boolean {
    const origin = req.headers.get('origin');
    if (!origin) return true;
    try {
        return new URL(origin).host === req.headers.get('host');
    } catch {
        return false;
    }
}
