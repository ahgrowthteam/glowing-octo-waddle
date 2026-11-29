// Pure-TypeScript Quizlet export parser, Anki TSV/CSV exporters, and genuine .apkg (ZIP STORE + SQLite3) builder.
// Executes 100% client-side with zero external dependencies or API calls.

export type TermDelimiterMode = 'auto' | 'tab' | 'comma' | 'semicolon' | 'dash' | 'custom';
export type CardDelimiterMode = 'newline' | 'double-newline' | 'semicolon' | 'custom';

export interface QuizletParseOptions {
    termDelimiterMode: TermDelimiterMode;
    customTermDelimiter?: string;
    cardDelimiterMode: CardDelimiterMode;
    customCardDelimiter?: string;
    trimFields?: boolean;
    skipEmptyLines?: boolean;
    convertNewlinesToBr?: boolean;
    convertClozeSyntax?: boolean;
    parseThirdColumnTags?: boolean;
    bulkTags?: string;
}

export interface ParsedFlashcard {
    index: number;
    front: string;
    back: string;
    rawFront: string;
    rawBack: string;
    tags: string[];
    isCloze: boolean;
    clozeOrdinals: number[];
    isDuplicate: boolean;
}

export interface ParseWarning {
    lineNumber: number;
    reason: 'missing-delimiter' | 'empty-front' | 'empty-back';
    rawSnippet: string;
}

export interface QuizletParseResult {
    cards: ParsedFlashcard[];
    warnings: ParseWarning[];
    detectedTermDelimiter: Exclude<TermDelimiterMode, 'auto'>;
    stats: {
        totalRecords: number;
        validCount: number;
        duplicateCount: number;
        clozeCount: number;
        warningCount: number;
        emptySkipped: number;
    };
}

export interface AnkiExportOptions {
    deckName: string;
    noteType?: 'auto' | 'Basic' | 'Cloze';
    includeHtml?: boolean;
    includeHeadersInCsv?: boolean;
    baseTimestampMs?: number;
}

export interface QuizletPresetSample {
    id: string;
    label: string;
    deckName: string;
    termDelimiterMode: TermDelimiterMode;
    cardDelimiterMode: CardDelimiterMode;
    convertClozeSyntax: boolean;
    bulkTags: string;
    rawText: string;
}

export function getQuizletPresetSamples(): QuizletPresetSample[] {
    return [
        {
            id: 'biology-tsv',
            label: 'Biology (Tab-delimited)',
            deckName: 'Biology 101 — Cellular Respiration',
            termDelimiterMode: 'auto',
            cardDelimiterMode: 'newline',
            convertClozeSyntax: false,
            bulkTags: 'bio101 exam1',
            rawText: [
                'Glycolysis\tBreaks down 1 glucose into 2 pyruvate molecules in the cytoplasm (net 2 ATP, 2 NADH).\tmetabolism',
                'Pyruvate Oxidation\tConverts pyruvate into acetyl-CoA in the mitochondrial matrix, releasing CO2 and generating NADH.\tmitochondria',
                'Citric Acid Cycle\tOxidizes acetyl-CoA through 8 steps, producing 2 ATP, 6 NADH, and 2 FADH2 per glucose.\tmetabolism',
                'Oxidative Phosphorylation\tUses the electron transport chain and chemiosmosis across the inner mitochondrial membrane to yield ~28–32 ATP.\tetc',
                'Substrate-Level Phosphorylation\tDirect transfer of a phosphate group from a phosphorylated intermediate to ADP.\tmechanisms',
            ].join('\n'),
        },
        {
            id: 'spanish-dash',
            label: 'Spanish Vocab (Dash)',
            deckName: 'Spanish 202 — Verb & Phrase Review',
            termDelimiterMode: 'auto',
            cardDelimiterMode: 'newline',
            convertClozeSyntax: false,
            bulkTags: 'spanish vocab',
            rawText: [
                'aprovechar - to take advantage of / make the most of',
                'desarrollar - to develop or carry out',
                'sin embargo - however / nevertheless',
                'a pesar de - in spite of / despite',
                'llevar a cabo - to carry out / accomplish',
                'tener en cuenta - to keep in mind / take into account',
            ].join('\n'),
        },
        {
            id: 'cloze-notes',
            label: 'Cloze Notes (Fill-in-blank)',
            deckName: 'Anatomy & CS — Cloze Review',
            termDelimiterMode: 'tab',
            cardDelimiterMode: 'newline',
            convertClozeSyntax: true,
            bulkTags: 'cloze active_recall',
            rawText: [
                'The [mitochondria] produces the majority of cellular [ATP] via oxidative phosphorylation.\tOrganelle energy review',
                'In TCP, the three-way handshake sends ___, SYN-ACK, and ACK packets.\tSYN',
                'A {{c1::hash table}} provides {{c2::O(1)::average case}} lookup time.\tData structures',
                'The [sinoatrial node] acts as the natural pacemaker of the human heart.\tCardiovascular physiology',
            ].join('\n'),
        },
    ];
}

// ── String & Tag Helpers ──────────────────────────────────────────────────────

export function unescapeCustomDelimiter(raw: string | undefined): string {
    if (!raw) return '';
    return raw.replace(/\\t/g, '\t').replace(/\\n/g, '\n').replace(/\\r/g, '\r');
}

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function stripHtmlTags(text: string): string {
    return text
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim();
}

function normalizeSingleTag(raw: string): string {
    return raw
        .trim()
        .replace(/[\x00-\x1f\x7f]/g, '')
        .replace(/\s+/g, '_');
}

function mergeTags(colTags: string | undefined, bulkTags: string | undefined): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    const addFrom = (src: string | undefined) => {
        if (!src) return;
        const parts = src.split(/[\s,;]+/);
        for (const part of parts) {
            const cleaned = normalizeSingleTag(part);
            if (cleaned && !seen.has(cleaned)) {
                seen.add(cleaned);
                out.push(cleaned);
            }
        }
    };
    addFrom(colTags);
    addFrom(bulkTags);
    return out;
}

