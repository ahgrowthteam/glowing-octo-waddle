import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiCornellNotesGeneratorWidget from '@/components/tools/widgets/ai-core/AiCornellNotesGeneratorWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'ai-cornell-notes-generator';
const PAGE_URL = `https://www.examghost.com/tools/${SLUG}`;
const PAGE_TITLE = 'AI Cornell Notes Generator (3-Pane PDF) | ExamGhost';
const PAGE_DESCRIPTION =
    'Turn lecture transcripts or textbook notes into a 3-pane Cornell Notes sheet with left-column cue questions, main notes, bottom summary, and PDF print.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
});

const FAQS = [
    {
        q: 'What is the 3-pane Cornell Notes layout?',
        a: 'The Cornell Method divides each page into three regions: a 30% left Cue Column for self-test questions, a 70% right Main Notes column for structured lecture bullets, and a full-width Summary box at the bottom.',
    },
    {
        q: 'How does Print / Save PDF work without printing website menus?',
        a: 'Clicking Print / Save PDF renders an isolated print document containing only your 3-pane Cornell sheet with dedicated @page margins, so the site navbar, upsells, and footer stay hidden.',
    },
    {
        q: 'Can I also export my Cornell notes to Notion, Obsidian, or Google Docs?',
        a: 'Yes. Use Copy or Download to save clean Markdown with headings for Cue Questions, Main Notes, and Summary that pastes cleanly into Notion, Obsidian, or Docs.',
    },
    {
        q: 'What type of input works best for the lecture notes summarizer?',
        a: 'Paste raw lecture transcripts, slide bullet dumps, or textbook sections up to 8,000 characters. Adding an optional lecture topic helps group the right-column headings cleanly.',
    },
    {
        q: 'Is this Cornell Notes generator free without creating an account?',
        a: 'Yes. Every feature (including sample presets, Markdown export, and Print / Save PDF) works directly in your browser without signing up.',
    },
];

export default function AiCornellNotesGeneratorPage() {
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
            'Authentic 3-pane Cornell layout (30% Cue Column, 70% Main Notes, bottom Summary)',
            'Automatic self-test cue question extraction from raw lecture notes',
            'Clean Print / Save PDF sheet isolated from website navigation chrome',
            'One-click Markdown copy and .md file download',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        howTo: {
            name: 'How to format lecture transcripts into 3-pane Cornell Notes',
            description:
                'Paste raw class notes or transcripts, add an optional topic, and print or download a 3-pane Cornell Notes sheet.',
            steps: [
                {
                    name: 'Paste lecture notes or transcript text',
                    text: 'Copy up to 8,000 characters of raw lecture text, captions, or reading notes into the input box.',
                },
                {
                    name: 'Generate the 3-pane Cornell sheet',
                    text: 'Click Generate Cornell Notes to populate the left Cue Questions column, right Main Notes sections, and bottom Summary.',
                },
                {
                    name: 'Review with cues and print or export',
                    text: 'Cover the right column and quiz yourself from the left cues, then click Print / Save PDF or Download Markdown.',
                },
            ],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Convert raw lecture transcripts or reading notes into a printable 3-pane Cornell Notes sheet with left-column Cue Questions (30%), right-column Main Notes (70%), and a bottom Summary, free with no login."
            widget={<AiCornellNotesGeneratorWidget />}
            upsellProps={{
                hookBadge: 'Canvas quiz solver',
                heading: 'Reviewing Canvas or Coursera lectures? Solve quiz questions on the page',
            }}
            educationalProps={{
                howItWorksTitle: 'Why the 3-pane Cornell Method boosts lecture recall',
                overviewParagraphs: [
                    'Linear lecture notes are easy to transcribe during class but awkward to review before an exam because they lack built-in self-testing prompts. The Cornell Method solves this by splitting the page into Cue Questions on the left, structured Main Notes on the right, and a synthesis Summary across the bottom.',
                    'When reviewing, you can cover the right-hand notes pane and answer each left-hand cue question aloud, then check the bottom summary to confirm you still see the big picture.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Paste raw transcript',
                        detail: 'Drop in lecture captions, Blackboard notes, or textbook excerpts up to 8,000 characters.',
                    },
                    {
                        title: 'Split cues & notes',
                        detail: 'The tool builds a 30% Cue Questions column beside 70% organized bullet sections and a bottom Summary.',
                    },
                    {
                        title: 'Print or save .md',
                        detail: 'Click Print / Save PDF for a clean Cornell binder page or download Markdown for Notion/Obsidian.',
                    },
                ],
                formulas: [
                    {
                        name: 'Cornell 5Rs Study Cycle',
                        expression: 'Record (Main Notes) → Reduce (Cue Column) → Recite (Cover Right Pane) → Reflect (Summary) → Review',
                        explanation:
                            'Spending five minutes reciting answers from the left Cue Column turns passive notes into active recall practice.',
                    },
                ],
                referenceTable: {
                    title: 'Anatomy of a 3-pane Cornell Notes sheet',
                    headers: ['Pane', 'Page share', 'Purpose during review'],
                    rows: [
                        ['Left: Cue Questions', '~30% width', 'Self-test prompts and key terms to recall without peeking'],
                        ['Right: Main Notes', '~70% width', 'Concise headings, evidence, and mechanism bullets'],
                        ['Bottom: Summary', '100% width', '2–3 sentence synthesis in plain language'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas & Coursera Video Transcripts',
                        steps: [
                            'Open the Transcript tab beneath your recorded Canvas Studio or Coursera lecture video.',
                            'Copy a 10–15 minute segment (up to 8,000 characters) and add the lecture title.',
                            'Generate the Cornell sheet and save as PDF for quick pre-exam skimming.',
                        ],
                    },
                    {
                        lmsName: 'Obsidian & Notion Study Vaults',
                        steps: [
                            'Generate Cornell notes for each weekly seminar or textbook chapter.',
                            'Click Copy or Download to export clean Markdown with H2/H3 structure.',
                            'Paste into your course notebook and link key cue questions to flashcards.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'US Government: Constitutional Federalism',
                        scenario: 'Formatting Article I enumerated powers, implied powers, and the Tenth Amendment.',
                        inputs: ['Topic: US Federalism', 'Notes: Enumerated, Necessary & Proper, 10th Amendment'],
                        result: '5 left-column cue questions + 3 grouped Main Notes headings + concise Summary.',
                        walkthrough:
                            'Cue questions ask "How did McCulloch v. Maryland expand implied powers?" directly across from the Necessary and Proper Clause notes.',
                    },
                    {
                        title: 'Biology: Light Reactions & Calvin Cycle',
                        scenario: 'Separating thylakoid membrane electron flow from stroma carbon fixation.',
                        inputs: ['Topic: Photosynthesis', 'Notes: PSII, PSI, ATP synthase, RuBisCO'],
                        result: 'Location-based Main Notes + self-test cues + 2-sentence energy summary.',
                        walkthrough:
                            'Prints on a single letter-size sheet with clear borders between cues, mechanism bullets, and summary.',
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
