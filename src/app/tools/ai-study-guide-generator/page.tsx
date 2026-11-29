import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiStudyGuideGeneratorWidget from '@/components/tools/widgets/ai-core/AiStudyGuideGeneratorWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'ai-study-guide-generator';
const PAGE_URL = `https://www.examghost.com/tools/${SLUG}`;
const PAGE_TITLE = 'AI Study Guide Generator (Notes to Prep) | ExamGhost';
const PAGE_DESCRIPTION =
    'Convert pasted lecture notes or textbook passages into an organized exam study guide with key concepts, formulas, a checklist, and practice prompts.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
});

const FAQS = [
    {
        q: 'What sections does the AI Study Guide Generator create?',
        a: 'Each study guide includes an overview summary, key concept cards with optional examples, a formulas and core rules list, an interactive checkable review checklist, and self-test practice prompts.',
    },
    {
        q: 'How should I choose between Broad, Definitions, and Problem-Solving focus?',
        a: 'Choose Broad for comprehensive unit or midterm review, Key Terms & Definitions for vocabulary-heavy courses like biology or psychology, and Formulas & Problem-Solving for math, chemistry, physics, or economics exams.',
    },
    {
        q: 'Can I download or print my generated study guide?',
        a: 'Yes. You can copy the guide as Markdown, download a .md file directly, or click Print / Save PDF to open a clean printable sheet without website navigation chrome.',
    },
    {
        q: 'How much lecture text can I paste at once?',
        a: 'You can paste up to 8,000 characters per study guide. For large multi-chapter finals, generate one guide per unit and combine the downloaded Markdown files.',
    },
    {
        q: 'Do I need to create an account to use the study guide maker?',
        a: 'No sign-up or login is required. The workspace opens immediately above the fold, and pairs with the ExamGhost Chrome extension (5 free solves/day, no card) for inline coursework review.',
    },
];

export default function AiStudyGuideGeneratorPage() {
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
            'Structured key concepts with plain-English explanations and examples',
            'Dedicated formulas and core rules extraction',
            'Interactive checkable exam review checklist',
            'Markdown download and clean Print / Save PDF sheet',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        howTo: {
            name: 'How to turn raw lecture notes into an exam study guide',
            description:
                'Paste class notes, pick an exam focus, and export a structured review guide with concepts, formulas, and self-test prompts.',
            steps: [
                {
                    name: 'Paste lecture notes or textbook excerpts',
                    text: 'Copy up to 8,000 characters of class notes, Canvas module summaries, or chapter outlines into the notes box.',
                },
                {
                    name: 'Set course name and exam focus',
                    text: 'Enter your course title and choose Broad, Definitions, or Problem-Solving focus to shape the guide.',
                },
                {
                    name: 'Check off topics and export',
                    text: 'Use the interactive review checklist as you study, then copy Markdown, download .md, or print to PDF.',
                },
            ],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Paste lecture notes or textbook excerpts to build a structured exam study guide with key concepts, formulas, an interactive review checklist, and practice prompts, free with no sign-up."
            widget={<AiStudyGuideGeneratorWidget />}
            upsellProps={{
                hookBadge: 'AI exam solver',
                heading: 'Reviewing lecture slides or Canvas modules? Get quiz answers on the page',
            }}
            educationalProps={{
                howItWorksTitle: 'How to turn messy notes into an actionable study guide',
                overviewParagraphs: [
                    'Re-reading raw lecture transcripts word for word is one of the slowest ways to prepare for an exam because key definitions, equations, and testable edge cases are buried inside narrative prose.',
                    'This study guide maker reorganizes up to 8,000 characters of notes into five distinct study blocks: a high-level overview, concept cards, standalone formulas, a checkable mastery list, and open-ended practice prompts.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Paste unit notes',
                        detail: 'Drop in slide bullets, textbook summaries, or Canvas module overviews up to 8,000 characters.',
                    },
                    {
                        title: 'Target exam style',
                        detail: 'Match your exam format by selecting Broad review, Key Definitions, or Formulas & Problem-Solving.',
                    },
                    {
                        title: 'Track & practice',
                        detail: 'Check off mastered items in the interactive checklist and test recall using the generated prompts.',
                    },
                ],
                formulas: [
                    {
                        name: 'Three-Pass Exam Review Loop',
                        expression: 'Overview (5 min) → Concept Cards & Formulas (20 min) → Checklist + Prompts (15 min)',
                        explanation:
                            'Separating passive concept review from active self-testing prevents familiarity bias and highlights weak topics early.',
                    },
                ],
                referenceTable: {
                    title: 'Which exam focus mode fits your test format?',
                    headers: ['Exam focus', 'Prioritized output', 'Best for'],
                    rows: [
                        ['Broad exam review', 'Balanced concepts, rules, and prompts', 'Cumulative midterms and finals'],
                        ['Key terms & definitions', 'Vocabulary cards with concrete examples', 'Biology, Psychology, History'],
                        ['Formulas & problem-solving', 'Equations, conditions, and worked prompts', 'Calculus, Physics, Chemistry'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas Modules & Pages',
                        steps: [
                            'Open your Canvas course Modules or lecture summary pages.',
                            'Highlight and copy key objectives, vocabulary lists, or instructor review sheets.',
                            'Paste into the generator above to combine scattered pages into one checklist.',
                        ],
                    },
                    {
                        lmsName: 'Blackboard & PDF Slides',
                        steps: [
                            'Select text from your Blackboard course readings or slide handouts.',
                            'Focus on one unit or chapter at a time (under 8,000 characters) for sharper concept cards.',
                            'Export as Markdown or PDF to keep an organized binder of unit guides.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'AP Biology: Cellular respiration unit',
                        scenario: 'Condensing four metabolic stages into a single midterm guide.',
                        inputs: ['Course: AP Biology', 'Focus: Broad', 'Notes: Glycolysis through ETC'],
                        result: '5 concept cards + ATP/NADH balance rules + 4 self-test prompts.',
                        walkthrough:
                            'Organizes stage locations (cytosol vs. mitochondrial matrix vs. inner membrane) alongside net ATP yields and anaerobic NAD+ regeneration.',
                    },
                    {
                        title: 'Calculus I: Differentiation rules',
                        scenario: 'Preparing for a derivatives and related-rates quiz.',
                        inputs: ['Course: Calculus I', 'Focus: Problem-solving', 'Notes: Power, product, quotient, chain'],
                        result: 'Formula list + critical-point checklist + rate-setup prompts.',
                        walkthrough:
                            'Separates symbolic differentiation rules from the multi-step related-rates workflow so you can drill each rule cleanly.',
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