function extractClozeOrdinals(text: string): number[] {
    const re = /\{\{c(\d+)::/g;
    const set = new Set<number>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
        const n = Number(m[1]);
        if (Number.isInteger(n) && n >= 1) {
            set.add(n);
        }
    }
    return Array.from(set).sort((a, b) => a - b);
}

function isInsideClozeSpan(text: string, index: number): boolean {
    let i = 0;
    let pairDepth = 0;
    while (i < index) {
        if (pairDepth === 0) {
            if (text[i] === '{' && text[i + 1] === '{') {
                const slice = text.slice(i, index);
                const m = /^\{\{c\d+::/.exec(slice);
                if (m) {
                    pairDepth = 1;
                    i += m[0].length;
                    continue;
                }
            }
            i += 1;
        } else {
            if (text[i] === '{' && text[i + 1] === '{') {
                pairDepth += 1;
                i += 2;
                continue;
            }
            if (text[i] === '}' && text[i + 1] === '}') {
                pairDepth -= 1;
                i += 2;
                continue;
            }
            i += 1;
        }
    }
    return pairDepth > 0;
}

function applyClozeHelper(front: string, back: string): string {
    const existing = extractClozeOrdinals(front);
    let nextOrdinal = existing.length > 0 ? existing[existing.length - 1] + 1 : 1;
    const conciseBack = back.trim();
    const blankFill =
        conciseBack.length > 0 && conciseBack.length <= 80 && !conciseBack.includes('\n')
            ? conciseBack
            : 'blank';

    // Convert ___ or [blank] first (skip if inside existing {{cN::...}})
    let updated = front.replace(/(?:_{3,}|\[blank\])/gi, (full, offset: number) => {
        if (isInsideClozeSpan(front, offset)) {
            return full;
        }
        const token = `{{c${nextOrdinal}::${blankFill}}}`;
        nextOrdinal += 1;
        return token;
    });

    // Convert [phrase] (skip if inside existing {{cN::...}} or empty)
    const beforeBracketPass = updated;
    updated = beforeBracketPass.replace(/\[([^\[\]\n]{1,120})\]/g, (full, inner: string, offset: number) => {
        if (isInsideClozeSpan(beforeBracketPass, offset)) {
            return full;
        }
        const trimmedInner = inner.trim();
        if (!trimmedInner) return full;
        const token = `{{c${nextOrdinal}::${trimmedInner}}}`;
        nextOrdinal += 1;
        return token;
    });

    return updated;
}

// ── RFC-4180-Aware Record & Field Parsing ─────────────────────────────────────

interface RawRecord {
    lineNumber: number;
    text: string;
}

function hasClosingQuote(src: string, openIdx: number): boolean {
    for (let i = openIdx + 1; i < src.length; i++) {
        if (src[i] === '"') {
            if (i + 1 < src.length && src[i + 1] === '"') {
                i += 1;
                continue;
            }
            return true;
        }
    }
    return false;
}

function isFieldBoundaryBeforeQuote(
    src: string,
    idx: number,
    termDelimiters: string[],
    cardDelimiters: string[]
): boolean {
    if (idx === 0) return true;
    const prev = src[idx - 1];
    if (prev === '\n') return true;

    const endsWithAny = (endIdx: number, delims: string[]): boolean => {
        for (const d of delims) {
            if (d.length > 0 && endIdx >= d.length && src.startsWith(d, endIdx - d.length)) {
                return true;
            }
        }
        return false;
    };

    if (endsWithAny(idx, termDelimiters) || endsWithAny(idx, cardDelimiters)) {
        return true;
    }

    // Allow optional horizontal spaces after a delimiter/newline before opening quote (e.g. `Term, "Line A\nLine B"`, `Term\t "Line A"`, or `Term -  "Line A"`)
    let p = idx;
    while (p > 0 && (src[p - 1] === ' ' || src[p - 1] === '\t')) {
        p -= 1;
        if (p === 0 || src[p - 1] === '\n' || src[p - 1] === '\r') return true;
        if (endsWithAny(p, termDelimiters) || endsWithAny(p, cardDelimiters)) {
            return true;
        }
    }

    return false;
}

function splitRecords(
    normalizedInput: string,
    cardMode: CardDelimiterMode,
    customCardDelim: string,
    termDelimiters: string[]
): RawRecord[] {
    const records: RawRecord[] = [];
    const custom = cardMode === 'custom' ? unescapeCustomDelimiter(customCardDelim) || '\n' : '';
    const cardDelimiters: string[] = ['\n'];
    if (cardMode === 'semicolon') cardDelimiters.push(';');
    if (cardMode === 'custom' && custom) cardDelimiters.push(custom);

    let inQuotes = false;
    let recStart = 0;
    let recStartLine = 1;
    let currentLine = 1;

    const pushRecord = (endIdx: number) => {
        records.push({
            lineNumber: recStartLine,
            text: normalizedInput.slice(recStart, endIdx),
        });
    };

    for (let i = 0; i < normalizedInput.length; i++) {
        const ch = normalizedInput[i];
        if (ch === '\n') {
            currentLine += 1;
        }

        if (ch === '"') {
            if (inQuotes) {
                if (i + 1 < normalizedInput.length && normalizedInput[i + 1] === '"') {
                    i += 1;
                    continue;
                }
                inQuotes = false;
            } else if (
                isFieldBoundaryBeforeQuote(normalizedInput, i, termDelimiters, cardDelimiters) &&
                hasClosingQuote(normalizedInput, i)
            ) {
                inQuotes = true;
            }
            continue;
        }

        if (inQuotes) continue;

        if (cardMode === 'newline') {
            if (ch === '\n') {
                pushRecord(i);
                recStart = i + 1;
                recStartLine = currentLine;
            }
        } else if (cardMode === 'double-newline') {
            if (ch === '\n') {
                // Match \n followed by one or more blank lines ([ \t]*\n)+
                let j = i + 1;
                let blankCount = 0;
                while (j < normalizedInput.length) {
                    let k = j;
                    while (k < normalizedInput.length && (normalizedInput[k] === ' ' || normalizedInput[k] === '\t')) {
                        k += 1;
                    }
                    if (k < normalizedInput.length && normalizedInput[k] === '\n') {
                        blankCount += 1;
                        currentLine += 1;
                        j = k + 1;
                    } else {
                        break;
                    }
                }
                if (blankCount >= 1) {
                    pushRecord(i);
                    recStart = j;
                    recStartLine = currentLine;
                    i = j - 1;
                }
            }
        } else if (cardMode === 'semicolon') {
            if (ch === ';') {
                pushRecord(i);
                recStart = i + 1;
                recStartLine = currentLine;
            }
        } else if (cardMode === 'custom') {
            if (custom.length > 0 && normalizedInput.startsWith(custom, i)) {
                pushRecord(i);
                // Count newlines inside custom delimiter
                for (let c = 1; c < custom.length; c++) {
                    if (custom[c] === '\n') currentLine += 1;
                }
                i += custom.length - 1;
                recStart = i + 1;
                recStartLine = currentLine;
            }
        }
    }

    if (recStart <= normalizedInput.length) {
        pushRecord(normalizedInput.length);
    }

    return records;
}

function splitFieldsOutsideQuotes(record: string, delim: string): string[] {
    if (!delim) return [record];
    const fields: string[] = [];
    let inQuotes = false;
    let fieldStart = 0;

    for (let i = 0; i < record.length; i++) {
        const ch = record[i];
        if (ch === '"') {
            if (inQuotes) {
                if (i + 1 < record.length && record[i + 1] === '"') {
                    i += 1;
                    continue;
                }
                inQuotes = false;
            } else if (
                /^[ \t]*$/.test(record.slice(fieldStart, i)) &&
                hasClosingQuote(record, i)
            ) {
                inQuotes = true;
            }
            continue;
        }

        if (!inQuotes && record.startsWith(delim, i)) {
            fields.push(record.slice(fieldStart, i));
            i += delim.length - 1;
            fieldStart = i + 1;
        }
    }
    fields.push(record.slice(fieldStart));

    return fields.map((raw) => {
        const trimmedForQuoteCheck = raw.trim();
        if (
            trimmedForQuoteCheck.length >= 2 &&
            trimmedForQuoteCheck.startsWith('"') &&
            trimmedForQuoteCheck.endsWith('"')
        ) {
            return trimmedForQuoteCheck.slice(1, -1).replace(/""/g, '"');
        }
        return raw;
    });
}

function resolveTermDelimiterString(
    mode: Exclude<TermDelimiterMode, 'auto'>,
    customTermDelimiter?: string
): string {
    switch (mode) {
        case 'tab':
            return '\t';
        case 'comma':
            return ',';
        case 'semicolon':
            return ';';
        case 'dash':
            return ' - ';
        case 'custom': {
            const unescaped = unescapeCustomDelimiter(customTermDelimiter);
            return unescaped.length > 0 ? unescaped : '\t';
        }
    }
}

function detectTermDelimiter(records: RawRecord[]): Exclude<TermDelimiterMode, 'auto'> {
    const sample = records.filter((r) => r.text.trim().length > 0).slice(0, 50);
    if (sample.length === 0) return 'tab';

    const candidates: { mode: Exclude<TermDelimiterMode, 'auto'>; delim: string }[] = [
        { mode: 'tab', delim: '\t' },
        { mode: 'dash', delim: ' - ' },
        { mode: 'semicolon', delim: ';' },
        { mode: 'comma', delim: ',' },
    ];

    const counts = candidates.map((c) => {
        let hits = 0;
        for (const rec of sample) {
            if (splitFieldsOutsideQuotes(rec.text, c.delim).length >= 2) {
                hits += 1;
            }
        }
        return { mode: c.mode, hits };
    });

    for (const entry of counts) {
        if (entry.hits * 2 > sample.length) {
            return entry.mode;
        }
    }

    let best = counts[0];
    for (const entry of counts) {
        if (entry.hits > best.hits) {
            best = entry;
        }
    }
    return best.hits > 0 ? best.mode : 'tab';
}

export function parseQuizletInput(rawInput: string, opts: QuizletParseOptions): QuizletParseResult {
    const normalizedInput = rawInput.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const trimFields = opts.trimFields ?? true;
    const skipEmptyLines = opts.skipEmptyLines ?? true;
    const convertNewlinesToBr = opts.convertNewlinesToBr ?? true;
    const convertClozeSyntax = opts.convertClozeSyntax ?? false;
    const parseThirdColumnTags = opts.parseThirdColumnTags ?? true;

    if (!normalizedInput.trim()) {
        return {
            cards: [],
            warnings: [],
            detectedTermDelimiter: opts.termDelimiterMode === 'auto' ? 'tab' : opts.termDelimiterMode,
            stats: {
                totalRecords: 0,
                validCount: 0,
                duplicateCount: 0,
                clozeCount: 0,
                warningCount: 0,
                emptySkipped: 0,
            },
        };
    }

    const termDelimitersForSplit =
        opts.termDelimiterMode === 'auto'
            ? ['\t', ' - ', ';', ',']
            : [resolveTermDelimiterString(opts.termDelimiterMode, opts.customTermDelimiter)];

    const records = splitRecords(
        normalizedInput,
        opts.cardDelimiterMode,
        opts.customCardDelimiter ?? '',
        termDelimitersForSplit
    );
    const detectedTermDelimiter: Exclude<TermDelimiterMode, 'auto'> =
        opts.termDelimiterMode === 'auto' ? detectTermDelimiter(records) : opts.termDelimiterMode;
    const termDelim = resolveTermDelimiterString(detectedTermDelimiter, opts.customTermDelimiter);

    const cards: ParsedFlashcard[] = [];
    const warnings: ParseWarning[] = [];
    const seenFronts = new Set<string>();
    let duplicateCount = 0;
    let clozeCount = 0;
    let emptySkipped = 0;
    let nonEmptyTotal = 0;

    for (const rec of records) {
        if (rec.text.trim().length === 0) {
            if (skipEmptyLines) {
                emptySkipped += 1;
                continue;
            }
        }
        nonEmptyTotal += 1;

        const fields = splitFieldsOutsideQuotes(rec.text, termDelim);
        if (fields.length < 2) {
            warnings.push({
                lineNumber: rec.lineNumber,
                reason: 'missing-delimiter',
                rawSnippet: rec.text.trim().slice(0, 80),
            });
            continue;
        }

        let rawFront = fields[0];
        let rawBack: string;
        let colTagsRaw: string | undefined;

        if (parseThirdColumnTags && fields.length >= 3) {
            rawBack = fields.slice(1, fields.length - 1).join(termDelim);
            colTagsRaw = fields[fields.length - 1];
        } else {
            rawBack = fields.slice(1).join(termDelim);
        }

        if (trimFields) {
            rawFront = rawFront.trim();
            rawBack = rawBack.trim();
            if (colTagsRaw !== undefined) colTagsRaw = colTagsRaw.trim();
        }

        if (!rawFront) {
            warnings.push({
                lineNumber: rec.lineNumber,
                reason: 'empty-front',
                rawSnippet: rec.text.trim().slice(0, 80),
            });
            continue;
        }

        if (!rawBack) {
            warnings.push({
                lineNumber: rec.lineNumber,
                reason: 'empty-back',
                rawSnippet: rec.text.trim().slice(0, 80),
            });
            continue;
        }

        const effectiveRawFront = convertClozeSyntax ? applyClozeHelper(rawFront, rawBack) : rawFront;
        const clozeOrds = extractClozeOrdinals(effectiveRawFront);
        const isCloze = clozeOrds.length > 0;
        if (isCloze) clozeCount += 1;

        const formatContent = (val: string): string => {
            if (!convertNewlinesToBr) return val;
            return escapeHtml(val).replace(/\n/g, '<br>');
        };

        const front = formatContent(effectiveRawFront);
        const back = formatContent(rawBack);

        const normKey = effectiveRawFront.trim().toLowerCase().replace(/\s+/g, ' ');
        const isDuplicate = seenFronts.has(normKey);
        if (isDuplicate) {
            duplicateCount += 1;
        } else {
            seenFronts.add(normKey);
        }

        const tags = mergeTags(colTagsRaw, opts.bulkTags);

        cards.push({
            index: cards.length + 1,
            front,
            back,
            rawFront: effectiveRawFront,
            rawBack,
            tags,
            isCloze,
            clozeOrdinals: isCloze ? clozeOrds : [1],
            isDuplicate,
        });
    }

    return {
        cards,
        warnings,
        detectedTermDelimiter,
        stats: {
            totalRecords: nonEmptyTotal,
            validCount: cards.length,
            duplicateCount,
            clozeCount,
            warningCount: warnings.length,
            emptySkipped,
        },
    };
}

// ── Text & CSV Exporters ──────────────────────────────────────────────────────

function sanitizeHeaderValue(value?: string | null): string {
    return String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
}

function neutralizeCsvFormula(field?: string | null): string {
    const raw = String(field ?? '');
    if (/^[ \t\r]*[=+\-@\t\r]/.test(raw)) {
        return `'${raw}`;
    }
    return raw;
}

function quoteDelimitedField(field?: string | null, delimiterChar = ','): string {
    const raw = String(field ?? '');
    if (
        raw.includes(delimiterChar) ||
        raw.includes('"') ||
        raw.includes('\n') ||
        raw.includes('\r')
    ) {
        return `"${raw.replace(/"/g, '""')}"`;
    }
    return raw;
}

export function exportAnkiTxt(cards: ParsedFlashcard[], opts: AnkiExportOptions): string {
    const deckName = sanitizeHeaderValue(opts.deckName) || 'Quizlet Export';
    const hasCloze = cards.some((c) => c.isCloze);
    const noteType =
        opts.noteType === 'Basic' || opts.noteType === 'Cloze'
            ? opts.noteType
            : hasCloze
              ? 'Cloze'
              : 'Basic';
    const includeHtml = opts.includeHtml ?? true;

    const lines: string[] = [
        '#separator:tab',
        `#html:${includeHtml ? 'true' : 'false'}`,
        `#deck:${deckName}`,
        `#notetype:${noteType}`,
        '#tags column:3',
    ];

    for (const card of cards) {
        const col1 = quoteDelimitedField(card.front, '\t');
        const col2 = quoteDelimitedField(card.back, '\t');
        const col3 = quoteDelimitedField(card.tags.join(' '), '\t');
        lines.push(`${col1}\t${col2}\t${col3}`);
    }

    return lines.join('\n');
}

export function exportStandardCsv(cards: ParsedFlashcard[], opts: AnkiExportOptions): string {
    const includeHeaders = opts.includeHeadersInCsv ?? true;
    const rows: string[] = [];
    if (includeHeaders) {
        rows.push('Front,Back,Tags');
    }
    for (const card of cards) {
        const col1 = quoteDelimitedField(neutralizeCsvFormula(card.front), ',');
        const col2 = quoteDelimitedField(neutralizeCsvFormula(card.back), ',');
        const col3 = quoteDelimitedField(neutralizeCsvFormula(card.tags.join(' ')), ',');
        rows.push(`${col1},${col2},${col3}`);
    }
    return rows.join('\n');
}

// ── Synchronous SHA-1 & CRC-32 Primitives ─────────────────────────────────────

const UTF8_ENCODER = new TextEncoder();

function sha1First32Bits(text: string): number {
    const data = UTF8_ENCODER.encode(text);
    const bitLen = data.length * 8;
    const padLen = ((56 - ((data.length + 1) % 64)) + 64) % 64;
    const totalLen = data.length + 1 + padLen + 8;
    const buf = new Uint8Array(totalLen);
    buf.set(data, 0);
    buf[data.length] = 0x80;

    const view = new DataView(buf.buffer);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    view.setUint32(totalLen - 8, hi, false);
    view.setUint32(totalLen - 4, lo, false);

    let h0 = 0x67452301;
    let h1 = 0xefcdab89;
    let h2 = 0x98badcfe;
    let h3 = 0x10325476;
    let h4 = 0xc3d2e1f0;

    const w = new Int32Array(80);
    const rotl = (n: number, s: number) => (n << s) | (n >>> (32 - s));

    for (let offset = 0; offset < totalLen; offset += 64) {
        for (let i = 0; i < 16; i++) {
            w[i] = view.getInt32(offset + i * 4, false);
        }
        for (let i = 16; i < 80; i++) {
            w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
        }

        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;

        for (let i = 0; i < 80; i++) {
            let f: number;
            let k: number;
            if (i < 20) {
                f = (b & c) | (~b & d);
                k = 0x5a827999;
            } else if (i < 40) {
                f = b ^ c ^ d;
                k = 0x6ed9eba1;
            } else if (i < 60) {
                f = (b & c) | (b & d) | (c & d);
                k = 0x8f1bbcdc;
            } else {
                f = b ^ c ^ d;
                k = 0xca62c1d6;
            }

            const temp = (rotl(a, 5) + f + e + k + w[i]) | 0;
            e = d;
            d = c;
            c = rotl(b, 30);
            b = a;
            a = temp;
        }

        h0 = (h0 + a) | 0;
        h1 = (h1 + b) | 0;
        h2 = (h2 + c) | 0;
        h3 = (h3 + d) | 0;
        h4 = (h4 + e) | 0;
    }

    return h0 >>> 0;
}

const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

function crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
        crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

// ── ZIP STORE Archive Writer ──────────────────────────────────────────────────

export interface ZipStoreEntry {
    name: string;
    data: Uint8Array;
}

export function buildZipStore(entries: ZipStoreEntry[]): Uint8Array {
    const localParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let localOffset = 0;

    for (const entry of entries) {
        const nameBytes = UTF8_ENCODER.encode(entry.name);
        const sum = crc32(entry.data);
        const size = entry.data.length;

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true); // Local file header signature
        lv.setUint16(4, 20, true); // Version needed to extract (2.0)
        lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
        lv.setUint16(8, 0, true); // Compression method 0 = STORE
        lv.setUint16(10, 0, true); // DOS time
        lv.setUint16(12, 0x597c, true); // DOS date
        lv.setUint32(14, sum, true); // CRC-32
        lv.setUint32(18, size, true); // Compressed size
        lv.setUint32(22, size, true); // Uncompressed size
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true); // Extra field length
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, entry.data);

        const cdHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(cdHeader.buffer);
        cv.setUint32(0, 0x02014b50, true); // Central directory signature
        cv.setUint16(4, 20, true); // Version made by
        cv.setUint16(6, 20, true); // Version needed
        cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
        cv.setUint16(10, 0, true); // STORE
        cv.setUint16(12, 0, true); // DOS time
        cv.setUint16(14, 0x597c, true); // DOS date
        cv.setUint32(16, sum, true);
        cv.setUint32(20, size, true);
        cv.setUint32(24, size, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true); // Extra length
        cv.setUint16(32, 0, true); // Comment length
        cv.setUint16(34, 0, true); // Disk number start
        cv.setUint16(36, 0, true); // Internal file attributes
        cv.setUint32(38, 0, true); // External file attributes
        cv.setUint32(42, localOffset, true); // Relative offset of local header
        cdHeader.set(nameBytes, 46);

        centralParts.push(cdHeader);
        localOffset += localHeader.length + size;
    }

    const cdOffset = localOffset;
    let cdByteLen = 0;
    for (const part of centralParts) cdByteLen += part.length;

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true); // EOCD signature
    ev.setUint16(4, 0, true); // Number of this disk
    ev.setUint16(6, 0, true); // Disk where central directory starts
    ev.setUint16(8, entries.length, true); // Entries on this disk
    ev.setUint16(10, entries.length, true); // Total entries
    ev.setUint32(12, cdByteLen, true); // Size of central directory
    ev.setUint32(16, cdOffset, true); // Offset of central directory
    ev.setUint16(20, 0, true); // Comment length

    const totalBytes = cdOffset + cdByteLen + eocd.length;
    const out = new Uint8Array(totalBytes);
    let cursor = 0;
    for (const p of localParts) {
        out.set(p, cursor);
        cursor += p.length;
    }
    for (const p of centralParts) {
        out.set(p, cursor);
        cursor += p.length;
    }
    out.set(eocd, cursor);
    return out;
}

