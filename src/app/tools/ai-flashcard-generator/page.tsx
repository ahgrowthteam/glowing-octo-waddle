import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiFlashcardGeneratorWidget from '@/components/tools/widgets/ai-core/AiFlashcardGeneratorWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'ai-flashcard-generator';
const PAGE_URL = `https://www.examghost.com/tools/${SLUG}`;
const PAGE_TITLE = 'AI Flashcard Generator: PDF to Anki .apkg | ExamGhost';
const PAGE_DESCRIPTION =
    'Extract text from PDFs or paste study notes to build interactive Q&A and Cloze flashcards with instant Anki .apkg, .csv, .txt, and printable PDF export.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
});

const FAQS = [
    {
        q: 'Can I turn a PDF into Anki flashcards without uploading my file to a server?',
        a: 'Yes. The PDF importer extracts text locally inside your browser (up to 10 pages and 8,000 characters) using client-side stream decoding, then sends only the extracted text you review to generate flashcards.',
    },
    {
        q: 'What is the difference between Q&A cards and Cloze deletion cards?',
        a: 'Q&A cards pair a question on the front with an explanation on the back. Cloze cards use Anki {{c1::answer}} syntax so key terms stay hidden in context until you reveal them.',
    },
    {
        q: 'Does Download .apkg create a real Anki deck package?',
        a: 'Yes. The .apkg export builds a genuine ZIP archive containing media metadata and a SQLite3 collection.anki2 database with Basic and Cloze note models, ready for Anki Desktop or AnkiDroid import.',
    },
    {
        q: 'What happens if my PDF is a scanned image without selectable text?',
        a: 'If a PDF contains only scanned page images or custom glyph encodings with fewer than 20 readable characters, the importer notifies you clearly so you can copy and paste notes directly.',
    },
    {
        q: 'Are there any limits or login gates before downloading .apkg or .csv?',
        a: 'Zero login or email verification is required. Every export button (Download .apkg, Download .csv, Download Anki .txt, and Print / Save PDF) works right away.',
    },
];

