import { NextRequest, NextResponse } from 'next/server';
import { getPlanDefinition } from '@/lib/plans';
import {
    claimLicenseForInstall,
    EXTENSION_UPDATE_MESSAGE,
    LICENSE_IN_USE_MESSAGE,
    parseInstallId,
    verifyLicenseKeyInDb,
} from '@/lib/subscriptions';
import { checkSlidingWindowRateLimit, extractClientIp } from '@/lib/tools/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAllowedOrigin(origin: string | null): boolean {
    if (!origin) return true;
    if (origin.startsWith('chrome-extension://')) return true;
    if (origin === 'https://www.examghost.com' || origin === 'https://examghost.com') return true;
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
    return false;
}

function corsHeaders(origin: string | null): Record<string, string> {
    const headers: Record<string, string> = {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        Vary: 'Origin',
    };
    if (origin && isAllowedOrigin(origin)) {
        headers['Access-Control-Allow-Origin'] = origin;
    }
    return headers;
}

export async function OPTIONS(req: NextRequest) {
    const origin = req.headers.get('origin');
    if (!isAllowedOrigin(origin)) {
        return new NextResponse(null, { status: 403 });
    }
    return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(req: NextRequest) {
    const origin = req.headers.get('origin');
    const headers = corsHeaders(origin);

    if (!isAllowedOrigin(origin)) {
        return NextResponse.json({ ok: false, error: 'Origin not allowed.' }, { status: 403, headers });
    }

    const ip = extractClientIp(req.headers);
    const rate = checkSlidingWindowRateLimit(ip);
    if (!rate.allowed) {
        return NextResponse.json(
            { ok: false, error: 'Too many license checks. Please wait a moment.' },
            { status: 429, headers: { ...headers, 'Retry-After': String(rate.retryAfterSeconds) } }
        );
    }

    let licenseKey = '';
    let installId: string | null = null;
    try {
        const body = (await req.json()) as { licenseKey?: unknown; installId?: unknown };
        installId = parseInstallId(body?.installId);
        if (typeof body?.licenseKey === 'string') {
            licenseKey = body.licenseKey.trim().toUpperCase();
        }
    } catch {
        return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400, headers });
    }

    if (!licenseKey) {
        return NextResponse.json({ ok: false, error: 'Please enter a license key.' }, { status: 400, headers });
    }

    try {
        const check = await verifyLicenseKeyInDb(licenseKey);
        if (!check.valid || !check.subscription) {
            return NextResponse.json(
                {
                    ok: false,
                    active: false,
                    error: check.reason || 'Invalid license key.',
                },
                { status: check.statusCode ?? 404, headers }
            );
        }

        const sub = check.subscription;
        if (!installId) {
            return NextResponse.json(
                { ok: false, active: false, error: EXTENSION_UPDATE_MESSAGE },
                { status: 426, headers }
            );
        }
        if (!(await claimLicenseForInstall(sub.id, installId))) {
            return NextResponse.json(
                { ok: false, active: false, code: 'LICENSE_IN_USE', error: LICENSE_IN_USE_MESSAGE },
                { status: 409, headers }
            );
        }
        const planDef = getPlanDefinition(sub.plan);

        return NextResponse.json(
            {
                ok: true,
                active: true,
                plan: sub.plan,
                planName: planDef.name,
                status: sub.status,
                email: sub.email,
                licenseKey: sub.licenseKey,
                currentPeriodEnd: sub.currentPeriodEnd,
                cancelAtPeriodEnd: Boolean(sub.cancelAtPeriodEnd),
            },
            { status: 200, headers }
        );
    } catch (err) {
        console.error('License check failed:', err);
        return NextResponse.json(
            { ok: false, error: 'Could not verify license right now. Please try again.' },
            { status: 500, headers }
        );
    }
}
