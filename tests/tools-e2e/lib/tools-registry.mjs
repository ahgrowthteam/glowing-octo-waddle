import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { stripTsCommentsAndTypes } from '../../e2e/lib/discovery.mjs';
import { extractInternalLinks } from '../../e2e/lib/html.mjs';

export const HUB_ROUTE = '/tools';

/**
 * Independent requirement-derived specification of all 33 /tools/* routes
 * (18 deterministic client-side + 15 server-side AI).
 * Derived from ORIGINAL_REQUEST.md, PROJECT.md, and e2e_spec_miner_1/handoff.md.
 */
export const EXPECTED_TOOLS = [
    // --- Deterministic (18) ---
    { slug: 'gpa-calculator', execution: 'deterministic', schemaVariant: 'standard', wave: 'original', group: 'grades-ap' },
    { slug: 'final-grade-calculator', execution: 'deterministic', schemaVariant: 'standard', wave: 'p0', group: 'grades-ap' },
    { slug: 'weighted-grade-calculator', execution: 'deterministic', schemaVariant: 'standard', wave: 'p0', group: 'grades-ap' },
    { slug: 'ap-score-calculator', execution: 'deterministic', schemaVariant: 'standard', wave: 'p0', group: 'grades-ap' },
    { slug: 'canvas-tab-switch-test', execution: 'deterministic', schemaVariant: 'standard', wave: 'p0', group: 'telemetry' },
    { slug: 'gpa-scale-converter', execution: 'deterministic', schemaVariant: 'standard', wave: 'p1', group: 'grades-ap' },
    { slug: 'teacher-grader-calculator', execution: 'deterministic', schemaVariant: 'standard', wave: 'wedge', group: 'grades-ap' },
    { slug: 'quizlet-to-anki-converter', execution: 'deterministic', schemaVariant: 'howto', wave: 'p1', group: 'anki' },
    { slug: 'sig-fig-calculator', execution: 'deterministic', schemaVariant: 'mathsolver', wave: 'p1', group: 'stem' },
    { slug: 'rref-matrix-calculator', execution: 'deterministic', schemaVariant: 'mathsolver', wave: 'p1', group: 'stem' },
    { slug: 'truth-table-generator', execution: 'deterministic', schemaVariant: 'mathsolver', wave: 'p1', group: 'stem' },
    { slug: 'chicago-citation-generator', execution: 'deterministic', schemaVariant: 'standard', wave: 'wedge', group: 'citations' },
    { slug: 'asa-citation-generator', execution: 'deterministic', schemaVariant: 'standard', wave: 'wedge', group: 'citations' },
    { slug: 'bibtex-citation-generator', execution: 'deterministic', schemaVariant: 'howto', wave: 'wedge', group: 'citations' },
    { slug: 'ieee-citation-generator', execution: 'deterministic', schemaVariant: 'standard', wave: 'wedge', group: 'citations' },
    { slug: 'sentence-diagrammer', execution: 'deterministic', schemaVariant: 'standard', wave: 'wedge', group: 'nlp' },
    { slug: 'k-map-solver', execution: 'deterministic', schemaVariant: 'mathsolver', wave: 'wedge', group: 'stem' },
    { slug: 'curve-fitting-calculator', execution: 'deterministic', schemaVariant: 'mathsolver', wave: 'wedge', group: 'stem' },

    // --- AI-Powered (15) ---
    { slug: 'word-problem-solver', execution: 'ai', schemaVariant: 'mathsolver', wave: 'original', group: 'ai-stem' },
    { slug: 'ai-answer-generator', execution: 'ai', schemaVariant: 'standard', wave: 'original', group: 'ai-study' },
    { slug: 'ai-study-guide-generator', execution: 'ai', schemaVariant: 'howto', wave: 'original', group: 'ai-study' },
    { slug: 'ai-quiz-generator', execution: 'ai', schemaVariant: 'standard', wave: 'original', group: 'ai-study' },
    { slug: 'ai-study-schedule-generator', execution: 'ai', schemaVariant: 'howto', wave: 'p0', group: 'ai-study' },
    { slug: 'ai-flashcard-generator', execution: 'ai', schemaVariant: 'howto', wave: 'p1', group: 'ai-study' },
    { slug: 'ai-cornell-notes-generator', execution: 'ai', schemaVariant: 'howto', wave: 'p1', group: 'ai-study' },
    { slug: 'ai-cheat-sheet-generator', execution: 'ai', schemaVariant: 'standard', wave: 'p1', group: 'ai-study' },
    { slug: 'ai-rubric-checker', execution: 'ai', schemaVariant: 'standard', wave: 'p1', group: 'ai-writing' },
    { slug: 'ai-feynman-explainer', execution: 'ai', schemaVariant: 'standard', wave: 'p2', group: 'ai-study' },
    { slug: 'ai-lab-report-helper', execution: 'ai', schemaVariant: 'standard', wave: 'p2', group: 'ai-writing' },
    { slug: 'ai-discussion-post-helper', execution: 'ai', schemaVariant: 'standard', wave: 'p2', group: 'ai-writing' },
    { slug: 'thesis-statement-generator', execution: 'ai', schemaVariant: 'standard', wave: 'wedge', group: 'ai-writing' },
    { slug: 'essay-outline-generator', execution: 'ai', schemaVariant: 'standard', wave: 'wedge', group: 'ai-writing' },
    { slug: 'ai-venn-diagram-generator', execution: 'ai', schemaVariant: 'standard', wave: 'wedge', group: 'ai-visual' },
].map((t) => ({ ...t, href: `/tools/${t.slug}` }));

