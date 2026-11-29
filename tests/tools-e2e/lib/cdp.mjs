import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const DEFAULT_CHROME_PATH =
    process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const DEVTOOLS_WS_RE = /DevTools listening on (ws:\/\/[^\s\r\n]+)/;

export function parseDevToolsWsUrl(stderrText) {
    if (!stderrText) return null;
    const m = String(stderrText).match(DEVTOOLS_WS_RE);
    return m ? m[1] : null;
}

export function isIgnoredLocalPlatformAsset(url) {
    if (!url) return false;
    try {
        const parsed = new URL(url);
        if (parsed.pathname === '/favicon.ico') return true;
        const isLoopback =
            parsed.hostname === '127.0.0.1' ||
            parsed.hostname === 'localhost' ||
            parsed.hostname === '[::1]';
        return isLoopback && parsed.pathname === '/_vercel/insights/script.js';
    } catch {
        return String(url).endsWith('/favicon.ico');
    }
}

export function isIgnoredLocalPlatformLogEntry(entry = {}) {
    const url = String(entry.url ?? '');
    const text = String(entry.text ?? '');
    if (entry.source !== 'security' && isIgnoredLocalPlatformAsset(url)) {
        return true;
    }
    if (/MIME type \('text\/html'\) is not executable/i.test(text)) {
        const m = text.match(/Refused to execute script from ['"]([^'"]+)['"]/i);
        if (m && isIgnoredLocalPlatformAsset(m[1])) {
            return true;
        }
    }
    return false;
}

function sleep(ms) {
    return new Promise((resolve) => {
        const t = setTimeout(resolve, ms);
        t.unref?.();
    });
}

function makeTempUserDataDir() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'examghost-tools-cdp-'));
}

const activeBrowsers = new Set();
let exitHookRegistered = false;

function registerExitCleanupHook() {
    if (exitHookRegistered) return;
    exitHookRegistered = true;
    process.on('exit', () => {
        for (const entry of [...activeBrowsers]) {
            try {
                entry.cleanupSync();
            } catch {
                // ignore exit cleanup errors
            }
        }
    });
}

