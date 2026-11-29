import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { getRepoRoot, parseCliArgs } from './lib/runner.mjs';
import { startNextServer } from '../e2e/lib/server.mjs';

const UNIT_TEST_FILE = 'tests/tools-e2e/lib.unit.test.mjs';

const TIER_FILES = {
    1: 'tests/tools-e2e/tier1-feature-coverage.test.mjs',
    2: 'tests/tools-e2e/tier2-boundary-corner-cases.test.mjs',
    3: 'tests/tools-e2e/tier3-cross-feature-browser.test.mjs',
    4: 'tests/tools-e2e/tier4-application-scenarios.test.mjs',
    5: 'tests/tools-e2e/tier5-adversarial.test.mjs',
};

function printHelp() {
    console.log(`ExamGhost /tools 5-Tier E2E Runner

Usage:
  node tests/tools-e2e/run-tools-e2e.mjs [options]

Options:
  --skip-build       Skip npm run lint, tsc --noEmit, and npm run build (requires .next/BUILD_ID)
  --tier=1,2,3,4,5   Comma-separated tier numbers or ranges (default: 1,2,3,4,5; also accepts --tier 1-5)
  --base-url=<url>   Attach to an already running server instead of spawning next start
  --live-ai          Enable live OpenRouter API smoke tests (sets TOOLS_E2E_LIVE_AI=1)
  --no-cdp           Skip headless Chrome CDP browser tests (sets TOOLS_E2E_NO_CDP=1)
  --help, -h         Show this help
`);
}

function runCommand(label, cmd, args, cwd) {
    const start = Date.now();
    console.log(`\n[Preflight] Running ${label}: ${cmd} ${args.join(' ')}`);
    const result = spawnSync(cmd, args, {
        cwd,
        stdio: 'inherit',
        env: process.env,
    });
    const durationMs = Date.now() - start;
    const ok = result.status === 0;
    console.log(
        `[Preflight] ${label}: ${ok ? 'PASS' : 'FAIL'} (exit ${result.status ?? 'signal'}, ${durationMs}ms)`
    );
    return { label, ok, exitCode: result.status ?? 1, durationMs };
}

function runTierTest(tier, relFile, cwd, baseUrl, extraEnv) {
    const start = Date.now();
    console.log(`\n=== Tier ${tier}: ${relFile} ===`);
    const result = spawnSync(process.execPath, ['--test', relFile], {
        cwd,
        stdio: 'inherit',
        env: {
            ...process.env,
            ...extraEnv,
            E2E_BASE_URL: baseUrl,
        },
    });
    const durationMs = Date.now() - start;
    const ok = result.status === 0;
    return { tier, relFile, ok, exitCode: result.status ?? 1, durationMs };
}

