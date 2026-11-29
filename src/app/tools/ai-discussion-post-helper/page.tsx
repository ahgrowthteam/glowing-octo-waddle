import React from 'react';
import type { Metadata } from 'next';
import ToolPageShell from '@/components/tools/ToolPageShell';
import AiDiscussionPostHelperWidget from '@/components/tools/widgets/ai-writing/AiDiscussionPostHelperWidget';
import { buildM5Metadata, getM5PageData } from '@/lib/tools/m5-content';

export const metadata: Metadata = buildM5Metadata('ai-discussion-post-helper');

export default function AiDiscussionPostHelperPage() {
    const { tool, content, jsonLd, educationalProps } = getM5PageData('ai-discussion-post-helper');

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1={content.h1}
            aeoSummary={content.aeoSummary}
            widget={<AiDiscussionPostHelperWidget />}
            upsellProps={content.upsellProps}
            educationalProps={educationalProps}
        />
    );
}