// ── Pure-TypeScript SQLite3 Binary Database Writer ────────────────────────────

const SQLITE_PAGE_SIZE = 4096;
const SQLITE_MIN_LOCAL = Math.floor(((SQLITE_PAGE_SIZE - 12) * 32) / 255) - 23; // 489
const SQLITE_MAX_TABLE_LOCAL = SQLITE_PAGE_SIZE - 35; // 4061
const SQLITE_MAX_INDEX_LOCAL = Math.floor(((SQLITE_PAGE_SIZE - 12) * 64) / 255) - 23; // 1002

type SqlReal = { kind: 'real'; value: number };
export type SqlValue = null | number | bigint | SqlReal | string | Uint8Array;

const SQLITE_INT64_MIN = BigInt('-9223372036854775808');
const SQLITE_INT64_MAX = BigInt('9223372036854775807');

function applySqliteIntegerAffinity(s: string): bigint | SqlReal | string {
    // SQLite trims ASCII whitespace [ \t\r\n\f\v] when applying numeric/INTEGER affinity
    const trimmed = s.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g, '');
    if (trimmed.length === 0) return s;

    // 1. Exact signed 64-bit integer
    if (/^[+-]?[0-9]+$/.test(trimmed)) {
        const b = BigInt(trimmed);
        if (b >= SQLITE_INT64_MIN && b <= SQLITE_INT64_MAX) {
            return b;
        }
    }

    // 2. Valid SQLite real literal (decimal and/or scientific exponent)
    if (/^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/.test(trimmed)) {
        const num = Number(trimmed);
        if (Number.isFinite(num)) {
            // Strict float64 bounds match SQLite's sqlite3RealToI64 (exact int64 literals were handled in step 1)
            if (Number.isInteger(num) && num > -9223372036854775808 && num < 9223372036854775808) {
                return BigInt(num === 0 ? 0 : num);
            }
            return { kind: 'real', value: num === 0 ? 0 : num };
        }
        return { kind: 'real', value: num };
    }

    return s;
}

