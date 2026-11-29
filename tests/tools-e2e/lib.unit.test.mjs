import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { buildMockAiResponse, buildMockAiResult } from './lib/ai-mocks.mjs';
import {
    isIgnoredLocalPlatformAsset,
    isIgnoredLocalPlatformLogEntry,
    launchBrowser,
    parseDevToolsWsUrl,
} from './lib/cdp.mjs';
import {
    countMainWords,
    extractAeoSummaryText,
    parseMarkdownAlternates,
    parseOpenGraphMeta,
    parseTwitterMeta,
    scanAiSlop,
    scanBannedToolClaims,
    scanDoubleNumberedSteps,
    scanEmDashViolations,
    scanEvasion,
    scanRenderedLeaks,
    scanToolsSourceCompliance,
    validateJsonLdGraphIds,
    validateNoLoginGate,
    validateToolJsonLd,
    validateToolUpsells,
    validateToolsHubJsonLd,
} from './lib/compliance-and-schema.mjs';
import { getRepoRoot, parseCliArgs, parseTierList } from './lib/runner.mjs';
import {
    extractNextStaticScriptPaths,
    scanTextForSecrets,
} from './lib/security-scanner.mjs';
import {
    AI_SAMPLE_INPUTS,
    AI_TOOLS,
    DETERMINISTIC_TOOLS,
    EXPECTED_TOOLS,
    loadSiteConfig,
    loadToolsRegistryFromRepo,
} from './lib/tools-registry.mjs';
import { loadTsModule, resolveTsFile } from './lib/ts-loader.mjs';

const repoRoot = getRepoRoot();

describe('tools-e2e unit tests — CLI runner parsing', () => {
    test('parseCliArgs handles defaults and valid combinations', () => {
        const def = parseCliArgs([]);
        assert.equal(def.help, false);
        assert.equal(def.skipBuild, false);
        assert.equal(def.baseUrl, null);
        assert.equal(def.liveAi, false);
        assert.equal(def.noCdp, false);
        assert.deepEqual([...def.tiers], [1, 2, 3, 4, 5]);

        const custom1 = parseCliArgs([
            '--skip-build',
            '--tier=2,4',
            '--base-url=http://127.0.0.1:3000/',
            '--live-ai',
            '--no-cdp',
        ]);
        assert.equal(custom1.skipBuild, true);
        assert.equal(custom1.baseUrl, 'http://127.0.0.1:3000');
        assert.equal(custom1.liveAi, true);
        assert.equal(custom1.noCdp, true);
        assert.deepEqual([...custom1.tiers].sort(), [2, 4]);

        const custom2 = parseCliArgs(['--tier', '1, 3', '--base-url', 'https://example.com///']);
        assert.deepEqual([...custom2.tiers].sort(), [1, 3]);
        assert.equal(custom2.baseUrl, 'https://example.com');

        const tier5Only = parseCliArgs(['--tier=5']);
        assert.deepEqual([...tier5Only.tiers], [5]);

        const tierRange = parseCliArgs(['--tier=1-5']);
        assert.deepEqual([...tierRange.tiers], [1, 2, 3, 4, 5]);

        const help = parseCliArgs(['-h']);
        assert.equal(help.help, true);
    });

    test('parseCliArgs and parseTierList reject invalid arguments', () => {
        assert.throws(() => parseTierList('0'), /Invalid tier/);
        assert.throws(() => parseTierList('6'), /Invalid tier/);
        assert.throws(() => parseTierList('5-2'), /Invalid tier/);
        assert.throws(() => parseTierList('abc'), /Invalid tier/);
        assert.throws(() => parseTierList('1a'), /Invalid tier/);
        assert.throws(() => parseTierList('1,,2'), /Invalid tier/);
        assert.throws(() => parseTierList(',1'), /Invalid tier/);
        assert.throws(() => parseTierList(''), /At least one tier/);
        assert.throws(() => parseCliArgs(['--bogus']), /Unknown CLI argument/);
        assert.throws(() => parseCliArgs(['--base-url']), /requires a URL/);
        assert.throws(() => parseCliArgs(['--base-url', '--skip-build']), /must start with http/);
        assert.throws(() => parseCliArgs(['--base-url=/']), /requires a non-empty URL/);
        assert.throws(() => parseCliArgs(['--tier']), /requires a comma-separated/);
    });
});

