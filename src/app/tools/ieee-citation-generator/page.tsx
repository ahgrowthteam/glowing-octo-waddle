import React from 'react';
import type { Metadata } from 'next';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type { ToolEducationalProps } from '@/components/tools/ToolEducationalContent';
import IeeeCitationWidget from '@/components/tools/widgets/citations/IeeeCitationWidget';

const tool = getToolBySlug('ieee-citation-generator')!;
const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'IEEE Citation Generator ([1] References) | ExamGhost';
const PAGE_DESCRIPTION =
    'Generate numbered [1] IEEE citations for journals, conference papers, books, and technical websites with DOI/ISBN parsing right in your browser.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
    ogAlt: tool.name,
});

const FAQS = [
    {
        q: 'How are IEEE references ordered and numbered?',
        a: 'IEEE uses a numbered citation system ordered strictly by first appearance in your paper, not alphabetically by author surname. The first source you cite becomes [1], the second becomes [2], and repeated mentions reuse that same bracketed number.',
    },
    {
        q: 'How many authors are listed before et al. in IEEE style?',
        a: 'Per the IEEE Reference Guide, list up to six authors using initials before the surname (for example, Y. LeCun, L. Bottou, Y. Bengio, and P. Haffner). When a paper has seven or more authors, list only the first author followed by et al.',
    },
    {
        q: 'Which month abbreviations does IEEE style require?',
        a: 'IEEE abbreviates most months to three letters plus a period (Jan., Feb., Mar., Apr., Aug., Oct., Nov., Dec.), abbreviates September as Sept., and writes May, June, and July in full without periods.',
    },
    {
        q: 'Where do commas and periods go inside IEEE quotation marks?',
        a: 'IEEE places commas and periods inside the closing quotation mark of article, chapter, and conference paper titles, for example, "Attention Is All You Need," in Proc. NeurIPS.',
    },
    {
        q: 'How do I format multiple IEEE citations or page numbers in text?',
        a: 'Cite a single source as [1], a specific page as [1, p. 45], two sources as [1], [2], and three or more consecutive sources with an en-dash as [1]–[3] (or [1]–[3] without inner spaces).',
    },
];

