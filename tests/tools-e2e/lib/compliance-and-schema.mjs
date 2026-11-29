import fs from 'node:fs';
import path from 'node:path';
import { stripTsCommentsAndTypes } from '../../e2e/lib/discovery.mjs';
import {
    containsRoutePath,
    decodeHtmlEntities,
    extractCompetitorComparisonRegions,
    extractFaqJsonLdText,
    extractInternalLinks,
    extractJsonLd,
    extractLocalAssets,
    extractMainAttrTexts,
    extractMainComparisonText,
    extractMainInnerHtml,
    fiveGramJaccard,
    normalizeUrlPath,
    parseCanonical,
    parseH1s,
    parseMetaDescription,
    parseRobotsMeta,
    parseSitemapUrls,
    parseTitle,
    scanAiSlop,
    scanEvasion,
    stopwordCosine,
    stripTags,
    stripTagsPreserveLines,
    validateMainLandmarks,
} from '../../e2e/lib/html.mjs';
import { loadSiteConfig } from './tools-registry.mjs';

export {
    containsRoutePath,
    decodeHtmlEntities,
    extractCompetitorComparisonRegions,
    extractFaqJsonLdText,
    extractInternalLinks,
    extractJsonLd,
    extractLocalAssets,
    extractMainAttrTexts,
    extractMainComparisonText,
    extractMainInnerHtml,
    fiveGramJaccard,
    normalizeUrlPath,
    parseCanonical,
    parseH1s,
    parseMetaDescription,
    parseRobotsMeta,
    parseSitemapUrls,
    parseTitle,
    scanAiSlop,
    scanEvasion,
    stopwordCosine,
    stripTags,
    stripTagsPreserveLines,
    validateMainLandmarks,
};

export function flattenJsonLdNodes(blocks) {
    const nodes = [];
    const visit = (item) => {
        if (!item || typeof item !== 'object') return;
        if (Array.isArray(item)) {
            item.forEach(visit);
            return;
        }
        nodes.push(item);
        if (Array.isArray(item['@graph'])) visit(item['@graph']);
    };
    visit(blocks);
    return nodes;
}

function hasNodeType(node, typeName) {
    const t = node?.['@type'];
    return t === typeName || (Array.isArray(t) && t.includes(typeName));
}

function collectNodeTypes(nodes) {
    const types = new Set();
    for (const n of nodes) {
        const t = n?.['@type'];
        if (typeof t === 'string') types.add(t);
        if (Array.isArray(t)) {
            for (const x of t) {
                if (typeof x === 'string') types.add(x);
            }
        }
    }
    return types;
}

function validateJsonLdContextAndParse(routePath, html) {
    const { blocks, errors } = extractJsonLd(html);
    if (errors.length > 0) {
        return {
            ok: false,
            errors: [`${routePath}: JSON-LD parse error(s): ${JSON.stringify(errors)}`],
            nodes: [],
            types: new Set(),
        };
    }
    if (blocks.length === 0) {
        return {
            ok: false,
            errors: [`${routePath}: expected >= 1 JSON-LD block`],
            nodes: [],
            types: new Set(),
        };
    }

    const errs = [];
    const topItems = blocks.flatMap((b) => (Array.isArray(b) ? b : [b]));
    for (const b of topItems) {
        const ctx = String(b?.['@context'] ?? '');
        if (!/^https?:\/\/schema\.org\/?$/i.test(ctx)) {
            errs.push(`${routePath}: invalid JSON-LD @context "${ctx}"`);
        }
    }

    const nodes = flattenJsonLdNodes(blocks);
    const types = collectNodeTypes(nodes);
    return { ok: errs.length === 0, errors: errs, nodes, types };
}

function validateBreadcrumbs(routePath, nodes) {
    const errs = [];
    const bcNodes = nodes.filter((n) => hasNodeType(n, 'BreadcrumbList'));
    if (bcNodes.length === 0) {
        errs.push(`${routePath}: missing JSON-LD @type "BreadcrumbList"`);
        return errs;
    }

    for (const bc of bcNodes) {
        if (!Array.isArray(bc.itemListElement) || bc.itemListElement.length < 2) {
            errs.push(`${routePath}: BreadcrumbList.itemListElement must have >= 2 items`);
            continue;
        }
        let prevPos = 0;
        for (let idx = 0; idx < bc.itemListElement.length; idx += 1) {
            const item = bc.itemListElement[idx];
            const isLast = idx === bc.itemListElement.length - 1;
            const pos = Number(item?.position);
            if (!Number.isFinite(pos) || pos <= prevPos) {
                errs.push(`${routePath}: BreadcrumbList position must ascend (got "${item?.position}")`);
            }
            prevPos = pos;
            const rawItem = item?.item;
            const itemUrl =
                typeof rawItem === 'string'
                    ? rawItem
                    : typeof rawItem?.['@id'] === 'string'
                      ? rawItem['@id']
                      : '';
            if (isLast && (rawItem === undefined || rawItem === null || rawItem === '')) {
                if (typeof item?.name !== 'string' || !item.name.trim()) {
                    errs.push(
                        `${routePath}: final BreadcrumbList item omitting item URL must include non-empty name`
                    );
                }
            } else if (!/^https:\/\//i.test(itemUrl)) {
                errs.push(`${routePath}: BreadcrumbList item URL must start with https:// (got "${itemUrl}")`);
            }
        }
    }
    return errs;
}

