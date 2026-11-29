import React from 'react';
import type { Metadata } from 'next';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd, type JsonLdFaqItem } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';
import ToolPageShell from '@/components/tools/ToolPageShell';
import QuizletToAnkiWidget from '@/components/tools/widgets/anki/QuizletToAnkiWidget';

const tool = getToolBySlug('quizlet-to-anki-converter')!;

const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'Quizlet to Anki Converter (.apkg & CSV) | ExamGhost';
const PAGE_DESCRIPTION =
    'Paste any Quizlet export text, choose custom delimiters, preview term-definition pairs, and download ready-to-import Anki .apkg or CSV files.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
    ogAlt: tool.name,
});

const AEO_SUMMARY =
    'Paste exported Quizlet term-definition pairs to convert them into a downloadable Anki .apkg package, Anki import text (.txt), or UTF-8 CSV file directly in your browser. Choose tab, dash, comma, or custom delimiters, preview every card before exporting, and import your deck into Anki Desktop, AnkiDroid, or AnkiMobile without signing up.';

const HOW_IT_WORKS_STEPS = [
    {
        title: 'Export text from Quizlet',
        detail:
            'Open your Quizlet study set, click the three-dot menu, choose Export, and copy the text block using Tab or a custom separator between terms and definitions.',
    },
    {
        title: 'Select delimiters and preview cards',
        detail:
            'Paste the copied text into the converter, match the term-definition and card-row separators, and verify card counts, Cloze blanks, and tags in the live preview.',
    },
    {
        title: 'Download .apkg, .txt, or CSV',
        detail:
            'Name your deck and export a ready-to-open Anki .apkg archive with SQLite card data, an Anki 2.1 headered .txt file, or a standard UTF-8 CSV spreadsheet.',
    },
];

const OVERVIEW_PARAGRAPHS = [
    'Quizlet lets you copy any public or personal flashcard set as delimited plain text through its built-in Export menu. Converting that raw text into a clean Anki deck normally requires configuring separators manually, cleaning multi-line quotes, or installing desktop add-ons that frequently break after Anki updates.',
    'This converter runs entirely inside your browser using a pure-TypeScript RFC-4180 parser and native .apkg archive builder. Your notes stay on your device, and every card renders immediately in either a scrollable table or an interactive flip preview before you download.',
    'When your study text uses [bracketed] terms or ___ blanks, enable the Cloze option to emit standard Anki {{c1::...}} deletions alongside Basic front-and-back cards inside the same .apkg package.',
];

const FORMULAS = [
    {
        name: 'Delimiter & Quoted-Field Parsing Rule',
        expression: 'Record[i] = splitOutsideQuotes(rawText, rowSep)\n[front, back, tags] = splitOutsideQuotes(Record[i], termSep)',
        explanation:
            'Splitting only outside RFC-4180 double quotes preserves multi-line definitions and embedded commas or hyphens inside back-of-card explanations.',
        variables: [
            { symbol: 'rawText', meaning: 'Normalized Quizlet export text pasted into the editor' },
            { symbol: 'rowSep', meaning: 'Card separator (newline, blank line, semicolon, or custom)' },
            { symbol: 'termSep', meaning: 'Field separator between term, definition, and optional 3rd-column tags' },
        ],
    },
    {
        name: 'Anki 2.1 .apkg Archive Structure',
        expression: 'deck.apkg = ZIP_STORE({ "collection.anki2": SQLite3(col, notes, cards), "media": "{}" })',
        explanation:
            'An Anki package is a standard ZIP archive containing a SQLite database with note fields joined by the ASCII unit separator (0x1f), a 32-bit SHA-1 sort-field checksum (csum), and deck scheduling records.',
        variables: [
            { symbol: 'notes.flds', meaning: 'Front and Back text joined by \\x1f for Basic or Cloze note models' },
            { symbol: 'notes.csum', meaning: 'First 32 bits of the SHA-1 digest of the plain-text sort field' },
            { symbol: 'cards.did', meaning: 'Numeric deck identifier matching the custom deck entry in col.decks' },
        ],
    },
];