describe('tools-e2e unit tests — tools registry & site config', () => {
    test('EXPECTED_TOOLS contains exact 33 tools (18 deterministic + 15 AI), aligned sample inputs & AI mocks', () => {
        assert.equal(EXPECTED_TOOLS.length, 33);
        assert.equal(DETERMINISTIC_TOOLS.length, 18);
        assert.equal(AI_TOOLS.length, 15);

        const mathSolvers = EXPECTED_TOOLS.filter((t) => t.schemaVariant === 'mathsolver');
        assert.equal(mathSolvers.length, 6);

        const howTos = EXPECTED_TOOLS.filter((t) => t.schemaVariant === 'howto');
        assert.equal(howTos.length, 6);

        const uniqueSlugs = new Set(EXPECTED_TOOLS.map((t) => t.slug));
        assert.equal(uniqueSlugs.size, 33);

        for (const aiTool of AI_TOOLS) {
            const sample = AI_SAMPLE_INPUTS[aiTool.slug];
            assert.ok(sample, `Missing sample input for ${aiTool.slug}`);
            assert.equal('text' in sample, false, `${aiTool.slug}: AI_SAMPLE_INPUTS must not use invalid "text" key`);
            const mockRes = buildMockAiResponse(aiTool.slug);
            assert.equal(mockRes.ok, true);
            assert.equal(mockRes.tool, aiTool.slug);
            assert.ok(mockRes.result && typeof mockRes.result === 'object');
        }

        // Spot-check critical AiToolResultMap schemas (openrouter.ts)
        const venn = buildMockAiResult('ai-venn-diagram-generator');
        assert.equal(Array.isArray(venn.sets), true);
        assert.equal(Array.isArray(venn.intersections), true);
        const sched = buildMockAiResult('ai-study-schedule-generator');
        assert.equal(Array.isArray(sched.sessions), true);
        const cheat = buildMockAiResult('ai-cheat-sheet-generator');
        assert.equal(Array.isArray(cheat.sections[0].items), true);
    });

    test('loadToolsRegistryFromRepo parses TOOLS, AP_EXAMS, and ALL_TOOL_ROUTES', () => {
        const reg = loadToolsRegistryFromRepo(repoRoot);
        assert.equal(reg.exists, true);
        assert.equal(reg.tools.length, 33);
        assert.ok(reg.apExams.length >= 12);
        assert.ok(
            reg.allToolRoutes.length >= 1 + 33 + 12,
            `Expected allToolRoutes >= 46, got ${reg.allToolRoutes.length}`
        );
    });

    test('loadSiteConfig extracts INSTALL_URL, DISCORD_URL, and DEMO_URL from src/components/home/config.ts', () => {
        const cfg = loadSiteConfig(repoRoot);
        assert.match(cfg.INSTALL_URL, /^https?:\/\//);
        assert.match(cfg.DISCORD_URL, /^https?:\/\//);
        assert.equal(cfg.DEMO_URL, '/canvas-quiz-solver-free-demo');
    });
});

describe('tools-e2e unit tests — security-scanner.mjs', () => {
    test('catches synthetic sk-or-v1 leaks (including non-word-boundary prefix) and hardcoded assignments', () => {
        const fakeKey = 'sk-or-v1-' + 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6';
        const chunkHit = scanTextForSecrets(`const k = "${fakeKey}";`, {
            fileLabel: '/_next/static/chunks/main.js',
        });
        assert.equal(chunkHit.length, 1);
        assert.equal(chunkHit[0].rule, 'openrouter-key-prefix');

        const prefixedHit = scanTextForSecrets(`const x = "X_${fakeKey}";`, {
            fileLabel: 'prefixed.js',
        });
        assert.equal(prefixedHit.length, 1);
        assert.equal(prefixedHit[0].rule, 'openrouter-key-prefix');

        const exactSecret = 'custom-secret-token-9876543210';
        const exactHit = scanTextForSecrets(`window.__KEY="${exactSecret}";`, {
            exactKey: exactSecret,
            fileLabel: 'bundle.js',
        });
        assert.ok(exactHit.some((f) => f.rule === 'exact-env-openrouter-key'));

        const assignHit = scanTextForSecrets(`OPENROUTER_API_KEY: "live_secret_value_1234567890"`, {
            fileLabel: 'src/lib/bad.ts',
        });
        assert.ok(assignHit.some((f) => f.rule === 'hardcoded-openrouter-assignment'));

        const safeServerCode = `
            const apiKey = process.env.OPENROUTER_API_KEY;
            if (!apiKey) throw new Error('Missing OPENROUTER_API_KEY');
        `;
        assert.deepEqual(scanTextForSecrets(safeServerCode, { exactKey: fakeKey }), []);
    });

    test('extractNextStaticScriptPaths finds static JS chunks from SSR HTML', () => {
        const html = `
            <script src="/_next/static/chunks/webpack-123.js" async></script>
            <script src="/_next/static/chunks/app/tools/page-abc.js?v=1"></script>
            <script src="https://example.com/other.js"></script>
        `;
        assert.deepEqual(extractNextStaticScriptPaths(html), [
            '/_next/static/chunks/app/tools/page-abc.js',
            '/_next/static/chunks/webpack-123.js',
        ]);
    });
});

describe('tools-e2e unit tests — compliance-and-schema.mjs', () => {
    function buildToolHtml({
        appType = 'WebApplication',
        extraNodes = [],
        faqCount = 4,
        mainBody = 'Formula and worked example. '.repeat(260),
        includeUpsell = true,
        includeFinalCta = true,
    } = {}) {
        const faqs = Array.from({ length: faqCount }, (_, i) => ({
            '@type': 'Question',
            name: `Question ${i + 1}?`,
            acceptedAnswer: { '@type': 'Answer', text: `Answer ${i + 1}.` },
        }));
        const graph = [
            {
                '@type': appType,
                name: 'Sample Student Calculator',
                applicationCategory: 'EducationalApplication',
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            },
            {
                '@type': 'FAQPage',
                mainEntity: faqs,
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.examghost.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://www.examghost.com/tools' },
                    { '@type': 'ListItem', position: 3, name: 'Sample', item: 'https://www.examghost.com/tools/sample' },
                ],
            },
            ...extraNodes,
        ];
        const upsellHtml = includeUpsell
            ? `<section>
                <a href="https://discord.gg/aCcsyKYJq4">Add to Chrome</a>
                <a href="https://discord.gg/aCcsyKYJq4">Discord</a>
                <a href="/canvas-quiz-solver-free-demo">Demo</a>
                <p>5 free solves/day, no card required. Double-click or press Alt+1, Alt+2, Alt+3, or Alt+S.</p>
               </section>`
            : '';
        const finalCtaHtml = includeFinalCta
            ? `<section class="dark-surface"><a href="https://discord.gg/aCcsyKYJq4">Add to Chrome</a><p>5 free solves every day</p></section>`
            : '';
        return `<!doctype html><html><head>
            <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
        </head><body>
            <header><nav aria-label="Main"><a href="/features">Features</a></nav></header>
            <main id="main-content">
                <h1>Sample Student Tool</h1>
                <p>${mainBody}</p>
                ${upsellHtml}
            </main>
            ${finalCtaHtml}
            <footer><a href="/tools">Free Tools</a></footer>
        </body></html>`;
    }

    test('validateToolsHubJsonLd validates CollectionPage + ItemList(33) + BreadcrumbList', () => {
        const items = EXPECTED_TOOLS.map((t, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `https://www.examghost.com${t.href}`,
        }));
        const goodHtml = `<script type="application/ld+json">${JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
                { '@type': 'CollectionPage', name: 'Free Student Tools' },
                { '@type': 'ItemList', itemListElement: items },
                {
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.examghost.com/' },
                        { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://www.examghost.com/tools' },
                    ],
                },
            ],
        })}</script>`;
        const res = validateToolsHubJsonLd(goodHtml, 33);
        assert.equal(res.ok, true, res.errors.join('; '));

        const shortHtml = goodHtml.replace(JSON.stringify(items), JSON.stringify(items.slice(0, 5)));
        const badRes = validateToolsHubJsonLd(shortHtml, 33);
        assert.equal(badRes.ok, false);
        assert.match(badRes.errors.join(' '), /expected >= 33/);
    });

    test('validateToolJsonLd handles WebApplication/SoftwareApplication, MathSolver, HowTo, and rejects gaps', () => {
        const stdWebApp = buildToolHtml({ appType: 'WebApplication' });
        assert.equal(validateToolJsonLd('/tools/gpa-calculator', stdWebApp).ok, true);

        const stdSoftApp = buildToolHtml({ appType: 'SoftwareApplication' });
        assert.equal(validateToolJsonLd('/tools/final-grade-calculator', stdSoftApp).ok, true);

        const mathHtml = buildToolHtml({
            extraNodes: [
                {
                    '@type': 'MathSolver',
                    name: 'RREF Solver',
                    potentialAction: { '@type': 'SolveMathAction', target: 'https://www.examghost.com/tools/rref-matrix-calculator' },
                },
            ],
        });
        assert.equal(
            validateToolJsonLd('/tools/rref-matrix-calculator', mathHtml, { schemaVariant: 'mathsolver' }).ok,
            true
        );
        assert.equal(
            validateToolJsonLd('/tools/rref-matrix-calculator', stdWebApp, { schemaVariant: 'mathsolver' }).ok,
            false
        );

        const howToHtml = buildToolHtml({
            extraNodes: [
                {
                    '@type': 'HowTo',
                    name: 'Create Anki deck',
                    step: [
                        { '@type': 'HowToStep', text: 'Paste notes.' },
                        { '@type': 'HowToStep', text: 'Download .apkg.' },
                    ],
                },
            ],
        });
        assert.equal(
            validateToolJsonLd('/tools/ai-flashcard-generator', howToHtml, { schemaVariant: 'howto' }).ok,
            true
        );
        assert.equal(
            validateToolJsonLd('/tools/ai-flashcard-generator', stdWebApp, { schemaVariant: 'howto' }).ok,
            false
        );

        const fewFaqsHtml = buildToolHtml({ faqCount: 2 });
        const fewRes = validateToolJsonLd('/tools/x', fewFaqsHtml);
        assert.equal(fewRes.ok, false);
        assert.match(fewRes.errors.join(' '), /expected >= 4 Questions/);
    });

    test('validateToolUpsells, validateNoLoginGate, countMainWords, scanBannedToolClaims, scanRenderedLeaks', () => {
        const good = buildToolHtml();
        assert.equal(validateToolUpsells(good, { requireDemoUrl: true }).ok, true);
        assert.equal(validateNoLoginGate(good).ok, true);
        assert.ok(countMainWords(good).wordCount >= 450);

        const missingUpsell = buildToolHtml({ includeUpsell: false });
        assert.equal(validateToolUpsells(missingUpsell).ok, false);

        const missingFooterCta = buildToolHtml({ includeFinalCta: false });
        assert.equal(validateToolUpsells(missingFooterCta).ok, false);

        const gated = buildToolHtml({ mainBody: 'Verify your email to view your score. ' });
        assert.equal(validateNoLoginGate(gated).ok, false);

        for (const gatePhrase of [
            'Sign in to continue using this tool.',
            'Log in to view your results.',
            'Enter your email to unlock full output.',
            'Create a free account to continue.',
            'Sign in to save your progress.',
            'Login to unlock your score.',
        ]) {
            assert.equal(
                validateNoLoginGate(buildToolHtml({ mainBody: gatePhrase })).ok,
                false,
                `Should reject login gate phrase: "${gatePhrase}"`
            );
        }

        // Negation guard: "No login required" / "No email or login required" / "No phone or login required" must pass
        for (const allowedPhrase of [
            'No login required to use this calculator.',
            'No email or login required to use.',
            'No phone or login required to use.',
        ]) {
            assert.equal(
                validateNoLoginGate(buildToolHtml({ mainBody: allowedPhrase })).ok,
                true,
                `Negated "${allowedPhrase}" should not trigger login gate false positive`
            );
        }

        // Pre-footer FinalCta absent while <header><nav> contains Add to Chrome + INSTALL_URL must FAIL
        const headerMaskedHtml = `<!doctype html><html><head></head><body>
            <header><nav aria-label="Main"><a href="https://discord.gg/aCcsyKYJq4">Add to Chrome</a></nav></header>
            <main id="main-content">
                <h1>Tool</h1>
                <a href="https://discord.gg/aCcsyKYJq4">Add to Chrome</a>
                <a href="https://discord.gg/aCcsyKYJq4">Discord</a>
                <p>5 free solves/day, no card required. Double-click or press <kbd>Alt</kbd>+<kbd>1</kbd>, <kbd>Alt</kbd>+<kbd>2</kbd>, <kbd>Alt</kbd>+<kbd>3</kbd>, <kbd>Alt</kbd>+<kbd>S</kbd>.</p>
            </main>
            <footer><a href="/tools">Free Tools</a></footer>
        </body></html>`;
        const headerMaskedRes = validateToolUpsells(headerMaskedHtml);
        assert.equal(headerMaskedRes.ok, false, 'Header Add to Chrome must NOT satisfy pre-footer FinalCta check');

        // Split <kbd>Alt</kbd>+<kbd>1</kbd> tags with real pre-footer FinalCta must PASS
        const splitKbdWithFooterHtml = headerMaskedHtml.replace(
            '<footer>',
            '<section class="dark-surface"><a href="https://discord.gg/aCcsyKYJq4">Add to Chrome</a><p>5 free solves every day</p></section><footer>'
        );
        assert.equal(
            validateToolUpsells(splitKbdWithFooterHtml).ok,
            true,
            'Split <kbd>Alt</kbd>+<kbd>1</kbd> tags should match shortcuts'
        );

        // CWS installUrl !== discordUrl must NOT be satisfied by discord.gg alone in <main>
        const cwsCheck = validateToolUpsells(splitKbdWithFooterHtml, {
            installUrl: 'https://chromewebstore.google.com/detail/examghost/abcdef',
            discordUrl: 'https://discord.gg/aCcsyKYJq4',
        });
        assert.equal(cwsCheck.ok, false, 'Distinct CWS installUrl must not be masked by discord.gg');

        // JSON-LD edge cases: root array, @type: ["Question"], HowToStep name fallback, BreadcrumbList omitting final item
        const edgeJsonLdHtml = `<script type="application/ld+json">${JSON.stringify([
            {
                '@context': 'https://schema.org',
                '@type': 'WebApplication',
                applicationCategory: 'EducationalApplication',
                offers: { '@type': 'Offer', price: 0 },
            },
            {
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: [1, 2, 3, 4].map((n) => ({
                    '@type': ['Question'],
                    name: `Q${n}?`,
                    acceptedAnswer: { '@type': 'Answer', text: `A${n}` },
                })),
            },
            {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.examghost.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Current Page' },
                ],
            },
            {
                '@context': 'https://schema.org',
                '@type': 'HowTo',
                name: 'Workflow',
                step: [
                    { '@type': 'HowToStep', text: '', name: 'Step 1' },
                    { '@type': 'HowToStep', text: 'Step 2' },
                ],
            },
        ])}</script>`;
        const edgeJsonLdRes = validateToolJsonLd('/tools/edge', edgeJsonLdHtml, { schemaVariant: 'howto' });
        assert.equal(edgeJsonLdRes.ok, true, edgeJsonLdRes.errors.join('; '));

        assert.ok(scanBannedToolClaims('Built-in AI detector and Kahoot bot').length >= 2);
        assert.deepEqual(
            scanBannedToolClaims('ExamGhost is not an AI detector and does not offer a Kahoot bot.'),
            []
        );

        assert.ok(scanRenderedLeaks('GPA: NaN | Result: [object Object] | Val: undefined').length >= 3);
        assert.deepEqual(scanRenderedLeaks('Division by zero is undefined in arithmetic.', { allowMathUndefined: true }), []);

        assert.ok(scanEvasion('100% undetectable bypass Honorlock').length >= 1);
        assert.ok(scanAiSlop('This seamless game-changer will revolutionize your grades.').length >= 2);
    });
});

