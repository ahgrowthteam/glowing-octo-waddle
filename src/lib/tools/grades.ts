export type GpaScaleMode = 'plus-minus' | 'standard';

export type GpaLetterGrade =
    | 'A+'
    | 'A'
    | 'A-'
    | 'B+'
    | 'B'
    | 'B-'
    | 'C+'
    | 'C'
    | 'C-'
    | 'D+'
    | 'D'
    | 'D-'
    | 'F';

export type NonGpaGradeCode = 'P' | 'NP' | 'S' | 'U' | 'W' | 'I' | 'CR' | 'NC' | 'AU' | 'PASS' | 'N/A';

export interface GpaCourseInput {
    id: string;
    name: string;
    credits: number;
    grade: string;
    included?: boolean;
}

export interface GpaCourseBreakdown {
    id: string;
    name: string;
    credits: number;
    normalizedGrade: string;
    gradePoints: number | null;
    qualityPoints: number;
    includedInGpa: boolean;
}

export interface GpaCalculationInput {
    courses: GpaCourseInput[];
    scale: GpaScaleMode;
    priorGpa?: number | null;
    priorCredits?: number | null;
}

export interface GpaCalculationResult {
    semesterGpa: number;
    semesterCredits: number;
    semesterQualityPoints: number;
    cumulativeGpa: number;
    cumulativeCredits: number;
    cumulativeQualityPoints: number;
    excludedCredits: number;
    rows: GpaCourseBreakdown[];
    warnings: string[];
}

export interface ParsedCanvasRow {
    id: string;
    name: string;
    rawScore: string;
    percentage: number | null;
    letterGrade: string;
    credits: number;
    creditsSource: 'parsed' | 'default';
    included: boolean;
    status: 'graded' | 'ungraded';
}

export interface CanvasPasteParseResult {
    courses: ParsedCanvasRow[];
    ungradedCount: number;
    skippedLines: string[];
}

const PLUS_MINUS_POINTS: Record<GpaLetterGrade, number> = {
    'A+': 4.0,
    A: 4.0,
    'A-': 3.7,
    'B+': 3.3,
    B: 3.0,
    'B-': 2.7,
    'C+': 2.3,
    C: 2.0,
    'C-': 1.7,
    'D+': 1.3,
    D: 1.0,
    'D-': 0.7,
    F: 0.0,
};

const STANDARD_POINTS: Record<GpaLetterGrade, number> = {
    'A+': 4.0,
    A: 4.0,
    'A-': 4.0,
    'B+': 3.0,
    B: 3.0,
    'B-': 3.0,
    'C+': 2.0,
    C: 2.0,
    'C-': 2.0,
    'D+': 1.0,
    D: 1.0,
    'D-': 1.0,
    F: 0.0,
};

const NON_GPA_CODES = new Set<string>(['P', 'NP', 'S', 'U', 'W', 'I', 'CR', 'NC', 'AU', 'N/A', 'EX', 'PASS']);

export const GPA_LETTER_OPTIONS: GpaLetterGrade[] = [
    'A+',
    'A',
    'A-',
    'B+',
    'B',
    'B-',
    'C+',
    'C',
    'C-',
    'D+',
    'D',
    'D-',
    'F',
];

export const GPA_NON_CREDIT_OPTIONS: NonGpaGradeCode[] = [
    'P',
    'NP',
    'S',
    'U',
    'W',
    'I',
    'CR',
    'NC',
    'AU',
    'PASS',
    'N/A',
];

export function roundTo(value: number, decimals = 2): number {
    if (!Number.isFinite(value)) return 0;
    const factor = 10 ** decimals;
    const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
    return Object.is(rounded, -0) ? 0 : rounded;
}

export function clamp(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) return min;
    return Math.min(max, Math.max(min, value));
}

export function percentageToLetter(pct: number, scale: GpaScaleMode = 'plus-minus'): GpaLetterGrade {
    const safe = Number.isFinite(pct) ? pct : 0;
    if (scale === 'standard') {
        if (safe >= 90) return 'A';
        if (safe >= 80) return 'B';
        if (safe >= 70) return 'C';
        if (safe >= 60) return 'D';
        return 'F';
    }
    if (safe >= 93) return 'A';
    if (safe >= 90) return 'A-';
    if (safe >= 87) return 'B+';
    if (safe >= 83) return 'B';
    if (safe >= 80) return 'B-';
    if (safe >= 77) return 'C+';
    if (safe >= 73) return 'C';
    if (safe >= 70) return 'C-';
    if (safe >= 67) return 'D+';
    if (safe >= 63) return 'D';
    if (safe >= 60) return 'D-';
    return 'F';
}

export function gradeToPoints(
    rawGrade: string,
    scale: GpaScaleMode = 'plus-minus'
): { normalizedGrade: string; points: number | null } {
    const cleaned = String(rawGrade ?? '').trim().toUpperCase();
    if (!cleaned || cleaned === '-' || cleaned === '—') {
        return { normalizedGrade: 'N/A', points: null };
    }
    if (NON_GPA_CODES.has(cleaned)) {
        return { normalizedGrade: cleaned === 'EX' ? 'N/A' : cleaned, points: null };
    }
    const table = scale === 'standard' ? STANDARD_POINTS : PLUS_MINUS_POINTS;
    if (cleaned in table) {
        const letter = cleaned as GpaLetterGrade;
        return { normalizedGrade: letter, points: table[letter] };
    }
    // Try percentage string like "92.4%" or "92.4"
    const pctMatch = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*%?$/);
    if (pctMatch) {
        const numeric = Number(pctMatch[1]);
        if (Number.isFinite(numeric)) {
            const letter = percentageToLetter(numeric, scale);
            return { normalizedGrade: letter, points: table[letter] };
        }
    }
    return { normalizedGrade: 'N/A', points: null };
}

