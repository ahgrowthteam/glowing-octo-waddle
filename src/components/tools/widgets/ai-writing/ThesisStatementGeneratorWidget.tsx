'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, FileText, Loader2, RotateCcw } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import type { ThesisResult } from '@/lib/tools/openrouter';
import { formatThesisMarkdown, normalizeThesisResult } from '@/lib/tools/m5-normalize';
import { emitToolSuccess } from '@/lib/tools/upsell';

const MAX_TOPIC = 4000;
const MAX_STANCE = 2000;
const MAX_REASONS = 2000;
const MAX_COMBINED_JSON = 11500;
const MAX_PAYLOAD_BYTES = 15500;

type EssayType = 'argumentative' | 'analytical' | 'expository';

const ESSAY_TYPES: { value: EssayType; label: string }[] = [
    { value: 'argumentative', label: 'Argumentative' },
    { value: 'analytical', label: 'Analytical' },
    { value: 'expository', label: 'Expository' },
];

const PRESETS: {
    label: string;
    essayType: EssayType;
    topic: string;
    stance: string;
    reason1: string;
    reason2: string;
}[] = [
    {
        label: 'Sample: Argumentative (Campus Transit)',
        essayType: 'argumentative',
        topic: 'Should large public universities replace central surface parking lots with fare-free campus shuttle loops and protected bike corridors?',
        stance: 'Universities should convert central commuter parking lots into fare-free shuttle corridors.',
        reason1: 'Lower student transportation costs and reduce peak-hour campus gridlock',
        reason2: 'Reclaim central campus land for academic buildings and pedestrian green space',
    },
    {
        label: 'Sample: Analytical (Frankenstein)',
        essayType: 'analytical',
        topic: 'How Mary Shelley uses framed epistolary narration in Frankenstein to examine scientific accountability.',
        stance: 'Shelley’s nested narrative frames expose Victor Frankenstein’s evasion of moral responsibility.',
        reason1: 'Walton’s Arctic letters mirror Victor’s unchecked ambition before tragedy strikes',
        reason2: 'The Creature’s central testimony forces readers to judge Victor’s neglect directly',
    },
];

