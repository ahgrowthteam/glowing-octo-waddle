import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type {
    ToolFaqItem,
    ToolFormula,
    ToolLmsStepGroup,
    ToolReferenceTable,
    ToolWorkedExample,
} from '@/components/tools/ToolEducationalContent';
import { TruthTableWidget } from '@/components/tools/widgets/stem/TruthTableWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'truth-table-generator';
const maybeTool = getToolBySlug(SLUG);
if (!maybeTool) {
    throw new Error(`Missing tool definition for slug "${SLUG}"`);
}
const tool: ToolDefinition = maybeTool;

const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'Boolean Truth Table Generator (With Steps) | ExamGhost';
const PAGE_DESCRIPTION =
    'Evaluate propositional logic and Boolean expressions into complete truth tables with sub-expression columns, SOP minterms, and copyable LaTeX output.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
});

const HOW_IT_WORKS_STEPS = [
    {
        title: 'Type or tap a propositional logic formula',
        detail:
            'Enter variables with ASCII (&, |, ->, <->, !) or use the one-click operator keypad (¬, ∧, ∨, ⊕, →, ↔, ↑, ↓). Supports up to 6 variables (64 rows).',
    },
    {
        title: 'Inspect every sub-expression column',
        detail:
            'Toggle intermediate columns on or off, switch between T/F and 1/0 cell notation, and view headers in Unicode or LaTeX syntax.',
    },
    {
        title: 'Export LaTeX or send minterms to the K-Map Solver',
        detail:
            'Copy the generated LaTeX array table, inspect Σm minterms and ΠM maxterms, or open the function directly in our 2–6 variable K-Map Solver.',
    },
];

const OVERVIEW_PARAGRAPHS = [
    'Discrete mathematics, computer architecture, and philosophy courses rely on truth tables to verify logical equivalences, check argument validity (such as Modus Ponens and De Morgan laws), and derive canonical Sum-of-Products (SOP) or Product-of-Sums (POS) circuits. Building a 3- or 4-variable table by hand is tedious and prone to column-order mistakes.',
    'This generator parses your expression into an abstract syntax tree (AST) following standard logical operator precedence: postfix prime and prefix negation bind tightest, followed by conjunction (AND/NAND), exclusive disjunction (XOR/XNOR), disjunction (OR/NOR), right-associative implication (IMPLIES), and biconditional equivalence (IFF). Because implication is parsed right-associatively, P -> Q -> R evaluates as P -> (Q -> R) rather than (P -> Q) -> R.',
    'In addition to classifying every formula as a tautology, contradiction, or contingency, the engine lists exact binary minterm indices Σm(...) and maxterm indices ΠM(...), formats canonical SOP/POS expansions, and exports a ready-to-compile LaTeX \\begin{array} block for Gradescope or Overleaf submissions.',
];

const FORMULAS: ToolFormula[] = [
    {
        name: 'Implication & Biconditional Equivalence Identities',
        expression: 'P -> Q   <=>   !P | Q\nP <-> Q  <=>   (P -> Q) & (Q -> P)  <=>  (P & Q) | (!P & !Q)',
        explanation:
            'An implication P -> Q is false only when the antecedent P is true and the consequent Q is false. A biconditional P <-> Q is true whenever P and Q share the same truth value.',
        variables: [
            { symbol: '->', meaning: 'Material implication (right-associative)' },
            { symbol: '<->', meaning: 'Logical biconditional (if and only if)' },
        ],
    },
    {
        name: 'Canonical Sum of Products (Minterms) & Product of Sums (Maxterms)',
        expression: 'f = Sum m(i where f(i) = 1)\nf = Product M(j where f(j) = 0)',
        explanation:
            'Each row index i from 0 to 2ⁿ - 1 encodes the ordered variable assignment in binary (first alphabetical variable as most significant bit).',
        variables: [
            { symbol: 'Σm', meaning: 'Set of row indices where the final expression evaluates to True (1)' },
            { symbol: 'ΠM', meaning: 'Set of row indices where the final expression evaluates to False (0)' },
        ],
    },
];

const REFERENCE_TABLE: ToolReferenceTable = {
    title: 'Supported Boolean & propositional logic operators (highest to lowest precedence)',
    caption: 'Note: caret ^ parses as logical AND (∧); use XOR, ⊕, or != for exclusive OR.',
    headers: ['Precedence', 'Operator', 'Accepted Inputs', 'Associativity'],
    rows: [
        ['1 (Highest)', 'Postfix NOT', "A', (A & B)'", 'Postfix unary'],
        ['2', 'Prefix NOT', '!, ~, ¬, NOT', 'Right-to-left unary'],
        ['3', 'AND / NAND', '&, &&, ^, ∧, *, ·, AND, ↑, NAND', 'Left-to-right'],
        ['4', 'XOR / XNOR', '⊕, XOR, !=, ⊙, XNOR', 'Left-to-right'],
        ['5', 'OR / NOR', '|, ||, ∨, +, OR, ↓, NOR', 'Left-to-right'],
        ['6', 'IMPLIES', '->, =>, →, IMPLIES', 'Right-to-left'],
        ['7 (Lowest)', 'IFF (Biconditional)', '<->, <=>, ↔, IFF', 'Left-to-right'],
    ],
};

