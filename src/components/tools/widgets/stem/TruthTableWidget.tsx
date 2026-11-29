'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { generateTruthTable } from '@/lib/tools/stem';
import { StemCopyButton } from './StemCopyButton';
import { emitToolSuccess } from '@/lib/tools/upsell';

const KEYPAD_BUTTONS = [
    { label: '¬', insert: '¬', title: 'Logical NOT' },
    { label: '∧', insert: ' & ', title: 'Logical AND' },
    { label: '∨', insert: ' | ', title: 'Logical OR' },
    { label: '⊕', insert: ' XOR ', title: 'Exclusive OR (XOR)' },
    { label: '→', insert: ' -> ', title: 'Implication (IF-THEN)' },
    { label: '↔', insert: ' <-> ', title: 'Biconditional (IFF)' },
    { label: '↑', insert: ' NAND ', title: 'NAND' },
    { label: '↓', insert: ' NOR ', title: 'NOR' },
    { label: '(', insert: '(', title: 'Open parenthesis' },
    { label: ')', insert: ')', title: 'Close parenthesis' },
];

export function TruthTableWidget() {
    const [expression, setExpression] = useState('((P -> Q) & P) -> Q');
    const [showSubColumns, setShowSubColumns] = useState(true);
    const [valueStyle, setValueStyle] = useState<'TF' | '10'>('TF');
    const [headerStyle, setHeaderStyle] = useState<'unicode' | 'latex'>('unicode');
    const inputRef = useRef<HTMLInputElement>(null);

    const result = useMemo(() => {
        return generateTruthTable(expression, { treatTFAsConstants: true, maxVariables: 6 });
    }, [expression]);

    function insertToken(snippet: string) {
        const el = inputRef.current;
        if (!el) {
            setExpression((prev) => `${prev}${snippet}`);
            return;
        }
        const start = el.selectionStart ?? expression.length;
        const end = el.selectionEnd ?? expression.length;
        const next = `${expression.slice(0, start)}${snippet}${expression.slice(end)}`;
        setExpression(next);
        window.requestAnimationFrame(() => {
            el.focus();
            const pos = start + snippet.length;
            el.setSelectionRange(pos, pos);
        });
    }

    function applyPreset(preset: 'modus-ponens' | 'demorgan' | 'full-adder' | 'contradiction') {
        if (preset === 'modus-ponens') setExpression('((P -> Q) & P) -> Q');
        else if (preset === 'demorgan') setExpression('!(A & B) <-> (!A | !B)');
        else if (preset === 'full-adder') setExpression('(A & B) | (C & (A XOR B))');
        else setExpression('(P | Q) & !P & !Q');
        emitToolSuccess({ slug: 'truth-table-generator', action: 'calculate', label: preset });
    }

    const canOpenKMap =
        result.ok && result.variables.length >= 2 && result.variables.length <= 6;

    const kMapHref = canOpenKMap
        ? `/tools/k-map-solver?minterms=${result.minterms.join(',')}&vars=${result.variables.length}`
        : null;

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
                    onClick={() => applyPreset('modus-ponens')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Modus Ponens (Tautology)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('demorgan')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    De Morgan&apos;s Law
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('full-adder')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Full Adder Carry (3 vars)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('contradiction')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Contradiction
                </button>
            </div>

            {/* Expression Input + Operator Keypad */}
            <div className="space-y-2.5">
                <label htmlFor="truth-table-expr" className="block text-xs font-semibold text-ink-secondary">
                    Boolean / Propositional Logic Expression (up to 6 variables)
                </label>
                <input
                    ref={inputRef}
                    id="truth-table-expr"
                    type="text"
                    value={expression}
                    onChange={(e) => setExpression(e.target.value)}
                    placeholder="e.g. ((P -> Q) & P) -> Q"
                    className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 font-mono text-sm sm:text-base text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {KEYPAD_BUTTONS.map((btn) => (
                            <button
                                key={btn.label}
                                type="button"
                                title={btn.title}
                                aria-label={btn.title}
                                onClick={() => insertToken(btn.insert)}
                                className="rounded-lg border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-2.5 py-1 font-mono text-xs font-semibold text-ink transition-colors"
                            >
                                {btn.label}
                            </button>
                        ))}
                    </div>
                    <span className="text-[11px] text-ink-muted">
                        Syntax: <code className="font-mono">! / ¬</code> NOT · <code className="font-mono">&amp; / ^ / ∧</code> AND · <code className="font-mono">| / ∨</code> OR · <code className="font-mono">XOR / ⊕</code> · <code className="font-mono">-&gt;</code> IMPLIES · <code className="font-mono">&lt;-&gt;</code> IFF
                    </span>
                </div>
            </div>

            {/* Display Options */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-surface-subtle/60 px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={showSubColumns}
                            onChange={(e) => setShowSubColumns(e.target.checked)}
                        />
                        Show sub-expression columns
                    </label>
                    <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-ink-muted font-medium">Cells:</span>
                        <button
                            type="button"
                            aria-pressed={valueStyle === 'TF'}
                            onClick={() => setValueStyle('TF')}
                            className={`rounded-full px-2.5 py-1 font-mono text-xs border transition-colors ${
                                valueStyle === 'TF'
                                    ? 'bg-surface-dark text-white border-surface-dark'
                                    : 'bg-paper text-ink-secondary border-ink/[0.12]'
                            }`}
                        >
                            T / F
                        </button>
                        <button
                            type="button"
                            aria-pressed={valueStyle === '10'}
                            onClick={() => setValueStyle('10')}
                            className={`rounded-full px-2.5 py-1 font-mono text-xs border transition-colors ${
                                valueStyle === '10'
                                    ? 'bg-surface-dark text-white border-surface-dark'
                                    : 'bg-paper text-ink-secondary border-ink/[0.12]'
                            }`}
                        >
                            1 / 0
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-ink-muted font-medium">Headers:</span>
                    <button
                        type="button"
                        aria-pressed={headerStyle === 'unicode'}
                        onClick={() => setHeaderStyle('unicode')}
                        className={`rounded-full px-2.5 py-1 text-xs border transition-colors ${
                            headerStyle === 'unicode'
                                ? 'bg-surface-dark text-white border-surface-dark'
                                : 'bg-paper text-ink-secondary border-ink/[0.12]'
                        }`}
                    >
                        Unicode
                    </button>
                    <button
                        type="button"
                        aria-pressed={headerStyle === 'latex'}
                        onClick={() => setHeaderStyle('latex')}
                        className={`rounded-full px-2.5 py-1 text-xs border transition-colors ${
                            headerStyle === 'latex'
                                ? 'bg-surface-dark text-white border-surface-dark'
                                : 'bg-paper text-ink-secondary border-ink/[0.12]'
                        }`}
                    >
                        LaTeX
                    </button>
                </div>
            </div>

            {!result.ok ? (
                <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-700">
                    {result.error}
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Summary Cards */}
                    <div className="grid sm:grid-cols-3 gap-3">
                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3.5">
                            <div className="text-[11px] font-medium text-ink-muted">Classification</div>
                            <div
                                className={`text-base font-bold capitalize mt-0.5 ${
                                    result.classification === 'tautology'
                                        ? 'text-emeraldBrand'
                                        : result.classification === 'contradiction'
                                          ? 'text-red-700'
                                          : 'text-cobalt'
                                }`}
                            >
                                {result.classification}
                            </div>
                            <div className="text-[11px] text-ink-muted mt-0.5">
                                {result.minterms.length} true / {result.rows.length} rows
                            </div>
                        </div>

                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3.5 flex items-start justify-between gap-2 min-w-0">
                            <div className="min-w-0">
                                <div className="text-[11px] font-medium text-ink-muted">Parsed Unicode</div>
                                <div className="font-mono text-sm font-semibold text-ink truncate mt-1">
                                    {result.formatted.unicode}
                                </div>
                            </div>
                            <StemCopyButton slug="truth-table-generator" text={result.formatted.unicode} />
                        </div>

                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3.5 flex items-start justify-between gap-2 min-w-0">
                            <div className="min-w-0">
                                <div className="text-[11px] font-medium text-ink-muted">LaTeX Expression</div>
                                <div className="font-mono text-xs font-semibold text-ink truncate mt-1">
                                    {result.formatted.latex}
                                </div>
                            </div>
                            <StemCopyButton slug="truth-table-generator" text={result.formatted.latex} />
                        </div>
                    </div>

                    {/* Minterms, Maxterms & K-Map Deep Link */}
                    <div className="rounded-xl border border-ink/[0.08] bg-paper p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1 text-xs min-w-0">
                            <div className="font-mono text-ink">
                                <span className="font-semibold text-emeraldBrand">Σm</span> = (
                                {result.minterms.join(', ') || '∅'})
                                <span className="mx-2 text-ink-muted">·</span>
                                <span className="font-semibold text-cobalt">ΠM</span> = (
                                {result.maxterms.join(', ') || '∅'})
                            </div>
                            <div className="text-ink-muted font-mono truncate max-w-2xl">
                                Canonical SOP: {result.canonicalSop}
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <StemCopyButton slug="truth-table-generator" text={result.latexTable} label="Copy LaTeX Table" size="sm" />
                            {kMapHref && (
                                <Link
                                    href={kMapHref}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-cobalt-soft text-cobalt hover:bg-cobalt hover:text-white px-3.5 py-2 text-xs font-semibold transition-colors"
                                >
                                    Open in K-Map Solver
                                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </Link>
                            )}
                        </div>
                    </div>

                    {/* Truth Table */}
                    <div className="overflow-x-auto max-w-full max-h-[420px] rounded-xl border border-ink/[0.09] bg-paper">
                        <table className="w-full text-center border-collapse font-mono text-xs sm:text-sm tabular-nums">
                            <thead className="sticky top-0 z-10 bg-surface-subtle border-b border-ink/[0.09]">
                                <tr>
                                    <th className="px-3 py-2.5 text-[11px] font-semibold text-ink-muted border-r border-ink/[0.07]">
                                        m
                                    </th>
                                    {result.variables.map((v) => (
                                        <th
                                            key={v}
                                            scope="col"
                                            className="px-3.5 py-2.5 font-bold text-ink whitespace-nowrap"
                                        >
                                            {v}
                                        </th>
                                    ))}
                                    {(showSubColumns
                                        ? result.subColumns
                                        : result.subColumns.filter((c) => c.isFinal)
                                    ).map((col) => (
                                        <th
                                            key={col.id}
                                            scope="col"
                                            className={`px-3.5 py-2.5 whitespace-nowrap border-l border-ink/[0.08] ${
                                                col.isFinal
                                                    ? 'font-bold text-cobalt bg-cobalt-soft/50'
                                                    : 'font-semibold text-ink-secondary'
                                            }`}
                                        >
                                            {headerStyle === 'latex'
                                                ? col.labelLatex
                                                : col.labelUnicode}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ink/[0.06]">
                                {result.rows.map((row) => (
                                    <tr key={row.index} className="hover:bg-surface-subtle/35">
                                        <td className="px-3 py-2 text-[11px] text-ink-muted border-r border-ink/[0.07]">
                                            {row.index}
                                        </td>
                                        {result.variables.map((v) => {
                                            const val = row.assignments[v];
                                            return (
                                                <td key={v} className="px-3.5 py-2 text-ink-secondary">
                                                    {valueStyle === 'TF' ? (val ? 'T' : 'F') : val ? '1' : '0'}
                                                </td>
                                            );
                                        })}
                                        {result.subColumns.map((col, idx) => {
                                            if (!showSubColumns && !col.isFinal) return null;
                                            const val = row.subValues[idx];
                                            return (
                                                <td
                                                    key={col.id}
                                                    className={`px-3.5 py-2 border-l border-ink/[0.07] ${
                                                        col.isFinal
                                                            ? val
                                                                ? 'font-bold text-[#0A7A50] bg-emeraldBrand-soft/55'
                                                                : 'font-bold text-ink-muted bg-surface-subtle/40'
                                                            : val
                                                              ? 'text-ink font-medium'
                                                              : 'text-ink-muted'
                                                    }`}
                                                >
                                                    {valueStyle === 'TF' ? (val ? 'T' : 'F') : val ? '1' : '0'}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