function encodeVarint(value: number | bigint): Uint8Array {
    let v = typeof value === 'bigint' ? value : BigInt(Math.trunc(value));
    if (v < BigInt(0)) {
        v = BigInt.asUintN(64, v);
    }
    const two56 = BigInt(1) << BigInt(56);
    if (v >= two56) {
        const out = new Uint8Array(9);
        out[8] = Number(v & BigInt(0xff));
        let rem = v >> BigInt(8);
        for (let i = 7; i >= 0; i--) {
            out[i] = Number(rem & BigInt(0x7f)) | 0x80;
            rem >>= BigInt(7);
        }
        return out;
    }
    const bytes: number[] = [];
    bytes.push(Number(v & BigInt(0x7f)));
    v >>= BigInt(7);
    while (v > BigInt(0)) {
        bytes.push(Number(v & BigInt(0x7f)) | 0x80);
        v >>= BigInt(7);
    }
    bytes.reverse();
    return new Uint8Array(bytes);
}

function encodeSignedIntBE(val: bigint, byteCount: number): Uint8Array {
    const out = new Uint8Array(byteCount);
    let tmp = val;
    for (let i = byteCount - 1; i >= 0; i--) {
        out[i] = Number(tmp & BigInt(0xff));
        tmp >>= BigInt(8);
    }
    return out;
}

function isSqlReal(v: SqlValue): v is SqlReal {
    return typeof v === 'object' && v !== null && !(v instanceof Uint8Array) && 'kind' in v && v.kind === 'real';
}

