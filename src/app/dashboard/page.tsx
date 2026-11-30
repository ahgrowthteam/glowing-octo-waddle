import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Check, KeyRound, ShieldCheck, Zap } from 'lucide-react';
import SignOutButton from '@/components/auth/SignOutButton';
import {
    CopyLicenseButton,
    ManageBillingButton,
    RegenerateKeyButton,
    UpgradePlanCards,
} from '@/components/dashboard/BillingActions';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { getPlanDefinition, isPaidPlanId, PLANS, type PaidPlanId, type PlanId } from '@/lib/plans';
import { getSession } from '@/lib/session';
import { getStripeConfig, stripeRequest } from '@/lib/stripe';
import {
    getUserSubscription,
    getUserUsage,
    isSubscriptionActive,
    todayUtcDate,
} from '@/lib/subscriptions';
import { fulfillCheckout, periodEndIso } from '@/lib/fulfillment';

export const metadata: Metadata = {
    title: 'Dashboard',
    alternates: { canonical: '/dashboard' },
    robots: { index: false, follow: false },
};

interface StripeSessionLookup {
    id: string;
    created?: number;
    payment_status?: string;
    mode?: string;
    customer?: string | null;
    customer_email?: string | null;
    customer_details?: { email?: string | null } | null;
    subscription?: string | null;
    amount_total?: number | null;
    currency?: string | null;
    metadata?: Record<string, string | undefined>;
}

const CHECKOUT_SYNC_WINDOW_SECONDS = 60 * 60;

async function syncCheckoutSessionIfPresent(
    sessionId: string | undefined,
    userId: string,
    email: string
) {
    if (!sessionId) return;
    const stripe = getStripeConfig();
    if (!stripe.secretKey) return;

    try {
        const checkout = await stripeRequest<StripeSessionLookup>(
            `/checkout/sessions/${encodeURIComponent(sessionId)}`,
            stripe.secretKey
        );
        if (checkout.payment_status !== 'paid' && checkout.payment_status !== 'no_payment_required') {
            return;
        }
        const metaUserId = checkout.metadata?.userId;
        const metaEmail = (
            checkout.metadata?.email ||
            checkout.customer_details?.email ||
            checkout.customer_email ||
            ''
        ).toLowerCase();
        if (metaUserId !== userId && metaEmail !== email.toLowerCase()) {
            return;
        }
        // This URL stays in browser history. Replaying it must not bring back a canceled or revoked
        // plan, so only a fresh checkout that hasn't been saved yet is applied.
        if (!checkout.created || Date.now() / 1000 - checkout.created > CHECKOUT_SYNC_WINDOW_SECONDS) {
            return;
        }
        const saved = await getUserSubscription(userId, email);
        if (saved?.stripeCheckoutSessionId === checkout.id) return;

        const plan: PaidPlanId = isPaidPlanId(checkout.metadata?.plan)
            ? checkout.metadata.plan
            : checkout.mode === 'payment'
              ? 'lifetime'
              : 'monthly';

        let currentPeriodEnd: string | null = null;
        let status = 'active';
        if (checkout.subscription) {
            const sub = await stripeRequest<Parameters<typeof periodEndIso>[0] & { status?: string }>(
                `/subscriptions/${checkout.subscription}`,
                stripe.secretKey
            );
            status = sub.status || status;
            currentPeriodEnd = periodEndIso(sub);
        }

        await fulfillCheckout(stripe.secretKey, {
            userId,
            email,
            plan,
            status,
            stripeCustomerId: checkout.customer ?? null,
            stripeSubscriptionId: checkout.subscription ?? null,
            stripeCheckoutSessionId: checkout.id,
            stripePriceId: null,
            amountPaidCents: checkout.amount_total ?? null,
            currency: checkout.currency ?? 'usd',
            currentPeriodEnd,
        });
    } catch {
        // Webhook will still reconcile if direct lookup fails
    }
}

