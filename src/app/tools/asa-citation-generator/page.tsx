import React from 'react';
import type { Metadata } from 'next';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type { ToolEducationalProps } from '@/components/tools/ToolEducationalContent';
import AsaCitationWidget from '@/components/tools/widgets/citations/AsaCitationWidget';

const tool = getToolBySlug('asa-citation-generator')!;
const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'ASA Citation Generator: 6th & 7th Edition | ExamGhost';
const PAGE_DESCRIPTION =
    'Build accurate American Sociological Association (ASA 6th and 7th edition) reference lists and parenthetical in-text citations with DOI parsing online.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
    ogAlt: tool.name,
});

const FAQS = [
    {
        q: 'How is an ASA parenthetical in-text citation punctuated with page numbers?',
        a: 'In American Sociological Association style, place a colon immediately after the publication year with zero space on either side of the colon, for example (Granovetter 1973:1365) or (Mills 2000:14–16).',
    },
    {
        q: 'Does ASA use full first names or initials in the Reference list?',
        a: 'ASA style spells out authors’ full first names (plus middle initials when provided) in the Reference list. Only the first author is inverted as Last, First; co-authors remain in normal First Last order.',
    },
    {
        q: 'When does ASA switch to et al. for three or more authors?',
        a: 'For three authors, ASA writes out all three surnames on the first in-text mention: (LeCun, Bottou, and Bengio 1998), and shortens subsequent mentions to (LeCun et al. 1998). For four or more authors, ASA uses et al. from the very first in-text citation.',
    },
    {
        q: 'How many authors does an ASA Reference list entry include?',
        a: 'The ASA Style Guide lists up to ten authors in full in the Reference list, using a serial comma and and before the last author. When a source has eleven or more authors, list the first seven followed by et al.',
    },
    {
        q: 'How should I cite a journal article with a DOI versus a webpage in ASA?',
        a: 'For journal articles with a DOI, append doi:10.xxxx/... directly at the end of the entry without a retrieval date. For websites or online articles lacking a DOI, include Retrieved Month Day, Year followed by the full URL in parentheses.',
    },
];

