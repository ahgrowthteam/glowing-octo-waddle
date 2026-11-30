import React from "react";
import Reveal from "./Reveal";
import Link from "next/link";
import { Check } from "lucide-react";
import PlanButton from "./PlanButton";

const PLANS = [
    {
        id: "free" as const,
        name: "Free",
        price: "$0",
        unit: "",
        note: "No card needed",
        features: ["5 solves a day", "All answer styles", "Snap-It on free solves"],
        cta: "Start free",
        featured: false,
    },
    {
        id: "monthly" as const,
        name: "Monthly",
        price: "$19",
        unit: "/mo",
        note: "Cancel anytime",
        features: ["Unlimited solves, screenshots included", "Scan page + Alt+S snips", "Priority support"],
        cta: "Get Monthly",
        featured: false,
    },
    {
        id: "yearly" as const,
        name: "Academic Year",
        price: "$99",
        unit: "/yr",
        note: "$8.25 a month · best value",
        features: ["Unlimited solves, screenshots included", "Scan page + Alt+S snips", "Priority support"],
        cta: "Get Academic Year",
        featured: true,
    },
    {
        id: "lifetime" as const,
        name: "Lifetime",
        price: "$199",
        unit: " once",
        note: "Pay once, keep it",
        features: ["Unlimited solves, screenshots included", "Scan page + Alt+S snips", "All future updates"],
        cta: "Get Lifetime",
        featured: false,
    },
];

export default function HomePricing() {
    return (
        <section id="pricing" className="py-16 sm:py-24 scroll-mt-20">
            <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <div className="text-center max-w-xl mx-auto mb-12">
                    <h2 className="font-display text-[32px] sm:text-[46px] font-bold tracking-[-0.03em] text-ink leading-[1.06] mb-3">
                        Simple pricing
                    </h2>
                    <p className="text-base sm:text-lg text-ink-muted">
                        Start free. Upgrade when you need unlimited. 14-day money-back guarantee. Prices in USD.
                    </p>
                    <p className="mt-3 text-sm text-ink-muted">
                        Comparing options?{" "}
                        <Link href="/compare" className="font-semibold text-ink underline underline-offset-4 decoration-ink/25 hover:decoration-ink">
                            See how other extensions price their plans
                        </Link>
                    </p>
                </div>

                <Reveal className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                    {PLANS.map((p) => (
                        <div
                            key={p.name}
                            className={`relative rounded-2xl p-6 flex flex-col transition-all duration-200 ${
                                p.featured
                                    ? "dark-surface bg-surface-dark text-white surface-dark-card ring-1 ring-cobalt"
                                    : p.name === "Free"
                                    ? "bg-surface-subtle/80 border border-ink/[0.09] hover:border-ink/20"
                                    : "bg-paper border border-ink/[0.09] shadow-xs hover:border-ink/20 hover:shadow-card"
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <h3 className="font-display text-lg font-bold">{p.name}</h3>
                                {p.featured && (
                                    <span className="rounded-md bg-cobalt px-2.5 py-0.5 text-[11px] font-semibold text-white shrink-0">
                                        Most popular
                                    </span>
                                )}
                            </div>
                            <p className="flex items-baseline gap-1 mb-1">
                                <span className="font-display text-4xl font-bold tabular-nums">{p.price}</span>
                                <span className={`font-mono text-xs ${p.featured ? "text-white/60" : "text-ink-muted"}`}>{p.unit}</span>
                                {p.featured && (
                                    <span className="ml-auto rounded-md bg-emeraldBrand/20 border border-emeraldBrand/35 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#6EE7B7]">
                                        Save 57%
                                    </span>
                                )}
                            </p>
                            <p className={`text-[13px] pb-5 mb-5 border-b ${p.featured ? "text-white/65 border-white/[0.12]" : "text-ink-muted border-ink/[0.08]"}`}>
                                {p.note}
                            </p>
                            <ul className="space-y-2.5 mb-6 text-[14px] flex-1">
                                {p.features.map((f) => (
                                    <li key={f} className="flex items-start gap-2">
                                        <Check
                                            className={`w-4 h-4 mt-0.5 shrink-0 ${p.featured ? "text-[#6EE7B7]" : "text-emeraldBrand"}`}
                                            aria-hidden="true"
                                        />
                                        <span>{f}</span>
                                    </li>
                                ))}
                            </ul>
                            <PlanButton
                                plan={p.id}
                                className={`inline-flex items-center justify-center rounded-full py-3 text-[15px] font-medium transition-colors ${
                                    p.featured
                                        ? "bg-paper text-ink hover:bg-cobalt-soft font-semibold"
                                        : p.name === "Free"
                                        ? "border border-ink/15 bg-paper text-ink hover:bg-surface-dark hover:text-white"
                                        : "bg-surface-dark text-white hover:bg-ink-secondary"
                                }`}
                            >
                                {p.cta}
                            </PlanButton>
                        </div>
                    ))}
                </Reveal>
                <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-ink-muted">
                    {["No credit card for Free", "Cancel anytime", "14-day money-back guarantee"].map((item) => (
                        <li key={item} className="inline-flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emeraldBrand" aria-hidden="true" />
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
