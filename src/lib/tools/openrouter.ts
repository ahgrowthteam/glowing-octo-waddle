import type { AiToolId } from '@/data/tools';

export const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

export const OPENROUTER_MODEL_CHAIN = [
    'deepseek/deepseek-v4-flash',
    'qwen/qwen3.5-flash-02-23',
    'google/gemini-2.5-flash-lite',
] as const;

const SYSTEM_PREAMBLE =
    'You are an ethical academic study assistant for ExamGhost. Provide educational explanations, study aids, and structural feedback only. Follow academic integrity standards, never fabricate experimental lab data, and never invent non-existent citations. Write clear, direct prose without filler clichés. Return strict valid JSON matching the requested schema.';

export interface WordProblemResult {
    problemType: string;
    givenValues: string[];
    unknowns: string[];
    steps: { title: string; equation?: string; explanation: string }[];
    finalAnswer: string;
    verificationCheck: string;
}

export interface AiAnswerResult {
    directAnswer: string;
    keyTakeaway: string;
    reasoningSteps: string[];
    commonPitfall: string;
    confidenceNote: string;
}

export interface StudyGuideResult {
    title: string;
    overview: string;
    keyConcepts: { term: string; explanation: string; example?: string }[];
    formulasOrRules: string[];
    reviewChecklist: string[];
    practicePrompts: string[];
}

export interface QuizGeneratorResult {
    title: string;
    questions: {
        id: number;
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
    }[];
}

export interface StudyScheduleResult {
    examTitle: string;
    totalDays: number;
    strategySummary: string;
    sessions: {
        dayNumber: number;
        dateIso: string;
        topic: string;
        durationMinutes: number;
        focusType: 'learn' | 'practice' | 'review';
        tasks: string[];
    }[];
}

export interface FlashcardResult {
    deckTitle: string;
    cards: {
        id: number;
        type: 'qa' | 'cloze';
        front: string;
        back: string;
        tag: string;
    }[];
}

export interface CornellNotesResult {
    title: string;
    cueQuestions: string[];
    mainNotes: { heading: string; bullets: string[] }[];
    summary: string;
}

export interface CheatSheetResult {
    title: string;
    sections: {
        heading: string;
        items: { label: string; formulaOrRule: string; note?: string }[];
    }[];
    commonTraps: string[];
}

export interface RubricCheckerResult {
    overallSummary: string;
    criteriaChecks: {
        criterion: string;
        status: 'met' | 'partial' | 'missing';
        evidenceFound: string;
        gapAction: string;
    }[];
    topPriorities: string[];
}

export interface FeynmanResult {
    conceptTitle: string;
    simpleExplanation: string;
    analogy: string;
    jargonTranslated: { term: string; plainMeaning: string }[];
    knowledgeGaps: string[];
    scoreOutOf100?: number;
    nextStepPrompt: string;
}

export interface LabReportResult {
    title: string;
    imradScaffold: {
        introduction: string[];
        methodsChecklist: string[];
        resultsSummary: string;
        discussionPoints: string[];
    };
    uncertaintyChecks: string[];
    missingDataWarnings: string[];
}

export interface DiscussionPostResult {
    coreAngle: string;
    thesisOption: string;
    talkingPoints: { point: string; evidencePrompt: string }[];
    citationPrompts: string[];
    peerReplyQuestions: string[];
    rubricCheckReminder: string;
}

export interface ThesisResult {
    variants: {
        label: string;
        thesis: string;
        whyItWorks: string;
        roadmapClauses: string[];
    }[];
}

export interface EssayOutlineResult {
    workingTitle: string;
    thesisPlaceholder: string;
    sections: {
        numeral: string;
        heading: string;
        targetWords: number;
        points: string[];
        evidencePlaceholder: string;
    }[];
}

export interface VennDiagramResult {
    title: string;
    sets: { id: 'A' | 'B' | 'C'; label: string; uniqueItems: string[] }[];
    intersections: { region: string; label: string; items: string[] }[];
    studyTakeaway: string;
}

export interface AiToolResultMap {
    'word-problem-solver': WordProblemResult;
    'ai-answer-generator': AiAnswerResult;
    'ai-study-guide-generator': StudyGuideResult;
    'ai-quiz-generator': QuizGeneratorResult;
    'ai-study-schedule-generator': StudyScheduleResult;
    'ai-flashcard-generator': FlashcardResult;
    'ai-cornell-notes-generator': CornellNotesResult;
    'ai-cheat-sheet-generator': CheatSheetResult;
    'ai-rubric-checker': RubricCheckerResult;
    'ai-feynman-explainer': FeynmanResult;
    'ai-lab-report-helper': LabReportResult;
    'ai-discussion-post-helper': DiscussionPostResult;
    'thesis-statement-generator': ThesisResult;
    'essay-outline-generator': EssayOutlineResult;
    'ai-venn-diagram-generator': VennDiagramResult;
}

interface ToolPromptSpec {
    maxTokens: number;
    schemaInstruction: string;
    requiredKeys: string[];
    buildUserPrompt: (input: Record<string, unknown>) => string;
}

