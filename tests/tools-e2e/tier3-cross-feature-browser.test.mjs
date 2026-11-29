import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { stripTsCommentsAndTypes } from '../e2e/lib/discovery.mjs';
import { buildMockAiResponse } from './lib/ai-mocks.mjs';
import { launchBrowser } from './lib/cdp.mjs';
import {
    countMainWords,
    extractAeoSummaryText,
    extractFaqJsonLdText,
    extractInternalLinks,
    extractJsonLd,
    extractLocalAssets,
    extractMainAttrTexts,
    extractMainComparisonText,
    fiveGramJaccard,
    normalizeUrlPath,
    parseCanonical,
    parseH1s,
    parseMarkdownAlternates,
    parseMetaDescription,
    parseOpenGraphMeta,
    parseRobotsMeta,
    parseSitemapUrls,
    parseTitle,
    parseTwitterMeta,
    scanAiSlop,
    scanBannedToolClaims,
    scanDoubleNumberedSteps,
    scanEmDashViolations,
    scanEvasion,
    scanToolsSourceCompliance,
    stopwordCosine,
    validateJsonLdGraphIds,
} from './lib/compliance-and-schema.mjs';
import {
    acquireBaseUrl,
    fetchManual,
    getRepoRoot,
    isLiveAiEnabled,
    shouldRunCdp,
} from './lib/runner.mjs';
import { scanServedAssetsForSecrets } from './lib/security-scanner.mjs';
import {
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
const fetchedPages = new Map();

async function getPage(routePath) {
    if (fetchedPages.has(routePath)) return fetchedPages.get(routePath);
    const res = await fetchManual(`${baseUrl}${routePath}`);
    fetchedPages.set(routePath, res);
    return res;
}

function stripUrlsFromJsonLd(blocks) {
    return JSON.stringify(blocks).replace(/https?:\/\/[^\s"']+/gi, ' ');
}

function extractLlmsToolPaths(llmsTxt) {
    const matches = llmsTxt.match(/\/tools(?:\/[a-z0-9-]+){0,2}/gi) ?? [];
    return [...new Set(matches.map((m) => m.replace(/\/+$/, '')))].sort();
}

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

function parsePngDimensions(buf) {
    assert.ok(buf.length >= 24, `PNG buffer too short (${buf.length} bytes)`);
    assert.equal(buf[0], 0x89, 'Expected PNG magic byte 0x89');
    assert.equal(buf[1], 0x50, 'Expected PNG magic byte P');
    assert.equal(buf[2], 0x4e, 'Expected PNG magic byte N');
    assert.equal(buf[3], 0x47, 'Expected PNG magic byte G');
    assert.equal(buf[4], 0x0d);
    assert.equal(buf[5], 0x0a);
    assert.equal(buf[6], 0x1a);
    assert.equal(buf[7], 0x0a);
    assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', 'Missing PNG IHDR chunk');
    return {
        width: buf.readUInt32BE(16),
        height: buf.readUInt32BE(20),
    };
}

const HYDRATION_ERROR_RE = /hydration|did not match|Minified React error #(?:418|422|423|425)/i;
const CANVAS_CENTRIC_ROUTES = new Set([
    '/tools/canvas-tab-switch-test',
    '/tools/gpa-calculator',
    '/tools/final-grade-calculator',
    '/tools/weighted-grade-calculator',
    '/tools/teacher-grader-calculator',
]);
const PLATFORM_OR_GUIDE_RE =
    /^\/(?:canvas-|blackboard-|moodle-|pearson-|cengage-|gradescope-|google-classroom-|d2l-|wileyplus-|khan-academy-|coursera-|features|compare|blog\/)/i;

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

describe('Tier 3 — Cross-Feature Parity, Compliance, Browser Viewports & Downloads', () => {
    test('T3.1 Sitemap / llms.txt / Registry Parity & Full Internal Link/Asset Integrity Crawl', async () => {
        const reg = loadToolsRegistryFromRepo(repoRoot);
        assert.equal(reg.exists, true);

        const sitemapRes = await getPage('/sitemap.xml');
        assert.equal(sitemapRes.status, 200);
        const { paths: sitemapPaths } = parseSitemapUrls(sitemapRes.text);
        const sitemapToolPaths = sitemapPaths.filter((p) => p === '/tools' || p.startsWith('/tools/')).sort();

        assert.equal(sitemapPaths.some((p) => p.startsWith('/api/')), false, 'sitemap.xml must exclude /api/*');

        const llmsRes = await getPage('/llms.txt');
        assert.equal(llmsRes.status, 200);
        const llmsToolPaths = extractLlmsToolPaths(llmsRes.text);

        const llmsFullRes = await getPage('/llms-full.txt');
        assert.equal(llmsFullRes.status, 200, `Expected /llms-full.txt HTTP 200, got ${llmsFullRes.status}`);
        const llmsFullToolPaths = extractLlmsToolPaths(llmsFullRes.text);

        const apHubRes = await getPage('/tools/ap-score-calculator');
        const apPaths = discoverApExamPaths({
            repoRoot,
            apHubHtml: apHubRes.text,
            sitemapPaths,
        });
        assert.ok(apPaths.length >= 12);

        const expectedRegistryPaths = [
            HUB_ROUTE,
            ...reg.tools.map((t) => `/tools/${t.slug}`),
            ...apPaths,
        ].sort();

        // Bidirectional parity: registry <-> sitemap.xml <-> llms.txt <-> llms-full.txt
        assert.deepEqual(
            [...new Set(sitemapToolPaths)].sort(),
            [...new Set(expectedRegistryPaths)].sort(),
            'Mismatch between sitemap.xml /tools* routes and tools.ts registry'
        );
        for (const p of expectedRegistryPaths) {
            assert.equal(
                llmsToolPaths.includes(p),
                true,
                `/llms.txt missing registered tool route ${p}`
            );
            assert.equal(
                llmsFullToolPaths.includes(p),
                true,
                `/llms-full.txt missing registered tool route ${p}`
            );
        }

        // /tools hub must directly link to all 15 /tools/ap-score-calculator/[exam] subpages
        const hubRes = await getPage(HUB_ROUTE);
        assert.equal(hubRes.status, 200);
        const hubLinks = new Set(extractInternalLinks(hubRes.text, baseUrl));
        const missingHubApLinks = apPaths.filter((apPath) => !hubLinks.has(apPath));
        assert.deepEqual(
            missingHubApLinks,
            [],
            `/tools hub missing direct links to AP subpages: ${missingHubApLinks.join(', ')}`
        );

        // Crawl every rendered <a href="/..."> and local <img src="/..."> across all /tools* pages
        const internalLinksToCheck = new Set(expectedRegistryPaths);
        const localAssetsToCheck = new Set();

        for (const routePath of expectedRegistryPaths) {
            const res = await getPage(routePath);
            assert.equal(res.status, 200, `${routePath} expected 200, got ${res.status}`);
            assert.equal(parseRobotsMeta(res.text).hasNoindex, false, `${routePath} must not be noindex`);

            for (const link of extractInternalLinks(res.text, baseUrl)) {
                internalLinksToCheck.add(link);
            }
            for (const asset of extractLocalAssets(res.text)) {
                localAssetsToCheck.add(asset);
            }
        }

        const brokenLinks = [];
        for (const link of [...internalLinksToCheck].sort()) {
            const res = await fetchManual(`${baseUrl}${link}`);
            if (res.status >= 300 && res.status < 400) {
                brokenLinks.push(`${link} -> HTTP ${res.status} (redirect -> ${res.headers.get('location') ?? 'none'})`);
            } else if (res.status !== 200) {
                brokenLinks.push(`${link} -> HTTP ${res.status}`);
            }
        }
        assert.deepEqual(
            brokenLinks,
            [],
            `Broken or redirecting internal links on /tools*:\n${brokenLinks.join('\n')}`
        );

        const brokenAssets = [];
        for (const asset of [...localAssetsToCheck].sort()) {
            const res = await fetchManual(`${baseUrl}${asset}`);
            if (res.status !== 200) {
                brokenAssets.push(`${asset} -> HTTP ${res.status}`);
            }
        }
        assert.deepEqual(brokenAssets, [], `Missing local assets on /tools*:\n${brokenAssets.join('\n')}`);
    });

    test('T3.2 Cross-Page Metadata Uniqueness, Educational Depth & Anti-Cannibalization', async () => {
        const sitemapRes = await getPage('/sitemap.xml');
        const apHubRes = await getPage('/tools/ap-score-calculator');
        const apPaths = discoverApExamPaths({
            repoRoot,
            apHubHtml: apHubRes.text,
            sitemapPaths: parseSitemapUrls(sitemapRes.text).paths,
        });

        const allToolRoutes = [HUB_ROUTE, ...EXPECTED_TOOLS.map((t) => t.href), ...apPaths];
        const titles = new Map();
        const descriptions = new Map();
        const h1s = new Map();
        const mainTokenMap = new Map();
        const seoErrors = [];

        for (const p of allToolRoutes) {
            const res = await getPage(p);
            assert.equal(res.status, 200);

            const title = parseTitle(res.text);
            const desc = parseMetaDescription(res.text);
            const h1 = parseH1s(res.text)[0] ?? '';
            const og = parseOpenGraphMeta(res.text);
            const tw = parseTwitterMeta(res.text);
            const canonical = parseCanonical(res.text);
            const mdAlternates = parseMarkdownAlternates(res.text);
            const aeoSummary = extractAeoSummaryText(res.text);
            const { text: mainText } = extractMainComparisonText(res.text);

            assert.equal(titles.has(title), false, `Duplicate <title> "${title}" on ${p} and ${titles.get(title)}`);
            titles.set(title, p);

            assert.equal(
                descriptions.has(desc),
                false,
                `Duplicate meta description "${desc}" on ${p} and ${descriptions.get(desc)}`
            );
            descriptions.set(desc, p);

            assert.equal(h1s.has(h1), false, `Duplicate <h1> "${h1}" on ${p} and ${h1s.get(h1)}`);
            h1s.set(h1, p);

            if (title.length > 60) {
                seoErrors.push(`${p}: <title> length ${title.length} > 60 ("${title}")`);
            }
            if (!/\|\s*ExamGhost\s*$/.test(title)) {
                seoErrors.push(`${p}: <title> must end with "| ExamGhost" ("${title}")`);
            }
            if (og.title !== title) {
                seoErrors.push(`${p}: og:title ("${og.title}") !== <title> ("${title}")`);
            }
            if (tw.title !== title) {
                seoErrors.push(`${p}: twitter:title ("${tw.title}") !== <title> ("${title}")`);
            }

            if (desc.length < 140 || desc.length > 160) {
                seoErrors.push(`${p}: meta description length ${desc.length} outside 140–160 ("${desc}")`);
            }
            if (og.description !== desc) {
                seoErrors.push(`${p}: og:description !== meta description`);
            }
            if (tw.description !== desc) {
                seoErrors.push(`${p}: twitter:description !== meta description`);
            }

            if (!canonical || !/^https:\/\/www\.examghost\.com\//.test(canonical) || normalizeUrlPath(canonical) !== p) {
                seoErrors.push(`${p}: invalid canonical "${canonical}"`);
            }
            if (mdAlternates.length === 0) {
                seoErrors.push(`${p}: missing <link rel="alternate" type="text/markdown" ...>`);
            }

            const graphIdRes = validateJsonLdGraphIds(p, res.text, {
                requireWebsite: true,
                requireOrganization: true,
                requireOfferPriceValidUntil: p !== HUB_ROUTE,
            });
            if (!graphIdRes.ok) {
                seoErrors.push(...graphIdRes.errors);
            }

            if (aeoSummary.length < 60) {
                seoErrors.push(`${p}: .aeo-summary block missing or too short (${aeoSummary.length} chars)`);
            }
            if (!/\bUpdated\s+[A-Z][a-z]{2,8}\s+\d{1,2},\s+202\d\b/.test(mainText)) {
                seoErrors.push(`${p}: missing visible "Updated <Month> <Day>, 202x" recency attribution inside <main>`);
            }

            for (const hit of scanDoubleNumberedSteps(res.text)) {
                seoErrors.push(`${p}: double-numbered step (${hit.rule}): "${hit.match}"`);
            }
            for (const hit of scanEmDashViolations(res.text, {
                title,
                ogTitle: og.title,
                twitterTitle: tw.title,
                h1,
                aeoSummary,
            })) {
                seoErrors.push(`${p}: em-dash in ${hit.region}: "${hit.match}"`);
            }

            if (p !== HUB_ROUTE) {
                const { wordCount } = countMainWords(res.text);
                assert.ok(wordCount >= 450, `${p} SSR word count (${wordCount}) < 450`);
                const { tokens } = extractMainComparisonText(res.text);
                mainTokenMap.set(p, tokens);

                const links = extractInternalLinks(res.text, baseUrl);
                const crossToolLinks = links.filter((l) => l.startsWith('/tools/') && l !== p);
                if (crossToolLinks.length < 3) {
                    seoErrors.push(`${p}: expected >= 3 cross-tool links, found ${crossToolLinks.length}`);
                }
                const platformLinks = links.filter((l) => PLATFORM_OR_GUIDE_RE.test(l));
                if (platformLinks.length < 1) {
                    seoErrors.push(`${p}: expected >= 1 platform/guide/demo/blog link`);
                }
                if (
                    CANVAS_CENTRIC_ROUTES.has(p) &&
                    !links.includes('/blog/canvas-quiz-log-explained-what-professors-see') &&
                    !links.includes('/blog/does-canvas-detect-extensions-2026')
                ) {
                    seoErrors.push(`${p}: Canvas-centric tool missing link to Canvas blog post`);
                }
            }
        }

        assert.deepEqual(
            seoErrors,
            [],
            `R3 SEO/AEO/GEO/JSON-LD/Copy check failures (${seoErrors.length}):\n${seoErrors.join('\n')}`
        );

        // Check pairwise programmatic duplication across the 33 distinct tool pages
        const toolPaths = EXPECTED_TOOLS.map((t) => t.href);
        const dupPairs = [];
        for (let i = 0; i < toolPaths.length; i += 1) {
            for (let j = i + 1; j < toolPaths.length; j += 1) {
                const a = toolPaths[i];
                const b = toolPaths[j];
                const tokA = mainTokenMap.get(a);
                const tokB = mainTokenMap.get(b);
                const jacc = fiveGramJaccard(tokA, tokB);
                const cos = stopwordCosine(tokA, tokB);
                if (jacc > 0.35 && cos > 0.88) {
                    dupPairs.push(`${a} <-> ${b} (5gram=${jacc.toFixed(3)}, cos=${cos.toFixed(3)})`);
                }
            }
        }
        assert.deepEqual(dupPairs, [], `Near-duplicate tool pages detected:\n${dupPairs.join('\n')}`);

        // Explicit anti-cannibalization checks vs BLOG-01
        const blogRes = await getPage('/blog/canvas-quiz-log-explained-what-professors-see');
        const tabRes = await getPage('/tools/canvas-tab-switch-test');
        assert.notEqual(parseTitle(blogRes.text), parseTitle(tabRes.text));
        assert.notEqual(parseH1s(blogRes.text)[0], parseH1s(tabRes.text)[0]);
    });

    test('T3.3 Compliance (scanEvasion), Anti-AI-Slop (scanAiSlop) & Served Bundle Secret Scan', async () => {
        const sitemapRes = await getPage('/sitemap.xml');
        const apHubRes = await getPage('/tools/ap-score-calculator');
        const apPaths = discoverApExamPaths({
            repoRoot,
            apHubHtml: apHubRes.text,
            sitemapPaths: parseSitemapUrls(sitemapRes.text).paths,
        });

        const routes = [HUB_ROUTE, ...EXPECTED_TOOLS.map((t) => t.href), ...apPaths];
        const htmlList = [];
        const evasionHits = [];
        const slopHits = [];
        const bannedClaimHits = [];

        for (const routePath of routes) {
            const res = await getPage(routePath);
            htmlList.push(res.text);

            const { text: mainText } = extractMainComparisonText(res.text);
            const attrText = extractMainAttrTexts(res.text);
            const aeoSummary = extractAeoSummaryText(res.text);
            const title = parseTitle(res.text);
            const desc = parseMetaDescription(res.text);
            const { blocks } = extractJsonLd(res.text);
            const jsonLdNoUrls = stripUrlsFromJsonLd(blocks);
            const faqText = extractFaqJsonLdText(blocks);

            for (const [region, content] of [
                ['main-text', mainText],
                ['main-attributes', attrText],
                ['aeo-summary', aeoSummary],
                ['title', title],
                ['meta-description', desc],
                ['json-ld', jsonLdNoUrls],
            ]) {
                for (const hit of scanEvasion(content)) {
                    evasionHits.push(`${routePath} [${region}] ${hit.rule}: ${hit.match} (${hit.snippet})`);
                }
            }

            for (const [region, content] of [
                ['main-text', mainText],
                ['aeo-summary', aeoSummary],
                ['title', title],
                ['meta-description', desc],
                ['faq-json-ld', faqText],
            ]) {
                for (const hit of scanAiSlop(content)) {
                    slopHits.push(`${routePath} [${region}] ${hit.rule}: ${hit.match} (${hit.snippet})`);
                }
            }

            for (const hit of scanBannedToolClaims(mainText)) {
                bannedClaimHits.push(`${routePath} ${hit.rule}: ${hit.match}`);
            }
        }

        // Verify upsell surfaces across all 49 /tools* routes:
        // 1) Inline upsell <aside> has zero shortcut jargon, explains ExamGhost, and links to / + INSTALL_URL
        // 2) Widget footer bar (data-testid="tool-widget-footer") on all 48 /tools/* routes has zero shortcut jargon,
        //    explains ExamGhost, links to / + INSTALL_URL, and rotates solver hook badges across tools/AP subpages
        // 3) Upsell headings/hooks vary across routes rather than repeating identical static copy
        const siteConfig = loadSiteConfig(repoRoot);
        const upsellHeadings = new Set();
        const apInlineBadges = new Set();
        const footerBadges = new Set();
        const footerTexts = new Set();
        const upsellErrors = [];
        const asideRe = /<aside\b[^>]*aria-label=["']ExamGhost Chrome extension and Discord community["'][^>]*>([\s\S]*?)<\/aside>/i;
        const extractBalancedFooterDiv = (html) => {
            const openRe = /<div\b[^>]*data-testid=["']tool-widget-footer["'][^>]*>/i;
            const m = openRe.exec(html);
            if (!m) return null;
            const start = m.index + m[0].length;
            const divRe = /<\/?div\b[^>]*>/gi;
            divRe.lastIndex = start;
            let depth = 1;
            let d;
            while ((d = divRe.exec(html)) !== null) {
                if (d[0].startsWith('</')) {
                    depth -= 1;
                    if (depth === 0) return html.slice(start, d.index);
                } else if (!/\/>\s*$/.test(d[0])) {
                    depth += 1;
                }
            }
            return null;
        };

        for (let i = 0; i < routes.length; i += 1) {
            const routePath = routes[i];
            const html = htmlList[i];
            const asideMatch = html.match(asideRe);
            if (!asideMatch) {
                upsellErrors.push(`${routePath}: missing inline upsell <aside>`);
                continue;
            }
            const asideHtml = asideMatch[1];
            const asideText = asideHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            if (/\bAlt\+[123S]\b/i.test(asideText) || /\bdouble[- ]?click\b/i.test(asideText)) {
                upsellErrors.push(`${routePath}: inline upsell contains shortcut jargon: "${asideText}"`);
            }
            if (!/AI\s+Chrome\s+extension/i.test(asideText) || !/quiz\s+and\s+homework\s+questions/i.test(asideText)) {
                upsellErrors.push(`${routePath}: inline upsell missing plain ExamGhost product explanation`);
            }
            if (!/href=["']\/["']/i.test(asideHtml)) {
                upsellErrors.push(`${routePath}: inline upsell missing ExamGhost homepage ("/") CTA link`);
            }
            if (!asideHtml.includes(siteConfig.INSTALL_URL)) {
                upsellErrors.push(`${routePath}: inline upsell missing INSTALL_URL CTA link`);
            }
            const h2Match = asideHtml.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
            if (h2Match) {
                upsellHeadings.add(h2Match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
            }
            if (routePath.startsWith('/tools/ap-score-calculator/')) {
                const badgeMatch =
                    asideHtml.match(/<span\b[^>]*data-testid=["']tool-upsell-badge["'][^>]*>([\s\S]*?)<\/span>/i) ??
                    asideHtml.match(/<span\b[^>]*bg-cobalt-soft[^>]*>([\s\S]*?)<\/span>/i);
                if (badgeMatch) {
                    apInlineBadges.add(badgeMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
                }
            }

            if (routePath !== HUB_ROUTE) {
                const footerHtml = extractBalancedFooterDiv(html);
                if (!footerHtml) {
                    upsellErrors.push(`${routePath}: missing widget footer bar [data-testid="tool-widget-footer"]`);
                } else {
                    const footerText = footerHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                    if (/\bAlt\+[123S]\b/i.test(footerText) || /\bdouble[- ]?click\b/i.test(footerText)) {
                        upsellErrors.push(`${routePath}: widget footer contains shortcut jargon: "${footerText}"`);
                    }
                    if (
                        !/AI\s+Chrome\s+extension/i.test(footerText) ||
                        !/quiz\s+and\s+homework\s+questions/i.test(footerText) ||
                        !/5\s+free\s+solves\s*\/\s*day,\s*no\s+card/i.test(footerText)
                    ) {
                        upsellErrors.push(`${routePath}: widget footer missing plain ExamGhost product explanation or free plan wording`);
                    }
                    if (!/href=["']\/["']/i.test(footerHtml)) {
                        upsellErrors.push(`${routePath}: widget footer missing ExamGhost homepage ("/") CTA link`);
                    }
                    if (!footerHtml.includes(siteConfig.INSTALL_URL)) {
                        upsellErrors.push(`${routePath}: widget footer missing INSTALL_URL CTA link`);
                    }
                    for (const hit of scanEvasion(footerText)) {
                        evasionHits.push(`${routePath} [widget-footer] ${hit.rule}: ${hit.match}`);
                    }
                    const fBadgeMatch = footerHtml.match(/<span\b[^>]*>([\s\S]*?)<\/span>/i);
                    if (fBadgeMatch) {
                        footerBadges.add(fBadgeMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
                    }
                    footerTexts.add(footerText);
                }
            }
        }
        assert.deepEqual(upsellErrors, [], `Inline & widget-footer upsell compliance failures:\n${upsellErrors.join('\n')}`);
        assert.ok(
            upsellHeadings.size >= 10,
            `Expected varied page-matched inline upsell headings across 49 routes, got only ${upsellHeadings.size}`
        );
        assert.ok(
            apInlineBadges.size >= 3,
            `Expected varied AP solver hook badges across 15 AP subpages, got only ${apInlineBadges.size}`
        );
        assert.ok(
            footerBadges.size >= 6,
            `Expected varied widget footer solver hook badges across 48 /tools/* routes, got only ${footerBadges.size}`
        );
        assert.ok(
            footerTexts.size >= 4,
            `Expected varied widget footer copy across 48 /tools/* routes, got only ${footerTexts.size}`
        );

        // Scan src/data/tools* TypeScript data files too
        const dataDir = path.join(repoRoot, 'src', 'data');
        if (fs.existsSync(dataDir)) {
            for (const f of fs.readdirSync(dataDir)) {
                if (!/^tools.*\.ts$/i.test(f)) continue;
                const stripped = stripTsCommentsAndTypes(fs.readFileSync(path.join(dataDir, f), 'utf8'));
                for (const hit of scanEvasion(stripped)) {
                    evasionHits.push(`src/data/${f} ${hit.rule}: ${hit.match}`);
                }
                for (const hit of scanAiSlop(stripped)) {
                    slopHits.push(`src/data/${f} ${hit.rule}: ${hit.match}`);
                }
            }
        }

        assert.deepEqual(evasionHits, [], `Evasion claims detected:\n${evasionHits.join('\n')}`);
        assert.deepEqual(slopHits, [], `AI slop detected:\n${slopHits.join('\n')}`);
        assert.deepEqual(bannedClaimHits, [], `Banned tool claims detected:\n${bannedClaimHits.join('\n')}`);

        // Static source-code compliance scan across all /tools components, pages, libs, and data (R2 + R3)
        const srcCompliance = scanToolsSourceCompliance(repoRoot);
        assert.equal(
            srcCompliance.ok,
            true,
            `Static R2/R3 source compliance failures:\n${srcCompliance.errors.join('\n')}`
        );

        // Scan served HTML + /_next/static/chunks/*.js for OPENROUTER_API_KEY / sk-or-v1- leaks
        const servedScan = await scanServedAssetsForSecrets(baseUrl, htmlList, repoRoot);
        assert.ok(servedScan.checkedChunks > 0, 'Expected >= 1 served /_next/static JS chunk to scan');
        assert.deepEqual(
            servedScan.findings,
            [],
            `Served HTML/JS secret scan failures: ${JSON.stringify(servedScan.findings)}`
        );
    });

    test('T3.4 Headless Browser Desktop (1440x900) & Mobile (390x844) Full 49-Route Layout, Console, Hydration, Sanity & Mobile Nav', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const sitemapRes = await getPage('/sitemap.xml');
        const apHubRes = await getPage('/tools/ap-score-calculator');
        const apPaths = discoverApExamPaths({
            repoRoot,
            apHubHtml: apHubRes.text,
            sitemapPaths: parseSitemapUrls(sitemapRes.text).paths,
        });

        const allRoutes = [HUB_ROUTE, ...EXPECTED_TOOLS.map((t) => t.href), ...apPaths];
        assert.equal(allRoutes.length, 49, `Expected 49 /tools routes, got ${allRoutes.length}`);

        const failures = [];

        async function runViewportWorkers(vp, workerCount = 2, recycleEvery = 25) {
            let nextIdx = 0;
            const runWorker = async () => {
                let page = await browser.newPage();
                let visitsOnPage = 0;
                try {
                    await page.setViewport(vp.width, vp.height, vp.mobile);
                    while (true) {
                        const idx = nextIdx++;
                        if (idx >= allRoutes.length) break;
                        if (visitsOnPage >= recycleEvery) {
                            await page.close();
                            page = await browser.newPage();
                            await page.setViewport(vp.width, vp.height, vp.mobile);
                            visitsOnPage = 0;
                        }
                        const routePath = allRoutes[idx];
                        visitsOnPage += 1;
                        page.resetDiagnostics();

                        const nav = await page.goto(`${baseUrl}${routePath}`);
                        const diag = page.getDiagnostics();

                        if (nav.status !== 200) {
                            failures.push(`${routePath} (${vp.name}): HTTP status ${nav.status}`);
                        }
                        if (nav.redirects.length > 0) {
                            failures.push(`${routePath} (${vp.name}): unexpected redirect ${JSON.stringify(nav.redirects)}`);
                        }

                        const layout = await page.checkLayout();
                        if (layout.scrollWidth > layout.innerWidth || layout.hasOverflow) {
                            failures.push(
                                `${routePath} (${vp.name}): horizontal overflow (${layout.scrollWidth} > ${layout.innerWidth})`
                            );
                        }
                        if (!layout.h1VisibleAboveFold) {
                            failures.push(`${routePath} (${vp.name}): H1 not visible above fold`);
                        }
                        if (!layout.widgetVisibleAboveFold) {
                            failures.push(`${routePath} (${vp.name}): interactive widget not visible above fold`);
                        }

                        const sanity = await page.checkInteractiveSanity();
                        if (!sanity.ok) {
                            failures.push(
                                `${routePath} (${vp.name}): interactive/a11y sanity failed (${JSON.stringify(sanity)})`
                            );
                        }

                        if (diag.consoleErrors.length > 0) {
                            failures.push(
                                `${routePath} (${vp.name}) consoleErrors: ${diag.consoleErrors.join('; ')}`
                            );
                        }
                        if (diag.pageErrors.length > 0) {
                            failures.push(
                                `${routePath} (${vp.name}) pageErrors: ${diag.pageErrors.join('; ')}`
                            );
                        }
                        if (diag.cspViolations.length > 0) {
                            failures.push(
                                `${routePath} (${vp.name}) cspViolations: ${diag.cspViolations.join('; ')}`
                            );
                        }
                        if (diag.failedRequests.length > 0) {
                            failures.push(
                                `${routePath} (${vp.name}) failedRequests: ${JSON.stringify(diag.failedRequests)}`
                            );
                        }

                        const hydrationMsgs = [
                            ...diag.consoleErrors,
                            ...diag.consoleWarnings,
                            ...diag.pageErrors,
                        ].filter((m) => HYDRATION_ERROR_RE.test(m));
                        if (hydrationMsgs.length > 0) {
                            failures.push(
                                `${routePath} (${vp.name}) hydration mismatch: ${hydrationMsgs.join('; ')}`
                            );
                        }
                    }
                } finally {
                    await page.close();
                }
            };

            await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
        }

        await Promise.all([
            runViewportWorkers({ name: 'desktop', width: 1440, height: 900, mobile: false }, 2, 25),
            runViewportWorkers({ name: 'mobile', width: 390, height: 844, mobile: true }, 2, 25),
        ]);

        assert.deepEqual(
            failures,
            [],
            `T3.4 49-route desktop+mobile sweep failed (${failures.length} issues):\n${failures.join('\n')}`
        );

        // Mobile Navbar drawer toggle check on /tools (strict #mobile-menu visibility + zero overflow)
        const navPage = await browser.newPage();
        try {
            await navPage.setViewport(390, 844, true);
            await navPage.goto(`${baseUrl}/tools`);
            await navPage.clickButtonMatching(/menu|navigation|open/i);
            const menuOpen = await navPage.evalJs(`(() => {
                const m = document.getElementById('mobile-menu');
                if (!m) return false;
                const style = window.getComputedStyle(m);
                const rect = m.getBoundingClientRect();
                return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
            })()`);
            assert.equal(menuOpen, true, 'Mobile Navbar #mobile-menu did not open or is missing');
            const postMenuLayout = await navPage.checkLayout();
            assert.equal(
                postMenuLayout.scrollWidth <= postMenuLayout.innerWidth,
                true,
                `Mobile menu caused horizontal overflow (${postMenuLayout.scrollWidth} > ${postMenuLayout.innerWidth})`
            );
        } finally {
            await navPage.close();
        }
    });

    test('T3.5 Real Client-Side File Downloads (.apkg, .csv, .txt, .bib, .svg, .ics, .png)', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const dlRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'examghost-tools-dl-'));
        const page = await browser.newPage();
        await page.setViewport(1440, 900, false);

        try {
            // 1. quizlet-to-anki-converter: .apkg (ZIP + collection.anki2 SQLite3), .csv (RFC 4180), .txt (#separator:tab)
            const dlAnki = path.join(dlRoot, 'quizlet');
            await page.enableDownloads(dlAnki);
            await page.goto(`${baseUrl}/tools/quizlet-to-anki-converter`);
            await page.clickSamplePreset(/sample|try|preset|example|paste\s+from\s+canvas|load/i);
            try { await page.clickButtonMatching(/convert|parse|preview/i); } catch {}
            await page.clickButtonMatching(/\.apkg|download\s+apkg|anki\s+deck/i);
            const apkg = await page.waitForDownload(dlAnki, { ext: '.apkg' });
            assert.equal(apkg.buffer[0], 0x50, 'Expected .apkg ZIP magic P');
            assert.equal(apkg.buffer[1], 0x4b, 'Expected .apkg ZIP magic K');
            const quizletSqlite = extractZipStoreEntry(apkg.buffer, 'collection.anki2');
            assert.equal(new TextDecoder().decode(quizletSqlite.subarray(0, 16)), 'SQLite format 3\0');

            await page.clickButtonMatching(/\.csv|download\s+csv|export\s+csv/i);
            const csv = await page.waitForDownload(dlAnki, { ext: '.csv' });
            const csvText = csv.buffer.toString('utf8').trim();
            const csvLines = csvText.split(/\r?\n/);
            assert.match(csvLines[0], /^Front,Back,Tags$/);
            assert.ok(csvLines.length >= 4, `Expected >= 3 data rows in quizlet CSV, got ${csvLines.length - 1}`);

            await page.clickButtonMatching(/download\s+anki\s+text/i);
            const ankiTxt = await page.waitForDownload(dlAnki, { ext: '.txt' });
            assert.match(ankiTxt.buffer.toString('utf8'), /^#separator:tab\n/);

            // 2. bibtex-citation-generator: single .bib + multi-entry .bib Library (references.bib)
            const dlBib = path.join(dlRoot, 'bib');
            await page.enableDownloads(dlBib);
            await page.goto(`${baseUrl}/tools/bibtex-citation-generator`);
            await page.clickSamplePreset(/sample|try|preset|example|load/i);
            try { await page.clickButtonMatching(/generate|format/i); } catch {}
            await page.clickButtonMatching(/download\s+\.bib/i);
            const bib = await page.waitForDownload(dlBib, { ext: '.bib' });
            assert.match(bib.buffer.toString('utf8'), /@\w+\{/);

            // Clear dlBib before multi-entry library export so waitForDownload sees the new references.bib
            fs.rmSync(dlBib, { recursive: true, force: true });
            await page.enableDownloads(dlBib);
            await page.clickButtonMatching(/add\s+to\s+\.bib\s+library/i);
            await page.clickButtonMatching(/load\s+book\s+sample/i);
            await page.clickButtonMatching(/add\s+to\s+\.bib\s+library/i);
            await page.clickButtonMatching(/download\s+\.bib/i);
            const bibLib = await page.waitForDownload(dlBib, { ext: '.bib' });
            assert.equal(bibLib.fileName, 'references.bib');
            const bibEntries = bibLib.buffer.toString('utf8').match(/@\w+\{/g) ?? [];
            assert.ok(bibEntries.length >= 2, `Expected >= 2 BibTeX entries in references.bib, got ${bibEntries.length}`);

            // 3. sentence-diagrammer: .svg
            const dlSvg = path.join(dlRoot, 'svg');
            await page.enableDownloads(dlSvg);
            await page.goto(`${baseUrl}/tools/sentence-diagrammer`);
            await page.clickSamplePreset(/sample|try|preset|example|load/i);
            try { await page.clickButtonMatching(/diagram|generate|analyze/i); } catch {}
            await page.clickButtonMatching(/download\s+\.svg/i);
            const svg = await page.waitForDownload(dlSvg, { ext: '.svg' });
            const sentSvgStr = svg.buffer.toString('utf8');
            assert.match(sentSvgStr, /xmlns=/i);
            assert.match(sentSvgStr, /viewBox=/i);
            assert.match(sentSvgStr, /<line\b/i);
            assert.match(sentSvgStr, /<text\b/i);
            assert.match(sentSvgStr, /<\/svg>/i);

            // 4. curve-fitting-calculator: .svg (curve-fit-*.svg)
            const dlCurve = path.join(dlRoot, 'curve');
            await page.enableDownloads(dlCurve);
            await page.goto(`${baseUrl}/tools/curve-fitting-calculator`);
            await page.clickButtonMatching(/Ohm's Law Lab|Projectile Motion/i);
            await page.clickButtonMatching(/^SVG$/i);
            const curveSvg = await page.waitForDownload(dlCurve, { ext: '.svg' });
            assert.match(curveSvg.fileName, /^curve-fit-.*\.svg$/i);
            const curveSvgStr = curveSvg.buffer.toString('utf8');
            assert.ok(curveSvgStr.includes('xmlns="http://www.w3.org/2000/svg"'));
            assert.match(curveSvgStr, /viewBox="/i);
            assert.match(curveSvgStr, /<polyline\b/i);
            assert.match(curveSvgStr, /<circle\b/i);
            assert.match(curveSvgStr, /<\/svg>/i);

            // 5. ai-study-schedule-generator: .ics (RFC 5545 CRLF + <= 75-octet lines)
            const dlIcs = path.join(dlRoot, 'ics');
            await page.enableDownloads(dlIcs);
            if (isLiveAiEnabled()) {
                await page.setExtraHeaders({ 'x-forwarded-for': '203.0.113.71' });
            }
            await page.goto(`${baseUrl}/tools/ai-study-schedule-generator`);
            await page.clickSamplePreset();
            const runSchedule = async () => {
                await page.clickButtonMatching(/generate|create|build/i);
                const poll = await page.evalJs(`new Promise((resolve) => {
                    const deadline = Date.now() + 60000;
                    const check = () => {
                        const alertEl = document.querySelector('main [role="alert"]');
                        if (alertEl) {
                            resolve({ status: 'alert', message: (alertEl.innerText || '').trim() });
                            return;
                        }
                        const btn = [...document.querySelectorAll('main button')].find((b) => /download\\s+\\.ics/i.test(b.textContent || ''));
                        if (btn) {
                            resolve({ status: 'ok' });
                            return;
                        }
                        if (Date.now() > deadline) {
                            resolve({ status: 'timeout' });
                            return;
                        }
                        setTimeout(check, 200);
                    };
                    setTimeout(check, 250);
                })`, { timeoutMs: 70_000 });
                assert.equal(poll?.status, 'ok', `ai-study-schedule-generator failed before .ics download: ${JSON.stringify(poll)}`);
            };
            if (isLiveAiEnabled()) {
                await runSchedule();
            } else {
                await page.withRouteMock(
                    (url) => url.includes('/api/tools/ai'),
                    () => ({
                        status: 200,
                        body: buildMockAiResponse('ai-study-schedule-generator', 'mock/test'),
                    }),
                    runSchedule
                );
            }
            await page.clickButtonMatching(/download\s+\.ics/i);
            const ics = await page.waitForDownload(dlIcs, { ext: '.ics' });
            const icsStr = ics.buffer.toString('utf8');
            assert.equal(/(?<!\r)\n/.test(icsStr), false, 'Downloaded .ics must use CRLF line endings exclusively');
            for (const physicalLine of icsStr.split('\r\n').filter(Boolean)) {
                assert.ok(
                    Buffer.byteLength(physicalLine, 'utf8') <= 75,
                    `Downloaded .ics line > 75 octets: ${physicalLine}`
                );
            }
            const unfoldedIcs = icsStr.replace(/\r\n /g, '');
            assert.match(unfoldedIcs, /BEGIN:VCALENDAR/);
            assert.match(unfoldedIcs, /VERSION:2\.0/);
            assert.match(unfoldedIcs, /PRODID:/);
            assert.match(unfoldedIcs, /UID:examghost-study-/);
            assert.match(unfoldedIcs, /DTSTART:\d{8}T\d{6}/);
            assert.match(unfoldedIcs, /DTEND:\d{8}T\d{6}/);
            assert.match(unfoldedIcs, /END:VCALENDAR/);

            // 6. ai-flashcard-generator: .apkg, .csv, and .txt
            const dlFlash = path.join(dlRoot, 'flash');
            await page.enableDownloads(dlFlash);
            if (isLiveAiEnabled()) {
                await page.setExtraHeaders({ 'x-forwarded-for': '203.0.113.72' });
            }
            await page.goto(`${baseUrl}/tools/ai-flashcard-generator`);
            await page.clickSamplePreset();
            const runFlash = async () => {
                await page.clickButtonMatching(/generate|create/i);
                const poll = await page.evalJs(`new Promise((resolve) => {
                    const deadline = Date.now() + 60000;
                    const check = () => {
                        const alertEl = document.querySelector('main [role="alert"]');
                        if (alertEl) {
                            resolve({ status: 'alert', message: (alertEl.innerText || '').trim() });
                            return;
                        }
                        const btn = [...document.querySelectorAll('main button')].find((b) => /\\.apkg|download\\s+apkg/i.test(b.textContent || ''));
                        if (btn) {
                            resolve({ status: 'ok' });
                            return;
                        }
                        if (Date.now() > deadline) {
                            resolve({ status: 'timeout' });
                            return;
                        }
                        setTimeout(check, 200);
                    };
                    setTimeout(check, 250);
                })`, { timeoutMs: 70_000 });
                assert.equal(poll?.status, 'ok', `ai-flashcard-generator failed before .apkg download: ${JSON.stringify(poll)}`);
            };
            if (isLiveAiEnabled()) {
                await runFlash();
            } else {
                await page.withRouteMock(
                    (url) => url.includes('/api/tools/ai'),
                    () => ({
                        status: 200,
                        body: buildMockAiResponse('ai-flashcard-generator', 'mock/test'),
                    }),
                    runFlash
                );
            }
            await page.clickButtonMatching(/\.apkg|download\s+apkg/i);
            const flashApkg = await page.waitForDownload(dlFlash, { ext: '.apkg' });
            assert.equal(flashApkg.buffer[0], 0x50, 'Expected AI flashcard .apkg ZIP magic P');
            assert.equal(flashApkg.buffer[1], 0x4b, 'Expected AI flashcard .apkg ZIP magic K');
            const flashSqlite = extractZipStoreEntry(flashApkg.buffer, 'collection.anki2');
            assert.equal(new TextDecoder().decode(flashSqlite.subarray(0, 16)), 'SQLite format 3\0');

            await page.clickButtonMatching(/download\s+\.csv/i);
            const flashCsv = await page.waitForDownload(dlFlash, { ext: '.csv' });
            const flashCsvLines = flashCsv.buffer.toString('utf8').trim().split(/\r?\n/);
            assert.equal(flashCsvLines[0], 'Front,Back,Type,Tag');
            assert.ok(flashCsvLines.length >= 2, 'Expected >= 1 card row in AI flashcard CSV');

            await page.clickButtonMatching(/download\s+anki\s+\.txt/i);
            const flashTxt = await page.waitForDownload(dlFlash, { ext: '.txt' });
            assert.match(flashTxt.buffer.toString('utf8'), /^#separator:tab\n/);

            // 7. ai-venn-diagram-generator: 2-circle & 3-circle .svg + 2x .png (IHDR dimensions & payload)
            const dlVenn = path.join(dlRoot, 'venn');
            await page.enableDownloads(dlVenn);
            if (isLiveAiEnabled()) {
                await page.setExtraHeaders({ 'x-forwarded-for': '203.0.113.73' });
            }
            await page.goto(`${baseUrl}/tools/ai-venn-diagram-generator`);
            await page.clickSamplePreset();
            const runVenn = async () => {
                await page.clickButtonMatching(/generate|create|build/i);
                const poll = await page.evalJs(`new Promise((resolve) => {
                    const deadline = Date.now() + 60000;
                    const check = () => {
                        const alertEl = document.querySelector('main [role="alert"]');
                        if (alertEl) {
                            resolve({ status: 'alert', message: (alertEl.innerText || '').trim() });
                            return;
                        }
                        const btn = [...document.querySelectorAll('main button')].find((b) => /\\.svg|download\\s+svg/i.test(b.textContent || ''));
                        if (btn) {
                            resolve({ status: 'ok' });
                            return;
                        }
                        if (Date.now() > deadline) {
                            resolve({ status: 'timeout' });
                            return;
                        }
                        setTimeout(check, 200);
                    };
                    setTimeout(check, 250);
                })`, { timeoutMs: 70_000 });
                assert.equal(poll?.status, 'ok', `ai-venn-diagram-generator failed before .svg download: ${JSON.stringify(poll)}`);
            };
            if (isLiveAiEnabled()) {
                await runVenn();
            } else {
                await page.withRouteMock(
                    (url) => url.includes('/api/tools/ai'),
                    () => ({
                        status: 200,
                        body: buildMockAiResponse('ai-venn-diagram-generator', 'mock/test'),
                    }),
                    runVenn
                );
            }
            await page.clickButtonMatching(/\.svg|download\s+svg/i);
            const vennSvg2 = await page.waitForDownload(dlVenn, { ext: '.svg' });
            assert.ok(vennSvg2.buffer.toString('utf8').includes('viewBox="0 0 880 540"'));

            await page.clickButtonMatching(/\.png|download\s+png/i);
            const vennPng2 = await page.waitForDownload(dlVenn, { ext: '.png' });
            const dims2 = parsePngDimensions(vennPng2.buffer);
            assert.deepEqual(dims2, { width: 1760, height: 1080 }, 'Expected 2x 2-circle Venn PNG (1760x1080)');
            assert.ok(vennPng2.buffer.length > 5000, `Expected non-trivial 2-circle PNG (>5000 bytes), got ${vennPng2.buffer.length}`);

            // 3-circle Venn SVG + 2x PNG
            fs.rmSync(dlVenn, { recursive: true, force: true });
            await page.enableDownloads(dlVenn);
            if (isLiveAiEnabled()) {
                await page.setExtraHeaders({ 'x-forwarded-for': '203.0.113.74' });
            }
            await page.clickButtonMatching(/Sample 3-Circle/i);
            const mockVenn3 = {
                ok: true,
                tool: 'ai-venn-diagram-generator',
                model: 'mock/test',
                cached: false,
                result: {
                    title: 'Conditioning & Learning Comparison',
                    circleCount: 3,
                    sets: [
                        { id: 'A', label: 'Classical Conditioning', uniqueItems: ['Pavlovian stimulus pairing'] },
                        { id: 'B', label: 'Operant Conditioning', uniqueItems: ['Reinforcement schedules'] },
                        { id: 'C', label: 'Observational Learning', uniqueItems: ['Social modeling'] },
                    ],
                    intersections: [
                        { region: 'AB', label: 'A & B', items: ['Associative learning'] },
                        { region: 'AC', label: 'A & C', items: ['Cue-triggered behavior'] },
                        { region: 'BC', label: 'B & C', items: ['Consequence sensitivity'] },
                        { region: 'ABC', label: 'All 3', items: ['Behavior acquisition'] },
                    ],
                    studyTakeaway: 'Distinguish reflexive pairing, reinforcement, and modeling.',
                },
            };
            if (isLiveAiEnabled()) {
                await runVenn();
            } else {
                await page.withRouteMock(
                    (url) => url.includes('/api/tools/ai'),
                    () => ({ status: 200, body: mockVenn3 }),
                    runVenn
                );
            }
            await page.clickButtonMatching(/\.svg|download\s+svg/i);
            const vennSvg3 = await page.waitForDownload(dlVenn, { ext: '.svg' });
            assert.ok(vennSvg3.buffer.toString('utf8').includes('viewBox="0 0 920 680"'));

            await page.clickButtonMatching(/\.png|download\s+png/i);
            const vennPng3 = await page.waitForDownload(dlVenn, { ext: '.png' });
            const dims3 = parsePngDimensions(vennPng3.buffer);
            assert.deepEqual(dims3, { width: 1840, height: 1360 }, 'Expected 2x 3-circle Venn PNG (1840x1360)');
            assert.ok(vennPng3.buffer.length > 5000, `Expected non-trivial 3-circle PNG (>5000 bytes), got ${vennPng3.buffer.length}`);
        } finally {
            await page.close();
            fs.rmSync(dlRoot, { recursive: true, force: true });
        }
    });

    test('T3.6 Post-Success Upsell Toast: Initial Absence, AI & Deterministic Triggers, Non-Blocking Layout, Links, Dismissal & Session Throttling', async (t) => {
        if (!browser) {
            t.skip('CDP disabled (--no-cdp)');
            return;
        }

        const siteConfig = loadSiteConfig(repoRoot);
        const page = await browser.newPage();

        const waitForToast = async (timeoutMs = 4500) => {
            return page.evalJs(`new Promise((resolve) => {
                const deadline = Date.now() + ${timeoutMs};
                const check = () => {
                    const el = document.querySelector('[data-testid="tool-post-success-toast"]');
                    if (el) {
                        const style = window.getComputedStyle(el);
                        const rect = el.getBoundingClientRect();
                        if (style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0) {
                            const anchors = [...el.querySelectorAll('a')].map((a) => ({
                                href: a.getAttribute('href') || '',
                                text: (a.textContent || '').replace(/\\s+/g, ' ').trim(),
                            }));
                            const buttons = [...el.querySelectorAll('button')].map((b) => {
                                const br = b.getBoundingClientRect();
                                return {
                                    ariaLabel: b.getAttribute('aria-label') || '',
                                    text: (b.textContent || '').replace(/\\s+/g, ' ').trim(),
                                    width: br.width,
                                    height: br.height,
                                };
                            });
                            resolve({
                                found: true,
                                role: el.getAttribute('role'),
                                ariaLabel: el.getAttribute('aria-label'),
                                ariaModal: el.getAttribute('aria-modal'),
                                hasModalDescendant: Boolean(el.querySelector('[aria-modal="true"]')),
                                text: (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim(),
                                anchors,
                                buttons,
                            });
                            return;
                        }
                    }
                    if (Date.now() > deadline) {
                        resolve({ found: false });
                        return;
                    }
                    setTimeout(check, 100);
                };
                check();
            })`, { timeoutMs: timeoutMs + 2000 });
        };

        try {
            await page.setViewport(1440, 900, false);

            // 1. Negative initial load check across AI, deterministic, and AP subpages
            for (const route of [
                '/tools/ai-answer-generator',
                '/tools/quizlet-to-anki-converter',
                '/tools/ap-score-calculator/ap-calculus-ab',
            ]) {
                await page.goto(`${baseUrl}${route}`);
                await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);
                await page.evalJs(`new Promise((r) => setTimeout(r, 1500))`);
                const earlyToast = await page.evalJs(
                    `document.querySelector('[data-testid="tool-post-success-toast"]') !== null`
                );
                assert.equal(earlyToast, false, `${route}: post-success toast must NOT appear on initial load`);
            }

            // 2. AI tool trigger (ai-answer-generator) + non-blocking proof + R2 compliance
            if (isLiveAiEnabled()) {
                await page.setExtraHeaders({ 'x-forwarded-for': '203.0.113.75' });
            }
            await page.goto(`${baseUrl}/tools/ai-answer-generator`);
            await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);
            await page.clickSamplePreset();

            const runAiAnswer = async () => {
                await page.clickButtonMatching(/generate|explain|answer|solve/i);
                const ok = await page.evalJs(`new Promise((resolve) => {
                    const deadline = Date.now() + 60000;
                    const check = () => {
                        const alertEl = document.querySelector('main [role="alert"]');
                        if (alertEl) {
                            resolve({ status: 'alert', message: (alertEl.innerText || '').trim() });
                            return;
                        }
                        if (/Generated via/i.test(document.querySelector('main')?.innerText || '')) {
                            resolve({ status: 'ok' });
                            return;
                        }
                        if (Date.now() > deadline) {
                            resolve({ status: 'timeout' });
                            return;
                        }
                        setTimeout(check, 150);
                    };
                    setTimeout(check, 200);
                })`, { timeoutMs: 70_000 });
                assert.equal(ok?.status, 'ok', `ai-answer-generator failed: ${JSON.stringify(ok)}`);
            };
            if (isLiveAiEnabled()) {
                await runAiAnswer();
            } else {
                await page.withRouteMock(
                    (url) => url.includes('/api/tools/ai'),
                    () => ({
                        status: 200,
                        body: buildMockAiResponse('ai-answer-generator', 'mock/test'),
                    }),
                    runAiAnswer
                );
            }

            const toastInfo = await waitForToast(4500);
            assert.equal(toastInfo?.found, true, 'Expected ToolPostSuccessToast to appear after AI completion');
            assert.equal(toastInfo.role, 'region');
            assert.equal(toastInfo.ariaLabel, 'ExamGhost study extension suggestion');
            assert.notEqual(toastInfo.ariaModal, 'true', 'Post-success toast must not be modal');
            assert.equal(toastInfo.hasModalDescendant, false, 'Post-success toast must not wrap modal backdrop');

            assert.equal(
                toastInfo.anchors.some((a) => a.href === siteConfig.INSTALL_URL),
                true,
                `Toast missing INSTALL_URL (${siteConfig.INSTALL_URL}) anchor`
            );
            assert.equal(
                toastInfo.anchors.some((a) => a.href === '/'),
                true,
                'Toast missing homepage ("/") CTA anchor'
            );
            assert.equal(
                toastInfo.anchors.some((a) => a.href === siteConfig.DISCORD_URL),
                true,
                `Toast missing DISCORD_URL (${siteConfig.DISCORD_URL}) anchor`
            );
            assert.match(toastInfo.text, /5\s+free\s+solves\s*\/\s*day,\s*no\s+card/i);
            assert.match(toastInfo.text, /AI\s+Chrome\s+extension/i);
            assert.match(toastInfo.text, /quiz\s+and\s+homework\s+questions/i);
            assert.equal(
                /\bAlt\+[123S]\b|\bdouble[- ]?click\b/i.test(toastInfo.text),
                false,
                'Toast must not show Alt+1/2/3/S or Double-click shortcut jargon'
            );
            assert.deepEqual(scanEvasion(toastInfo.text), [], 'Toast text failed scanEvasion');

            for (const cta of [...toastInfo.anchors, ...toastInfo.buttons]) {
                assert.equal(
                    cta.text.includes('\u2014'),
                    false,
                    `Toast CTA "${cta.text}" must not contain em-dash`
                );
            }

            // Non-blocking proof: AI result heading is unobstructed via elementFromPoint & Copy works while toast is open
            const unobstructed = await page.evalJs(`(() => {
                const heading = document.querySelector('main h3');
                const main = document.querySelector('main');
                if (!heading || !main) return false;
                heading.scrollIntoView({ block: 'center' });
                const r = heading.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                const toast = document.querySelector('[data-testid="tool-post-success-toast"]');
                return Boolean(hit && main.contains(hit) && (!toast || !toast.contains(hit)));
            })()`);
            assert.equal(unobstructed, true, 'Post-success toast obscured or blocked <main> AI output');

            // Clicking Copy in AiResultHeader while toast is open succeeds
            await page.clickButtonMatching(/^Copy$/i);
            const copiedState = await page.evalJs(
                `[...document.querySelectorAll('main button')].some((b) => /Copied/i.test(b.textContent || ''))`
            );
            assert.equal(copiedState, true, 'Copy action in AiResultHeader failed while toast was visible');

            // 3. Dismiss via X button (>= 44x44px) + sessionStorage persistence across reload
            const closeBtn = toastInfo.buttons.find(
                (b) => b.ariaLabel === 'Dismiss study extension suggestion'
            );
            assert.ok(closeBtn, 'Missing button with aria-label="Dismiss study extension suggestion"');
            assert.ok(
                closeBtn.width >= 44 && closeBtn.height >= 44,
                `Dismiss X button touch target too small (${closeBtn.width}x${closeBtn.height}, expected >=44x44)`
            );
            await page.clickSelector('button[aria-label="Dismiss study extension suggestion"]');
            await page.evalJs(`new Promise((r) => setTimeout(r, 150))`);

            const afterX = await page.evalJs(`({
                present: document.querySelector('[data-testid="tool-post-success-toast"]') !== null,
                flag: sessionStorage.getItem('eg_tool_upsell_dismissed')
            })`);
            assert.equal(afterX.present, false, 'Toast did not close after clicking X');
            assert.equal(afterX.flag, '1', 'eg_tool_upsell_dismissed must be "1" after X dismiss');

            // Reload WITHOUT clearing sessionStorage -> subsequent AI completion must remain throttled
            if (isLiveAiEnabled()) {
                await page.setExtraHeaders({ 'x-forwarded-for': '203.0.113.76' });
            }
            await page.goto(`${baseUrl}/tools/ai-answer-generator`);
            await page.clickSamplePreset();
            if (isLiveAiEnabled()) {
                await runAiAnswer();
            } else {
                await page.withRouteMock(
                    (url) => url.includes('/api/tools/ai'),
                    () => ({
                        status: 200,
                        body: buildMockAiResponse('ai-answer-generator', 'mock/test'),
                    }),
                    runAiAnswer
                );
            }
            await page.evalJs(`new Promise((r) => setTimeout(r, 1800))`);
            const throttledToast = await page.evalJs(
                `document.querySelector('[data-testid="tool-post-success-toast"]') !== null`
            );
            assert.equal(throttledToast, false, 'Toast re-appeared despite eg_tool_upsell_dismissed="1"');

            // 4. Clear sessionStorage, trigger Copy -> appears -> dismiss via "Maybe later"
            await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);
            await page.clickButtonMatching(/^Copy$/i);
            const copyToast = await waitForToast(3000);
            assert.equal(copyToast?.found, true, 'Toast did not appear after clearing sessionStorage and clicking Copy');
            await page.clickButtonMatching(/Maybe later/i);
            await page.evalJs(`new Promise((r) => setTimeout(r, 150))`);
            assert.equal(
                await page.evalJs(`sessionStorage.getItem('eg_tool_upsell_dismissed')`),
                '1'
            );

            // 5. Deterministic trigger + mobile 390x844 zero-overflow + real CDP Escape key dismissal
            await page.setViewport(390, 844, true);
            await page.goto(`${baseUrl}/tools/quizlet-to-anki-converter`);
            await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);
            await page.clickSamplePreset(/sample|try|preset|example|paste\s+from\s+canvas|load/i);
            await page.clickButtonMatching(/Copy Anki TSV/i);
            const detToast = await waitForToast(3000);
            assert.equal(detToast?.found, true, 'Toast did not appear on deterministic Quizlet Copy Anki TSV action');
            const mobileToastLayout = await page.checkLayout();
            assert.equal(
                mobileToastLayout.scrollWidth <= mobileToastLayout.innerWidth,
                true,
                `Toast caused horizontal overflow at 390x844 (${mobileToastLayout.scrollWidth} > ${mobileToastLayout.innerWidth})`
            );

            await page.pressKey('Escape');
            await page.evalJs(`new Promise((r) => setTimeout(r, 150))`);
            assert.equal(
                await page.evalJs(`document.querySelector('[data-testid="tool-post-success-toast"]') === null`),
                true,
                'Toast did not close after CDP Escape key'
            );
            assert.equal(
                await page.evalJs(`sessionStorage.getItem('eg_tool_upsell_dismissed')`),
                '1'
            );

            // 6. Verify Canvas simulator deterministic trigger also emits post-success toast
            await page.goto(`${baseUrl}/tools/canvas-tab-switch-test`);
            await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);
            await page.clickButtonMatching(/Simulate/i);
            const simToast = await waitForToast(3000);
            assert.equal(simToast?.found, true, 'Toast did not appear on canvas-tab-switch-test Simulate action');

            // 7. Verify main /tools hub page also surfaces the upsell popup cleanly on mobile without overflow or shortcut jargon
            await page.goto(`${baseUrl}/tools`);
            await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);
            await page.clickButtonMatching(/Math & STEM/i);
            const hubToast = await waitForToast(3500);
            assert.equal(hubToast?.found, true, 'Expected upsell popup on main /tools hub page');
            assert.equal(hubToast.anchors.some((a) => a.href === siteConfig.INSTALL_URL), true, 'Hub popup missing INSTALL_URL');
            assert.equal(hubToast.anchors.some((a) => a.href === '/'), true, 'Hub popup missing homepage "/" CTA');
            assert.match(hubToast.text, /AI\s+Chrome\s+extension/i);
            assert.match(hubToast.text, /quiz\s+and\s+homework\s+questions/i);
            assert.match(hubToast.text, /5\s+free\s+solves\s*\/\s*day,\s*no\s+card/i);
            assert.equal(
                /\bAlt\+[123S]\b|\bdouble[- ]?click\b/i.test(hubToast.text),
                false,
                'Hub popup must not contain shortcut jargon'
            );
            assert.deepEqual(scanEvasion(hubToast.text), [], 'Hub popup text failed scanEvasion');
            const hubMobileLayout = await page.checkLayout();
            assert.equal(
                hubMobileLayout.scrollWidth <= hubMobileLayout.innerWidth,
                true,
                `Hub popup caused horizontal overflow at 390x844 (${hubMobileLayout.scrollWidth} > ${hubMobileLayout.innerWidth})`
            );
            await page.pressKey('Escape');
            await page.evalJs(`new Promise((r) => setTimeout(r, 150))`);
            assert.equal(
                await page.evalJs(`document.querySelector('[data-testid="tool-post-success-toast"]') === null`),
                true,
                'Hub popup did not close on Escape'
            );

            // 8. Verify /tools hub autoShowDelayMs={2200} idle timer triggers popup without clicking any filter
            await page.evalJs(`sessionStorage.removeItem('eg_tool_upsell_dismissed')`);
            await page.goto(`${baseUrl}/tools`);
            const earlyHubAutoToast = await page.evalJs(
                `document.querySelector('[data-testid="tool-post-success-toast"]') !== null`
            );
            assert.equal(earlyHubAutoToast, false, '/tools hub popup must not appear immediately on initial paint');
            const autoHubToast = await waitForToast(4500);
            assert.equal(autoHubToast?.found, true, 'Expected /tools hub popup to auto-show after 2.2s idle timer');
            assert.equal(autoHubToast.anchors.some((a) => a.href === siteConfig.INSTALL_URL), true, 'Auto-shown hub popup missing INSTALL_URL');
            assert.equal(autoHubToast.anchors.some((a) => a.href === '/'), true, 'Auto-shown hub popup missing "/" CTA');
            assert.equal(autoHubToast.anchors.some((a) => a.href === siteConfig.DISCORD_URL), true, 'Auto-shown hub popup missing DISCORD_URL');
            assert.match(autoHubToast.text, /AI\s+Chrome\s+extension/i);
            assert.match(autoHubToast.text, /quiz\s+and\s+homework\s+questions/i);
            assert.match(autoHubToast.text, /5\s+free\s+solves\s*\/\s*day,\s*no\s+card/i);
            assert.equal(
                /\bAlt\+[123S]\b|\bdouble[- ]?click\b/i.test(autoHubToast.text),
                false,
                'Auto-shown hub popup must not contain shortcut jargon'
            );
            assert.deepEqual(scanEvasion(autoHubToast.text), [], 'Auto-shown hub popup failed scanEvasion');
            const autoHubMobileLayout = await page.checkLayout();
            assert.equal(
                autoHubMobileLayout.scrollWidth <= autoHubMobileLayout.innerWidth,
                true,
                `Auto-shown hub popup caused horizontal overflow at 390x844 (${autoHubMobileLayout.scrollWidth} > ${autoHubMobileLayout.innerWidth})`
            );
            await page.pressKey('Escape');
            await page.evalJs(`new Promise((r) => setTimeout(r, 150))`);
            assert.equal(
                await page.evalJs(`document.querySelector('[data-testid="tool-post-success-toast"]') === null`),
                true,
                'Auto-shown hub popup did not close on Escape'
            );
        } finally {
            await page.close();
        }
    });
});
