import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type {
    ToolFaqItem,
    ToolFormula,
    ToolLmsStepGroup,
    ToolReferenceTable,
    ToolWorkedExample,
} from '@/components/tools/ToolEducationalContent';
import { RrefMatrixWidget } from '@/components/tools/widgets/stem/RrefMatrixWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'rref-matrix-calculator';
const maybeTool = getToolBySlug(SLUG);
if (!maybeTool) {
    throw new Error(`Missing tool definition for slug "${SLUG}"`);
}
const tool: ToolDefinition = maybeTool;

const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'RREF Matrix Calculator (Exact Fractions) | ExamGhost';
const PAGE_DESCRIPTION =
    'Solve augmented matrices to Reduced Row Echelon Form (RREF) with exact rational fractions, step-by-step Gauss-Jordan row operations, and LaTeX export.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
});

const HOW_IT_WORKS_STEPS = [
    {
        title: 'Set matrix size or paste CSV / LaTeX',
        detail:
            'Adjust rows (1–8) and columns (1–9), or paste rows directly from CSV, Python lists, or a LaTeX bmatrix. Enter integers, decimals like 0.25, or exact fractions like -3/7.',
    },
    {
        title: 'Inspect exact rational Gauss–Jordan steps',
        detail:
            'Every row swap, pivot scaling, and elimination step runs in exact BigInt fraction arithmetic, avoiding floating-point 0.99999998 drift.',
    },
    {
        title: 'Read parametric solutions and copy LaTeX',
        detail:
            'View rank, nullity, pivot columns, unique or parametric free-variable equations, and copy the reduced matrix as LaTeX bmatrix or pmatrix.',
    },
];

const OVERVIEW_PARAGRAPHS = [
    'Reduced Row Echelon Form (RREF) is the canonical endpoint of Gauss–Jordan elimination in linear algebra. Unlike basic Row Echelon Form (REF), which only clears entries below each leading pivot and leaves multiple valid forms, the RREF of any matrix is mathematically unique: every leading entry equals 1, is the only non-zero value in its column, and sits strictly to the right of pivots above it.',
    'Because standard calculators convert fractions into 64-bit binary floats, multi-step row elimination can produce phantom non-zero entries like 1.11e-16 that falsely change a rank or turn an inconsistent system into a fake solution. This solver performs every addition, subtraction, multiplication, and division using reduced arbitrary-precision BigInt fractions (num/den), keeping every step 100% exact.',
    'When Augmented [A | b] mode is active, the calculator automatically distinguishes between the full augmented rank and the coefficient rank, checks for a pivot in the rightmost column to detect inconsistent systems, and expresses infinite-solution sets in clean parametric form using free variables.',
];

const FORMULAS: ToolFormula[] = [
    {
        name: 'Elementary Row Operations (Invertible Steps)',
        expression: '1. Swap:      R_i <-> R_j\n2. Scale:     R_i <- c * R_i   (c != 0)\n3. Eliminate: R_k <- R_k - m * R_i',
        explanation:
            'All three Gauss–Jordan operations preserve the row space and the solution set of the linear system Ax = b.',
        variables: [
            { symbol: 'R_i, R_k', meaning: '1-based row indices in the matrix' },
            { symbol: 'c, m', meaning: 'Exact non-zero rational scalar multipliers' },
        ],
    },
    {
        name: 'Rank–Nullity Theorem',
        expression: 'rank(A) + nullity(A) = n',
        explanation:
            'For an m × n coefficient matrix A, the number of pivot columns (rank) plus the number of free variable columns (nullity) always equals the total number of variables n.',
        variables: [
            { symbol: 'rank(A)', meaning: 'Number of leading 1 pivots in the coefficient columns' },
            { symbol: 'nullity(A)', meaning: 'Dimension of the null space (count of free variables)' },
            { symbol: 'n', meaning: 'Total number of variable columns' },
        ],
    },
];

const REFERENCE_TABLE: ToolReferenceTable = {
    title: 'Interpreting the RREF of an augmented matrix [A | b]',
    caption: 'How pivot locations in the final RREF classify any linear system.',
    headers: ['RREF Condition', 'System Status', 'Solution Structure', 'Example Row'],
    rows: [
        ['Pivot in last column (b)', 'Inconsistent', 'No solution exists (0 = 1 contradiction)', '[ 0  0  0 | 1 ]'],
        ['No pivot in b, freeCols = 0', 'Unique solution', 'Each variable equals one exact scalar value', '[ 1  0 | 2 ], [ 0  1 | -1 ]'],
        ['No pivot in b, freeCols > 0', 'Infinite solutions', 'Parametric equations in terms of free variables', '[ 1  2  0 | 3 ] -> x₁ = 3 - 2x₂'],
        ['All rows zero except pivots', 'rank(A) = pivot count', 'Rank counts independent equations; nullity counts free parameters', 'rank + nullity = numVars'],
    ],
};

const LMS_STEPS: ToolLmsStepGroup[] = [
    {
        lmsName: 'WeBWorK & MyLab Math',
        steps: [
            'Keep Augmented [A | b] checked when solving systems like Ax = b, or uncheck it when computing the rank or null space of a standalone matrix A.',
            'Enter exact fractions such as -3/7 or decimals like 0.25 directly into cells; WeBWorK grades exact fractions strictly rather than rounded decimals.',
            'For infinite-solution problems that ask for vector parametric form, read the free-variable expressions directly from the Linear System Solution panel.',
        ],
    },
    {
        lmsName: 'DeltaMath & Gradescope Proofs',
        steps: [
            'Expand the step-by-step row operations accordion to verify every intermediate elementary row operation (swap, scale, eliminate) in order.',
            'Use Copy LaTeX with bmatrix or pmatrix selected to paste clean, properly aligned augmented arrays into written Gradescope homework PDFs.',
        ],
    },
];

