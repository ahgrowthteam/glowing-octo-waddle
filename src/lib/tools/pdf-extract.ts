/**
 * Zero-dependency, CSP-safe, client-side PDF text extractor.
 * Extracts up to `maxPages` (default 10) and `maxChars` (default 8,000)
 * using browser native DecompressionStream('deflate') with zero blob: workers.
 */

export interface PdfExtractOptions {
    maxPages?: number;
    maxChars?: number;
}

export interface PdfExtractResult {
    ok: boolean;
    text: string;
    pageCount: number;
    pagesExtracted: number;
    truncated: boolean;
    error?: string;
}

const DEFAULT_MAX_PAGES = 10;
const DEFAULT_MAX_CHARS = 8_000;
const MAX_PDF_FILE_BYTES = 20 * 1024 * 1024;
const MAX_INFLATED_STREAM_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL_INFLATED_BYTES = 24 * 1024 * 1024;

function bytesToLatin1(bytes: Uint8Array): string {
    const CHUNK = 32_768;
    const parts: string[] = [];
    for (let i = 0; i < bytes.length; i += CHUNK) {
        const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.length));
        parts.push(String.fromCharCode(...slice));
    }
    return parts.join('');
}

async function inflateBytes(
    compressed: Uint8Array,
    maxBytes: number = MAX_INFLATED_STREAM_BYTES
): Promise<Uint8Array | null> {
    if (typeof DecompressionStream === 'undefined') {
        return null;
    }
    const encodings: ('deflate' | 'deflate-raw')[] = ['deflate', 'deflate-raw'];
    for (const encoding of encodings) {
        try {
            const ds = new DecompressionStream(encoding);
            const copy = new Uint8Array(compressed.byteLength);
            copy.set(compressed);
            const stream = new Blob([copy]).stream().pipeThrough(ds);
            const reader = stream.getReader();
            const chunks: Uint8Array[] = [];
            let totalBytes = 0;
            let exceeded = false;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value && value.byteLength > 0) {
                    totalBytes += value.byteLength;
                    if (totalBytes > maxBytes) {
                        exceeded = true;
                        await reader.cancel().catch(() => undefined);
                        break;
                    }
                    chunks.push(value);
                }
            }

            if (exceeded) {
                return null;
            }

            const out = new Uint8Array(totalBytes);
            let offset = 0;
            for (const c of chunks) {
                out.set(c, offset);
                offset += c.byteLength;
            }
            return out;
        } catch {
            // Try next encoding
        }
    }
    return null;
}

