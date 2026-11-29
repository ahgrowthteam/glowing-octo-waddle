import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Check, ChevronDown, ExternalLink, Info, Lock } from "lucide-react";
import { FaChrome } from "react-icons/fa";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { HeroVideo } from "@/components/home/HomeHero";
import FinalCta from "@/components/home/FinalCta";
import Reveal from "@/components/home/Reveal";
import { INSTALL_URL, DEMO_URL } from "@/components/home/config";
import { PLATFORMS_DATA, PLATFORM_BY_SLUG, type Platform } from "@/data/platforms";
import { platformEditorialFor, type PlatformEditorialEntry } from "@/data/platform-editorial";
import { platformFactsFor, type PlatformFactEntry } from "@/data/platform-facts";

function get(slug: string): Platform {
    const p = PLATFORM_BY_SLUG[slug];
    if (!p) throw new Error(`No platform data for ${slug}`);
    return p;
}

function fmtDate(iso: string) {
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    });
}

function host(u: string) {
    try {
        return new URL(u).hostname.replace(/^www\./, "");
    } catch {
        return u;
    }
}

function fallbackFaqsFor(p: Platform) {
    return [
        {
            q: `Does ExamGhost work on ${p.name}?`,
            a: `Yes. Install the Chromium extension, open your ${p.name} ${p.kind.toLowerCase()}, and double-click a question for an answer and explanation.`,
        },
        {
            q: `What ${p.name} question types are supported?`,
            a: `${p.types.join(", ")}. For graphs, diagrams, or custom canvases, press Alt+S to draw a screenshot box around the question.`,
        },
        {
            q: `Can I use it on graded ${p.name} work?`,
            a: "Many instructors restrict AI tools on graded assessments, and you are responsible for following your course academic integrity policy. Use ExamGhost for practice sets, homework review, and studying.",
        },
    ];
}

const SEO_OVERRIDES: Record<string, { title: string; h1: string }> = {
    "canvas-lms-quiz-solver": {
        title: "Canvas Quiz Solver: Classic & New Quizzes (Free)",
        h1: "Canvas Quiz Solver and Homework Helper for Chrome",
    },
    "blackboard-quiz-solver": {
        title: "Blackboard Quiz Solver: Original & Ultra (Free)",
        h1: "Blackboard Quiz Solver for Original and Ultra Courses",
    },
    "moodle-quiz-solver": {
        title: "Moodle Quiz Solver: Cloze & Matching Helper",
        h1: "Moodle Quiz Solver for Cloze, Calculated, and Custom Themes",
    },
    "d2l-brightspace-quiz-solver": {
        title: "D2L Brightspace Quiz Solver: Free Chrome Tool",
        h1: "D2L Brightspace Quiz Solver and Homework Helper",
    },
    "schoology-quiz-solver": {
        title: "Schoology Quiz Solver: Assessments & TEIs (Free)",
        h1: "Schoology Quiz Solver and Assessment Helper",
    },
    "google-forms-quiz-solver": {
        title: "Google Forms Quiz Solver: Grids & Quizzes (Free)",
        h1: "Google Forms Quiz Solver with Step-by-Step Explanations",
    },
    "mcgraw-hill-connect-aleks-solver": {
        title: "McGraw Hill Connect & ALEKS Solver (Free Plan)",
        h1: "McGraw Hill Connect and ALEKS Homework Helper",
    },
    "pearson-mylab-mastering-solver": {
        title: "Pearson MyLab & Mastering Helper (Free Plan)",
        h1: "Pearson MyLab and Mastering Homework Helper",
    },
};