describe('tools-e2e unit tests — cdp.mjs', () => {
    test('parseDevToolsWsUrl extracts WS URL from multiline Chrome stderr', () => {
        const stderr = `[0128/120000.123:INFO:gpu] init\nDevTools listening on ws://127.0.0.1:59123/devtools/browser/abc-123\n`;
        assert.equal(
            parseDevToolsWsUrl(stderr),
            'ws://127.0.0.1:59123/devtools/browser/abc-123'
        );
        assert.equal(parseDevToolsWsUrl('no websocket here'), null);
    });

    test('isIgnoredLocalPlatformAsset & isIgnoredLocalPlatformLogEntry filter loopback Vercel analytics 404/nosniff without masking real errors', () => {
        // Positive cases: loopback /_vercel/insights/script.js and /favicon.ico
        assert.equal(isIgnoredLocalPlatformAsset('http://127.0.0.1:51700/_vercel/insights/script.js'), true);
        assert.equal(isIgnoredLocalPlatformAsset('http://localhost:3000/_vercel/insights/script.js'), true);
        assert.equal(isIgnoredLocalPlatformAsset('http://[::1]:3000/_vercel/insights/script.js'), true);
        assert.equal(isIgnoredLocalPlatformAsset('http://127.0.0.1:3000/favicon.ico'), true);
        assert.equal(isIgnoredLocalPlatformAsset('https://www.examghost.com/favicon.ico'), true);

        // Negative cases: non-loopback hosts, /_next/static/*, other paths
        assert.equal(isIgnoredLocalPlatformAsset('https://www.examghost.com/_vercel/insights/script.js'), false);
        assert.equal(isIgnoredLocalPlatformAsset('https://127.0.0.1.evil.com/_vercel/insights/script.js'), false);
        assert.equal(isIgnoredLocalPlatformAsset('http://127.0.0.1:3000/_next/static/bad.js'), false);
        assert.equal(isIgnoredLocalPlatformAsset('http://localhost:3000/_vercel/insights/other.js'), false);
        assert.equal(isIgnoredLocalPlatformAsset(''), false);

        // Log.entryAdded: loopback /_vercel/insights/script.js network 404 + security nosniff MIME refusal
        assert.equal(
            isIgnoredLocalPlatformLogEntry({
                source: 'network',
                level: 'error',
                text: 'Failed to load resource: the server responded with a status of 404 (Not Found)',
                url: 'http://127.0.0.1:51700/_vercel/insights/script.js',
            }),
            true
        );
        assert.equal(
            isIgnoredLocalPlatformLogEntry({
                source: 'security',
                level: 'error',
                text: "Refused to execute script from 'http://127.0.0.1:51700/_vercel/insights/script.js' because its MIME type ('text/html') is not executable, and strict MIME type checking is enabled.",
                url: 'http://127.0.0.1:51700/',
            }),
            true
        );

        // Negative log cases: /_next/static/bad.js MIME refusal, real CSP violation, non-loopback URL
        assert.equal(
            isIgnoredLocalPlatformLogEntry({
                source: 'security',
                level: 'error',
                text: "Refused to execute script from 'http://127.0.0.1:51700/_next/static/bad.js' because its MIME type ('text/html') is not executable, and strict MIME type checking is enabled.",
                url: 'http://127.0.0.1:51700/',
            }),
            false
        );
        assert.equal(
            isIgnoredLocalPlatformLogEntry({
                source: 'security',
                level: 'error',
                text: "Refused to execute inline script because it violates the following Content Security Policy directive: \"script-src 'self'\".",
                url: 'http://127.0.0.1:51700/',
            }),
            false
        );
        assert.equal(
            isIgnoredLocalPlatformLogEntry({
                source: 'security',
                level: 'error',
                text: "Refused to load the script 'http://127.0.0.1:51700/_vercel/insights/script.js' because it violates the following Content Security Policy directive: \"script-src 'self'\".",
                url: 'http://127.0.0.1:51700/_vercel/insights/script.js',
            }),
            false
        );
        assert.equal(
            isIgnoredLocalPlatformLogEntry({
                source: 'security',
                level: 'error',
                text: "Refused to execute script from 'https://www.examghost.com/_vercel/insights/script.js' because its MIME type ('text/html') is not executable, and strict MIME type checking is enabled.",
                url: 'https://www.examghost.com/',
            }),
            false
        );
    });

    test('cdp.mjs newPage ignores loopback /_vercel/insights/script.js 404/nosniff while still recording /_next/static/* failures', async (t) => {
        if (process.env.TOOLS_E2E_NO_CDP === '1') {
            t.skip('Skipped because TOOLS_E2E_NO_CDP=1');
            return;
        }

        const srv = http.createServer((req, res) => {
            if (req.url === '/_vercel/insights/script.js' || req.url === '/_next/static/bad.js') {
                res.writeHead(404, {
                    'content-type': 'text/html; charset=utf-8',
                    'x-content-type-options': 'nosniff',
                });
                res.end('<!doctype html><html><body>404</body></html>');
                return;
            }
            if (req.url === '/with-bad-script') {
                res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
                res.end(
                    '<!doctype html><html><head><script src="/_next/static/bad.js" defer></script></head><body><h1>Bad Script</h1></body></html>'
                );
                return;
            }
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            res.end(
                '<!doctype html><html><head><script src="/_vercel/insights/script.js" defer></script></head><body><h1>Vercel Analytics 404</h1></body></html>'
            );
        });
        await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
        const addr = srv.address();
        const srvUrl = `http://127.0.0.1:${addr.port}`;

        const browser = await launchBrowser();
        try {
            const page = await browser.newPage();
            await page.goto(srvUrl);
            const okDiag = page.getDiagnostics();
            assert.deepEqual(okDiag.failedRequests, []);
            assert.deepEqual(okDiag.consoleErrors, []);
            assert.deepEqual(okDiag.cspViolations, []);

            page.resetDiagnostics();
            await page.goto(`${srvUrl}/with-bad-script`);
            const badDiag = page.getDiagnostics();
            assert.ok(
                badDiag.failedRequests.some((r) => r.url.endsWith('/_next/static/bad.js') && r.status === 404),
                `Expected /_next/static/bad.js in failedRequests, got ${JSON.stringify(badDiag.failedRequests)}`
            );
            assert.ok(
                badDiag.consoleErrors.length >= 1,
                `Expected consoleErrors for /_next/static/bad.js, got ${JSON.stringify(badDiag.consoleErrors)}`
            );
            assert.ok(
                badDiag.cspViolations.some((v) => v.includes('/_next/static/bad.js')),
                `Expected MIME refusal in cspViolations for /_next/static/bad.js, got ${JSON.stringify(badDiag.cspViolations)}`
            );

            await page.close();
        } finally {
            await browser.close();
            await new Promise((resolve) => srv.close(resolve));
        }
    });

    test('launchBrowser connects, evaluates DOM JS, and cleans up temp userDataDir', async (t) => {
        if (process.env.TOOLS_E2E_NO_CDP === '1') {
            t.skip('Skipped because TOOLS_E2E_NO_CDP=1');
            return;
        }
        const browser = await launchBrowser();
        const dir = browser.userDataDir;
        assert.ok(fs.existsSync(dir), 'temp userDataDir should exist while browser is open');
        try {
            const page = await browser.newPage();
            await page.setViewport(1440, 900, false);
            await page.goto('data:text/html,<h1>Hello CDP</h1><button>Click</button>');
            const text = await page.evalJs(`document.querySelector('h1').textContent`);
            assert.equal(text, 'Hello CDP');
            const layout = await page.checkLayout();
            assert.equal(layout.hasOverflow, false);
            assert.equal(layout.h1VisibleAboveFold, true);
            await page.close();
        } finally {
            await browser.close();
        }
        assert.equal(fs.existsSync(dir), false, 'temp userDataDir must be removed after close()');
    });

    test('cdp.mjs enforces mobile overflow against requested 390px width, isolates clickButtonMatching from <a>, supports clickSamplePreset, and rethrows AssertionError from withRouteMock', async (t) => {
        if (process.env.TOOLS_E2E_NO_CDP === '1') {
            t.skip('Skipped because TOOLS_E2E_NO_CDP=1');
            return;
        }

        let seenForwardedIp = null;
        const srv = http.createServer((req, res) => {
            if (req.url === '/api/echo') {
                seenForwardedIp = req.headers['x-forwarded-for'] ?? null;
                res.writeHead(200, { 'content-type': 'application/json' });
                res.end(JSON.stringify({ ok: true }));
                return;
            }
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            res.end(`<!doctype html><html><head>
                <meta name="viewport" content="width=device-width, initial-scale=1">
            </head><body>
                <main>
                    <h1>Mobile Overflow &amp; Preset Probe</h1>
                    <div style="width:1000px;height:20px;background:#eee">wide</div>
                    <a href="/canvas-quiz-solver-free-demo">Try Canvas demo</a>
                    <div class="preset-bar">
                        <span>Try a sample:</span>
                        <button type="button" onclick="window.__presetClicked='Algebra train'">Algebra train</button>
                    </div>
                    <button type="button" onclick="fetch('/api/echo',{method:'POST',body:JSON.stringify({tool:'wrong'})}).then(r=>r.json()).then(d=>{window.__echo=d;})">Run</button>
                </main>
            </body></html>`);
        });
        await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
        const addr = srv.address();
        const srvUrl = `http://127.0.0.1:${addr.port}`;

        const browser = await launchBrowser();
        try {
            const page = await browser.newPage();
            await page.setViewport(390, 844, true);
            await page.goto(srvUrl);

            // 1. Mobile overflow (1000px element at 390x844 mobile viewport) must report hasOverflow: true
            const mobileLayout = await page.checkLayout();
            assert.equal(mobileLayout.innerWidth, 390);
            assert.equal(mobileLayout.hasOverflow, true, '1000px element at 390px mobile viewport must be flagged as overflow');

            // 2. clickButtonMatching must NOT match <a> ("Try Canvas demo")
            await assert.rejects(
                () => page.clickButtonMatching(/try canvas demo/i),
                /could not find visible button/
            );

            // 3. clickSamplePreset must click the AiPresetBar topic button ("Algebra train")
            const clickedLabel = await page.clickSamplePreset();
            assert.equal(clickedLabel, 'Algebra train');
            assert.equal(await page.evalJs('window.__presetClicked'), 'Algebra train');

            // 4. withRouteMock must propagate AssertionError thrown inside handler
            await assert.rejects(
                () =>
                    page.withRouteMock(
                        (url) => url.includes('/api/echo'),
                        (req) => {
                            const body = JSON.parse(req.postData || '{}');
                            assert.equal(body.tool, 'expected-tool');
                            return { status: 200, body: { ok: true } };
                        },
                        async () => {
                            await page.clickButtonMatching(/^Run$/);
                            await page.evalJs(`new Promise((r) => setTimeout(r, 400))`);
                        }
                    ),
                (err) => err?.name === 'AssertionError'
            );

            // 5. setExtraHeaders injects x-forwarded-for on browser fetch() calls (used by --live-ai)
            await page.setExtraHeaders({ 'x-forwarded-for': '203.0.113.77' });
            await page.clickButtonMatching(/^Run$/);
            await page.evalJs(`new Promise((r) => setTimeout(r, 250))`);
            assert.equal(seenForwardedIp, '203.0.113.77');

            await page.close();
        } finally {
            await browser.close();
            await new Promise((resolve) => srv.close(resolve));
        }
    });

    test('cdp.mjs clickSamplePreset targets AiPresetBar over preceding mode/Try buttons and matches explicit sample/preset/load buttons', async (t) => {
        if (process.env.TOOLS_E2E_NO_CDP === '1') {
            t.skip('Skipped because TOOLS_E2E_NO_CDP=1');
            return;
        }

        const browser = await launchBrowser();
        try {
            const page = await browser.newPage();
            await page.setViewport(1440, 900, false);

            // Exact AiFeynmanExplainerWidget layout plus generic "Try ExamGhost Free" button inside <main>
            await page.goto(
                'data:text/html,' +
                    encodeURIComponent(`<!doctype html><html><body>
                        <main>
                            <h1>Feynman Explainer</h1>
                            <button type="button" onclick="window.__clicked='Try ExamGhost Free'">Try ExamGhost Free</button>
                            <div class="space-y-5">
                                <div>
                                    <span>Mode:</span>
                                    <div><button type="button" onclick="window.__clicked='Simple ELI5'">Simple ELI5</button></div>
                                </div>
                                <div>
                                    <span>Try a sample:</span>
                                    <button type="button" onclick="window.__clicked='Entropy'">Entropy</button>
                                </div>
                            </div>
                        </main>
                    </body></html>`)
            );
            const clickedPreset = await page.clickSamplePreset();
            assert.equal(clickedPreset, 'Entropy');
            assert.equal(await page.evalJs('window.__clicked'), 'Entropy');

            // Explicit /sample|preset|load/i button must still match cleanly even when "Try ..." precedes it
            await page.goto(
                'data:text/html,' +
                    encodeURIComponent(`<!doctype html><html><body>
                        <main>
                            <h1>Calculator</h1>
                            <button type="button" onclick="window.__clicked='Try ExamGhost Free'">Try ExamGhost Free</button>
                            <button type="button" onclick="window.__clicked='Load Sample'">Load Sample</button>
                        </main>
                    </body></html>`)
            );
            const clickedExplicit = await page.clickSamplePreset();
            assert.equal(clickedExplicit, 'Load Sample');
            assert.equal(await page.evalJs('window.__clicked'), 'Load Sample');

            await page.close();
        } finally {
            await browser.close();
        }
    });

    test('cdp.mjs withRouteMock supports nested/overlapping route mocks without Fetch collisions', async (t) => {
        if (process.env.TOOLS_E2E_NO_CDP === '1') {
            t.skip('Skipped because TOOLS_E2E_NO_CDP=1');
            return;
        }

        const srv = http.createServer((req, res) => {
            if (req.url === '/api/a') {
                res.writeHead(200, { 'content-type': 'application/json' });
                res.end(JSON.stringify({ source: 'real-a' }));
                return;
            }
            if (req.url === '/api/b') {
                res.writeHead(200, { 'content-type': 'application/json' });
                res.end(JSON.stringify({ source: 'real-b' }));
                return;
            }
            if (req.url === '/api/c') {
                res.writeHead(200, { 'content-type': 'application/json' });
                res.end(JSON.stringify({ source: 'real-c' }));
                return;
            }
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            res.end('<!doctype html><html><body><main><h1>Nested Mock Probe</h1></main></body></html>');
        });
        await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
        const addr = srv.address();
        const srvUrl = `http://127.0.0.1:${addr.port}`;

        const browser = await launchBrowser();
        try {
            const page = await browser.newPage();
            await page.goto(srvUrl);

            const fetchJson = (p) => page.evalJs(`fetch(${JSON.stringify(p)}).then(r => r.json())`);

            await page.withRouteMock(
                '/api/a',
                () => ({ status: 200, body: { source: 'mock-a' } }),
                async () => {
                    // Nested mock for /api/b inside /api/a
                    await page.withRouteMock(
                        '/api/b',
                        () => ({ status: 200, body: { source: 'mock-b' } }),
                        async () => {
                            assert.deepEqual(await fetchJson('/api/a'), { source: 'mock-a' });
                            assert.deepEqual(await fetchJson('/api/b'), { source: 'mock-b' });
                            assert.deepEqual(await fetchJson('/api/c'), { source: 'real-c' });
                        }
                    );

                    // Outer mock /api/a must remain active after inner exits; /api/b falls through to real server
                    assert.deepEqual(await fetchJson('/api/a'), { source: 'mock-a' });
                    assert.deepEqual(await fetchJson('/api/b'), { source: 'real-b' });

                    // Innermost overlapping mock for /api/a takes precedence, then restores outer mock
                    await page.withRouteMock(
                        '/api/a',
                        () => ({ status: 200, body: { source: 'inner-mock-a' } }),
                        async () => {
                            assert.deepEqual(await fetchJson('/api/a'), { source: 'inner-mock-a' });
                        }
                    );
                    assert.deepEqual(await fetchJson('/api/a'), { source: 'mock-a' });

                    // Error in inner mock propagates cleanly without breaking outer mock
                    await assert.rejects(
                        () =>
                            page.withRouteMock(
                                '/api/b',
                                () => {
                                    assert.equal('actual', 'expected');
                                    return { status: 200, body: { source: 'never' } };
                                },
                                async () => {
                                    await fetchJson('/api/b');
                                }
                            ),
                        (err) => err?.name === 'AssertionError'
                    );
                    assert.deepEqual(await fetchJson('/api/a'), { source: 'mock-a' });
                }
            );

            // After outer exits, Fetch is disabled and all endpoints hit real server
            assert.deepEqual(await fetchJson('/api/a'), { source: 'real-a' });
            assert.deepEqual(await fetchJson('/api/b'), { source: 'real-b' });

            await page.close();
        } finally {
            await browser.close();
            await new Promise((resolve) => srv.close(resolve));
        }
    });

    test('cdp.mjs evalJs supports custom timeoutMs (options object and numeric) for long-running promises', async (t) => {
        if (process.env.TOOLS_E2E_NO_CDP === '1') {
            t.skip('Skipped because TOOLS_E2E_NO_CDP=1');
            return;
        }

        const browser = await launchBrowser();
        try {
            const page = await browser.newPage();
            await page.goto('data:text/html,<h1>evalJs Timeout Probe</h1>');

            // Short timeoutMs rejects with CDP command timeout on 1s promise
            await assert.rejects(
                () => page.evalJs(`new Promise((r) => setTimeout(() => r('late'), 1000))`, { timeoutMs: 150 }),
                /CDP command timed out \(150ms\): Runtime\.evaluate/
            );

            // Numeric timeout argument also works
            await assert.rejects(
                () => page.evalJs(`new Promise((r) => setTimeout(() => r('late'), 1000))`, 150),
                /CDP command timed out \(150ms\): Runtime\.evaluate/
            );

            // Sufficient custom timeoutMs resolves cleanly
            const okObj = await page.evalJs(
                `new Promise((r) => setTimeout(() => r('done-obj'), 300))`,
                { timeoutMs: 2_000 }
            );
            assert.equal(okObj, 'done-obj');

            const okNum = await page.evalJs(
                `new Promise((r) => setTimeout(() => r('done-num'), 300))`,
                2_000
            );
            assert.equal(okNum, 'done-num');

            await page.close();
        } finally {
            await browser.close();
        }
    });

    test('cdp.mjs tracks mainDocumentStatus, consoleWarnings, strict 1px overflow, checkInteractiveSanity, and pressKey("Escape")', async (t) => {
        if (process.env.TOOLS_E2E_NO_CDP === '1') {
            t.skip('Skipped because TOOLS_E2E_NO_CDP=1');
            return;
        }

        const srv = http.createServer((req, res) => {
            if (req.url === '/redir') {
                res.writeHead(302, { Location: '/ok' });
                res.end();
                return;
            }
            if (req.url === '/ok') {
                res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
                res.end(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0">
                    <main>
                        <h1>Status &amp; Key Probe</h1>
                        <div style="width:391px;height:10px">1px over</div>
                        <button type="button" onclick="window.__escCount=(window.__escCount||0)">Action</button>
                    </main>
                    <script>
                        console.warn('Warning: Text content did not match');
                        window.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__escPressed = true; });
                    </script>
                </body></html>`);
                return;
            }
            res.writeHead(404);
            res.end('Not found');
        });
        await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
        const addr = srv.address();
        const srvUrl = `http://127.0.0.1:${addr.port}`;

        const browser = await launchBrowser();
        try {
            const page = await browser.newPage();
            await page.setViewport(390, 844, true);
            const nav = await page.goto(`${srvUrl}/redir`);
            assert.equal(nav.status, 200);
            assert.equal(nav.redirects.length, 1);
            assert.equal(nav.redirects[0].status, 302);

            const diag = page.getDiagnostics();
            assert.equal(diag.mainDocumentStatus, 200);
            assert.ok(diag.consoleWarnings.some((w) => w.includes('did not match')));

            const layout = await page.checkLayout();
            assert.equal(layout.scrollWidth, 391);
            assert.equal(layout.innerWidth, 390);
            assert.equal(layout.hasOverflow, true, 'Strict scrollWidth > innerWidth must catch 1px overflow');

            const sanity = await page.checkInteractiveSanity();
            assert.equal(sanity.ok, true);
            assert.equal(sanity.mainH1Count, 1);
            assert.equal(sanity.alertCount, 0);
            assert.ok(sanity.namedInteractiveCount >= 1);

            await page.pressKey('Escape');
            assert.equal(await page.evalJs('Boolean(window.__escPressed)'), true);
            await page.close();
        } finally {
            await browser.close();
            await new Promise((resolve) => srv.close(resolve));
        }
    });

    test('cdp.mjs clickButtonMatching enables clipboard Copy without NotAllowedError and checkInteractiveSanity rejects unnamed controls', async (t) => {
        if (process.env.TOOLS_E2E_NO_CDP === '1') {
            t.skip('Skipped because TOOLS_E2E_NO_CDP=1');
            return;
        }

        const srv = http.createServer((req, res) => {
            if (req.url === '/unnamed') {
                res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
                res.end(`<!doctype html><html><body>
                    <main>
                        <h1>Unnamed Control Probe</h1>
                        <button type="button">Valid Named Button</button>
                        <button type="button" id="unnamed-1"><svg width="16" height="16"></svg></button>
                        <input type="text" id="unnamed-input" />
                    </main>
                </body></html>`);
                return;
            }
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            res.end(`<!doctype html><html><body>
                <main>
                    <h1>Clipboard Copy Probe</h1>
                    <button type="button" id="copy-btn">Copy</button>
                </main>
                <script>
                    document.getElementById('copy-btn').addEventListener('click', async () => {
                        window.__clipError = null;
                        window.__copied = false;
                        try {
                            await navigator.clipboard.writeText('ok');
                            window.__copied = true;
                        } catch (err) {
                            window.__clipError = (err && err.name ? err.name + ': ' : '') + (err && err.message ? err.message : String(err));
                        }
                    });
                </script>
            </body></html>`);
        });
        await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
        const addr = srv.address();
        const srvUrl = `http://127.0.0.1:${addr.port}`;

        const browser = await launchBrowser();
        try {
            const page = await browser.newPage();
            await page.setViewport(1280, 800, false);
            await page.goto(srvUrl);

            const clicked = await page.clickButtonMatching(/^Copy$/i);
            assert.equal(clicked, 'Copy');
            const copyRes = await page.evalJs('({ copied: window.__copied, clipError: window.__clipError })');
            assert.equal(copyRes.clipError, null, `Expected zero clipboard error, got ${copyRes.clipError}`);
            assert.equal(copyRes.copied, true, 'Expected navigator.clipboard.writeText("ok") to succeed');

            await page.goto(`${srvUrl}/unnamed`);
            const sanity = await page.checkInteractiveSanity();
            assert.equal(sanity.ok, false, 'Page with unnamed <button><svg/></button> and <input> must fail checkInteractiveSanity()');
            assert.equal(sanity.namedInteractiveCount, 1);
            assert.equal(sanity.unnamedCount, 2);
            assert.deepEqual(sanity.unnamedSample, ['button#unnamed-1', 'input#unnamed-input']);

            await page.close();
        } finally {
            await browser.close();
            await new Promise((resolve) => srv.close(resolve));
        }
    });
});

describe('tools-e2e unit tests — ts-loader & grades.ts calculateFinalGrade', () => {
    test('ts-loader resolves .ts modules and caches exports', () => {
        const resolved = resolveTsFile(path.resolve(repoRoot, 'src/lib/tools/grades'));
        assert.ok(resolved && resolved.endsWith('grades.ts'));
        const g1 = loadTsModule('src/lib/tools/grades.ts');
        const g2 = loadTsModule('src/lib/tools/grades');
        assert.equal(g1, g2);
        assert.equal(typeof g1.calculateFinalGrade, 'function');
    });

    test('combined useDropLowest + useTestReplacement uses exact post-drop weight renormalization', () => {
        const { calculateFinalGrade } = loadTsModule('src/lib/tools/grades.ts');

        const case1 = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 74,
            targetGrade: 85,
            finalWeight: 20,
            extraCredit: 0,
            useDropLowest: true,
            droppedScore: 50,
            droppedWeight: 10,
            useTestReplacement: true,
            lowestTestScore: 65,
            lowestTestWeight: 20,
        });
        assert.equal(case1.isValid, true);
        assert.equal(case1.effectiveCurrentGrade, 77.43);
        assert.equal(case1.replacementApplied, true);
        assert.equal(case1.neededPercent, 88.47);
        assert.equal(case1.status, 'achievable');

        const case1Extra = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 74,
            targetGrade: 85,
            finalWeight: 20,
            extraCredit: 2,
            useDropLowest: true,
            droppedScore: 50,
            droppedWeight: 10,
            useTestReplacement: true,
            lowestTestScore: 65,
            lowestTestWeight: 20,
        });
        assert.equal(case1Extra.isValid, true);
        assert.equal(case1Extra.replacementApplied, true);
        assert.equal(case1Extra.neededPercent, 83.8);
    });

    test('extreme conservation (droppedWeight + lowestTestWeight === 100 - finalWeight) -> neededPercent === targetGrade', () => {
        const { calculateFinalGrade } = loadTsModule('src/lib/tools/grades.ts');

        const res = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 56,
            targetGrade: 90,
            finalWeight: 25,
            extraCredit: 0,
            useDropLowest: true,
            droppedScore: 0,
            droppedWeight: 15,
            useTestReplacement: true,
            lowestTestScore: 70,
            lowestTestWeight: 60,
        });
        assert.equal(res.isValid, true);
        assert.equal(res.effectiveCurrentGrade, 70);
        assert.equal(res.replacementApplied, true);
        assert.equal(res.neededPercent, 90);
        assert.equal(res.status, 'achievable');
    });

    test('conditional replacement cutoff, per-row targetTable independence, and fixed-point equality', () => {
        const { calculateFinalGrade } = loadTsModule('src/lib/tools/grades.ts');

        const lowTarget = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 74,
            targetGrade: 70,
            finalWeight: 20,
            extraCredit: 0,
            useDropLowest: true,
            droppedScore: 50,
            droppedWeight: 10,
            useTestReplacement: true,
            lowestTestScore: 65,
            lowestTestWeight: 20,
        });
        assert.equal(lowTarget.isValid, true);
        assert.equal(lowTarget.replacementApplied, false);
        assert.equal(lowTarget.neededPercent, 40.29);

        const byTarget = Object.fromEntries(lowTarget.targetTable.map((r) => [r.targetPercent, r]));
        assert.equal(byTarget[93].neededScore, 107.13);
        assert.equal(byTarget[93].status, 'exceeds-100');
        assert.equal(byTarget[90].neededScore, 100.13);
        assert.equal(byTarget[90].status, 'exceeds-100');
        assert.equal(byTarget[87].neededScore, 93.13);
        assert.equal(byTarget[83].neededScore, 83.8);
        assert.equal(byTarget[77].neededScore, 69.8);
        assert.equal(byTarget[70].neededScore, 40.29);

        // Fixed-point equality: standardNeeded === lowestTestScore (70)
        const fixedPoint = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 80,
            targetGrade: (80 * 0.8 - 50 * 0.1) / 0.7 * 0.8 + 70 * 0.2,
            finalWeight: 20,
            extraCredit: 0,
            useDropLowest: true,
            droppedScore: 50,
            droppedWeight: 10,
            useTestReplacement: true,
            lowestTestScore: 70,
            lowestTestWeight: 20,
        });
        assert.equal(fixedPoint.isValid, true);
        assert.equal(fixedPoint.replacementApplied, false);
        assert.equal(fixedPoint.neededPercent, 70);

        const justAboveFixed = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 80,
            targetGrade: 82,
            finalWeight: 20,
            extraCredit: 0,
            useDropLowest: true,
            droppedScore: 50,
            droppedWeight: 10,
            useTestReplacement: true,
            lowestTestScore: 70,
            lowestTestWeight: 20,
        });
        assert.equal(justAboveFixed.isValid, true);
        assert.equal(justAboveFixed.replacementApplied, true);
        assert.equal(justAboveFixed.neededPercent, 71.33);
    });

    test('rejects invalid weights, negative nextEffective, over-budget drop+replace, and handles points mode', () => {
        const { calculateFinalGrade } = loadTsModule('src/lib/tools/grades.ts');

        // droppedWeight + lowestTestWeight > 100 - finalWeight must never corrupt denominator > 1.0
        const overBudget = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 75,
            targetGrade: 90,
            finalWeight: 25,
            useDropLowest: true,
            droppedScore: 50,
            droppedWeight: 20,
            useTestReplacement: true,
            lowestTestScore: 60,
            lowestTestWeight: 60,
        });
        assert.equal(
            overBudget.isValid === false || overBudget.replacementApplied === false,
            true,
            'Over-budget drop + replace weights must be rejected or skip replacement'
        );

        // droppedWeight >= 100 - finalWeight
        const fullDrop = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 80,
            targetGrade: 90,
            finalWeight: 20,
            useDropLowest: true,
            droppedScore: 60,
            droppedWeight: 80,
        });
        assert.equal(fullDrop.isValid, false);
        assert.equal(fullDrop.neededPercent, null);

        // dropScore * wd > current * preWeight -> nextEffective < 0
        const negEffective = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 10,
            targetGrade: 80,
            finalWeight: 20,
            useDropLowest: true,
            droppedScore: 100,
            droppedWeight: 10,
        });
        assert.equal(negEffective.isValid, false);
        assert.equal(negEffective.neededPercent, null);

        // Invalid weights & NaN inputs
        for (const bad of [
            { mode: 'percentage', currentGrade: 80, targetGrade: 90, finalWeight: 0 },
            { mode: 'percentage', currentGrade: 80, targetGrade: 90, finalWeight: 105 },
            { mode: 'percentage', currentGrade: Number.NaN, targetGrade: 90, finalWeight: 20 },
            { mode: 'percentage', currentGrade: 80, targetGrade: 90, finalWeight: 20, useDropLowest: true, droppedScore: 50, droppedWeight: -5 },
        ]) {
            const res = calculateFinalGrade(bad);
            assert.equal(res.isValid, false);
            assert.equal(res.neededPercent, null);
        }

        // lowestTestWeight <= 0, NaN/out-of-range lowestTestScore, finalWeight > 100, and excess combined weight -> invalid-input with explicit message
        const zeroRep = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 74,
            targetGrade: 85,
            finalWeight: 20,
            useTestReplacement: true,
            lowestTestScore: 50,
            lowestTestWeight: 0,
        });
        assert.equal(zeroRep.isValid, false);
        assert.equal(zeroRep.status, 'invalid-input');
        assert.equal(zeroRep.replacementApplied, false);
        assert.ok(typeof zeroRep.message === 'string' && zeroRep.message.length > 0);

        const repNan = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 85,
            targetGrade: 90,
            finalWeight: 20,
            useTestReplacement: true,
            lowestTestScore: Number.NaN,
            lowestTestWeight: 15,
        });
        assert.equal(repNan.isValid, false);
        assert.equal(repNan.status, 'invalid-input');
        assert.ok(typeof repNan.message === 'string' && repNan.message.length > 0);

        const repExcess = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 85,
            targetGrade: 90,
            finalWeight: 60,
            useTestReplacement: true,
            lowestTestScore: 50,
            lowestTestWeight: 50,
        });
        assert.equal(repExcess.isValid, false);
        assert.equal(repExcess.status, 'invalid-input');
        assert.ok(typeof repExcess.message === 'string' && repExcess.message.length > 0);

        const over100 = calculateFinalGrade({
            mode: 'percentage',
            currentGrade: 85,
            targetGrade: 90,
            finalWeight: 150,
        });
        assert.equal(over100.isValid, false);
        assert.equal(over100.status, 'invalid-input');
        assert.ok(over100.targetTable.every((row) => row.status === 'invalid-input'));

        // Points mode: zero-weight, achievable, already-achieved, exceeds-100
        const ptsBad = calculateFinalGrade({
            mode: 'points',
            pointsEarned: 700,
            pointsPossibleSoFar: 800,
            finalPointsPossible: 0,
            targetGrade: 90,
        });
        assert.equal(ptsBad.isValid, false);
        assert.equal(ptsBad.status, 'zero-weight');

        const ptsOk = calculateFinalGrade({
            mode: 'points',
            pointsEarned: 720,
            pointsPossibleSoFar: 800,
            finalPointsPossible: 200,
            targetGrade: 90,
            extraCreditPoints: 10,
        });
        assert.equal(ptsOk.isValid, true);
        assert.equal(ptsOk.neededPoints, 170);
        assert.equal(ptsOk.neededPercent, 85);
        assert.equal(ptsOk.status, 'achievable');

        const ptsDone = calculateFinalGrade({
            mode: 'points',
            pointsEarned: 790,
            pointsPossibleSoFar: 800,
            finalPointsPossible: 200,
            targetGrade: 75,
        });
        assert.equal(ptsDone.status, 'already-achieved');

        const ptsHigh = calculateFinalGrade({
            mode: 'points',
            pointsEarned: 400,
            pointsPossibleSoFar: 800,
            finalPointsPossible: 200,
            targetGrade: 90,
        });
        assert.equal(ptsHigh.status, 'exceeds-100');
    });
});

