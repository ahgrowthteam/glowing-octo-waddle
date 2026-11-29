'use client';

import React, { useMemo, useState } from 'react';
import { BookMarked, CheckSquare, Loader2, Printer, Square } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import { escapeHtml, printHtmlDocument } from '@/lib/tools/m4-export';
import { normalizeStudyGuideResult } from '@/lib/tools/m4-normalize';
import { emitToolSuccess } from '@/lib/tools/upsell';

type ExamFocus = 'broad' | 'definitions' | 'problem-solving';

const PRESETS: {
    label: string;
    courseName: string;
    examFocus: ExamFocus;
    notes: string;
}[] = [
    {
        label: 'Sample: Cellular Respiration',
        courseName: 'AP Biology',
        examFocus: 'broad',
        notes:
            'Cellular respiration converts glucose and oxygen into ATP, CO2, and water. Glycolysis occurs in the cytosol (net 2 ATP, 2 NADH, 2 pyruvate). Pyruvate oxidation converts pyruvate to acetyl-CoA in the mitochondrial matrix. The Krebs cycle produces NADH, FADH2, and 2 ATP per glucose. Oxidative phosphorylation via the electron transport chain and ATP synthase generates about 26-28 ATP using oxygen as the final electron acceptor. Anaerobic fermentation regenerates NAD+ when oxygen is absent.',
    },
    {
        label: 'Sample: Derivatives & Rates',
        courseName: 'Calculus I',
        examFocus: 'problem-solving',
        notes:
            'Power rule d/dx(x^n) = nx^(n-1). Product rule (fg)\' = f\'g + fg\'. Quotient rule (f/g)\' = (f\'g - fg\')/g^2. Chain rule d/dx f(g(x)) = f\'(g(x))g\'(x). Critical points occur where f\'(x) = 0 or f\'(x) is undefined. Related rates link changing quantities via implicit differentiation with respect to time t.',
    },
];

