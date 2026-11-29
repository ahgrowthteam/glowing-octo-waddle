/**
 * Defensive normalizers for all 8 Milestone M4 AI study tools.
 * Handles both strict OpenRouter schemas (src/lib/tools/openrouter.ts)
 * and simplified E2E/fallback shapes, preventing undefined/NaN/[object Object] leaks.
 */

export interface NormalizedWordProblemStep {
    title: string;
    equation: string;
    explanation: string;
}

export interface NormalizedWordProblem {
    problemType: string;
    givenValues: string[];
    unknowns: string[];
    steps: NormalizedWordProblemStep[];
    finalAnswer: string;
    verificationCheck: string;
}

export interface NormalizedAiAnswer {
    directAnswer: string;
    keyTakeaway: string;
    reasoningSteps: string[];
    commonPitfall: string;
    confidenceNote: string;
}

export interface NormalizedStudyGuideConcept {
    term: string;
    explanation: string;
    example: string;
}

export interface NormalizedStudyGuide {
    title: string;
    overview: string;
    keyConcepts: NormalizedStudyGuideConcept[];
    formulasOrRules: string[];
    reviewChecklist: string[];
    practicePrompts: string[];
}

export interface NormalizedQuizQuestion {
    id: number;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
}

export interface NormalizedQuiz {
    title: string;
    questions: NormalizedQuizQuestion[];
}

export type StudyFocusType = 'learn' | 'practice' | 'review';

export interface NormalizedStudySession {
    dayNumber: number;
    dateIso: string;
    topic: string;
    durationMinutes: number;
    focusType: StudyFocusType;
    tasks: string[];
}

export interface NormalizedStudySchedule {
    examTitle: string;
    totalDays: number;
    strategySummary: string;
    sessions: NormalizedStudySession[];
}

export interface NormalizedFlashcard {
    id: number;
    type: 'qa' | 'cloze';
    front: string;
    back: string;
    tag: string;
}

export interface NormalizedFlashcardDeck {
    deckTitle: string;
    cards: NormalizedFlashcard[];
}

export interface NormalizedCornellSection {
    heading: string;
    bullets: string[];
}

export interface NormalizedCornellNotes {
    title: string;
    cueQuestions: string[];
    mainNotes: NormalizedCornellSection[];
    summary: string;
}

export interface NormalizedCheatSheetItem {
    label: string;
    formulaOrRule: string;
    note: string;
}

export interface NormalizedCheatSheetSection {
    heading: string;
    items: NormalizedCheatSheetItem[];
}

export interface NormalizedCheatSheet {
    title: string;
    sections: NormalizedCheatSheetSection[];
    commonTraps: string[];
}

function asObj(val: unknown): Record<string, unknown> {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
        return val as Record<string, unknown>;
    }
    return {};
}

function asStr(val: unknown, fallback = ''): string {
    if (typeof val === 'string') return val.trim();
    if (typeof val === 'number' && Number.isFinite(val)) return String(val);
    if (typeof val === 'boolean') return String(val);
    return fallback;
}

function asNum(val: unknown, fallback: number): number {
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim()) {
        const n = Number(val);
        if (Number.isFinite(n)) return n;
    }
    return fallback;
}

function asStrArray(val: unknown): string[] {
    if (!Array.isArray(val)) {
        if (typeof val === 'string' && val.trim()) {
            return val
                .split(/\r?\n/)
                .map((s) => s.trim())
                .filter(Boolean);
        }
        return [];
    }
    return val
        .map((item) => {
            if (typeof item === 'string') return item.trim();
            if (typeof item === 'number' && Number.isFinite(item)) return String(item);
            if (item && typeof item === 'object' && !Array.isArray(item)) {
                const o = item as Record<string, unknown>;
                const parts = [asStr(o.title ?? o.label ?? o.heading), asStr(o.text ?? o.detail ?? o.explanation)]
                    .filter(Boolean);
                return parts.join(': ');
            }
            return '';
        })
        .filter(Boolean);
}

export function parseCalendarDate(iso: string): { year: number; month: number; day: number } | null {
    const trimmed = iso.trim();
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const probe = new Date(Date.UTC(year, month - 1, day));
    if (
        probe.getUTCFullYear() !== year ||
        probe.getUTCMonth() + 1 !== month ||
        probe.getUTCDate() !== day
    ) {
        return null;
    }
    return { year, month, day };
}