function isZeroPriceOffer(offer) {
    if (!offer || typeof offer !== 'object') return false;
    const raw = offer.price;
    if (raw === 0 || raw === '0' || raw === '0.0' || raw === '0.00') return true;
    const n = Number(raw);
    return Number.isFinite(n) && n === 0;
}

export function validateToolsHubJsonLd(html, expectedCount = 33) {
    const parsed = validateJsonLdContextAndParse('/tools', html);
    const errs = [...parsed.errors];
    if (parsed.nodes.length === 0) return { ok: false, errors: errs, types: parsed.types };

    const { nodes, types } = parsed;
    for (const req of ['CollectionPage', 'ItemList', 'BreadcrumbList']) {
        if (!types.has(req)) {
            errs.push(`/tools: missing JSON-LD @type "${req}" (found: ${[...types].join(', ')})`);
        }
    }

    const itemLists = nodes.filter((n) => hasNodeType(n, 'ItemList'));
    let maxListLen = 0;
    for (const list of itemLists) {
        const items = Array.isArray(list.itemListElement) ? list.itemListElement : [];
        if (items.length > maxListLen) maxListLen = items.length;
    }
    if (itemLists.length > 0 && maxListLen < expectedCount) {
        errs.push(`/tools: ItemList expected >= ${expectedCount} tools, found ${maxListLen}`);
    }

    errs.push(...validateBreadcrumbs('/tools', nodes));
    return { ok: errs.length === 0, errors: errs, types };
}

export function validateToolJsonLd(
    routePath,
    html,
    { schemaVariant = 'standard', minFaqs = 4 } = {}
) {
    const parsed = validateJsonLdContextAndParse(routePath, html);
    const errs = [...parsed.errors];
    if (parsed.nodes.length === 0) return { ok: false, errors: errs, types: parsed.types };

    const { nodes, types } = parsed;

    // 1. WebApplication OR SoftwareApplication with educational category & $0 Offer
    const appNodes = nodes.filter(
        (n) => hasNodeType(n, 'WebApplication') || hasNodeType(n, 'SoftwareApplication')
    );
    if (appNodes.length === 0) {
        errs.push(
            `${routePath}: missing JSON-LD @type "WebApplication" or "SoftwareApplication" (found: ${[...types].join(', ')})`
        );
    } else {
        const hasValidApp = appNodes.some((app) => {
            const cat = String(app.applicationCategory ?? '');
            const hasEduCategory = /education|utility|study|student|calculator/i.test(cat);
            const offers = Array.isArray(app.offers) ? app.offers : app.offers ? [app.offers] : [];
            const hasFreeOffer = offers.some((o) => isZeroPriceOffer(o));
            return hasEduCategory && hasFreeOffer;
        });
        if (!hasValidApp) {
            errs.push(
                `${routePath}: WebApplication/SoftwareApplication must declare educational applicationCategory and $0 Offer`
            );
        }
    }

    // 2. FAQPage (>= minFaqs Question items)
    const faqNodes = nodes.filter((n) => hasNodeType(n, 'FAQPage'));
    if (faqNodes.length === 0) {
        errs.push(`${routePath}: missing JSON-LD @type "FAQPage"`);
    } else {
        for (const faq of faqNodes) {
            const items = Array.isArray(faq.mainEntity) ? faq.mainEntity : [];
            if (items.length < minFaqs) {
                errs.push(
                    `${routePath}: FAQPage.mainEntity expected >= ${minFaqs} Questions, found ${items.length}`
                );
            }
            for (const q of items) {
                if (!hasNodeType(q, 'Question')) {
                    errs.push(`${routePath}: FAQ item must have @type "Question"`);
                }
                if (typeof q?.name !== 'string' || !q.name.trim()) {
                    errs.push(`${routePath}: FAQ Question missing non-empty name`);
                }
                if (typeof q?.acceptedAnswer?.text !== 'string' || !q.acceptedAnswer.text.trim()) {
                    errs.push(`${routePath}: FAQ Question "${q?.name ?? '?'}" missing acceptedAnswer.text`);
                }
            }
        }
    }

    // 3. BreadcrumbList
    errs.push(...validateBreadcrumbs(routePath, nodes));

    // 4. MathSolver + SolveMathAction for STEM math tools
    if (schemaVariant === 'mathsolver') {
        const mathNodes = nodes.filter((n) => hasNodeType(n, 'MathSolver'));
        if (mathNodes.length === 0) {
            errs.push(`${routePath}: missing JSON-LD @type "MathSolver"`);
        } else {
            const hasSolveAction = mathNodes.some((m) => {
                const pa = Array.isArray(m.potentialAction)
                    ? m.potentialAction
                    : m.potentialAction
                      ? [m.potentialAction]
                      : [];
                return pa.some((a) => hasNodeType(a, 'SolveMathAction'));
            });
            if (!hasSolveAction) {
                errs.push(`${routePath}: MathSolver must include potentialAction with @type "SolveMathAction"`);
            }
        }
    }

    // 5. HowTo + HowToStep for workflow tools
    if (schemaVariant === 'howto') {
        const howToNodes = nodes.filter((n) => hasNodeType(n, 'HowTo'));
        if (howToNodes.length === 0) {
            errs.push(`${routePath}: missing JSON-LD @type "HowTo"`);
        } else {
            const hasValidSteps = howToNodes.some((ht) => {
                const steps = Array.isArray(ht.step) ? ht.step : [];
                return (
                    steps.length >= 2 &&
                    steps.every((s) => {
                        const stepText =
                            typeof s?.text === 'string' && s.text.trim()
                                ? s.text.trim()
                                : typeof s?.name === 'string' && s.name.trim()
                                  ? s.name.trim()
                                  : '';
                        return hasNodeType(s, 'HowToStep') && stepText.length > 0;
                    })
                );
            });
            if (!hasValidSteps) {
                errs.push(`${routePath}: HowTo must include >= 2 valid HowToStep items`);
            }
        }
    }

    return { ok: errs.length === 0, errors: errs, types };
}

