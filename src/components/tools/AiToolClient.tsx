'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowUpRight, Check, Copy, Download, Sparkles } from 'lucide-react';
import { FaChrome, FaDiscord } from 'react-icons/fa';
import type { AiToolId } from '@/data/tools';
import { DISCORD_URL, INSTALL_URL } from '@/components/home/config';
import { emitToolSuccess, getRateLimitUpsellCopy } from '@/lib/tools/upsell';

export type AiToolState = 'idle' | 'loading' | 'success' | 'error';

export interface AiApiErrorPayload {
    ok?: false;
    error?: string;
    code?: string;
    retryAfterSeconds?: number;
}

export interface AiApiSuccessPayload<TResult> {
    ok: true;
    tool: AiToolId;
    model: string;
    cached?: boolean;
    result: TResult;
}

export function useAiTool<TInput extends Record<string, unknown>, TResult>(toolId: AiToolId) {
    const [status, setStatus] = useState<AiToolState>('idle');
    const [data, setData] = useState<TResult | null>(null);
    const [model, setModel] = useState<string | null>(null);
    const [cached, setCached] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [errorCode, setErrorCode] = useState<string | null>(null);
    const [retryAfterSeconds, setRetryAfterSeconds] = useState<number | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);
    const requestIdRef = useRef<number>(0);
    const upsellTimerRef = useRef<number | null>(null);

    const clearUpsellTimer = useCallback(() => {
        if (upsellTimerRef.current !== null && typeof window !== 'undefined') {
            window.clearTimeout(upsellTimerRef.current);
            upsellTimerRef.current = null;
        }
    }, []);

    useEffect(() => {
        return () => {
            clearUpsellTimer();
            abortControllerRef.current?.abort();
        };
    }, [clearUpsellTimer]);

    const reset = useCallback(() => {
        clearUpsellTimer();
        requestIdRef.current += 1;
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        setStatus('idle');
        setData(null);
        setModel(null);
        setCached(false);
        setError(null);
        setErrorCode(null);
        setRetryAfterSeconds(null);
    }, [clearUpsellTimer]);

    const run = useCallback(
        async (input: TInput): Promise<TResult | null> => {
            clearUpsellTimer();
            const requestId = ++requestIdRef.current;
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            const controller = new AbortController();
            abortControllerRef.current = controller;

            setStatus('loading');
            setError(null);
            setErrorCode(null);
            setRetryAfterSeconds(null);

            try {
                const res = await fetch('/api/tools/ai', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ tool: toolId, input }),
                    signal: controller.signal,
                });

                const headerRetry = res.headers.get('Retry-After');
                const parsedHeaderRetry = headerRetry ? Number(headerRetry) : null;

                let json: AiApiSuccessPayload<TResult> | AiApiErrorPayload | null = null;
                try {
                    json = (await res.json()) as AiApiSuccessPayload<TResult> | AiApiErrorPayload;
                } catch {
                    json = null;
                }

                if (requestId !== requestIdRef.current || controller.signal.aborted) {
                    return null;
                }

                if (!res.ok || !json || !('ok' in json) || !json.ok) {
                    const errJson = (json ?? {}) as AiApiErrorPayload;
                    setStatus('error');
                    setErrorCode(errJson.code ?? `HTTP_${res.status}`);
                    setError(
                        errJson.error ??
                            (res.status === 413
                                ? 'Your input exceeds the character limit. Trim the text and try again.'
                                : res.status === 429
                                  ? 'Rate limit reached. Wait a moment before sending another request.'
                                  : 'Unable to process this request right now.')
                    );
                    const retryVal =
                        typeof errJson.retryAfterSeconds === 'number'
                            ? errJson.retryAfterSeconds
                            : Number.isFinite(parsedHeaderRetry)
                              ? parsedHeaderRetry
                              : null;
                    setRetryAfterSeconds(retryVal);
                    return null;
                }

                setData(json.result);
                setModel(json.model);
                setCached(Boolean(json.cached));
                setStatus('success');
                if (typeof window !== 'undefined') {
                    clearUpsellTimer();
                    upsellTimerRef.current = window.setTimeout(() => {
                        upsellTimerRef.current = null;
                        emitToolSuccess({ slug: toolId, action: 'ai-success' });
                    }, 1000);
                }
                return json.result;
            } catch (err) {
                if (
                    requestId !== requestIdRef.current ||
                    controller.signal.aborted ||
                    (err instanceof DOMException && err.name === 'AbortError')
                ) {
                    return null;
                }
                setStatus('error');
                setErrorCode('NETWORK_ERROR');
                setError('Network error while contacting the AI tool service. Check your connection and try again.');
                return null;
            } finally {
                if (abortControllerRef.current === controller) {
                    abortControllerRef.current = null;
                }
            }
        },
        [toolId, clearUpsellTimer]
    );

    return {
        status,
        data,
        model,
        cached,
        error,
        errorCode,
        retryAfterSeconds,
        run,
        reset,
    };
}

export function AiCharCounter({ value, max = 8000 }: { value: string; max?: number }) {
    const len = value.length;
    const ratio = max > 0 ? len / max : 0;
    const toneClass =
        len > max
            ? 'text-red-600 font-semibold'
            : ratio >= 0.9
              ? 'text-amber-700 font-medium'
              : 'text-ink-muted';

    return (
        <span className={`font-mono text-xs tabular-nums ${toneClass}`}>
            {len.toLocaleString('en-US')} / {max.toLocaleString('en-US')} chars
        </span>
    );
}

