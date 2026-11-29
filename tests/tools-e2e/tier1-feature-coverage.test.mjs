import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { buildMockAiResponse } from './lib/ai-mocks.mjs';
import { launchBrowser } from './lib/cdp.mjs';
import {
    countMainWords,
    extractInternalLinks,
    parseCanonical,
    parseH1s,
    parseMetaDescription,
    parseRobotsMeta,
    parseSitemapUrls,
    parseTitle,
    scanBannedToolClaims,
    scanRenderedLeaks,
    validateMainLandmarks,
    validateNoLoginGate,
    validateToolJsonLd,
    validateToolUpsells,
    validateToolsHubJsonLd,
} from './lib/compliance-and-schema.mjs';
import {
    acquireBaseUrl,
    fetchManual,
    getRepoRoot,
    isLiveAiEnabled,
    postJson,
    shouldRunCdp,
} from './lib/runner.mjs';
import {
    scanBuiltStaticChunksForSecrets,
    scanTrackedFilesForSecrets,
    verifyEnvGitignore,
    verifyUntouchedBaselines,
} from './lib/security-scanner.mjs';
import {
    AI_SAMPLE_INPUTS,
    AI_TOOLS,
    DETERMINISTIC_TOOLS,
    EXPECTED_TOOLS,
    HUB_ROUTE,
    discoverApExamPaths,
    loadSiteConfig,
    loadToolsRegistryFromRepo,
} from './lib/tools-registry.mjs';

const repoRoot = getRepoRoot();
let serverHandle;
let baseUrl;
let browser = null;

const pageCache = new Map();

async function getPageHtml(routePath) {
    if (pageCache.has(routePath)) return pageCache.get(routePath);
    const res = await fetchManual(`${baseUrl}${routePath}`);
    pageCache.set(routePath, res);
    return res;
}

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

