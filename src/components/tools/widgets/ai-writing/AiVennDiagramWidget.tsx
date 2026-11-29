'use client';

import React, { useMemo, useState } from 'react';
import { CircleDot, Download, ImageDown, Loader2, RotateCcw } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import type { VennDiagramResult } from '@/lib/tools/openrouter';
import {
    buildVennSvgString,
    exportVennPng,
    exportVennSvg,
    formatVennText,
    normalizeVennResult,
    type VennRegionId,
} from '@/lib/tools/venn-svg';
import { emitToolSuccess } from '@/lib/tools/upsell';

const MAX_ITEM_CHARS = 2000;
const MAX_PROMPT_CHARS = 8000;
const MAX_COMBINED_JSON = 11500;
const MAX_PAYLOAD_BYTES = 15500;

type InputMode = 'topics' | 'prompt';

const PRESETS: {
    label: string;
    inputMode: InputMode;
    circleCount: 2 | 3;
    topicA: string;
    topicB: string;
    topicC: string;
    prompt: string;
}[] = [
    {
        label: 'Sample 2-Circle: Mitosis vs Meiosis',
        inputMode: 'topics',
        circleCount: 2,
        topicA: 'Mitosis',
        topicB: 'Meiosis',
        topicC: '',
        prompt: 'Compare chromosome count, daughter cell purpose, crossing over, and phases for intro biology.',
    },
    {
        label: 'Sample 3-Circle: Conditioning & Learning',
        inputMode: 'topics',
        circleCount: 3,
        topicA: 'Classical Conditioning',
        topicB: 'Operant Conditioning',
        topicC: 'Observational Learning',
        prompt: 'Compare learning mechanisms, reinforcement or stimuli, and key psychology experiments.',
    },
];

