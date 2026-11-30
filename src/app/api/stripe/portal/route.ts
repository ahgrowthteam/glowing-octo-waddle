import { NextRequest, NextResponse } from 'next/server';
import { getEnv } from '@/lib/env';
import { getSession } from '@/lib/session';
import { createBillingPortalSession, getStripeConfig } from '@/lib/stripe';
import { getUserSubscription } from '@/lib/subscriptions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session) {
        return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
    }

    const stripe = getStripeConfig();
    if (!stripe.secretKey) {
        return NextResponse.json({ ok: false, error: 'Stripe is not configured.' }, { status: 503 });
    }

    const sub = await getUserSubscription(session.user.id, session.user.email);
    if (!sub?.stripeCustomerId) {
        return NextResponse.json(
            { ok: false, error: 'No Stripe customer record found for this account.' },
            { status: 404 }
        );
    }

    let baseUrl = req.nextUrl.origin;
    try {
        baseUrl = getEnv().BETTER_AUTH_URL || baseUrl;
    } catch {
        // Fallback to request origin
    }

    try {
        const portal = await createBillingPortalSession({
            secretKey: stripe.secretKey,
            customerId: sub.stripeCustomerId,
            returnUrl: `${baseUrl}/dashboard`,
        });
        return NextResponse.json({ ok: true, url: portal.url });
    } catch (err) {
        return NextResponse.json(
            { ok: false, error: err instanceof Error ? err.message : 'Unable to open billing portal.' },
            { status: 502 }
        );
    }
}
