'use client';

import React, { useMemo, useState } from 'react';
import {
    AlertCircle,
    Check,
    Copy,
    Download,
    Info,
    Sparkles,
    Tag,
    X,
    ZoomIn,
    ZoomOut,
} from 'lucide-react';
import {
    diagramSentence,
    MAX_SENTENCE_CHARS,
    SENTENCE_PRESETS,
    type DiagramToken,
} from '@/lib/tools/sentence-diagram';
import { emitToolSuccess } from '@/lib/tools/upsell';

const MOOD_LABELS: Record<string, string> = {
    declarative: 'Declarative',
    interrogative: 'Interrogative',
    imperative: 'Imperative',
    exclamative: 'Exclamative',
};

export default function SentenceDiagrammerWidget() {
    const [sentence, setSentence] = useState<string>(SENTENCE_PRESETS[0].sentence);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
    const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
    const [showPosTags, setShowPosTags] = useState<boolean>(true);
    const [zoom, setZoom] = useState<number>(1);
    const [copiedSvg, setCopiedSvg] = useState<boolean>(false);

    const result = useMemo(() => diagramSentence(sentence), [sentence]);

    const activeToken: DiagramToken | null = useMemo(() => {
        if (!result.ok || result.tokens.length === 0) return null;
        if (selectedNodeId) {
            const match = result.tokens.find((t) => t.id === selectedNodeId);
            if (match) return match;
        }
        return result.tokens.find((t) => t.role === 'subject') ?? result.tokens[0];
    }, [result, selectedNodeId]);

    const activeNodeId = activeToken?.id ?? null;

    const handlePresetSelect = (presetSentence: string) => {
        setSentence(presetSentence);
        setSelectedNodeId(null);
        emitToolSuccess({ slug: 'sentence-diagrammer', action: 'calculate', label: 'Preset' });
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSelectedNodeId(null);
        if (result.ok) {
            emitToolSuccess({ slug: 'sentence-diagrammer', action: 'calculate', label: 'Diagram' });
        }
    };

    const handleCopySvg = async () => {
        if (!result.ok) return;
        let copiedOk = false;
        try {
            await navigator.clipboard.writeText(result.svgMarkup);
            copiedOk = true;
        } catch {
            try {
                const ta = document.createElement('textarea');
                ta.value = result.svgMarkup;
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
            setCopiedSvg(true);
            setTimeout(() => setCopiedSvg(false), 1800);
            emitToolSuccess({ slug: 'sentence-diagrammer', action: 'copy', label: 'Copy SVG' });
        }
    };

    const handleDownloadSvg = () => {
        if (!result.ok) return;
        const blob = new Blob([result.svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'reed-kellogg-diagram.svg';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        emitToolSuccess({ slug: 'sentence-diagrammer', action: 'export', label: 'reed-kellogg-diagram.svg' });
    };

    const charCount = sentence.length;
    const isOverLimit = charCount > MAX_SENTENCE_CHARS;

    return (
        <div className="space-y-5 min-w-0">
            {/* Preset Bar */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-ink-muted inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-cobalt shrink-0" aria-hidden="true" />
                    Try a sample:
                </span>
                {SENTENCE_PRESETS.map((preset) => {
                    const isCurrent = sentence.trim() === preset.sentence;
                    return (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => handlePresetSelect(preset.sentence)}
                            title={preset.patternTag}
                            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                                isCurrent
                                    ? 'border-cobalt/45 bg-cobalt-soft text-cobalt'
                                    : 'border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 text-ink'
                            }`}
                        >
                            {preset.label}
                        </button>
                    );
                })}
            </div>

            {/* Sentence Input Bar */}
            <form onSubmit={handleFormSubmit} className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1 min-w-0">
                        <label htmlFor="sentence-diagram-input" className="sr-only">
                            English sentence to diagram
                        </label>
                        <input
                            id="sentence-diagram-input"
                            type="text"
                            value={sentence}
                            onChange={(e) => {
                                setSentence(e.target.value);
                                setSelectedNodeId(null);
                            }}
                            placeholder="Type an English sentence, e.g. The curious student solved the hard problem quickly."
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper pl-4 pr-10 py-3 text-sm sm:text-base text-ink placeholder:text-ink-muted/60 focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                        {sentence.length > 0 && (
                            <button
                                type="button"
                                aria-label="Clear sentence"
                                onClick={() => {
                                    setSentence('');
                                    setSelectedNodeId(null);
                                }}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full grid place-items-center text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors"
                            >
                                <X className="w-4 h-4" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <button type="submit" className="btn-dark px-6 py-3 text-sm shrink-0">
                        Diagram
                    </button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-ink-muted">
                        Click any word in the diagram or token strip below to inspect its Reed-Kellogg rule.
                    </span>
                    <span
                        className={`font-mono tabular-nums ${
                            isOverLimit ? 'text-amber-700 font-semibold' : 'text-ink-muted'
                        }`}
                    >
                        {charCount} / {MAX_SENTENCE_CHARS} chars
                    </span>
                </div>
            </form>

            {/* Diagram Toolbar */}
            {result.ok && (
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-ink/[0.08] bg-surface-subtle/50 px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center rounded-full bg-cobalt-soft border border-cobalt/20 px-2.5 py-0.5 font-semibold text-cobalt">
                            {MOOD_LABELS[result.mood] ?? 'Declarative'}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-paper border border-ink/[0.09] px-2.5 py-0.5 font-mono text-ink-secondary tabular-nums">
                            {result.tokens.length} {result.tokens.length === 1 ? 'token' : 'tokens'}
                        </span>
                        <button
                            type="button"
                            aria-pressed={showPosTags}
                            onClick={() => setShowPosTags((v) => !v)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                                showPosTags
                                    ? 'border-cobalt/35 bg-paper text-cobalt'
                                    : 'border-ink/[0.12] bg-paper text-ink-muted hover:text-ink'
                            }`}
                        >
                            <Tag className="w-3 h-3" aria-hidden="true" />
                            <span>POS tags</span>
                        </button>
                        <div className="inline-flex items-center rounded-full border border-ink/[0.12] bg-paper p-0.5">
                            <button
                                type="button"
                                aria-label="Zoom out"
                                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                                className="w-6 h-6 rounded-full grid place-items-center text-ink-muted hover:text-ink hover:bg-surface-subtle"
                            >
                                <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="px-2 font-mono text-[11px] text-ink-secondary tabular-nums">
                                {Math.round(zoom * 100)}%
                            </span>
                            <button
                                type="button"
                                aria-label="Zoom in"
                                onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
                                className="w-6 h-6 rounded-full grid place-items-center text-ink-muted hover:text-ink hover:bg-surface-subtle"
                            >
                                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCopySvg}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-ink transition-colors"
                        >
                            {copiedSvg ? (
                                <>
                                    <Check className="w-3.5 h-3.5 text-emeraldBrand" aria-hidden="true" />
                                    <span>Copied SVG</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                    <span>Copy SVG</span>
                                </>
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadSvg}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-ink transition-colors"
                        >
                            <Download className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                            <span>Download .svg</span>
                        </button>
                    </div>
                </div>
            )}

            {/* Warnings Strip */}
            {result.ok && result.warnings.length > 0 && (
                <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/60 px-3.5 py-2.5 text-xs text-ink flex items-start gap-2">
                    <Info className="w-4 h-4 text-cobalt shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-0.5">
                        {result.warnings.map((w, idx) => (
                            <p key={idx}>{w}</p>
                        ))}
                    </div>
                </div>
            )}

            {/* Interactive SVG Canvas */}
            {!result.ok ? (
                <div className="rounded-2xl border border-dashed border-ink/[0.16] bg-surface-subtle/40 p-8 text-center space-y-2">
                    <AlertCircle className="w-5 h-5 text-ink-muted mx-auto" aria-hidden="true" />
                    <p className="text-sm font-medium text-ink-secondary">{result.error}</p>
                </div>
            ) : (
                <div className="rounded-2xl border border-ink/[0.09] bg-paper bg-warm-grid overflow-x-auto p-4 sm:p-6 min-h-[220px]">
                    <svg
                        viewBox={result.bounds.viewBox}
                        style={{
                            width: `${Math.round(result.bounds.width * zoom)}px`,
                            maxWidth: 'none',
                        }}
                        className="mx-auto block select-none"
                        role="group"
                        aria-label={`Reed-Kellogg sentence diagram for: ${result.normalizedSentence}`}
                    >
                        <g>
                            {result.lines.map((ln) => {
                                const isActive = Boolean(activeNodeId && ln.nodeId === activeNodeId);
                                const stroke = isActive
                                    ? '#3B5BDB'
                                    : ln.dashed
                                      ? '#5E626B'
                                      : '#101114';
                                const sw = (ln.strokeWidth ?? 1.8) + (isActive ? 0.6 : 0);
                                return (
                                    <line
                                        key={ln.id}
                                        x1={ln.x1}
                                        y1={ln.y1}
                                        x2={ln.x2}
                                        y2={ln.y2}
                                        stroke={stroke}
                                        strokeWidth={sw}
                                        strokeLinecap="round"
                                        strokeDasharray={ln.dashed ? '4 4' : undefined}
                                    />
                                );
                            })}
                        </g>
                        <g>
                            {result.labels.map((lbl) => {
                                const isActive = activeNodeId === lbl.nodeId;
                                const isModifier =
                                    lbl.role === 'adjective' ||
                                    lbl.role === 'determiner' ||
                                    lbl.role === 'adverb' ||
                                    lbl.role === 'adverb-of-modifier' ||
                                    lbl.role === 'preposition';
                                const isConj =
                                    lbl.role === 'conjunction' ||
                                    lbl.role === 'subordinating-conjunction';
                                const fill = isActive
                                    ? '#3B5BDB'
                                    : isConj
                                      ? '#3B5BDB'
                                      : isModifier
                                        ? '#2B2D33'
                                        : '#101114';
                                const fontSize = isConj ? 12 : isModifier ? 13 : 15;
                                const fontWeight = isModifier || isConj ? 500 : 600;
                                const transform = lbl.angleDeg
                                    ? `rotate(${lbl.angleDeg} ${lbl.x} ${lbl.y})`
                                    : undefined;

                                const isFocused = focusedNodeId === lbl.nodeId;
                                const approxW = Math.max(24, lbl.text.length * (fontSize * 0.58) + 12);
                                const boxX =
                                    lbl.anchor === 'middle'
                                        ? lbl.x - approxW / 2
                                        : lbl.anchor === 'end'
                                          ? lbl.x - approxW + 6
                                          : lbl.x - 6;
                                const boxY = lbl.y - fontSize - 2;

                                return (
                                    <g
                                        key={lbl.id}
                                        role="button"
                                        tabIndex={0}
                                        aria-label={`${lbl.text} (${lbl.role})`}
                                        onClick={() => setSelectedNodeId(lbl.nodeId)}
                                        onFocus={() => setFocusedNodeId(lbl.nodeId)}
                                        onBlur={() =>
                                            setFocusedNodeId((cur) => (cur === lbl.nodeId ? null : cur))
                                        }
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                setSelectedNodeId(lbl.nodeId);
                                            }
                                        }}
                                        className="cursor-pointer focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-cobalt"
                                    >
                                        {isFocused && (
                                            <rect
                                                x={boxX}
                                                y={boxY}
                                                width={approxW}
                                                height={fontSize + 8}
                                                rx={5}
                                                fill="#3B5BDB14"
                                                stroke="#3B5BDB"
                                                strokeWidth={1.6}
                                                transform={transform}
                                            />
                                        )}
                                        <text
                                            x={lbl.x}
                                            y={lbl.y}
                                            textAnchor={lbl.anchor}
                                            fill={fill}
                                            fontSize={fontSize}
                                            fontWeight={fontWeight}
                                            fontStyle={lbl.isImplied ? 'italic' : undefined}
                                            transform={transform}
                                            className="font-sans"
                                        >
                                            {lbl.text}
                                        </text>
                                        {showPosTags && !lbl.angleDeg && !lbl.isImplied && (
                                            <text
                                                x={lbl.x}
                                                y={lbl.y + 19}
                                                textAnchor={lbl.anchor}
                                                fill={isActive ? '#3B5BDB' : '#5E626B'}
                                                fontSize={9.5}
                                                className="font-mono"
                                            >
                                                {lbl.pos}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        </g>
                    </svg>
                </div>
            )}

            {/* Token Strip & Grammar Inspector */}
            {result.ok && result.tokens.length > 0 && (
                <div className="space-y-3 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {result.tokens.map((tok) => {
                            const selected = activeNodeId === tok.id;
                            return (
                                <button
                                    key={tok.id}
                                    type="button"
                                    onClick={() => setSelectedNodeId(tok.id)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                                        selected
                                            ? 'border-cobalt bg-cobalt-soft text-cobalt font-semibold'
                                            : 'border-ink/[0.1] bg-paper hover:border-cobalt/40 text-ink'
                                    }`}
                                >
                                    <span>{tok.text}</span>
                                    <span
                                        className={`font-mono text-[10px] rounded px-1 py-0.5 ${
                                            selected
                                                ? 'bg-paper/80 text-cobalt'
                                                : 'bg-surface-subtle text-ink-muted'
                                        }`}
                                    >
                                        {tok.pos}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {activeToken && (
                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/60 p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-display text-base font-bold text-ink">
                                        {activeToken.text}
                                    </span>
                                    <span className="inline-flex items-center rounded-full bg-cobalt-soft border border-cobalt/20 px-2.5 py-0.5 text-xs font-semibold text-cobalt">
                                        {activeToken.roleLabel}
                                    </span>
                                    <span className="inline-flex items-center rounded-full bg-paper border border-ink/[0.09] px-2.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                                        {activeToken.pos} — {activeToken.posLabel}
                                    </span>
                                </div>
                                <p className="text-sm text-ink-secondary leading-relaxed">
                                    {activeToken.explanation}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
