'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, BookOpen, Loader2, RotateCcw } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import type { FeynmanResult } from '@/lib/tools/openrouter';
import { formatFeynmanMarkdown, normalizeFeynmanResult } from '@/lib/tools/m5-normalize';

const MAX_CONCEPT = 8000;
const MAX_EXPLANATION = 4000;
const MAX_COMBINED_JSON = 11500;
const MAX_PAYLOAD_BYTES = 15500;

type FeynmanMode = 'eli5' | 'teach-back';

const PRESETS: {
    label: string;
    mode: FeynmanMode;
    concept: string;
    userExplanation: string;
}[] = [
    {
        label: 'Sample ELI5: CRISPR-Cas9 gene editing',
        mode: 'eli5',
        concept:
            'CRISPR-Cas9 bacterial adaptive immune system and how guide RNA directs Cas9 endonuclease to create targeted double-strand DNA breaks for gene editing.',
        userExplanation: '',
    },
    {
        label: 'Sample Teach-Back: Supply & demand equilibrium',
        mode: 'teach-back',
        concept: 'Market equilibrium, price ceilings, and why shortages occur when a binding price ceiling is set below equilibrium.',
        userExplanation:
            'Market equilibrium happens when buyers and sellers agree on one price. If the government sets a price ceiling below equilibrium, sellers still want to sell as much as before, so everyone gets cheaper goods.',
    },
];

