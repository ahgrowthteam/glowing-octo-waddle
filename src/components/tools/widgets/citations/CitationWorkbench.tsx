'use client';

import React, { useMemo, useState } from 'react';
import {
    ArrowDown,
    ArrowUp,
    BookOpen,
    Check,
    Copy,
    Download,
    Link2,
    Plus,
    RotateCcw,
    Sparkles,
    Trash2,
    Users,
} from 'lucide-react';
import {
    buildBibtexLibrary,
    CITATION_PRESETS,
    formatAsa,
    formatBibtex,
    formatChicago,
    formatIeee,
    formatIeeeBibliography,
    formatIeeeInText,
    getPresetsForStyle,
    parseAuthorList,
    parseQuickIdentifier,
    reorderSource,
    type BibtexEntryType,
    type CitationAuthor,
    type CitationSource,
    type CitationSourceType,
    type FormattedText,
} from '@/lib/tools/citations';
import { emitToolSuccess } from '@/lib/tools/upsell';

export type CitationWorkbenchStyle = 'chicago' | 'asa' | 'bibtex' | 'ieee';

const STYLE_TO_SLUG: Record<CitationWorkbenchStyle, string> = {
    chicago: 'chicago-citation-generator',
    asa: 'asa-citation-generator',
    bibtex: 'bibtex-citation-generator',
    ieee: 'ieee-citation-generator',
};

const INPUT_CLASS =
    'w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 transition-colors';

const SELECT_CLASS = `${INPUT_CLASS} appearance-none select-chevron pr-8`;

const LABEL_CLASS = 'block text-xs font-semibold text-ink-secondary mb-1';

const SOURCE_TYPES: { id: CitationSourceType; label: string }[] = [
    { id: 'journal', label: 'Journal Article' },
    { id: 'book', label: 'Book' },
    { id: 'chapter', label: 'Book Chapter' },
    { id: 'conference', label: 'Conference Paper' },
    { id: 'website', label: 'Website / Report' },
];

const BIBTEX_TYPES: { id: 'auto' | BibtexEntryType; label: string }[] = [
    { id: 'auto', label: 'Auto (from source type)' },
    { id: 'article', label: '@article' },
    { id: 'book', label: '@book' },
    { id: 'inproceedings', label: '@inproceedings' },
    { id: 'incollection', label: '@incollection' },
    { id: 'misc', label: '@misc' },
];

function cloneSource(src: CitationSource): CitationSource {
    return {
        ...src,
        authors: src.authors.map((a) => ({ ...a })),
        editors: src.editors ? src.editors.map((e) => ({ ...e })) : undefined,
    };
}

function formatEditorsDisplay(editors?: CitationAuthor[]): string {
    return (editors ?? [])
        .map((e) => {
            const base = [e.firstName, e.middleName, e.lastName].filter(Boolean).join(' ');
            if (base && e.suffix) return `${base}, ${e.suffix}`;
            return base || e.suffix || '';
        })
        .filter(Boolean)
        .join('; ');
}

function normalizeSourceForType(prev: CitationSource, nextType: CitationSourceType): CitationSource {
    const normalizedTitle =
        prev.sourceType === 'chapter' ? prev.chapterTitle || prev.title : prev.title;
    const normalizedContainer =
        prev.sourceType === 'conference'
            ? prev.conferenceName || prev.containerTitle
            : prev.containerTitle;
    const normalizedCity =
        prev.sourceType === 'conference'
            ? prev.conferenceLocation || prev.city
            : prev.city;
    const supportsEditors = nextType === 'book' || nextType === 'chapter';

    return {
        ...prev,
        sourceType: nextType,
        title: normalizedTitle,
        chapterTitle: nextType === 'chapter' ? normalizedTitle : undefined,
        containerTitle: normalizedContainer,
        conferenceName: nextType === 'conference' ? normalizedContainer : undefined,
        city: normalizedCity,
        conferenceLocation: nextType === 'conference' ? normalizedCity : undefined,
        editors: supportsEditors ? prev.editors : undefined,
    };
}

function getDefaultPresetId(style: CitationWorkbenchStyle): string {
    switch (style) {
        case 'bibtex':
            return 'conference-8-authors';
        case 'ieee':
            return 'journal-4-authors';
        case 'asa':
            return 'journal-doi';
        case 'chicago':
        default:
            return 'journal-doi';
    }
}

function SegmentedText({ formatted }: { formatted: FormattedText }) {
    return (
        <span>
            {formatted.segments.map((seg, idx) =>
                seg.italic ? (
                    <em key={idx} className="italic">
                        {seg.text}
                    </em>
                ) : (
                    <React.Fragment key={idx}>{seg.text}</React.Fragment>
                )
            )}
        </span>
    );
}

function CopyButton({
    text,
    slug,
    label = 'Copy',
    className = '',
}: {
    text: string;
    slug: string;
    label?: string;
    className?: string;
}) {
    const [copied, setCopied] = useState(false);

    const onCopy = async () => {
        if (!text) return;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
                emitToolSuccess({ slug, action: 'copy', label });
                return;
            }
        } catch {
            // Fall through to textarea execCommand fallback
        }
        try {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.setAttribute('readonly', '');
            textarea.style.position = 'fixed';
            textarea.style.top = '-9999px';
            textarea.style.left = '-9999px';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.focus();
            textarea.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(textarea);
            if (ok) {
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
                emitToolSuccess({ slug, action: 'copy', label });
            }
        } catch {
            // Clipboard unavailable in restricted browser context
        }
    };

    return (
        <button
            type="button"
            onClick={onCopy}
            className={`inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors shrink-0 ${className}`}
        >
            {copied ? (
                <>
                    <Check className="w-3.5 h-3.5 text-emeraldBrand" aria-hidden="true" />
                    <span>Copied</span>
                </>
            ) : (
                <>
                    <Copy className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                    <span>{label}</span>
                </>
            )}
        </button>
    );
}

