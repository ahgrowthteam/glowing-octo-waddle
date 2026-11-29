import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import { getRepoRoot } from './runner.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const defaultRepoRoot = getRepoRoot();
const moduleCache = new Map();

export function resolveTsFile(absBase) {
    const candidates = [absBase, `${absBase}.ts`, `${absBase}.tsx`, path.join(absBase, 'index.ts')];
    for (const cand of candidates) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
            return cand;
        }
    }
    return null;
}

export function loadTsModule(relPath, repoRoot = defaultRepoRoot) {
    const absPath = resolveTsFile(path.resolve(repoRoot, relPath));
    if (!absPath) {
        throw new Error(`Cannot resolve TypeScript module: ${relPath}`);
    }
    if (moduleCache.has(absPath)) {
        return moduleCache.get(absPath).exports;
    }

    const source = fs.readFileSync(absPath, 'utf8');
    const transpiled = ts.transpileModule(source, {
        fileName: absPath,
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
            resolveJsonModule: true,
        },
    });

    const mod = { exports: {} };
    moduleCache.set(absPath, mod);

    const localRequire = (specifier) => {
        if (specifier.startsWith('@/')) {
            const targetRel = path.join('src', specifier.slice(2));
            return loadTsModule(targetRel, repoRoot);
        }
        if (specifier.startsWith('./') || specifier.startsWith('../')) {
            const resolved = path.relative(repoRoot, path.resolve(path.dirname(absPath), specifier));
            return loadTsModule(resolved, repoRoot);
        }
        return require(specifier);
    };

    const fn = vm.runInThisContext(
        `(function (exports, require, module, __filename, __dirname) {\n${transpiled.outputText}\n})`,
        { filename: absPath }
    );
    fn(mod.exports, localRequire, mod, absPath, path.dirname(absPath));
    return mod.exports;
}