describe('tools-e2e unit tests — export libraries (.apkg, .csv, .ics, .bib, .svg)', () => {
    function computeCrc32(bytes) {
        let crc = 0xffffffff;
        for (let i = 0; i < bytes.length; i += 1) {
            crc ^= bytes[i];
            for (let k = 0; k < 8; k += 1) {
                crc = (crc & 1) !== 0 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
            }
        }
        return (crc ^ 0xffffffff) >>> 0;
    }

    function parseZipStore(zipBytes) {
        const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
        const decoder = new TextDecoder();
        const entries = new Map();
        let offset = 0;
        while (offset + 30 <= zipBytes.length) {
            const sig = view.getUint32(offset, true);
            if (sig !== 0x04034b50) break;
            const method = view.getUint16(offset + 8, true);
            const crc = view.getUint32(offset + 14, true);
            const compSize = view.getUint32(offset + 18, true);
            const uncompSize = view.getUint32(offset + 22, true);
            const nameLen = view.getUint16(offset + 26, true);
            const extraLen = view.getUint16(offset + 28, true);
            const name = decoder.decode(zipBytes.subarray(offset + 30, offset + 30 + nameLen));
            const dataStart = offset + 30 + nameLen + extraLen;
            const data = zipBytes.subarray(dataStart, dataStart + compSize);
            assert.equal(method, 0);
            assert.equal(compSize, uncompSize);
            assert.equal(computeCrc32(data), crc, `CRC mismatch for ZIP entry ${name}`);
            entries.set(name, { data, offset });
            offset = dataStart + compSize;
        }
        // Verify Central Directory & EOCD signatures
        assert.equal(view.getUint32(offset, true), 0x02014b50, 'Missing ZIP Central Directory header');
        let eocdSigFound = false;
        for (let p = offset; p <= zipBytes.length - 22; p += 1) {
            if (view.getUint32(p, true) === 0x06054b50) {
                eocdSigFound = true;
                assert.equal(view.getUint16(p + 10, true), entries.size);
                break;
            }
        }
        assert.equal(eocdSigFound, true, 'Missing ZIP EOCD signature');
        return entries;
    }

    function hasSqlite3Binary() {
        try {
            execFileSync('sqlite3', ['--version'], { stdio: 'ignore' });
            return true;
        } catch {
            return false;
        }
    }

    test('.apkg exports (anki.ts & m4-export.ts) produce valid ZIP STORE + SQLite3 + multi-ordinal Cloze', () => {
        const anki = loadTsModule('src/lib/tools/anki.ts');
        const m4Export = loadTsModule('src/lib/tools/m4-export.ts');

        const parsed = anki.parseQuizletInput(
            'A {{c1::hash table}} gives {{c2::O(1)}} lookup.\tData structures\nMitosis\tCell division producing 2 diploid cells\tbio',
            {
                termDelimiterMode: 'tab',
                cardDelimiterMode: 'newline',
                convertClozeSyntax: true,
                parseThirdColumnTags: true,
            }
        );
        assert.equal(parsed.cards.length, 2);
        assert.equal(parsed.cards[0].isCloze, true);
        assert.deepEqual(parsed.cards[0].clozeOrdinals, [1, 2]);

        const ankiApkg = anki.buildApkgBytes(parsed.cards, {
            deckName: 'Unit Cloze & Basic',
            baseTimestampMs: 1700005000000,
        });
        const ankiZip = parseZipStore(ankiApkg);
        assert.ok(ankiZip.has('media'));
        assert.ok(ankiZip.has('collection.anki2'));
        const ankiSqlite = ankiZip.get('collection.anki2').data;
        assert.equal(new TextDecoder().decode(ankiSqlite.subarray(0, 16)), 'SQLite format 3\0');

        const m4Apkg = m4Export.buildFlashcardsApkg(
            [
                { id: 1, type: 'cloze', front: 'The {{c1::mitochondria}} makes ATP', back: 'Cell bio', tag: 'bio' },
                { id: 2, type: 'qa', front: 'ATP stands for?', back: 'Adenosine triphosphate', tag: 'bio' },
            ],
            'M4 Unit Deck'
        );
        const m4Zip = parseZipStore(m4Apkg);
        assert.ok(m4Zip.has('media'));
        assert.ok(m4Zip.has('collection.anki2'));
        const m4Sqlite = m4Zip.get('collection.anki2').data;
        assert.equal(new TextDecoder().decode(m4Sqlite.subarray(0, 16)), 'SQLite format 3\0');

        if (hasSqlite3Binary()) {
            const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'examghost-unit-sqlite-'));
            try {
                const ankiDb = path.join(tmpDir, 'anki.anki2');
                fs.writeFileSync(ankiDb, ankiSqlite);
                const ankiOut = execFileSync(
                    'sqlite3',
                    [ankiDb, 'PRAGMA integrity_check; SELECT count(*) FROM notes; SELECT count(*) FROM cards;'],
                    { encoding: 'utf8' }
                ).trim().split(/\r?\n/);
                assert.equal(ankiOut[0], 'ok');
                assert.equal(Number(ankiOut[1]), 2);
                assert.equal(Number(ankiOut[2]), 3, 'Multi-ordinal c1+c2 Cloze note + 1 Basic note must emit 3 cards');

                const m4Db = path.join(tmpDir, 'm4.anki2');
                fs.writeFileSync(m4Db, m4Sqlite);
                const m4Out = execFileSync(
                    'sqlite3',
                    [m4Db, 'PRAGMA integrity_check; SELECT count(*) FROM notes; SELECT count(*) FROM cards; SELECT count(DISTINCT mid) FROM notes;'],
                    { encoding: 'utf8' }
                ).trim().split(/\r?\n/);
                assert.equal(m4Out[0], 'ok');
                assert.equal(Number(m4Out[1]), 2);
                assert.equal(Number(m4Out[2]), 2);
                assert.equal(Number(m4Out[3]), 2, 'Mixed cloze + qa must assign both Cloze and Basic models');
            } finally {
                fs.rmSync(tmpDir, { recursive: true, force: true });
            }
        }
    });

    test('.csv exports (anki.ts & m4-export.ts) enforce RFC 4180 quoting and formula neutralization', () => {
        const anki = loadTsModule('src/lib/tools/anki.ts');
        const m4Export = loadTsModule('src/lib/tools/m4-export.ts');

        const csvAnki = anki.exportStandardCsv(
            [
                {
                    index: 1,
                    front: 'Term, "quoted"\nline2',
                    back: '=1+1',
                    rawFront: 'Term, "quoted"\nline2',
                    rawBack: '=1+1',
                    tags: ['+evil', '@macro'],
                    isCloze: false,
                    clozeOrdinals: [1],
                    isDuplicate: false,
                },
            ],
            { deckName: 'CSV Unit', includeHeadersInCsv: true }
        );
        assert.ok(csvAnki.startsWith('Front,Back,Tags\n'));
        assert.ok(csvAnki.includes('"Term, ""quoted""\nline2",\'=1+1,\'+evil @macro'));

        const csvM4 = m4Export.buildFlashcardsCsv([
            { id: 1, type: 'qa', front: '-SUM(A1)', back: 'Cell, "B"\nnext', tag: '\t@cmd' },
        ]);
        assert.ok(csvM4.startsWith('Front,Back,Type,Tag\r\n'));
        assert.ok(csvM4.endsWith('\r\n'));
        assert.ok(csvM4.includes(`'-SUM(A1),"Cell, ""B""\nnext",qa,'\t@cmd`));
    });

    test('.ics export (ics.ts) enforces RFC 5545 CRLF, escaping, and 75-octet UTF-8 folding with multi-byte emoji', () => {
        const ics = loadTsModule('src/lib/tools/ics.ts');

        const emojiLine = 'SUMMARY:' + '🧪📚'.repeat(18) + ' Organic Chemistry, Lab; Part 1';
        const folded = ics.foldIcsLine(emojiLine);
        const physicalFoldLines = folded.split('\r\n');
        assert.ok(physicalFoldLines.length >= 2);
        physicalFoldLines.forEach((line, idx) => {
            const octets = Buffer.byteLength(line, 'utf8');
            assert.ok(octets <= 75, `Folded line ${idx} exceeded 75 octets (${octets})`);
            if (idx > 0) {
                assert.equal(line.startsWith(' '), true, 'Continuation line must start with single space');
            }
            // Verify valid UTF-8 round-trip (no split surrogate/code point -> no U+FFFD replacement char)
            assert.equal(line.includes('\uFFFD'), false, 'UTF-8 multi-byte character was split');
        });

        const icsContent = ics.buildStudyScheduleIcs({
            examTitle: 'AP Bio, Unit 3; Review',
            totalDays: 1,
            strategySummary: 'Focus on respiration',
            sessions: [
                {
                    dayNumber: 1,
                    dateIso: '2027-05-01',
                    topic: 'Glycolysis, Krebs; ETC 🧪',
                    durationMinutes: 90,
                    focusType: 'review',
                    tasks: ['Draw ATP pathway, label enzymes; self-test\nCheck cofactors'],
                },
            ],
        });
        assert.equal(icsContent.endsWith('\r\n'), true);
        assert.equal(/(?<!\r)\n/.test(icsContent), false, 'ICS must use CRLF line endings exclusively');
        for (const physicalLine of icsContent.split('\r\n').filter(Boolean)) {
            assert.ok(
                Buffer.byteLength(physicalLine, 'utf8') <= 75,
                `ICS physical line > 75 octets: ${physicalLine}`
            );
        }
        const unfolded = icsContent.replace(/\r\n /g, '');
        assert.match(unfolded, /BEGIN:VCALENDAR\r\n/);
        assert.match(unfolded, /VERSION:2\.0\r\n/);
        assert.match(unfolded, /METHOD:PUBLISH\r\n/);
        assert.match(unfolded, /BEGIN:VEVENT\r\n/);
        assert.match(unfolded, /DTSTART:20270501T180000\r\n/);
        assert.match(unfolded, /DTEND:20270501T193000\r\n/);
        assert.match(unfolded, /END:VCALENDAR\r\n/);
        assert.ok(unfolded.includes('Glycolysis\\, Krebs\\; ETC'));
        assert.ok(unfolded.includes('\\nCheck cofactors'));
    });

    test('.bib export (citations.ts) disambiguates duplicate keys, escapes LaTeX specials, and builds references.bib', () => {
        const citations = loadTsModule('src/lib/tools/citations.ts');

        const baseSource = {
            sourceType: 'journal',
            authors: [{ firstName: 'Ada', lastName: 'Lovelace' }],
            title: 'CPU & GPU Scaling: 100% Gain on $A_1$',
            containerTitle: 'Journal of Computing',
            year: '1843',
        };
        const lib = citations.buildBibtexLibrary([baseSource, baseSource, baseSource], {
            preserveAcronyms: true,
        });
        assert.equal(lib.filename, 'references.bib');
        assert.deepEqual(
            lib.entries.map((e) => e.citeKey),
            ['lovelace1843cpu', 'lovelace1843cpua', 'lovelace1843cpub']
        );
        const bib0 = lib.entries[0].bibtex;
        assert.ok(bib0.includes('{CPU}'), 'Acronym CPU should be braced when preserveAcronyms=true');
        assert.ok(bib0.includes('\\&'), 'Ampersand must be LaTeX-escaped');
        assert.ok(bib0.includes('\\%'), 'Percent must be LaTeX-escaped');
        assert.ok(bib0.includes('\\_'), 'Underscore must be LaTeX-escaped');
        assert.ok(bib0.includes('\\$'), 'Dollar sign must be LaTeX-escaped');
    });

    test('.svg exports (venn-svg.ts & sentence-diagram.ts) emit valid 2-circle, 3-circle, and Reed-Kellogg SVGs', () => {
        const vennSvg = loadTsModule('src/lib/tools/venn-svg.ts');
        const sentDiag = loadTsModule('src/lib/tools/sentence-diagram.ts');

        const two = vennSvg.normalizeVennResult(
            {
                title: 'Mitosis vs Meiosis',
                circleCount: 2,
                sets: [
                    { id: 'A', label: 'Mitosis', uniqueItems: ['2 diploid cells'] },
                    { id: 'B', label: 'Meiosis', uniqueItems: ['4 haploid gametes'] },
                ],
                intersections: [{ region: 'AB', label: 'Shared', items: ['DNA replication'] }],
                studyTakeaway: 'Compare ploidy',
            },
            2
        );
        const twoSvg = vennSvg.buildVennSvgString(two);
        assert.ok(twoSvg.includes('viewBox="0 0 880 540"'));
        assert.ok(twoSvg.startsWith('<svg ') && twoSvg.endsWith('</svg>'));
        assert.equal((twoSvg.match(/<circle\b/g) ?? []).length, 2);

        const three = vennSvg.normalizeVennResult(
            {
                title: 'DNA vs mRNA vs tRNA',
                circleCount: 3,
                sets: [
                    { id: 'A', label: 'DNA', uniqueItems: ['Deoxyribose'] },
                    { id: 'B', label: 'mRNA', uniqueItems: ['Codons'] },
                    { id: 'C', label: 'tRNA', uniqueItems: ['Anticodons'] },
                ],
                intersections: [
                    { region: 'AB', label: 'AB', items: ['Nucleic acids'] },
                    { region: 'AC', label: 'AC', items: ['Base pairing'] },
                    { region: 'BC', label: 'BC', items: ['Ribose sugar'] },
                    { region: 'ABC', label: 'All 3', items: ['Phosphate backbone'] },
                ],
                studyTakeaway: 'Track central dogma',
            },
            3
        );
        const threeSvg = vennSvg.buildVennSvgString(three);
        assert.ok(threeSvg.includes('viewBox="0 0 920 680"'));
        assert.ok(threeSvg.startsWith('<svg ') && threeSvg.endsWith('</svg>'));
        assert.equal((threeSvg.match(/<circle\b/g) ?? []).length, 3);

        const diag = sentDiag.diagramSentence('The curious student solved the hard problem quickly.');
        assert.equal(diag.ok, true);
        assert.match(diag.svgMarkup, /^<svg\b/);
        assert.match(diag.svgMarkup, /viewBox="/);
        assert.match(diag.svgMarkup, /aria-label="/);
        assert.match(diag.svgMarkup, /<line\b/);
        assert.match(diag.svgMarkup, /<text\b/);
        assert.match(diag.svgMarkup, /<\/svg>\s*$/);
    });
});

