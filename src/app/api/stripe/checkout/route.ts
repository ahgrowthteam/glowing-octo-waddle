import { NextRequest, NextResponse } from 'next/server';
import { getEnv } from '@/lib/env';
import { isPaidPlanId, PLANS } from '@/lib/plans';
import { getSession } from '@/lib/session';
import { createCheckoutSession, getStripeConfig } from '@/lib/stripe';
import { getUserSubscription, hasLiveStripeSubscription, isSubscriptionActive } from '@/lib/subscriptions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session) {
        return NextResponse.json(
            { ok: false, error: 'Please sign in first to upgrade your plan.', redirect: '/sign-in?next=/dashboard' },
            { status: 401 }
        );
    }

    let planParam: unknown;
    try {
        const body = (await req.json()) as { plan?: unknown };
        planParam = body?.plan;
    } catch {
        return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
    }

    if (!isPaidPlanId(planParam)) {
        return NextResponse.json(
            { ok: false, error: 'Invalid plan. Choose monthly, yearly, or lifetime.' },
            { status: 400 }
        );
    }

    const existingSub = await getUserSubscription(session.user.id, session.user.email);
    if (existingSub?.plan === 'lifetime' && isSubscriptionActive(existingSub)) {
        return NextResponse.json({ ok: false, error: 'You already have lifetime access.' }, { status: 409 });
    }
    // A second recurring checkout would bill the customer twice. Plan switches go through the portal.
    if (planParam !== 'lifetime' && hasLiveStripeSubscription(existingSub)) {
        return NextResponse.json(
            {
                ok: false,
                error: 'You already have a subscription. Change or cancel it in the billing portal.',
                portal: true,
            },
            { status: 409 }
        );
    }

    const stripe = getStripeConfig();
    const priceId = stripe.priceIds[planParam];
    if (!stripe.secretKey || !priceId) {
        return NextResponse.json(
            { ok: false, error: 'Stripe billing is not configured yet for this plan.' },
            { status: 503 }
        );
    }

    const planDef = PLANS[planParam];

    let baseUrl = req.nextUrl.origin;
    try {
        baseUrl = getEnv().BETTER_AUTH_URL || baseUrl;
    } catch {
        // Fallback to request origin
    }

    try {
        const checkout = await createCheckoutSession({
            secretKey: stripe.secretKey,
            priceId,
            plan: planParam,
            mode: planDef.stripeMode ?? 'subscription',
            userId: session.user.id,
            email: session.user.email,
            customerId: existingSub?.stripeCustomerId ?? null,
            successUrl: `${baseUrl}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
            cancelUrl: `${baseUrl}/dashboard?checkout=canceled`,
        });

        return NextResponse.json({ ok: true, url: checkout.url, sessionId: checkout.id });
    } catch (err) {
        return NextResponse.json(
            { ok: false, error: err instanceof Error ? err.message : 'Unable to start Stripe Checkout.' },
            { status: 502 }
        );
    }
}
