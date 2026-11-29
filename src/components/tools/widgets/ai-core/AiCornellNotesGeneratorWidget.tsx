'use client';

import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Loader2, Printer } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import { escapeHtml, printHtmlDocument } from '@/lib/tools/m4-export';
import { normalizeCornellNotesResult } from '@/lib/tools/m4-normalize';
import { emitToolSuccess } from '@/lib/tools/upsell';

const PRESETS: { label: string; topic: string; notes: string }[] = [
    {
        label: 'Sample: US Federalism',
        topic: 'US Federalism & Constitutional Division of Power',
        notes:
            'Federalism divides sovereignty between the national government and state governments. Enumerated powers are granted to Congress under Article I, Section 8, including taxing, coining money, and regulating interstate commerce. The Necessary and Proper Clause enables implied powers (McCulloch v. Maryland). The Tenth Amendment reserves powers not delegated to the federal government to the states or the people. Cooperative federalism uses categorical and block grants to align state policies with national priorities.',
    },
    {
        label: 'Sample: Photosynthesis',
        topic: 'Light-Dependent Reactions & Calvin Cycle',
        notes:
            'Photosynthesis takes place inside chloroplasts. Light-dependent reactions occur across the thylakoid membrane: Photosystem II splits water into O2, protons, and electrons, driving an electron transport chain and ATP synthase. Photosystem I reduces NADP+ to NADPH. The Calvin Cycle occurs in the stroma, where RuBisCO fixes CO2 into 3-PGA, using ATP and NADPH to produce G3P sugars.',
    },
];