export default function CitationWorkbench({ style }: { style: CitationWorkbenchStyle }) {
    const toolSlug = STYLE_TO_SLUG[style];
    const presets = useMemo(() => getPresetsForStyle(style), [style]);
    const defaultSource = useMemo(() => {
        const found = CITATION_PRESETS.find((p) => p.id === getDefaultPresetId(style)) ?? CITATION_PRESETS[0];
        return cloneSource(found.source);
    }, [style]);

    const [source, setSource] = useState<CitationSource>(defaultSource);
    const [editorsText, setEditorsText] = useState<string>(() =>
        formatEditorsDisplay(defaultSource.editors)
    );
    const [library, setLibrary] = useState<CitationSource[]>([]);
    const [quickInput, setQuickInput] = useState('');
    const [quickFeedback, setQuickFeedback] = useState<{ valid: boolean; message: string } | null>(null);
    const [bulkAuthorsOpen, setBulkAuthorsOpen] = useState(false);
    const [bulkAuthorsText, setBulkAuthorsText] = useState('');

    // Style-specific options
    const [chicagoMode, setChicagoMode] = useState<'notes-bibliography' | 'author-date'>('notes-bibliography');
    const [bibtexEntryOverride, setBibtexEntryOverride] = useState<'auto' | BibtexEntryType>('auto');
    const [preserveAcronyms, setPreserveAcronyms] = useState(true);
    const [ieeeIndexStr, setIeeeIndexStr] = useState<string>('1');
    const parsedIeeeIndex = Number(ieeeIndexStr);
    const ieeeIndex =
        ieeeIndexStr.trim() !== '' && Number.isFinite(parsedIeeeIndex)
            ? Math.max(1, Math.min(999, Math.floor(parsedIeeeIndex)))
            : 1;

    const updateField = <K extends keyof CitationSource>(key: K, value: CitationSource[K]) => {
        setSource((prev) => ({ ...prev, [key]: value }));
    };

    const handleSourceTypeChange = (nextType: CitationSourceType) => {
        setSource((prev) => normalizeSourceForType(prev, nextType));
        if (nextType !== 'book' && nextType !== 'chapter') {
            setEditorsText('');
        }
    };

    const handleLoadPreset = (presetSource: CitationSource) => {
        const cloned = cloneSource(presetSource);
        setSource(cloned);
        setEditorsText(formatEditorsDisplay(cloned.editors));
        setQuickFeedback(null);
        emitToolSuccess({ slug: toolSlug, action: 'calculate', label: 'Load preset' });
    };

    const handleEditLibraryItem = (item: CitationSource) => {
        const cloned = cloneSource(item);
        setSource(cloned);
        setEditorsText(formatEditorsDisplay(cloned.editors));
    };

    const handleResetBlank = () => {
        setSource({
            sourceType: 'journal',
            authors: [{ firstName: '', lastName: '' }],
            title: '',
            containerTitle: '',
            year: '',
        });
        setEditorsText('');
        setQuickInput('');
        setQuickFeedback(null);
    };

    const handleQuickParse = () => {
        const res = parseQuickIdentifier(quickInput);
        setQuickFeedback({ valid: res.valid, message: res.message });
        if (res.valid) {
            const patchType = res.patch.sourceType;
            if (patchType && patchType !== 'book' && patchType !== 'chapter') {
                setEditorsText('');
            }
            setSource((prev) => {
                const nextType = res.patch.sourceType ?? prev.sourceType;
                const normalized =
                    nextType !== prev.sourceType ? normalizeSourceForType(prev, nextType) : prev;
                const hasNewContainer = res.patch.containerTitle !== undefined;
                const typeChanged = nextType !== prev.sourceType;
                return {
                    ...normalized,
                    ...res.patch,
                    sourceType: nextType,
                    chapterTitle:
                        nextType === 'chapter'
                            ? res.patch.chapterTitle ?? normalized.chapterTitle
                            : undefined,
                    conferenceName:
                        nextType === 'conference'
                            ? hasNewContainer
                                ? res.patch.containerTitle
                                : res.patch.conferenceName ?? normalized.conferenceName
                            : undefined,
                    conferenceLocation:
                        nextType === 'conference' && !hasNewContainer && !typeChanged
                            ? normalized.conferenceLocation
                            : undefined,
                    city:
                        nextType === 'conference' && hasNewContainer
                            ? res.patch.city
                            : normalized.city,
                };
            });
            emitToolSuccess({ slug: toolSlug, action: 'calculate', label: 'Parse & Fill' });
        }
    };

    const handleUpdateAuthor = (idx: number, field: keyof CitationAuthor, val: string) => {
        setSource((prev) => {
            const next = [...prev.authors];
            next[idx] = { ...next[idx], [field]: val };
            return { ...prev, authors: next };
        });
    };

    const handleAddAuthor = () => {
        setSource((prev) => ({
            ...prev,
            isCorporateAuthor: false,
            authors: [...prev.authors, { firstName: '', lastName: '' }],
        }));
    };

    const handleRemoveAuthor = (idx: number) => {
        setSource((prev) => {
            const next = prev.authors.filter((_, i) => i !== idx);
            return {
                ...prev,
                authors: next.length > 0 ? next : [{ firstName: '', lastName: '' }],
            };
        });
    };

    const handleApplyBulkAuthors = () => {
        const parsed = parseAuthorList(bulkAuthorsText);
        if (parsed.length > 0) {
            setSource((prev) => ({
                ...prev,
                isCorporateAuthor: false,
                authors: parsed,
            }));
            setBulkAuthorsOpen(false);
            setBulkAuthorsText('');
        }
    };

    const handleEditorsChange = (raw: string) => {
        setEditorsText(raw);
        const parsed = parseAuthorList(raw);
        setSource((prev) => ({ ...prev, editors: parsed }));
    };

    // Computed outputs per style
    const chicagoOut = useMemo(() => formatChicago(source, chicagoMode), [source, chicagoMode]);
    const asaOut = useMemo(() => formatAsa(source), [source]);
    const bibtexOut = useMemo(
        () =>
            formatBibtex(source, {
                entryTypeOverride: bibtexEntryOverride === 'auto' ? undefined : bibtexEntryOverride,
                preserveAcronyms,
            }),
        [source, bibtexEntryOverride, preserveAcronyms]
    );
    const ieeeOut = useMemo(() => formatIeee(source, Math.max(1, ieeeIndex)), [source, ieeeIndex]);

    // Multi-source library outputs
    const libraryBibtex = useMemo(() => {
        const items = library.length > 0 ? library : [source];
        return buildBibtexLibrary(items, {
            entryTypeOverride: library.length === 0 && bibtexEntryOverride !== 'auto' ? bibtexEntryOverride : undefined,
            preserveAcronyms,
        });
    }, [library, source, bibtexEntryOverride, preserveAcronyms]);

    const libraryChicago = useMemo(
        () => library.map((item) => formatChicago(item, chicagoMode)),
        [library, chicagoMode]
    );

    const libraryAsa = useMemo(() => library.map((item) => formatAsa(item)), [library]);

    const libraryIeee = useMemo(() => formatIeeeBibliography(library), [library]);

    const handleAddToLibrary = () => {
        setLibrary((prev) => [...prev, { ...cloneSource(source), id: `lib-${Date.now()}-${prev.length}` }]);
        emitToolSuccess({ slug: toolSlug, action: 'calculate', label: 'Add to library' });
    };

    const handleDownloadBib = () => {
        const content = libraryBibtex.bibtex;
        const blob = new Blob([content], { type: 'application/x-bibtex;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = libraryBibtex.filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        emitToolSuccess({ slug: toolSlug, action: 'export', label: libraryBibtex.filename });
    };

    const libraryCopyAllText = useMemo(() => {
        if (library.length === 0) return '';
        if (style === 'chicago') {
            return libraryChicago.map((r) => r.bibliography.plain).join('\n\n');
        }
        if (style === 'asa') {
            return libraryAsa.map((r) => r.reference.plain).join('\n\n');
        }
        if (style === 'ieee') {
            return libraryIeee.map((r) => r.reference.plain).join('\n\n');
        }
        return libraryBibtex.bibtex;
    }, [library.length, style, libraryChicago, libraryAsa, libraryIeee, libraryBibtex]);

    const containerLabel =
        source.sourceType === 'journal'
            ? 'Journal Name'
            : source.sourceType === 'chapter'
              ? 'Edited Book Title'
              : source.sourceType === 'conference'
                ? 'Conference / Proceedings Name'
                : source.sourceType === 'website'
                  ? 'Website / Organization Name'
                  : 'Container / Series (Optional)';

    return (
        <div className="space-y-5">
            {/* 1. Sample Preset Bar + Quick Offline Identifier Parser */}
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-ink-muted inline-flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                            <span>Try a sample:</span>
                        </span>
                        {presets.map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => handleLoadPreset(p.source)}
                                className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={handleResetBlank}
                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                    >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Clear form</span>
                    </button>
                </div>

                {/* Deterministic Offline Identifier Bar */}
                <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/50 p-3">
                    <label htmlFor={`quick-id-${style}`} className="block text-xs font-semibold text-ink-secondary mb-1.5">
                        Offline DOI, ISBN, arXiv ID, or URL parser (runs locally in browser)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1 min-w-0">
                            <Link2
                                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
                                aria-hidden="true"
                            />
                            <input
                                id={`quick-id-${style}`}
                                type="text"
                                value={quickInput}
                                onChange={(e) => setQuickInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleQuickParse();
                                    }
                                }}
                                placeholder="Paste 10.1086/225469, 978-0-19-513373-8, arXiv:1706.03762, or https://..."
                                className={`${INPUT_CLASS} pl-9 font-mono text-xs sm:text-sm`}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleQuickParse}
                            className="rounded-xl bg-surface-dark text-white hover:bg-ink-secondary px-4 py-2 text-xs sm:text-sm font-semibold transition-colors shrink-0"
                        >
                            Parse &amp; Fill
                        </button>
                    </div>
                    {quickFeedback && (
                        <p
                            role="status"
                            className={`mt-2 text-xs font-medium ${
                                quickFeedback.valid ? 'text-emeraldBrand' : 'text-red-600'
                            }`}
                        >
                            {quickFeedback.message}
                        </p>
                    )}
                </div>
            </div>

            {/* 2. Live Output Panel (Above-the-fold reactive preview) */}
            <div className="rounded-2xl border border-cobalt/20 bg-cobalt-soft/35 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <BookOpen className="w-4 h-4 text-cobalt shrink-0" aria-hidden="true" />
                        <h2 className="font-display text-sm sm:text-base font-bold text-ink">
                            {style === 'chicago' && 'Chicago 17th Edition Citation'}
                            {style === 'asa' && 'ASA (6th / 7th Ed.) Reference & In-Text'}
                            {style === 'bibtex' && 'BibTeX Entry (.bib)'}
                            {style === 'ieee' && 'IEEE Bracketed Reference'}
                        </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {style === 'chicago' && (
                            <div
                                role="group"
                                aria-label="Chicago citation mode"
                                className="inline-flex rounded-full border border-ink/[0.12] bg-paper p-0.5"
                            >
                                <button
                                    type="button"
                                    aria-pressed={chicagoMode === 'notes-bibliography'}
                                    onClick={() => setChicagoMode('notes-bibliography')}
                                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                                        chicagoMode === 'notes-bibliography'
                                            ? 'bg-surface-dark text-white'
                                            : 'text-ink-secondary hover:text-ink'
                                    }`}
                                >
                                    Notes-Bib
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={chicagoMode === 'author-date'}
                                    onClick={() => setChicagoMode('author-date')}
                                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                                        chicagoMode === 'author-date'
                                            ? 'bg-surface-dark text-white'
                                            : 'text-ink-secondary hover:text-ink'
                                    }`}
                                >
                                    Author-Date
                                </button>
                            </div>
                        )}

                        {style === 'bibtex' && (
                            <>
                                <CopyButton slug={toolSlug} text={bibtexOut.bibtex} label="Copy .bib" />
                                <button
                                    type="button"
                                    onClick={handleDownloadBib}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-surface-dark text-white hover:bg-ink-secondary px-3.5 py-1.5 text-xs font-semibold transition-colors"
                                >
                                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Download .bib</span>
                                </button>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={handleAddToLibrary}
                            className="inline-flex items-center gap-1.5 rounded-full border border-cobalt/30 bg-paper hover:bg-cobalt hover:text-white px-3 py-1.5 text-xs font-semibold text-cobalt transition-colors"
                        >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{style === 'bibtex' ? 'Add to .bib Library' : 'Add to Reference List'}</span>
                        </button>
                    </div>
                </div>

                {/* Style-specific formatted preview cards */}
                {style === 'chicago' && (
                    <div className="space-y-3">
                        {chicagoMode === 'notes-bibliography' ? (
                            <>
                                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                            Bibliography Entry
                                        </span>
                                        <CopyButton slug={toolSlug} text={chicagoOut.bibliography.plain} />
                                    </div>
                                    <p className="text-sm text-ink leading-relaxed break-words pl-4 -indent-4">
                                        <SegmentedText formatted={chicagoOut.bibliography} />
                                    </p>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                                Full Footnote
                                            </span>
                                            <CopyButton slug={toolSlug} text={chicagoOut.fullNote.plain} />
                                        </div>
                                        <p className="text-sm text-ink leading-relaxed break-words">
                                            <SegmentedText formatted={chicagoOut.fullNote} />
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                                Shortened Footnote
                                            </span>
                                            <CopyButton slug={toolSlug} text={chicagoOut.shortNote.plain} />
                                        </div>
                                        <p className="text-sm text-ink leading-relaxed break-words">
                                            <SegmentedText formatted={chicagoOut.shortNote} />
                                        </p>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="grid sm:grid-cols-3 gap-3">
                                <div className="sm:col-span-2 rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                            Reference List Entry (Author-Date)
                                        </span>
                                        <CopyButton slug={toolSlug} text={chicagoOut.bibliography.plain} />
                                    </div>
                                    <p className="text-sm text-ink leading-relaxed break-words pl-4 -indent-4">
                                        <SegmentedText formatted={chicagoOut.bibliography} />
                                    </p>
                                </div>
                                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                            In-Text Citation
                                        </span>
                                        <CopyButton slug={toolSlug} text={chicagoOut.inText.plain} />
                                    </div>
                                    <p className="text-sm font-medium text-ink leading-relaxed break-words">
                                        <SegmentedText formatted={chicagoOut.inText} />
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {style === 'asa' && (
                    <div className="space-y-3">
                        <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                    ASA Reference Entry
                                </span>
                                <CopyButton slug={toolSlug} text={asaOut.reference.plain} />
                            </div>
                            <p className="text-sm text-ink leading-relaxed break-words pl-4 -indent-4">
                                <SegmentedText formatted={asaOut.reference} />
                            </p>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                            <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                        In-Text (First Mention)
                                    </span>
                                    <CopyButton slug={toolSlug} text={asaOut.inTextFirst.plain} />
                                </div>
                                <p className="text-sm font-medium text-ink leading-relaxed break-words">
                                    <SegmentedText formatted={asaOut.inTextFirst} />
                                </p>
                            </div>
                            <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                                        In-Text (Subsequent)
                                    </span>
                                    <CopyButton slug={toolSlug} text={asaOut.inTextSubsequent.plain} />
                                </div>
                                <p className="text-sm font-medium text-ink leading-relaxed break-words">
                                    <SegmentedText formatted={asaOut.inTextSubsequent} />
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {style === 'bibtex' && (
                    <div className="space-y-2.5">
                        <div className="rounded-xl border border-ink/[0.12] bg-surface-dark text-white p-4 overflow-x-auto">
                            <pre className="font-mono text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words">
                                {bibtexOut.bibtex}
                            </pre>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                            <span>
                                Cite in LaTeX:{' '}
                                <code className="font-mono bg-paper border border-ink/[0.10] rounded px-1.5 py-0.5 text-ink">
                                    {`\\cite{${bibtexOut.citeKey}}`}
                                </code>
                            </span>
                            {bibtexOut.warnings.length > 0 && (
                                <span className="text-amber-700 font-medium">{bibtexOut.warnings[0]}</span>
                            )}
                        </div>
                    </div>
                )}

                {style === 'ieee' && (
                    <div className="space-y-3">
                        <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted tabular-nums">
                                    IEEE Reference [{ieeeOut.index}]
                                </span>
                                <CopyButton slug={toolSlug} text={ieeeOut.reference.plain} />
                            </div>
                            <p className="text-sm text-ink leading-relaxed break-words tabular-nums">
                                <SegmentedText formatted={ieeeOut.reference} />
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/[0.08] bg-paper/80 px-3.5 py-2.5 text-xs text-ink-secondary">
                            <span>
                                In-text marker:{' '}
                                <code className="font-mono font-semibold text-ink bg-surface-subtle px-1.5 py-0.5 rounded">
                                    {ieeeOut.inTextSingle}
                                </code>{' '}
                                {source.pinpointPage ? (
                                    <>
                                        or with page:{' '}
                                        <code className="font-mono font-semibold text-ink bg-surface-subtle px-1.5 py-0.5 rounded">
                                            {formatIeeeInText([ieeeOut.index], source.pinpointPage)}
                                        </code>
                                    </>
                                ) : (
                                    <>
                                        (multiple: <code className="font-mono text-ink">{ieeeOut.inTextRangeHint}</code>)
                                    </>
                                )}
                            </span>
                            <label className="inline-flex items-center gap-2 font-medium">
                                <span>Ref #</span>
                                <input
                                    type="number"
                                    min={1}
                                    max={999}
                                    value={ieeeIndexStr}
                                    onChange={(e) => setIeeeIndexStr(e.target.value)}
                                    onBlur={() => {
                                        const parsed = Number(ieeeIndexStr);
                                        if (ieeeIndexStr.trim() === '' || !Number.isFinite(parsed) || parsed < 1) {
                                            setIeeeIndexStr('1');
                                        } else if (parsed > 999) {
                                            setIeeeIndexStr('999');
                                        } else {
                                            setIeeeIndexStr(String(Math.floor(parsed)));
                                        }
                                    }}
                                    className="w-16 rounded-lg border border-ink/[0.12] bg-paper px-2 py-1 text-xs font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                                />
                            </label>
                        </div>
                    </div>
                )}
            </div>

            {/* 3. Source Type & Metadata Editor */}
            <div className="rounded-2xl border border-ink/[0.09] bg-surface-subtle/35 p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                        <label htmlFor={`source-type-${style}`} className={LABEL_CLASS}>
                            Source Type
                        </label>
                        <select
                            id={`source-type-${style}`}
                            value={source.sourceType}
                            onChange={(e) => handleSourceTypeChange(e.target.value as CitationSourceType)}
                            className={SELECT_CLASS}
                        >
                            {SOURCE_TYPES.map((st) => (
                                <option key={st.id} value={st.id}>
                                    {st.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {style === 'bibtex' && (
                        <>
                            <div>
                                <label htmlFor="bibtex-entry-type" className={LABEL_CLASS}>
                                    BibTeX @type Override
                                </label>
                                <select
                                    id="bibtex-entry-type"
                                    value={bibtexEntryOverride}
                                    onChange={(e) =>
                                        setBibtexEntryOverride(e.target.value as 'auto' | BibtexEntryType)
                                    }
                                    className={SELECT_CLASS}
                                >
                                    {BIBTEX_TYPES.map((bt) => (
                                        <option key={bt.id} value={bt.id}>
                                            {bt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="bibtex-cite-key" className={LABEL_CLASS}>
                                    Custom Cite Key (optional)
                                </label>
                                <input
                                    id="bibtex-cite-key"
                                    type="text"
                                    value={source.citeKeyOverride ?? ''}
                                    onChange={(e) => updateField('citeKeyOverride', e.target.value)}
                                    placeholder={bibtexOut.citeKey}
                                    className={`${INPUT_CLASS} font-mono`}
                                />
                            </div>
                        </>
                    )}

                    {(style === 'chicago' || style === 'asa' || style === 'ieee') && (
                        <div>
                            <label htmlFor={`pinpoint-${style}`} className={LABEL_CLASS}>
                                Pinpoint Page (for notes / in-text)
                            </label>
                            <input
                                id={`pinpoint-${style}`}
                                type="text"
                                value={source.pinpointPage ?? ''}
                                onChange={(e) => updateField('pinpointPage', e.target.value)}
                                placeholder="e.g. 45 or 45-47"
                                className={INPUT_CLASS}
                            />
                        </div>
                    )}
                </div>

                {style === 'bibtex' && (
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer">
                        <input
                            type="checkbox"
                            checked={preserveAcronyms}
                            onChange={(e) => setPreserveAcronyms(e.target.checked)}
                            className="rounded border-ink/25 text-cobalt focus:ring-cobalt/30"
                        />
                        <span>Preserve uppercase acronyms in titles with braces (for example, {`{IEEE}`}, {`{DNA}`})</span>
                    </label>
                )}

                {/* Authors Block */}
                <div className="space-y-2.5 pt-2 border-t border-ink/[0.08]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink-secondary inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                            <span>Authors</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(source.isCorporateAuthor)}
                                    onChange={(e) => updateField('isCorporateAuthor', e.target.checked)}
                                    className="rounded border-ink/25 text-cobalt focus:ring-cobalt/30"
                                />
                                <span>Organization / corporate author</span>
                            </label>
                            {!source.isCorporateAuthor && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setBulkAuthorsOpen((v) => !v)}
                                        className="rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors"
                                    >
                                        Paste author list
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleAddAuthor}
                                        className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors"
                                    >
                                        <Plus className="w-3 h-3" aria-hidden="true" />
                                        <span>Add author</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {source.isCorporateAuthor ? (
                        <input
                            type="text"
                            aria-label="Corporate or organization author name"
                            value={source.corporateAuthor ?? ''}
                            onChange={(e) => updateField('corporateAuthor', e.target.value)}
                            placeholder="e.g. World Health Organization"
                            className={INPUT_CLASS}
                        />
                    ) : (
                        <div className="space-y-2">
                            {bulkAuthorsOpen && (
                                <div className="rounded-xl border border-ink/[0.10] bg-paper p-3 space-y-2">
                                    <p className="text-xs text-ink-muted">
                                        Paste authors separated by semicolons or new lines (for example:{' '}
                                        <code className="font-mono">Vaswani, Ashish; Shazeer, Noam</code>):
                                    </p>
                                    <textarea
                                        rows={2}
                                        value={bulkAuthorsText}
                                        onChange={(e) => setBulkAuthorsText(e.target.value)}
                                        placeholder="Doe, Jane A.; Smith, John"
                                        className={INPUT_CLASS}
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setBulkAuthorsOpen(false)}
                                            className="rounded-full px-3 py-1 text-xs font-medium text-ink-muted hover:text-ink"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleApplyBulkAuthors}
                                            className="rounded-full bg-surface-dark text-white px-3 py-1 text-xs font-semibold hover:bg-ink-secondary"
                                        >
                                            Apply authors
                                        </button>
                                    </div>
                                </div>
                            )}

                            {source.authors.map((author, idx) => (
                                <div key={idx} className="grid grid-cols-2 sm:grid-cols-[1fr_0.8fr_1fr_0.55fr_auto] gap-2">
                                    <input
                                        type="text"
                                        aria-label={`Author ${idx + 1} first name`}
                                        value={author.firstName}
                                        onChange={(e) => handleUpdateAuthor(idx, 'firstName', e.target.value)}
                                        placeholder="First"
                                        className={INPUT_CLASS}
                                    />
                                    <input
                                        type="text"
                                        aria-label={`Author ${idx + 1} middle name or initial`}
                                        value={author.middleName ?? ''}
                                        onChange={(e) => handleUpdateAuthor(idx, 'middleName', e.target.value)}
                                        placeholder="Middle"
                                        className={INPUT_CLASS}
                                    />
                                    <input
                                        type="text"
                                        aria-label={`Author ${idx + 1} last name`}
                                        value={author.lastName}
                                        onChange={(e) => handleUpdateAuthor(idx, 'lastName', e.target.value)}
                                        placeholder="Last"
                                        className={INPUT_CLASS}
                                    />
                                    <input
                                        type="text"
                                        aria-label={`Author ${idx + 1} suffix`}
                                        value={author.suffix ?? ''}
                                        onChange={(e) => handleUpdateAuthor(idx, 'suffix', e.target.value)}
                                        placeholder="Jr."
                                        className={INPUT_CLASS}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveAuthor(idx)}
                                        aria-label={`Remove author ${idx + 1}`}
                                        className="rounded-xl border border-ink/[0.12] bg-paper hover:bg-red-50 hover:border-red-200 hover:text-red-600 px-2.5 py-2 text-ink-muted transition-colors justify-self-start sm:justify-self-auto"
                                    >
                                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Core Titles & Publication Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-ink/[0.08]">
                    <div className="sm:col-span-2">
                        <label htmlFor={`title-${style}`} className={LABEL_CLASS}>
                            {source.sourceType === 'book'
                                ? 'Book Title'
                                : source.sourceType === 'chapter'
                                  ? 'Chapter Title'
                                  : 'Article / Paper / Page Title'}
                        </label>
                        <input
                            id={`title-${style}`}
                            type="text"
                            value={source.sourceType === 'chapter' ? source.chapterTitle || source.title : source.title}
                            onChange={(e) => {
                                const val = e.target.value;
                                setSource((prev) => ({
                                    ...prev,
                                    title: val,
                                    chapterTitle: prev.sourceType === 'chapter' ? val : undefined,
                                }));
                            }}
                            placeholder="Enter title"
                            className={INPUT_CLASS}
                        />
                    </div>

                    {source.sourceType !== 'book' && (
                        <div>
                            <label htmlFor={`container-${style}`} className={LABEL_CLASS}>
                                {containerLabel}
                            </label>
                            <input
                                id={`container-${style}`}
                                type="text"
                                value={
                                    source.sourceType === 'conference'
                                        ? source.conferenceName || source.containerTitle || ''
                                        : source.containerTitle ?? ''
                                }
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSource((prev) => ({
                                        ...prev,
                                        containerTitle: val,
                                        conferenceName: prev.sourceType === 'conference' ? val : undefined,
                                    }));
                                }}
                                placeholder={containerLabel}
                                className={INPUT_CLASS}
                            />
                        </div>
                    )}

                    {(source.sourceType === 'chapter' || source.sourceType === 'book') && (
                        <div>
                            <label htmlFor={`editors-${style}`} className={LABEL_CLASS}>
                                Editor(s) (semicolon-separated, optional)
                            </label>
                            <input
                                id={`editors-${style}`}
                                type="text"
                                value={editorsText}
                                onChange={(e) => handleEditorsChange(e.target.value)}
                                placeholder="e.g. John G. Richardson"
                                className={INPUT_CLASS}
                            />
                        </div>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label htmlFor={`year-${style}`} className={LABEL_CLASS}>
                                Year
                            </label>
                            <input
                                id={`year-${style}`}
                                type="text"
                                value={source.year ?? ''}
                                onChange={(e) => updateField('year', e.target.value)}
                                placeholder="2024"
                                className={`${INPUT_CLASS} tabular-nums`}
                            />
                        </div>
                        <div>
                            <label htmlFor={`month-${style}`} className={LABEL_CLASS}>
                                Month
                            </label>
                            <input
                                id={`month-${style}`}
                                type="text"
                                value={source.month ?? ''}
                                onChange={(e) => updateField('month', e.target.value)}
                                placeholder="May"
                                className={INPUT_CLASS}
                            />
                        </div>
                        <div>
                            <label htmlFor={`day-${style}`} className={LABEL_CLASS}>
                                Day
                            </label>
                            <input
                                id={`day-${style}`}
                                type="text"
                                value={source.day ?? ''}
                                onChange={(e) => updateField('day', e.target.value)}
                                placeholder="15"
                                className={`${INPUT_CLASS} tabular-nums`}
                            />
                        </div>
                    </div>

                    {(source.sourceType === 'journal' || source.sourceType === 'chapter' || source.sourceType === 'conference') && (
                        <div className="grid grid-cols-3 gap-2">
                            {source.sourceType === 'journal' && (
                                <>
                                    <div>
                                        <label htmlFor={`volume-${style}`} className={LABEL_CLASS}>
                                            Volume
                                        </label>
                                        <input
                                            id={`volume-${style}`}
                                            type="text"
                                            value={source.volume ?? ''}
                                            onChange={(e) => updateField('volume', e.target.value)}
                                            placeholder="78"
                                            className={`${INPUT_CLASS} tabular-nums`}
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor={`issue-${style}`} className={LABEL_CLASS}>
                                            Issue
                                        </label>
                                        <input
                                            id={`issue-${style}`}
                                            type="text"
                                            value={source.issue ?? ''}
                                            onChange={(e) => updateField('issue', e.target.value)}
                                            placeholder="6"
                                            className={`${INPUT_CLASS} tabular-nums`}
                                        />
                                    </div>
                                </>
                            )}
                            <div className={source.sourceType === 'journal' ? '' : 'col-span-3'}>
                                <label htmlFor={`pages-${style}`} className={LABEL_CLASS}>
                                    Pages
                                </label>
                                <input
                                    id={`pages-${style}`}
                                    type="text"
                                    value={source.pages ?? ''}
                                    onChange={(e) => updateField('pages', e.target.value)}
                                    placeholder="1360-1380"
                                    className={`${INPUT_CLASS} tabular-nums`}
                                />
                            </div>
                        </div>
                    )}

                    {(source.sourceType === 'book' || source.sourceType === 'chapter' || source.sourceType === 'conference') && (
                        <>
                            <div>
                                <label htmlFor={`publisher-${style}`} className={LABEL_CLASS}>
                                    Publisher
                                </label>
                                <input
                                    id={`publisher-${style}`}
                                    type="text"
                                    value={source.publisher ?? ''}
                                    onChange={(e) => updateField('publisher', e.target.value)}
                                    placeholder="Oxford University Press"
                                    className={INPUT_CLASS}
                                />
                            </div>
                            <div>
                                <label htmlFor={`city-${style}`} className={LABEL_CLASS}>
                                    {source.sourceType === 'conference' ? 'Conference Location' : 'Publisher City'}
                                </label>
                                <input
                                    id={`city-${style}`}
                                    type="text"
                                    value={
                                        source.sourceType === 'conference'
                                            ? source.conferenceLocation || source.city || ''
                                            : source.city ?? ''
                                    }
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSource((prev) => ({
                                            ...prev,
                                            city: val,
                                            conferenceLocation:
                                                prev.sourceType === 'conference' ? val : undefined,
                                        }));
                                    }}
                                    placeholder="New York"
                                    className={INPUT_CLASS}
                                />
                            </div>
                        </>
                    )}

                    {(source.sourceType === 'book' || source.sourceType === 'chapter') && (
                        <>
                            <div>
                                <label htmlFor={`edition-${style}`} className={LABEL_CLASS}>
                                    Edition (optional)
                                </label>
                                <input
                                    id={`edition-${style}`}
                                    type="text"
                                    value={source.edition ?? ''}
                                    onChange={(e) => updateField('edition', e.target.value)}
                                    placeholder="2nd"
                                    className={INPUT_CLASS}
                                />
                            </div>
                            <div>
                                <label htmlFor={`isbn-${style}`} className={LABEL_CLASS}>
                                    ISBN (optional)
                                </label>
                                <input
                                    id={`isbn-${style}`}
                                    type="text"
                                    value={source.isbn ?? ''}
                                    onChange={(e) => updateField('isbn', e.target.value)}
                                    placeholder="978-0-19-513373-8"
                                    className={`${INPUT_CLASS} font-mono`}
                                />
                            </div>
                        </>
                    )}

                    <div>
                        <label htmlFor={`doi-${style}`} className={LABEL_CLASS}>
                            DOI (optional)
                        </label>
                        <input
                            id={`doi-${style}`}
                            type="text"
                            value={source.doi ?? ''}
                            onChange={(e) => updateField('doi', e.target.value)}
                            placeholder="10.1086/225469"
                            className={`${INPUT_CLASS} font-mono`}
                        />
                    </div>

                    <div>
                        <label htmlFor={`url-${style}`} className={LABEL_CLASS}>
                            URL (optional)
                        </label>
                        <input
                            id={`url-${style}`}
                            type="url"
                            value={source.url ?? ''}
                            onChange={(e) => updateField('url', e.target.value)}
                            placeholder="https://..."
                            className={`${INPUT_CLASS} font-mono`}
                        />
                    </div>

                    {source.sourceType === 'website' && (
                        <div>
                            <label htmlFor={`access-${style}`} className={LABEL_CLASS}>
                                Access Date (YYYY-MM-DD)
                            </label>
                            <input
                                id={`access-${style}`}
                                type="text"
                                value={source.accessDate ?? ''}
                                onChange={(e) => updateField('accessDate', e.target.value)}
                                placeholder="2026-11-28"
                                className={`${INPUT_CLASS} font-mono tabular-nums`}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* 4. Multi-Source Bibliography / .bib Library Queue */}
            {library.length > 0 && (
                <div className="rounded-2xl border border-ink/[0.10] bg-paper p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-ink/[0.08]">
                        <div>
                            <h3 className="font-display text-sm sm:text-base font-bold text-ink tabular-nums">
                                {style === 'bibtex'
                                    ? `.bib Library (${library.length} ${library.length === 1 ? 'entry' : 'entries'})`
                                    : `Saved Reference List (${library.length} ${library.length === 1 ? 'source' : 'sources'})`}
                            </h3>
                            <p className="text-xs text-ink-muted">
                                {style === 'ieee'
                                    ? 'Reorder entries in order of first appearance to renumber [1], [2], ... automatically.'
                                    : style === 'bibtex'
                                      ? 'Duplicate citation keys automatically receive a, b, c suffixes on export.'
                                      : 'Add multiple sources to copy a formatted bibliography together.'}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <CopyButton slug={toolSlug} text={libraryCopyAllText} label="Copy All" />
                            {style === 'bibtex' && (
                                <button
                                    type="button"
                                    onClick={handleDownloadBib}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-surface-dark text-white hover:bg-ink-secondary px-3.5 py-1.5 text-xs font-semibold transition-colors"
                                >
                                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Download .bib</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setLibrary([])}
                                className="rounded-full border border-ink/[0.12] px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-red-600 hover:border-red-200 transition-colors"
                            >
                                Clear list
                            </button>
                        </div>
                    </div>

                    <ul className="space-y-2">
                        {library.map((item, idx) => (
                            <li
                                key={item.id ?? idx}
                                className="rounded-xl border border-ink/[0.08] bg-surface-subtle/40 p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                            >
                                <div className="min-w-0 flex-1 text-sm text-ink break-words">
                                    {style === 'chicago' && (
                                        <SegmentedText formatted={libraryChicago[idx].bibliography} />
                                    )}
                                    {style === 'asa' && <SegmentedText formatted={libraryAsa[idx].reference} />}
                                    {style === 'ieee' && (
                                        <span className="tabular-nums">
                                            <SegmentedText formatted={libraryIeee[idx].reference} />
                                        </span>
                                    )}
                                    {style === 'bibtex' && (
                                        <pre className="font-mono text-xs whitespace-pre-wrap break-words text-ink">
                                            {libraryBibtex.entries[idx]?.bibtex}
                                        </pre>
                                    )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setLibrary((prev) => reorderSource(prev, idx, idx - 1))}
                                        disabled={idx === 0}
                                        aria-label={`Move entry ${idx + 1} up`}
                                        className="rounded-lg border border-ink/[0.10] bg-paper p-1.5 text-ink-muted hover:text-ink disabled:opacity-35"
                                    >
                                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setLibrary((prev) => reorderSource(prev, idx, idx + 1))}
                                        disabled={idx === library.length - 1}
                                        aria-label={`Move entry ${idx + 1} down`}
                                        className="rounded-lg border border-ink/[0.10] bg-paper p-1.5 text-ink-muted hover:text-ink disabled:opacity-35"
                                    >
                                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleEditLibraryItem(item)}
                                        className="rounded-lg border border-ink/[0.10] bg-paper px-2.5 py-1 text-xs font-medium text-ink-secondary hover:text-cobalt"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setLibrary((prev) => prev.filter((_, i) => i !== idx))}
                                        aria-label={`Remove entry ${idx + 1}`}
                                        className="rounded-lg border border-ink/[0.10] bg-paper p-1.5 text-ink-muted hover:text-red-600"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
