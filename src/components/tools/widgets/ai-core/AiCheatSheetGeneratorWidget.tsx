'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, LayoutGrid, Loader2, Printer } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import { escapeHtml, printHtmlDocument } from '@/lib/tools/m4-export';
import { normalizeCheatSheetResult } from '@/lib/tools/m4-normalize';
import { emitToolSuccess } from '@/lib/tools/upsell';

type CheatSheetDensity = 'compact' | 'standard';

const PRESETS: {
    label: string;
    subject: string;
    density: CheatSheetDensity;
    topicsOrNotes: string;
}[] = [
    {
        label: 'Sample: Physics Mechanics',
        subject: 'AP Physics 1',
        density: 'standard',
        topicsOrNotes:
            '1D Kinematics: v = v0 + at, x = x0 + v0t + 0.5at^2, v^2 = v0^2 + 2a(dx). Dynamics: Fnet = ma, friction fk = mu_k * N, centripetal acceleration ac = v^2 / r. Work & Energy: W = Fd cos(theta), K = 0.5mv^2, Ug = mgh, Us = 0.5kx^2. Momentum: p = mv, impulse J = F*dt = dp.',
    },
    {
        label: 'Sample: Intro Statistics',
        subject: 'AP Statistics',
        density: 'compact',
        topicsOrNotes:
            'Normal z-score: z = (x - mu) / sigma. Standard error of mean: SE = sigma / sqrt(n). One-sample z CI: xbar +/- z* (sigma/sqrt(n)). Slope b1 = r * (sy / sx). Residual e = y - yhat. Chi-square statistic = sum((Observed - Expected)^2 / Expected).',
    },
];