const EDUCATIONAL_PROPS: ToolEducationalProps = {
    howItWorksTitle: 'How the IEEE bracketed citation builder works',
    howItWorksSteps: [
        {
            title: 'Pick an engineering source or parse a DOI/ISBN',
            detail: 'Load a journal, conference, book, or technical standard preset, or paste an IEEE Xplore DOI (10.1109/...) or ISBN offline.',
        },
        {
            title: 'Set the bracket index and author list',
            detail: 'Convert full given names automatically into F. M. Last initials, apply the 6-author et al. cutoff, and adjust the [N] reference number.',
        },
        {
            title: 'Reorder references in order of appearance',
            detail: 'Queue multiple sources in the Saved Reference List and move items up or down to renumber [1], [2], [3] before copying the full list.',
        },
    ],
    overviewParagraphs: [
        'Electrical engineering, computer science, robotics, and technical lab reports follow the IEEE Editorial Style Manual and IEEE Reference Guide. Unlike author-year formats, IEEE keeps prose compact with numbered brackets such as [1] or [2]–[4] keyed to a sequential reference list ordered by citation appearance rather than author surname.',
        'Every detail in this offline IEEE generator follows IEEE punctuation conventions: given names collapse to spaced initials before the surname, commas sit inside closing quotation marks on article and conference titles, months map to exact IEEE abbreviations (including Sept., June, and July), and references with seven or more authors truncate cleanly after the first author.',
    ],
    formulas: [
        {
            name: 'IEEE Journal Article Template',
            expression:
                '[N] F. M. Last, "Article Title," Journal Name, vol. X, no. Y, pp. Z–W, Mon. Year, doi: 10.xxxx/....',
            explanation:
                'Journal titles are italicized, volume and issue use lowercase abbreviations vol. and no., and page spans use pp. followed by an en-dash.',
            variables: [
                { symbol: '[N]', meaning: 'Sequential bracket number matching order of first citation in prose' },
                { symbol: 'F. M. Last', meaning: 'Spaced first and middle initials preceding the author surname' },
            ],
        },
        {
            name: 'IEEE Conference Proceedings & Online Template',
            expression:
                '[N] F. M. Last, "Paper Title," in Proc. Conference Name, City, Year, pp. Z–W.\n[N] Org Name, "Page Title." Site Name. Accessed: Mon. Day, Year. [Online]. Available: https://...',
            explanation:
                'Conference entries prepend in Proc. before the italicized conference name, whereas websites omit commas inside the title period when followed by an access statement and [Online]. Available: URL.',
            variables: [
                { symbol: 'in Proc.', meaning: 'Standard IEEE prefix for published conference proceedings' },
                { symbol: '[Online]. Available:', meaning: 'Required IEEE electronic retrieval label before a bare URL' },
            ],
        },
    ],
    referenceTable: {
        title: 'IEEE author limits, month abbreviations, and in-text brackets',
        caption: 'Quick reference for IEEE Reference Guide formatting conventions.',
        headers: ['Rule Category', 'Standard Case', 'IEEE Output Format', 'Notes'],
        rows: [
            ['1–2 authors', 'M. S. Granovetter', 'F. M. Last1 and F. M. Last2', 'No comma before and with 2 authors'],
            ['3–6 authors', '4 authors (LeCun et al.)', 'F1. L1, F2. L2, F3. L3, and F4. L4', 'Serial comma before and'],
            ['7+ authors', '8 authors (Vaswani et al.)', 'A. Vaswani et al.', 'Truncates after 1st author above 6'],
            ['Months', 'May / June / July / Sept.', 'May, June, July, Sept., Jan.–Apr., Aug., Oct.–Dec.', 'No period after May, June, July'],
            ['In-text single / range', 'Sources 1, 2, 3', '[1], [2] or [1]–[3]', 'En-dash spans 3+ contiguous numbers'],
        ],
    },
    lmsSteps: [
        {
            lmsName: 'Engineering Lab Reports & Gradescope',
            steps: [
                'Draft your Methods and Results sections first, then collect every datasheet, textbook, and paper in order of first mention.',
                'Add each source to the Saved Reference List and use the up/down arrows so [1], [2], [3] match your report text.',
                'Include pinpoint section or page notes inline where needed, for example, [1, Sec. III] or [2, p. 14].',
            ],
        },
        {
            lmsName: 'Canvas & WebAssign Technical Write-Ups',
            steps: [
                'Paste an IEEE Xplore or ACM DOI into the offline parser to auto-extract the canonical DOI string.',
                'Use the Corporate Author checkbox for NIST, IEEE Standards, or hardware datasheets authored by an organization.',
                'Click Copy All from the Saved Reference List to paste aligned bracketed entries at the end of your lab submission.',
            ],
        },
    ],
    workedExamples: [
        {
            title: 'Eight-Author Conference Paper (NeurIPS)',
            scenario: 'Applying IEEE’s >6 author et al. rule to Vaswani et al. (2017).',
            inputs: [
                'Authors: 8 authors starting with Ashish Vaswani',
                'Title: Attention Is All You Need | Conference: NeurIPS | Year: 2017 | Pages: 5998–6008',
            ],
            result:
                '[1] A. Vaswani et al., "Attention Is All You Need," in Proc. Advances in Neural Information Processing Systems (NeurIPS), Long Beach, CA, USA, Dec. 2017, pp. 5998–6008.',
            walkthrough:
                'Because the paper has eight authors (more than six), IEEE truncates to A. Vaswani et al., keeps the comma inside the paper title quotes, and abbreviates December to Dec.',
        },
        {
            title: 'Four-Author IEEE Journal Paper',
            scenario: 'Formatting a four-author paper from Proceedings of the IEEE.',
            inputs: [
                'Authors: Yann LeCun; Leon Bottou; Yoshua Bengio; Patrick Haffner',
                'Journal: Proceedings of the IEEE | vol. 86 | no. 11 | pp. 2278–2324 | Nov. 1998 | doi: 10.1109/5.726791',
            ],
            result:
                '[1] Y. LeCun, L. Bottou, Y. Bengio, and P. Haffner, "Gradient-Based Learning Applied to Document Recognition," Proceedings of the IEEE, vol. 86, no. 11, pp. 2278–2324, Nov. 1998, doi: 10.1109/5.726791.',
            walkthrough:
                'With four authors (within IEEE’s 1–6 limit), every author is printed as Initial. Surname with a serial comma before and, followed by vol., no., pp., Nov. 1998, and doi:.',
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
        'IEEE style notice: numbered references must appear in order of first citation in your paper. Confirm whether your instructor wants [1]–[3] ranges or individual brackets [1], [2], [3].',
};

export default function IeeeCitationGeneratorPage() {
    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'Bracketed [1] IEEE references for journals, conferences, books, chapters, and websites',
            'Automatic F. M. Last initial formatting and >6 author et al. truncation',
            'Official IEEE month abbreviations and comma-inside-quotes punctuation',
            'Reorderable multi-source bibliography queue with instant renumbering',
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
            h1="IEEE Citation Generator"
            aeoSummary="Format numbered [1] IEEE citations for journal articles, conference proceedings, books, chapters, and technical websites with automatic F. M. Last initials and sequential list reordering in your browser."
            widget={<IeeeCitationWidget />}
            upsellProps={{
                hookBadge: 'Screenshot solver',
                heading: 'Prepping engineering problem sets on WebAssign or Canvas?',
                description:
                    'ExamGhost is an AI Chrome extension and screenshot solver that answers quiz and homework questions on the page, with an explanation. Check circuits, graphs, and engineering problems on WebAssign, Gradescope, and Canvas (5 free solves/day, no card).',
            }}
            educationalProps={EDUCATIONAL_PROPS}
        />
    );
}
