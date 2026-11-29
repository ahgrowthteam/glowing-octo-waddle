'use client';

import React, { useMemo, useState } from 'react';
import { Check, CheckSquare, ClipboardCheck, Loader2, RotateCcw, Square } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import type { RubricCheckerResult } from '@/lib/tools/openrouter';
import { formatRubricChecklistMarkdown, normalizeRubricCheckerResult } from '@/lib/tools/m5-normalize';

const MAX_DRAFT = 6000;
const MAX_RUBRIC = 4000;
const MAX_COMBINED_JSON = 11500;
const MAX_PAYLOAD_BYTES = 15500;

const PRESETS = [
    {
        label: 'Sample: Urban Transit Essay + Canvas Rubric',
        rubric: `1. Thesis & Claim (25 pts): State a clear, debatable position on municipal transit funding with specific policy criteria.
2. Evidence & Data (30 pts): Cite at least two empirical outcomes (commute times, ridership, or emissions) rather than general assertions.
3. Counterargument & Rebuttal (25 pts): Address one major fiscal or implementation objection and respond with concrete evidence.
4. Organization & Academic Tone (20 pts): Use logical paragraph transitions and objective academic phrasing.`,
        draft: `Public buses and light rail should receive higher city budget priority because expanding transit reduces highway congestion for every commuter. When cities invest in dedicated bus lanes and reliable off-peak schedules, more residents leave personal vehicles at home.

In Portland and Minneapolis, expanded rapid bus corridors increased daily weekday ridership by double digits within two years while lowering average corridor travel times during peak hours. Reliable transit also gives students and hourly workers predictable access to campuses and job centers without needing car payments or parking permits.

Overall, modernizing public transit improves urban mobility and lowers neighborhood pollution as a long-term budget choice for growing cities.`,
    },
    {
        label: 'Sample: Bio Lab Discussion + Rubric',
        rubric: `1. Enzyme Mechanism (30 pts): Explain how pH shifts alter hydrogen bonding and active-site geometry.
2. Experimental Result Summary (40 pts): Report absorbance rates at pH 4, 7, and 10 from your recorded trials with units.
3. Limitation Analysis (30 pts): Identify at least one source of experimental error and explain its direction of impact.`,
        draft: `Our catalase trial tested reaction rates across three buffer solutions (pH 4, pH 7, and pH 10). At neutral pH 7, oxygen production peaked at 0.42 mL/s, whereas acidic pH 4 dropped to 0.11 mL/s and basic pH 10 dropped to 0.15 mL/s. Extreme pH alters ionization of amino acid side chains around the active site, distorting the binding pocket so hydrogen peroxide binds less efficiently. Because we only waited 15 seconds between cuvette transfers, residual solution may have slightly diluted the pH 10 buffer.`,
    },
];

const STATUS_BADGES: Record<'met' | 'partial' | 'missing', { label: string; badgeClass: string }> = {
    met: {
        label: 'Met',
        badgeClass: 'bg-emeraldBrand-soft text-emeraldBrand border-emeraldBrand/25',
    },
    partial: {
        label: 'Partial',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-300/60',
    },
    missing: {
        label: 'Missing',
        badgeClass: 'bg-red-50 text-red-700 border-red-200',
    },
};