function encodeSqlRecord(values: SqlValue[]): Uint8Array {
    const serialTypes: number[] = [];
    const dataChunks: Uint8Array[] = [];

    for (const val of values) {
        if (val === null) {
            serialTypes.push(0);
        } else if (isSqlReal(val)) {
            serialTypes.push(7);
            const buf = new Uint8Array(8);
            new DataView(buf.buffer).setFloat64(0, val.value, false);
            dataChunks.push(buf);
        } else if (
            typeof val === 'number' &&
            (!Number.isInteger(val) || val < -9223372036854775808 || val >= 9223372036854775808)
        ) {
            serialTypes.push(7);
            const buf = new Uint8Array(8);
            new DataView(buf.buffer).setFloat64(0, val, false);
            dataChunks.push(buf);
        } else if (typeof val === 'number' || typeof val === 'bigint') {
            const b = typeof val === 'bigint' ? val : BigInt(val === 0 ? 0 : Math.trunc(val));
            if (b === BigInt(0)) {
                serialTypes.push(8);
            } else if (b === BigInt(1)) {
                serialTypes.push(9);
            } else if (b >= BigInt(-128) && b <= BigInt(127)) {
                serialTypes.push(1);
                dataChunks.push(encodeSignedIntBE(b, 1));
            } else if (b >= BigInt(-32768) && b <= BigInt(32767)) {
                serialTypes.push(2);
                dataChunks.push(encodeSignedIntBE(b, 2));
            } else if (b >= BigInt(-8388608) && b <= BigInt(8388607)) {
                serialTypes.push(3);
                dataChunks.push(encodeSignedIntBE(b, 3));
            } else if (b >= BigInt(-2147483648) && b <= BigInt(2147483647)) {
                serialTypes.push(4);
                dataChunks.push(encodeSignedIntBE(b, 4));
            } else if (b >= BigInt('-140737488355328') && b <= BigInt('140737488355327')) {
                serialTypes.push(5);
                dataChunks.push(encodeSignedIntBE(b, 6));
            } else {
                serialTypes.push(6);
                dataChunks.push(encodeSignedIntBE(b, 8));
            }
        } else if (typeof val === 'string') {
            const bytes = UTF8_ENCODER.encode(val);
            serialTypes.push(13 + 2 * bytes.length);
            dataChunks.push(bytes);
        } else {
            serialTypes.push(12 + 2 * val.length);
            dataChunks.push(val);
        }
    }

    const typeVarints = serialTypes.map((st) => encodeVarint(st));
    let typesLen = 0;
    for (const tv of typeVarints) typesLen += tv.length;

    let headerSizeLen = 1;
    let headerSize = headerSizeLen + typesLen;
    while (encodeVarint(headerSize).length !== headerSizeLen) {
        headerSizeLen = encodeVarint(headerSize).length;
        headerSize = headerSizeLen + typesLen;
    }
    const headerSizeVarint = encodeVarint(headerSize);

    let dataLen = 0;
    for (const dc of dataChunks) dataLen += dc.length;

    const out = new Uint8Array(headerSize + dataLen);
    let pos = 0;
    out.set(headerSizeVarint, pos);
    pos += headerSizeVarint.length;
    for (const tv of typeVarints) {
        out.set(tv, pos);
        pos += tv.length;
    }
    for (const dc of dataChunks) {
        out.set(dc, pos);
        pos += dc.length;
    }
    return out;
}

function compareSqlValues(a: SqlValue, b: SqlValue): number {
    const rank = (v: SqlValue): number => {
        if (v === null) return 0;
        if (typeof v === 'number' || typeof v === 'bigint' || isSqlReal(v)) return 1;
        if (typeof v === 'string') return 2;
        return 3;
    };
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 0) return 0;
    if (ra === 1) {
        const toNumeric = (v: SqlValue): bigint | number => {
            if (isSqlReal(v)) return v.value;
            if (typeof v === 'bigint') return v;
            const n = v as number;
            if (Number.isInteger(n) && n >= -9223372036854775808 && n < 9223372036854775808) {
                return BigInt(n === 0 ? 0 : n);
            }
            return n;
        };
        const na = toNumeric(a);
        const nb = toNumeric(b);
        if (typeof na === 'bigint' && typeof nb === 'bigint') {
            return na < nb ? -1 : na > nb ? 1 : 0;
        }
        const fa = typeof na === 'bigint' ? Number(na) : na;
        const fb = typeof nb === 'bigint' ? Number(nb) : nb;
        if (Number.isNaN(fa) && Number.isNaN(fb)) return 0;
        if (Number.isNaN(fa)) return -1;
        if (Number.isNaN(fb)) return 1;
        return fa < fb ? -1 : fa > fb ? 1 : 0;
    }
    if (ra === 2) {
        const sa = UTF8_ENCODER.encode(a as string);
        const sb = UTF8_ENCODER.encode(b as string);
        const len = Math.min(sa.length, sb.length);
        for (let i = 0; i < len; i++) {
            if (sa[i] !== sb[i]) return sa[i] - sb[i];
        }
        return sa.length - sb.length;
    }
    const ua = a as Uint8Array;
    const ub = b as Uint8Array;
    const len = Math.min(ua.length, ub.length);
    for (let i = 0; i < len; i++) {
        if (ua[i] !== ub[i]) return ua[i] - ub[i];
    }
    return ua.length - ub.length;
}

function compareSqlValueArrays(a: SqlValue[], b: SqlValue[]): number {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
        const cmp = compareSqlValues(a[i], b[i]);
        if (cmp !== 0) return cmp;
    }
    return a.length - b.length;
}

export class SqlitePageAllocator {
    private pages: Uint8Array[] = [];

    constructor() {
        // Reserve page 1 for sqlite_schema + 100-byte header
        this.pages.push(new Uint8Array(SQLITE_PAGE_SIZE));
    }

    allocPage(): { pageNo: number; buf: Uint8Array } {
        const buf = new Uint8Array(SQLITE_PAGE_SIZE);
        this.pages.push(buf);
        return { pageNo: this.pages.length, buf };
    }

    getPage1(): Uint8Array {
        return this.pages[0];
    }

    toUint8Array(): Uint8Array {
        const totalPages = this.pages.length;
        const page1 = this.pages[0];
        const hv = new DataView(page1.buffer);
        const magic = UTF8_ENCODER.encode('SQLite format 3\0');
        page1.set(magic, 0);
        hv.setUint16(16, SQLITE_PAGE_SIZE, false);
        page1[18] = 1; // write version
        page1[19] = 1; // read version
        page1[20] = 0; // reserved space
        page1[21] = 64;
        page1[22] = 32;
        page1[23] = 32;
        hv.setUint32(24, 1, false); // change counter
        hv.setUint32(28, totalPages, false); // database size in pages
        hv.setUint32(32, 0, false);
        hv.setUint32(36, 0, false);
        hv.setUint32(40, 1, false); // schema cookie
        hv.setUint32(44, 4, false); // schema format 4
        hv.setUint32(48, 0, false);
        hv.setUint32(52, 0, false);
        hv.setUint32(56, 1, false); // UTF-8
        hv.setUint32(60, 0, false);
        hv.setUint32(64, 0, false);
        hv.setUint32(68, 0, false);
        hv.setUint32(92, 1, false); // version-valid-for
        hv.setUint32(96, 3045000, false); // SQLite version

        const out = new Uint8Array(totalPages * SQLITE_PAGE_SIZE);
        for (let i = 0; i < totalPages; i++) {
            out.set(this.pages[i], i * SQLITE_PAGE_SIZE);
        }
        return out;
    }
}

function writeOverflowChain(alloc: SqlitePageAllocator, tail: Uint8Array): number {
    const chunkCap = SQLITE_PAGE_SIZE - 4; // 4092
    const chunkCount = Math.ceil(tail.length / chunkCap);
    const allocated: { pageNo: number; buf: Uint8Array }[] = [];
    for (let i = 0; i < chunkCount; i++) {
        allocated.push(alloc.allocPage());
    }
    for (let i = 0; i < chunkCount; i++) {
        const nextPageNo = i + 1 < chunkCount ? allocated[i + 1].pageNo : 0;
        const view = new DataView(allocated[i].buf.buffer);
        view.setUint32(0, nextPageNo, false);
        const start = i * chunkCap;
        const end = Math.min(tail.length, start + chunkCap);
        allocated[i].buf.set(tail.subarray(start, end), 4);
    }
    return allocated[0].pageNo;
}

