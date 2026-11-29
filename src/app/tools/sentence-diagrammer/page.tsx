import React from 'react';
import type { Metadata } from 'next';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd, type JsonLdFaqItem } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';
import ToolPageShell from '@/components/tools/ToolPageShell';
import SentenceDiagrammerWidget from '@/components/tools/widgets/nlp/SentenceDiagrammerWidget';

const tool = getToolBySlug('sentence-diagrammer')!;

const PAGE_URL = `https://www.examghost.com${tool.href}`;
const PAGE_TITLE = 'Reed-Kellogg Sentence Diagrammer (SVG) | ExamGhost';
const PAGE_DESCRIPTION =
    'Enter an English sentence to inspect subject, predicate, object, modifier, and prepositional phrase structure as an interactive downloadable SVG diagram.';

export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: tool.href as `/${string}`,
    keywords: tool.keywords,
    ogAlt: tool.name,
});

const AEO_SUMMARY =
    'Enter an English sentence to generate an interactive Reed-Kellogg grammar diagram in your browser and export it as a clean SVG file. Inspect subjects, predicates, direct objects, indirect objects, predicate nominatives, adjectives, adverbs, and prepositional phrases with zero sign-up.';

const HOW_IT_WORKS_STEPS = [
    {
        title: 'Enter or choose a sentence',
        detail:
            'Type an English sentence up to 320 characters or load one of the six classroom presets covering objects, linking verbs, questions, and prepositional phrases.',
    },
    {
        title: 'Parse parts of speech and roles',
        detail:
            'The browser-based tagger identifies parts of speech, resolves subject-verb boundaries, and maps complements, modifiers, and compound branches to Reed-Kellogg lines.',
    },
    {
        title: 'Inspect nodes and export SVG',
        detail:
            'Click any word in the SVG canvas or token strip to inspect its grammatical rule, then copy or download the standalone .svg diagram for notes or slides.',
    },
];

const OVERVIEW_PARAGRAPHS = [
    'Reed-Kellogg sentence diagramming makes English syntax visible by separating the core clause baseline from modifiers and phrase attachments. Instead of reading linear grammar labels, you can see at a glance whether a verb takes a direct object or links back to a predicate adjective.',
    'This diagrammer runs 100% locally in your browser with a deterministic English part-of-speech tagger and non-overlapping SVG geometry engine. Every vertical divider, backward-leaning complement slant, 45-degree modifier diagonal, and prepositional shelf updates instantaneously as you type.',
    'Use the interactive Grammar Inspector to click individual tokens for plain-English explanations, toggle POS tags on or off, and download clean standalone SVG artwork for worksheets or study guides.',
];

const FORMULAS = [
    {
        name: 'Core Clause Baseline: Subject | Verb',
        expression: '[Subject]  |  [Auxiliary + Main Verb]',
        explanation:
            'A horizontal baseline holds the simple subject on the left and the complete verb phrase on the right. The vertical subject-verb divider bisects the baseline completely, crossing both above and below.',
        variables: [
            { symbol: 'Subject | Verb', meaning: 'Full bisecting vertical divider separating subject and predicate' },
            { symbol: '(you)', meaning: 'Parenthesized understood subject placed on the left in imperative commands' },
        ],
    },
    {
        name: 'Complements: Direct Object vs. Linking Complement',
        expression: 'Action Verb  |  Direct Object      vs.      Linking Verb  \\  Predicate Noun / Adjective',
        explanation:
            'Transitive action verbs take a vertical divider that stops cleanly at the horizontal baseline before a direct object. Linking verbs (be, seem, become, appear) take a backward-leaning slant (\\) pointing toward the subject.',
        variables: [
            { symbol: 'Verb | DO', meaning: 'Vertical line stopping at the baseline for direct objects' },
            { symbol: 'Verb \\ PN/PA', meaning: 'Backward slant (\\) for predicate nominatives and predicate adjectives' },
        ],
    },
    {
        name: 'Modifiers, Indirect Objects & Prepositional Phrases',
        expression: 'HeadWord -> \\ Modifier     |     Verb -> \\ (x) IndirectObject     |     Head -> \\ Prep __ Object',
        explanation:
            'Adjectives, determiners, and adverbs hang on 45-degree diagonals beneath the word they modify, with elbow branches for adverbs modifying adjectives. Prepositions sit on slanted stems leading to horizontal object shelves, and indirect objects sit on a horizontal shelf beneath the verb.',
        variables: [
            { symbol: '45° slant', meaning: 'Adjective, determiner, or adverb hanging directly below its headword' },
            { symbol: '(x) shelf', meaning: 'Understood preposition stem holding an indirect object beneath a ditransitive verb' },
        ],
    },
];

const REFERENCE_TABLE = {
    title: 'Reed-Kellogg Line Convention Quick Reference',
    caption: 'Standard textbook line shapes used in the SVG diagrammer.',
    headers: ['Grammatical Element', 'Line Shape', 'Placement', 'Example'],
    rows: [
        ['Subject vs. Predicate', 'Vertical bisecting line (|)', 'Crosses above and below baseline', 'student | solved'],
        ['Direct Object', 'Vertical line stopping at baseline', 'Right of action verb', 'solved | problem'],
        ['Predicate Noun / Adjective', 'Backward slant (\\)', 'Right of linking verb toward subject', 'seemed \\ clear'],
        ['Indirect Object', 'Slanted stem (x) + horizontal shelf', 'Directly beneath ditransitive verb', 'gave -> (x) student'],
        ['Adjective / Determiner / Adverb', '45° down-right diagonal', 'Beneath modified noun or verb', 'student -> \\ curious'],
        ['Prepositional Phrase', '45° preposition stem + horizontal shelf', 'Beneath modified noun or verb', 'read -> \\ on __ grammar'],
        ['Coordinating Conjunction', 'Vertical dashed line across fork', 'Joins parallel horizontal shelves', 'Maya --- and --- Leo'],
    ],
};

