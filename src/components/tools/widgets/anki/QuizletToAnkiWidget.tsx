'use client';

import React, { useMemo, useState } from 'react';
import {
    AlertTriangle,
    Check,
    ChevronLeft,
    ChevronRight,
    Copy,
    Download,
    FileSpreadsheet,
    FileText,
    Layers,
    Package,
    RotateCw,
    Sparkles,
    Table as TableIcon,
    Trash2,
} from 'lucide-react';
import {
    buildApkgBytes,
    exportAnkiTxt,
    exportStandardCsv,
    getQuizletPresetSamples,
    parseQuizletInput,
    type CardDelimiterMode,
    type TermDelimiterMode,
} from '@/lib/tools/anki';
import { emitToolSuccess } from '@/lib/tools/upsell';

const PRESETS = getQuizletPresetSamples();

const DELIM_LABELS: Record<Exclude<TermDelimiterMode, 'auto'>, string> = {
    tab: 'Tab (\\t)',
    dash: 'Dash ( - )',
    comma: 'Comma (,)',
    semicolon: 'Semicolon (;)',
    custom: 'Custom',
};

function slugifyFilename(name: string): string {
    const cleaned = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return cleaned || 'quizlet-anki-deck';
}

function triggerBytesDownload(bytes: Uint8Array, filename: string, mimeType: string): void {
    const bufferCopy = new Uint8Array(bytes.byteLength);
    bufferCopy.set(bytes);
    const blob = new Blob([bufferCopy.buffer], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerTextDownload(text: string, filename: string, mimeType: string): void {
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function QuizletToAnkiWidget() {
    const initialPreset = PRESETS[0];

    const [rawText, setRawText] = useState<string>(initialPreset.rawText);
    const [deckName, setDeckName] = useState<string>(initialPreset.deckName);
    const [termDelimiterMode, setTermDelimiterMode] = useState<TermDelimiterMode>(
        initialPreset.termDelimiterMode
    );
    const [customTermDelimiter, setCustomTermDelimiter] = useState<string>('::');
    const [cardDelimiterMode, setCardDelimiterMode] = useState<CardDelimiterMode>(
        initialPreset.cardDelimiterMode
    );
    const [customCardDelimiter, setCustomCardDelimiter] = useState<string>('---');
    const [bulkTags, setBulkTags] = useState<string>(initialPreset.bulkTags);
    const [parseThirdColumnTags, setParseThirdColumnTags] = useState<boolean>(true);
    const [convertClozeSyntax, setConvertClozeSyntax] = useState<boolean>(
        initialPreset.convertClozeSyntax
    );
    const [convertNewlinesToBr, setConvertNewlinesToBr] = useState<boolean>(true);
    const [deduplicateFronts, setDeduplicateFronts] = useState<boolean>(false);

    const [previewMode, setPreviewMode] = useState<'table' | 'flip'>('table');
    const [flipIndex, setFlipIndex] = useState<number>(0);
    const [isFlipped, setIsFlipped] = useState<boolean>(false);
    const [showWarnings, setShowWarnings] = useState<boolean>(false);
    const [copiedTsv, setCopiedTsv] = useState<boolean>(false);
    const [lastActionMsg, setLastActionMsg] = useState<string | null>(null);

    const parsed = useMemo(
        () =>
            parseQuizletInput(rawText, {
                termDelimiterMode,
                customTermDelimiter,
                cardDelimiterMode,
                customCardDelimiter,
                trimFields: true,
                skipEmptyLines: true,
                convertNewlinesToBr,
                convertClozeSyntax,
                parseThirdColumnTags,
                bulkTags,
            }),
        [
            rawText,
            termDelimiterMode,
            customTermDelimiter,
            cardDelimiterMode,
            customCardDelimiter,
            convertNewlinesToBr,
            convertClozeSyntax,
            parseThirdColumnTags,
            bulkTags,
        ]
    );

    const exportCards = useMemo(
        () => (deduplicateFronts ? parsed.cards.filter((c) => !c.isDuplicate) : parsed.cards),
        [parsed.cards, deduplicateFronts]
    );

    const safeFlipIndex =
        exportCards.length === 0 ? 0 : Math.min(flipIndex, exportCards.length - 1);
    const activeFlipCard = exportCards[safeFlipIndex];

    const applyPreset = (presetId: string) => {
        const found = PRESETS.find((p) => p.id === presetId);
        if (!found) return;
        setRawText(found.rawText);
        setDeckName(found.deckName);
        setTermDelimiterMode(found.termDelimiterMode);
        setCardDelimiterMode(found.cardDelimiterMode);
        setConvertClozeSyntax(found.convertClozeSyntax);
        setBulkTags(found.bulkTags);
        setFlipIndex(0);
        setIsFlipped(false);
        setLastActionMsg(null);
        emitToolSuccess({ slug: 'quizlet-to-anki-converter', action: 'calculate', label: found.label });
    };

    const handleClear = () => {
        setRawText('');
        setFlipIndex(0);
        setIsFlipped(false);
        setLastActionMsg(null);
    };

    const effectiveDeckName = deckName.trim() || 'Quizlet Study Deck';
    const baseFilename = slugifyFilename(effectiveDeckName);

    const handleDownloadApkg = () => {
        if (exportCards.length === 0) return;
        const bytes = buildApkgBytes(exportCards, {
            deckName: effectiveDeckName,
            noteType: 'auto',
            includeHtml: convertNewlinesToBr,
        });
        triggerBytesDownload(bytes, `${baseFilename}.apkg`, 'application/octet-stream');
        setLastActionMsg(`Downloaded ${baseFilename}.apkg (${exportCards.length} cards)`);
        emitToolSuccess({ slug: 'quizlet-to-anki-converter', action: 'export', label: `${baseFilename}.apkg` });
    };

    const handleDownloadTxt = () => {
        if (exportCards.length === 0) return;
        const txt = exportAnkiTxt(exportCards, {
            deckName: effectiveDeckName,
            noteType: 'auto',
            includeHtml: convertNewlinesToBr,
        });
        triggerTextDownload(txt, `${baseFilename}-anki.txt`, 'text/plain;charset=utf-8');
        setLastActionMsg(`Downloaded ${baseFilename}-anki.txt`);
        emitToolSuccess({ slug: 'quizlet-to-anki-converter', action: 'export', label: `${baseFilename}-anki.txt` });
    };

    const handleDownloadCsv = () => {
        if (exportCards.length === 0) return;
        const csv = exportStandardCsv(exportCards, {
            deckName: effectiveDeckName,
            includeHeadersInCsv: true,
        });
        triggerTextDownload(csv, `${baseFilename}.csv`, 'text/csv;charset=utf-8');
        setLastActionMsg(`Downloaded ${baseFilename}.csv`);
        emitToolSuccess({ slug: 'quizlet-to-anki-converter', action: 'export', label: `${baseFilename}.csv` });
    };

    const handleCopyTsv = async () => {
        if (exportCards.length === 0) return;
        const txt = exportAnkiTxt(exportCards, {
            deckName: effectiveDeckName,
            noteType: 'auto',
            includeHtml: convertNewlinesToBr,
        });
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(txt);
            } else {
                throw new Error('Clipboard API unavailable');
            }
            setCopiedTsv(true);
            setLastActionMsg('Copied Anki TSV with import headers');
            setTimeout(() => setCopiedTsv(false), 1800);
            emitToolSuccess({ slug: 'quizlet-to-anki-converter', action: 'copy', label: 'Copy Anki TSV' });
        } catch {
            try {
                const el = document.createElement('textarea');
                el.value = txt;
                el.setAttribute('readonly', '');
                el.style.position = 'fixed';
                el.style.opacity = '0';
                document.body.appendChild(el);
                el.select();
                const ok = document.execCommand('copy');
                el.remove();
                if (ok) {
                    setCopiedTsv(true);
                    setLastActionMsg('Copied Anki TSV with import headers');
                    setTimeout(() => setCopiedTsv(false), 1800);
                    emitToolSuccess({ slug: 'quizlet-to-anki-converter', action: 'copy', label: 'Copy Anki TSV' });
                }
            } catch {
                // Clipboard blocked; ignore
            }
        }
    };

    return (
        <div className="space-y-5 min-w-0">
            {/* Preset Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-xs font-medium text-ink-muted inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-cobalt shrink-0" aria-hidden="true" />
                        Try a sample:
                    </span>
                    {PRESETS.map((preset) => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyPreset(preset.id)}
                            className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
                {rawText.length > 0 && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors shrink-0"
                    >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Clear</span>
                    </button>
                )}
            </div>

            {/* Textarea Input */}
            <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                        htmlFor="quizlet-raw-input"
                        className="text-sm font-semibold text-ink"
                    >
                        Paste Quizlet Export Text or CSV / TSV Flashcards
                    </label>
                    <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {rawText.length.toLocaleString('en-US')} chars
                    </span>
                </div>
                <textarea
                    id="quizlet-raw-input"
                    rows={7}
                    value={rawText}
                    onChange={(e) => {
                        setRawText(e.target.value);
                        setLastActionMsg(null);
                    }}
                    placeholder={
                        'Paste exported Quizlet text here, e.g.\nMitosis\tCell division producing two identical daughter cells\nMeiosis\tCell division producing four haploid gametes'
                    }
                    className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-3 font-mono text-xs sm:text-[13px] leading-relaxed text-ink placeholder:text-ink-muted/60 focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                />
            </div>

            {/* Configuration Grid */}
            <div className="rounded-2xl border border-ink/[0.08] bg-surface-subtle/50 p-4 space-y-4 min-w-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="min-w-0">
                        <label
                            htmlFor="anki-deck-name"
                            className="block text-xs font-semibold text-ink-secondary mb-1.5"
                        >
                            Anki Deck Name
                        </label>
                        <input
                            id="anki-deck-name"
                            type="text"
                            value={deckName}
                            onChange={(e) => setDeckName(e.target.value)}
                            placeholder="Quizlet Study Deck"
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>

                    <div className="min-w-0">
                        <label
                            htmlFor="term-delimiter-select"
                            className="block text-xs font-semibold text-ink-secondary mb-1.5"
                        >
                            Between Term &amp; Definition
                        </label>
                        <select
                            id="term-delimiter-select"
                            value={termDelimiterMode}
                            onChange={(e) => setTermDelimiterMode(e.target.value as TermDelimiterMode)}
                            className="select-chevron w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        >
                            <option value="auto">Auto-detect</option>
                            <option value="tab">Tab (\t)</option>
                            <option value="dash">Dash ( - )</option>
                            <option value="comma">Comma (,)</option>
                            <option value="semicolon">Semicolon (;)</option>
                            <option value="custom">Custom</option>
                        </select>
                        {termDelimiterMode === 'custom' && (
                            <input
                                type="text"
                                aria-label="Custom term delimiter"
                                value={customTermDelimiter}
                                onChange={(e) => setCustomTermDelimiter(e.target.value)}
                                placeholder="e.g. :: or \t"
                                className="mt-2 w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-1.5 font-mono text-xs text-ink focus:outline-none focus-visible:border-cobalt"
                            />
                        )}
                    </div>

                    <div className="min-w-0">
                        <label
                            htmlFor="card-delimiter-select"
                            className="block text-xs font-semibold text-ink-secondary mb-1.5"
                        >
                            Between Cards
                        </label>
                        <select
                            id="card-delimiter-select"
                            value={cardDelimiterMode}
                            onChange={(e) => setCardDelimiterMode(e.target.value as CardDelimiterMode)}
                            className="select-chevron w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        >
                            <option value="newline">New line (\n)</option>
                            <option value="double-newline">Blank line (\n\n)</option>
                            <option value="semicolon">Semicolon (;)</option>
                            <option value="custom">Custom</option>
                        </select>
                        {cardDelimiterMode === 'custom' && (
                            <input
                                type="text"
                                aria-label="Custom card row delimiter"
                                value={customCardDelimiter}
                                onChange={(e) => setCustomCardDelimiter(e.target.value)}
                                placeholder="e.g. --- or \n\n"
                                className="mt-2 w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-1.5 font-mono text-xs text-ink focus:outline-none focus-visible:border-cobalt"
                            />
                        )}
                    </div>

                    <div className="min-w-0">
                        <label
                            htmlFor="anki-bulk-tags"
                            className="block text-xs font-semibold text-ink-secondary mb-1.5"
                        >
                            Deck Tags (optional)
                        </label>
                        <input
                            id="anki-bulk-tags"
                            type="text"
                            value={bulkTags}
                            onChange={(e) => setBulkTags(e.target.value)}
                            placeholder="e.g. bio101 midterm"
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>
                </div>

                {/* Option Toggles */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 border-t border-ink/[0.07] text-xs text-ink-secondary">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={parseThirdColumnTags}
                            onChange={(e) => setParseThirdColumnTags(e.target.checked)}
                            className="rounded border-ink/25 text-cobalt focus:ring-cobalt/30"
                        />
                        <span>Parse 3rd column as tags</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={convertClozeSyntax}
                            onChange={(e) => setConvertClozeSyntax(e.target.checked)}
                            className="rounded border-ink/25 text-cobalt focus:ring-cobalt/30"
                        />
                        <span>Convert [blank] / ___ to Cloze</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={convertNewlinesToBr}
                            onChange={(e) => setConvertNewlinesToBr(e.target.checked)}
                            className="rounded border-ink/25 text-cobalt focus:ring-cobalt/30"
                        />
                        <span>Convert line breaks to &lt;br&gt;</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={deduplicateFronts}
                            onChange={(e) => setDeduplicateFronts(e.target.checked)}
                            className="rounded border-ink/25 text-cobalt focus:ring-cobalt/30"
                        />
                        <span>Remove duplicate front terms</span>
                    </label>
                </div>
            </div>

            {/* Live Stats & Warnings Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-paper px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emeraldBrand-soft border border-emeraldBrand/20 px-2.5 py-0.5 font-semibold text-emeraldBrand tabular-nums">
                        {exportCards.length} {exportCards.length === 1 ? 'card' : 'cards'} ready
                    </span>
                    <span className="inline-flex items-center rounded-full bg-surface-subtle border border-ink/[0.08] px-2.5 py-0.5 text-ink-secondary">
                        Delimiter: <strong className="ml-1 font-mono text-ink">{DELIM_LABELS[parsed.detectedTermDelimiter]}</strong>
                    </span>
                    {parsed.stats.clozeCount > 0 && (
                        <span className="inline-flex items-center rounded-full bg-cobalt-soft border border-cobalt/20 px-2.5 py-0.5 font-medium text-cobalt tabular-nums">
                            {parsed.stats.clozeCount} Cloze
                        </span>
                    )}
                    {parsed.stats.duplicateCount > 0 && (
                        <button
                            type="button"
                            onClick={() => setDeduplicateFronts((v) => !v)}
                            className="inline-flex items-center rounded-full bg-amber-50 border border-amber-300/70 px-2.5 py-0.5 font-medium text-amber-800 hover:bg-amber-100 transition-colors tabular-nums"
                        >
                            {parsed.stats.duplicateCount} duplicate{parsed.stats.duplicateCount === 1 ? '' : 's'}{' '}
                            {deduplicateFronts ? '(filtered)' : '(click to remove)'}
                        </button>
                    )}
                    {parsed.warnings.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setShowWarnings((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300/70 px-2.5 py-0.5 font-medium text-amber-800 hover:bg-amber-100 transition-colors tabular-nums"
                        >
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            <span>
                                {parsed.warnings.length} skipped {parsed.warnings.length === 1 ? 'line' : 'lines'}
                            </span>
                        </button>
                    )}
                </div>

                {/* Preview Mode Switch */}
                <div className="inline-flex items-center rounded-full border border-ink/[0.1] bg-surface-subtle p-0.5">
                    <button
                        type="button"
                        onClick={() => setPreviewMode('table')}
                        aria-pressed={previewMode === 'table'}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                            previewMode === 'table'
                                ? 'bg-paper text-ink shadow-xs'
                                : 'text-ink-muted hover:text-ink'
                        }`}
                    >
                        <TableIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Table</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setPreviewMode('flip');
                            setIsFlipped(false);
                        }}
                        aria-pressed={previewMode === 'flip'}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                            previewMode === 'flip'
                                ? 'bg-paper text-ink shadow-xs'
                                : 'text-ink-muted hover:text-ink'
                        }`}
                    >
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Card Flip</span>
                    </button>
                </div>
            </div>

            {/* Expandable Line Warnings */}
            {showWarnings && parsed.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-300/70 bg-amber-50/70 p-3.5 text-xs text-amber-950 space-y-1.5">
                    <p className="font-semibold">Skipped lines missing a term-definition delimiter or field:</p>
                    <ul className="space-y-1 font-mono text-[11px] max-h-36 overflow-y-auto">
                        {parsed.warnings.map((w, idx) => (
                            <li key={`${w.lineNumber}-${idx}`}>
                                Line {w.lineNumber} ({w.reason}): {w.rawSnippet || '(empty)'}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Export Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleDownloadApkg}
                        disabled={exportCards.length === 0}
                        className="btn-dark px-5 py-2.5 text-sm disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                        <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Download Anki Deck (.apkg)</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleDownloadTxt}
                        disabled={exportCards.length === 0}
                        className="btn-soft px-4 py-2 text-xs sm:text-sm disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                        <FileText className="w-3.5 h-3.5 text-ink-muted shrink-0" aria-hidden="true" />
                        <span>Download Anki Text (.txt)</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleDownloadCsv}
                        disabled={exportCards.length === 0}
                        className="btn-soft px-4 py-2 text-xs sm:text-sm disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-ink-muted shrink-0" aria-hidden="true" />
                        <span>Download CSV (.csv)</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleCopyTsv}
                        disabled={exportCards.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3.5 py-2 text-xs font-medium text-ink transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                        {copiedTsv ? (
                            <>
                                <Check className="w-3.5 h-3.5 text-emeraldBrand" aria-hidden="true" />
                                <span>Copied TSV</span>
                            </>
                        ) : (
                            <>
                                <Copy className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                                <span>Copy Anki TSV</span>
                            </>
                        )}
                    </button>
                </div>

                {lastActionMsg && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emeraldBrand">
                        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{lastActionMsg}</span>
                    </span>
                )}
            </div>

            {/* Preview Area */}
            {exportCards.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink/[0.16] bg-surface-subtle/40 p-8 text-center text-sm text-ink-muted">
                    Paste Quizlet export text above or click a sample preset to preview your Anki cards.
                </div>
            ) : previewMode === 'table' ? (
                <div className="overflow-x-auto rounded-2xl border border-ink/[0.09] bg-paper">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="bg-surface-subtle/80 border-b border-ink/[0.08]">
                                <th scope="col" className="px-3.5 py-2.5 font-display font-semibold text-ink w-10">
                                    #
                                </th>
                                <th scope="col" className="px-3.5 py-2.5 font-display font-semibold text-ink">
                                    Front (Term)
                                </th>
                                <th scope="col" className="px-3.5 py-2.5 font-display font-semibold text-ink">
                                    Back (Definition)
                                </th>
                                <th scope="col" className="px-3.5 py-2.5 font-display font-semibold text-ink">
                                    Tags &amp; Type
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-ink/[0.07]">
                            {exportCards.slice(0, 100).map((card) => (
                                <tr key={card.index} className="hover:bg-surface-subtle/35 align-top">
                                    <td className="px-3.5 py-2.5 font-mono text-xs text-ink-muted tabular-nums">
                                        {card.index}
                                    </td>
                                    <td className="px-3.5 py-2.5 font-medium text-ink whitespace-pre-wrap break-words max-w-[260px]">
                                        {card.rawFront}
                                    </td>
                                    <td className="px-3.5 py-2.5 text-ink-secondary whitespace-pre-wrap break-words max-w-[340px]">
                                        {card.rawBack}
                                    </td>
                                    <td className="px-3.5 py-2.5">
                                        <div className="flex flex-wrap items-center gap-1">
                                            <span
                                                className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                                    card.isCloze
                                                        ? 'bg-cobalt-soft text-cobalt'
                                                        : 'bg-surface-subtle text-ink-secondary'
                                                }`}
                                            >
                                                {card.isCloze ? 'Cloze' : 'Basic'}
                                            </span>
                                            {card.isDuplicate && (
                                                <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                                    Dup
                                                </span>
                                            )}
                                            {card.tags.map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="inline-flex rounded-full border border-ink/[0.09] bg-paper px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                                                >
                                                    #{tag}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {exportCards.length > 100 && (
                        <p className="px-4 py-2.5 text-xs text-ink-muted border-t border-ink/[0.07] bg-surface-subtle/40">
                            Showing first 100 cards in preview; all {exportCards.length} cards are included in your export.
                        </p>
                    )}
                </div>
            ) : (
                <div className="rounded-2xl border border-ink/[0.09] bg-surface-subtle/45 p-4 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
                        <span className="font-mono tabular-nums">
                            Card {safeFlipIndex + 1} of {exportCards.length}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="rounded-full bg-paper border border-ink/[0.09] px-2.5 py-0.5 font-medium text-ink">
                                {activeFlipCard.isCloze ? 'Cloze' : 'Basic'}
                            </span>
                            {activeFlipCard.tags.slice(0, 3).map((t) => (
                                <span
                                    key={t}
                                    className="rounded-full bg-paper border border-ink/[0.09] px-2 py-0.5 font-mono text-[11px]"
                                >
                                    #{t}
                                </span>
                            ))}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsFlipped((f) => !f)}
                        className="w-full min-h-[168px] rounded-2xl border border-ink/[0.1] bg-paper p-6 text-center shadow-xs hover:border-cobalt/40 transition-colors flex flex-col items-center justify-center gap-3"
                    >
                        <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                            {isFlipped ? 'Back (Definition)' : 'Front (Term) — Click to flip'}
                        </span>
                        <p className="font-display text-base sm:text-lg font-semibold text-ink whitespace-pre-wrap break-words max-w-xl">
                            {isFlipped ? activeFlipCard.rawBack : activeFlipCard.rawFront}
                        </p>
                        <span className="inline-flex items-center gap-1 text-xs text-cobalt font-medium mt-1">
                            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Flip card</span>
                        </span>
                    </button>

                    <div className="flex items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setFlipIndex((i) => Math.max(0, i - 1));
                                setIsFlipped(false);
                            }}
                            disabled={safeFlipIndex === 0}
                            className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-ink disabled:opacity-40"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Previous</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setFlipIndex((i) => Math.min(exportCards.length - 1, i + 1));
                                setIsFlipped(false);
                            }}
                            disabled={safeFlipIndex >= exportCards.length - 1}
                            className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3.5 py-1.5 text-xs font-medium text-ink disabled:opacity-40"
                        >
                            <span>Next</span>
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
