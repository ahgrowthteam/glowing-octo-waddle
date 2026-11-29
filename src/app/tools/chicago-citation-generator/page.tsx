import React from 'react';
import type { Metadata } from 'next';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type { ToolEducationalProps } from '@/components/tools/ToolEducationalContent';
import ChicagoCitationWidget from '@/components/tools/widgets/citations/ChicagoCitationWidget';

const tool = getToolBySlug('chicago-citation-generator')!;
const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'Chicago Citation Generator (17th Edition) | ExamGhost';
const PAGE_DESCRIPTION =
    'Format books, articles, and websites in Chicago 17th edition Notes-Bibliography footnotes or Author-Date citations and export bibliographies online.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
    ogAlt: tool.name,
});

const FAQS = [
    {
        q: 'What is the difference between Chicago Notes-Bibliography and Author-Date?',
        a: 'Humanities and history courses usually assign Notes-Bibliography, which places full publication details in numbered footnotes or endnotes alongside an alphabetized bibliography. Social and physical sciences often prefer Author-Date, which uses short parenthetical citations such as (Granovetter 1973, 1365) matched to a reference list ordered by year.',
    },
    {
        q: 'How does Chicago 17th edition handle four or more authors?',
        a: 'Under Chicago 17th edition rule 14.76, footnotes and Author-Date in-text citations shorten four or more authors to the first author followed by et al. In the bibliography or reference list, Chicago lists up to ten authors in full and truncates eleven or more authors to the first seven followed by et al.',
    },
    {
        q: 'Should Chicago footnotes end with a period and separate clauses with commas?',
        a: 'Yes. A Chicago full footnote uses commas between the author, title, and publication facts inside parentheses for books, then ends with a single period after the pinpoint page number. A bibliography entry replaces those commas with periods and removes the parentheses around publisher and year.',
    },
    {
        q: 'Does this Chicago citation tool send my sources or DOIs to a server?',
        a: 'No. All DOI normalization, ISBN-10/ISBN-13 checksum validation, URL tracking cleanup, and Chicago 17th formatting run locally inside your browser without network requests or account sign-in.',
    },
    {
        q: 'How do I cite a webpage without a publication date in Chicago style?',
        a: 'When a webpage or institutional report lacks a clear publication or revision date, leave the year blank to insert n.d. or supply an access date. Chicago Notes-Bibliography records Accessed Month Day, Year immediately before the URL.',
    },
];

