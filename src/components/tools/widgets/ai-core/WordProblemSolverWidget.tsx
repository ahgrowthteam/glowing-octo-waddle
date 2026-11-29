'use client';

import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Loader2 } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import { normalizeWordProblemResult } from '@/lib/tools/m4-normalize';

type WordProblemSubject =
    | 'algebra'
    | 'calculus'
    | 'geometry'
    | 'statistics'
    | 'physics'
    | 'chemistry'
    | 'general';

const SUBJECT_OPTIONS: { value: WordProblemSubject; label: string }[] = [
    { value: 'algebra', label: 'Algebra' },
    { value: 'calculus', label: 'Calculus' },
    { value: 'geometry', label: 'Geometry' },
    { value: 'statistics', label: 'Statistics' },
    { value: 'physics', label: 'Physics' },
    { value: 'chemistry', label: 'Chemistry' },
    { value: 'general', label: 'General Math' },
];

const PRESETS: { label: string; subject: WordProblemSubject; problem: string }[] = [
    {
        label: 'Sample: Two Trains',
        subject: 'algebra',
        problem:
            'A train leaves Chicago at 9:00 AM traveling 60 mph. A second train leaves from the same station at 10:00 AM on a parallel track at 80 mph. At what time does the second train catch up to the first?',
    },
    {
        label: 'Sample: Optimization Fence',
        subject: 'calculus',
        problem:
            'A farmer has 240 meters of fencing to enclose a rectangular pasture along a straight river, so no fence is needed along the river side. Find the dimensions that maximize the enclosed area.',
    },
    {
        label: 'Sample: Projectile Motion',
        subject: 'physics',
        problem:
            'A ball is thrown straight upward from a 20 m rooftop with an initial velocity of 15 m/s. Using g = 9.8 m/s^2, find the maximum height above the ground and the total time before it hits the ground.',
    },
];

