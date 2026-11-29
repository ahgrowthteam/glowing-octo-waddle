import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type {
    ToolFaqItem,
    ToolFormula,
    ToolLmsStepGroup,
    ToolReferenceTable,
    ToolWorkedExample,
} from '@/components/tools/ToolEducationalContent';
import { SigFigWidget } from '@/components/tools/widgets/stem/SigFigWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'sig-fig-calculator';
const maybeTool = getToolBySlug(SLUG);
if (!maybeTool) {
    throw new Error(`Missing tool definition for slug "${SLUG}"`);
}
const tool: ToolDefinition = maybeTool;

const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'Significant Figures (Sig Fig) Calculator | ExamGhost';
const PAGE_DESCRIPTION =
    'Count significant figures, apply addition and multiplication rounding rules, and format scientific notation including lowercase e for WebAssign online.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
});

const HOW_IT_WORKS_STEPS = [
    {
        title: 'Choose inspect, arithmetic, or expression mode',
        detail:
            'Inspect a single measurement to see which digits count, compute binary operations with exact-constant toggles, or chain multi-step expressions with parentheses.',
    },
    {
        title: 'Pick half-up or half-to-even rounding',
        detail:
            'WebAssign and general chemistry courses usually expect half-up rounding, while NIST metrology labs often require round-half-to-even.',
    },
    {
        title: 'Copy WebAssign lowercase e notation or LaTeX',
        detail:
            'Copy 1.23e-4 directly into online homework boxes or grab the formatted × 10ⁿ and LaTeX strings for lab reports.',
    },
];

const OVERVIEW_PARAGRAPHS = [
    'Significant figures communicate how precisely a laboratory balance, burette, or digital sensor measured a physical quantity. Online homework platforms such as WebAssign, MasteringChemistry, ALEKS, and WileyPLUS reject numerically close answers when the submitted digit count violates measurement precision rules, even if your underlying algebra was completely right.',
    'This calculator represents every input as an exact scaled base-10 integer using arbitrary-precision arithmetic rather than binary IEEE-754 floating-point numbers. That guarantees exact tie-breaking on halfway cases like 1.005 or 2.5e-3 without binary rounding drift, and preserves exact decimal place alignment when combining scientific notation values such as 1.23e-4 + 4.5e-5.',
    'In multi-step expressions, the engine follows IUPAC and Zumdahl textbook convention: it carries full unrounded precision between intermediate operations, tracks the limiting significant figures or decimal position through each AST node, and rounds only once at the final reported answer. Whenever plain decimal notation cannot show the required precision unambiguously (such as rounding 99.9 to two significant figures), the calculator flags the ambiguity and highlights lowercase e scientific notation.',
];

const FORMULAS: ToolFormula[] = [
    {
        name: 'Addition & Subtraction Precision Rule (Fewest Decimal Places)',
        expression: 'L_result = max(L_a, L_b)\nwhere L_x = power of 10 of the least significant digit in x',
        explanation:
            'When adding or subtracting measurements, align numbers by place value and round the result to the coarsest least-significant power of ten among the measured operands. Exact conversion factors are ignored when determining L_result.',
        variables: [
            { symbol: 'L_a, L_b', meaning: 'Exponent of 10 of the rightmost significant digit in each term' },
            { symbol: 'L_result', meaning: 'Exponent of 10 where the final sum or difference must be rounded' },
        ],
    },
    {
        name: 'Multiplication & Division Rule (Fewest Significant Figures)',
        expression: 'SF_result = min(SF_a, SF_b)\nwith SF_exact = infinity for defined constants',
        explanation:
            'When multiplying or dividing, count significant figures in every measured operand and round the product or quotient to the smallest count. Defined integers such as 2 in a radius-to-diameter formula carry infinite significant figures.',
        variables: [
            { symbol: 'SF_a, SF_b', meaning: 'Count of significant digits in each measured factor' },
            { symbol: 'SF_exact', meaning: 'Infinite precision assigned when Exact (∞) is checked' },
        ],
    },
];

const REFERENCE_TABLE: ToolReferenceTable = {
    title: 'Significant figures digit classification rules',
    caption: 'How each zero and non-zero digit is counted across standard and scientific notation.',
    headers: ['Digit Category', 'Example', 'Sig Figs', 'Why It Counts (or Skips)'],
    rows: [
        ['Non-zero digits (1–9)', '42.85', '4', 'Every non-zero digit is always significant.'],
        ['Captive zeros (between non-zeros)', '0.004050', '4 (4, 0, 5, 0)', 'Zeros trapped between non-zero digits represent measured certainty.'],
        ['Leading zeros (left of first non-zero)', '0.004050', 'Leading zeros skipped', 'Zeros before the 4 only locate the decimal point.'],
        ['Trailing zeros after a decimal point', '0.0480', '3 (4, 8, 0)', 'A trailing zero written after a decimal point indicates measured precision.'],
        ['Trailing zeros without a decimal point', '1200 vs 1200.', '2 vs 4', 'Without a decimal point or e-notation, trailing zeros are placeholders.'],
        ['Scientific e-notation', '1.20e3', '3 (1, 2, 0)', 'All digits in the mantissa before e are explicitly significant.'],
    ],
};

