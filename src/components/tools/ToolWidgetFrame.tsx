import React from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { DEMO_URL, INSTALL_URL } from '@/components/home/config';
import { getWidgetFooterUpsellCopy } from '@/lib/tools/upsell';

export interface ToolWidgetFrameProps {
    urlLabel: string;
    statusLabel?: string;
    statusTone?: 'emerald' | 'cobalt';
    headerAction?: React.ReactNode;
    footerBar?: React.ReactNode;
    toolSlug?: string;
    toolName?: string;
    category?: string;
    children: React.ReactNode;
    className?: string;
}

export default function ToolWidgetFrame({
    urlLabel,
    statusLabel,
    statusTone = 'emerald',
    headerAction,
    footerBar,
    toolSlug,
    toolName,
    category,
    children,
    className = '',
}: ToolWidgetFrameProps) {
    const footerCopy = getWidgetFooterUpsellCopy({
        slug: toolSlug,
        toolName,
        category,
    });

    const resolvedFooterBar =
        footerBar === undefined ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="inline-flex items-center rounded-full bg-cobalt-soft border border-cobalt/20 px-2 py-0.5 text-[11px] font-semibold text-cobalt shrink-0">
                        {footerCopy.badge}
                    </span>
                    <span className="text-ink-secondary leading-snug">{footerCopy.text}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <a
                        href={INSTALL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-cobalt hover:underline underline-offset-4"
                    >
                        Add to Chrome Free
                    </a>
                    <Link
                        href="/"
                        className="font-semibold text-ink hover:text-cobalt hover:underline underline-offset-4"
                    >
                        Visit Homepage
                    </Link>
                    <Link
                        href={DEMO_URL}
                        className="font-semibold text-ink-secondary hover:text-ink hover:underline underline-offset-4"
                    >
                        See Demo
                    </Link>
                </div>
            </div>
        ) : (
            footerBar
        );

    return (
        <div className={`relative ${className}`}>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 sm:-inset-4 rounded-[32px] bg-[radial-gradient(circle_at_30%_20%,rgba(59,91,219,0.10),transparent_65%)] -z-10"
            />
            <div className="rounded-2xl sm:rounded-3xl bg-paper p-2 sm:p-2.5 ring-1 ring-ink/[0.09] shadow-lift">
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl bg-surface-subtle border border-ink/[0.07] px-3 py-2 mb-2">
                    <span className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                    </span>
                    <span className="ml-1 flex-1 min-w-0 inline-flex items-center gap-1.5 rounded-lg bg-paper border border-ink/[0.07] px-2.5 py-1 text-[11px] font-mono text-ink-muted">
                        <Lock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{urlLabel}</span>
                    </span>
                    {headerAction}
                    {statusLabel && (
                        <span
                            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                                statusTone === 'cobalt'
                                    ? 'bg-cobalt-soft border-cobalt/20 text-cobalt'
                                    : 'bg-emeraldBrand-soft border-emeraldBrand/20 text-emeraldBrand'
                            }`}
                        >
                            <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                    statusTone === 'cobalt' ? 'bg-cobalt' : 'bg-emeraldBrand'
                                }`}
                                aria-hidden="true"
                            />
                            {statusLabel}
                        </span>
                    )}
                </div>
                <div className="rounded-xl sm:rounded-2xl border border-ink/[0.08] bg-paper p-4 sm:p-6">
                    {children}
                </div>
                {resolvedFooterBar && (
                    <div
                        data-testid="tool-widget-footer"
                        className="mt-2 px-3 py-2 rounded-xl bg-surface-subtle/60 border border-ink/[0.06] text-xs text-ink-muted"
                    >
                        {resolvedFooterBar}
                    </div>
                )}
            </div>
        </div>
    );
}