export default function AiFeynmanExplainerWidget() {
    const [mode, setMode] = useState<FeynmanMode>('eli5');
    const [concept, setConcept] = useState('');
    const [userExplanation, setUserExplanation] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);
    const [lastSubmittedMode, setLastSubmittedMode] = useState<FeynmanMode>('eli5');

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run, reset } = useAiTool<
        { concept: string; mode: FeynmanMode; userExplanation?: string },
        FeynmanResult
    >('ai-feynman-explainer');

    const normalized = useMemo(
        () => (data ? normalizeFeynmanResult(data, lastSubmittedMode) : null),
        [data, lastSubmittedMode]
    );

    const payloadPreview = useMemo(() => {
        const trimmedExpl = userExplanation.trim();
        return trimmedExpl
            ? { concept, mode, userExplanation }
            : { concept, mode };
    }, [concept, mode, userExplanation]);

    const { combinedChars, combinedBytes } = useMemo(() => {
        const serialized = JSON.stringify(payloadPreview);
        return {
            combinedChars: serialized.length,
            combinedBytes: new TextEncoder().encode(serialized).length,
        };
    }, [payloadPreview]);
    const overCombinedLimit = combinedChars > MAX_COMBINED_JSON;
    const overByteLimit = combinedBytes > MAX_PAYLOAD_BYTES;
    const overFieldLimit = concept.length > MAX_CONCEPT || userExplanation.length > MAX_EXPLANATION;

    const handleModeSwitch = (nextMode: FeynmanMode) => {
        setMode(nextMode);
        setLocalError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);

        if (!concept.trim()) {
            setLocalError('Enter a concept, textbook excerpt, or lecture topic first.');
            return;
        }
        if (mode === 'teach-back' && !userExplanation.trim()) {
            setLocalError('Write your own explanation in Teach It Back mode so the gap finder can evaluate what is missing.');
            return;
        }
        if (overFieldLimit || overCombinedLimit || overByteLimit) {
            setLocalError('Your text exceeds the request size cap. Shorten the concept or explanation and try again.');
            return;
        }

        const payload: { concept: string; mode: FeynmanMode; userExplanation?: string } = {
            concept: concept.trim(),
            mode,
        };
        if (userExplanation.trim()) {
            payload.userExplanation = userExplanation.trim();
        }

        setLastSubmittedMode(mode);
        await run(payload);
    };

    const handleClear = () => {
        setConcept('');
        setUserExplanation('');
        setLocalError(null);
        reset();
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    role="tablist"
                    aria-label="Feynman study mode"
                    className="inline-flex flex-wrap rounded-full border border-ink/[0.12] bg-surface-subtle/70 p-1 gap-1"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'eli5'}
                        onClick={() => handleModeSwitch('eli5')}
                        className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                            mode === 'eli5'
                                ? 'bg-surface-dark text-white shadow-xs'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        Explain Simply (ELI5)
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'teach-back'}
                        onClick={() => handleModeSwitch('teach-back')}
                        className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                            mode === 'teach-back'
                                ? 'bg-surface-dark text-white shadow-xs'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        Teach It Back (Gap Finder)
                    </button>
                </div>
            </div>

            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setMode(p.mode);
                        setConcept(p.concept);
                        setUserExplanation(p.userExplanation);
                        setLocalError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="feynman-concept" className="text-sm font-semibold text-ink">
                            Concept, formula, or lecture snippet
                        </label>
                        <AiCharCounter value={concept} max={MAX_CONCEPT} />
                    </div>
                    <textarea
                        id="feynman-concept"
                        value={concept}
                        onChange={(e) => {
                            setConcept(e.target.value);
                            setLocalError(null);
                        }}
                        rows={4}
                        placeholder="Paste a hard topic, textbook paragraph, or theorem you want to master..."
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                    />
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="feynman-explanation" className="text-sm font-semibold text-ink">
                            {mode === 'teach-back'
                                ? 'Your explanation (required for Teach It Back)'
                                : 'What you already understand (optional)'}
                        </label>
                        <AiCharCounter value={userExplanation} max={MAX_EXPLANATION} />
                    </div>
                    <textarea
                        id="feynman-explanation"
                        value={userExplanation}
                        onChange={(e) => {
                            setUserExplanation(e.target.value);
                            setLocalError(null);
                        }}
                        rows={mode === 'teach-back' ? 5 : 3}
                        placeholder={
                            mode === 'teach-back'
                                ? 'Explain the concept in your own plain words as if teaching a friend...'
                                : 'Optional: add your current notes or the exact part that feels confusing...'
                        }
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                    />
                </div>

                {(overCombinedLimit || overByteLimit) && (
                    <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                        Combined input ({combinedChars.toLocaleString('en-US')} chars,{' '}
                        {combinedBytes.toLocaleString('en-US')} UTF-8 bytes) exceeds the{' '}
                        {MAX_COMBINED_JSON.toLocaleString('en-US')} char /{' '}
                        {MAX_PAYLOAD_BYTES.toLocaleString('en-US')} byte request cap. Trim one of the text boxes before sending.
                    </p>
                )}

                {localError && <AiErrorBanner error={localError} />}
                {status === 'error' && error && (
                    <AiErrorBanner error={error} code={errorCode} retryAfterSeconds={retryAfterSeconds} />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-ink-muted">
                        {mode === 'eli5'
                            ? 'Generates a plain-English walkthrough, everyday analogy, and jargon guide.'
                            : 'Audits your own explanation for missing steps, imprecise claims, and clarity score.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {(concept || userExplanation || normalized) && (
                            <button type="button" onClick={handleClear} className="btn-soft px-4 py-2 text-sm">
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Clear</span>
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={
                                status === 'loading' ||
                                overFieldLimit ||
                                overCombinedLimit ||
                                overByteLimit ||
                                !concept.trim()
                            }
                            className="btn-dark px-5 py-2.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {status === 'loading' ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                    <span>{mode === 'teach-back' ? 'Checking gaps' : 'Explaining'}</span>
                                </>
                            ) : (
                                <>
                                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                                    <span>{mode === 'teach-back' ? 'Check my explanation' : 'Explain simply'}</span>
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
                            toolId="ai-feynman-explainer"
                            title={normalized.conceptTitle}
                            model={model}
                            cached={cached}
                            copyText={formatFeynmanMarkdown(normalized)}
                            downloadFile={{
                                filename: 'feynman-study-notes.md',
                                content: formatFeynmanMarkdown(normalized),
                                mimeType: 'text/markdown;charset=utf-8',
                            }}
                            extraActions={
                                lastSubmittedMode === 'teach-back' &&
                                typeof normalized.scoreOutOf100 === 'number' &&
                                Number.isFinite(normalized.scoreOutOf100) ? (
                                    <span className="inline-flex items-center rounded-full border border-emeraldBrand/25 bg-emeraldBrand-soft px-3 py-1 text-xs font-semibold text-emeraldBrand font-mono tabular-nums">
                                        Clarity: {normalized.scoreOutOf100}/100
                                    </span>
                                ) : null
                            }
                        />

                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-1.5">
                                <h4 className="font-display text-sm font-bold text-ink">Plain-English breakdown</h4>
                                <p className="text-sm text-ink-secondary leading-relaxed">{normalized.simpleExplanation}</p>
                            </div>
                            <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/45 p-4 space-y-1.5">
                                <h4 className="font-display text-sm font-bold text-cobalt">Everyday analogy</h4>
                                <p className="text-sm text-ink-secondary leading-relaxed">{normalized.analogy}</p>
                            </div>
                        </div>

                        {normalized.jargonTranslated.length > 0 && (
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2.5">
                                <h4 className="font-display text-sm font-bold text-ink">Jargon translated</h4>
                                <dl className="grid sm:grid-cols-2 gap-2.5">
                                    {normalized.jargonTranslated.map((item, idx) => (
                                        <div
                                            key={`${item.term}-${idx}`}
                                            className="rounded-lg border border-ink/[0.07] bg-surface-subtle/50 p-3"
                                        >
                                            <dt className="font-mono text-xs font-semibold text-cobalt mb-1">{item.term}</dt>
                                            <dd className="text-sm text-ink-secondary leading-relaxed">{item.plainMeaning}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        )}

                        {normalized.knowledgeGaps.length > 0 && (
                            <div className="rounded-xl border border-amber-300/60 bg-amber-50/70 p-4 space-y-2">
                                <h4 className="font-display text-sm font-bold text-ink">
                                    Knowledge gaps and tricky links to watch
                                </h4>
                                <ul className="space-y-1.5 list-disc list-inside text-sm text-ink-secondary">
                                    {normalized.knowledgeGaps.map((gap, idx) => (
                                        <li key={`${gap}-${idx}`}>{gap}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <p className="text-xs font-semibold text-ink-muted mb-0.5">Next study prompt</p>
                                <p className="text-sm text-ink-secondary leading-relaxed">{normalized.nextStepPrompt}</p>
                            </div>
                            {mode === 'eli5' && (
                                <button
                                    type="button"
                                    onClick={() => handleModeSwitch('teach-back')}
                                    className="btn-soft px-4 py-2 text-xs sm:text-sm shrink-0"
                                >
                                    <ArrowRightLeft className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                                    <span>Try Teach It Back</span>
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