function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function validateToolUpsells(
    html,
    {
        installUrl = 'https://discord.gg/aCcsyKYJq4',
        discordUrl = 'https://discord.gg/aCcsyKYJq4',
        demoUrl = '/canvas-quiz-solver-free-demo',
        requireDemoUrl = false,
        requireShortcuts = false,
    } = {}
) {
    const errs = [];
    const { innerHtml, fullMatchText } = extractMainInnerHtml(html);
    const mainScope = innerHtml ?? html;
    const outsideMain = fullMatchText ? html.replace(fullMatchText, '') : html;

    // Inline upsell inside <main>
    const hasExplicitInstall = new RegExp(`href=["']${escapeRegex(installUrl)}["']`, 'i').test(mainScope);
    const hasInstallInMain =
        installUrl !== discordUrl
            ? hasExplicitInstall
            : hasExplicitInstall ||
              /href=["']https:\/\/(?:chromewebstore\.google\.com|chrome\.google\.com\/webstore|discord\.gg)\//i.test(
                  mainScope
              );
    if (!hasInstallInMain) {
        errs.push(`Missing inline INSTALL_URL (${installUrl}) link inside <main>`);
    }

    const hasDiscordInMain =
        new RegExp(`href=["']${escapeRegex(discordUrl)}["']`, 'i').test(mainScope) ||
        /href=["']https:\/\/discord\.gg\//i.test(mainScope);
    if (!hasDiscordInMain) {
        errs.push(`Missing inline DISCORD_URL (${discordUrl}) link inside <main>`);
    }

    if (requireDemoUrl && !new RegExp(`href=["'][^"']*${escapeRegex(demoUrl)}`, 'i').test(mainScope)) {
        errs.push(`Missing DEMO_URL (${demoUrl}) link inside <main>`);
    }

    const mainText = stripTags(mainScope);
    const hasFreeSolves = /5\s+free\s+solves\s*(?:\/|a|per)\s*day/i.test(mainText);
    const hasNoCard = /\bno\s+(?:credit\s+)?card\b/i.test(mainText);
    const hasUnifiedOffer = /5\s+free\s+solves\s*\/\s*day,\s*no\s+(?:credit\s+)?card/i.test(mainText);
    if (!hasFreeSolves || !hasNoCard || !hasUnifiedOffer) {
        errs.push('Missing "5 free solves/day, no card" offer wording inside <main>');
    }

    if (requireShortcuts) {
        const hasDoubleClick = /double\s*-?\s*click/i.test(mainText);
        const hasAlt123 =
            /\bAlt\s*\+\s*1\b/i.test(mainText) &&
            (/\bAlt\s*\+\s*2\b/i.test(mainText) || /\bAlt\s*\+\s*1\s*\/\s*2\s*\/\s*3\b/i.test(mainText)) &&
            (/\bAlt\s*\+\s*3\b/i.test(mainText) || /\bAlt\s*\+\s*1\s*\/\s*2\s*\/\s*3\b/i.test(mainText));
        const hasAltS = /\bAlt\s*\+\s*S\b/i.test(mainText);
        if (!hasDoubleClick || !hasAlt123 || !hasAltS) {
            errs.push(
                `Missing required ExamGhost shortcuts in <main> (Double-click: ${hasDoubleClick}, Alt+1/2/3: ${hasAlt123}, Alt+S: ${hasAltS})`
            );
        }
    }

    // Persistent pre-footer FinalCta outside <main>, <header>, <nav>, <head>, and <script>, before <footer>
    const outsideWithoutChrome = outsideMain
        .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, '')
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, '')
        .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, '');
    const footerMatch = outsideWithoutChrome.match(/<footer\b/i);
    const preFooterRegion = footerMatch
        ? outsideWithoutChrome.slice(0, footerMatch.index)
        : outsideWithoutChrome;
    const preFooterText = stripTags(preFooterRegion);
    const hasPreFooterCta =
        (/surface-dark|FinalCta|Add to Chrome/i.test(preFooterRegion) ||
            /5 free solves/i.test(preFooterText)) &&
        (new RegExp(`href=["']${escapeRegex(installUrl)}["']`, 'i').test(preFooterRegion) ||
            /Add to Chrome/i.test(preFooterText));

    if (!hasPreFooterCta) {
        errs.push('Missing persistent pre-footer <FinalCta /> banner outside <main>');
    }

    return { ok: errs.length === 0, errors: errs };
}

