'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Download, Loader2 } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import { buildStudyScheduleIcs, downloadIcsFile } from '@/lib/tools/ics';
import {
    addDaysToIsoDate,
    getTodayIsoLocal,
    normalizeStudyScheduleResult,
    validateFutureCalendarDate,
    type StudyFocusType,
} from '@/lib/tools/m4-normalize';
import { emitToolSuccess } from '@/lib/tools/upsell';

const PRESETS: {
    label: string;
    hoursPerDay: number;
    studyDaysPerWeek: number;
    daysOut: number;
    syllabus: string;
}[] = [
    {
        label: 'Sample: Calculus Finals',
        hoursPerDay: 2,
        studyDaysPerWeek: 5,
        daysOut: 14,
        syllabus:
            'Unit 1: Limits, continuity, and derivative rules (chain, product, quotient).\nUnit 2: Related rates, optimization, and curve sketching.\nUnit 3: Riemann sums, Fundamental Theorem of Calculus, and u-substitution.\nUnit 4: Full timed practice exam and error review.',
    },
    {
        label: 'Sample: Canvas Biology',
        hoursPerDay: 1.5,
        studyDaysPerWeek: 6,
        daysOut: 10,
        syllabus:
            'Module 1: Cell membranes, active vs passive transport, osmosis.\nModule 2: Enzymes, cellular respiration, and photosynthesis.\nModule 3: DNA replication, transcription, translation, and operons.\nModule 4: Cumulative Canvas practice quiz review.',
    },
];

const FOCUS_BADGE_CLASS: Record<StudyFocusType, string> = {
    learn: 'bg-cobalt-soft text-cobalt border-cobalt/25',
    practice: 'bg-emeraldBrand-soft text-emeraldBrand border-emeraldBrand/25',
    review: 'bg-amber-50 text-amber-800 border-amber-200',
};

