import type { PaidPlanId } from '@/lib/plans';
import { stripeRequest } from '@/lib/stripe';
import {
    getUserSubscription,
    hasLiveStripeSubscription,
    upsertSubscriptionFromCheckout,
} from '@/lib/subscriptions';

/**
 * Saves a completed checkout. Used by both the webhook and the dashboard's return-from-Stripe sync.
 * A lifetime purchase first stops the old subscription from renewing, so nobody pays for both.
 * If that Stripe call fails this throws before saving, and the webhook retry runs it again.
 */
export async function fulfillCheckout(
    secretKey: string,
    input: Parameters<typeof upsertSubscriptionFromCheckout>[0] & { plan: PaidPlanId }
) {
    if (input.plan === 'lifetime') {
        const existing = await getUserSubscription(input.userId ?? '', input.email);
        if (existing && hasLiveStripeSubscription(existing)) {
            await stripeRequest(`/subscriptions/${existing.stripeSubscriptionId}`, secretKey, {
                method: 'POST',
                params: { cancel_at_period_end: true },
            });
        }
    }
    return upsertSubscriptionFromCheckout(input);
}

/** Newer Stripe API versions moved the period end onto the subscription items. */
export function periodEndIso(sub: {
    current_period_end?: number;
    items?: { data?: Array<{ current_period_end?: number }> };
}): string | null {
    const seconds = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end;
    return seconds ? new Date(seconds * 1000).toISOString() : null;
}
