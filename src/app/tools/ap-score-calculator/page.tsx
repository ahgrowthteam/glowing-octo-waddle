import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ToolPageShell from '@/components/tools/ToolPageShell';
import ApScoreWidget from '@/components/tools/widgets/grades/ApScoreWidget';
import { AP_EXAMS, getToolBySlug } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'ap-score-calculator';
const PAGE_URL = 'https://www.examghost.com/tools/ap-score-calculator';
const PAGE_TITLE = 'AP Score Calculator: 15 Exams (2026 Curves) | ExamGhost';
const PAGE_DESCRIPTION =
    'Estimate your 1-5 AP exam score across 15 College Board subjects including APUSH, Calc AB/BC, Chem, Bio, Psych, and CSA with live MCQ and FRQ sliders.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
    ogAlt: 'ExamGhost AP Score Calculator',
});

const FAQS = [
    {
        q: 'Which AP exams are supported by this AP score calculator?',
        a: 'This hub and its 15 dedicated subject pages cover AP Precalculus, AP U.S. History (APUSH), AP Macroeconomics, AP English Literature, AP Chemistry, AP Seminar, AP Calculus AB, AP Calculus BC, AP Biology, AP Psychology, AP World History, AP Computer Science A, AP Statistics, AP Physics 1, and AP English Language.',
    },
    {
        q: 'How is an AP composite score converted to a 1–5 score?',
        a: 'Each section raw score is divided by its maximum points and multiplied by that section weight times the exam composite maximum (100, 90, 108, or 80 depending on the subject). The combined composite score is then matched against released College Board 5, 4, 3, and 2 cutoff ranges.',
    },
    {
        q: 'Why do AP Calculus AB/BC, AP Macro, and AP CSA use composite maximums other than 100?',
        a: 'College Board defines historical composite scales of 108 points for AP Calculus AB/BC, 90 points for AP Macroeconomics, and 80 points for AP Computer Science A. Each subject calculator preserves its exact official composite scale and cutoffs.',
    },
    {
        q: 'Are there negative points for wrong AP multiple-choice answers?',
        a: 'No. College Board eliminated guessing penalties across AP exams, so your Section 1 score equals the number of correct multiple-choice responses with zero deduction for blanks or incorrect choices.',
    },
];