async function main() {
    let args;
    try {
        args = parseCliArgs();
    } catch (err) {
        console.error(`Error: ${err.message}`);
        process.exit(2);
    }

    if (args.help) {
        printHelp();
        process.exit(0);
    }

    const repoRoot = getRepoRoot();
    const preflightResults = [];
    const tierResults = [];
    let tierEnv = {
        E2E_PREFLIGHT_RAN: '0',
        E2E_RUN_BUILD_GATES: '0',
        TOOLS_E2E_LIVE_AI: args.liveAi ? '1' : process.env.TOOLS_E2E_LIVE_AI ?? '0',
        TOOLS_E2E_NO_CDP: args.noCdp ? '1' : process.env.TOOLS_E2E_NO_CDP ?? '0',
    };

    const unitRes = runCommand(
        `Unit Self-Tests (${UNIT_TEST_FILE})`,
        process.execPath,
        ['--test', UNIT_TEST_FILE],
        repoRoot
    );
    preflightResults.push(unitRes);

    if (!args.skipBuild && !args.baseUrl) {
        const lintRes = runCommand('ESLint (npm run lint)', 'npm', ['run', 'lint'], repoRoot);
        const tscRes = runCommand(
            'TypeScript (tsc --noEmit)',
            'npx',
            ['tsc', '--noEmit', '--incremental', 'false'],
            repoRoot
        );
        const buildRes = runCommand('Next.js Build (npm run build)', 'npm', ['run', 'build'], repoRoot);
        preflightResults.push(lintRes, tscRes, buildRes);
        tierEnv = {
            ...tierEnv,
            E2E_PREFLIGHT_RAN: '1',
            E2E_PREFLIGHT_LINT_OK: lintRes.ok ? '1' : '0',
            E2E_PREFLIGHT_TSC_OK: tscRes.ok ? '1' : '0',
            E2E_PREFLIGHT_BUILD_OK: buildRes.ok ? '1' : '0',
            E2E_RUN_BUILD_GATES: '1',
        };
    } else {
        console.log('[Preflight] Skipped lint/tsc/build (--skip-build or --base-url provided).');
    }

    const buildIdPath = path.join(repoRoot, '.next', 'BUILD_ID');
    let server = null;
    let activeBaseUrl = args.baseUrl;

    const cleanup = async () => {
        if (server) {
            await server.stop();
            server = null;
        }
    };

    const onSignal = () => {
        cleanup().finally(() => process.exit(1));
    };
    process.once('SIGINT', onSignal);
    process.once('SIGTERM', onSignal);

    try {
        if (!activeBaseUrl) {
            if (!fs.existsSync(buildIdPath)) {
                throw new Error(
                    `Cannot start Next.js server: ${buildIdPath} is missing (build failed or not run).`
                );
            }
            server = await startNextServer({ repoRoot });
            activeBaseUrl = server.baseUrl;
            console.log(`\n[Server] Started next start at ${activeBaseUrl} (pid ${server.pid})`);
        } else {
            console.log(`\n[Server] Using external base URL ${activeBaseUrl}`);
        }

        const orderedTiers = [...args.tiers].sort((a, b) => a - b);
        for (let i = 0; i < orderedTiers.length; i += 1) {
            const tier = orderedTiers[i];
            const relFile = TIER_FILES[tier];
            const res = runTierTest(tier, relFile, repoRoot, activeBaseUrl, tierEnv);
            tierResults.push(res);

            // Restart managed server after Tier 2 if Tier 3 or Tier 4 will also run
            // so Tier 2's 429 burst rate-limit state never starves Tier 3/4.
            const hasSubsequentTiers = orderedTiers.slice(i + 1).some((t) => t > 2);
            if (tier === 2 && hasSubsequentTiers && !args.baseUrl && server) {
                console.log('\n[Server] Restarting next start after Tier 2 to reset in-memory 429 rate-limit state...');
                await server.stop();
                server = await startNextServer({ repoRoot });
                activeBaseUrl = server.baseUrl;
                console.log(`[Server] Restarted next start at ${activeBaseUrl} (pid ${server.pid})`);
            }
        }
    } finally {
        process.removeListener('SIGINT', onSignal);
        process.removeListener('SIGTERM', onSignal);
        await cleanup();
        console.log('[Server] Shutdown complete.');
    }

    console.log('\n==================== TOOLS E2E SUMMARY ====================');
    for (const p of preflightResults) {
        console.log(`  [${p.ok ? 'PASS' : 'FAIL'}] ${p.label} (exit ${p.exitCode}, ${p.durationMs}ms)`);
    }
    for (const t of tierResults) {
        console.log(
            `  [${t.ok ? 'PASS' : 'FAIL'}] Tier ${t.tier} (${t.relFile}, exit ${t.exitCode}, ${t.durationMs}ms)`
        );
    }
    console.log('===========================================================');

    const allPreflightOk = preflightResults.every((r) => r.ok);
    const allTiersOk = tierResults.length > 0 && tierResults.every((r) => r.ok);
    process.exit(allPreflightOk && allTiersOk ? 0 : 1);
}

main().catch((err) => {
    console.error(`\n[Fatal] ${err.stack ?? err.message}`);
    process.exit(1);
});
