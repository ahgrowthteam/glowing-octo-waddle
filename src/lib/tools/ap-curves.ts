import type { ApExamConfig } from '@/data/tools';

export type ApFivePointScore = 1 | 2 | 3 | 4 | 5;

export interface ApScoreInput {
    mcqCorrect: number;
    frqScores: number[];
}

export interface ApFrqBreakdown {
    label: string;
    raw: number;
    maxPoints: number;
    weight: number;
    weightedPoints: number;
    maxWeightedPoints: number;
}

export interface ApCutoffBand {
    score: ApFivePointScore;
    minComposite: number;
    maxComposite: number;
    label: string;
}

export interface ApScoreResult {
    examSlug: string;
    mcqCorrect: number;
    mcqCount: number;
    mcqWeightedPoints: number;
    mcqMaxWeightedPoints: number;
    frqBreakdowns: ApFrqBreakdown[];
    compositeScore: number;
    compositeMax: number;
    compositePercent: number;
    apScore: ApFivePointScore;
    scoreLabel: string;
    cutoffBands: ApCutoffBand[];
    nextTarget: {
        targetScore: 2 | 3 | 4 | 5;
        cutoffRequired: number;
        pointsNeeded: number;
    } | null;
}

const AP_DESCRIPTORS: Record<ApFivePointScore, string> = {
    5: 'Extremely Well Qualified',
    4: 'Well Qualified',
    3: 'Qualified',
    2: 'Possibly Qualified',
    1: 'No Recommendation',
};

function roundTo(value: number, decimals = 1): number {
    if (!Number.isFinite(value)) return 0;
    const factor = 10 ** decimals;
    const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
    return Object.is(rounded, -0) ? 0 : rounded;
}

function clamp(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) return min;
    return Math.min(max, Math.max(min, value));
}

export function getApScoreDescriptor(score: ApFivePointScore): string {
    return AP_DESCRIPTORS[score];
}

export function calculateApScore(exam: ApExamConfig, input: ApScoreInput): ApScoreResult {
    const mcqClamped = clamp(Math.round(Number(input.mcqCorrect ?? 0)), 0, exam.mcqCount);
    const mcqMaxWeighted = roundTo(exam.mcqWeight * exam.compositeMax, 2);
    const mcqWeighted =
        exam.mcqCount > 0 ? (mcqClamped / exam.mcqCount) * exam.mcqWeight * exam.compositeMax : 0;

    let frqTotalWeighted = 0;
    const frqBreakdowns: ApFrqBreakdown[] = exam.frqSections.map((sec, idx) => {
        const rawInput = Number(input.frqScores[idx] ?? 0);
        const rawClamped = clamp(Math.round(rawInput * 2) / 2, 0, sec.maxPoints);
        const maxWeightedPoints = roundTo(sec.weight * exam.compositeMax, 2);
        const weightedPoints =
            sec.maxPoints > 0 ? (rawClamped / sec.maxPoints) * sec.weight * exam.compositeMax : 0;
        frqTotalWeighted += weightedPoints;
        return {
            label: sec.label,
            raw: rawClamped,
            maxPoints: sec.maxPoints,
            weight: sec.weight,
            weightedPoints: roundTo(weightedPoints, 2),
            maxWeightedPoints,
        };
    });

    const rawComposite = mcqWeighted + frqTotalWeighted;
    const compositeScore = roundTo(clamp(rawComposite, 0, exam.compositeMax), 1);
    const compositePercent =
        exam.compositeMax > 0 ? roundTo((compositeScore / exam.compositeMax) * 100, 1) : 0;

    let apScore: ApFivePointScore = 1;
    if (compositeScore >= exam.cutoffs[5]) apScore = 5;
    else if (compositeScore >= exam.cutoffs[4]) apScore = 4;
    else if (compositeScore >= exam.cutoffs[3]) apScore = 3;
    else if (compositeScore >= exam.cutoffs[2]) apScore = 2;

    const bandMax = (minVal: number, nextCutoff: number): number =>
        Math.max(minVal, roundTo(nextCutoff - 0.1, 1));

    const cutoffBands: ApCutoffBand[] = [
        { score: 5, minComposite: exam.cutoffs[5], maxComposite: exam.compositeMax, label: AP_DESCRIPTORS[5] },
        { score: 4, minComposite: exam.cutoffs[4], maxComposite: bandMax(exam.cutoffs[4], exam.cutoffs[5]), label: AP_DESCRIPTORS[4] },
        { score: 3, minComposite: exam.cutoffs[3], maxComposite: bandMax(exam.cutoffs[3], exam.cutoffs[4]), label: AP_DESCRIPTORS[3] },
        { score: 2, minComposite: exam.cutoffs[2], maxComposite: bandMax(exam.cutoffs[2], exam.cutoffs[3]), label: AP_DESCRIPTORS[2] },
        { score: 1, minComposite: 0, maxComposite: bandMax(0, exam.cutoffs[2]), label: AP_DESCRIPTORS[1] },
    ];

    let nextTarget: ApScoreResult['nextTarget'] = null;
    if (apScore < 5) {
        const nextScore = (apScore + 1) as 2 | 3 | 4 | 5;
        const cutoffRequired = exam.cutoffs[nextScore];
        nextTarget = {
            targetScore: nextScore,
            cutoffRequired,
            pointsNeeded: roundTo(Math.max(0, cutoffRequired - compositeScore), 1),
        };
    }

    return {
        examSlug: exam.slug,
        mcqCorrect: mcqClamped,
        mcqCount: exam.mcqCount,
        mcqWeightedPoints: roundTo(mcqWeighted, 2),
        mcqMaxWeightedPoints: mcqMaxWeighted,
        frqBreakdowns,
        compositeScore,
        compositeMax: exam.compositeMax,
        compositePercent,
        apScore,
        scoreLabel: AP_DESCRIPTORS[apScore],
        cutoffBands,
        nextTarget,
    };
}

