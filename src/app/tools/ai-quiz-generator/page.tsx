import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiQuizGeneratorWidget from '@/components/tools/widgets/ai-core/AiQuizGeneratorWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'ai-quiz-generator';
const PAGE_URL = `https://www.examghost.com/tools/${SLUG}`;
const PAGE_TITLE = 'AI Practice Quiz & MCQ Maker from Notes | ExamGhost';
const PAGE_DESCRIPTION =
    'Paste lecture notes or textbook passages to build an interactive 4-option multiple choice quiz with instant grading, explanations, and answer key export.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
});

const FAQS = [
    {
        q: 'Does this multiple choice question generator require an email OTP or login?',
        a: 'No. Unlike tools that gate answers behind an email verification code, ExamGhost generates interactive MCQs and reveals explanations right on the page with zero sign-up.',
    },
    {
        q: 'How many questions can I generate per quiz?',
        a: 'You can select between 3 and 10 four-option multiple choice questions per batch, and choose Easy (recall), Medium (application), or Hard (synthesis) difficulty.',
    },
    {
        q: 'How does the interactive quiz runner grade my answers?',
        a: 'Click any A, B, C, or D option to get immediate feedback and read the explanation, or answer all questions first and click Grade All Answers to see your percentage score and retake.',
    },
    {
        q: 'Can I download the practice quiz and answer key for offline study?',
        a: 'Yes. Once your quiz is generated, click Copy or Download to save a formatted plain-text quiz with a separated answer key and explanations at the bottom.',
    },
    {
        q: 'What makes a good MCQ generator prompt?',
        a: 'Paste focused notes containing definitions, cause-and-effect relationships, or quantitative rules (up to 8,000 characters). Clear source text produces realistic distractors rather than obvious throwaway options.',
    },
];

export default function AiQuizGeneratorPage() {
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
            '4-option multiple choice question (MCQ) generator from pasted notes',
            'Interactive in-browser quiz runner with instant grading and retake',
            'Adjustable question count (3–10) and difficulty (Easy, Medium, Hard)',
            'Per-question answer explanations plus downloadable quiz and answer key',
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
            aeoSummary="Generate an interactive 4-option multiple choice practice quiz (MCQ) from your notes with instant scoring, per-question explanations, and a downloadable answer key, with no email OTP or account required."
            widget={<AiQuizGeneratorWidget />}
            upsellProps={{
                hookBadge: 'Canvas quiz solver',
                heading: 'Taking quizzes on Canvas, Blackboard, or Quizizz? Get answers on the page',
            }}
            educationalProps={{
                howItWorksTitle: 'How the multiple choice question (MCQ) generator works',
                overviewParagraphs: [
                    'Practice testing is consistently more effective for exam retention than passive highlighting because multiple choice questions force you to distinguish the right mechanism from plausible distractors.',
                    'Paste up to 8,000 characters of notes or reading excerpts, pick 3 to 10 questions at Easy, Medium, or Hard difficulty, and take the quiz interactively in your browser. Every question includes an explanation showing why the correct choice fits and what separates it from common misconceptions.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Paste study material',
                        detail: 'Add lecture notes, textbook paragraphs, or a reading summary (up to 8,000 characters), or load one of the built-in samples.',
                    },
                    {
                        title: 'Set count & difficulty',
                        detail: 'Choose 3–10 questions and calibrate between Easy recall, Medium application, or Hard multi-concept synthesis.',
                    },
                    {
                        title: 'Answer, grade & export',
                        detail: 'Select A–D choices in the interactive quiz runner, check your score and explanations, or download the quiz + answer key.',
                    },
                ],
                formulas: [
                    {
                        name: 'Difficulty Calibration Guide',
                        expression: 'Easy = Direct Recall  |  Medium = Concept Application  |  Hard = Multi-Step Synthesis',
                        explanation:
                            'Start with Medium questions when reviewing a new unit, then switch to Hard before midterms to practice subtle distractor elimination.',
                    },
                ],
                referenceTable: {
                    title: 'Practice quiz settings by study stage',
                    headers: ['Study stage', 'Recommended count', 'Difficulty', 'Goal'],
                    rows: [
                        ['First pass after lecture', '3–5 questions', 'Easy', 'Verify core terms and definitions'],
                        ['Weekly quiz prep', '5–7 questions', 'Medium', 'Apply rules to fresh scenarios'],
                        ['Midterm / final drill', '8–10 questions', 'Hard', 'Distinguish close distractors under pressure'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas & Quizizz Self-Testing',
                        steps: [
                            'Paste the exact module readings or study guide objectives from your Canvas course.',
                            'Run a 5-question Medium quiz first without looking back at your notes.',
                            'Review every missed explanation, then export the text file or retake the quiz.',
                        ],
                    },
                    {
                        lmsName: 'Study Group Quiz Sharing',
                        steps: [
                            'Generate an 8–10 question practice set from shared lecture notes.',
                            'Click Download to save the questions and separated answer key.',
                            'Quiz a classmate on the top section before checking the answer key together.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'Microeconomics: Price controls MCQ set',
                        scenario: 'Generating 4 medium-difficulty MCQs on equilibrium, ceilings, and deadweight loss.',
                        inputs: ['Count: 4 questions', 'Difficulty: Medium', 'Topic: Supply & Demand'],
                        result: '4 interactive A–D questions testing binding vs. non-binding price floors.',
                        walkthrough:
                            'Tests whether you can identify when a price ceiling sits above vs. below equilibrium instead of merely reciting definitions.',
                    },
                    {
                        title: 'Neurobiology: Synaptic transmission drill',
                        scenario: 'Generating 5 hard MCQs from lecture notes on action potentials and EPSPs/IPSPs.',
                        inputs: ['Count: 5 questions', 'Difficulty: Hard', 'Topic: Neurobiology'],
                        result: '5 synthesis MCQs contrasting voltage-gated Ca2+ influx with Cl− channel IPSPs.',
                        walkthrough:
                            'Each distractor swaps ion direction or channel type so you practice spotting exact mechanistic differences.',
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