export default function ApScoreCalculatorHubPage() {
    const tool = getToolBySlug(SLUG);
    if (!tool) notFound();

    const relatedTools = tool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

    const apLinks = AP_EXAMS.map((exam) => ({
        label: exam.shortName,
        href: `/tools/ap-score-calculator/${exam.slug}`,
    }));

    const platformLinks = tool.relatedPlatformHrefs.map((href) => ({
        href,
        label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
    }));

    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            '15 College Board AP exams with subject-specific MCQ and FRQ weights',
            'Interactive range sliders synced with numeric inputs',
            'Instant 1–5 AP qualification badge and next-tier point gap',
            'Target 5 and Target 3 one-click presets for rapid planning',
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
            h1="AP Score Calculator (15 College Board Exams)"
            aeoSummary="Estimate your 1–5 AP exam score across 15 College Board subjects directly in your browser without creating an account. Switch exams in the dropdown or open any subject page below to test Section 1 MCQ and Section 2 FRQ scores."
            widget={
                <div className="space-y-5">
                    <ApScoreWidget exams={AP_EXAMS} initialExamSlug="ap-calculus-ab" isHub />
                    <div className="pt-3 border-t border-ink/[0.08]">
                        <div className="text-xs font-semibold text-ink-secondary mb-2">
                            Jump to a dedicated AP subject calculator (15 exams):
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {AP_EXAMS.map((exam) => (
                                <Link
                                    key={exam.slug}
                                    href={`/tools/ap-score-calculator/${exam.slug}`}
                                    className="inline-flex items-center rounded-full border border-ink/[0.11] bg-surface-subtle/60 hover:border-cobalt hover:text-cobalt px-3 py-1 text-xs font-medium text-ink-secondary transition-colors"
                                >
                                    {exam.shortName}
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            }
            upsellProps={{
                hookBadge: 'AP exam solver',
                heading: 'Pair AP practice tests with an on-page screenshot & exam solver',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Use the screenshot solver on AP Classroom diagrams and Khan Academy with 5 free solves/day, no card.',
            }}
            educationalProps={{
                howItWorksTitle: 'How College Board AP composite curves work',
                overviewParagraphs: [
                    'Every AP exam combines Section 1 (multiple choice, or End-of-Course Part A in AP Seminar) with Section 2 free-response tasks using fixed discipline weights. Because FRQ rubrics carry high point leverage, knowing how each section contributes to your composite score helps target your final weeks of review.',
                    'Select any of the 15 AP exams above to adjust raw Section 1 and Section 2 scores with synced sliders, compare Target 3 vs Target 5 benchmarks, or open a dedicated subject page for exam-specific formulas and cutoff tables.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Pick your AP subject',
                        detail: 'Choose from 15 College Board exams in the dropdown or open a subject link to view its custom curve and rubric breakdown.',
                    },
                    {
                        title: 'Adjust MCQ and FRQ sliders',
                        detail: 'Enter raw practice-test counts or load the Target 5 / Target 3 presets to see realistic score combinations.',
                    },
                    {
                        title: 'Identify points needed for your goal',
                        detail: 'Check your 1–5 qualification badge and the exact composite point delta required to reach the next AP tier.',
                    },
                ],
                formulas: [
                    {
                        name: 'General AP Weighted Composite Formula',
                        expression:
                            'Composite = CompositeMax * ((MCQ / MCQ_Max) * w_mcq + Sum((FRQ_i / FRQ_Max_i) * w_frq_i))',
                        explanation:
                            'Weights across Section 1 and all Section 2 components always sum to 1.00 before scaling by the subject CompositeMax (80, 90, 100, or 108).',
                        variables: [
                            { symbol: 'w_mcq', meaning: 'Decimal weight of Section 1 (e.g., 0.50 for 50%)' },
                            { symbol: 'w_frq_i', meaning: 'Decimal weight of each FRQ or performance task section' },
                        ],
                    },
                ],
                referenceTable: {
                    title: 'All 15 Supported AP Exam Weights & Cutoff Thresholds',
                    caption: 'Composite maximums, section splits, and historical cutoff targets for AP scores 5, 4, 3, and 2.',
                    headers: ['AP Exam', 'Section 1 (MCQ)', 'Composite Max', 'Score 5', 'Score 4', 'Score 3'],
                    rows: AP_EXAMS.map((e) => [
                        e.shortName,
                        `${e.mcqCount} (${Math.round(e.mcqWeight * 1000) / 10}%)`,
                        String(e.compositeMax),
                        `${e.cutoffs[5]}+`,
                        `${e.cutoffs[4]}+`,
                        `${e.cutoffs[3]}+`,
                    ]),
                },
                lmsSteps: [
                    {
                        lmsName: 'AP Classroom & Released Practice Exams',
                        steps: [
                            'Complete a timed practice section in AP Classroom or from a released College Board PDF.',
                            'Score your multiple-choice answers out of total questions and grade your FRQs item-by-item against the official rubric.',
                            'Enter both raw scores into the subject sliders to map your current composite band.',
                        ],
                    },
                    {
                        lmsName: 'Khan Academy & Course Review Modules',
                        steps: [
                            'Focus review sessions on the highest-weight units where extra raw points move your composite fastest.',
                            'Re-test weekly with our Target 5 and Target 3 presets to verify progress ahead of May testing.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'AP Calculus AB (108-Point Composite)',
                        scenario: 'A student scores 34/45 on MCQ (50% weight) and 38/54 across the 6 FRQs (50% weight).',
                        inputs: ['MCQ: 34 / 45 (50%)', 'FRQ: 38 / 54 (50%)', 'CompositeMax: 108'],
                        result: 'Composite = 78.8 / 108 -> AP Score 5',
                        walkthrough:
                            'MCQ contributes (34/45)*54 = 40.8 composite points and FRQs contribute 38.0 points, totaling 78.8 points, well above the 70-point cutoff for a 5.',
                    },
                    {
                        title: 'AP U.S. History (100-Point Composite)',
                        scenario: 'A student earns 38/55 MCQ, 6/9 SAQs, 5/7 DBQ, and 4/6 LEQ.',
                        inputs: ['MCQ: 38/55 (40%)', 'SAQs: 6/9 (20%)', 'DBQ: 5/7 (25%)', 'LEQ: 4/6 (15%)'],
                        result: 'Composite = 68.8 / 100 -> AP Score 4',
                        walkthrough:
                            'Weighted contributions are 27.64 (MCQ) + 13.33 (SAQ) + 17.86 (DBQ) + 10.00 (LEQ) = 68.8, placing solidly in the 4 band (59–72) just 4.2 points shy of a 5.',
                    },
                ],
                faqs: FAQS,
                relatedTools,
                relatedLinks: [...apLinks, ...platformLinks],
            }}
        />
    );
}
