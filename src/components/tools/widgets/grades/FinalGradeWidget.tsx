'use client';

import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
    SAMPLE_FINAL_GRADE_INPUT,
    calculateFinalGrade,
    type FinalGradeInput,
    type FinalGradeMode,
} from '@/lib/tools/grades';
import { emitToolSuccess } from '@/lib/tools/upsell';

export default function FinalGradeWidget() {
    const [mode, setMode] = useState<FinalGradeMode>('percentage');
    const [currentGrade, setCurrentGrade] = useState<string>(String(SAMPLE_FINAL_GRADE_INPUT.currentGrade));
    const [targetGrade, setTargetGrade] = useState<string>(String(SAMPLE_FINAL_GRADE_INPUT.targetGrade));
    const [finalWeight, setFinalWeight] = useState<string>(String(SAMPLE_FINAL_GRADE_INPUT.finalWeight));
    const [extraCredit, setExtraCredit] = useState<string>('0');

    const [useTestReplacement, setUseTestReplacement] = useState<boolean>(false);
    const [lowestTestScore, setLowestTestScore] = useState<string>('72');
    const [lowestTestWeight, setLowestTestWeight] = useState<string>('15');

    const [useDropLowest, setUseDropLowest] = useState<boolean>(false);
    const [droppedScore, setDroppedScore] = useState<string>('65');
    const [droppedWeight, setDroppedWeight] = useState<string>('5');

    const [pointsEarned, setPointsEarned] = useState<string>(String(SAMPLE_FINAL_GRADE_INPUT.pointsEarned ?? 685));
    const [pointsPossibleSoFar, setPointsPossibleSoFar] = useState<string>(
        String(SAMPLE_FINAL_GRADE_INPUT.pointsPossibleSoFar ?? 780)
    );
    const [finalPointsPossible, setFinalPointsPossible] = useState<string>(
        String(SAMPLE_FINAL_GRADE_INPUT.finalPointsPossible ?? 220)
    );
    const [extraCreditPoints, setExtraCreditPoints] = useState<string>('0');

    const currentInput: FinalGradeInput = useMemo(
        () => ({
            mode,
            currentGrade: currentGrade.trim() === '' ? NaN : Number(currentGrade),
            targetGrade: targetGrade.trim() === '' ? NaN : Number(targetGrade),
            finalWeight: finalWeight.trim() === '' ? 0 : Number(finalWeight),
            extraCredit: Number(extraCredit) || 0,
            useTestReplacement,
            lowestTestScore: lowestTestScore.trim() === '' ? NaN : Number(lowestTestScore),
            lowestTestWeight: lowestTestWeight.trim() === '' ? NaN : Number(lowestTestWeight),
            useDropLowest,
            droppedScore: droppedScore.trim() === '' ? NaN : Number(droppedScore),
            droppedWeight: droppedWeight.trim() === '' ? NaN : Number(droppedWeight),
            pointsEarned: pointsEarned.trim() === '' ? NaN : Number(pointsEarned),
            pointsPossibleSoFar: pointsPossibleSoFar.trim() === '' ? NaN : Number(pointsPossibleSoFar),
            finalPointsPossible: finalPointsPossible.trim() === '' ? NaN : Number(finalPointsPossible),
            extraCreditPoints: Number(extraCreditPoints) || 0,
        }),
        [
            mode,
            currentGrade,
            targetGrade,
            finalWeight,
            extraCredit,
            useTestReplacement,
            lowestTestScore,
            lowestTestWeight,
            useDropLowest,
            droppedScore,
            droppedWeight,
            pointsEarned,
            pointsPossibleSoFar,
            finalPointsPossible,
            extraCreditPoints,
        ]
    );

    const result = useMemo(() => calculateFinalGrade(currentInput), [currentInput]);

    const loadSample = () => {
        setMode('percentage');
        setCurrentGrade('87.5');
        setTargetGrade('90');
        setFinalWeight('25');
        setExtraCredit('1');
        setUseTestReplacement(true);
        setLowestTestScore('74');
        setLowestTestWeight('15');
        setUseDropLowest(false);
        emitToolSuccess({ slug: 'final-grade-calculator', action: 'calculate', label: 'Load Sample Finals' });
    };

    const emitIfValid = (label?: string, overrides?: Partial<FinalGradeInput>) => {
        const isValid = overrides
            ? calculateFinalGrade({ ...currentInput, ...overrides }).isValid
            : result.isValid;
        if (isValid) {
            emitToolSuccess({
                slug: 'final-grade-calculator',
                action: 'calculate',
                ...(label ? { label } : {}),
            });
        }
    };

    const statusBadgeClass =
        result.status === 'already-achieved' || result.status === 'achievable'
            ? 'bg-emeraldBrand-soft border-emeraldBrand/25 text-emeraldBrand'
            : result.status === 'exceeds-100'
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : 'bg-surface-subtle border-ink/[0.12] text-ink-secondary';

    return (
        <div className="space-y-5">
            {/* Mode Switch + Sample Preset */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-ink/[0.10] bg-surface-subtle p-1" role="group" aria-label="Grading calculation mode">
                    {(
                        [
                            { id: 'percentage', label: 'Percentage (%)' },
                            { id: 'points', label: 'Points-Based' },
                        ] as const
                    ).map((m) => (
                        <button
                            key={m.id}
                            type="button"
                            aria-pressed={mode === m.id}
                            onClick={() => {
                                setMode(m.id);
                                emitIfValid(m.label, { mode: m.id });
                            }}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                mode === m.id
                                    ? 'bg-paper text-ink shadow-xs border border-ink/[0.08]'
                                    : 'text-ink-muted hover:text-ink'
                            }`}
                        >
                            {m.label}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={loadSample}
                    className="btn-soft px-3.5 py-1.5 min-h-[36px] text-xs"
                >
                    <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                    <span>Load Sample Finals</span>
                </button>
            </div>

            {/* Inputs Grid */}
            {mode === 'percentage' ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                        <label htmlFor="final-current-grade" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Current grade (%)
                        </label>
                        <input
                            id="final-current-grade"
                            name="currentGrade"
                            type="number"
                            step={0.1}
                            value={currentGrade}
                            onChange={(e) => setCurrentGrade(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="final-target-grade" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Target grade (%)
                        </label>
                        <input
                            id="final-target-grade"
                            name="targetGrade"
                            type="number"
                            step={0.1}
                            value={targetGrade}
                            onChange={(e) => setTargetGrade(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="final-weight" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Final exam weight (%)
                        </label>
                        <input
                            id="final-weight"
                            name="finalWeight"
                            type="number"
                            min={0}
                            max={100}
                            step={0.5}
                            value={finalWeight}
                            onChange={(e) => setFinalWeight(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="final-extra-credit" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Extra credit (% pts)
                        </label>
                        <input
                            id="final-extra-credit"
                            name="extraCredit"
                            type="number"
                            step={0.5}
                            value={extraCredit}
                            onChange={(e) => setExtraCredit(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                </div>
            ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div>
                        <label htmlFor="points-earned" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Points earned so far
                        </label>
                        <input
                            id="points-earned"
                            name="pointsEarned"
                            type="number"
                            min={0}
                            step={1}
                            value={pointsEarned}
                            onChange={(e) => setPointsEarned(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                        />
                    </div>
                    <div>
                        <label htmlFor="points-possible-so-far" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Points possible so far
                        </label>
                        <input
                            id="points-possible-so-far"
                            name="pointsPossibleSoFar"
                            type="number"
                            min={0}
                            step={1}
                            value={pointsPossibleSoFar}
                            onChange={(e) => setPointsPossibleSoFar(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                        />
                    </div>
                    <div>
                        <label htmlFor="points-final-possible" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Final exam points
                        </label>
                        <input
                            id="points-final-possible"
                            name="finalPointsPossible"
                            type="number"
                            min={0}
                            step={1}
                            value={finalPointsPossible}
                            onChange={(e) => setFinalPointsPossible(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                        />
                    </div>
                    <div>
                        <label htmlFor="points-target-grade" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Target grade (%)
                        </label>
                        <input
                            id="points-target-grade"
                            name="targetGrade"
                            type="number"
                            step={0.1}
                            value={targetGrade}
                            onChange={(e) => setTargetGrade(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                        />
                    </div>
                    <div>
                        <label htmlFor="points-extra-credit" className="block text-xs font-semibold text-ink-secondary mb-1">
                            Extra credit (pts)
                        </label>
                        <input
                            id="points-extra-credit"
                            name="extraCreditPoints"
                            type="number"
                            step={1}
                            value={extraCreditPoints}
                            onChange={(e) => setExtraCreditPoints(e.target.value)}
                            onBlur={() => emitIfValid()}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                        />
                    </div>
                </div>
            )}

            {/* Syllabus Rules Toggles (Percentage mode) */}
            {mode === 'percentage' && (
                <div className="grid md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/40 p-3.5 space-y-2.5">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                            <input
                                type="checkbox"
                                checked={useTestReplacement}
                                onChange={(e) => {
                                    const checked = e.target.checked;
                                    setUseTestReplacement(checked);
                                    emitIfValid('Test replacement', { useTestReplacement: checked });
                                }}
                                className="rounded border-ink/25 text-cobalt focus:ring-cobalt"
                            />
                            <span>Final exam replaces lowest midterm</span>
                        </label>
                        {useTestReplacement && (
                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                                <div>
                                    <label htmlFor="lowest-test-score" className="block text-[11px] text-ink-muted mb-1">
                                        Lowest test (%)
                                    </label>
                                    <input
                                        id="lowest-test-score"
                                        type="number"
                                        min={0}
                                        max={100}
                                        step={0.1}
                                        value={lowestTestScore}
                                        onChange={(e) => setLowestTestScore(e.target.value)}
                                        onBlur={() => emitIfValid()}
                                        className="w-full rounded-lg border border-ink/[0.12] bg-paper px-2.5 py-1.5 text-xs font-mono tabular-nums"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="lowest-test-weight" className="block text-[11px] text-ink-muted mb-1">
                                        Test weight (%)
                                    </label>
                                    <input
                                        id="lowest-test-weight"
                                        type="number"
                                        min={0}
                                        max={100}
                                        step={0.5}
                                        value={lowestTestWeight}
                                        onChange={(e) => setLowestTestWeight(e.target.value)}
                                        onBlur={() => emitIfValid()}
                                        className="w-full rounded-lg border border-ink/[0.12] bg-paper px-2.5 py-1.5 text-xs font-mono tabular-nums"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/40 p-3.5 space-y-2.5">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                            <input
                                type="checkbox"
                                checked={useDropLowest}
                                onChange={(e) => {
                                    const checked = e.target.checked;
                                    setUseDropLowest(checked);
                                    emitIfValid('Drop lowest', { useDropLowest: checked });
                                }}
                                className="rounded border-ink/25 text-cobalt focus:ring-cobalt"
                            />
                            <span>Drop one low quiz / exam before final</span>
                        </label>
                        {useDropLowest && (
                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                                <div>
                                    <label htmlFor="dropped-score" className="block text-[11px] text-ink-muted mb-1">
                                        Dropped score (%)
                                    </label>
                                    <input
                                        id="dropped-score"
                                        type="number"
                                        min={0}
                                        max={100}
                                        step={0.1}
                                        value={droppedScore}
                                        onChange={(e) => setDroppedScore(e.target.value)}
                                        onBlur={() => emitIfValid()}
                                        className="w-full rounded-lg border border-ink/[0.12] bg-paper px-2.5 py-1.5 text-xs font-mono tabular-nums"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="dropped-weight" className="block text-[11px] text-ink-muted mb-1">
                                        Dropped weight (%)
                                    </label>
                                    <input
                                        id="dropped-weight"
                                        type="number"
                                        min={0}
                                        max={100}
                                        step={0.5}
                                        value={droppedWeight}
                                        onChange={(e) => setDroppedWeight(e.target.value)}
                                        onBlur={() => emitIfValid()}
                                        className="w-full rounded-lg border border-ink/[0.12] bg-paper px-2.5 py-1.5 text-xs font-mono tabular-nums"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Primary Result Card */}
            <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                            Required Final Exam Score
                        </span>
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass}`}>
                            {result.status === 'already-achieved'
                                ? 'Target Secured'
                                : result.status === 'achievable'
                                  ? 'Achievable'
                                  : result.status === 'exceeds-100'
                                    ? 'Above 100%'
                                    : result.status === 'invalid-input'
                                      ? 'Invalid Input'
                                      : 'Check Weight'}
                        </span>
                    </div>
                    <p role={!result.isValid ? 'alert' : undefined} className="text-sm text-ink-secondary">{result.message}</p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                    <div className="font-display text-3xl sm:text-4xl font-bold text-ink tabular-nums">
                        {result.neededPercent !== null ? `${result.neededPercent.toFixed(1)}%` : '—'}
                    </div>
                    {result.neededPoints !== null && (
                        <div className="text-xs font-mono text-ink-muted tabular-nums mt-0.5">
                            {result.neededPoints.toFixed(1)} / {Number(finalPointsPossible) || 0} pts
                        </div>
                    )}
                    {result.replacementApplied && (
                        <div className="text-[11px] font-semibold text-cobalt mt-0.5">Test replacement active</div>
                    )}
                </div>
            </div>

            {/* Multi-Target Grade Matrix */}
            <div className="max-w-full overflow-x-auto rounded-xl border border-ink/[0.09]">
                <table className="w-full text-left border-collapse text-sm min-w-[420px]">
                    <thead>
                        <tr className="bg-surface-subtle/75 border-b border-ink/[0.08] text-xs font-semibold text-ink-secondary">
                            <th scope="col" className="px-3.5 py-2.5">
                                Target Letter Grade
                            </th>
                            <th scope="col" className="px-3.5 py-2.5">
                                Course Cutoff
                            </th>
                            <th scope="col" className="px-3.5 py-2.5 text-right">
                                Needed on Final
                            </th>
                            <th scope="col" className="px-3.5 py-2.5 text-right">
                                Status
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/[0.07] tabular-nums">
                        {result.targetTable.map((row) => (
                            <tr key={row.label} className="bg-paper">
                                <td className="px-3.5 py-2 font-medium text-ink">{row.label}</td>
                                <td className="px-3.5 py-2 font-mono text-xs text-ink-muted">{row.targetPercent}%</td>
                                <td className="px-3.5 py-2 text-right font-mono font-semibold text-ink">
                                    {row.neededScore !== null ? `${row.neededScore.toFixed(1)}%` : '—'}
                                </td>
                                <td className="px-3.5 py-2 text-right text-xs text-ink-muted">
                                    {row.status === 'already-achieved'
                                        ? 'Cleared'
                                        : row.status === 'achievable'
                                          ? 'In reach'
                                          : row.status === 'exceeds-100'
                                            ? '> 100%'
                                            : row.status === 'invalid-input'
                                              ? 'Invalid input'
                                              : 'Needs weight > 0'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