export default function AiStudyScheduleGeneratorWidget() {
    const [todayIso, setTodayIso] = useState<string>('');
    const [syllabus, setSyllabus] = useState(PRESETS[0].syllabus);
    const [examDate, setExamDate] = useState<string>('');
    const examDateTouchedRef = useRef(false);
    const [hoursPerDayRaw, setHoursPerDayRaw] = useState<string>('2');
    const [studyDaysPerWeek, setStudyDaysPerWeek] = useState<number>(5);
    const [clientError, setClientError] = useState<string | null>(null);

    useEffect(() => {
        const localToday = getTodayIsoLocal();
        setTodayIso(localToday);
        setExamDate((prev) =>
            prev || examDateTouchedRef.current ? prev : addDaysToIsoDate(localToday, 14)
        );
    }, []);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run } = useAiTool<
        { syllabus: string; examDate: string; hoursPerDay: number; studyDaysPerWeek: number },
        Record<string, unknown>
    >('ai-study-schedule-generator');

    const normalized = useMemo(
        () => (data ? normalizeStudyScheduleResult(data, todayIso || undefined) : null),
        [data, todayIso]
    );

    const icsContent = useMemo(
        () => (normalized ? buildStudyScheduleIcs(normalized) : ''),
        [normalized]
    );

    const copyText = useMemo(() => {
        if (!normalized) return '';
        const lines: string[] = [
            `${normalized.examTitle} (${normalized.totalDays} days)`,
            normalized.strategySummary ? `\nStrategy: ${normalized.strategySummary}` : '',
            '',
            ...normalized.sessions.map(
                (s) =>
                    `Day ${s.dayNumber} (${s.dateIso}) [${s.focusType.toUpperCase()} · ${s.durationMinutes} min] — ${s.topic}\n` +
                    s.tasks.map((t) => `  - ${t}`).join('\n')
            ),
        ];
        return lines.filter((line) => line !== undefined).join('\n').trim();
    }, [normalized]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = syllabus.trim();
        if (!trimmed) {
            setClientError('Paste your syllabus topics or exam modules before generating a schedule.');
            return;
        }
        if (trimmed.length > 8000) {
            setClientError('Syllabus text exceeds the 8,000-character limit.');
            return;
        }
        const resolvedExamDate =
            !examDate && !examDateTouchedRef.current
                ? addDaysToIsoDate(getTodayIsoLocal(), 14)
                : examDate;
        const dateCheck = validateFutureCalendarDate(resolvedExamDate);
        if (!dateCheck.valid) {
            setClientError(dateCheck.message ?? 'Enter a valid upcoming exam date.');
            return;
        }
        const parsedHours = Number(hoursPerDayRaw);
        if (
            !hoursPerDayRaw.trim() ||
            !Number.isFinite(parsedHours) ||
            parsedHours < 0.5 ||
            parsedHours > 12
        ) {
            setClientError('Enter study hours per day between 0.5 and 12.');
            return;
        }
        const safeDaysPerWeek = Math.max(1, Math.min(7, Math.round(Number(studyDaysPerWeek) || 5)));

        setClientError(null);
        await run({
            syllabus: trimmed,
            examDate: resolvedExamDate.trim(),
            hoursPerDay: parsedHours,
            studyDaysPerWeek: safeDaysPerWeek,
        });
    };

    const handleDownloadIcs = () => {
        if (!icsContent || !normalized) return;
        const slug = normalized.examTitle
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'study-schedule';
        downloadIcsFile(`${slug}.ics`, icsContent);
        emitToolSuccess({ slug: 'ai-study-schedule-generator', action: 'export', label: `${slug}.ics` });
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setSyllabus(p.syllabus);
                        setHoursPerDayRaw(String(p.hoursPerDay));
                        setStudyDaysPerWeek(p.studyDaysPerWeek);
                        examDateTouchedRef.current = true;
                        setExamDate(addDaysToIsoDate(getTodayIsoLocal(), p.daysOut));
                        setClientError(null);
                    },
                }))}
            />

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="ssg-syllabus" className="text-sm font-semibold text-ink">
                            Syllabus modules or exam topics
                        </label>
                        <AiCharCounter value={syllabus} max={8000} />
                    </div>
                    <textarea
                        id="ssg-syllabus"
                        rows={4}
                        value={syllabus}
                        onChange={(e) => setSyllabus(e.target.value)}
                        placeholder="Paste your course syllabus, chapters, or Canvas module list..."
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="grid sm:grid-cols-4 gap-3 items-end">
                    <div className="space-y-1">
                        <label htmlFor="ssg-exam-date" className="block text-xs font-semibold text-ink-secondary">
                            Exam date
                        </label>
                        <input
                            id="ssg-exam-date"
                            type="date"
                            min={todayIso || undefined}
                            aria-busy={!todayIso}
                            aria-describedby="ssg-exam-date-hint"
                            value={examDate}
                            onChange={(e) => {
                                examDateTouchedRef.current = true;
                                setExamDate(e.target.value);
                            }}
                            className={`w-full rounded-xl border border-ink/[0.14] bg-paper px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt ${
                                !todayIso ? 'text-transparent' : 'text-ink'
                            }`}
                        />
                        <p id="ssg-exam-date-hint" className="sr-only">
                            Defaults to 14 days from today
                        </p>
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="ssg-hours" className="block text-xs font-semibold text-ink-secondary">
                            Hours / day (0.5–12)
                        </label>
                        <input
                            id="ssg-hours"
                            type="number"
                            min={0.5}
                            max={12}
                            step={0.5}
                            value={hoursPerDayRaw}
                            onChange={(e) => {
                                setHoursPerDayRaw(e.target.value);
                                setClientError(null);
                            }}
                            className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3 py-2 text-sm text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        />
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="ssg-days" className="block text-xs font-semibold text-ink-secondary">
                            Study days / week
                        </label>
                        <select
                            id="ssg-days"
                            value={studyDaysPerWeek}
                            onChange={(e) => setStudyDaysPerWeek(Number(e.target.value))}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                                <option key={d} value={d}>
                                    {d} {d === 1 ? 'day' : 'days'} / week
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="btn-dark px-4 py-2.5 text-sm disabled:opacity-60 justify-center"
                    >
                        {status === 'loading' ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Planning...</span>
                            </>
                        ) : (
                            <>
                                <Calendar className="w-4 h-4" aria-hidden="true" />
                                <span>Generate Study Schedule</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            {(clientError || (status === 'error' && error)) && (
                <AiErrorBanner
                    error={clientError ?? error ?? 'Unable to generate study schedule.'}
                    code={clientError ? 'CLIENT_VALIDATION' : errorCode}
                    retryAfterSeconds={retryAfterSeconds}
                />
            )}

            {status === 'success' && normalized && (
                <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/40 p-4 sm:p-5 space-y-4">
                    <AiResultHeader
                        toolId="ai-study-schedule-generator"
                        title={`${normalized.examTitle} (${normalized.totalDays} days)`}
                        model={model}
                        cached={cached}
                        copyText={copyText}
                        extraActions={
                            <button
                                type="button"
                                onClick={handleDownloadIcs}
                                className="inline-flex items-center gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-bright px-3.5 py-1.5 text-xs font-semibold transition-colors"
                            >
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Download .ics Calendar</span>
                            </button>
                        }
                    />

                    {normalized.strategySummary && (
                        <div className="rounded-xl border border-ink/[0.08] bg-paper p-3.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-1">
                                Pacing strategy
                            </p>
                            <p className="text-sm text-ink-secondary leading-relaxed">
                                {normalized.strategySummary}
                            </p>
                        </div>
                    )}

                    <div className="space-y-2.5">
                        {normalized.sessions.map((session, idx) => (
                            <div
                                key={`${session.dayNumber}-${session.dateIso}-${idx}`}
                                className="rounded-xl border border-ink/[0.09] bg-paper p-4 space-y-2"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-surface-subtle text-ink">
                                            Day {session.dayNumber} · {session.dateIso}
                                        </span>
                                        <span
                                            className={`text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full border ${FOCUS_BADGE_CLASS[session.focusType]}`}
                                        >
                                            {session.focusType}
                                        </span>
                                    </div>
                                    <span className="font-mono text-xs text-ink-muted tabular-nums">
                                        {session.durationMinutes} min
                                    </span>
                                </div>
                                <h4 className="font-display text-sm sm:text-base font-bold text-ink">
                                    {session.topic}
                                </h4>
                                {session.tasks.length > 0 && (
                                    <ul className="space-y-1 text-sm text-ink-secondary list-disc list-inside">
                                        {session.tasks.map((task, tIdx) => (
                                            <li key={tIdx}>{task}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
