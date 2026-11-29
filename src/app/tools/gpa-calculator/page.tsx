import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolPageShell from '@/components/tools/ToolPageShell';
import GpaCalculatorWidget from '@/components/tools/widgets/grades/GpaCalculatorWidget';
import { getToolBySlug } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'gpa-calculator';
const PAGE_URL = 'https://www.examghost.com/tools/gpa-calculator';
const PAGE_TITLE = 'College GPA Calculator: 4.0 & Canvas Import | ExamGhost';
const PAGE_DESCRIPTION =
    'Calculate your semester and cumulative 4.0 GPA with credit hours, plus/minus or standard scales, and instant Canvas gradebook paste-import in your browser.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
    ogAlt: 'ExamGhost College GPA Calculator',
});

const FAQS = [
    {
        q: 'How do I calculate cumulative GPA from my prior semesters?',
        a: 'Multiply your prior cumulative GPA by your prior completed GPA credits to recover your existing quality points. Add the quality points earned in your current term, then divide the combined quality points by the combined total GPA credits.',
    },
    {
        q: 'How does the Canvas Grades paste-import parser work?',
        a: 'Open Canvas and copy the rows from your Grades or All Courses view, then paste them into the Paste from Canvas Grades box. The parser runs locally in your browser to extract course titles, percentages, and letter grades while excluding N/A and Pass/Fail entries from GPA credit totals.',
    },
    {
        q: 'Do Pass (P), Withdraw (W), or Incomplete (I) grades affect a 4.0 GPA?',
        a: 'At most US colleges, P, NP, W, I, AU, and N/A codes carry zero grade points and are excluded from the GPA denominator. They still count toward attempted or earned credit hours depending on your registrar policy, so this tool lists them separately under Excluded Credits.',
    },
    {
        q: 'What is the difference between the +/- 4.0 scale and the standard 4.0 scale?',
        a: 'A plus/minus scale awards intermediate grade points such as 3.7 for an A-, 3.3 for a B+, and 2.7 for a B-. A standard 4.0 scale assigns whole integers: 4.0 for any A, 3.0 for any B, 2.0 for any C, and 1.0 for any D.',
    },
    {
        q: 'Does an A+ count higher than 4.0 in this college GPA calculator?',
        a: 'On the standard US unweighted 4.0 scale used by most universities, both A+ and A map to 4.00 grade points. If your institution uses a 4.33 scale where A+ equals 4.33, use our International GPA Scale Converter to translate between 4.33 and 4.00.',
    },
];

