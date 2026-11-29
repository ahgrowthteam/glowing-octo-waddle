import type {
    DiscussionPostResult,
    EssayOutlineResult,
    FeynmanResult,
    LabReportResult,
    RubricCheckerResult,
    ThesisResult,
} from '@/lib/tools/openrouter';

export function asText(value: unknown, fallback = ''): string {
    if (typeof value === 'string') {
        const trimmed = value.trim();
        return trimmed || fallback;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
    }
    return fallback;
}

export function asStringList(value: unknown, fallback: string[] = []): string[] {
    if (Array.isArray(value)) {
        const items: string[] = [];
        for (const entry of value) {
            if (typeof entry === 'string') {
                const trimmed = entry.trim();
                if (trimmed) items.push(trimmed);
            } else if (typeof entry === 'number' && Number.isFinite(entry)) {
                items.push(String(entry));
            } else if (entry && typeof entry === 'object') {
                const rec = entry as Record<string, unknown>;
                const candidate = asText(rec.text ?? rec.label ?? rec.point ?? rec.title ?? rec.item);
                if (candidate) items.push(candidate);
            }
        }
        return items.length > 0 ? items : fallback;
    }
    if (typeof value === 'string') {
        const split = value
            .split(/\r?\n|•/)
            .map((line) => line.replace(/^[-*]\s*/, '').trim())
            .filter(Boolean);
        return split.length > 0 ? split : fallback;
    }
    return fallback;
}

export function asFiniteNumber(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
        const parsed = Number(value.trim());
        if (Number.isFinite(parsed)) return parsed;
    }
    return null;
}

function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};
}

