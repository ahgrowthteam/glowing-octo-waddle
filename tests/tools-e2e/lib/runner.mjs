import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startNextServer } from '../../e2e/lib/server.mjs';

export function getRepoRoot() {
    return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
}

export function parseTierList(raw) {
    const str = String(raw).trim();
    if (!str) {
        throw new Error('At least one tier (1..5) must be selected.');
    }
    const out = new Set();
    for (const part of str.split(',')) {
        const trimmed = part.trim();
        if (!trimmed) {
            throw new Error(`Invalid tier "${part}". Expected comma-separated numbers or ranges in 1..5.`);
        }
        const rangeMatch = /^(\d+)-(\d+)$/.exec(trimmed);
        if (rangeMatch) {
            const start = Number.parseInt(rangeMatch[1], 10);
            const end = Number.parseInt(rangeMatch[2], 10);
            if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > 5 || start > end) {
                throw new Error(`Invalid tier range "${part}". Expected numbers in 1..5.`);
            }
            for (let n = start; n <= end; n += 1) {
                out.add(n);
            }
            continue;
        }
        if (!/^\d+$/.test(trimmed)) {
            throw new Error(`Invalid tier "${part}". Expected comma-separated numbers or ranges in 1..5.`);
        }
        const n = Number.parseInt(trimmed, 10);
        if (!Number.isInteger(n) || n < 1 || n > 5) {
            throw new Error(`Invalid tier "${part}". Expected comma-separated numbers or ranges in 1..5.`);
        }
        out.add(n);
    }
    if (out.size === 0) {
        throw new Error('At least one tier (1..5) must be selected.');
    }
    return out;
}

function normalizeBaseUrl(rawVal) {
    const val = String(rawVal ?? '').trim().replace(/\/+$/, '');
    if (!val) throw new Error('--base-url requires a non-empty URL');
    if (!/^https?:\/\//i.test(val)) {
        throw new Error(`--base-url must start with http:// or https:// (got "${val}")`);
    }
    try {
        new URL(val);
    } catch {
        throw new Error(`--base-url is not a valid URL (got "${val}")`);
    }
    return val;
}

export function parseCliArgs(argv = process.argv.slice(2)) {
    let skipBuild = false;
    let baseUrl = null;
    let tiers = new Set([1, 2, 3, 4, 5]);
    let liveAi = false;
    let noCdp = false;

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        if (arg === '--skip-build') {
            skipBuild = true;
        } else if (arg === '--live-ai') {
            liveAi = true;
        } else if (arg === '--no-cdp') {
            noCdp = true;
        } else if (arg.startsWith('--base-url=')) {
            baseUrl = normalizeBaseUrl(arg.slice('--base-url='.length));
        } else if (arg === '--base-url') {
            if (i + 1 >= argv.length) {
                throw new Error('--base-url requires a URL argument');
            }
            baseUrl = normalizeBaseUrl(argv[i + 1]);
            i += 1;
        } else if (arg.startsWith('--tier=')) {
            tiers = parseTierList(arg.slice('--tier='.length));
        } else if (arg === '--tier') {
            if (i + 1 >= argv.length) {
                throw new Error('--tier requires a comma-separated list of tier numbers (1..5)');
            }
            tiers = parseTierList(argv[i + 1]);
            i += 1;
        } else if (arg === '--help' || arg === '-h') {
            return { help: true, skipBuild, baseUrl, tiers, liveAi, noCdp };
        } else {
            throw new Error(`Unknown CLI argument: ${arg}`);
        }
    }

    return { help: false, skipBuild, baseUrl, tiers, liveAi, noCdp };
}

export function shouldRunCdp() {
    return process.env.TOOLS_E2E_NO_CDP !== '1';
}

export function isLiveAiEnabled() {
    return process.env.TOOLS_E2E_LIVE_AI === '1';
}

export async function acquireBaseUrl() {
    const envUrl = process.env.E2E_BASE_URL;
    if (envUrl) {
        return {
            baseUrl: envUrl.replace(/\/+$/, ''),
            managed: false,
            stop: async () => {},
        };
    }

    const repoRoot = getRepoRoot();
    const server = await startNextServer({ repoRoot });
    let cleaned = false;

    const cleanup = async () => {
        if (cleaned) return;
        cleaned = true;
        await server.stop();
    };

    const onSignal = () => {
        cleanup().finally(() => process.exit(1));
    };

    process.once('SIGINT', onSignal);
    process.once('SIGTERM', onSignal);

    return {
        baseUrl: server.baseUrl,
        managed: true,
        stop: async () => {
            process.removeListener('SIGINT', onSignal);
            process.removeListener('SIGTERM', onSignal);
            await cleanup();
        },
    };
}

export async function fetchManual(url, { timeoutMs = 15_000, headers = {} } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            redirect: 'manual',
            headers,
            signal: controller.signal,
        });
        const text = await res.text();
        return {
            status: res.status,
            headers: res.headers,
            text,
            url,
        };
    } finally {
        clearTimeout(timer);
    }
}

export async function fetchFollow(url, maxHops = 5) {
    const chain = [];
    let currentUrl = url;
    for (let hop = 0; hop <= maxHops; hop += 1) {
        const res = await fetch(currentUrl, { redirect: 'manual' });
        chain.push({ url: currentUrl, status: res.status });
        if (res.status >= 300 && res.status < 400) {
            const loc = res.headers.get('location');
            await res.arrayBuffer();
            if (!loc) {
                throw new Error(`Redirect ${res.status} without Location header at ${currentUrl}`);
            }
            const nextUrl = new URL(loc, currentUrl).toString();
            if (chain.some((c) => c.url === nextUrl)) {
                throw new Error(`Redirect loop detected: ${chain.map((c) => c.url).join(' -> ')} -> ${nextUrl}`);
            }
            currentUrl = nextUrl;
            continue;
        }
        const text = await res.text();
        return {
            status: res.status,
            headers: res.headers,
            text,
            finalUrl: currentUrl,
            chain,
        };
    }
    throw new Error(`Too many redirects (${maxHops}) starting at ${url}`);
}

export async function postJson(url, body, { headers = {}, timeoutMs = 30_000 } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const payload = typeof body === 'string' ? body : JSON.stringify(body);
        const res = await fetch(url, {
            method: 'POST',
            redirect: 'manual',
            headers: {
                'content-type': 'application/json',
                ...headers,
            },
            body: payload,
            signal: controller.signal,
        });
        const text = await res.text();
        let json = null;
        try {
            json = JSON.parse(text);
        } catch {
            json = null;
        }
        return {
            status: res.status,
            headers: res.headers,
            text,
            json,
            url,
        };
    } finally {
        clearTimeout(timer);
    }
}