export default function AiCornellNotesGeneratorWidget() {
    const [notes, setNotes] = useState(PRESETS[0].notes);
    const [topic, setTopic] = useState(PRESETS[0].topic);
    const [clientError, setClientError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run } = useAiTool<
        { notes: string; topic?: string },
        Record<string, unknown>
    >('ai-cornell-notes-generator');

    const normalized = useMemo(() => (data ? normalizeCornellNotesResult(data) : null), [data]);

    const markdownText = useMemo(() => {
        if (!normalized) return '';
        const lines: string[] = [`# ${normalized.title}`, ''];
        if (normalized.cueQuestions.length > 0) {
            lines.push('## Cue Questions');
            normalized.cueQuestions.forEach((q) => lines.push(`- ${q}`));
            lines.push('');
        }
        if (normalized.mainNotes.length > 0) {
            lines.push('## Main Notes');
            normalized.mainNotes.forEach((sec) => {
                lines.push(`### ${sec.heading}`);
                sec.bullets.forEach((b) => lines.push(`- ${b}`));
                lines.push('');
            });
        }
        if (normalized.summary) {
            lines.push('## Summary', normalized.summary);
        }
        return lines.join('\n').trim();
    }, [normalized]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = notes.trim();
        if (!trimmed) {
            setClientError('Paste lecture notes or a reading excerpt first.');
            return;
        }
        if (trimmed.length > 8000) {
            setClientError('Notes exceed the 8,000-character limit.');
            return;
        }
        setClientError(null);
        await run({
            notes: trimmed,
            topic: topic.trim().slice(0, 200) || undefined,
        });
    };

    const handlePrint = () => {
        if (!normalized) return;
        const bodyHtml = `
            <div class="sheet-header">
                <h1 class="sheet-title">${escapeHtml(normalized.title)}</h1>
                <span class="sheet-meta">Cornell Notes · ExamGhost</span>
            </div>
            <div class="cornell-grid">
                <div class="cornell-cues">
                    <h2 style="margin:0 0 8px;font-size:11pt;">Cue Questions</h2>
                    <ul>
                        ${normalized.cueQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}
                    </ul>
                </div>
                <div class="cornell-notes">
                    <h2 style="margin:0 0 8px;font-size:11pt;">Main Notes</h2>
                    ${normalized.mainNotes
                        .map(
                            (sec) => `
                        <div style="margin-bottom:10px;">
                            <h3 style="margin:0 0 4px;font-size:10.5pt;">${escapeHtml(sec.heading)}</h3>
                            <ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
                        </div>
                    `
                        )
                        .join('')}
                </div>
                <div class="cornell-summary">
                    <h2 style="margin:0 0 4px;font-size:10.5pt;">Summary</h2>
                    <p style="margin:0;">${escapeHtml(normalized.summary)}</p>
                </div>
            </div>
        `;
        printHtmlDocument(normalized.title, bodyHtml);
        emitToolSuccess({ slug: 'ai-cornell-notes-generator', action: 'export', label: 'Print / Save PDF' });
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setNotes(p.notes);
                        setTopic(p.topic);
                        setClientError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                    <label htmlFor="cn-topic" className="block text-xs font-semibold text-ink-secondary">
                        Lecture topic (optional)
                    </label>
                    <input
                        id="cn-topic"
                        type="text"
                        maxLength={200}
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. Week 4: Constitutional Federalism"
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="cn-notes" className="text-sm font-semibold text-ink">
                            Raw lecture transcript or notes
                        </label>
                        <AiCharCounter value={notes} max={8000} />
                    </div>
                    <textarea
                        id="cn-notes"
                        rows={5}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Paste raw lecture notes, textbook paragraphs, or slide bullets..."
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="btn-dark px-5 py-2.5 text-sm disabled:opacity-60"
                    >
                        {status === 'loading' ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Formatting...</span>
                            </>
                        ) : (
                            <>
                                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                                <span>Generate Cornell Notes</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            {(clientError || (status === 'error' && error)) && (
                <AiErrorBanner
                    error={clientError ?? error ?? 'Unable to generate Cornell notes.'}
                    code={clientError ? 'CLIENT_VALIDATION' : errorCode}
                    retryAfterSeconds={retryAfterSeconds}
                />
            )}

            {status === 'success' && normalized && (
                <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/40 p-4 sm:p-5 space-y-4">
                    <AiResultHeader
                        toolId="ai-cornell-notes-generator"
                        title={normalized.title}
                        model={model}
                        cached={cached}
                        copyText={markdownText}
                        downloadFile={{
                            filename: 'cornell-notes.md',
                            content: markdownText,
                            mimeType: 'text/markdown;charset=utf-8',
                        }}
                        extraActions={
                            <button
                                type="button"
                                onClick={handlePrint}
                                className="inline-flex items-center gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-bright px-3.5 py-1.5 text-xs font-semibold transition-colors"
                            >
                                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Print / Save PDF</span>
                            </button>
                        }
                    />

                    {/* Authentic 3-pane Cornell Notes Sheet */}
                    <div className="rounded-2xl border border-ink/[0.16] bg-paper overflow-hidden shadow-xs">
                        <div className="grid grid-cols-1 md:grid-cols-10">
                            <aside className="md:col-span-3 bg-surface-subtle/60 border-b md:border-b-0 md:border-r border-ink/[0.14] p-4 space-y-2.5">
                                <p className="text-xs font-semibold uppercase tracking-wide text-cobalt">
                                    Cue Questions (30%)
                                </p>
                                {normalized.cueQuestions.length > 0 ? (
                                    <ul className="space-y-2 text-sm text-ink-secondary">
                                        {normalized.cueQuestions.map((cue, idx) => (
                                            <li
                                                key={idx}
                                                className="rounded-lg bg-paper border border-ink/[0.08] px-3 py-2 leading-snug font-medium text-ink"
                                            >
                                                {cue}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-ink-muted">Write self-test cues here.</p>
                                )}
                            </aside>

                            <div className="md:col-span-7 p-4 sm:p-5 space-y-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                                    Main Notes (70%)
                                </p>
                                {normalized.mainNotes.map((sec, idx) => (
                                    <div key={`${sec.heading}-${idx}`} className="space-y-1.5">
                                        <h4 className="font-display text-sm sm:text-base font-bold text-ink">
                                            {sec.heading}
                                        </h4>
                                        <ul className="space-y-1.5 list-disc list-inside text-sm text-ink-secondary leading-relaxed">
                                            {sec.bullets.map((b, bIdx) => (
                                                <li key={bIdx}>{b}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="border-t border-ink/[0.14] bg-emeraldBrand-soft/45 p-4 sm:p-5 space-y-1">
                            <p className="text-xs font-semibold uppercase tracking-wide text-emeraldBrand">
                                Bottom Summary
                            </p>
                            <p className="text-sm text-ink leading-relaxed">
                                {normalized.summary || 'Synthesize the key takeaway in 2–3 sentences.'}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
