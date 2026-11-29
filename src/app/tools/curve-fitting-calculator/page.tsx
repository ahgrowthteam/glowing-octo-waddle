import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type {
    ToolFaqItem,
    ToolFormula,
    ToolLmsStepGroup,
    ToolReferenceTable,
    ToolWorkedExample,
} from '@/components/tools/ToolEducationalContent';
import { CurveFittingWidget } from '@/components/tools/widgets/stem/CurveFittingWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'curve-fitting-calculator';
const maybeTool = getToolBySlug(SLUG);
if (!maybeTool) {
    throw new Error(`Missing tool definition for slug "${SLUG}"`);
}
const tool: ToolDefinition = maybeTool;

const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'Curve Fitting & Polynomial Fit Calculator | ExamGhost';
const PAGE_DESCRIPTION =
    'Paste XY data or CSV rows to compute linear, quadratic, cubic, and exponential regressions with R², RMSE, residual plots, and SVG export in browser.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
});

const HOW_IT_WORKS_STEPS = [
    {
        title: 'Paste XY / CSV data or edit points inline',
        detail:
            'Paste comma-, tab-, semicolon-, or space-separated pairs (with optional column headers) or click Edit rows to modify individual measurements.',
    },
    {
        title: 'Compare linear, polynomial, and exponential fits',
        detail:
            'Polynomial models use centered/scaled Householder QR decomposition, while exponential regression refines log-linear OLS with damped nonlinear least squares.',
    },
    {
        title: 'Inspect R², RMSE, residual plots, and export SVG',
        detail:
            'Check residual randomness for systematic bias, evaluate ŷ at any new x value, copy LaTeX equations, or download the scatter SVG for lab reports.',
    },
];

const OVERVIEW_PARAGRAPHS = [
    'Physics, chemistry, and engineering labs frequently require fitting experimental measurements to theoretical models, such as linear Ohm’s Law voltage-current data, quadratic projectile trajectories, cubic viscosity curves, or exponential RC capacitor discharges. Spreadsheet tools often hide residual diagnostics or silently mis-fit exponential curves by minimizing error in log(y) space rather than actual y space.',
    'For linear, quadratic (degree 2), and cubic (degree 3) polynomials, this calculator centers and scales x around the sample mean before solving the design matrix via Householder QR decomposition. Centering prevents the severe numerical ill-conditioning that happens when raw normal equations square large x values such as calendar years (2018–2026) or millisecond timestamps.',
    'For exponential regression y = a·e^(bx), the engine computes an initial parameter estimate from log-linearized OLS on (x, ln y) and then runs up to 30 damped Levenberg–Marquardt iterations directly against the true nonlinear sum of squared errors Σ(y_i - a·e^(bx_i))². The side-by-side comparison table lets you compare R² and RMSE across all four candidate models at once.',
];

const FORMULAS: ToolFormula[] = [
    {
        name: 'Coefficient of Determination (R²) & Adjusted R²',
        expression: 'R^2 = 1 - (SSE / SST)\nAdj R^2 = 1 - (1 - R^2) * (n - 1) / (n - p)',
        explanation:
            'R² measures the fraction of total variance in y explained by the fitted curve. Adjusted R² penalizes extra model parameters p so adding polynomial degrees does not artificially inflate fit quality.',
        variables: [
            { symbol: 'SSE', meaning: 'Sum of squared residuals Σ(y_i - ŷ_i)²' },
            { symbol: 'SST', meaning: 'Total sum of squares Σ(y_i - ȳ)²' },
            { symbol: 'p', meaning: 'Number of fitted parameters (2 linear/exp, 3 quadratic, 4 cubic)' },
        ],
    },
    {
        name: 'Root Mean Square Error (RMSE) & Residuals',
        expression: 'e_i = y_i - y_hat_i\nRMSE = sqrt( (1 / n) * sum(e_i^2) )',
        explanation:
            'RMSE expresses average prediction error in the same physical units as y. Plotting residuals e_i against x reveals whether a linear model misses curvature.',
        variables: [
            { symbol: 'e_i', meaning: 'Vertical residual distance between observed y_i and predicted ŷ_i' },
            { symbol: 'n', meaning: 'Total number of (x, y) data points' },
        ],
    },
];

const REFERENCE_TABLE: ToolReferenceTable = {
    title: 'Choosing the right regression model from data & residuals',
    caption: 'Minimum point counts, parameter equations, and diagnostic cues.',
    headers: ['Model', 'Equation', 'Min Distinct x', 'When to Select'],
    rows: [
        ['Linear (deg 1)', 'y = a₁x + a₀', '2', 'Constant slope; residuals scatter evenly around e = 0.'],
        ['Quadratic (deg 2)', 'y = a₂x² + a₁x + a₀', '3', 'Parabolic arc (constant acceleration / projectile height); linear residuals show a U-shape.'],
        ['Cubic (deg 3)', 'y = a₃x³ + a₂x² + a₁x + a₀', '4', 'Inflection point or S-shaped physical calibration curve.'],
        ['Exponential', 'y = a · e^(bx)', '2 (all y > 0)', 'First-order decay, RC discharge, or doubling growth where ratio y(x+1)/y(x) is constant.'],
    ],
};

