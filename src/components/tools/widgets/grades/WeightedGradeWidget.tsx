'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
    SAMPLE_WEIGHTED_GROUPS,
    calculateWeightedGrade,
    type GpaScaleMode,
    type WeightedGroupInput,
} from '@/lib/tools/grades';
import { emitToolSuccess } from '@/lib/tools/upsell';

export default function WeightedGradeWidget() {
    const [groups, setGroups] = useState<WeightedGroupInput[]>(SAMPLE_WEIGHTED_GROUPS);
    const [normalizeWeights, setNormalizeWeights] = useState<boolean>(true);
    const [scale, setScale] = useState<GpaScaleMode>('plus-minus');
    const [openGroupIds, setOpenGroupIds] = useState<Record<string, boolean>>({
        'g-hw': true,
        'g-final': true,
    });
    const [numDrafts, setNumDrafts] = useState<Record<string, string>>({});

    const clearDraft = (key: string) => {
        setNumDrafts((prev) => {
            if (!(key in prev)) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    const result = useMemo(
        () => calculateWeightedGrade(groups, { normalizeWeights, scale }),
        [groups, normalizeWeights, scale]
    );

    const toggleExpand = (id: string) => {
        setOpenGroupIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const updateGroup = (id: string, patch: Partial<WeightedGroupInput>) => {
        setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
    };

    const addGroup = () => {
        const newId = `g-${Date.now()}`;
        setGroups((prev) => [
            ...prev,
            {
                id: newId,
                name: `Category ${prev.length + 1}`,
                weight: 10,
                dropLowest: 0,
                items: [{ id: `item-${Date.now()}`, name: 'Assignment 1', score: 90, maxPoints: 100 }],
            },
        ]);
        setOpenGroupIds((prev) => ({ ...prev, [newId]: true }));
        emitToolSuccess({ slug: 'weighted-grade-calculator', action: 'calculate', label: 'Add Assignment Group' });
    };

    const removeGroup = (id: string) => {
        setGroups((prev) => (prev.length > 1 ? prev.filter((g) => g.id !== id) : prev));
    };

    const addItem = (groupId: string) => {
        setGroups((prev) =>
            prev.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          items: [
                              ...g.items,
                              {
                                  id: `item-${Date.now()}-${g.items.length + 1}`,
                                  name: `Item ${g.items.length + 1}`,
                                  score: 90,
                                  maxPoints: 100,
                                  isWhatIf: false,
                              },
                          ],
                      }
                    : g
            )
        );
        emitToolSuccess({ slug: 'weighted-grade-calculator', action: 'calculate', label: 'Add assignment' });
    };

    const updateItem = (
        groupId: string,
        itemId: string,
        patch: Partial<WeightedGroupInput['items'][number]>
    ) => {
        setGroups((prev) =>
            prev.map((g) =>
                g.id === groupId
                    ? { ...g, items: g.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) }
                    : g
            )
        );
    };

    const removeItem = (groupId: string, itemId: string) => {
        setGroups((prev) =>
            prev.map((g) =>
                g.id === groupId ? { ...g, items: g.items.filter((it) => it.id !== itemId) } : g
            )
        );
    };

    const displayScore = normalizeWeights
        ? result.normalizedGrade
        : result.gradedWeight > 0
          ? result.unweightedTotalOutOf100
          : null;
    const baselineScore = result.baselineDisplayScore;

    return (
        <div className="space-y-5">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary cursor-pointer">
                        <input
                            type="checkbox"
                            checked={normalizeWeights}
                            onChange={(e) => {
                                setNormalizeWeights(e.target.checked);
                                emitToolSuccess({ slug: 'weighted-grade-calculator', action: 'calculate', label: 'Normalize weights' });
                            }}
                            className="rounded border-ink/25 text-cobalt focus:ring-cobalt"
                        />
                        <span>Normalize by graded weight</span>
                    </label>
                    <select
                        aria-label="Letter grade scale"
                        value={scale}
                        onChange={(e) => {
                            setScale(e.target.value as GpaScaleMode);
                            emitToolSuccess({ slug: 'weighted-grade-calculator', action: 'calculate', label: 'Grade scale' });
                        }}
                        className="appearance-none select-chevron rounded-lg border border-ink/[0.12] bg-paper pl-3 pr-8 py-1.5 text-xs font-medium text-ink"
                    >
                        <option value="plus-minus">+/- Letter Scale</option>
                        <option value="standard">Standard Letter Scale</option>
                    </select>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setGroups(SAMPLE_WEIGHTED_GROUPS);
                        setNormalizeWeights(true);
                        setOpenGroupIds({ 'g-hw': true, 'g-final': true });
                        setNumDrafts({});
                        emitToolSuccess({ slug: 'weighted-grade-calculator', action: 'calculate', label: 'Load Sample Canvas Syllabus' });
                    }}
                    className="btn-soft px-3.5 py-1.5 min-h-[36px] text-xs"
                >
                    <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                    <span>Load Sample Canvas Syllabus</span>
                </button>
            </div>

            {/* Grade KPI Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/50 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-cobalt">
                        Current Course Grade
                    </div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-1">
                        {displayScore !== null ? `${displayScore.toFixed(2)}%` : 'N/A'}
                    </div>
                    <div className="text-xs font-mono text-ink-muted mt-0.5">
                        Letter: <span className="font-semibold text-ink">{result.letterGrade}</span>
                    </div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/60 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Baseline (No What-If)
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                        {baselineScore !== null ? `${baselineScore.toFixed(2)}%` : 'N/A'}
                    </div>
                    <div className="text-xs font-mono text-ink-muted mt-0.5">
                        What-If delta:{' '}
                        <span className="font-semibold text-ink">
                            {result.whatIfDelta !== null
                                ? `${result.whatIfDelta >= 0 ? '+' : ''}${result.whatIfDelta.toFixed(2)}%`
                                : '0.00%'}
                        </span>
                    </div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Configured Weight
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                        {result.totalConfiguredWeight}%
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                        {result.weightStatus === 'exact-100'
                            ? 'Balanced at 100%'
                            : result.weightStatus === 'under-100'
                              ? 'Under 100% total'
                              : result.weightStatus === 'over-100'
                                ? 'Exceeds 100% total'
                                : 'No active weight'}
                    </div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Graded Weight
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                        {result.gradedWeight}%
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">Active syllabus share</div>
                </div>
            </div>

            {/* Assignment Groups */}
            <div className="space-y-3">
                {groups.map((group, gIdx) => {
                    const b = result.groups[gIdx];
                    const isOpen = Boolean(openGroupIds[group.id]);
                    const droppedSet = new Set(b?.droppedItemIds ?? []);

                    return (
                        <div key={group.id} className="rounded-2xl border border-ink/[0.09] bg-paper overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-subtle/60 px-3.5 py-2.5 border-b border-ink/[0.07]">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <button
                                        type="button"
                                        onClick={() => toggleExpand(group.id)}
                                        aria-expanded={isOpen}
                                        aria-label={`Toggle ${group.name} items`}
                                        className="p-1 rounded-md hover:bg-paper text-ink-muted hover:text-ink"
                                    >
                                        {isOpen ? (
                                            <ChevronDown className="w-4 h-4" aria-hidden="true" />
                                        ) : (
                                            <ChevronRight className="w-4 h-4" aria-hidden="true" />
                                        )}
                                    </button>
                                    <input
                                        type="text"
                                        aria-label={`Group ${gIdx + 1} name`}
                                        value={group.name}
                                        onChange={(e) => updateGroup(group.id, { name: e.target.value })}
                                        className="min-w-[140px] flex-1 max-w-xs rounded-lg border border-ink/[0.10] bg-paper px-2.5 py-1 text-sm font-semibold text-ink focus:outline-none focus-visible:border-cobalt"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                                        <span>Weight %</span>
                                        <input
                                            type="number"
                                            aria-label={`Group ${gIdx + 1} weight percent`}
                                            min={0}
                                            max={100}
                                            value={numDrafts[`gw-${group.id}`] ?? String(group.weight)}
                                            onChange={(e) => {
                                                const raw = e.target.value;
                                                setNumDrafts((prev) => ({ ...prev, [`gw-${group.id}`]: raw }));
                                                if (raw.trim() !== '') {
                                                    const parsed = Number(raw);
                                                    if (Number.isFinite(parsed)) {
                                                        updateGroup(group.id, {
                                                            weight: Math.max(0, parsed),
                                                        });
                                                    }
                                                }
                                            }}
                                            onBlur={() => clearDraft(`gw-${group.id}`)}
                                            className="w-16 rounded-lg border border-ink/[0.10] bg-paper px-2 py-1 text-xs font-mono tabular-nums text-ink"
                                        />
                                    </label>
                                    <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                                        <span>Drop lowest</span>
                                        <input
                                            type="number"
                                            aria-label={`Group ${gIdx + 1} drop lowest count`}
                                            min={0}
                                            max={10}
                                            value={numDrafts[`gd-${group.id}`] ?? String(group.dropLowest ?? 0)}
                                            onChange={(e) => {
                                                const raw = e.target.value;
                                                setNumDrafts((prev) => ({ ...prev, [`gd-${group.id}`]: raw }));
                                                if (raw.trim() !== '') {
                                                    const parsed = Number(raw);
                                                    if (Number.isFinite(parsed)) {
                                                        updateGroup(group.id, {
                                                            dropLowest: Math.max(0, Math.floor(parsed)),
                                                        });
                                                    }
                                                }
                                            }}
                                            onBlur={() => clearDraft(`gd-${group.id}`)}
                                            className="w-14 rounded-lg border border-ink/[0.10] bg-paper px-2 py-1 text-xs font-mono tabular-nums text-ink"
                                        />
                                    </label>
                                    <span className="font-mono text-xs font-semibold text-cobalt tabular-nums px-2">
                                        {b?.groupPercent !== null && b?.groupPercent !== undefined
                                            ? `${b.groupPercent.toFixed(1)}%`
                                            : 'Ungraded'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => removeGroup(group.id)}
                                        disabled={groups.length <= 1}
                                        aria-label={`Remove ${group.name || `group ${gIdx + 1}`}`}
                                        className="p-1.5 rounded-lg text-ink-muted hover:text-red-600 disabled:opacity-35"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>

                            {isOpen && (
                                <div className="p-3 space-y-2">
                                    <div className="relative max-w-full overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs min-w-[460px]">
                                            <thead>
                                                <tr className="text-ink-muted border-b border-ink/[0.07]">
                                                    <th scope="col" className="py-1.5 pr-2">
                                                        Assignment
                                                    </th>
                                                    <th scope="col" className="py-1.5 px-2 w-24">
                                                        Score
                                                    </th>
                                                    <th scope="col" className="py-1.5 px-2 w-24">
                                                        Out of
                                                    </th>
                                                    <th scope="col" className="py-1.5 px-2 w-24">
                                                        What-If
                                                    </th>
                                                    <th scope="col" aria-label="Delete assignment" className="py-1.5 pl-2 w-10 text-right" />
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-ink/[0.05]">
                                                {group.items.map((item, iIdx) => {
                                                    const isDropped = droppedSet.has(item.id);
                                                    return (
                                                        <tr key={item.id} className={isDropped ? 'opacity-55' : ''}>
                                                            <td className="py-1.5 pr-2">
                                                                <div className="flex items-center gap-1.5">
                                                                    <input
                                                                        type="text"
                                                                        aria-label={`Group ${gIdx + 1} assignment ${iIdx + 1} name`}
                                                                        value={item.name}
                                                                        onChange={(e) =>
                                                                            updateItem(group.id, item.id, {
                                                                                name: e.target.value,
                                                                            })
                                                                        }
                                                                        className="w-full rounded-lg border border-ink/[0.10] bg-paper px-2.5 py-1 text-xs text-ink"
                                                                    />
                                                                    {isDropped && (
                                                                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                                                            Dropped
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="py-1.5 px-2">
                                                                <input
                                                                    type="number"
                                                                    aria-label={`Group ${gIdx + 1} assignment ${iIdx + 1} earned points`}
                                                                    value={item.score ?? ''}
                                                                    placeholder="—"
                                                                    onChange={(e) =>
                                                                        updateItem(group.id, item.id, {
                                                                            score:
                                                                                e.target.value === ''
                                                                                    ? null
                                                                                    : Number(e.target.value),
                                                                        })
                                                                    }
                                                                    className="w-full rounded-lg border border-ink/[0.10] bg-paper px-2 py-1 text-xs font-mono tabular-nums"
                                                                />
                                                            </td>
                                                            <td className="py-1.5 px-2">
                                                                <input
                                                                    type="number"
                                                                    aria-label={`Group ${gIdx + 1} assignment ${iIdx + 1} max points`}
                                                                    min={1}
                                                                    value={numDrafts[`im-${item.id}`] ?? String(item.maxPoints)}
                                                                    onChange={(e) => {
                                                                        const raw = e.target.value;
                                                                        setNumDrafts((prev) => ({
                                                                            ...prev,
                                                                            [`im-${item.id}`]: raw,
                                                                        }));
                                                                        if (raw.trim() !== '') {
                                                                            const parsed = Number(raw);
                                                                            if (Number.isFinite(parsed)) {
                                                                                updateItem(group.id, item.id, {
                                                                                    maxPoints: Math.max(1, parsed),
                                                                                });
                                                                            }
                                                                        }
                                                                    }}
                                                                    onBlur={() => clearDraft(`im-${item.id}`)}
                                                                    className="w-full rounded-lg border border-ink/[0.10] bg-paper px-2 py-1 text-xs font-mono tabular-nums"
                                                                />
                                                            </td>
                                                            <td className="py-1.5 px-2">
                                                                <label className="inline-flex items-center gap-1.5 cursor-pointer text-ink-secondary">
                                                                    <input
                                                                        type="checkbox"
                                                                        aria-label={`Group ${gIdx + 1} assignment ${iIdx + 1} What-If toggle`}
                                                                        checked={Boolean(item.isWhatIf)}
                                                                        onChange={(e) => {
                                                                            updateItem(group.id, item.id, {
                                                                                isWhatIf: e.target.checked,
                                                                            });
                                                                            emitToolSuccess({ slug: 'weighted-grade-calculator', action: 'calculate', label: 'What-If' });
                                                                        }}
                                                                        className="rounded border-ink/25 text-cobalt"
                                                                    />
                                                                    <span>What-If</span>
                                                                </label>
                                                            </td>
                                                            <td className="py-1.5 pl-2 text-right">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeItem(group.id, item.id)}
                                                                    aria-label={`Remove ${item.name || `assignment ${iIdx + 1}`} from ${group.name || `group ${gIdx + 1}`}`}
                                                                    className="p-1 text-ink-muted hover:text-red-600"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => addItem(group.id)}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt hover:underline"
                                    >
                                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Add assignment to {group.name}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div>
                <button type="button" onClick={addGroup} className="btn-soft px-4 py-2 min-h-[38px] text-xs">
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Assignment Group</span>
                </button>
            </div>
        </div>
    );
}
