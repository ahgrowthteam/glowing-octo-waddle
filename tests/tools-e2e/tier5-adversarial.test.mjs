import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { buildMockAiResponse, buildMockAiResult } from './lib/ai-mocks.mjs';
import { launchBrowser } from './lib/cdp.mjs';
import { acquireBaseUrl, getRepoRoot, postJson, shouldRunCdp } from './lib/runner.mjs';
import { AI_TOOLS } from './lib/tools-registry.mjs';
import { loadTsModule } from './lib/ts-loader.mjs';

const repoRoot = getRepoRoot();

function extractZipStoreEntry(zipBytes, entryName) {
    const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
    let offset = 0;
    const decoder = new TextDecoder();
    while (offset + 30 <= zipBytes.length) {
        const sig = view.getUint32(offset, true);
        if (sig !== 0x04034b50) break;
        const method = view.getUint16(offset + 8, true);
        const compSize = view.getUint32(offset + 18, true);
        const nameLen = view.getUint16(offset + 26, true);
        const extraLen = view.getUint16(offset + 28, true);
        const name = decoder.decode(zipBytes.subarray(offset + 30, offset + 30 + nameLen));
        const dataStart = offset + 30 + nameLen + extraLen;
        const dataEnd = dataStart + compSize;
        assert.equal(method, 0, `Expected STORE (0) method in ZIP entry ${name}`);
        if (name === entryName) {
            return zipBytes.subarray(dataStart, dataEnd);
        }
        offset = dataEnd;
    }
    throw new Error(`ZIP entry "${entryName}" not found`);
}