function fallbackSeoFor(slug: string, p: Platform) {
    if (SEO_OVERRIDES[slug]) return SEO_OVERRIDES[slug];
    const noun = slug.includes("quiz-solver") ? "Quiz Solver" : "Homework Helper";
    const candidates = [
        `${p.name} ${noun}: AI Chrome Extension, Free Plan`,
        `${p.name} ${noun}: AI Extension, Free Plan`,
        `${p.name} ${noun} (AI, Free Plan)`,
        `${p.name} ${noun}`,
    ];
    const title = candidates.find((t) => t.length <= 60) ?? candidates[candidates.length - 1];
    return { title, h1: `${p.name} ${noun} with step-by-step explanations` };
}

function fallbackBreadcrumbLabel(slug: string, p: Platform) {
    const noun = slug.includes("quiz-solver") ? "Quiz Solver" : "Homework Helper";
    return `${p.name} ${noun}`;
}

function resolveRelated(slug: string, ed: PlatformEditorialEntry | undefined): Platform[] {
    if (ed && ed.relatedSlugs.length > 0) {
        const picked = ed.relatedSlugs
            .filter((s) => s !== slug)
            .map((s) => PLATFORM_BY_SLUG[s])
            .filter((x): x is Platform => Boolean(x && x.indexable));
        if (picked.length > 0) return picked.slice(0, 6);
    }
    return PLATFORMS_DATA.filter((x) => x.slug !== slug && x.indexable).slice(0, 6);
}

export function leanPlatformMetadata(slug: string): Metadata {
    const p = get(slug);
    const ed = platformEditorialFor(slug);
    const fallbackSeo = fallbackSeoFor(slug, p);
    const title = ed?.metaTitle ?? fallbackSeo.title;
    const description =
        ed?.metaDescription ??
        ([
            `${p.note} Use double-click, or press Alt+S to solve from a screenshot. Free plan available.`,
            `${p.note} Double-click or Alt+S screenshot. Free plan available.`,
            `${p.note} Free plan available.`,
        ].find((d) => d.length <= 155) ??
            `${p.note.slice(0, 120).trimEnd()}… Free plan.`);
    const url = `https://www.examghost.com/${slug}`;

    return {
        title: { absolute: title },
        description,
        alternates: { canonical: url },
        ...(p.indexable ? {} : { robots: { index: false, follow: true } }),
        openGraph: {
            title,
            description,
            url,
            siteName: "ExamGhost",
            type: "website",
            locale: "en_US",
            images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: title }],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: ["/og-image.jpg"],
        },
    };
}