export default function AiFlashcardGeneratorPage() {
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
            'Client-side browser PDF text extraction (up to 10 pages / 8,000 characters)',
            'Interactive flip-card viewer supporting Q&A and Anki {{c1::...}} Cloze cards',
            'Direct Anki .apkg archive download with embedded SQLite3 collection',
            'RFC 4180 .csv, Anki tab-delimited .txt, and printable PDF card sheet exports',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        howTo: {
            name: 'How to turn a PDF or study notes into an Anki .apkg flashcard deck',
            description:
                'Import a text-based PDF locally or paste notes, pick Q&A or Cloze card style, preview in the flip viewer, and export to Anki .apkg or CSV.',
            steps: [
                {
                    name: 'Paste notes or import a PDF in-browser',
                    text: 'Click Choose PDF File to extract up to 10 pages locally (8,000 chars max), or paste your study notes directly.',
                },
                {
                    name: 'Pick card count and Q&A or Cloze style',
                    text: 'Select 4 to 20 cards and choose Standard Q&A, Anki Cloze ({{c1::...}}), or Mixed style.',
                },
                {
                    name: 'Study online or export to Anki',
                    text: 'Flip cards in the interactive viewer or click Download .apkg, Download .csv, Download Anki .txt, or Print / Save PDF.',
                },
            ],
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary="Turn pasted notes or client-extracted PDF text (up to 10 pages / 8,000 chars) into interactive Q&A and Cloze deletion flashcards with instant Anki .apkg, .csv, .txt, and printable PDF export."
            widget={<AiFlashcardGeneratorWidget />}
            upsellProps={{
                hookBadge: 'Exam solver',
                heading: 'Building decks while reviewing Canvas modules or online quizzes?',
            }}
            educationalProps={{
                howItWorksTitle: 'How PDF-to-Anki and Cloze flashcard generation works',
                overviewParagraphs: [
                    'Writing flashcards by hand from dense lecture slides often eats up the time meant for spaced repetition. This generator converts pasted notes, or text extracted locally from a PDF in your browser, into focused Q&A and Anki Cloze deletion cards.',
                    'Instead of locking answers behind an account or paywall, you can drill the deck immediately in the interactive flip viewer, toggle Cloze blanks on and off, and export directly to Anki (.apkg or tab-separated .txt), spreadsheet .csv, or a clean two-column printable sheet.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Import PDF or paste text',
                        detail: 'Choose a text-based PDF (processed locally up to 10 pages / 8,000 chars) or paste lecture definitions directly.',
                    },
                    {
                        title: 'Choose Q&A or Cloze',
                        detail: 'Select 4–20 cards and pick Q&A pairs, Anki {{c1::...}} Cloze deletions, or a mixed deck.',
                    },
                    {
                        title: 'Flip & export .apkg',
                        detail: 'Practice in the interactive card viewer, then export as .apkg, .csv, Anki .txt, or PDF.',
                    },
                ],
                formulas: [
                    {
                        name: 'Anki Cloze Deletion Syntax',
                        expression: '{{c1::Target Term}}   or   {{c1::Target Term::Optional Hint}}',
                        explanation:
                            'Cloze cards test recall inside a complete sentence so you remember mechanisms and relationships rather than isolated buzzwords.',
                    },
                ],
                referenceTable: {
                    title: 'Which flashcard export format should you download?',
                    headers: ['Format', 'Best destination', 'Includes Cloze syntax', 'Notes'],
                    rows: [
                        ['.apkg', 'Anki Desktop, AnkiDroid, AnkiMobile', 'Yes (Basic + Cloze models)', 'Double-click or File → Import'],
                        ['.csv', 'Excel, Google Sheets, Notion', 'Yes (plain text)', 'Columns: Front, Back, Type, Tag'],
                        ['Anki .txt', 'Anki File → Import Text', 'Yes (#separator:tab)', 'UTF-8 tab-delimited with tags'],
                        ['Print / PDF', 'Paper study cards or tablet', 'Yes', 'Clean 2-column grid without site nav'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Importing .apkg into Anki Desktop',
                        steps: [
                            'Click Download .apkg after your flashcards finish generating.',
                            'Open Anki on Windows, macOS, or Linux and choose File → Import (or double-click the .apkg file).',
                            'Cards appear under your deck title with Q&A cards mapped to Basic and {{c1::...}} cards mapped to Cloze.',
                        ],
                    },
                    {
                        lmsName: 'Importing PDF Lecture Handouts',
                        steps: [
                            'Click Choose PDF File and select a text-layer lecture PDF (for example, exported slides or syllabus readings).',
                            'The browser extracts up to 10 pages and caps output at 8,000 characters so you can trim irrelevant headers.',
                            'Click Generate Flashcards to convert the extracted text into a study deck.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'Cell Biology: Mitosis vs. Meiosis deck',
                        scenario: 'Mixed Q&A and Cloze deck from a 1-paragraph biology summary.',
                        inputs: ['Style: Mixed', 'Count: 6 cards', 'Source: Cell division notes'],
                        result: '6 tagged cards including {{c1::Prophase I}} crossing-over Cloze prompts.',
                        walkthrough:
                            'Separates ploidy outcomes (diploid vs. haploid) from stage-specific events so you do not confuse Mitosis Metaphase with Meiosis I Metaphase.',
                    },
                    {
                        title: 'Psychology: Memory systems Cloze deck',
                        scenario: 'Converting working memory and interference notes into pure Cloze cards.',
                        inputs: ['Style: Cloze', 'Count: 6 cards', 'Source: Memory consolidation notes'],
                        result: '6 Cloze cards highlighting hippocampus, cerebellum, and interference types.',
                        walkthrough:
                            'Use the Blank Cloze / Reveal Cloze toggle in the viewer before exporting to Anki .apkg.',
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
