'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Minus, Plus, Sparkles } from 'lucide-react';
import { computeRref, parseMatrixText } from '@/lib/tools/stem';
import { StemCopyButton } from './StemCopyButton';
import { emitToolSuccess } from '@/lib/tools/upsell';

const INITIAL_GRID: string[][] = [
    ['2', '1', '-1', '8'],
    ['-3', '-1', '2', '-11'],
    ['-2', '1', '2', '-3'],
];

function resizeGrid(grid: string[][], targetRows: number, targetCols: number): string[][] {
    const out: string[][] = [];
    for (let r = 0; r < targetRows; r++) {
        const row: string[] = [];
        for (let c = 0; c < targetCols; c++) {
            row.push(grid[r]?.[c] ?? '0');
        }
        out.push(row);
    }
    return out;
}

export function RrefMatrixWidget() {
    const [grid, setGrid] = useState<string[][]>(INITIAL_GRID);
    const [isAugmented, setIsAugmented] = useState(true);
    const [pasteOpen, setPasteOpen] = useState(false);
    const [pasteText, setPasteText] = useState('');
    const [pasteError, setPasteError] = useState<string | null>(null);
    const [latexEnv, setLatexEnv] = useState<'bmatrix' | 'pmatrix'>('bmatrix');
    const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({ 1: true });

    const rows = grid.length;
    const cols = grid[0]?.length ?? 1;

    const rrefResult = useMemo(() => {
        return computeRref(grid, { isAugmented });
    }, [grid, isAugmented]);

    function updateDimensions(newRows: number, newCols: number) {
        const clampedR = Math.max(1, Math.min(8, newRows));
        const clampedC = Math.max(1, Math.min(9, newCols));
        setGrid((prev) => resizeGrid(prev, clampedR, clampedC));
    }

    function updateCell(r: number, c: number, value: string) {
        setGrid((prev) =>
            prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? value : cell)) : row))
        );
    }

    function handleFillBlanks() {
        setGrid((prev) =>
            prev.map((row) => row.map((cell) => (cell.trim() === '' ? '0' : cell)))
        );
    }

    function handleClearZeros() {
        setGrid((prev) => prev.map((row) => row.map(() => '0')));
    }

    function handleIdentity() {
        setGrid((prev) =>
            prev.map((row, r) => row.map((_, c) => (r === c ? '1' : '0')))
        );
    }

    function handleApplyPaste() {
        const parsed = parseMatrixText(pasteText);
        if (!parsed.ok) {
            setPasteError(parsed.error);
            return;
        }
        setPasteError(null);
        setGrid(parsed.matrix);
        setPasteOpen(false);
        emitToolSuccess({ slug: 'rref-matrix-calculator', action: 'calculate', label: 'Load Matrix' });
    }

    function applyPreset(preset: 'unique' | 'infinite' | 'inconsistent' | 'fractions') {
        setPasteError(null);
        setPasteOpen(false);
        setIsAugmented(true);
        if (preset === 'unique') {
            setGrid([
                ['2', '1', '-1', '8'],
                ['-3', '-1', '2', '-11'],
                ['-2', '1', '2', '-3'],
            ]);
        } else if (preset === 'infinite') {
            setGrid([
                ['1', '2', '-1', '3'],
                ['2', '4', '1', '9'],
                ['3', '6', '0', '12'],
            ]);
        } else if (preset === 'inconsistent') {
            setGrid([
                ['1', '1', '2'],
                ['2', '2', '5'],
            ]);
        } else {
            setGrid([
                ['1/2', '-1/3', '1', '0', '1'],
                ['0', '3/4', '-1/2', '2', '-3/2'],
                ['1', '0', '1/3', '-1', '2'],
                ['1/4', '1/2', '0', '1', '1/2'],
            ]);
        }
        emitToolSuccess({ slug: 'rref-matrix-calculator', action: 'calculate', label: preset });
    }

    function toggleStep(stepNum: number) {
        setExpandedSteps((prev) => ({ ...prev, [stepNum]: !prev[stepNum] }));
    }

    function setAllSteps(open: boolean) {
        if (!rrefResult.ok) return;
        const next: Record<number, boolean> = {};
        for (const s of rrefResult.steps) {
            next[s.stepNumber] = open;
        }
        setExpandedSteps(next);
    }

    return (
        <div className="space-y-5">
            {/* Presets */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted mr-1">
                    <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                    Presets:
                </span>
                <button
                    type="button"
                    onClick={() => applyPreset('unique')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    3×4 Unique System
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('infinite')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Infinite (Free Var)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('inconsistent')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Inconsistent System
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('fractions')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    4×5 Exact Fractions
                </button>
            </div>

            {/* Matrix Controls Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-surface-subtle/60 p-3.5">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ink-secondary">Rows:</span>
                        <div className="inline-flex items-center rounded-full border border-ink/[0.12] bg-paper">
                            <button
                                type="button"
                                aria-label="Decrease rows"
                                onClick={() => updateDimensions(rows - 1, cols)}
                                disabled={rows <= 1}
                                className="p-1.5 text-ink-secondary hover:text-ink disabled:opacity-35"
                            >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="px-2 font-mono text-xs font-bold text-ink tabular-nums">
                                {rows}
                            </span>
                            <button
                                type="button"
                                aria-label="Increase rows"
                                onClick={() => updateDimensions(rows + 1, cols)}
                                disabled={rows >= 8}
                                className="p-1.5 text-ink-secondary hover:text-ink disabled:opacity-35"
                            >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ink-secondary">Cols:</span>
                        <div className="inline-flex items-center rounded-full border border-ink/[0.12] bg-paper">
                            <button
                                type="button"
                                aria-label="Decrease columns"
                                onClick={() => updateDimensions(rows, cols - 1)}
                                disabled={cols <= 1}
                                className="p-1.5 text-ink-secondary hover:text-ink disabled:opacity-35"
                            >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="px-2 font-mono text-xs font-bold text-ink tabular-nums">
                                {cols}
                            </span>
                            <button
                                type="button"
                                aria-label="Increase columns"
                                onClick={() => updateDimensions(rows, cols + 1)}
                                disabled={cols >= 9}
                                className="p-1.5 text-ink-secondary hover:text-ink disabled:opacity-35"
                            >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={isAugmented}
                            onChange={(e) => setIsAugmented(e.target.checked)}
                            disabled={cols < 2}
                        />
                        Augmented [A | b]
                    </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setPasteOpen((v) => !v)}
                        className="rounded-full border border-ink/[0.12] bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                    >
                        {pasteOpen ? 'Close Paste' : 'Paste CSV / LaTeX'}
                    </button>
                    <button
                        type="button"
                        onClick={handleFillBlanks}
                        className="rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors"
                    >
                        Fill blanks (0)
                    </button>
                    <button
                        type="button"
                        onClick={handleIdentity}
                        className="rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors"
                    >
                        Identity
                    </button>
                    <button
                        type="button"
                        onClick={handleClearZeros}
                        className="rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors"
                    >
                        Zero
                    </button>
                </div>
            </div>

            {/* Paste Drawer */}
            {pasteOpen && (
                <div className="rounded-xl border border-cobalt/25 bg-cobalt-soft/35 p-4 space-y-3">
                    <label htmlFor="rref-paste-textarea" className="block text-xs font-semibold text-ink">
                        Paste matrix rows (CSV, space-separated, Python `[[1,2],[3,4]]`, or LaTeX `\begin{'{'}bmatrix{'}'}`)
                    </label>
                    <textarea
                        id="rref-paste-textarea"
                        rows={4}
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                        placeholder={'2, 1, -1, 8\n-3, -1, 2, -11\n-2, 1, 2, -3'}
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 font-mono text-xs sm:text-sm text-ink focus:outline-none focus-visible:border-cobalt"
                    />
                    {pasteError && (
                        <p className="text-xs text-red-700" role="alert">
                            {pasteError}
                        </p>
                    )}
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleApplyPaste}
                            className="btn-dark px-4 py-2 text-xs"
                        >
                            Load Matrix
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setPasteOpen(false);
                                setPasteError(null);
                            }}
                            className="btn-soft px-4 py-2 text-xs"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Matrix Input Grid */}
            <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-secondary">
                        Input entries (integers, fractions like -3/7, decimals like 0.25, or e-notation)
                    </span>
                    <span className="text-[11px] text-ink-muted">
                        {rows} × {cols} matrix
                    </span>
                </div>
                <div className="overflow-x-auto max-w-full rounded-xl border border-ink/[0.09] bg-surface-subtle/40 p-3 sm:p-4">
                    <div
                        className="inline-grid gap-2 items-center"
                        style={{
                            gridTemplateColumns: `repeat(${cols}, minmax(60px, 84px))`,
                        }}
                    >
                        {grid.map((row, r) =>
                            row.map((val, c) => {
                                const isAugCol = isAugmented && cols >= 2 && c === cols - 1;
                                return (
                                    <div
                                        key={`cell-${r}-${c}`}
                                        className={
                                            isAugCol
                                                ? 'pl-2.5 border-l-2 border-cobalt/40'
                                                : undefined
                                        }
                                    >
                                        <input
                                            type="text"
                                            aria-label={`Row ${r + 1} Column ${c + 1}`}
                                            value={val}
                                            onChange={(e) => updateCell(r, c, e.target.value)}
                                            className="w-full rounded-lg border border-ink/[0.12] bg-paper px-2.5 py-2 text-center font-mono text-sm text-ink tabular-nums focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                                        />
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {/* Output Section */}
            {!rrefResult.ok ? (
                <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-700">
                    {rrefResult.error}
                </div>
            ) : (
                <div className="space-y-5">
                    {/* Metrics & Status Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3.5">
                            <div className="text-[11px] font-medium text-ink-muted">Rank</div>
                            <div className="font-mono text-xl font-bold text-ink tabular-nums mt-0.5">
                                {rrefResult.rank}
                            </div>
                        </div>
                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3.5">
                            <div className="text-[11px] font-medium text-ink-muted">Nullity</div>
                            <div className="font-mono text-xl font-bold text-ink tabular-nums mt-0.5">
                                {rrefResult.nullity}
                            </div>
                        </div>
                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3.5">
                            <div className="text-[11px] font-medium text-ink-muted">Pivot Columns</div>
                            <div className="font-mono text-base sm:text-lg font-bold text-cobalt tabular-nums mt-1">
                                {rrefResult.pivotCols.length > 0
                                    ? rrefResult.pivotCols.map((c) => `C${c + 1}`).join(', ')
                                    : 'None'}
                            </div>
                        </div>
                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3.5">
                            <div className="text-[11px] font-medium text-ink-muted">System Status</div>
                            <div
                                className={`text-sm font-bold mt-1 ${
                                    rrefResult.systemStatus === 'unique'
                                        ? 'text-emeraldBrand'
                                        : rrefResult.systemStatus === 'infinite'
                                          ? 'text-cobalt'
                                          : rrefResult.systemStatus === 'inconsistent'
                                            ? 'text-red-700'
                                            : 'text-ink'
                                }`}
                            >
                                {rrefResult.systemStatus === 'unique'
                                    ? 'Unique Solution'
                                    : rrefResult.systemStatus === 'infinite'
                                      ? 'Infinite (Parametric)'
                                      : rrefResult.systemStatus === 'inconsistent'
                                        ? 'Inconsistent (No Sol)'
                                        : `${rows}×${cols} Matrix`}
                            </div>
                        </div>
                    </div>

                    {/* RREF Matrix + Parametric Solution */}
                    <div className="grid md:grid-cols-12 gap-4">
                        <div className="md:col-span-7 rounded-xl border border-ink/[0.09] bg-paper p-4 space-y-3 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-ink">
                                    Reduced Row Echelon Form (Exact Fractions)
                                </span>
                                <div className="flex items-center gap-2">
                                    <select
                                        aria-label="LaTeX bracket style"
                                        value={latexEnv}
                                        onChange={(e) =>
                                            setLatexEnv(e.target.value as 'bmatrix' | 'pmatrix')
                                        }
                                        className="appearance-none select-chevron rounded-full border border-ink/[0.12] bg-surface-subtle/60 pl-3 pr-7 py-1 text-[11px] font-medium text-ink"
                                    >
                                        <option value="bmatrix">bmatrix [...]</option>
                                        <option value="pmatrix">pmatrix (...)</option>
                                    </select>
                                    <StemCopyButton
                                        slug="rref-matrix-calculator"
                                        text={
                                            latexEnv === 'bmatrix'
                                                ? rrefResult.latex.rref
                                                : rrefResult.latex.rrefPmatrix
                                        }
                                        label="Copy LaTeX"
                                    />
                                </div>
                            </div>

                            <div className="overflow-x-auto max-w-full py-1">
                                <table className="border-collapse mx-auto font-mono text-sm tabular-nums">
                                    <tbody>
                                        {rrefResult.formattedRref.map((row, ri) => (
                                            <tr key={ri}>
                                                {row.map((cell, ci) => {
                                                    const isAug =
                                                        isAugmented && cols >= 2 && ci === cols - 1;
                                                    const isPivot =
                                                        rrefResult.pivotCols[ri] === ci &&
                                                        cell === '1';
                                                    return (
                                                        <td
                                                            key={ci}
                                                            className={`px-3 py-1.5 text-center whitespace-nowrap ${
                                                                isAug
                                                                    ? 'border-l-2 border-cobalt/45 pl-4'
                                                                    : ''
                                                            } ${
                                                                isPivot
                                                                    ? 'font-bold text-cobalt bg-cobalt-soft/50 rounded-md'
                                                                    : 'text-ink'
                                                            }`}
                                                        >
                                                            {cell}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {rrefResult.solutionSummary && (
                            <div className="md:col-span-5 rounded-xl border border-ink/[0.09] bg-surface-subtle/60 p-4 space-y-2.5 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-ink">
                                        Linear System Solution
                                    </span>
                                    <StemCopyButton
                                        slug="rref-matrix-calculator"
                                        text={rrefResult.solutionSummary.join('\n')}
                                        label="Copy"
                                    />
                                </div>
                                <ul className="space-y-1.5 font-mono text-sm text-ink">
                                    {rrefResult.solutionSummary.map((line, idx) => (
                                        <li
                                            key={idx}
                                            className="rounded-lg border border-ink/[0.07] bg-paper px-3 py-1.5"
                                        >
                                            {line}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Step-by-Step Row Operations */}
                    <div className="rounded-xl border border-ink/[0.09] bg-paper p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-ink">
                                Step-by-step Gauss–Jordan row operations ({rrefResult.steps.length - 1} operation
                                {rrefResult.steps.length - 1 === 1 ? '' : 's'})
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setAllSteps(true)}
                                    className="text-xs font-medium text-cobalt hover:underline"
                                >
                                    Expand all
                                </button>
                                <span className="text-ink-muted">·</span>
                                <button
                                    type="button"
                                    onClick={() => setAllSteps(false)}
                                    className="text-xs font-medium text-ink-muted hover:text-ink"
                                >
                                    Collapse all
                                </button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            {rrefResult.steps.map((step) => {
                                const open = Boolean(expandedSteps[step.stepNumber]);
                                return (
                                    <div
                                        key={step.stepNumber}
                                        className="rounded-xl border border-ink/[0.08] bg-surface-subtle/40 overflow-hidden"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleStep(step.stepNumber)}
                                            aria-expanded={open}
                                            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-surface-subtle/80 transition-colors"
                                        >
                                            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                                                <span className="inline-flex items-center justify-center rounded-full bg-surface-dark text-white font-mono text-[11px] font-semibold px-2 py-0.5 shrink-0">
                                                    Step {step.stepNumber}
                                                </span>
                                                <span className="font-mono text-xs sm:text-sm font-semibold text-ink truncate">
                                                    {step.operationText}
                                                </span>
                                            </div>
                                            {open ? (
                                                <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                                            ) : (
                                                <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                                            )}
                                        </button>
                                        {open && (
                                            <div className="border-t border-ink/[0.07] bg-paper px-3.5 py-3 overflow-x-auto max-w-full">
                                                <table className="border-collapse font-mono text-xs sm:text-sm tabular-nums">
                                                    <tbody>
                                                        {step.formattedMatrix.map((row, ri) => (
                                                            <tr
                                                                key={ri}
                                                                className={
                                                                    step.targetRow === ri || step.pivotRow === ri
                                                                        ? 'bg-cobalt-soft/30'
                                                                        : undefined
                                                                }
                                                            >
                                                                {row.map((cell, ci) => {
                                                                    const isAug =
                                                                        isAugmented &&
                                                                        cols >= 2 &&
                                                                        ci === cols - 1;
                                                                    return (
                                                                        <td
                                                                            key={ci}
                                                                            className={`px-3 py-1 text-center whitespace-nowrap ${
                                                                                isAug
                                                                                    ? 'border-l-2 border-cobalt/40 pl-4'
                                                                                    : ''
                                                                            }`}
                                                                        >
                                                                            {cell}
                                                                        </td>
                                                                    );
                                                                })}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