// 1. AI Rubric Checker
export function normalizeRubricCheckerResult(raw: unknown): RubricCheckerResult {
    const obj = asRecord(raw);
    const rawChecks = Array.isArray(obj.criteriaChecks) ? obj.criteriaChecks : [];

    const criteriaChecks: RubricCheckerResult['criteriaChecks'] = rawChecks
        .map((entry, idx) => {
            if (typeof entry === 'string') {
                return {
                    criterion: entry.trim() || `Criterion ${idx + 1}`,
                    status: 'partial' as const,
                    evidenceFound: 'No specific evidence quoted.',
                    gapAction: 'Compare this criterion directly against your paragraph claims.',
                };
            }
            const rec = asRecord(entry);
            const rawStatus = asText(rec.status)
                .toLowerCase()
                .replace(/[-_]+/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            let status: 'met' | 'partial' | 'missing' = 'partial';
            if (
                rawStatus === 'missing' ||
                rawStatus === 'none' ||
                rawStatus === 'no' ||
                /\bincomplete\b/.test(rawStatus) ||
                /\b(?:not|non|un)\s*(?:complete|completed|met|satisfied|present|addressed)\b/.test(rawStatus) ||
                /\bunmet\b/.test(rawStatus) ||
                rawStatus.includes('missing') ||
                rawStatus.includes('absent')
            ) {
                status = 'missing';
            } else if (
                rawStatus === 'partial' ||
                rawStatus.includes('partial') ||
                rawStatus.includes('partially') ||
                rawStatus.includes('needs') ||
                /\bneed\b/.test(rawStatus) ||
                /\bgap\b/.test(rawStatus) ||
                rawStatus.includes('weak') ||
                rawStatus.includes('in progress') ||
                rawStatus.includes('developing')
            ) {
                status = 'partial';
            } else if (
                rawStatus === 'met' ||
                rawStatus === 'full' ||
                rawStatus === 'fully met' ||
                rawStatus === 'yes' ||
                rawStatus === 'present' ||
                rawStatus === 'satisfied' ||
                /\bcomplete\b/.test(rawStatus) ||
                /\bcompleted\b/.test(rawStatus) ||
                /\bsatisfied\b/.test(rawStatus) ||
                rawStatus === 'pass' ||
                rawStatus === 'passed'
            ) {
                status = 'met';
            }

            return {
                criterion: asText(rec.criterion, `Criterion ${idx + 1}`),
                status,
                evidenceFound: asText(rec.evidenceFound, 'No matching evidence noted in this draft.'),
                gapAction: asText(rec.gapAction, 'Verify how this requirement is addressed before submitting.'),
            };
        })
        .filter((c) => Boolean(c.criterion));

    return {
        overallSummary: asText(
            obj.overallSummary,
            'Review each rubric criterion below to confirm every requirement has supporting evidence.'
        ),
        criteriaChecks,
        topPriorities: asStringList(obj.topPriorities),
    };
}

export function formatRubricChecklistMarkdown(data: RubricCheckerResult): string {
    const counts = data.criteriaChecks.reduce(
        (acc, item) => {
            acc[item.status] += 1;
            return acc;
        },
        { met: 0, partial: 0, missing: 0 }
    );
    const lines: string[] = [
        '# Rubric Gap Checklist',
        '',
        data.overallSummary,
        '',
        `Status counts: ${counts.met} Met | ${counts.partial} Partial | ${counts.missing} Missing`,
        '',
        '## Criteria Checks',
    ];
    for (const item of data.criteriaChecks) {
        lines.push(`- [${item.status.toUpperCase()}] ${item.criterion}`);
        lines.push(`  - Evidence found: ${item.evidenceFound}`);
        lines.push(`  - Next action: ${item.gapAction}`);
    }
    if (data.topPriorities.length > 0) {
        lines.push('', '## Top Revision Priorities');
        data.topPriorities.forEach((p, idx) => lines.push(`${idx + 1}. ${p}`));
    }
    return lines.join('\n');
}

// 2. AI Feynman Explainer
export function normalizeFeynmanResult(
    raw: unknown,
    mode: 'eli5' | 'teach-back'
): FeynmanResult {
    const obj = asRecord(raw);
    const rawJargon = Array.isArray(obj.jargonTranslated) ? obj.jargonTranslated : [];

    const jargonTranslated: FeynmanResult['jargonTranslated'] = rawJargon
        .map((entry) => {
            if (typeof entry === 'string') {
                const trimmedEntry = entry.trim();
                if (!trimmedEntry) return null;
                const idx = trimmedEntry.indexOf(':');
                if (idx !== -1) {
                    const term = trimmedEntry.slice(0, idx).trim();
                    const plainMeaning = trimmedEntry.slice(idx + 1).trim();
                    if (!term) return null;
                    return {
                        term,
                        plainMeaning: plainMeaning || 'Plain-language definition needed.',
                    };
                }
                return { term: trimmedEntry, plainMeaning: 'Plain-language definition needed.' };
            }
            const rec = asRecord(entry);
            const term = asText(rec.term ?? rec.word ?? rec.concept);
            const plainMeaning = asText(rec.plainMeaning ?? rec.meaning ?? rec.definition);
            return term ? { term, plainMeaning: plainMeaning || 'Plain-language summary.' } : null;
        })
        .filter((item): item is { term: string; plainMeaning: string } => item !== null);

    const parsedScore = asFiniteNumber(obj.scoreOutOf100);
    const scoreOutOf100 =
        mode === 'teach-back' && parsedScore !== null
            ? Math.max(0, Math.min(100, Math.round(parsedScore)))
            : undefined;

    return {
        conceptTitle: asText(obj.conceptTitle, 'Concept Breakdown'),
        simpleExplanation: asText(
            obj.simpleExplanation,
            'Break the idea into smaller cause-and-effect steps in everyday language.'
        ),
        analogy: asText(obj.analogy, 'Think of a familiar everyday process that follows the same rule.'),
        jargonTranslated,
        knowledgeGaps: asStringList(obj.knowledgeGaps),
        ...(scoreOutOf100 !== undefined ? { scoreOutOf100 } : {}),
        nextStepPrompt: asText(
            obj.nextStepPrompt,
            'Try explaining the concept aloud or in writing without technical terms.'
        ),
    };
}

export function formatFeynmanMarkdown(data: FeynmanResult): string {
    const lines: string[] = [`# ${data.conceptTitle}`];
    if (typeof data.scoreOutOf100 === 'number') {
        lines.push('', `Teach-Back Clarity Score: ${data.scoreOutOf100}/100`);
    }
    lines.push('', '## Plain-English Explanation', data.simpleExplanation);
    lines.push('', '## Everyday Analogy', data.analogy);
    if (data.jargonTranslated.length > 0) {
        lines.push('', '## Jargon Translated');
        for (const j of data.jargonTranslated) {
            lines.push(`- **${j.term}**: ${j.plainMeaning}`);
        }
    }
    if (data.knowledgeGaps.length > 0) {
        lines.push('', '## Knowledge Gaps & Missing Links');
        for (const g of data.knowledgeGaps) lines.push(`- ${g}`);
    }
    lines.push('', '## Next Step', data.nextStepPrompt);
    return lines.join('\n');
}

// 3. AI Lab Report Helper
export function normalizeLabReportResult(raw: unknown): LabReportResult {
    const obj = asRecord(raw);
    const imrad = asRecord(obj.imradScaffold);

    return {
        title: asText(obj.title, 'Lab Report IMRaD Scaffold'),
        imradScaffold: {
            introduction: asStringList(imrad.introduction, [
                'State the experiment purpose, background theory, and your pre-lab hypothesis.',
            ]),
            methodsChecklist: asStringList(imrad.methodsChecklist, [
                'List apparatus tolerances, reagents, and step-by-step measurement procedure.',
            ]),
            resultsSummary: asText(
                imrad.resultsSummary,
                'Summarize only your recorded measurements, units, and observed trends.'
            ),
            discussionPoints: asStringList(imrad.discussionPoints, [
                'Evaluate whether your observed results support or contradict your hypothesis.',
            ]),
        },
        uncertaintyChecks: asStringList(obj.uncertaintyChecks),
        missingDataWarnings: asStringList(obj.missingDataWarnings),
    };
}

export function formatLabReportMarkdown(data: LabReportResult): string {
    const lines: string[] = [`# ${data.title}`, ''];
    if (data.missingDataWarnings.length > 0) {
        lines.push('## Missing Data or Unit Warnings');
        data.missingDataWarnings.forEach((w) => lines.push(`- ${w}`));
        lines.push('');
    }
    lines.push('## I — Introduction');
    data.imradScaffold.introduction.forEach((i) => lines.push(`- ${i}`));
    lines.push('', '## M — Methods Checklist');
    data.imradScaffold.methodsChecklist.forEach((m) => lines.push(`- ${m}`));
    lines.push('', '## R — Results Summary (From User Data)', data.imradScaffold.resultsSummary);
    lines.push('', '## D — Discussion Points');
    data.imradScaffold.discussionPoints.forEach((d) => lines.push(`- ${d}`));
    if (data.uncertaintyChecks.length > 0) {
        lines.push('', '## Uncertainty & Error-Propagation Checks');
        data.uncertaintyChecks.forEach((u) => lines.push(`- ${u}`));
    }
    return lines.join('\n');
}

// 4. AI Discussion Post Helper
export function normalizeDiscussionPostResult(raw: unknown): DiscussionPostResult {
    const obj = asRecord(raw);
    const rawPoints = Array.isArray(obj.talkingPoints) ? obj.talkingPoints : [];

    const talkingPoints: DiscussionPostResult['talkingPoints'] = rawPoints
        .map((entry, idx) => {
            if (typeof entry === 'string') {
                return {
                    point: entry.trim() || `Talking point ${idx + 1}`,
                    evidencePrompt: 'Connect this claim to a page or concept from your assigned reading.',
                };
            }
            const rec = asRecord(entry);
            const point = asText(rec.point ?? rec.claim ?? rec.title);
            const evidencePrompt = asText(
                rec.evidencePrompt ?? rec.evidence ?? rec.support,
                'Cite a specific example or quote from your course materials.'
            );
            return point ? { point, evidencePrompt } : null;
        })
        .filter((tp): tp is { point: string; evidencePrompt: string } => tp !== null);

    return {
        coreAngle: asText(obj.coreAngle, 'Focus your response on one clear, evidence-backed takeaway.'),
        thesisOption: asText(obj.thesisOption, 'State a direct position that answers every part of the prompt.'),
        talkingPoints,
        citationPrompts: asStringList(obj.citationPrompts),
        peerReplyQuestions: asStringList(obj.peerReplyQuestions),
        rubricCheckReminder: asText(
            obj.rubricCheckReminder,
            'Verify word count, source citations, and reply requirements before posting.'
        ),
    };
}

export function formatDiscussionPostMarkdown(data: DiscussionPostResult): string {
    const lines: string[] = [
        '# Discussion Post Outline',
        '',
        '## Core Angle',
        data.coreAngle,
        '',
        '## Thesis Direction',
        data.thesisOption,
        '',
        '## Talking Points & Evidence Prompts',
    ];
    data.talkingPoints.forEach((tp, idx) => {
        lines.push(`${idx + 1}. **${tp.point}**`);
        lines.push(`   - Evidence to pull: ${tp.evidencePrompt}`);
    });
    if (data.citationPrompts.length > 0) {
        lines.push('', '## Citation & Reading Prompts');
        data.citationPrompts.forEach((c) => lines.push(`- ${c}`));
    }
    if (data.peerReplyQuestions.length > 0) {
        lines.push('', '## Follow-Up Questions for Classmates');
        data.peerReplyQuestions.forEach((q) => lines.push(`- ${q}`));
    }
    lines.push('', '## Rubric Check Reminder', data.rubricCheckReminder);
    return lines.join('\n');
}

// 5. Thesis Statement Generator
export function normalizeThesisResult(raw: unknown): ThesisResult {
    const obj = asRecord(raw);
    const rawVariants = Array.isArray(obj.variants) ? obj.variants : [];

    const variants: ThesisResult['variants'] = rawVariants
        .map((entry, idx) => {
            if (typeof entry === 'string') {
                const thesis = entry.trim();
                if (!thesis) return null;
                return {
                    label: `Thesis Option ${idx + 1}`,
                    thesis,
                    whyItWorks: 'Establishes a focused academic claim you can defend with course evidence.',
                    roadmapClauses: [],
                };
            }
            const rec = asRecord(entry);
            const thesis = asText(rec.thesis ?? rec.statement);
            if (!thesis) return null;
            return {
                label: asText(rec.label, `Thesis Option ${idx + 1}`),
                thesis,
                whyItWorks: asText(
                    rec.whyItWorks,
                    'Frames a specific, debatable claim suited for an academic essay.'
                ),
                roadmapClauses: asStringList(rec.roadmapClauses),
            };
        })
        .filter((v): v is ThesisResult['variants'][number] => v !== null);

    return { variants };
}

export function formatThesisMarkdown(data: ThesisResult): string {
    const lines: string[] = ['# Academic Thesis Options', ''];
    data.variants.forEach((v, idx) => {
        lines.push(`## ${idx + 1}. ${v.label}`);
        lines.push(v.thesis);
        lines.push(`Why it works: ${v.whyItWorks}`);
        if (v.roadmapClauses.length > 0) {
            lines.push(`Roadmap clauses: ${v.roadmapClauses.join(' | ')}`);
        }
        lines.push('');
    });
    return lines.join('\n');
}

// 6. Essay Outline Generator
export function normalizeEssayOutlineResult(raw: unknown): EssayOutlineResult {
    const obj = asRecord(raw);
    const rawSections = Array.isArray(obj.sections) ? obj.sections : [];
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

    const sections: EssayOutlineResult['sections'] = rawSections
        .map((entry, idx) => {
            if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
                return null;
            }
            const rec = entry as Record<string, unknown>;
            const heading = asText(rec.heading ?? rec.title);
            if (!heading) return null;
            const rawWords = asFiniteNumber(rec.targetWords);
            const targetWords = rawWords !== null ? Math.max(0, Math.round(rawWords)) : 200;
            const numeralRaw = asText(rec.numeral, romans[idx] ?? String(idx + 1));
            const numeral = numeralRaw.replace(/\.$/, '');
            return {
                numeral,
                heading,
                targetWords,
                points: asStringList(rec.points),
                evidencePlaceholder: asText(
                    rec.evidencePlaceholder,
                    'Insert primary source quote, statistic, or course reading here.'
                ),
            };
        })
        .filter((s): s is EssayOutlineResult['sections'][number] => s !== null);

    return {
        workingTitle: asText(obj.workingTitle, 'Essay Outline'),
        thesisPlaceholder: asText(
            obj.thesisPlaceholder,
            'State your central argument and supporting roadmap claims here.'
        ),
        sections,
    };
}

export function formatEssayOutlineMarkdown(data: EssayOutlineResult): string {
    const totalWords = data.sections.reduce(
        (sum, sec) => sum + (Number.isFinite(sec.targetWords) ? sec.targetWords : 0),
        0
    );
    const lines: string[] = [
        `# ${data.workingTitle}`,
        `Allocated Word Budget: ~${totalWords.toLocaleString('en-US')} words`,
        '',
        `Thesis Placeholder: ${data.thesisPlaceholder}`,
        '',
    ];
    for (const sec of data.sections) {
        lines.push(`${sec.numeral}. ${sec.heading} (~${sec.targetWords} words)`);
        sec.points.forEach((pt, pIdx) => {
            const letter = String.fromCharCode(65 + (pIdx % 26));
            lines.push(`   ${letter}. ${pt}`);
        });
        lines.push(`   [Evidence placeholder: ${sec.evidencePlaceholder}]`);
        lines.push('');
    }
    return lines.join('\n');
}
