import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FinalCta from '@/components/home/FinalCta';
import ToolsHubClient from '@/components/tools/ToolsHubClient';
import ToolInlineUpsell from '@/components/tools/ToolInlineUpsell';
import ToolPostSuccessToast from '@/components/tools/ToolPostSuccessToast';
import { AP_EXAMS, TOOLS, TOOLS_HUB_INFO, TOOL_CATEGORIES } from '@/data/tools';
import { buildToolsHubJsonLd, type JsonLdFaqItem } from '@/lib/tools/jsonld';
import { buildToolMetadata } from '@/lib/tools/metadata';

const PAGE_TITLE = 'Free Student Tools: GPA, STEM & AI Prep | ExamGhost';
const PAGE_DESCRIPTION =
    'Use 33 free student calculators, citation builders, Canvas utilities, and AI study helpers in your browser with no sign-up for GPA, AP curves, and STEM.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/tools',
    keywords: [
        'free student tools',
        'college gpa calculator',
        'final grade calculator',
        'ap score calculator',
        'ai study helper',
        'citation generator',
        'canvas tab switch test',
    ],
    ogAlt: 'ExamGhost Free Student Tools',
});

const HUB_FAQS: JsonLdFaqItem[] = [
    {
        q: 'Do ExamGhost free student tools require an account or login?',
        a: 'Every calculator, converter, citation formatter, and AI study helper on /tools runs directly in your browser without creating an account, verifying an email, or entering a credit card.',
    },
    {
        q: 'Which tools run 100% client-side in the browser?',
        a: 'All 18 deterministic utilities (including the GPA calculator, final grade calculator, weighted grade calculator, 15 AP score estimators, Canvas tab-switch test, Quizlet-to-Anki converter, sig-fig calculator, RREF matrix solver, truth table generator, K-map solver, curve fitting tool, sentence diagrammer, EZ-Grader, and all four citation builders) run locally in JavaScript with zero server API calls.',
    },
    {
        q: 'How do the AI study helpers work without signing up?',
        a: 'The 15 AI study tools send your pasted notes, prompt, or word problem through ExamGhost’s server-side AI endpoint with built-in size limits and fair-use rate limiting. Outputs include study guides, Cornell notes, flashcards, schedules, outlines, and explanations.',
    },
    {
        q: 'How do these free web tools connect to the ExamGhost Chrome extension?',
        a: 'ExamGhost is an AI Chrome extension that answers quiz and homework questions right on the page, with an explanation. It works across Canvas, Blackboard, Moodle, Pearson MyLab, Cengage WebAssign, and 23 more platforms, with a free plan (5 free solves/day, no card required).',
    },
];

const VERIFIED_PLATFORM_LINKS: { label: string; href: string }[] = [
    { label: 'Canvas LMS guide', href: '/canvas-lms-quiz-solver' },
    { label: 'Blackboard guide', href: '/blackboard-quiz-solver' },
    { label: 'Moodle guide', href: '/moodle-quiz-solver' },
    { label: 'Pearson MyLab & Mastering', href: '/pearson-mylab-mastering-solver' },
    { label: 'Cengage MindTap & WebAssign', href: '/cengage-mindtap-webassign-solver' },
    { label: 'Gradescope guide', href: '/gradescope-exam-solver' },
    { label: 'Canvas quiz log guide', href: '/blog/canvas-quiz-log-explained-what-professors-see' },
    { label: 'Does Canvas detect extensions?', href: '/blog/does-canvas-detect-extensions-2026' },
    { label: 'Try free Canvas demo', href: '/canvas-quiz-solver-free-demo' },
    { label: 'All ExamGhost features', href: '/features' },
    { label: 'Compare study tools', href: '/compare' },
];