const TOOL_SPECS: Record<AiToolId, ToolPromptSpec> = {
    'word-problem-solver': {
        maxTokens: 2000,
        requiredKeys: ['problemType', 'givenValues', 'unknowns', 'steps', 'finalAnswer', 'verificationCheck'],
        schemaInstruction:
            'Return JSON: { "problemType": string, "givenValues": string[], "unknowns": string[], "steps": [{ "title": string, "equation": string, "explanation": string }], "finalAnswer": string, "verificationCheck": string }.',
        buildUserPrompt: (input) =>
            `Subject: ${input.subject ?? 'general'}\nInclude verification check: ${String(input.showVerification ?? true)}\nWord problem:\n${String(input.problem)}`,
    },
    'ai-answer-generator': {
        maxTokens: 1500,
        requiredKeys: ['directAnswer', 'keyTakeaway', 'reasoningSteps', 'commonPitfall', 'confidenceNote'],
        schemaInstruction:
            'Return JSON: { "directAnswer": string, "keyTakeaway": string, "reasoningSteps": string[], "commonPitfall": string, "confidenceNote": string }.',
        buildUserPrompt: (input) =>
            `Level: ${input.level ?? 'undergrad'}\nMode: ${input.mode ?? 'step-by-step'}\nSubject: ${input.subject ?? 'General'}\nQuestion:\n${String(input.question)}`,
    },
    'ai-study-guide-generator': {
        maxTokens: 2400,
        requiredKeys: ['title', 'overview', 'keyConcepts', 'formulasOrRules', 'reviewChecklist', 'practicePrompts'],
        schemaInstruction:
            'Return JSON: { "title": string, "overview": string, "keyConcepts": [{ "term": string, "explanation": string, "example": string }], "formulasOrRules": string[], "reviewChecklist": string[], "practicePrompts": string[] }.',
        buildUserPrompt: (input) =>
            `Course: ${input.courseName ?? 'Course Review'}\nExam focus: ${input.examFocus ?? 'broad'}\nNotes:\n${String(input.notes)}`,
    },
    'ai-quiz-generator': {
        maxTokens: 2400,
        requiredKeys: ['title', 'questions'],
        schemaInstruction:
            'Return JSON: { "title": string, "questions": [{ "id": number, "question": string, "options": [string, string, string, string], "correctIndex": 0|1|2|3, "explanation": string }] }. Each question must have exactly 4 options.',
        buildUserPrompt: (input) =>
            `Generate ${String(input.questionCount ?? 5)} ${String(input.difficulty ?? 'medium')} multiple-choice practice questions from these notes:\n${String(input.sourceText)}`,
    },
    'ai-study-schedule-generator': {
        maxTokens: 3200,
        requiredKeys: ['examTitle', 'totalDays', 'strategySummary', 'sessions'],
        schemaInstruction:
            'Return JSON: { "examTitle": string, "totalDays": number, "strategySummary": string, "sessions": [{ "dayNumber": number, "dateIso": "YYYY-MM-DD", "topic": string, "durationMinutes": number, "focusType": "learn"|"practice"|"review", "tasks": string[] }] }. Limit to 14-21 realistic sessions leading up to examDate with 2-3 concise actionable tasks per session.',
        buildUserPrompt: (input) => {
            const todayIso = new Date().toISOString().slice(0, 10);
            return `Today: ${todayIso}\nExam Date: ${String(input.examDate)}\nHours per study day: ${String(input.hoursPerDay ?? 2)}\nStudy days per week: ${String(input.studyDaysPerWeek ?? 5)}\nSyllabus / Topics:\n${String(input.syllabus)}`;
        },
    },
    'ai-flashcard-generator': {
        maxTokens: 2800,
        requiredKeys: ['deckTitle', 'cards'],
        schemaInstruction:
            'Return JSON: { "deckTitle": string, "cards": [{ "id": number, "type": "qa"|"cloze", "front": string, "back": string, "tag": string }] }. For "cloze" cards, use Anki {{c1::answer}} syntax in front and concise explanation in back.',
        buildUserPrompt: (input) =>
            `Create ${String(input.cardCount ?? 10)} flashcards with style "${String(input.style ?? 'mixed')}" from this source:\n${String(input.sourceText)}`,
    },
    'ai-cornell-notes-generator': {
        maxTokens: 2200,
        requiredKeys: ['title', 'cueQuestions', 'mainNotes', 'summary'],
        schemaInstruction:
            'Return JSON: { "title": string, "cueQuestions": string[], "mainNotes": [{ "heading": string, "bullets": string[] }], "summary": string }.',
        buildUserPrompt: (input) =>
            `Topic: ${input.topic ?? 'Lecture Notes'}\nSource material:\n${String(input.notes)}`,
    },
    'ai-cheat-sheet-generator': {
        maxTokens: 2400,
        requiredKeys: ['title', 'sections', 'commonTraps'],
        schemaInstruction:
            'Return JSON: { "title": string, "sections": [{ "heading": string, "items": [{ "label": string, "formulaOrRule": string, "note": string }] }], "commonTraps": string[] }.',
        buildUserPrompt: (input) =>
            `Subject: ${input.subject ?? 'Exam Review'}\nDensity: ${input.density ?? 'standard'}\nTopics or notes:\n${String(input.topicsOrNotes)}`,
    },
    'ai-rubric-checker': {
        maxTokens: 2200,
        requiredKeys: ['overallSummary', 'criteriaChecks', 'topPriorities'],
        schemaInstruction:
            'Return JSON: { "overallSummary": string, "criteriaChecks": [{ "criterion": string, "status": "met"|"partial"|"missing", "evidenceFound": string, "gapAction": string }], "topPriorities": string[] }. Evaluate strictly against the provided rubric without rewriting the student essay.',
        buildUserPrompt: (input) =>
            `Rubric:\n${String(input.rubric)}\n\nStudent Draft:\n${String(input.draft)}`,
    },
    'ai-feynman-explainer': {
        maxTokens: 1800,
        requiredKeys: ['conceptTitle', 'simpleExplanation', 'analogy', 'jargonTranslated', 'knowledgeGaps', 'nextStepPrompt'],
        schemaInstruction:
            'Return JSON: { "conceptTitle": string, "simpleExplanation": string, "analogy": string, "jargonTranslated": [{ "term": string, "plainMeaning": string }], "knowledgeGaps": string[], "scoreOutOf100": number (only when mode is teach-back), "nextStepPrompt": string }.',
        buildUserPrompt: (input) => {
            const base = `Mode: ${String(input.mode ?? 'eli5')}\nConcept:\n${String(input.concept)}`;
            if (input.userExplanation) {
                return `${base}\n\nStudent Teach-Back Explanation:\n${String(input.userExplanation)}`;
            }
            return base;
        },
    },
    'ai-lab-report-helper': {
        maxTokens: 2200,
        requiredKeys: ['title', 'imradScaffold', 'uncertaintyChecks', 'missingDataWarnings'],
        schemaInstruction:
            'Return JSON: { "title": string, "imradScaffold": { "introduction": string[], "methodsChecklist": string[], "resultsSummary": string, "discussionPoints": string[] }, "uncertaintyChecks": string[], "missingDataWarnings": string[] }. Organize ONLY user-supplied observations; never invent numbers or fabricated measurements.',
        buildUserPrompt: (input) =>
            `Course subject: ${input.courseSubject ?? 'chemistry'}\nHypothesis: ${input.hypothesis ?? 'Not specified'}\nRecorded observations & data:\n${String(input.observations)}`,
    },
    'ai-discussion-post-helper': {
        maxTokens: 1800,
        requiredKeys: ['coreAngle', 'thesisOption', 'talkingPoints', 'citationPrompts', 'peerReplyQuestions', 'rubricCheckReminder'],
        schemaInstruction:
            'Return JSON: { "coreAngle": string, "thesisOption": string, "talkingPoints": [{ "point": string, "evidencePrompt": string }], "citationPrompts": string[], "peerReplyQuestions": string[], "rubricCheckReminder": string }. Provide structural talking points and prompts for the student to write in their own voice.',
        buildUserPrompt: (input) =>
            `Mode: ${input.mode ?? 'initial-post'}\nCourse topic: ${input.courseTopic ?? 'Course Discussion'}\nPrompt:\n${String(input.prompt)}`,
    },
    'thesis-statement-generator': {
        maxTokens: 1400,
        requiredKeys: ['variants'],
        schemaInstruction:
            'Return JSON: { "variants": [{ "label": string, "thesis": string, "whyItWorks": string, "roadmapClauses": string[] }] }. Provide exactly 3 distinct academic thesis variants.',
        buildUserPrompt: (input) =>
            `Essay type: ${input.essayType ?? 'argumentative'}\nTopic: ${String(input.topic)}\nStance: ${input.stance ?? 'Not specified'}\nSupporting reasons: ${input.reasons ?? 'Not specified'}`,
    },
    'essay-outline-generator': {
        maxTokens: 2200,
        requiredKeys: ['workingTitle', 'thesisPlaceholder', 'sections'],
        schemaInstruction:
            'Return JSON: { "workingTitle": string, "thesisPlaceholder": string, "sections": [{ "numeral": string, "heading": string, "targetWords": number, "points": string[], "evidencePlaceholder": string }] }.',
        buildUserPrompt: (input) =>
            `Style: ${input.style ?? 'argumentative'}\nTarget word count: ${String(input.targetWordCount ?? 1200)}\nPrompt:\n${String(input.prompt)}`,
    },
    'ai-venn-diagram-generator': {
        maxTokens: 2200,
        requiredKeys: ['title', 'sets', 'intersections', 'studyTakeaway'],
        schemaInstruction:
            'Return JSON: { "title": string, "sets": [{ "id": "A"|"B"|"C", "label": string, "uniqueItems": string[] }], "intersections": [{ "region": "AB"|"AC"|"BC"|"ABC", "label": string, "items": string[] }], "studyTakeaway": string }. Match circleCount (2 or 3 sets).',
        buildUserPrompt: (input) => {
            const itemsLine = Array.isArray(input.items)
                ? `Topics: ${(input.items as string[]).join(' vs ')}`
                : '';
            const promptLine = input.prompt ? `Prompt:\n${String(input.prompt)}` : '';
            return `Circle count: ${String(input.circleCount ?? 2)}\n${itemsLine}\n${promptLine}`.trim();
        },
    },
};