export default function AiStudyGuideGeneratorWidget() {
    const [notes, setNotes] = useState(PRESETS[0].notes);
    const [courseName, setCourseName] = useState(PRESETS[0].courseName);
    const [examFocus, setExamFocus] = useState<ExamFocus>('broad');
    const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
    const [clientError, setClientError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run } = useAiTool<
        { notes: string; courseName?: string; examFocus: ExamFocus },
        Record<string, unknown>
    >('ai-study-guide-generator');

    const normalized = useMemo(() => (data ? normalizeStudyGuideResult(data) : null), [data]);

    const markdownText = useMemo(() => {
        if (!normalized) return '';
        const lines: string[] = [`# ${normalized.title}`, ''];
        if (normalized.overview) {
            lines.push(normalized.overview, '');
        }
        if (normalized.keyConcepts.length > 0) {
            lines.push('## Key Concepts');
            normalized.keyConcepts.forEach((c) => {
                lines.push(`- **${c.term}**: ${c.explanation}${c.example ? ` (Example: ${c.example})` : ''}`);
            });
            lines.push('');
        }
        if (normalized.formulasOrRules.length > 0) {
            lines.push('## Formulas & Core Rules');
            normalized.formulasOrRules.forEach((f) => lines.push(`- ${f}`));
            lines.push('');
        }
        if (normalized.reviewChecklist.length > 0) {
            lines.push('## Review Checklist');
            normalized.reviewChecklist.forEach((r) => lines.push(`- [ ] ${r}`));
            lines.push('');
        }
        if (normalized.practicePrompts.length > 0) {
            lines.push('## Practice Prompts');
            normalized.practicePrompts.forEach((p, idx) => lines.push(`${idx + 1}. ${p}`));
        }
        return lines.join('\n').trim();
    }, [normalized]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = notes.trim();
        if (!trimmed) {
            setClientError('Paste lecture notes or textbook excerpts first.');
            return;
        }
        if (trimmed.length > 8000) {
            setClientError('Notes exceed the 8,000-character limit.');
            return;
        }
        setClientError(null);
        setCheckedItems({});
        await run({
            notes: trimmed,
            courseName: courseName.trim().slice(0, 150) || undefined,
            examFocus,
        });
    };

    const handlePrint = () => {
        if (!normalized) return;
        const bodyHtml = `
            <div class="sheet-header">
                <h1 class="sheet-title">${escapeHtml(normalized.title)}</h1>
                <span class="sheet-meta">ExamGhost Study Guide</span>
            </div>
            ${normalized.overview ? `<div class="card-box"><h2>Overview</h2><p>${escapeHtml(normalized.overview)}</p></div>` : ''}
            ${
                normalized.keyConcepts.length > 0
                    ? `<div class="card-box"><h2>Key Concepts</h2><ul>${normalized.keyConcepts
                          .map(
                              (c) =>
                                  `<li><strong>${escapeHtml(c.term)}</strong>: ${escapeHtml(c.explanation)}${
                                      c.example ? ` <em>(Ex: ${escapeHtml(c.example)})</em>` : ''
                                  }</li>`
                          )
                          .join('')}</ul></div>`
                    : ''
            }
            ${
                normalized.formulasOrRules.length > 0
                    ? `<div class="card-box"><h2>Formulas &amp; Rules</h2><ul>${normalized.formulasOrRules
                          .map((f) => `<li><span class="mono-formula">${escapeHtml(f)}</span></li>`)
                          .join('')}</ul></div>`
                    : ''
            }
            ${
                normalized.reviewChecklist.length > 0
                    ? `<div class="card-box"><h2>Review Checklist</h2><ul>${normalized.reviewChecklist
                          .map((r) => `<li>&#9744; ${escapeHtml(r)}</li>`)
                          .join('')}</ul></div>`
                    : ''
            }
            ${
                normalized.practicePrompts.length > 0
                    ? `<div class="card-box"><h2>Practice Prompts</h2><ol>${normalized.practicePrompts
                          .map((p) => `<li>${escapeHtml(p)}</li>`)
                          .join('')}</ol></div>`
                    : ''
            }
        `;
        printHtmlDocument(normalized.title, bodyHtml);
        emitToolSuccess({ slug: 'ai-study-guide-generator', action: 'export', label: 'Print / Save PDF' });
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setNotes(p.notes);
                        setCourseName(p.courseName);
                        setExamFocus(p.examFocus);
                        setClientError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="sgg-notes" className="text-sm font-semibold text-ink">
                            Lecture notes or reading excerpt
                        </label>
                        <AiCharCounter value={notes} max={8000} />
                    </div>
                    <textarea
                        id="sgg-notes"
                        rows={5}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Paste class notes, textbook summaries, or chapter outlines..."
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="grid sm:grid-cols-3 gap-3 items-end">
                    <div className="space-y-1">
                        <label htmlFor="sgg-course" className="block text-xs font-semibold text-ink-secondary">
                            Course name (optional)
                        </label>
                        <input
                            id="sgg-course"
                            type="text"
                            maxLength={150}
                            value={courseName}
                            onChange={(e) => setCourseName(e.target.value)}
                            placeholder="e.g. AP Biology, CHEM 101"
                            className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        />
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="sgg-focus" className="block text-xs font-semibold text-ink-secondary">
                            Exam focus
                        </label>
                        <select
                            id="sgg-focus"
                            value={examFocus}
                            onChange={(e) => setExamFocus(e.target.value as ExamFocus)}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            <option value="broad">Broad exam review</option>
                            <option value="definitions">Key terms &amp; definitions</option>
                            <option value="problem-solving">Formulas &amp; problem-solving</option>
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="btn-dark px-5 py-2.5 text-sm disabled:opacity-60 justify-center"
                    >
                        {status === 'loading' ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Building...</span>
                            </>
                        ) : (
                            <>
                                <BookMarked className="w-4 h-4" aria-hidden="true" />
                                <span>Generate Study Guide</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            {(clientError || (status === 'error' && error)) && (
                <AiErrorBanner
                    error={clientError ?? error ?? 'Unable to build study guide.'}
                    code={clientError ? 'CLIENT_VALIDATION' : errorCode}
                    retryAfterSeconds={retryAfterSeconds}
                />
            )}

            {status === 'success' && normalized && (
                <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/40 p-4 sm:p-5 space-y-4">
                    <AiResultHeader
                        toolId="ai-study-guide-generator"
                        title={normalized.title}
                        model={model}
                        cached={cached}
                        copyText={markdownText}
                        downloadFile={{
                            filename: 'study-guide.md',
                            content: markdownText,
                            mimeType: 'text/markdown;charset=utf-8',
                        }}
                        extraActions={
                            <button
                                type="button"
                                onClick={handlePrint}
                                className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                            >
                                <Printer className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                <span>Print / Save PDF</span>
                            </button>
                        }
                    />

                    {normalized.overview && (
                        <div className="rounded-xl border border-ink/[0.08] bg-paper p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-1">
                                Overview
                            </p>
                            <p className="text-sm text-ink-secondary leading-relaxed">{normalized.overview}</p>
                        </div>
                    )}

                    {normalized.keyConcepts.length > 0 && (
                        <div className="space-y-2.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                                Key concepts ({normalized.keyConcepts.length})
                            </p>
                            <div className="grid sm:grid-cols-2 gap-3">
                                {normalized.keyConcepts.map((c, idx) => (
                                    <div
                                        key={`${c.term}-${idx}`}
                                        className="rounded-xl border border-ink/[0.08] bg-paper p-3.5 space-y-1.5"
                                    >
                                        <h4 className="font-display text-sm font-bold text-ink">{c.term}</h4>
                                        {c.explanation && (
                                            <p className="text-sm text-ink-secondary leading-relaxed">
                                                {c.explanation}
                                            </p>
                                        )}
                                        {c.example && (
                                            <p className="text-xs text-cobalt bg-cobalt-soft/50 rounded-lg px-2.5 py-1.5">
                                                Example: {c.example}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {normalized.formulasOrRules.length > 0 && (
                        <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                                Formulas &amp; core rules
                            </p>
                            <ul className="space-y-1.5">
                                {normalized.formulasOrRules.map((item, idx) => (
                                    <li
                                        key={idx}
                                        className="font-mono text-xs sm:text-sm bg-surface-subtle/80 border border-ink/[0.07] rounded-lg px-3 py-2 text-ink"
                                    >
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="grid md:grid-cols-2 gap-3">
                        {normalized.reviewChecklist.length > 0 && (
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                                    Interactive review checklist
                                </p>
                                <ul className="space-y-1">
                                    {normalized.reviewChecklist.map((item, idx) => {
                                        const isDone = Boolean(checkedItems[idx]);
                                        return (
                                            <li key={idx}>
                                                <button
                                                    type="button"
                                                    aria-pressed={isDone}
                                                    onClick={() =>
                                                        setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                                                    }
                                                    className="w-full text-left flex items-start gap-2.5 text-sm text-ink-secondary hover:text-ink py-2 px-2 -mx-2 rounded-lg min-h-[44px] hover:bg-surface-subtle/60 transition-colors"
                                                >
                                                    {isDone ? (
                                                        <CheckSquare
                                                            className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5"
                                                            aria-hidden="true"
                                                        />
                                                    ) : (
                                                        <Square
                                                            className="w-4 h-4 text-ink-muted shrink-0 mt-0.5"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                    <span className={isDone ? 'line-through text-ink-muted' : undefined}>
                                                        {item}
                                                    </span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}

                        {normalized.practicePrompts.length > 0 && (
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                                    Self-test practice prompts
                                </p>
                                <ol className="space-y-2 list-decimal list-inside text-sm text-ink-secondary leading-relaxed">
                                    {normalized.practicePrompts.map((prompt, idx) => (
                                        <li key={idx}>{prompt}</li>
                                    ))}
                                </ol>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
