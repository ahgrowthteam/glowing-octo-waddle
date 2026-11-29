import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiVennDiagramWidget from '@/components/tools/widgets/ai-writing/AiVennDiagramWidget';
import { buildM5Metadata, getM5PageData } from '@/lib/tools/m5-content';

export const metadata: Metadata = buildM5Metadata('ai-venn-diagram-generator');

export default function AiVennDiagramGeneratorPage() {
    const { tool, content, jsonLd, educationalProps } = getM5PageData('ai-venn-diagram-generator');

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1={content.h1}
            aeoSummary={content.aeoSummary}
            widget={<AiVennDiagramWidget />}
            upsellProps={content.upsellProps}
            educationalProps={educationalProps}
        />
    );
}
