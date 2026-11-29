import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolPageShell from '@/components/tools/ToolPageShell';
import WeightedGradeWidget from '@/components/tools/widgets/grades/WeightedGradeWidget';
import { getToolBySlug } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'weighted-grade-calculator';
const PAGE_URL = 'https://www.examghost.com/tools/weighted-grade-calculator';
const PAGE_TITLE = 'Weighted Grade & Canvas Syllabus Calculator | ExamGhost';
const PAGE_DESCRIPTION =
    'Calculate your weighted course grade across Homework, Labs, Midterms, and Finals with drop-lowest rules, What-If scores, and Canvas Assignment Groups.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
    ogAlt: 'ExamGhost Weighted Grade Calculator',
});

const FAQS = [
    {
        q: 'How does Canvas calculate weighted Assignment Groups?',
        a: 'Canvas computes the percentage earned inside each Assignment Group (total points earned divided by total points possible within that group), multiplies each group percentage by its syllabus weight, and divides by the sum of weights for groups that have at least one graded item.',
    },
    {
        q: 'What does "Normalize by graded weight" do?',
        a: 'When enabled, ungraded categories like an upcoming Final Exam are excluded from the denominator so you see your running average out of the syllabus weight graded so far. Turn normalization off to view raw earned points out of 100 total syllabus points.',
    },
    {
        q: 'How do drop-lowest assignment rules work inside a group?',
        a: 'If a category has Drop Lowest set to N, the calculator sorts graded items in that category by percentage score (score divided by max points) and omits the lowest N items before computing the category average.',
    },
    {
        q: 'How can I use What-If mode without losing my actual grade?',
        a: 'Mark hypothetical upcoming scores with the What-If checkbox. The summary bar displays both your current grade including What-If items and your Baseline grade excluding them, along with the exact percentage delta.',
    },
    {
        q: 'What happens if my syllabus weights do not add up to 100%?',
        a: 'The calculator flags whether your configured category weights sit under or over 100% and normalizes proportionally across active weights when normalization is enabled.',
    },
];

export default function WeightedGradePage() {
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
            'Canvas Assignment Group modeling for Homework, Labs, Midterms, and Finals',
            'Per-category drop-lowest assignment rule',
            'Baseline vs What-If hypothetical score comparison',
            'Toggleable graded-weight normalization',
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
            h1="Weighted Grade & Syllabus Calculator"
            aeoSummary="Model your exact Canvas Assignment Groups, midterm weights, drop-lowest quiz rules, and hypothetical What-If final exam scores. Compare your baseline standing against What-If projections locally in your browser."
            widget={<WeightedGradeWidget />}
            upsellProps={{
                hookBadge: 'In-page homework solver',
                heading: 'Turn Canvas assignments into faster, clearer study sessions',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) on Canvas, Blackboard, Moodle, and Schoology.',
            }}
            educationalProps={{
                howItWorksTitle: 'How weighted syllabus grading works',
                overviewParagraphs: [
                    'Most college courses divide grades into weighted categories such as Homework (20%), Recitation Labs (15%), Midterms (35%), and Final Exam (30%). Because categories carry fixed weights regardless of how many total points each category contains, a 20-point quiz and a 100-point exam do not behave the same way across categories.',
                    'This tool replicates Canvas Assignment Group math right in your browser. You can enter individual assignment scores inside each group, drop the lowest score automatically, and tag future items as What-If scenarios to measure their impact before test day.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Set category weights from your syllabus',
                        detail: 'Adjust group names and percentage weights to mirror the Assignment Groups box in Canvas or your course syllabus.',
                    },
                    {
                        title: 'Enter assignment scores and drop rules',
                        detail: 'Expand any category to add scores out of max points and specify how many lowest assignments to drop.',
                    },
                    {
                        title: 'Compare Baseline vs What-If',
                        detail: 'Toggle What-If on upcoming exams to inspect both your real current standing and your projected end-of-term grade.',
                    },
                ],
                formulas: [
                    {
                        name: 'Normalized Weighted Course Grade',
                        expression: 'Course % = Sum(Group % * Group Weight) / Sum(Active Graded Weights)',
                        explanation:
                            'Each category percentage is computed from kept (non-dropped) items, weighted by its syllabus percentage, and normalized across categories that have graded items.',
                        variables: [
                            { symbol: 'Group %', meaning: 'Sum(kept earned points) / Sum(kept max points) * 100' },
                            { symbol: 'Group Weight', meaning: 'Syllabus percentage allocated to that category' },
                        ],
                    },
                ],
                referenceTable: {
                    title: 'Example Weighted Syllabus Breakdown',
                    caption: 'Sample calculus course matching the built-in Canvas syllabus preset.',
                    headers: ['Assignment Group', 'Syllabus Weight', 'Drop Lowest', 'Example Average', 'Weighted Contribution'],
                    rows: [
                        ['Homework & Quizzes', '20%', '1 lowest', '95.0% (57/60)', '19.00 pts'],
                        ['Recitation Labs', '15%', '0', '92.0% (92/100)', '13.80 pts'],
                        ['Midterm Exams', '35%', '0', '85.0% (170/200)', '29.75 pts'],
                        ['Final Exam (What-If)', '30%', '0', '92.0% (92/100)', '27.60 pts'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas LMS',
                        steps: [
                            'Go to Grades in your Canvas course and look at the Assignments are weighted by group sidebar on the right.',
                            'Copy each category name and percentage weight into the groups above.',
                            'Expand a group and enter individual assignment points, checking Canvas icons to see if your professor drops the lowest item.',
                        ],
                    },
                    {
                        lmsName: 'Schoology, Blackboard & Moodle',
                        steps: [
                            'Open your Gradebook setup or User Report view to find each category weight.',
                            'Leave ungraded categories empty until scores post so graded-weight normalization matches your running average.',
                            'Add hypothetical future scores with the What-If checkbox to test scenarios without altering your baseline.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'Impact of Dropping One Low Homework',
                        scenario: 'Four 20-point homeworks scored 19, 11, 20, and 18 with Drop Lowest = 1.',
                        inputs: ['Scores: 19/20, 11/20, 20/20, 18/20', 'Drop Lowest: 1', 'Group Weight: 20%'],
                        result: 'Group Average = 95.0% (57 / 60 pts)',
                        walkthrough:
                            'The 11/20 (55%) homework is dropped. The remaining three items total 57 out of 60 points (95.0%), contributing 19.00 weighted points instead of 17.00.',
                    },
                    {
                        title: 'What-If Final Exam Projection',
                        scenario: 'Before the 30% final, your running baseline across 70% of the syllabus is 89.36%. You test a 92% What-If final.',
                        inputs: ['Baseline (70% graded): 89.36%', 'What-If Final (30% wt): 92/100'],
                        result: 'Projected Final Grade = 90.15% (+0.79% delta)',
                        walkthrough:
                            'Adding 92% * 30% = 27.60 points to the existing 62.55 weighted points yields 90.15% across 100% of the course.',
                    },
                ],
                faqs: FAQS,
                relatedTools,
                relatedLinks,
            }}
        />
    );
}
