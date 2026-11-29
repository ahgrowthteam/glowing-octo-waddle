import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolPageShell from '@/components/tools/ToolPageShell';
import GpaScaleConverterWidget from '@/components/tools/widgets/grades/GpaScaleConverterWidget';
import { getToolBySlug } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'gpa-scale-converter';
const PAGE_URL = 'https://www.examghost.com/tools/gpa-scale-converter';
const PAGE_TITLE = 'GPA Scale Converter (10-pt CGPA & % to 4.0) | ExamGhost';
const PAGE_DESCRIPTION =
    'Convert 10-point CGPA (Linear and WES-style), 100-point percentage grades, and 4.33 GPA scales to a US 4.0 GPA with a full reference conversion table.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
    ogAlt: 'ExamGhost International GPA Scale Converter',
});

const FAQS = [
    {
        q: 'Should I use Linear scaling or WES-style tiered conversion for a 10-point CGPA?',
        a: 'Linear scaling divides your 10-point CGPA by 10 and multiplies by 4.0, which can underestimate high Indian or European university scores where 8.5+ represents top distinction. WES-style tiered conversion reflects standard credential evaluation brackets where 8.5 to 10.0 maps to 4.00.',
    },
    {
        q: 'How do you convert a 100-point percentage grade to a 4.0 GPA?',
        a: 'This converter displays the standard US letter-stepped 4.0 value (for example, 93%+ = 4.00, 90% = 3.70, 87% = 3.30, 83% = 3.00) alongside the proportional percentage-divided-by-25 benchmark.',
    },
    {
        q: 'How does a 4.33 GPA scale convert to a 4.0 GPA?',
        a: 'US admissions offices typically cap an A+ (4.33) at 4.00 on an unweighted 4.0 scale, while some evaluations scale proportionally by dividing by 4.33 and multiplying by 4.0. Both numbers are shown side by side.',
    },
    {
        q: 'Is an online GPA scale conversion accepted as an official transcript evaluation?',
        a: 'No. Universities and graduate programs rely on their own admissions rubric or official agencies such as WES, ECE, or Scholaro when evaluating foreign transcripts. Use this converter for planning and self-reported application estimates.',
    },
    {
        q: 'What happens if I enter a number outside the selected scale range?',
        a: 'Values outside 0–10 for 10-pt CGPA, 0–100 for percentages, or 0–4.33 for the 4.33 scale display a validation notice rather than calculating an invalid GPA.',
    },
];

export default function GpaScaleConverterPage() {
    const tool = getToolBySlug(SLUG);
    if (!tool) notFound();

    const relatedTools = tool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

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
            '10-point CGPA to 4.0 GPA conversion (Linear and WES-style tiered)',
            '100-point percentage to US 4.0 letter-stepped and proportional conversion',
            '4.33 scale to US 4.0 capped and proportional conversion',
            'Side-by-side international grading reference chart',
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
            h1="International GPA Scale Converter"
            aeoSummary="Translate 10-point CGPA, 100-point percentage averages, and 4.33 GPA scales into standard US 4.0 equivalents. Compare linear scaling against WES-style tiered benchmarks instantly in your browser."
            widget={<GpaScaleConverterWidget />}
            upsellProps={{
                hookBadge: 'Screenshot solver',
                heading: 'Keep your GPA on track across Coursera, Canvas, and Gradescope',
                description:
                    'ExamGhost is an AI Chrome extension and screenshot solver that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across 25+ learning platforms.',
            }}
            educationalProps={{
                howItWorksTitle: 'How international GPA scales map to US 4.0',
                overviewParagraphs: [
                    'Grading systems vary widely across countries and universities. Many engineering and international programs grade on a 10-point CGPA scale, Canadian and select US institutions award up to 4.33 for an A+, and European or secondary schools report numeric percentages out of 100.',
                    'Because US graduate and undergraduate applications generally ask for a 4.0 equivalent, converting accurately requires knowing whether an institution uses strict linear division or tiered letter-grade mapping. This tool shows both primary and alternate benchmarks side by side.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Enter your numeric score',
                        detail: 'Type your CGPA, percentage, or 4.33 GPA into the input box at the top of the converter.',
                    },
                    {
                        title: 'Choose your source scale',
                        detail: 'Switch between 10-pt CGPA, 100-pt %, and 4.33 Scale, plus Linear vs WES-Style Tiered for 10-point transcripts.',
                    },
                    {
                        title: 'Compare primary and alternate outputs',
                        detail: 'Review your US 4.0 GPA, the comparison benchmark, approximate percentage band, and the full reference table.',
                    },
                ],
                formulas: [
                    {
                        name: '10-Point CGPA Linear Formula',
                        expression: 'US 4.0 = (CGPA / 10) * 4.0',
                        explanation:
                            'Proportional scaling treats every 1.0 point on a 10-point transcript as 0.40 on a 4.0 scale. WES-style tiered mapping instead groups top distinction marks (8.5–10.0) at 4.00.',
                        variables: [
                            { symbol: 'CGPA', meaning: 'Cumulative Grade Point Average on a 0–10 scale' },
                        ],
                    },
                    {
                        name: '4.33 Scale to 4.0 Conversion',
                        expression: 'Capped 4.0 = min(4.00, GPA_433)  |  Proportional = (GPA_433 / 4.33) * 4.0',
                        explanation:
                            'Most US schools cap an A+ (4.33) at 4.00, whereas proportional conversions normalize the entire scale by 4.33.',
                    },
                ],
                lmsSteps: [
                    {
                        lmsName: 'University Portals & Transcripts',
                        steps: [
                            'Check whether your official transcript prints an institutional conversion key on the back page.',
                            'If your school grades on a 10-point CGPA where 8.0 or 8.5 is First Class with Distinction, compare both WES-style and Linear outputs.',
                            'For course-by-course applications, convert individual course percentages before averaging credits in our GPA Calculator.',
                        ],
                    },
                    {
                        lmsName: 'Canvas, Coursera & Gradescope',
                        steps: [
                            'Export your final course percentage from Gradescope or Canvas.',
                            'Switch this converter to 100-pt % to check both the US +/- letter step value and the proportional 4.0 value.',
                            'Record the letter equivalent to track cumulative progress across multiple semesters.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: '8.5 / 10 CGPA (Indian Engineering Scale)',
                        scenario: 'Converting an 8.5 CGPA using both Linear and WES-style tiered methods.',
                        inputs: ['Source Scale: 10-pt CGPA', 'Score: 8.50'],
                        result: 'Linear = 3.40 / 4.00  |  WES-Style = 4.00 / 4.00',
                        walkthrough:
                            'Linear scaling computes (8.5 / 10) * 4.0 = 3.40. Under WES-style tiered benchmarks where 8.5+ represents top distinction, 8.50 maps to 4.00.',
                    },
                    {
                        title: '4.15 / 4.33 Canadian University GPA',
                        scenario: 'A student at a 4.33-scale institution applying to a US 4.0 graduate program.',
                        inputs: ['Source Scale: 4.33 GPA', 'Score: 4.15'],
                        result: 'Capped = 4.00 / 4.00  |  Proportional = 3.83 / 4.00',
                        walkthrough:
                            'Capping values above 4.0 yields 4.00. Proportional scaling computes (4.15 / 4.33) * 4.0 = 3.83.',
                    },
                ],
                faqs: FAQS,
                relatedTools,
                relatedLinks,
            }}
        />
    );
}