export function AiPresetBar({
    presets,
    label = 'Try a sample:',
}: {
    presets: { label: string; onSelect: () => void }[];
    label?: string;
}) {
    if (presets.length === 0) return null;
    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-ink-muted inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                {label}
            </span>
            {presets.map((p) => (
                <button
                    key={p.label}
                    type="button"
                    onClick={p.onSelect}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    {p.label}
                </button>
            ))}
        </div>
    );
}

export function AiErrorBanner({
    error,
    code,
    retryAfterSeconds,
    toolSlug,
}: {
    error: string;
    code?: string | null;
    retryAfterSeconds?: number | null;
    toolSlug?: string;
}) {
    const isRateLimited = code === 'RATE_LIMITED';
    const resolvedSlug =
        toolSlug ??
        (typeof window !== 'undefined'
            ? window.location.pathname.split('/').filter(Boolean).pop() || 'ai-tool'
            : 'ai-tool');
    const rateCopy = isRateLimited ? getRateLimitUpsellCopy({ slug: resolvedSlug }) : null;

    return (
        <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-ink space-y-2.5"
        >
            <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                    <p className="font-semibold text-red-900">{error}</p>
                    {isRateLimited && typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0 && (
                        <p className="text-xs text-red-800">
                            Retry available in about <span className="font-mono font-semibold">{retryAfterSeconds}s</span>.
                        </p>
                    )}
                </div>
            </div>
            {isRateLimited && rateCopy && (
                <div className="rounded-xl border border-ink/[0.08] bg-paper p-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-cobalt-soft border border-cobalt/20 px-2.5 py-0.5 text-[11px] font-semibold text-cobalt">
                            {rateCopy.badge}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-emeraldBrand-soft border border-emeraldBrand/20 px-2.5 py-0.5 text-[11px] font-semibold text-emeraldBrand">
                            5 free solves/day, no card
                        </span>
                    </div>
                    <p className="font-display text-sm font-bold text-ink">{rateCopy.headline}</p>
                    <p className="text-xs text-ink-muted leading-relaxed">{rateCopy.body}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <a
                            href={INSTALL_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-surface-dark text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-ink-secondary transition-colors"
                        >
                            <FaChrome className="w-3.5 h-3.5 text-sky" aria-hidden="true" />
                            <span>Add to Chrome Free</span>
                        </a>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1 rounded-full border border-ink/[0.14] bg-paper text-ink px-3.5 py-1.5 text-xs font-semibold hover:bg-surface-subtle transition-colors"
                        >
                            <span>Visit Homepage</span>
                            <ArrowUpRight className="w-3 h-3 text-ink-muted" aria-hidden="true" />
                        </Link>
                        <a
                            href={DISCORD_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-discord-soft border border-discord/25 text-[#3440B8] px-3.5 py-1.5 text-xs font-semibold hover:bg-discord/[0.14] transition-colors"
                        >
                            <FaDiscord className="w-3.5 h-3.5 text-discord" aria-hidden="true" />
                            <span>Join Discord for Study Q&amp;A</span>
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
}

export function AiResultHeader({
    toolId,
    title,
    model,
    cached,
    copyText,
    downloadFile,
    extraActions,
}: {
    toolId?: string;
    title: string;
    model?: string | null;
    cached?: boolean;
    copyText?: string;
    downloadFile?: { filename: string; content: string; mimeType: string };
    extraActions?: React.ReactNode;
}) {
    const [copied, setCopied] = useState(false);

    const resolveSlug = () =>
        toolId ??
        (typeof window !== 'undefined'
            ? window.location.pathname.split('/').filter(Boolean).pop() || 'ai-tool'
            : 'ai-tool');

    const handleCopy = async () => {
        if (!copyText) return;
        let copiedOk = false;
        try {
            await navigator.clipboard.writeText(copyText);
            copiedOk = true;
        } catch {
            try {
                const ta = document.createElement('textarea');
                ta.value = copyText;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                copiedOk = document.execCommand('copy');
                ta.remove();
            } catch {
                copiedOk = false;
            }
        }
        if (copiedOk) {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
            emitToolSuccess({ slug: resolveSlug(), action: 'copy', label: 'Copy' });
        }
    };

    const handleDownload = () => {
        if (!downloadFile) return;
        const blob = new Blob([downloadFile.content], { type: downloadFile.mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = downloadFile.filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        emitToolSuccess({ slug: resolveSlug(), action: 'export', label: downloadFile.filename });
    };

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-ink/[0.08]">
            <div className="min-w-0">
                <h3 className="font-display text-lg font-bold text-ink truncate">{title}</h3>
                {model && (
                    <p className="text-[11px] font-mono text-ink-muted mt-0.5">
                        Generated via {model}
                        {cached ? ' (cached)' : ''}
                    </p>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
                {copyText && (
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                    >
                        {copied ? (
                            <>
                                <Check className="w-3.5 h-3.5 text-emeraldBrand" aria-hidden="true" />
                                <span>Copied</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                <span>Copy</span>
                            </>
                        )}
                    </button>
                )}
                {downloadFile && (
                    <button
                        type="button"
                        onClick={handleDownload}
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                    >
                        <Download className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                        <span>Download</span>
                    </button>
                )}
                {extraActions}
            </div>
        </div>
    );
}