export default function AiCheatSheetGeneratorWidget() {
    const [topicsOrNotes, setTopicsOrNotes] = useState(PRESETS[0].topicsOrNotes);
    const [subject, setSubject] = useState(PRESETS[0].subject);
    const [density, setDensity] = useState<CheatSheetDensity>('standard');
    const [clientError, setClientError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run } = useAiTool<
        { topicsOrNotes: string; subject?: string; density: CheatSheetDensity },
        Record<string, unknown>
    >('ai-cheat-sheet-generator');

    const normalized = useMemo(() => (data ? normalizeCheatSheetResult(data) : null), [data]);

    const markdownText = useMemo(() => {
        if (!normalized) return '';
        const lines: string[] = [`# ${normalized.title}`, ''];
        normalized.sections.forEach((sec) => {
            lines.push(`## ${sec.heading}`);
            sec.items.forEach((it) => {
                lines.push(
                    `- **${it.label}**: \`${it.formulaOrRule}\`${it.note ? ` — ${it.note}` : ''}`
                );
            });
            lines.push('');
        });
        if (normalized.commonTraps.length > 0) {
            lines.push('## Common Exam Traps');
            normalized.commonTraps.forEach((t) => lines.push(`- ${t}`));
        }
        return lines.join('\n').trim();
    }, [normalized]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = topicsOrNotes.trim();
        if (!trimmed) {
            setClientError('Paste formulas, topics, or exam notes first.');
            return;
        }
        if (trimmed.length > 8000) {
            setClientError('Input exceeds the 8,000-character limit.');
            return;
        }
        setClientError(null);
        await run({
            topicsOrNotes: trimmed,
            subject: subject.trim().slice(0, 150) || undefined,
            density,
        });
    };

    const handlePrint = () => {
        if (!normalized) return;
        const bodyHtml = `
            <div class="sheet-header">
                <h1 class="sheet-title">${escapeHtml(normalized.title)}</h1>
                <span class="sheet-meta">${escapeHtml(subject || 'Reference Sheet')} · ExamGhost</span>
            </div>
            <div class="cheat-grid">
                ${normalized.sections
                    .map(
                        (sec) => `
                    <div class="card-box">
                        <h2>${escapeHtml(sec.heading)}</h2>
                        <ul>
                            ${sec.items
                                .map(
                                    (it) => `
                                <li>
                                    <strong>${escapeHtml(it.label)}:</strong>
                                    <span class="mono-formula">${escapeHtml(it.formulaOrRule)}</span>
                                    ${it.note ? `<div style="font-size:9pt;color:#5e626b;">${escapeHtml(it.note)}</div>` : ''}
                                </li>
                            `
                                )
                                .join('')}
                        </ul>
                    </div>
                `
                    )
                    .join('')}
            </div>
            ${
                normalized.commonTraps.length > 0
                    ? `<div class="traps-box"><strong>Common Traps to Watch:</strong><ul>${normalized.commonTraps
                          .map((t) => `<li>${escapeHtml(t)}</li>`)
                          .join('')}</ul></div>`
                    : ''
            }
        `;
        printHtmlDocument(normalized.title, bodyHtml);
        emitToolSuccess({ slug: 'ai-cheat-sheet-generator', action: 'export', label: 'Print / Save PDF' });
    };

    const isCompact = density === 'compact';

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setTopicsOrNotes(p.topicsOrNotes);
                        setSubject(p.subject);
                        setDensity(p.density);
                        setClientError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="csg-notes" className="text-sm font-semibold text-ink">
                            Formulas, definitions, or exam topics
                        </label>
                        <AiCharCounter value={topicsOrNotes} max={8000} />
                    </div>
                    <textarea
                        id="csg-notes"
                        rows={4}
                        value={topicsOrNotes}
                        onChange={(e) => setTopicsOrNotes(e.target.value)}
                        placeholder="Paste formulas, theorems, vocabulary, or unit topics to condense into a 2-column crib sheet..."
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="grid sm:grid-cols-3 gap-3 items-end">
                    <div className="space-y-1">
                        <label htmlFor="csg-subject" className="block text-xs font-semibold text-ink-secondary">
                            Course / subject (optional)
                        </label>
                        <input
                            id="csg-subject"
                            type="text"
                            maxLength={150}
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder="e.g. AP Physics 1, Linear Algebra"
                            className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        />
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="csg-density" className="block text-xs font-semibold text-ink-secondary">
                            Sheet density
                        </label>
                        <select
                            id="csg-density"
                            value={density}
                            onChange={(e) => setDensity(e.target.value as CheatSheetDensity)}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            <option value="standard">Standard (balanced spacing)</option>
                            <option value="compact">Compact (dense 1-page crib)</option>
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
                                <span>Condensing...</span>
                            </>
                        ) : (
                            <>
                                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                                <span>Generate Cheat Sheet</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            {(clientError || (status === 'error' && error)) && (
                <AiErrorBanner
                    error={clientError ?? error ?? 'Unable to generate cheat sheet.'}
                    code={clientError ? 'CLIENT_VALIDATION' : errorCode}
                    retryAfterSeconds={retryAfterSeconds}
                />
            )}

            {status === 'success' && normalized && (
                <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/40 p-4 sm:p-5 space-y-4">
                    <AiResultHeader
                        toolId="ai-cheat-sheet-generator"
                        title={normalized.title}
                        model={model}
                        cached={cached}
                        copyText={markdownText}
                        downloadFile={{
                            filename: 'reference-sheet.md',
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

                    {/* Dense 2-column printable formula/crib layout */}
                    <div className={`grid grid-cols-1 md:grid-cols-2 ${isCompact ? 'gap-2.5' : 'gap-3.5'}`}>
                        {normalized.sections.map((sec, sIdx) => (
                            <div
                                key={`${sec.heading}-${sIdx}`}
                                className={`rounded-xl border border-ink/[0.11] bg-paper ${
                                    isCompact ? 'p-3 space-y-1.5' : 'p-4 space-y-2.5'
                                }`}
                            >
                                <h4 className="font-display text-sm font-bold text-ink border-b border-ink/[0.08] pb-1.5">
                                    {sec.heading}
                                </h4>
                                <ul className={isCompact ? 'space-y-1.5' : 'space-y-2.5'}>
                                    {sec.items.map((item, iIdx) => (
                                        <li key={iIdx} className="space-y-0.5">
                                            <div className="flex flex-wrap items-baseline gap-1.5">
                                                <span className="text-xs font-semibold text-ink">
                                                    {item.label}:
                                                </span>
                                                <code className="font-mono text-xs bg-surface-subtle border border-ink/[0.08] rounded px-1.5 py-0.5 text-cobalt">
                                                    {item.formulaOrRule}
                                                </code>
                                            </div>
                                            {item.note && (
                                                <p className="text-xs text-ink-muted leading-snug">
                                                    {item.note}
                                                </p>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>

                    {normalized.commonTraps.length > 0 && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 flex items-start gap-2.5">
                            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <div className="space-y-1">
                                <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                                    Common exam traps to avoid
                                </p>
                                <ul className="space-y-1 text-xs sm:text-sm text-ink-secondary list-disc list-inside">
                                    {normalized.commonTraps.map((trap, idx) => (
                                        <li key={idx}>{trap}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