export const DETERMINISTIC_TOOLS = EXPECTED_TOOLS.filter((t) => t.execution === 'deterministic');
export const AI_TOOLS = EXPECTED_TOOLS.filter((t) => t.execution === 'ai');
export const EXPECTED_TOOL_SLUGS = new Set(EXPECTED_TOOLS.map((t) => t.slug));
export const EXPECTED_TOOL_MAP = new Map(EXPECTED_TOOLS.map((t) => [t.slug, t]));

/**
 * Sample opaque-box payloads for the 15 AI tools, aligned with
 * `validateAiRequestPayload` in `src/lib/tools/rate-limit.ts`.
 */
export const AI_SAMPLE_INPUTS = {
    'word-problem-solver': {
        problem:
            'A train leaves Chicago at 9:00 AM traveling 60 mph. A second train leaves from the same station at 10:00 AM on a parallel track at 80 mph. At what time does the second train catch up to the first?',
        subject: 'algebra',
        showVerification: true,
    },
    'ai-answer-generator': {
        question:
            'Explain the difference between competitive and noncompetitive enzyme inhibition in cellular metabolism.',
        subject: 'Biology',
        level: 'undergrad',
        mode: 'step-by-step',
    },
    'ai-study-guide-generator': {
        notes:
            'Cellular respiration: glycolysis, pyruvate oxidation, Krebs cycle, oxidative phosphorylation, ATP yield, anaerobic fermentation.',
        courseName: 'AP Biology',
        examFocus: 'broad',
    },
    'ai-quiz-generator': {
        sourceText:
            'Supply and demand equilibrium, price ceilings, price floors, consumer surplus, producer surplus, and deadweight loss.',
        questionCount: 4,
        difficulty: 'medium',
    },
    'ai-study-schedule-generator': {
        syllabus:
            'Week 1: Derivatives & Chain Rule. Week 2: Optimization & Related Rates. Week 3: Definite Integrals & FTC. Week 4: Practice Exams.',
        examDate: '2027-05-15',
        hoursPerDay: 2,
        studyDaysPerWeek: 5,
    },
    'ai-flashcard-generator': {
        sourceText:
            'Mitosis produces two genetically identical diploid daughter cells. Meiosis produces four genetically distinct haploid gametes. Crossing over occurs during Prophase I.',
        cardCount: 6,
        style: 'qa',
    },
    'ai-cornell-notes-generator': {
        notes:
            'Federalism divides power between national and state governments. Enumerated powers belong to Congress under Article I Section 8. The Tenth Amendment reserves remaining powers to the states.',
        topic: 'US Federalism',
    },
    'ai-cheat-sheet-generator': {
        topicsOrNotes:
            'Kinematics formulas: v = v0 + at, x = x0 + v0t + 0.5at^2, v^2 = v0^2 + 2a(dx). Newton second law F = ma.',
        subject: 'AP Physics 1',
        density: 'standard',
    },
    'ai-rubric-checker': {
        draft:
            'Renewable energy adoption lowers grid emissions over time because solar and wind costs fell 70% over the decade.',
        rubric:
            '1. Clear thesis claim. 2. Two quantitative data points with sources. 3. Counterargument addressed.',
    },
    'ai-feynman-explainer': {
        concept: 'Entropy and the Second Law of Thermodynamics',
        mode: 'eli5',
    },
    'ai-lab-report-helper': {
        observations:
            'Trials measuring freezing point of water with NaCl: 0g -> 0.0C, 5g/100mL -> -1.5C, 10g/100mL -> -3.1C.',
        hypothesis: 'Higher solute molality causes greater freezing point depression.',
        courseSubject: 'chemistry',
    },
    'ai-discussion-post-helper': {
        prompt:
            'Evaluate how the printing press altered scientific collaboration in 16th-century Europe.',
        mode: 'initial-post',
        courseTopic: 'Early Modern European History',
    },
    'thesis-statement-generator': {
        topic:
            'Public transit expansion in mid-sized US cities reduces commute emissions and improves labor mobility.',
        stance: 'Supportive',
        essayType: 'argumentative',
    },
    'essay-outline-generator': {
        prompt:
            'Analyze the economic causes and consequences of the 1929 Stock Market Crash.',
        targetWordCount: 1200,
        style: 'argumentative',
    },
    'ai-venn-diagram-generator': {
        items: ['Mitosis', 'Meiosis'],
        circleCount: 2,
    },
};