export default function LeanPlatform({ slug }: { slug: string }) {
    const p = get(slug);
    const ed = platformEditorialFor(slug);
    const fact: PlatformFactEntry | undefined = platformFactsFor(slug);
    const fallbackSeo = fallbackSeoFor(slug, p);

    const pageTitle = ed?.metaTitle ?? fallbackSeo.title;
    const h1 = ed?.h1 ?? fallbackSeo.h1;
    const breadcrumbLabel = ed?.breadcrumbLabel ?? fallbackBreadcrumbLabel(slug, p);
    const faqs = ed?.faqs ?? fallbackFaqsFor(p);
    const related = resolveRelated(slug, ed);
    const docsUrls = fact?.officialDocsUrls.filter((u) => /^https?:\/\//.test(u)) ?? [];
    const lastChecked = fact?.lastChecked ?? "2026-11-27";

    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebPage",
                "@id": `https://www.examghost.com/${slug}#webpage`,
                url: `https://www.examghost.com/${slug}`,
                name: pageTitle,
                description: ed?.metaDescription ?? p.note,
                inLanguage: "en-US",
                isPartOf: { "@id": "https://www.examghost.com/#website" },
                about: { "@id": `https://www.examghost.com/${slug}#app` },
                dateModified: lastChecked,
                ...(docsUrls.length > 0 ? { citation: docsUrls } : {}),
                breadcrumb: { "@id": `https://www.examghost.com/${slug}#breadcrumb` },
                speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".aeo-summary"] },
            },
            {
                "@type": "SoftwareApplication",
                "@id": `https://www.examghost.com/${slug}#app`,
                name: "ExamGhost",
                applicationCategory: "EducationalApplication",
                operatingSystem: "Chrome, Edge, Brave, Arc",
                url: "https://www.examghost.com",
                publisher: { "@id": "https://www.examghost.com/#organization" },
                featureList: [
                    "Double-click inline solving",
                    "Alt+S screenshot snip with LaTeX OCR",
                    "Scan page & answer batch mode",
                    "Alt+1 Quick, Alt+2 Highlight, and Alt+3 Explain modes",
                    "13 core academic subjects",
                ],
                offers: [
                    {
                        "@type": "Offer",
                        name: "Free",
                        price: "0",
                        priceCurrency: "USD",
                        priceValidUntil: "2026-12-31",
                        availability: "https://schema.org/InStock",
                        description: "5 free solves per day, no credit card required",
                    },
                    {
                        "@type": "Offer",
                        name: "Monthly",
                        price: "19",
                        priceCurrency: "USD",
                        priceValidUntil: "2026-12-31",
                        availability: "https://schema.org/InStock",
                        description: "Unlimited solves and Alt+S screenshot snips, 14-day money-back guarantee",
                    },
                    {
                        "@type": "Offer",
                        name: "Yearly",
                        price: "99",
                        priceCurrency: "USD",
                        priceValidUntil: "2026-12-31",
                        availability: "https://schema.org/InStock",
                        description: "Full annual access across supported platforms, 14-day money-back guarantee",
                    },
                    {
                        "@type": "Offer",
                        name: "Lifetime",
                        price: "199",
                        priceCurrency: "USD",
                        priceValidUntil: "2026-12-31",
                        availability: "https://schema.org/InStock",
                        description: "One-time payment with ongoing access and 14-day money-back guarantee",
                    },
                ],
            },
            {
                "@type": "HowTo",
                name: `How to study on ${p.name} with ExamGhost`,
                step: [
                    {
                        "@type": "HowToStep",
                        position: 1,
                        name: "Double-click or press Alt+S",
                        text: `Open your ${p.name} question in Chrome, Edge, Brave, or Arc and double-click the prompt, or press Alt+S to drag a capture box around graphs, diagrams, or equations.`,
                    },
                    {
                        "@type": "HowToStep",
                        position: 2,
                        name: "Choose your solver mode",
                        text: "Use Quick (Alt+1) to fill and copy, Highlight (Alt+2) to mark the right choice with a checkmark, Explain (Alt+3) for step-by-step reasoning, or Scan page & answer on multi-question sheets.",
                    },
                    {
                        "@type": "HowToStep",
                        position: 3,
                        name: "Verify steps and follow course rules",
                        text: "Check the worked steps and formatting against your coursework while following your instructor's policy on AI study aids.",
                    },
                ],
            },
            {
                "@type": "FAQPage",
                mainEntity: faqs.map((item) => ({
                    "@type": "Question",
                    name: item.q,
                    acceptedAnswer: { "@type": "Answer", text: item.a },
                })),
            },
            {
                "@type": "BreadcrumbList",
                "@id": `https://www.examghost.com/${slug}#breadcrumb`,
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.examghost.com" },
                    { "@type": "ListItem", position: 2, name: breadcrumbLabel, item: `https://www.examghost.com/${slug}` },
                ],
            },
        ],
    };

    return (
        <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <Navbar />

            <main id="main-content" className="flex-1">
                <section className="relative pt-10 sm:pt-16 pb-14 sm:pb-18 overflow-hidden">
                    <div className="relative max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-12 items-center">
                        <div className="text-center lg:text-left">
                            <p className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary bg-paper border border-ink/[0.09] rounded-full px-3.5 py-1.5 mb-5 shadow-xs">
                                <span className="w-2 h-2 rounded-full bg-emeraldBrand" aria-hidden="true" />
                                {p.kind}
                            </p>
                            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[52px] font-bold tracking-[-0.035em] leading-[1.06] text-ink mb-4">
                                {h1}
                            </h1>
                            {ed ? (
                                <>
                                    <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-xl mx-auto lg:mx-0 mb-4">
                                        {ed.heroSubtitle}
                                    </p>
                                    <p className="aeo-summary text-[15px] text-ink-muted leading-relaxed max-w-xl mx-auto lg:mx-0 mb-7 bg-paper border border-ink/[0.08] rounded-2xl px-4 py-3.5 text-left">
                                        {ed.aeoSummary}
                                    </p>
                                </>
                            ) : (
                                <p className="aeo-summary text-base sm:text-lg text-ink-muted leading-relaxed max-w-lg mx-auto lg:mx-0 mb-7">
                                    {p.note}
                                </p>
                            )}
                            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                                <a
                                    href={INSTALL_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-dark px-7 py-3.5 sm:py-4 text-[15px] sm:text-base shadow-lift"
                                >
                                    <FaChrome className="w-4 h-4 text-sky" aria-hidden="true" />
                                    Add to Chrome — it&apos;s free
                                </a>
                                <Link href={DEMO_URL} className="btn-soft px-7 py-3.5 sm:py-4 text-[15px] sm:text-base">
                                    <span className="w-2 h-2 rounded-full bg-emeraldBrand" aria-hidden="true" />
                                    Try the live demo
                                </Link>
                            </div>
                        </div>

                        <div className="relative">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -inset-4 rounded-[32px] bg-[radial-gradient(circle_at_30%_20%,rgba(59,91,219,0.12),transparent_65%)] -z-10"
                            />
                            <div className="rounded-2xl sm:rounded-3xl bg-paper p-2 sm:p-2.5 ring-1 ring-ink/[0.09] shadow-lift">
                                <div className="flex items-center gap-2 rounded-xl bg-surface-subtle border border-ink/[0.07] px-3 py-2 mb-2">
                                    <span className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                                    </span>
                                    <span className="ml-1 flex-1 min-w-0 inline-flex items-center gap-1.5 rounded-lg bg-paper border border-ink/[0.07] px-2.5 py-1 text-[11px] font-mono text-ink-muted">
                                        <Lock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                        <span className="truncate">
                                            {p.name} · {p.kind}
                                        </span>
                                    </span>
                                    <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emeraldBrand-soft border border-emeraldBrand/20 px-2.5 py-0.5 text-[11px] font-semibold text-emeraldBrand shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emeraldBrand" aria-hidden="true" />
                                        ExamGhost · Active
                                    </span>
                                </div>
                                <HeroVideo slot={slug} />
                            </div>
                        </div>
                    </div>
                </section>

                {ed ? (
                    <>
                        <section className="py-12 sm:py-16 bg-paper border-y border-ink/[0.08]">
                            <Reveal className="max-w-4xl mx-auto px-4 sm:px-6">
                                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] mb-5">
                                    {ed.workflowHeading}
                                </h2>
                                <div className="space-y-4 text-[15.5px] text-ink-secondary leading-relaxed">
                                    {ed.workflowParagraphs.map((para, idx) => (
                                        <p key={idx}>{para}</p>
                                    ))}
                                </div>
                            </Reveal>
                        </section>

                        <section className="py-12 sm:py-16">
                            <Reveal className="max-w-4xl mx-auto px-4 sm:px-6">
                                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] mb-6">
                                    Question formats on {p.name}
                                </h2>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    {ed.questionFormats.map((fmt) => (
                                        <div
                                            key={fmt.label}
                                            className="bg-paper rounded-2xl border border-ink/[0.09] p-5 surface-card"
                                        >
                                            <h3 className="font-display text-base font-bold text-ink mb-2 flex items-start gap-2">
                                                <span className="w-5 h-5 mt-0.5 rounded-full bg-emeraldBrand-soft text-emeraldBrand grid place-items-center shrink-0">
                                                    <Check className="w-3 h-3" strokeWidth={2.75} aria-hidden="true" />
                                                </span>
                                                <span>{fmt.label}</span>
                                            </h3>
                                            <p className="text-sm text-ink-secondary leading-relaxed">{fmt.detail}</p>
                                        </div>
                                    ))}
                                </div>
                            </Reveal>
                        </section>

                        <section className="py-12 sm:py-16 bg-paper border-y border-ink/[0.08]">
                            <Reveal className="max-w-4xl mx-auto px-4 sm:px-6">
                                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] mb-6">
                                    Using ExamGhost on {p.name}
                                </h2>
                                <div className="grid md:grid-cols-3 gap-4">
                                    <div className="rounded-2xl border border-ink/[0.09] bg-surface-subtle/50 p-5">
                                        <h3 className="font-display text-base font-bold text-ink mb-2">
                                            Double-click &amp; scan
                                        </h3>
                                        <p className="text-sm text-ink-secondary leading-relaxed">
                                            {ed.examghostUsage.doubleClickNotes}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border border-ink/[0.09] bg-surface-subtle/50 p-5">
                                        <h3 className="font-display text-base font-bold text-ink mb-2">
                                            Alt+S screenshot
                                        </h3>
                                        <p className="text-sm text-ink-secondary leading-relaxed">
                                            {ed.examghostUsage.snapItNotes}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border border-cobalt/25 bg-cobalt-soft/35 p-5">
                                        <h3 className="font-display text-base font-bold text-cobalt mb-2">
                                            Solver modes
                                        </h3>
                                        <p className="text-sm text-ink leading-relaxed">
                                            {ed.examghostUsage.modeRecommendation}
                                        </p>
                                    </div>
                                </div>
                            </Reveal>
                        </section>

                        <section className="py-12 sm:py-16">
                            <Reveal className="max-w-4xl mx-auto px-4 sm:px-6">
                                <div className="bg-paper rounded-2xl border border-ink/[0.09] p-6 sm:p-8 surface-card">
                                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] mb-4">
                                        Scope &amp; verified limits
                                    </h2>
                                    <ul className="space-y-2.5 text-[15px] text-ink-secondary leading-relaxed mb-5">
                                        {ed.verifiedLimitations.map((lim) => (
                                            <li key={lim} className="flex gap-2.5">
                                                <Info className="w-4 h-4 mt-1 text-cobalt shrink-0" aria-hidden="true" />
                                                <span>{lim}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    {docsUrls.length > 0 && (
                                        <p className="text-xs text-ink-muted border-t border-ink/[0.06] pt-4 leading-relaxed">
                                            Docs verified {fmtDate(lastChecked)}:{" "}
                                            {docsUrls.map((u, idx) => (
                                                <span key={u}>
                                                    <a
                                                        href={u}
                                                        target="_blank"
                                                        rel="noopener noreferrer nofollow"
                                                        className="underline underline-offset-2 hover:text-cobalt inline-flex items-center gap-0.5 transition-colors"
                                                    >
                                                        {host(u)}
                                                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                                    </a>
                                                    {idx < docsUrls.length - 1 ? ", " : ""}
                                                </span>
                                            ))}
                                            {slug === "canvas-lms-quiz-solver" && (
                                                <>
                                                    {" "}· Related Canvas reference guides:{" "}
                                                    <Link
                                                        href="/blog/canvas-quiz-log-explained-what-professors-see"
                                                        className="underline underline-offset-2 hover:text-cobalt transition-colors"
                                                    >
                                                        Canvas quiz log explained
                                                    </Link>{" "}
                                                    and{" "}
                                                    <Link
                                                        href="/blog/does-canvas-detect-extensions-2026"
                                                        className="underline underline-offset-2 hover:text-cobalt transition-colors"
                                                    >
                                                        Canvas extension &amp; MV3 sandbox guide
                                                    </Link>
                                                    .
                                                </>
                                            )}
                                        </p>
                                    )}
                                </div>
                            </Reveal>
                        </section>
                    </>
                ) : (
                    <>
                        <section className="py-14 sm:py-16 bg-paper border-y border-ink/[0.08]">
                            <Reveal className="max-w-3xl mx-auto px-4 sm:px-6">
                                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-center mb-7">
                                    Question types on {p.name}
                                </h2>
                                <ul className="flex flex-wrap justify-center gap-2.5">
                                    {p.types.map((t) => (
                                        <li
                                            key={t}
                                            className="inline-flex items-center gap-2.5 bg-surface-subtle/70 rounded-xl border border-ink/[0.09] px-4 py-2.5 text-[15px] font-medium text-ink"
                                        >
                                            <span className="w-5 h-5 rounded-full bg-emeraldBrand-soft text-emeraldBrand grid place-items-center shrink-0">
                                                <Check className="w-3 h-3" strokeWidth={2.75} aria-hidden="true" />
                                            </span>
                                            <span>{t}</span>
                                        </li>
                                    ))}
                                </ul>
                            </Reveal>
                        </section>

                        {p.blurb && (
                            <section className="py-14 sm:py-16">
                                <Reveal className="max-w-3xl mx-auto px-4 sm:px-6">
                                    <div className="bg-paper rounded-2xl border border-ink/[0.09] p-6 sm:p-8 shadow-xs text-center">
                                        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] mb-4">
                                            About {p.name} {p.kind.toLowerCase()}
                                        </h2>
                                        <p className="text-[16.5px] sm:text-[17px] text-ink-secondary leading-relaxed">
                                            {p.blurb}
                                        </p>
                                    </div>
                                </Reveal>
                            </section>
                        )}
                    </>
                )}

                <section className="py-14 sm:py-20 bg-paper border-y border-ink/[0.08]">
                    <Reveal className="max-w-3xl mx-auto px-4 sm:px-6">
                        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-center mb-8">
                            Questions
                        </h2>
                        <div className="divide-y divide-ink/[0.08] border-y border-ink/[0.08]">
                            {faqs.map((item) => (
                                <details key={item.q} className="group py-4 sm:py-5">
                                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-display font-semibold text-ink [&::-webkit-details-marker]:hidden">
                                        <h3 className="text-base sm:text-[17px] leading-snug group-hover:text-cobalt transition-colors">
                                            {item.q}
                                        </h3>
                                        <span className="w-8 h-8 rounded-full bg-surface-subtle border border-ink/[0.08] text-ink-muted grid place-items-center shrink-0 transition-colors group-open:bg-surface-dark group-open:text-white group-open:border-surface-dark">
                                            <ChevronDown
                                                className="w-4 h-4 transition-transform duration-200 group-open:rotate-180"
                                                aria-hidden="true"
                                            />
                                        </span>
                                    </summary>
                                    <p className="mt-3 pr-10 text-[15px] text-ink-muted leading-relaxed">{item.a}</p>
                                </details>
                            ))}
                        </div>
                    </Reveal>
                </section>

                {related.length > 0 && (
                    <section className="pt-12 pb-6">
                        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
                            <p className="text-sm font-semibold text-ink-muted mb-4">Related platforms</p>
                            <ul className="flex flex-wrap justify-center gap-2">
                                {related.map((r) => (
                                    <li key={r.slug}>
                                        <Link
                                            href={`/${r.slug}`}
                                            className="inline-block rounded-full border border-ink/[0.12] bg-paper px-4 py-2 text-sm text-ink-secondary hover:border-cobalt hover:text-cobalt transition-colors"
                                        >
                                            {r.name}
                                        </Link>
                                    </li>
                                ))}
                                <li>
                                    <Link
                                        href="/features"
                                        className="inline-block rounded-full bg-surface-dark text-white px-4 py-2 text-sm font-medium hover:bg-ink-secondary transition-colors"
                                    >
                                        See all features
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </section>
                )}
            </main>

            <FinalCta />
            <Footer hideCta />
        </div>
    );
}
