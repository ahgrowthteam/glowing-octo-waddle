'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
    kMapCellsFromBooleanExpression,
    parseKMapIndexList,
    solveKMap,
    type KMapCellValue,
    type KMapTargetForm,
    type KMapVarCount,
} from '@/lib/tools/stem';
import { StemCopyButton } from './StemCopyButton';
import { emitToolSuccess } from '@/lib/tools/upsell';

type KMapInputTab = 'grid' | 'lists' | 'expression';
type KMapBrush = 'cycle' | 1 | 'X' | 0;

interface GroupPalette {
    border: string;
    bg: string;
    pill: string;
    hex: string;
}

const GROUP_PALETTE: GroupPalette[] = [
    { border: 'border-[#3B5BDB]', bg: 'bg-[#3B5BDB]/12', pill: 'bg-[#EEF2FF] text-[#2842B8] border-[#3B5BDB]/40', hex: '#3B5BDB' },
    { border: 'border-[#0F9D68]', bg: 'bg-[#0F9D68]/12', pill: 'bg-[#E6F7F0] text-[#0A7A50] border-[#0F9D68]/40', hex: '#0F9D68' },
    { border: 'border-[#D97706]', bg: 'bg-[#D97706]/12', pill: 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/40', hex: '#D97706' },
    { border: 'border-[#9333EA]', bg: 'bg-[#9333EA]/12', pill: 'bg-[#F3E8FF] text-[#6B21A8] border-[#9333EA]/40', hex: '#9333EA' },
    { border: 'border-[#DC2626]', bg: 'bg-[#DC2626]/12', pill: 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]/40', hex: '#DC2626' },
    { border: 'border-[#0891B2]', bg: 'bg-[#0891B2]/12', pill: 'bg-[#CFFAFE] text-[#155E75] border-[#0891B2]/40', hex: '#0891B2' },
    { border: 'border-[#4F46E5]', bg: 'bg-[#4F46E5]/12', pill: 'bg-[#E0E7FF] text-[#3730A3] border-[#4F46E5]/40', hex: '#4F46E5' },
    { border: 'border-[#BE185D]', bg: 'bg-[#BE185D]/12', pill: 'bg-[#FCE7F3] text-[#9D174D] border-[#BE185D]/40', hex: '#BE185D' },
    { border: 'border-[#0D9488]', bg: 'bg-[#0D9488]/12', pill: 'bg-[#CCFBF1] text-[#115E59] border-[#0D9488]/40', hex: '#0D9488' },
    { border: 'border-[#CA8A04]', bg: 'bg-[#CA8A04]/12', pill: 'bg-[#FEF9C3] text-[#854D0E] border-[#CA8A04]/40', hex: '#CA8A04' },
    { border: 'border-[#7C3AED]', bg: 'bg-[#7C3AED]/12', pill: 'bg-[#EDE9FE] text-[#5B21B6] border-[#7C3AED]/40', hex: '#7C3AED' },
    { border: 'border-[#059669]', bg: 'bg-[#059669]/12', pill: 'bg-[#D1FAE5] text-[#065F46] border-[#059669]/40', hex: '#059669' },
];

function makeCellsFromLists(
    numVars: KMapVarCount,
    minterms: number[],
    dontCares: number[]
): KMapCellValue[] {
    const total = 1 << numVars;
    const cells: KMapCellValue[] = new Array<KMapCellValue>(total).fill(0);
    for (const m of minterms) {
        if (m >= 0 && m < total) cells[m] = 1;
    }
    for (const d of dontCares) {
        if (d >= 0 && d < total) cells[d] = 'X';
    }
    return cells;
}

const DEFAULT_CELLS = makeCellsFromLists(
    4,
    [0, 2, 3, 5, 6, 7, 8, 9],
    [10, 11, 12, 13, 14, 15]
);

export function KMapSolverWidget() {
    const [numVars, setNumVars] = useState<KMapVarCount>(4);
    const [cells, setCells] = useState<KMapCellValue[]>(DEFAULT_CELLS);
    const [customVariables, setCustomVariables] = useState<string[] | undefined>(undefined);
    const [targetForm, setTargetForm] = useState<KMapTargetForm>('SOP');
    const [inputTab, setInputTab] = useState<KMapInputTab>('grid');
    const [brush, setBrush] = useState<KMapBrush>('cycle');
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

    const [mintermText, setMintermText] = useState('0, 2, 3, 5, 6, 7, 8, 9');
    const [dontCareText, setDontCareText] = useState('10, 11, 12, 13, 14, 15');
    const [listError, setListError] = useState<string | null>(null);

    const [exprText, setExprText] = useState("A'B'D' + B'C + CD + AB'");
    const [exprError, setExprError] = useState<string | null>(null);

    // Optional hydration from Truth Table deep-link (?minterms=...&vars=...)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const rawVars = params.get('vars');
        const rawMinterms = params.get('minterms');
        const rawDontCares = params.get('dontcares');
        if (!rawVars && rawMinterms === null) return;

        const parsedVars = Number(rawVars);
        const vCount: KMapVarCount =
            parsedVars >= 2 && parsedVars <= 6 ? (parsedVars as KMapVarCount) : 4;

        const mRes = parseKMapIndexList(rawMinterms ?? '', vCount);
        const dRes = parseKMapIndexList(rawDontCares ?? '', vCount);
        if (mRes.ok && dRes.ok) {
            setNumVars(vCount);
            setCustomVariables(undefined);
            setCells(makeCellsFromLists(vCount, mRes.indices, dRes.indices));
            setMintermText(mRes.indices.join(', '));
            setDontCareText(dRes.indices.join(', '));
            setSelectedGroupId(null);
        }
    }, []);

    const solved = useMemo(() => {
        return solveKMap(cells, customVariables);
    }, [cells, customVariables]);

    const activeForm = solved.ok ? (targetForm === 'SOP' ? solved.sop : solved.pos) : null;

    function syncListsFromCells(nextCells: KMapCellValue[]) {
        const ms: number[] = [];
        const ds: number[] = [];
        nextCells.forEach((v, idx) => {
            if (v === 1) ms.push(idx);
            else if (v === 'X') ds.push(idx);
        });
        setMintermText(ms.join(', '));
        setDontCareText(ds.join(', '));
    }

    function changeVarCount(nextVars: KMapVarCount) {
        const total = 1 << nextVars;
        const nextCells: KMapCellValue[] = new Array<KMapCellValue>(total).fill(0);
        for (let i = 0; i < Math.min(total, cells.length); i++) {
            nextCells[i] = cells[i];
        }
        setNumVars(nextVars);
        setCustomVariables(undefined);
        setCells(nextCells);
        syncListsFromCells(nextCells);
        setSelectedGroupId(null);
        setListError(null);
        setExprError(null);
    }

    function handleCellClick(cellIdx: number) {
        setCells((prev) => {
            const cur = prev[cellIdx];
            const nextVal: KMapCellValue =
                brush === 'cycle'
                    ? cur === 0
                        ? 1
                        : cur === 1
                          ? 'X'
                          : 0
                    : brush;
            const next = prev.slice();
            next[cellIdx] = nextVal;
            syncListsFromCells(next);
            return next;
        });
        setSelectedGroupId(null);
        emitToolSuccess({ slug: 'k-map-solver', action: 'calculate', label: `Cell ${cellIdx}` });
    }

    function handleApplyLists() {
        const mRes = parseKMapIndexList(mintermText, numVars);
        if (!mRes.ok) {
            setListError(mRes.error);
            return;
        }
        const dRes = parseKMapIndexList(dontCareText, numVars);
        if (!dRes.ok) {
            setListError(dRes.error);
            return;
        }
        setListError(null);
        setCustomVariables(undefined);
        const nextCells = makeCellsFromLists(numVars, mRes.indices, dRes.indices);
        setCells(nextCells);
        setSelectedGroupId(null);
        emitToolSuccess({ slug: 'k-map-solver', action: 'calculate', label: 'Apply Minterms' });
    }

    function handleApplyExpression() {
        const res = kMapCellsFromBooleanExpression(exprText, numVars);
        if (!res.ok) {
            setExprError(res.error);
            return;
        }
        setExprError(null);
        const defaultVars = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, res.numVars);
        const isDefault = res.variables.every((v, idx) => v === defaultVars[idx]);
        setCustomVariables(isDefault ? undefined : res.variables);
        setCells(res.cells);
        syncListsFromCells(res.cells);
        setSelectedGroupId(null);
        emitToolSuccess({ slug: 'k-map-solver', action: 'calculate', label: 'Populate K-Map' });
    }

    function applyPreset(preset: '3var' | '4var-7seg' | '5var' | '6var') {
        setListError(null);
        setExprError(null);
        setSelectedGroupId(null);
        setCustomVariables(undefined);
        if (preset === '3var') {
            const v: KMapVarCount = 3;
            const next = makeCellsFromLists(v, [3, 5, 6, 7], []);
            setNumVars(v);
            setCells(next);
            syncListsFromCells(next);
        } else if (preset === '4var-7seg') {
            const v: KMapVarCount = 4;
            const next = makeCellsFromLists(v, [0, 2, 3, 5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15]);
            setNumVars(v);
            setCells(next);
            syncListsFromCells(next);
        } else if (preset === '5var') {
            const v: KMapVarCount = 5;
            const next = makeCellsFromLists(
                v,
                [0, 2, 4, 6, 9, 11, 13, 15, 16, 18, 20, 22, 25, 27, 29, 31],
                []
            );
            setNumVars(v);
            setCells(next);
            syncListsFromCells(next);
        } else {
            const v: KMapVarCount = 6;
            const next = makeCellsFromLists(
                v,
                [0, 1, 4, 5, 16, 17, 20, 21, 32, 33, 36, 37, 48, 49, 52, 53],
                [2, 18, 34, 50]
            );
            setNumVars(v);
            setCells(next);
            syncListsFromCells(next);
        }
        emitToolSuccess({ slug: 'k-map-solver', action: 'calculate', label: preset });
    }

    function fillAll(val: 0 | 1) {
        const next = new Array<KMapCellValue>(1 << numVars).fill(val);
        setCells(next);
        syncListsFromCells(next);
        setSelectedGroupId(null);
    }

    const activeGroup = activeForm?.groups.find((g) => g.id === selectedGroupId) ?? null;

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
                    onClick={() => applyPreset('3var')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    3-Var Majority Gate
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('4var-7seg')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    4-Var 7-Segment (Don&apos;t-Cares)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('5var')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    5-Var Dual-Layer Wrap
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('6var')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    6-Var 4-Plane Symmetric
                </button>
            </div>

            {/* Variable Count + Form Selector + Input Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-surface-subtle/60 p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-ink-secondary mr-1">Variables:</span>
                    {([2, 3, 4, 5, 6] as KMapVarCount[]).map((v) => (
                        <button
                            key={v}
                            type="button"
                            aria-pressed={numVars === v}
                            onClick={() => changeVarCount(v)}
                            className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                                numVars === v
                                    ? 'bg-surface-dark text-white border-surface-dark'
                                    : 'bg-paper border-ink/[0.12] text-ink-secondary hover:border-cobalt/40'
                            }`}
                        >
                            {v}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-ink-secondary mr-1">Output Form:</span>
                    {(['SOP', 'POS'] as KMapTargetForm[]).map((f) => (
                        <button
                            key={f}
                            type="button"
                            aria-pressed={targetForm === f}
                            onClick={() => {
                                setTargetForm(f);
                                setSelectedGroupId(null);
                            }}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                                targetForm === f
                                    ? 'bg-cobalt text-white border-cobalt'
                                    : 'bg-paper border-ink/[0.12] text-ink-secondary hover:border-cobalt/40'
                            }`}
                        >
                            {f === 'SOP' ? 'SOP (Sum of Products)' : 'POS (Product of Sums)'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Input Mode Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="K-Map input mode">
                    {[
                        { id: 'grid' as const, label: 'Click K-Map Grid' },
                        { id: 'lists' as const, label: "Minterm / Don't-Care Lists" },
                        { id: 'expression' as const, label: 'Boolean Expression' },
                    ].map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            role="tab"
                            aria-selected={inputTab === t.id}
                            onClick={() => setInputTab(t.id)}
                            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                inputTab === t.id
                                    ? 'bg-surface-dark text-white border-surface-dark'
                                    : 'bg-paper border-ink/[0.12] text-ink-secondary hover:border-cobalt/40'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => fillAll(0)}
                        className="rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-secondary"
                    >
                        Reset (0)
                    </button>
                    <button
                        type="button"
                        onClick={() => fillAll(1)}
                        className="rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-secondary"
                    >
                        Fill (1)
                    </button>
                </div>
            </div>

            {/* Input Panel per Tab */}
            {inputTab === 'grid' && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-ink-secondary">Click brush:</span>
                    {[
                        { val: 'cycle' as const, label: 'Cycle (0 → 1 → X)' },
                        { val: 1 as const, label: 'Paint 1' },
                        { val: 'X' as const, label: 'Paint X (Don’t-Care)' },
                        { val: 0 as const, label: 'Paint 0' },
                    ].map((b) => (
                        <button
                            key={String(b.val)}
                            type="button"
                            aria-pressed={brush === b.val}
                            onClick={() => setBrush(b.val)}
                            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                brush === b.val
                                    ? 'bg-cobalt-soft border-cobalt/40 text-cobalt font-semibold'
                                    : 'bg-paper border-ink/[0.12] text-ink-secondary'
                            }`}
                        >
                            {b.label}
                        </button>
                    ))}
                </div>
            )}

            {inputTab === 'lists' && (
                <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/50 p-4 space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label htmlFor="kmap-minterms" className="block text-xs font-semibold text-ink-secondary">
                                Minterms Σm (0..{(1 << numVars) - 1})
                            </label>
                            <input
                                id="kmap-minterms"
                                type="text"
                                value={mintermText}
                                onChange={(e) => setMintermText(e.target.value)}
                                placeholder="e.g. 0-3, 5, 7"
                                className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-2 font-mono text-xs sm:text-sm text-ink"
                            />
                        </div>
                        <div className="space-y-1">
                            <label htmlFor="kmap-dontcares" className="block text-xs font-semibold text-ink-secondary">
                                Don&apos;t-cares d (optional)
                            </label>
                            <input
                                id="kmap-dontcares"
                                type="text"
                                value={dontCareText}
                                onChange={(e) => setDontCareText(e.target.value)}
                                placeholder="e.g. 10-15"
                                className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-2 font-mono text-xs sm:text-sm text-ink"
                            />
                        </div>
                    </div>
                    {listError && (
                        <p className="text-xs text-red-700" role="alert">
                            {listError}
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={handleApplyLists}
                        className="btn-dark px-4 py-2 text-xs"
                    >
                        Apply Minterms &amp; Simplify
                    </button>
                </div>
            )}

            {inputTab === 'expression' && (
                <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/50 p-4 space-y-3">
                    <div className="space-y-1">
                        <label htmlFor="kmap-expr" className="block text-xs font-semibold text-ink-secondary">
                            Boolean algebraic expression (supports implicit AND like A&apos;B + AB&apos; or (A+B)(C&apos;+D))
                        </label>
                        <input
                            id="kmap-expr"
                            type="text"
                            value={exprText}
                            onChange={(e) => setExprText(e.target.value)}
                            placeholder="e.g. A'B'D' + B'C + CD"
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3 py-2 font-mono text-xs sm:text-sm text-ink"
                        />
                    </div>
                    {exprError && (
                        <p className="text-xs text-red-700" role="alert">
                            {exprError}
                        </p>
                    )}
                    <button
                        type="button"
                        onClick={handleApplyExpression}
                        className="btn-dark px-4 py-2 text-xs"
                    >
                        Populate K-Map from Expression
                    </button>
                </div>
            )}

            {/* Minimized Output Banner */}
            {solved.ok && activeForm && (
                <div className="space-y-4">
                    <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/45 p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className="text-xs font-semibold text-cobalt uppercase tracking-wider">
                                    Minimized {activeForm.form} Expression ({activeForm.termCount} term
                                    {activeForm.termCount === 1 ? '' : 's'}, {activeForm.literalCount} literal
                                    {activeForm.literalCount === 1 ? '' : 's'})
                                </div>
                                <div className="font-mono text-lg sm:text-2xl font-bold text-ink mt-1 break-words">
                                    F({solved.variables.join(', ')}) = {activeForm.expressionUnicode}
                                </div>
                                <div className="font-mono text-xs text-ink-muted mt-1">
                                    ASCII: {activeForm.expressionAscii} · LaTeX: {activeForm.expressionLatex}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <StemCopyButton
                                    slug="k-map-solver"
                                    text={activeForm.expressionAscii}
                                    label="Copy ASCII"
                                    size="sm"
                                />
                                <StemCopyButton
                                    slug="k-map-solver"
                                    text={activeForm.expressionLatex}
                                    label="Copy LaTeX"
                                    size="sm"
                                />
                            </div>
                        </div>

                        {/* Interactive Implicant Group Pills */}
                        {activeForm.groups.length > 0 && (
                            <div className="pt-2 border-t border-ink/[0.08] space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                                    <span>
                                        Click or hover an implicant group to isolate its Gray-code cells:
                                    </span>
                                    {selectedGroupId && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedGroupId(null)}
                                            className="text-cobalt font-semibold hover:underline"
                                        >
                                            Show all groups
                                        </button>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {activeForm.groups.map((grp) => {
                                        const pal = GROUP_PALETTE[grp.colorIndex % GROUP_PALETTE.length];
                                        const isSelected = selectedGroupId === grp.id;
                                        return (
                                            <button
                                                key={grp.id}
                                                type="button"
                                                aria-pressed={isSelected}
                                                onClick={() =>
                                                    setSelectedGroupId((cur) =>
                                                        cur === grp.id ? null : grp.id
                                                    )
                                                }
                                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold transition-all ${pal.pill} ${
                                                    isSelected ? 'ring-2 ring-ink/30 scale-[1.02]' : ''
                                                }`}
                                            >
                                                <span>{grp.id}:</span>
                                                <span>{grp.termUnicode}</span>
                                                <span className="opacity-75 text-[10px]">
                                                    ({grp.allCellsInCube.length})
                                                </span>
                                                {grp.isEssential && (
                                                    <span className="text-[9px] uppercase tracking-wider px-1 rounded bg-white/70">
                                                        EPI
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Gray-Code K-Map Planes */}
                    <div
                        className={`grid gap-4 ${
                            numVars === 5
                                ? 'grid-cols-1 md:grid-cols-2'
                                : numVars === 6
                                  ? 'grid-cols-1 lg:grid-cols-2'
                                  : 'grid-cols-1'
                        }`}
                    >
                        {solved.planes.map((plane) => (
                            <div
                                key={plane.planeIndex}
                                className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 sm:p-4 space-y-2.5 min-w-0"
                            >
                                {plane.planeLabel && (
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-xs font-bold text-ink bg-surface-subtle px-2.5 py-1 rounded-full border border-ink/[0.08]">
                                            Plane: {plane.planeLabel}
                                        </span>
                                        <span className="text-[11px] text-ink-muted">
                                            {plane.rowVarLabel} \ {plane.colVarLabel}
                                        </span>
                                    </div>
                                )}

                                <div className="overflow-x-auto max-w-full">
                                    <table className="border-collapse mx-auto font-mono text-xs sm:text-sm">
                                        <thead>
                                            <tr>
                                                <th className="px-2.5 py-2 text-[11px] font-semibold text-ink-muted text-right">
                                                    {plane.rowVarLabel} \ {plane.colVarLabel}
                                                </th>
                                                {plane.colGrayCodes.map((code) => (
                                                    <th
                                                        key={code}
                                                        scope="col"
                                                        className="px-2 py-2 text-center font-semibold text-ink-secondary min-w-[54px]"
                                                    >
                                                        {code}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {plane.cellIndices.map((rowCells, rIdx) => (
                                                <tr key={plane.rowGrayCodes[rIdx]}>
                                                    <th
                                                        scope="row"
                                                        className="px-2.5 py-2 text-right font-semibold text-ink-secondary"
                                                    >
                                                        {plane.rowGrayCodes[rIdx]}
                                                    </th>
                                                    {rowCells.map((cellIdx) => {
                                                        const val = solved.cells[cellIdx];
                                                        const matchingGroups = activeForm.groups.filter((g) =>
                                                            g.allCellsInCube.includes(cellIdx)
                                                        );
                                                        const isHighlighted = activeGroup
                                                            ? activeGroup.allCellsInCube.includes(cellIdx)
                                                            : matchingGroups.length > 0;
                                                        const primaryGrp = activeGroup && isHighlighted
                                                            ? activeGroup
                                                            : matchingGroups[0] ?? null;
                                                        const pal = primaryGrp
                                                            ? GROUP_PALETTE[
                                                                  primaryGrp.colorIndex % GROUP_PALETTE.length
                                                              ]
                                                            : null;

                                                        const dimmed =
                                                            activeGroup !== null && !isHighlighted;

                                                        return (
                                                            <td key={cellIdx} className="p-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleCellClick(cellIdx)}
                                                                    aria-label={`Minterm ${cellIdx}, value ${val}`}
                                                                    className={`relative w-14 h-12 sm:w-16 sm:h-14 rounded-lg border-2 flex flex-col items-center justify-center transition-all ${
                                                                        isHighlighted && pal
                                                                            ? `${pal.border} ${pal.bg}`
                                                                            : 'border-ink/[0.1] bg-surface-subtle/40 hover:border-cobalt/40'
                                                                    } ${dimmed ? 'opacity-40' : ''}`}
                                                                >
                                                                    <span className="absolute top-0.5 left-1 text-[9px] text-ink-muted leading-none">
                                                                        {cellIdx}
                                                                    </span>
                                                                    <span
                                                                        className={`text-base font-bold leading-none ${
                                                                            val === 1
                                                                                ? 'text-ink'
                                                                                : val === 'X'
                                                                                  ? 'text-cobalt'
                                                                                  : 'text-ink-muted/70'
                                                                        }`}
                                                                    >
                                                                        {val}
                                                                    </span>
                                                                    {matchingGroups.length > 0 && (
                                                                        <span className="absolute bottom-0.5 right-1 text-[9px] font-bold leading-none text-ink-secondary">
                                                                            {matchingGroups
                                                                                .slice(0, 2)
                                                                                .map((g) => g.id)
                                                                                .join(',')}
                                                                            {matchingGroups.length > 2 ? '+' : ''}
                                                                        </span>
                                                                    )}
                                                                </button>
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