const LMS_STEPS: ToolLmsStepGroup[] = [
    {
        lmsName: 'Cengage WebAssign & MasteringChemistry',
        steps: [
            'Check the homework prompt for a specific tolerance or explicit significant-figure requirement (typically 3 sig figs unless lab data dictates otherwise).',
            'Use lowercase e notation (for example 1.68e-4) instead of typing × 10^-4 when an input box expects plain ASCII.',
            'Watch out for trailing-zero integers such as 100 vs 1.0e2: WebAssign parses 1.0e2 unambiguously as 2 significant figures.',
        ],
    },
    {
        lmsName: 'ALEKS & WileyPLUS',
        steps: [
            'During multi-step stoichiometry or titration problems, keep at least two extra guard digits in intermediate steps before rounding once at the end.',
            'Use the Multi-Step Expression tab here to verify intermediate unrounded values alongside the final rounded entry.',
            'Toggle Exact (∞) whenever multiplying by stoichiometric coefficients, Avogadro scaling integers, or exact unit definitions like 1000 mL/L.',
        ],
    },
];

const WORKED_EXAMPLES: ToolWorkedExample[] = [
    {
        title: 'Titration Molarity Product (Scientific Notation)',
        scenario: 'Multiply a measured concentration in e-notation by a burette volume in liters.',
        inputs: ['First value: 2.54e-2 (3 sig figs)', 'Operation: ×', 'Second value: 0.0480 (3 sig figs)'],
        result: '0.00122 (WebAssign: 1.22e-3)',
        walkthrough:
            'The unrounded product is 0.0012192. Both measurements have 3 significant figures, so we round at the third significant digit (1, 2, 1 followed by 9) to obtain 0.00122, or 1.22e-3.',
    },
    {
        title: 'Mixed Scientific Notation Addition',
        scenario: 'Add two small mass differences given at different powers of ten.',
        inputs: ['First value: 1.23e-4 (least sig place 10⁻⁶)', 'Operation: +', 'Second value: 4.5e-5 (least sig place 10⁻⁶)'],
        result: '0.000168 (WebAssign: 1.68e-4)',
        walkthrough:
            'Writing both numbers at 10⁻⁶ precision gives 123 × 10⁻⁶ + 45 × 10⁻⁶ = 168 × 10⁻⁶ = 1.68e-4. Both operands end at the millionths place, so the sum keeps 3 significant figures.',
    },
];

const FAQS: ToolFaqItem[] = [
    {
        q: 'How does WebAssign scientific notation (lowercase e) work?',
        a: 'WebAssign, MasteringChemistry, and most STEM grading engines accept lowercase e to represent × 10ⁿ, such as 1.23e-4 for 1.23 × 10⁻⁴ or 1.0e2 for 1.0 × 10². Every digit written before the e is treated as significant, which removes trailing-zero ambiguity.',
    },
    {
        q: 'Why does 1200 have 2 significant figures while 1200. has 4?',
        a: 'In 1200 without a decimal point, the two trailing zeros act as place-value holders and are treated as not significant under standard textbook convention. Adding a trailing decimal point (1200.) or writing 1.200e3 explicitly marks those trailing zeros as measured.',
    },
    {
        q: 'When should I use half-up vs. half-to-even rounding?',
        a: 'General chemistry and introductory physics homework platforms almost always use half-up rounding (round ties like 1.005 away from zero to 1.01). Analytical chemistry, engineering statistics, and NIST standards often specify half-to-even (bankers rounding, where 1.005 rounds to 1.00) to avoid systematic upward bias.',
    },
    {
        q: 'Should I round after every intermediate step in a multi-step calculation?',
        a: 'No. Rounding intermediate answers introduces cumulative rounding error. Keep full precision (or at least two extra guard digits) between steps, track the effective significant figures or decimal position at each step, and round once at the final answer.',
    },
    {
        q: 'How do exact numbers like π or conversion integers affect significant figures?',
        a: 'Defined constants (such as 12 inches per foot, 100 cm per meter, or integer stoichiometric coefficients) have infinite significant figures and never limit the precision of a calculated result. Check the Exact (∞) box next to any exact operand in arithmetic mode.',
    },
];

export default function SigFigCalculatorPage() {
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
            'Exact BigInt base-10 significant figure counter and digit-role breakdown',
            'Addition, subtraction, multiplication, division, and parenthesized multi-step expressions',
            'WebAssign-ready lowercase e scientific notation and LaTeX copy',
            'Half-up and half-to-even (NIST) tie-breaking modes with ambiguity warnings',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        mathSolver: {
            mathExpressionInput: '2.54e-2 * 0.0480',
            eduQuestionType: ['Significant Figures', 'Scientific Notation Rounding'],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Count significant figures, apply addition/subtraction decimal-place and multiplication/division precision rules, and copy WebAssign-ready lowercase e scientific notation (1.23e-4) in your browser."
            widget={<SigFigWidget />}
            upsellProps={{
                hookBadge: 'In-page homework solver',
                heading: 'Checking sig figs inside WebAssign or MasteringChemistry?',
                description:
                    'ExamGhost is an AI Chrome extension and screenshot solver that answers quiz and homework questions on the page, with an explanation. Check formulas, chemistry setups, and unit conversions right on the page with 5 free solves/day, no card.',
            }}
            educationalProps={{
                howItWorksTitle: 'How to count and round significant figures',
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
