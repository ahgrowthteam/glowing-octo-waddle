import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import EssayOutlineGeneratorWidget from '@/components/tools/widgets/ai-writing/EssayOutlineGeneratorWidget';
import { buildM5Metadata, getM5PageData } from '@/lib/tools/m5-content';

export const metadata: Metadata = buildM5Metadata('essay-outline-generator');

export default function EssayOutlineGeneratorPage() {
    const { tool, content, jsonLd, educationalProps } = getM5PageData('essay-outline-generator');

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1={content.h1}
            aeoSummary={content.aeoSummary}
            widget={<EssayOutlineGeneratorWidget />}
            upsellProps={content.upsellProps}
            educationalProps={educationalProps}
        />
    );
}
