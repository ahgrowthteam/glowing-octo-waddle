'use client';

import { useRouter } from 'next/navigation';
import { useCheckout } from '@/components/billing/useCheckout';
import { authClient } from '@/lib/auth-client';
import type { PaidPlanId } from '@/lib/plans';

/**
 * A pricing card button. Signed-out visitors go to sign-in. Signed-in users go to Stripe Checkout
 * for a paid plan, or to their dashboard for the free plan.
 */
export default function PlanButton({
    plan,
    className,
    children,
}: {
    plan: PaidPlanId | 'free';
    className: string;
    children: React.ReactNode;
}) {
    const router = useRouter();
    const { data: session, isPending } = authClient.useSession();
    const { checkout, loadingPlan, error } = useCheckout();

    const handleClick = () => {
        // For paid plans the server checks the session and answers 401, which opens sign-in.
        if (plan !== 'free') checkout(plan);
        else router.push(session ? '/dashboard' : '/sign-in');
    };

    return (
        <>
            <button
                type="button"
                onClick={handleClick}
                disabled={loadingPlan !== null || (plan === 'free' && isPending)}
                aria-busy={loadingPlan !== null}
                className={`${className} cursor-pointer disabled:cursor-wait`}
            >
                {loadingPlan !== null ? 'Please wait…' : children}
            </button>
            {error && (
                <p role="alert" className="mt-2 text-center text-xs text-red-500">
                    {error}
                </p>
            )}
        </>
    );
}