export default function ToolsHubPage() {
    const deterministicCount = TOOLS.filter((t) => t.execution === 'deterministic').length;
    const aiCount = TOOLS.filter((t) => t.execution === 'ai').length;
    const jsonLd = buildToolsHubJsonLd(TOOLS, HUB_FAQS, TOOLS_HUB_INFO.lastModified, AP_EXAMS);

    return (
        <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <Navbar />
            <main id="main-content" className="flex-1">
                <section className="pt-8 sm:pt-12 pb-8 sm:pb-10">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6">
                        <nav
                            aria-label="Breadcrumb"
                            className="text-xs font-medium text-ink-muted mb-3 flex flex-wrap items-center gap-1.5"
                        >
                            <Link href="/" className="hover:text-ink transition-colors">
                                Home
                            </Link>
                            <ChevronRight className="w-3.5 h-3.5 text-ink-muted/60 shrink-0" aria-hidden="true" />
                            <span className="text-ink-secondary" aria-current="page">
                                Free Tools
                            </span>
                        </nav>

                        <div className="flex flex-wrap items-center gap-2 mb-4">
                            <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary bg-paper border border-ink/[0.09] rounded-full px-3.5 py-1.5 shadow-xs">
                                <span className="w-2 h-2 rounded-full bg-emeraldBrand" aria-hidden="true" />
                                {TOOLS.length} free student tools
                            </span>
                            <span className="inline-flex items-center rounded-full bg-surface-subtle border border-ink/[0.08] px-3 py-1 text-xs font-medium text-ink-secondary">
                                Free online, no sign-up
                            </span>
                        </div>

                        <h1 className="font-display text-[34px] sm:text-[48px] lg:text-[52px] font-bold tracking-[-0.035em] leading-[1.05] text-ink mb-4 max-w-4xl">
                            Free student tools for grades, STEM, and exam prep
                        </h1>
                        <p className="aeo-summary text-base sm:text-lg text-ink-muted leading-relaxed max-w-3xl mb-6">
                            Use {TOOLS.length} free calculators, citation formatters, Canvas utilities, and AI study
                            helpers directly in your browser without creating an account. Need an on-page Canvas quiz
                            solver, screenshot solver, or exam solver while studying? ExamGhost is an AI Chrome
                            extension that answers quiz and homework questions on the page, with an explanation. Free
                            plan available (5 free solves/day, no card).
                        </p>

                        <dl className="grid grid-cols-3 gap-px bg-ink/[0.08] rounded-2xl border border-ink/[0.09] overflow-hidden max-w-2xl mb-8">
                            {[
                                { n: String(deterministicCount), l: 'instant browser tools' },
                                { n: String(aiCount), l: 'AI study helpers' },
                                { n: '0', l: 'sign-ups required' },
                            ].map((stat) => (
                                <div key={stat.l} className="bg-paper px-4 py-3.5">
                                    <dt className="sr-only">{stat.l}</dt>
                                    <dd className="font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
                                        {stat.n}
                                    </dd>
                                    <dd className="text-xs text-ink-muted mt-0.5">{stat.l}</dd>
                                </div>
                            ))}
                        </dl>

                        <ToolsHubClient tools={TOOLS} />

                        <ToolInlineUpsell
                            className="mt-10"
                            slug="tools-hub"
                            toolName="Free Student Tools"
                            category="hub"
                        />
                    </div>
                </section>

                <section className="bg-paper border-y border-ink/[0.08] py-12 sm:py-16">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
                        <div className="max-w-3xl">
                            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink mb-3">
                                Built for fast coursework checks and exam review
                            </h2>
                            <p className="text-[15.5px] text-ink-secondary leading-relaxed mb-4">
                                Each utility is designed for a specific academic task rather than burying inputs behind
                                login walls or vague marketing copy. Deterministic calculators execute right inside your
                                browser tab with sample presets, while AI study tools turn your notes, syllabi, and
                                rubrics into structured review materials you can copy or export.
                            </p>
                            <p className="text-sm text-ink-muted leading-relaxed">
                                Academic integrity reminder: AI outputs can make mistakes and should be verified against
                                your textbook or syllabus. Always follow your instructor&apos;s and school&apos;s rules
                                on graded assessments.
                            </p>
                            <p className="mt-3 text-xs font-medium text-ink-muted">
                                Updated <time dateTime={TOOLS_HUB_INFO.lastModified}>Nov 28, 2026</time> · Built by{' '}
                                <Link
                                    href="/about"
                                    className="underline decoration-ink/20 hover:text-ink transition-colors"
                                >
                                    ExamGhost
                                </Link>
                            </p>
                        </div>

                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {TOOL_CATEGORIES.map((cat) => (
                                <div
                                    key={cat.id}
                                    className="rounded-2xl border border-ink/[0.09] bg-surface-subtle/50 p-5"
                                >
                                    <h3 className="font-display text-base font-bold text-ink mb-1.5">{cat.label}</h3>
                                    <p className="text-sm text-ink-muted leading-relaxed">{cat.description}</p>
                                </div>
                            ))}
                        </div>

                        <div>
                            <h2 className="font-display text-lg font-bold text-ink mb-3">
                                15 AP Exam Score Calculators
                            </h2>
                            <div className="flex flex-wrap gap-2">
                                {AP_EXAMS.map((exam) => (
                                    <Link
                                        key={exam.slug}
                                        href={`/tools/ap-score-calculator/${exam.slug}`}
                                        className="inline-flex items-center rounded-full border border-ink/[0.12] bg-paper px-4 py-2 text-sm text-ink-secondary hover:border-cobalt hover:text-cobalt transition-colors"
                                    >
                                        {exam.shortName}
                                    </Link>
                                ))}
                                <Link
                                    href="/tools/ap-score-calculator"
                                    className="inline-flex items-center rounded-full border border-ink/[0.12] bg-surface-subtle px-4 py-2 text-sm font-medium text-ink hover:border-cobalt hover:text-cobalt transition-colors"
                                >
                                    Compare all 15 AP curves
                                </Link>
                            </div>
                        </div>

                        <div>
                            <h2 className="font-display text-lg font-bold text-ink mb-3">
                                Supported LMS guides and ExamGhost resources
                            </h2>
                            <div className="flex flex-wrap gap-2">
                                {VERIFIED_PLATFORM_LINKS.map((item) => (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className="inline-flex items-center rounded-full border border-ink/[0.12] bg-paper px-4 py-2 text-sm text-ink-secondary hover:border-cobalt hover:text-cobalt transition-colors"
                                    >
                                        {item.label}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="py-12 sm:py-16">
                    <div className="max-w-3xl mx-auto px-4 sm:px-6">
                        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-center text-ink mb-8">
                            Questions about ExamGhost free tools
                        </h2>
                        <div className="divide-y divide-ink/[0.08] border-y border-ink/[0.08]">
                            {HUB_FAQS.map((f) => (
                                <details key={f.q} className="group py-4 sm:py-5">
                                    <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-display font-semibold text-ink [&::-webkit-details-marker]:hidden">
                                        <h3 className="text-base sm:text-[17px] leading-snug group-hover:text-cobalt transition-colors">
                                            {f.q}
                                        </h3>
                                        <span className="w-8 h-8 rounded-full bg-surface-subtle border border-ink/[0.08] text-ink-muted grid place-items-center shrink-0 transition-colors group-open:bg-surface-dark group-open:text-white group-open:border-surface-dark">
                                            <ChevronDown
                                                className="w-4 h-4 transition-transform duration-200 group-open:rotate-180"
                                                aria-hidden="true"
                                            />
                                        </span>
                                    </summary>
                                    <p className="mt-3 pr-10 text-[15px] text-ink-muted leading-relaxed">{f.a}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>
            </main>
            <FinalCta />
            <Footer hideCta />
            <ToolPostSuccessToast
                slug="tools-hub"
                toolName="Free Student Tools"
                category="hub"
                autoShowDelayMs={2200}
            />
        </div>
    );
}