export class OpenRouterError extends Error {
    status: number;
    code: string;

    constructor(status: number, code: string, message: string) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

export const OVERALL_TIMEOUT_MS = 55_000;
export const PER_ATTEMPT_TIMEOUT_MS = 20_000;

function extractOutermostJsonObjects(text: string): string[] {
    const candidates: string[] = [];
    let searchFrom = 0;

    while (searchFrom < text.length) {
        const firstBrace = text.indexOf('{', searchFrom);
        if (firstBrace === -1) break;

        let depth = 0;
        let inString = false;
        let escaped = false;
        let matched = false;

        for (let i = firstBrace; i < text.length; i += 1) {
            const ch = text[i];
            if (inString) {
                if (escaped) {
                    escaped = false;
                } else if (ch === '\\') {
                    escaped = true;
                } else if (ch === '"') {
                    inString = false;
                }
                continue;
            }
            if (ch === '"') {
                inString = true;
                continue;
            }
            if (ch === '{') {
                depth += 1;
            } else if (ch === '}') {
                depth -= 1;
                if (depth === 0) {
                    const slice = text.slice(firstBrace, i + 1);
                    try {
                        JSON.parse(slice);
                        candidates.push(slice);
                        searchFrom = i + 1;
                        matched = true;
                    } catch {
                        // Invalid JSON span (e.g. mismatched prose brace/quote); retry from firstBrace + 1
                    }
                    break;
                }
            }
        }

        if (!matched) {
            searchFrom = firstBrace + 1;
        }
    }

    return candidates;
}

export function stripJsonFences(raw: string): string {
    const trimmed = raw.trim();
    const anchoredMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (anchoredMatch) return anchoredMatch[1].trim();
    const embeddedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (embeddedMatch) {
        const inner = embeddedMatch[1].trim();
        try {
            JSON.parse(inner);
            return inner;
        } catch {
            // Inner ``` inside JSON string value may truncate lazy match; try greedy fence / brace extraction
        }
    }
    const greedyMatch = trimmed.match(/```(?:json)?\s*([\s\S]*)\s*```/i);
    if (greedyMatch) {
        const inner = greedyMatch[1].trim();
        try {
            JSON.parse(inner);
            return inner;
        } catch {
            // Fall through to balanced-object extraction
        }
    }
    const objects = extractOutermostJsonObjects(trimmed);
    return objects[0] ?? trimmed;
}

function collectParsedJsonCandidates(raw: string): unknown[] {
    const trimmed = raw.trim();
    if (!trimmed) return [];

    const candidates: unknown[] = [];
    const seenRaw = new Set<string>();
    const pushCandidate = (rawJson: string, parsed: unknown) => {
        if (seenRaw.has(rawJson)) return;
        seenRaw.add(rawJson);
        candidates.push(parsed);
    };

    try {
        pushCandidate(trimmed, JSON.parse(trimmed));
    } catch {
        // Fall through to prose-wrapped fence / balanced-object extraction
    }

    const fenceRegex = /```(?:json)?\s*([\s\S]*?)\s*```/gi;
    let match: RegExpExecArray | null;
    while ((match = fenceRegex.exec(trimmed)) !== null) {
        const block = match[1].trim();
        if (!block) continue;
        try {
            pushCandidate(block, JSON.parse(block));
        } catch {
            for (const objStr of extractOutermostJsonObjects(block)) {
                try {
                    pushCandidate(objStr, JSON.parse(objStr));
                } catch {
                    // Try next candidate
                }
            }
        }
    }

    const greedyFenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*)\s*```/i);
    if (greedyFenceMatch) {
        const block = greedyFenceMatch[1].trim();
        if (block) {
            try {
                pushCandidate(block, JSON.parse(block));
            } catch {
                // Ignore if span across multiple fences is not a single JSON value
            }
        }
    }

    for (const objStr of extractOutermostJsonObjects(trimmed)) {
        try {
            pushCandidate(objStr, JSON.parse(objStr));
        } catch {
            // Try next candidate
        }
    }

    return candidates;
}

function normalizeMessageContent(content: unknown): string {
    if (typeof content === 'string') return content;
    if (!Array.isArray(content)) return '';
    return content
        .map((part) => {
            if (part && typeof part === 'object') {
                const p = part as { type?: unknown; text?: unknown };
                if (p.type === 'text' && typeof p.text === 'string') {
                    return p.text;
                }
            }
            return '';
        })
        .join('');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0;
}

function sanitizeStringArray(value: unknown): string[] | null {
    if (!Array.isArray(value)) return null;
    const out: string[] = [];
    for (const item of value) {
        if (item === null || item === undefined) continue;
        if (typeof item === 'string') {
            const trimmed = item.trim();
            if (trimmed) out.push(trimmed);
        } else if (typeof item === 'number' && Number.isFinite(item)) {
            out.push(String(item));
        } else {
            return null;
        }
    }
    return out;
}

function sanitizeObjectArray(
    value: unknown,
    validateItem: (item: Record<string, unknown>) => Record<string, unknown> | null,
    options: { minLength?: number } = {}
): Record<string, unknown>[] | null {
    if (!Array.isArray(value)) return null;
    const out: Record<string, unknown>[] = [];
    for (const entry of value) {
        if (entry === null || entry === undefined) continue;
        if (!isPlainObject(entry)) return null;
        const clean = validateItem(entry);
        if (!clean) return null;
        out.push(clean);
    }
    if (options.minLength !== undefined && out.length < options.minLength) {
        return null;
    }
    return out;
}

function isValidCalendarDateIso(raw: unknown): raw is string {
    if (typeof raw !== 'string') return false;
    const trimmed = raw.trim();
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    const probe = new Date(Date.UTC(year, month - 1, day));
    return (
        probe.getUTCFullYear() === year &&
        probe.getUTCMonth() + 1 === month &&
        probe.getUTCDate() === day
    );
}

export const RUBRIC_VALID_STATUSES = new Set([
    'met',
    'complete',
    'completed',
    'pass',
    'passed',
    'satisfied',
    'full',
    'fully met',
    'yes',
    'present',
    'partial',
    'partially',
    'partially met',
    'partially complete',
    'partially completed',
    'needs work',
    'needs improvement',
    'need improvement',
    'weak',
    'gap',
    'in progress',
    'developing',
    'missing',
    'incomplete',
    'not complete',
    'not completed',
    'not met',
    'non complete',
    'un complete',
    'unmet',
    'absent',
    'not addressed',
    'none',
    'no',
]);

function isValidRubricStatus(raw: unknown): boolean {
    if (typeof raw !== 'string') return false;
    const normalized = raw
        .toLowerCase()
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return normalized.length > 0 && RUBRIC_VALID_STATUSES.has(normalized);
}

function normalizeVennSetIdStrict(raw: unknown): 'A' | 'B' | 'C' | null {
    if (typeof raw !== 'string') return null;
    const upper = raw.trim().toUpperCase();
    if (upper === 'A' || upper === 'B' || upper === 'C') return upper;
    return null;
}

function isValidVennIntersectionRegion(raw: unknown, setCount: number): boolean {
    if (typeof raw !== 'string') return false;
    const upper = raw.trim().toUpperCase();
    if (!upper) return false;
    const valid2 = new Set(['AB', 'BA']);
    const valid3 = new Set(['AB', 'BA', 'AC', 'CA', 'BC', 'CB', 'ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA']);

    const withoutNegated = upper
        .replace(/\(\s*(?:NOT|EXCEPT|EXCLUDING|WITHOUT|MINUS)\b[^)]*\)/g, ' ')
        .replace(
            /\(\s*(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123])(?:\s*(?:AND|OR|,|&)\s*(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123]))*\s+(?:EXCLUDED|OMITTED|NOT\s+INCLUDED)\s*\)/g,
            ' '
        )
        .replace(
            /\b(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123])\s+(?:EXCLUDED|OMITTED|NOT\s+INCLUDED)\b/g,
            ' '
        )
        .replace(
            /\b(?:BUT\s+)?(?:NOT|EXCEPT|EXCLUDING|WITHOUT|MINUS)\s+(?:(?:IN|FROM|FOR|OF)\s+)?(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123])(?:\s*(?:AND|OR|,|&)\s*(?:(?:IN|FROM|FOR|OF)\s+)?(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123]))*\b/g,
            ' '
        );

    let resolved: string | null = null;
    if (
        upper.includes('ALL THREE') ||
        /\bALL\s+3\b/.test(upper) ||
        upper.includes('SHARED ALL') ||
        upper.includes('SHARED BY ALL') ||
        upper === 'ALL' ||
        /\bCENTER\b/.test(upper) ||
        /\bMIDDLE\b/.test(upper)
    ) {
        resolved = 'ABC';
    } else {
        const compact = withoutNegated.replace(/[∩∪&+/,\-\s()]/g, '');
        if (/^[ABC]{2,3}$/.test(compact)) {
            const hasA = compact.includes('A');
            const hasB = compact.includes('B');
            const hasC = compact.includes('C');
            resolved = `${hasA ? 'A' : ''}${hasB ? 'B' : ''}${hasC ? 'C' : ''}`;
        } else {
            let hasA = false;
            let hasB = false;
            let hasC = false;
            const compactMatches = withoutNegated.match(
                /\b(?:AB|BA|AC|CA|BC|CB|ABC|ACB|BAC|BCA|CAB|CBA)\b/g
            );
            if (compactMatches) {
                for (const tok of compactMatches) {
                    if (tok.includes('A')) hasA = true;
                    if (tok.includes('B')) hasB = true;
                    if (tok.includes('C')) hasC = true;
                }
            }
            for (const m of withoutNegated.matchAll(/\b(?:(?:SET|CIRCLE)\s*)?([ABC])\b/g)) {
                if (m[1] === 'A') hasA = true;
                else if (m[1] === 'B') hasB = true;
                else if (m[1] === 'C') hasC = true;
            }
            for (const m of withoutNegated.matchAll(/\b(?:SET|CIRCLE)\s*([123])\b/g)) {
                if (m[1] === '1') hasA = true;
                else if (m[1] === '2') hasB = true;
                else if (m[1] === '3') hasC = true;
            }
            const letters = `${hasA ? 'A' : ''}${hasB ? 'B' : ''}${hasC ? 'C' : ''}`;
            if (letters.length >= 2) resolved = letters;
        }
    }

    if (!resolved) return false;
    return setCount <= 2 ? valid2.has(resolved) : valid3.has(resolved);
}

function validateToolSpecificShape(
    tool: AiToolId,
    obj: Record<string, unknown>
): Record<string, unknown> | null {
    switch (tool) {
        case 'word-problem-solver': {
            if (
                typeof obj.problemType !== 'string' ||
                typeof obj.finalAnswer !== 'string' ||
                typeof obj.verificationCheck !== 'string'
            ) {
                return null;
            }
            const givenValues = sanitizeStringArray(obj.givenValues);
            const unknowns = sanitizeStringArray(obj.unknowns);
            const steps = sanitizeObjectArray(
                obj.steps,
                (s) => {
                    if (typeof s.title !== 'string' || typeof s.explanation !== 'string') return null;
                    if (s.equation !== undefined && s.equation !== null && typeof s.equation !== 'string') {
                        return null;
                    }
                    return {
                        title: s.title,
                        explanation: s.explanation,
                        ...(typeof s.equation === 'string' ? { equation: s.equation } : {}),
                    };
                },
                { minLength: 1 }
            );
            if (!givenValues || !unknowns || !steps) return null;
            return { ...obj, givenValues, unknowns, steps };
        }
        case 'ai-answer-generator': {
            if (
                typeof obj.directAnswer !== 'string' ||
                typeof obj.keyTakeaway !== 'string' ||
                typeof obj.commonPitfall !== 'string' ||
                typeof obj.confidenceNote !== 'string'
            ) {
                return null;
            }
            const reasoningSteps = sanitizeStringArray(obj.reasoningSteps);
            if (!reasoningSteps || reasoningSteps.length === 0) return null;
            return { ...obj, reasoningSteps };
        }
        case 'ai-study-guide-generator': {
            if (typeof obj.title !== 'string' || typeof obj.overview !== 'string') return null;
            const keyConcepts = sanitizeObjectArray(
                obj.keyConcepts,
                (c) => {
                    if (typeof c.term !== 'string' || typeof c.explanation !== 'string') return null;
                    if (c.example !== undefined && c.example !== null && typeof c.example !== 'string') {
                        return null;
                    }
                    return {
                        term: c.term,
                        explanation: c.explanation,
                        ...(typeof c.example === 'string' ? { example: c.example } : {}),
                    };
                },
                { minLength: 1 }
            );
            const formulasOrRules = sanitizeStringArray(obj.formulasOrRules);
            const reviewChecklist = sanitizeStringArray(obj.reviewChecklist);
            const practicePrompts = sanitizeStringArray(obj.practicePrompts);
            if (!keyConcepts || !formulasOrRules || !reviewChecklist || !practicePrompts) return null;
            return { ...obj, keyConcepts, formulasOrRules, reviewChecklist, practicePrompts };
        }
        case 'ai-quiz-generator': {
            if (typeof obj.title !== 'string') return null;
            const questions = sanitizeObjectArray(
                obj.questions,
                (q) => {
                    const options = sanitizeStringArray(q.options);
                    if (!options || options.length < 2) return null;
                    if (!isNonEmptyString(q.question) || typeof q.explanation !== 'string') return null;
                    if (
                        typeof q.correctIndex !== 'number' ||
                        !Number.isInteger(q.correctIndex) ||
                        q.correctIndex < 0 ||
                        q.correctIndex >= options.length
                    ) {
                        return null;
                    }
                    return { ...q, options };
                },
                { minLength: 1 }
            );
            if (!questions) return null;
            return { ...obj, questions };
        }
        case 'ai-study-schedule-generator': {
            if (
                typeof obj.examTitle !== 'string' ||
                typeof obj.strategySummary !== 'string' ||
                typeof obj.totalDays !== 'number' ||
                !Number.isFinite(obj.totalDays) ||
                obj.totalDays <= 0
            ) {
                return null;
            }
            if (obj.schedule !== undefined && obj.schedule !== null && !Array.isArray(obj.schedule)) {
                return null;
            }
            const sessions = sanitizeObjectArray(
                obj.sessions,
                (s) => {
                    const tasks = sanitizeStringArray(s.tasks);
                    if (!tasks || !isNonEmptyString(s.topic)) return null;
                    if (
                        typeof s.dayNumber !== 'number' ||
                        !Number.isInteger(s.dayNumber) ||
                        s.dayNumber < 1
                    ) {
                        return null;
                    }
                    if (!isValidCalendarDateIso(s.dateIso)) {
                        return null;
                    }
                    if (
                        typeof s.durationMinutes !== 'number' ||
                        !Number.isFinite(s.durationMinutes) ||
                        s.durationMinutes <= 0 ||
                        s.durationMinutes > 720
                    ) {
                        return null;
                    }
                    if (typeof s.focusType !== 'string') return null;
                    const normFocus = s.focusType.trim().toLowerCase();
                    if (normFocus !== 'learn' && normFocus !== 'practice' && normFocus !== 'review') {
                        return null;
                    }
                    return {
                        ...s,
                        dateIso: s.dateIso.trim(),
                        focusType: normFocus,
                        tasks,
                    };
                },
                { minLength: 1 }
            );
            if (!sessions) return null;
            return { ...obj, sessions };
        }
        case 'ai-flashcard-generator': {
            if (typeof obj.deckTitle !== 'string') return null;
            const cards = sanitizeObjectArray(
                obj.cards,
                (c) => {
                    if (typeof c.id !== 'number' || !Number.isInteger(c.id) || c.id < 1) {
                        return null;
                    }
                    if (typeof c.type !== 'string') return null;
                    const normType = c.type.trim().toLowerCase();
                    if (normType !== 'qa' && normType !== 'cloze') {
                        return null;
                    }
                    if (!isNonEmptyString(c.front) || typeof c.back !== 'string' || typeof c.tag !== 'string') {
                        return null;
                    }
                    return { ...c, type: normType };
                },
                { minLength: 1 }
            );
            if (!cards) return null;
            return { ...obj, cards };
        }
        case 'ai-cornell-notes-generator': {
            if (typeof obj.title !== 'string' || typeof obj.summary !== 'string') return null;
            const cueQuestions = sanitizeStringArray(obj.cueQuestions);
            const mainNotes = sanitizeObjectArray(
                obj.mainNotes,
                (n) => {
                    const bullets = sanitizeStringArray(n.bullets);
                    if (!bullets || typeof n.heading !== 'string') return null;
                    return { ...n, bullets };
                },
                { minLength: 1 }
            );
            if (!cueQuestions || !mainNotes) return null;
            return { ...obj, cueQuestions, mainNotes };
        }
        case 'ai-cheat-sheet-generator': {
            if (typeof obj.title !== 'string') return null;
            const sections = sanitizeObjectArray(
                obj.sections,
                (sec) => {
                    if (typeof sec.heading !== 'string') return null;
                    const items = sanitizeObjectArray(sec.items, (it) => {
                        if (typeof it.label !== 'string' || typeof it.formulaOrRule !== 'string') return null;
                        if (it.note !== undefined && it.note !== null && typeof it.note !== 'string') {
                            return null;
                        }
                        return {
                            label: it.label,
                            formulaOrRule: it.formulaOrRule,
                            ...(typeof it.note === 'string' ? { note: it.note } : {}),
                        };
                    });
                    if (!items) return null;
                    return { ...sec, items };
                },
                { minLength: 1 }
            );
            const commonTraps = sanitizeStringArray(obj.commonTraps);
            if (!sections || !commonTraps) return null;
            return { ...obj, sections, commonTraps };
        }
        case 'ai-rubric-checker': {
            if (typeof obj.overallSummary !== 'string') return null;
            const criteriaChecks = sanitizeObjectArray(
                obj.criteriaChecks,
                (c) =>
                    typeof c.criterion === 'string' &&
                    isValidRubricStatus(c.status) &&
                    typeof c.evidenceFound === 'string' &&
                    typeof c.gapAction === 'string'
                        ? c
                        : null,
                { minLength: 1 }
            );
            const topPriorities = sanitizeStringArray(obj.topPriorities);
            if (!criteriaChecks || !topPriorities) return null;
            return { ...obj, criteriaChecks, topPriorities };
        }
        case 'ai-feynman-explainer': {
            if (
                typeof obj.conceptTitle !== 'string' ||
                typeof obj.simpleExplanation !== 'string' ||
                typeof obj.analogy !== 'string' ||
                typeof obj.nextStepPrompt !== 'string'
            ) {
                return null;
            }
            const jargonTranslated = sanitizeObjectArray(obj.jargonTranslated, (j) =>
                typeof j.term === 'string' && typeof j.plainMeaning === 'string' ? j : null
            );
            const knowledgeGaps = sanitizeStringArray(obj.knowledgeGaps);
            if (!jargonTranslated || !knowledgeGaps) return null;
            const cleaned: Record<string, unknown> = { ...obj, jargonTranslated, knowledgeGaps };
            if (cleaned.scoreOutOf100 === null) {
                delete cleaned.scoreOutOf100;
            } else if (
                cleaned.scoreOutOf100 !== undefined &&
                (typeof cleaned.scoreOutOf100 !== 'number' ||
                    !Number.isFinite(cleaned.scoreOutOf100) ||
                    cleaned.scoreOutOf100 < 0 ||
                    cleaned.scoreOutOf100 > 100)
            ) {
                return null;
            }
            return cleaned;
        }
        case 'ai-lab-report-helper': {
            if (typeof obj.title !== 'string' || !isPlainObject(obj.imradScaffold)) return null;
            const sc = obj.imradScaffold;
            const introduction = sanitizeStringArray(sc.introduction);
            const methodsChecklist = sanitizeStringArray(sc.methodsChecklist);
            const discussionPoints = sanitizeStringArray(sc.discussionPoints);
            if (
                !introduction ||
                !methodsChecklist ||
                !discussionPoints ||
                typeof sc.resultsSummary !== 'string'
            ) {
                return null;
            }
            const uncertaintyChecks = sanitizeStringArray(obj.uncertaintyChecks);
            const missingDataWarnings = sanitizeStringArray(obj.missingDataWarnings);
            if (!uncertaintyChecks || !missingDataWarnings) return null;
            return {
                ...obj,
                imradScaffold: {
                    introduction,
                    methodsChecklist,
                    resultsSummary: sc.resultsSummary,
                    discussionPoints,
                },
                uncertaintyChecks,
                missingDataWarnings,
            };
        }
        case 'ai-discussion-post-helper': {
            if (
                typeof obj.coreAngle !== 'string' ||
                typeof obj.thesisOption !== 'string' ||
                typeof obj.rubricCheckReminder !== 'string'
            ) {
                return null;
            }
            const talkingPoints = sanitizeObjectArray(
                obj.talkingPoints,
                (tp) => (typeof tp.point === 'string' && typeof tp.evidencePrompt === 'string' ? tp : null),
                { minLength: 1 }
            );
            const citationPrompts = sanitizeStringArray(obj.citationPrompts);
            const peerReplyQuestions = sanitizeStringArray(obj.peerReplyQuestions);
            if (!talkingPoints || !citationPrompts || !peerReplyQuestions) return null;
            return { ...obj, talkingPoints, citationPrompts, peerReplyQuestions };
        }
        case 'thesis-statement-generator': {
            const variants = sanitizeObjectArray(
                obj.variants,
                (v) => {
                    if (
                        typeof v.label !== 'string' ||
                        !isNonEmptyString(v.thesis) ||
                        typeof v.whyItWorks !== 'string'
                    ) {
                        return null;
                    }
                    const roadmapClauses =
                        v.roadmapClauses === undefined || v.roadmapClauses === null
                            ? []
                            : sanitizeStringArray(v.roadmapClauses);
                    if (!roadmapClauses) return null;
                    return { ...v, roadmapClauses };
                },
                { minLength: 1 }
            );
            if (!variants) return null;
            return { ...obj, variants };
        }
        case 'essay-outline-generator': {
            if (typeof obj.workingTitle !== 'string' || typeof obj.thesisPlaceholder !== 'string') {
                return null;
            }
            const sections = sanitizeObjectArray(
                obj.sections,
                (s) => {
                    const points = sanitizeStringArray(s.points);
                    if (
                        !points ||
                        typeof s.numeral !== 'string' ||
                        typeof s.heading !== 'string' ||
                        typeof s.evidencePlaceholder !== 'string' ||
                        typeof s.targetWords !== 'number' ||
                        !Number.isFinite(s.targetWords) ||
                        s.targetWords <= 0 ||
                        s.targetWords > 10_000
                    ) {
                        return null;
                    }
                    return { ...s, points };
                },
                { minLength: 1 }
            );
            if (!sections) return null;
            return { ...obj, sections };
        }
        case 'ai-venn-diagram-generator': {
            if (typeof obj.title !== 'string' || typeof obj.studyTakeaway !== 'string') return null;
            const seenSetIds = new Set<'A' | 'B' | 'C'>();
            const sets = sanitizeObjectArray(
                obj.sets,
                (s) => {
                    const uniqueItems = sanitizeStringArray(s.uniqueItems);
                    const normId = normalizeVennSetIdStrict(s.id);
                    if (!uniqueItems || !normId || seenSetIds.has(normId) || typeof s.label !== 'string') {
                        return null;
                    }
                    seenSetIds.add(normId);
                    return { ...s, id: normId, uniqueItems };
                },
                { minLength: 2 }
            );
            if (!sets || sets.length > 3) return null;
            const intersections = sanitizeObjectArray(obj.intersections, (i) => {
                const items = sanitizeStringArray(i.items);
                if (
                    !items ||
                    !isValidVennIntersectionRegion(i.region, sets.length) ||
                    typeof i.label !== 'string'
                ) {
                    return null;
                }
                return { ...i, items };
            });
            if (!intersections) return null;
            return { ...obj, sets, intersections };
        }
    }
}

export function validateParsedResult(
    parsed: unknown,
    requiredKeys: string[],
    tool?: AiToolId
): Record<string, unknown> | null {
    if (!isPlainObject(parsed)) return null;
    for (const key of requiredKeys) {
        if (!(key in parsed) || parsed[key] === undefined || parsed[key] === null) {
            return null;
        }
    }
    if (!tool) return parsed;
    return validateToolSpecificShape(tool, parsed);
}

export async function runOpenRouterTool<T extends AiToolId>(
    tool: T,
    input: Record<string, unknown>
): Promise<{ model: string; result: AiToolResultMap[T] }> {
    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) {
        throw new OpenRouterError(503, 'SERVICE_UNAVAILABLE', 'AI service unavailable.');
    }

    const spec = TOOL_SPECS[tool];
    const systemPrompt = `${SYSTEM_PREAMBLE}\n\n${spec.schemaInstruction}`;
    const userPrompt = spec.buildUserPrompt(input);

    let lastFailureReason = 'All AI models failed to produce a valid response.';
    const deadlineMs = Date.now() + OVERALL_TIMEOUT_MS;

    for (const model of OPENROUTER_MODEL_CHAIN) {
        const remainingMs = deadlineMs - Date.now();
        if (remainingMs <= 0) {
            lastFailureReason = 'Overall AI request timeout budget exceeded.';
            break;
        }
        const attemptTimeoutMs = Math.min(PER_ATTEMPT_TIMEOUT_MS, remainingMs);

        try {
            const response = await fetch(OPENROUTER_API_URL, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://www.examghost.com',
                    'X-Title': 'ExamGhost Free Student Tools',
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt },
                    ],
                    response_format: { type: 'json_object' },
                    reasoning: { enabled: false },
                    temperature: 0.25,
                    max_tokens: spec.maxTokens,
                }),
                signal: AbortSignal.timeout(attemptTimeoutMs),
            });

            if (!response.ok) {
                lastFailureReason = `${model} returned HTTP ${response.status}`;
                if (response.status === 401 || response.status === 403) {
                    throw new OpenRouterError(503, 'SERVICE_UNAVAILABLE', 'AI service authentication failed.');
                }
                continue;
            }

            const payload = (await response.json()) as {
                model?: string;
                choices?: Array<{
                    message?: {
                        content?: string | Array<{ type?: unknown; text?: unknown }> | null;
                    };
                }>;
            };

            const rawContent = normalizeMessageContent(payload?.choices?.[0]?.message?.content);
            if (!rawContent.trim()) {
                lastFailureReason = `${model} returned empty content`;
                continue;
            }

            const candidates = collectParsedJsonCandidates(rawContent);
            if (candidates.length === 0) {
                JSON.parse(stripJsonFences(rawContent));
            }
            let validated: Record<string, unknown> | null = null;
            for (const candidate of candidates) {
                validated = validateParsedResult(candidate, spec.requiredKeys, tool);
                if (validated) break;
            }
            if (!validated) {
                lastFailureReason = `${model} returned JSON missing or invalid required fields`;
                continue;
            }

            return {
                model: typeof payload.model === 'string' && payload.model ? payload.model : model,
                result: validated as unknown as AiToolResultMap[T],
            };
        } catch (err) {
            if (err instanceof OpenRouterError) throw err;
            lastFailureReason = `${model} failed: ${err instanceof Error ? err.message : 'unknown error'}`;
        }
    }

    throw new OpenRouterError(502, 'UPSTREAM_AI_ERROR', lastFailureReason);
}
