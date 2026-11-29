'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { emitToolSuccess } from '@/lib/tools/upsell';

export interface StemCopyButtonProps {
    text: string;
    slug?: string;
    label?: string;
    copiedLabel?: string;
    className?: string;
    size?: 'xs' | 'sm';
}

export function StemCopyButton({
    text,
    slug,
    label = 'Copy',
    copiedLabel = 'Copied',
    className = '',
    size = 'xs',
}: StemCopyButtonProps) {
    const [copied, setCopied] = useState(false);

    const resolveSlug = () =>
        slug ??
        (typeof window !== 'undefined'
            ? window.location.pathname.split('/').filter(Boolean).pop() || 'stem-tool'
            : 'stem-tool');

    async function handleCopy() {
        let copiedOk = false;
        try {
            await navigator.clipboard.writeText(text);
            copiedOk = true;
        } catch {
            // Fallback for restricted clipboard contexts
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try {
                copiedOk = document.execCommand('copy');
            } finally {
                document.body.removeChild(ta);
            }
        }
        if (copiedOk) {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
            emitToolSuccess({ slug: resolveSlug(), action: 'copy', label });
        }
    }

    const sizeCls =
        size === 'sm'
            ? 'px-3.5 py-2 text-xs'
            : 'px-2.5 py-1 text-[11px]';

    return (
        <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle hover:border-cobalt/40 font-medium text-ink transition-colors shrink-0 ${sizeCls} ${className}`}
        >
            {copied ? (
                <>
                    <Check className="w-3.5 h-3.5 text-emeraldBrand" aria-hidden="true" />
                    <span className="text-emeraldBrand">{copiedLabel}</span>
                </>
            ) : (
                <>
                    <Copy className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                    <span>{label}</span>
                </>
            )}
        </button>
    );
}
