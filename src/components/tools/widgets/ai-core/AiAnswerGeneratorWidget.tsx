'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Loader2, Sparkles } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import { normalizeAiAnswerResult } from '@/lib/tools/m4-normalize';

type StudyLevel = 'high-school' | 'undergrad' | 'grad';
type AnswerMode = 'concise' | 'step-by-step';

const PRESETS: {
    label: string;
    subject: string;
    level: StudyLevel;
    mode: AnswerMode;
    question: string;
}[] = [
    {
        label: 'Sample: Enzyme Inhibition',
        subject: 'Biology',
        level: 'undergrad',
        mode: 'step-by-step',
        question:
            'Explain the difference between competitive and noncompetitive enzyme inhibition in cellular metabolism, including how each affects Km and Vmax.',
    },
    {
        label: 'Sample: Opportunity Cost',
        subject: 'Microeconomics',
        level: 'high-school',
        mode: 'step-by-step',
        question:
            'Why does the production possibilities frontier bow outward instead of forming a straight line, and how does that illustrate increasing opportunity cost?',
    },
    {
        label: 'Sample: TCP vs UDP',
        subject: 'Computer Science',
        level: 'undergrad',
        mode: 'concise',
        question:
            'Compare TCP and UDP transport protocols and explain why live video streaming typically favors UDP despite packet loss.',
    },
];

export default function AiAnswerGeneratorWidget() {
    const [question, setQuestion] = useState(PRESETS[0].question);
    const [subject, setSubject] = useState(PRESETS[0].subject);
    const [level, setLevel] = useState<StudyLevel>('undergrad');
    const [mode, setMode] = useState<AnswerMode>('step-by-step');
    const [clientError, setClientError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run } = useAiTool<
        { question: string; subject?: string; level: StudyLevel; mode: AnswerMode },
        Record<string, unknown>
    >('ai-answer-generator');

    const normalized = useMemo(() => (data ? normalizeAiAnswerResult(data) : null), [data]);

    const copyText = useMemo(() => {
        if (!normalized) return '';
        const lines: string[] = [
            `Direct Answer:\n${normalized.directAnswer}`,
            '',
            ...(normalized.keyTakeaway ? [`Key Takeaway: ${normalized.keyTakeaway}`, ''] : []),
            ...(normalized.reasoningSteps.length > 0
                ? [
                      'Reasoning Steps:',
                      ...normalized.reasoningSteps.map((s, i) => `${i + 1}. ${s}`),
                      '',
                  ]
                : []),
            ...(normalized.commonPitfall ? [`Common Pitfall: ${normalized.commonPitfall}`, ''] : []),
            ...(normalized.confidenceNote ? [`Verification Note: ${normalized.confidenceNote}`] : []),
        ];
        return lines.join('\n').trim();
    }, [normalized]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = question.trim();
        if (!trimmed) {
            setClientError('Paste a study question before submitting.');
            return;
        }
        if (trimmed.length > 8000) {
            setClientError('Question exceeds the 8,000-character limit.');
            return;
        }
        setClientError(null);
        await run({
            question: trimmed,
            subject: subject.trim().slice(0, 120) || undefined,
            level,
            mode,
        });
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setQuestion(p.question);
                        setSubject(p.subject);
                        setLevel(p.level);
                        setMode(p.mode);
                        setClientError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="aag-question" className="text-sm font-semibold text-ink">
                            Study question or homework prompt
                        </label>
                        <AiCharCounter value={question} max={8000} />
                    </div>
                    <textarea
                        id="aag-question"
                        rows={4}
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="Paste any study question, concept prompt, or short-answer question..."
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="grid sm:grid-cols-3 gap-3 items-end">
                    <div className="space-y-1">
                        <label htmlFor="aag-subject" className="block text-xs font-semibold text-ink-secondary">
                            Subject (optional)
                        </label>
                        <input
                            id="aag-subject"
                            type="text"
                            maxLength={120}
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder="e.g. Biology, Macroeconomics"
                            className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        />
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="aag-level" className="block text-xs font-semibold text-ink-secondary">
                            Course level
                        </label>
                        <select
                            id="aag-level"
                            value={level}
                            onChange={(e) => setLevel(e.target.value as StudyLevel)}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            <option value="high-school">High School / AP</option>
                            <option value="undergrad">Undergraduate</option>
                            <option value="grad">Graduate</option>
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="aag-mode" className="block text-xs font-semibold text-ink-secondary">
                            Detail mode
                        </label>
                        <select
                            id="aag-mode"
                            value={mode}
                            onChange={(e) => setMode(e.target.value as AnswerMode)}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            <option value="step-by-step">Step-by-step reasoning</option>
                            <option value="concise">Concise direct answer</option>
                        </select>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="btn-dark px-5 py-2.5 text-sm disabled:opacity-60"
                    >
                        {status === 'loading' ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Working...</span>
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-4 h-4" aria-hidden="true" />
                                <span>Generate Answer</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            {(clientError || (status === 'error' && error)) && (
                <AiErrorBanner
                    error={clientError ?? error ?? 'Unable to generate an answer right now.'}
                    code={clientError ? 'CLIENT_VALIDATION' : errorCode}
                    retryAfterSeconds={retryAfterSeconds}
                />
            )}

            {status === 'success' && normalized && (
                <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/40 p-4 sm:p-5 space-y-4">
                    <AiResultHeader
                        toolId="ai-answer-generator"
                        title="Structured Study Answer"
                        model={model}
                        cached={cached}
                        copyText={copyText}
                        downloadFile={{
                            filename: 'study-answer.txt',
                            content: copyText,
                            mimeType: 'text/plain;charset=utf-8',
                        }}
                    />

                    <div className="rounded-xl border border-emeraldBrand/25 bg-emeraldBrand-soft/55 p-4 space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emeraldBrand">
                            Direct answer
                        </p>
                        <p className="text-sm sm:text-[15.5px] font-medium text-ink leading-relaxed">
                            {normalized.directAnswer}
                        </p>
                    </div>

                    {normalized.keyTakeaway && (
                        <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/50 p-3.5 flex items-start gap-2.5">
                            <BookOpen className="w-4 h-4 text-cobalt shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                                <p className="text-xs font-semibold text-cobalt uppercase tracking-wide mb-0.5">
                                    Key takeaway
                                </p>
                                <p className="text-sm text-ink-secondary leading-relaxed">
                                    {normalized.keyTakeaway}
                                </p>
                            </div>
                        </div>
                    )}

                    {normalized.reasoningSteps.length > 0 && (
                        <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                                Reasoning steps
                            </p>
                            <ol className="space-y-2">
                                {normalized.reasoningSteps.map((step, idx) => (
                                    <li key={idx} className="flex items-start gap-2.5 text-sm text-ink-secondary leading-relaxed">
                                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-surface-dark text-white font-mono text-[11px] font-semibold shrink-0 mt-0.5">
                                            {idx + 1}
                                        </span>
                                        <span>{step}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-3">
                        {normalized.commonPitfall && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2">
                                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-900 mb-0.5">
                                        Common pitfall
                                    </p>
                                    <p className="text-sm text-ink-secondary leading-relaxed">
                                        {normalized.commonPitfall}
                                    </p>
                                </div>
                            </div>
                        )}
                        {normalized.confidenceNote && (
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-3.5">
                                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-0.5">
                                    Verification note
                                </p>
                                <p className="text-sm text-ink-secondary leading-relaxed">
                                    {normalized.confidenceNote}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
