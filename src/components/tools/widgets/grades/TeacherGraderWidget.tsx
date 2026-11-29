'use client';

import React, { useMemo, useState } from 'react';
import { Minus, Plus, Settings2, Sparkles } from 'lucide-react';
import {
    DEFAULT_TEACHER_THRESHOLDS,
    calculateTeacherGrader,
    type GradingThreshold,
} from '@/lib/tools/grades';
import { emitToolSuccess } from '@/lib/tools/upsell';

export default function TeacherGraderWidget() {
    const [totalQuestionsStr, setTotalQuestionsStr] = useState<string>('25');
    const [wrongCountStr, setWrongCountStr] = useState<string>('3');
    const [allowHalfPoints, setAllowHalfPoints] = useState<boolean>(false);
    const [showScaleEditor, setShowScaleEditor] = useState<boolean>(false);
    const [thresholds, setThresholds] = useState<GradingThreshold[]>(DEFAULT_TEACHER_THRESHOLDS);
    const [thresholdDrafts, setThresholdDrafts] = useState<Record<string, string>>({});

    const totalQuestions = totalQuestionsStr.trim() === '' ? 0 : Number(totalQuestionsStr);
    const wrongCount = wrongCountStr.trim() === '' ? 0 : Number(wrongCountStr);

    const result = useMemo(
        () =>
            calculateTeacherGrader({
                totalQuestions,
                wrongCount,
                allowHalfPoints,
                thresholds,
            }),
        [totalQuestions, wrongCount, allowHalfPoints, thresholds]
    );

    const step = allowHalfPoints ? 0.5 : 1;

    const adjustWrong = (delta: number) => {
        const current = Number.isFinite(wrongCount) ? wrongCount : 0;
        const maxQ = result.totalQuestions > 0 ? result.totalQuestions : 100;
        const next = Math.min(maxQ, Math.max(0, Math.round((current + delta) * 2) / 2));
        setWrongCountStr(String(next));
        emitToolSuccess({ slug: 'teacher-grader-calculator', action: 'calculate', label: 'Adjust wrong count' });
    };

    const loadSample = () => {
        setTotalQuestionsStr('25');
        setWrongCountStr('3');
        setAllowHalfPoints(false);
        setThresholds(DEFAULT_TEACHER_THRESHOLDS);
        setThresholdDrafts({});
        emitToolSuccess({ slug: 'teacher-grader-calculator', action: 'calculate', label: 'Load 25-Question Sample' });
    };

    const updateThreshold = (letter: string, minPercent: number) => {
        setThresholds((prev) =>
            prev.map((row) =>
                row.letter === letter ? { ...row, minPercent: Math.min(100, Math.max(0, minPercent)) } : row
            )
        );
    };

    return (
        <div className="space-y-5">
            {/* Top Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary cursor-pointer">
                        <input
                            type="checkbox"
                            checked={allowHalfPoints}
                            onChange={(e) => setAllowHalfPoints(e.target.checked)}
                            className="rounded border-ink/25 text-cobalt focus:ring-cobalt"
                        />
                        <span>Half-point (.5) increments</span>
                    </label>
                    <button
                        type="button"
                        onClick={() => setShowScaleEditor((v) => !v)}
                        aria-expanded={showScaleEditor}
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 min-h-[34px] text-xs font-medium text-ink-secondary"
                    >
                        <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Customize scale</span>
                    </button>
                </div>

                <button
                    type="button"
                    onClick={loadSample}
                    className="btn-soft px-3.5 py-1.5 min-h-[36px] text-xs"
                >
                    <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                    <span>Load 25-Question Sample</span>
                </button>
            </div>

            {/* Primary Inputs */}
            <div className="grid sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="grader-total-questions" className="block text-xs font-semibold text-ink-secondary mb-1.5">
                        Total questions
                    </label>
                    <input
                        id="grader-total-questions"
                        name="totalQuestions"
                        type="number"
                        min={0}
                        max={1000}
                        step={1}
                        value={totalQuestionsStr}
                        onChange={(e) => setTotalQuestionsStr(e.target.value)}
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-base font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                    />
                </div>

                <div>
                    <label htmlFor="grader-wrong-count" className="block text-xs font-semibold text-ink-secondary mb-1.5">
                        Number wrong
                    </label>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => adjustWrong(-step)}
                            aria-label="Decrease wrong count"
                            className="grid place-items-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-ink/[0.12] bg-paper hover:bg-surface-subtle text-ink shrink-0"
                        >
                            <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <input
                            id="grader-wrong-count"
                            name="wrongCount"
                            type="number"
                            min={0}
                            step={step}
                            value={wrongCountStr}
                            onChange={(e) => setWrongCountStr(e.target.value)}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-base font-mono tabular-nums text-ink text-center focus:outline-none focus-visible:border-cobalt"
                        />
                        <button
                            type="button"
                            onClick={() => adjustWrong(step)}
                            aria-label="Increase wrong count"
                            className="grid place-items-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-ink/[0.12] bg-paper hover:bg-surface-subtle text-ink shrink-0"
                        >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>

            {showScaleEditor && (
                <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/50 p-3.5">
                    <div className="text-xs font-semibold text-ink mb-2">Minimum percentage per letter grade</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {thresholds
                            .filter((t) => t.letter !== 'F')
                            .map((row) => (
                                <label key={row.letter} className="block text-xs text-ink-secondary">
                                    <span className="font-semibold text-ink">{row.letter} (%)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={thresholdDrafts[row.letter] ?? String(row.minPercent)}
                                        onChange={(e) => {
                                            const raw = e.target.value;
                                            setThresholdDrafts((prev) => ({ ...prev, [row.letter]: raw }));
                                            if (raw.trim() !== '') {
                                                const parsed = Number(raw);
                                                if (Number.isFinite(parsed)) {
                                                    updateThreshold(row.letter, parsed);
                                                }
                                            }
                                        }}
                                        onBlur={() => {
                                            setThresholdDrafts((prev) => {
                                                if (!(row.letter in prev)) return prev;
                                                const next = { ...prev };
                                                delete next[row.letter];
                                                return next;
                                            });
                                        }}
                                        className="mt-1 w-full rounded-lg border border-ink/[0.12] bg-paper px-2.5 py-1.5 font-mono tabular-nums text-xs text-ink"
                                    />
                                </label>
                            ))}
                    </div>
                </div>
            )}

            {/* Validation Error on 0 questions */}
            {!result.isValid && result.errorMessage && (
                <div role="alert" className="rounded-xl border border-amber-400/60 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950">
                    {result.errorMessage}
                </div>
            )}

            {/* Live Score Readout */}
            <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/50 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-cobalt">Score</div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-1">
                        {result.scorePercent !== null ? `${result.scorePercent.toFixed(1)}%` : '—'}
                    </div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/60 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Correct</div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-1">
                        {result.correctCount !== null ? `${result.correctCount} / ${result.totalQuestions}` : '—'}
                    </div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Letter</div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-emeraldBrand mt-1">
                        {result.letterGrade ?? '—'}
                    </div>
                </div>
            </div>

            {/* EZ-Grader Reference Chart */}
            {result.chartRows.length > 0 && (
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-ink-muted">
                        <span className="font-semibold text-ink">
                            EZ-Grader Chart ({result.totalQuestions} Questions)
                        </span>
                        <span>Click any row to select wrong count</span>
                    </div>
                    <div className="max-h-72 max-w-full overflow-auto rounded-xl border border-ink/[0.09]">
                        <table className="w-full text-left border-collapse text-xs min-w-[360px]">
                            <thead className="sticky top-0 bg-surface-subtle border-b border-ink/[0.08] font-semibold text-ink-secondary">
                                <tr>
                                    <th scope="col" className="px-3.5 py-2">Wrong</th>
                                    <th scope="col" className="px-3.5 py-2">Correct</th>
                                    <th scope="col" className="px-3.5 py-2">Percentage</th>
                                    <th scope="col" className="px-3.5 py-2 text-right">Letter</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ink/[0.06] font-mono tabular-nums">
                                {result.chartRows.map((row) => (
                                    <tr
                                        key={row.wrong}
                                        onClick={() => {
                                            setWrongCountStr(String(row.wrong));
                                            emitToolSuccess({ slug: 'teacher-grader-calculator', action: 'calculate' });
                                        }}
                                        className={`cursor-pointer transition-colors ${
                                            row.isSelected
                                                ? 'bg-cobalt-soft text-cobalt font-semibold'
                                                : 'bg-paper hover:bg-surface-subtle/50 text-ink-secondary'
                                        }`}
                                    >
                                        <td className="px-3.5 py-1.5">
                                            <button
                                                type="button"
                                                aria-pressed={row.isSelected}
                                                aria-label={`Select ${row.wrong} wrong (${row.correct} of ${result.totalQuestions} correct, ${row.percent.toFixed(1)}%, grade ${row.letterGrade})`}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setWrongCountStr(String(row.wrong));
                                                    emitToolSuccess({ slug: 'teacher-grader-calculator', action: 'calculate' });
                                                }}
                                                className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] px-2 py-1 rounded-lg hover:bg-paper/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                                            >
                                                {row.wrong}
                                            </button>
                                        </td>
                                        <td className="px-3.5 py-1.5">
                                            {row.correct} / {result.totalQuestions}
                                        </td>
                                        <td className="px-3.5 py-1.5">{row.percent.toFixed(1)}%</td>
                                        <td className="px-3.5 py-1.5 text-right font-sans font-semibold">
                                            {row.letterGrade}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