export default async function DashboardPage({
    searchParams,
}: {
    searchParams: Promise<{ checkout?: string; session_id?: string }>;
}) {
    const session = await getSession();
    if (!session) redirect('/sign-in');

    const params = await searchParams;
    if (params.checkout === 'success' && params.session_id) {
        await syncCheckoutSessionIfPresent(params.session_id, session.user.id, session.user.email);
    }

    const [subscription, usage] = await Promise.all([
        getUserSubscription(session.user.id, session.user.email),
        getUserUsage(session.user.id, session.user.email),
    ]);

    const isPaidActive = subscription !== null && isSubscriptionActive(subscription);
    const isPastDue = subscription?.status === 'past_due';
    // Admin grants have no Stripe subscription, so they end instead of renewing.
    const endsWithoutRenewal = Boolean(subscription?.cancelAtPeriodEnd || !subscription?.stripeSubscriptionId);

    const activePlanId: PlanId = isPaidActive ? subscription.plan : 'free';
    const planDef = getPlanDefinition(activePlanId);

    const today = todayUtcDate();
    const solvesToday = usage && usage.todayDate === today ? usage.todayCount : 0;
    const totalSolves = usage?.totalCount ?? 0;

    const { name, email, emailVerified, createdAt } = session.user;
    const details = [
        { label: 'Name', value: name },
        { label: 'Email', value: email },
        { label: 'Verification', value: emailVerified ? 'Verified' : 'Pending' },
        {
            label: 'Member since',
            value: new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(createdAt),
        },
    ];

    const upgradeOptions = (['monthly', 'yearly', 'lifetime'] as PaidPlanId[]).map((id) => ({
        id,
        name: PLANS[id].name,
        priceLabel: PLANS[id].priceLabel,
        billingNote: PLANS[id].billingNote,
        badge: PLANS[id].badge,
        features: PLANS[id].features,
    }));

    return (
        <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
            <Navbar />
            <main id="main-content" className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-cobalt mb-2">Dashboard</p>
                        <h1 className="font-display text-3xl sm:text-4xl font-bold break-words">Hi, {name}</h1>
                    </div>
                    <SignOutButton />
                </div>

                {params.checkout === 'success' && (
                    <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
                        {isPaidActive ? (
                            <>
                                Payment confirmed! Your <strong>{planDef.name}</strong> plan is now active.
                            </>
                        ) : (
                            'Thanks! Your payment is still processing. Refresh this page in a minute.'
                        )}
                    </div>
                )}
                {isPastDue && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
                        Your last payment failed, so paid features are paused. Use “Manage billing” to update your card.
                    </div>
                )}
                {params.checkout === 'canceled' && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900">
                        Checkout was canceled. You can upgrade anytime below.
                    </div>
                )}

                {/* Plan & Usage Overview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section
                        aria-labelledby="plan-heading"
                        className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-7 shadow-card flex flex-col justify-between"
                    >
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cobalt">
                                    <ShieldCheck className="w-4 h-4" />
                                    <span>Current Plan</span>
                                </span>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                        isPaidActive
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-black/5 text-ink-muted'
                                    }`}
                                >
                                    {isPastDue
                                        ? 'Payment failed'
                                        : !isPaidActive
                                          ? 'Free Tier'
                                          : subscription.cancelAtPeriodEnd
                                            ? 'Canceling'
                                            : subscription.status}
                                </span>
                            </div>

                            <h2 id="plan-heading" className="font-display text-2xl font-bold">
                                {planDef.name}{' '}
                                <span className="text-base font-semibold text-ink-muted">({planDef.priceLabel})</span>
                            </h2>
                            <p className="text-xs text-ink-muted mt-1">{planDef.billingNote}</p>

                            {subscription?.currentPeriodEnd && isPaidActive && (
                                <p className="text-xs text-ink-muted mt-2">
                                    {endsWithoutRenewal ? 'Access ends on ' : 'Renews on '}
                                    <strong className="text-ink">
                                        {new Intl.DateTimeFormat('en-US', {
                                            dateStyle: 'medium',
                                            timeZone: 'UTC',
                                        }).format(new Date(subscription.currentPeriodEnd))}
                                    </strong>
                                </p>
                            )}

                            <ul className="mt-4 space-y-2 text-xs text-ink">
                                {planDef.features.map((feat) => (
                                    <li key={feat} className="flex items-center gap-2">
                                        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                        <span>{feat}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {isPaidActive && subscription.licenseKey && (
                            <div className="mt-5 pt-4 border-t border-ink/10 space-y-3">
                                <div className="rounded-2xl bg-cream p-3.5 border border-ink/10">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted mb-1">
                                        <KeyRound className="w-3 h-3" />
                                        <span>Extension License Key</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <code className="font-mono text-xs font-bold text-ink select-all truncate">
                                            {subscription.licenseKey}
                                        </code>
                                        <CopyLicenseButton licenseKey={subscription.licenseKey} />
                                    </div>
                                </div>
                                <p className="text-xs text-ink-muted">
                                    Paste this key into the extension’s license screen to activate your plan. It works in one extension only. To move it to another browser, or after reinstalling, regenerate the key.
                                </p>
                                <RegenerateKeyButton />
                            </div>
                        )}
                        {/* Also shown after a failed payment, which is when the portal is needed most. */}
                        {subscription?.stripeCustomerId && (
                            <div className="mt-4">
                                <ManageBillingButton />
                            </div>
                        )}
                    </section>

                    <section
                        aria-labelledby="usage-heading"
                        className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-7 shadow-card flex flex-col justify-between"
                    >
                        <div>
                            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cobalt mb-3">
                                <Zap className="w-4 h-4" />
                                <span>Extension Usage</span>
                            </div>
                            <h2 id="usage-heading" className="font-display text-2xl font-bold">
                                {planDef.dailyLimit === null ? 'Unlimited Solves' : `${solvesToday} / ${planDef.dailyLimit} today`}
                            </h2>
                            <p className="text-xs text-ink-muted mt-1">
                                {planDef.dailyLimit === null
                                    ? 'Screenshots, page scans, and Alt+S snips are unlocked with no daily cap.'
                                    : 'The free limit applies per network and resets at midnight UTC. Free solves aren’t linked to your account, so they don’t appear here.'}
                            </p>
                            {planDef.dailyLimit !== null && (
                                <Link href="/#pricing" className="mt-3 inline-block text-xs font-bold text-cobalt hover:underline">
                                    Compare plans
                                </Link>
                            )}
                            {planDef.dailyLimit !== null && solvesToday > 0 && (
                                <progress
                                    className="mt-3 block w-full h-2 accent-cobalt"
                                    value={solvesToday}
                                    max={planDef.dailyLimit}
                                    aria-label="Free solves used today"
                                />
                            )}

                            <dl className="mt-5 divide-y divide-ink/[0.08] text-sm">
                                <div className="py-2.5 flex justify-between gap-4">
                                    <dt className="text-ink-muted">Solves today</dt>
                                    <dd className="font-semibold">{solvesToday}</dd>
                                </div>
                                <div className="py-2.5 flex justify-between gap-4">
                                    <dt className="text-ink-muted">Total solves</dt>
                                    <dd className="font-semibold">{totalSolves}</dd>
                                </div>
                                <div className="py-2.5 flex justify-between gap-4">
                                    <dt className="text-ink-muted">Last active</dt>
                                    <dd className="font-semibold">
                                        {usage?.lastUsedAt
                                            ? new Intl.DateTimeFormat('en-US', {
                                                  dateStyle: 'medium',
                                                  timeStyle: 'short',
                                                  timeZone: 'UTC',
                                              }).format(new Date(usage.lastUsedAt))
                                            : 'Not used yet'}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </section>
                </div>

                {/* Upgrade options */}
                {activePlanId !== 'lifetime' && (
                    <UpgradePlanCards currentPlan={activePlanId} options={upgradeOptions} />
                )}

                {/* Account details */}
                <section aria-labelledby="account-heading" className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8 shadow-card">
                    <h2 id="account-heading" className="font-display text-lg font-bold mb-4">
                        Your account
                    </h2>
                    <dl className="divide-y divide-ink/[0.08]">
                        {details.map((item) => (
                            <div key={item.label} className="py-3 sm:flex sm:gap-4">
                                <dt className="sm:w-40 shrink-0 text-sm text-ink-muted">{item.label}</dt>
                                <dd className="text-sm font-medium break-all">{item.value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            </main>
            <Footer />
        </div>
    );
}
