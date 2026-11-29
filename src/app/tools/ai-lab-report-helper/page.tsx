import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiLabReportHelperWidget from '@/components/tools/widgets/ai-writing/AiLabReportHelperWidget';
import { buildM5Metadata, getM5PageData } from '@/lib/tools/m5-content';

export const metadata: Metadata = buildM5Metadata('ai-lab-report-helper');

export default function AiLabReportHelperPage() {
    const { tool, content, jsonLd, educationalProps } = getM5PageData('ai-lab-report-helper');

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1={content.h1}
            aeoSummary={content.aeoSummary}
            widget={<AiLabReportHelperWidget />}
            upsellProps={content.upsellProps}
            educationalProps={educationalProps}
        />
    );
}
