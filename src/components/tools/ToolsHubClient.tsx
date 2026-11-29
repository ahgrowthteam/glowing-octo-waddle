'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
    ArrowUpRight,
    BookOpenCheck,
    Calculator,
    FileText,
    Layers,
    MonitorCheck,
    Search,
    Sigma,
    Sparkles,
    X,
    type LucideIcon,
} from 'lucide-react';
import {
    TOOL_CATEGORIES,
    type ToolCategory,
    type ToolDefinition,
    type ToolExecutionMode,
} from '@/data/tools';
import { emitToolSuccess } from '@/lib/tools/upsell';

const CATEGORY_ICON: Record<ToolCategory, LucideIcon> = {
    'grades-gpa': Calculator,
    'ai-study': Sparkles,
    'math-stem': Sigma,
    'citations-writing': FileText,
    'flashcards-notes': Layers,
    'canvas-utilities': MonitorCheck,
};

export default function ToolsHubClient({ tools }: { tools: ToolDefinition[] }) {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<ToolCategory | 'all'>('all');
    const [execution, setExecution] = useState<ToolExecutionMode | 'all'>('all');

    const shown = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return tools.filter((t) => {
            if (category !== 'all' && t.category !== category) return false;
            if (execution !== 'all' && t.execution !== execution) return false;
            if (!needle) return true;
            const hay = `${t.name} ${t.shortTitle} ${t.tagline} ${t.categoryLabel} ${t.keywords.join(' ')}`.toLowerCase();
            return hay.includes(needle);
        });
    }, [tools, query, category, execution]);

    const categoryCount = (catId: ToolCategory | 'all') =>
        catId === 'all' ? tools.length : tools.filter((t) => t.category === catId).length;

    const chipClass = (active: boolean) =>
        `rounded-full border px-3.5 py-2 min-h-[38px] text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 ${
            active
                ? 'bg-surface-dark text-white border-surface-dark'
                : 'bg-paper border-ink/[0.12] hover:border-cobalt/40 text-ink-secondary hover:text-ink'
        }`;

    return (
        <div>
            <div className="rounded-2xl bg-paper border border-ink/[0.09] surface-card p-3.5 sm:p-4 mb-5 space-y-3.5">
                <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
                    <label className="relative lg:w-80">
                        <span className="sr-only">Search {tools.length} free student tools</span>
                        <Search
                            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
                            aria-hidden="true"
                        />
                        <input
                            id="tools-hub-search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={`Search ${tools.length} free student tools`}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper pl-10 pr-9 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 transition-colors"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-surface-subtle text-ink-muted hover:text-ink transition-colors"
                            >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                        )}
                    </label>

                    <div
                        role="group"
                        aria-label="Filter tools by execution mode"
                        className="flex flex-wrap items-center gap-2"
                    >
                        {(
                            [
                                { id: 'all', label: 'All modes' },
                                { id: 'deterministic', label: 'Browser Instant' },
                                { id: 'ai', label: 'AI Study Helper' },
                            ] as const
                        ).map((mode) => (
                            <button
                                key={mode.id}
                                type="button"
                                aria-pressed={execution === mode.id}
                                onClick={() => {
                                    setExecution(mode.id);
                                    emitToolSuccess({ slug: 'tools-hub', action: 'hub-explore', label: mode.label });
                                }}
                                className={chipClass(execution === mode.id)}
                            >
                                {mode.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div
                    role="group"
                    aria-label="Filter tools by category"
                    className="flex flex-wrap gap-2 pt-3 border-t border-ink/[0.07]"
                >
                    <button
                        type="button"
                        aria-pressed={category === 'all'}
                        onClick={() => {
                            setCategory('all');
                            emitToolSuccess({ slug: 'tools-hub', action: 'hub-explore', label: 'All' });
                        }}
                        className={chipClass(category === 'all')}
                    >
                        <span>All</span>
                        <span
                            className={
                                category === 'all' ? 'font-mono text-xs text-white/75' : 'font-mono text-xs text-ink-muted'
                            }
                        >
                            {categoryCount('all')}
                        </span>
                    </button>
                    {TOOL_CATEGORIES.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            aria-pressed={category === c.id}
                            onClick={() => {
                                setCategory(c.id);
                                emitToolSuccess({ slug: 'tools-hub', action: 'hub-explore', label: c.label });
                            }}
                            className={chipClass(category === c.id)}
                        >
                            <span>{c.label}</span>
                            <span
                                className={
                                    category === c.id
                                        ? 'font-mono text-xs text-white/75'
                                        : 'font-mono text-xs text-ink-muted'
                                }
                            >
                                {categoryCount(c.id)}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            <p className="text-xs font-medium text-ink-muted mb-4 tabular-nums" aria-live="polite">
                Showing {shown.length} of {tools.length} tools
            </p>

            {shown.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink/[0.16] bg-paper/80 px-6 py-12 text-center text-ink-muted">
                    <BookOpenCheck className="w-7 h-7 mx-auto mb-3 text-ink-muted/70" aria-hidden="true" />
                    <p className="text-sm mb-4">
                        No tools match your current filter. Try searching &ldquo;GPA&rdquo;, &ldquo;AP&rdquo;,
                        &ldquo;matrix&rdquo;, or &ldquo;flashcards&rdquo;.
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setQuery('');
                            setCategory('all');
                            setExecution('all');
                        }}
                        className="btn-soft px-5 py-2 text-sm"
                    >
                        Reset filters
                    </button>
                </div>
            ) : (
                <div className="rounded-2xl border border-ink/[0.09] bg-paper shadow-xs overflow-hidden">
                    <ul className="grid sm:grid-cols-2 lg:grid-cols-3 -mb-px -mr-px">
                        {shown.map((t) => {
                            const Icon = CATEGORY_ICON[t.category];
                            return (
                                <li key={t.slug} className="flex">
                                    <Link
                                        href={t.href}
                                        prefetch={t.shipped ? undefined : false}
                                        className="group flex flex-col w-full h-full bg-paper p-6 border-b border-r border-ink/[0.08] hover:bg-surface-subtle/40 transition-colors focus-visible:outline-2 focus-visible:outline-cobalt"
                                    >
                                        <div className="flex items-center justify-between gap-2 mb-4">
                                            <span className="inline-flex items-center gap-2 min-w-0">
                                                <span className="grid place-items-center w-8 h-8 rounded-lg bg-surface-subtle border border-ink/[0.08] text-ink shrink-0">
                                                    <Icon className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />
                                                </span>
                                                <span className="text-xs font-medium text-ink-muted truncate">
                                                    {t.categoryLabel}
                                                </span>
                                            </span>
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                                                    t.execution === 'deterministic'
                                                        ? 'bg-emeraldBrand-soft text-emeraldBrand'
                                                        : 'bg-cobalt-soft text-cobalt'
                                                }`}
                                            >
                                                {t.execution === 'deterministic' ? 'Instant' : 'AI'}
                                            </span>
                                        </div>
                                        <h3 className="font-display text-[17px] font-bold text-ink group-hover:text-cobalt transition-colors leading-snug mb-1.5">
                                            {t.name}
                                        </h3>
                                        <p className="text-[14px] text-ink-muted leading-relaxed flex-1">
                                            {t.tagline}
                                        </p>
                                        <span className="mt-4 text-xs font-semibold text-ink-secondary group-hover:text-cobalt inline-flex items-center gap-1 transition-colors">
                                            <span>Open tool</span>
                                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </div>
    );
}
