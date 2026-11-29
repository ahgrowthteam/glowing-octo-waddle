'use client';

import React, { useMemo, useState } from 'react';
import { ListTree, Loader2, Printer, RotateCcw } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import type { EssayOutlineResult } from '@/lib/tools/openrouter';
import { escapeHtml, printHtmlDocument } from '@/lib/tools/m4-export';
import { formatEssayOutlineMarkdown, normalizeEssayOutlineResult } from '@/lib/tools/m5-normalize';
import { emitToolSuccess } from '@/lib/tools/upsell';

const MAX_PROMPT = 8000;
const MIN_WORDS = 300;
const MAX_WORDS = 5000;
const MAX_COMBINED_JSON = 11500;
const MAX_PAYLOAD_BYTES = 15500;

type OutlineStyle = 'argumentative' | 'analytical' | 'compare-contrast';

const STYLES: { value: OutlineStyle; label: string }[] = [
    { value: 'argumentative', label: 'Argumentative' },
    { value: 'analytical', label: 'Analytical' },
    { value: 'compare-contrast', label: 'Compare & Contrast' },
];

const WORD_PRESETS = [600, 1200, 2000, 3000];

const PRESETS: {
    label: string;
    style: OutlineStyle;
    targetWordCount: number;
    prompt: string;
}[] = [
    {
        label: 'Sample: 1,200-Word Argumentative Paper',
        style: 'argumentative',
        targetWordCount: 1200,
        prompt:
            'Evaluate whether hospitals should require human clinician sign-off before acting on automated AI radiology triage flags. Include patient safety evidence, workflow workload limits, and legal liability.',
    },
    {
        label: 'Sample: 1,500-Word Compare & Contrast',
        style: 'compare-contrast',
        targetWordCount: 1500,
        prompt:
            'Compare and contrast federalist and unitary governance structures in how they manage public education funding, disaster response speed, and local policy experimentation.',
    },
];

