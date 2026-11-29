'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import {
    evaluateSigFigBinary,
    evaluateSigFigExpression,
    inspectSigFig,
    type ParsedMeasurement,
    type SigFigBinaryOp,
    type SigFigDigitRole,
    type SigFigRoundingMode,
} from '@/lib/tools/stem';
import { StemCopyButton } from './StemCopyButton';
import { emitToolSuccess } from '@/lib/tools/upsell';

type SigFigTab = 'inspect' | 'arithmetic' | 'expression';

const ROLE_LABELS: Record<SigFigDigitRole, string> = {
    nonzero: 'Non-zero digit',
    'captive-zero': 'Captive zero (between non-zeros)',
    'leading-zero': 'Leading zero (placeholder)',
    'trailing-zero-decimal': 'Trailing zero after decimal',
    'trailing-zero-ambiguous': 'Trailing zero without decimal',
    'zero-placeholder': 'Single zero placeholder',
};

function DigitBreakdownCard({ measurement }: { measurement: ParsedMeasurement }) {
    return (
        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-secondary">
                    Digit-by-digit significant figure breakdown
                </span>
                <span className="font-mono text-xs font-semibold text-ink">
                    {measurement.isExact
                        ? 'Exact constant (∞ sig figs)'
                        : `${measurement.sigFigs} significant figure${measurement.sigFigs === 1 ? '' : 's'} · ${measurement.decimalPlaces} decimal place${measurement.decimalPlaces === 1 ? '' : 's'}`}
                </span>
            </div>

            <div className="flex flex-wrap gap-2">
                {measurement.digits.map((tok, idx) => (
                    <div
                        key={`${tok.char}-${idx}`}
                        title={ROLE_LABELS[tok.role]}
                        className={`flex flex-col items-center rounded-lg border px-2.5 py-1.5 min-w-[40px] ${
                            tok.significant
                                ? 'border-emeraldBrand/40 bg-emeraldBrand-soft text-[#0A7A50]'
                                : 'border-ink/[0.1] bg-paper text-ink-muted'
                        }`}
                    >
                        <span className="font-mono text-base font-bold leading-none">
                            {tok.char}
                        </span>
                        <span className="mt-1 text-[10px] font-medium leading-none">
                            {tok.significant ? 'Sig' : 'Skip'}
                        </span>
                    </div>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-ink-muted pt-1">
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emeraldBrand/70" aria-hidden="true" />
                    Significant digit
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm border border-ink/20 bg-paper" aria-hidden="true" />
                    Placeholder / non-significant zero
                </span>
                {measurement.isZero && (
                    <span className="text-ink-secondary">
                        {measurement.isExact
                            ? 'Exact zero (∞ sig figs).'
                            : `Pure zero retains 1 placeholder figure at 10^${Number.isFinite(measurement.leastSigExp10) ? measurement.leastSigExp10 : 0}.`}
                    </span>
                )}
            </div>
        </div>
    );
}

function FormattedOutputsGrid({ measurement }: { measurement: ParsedMeasurement }) {
    const items = [
        {
            label: 'Standard Decimal',
            value: measurement.formatted.decimal,
            hint: 'Regular notation',
        },
        {
            label: 'WebAssign e-Notation',
            value: measurement.formatted.eNotation,
            hint: 'Lowercase e format',
        },
        {
            label: 'Scientific (× 10ⁿ)',
            value: measurement.formatted.scientificUnicode,
            hint: 'Lab report format',
        },
        {
            label: 'LaTeX',
            value: measurement.formatted.latex,
            hint: 'Math markup',
        },
    ];

    return (
        <div className="grid sm:grid-cols-2 gap-3">
            {items.map((item) => (
                <div
                    key={item.label}
                    className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3.5 flex items-center justify-between gap-3 min-w-0"
                >
                    <div className="min-w-0">
                        <div className="text-[11px] font-medium text-ink-muted">
                            {item.label} <span className="opacity-75">· {item.hint}</span>
                        </div>
                        <div className="font-mono text-base sm:text-lg font-bold text-ink tabular-nums truncate mt-0.5">
                            {item.value}
                        </div>
                    </div>
                    <StemCopyButton text={item.value} slug="sig-fig-calculator" />
                </div>
            ))}
        </div>
    );
}

export function SigFigWidget() {
    const [tab, setTab] = useState<SigFigTab>('arithmetic');
    const [roundingMode, setRoundingMode] = useState<SigFigRoundingMode>('half-up');

    // Tab 1: Inspect & Round
    const [inspectRaw, setInspectRaw] = useState('0.004050');
    const [roundEnabled, setRoundEnabled] = useState(false);
    const [targetSigFigsStr, setTargetSigFigsStr] = useState<string>('3');
    const parsedTargetSigFigs = Number(targetSigFigsStr);
    const targetSigFigs =
        targetSigFigsStr.trim() !== '' && Number.isFinite(parsedTargetSigFigs)
            ? Math.max(1, Math.min(12, Math.floor(parsedTargetSigFigs)))
            : 3;

    // Tab 2: Binary Arithmetic
    const [leftRaw, setLeftRaw] = useState('2.54e-2');
    const [op, setOp] = useState<SigFigBinaryOp>('*');
    const [rightRaw, setRightRaw] = useState('0.0480');
    const [leftExact, setLeftExact] = useState(false);
    const [rightExact, setRightExact] = useState(false);

    // Tab 3: Multi-step Expression
    const [expressionRaw, setExpressionRaw] = useState('(12.45 + 0.308) * 2.1');

    const inspectResult = useMemo(() => {
        return inspectSigFig(inspectRaw, {
            roundToSigFigs: roundEnabled ? targetSigFigs : undefined,
            roundingMode,
        });
    }, [inspectRaw, roundEnabled, targetSigFigs, roundingMode]);

    const binaryResult = useMemo(() => {
        return evaluateSigFigBinary(leftRaw, op, rightRaw, {
            leftExact,
            rightExact,
            roundingMode,
        });
    }, [leftRaw, op, rightRaw, leftExact, rightExact, roundingMode]);

    const exprResult = useMemo(() => {
        return evaluateSigFigExpression(expressionRaw, { roundingMode });
    }, [expressionRaw, roundingMode]);

    function applyPreset(id: 'titration' | 'trailing' | 'mixed-add' | 'sci-add') {
        if (id === 'titration') {
            setTab('arithmetic');
            setLeftRaw('2.54e-2');
            setOp('*');
            setRightRaw('0.0480');
            setLeftExact(false);
            setRightExact(false);
        } else if (id === 'trailing') {
            setTab('inspect');
            setInspectRaw('0.004050');
            setRoundEnabled(false);
        } else if (id === 'mixed-add') {
            setTab('expression');
            setExpressionRaw('12.45 + 0.308 + 100.');
        } else {
            setTab('arithmetic');
            setLeftRaw('1.23e-4');
            setOp('+');
            setRightRaw('4.5e-5');
            setLeftExact(false);
            setRightExact(false);
        }
        emitToolSuccess({ slug: 'sig-fig-calculator', action: 'calculate', label: id });
    }

    return (
        <div className="space-y-5">
            {/* Sample Preset Bar */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted mr-1">
                    <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                    Presets:
                </span>
                <button
                    type="button"
                    onClick={() => applyPreset('titration')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Chemistry Titration (2.54e-2 × 0.0480)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('trailing')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Trailing Zeros (0.004050)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('mixed-add')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Mixed Decimal Addition
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('sci-add')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Scientific Addition (1.23e-4 + 4.5e-5)
                </button>
            </div>

            {/* Mode Tabs + Rounding Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.08] pb-3.5">
                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Calculator mode">
                    {[
                        { id: 'arithmetic' as const, label: 'Arithmetic (+ − × ÷)' },
                        { id: 'inspect' as const, label: 'Count & Round' },
                        { id: 'expression' as const, label: 'Multi-Step Expression' },
                    ].map((t) => {
                        const active = tab === t.id;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setTab(t.id)}
                                className={`rounded-full border px-3.5 py-2 min-h-[38px] text-xs sm:text-sm font-medium transition-colors ${
                                    active
                                        ? 'bg-surface-dark text-white border-surface-dark'
                                        : 'bg-paper border-ink/[0.12] text-ink-secondary hover:border-cobalt/40 hover:text-ink'
                                }`}
                            >
                                {t.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <label htmlFor="sigfig-rounding-mode" className="text-xs font-semibold text-ink-secondary">
                        Tie-break:
                    </label>
                    <select
                        id="sigfig-rounding-mode"
                        value={roundingMode}
                        onChange={(e) => setRoundingMode(e.target.value as SigFigRoundingMode)}
                        className="appearance-none select-chevron rounded-full border border-ink/[0.12] bg-paper pl-3.5 pr-8 py-1.5 text-xs font-medium text-ink focus:outline-none focus-visible:border-cobalt"
                    >
                        <option value="half-up">Half-up (WebAssign / Chem)</option>
                        <option value="half-even">Half-to-even (NIST)</option>
                    </select>
                </div>
            </div>

            {/* TAB 1: COUNT & ROUND */}
            {tab === 'inspect' && (
                <div className="space-y-4">
                    <div className="grid sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-7 space-y-1.5">
                            <label htmlFor="sigfig-inspect-input" className="block text-xs font-semibold text-ink-secondary">
                                Measurement or number (supports e-notation like 1.23e-4, 1200, 1200.)
                            </label>
                            <input
                                id="sigfig-inspect-input"
                                type="text"
                                value={inspectRaw}
                                onChange={(e) => setInspectRaw(e.target.value)}
                                placeholder="e.g. 0.004050 or 1.23e-4"
                                className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                            />
                        </div>
                        <div className="sm:col-span-5 flex flex-wrap items-center gap-3">
                            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={roundEnabled}
                                    onChange={(e) => setRoundEnabled(e.target.checked)}
                                    className="rounded border-ink/25 text-cobalt focus:ring-cobalt"
                                />
                                Round to target sig figs
                            </label>
                            {roundEnabled && (
                                <div className="flex items-center gap-1.5">
                                    <label htmlFor="sigfig-target-count" className="text-xs text-ink-muted">
                                        Digits:
                                    </label>
                                    <input
                                        id="sigfig-target-count"
                                        type="number"
                                        min={1}
                                        max={12}
                                        value={targetSigFigsStr}
                                        onChange={(e) => setTargetSigFigsStr(e.target.value)}
                                        onBlur={() => {
                                            const parsed = Number(targetSigFigsStr);
                                            if (targetSigFigsStr.trim() === '' || !Number.isFinite(parsed)) {
                                                setTargetSigFigsStr('3');
                                            } else {
                                                setTargetSigFigsStr(
                                                    String(Math.max(1, Math.min(12, Math.floor(parsed))))
                                                );
                                            }
                                        }}
                                        className="w-16 rounded-lg border border-ink/[0.12] bg-paper px-2.5 py-1.5 font-mono text-sm text-ink text-center"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                        <span className="text-ink-muted self-center">Quick compare:</span>
                        {['1200', '1200.', '0.004050', '99.9'].map((sample) => (
                            <button
                                key={sample}
                                type="button"
                                onClick={() => {
                                    setInspectRaw(sample);
                                    emitToolSuccess({ slug: 'sig-fig-calculator', action: 'calculate', label: sample });
                                }}
                                className="rounded-lg border border-ink/[0.1] bg-surface-subtle/60 hover:bg-paper px-2.5 py-1 font-mono text-ink-secondary hover:text-ink transition-colors"
                            >
                                {sample}
                            </button>
                        ))}
                    </div>

                    {!inspectResult.ok ? (
                        <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-700">
                            {inspectResult.error}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <DigitBreakdownCard measurement={inspectResult.parsed} />

                            {inspectResult.ambiguityWarning && (
                                <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
                                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>{inspectResult.ambiguityWarning}</span>
                                </div>
                            )}

                            <div>
                                <div className="text-xs font-semibold text-ink-secondary mb-2">
                                    {inspectResult.rounded
                                        ? `Rounded to ${inspectResult.targetSigFigs} significant figure${inspectResult.targetSigFigs === 1 ? '' : 's'}`
                                        : 'Equivalent scientific notations'}
                                </div>
                                <FormattedOutputsGrid
                                    measurement={inspectResult.rounded ?? inspectResult.parsed}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: BINARY ARITHMETIC */}
            {tab === 'arithmetic' && (
                <div className="space-y-4">
                    <div className="grid sm:grid-cols-12 gap-3 items-start">
                        <div className="sm:col-span-5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor="sigfig-left" className="text-xs font-semibold text-ink-secondary">
                                    First value
                                </label>
                                <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted cursor-pointer">
                                    <input
                                        type="checkbox"
                                        aria-label="Treat first value as exact"
                                        checked={leftExact}
                                        onChange={(e) => setLeftExact(e.target.checked)}
                                    />
                                    Exact (∞)
                                </label>
                            </div>
                            <input
                                id="sigfig-left"
                                type="text"
                                value={leftRaw}
                                onChange={(e) => setLeftRaw(e.target.value)}
                                placeholder="e.g. 2.54e-2"
                                className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 font-mono text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                            />
                        </div>

                        <div className="sm:col-span-2 space-y-1.5">
                            <label htmlFor="sigfig-op" className="block text-xs font-semibold text-ink-secondary">
                                Operation
                            </label>
                            <select
                                id="sigfig-op"
                                value={op}
                                onChange={(e) => setOp(e.target.value as SigFigBinaryOp)}
                                className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.12] bg-paper pl-3.5 pr-8 py-2.5 font-mono text-sm font-semibold text-ink focus:outline-none focus-visible:border-cobalt"
                            >
                                <option value="+">+ (Add)</option>
                                <option value="-">− (Subtract)</option>
                                <option value="*">× (Multiply)</option>
                                <option value="/">÷ (Divide)</option>
                            </select>
                        </div>

                        <div className="sm:col-span-5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <label htmlFor="sigfig-right" className="text-xs font-semibold text-ink-secondary">
                                    Second value
                                </label>
                                <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted cursor-pointer">
                                    <input
                                        type="checkbox"
                                        aria-label="Treat second value as exact"
                                        checked={rightExact}
                                        onChange={(e) => setRightExact(e.target.checked)}
                                    />
                                    Exact (∞)
                                </label>
                            </div>
                            <input
                                id="sigfig-right"
                                type="text"
                                value={rightRaw}
                                onChange={(e) => setRightRaw(e.target.value)}
                                placeholder="e.g. 0.0480"
                                className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 font-mono text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                            />
                        </div>
                    </div>

                    {!binaryResult.ok ? (
                        <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-700">
                            {binaryResult.error}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/50 p-4 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div className="text-xs font-semibold text-cobalt uppercase tracking-wider">
                                        {binaryResult.finalResult.isExact || !Number.isFinite(binaryResult.finalResult.sigFigs)
                                            ? 'Exact Answer (∞ sig figs)'
                                            : `Rounded Final Answer (${binaryResult.finalResult.sigFigs} sig fig${binaryResult.finalResult.sigFigs === 1 ? '' : 's'})`}
                                    </div>
                                    <div className="font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-0.5">
                                        {binaryResult.finalResult.formatted.decimal}
                                    </div>
                                    <div className="text-xs text-ink-muted mt-1">
                                        Exact unrounded: <span className="font-mono text-ink-secondary">{binaryResult.unroundedDecimal}</span> ({binaryResult.unroundedENotation})
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <StemCopyButton
                                        slug="sig-fig-calculator"
                                        text={binaryResult.finalResult.formatted.eNotation}
                                        label={`Copy ${binaryResult.finalResult.formatted.eNotation}`}
                                        size="sm"
                                    />
                                </div>
                            </div>

                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-3.5 text-xs sm:text-sm text-ink-secondary">
                                <span className="font-semibold text-ink">Rule applied: </span>
                                {binaryResult.ruleExplanation}
                            </div>

                            {binaryResult.ambiguityWarning && (
                                <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
                                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>{binaryResult.ambiguityWarning}</span>
                                </div>
                            )}

                            <FormattedOutputsGrid measurement={binaryResult.finalResult} />
                            <DigitBreakdownCard measurement={binaryResult.finalResult} />
                        </div>
                    )}
                </div>
            )}

            {/* TAB 3: MULTI-STEP EXPRESSION */}
            {tab === 'expression' && (
                <div className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="sigfig-expr" className="block text-xs font-semibold text-ink-secondary">
                            Arithmetic expression (carries full precision between steps, rounds once at final result)
                        </label>
                        <input
                            id="sigfig-expr"
                            type="text"
                            value={expressionRaw}
                            onChange={(e) => setExpressionRaw(e.target.value)}
                            placeholder="e.g. (12.45 + 0.308) * 2.1"
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 font-mono text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>

                    {!exprResult.ok ? (
                        <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-700">
                            {exprResult.error}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/50 p-4 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div className="text-xs font-semibold text-cobalt uppercase tracking-wider">
                                        {exprResult.finalResult.isExact || !Number.isFinite(exprResult.finalResult.sigFigs)
                                            ? 'Exact Answer (∞ sig figs)'
                                            : `Final Rounded Answer (${exprResult.finalResult.sigFigs} sig fig${exprResult.finalResult.sigFigs === 1 ? '' : 's'})`}
                                    </div>
                                    <div className="font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-0.5">
                                        {exprResult.finalResult.formatted.decimal}
                                    </div>
                                    <div className="text-xs text-ink-muted mt-1">
                                        Unrounded intermediate value: <span className="font-mono text-ink-secondary">{exprResult.unroundedDecimal}</span>
                                    </div>
                                </div>
                                <StemCopyButton
                                    slug="sig-fig-calculator"
                                    text={exprResult.finalResult.formatted.eNotation}
                                    label={`Copy ${exprResult.finalResult.formatted.eNotation}`}
                                    size="sm"
                                />
                            </div>

                            {exprResult.ambiguityWarning && (
                                <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
                                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>{exprResult.ambiguityWarning}</span>
                                </div>
                            )}

                            {exprResult.steps.length > 0 && (
                                <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/50 p-4 space-y-2.5">
                                    <div className="text-xs font-semibold text-ink-secondary">
                                        Intermediate step precision log ({exprResult.ruleExplanation})
                                    </div>
                                    <ol className="space-y-2 text-xs">
                                        {exprResult.steps.map((s, idx) => (
                                            <li
                                                key={idx}
                                                className="rounded-lg border border-ink/[0.07] bg-paper px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                                            >
                                                <div>
                                                    <span className="font-mono font-semibold text-ink">
                                                        Step {idx + 1}: {s.expression} = {s.rawValue}
                                                    </span>
                                                    <div className="text-ink-muted mt-0.5">{s.limitingConstraint}</div>
                                                </div>
                                                <span className="font-mono text-cobalt font-semibold">
                                                    → {s.formatted.decimal}
                                                </span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            )}

                            <FormattedOutputsGrid measurement={exprResult.finalResult} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