describe('tools-e2e unit tests — new metadata, @graph closure, double-numbering, em-dash & source compliance parsers', () => {
    test('parseOpenGraphMeta, parseTwitterMeta, parseMarkdownAlternates, extractAeoSummaryText parse valid and missing tags', () => {
        const html = `<!doctype html><html><head>
            <meta property="og:title" content="GPA Calculator | ExamGhost" />
            <meta property="og:description" content="Calculate semester and cumulative GPA online." />
            <meta property="og:url" content="https://www.examghost.com/tools/gpa-calculator" />
            <meta name="twitter:title" content="GPA Calculator | ExamGhost" />
            <meta name="twitter:description" content="Calculate semester and cumulative GPA online." />
            <link rel="alternate" type="text/markdown" href="/tools/gpa-calculator.md" title="Markdown version" />
        </head><body><main>
            <p class="aeo-summary text-base">Quick answer summary block for GPA calculation.</p>
        </main></body></html>`;

        assert.deepEqual(parseOpenGraphMeta(html), {
            title: 'GPA Calculator | ExamGhost',
            description: 'Calculate semester and cumulative GPA online.',
            url: 'https://www.examghost.com/tools/gpa-calculator',
            image: '',
        });
        assert.deepEqual(parseTwitterMeta(html), {
            title: 'GPA Calculator | ExamGhost',
            description: 'Calculate semester and cumulative GPA online.',
            image: '',
            card: '',
        });
        assert.deepEqual(parseMarkdownAlternates(html), [
            { href: '/tools/gpa-calculator.md', type: 'text/markdown', title: 'Markdown version' },
        ]);
        assert.equal(extractAeoSummaryText(html), 'Quick answer summary block for GPA calculation.');

        assert.deepEqual(parseMarkdownAlternates('<html><head><link rel="canonical" href="/x"></head></html>'), []);
        assert.equal(extractAeoSummaryText('<main><p>No summary class</p></main>'), '');

        // Nested same-tag elements inside <div class="aeo-summary"> must not truncate before trailing text
        const nestedAeoHtml = `<main><div class="aeo-summary"><div class="inner">Lead text</div><span>— em-dash after inner div</span></div></main>`;
        const nestedText = extractAeoSummaryText(nestedAeoHtml);
        assert.ok(nestedText.includes('Lead text'));
        assert.ok(nestedText.includes('— em-dash after inner div'));
    });

    test('validateJsonLdGraphIds enforces local #website, #organization, zero dangling @id refs, and priceValidUntil', () => {
        const validGraph = {
            '@context': 'https://schema.org',
            '@graph': [
                { '@type': 'WebSite', '@id': 'https://www.examghost.com/#website', url: 'https://www.examghost.com' },
                { '@type': 'Organization', '@id': 'https://www.examghost.com/#organization', name: 'ExamGhost' },
                {
                    '@type': 'WebPage',
                    '@id': 'https://www.examghost.com/tools/gpa#webpage',
                    isPartOf: { '@id': 'https://www.examghost.com/#website' },
                    about: { '@id': 'https://www.examghost.com/tools/gpa#app' },
                },
                {
                    '@type': 'WebApplication',
                    '@id': 'https://www.examghost.com/tools/gpa#app',
                    publisher: { '@id': 'https://www.examghost.com/#organization' },
                    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', priceValidUntil: '2027-12-31' },
                },
            ],
        };
        const goodHtml = `<script type="application/ld+json">${JSON.stringify(validGraph)}</script>`;
        assert.equal(validateJsonLdGraphIds('/tools/gpa', goodHtml).ok, true);

        // Broken: dangling #website & #organization + missing priceValidUntil
        const brokenGraph = {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'WebPage',
                    '@id': 'https://www.examghost.com/tools/gpa#webpage',
                    isPartOf: { '@id': 'https://www.examghost.com/#website' },
                    about: { '@id': 'https://www.examghost.com/tools/gpa#missing' },
                },
                {
                    '@type': 'WebApplication',
                    '@id': 'https://www.examghost.com/tools/gpa#app',
                    publisher: { '@id': 'https://www.examghost.com/#organization' },
                    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                },
            ],
        };
        const badRes = validateJsonLdGraphIds('/tools/gpa', `<script type="application/ld+json">${JSON.stringify(brokenGraph)}</script>`);
        assert.equal(badRes.ok, false);
        const joined = badRes.errors.join('\n');
        assert.match(joined, /#website/);
        assert.match(joined, /#organization/);
        assert.match(joined, /#missing/);
        assert.match(joined, /priceValidUntil/);

        // Impossible calendar dates in priceValidUntil must fail
        for (const badDate of ['2027-99-99', '2027-02-30', '2027-02-29']) {
            const badDateGraph = structuredClone(validGraph);
            badDateGraph['@graph'][3].offers.priceValidUntil = badDate;
            const res = validateJsonLdGraphIds(
                '/tools/gpa',
                `<script type="application/ld+json">${JSON.stringify(badDateGraph)}</script>`
            );
            assert.equal(res.ok, false, `Expected invalid calendar date ${badDate} to fail`);
            assert.match(res.errors.join('\n'), /priceValidUntil/);
        }
        const leapGraph = structuredClone(validGraph);
        leapGraph['@graph'][3].offers.priceValidUntil = '2024-02-29';
        assert.equal(
            validateJsonLdGraphIds('/tools/gpa', `<script type="application/ld+json">${JSON.stringify(leapGraph)}</script>`).ok,
            true
        );
    });

    test('scanDoubleNumberedSteps and scanEmDashViolations catch defects without false positives on Navbar or widget placeholders', () => {
        const cleanHtml = `<!doctype html><html><head><title>GPA Calculator | ExamGhost</title>
            <meta property="og:title" content="GPA Calculator | ExamGhost" />
            <meta name="twitter:title" content="GPA Calculator | ExamGhost" />
        </head><body>
            <header><nav><a href="https://discord.gg/x">Add to Chrome — it's free</a></nav></header>
            <main>
                <h1>GPA Calculator</h1>
                <p class="aeo-summary">Compute your weighted GPA with zero sign-ups.</p>
                <span>—</span>
                <a href="https://discord.gg/x">Add to Chrome - 5 free solves/day, no card</a>
                <ol><li><span>1</span><h3>Paste your grades</h3></li></ol>
            </main>
        </body></html>`;
        assert.deepEqual(scanDoubleNumberedSteps(cleanHtml), []);
        assert.deepEqual(scanEmDashViolations(cleanHtml), []);

        const brokenHtml = `<!doctype html><html><head><title>AI Helper — Free Tool</title>
            <meta property="og:title" content="AI Helper — Free Tool" />
            <meta name="twitter:title" content="AI Helper — Free Tool" />
        </head><body>
            <main>
                <h1>AI Helper — Study</h1>
                <p class="aeo-summary">Summary — with em dash.</p>
                <a href="https://discord.gg/x">Add to Chrome — 5 free solves/day, no card</a>
                <ol><li><span>1</span><h3>1. Paste your prompt</h3></li></ol>
            </main>
        </body></html>`;
        const dbl = scanDoubleNumberedSteps(brokenHtml);
        assert.equal(dbl.length, 1);
        assert.match(dbl[0].match, /^1\.\s+Paste/);

        const ems = scanEmDashViolations(brokenHtml);
        assert.deepEqual(
            ems.map((e) => e.region).sort(),
            ['aeo-summary', 'h1', 'main-a', 'og:title', 'title', 'twitter:title']
        );

        // Out-of-<main> toast container CTA em-dash must also be caught
        const toastOutsideMainHtml = `<!doctype html><html><head><title>GPA Calculator | ExamGhost</title>
            <meta property="og:title" content="GPA Calculator | ExamGhost" />
            <meta name="twitter:title" content="GPA Calculator | ExamGhost" />
        </head><body>
            <main><h1>GPA Calculator</h1><p class="aeo-summary">Compute GPA cleanly.</p></main>
            <div data-testid="tool-post-success-toast" role="region">
                <div class="inner"><a href="/install">Add to Chrome — Free</a></div>
            </div>
        </body></html>`;
        const toastEms = scanEmDashViolations(toastOutsideMainHtml);
        assert.deepEqual(
            toastEms.map((e) => ({ rule: e.rule, region: e.region })),
            [{ rule: 'em-dash-cta', region: 'toast-a' }]
        );
    });

    test('scanToolsSourceCompliance passes on compliant synthetic repo and catches R2/R3 violations', () => {
        const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'examghost-src-scan-'));
        try {
            const write = (rel, content) => {
                const full = path.join(tmpRepo, rel);
                fs.mkdirSync(path.dirname(full), { recursive: true });
                fs.writeFileSync(full, content, 'utf8');
            };
            write(
                'src/components/home/config.ts',
                `export const INSTALL_URL = "https://discord.gg/test"; export const DISCORD_URL = "https://discord.gg/test"; export const DEMO_URL = "/canvas-quiz-solver-free-demo"; export const PLATFORMS = [];`
            );
            write('src/data/tools.ts', `export const TOOLS = [{ slug: 'gpa', shortTitle: 'GPA' }];`);
            write(
                'src/components/tools/ToolPageShell.tsx',
                `import ToolPostSuccessToast from './ToolPostSuccessToast'; export default function S(){ return <ToolPostSuccessToast />; }`
            );
            const goodUpsell = `import { INSTALL_URL, DISCORD_URL } from '@/components/home/config';
                export default function U(){ return <div><p>5 free solves/day, no card · Double-click · Alt+1 · Alt+2 · Alt+3 · Alt+S</p><a href={INSTALL_URL}>Add to Chrome</a><a href={DISCORD_URL}>Join Discord</a></div>; }`;
            write('src/components/tools/ToolInlineUpsell.tsx', goodUpsell);
            write('src/components/tools/ToolPostSuccessToast.tsx', goodUpsell);
            write(
                'src/components/tools/AiToolClient.tsx',
                `import { INSTALL_URL, DISCORD_URL } from '@/components/home/config'; export function A(){ return <div><a href={INSTALL_URL}>Try ExamGhost (5 free solves/day, no card)</a><a href={DISCORD_URL}>Join Discord</a></div>; }`
            );
            write(
                'src/components/tools/ToolWidgetFrame.tsx',
                `export default function F({ children, footerBar }){ return <div>{children}{footerBar}</div>; }`
            );
            write(
                'src/app/tools/gpa/page.tsx',
                `const PAGE_TITLE = 'GPA Calculator | ExamGhost'; const steps = [{ title: 'Enter grades', detail: 'Add credits' }];`
            );

            const clean = scanToolsSourceCompliance(tmpRepo);
            assert.equal(clean.ok, true, clean.errors.join('\n'));

            // Omitting DISCORD_URL, using <Link> CTA em-dash, and hardcoding chrome.google.com/webstore or discord.com/invite must all be caught
            write(
                'src/components/tools/ToolInlineUpsell.tsx',
                `import Link from 'next/link'; import { INSTALL_URL } from '@/components/home/config';
                export default function U(){ return <div><p>5 free solves/day, no card · Double-click · Alt+1 · Alt+2 · Alt+3 · Alt+S</p><Link href={INSTALL_URL}>Try ExamGhost — Free</Link></div>; }`
            );
            write(
                'src/components/tools/ToolWidgetFrame.tsx',
                `import Link from 'next/link'; export default function F({ children }){ return <div>{children}<a href="https://chrome.google.com/webstore/detail/xyz">Install</a><Link href="https://discord.com/invite/abc">Discord — Join</Link></div>; }`
            );
            const bypassAttempt = scanToolsSourceCompliance(tmpRepo);
            assert.equal(bypassAttempt.ok, false);
            const bypassMsg = bypassAttempt.errors.join('\n');
            assert.match(bypassMsg, /ToolInlineUpsell\.tsx: must import and reference DISCORD_URL/);
            assert.match(bypassMsg, /ToolInlineUpsell\.tsx: CTA <link> contains em-dash/);
            assert.match(bypassMsg, /ToolWidgetFrame\.tsx: hardcodes raw INSTALL_URL\/DISCORD_URL/);
            assert.match(bypassMsg, /ToolWidgetFrame\.tsx: CTA <link> contains em-dash/);

            // Restore clean upsell/frame, then inject broader R2 & R3 violations
            write('src/components/tools/ToolInlineUpsell.tsx', goodUpsell);
            write(
                'src/components/tools/ToolWidgetFrame.tsx',
                `export default function F({ children }){ return <div>{children}</div>; }`
            );
            write(
                'src/components/tools/ToolPostSuccessToast.tsx',
                `export default function BadToast(){ return <a href="https://discord.gg/raw">Add to Chrome — 100% undetectable</a>; }`
            );
            write(
                'src/app/tools/gpa/page.tsx',
                `const PAGE_TITLE = 'GPA Calculator — Free'; const steps = [{ title: '1. Enter grades', detail: 'Seamless game-changer.' }];`
            );
            const broken = scanToolsSourceCompliance(tmpRepo);
            assert.equal(broken.ok, false);
            const msg = broken.errors.join('\n');
            assert.match(msg, /@\/components\/home\/config/);
            assert.match(msg, /hardcodes raw INSTALL_URL\/DISCORD_URL/);
            assert.match(msg, /5 free solves\/day, no card/);
            assert.match(msg, /em-dash/);
            assert.match(msg, /scanEvasion/);
            assert.match(msg, /double-numbered step title/);
            assert.match(msg, /scanAiSlop/);
        } finally {
            fs.rmSync(tmpRepo, { recursive: true, force: true });
        }
    });
});

