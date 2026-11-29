import React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FinalCta from "@/components/home/FinalCta";
import { FAQS, FAQ_GROUPS } from "@/data/faqs";
import { PLATFORMS_DATA } from "@/data/platforms";

const URL = "https://www.examghost.com/faq";
const TITLE = "ExamGhost FAQ: Pricing, Platforms and How It Works";
const DESCRIPTION =
    "Short answers about ExamGhost: how it works, supported platforms, the free tier (5 solves a day), plans from $19/month, refunds and privacy.";

const PLATFORM_NAMES = `${PLATFORMS_DATA.slice(0, -1).map((p) => p.name).join(", ")} and ${PLATFORMS_DATA[PLATFORMS_DATA.length - 1].name}`;

// Override the "platforms" row on /faq only so src/data/faqs.ts (home: true rows) stays 100% untouched for /.
const FAQ_ITEMS = FAQS.map((f) =>
    f.id === "platforms"
        ? {
              ...f,
              a: `ExamGhost has dedicated pages for ${PLATFORMS_DATA.length} platforms: ${PLATFORM_NAMES}. On any other page, double-click works on most quiz layouts, and Alt+S solves whatever you can see in a screenshot.`,
          }
        : f
);

const slug = (g: string) => g.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebPage",
            "@id": `${URL}#webpage`,
            url: URL,
            name: TITLE,
            description: DESCRIPTION,
            inLanguage: "en-US",
            dateModified: "2026-11-28",
            isPartOf: { "@id": "https://www.examghost.com/#website" },
            breadcrumb: { "@id": `${URL}#breadcrumb` },
            speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".aeo-summary"] },
        },
        {
            "@type": "FAQPage",
            "@id": `${URL}#faqpage`,
            url: URL,
            mainEntity: FAQ_ITEMS.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
        },
        {
            "@type": "BreadcrumbList",
            "@id": `${URL}#breadcrumb`,
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://www.examghost.com" },
                { "@type": "ListItem", position: 2, name: "FAQ", item: URL },
            ],
        },
    ],
};

export default function FAQPage() {
    return (
        <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <Navbar />
            <main id="main-content" className="flex-1">

            <section className="pt-10 sm:pt-14 pb-8 sm:pb-12 border-b border-ink/[0.08]">
                <div className="max-w-5xl mx-auto px-4 sm:px-6">
                    <p className="text-sm font-medium text-cobalt mb-3">Frequently asked questions</p>
                    <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-[-0.03em] leading-[1.05] text-ink mb-4">
                        Questions, answered.
                    </h1>
                    <p className="aeo-summary text-base sm:text-lg text-ink-muted max-w-[60ch] leading-relaxed">
                        Find direct answers about how ExamGhost works across {PLATFORMS_DATA.length} named LMS and homework platforms and 13 academic subjects, including double-click solving, Alt+1/2/3 modes, Alt+S screenshot snips, the 5-solve daily free tier, $19/month to $199 lifetime plans, 14-day refunds, and how question data is handled by FoundryOne LLC.
                    </p>

                    <nav aria-label="FAQ topics" className="lg:hidden flex flex-wrap gap-2 mt-6">
                        {FAQ_GROUPS.map((g) => (
                            <a
                                key={g}
                                href={`#${slug(g)}`}
                                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-ink/[0.1] bg-paper text-sm font-medium text-ink-secondary hover:border-cobalt/40 hover:text-ink transition-colors"
                            >
                                <span>{g}</span>
                                <span className="font-mono text-xs text-ink-muted tabular-nums">
                                    {FAQ_ITEMS.filter((f) => f.group === g).length}
                                </span>
                            </a>
                        ))}
                    </nav>
                </div>
            </section>

            <section className="py-12 sm:py-16">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 grid lg:grid-cols-[220px_minmax(0,1fr)] gap-10 lg:gap-14 items-start">
                    <aside className="hidden lg:block sticky top-24">
                        <p className="text-xs font-semibold text-ink-muted mb-3">Topics</p>
                        <nav aria-label="FAQ topics" className="divide-y divide-ink/[0.08] border-y border-ink/[0.08]">
                            {FAQ_GROUPS.map((g) => {
                                const count = FAQ_ITEMS.filter((f) => f.group === g).length;
                                return (
                                    <a
                                        key={g}
                                        href={`#${slug(g)}`}
                                        className="flex items-center justify-between py-3 text-sm font-medium text-ink-secondary hover:text-cobalt transition-colors"
                                    >
                                        <span>{g}</span>
                                        <span className="font-mono text-xs text-ink-muted tabular-nums">{count}</span>
                                    </a>
                                );
                            })}
                        </nav>
                        <div className="mt-6 rounded-xl bg-surface-subtle border border-ink/[0.08] p-4 text-xs text-ink-muted leading-relaxed">
                            Still stuck? Email{" "}
                            <a
                                href="mailto:support@examghost.com"
                                className="font-medium text-ink underline underline-offset-4 decoration-ink/25 hover:text-cobalt hover:decoration-cobalt"
                            >
                                support@examghost.com
                            </a>{" "}
                            or open the{" "}
                            <Link
                                href="/contact"
                                className="font-medium text-ink underline underline-offset-4 decoration-ink/25 hover:text-cobalt hover:decoration-cobalt"
                            >
                                contact page
                            </Link>
                            .
                        </div>
                    </aside>

                    <div className="space-y-12">
                        {FAQ_GROUPS.map((g) => {
                            const items = FAQ_ITEMS.filter((f) => f.group === g);
                            return (
                                <div key={g} id={slug(g)} className="scroll-mt-24">
                                    <div className="flex items-baseline justify-between gap-4 mb-4">
                                        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink">
                                            {g}
                                        </h2>
                                        <span className="font-mono text-xs text-ink-muted tabular-nums">
                                            {items.length} questions
                                        </span>
                                    </div>
                                    <div className="divide-y divide-ink/[0.08] border-y border-ink/[0.08]">
                                        {items.map((f) => (
                                            <details key={f.id} id={f.id} className="group py-4 sm:py-5 scroll-mt-24">
                                                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-display font-semibold text-ink [&::-webkit-details-marker]:hidden">
                                                    <h3 className="text-base sm:text-[17px] leading-snug group-hover:text-cobalt transition-colors">
                                                        {f.q}
                                                    </h3>
                                                    <span className="w-8 h-8 rounded-full bg-surface-subtle border border-ink/[0.08] text-ink-muted grid place-items-center shrink-0 transition-colors group-open:bg-surface-dark group-open:text-white group-open:border-surface-dark">
                                                        <ChevronDown className="w-4 h-4 transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
                                                    </span>
                                                </summary>
                                                <p className="mt-3 pr-10 max-w-[66ch] text-[15px] text-ink-muted leading-relaxed">
                                                    {f.a}
                                                </p>
                                            </details>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}

                        <p className="lg:hidden text-sm text-ink-muted pt-2">
                            Still stuck? Email{" "}
                            <a
                                href="mailto:support@examghost.com"
                                className="underline underline-offset-4 decoration-ink/30 hover:decoration-cobalt hover:text-cobalt text-ink"
                            >
                                support@examghost.com
                            </a>{" "}
                            or see the{" "}
                            <Link
                                href="/contact"
                                className="underline underline-offset-4 decoration-ink/30 hover:decoration-cobalt hover:text-cobalt text-ink"
                            >
                                contact page
                            </Link>
                            .
                        </p>
                    </div>
                </div>
            </section>

            </main>
            <FinalCta />
            <Footer hideCta />
        </div>
    );
}
