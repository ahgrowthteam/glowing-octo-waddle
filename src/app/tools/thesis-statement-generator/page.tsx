import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import ThesisStatementGeneratorWidget from '@/components/tools/widgets/ai-writing/ThesisStatementGeneratorWidget';
import { buildM5Metadata, getM5PageData } from '@/lib/tools/m5-content';

export const metadata: Metadata = buildM5Metadata('thesis-statement-generator');

export default function ThesisStatementGeneratorPage() {
    const { tool, content, jsonLd, educationalProps } = getM5PageData('thesis-statement-generator');

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1={content.h1}
            aeoSummary={content.aeoSummary}
            widget={<ThesisStatementGeneratorWidget />}
            upsellProps={content.upsellProps}
            educationalProps={educationalProps}
        />
    );
}