describe('tools-e2e unit tests — Tier 5 library invariants (openrouter, ap-curves, citations, stem, m4-export)', () => {
    test('openrouter.ts handles prose-wrapped fenced JSON, content-part arrays, and <60s timeout budget', async () => {
        const openrouter = loadTsModule('src/lib/tools/openrouter.ts');

        assert.ok(openrouter.OVERALL_TIMEOUT_MS < 60_000, 'OVERALL_TIMEOUT_MS must stay strictly under 60s');
        assert.ok(openrouter.PER_ATTEMPT_TIMEOUT_MS <= 20_000);

        const origFetch = globalThis.fetch;
        const origApiKey = process.env.OPENROUTER_API_KEY;
        process.env.OPENROUTER_API_KEY = 'mock-openrouter-unit-key';

        try {
            // 1) Prose surrounding ```json ... ``` parses on model 1 without fallback
            let callCount = 0;
            globalThis.fetch = async () => {
                callCount += 1;
                return new Response(
                    JSON.stringify({
                        model: 'deepseek/deepseek-v4-flash',
                        choices: [
                            {
                                message: {
                                    content:
                                        'Sure! Here is your JSON response:\n```json\n' +
                                        JSON.stringify({
                                            directAnswer: 'Osmosis is water diffusion.',
                                            reasoningSteps: ['Step 1'],
                                            keyTakeaway: 'Moves down water potential.',
                                            commonPitfall: 'Solute vs solvent direction.',
                                            confidenceNote: 'Verify membrane selectivity.',
                                        }) +
                                        '\n```\nLet me know if you need more!',
                                },
                            },
                        ],
                    }),
                    { status: 200, headers: { 'content-type': 'application/json' } }
                );
            };
            const proseRes = await openrouter.runOpenRouterTool('ai-answer-generator', {
                question: 'What is osmosis?',
            });
            assert.equal(callCount, 1);
            assert.equal(proseRes.result.directAnswer, 'Osmosis is water diffusion.');

            // 2) Content-part array [{ type: 'text', text }] parses cleanly
            callCount = 0;
            globalThis.fetch = async () => {
                callCount += 1;
                return new Response(
                    JSON.stringify({
                        model: 'deepseek/deepseek-v4-flash',
                        choices: [
                            {
                                message: {
                                    content: [
                                        { type: 'reasoning', text: 'ignored non-text part' },
                                        {
                                            type: 'text',
                                            text: JSON.stringify({
                                                directAnswer: 'Yes, ATP powers active transport.',
                                                reasoningSteps: ['Step 1'],
                                                keyTakeaway: 'Key',
                                                commonPitfall: 'Pitfall',
                                                confidenceNote: 'Note',
                                            }),
                                        },
                                    ],
                                },
                            },
                        ],
                    }),
                    { status: 200, headers: { 'content-type': 'application/json' } }
                );
            };
            const arrayRes = await openrouter.runOpenRouterTool('ai-answer-generator', {
                question: 'Does active transport use ATP?',
            });
            assert.equal(callCount, 1);
            assert.equal(arrayRes.result.directAnswer, 'Yes, ATP powers active transport.');

            // 3) Prose with mismatched brace/quote + fenced JSON containing literal ``` inside string succeeds on model 1
            callCount = 0;
            globalThis.fetch = async () => {
                callCount += 1;
                return new Response(
                    JSON.stringify({
                        model: 'deepseek/deepseek-v4-flash',
                        choices: [
                            {
                                message: {
                                    content:
                                        'Here is {some broken "prose quote before:\n```json\n' +
                                        JSON.stringify({
                                            directAnswer: 'Use `x = "a\\\\b"` and ```\ncode\n``` in {braces}.',
                                            reasoningSteps: ['Step "1": check {x}'],
                                            keyTakeaway: 'Handle \\" and } properly.',
                                            commonPitfall: 'Unescaped {brace}.',
                                            confidenceNote: 'Done.',
                                        }) +
                                        '\n```\nHope that helps!',
                                },
                            },
                        ],
                    }),
                    { status: 200, headers: { 'content-type': 'application/json' } }
                );
            };
            const brokenProseRes = await openrouter.runOpenRouterTool('ai-answer-generator', {
                question: 'How to escape quotes and code blocks?',
            });
            assert.equal(callCount, 1);
            assert.ok(brokenProseRes.result.directAnswer.includes('```\ncode\n```'));

            // 4) Earlier unrelated JSON snippet in prose does not shadow the real schema payload
            callCount = 0;
            globalThis.fetch = async () => {
                callCount += 1;
                return new Response(
                    JSON.stringify({
                        model: 'deepseek/deepseek-v4-flash',
                        choices: [
                            {
                                message: {
                                    content:
                                        'Example metadata {"note":"ignore me"} followed by the actual payload:\n' +
                                        JSON.stringify({
                                            directAnswer: 'Real answer',
                                            reasoningSteps: ['Step 1'],
                                            keyTakeaway: 'Key',
                                            commonPitfall: 'Pitfall',
                                            confidenceNote: 'Note',
                                        }),
                                },
                            },
                        ],
                    }),
                    { status: 200, headers: { 'content-type': 'application/json' } }
                );
            };
            const shadowedRes = await openrouter.runOpenRouterTool('ai-answer-generator', {
                question: 'What is the real answer?',
            });
            assert.equal(callCount, 1);
            assert.equal(shadowedRes.result.directAnswer, 'Real answer');

            // 5) Truncated JSON triggers fallback across models and throws 502 UPSTREAM_AI_ERROR
            callCount = 0;
            const seenSignals = [];
            globalThis.fetch = async (_url, init) => {
                callCount += 1;
                seenSignals.push(init?.signal);
                return new Response(
                    JSON.stringify({
                        choices: [{ message: { content: '{"directAnswer":"truncated' } }],
                    }),
                    { status: 200, headers: { 'content-type': 'application/json' } }
                );
            };
            await assert.rejects(
                () => openrouter.runOpenRouterTool('ai-answer-generator', { question: 'Truncated?' }),
                (err) => err?.status === 502 && err?.code === 'UPSTREAM_AI_ERROR'
            );
            assert.equal(callCount, openrouter.OPENROUTER_MODEL_CHAIN.length);
            assert.equal(seenSignals.every((s) => s instanceof AbortSignal), true);
        } finally {
            globalThis.fetch = origFetch;
            if (origApiKey === undefined) delete process.env.OPENROUTER_API_KEY;
            else process.env.OPENROUTER_API_KEY = origApiKey;
        }
    });

    test('ap-curves.ts cutoffBands enclose 0.1-rounded compositeScore across all 15 AP exams', () => {
        const { AP_EXAMS } = loadTsModule('src/data/tools.ts');
        const { calculateApScore } = loadTsModule('src/lib/tools/ap-curves.ts');

        assert.equal(AP_EXAMS.length, 15);

        const precalc = AP_EXAMS.find((e) => e.slug === 'ap-precalculus');
        assert.ok(precalc);
        const precalcEdge = calculateApScore(precalc, { mcqCorrect: 0, frqScores: [19] });
        assert.equal(precalcEdge.compositeScore, 29.7);
        assert.equal(precalcEdge.apScore, 1);
        const precalcBand1 = precalcEdge.cutoffBands.find((b) => b.score === 1);
        assert.ok(precalcBand1);
        assert.ok(
            precalcBand1.minComposite <= precalcEdge.compositeScore &&
                precalcEdge.compositeScore <= precalcBand1.maxComposite,
            `ap-precalculus ${precalcEdge.compositeScore} outside band [${precalcBand1.minComposite}, ${precalcBand1.maxComposite}]`
        );

        for (const exam of AP_EXAMS) {
            const mcqSamples = [0, 1, Math.floor(exam.mcqCount / 3), Math.floor(exam.mcqCount / 2), exam.mcqCount];
            for (const mcq of mcqSamples) {
                const frqGrid = exam.frqSections.map((sec) => [0, sec.maxPoints * 0.25, sec.maxPoints * 0.5, sec.maxPoints * 0.79, sec.maxPoints]);
                const frqCombinations =
                    frqGrid.length === 1
                        ? frqGrid[0].map((a) => [a])
                        : frqGrid.length === 2
                          ? frqGrid[0].flatMap((a) => frqGrid[1].map((b) => [a, b]))
                          : frqGrid[0].flatMap((a) => frqGrid[1].flatMap((b) => frqGrid[2].map((c) => [a, b, c])));
                for (const frqScores of frqCombinations) {
                    const res = calculateApScore(exam, { mcqCorrect: mcq, frqScores });
                    const band = res.cutoffBands.find((b) => b.score === res.apScore);
                    assert.ok(band, `${exam.slug}: missing band for AP score ${res.apScore}`);
                    assert.ok(
                        band.minComposite <= res.compositeScore && res.compositeScore <= band.maxComposite,
                        `${exam.slug}: composite ${res.compositeScore} outside band ${res.apScore} [${band.minComposite}, ${band.maxComposite}]`
                    );
                }
            }
        }
    });

    test('citations.ts, stem.ts, m4-export.ts, and anki.ts Tier 5 edge invariants', () => {
        const citations = loadTsModule('src/lib/tools/citations.ts');
        const stem = loadTsModule('src/lib/tools/stem.ts');
        const m4Export = loadTsModule('src/lib/tools/m4-export.ts');
        const anki = loadTsModule('src/lib/tools/anki.ts');

        // Citations: schemeless host:port allowed; obfuscated schemes still rejected
        const withPort = citations.parseQuickIdentifier('example.com:8080/paper');
        assert.equal(withPort.valid, true);
        assert.equal(withPort.kind, 'url');
        assert.equal(withPort.patch.url, 'https://example.com:8080/paper');

        const localPort = citations.parseQuickIdentifier('localhost:8080/paper');
        assert.equal(localPort.valid, true);
        assert.equal(localPort.kind, 'url');
        assert.equal(localPort.patch.url, 'https://localhost:8080/paper');

        const idnPort = citations.parseQuickIdentifier('example.xn--p1ai:8080/paper');
        assert.equal(idnPort.valid, true);
        assert.equal(idnPort.kind, 'url');
        assert.equal(idnPort.patch.url, 'https://example.xn--p1ai:8080/paper');

        for (const badScheme of ['java\nscript:alert(1)', 'data:text/html,<script>', 'vbscript:msgbox(1)', 'file:///etc/passwd']) {
            assert.equal(citations.parseQuickIdentifier(badScheme).valid, false, `Must reject ${JSON.stringify(badScheme)}`);
        }

        // STEM: SigFig zero exponent parity between eNotation, scientificUnicode, and latex
        const sfZero2 = stem.evaluateSigFigBinary('1.2e3', '-', '1.2e3');
        assert.equal(sfZero2.ok, true);
        assert.equal(sfZero2.finalResult.formatted.eNotation, '0e2');
        assert.equal(sfZero2.finalResult.formatted.scientificUnicode, '0 × 10²');
        assert.equal(sfZero2.finalResult.formatted.latex, '0 \\times 10^{2}');

        const sfZero1 = stem.evaluateSigFigExpression('120 - 120');
        assert.equal(sfZero1.ok, true);
        assert.equal(sfZero1.finalResult.formatted.eNotation, '0e1');
        assert.equal(sfZero1.finalResult.formatted.scientificUnicode, '0 × 10¹');
        assert.equal(sfZero1.finalResult.formatted.latex, '0 \\times 10^{1}');

        // m4-export.ts & anki.ts: undefined optional fields never throw TypeError
        const csvMinimal = m4Export.buildFlashcardsCsv([{ front: 'Q', back: 'A' }]);
        assert.ok(csvMinimal.startsWith('Front,Back,Type,Tag\r\n'));
        assert.ok(csvMinimal.includes('Q,A,,study\r\n'));

        const txtMinimal = m4Export.buildAnkiTxt([{ front: 'Q', back: 'A' }]);
        assert.ok(txtMinimal.includes('Q\tA\tstudy\n'));

        const ankiTxtUndefDeck = anki.exportAnkiTxt(
            [
                {
                    index: 1,
                    front: 'Q',
                    back: 'A',
                    rawFront: 'Q',
                    rawBack: 'A',
                    tags: [],
                    isCloze: false,
                    clozeOrdinals: [1],
                    isDuplicate: false,
                },
            ],
            { deckName: undefined }
        );
        assert.ok(ankiTxtUndefDeck.includes('#deck:Quizlet Export'));
    });

    test('upsell.ts rotates solver hooks across surfaces and AP/STEM/Hub slugs without shortcut jargon or evasion claims', () => {
        const upsell = loadTsModule('src/lib/tools/upsell.ts');
        const { TOOLS, AP_EXAMS } = loadTsModule('src/data/tools.ts');

        const surfaces = ['inline', 'footer', 'toast', 'ratelimit'];
        const sampleSlugs = [
            'tools-hub',
            'gpa-calculator',
            'rref-matrix-calculator',
            'ai-answer-generator',
            ...AP_EXAMS.slice(0, 6).map((e) => e.slug),
        ];

        for (const slug of sampleSlugs) {
            const hooksAcrossSurfaces = new Set(
                surfaces.map((surface) => upsell.getSolverHook({ slug, surface }))
            );
            assert.equal(
                hooksAcrossSurfaces.size,
                surfaces.length,
                `${slug}: expected distinct rotating hooks across all 4 surfaces`
            );
        }

        const apInlineHooks = new Set(
            AP_EXAMS.map((e) => upsell.getSolverHook({ slug: e.slug, surface: 'inline' }))
        );
        assert.ok(apInlineHooks.size >= 3, `Expected AP subpages to rotate hooks, got ${apInlineHooks.size}`);

        for (const tool of TOOLS) {
            const inline = upsell.getInlineUpsellCopy({
                slug: tool.slug,
                toolName: tool.shortTitle,
                category: tool.category,
            });
            const footer = upsell.getWidgetFooterUpsellCopy({
                slug: tool.slug,
                toolName: tool.shortTitle,
                category: tool.category,
            });
            const rate = upsell.getRateLimitUpsellCopy({
                slug: tool.slug,
                category: tool.category,
            });
            const toast = upsell.getToolUpsellCopy({
                slug: tool.slug,
                toolName: tool.shortTitle,
                category: tool.category,
                action: 'calculate',
            });

            for (const text of [
                inline.badge,
                inline.heading,
                inline.description,
                footer.badge,
                footer.text,
                rate.badge,
                rate.headline,
                rate.body,
                toast.badge,
                toast.headline,
                toast.body,
            ]) {
                assert.equal(
                    /\bAlt\+[123S]\b|\bdouble[- ]?click\b/i.test(text),
                    false,
                    `${tool.slug}: upsell text contains shortcut jargon: "${text}"`
                );
                assert.deepEqual(scanEvasion(text), [], `${tool.slug}: upsell text failed scanEvasion`);
            }
            assert.match(inline.description, /AI Chrome extension/i);
            assert.match(footer.text, /5 free solves\/day, no card/i);
            assert.match(rate.body, /quiz and homework questions/i);
            assert.match(toast.body, /with an explanation/i);
        }
    });
});