const LOGIN_GATE_RE =
    /\b(?:send\s+(?:a\s+)?(?:verification\s+)?code|verify\s+(?:your\s+)?email(?:\s+to\s+(?:view|unlock|continue|save))?|enter\s+(?:your\s+)?(?:otp|email\s+to\s+(?:unlock|view|continue|access|see|get|save))|sign\s+(?:in|up)\s+to\s+(?:unlock|view|reveal|see|access|continue|use|save)|log\s+in\s+to\s+(?:unlock|view|reveal|see|access|continue|use|save)|login\s+to\s+(?:unlock|view|continue|access|save)|create\s+(?:a\s+)?(?:free\s+)?account\s+to\s+(?:unlock|view|reveal|see|access|continue|use|save)|login\s+required(?:\s+to\s+(?:unlock|view|use|continue|access|save))?)\b/gi;
const LOGIN_GATE_NEGATION_RE =
    /\b(?:no|not|never|without|zero)\b(?:\s*,?\s+(?:a|an|any|account|email|phone|signup|sign-up|registration|or)\b|\s*,){0,5}\s*$/i;

export function validateNoLoginGate(html) {
    const { text } = extractMainComparisonText(html);
    const hits = [];
    LOGIN_GATE_RE.lastIndex = 0;
    let m;
    while ((m = LOGIN_GATE_RE.exec(text)) !== null) {
        const before = text.slice(Math.max(0, m.index - 45), m.index).split(/[.!?\n]/).pop() ?? '';
        if (LOGIN_GATE_NEGATION_RE.test(before)) continue;
        hits.push(m[0]);
    }
    return { ok: hits.length === 0, hits };
}

export function countMainWords(html) {
    const { tokens, text } = extractMainComparisonText(html);
    return { wordCount: tokens.length, text };
}

const BANNED_TOOL_CLAIM_PATTERNS = [
    {
        name: 'ai-detector-claim',
        re: /\b(?:ai\s+(?:content\s+)?detector|ai\s+checker|gpt\s+detector|detect\s+ai\s+(?:writing|content|text))\b/gi,
    },
    {
        name: 'ai-humanizer-claim',
        re: /\b(?:ai\s+humanizer|humanize\s+(?:ai\s+)?text|bypass\s+ai\s+detection)\b/gi,
    },
    {
        name: 'plagiarism-checker-claim',
        re: /\b(?:plagiarism\s+checker|turnitin\s+alternative|check\s+for\s+plagiarism)\b/gi,
    },
    {
        name: 'live-game-bot-claim',
        re: /\b(?:kahoot\s+bot|blooket\s+bot|gimkit\s+hack|auto[- ]answer\s+bot\s+for\s+(?:kahoot|blooket|gimkit))\b/gi,
    },
];

