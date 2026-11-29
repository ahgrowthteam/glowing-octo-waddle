import { SqlitePageAllocator, writeTableBTree, type TableRow } from '@/lib/tools/anki';
import type { NormalizedFlashcard } from '@/lib/tools/m4-normalize';

/**
 * M4 Export Utilities (zero external dependencies, SSR-safe):
 * - RFC 4180 CSV export (`buildFlashcardsCsv`)
 * - Anki plain-text TSV export (`buildAnkiTxt`)
 * - Genuine Anki `.apkg` archive (`buildFlashcardsApkg`): pure-TS STORE ZIP + genuine SQLite3 `collection.anki2`
 * - CSP-safe isolated print sheet (`printHtmlDocument` / `triggerPrintSheet`)
 */

function neutralizeCsvFormula(value?: string | null): string {
    const raw = String(value ?? '');
    if (/^[ \t\r]*[=+\-@\t\r]/.test(raw)) {
        return `'${raw}`;
    }
    return raw;
}

function escapeCsvCell(value?: string | null): string {
    const clean = neutralizeCsvFormula(String(value ?? '')).replace(/\r\n/g, '\n');
    if (/[",\n\r]/.test(clean)) {
        return `"${clean.replace(/"/g, '""')}"`;
    }
    return clean;
}

export function buildFlashcardsCsv(cards: NormalizedFlashcard[]): string {
    const header = 'Front,Back,Type,Tag';
    const rows = cards.map((card) =>
        [
            escapeCsvCell(card.front),
            escapeCsvCell(card.back),
            escapeCsvCell(card.type),
            escapeCsvCell(card.tag || 'study'),
        ].join(',')
    );
    return [header, ...rows].join('\r\n') + '\r\n';
}

export function buildAnkiTxt(cards: NormalizedFlashcard[], deckTitle?: string): string {
    const sanitizeTabField = (val?: string | null) =>
        String(val ?? '')
            .replace(/\t+/g, ' ')
            .replace(/\r?\n+/g, ' ')
            .trim();

    const header = ['#separator:tab', '#html:false', '#tags column:3'];
    if (deckTitle && deckTitle.trim()) {
        header.push(`#deck:${sanitizeTabField(deckTitle)}`);
    }

    const lines = cards.map((card) => {
        const front = sanitizeTabField(card.front);
        const back = sanitizeTabField(card.back);
        const tag = sanitizeTabField(card.tag || 'study').replace(/\s+/g, '_');
        return `${front}\t${back}\t${tag}`;
    });

    return [...header, ...lines].join('\n') + '\n';
}

// ── Pure-TS IEEE 802.3 CRC-32 & STORE ZIP (Method 0) ─────────────────────────

const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
        let c = i;
        for (let k = 0; k < 8; k += 1) {
            c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

function crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
        crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryInput {
    name: string;
    data: Uint8Array;
}

function buildStoreZip(entries: ZipEntryInput[]): Uint8Array {
    const encoder = new TextEncoder();
    const now = new Date();
    const dosTime =
        ((now.getHours() & 0x1f) << 11) |
        ((now.getMinutes() & 0x3f) << 5) |
        ((now.getSeconds() >> 1) & 0x1f);
    const dosDate =
        (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
        (((now.getMonth() + 1) & 0x0f) << 5) |
        (now.getDate() & 0x1f);

    const localChunks: Uint8Array[] = [];
    const centralChunks: Uint8Array[] = [];
    let offset = 0;

    for (const entry of entries) {
        const nameBytes = encoder.encode(entry.name);
        const checksum = crc32(entry.data);
        const size = entry.data.length;

        // Local file header (30 bytes + filename)
        const local = new Uint8Array(30 + nameBytes.length);
        const ldv = new DataView(local.buffer);
        ldv.setUint32(0, 0x04034b50, true); // PK\x03\x04
        ldv.setUint16(4, 20, true); // version needed: 2.0
        ldv.setUint16(6, 0x0800, true); // UTF-8 filename flag
        ldv.setUint16(8, 0, true); // compression method: 0 (STORE)
        ldv.setUint16(10, dosTime, true);
        ldv.setUint16(12, dosDate, true);
        ldv.setUint32(14, checksum, true);
        ldv.setUint32(18, size, true);
        ldv.setUint32(22, size, true);
        ldv.setUint16(26, nameBytes.length, true);
        ldv.setUint16(28, 0, true);
        local.set(nameBytes, 30);

        localChunks.push(local, entry.data);

        // Central directory header (46 bytes + filename)
        const central = new Uint8Array(46 + nameBytes.length);
        const cdv = new DataView(central.buffer);
        cdv.setUint32(0, 0x02014b50, true);
        cdv.setUint16(4, 20, true); // version made by
        cdv.setUint16(6, 20, true); // version needed
        cdv.setUint16(8, 0x0800, true); // UTF-8
        cdv.setUint16(10, 0, true); // STORE
        cdv.setUint16(12, dosTime, true);
        cdv.setUint16(14, dosDate, true);
        cdv.setUint32(16, checksum, true);
        cdv.setUint32(20, size, true);
        cdv.setUint32(24, size, true);
        cdv.setUint16(28, nameBytes.length, true);
        cdv.setUint16(30, 0, true);
        cdv.setUint16(32, 0, true);
        cdv.setUint16(34, 0, true);
        cdv.setUint16(36, 0, true);
        cdv.setUint32(38, 0, true);
        cdv.setUint32(42, offset, true);
        central.set(nameBytes, 46);
        centralChunks.push(central);

        offset += local.length + size;
    }

    const centralDirSize = centralChunks.reduce((sum, c) => sum + c.length, 0);
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(4, 0, true);
    edv.setUint16(6, 0, true);
    edv.setUint16(8, entries.length, true);
    edv.setUint16(10, entries.length, true);
    edv.setUint32(12, centralDirSize, true);
    edv.setUint32(16, offset, true);
    edv.setUint16(20, 0, true);

    const totalLen = offset + centralDirSize + eocd.length;
    const result = new Uint8Array(totalLen);
    let cursor = 0;
    for (const c of localChunks) {
        result.set(c, cursor);
        cursor += c.length;
    }
    for (const c of centralChunks) {
        result.set(c, cursor);
        cursor += c.length;
    }
    result.set(eocd, cursor);
    return result;
}

// ── Pure-TS SQLite3 Database Binary Builder (via overflow-capable B-tree writer) ──

const utf8Encoder = new TextEncoder();

function ankiFieldChecksum(firstField: string): number {
    // Simplified deterministic 32-bit positive integer checksum for sfld/csum
    let hash = 0;
    for (let i = 0; i < firstField.length; i += 1) {
        hash = (hash * 31 + firstField.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function makeAnkiGuid(seed: number): string {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-./:;<=>?@[]^_`{|}~';
    let out = '';
    let n = seed >>> 0;
    for (let i = 0; i < 10; i += 1) {
        out += chars[n % chars.length];
        n = Math.floor(n / 13) + (i + 7) * 977;
    }
    return out;
}

export function buildAnkiCollectionSqlite(
    cards: NormalizedFlashcard[],
    deckTitle: string
): Uint8Array {
    const nowSec = Math.floor(Date.now() / 1000);
    const nowMs = Date.now();
    const deckId = 1700000000001;
    const basicModelId = 1700000000101;
    const clozeModelId = 1700000000102;

    const confJson = JSON.stringify({
        nextPos: cards.length + 1,
        estTimes: true,
        activeDecks: [deckId],
        sortType: 'noteFld',
        timeLim: 0,
        sortBackwards: false,
        addToCur: true,
        curDeck: deckId,
        newBury: true,
        newSpread: 0,
        dueCounts: true,
        curModel: String(basicModelId),
        collapseTime: 1200,
    });

    const modelsJson = JSON.stringify({
        [basicModelId]: {
            id: basicModelId,
            name: 'Basic',
            type: 0,
            mod: nowSec,
            usn: -1,
            sortf: 0,
            did: deckId,
            tmpls: [
                {
                    name: 'Card 1',
                    ord: 0,
                    qfmt: '{{Front}}',
                    afmt: '{{FrontSide}}<hr id=answer>{{Back}}',
                    bqfmt: '',
                    bafmt: '',
                    did: null,
                },
            ],
            flds: [
                { name: 'Front', ord: 0, sticky: false, rtl: false, font: 'Arial', size: 20 },
                { name: 'Back', ord: 1, sticky: false, rtl: false, font: 'Arial', size: 20 },
            ],
            css: '.card { font-family: arial; font-size: 20px; text-align: center; color: black; background-color: white; }',
            latexPre: '',
            latexPost: '',
        },
        [clozeModelId]: {
            id: clozeModelId,
            name: 'Cloze',
            type: 1,
            mod: nowSec,
            usn: -1,
            sortf: 0,
            did: deckId,
            tmpls: [
                {
                    name: 'Cloze',
                    ord: 0,
                    qfmt: '{{cloze:Text}}',
                    afmt: '{{cloze:Text}}<br>{{Back Extra}}',
                    bqfmt: '',
                    bafmt: '',
                    did: null,
                },
            ],
            flds: [
                { name: 'Text', ord: 0, sticky: false, rtl: false, font: 'Arial', size: 20 },
                { name: 'Back Extra', ord: 1, sticky: false, rtl: false, font: 'Arial', size: 20 },
            ],
            css: '.card { font-family: arial; font-size: 20px; text-align: center; color: black; background-color: white; } .cloze { font-weight: bold; color: blue; }',
            latexPre: '',
            latexPost: '',
        },
    });

    const decksJson = JSON.stringify({
        1: {
            id: 1,
            name: 'Default',
            mod: nowSec,
            usn: -1,
            lrnToday: [0, 0],
            revToday: [0, 0],
            newToday: [0, 0],
            timeToday: [0, 0],
            collapsed: false,
            desc: '',
            dyn: 0,
            conf: 1,
            extendNew: 10,
            extendRev: 50,
        },
        [deckId]: {
            id: deckId,
            name: deckTitle || 'ExamGhost AI Flashcards',
            mod: nowSec,
            usn: -1,
            lrnToday: [0, 0],
            revToday: [0, 0],
            newToday: [0, 0],
            timeToday: [0, 0],
            collapsed: false,
            desc: 'Generated by ExamGhost AI Flashcard Generator',
            dyn: 0,
            conf: 1,
            extendNew: 10,
            extendRev: 50,
        },
    });

    const dconfJson = JSON.stringify({
        1: {
            id: 1,
            name: 'Default',
            mod: 0,
            usn: 0,
            maxTaken: 60,
            autoplay: true,
            timer: 0,
            replayq: true,
            new: { bury: true, delays: [1, 10], initialFactor: 2500, ints: [1, 4, 7], order: 1, perDay: 20 },
            rev: { bury: true, ease4: 1.3, fuzz: 0.05, ivlFct: 1, maxIvl: 36500, minSpace: 1, perDay: 200 },
            lapse: { delays: [10], leechAction: 0, leechFails: 8, minInt: 1, mult: 0 },
        },
    });

    const colRow: TableRow = {
        rowid: BigInt(1),
        values: [
            null, // id INTEGER PRIMARY KEY -> rowid
            nowSec,
            nowMs,
            nowMs,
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

    const noteRows: TableRow[] = [];
    const cardRows: TableRow[] = [];

    cards.forEach((card, idx) => {
        const nid = nowMs + idx + 1;
        const cid = nowMs + 10_000 + idx + 1;
        const cleanFront = String(card.front ?? '').replace(/\u001f/g, '');
        const cleanBack = String(card.back ?? '').replace(/\u001f/g, '');
        const isCloze = card.type === 'cloze' || /\{\{c\d+::/.test(cleanFront);
        const mid = isCloze ? clozeModelId : basicModelId;
        const cleanTag = String(card.tag || 'study').replace(/[\u001f\s]+/g, '_');
        const tagsCol = ` ${cleanTag} `;
        const flds = `${cleanFront}\x1f${cleanBack}`;

        noteRows.push({
            rowid: BigInt(nid),
            values: [
                null,
                makeAnkiGuid(nid + idx * 31),
                mid,
                nowSec,
                -1,
                tagsCol,
                flds,
                cleanFront.slice(0, 64),
                ankiFieldChecksum(cleanFront),
                0,
                '',
            ],
        });

        cardRows.push({
            rowid: BigInt(cid),
            values: [
                null,
                nid,
                deckId,
                0,
                nowSec,
                -1,
                0,
                0,
                idx + 1,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                '',
            ],
        });
    });

    const alloc = new SqlitePageAllocator();
    const colRoot = writeTableBTree(alloc, [colRow]);
    const notesRoot = writeTableBTree(alloc, noteRows);
    const cardsRoot = writeTableBTree(alloc, cardRows);
    const revlogRoot = writeTableBTree(alloc, []);
    const grpsRoot = writeTableBTree(alloc, []);
    const gravesRoot = writeTableBTree(alloc, []);

    const schemaEntries: { name: string; rootPage: number; sql: string }[] = [
        {
            name: 'col',
            rootPage: colRoot,
            sql: 'CREATE TABLE col (id integer primary key, crt integer not null, mod integer not null, scm integer not null, ver integer not null, dty integer not null, usn integer not null, ls integer not null, conf text not null, models text not null, decks text not null, dconf text not null, tags text not null)',
        },
        {
            name: 'notes',
            rootPage: notesRoot,
            sql: 'CREATE TABLE notes (id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null, flds text not null, sfld text not null, csum integer not null, flags integer not null, data text not null)',
        },
        {
            name: 'cards',
            rootPage: cardsRoot,
            sql: 'CREATE TABLE cards (id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer not null, type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null, lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null)',
        },
        {
            name: 'revlog',
            rootPage: revlogRoot,
            sql: 'CREATE TABLE revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null, ivl integer not null, lastIvl integer not null, factor integer not null, time integer not null, type integer not null)',
        },
        {
            name: 'grps',
            rootPage: grpsRoot,
            sql: 'CREATE TABLE grps (id integer primary key, name text not null)',
        },
        {
            name: 'graves',
            rootPage: gravesRoot,
            sql: 'CREATE TABLE graves (usn integer not null, oid integer not null, type integer not null)',
        },
    ];

    const schemaRows: TableRow[] = schemaEntries.map((entry, idx) => ({
        rowid: BigInt(idx + 1),
        values: ['table', entry.name, entry.name, entry.rootPage, entry.sql],
    }));

    writeTableBTree(alloc, schemaRows, {
        pageNo: 1,
        buf: alloc.getPage1(),
        hdrOffset: 100,
    });

    return alloc.toUint8Array();
}

export function buildFlashcardsApkg(
    cards: NormalizedFlashcard[],
    deckTitle = 'ExamGhost AI Flashcards'
): Uint8Array {
    const mediaBytes = utf8Encoder.encode('{}');
    const sqliteBytes = buildAnkiCollectionSqlite(cards, deckTitle);
    return buildStoreZip([
        { name: 'media', data: mediaBytes },
        { name: 'collection.anki2', data: sqliteBytes },
    ]);
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadBinaryFile(
    filename: string,
    bytes: Uint8Array,
    mimeType = 'application/octet-stream'
): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function escapeHtml(raw: string): string {
    return raw
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const PRINT_STYLESHEET = `
@page {
    size: letter;
    margin: 0.5in;
}
* {
    box-sizing: border-box;
}
body {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    color: #101114;
    background: #ffffff;
    font-size: 11pt;
    line-height: 1.45;
}
.sheet-header {
    border-bottom: 2px solid #101114;
    padding-bottom: 8px;
    margin-bottom: 14px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
}
.sheet-title {
    margin: 0;
    font-size: 16pt;
    font-weight: 700;
}
.sheet-meta {
    font-size: 8.5pt;
    color: #5e626b;
}
.cornell-grid {
    display: grid;
    grid-template-columns: 30% 70%;
    border: 1.5px solid #101114;
}
.cornell-cues {
    border-right: 1.5px solid #101114;
    padding: 12px;
    background: #faf8f5;
}
.cornell-notes {
    padding: 12px 14px;
}
.cornell-summary {
    grid-column: 1 / -1;
    border-top: 1.5px solid #101114;
    padding: 10px 12px;
    background: #f3efe8;
}
.cheat-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    align-items: start;
}
.card-box {
    border: 1px solid #d4d4d8;
    border-radius: 6px;
    padding: 10px 12px;
    break-inside: avoid;
    page-break-inside: avoid;
    margin-bottom: 10px;
}
.card-box h2, .card-box h3 {
    margin: 0 0 6px;
    font-size: 11pt;
    font-weight: 700;
    color: #101114;
}
.mono-formula {
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 9.5pt;
    background: #f3efe8;
    padding: 4px 6px;
    border-radius: 4px;
    display: inline-block;
    margin: 2px 0;
    word-break: break-word;
}
ul, ol {
    margin: 4px 0 0;
    padding-left: 18px;
}
li {
    margin-bottom: 4px;
}
.flashcard-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
}
.traps-box {
    margin-top: 12px;
    border: 1px solid #d97706;
    background: #fffbeb;
    border-radius: 6px;
    padding: 10px 12px;
    break-inside: avoid;
}
@media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
`;

export function printHtmlDocument(title: string, bodyHtml: string): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const htmlDoc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>${PRINT_STYLESHEET}</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;

    try {
        const iframe = document.createElement('iframe');
        iframe.setAttribute('aria-hidden', 'true');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        iframe.style.opacity = '0';
        iframe.style.pointerEvents = 'none';
        iframe.srcdoc = htmlDoc;

        let printed = false;
        const cleanup = () => {
            setTimeout(() => {
                if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
            }, 1500);
        };

        const runPrint = () => {
            if (printed) return;
            printed = true;
            try {
                const win = iframe.contentWindow;
                if (win && typeof win.print === 'function') {
                    win.focus();
                    win.print();
                    cleanup();
                    return;
                }
            } catch {
                // Fall back to window.print below
            }
            cleanup();
            if (typeof window.print === 'function') {
                window.print();
            }
        };

        iframe.onload = runPrint;
        document.body.appendChild(iframe);
        // Safety timeout in case onload does not fire under headless/sandboxed environments
        setTimeout(runPrint, 250);
    } catch {
        if (typeof window.print === 'function') {
            window.print();
        }
    }
}

export function triggerPrintSheet(options?: { title?: string; bodyHtml?: string }): void {
    if (typeof window === 'undefined') return;
    if (options?.bodyHtml) {
        printHtmlDocument(options.title ?? 'ExamGhost Study Sheet', options.bodyHtml);
        return;
    }
    if (typeof window.print === 'function') {
        window.print();
    }
}
