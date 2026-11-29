import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolPageShell from '@/components/tools/ToolPageShell';
import CanvasTabSwitchWidget from '@/components/tools/widgets/grades/CanvasTabSwitchWidget';
import { getToolBySlug } from '@/data/tools';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

const SLUG = 'canvas-tab-switch-test';
const PAGE_URL = 'https://www.examghost.com/tools/canvas-tab-switch-test';
const PAGE_TITLE = 'Canvas Tab Switch & Blur Event Test Sandbox | ExamGhost';
const PAGE_DESCRIPTION =
    'Test when a browser fires window.blur, visibilitychange, focusout, and copy/paste events in real time to understand how Canvas quiz activity logs work.';

const metaTool = getToolBySlug(SLUG);
export const metadata: Metadata = buildToolMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: (metaTool?.href ?? `/tools/${SLUG}`) as `/${string}`,
    keywords: metaTool?.keywords,
    ogAlt: 'ExamGhost Canvas Tab Switch & Blur Event Test',
});

const FAQS = [
    {
        q: 'What browser events trigger "Stopped viewing the Canvas quiz-taking page"?',
        a: 'Canvas Classic Quizzes and New Quizzes listen to standard browser focus and visibility APIs, specifically window.blur and document.visibilitychange when document.visibilityState becomes hidden. When either event fires, Canvas records a page_blurred entry with a timestamp.',
    },
    {
        q: 'Can Canvas see which other tab, URL, or desktop application I opened?',
        a: 'No. Because of the browser Same-Origin Policy, a webpage running inside one tab cannot read the URLs, page titles, or screen contents of other browser tabs or external desktop windows. Canvas only knows that its own tab lost focus and later regained focus.',
    },
    {
        q: 'Does clicking outside the browser or opening Split View fire window.blur?',
        a: 'Yes. Clicking on the browser address bar, another monitor, a desktop notification, or a split-screen window moves input focus away from the quiz document and fires window.blur even if the tab remains partially visible on screen.',
    },
    {
        q: 'Does Canvas log copy and paste events in standard quiz logs?',
        a: 'Standard DOM pages can attach copy and paste event listeners (as shown in this sandbox), though Canvas default quiz_submission_events logs focus on session_started, question_viewed, question_answered, page_blurred, and page_focused. Always follow your course syllabus rules for open-book vs closed-book assessments.',
    },
    {
        q: 'Does this sandbox send any telemetry data to a server?',
        a: 'No. Every event listener and counter in this sandbox runs locally inside your browser tab with zero network requests.',
    },
];

