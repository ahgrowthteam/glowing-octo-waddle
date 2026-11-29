import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type {
    ToolFaqItem,
    ToolFormula,
    ToolLmsStepGroup,
    ToolReferenceTable,
    ToolWorkedExample,
} from '@/components/tools/ToolEducationalContent';
import { KMapSolverWidget } from '@/components/tools/widgets/stem/KMapSolverWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'k-map-solver';
const maybeTool = getToolBySlug(SLUG);
if (!maybeTool) {
    throw new Error(`Missing tool definition for slug "${SLUG}"`);
}
const tool: ToolDefinition = maybeTool;

const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'K-Map Solver (2–6 Variables, SOP & POS) | ExamGhost';
const PAGE_DESCRIPTION =
    'Enter minterms and don’t-cares for 2 to 6 variables to generate minimized SOP and POS Boolean expressions with grouped K-map cubes and Verilog export.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
});

const HOW_IT_WORKS_STEPS = [
    {
        title: 'Choose 2 to 6 variables and input mode',
        detail:
            'Click Gray-code cells directly to toggle 0, 1, and X (don’t-care), paste comma-separated minterm/don’t-care lists, or enter an algebraic Boolean formula.',
    },
    {
        title: 'Minimize with Quine–McCluskey and Branch-and-Bound',
        detail:
            'The solver finds all prime implicants, isolates essential prime implicants (EPIs), applies row/column dominance, and solves cyclic cores exactly.',
    },
    {
        title: 'Inspect color-coded cubes and copy SOP or POS',
        detail:
            'Toggle between Sum of Products (SOP) and Product of Sums (POS), click any implicant group to isolate its Gray-code cells, and copy ASCII or LaTeX output.',
    },
];

const OVERVIEW_PARAGRAPHS = [
    'Karnaugh maps (K-maps) turn Boolean minimization from error-prone algebraic factoring into visual rectangle grouping. By ordering rows and columns in Gray code (00, 01, 11, 10), every adjacent cell (including edges that wrap around top-to-bottom, left-to-right, and across 5- or 6-variable planes) differs in exactly one input bit.',
    'Drawing 5- and 6-variable K-maps by hand is notoriously tricky because prime implicants can span two or four parallel 4×4 planes simultaneously. This solver renders 5-variable functions as two side-by-side planes (A = 0 and A = 1) and 6-variable functions as a 2×2 Gray grid of four planes (AB = 00, 01, 10, 11), while backing every grouping with an exact Quine–McCluskey engine plus dominance reduction and Branch-and-Bound exact cover.',
    'Both Sum of Products (SOP) and Product of Sums (POS) forms are computed simultaneously. For SOP, the solver covers every 1-cell using 1s and optional don’t-care X-cells; for POS, it covers every 0-cell using 0s and X-cells and applies De Morgan’s Law to emit clean sum terms. Clicking any implicant pill highlights every cell inside that cube across all planes.',
];

const FORMULAS: ToolFormula[] = [
    {
        name: 'Power-of-Two Cube Size vs. Eliminated Literals',
        expression: 'Group size = 2^k cells  =>  k variables eliminated, (n - k) literals kept',
        explanation:
            'In an n-variable K-map, every valid rectangular or cross-plane grouping must contain 2^k cells (1, 2, 4, 8, 16, 32, or 64) where k variables take both 0 and 1 values inside the cube.',
        variables: [
            { symbol: 'n', meaning: 'Total number of Boolean input variables (2 to 6)' },
            { symbol: 'k', meaning: 'Number of variables eliminated by the prime implicant' },
        ],
    },
    {
        name: 'De Morgan Duality for POS Minimization',
        expression: "F = Product of (sum terms from 0-cubes)\nExample: 0-cube A=1, C=0  =>  SOP of F' has AC'  =>  POS factor is (A' + C)",
        explanation:
            'Grouping 0-cells (with don’t-cares) finds minimal product terms for F complement. Applying De Morgan’s theorem negates every literal and flips AND into OR.',
        variables: [
            { symbol: 'SOP', meaning: 'Groups 1-cells (minterms) with optional X cells into OR of AND terms' },
            { symbol: 'POS', meaning: 'Groups 0-cells (maxterms) with optional X cells into AND of OR terms' },
        ],
    },
];

const REFERENCE_TABLE: ToolReferenceTable = {
    title: 'K-Map geometry by variable count (2 to 6 variables)',
    caption: 'How Gray-code rows, columns, and multi-plane layers are arranged.',
    headers: ['Variables', 'Total Cells', 'Plane Layout', 'Row / Col Labels'],
    rows: [
        ['2 (A, B)', '4', '1 grid (2 × 2)', 'Rows: A (0,1) · Cols: B (0,1)'],
        ['3 (A, B, C)', '8', '1 grid (2 × 4)', 'Rows: A (0,1) · Cols: BC (00,01,11,10)'],
        ['4 (A, B, C, D)', '16', '1 grid (4 × 4)', 'Rows: AB (00,01,11,10) · Cols: CD (00,01,11,10)'],
        ['5 (A..E)', '32', '2 side-by-side grids (4 × 4)', 'Planes: A=0, A=1 · Rows: BC · Cols: DE'],
        ['6 (A..F)', '64', '2 × 2 Gray grid of 4 planes (4 × 4)', 'Planes: AB (00,01,10,11) · Rows: CD · Cols: EF'],
    ],
};