export default function GpaCalculatorPage() {
    const tool = getToolBySlug(SLUG);
    if (!tool) notFound();

    const relatedTools = tool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

    const relatedLinks = tool.relatedPlatformHrefs.map((href) => ({
        href,
        label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
    }));

    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'Credit-weighted semester and cumulative 4.0 GPA calculation',
            'Toggle between +/- 4.0 and standard whole-letter 4.0 scales',
            'Canvas Grades copy-paste importer with N/A and ungraded row handling',
            'Automatic exclusion of P, W, I, and N/A entries from GPA credits',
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
            h1="College GPA Calculator & Canvas Paste Import"
            aeoSummary="Calculate your semester and cumulative GPA on a 4.0 scale directly in your browser without creating an account. Enter credit hours and letter grades, switch between +/- and standard 4.0 grading, or paste rows straight from Canvas Grades."
            widget={<GpaCalculatorWidget />}
            upsellProps={{
                hookBadge: 'Canvas quiz solver',
                heading: 'Want an AI quiz & exam solver right inside Canvas, Blackboard, and Moodle?',
                description:
                    'Once you plan your target semester GPA, pair ExamGhost with your daily coursework. ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card).',
            }}
            educationalProps={{
                howItWorksTitle: 'How semester and cumulative GPA calculation works',
                overviewParagraphs: [
                    'Your Grade Point Average (GPA) is a credit-weighted mean rather than a simple average of letter grades. A 4-credit lab science course affects your GPA twice as much as a 2-credit seminar because each letter grade is multiplied by the course credit hours before summing.',
                    'This calculator runs completely inside your browser using pure client-side JavaScript. You can model a single term, project how a spring or fall schedule shifts your prior cumulative average, or paste your Canvas All Courses summary table to populate rows in one step.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Select your grading scale',
                        detail: 'Choose +/- 4.0 (A- = 3.7, B+ = 3.3) or Standard 4.0 (whole integers 4.0, 3.0, 2.0, 1.0) to match your university registrar.',
                    },
                    {
                        title: 'Add courses or paste from Canvas',
                        detail: 'Enter course names, credit hours, and grades manually, or open Paste from Canvas Grades to parse tab-separated Canvas rows automatically.',
                    },
                    {
                        title: 'Include prior credits for cumulative GPA',
                        detail: 'Optionally enter your prior cumulative GPA and completed GPA credits to see your projected overall standing update live.',
                    },
                ],
                formulas: [
                    {
                        name: 'Semester GPA Formula',
                        expression: 'Semester GPA = Sum(Course Credits * Grade Points) / Sum(GPA Credits)',
                        explanation:
                            'Each graded course contributes quality points equal to its credit weight multiplied by its 4.0 point value. Non-GPA grades such as P, W, I, and N/A are omitted from both numerator and denominator.',
                        variables: [
                            { symbol: 'Course Credits', meaning: 'Credit hours assigned to the course (e.g., 3 or 4)' },
                            { symbol: 'Grade Points', meaning: 'Numeric 4.0 value from the active +/- or standard scale' },
                        ],
                    },
                    {
                        name: 'Cumulative GPA Formula',
                        expression:
                            'Cumulative GPA = (Prior GPA * Prior Credits + Semester Quality Points) / (Prior Credits + Semester GPA Credits)',
                        explanation:
                            'Prior quality points are reconstructed from your existing transcript GPA and total completed GPA credits, then combined with your current term.',
                        variables: [
                            { symbol: 'Prior GPA', meaning: 'Existing cumulative GPA before this term (0.00 to 4.00)' },
                            { symbol: 'Prior Credits', meaning: 'Total GPA-eligible credits completed before this term' },
                        ],
                    },
                ],
                referenceTable: {
                    title: 'US 4.0 Letter Grade Point Conversion Table',
                    caption: 'Comparison of standard plus/minus grade points and common percentage equivalents.',
                    headers: ['Letter Grade', '+/- 4.0 Points', 'Standard 4.0 Points', 'Typical Percentage'],
                    rows: [
                        ['A+ / A', '4.00', '4.00', '93% – 100%'],
                        ['A-', '3.70', '4.00', '90% – 92.9%'],
                        ['B+', '3.30', '3.00', '87% – 89.9%'],
                        ['B', '3.00', '3.00', '83% – 86.9%'],
                        ['B-', '2.70', '3.00', '80% – 82.9%'],
                        ['C+', '2.30', '2.00', '77% – 79.9%'],
                        ['C', '2.00', '2.00', '73% – 76.9%'],
                        ['C-', '1.70', '2.00', '70% – 72.9%'],
                        ['D+ / D / D-', '1.30 / 1.00 / 0.70', '1.00', '60% – 69.9%'],
                        ['F', '0.00', '0.00', 'Below 60%'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas LMS (All Courses View)',
                        steps: [
                            'Log in to Canvas and click Courses > All Courses, or open your Grades summary from the global dashboard.',
                            'Highlight the course rows showing course titles and current percentage or letter grades, then press Ctrl+C / Cmd+C.',
                            'Click Paste from Canvas Grades above, paste the copied lines, and adjust credit hours if your Canvas view omits them.',
                        ],
                    },
                    {
                        lmsName: 'Blackboard & Moodle',
                        steps: [
                            'Open My Grades in Blackboard or User Report / Course Overview in Moodle.',
                            'Note each course percentage or letter grade alongside the credit value listed in your degree audit.',
                            'Enter the credits and letter grades directly into the table or convert percentages with our GPA Scale Converter.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: '14-Credit STEM & Humanities Semester',
                        scenario: 'A sophomore taking 4 graded courses plus a 1-credit Pass/Fail lab seminar on a +/- 4.0 scale.',
                        inputs: ['BIO 101 (4 cr): A- (3.7)', 'MATH 221 (4 cr): B+ (3.3)', 'ENGL 104 (3 cr): A (4.0)', 'HIST 201 (3 cr): B (3.0)', 'CS 110 (1 cr): P (Excluded)'],
                        result: 'Semester GPA = 3.50 across 14 GPA credits',
                        walkthrough:
                            'Quality points sum to (4 * 3.7) + (4 * 3.3) + (3 * 4.0) + (3 * 3.0) = 14.8 + 13.2 + 12.0 + 9.0 = 49.0. Dividing 49.0 by 14 graded credits yields 3.50. The 1-credit P course is excluded.',
                    },
                    {
                        title: 'Updating Prior Cumulative GPA',
                        scenario: 'Combining the 3.50 term above (49.0 quality points, 14 credits) with 45 prior credits at a 3.52 GPA.',
                        inputs: ['Prior GPA: 3.52', 'Prior Credits: 45', 'Semester Quality Points: 49.0', 'Semester Credits: 14'],
                        result: 'New Cumulative GPA = 3.51 across 59 total credits',
                        walkthrough:
                            'Prior quality points equal 3.52 * 45 = 158.4. Adding 49.0 gives 207.4 total quality points across 59 credits, producing 207.4 / 59 = 3.515 (3.52 rounded or 3.51 depending on truncation).',
                    },
                ],
                faqs: FAQS,
                relatedTools,
                relatedLinks,
            }}
        />
    );
}