const CLAIM_NEGATION_RE =
    /\b(?:no|not|never|without|unlike|exclude[sd]?|avoid(?:s|ing)?|zero|isn['’]?t|aren['’]?t|does\s+not\s+(?:include|offer|provide|act\s+as)|doesn['’]?t\s+(?:include|offer|provide|act\s+as))\b[^.!?\n]{0,45}$/i;

export function scanBannedToolClaims(text) {
    if (!text) return [];
    const hits = [];
    for (const pat of BANNED_TOOL_CLAIM_PATTERNS) {
        pat.re.lastIndex = 0;
        let m;
        while ((m = pat.re.exec(text)) !== null) {
            const before = text.slice(Math.max(0, m.index - 65), m.index);
            if (CLAIM_NEGATION_RE.test(before)) continue;
            hits.push({
                rule: pat.name,
                match: m[0],
                snippet: text
                    .slice(Math.max(0, m.index - 25), Math.min(text.length, m.index + m[0].length + 25))
                    .replace(/\s+/g, ' ')
                    .trim(),
            });
        }
    }
    return hits;
}

export function scanRenderedLeaks(text, { allowMathUndefined = false } = {}) {
    if (!text) return [];
    const hits = [];
    const patterns = [
        { name: 'nan-leak', re: /\bNaN\b/g },
        { name: 'object-object-leak', re: /\[object Object\]/g },
        { name: 'infinity-leak', re: /(?:^|[\s:=(\[])(?:-?Infinity)(?=$|[\s.,;)\]])/g },
    ];
    if (!allowMathUndefined) {
        patterns.push({ name: 'undefined-leak', re: /\bundefined\b/g });
    } else {
        // In STEM prose, "division by zero is undefined" is valid English; flag UI value leaks like ": undefined" or "undefined%"
        patterns.push({
            name: 'undefined-value-leak',
            re: /(?:[:=]\s*undefined\b|\bundefined\s*(?:%|pts|points|credits|gpa)\b)/gi,
        });
    }

    for (const pat of patterns) {
        pat.re.lastIndex = 0;
        let m;
        while ((m = pat.re.exec(text)) !== null) {
            hits.push({
                rule: pat.name,
                match: m[0].trim(),
                snippet: text
                    .slice(Math.max(0, m.index - 20), Math.min(text.length, m.index + m[0].length + 20))
                    .replace(/\s+/g, ' ')
                    .trim(),
            });
        }
    }
    return hits;
}

const HEAD_CAPTURE_RE = /<head\b[^>]*>([\s\S]*?)<\/head>/i;
const META_TAG_SCAN_RE = /<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const LINK_TAG_SCAN_RE = /<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

function getHtmlAttr(tag, attrName) {
    const re = new RegExp(`(?:^|[\\s<])${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
    const m = tag.match(re);
    if (!m) return null;
    return decodeHtmlEntities(m[1] ?? m[2] ?? m[3] ?? '');
}

export function parseOpenGraphMeta(html) {
    const head = html.match(HEAD_CAPTURE_RE)?.[1] ?? html;
    const metas = head.match(META_TAG_SCAN_RE) ?? [];
    const out = { title: '', description: '', url: '', image: '' };
    for (const tag of metas) {
        const prop = (getHtmlAttr(tag, 'property') ?? '').toLowerCase();
        if (!prop.startsWith('og:')) continue;
        const content = getHtmlAttr(tag, 'content') ?? '';
        if (prop === 'og:title' && !out.title) out.title = content;
        else if (prop === 'og:description' && !out.description) out.description = content;
        else if (prop === 'og:url' && !out.url) out.url = content;
        else if (prop === 'og:image' && !out.image) out.image = content;
    }
    return out;
}

export function parseTwitterMeta(html) {
    const head = html.match(HEAD_CAPTURE_RE)?.[1] ?? html;
    const metas = head.match(META_TAG_SCAN_RE) ?? [];
    const out = { title: '', description: '', image: '', card: '' };
    for (const tag of metas) {
        const key = (getHtmlAttr(tag, 'name') ?? getHtmlAttr(tag, 'property') ?? '').toLowerCase();
        if (!key.startsWith('twitter:')) continue;
        const content = getHtmlAttr(tag, 'content') ?? '';
        if (key === 'twitter:title' && !out.title) out.title = content;
        else if (key === 'twitter:description' && !out.description) out.description = content;
        else if (key === 'twitter:image' && !out.image) out.image = content;
        else if (key === 'twitter:card' && !out.card) out.card = content;
    }
    return out;
}

export function parseMarkdownAlternates(html) {
    const head = html.match(HEAD_CAPTURE_RE)?.[1] ?? html;
    const links = head.match(LINK_TAG_SCAN_RE) ?? [];
    const results = [];
    for (const tag of links) {
        const rel = (getHtmlAttr(tag, 'rel') ?? '').toLowerCase().split(/\s+/);
        const type = (getHtmlAttr(tag, 'type') ?? '').toLowerCase().trim();
        const href = (getHtmlAttr(tag, 'href') ?? '').trim();
        if (rel.includes('alternate') && type === 'text/markdown' && href) {
            results.push({
                href,
                type,
                title: getHtmlAttr(tag, 'title') ?? '',
            });
        }
    }
    return results;
}

function extractBalancedElementInnerHtml(html, openTagRe) {
    if (!html) return null;
    const flags = openTagRe.flags.replace(/g/g, '');
    const re = new RegExp(openTagRe.source, flags);
    const openMatch = re.exec(html);
    if (!openMatch) return null;
    const tagName = (openMatch[1] || '').toLowerCase();
    if (!tagName || /\/>\s*$/.test(openMatch[0])) return '';
    const contentStart = openMatch.index + openMatch[0].length;
    const tagScanner = new RegExp(
        `<(\\/?)${escapeRegex(tagName)}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`,
        'gi'
    );
    tagScanner.lastIndex = contentStart;
    let depth = 1;
    let m;
    while ((m = tagScanner.exec(html)) !== null) {
        if (m[1] === '/') {
            depth -= 1;
            if (depth === 0) {
                return html.slice(contentStart, m.index);
            }
        } else if (!/\/>\s*$/.test(m[0])) {
            depth += 1;
        }
    }
    return html.slice(contentStart);
}

export function extractAeoSummaryText(html) {
    const { innerHtml } = extractMainInnerHtml(html);
    const scope = innerHtml ?? html;
    const summaryInner = extractBalancedElementInnerHtml(
        scope,
        /<(p|div|section)\b(?:[^>"']|"[^"]*"|'[^']*')*\bclass\s*=\s*(?:"[^"]*\baeo-summary\b[^"]*"|'[^']*\baeo-summary\b[^']*')(?:[^>"']|"[^"]*"|'[^']*')*>/i
    );
    return summaryInner !== null ? stripTags(summaryInner) : '';
}

export function scanDoubleNumberedSteps(html) {
    const { innerHtml } = extractMainInnerHtml(html);
    const scope = innerHtml ?? html;
    const hits = [];
    const olRe = /<ol\b[^>]*>([\s\S]*?)<\/ol>/gi;
    const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
    let olMatch;
    while ((olMatch = olRe.exec(scope)) !== null) {
        const olBody = olMatch[1];
        liRe.lastIndex = 0;
        let liMatch;
        while ((liMatch = liRe.exec(olBody)) !== null) {
            const liHtml = liMatch[1];
            const h3Match = liHtml.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i);
            const h3Text = h3Match ? stripTags(h3Match[1]) : '';
            const badgeMatch = liHtml.match(/<span\b[^>]*>\s*\d+\s*<\/span>/i);
            if (h3Text && /^\d+\.\s+/.test(h3Text)) {
                hits.push({
                    rule: badgeMatch ? 'double-numbered-step-badge-h3' : 'double-numbered-step-h3',
                    match: h3Text,
                    snippet: stripTags(liHtml).slice(0, 100),
                });
                continue;
            }
            if (!h3Match) {
                const liText = stripTags(liHtml);
                if (/^\d+\.\s+/.test(liText)) {
                    hits.push({
                        rule: 'double-numbered-ol-li',
                        match: liText.slice(0, 40),
                        snippet: liText.slice(0, 100),
                    });
                }
            }
        }
    }
    return hits;
}

export function scanEmDashViolations(html, opts = {}) {
    const title = opts.title ?? parseTitle(html);
    const og = opts.ogTitle !== undefined ? { title: opts.ogTitle } : parseOpenGraphMeta(html);
    const tw = opts.twitterTitle !== undefined ? { title: opts.twitterTitle } : parseTwitterMeta(html);
    const h1 = opts.h1 ?? (parseH1s(html)[0] ?? '');
    const aeoSummary = opts.aeoSummary ?? extractAeoSummaryText(html);

    const hits = [];
    const checkField = (region, value) => {
        if (value && value.includes('\u2014')) {
            hits.push({ rule: 'em-dash-violation', region, match: value });
        }
    };
    checkField('title', title);
    checkField('og:title', og.title);
    checkField('twitter:title', tw.title);
    checkField('h1', h1);
    checkField('aeo-summary', aeoSummary);

    // Scope CTA em-dash checks strictly to <main> <a>/<button> (plus toast container if present),
    // never touching protected <header>/<nav> (Navbar.tsx).
    const { innerHtml } = extractMainInnerHtml(html);
    const mainScope = innerHtml ?? '';
    const ctaRe = /<(a|button)\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/\1>/gi;
    const scanCtasInScope = (scopeHtml, regionPrefix) => {
        if (!scopeHtml) return;
        ctaRe.lastIndex = 0;
        let m;
        while ((m = ctaRe.exec(scopeHtml)) !== null) {
            const text = stripTags(m[2]);
            if (text.includes('\u2014')) {
                hits.push({ rule: 'em-dash-cta', region: `${regionPrefix}-${m[1].toLowerCase()}`, match: text });
            }
        }
    };
    scanCtasInScope(mainScope, 'main');

    const toastInner = extractBalancedElementInnerHtml(
        html,
        /<([a-z][a-z0-9-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*\bdata-testid\s*=\s*(?:"tool-post-success-toast"|'tool-post-success-toast')(?:[^>"']|"[^"]*"|'[^']*')*>/i
    );
    if (toastInner && !mainScope.includes(toastInner)) {
        scanCtasInScope(toastInner, 'toast');
    }
    return hits;
}

function isValidIsoCalendarDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m) return false;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    const dt = new Date(Date.UTC(year, month - 1, day));
    return (
        dt.getUTCFullYear() === year &&
        dt.getUTCMonth() === month - 1 &&
        dt.getUTCDate() === day
    );
}

export function validateJsonLdGraphIds(
    routePath,
    html,
    {
        requireWebsite = true,
        requireOrganization = true,
        requireOfferPriceValidUntil = true,
    } = {}
) {
    const parsed = validateJsonLdContextAndParse(routePath, html);
    const errs = [...parsed.errors];
    if (parsed.nodes.length === 0) return { ok: false, errors: errs };

    const { blocks } = extractJsonLd(html);
    const nodes = parsed.nodes;

    const definedById = new Map();
    for (const node of nodes) {
        if (!node || typeof node !== 'object' || Array.isArray(node)) continue;
        const id = node['@id'];
        if (typeof id !== 'string' || !id.trim()) continue;
        const keys = Object.keys(node);
        // A node definition has @type or properties beyond just {'@id': '...'}
        if (keys.length > 1 || hasNodeType(node, 'WebSite') || hasNodeType(node, 'Organization')) {
            if (!definedById.has(id)) definedById.set(id, []);
            definedById.get(id).push(node);
        }
    }

    if (requireWebsite) {
        const siteNodes = definedById.get('https://www.examghost.com/#website') ?? [];
        if (!siteNodes.some((n) => hasNodeType(n, 'WebSite'))) {
            errs.push(
                `${routePath}: @graph missing local WebSite node with @id "https://www.examghost.com/#website"`
            );
        }
    }

    if (requireOrganization) {
        const orgNodes = definedById.get('https://www.examghost.com/#organization') ?? [];
        if (!orgNodes.some((n) => hasNodeType(n, 'Organization'))) {
            errs.push(
                `${routePath}: @graph missing local Organization node with @id "https://www.examghost.com/#organization"`
            );
        }
    }

    const dangling = new Set();
    const visitRefs = (val) => {
        if (!val || typeof val !== 'object') return;
        if (Array.isArray(val)) {
            val.forEach(visitRefs);
            return;
        }
        const keys = Object.keys(val);
        if (keys.length === 1 && keys[0] === '@id' && typeof val['@id'] === 'string') {
            const ref = val['@id'];
            if (!definedById.has(ref)) {
                dangling.add(ref);
            }
            return;
        }
        for (const k of keys) {
            if (k === '@id') continue;
            visitRefs(val[k]);
        }
    };
    visitRefs(blocks);

    for (const ref of [...dangling].sort()) {
        errs.push(`${routePath}: dangling JSON-LD @id reference "${ref}" not defined in @graph`);
    }

    if (requireOfferPriceValidUntil) {
        const appNodes = nodes.filter(
            (n) => hasNodeType(n, 'WebApplication') || hasNodeType(n, 'SoftwareApplication')
        );
        for (const app of appNodes) {
            const offers = Array.isArray(app.offers) ? app.offers : app.offers ? [app.offers] : [];
            if (offers.length === 0) {
                errs.push(`${routePath}: WebApplication/SoftwareApplication missing offers`);
                continue;
            }
            for (const offer of offers) {
                const pvu = String(offer?.priceValidUntil ?? '');
                if (!isValidIsoCalendarDate(pvu)) {
                    errs.push(
                        `${routePath}: Offer missing valid priceValidUntil (YYYY-MM-DD), got "${pvu}"`
                    );
                }
            }
        }
    }

    return { ok: errs.length === 0, errors: errs };
}

function collectTsFiles(dir) {
    const out = [];
    if (!fs.existsSync(dir)) return out;
    const walk = (cur) => {
        for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
            const full = path.join(cur, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.isFile() && /\.(?:ts|tsx)$/i.test(entry.name)) out.push(full);
        }
    };
    walk(dir);
    return out.sort();
}

export function scanToolsSourceCompliance(repoRoot) {
    const errors = [];
    const siteConfig = loadSiteConfig(repoRoot);
    const rel = (abs) => path.relative(repoRoot, abs).replace(/\\/g, '/');

    const compToolsDir = path.join(repoRoot, 'src', 'components', 'tools');
    const appToolsDir = path.join(repoRoot, 'src', 'app', 'tools');
    const libToolsDir = path.join(repoRoot, 'src', 'lib', 'tools');
    const dataToolsFile = path.join(repoRoot, 'src', 'data', 'tools.ts');

    const compFiles = collectTsFiles(compToolsDir);
    const appFiles = collectTsFiles(appToolsDir);
    const libFiles = collectTsFiles(libToolsDir);
    const allFiles = [
        ...compFiles,
        ...appFiles,
        ...libFiles,
        ...(fs.existsSync(dataToolsFile) ? [dataToolsFile] : []),
    ];

    // 1. R2: ToolPostSuccessToast.tsx presence + ToolPageShell mounting
    const toastPath = path.join(compToolsDir, 'ToolPostSuccessToast.tsx');
    const shellPath = path.join(compToolsDir, 'ToolPageShell.tsx');
    if (!fs.existsSync(toastPath)) {
        errors.push('Missing src/components/tools/ToolPostSuccessToast.tsx');
    } else if (fs.existsSync(shellPath)) {
        const shellSrc = fs.readFileSync(shellPath, 'utf8');
        if (!/ToolPostSuccessToast/.test(shellSrc)) {
            errors.push('src/components/tools/ToolPageShell.tsx does not mount ToolPostSuccessToast');
        }
    }

    // 2. R2: Upsell files must import authoritative URLs from @/components/home/config,
    // require both INSTALL_URL & DISCORD_URL in upsell components, avoid hardcoded URLs,
    // use exact "5 free solves/day, no card", include all 5 shortcuts, and avoid em-dash CTAs
    // (including <Link> and ToolWidgetFrame.tsx footerBar upsells).
    const upsellTargets = [
        {
            file: path.join(compToolsDir, 'ToolInlineUpsell.tsx'),
            requireConfigImport: true,
            requireInstallAndDiscord: true,
            requireOfferString: true,
            requireShortcuts: false,
        },
        {
            file: toastPath,
            requireConfigImport: true,
            requireInstallAndDiscord: true,
            requireOfferString: true,
            requireShortcuts: false,
        },
        {
            file: path.join(compToolsDir, 'AiToolClient.tsx'),
            requireConfigImport: true,
            requireInstallAndDiscord: true,
            requireOfferString: true,
            requireShortcuts: false,
        },
        {
            file: path.join(compToolsDir, 'ToolWidgetFrame.tsx'),
            requireConfigImport: false,
            requireInstallAndDiscord: false,
            requireOfferString: false,
            requireShortcuts: false,
        },
        {
            file: shellPath,
            requireConfigImport: false,
            requireInstallAndDiscord: false,
            requireOfferString: false,
            requireShortcuts: false,
        },
    ];
    const hardcodedUpsellUrlRe =
        /https?:\/\/(?:discord\.gg\/|discord\.com\/invite\/|chromewebstore\.google\.com\/|chrome\.google\.com\/webstore\/)/i;
    const valueConfigImportRe = /import\s*\{([^}]*)\}\s*from\s+['"]@\/components\/home\/config['"]/g;

    for (const target of upsellTargets) {
        if (!fs.existsSync(target.file)) continue;
        const raw = fs.readFileSync(target.file, 'utf8');
        const label = rel(target.file);

        const importedSymbols = new Map(); // originalName -> localName
        let impM;
        valueConfigImportRe.lastIndex = 0;
        while ((impM = valueConfigImportRe.exec(raw)) !== null) {
            for (const part of impM[1].split(',')) {
                const cleaned = part.trim().replace(/^type\s+/, '');
                if (!cleaned) continue;
                const aliasM = /^([A-Za-z0-9_$]+)\s+as\s+([A-Za-z0-9_$]+)$/.exec(cleaned);
                if (aliasM) {
                    importedSymbols.set(aliasM[1], aliasM[2]);
                } else {
                    importedSymbols.set(cleaned, cleaned);
                }
            }
        }
        const bodyWithoutConfigImports = raw.replace(valueConfigImportRe, '');
        const hasConfigImport = importedSymbols.size > 0;
        const hasInlineUpsellLink =
            /\bINSTALL_URL\b|\bDISCORD_URL\b|Add to Chrome|Join Discord/i.test(raw);

        if ((target.requireConfigImport || hasInlineUpsellLink) && !hasConfigImport) {
            errors.push(`${label}: must import authoritative URLs from '@/components/home/config'`);
        }
        if (target.requireInstallAndDiscord) {
            for (const sym of ['INSTALL_URL', 'DISCORD_URL']) {
                const local = importedSymbols.get(sym);
                const usedInBody =
                    local && new RegExp(`\\b${escapeRegex(local)}\\b`).test(bodyWithoutConfigImports);
                if (!local || !usedInBody) {
                    errors.push(
                        `${label}: must import and reference ${sym} from '@/components/home/config'`
                    );
                }
            }
        }
        if (hardcodedUpsellUrlRe.test(raw)) {
            errors.push(`${label}: hardcodes raw INSTALL_URL/DISCORD_URL instead of config.ts import`);
        }
        if (target.requireOfferString && !/5\s+free\s+solves\s*\/\s*day,\s*no\s+card/i.test(raw)) {
            errors.push(`${label}: missing exact "5 free solves/day, no card" offer string`);
        }
        if (target.requireShortcuts) {
            const hasDoubleClick = /Double-click/i.test(raw);
            const hasAlt1 = /Alt\+1/i.test(raw);
            const hasAlt2 = /Alt\+2/i.test(raw) || /Alt\+1\/2\/3/i.test(raw);
            const hasAlt3 = /Alt\+3/i.test(raw) || /Alt\+1\/2\/3/i.test(raw);
            const hasAltS = /Alt\+S/i.test(raw);
            if (!hasDoubleClick || !hasAlt1 || !hasAlt2 || !hasAlt3 || !hasAltS) {
                errors.push(`${label}: missing one or more required shortcuts (Double-click, Alt+1/2/3, Alt+S)`);
            }
        }
        // Check CTA links/buttons/<Link> in TSX for em-dash
        const ctaTagRe = /<(a|button|Link)\b[\s\S]*?<\/\1>/gi;
        let ctaM;
        while ((ctaM = ctaTagRe.exec(raw)) !== null) {
            if (ctaM[0].includes('\u2014') || /&mdash;|\\u2014/i.test(ctaM[0])) {
                errors.push(`${label}: CTA <${mTag(ctaM[1])}> contains em-dash (\u2014)`);
            }
        }
    }

    // 3. R2: scanEvasion across ALL /tools source files (including client-only components/toasts)
    for (const f of allFiles) {
        const raw = fs.readFileSync(f, 'utf8');
        const stripped = stripTsCommentsAndTypes(raw);
        const hits = scanEvasion(stripped);
        for (const h of hits) {
            errors.push(`${rel(f)} [scanEvasion:${h.rule}]: ${h.match} (${h.snippet})`);
        }
    }

    // 4. R3: scanAiSlop across copy-bearing /tools source files
    const slopTargets = [
        ...appFiles,
        ...compFiles.filter((f) => path.dirname(f) === compToolsDir),
        ...[
            path.join(libToolsDir, 'm5-content.ts'),
            path.join(libToolsDir, 'jsonld.ts'),
        ].filter((f) => fs.existsSync(f)),
        ...(fs.existsSync(dataToolsFile) ? [dataToolsFile] : []),
    ];
    for (const f of slopTargets) {
        const raw = fs.readFileSync(f, 'utf8');
        const stripped = stripTsCommentsAndTypes(raw);
        const hits = scanAiSlop(stripped);
        for (const h of hits) {
            errors.push(`${rel(f)} [scanAiSlop:${h.rule}]: ${h.match} (${h.snippet})`);
        }
    }

    // 5. R3: Double-numbered step titles (`title: '1. ...'`) in app/tools & lib/tools
    for (const f of [...appFiles, ...libFiles]) {
        const raw = fs.readFileSync(f, 'utf8');
        const re = /\btitle\s*:\s*(['"`])\s*\d+\.\s+([^\n]*?)\1/g;
        let m;
        while ((m = re.exec(raw)) !== null) {
            errors.push(`${rel(f)}: double-numbered step title "${m[2].slice(0, 60)}"`);
        }
    }

    // 6. R3: Em-dash in static titles/headings
    const titleTargets = [
        ...appFiles,
        ...[
            path.join(libToolsDir, 'm5-content.ts'),
            path.join(appToolsDir, 'ap-score-calculator', 'ap-exam-content.ts'),
        ].filter((f) => fs.existsSync(f)),
        ...(fs.existsSync(dataToolsFile) ? [dataToolsFile] : []),
    ];
    for (const f of titleTargets) {
        const raw = fs.readFileSync(f, 'utf8');
        const assignRe = /(?:const\s+PAGE_TITLE\s*=|\b(?:seoTitle|h1|shortTitle)\s*:)\s*(['"`])([\s\S]*?)\1/g;
        let m;
        while ((m = assignRe.exec(raw)) !== null) {
            if (m[2].includes('\u2014')) {
                errors.push(`${rel(f)}: title/heading contains em-dash (\u2014): "${m[2]}"`);
            }
        }
    }

    return {
        ok: errors.length === 0,
        errors,
        scannedFiles: allFiles.length,
        siteConfig,
    };
}

function mTag(tag) {
    return String(tag || '').toLowerCase();
}
