import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const BASELINE_PAGE_TSX_HASH = '63a28b827cc85bf7562b29e01058dbf89af93b47';
export const BASELINE_NAVBAR_TSX_HASH = '9255153fea5f469523872b0de6f5ebd0a4ac74c6';

const BINARY_EXT_RE =
    /\.(?:png|jpe?g|webp|gif|ico|svg|woff2?|ttf|eot|otf|mp4|webm|mov|mp3|wav|pdf|zip|apkg|gz|br|map)$/i;

const OPENROUTER_KEY_LITERAL_RE = /sk-or-v1-[A-Za-z0-9_-]{8,}/g;
const HARDCODED_OPENROUTER_ASSIGN_RE =
    /\bOPENROUTER_API_KEY\s*[:=]\s*["'`](?!your[-_]|placeholder|dummy|example|test[-_]|sk-or-v1-xxx)([^"'`\s]{16,})["'`]/gi;

export function readEnvLocalOpenRouterKey(repoRoot) {
    const envPath = path.join(repoRoot, '.env.local');
    if (!fs.existsSync(envPath)) return null;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const m = trimmed.match(/^OPENROUTER_API_KEY\s*=\s*(.+)$/);
        if (m) {
            const val = m[1].trim().replace(/^["']|["']$/g, '');
            if (val.length >= 16) return val;
        }
    }
    return null;
}

export function scanTextForSecrets(text, { exactKey = null, fileLabel = '<text>' } = {}) {
    if (!text) return [];
    const findings = [];

    OPENROUTER_KEY_LITERAL_RE.lastIndex = 0;
    let m;
    while ((m = OPENROUTER_KEY_LITERAL_RE.exec(text)) !== null) {
        findings.push({
            file: fileLabel,
            rule: 'openrouter-key-prefix',
            snippet: `${m[0].slice(0, 14)}...`,
        });
    }

    if (exactKey && exactKey.length >= 16 && text.includes(exactKey)) {
        findings.push({
            file: fileLabel,
            rule: 'exact-env-openrouter-key',
            snippet: `${exactKey.slice(0, 14)}...`,
        });
    }

    HARDCODED_OPENROUTER_ASSIGN_RE.lastIndex = 0;
    while ((m = HARDCODED_OPENROUTER_ASSIGN_RE.exec(text)) !== null) {
        findings.push({
            file: fileLabel,
            rule: 'hardcoded-openrouter-assignment',
            snippet: `OPENROUTER_API_KEY=${m[1].slice(0, 10)}...`,
        });
    }

    return findings;
}

export function scanTrackedFilesForSecrets(repoRoot) {
    const exactKey = readEnvLocalOpenRouterKey(repoRoot);
    const out = execFileSync('git', ['ls-files', '-z'], {
        cwd: repoRoot,
        encoding: 'utf8',
    });
    const files = out.split('\0').filter(Boolean);
    const findings = [];

    for (const rel of files) {
        if (rel === '.env.local' || rel.startsWith('.env')) continue;
        if (BINARY_EXT_RE.test(rel)) continue;
        const full = path.join(repoRoot, rel);
        if (!fs.existsSync(full)) continue;
        const st = fs.statSync(full);
        if (!st.isFile() || st.size > 2 * 1024 * 1024) continue;
        const content = fs.readFileSync(full, 'utf8');
        findings.push(...scanTextForSecrets(content, { exactKey, fileLabel: rel }));
    }

    return findings;
}

export function scanBuiltStaticChunksForSecrets(repoRoot) {
    const staticDir = path.join(repoRoot, '.next', 'static');
    if (!fs.existsSync(staticDir)) return [];
    const exactKey = readEnvLocalOpenRouterKey(repoRoot);
    const findings = [];

    const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                walk(full);
            } else if (entry.isFile() && /\.(?:js|mjs|css|json)$/i.test(entry.name)) {
                const content = fs.readFileSync(full, 'utf8');
                const rel = path.relative(repoRoot, full);
                findings.push(...scanTextForSecrets(content, { exactKey, fileLabel: rel }));
            }
        }
    };
    walk(staticDir);
    return findings;
}

export function extractNextStaticScriptPaths(html) {
    const paths = new Set();
    const re = /<script\b[^>]*\bsrc=["'](\/_next\/static\/[^"']+\.js(?:\?[^"']*)?)["']/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
        paths.add(m[1].split('?')[0]);
    }
    return [...paths].sort();
}

export async function scanServedAssetsForSecrets(baseUrl, htmlList, repoRoot = null) {
    const exactKey = repoRoot ? readEnvLocalOpenRouterKey(repoRoot) : null;
    const findings = [];
    const chunkPaths = new Set();

    for (let i = 0; i < htmlList.length; i += 1) {
        const html = htmlList[i];
        findings.push(
            ...scanTextForSecrets(html, { exactKey, fileLabel: `ssr-html[${i}]` })
        );
        for (const p of extractNextStaticScriptPaths(html)) {
            chunkPaths.add(p);
        }
    }

    for (const chunkPath of [...chunkPaths].sort()) {
        const res = await fetch(`${baseUrl}${chunkPath}`, { redirect: 'manual' });
        if (res.status !== 200) {
            findings.push({
                file: chunkPath,
                rule: 'chunk-fetch-non-200',
                snippet: `HTTP ${res.status}`,
            });
            continue;
        }
        const js = await res.text();
        findings.push(...scanTextForSecrets(js, { exactKey, fileLabel: chunkPath }));
    }

    return {
        checkedChunks: chunkPaths.size,
        findings,
    };
}

export function verifyEnvGitignore(repoRoot) {
    const errors = [];
    const envPath = path.join(repoRoot, '.env.local');
    if (!fs.existsSync(envPath)) {
        errors.push('.env.local does not exist');
    } else {
        const key = readEnvLocalOpenRouterKey(repoRoot);
        if (!key) {
            errors.push('.env.local is missing a valid OPENROUTER_API_KEY');
        }
    }

    try {
        execFileSync('git', ['check-ignore', '-q', '.env.local'], { cwd: repoRoot });
    } catch {
        errors.push('.env.local is NOT ignored by git (.gitignore)');
    }

    const trackedEnv = execFileSync('git', ['ls-files', '.env.local'], {
        cwd: repoRoot,
        encoding: 'utf8',
    }).trim();
    if (trackedEnv) {
        errors.push(`.env.local is tracked by git: ${trackedEnv}`);
    }

    return { ok: errors.length === 0, errors };
}

export function gitHashObject(repoRoot, relPath) {
    return execFileSync('git', ['hash-object', relPath], {
        cwd: repoRoot,
        encoding: 'utf8',
    }).trim();
}

export function verifyUntouchedBaselines(repoRoot) {
    const errors = [];

    const pageHash = gitHashObject(repoRoot, 'src/app/page.tsx');
    if (pageHash !== BASELINE_PAGE_TSX_HASH) {
        errors.push(
            `src/app/page.tsx modified! Expected blob ${BASELINE_PAGE_TSX_HASH}, got ${pageHash}`
        );
    }

    const navbarHash = gitHashObject(repoRoot, 'src/components/Navbar.tsx');
    if (navbarHash !== BASELINE_NAVBAR_TSX_HASH) {
        errors.push(
            `src/components/Navbar.tsx modified! Expected blob ${BASELINE_NAVBAR_TSX_HASH}, got ${navbarHash}`
        );
    }

    const navbarContent = fs.readFileSync(path.join(repoRoot, 'src/components/Navbar.tsx'), 'utf8');
    if (/['"`]\/tools(?:['"`/?#]|$)/.test(navbarContent)) {
        errors.push('src/components/Navbar.tsx must NOT contain a /tools link');
    }

    const footerContent = fs.readFileSync(path.join(repoRoot, 'src/components/Footer.tsx'), 'utf8');
    if (!/['"`]\/tools['"`]/.test(footerContent)) {
        errors.push('src/components/Footer.tsx must contain a link to /tools');
    }

    return {
        ok: errors.length === 0,
        errors,
        pageHash,
        navbarHash,
    };
}
