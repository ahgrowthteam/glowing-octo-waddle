'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, RotateCcw, Sparkles } from 'lucide-react';
import type { ApExamConfig } from '@/data/tools';
import { buildApPresetInputs, calculateApScore } from '@/lib/tools/ap-curves';
import { emitToolSuccess } from '@/lib/tools/upsell';

export interface ApScoreWidgetProps {
    exams: ApExamConfig[];
    initialExamSlug?: string;
    isHub?: boolean;
}

export default function ApScoreWidget({
    exams,
    initialExamSlug = 'ap-calculus-ab',
    isHub = false,
}: ApScoreWidgetProps) {
    const router = useRouter();
    const [selectedSlug, setSelectedSlug] = useState<string>(initialExamSlug);

    const exam = useMemo(
        () => exams.find((e) => e.slug === selectedSlug) ?? exams[0],
        [exams, selectedSlug]
    );

    const [inputsBySlug, setInputsBySlug] = useState<Record<string, { mcqCorrect: number; frqScores: number[] }>>(() => {
        const initial: Record<string, { mcqCorrect: number; frqScores: number[] }> = {};
        for (const e of exams) {
            initial[e.slug] = buildApPresetInputs(e, 'target-5');
        }
        return initial;
    });
    const [inputDrafts, setInputDrafts] = useState<Record<string, string>>({});

    const clearDraft = (key: string) => {
        setInputDrafts((prev) => {
            if (!(key in prev)) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    const activeInput = inputsBySlug[exam.slug] ?? buildApPresetInputs(exam, 'target-5');
    const result = useMemo(() => calculateApScore(exam, activeInput), [exam, activeInput]);

    const updateExamInput = (next: { mcqCorrect: number; frqScores: number[] }) => {
        setInputsBySlug((prev) => ({
            ...prev,
            [exam.slug]: next,
        }));
    };

    const handleExamChange = (nextSlug: string) => {
        setSelectedSlug(nextSlug);
        if (!isHub) {
            router.push(`/tools/ap-score-calculator/${nextSlug}`);
        } else {
            emitToolSuccess({ slug: 'ap-score-calculator', action: 'calculate', label: nextSlug });
        }
    };

    const applyPreset = (preset: 'target-5' | 'target-3' | 'reset') => {
        updateExamInput(buildApPresetInputs(exam, preset));
        setInputDrafts({});
        if (preset === 'target-5' || preset === 'target-3') {
            emitToolSuccess({
                slug: isHub ? 'ap-score-calculator' : exam.slug,
                action: 'calculate',
                label: preset,
            });
        }
    };

    const scoreToneClass =
        result.apScore >= 4
            ? 'bg-emeraldBrand-soft border-emeraldBrand/30 text-emeraldBrand'
            : result.apScore === 3
              ? 'bg-cobalt-soft border-cobalt/25 text-cobalt'
              : 'bg-amber-50 border-amber-300 text-amber-900';

    return (
        <div className="space-y-5">
            {/* Exam Selector + Preset Buttons */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
                <div className="flex-1 min-w-0">
                    <label htmlFor="ap-exam-selector" className="block text-xs font-semibold text-ink-secondary mb-1.5">
                        College Board AP Subject
                    </label>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <select
                            id="ap-exam-selector"
                            name="apExam"
                            value={exam.slug}
                            onChange={(e) => handleExamChange(e.target.value)}
                            className="flex-1 min-w-[220px] appearance-none select-chevron rounded-xl border border-ink/[0.12] bg-paper pl-3.5 pr-9 py-2.5 text-sm font-semibold text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        >
                            {exams.map((item) => (
                                <option key={item.slug} value={item.slug}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                        {isHub && (
                            <Link
                                href={`/tools/ap-score-calculator/${exam.slug}`}
                                className="inline-flex items-center gap-1 rounded-xl border border-ink/[0.12] bg-surface-subtle/70 hover:border-cobalt hover:text-cobalt px-3 py-2.5 text-xs font-semibold text-ink-secondary transition-colors whitespace-nowrap"
                            >
                                <span>{exam.shortName} page</span>
                                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => applyPreset('target-5')}
                        className="btn-soft px-3.5 py-2 min-h-[38px] text-xs"
                    >
                        <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                        <span>Load Target 5 Sample</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => applyPreset('target-3')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3.5 py-2 min-h-[38px] text-xs font-semibold text-ink-secondary transition-colors"
                    >
                        <span>Load Target 3 Sample</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => applyPreset('reset')}
                        className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-2 min-h-[38px] text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reset</span>
                    </button>
                </div>
            </div>

            {/* Score Banner */}
            <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div
                        className={`grid place-items-center w-16 h-16 rounded-2xl border-2 font-display text-3xl font-bold tabular-nums shrink-0 ${scoreToneClass}`}
                        aria-label={`Projected AP Score ${result.apScore}`}
                    >
                        {result.apScore}
                    </div>
                    <div>
                        <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                            Projected {exam.shortName} Score
                        </div>
                        <div className="font-display text-xl font-bold text-ink mt-0.5">{result.scoreLabel}</div>
                        <p className="text-xs text-ink-muted mt-0.5">
                            {result.nextTarget
                                ? `Need ${result.nextTarget.pointsNeeded} more composite pts to reach a ${result.nextTarget.targetScore} (cutoff ${result.nextTarget.cutoffRequired}).`
                                : `Top tier reached (cutoff ${exam.cutoffs[5]}+ out of ${exam.compositeMax}).`}
                        </p>
                    </div>
                </div>

                <div className="text-left sm:text-right shrink-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Composite Score
                    </div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                        {result.compositeScore.toFixed(1)} <span className="text-base text-ink-muted">/ {result.compositeMax}</span>
                    </div>
                    <div className="text-xs font-mono text-ink-muted tabular-nums">
                        {result.compositePercent.toFixed(1)}% of max composite
                    </div>
                </div>
            </div>

            {/* Sliders */}
            <div className="space-y-4 rounded-2xl border border-ink/[0.09] bg-paper p-4">
                {/* Section 1 MCQ */}
                <div className="space-y-2 pb-3 border-b border-ink/[0.07]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="ap-mcq-number" className="text-sm font-semibold text-ink">
                            {exam.mcqLabel ?? 'Section 1: Multiple Choice (MCQ)'}
                        </label>
                        <span className="text-xs font-mono text-ink-muted tabular-nums">
                            Weight {Math.round(exam.mcqWeight * 1000) / 10}% · {result.mcqWeightedPoints.toFixed(1)} /{' '}
                            {result.mcqMaxWeightedPoints.toFixed(1)} pts
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        <input
                            type="range"
                            aria-label={`${exam.mcqLabel ?? 'Multiple Choice'} slider`}
                            min={0}
                            max={exam.mcqCount}
                            step={1}
                            value={activeInput.mcqCorrect}
                            onChange={(e) => {
                                clearDraft(`${exam.slug}-mcq`);
                                updateExamInput({
                                    ...activeInput,
                                    mcqCorrect: Number(e.target.value),
                                });
                                emitToolSuccess({
                                    slug: isHub ? 'ap-score-calculator' : exam.slug,
                                    action: 'calculate',
                                });
                            }}
                            className="flex-1 accent-cobalt cursor-pointer"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                            <input
                                id="ap-mcq-number"
                                name="mcqCorrect"
                                type="number"
                                min={0}
                                max={exam.mcqCount}
                                step={1}
                                value={inputDrafts[`${exam.slug}-mcq`] ?? String(activeInput.mcqCorrect)}
                                onChange={(e) => {
                                    const raw = e.target.value;
                                    setInputDrafts((prev) => ({ ...prev, [`${exam.slug}-mcq`]: raw }));
                                    if (raw.trim() !== '') {
                                        const parsed = Number(raw);
                                        if (Number.isFinite(parsed)) {
                                            updateExamInput({
                                                ...activeInput,
                                                mcqCorrect: Math.min(exam.mcqCount, Math.max(0, parsed)),
                                            });
                                        }
                                    }
                                }}
                                onBlur={() => clearDraft(`${exam.slug}-mcq`)}
                                className="w-16 rounded-lg border border-ink/[0.12] bg-paper px-2 py-1 text-sm font-mono tabular-nums text-center text-ink"
                            />
                            <span className="text-xs font-mono text-ink-muted">/ {exam.mcqCount}</span>
                        </div>
                    </div>
                </div>

                {/* Section 2 FRQ(s) */}
                {exam.frqSections.map((sec, idx) => {
                    const rawVal = activeInput.frqScores[idx] ?? 0;
                    const brk = result.frqBreakdowns[idx];
                    const frqKey = `${exam.slug}-frq-${idx}`;
                    return (
                        <div key={sec.label} className="space-y-2 pb-3 last:pb-0 border-b last:border-b-0 border-ink/[0.07]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label htmlFor={`ap-frq-${idx}`} className="text-sm font-semibold text-ink">
                                    {sec.label}
                                </label>
                                <span className="text-xs font-mono text-ink-muted tabular-nums">
                                    Weight {Math.round(sec.weight * 1000) / 10}% · {brk?.weightedPoints.toFixed(1) ?? '0.0'} /{' '}
                                    {brk?.maxWeightedPoints.toFixed(1) ?? '0.0'} pts
                                </span>
                            </div>
                            <div className="flex items-center gap-3">
                                <input
                                    type="range"
                                    aria-label={`${sec.label} slider`}
                                    min={0}
                                    max={sec.maxPoints}
                                    step={0.5}
                                    value={rawVal}
                                    onChange={(e) => {
                                        clearDraft(frqKey);
                                        const nextFrqs = [...activeInput.frqScores];
                                        nextFrqs[idx] = Number(e.target.value);
                                        updateExamInput({ ...activeInput, frqScores: nextFrqs });
                                        emitToolSuccess({
                                            slug: isHub ? 'ap-score-calculator' : exam.slug,
                                            action: 'calculate',
                                        });
                                    }}
                                    className="flex-1 accent-cobalt cursor-pointer"
                                />
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <input
                                        id={`ap-frq-${idx}`}
                                        name={`frq_${idx}`}
                                        type="number"
                                        min={0}
                                        max={sec.maxPoints}
                                        step={0.5}
                                        value={inputDrafts[frqKey] ?? String(rawVal)}
                                        onChange={(e) => {
                                            const raw = e.target.value;
                                            setInputDrafts((prev) => ({ ...prev, [frqKey]: raw }));
                                            if (raw.trim() !== '') {
                                                const parsed = Number(raw);
                                                if (Number.isFinite(parsed)) {
                                                    const nextFrqs = [...activeInput.frqScores];
                                                    nextFrqs[idx] = Math.min(
                                                        sec.maxPoints,
                                                        Math.max(0, parsed)
                                                    );
                                                    updateExamInput({ ...activeInput, frqScores: nextFrqs });
                                                }
                                            }
                                        }}
                                        onBlur={() => clearDraft(frqKey)}
                                        className="w-16 rounded-lg border border-ink/[0.12] bg-paper px-2 py-1 text-sm font-mono tabular-nums text-center text-ink"
                                    />
                                    <span className="text-xs font-mono text-ink-muted">/ {sec.maxPoints}</span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Cutoff Reference Band Table */}
            <div className="max-w-full overflow-x-auto rounded-xl border border-ink/[0.09]">
                <table className="w-full text-left border-collapse text-xs min-w-[380px]">
                    <thead>
                        <tr className="bg-surface-subtle/80 border-b border-ink/[0.08] font-semibold text-ink-secondary">
                            <th scope="col" className="px-3.5 py-2">AP Score</th>
                            <th scope="col" className="px-3.5 py-2">Qualification</th>
                            <th scope="col" className="px-3.5 py-2 text-right">Composite Range</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/[0.06] tabular-nums">
                        {result.cutoffBands.map((band) => {
                            const active = band.score === result.apScore;
                            return (
                                <tr
                                    key={band.score}
                                    className={active ? 'bg-cobalt-soft/70 font-semibold text-cobalt' : 'bg-paper text-ink-secondary'}
                                >
                                    <td className="px-3.5 py-2 font-display text-sm">{band.score}</td>
                                    <td className="px-3.5 py-2">{band.label}</td>
                                    <td className="px-3.5 py-2 text-right font-mono">
                                        {band.minComposite} – {band.maxComposite}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