function decodeAsciiHex(raw: Uint8Array): Uint8Array {
    const text = bytesToLatin1(raw).replace(/[^0-9A-Fa-f]/g, '');
    const padded = text.length % 2 === 1 ? `${text}0` : text;
    const out = new Uint8Array(padded.length / 2);
    for (let i = 0; i < out.length; i += 1) {
        out[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
}

function decodePdfLiteralString(content: string): string {
    let out = '';
    for (let i = 0; i < content.length; i += 1) {
        const ch = content[i];
        if (ch !== '\\') {
            out += ch;
            continue;
        }
        i += 1;
        if (i >= content.length) break;
        const next = content[i];
        if (next === 'n') out += '\n';
        else if (next === 'r') out += '\r';
        else if (next === 't') out += '\t';
        else if (next === 'b') out += '\b';
        else if (next === 'f') out += '\f';
        else if (next === '(' || next === ')' || next === '\\') out += next;
        else if (next === '\r') {
            if (content[i + 1] === '\n') i += 1;
        } else if (next === '\n') {
            // Line continuation
        } else if (next >= '0' && next <= '7') {
            let oct = next;
            if (i + 1 < content.length && content[i + 1] >= '0' && content[i + 1] <= '7') {
                oct += content[++i];
                if (i + 1 < content.length && content[i + 1] >= '0' && content[i + 1] <= '7') {
                    oct += content[++i];
                }
            }
            out += String.fromCharCode(parseInt(oct, 8));
        } else {
            out += next;
        }
    }
    return out;
}

const WIN_ANSI_HIGH: Record<number, string> = {
    0x80: '\u20AC',
    0x82: '\u201A',
    0x83: '\u0192',
    0x84: '\u201E',
    0x85: '\u2026',
    0x86: '\u2020',
    0x87: '\u2021',
    0x88: '\u02C6',
    0x89: '\u2030',
    0x8a: '\u0160',
    0x8b: '\u2039',
    0x8c: '\u0152',
    0x8e: '\u017D',
    0x91: '\u2018',
    0x92: '\u2019',
    0x93: '\u201C',
    0x94: '\u201D',
    0x95: '\u2022',
    0x96: '\u2013',
    0x97: '\u2014',
    0x98: '\u02DC',
    0x99: '\u2122',
    0x9a: '\u0161',
    0x9b: '\u203A',
    0x9c: '\u0153',
    0x9e: '\u017E',
    0x9f: '\u0178',
};

function decodePdfByteString(raw: string): string {
    let out = '';
    for (let i = 0; i < raw.length; i += 1) {
        const code = raw.charCodeAt(i);
        if (code >= 0x80 && code <= 0x9f && WIN_ANSI_HIGH[code]) {
            out += WIN_ANSI_HIGH[code];
        } else {
            out += raw[i];
        }
    }
    return out;
}

function decodePdfHexString(hexInner: string): string {
    const clean = hexInner.replace(/\s+/g, '');
    if (!clean) return '';
    const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
    const bytes: number[] = [];
    for (let i = 0; i < padded.length; i += 2) {
        const v = parseInt(padded.slice(i, i + 2), 16);
        if (Number.isFinite(v)) bytes.push(v);
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        // UTF-16BE with BOM
        let out = '';
        for (let i = 2; i + 1 < bytes.length; i += 2) {
            const unit = (bytes[i] << 8) | bytes[i + 1];
            out += String.fromCharCode(unit);
        }
        return out;
    }
    let latin = '';
    for (const b of bytes) {
        if (b >= 32 || b === 9 || b === 10 || b === 13) {
            latin += WIN_ANSI_HIGH[b] ?? String.fromCharCode(b);
        }
    }
    return latin;
}

interface TextToken {
    kind: 'str' | 'num' | 'op' | 'arr-start' | 'arr-end';
    value: string;
}

function tokenizeBtBlock(block: string): TextToken[] {
    const tokens: TextToken[] = [];
    let i = 0;
    const len = block.length;

    while (i < len) {
        const ch = block[i];
        if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\0') {
            i += 1;
            continue;
        }
        if (ch === '%') {
            while (i < len && block[i] !== '\n' && block[i] !== '\r') i += 1;
            continue;
        }
        if (ch === '(') {
            let depth = 1;
            let raw = '';
            i += 1;
            while (i < len && depth > 0) {
                const c = block[i];
                if (c === '\\' && i + 1 < len) {
                    raw += c + block[i + 1];
                    i += 2;
                    continue;
                }
                if (c === '(') depth += 1;
                else if (c === ')') {
                    depth -= 1;
                    if (depth === 0) {
                        i += 1;
                        break;
                    }
                }
                raw += c;
                i += 1;
            }
            tokens.push({ kind: 'str', value: decodePdfByteString(decodePdfLiteralString(raw)) });
            continue;
        }
        if (ch === '<' && block[i + 1] !== '<') {
            i += 1;
            const start = i;
            while (i < len && block[i] !== '>') i += 1;
            const hexInner = block.slice(start, i);
            if (i < len && block[i] === '>') i += 1;
            tokens.push({ kind: 'str', value: decodePdfHexString(hexInner) });
            continue;
        }
        if (ch === '<' && block[i + 1] === '<') {
            i += 2;
            continue;
        }
        if (ch === '>' && block[i + 1] === '>') {
            i += 2;
            continue;
        }
        if (ch === '[') {
            tokens.push({ kind: 'arr-start', value: '[' });
            i += 1;
            continue;
        }
        if (ch === ']') {
            tokens.push({ kind: 'arr-end', value: ']' });
            i += 1;
            continue;
        }
        if (ch === '/' || ch === '{' || ch === '}') {
            i += 1;
            while (i < len && !/[\s()<>[\]{}/%]/.test(block[i])) i += 1;
            continue;
        }
        if (ch === '\'' || ch === '"') {
            tokens.push({ kind: 'op', value: ch });
            i += 1;
            continue;
        }
        const start = i;
        while (i < len && !/[\s()<>[\]{}/%]/.test(block[i])) i += 1;
        const word = block.slice(start, i);
        if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(word)) {
            tokens.push({ kind: 'num', value: word });
        } else {
            tokens.push({ kind: 'op', value: word });
        }
    }
    return tokens;
}

