'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, Eye, EyeOff, RotateCcw, Sparkles } from 'lucide-react';
import { DEMO_URL } from '@/components/home/config';
import { emitToolSuccess } from '@/lib/tools/upsell';

interface TelemetryEventEntry {
    id: string;
    timestamp: string;
    eventName: string;
    detail: string;
    canvasEquivalent: string;
    tone: 'neutral' | 'warn' | 'good';
}

function nowTimeLabel(): string {
    return new Date().toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}

export default function CanvasTabSwitchWidget() {
    const [isFocused, setIsFocused] = useState<boolean>(true);
    const [blurCount, setBlurCount] = useState<number>(0);
    const [visibilityHiddenCount, setVisibilityHiddenCount] = useState<number>(0);
    const [focusOutCount, setFocusOutCount] = useState<number>(0);
    const [clipboardCount, setClipboardCount] = useState<number>(0);
    const [practiceAnswer, setPracticeAnswer] = useState<string>('B');
    const [practiceNotes, setPracticeNotes] = useState<string>('');
    const [events, setEvents] = useState<TelemetryEventEntry[]>([
        {
            id: 'init-1',
            timestamp: 'Session start',
            eventName: 'session_started',
            detail: 'Sandbox active — listening for window.blur, focus, visibilitychange, focusout, copy, and paste.',
            canvasEquivalent: 'Canvas quiz_submission_events: session_started',
            tone: 'good',
        },
    ]);

    const pushEvent = useCallback(
        (
            eventName: string,
            detail: string,
            canvasEquivalent: string,
            tone: TelemetryEventEntry['tone']
        ) => {
            setEvents((prev) => [
                {
                    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    timestamp: nowTimeLabel(),
                    eventName,
                    detail,
                    canvasEquivalent,
                    tone,
                },
                ...prev.slice(0, 29),
            ]);
        },
        []
    );

    useEffect(() => {
        const handleWindowBlur = () => {
            setIsFocused(false);
            setBlurCount((c) => c + 1);
            pushEvent(
                'window.blur',
                'Browser window or tab lost active input focus.',
                'Canvas Quiz Log: page_blurred ("Stopped viewing the Canvas quiz-taking page")',
                'warn'
            );
        };

        const handleWindowFocus = () => {
            setIsFocused(true);
            pushEvent(
                'window.focus',
                'Browser tab regained active focus.',
                'Canvas Quiz Log: page_focused ("Resumed viewing the Canvas quiz-taking page")',
                'good'
            );
        };

        const handleVisibilityChange = () => {
            const state = document.visibilityState;
            if (state === 'hidden') {
                setIsFocused(false);
                setVisibilityHiddenCount((c) => c + 1);
                pushEvent(
                    'visibilitychange: hidden',
                    'Document visibilityState switched to hidden (tab switch or minimized window).',
                    'Canvas Quiz Log: page_blurred',
                    'warn'
                );
            } else {
                setIsFocused(true);
                pushEvent(
                    'visibilitychange: visible',
                    'Document visibilityState returned to visible.',
                    'Canvas Quiz Log: page_focused',
                    'good'
                );
            }
        };

        const handleFocusOut = (e: FocusEvent) => {
            if (!e.relatedTarget) {
                setFocusOutCount((c) => c + 1);
                pushEvent(
                    'focusout (null relatedTarget)',
                    'Focus moved outside the document viewport (for example, address bar or OS app).',
                    'Observed by DOM focusout listeners; Canvas relies primarily on window.blur / visibilitychange.',
                    'neutral'
                );
            }
        };

        const handleCopy = () => {
            setClipboardCount((c) => c + 1);
            pushEvent(
                'copy',
                'Clipboard copy event fired inside the sandbox.',
                'Not recorded in default Canvas quiz_submission_events.',
                'neutral'
            );
        };

        const handlePaste = () => {
            setClipboardCount((c) => c + 1);
            pushEvent(
                'paste',
                'Clipboard paste event fired inside the practice text box.',
                'Not recorded in default Canvas quiz_submission_events.',
                'neutral'
            );
        };

        window.addEventListener('blur', handleWindowBlur);
        window.addEventListener('focus', handleWindowFocus);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        document.addEventListener('focusout', handleFocusOut);
        document.addEventListener('copy', handleCopy);
        document.addEventListener('paste', handlePaste);

        return () => {
            window.removeEventListener('blur', handleWindowBlur);
            window.removeEventListener('focus', handleWindowFocus);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            document.removeEventListener('focusout', handleFocusOut);
            document.removeEventListener('copy', handleCopy);
            document.removeEventListener('paste', handlePaste);
        };
    }, [pushEvent]);

    const simulateTabSwitch = () => {
        setBlurCount((c) => c + 1);
        setVisibilityHiddenCount((c) => c + 1);
        setIsFocused(true);
        pushEvent(
            'simulated: visibilitychange (hidden -> visible)',
            'Simulated switching to another browser tab for 4 seconds and returning to the quiz.',
            'Canvas Quiz Log: page_blurred followed 4s later by page_focused',
            'warn'
        );
        emitToolSuccess({ slug: 'canvas-tab-switch-test', action: 'simulate', label: 'Simulate Blur / Tab-Switch Event' });
    };

    const clearLog = () => {
        setBlurCount(0);
        setVisibilityHiddenCount(0);
        setFocusOutCount(0);
        setClipboardCount(0);
        setIsFocused(true);
        setEvents([
            {
                id: `clear-${Date.now()}`,
                timestamp: nowTimeLabel(),
                eventName: 'log_cleared',
                detail: 'Telemetry log reset. Switch tabs, click outside the window, or copy text to inspect new events.',
                canvasEquivalent: 'Ready',
                tone: 'neutral',
            },
        ]);
    };

    return (
        <div className="space-y-5">
            {/* Live Status & Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                        isFocused
                            ? 'bg-emeraldBrand-soft border-emeraldBrand/25 text-emeraldBrand'
                            : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                    aria-live="polite"
                >
                    {isFocused ? (
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{isFocused ? 'Focused — Active Tab' : 'Tab / Window Focus Left'}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={simulateTabSwitch}
                        className="btn-soft px-3.5 py-1.5 min-h-[36px] text-xs"
                    >
                        <Sparkles className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                        <span>Simulate Blur / Tab-Switch Event</span>
                    </button>
                    <button
                        type="button"
                        onClick={clearLog}
                        className="inline-flex items-center gap-1 rounded-full border border-ink/[0.12] bg-paper hover:bg-surface-subtle px-3 py-1.5 min-h-[36px] text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Clear Log</span>
                    </button>
                </div>
            </div>

            {/* Event Counters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/60 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        window.blur
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">{blurCount}</div>
                    <div className="text-[11px] text-ink-muted mt-0.5">Maps to page_blurred</div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/60 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        visibilitychange
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                        {visibilityHiddenCount}
                    </div>
                    <div className="text-[11px] text-ink-muted mt-0.5">Hidden state transitions</div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        focusout
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">{focusOutCount}</div>
                    <div className="text-[11px] text-ink-muted mt-0.5">Viewport focus exits</div>
                </div>
                <div className="rounded-xl border border-ink/[0.09] bg-paper p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        copy / paste
                    </div>
                    <div className="font-display text-2xl font-bold text-ink tabular-nums mt-1">{clipboardCount}</div>
                    <div className="text-[11px] text-ink-muted mt-0.5">DOM clipboard events</div>
                </div>
            </div>

            {/* Sample Practice Quiz Area */}
            <div className="grid lg:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-ink/[0.09] bg-surface-subtle/40 p-4 space-y-3">
                    <div className="text-xs font-semibold uppercase tracking-wider text-cobalt">
                        Interactive Practice Quiz Area
                    </div>
                    <p className="text-sm font-medium text-ink">
                        Sample Question: Which browser DOM API notifies a webpage when you switch to a different browser tab?
                    </p>
                    <div className="space-y-1.5 text-xs">
                        {[
                            { id: 'A', label: 'A. navigator.clipboard.readText()' },
                            { id: 'B', label: 'B. document.visibilityState / visibilitychange & window.blur' },
                            { id: 'C', label: 'C. chrome.management.getAll()' },
                        ].map((opt) => (
                            <label
                                key={opt.id}
                                className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                                    practiceAnswer === opt.id
                                        ? 'border-cobalt/40 bg-cobalt-soft/60 text-ink font-medium'
                                        : 'border-ink/[0.09] bg-paper text-ink-secondary'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="sandboxPracticeQ"
                                    value={opt.id}
                                    checked={practiceAnswer === opt.id}
                                    onChange={() => {
                                        setPracticeAnswer(opt.id);
                                        pushEvent(
                                            'question_answered',
                                            `Selected option ${opt.id} inside practice quiz.`,
                                            'Canvas Quiz Log: question_answered',
                                            'neutral'
                                        );
                                        emitToolSuccess({ slug: 'canvas-tab-switch-test', action: 'simulate', label: 'Practice quiz' });
                                    }}
                                    className="text-cobalt"
                                />
                                <span>{opt.label}</span>
                            </label>
                        ))}
                    </div>
                    <div>
                        <label htmlFor="sandbox-clipboard-test" className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Try copying or pasting text here to watch clipboard DOM events:
                        </label>
                        <input
                            id="sandbox-clipboard-test"
                            type="text"
                            value={practiceNotes}
                            onChange={(e) => setPracticeNotes(e.target.value)}
                            placeholder="Paste or copy text here to test clipboard listeners"
                            className="w-full rounded-lg border border-ink/[0.12] bg-paper px-3 py-2 text-xs text-ink"
                        />
                    </div>
                </div>

                {/* Live Telemetry Event Log */}
                <div className="rounded-2xl border border-ink/[0.09] bg-paper p-4 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                            <Activity className="w-3.5 h-3.5 text-cobalt" aria-hidden="true" />
                            <span>Live Browser Telemetry Log</span>
                        </span>
                        <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                            {events.length} event{events.length === 1 ? '' : 's'}
                        </span>
                    </div>
                    <ul className="space-y-2 max-h-64 overflow-y-auto pr-1" aria-live="polite">
                        {events.map((ev) => (
                            <li
                                key={ev.id}
                                className="rounded-xl border border-ink/[0.08] bg-surface-subtle/50 px-3 py-2 text-xs"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span
                                        className={`font-mono font-semibold ${
                                            ev.tone === 'warn'
                                                ? 'text-amber-700'
                                                : ev.tone === 'good'
                                                  ? 'text-emeraldBrand'
                                                  : 'text-cobalt'
                                        }`}
                                    >
                                        {ev.eventName}
                                    </span>
                                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                                        {ev.timestamp}
                                    </span>
                                </div>
                                <p className="text-ink-secondary mt-0.5">{ev.detail}</p>
                                <p className="text-[11px] font-mono text-ink-muted mt-0.5">{ev.canvasEquivalent}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Deep-Dive Reading & Demo Links */}
            <div className="rounded-xl border border-ink/[0.09] bg-surface-subtle/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ink-secondary font-medium">
                    Want the full technical breakdown of Canvas quiz logs and Chrome extension permissions?
                </span>
                <div className="flex flex-wrap items-center gap-3 font-semibold text-cobalt">
                    <Link href="/blog/canvas-quiz-log-explained-what-professors-see" className="hover:underline">
                        What professors see in Canvas logs
                    </Link>
                    <Link href="/blog/does-canvas-detect-extensions-2026" className="hover:underline">
                        Browser extension permissions guide
                    </Link>
                    <Link href="/canvas-lms-quiz-solver" className="hover:underline">
                        Canvas LMS study workflow
                    </Link>
                    <Link href={DEMO_URL} className="hover:underline">
                        Try free Canvas demo
                    </Link>
                </div>
            </div>
        </div>
    );
}