const REFERENCE_TABLE = {
    title: 'Quizlet Export Separator Presets & Anki Import Settings',
    caption: 'Match the export format you copied from Quizlet with the right parser preset.',
    headers: ['Preset', 'Between Term & Definition', 'Between Cards', 'Best Used When'],
    rows: [
        ['Quizlet Default (Tab)', 'Tab (\\t)', 'New line (\\n)', 'Standard single-line terms and definitions from Quizlet Export'],
        ['Custom Dash ( - )', 'Dash ( - )', 'New line (\\n)', 'Copied notes or vocabulary lists separated by spaces and a hyphen'],
        ['Blank-Line Cards', 'Custom (e.g. :: or Tab)', 'Blank line (\\n\\n)', 'Multi-line definitions or code snippets spanning multiple lines'],
        ['Anki TSV (.txt)', 'Tab (\\t) + #separator:tab', 'New line (\\n)', 'Importing into Anki Desktop with automatic deck and tag mapping'],
        ['Standard CSV (.csv)', 'Comma (,) + RFC-4180 quotes', 'New line (\\n)', 'Opening flashcards in Excel, Google Sheets, or Notion tables'],
    ],
};

const LMS_STEPS = [
    {
        lmsName: 'Exporting a Set from Quizlet',
        steps: [
            'Open the Quizlet study set you want to move into Anki.',
            'Click the three-dot More menu below the flashcard viewer and select Export.',
            'Choose Tab between term and definition and New line between rows (or Blank line for multi-line answers).',
            'Click Copy text and paste the block into the converter input above.',
        ],
    },
    {
        lmsName: 'Importing .apkg or .txt into Anki',
        steps: [
            'For .apkg files: double-click the downloaded .apkg file or choose File > Import in Anki Desktop, AnkiDroid, or AnkiMobile.',
            'Anki creates your named deck automatically with Basic and Cloze cards separated.',
            'For .txt or .csv files: open Anki Desktop, click File > Import, and choose the downloaded file.',
            'Anki reads the #separator:tab, #html:true, and #tags column:3 directives automatically on .txt exports.',
        ],
    },
];

const WORKED_EXAMPLES = [
    {
        title: 'Biology Vocabulary (Tab-Separated Export)',
        scenario: 'Converting 5 cellular-respiration cards with a 3rd tag column into an .apkg deck.',
        inputs: [
            'Term separator: Auto-detect (Tab \\t)',
            'Card separator: New line (\\n)',
            'Deck name: Biology 101: Cellular Respiration',
            'Sample row: Glycolysis<TAB>Breaks down 1 glucose into 2 pyruvate...<TAB>metabolism',
        ],
        result: 'biology-101-cellular-respiration.apkg (5 notes, 5 cards, 0 warnings)',
        walkthrough:
            'The parser detects tab separators automatically, assigns the 3rd column ("metabolism") alongside bulk deck tags, and packages all 5 notes into a valid SQLite collection inside the .apkg ZIP.',
    },
    {
        title: 'Fill-in-the-Blank Notes to Anki Cloze Deck',
        scenario: 'Turning bracketed terms and ___ blanks into Anki {{c1::...}} Cloze cards.',
        inputs: [
            'Input: The [mitochondria] produces cellular [ATP].',
            'Input: In TCP, the handshake sends ___, SYN-ACK, and ACK. <TAB> SYN',
            'Toggle enabled: Convert [blank] / ___ to Cloze',
        ],
        result: '4 Cloze notes generating 6 individual Anki review cards',
        walkthrough:
            'Bracketed phrases convert sequentially to {{c1::mitochondria}} and {{c2::ATP}}, while ___ pulls the concise Back term ("SYN") into {{c1::SYN}} and assigns the Cloze note type in collection.anki2.',
    },
];

