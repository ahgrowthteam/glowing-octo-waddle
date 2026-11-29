import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolPageShell from '@/components/tools/ToolPageShell';
import FinalGradeWidget from '@/components/tools/widgets/grades/FinalGradeWidget';
import { getToolBySlug } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'final-grade-calculator';
const PAGE_URL = 'https://www.examghost.com/tools/final-grade-calculator';
const PAGE_TITLE = 'Final Grade Calculator (Points & Weights) | ExamGhost';
const PAGE_DESCRIPTION =
    'Find the exact score needed on your final exam to hit your target grade. Supports weighted averages, points-based Canvas courses, and test replacement.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
    ogAlt: 'ExamGhost Final Grade Calculator',
});

const FAQS = [
    {
        q: 'How is the required final exam grade calculated?',
        a: 'Take your target course percentage, subtract any extra credit points, and subtract your current grade multiplied by (1 minus the final exam weight). Divide the remaining points by the decimal weight of the final exam.',
    },
    {
        q: 'How does final exam test replacement change the score I need?',
        a: 'When a syllabus allows your final exam score to replace your lowest midterm, the final effectively carries both its own weight and the replaced midterm weight whenever your required final score exceeds that lowest midterm.',
    },
    {
        q: 'Should I use Percentage mode or Points-Based mode for Canvas?',
        a: 'Check your Canvas Grades sidebar. If Canvas lists weighted Assignment Groups that total 100%, use Percentage mode. If your syllabus says grades are total points earned divided by total points possible, switch to Points-Based mode.',
    },
    {
        q: 'What does it mean if the calculator says I need over 100% on the final?',
        a: 'A required score above 100% means the target letter grade is out of reach through the standard final exam alone unless your professor offers extra credit, curves the exam, or drops a lower prior assessment.',
    },
    {
        q: 'What happens if my final exam weight is 0%?',
        a: 'If a final exam has 0% weight, your course grade is already fixed by your completed coursework and cannot change through the final. Enter a weight above 0% to solve for a required exam percentage.',
    },
];