function extractBtBlocks(streamText: string): string[] {
    const blocks: string[] = [];
    const len = streamText.length;
    let i = 0;
    let inBt = false;
    let btStart = 0;

    while (i < len) {
        const ch = streamText[i];
        if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\0') {
            i += 1;
            continue;
        }
        if (ch === '%') {
            while (i < len && streamText[i] !== '\n' && streamText[i] !== '\r') i += 1;
            continue;
        }
        if (ch === '(') {
            let depth = 1;
            i += 1;
            while (i < len && depth > 0) {
                const c = streamText[i];
                if (c === '\\' && i + 1 < len) {
                    i += 2;
                    continue;
                }
                if (c === '(') depth += 1;
                else if (c === ')') depth -= 1;
                i += 1;
            }
            continue;
        }
        if (ch === '<' && streamText[i + 1] === '<') {
            i += 2;
            continue;
        }
        if (ch === '<') {
            i += 1;
            while (i < len && streamText[i] !== '>') i += 1;
            if (i < len && streamText[i] === '>') i += 1;
            continue;
        }
        if (ch === '>' && streamText[i + 1] === '>') {
            i += 2;
            continue;
        }
        if (ch === '[' || ch === ']' || ch === '{' || ch === '}' || ch === '\'' || ch === '"') {
            i += 1;
            continue;
        }
        if (ch === '/') {
            i += 1;
            while (i < len && !/[\s()<>[\]{}/%]/.test(streamText[i])) i += 1;
            continue;
        }

        const wordStart = i;
        while (i < len && !/[\s()<>[\]{}/%]/.test(streamText[i])) i += 1;
        const word = streamText.slice(wordStart, i);

        if (!inBt && word === 'BT') {
            inBt = true;
            btStart = i;
        } else if (inBt && word === 'ET') {
            blocks.push(streamText.slice(btStart, wordStart));
            inBt = false;
        }
    }

    if (inBt && btStart < len) {
        blocks.push(streamText.slice(btStart));
    }

    return blocks;
}

export function extractTextFromContentStream(streamText: string): string {
    const outChunks: string[] = [];
    const blocks = extractBtBlocks(streamText);

    for (const block of blocks) {
        const tokens = tokenizeBtBlock(block);
        const stack: (string | number | (string | number)[])[] = [];
        let inArray = false;
        let currentArr: (string | number)[] = [];

        for (const tok of tokens) {
            if (tok.kind === 'arr-start') {
                inArray = true;
                currentArr = [];
                continue;
            }
            if (tok.kind === 'arr-end') {
                inArray = false;
                stack.push(currentArr);
                continue;
            }
            if (tok.kind === 'str') {
                if (inArray) currentArr.push(tok.value);
                else stack.push(tok.value);
                continue;
            }
            if (tok.kind === 'num') {
                const n = Number(tok.value);
                if (inArray) currentArr.push(n);
                else stack.push(n);
                continue;
            }

            const op = tok.value;
            if (op === 'Tj') {
                const top = stack.pop();
                if (typeof top === 'string') outChunks.push(top);
                stack.length = 0;
            } else if (op === 'TJ') {
                const top = stack.pop();
                if (Array.isArray(top)) {
                    for (const item of top) {
                        if (typeof item === 'string') {
                            outChunks.push(item);
                        } else if (typeof item === 'number' && item < -120) {
                            outChunks.push(' ');
                        }
                    }
                }
                stack.length = 0;
            } else if (op === '\'' || op === '"') {
                const top = stack.pop();
                outChunks.push('\n');
                if (typeof top === 'string') outChunks.push(top);
                stack.length = 0;
            } else if (op === 'T*') {
                outChunks.push('\n');
                stack.length = 0;
            } else if (op === 'Td' || op === 'TD') {
                const ty = Number(stack.pop() ?? 0);
                const tx = Number(stack.pop() ?? 0);
                if (Math.abs(ty) > 0.1) outChunks.push('\n');
                else if (Math.abs(tx) > 1) outChunks.push(' ');
                stack.length = 0;
            } else if (op === 'Tm') {
                outChunks.push('\n');
                stack.length = 0;
            } else {
                stack.length = 0;
            }
        }
        outChunks.push('\n');
    }

    return outChunks.join('');
}

interface PdfObjectEntry {
    key: string;
    body: string;
    bodyStart: number;
    bodyEnd: number;
}