const FAQS: JsonLdFaqItem[] = [
    {
        q: 'How do I convert a Quizlet set to Anki without paying for an add-on?',
        a: 'Open your Quizlet set, select the three-dot menu, click Export, and copy the tab-delimited text. Paste that text into this free browser converter, enter a deck name, and click Download Anki Deck (.apkg) or Download Anki Text (.txt). Both files import directly into Anki Desktop, AnkiDroid, and AnkiMobile without any paid add-on.',
    },
    {
        q: 'Should I download .apkg or CSV / Anki Text for Anki?',
        a: 'Choose .apkg when you want a self-contained deck package that opens with one click on Anki Desktop, AnkiDroid, or AnkiMobile and supports mixed Basic and Cloze cards. Choose Anki Text (.txt) if you prefer inspecting or editing #separator:tab headers before import, or CSV if you want to edit cards in Excel or Google Sheets first.',
    },
    {
        q: 'How do I fix cards where a definition contains a comma, hyphen, or multiple lines?',
        a: 'Use Tab (\\t) or a custom delimiter like :: when exporting from Quizlet so commas and hyphens inside definitions stay intact. For multi-line definitions, set Between Cards to Blank line (\\n\\n) or wrap multi-line fields in double quotes according to RFC-4180.',
    },
    {
        q: 'Does this Quizlet to Anki converter upload my flashcards to a server?',
        a: 'No. Parsing, duplicate detection, Cloze conversion, SQLite database assembly, and ZIP packaging all run 100% locally in your browser using JavaScript. Your notes and downloaded .apkg files never leave your device.',
    },
    {
        q: 'Can I generate new Anki flashcards directly from lecture PDFs or course pages?',
        a: 'Yes. If you do not have a Quizlet set yet, try the free ExamGhost AI Flashcard Generator to extract Q&A or Cloze cards from pasted lecture notes or PDFs. You can also install the ExamGhost AI Chrome extension (5 free solves/day, no card) to answer quiz and homework questions directly on Canvas or Blackboard with an explanation.',
    },
];

export default function QuizletToAnkiConverterPage() {
    const relatedTools = tool.relatedToolSlugs
        .map((slug) => getToolBySlug(slug))
        .filter((t): t is ToolDefinition => Boolean(t));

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
            'RFC-4180 Quizlet export parser with auto-detected delimiters',
            'Genuine client-side Anki .apkg (SQLite3 + ZIP) deck builder',
            'Anki 2.1 headered .txt (#separator:tab) and UTF-8 CSV export',
            'Automatic [blank] and ___ to {{c1::...}} Cloze conversion',
            'Duplicate term detection and interactive card flip preview',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        howTo: {
            name: 'How to convert Quizlet flashcards to an Anki .apkg deck',
            description:
                'Export text from Quizlet, verify delimiters in the browser converter, and download an importable Anki .apkg or .txt file.',
            steps: HOW_IT_WORKS_STEPS.map((s) => ({
                name: s.title,
                text: s.detail,
            })),
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            aeoSummary={AEO_SUMMARY}
            widget={<QuizletToAnkiWidget />}
            widgetProps={{
                urlLabel: 'www.examghost.com/tools/quizlet-to-anki-converter',
                statusLabel: 'Instant · Client-Side',
                statusTone: 'emerald',
            }}
            upsellProps={{
                hookBadge: 'In-page study & quiz solver',
                heading: 'Reviewing flashcards or course quizzes directly in your browser?',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) while studying on Canvas, Blackboard, Moodle, and Knowt.',
            }}
            educationalProps={{
                howItWorksTitle: 'How the Quizlet to Anki converter works',
                howItWorksSteps: HOW_IT_WORKS_STEPS,
                overviewParagraphs: OVERVIEW_PARAGRAPHS,
                formulas: FORMULAS,
                referenceTable: REFERENCE_TABLE,
                lmsSteps: LMS_STEPS,
                workedExamples: WORKED_EXAMPLES,
                faqs: FAQS,
                relatedTools,
                relatedLinks,
                accuracyNote:
                    'Study helper notice: Anki .apkg packages generated here use the universal Anki 2 collection.anki2 SQLite schema compatible with Anki Desktop, AnkiDroid, and AnkiMobile. Always verify imported card counts inside Anki before deleting your source Quizlet set.',
            }}
        />
    );
}