function stripTypeAnnotationsForVm(tsSource) {
    let cleaned = stripTsCommentsAndTypes(tsSource);
    cleaned = cleaned
        // Strip multiline `export type Foo = ...;` declarations left partially by stripTsCommentsAndTypes
        .replace(/^[ \t]*\|[ \t]*['"`\w][^;\n]*;?\s*$/gm, '')
        .replace(/export\s+default\s+/g, 'const __defaultExport = ')
        .replace(/export\s+(const|let|var|function)\s+/g, '$1 ')
        .replace(/\s+as\s+(?:readonly\s+)?(?:const|string\[\]|[A-Za-z_$][\w$<>\[\]\s|]*)\b/g, '')
        // Strip `: TypeName` on top-level `const NAME: Type =` declarations
        .replace(
            /\b(const|let|var)\s+([A-Za-z_$][\w$]*)\s*:\s*[^=]+=\s*/g,
            '$1 $2 = '
        )
        // Strip function parameter & return type annotations on `function foo(...)`
        .replace(
            /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*:\s*[^{]+(\{)/g,
            (_m, fnName, params, brace) => {
                const cleanParams = params.replace(/:\s*[^,)]+/g, '');
                return `function ${fnName}(${cleanParams}) ${brace}`;
            }
        );
    return cleaned;
}

function extractBalancedArray(source, openBracketIdx) {
    let depth = 0;
    let quote = null;
    for (let i = openBracketIdx; i < source.length; i += 1) {
        const ch = source[i];
        if (quote) {
            if (ch === '\\' && i + 1 < source.length) {
                i += 1;
            } else if (ch === quote) {
                quote = null;
            }
            continue;
        }
        if (ch === '/' && source[i + 1] === '/') {
            const nl = source.indexOf('\n', i + 2);
            if (nl === -1) break;
            i = nl;
            continue;
        }
        if (ch === '/' && source[i + 1] === '*') {
            const end = source.indexOf('*/', i + 2);
            if (end === -1) break;
            i = end + 1;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === '`') {
            quote = ch;
        } else if (ch === '[') {
            depth += 1;
        } else if (ch === ']') {
            depth -= 1;
            if (depth === 0) {
                return source.slice(openBracketIdx, i + 1);
            }
        }
    }
    return null;
}

function makeFallbackProxy() {
    const fn = () => makeFallbackProxy();
    return new Proxy(fn, {
        get(_target, prop) {
            if (prop === Symbol.toPrimitive) return () => '';
            if (prop === 'length') return 0;
            if (prop === 'map' || prop === 'filter') return () => [];
            return makeFallbackProxy();
        },
    });
}

export function loadSiteConfig(repoRoot) {
    const configPath = path.join(repoRoot, 'src', 'components', 'home', 'config.ts');
    const raw = fs.readFileSync(configPath, 'utf8');
    const js = stripTypeAnnotationsForVm(raw);
    const sandbox = {};
    vm.runInNewContext(
        `${js}\n;__result = { INSTALL_URL, DISCORD_URL, DEMO_URL, PLATFORMS };`,
        sandbox,
        { timeout: 1000 }
    );
    return sandbox.__result;
}

export function loadToolsRegistryFromRepo(repoRoot) {
    const toolsPath = path.join(repoRoot, 'src', 'data', 'tools.ts');
    if (!fs.existsSync(toolsPath)) {
        return {
            exists: false,
            tools: [],
            apExams: [],
            allToolRoutes: [],
            rawSource: '',
        };
    }

    const rawSource = fs.readFileSync(toolsPath, 'utf8');
    const js = stripTypeAnnotationsForVm(rawSource);

    // Attempt full VM evaluation first (handling imports via Proxy fallback if needed)
    const sandbox = new Proxy(
        {
            TOOLS: undefined,
            AP_EXAMS: undefined,
            ALL_TOOL_ROUTES: undefined,
            __out: null,
        },
        {
            has() {
                return true;
            },
            get(target, prop) {
                if (prop in target) return target[prop];
                if (prop in globalThis) return globalThis[prop];
                return makeFallbackProxy();
            },
        }
    );

    try {
        vm.runInNewContext(
            `${js}\n;__out = { tools: typeof TOOLS !== 'undefined' ? TOOLS : [], apExams: typeof AP_EXAMS !== 'undefined' ? AP_EXAMS : [], allToolRoutes: typeof ALL_TOOL_ROUTES !== 'undefined' ? ALL_TOOL_ROUTES : [] };`,
            sandbox,
            { timeout: 1500 }
        );
        if (Array.isArray(sandbox.__out?.tools) && sandbox.__out.tools.length > 0) {
            return {
                exists: true,
                tools: sandbox.__out.tools,
                apExams: Array.isArray(sandbox.__out.apExams) ? sandbox.__out.apExams : [],
                allToolRoutes: Array.isArray(sandbox.__out.allToolRoutes)
                    ? sandbox.__out.allToolRoutes
                    : [],
                rawSource,
            };
        }
    } catch {
        // Fallback to extracting TOOLS, AP_EXAMS, and ALL_TOOL_ROUTES array literals directly
    }

    const extractConstLiteral = (constName, openChar, closeChar, evalCtx = sandbox) => {
        const escapedOpen = openChar === '[' ? '\\[' : '\\{';
        const re = new RegExp(`export\\s+const\\s+${constName}\\b[^=]*=\\s*${escapedOpen}`);
        const m = rawSource.match(re);
        if (!m || m.index === undefined) return null;
        const openIdx = m.index + m[0].length - 1;
        let lit = null;
        if (openChar === '[') {
            lit = extractBalancedArray(rawSource, openIdx);
        } else {
            let depth = 0;
            let quote = null;
            for (let i = openIdx; i < rawSource.length; i += 1) {
                const ch = rawSource[i];
                if (quote) {
                    if (ch === '\\' && i + 1 < rawSource.length) i += 1;
                    else if (ch === quote) quote = null;
                    continue;
                }
                if (ch === '"' || ch === "'" || ch === '`') quote = ch;
                else if (ch === openChar) depth += 1;
                else if (ch === closeChar) {
                    depth -= 1;
                    if (depth === 0) {
                        lit = rawSource.slice(openIdx, i + 1);
                        break;
                    }
                }
            }
        }
        if (!lit) return null;
        const cleanedLit = lit.replace(/\s+as\s+const\b/g, '');
        try {
            return vm.runInNewContext(`(${cleanedLit})`, evalCtx, { timeout: 1000 });
        } catch {
            return null;
        }
    };

    const tools = extractConstLiteral('TOOLS', '[', ']') ?? [];
    const apExams = extractConstLiteral('AP_EXAMS', '[', ']') ?? [];
    const toolsHubInfo = extractConstLiteral('TOOLS_HUB_INFO', '{', '}') ?? {
        href: HUB_ROUTE,
        lastModified: '',
        shipped: true,
        shortTitle: 'Free Tools',
        tagline: '',
    };

    const routeCtx = vm.createContext({
        TOOLS: tools,
        AP_EXAMS: apExams,
        TOOLS_HUB_INFO: toolsHubInfo,
    });
    const allToolRoutes = extractConstLiteral('ALL_TOOL_ROUTES', '[', ']', routeCtx) ?? [];

    return {
        exists: true,
        tools,
        apExams,
        allToolRoutes,
        rawSource,
    };
}

export function discoverApExamPaths({ repoRoot, apHubHtml = '', sitemapPaths = [] } = {}) {
    const discovered = new Set();

    if (repoRoot) {
        const reg = loadToolsRegistryFromRepo(repoRoot);
        for (const exam of reg.apExams) {
            if (exam?.slug) {
                discovered.add(`/tools/ap-score-calculator/${exam.slug}`);
            }
        }
    }

    if (apHubHtml) {
        for (const link of extractInternalLinks(apHubHtml)) {
            if (link.startsWith('/tools/ap-score-calculator/') && link !== '/tools/ap-score-calculator') {
                discovered.add(link);
            }
        }
    }

    for (const p of sitemapPaths) {
        if (p.startsWith('/tools/ap-score-calculator/') && p !== '/tools/ap-score-calculator') {
            discovered.add(p);
        }
    }

    return [...discovered].sort();
}