export function calculateGpa(input: GpaCalculationInput): GpaCalculationResult {
    const warnings: string[] = [];
    let semesterCredits = 0;
    let semesterQualityPoints = 0;
    let excludedCredits = 0;

    const rows: GpaCourseBreakdown[] = input.courses.map((course) => {
        const rawCredits = Number(course.credits);
        const credits = Number.isFinite(rawCredits) && rawCredits > 0 ? rawCredits : 0;
        if (rawCredits < 0) {
            warnings.push(`Negative credits on "${course.name || 'Course'}" were treated as 0.`);
        }

        const { normalizedGrade, points } = gradeToPoints(course.grade, input.scale);
        const isIncluded = course.included !== false && points !== null && credits > 0;

        if (isIncluded && points !== null) {
            const qp = credits * points;
            semesterCredits += credits;
            semesterQualityPoints += qp;
            return {
                id: course.id,
                name: course.name,
                credits,
                normalizedGrade,
                gradePoints: points,
                qualityPoints: roundTo(qp, 3),
                includedInGpa: true,
            };
        }

        if (credits > 0) {
            excludedCredits += credits;
        }
        return {
            id: course.id,
            name: course.name,
            credits,
            normalizedGrade,
            gradePoints: points,
            qualityPoints: 0,
            includedInGpa: false,
        };
    });

    const semesterGpa = semesterCredits > 0 ? roundTo(semesterQualityPoints / semesterCredits, 2) : 0;

    let safePriorGpa = Number(input.priorGpa ?? 0);
    let safePriorCredits = Number(input.priorCredits ?? 0);
    if (!Number.isFinite(safePriorGpa)) safePriorGpa = 0;
    if (!Number.isFinite(safePriorCredits)) safePriorCredits = 0;

    if (safePriorGpa < 0 || safePriorGpa > 4.0) {
        warnings.push('Prior cumulative GPA was clamped to the 0.00–4.00 scale.');
        safePriorGpa = clamp(safePriorGpa, 0, 4.0);
    }
    if (safePriorCredits < 0) {
        warnings.push('Negative prior credits were ignored.');
        safePriorCredits = 0;
    }

    const priorQualityPoints = safePriorGpa * safePriorCredits;
    const cumulativeCredits = safePriorCredits + semesterCredits;
    const cumulativeQualityPoints = priorQualityPoints + semesterQualityPoints;
    const cumulativeGpa = cumulativeCredits > 0 ? roundTo(cumulativeQualityPoints / cumulativeCredits, 2) : 0;

    return {
        semesterGpa,
        semesterCredits: roundTo(semesterCredits, 2),
        semesterQualityPoints: roundTo(semesterQualityPoints, 2),
        cumulativeGpa,
        cumulativeCredits: roundTo(cumulativeCredits, 2),
        cumulativeQualityPoints: roundTo(cumulativeQualityPoints, 2),
        excludedCredits: roundTo(excludedCredits, 2),
        rows,
        warnings,
    };
}

const CANVAS_NOISE_PATTERNS = [
    /^click to test a different score$/i,
    /^what-if scores$/i,
    /^show saved$/i,
    /^revert to actual score$/i,
    /^total$/i,
    /^course\s+term\s+/i,
    /^name\s+due\s+submitted/i,
    /^assignments?\s+weight$/i,
    /^grades for /i,
    /^print grades$/i,
    /^arrange by$/i,
];

function isNoiseLine(line: string): boolean {
    const trimmed = line.trim();
    if (!trimmed) return true;
    return CANVAS_NOISE_PATTERNS.some((re) => re.test(trimmed));
}