export function buildApPresetInputs(
    exam: ApExamConfig,
    preset: 'target-5' | 'target-3' | 'reset'
): ApScoreInput {
    if (preset === 'reset') {
        return {
            mcqCorrect: 0,
            frqScores: exam.frqSections.map(() => 0),
        };
    }

    const ratio = preset === 'target-5' ? 0.82 : 0.54;
    let candidate: ApScoreInput = {
        mcqCorrect: Math.min(exam.mcqCount, Math.round(exam.mcqCount * ratio)),
        frqScores: exam.frqSections.map((sec) => Math.min(sec.maxPoints, Math.round(sec.maxPoints * ratio))),
    };

    // Ensure target-5 genuinely lands on 5 and target-3 lands on 3
    if (preset === 'target-5') {
        for (let step = 0; step < 10; step += 1) {
            if (calculateApScore(exam, candidate).apScore === 5) break;
            candidate = {
                mcqCorrect: Math.min(exam.mcqCount, candidate.mcqCorrect + Math.max(1, Math.ceil(exam.mcqCount * 0.04))),
                frqScores: candidate.frqScores.map((s, idx) =>
                    Math.min(exam.frqSections[idx].maxPoints, s + Math.max(1, Math.ceil(exam.frqSections[idx].maxPoints * 0.05)))
                ),
            };
        }
    } else if (preset === 'target-3') {
        for (let step = 0; step < 15; step += 1) {
            const score = calculateApScore(exam, candidate).apScore;
            if (score === 3) break;
            if (score > 3) {
                candidate = {
                    mcqCorrect: Math.max(0, candidate.mcqCorrect - Math.max(1, Math.ceil(exam.mcqCount * 0.04))),
                    frqScores: candidate.frqScores.map((s) => Math.max(0, s - 1)),
                };
            } else {
                candidate = {
                    mcqCorrect: Math.min(exam.mcqCount, candidate.mcqCorrect + Math.max(1, Math.ceil(exam.mcqCount * 0.04))),
                    frqScores: candidate.frqScores.map((s, idx) =>
                        Math.min(exam.frqSections[idx].maxPoints, s + 1)
                    ),
                };
            }
        }
    }

    return candidate;
}
