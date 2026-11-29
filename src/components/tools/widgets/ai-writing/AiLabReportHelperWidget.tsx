'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, FlaskConical, Loader2, Printer, RotateCcw, ShieldCheck } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import type { LabReportResult } from '@/lib/tools/openrouter';
import { escapeHtml, printHtmlDocument } from '@/lib/tools/m4-export';
import { formatLabReportMarkdown, normalizeLabReportResult } from '@/lib/tools/m5-normalize';
import { emitToolSuccess } from '@/lib/tools/upsell';

const MAX_OBSERVATIONS = 8000;
const MAX_HYPOTHESIS = 1500;
const MAX_COMBINED_JSON = 11500;
const MAX_PAYLOAD_BYTES = 15500;

type LabSubject = 'chemistry' | 'physics' | 'biology' | 'engineering';

const SUBJECTS: { value: LabSubject; label: string }[] = [
    { value: 'chemistry', label: 'Chemistry' },
    { value: 'physics', label: 'Physics' },
    { value: 'biology', label: 'Biology' },
    { value: 'engineering', label: 'Engineering' },
];

const PRESETS: {
    label: string;
    courseSubject: LabSubject;
    hypothesis: string;
    observations: string;
}[] = [
    {
        label: 'Sample: Acid-Base Titration (Chemistry)',
        courseSubject: 'chemistry',
        hypothesis:
            'Standardized 0.100 M NaOH will neutralize 25.00 mL of unknown HCl solution in a 1:1 molar ratio near pH 7.',
        observations: `Apparatus: 50.00 mL buret (±0.05 mL per reading), 25.00 mL volumetric pipet (±0.03 mL), phenolphthalein indicator.
Trial 1: Initial buret 0.10 mL, Final buret 24.85 mL -> Volume NaOH = 24.75 mL (faint pink persisted 30 s).
Trial 2: Initial buret 0.20 mL, Final buret 24.90 mL -> Volume NaOH = 24.70 mL (faint pink endpoint).
Trial 3: Initial buret 0.05 mL, Final buret 25.40 mL -> Volume NaOH = 25.35 mL (dark magenta overshoot noted).
Room temp 22.4 °C; NaOH stock concentration stated as 0.100 M without standardization check.`,
    },
    {
        label: 'Sample: Simple Pendulum Period (Physics)',
        courseSubject: 'physics',
        hypothesis:
            'For small release angles under 10 degrees, the pendulum period squared (T^2) increases linearly with string length L.',
        observations: `Apparatus: meter stick (±0.001 m), digital stopwatch (±0.01 s manual trigger), 120 g brass bob released at 8 degrees.
L = 0.400 m: 10 oscillations took 12.74 s, 12.68 s, 12.81 s.
L = 0.600 m: 10 oscillations took 15.58 s, 15.63 s, 15.49 s.
L = 0.800 m: 10 oscillations took 17.92 s, 18.04 s, 17.95 s.
Measured string from knot to top of bob rather than center of mass of brass sphere.`,
    },
];

