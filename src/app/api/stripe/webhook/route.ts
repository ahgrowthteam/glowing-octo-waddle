import { NextRequest, NextResponse } from 'next/server';
import { isPaidPlanId, type PaidPlanId } from '@/lib/plans';
import { getStripeConfig, stripeRequest, verifyStripeWebhookSignature } from '@/lib/stripe';
import { fulfillCheckout, periodEndIso } from '@/lib/fulfillment';
import { updateSubscriptionByStripeId } from '@/lib/subscriptions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface StripeCheckoutSession {
    id: string;
    mode: 'subscription' | 'payment' | string;
    customer?: string | null;
    customer_email?: string | null;
    customer_details?: { email?: string | null } | null;
    client_reference_id?: string | null;
    subscription?: string | null;
    amount_total?: number | null;
    currency?: string | null;
    payment_status?: string;
    metadata?: Record<string, string | undefined>;
}

interface StripeSubscriptionObj {
    id: string;
    status: string;
    current_period_end?: number;
    cancel_at_period_end?: boolean;
    items?: { data?: Array<{ price?: { id?: string }; current_period_end?: number }> };
    metadata?: Record<string, string | undefined>;
}

function inferPlanFromPriceId(priceId: string | undefined, priceIds: Record<PaidPlanId, string>): PaidPlanId | null {
    if (!priceId) return null;
    if (priceId === priceIds.monthly) return 'monthly';
    if (priceId === priceIds.yearly) return 'yearly';
    if (priceId === priceIds.lifetime) return 'lifetime';
    return null;
}

export async function POST(req: NextRequest) {
    const stripe = getStripeConfig();
    if (!stripe.secretKey || !stripe.webhookSecret) {
        return NextResponse.json({ ok: false, error: 'Stripe webhook not configured.' }, { status: 503 });
    }

    const rawBody = await req.text();
    const signature = req.headers.get('stripe-signature');
    const valid = await verifyStripeWebhookSignature(rawBody, signature, stripe.webhookSecret);
    if (!valid) {
        return NextResponse.json({ ok: false, error: 'Invalid Stripe signature.' }, { status: 400 });
    }

    let event: { type: string; data: { object: Record<string, unknown> } };
    try {
        event = JSON.parse(rawBody) as { type: string; data: { object: Record<string, unknown> } };
    } catch {
        return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
    }

    try {
        switch (event.type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded': {
                const session = event.data.object as unknown as StripeCheckoutSession;
                // Delayed payment methods complete checkout before the money arrives.
                if (session.payment_status === 'unpaid') break;
                const email =
                    session.metadata?.email ||
                    session.customer_details?.email ||
                    session.customer_email ||
                    '';
                const userId = session.metadata?.userId || session.client_reference_id || null;
                let plan: PaidPlanId = isPaidPlanId(session.metadata?.plan) ? session.metadata.plan : 'monthly';
                let currentPeriodEnd: string | null = null;
                let status = 'active';
                let priceId: string | null = null;

                if (session.subscription) {
                    const sub = await stripeRequest<StripeSubscriptionObj>(
                        `/subscriptions/${session.subscription}`,
                        stripe.secretKey
                    );
                    status = sub.status || 'active';
                    priceId = sub.items?.data?.[0]?.price?.id ?? null;
                    plan = inferPlanFromPriceId(priceId ?? undefined, stripe.priceIds) ?? plan;
                    currentPeriodEnd = periodEndIso(sub);
                } else if (session.mode === 'payment') {
                    plan = 'lifetime';
                }

                if (email) {
                    await fulfillCheckout(stripe.secretKey, {
                        userId,
                        email,
                        plan,
                        status,
                        stripeCustomerId: session.customer ?? null,
                        stripeSubscriptionId: session.subscription ?? null,
                        stripeCheckoutSessionId: session.id,
                        stripePriceId: priceId,
                        amountPaidCents: session.amount_total ?? null,
                        currency: session.currency ?? 'usd',
                        currentPeriodEnd,
                    });
                }
                break;
            }

            case 'customer.subscription.updated':
            case 'customer.subscription.deleted': {
                const sub = event.data.object as unknown as StripeSubscriptionObj;
                await updateSubscriptionByStripeId({
                    stripeSubscriptionId: sub.id,
                    status: event.type === 'customer.subscription.deleted' ? 'canceled' : sub.status,
                    currentPeriodEnd: periodEndIso(sub),
                    cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
                });
                break;
            }

            case 'invoice.payment_failed': {
                const invoice = event.data.object as {
                    subscription?: string | null;
                    parent?: { subscription_details?: { subscription?: string | null } | null } | null;
                };
                const subscriptionId = invoice.subscription ?? invoice.parent?.subscription_details?.subscription;
                if (subscriptionId) {
                    await updateSubscriptionByStripeId({
                        stripeSubscriptionId: subscriptionId,
                        status: 'past_due',
                        currentPeriodEnd: null,
                        cancelAtPeriodEnd: false,
                    });
                }
                break;
            }
        }
    } catch (err) {
        return NextResponse.json(
            { ok: false, error: err instanceof Error ? err.message : 'Webhook processing failed.' },
            { status: 500 }
        );
    }

    return NextResponse.json({ received: true });
}