function buildPayloadCellBody(
    alloc: SqlitePageAllocator,
    payload: Uint8Array,
    maxLocal: number
): Uint8Array {
    const payloadSizeVar = encodeVarint(payload.length);
    if (payload.length <= maxLocal) {
        const cell = new Uint8Array(payloadSizeVar.length + payload.length);
        cell.set(payloadSizeVar, 0);
        cell.set(payload, payloadSizeVar.length);
        return cell;
    }

    const surplus =
        SQLITE_MIN_LOCAL + ((payload.length - SQLITE_MIN_LOCAL) % (SQLITE_PAGE_SIZE - 4));
    const localSize = surplus <= maxLocal ? surplus : SQLITE_MIN_LOCAL;
    const firstOverflow = writeOverflowChain(alloc, payload.subarray(localSize));

    const cell = new Uint8Array(payloadSizeVar.length + localSize + 4);
    cell.set(payloadSizeVar, 0);
    cell.set(payload.subarray(0, localSize), payloadSizeVar.length);
    new DataView(cell.buffer).setUint32(payloadSizeVar.length + localSize, firstOverflow, false);
    return cell;
}

function writeBTreePageCells(
    buf: Uint8Array,
    hdrOffset: number,
    pageType: number,
    cells: Uint8Array[],
    rightmostChildPage?: number
): void {
    const isInterior = pageType === 0x05 || pageType === 0x02;
    const hdrSize = isInterior ? 12 : 8;
    const view = new DataView(buf.buffer);

    let cellEnd = SQLITE_PAGE_SIZE;
    const ptrOffsetBase = hdrOffset + hdrSize;

    for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        cellEnd -= cell.length;
        buf.set(cell, cellEnd);
        view.setUint16(ptrOffsetBase + i * 2, cellEnd, false);
    }

    buf[hdrOffset] = pageType;
    view.setUint16(hdrOffset + 1, 0, false); // first freeblock
    view.setUint16(hdrOffset + 3, cells.length, false);
    view.setUint16(hdrOffset + 5, cells.length === 0 ? SQLITE_PAGE_SIZE : cellEnd, false);
    buf[hdrOffset + 7] = 0; // fragmented free bytes
    if (isInterior) {
        view.setUint32(hdrOffset + 8, rightmostChildPage ?? 0, false);
    }
}

export interface TableRow {
    rowid: bigint;
    values: SqlValue[];
}

export function writeTableBTree(
    alloc: SqlitePageAllocator,
    rows: TableRow[],
    targetPage?: { pageNo: number; buf: Uint8Array; hdrOffset: number }
): number {
    if (rows.length === 0) {
        const page = targetPage ?? { ...alloc.allocPage(), hdrOffset: 0 };
        writeBTreePageCells(page.buf, page.hdrOffset, 0x0d, []);
        return page.pageNo;
    }

    const sorted = [...rows].sort((a, b) => (a.rowid < b.rowid ? -1 : a.rowid > b.rowid ? 1 : 0));

    // Build leaf cells
    const leafCells: { rowid: bigint; cell: Uint8Array }[] = sorted.map((row) => {
        const payload = encodeSqlRecord(row.values);
        const body = buildPayloadCellBody(alloc, payload, SQLITE_MAX_TABLE_LOCAL);
        const rowidVar = encodeVarint(row.rowid);
        const payloadSizeVar = encodeVarint(payload.length);
        // Table leaf cell: [payloadSizeVar][rowidVar][localPayload][optional overflowPtr]
        const cell = new Uint8Array(payloadSizeVar.length + rowidVar.length + body.length - payloadSizeVar.length);
        let p = 0;
        cell.set(payloadSizeVar, p);
        p += payloadSizeVar.length;
        cell.set(rowidVar, p);
        p += rowidVar.length;
        cell.set(body.subarray(payloadSizeVar.length), p);
        return { rowid: row.rowid, cell };
    });

    // Pack into leaf pages
    const firstPageCap = SQLITE_PAGE_SIZE - (targetPage ? targetPage.hdrOffset : 0) - 8;
    const normalLeafCap = SQLITE_PAGE_SIZE - 8;

    const leafGroups: { maxRowid: bigint; cells: Uint8Array[] }[] = [];
    let curCells: Uint8Array[] = [];
    let curUsed = 0;
    let curMaxRowid = leafCells[0].rowid;

    for (let i = 0; i < leafCells.length; i++) {
        const cap = leafGroups.length === 0 ? firstPageCap : normalLeafCap;
        const needed = leafCells[i].cell.length + 2;
        if (curCells.length > 0 && curUsed + needed > cap) {
            leafGroups.push({ maxRowid: curMaxRowid, cells: curCells });
            curCells = [];
            curUsed = 0;
        }
        curCells.push(leafCells[i].cell);
        curUsed += needed;
        curMaxRowid = leafCells[i].rowid;
    }
    if (curCells.length > 0) {
        leafGroups.push({ maxRowid: curMaxRowid, cells: curCells });
    }

    if (leafGroups.length === 1) {
        const page = targetPage ?? { ...alloc.allocPage(), hdrOffset: 0 };
        writeBTreePageCells(page.buf, page.hdrOffset, 0x0d, leafGroups[0].cells);
        return page.pageNo;
    }

    // Multiple leaves -> allocate leaf pages and build interior hierarchy
    let levelNodes: { pageNo: number; maxRowid: bigint }[] = leafGroups.map((g) => {
        const pg = alloc.allocPage();
        writeBTreePageCells(pg.buf, 0, 0x0d, g.cells);
        return { pageNo: pg.pageNo, maxRowid: g.maxRowid };
    });

    while (levelNodes.length > 1) {
        const nextLevel: { pageNo: number; maxRowid: bigint }[] = [];
        const interiorCap = SQLITE_PAGE_SIZE - 12;

        // Group children into interior pages
        let idx = 0;
        while (idx < levelNodes.length) {
            const isSingleRoot = nextLevel.length === 0 && idx === 0;
            const pageCap = isSingleRoot && targetPage ? SQLITE_PAGE_SIZE - targetPage.hdrOffset - 12 : interiorCap;

            const cells: Uint8Array[] = [];
            let used = 0;
            let lastChildIdx = idx;

            while (lastChildIdx < levelNodes.length - 1) {
                const child = levelNodes[lastChildIdx];
                const keyVar = encodeVarint(child.maxRowid);
                const cell = new Uint8Array(4 + keyVar.length);
                new DataView(cell.buffer).setUint32(0, child.pageNo, false);
                cell.set(keyVar, 4);

                if (cells.length > 0 && used + cell.length + 2 > pageCap) {
                    break;
                }
                cells.push(cell);
                used += cell.length + 2;
                lastChildIdx += 1;
            }

            // Rightmost child for this interior page is levelNodes[lastChildIdx]
            const rightmost = levelNodes[lastChildIdx];
            const isFinalRoot = nextLevel.length === 0 && lastChildIdx === levelNodes.length - 1;
            if (isFinalRoot && targetPage) {
                writeBTreePageCells(targetPage.buf, targetPage.hdrOffset, 0x05, cells, rightmost.pageNo);
                return targetPage.pageNo;
            }

            const pg = alloc.allocPage();
            writeBTreePageCells(pg.buf, 0, 0x05, cells, rightmost.pageNo);
            nextLevel.push({ pageNo: pg.pageNo, maxRowid: rightmost.maxRowid });
            idx = lastChildIdx + 1;
        }

        levelNodes = nextLevel;
    }

    return levelNodes[0].pageNo;
}

interface IndexEntry {
    keyValues: SqlValue[];
    cellBody: Uint8Array; // [payloadSizeVar][localPayload][optional overflow]
}