export default function CanvasTabSwitchTestPage() {
    const tool = getToolBySlug(SLUG);
    if (!tool) notFound();

    const relatedTools = tool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

    const relatedLinks = tool.relatedPlatformHrefs.map((href) => ({
        href,
        label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
    }));

    const jsonLd = buildToolPageJsonLd({
        url: PAGE_URL,
        name: tool.name,
        description: PAGE_DESCRIPTION,
        dateModified: tool.lastModified,
        featureList: [
            'Real-time window.blur and window.focus event counter and log',
            'document.visibilitychange and focusout telemetry inspection',
            'Interactive practice quiz area with copy and paste DOM event tracking',
            'One-click simulated tab-switch event sequence for quick testing',
        ],
        faqs: FAQS,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url: PAGE_URL },
        ],
    });

    return (
        <ToolPageShell
            tool={tool}
            jsonLd={jsonLd}
            h1="Canvas Tab Switch & Blur Event Test"
            aeoSummary="Watch standard browser DOM telemetry events (window.blur, window.focus, visibilitychange, focusout, copy, and paste) fire in real time inside a safe educational sandbox. Understand exactly what triggers page_blurred entries in Canvas quiz logs."
            widget={<CanvasTabSwitchWidget />}
            upsellProps={{
                hookBadge: 'Canvas quiz solver',
                heading: 'Answer Canvas quizzes right on the page without switching tabs',
                description:
                    'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Includes a built-in screenshot solver for charts and equations across Canvas, Blackboard, and Moodle (5 free solves/day, no card).',
            }}
            educationalProps={{
                howItWorksTitle: 'How browser focus telemetry works on Canvas quizzes',
                overviewParagraphs: [
                    'Students often wonder what Canvas actually records during an unproctored Canvas Classic or New Quiz, especially when an OS notification pops up, a laptop battery alert steals focus, or a user clicks the browser URL bar. Rather than guessing, you can test standard Web APIs directly in this sandbox.',
                    'Canvas relies on ordinary JavaScript listeners built into every modern browser: window.blur, window.focus, and document.visibilitychange. Whenever the quiz page loses focus, Canvas logs a page_blurred event labeled "Stopped viewing the Canvas quiz-taking page" in the instructor quiz log alongside the time elapsed until page_focused.',
                ],
                howItWorksSteps: [
                    {
                        title: 'Trigger real browser events',
                        detail: 'Switch to another tab, click outside the browser window, or press Simulate Blur / Tab-Switch Event above.',
                    },
                    {
                        title: 'Inspect the live telemetry log',
                        detail: 'See each DOM event name, timestamp, and its corresponding entry in Canvas quiz_submission_events.',
                    },
                    {
                        title: 'Read the full technical guides',
                        detail: 'Explore our deep dives on Canvas quiz logs and browser extension permissions linked below.',
                    },
                ],
                formulas: [
                    {
                        name: 'DOM Events Behind Canvas Quiz Logs',
                        expression:
                            'window.blur / visibilityState === "hidden"  ->  page_blurred\nwindow.focus / visibilityState === "visible" ->  page_focused',
                        explanation:
                            'Browsers emit blur and visibilitychange events solely for the active document. Under the Same-Origin Policy, the webpage cannot inspect other tabs, extensions, or desktop windows.',
                    },
                ],
                referenceTable: {
                    title: 'Common Actions vs Browser Telemetry Behavior',
                    caption: 'How everyday browser actions appear to standard webpage event listeners.',
                    headers: ['User Action', 'Fires window.blur?', 'Fires visibilitychange?', 'Visible to Webpage'],
                    rows: [
                        ['Switch to another browser tab', 'Yes', 'Yes (hidden)', 'page_blurred timestamp only (not tab URL)'],
                        ['Click desktop app or second monitor', 'Yes', 'Usually No (window still visible)', 'page_blurred timestamp only'],
                        ['Click browser address bar / DevTools', 'Yes', 'No', 'window.blur / focusout'],
                        ['OS notification popup steals focus', 'Sometimes (OS dependent)', 'No', 'Brief page_blurred + page_focused'],
                        ['Interact inside the active quiz page', 'No', 'No', 'question_viewed / question_answered'],
                    ],
                },
                lmsSteps: [
                    {
                        lmsName: 'Canvas Classic & New Quizzes',
                        steps: [
                            'Instructors with Quiz Log Auditing enabled see a chronological list of session_started, question_viewed, question_answered, page_blurred, and page_focused events.',
                            'Accidental clicks outside the browser viewport or brief system popups appear as short page_blurred intervals.',
                            'Always review your instructor syllabus policy on permitted study materials before starting a graded quiz.',
                        ],
                    },
                    {
                        lmsName: 'Same-Origin Policy Boundaries',
                        steps: [
                            'Standard LMS pages run inside the browser security sandbox and cannot call privileged chrome.* APIs.',
                            'Read our technical breakdown on Does Canvas Detect Browser Extensions? to understand what standard websites can and cannot query.',
                        ],
                    },
                ],
                workedExamples: [
                    {
                        title: 'Switching Tabs for 5 Seconds',
                        scenario: 'A student switches to a PDF notes tab during an open-book quiz and returns 5 seconds later.',
                        inputs: ['Action: Click another tab', 'Duration away: 5s', 'Action: Return to quiz tab'],
                        result: 'Logs visibilitychange: hidden + window.blur, then page_focused',
                        walkthrough:
                            'Canvas records page_blurred at t=0s and page_focused at t=5s. The log shows 5 seconds spent away from the quiz page, without any details about which tab was viewed.',
                    },
                    {
                        title: 'Clicking the Browser Address Bar',
                        scenario: 'A user clicks the URL bar without changing tabs.',
                        inputs: ['Action: Click browser omnibox', 'Tab visibility: Still visible'],
                        result: 'Fires window.blur without visibilitychange: hidden',
                        walkthrough:
                            'Even though the page remains visible on screen, input focus leaves the document viewport and triggers window.blur.',
                    },
                ],
                faqs: FAQS,
                relatedTools,
                relatedLinks,
                accuracyNote:
                    'Educational notice: This sandbox demonstrates standard W3C browser DOM events solely for technical understanding. Always follow your course syllabus and school academic integrity policies during graded exams.',
            }}
        />
    );
}
