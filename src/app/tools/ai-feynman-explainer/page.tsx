import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiFeynmanExplainerWidget from '@/components/tools/widgets/ai-writing/AiFeynmanExplainerWidget';
import { buildM5Metadata, getM5PageData } from '@/lib/tools/m5-content';

export const metadata: Metadata = buildM5Metadata('ai-feynman-explainer');

export default function AiFeynmanExplainerPage() {
    const { tool, content, jsonLd, educationalProps } = getM5PageData('ai-feynman-explainer');

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1={content.h1}
            aeoSummary={content.aeoSummary}
            widget={<AiFeynmanExplainerWidget />}
            upsellProps={content.upsellProps}
            educationalProps={educationalProps}
        />
    );
}
