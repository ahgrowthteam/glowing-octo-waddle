import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { buildMockAiResponse } from './lib/ai-mocks.mjs';
import { launchBrowser } from './lib/cdp.mjs';
import {
    parseSitemapUrls,
    scanAiSlop,
    scanBannedToolClaims,
    scanEvasion,
    scanRenderedLeaks,
    extractMainComparisonText,
    validateMainLandmarks,
} from './lib/compliance-and-schema.mjs';
import {
    acquireBaseUrl,
    fetchManual,
    getRepoRoot,
    isLiveAiEnabled,
    shouldRunCdp,
} from './lib/runner.mjs';
import { verifyUntouchedBaselines } from './lib/security-scanner.mjs';
import {
    EXPECTED_TOOLS,
    HUB_ROUTE,
    discoverApExamPaths,
    loadSiteConfig,
} from './lib/tools-registry.mjs';

const repoRoot = getRepoRoot();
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
    await browser?.close();
    await serverHandle?.stop();
});

let liveAiStepCounter = 0;

async function runAiStep(page, slug, submitRegex = /generate|solve|check|explain|create|build|outline|analyze|help/i) {
    if (isLiveAiEnabled()) {
        liveAiStepCounter += 1;
        await page.setExtraHeaders({ 'x-forwarded-for': `203.0.113.${100 + liveAiStepCounter}` });
    }
    await page.clickSamplePreset();
    const exec = async () => {
        try {
            await page.clickSelector('main form button[type="submit"]:not([disabled])');
        } catch {
            await page.clickButtonMatching(submitRegex);
        }
        const pollResult = await page.evalJs(`new Promise((resolve) => {
            const deadline = Date.now() + 60000;
            const tick = () => {
                const alertEl = document.querySelector('main [role="alert"]');
                if (alertEl) {
                    resolve({ status: 'alert', message: (alertEl.innerText || '').trim() });
                    return;
                }
                const txt = (document.querySelector('main')?.innerText || '').trim();
                const hasGeneratedHeader = /Generated via\\s+\\S+/i.test(txt);
                const hasResultAction = [...document.querySelectorAll('main button')]
                    .some((b) => /^(?:Copy|Copied|Download)\\b/i.test((b.textContent || '').trim()));
                if (hasGeneratedHeader || hasResultAction) {
                    resolve({ status: 'ok' });
                    return;
                }
                if (Date.now() > deadline) {
                    resolve({ status: 'timeout', snippet: txt.slice(0, 200) });
                    return;
                }
                setTimeout(tick, 200);
            };
            setTimeout(tick, 250);
        })`, { timeoutMs: 70_000 });
        assert.equal(
            pollResult?.status,
            'ok',
            `${slug}: AI step did not complete cleanly (${JSON.stringify(pollResult)})`
        );
    };

    if (isLiveAiEnabled()) {
        await exec();
    } else {
        await page.withRouteMock(
            (url) => url.includes('/api/tools/ai'),
            (req) => {
                const parsed = JSON.parse(req.postData || '{}');
                assert.equal(parsed.tool, slug);
                return {
                    status: 200,
                    body: buildMockAiResponse(slug, 'mock/e2e-scenario'),
                };
            },
            exec
        );
    }
}

