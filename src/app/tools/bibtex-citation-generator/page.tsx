import React from 'react';
import type { Metadata } from 'next';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';
import ToolPageShell from '@/components/tools/ToolPageShell';
import type { ToolEducationalProps } from '@/components/tools/ToolEducationalContent';
import BibtexCitationWidget from '@/components/tools/widgets/citations/BibtexCitationWidget';

const tool = getToolBySlug('bibtex-citation-generator')!;
const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'BibTeX Citation Generator (.bib Export) | ExamGhost';
const PAGE_DESCRIPTION =
    'Generate valid BibTeX @article, @book, and @inproceedings entries for LaTeX and Overleaf with automatic cite keys, escaping, and .bib file download.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
    ogAlt: tool.name,
});

const HOW_TO_STEPS = [
    {
        name: 'Choose a preset or parse a DOI, ISBN, or arXiv ID',
        text: 'Select a sample conference, journal, or book preset, or paste an identifier such as 10.1109/5.726791 or arXiv:1706.03762 into the offline parser.',
    },
    {
        name: 'Verify authors, title acronyms, and citation key',
        text: 'Review the ASCII citation key (for example, vaswani2017attention), confirm LaTeX escaping for special characters, and keep acronym brace protection enabled.',
    },
    {
        name: 'Queue multiple sources and download references.bib',
        text: 'Click Add to .bib Library to collect all sources with automatic duplicate-key disambiguation, then click Copy .bib or Download .bib for Overleaf.',
    },
];

const FAQS = [
    {
        q: 'Which BibTeX entry types does this generator support?',
        a: 'It maps Journal Articles to @article, Books to @book, Conference Papers to @inproceedings, Book Chapters to @incollection, and Websites or Technical Reports to @misc, plus a manual @type override dropdown.',
    },
    {
        q: 'Why does the generator wrap acronyms like {IEEE} and {DNA} in curly braces?',
        a: 'Traditional BibTeX styles such as plain and abbrv convert title words to sentence case automatically. Wrapping uppercase acronyms or mixed-case technical terms in braces like {IEEE} or {LaTeX} protects their capitalization when compiling.',
    },
    {
        q: 'How are LaTeX special characters and Unicode diacritics handled?',
        a: 'Text fields escape ampersands (&), percent signs (%), underscores (_), dollar signs ($), hashes (#), and braces cleanly without double-escaping. Citation keys strip Unicode accents to ASCII lowercase letters and digits so pdflatex and biber compile cleanly.',
    },
    {
        q: 'What happens if two entries in my .bib library generate the same citation key?',
        a: 'When you add multiple papers by the same author from the same year to the .bib Library, the exporter tracks used keys and appends sequential letters (a, b, c) so LaTeX never throws a multiply-defined citation warning.',
    },
    {
        q: 'How do I import the downloaded .bib file into Overleaf or TeXShop?',
        a: 'Click Download .bib to save references.bib, upload it to your Overleaf project folder, and reference it in your main .tex file using \\bibliography{references} (BibTeX) or \\addbibresource{references.bib} (biblatex).',
    },
];

