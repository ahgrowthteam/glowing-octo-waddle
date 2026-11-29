import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import WordProblemSolverWidget from '@/components/tools/widgets/ai-core/WordProblemSolverWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'word-problem-solver';
const PAGE_URL = `https://www.examghost.com/tools/${SLUG}`;
const PAGE_TITLE = 'AI Math Word Problem Solver (Step-by-Step) | ExamGhost';
const PAGE_DESCRIPTION =
    'Break down algebra, calculus, physics, and chemistry word problems into identified variables, equations, worked steps, and a final verification check.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
});

const FAQS = [
    {
        q: 'Which STEM subjects does the AI Word Problem Solver support?',
        a: 'You can select Algebra, Calculus, Geometry, Statistics, Physics, Chemistry, or General Math. The solver extracts given quantities with units, defines the unknown variable, writes the governing equation, and walks through each algebraic or calculus step.',
    },
    {
        q: 'Do I need an account or login to solve a word problem?',
        a: 'No account, email verification, or credit card is required. Paste your problem or click a sample preset above the fold to see the full step-by-step breakdown immediately.',
    },
    {
        q: 'Why does the solver include a verification check at the end?',
        a: 'Substituting your final value back into the original word-problem constraints catches unit mismatches, sign errors, and extraneous roots before you enter an answer into Pearson MyLab, WebAssign, DeltaMath, or WeBWorK.',
    },
    {
        q: 'How long can my pasted word problem be?',
        a: 'The text box accepts up to 8,000 characters, which covers multi-part physics scenarios, rate tables, and full stoichiometry prompts. For best results, include all numerical values and units from the prompt.',
    },
    {
        q: 'How does this compare to the ExamGhost Chrome extension?',
        a: 'This web tool works on pasted problems anywhere. The ExamGhost AI Chrome extension acts as an on-page STEM exam solver and screenshot solver directly on Pearson MyLab, WebAssign, DeltaMath, WeBWorK, and Canvas, answering quiz and homework questions on the page with an explanation (5 free solves/day, no card).',
    },
];