describe('Tier 4 — Real-World End-to-End Student Workflows', () => {
    test('T4.1 Discovery (/, Footer -> /tools) -> Grades & AP Score Planning -> Upsell Funnel', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const siteConfig = loadSiteConfig(repoRoot);
        const sitemapRes = await fetchManual(`${baseUrl}/sitemap.xml`);
        const apHubRes = await fetchManual(`${baseUrl}/tools/ap-score-calculator`);
        const apPaths = discoverApExamPaths({
            repoRoot,
            apHubHtml: apHubRes.text,
            sitemapPaths: parseSitemapUrls(sitemapRes.text).paths,
        });
        assert.ok(apPaths.length >= 12);

        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            // 1. Land on /, click Footer link to /tools and verify client navigation lands on /tools
            await page.goto(`${baseUrl}/`);
            const clickedToolsHref = await page.evalJs(`(() => {
                const a = document.querySelector('footer a[href="/tools"]');
                if (!a) return null;
                a.scrollIntoView();
                a.click();
                return a.getAttribute('href');
            })()`);
            assert.equal(clickedToolsHref, '/tools', 'Footer must contain clickable <a href="/tools">');
            const navigatedPath = await page.evalJs(`new Promise((resolve) => {
                const deadline = Date.now() + 5000;
                const check = () => {
                    if (window.location.pathname === '/tools' || Date.now() > deadline) {
                        resolve(window.location.pathname);
                    } else {
                        setTimeout(check, 100);
                    }
                };
                check();
            })`);
            assert.equal(navigatedPath, '/tools', `Clicking footer /tools link should navigate to /tools (got ${navigatedPath})`);

            // 2. Filter on /tools and open Final Grade Calculator
            await page.clickButtonMatching(/grade|gpa/i);
            await page.goto(`${baseUrl}/tools/final-grade-calculator`);
            try { await page.clickSamplePreset(); } catch {}
            const finalText = await page.evalJs(`document.querySelector('main')?.innerText || ''`);
            assert.match(finalText, /%/, 'Final grade calculator must output percentage');
            assert.equal(scanRenderedLeaks(finalText).length, 0);

            // 3. Weighted Grade Calculator
            await page.goto(`${baseUrl}/tools/weighted-grade-calculator`);
            try { await page.clickSamplePreset(); } catch {}
            const weightedText = await page.evalJs(`document.querySelector('main')?.innerText || ''`);
            assert.match(weightedText, /%/);
            assert.equal(scanRenderedLeaks(weightedText).length, 0);

            // 4. AP Score Calculator Hub -> Specific AP Exam Subpage -> Upsell anchors
            await page.goto(`${baseUrl}${apPaths[0]}`);
            const apText = await page.evalJs(`document.querySelector('main')?.innerText || ''`);
            assert.match(apText, /[1-5]/);
            const hasInstall = await page.evalJs(
                `Boolean(document.querySelector('a[href="${siteConfig.INSTALL_URL}"]'))`
            );
            assert.equal(hasInstall, true, 'AP subpage missing INSTALL_URL upsell');
            const demoRes = await fetchManual(`${baseUrl}${siteConfig.DEMO_URL}`);
            assert.equal(demoRes.status, 200);

            const diag = page.getDiagnostics();
            assert.deepEqual(diag.pageErrors, []);
            assert.deepEqual(diag.apiRequests, [], 'Grades/AP journey must trigger zero /api/* calls');
        } finally {
            await page.close();
        }
    });

    test('T4.2 Canvas Telemetry Sandbox -> BLOG-01, BLOG-02 & Live Demo Educational Journey', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            await page.goto(`${baseUrl}/tools/canvas-tab-switch-test`);
            try {
                await page.clickButtonMatching(/simulate|blur|test|trigger|sample/i);
            } catch {
                // fallback to dispatching browser events directly
            }
            await page.evalJs(`(() => {
                window.dispatchEvent(new Event('blur'));
                window.dispatchEvent(new Event('focus'));
                document.dispatchEvent(new Event('visibilitychange'));
            })()`);

            const mainText = await page.evalJs(`document.querySelector('main')?.innerText || ''`);
            assert.match(mainText, /blur|visibility|focus|event|log/i, 'Telemetry sandbox must display event log');
            assert.deepEqual(scanEvasion(mainText), [], 'Telemetry sandbox must have zero evasion claims');

            for (const target of [
                '/blog/canvas-quiz-log-explained-what-professors-see',
                '/blog/does-canvas-detect-extensions-2026',
                '/canvas-quiz-solver-free-demo',
            ]) {
                const res = await fetchManual(`${baseUrl}${target}`);
                assert.equal(res.status, 200, `${target} returned ${res.status}`);
            }

            assert.deepEqual(page.getDiagnostics().apiRequests, []);
            assert.deepEqual(page.getDiagnostics().pageErrors, []);
        } finally {
            await page.close();
        }
    });

    test('T4.3 STEM Homework Workflow (Deterministic Math + AI Word Problem Solver + Platform Links)', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            const detStemTools = [
                '/tools/rref-matrix-calculator',
                '/tools/sig-fig-calculator',
                '/tools/truth-table-generator',
                '/tools/k-map-solver',
                '/tools/curve-fitting-calculator',
            ];
            for (const p of detStemTools) {
                page.resetDiagnostics();
                await page.goto(`${baseUrl}${p}`);
                try { await page.clickSamplePreset(); } catch {}
                try { await page.clickButtonMatching(/solve|calculate|generate|simplify|fit/i); } catch {}
                const txt = await page.evalJs(`document.querySelector('main')?.innerText || ''`);
                assert.equal(scanRenderedLeaks(txt, { allowMathUndefined: true }).length, 0);
                assert.deepEqual(page.getDiagnostics().apiRequests, [], `${p} must make 0 API calls`);
                assert.deepEqual(page.getDiagnostics().pageErrors, []);
            }

            // AI Word Problem Solver
            await page.goto(`${baseUrl}/tools/word-problem-solver`);
            await runAiStep(page, 'word-problem-solver');
            assert.deepEqual(page.getDiagnostics().pageErrors, []);

            // Verify STEM platform cross-links return 200
            for (const plat of [
                '/webwork-math-solver',
                '/deltamath-homework-solver',
                '/pearson-mylab-mastering-solver',
                '/zybooks-homework-solver',
            ]) {
                const res = await fetchManual(`${baseUrl}${plat}`);
                assert.equal(res.status, 200, `${plat} returned ${res.status}`);
            }
        } finally {
            await page.close();
        }
    });

    test('T4.4 Study Pack & Anki / Calendar Export Journey', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const dlDir = fs.mkdtempSync(path.join(os.tmpdir(), 'examghost-t4-pack-'));
        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            await page.enableDownloads(dlDir);

            // 1. Quizlet to Anki converter (.apkg)
            await page.goto(`${baseUrl}/tools/quizlet-to-anki-converter`);
            await page.clickSamplePreset();
            try { await page.clickButtonMatching(/convert|parse/i); } catch {}
            await page.clickButtonMatching(/\.apkg|download\s+apkg/i);
            const apkg = await page.waitForDownload(dlDir, { ext: '.apkg' });
            assert.equal(apkg.buffer[0], 0x50);
            assert.equal(apkg.buffer[1], 0x4b);

            // 2. AI Flashcards
            await page.goto(`${baseUrl}/tools/ai-flashcard-generator`);
            await runAiStep(page, 'ai-flashcard-generator');

            // 3. AI Study Schedule (.ics download)
            await page.goto(`${baseUrl}/tools/ai-study-schedule-generator`);
            await runAiStep(page, 'ai-study-schedule-generator');
            await page.clickButtonMatching(/download\s+\.ics/i);
            const ics = await page.waitForDownload(dlDir, { ext: '.ics' });
            assert.match(ics.buffer.toString('utf8'), /BEGIN:VCALENDAR/);

            // 4. Cornell Notes & Cheat Sheet
            await page.goto(`${baseUrl}/tools/ai-cornell-notes-generator`);
            await runAiStep(page, 'ai-cornell-notes-generator');

            await page.goto(`${baseUrl}/tools/ai-cheat-sheet-generator`);
            await runAiStep(page, 'ai-cheat-sheet-generator');

            assert.deepEqual(page.getDiagnostics().pageErrors, []);
        } finally {
            await page.close();
            fs.rmSync(dlDir, { recursive: true, force: true });
        }
    });

    test('T4.5 Citations, Sentence Diagrammer, Academic Scaffolds & Final Sitewide Integrity Sweep', async (t) => {
        if (browser) {
            const page = await browser.newPage();
            await page.setViewport(1440, 900, false);
            try {
                for (const p of [
                    '/tools/chicago-citation-generator',
                    '/tools/asa-citation-generator',
                    '/tools/bibtex-citation-generator',
                    '/tools/ieee-citation-generator',
                    '/tools/sentence-diagrammer',
                ]) {
                    page.resetDiagnostics();
                    await page.goto(`${baseUrl}${p}`);
                    await page.clickSamplePreset();
                    try { await page.clickButtonMatching(/generate|format|diagram/i); } catch {}
                    assert.deepEqual(page.getDiagnostics().apiRequests, [], `${p} must make 0 API calls`);
                }

                for (const aiSlug of [
                    'thesis-statement-generator',
                    'essay-outline-generator',
                    'ai-rubric-checker',
                    'ai-discussion-post-helper',
                    'ai-lab-report-helper',
                    'ai-feynman-explainer',
                    'ai-venn-diagram-generator',
                ]) {
                    await page.goto(`${baseUrl}/tools/${aiSlug}`);
                    await runAiStep(page, aiSlug);
                }

                assert.deepEqual(page.getDiagnostics().pageErrors, []);
            } finally {
                await page.close();
            }
        }

        // Final sitewide baseline & compliance verification
        const baseline = verifyUntouchedBaselines(repoRoot);
        assert.equal(baseline.ok, true, baseline.errors.join('\n'));

        const allRoutes = [HUB_ROUTE, ...EXPECTED_TOOLS.map((t) => t.href)];
        for (const r of allRoutes) {
            const res = await fetchManual(`${baseUrl}${r}`);
            assert.equal(res.status, 200, `${r} expected 200`);
            assert.equal(validateMainLandmarks(res.text).ok, true, `${r} landmark check failed`);
            const { text } = extractMainComparisonText(res.text);
            assert.deepEqual(scanEvasion(text), [], `${r} evasion hit`);
            assert.deepEqual(scanAiSlop(text), [], `${r} AI slop hit`);
            assert.deepEqual(scanBannedToolClaims(text), [], `${r} banned claim hit`);
        }

        if (!browser) {
            t.skip('Browser steps skipped due to --no-cdp (SSR compliance sweep still ran)');
        }
    });
});