export default function AiRubricCheckerWidget() {
    const [rubric, setRubric] = useState('');
    const [draft, setDraft] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);
    const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run, reset } = useAiTool<
        { draft: string; rubric: string },
        RubricCheckerResult
    >('ai-rubric-checker');

    const normalized = useMemo(() => (data ? normalizeRubricCheckerResult(data) : null), [data]);

    const { combinedPayloadChars, combinedPayloadBytes } = useMemo(() => {
        const serialized = JSON.stringify({ draft, rubric });
        return {
            combinedPayloadChars: serialized.length,
            combinedPayloadBytes: new TextEncoder().encode(serialized).length,
        };
    }, [draft, rubric]);
    const overCombinedLimit = combinedPayloadChars > MAX_COMBINED_JSON;
    const overByteLimit = combinedPayloadBytes > MAX_PAYLOAD_BYTES;
    const overFieldLimit = draft.length > MAX_DRAFT || rubric.length > MAX_RUBRIC;
    const canSubmit =
        status !== 'loading' &&
        Boolean(draft.trim()) &&
        Boolean(rubric.trim()) &&
        !overFieldLimit &&
        !overCombinedLimit &&
        !overByteLimit;

    const counts = useMemo(() => {
        if (!normalized) return { met: 0, partial: 0, missing: 0 };
        return normalized.criteriaChecks.reduce(
            (acc, item) => {
                acc[item.status] += 1;
                return acc;
            },
            { met: 0, partial: 0, missing: 0 }
        );
    }, [normalized]);

    const toggleChecked = (key: string) => {
        setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);

        if (!rubric.trim() || !draft.trim()) {
            setLocalError('Paste both your assignment rubric criteria and your draft before checking.');
            return;
        }
        if (
            rubric.length > MAX_RUBRIC ||
            draft.length > MAX_DRAFT ||
            overCombinedLimit ||
            overByteLimit
        ) {
            setLocalError(
                'Your rubric and draft exceed the request size limit. Trim one or both sections and check again.'
            );
            return;
        }

        setCheckedItems({});
        await run({ draft: draft.trim(), rubric: rubric.trim() });
    };

    const handleClear = () => {
        setRubric('');
        setDraft('');
        setLocalError(null);
        setCheckedItems({});
        reset();
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setRubric(p.rubric);
                        setDraft(p.draft);
                        setLocalError(null);
                        setCheckedItems({});
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor="rubric-input" className="text-sm font-semibold text-ink">
                                Assignment rubric criteria
                            </label>
                            <AiCharCounter value={rubric} max={MAX_RUBRIC} />
                        </div>
                        <textarea
                            id="rubric-input"
                            value={rubric}
                            onChange={(e) => {
                                setRubric(e.target.value);
                                setLocalError(null);
                            }}
                            rows={8}
                            placeholder="Paste criteria and point weights from Canvas, Google Classroom, or Gradescope..."
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor="draft-input" className="text-sm font-semibold text-ink">
                                Your essay or project draft
                            </label>
                            <AiCharCounter value={draft} max={MAX_DRAFT} />
                        </div>
                        <textarea
                            id="draft-input"
                            value={draft}
                            onChange={(e) => {
                                setDraft(e.target.value);
                                setLocalError(null);
                            }}
                            rows={8}
                            placeholder="Paste the draft you want to audit against each rubric row..."
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                        />
                    </div>
                </div>

                {(overCombinedLimit || overByteLimit) && (
                    <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                        Combined payload size ({combinedPayloadChars.toLocaleString('en-US')} chars,{' '}
                        {combinedPayloadBytes.toLocaleString('en-US')} UTF-8 bytes) exceeds the{' '}
                        {MAX_COMBINED_JSON.toLocaleString('en-US')} char /{' '}
                        {MAX_PAYLOAD_BYTES.toLocaleString('en-US')} byte request cap. Shorten either field slightly.
                    </p>
                )}

                {localError && <AiErrorBanner error={localError} />}
                {status === 'error' && error && (
                    <AiErrorBanner error={error} code={errorCode} retryAfterSeconds={retryAfterSeconds} />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-ink-muted">
                        Pre-submission criteria checklist only. This tool inspects rubric alignment and does not rewrite your essay.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {(rubric || draft || normalized) && (
                            <button
                                type="button"
                                onClick={handleClear}
                                className="btn-soft px-4 py-2 text-sm"
                            >
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Clear</span>
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className="btn-dark px-5 py-2.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {status === 'loading' ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                    <span>Checking rubric</span>
                                </>
                            ) : (
                                <>
                                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                                    <span>Check rubric</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>

            <div aria-live="polite">
                {normalized && (
                    <div className="rounded-2xl border border-ink/[0.1] bg-surface-subtle/40 p-4 sm:p-5 space-y-5 animate-fade-in">
                        <AiResultHeader
                            toolId="ai-rubric-checker"
                            title="Rubric gap checklist"
                            model={model}
                            cached={cached}
                            copyText={formatRubricChecklistMarkdown(normalized)}
                            downloadFile={{
                                filename: 'rubric-gap-checklist.md',
                                content: formatRubricChecklistMarkdown(normalized),
                                mimeType: 'text/markdown;charset=utf-8',
                            }}
                        />

                        <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center rounded-full border border-emeraldBrand/25 bg-emeraldBrand-soft px-3 py-1 text-xs font-semibold text-emeraldBrand font-mono tabular-nums">
                                    {counts.met} Met
                                </span>
                                <span className="inline-flex items-center rounded-full border border-amber-300/60 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 font-mono tabular-nums">
                                    {counts.partial} Partial
                                </span>
                                <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 font-mono tabular-nums">
                                    {counts.missing} Missing
                                </span>
                            </div>
                            <p className="text-sm text-ink-secondary leading-relaxed">{normalized.overallSummary}</p>
                        </div>

                        <div className="space-y-3">
                            {normalized.criteriaChecks.map((item, idx) => {
                                const badge = STATUS_BADGES[item.status] ?? STATUS_BADGES.partial;
                                const key = `criterion-${idx}`;
                                const done = Boolean(checkedItems[key]);
                                return (
                                    <div
                                        key={`${item.criterion}-${idx}`}
                                        className={`rounded-xl border bg-paper p-4 transition-colors ${
                                            done ? 'border-emeraldBrand/35 bg-emeraldBrand-soft/20' : 'border-ink/[0.08]'
                                        }`}
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2 mb-2.5">
                                            <button
                                                type="button"
                                                onClick={() => toggleChecked(key)}
                                                aria-pressed={done}
                                                className="inline-flex items-start gap-2.5 text-left font-display text-sm sm:text-base font-bold text-ink hover:text-cobalt transition-colors"
                                            >
                                                {done ? (
                                                    <CheckSquare className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5" aria-hidden="true" />
                                                ) : (
                                                    <Square className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
                                                )}
                                                <span className={done ? 'line-through text-ink-muted' : ''}>
                                                    {item.criterion}
                                                </span>
                                            </button>
                                            <span
                                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold shrink-0 ${badge.badgeClass}`}
                                            >
                                                {badge.label}
                                            </span>
                                        </div>

                                        <div className="grid sm:grid-cols-2 gap-3 text-sm pl-6">
                                            <div className="rounded-lg bg-surface-subtle/60 border border-ink/[0.06] p-3">
                                                <p className="text-xs font-semibold text-ink-muted mb-1">
                                                    Evidence found in draft
                                                </p>
                                                <p className="text-ink-secondary leading-relaxed">{item.evidenceFound}</p>
                                            </div>
                                            <div className="rounded-lg bg-cobalt-soft/45 border border-cobalt/15 p-3">
                                                <p className="text-xs font-semibold text-cobalt mb-1">
                                                    Revision action
                                                </p>
                                                <p className="text-ink-secondary leading-relaxed">{item.gapAction}</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {normalized.topPriorities.length > 0 && (
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4">
                                <h4 className="font-display text-sm font-bold text-ink mb-2.5">
                                    Top revision priorities
                                </h4>
                                <ul className="space-y-2">
                                    {normalized.topPriorities.map((priority, idx) => {
                                        const key = `priority-${idx}`;
                                        const done = Boolean(checkedItems[key]);
                                        return (
                                            <li key={`${priority}-${idx}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleChecked(key)}
                                                    aria-pressed={done}
                                                    className="w-full flex items-start gap-2.5 text-left text-sm text-ink-secondary hover:text-ink transition-colors"
                                                >
                                                    <span
                                                        className={`w-5 h-5 rounded-md border grid place-items-center shrink-0 mt-0.5 ${
                                                            done
                                                                ? 'bg-emeraldBrand border-emeraldBrand text-white'
                                                                : 'bg-paper border-ink/[0.16] text-ink-muted'
                                                        }`}
                                                    >
                                                        {done && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                                                    </span>
                                                    <span className={done ? 'line-through text-ink-muted' : ''}>
                                                        {priority}
                                                    </span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