export default function FinalGradePage() {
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
            'Percentage-weighted and points-based final exam calculation',
            'Lowest midterm test-replacement and drop-lowest quiz adjustments',
            'Extra credit adjustment and multi-target letter grade breakdown table',
            'Safe zero-weight and impossible-target boundary handling',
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
            h1="Final Grade Calculator"
            aeoSummary="Compute the exact percentage or point total you need on your final exam to reach any target course grade. Switch between weighted percentages and Canvas total-points grading, model extra credit, or enable lowest-midterm replacement."
            widget={<FinalGradeWidget />}
            upsellProps={{
                hookBadge: 'Exam solver',
                heading: 'Prepping for your final? Get an AI exam solver right on the page',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Blackboard, and D2L Brightspace.',
            }}
            educationalProps={{
                howItWorksTitle: 'How to find what you need on your final exam',
                overviewParagraphs: [
                    'Before finals week begins, knowing the exact score required for an A, B+, or passing grade helps you allocate study hours across your toughest classes. Instead of guessing from rough averages, this calculator solves the exact weighted equation used by university gradebooks.',
                    'Unlike basic calculators that only handle two numbers, this tool also supports points-based syllabi, flat extra-credit bumps, dropping a low quiz, and syllabus test-replacement policies where a strong final overrides a weaker midterm.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Pick Percentage or Points mode',
                        detail: 'Use Percentage mode for weighted syllabus categories (e.g., 25% final) or Points-Based mode when your course tracks raw earned points.',
                    },
                    {
                        title: 'Enter current standing and final weight',
                        detail: 'Fill in your current grade, target grade, and final exam weight, plus optional extra credit or test-replacement rules.',
                    },
                    {
                        title: 'Review the multi-target table',
                        detail: 'Read your exact required percentage along with a full table of final exam scores needed for A, A-, B+, B, C+, and C-.',
                    },
                ],
                formulas: [
                    {
                        name: 'Standard Weighted Final Exam Formula',
                        expression: 'Required = (Target - ExtraCredit - Current * (1 - w)) / w',
                        explanation:
                            'Your current average applies to the completed portion of the course (1 - w), while the final exam determines the remaining fraction w.',
                        variables: [
                            { symbol: 'Current', meaning: 'Your current percentage before the final exam' },
                            { symbol: 'Target', meaning: 'Desired overall course percentage' },
                            { symbol: 'w', meaning: 'Final exam weight as a decimal (e.g., 25% = 0.25)' },
                        ],
                    },
                    {
                        name: 'Lowest Midterm Replacement Formula',
                        expression:
                            'Required_rep = (Target - ExtraCredit - Current * (1 - w_f) + s_m * w_m) / (w_f + w_m)',
                        explanation:
                            'When your final replaces a lowest midterm score s_m of weight w_m, scoring higher than s_m boosts both the final weight w_f and the midterm slot w_m.',
                        variables: [
                            { symbol: 's_m', meaning: 'Lowest midterm score (%) eligible for replacement' },
                            { symbol: 'w_m', meaning: 'Weight of that midterm as a decimal' },
                        ],
                    },
                ],
                referenceTable: {
                    title: 'Sample Required Final Exam Scores (25% Final Weight)',
                    caption: 'Example final exam scores needed to reach common target grades at 25% final weight.',
                    headers: ['Current Grade', 'To Get A- (90%)', 'To Get B+ (87%)', 'To Get B (83%)', 'To Pass (70%)'],
                    rows: [
                        ['92%', '84.0%', '72.0%', '56.0%', '4.0%'],
                        ['88%', '96.0%', '84.0%', '68.0%', '16.0%'],
                        ['85%', '> 100% (105%)', '93.0%', '77.0%', '25.0%'],
                        ['80%', '> 100% (120%)', '> 100% (108%)', '92.0%', '40.0%'],
                        ['72%', '> 100% (144%)', '> 100% (132%)', '> 100% (116%)', '64.0%'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas LMS',
                        steps: [
                            'Open your course and click Grades in the left navigation menu.',
                            'Check the right-hand Assignment Group weights box. Confirm whether "Calculate based only on graded assignments" is checked before reading your current %.',
                            'Read your syllabus for the Final Exam weight (or total points in Points mode) and enter those values above.',
                        ],
                    },
                    {
                        lmsName: 'Blackboard & D2L Brightspace',
                        steps: [
                            'Open My Grades (Blackboard) or Grades (D2L) and inspect the Weighted Total or Final Calculated Grade column.',
                            'Verify that ungraded future items are not being counted as zeros before copying your current standing.',
                            'Check your course syllabus for test-replacement or drop-lowest rules and enable the matching toggles.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'Standard 25% Final Exam',
                        scenario: 'You currently hold an 87.5% going into a 25% weighted final exam and want an A- (90%).',
                        inputs: ['Current: 87.5%', 'Target: 90%', 'Final Weight: 25%', 'Extra Credit: 0%'],
                        result: 'Needed on Final = 97.5%',
                        walkthrough:
                            'Your completed 75% of the course contributes 87.5 * 0.75 = 65.625 points. Reaching 90 requires 90 - 65.625 = 24.375 points from the final. Dividing 24.375 by 0.25 gives 97.5%.',
                    },
                    {
                        title: 'With 15% Lowest Midterm Replacement',
                        scenario: 'Same 87.5% average and 25% final, except the final replaces a 74% midterm worth 15% plus 1% extra credit.',
                        inputs: ['Current: 87.5%', 'Target: 90%', 'Final Weight: 25%', 'Lowest Midterm: 74% (15% wt)', 'Extra Credit: 1%'],
                        result: 'Needed on Final = 86.2% (86.19%)',
                        walkthrough:
                            'Replacing the 74% midterm increases the effective weight of the final to 0.25 + 0.15 = 0.40 while removing 74 * 0.15 = 11.1 from prior credit, lowering the required final exam score from 97.5% to 86.19% (86.2% displayed to one decimal place).',
                    },
                ],
                faqs: FAQS,
                relatedTools,
                relatedLinks,
            }}
        />
    );
}
