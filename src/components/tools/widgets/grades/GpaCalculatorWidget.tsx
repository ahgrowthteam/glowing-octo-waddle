'use client';

import React, { useMemo, useState } from 'react';
import { ClipboardPaste, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import {
    GPA_LETTER_OPTIONS,
    GPA_NON_CREDIT_OPTIONS,
    SAMPLE_CANVAS_PASTE,
    SAMPLE_GPA_COURSES,
    calculateGpa,
    parseCanvasGradesPaste,
    type GpaCourseInput,
    type GpaScaleMode,
} from '@/lib/tools/grades';
import { emitToolSuccess } from '@/lib/tools/upsell';

interface GpaCourseRow extends GpaCourseInput {
    creditsStr: string;
}

const toCourseRows = (items: GpaCourseInput[]): GpaCourseRow[] =>
    items.map((c) => ({ ...c, creditsStr: String(c.credits) }));

export default function GpaCalculatorWidget() {
    const [scale, setScale] = useState<GpaScaleMode>('plus-minus');
    const [priorGpaStr, setPriorGpaStr] = useState<string>('');
    const [priorCreditsStr, setPriorCreditsStr] = useState<string>('');
    const [courses, setCourses] = useState<GpaCourseRow[]>(() => toCourseRows(SAMPLE_GPA_COURSES));
    const [showPasteBox, setShowPasteBox] = useState<boolean>(false);
    const [pasteText, setPasteText] = useState<string>('');
    const [importMessage, setImportMessage] = useState<string | null>(null);

    const priorGpa = priorGpaStr.trim() === '' ? null : Number(priorGpaStr);
    const priorCredits = priorCreditsStr.trim() === '' ? null : Number(priorCreditsStr);

    const result = useMemo(
        () =>
            calculateGpa({
                courses,
                scale,
                priorGpa,
                priorCredits,
            }),
        [courses, scale, priorGpa, priorCredits]
    );

    const updateCourse = (id: string, patch: Partial<GpaCourseRow>) => {
        setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    };

    const addCourse = () => {
        setCourses((prev) => [
            ...prev,
            {
                id: `c-${Date.now()}-${prev.length + 1}`,
                name: `Course ${prev.length + 1}`,
                credits: 3,
                creditsStr: '3',
                grade: 'A',
            },
        ]);
        emitToolSuccess({ slug: 'gpa-calculator', action: 'calculate', label: 'Add Course' });
    };

    const removeCourse = (id: string) => {
        setCourses((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
    };

    const loadSampleSemester = () => {
        setScale('plus-minus');
        setPriorGpaStr('3.52');
        setPriorCreditsStr('45');
        setCourses(toCourseRows(SAMPLE_GPA_COURSES));
        setImportMessage('Loaded 5 sample semester courses with 45 prior credits.');
        emitToolSuccess({ slug: 'gpa-calculator', action: 'calculate', label: 'Load Sample Semester' });
    };

    const resetAll = () => {
        setPriorGpaStr('');
        setPriorCreditsStr('');
        setCourses([{ id: 'c1', name: 'Course 1', credits: 3, creditsStr: '3', grade: 'A' }]);
        setPasteText('');
        setImportMessage(null);
    };

    const handleCanvasImport = (overrideRaw?: string) => {
        const raw = overrideRaw ?? pasteText;
        const parsed = parseCanvasGradesPaste(raw, scale);
        if (parsed.courses.length === 0) {
            setImportMessage('No recognizable course or grade rows found. Try pasting tab-separated Canvas grade rows.');
            return;
        }
        const imported: GpaCourseRow[] = parsed.courses.map((row) => ({
            id: `${row.id}-${Date.now()}`,
            name: row.name,
            credits: row.credits,
            creditsStr: String(row.credits),
            grade: row.letterGrade,
            included: row.included,
        }));
        setCourses(imported);
        setImportMessage(
            `Imported ${imported.length} row${imported.length === 1 ? '' : 's'} from Canvas paste${
                parsed.ungradedCount > 0 ? ` (${parsed.ungradedCount} ungraded/N/A excluded from GPA)` : ''
            }.`
        );
        emitToolSuccess({ slug: 'gpa-calculator', action: 'calculate', label: 'Import Canvas Rows' });
    };

    const gradeSelectOptions = [...GPA_LETTER_OPTIONS, ...GPA_NON_CREDIT_OPTIONS];

    return (
        <div className="space-y-5">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-ink/[0.10] bg-surface-subtle p-1" role="group" aria-label="GPA grading scale">
                    {(
                        [
                            { id: 'plus-minus', label: '+/- 4.0 Scale' },
                            { id: 'standard', label: 'Standard 4.0' },
                        ] as const
                    ).map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            aria-pressed={scale === opt.id}
                            onClick={() => {
                                setScale(opt.id);
                                emitToolSuccess({ slug: 'gpa-calculator', action: 'calculate', label: opt.label });
                            }}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                scale === opt.id
                                    ? 'bg-paper text-ink shadow-xs border border-ink/[0.08]'
                                    : 'text-ink-muted hover:text-ink'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={loadSampleSemester}
                        className="btn-soft px-3.5 py-1.5 min-h-[36px] text-xs"
                    >
                        <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                        <span>Load Sample Semester</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowPasteBox((v) => !v)}
                        aria-expanded={showPasteBox}
                        className="inline-flex items-center gap-1.5 rounded-full border border-cobalt/30 bg-cobalt-soft/70 hover:bg-cobalt-soft px-3.5 py-1.5 min-h-[36px] text-xs font-semibold text-cobalt transition-colors"
                    >
                        <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Paste from Canvas Grades</span>
                    </button>
                    <button
                        type="button"
                        onClick={resetAll}
                        className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 min-h-[36px] text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reset</span>
                    </button>
                </div>
            </div>

            {/* Live KPI Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/60 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Semester GPA
                    </div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-1">
                        {result.semesterGpa.toFixed(2)}
                    </div>
                    <div className="text-xs text-ink-muted font-mono tabular-nums mt-0.5">
                        {result.semesterCredits} GPA credits
                    </div>
                </div>
                <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/50 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-cobalt">
                        Cumulative GPA
                    </div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums mt-1">
                        {result.cumulativeGpa.toFixed(2)}
                    </div>
                    <div className="text-xs text-ink-muted font-mono tabular-nums mt-0.5">
                        {result.cumulativeCredits} total credits
                    </div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Quality Points
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                        {result.semesterQualityPoints.toFixed(2)}
                    </div>
                    <div className="text-xs text-ink-muted font-mono tabular-nums mt-0.5">
                        Total: {result.cumulativeQualityPoints.toFixed(2)}
                    </div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Excluded Credits
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                        {result.excludedCredits}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">P / NP / CR / W / N/A</div>
                </div>
            </div>

            {/* Canvas Paste Importer */}
            {showPasteBox && (
                <div className="rounded-2xl border border-cobalt/25 bg-cobalt-soft/35 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="font-display text-sm font-bold text-ink">
                                Paste Canvas &ldquo;All Courses&rdquo; or Grades Table
                            </h3>
                            <p className="text-xs text-ink-muted">
                                Copy rows directly from Canvas Grades (supports tabs, percentages, letter grades, and N/A).
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setPasteText(SAMPLE_CANVAS_PASTE);
                                handleCanvasImport(SAMPLE_CANVAS_PASTE);
                            }}
                            className="btn-soft px-3 py-1.5 min-h-[34px] text-xs"
                        >
                            Load Canvas Sample
                        </button>
                    </div>
                    <label htmlFor="canvas-grades-paste" className="sr-only">
                        Paste Canvas grades text
                    </label>
                    <textarea
                        id="canvas-grades-paste"
                        rows={4}
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                        placeholder={'CHEM 105 - General Chemistry\tFall 2026\t4 cr\t91.4% (A-)'}
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-xs font-mono text-ink placeholder:text-ink-muted/70 focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleCanvasImport()}
                            className="btn-dark px-4 py-2 min-h-[38px] text-xs"
                        >
                            Import Canvas Rows
                        </button>
                        {importMessage && (
                            <span className="text-xs font-medium text-ink-secondary">{importMessage}</span>
                        )}
                    </div>
                </div>
            )}

            {!showPasteBox && importMessage && (
                <p className="text-xs font-medium text-emeraldBrand bg-emeraldBrand-soft/60 border border-emeraldBrand/20 rounded-xl px-3.5 py-2">
                    {importMessage}
                </p>
            )}

            {/* Prior Cumulative GPA */}
            <div className="grid sm:grid-cols-2 gap-3 rounded-xl border border-ink/[0.08] bg-surface-subtle/40 p-3.5">
                <div>
                    <label htmlFor="gpa-prior-gpa" className="block text-xs font-semibold text-ink-secondary mb-1">
                        Prior Cumulative GPA (optional, 0.00–4.00)
                    </label>
                    <input
                        id="gpa-prior-gpa"
                        name="priorGpa"
                        type="number"
                        min={0}
                        max={4}
                        step={0.01}
                        value={priorGpaStr}
                        onChange={(e) => setPriorGpaStr(e.target.value)}
                        placeholder="e.g. 3.50"
                        className="w-full rounded-lg border border-ink/[0.12] bg-paper px-3 py-2 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                    />
                </div>
                <div>
                    <label htmlFor="gpa-prior-credits" className="block text-xs font-semibold text-ink-secondary mb-1">
                        Prior Completed Credits (optional)
                    </label>
                    <input
                        id="gpa-prior-credits"
                        name="priorCredits"
                        type="number"
                        min={0}
                        max={300}
                        step={0.5}
                        value={priorCreditsStr}
                        onChange={(e) => setPriorCreditsStr(e.target.value)}
                        placeholder="e.g. 45"
                        className="w-full rounded-lg border border-ink/[0.12] bg-paper px-3 py-2 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                    />
                </div>
            </div>

            {result.warnings.length > 0 && (
                <div role="status" className="rounded-xl border border-amber-500/30 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                    {result.warnings.join(' ')}
                </div>
            )}

            {/* Course Rows Table */}
            <div className="relative max-w-full overflow-x-auto rounded-xl border border-ink/[0.09]">
                <table className="w-full text-left border-collapse text-sm min-w-[540px]">
                    <thead>
                        <tr className="bg-surface-subtle/75 border-b border-ink/[0.08] text-xs font-semibold text-ink-secondary">
                            <th scope="col" className="px-3 py-2.5">
                                Course Name
                            </th>
                            <th scope="col" className="px-3 py-2.5 w-24">
                                Credits
                            </th>
                            <th scope="col" className="px-3 py-2.5 w-32">
                                Grade
                            </th>
                            <th scope="col" className="px-3 py-2.5 w-24 text-right">
                                Points
                            </th>
                            <th scope="col" aria-label="Remove course" className="px-3 py-2.5 w-14 text-center" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/[0.07]">
                        {courses.map((course, idx) => {
                            const breakdown = result.rows[idx];
                            return (
                                <tr key={course.id} className="bg-paper">
                                    <td className="px-3 py-2">
                                        <input
                                            type="text"
                                            aria-label={`Course ${idx + 1} name`}
                                            value={course.name}
                                            onChange={(e) => updateCourse(course.id, { name: e.target.value })}
                                            className="w-full rounded-lg border border-ink/[0.10] bg-paper px-2.5 py-1.5 text-sm text-ink focus:outline-none focus-visible:border-cobalt"
                                        />
                                    </td>
                                    <td className="px-3 py-2">
                                        <input
                                            type="number"
                                            aria-label={`Course ${idx + 1} credits`}
                                            min={0}
                                            max={20}
                                            step={0.5}
                                            value={course.creditsStr}
                                            onChange={(e) => {
                                                const raw = e.target.value;
                                                const parsed =
                                                    raw.trim() === '' ? 0 : Math.max(0, Number(raw) || 0);
                                                updateCourse(course.id, {
                                                    creditsStr: raw,
                                                    credits: parsed,
                                                });
                                            }}
                                            onBlur={() => {
                                                const parsed = Number(course.creditsStr);
                                                if (
                                                    course.creditsStr.trim() === '' ||
                                                    !Number.isFinite(parsed) ||
                                                    parsed < 0
                                                ) {
                                                    updateCourse(course.id, {
                                                        creditsStr: String(course.credits),
                                                    });
                                                }
                                            }}
                                            className="w-full rounded-lg border border-ink/[0.10] bg-paper px-2.5 py-1.5 text-sm font-mono tabular-nums text-ink focus:outline-none focus-visible:border-cobalt"
                                        />
                                    </td>
                                    <td className="px-3 py-2">
                                        <select
                                            aria-label={`Course ${idx + 1} grade`}
                                            value={
                                                gradeSelectOptions.includes(course.grade as never)
                                                    ? course.grade
                                                    : breakdown?.normalizedGrade &&
                                                        gradeSelectOptions.includes(breakdown.normalizedGrade as never)
                                                      ? breakdown.normalizedGrade
                                                      : 'N/A'
                                            }
                                            onChange={(e) =>
                                                updateCourse(course.id, {
                                                    grade: e.target.value,
                                                    included: !GPA_NON_CREDIT_OPTIONS.includes(e.target.value as never),
                                                })
                                            }
                                            className="w-full appearance-none select-chevron rounded-lg border border-ink/[0.10] bg-paper pl-2.5 pr-8 py-1.5 text-sm font-mono text-ink focus:outline-none focus-visible:border-cobalt"
                                        >
                                            {gradeSelectOptions.map((g) => (
                                                <option key={g} value={g}>
                                                    {g}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="px-3 py-2 text-right font-mono tabular-nums text-xs text-ink-secondary">
                                        {breakdown?.includedInGpa && breakdown.gradePoints !== null
                                            ? `${breakdown.qualityPoints.toFixed(1)} (${breakdown.gradePoints.toFixed(1)})`
                                            : 'Excluded'}
                                    </td>
                                    <td className="px-3 py-2 text-center">
                                        <button
                                            type="button"
                                            onClick={() => removeCourse(course.id)}
                                            disabled={courses.length <= 1}
                                            aria-label={`Remove ${course.name || `course ${idx + 1}`}`}
                                            className="p-1.5 rounded-lg text-ink-muted hover:text-red-600 hover:bg-red-50 disabled:opacity-35 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div>
                <button
                    type="button"
                    onClick={addCourse}
                    className="btn-soft px-4 py-2 min-h-[38px] text-xs"
                >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Course</span>
                </button>
            </div>
        </div>
    );
}