const LMS_STEPS: ToolLmsStepGroup[] = [
    {
        lmsName: 'zyBooks Digital Design & Logic Lab',
        steps: [
            'Select the matching variable count (typically 3 or 4 variables in intro digital logic, or 5–6 in computer architecture).',
            'Switch to the Minterm / Don’t-Care Lists tab to paste Σm(...) and d(...) indices directly from your zyBooks prompt.',
            'Click each implicant badge (marked EPI when essential) to verify which cells form wrap-around quads or octets before entering your minimized expression.',
        ],
    },
    {
        lmsName: 'Gradescope Verilog & Circuit Homework',
        steps: [
            'Use the Boolean Expression input tab with digital-logic shorthand like A\'B\'D\' + B\'C + CD (note that T and F work normally as variables E and F in K-Map mode).',
            'Compare the SOP and POS outputs to pick whichever form needs fewer gates or matches NAND-NAND / NOR-NOR implementation constraints.',
        ],
    },
];

const WORKED_EXAMPLES: ToolWorkedExample[] = [
    {
        title: '4-Variable BCD 7-Segment Display (with Don’t-Cares)',
        scenario: 'Simplify segment "a" for BCD digits 0–9 where invalid codes 10–15 are don’t-cares.',
        inputs: ['Variables: 4 (A, B, C, D)', 'Minterms: 0, 2, 3, 5, 6, 7, 8, 9', "Don't-cares: 10, 11, 12, 13, 14, 15"],
        result: "SOP: A + C + BD + B'D' (4 terms, 6 literals)",
        walkthrough:
            'Using the six don’t-care cells in rows AB = 10 and 11 expands the bottom two rows into an 8-cell octet for A, and expands cells 2, 3, 6, 7, 10, 11, 14, 15 into an octet for C. Remaining minterms 5 and 0/8 pair with don’t-cares into quads BD and B\'D\'.',
    },
    {
        title: '6-Variable Cross-Plane Cube Simplification',
        scenario: 'Minimize a 6-variable function across all four 4×4 planes (AB = 00, 01, 10, 11).',
        inputs: ['Variables: 6 (A..F)', 'Minterms: 0, 1, 4, 5, 16, 17, 20, 21, 32, 33, 36, 37, 48, 49, 52, 53', "Don't-cares: 2, 18, 34, 50"],
        result: "SOP: C'E' (1 term, 2 literals)",
        walkthrough:
            'Because the same 4-cell pattern repeats in identical coordinates across all four planes, variables A and B are eliminated alongside D and F, collapsing 16 minterms into a single 16-cell cube C\'E\'.',
    },
];

const FAQS: ToolFaqItem[] = [
    {
        q: 'How do 5-variable and 6-variable K-maps work?',
        a: 'A 5-variable K-map splits into two stacked 4×4 planes (A = 0 and A = 1). A 6-variable K-map arranges four 4×4 planes in a 2×2 Gray layout (AB = 00, 01, 10, 11). Cells at the exact same row and column across adjacent planes are logically adjacent and can be grouped together.',
    },
    {
        q: 'What does an Essential Prime Implicant (EPI) badge mean?',
        a: 'An Essential Prime Implicant is a maximal grouping that covers at least one required 1-cell (in SOP) or 0-cell (in POS) that no other prime implicant can reach. Every minimal expression must include all EPIs.',
    },
    {
        q: 'How are don’t-care (X) cells treated during minimization?',
        a: 'Don’t-care cells may be included inside a grouping if doing so creates a larger power-of-two cube and eliminates extra literals, or skipped completely if they are not needed. They never force an extra group on their own.',
    },
    {
        q: 'Why can multiple valid minimal K-map answers exist?',
        a: 'When non-essential prime implicants overlap symmetrically (a cyclic core), two different selections can achieve the exact same minimum number of terms and literals. Both expressions evaluate to the identical truth table.',
    },
    {
        q: 'Does the K-Map Solver handle variables E and F in algebraic input?',
        a: 'Yes. Unlike propositional truth tables where T and F denote True and False, the K-Map expression parser treats all letters A through F as Boolean variables and supports implicit multiplication such as A\'B + AB\'.',
    },
];

export default function KMapSolverPage() {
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
            'Interactive 2 to 6 variable Gray-code Karnaugh map grids (up to 4 planes)',
            'Exact Quine–McCluskey minimization with EPI, dominance reduction, and Branch-and-Bound cover',
            'Simultaneous SOP and POS (De Morgan) output in ASCII, Unicode, and LaTeX',
            'Click-to-toggle 0/1/X cells, minterm/don’t-care list import, and Boolean expression import',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        mathSolver: {
            mathExpressionInput: "m(0,2,3,5,6,7,8,9) + d(10,11,12,13,14,15)",
            eduQuestionType: ['Digital Logic', 'Karnaugh Map Simplification', 'Boolean Algebra'],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Simplify 2 to 6 variable Boolean functions with interactive Gray-code Karnaugh map planes, don’t-care (X) support, color-coded prime implicants, and exact SOP/POS expressions."
            widget={<KMapSolverWidget />}
            upsellProps={{
                hookBadge: 'Screenshot solver',
                heading: 'Designing combinational circuits in zyBooks or Gradescope?',
                description:
                    'ExamGhost is an AI Chrome extension and screenshot solver that answers quiz and homework questions on the page, with an explanation. Capture logic diagrams and state tables directly on the page with 5 free solves/day, no card.',
            }}
            educationalProps={{
                howItWorksTitle: 'How to simplify Boolean functions with a K-Map',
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