export async function launchBrowser({
    chromePath = DEFAULT_CHROME_PATH,
    timeoutMs = 15_000,
    extraArgs = [],
} = {}) {
    if (!fs.existsSync(chromePath)) {
        throw new Error(`Chrome binary not found at ${chromePath}`);
    }
    if (typeof globalThis.WebSocket !== 'function') {
        throw new Error('Node globalThis.WebSocket is required (Node 22/23+)');
    }

    registerExitCleanupHook();

    const userDataDir = makeTempUserDataDir();
    const args = [
        '--headless=new',
        '--remote-debugging-port=0',
        `--user-data-dir=${userDataDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--disable-background-networking',
        ...extraArgs,
        'about:blank',
    ];

    const child = spawn(chromePath, args, {
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: true,
    });

    let stderrBuf = '';
    let closed = false;

    const killChild = (sig = 'SIGTERM') => {
        if (child.exitCode === null && child.signalCode === null) {
            try {
                if (child.pid) process.kill(-child.pid, sig);
            } catch {
                try {
                    child.kill(sig);
                } catch {
                    // ignore
                }
            }
        }
    };

    const removeTempDir = () => {
        try {
            fs.rmSync(userDataDir, { recursive: true, force: true });
        } catch {
            // ignore cleanup failure
        }
    };

    const browserRecord = {
        cleanupSync: () => {
            activeBrowsers.delete(browserRecord);
            killChild('SIGKILL');
            removeTempDir();
        },
    };
    activeBrowsers.add(browserRecord);

    let wsUrl;
    try {
        wsUrl = await new Promise((resolve, reject) => {
            let resolved = false;
            const timer = setTimeout(() => {
                if (resolved) return;
                resolved = true;
                killChild('SIGKILL');
                removeTempDir();
                reject(
                    new Error(
                        `Timed out after ${timeoutMs}ms waiting for Chrome DevTools WS URL. stderr:\n${stderrBuf}`
                    )
                );
            }, timeoutMs);

            child.once('error', (err) => {
                if (resolved) return;
                resolved = true;
                clearTimeout(timer);
                removeTempDir();
                reject(new Error(`Failed to spawn Chrome: ${err.message}`));
            });

            child.once('exit', (code, sig) => {
                if (resolved) return;
                resolved = true;
                clearTimeout(timer);
                removeTempDir();
                reject(
                    new Error(`Chrome exited prematurely (code=${code}, sig=${sig}). stderr:\n${stderrBuf}`)
                );
            });

            child.stderr?.on('data', (chunk) => {
                if (resolved) return;
                stderrBuf += String(chunk);
                const found = parseDevToolsWsUrl(stderrBuf);
                if (found) {
                    resolved = true;
                    clearTimeout(timer);
                    resolve(found);
                }
            });
        });
    } catch (err) {
        browserRecord.cleanupSync();
        throw err;
    }

    const ws = new globalThis.WebSocket(wsUrl);
    try {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('WebSocket handshake timed out')), 10_000);
            ws.addEventListener('open', () => {
                clearTimeout(timer);
                resolve();
            });
            ws.addEventListener('error', (ev) => {
                clearTimeout(timer);
                reject(new Error(`CDP WebSocket error: ${ev?.message ?? 'unknown'}`));
            });
        });
    } catch (err) {
        try {
            ws.close();
        } catch {
            // ignore
        }
        browserRecord.cleanupSync();
        throw err;
    }

    let nextMsgId = 1;
    const pending = new Map();
    const sessionListeners = new Map(); // sessionId -> Set<fn>

    ws.addEventListener('message', (event) => {
        let msg;
        try {
            msg = JSON.parse(String(event.data));
        } catch {
            return;
        }
        if (typeof msg.id === 'number') {
            const entry = pending.get(msg.id);
            if (entry) {
                pending.delete(msg.id);
                clearTimeout(entry.timer);
                if (msg.error) {
                    entry.reject(
                        new Error(`CDP error (${entry.method}): ${msg.error.message ?? JSON.stringify(msg.error)}`)
                    );
                } else {
                    entry.resolve(msg.result ?? {});
                }
            }
            return;
        }
        if (msg.method) {
            const sid = msg.sessionId ?? '__browser__';
            const set = sessionListeners.get(sid);
            if (set) {
                for (const fn of set) {
                    try {
                        fn(msg.method, msg.params ?? {});
                    } catch {
                        // listener error isolated
                    }
                }
            }
        }
    });

    ws.addEventListener('close', () => {
        for (const [, entry] of pending) {
            clearTimeout(entry.timer);
            entry.reject(new Error('CDP WebSocket closed'));
        }
        pending.clear();
    });

    function send(method, params = {}, sessionId = undefined, cmdTimeoutMs = 20_000) {
        if (closed || ws.readyState !== globalThis.WebSocket.OPEN) {
            return Promise.reject(new Error(`CDP connection closed before calling ${method}`));
        }
        const id = nextMsgId++;
        const payload = { id, method, params };
        if (sessionId) payload.sessionId = sessionId;

        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                pending.delete(id);
                reject(new Error(`CDP command timed out (${cmdTimeoutMs}ms): ${method}`));
            }, cmdTimeoutMs);
            pending.set(id, { resolve, reject, timer, method });
            ws.send(JSON.stringify(payload));
        });
    }

    function addListener(sessionId, fn) {
        const key = sessionId ?? '__browser__';
        if (!sessionListeners.has(key)) sessionListeners.set(key, new Set());
        sessionListeners.get(key).add(fn);
        return () => sessionListeners.get(key)?.delete(fn);
    }

    async function close() {
        if (closed) return;
        try {
            if (ws.readyState === globalThis.WebSocket.OPEN) {
                await Promise.race([
                    send('Browser.close', {}, undefined, 1_000).catch(() => {}),
                    sleep(500),
                ]);
            }
        } catch {
            // ignore
        }
        closed = true;
        activeBrowsers.delete(browserRecord);

        for (const [, entry] of pending) {
            clearTimeout(entry.timer);
            entry.reject(new Error('CDP browser closed'));
        }
        pending.clear();

        try {
            ws.close();
        } catch {
            // ignore
        }

        if (child.exitCode === null && child.signalCode === null) {
            const exited = new Promise((res) => child.once('exit', () => res(true)));
            killChild('SIGTERM');
            const ok = await Promise.race([exited, sleep(1_500).then(() => false)]);
            if (!ok && child.exitCode === null) {
                killChild('SIGKILL');
                await Promise.race([exited, sleep(500)]);
            }
        }
        try {
            child.stdout?.destroy();
            child.stderr?.destroy();
            child.unref();
        } catch {
            // ignore
        }
        removeTempDir();
    }

    const onSignal = () => {
        close().finally(() => process.exit(1));
    };
    process.once('SIGINT', onSignal);
    process.once('SIGTERM', onSignal);

    async function newPage() {
        const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
        const { sessionId } = await send('Target.attachToTarget', {
            targetId,
            flatten: true,
        });

        await send('Page.enable', {}, sessionId);
        await send('Runtime.enable', {}, sessionId);
        await send('Network.enable', {}, sessionId);
        await send('Log.enable', {}, sessionId);

        let topFrameId = null;
        try {
            const ft = await send('Page.getFrameTree', {}, sessionId);
            topFrameId = ft?.frameTree?.frame?.id ?? null;
        } catch {
            topFrameId = null;
        }

        const consoleErrors = [];
        const consoleWarnings = [];
        const pageErrors = [];
        const failedRequests = [];
        const apiRequests = [];
        const cspViolations = [];
        const mainDocumentRedirects = [];
        let mainDocumentStatus = null;
        const pendingRequests = new Map();
        const routeMocks = [];
        let fetchEnabled = false;
        let fetchLifecycleChain = Promise.resolve();
        let activeLoadResolve = null;
        let requestedViewportWidth = null;
        let requestedViewportHeight = null;
        const grantedClipboardOrigins = new Set();

        const matchesRouteMatcher = (matcher, reqUrl, req) => {
            if (typeof matcher === 'function') return Boolean(matcher(reqUrl, req));
            if (matcher instanceof RegExp) {
                if (matcher.global) matcher.lastIndex = 0;
                return matcher.test(reqUrl);
            }
            return reqUrl.includes(String(matcher));
        };

        async function handlePausedRequest(params) {
            const reqUrl = String(params.request?.url ?? '');
            const stack = [...routeMocks].reverse();
            for (const entry of stack) {
                let matched = false;
                try {
                    matched = matchesRouteMatcher(entry.urlMatcher, reqUrl, params.request);
                } catch (err) {
                    if (!entry.error) entry.error = err;
                    await send('Fetch.continueRequest', { requestId: params.requestId }, sessionId).catch(() => {});
                    return;
                }
                if (!matched) continue;

                let mocked;
                try {
                    mocked = await entry.handler(params.request);
                } catch (err) {
                    if (!entry.error) entry.error = err;
                    await send('Fetch.continueRequest', { requestId: params.requestId }, sessionId).catch(() => {});
                    return;
                }
                if (!mocked) continue;
                const status = mocked.status ?? 200;
                const bodyStr =
                    typeof mocked.body === 'string' ? mocked.body : JSON.stringify(mocked.body ?? {});
                const headersObj = mocked.headers ?? { 'content-type': 'application/json' };
                const responseHeaders = Object.entries(headersObj).map(([name, value]) => ({
                    name,
                    value: String(value),
                }));
                await send(
                    'Fetch.fulfillRequest',
                    {
                        requestId: params.requestId,
                        responseCode: status,
                        responseHeaders,
                        body: Buffer.from(bodyStr, 'utf8').toString('base64'),
                    },
                    sessionId
                ).catch(() => {});
                return;
            }
            await send('Fetch.continueRequest', { requestId: params.requestId }, sessionId).catch(() => {});
        }

        const unsubscribe = addListener(sessionId, (method, params) => {
            if (method === 'Fetch.requestPaused') {
                void handlePausedRequest(params);
            } else if (method === 'Page.loadEventFired' && activeLoadResolve) {
                const fn = activeLoadResolve;
                activeLoadResolve = null;
                fn();
            } else if (method === 'Runtime.consoleAPICalled') {
                if (params.type === 'error' || params.type === 'warning') {
                    const msg = (params.args ?? [])
                        .map((a) => a.value ?? a.description ?? '')
                        .join(' ')
                        .trim();
                    if (msg) {
                        if (params.type === 'error') consoleErrors.push(msg);
                        else consoleWarnings.push(msg);
                    }
                }
            } else if (method === 'Runtime.exceptionThrown') {
                const details = params.exceptionDetails ?? {};
                const msg =
                    details.exception?.description ||
                    details.text ||
                    'Uncaught JS exception';
                pageErrors.push(msg);
            } else if (method === 'Log.entryAdded') {
                const entry = params.entry ?? {};
                if (isIgnoredLocalPlatformLogEntry(entry)) return;
                const text = String(entry.text ?? '');
                if (
                    entry.source === 'security' ||
                    /content security policy|csp|refused to (?:load|execute|connect)/i.test(text)
                ) {
                    cspViolations.push(text);
                } else if (entry.level === 'error') {
                    consoleErrors.push(text);
                } else if (entry.level === 'warning') {
                    consoleWarnings.push(text);
                }
            } else if (method === 'Network.requestWillBeSent') {
                const url = String(params.request?.url ?? '');
                const reqMethod = String(params.request?.method ?? 'GET');
                pendingRequests.set(params.requestId, { url, method: reqMethod });
                if (
                    params.type === 'Document' &&
                    params.redirectResponse &&
                    (!topFrameId || params.frameId === topFrameId)
                ) {
                    const rStatus = Number(params.redirectResponse.status ?? 0);
                    if (rStatus >= 300 && rStatus < 400) {
                        mainDocumentRedirects.push({
                            url: String(params.redirectResponse.url ?? url),
                            status: rStatus,
                            location: params.redirectResponse.headers?.location ?? null,
                        });
                    }
                }
                if (/\/api\/|openrouter\.ai/i.test(url)) {
                    apiRequests.push({
                        url,
                        method: reqMethod,
                        postData: params.request?.postData ?? null,
                    });
                }
            } else if (method === 'Network.responseReceived') {
                const url = String(params.response?.url ?? '');
                const status = Number(params.response?.status ?? 0);
                if (
                    params.type === 'Document' &&
                    !url.startsWith('about:blank') &&
                    (!topFrameId || params.frameId === topFrameId)
                ) {
                    mainDocumentStatus = status;
                }
                if (status >= 400 && !isIgnoredLocalPlatformAsset(url)) {
                    failedRequests.push({ url, status });
                }
            } else if (method === 'Network.loadingFailed') {
                const req = pendingRequests.get(params.requestId);
                if (req && !params.canceled && !isIgnoredLocalPlatformAsset(req.url)) {
                    failedRequests.push({
                        url: req.url,
                        errorText: params.errorText ?? 'loadingFailed',
                    });
                }
            }
        });

        function resetDiagnostics() {
            consoleErrors.length = 0;
            consoleWarnings.length = 0;
            pageErrors.length = 0;
            failedRequests.length = 0;
            apiRequests.length = 0;
            cspViolations.length = 0;
            mainDocumentRedirects.length = 0;
            mainDocumentStatus = null;
        }

        function getDiagnostics() {
            return {
                consoleErrors: [...consoleErrors],
                consoleWarnings: [...consoleWarnings],
                pageErrors: [...pageErrors],
                failedRequests: [...failedRequests],
                apiRequests: [...apiRequests],
                cspViolations: [...cspViolations],
                mainDocumentStatus,
                mainDocumentRedirects: [...mainDocumentRedirects],
            };
        }

        async function setViewport(width, height, isMobile = false) {
            requestedViewportWidth = width;
            requestedViewportHeight = height;
            await send(
                'Emulation.setDeviceMetricsOverride',
                {
                    width,
                    height,
                    deviceScaleFactor: isMobile ? 2 : 1,
                    mobile: Boolean(isMobile),
                },
                sessionId
            );
            await send(
                'Emulation.setTouchEmulationEnabled',
                { enabled: Boolean(isMobile) },
                sessionId
            );
        }

        async function setExtraHeaders(headers = {}) {
            await send('Network.setExtraHTTPHeaders', { headers }, sessionId);
        }

        async function grantClipboardPermissions(targetUrl) {
            try {
                const parsed = new URL(targetUrl);
                if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
                if (grantedClipboardOrigins.has(parsed.origin)) return true;
                await send('Browser.grantPermissions', {
                    origin: parsed.origin,
                    permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
                });
                grantedClipboardOrigins.add(parsed.origin);
                return true;
            } catch {
                return false;
            }
        }

        async function goto(url, { timeoutMs: navTimeoutMs = 20_000, settleMs = 400 } = {}) {
            mainDocumentStatus = null;
            mainDocumentRedirects.length = 0;
            await grantClipboardPermissions(url);
            const loadPromise = new Promise((res) => {
                activeLoadResolve = res;
            });
            const navRes = await send('Page.navigate', { url }, sessionId, navTimeoutMs);
            if (navRes.errorText) {
                activeLoadResolve = null;
                throw new Error(`Navigation failed for ${url}: ${navRes.errorText}`);
            }
            await Promise.race([
                loadPromise,
                sleep(navTimeoutMs).then(() => {
                    activeLoadResolve = null;
                }),
            ]);
            await sleep(settleMs);
            return {
                status: mainDocumentStatus,
                redirects: [...mainDocumentRedirects],
            };
        }

        async function evalJs(expression, optionsOrTimeoutMs = {}) {
            const timeoutMs =
                typeof optionsOrTimeoutMs === 'number'
                    ? optionsOrTimeoutMs
                    : (optionsOrTimeoutMs?.timeoutMs ?? 20_000);
            const userGesture =
                typeof optionsOrTimeoutMs === 'object' && optionsOrTimeoutMs !== null
                    ? Boolean(optionsOrTimeoutMs.userGesture)
                    : false;
            const evalParams = {
                expression,
                awaitPromise: true,
                returnByValue: true,
            };
            if (userGesture) {
                evalParams.userGesture = true;
            }
            const res = await send('Runtime.evaluate', evalParams, sessionId, timeoutMs);
            if (res.exceptionDetails) {
                const errText =
                    res.exceptionDetails.exception?.description ||
                    res.exceptionDetails.text ||
                    'Runtime.evaluate exception';
                throw new Error(errText);
            }
            return res.result?.value;
        }

        async function fillControl(selectorOrLabel, value) {
            const ok = await evalJs(`(() => {
                const targetKey = ${JSON.stringify(selectorOrLabel)};
                const nextVal = ${JSON.stringify(String(value))};
                let el = null;
                try { el = document.querySelector(targetKey); } catch {}
                if (!el) {
                    const keyLower = targetKey.toLowerCase();
                    const labels = [...document.querySelectorAll('label')];
                    for (const lbl of labels) {
                        if ((lbl.textContent || '').toLowerCase().includes(keyLower)) {
                            const forId = lbl.getAttribute('for');
                            if (forId) el = document.getElementById(forId);
                            if (!el) el = lbl.querySelector('input, textarea, select');
                            if (el) break;
                        }
                    }
                }
                if (!el) {
                    const controls = [...document.querySelectorAll('input, textarea, select')];
                    const keyLower = targetKey.toLowerCase();
                    el = controls.find((c) => {
                        const aria = (c.getAttribute('aria-label') || '').toLowerCase();
                        const ph = (c.getAttribute('placeholder') || '').toLowerCase();
                        const nm = (c.getAttribute('name') || '').toLowerCase();
                        return aria.includes(keyLower) || ph.includes(keyLower) || nm.includes(keyLower);
                    }) || null;
                }
                if (!el) return false;
                el.focus();
                const tag = el.tagName.toLowerCase();
                if (tag === 'select') {
                    const opt = [...el.options].find((o) => o.value === nextVal || o.text.trim().toLowerCase() === nextVal.toLowerCase());
                    el.value = opt ? opt.value : nextVal;
                } else {
                    const proto = tag === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
                    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
                    if (desc && desc.set) {
                        desc.set.call(el, nextVal);
                    } else {
                        el.value = nextVal;
                    }
                }
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
                return true;
            })()`);
            if (!ok) {
                throw new Error(`fillControl could not find control matching "${selectorOrLabel}"`);
            }
            await sleep(100);
        }

        async function clickButtonMatching(regex) {
            const clicked = await evalJs(`(() => {
                const re = new RegExp(${JSON.stringify(regex.source)}, ${JSON.stringify(regex.flags)});
                const controlSelector = 'button, [role="button"], input[type="button"], input[type="submit"]';
                const mainRoot = document.querySelector('main');
                const mainControls = mainRoot ? [...mainRoot.querySelectorAll(controlSelector)] : [];
                const allControls = [...document.querySelectorAll(controlSelector)];
                const seen = new Set();
                const els = [];
                for (const el of [...mainControls, ...allControls]) {
                    if (!seen.has(el)) {
                        seen.add(el);
                        els.push(el);
                    }
                }
                for (const el of els) {
                    if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
                    const style = window.getComputedStyle(el);
                    if (style.display === 'none' || style.visibility === 'hidden') continue;
                    const rect = el.getBoundingClientRect();
                    if (rect.width === 0 || rect.height === 0) continue;
                    const txt = (el.textContent || el.value || '').replace(/\\s+/g, ' ').trim();
                    const aria = (el.getAttribute('aria-label') || '').trim();
                    if (re.test(txt) || (aria && re.test(aria))) {
                        el.scrollIntoView({ block: 'center', inline: 'nearest' });
                        el.click();
                        return txt || aria;
                    }
                }
                return null;
            })()`, { userGesture: true });
            if (!clicked) {
                throw new Error(`clickButtonMatching could not find visible button matching ${regex}`);
            }
            await sleep(150);
            return clicked;
        }

        async function clickSamplePreset(regex = /sample|try|preset|example|load/i) {
            const clicked = await evalJs(`(() => {
                const re = new RegExp(${JSON.stringify(regex.source)}, ${JSON.stringify(regex.flags)});
                const scope = document.querySelector('main') || document.body;
                if (!scope) return null;
                const controlSelector = 'button, [role="button"], input[type="button"], input[type="submit"]';
                const isVisibleBtn = (el) => {
                    if (!el || el.tagName.toLowerCase() === 'a') return false;
                    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
                    const style = window.getComputedStyle(el);
                    if (style.display === 'none' || style.visibility === 'hidden') return false;
                    const rect = el.getBoundingClientRect();
                    return rect.width > 0 && rect.height > 0;
                };
                const labelOf = (el) => (el.textContent || el.value || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
                const buttons = [...scope.querySelectorAll(controlSelector)].filter(isVisibleBtn);
                const matchesExplicitNonTry = (cand) => {
                    if (!cand) return false;
                    if (!re.test(cand)) return false;
                    if (!/try/i.test(re.source)) return true;
                    return re.test(cand.replace(/try/gi, ''));
                };

                // 1. Explicit sample/preset/load button text / aria-label match inside <main> (excluding generic "Try ..." buttons)
                for (const btn of buttons) {
                    const txt = labelOf(btn);
                    const aria = (btn.getAttribute('aria-label') || '').trim();
                    if (matchesExplicitNonTry(txt) || matchesExplicitNonTry(aria)) {
                        btn.scrollIntoView({ block: 'center', inline: 'nearest' });
                        btn.click();
                        return txt || aria;
                    }
                }

                // 2. Preset bar pattern (e.g., AiPresetBar: <span>Try a sample:</span> + topic <button>s)
                const labelRe = /\\b(?:try\\s+(?:a\\s+)?sample|sample\\s*presets?|presets?|examples?|load\\s+sample)\\b/i;
                const labelCandidates = [...scope.querySelectorAll('span, p, label, strong, h2, h3, h4, div')];
                for (const node of labelCandidates) {
                    if (node.querySelector(controlSelector)) continue;
                    const directText = [...node.childNodes]
                        .filter((c) => c.nodeType === Node.TEXT_NODE)
                        .map((c) => c.textContent || '')
                        .join(' ')
                        .replace(/\\s+/g, ' ')
                        .trim();
                    const fullText = (node.textContent || '').replace(/\\s+/g, ' ').trim();
                    const candidateText = directText || (fullText.length <= 80 ? fullText : '');
                    if (!candidateText || !labelRe.test(candidateText)) continue;

                    const containers = [node, node.nextElementSibling, node.parentElement].filter(Boolean);
                    for (const container of containers) {
                        const containerControls = container.matches?.(controlSelector)
                            ? [container]
                            : [...container.querySelectorAll(controlSelector)];
                        const presetBtn = containerControls
                            .filter(isVisibleBtn)
                            .find((b) => !/^(?:clear|reset)\\b/i.test(labelOf(b)));
                        if (presetBtn) {
                            const txt = labelOf(presetBtn);
                            presetBtn.scrollIntoView({ block: 'center', inline: 'nearest' });
                            presetBtn.click();
                            return txt;
                        }
                    }
                }

                // 3. Fallback: generic button text / aria-label match (including generic /try/i)
                for (const btn of buttons) {
                    const txt = labelOf(btn);
                    const aria = (btn.getAttribute('aria-label') || '').trim();
                    if (re.test(txt) || (aria && re.test(aria))) {
                        btn.scrollIntoView({ block: 'center', inline: 'nearest' });
                        btn.click();
                        return txt || aria;
                    }
                }
                return null;
            })()`, { userGesture: true });
            if (!clicked) {
                throw new Error(`clickSamplePreset could not find visible sample preset button`);
            }
            await sleep(150);
            return clicked;
        }

        async function clickSelector(sel) {
            const clicked = await evalJs(`(() => {
                const el = document.querySelector(${JSON.stringify(sel)});
                if (!el) return false;
                el.scrollIntoView({ block: 'center', inline: 'nearest' });
                el.click();
                return true;
            })()`, { userGesture: true });
            if (!clicked) {
                throw new Error(`clickSelector could not find selector "${sel}"`);
            }
            await sleep(150);
        }

        async function checkLayout() {
            return evalJs(`(() => {
                const docWidth = document.documentElement.scrollWidth;
                const windowInnerW = window.innerWidth;
                const windowInnerH = window.innerHeight;
                const effectiveW = ${JSON.stringify(requestedViewportWidth)} ?? windowInnerW;
                const effectiveH = ${JSON.stringify(requestedViewportHeight)} ?? windowInnerH;
                const h1 = document.querySelector('main h1') || document.querySelector('h1');
                const h1Rect = h1 ? h1.getBoundingClientRect() : null;
                const widgetEl = document.querySelector('main input, main textarea, main select, main button, main [role="slider"]');
                const widgetRect = widgetEl ? widgetEl.getBoundingClientRect() : null;
                return {
                    scrollWidth: docWidth,
                    innerWidth: effectiveW,
                    innerHeight: effectiveH,
                    windowInnerWidth: windowInnerW,
                    windowInnerHeight: windowInnerH,
                    hasOverflow: docWidth > effectiveW,
                    h1VisibleAboveFold: Boolean(h1Rect && h1Rect.width > 0 && h1Rect.height > 0 && h1Rect.top < effectiveH),
                    widgetVisibleAboveFold: Boolean(widgetRect && widgetRect.width > 0 && widgetRect.height > 0 && widgetRect.top < effectiveH),
                    h1Rect: h1Rect ? { top: h1Rect.top, width: h1Rect.width, height: h1Rect.height } : null,
                    widgetRect: widgetRect ? { top: widgetRect.top, width: widgetRect.width, height: widgetRect.height } : null,
                };
            })()`);
        }

        async function checkInteractiveSanity() {
            return evalJs(`(() => {
                const main = document.querySelector('main');
                if (!main) {
                    return {
                        ok: false,
                        mainH1Count: 0,
                        alertCount: 0,
                        interactiveCount: 0,
                        namedInteractiveCount: 0,
                        unnamedSample: [],
                    };
                }
                const mainH1Count = main.querySelectorAll('h1').length;
                const alertCount = main.querySelectorAll('[role="alert"]').length;
                const selector = 'input, textarea, select, button, [role="slider"], [role="button"], [role="switch"]';
                const controls = [...main.querySelectorAll(selector)].filter((el) => {
                    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
                    if (el.tagName.toLowerCase() === 'input' && el.type === 'hidden') return false;
                    const style = window.getComputedStyle(el);
                    if (style.display === 'none' || style.visibility === 'hidden') return false;
                    const rect = el.getBoundingClientRect();
                    return rect.width > 0 && rect.height > 0;
                });
                const getAccessibleName = (el) => {
                    const ariaLabel = (el.getAttribute('aria-label') || '').trim();
                    if (ariaLabel) return ariaLabel;
                    const labelledBy = (el.getAttribute('aria-labelledby') || '').trim();
                    if (labelledBy) {
                        const text = labelledBy
                            .split(/\\s+/)
                            .map((id) => document.getElementById(id)?.textContent?.trim() || '')
                            .join(' ')
                            .trim();
                        if (text) return text;
                    }
                    if (el.id) {
                        const lbl = document.querySelector(\`label[for="\${CSS.escape(el.id)}"]\`);
                        if (lbl && lbl.textContent?.trim()) return lbl.textContent.trim();
                    }
                    const wrapLbl = el.closest('label');
                    if (wrapLbl && wrapLbl.textContent?.trim()) return wrapLbl.textContent.trim();
                    const ph = (el.getAttribute('placeholder') || '').trim();
                    if (ph) return ph;
                    const titleAttr = (el.getAttribute('title') || '').trim();
                    if (titleAttr) return titleAttr;
                    const tag = el.tagName.toLowerCase();
                    if (tag === 'button' || el.getAttribute('role') === 'button' || el.getAttribute('role') === 'switch') {
                        const txt = (el.textContent || '').replace(/\\s+/g, ' ').trim();
                        if (txt) return txt;
                    }
                    if (tag === 'input' && (el.type === 'button' || el.type === 'submit' || el.type === 'reset')) {
                        const val = (el.value || '').trim();
                        if (val) return val;
                    }
                    return '';
                };
                const unnamed = [];
                let namedCount = 0;
                let unnamedCount = 0;
                for (const c of controls) {
                    const nm = getAccessibleName(c);
                    if (nm) namedCount += 1;
                    else {
                        unnamedCount += 1;
                        if (unnamed.length < 5) unnamed.push(c.tagName.toLowerCase() + (c.id ? '#' + c.id : ''));
                    }
                }
                return {
                    ok: mainH1Count === 1 && alertCount === 0 && namedCount >= 1 && unnamedCount === 0,
                    mainH1Count,
                    alertCount,
                    interactiveCount: controls.length,
                    namedInteractiveCount: namedCount,
                    unnamedCount,
                    unnamedSample: unnamed,
                };
            })()`);
        }

        async function pressKey(key) {
            const SPECIAL_KEYS = {
                Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
                Enter: { key: 'Enter', code: 'Enter', keyCode: 13 },
                Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
                Backspace: { key: 'Backspace', code: 'Backspace', keyCode: 8 },
            };
            const spec = SPECIAL_KEYS[key] ?? {
                key,
                code: key.length === 1 ? `Key${key.toUpperCase()}` : key,
                keyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0,
            };
            await send(
                'Input.dispatchKeyEvent',
                {
                    type: 'rawKeyDown',
                    key: spec.key,
                    code: spec.code,
                    windowsVirtualKeyCode: spec.keyCode,
                    nativeVirtualKeyCode: spec.keyCode,
                },
                sessionId
            );
            await send(
                'Input.dispatchKeyEvent',
                {
                    type: 'keyUp',
                    key: spec.key,
                    code: spec.code,
                    windowsVirtualKeyCode: spec.keyCode,
                    nativeVirtualKeyCode: spec.keyCode,
                },
                sessionId
            );
            await sleep(100);
        }

        async function enableDownloads(downloadDir) {
            fs.mkdirSync(downloadDir, { recursive: true });
            try {
                await send(
                    'Page.setDownloadBehavior',
                    { behavior: 'allow', downloadPath: downloadDir },
                    sessionId
                );
            } catch {
                await send('Browser.setDownloadBehavior', {
                    behavior: 'allow',
                    downloadPath: downloadDir,
                    eventsEnabled: true,
                });
            }
        }

        async function waitForDownload(downloadDir, { ext, timeoutMs: dlTimeoutMs = 10_000 } = {}) {
            const deadline = Date.now() + dlTimeoutMs;
            while (Date.now() < deadline) {
                if (fs.existsSync(downloadDir)) {
                    const files = fs.readdirSync(downloadDir);
                    for (const f of files) {
                        if (f.endsWith('.crdownload') || f.startsWith('.')) continue;
                        if (ext && !f.toLowerCase().endsWith(ext.toLowerCase())) continue;
                        const full = path.join(downloadDir, f);
                        const st = fs.statSync(full);
                        if (st.isFile() && st.size > 0) {
                            return {
                                filePath: full,
                                fileName: f,
                                buffer: fs.readFileSync(full),
                            };
                        }
                    }
                }
                await sleep(150);
            }
            throw new Error(`Timed out waiting for download (${ext ?? 'any'}) in ${downloadDir}`);
        }

        async function syncFetchEnabled() {
            const run = async () => {
                const wantEnabled = routeMocks.length > 0;
                if (wantEnabled && !fetchEnabled) {
                    await send(
                        'Fetch.enable',
                        { patterns: [{ urlPattern: '*', requestStage: 'Request' }] },
                        sessionId
                    );
                    fetchEnabled = true;
                } else if (!wantEnabled && fetchEnabled) {
                    await send('Fetch.disable', {}, sessionId).catch(() => {});
                    fetchEnabled = false;
                }
            };
            const next = fetchLifecycleChain.then(run, run);
            fetchLifecycleChain = next.catch(() => {});
            await next;
        }

        async function withRouteMock(urlMatcher, handler, fn) {
            const entry = { urlMatcher, handler, error: null };
            routeMocks.push(entry);
            try {
                await syncFetchEnabled();
            } catch (err) {
                const idx = routeMocks.lastIndexOf(entry);
                if (idx !== -1) routeMocks.splice(idx, 1);
                await syncFetchEnabled().catch(() => {});
                throw err;
            }

            let fnError = null;
            let fnResult;
            try {
                fnResult = await fn();
            } catch (err) {
                fnError = err;
            } finally {
                const idx = routeMocks.lastIndexOf(entry);
                if (idx !== -1) routeMocks.splice(idx, 1);
                await syncFetchEnabled().catch(() => {});
            }
            if (entry.error) throw entry.error;
            if (fnError) throw fnError;
            return fnResult;
        }

        async function closePage() {
            routeMocks.length = 0;
            unsubscribe();
            await send('Target.closeTarget', { targetId }).catch(() => {});
        }

        return {
            sessionId,
            targetId,
            setViewport,
            setExtraHeaders,
            goto,
            evalJs,
            fillControl,
            clickButtonMatching,
            clickSamplePreset,
            clickSelector,
            pressKey,
            getDiagnostics,
            resetDiagnostics,
            checkLayout,
            checkInteractiveSanity,
            enableDownloads,
            waitForDownload,
            withRouteMock,
            close: closePage,
        };
    }

    return {
        wsUrl,
        userDataDir,
        newPage,
        close: async () => {
            process.removeListener('SIGINT', onSignal);
            process.removeListener('SIGTERM', onSignal);
            await close();
        },
    };
}
