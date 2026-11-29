import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiStudyScheduleGeneratorWidget from '@/components/tools/widgets/ai-core/AiStudyScheduleGeneratorWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'ai-study-schedule-generator';
const PAGE_URL = `https://www.examghost.com/tools/${SLUG}`;
const PAGE_TITLE = 'AI Study Schedule & .ICS Calendar Maker | ExamGhost';
const PAGE_DESCRIPTION =
    'Turn your course syllabus and exam date into a day-by-day spaced study schedule with Learn, Practice, and Review blocks plus instant .ics calendar export.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
});

const FAQS = [
    {
        q: 'Which calendar apps work with the downloaded .ics file?',
        a: 'The exported .ics file follows RFC 5545 VCALENDAR standards and imports directly into Google Calendar, Apple Calendar, Microsoft Outlook, and Notion Calendar with each study block timed and labeled.',
    },
    {
        q: 'How does the study schedule balance Learn, Practice, and Review sessions?',
        a: 'Early sessions focus on Learn blocks to cover core syllabus modules, middle sessions shift toward Practice problem sets, and final days before your exam date emphasize cumulative Review.',
    },
    {
        q: 'What if I can only study 4 or 5 days per week?',
        a: 'Use the Study Days / Week selector (1 to 7 days) and Hours / Day input (0.5 to 12 hours). The planner paces topics across your available study days up to your selected exam date.',
    },
    {
        q: 'Why does the form validate my exam date before generating?',
        a: 'Checking for a valid upcoming calendar date ensures every exported VEVENT in your .ics calendar lands on real future dates without broken timestamps or past-due reminders.',
    },
    {
        q: 'Do I need to sign in to download my study calendar?',
        a: 'No account or email is required. Paste your syllabus, pick your exam date, generate the plan, and click Download .ics Calendar immediately.',
    },
];

export default function AiStudyScheduleGeneratorPage() {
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
            'Syllabus-to-schedule breakdown with day numbers and ISO calendar dates',
            'Color-coded Learn, Practice, and Review session pacing',
            'Custom daily study hours (0.5–12) and days per week (1–7)',
            'RFC 5545 .ics calendar export for Google Calendar, Apple Calendar, and Outlook',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        howTo: {
            name: 'How to turn a course syllabus into a downloadable .ics study calendar',
            description:
                'Paste your syllabus modules, set your exam date and weekly hours, and export timed study sessions as an .ics file.',
            steps: [
                {
                    name: 'Paste your syllabus or exam topics',
                    text: 'Copy your Canvas syllabus units, textbook chapters, or instructor review sheet (up to 8,000 characters) into the syllabus field.',
                },
                {
                    name: 'Set your exam date and weekly availability',
                    text: 'Pick your upcoming exam date, target hours per study day, and study days per week.',
                },
                {
                    name: 'Export to Google, Apple, or Outlook Calendar',
                    text: 'Review the day-by-day session cards and click Download .ics Calendar to import the events into your calendar app.',
                },
            ],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Turn your pasted syllabus, exam date, and weekly study hours into a spaced Learn, Practice, and Review plan with one-click RFC 5545 .ics calendar export, with no sign-up required."
            widget={<AiStudyScheduleGeneratorWidget />}
            upsellProps={{
                hookBadge: 'On-page homework solver',
                heading: 'Working through daily Canvas or Blackboard quizzes on your schedule?',
            }}
            educationalProps={{
                howItWorksTitle: 'How backward-planning builds a realistic exam schedule',
                overviewParagraphs: [
                    'Most midterm cramming happens because a syllabus lists topics by lecture week without translating them into concrete daily study blocks leading up to the test date. Backward-planning starts from your exam date and distributes topics across your real weekly hours.',
                    'Each generated session assigns a focus badge (Learn for initial reading and notes, Practice for timed problem sets or flashcards, and Review for cumulative weak-spot checks) and packages every session as a valid VEVENT inside a standard .ics calendar download.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Paste syllabus units',
                        detail: 'Copy unit titles, chapter lists, or Canvas module topics up to 8,000 characters.',
                    },
                    {
                        title: 'Lock date & hours',
                        detail: 'Enter a valid future exam date, hours per study day (0.5–12), and study days per week (1–7).',
                    },
                    {
                        title: 'Import .ics file',
                        detail: 'Click Download .ics Calendar and open the file in Google Calendar, Apple Calendar, or Outlook.',
                    },
                ],
                formulas: [
                    {
                        name: 'Spaced Study Budget Formula',
                        expression: 'Total Study Hours = (Available Weeks × Study Days/Week) × Hours/Day',
                        explanation:
                            'Allocating roughly 40% of total hours to Learn, 40% to Practice, and 20% to cumulative Review prevents running out of time for mock exams.',
                        variables: [
                            { symbol: 'Learn (40%)', meaning: 'Lecture summaries, Cornell notes, concept maps' },
                            { symbol: 'Practice (40%)', meaning: 'Timed MCQs, problem sets, flashcards' },
                            { symbol: 'Review (20%)', meaning: 'Missed-item drills and final cumulative check' },
                        ],
                    },
                ],
                referenceTable: {
                    title: 'Recommended pacing by days remaining before exam',
                    headers: ['Days until exam', 'Daily budget', 'Focus split (Learn / Practice / Review)'],
                    rows: [
                        ['3–5 days (cram rescue)', '2.5–4 hrs/day', '20% Learn · 50% Practice · 30% Review'],
                        ['7–14 days (midterm window)', '1.5–2 hrs/day', '35% Learn · 40% Practice · 25% Review'],
                        ['21+ days (finals prep)', '1–1.5 hrs/day', '40% Learn · 40% Practice · 20% Review'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas & Blackboard Syllabus Export',
                        steps: [
                            'Open the Syllabus or Course Summary tab in Canvas or Blackboard.',
                            'Copy the weekly topic list and paste it into the syllabus box above.',
                            'Set the exact midterm or final date from the LMS Calendar so sessions end cleanly before test day.',
                        ],
                    },
                    {
                        lmsName: 'Importing .ics into Google or Apple Calendar',
                        steps: [
                            'Click Download .ics Calendar after your schedule appears.',
                            'In Apple Calendar or Outlook, double-click the .ics file to add all sessions to a chosen calendar.',
                            'In Google Calendar on desktop, open Settings → Import & export → Select file from your computer.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'Calculus I: 14-day final exam countdown',
                        scenario: 'Four cumulative calculus units at 2 hours/day, 5 days/week.',
                        inputs: ['Horizon: 14 days', 'Pace: 2 hrs/day', 'Frequency: 5 days/week'],
                        result: '10 structured sessions progressing from Limits to Full Timed Mock Review.',
                        walkthrough:
                            'Early sessions cover derivative and chain-rule drills, middle sessions tackle optimization and FTC problems, and the final two sessions focus on timed practice and error logs.',
                    },
                    {
                        title: 'Intro Biology: 10-day midterm plan',
                        scenario: 'Four Canvas modules at 1.5 hours/day, 6 days/week.',
                        inputs: ['Horizon: 10 days', 'Pace: 1.5 hrs/day', 'Frequency: 6 days/week'],
                        result: '8–9 timed 90-minute sessions exported to Google Calendar.',
                        walkthrough:
                            'Pairs membrane transport and enzyme kinetics in early Learn blocks with Canvas practice quiz drills during Practice and Review days.',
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