export default function EssayOutlineGeneratorWidget() {
    const [style, setStyle] = useState<OutlineStyle>('argumentative');
    const [wordCountRaw, setWordCountRaw] = useState<string>('1200');
    const [prompt, setPrompt] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run, reset } = useAiTool<
        { prompt: string; targetWordCount: number; style: OutlineStyle },
        EssayOutlineResult
    >('essay-outline-generator');

    const normalized = useMemo(() => (data ? normalizeEssayOutlineResult(data) : null), [data]);

    const parsedWordCount = useMemo(() => {
        const n = Number(wordCountRaw);
        if (!Number.isFinite(n)) return null;
        return Math.round(n);
    }, [wordCountRaw]);

    const payloadPreview = useMemo(
        () => ({
            prompt,
            targetWordCount: parsedWordCount ?? 1200,
            style,
        }),
        [prompt, parsedWordCount, style]
    );

    const { combinedPayloadChars, combinedPayloadBytes } = useMemo(() => {
        const serialized = JSON.stringify(payloadPreview);
        return {
            combinedPayloadChars: serialized.length,
            combinedPayloadBytes: new TextEncoder().encode(serialized).length,
        };
    }, [payloadPreview]);

    const invalidWordCount =
        parsedWordCount === null || parsedWordCount < MIN_WORDS || parsedWordCount > MAX_WORDS;
    const overFieldLimit = prompt.length > MAX_PROMPT;
    const overCombinedLimit = combinedPayloadChars > MAX_COMBINED_JSON;
    const overByteLimit = combinedPayloadBytes > MAX_PAYLOAD_BYTES;
    const canSubmit =
        status !== 'loading' &&
        Boolean(prompt.trim()) &&
        !overFieldLimit &&
        !overCombinedLimit &&
        !overByteLimit &&
        !invalidWordCount;

    const totalAllocatedWords = useMemo(() => {
        if (!normalized) return 0;
        return normalized.sections.reduce(
            (sum, sec) => sum + (Number.isFinite(sec.targetWords) ? sec.targetWords : 0),
            0
        );
    }, [normalized]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);

        if (!prompt.trim()) {
            setLocalError('Enter your essay prompt before building the outline.');
            return;
        }
        if (invalidWordCount || parsedWordCount === null) {
            setLocalError(`Enter a target word count between ${MIN_WORDS} and ${MAX_WORDS}.`);
            return;
        }
        if (overFieldLimit || overCombinedLimit || overByteLimit) {
            setLocalError('Your essay prompt exceeds the request size limit. Trim it and try again.');
            return;
        }

        await run({
            prompt: prompt.trim(),
            targetWordCount: parsedWordCount,
            style,
        });
    };

    const handleClear = () => {
        setPrompt('');
        setWordCountRaw('1200');
        setLocalError(null);
        reset();
    };

    const handlePrint = () => {
        if (!normalized) return;
        const bodyHtml = `
            <div class="sheet-header">
                <h1 class="sheet-title">${escapeHtml(normalized.workingTitle)}</h1>
                <span class="sheet-meta">${escapeHtml(style)} · ~${totalAllocatedWords.toLocaleString('en-US')} words · ExamGhost</span>
            </div>
            <div class="card-box">
                <h2>Working Thesis Placeholder</h2>
                <p style="margin:0;">${escapeHtml(normalized.thesisPlaceholder)}</p>
            </div>
            ${normalized.sections
                .map(
                    (sec) => `
                <div class="card-box">
                    <h2>${escapeHtml(sec.numeral)}. ${escapeHtml(sec.heading)} <span class="sheet-meta">(~${sec.targetWords.toLocaleString('en-US')} words)</span></h2>
                    ${
                        sec.points.length > 0
                            ? `<ol type="A">${sec.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}</ol>`
                            : ''
                    }
                    <p style="margin:8px 0 0;font-size:9.5pt;color:#5e626b;"><strong>Evidence placeholder:</strong> ${escapeHtml(sec.evidencePlaceholder)}</p>
                </div>
            `
                )
                .join('')}
        `;
        printHtmlDocument(normalized.workingTitle, bodyHtml);
        emitToolSuccess({ slug: 'essay-outline-generator', action: 'export', label: 'Print' });
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setStyle(p.style);
                        setWordCountRaw(String(p.targetWordCount));
                        setPrompt(p.prompt);
                        setLocalError(null);
                    },
                }))}
            />

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label htmlFor="outline-style" className="block text-sm font-semibold text-ink">
                            Essay structure style
                        </label>
                        <select
                            id="outline-style"
                            value={style}
                            onChange={(e) => setStyle(e.target.value as OutlineStyle)}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        >
                            {STYLES.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label htmlFor="outline-words" className="text-sm font-semibold text-ink">
                                Target word count ({MIN_WORDS}–{MAX_WORDS})
                            </label>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {WORD_PRESETS.map((wp) => (
                                    <button
                                        key={wp}
                                        type="button"
                                        aria-pressed={parsedWordCount === wp}
                                        onClick={() => {
                                            setWordCountRaw(String(wp));
                                            setLocalError(null);
                                        }}
                                        className={`rounded-full px-2.5 py-1 min-h-[32px] text-[11px] font-mono border transition-colors ${
                                            parsedWordCount === wp
                                                ? 'bg-surface-dark text-white border-surface-dark'
                                                : 'bg-paper text-ink-muted border-ink/[0.12] hover:border-cobalt/40'
                                        }`}
                                    >
                                        {wp}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <input
                            id="outline-words"
                            type="number"
                            min={MIN_WORDS}
                            max={MAX_WORDS}
                            step={50}
                            value={wordCountRaw}
                            onChange={(e) => {
                                setWordCountRaw(e.target.value);
                                setLocalError(null);
                            }}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="outline-prompt" className="text-sm font-semibold text-ink">
                            Essay prompt and required points
                        </label>
                        <AiCharCounter value={prompt} max={MAX_PROMPT} />
                    </div>
                    <textarea
                        id="outline-prompt"
                        value={prompt}
                        onChange={(e) => {
                            setPrompt(e.target.value);
                            setLocalError(null);
                        }}
                        rows={5}
                        placeholder="Paste your essay prompt, grading requirements, and any themes you plan to cover..."
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                    />
                </div>

                {(overCombinedLimit || overByteLimit) && (
                    <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                        Payload size ({combinedPayloadChars.toLocaleString('en-US')} chars,{' '}
                        {combinedPayloadBytes.toLocaleString('en-US')} UTF-8 bytes) exceeds the{' '}
                        {MAX_COMBINED_JSON.toLocaleString('en-US')} char /{' '}
                        {MAX_PAYLOAD_BYTES.toLocaleString('en-US')} byte request cap. Trim your prompt slightly.
                    </p>
                )}

                {localError && <AiErrorBanner error={localError} />}
                {status === 'error' && error && (
                    <AiErrorBanner error={error} code={errorCode} retryAfterSeconds={retryAfterSeconds} />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-ink-muted">
                        Produces a Roman-numeral structure with evidence placeholders for your own sources.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {(prompt || normalized) && (
                            <button type="button" onClick={handleClear} className="btn-soft px-4 py-2 text-sm">
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Clear</span>
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className="btn-dark px-5 py-2.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {status === 'loading' ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                    <span>Building outline</span>
                                </>
                            ) : (
                                <>
                                    <ListTree className="w-4 h-4" aria-hidden="true" />
                                    <span>Build essay outline</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>

            <div aria-live="polite">
                {normalized && (
                    <div className="rounded-2xl border border-ink/[0.1] bg-surface-subtle/40 p-4 sm:p-5 space-y-4 animate-fade-in">
                        <AiResultHeader
                            toolId="essay-outline-generator"
                            title={normalized.workingTitle}
                            model={model}
                            cached={cached}
                            copyText={formatEssayOutlineMarkdown(normalized)}
                            downloadFile={{
                                filename: 'essay-outline.md',
                                content: formatEssayOutlineMarkdown(normalized),
                                mimeType: 'text/markdown;charset=utf-8',
                            }}
                            extraActions={
                                <button
                                    type="button"
                                    onClick={handlePrint}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                                >
                                    <Printer className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                    <span>Print</span>
                                </button>
                            }
                        />

                        <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/45 p-4 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-cobalt">Working thesis placeholder</p>
                                <span className="inline-flex items-center rounded-full border border-ink/[0.12] bg-paper px-3 py-1 text-xs font-mono font-semibold text-ink tabular-nums">
                                    Total: ~{totalAllocatedWords.toLocaleString('en-US')} words
                                </span>
                            </div>
                            <p className="text-sm font-medium text-ink leading-relaxed">
                                {normalized.thesisPlaceholder}
                            </p>
                        </div>

                        <div className="space-y-3">
                            {normalized.sections.map((sec, idx) => (
                                <section
                                    key={`${sec.numeral}-${sec.heading}-${idx}`}
                                    className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-3"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h4 className="font-display text-base font-bold text-ink">
                                            <span className="font-mono text-cobalt mr-2">{sec.numeral}.</span>
                                            {sec.heading}
                                        </h4>
                                        <span className="inline-flex items-center rounded-full border border-ink/[0.1] bg-surface-subtle px-2.5 py-0.5 text-xs font-mono font-medium text-ink-secondary tabular-nums">
                                            ~{sec.targetWords.toLocaleString('en-US')} words
                                        </span>
                                    </div>

                                    {sec.points.length > 0 && (
                                        <ol className="space-y-1.5 text-sm text-ink-secondary pl-1">
                                            {sec.points.map((pt, pIdx) => (
                                                <li key={`${pt}-${pIdx}`} className="flex items-start gap-2">
                                                    <span className="font-mono text-xs font-semibold text-ink-muted mt-0.5 shrink-0">
                                                        {String.fromCharCode(65 + (pIdx % 26))}.
                                                    </span>
                                                    <span className="leading-relaxed">{pt}</span>
                                                </li>
                                            ))}
                                        </ol>
                                    )}

                                    <div className="rounded-lg border border-dashed border-ink/[0.2] bg-surface-subtle/50 px-3.5 py-2.5 text-xs sm:text-sm text-ink-secondary">
                                        <span className="font-semibold text-ink">Evidence placeholder: </span>
                                        {sec.evidencePlaceholder}
                                    </div>
                                </section>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
