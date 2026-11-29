'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Loader2, RotateCcw, XCircle } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import { normalizeQuizResult } from '@/lib/tools/m4-normalize';
import { emitToolSuccess } from '@/lib/tools/upsell';

type QuizDifficulty = 'easy' | 'medium' | 'hard';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const PRESETS: {
    label: string;
    difficulty: QuizDifficulty;
    questionCount: number;
    sourceText: string;
}[] = [
    {
        label: 'Sample: Economics Equilibrium',
        difficulty: 'medium',
        questionCount: 4,
        sourceText:
            'In a competitive market, equilibrium occurs where quantity demanded equals quantity supplied. A binding price ceiling set below equilibrium creates a persistent shortage, whereas a binding price floor set above equilibrium creates a surplus. Both binding controls reduce total surplus and create deadweight loss.',
    },
    {
        label: 'Sample: Neurobiology Synapses',
        difficulty: 'hard',
        questionCount: 5,
        sourceText:
            'Action potentials propagate along myelinated axons via saltatory conduction between nodes of Ranvier. When depolarization reaches the axon terminal, voltage-gated calcium channels open, triggering synaptic vesicle exocytosis. Excitatory neurotransmitters like glutamate open sodium channels (EPSP), whereas GABA opens chloride channels (IPSP).',
    },
];

