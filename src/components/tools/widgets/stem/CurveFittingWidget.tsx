'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Download, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
    compareCurveModels,
    evaluateCurveFitAt,
    fitCurve,
    parseXyDataText,
    type DataPoint,
    type RegressionModelType,
} from '@/lib/tools/stem';
import { StemCopyButton } from './StemCopyButton';
import { emitToolSuccess } from '@/lib/tools/upsell';

const PRESET_OHM = `Voltage (V), Current (mA)
1.0, 4.8
2.0, 9.9
3.0, 14.6
4.0, 19.8
5.0, 25.1
6.0, 29.7`;

const PRESET_PROJECTILE = `Time (s), Height (m)
0.0, 2.0
0.4, 6.02
0.8, 8.46
1.2, 9.34
1.6, 8.66
2.0, 6.40`;

const PRESET_RC_DECAY = `Time (ms), Voltage (V)
0, 5.02
1, 3.18
2, 2.03
3, 1.29
4, 0.82
6, 0.34
8, 0.14`;

const PRESET_VISCOSITY = `Temp (C), Viscosity
10, 42.5
20, 26.2
30, 18.4
40, 14.5
50, 12.6
60, 11.4
70, 10.1`;

function formatMetric(val: number, decimals = 4): string {
    if (!Number.isFinite(val)) return '—';
    const abs = Math.abs(val);
    if (abs > 0 && (abs < 1e-4 || abs >= 1e6)) {
        return val.toExponential(3);
    }
    return val.toFixed(decimals);
}

function niceTicks(min: number, max: number, count = 5): number[] {
    if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
    if (Math.abs(max - min) < 1e-12) return [min - 1, min, min + 1];
    const span = max - min;
    const rawStep = span / Math.max(1, count - 1);
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / mag;
    const step =
        norm <= 1.5 ? mag : norm <= 3 ? 2 * mag : norm <= 7 ? 5 * mag : 10 * mag;
    const start = Math.floor(min / step) * step;
    const ticks: number[] = [];
    for (let v = start; v <= max + step * 0.5; v += step) {
        ticks.push(Number(v.toPrecision(6)));
        if (ticks.length > 10) break;
    }
    return ticks;
}