const WORKED_EXAMPLES: ToolWorkedExample[] = [
    {
        title: '3×4 Linear System with a Unique Solution',
        scenario: 'Solve 2x₁ + x₂ - x₃ = 8, -3x₁ - x₂ + 2x₃ = -11, -2x₁ + x₂ + 2x₃ = -3.',
        inputs: ['Row 1: [2, 1, -1 | 8]', 'Row 2: [-3, -1, 2 | -11]', 'Row 3: [-2, 1, 2 | -3]'],
        result: 'x₁ = 2, x₂ = 3, x₃ = -1 (Rank 3, Nullity 0)',
        walkthrough:
            'Scaling Row 1 by 1/2 yields leading 1 in column 1. Eliminating column 1 in Rows 2 and 3, pivoting on column 2, and back-eliminating upward produces the 3×3 identity on the left and [2, 3, -1] in the augmented column.',
    },
    {
        title: 'Parametric System with a Free Variable',
        scenario: 'Solve x₁ + 2x₂ - x₃ = 3, 2x₁ + 4x₂ + x₃ = 9, 3x₁ + 6x₂ = 12.',
        inputs: ['Row 1: [1, 2, -1 | 3]', 'Row 2: [2, 4, 1 | 9]', 'Row 3: [3, 6, 0 | 12]'],
        result: 'x₁ = 4 - 2x₂, x₂ is free (∈ ℝ), x₃ = 1',
        walkthrough:
            'Eliminating column 1 zeros out column 2 in Rows 2 and 3 simultaneously, revealing Row 3 as a linear combination of Rows 1 and 2. Pivots land in columns 1 and 3 so x₂ remains free.',
    },
];

const FAQS: ToolFaqItem[] = [
    {
        q: 'What is the difference between REF and RREF?',
        a: 'In Row Echelon Form (REF), entries below each pivot are zero and pivots can be any non-zero number, so one matrix has infinitely many valid REFs. In Reduced Row Echelon Form (RREF), every pivot is scaled to 1 and all entries both above and below every pivot are zero, yielding one unique matrix.',
    },
    {
        q: 'Can I enter fractions and decimals together in the matrix?',
        a: 'Yes. Every cell parser accepts integers (-5), exact fractions (-3/7), decimals (0.25), and scientific notation (1.5e-2), converting all entries to exact reduced fractions before row reduction begins.',
    },
    {
        q: 'How do I tell if a linear system has no solution from RREF?',
        a: 'In an augmented matrix [A | b], if any row reduces to [0 0 ... 0 | 1] (a leading 1 pivot in the rightmost column), the system represents the contradiction 0 = 1 and has no solution.',
    },
    {
        q: 'What matrix dimensions are supported?',
        a: 'You can size matrices up to 8 rows by 9 columns, which covers up to 8-variable augmented linear systems in standard linear algebra coursework.',
    },
    {
        q: 'How do I paste a matrix from LaTeX, MATLAB, or CSV?',
        a: 'Click Paste CSV / LaTeX above the grid and paste comma-separated rows, space-separated numbers, Python nested brackets [[1,2],[3,4]], or a LaTeX \\begin{bmatrix}...\\end{bmatrix} block. The parser strips brackets and headers automatically.',
    },
];

export default function RrefMatrixCalculatorPage() {
    const relatedTools = tool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is ToolDefinition => Boolean(t));

    const relatedLinks = tool.relatedPlatformHrefs.map((href) => ({
        label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
        href,
    }));

    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'Exact BigInt rational Gauss–Jordan elimination with zero floating-point rounding drift',
            'Step-by-step row operation snapshots (swap, scale, eliminate) in Unicode and LaTeX',
            'Automatic rank, nullity, pivot columns, and parametric free-variable solutions',
            'CSV, Python nested list, and LaTeX matrix paste-import plus bmatrix/pmatrix LaTeX export',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        mathSolver: {
            mathExpressionInput: '[[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]]',
            eduQuestionType: ['Linear Algebra', 'Gaussian Elimination', 'System of Linear Equations'],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Compute Reduced Row Echelon Form (RREF) with exact BigInt fractions, step-by-step Gauss–Jordan row operations, rank and nullity analysis, parametric solutions, and copyable LaTeX output."
            widget={<RrefMatrixWidget />}
            upsellProps={{
                hookBadge: 'Math & equation solver',
                heading: 'Solving linear algebra sets inside WeBWorK or DeltaMath?',
                description:
                    'ExamGhost is an AI Chrome extension and screenshot solver that answers quiz and homework questions on the page, with an explanation. Review matrix reductions, eigenvalues, and vector spaces right on your tab with 5 free solves/day, no card.',
            }}
            educationalProps={{
                howItWorksTitle: 'How Gauss–Jordan RREF calculation works',
                howItWorksSteps: HOW_IT_WORKS_STEPS,
                overviewParagraphs: OVERVIEW_PARAGRAPHS,
                formulas: FORMULAS,
                referenceTable: REFERENCE_TABLE,
                lmsSteps: LMS_STEPS,
                workedExamples: WORKED_EXAMPLES,
                faqs: FAQS,
                relatedTools,
                relatedLinks,
            }}
        />
    );
}