const EDUCATIONAL_PROPS: ToolEducationalProps = {
    howItWorksTitle: 'How the ASA sociology citation generator works',
    howItWorksSteps: [
        {
            title: 'Select a sociology preset or enter metadata',
            detail: 'Pick a sample journal, book, chapter, or organization webpage, or parse a DOI, ISBN, or URL offline to populate identifier fields.',
        },
        {
            title: 'Add co-authors and pinpoint pages',
            detail: 'Add individual authors or paste a semicolon-separated author list, then enter an optional pinpoint page to generate colon-separated in-text tags.',
        },
        {
            title: 'Copy first, subsequent, and reference entries',
            detail: 'Copy the Reference list entry along with both First Mention and Subsequent Mention parenthetical citations tailored to ASA author-count rules.',
        },
    ],
    overviewParagraphs: [
        'Sociology, criminology, and social-policy courses require the American Sociological Association (ASA) Style Guide (6th and 7th editions). While ASA resembles author-date styles at a glance, its punctuation rules diverge in several important spots: in-text page references attach directly to the year with a colon and zero spaces, reference entries spell out full given names rather than abbreviating to initials, and book chapters start with a capitalized Pp. range before the book title.',
        'This browser-based ASA builder calculates every detail deterministically without sending source text to an external server. It tracks first-mention versus subsequent-mention rules for three-author papers, preserves full names up to ten authors, formats SAGE and university-press DOIs as bare doi: strings, and builds multi-source bibliographies ready for Canvas discussion boards or term papers.',
    ],
    formulas: [
        {
            name: 'ASA Journal Article & Parenthetical In-Text Formula',
            expression:
                'Reference: Last, First Middle. Year. "Article Title." Journal Name Vol(Issue):Pages. doi:10.xxxx/...\nIn-Text (with page): (Last Year:Page)',
            explanation:
                'The publication year stands alone after the author block, followed by the quoted article title, italicized journal title, compact Volume(Issue):Pages block with zero spaces around the colon, and a bare doi: identifier.',
            variables: [
                { symbol: 'Vol(Issue):Pages', meaning: 'Compact ASA periodical locator, e.g., 78(6):1360–1380' },
                { symbol: 'Year:Page', meaning: 'Zero spaces before or after the colon inside parentheses' },
            ],
        },
        {
            name: 'ASA Edited Book Chapter Formula',
            expression:
                'Last, First. Year. "Chapter Title." Pp. start–end in Book Title, edited by First Last. City: Publisher.',
            explanation:
                'Unlike APA or Chicago, ASA places the chapter page span immediately after the chapter title using capitalized Pp. followed by lowercase in before the italicized book title.',
            variables: [
                { symbol: 'Pp. start–end', meaning: 'Inclusive chapter page span preceding the edited volume title' },
                { symbol: 'edited by', meaning: 'Followed by editor names in normal First Last order' },
            ],
        },
    ],
    referenceTable: {
        title: 'ASA in-text citation rules by author count',
        caption: 'How ASA differentiates first and subsequent parenthetical citations based on authorship.',
        headers: ['Authors', 'First In-Text Citation', 'Subsequent In-Text Citations', 'Reference List Entry'],
        rows: [
            ['1 author', '(Granovetter 1973:1365)', '(Granovetter 1973:1365)', 'Granovetter, Mark S. 1973. ...'],
            ['2 authors', '(Smith and Lee 2022:18)', '(Smith and Lee 2022:18)', 'Smith, Jane, and Alex Lee. 2022. ...'],
            ['3 authors', '(LeCun, Bottou, and Bengio 1998)', '(LeCun et al. 1998)', 'All 3 full names listed'],
            ['4 to 10 authors', '(Vaswani et al. 2017:6000)', '(Vaswani et al. 2017:6000)', 'All 4–10 full names listed'],
            ['11 or more authors', '(FirstAuthor et al. Year)', '(FirstAuthor et al. Year)', 'First 7 full names, followed by et al.'],
            ['Organization', '(NIST 2024)', '(NIST 2024)', 'National Institute of Standards and Technology. 2024. ...'],
        ],
    },
    lmsSteps: [
        {
            lmsName: 'Canvas & Moodle Sociology Discussions',
            steps: [
                'Draft your weekly reading response with parenthetical ASA citations, such as (Mills 2000:14), directly inside your response paragraphs.',
                'If you cite a three-author study multiple times in one post, use the First Mention output the first time and switch to Subsequent Mention afterward.',
                'Paste the Reference List entry at the bottom of your Canvas or Moodle post under a References heading.',
            ],
        },
        {
            lmsName: 'Research Papers & Literature Reviews',
            steps: [
                'Paste each SAGE, JSTOR, or University of Chicago Press DOI into the offline parser to validate the DOI prefix and normalize the identifier.',
                'Click Add to Reference List for each reading in your syllabus so you can copy all entries together.',
                'Sort the final References section alphabetically by first author surname and apply a 0.5-inch hanging indent.',
            ],
        },
    ],
    workedExamples: [
        {
            title: 'Classic Sociology Journal Article with DOI',
            scenario: 'Citing Mark S. Granovetter’s 1973 article on page 1365 in a social-networks paper.',
            inputs: [
                'Author: Mark S. Granovetter | Year: 1973',
                'Journal: American Journal of Sociology | Vol: 78 | Issue: 6 | Pages: 1360–1380',
                'DOI: 10.1086/225469 | Pinpoint: 1365',
            ],
            result:
                'Granovetter, Mark S. 1973. "The Strength of Weak Ties." American Journal of Sociology 78(6):1360–1380. doi:10.1086/225469.',
            walkthrough:
                'The Reference entry places 1973 immediately after the inverted author name, condenses volume, issue, and pages to 78(6):1360–1380, and pairs with the parenthetical citation (Granovetter 1973:1365).',
        },
        {
            title: 'Edited Volume Chapter (Bourdieu 1986)',
            scenario: 'Formatting a foundational chapter from an edited sociology handbook.',
            inputs: [
                'Author: Pierre Bourdieu | Editor: John G. Richardson | Year: 1986',
                'Chapter: The Forms of Capital | Book: Handbook of Theory and Research for the Sociology of Education',
                'Pages: 241–258 | City: New York | Publisher: Greenwood Press',
            ],
            result:
                'Bourdieu, Pierre. 1986. "The Forms of Capital." Pp. 241–258 in Handbook of Theory and Research for the Sociology of Education, edited by John G. Richardson. New York: Greenwood Press.',
            walkthrough:
                'ASA moves the page span ahead of the book title with Pp. 241–258 in, italicizes the handbook title, and introduces the editor in normal name order after edited by.',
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
        'ASA style notice: formatting follows the ASA Style Guide (6th/7th editions). Verify whether your sociology department requires state abbreviations alongside city names (e.g., Thousand Oaks, CA) and preserve italics when pasting.',
};

export default function AsaCitationGeneratorPage() {
    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'ASA 6th/7th edition reference list formatting for journals, books, chapters, conferences, and websites',
            'First-mention vs. subsequent-mention parenthetical in-text citation generator with :page syntax',
            'Offline DOI, ISBN, and URL parser running locally in the browser',
            'Multi-source Reference List builder with one-click Copy All',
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
            h1="ASA Citation Generator"
            aeoSummary="Generate American Sociological Association (ASA 6th and 7th edition) reference entries and parenthetical in-text citations for sociology papers and discussion boards completely in your browser."
            widget={<AsaCitationWidget />}
            upsellProps={{
                hookBadge: 'In-page homework solver',
                heading: 'Studying sociology readings or Canvas discussion quizzes?',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Moodle, and D2L Brightspace.',
            }}
            educationalProps={EDUCATIONAL_PROPS}
        />
    );
}