export function getTodayIsoLocal(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function addDaysToIsoDate(iso: string, daysToAdd: number): string {
    const parsed = parseCalendarDate(iso);
    const safeDays = Number.isFinite(daysToAdd) ? Math.trunc(daysToAdd) : 0;
    const baseMs = parsed
        ? Date.UTC(parsed.year, parsed.month - 1, parsed.day)
        : Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
    const next = new Date(baseMs + safeDays * 86_400_000);
    const y = next.getUTCFullYear();
    const m = String(next.getUTCMonth() + 1).padStart(2, '0');
    const d = String(next.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function validateFutureCalendarDate(iso: string): { valid: boolean; message?: string } {
    const trimmed = iso.trim();
    if (!trimmed) {
        return { valid: false, message: 'Select an exam date in YYYY-MM-DD format.' };
    }
    const parsed = parseCalendarDate(trimmed);
    if (!parsed) {
        return { valid: false, message: 'Enter a valid calendar date (for example, 2026-05-15).' };
    }
    const todayIso = getTodayIsoLocal();
    if (trimmed < todayIso) {
        return { valid: false, message: `Exam date must be today (${todayIso}) or later.` };
    }
    return { valid: true };
}

export function normalizeWordProblemResult(raw: unknown): NormalizedWordProblem {
    const d = asObj(raw);
    const rawSteps = Array.isArray(d.steps) ? d.steps : [];
    const steps: NormalizedWordProblemStep[] = rawSteps
        .map((s, idx) => {
            if (typeof s === 'string') {
                return { title: `Step ${idx + 1}`, equation: '', explanation: s.trim() };
            }
            const o = asObj(s);
            return {
                title: asStr(o.title, `Step ${idx + 1}`),
                equation: asStr(o.equation),
                explanation: asStr(o.explanation ?? o.detail ?? o.text),
            };
        })
        .filter((s) => s.title || s.equation || s.explanation);

    return {
        problemType: asStr(d.problemType ?? d.type, 'Word Problem'),
        givenValues: asStrArray(d.givenValues),
        unknowns: asStrArray(d.unknowns),
        steps,
        finalAnswer: asStr(d.finalAnswer ?? d.answer, 'See worked steps above.'),
        verificationCheck: asStr(d.verificationCheck ?? d.explanation),
    };
}

export function normalizeAiAnswerResult(raw: unknown): NormalizedAiAnswer {
    const d = asObj(raw);
    let reasoningSteps = asStrArray(d.reasoningSteps);
    if (reasoningSteps.length === 0 && Array.isArray(d.steps)) {
        reasoningSteps = d.steps
            .map((s) => {
                if (typeof s === 'string') return s.trim();
                const o = asObj(s);
                return [asStr(o.title), asStr(o.explanation ?? o.detail)].filter(Boolean).join(': ');
            })
            .filter(Boolean);
    }
    if (reasoningSteps.length === 0) {
        const fallbackExp = asStr(d.explanation);
        if (fallbackExp) reasoningSteps = [fallbackExp];
    }

    return {
        directAnswer: asStr(d.directAnswer ?? d.answer, 'No answer text returned.'),
        keyTakeaway: asStr(d.keyTakeaway ?? d.takeaway ?? d.summary),
        reasoningSteps,
        commonPitfall: asStr(d.commonPitfall ?? d.pitfall),
        confidenceNote: asStr(d.confidenceNote),
    };
}

export function normalizeStudyGuideResult(raw: unknown): NormalizedStudyGuide {
    const d = asObj(raw);
    const rawConcepts = Array.isArray(d.keyConcepts) ? d.keyConcepts : [];
    let keyConcepts: NormalizedStudyGuideConcept[] = rawConcepts
        .map((c) => {
            if (typeof c === 'string') {
                return { term: c.trim(), explanation: '', example: '' };
            }
            const o = asObj(c);
            return {
                term: asStr(o.term ?? o.title ?? o.heading, 'Key Concept'),
                explanation: asStr(o.explanation ?? o.definition ?? o.detail),
                example: asStr(o.example),
            };
        })
        .filter((c) => c.term || c.explanation);

    if (keyConcepts.length === 0 && Array.isArray(d.sections)) {
        keyConcepts = d.sections
            .map((sec) => {
                const o = asObj(sec);
                const bullets = asStrArray(o.bullets);
                return {
                    term: asStr(o.heading ?? o.title, 'Topic Section'),
                    explanation: bullets.join(' • ') || asStr(o.summary ?? o.detail),
                    example: '',
                };
            })
            .filter((c) => c.term || c.explanation);
    }

    return {
        title: asStr(d.title, 'Study Guide'),
        overview: asStr(d.overview ?? d.summary ?? d.explanation),
        keyConcepts,
        formulasOrRules: asStrArray(d.formulasOrRules),
        reviewChecklist: asStrArray(d.reviewChecklist),
        practicePrompts: asStrArray(d.practicePrompts),
    };
}

export function normalizeQuizResult(raw: unknown): NormalizedQuiz {
    const d = asObj(raw);
    const rawQuestions = Array.isArray(d.questions) ? d.questions : [];
    const questions: NormalizedQuizQuestion[] = rawQuestions
        .map((q, idx) => {
            const o = asObj(q);
            const options = asStrArray(o.options);
            const rawIdx = Math.trunc(asNum(o.correctIndex, 0));
            const correctIndex =
                options.length > 0 ? Math.max(0, Math.min(options.length - 1, rawIdx)) : 0;
            return {
                id: Math.max(1, Math.trunc(asNum(o.id, idx + 1))),
                question: asStr(o.question, `Question ${idx + 1}`),
                options,
                correctIndex,
                explanation: asStr(o.explanation),
            };
        })
        .filter((q) => q.question && q.options.length > 0);

    return {
        title: asStr(d.title, 'Practice Quiz'),
        questions,
    };
}

export function normalizeStudyScheduleResult(
    raw: unknown,
    fallbackStartIso?: string
): NormalizedStudySchedule {
    const d = asObj(raw);
    const baseIso =
        fallbackStartIso && parseCalendarDate(fallbackStartIso)
            ? fallbackStartIso
            : getTodayIsoLocal();

    const rawSessions = Array.isArray(d.sessions)
        ? d.sessions
        : Array.isArray(d.schedule)
          ? d.schedule
          : [];

    const sessions: NormalizedStudySession[] = rawSessions.map((item, idx) => {
        const o = asObj(item);
        const candidateDate = asStr(o.dateIso ?? o.date);
        const validDate = parseCalendarDate(candidateDate)
            ? candidateDate
            : addDaysToIsoDate(baseIso, idx);

        const rawMinutes =
            typeof o.durationMinutes === 'number' && Number.isFinite(o.durationMinutes)
                ? o.durationMinutes
                : typeof o.durationHours === 'number' && Number.isFinite(o.durationHours)
                  ? Math.round(o.durationHours * 60)
                  : 60;
        const durationMinutes = Math.max(15, Math.min(720, Math.round(rawMinutes)));

        const rawFocus = asStr(o.focusType).toLowerCase();
        const focusType: StudyFocusType =
            rawFocus === 'practice' || rawFocus === 'review' || rawFocus === 'learn'
                ? rawFocus
                : idx % 3 === 1
                  ? 'practice'
                  : idx % 3 === 2
                    ? 'review'
                    : 'learn';

        const topic = asStr(o.topic ?? o.title ?? o.focus, `Study Session ${idx + 1}`);
        const tasks = asStrArray(o.tasks);

        return {
            dayNumber: Math.max(1, Math.trunc(asNum(o.dayNumber, idx + 1))),
            dateIso: validDate,
            topic,
            durationMinutes,
            focusType,
            tasks: tasks.length > 0 ? tasks : [`Review ${topic} and solve practice problems.`],
        };
    });

    const totalDays = Math.max(
        sessions.length,
        Math.trunc(asNum(d.totalDays, sessions.length))
    );

    return {
        examTitle: asStr(d.examTitle ?? d.title, 'Exam Study Schedule'),
        totalDays,
        strategySummary: asStr(d.strategySummary ?? d.summary),
        sessions,
    };
}

export function normalizeFlashcardResult(raw: unknown): NormalizedFlashcardDeck {
    const d = asObj(raw);
    const rawCards =
        Array.isArray(d.cards) && d.cards.length > 0
            ? d.cards
            : Array.isArray(d.flashcards)
              ? d.flashcards
              : [];

    const cards: NormalizedFlashcard[] = rawCards
        .map((c, idx) => {
            const o = asObj(c);
            const clozeText = asStr(o.cloze);
            const rawFront = asStr(o.front ?? o.question ?? clozeText);
            const rawBack = asStr(o.back ?? o.answer ?? o.explanation);
            const explicitType = asStr(o.type).toLowerCase();
            const isCloze =
                explicitType === 'cloze' ||
                (!o.type && (Boolean(clozeText) || /\{\{c\d+::/.test(rawFront)));

            return {
                id: Math.max(1, Math.trunc(asNum(o.id, idx + 1))),
                type: (isCloze ? 'cloze' : 'qa') as 'qa' | 'cloze',
                front: rawFront || `Card ${idx + 1}`,
                back: rawBack || (isCloze ? 'See highlighted cloze deletion.' : ''),
                tag: asStr(o.tag, 'study'),
            };
        })
        .filter((c) => c.front);

    return {
        deckTitle: asStr(d.deckTitle ?? d.title, 'AI Flashcards'),
        cards,
    };
}

export function normalizeCornellNotesResult(raw: unknown): NormalizedCornellNotes {
    const d = asObj(raw);
    const nested = asObj(d.cornell);

    const cueQuestions =
        asStrArray(d.cueQuestions).length > 0
            ? asStrArray(d.cueQuestions)
            : asStrArray(nested.cues).length > 0
              ? asStrArray(nested.cues)
              : asStrArray(d.cues);

    let mainNotes: NormalizedCornellSection[] = [];
    if (Array.isArray(d.mainNotes)) {
        mainNotes = d.mainNotes
            .map((sec, idx) => {
                if (typeof sec === 'string') {
                    return { heading: `Section ${idx + 1}`, bullets: [sec.trim()] };
                }
                const o = asObj(sec);
                return {
                    heading: asStr(o.heading ?? o.title, `Section ${idx + 1}`),
                    bullets: asStrArray(o.bullets ?? o.notes ?? o.points),
                };
            })
            .filter((s) => s.heading || s.bullets.length > 0);
    } else if (Array.isArray(d.sections)) {
        mainNotes = d.sections
            .map((sec, idx) => {
                const o = asObj(sec);
                return {
                    heading: asStr(o.heading ?? o.title, `Section ${idx + 1}`),
                    bullets: asStrArray(o.bullets ?? o.points),
                };
            })
            .filter((s) => s.heading || s.bullets.length > 0);
    } else if (Array.isArray(nested.notes)) {
        const bullets = asStrArray(nested.notes);
        if (bullets.length > 0) mainNotes = [{ heading: 'Main Notes', bullets }];
    } else if (Array.isArray(d.notes)) {
        const bullets = asStrArray(d.notes);
        if (bullets.length > 0) mainNotes = [{ heading: 'Main Notes', bullets }];
    }

    return {
        title: asStr(d.title, 'Cornell Notes'),
        cueQuestions,
        mainNotes,
        summary: asStr(d.summary ?? nested.summary),
    };
}

export function normalizeCheatSheetResult(raw: unknown): NormalizedCheatSheet {
    const d = asObj(raw);
    const rawSections = Array.isArray(d.sections) ? d.sections : [];

    const sections: NormalizedCheatSheetSection[] = rawSections
        .map((sec, sIdx) => {
            const o = asObj(sec);
            let items: NormalizedCheatSheetItem[] = [];
            if (Array.isArray(o.items)) {
                items = o.items
                    .map((it, iIdx) => {
                        if (typeof it === 'string') {
                            return { label: `Rule ${iIdx + 1}`, formulaOrRule: it.trim(), note: '' };
                        }
                        const io = asObj(it);
                        return {
                            label: asStr(io.label ?? io.name, `Item ${iIdx + 1}`),
                            formulaOrRule: asStr(io.formulaOrRule ?? io.formula ?? io.rule ?? io.text),
                            note: asStr(io.note),
                        };
                    })
                    .filter((it) => it.label || it.formulaOrRule);
            } else {
                const bullets = asStrArray(o.bullets ?? o.points);
                items = bullets.map((b, iIdx) => ({
                    label: `Key Point ${iIdx + 1}`,
                    formulaOrRule: b,
                    note: '',
                }));
            }

            return {
                heading: asStr(o.heading ?? o.title, `Section ${sIdx + 1}`),
                items,
            };
        })
        .filter((s) => s.items.length > 0 || s.heading);

    return {
        title: asStr(d.title, 'Exam Reference Sheet'),
        sections,
        commonTraps: asStrArray(d.commonTraps),
    };
}
