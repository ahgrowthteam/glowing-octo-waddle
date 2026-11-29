import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { FaChrome, FaDiscord } from 'react-icons/fa';
import Ghost from '@/components/home/Ghost';
import { DEMO_URL, DISCORD_URL, INSTALL_URL } from '@/components/home/config';
import { getInlineUpsellCopy } from '@/lib/tools/upsell';

export interface ToolInlineUpsellProps {
    slug?: string;
    toolName?: string;
    category?: string;
    hookBadge?: string;
    heading?: string;
    description?: string;
    compact?: boolean;
    className?: string;
}

export default function ToolInlineUpsell({
    slug,
    toolName,
    category,
    hookBadge,
    heading,
    description,
    compact = false,
    className = '',
}: ToolInlineUpsellProps) {
    const defaults = getInlineUpsellCopy({ slug, toolName, category });
    const resolvedBadge = hookBadge ?? defaults.badge;
    const resolvedHeading = heading ?? defaults.heading;
    const resolvedDescription = description ?? defaults.description;

    return (
        <aside
            aria-label="ExamGhost Chrome extension and Discord community"
            className={`relative overflow-hidden rounded-2xl dark-surface bg-surface-dark bg-dark-grid text-white border border-white/10 surface-dark-card ${
                compact ? 'p-6 sm:p-8' : 'p-7 sm:p-9 lg:p-10'
            } ${className}`}
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-16 h-64 w-80 bg-[radial-gradient(circle,rgba(59,91,219,0.28),transparent_70%)]"
            />
            <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 lg:gap-12">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5 mb-3.5">
                        <Ghost size={24} />
                        <span
                            data-testid="tool-upsell-badge"
                            className="inline-flex items-center rounded-full bg-[#4361EE]/25 border border-[#8EA4FF]/40 px-3 py-1 text-xs font-semibold text-[#C7D0FF]"
                        >
                            {resolvedBadge}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-emeraldBrand/20 border border-emeraldBrand/40 px-3 py-1 text-xs font-semibold text-[#7EE8BE]">
                            Free plan · 5 free solves/day, no card
                        </span>
                    </div>
                    <h2 className="font-display text-xl sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.18] text-white mb-3">
                        {resolvedHeading}
                    </h2>
                    <p className="text-[14.5px] text-white/75 leading-relaxed max-w-xl mb-5">
                        {resolvedDescription}
                    </p>
                    <ul
                        aria-label="ExamGhost Chrome extension highlights"
                        className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/90"
                    >
                        {defaults.benefits.map((benefit) => (
                            <li key={benefit} className="inline-flex items-center gap-1.5">
                                <Check className="w-3.5 h-3.5 text-[#7EE8BE] shrink-0" aria-hidden="true" />
                                <span>{benefit}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="flex flex-col gap-3 shrink-0 lg:w-[310px]">
                    <a
                        href={INSTALL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 min-h-[46px] rounded-full bg-paper text-ink hover:bg-cream px-6 py-2.5 text-sm font-semibold transition-colors shadow-lift whitespace-nowrap"
                    >
                        <FaChrome className="w-4 h-4 text-cobalt shrink-0" aria-hidden="true" />
                        <span>Add to Chrome Free</span>
                    </a>
                    <div className="grid grid-cols-2 gap-2.5">
                        <Link
                            href="/"
                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-full border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] hover:border-white/30 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                            <span>Visit Homepage</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-white/70 shrink-0" aria-hidden="true" />
                        </Link>
                        <a
                            href={DISCORD_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-full bg-[#5865F2]/20 border border-[#5865F2]/45 text-[#C7D0FF] hover:bg-[#5865F2]/30 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                            <FaDiscord className="w-3.5 h-3.5 text-[#8EA4FF] shrink-0" aria-hidden="true" />
                            <span>Join Discord</span>
                        </a>
                    </div>
                    <Link
                        href={DEMO_URL}
                        className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white/75 hover:text-white underline underline-offset-4 decoration-white/30 transition-colors pt-0.5"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7EE8BE] shrink-0" aria-hidden="true" />
                        <span>Try interactive Canvas demo</span>
                    </Link>
                </div>
            </div>
        </aside>
    );
}
