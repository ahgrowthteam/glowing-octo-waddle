export const TOOL_SUCCESS_EVENT = 'examghost:tool-success';
export const TOOL_UPSELL_DISMISSED_KEY = 'eg_tool_upsell_dismissed';

export type UpsellSurface = 'inline' | 'footer' | 'toast' | 'ratelimit';

export type ToolSuccessAction =
    | 'ai-success'
    | 'copy'
    | 'export'
    | 'simulate'
    | 'calculate'
    | 'hub-explore';

export interface ToolSuccessDetail {
    slug: string;
    action: ToolSuccessAction;
    label?: string;
}

export function emitToolSuccess(detail: ToolSuccessDetail): void {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent<ToolSuccessDetail>(TOOL_SUCCESS_EVENT, { detail }));
}

export function isToolUpsellDismissed(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        return window.sessionStorage.getItem(TOOL_UPSELL_DISMISSED_KEY) === '1';
    } catch {
        return false;
    }
}

export function markToolUpsellDismissed(): void {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(TOOL_UPSELL_DISMISSED_KEY, '1');
    } catch {
        // Ignore storage errors in restricted contexts
    }
}

function hashSlug(slug: string): number {
    let h = 2166136261;
    for (let i = 0; i < slug.length; i += 1) {
        h ^= slug.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

const HOOK_POOLS: Record<string, ReadonlyArray<string>> = {
    hub: [
        'Canvas exam & quiz solver',
        'AI exam & quiz solver for 25+ sites',
        'Exam & quiz screenshot solver',
        'On-page exam, quiz & homework solver',
    ],
    'grades-gpa': [
        'Canvas exam & quiz solver',
        'Online exam & quiz solver',
        'AI exam, quiz & homework solver',
        'Exam & quiz screenshot solver',
    ],
    'ap-exam': [
        'AP exam & quiz solver',
        'Exam screenshot solver for AP FRQs',
        'Canvas & AP Classroom exam solver',
        'AI AP exam & quiz solver',
    ],
    'math-stem': [
        'STEM exam & quiz screenshot solver',
        'AI STEM exam & quiz solver',
        'Exam screenshot solver for math & graphs',
        'Online exam & homework solver',
    ],
    'ai-study': [
        'Canvas exam & quiz solver',
        'AI exam & quiz solver',
        'Exam & quiz screenshot solver',
        'Online exam & homework solver',
    ],
    'flashcards-notes': [
        'AI exam & quiz solver',
        'Canvas exam & quiz solver',
        'Exam & quiz screenshot solver',
        'In-page exam & quiz solver',
    ],
    'citations-writing': [
        'Canvas exam & quiz solver',
        'Online exam & homework solver',
        'Exam & quiz screenshot solver',
        'AI exam & quiz solver',
    ],
    'canvas-utilities': [
        'Canvas exam & quiz solver',
        'Online exam & quiz solver',
        'Exam & quiz screenshot solver',
        'In-page exam & homework solver',
    ],
};

const SURFACE_OFFSET: Record<UpsellSurface, number> = {
    inline: 0,
    footer: 1,
    toast: 2,
    ratelimit: 3,
};

function resolveHookPoolKey(slug: string, category?: string): string {
    const normalized = slug.toLowerCase();
    if (normalized === 'tools-hub' || category === 'hub') return 'hub';
    if (normalized.startsWith('ap-')) return 'ap-exam';
    if (category && HOOK_POOLS[category]) return category;
    if (
        normalized.includes('curve-fitting') ||
        normalized.includes('k-map') ||
        normalized.includes('rref') ||
        normalized.includes('sig-fig') ||
        normalized.includes('truth-table') ||
        normalized.includes('word-problem')
    ) {
        return 'math-stem';
    }
    if (normalized.includes('canvas-tab') || normalized.includes('teacher-grader')) {
        return 'canvas-utilities';
    }
    return 'ai-study';
}

export function getSolverHook({
    slug = 'tools-hub',
    category,
    surface = 'inline',
    step = 0,
}: {
    slug?: string;
    category?: string;
    surface?: UpsellSurface;
    step?: number;
}): string {
    const poolKey = resolveHookPoolKey(slug, category);
    const pool = HOOK_POOLS[poolKey] ?? HOOK_POOLS['ai-study'];
    const idx = (hashSlug(slug) + SURFACE_OFFSET[surface] + Math.max(0, step)) % pool.length;
    return pool[idx];
}

export const EXAMGHOST_BENEFITS: ReadonlyArray<string> = [
    'Exam, quiz & homework answers',
    'Step-by-step explanations',
    'Canvas, Blackboard, Moodle & 25+ sites',
];

export function getInlineUpsellCopy({
    slug = 'tools-hub',
    toolName = 'this tool',
    category,
}: {
    slug?: string;
    toolName?: string;
    category?: string;
}): { badge: string; heading: string; description: string; benefits: ReadonlyArray<string> } {
    const normalized = slug.toLowerCase();
    const hook = getSolverHook({ slug, category, surface: 'inline' });

    if (normalized === 'tools-hub' || category === 'hub') {
        return {
            badge: hook,
            heading: 'Need a Canvas exam & quiz solver directly on your course page?',
            description:
                'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Blackboard, Moodle, WebAssign, and 25+ platforms.',
            benefits: [
                'Canvas exam & quiz solver',
                'Screenshot solver for graphs & math',
                'Free plan available (5 solves/day)',
            ],
        };
    }

    if (normalized.startsWith('ap-')) {
        return {
            badge: hook,
            heading: `Pair ${toolName} prep with an on-page AP exam & quiz solver`,
            description:
                'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) for AP Classroom, Khan Academy, and Canvas.',
            benefits: [
                'AP exam & quiz solver',
                'Step-by-step explanations on the page',
                'AP Classroom, Khan Academy & Canvas',
            ],
        };
    }

    const poolKey = resolveHookPoolKey(slug, category);
    if (poolKey === 'math-stem') {
        return {
            badge: hook,
            heading: `Want a STEM exam screenshot solver beside your ${toolName} work?`,
            description:
                'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) on Pearson MyLab, WebAssign, DeltaMath, WeBWorK, and zyBooks.',
            benefits: [
                'Exam & quiz screenshot solver',
                'Worked steps & explanations on the page',
                'MyLab, WebAssign, DeltaMath & Canvas',
            ],
        };
    }

    if (poolKey === 'grades-gpa' || poolKey === 'canvas-utilities') {
        return {
            badge: hook,
            heading: 'Boost your next grade with an on-page Canvas exam & quiz solver',
            description:
                'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Blackboard, Moodle, and Brightspace.',
            benefits: EXAMGHOST_BENEFITS,
        };
    }

    if (poolKey === 'flashcards-notes') {
        return {
            badge: hook,
            heading: `Turn ${toolName} prep into faster exam & quiz answers on the page`,
            description:
                'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Knowt, Blackboard, and Moodle.',
            benefits: [
                'AI exam & quiz solver',
                'Answers & explanations on the page',
                'Canvas, Blackboard, Moodle & Knowt',
            ],
        };
    }

    if (poolKey === 'citations-writing') {
        return {
            badge: hook,
            heading: 'Prepping for a Canvas exam or reading quiz? Get answers on the page',
            description:
                'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Google Classroom, Gradescope, and Blackboard.',
            benefits: EXAMGHOST_BENEFITS,
        };
    }

    return {
        badge: hook,
        heading: 'Want an AI exam & quiz solver right on Canvas, Blackboard, or Moodle?',
        description:
            'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Blackboard, Moodle, and 25+ platforms.',
        benefits: EXAMGHOST_BENEFITS,
    };
}

export function getWidgetFooterUpsellCopy({
    slug = 'tools-hub',
    toolName,
    category,
}: {
    slug?: string;
    toolName?: string;
    category?: string;
}): { badge: string; text: string } {
    const hook = getSolverHook({ slug, category, surface: 'footer' });
    const poolKey = resolveHookPoolKey(slug, category);

    if (poolKey === 'math-stem') {
        return {
            badge: hook,
            text: 'Use ExamGhost as your on-page screenshot solver & STEM homework helper: an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
        };
    }

    if (poolKey === 'ap-exam') {
        return {
            badge: hook,
            text: `Studying ${toolName || 'AP'} practice tests? ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).`,
        };
    }

    if (poolKey === 'grades-gpa' || poolKey === 'canvas-utilities') {
        return {
            badge: hook,
            text: 'Preparing for a Canvas quiz or midterm? ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
        };
    }

    return {
        badge: hook,
        text: 'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
    };
}

export function getRateLimitUpsellCopy({
    slug = 'tools-hub',
    category,
}: {
    slug?: string;
    category?: string;
}): { badge: string; headline: string; body: string } {
    const hook = getSolverHook({ slug, category, surface: 'ratelimit' });
    const poolKey = resolveHookPoolKey(slug, category);

    if (poolKey === 'math-stem') {
        return {
            badge: hook,
            headline: 'Need answers right on MyLab, WebAssign, or DeltaMath without waiting?',
            body: 'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
        };
    }

    return {
        badge: hook,
        headline: 'Want instant quiz & homework help right on Canvas, Blackboard, or Moodle?',
        body: 'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
    };
}

export function getToolUpsellCopy({
    slug = 'tools-hub',
    toolName,
    category,
    action,
    step = 0,
}: {
    slug: string;
    toolName: string;
    category?: string;
    action?: ToolSuccessAction;
    step?: number;
}): { badge: string; headline: string; body: string; benefits: ReadonlyArray<string> } {
    const hook = getSolverHook({ slug, category, surface: 'toast', step });
    const poolKey = resolveHookPoolKey(slug, category);

    if (slug === 'tools-hub' || action === 'hub-explore') {
        return {
            badge: hook,
            headline: 'Use an AI Canvas exam & quiz solver on any course page',
            body: 'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
            benefits: [
                'Canvas exam & quiz solver',
                'Exam & quiz screenshot solver',
                'Works on 25+ LMS & homework sites',
            ],
        };
    }

    if (poolKey === 'math-stem') {
        return {
            badge: hook,
            headline:
                action === 'copy' || action === 'export'
                    ? 'Ready for the real test? Use an on-page STEM exam screenshot solver'
                    : `Use an AI STEM exam & quiz solver right beside ${toolName}`,
            body: 'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
            benefits: [
                'Exam & quiz screenshot solver',
                'Step-by-step explanations on the page',
                'MyLab, WebAssign, DeltaMath & Canvas',
            ],
        };
    }

    switch (action) {
        case 'ai-success':
            return {
                badge: hook,
                headline: `Use an AI exam & quiz solver right on your course page`,
                body: 'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
                benefits: EXAMGHOST_BENEFITS,
            };
        case 'copy':
            return {
                badge: hook,
                headline: 'Copied. Want a Canvas exam & quiz solver right on the page?',
                body: 'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
                benefits: EXAMGHOST_BENEFITS,
            };
        case 'export':
            return {
                badge: hook,
                headline: 'Export ready. Bring an AI exam & quiz solver to your course tab',
                body: 'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
                benefits: EXAMGHOST_BENEFITS,
            };
        case 'simulate':
            return {
                badge: hook,
                headline: 'Checking Canvas quizzes? Use a Canvas exam & quiz solver on the page',
                body: 'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
                benefits: EXAMGHOST_BENEFITS,
            };
        case 'calculate':
        default:
            return {
                badge: hook,
                headline: `Pair ${toolName} with an on-page Canvas exam & quiz solver`,
                body: 'ExamGhost is an AI Chrome extension that answers exam, quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
                benefits: EXAMGHOST_BENEFITS,
            };
    }
}
