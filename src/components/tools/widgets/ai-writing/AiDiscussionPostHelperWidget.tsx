'use client';

import React, { useMemo, useState } from 'react';
import { Loader2, MessageSquareText, RotateCcw } from 'lucide-react';
import {
    AiCharCounter,
    AiErrorBanner,
    AiPresetBar,
    AiResultHeader,
    useAiTool,
} from '@/components/tools/AiToolClient';
import type { DiscussionPostResult } from '@/lib/tools/openrouter';
import {
    formatDiscussionPostMarkdown,
    normalizeDiscussionPostResult,
} from '@/lib/tools/m5-normalize';

const MAX_PROMPT = 8000;
const MAX_COURSE_TOPIC = 200;
const MAX_COMBINED_JSON = 11500;
const MAX_PAYLOAD_BYTES = 15500;

type DiscussionMode = 'initial-post' | 'peer-reply';

const PRESETS: {
    label: string;
    mode: DiscussionMode;
    courseTopic: string;
    prompt: string;
}[] = [
    {
        label: 'Sample: Canvas Ethics Initial Post',
        mode: 'initial-post',
        courseTopic: 'TECH 310 — Technology & Society',
        prompt:
            'Prompt: After reading Chapter 6 on algorithmic hiring screening, argue whether companies should be legally required to publish annual bias audits for automated resume filters. Support your position with two concepts from this week’s assigned readings and propose one open question for classmates.',
    },
    {
        label: 'Sample: Sociology Peer Reply',
        mode: 'peer-reply',
        courseTopic: 'SOC 101 — Work & Organizations',
        prompt: `Discussion prompt: Respond constructively to one classmate by extending or contrasting their argument with a course concept.

Classmate post: "Remote work has completely equalized workplace opportunities because anyone with Wi-Fi can join meetings from anywhere. Commuting disappears and office politics stop affecting promotions."`,
    },
];

