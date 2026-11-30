'use client';

import { useEffect, useState } from 'react';
import type { PaidPlanId } from '@/lib/plans';

interface BillingResponse {
    url?: string;
    error?: string;
    redirect?: string;
    portal?: boolean;
}

async function postBilling(path: string, body?: unknown) {
    const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    });
    return { res, data: (await res.json()) as BillingResponse };
}

/** Starts Stripe Checkout. Existing subscribers are sent to the billing portal instead. */
export function useCheckout() {
    const [loadingPlan, setLoadingPlan] = useState<PaidPlanId | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Pressing Back on the Stripe page can restore this page as it was, with the button still loading.
    useEffect(() => {
        const reset = (e: PageTransitionEvent) => {
            if (e.persisted) setLoadingPlan(null);
        };
        window.addEventListener('pageshow', reset);
        return () => window.removeEventListener('pageshow', reset);
    }, []);

    const checkout = async (plan: PaidPlanId) => {
        setLoadingPlan(plan);
        setError(null);
        try {
            let { res, data } = await postBilling('/api/stripe/checkout', { plan });
            if (res.status === 401 && data.redirect) {
                window.location.assign(data.redirect);
                return;
            }
            if (data.portal) ({ res, data } = await postBilling('/api/stripe/portal'));
            if (res.ok && data.url) {
                window.location.assign(data.url);
                return;
            }
            setError(data.error || 'Unable to start checkout.');
        } catch {
            setError('Network error starting checkout.');
        }
        // Only cleared on failure, so the buttons stay disabled while the browser leaves the page.
        setLoadingPlan(null);
    };

    return { checkout, loadingPlan, error };
}