function writeIndexBTree(alloc: SqlitePageAllocator, entries: SqlValue[][]): number {
    if (entries.length === 0) {
        const pg = alloc.allocPage();
        writeBTreePageCells(pg.buf, 0, 0x0a, []);
        return pg.pageNo;
    }

    const sorted = [...entries].sort(compareSqlValueArrays);
    const encoded: IndexEntry[] = sorted.map((keyValues) => {
        const payload = encodeSqlRecord(keyValues);
        const cellBody = buildPayloadCellBody(alloc, payload, SQLITE_MAX_INDEX_LOCAL);
        return { keyValues, cellBody };
    });

    interface IndexChild {
        pageNo: number;
    }

    // Build B-tree bottom-up while strictly preserving SQLite's rule:
    // every entry appears ONCE either in a leaf or as a divider in an interior page.
    const buildLevel = (items: IndexEntry[]): number => {
        const leafCap = SQLITE_PAGE_SIZE - 8;
        const chunks: { leafCells: Uint8Array[]; dividerAfter?: IndexEntry }[] = [];

        let i = 0;
        while (i < items.length) {
            const cells: Uint8Array[] = [];
            let used = 0;
            while (i < items.length) {
                const c = items[i].cellBody;
                if (cells.length > 0 && used + c.length + 2 > leafCap) {
                    break;
                }
                cells.push(c);
                used += c.length + 2;
                i += 1;
            }
            if (i < items.length) {
                // Take items[i] as the divider key in the parent interior page
                const divider = items[i];
                i += 1;
                chunks.push({ leafCells: cells, dividerAfter: divider });
            } else {
                chunks.push({ leafCells: cells });
            }
        }

        if (chunks.length === 1 && !chunks[0].dividerAfter) {
            const pg = alloc.allocPage();
            writeBTreePageCells(pg.buf, 0, 0x0a, chunks[0].leafCells);
            return pg.pageNo;
        }

        // Write leaf pages and collect alternating (childPage, dividerEntry) sequence
        let nodes: { child: IndexChild; divider?: IndexEntry }[] = chunks.map((ch) => {
            const pg = alloc.allocPage();
            writeBTreePageCells(pg.buf, 0, 0x0a, ch.leafCells);
            return { child: { pageNo: pg.pageNo }, divider: ch.dividerAfter };
        });

        while (nodes.length > 1) {
            const interiorCap = SQLITE_PAGE_SIZE - 12;
            const nextNodes: { child: IndexChild; divider?: IndexEntry }[] = [];
            let idx = 0;

            while (idx < nodes.length) {
                const cells: Uint8Array[] = [];
                let used = 0;
                while (idx < nodes.length - 1) {
                    const node = nodes[idx];
                    const divider = node.divider!;
                    const interiorCell = new Uint8Array(4 + divider.cellBody.length);
                    new DataView(interiorCell.buffer).setUint32(0, node.child.pageNo, false);
                    interiorCell.set(divider.cellBody, 4);

                    if (cells.length > 0 && used + interiorCell.length + 2 > interiorCap) {
                        break;
                    }
                    cells.push(interiorCell);
                    used += interiorCell.length + 2;
                    idx += 1;
                }

                // nodes[idx] is the rightmost child for this interior page,
                // and nodes[idx].divider (if any) becomes the divider promoted to parent!
                const rightmost = nodes[idx];
                const pg = alloc.allocPage();
                writeBTreePageCells(pg.buf, 0, 0x02, cells, rightmost.child.pageNo);
                nextNodes.push({ child: { pageNo: pg.pageNo }, divider: rightmost.divider });
                idx += 1;
            }

            nodes = nextNodes;
        }

        return nodes[0].child.pageNo;
    };

    return buildLevel(encoded);
}

// ── Anki .apkg Packager ───────────────────────────────────────────────────────