export default function WordProblemSolverPage() {
    const tool = getToolBySlug(SLUG)!;
    const relatedTools = tool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is ToolDefinition => Boolean(t));

    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'Automatic extraction of given values and target unknowns',
            'Subject-aware equation setup across algebra, calculus, physics, and chemistry',
            'Numbered step-by-step algebraic and symbolic walkthroughs',
            'Optional back-substitution verification check and copyable solution export',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        mathSolver: {
            mathExpressionInput:
                'Word problem text for algebra, calculus, geometry, statistics, physics, or chemistry',
            eduQuestionType: [
                'Word Problem',
                'Algebraic Equation',
                'Calculus Optimization',
                'Physics Kinematics',
                'Chemistry Stoichiometry',
            ],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Paste any algebra, calculus, geometry, statistics, physics, or chemistry word problem to see identified givens, target unknowns, numbered equation steps, and a final verification check without signing up."
            widget={<WordProblemSolverWidget />}
            upsellProps={{
                hookBadge: 'STEM exam solver',
                heading: 'Solving word problems directly inside MyLab, WebAssign, or DeltaMath?',
            }}
            educationalProps={{
                howItWorksTitle: 'How to break down any STEM word problem',
                overviewParagraphs: [
                    'Most errors on word problems happen during translation rather than arithmetic. Students often know the quadratic formula or kinematic equations yet lose points because a phrase like "two hours later" or "without a fence along the river" was translated with the wrong sign or boundary condition.',
                    'This solver mirrors the Polya four-step problem-solving framework used in college math and physics courses. It separates known quantities from unknowns before writing an equation, shows each manipulation in sequence, and checks units and constraints against the original wording.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Extract givens & unknowns',
                        detail: 'Paste the full prompt with units and choose the closest subject. The parser lists every known value and defines the variable you need to solve for.',
                    },
                    {
                        title: 'Translate into equations',
                        detail: 'Review the governing relation (such as distance = rate × time, derivative = 0 for extrema, or F = ma) alongside numbered algebraic steps.',
                    },
                    {
                        title: 'Verify units & constraints',
                        detail: 'Check the back-substitution section to confirm the answer satisfies every condition and matches the rounding or unit format your LMS expects.',
                    },
                ],
                formulas: [
                    {
                        name: 'Uniform Rate & Catch-Up Model',
                        expression: 'd = r × t   |   r₁(t + Δt) = r₂t',
                        explanation:
                            'When two objects travel the same distance with a head start Δt, set their distance expressions equal using consistent time and speed units.',
                        variables: [
                            { symbol: 'r₁, r₂', meaning: 'Constant speeds in matching units (mph or m/s)' },
                            { symbol: 'Δt', meaning: 'Head-start duration of the first object' },
                            { symbol: 't', meaning: 'Elapsed travel time after the second object starts' },
                        ],
                    },
                    {
                        name: 'Constrained Optimization Setup',
                        expression: 'Constraint: g(x, y) = C   →   Objective: f(x)   →   f′(x) = 0',
                        explanation:
                            'Solve the perimeter or volume constraint for one variable, substitute it into the quantity being maximized or minimized, and test critical points plus endpoints.',
                        variables: [
                            { symbol: 'g(x, y)', meaning: 'Fixed resource equation (fencing, material, cost)' },
                            { symbol: 'f′(x) = 0', meaning: 'First-derivative test for local extrema' },
                        ],
                    },
                ],
                referenceTable: {
                    title: 'Common word-problem phrases and mathematical translations',
                    headers: ['English phrase', 'Math meaning', 'Typical subject', 'Unit check'],
                    rows: [
                        ['"Starts from rest"', 'Initial velocity v₀ = 0', 'Physics kinematics', 'm/s'],
                        ['"At most" / "no more than"', 'Inequality ≤', 'Algebra / Stats', 'Matches target quantity'],
                        ['"Rate of change of..."', 'First derivative dy/dt', 'Calculus', 'Output unit / time'],
                        ['"Limiting reactant"', 'Smallest mole ratio', 'Chemistry', 'mol → g conversion'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Pearson MyLab & WebAssign',
                        steps: [
                            'Copy the problem text and note whether the answer box specifies rounding (for example, two decimal places or exact fraction).',
                            'Paste the text here and select the matching subject so unit conversions are shown explicitly.',
                            'Compare the verification check against your LMS tolerances before submitting.',
                        ],
                    },
                    {
                        lmsName: 'DeltaMath & WeBWorK',
                        steps: [
                            'Include any interval restrictions (such as t > 0 or x in [0, 10]) when pasting the prompt.',
                            'Use the step-by-step equations to confirm whether your LMS expects a simplified radical, exact fraction, or decimal.',
                            'Check signs on negative rates, deceleration, or downward displacement.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'Algebra catch-up distance problem',
                        scenario: 'Train A leaves at 9:00 AM at 60 mph; Train B leaves at 10:00 AM at 80 mph.',
                        inputs: ['r₁ = 60 mph', 'r₂ = 80 mph', 'Head start Δt = 1 hour'],
                        result: '1:00 PM (3 hours after Train B departs)',
                        walkthrough:
                            'Set 60(t + 1) = 80t → 60t + 60 = 80t → 20t = 60 → t = 3 hours. Adding 3 hours to 10:00 AM gives 1:00 PM at 240 miles from Chicago.',
                    },
                    {
                        title: 'Calculus river-border fence optimization',
                        scenario: 'Enclose a rectangular pasture along a straight river using 240 m of fencing.',
                        inputs: ['2x + y = 240', 'Area A = x · y'],
                        result: '60 m × 120 m (max area = 7,200 m²)',
                        walkthrough:
                            'Substitute y = 240 − 2x into A(x) = 240x − 2x². Setting A′(x) = 240 − 4x = 0 gives x = 60 m and y = 120 m, with A″(x) = −4 < 0 confirming a maximum.',
                    },
                ],
                faqs: FAQS,
                relatedTools,
                relatedLinks: tool.relatedPlatformHrefs.map((href) => ({
                    href,
                    label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
                })),
            }}
        />
    );
}