export function CurveFittingWidget() {
    const [rawData, setRawData] = useState(PRESET_OHM);
    const [model, setModel] = useState<RegressionModelType>('linear');
    const [predictXInput, setPredictXInput] = useState('3.5');
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
    const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);
    const [editorDrafts, setEditorDrafts] = useState<Record<string, string>>({});
    const [showPointEditor, setShowPointEditor] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);

    const activeIdx = pinnedIdx ?? hoveredIdx;

    const parsedData = useMemo(() => parseXyDataText(rawData), [rawData]);

    const activeFit = useMemo(() => {
        if (!parsedData.ok) return null;
        return fitCurve(parsedData.points, model);
    }, [parsedData, model]);

    const modelComparisons = useMemo(() => {
        if (!parsedData.ok) return [];
        return compareCurveModels(parsedData.points);
    }, [parsedData]);

    const predictedY = useMemo(() => {
        if (!activeFit || !activeFit.ok) return null;
        const xVal = Number(predictXInput.trim());
        if (!Number.isFinite(xVal)) return null;
        return evaluateCurveFitAt(activeFit, xVal);
    }, [activeFit, predictXInput]);

    function updatePointsFromEditor(nextPoints: DataPoint[]) {
        const xLbl = parsedData.ok ? parsedData.xLabel : 'x';
        const yLbl = parsedData.ok ? parsedData.yLabel : 'y';
        const lines = [`${xLbl}, ${yLbl}`, ...nextPoints.map((p) => `${p.x}, ${p.y}`)];
        setRawData(lines.join('\n'));
    }

    function applyPreset(preset: 'ohm' | 'projectile' | 'rc' | 'viscosity') {
        setHoveredIdx(null);
        setPinnedIdx(null);
        setEditorDrafts({});
        if (preset === 'ohm') {
            setRawData(PRESET_OHM);
            setModel('linear');
            setPredictXInput('3.5');
        } else if (preset === 'projectile') {
            setRawData(PRESET_PROJECTILE);
            setModel('quadratic');
            setPredictXInput('1.0');
        } else if (preset === 'rc') {
            setRawData(PRESET_RC_DECAY);
            setModel('exponential');
            setPredictXInput('5.0');
        } else {
            setRawData(PRESET_VISCOSITY);
            setModel('cubic');
            setPredictXInput('45');
        }
        emitToolSuccess({ slug: 'curve-fitting-calculator', action: 'calculate', label: preset });
    }

    function handleDownloadSvg() {
        if (!svgRef.current) return;
        const serializer = new XMLSerializer();
        const svgStr = serializer.serializeToString(svgRef.current);
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `curve-fit-${model}.svg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        emitToolSuccess({ slug: 'curve-fitting-calculator', action: 'export', label: `curve-fit-${model}.svg` });
    }

    // SVG Scatter Plot geometry
    const scatterGeom = useMemo(() => {
        if (!parsedData.ok || !activeFit || !activeFit.ok) return null;
        const W = 640;
        const H = 340;
        const pad = { top: 20, right: 24, bottom: 42, left: 58 };
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;

        const { xMin, xMax, yMin, yMax } = activeFit.bounds;
        const xPad = (xMax - xMin || 2) * 0.08;
        const yPad = (yMax - yMin || 2) * 0.12;
        const x0 = xMin - xPad;
        const x1 = xMax + xPad;
        const y0 = yMin - yPad;
        const y1 = yMax + yPad;

        const mapX = (x: number) => pad.left + ((x - x0) / (x1 - x0)) * plotW;
        const mapY = (y: number) => pad.top + plotH - ((y - y0) / (y1 - y0)) * plotH;

        const polyPoints = activeFit.curveSamples
            .map((p) => `${mapX(p.x).toFixed(2)},${mapY(p.y).toFixed(2)}`)
            .join(' ');

        return {
            W,
            H,
            pad,
            plotW,
            plotH,
            xTicks: niceTicks(x0, x1, 5),
            yTicks: niceTicks(y0, y1, 5),
            mapX,
            mapY,
            polyPoints,
        };
    }, [parsedData, activeFit]);

    // SVG Residual Plot geometry
    const residualGeom = useMemo(() => {
        if (!activeFit || !activeFit.ok) return null;
        const W = 640;
        const H = 190;
        const pad = { top: 16, right: 24, bottom: 34, left: 58 };
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;

        const { xMin, xMax, maxAbsResidual } = activeFit.bounds;
        const xPad = (xMax - xMin || 2) * 0.08;
        const rMax = Math.max(maxAbsResidual * 1.2, 1e-6);
        const x0 = xMin - xPad;
        const x1 = xMax + xPad;

        const mapX = (x: number) => pad.left + ((x - x0) / (x1 - x0)) * plotW;
        const mapY = (r: number) => pad.top + plotH / 2 - (r / rMax) * (plotH / 2);

        return {
            W,
            H,
            pad,
            plotW,
            plotH,
            rMax,
            mapX,
            mapY,
            zeroY: mapY(0),
        };
    }, [activeFit]);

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
                    onClick={() => applyPreset('ohm')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Ohm&apos;s Law Lab (Linear)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('projectile')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Projectile Motion (Quadratic)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('rc')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    RC Discharge (Exponential)
                </button>
                <button
                    type="button"
                    onClick={() => applyPreset('viscosity')}
                    className="rounded-full border border-ink/[0.12] bg-surface-subtle/70 hover:bg-paper hover:border-cobalt/40 px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                    Viscosity Curve (Cubic)
                </button>
            </div>

            <div className="grid lg:grid-cols-12 gap-5 items-start">
                {/* Left Column: Data Input + Model Controls */}
                <div className="lg:col-span-5 space-y-4 min-w-0">
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor="curve-fit-data" className="text-xs font-semibold text-ink-secondary">
                                Paste XY or CSV / TSV data
                            </label>
                            {parsedData.ok && (
                                <button
                                    type="button"
                                    onClick={() => setShowPointEditor((v) => !v)}
                                    className="text-[11px] font-semibold text-cobalt hover:underline"
                                >
                                    {showPointEditor ? 'Hide row table' : `Edit ${parsedData.points.length} rows`}
                                </button>
                            )}
                        </div>
                        <textarea
                            id="curve-fit-data"
                            rows={7}
                            value={rawData}
                            onChange={(e) => {
                                setRawData(e.target.value);
                                setEditorDrafts({});
                                setPinnedIdx(null);
                                setHoveredIdx(null);
                            }}
                            placeholder={'x, y\n1, 2.1\n2, 3.9\n3, 6.2'}
                            className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 font-mono text-xs sm:text-sm text-ink focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                        />
                    </div>

                    {showPointEditor && parsedData.ok && (
                        <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/40 p-3 space-y-2 max-h-56 overflow-y-auto">
                            <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold text-ink-muted px-1">
                                <span className="col-span-5">{parsedData.xLabel}</span>
                                <span className="col-span-5">{parsedData.yLabel}</span>
                                <span className="col-span-2 text-right">Del</span>
                            </div>
                            {parsedData.points.map((pt, idx) => {
                                const xKey = `${idx}-x`;
                                const yKey = `${idx}-y`;
                                return (
                                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                                        <input
                                            type="number"
                                            step="any"
                                            aria-label={`Point ${idx + 1} x`}
                                            value={editorDrafts[xKey] ?? String(pt.x)}
                                            onChange={(e) => {
                                                const raw = e.target.value;
                                                setEditorDrafts((prev) => ({ ...prev, [xKey]: raw }));
                                                const trimmed = raw.trim();
                                                if (
                                                    trimmed !== '' &&
                                                    trimmed !== '-' &&
                                                    trimmed !== '.' &&
                                                    trimmed !== '-.'
                                                ) {
                                                    const val = Number(trimmed);
                                                    if (Number.isFinite(val)) {
                                                        const next = parsedData.points.slice();
                                                        next[idx] = { ...next[idx], x: val };
                                                        updatePointsFromEditor(next);
                                                    }
                                                }
                                            }}
                                            onBlur={() =>
                                                setEditorDrafts((prev) => {
                                                    if (!(xKey in prev)) return prev;
                                                    const next = { ...prev };
                                                    delete next[xKey];
                                                    return next;
                                                })
                                            }
                                            className="col-span-5 rounded-lg border border-ink/[0.12] bg-paper px-2 py-1 font-mono text-xs text-ink"
                                        />
                                        <input
                                            type="number"
                                            step="any"
                                            aria-label={`Point ${idx + 1} y`}
                                            value={editorDrafts[yKey] ?? String(pt.y)}
                                            onChange={(e) => {
                                                const raw = e.target.value;
                                                setEditorDrafts((prev) => ({ ...prev, [yKey]: raw }));
                                                const trimmed = raw.trim();
                                                if (
                                                    trimmed !== '' &&
                                                    trimmed !== '-' &&
                                                    trimmed !== '.' &&
                                                    trimmed !== '-.'
                                                ) {
                                                    const val = Number(trimmed);
                                                    if (Number.isFinite(val)) {
                                                        const next = parsedData.points.slice();
                                                        next[idx] = { ...next[idx], y: val };
                                                        updatePointsFromEditor(next);
                                                    }
                                                }
                                            }}
                                            onBlur={() =>
                                                setEditorDrafts((prev) => {
                                                    if (!(yKey in prev)) return prev;
                                                    const next = { ...prev };
                                                    delete next[yKey];
                                                    return next;
                                                })
                                            }
                                            className="col-span-5 rounded-lg border border-ink/[0.12] bg-paper px-2 py-1 font-mono text-xs text-ink"
                                        />
                                        <button
                                            type="button"
                                            aria-label={`Remove point ${idx + 1}`}
                                            disabled={parsedData.points.length <= 2}
                                            onClick={() => {
                                                const next = parsedData.points.filter((_, i) => i !== idx);
                                                setEditorDrafts({});
                                                setPinnedIdx(null);
                                                setHoveredIdx(null);
                                                updatePointsFromEditor(next);
                                            }}
                                            className="col-span-2 flex justify-end text-ink-muted hover:text-red-700 disabled:opacity-30"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                        </button>
                                    </div>
                                );
                            })}
                            <button
                                type="button"
                                onClick={() => {
                                    const last = parsedData.points[parsedData.points.length - 1];
                                    setEditorDrafts({});
                                    setPinnedIdx(null);
                                    setHoveredIdx(null);
                                    updatePointsFromEditor([
                                        ...parsedData.points,
                                        { x: last.x + 1, y: last.y },
                                    ]);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt hover:underline pt-1"
                            >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                Add row
                            </button>
                        </div>
                    )}

                    {/* Model Selector */}
                    <div className="space-y-1.5">
                        <span className="block text-xs font-semibold text-ink-secondary">
                            Regression Model
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            {(
                                [
                                    { id: 'linear', label: 'Linear (deg 1)' },
                                    { id: 'quadratic', label: 'Quadratic (deg 2)' },
                                    { id: 'cubic', label: 'Cubic (deg 3)' },
                                    { id: 'exponential', label: 'Exponential (a·eᵇˣ)' },
                                ] as { id: RegressionModelType; label: string }[]
                            ).map((m) => (
                                <button
                                    key={m.id}
                                    type="button"
                                    aria-pressed={model === m.id}
                                    onClick={() => {
                                        setModel(m.id);
                                        emitToolSuccess({ slug: 'curve-fitting-calculator', action: 'calculate', label: m.label });
                                    }}
                                    className={`rounded-xl border px-3 py-2 text-xs font-semibold text-left transition-colors ${
                                        model === m.id
                                            ? 'bg-surface-dark text-white border-surface-dark'
                                            : 'bg-paper border-ink/[0.12] text-ink-secondary hover:border-cobalt/40'
                                    }`}
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Predict y at x */}
                    {activeFit && activeFit.ok && (
                        <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/60 p-3.5 space-y-2">
                            <label htmlFor="curve-predict-x" className="block text-xs font-semibold text-ink-secondary">
                                Evaluate fitted model at x =
                            </label>
                            <div className="flex items-center gap-3">
                                <input
                                    id="curve-predict-x"
                                    type="number"
                                    step="any"
                                    value={predictXInput}
                                    onChange={(e) => setPredictXInput(e.target.value)}
                                    className="w-28 rounded-lg border border-ink/[0.12] bg-paper px-3 py-1.5 font-mono text-sm text-ink"
                                />
                                <div className="font-mono text-sm font-bold text-cobalt tabular-nums">
                                    ŷ = {predictedY !== null ? formatMetric(predictedY, 4) : '—'}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Column: Equation, KPIs, Model Comparison, SVG Charts */}
                <div className="lg:col-span-7 space-y-4 min-w-0">
                    {!parsedData.ok ? (
                        <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-700">
                            {parsedData.error}
                        </div>
                    ) : !activeFit || !activeFit.ok ? (
                        <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-3 text-sm text-red-700">
                            {activeFit ? activeFit.error : 'Unable to fit model.'}
                        </div>
                    ) : (
                        <>
                            {/* Equation Card */}
                            <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/45 p-4 space-y-2">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="text-xs font-semibold text-cobalt uppercase tracking-wider">
                                            Fitted {model} equation (n = {activeFit.n})
                                        </div>
                                        <div className="font-mono text-base sm:text-xl font-bold text-ink mt-1 break-words">
                                            {activeFit.equationText}
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <StemCopyButton slug="curve-fitting-calculator" text={activeFit.equationText} label="Copy Eq" />
                                        <StemCopyButton slug="curve-fitting-calculator" text={activeFit.equationLatex} label="Copy LaTeX" />
                                    </div>
                                </div>
                                <p className="text-[11px] text-ink-muted">{activeFit.fitMethodNote}</p>
                            </div>

                            {/* KPI Metrics */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3">
                                    <div className="text-[11px] font-medium text-ink-muted">R²</div>
                                    <div className="font-mono text-lg font-bold text-emeraldBrand tabular-nums">
                                        {formatMetric(activeFit.rSquared, 5)}
                                    </div>
                                </div>
                                <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3">
                                    <div className="text-[11px] font-medium text-ink-muted">Adj. R²</div>
                                    <div className="font-mono text-lg font-bold text-ink tabular-nums">
                                        {activeFit.adjustedRSquared !== null
                                            ? formatMetric(activeFit.adjustedRSquared, 5)
                                            : '—'}
                                    </div>
                                </div>
                                <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3">
                                    <div className="text-[11px] font-medium text-ink-muted">RMSE</div>
                                    <div className="font-mono text-lg font-bold text-ink tabular-nums">
                                        {formatMetric(activeFit.rmse, 4)}
                                    </div>
                                </div>
                                <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/70 p-3">
                                    <div className="text-[11px] font-medium text-ink-muted">MAE</div>
                                    <div className="font-mono text-lg font-bold text-ink tabular-nums">
                                        {formatMetric(activeFit.mae, 4)}
                                    </div>
                                </div>
                            </div>

                            {/* SVG Scatter + Regression Curve */}
                            {scatterGeom && (
                                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-ink">
                                            Scatter plot &amp; fitted curve ({parsedData.yLabel} vs. {parsedData.xLabel})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleDownloadSvg}
                                            className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink"
                                        >
                                            <Download className="w-3 h-3 text-ink-muted" aria-hidden="true" />
                                            SVG
                                        </button>
                                    </div>

                                    <svg
                                        ref={svgRef}
                                        viewBox={`0 0 ${scatterGeom.W} ${scatterGeom.H}`}
                                        className="w-full h-auto max-w-full block"
                                        role="group"
                                        aria-label="Scatter plot and fitted regression curve"
                                    >
                                        <rect
                                            x={0}
                                            y={0}
                                            width={scatterGeom.W}
                                            height={scatterGeom.H}
                                            fill="#FFFFFF"
                                            rx={8}
                                        />
                                        {/* Gridlines */}
                                        {scatterGeom.yTicks.map((yt) => {
                                            const py = scatterGeom.mapY(yt);
                                            if (py < scatterGeom.pad.top || py > scatterGeom.pad.top + scatterGeom.plotH) {
                                                return null;
                                            }
                                            return (
                                                <g key={`y-${yt}`}>
                                                    <line
                                                        x1={scatterGeom.pad.left}
                                                        x2={scatterGeom.pad.left + scatterGeom.plotW}
                                                        y1={py}
                                                        y2={py}
                                                        stroke="#101114"
                                                        strokeOpacity={0.08}
                                                    />
                                                    <text
                                                        x={scatterGeom.pad.left - 8}
                                                        y={py + 4}
                                                        textAnchor="end"
                                                        fontSize={10}
                                                        fill="#5E626B"
                                                        fontFamily="monospace"
                                                    >
                                                        {formatMetric(yt, 2)}
                                                    </text>
                                                </g>
                                            );
                                        })}
                                        {scatterGeom.xTicks.map((xt) => {
                                            const px = scatterGeom.mapX(xt);
                                            if (px < scatterGeom.pad.left || px > scatterGeom.pad.left + scatterGeom.plotW) {
                                                return null;
                                            }
                                            return (
                                                <g key={`x-${xt}`}>
                                                    <line
                                                        x1={px}
                                                        x2={px}
                                                        y1={scatterGeom.pad.top}
                                                        y2={scatterGeom.pad.top + scatterGeom.plotH}
                                                        stroke="#101114"
                                                        strokeOpacity={0.08}
                                                    />
                                                    <text
                                                        x={px}
                                                        y={scatterGeom.pad.top + scatterGeom.plotH + 16}
                                                        textAnchor="middle"
                                                        fontSize={10}
                                                        fill="#5E626B"
                                                        fontFamily="monospace"
                                                    >
                                                        {formatMetric(xt, 2)}
                                                    </text>
                                                </g>
                                            );
                                        })}
                                        {/* Axes */}
                                        <rect
                                            x={scatterGeom.pad.left}
                                            y={scatterGeom.pad.top}
                                            width={scatterGeom.plotW}
                                            height={scatterGeom.plotH}
                                            fill="none"
                                            stroke="#101114"
                                            strokeOpacity={0.2}
                                        />
                                        {/* Curve */}
                                        <polyline
                                            fill="none"
                                            stroke="#3B5BDB"
                                            strokeWidth={2.5}
                                            points={scatterGeom.polyPoints}
                                        />
                                        {/* Data points */}
                                        {activeFit.residuals.map((pt, idx) => {
                                            const cx = scatterGeom.mapX(pt.x);
                                            const cy = scatterGeom.mapY(pt.y);
                                            const isActive = activeIdx === idx;
                                            return (
                                                <g
                                                    key={idx}
                                                    role="button"
                                                    tabIndex={0}
                                                    aria-pressed={pinnedIdx === idx}
                                                    aria-label={`Point ${idx + 1}: x = ${pt.x}, y = ${pt.y}, fitted = ${formatMetric(pt.yHat, 4)}, residual = ${formatMetric(pt.residual, 4)}`}
                                                    className="cursor-pointer focus:outline-none"
                                                    onMouseEnter={() => setHoveredIdx(idx)}
                                                    onMouseLeave={() => setHoveredIdx((c) => (c === idx ? null : c))}
                                                    onFocus={() => setHoveredIdx(idx)}
                                                    onBlur={() => setHoveredIdx((c) => (c === idx ? null : c))}
                                                    onClick={() => setPinnedIdx((c) => (c === idx ? null : idx))}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' || e.key === ' ') {
                                                            e.preventDefault();
                                                            setPinnedIdx((c) => (c === idx ? null : idx));
                                                        } else if (e.key === 'Escape') {
                                                            setPinnedIdx(null);
                                                            setHoveredIdx(null);
                                                        }
                                                    }}
                                                >
                                                    <circle cx={cx} cy={cy} r={14} fill="transparent" />
                                                    {isActive && (
                                                        <circle
                                                            cx={cx}
                                                            cy={cy}
                                                            r={9}
                                                            fill="none"
                                                            stroke="#3B5BDB"
                                                            strokeWidth={2}
                                                        />
                                                    )}
                                                    <circle
                                                        cx={cx}
                                                        cy={cy}
                                                        r={isActive ? 6 : 4.5}
                                                        fill="#0F9D68"
                                                        stroke="#FFFFFF"
                                                        strokeWidth={1.5}
                                                    />
                                                </g>
                                            );
                                        })}
                                        {/* Axis labels */}
                                        <text
                                            x={scatterGeom.pad.left + scatterGeom.plotW / 2}
                                            y={scatterGeom.H - 6}
                                            textAnchor="middle"
                                            fontSize={11}
                                            fill="#2B2D33"
                                            fontWeight={600}
                                        >
                                            {parsedData.xLabel}
                                        </text>
                                    </svg>

                                    {activeIdx !== null && activeFit.residuals[activeIdx] && (
                                        <div
                                            aria-live="polite"
                                            className="text-xs font-mono text-ink-secondary bg-surface-subtle/70 rounded-lg px-3 py-1.5"
                                        >
                                            Point #{activeIdx + 1}: x = {activeFit.residuals[activeIdx].x}, y ={' '}
                                            {activeFit.residuals[activeIdx].y}, ŷ ={' '}
                                            {formatMetric(activeFit.residuals[activeIdx].yHat, 4)}, residual ={' '}
                                            {formatMetric(activeFit.residuals[activeIdx].residual, 4)}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* SVG Residual Plot */}
                            {residualGeom && (
                                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-ink">
                                            Residual plot (e = y − ŷ)
                                        </span>
                                        <span className="text-[11px] font-mono text-ink-muted">
                                            Max |e| = {formatMetric(activeFit.bounds.maxAbsResidual, 4)}
                                        </span>
                                    </div>
                                    <svg
                                        viewBox={`0 0 ${residualGeom.W} ${residualGeom.H}`}
                                        className="w-full h-auto max-w-full block"
                                        role="img"
                                        aria-label="Residual plot showing error distance from zero"
                                    >
                                        <rect
                                            x={residualGeom.pad.left}
                                            y={residualGeom.pad.top}
                                            width={residualGeom.plotW}
                                            height={residualGeom.plotH}
                                            fill="#FAF8F5"
                                            stroke="#101114"
                                            strokeOpacity={0.16}
                                        />
                                        <line
                                            x1={residualGeom.pad.left}
                                            x2={residualGeom.pad.left + residualGeom.plotW}
                                            y1={residualGeom.zeroY}
                                            y2={residualGeom.zeroY}
                                            stroke="#101114"
                                            strokeDasharray="4 4"
                                            strokeOpacity={0.45}
                                        />
                                        <text
                                            x={residualGeom.pad.left - 8}
                                            y={residualGeom.zeroY + 4}
                                            textAnchor="end"
                                            fontSize={10}
                                            fill="#5E626B"
                                            fontFamily="monospace"
                                        >
                                            0
                                        </text>
                                        {activeFit.residuals.map((pt, idx) => {
                                            const cx = residualGeom.mapX(pt.x);
                                            const cy = residualGeom.mapY(pt.residual);
                                            return (
                                                <g key={idx}>
                                                    <line
                                                        x1={cx}
                                                        x2={cx}
                                                        y1={residualGeom.zeroY}
                                                        y2={cy}
                                                        stroke="#D97706"
                                                        strokeWidth={1.5}
                                                        strokeOpacity={0.75}
                                                    />
                                                    <circle
                                                        cx={cx}
                                                        cy={cy}
                                                        r={4}
                                                        fill="#D97706"
                                                        stroke="#FFFFFF"
                                                        strokeWidth={1.2}
                                                    />
                                                </g>
                                            );
                                        })}
                                    </svg>
                                </div>
                            )}

                            {/* Model Comparison Table */}
                            <div className="rounded-xl border border-ink/[0.09] bg-paper overflow-hidden">
                                <div className="px-4 py-2.5 bg-surface-subtle/70 border-b border-ink/[0.08] text-xs font-semibold text-ink">
                                    Model comparison (click any row to switch)
                                </div>
                                <div className="overflow-x-auto max-w-full">
                                    <table className="w-full text-left border-collapse text-xs tabular-nums">
                                        <thead>
                                            <tr className="border-b border-ink/[0.08] text-ink-muted">
                                                <th className="px-3.5 py-2 font-semibold">Model</th>
                                                <th className="px-3.5 py-2 font-semibold">R²</th>
                                                <th className="px-3.5 py-2 font-semibold">RMSE</th>
                                                <th className="px-3.5 py-2 font-semibold">Equation</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-ink/[0.06]">
                                            {modelComparisons.map((entry) => {
                                                const active = entry.model === model;
                                                return (
                                                    <tr
                                                        key={entry.model}
                                                        onClick={() => {
                                                            if (entry.result.ok) {
                                                                setModel(entry.model);
                                                                emitToolSuccess({ slug: 'curve-fitting-calculator', action: 'calculate', label: entry.label });
                                                            }
                                                        }}
                                                        className={`${
                                                            entry.result.ok
                                                                ? 'cursor-pointer hover:bg-surface-subtle/50'
                                                                : 'opacity-60'
                                                        } ${active ? 'bg-cobalt-soft/45 font-semibold' : ''}`}
                                                    >
                                                        <td className="px-3.5 py-2 whitespace-nowrap text-ink">
                                                            <button
                                                                type="button"
                                                                disabled={!entry.result.ok}
                                                                aria-pressed={active}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    if (entry.result.ok) {
                                                                        setModel(entry.model);
                                                                        emitToolSuccess({ slug: 'curve-fitting-calculator', action: 'calculate', label: entry.label });
                                                                    }
                                                                }}
                                                                className="text-left hover:text-cobalt focus:outline-none focus-visible:underline disabled:cursor-not-allowed"
                                                            >
                                                                {entry.label}
                                                            </button>
                                                        </td>
                                                        <td className="px-3.5 py-2 font-mono text-ink">
                                                            {entry.result.ok
                                                                ? formatMetric(entry.result.rSquared, 4)
                                                                : 'N/A'}
                                                        </td>
                                                        <td className="px-3.5 py-2 font-mono text-ink">
                                                            {entry.result.ok
                                                                ? formatMetric(entry.result.rmse, 4)
                                                                : 'N/A'}
                                                        </td>
                                                        <td className="px-3.5 py-2 font-mono text-ink-secondary truncate max-w-[240px]">
                                                            {entry.result.ok
                                                                ? entry.result.equationText
                                                                : entry.result.error}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
