import React from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { ToolDefinition } from '@/data/tools';
import { TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

export interface ToolFormula {
    name: string;
    expression: string;
    explanation: string;
    variables?: { symbol: string; meaning: string }[];
}

export interface ToolLmsStepGroup {
    lmsName: string;
    steps: string[];
}

export interface ToolWorkedExample {
    title: string;
    scenario: string;
    inputs: string[];
    result: string;
    walkthrough: string;
}

export interface ToolReferenceTable {
    title: string;
    caption?: string;
    headers: string[];
    rows: string[][];
}

export interface ToolFaqItem {
    q: string;
    a: string;
}

export interface ToolEducationalProps {
    howItWorksTitle?: string;
    howItWorksSteps?: { title: string; detail: string }[];
    overviewParagraphs?: string[];
    formulas?: ToolFormula[];
    lmsSteps?: ToolLmsStepGroup[];
    workedExamples?: ToolWorkedExample[];
    referenceTable?: ToolReferenceTable;
    faqs: ToolFaqItem[];
    relatedTools: ToolDefinition[];
    relatedLinks?: { label: string; href: string }[];
    accuracyNote?: string;
    lastModifiedIso?: string;
    lastUpdatedLabel?: string;
}

export default function ToolEducationalContent({
    howItWorksTitle = 'How this tool works',
    howItWorksSteps,
    overviewParagraphs,
    formulas,
    lmsSteps,
    workedExamples,
    referenceTable,
    faqs,
    relatedTools,
    relatedLinks,
    accuracyNote = 'Study helper notice: double-check calculations and AI-generated outputs against your course syllabus, and follow your school’s academic integrity policy on graded assignments.',
    lastModifiedIso = '2026-11-28',
    lastUpdatedLabel = 'Nov 28, 2026',
}: ToolEducationalProps) {
    const hasOverview = (howItWorksSteps && howItWorksSteps.length > 0) || (overviewParagraphs && overviewParagraphs.length > 0);
    const hasFormulasOrTable = (formulas && formulas.length > 0) || Boolean(referenceTable);
    const hasLmsOrExamples = (lmsSteps && lmsSteps.length > 0) || (workedExamples && workedExamples.length > 0);

    return (
        <div>
            {hasOverview && (
                <section className="bg-paper border-y border-ink/[0.08] py-12 sm:py-16">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6">
                        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink mb-5">
                            {howItWorksTitle}
                        </h2>
                        {overviewParagraphs && overviewParagraphs.length > 0 && (
                            <div className="space-y-4 text-[15.5px] text-ink-secondary leading-relaxed max-w-3xl mb-7">
                                {overviewParagraphs.map((para, idx) => (
                                    <p key={idx}>{para}</p>
                                ))}
                            </div>
                        )}
                        {howItWorksSteps && howItWorksSteps.length > 0 && (
                            <ol className="grid md:grid-cols-3 gap-4">
                                {howItWorksSteps.map((step, idx) => (
                                    <li
                                        key={step.title}
                                        className="rounded-2xl border border-ink/[0.09] bg-surface-subtle/50 p-5"
                                    >
                                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-surface-dark text-white font-mono text-xs font-semibold mb-3">
                                            {idx + 1}
                                        </span>
                                        <h3 className="font-display text-base font-bold text-ink mb-1.5">
                                            {step.title}
                                        </h3>
                                        <p className="text-sm text-ink-muted leading-relaxed">{step.detail}</p>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </div>
                </section>
            )}

            {hasFormulasOrTable && (
                <section className="py-12 sm:py-16">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
                        {formulas && formulas.length > 0 && (
                            <div>
                                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink mb-5">
                                    Formulas and rules used
                                </h2>
                                <div className="space-y-4">
                                    {formulas.map((f) => (
                                        <div
                                            key={f.name}
                                            className="rounded-2xl border border-ink/[0.09] bg-paper surface-card p-5 sm:p-6"
                                        >
                                            <h3 className="font-display text-lg font-bold text-ink mb-2">
                                                {f.name}
                                            </h3>
                                            <pre className="font-mono text-sm bg-surface-subtle/80 border border-ink/[0.09] rounded-xl px-4 py-3 text-ink overflow-x-auto mb-3 whitespace-pre-wrap">
                                                {f.expression}
                                            </pre>
                                            <p className="text-sm text-ink-secondary leading-relaxed mb-3">
                                                {f.explanation}
                                            </p>
                                            {f.variables && f.variables.length > 0 && (
                                                <dl className="grid sm:grid-cols-2 gap-2 pt-3 border-t border-ink/[0.07] text-sm">
                                                    {f.variables.map((v) => (
                                                        <div key={v.symbol} className="flex items-baseline gap-2">
                                                            <dt className="font-mono font-semibold text-cobalt shrink-0">
                                                                {v.symbol}
                                                            </dt>
                                                            <dd className="text-ink-muted">{v.meaning}</dd>
                                                        </div>
                                                    ))}
                                                </dl>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {referenceTable && (
                            <div>
                                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink mb-4">
                                    {referenceTable.title}
                                </h2>
                                {referenceTable.caption && (
                                    <p className="text-sm text-ink-muted mb-4">{referenceTable.caption}</p>
                                )}
                                <div className="overflow-x-auto rounded-2xl border border-ink/[0.09] bg-paper surface-card">
                                    <table className="w-full text-left border-collapse text-sm">
                                        <thead>
                                            <tr className="bg-surface-subtle/80 border-b border-ink/[0.08]">
                                                {referenceTable.headers.map((header) => (
                                                    <th
                                                        key={header}
                                                        scope="col"
                                                        className="px-4 py-3 font-display font-semibold text-ink whitespace-nowrap"
                                                    >
                                                        {header}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-ink/[0.07] tabular-nums">
                                            {referenceTable.rows.map((row, rowIdx) => (
                                                <tr key={rowIdx} className="hover:bg-surface-subtle/35">
                                                    {row.map((cell, cellIdx) => (
                                                        <td
                                                            key={cellIdx}
                                                            className={`px-4 py-3 ${
                                                                cellIdx === 0
                                                                    ? 'font-medium text-ink'
                                                                    : 'text-ink-secondary'
                                                            }`}
                                                        >
                                                            {cell}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {hasLmsOrExamples && (
                <section className="bg-paper border-y border-ink/[0.08] py-12 sm:py-16">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-12">
                        {lmsSteps && lmsSteps.length > 0 && (
                            <div>
                                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink mb-5">
                                    Where to find your numbers in your LMS
                                </h2>
                                <div className="grid md:grid-cols-2 gap-4">
                                    {lmsSteps.map((group) => (
                                        <div
                                            key={group.lmsName}
                                            className="rounded-2xl border border-ink/[0.09] bg-surface-subtle/50 p-5"
                                        >
                                            <h3 className="font-display text-base font-bold text-ink mb-3">
                                                {group.lmsName}
                                            </h3>
                                            <ol className="space-y-2 text-sm text-ink-secondary list-decimal list-inside leading-relaxed">
                                                {group.steps.map((s, idx) => (
                                                    <li key={idx}>{s}</li>
                                                ))}
                                            </ol>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {workedExamples && workedExamples.length > 0 && (
                            <div>
                                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-ink mb-5">
                                    Worked examples
                                </h2>
                                <div className="grid md:grid-cols-2 gap-4">
                                    {workedExamples.map((ex) => (
                                        <article
                                            key={ex.title}
                                            className="rounded-2xl border border-ink/[0.09] bg-paper surface-card p-5 flex flex-col"
                                        >
                                            <h3 className="font-display text-base font-bold text-ink mb-1.5">
                                                {ex.title}
                                            </h3>
                                            <p className="text-sm text-ink-muted mb-3">{ex.scenario}</p>
                                            <ul className="space-y-1 text-xs font-mono text-ink-secondary bg-surface-subtle/70 border border-ink/[0.07] rounded-xl p-3 mb-3">
                                                {ex.inputs.map((inp, idx) => (
                                                    <li key={idx}>{inp}</li>
                                                ))}
                                            </ul>
                                            <p className="text-sm font-semibold text-emeraldBrand mb-2">
                                                Result: {ex.result}
                                            </p>
                                            <p className="text-sm text-ink-secondary leading-relaxed mt-auto">
                                                {ex.walkthrough}
                                            </p>
                                        </article>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {faqs.length > 0 && (
                <section className="py-12 sm:py-16">
                    <div className="max-w-3xl mx-auto px-4 sm:px-6">
                        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-center text-ink mb-8">
                            Frequently asked questions
                        </h2>
                        <div className="divide-y divide-ink/[0.08] border-y border-ink/[0.08]">
                            {faqs.map((f) => (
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
            )}

            <section className="py-10 sm:py-12 border-t border-ink/[0.08] bg-paper/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
                    <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/60 px-4 py-3 space-y-1.5">
                        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                            {accuracyNote}
                        </p>
                        <p className="text-xs font-medium text-ink-muted">
                            Updated <time dateTime={lastModifiedIso}>{lastUpdatedLabel}</time> · Built by{' '}
                            <Link
                                href="/about"
                                className="underline decoration-ink/20 hover:text-ink transition-colors"
                            >
                                ExamGhost
                            </Link>
                        </p>
                    </div>
                    <div>
                        <h2 className="font-display text-lg font-bold text-ink mb-3">
                            Related study tools and guides
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            {relatedTools.slice(0, 6).map((rt) => (
                                <Link
                                    key={rt.slug}
                                    href={rt.href}
                                    className="inline-flex items-center rounded-full border border-ink/[0.12] bg-paper px-4 py-2 text-sm text-ink-secondary hover:border-cobalt hover:text-cobalt transition-colors"
                                >
                                    {rt.shortTitle}
                                </Link>
                            ))}
                            {relatedLinks?.map((rl) => {
                                const resolvedLabel =
                                    rl.label === rl.href
                                        ? (TOOL_PLATFORM_LINK_LABELS[rl.href] ?? rl.label)
                                        : rl.label;
                                return (
                                    <Link
                                        key={rl.href}
                                        href={rl.href}
                                        className="inline-flex items-center rounded-full border border-ink/[0.12] bg-paper px-4 py-2 text-sm text-ink-secondary hover:border-cobalt hover:text-cobalt transition-colors"
                                    >
                                        {resolvedLabel}
                                    </Link>
                                );
                            })}
                            <Link
                                href="/tools"
                                className="inline-flex items-center rounded-full border border-ink/[0.12] bg-surface-subtle px-4 py-2 text-sm font-medium text-ink hover:border-cobalt hover:text-cobalt transition-colors"
                            >
                                All 33 free tools
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