const EDUCATIONAL_PROPS: ToolEducationalProps = {
    howItWorksTitle: 'How to generate and export a .bib file for LaTeX',
    howItWorksSteps: HOW_TO_STEPS.map((s) => ({ title: s.name, detail: s.text })),
    overviewParagraphs: [
        'Writing computer science, mathematics, or physics papers in LaTeX or Overleaf depends on clean BibTeX records. A single unescaped ampersand in a journal name, a missing double-hyphen page range, or an uppercase acronym stripped to lowercase by plain.bst can break compilation or corrupt an entire reference section.',
        'This client-side BibTeX studio formats valid @article, @book, @inproceedings, @incollection, and @misc blocks locally in your browser. It folds diacritics into deterministic ASCII cite keys, escapes special LaTeX tokens in a single pass, preserves uppercase acronyms in curly braces, leaves url and doi strings unmangled for hyperref, and exports a ready-to-compile references.bib file.',
    ],
    formulas: [
        {
            name: 'Standard @inproceedings & @article Structure',
            expression:
                '@inproceedings{vaswani2017attention,\n  author = {Vaswani, Ashish and Shazeer, Noam and ...},\n  title = {Attention Is All You Need},\n  booktitle = {Advances in Neural Information Processing Systems ({NeurIPS})},\n  year = {2017},\n  pages = {5998--6008}\n}',
            explanation:
                'BibTeX joins multiple authors with the keyword and (never commas between people), uses double hyphens (--) for en-dash page ranges, and emits standard three-letter unquoted month macros such as may or dec.',
            variables: [
                { symbol: 'citeKey', meaning: 'ASCII key <firstAuthorLast><year><keyword> for \\cite{key}' },
                { symbol: 'a and b', meaning: 'Mandatory BibTeX delimiter separating multiple authors' },
            ],
        },
        {
            name: 'LaTeX Character Escaping & Acronym Protection',
            expression:
                '& -> \\&   |   % -> \\%   |   _ -> \\_   |   $ -> \\$   |   # -> \\#\nTitle Acronym: IEEE -> {IEEE}   |   LaTeX -> {LaTeX}',
            explanation:
                'Special TeX symbols are escaped once before acronym bracing runs, while doi and url fields keep raw characters intact for \\usepackage{url} and hyperref.',
            variables: [
                { symbol: '--', meaning: 'En-dash page separator required by BibTeX styles' },
                { symbol: '\\url{...}', meaning: 'Used inside @misc howpublished for web citations' },
            ],
        },
    ],
    referenceTable: {
        title: 'BibTeX entry types and required vs. optional fields',
        caption: 'Mapping between source types in the form and generated BibTeX blocks.',
        headers: ['Source Type', 'BibTeX @type', 'Primary Container Field', 'Common Optional Fields'],
        rows: [
            ['Journal Article', '@article', 'journal = {...}', 'volume, number, pages, month, doi, url'],
            ['Book', '@book', 'publisher = {...}', 'address, edition, isbn, doi, url'],
            ['Conference Paper', '@inproceedings', 'booktitle = {...}', 'pages, address, month, publisher, doi, url'],
            ['Book Chapter', '@incollection', 'booktitle = {...}', 'editor, pages, publisher, address, isbn'],
            ['Website / Preprint', '@misc', 'howpublished = {\\url{...}}', 'year, month, note = {Accessed: ...}, url'],
        ],
    },
    lmsSteps: [
        {
            lmsName: 'Overleaf & LaTeX Compilation',
            steps: [
                'Click Download .bib after queueing your citations in the .bib Library, then drag references.bib into the Overleaf file tree.',
                'Add \\bibliographystyle{IEEEtran} (or plain / abbrvnat) and \\bibliography{references} where your References section belongs.',
                'Cite entries inline with the generated key shown below the preview, such as \\cite{vaswani2017attention}.',
            ],
        },
        {
            lmsName: 'Gradescope & STEM Lab Submissions',
            steps: [
                'Use the offline identifier bar with arXiv IDs (for example, arXiv:1706.03762) or IEEE/ACM DOIs to populate year, month, and DOI fields fast.',
                'Check the generated key warnings if an author or year is missing before exporting your PDF to Gradescope.',
                'Use biblatex with \\usepackage[backend=biber]{biblatex} if your report mixes @misc web URLs and @article DOIs.',
            ],
        },
    ],
    workedExamples: [
        {
            title: 'Multi-Author Conference Paper (NeurIPS)',
            scenario: 'Generating an @inproceedings entry with 8 authors and a double-hyphen page span.',
            inputs: [
                'Authors: Ashish Vaswani; Noam Shazeer; Niki Parmar; ... (8 total)',
                'Title: Attention Is All You Need | Year: 2017 | Pages: 5998-6008',
            ],
            result: '@inproceedings{vaswani2017attention, author = {Vaswani, Ashish and Shazeer, Noam and ...}, pages = {5998--6008} }',
            walkthrough:
                'Every author is formatted as Last, First and joined with and, the cite key folds to vaswani2017attention, and 5998-6008 normalizes to 5998--6008.',
        },
        {
            title: 'Journal Title with Special Characters & Acronym',
            scenario: 'Escaping an ampersand and preserving IEEE casing in a title.',
            inputs: [
                'Author: Yann LeCun et al. | Title: IEEE Systems & Signal Processing',
                'Journal: Proceedings of the IEEE | Volume: 86 | Issue: 11 | Month: November',
            ],
            result: 'title = {{IEEE} Systems \\& Signal Processing}, month = nov',
            walkthrough:
                'Single-pass escaping turns & into \\&, wraps IEEE in braces so .bst files never lowercase it, and emits the unquoted BibTeX macro month = nov.',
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
        'BibTeX notice: load \\usepackage{url} or \\usepackage{hyperref} in your LaTeX preamble when using @misc entries with \\url{...} or url/doi fields.',
};

export default function BibtexCitationGeneratorPage() {
    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'Generates @article, @book, @inproceedings, @incollection, and @misc BibTeX entries',
            'Deterministic ASCII citation keys with automatic duplicate disambiguation',
            'Single-pass LaTeX escaping and uppercase acronym brace preservation',
            'Multi-entry .bib library builder and direct references.bib file download',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
        howTo: {
            name: 'How to create and download a BibTeX (.bib) bibliography',
            description:
                'Build valid BibTeX entries and export a clean references.bib file for LaTeX and Overleaf in three steps.',
            steps: HOW_TO_STEPS,
        },
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1="BibTeX Citation Generator"
            aeoSummary="Build valid @article, @book, @inproceedings, @incollection, and @misc BibTeX entries with automatic citation keys, LaTeX escaping, and one-click .bib file download directly in your browser."
            widget={<BibtexCitationWidget />}
            upsellProps={{
                hookBadge: 'Exam solver',
                heading: 'Writing CS labs or LaTeX homework?',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation, and parses equations, matrices, and LaTeX on Gradescope, zyBooks, and WeBWorK. Free plan available (5 free solves/day, no card).',
            }}
            educationalProps={EDUCATIONAL_PROPS}
        />
    );
}
