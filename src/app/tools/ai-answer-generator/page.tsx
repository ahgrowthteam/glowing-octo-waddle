import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiAnswerGeneratorWidget from '@/components/tools/widgets/ai-core/AiAnswerGeneratorWidget';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'ai-answer-generator';
const PAGE_URL = `https://www.examghost.com/tools/${SLUG}`;
const PAGE_TITLE = 'AI Answer Generator: Free Study Explainer | ExamGhost';
const PAGE_DESCRIPTION =
    'Paste any homework or exam review question to get a direct answer, key takeaway, numbered reasoning steps, and common pitfalls without signing up.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
});

const FAQS = [
    {
        q: 'Is the AI Answer Generator free to use without signing up?',
        a: 'Yes. You can paste a question or click a sample preset right away with zero account creation, email OTP, or credit card.',
    },
    {
        q: 'What is the difference between Concise and Step-by-Step mode?',
        a: 'Concise mode prioritizes a short direct answer plus one takeaway for quick fact checks. Step-by-step mode expands the full numbered reasoning chain and highlights common exam traps.',
    },
    {
        q: 'Which academic levels work best with the level selector?',
        a: 'High School / AP keeps terminology accessible for introductory and AP courses, Undergraduate uses standard college textbook depth, and Graduate assumes seminar-level vocabulary and derivations.',
    },
    {
        q: 'Can I paste multi-sentence prompts or multiple-choice stems?',
        a: 'Yes. The input accepts up to 8,000 characters, so you can paste the full question stem, answer choices, or a short background paragraph for context.',
    },
    {
        q: 'How can I get inline answers directly on Canvas or Blackboard?',
        a: 'Install the ExamGhost AI Chrome extension to answer quiz and homework questions on the page with an explanation across Canvas, Blackboard, Moodle, and 25+ platforms, with a free plan available (5 free solves/day, no card).',
    },
];

export default function AiAnswerGeneratorPage() {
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
            'Direct answer paired with a concise one-line key takeaway',
            'Selectable course depth (High School / AP, Undergraduate, Graduate)',
            'Toggle between concise answers and numbered step-by-step reasoning',
            'Common pitfall warning and verification note with copy/download export',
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
            aeoSummary="Paste any homework or study question to get a direct answer, one-sentence key takeaway, numbered reasoning steps, and common exam pitfalls in your browser with no sign-up."
            widget={<AiAnswerGeneratorWidget />}
            upsellProps={{
                hookBadge: 'Canvas quiz solver',
                heading: 'Want an AI quiz & homework solver directly on your Canvas or Blackboard page?',
            }}
            educationalProps={{
                howItWorksTitle: 'How structured study answers speed up exam review',
                overviewParagraphs: [
                    'Reading an unexplained answer key rarely sticks when a similar concept appears in a slightly reworded exam question. Pairing a concise direct answer with numbered reasoning steps and a common pitfall alert shows both what is true and why nearby distractors are wrong.',
                    'You can calibrate depth by course level (High School / AP, Undergraduate, or Graduate) and switch between Concise and Step-by-Step modes depending on whether you are checking a definition or reviewing a multi-part mechanism.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Paste your question stem',
                        detail: 'Enter any short-answer prompt, conceptual comparison, or multiple-choice question up to 8,000 characters, or click a sample preset.',
                    },
                    {
                        title: 'Choose level and mode',
                        detail: 'Optionally add your subject name and pick High School, Undergrad, or Grad depth along with Concise or Step-by-Step output.',
                    },
                    {
                        title: 'Check pitfalls & verify',
                        detail: 'Review the reasoning chain and common pitfall card, then cross-check key definitions against your lecture notes or textbook.',
                    },
                ],
                formulas: [
                    {
                        name: 'Four-Part Study Answer Structure',
                        expression: 'Claim (Direct Answer) → Core Rule (Takeaway) → Chain (Steps) → Boundary (Pitfall)',
                        explanation:
                            'Testing yourself against all four parts prevents surface-level memorization and helps you spot trick wording on Canvas and Blackboard quizzes.',
                    },
                ],
                referenceTable: {
                    title: 'Choosing the right mode and level setting',
                    headers: ['Setting', 'Best use case', 'Output style', 'Example subject'],
                    rows: [
                        ['Concise + High School', 'Quick vocabulary checks', '2–3 sentence answer + pitfall', 'AP US History'],
                        ['Step-by-Step + Undergrad', 'Mechanism or theory questions', 'Numbered logic chain + takeaway', 'Cell Biology'],
                        ['Step-by-Step + Grad', 'Nuanced trade-offs & assumptions', 'Technical reasoning + edge cases', 'Econometrics'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas & Blackboard Review',
                        steps: [
                            'Open graded homework feedback or a practice quiz review module in Canvas or Blackboard.',
                            'Paste the question stem and any provided data or constraints into the box above.',
                            'Read the Common Pitfall block to see why alternative interpretations fail.',
                        ],
                    },
                    {
                        lmsName: 'Active Recall Workflow',
                        steps: [
                            'Write down your own one-sentence answer before clicking Generate Answer.',
                            'Compare your logic steps against the generated reasoning breakdown.',
                            'Copy the summary into your study guide or flashcard deck for spaced review.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'Biology: Competitive vs. noncompetitive inhibition',
                        scenario: 'Undergrad biochemistry review question comparing enzyme kinetics.',
                        inputs: ['Subject: Biology', 'Level: Undergrad', 'Mode: Step-by-step'],
                        result: 'Competitive raises apparent Km with unchanged Vmax; noncompetitive lowers Vmax with unchanged Km.',
                        walkthrough:
                            'Competitive inhibitors bind the active site and can be outcompeted by excess substrate, whereas noncompetitive inhibitors bind an allosteric site and reduce active enzyme capacity regardless of substrate concentration.',
                    },
                    {
                        title: 'Computer Science: TCP vs. UDP for live video',
                        scenario: 'Comparing transport protocols for latency-sensitive media streams.',
                        inputs: ['Subject: Computer Science', 'Level: Undergrad', 'Mode: Concise'],
                        result: 'UDP avoids head-of-line blocking and retransmission delays, keeping live playback real-time.',
                        walkthrough:
                            'TCP guarantees ordered delivery via acknowledgments and retransmissions, which stalls later frames; UDP accepts occasional dropped packets so current frames arrive on time.',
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