describe('Tier 1 — Feature Coverage (/tools Hub, 33 Tools, AP Subpages & /api/tools/ai)', () => {
    test('T1.1 Build, Env Hygiene, Secret Scans & Untouched Homepage/Navbar Baselines', async () => {
        if (process.env.E2E_RUN_BUILD_GATES === '1') {
            assert.equal(process.env.E2E_PREFLIGHT_LINT_OK, '1', 'npm run lint preflight failed');
            assert.equal(process.env.E2E_PREFLIGHT_TSC_OK, '1', 'tsc --noEmit preflight failed');
            assert.equal(process.env.E2E_PREFLIGHT_BUILD_OK, '1', 'npm run build preflight failed');
        } else if (serverHandle.managed) {
            assert.equal(
                fs.existsSync(path.join(repoRoot, '.next', 'BUILD_ID')),
                true,
                'Missing .next/BUILD_ID'
            );
        }

        const envCheck = verifyEnvGitignore(repoRoot);
        assert.equal(envCheck.ok, true, `Env/gitignore violations:\n${envCheck.errors.join('\n')}`);

        const trackedLeaks = scanTrackedFilesForSecrets(repoRoot);
        assert.deepEqual(trackedLeaks, [], `Secret leaks in tracked files: ${JSON.stringify(trackedLeaks)}`);

        const staticLeaks = scanBuiltStaticChunksForSecrets(repoRoot);
        assert.deepEqual(staticLeaks, [], `Secret leaks in .next/static: ${JSON.stringify(staticLeaks)}`);

        const baseline = verifyUntouchedBaselines(repoRoot);
        assert.equal(baseline.ok, true, `Untouched surface violation:\n${baseline.errors.join('\n')}`);

        const homeRes = await getPageHtml('/');
        assert.equal(homeRes.status, 200, `GET / returned ${homeRes.status}`);
        assert.equal(parseH1s(homeRes.text).length, 1, 'Homepage must keep exactly 1 <h1>');
        for (const token of ['$19', '$99', '$199', '5 free']) {
            assert.ok(
                homeRes.text.toLowerCase().includes(token.toLowerCase()),
                `Homepage missing "${token}"`
            );
        }

        const navMatch = homeRes.text.match(/<nav\b[^>]*aria-label=["']Main["'][^>]*>([\s\S]*?)<\/nav>/i);
        assert.ok(navMatch, 'Homepage missing <nav aria-label="Main">');
        const navLinks = extractInternalLinks(navMatch[1], baseUrl);
        assert.equal(navLinks.includes('/tools'), false, 'Main Navbar must NOT link to /tools');

        const footerMatch = homeRes.text.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i);
        assert.ok(footerMatch, 'Homepage missing <footer>');
        const footerLinks = extractInternalLinks(footerMatch[1], baseUrl);
        assert.equal(footerLinks.includes('/tools'), true, 'Footer must include a link to /tools');
    });

    test('T1.2 Central Registry (tools.ts), Sitemap, llms.txt & /tools Hub', async (t) => {
        const reg = loadToolsRegistryFromRepo(repoRoot);
        assert.equal(reg.exists, true, 'src/data/tools.ts must exist');
        assert.equal(reg.tools.length, 33, `Expected 33 tools in src/data/tools.ts, found ${reg.tools.length}`);
        const regSlugs = new Set(reg.tools.map((x) => x.slug));
        for (const expected of EXPECTED_TOOLS) {
            assert.equal(regSlugs.has(expected.slug), true, `src/data/tools.ts missing tool "${expected.slug}"`);
        }
        assert.ok(reg.apExams.length >= 12, `Expected >= 12 AP_EXAMS in src/data/tools.ts, found ${reg.apExams.length}`);

        const hubRes = await getPageHtml(HUB_ROUTE);
        assert.equal(hubRes.status, 200, `/tools returned ${hubRes.status}`);
        assert.equal(parseH1s(hubRes.text).length, 1, '/tools must have exactly 1 <h1>');
        assert.ok(parseTitle(hubRes.text).length > 10, '/tools missing <title>');
        assert.ok(parseMetaDescription(hubRes.text).length > 20, '/tools missing meta description');
        assert.equal(parseRobotsMeta(hubRes.text).hasNoindex, false, '/tools must be indexable');
        assert.equal(parseCanonical(hubRes.text), 'https://www.examghost.com/tools');
        assert.equal(validateMainLandmarks(hubRes.text).ok, true, '/tools landmark nesting failed');

        const hubJsonLd = validateToolsHubJsonLd(hubRes.text, 33);
        assert.equal(hubJsonLd.ok, true, `/tools JSON-LD errors:\n${hubJsonLd.errors.join('\n')}`);

        const hubLinks = new Set(extractInternalLinks(hubRes.text, baseUrl));
        for (const expected of EXPECTED_TOOLS) {
            assert.equal(hubLinks.has(expected.href), true, `/tools hub missing link to ${expected.href}`);
        }

        const sitemapRes = await getPageHtml('/sitemap.xml');
        assert.equal(sitemapRes.status, 200);
        const { paths: sitemapList } = parseSitemapUrls(sitemapRes.text);
        const sitemapSet = new Set(sitemapList);
        assert.equal(sitemapList.length, sitemapSet.size, '/sitemap.xml contains duplicate URLs');
        assert.equal(sitemapList.some((p) => p.startsWith('/api/')), false, '/sitemap.xml must exclude /api/*');
        assert.equal(sitemapSet.has('/tools'), true, '/sitemap.xml missing /tools');
        for (const expected of EXPECTED_TOOLS) {
            assert.equal(sitemapSet.has(expected.href), true, `/sitemap.xml missing ${expected.href}`);
        }

        const apHubRes = await getPageHtml('/tools/ap-score-calculator');
        const apPaths = discoverApExamPaths({
            repoRoot,
            apHubHtml: apHubRes.text,
            sitemapPaths: sitemapList,
        });
        assert.ok(apPaths.length >= 12, `Expected >= 12 AP exam subpages, discovered ${apPaths.length}`);
        for (const apPath of apPaths) {
            assert.equal(sitemapSet.has(apPath), true, `/sitemap.xml missing AP subpage ${apPath}`);
        }

        const llmsRes = await getPageHtml('/llms.txt');
        assert.equal(llmsRes.status, 200);
        assert.match(llmsRes.headers.get('content-type') ?? '', /text\/plain/i);
        assert.match(llmsRes.text, /##\s+Free Student Tools/i, '/llms.txt missing "## Free Student Tools"');
        assert.ok(llmsRes.text.includes('/tools'), '/llms.txt missing /tools');
        for (const expected of EXPECTED_TOOLS) {
            assert.ok(llmsRes.text.includes(expected.href), `/llms.txt missing ${expected.href}`);
        }
        for (const apPath of apPaths) {
            assert.ok(llmsRes.text.includes(apPath), `/llms.txt missing AP subpage ${apPath}`);
        }

        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }
        const page = await browser.newPage();
        try {
            await page.setViewport(1440, 900, false);
            await page.goto(`${baseUrl}/tools`);
            const initialCount = await page.evalJs(
                `document.querySelectorAll('main a[href^="/tools/"]').length`
            );
            assert.ok(initialCount >= 33, `Expected >= 33 tool links in /tools <main>, got ${initialCount}`);

            // Test interactive search filter in /tools hub
            await page.fillControl('input[type="search"], input[placeholder*="search" i], input', 'rref');
            const filteredCount = await page.evalJs(
                `document.querySelectorAll('main a[href^="/tools/"]').length`
            );
            assert.ok(
                filteredCount >= 1 && filteredCount < initialCount,
                `Search filter for "rref" did not narrow results (initial=${initialCount}, filtered=${filteredCount})`
            );

            const diag = page.getDiagnostics();
            assert.deepEqual(diag.consoleErrors, [], `Console errors on /tools: ${diag.consoleErrors.join('; ')}`);
            assert.deepEqual(diag.pageErrors, [], `Page errors on /tools: ${diag.pageErrors.join('; ')}`);
            assert.deepEqual(diag.cspViolations, [], `CSP violations on /tools: ${diag.cspViolations.join('; ')}`);
        } finally {
            await page.close();
        }
    });

    test('T1.3 & T1.4 All 33 /tools/* + Discovered AP Subpages: SSR Metadata, Educational Content, JSON-LD & Upsells', async () => {
        const siteConfig = loadSiteConfig(repoRoot);
        const sitemapRes = await getPageHtml('/sitemap.xml');
        const { paths: sitemapList } = parseSitemapUrls(sitemapRes.text);
        const apHubRes = await getPageHtml('/tools/ap-score-calculator');
        const apPaths = discoverApExamPaths({
            repoRoot,
            apHubHtml: apHubRes.text,
            sitemapPaths: sitemapList,
        });
        assert.ok(apPaths.length >= 12);

        const allRoutes = [
            { path: HUB_ROUTE, isHub: true, schemaVariant: 'hub' },
            ...EXPECTED_TOOLS.map((t) => ({ path: t.href, isHub: false, schemaVariant: t.schemaVariant })),
            ...apPaths.map((p) => ({ path: p, isHub: false, schemaVariant: 'standard' })),
        ];

        for (const entry of allRoutes) {
            const res = await getPageHtml(entry.path);
            assert.equal(res.status, 200, `${entry.path} expected HTTP 200, got ${res.status}`);
            assert.equal(parseRobotsMeta(res.text).hasNoindex, false, `${entry.path} must not be noindex`);
            assert.equal(
                parseCanonical(res.text),
                `https://www.examghost.com${entry.path}`,
                `${entry.path} canonical mismatch`
            );
            assert.equal(parseH1s(res.text).length, 1, `${entry.path} must have exactly 1 <h1>`);
            assert.ok(parseTitle(res.text).length >= 10, `${entry.path} missing <title>`);
            assert.ok(parseMetaDescription(res.text).length >= 20, `${entry.path} missing meta description`);

            const landmarks = validateMainLandmarks(res.text);
            assert.equal(landmarks.ok, true, `${entry.path} landmark nesting failed: ${landmarks.reason}`);

            const gateCheck = validateNoLoginGate(res.text);
            assert.equal(gateCheck.ok, true, `${entry.path} has login/OTP gate: ${gateCheck.hits.join(', ')}`);

            if (entry.isHub) {
                const hubJsonLd = validateToolsHubJsonLd(res.text, 33);
                assert.equal(hubJsonLd.ok, true, hubJsonLd.errors.join('\n'));
            } else {
                const jsonLd = validateToolJsonLd(entry.path, res.text, {
                    schemaVariant: entry.schemaVariant,
                    minFaqs: 4,
                });
                assert.equal(jsonLd.ok, true, `${entry.path} JSON-LD errors:\n${jsonLd.errors.join('\n')}`);

                const { wordCount } = countMainWords(res.text);
                assert.ok(
                    wordCount >= 450,
                    `${entry.path} expected >= 450 SSR words in <main>, got ${wordCount}`
                );
            }

            const upsell = validateToolUpsells(res.text, {
                installUrl: siteConfig.INSTALL_URL,
                discordUrl: siteConfig.DISCORD_URL,
                demoUrl: siteConfig.DEMO_URL,
            });
            assert.equal(upsell.ok, true, `${entry.path} upsell errors:\n${upsell.errors.join('\n')}`);
        }
    });

    test('T1.5 Deterministic Widgets (All 18 Tools + 2 AP Subpages) Execute Client-Side with Zero /api/* Calls', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const sitemapRes = await getPageHtml('/sitemap.xml');
        const apHubRes = await getPageHtml('/tools/ap-score-calculator');
        const apPaths = discoverApExamPaths({
            repoRoot,
            apHubHtml: apHubRes.text,
            sitemapPaths: parseSitemapUrls(sitemapRes.text).paths,
        });

        const targets = [
            ...DETERMINISTIC_TOOLS.map((x) => ({ slug: x.slug, href: x.href })),
            ...apPaths.slice(0, 2).map((p) => ({ slug: path.basename(p), href: p })),
        ];

        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            for (const target of targets) {
                page.resetDiagnostics();
                await page.goto(`${baseUrl}${target.href}`);

                const layout = await page.checkLayout();
                assert.equal(
                    layout.widgetVisibleAboveFold,
                    true,
                    `${target.href}: interactive widget not visible above the fold`
                );

                // Click 1-click sample preset if present
                let clickedPreset = false;
                try {
                    await page.clickSamplePreset(/sample|try|preset|example|paste\s+from\s+canvas|load|simulate/i);
                    clickedPreset = true;
                } catch {
                    // some calculators (sliders/AP/EZ-grader) compute reactively immediately on load
                }

                // Trigger primary action if a compute/generate/convert/solve/format button exists
                try {
                    await page.clickButtonMatching(/calculate|convert|solve|generate|diagram|fit|format|simplify|evaluate|simulate|trigger|blur/i);
                } catch {
                    // reactive widgets update immediately on preset/input change
                }

                // Special interactive checks per tool family
                if (target.slug === 'canvas-tab-switch-test') {
                    await page.evalJs(`(() => {
                        window.dispatchEvent(new Event('blur'));
                        document.dispatchEvent(new Event('visibilitychange'));
                    })()`);
                } else if (target.slug === 'ap-score-calculator' || target.href.startsWith('/tools/ap-score-calculator/')) {
                    // Verify slider/number input updates score deterministically
                    const hasSlider = await page.evalJs(
                        `Boolean(document.querySelector('main input[type="range"], main input[type="number"]'))`
                    );
                    assert.equal(hasSlider, true, `${target.href}: missing MCQ/FRQ slider or numeric input`);
                }

                const mainText = await page.evalJs(
                    `document.querySelector('main')?.innerText || ''`
                );
                assert.ok(mainText.length > 200, `${target.href}: <main> rendered too little text`);
                assert.equal(
                    scanRenderedLeaks(mainText, { allowMathUndefined: true }).length,
                    0,
                    `${target.href}: NaN/undefined/[object Object] leak after interaction`
                );

                if (
                    target.slug === 'sentence-diagrammer' ||
                    target.slug === 'curve-fitting-calculator'
                ) {
                    const hasSvg = await page.evalJs(
                        `document.querySelectorAll('main svg').length >= 1`
                    );
                    assert.equal(hasSvg, true, `${target.href}: expected rendered <svg> output`);
                }

                if (target.slug === 'bibtex-citation-generator') {
                    assert.match(mainText, /@\w+\{/, `${target.href}: expected BibTeX @type{ entry output (clickedPreset=${clickedPreset})`);
                }
                if (target.slug === 'ieee-citation-generator') {
                    assert.match(mainText, /\[\d+\]/, `${target.href}: expected [1] IEEE reference output`);
                }

                const diag = page.getDiagnostics();
                assert.equal(
                    diag.apiRequests.length,
                    0,
                    `${target.href}: deterministic tool made forbidden API request(s): ${JSON.stringify(diag.apiRequests)}`
                );
                assert.deepEqual(diag.pageErrors, [], `${target.href}: uncaught page errors: ${diag.pageErrors.join('; ')}`);
                assert.deepEqual(diag.consoleErrors, [], `${target.href}: console errors: ${diag.consoleErrors.join('; ')}`);
                assert.deepEqual(diag.cspViolations, [], `${target.href}: CSP violations: ${diag.cspViolations.join('; ')}`);
            }
        } finally {
            await page.close();
        }
    });

    test('T1.6 AI Widgets & POST /api/tools/ai (All 15 AI Tools)', async (t) => {
        const liveAi = isLiveAiEnabled();

        // 1. Direct API contract verification when --live-ai is enabled
        if (liveAi) {
            for (const tool of AI_TOOLS) {
                const sample = AI_SAMPLE_INPUTS[tool.slug];
                const res = await postJson(
                    `${baseUrl}/api/tools/ai`,
                    { tool: tool.slug, input: sample },
                    { headers: { 'x-forwarded-for': `203.0.113.${10 + AI_TOOLS.indexOf(tool)}` }, timeoutMs: 65_000 }
                );
                assert.equal(res.status, 200, `${tool.slug}: POST /api/tools/ai expected 200, got ${res.status} (${res.text})`);
                assert.equal(res.json?.ok, true, `${tool.slug}: expected ok: true`);
                assert.equal(res.json?.tool, tool.slug, `${tool.slug}: tool echo mismatch`);
                assert.ok(
                    typeof res.json?.model === 'string' && res.json.model.length > 0,
                    `${tool.slug}: expected non-empty model string`
                );
                assert.ok(
                    res.json?.result && typeof res.json.result === 'object' && Object.keys(res.json.result).length > 0,
                    `${tool.slug}: expected non-empty structured result`
                );
                assert.deepEqual(scanBannedToolClaims(res.text), [], `${tool.slug}: banned claims in AI output`);
            }
        }

        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        // 2. Browser UI verification across all 15 AI tools
        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            for (let idx = 0; idx < AI_TOOLS.length; idx += 1) {
                const tool = AI_TOOLS[idx];
                page.resetDiagnostics();
                if (liveAi) {
                    await page.setExtraHeaders({ 'x-forwarded-for': `203.0.113.${50 + idx}` });
                }
                await page.goto(`${baseUrl}${tool.href}`);

                const layout = await page.checkLayout();
                assert.equal(
                    layout.widgetVisibleAboveFold,
                    true,
                    `${tool.href}: AI widget not visible above the fold`
                );

                // Click sample preset to populate realistic input
                await page.clickSamplePreset();

                const runWidgetSubmit = async () => {
                    try {
                        await page.clickSelector('main form button[type="submit"]:not([disabled])');
                    } catch {
                        await page.clickButtonMatching(
                            /generate|solve|check|explain|create|build|outline|analyze|help/i
                        );
                    }
                    const pollResult = await page.evalJs(`new Promise((resolve) => {
                        const deadline = Date.now() + 60000;
                        const check = () => {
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
                            setTimeout(check, 200);
                        };
                        setTimeout(check, 250);
                    })`, { timeoutMs: 70_000 });
                    assert.equal(
                        pollResult?.status,
                        'ok',
                        `${tool.href}: AI widget did not complete cleanly (${JSON.stringify(pollResult)})`
                    );
                };

                if (liveAi) {
                    await runWidgetSubmit();
                } else {
                    await page.withRouteMock(
                        (url) => url.includes('/api/tools/ai'),
                        (req) => {
                            let parsedBody = null;
                            try {
                                parsedBody = JSON.parse(req.postData || '{}');
                            } catch {
                                parsedBody = null;
                            }
                            assert.equal(req.method, 'POST', `${tool.href}: expected POST to /api/tools/ai`);
                            assert.equal(
                                parsedBody?.tool,
                                tool.slug,
                                `${tool.href}: widget sent wrong tool slug "${parsedBody?.tool}"`
                            );
                            assert.ok(
                                parsedBody?.input && typeof parsedBody.input === 'object',
                                `${tool.href}: widget missing input object in POST body`
                            );
                            return {
                                status: 200,
                                body: buildMockAiResponse(tool.slug),
                            };
                        },
                        runWidgetSubmit
                    );
                }

                const diag = page.getDiagnostics();
                assert.ok(
                    diag.apiRequests.some((r) => r.url.includes('/api/tools/ai') && r.method === 'POST'),
                    `${tool.href}: UI submission did not POST to /api/tools/ai`
                );
                assert.deepEqual(diag.pageErrors, [], `${tool.href}: uncaught page errors: ${diag.pageErrors.join('; ')}`);
                assert.deepEqual(diag.consoleErrors, [], `${tool.href}: console errors: ${diag.consoleErrors.join('; ')}`);
                assert.deepEqual(diag.cspViolations, [], `${tool.href}: CSP violations: ${diag.cspViolations.join('; ')}`);

                const mainText = await page.evalJs(`document.querySelector('main')?.innerText || ''`);
                assert.equal(
                    scanRenderedLeaks(mainText, { allowMathUndefined: true }).length,
                    0,
                    `${tool.href}: rendered leak in AI UI output`
                );
                assert.deepEqual(
                    scanBannedToolClaims(mainText),
                    [],
                    `${tool.href}: banned tool claims in AI UI`
                );
            }
        } finally {
            await page.close();
        }
    });
});