export default function WordProblemSolverWidget() {
    const [problem, setProblem] = useState(PRESETS[0].problem);
    const [subject, setSubject] = useState<WordProblemSubject>('algebra');
    const [showVerification, setShowVerification] = useState(true);
    const [clientError, setClientError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run } = useAiTool<
        { problem: string; subject: WordProblemSubject; showVerification: boolean },
        Record<string, unknown>
    >('word-problem-solver');

    const normalized = useMemo(() => (data ? normalizeWordProblemResult(data) : null), [data]);

    const copyText = useMemo(() => {
        if (!normalized) return '';
        const lines: string[] = [
            `Problem Type: ${normalized.problemType}`,
            '',
            'Given Values:',
            ...normalized.givenValues.map((g) => `- ${g}`),
            '',
            'Unknowns:',
            ...normalized.unknowns.map((u) => `- ${u}`),
            '',
            'Step-by-Step Solution:',
            ...normalized.steps.map(
                (s, i) => `${i + 1}. ${s.title}${s.equation ? `\n   Equation: ${s.equation}` : ''}\n   ${s.explanation}`
            ),
            '',
            `Final Answer: ${normalized.finalAnswer}`,
        ];
        if (normalized.verificationCheck) {
            lines.push('', `Verification Check: ${normalized.verificationCheck}`);
        }
        return lines.join('\n');
    }, [normalized]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = problem.trim();
        if (!trimmed) {
            setClientError('Paste or enter a word problem before submitting.');
            return;
        }
        if (trimmed.length > 8000) {
            setClientError('Word problem exceeds the 8,000-character limit. Shorten the prompt and try again.');
            return;
        }
        setClientError(null);
        await run({ problem: trimmed, subject, showVerification });
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setProblem(p.problem);
                        setSubject(p.subject);
                        setClientError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="wps-problem" className="text-sm font-semibold text-ink">
                            Word problem statement
                        </label>
                        <AiCharCounter value={problem} max={8000} />
                    </div>
                    <textarea
                        id="wps-problem"
                        rows={4}
                        value={problem}
                        onChange={(e) => setProblem(e.target.value)}
                        placeholder="Paste an algebra, calculus, physics, or chemistry word problem..."
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="space-y-1">
                            <label htmlFor="wps-subject" className="block text-xs font-semibold text-ink-secondary">
                                Subject
                            </label>
                            <select
                                id="wps-subject"
                                value={subject}
                                onChange={(e) => setSubject(e.target.value as WordProblemSubject)}
                                className="appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                            >
                                {SUBJECT_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <label className="inline-flex items-center gap-2 pt-4 text-sm text-ink-secondary cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={showVerification}
                                onChange={(e) => setShowVerification(e.target.checked)}
                                className="w-4 h-4 rounded border-ink/25 text-cobalt focus:ring-cobalt/30"
                            />
                            <span>Include verification check</span>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="btn-dark px-5 py-2.5 text-sm disabled:opacity-60"
                    >
                        {status === 'loading' ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Solving...</span>
                            </>
                        ) : (
                            <>
                                <Calculator className="w-4 h-4" aria-hidden="true" />
                                <span>Solve Word Problem</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            {(clientError || (status === 'error' && error)) && (
                <AiErrorBanner
                    error={clientError ?? error ?? 'Unable to solve this problem.'}
                    code={clientError ? 'CLIENT_VALIDATION' : errorCode}
                    retryAfterSeconds={retryAfterSeconds}
                />
            )}

            {status === 'success' && normalized && (
                <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/40 p-4 sm:p-5 space-y-4">
                    <AiResultHeader
                        toolId="word-problem-solver"
                        title={normalized.problemType}
                        model={model}
                        cached={cached}
                        copyText={copyText}
                        downloadFile={{
                            filename: 'word-problem-solution.txt',
                            content: copyText,
                            mimeType: 'text/plain;charset=utf-8',
                        }}
                    />

                    {(normalized.givenValues.length > 0 || normalized.unknowns.length > 0) && (
                        <div className="grid sm:grid-cols-2 gap-3">
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-3.5">
                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-2">
                                    Given values
                                </p>
                                {normalized.givenValues.length > 0 ? (
                                    <ul className="space-y-1 text-sm text-ink-secondary list-disc list-inside">
                                        {normalized.givenValues.map((val, i) => (
                                            <li key={i}>{val}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-ink-muted">Identified in step setup below.</p>
                                )}
                            </div>
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-3.5">
                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-2">
                                    Unknowns to find
                                </p>
                                {normalized.unknowns.length > 0 ? (
                                    <ul className="space-y-1 text-sm text-ink-secondary list-disc list-inside">
                                        {normalized.unknowns.map((val, i) => (
                                            <li key={i}>{val}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-ink-muted">Target quantity solved below.</p>
                                )}
                            </div>
                        </div>
                    )}

                    {normalized.steps.length > 0 && (
                        <div className="space-y-2.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                                Step-by-step setup &amp; work
                            </p>
                            <ol className="space-y-2.5">
                                {normalized.steps.map((step, idx) => (
                                    <li
                                        key={`${step.title}-${idx}`}
                                        className="rounded-xl border border-ink/[0.08] bg-paper p-3.5 space-y-1.5"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-surface-dark text-white font-mono text-xs font-semibold shrink-0">
                                                {idx + 1}
                                            </span>
                                            <span className="font-display font-bold text-sm text-ink">
                                                {step.title}
                                            </span>
                                        </div>
                                        {step.equation && (
                                            <div className="font-mono text-xs sm:text-sm bg-surface-subtle/80 border border-ink/[0.08] rounded-lg px-3 py-2 text-ink overflow-x-auto">
                                                {step.equation}
                                            </div>
                                        )}
                                        {step.explanation && (
                                            <p className="text-sm text-ink-secondary leading-relaxed">
                                                {step.explanation}
                                            </p>
                                        )}
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}

                    <div className="rounded-xl border border-emeraldBrand/25 bg-emeraldBrand-soft/60 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emeraldBrand mb-1">
                            Final answer
                        </p>
                        <p className="font-display text-base sm:text-lg font-bold text-ink">
                            {normalized.finalAnswer}
                        </p>
                    </div>

                    {normalized.verificationCheck && (
                        <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/50 p-3.5 flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-cobalt shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                                <p className="text-xs font-semibold text-cobalt uppercase tracking-wide mb-0.5">
                                    Verification check
                                </p>
                                <p className="text-sm text-ink-secondary leading-relaxed">
                                    {normalized.verificationCheck}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
