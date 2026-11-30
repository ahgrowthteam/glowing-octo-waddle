export type PlanId = 'free' | 'monthly' | 'yearly' | 'lifetime';
export type PaidPlanId = Exclude<PlanId, 'free'>;

export interface PlanDefinition {
    id: PlanId;
    name: string;
    priceLabel: string;
    billingNote: string;
    badge?: string;
    dailyLimit: number | null; // null = unlimited
    features: string[];
    stripeMode?: 'subscription' | 'payment';
    amountCents: number;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
    free: {
        id: 'free',
        name: 'Free',
        priceLabel: '$0',
        billingNote: 'No card needed',
        dailyLimit: 5,
        amountCents: 0,
        features: [
            '5 solves a day',
            'All answer styles',
            'Snap-It on free solves',
        ],
    },
    monthly: {
        id: 'monthly',
        name: 'Monthly',
        priceLabel: '$19/mo',
        billingNote: 'Cancel anytime',
        dailyLimit: null,
        stripeMode: 'subscription',
        amountCents: 1900,
        features: [
            'Unlimited solves, screenshots included',
            'Scan page + Alt+S snips',
            'Priority support',
        ],
    },
    yearly: {
        id: 'yearly',
        name: 'Academic Year',
        priceLabel: '$99/yr',
        billingNote: '$8.25 a month · best value',
        badge: 'Most popular · Save 57%',
        dailyLimit: null,
        stripeMode: 'subscription',
        amountCents: 9900,
        features: [
            'Unlimited solves, screenshots included',
            'Scan page + Alt+S snips',
            'Priority support',
        ],
    },
    lifetime: {
        id: 'lifetime',
        name: 'Lifetime',
        priceLabel: '$199',
        billingNote: 'Pay once, keep it',
        dailyLimit: null,
        stripeMode: 'payment',
        amountCents: 19900,
        features: [
            'Unlimited solves, screenshots included',
            'Scan page + Alt+S snips',
            'All future updates',
        ],
    },
};

export function isPaidPlanId(value: unknown): value is PaidPlanId {
    return value === 'monthly' || value === 'yearly' || value === 'lifetime';
}

export function isPlanId(value: unknown): value is PlanId {
    return value === 'free' || isPaidPlanId(value);
}

export function getPlanDefinition(plan: string | null | undefined): PlanDefinition {
    if (isPlanId(plan)) return PLANS[plan];
    return PLANS.free;
}
