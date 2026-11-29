import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolPageShell from '@/components/tools/ToolPageShell';
import TeacherGraderWidget from '@/components/tools/widgets/grades/TeacherGraderWidget';
import { getToolBySlug } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'teacher-grader-calculator';
const PAGE_URL = 'https://www.examghost.com/tools/teacher-grader-calculator';
const PAGE_TITLE = 'Teacher Grader & EZ-Grader Score Calculator | ExamGhost';
const PAGE_DESCRIPTION =
    'Generate instant quiz percentages, letter grades, and full EZ-Grader score charts by total questions and wrong count, with half-point and custom scale support.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
    ogAlt: 'ExamGhost Teacher Grader & EZ-Grader',
});

const FAQS = [
    {
        q: 'How does an EZ-Grader chart calculate test percentages?',
        a: 'Subtract the number of missed questions from the total number of questions on the test, divide the resulting correct count by total questions, and multiply by 100 to get the percentage score.',
    },
    {
        q: 'Can I deduct half points (.5) for partial credit?',
        a: 'Yes. Check the Half-point (.5) increments toggle to step wrong counts by 0.5 and generate half-point rows throughout the EZ-Grader lookup chart.',
    },
    {
        q: 'How do I customize the letter-grade scale thresholds?',
        a: 'Click Customize scale above the score readout to adjust the minimum percentage cutoffs for A, B, C, and D. Both the live readout and every row in the chart update immediately.',
    },
    {
        q: 'What happens if I enter 0 total questions or more wrong answers than questions?',
        a: 'Entering 0 total questions displays a prompt asking for at least 1 question rather than dividing by zero. Wrong counts above the total are bounded at the total question count so scores stay between 0% and 100%.',
    },
];

export default function TeacherGraderPage() {
    const tool = getToolBySlug(SLUG);
    if (!tool) notFound();

    const relatedTools = tool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

    const relatedPlatformHrefs = [
        ...new Set([
            ...tool.relatedPlatformHrefs,
            '/blog/canvas-quiz-log-explained-what-professors-see',
            '/blog/does-canvas-detect-extensions-2026',
        ]),
    ];

    const relatedLinks = relatedPlatformHrefs.map((href) => ({
        href,
        label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
    }));

    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'Instant percentage and letter grade readout from total questions and missed items',
            'Interactive EZ-Grader lookup chart for up to 1,000 questions',
            'Half-point (.5) deduction mode for partial credit grading',
            'Customizable A/B/C/D letter-grade percentage thresholds',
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
            h1="Teacher Grader & EZ-Grader Score Chart Calculator"
            aeoSummary="Compute exact test scores and generate a complete EZ-Grader percentage chart for any total question count. Toggle half-point (.5) deductions and customize letter-grade cutoffs right in your browser."
            widget={<TeacherGraderWidget />}
            upsellProps={{
                hookBadge: 'Online exam solver',
                heading: 'Review practice quizzes faster with an on-page Canvas quiz solver',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) on Canvas, Google Classroom, and Schoology.',
            }}
            educationalProps={{
                howItWorksTitle: 'How the EZ-Grader calculator and chart work',
                overviewParagraphs: [
                    'Classic cardboard slide-chart EZ-Graders speed up quiz grading by mapping total questions and number missed directly to percentages. This digital version removes the cardboard limit and works for any assignment length from 1 to 1,000 items.',
                    'Teachers, teaching assistants, and students checking practice tests can step through missed items with minus/plus buttons, switch on half-point deductions for partial credit, or click any row in the reference chart to highlight that score.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Set total questions',
                        detail: 'Enter the total number of equal-weight questions or points on your quiz, worksheet, or exam.',
                    },
                    {
                        title: 'Adjust number wrong',
                        detail: 'Type the missed count, tap the minus/plus stepper buttons, or click a row directly inside the generated score chart.',
                    },
                    {
                        title: 'Enable half-points or custom cutoffs',
                        detail: 'Turn on .5 increments for partial credit or edit the A/B/C/D cutoffs to match your school grading scale.',
                    },
                ],
                formulas: [
                    {
                        name: 'EZ-Grader Percentage Formula',
                        expression: 'Score % = ((Total Questions - Wrong Count) / Total Questions) * 100',
                        explanation:
                            'Each item carries equal weight equal to 100 / Total Questions percent. Half-point mode steps Wrong Count by 0.5.',
                        variables: [
                            { symbol: 'Total Questions', meaning: 'Total equal-weight items on the assessment (>= 1)' },
                            { symbol: 'Wrong Count', meaning: 'Number of missed items or deducted half-points' },
                        ],
                    },
                ],
                referenceTable: {
                    title: 'Quick EZ-Grader Reference for Common Quiz Lengths',
                    caption: 'Sample percentage scores for 10-, 20-, 25-, and 50-question quizzes.',
                    headers: ['Wrong Count', '10 Questions', '20 Questions', '25 Questions', '50 Questions'],
                    rows: [
                        ['0 wrong', '100.0% (A)', '100.0% (A)', '100.0% (A)', '100.0% (A)'],
                        ['1 wrong', '90.0% (A)', '95.0% (A)', '96.0% (A)', '98.0% (A)'],
                        ['2 wrong', '80.0% (B)', '90.0% (A)', '92.0% (A)', '96.0% (A)'],
                        ['3 wrong', '70.0% (C)', '85.0% (B)', '88.0% (B)', '94.0% (A)'],
                        ['5 wrong', '50.0% (F)', '75.0% (C)', '80.0% (B)', '90.0% (A)'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Google Classroom & Schoology',
                        steps: [
                            'Verify the total point value of your quiz or worksheet in Google Classroom or Schoology.',
                            'Enter that total into Total questions above and toggle Half-point (.5) increments if you award 0.5 partial credit.',
                            'Use the generated EZ-Grader chart to grade paper handouts quickly before entering scores into your gradebook.',
                        ],
                    },
                    {
                        lmsName: 'Canvas SpeedGrader Check',
                        steps: [
                            'When grading equal-weight practice quizzes or paper labs, match your school letter cutoffs under Customize scale.',
                            'Step through wrong counts with the + / - controls instead of recalculating percentages manually.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: '25-Question Quiz with 3 Wrong',
                        scenario: 'Each question on a 25-item multiple-choice quiz is worth 4 percentage points.',
                        inputs: ['Total questions: 25', 'Number wrong: 3', 'Half-point mode: Off'],
                        result: '22 / 25 correct = 88.0% (B)',
                        walkthrough:
                            'Subtracting 3 missed items leaves 22 correct answers. Dividing 22 by 25 equals 0.88, or 88.0%.',
                    },
                    {
                        title: '18-Item Worksheet with 2.5 Deducted',
                        scenario: 'Grading a short-answer sheet where partial credit leaves 2.5 points deducted out of 18.',
                        inputs: ['Total questions: 18', 'Number wrong: 2.5', 'Half-point mode: On'],
                        result: '15.5 / 18 correct = 86.1% (B)',
                        walkthrough:
                            'With half-point mode enabled, 18 - 2.5 = 15.5 earned items. Dividing 15.5 by 18 yields 86.1%.',
                    },
                ],
                faqs: FAQS,
                relatedTools,
                relatedLinks,
            }}
        />
    );
}
