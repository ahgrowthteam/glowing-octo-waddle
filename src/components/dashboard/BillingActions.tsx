'use client';

import { useState } from 'react';
import { Check, CreditCard, ExternalLink, Loader2, Sparkles } from 'lucide-react';
import { useCheckout } from '@/components/billing/useCheckout';
import type { PaidPlanId, PlanId } from '@/lib/plans';

interface UpgradeOption {
    id: PaidPlanId;
    name: string;
    priceLabel: string;
    billingNote: string;
    badge?: string;
    features: string[];
}

export function ManageBillingButton() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleOpenPortal = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/stripe/portal', { method: 'POST' });
            const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
            if (!res.ok || !data.url) {
                setError(data.error || 'Could not open Stripe billing portal.');
                return;
            }
            window.location.href = data.url;
        } catch {
            setError('Network error opening billing portal.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <button
                type="button"
                onClick={handleOpenPortal}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-white hover:bg-black disabled:opacity-60 transition-colors cursor-pointer"
            >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                <span>Manage billing in Stripe</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
            </button>
            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </div>
    );
}

export function UpgradePlanCards({
    currentPlan,
    options,
}: {
    currentPlan: PlanId;
    options: UpgradeOption[];
}) {
    const { checkout, loadingPlan, error } = useCheckout();

    const visibleOptions = options.filter((opt) => opt.id !== currentPlan);
    if (visibleOptions.length === 0) return null;

    return (
        <section aria-labelledby="upgrade-heading" className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                    <h2 id="upgrade-heading" className="font-display text-lg font-bold">
                        {currentPlan === 'free' ? 'Upgrade your plan' : 'Switch or upgrade plan'}
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                        Secure checkout powered by Stripe. Your plan activates on your account.
                    </p>
                </div>
            </div>

            {error && (
                <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {visibleOptions.map((plan) => {
                    const isPopular = plan.id === 'yearly';
                    return (
                        <div
                            key={plan.id}
                            className={`rounded-2xl p-5 flex flex-col justify-between border ${
                                isPopular
                                    ? 'bg-[#091526] text-white border-emerald-400'
                                    : 'bg-cream/60 text-ink border-ink/10'
                            }`}
                        >
                            <div>
                                {plan.badge && (
                                    <div className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-black mb-2">
                                        <Sparkles className="w-3 h-3" />
                                        <span>{plan.badge}</span>
                                    </div>
                                )}
                                <h3 className="font-display text-base font-bold">{plan.name}</h3>
                                <div className="mt-2 flex items-baseline gap-1">
                                    <span className="font-display text-2xl font-black">{plan.priceLabel}</span>
                                </div>
                                <p className={`text-[11px] mt-0.5 ${isPopular ? 'text-emerald-300' : 'text-ink-muted'}`}>
                                    {plan.billingNote}
                                </p>

                                <ul className="mt-4 space-y-1.5 text-xs">
                                    {plan.features.map((feat) => (
                                        <li key={feat} className="flex items-start gap-2">
                                            <Check
                                                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                                    isPopular ? 'text-emerald-400' : 'text-emerald-700'
                                                }`}
                                            />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <button
                                type="button"
                                onClick={() => checkout(plan.id)}
                                disabled={loadingPlan !== null}
                                className={`mt-5 w-full rounded-xl py-2.5 px-3 text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                                    isPopular
                                        ? 'bg-emerald-400 hover:bg-emerald-300 text-black'
                                        : 'bg-ink hover:bg-black text-white'
                                }`}
                            >
                                {loadingPlan === plan.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                <span>Get {plan.name}</span>
                            </button>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