function findObjEndSkippingStream(latinText: string, bodyStart: number): number {
    const len = latinText.length;
    let i = bodyStart;

    while (i < len) {
        const ch = latinText[i];
        if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\0') {
            i += 1;
            continue;
        }
        if (ch === '%') {
            while (i < len && latinText[i] !== '\n' && latinText[i] !== '\r') i += 1;
            continue;
        }
        if (ch === '(') {
            let depth = 1;
            i += 1;
            while (i < len && depth > 0) {
                const c = latinText[i];
                if (c === '\\' && i + 1 < len) {
                    i += 2;
                    continue;
                }
                if (c === '(') depth += 1;
                else if (c === ')') depth -= 1;
                i += 1;
            }
            continue;
        }
        if (ch === '<' && latinText[i + 1] === '<') {
            i += 2;
            continue;
        }
        if (ch === '<') {
            i += 1;
            while (i < len && latinText[i] !== '>') i += 1;
            if (i < len && latinText[i] === '>') i += 1;
            continue;
        }
        if (ch === '>' && latinText[i + 1] === '>') {
            i += 2;
            continue;
        }
        if (ch === '[' || ch === ']' || ch === '{' || ch === '}') {
            i += 1;
            continue;
        }
        if (ch === '/') {
            i += 1;
            while (i < len && !/[\s()<>[\]{}/%]/.test(latinText[i])) i += 1;
            continue;
        }

        const wordStart = i;
        while (i < len && !/[\s()<>[\]{}/%]/.test(latinText[i])) i += 1;
        const word = latinText.slice(wordStart, i);

        if (word === 'endobj') {
            return wordStart;
        }

        if (word === 'stream' && i < len && (latinText[i] === '\r' || latinText[i] === '\n')) {
            let dataStart = i;
            if (latinText[dataStart] === '\r' && latinText[dataStart + 1] === '\n') {
                dataStart += 2;
            } else {
                dataStart += 1;
            }

            const dictSlice = latinText.slice(bodyStart, wordStart);
            const lengthMatch = dictSlice.match(/\/Length\s+(\d+)\b(?!\s+\d+\s+R)/);
            let endStreamIdx = -1;
            if (lengthMatch) {
                const declaredLen = Number(lengthMatch[1]);
                if (Number.isFinite(declaredLen) && declaredLen >= 0 && dataStart + declaredLen < len) {
                    const probe = latinText.indexOf('endstream', dataStart + declaredLen);
                    if (probe !== -1 && probe - (dataStart + declaredLen) <= 8) {
                        endStreamIdx = probe;
                    }
                }
            }
            if (endStreamIdx === -1) {
                endStreamIdx = latinText.indexOf('endstream', dataStart);
            }
            if (endStreamIdx !== -1) {
                return latinText.indexOf('endobj', endStreamIdx + 9);
            }
            return latinText.indexOf('endobj', dataStart);
        }
    }

    return -1;
}

function parsePdfObjects(latinText: string): Map<string, PdfObjectEntry> {
    const map = new Map<string, PdfObjectEntry>();
    const objStartRe = /(\d+)\s+(\d+)\s+obj\b/g;
    let m: RegExpExecArray | null;

    while ((m = objStartRe.exec(latinText)) !== null) {
        const key = `${m[1]} ${m[2]}`;
        const bodyStart = m.index + m[0].length;
        const endIdx = findObjEndSkippingStream(latinText, bodyStart);
        if (endIdx === -1) continue;
        map.set(key, {
            key,
            body: latinText.slice(bodyStart, endIdx),
            bodyStart,
            bodyEnd: endIdx,
        });
        objStartRe.lastIndex = endIdx + 6;
    }
    return map;
}

function extractStreamSlicesFromEntry(
    entry: PdfObjectEntry,
    bytes: Uint8Array
): { dict: string; data: Uint8Array } | null {
    const streamMatch = entry.body.match(/\bstream(?:\r\n|\n|\r)/);
    if (!streamMatch || streamMatch.index === undefined) return null;

    const dict = entry.body.slice(0, streamMatch.index);
    const dataStart = entry.bodyStart + streamMatch.index + streamMatch[0].length;
    const endStreamRel = entry.body.lastIndexOf('endstream');
    if (endStreamRel === -1 || endStreamRel < streamMatch.index + streamMatch[0].length) {
        return null;
    }
    let dataEnd = entry.bodyStart + endStreamRel;
    if (dataEnd > dataStart && bytes[dataEnd - 1] === 0x0a) dataEnd -= 1;
    if (dataEnd > dataStart && bytes[dataEnd - 1] === 0x0d) dataEnd -= 1;

    return {
        dict,
        data: bytes.subarray(dataStart, dataEnd),
    };
}