export default function AiVennDiagramWidget() {
    const [inputMode, setInputMode] = useState<InputMode>('topics');
    const [circleCount, setCircleCount] = useState<2 | 3>(2);
    const [topicA, setTopicA] = useState('');
    const [topicB, setTopicB] = useState('');
    const [topicC, setTopicC] = useState('');
    const [prompt, setPrompt] = useState('');
    const [activeRegion, setActiveRegion] = useState<VennRegionId | null>(null);
    const [lastCircleHint, setLastCircleHint] = useState<2 | 3>(2);
    const [exportError, setExportError] = useState<string | null>(null);
    const [localError, setLocalError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run, reset } = useAiTool<
        { items?: string[]; prompt?: string; circleCount: 2 | 3 },
        VennDiagramResult
    >('ai-venn-diagram-generator');

    const normalized = useMemo(
        () => (data ? normalizeVennResult(data, lastCircleHint) : null),
        [data, lastCircleHint]
    );

    const svgString = useMemo(
        () => (normalized ? buildVennSvgString(normalized, { activeRegion }) : ''),
        [normalized, activeRegion]
    );

    const activeItems = useMemo(() => {
        if (inputMode !== 'topics') return undefined;
        const rawList = circleCount === 3 ? [topicA, topicB, topicC] : [topicA, topicB];
        return rawList.map((s) => s.trim());
    }, [inputMode, circleCount, topicA, topicB, topicC]);

    const payloadPreview = useMemo(() => {
        const preview: { items?: string[]; prompt?: string; circleCount: 2 | 3 } = {
            circleCount,
        };
        if (inputMode === 'topics') {
            preview.items = circleCount === 3 ? [topicA, topicB, topicC] : [topicA, topicB];
        }
        if (prompt.trim()) {
            preview.prompt = prompt;
        }
        return preview;
    }, [inputMode, circleCount, topicA, topicB, topicC, prompt]);

    const { combinedPayloadChars, combinedPayloadBytes } = useMemo(() => {
        const serialized = JSON.stringify(payloadPreview);
        return {
            combinedPayloadChars: serialized.length,
            combinedPayloadBytes: new TextEncoder().encode(serialized).length,
        };
    }, [payloadPreview]);

    const overFieldLimit =
        topicA.length > MAX_ITEM_CHARS ||
        topicB.length > MAX_ITEM_CHARS ||
        (circleCount === 3 && topicC.length > MAX_ITEM_CHARS) ||
        prompt.length > MAX_PROMPT_CHARS;
    const overCombinedLimit = combinedPayloadChars > MAX_COMBINED_JSON;
    const overByteLimit = combinedPayloadBytes > MAX_PAYLOAD_BYTES;

    const topicsIncomplete =
        inputMode === 'topics' && (!activeItems || activeItems.some((item) => !item));
    const promptMissing = inputMode === 'prompt' && !prompt.trim();

    const canSubmit =
        status !== 'loading' &&
        !overFieldLimit &&
        !overCombinedLimit &&
        !overByteLimit &&
        !topicsIncomplete &&
        !promptMissing;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);
        setExportError(null);

        if (inputMode === 'topics') {
            if (!activeItems || activeItems.some((item) => !item)) {
                setLocalError(`Enter all ${circleCount} topic labels before generating the Venn diagram.`);
                return;
            }
        } else if (!prompt.trim()) {
            setLocalError('Describe the concepts you want to compare in the prompt box.');
            return;
        }

        if (overFieldLimit || overCombinedLimit || overByteLimit) {
            setLocalError(
                'Your topics and prompt exceed the request size limit. Trim one or more fields and try again.'
            );
            return;
        }

        // CRITICAL: Omit `items` completely in prompt mode — never send `items: null`
        const payload: { items?: string[]; prompt?: string; circleCount: 2 | 3 } = {
            circleCount,
        };
        if (inputMode === 'topics' && activeItems) {
            payload.items = activeItems;
        }
        if (prompt.trim()) {
            payload.prompt = prompt.trim();
        }

        setActiveRegion(null);
        setLastCircleHint(circleCount);
        await run(payload);
    };

    const handleClear = () => {
        setTopicA('');
        setTopicB('');
        setTopicC('');
        setPrompt('');
        setActiveRegion(null);
        setLocalError(null);
        setExportError(null);
        reset();
    };

    const handleDownloadPng = async () => {
        if (!normalized || !svgString) return;
        setExportError(null);
        try {
            const cleanSvg = buildVennSvgString(normalized);
            await exportVennPng(cleanSvg, 'venn-diagram.png', normalized.circleCount);
            emitToolSuccess({ slug: 'ai-venn-diagram-generator', action: 'export', label: 'venn-diagram.png' });
        } catch (err) {
            setExportError(
                err instanceof Error
                    ? `${err.message} You can still use Download SVG.`
                    : 'PNG export failed in this browser. Try Download SVG instead.'
            );
        }
    };

    const handleDownloadSvg = () => {
        if (!normalized) return;
        setExportError(null);
        const cleanSvg = buildVennSvgString(normalized);
        exportVennSvg(cleanSvg, 'venn-diagram.svg');
        emitToolSuccess({ slug: 'ai-venn-diagram-generator', action: 'export', label: 'venn-diagram.svg' });
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    role="tablist"
                    aria-label="Venn input mode"
                    className="inline-flex flex-wrap rounded-full border border-ink/[0.12] bg-surface-subtle/70 p-1 gap-1"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={inputMode === 'topics'}
                        onClick={() => {
                            setInputMode('topics');
                            setLocalError(null);
                        }}
                        className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                            inputMode === 'topics'
                                ? 'bg-surface-dark text-white shadow-xs'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        2–3 Topics
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={inputMode === 'prompt'}
                        onClick={() => {
                            setInputMode('prompt');
                            setLocalError(null);
                        }}
                        className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                            inputMode === 'prompt'
                                ? 'bg-surface-dark text-white shadow-xs'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        Prompt Only
                    </button>
                </div>

                <div
                    role="group"
                    aria-label="Circle count"
                    className="inline-flex rounded-full border border-ink/[0.12] bg-surface-subtle/70 p-1 gap-1"
                >
                    <button
                        type="button"
                        aria-pressed={circleCount === 2}
                        onClick={() => setCircleCount(2)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            circleCount === 2
                                ? 'bg-cobalt text-white shadow-xs'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        2 Circles
                    </button>
                    <button
                        type="button"
                        aria-pressed={circleCount === 3}
                        onClick={() => setCircleCount(3)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            circleCount === 3
                                ? 'bg-cobalt text-white shadow-xs'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        3 Circles
                    </button>
                </div>
            </div>

            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setInputMode(p.inputMode);
                        setCircleCount(p.circleCount);
                        setTopicA(p.topicA);
                        setTopicB(p.topicB);
                        setTopicC(p.topicC);
                        setPrompt(p.prompt);
                        setLocalError(null);
                        setExportError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                {inputMode === 'topics' && (
                    <div className={`grid gap-3 ${circleCount === 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
                        <div className="space-y-1.5">
                            <label htmlFor="venn-topic-a" className="block text-sm font-semibold text-ink">
                                Circle A topic
                            </label>
                            <input
                                id="venn-topic-a"
                                type="text"
                                value={topicA}
                                onChange={(e) => {
                                    setTopicA(e.target.value);
                                    setLocalError(null);
                                }}
                                placeholder="e.g., Mitosis"
                                className="w-full rounded-xl border border-cobalt/35 bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="venn-topic-b" className="block text-sm font-semibold text-ink">
                                Circle B topic
                            </label>
                            <input
                                id="venn-topic-b"
                                type="text"
                                value={topicB}
                                onChange={(e) => {
                                    setTopicB(e.target.value);
                                    setLocalError(null);
                                }}
                                placeholder="e.g., Meiosis"
                                className="w-full rounded-xl border border-emeraldBrand/35 bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                            />
                        </div>

                        {circleCount === 3 && (
                            <div className="space-y-1.5">
                                <label htmlFor="venn-topic-c" className="block text-sm font-semibold text-ink">
                                    Circle C topic
                                </label>
                                <input
                                    id="venn-topic-c"
                                    type="text"
                                    value={topicC}
                                    onChange={(e) => {
                                        setTopicC(e.target.value);
                                        setLocalError(null);
                                    }}
                                    placeholder="e.g., Binary Fission"
                                    className="w-full rounded-xl border border-purple-400/50 bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                                />
                            </div>
                        )}
                    </div>
                )}

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="venn-prompt" className="text-sm font-semibold text-ink">
                            {inputMode === 'topics'
                                ? 'Study context or comparison focus (optional)'
                                : 'Describe the 2 or 3 concepts to compare'}
                        </label>
                        <AiCharCounter value={prompt} max={MAX_PROMPT_CHARS} />
                    </div>
                    <textarea
                        id="venn-prompt"
                        value={prompt}
                        onChange={(e) => {
                            setPrompt(e.target.value);
                            setLocalError(null);
                        }}
                        rows={inputMode === 'prompt' ? 4 : 2}
                        placeholder={
                            inputMode === 'topics'
                                ? 'Optional: narrow the comparison by course level or specific criteria...'
                                : 'e.g., Compare DNA, mRNA, and tRNA by structure, cellular location, and role in protein synthesis...'
                        }
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                    />
                </div>

                {(overCombinedLimit || overByteLimit) && (
                    <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                        Combined payload size ({combinedPayloadChars.toLocaleString('en-US')} chars,{' '}
                        {combinedPayloadBytes.toLocaleString('en-US')} UTF-8 bytes) exceeds the request limit (
                        {MAX_COMBINED_JSON.toLocaleString('en-US')} chars /{' '}
                        {MAX_PAYLOAD_BYTES.toLocaleString('en-US')} bytes). Trim your topics or prompt slightly.
                    </p>
                )}

                {localError && <AiErrorBanner error={localError} />}
                {status === 'error' && error && (
                    <AiErrorBanner error={error} code={errorCode} retryAfterSeconds={retryAfterSeconds} />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-ink-muted">
                        Renders an accessible {circleCount}-circle SVG in your browser with SVG and 2x PNG download.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {(topicA || topicB || topicC || prompt || normalized) && (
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
                                    <span>Generating diagram</span>
                                </>
                            ) : (
                                <>
                                    <CircleDot className="w-4 h-4" aria-hidden="true" />
                                    <span>Generate Venn diagram</span>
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
                            toolId="ai-venn-diagram-generator"
                            title={normalized.title}
                            model={model}
                            cached={cached}
                            copyText={formatVennText(normalized)}
                        />

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={handleDownloadSvg}
                                className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                            >
                                <Download className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                <span>Download SVG</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleDownloadPng}
                                className="inline-flex items-center gap-1.5 rounded-full bg-surface-dark text-white hover:bg-ink-secondary px-3 py-1.5 text-xs font-semibold transition-colors"
                            >
                                <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Download PNG</span>
                            </button>
                        </div>

                        {exportError && <AiErrorBanner error={exportError} />}

                        <div className="rounded-2xl border border-ink/[0.09] bg-paper p-2 sm:p-3 overflow-x-auto">
                            <div
                                className="w-full max-w-[920px] mx-auto [&>svg]:w-full [&>svg]:h-auto"
                                dangerouslySetInnerHTML={{ __html: svgString }}
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="font-display text-sm font-bold text-ink">
                                    Full text breakdown (click a region to highlight in diagram)
                                </h4>
                                {activeRegion && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveRegion(null)}
                                        className="text-xs font-medium text-cobalt hover:underline px-2.5 py-1.5 rounded-lg hover:bg-cobalt-soft/50 min-h-[36px]"
                                    >
                                        Reset highlight
                                    </button>
                                )}
                            </div>

                            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {normalized.sets.map((s) => {
                                    const selected = activeRegion === s.id;
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => setActiveRegion(selected ? null : s.id)}
                                            aria-pressed={selected}
                                            className={`text-left rounded-xl border p-3.5 transition-colors bg-paper ${
                                                selected
                                                    ? 'border-cobalt ring-2 ring-cobalt/20'
                                                    : 'border-ink/[0.08] hover:border-cobalt/40'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                <span className="font-display text-sm font-bold text-ink">
                                                    {s.label}
                                                </span>
                                                <span className="font-mono text-[11px] font-semibold rounded-full bg-surface-subtle px-2 py-0.5 text-ink-muted">
                                                    Unique {s.id}
                                                </span>
                                            </div>
                                            {s.uniqueItems.length > 0 ? (
                                                <ul className="space-y-1 list-disc list-inside text-xs sm:text-sm text-ink-secondary">
                                                    {s.uniqueItems.map((item, idx) => (
                                                        <li key={`${item}-${idx}`}>{item}</li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <p className="text-xs text-ink-muted">No unique items listed.</p>
                                            )}
                                        </button>
                                    );
                                })}

                                {normalized.intersections.map((inter) => {
                                    const selected = activeRegion === inter.region;
                                    return (
                                        <button
                                            key={inter.region}
                                            type="button"
                                            onClick={() => setActiveRegion(selected ? null : inter.region)}
                                            aria-pressed={selected}
                                            className={`text-left rounded-xl border p-3.5 transition-colors bg-paper ${
                                                selected
                                                    ? 'border-cobalt ring-2 ring-cobalt/20'
                                                    : 'border-ink/[0.08] hover:border-cobalt/40'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                <span className="font-display text-sm font-bold text-ink">
                                                    {inter.label}
                                                </span>
                                                <span className="font-mono text-[11px] font-semibold rounded-full bg-cobalt-soft text-cobalt px-2 py-0.5">
                                                    {inter.region}
                                                </span>
                                            </div>
                                            {inter.items.length > 0 ? (
                                                <ul className="space-y-1 list-disc list-inside text-xs sm:text-sm text-ink-secondary">
                                                    {inter.items.map((item, idx) => (
                                                        <li key={`${item}-${idx}`}>{item}</li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <p className="text-xs text-ink-muted">No shared items listed.</p>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="rounded-xl border border-emeraldBrand/25 bg-emeraldBrand-soft/45 p-4">
                            <p className="text-xs font-semibold text-emeraldBrand mb-1">Study takeaway</p>
                            <p className="text-sm text-ink-secondary leading-relaxed">
                                {normalized.studyTakeaway}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
