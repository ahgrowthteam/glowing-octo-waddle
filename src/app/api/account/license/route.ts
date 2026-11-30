import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin } from '@/lib/same-origin';
import { getSession } from '@/lib/session';
import { getUserSubscription, isSubscriptionActive, rotateLicenseKey } from '@/lib/subscriptions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Gives the signed-in user a new license key. The old one stops working at once. */
export async function POST(req: NextRequest) {
    if (!isSameOrigin(req)) {
        return NextResponse.json({ ok: false, error: 'Origin not allowed.' }, { status: 403 });
    }
    const session = await getSession();
    if (!session) {
        return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
    }

    const sub = await getUserSubscription(session.user.id, session.user.email);
    if (!sub || !isSubscriptionActive(sub)) {
        return NextResponse.json({ ok: false, error: 'You need an active paid plan.' }, { status: 403 });
    }

    const licenseKey = await rotateLicenseKey(sub.id);
    return NextResponse.json({ ok: true, licenseKey });
}