function shouldSkipStreamDict(dict: string): boolean {
    if (/\/Subtype\s*\/(?:Image|XML|Type1C|CIDFontType0C|OpenType)\b/.test(dict)) return true;
    if (/\/Type\s*\/(?:Metadata|XRef|ObjStm)\b/.test(dict)) return true;
    if (/\/Length1\b/.test(dict) && !/\/BT\b/.test(dict)) return true;
    return false;
}

function parseContentsRefs(pageBody: string): string[] {
    const arrayMatch = pageBody.match(/\/Contents\s*\[([^\]]+)\]/);
    if (arrayMatch) {
        const refs: string[] = [];
        const refRe = /(\d+)\s+(\d+)\s+R\b/g;
        let rm: RegExpExecArray | null;
        while ((rm = refRe.exec(arrayMatch[1])) !== null) {
            refs.push(`${rm[1]} ${rm[2]}`);
        }
        return refs;
    }
    const singleMatch = pageBody.match(/\/Contents\s+(\d+)\s+(\d+)\s+R\b/);
    if (singleMatch) {
        return [`${singleMatch[1]} ${singleMatch[2]}`];
    }
    return [];
}

function hasEncryptEntry(latinText: string, objects: Map<string, PdfObjectEntry>): boolean {
    const tail = latinText.slice(Math.max(0, latinText.length - 4096));
    if (/\/Encrypt\s+(?:\d+\s+\d+\s+R|<<)/.test(tail)) return true;
    for (const entry of objects.values()) {
        const head = entry.body.slice(0, 600);
        if (/\/Filter\s*\/Standard\b/.test(head) && /\/V\s+\d+/.test(head)) return true;
    }
    return false;
}

function cleanExtractedText(raw: string): string {
    return raw
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
}

