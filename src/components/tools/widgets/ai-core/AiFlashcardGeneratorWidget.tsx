'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
    ChevronLeft,
    ChevronRight,
    Download,
    Eye,
    FileText,
    Layers,
    Loader2,
    Printer,
    RotateCw,
} from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import {
    buildAnkiTxt,
    buildFlashcardsApkg,
    buildFlashcardsCsv,
    downloadBinaryFile,
    downloadTextFile,
    escapeHtml,
    printHtmlDocument,
} from '@/lib/tools/m4-export';
import { normalizeFlashcardResult } from '@/lib/tools/m4-normalize';
import { extractTextFromPdfFile } from '@/lib/tools/pdf-extract';
import { emitToolSuccess } from '@/lib/tools/upsell';

type FlashcardStyle = 'qa' | 'cloze' | 'mixed';

const PRESETS: { label: string; style: FlashcardStyle; cardCount: number; sourceText: string }[] = [
    {
        label: 'Sample: Mitosis & Meiosis',
        style: 'mixed',
        cardCount: 6,
        sourceText:
            'Mitosis produces two genetically identical diploid daughter cells for growth and tissue repair. Meiosis produces four genetically distinct haploid gametes across two divisions. Crossing over between homologous chromosomes occurs during Prophase I, increasing genetic variation. Independent assortment aligns tetrads randomly along the metaphase plate during Metaphase I.',
    },
    {
        label: 'Sample: Psych Memory',
        style: 'cloze',
        cardCount: 6,
        sourceText:
            'Working memory holds active information for roughly 15 to 30 seconds unless rehearsed. The hippocampus consolidates declarative long-term memories, whereas the cerebellum coordinates procedural motor skills. Proactive interference occurs when older memories disrupt recall of new material; retroactive interference occurs when new learning disrupts older recall.',
    },
];

function renderClozeFront(text: string, revealed: boolean): string {
    return text.replace(/\{\{c\d+::([^:}]+)(?:::([^}]+))?\}\}/g, (_m, answer: string, hint?: string) => {
        if (revealed) return `[${answer}]`;
        return hint ? `[${hint}]` : '[ ... ]';
    });
}