export default function ThesisStatementGeneratorWidget() {
    const [essayType, setEssayType] = useState<EssayType>('argumentative');
    const [topic, setTopic] = useState('');
    const [stance, setStance] = useState('');
    const [reason1, setReason1] = useState('');
    const [reason2, setReason2] = useState('');
    const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
    const [localError, setLocalError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run, reset } = useAiTool<
        { topic: string; stance?: string; reasons?: string; essayType: EssayType },
        ThesisResult
    >('thesis-statement-generator');

    const normalized = useMemo(() => (data ? normalizeThesisResult(data) : null), [data]);

    const combinedReasons = useMemo(() => {
        return [reason1.trim(), reason2.trim()].filter(Boolean).join('; ');
    }, [reason1, reason2]);

    const payloadPreview = useMemo(() => {
        const preview: {
            topic: string;
            stance?: string;
            reasons?: string;
            essayType: EssayType;
        } = {
            topic,
            essayType,
        };
        if (stance.trim()) preview.stance = stance;
        if (combinedReasons) preview.reasons = combinedReasons;
        return preview;
    }, [topic, stance, combinedReasons, essayType]);

    const { combinedPayloadChars, combinedPayloadBytes } = useMemo(() => {
        const serialized = JSON.stringify(payloadPreview);
        return {
            combinedPayloadChars: serialized.length,
            combinedPayloadBytes: new TextEncoder().encode(serialized).length,
        };
    }, [payloadPreview]);

    const overFieldLimit =
        topic.length > MAX_TOPIC ||
        stance.length > MAX_STANCE ||
        combinedReasons.length > MAX_REASONS;
    const overCombinedLimit = combinedPayloadChars > MAX_COMBINED_JSON;
    const overByteLimit = combinedPayloadBytes > MAX_PAYLOAD_BYTES;
    const canSubmit =
        status !== 'loading' &&
        Boolean(topic.trim()) &&
        !overFieldLimit &&
        !overCombinedLimit &&
        !overByteLimit;

    const handleCopyVariant = async (text: string, idx: number) => {
        let copiedOk = false;
        try {
            await navigator.clipboard.writeText(text);
            copiedOk = true;
        } catch {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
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
            setCopiedIdx(idx);
            setTimeout(() => setCopiedIdx(null), 1800);
            emitToolSuccess({ slug: 'thesis-statement-generator', action: 'copy', label: 'Copy thesis' });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);

        if (!topic.trim()) {
            setLocalError('Enter your essay topic or prompt before generating thesis options.');
            return;
        }
        if (overFieldLimit || overCombinedLimit || overByteLimit) {
            setLocalError('One or more fields exceed the request size limit. Shorten the text and try again.');
            return;
        }

        const payload: {
            topic: string;
            stance?: string;
            reasons?: string;
            essayType: EssayType;
        } = {
            topic: topic.trim(),
            essayType,
        };
        if (stance.trim()) payload.stance = stance.trim();
        if (combinedReasons) payload.reasons = combinedReasons;

        setCopiedIdx(null);
        await run(payload);
    };

    const handleClear = () => {
        setTopic('');
        setStance('');
        setReason1('');
        setReason2('');
        setCopiedIdx(null);
        setLocalError(null);
        reset();
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    role="tablist"
                    aria-label="Essay type"
                    className="inline-flex flex-wrap rounded-full border border-ink/[0.12] bg-surface-subtle/70 p-1 gap-1"
                >
                    {ESSAY_TYPES.map((t) => (
                        <button
                            key={t.value}
                            type="button"
                            role="tab"
                            aria-selected={essayType === t.value}
                            onClick={() => setEssayType(t.value)}
                            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                                essayType === t.value
                                    ? 'bg-surface-dark text-white shadow-xs'
                                    : 'text-ink-secondary hover:text-ink'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setEssayType(p.essayType);
                        setTopic(p.topic);
                        setStance(p.stance);
                        setReason1(p.reason1);
                        setReason2(p.reason2);
                        setCopiedIdx(null);
                        setLocalError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="thesis-topic" className="text-sm font-semibold text-ink">
                            Essay topic or assignment prompt
                        </label>
                        <AiCharCounter value={topic} max={MAX_TOPIC} />
                    </div>
                    <textarea
                        id="thesis-topic"
                        value={topic}
                        onChange={(e) => {
                            setTopic(e.target.value);
                            setLocalError(null);
                        }}
                        rows={3}
                        placeholder="Paste your essay question or describe the subject you are analyzing..."
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                    />
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="thesis-stance" className="text-sm font-semibold text-ink">
                            Your stance or main claim (optional)
                        </label>
                        <AiCharCounter value={stance} max={MAX_STANCE} />
                    </div>
                    <input
                        id="thesis-stance"
                        type="text"
                        value={stance}
                        onChange={(e) => {
                            setStance(e.target.value);
                            setLocalError(null);
                        }}
                        placeholder="Leave blank to let the generator propose angles, or state your position..."
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                    />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label htmlFor="thesis-reason-1" className="block text-sm font-semibold text-ink">
                            Supporting reason 1 (optional)
                        </label>
                        <input
                            id="thesis-reason-1"
                            type="text"
                            value={reason1}
                            onChange={(e) => {
                                setReason1(e.target.value);
                                setLocalError(null);
                            }}
                            placeholder="First evidence pillar or mechanism..."
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor="thesis-reason-2" className="text-sm font-semibold text-ink">
                                Supporting reason 2 (optional)
                            </label>
                            <AiCharCounter value={combinedReasons} max={MAX_REASONS} />
                        </div>
                        <input
                            id="thesis-reason-2"
                            type="text"
                            value={reason2}
                            onChange={(e) => {
                                setReason2(e.target.value);
                                setLocalError(null);
                            }}
                            placeholder="Second evidence pillar or consequence..."
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                </div>

                {(overCombinedLimit || overByteLimit) && (
                    <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                        Combined payload size ({combinedPayloadChars.toLocaleString('en-US')} chars,{' '}
                        {combinedPayloadBytes.toLocaleString('en-US')} UTF-8 bytes) exceeds the{' '}
                        {MAX_COMBINED_JSON.toLocaleString('en-US')} char /{' '}
                        {MAX_PAYLOAD_BYTES.toLocaleString('en-US')} byte request cap. Shorten your topic, stance, or reasons slightly.
                    </p>
                )}

                {localError && <AiErrorBanner error={localError} />}
                {status === 'error' && error && (
                    <AiErrorBanner error={error} code={errorCode} retryAfterSeconds={retryAfterSeconds} />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-ink-muted">
                        Produces three distinct thesis drafts you can adapt to fit your essay prompt and rubric.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {(topic || stance || reason1 || reason2 || normalized) && (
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
                                    <span>Generating options</span>
                                </>
                            ) : (
                                <>
                                    <FileText className="w-4 h-4" aria-hidden="true" />
                                    <span>Generate 3 thesis options</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>

            <div aria-live="polite">
                {normalized && normalized.variants.length > 0 && (
                    <div className="rounded-2xl border border-ink/[0.1] bg-surface-subtle/40 p-4 sm:p-5 space-y-4 animate-fade-in">
                        <AiResultHeader
                            toolId="thesis-statement-generator"
                            title="3 academic thesis options"
                            model={model}
                            cached={cached}
                            copyText={formatThesisMarkdown(normalized)}
                        />

                        <div className="space-y-3">
                            {normalized.variants.map((variant, idx) => (
                                <article
                                    key={`${variant.label}-${idx}`}
                                    className="rounded-xl border border-ink/[0.08] bg-paper p-4 sm:p-5 space-y-3"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="inline-flex items-center rounded-full border border-cobalt/25 bg-cobalt-soft px-3 py-1 text-xs font-semibold text-cobalt">
                                            {variant.label}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleCopyVariant(variant.thesis, idx)}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                                        >
                                            {copiedIdx === idx ? (
                                                <>
                                                    <Check className="w-3.5 h-3.5 text-emeraldBrand" aria-hidden="true" />
                                                    <span>Copied</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                                    <span>Copy thesis</span>
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    <p className="font-display text-base sm:text-lg font-semibold text-ink leading-snug">
                                        {variant.thesis}
                                    </p>

                                    <p className="text-sm text-ink-secondary leading-relaxed">
                                        <span className="font-semibold text-ink">Why this works: </span>
                                        {variant.whyItWorks}
                                    </p>

                                    {variant.roadmapClauses.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                            <span className="text-xs font-medium text-ink-muted mr-1">
                                                Roadmap clauses:
                                            </span>
                                            {variant.roadmapClauses.map((clause, cIdx) => (
                                                <span
                                                    key={`${clause}-${cIdx}`}
                                                    className="inline-flex items-center rounded-lg border border-ink/[0.08] bg-surface-subtle/70 px-2.5 py-1 text-xs font-medium text-ink-secondary"
                                                >
                                                    {clause}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
