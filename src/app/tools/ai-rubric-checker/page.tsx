import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiRubricCheckerWidget from '@/components/tools/widgets/ai-writing/AiRubricCheckerWidget';
import { buildM5Metadata, getM5PageData } from '@/lib/tools/m5-content';

export const metadata: Metadata = buildM5Metadata('ai-rubric-checker');

export default function AiRubricCheckerPage() {
    const { tool, content, jsonLd, educationalProps } = getM5PageData('ai-rubric-checker');

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1={content.h1}
            aeoSummary={content.aeoSummary}
            widget={<AiRubricCheckerWidget />}
            upsellProps={content.upsellProps}
            educationalProps={educationalProps}
        />
    );
}