const LMS_STEPS: ToolLmsStepGroup[] = [
    {
        lmsName: 'MasteringPhysics & WebAssign Labs',
        steps: [
            'Copy your two-column lab measurements straight out of Excel, Google Sheets, or Logger Pro and paste them into the XY box.',
            'Check the Model Comparison table to confirm whether your physical relationship matches a linear, quadratic, or exponential fit.',
            'Inspect the residual plot: a clear parabolic curve in a linear fit’s residuals signals that you should switch to Quadratic or Exponential.',
        ],
    },
    {
        lmsName: 'WeBWorK & Written Lab Reports',
        steps: [
            'Use Evaluate fitted model at x = ... to compute interpolated values without rounding intermediate polynomial coefficients.',
            'Click Copy LaTeX for equations or click SVG above the scatter chart to download a clean vector plot for your lab report.',
        ],
    },
];

const WORKED_EXAMPLES: ToolWorkedExample[] = [
    {
        title: "Ohm's Law Resistor Fit (Linear)",
        scenario: 'Fit measured current (mA) against applied voltage (V) to estimate conductance 1/R.',
        inputs: ['Voltage (V): 1.0, 2.0, 3.0, 4.0, 5.0, 6.0', 'Current (mA): 4.8, 9.9, 14.6, 19.8, 25.1, 29.7'],
        result: 'y = 5.00x - 0.19 (R² = 0.9997, RMSE = 0.145 mA)',
        walkthrough:
            'The slope 5.00 mA/V corresponds to a resistance R = 1 / 0.005 = 200 Ω, and the residuals stay within ±0.2 mA across the entire sweep.',
    },
    {
        title: 'RC Capacitor Discharge (Exponential)',
        scenario: 'Fit decaying capacitor voltage V(t) = V₀ · e^(-t/τ) over 0 to 8 ms.',
        inputs: ['Time (ms): 0, 1, 2, 3, 4, 6, 8', 'Voltage (V): 5.02, 3.18, 2.03, 1.29, 0.82, 0.34, 0.14'],
        result: 'y = 5.016 · e^(-0.4519x) (R² = 1.0000, RMSE = 0.0067 V)',
        walkthrough:
            'Because all y values are strictly positive, the engine initializes via ln(V) and refines (a, b) with Levenberg–Marquardt, recovering V₀ ≈ 5.02 V and time constant τ = 1 / 0.4519 ≈ 2.21 ms.',
    },
];

const FAQS: ToolFaqItem[] = [
    {
        q: 'Why does exponential regression require all y values to be positive?',
        a: 'A single-term exponential curve y = a·e^(bx) never crosses zero, and log-linear initialization computes ln(y) which is undefined for y <= 0. If your dataset has zero or negative y measurements, use Linear, Quadratic, or Cubic regression instead.',
    },
    {
        q: 'How is this exponential fit more accurate than a spreadsheet log-trendline?',
        a: 'Basic spreadsheet trendlines only run ordinary least squares on ln(y), which overweights tiny noisy points near zero. This calculator uses log-linear OLS as a starting guess and refines (a, b) with damped Levenberg–Marquardt directly in y-space to minimize true vertical SSE.',
    },
    {
        q: 'Why does the polynomial solver stay accurate on large x values like years (2020–2026)?',
        a: 'Solving uncentered normal equations (XᵀX)β = Xᵀy blows up when x is large because x⁶ can reach 10²⁰. Centering and scaling u = (x - mean) / scale before Householder QR decomposition keeps the condition number small and recovers exact coefficients via binomial expansion.',
    },
    {
        q: 'What should a good residual plot look like?',
        a: 'For a well-specified model, residuals e = y - ŷ should scatter randomly above and below the dashed zero line with roughly constant spread. A distinct U-shape, arch, or fan pattern indicates a higher-degree or nonlinear model is needed.',
    },
    {
        q: 'What data formats can I paste into the XY box?',
        a: 'You can paste CSV, tab-separated spreadsheet columns, semicolon-separated rows, or space-separated pairs, with or without a text header row (such as Time, Height). Lines starting with # are skipped.',
    },
];

export default function CurveFittingCalculatorPage() {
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
            'CSV, TSV, and space-separated XY paste-in with editable data rows',
            'Linear, Quadratic, Cubic (Householder QR), and Exponential (Levenberg–Marquardt) curve fitting',
            'R², Adjusted R², RMSE, MAE, SSE diagnostics and side-by-side model comparison',
            'Interactive SVG scatter plot with regression curve, residual plot, and SVG export',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        mathSolver: {
            mathExpressionInput: 'y = a0 + a1*x + a2*x^2',
            eduQuestionType: ['Regression Analysis', 'Polynomial Curve Fitting', 'Least Squares'],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Paste XY or CSV measurements to compute linear, quadratic, cubic, and exponential regressions with R², RMSE, model comparisons, and interactive SVG scatter and residual plots."
            widget={<CurveFittingWidget />}
            upsellProps={{
                hookBadge: 'Screenshot solver',
                heading: 'Analyzing lab plots or regression questions in Mastering or WebAssign?',
                description:
                    'ExamGhost is an AI Chrome extension and screenshot solver that answers quiz and homework questions on the page, with an explanation. Check slope units, uncertainty, and calculus derivations with 5 free solves/day, no card.',
            }}
            educationalProps={{
                howItWorksTitle: 'How to fit curves and inspect residuals',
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