export default function AiLabReportHelperWidget() {
    const [courseSubject, setCourseSubject] = useState<LabSubject>('chemistry');
    const [hypothesis, setHypothesis] = useState('');
    const [observations, setObservations] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run, reset } = useAiTool<
        { observations: string; hypothesis?: string; courseSubject: LabSubject },
        LabReportResult
    >('ai-lab-report-helper');

    const normalized = useMemo(() => (data ? normalizeLabReportResult(data) : null), [data]);

    const payloadPreview = useMemo(() => {
        const preview: { observations: string; hypothesis?: string; courseSubject: LabSubject } = {
            observations,
            courseSubject,
        };
        if (hypothesis.trim()) {
            preview.hypothesis = hypothesis;
        }
        return preview;
    }, [observations, hypothesis, courseSubject]);

    const { combinedPayloadChars, combinedPayloadBytes } = useMemo(() => {
        const serialized = JSON.stringify(payloadPreview);
        return {
            combinedPayloadChars: serialized.length,
            combinedPayloadBytes: new TextEncoder().encode(serialized).length,
        };
    }, [payloadPreview]);

    const overFieldLimit =
        observations.length > MAX_OBSERVATIONS || hypothesis.length > MAX_HYPOTHESIS;
    const overCombinedLimit = combinedPayloadChars > MAX_COMBINED_JSON;
    const overByteLimit = combinedPayloadBytes > MAX_PAYLOAD_BYTES;
    const canSubmit =
        status !== 'loading' &&
        Boolean(observations.trim()) &&
        !overFieldLimit &&
        !overCombinedLimit &&
        !overByteLimit;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);

        if (!observations.trim()) {
            setLocalError('Enter your recorded lab observations or raw measurements before building the outline.');
            return;
        }
        if (overFieldLimit || overCombinedLimit || overByteLimit) {
            setLocalError('Your hypothesis or observations exceed the request size limit. Trim the text and try again.');
            return;
        }

        const payload: { observations: string; hypothesis?: string; courseSubject: LabSubject } = {
            observations: observations.trim(),
            courseSubject,
        };
        if (hypothesis.trim()) {
            payload.hypothesis = hypothesis.trim();
        }

        await run(payload);
    };

    const handleClear = () => {
        setHypothesis('');
        setObservations('');
        setLocalError(null);
        reset();
    };

    const handlePrint = () => {
        if (!normalized) return;
        const bodyHtml = `
            <div class="sheet-header">
                <h1 class="sheet-title">${escapeHtml(normalized.title)}</h1>
                <span class="sheet-meta">${escapeHtml(courseSubject.toUpperCase())} IMRaD Scaffold · ExamGhost</span>
            </div>
            ${
                normalized.missingDataWarnings.length > 0
                    ? `<div class="traps-box"><strong>Missing Data or Unit Warnings</strong><ul>${normalized.missingDataWarnings
                          .map((w) => `<li>${escapeHtml(w)}</li>`)
                          .join('')}</ul></div>`
                    : ''
            }
            <div class="cheat-grid" style="margin-top:12px;">
                <div class="card-box">
                    <h2>I. Introduction</h2>
                    <ul>${normalized.imradScaffold.introduction.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
                </div>
                <div class="card-box">
                    <h2>M. Methods Checklist</h2>
                    <ul>${normalized.imradScaffold.methodsChecklist.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
                </div>
                <div class="card-box">
                    <h2>R. Results Summary (Your Data)</h2>
                    <p style="margin:0;">${escapeHtml(normalized.imradScaffold.resultsSummary)}</p>
                </div>
                <div class="card-box">
                    <h2>D. Discussion Points</h2>
                    <ul>${normalized.imradScaffold.discussionPoints.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
                </div>
            </div>
            ${
                normalized.uncertaintyChecks.length > 0
                    ? `<div class="card-box" style="margin-top:10px;"><h2>Uncertainty &amp; Error-Propagation Checks</h2><ul>${normalized.uncertaintyChecks
                          .map((u) => `<li>${escapeHtml(u)}</li>`)
                          .join('')}</ul></div>`
                    : ''
            }
        `;
        printHtmlDocument(normalized.title, bodyHtml);
        emitToolSuccess({ slug: 'ai-lab-report-helper', action: 'export', label: 'Print' });
    };

    return (
        <div className="space-y-5">
            <div className="rounded-xl border border-emeraldBrand/25 bg-emeraldBrand-soft/50 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-ink-secondary">
                <ShieldCheck className="w-4 h-4 text-emeraldBrand shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                    <strong className="font-semibold text-ink">Real data only:</strong> Enter your own recorded lab
                    measurements and tolerances. This scaffold organizes IMRaD sections and checks uncertainty without
                    inventing numbers.
                </p>
            </div>

            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setCourseSubject(p.courseSubject);
                        setHypothesis(p.hypothesis);
                        setObservations(p.observations);
                        setLocalError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label htmlFor="lab-subject" className="block text-sm font-semibold text-ink">
                            Course subject
                        </label>
                        <select
                            id="lab-subject"
                            value={courseSubject}
                            onChange={(e) => setCourseSubject(e.target.value as LabSubject)}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        >
                            {SUBJECTS.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor="lab-hypothesis" className="text-sm font-semibold text-ink">
                                Pre-lab hypothesis (optional)
                            </label>
                            <AiCharCounter value={hypothesis} max={MAX_HYPOTHESIS} />
                        </div>
                        <input
                            id="lab-hypothesis"
                            type="text"
                            value={hypothesis}
                            onChange={(e) => {
                                setHypothesis(e.target.value);
                                setLocalError(null);
                            }}
                            placeholder="State what you expected to observe and why..."
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="lab-observations" className="text-sm font-semibold text-ink">
                            Recorded measurements, units, and observations
                        </label>
                        <AiCharCounter value={observations} max={MAX_OBSERVATIONS} />
                    </div>
                    <textarea
                        id="lab-observations"
                        value={observations}
                        onChange={(e) => {
                            setObservations(e.target.value);
                            setLocalError(null);
                        }}
                        rows={7}
                        placeholder="Paste trial values, instrument tolerances (±0.05 mL), qualitative notes, and any procedural anomalies..."
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                    />
                </div>

                {(overCombinedLimit || overByteLimit) && (
                    <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                        Combined payload size ({combinedPayloadChars.toLocaleString('en-US')} chars,{' '}
                        {combinedPayloadBytes.toLocaleString('en-US')} UTF-8 bytes) exceeds the{' '}
                        {MAX_COMBINED_JSON.toLocaleString('en-US')} char /{' '}
                        {MAX_PAYLOAD_BYTES.toLocaleString('en-US')} byte request cap. Shorten your observations or hypothesis slightly.
                    </p>
                )}

                {localError && <AiErrorBanner error={localError} />}
                {status === 'error' && error && (
                    <AiErrorBanner error={error} code={errorCode} retryAfterSeconds={retryAfterSeconds} />
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {(hypothesis || observations || normalized) && (
                        <button type="button" onClick={handleClear} className="btn-soft px-4 py-2 text-sm">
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
                                <span>Building scaffold</span>
                            </>
                        ) : (
                            <>
                                <FlaskConical className="w-4 h-4" aria-hidden="true" />
                                <span>Build IMRaD scaffold</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            <div aria-live="polite">
                {normalized && (
                    <div className="rounded-2xl border border-ink/[0.1] bg-surface-subtle/40 p-4 sm:p-5 space-y-4 animate-fade-in">
                        <AiResultHeader
                            toolId="ai-lab-report-helper"
                            title={normalized.title}
                            model={model}
                            cached={cached}
                            copyText={formatLabReportMarkdown(normalized)}
                            downloadFile={{
                                filename: 'lab-report-imrad-scaffold.md',
                                content: formatLabReportMarkdown(normalized),
                                mimeType: 'text/markdown;charset=utf-8',
                            }}
                            extraActions={
                                <button
                                    type="button"
                                    onClick={handlePrint}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                                >
                                    <Printer className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                    <span>Print</span>
                                </button>
                            }
                        />

                        {normalized.missingDataWarnings.length > 0 && (
                            <div className="rounded-xl border border-amber-300/70 bg-amber-50/80 p-4 space-y-2">
                                <div className="flex items-center gap-2 font-display text-sm font-bold text-amber-900">
                                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                                    <span>Missing data or unit warnings</span>
                                </div>
                                <ul className="space-y-1 list-disc list-inside text-sm text-amber-950">
                                    {normalized.missingDataWarnings.map((w, idx) => (
                                        <li key={`${w}-${idx}`}>{w}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                                <h4 className="font-display text-sm font-bold text-ink">
                                    <span className="font-mono text-cobalt mr-1.5">I.</span>Introduction
                                </h4>
                                <ul className="space-y-1.5 list-disc list-inside text-sm text-ink-secondary">
                                    {normalized.imradScaffold.introduction.map((item, idx) => (
                                        <li key={`${item}-${idx}`}>{item}</li>
                                    ))}
                                </ul>
                            </div>

                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                                <h4 className="font-display text-sm font-bold text-ink">
                                    <span className="font-mono text-cobalt mr-1.5">M.</span>Methods checklist
                                </h4>
                                <ul className="space-y-1.5 list-disc list-inside text-sm text-ink-secondary">
                                    {normalized.imradScaffold.methodsChecklist.map((item, idx) => (
                                        <li key={`${item}-${idx}`}>{item}</li>
                                    ))}
                                </ul>
                            </div>

                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                                <h4 className="font-display text-sm font-bold text-ink">
                                    <span className="font-mono text-emeraldBrand mr-1.5">R.</span>Results summary (your data)
                                </h4>
                                <p className="text-sm text-ink-secondary leading-relaxed">
                                    {normalized.imradScaffold.resultsSummary}
                                </p>
                            </div>

                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                                <h4 className="font-display text-sm font-bold text-ink">
                                    <span className="font-mono text-emeraldBrand mr-1.5">D.</span>Discussion points
                                </h4>
                                <ul className="space-y-1.5 list-disc list-inside text-sm text-ink-secondary">
                                    {normalized.imradScaffold.discussionPoints.map((item, idx) => (
                                        <li key={`${item}-${idx}`}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        {normalized.uncertaintyChecks.length > 0 && (
                            <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/45 p-4 space-y-2">
                                <h4 className="font-display text-sm font-bold text-cobalt">
                                    Uncertainty and error-propagation checks
                                </h4>
                                <ul className="space-y-1.5 list-disc list-inside text-sm text-ink-secondary">
                                    {normalized.uncertaintyChecks.map((check, idx) => (
                                        <li key={`${check}-${idx}`}>{check}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
