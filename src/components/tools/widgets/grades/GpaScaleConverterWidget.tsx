'use client';

import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
    GPA_SCALE_REFERENCE_TABLE,
    convertGpaScale,
    type Cgpa10Method,
    type GpaSourceScale,
} from '@/lib/tools/grades';
import { emitToolSuccess } from '@/lib/tools/upsell';

export default function GpaScaleConverterWidget() {
    const [scale, setScale] = useState<GpaSourceScale>('cgpa-10');
    const [scoreStr, setScoreStr] = useState<string>('8.5');
    const [cgpaMethod, setCgpaMethod] = useState<Cgpa10Method>('linear');

    const numericValue = scoreStr.trim() === '' ? NaN : Number(scoreStr);

    const result = useMemo(
        () =>
            convertGpaScale({
                scale,
                value: numericValue,
                cgpaMethod,
            }),
        [scale, numericValue, cgpaMethod]
    );

    const switchScale = (nextScale: GpaSourceScale) => {
        setScale(nextScale);
        if (nextScale === 'cgpa-10') setScoreStr('8.5');
        else if (nextScale === 'percent-100') setScoreStr('91.5');
        else setScoreStr('4.15');
        emitToolSuccess({ slug: 'gpa-scale-converter', action: 'calculate', label: nextScale });
    };

    const loadSample = () => {
        if (scale === 'cgpa-10') setScoreStr('8.8');
        else if (scale === 'percent-100') setScoreStr('92.0');
        else setScoreStr('4.10');
        emitToolSuccess({ slug: 'gpa-scale-converter', action: 'calculate', label: 'Load Sample Scores' });
    };

    return (
        <div className="space-y-5">
            {/* Primary Input First (Contract: first input[type="number"] is score input) */}
            <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
                <div>
                    <label htmlFor="gpa-scale-score-input" className="block text-xs font-semibold text-ink-secondary mb-1.5">
                        {scale === 'cgpa-10'
                            ? 'Enter 10-Point CGPA (0.00 – 10.00)'
                            : scale === 'percent-100'
                              ? 'Enter Percentage Score (0 – 100%)'
                              : 'Enter 4.33 Scale GPA (0.00 – 4.33)'}
                    </label>
                    <input
                        id="gpa-scale-score-input"
                        name="scoreValue"
                        type="number"
                        min={0}
                        max={scale === 'cgpa-10' ? 10 : scale === 'percent-100' ? 100 : 4.33}
                        step={0.01}
                        value={scoreStr}
                        onChange={(e) => setScoreStr(e.target.value)}
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-4 py-2.5 text-base font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                    />
                </div>

                <button
                    type="button"
                    onClick={loadSample}
                    className="btn-soft px-4 py-2.5 min-h-[44px] text-xs"
                >
                    <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                    <span>Load Sample Scores</span>
                </button>
            </div>

            {/* Source Scale Tabs + Method Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap rounded-xl border border-ink/[0.10] bg-surface-subtle p-1" role="group" aria-label="Source grading scale">
                    {(
                        [
                            { id: 'cgpa-10', label: '10-pt CGPA' },
                            { id: 'percent-100', label: '100-pt %' },
                            { id: 'gpa-433', label: '4.33 Scale' },
                        ] as const
                    ).map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            aria-pressed={scale === opt.id}
                            onClick={() => switchScale(opt.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                scale === opt.id
                                    ? 'bg-paper text-ink shadow-xs border border-ink/[0.08]'
                                    : 'text-ink-muted hover:text-ink'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                {scale === 'cgpa-10' && (
                    <div className="inline-flex rounded-xl border border-ink/[0.10] bg-surface-subtle p-1" role="group" aria-label="10-point CGPA conversion method">
                        {(
                            [
                                { id: 'linear', label: 'Linear (×0.4)' },
                                { id: 'wes-tiered', label: 'WES-Style Tiered' },
                            ] as const
                        ).map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                aria-pressed={cgpaMethod === m.id}
                                onClick={() => {
                                    setCgpaMethod(m.id);
                                    emitToolSuccess({ slug: 'gpa-scale-converter', action: 'calculate', label: m.label });
                                }}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    cgpaMethod === m.id
                                        ? 'bg-paper text-ink shadow-xs border border-ink/[0.08]'
                                        : 'text-ink-muted hover:text-ink'
                                }`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Validation Warning on Out-of-Range */}
            {!result.isValid && result.errorMessage && (
                <div role="alert" className="rounded-xl border border-amber-400/60 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950">
                    {result.errorMessage}
                </div>
            )}

            {/* Converted Output Cards */}
            <div className="grid sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/50 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-cobalt">
                        US 4.0 GPA Equivalent
                    </div>
                    <div className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                        {result.gpa4 !== null ? result.gpa4.toFixed(2) : '—'}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">Letter Grade: {result.letterGrade}</div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/60 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        {result.alternateLabel ?? 'Alternate Scale'}
                    </div>
                    <div className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                        {result.alternateGpa4 !== null ? result.alternateGpa4.toFixed(2) : '—'}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">Comparison benchmark</div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-paper p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Approx. Percentage
                    </div>
                    <div className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                        {result.equivalentPercent !== null ? `${result.equivalentPercent.toFixed(1)}%` : '—'}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">Estimated 100-pt band</div>
                </div>
            </div>

            <p className="text-xs text-ink-muted bg-surface-subtle/60 border border-ink/[0.08] rounded-xl px-3.5 py-2.5">
                {result.formulaDescription}
            </p>

            {/* Quick Reference Table */}
            <div className="max-w-full overflow-x-auto rounded-xl border border-ink/[0.09]">
                <table className="w-full text-left border-collapse text-xs min-w-[520px]">
                    <thead>
                        <tr className="bg-surface-subtle/80 border-b border-ink/[0.08] font-semibold text-ink-secondary">
                            <th scope="col" className="px-3 py-2.5">US Letter</th>
                            <th scope="col" className="px-3 py-2.5">US 4.0</th>
                            <th scope="col" className="px-3 py-2.5">4.33 Scale</th>
                            <th scope="col" className="px-3 py-2.5">100-pt %</th>
                            <th scope="col" className="px-3 py-2.5">10-pt Linear</th>
                            <th scope="col" className="px-3 py-2.5">10-pt WES-Style</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/[0.07] font-mono tabular-nums">
                        {GPA_SCALE_REFERENCE_TABLE.map((row) => (
                            <tr key={row.letter} className="bg-paper">
                                <td className="px-3 py-2 font-sans font-semibold text-ink">{row.letter}</td>
                                <td className="px-3 py-2 text-ink-secondary">{row.us4}</td>
                                <td className="px-3 py-2 text-ink-secondary">{row.scale433}</td>
                                <td className="px-3 py-2 text-ink-secondary">{row.percent100}</td>
                                <td className="px-3 py-2 text-ink-secondary">{row.cgpa10Linear}</td>
                                <td className="px-3 py-2 text-ink-secondary">{row.cgpa10Wes}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
