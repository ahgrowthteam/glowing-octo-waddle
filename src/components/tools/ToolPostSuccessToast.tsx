'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { FaChrome, FaDiscord } from 'react-icons/fa';
import Ghost from '@/components/home/Ghost';
import { DEMO_URL, DISCORD_URL, INSTALL_URL } from '@/components/home/config';
import {
    TOOL_SUCCESS_EVENT,
    getToolUpsellCopy,
    isToolUpsellDismissed,
    markToolUpsellDismissed,
    type ToolSuccessDetail,
} from '@/lib/tools/upsell';

export interface ToolPostSuccessToastProps {
    slug: string;
    toolName: string;
    category?: string;
    autoShowDelayMs?: number;
}

export default function ToolPostSuccessToast({
    slug,
    toolName,
    category,
    autoShowDelayMs,
}: ToolPostSuccessToastProps) {
    const [visible, setVisible] = useState(false);
    const [detail, setDetail] = useState<ToolSuccessDetail | null>(null);
    const [step, setStep] = useState(0);

    const dismiss = useCallback(() => {
        markToolUpsellDismissed();
        setVisible(false);
    }, []);

    useEffect(() => {
        const onToolSuccess = (event: Event) => {
            if (isToolUpsellDismissed()) return;
            const custom = event as CustomEvent<ToolSuccessDetail | undefined>;
            markToolUpsellDismissed();
            setDetail(custom.detail ?? { slug, action: 'calculate' });
            setStep((s) => s + 1);
            setVisible(true);
        };

        window.addEventListener(TOOL_SUCCESS_EVENT, onToolSuccess);
        return () => {
            window.removeEventListener(TOOL_SUCCESS_EVENT, onToolSuccess);
        };
    }, [slug]);

    useEffect(() => {
        if (typeof autoShowDelayMs !== 'number' || autoShowDelayMs <= 0) return;
        const timer = window.setTimeout(() => {
            if (isToolUpsellDismissed()) return;
            markToolUpsellDismissed();
            setDetail({ slug, action: 'hub-explore' });
            setStep((s) => s + 1);
            setVisible(true);
        }, autoShowDelayMs);
        return () => {
            window.clearTimeout(timer);
        };
    }, [autoShowDelayMs, slug]);

    useEffect(() => {
        if (!visible) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                dismiss();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [visible, dismiss]);

    if (!visible) return null;

    const activeSlug = detail?.slug || slug;
    const copy = getToolUpsellCopy({
        slug: activeSlug,
        toolName,
        category,
        action: detail?.action,
        step,
    });

    return (
        <aside
            data-testid="tool-post-success-toast"
            role="region"
            aria-label="ExamGhost study extension suggestion"
            className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] [@media(max-height:520px)]:bottom-2 left-3 right-3 sm:left-auto sm:bottom-5 sm:right-5 sm:w-[400px] max-w-[calc(100vw-1.5rem)] sm:max-w-[calc(100vw-2.5rem)] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] [@media(max-height:520px)]:max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain z-40 dark-surface bg-surface-dark bg-dark-grid text-white rounded-2xl border border-white/15 p-5 [@media(max-height:520px)]:p-3.5 shadow-lift surface-dark-card animate-fade-in"
        >
            <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <Ghost size={22} />
                    <span className="inline-flex items-center rounded-full bg-[#4361EE]/25 border border-[#8EA4FF]/40 text-[#C7D0FF] text-[11px] font-semibold px-2.5 py-0.5 truncate max-w-full">
                        {copy.badge}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-emeraldBrand/20 border border-emeraldBrand/40 text-[#7EE8BE] text-[11px] font-semibold px-2.5 py-0.5 truncate">
                        5 free solves/day, no card
                    </span>
                </div>
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Dismiss study extension suggestion"
                    className="inline-flex items-center justify-center min-h-[45px] min-w-[45px] w-[45px] h-[45px] -mr-2 -mt-2 rounded-full text-white/75 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                >
                    <X className="w-4 h-4" aria-hidden="true" />
                </button>
            </div>

            <div className="mt-2.5 [@media(max-height:520px)]:mt-1.5 space-y-1.5 [@media(max-height:520px)]:space-y-0.5">
                <h2 className="font-display text-[15px] font-bold tracking-tight text-white leading-snug">
                    {copy.headline}
                </h2>
                <p className="text-xs [@media(max-height:520px)]:text-[11px] text-white/80 leading-relaxed [@media(max-height:520px)]:leading-snug">
                    {copy.body}
                </p>
            </div>

            <ul
                aria-label="ExamGhost Chrome extension highlights"
                className="mt-3 [@media(max-height:520px)]:mt-2 pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-white/90"
            >
                {copy.benefits.map((benefit) => (
                    <li key={benefit} className="inline-flex items-center gap-1.5">
                        <Check className="w-3 h-3 text-[#7EE8BE] shrink-0" aria-hidden="true" />
                        <span>{benefit}</span>
                    </li>
                ))}
            </ul>

            <div className="mt-4 [@media(max-height:520px)]:mt-2.5 flex flex-wrap items-center gap-2.5">
                <a
                    href={INSTALL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={markToolUpsellDismissed}
                    className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-full bg-paper text-ink hover:bg-cream px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                    <FaChrome className="w-3.5 h-3.5 text-cobalt shrink-0" aria-hidden="true" />
                    <span>Add to Chrome Free</span>
                </a>
                <Link
                    href="/"
                    onClick={markToolUpsellDismissed}
                    className="inline-flex items-center justify-center gap-1 min-h-[44px] rounded-full bg-white/10 border border-white/20 text-white hover:bg-white/15 px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                    <span>Visit Homepage</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </Link>
            </div>

            <div className="mt-2 [@media(max-height:520px)]:mt-1 flex items-center justify-between gap-2 text-xs text-white/70">
                <div className="flex items-center gap-3">
                    <a
                        href={DISCORD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={markToolUpsellDismissed}
                        className="inline-flex items-center gap-1.5 min-h-[44px] text-[#C7D0FF] hover:text-white underline underline-offset-4 decoration-white/30 transition-colors"
                    >
                        <FaDiscord className="w-3.5 h-3.5 text-[#8EA4FF] shrink-0" aria-hidden="true" />
                        <span>Join Discord</span>
                    </a>
                    <Link
                        href={DEMO_URL}
                        onClick={markToolUpsellDismissed}
                        className="inline-flex items-center min-h-[44px] hover:text-white underline underline-offset-4 decoration-white/30 transition-colors"
                    >
                        <span>See Demo</span>
                    </Link>
                </div>
                <button
                    type="button"
                    onClick={dismiss}
                    className="min-h-[44px] px-2 py-1 text-white/75 hover:text-white transition-colors font-medium"
                >
                    Maybe later
                </button>
            </div>
        </aside>
    );
}