const BASE91_ALPHABET =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+,-./:;<=>?@[]^_`{|}~';

function makeAnkiGuid(seedNumber: number, text: string): string {
    const hash = sha1First32Bits(`${seedNumber}:${text}`);
    let val = BigInt(seedNumber) * BigInt(4294967296) + BigInt(hash);
    let out = '';
    const base = BigInt(BASE91_ALPHABET.length);
    for (let i = 0; i < 10; i++) {
        out = BASE91_ALPHABET[Number(val % base)] + out;
        val /= base;
    }
    return out;
}

const DEFAULT_ANKI_CSS =
    '.card {\n font-family: arial;\n font-size: 20px;\n text-align: center;\n color: black;\n background-color: white;\n}\n';

export function buildApkgBytes(cards: ParsedFlashcard[], opts: AnkiExportOptions): Uint8Array {
    const baseMs = opts.baseTimestampMs ?? Date.now();
    const crtSec = Math.floor(baseMs / 1000);
    const deckName = sanitizeHeaderValue(opts.deckName) || 'Quizlet Export';
    const deckId = baseMs + 10;
    const basicModelId = baseMs + 1;
    const clozeModelId = baseMs + 2;

    const noteRows: TableRow[] = [];
    const cardRows: TableRow[] = [];
    const ixNotesUsn: SqlValue[][] = [];
    const ixNotesCsum: SqlValue[][] = [];
    const ixCardsUsn: SqlValue[][] = [];
    const ixCardsNid: SqlValue[][] = [];
    const ixCardsSched: SqlValue[][] = [];

    let cardSeq = 0;
    for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const noteId = baseMs + 100 + i;
        const useClozeModel =
            opts.noteType === 'Cloze' ? true : opts.noteType === 'Basic' ? false : card.isCloze;
        const mid = useClozeModel ? clozeModelId : basicModelId;
        const tagsCol = card.tags.length > 0 ? ` ${card.tags.join(' ')} ` : '';
        const cleanFront = card.front.replace(/\u001f/g, '');
        const cleanBack = card.back.replace(/\u001f/g, '');
        const flds = `${cleanFront}\x1f${cleanBack}`;
        const sfldText = stripHtmlTags(cleanFront).slice(0, 120);
        const sfld = applySqliteIntegerAffinity(sfldText);
        const csum = sha1First32Bits(sfldText);
        const guid = makeAnkiGuid(noteId, card.rawFront);

        noteRows.push({
            rowid: BigInt(noteId),
            values: [
                null, // id INTEGER PRIMARY KEY -> stored as rowid
                guid,
                BigInt(mid),
                crtSec,
                -1,
                tagsCol,
                flds,
                sfld,
                csum,
                0,
                '',
            ],
        });
        ixNotesUsn.push([-1, BigInt(noteId)]);
        ixNotesCsum.push([csum, BigInt(noteId)]);

        const ordinals = useClozeModel && card.isCloze ? card.clozeOrdinals : [1];
        for (const ordNum of ordinals) {
            cardSeq += 1;
            const cardId = baseMs + 100000 + cardSeq;
            const ord = ordNum - 1;
            cardRows.push({
                rowid: BigInt(cardId),
                values: [
                    null, // id INTEGER PRIMARY KEY -> stored as rowid
                    BigInt(noteId),
                    BigInt(deckId),
                    ord,
                    crtSec,
                    -1,
                    0, // type: new
                    0, // queue: new
                    cardSeq, // due position
                    0, // ivl
                    0, // factor
                    0, // reps
                    0, // lapses
                    0, // left
                    0, // odue
                    0, // odid
                    0, // flags
                    '', // data
                ],
            });
            ixCardsUsn.push([-1, BigInt(cardId)]);
            ixCardsNid.push([BigInt(noteId), BigInt(cardId)]);
            ixCardsSched.push([BigInt(deckId), 0, cardSeq, BigInt(cardId)]);
        }
    }

    const modelsJson = JSON.stringify({
        [String(basicModelId)]: {
            id: basicModelId,
            name: 'Basic',
            type: 0,
            mod: crtSec,
            usn: -1,
            sortf: 0,
            did: deckId,
            tmpls: [
                {
                    name: 'Card 1',
                    ord: 0,
                    qfmt: '{{Front}}',
                    afmt: '{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}',
                    bqfmt: '',
                    bafmt: '',
                    did: null,
                },
            ],
            flds: [
                { name: 'Front', ord: 0, sticky: false, rtl: false, font: 'Arial', size: 20, media: [] },
                { name: 'Back', ord: 1, sticky: false, rtl: false, font: 'Arial', size: 20, media: [] },
            ],
            css: DEFAULT_ANKI_CSS,
            latexPre:
                '\\documentclass[12pt]{article}\n\\special{papersize=3in,5in}\n\\usepackage[utf8]{inputenc}\n\\usepackage{amssymb,amsmath}\n\\pagestyle{empty}\n\\setlength{\\parindent}{0in}\n\\begin{document}\n',
            latexPost: '\\end{document}',
            req: [[0, 'any', [0]]],
            tags: [],
            vers: [],
        },
        [String(clozeModelId)]: {
            id: clozeModelId,
            name: 'Cloze',
            type: 1,
            mod: crtSec,
            usn: -1,
            sortf: 0,
            did: deckId,
            tmpls: [
                {
                    name: 'Cloze',
                    ord: 0,
                    qfmt: '{{cloze:Text}}',
                    afmt: '{{cloze:Text}}<br>\n{{Back Extra}}',
                    bqfmt: '',
                    bafmt: '',
                    did: null,
                },
            ],
            flds: [
                { name: 'Text', ord: 0, sticky: false, rtl: false, font: 'Arial', size: 20, media: [] },
                { name: 'Back Extra', ord: 1, sticky: false, rtl: false, font: 'Arial', size: 20, media: [] },
            ],
            css: `${DEFAULT_ANKI_CSS}.cloze {\n font-weight: bold;\n color: blue;\n}\n`,
            latexPre:
                '\\documentclass[12pt]{article}\n\\special{papersize=3in,5in}\n\\usepackage[utf8]{inputenc}\n\\usepackage{amssymb,amsmath}\n\\pagestyle{empty}\n\\setlength{\\parindent}{0in}\n\\begin{document}\n',
            latexPost: '\\end{document}',
            req: [[0, 'any', [0]]],
            tags: [],
            vers: [],
        },
    });

    const decksJson = JSON.stringify({
        '1': {
            id: 1,
            name: 'Default',
            mod: crtSec,
            usn: 0,
            lrnToday: [0, 0],
            revToday: [0, 0],
            newToday: [0, 0],
            timeToday: [0, 0],
            collapsed: false,
            browserCollapsed: false,
            desc: '',
            dyn: 0,
            conf: 1,
            extendNew: 0,
            extendRev: 0,
        },
        [String(deckId)]: {
            id: deckId,
            name: deckName,
            mod: crtSec,
            usn: -1,
            lrnToday: [0, 0],
            revToday: [0, 0],
            newToday: [0, 0],
            timeToday: [0, 0],
            collapsed: false,
            browserCollapsed: false,
            desc: '',
            dyn: 0,
            conf: 1,
            extendNew: 0,
            extendRev: 0,
        },
    });

    const confJson = JSON.stringify({
        nextPos: cardSeq + 1,
        estTimes: true,
        activeDecks: [deckId],
        sortType: 'noteFld',
        timeLim: 0,
        sortBackwards: false,
        addToCreation: true,
        curDeck: deckId,
        newBury: true,
        newSpread: 0,
        dueCounts: true,
        curModel: String(basicModelId),
        collapseTime: 1200,
    });

    const dconfJson = JSON.stringify({
        '1': {
            id: 1,
            name: 'Default',
            new: {
                delays: [1, 10],
                ints: [1, 4, 7],
                initialFactor: 2500,
                separate: true,
                order: 1,
                perDay: 20,
                bury: false,
            },
            rev: {
                perDay: 200,
                ease4: 1.3,
                fuzz: 0.05,
                minSpace: 1,
                ivlFct: 1,
                maxIvl: 36500,
                bury: false,
                hardFactor: 1.2,
            },
            lapse: {
                delays: [10],
                mult: 0,
                minInt: 1,
                leechFails: 8,
                leechAction: 0,
            },
            maxTaken: 60,
            timer: 0,
            autoplay: true,
            replayq: true,
            mod: 0,
            usn: 0,
        },
    });

    const colRow: TableRow = {
        rowid: BigInt(1),
        values: [
            null, // id INTEGER PRIMARY KEY
            crtSec,
            BigInt(baseMs),
            BigInt(baseMs),
            11,
            0,
            0,
            0,
            confJson,
            modelsJson,
            decksJson,
            dconfJson,
            '{}',
        ],
    };

    const alloc = new SqlitePageAllocator();

    const colRoot = writeTableBTree(alloc, [colRow]);
    const notesRoot = writeTableBTree(alloc, noteRows);
    const cardsRoot = writeTableBTree(alloc, cardRows);
    const revlogRoot = writeTableBTree(alloc, []);
    const gravesRoot = writeTableBTree(alloc, []);

    const ixNotesUsnRoot = writeIndexBTree(alloc, ixNotesUsn);
    const ixCardsUsnRoot = writeIndexBTree(alloc, ixCardsUsn);
    const ixRevlogUsnRoot = writeIndexBTree(alloc, []);
    const ixCardsNidRoot = writeIndexBTree(alloc, ixCardsNid);
    const ixCardsSchedRoot = writeIndexBTree(alloc, ixCardsSched);
    const ixNotesCsumRoot = writeIndexBTree(alloc, ixNotesCsum);

    const schemaRows: TableRow[] = [
        {
            rowid: BigInt(1),
            values: [
                'table',
                'col',
                'col',
                colRoot,
                'CREATE TABLE col ( id integer primary key, crt integer not null, mod integer not null, scm integer not null, ver integer not null, dty integer not null, usn integer not null, ls integer not null, conf text not null, models text not null, decks text not null, dconf text not null, tags text not null )',
            ],
        },
        {
            rowid: BigInt(2),
            values: [
                'table',
                'notes',
                'notes',
                notesRoot,
                'CREATE TABLE notes ( id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null, flds text not null, sfld integer not null, csum integer not null, flags integer not null, data text not null )',
            ],
        },
        {
            rowid: BigInt(3),
            values: [
                'table',
                'cards',
                'cards',
                cardsRoot,
                'CREATE TABLE cards ( id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer not null, type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null, lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null )',
            ],
        },
        {
            rowid: BigInt(4),
            values: [
                'table',
                'revlog',
                'revlog',
                revlogRoot,
                'CREATE TABLE revlog ( id integer primary key, cid integer not null, usn integer not null, ease integer not null, ivl integer not null, lastIvl integer not null, factor integer not null, time integer not null, type integer not null )',
            ],
        },
        {
            rowid: BigInt(5),
            values: [
                'table',
                'graves',
                'graves',
                gravesRoot,
                'CREATE TABLE graves ( usn integer not null, oid integer not null, type integer not null )',
            ],
        },
        {
            rowid: BigInt(6),
            values: [
                'index',
                'ix_notes_usn',
                'notes',
                ixNotesUsnRoot,
                'CREATE INDEX ix_notes_usn on notes (usn)',
            ],
        },
        {
            rowid: BigInt(7),
            values: [
                'index',
                'ix_cards_usn',
                'cards',
                ixCardsUsnRoot,
                'CREATE INDEX ix_cards_usn on cards (usn)',
            ],
        },
        {
            rowid: BigInt(8),
            values: [
                'index',
                'ix_revlog_usn',
                'revlog',
                ixRevlogUsnRoot,
                'CREATE INDEX ix_revlog_usn on revlog (usn)',
            ],
        },
        {
            rowid: BigInt(9),
            values: [
                'index',
                'ix_cards_nid',
                'cards',
                ixCardsNidRoot,
                'CREATE INDEX ix_cards_nid on cards (nid)',
            ],
        },
        {
            rowid: BigInt(10),
            values: [
                'index',
                'ix_cards_sched',
                'cards',
                ixCardsSchedRoot,
                'CREATE INDEX ix_cards_sched on cards (did, queue, due)',
            ],
        },
        {
            rowid: BigInt(11),
            values: [
                'index',
                'ix_notes_csum',
                'notes',
                ixNotesCsumRoot,
                'CREATE INDEX ix_notes_csum on notes (csum)',
            ],
        },
    ];

    writeTableBTree(alloc, schemaRows, {
        pageNo: 1,
        buf: alloc.getPage1(),
        hdrOffset: 100,
    });

    const sqliteBytes = alloc.toUint8Array();
    const mediaBytes = UTF8_ENCODER.encode('{}');

    return buildZipStore([
        { name: 'collection.anki2', data: sqliteBytes },
        { name: 'media', data: mediaBytes },
    ]);
}