export default function AiDiscussionPostHelperWidget() {
    const [mode, setMode] = useState<DiscussionMode>('initial-post');
    const [courseTopic, setCourseTopic] = useState('');
    const [prompt, setPrompt] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);

    const { status, data, model, cached, error, errorCode, retryAfterSeconds, run, reset } = useAiTool<
        { prompt: string; mode: DiscussionMode; courseTopic?: string },
        DiscussionPostResult
    >('ai-discussion-post-helper');

    const normalized = useMemo(
        () => (data ? normalizeDiscussionPostResult(data) : null),
        [data]
    );

    const payloadPreview = useMemo(() => {
        const preview: { prompt: string; mode: DiscussionMode; courseTopic?: string } = {
            prompt,
            mode,
        };
        if (courseTopic.trim()) {
            preview.courseTopic = courseTopic;
        }
        return preview;
    }, [prompt, mode, courseTopic]);

    const { combinedPayloadChars, combinedPayloadBytes } = useMemo(() => {
        const serialized = JSON.stringify(payloadPreview);
        return {
            combinedPayloadChars: serialized.length,
            combinedPayloadBytes: new TextEncoder().encode(serialized).length,
        };
    }, [payloadPreview]);

    const overFieldLimit = prompt.length > MAX_PROMPT || courseTopic.length > MAX_COURSE_TOPIC;
    const overCombinedLimit = combinedPayloadChars > MAX_COMBINED_JSON;
    const overByteLimit = combinedPayloadBytes > MAX_PAYLOAD_BYTES;
    const canSubmit =
        status !== 'loading' &&
        Boolean(prompt.trim()) &&
        !overFieldLimit &&
        !overCombinedLimit &&
        !overByteLimit;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);

        if (!prompt.trim()) {
            setLocalError('Paste your discussion prompt or classmate post before generating an outline.');
            return;
        }
        if (overFieldLimit || overCombinedLimit || overByteLimit) {
            setLocalError('Your prompt or course topic exceeds the request size limit. Trim it and try again.');
            return;
        }

        const payload: { prompt: string; mode: DiscussionMode; courseTopic?: string } = {
            prompt: prompt.trim(),
            mode,
        };
        if (courseTopic.trim()) {
            payload.courseTopic = courseTopic.trim();
        }

        await run(payload);
    };

    const handleClear = () => {
        setCourseTopic('');
        setPrompt('');
        setLocalError(null);
        reset();
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    role="tablist"
                    aria-label="Discussion mode"
                    className="inline-flex flex-wrap rounded-full border border-ink/[0.12] bg-surface-subtle/70 p-1 gap-1"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'initial-post'}
                        onClick={() => setMode('initial-post')}
                        className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                            mode === 'initial-post'
                                ? 'bg-surface-dark text-white shadow-xs'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        Initial Post Outline
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'peer-reply'}
                        onClick={() => setMode('peer-reply')}
                        className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                            mode === 'peer-reply'
                                ? 'bg-surface-dark text-white shadow-xs'
                                : 'text-ink-secondary hover:text-ink'
                        }`}
                    >
                        Peer Reply Outline
                    </button>
                </div>
            </div>

            <AiPresetBar
                presets={PRESETS.map((p) => ({
                    label: p.label,
                    onSelect: () => {
                        setMode(p.mode);
                        setCourseTopic(p.courseTopic);
                        setPrompt(p.prompt);
                        setLocalError(null);
                    },
                }))}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="discussion-course" className="text-sm font-semibold text-ink">
                            Course or module topic (optional)
                        </label>
                        <AiCharCounter value={courseTopic} max={MAX_COURSE_TOPIC} />
                    </div>
                    <input
                        id="discussion-course"
                        type="text"
                        value={courseTopic}
                        onChange={(e) => {
                            setCourseTopic(e.target.value);
                            setLocalError(null);
                        }}
                        placeholder="e.g., HIST 202 — Progressive Era Reforms"
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20"
                    />
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <label htmlFor="discussion-prompt" className="text-sm font-semibold text-ink">
                            {mode === 'initial-post'
                                ? 'Paste the LMS discussion prompt'
                                : 'Paste the discussion prompt and your classmate’s post'}
                        </label>
                        <AiCharCounter value={prompt} max={MAX_PROMPT} />
                    </div>
                    <textarea
                        id="discussion-prompt"
                        value={prompt}
                        onChange={(e) => {
                            setPrompt(e.target.value);
                            setLocalError(null);
                        }}
                        rows={6}
                        placeholder={
                            mode === 'initial-post'
                                ? 'Paste your Canvas, Blackboard, or Moodle prompt and any word-count or citation notes...'
                                : 'Paste the instructor prompt along with the classmate post you want to respond to...'
                        }
                        className="w-full rounded-xl border border-ink/[0.12] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:border-cobalt focus-visible:ring-2 focus-visible:ring-cobalt/20 resize-y"
                    />
                </div>

                {(overCombinedLimit || overByteLimit) && (
                    <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                        Combined payload size ({combinedPayloadChars.toLocaleString('en-US')} chars,{' '}
                        {combinedPayloadBytes.toLocaleString('en-US')} UTF-8 bytes) exceeds the{' '}
                        {MAX_COMBINED_JSON.toLocaleString('en-US')} char /{' '}
                        {MAX_PAYLOAD_BYTES.toLocaleString('en-US')} byte request cap. Shorten your prompt slightly.
                    </p>
                )}

                {localError && <AiErrorBanner error={localError} />}
                {status === 'error' && error && (
                    <AiErrorBanner error={error} code={errorCode} retryAfterSeconds={retryAfterSeconds} />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-ink-muted">
                        Generates structured talking points and citation prompts so you can draft the post in your own voice.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {(courseTopic || prompt || normalized) && (
                            <button type="button" onClick={handleClear} className="btn-soft px-4 py-2 text-sm">
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Clear</span>
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className="btn-dark px-5 py-2.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {status === 'loading' ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                    <span>Outlining</span>
                                </>
                            ) : (
                                <>
                                    <MessageSquareText className="w-4 h-4" aria-hidden="true" />
                                    <span>Build discussion outline</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>

            <div aria-live="polite">
                {normalized && (
                    <div className="rounded-2xl border border-ink/[0.1] bg-surface-subtle/40 p-4 sm:p-5 space-y-4 animate-fade-in">
                        <AiResultHeader
                            toolId="ai-discussion-post-helper"
                            title="Discussion post outline"
                            model={model}
                            cached={cached}
                            copyText={formatDiscussionPostMarkdown(normalized)}
                            downloadFile={{
                                filename: 'discussion-post-outline.md',
                                content: formatDiscussionPostMarkdown(normalized),
                                mimeType: 'text/markdown;charset=utf-8',
                            }}
                        />

                        <p className="text-xs text-ink-secondary bg-paper border border-ink/[0.08] rounded-xl px-3.5 py-2.5">
                            Use these talking points and source prompts to write the response in your own words and cite your assigned course readings.
                        </p>

                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-1.5">
                                <h4 className="font-display text-sm font-bold text-ink">Core angle</h4>
                                <p className="text-sm text-ink-secondary leading-relaxed">{normalized.coreAngle}</p>
                            </div>
                            <div className="rounded-xl border border-cobalt/20 bg-cobalt-soft/45 p-4 space-y-1.5">
                                <h4 className="font-display text-sm font-bold text-cobalt">Thesis direction</h4>
                                <p className="text-sm text-ink-secondary leading-relaxed">{normalized.thesisOption}</p>
                            </div>
                        </div>

                        {normalized.talkingPoints.length > 0 && (
                            <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-3">
                                <h4 className="font-display text-sm font-bold text-ink">
                                    Talking points and evidence prompts
                                </h4>
                                <div className="space-y-2.5">
                                    {normalized.talkingPoints.map((tp, idx) => (
                                        <div
                                            key={`${tp.point}-${idx}`}
                                            className="rounded-lg border border-ink/[0.07] bg-surface-subtle/50 p-3 space-y-1"
                                        >
                                            <p className="text-sm font-semibold text-ink">
                                                {idx + 1}. {tp.point}
                                            </p>
                                            <p className="text-xs sm:text-sm text-ink-muted">
                                                Evidence to pull: {tp.evidencePrompt}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="grid md:grid-cols-2 gap-4">
                            {normalized.citationPrompts.length > 0 && (
                                <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                                    <h4 className="font-display text-sm font-bold text-ink">Citation prompts</h4>
                                    <ul className="space-y-1.5 list-disc list-inside text-sm text-ink-secondary">
                                        {normalized.citationPrompts.map((c, idx) => (
                                            <li key={`${c}-${idx}`}>{c}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {normalized.peerReplyQuestions.length > 0 && (
                                <div className="rounded-xl border border-ink/[0.08] bg-paper p-4 space-y-2">
                                    <h4 className="font-display text-sm font-bold text-ink">Peer reply questions</h4>
                                    <ul className="space-y-1.5 list-disc list-inside text-sm text-ink-secondary">
                                        {normalized.peerReplyQuestions.map((q, idx) => (
                                            <li key={`${q}-${idx}`}>{q}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>

                        <div className="rounded-xl border border-emeraldBrand/25 bg-emeraldBrand-soft/45 p-4">
                            <p className="text-xs font-semibold text-emeraldBrand mb-1">Rubric check reminder</p>
                            <p className="text-sm text-ink-secondary leading-relaxed">
                                {normalized.rubricCheckReminder}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