const EDUCATIONAL_PROPS: ToolEducationalProps = {
    howItWorksTitle: 'How the Chicago 17th citation generator works',
    howItWorksSteps: [
        {
            title: 'Load a sample or parse an identifier',
            detail: 'Click a sample source or paste a DOI, ISBN-10, ISBN-13, or URL into the offline parser to normalize identifiers and strip tracking tags.',
        },
        {
            title: 'Switch Notes-Bib or Author-Date',
            detail: 'Toggle between Notes-Bibliography (full note, shortened note, bibliography) and Author-Date (parenthetical citation and reference entry).',
        },
        {
            title: 'Copy single notes or build a bibliography',
            detail: 'Copy italicized entries straight into Word or Google Docs, or queue multiple sources in the Saved Reference List for batch export.',
        },
    ],
    overviewParagraphs: [
        'History, literature, art history, and humanities seminars rely on The Chicago Manual of Style (17th edition) because footnotes keep primary-source commentary visible without interrupting body prose. Formatting those notes by hand is error-prone because Chicago switches punctuation rules between notes and bibliographies: footnotes use normal First Last name order and commas, whereas bibliographies invert the first author to Last, First and separate fields with periods.',
        'This client-side formatter handles both Chicago systems simultaneously. Every keystroke updates the bibliography entry, full footnote, shortened footnote, and Author-Date pair in real time, applying CMOS 17th rules for 1–3 authors, 4–10 authors, 11+ authors, edited book chapters, corporate organizations, and DOI canonical links.',
    ],
    formulas: [
        {
            name: 'Chicago Notes-Bibliography: Book (Footnote vs. Bibliography)',
            expression:
                'Full Note: First Last, Title of Book (City: Publisher, Year), pinpoint.\nShort Note: Last, Short Title, pinpoint.\nBibliography: Last, First. Title of Book. City: Publisher, Year.',
            explanation:
                'Full notes enclose publication location, publisher, and year inside parentheses followed by the cited page. Bibliography entries remove the parentheses and drop pinpoint pages.',
            variables: [
                { symbol: 'Title of Book', meaning: 'Italicized book title in title case' },
                { symbol: 'pinpoint', meaning: 'Specific page or range cited in a footnote (e.g., 14–16)' },
            ],
        },
        {
            name: 'Chicago Notes-Bibliography: Journal Article with DOI',
            expression:
                'Full Note: First Last, "Article Title," Journal Name vol, no. issue (Month Year): page, https://doi.org/...\nBibliography: Last, First. "Article Title." Journal Name vol, no. issue (Month Year): pages. https://doi.org/...',
            explanation:
                'Article titles stay inside quotation marks with commas or periods tucked inside the closing quote, while the journal title is italicized and followed by volume, issue, and parenthetical date.',
            variables: [
                { symbol: 'vol, no. issue', meaning: 'Volume number and issue label separated by a comma' },
                { symbol: 'https://doi.org/...', meaning: 'Preferred permanent link for electronic journal articles' },
            ],
        },
    ],
    referenceTable: {
        title: 'Chicago 17th author truncation and punctuation rules',
        caption: 'Summary of CMOS 17th edition formatting differences across author counts and citation contexts.',
        headers: ['Author Count', 'Full Footnote (Notes-Bib)', 'Short Footnote', 'Bibliography / Reference List'],
        rows: [
            ['1 author', 'First Last', 'Last', 'Last, First.'],
            ['2 authors', 'First1 Last1 and First2 Last2', 'Last1 and Last2', 'Last1, First1, and First2 Last2.'],
            ['3 authors', 'First1 Last1, First2 Last2, and First3 Last3', 'Last1, Last2, and Last3', 'Last1, First1, First2 Last2, and First3 Last3.'],
            ['4 to 10 authors', 'First1 Last1 et al.', 'Last1 et al.', 'All 4–10 authors listed in full'],
            ['11 or more authors', 'First1 Last1 et al.', 'Last1 et al.', 'First 7 authors listed, followed by et al.'],
            ['Corporate / Organization', 'Organization Name', 'Organization Name', 'Organization Name.'],
        ],
    },
    lmsSteps: [
        {
            lmsName: 'Canvas & Blackboard History Papers',
            steps: [
                'Check your Canvas syllabus or assignment rubric to confirm whether your instructor wants Notes-Bibliography footnotes or Author-Date citations.',
                'Open your PDF reading or library permalink, copy its DOI or ISBN, and run it through the offline parser above to normalize the link.',
                'Paste the Full Footnote into Insert -> Footnote for your first citation of a source, and use the Shortened Footnote for every subsequent reference.',
            ],
        },
        {
            lmsName: 'Google Docs & Word Hanging Indents',
            steps: [
                'Build your complete bibliography queue using Add to Reference List and click Copy All.',
                'Paste the bibliography onto a new final page titled Bibliography (Notes-Bib) or References (Author-Date) sorted alphabetically by first author last name.',
                'Apply a 0.5-inch hanging indent via Format -> Align & indent -> Indentation options -> Special: Hanging.',
            ],
        },
    ],
    workedExamples: [
        {
            title: 'Journal Article in Notes-Bibliography',
            scenario: 'Citing page 1365 of Mark S. Granovetter’s 1973 American Journal of Sociology article.',
            inputs: [
                'Author: Mark S. Granovetter',
                'Journal: American Journal of Sociology, vol. 78, no. 6 (May 1973)',
                'Pages: 1360–1380 | Pinpoint: 1365 | DOI: 10.1086/225469',
            ],
            result:
                'Full Note: Mark S. Granovetter, "The Strength of Weak Ties," American Journal of Sociology 78, no. 6 (May 1973): 1365, https://doi.org/10.1086/225469.',
            walkthrough:
                'Because this is a full footnote, the author stays in First Middle Last order, the pinpoint page (1365) replaces the full page span after the colon, and the bibliography entry swaps in Last, First order with the full 1360–1380 range.',
        },
        {
            title: 'Four-Author Paper in Author-Date',
            scenario: 'Citing LeCun, Bottou, Bengio, and Haffner (1998) inside an Author-Date literature review.',
            inputs: [
                'Authors: Yann LeCun; Leon Bottou; Yoshua Bengio; Patrick Haffner',
                'Year: 1998 | Pinpoint: 2284',
            ],
            result: 'In-Text: (LeCun et al. 1998, 2284)',
            walkthrough:
                'Chicago Author-Date collapses four or more authors to the first surname plus et al. in parenthetical citations (with no comma between author and year, and a comma before the page number), while listing all four names in the Reference List.',
        },
    ],
    faqs: FAQS,
    relatedTools: tool.relatedToolSlugs
        .map((slug) => getToolBySlug(slug))
        .filter((t): t is ToolDefinition => Boolean(t)),
    relatedLinks: tool.relatedPlatformHrefs.map((href) => ({
        href,
        label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
    })),
    accuracyNote:
        'Chicago 17th edition notice: formatting follows CMOS 17th rules (including CMOS 14.76 author truncation). Confirm whether your department prefers Notes-Bibliography or Author-Date and check italics after pasting into your document editor.',
};

export default function ChicagoCitationGeneratorPage() {
    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'Chicago 17th edition Notes-Bibliography full notes, short notes, and bibliography entries',
            'Chicago 17th edition Author-Date in-text citations and reference list entries',
            'Offline DOI, ISBN-10/ISBN-13 checksum, and URL tracking-parameter parser',
            'CMOS 14.76 automatic author truncation for 1-3, 4-10, and 11+ authors',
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
            h1="Chicago Citation Generator"
            aeoSummary="Format books, journal articles, chapters, conference papers, and websites in Chicago 17th edition Notes-Bibliography (full note, short note, bibliography) or Author-Date style directly in your browser."
            widget={<ChicagoCitationWidget />}
            upsellProps={{
                hookBadge: 'Canvas quiz solver',
                heading: 'Finishing a Canvas paper or reading quiz?',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Blackboard, and Moodle.',
            }}
            educationalProps={EDUCATIONAL_PROPS}
        />
    );
}