export async function extractTextFromPdfBytes(
    bytes: Uint8Array,
    options: PdfExtractOptions = {}
): Promise<PdfExtractResult> {
    if (bytes.byteLength > MAX_PDF_FILE_BYTES) {
        return {
            ok: false,
            text: '',
            pageCount: 0,
            pagesExtracted: 0,
            truncated: false,
            error: 'PDF file exceeds the 20 MB client-side limit. Please copy and paste your notes directly.',
        };
    }

    const maxPages = Math.max(1, Math.min(25, options.maxPages ?? DEFAULT_MAX_PAGES));
    const maxChars = Math.max(200, Math.min(20_000, options.maxChars ?? DEFAULT_MAX_CHARS));

    const headerProbe = bytesToLatin1(bytes.subarray(0, Math.min(1024, bytes.length)));
    if (!headerProbe.includes('%PDF-')) {
        return {
            ok: false,
            text: '',
            pageCount: 0,
            pagesExtracted: 0,
            truncated: false,
            error: 'Invalid PDF header. Select a valid .pdf file or paste your text directly.',
        };
    }

    const latinText = bytesToLatin1(bytes);
    const objects = parsePdfObjects(latinText);

    if (hasEncryptEntry(latinText, objects)) {
        return {
            ok: false,
            text: '',
            pageCount: 0,
            pagesExtracted: 0,
            truncated: false,
            error: 'This PDF is encrypted or password-protected. Please copy and paste the text directly.',
        };
    }

    const pageEntries: PdfObjectEntry[] = [];
    for (const entry of objects.values()) {
        const dictHead = entry.body.slice(0, 1200);
        if (/\/Type\s*\/Page\b/.test(dictHead) && !/\/Type\s*\/Pages\b/.test(dictHead)) {
            pageEntries.push(entry);
        }
    }

    const pageCount = pageEntries.length;
    const selectedStreamEntries: PdfObjectEntry[] = [];
    const seenKeys = new Set<string>();
    let pagesExtracted = 0;

    if (pageEntries.length > 0) {
        for (const page of pageEntries.slice(0, maxPages)) {
            const refs = parseContentsRefs(page.body);
            if (refs.length > 0) pagesExtracted += 1;
            for (const ref of refs) {
                const target = objects.get(ref);
                if (target && !seenKeys.has(ref)) {
                    seenKeys.add(ref);
                    selectedStreamEntries.push(target);
                }
            }
        }
    }

    // Fallback when page /Contents indirect references are inside compressed /ObjStm or non-standard
    if (selectedStreamEntries.length === 0) {
        let count = 0;
        for (const entry of objects.values()) {
            const slice = extractStreamSlicesFromEntry(entry, bytes);
            if (!slice) continue;
            if (shouldSkipStreamDict(slice.dict)) continue;
            selectedStreamEntries.push(entry);
            count += 1;
            if (count >= maxPages * 3) break;
        }
        pagesExtracted = pageCount > 0 ? Math.min(pageCount, maxPages) : Math.min(1, selectedStreamEntries.length);
    }

    const extractedParts: string[] = [];
    let totalExtractedChars = 0;
    let totalInflatedBytes = 0;

    for (const entry of selectedStreamEntries) {
        const slice = extractStreamSlicesFromEntry(entry, bytes);
        if (!slice) continue;
        if (shouldSkipStreamDict(slice.dict)) continue;

        let rawStreamBytes = slice.data;
        if (/\/Filter\s*(?:\[\s*)?\/ASCIIHexDecode\b/.test(slice.dict)) {
            rawStreamBytes = decodeAsciiHex(rawStreamBytes);
        }

        let decodedBytes: Uint8Array | null = rawStreamBytes;
        if (/\/Filter\s*(?:\[[^\]]*)?\/FlateDecode\b/.test(slice.dict)) {
            const remainingBudget = MAX_TOTAL_INFLATED_BYTES - totalInflatedBytes;
            if (remainingBudget <= 0) break;
            decodedBytes = await inflateBytes(
                rawStreamBytes,
                Math.min(MAX_INFLATED_STREAM_BYTES, remainingBudget)
            );
        }
        if (!decodedBytes) continue;
        totalInflatedBytes += decodedBytes.byteLength;
        if (totalInflatedBytes > MAX_TOTAL_INFLATED_BYTES) break;

        const streamStr = bytesToLatin1(decodedBytes);
        if (!streamStr.includes('BT')) continue;

        const textChunk = cleanExtractedText(extractTextFromContentStream(streamStr));
        if (textChunk) {
            extractedParts.push(textChunk);
            totalExtractedChars += textChunk.length;
            if (totalExtractedChars >= maxChars + 500) break;
        }
    }

    const combined = cleanExtractedText(extractedParts.join('\n\n'));
    const readableChars = (combined.match(/[A-Za-z0-9]/g) ?? []).length;

    if (readableChars < 20) {
        return {
            ok: false,
            text: '',
            pageCount,
            pagesExtracted,
            truncated: false,
            error: 'No readable text layer found in this PDF (it may be scanned images or use custom glyph encoding). Please paste your notes directly.',
        };
    }

    const truncated = combined.length > maxChars || pageCount > maxPages;
    const finalText = combined.length > maxChars ? combined.slice(0, maxChars).trimEnd() : combined;

    return {
        ok: true,
        text: finalText,
        pageCount: pageCount || pagesExtracted || 1,
        pagesExtracted: pagesExtracted || 1,
        truncated,
    };
}

export async function extractTextFromPdfFile(
    file: File,
    options: PdfExtractOptions = {}
): Promise<PdfExtractResult> {
    if (typeof window === 'undefined' || typeof File === 'undefined') {
        return {
            ok: false,
            text: '',
            pageCount: 0,
            pagesExtracted: 0,
            truncated: false,
            error: 'PDF extraction only runs in the browser.',
        };
    }

    const isPdfName = /\.pdf$/i.test(file.name);
    const isPdfMime = file.type === 'application/pdf' || file.type === '';
    if (!isPdfName && !isPdfMime) {
        return {
            ok: false,
            text: '',
            pageCount: 0,
            pagesExtracted: 0,
            truncated: false,
            error: 'Please select a .pdf file.',
        };
    }

    if (file.size > MAX_PDF_FILE_BYTES) {
        return {
            ok: false,
            text: '',
            pageCount: 0,
            pagesExtracted: 0,
            truncated: false,
            error: 'PDF file exceeds the 20 MB client-side limit. Please copy and paste your notes directly.',
        };
    }

    const buffer = await file.arrayBuffer();
    return extractTextFromPdfBytes(new Uint8Array(buffer), options);
}
