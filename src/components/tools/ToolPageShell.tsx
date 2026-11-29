import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FinalCta from '@/components/home/FinalCta';
import type { ToolDefinition } from '@/data/tools';
import ToolWidgetFrame, { type ToolWidgetFrameProps } from '@/components/tools/ToolWidgetFrame';
import ToolInlineUpsell, { type ToolInlineUpsellProps } from '@/components/tools/ToolInlineUpsell';
import ToolEducationalContent, { type ToolEducationalProps } from '@/components/tools/ToolEducationalContent';
import ToolPostSuccessToast from '@/components/tools/ToolPostSuccessToast';

export interface ToolBreadcrumb {
    name: string;
    href?: string;
}

export interface ToolPageShellProps {
    tool: ToolDefinition;
    jsonLd: Record<string, unknown>;
    breadcrumbs?: ToolBreadcrumb[];
    eyebrow?: string;
    h1?: string;
    aeoSummary: string;
    widget: React.ReactNode;
    widgetProps?: Partial<Omit<ToolWidgetFrameProps, 'children'>>;
    upsellProps?: Omit<ToolInlineUpsellProps, 'className'>;
    educationalProps: ToolEducationalProps;
}

export default function ToolPageShell({
    tool,
    jsonLd,
    breadcrumbs,
    eyebrow,
    h1,
    aeoSummary,
    widget,
    widgetProps,
    upsellProps,
    educationalProps,
}: ToolPageShellProps) {
    const crumbs: ToolBreadcrumb[] = breadcrumbs ?? [
        { name: 'Home', href: '/' },
        { name: 'Free Tools', href: '/tools' },
        { name: tool.shortTitle },
    ];

    return (
        <div className="min-h-screen bg-cream text-ink page-glow flex flex-col">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <Navbar />
            <main id="main-content" className="flex-1">
                <section className="pt-8 sm:pt-12 pb-10 sm:pb-14">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6">
                        <nav
                            aria-label="Breadcrumb"
                            className="text-xs font-medium text-ink-muted mb-3 flex flex-wrap items-center gap-1.5"
                        >
                            {crumbs.map((c, idx) => {
                                const isLast = idx === crumbs.length - 1;
                                return (
                                    <React.Fragment key={`${c.name}-${idx}`}>
                                        {idx > 0 && (
                                            <ChevronRight className="w-3.5 h-3.5 text-ink-muted/60 shrink-0" aria-hidden="true" />
                                        )}
                                        {c.href && !isLast ? (
                                            <Link href={c.href} className="hover:text-ink transition-colors">
                                                {c.name}
                                            </Link>
                                        ) : (
                                            <span className={isLast ? 'text-ink-secondary' : undefined} aria-current={isLast ? 'page' : undefined}>
                                                {c.name}
                                            </span>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </nav>

                        <div className="flex flex-wrap items-center gap-2 mb-4">
                            <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary bg-paper border border-ink/[0.09] rounded-full px-3.5 py-1.5 shadow-xs">
                                <span
                                    className={`w-2 h-2 rounded-full ${
                                        tool.execution === 'deterministic' ? 'bg-emeraldBrand' : 'bg-cobalt'
                                    }`}
                                    aria-hidden="true"
                                />
                                {eyebrow ?? tool.categoryLabel}
                            </span>
                            <span className="inline-flex items-center rounded-full bg-surface-subtle border border-ink/[0.08] px-3 py-1 text-xs font-medium text-ink-secondary">
                                {tool.execution === 'deterministic'
                                    ? 'Free online, runs in browser'
                                    : 'Free online, no sign-up'}
                            </span>
                        </div>

                        <h1 className="font-display text-[32px] sm:text-[44px] lg:text-[48px] font-bold tracking-[-0.035em] leading-[1.06] text-ink mb-3 max-w-4xl">
                            {h1 ?? tool.name}
                        </h1>
                        <p className="aeo-summary text-base sm:text-[17px] text-ink-muted leading-relaxed max-w-3xl mb-7">
                            {aeoSummary}
                        </p>

                        <ToolWidgetFrame
                            urlLabel={`www.examghost.com${tool.href}`}
                            statusLabel={tool.execution === 'deterministic' ? 'Instant · Client-Side' : 'AI Study Helper'}
                            statusTone={tool.execution === 'deterministic' ? 'emerald' : 'cobalt'}
                            toolSlug={tool.slug}
                            toolName={tool.shortTitle}
                            category={tool.category}
                            {...widgetProps}
                        >
                            {widget}
                        </ToolWidgetFrame>

                        <ToolInlineUpsell
                            className="mt-6"
                            slug={tool.slug}
                            toolName={tool.shortTitle}
                            category={tool.category}
                            {...upsellProps}
                        />
                    </div>
                </section>

                <ToolEducationalContent {...educationalProps} />
            </main>
            <FinalCta />
            <Footer hideCta />
            <ToolPostSuccessToast
                slug={tool.slug}
                toolName={tool.shortTitle}
                category={tool.category}
            />
        </div>
    );
}
