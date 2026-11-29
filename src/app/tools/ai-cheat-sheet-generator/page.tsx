import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiCheatSheetGeneratorWidget from '@/components/tools/widgets/ai-core/AiCheatSheetGeneratorWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'ai-cheat-sheet-generator';
const PAGE_URL = `https://www.examghost.com/tools/${SLUG}`;
const PAGE_TITLE = 'AI Cheat Sheet & Formula Sheet Generator | ExamGhost';
const PAGE_DESCRIPTION =
    'Condense course formulas, theorems, and study notes into a dense 2-column printable reference sheet with Common Exam Traps and one-click Print / Save PDF.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
});

const FAQS = [
    {
        q: 'What is the difference between Standard and Compact density?',
        a: 'Standard density uses balanced padding for comfortable reading on screen and binders. Compact density tightens card spacing so more formulas and rules fit onto a single printed one-page reference sheet.',
    },
    {
        q: 'Can I print a clean 2-column formula sheet without website sidebars or navbars?',
        a: 'Yes. Clicking Print / Save PDF uses an isolated printable sheet with 2-column CSS grid rules and 0.5-inch page margins, excluding all site navigation and footer elements.',
    },
    {
        q: 'Is this tool appropriate for permitted open-note exams and homework review?',
        a: 'Yes. Many STEM and statistics courses allow a one-page formula or crib sheet on exams, and this generator organizes your own notes, equations, and unit traps cleanly. Always follow your instructor’s reference-sheet rules.',
    },
    {
        q: 'Why does the output include a Common Exam Traps callout?',
        a: 'Knowing a formula is only half the battle; sign errors, degree-vs-radian settings, and missing conditions cause most lost points. The Common Traps box flags those edge cases right alongside your equations.',
    },
    {
        q: 'Can I download the reference sheet as Markdown?',
        a: 'Yes. Click Copy or Download in the result header to save the structured headings, monospace formulas, notes, and trap reminders as a .md file.',
    },
];

export default function AiCheatSheetGeneratorPage() {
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
            'Dense 2-column printable formula and crib sheet layout',
            'Compact and Standard density presets for 1-page open-note exam sheets',
            'Monospace formula highlighting paired with concise condition notes',
            'Common exam traps callout plus Print / Save PDF and Markdown export',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Condense formulas, definitions, and unit notes into a dense 2-column printable reference sheet with monospace equations, common exam traps, and one-click Print / Save PDF, free with no sign-up."
            widget={<AiCheatSheetGeneratorWidget />}
            upsellProps={{
                hookBadge: 'Screenshot solver',
                heading: 'Checking formulas while solving MyLab, WebAssign, or DeltaMath problems?',
            }}
            educationalProps={{
                howItWorksTitle: 'How to organize a high-density 1-page exam reference sheet',
                overviewParagraphs: [
                    'When an instructor permits a single-page formula sheet, or when you want one master reference while drilling homework problems, cluttered paragraphs waste space and slow down lookup speed.',
                    'This generator formats your topics and equations into a clean 2-column grid with bold labels, monospace formulas, short boundary conditions, and a highlighted Common Exam Traps box. Switch to Compact density when squeezing a full semester onto one printed page.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Paste formulas & topics',
                        detail: 'Enter equations, theorems, statistical tests, or chapter notes up to 8,000 characters.',
                    },
                    {
                        title: 'Choose density mode',
                        detail: 'Pick Standard for readable binder notes or Compact to maximize formulas per printed page.',
                    },
                    {
                        title: 'Print 2-column PDF',
                        detail: 'Click Print / Save PDF for a crisp two-column crib sheet or Download to export Markdown.',
                    },
                ],
                formulas: [
                    {
                        name: 'Effective Crib Sheet Entry Format',
                        expression: '[Topic Label]  :  Monospace Formula  |  When It Applies (Conditions & Units)',
                        explanation:
                            'Never write an equation without its assumptions (for example, constant acceleration only, or n ≥ 30 for CLT).',
                    },
                ],
                referenceTable: {
                    title: 'What to include on STEM & quantitative reference sheets',
                    headers: ['Course area', 'Must-include formulas', 'Common trap to note'],
                    rows: [
                        ['Physics Mechanics', 'Kinematics, F = ma, Work-Energy, Impulse', 'Sign convention for upward vs. downward g'],
                        ['Intro Statistics', 'z-score, SE, CI bounds, Chi-square', 'Using s vs. σ and degrees of freedom df = n − 1'],
                        ['Calculus I & II', 'Derivative rules, u-sub, series tests', 'Remembering + C and changing limits on u-sub'],
                        ['Chemistry', 'Ideal gas PV = nRT, molarity, ΔG = ΔH − TΔS', 'Kelvin conversion (K = °C + 273.15) and R units'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'MyLab, WebAssign & DeltaMath Practice',
                        steps: [
                            'Paste the unit summary formulas from your online homework textbook into the box above.',
                            'Generate the 2-column sheet and keep it open beside your practice set or print it to paper.',
                            'Check the Common Exam Traps box whenever a homework attempt fails due to units or signs.',
                        ],
                    },
                    {
                        lmsName: 'WeBWorK & Open-Note Exam Prep',
                        steps: [
                            'Verify your syllabus rules on permitted reference sheets (1 page vs. front-and-back).',
                            'Select Compact density and click Print / Save PDF to preview page fit.',
                            'Add any course-specific constant values before printing your final sheet.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'AP Physics 1: Mechanics formula crib sheet',
                        scenario: 'Condensing kinematics, Newton’s laws, work-energy, and momentum onto one sheet.',
                        inputs: ['Subject: AP Physics 1', 'Density: Standard', 'Topics: Kinematics through Momentum'],
                        result: '4 grouped 2-column cards + 3 sign/vector trap alerts.',
                        walkthrough:
                            'Highlights when energy conservation applies (no non-conservative work) versus when impulse-momentum is required during collisions.',
                    },
                    {
                        title: 'AP Statistics: Inference & regression compact sheet',
                        scenario: 'Packing z-scores, confidence intervals, residuals, and chi-square onto one page.',
                        inputs: ['Subject: AP Statistics', 'Density: Compact', 'Topics: Inference & Regression'],
                        result: 'Tight 2-column formula sheet ready for 1-page PDF print.',
                        walkthrough:
                            'Pairs each test statistic with its condition check (random, 10%, normal/large counts).',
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