function verifySqliteIntegrity(sqliteBytes, expectedNotesCount, expectedCardsCount) {
    const magic = new TextDecoder().decode(sqliteBytes.subarray(0, 16));
    assert.equal(magic, 'SQLite format 3\0', 'Missing SQLite format 3 header');

    const tmpDir = fs.mkdtempSync(path.join(repoRoot, '.next', 'tier5-sqlite-'));
    const dbPath = path.join(tmpDir, 'collection.anki2');
    try {
        fs.writeFileSync(dbPath, sqliteBytes);
        const out = execFileSync(
            'sqlite3',
            [dbPath, 'PRAGMA integrity_check; SELECT count(*) FROM notes; SELECT count(*) FROM cards;'],
            { encoding: 'utf8' }
        )
            .trim()
            .split(/\r?\n/);
        assert.equal(out[0], 'ok', `SQLite PRAGMA integrity_check failed: ${out.join(' | ')}`);
        assert.equal(Number(out[1]), expectedNotesCount, `Expected ${expectedNotesCount} notes, got ${out[1]}`);
        assert.equal(Number(out[2]), expectedCardsCount, `Expected ${expectedCardsCount} cards, got ${out[2]}`);
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
}

function readSqliteNotesFlds(sqliteBytes) {
    const tmpDir = fs.mkdtempSync(path.join(repoRoot, '.next', 'tier5-sqlite-flds-'));
    const dbPath = path.join(tmpDir, 'collection.anki2');
    try {
        fs.writeFileSync(dbPath, sqliteBytes);
        const out = execFileSync(
            'sqlite3',
            [dbPath, 'SELECT hex(flds) FROM notes ORDER BY id;'],
            { encoding: 'utf8' }
        )
            .trim()
            .split(/\r?\n/)
            .filter(Boolean);
        return out.map((hexStr) => Buffer.from(hexStr, 'hex').toString('utf8'));
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
}

let serverHandle;
let baseUrl;
let browser = null;

before(async () => {
    serverHandle = await acquireBaseUrl();
    baseUrl = serverHandle.baseUrl;
    if (shouldRunCdp()) {
        browser = await launchBrowser();
    }
});

after(async () => {
    if (browser) {
        await browser.close();
        browser = null;
    }
    if (serverHandle) {
        await serverHandle.stop();
        serverHandle = null;
    }
});

describe('Tier 5: White-Box Adversarial Regression & Hardening Tests', () => {
    test('T5.1 .apkg overflow pages / 1200+ bulk B-tree & CSV formula neutralization (m4-export.ts & anki.ts)', () => {
        const m4Export = loadTsModule('src/lib/tools/m4-export.ts');
        const anki = loadTsModule('src/lib/tools/anki.ts');

        // 1a. m4-export.ts >4KB single card
        const bigFront = 'Q ' + 'A'.repeat(5000);
        const bigBack = 'B'.repeat(600);
        const apkgBigCard = m4Export.buildFlashcardsApkg(
            [{ id: 1, type: 'qa', front: bigFront, back: bigBack, tag: 'overflow' }],
            'Overflow Test'
        );
        assert.equal(apkgBigCard[0], 0x50);
        assert.equal(apkgBigCard[1], 0x4b);
        verifySqliteIntegrity(extractZipStoreEntry(apkgBigCard, 'collection.anki2'), 1, 1);

        // 1b. m4-export.ts >4KB deckTitle
        const apkgBigDeck = m4Export.buildFlashcardsApkg(
            [{ id: 1, type: 'qa', front: 'Question 1', back: 'Answer 1', tag: 'deck' }],
            'D'.repeat(5000)
        );
        verifySqliteIntegrity(extractZipStoreEntry(apkgBigDeck, 'collection.anki2'), 1, 1);

        // 1c. m4-export.ts 1,200 bulk cards (multi-page / interior B-tree)
        const bulkM4Cards = Array.from({ length: 1200 }, (_, i) => ({
            id: i + 1,
            type: i % 5 === 0 ? 'cloze' : 'qa',
            front:
                i % 5 === 0
                    ? `Term ${i + 1}: {{c1::answer_${i + 1}}} ` + 'x'.repeat(120)
                    : `Question ${i + 1}: ` + 'x'.repeat(120),
            back: `Explanation for card ${i + 1}: ` + 'y'.repeat(120),
            tag: `unit_${i % 10}`,
        }));
        const apkgBulkM4 = m4Export.buildFlashcardsApkg(bulkM4Cards, 'Bulk 1200 Deck');
        verifySqliteIntegrity(extractZipStoreEntry(apkgBulkM4, 'collection.anki2'), 1200, 1200);

        // 1d. anki.ts 5000-char card, 5000-char deckName, and 1,200 bulk cards
        const apkgAnkiBig = anki.buildApkgBytes(
            [
                {
                    index: 1,
                    front: bigFront,
                    back: bigBack,
                    rawFront: bigFront,
                    rawBack: bigBack,
                    tags: ['big'],
                    isCloze: false,
                    clozeOrdinals: [1],
                    isDuplicate: false,
                },
            ],
            { deckName: 'D'.repeat(5000), baseTimestampMs: 1700000000000 }
        );
        verifySqliteIntegrity(extractZipStoreEntry(apkgAnkiBig, 'collection.anki2'), 1, 1);

        const bulkAnkiCards = Array.from({ length: 1200 }, (_, i) => ({
            index: i + 1,
            front: `Term ${i + 1}: ` + 'x'.repeat(120),
            back: `Definition ${i + 1}: ` + 'y'.repeat(120),
            rawFront: `Term ${i + 1}: ` + 'x'.repeat(120),
            rawBack: `Definition ${i + 1}: ` + 'y'.repeat(120),
            tags: [`tag${i % 8}`],
            isCloze: false,
            clozeOrdinals: [1],
            isDuplicate: false,
        }));
        const apkgBulkAnki = anki.buildApkgBytes(bulkAnkiCards, {
            deckName: 'Bulk Quizlet 1200',
            baseTimestampMs: 1700001000000,
        });
        verifySqliteIntegrity(extractZipStoreEntry(apkgBulkAnki, 'collection.anki2'), 1200, 1200);

        // 1e. CSV formula neutralization in m4-export.ts and anki.ts
        const csvM4 = m4Export.buildFlashcardsCsv([
            { id: 1, type: 'qa', front: '=CMD("calc")', back: '+1+1', tag: '@SUM' },
            { id: 2, type: 'qa', front: '-2+3', back: '\t=1', tag: '  =HYPERLINK()' },
        ]);
        const m4Lines = csvM4.trim().split('\r\n');
        assert.equal(m4Lines.length, 3);
        assert.equal(m4Lines[1], `"'=CMD(""calc"")",'+1+1,qa,'@SUM`);
        assert.equal(m4Lines[2], `'-2+3,'\t=1,qa,'  =HYPERLINK()`);

        const csvAnki = anki.exportStandardCsv(
            [
                {
                    index: 1,
                    front: '=HYPERLINK("http://evil","click")',
                    back: '+cmd',
                    rawFront: '=HYPERLINK("http://evil","click")',
                    rawBack: '+cmd',
                    tags: ['-tag', '@tag2'],
                    isCloze: false,
                    clozeOrdinals: [1],
                    isDuplicate: false,
                },
                {
                    index: 2,
                    front: '-2+3',
                    back: '\t=1',
                    rawFront: '-2+3',
                    rawBack: '\t=1',
                    tags: [],
                    isCloze: false,
                    clozeOrdinals: [1],
                    isDuplicate: false,
                },
            ],
            { deckName: 'CSV Sec Test', includeHeadersInCsv: true }
        );
        const ankiCsvLines = csvAnki.trim().split('\n');
        assert.equal(ankiCsvLines[1], `"'=HYPERLINK(""http://evil"",""click"")",'+cmd,'-tag @tag2`);
        assert.equal(ankiCsvLines[2], `'-2+3,'\t=1,`);

        // 1f. exportAnkiTxt preserves #separator:tab semantics cleanly
        const ankiTxt = anki.exportAnkiTxt(
            [
                {
                    index: 1,
                    front: 'Glycolysis',
                    back: 'Breaks down glucose',
                    rawFront: 'Glycolysis',
                    rawBack: 'Breaks down glucose',
                    tags: ['bio101'],
                    isCloze: false,
                    clozeOrdinals: [1],
                    isDuplicate: false,
                },
            ],
            { deckName: 'Bio', includeHtml: true }
        );
        assert.match(ankiTxt, /^#separator:tab\n/);
        assert.ok(ankiTxt.includes('Glycolysis\tBreaks down glucose\tbio101'));

        // 1g. Literal \x1f (\u001F) in card fields must be stripped in .apkg notes.flds (G4)
        const apkgUnitSepM4 = m4Export.buildFlashcardsApkg(
            [{ id: 1, type: 'qa', front: 'Front\x1fSplit', back: 'Back\x1fExtra', tag: 'sep\x1ftag' }],
            'Unit Sep M4'
        );
        const m4Sqlite = extractZipStoreEntry(apkgUnitSepM4, 'collection.anki2');
        verifySqliteIntegrity(m4Sqlite, 1, 1);
        const m4Flds = readSqliteNotesFlds(m4Sqlite);
        assert.equal(m4Flds.length, 1);
        assert.deepEqual(m4Flds[0].split('\x1f'), ['FrontSplit', 'BackExtra']);

        const apkgUnitSepAnki = anki.buildApkgBytes(
            [
                {
                    index: 1,
                    front: 'Term\x1fInjected',
                    back: 'Def\x1fInjected',
                    rawFront: 'Term\x1fInjected',
                    rawBack: 'Def\x1fInjected',
                    tags: ['clean_tag'],
                    isCloze: false,
                    clozeOrdinals: [1],
                    isDuplicate: false,
                },
            ],
            { deckName: 'Unit Sep Anki', baseTimestampMs: 1700002000000 }
        );
        const ankiSqlite = extractZipStoreEntry(apkgUnitSepAnki, 'collection.anki2');
        verifySqliteIntegrity(ankiSqlite, 1, 1);
        const ankiFlds = readSqliteNotesFlds(ankiSqlite);
        assert.equal(ankiFlds.length, 1);
        assert.deepEqual(ankiFlds[0].split('\x1f'), ['TermInjected', 'DefInjected']);
    });

    test('T5.2 Rubric negated statuses, Venn negated regions & XML 1.0 SVG sanitization', () => {
        const m5Norm = loadTsModule('src/lib/tools/m5-normalize.ts');
        const openrouter = loadTsModule('src/lib/tools/openrouter.ts');
        const vennSvg = loadTsModule('src/lib/tools/venn-svg.ts');
        const sentDiag = loadTsModule('src/lib/tools/sentence-diagram.ts');

        // 2a. normalizeRubricCheckerResult negated statuses & full parity with RUBRIC_VALID_STATUSES (G1)
        const rubricRes = m5Norm.normalizeRubricCheckerResult({
            overallSummary: 'Summary',
            criteriaChecks: [
                { criterion: 'C1', status: 'not-complete', evidenceFound: 'none', gapAction: 'add' },
                { criterion: 'C2', status: 'non-complete', evidenceFound: 'none', gapAction: 'add' },
                { criterion: 'C3', status: 'un-complete', evidenceFound: 'none', gapAction: 'add' },
                { criterion: 'C4', status: 'not_met', evidenceFound: 'none', gapAction: 'add' },
                { criterion: 'C5', status: 'not_complete', evidenceFound: 'none', gapAction: 'add' },
                { criterion: 'C6', status: 'complete', evidenceFound: 'yes', gapAction: 'none' },
                { criterion: 'C7', status: 'partially_met', evidenceFound: 'some', gapAction: 'expand' },
            ],
            topPriorities: ['Fix gaps'],
        });
        assert.deepEqual(
            rubricRes.criteriaChecks.map((c) => c.status),
            ['missing', 'missing', 'missing', 'missing', 'missing', 'met', 'partial']
        );

        const expectedRubricStatusMap = {
            met: 'met',
            complete: 'met',
            completed: 'met',
            pass: 'met',
            passed: 'met',
            satisfied: 'met',
            full: 'met',
            'fully met': 'met',
            yes: 'met',
            present: 'met',
            partial: 'partial',
            partially: 'partial',
            'partially met': 'partial',
            'partially complete': 'partial',
            'partially completed': 'partial',
            'needs work': 'partial',
            'needs improvement': 'partial',
            'need improvement': 'partial',
            weak: 'partial',
            gap: 'partial',
            'in progress': 'partial',
            developing: 'partial',
            missing: 'missing',
            incomplete: 'missing',
            'not complete': 'missing',
            'not completed': 'missing',
            'not met': 'missing',
            'non complete': 'missing',
            'un complete': 'missing',
            unmet: 'missing',
            absent: 'missing',
            'not addressed': 'missing',
            none: 'missing',
            no: 'missing',
        };
        assert.deepEqual(
            [...openrouter.RUBRIC_VALID_STATUSES].sort(),
            Object.keys(expectedRubricStatusMap).sort(),
            'RUBRIC_VALID_STATUSES must stay in parity with expectedRubricStatusMap'
        );
        const allValidChecks = m5Norm.normalizeRubricCheckerResult({
            overallSummary: 'All statuses',
            criteriaChecks: [...openrouter.RUBRIC_VALID_STATUSES].map((status, idx) => ({
                criterion: `Rule ${idx + 1} (${status})`,
                status,
                evidenceFound: 'e',
                gapAction: 'g',
            })),
            topPriorities: ['p1'],
        });
        [...openrouter.RUBRIC_VALID_STATUSES].forEach((token, idx) => {
            assert.equal(
                allValidChecks.criteriaChecks[idx].status,
                expectedRubricStatusMap[token],
                `Rubric status "${token}" normalized to "${allValidChecks.criteriaChecks[idx].status}", expected "${expectedRubricStatusMap[token]}"`
            );
        });

        // 2b. normalizeVennResult negated regions + G2 ('All 3', trailing & prepositional negations)
        const vennRes = vennSvg.normalizeVennResult(
            {
                title: '3-Set Negation Test',
                circleCount: 3,
                sets: [
                    { id: 'A', label: 'Alpha', uniqueItems: ['only-A'] },
                    { id: 'B', label: 'Beta', uniqueItems: ['only-B'] },
                    { id: 'C', label: 'Gamma', uniqueItems: ['only-C'] },
                ],
                intersections: [
                    { region: 'A & B (not C)', label: 'AB only', items: ['ab-1'] },
                    { region: 'Only A and B, excluding C', label: 'AB only 2', items: ['ab-2'] },
                    { region: 'A and B without C', label: 'AB only 3', items: ['ab-3'] },
                    { region: 'A & B (C excluded)', label: 'AB only 4', items: ['ab-4'] },
                    { region: 'A and B but not in C', label: 'AB only 5', items: ['ab-5'] },
                    { region: 'B and C not A', label: 'BC only', items: ['bc-1'] },
                    { region: 'All three', label: 'Center', items: ['abc-1'] },
                    { region: 'All 3', label: 'Center 2', items: ['abc-2'] },
                ],
                studyTakeaway: 'Compare cleanly',
            },
            3
        );
        const byRegion = Object.fromEntries(vennRes.intersections.map((i) => [i.region, i.items]));
        assert.deepEqual(byRegion.AB, ['ab-1', 'ab-2', 'ab-3', 'ab-4', 'ab-5']);
        assert.deepEqual(byRegion.BC, ['bc-1']);
        assert.deepEqual(byRegion.ABC, ['abc-1', 'abc-2']);

        // 2c. XML 1.0 illegal character stripping in Venn & Sentence Diagrammer SVGs
        const dirtyTitle = 'Cell \u0000\u0007\u007F\uFFFE\uFFFF\uD800 Biology 🧬 <script>alert(1)</script>';
        const dirtyVenn = vennSvg.normalizeVennResult(
            {
                title: dirtyTitle,
                sets: [
                    { id: 'A', label: 'Set A \uFFFE', uniqueItems: ['Item \uFFFF 1'] },
                    { id: 'B', label: 'Set B \uDC00', uniqueItems: ['Item 2'] },
                ],
                intersections: [{ region: 'AB', label: 'Shared', items: ['Both \u000B'] }],
                studyTakeaway: 'ok',
            },
            2
        );
        const vennSvgStr = vennSvg.buildVennSvgString(dirtyVenn);
        assert.equal(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/.test(vennSvgStr), false);
        assert.equal(vennSvgStr.includes('<script>'), false);
        assert.ok(vennSvgStr.includes('&lt;script&gt;'));
        assert.ok(vennSvgStr.includes('🧬'), 'Valid surrogate pair emoji should be preserved');

        const diagRes = sentDiag.diagramSentence(
            'The <script>alert(1)</script> dog\uFFFE\uFFFF\u007F\uD800 barked.'
        );
        assert.equal(diagRes.ok, true);
        assert.equal(
            /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/.test(diagRes.svgMarkup),
            false
        );
        assert.equal(diagRes.svgMarkup.includes('<script>'), false);
        assert.ok(diagRes.svgMarkup.includes('&lt;script&gt;'));
    });

    test('T5.3 PDF state-machine BT/ET + endobj-in-stream & ICS UID/CRLF escaping', async () => {
        const pdfExtract = loadTsModule('src/lib/tools/pdf-extract.ts');
        const ics = loadTsModule('src/lib/tools/ics.ts');

        // 3a. extractTextFromContentStream with "ET" inside PDF literal string
        const streamTxt = pdfExtract.extractTextFromContentStream(
            'BT /F1 12 Tf 72 720 Td (THE ET AL MODEL) Tj 0 -14 Td (LINE 2 RECOVERED) Tj ET'
        );
        assert.ok(streamTxt.includes('THE ET AL MODEL'), `Missing first line in: ${JSON.stringify(streamTxt)}`);
        assert.ok(streamTxt.includes('LINE 2 RECOVERED'), `Missing second line in: ${JSON.stringify(streamTxt)}`);

        // 3b. extractTextFromPdfBytes with "endobj" inside content stream
        const contentStream =
            'BT\n/F1 12 Tf\n72 720 Td\n(HELLO endobj WORLD) Tj\n0 -14 Td\n(AFTER ENDOBJ RECOVERED) Tj\nET\n';
        const pdfText = [
            '%PDF-1.4',
            '1 0 obj',
            '<< /Type /Catalog /Pages 2 0 R >>',
            'endobj',
            '2 0 obj',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            'endobj',
            '3 0 obj',
            '<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>',
            'endobj',
            '4 0 obj',
            `<< /Length ${Buffer.byteLength(contentStream, 'latin1')} >>`,
            'stream',
            contentStream.trimEnd(),
            'endstream',
            'endobj',
            '%%EOF',
        ].join('\n');
        const pdfRes = await pdfExtract.extractTextFromPdfBytes(Buffer.from(pdfText, 'latin1'));
        assert.equal(pdfRes.ok, true, `Expected PDF extraction to succeed, got: ${JSON.stringify(pdfRes)}`);
        assert.ok(pdfRes.text.includes('HELLO endobj WORLD'), `Missing HELLO endobj WORLD in: ${pdfRes.text}`);
        assert.ok(pdfRes.text.includes('AFTER ENDOBJ RECOVERED'), `Missing AFTER ENDOBJ RECOVERED in: ${pdfRes.text}`);

        // 3c. Oversized PDF bytes (>20MB) rejected cleanly without OOM
        const bigBuf = new Uint8Array(20 * 1024 * 1024 + 10);
        bigBuf.set(Buffer.from('%PDF-1.4', 'latin1'), 0);
        const bigPdfRes = await pdfExtract.extractTextFromPdfBytes(bigBuf);
        assert.equal(bigPdfRes.ok, false);
        assert.match(bigPdfRes.error, /20 MB/i);

        // 3d. ICS untrimmed dateIso + CRLF/control injection escaping
        const icsText = ics.buildStudyScheduleIcs({
            examTitle: 'Calc Exam\r\nMETHOD:CANCEL\u0007',
            totalDays: 1,
            strategySummary: 'Review',
            sessions: [
                {
                    dayNumber: 1,
                    dateIso: ' 2027-05-01 ',
                    topic: 'Limits\r\nSTATUS:CANCELLED',
                    durationMinutes: 60,
                    focusType: 'learn',
                    tasks: ['Read chapter 1\nMETHOD:CANCEL'],
                },
            ],
        });
        assert.ok(
            icsText.includes('UID:examghost-study-20270501-1-1@examghost.com\r\n'),
            `Unexpected UID in ICS:\n${icsText}`
        );
        // Unfold RFC 5545 lines to inspect property boundaries
        const unfolded = icsText.replace(/\r\n /g, '');
        const rawLines = unfolded.split('\r\n').filter(Boolean);
        assert.equal(
            rawLines.some((line) => /^METHOD:CANCEL$/i.test(line)),
            false,
            `Injected METHOD:CANCEL property found in ICS:\n${unfolded}`
        );
        assert.equal(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(icsText), false);
    });

    test('T5.4 Grades Canvas I + GPA table alignment + STEM & Citation edge cases', () => {
        const grades = loadTsModule('src/lib/tools/grades.ts');
        const stem = loadTsModule('src/lib/tools/stem.ts');
        const citations = loadTsModule('src/lib/tools/citations.ts');

        // 4a. Canvas paste "Calculus I\n85 / 100 (85%)"
        const parsedCanvas = grades.parseCanvasGradesPaste('Calculus I\n85 / 100 (85%)\nBiology 101\n92%');
        assert.equal(parsedCanvas.courses.length, 2);
        assert.equal(parsedCanvas.courses[0].name, 'Calculus I');
        assert.equal(parsedCanvas.courses[0].percentage, 85);
        assert.equal(parsedCanvas.courses[0].letterGrade, 'B');
        assert.equal(parsedCanvas.courses[0].status, 'graded');
        assert.equal(parsedCanvas.courses[0].included, true);
        assert.equal(parsedCanvas.ungradedCount, 0);

        // 4b. GPA_SCALE_REFERENCE_TABLE boundary alignment
        const boundaryExpectations = [
            [9.63, 'A'],
            [9.62, 'A-'],
            [8.75, 'A-'],
            [8.74, 'B+'],
            [7.88, 'B+'],
            [7.87, 'B'],
            [7.13, 'B'],
            [7.12, 'B-'],
            [6.25, 'B-'],
            [6.24, 'C+'],
            [5.38, 'C+'],
            [5.37, 'C'],
            [4.63, 'C'],
            [4.62, 'C-'],
        ];
        for (const [cgpa, expectedLetter] of boundaryExpectations) {
            const conv = grades.convertGpaScale({
                scale: 'cgpa-10',
                value: cgpa,
                cgpaMethod: 'linear',
            });
            assert.equal(conv.isValid, true);
            assert.equal(
                conv.letterGrade,
                expectedLetter,
                `CGPA ${cgpa} expected ${expectedLetter}, got ${conv.letterGrade}`
            );
        }

        // 4b-ii. GPA_SCALE_REFERENCE_TABLE cgpa10Wes boundary alignment (G3)
        const wesBoundaryExpectations = [
            [8.12, 'A'],
            [8.11, 'A-'],
            [7.24, 'A-'],
            [7.23, 'B+'],
            [6.37, 'B+'],
            [6.36, 'B'],
            [5.75, 'B'],
            [5.74, 'B-'],
            [5.25, 'B-'],
            [5.24, 'C+'],
            [4.49, 'C+'],
            [4.48, 'C'],
            [3.69, 'C'],
            [3.68, 'C-'],
        ];
        for (const [cgpa, expectedLetter] of wesBoundaryExpectations) {
            const conv = grades.convertGpaScale({
                scale: 'cgpa-10',
                value: cgpa,
                cgpaMethod: 'wes-tiered',
            });
            assert.equal(conv.isValid, true);
            assert.equal(
                conv.letterGrade,
                expectedLetter,
                `WES CGPA ${cgpa} expected ${expectedLetter}, got ${conv.letterGrade}`
            );
        }
        // Verify GPA_SCALE_REFERENCE_TABLE strings match the tested cutoffs directly
        assert.deepEqual(
            grades.GPA_SCALE_REFERENCE_TABLE.map((r) => r.cgpa10Wes),
            ['8.12–10.0', '7.24–8.11', '6.37–7.23', '5.75–6.36', '5.25–5.74', '4.49–5.24', '3.69–4.48', '<3.69']
        );

        // 4c. STEM edges: Truth table, Sig Fig, K-Map, Curve Fit, RREF
        const ttTrue = stem.generateTruthTable('TRUE');
        assert.equal(ttTrue.ok, true);
        assert.equal(ttTrue.classification, 'tautology');
        assert.equal(ttTrue.rows.length, 1);

        const sfNeg = stem.evaluateSigFigExpression('-(1.2 + 3.45)');
        assert.equal(sfNeg.ok, true);
        assert.equal(sfNeg.unroundedDecimal, '-4.65');
        assert.equal(sfNeg.finalResult.formatted.decimal, '-4.7');
        assert.equal(sfNeg.finalResult.sigFigs, 2);

        const kAll1 = stem.solveKMap(Array(16).fill(1));
        assert.equal(kAll1.ok, true);
        assert.equal(kAll1.sop.expressionAscii, '1');
        assert.equal(kAll1.pos.expressionAscii, '1');

        const kAll0 = stem.solveKMap(Array(16).fill(0));
        assert.equal(kAll0.ok, true);
        assert.equal(kAll0.sop.expressionAscii, '0');
        assert.equal(kAll0.pos.expressionAscii, '0');

        const kAllX = stem.solveKMap(Array(16).fill('X'));
        assert.equal(kAllX.ok, true);

        const checker6 = Array.from({ length: 64 }, (_, idx) => {
            let pop = 0;
            for (let b = idx; b > 0; b &= b - 1) pop += 1;
            return pop % 2 === 1 ? 1 : 0;
        });
        const kChecker6 = stem.solveKMap(checker6);
        assert.equal(kChecker6.ok, true);
        assert.equal(kChecker6.sop.termCount, 32);
        assert.equal(kChecker6.pos.termCount, 32);

        const constPts = [
            { x: 1, y: 5 },
            { x: 2, y: 5 },
            { x: 3, y: 5 },
            { x: 4, y: 5 },
        ];
        for (const model of ['linear', 'quadratic', 'cubic', 'exponential']) {
            const fit = stem.fitCurve(constPts, model);
            assert.equal(fit.ok, true);
            assert.ok(Number.isFinite(fit.rSquared), `${model} constant-y rSquared must be finite`);
            assert.ok(Number.isFinite(fit.rmse), `${model} constant-y rmse must be finite`);
        }

        const negExp = stem.fitCurve(
            [
                { x: 1, y: -2 },
                { x: 2, y: 4 },
            ],
            'exponential'
        );
        assert.equal(negExp.ok, false);

        const rrefDivZero = stem.computeRref([
            ['1/0', '2'],
            ['3', '4'],
        ]);
        assert.equal(rrefDivZero.ok, false);

        const rrefZeroMat = stem.computeRref([
            ['0', '0'],
            ['0', '0'],
        ]);
        assert.equal(rrefZeroMat.ok, true);
        assert.equal(rrefZeroMat.rank, 0);

        // 4d. Citations BibTeX key injection & javascript: URL rejection
        const bibInj = citations.formatBibtex({
            sourceType: 'article',
            authors: [{ firstName: 'Ada', lastName: 'Lovelace' }],
            title: 'Notes on the Engine',
            year: '1843',
            citeKeyOverride: 'key},\n  note={INJECTED}',
        });
        assert.equal(/[{}()\s,=]/.test(bibInj.citeKey), false, `Unsafe citeKey: ${bibInj.citeKey}`);
        assert.equal(/\bnote\s*=\s*\{INJECTED\}/i.test(bibInj.bibtex), false);

        const jsUrl = citations.parseQuickIdentifier('javascript:alert(1)');
        assert.equal(jsUrl.valid, false);
        assert.equal(jsUrl.kind, 'invalid');
        const obfuscatedJsUrl = citations.parseQuickIdentifier('  java\tscript:alert(1)');
        assert.equal(obfuscatedJsUrl.valid, false);
    });

    test('T5.5 openrouter.ts strict nested schema, rate-limit.ts quote cap & chunked 413', async () => {
        const openrouter = loadTsModule('src/lib/tools/openrouter.ts');
        const rateLimit = loadTsModule('src/lib/tools/rate-limit.ts');

        // 5a. All canonical AI mocks pass validateParsedResult
        for (const tool of AI_TOOLS) {
            const mock = buildMockAiResult(tool.slug);
            const validated = openrouter.validateParsedResult(mock, Object.keys(mock), tool.slug);
            assert.ok(validated, `Canonical mock for ${tool.slug} unexpectedly failed validateParsedResult`);
        }

        // 5b. Invalid nested schemas must be rejected
        assert.equal(
            openrouter.validateParsedResult(
                {
                    examTitle: 'Exam',
                    strategySummary: 'ok',
                    totalDays: 5,
                    sessions: [
                        {
                            dayNumber: 1,
                            dateIso: 'NOT-A-DATE',
                            topic: 'Calc',
                            durationMinutes: -999,
                            focusType: 'BOGUS',
                            tasks: ['Review'],
                        },
                    ],
                },
                ['examTitle', 'totalDays', 'strategySummary', 'sessions'],
                'ai-study-schedule-generator'
            ),
            null
        );

        assert.equal(
            openrouter.validateParsedResult(
                {
                    overallSummary: 'ok',
                    criteriaChecks: [
                        { criterion: 'C1', status: 'BOGUS_STATUS', evidenceFound: 'e', gapAction: 'r' },
                    ],
                    topPriorities: ['fix'],
                },
                ['overallSummary', 'criteriaChecks', 'topPriorities'],
                'ai-rubric-checker'
            ),
            null
        );

        // Known rubric synonym accepted
        assert.ok(
            openrouter.validateParsedResult(
                {
                    overallSummary: 'ok',
                    criteriaChecks: [
                        { criterion: 'C1', status: 'not-complete', evidenceFound: 'none', gapAction: 'add' },
                    ],
                    topPriorities: ['fix'],
                },
                ['overallSummary', 'criteriaChecks', 'topPriorities'],
                'ai-rubric-checker'
            )
        );

        assert.equal(
            openrouter.validateParsedResult(
                {
                    deckTitle: 'Deck',
                    cards: [{ id: 'not-a-number', type: 'invalid-type', front: 'Q', back: 'A', tag: 123 }],
                },
                ['deckTitle', 'cards'],
                'ai-flashcard-generator'
            ),
            null
        );

        assert.equal(
            openrouter.validateParsedResult(
                {
                    title: 'T',
                    sets: [
                        { id: 'Z', label: 'Bad1', uniqueItems: ['S1'] },
                        { id: 'Q', label: 'Bad2', uniqueItems: ['S2'] },
                    ],
                    intersections: [{ region: 'XYZ_INVALID', label: 'BadInt', items: ['I'] }],
                    studyTakeaway: 'K',
                },
                ['title', 'sets', 'intersections', 'studyTakeaway'],
                'ai-venn-diagram-generator'
            ),
            null
        );

        // Venn 'All 3', 'A & B (C excluded)', 'A and B but not in C' accepted for 3-set Venn (G2)
        assert.ok(
            openrouter.validateParsedResult(
                {
                    title: '3-Set Venn',
                    sets: [
                        { id: 'A', label: 'Alpha', uniqueItems: ['a'] },
                        { id: 'B', label: 'Beta', uniqueItems: ['b'] },
                        { id: 'C', label: 'Gamma', uniqueItems: ['c'] },
                    ],
                    intersections: [
                        { region: 'All 3', label: 'Center', items: ['abc'] },
                        { region: 'A & B (C excluded)', label: 'AB only', items: ['ab1'] },
                        { region: 'A and B but not in C', label: 'AB only 2', items: ['ab2'] },
                    ],
                    studyTakeaway: 'Compare cleanly',
                },
                ['title', 'sets', 'intersections', 'studyTakeaway'],
                'ai-venn-diagram-generator'
            )
        );

        // Venn 'All 3' rejected when only 2 sets are present (G2)
        assert.equal(
            openrouter.validateParsedResult(
                {
                    title: '2-Set Venn',
                    sets: [
                        { id: 'A', label: 'Alpha', uniqueItems: ['a'] },
                        { id: 'B', label: 'Beta', uniqueItems: ['b'] },
                    ],
                    intersections: [{ region: 'All 3', label: 'Center', items: ['abc'] }],
                    studyTakeaway: 'Compare cleanly',
                },
                ['title', 'sets', 'intersections', 'studyTakeaway'],
                'ai-venn-diagram-generator'
            ),
            null
        );

        // Essay outline negative/zero/absurd targetWords rejected (G4)
        for (const badWords of [-50, 0, 10001]) {
            assert.equal(
                openrouter.validateParsedResult(
                    {
                        workingTitle: 'Title',
                        thesisPlaceholder: 'Thesis',
                        sections: [
                            {
                                numeral: 'I',
                                heading: 'Intro',
                                targetWords: badWords,
                                points: ['P1'],
                                evidencePlaceholder: 'Ev',
                            },
                        ],
                    },
                    ['workingTitle', 'thesisPlaceholder', 'sections'],
                    'essay-outline-generator'
                ),
                null,
                `Expected targetWords=${badWords} to be rejected`
            );
        }

        // Feynman out-of-range scoreOutOf100 rejected, in-range accepted (G4)
        for (const badScore of [-1, 101, 250]) {
            assert.equal(
                openrouter.validateParsedResult(
                    {
                        conceptTitle: 'Entropy',
                        simpleExplanation: 'Simple',
                        analogy: 'Analogy',
                        jargonTranslated: [{ term: 'S', plainMeaning: 'Entropy' }],
                        knowledgeGaps: ['Gap'],
                        nextStepPrompt: 'Next',
                        scoreOutOf100: badScore,
                    },
                    ['conceptTitle', 'simpleExplanation', 'analogy', 'jargonTranslated', 'knowledgeGaps', 'nextStepPrompt'],
                    'ai-feynman-explainer'
                ),
                null,
                `Expected scoreOutOf100=${badScore} to be rejected`
            );
        }
        assert.ok(
            openrouter.validateParsedResult(
                {
                    conceptTitle: 'Entropy',
                    simpleExplanation: 'Simple',
                    analogy: 'Analogy',
                    jargonTranslated: [{ term: 'S', plainMeaning: 'Entropy' }],
                    knowledgeGaps: ['Gap'],
                    nextStepPrompt: 'Next',
                    scoreOutOf100: 100,
                },
                ['conceptTitle', 'simpleExplanation', 'analogy', 'jargonTranslated', 'knowledgeGaps', 'nextStepPrompt'],
                'ai-feynman-explainer'
            )
        );

        // 5c. Quote-heavy Feynman input (7,000 raw chars) must pass validateAiRequestPayload
        const quotePayload = JSON.stringify({
            tool: 'ai-feynman-explainer',
            input: {
                mode: 'teach-back',
                concept: '"'.repeat(4000),
                userExplanation: '"'.repeat(3000),
            },
        });
        assert.ok(Buffer.byteLength(quotePayload, 'utf8') < rateLimit.MAX_BODY_BYTES);
        const validatedQuote = rateLimit.validateAiRequestPayload(quotePayload);
        assert.equal(validatedQuote.tool, 'ai-feynman-explainer');

        // Also test live POST /api/tools/ai with quote-heavy input (note: may hit OpenRouter or 200/502, must NOT be 413!)
        const quoteHttp = await postJson(
            `${baseUrl}/api/tools/ai`,
            {
                tool: 'ai-feynman-explainer',
                input: {
                    mode: 'teach-back',
                    concept: '"'.repeat(4000),
                    userExplanation: '"'.repeat(3000),
                },
            },
            { headers: { 'x-forwarded-for': '198.51.100.210' }, timeoutMs: 65_000 }
        );
        assert.notEqual(
            quoteHttp.status,
            413,
            `Quote-heavy 7,000-char Feynman input must not return HTTP 413: ${quoteHttp.text}`
        );

        // 5d. Chunked >16KB POST without Content-Length returns 413
        const parsedBase = new URL(baseUrl);
        const chunkedRes = await new Promise((resolve, reject) => {
            const req = http.request(
                {
                    hostname: parsedBase.hostname,
                    port: Number(parsedBase.port),
                    path: '/api/tools/ai',
                    method: 'POST',
                    headers: {
                        'content-type': 'application/json',
                        'transfer-encoding': 'chunked',
                        'x-forwarded-for': '198.51.100.211',
                    },
                },
                (res) => {
                    let body = '';
                    res.on('data', (chunk) => {
                        body += chunk.toString('utf8');
                    });
                    res.on('end', () => resolve({ status: res.statusCode, body }));
                }
            );
            req.on('error', reject);
            const bigBody = JSON.stringify({
                tool: 'ai-answer-generator',
                input: { question: 'A'.repeat(20_000) },
            });
            req.write(bigBody.slice(0, 10_000));
            req.write(bigBody.slice(10_000));
            req.end();
        });
        assert.equal(chunkedRes.status, 413, `Chunked >16KB body expected 413, got ${chunkedRes.status}`);

        // 5e. Malformed JSON, null, [] return 400
        for (const badRaw of ['{bad json', 'null', '[]']) {
            const badRes = await postJson(`${baseUrl}/api/tools/ai`, badRaw, {
                headers: { 'x-forwarded-for': '198.51.100.212' },
            });
            assert.equal(badRes.status, 400, `Expected 400 for body ${badRaw}, got ${badRes.status}`);
        }

        // 5f. extractClientIp proxy precedence
        const h1 = new Headers({
            'x-forwarded-for': '1.2.3.4, 203.0.113.88',
            'x-vercel-forwarded-for': '198.51.100.55',
        });
        assert.equal(rateLimit.extractClientIp(h1), '198.51.100.55');
        const h2 = new Headers({ 'x-forwarded-for': '1.2.3.4, 203.0.113.88' });
        assert.equal(rateLimit.extractClientIp(h2), '203.0.113.88');
    });

    test('T5.6 Browser CDP: noValidate [role="alert"], useAiTool AbortController on Clear & Canvas Calculus I', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            // 6a. /tools/ai-study-schedule-generator past date renders [role="alert"] via noValidate
            await page.goto(`${baseUrl}/tools/ai-study-schedule-generator`);
            const formNoValidate = await page.evalJs(`document.querySelector('form')?.noValidate ?? false`);
            assert.equal(formNoValidate, true, 'Study schedule <form> must have noValidate');
            await page.fillControl('#ssg-exam-date', '2020-01-01');
            await page.clickButtonMatching(/generate study schedule/i);
            const alertText = await page.evalJs(
                `Array.from(document.querySelectorAll('[role="alert"]')).map(el => el.textContent?.trim() || '').join(' | ')`
            );
            assert.match(alertText, /today|past|valid/i, `Expected validation [role="alert"], got: "${alertText}"`);

            // 6b. /tools/thesis-statement-generator Clear cancels in-flight fetch so stale response never resurfaces
            await page.goto(`${baseUrl}/tools/thesis-statement-generator`);
            await page.withRouteMock(
                (url) => url.includes('/api/tools/ai'),
                async () => {
                    await new Promise((resolve) => setTimeout(resolve, 500));
                    return { status: 200, body: buildMockAiResponse('thesis-statement-generator', 'mock/delayed') };
                },
                async () => {
                    await page.clickSamplePreset();
                    await page.clickButtonMatching(/generate.*thesis/i);
                    await new Promise((resolve) => setTimeout(resolve, 150));
                    await page.clickButtonMatching(/^clear$/i);
                    await new Promise((resolve) => setTimeout(resolve, 650));

                    const afterClear = await page.evalJs(`({
                        topicVal: document.querySelector('#thesis-topic')?.value ?? null,
                        bodyText: document.querySelector('main')?.innerText ?? ''
                    })`);
                    assert.equal(afterClear.topicVal, '', 'Topic input must be cleared');
                    assert.equal(
                        afterClear.bodyText.includes('Expanding bus rapid transit in mid-sized US cities'),
                        false,
                        'Stale delayed AI response resurfaced after Clear!'
                    );
                }
            );

            // 6c. /tools/gpa-calculator Canvas paste "Calculus I\n85 / 100 (85%)"
            await page.goto(`${baseUrl}/tools/gpa-calculator`);
            await page.clickButtonMatching(/paste from canvas grades/i);
            await page.fillControl('#canvas-grades-paste', 'Calculus I\n85 / 100 (85%)');
            await page.clickButtonMatching(/import canvas rows/i);

            const gpaState = await page.evalJs(`({
                courseNames: Array.from(document.querySelectorAll('main table input[type="text"]')).map(el => el.value),
                grades: Array.from(document.querySelectorAll('main table select')).map(el => el.value)
            })`);
            assert.equal(gpaState.courseNames[0], 'Calculus I');
            assert.equal(gpaState.grades[0], 'B');
        } finally {
            await page.close();
        }
    });

    test('T5.7 FinalGradeWidget invalid test-replacement/weight bounds, AP cutoff bands DOM, & ToolPostSuccessToast short-viewport bounds', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            // 7a. FinalGradeWidget: invalid lowest-test-score / weight never falls back to 100.0% Achievable; finalWeight=150 never renders "Needs weight > 0"
            await page.goto(`${baseUrl}/tools/final-grade-calculator`);
            await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);

            // Enable "Final exam replaces lowest midterm"
            await page.evalJs(`(() => {
                const labels = [...document.querySelectorAll('label')];
                const target = labels.find((l) => /replaces lowest midterm/i.test(l.textContent || ''));
                const cb = target?.querySelector('input[type="checkbox"]');
                if (!cb) throw new Error('Missing test replacement checkbox');
                if (!cb.checked) cb.click();
            })()`);
            await new Promise((r) => setTimeout(r, 150));

            // Dismiss any toast triggered by the valid default checkbox toggle, then verify invalid inputs + blur do NOT emit toast
            await page.evalJs(`(() => {
                const btn = document.querySelector('button[aria-label="Dismiss study extension suggestion"]');
                if (btn) btn.click();
                sessionStorage.removeItem('eg_tool_upsell_dismissed');
            })()`);
            await new Promise((r) => setTimeout(r, 100));

            const inputAttrs = await page.evalJs(`(() => {
                const ids = ['lowest-test-score', 'lowest-test-weight'];
                return ids.map((id) => {
                    const el = document.getElementById(id);
                    return { id, min: el?.getAttribute('min'), max: el?.getAttribute('max') };
                });
            })()`);
            for (const attr of inputAttrs) {
                assert.equal(attr.min, '0', `#${attr.id} must declare min="0"`);
                assert.equal(attr.max, '100', `#${attr.id} must declare max="100"`);
            }

            await page.fillControl('#lowest-test-score', '-50');
            await page.fillControl('#lowest-test-weight', '90');
            await page.evalJs(`document.getElementById('lowest-test-weight')?.blur()`);
            await new Promise((r) => setTimeout(r, 150));
            const repInvalidDom = await page.evalJs(`({
                text: document.querySelector('main')?.innerText || '',
                toastPresent: document.querySelector('[data-testid="tool-post-success-toast"]') !== null
            })`);
            assert.match(repInvalidDom.text, /Invalid Input/i);
            assert.equal(/\bAchievable\b/.test(repInvalidDom.text), false, 'Invalid replacement input must not render Achievable');
            assert.equal(/100\.0%/.test(repInvalidDom.text), false, 'Invalid replacement input must not fall back to 100.0%');
            assert.equal(repInvalidDom.toastPresent, false, 'Invalid input must not trigger ToolPostSuccessToast');

            // Uncheck replacement and test finalWeight = 150
            await page.evalJs(`(() => {
                const labels = [...document.querySelectorAll('label')];
                const target = labels.find((l) => /replaces lowest midterm/i.test(l.textContent || ''));
                const cb = target?.querySelector('input[type="checkbox"]');
                if (cb && cb.checked) cb.click();
            })()`);
            await page.fillControl('#final-weight', '150');
            const over100Dom = await page.evalJs(`document.querySelector('main')?.innerText || ''`);
            assert.match(over100Dom, /Invalid Input/i);
            assert.equal(/Needs weight > 0/i.test(over100Dom), false, 'finalWeight=150 must not render "Needs weight > 0"');

            // 7b. AP Score Calculator DOM: ap-precalculus (mcq=0, frq=19 -> 29.7, AP Score 1, table upper bound 29.9)
            await page.goto(`${baseUrl}/tools/ap-score-calculator/ap-precalculus`);
            await page.fillControl('#ap-mcq-number', '0');
            await page.fillControl('#ap-frq-0', '19');
            const apDom = await page.evalJs(`(() => {
                const mainText = document.querySelector('main')?.innerText || '';
                const tables = [...document.querySelectorAll('main table')].map((t) =>
                    [...t.querySelectorAll('tr')].map((r) => [...r.children].map((c) => (c.textContent || '').trim()))
                );
                return { mainText, tables };
            })()`);
            assert.match(apDom.mainText, /29\.7\s*\/\s*100/);
            const widgetBand1 = apDom.tables[0]?.find((row) => row[0] === '1');
            assert.ok(widgetBand1, 'Missing Band 1 row in AP widget cutoff table');
            assert.match(widgetBand1[2], /0\s*[–-]\s*29\.9/, `Expected 0 – 29.9 in AP widget table, got "${widgetBand1[2]}"`);
            const eduBand1 = apDom.tables[1]?.find((row) => /^1\b/.test(row[0] || ''));
            assert.ok(eduBand1, 'Missing Band 1 row in AP educational reference table');
            assert.match(eduBand1[1], /0\s*[–-]\s*29\.9/, `Expected 0 - 29.9 in AP educational table, got "${eduBand1[1]}"`);

            // 7c. ToolPostSuccessToast short-viewport bounds (756x469 and 390x320)
            for (const vp of [
                { w: 756, h: 469, mobile: false },
                { w: 390, h: 320, mobile: true },
            ]) {
                await page.setViewport(vp.w, vp.h, vp.mobile);
                await page.goto(`${baseUrl}/tools/ap-score-calculator/ap-precalculus`);
                await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);
                await page.clickButtonMatching(/Target 5/i);
                await new Promise((r) => setTimeout(r, 250));

                const toastMetrics = await page.evalJs(`(() => {
                    const toast = document.querySelector('[data-testid="tool-post-success-toast"]');
                    if (!toast) return { found: false };
                    const rect = toast.getBoundingClientRect();
                    const closeBtn = toast.querySelector('button[aria-label="Dismiss study extension suggestion"]');
                    const closeRect = closeBtn ? closeBtn.getBoundingClientRect() : null;
                    const style = window.getComputedStyle(toast);
                    return {
                        found: true,
                        innerHeight: window.innerHeight,
                        overflowY: style.overflowY,
                        top: rect.top,
                        bottom: rect.bottom,
                        closeTop: closeRect ? closeRect.top : null,
                        closeBottom: closeRect ? closeRect.bottom : null,
                    };
                })()`);
                assert.equal(toastMetrics.found, true, `Toast not shown at ${vp.w}x${vp.h}`);
                assert.equal(toastMetrics.overflowY, 'auto', `Toast overflowY must be auto at ${vp.w}x${vp.h}`);
                assert.ok(
                    toastMetrics.top >= 0 && toastMetrics.bottom <= toastMetrics.innerHeight,
                    `Toast out of viewport [${toastMetrics.top}, ${toastMetrics.bottom}] vs [0, ${toastMetrics.innerHeight}] at ${vp.w}x${vp.h}`
                );
                assert.ok(
                    toastMetrics.closeTop !== null &&
                        toastMetrics.closeTop >= 0 &&
                        toastMetrics.closeBottom <= toastMetrics.innerHeight,
                    `Dismiss button out of viewport [${toastMetrics.closeTop}, ${toastMetrics.closeBottom}] at ${vp.w}x${vp.h}`
                );
                await page.clickSelector('button[aria-label="Dismiss study extension suggestion"]');
                await new Promise((r) => setTimeout(r, 150));
                assert.equal(
                    await page.evalJs(`document.querySelector('[data-testid="tool-post-success-toast"]') === null`),
                    true,
                    `Toast did not dismiss cleanly at ${vp.w}x${vp.h}`
                );
            }
        } finally {
            await page.close();
        }
    });
});