export default function AiFlashcardGeneratorWidget() {
    const [sourceText, setSourceText] = useState(PRESETS[0].sourceText);
    const [cardCount, setCardCount] = useState<number>(6);
    const [style, setStyle] = useState<FlashcardStyle>('mixed');
    const [activeIdx, setActiveIdx] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [clozeRevealed, setClozeRevealed] = useState(false);
    const [pdfStatus, setPdfStatus] = useState<string | null>(null);
    const [pdfBusy, setPdfBusy] = useState(false);
    const [clientError, setClientError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run } = useAiTool<
        { sourceText: string; cardCount: number; style: FlashcardStyle },
        Record<string, unknown>
    >('ai-flashcard-generator');

    const normalized = useMemo(() => (data ? normalizeFlashcardResult(data) : null), [data]);

    const safeActiveIdx =
        normalized && normalized.cards.length > 0
            ? Math.min(activeIdx, normalized.cards.length - 1)
            : 0;
    const currentCard =
        normalized && normalized.cards.length > 0
            ? normalized.cards[safeActiveIdx]
            : null;

    const copyText = useMemo(() => {
        if (!normalized) return '';
        return buildAnkiTxt(normalized.cards, normalized.deckTitle);
    }, [normalized]);

    const handlePdfChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setPdfBusy(true);
        setClientError(null);
        setPdfStatus(`Reading ${file.name} locally in your browser...`);
        try {
            const res = await extractTextFromPdfFile(file, { maxPages: 10, maxChars: 8000 });
            if (!res.ok) {
                setPdfStatus(null);
                setClientError(res.error ?? 'Could not read text from this PDF.');
            } else {
                setSourceText(res.text);
                setPdfStatus(
                    `Extracted ${res.text.length.toLocaleString('en-US')} chars from ${res.pagesExtracted} of ${res.pageCount} page(s)${
                        res.truncated ? ' (capped at 10 pages / 8,000 chars)' : ''
                    }.`
                );
            }
        } catch {
            setPdfStatus(null);
            setClientError('Unable to read this PDF in your browser. Please copy and paste the text instead.');
        } finally {
            setPdfBusy(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = sourceText.trim();
        if (!trimmed) {
            setClientError('Paste study notes or import a text-based PDF first.');
            return;
        }
        if (trimmed.length > 8000) {
            setClientError('Source text exceeds the 8,000-character limit.');
            return;
        }
        setClientError(null);
        setActiveIdx(0);
        setIsFlipped(false);
        setClozeRevealed(false);
        await run({
            sourceText: trimmed,
            cardCount: Math.max(4, Math.min(20, Math.round(Number(cardCount) || 10))),
            style,
        });
    };

    const slugName = useMemo(() => {
        const base = (normalized?.deckTitle ?? 'flashcards')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        return base || 'flashcards';
    }, [normalized]);

    const handleDownloadApkg = () => {
        if (!normalized) return;
        const apkgBytes = buildFlashcardsApkg(normalized.cards, normalized.deckTitle);
        downloadBinaryFile(`${slugName}.apkg`, apkgBytes, 'application/octet-stream');
        emitToolSuccess({ slug: 'ai-flashcard-generator', action: 'export', label: `${slugName}.apkg` });
    };

    const handleDownloadCsv = () => {
        if (!normalized) return;
        downloadTextFile(`${slugName}.csv`, buildFlashcardsCsv(normalized.cards), 'text/csv;charset=utf-8');
        emitToolSuccess({ slug: 'ai-flashcard-generator', action: 'export', label: `${slugName}.csv` });
    };

    const handleDownloadAnkiTxt = () => {
        if (!normalized) return;
        downloadTextFile(
            `${slugName}-anki.txt`,
            buildAnkiTxt(normalized.cards, normalized.deckTitle),
            'text/plain;charset=utf-8'
        );
        emitToolSuccess({ slug: 'ai-flashcard-generator', action: 'export', label: `${slugName}-anki.txt` });
    };

    const handlePrint = () => {
        if (!normalized) return;
        const bodyHtml = `
            <div class="sheet-header">
                <h1 class="sheet-title">${escapeHtml(normalized.deckTitle)}</h1>
                <span class="sheet-meta">${normalized.cards.length} cards · ExamGhost</span>
            </div>
            <div class="flashcard-grid">
                ${normalized.cards
                    .map(
                        (c, i) => `
                    <div class="card-box">
                        <h3>#${i + 1} · ${escapeHtml(c.type.toUpperCase())} (${escapeHtml(c.tag)})</h3>
                        <p><strong>Front:</strong> ${escapeHtml(c.front)}</p>
                        <p><strong>Back:</strong> ${escapeHtml(c.back)}</p>
                    </div>
                `
                    )
                    .join('')}
            </div>
        `;
        printHtmlDocument(normalized.deckTitle, bodyHtml);
        emitToolSuccess({ slug: 'ai-flashcard-generator', action: 'export', label: 'Print / Save PDF' });
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setSourceText(p.sourceText);
                        setStyle(p.style);
                        setCardCount(p.cardCount);
                        setPdfStatus(null);
                        setClientError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-xl border border-dashed border-ink/[0.18] bg-surface-subtle/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-cobalt shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="text-xs text-ink-secondary space-y-0.5 min-w-0">
                            <p className="font-semibold text-ink">
                                Optional: Import text from a PDF (runs locally in your browser)
                            </p>
                            <p className="text-ink-muted">
                                Up to 10 pages / 8,000 chars max. No file is uploaded to any server.
                            </p>
                            {pdfStatus && <p className="text-emeraldBrand font-medium">{pdfStatus}</p>}
                        </div>
                    </div>
                    <div className="shrink-0">
                        <input
                            ref={fileInputRef}
                            id="fc-pdf-upload"
                            type="file"
                            accept="application/pdf,.pdf"
                            onChange={handlePdfChange}
                            className="sr-only peer"
                        />
                        <label
                            htmlFor="fc-pdf-upload"
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.14] bg-paper hover:bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-ink cursor-pointer transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-cobalt/30"
                        >
                            {pdfBusy ? 'Reading PDF...' : 'Choose PDF File'}
                        </label>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="fc-source" className="text-sm font-semibold text-ink">
                            Study notes or extracted PDF text
                        </label>
                        <AiCharCounter value={sourceText} max={8000} />
                    </div>
                    <textarea
                        id="fc-source"
                        rows={4}
                        value={sourceText}
                        onChange={(e) => setSourceText(e.target.value)}
                        placeholder="Paste notes, definitions, or extract text from a PDF above..."
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="grid sm:grid-cols-3 gap-3 items-end">
                    <div className="space-y-1">
                        <label htmlFor="fc-count" className="block text-xs font-semibold text-ink-secondary">
                            Cards (4–20)
                        </label>
                        <select
                            id="fc-count"
                            value={cardCount}
                            onChange={(e) => setCardCount(Number(e.target.value))}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            {[4, 6, 8, 10, 12, 15, 20].map((n) => (
                                <option key={n} value={n}>
                                    {n} cards
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="fc-style" className="block text-xs font-semibold text-ink-secondary">
                            Card style
                        </label>
                        <select
                            id="fc-style"
                            value={style}
                            onChange={(e) => setStyle(e.target.value as FlashcardStyle)}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            <option value="mixed">Mixed (Q&amp;A + Cloze)</option>
                            <option value="qa">Standard Q&amp;A</option>
                            <option value="cloze">Anki Cloze ({'{{c1::...}}'})</option>
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="btn-dark px-5 py-2.5 text-sm disabled:opacity-60 justify-center"
                    >
                        {status === 'loading' ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Building deck...</span>
                            </>
                        ) : (
                            <>
                                <Layers className="w-4 h-4" aria-hidden="true" />
                                <span>Generate Flashcards</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            {(clientError || (status === 'error' && error)) && (
                <AiErrorBanner
                    error={clientError ?? error ?? 'Unable to generate flashcards.'}
                    code={clientError ? 'CLIENT_VALIDATION' : errorCode}
                    retryAfterSeconds={retryAfterSeconds}
                />
            )}

            {status === 'success' && normalized && (
                <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/40 p-4 sm:p-5 space-y-4">
                    <AiResultHeader
                        toolId="ai-flashcard-generator"
                        title={`${normalized.deckTitle} (${normalized.cards.length} cards)`}
                        model={model}
                        cached={cached}
                        copyText={copyText}
                    />

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleDownloadApkg}
                            className="inline-flex items-center gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-bright px-3.5 py-1.5 text-xs font-semibold transition-colors"
                        >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Download .apkg</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadCsv}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                        >
                            <Download className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                            <span>Download .csv</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadAnkiTxt}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                        >
                            <Download className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                            <span>Download Anki .txt</span>
                        </button>
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                        >
                            <Printer className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                            <span>Print / Save PDF</span>
                        </button>
                    </div>

                    {currentCard && (
                        <div className="rounded-2xl border border-ink/[0.10] bg-paper p-5 space-y-4 shadow-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-surface-subtle text-ink">
                                        Card {safeActiveIdx + 1} / {normalized.cards.length}
                                    </span>
                                    <span className="text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
                                        {currentCard.type === 'cloze' ? 'Cloze' : 'Q&A'}
                                    </span>
                                    <span className="text-xs font-mono text-ink-muted">
                                        #{currentCard.tag}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {currentCard.type === 'cloze' && (
                                        <button
                                            type="button"
                                            aria-pressed={clozeRevealed}
                                            onClick={() => setClozeRevealed((v) => !v)}
                                            className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-surface-subtle px-3 py-1 text-xs font-medium text-ink hover:bg-paper transition-colors"
                                        >
                                            <Eye className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                                            <span>{clozeRevealed ? 'Blank Cloze' : 'Reveal Cloze'}</span>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        aria-pressed={isFlipped}
                                        onClick={() => setIsFlipped((v) => !v)}
                                        className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-surface-subtle px-3 py-1 text-xs font-medium text-ink hover:bg-paper transition-colors"
                                    >
                                        <RotateCw className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                        <span>{isFlipped ? 'Show Front' : 'Flip Card'}</span>
                                    </button>
                                </div>
                            </div>

                            <div
                                onClick={() => setIsFlipped((v) => !v)}
                                role="button"
                                tabIndex={0}
                                aria-pressed={isFlipped}
                                aria-label={
                                    isFlipped
                                        ? 'Flashcard back, activate to show front'
                                        : 'Flashcard front, activate to flip card'
                                }
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        setIsFlipped((v) => !v);
                                    }
                                }}
                                className="min-h-[120px] rounded-xl border border-ink/[0.08] bg-surface-subtle/40 p-5 flex flex-col justify-center cursor-pointer"
                            >
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted mb-1.5">
                                    {isFlipped ? 'Back / Explanation' : 'Front / Prompt'}
                                </p>
                                <p className="font-display text-base sm:text-lg font-semibold text-ink leading-snug">
                                    {isFlipped
                                        ? currentCard.back || renderClozeFront(currentCard.front, true)
                                        : currentCard.type === 'cloze'
                                          ? renderClozeFront(currentCard.front, clozeRevealed)
                                          : currentCard.front}
                                </p>
                            </div>

                            <div className="flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveIdx((i) => Math.max(0, i - 1));
                                        setIsFlipped(false);
                                        setClozeRevealed(false);
                                    }}
                                    disabled={safeActiveIdx === 0}
                                    className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper px-3.5 py-1.5 text-xs font-medium text-ink disabled:opacity-40"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Previous</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveIdx((i) => Math.min(normalized.cards.length - 1, i + 1));
                                        setIsFlipped(false);
                                        setClozeRevealed(false);
                                    }}
                                    disabled={safeActiveIdx >= normalized.cards.length - 1}
                                    className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper px-3.5 py-1.5 text-xs font-medium text-ink disabled:opacity-40"
                                >
                                    <span>Next</span>
                                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-3">
                        {normalized.cards.map((card, idx) => (
                            <button
                                key={`${card.id}-${idx}`}
                                type="button"
                                aria-pressed={idx === safeActiveIdx}
                                onClick={() => {
                                    setActiveIdx(idx);
                                    setIsFlipped(false);
                                    setClozeRevealed(false);
                                }}
                                className={`text-left rounded-xl border p-3.5 space-y-1.5 transition-colors ${
                                    idx === safeActiveIdx
                                        ? 'border-cobalt bg-cobalt-soft/35'
                                        : 'border-ink/[0.08] bg-paper hover:bg-surface-subtle/50'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-ink-muted">
                                    <span>
                                        #{idx + 1} · {card.type.toUpperCase()}
                                    </span>
                                    <span>{card.tag}</span>
                                </div>
                                <p className="text-sm font-semibold text-ink line-clamp-2">{card.front}</p>
                                {card.back && (
                                    <p className="text-xs text-ink-muted line-clamp-2">{card.back}</p>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