function parseScoreToken(
    text: string,
    scale: GpaScaleMode
): { rawScore: string; percentage: number | null; letterGrade: string; status: 'graded' | 'ungraded' } | null {
    const trimmed = text.trim();
    if (!trimmed) return null;

    // 1. Check ungraded tokens (including ASCII and Unicode em/en dash ratios)
    if (/^(?:n\/a|ex|excused|[-—–]|[-—–]?\s*\/\s*\d+(?:\.\d+)?)$/i.test(trimmed)) {
        return {
            rawScore: trimmed,
            percentage: null,
            letterGrade: 'N/A',
            status: 'ungraded',
        };
    }

    // 2. Check ratio like "85 / 100", "-5 / 100", "0 / 0", or "104/100"
    const ratioMatch = trimmed.match(/(?:^|\s|\()(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
    if (ratioMatch) {
        const earned = Number(ratioMatch[1]);
        const possible = Number(ratioMatch[2]);
        if (!Number.isFinite(earned) || !Number.isFinite(possible) || possible <= 0) {
            return {
                rawScore: trimmed,
                percentage: null,
                letterGrade: 'N/A',
                status: 'ungraded',
            };
        }
        const pct = roundTo((earned / possible) * 100, 2);
        return {
            rawScore: trimmed,
            percentage: pct,
            letterGrade: percentageToLetter(pct, scale),
            status: 'graded',
        };
    }

    // 3. Check percentage + optional letter like "92.4% (A-)" or "92.4%"
    const pctLetterMatch = trimmed.match(/(-?\d+(?:\.\d+)?)\s*%(?:\s*\(\s*([A-DF][+-]?)\s*\))?/i);
    if (pctLetterMatch) {
        const pct = Number(pctLetterMatch[1]);
        if (Number.isFinite(pct)) {
            const explicitLetter = pctLetterMatch[2]?.toUpperCase();
            const letter = explicitLetter && explicitLetter in PLUS_MINUS_POINTS
                ? explicitLetter
                : percentageToLetter(pct, scale);
            return {
                rawScore: trimmed,
                percentage: roundTo(pct, 2),
                letterGrade: letter,
                status: 'graded',
            };
        }
    }

    // 4. Check standalone letter grade like "A-", "B+", or non-GPA codes
    const letterOnlyMatch = trimmed.match(/^([A-DF][+-]?|PASS|NP|CR|NC|AU|P|S|U|W|I)$/i);
    if (letterOnlyMatch) {
        const code = letterOnlyMatch[1].toUpperCase();
        if (NON_GPA_CODES.has(code)) {
            return { rawScore: trimmed, percentage: null, letterGrade: code, status: 'ungraded' };
        }
        return { rawScore: trimmed, percentage: null, letterGrade: code, status: 'graded' };
    }

    return null;
}

function extractCreditsFromCells(cells: string[]): { credits: number; source: 'parsed' | 'default' } {
    for (const cell of cells) {
        const explicitMatch = cell.match(/(?:^|[\s(,])(\d+(?:\.\d+)?)\s*(?:cr(?:edit)?s?|units?|hrs?)\b/i);
        if (explicitMatch) {
            const val = Number(explicitMatch[1]);
            if (Number.isFinite(val) && val >= 0 && val <= 12) {
                return { credits: val, source: 'parsed' };
            }
        }
        const trimmed = cell.trim();
        if (/^(?:0(?:\.0|\.5)?|[1-9](?:\.0|\.5)?|1[0-2](?:\.0|\.5)?)$/.test(trimmed)) {
            const val = Number(trimmed);
            if (Number.isFinite(val) && val >= 0 && val <= 12) {
                return { credits: val, source: 'parsed' };
            }
        }
    }
    return { credits: 3, source: 'default' };
}

function isStandaloneScoreLine(text: string, scale: GpaScaleMode): boolean {
    const trimmed = text.trim();
    if (!trimmed || trimmed.includes('\t')) return false;
    const matchesStandaloneShape =
        /^(?:n\/a|ex|excused|[-—–]|[-—–]?\s*\/\s*\d+(?:\.\d+)?)(?:\s*\(\s*(?:-?\d+(?:\.\d+)?%|n\/a|ex|excused)\s*\))?$/i.test(
            trimmed
        ) ||
        /^(?:\(\s*)?-?\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?(?:\s*\))?(?:\s*\(\s*(?:-?\d+(?:\.\d+)?%|[A-DF][+-]?)\s*\)){0,2}$/i.test(
            trimmed
        ) ||
        /^-?\d+(?:\.\d+)?\s*%(?:\s*\(\s*[A-DF][+-]?\s*\))?$/i.test(trimmed) ||
        /^([A-DF][+-]?|PASS|NP|CR|NC|AU|P|S|U|W|I)$/i.test(trimmed);
    return matchesStandaloneShape && parseScoreToken(trimmed, scale) !== null;
}

export function parseCanvasGradesPaste(
    rawText: string,
    scale: GpaScaleMode = 'plus-minus'
): CanvasPasteParseResult {
    const lines = String(rawText ?? '')
        .replace(/\r\n/g, '\n')
        .split('\n');

    const courses: ParsedCanvasRow[] = [];
    const skippedLines: string[] = [];
    let ungradedCount = 0;
    let pendingTitle: string | null = null;
    let rowIndex = 0;

    for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i].trim();
        if (isNoiseLine(line)) {
            if (line) skippedLines.push(line);
            continue;
        }

        const tabCells = line
            .split(/\t+|\s{2,}/)
            .map((c) => c.trim())
            .filter(Boolean);

        if (tabCells.length >= 2) {
            let parsedScore: ReturnType<typeof parseScoreToken> = null;
            let scoreCellIdx = -1;
            for (let cIdx = tabCells.length - 1; cIdx >= 1; cIdx -= 1) {
                const attempt = parseScoreToken(tabCells[cIdx], scale);
                if (attempt) {
                    parsedScore = attempt;
                    scoreCellIdx = cIdx;
                    break;
                }
            }

            if (parsedScore) {
                const name = tabCells[0];
                const remainingCells = tabCells.filter((_, idx) => idx !== 0 && idx !== scoreCellIdx);
                let creditInfo = extractCreditsFromCells(remainingCells);
                if (creditInfo.source === 'default') {
                    creditInfo = extractCreditsFromCells([name]);
                }
                rowIndex += 1;
                if (parsedScore.status === 'ungraded') ungradedCount += 1;
                courses.push({
                    id: `canvas-${rowIndex}`,
                    name,
                    rawScore: parsedScore.rawScore,
                    percentage: parsedScore.percentage,
                    letterGrade: parsedScore.letterGrade,
                    credits: creditInfo.credits,
                    creditsSource: creditInfo.source,
                    included: parsedScore.status === 'graded',
                    status: parsedScore.status,
                });
                pendingTitle = null;
                continue;
            }
        }

        // Single-column or multi-line Canvas copy-paste
        const inlineScoreMatch = line.match(
            /^(.+?)\s+((?:[-—–]\s*\/\s*\d+(?:\.\d+)?)|(?:-?\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?(?:\s*\(\s*(?:-?\d+(?:\.\d+)?%|[A-DF][+-]?)\s*\))?)|(?:-?\d+(?:\.\d+)?%(?:\s*\([A-DF][+-]?\))?)|(?:[A-DF][+-]?)|(?:PASS|NP|CR|NC|AU|EX|N\/A|P|S|U|W|I))$/i
        );
        if (inlineScoreMatch) {
            const candidateTitle = inlineScoreMatch[1].trim();
            const trailingToken = inlineScoreMatch[2].trim();
            const isSingleLetterToken = /^[A-Z]$/i.test(trailingToken);
            let nextIsStandaloneScore = false;
            if (isSingleLetterToken) {
                for (let j = i + 1; j < lines.length; j += 1) {
                    const nextTrimmed = lines[j].trim();
                    if (
                        isNoiseLine(nextTrimmed) ||
                        /^(?:spring|fall|summer|winter)\s+\d{4}$/i.test(nextTrimmed) ||
                        /^(?:submitted|missing|late)$/i.test(nextTrimmed)
                    ) {
                        continue;
                    }
                    nextIsStandaloneScore = isStandaloneScoreLine(nextTrimmed, scale);
                    break;
                }
            }

            const candidateScore = parseScoreToken(inlineScoreMatch[2], scale);
            if (
                candidateScore &&
                candidateTitle &&
                !/^(?:score|grade|points)$/i.test(candidateTitle) &&
                !nextIsStandaloneScore
            ) {
                rowIndex += 1;
                if (candidateScore.status === 'ungraded') ungradedCount += 1;
                const creditInfo = extractCreditsFromCells([candidateTitle]);
                courses.push({
                    id: `canvas-${rowIndex}`,
                    name: candidateTitle,
                    rawScore: candidateScore.rawScore,
                    percentage: candidateScore.percentage,
                    letterGrade: candidateScore.letterGrade,
                    credits: creditInfo.credits,
                    creditsSource: creditInfo.source,
                    included: candidateScore.status === 'graded',
                    status: candidateScore.status,
                });
                pendingTitle = null;
                continue;
            }
        }

        // Score-only line paired with previous title line
        const standaloneScore = parseScoreToken(line, scale);
        if (standaloneScore && pendingTitle) {
            rowIndex += 1;
            if (standaloneScore.status === 'ungraded') ungradedCount += 1;
            const creditInfo = extractCreditsFromCells([pendingTitle]);
            courses.push({
                id: `canvas-${rowIndex}`,
                name: pendingTitle,
                rawScore: standaloneScore.rawScore,
                percentage: standaloneScore.percentage,
                letterGrade: standaloneScore.letterGrade,
                credits: creditInfo.credits,
                creditsSource: creditInfo.source,
                included: standaloneScore.status === 'graded',
                status: standaloneScore.status,
            });
            pendingTitle = null;
            continue;
        }

        // Potential course/assignment title waiting for score on next line
        if (!/^(?:spring|fall|summer|winter)\s+\d{4}$/i.test(line) && !/^(?:submitted|missing|late)$/i.test(line)) {
            if (pendingTitle) skippedLines.push(pendingTitle);
            pendingTitle = line;
        } else {
            skippedLines.push(line);
        }
    }

    if (pendingTitle) {
        skippedLines.push(pendingTitle);
    }

    return {
        courses,
        ungradedCount,
        skippedLines,
    };
}

export const SAMPLE_GPA_COURSES: GpaCourseInput[] = [
    { id: 'c1', name: 'BIO 101 — General Biology', credits: 4, grade: 'A-' },
    { id: 'c2', name: 'MATH 221 — Calculus I', credits: 4, grade: 'B+' },
    { id: 'c3', name: 'ENGL 104 — Academic Writing', credits: 3, grade: 'A' },
    { id: 'c4', name: 'HIST 201 — Modern World History', credits: 3, grade: 'B' },
    { id: 'c5', name: 'CS 110 — Intro to Programming Lab', credits: 1, grade: 'P' },
];

export const SAMPLE_CANVAS_PASTE = [
    'Course\tTerm\tGrade',
    'CHEM 105 - General Chemistry\tFall 2026\t4 cr\t91.4% (A-)',
    'PSYC 101 - Intro to Psychology\tFall 2026\t3 cr\t95.2% (A)',
    'MATH 240 - Linear Algebra\tFall 2026\t4 cr\t86.5% (B)',
    'ECON 202 - Macroeconomics\tFall 2026\t3 cr\t88.8% (B+)',
    'UNIV 100 - Academic Seminar\tFall 2026\t1 cr\tN/A',
].join('\n');

// ── Final Grade Calculator ────────────────────────────────────────────────────

export type FinalGradeMode = 'percentage' | 'points';

export interface FinalGradeInput {
    mode: FinalGradeMode;
    currentGrade: number;
    targetGrade: number;
    finalWeight: number;
    extraCredit?: number;
    useTestReplacement?: boolean;
    lowestTestScore?: number;
    lowestTestWeight?: number;
    useDropLowest?: boolean;
    droppedScore?: number;
    droppedWeight?: number;
    pointsEarned?: number;
    pointsPossibleSoFar?: number;
    finalPointsPossible?: number;
    extraCreditPoints?: number;
}

export type FinalGradeStatus =
    | 'achievable'
    | 'already-achieved'
    | 'exceeds-100'
    | 'zero-weight'
    | 'invalid-input';

export interface FinalGradeTargetRow {
    label: string;
    targetPercent: number;
    neededScore: number | null;
    status: FinalGradeStatus;
}

export interface FinalGradeResult {
    isValid: boolean;
    status: FinalGradeStatus;
    neededPercent: number | null;
    neededPoints: number | null;
    effectiveCurrentGrade: number;
    replacementApplied: boolean;
    message: string;
    targetTable: FinalGradeTargetRow[];
}

const DEFAULT_FINAL_TARGETS: { label: string; targetPercent: number }[] = [
    { label: 'A (93%)', targetPercent: 93 },
    { label: 'A- (90%)', targetPercent: 90 },
    { label: 'B+ (87%)', targetPercent: 87 },
    { label: 'B (83%)', targetPercent: 83 },
    { label: 'C+ (77%)', targetPercent: 77 },
    { label: 'Pass / C- (70%)', targetPercent: 70 },
];

function classifyNeededPercent(needed: number): FinalGradeStatus {
    if (needed <= 0) return 'already-achieved';
    if (needed > 100) return 'exceeds-100';
    return 'achievable';
}

export function calculateFinalGrade(input: FinalGradeInput): FinalGradeResult {
    if (input.mode === 'points') {
        const earned = Number(input.pointsEarned ?? 0);
        const possibleSoFar = Number(input.pointsPossibleSoFar ?? 0);
        const finalPossible = Number(input.finalPointsPossible ?? 0);
        const target = Number(input.targetGrade);
        const extraPts = Number(input.extraCreditPoints ?? 0);

        const safeCurrentPct =
            Number.isFinite(earned) && Number.isFinite(possibleSoFar) && possibleSoFar > 0
                ? roundTo((earned / possibleSoFar) * 100, 2)
                : 0;

        if (!Number.isFinite(finalPossible) || finalPossible <= 0) {
            return {
                isValid: false,
                status: 'zero-weight',
                neededPercent: null,
                neededPoints: null,
                effectiveCurrentGrade: safeCurrentPct,
                replacementApplied: false,
                message: 'Final exam points possible must be greater than 0 to compute a required score.',
                targetTable: DEFAULT_FINAL_TARGETS.map((t) => ({
                    label: t.label,
                    targetPercent: t.targetPercent,
                    neededScore: null,
                    status: 'zero-weight',
                })),
            };
        }

        if (
            !Number.isFinite(earned) ||
            earned < 0 ||
            !Number.isFinite(possibleSoFar) ||
            possibleSoFar < 0 ||
            !Number.isFinite(target)
        ) {
            return {
                isValid: false,
                status: 'invalid-input',
                neededPercent: null,
                neededPoints: null,
                effectiveCurrentGrade: safeCurrentPct,
                replacementApplied: false,
                message: 'Enter valid numeric point values for earned, possible, and target grade.',
                targetTable: DEFAULT_FINAL_TARGETS.map((t) => ({
                    label: t.label,
                    targetPercent: t.targetPercent,
                    neededScore: null,
                    status: 'invalid-input',
                })),
            };
        }

        const totalCoursePoints = possibleSoFar + finalPossible;
        const safeExtraPts = Number.isFinite(extraPts) ? extraPts : 0;

        const computeForTarget = (targetPct: number) => {
            const neededPts = (targetPct / 100) * totalCoursePoints - earned - safeExtraPts;
            const neededPct = (neededPts / finalPossible) * 100;
            return {
                neededPts: roundTo(neededPts, 2),
                neededPct: roundTo(neededPct, 2),
                status: classifyNeededPercent(neededPct),
            };
        };

        const primary = computeForTarget(target);
        const targetTable: FinalGradeTargetRow[] = DEFAULT_FINAL_TARGETS.map((row) => {
            const res = computeForTarget(row.targetPercent);
            return {
                label: row.label,
                targetPercent: row.targetPercent,
                neededScore: res.neededPct,
                status: res.status,
            };
        });

        const message =
            primary.status === 'already-achieved'
                ? `You have already cleared ${target}% (${primary.neededPts} pts needed on the final).`
                : primary.status === 'exceeds-100'
                  ? `You need ${primary.neededPct}% (${primary.neededPts} / ${finalPossible} pts), which exceeds 100% without extra credit.`
                  : `You need ${primary.neededPct}% (${primary.neededPts} / ${finalPossible} pts) on the final exam.`;

        return {
            isValid: true,
            status: primary.status,
            neededPercent: primary.neededPct,
            neededPoints: primary.neededPts,
            effectiveCurrentGrade: safeCurrentPct,
            replacementApplied: false,
            message,
            targetTable,
        };
    }

    // Percentage mode
    const current = Number(input.currentGrade);
    const target = Number(input.targetGrade);
    const finalWeight = Number(input.finalWeight);
    const extraCredit = Number.isFinite(Number(input.extraCredit)) ? Number(input.extraCredit) : 0;

    const safeCurrent = Number.isFinite(current) ? current : 0;

    if (!Number.isFinite(finalWeight) || finalWeight <= 0) {
        return {
            isValid: false,
            status: 'zero-weight',
            neededPercent: null,
            neededPoints: null,
            effectiveCurrentGrade: roundTo(safeCurrent, 2),
            replacementApplied: false,
            message: 'Final exam weight must be greater than 0% to solve for a required score.',
            targetTable: DEFAULT_FINAL_TARGETS.map((t) => ({
                label: t.label,
                targetPercent: t.targetPercent,
                neededScore: null,
                status: 'zero-weight',
            })),
        };
    }

    if (finalWeight > 100) {
        return {
            isValid: false,
            status: 'invalid-input',
            neededPercent: null,
            neededPoints: null,
            effectiveCurrentGrade: roundTo(safeCurrent, 2),
            replacementApplied: false,
            message: 'Final exam weight must be between 0.1% and 100%.',
            targetTable: DEFAULT_FINAL_TARGETS.map((t) => ({
                label: t.label,
                targetPercent: t.targetPercent,
                neededScore: null,
                status: 'invalid-input',
            })),
        };
    }

    const makeInvalidResult = (message: string, effectiveGrade = roundTo(safeCurrent, 2)): FinalGradeResult => ({
        isValid: false,
        status: 'invalid-input',
        neededPercent: null,
        neededPoints: null,
        effectiveCurrentGrade: effectiveGrade,
        replacementApplied: false,
        message,
        targetTable: DEFAULT_FINAL_TARGETS.map((t) => ({
            label: t.label,
            targetPercent: t.targetPercent,
            neededScore: null,
            status: 'invalid-input',
        })),
    });

    if (!Number.isFinite(current) || !Number.isFinite(target)) {
        return makeInvalidResult('Enter valid numeric percentages for your current and target grades.');
    }

    const wf = finalWeight / 100;
    const preWeight = 1 - wf;

    let effectiveCurrent = current;
    let preWeightScale = 1;
    if (input.useDropLowest) {
        const dropScore = input.droppedScore === undefined ? 0 : Number(input.droppedScore);
        const dropWeightPct = input.droppedWeight === undefined ? 0 : Number(input.droppedWeight);
        if (
            !Number.isFinite(dropScore) ||
            dropScore < 0 ||
            dropScore > 100 ||
            !Number.isFinite(dropWeightPct) ||
            dropWeightPct < 0 ||
            dropWeightPct > 100
        ) {
            return makeInvalidResult('Enter a valid dropped score (0–100%) and non-negative weight percentage (0–100%).');
        }
        const wd = dropWeightPct / 100;
        if (wd > 0) {
            if (preWeight - wd <= 0.001) {
                return makeInvalidResult(
                    `Dropped item weight (${roundTo(dropWeightPct, 2)}%) must be strictly less than your pre-final course weight (${roundTo(100 - finalWeight, 2)}%).`
                );
            }
            const nextEffective = (current * preWeight - dropScore * wd) / (preWeight - wd);
            if (current >= 0 && nextEffective < 0) {
                return makeInvalidResult(
                    'Dropped score and weight exceed the total points in your current grade. Lower the dropped weight or score.'
                );
            }
            effectiveCurrent = nextEffective;
            preWeightScale = preWeight / (preWeight - wd);
        }
    }

    if (input.useTestReplacement) {
        const lowestScore = input.lowestTestScore === undefined ? NaN : Number(input.lowestTestScore);
        const lowestWeightPct = input.lowestTestWeight === undefined ? NaN : Number(input.lowestTestWeight);
        if (!Number.isFinite(lowestScore) || lowestScore < 0 || lowestScore > 100) {
            return makeInvalidResult(
                'Enter a valid lowest test score between 0% and 100%.',
                roundTo(effectiveCurrent, 2)
            );
        }
        if (!Number.isFinite(lowestWeightPct) || lowestWeightPct <= 0 || lowestWeightPct > 100) {
            return makeInvalidResult(
                'Replaced test weight must be greater than 0% and at most 100%.',
                roundTo(effectiveCurrent, 2)
            );
        }
        const rawWm = lowestWeightPct / 100;
        const effectiveWm = rawWm * preWeightScale;
        if (finalWeight + lowestWeightPct > 100.001 || wf + effectiveWm > 1.0001) {
            return makeInvalidResult(
                input.useDropLowest
                    ? `Combined final weight (${roundTo(finalWeight, 2)}%), dropped weight, and replaced test weight (${roundTo(lowestWeightPct, 2)}%) exceed 100% of the course.`
                    : `Final exam weight (${roundTo(finalWeight, 2)}%) plus replaced test weight (${roundTo(lowestWeightPct, 2)}%) cannot exceed 100%.`,
                roundTo(effectiveCurrent, 2)
            );
        }
    }

    const computeNeededForTarget = (targetPct: number): { needed: number; replaced: boolean } => {
        const standardNeeded = (targetPct - extraCredit - effectiveCurrent * preWeight) / wf;
        if (input.useTestReplacement) {
            const lowestScore = Number(input.lowestTestScore ?? 0);
            const lowestWeightPct = Number(input.lowestTestWeight ?? 0);
            const rawWm = Number.isFinite(lowestWeightPct) ? lowestWeightPct / 100 : 0;
            const effectiveWm = rawWm * preWeightScale;
            if (
                Number.isFinite(lowestScore) &&
                rawWm > 0 &&
                wf + effectiveWm <= 1.0001 &&
                standardNeeded > lowestScore
            ) {
                const replacedNeeded =
                    (targetPct - extraCredit - effectiveCurrent * preWeight + lowestScore * effectiveWm) /
                    (wf + effectiveWm);
                return { needed: roundTo(replacedNeeded, 2), replaced: true };
            }
        }
        return { needed: roundTo(standardNeeded, 2), replaced: false };
    };

    const primary = computeNeededForTarget(target);
    const primaryStatus = classifyNeededPercent(primary.needed);
    const targetTable: FinalGradeTargetRow[] = DEFAULT_FINAL_TARGETS.map((row) => {
        const res = computeNeededForTarget(row.targetPercent);
        return {
            label: row.label,
            targetPercent: row.targetPercent,
            neededScore: res.needed,
            status: classifyNeededPercent(res.needed),
        };
    });

    const replacementSuffix = primary.replaced ? ' (with lowest test replacement applied)' : '';
    const message =
        primaryStatus === 'already-achieved'
            ? `Your current average already secures ${target}%${replacementSuffix}.`
            : primaryStatus === 'exceeds-100'
              ? `You need ${primary.needed}% on the final${replacementSuffix}, which is above 100% without extra credit.`
              : `You need ${primary.needed}% on your final exam to finish with ${target}%${replacementSuffix}.`;

    return {
        isValid: true,
        status: primaryStatus,
        neededPercent: primary.needed,
        neededPoints: null,
        effectiveCurrentGrade: roundTo(effectiveCurrent, 2),
        replacementApplied: primary.replaced,
        message,
        targetTable,
    };
}

export const SAMPLE_FINAL_GRADE_INPUT: FinalGradeInput = {
    mode: 'percentage',
    currentGrade: 87.5,
    targetGrade: 90,
    finalWeight: 25,
    extraCredit: 0,
    useTestReplacement: false,
    lowestTestScore: 72,
    lowestTestWeight: 15,
    useDropLowest: false,
    droppedScore: 65,
    droppedWeight: 5,
    pointsEarned: 685,
    pointsPossibleSoFar: 780,
    finalPointsPossible: 220,
    extraCreditPoints: 0,
};

// ── Weighted Grade Calculator ─────────────────────────────────────────────────

export interface WeightedAssignmentItem {
    id: string;
    name: string;
    score: number | null;
    maxPoints: number;
    isWhatIf?: boolean;
    included?: boolean;
}

export interface WeightedGroupInput {
    id: string;
    name: string;
    weight: number;
    dropLowest?: number;
    items: WeightedAssignmentItem[];
}

export interface WeightedGroupBreakdown {
    id: string;
    name: string;
    weight: number;
    dropLowestApplied: number;
    activeItemCount: number;
    droppedItemIds: string[];
    earnedPoints: number;
    possiblePoints: number;
    groupPercent: number | null;
    weightedContribution: number;
}

export interface WeightedGradeResult {
    normalizedGrade: number | null;
    unweightedTotalOutOf100: number;
    baselineNormalizedGrade: number | null;
    baselineUnweightedTotal: number | null;
    baselineDisplayScore: number | null;
    whatIfDelta: number | null;
    totalConfiguredWeight: number;
    gradedWeight: number;
    letterGrade: string;
    weightStatus: 'exact-100' | 'under-100' | 'over-100' | 'zero';
    groups: WeightedGroupBreakdown[];
}

function evaluateGroups(
    groups: WeightedGroupInput[],
    includeWhatIf: boolean
): {
    breakdowns: WeightedGroupBreakdown[];
    normalizedGrade: number | null;
    unweightedTotal: number;
    totalConfiguredWeight: number;
    gradedWeight: number;
} {
    let totalConfiguredWeight = 0;
    let gradedWeight = 0;
    let weightedSum = 0;

    const breakdowns: WeightedGroupBreakdown[] = groups.map((group) => {
        const weight = Number.isFinite(group.weight) && group.weight > 0 ? group.weight : 0;
        totalConfiguredWeight += weight;

        const activeItems = group.items.filter((item) => {
            if (item.included === false) return false;
            if (!includeWhatIf && item.isWhatIf) return false;
            return (
                item.score !== null &&
                Number.isFinite(item.score) &&
                Number.isFinite(item.maxPoints) &&
                item.maxPoints > 0
            );
        });

        const rawDrop = Number(group.dropLowest ?? 0);
        const requestedDrops = Number.isFinite(rawDrop) ? Math.max(0, Math.floor(rawDrop)) : 0;
        const dropCount = activeItems.length > 1 ? Math.min(requestedDrops, activeItems.length - 1) : 0;

        const sortedAsc = [...activeItems].sort(
            (a, b) => (a.score as number) / a.maxPoints - (b.score as number) / b.maxPoints
        );
        const droppedIds = sortedAsc.slice(0, dropCount).map((item) => item.id);
        const droppedSet = new Set(droppedIds);

        let earned = 0;
        let possible = 0;
        for (const item of activeItems) {
            if (droppedSet.has(item.id)) continue;
            earned += item.score as number;
            possible += item.maxPoints;
        }

        const groupPercent = possible > 0 ? roundTo((earned / possible) * 100, 2) : null;
        const contribution = groupPercent !== null ? roundTo(groupPercent * (weight / 100), 2) : 0;

        if (groupPercent !== null && weight > 0) {
            gradedWeight += weight;
            weightedSum += groupPercent * weight;
        }

        return {
            id: group.id,
            name: group.name,
            weight: roundTo(weight, 2),
            dropLowestApplied: dropCount,
            activeItemCount: activeItems.length,
            droppedItemIds: droppedIds,
            earnedPoints: roundTo(earned, 2),
            possiblePoints: roundTo(possible, 2),
            groupPercent,
            weightedContribution: contribution,
        };
    });

    const normalizedGrade = gradedWeight > 0 ? roundTo(weightedSum / gradedWeight, 2) : null;
    const unweightedTotal = roundTo(weightedSum / 100, 2);

    return {
        breakdowns,
        normalizedGrade,
        unweightedTotal,
        totalConfiguredWeight: roundTo(totalConfiguredWeight, 2),
        gradedWeight: roundTo(gradedWeight, 2),
    };
}

function evaluateDisplayScore(
    evalRes: ReturnType<typeof evaluateGroups>,
    normalize: boolean
): number | null {
    if (normalize) return evalRes.normalizedGrade;
    return evalRes.gradedWeight > 0 ? evalRes.unweightedTotal : null;
}

export function calculateWeightedGrade(
    groups: WeightedGroupInput[],
    options?: { normalizeWeights?: boolean; scale?: GpaScaleMode }
): WeightedGradeResult {
    const scale = options?.scale ?? 'plus-minus';
    const normalize = options?.normalizeWeights ?? true;

    const current = evaluateGroups(groups, true);
    const baseline = evaluateGroups(groups, false);

    const activeScore = evaluateDisplayScore(current, normalize);
    const baselineScore = evaluateDisplayScore(baseline, normalize);
    const baselineUnweightedTotal = baseline.gradedWeight > 0 ? baseline.unweightedTotal : null;

    const whatIfDelta =
        activeScore !== null && baselineScore !== null ? roundTo(activeScore - baselineScore, 2) : null;

    let weightStatus: WeightedGradeResult['weightStatus'] = 'exact-100';
    if (current.totalConfiguredWeight <= 0) weightStatus = 'zero';
    else if (Math.abs(current.totalConfiguredWeight - 100) <= 0.05) weightStatus = 'exact-100';
    else if (current.totalConfiguredWeight < 100) weightStatus = 'under-100';
    else weightStatus = 'over-100';

    return {
        normalizedGrade: current.normalizedGrade,
        unweightedTotalOutOf100: current.unweightedTotal,
        baselineNormalizedGrade: baseline.normalizedGrade,
        baselineUnweightedTotal,
        baselineDisplayScore: baselineScore,
        whatIfDelta,
        totalConfiguredWeight: current.totalConfiguredWeight,
        gradedWeight: current.gradedWeight,
        letterGrade: activeScore !== null ? percentageToLetter(activeScore, scale) : 'N/A',
        weightStatus,
        groups: current.breakdowns,
    };
}

export const SAMPLE_WEIGHTED_GROUPS: WeightedGroupInput[] = [
    {
        id: 'g-hw',
        name: 'Homework & Quizzes',
        weight: 20,
        dropLowest: 1,
        items: [
            { id: 'hw1', name: 'HW 1 — Limits', score: 19, maxPoints: 20 },
            { id: 'hw2', name: 'HW 2 — Derivatives', score: 11, maxPoints: 20 },
            { id: 'hw3', name: 'HW 3 — Chain Rule', score: 20, maxPoints: 20 },
            { id: 'hw4', name: 'HW 4 — Optimization', score: 18, maxPoints: 20 },
        ],
    },
    {
        id: 'g-lab',
        name: 'Recitation Labs',
        weight: 15,
        dropLowest: 0,
        items: [
            { id: 'lab1', name: 'Lab 1 — Graphing', score: 47, maxPoints: 50 },
            { id: 'lab2', name: 'Lab 2 — Related Rates', score: 45, maxPoints: 50 },
        ],
    },
    {
        id: 'g-mid',
        name: 'Midterm Exams',
        weight: 35,
        dropLowest: 0,
        items: [
            { id: 'mid1', name: 'Midterm 1', score: 82, maxPoints: 100 },
            { id: 'mid2', name: 'Midterm 2', score: 88, maxPoints: 100 },
        ],
    },
    {
        id: 'g-final',
        name: 'Final Exam (What-If)',
        weight: 30,
        dropLowest: 0,
        items: [{ id: 'fin1', name: 'Cumulative Final (What-If)', score: 92, maxPoints: 100, isWhatIf: true }],
    },
];

// ── International GPA Scale Converter ─────────────────────────────────────────

export type GpaSourceScale = 'cgpa-10' | 'percent-100' | 'gpa-433';
export type Cgpa10Method = 'linear' | 'wes-tiered';

export interface GpaScaleConvertInput {
    scale: GpaSourceScale;
    value: number;
    cgpaMethod?: Cgpa10Method;
}

export interface GpaScaleConvertResult {
    isValid: boolean;
    scale: GpaSourceScale;
    inputValue: number;
    maxAllowed: number;
    gpa4: number | null;
    alternateGpa4: number | null;
    alternateLabel: string | null;
    equivalentPercent: number | null;
    letterGrade: string;
    formulaDescription: string;
    errorMessage: string | null;
}

const WES_BREAKPOINTS: [number, number][] = [
    [0, 0.0],
    [4.0, 2.0],
    [5.0, 2.3],
    [5.5, 2.7],
    [6.0, 3.0],
    [6.5, 3.2],
    [7.0, 3.4],
    [7.5, 3.6],
    [8.0, 3.8],
    [8.5, 4.0],
    [10.0, 4.0],
];

function interpolateWes10Pt(cgpa: number): number {
    if (cgpa >= 8.5) return 4.0;
    if (cgpa <= 0) return 0.0;
    for (let i = 1; i < WES_BREAKPOINTS.length; i += 1) {
        const [x1, y1] = WES_BREAKPOINTS[i];
        const [x0, y0] = WES_BREAKPOINTS[i - 1];
        if (cgpa <= x1) {
            const t = (cgpa - x0) / (x1 - x0);
            return roundTo(y0 + t * (y1 - y0), 2);
        }
    }
    return 4.0;
}

export function gpa4ToLetter(gpa4: number): GpaLetterGrade {
    const safe = Number.isFinite(gpa4) ? gpa4 : 0;
    if (safe >= 3.85) return 'A';
    if (safe >= 3.5) return 'A-';
    if (safe >= 3.15) return 'B+';
    if (safe >= 2.85) return 'B';
    if (safe >= 2.5) return 'B-';
    if (safe >= 2.15) return 'C+';
    if (safe >= 1.85) return 'C';
    if (safe >= 1.5) return 'C-';
    if (safe >= 1.15) return 'D+';
    if (safe >= 0.85) return 'D';
    if (safe >= 0.5) return 'D-';
    return 'F';
}

const GPA4_TO_PERCENT_BREAKPOINTS: [number, number][] = [
    [0.0, 0],
    [0.7, 60],
    [1.0, 65],
    [1.3, 68],
    [1.7, 71],
    [2.0, 75],
    [2.3, 78],
    [2.7, 81],
    [3.0, 85],
    [3.3, 88],
    [3.7, 91],
    [4.0, 96],
];

export function gpa4ToPercent(gpa4: number): number {
    const safe = clamp(Number.isFinite(gpa4) ? gpa4 : 0, 0, 4.0);
    if (safe <= 0) return 0;
    if (safe >= 4.0) return 96;
    for (let i = 1; i < GPA4_TO_PERCENT_BREAKPOINTS.length; i += 1) {
        const [x1, y1] = GPA4_TO_PERCENT_BREAKPOINTS[i];
        const [x0, y0] = GPA4_TO_PERCENT_BREAKPOINTS[i - 1];
        if (safe <= x1) {
            const t = (safe - x0) / (x1 - x0);
            return roundTo(y0 + t * (y1 - y0), 1);
        }
    }
    return 96;
}

export function convertGpaScale(input: GpaScaleConvertInput): GpaScaleConvertResult {
    const val = Number(input.value);
    const maxAllowed = input.scale === 'cgpa-10' ? 10 : input.scale === 'percent-100' ? 100 : 4.33;

    if (!Number.isFinite(val) || val < 0 || val > maxAllowed) {
        const scaleLabel =
            input.scale === 'cgpa-10'
                ? '10-point CGPA (0–10)'
                : input.scale === 'percent-100'
                  ? '100-point percentage (0–100)'
                  : '4.33 GPA scale (0–4.33)';
        return {
            isValid: false,
            scale: input.scale,
            inputValue: Number.isFinite(val) ? val : 0,
            maxAllowed,
            gpa4: null,
            alternateGpa4: null,
            alternateLabel: null,
            equivalentPercent: null,
            letterGrade: 'N/A',
            formulaDescription: `Valid inputs for ${scaleLabel} are between 0 and ${maxAllowed}.`,
            errorMessage: `Enter a value between 0 and ${maxAllowed} for the ${scaleLabel}.`,
        };
    }

    if (input.scale === 'cgpa-10') {
        const method = input.cgpaMethod ?? 'linear';
        const rawLinear4 = (val / 10) * 4.0;
        const linear4 = roundTo(rawLinear4, 2);
        const wes4 = interpolateWes10Pt(val);
        const gpa4 = method === 'wes-tiered' ? wes4 : linear4;
        const rawGpa4ForClassification = method === 'wes-tiered' ? wes4 : rawLinear4;
        const alternateGpa4 = method === 'wes-tiered' ? linear4 : wes4;
        const alternateLabel = method === 'wes-tiered' ? 'Linear (CGPA/10 × 4.0)' : 'WES-style tiered';
        const equivPct = gpa4ToPercent(rawGpa4ForClassification);

        return {
            isValid: true,
            scale: input.scale,
            inputValue: roundTo(val, 2),
            maxAllowed,
            gpa4,
            alternateGpa4,
            alternateLabel,
            equivalentPercent: equivPct,
            letterGrade: gpa4ToLetter(rawGpa4ForClassification),
            formulaDescription:
                method === 'wes-tiered'
                    ? 'WES-style tiered interpolation where 8.5–10.0 maps to 4.00, 7.0 maps to 3.40, and 6.0 maps to 3.00.'
                    : 'Direct proportional scaling: (CGPA ÷ 10) × 4.0.',
            errorMessage: null,
        };
    }

    if (input.scale === 'percent-100') {
        const letter = percentageToLetter(val, 'plus-minus');
        const stepped4 = PLUS_MINUS_POINTS[letter];
        const proportional4 = roundTo((val / 100) * 4.0, 2);

        return {
            isValid: true,
            scale: input.scale,
            inputValue: roundTo(val, 2),
            maxAllowed,
            gpa4: stepped4,
            alternateGpa4: proportional4,
            alternateLabel: 'Proportional (%/25)',
            equivalentPercent: roundTo(val, 1),
            letterGrade: letter,
            formulaDescription: 'Standard US letter-grade threshold mapping (93%+=4.0, 90%+=3.7, 87%+=3.3, 83%+=3.0).',
            errorMessage: null,
        };
    }

    // 4.33 scale
    const capped4 = roundTo(Math.min(4.0, val), 2);
    const proportional4 = roundTo((val / 4.33) * 4.0, 2);
    const equivPct =
        val > 4.0 ? roundTo(96 + ((val - 4.0) / 0.33) * 4, 1) : gpa4ToPercent(capped4);

    return {
        isValid: true,
        scale: input.scale,
        inputValue: roundTo(val, 2),
        maxAllowed,
        gpa4: capped4,
        alternateGpa4: proportional4,
        alternateLabel: 'Proportional (GPA/4.33 × 4.0)',
        equivalentPercent: equivPct,
        letterGrade: val >= 4.05 ? 'A+' : gpa4ToLetter(capped4),
        formulaDescription: 'US 4.0 conversion capping A+ (4.33) at 4.00, alongside proportional 4.33-to-4.0 scaling.',
        errorMessage: null,
    };
}

export const GPA_SCALE_REFERENCE_TABLE: {
    letter: string;
    us4: string;
    scale433: string;
    percent100: string;
    cgpa10Linear: string;
    cgpa10Wes: string;
}[] = [
    { letter: 'A+ / A', us4: '4.00', scale433: '4.00–4.33', percent100: '93–100%', cgpa10Linear: '9.63–10.0', cgpa10Wes: '8.12–10.0' },
    { letter: 'A-', us4: '3.70', scale433: '3.70', percent100: '90–92.9%', cgpa10Linear: '8.75–9.62', cgpa10Wes: '7.24–8.11' },
    { letter: 'B+', us4: '3.30', scale433: '3.30', percent100: '87–89.9%', cgpa10Linear: '7.88–8.74', cgpa10Wes: '6.37–7.23' },
    { letter: 'B', us4: '3.00', scale433: '3.00', percent100: '83–86.9%', cgpa10Linear: '7.13–7.87', cgpa10Wes: '5.75–6.36' },
    { letter: 'B-', us4: '2.70', scale433: '2.70', percent100: '80–82.9%', cgpa10Linear: '6.25–7.12', cgpa10Wes: '5.25–5.74' },
    { letter: 'C+', us4: '2.30', scale433: '2.30', percent100: '77–79.9%', cgpa10Linear: '5.38–6.24', cgpa10Wes: '4.49–5.24' },
    { letter: 'C', us4: '2.00', scale433: '2.00', percent100: '73–76.9%', cgpa10Linear: '4.63–5.37', cgpa10Wes: '3.69–4.48' },
    { letter: 'C- / D / F', us4: '0.00–1.70', scale433: '0.00–1.70', percent100: '<73%', cgpa10Linear: '<4.63', cgpa10Wes: '<3.69' },
];

// ── Teacher Grader / EZ-Grader ────────────────────────────────────────────────

export interface GradingThreshold {
    letter: string;
    minPercent: number;
}

export interface TeacherGraderInput {
    totalQuestions: number;
    wrongCount: number;
    allowHalfPoints?: boolean;
    thresholds?: GradingThreshold[];
}

export interface EzGraderRow {
    wrong: number;
    correct: number;
    percent: number;
    letterGrade: string;
    isSelected: boolean;
}

export interface TeacherGraderResult {
    isValid: boolean;
    totalQuestions: number;
    wrongCount: number;
    correctCount: number | null;
    scorePercent: number | null;
    letterGrade: string | null;
    errorMessage: string | null;
    chartRows: EzGraderRow[];
}

export const DEFAULT_TEACHER_THRESHOLDS: GradingThreshold[] = [
    { letter: 'A', minPercent: 90 },
    { letter: 'B', minPercent: 80 },
    { letter: 'C', minPercent: 70 },
    { letter: 'D', minPercent: 60 },
    { letter: 'F', minPercent: 0 },
];

export function scoreToCustomLetter(percent: number, thresholds: GradingThreshold[]): string {
    const ordered = [...thresholds].sort((a, b) => b.minPercent - a.minPercent);
    for (const row of ordered) {
        if (percent + 1e-9 >= row.minPercent) return row.letter;
    }
    return ordered[ordered.length - 1]?.letter ?? 'F';
}

export function generateEzGraderChart(
    totalQuestions: number,
    selectedWrong: number,
    options?: { allowHalfPoints?: boolean; thresholds?: GradingThreshold[]; maxRows?: number }
): EzGraderRow[] {
    if (!Number.isFinite(totalQuestions) || Math.floor(totalQuestions) < 1) return [];
    const total = Math.floor(totalQuestions);
    const step = options?.allowHalfPoints ? 0.5 : 1;
    const thresholds = options?.thresholds ?? DEFAULT_TEACHER_THRESHOLDS;
    const maxRows = options?.maxRows ?? 250;

    const rows: EzGraderRow[] = [];
    for (let wrong = 0; wrong <= total + 1e-9 && rows.length < maxRows; wrong += step) {
        const w = roundTo(wrong, 1);
        const correct = roundTo(Math.max(0, total - w), 1);
        const pct = roundTo((correct / total) * 100, 1);
        rows.push({
            wrong: w,
            correct,
            percent: pct,
            letterGrade: scoreToCustomLetter(pct, thresholds),
            isSelected: Math.abs(w - selectedWrong) < 0.01,
        });
    }
    return rows;
}

export function calculateTeacherGrader(input: TeacherGraderInput): TeacherGraderResult {
    const rawTotal = Number(input.totalQuestions);
    const rawWrong = Number(input.wrongCount);
    const thresholds = input.thresholds && input.thresholds.length > 0 ? input.thresholds : DEFAULT_TEACHER_THRESHOLDS;

    if (!Number.isFinite(rawTotal) || Math.floor(rawTotal) < 1) {
        return {
            isValid: false,
            totalQuestions: 0,
            wrongCount: Number.isFinite(rawWrong) ? Math.max(0, rawWrong) : 0,
            correctCount: null,
            scorePercent: null,
            letterGrade: null,
            errorMessage: 'Total questions must be at least 1.',
            chartRows: [],
        };
    }

    const total = Math.min(1000, Math.floor(rawTotal));
    const step = input.allowHalfPoints ? 0.5 : 1;
    const safeWrongRaw = Number.isFinite(rawWrong) ? rawWrong : 0;
    const snappedWrong = Math.round(safeWrongRaw / step) * step;
    const wrong = roundTo(clamp(snappedWrong, 0, total), 1);
    const correct = roundTo(Math.max(0, total - wrong), 1);
    const pct = roundTo((correct / total) * 100, 1);

    return {
        isValid: true,
        totalQuestions: total,
        wrongCount: wrong,
        correctCount: correct,
        scorePercent: pct,
        letterGrade: scoreToCustomLetter(pct, thresholds),
        errorMessage: null,
        chartRows: generateEzGraderChart(total, wrong, {
            allowHalfPoints: input.allowHalfPoints,
            thresholds,
        }),
    };
}