const LMS_STEPS: ToolLmsStepGroup[] = [
    {
        lmsName: 'zyBooks Discrete Math & Digital Design',
        steps: [
            'Check whether your zyBooks activity orders variables alphabetically from T to F or F to T: our binary index m₀ corresponds to all-False (00...0) and increases in standard binary order.',
            'Toggle between T / F and 1 / 0 to match either discrete math (T/F) or digital logic (1/0) notation.',
            'Click Open in K-Map Solver whenever a zyBooks lab asks you to minimize a 2–6 variable truth table into minimal SOP or POS.',
        ],
    },
    {
        lmsName: 'Gradescope & Overleaf LaTeX',
        steps: [
            'Leave Show sub-expression columns checked to verify intermediate sub-formulas before writing out a formal table.',
            'Click Copy LaTeX Table to copy a complete \\begin{array} block with vertical dividers and \\hline separator directly into your LaTeX document.',
        ],
    },
];

const WORKED_EXAMPLES: ToolWorkedExample[] = [
    {
        title: 'Modus Ponens Tautology Check',
        scenario: 'Verify whether ((P → Q) ∧ P) → Q holds under all truth assignments.',
        inputs: ['Expression: ((P -> Q) & P) -> Q', 'Variables: P, Q (4 rows)'],
        result: 'Tautology: True in all 4 rows, Σm = (0, 1, 2, 3)',
        walkthrough:
            'The conjunction (P → Q) ∧ P is true only in row 3 (P = T, Q = T), where the conclusion Q is also true. In rows 0, 1, and 2, the antecedent is false, so the outer implication evaluates to true in every row.',
    },
    {
        title: 'Full Adder Carry-Out Logic',
        scenario: 'Generate minterms for a 1-bit full adder carry output C_out.',
        inputs: ['Expression: (A & B) | (C & (A XOR B))', 'Variables: A, B, C (8 rows)'],
        result: 'Contingency: Σm = (3, 5, 6, 7)',
        walkthrough:
            'The carry output is 1 whenever at least two of the three input bits (A, B, C) are 1, which occurs at binary indices 011 (3), 101 (5), 110 (6), and 111 (7).',
    },
];

const FAQS: ToolFaqItem[] = [
    {
        q: 'Which operator symbols can I type into the truth table generator?',
        a: 'You can mix ASCII and Unicode freely: !, ~, ¬, or NOT for negation; &, &&, ^, ∧, *, or AND for conjunction; |, ||, ∨, +, or OR for disjunction; XOR, ⊕, or != for exclusive OR; ->, =>, or → for implication; and <->, <=>, or ↔ for biconditional.',
    },
    {
        q: 'Why does ^ mean AND instead of XOR here?',
        a: 'In propositional logic and LaTeX (\\wedge), caret ^ is widely typed as shorthand for logical AND (∧). To avoid silent misinterpretation, this parser treats ^ as AND and uses XOR, ⊕, or != for exclusive OR.',
    },
    {
        q: 'What is the difference between T/F constants and variables?',
        a: 'In Truth Table mode, standalone T and F (along with TRUE, FALSE, 1, 0, ⊤, ⊥) represent Boolean constants so formulas like P -> T evaluate cleanly. Use letters such as P, Q, R, A, B, C, or multi-letter names like rain for variables.',
    },
    {
        q: 'How many variables can the truth table generator handle?',
        a: 'Up to 6 distinct variables, which generates 64 rows in the browser instantly. Expressions with 7 or more variables return a clear limit message so the browser tab never freezes.',
    },
    {
        q: 'Can I simplify the generated truth table into a Karnaugh map?',
        a: 'Yes. Whenever your expression has between 2 and 6 variables, click the Open in K-Map Solver button above the table to transfer its minterms directly into the 2–6 variable Karnaugh Map Solver.',
    },
];

export default function TruthTableGeneratorPage() {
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
            'Recursive-descent Boolean AST parser supporting NOT, AND, NAND, OR, NOR, XOR, XNOR, IMPLIES, IFF',
            'Intermediate sub-expression columns with T/F or 1/0 and Unicode or LaTeX headers',
            'Automatic tautology, contradiction, and contingency classification',
            'Minterm Σm / maxterm ΠM extraction, LaTeX table export, and K-Map Solver deep-link',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        mathSolver: {
            mathExpressionInput: '((P -> Q) & P) -> Q',
            eduQuestionType: ['Propositional Logic', 'Boolean Algebra', 'Truth Tables'],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Parse propositional and Boolean logic expressions (NOT, AND, OR, XOR, IMPLIES, IFF) into complete truth tables with sub-expression columns, tautology checks, minterms, and copyable LaTeX."
            widget={<TruthTableWidget />}
            upsellProps={{
                hookBadge: 'STEM exam solver',
                heading: 'Working on discrete math or digital logic in zyBooks?',
                description:
                    'ExamGhost is an AI Chrome extension and screenshot solver that answers quiz and homework questions on the page, with an explanation. Check logical equivalences, quantifier negations, and proof steps with 5 free solves/day, no card.',
            }}
            educationalProps={{
                howItWorksTitle: 'How to generate a Boolean truth table',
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