export default function AiQuizGeneratorWidget() {
    const [sourceText, setSourceText] = useState(PRESETS[0].sourceText);
    const [questionCount, setQuestionCount] = useState<number>(4);
    const [difficulty, setDifficulty] = useState<QuizDifficulty>('medium');
    const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
    const [submittedQuiz, setSubmittedQuiz] = useState(false);
    const [clientError, setClientError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run } = useAiTool<
        { sourceText: string; questionCount: number; difficulty: QuizDifficulty },
        Record<string, unknown>
    >('ai-quiz-generator');

    const normalized = useMemo(() => (data ? normalizeQuizResult(data) : null), [data]);

    const scoreSummary = useMemo(() => {
        if (!normalized || normalized.questions.length === 0) {
            return { answered: 0, correct: 0, total: 0 };
        }
        let answered = 0;
        let correct = 0;
        normalized.questions.forEach((q, idx) => {
            if (typeof selectedAnswers[idx] === 'number') {
                answered += 1;
                if (selectedAnswers[idx] === q.correctIndex) correct += 1;
            }
        });
        return { answered, correct, total: normalized.questions.length };
    }, [normalized, selectedAnswers]);

    const exportText = useMemo(() => {
        if (!normalized) return '';
        const lines: string[] = [`# ${normalized.title}`, ''];
        normalized.questions.forEach((q, idx) => {
            lines.push(`${idx + 1}. ${q.question}`);
            q.options.forEach((opt, oIdx) => {
                lines.push(`   ${LETTERS[oIdx] ?? String(oIdx + 1)}. ${opt}`);
            });
            lines.push('');
        });
        lines.push('--- Answer Key ---');
        normalized.questions.forEach((q, idx) => {
            const letter = LETTERS[q.correctIndex] ?? String(q.correctIndex + 1);
            lines.push(
                `${idx + 1}. ${letter}${q.explanation ? ` — ${q.explanation}` : ''}`
            );
        });
        return lines.join('\n').trim();
    }, [normalized]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = sourceText.trim();
        if (!trimmed) {
            setClientError('Paste study notes or reading excerpts before generating a quiz.');
            return;
        }
        if (trimmed.length > 8000) {
            setClientError('Source text exceeds the 8,000-character limit.');
            return;
        }
        setClientError(null);
        setSelectedAnswers({});
        setSubmittedQuiz(false);
        await run({
            sourceText: trimmed,
            questionCount: Math.max(3, Math.min(10, Math.round(Number(questionCount) || 5))),
            difficulty,
        });
    };

    const handleSelectOption = (qIdx: number, optIdx: number) => {
        setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
    };

    return (
        <div className="space-y-5">
            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setSourceText(p.sourceText);
                        setDifficulty(p.difficulty);
                        setQuestionCount(p.questionCount);
                        setClientError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="aqg-source" className="text-sm font-semibold text-ink">
                            Study notes or textbook passage
                        </label>
                        <AiCharCounter value={sourceText} max={8000} />
                    </div>
                    <textarea
                        id="aqg-source"
                        rows={4}
                        value={sourceText}
                        onChange={(e) => setSourceText(e.target.value)}
                        placeholder="Paste notes, lecture slides, or a reading passage to turn into MCQs..."
                        className="w-full rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                    />
                </div>

                <div className="grid sm:grid-cols-3 gap-3 items-end">
                    <div className="space-y-1">
                        <label htmlFor="aqg-count" className="block text-xs font-semibold text-ink-secondary">
                            Questions (3–10)
                        </label>
                        <select
                            id="aqg-count"
                            value={questionCount}
                            onChange={(e) => setQuestionCount(Number(e.target.value))}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                                <option key={n} value={n}>
                                    {n} questions
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="aqg-difficulty" className="block text-xs font-semibold text-ink-secondary">
                            Difficulty
                        </label>
                        <select
                            id="aqg-difficulty"
                            value={difficulty}
                            onChange={(e) => setDifficulty(e.target.value as QuizDifficulty)}
                            className="w-full appearance-none select-chevron rounded-xl border border-ink/[0.14] bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 focus:border-cobalt"
                        >
                            <option value="easy">Easy (recall)</option>
                            <option value="medium">Medium (application)</option>
                            <option value="hard">Hard (synthesis)</option>
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="btn-dark px-5 py-2.5 text-sm disabled:opacity-60 justify-center"
                    >
                        {status === 'loading' ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                <span>Creating quiz...</span>
                            </>
                        ) : (
                            <>
                                <HelpCircle className="w-4 h-4" aria-hidden="true" />
                                <span>Generate Practice Quiz</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            {(clientError || (status === 'error' && error)) && (
                <AiErrorBanner
                    error={clientError ?? error ?? 'Unable to generate quiz right now.'}
                    code={clientError ? 'CLIENT_VALIDATION' : errorCode}
                    retryAfterSeconds={retryAfterSeconds}
                />
            )}

            {status === 'success' && normalized && (
                <div className="rounded-2xl border border-ink/[0.10] bg-surface-subtle/40 p-4 sm:p-5 space-y-4">
                    <AiResultHeader
                        toolId="ai-quiz-generator"
                        title={normalized.title}
                        model={model}
                        cached={cached}
                        copyText={exportText}
                        downloadFile={{
                            filename: 'practice-quiz-and-key.txt',
                            content: exportText,
                            mimeType: 'text/plain;charset=utf-8',
                        }}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-paper px-4 py-3">
                        <div className="text-sm text-ink-secondary">
                            {submittedQuiz ? (
                                <span className="font-semibold text-ink">
                                    Score: {scoreSummary.correct} / {scoreSummary.total} (
                                    {scoreSummary.total > 0
                                        ? Math.round((scoreSummary.correct / scoreSummary.total) * 100)
                                        : 0}
                                    %)
                                </span>
                            ) : (
                                <span>
                                    Answered {scoreSummary.answered} of {scoreSummary.total} questions
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {!submittedQuiz ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSubmittedQuiz(true);
                                        emitToolSuccess({ slug: 'ai-quiz-generator', action: 'calculate', label: 'Grade All Answers' });
                                    }}
                                    className="rounded-full bg-cobalt text-white px-4 py-1.5 text-xs font-semibold hover:bg-cobalt-bright transition-colors"
                                >
                                    Grade All Answers
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedAnswers({});
                                        setSubmittedQuiz(false);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-paper transition-colors"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Retake Quiz</span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="space-y-3">
                        {normalized.questions.map((q, qIdx) => {
                            const picked = selectedAnswers[qIdx];
                            const showFeedback = submittedQuiz || typeof picked === 'number';
                            const isCorrect = picked === q.correctIndex;

                            return (
                                <div
                                    key={`${q.id}-${qIdx}`}
                                    className="rounded-xl border border-ink/[0.09] bg-paper p-4 space-y-3"
                                >
                                    <p className="font-display text-sm sm:text-[15px] font-bold text-ink">
                                        {qIdx + 1}. {q.question}
                                    </p>

                                    <div role="group" aria-label={`Question ${qIdx + 1} options`} className="grid gap-2">
                                        {q.options.map((opt, oIdx) => {
                                            const letter = LETTERS[oIdx] ?? String(oIdx + 1);
                                            const isPicked = picked === oIdx;
                                            const isAnswer = q.correctIndex === oIdx;

                                            let stateStyle =
                                                'border-ink/[0.12] bg-surface-subtle/40 hover:bg-surface-subtle text-ink';
                                            if (showFeedback) {
                                                if (isAnswer) {
                                                    stateStyle =
                                                        'border-emeraldBrand/40 bg-emeraldBrand-soft/70 text-ink font-medium';
                                                } else if (isPicked && !isAnswer) {
                                                    stateStyle =
                                                        'border-red-300 bg-red-50 text-red-900';
                                                }
                                            } else if (isPicked) {
                                                stateStyle =
                                                    'border-cobalt bg-cobalt-soft/60 text-ink font-medium';
                                            }

                                            return (
                                                <button
                                                    key={oIdx}
                                                    type="button"
                                                    aria-pressed={isPicked}
                                                    onClick={() => handleSelectOption(qIdx, oIdx)}
                                                    className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 transition-colors ${stateStyle}`}
                                                >
                                                    <span className="flex items-start gap-2.5 min-w-0">
                                                        <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-paper border border-ink/[0.10] shrink-0">
                                                            {letter}
                                                        </span>
                                                        <span className="min-w-0">
                                                            {opt}
                                                            {showFeedback && (
                                                                <span className="sr-only">
                                                                    {isAnswer
                                                                        ? ' (Correct answer)'
                                                                        : isPicked
                                                                          ? ' (Incorrect)'
                                                                          : ''}
                                                                </span>
                                                            )}
                                                        </span>
                                                    </span>
                                                    {showFeedback && isAnswer && (
                                                        <CheckCircle2
                                                            className="w-4 h-4 text-emeraldBrand shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                    {showFeedback && isPicked && !isAnswer && (
                                                        <XCircle
                                                            className="w-4 h-4 text-red-600 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {showFeedback && q.explanation && (
                                        <div
                                            className={`rounded-lg px-3 py-2 text-xs sm:text-sm leading-relaxed ${
                                                isCorrect
                                                    ? 'bg-emeraldBrand-soft/50 text-ink-secondary'
                                                    : 'bg-cobalt-soft/45 text-ink-secondary'
                                            }`}
                                        >
                                            <span className="font-semibold text-ink">Explanation: </span>
                                            {q.explanation}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