const LMS_STEPS = [
    {
        lmsName: 'Canvas & Blackboard Grammar Quizzes',
        steps: [
            'Paste the quiz sentence into the input bar to isolate the simple subject and main verb on the main baseline.',
            'Check whether the divider after the verb is vertical (direct object) or slanted (predicate nominative or predicate adjective).',
            'Verify subject-verb agreement by confirming that prepositional phrases hang below nouns rather than acting as the subject.',
        ],
    },
    {
        lmsName: 'IXL ELA & Academic Editing',
        steps: [
            'Inspect 45-degree modifier diagonals to verify whether an adjective modifies a noun or an adverb modifies a verb.',
            'Test ambiguous sentences by reading the Grammar Inspector role explanations for each prepositional shelf.',
            'Compare parallel compound shelves joined by dashed conjunction lines to spot faulty parallelism in essays.',
        ],
    },
];

const WORKED_EXAMPLES = [
    {
        title: 'Transitive Action Verb with Modifiers',
        scenario: 'Diagramming a simple declarative sentence with determiners, adjectives, and a manner adverb.',
        inputs: [
            'Sentence: "The curious student solved the hard problem quickly."',
            'Subject: student (The, curious)',
            'Verb: solved (quickly) | Direct Object: problem (the, hard)',
        ],
        result: 'student | solved | problem (5 diagonal modifiers)',
        walkthrough:
            'The bisecting vertical divider separates "student" from "solved", and a baseline-stopping vertical line separates "solved" from the direct object "problem". Determiners and adjectives slant beneath their nouns while "quickly" hangs beneath "solved".',
    },
    {
        title: 'Linking Verb with Predicate Adjective & Prepositional Phrase',
        scenario: 'Distinguishing a linking complement slant (\\), a sub-modifier elbow, and an adverbial prepositional shelf.',
        inputs: [
            'Sentence: "The new formula seemed very clear to the students."',
            'Linking verb: seemed',
            'Predicate adjective: clear (modified by "very")',
        ],
        result: 'formula | seemed \\ clear + PP "to -> students"',
        walkthrough:
            'Because "seemed" is a linking verb, a backward-leaning slant (\\) precedes "clear" on the baseline, with "very" branching beneath "clear" and the prepositional phrase "to the students" hanging beneath "seemed".',
    },
];

const FAQS: JsonLdFaqItem[] = [
    {
        q: 'What is the difference between a direct object line and a predicate adjective line?',
        a: 'A direct object follows an action verb and is separated by a vertical line that stops at the baseline (Verb | Direct Object). A predicate adjective or predicate nominative follows a linking verb such as be, seem, or become and is separated by a backward-leaning slant (Verb \\ Predicate Adjective) that points back toward the subject.',
    },
    {
        q: 'How are questions and commands diagrammed in Reed-Kellogg notation?',
        a: 'Questions are mentally reordered into declarative subject-verb order so auxiliary verbs rejoin the main verb on the right side of the divider (for example, "Did the class finish?" diagrams as "class | Did finish"). Imperative commands place the implied subject "(you)" in parentheses to the left of the divider.',
    },
    {
        q: 'How does this sentence diagrammer handle prepositional phrases and compound subjects?',
        a: 'Prepositional phrases hang below the noun or verb they modify on a 45-degree slanted preposition stem connected to a horizontal object shelf. Compound subjects, compound verbs, and compound adjectives split into parallel horizontal shelves joined by a vertical dashed line labeled with the conjunction.',
    },
    {
        q: 'Can I download the sentence diagram as an SVG for Google Docs or slides?',
        a: 'Yes. Click Download .svg to save a clean, standalone vector file with an opaque white background, or click Copy SVG to paste the XML markup directly into design tools, markdown notes, or web pages.',
    },
    {
        q: 'Are heuristic client-side grammar diagrams always 100% unambiguous?',
        a: 'English syntax includes natural structural ambiguities such as where a prepositional phrase attaches or whether a word acts as a noun or verb in unusual contexts. This browser parser uses deterministic lexicon and context rules that handle standard textbook sentences reliably; always verify nuanced literary sentences against your course grammar guide.',
    },
];

export default function SentenceDiagrammerPage() {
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
            'Client-side deterministic English POS tagger and clause parser',
            'Interactive Reed-Kellogg SVG diagram with clickable grammar inspector',
            'Direct object vertical lines vs. linking complement backward slants',
            'Indirect object shelves, prepositional phrases, and compound forks',
            'Standalone .svg download and one-click SVG copy',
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
            aeoSummary={AEO_SUMMARY}
            widget={<SentenceDiagrammerWidget />}
            widgetProps={{
                urlLabel: 'www.examghost.com/tools/sentence-diagrammer',
                statusLabel: 'Instant · Client-Side',
                statusTone: 'emerald',
            }}
            upsellProps={{
                hookBadge: 'Canvas quiz solver',
                heading: 'Checking English grammar or comprehension questions in your LMS?',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Blackboard, IXL, and Canvas.',
            }}
            educationalProps={{
                howItWorksTitle: 'How the Reed-Kellogg sentence diagrammer works',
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
                    'Study helper notice: deterministic browser-side English parsing handles standard declarative, interrogative, imperative, linking, ditransitive, and compound structures cleanly, while complex multi-clause or poetic inversions should be verified against your course grammar handbook.',
            }}
        />
    );
}
