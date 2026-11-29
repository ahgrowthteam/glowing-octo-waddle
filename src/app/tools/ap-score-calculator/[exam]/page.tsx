import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolPageShell from '@/components/tools/ToolPageShell';
import ApScoreWidget from '@/components/tools/widgets/grades/ApScoreWidget';
import { AP_EXAMS, getApExamBySlug, getToolBySlug } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';
import {
    getApExamEducationalProps,
    getApExamSeoMeta,
} from '@/app/tools/ap-score-calculator/ap-exam-content';

interface ApExamPageProps {
    params: Promise<{ exam: string }>;
}

export function generateStaticParams() {
    return AP_EXAMS.map((exam) => ({ exam: exam.slug }));
}

export async function generateMetadata({ params }: ApExamPageProps): Promise<Metadata> {
    const exam = getApExamBySlug((await params).exam);
    if (!exam) return {};

    const { title, description } = getApExamSeoMeta(exam);
    return buildToolMetadata({
        title,
        description,
        path: `/tools/ap-score-calculator/${exam.slug}`,
        keywords: exam.keywords,
        ogAlt: exam.name,
    });
}

export default async function ApExamSubpage({ params }: ApExamPageProps) {
    const exam = getApExamBySlug((await params).exam);
    const parentTool = getToolBySlug('ap-score-calculator');
    if (!exam || !parentTool) notFound();

    const relatedTools = parentTool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

    const platformLinks = parentTool.relatedPlatformHrefs.map((href) => ({
        href,
        label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
    }));

    const content = getApExamEducationalProps(exam, AP_EXAMS, relatedTools, platformLinks);
    const pageUrl = `https://www.examghost.com/tools/ap-score-calculator/${exam.slug}`;

    const examToolOverride = {
        ...parentTool,
        slug: exam.slug,
        href: `/tools/ap-score-calculator/${exam.slug}` as const,
        name: exam.name,
        shortTitle: exam.shortName,
    };

    const jsonLd = buildToolPageJsonLd({
        url: pageUrl,
        name: exam.name,
        description: content.pageDescription,
        dateModified: exam.lastModified,
        featureList: [
            `${exam.shortName} Section 1 (${exam.mcqCount} items) and FRQ sliders`,
            `${exam.compositeMax}-point composite score calculation`,
            `Live 1–5 qualification badge and ${exam.shortName} cutoff table`,
            'Target 5 and Target 3 one-click preset scenarios',
        ],
        faqs: content.faqs,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: 'AP Score Calculator', url: 'https://www.examghost.com/tools/ap-score-calculator' },
            { name: exam.shortName, url: pageUrl },
        ],
    });

    return (
        <ToolPageShell
            tool={examToolOverride}
            jsonLd={jsonLd}
            breadcrumbs={[
                { name: 'Home', href: '/' },
                { name: 'Free Tools', href: '/tools' },
                { name: 'AP Score Calculator', href: '/tools/ap-score-calculator' },
                { name: exam.shortName },
            ]}
            eyebrow={`${exam.shortName} Curve Estimator`}
            h1={content.h1}
            aeoSummary={content.aeoSummary}
            widget={<ApScoreWidget exams={AP_EXAMS} initialExamSlug={exam.slug} />}
            upsellProps={{
                heading: `Review ${exam.shortName} practice questions with an on-page AP exam solver`,
                description: `ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Use its screenshot solver on ${exam.shortName} graphs and FRQs with a free plan available (5 free solves/day, no card).`,
            }}
            educationalProps={content}
        />
    );
}
