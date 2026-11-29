import type { Metadata } from 'next';
import { getToolBySlug, type ToolDefinition } from '@/data/tools';
import type { ToolInlineUpsellProps } from '@/components/tools/ToolInlineUpsell';
import type { ToolEducationalProps } from '@/components/tools/ToolEducationalContent';
import { buildToolPageJsonLd } from '@/lib/tools/jsonld';
import { buildToolMetadata, TOOL_PLATFORM_LINK_LABELS } from '@/lib/tools/metadata';

export type M5ToolSlug =
    | 'ai-rubric-checker'
    | 'ai-feynman-explainer'
    | 'ai-lab-report-helper'
    | 'ai-discussion-post-helper'
    | 'thesis-statement-generator'
    | 'essay-outline-generator'
    | 'ai-venn-diagram-generator';

interface M5ToolContentSpec {
    seoTitle: string;
    seoDescription: string;
    ogAlt: string;
    h1: string;
    aeoSummary: string;
    featureList: string[];
    upsellProps: Omit<ToolInlineUpsellProps, 'className'>;
    educational: Omit<ToolEducationalProps, 'relatedTools'>;
}

export const M5_CONTENT: Record<M5ToolSlug, M5ToolContentSpec> = {
    'ai-rubric-checker': {
        seoTitle: 'AI Assignment Rubric Checker & Gap Audit | ExamGhost',
        seoDescription:
            'Compare your essay or project draft against pasted Canvas, Google Classroom, or Gradescope rubric criteria to spot missing evidence before submitting.',
        ogAlt: 'ExamGhost AI Assignment Rubric Checker',
        h1: 'AI Assignment Rubric Checker',
        aeoSummary:
            'Paste your assignment rubric criteria alongside your draft to generate a criterion-by-criterion gap checklist showing which requirements are met, partial, or missing before you submit.',
        featureList: [
            'Criterion-by-criterion Met, Partial, and Missing status audit',
            'Quoted evidence check matched to each rubric line',
            'Interactive revision checklist with top priority fixes',
            'Markdown checklist export without creating an account',
        ],
        upsellProps: {
            hookBadge: 'Canvas quiz solver',
            heading: 'Checking Canvas quizzes or assignment prompts on the page?',
            description:
                'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Canvas, Google Classroom, Gradescope, and Blackboard.',
        },
        educational: {
            howItWorksTitle: 'How the assignment rubric checker works',
            overviewParagraphs: [
                'Instructors grade essays, lab discussions, and case studies row by row inside Canvas SpeedGrader, Google Classroom Rubrics, and Gradescope. Students often lose points when a strong paragraph leaves out one required piece of evidence or skips a counterargument.',
                'This pre-submission audit compares every line of your pasted rubric against your current draft and flags specific gaps for you to fix in your own writing. It acts strictly as a structural checklist and never rewrites your paper or claims to predict automated grading scores.',
            ],
            howItWorksSteps: [
                {
                    title: 'Paste rubric criteria',
                    detail: 'Copy the rubric table, point weights, and performance descriptors from your LMS assignment page.',
                },
                {
                    title: 'Paste your current draft',
                    detail: 'Add up to 6,000 characters of your essay, short-answer response, or lab discussion.',
                },
                {
                    title: 'Close missing evidence gaps',
                    detail: 'Review Met, Partial, and Missing flags and check off each revision priority before uploading.',
                },
            ],
            formulas: [
                {
                    name: 'Criteria-to-Evidence Mapping Rule',
                    expression:
                        'Met     = Direct claim + specific evidence/example + prompt requirement satisfied\nPartial = Claim appears, but supporting data, citation, or depth is incomplete\nMissing = Rubric criterion or required section does not appear in the draft',
                    explanation:
                        'High-weight rubric rows reward explicit alignment. Turning a Partial row into Met usually requires adding a concrete quote, trial measurement, or source rebuttal rather than writing longer transitions.',
                },
            ],
            lmsSteps: [
                {
                    lmsName: 'Canvas & SpeedGrader Rubrics',
                    steps: [
                        'Open your course and select Assignments or Modules.',
                        'Click the assignment title and scroll below the instructions to the Rubric table.',
                        'Select the criterion titles, point values, and top rating descriptions, then copy them into the Rubric box.',
                    ],
                },
                {
                    lmsName: 'Google Classroom & Gradescope',
                    steps: [
                        'In Google Classroom, open Classwork, click View Assignment, and expand the Rubric accordion on the right.',
                        'In Gradescope, open the assignment outline to view weighted rubric sections and point breakdowns.',
                        'Paste the criteria text directly so each requirement is audited individually.',
                    ],
                },
            ],
            workedExamples: [
                {
                    title: 'Persuasive Policy Essay (Missing Counterargument)',
                    scenario: 'A 4-criterion Canvas rubric allocates 25 points to counterargument and rebuttal.',
                    inputs: [
                        'Rubric: Thesis (25), Empirical Data (30), Counterargument (25), Tone (20)',
                        'Draft: 3 paragraphs supporting bus lanes with ridership stats',
                    ],
                    result: '3 Met, 0 Partial, 1 Missing (Counterargument)',
                    walkthrough:
                        'The checker quotes your thesis and Portland ridership data as Met, then flags Counterargument as Missing with a concrete action to address budget or lane-conversion objections.',
                },
                {
                    title: 'Biology Enzyme Discussion (Partial Error Analysis)',
                    scenario: 'A 3-criterion lab rubric requires naming one error source and its direction of impact.',
                    inputs: [
                        'Rubric: Mechanism (30), Trial Units (40), Error Direction (30)',
                        'Draft: Mentions "human timing error" without saying whether rate rose or fell',
                    ],
                    result: '2 Met, 1 Partial (Error Direction)',
                    walkthrough:
                        'The checklist marks Mechanism and Trial Units as Met and flags Error Direction as Partial because your draft names an error without explaining how it skewed measured absorbance.',
                },
            ],
            faqs: [
                {
                    q: 'Does this tool rewrite my essay or assign an official grade?',
                    a: 'No. It compares your draft against your pasted rubric criteria to list missing evidence and revision priorities so you can edit your paper in your own voice. Final grades always depend on your instructor.',
                },
                {
                    q: 'How should I paste a rubric from Canvas or Google Classroom?',
                    a: 'Highlight the criterion names, point weights, and full-credit descriptions from your assignment page and paste them as plain text. One criterion per line works cleanly.',
                },
                {
                    q: 'What is the difference between Met, Partial, and Missing?',
                    a: 'Met means your draft contains clear evidence satisfying the criterion. Partial means you touched on the topic without enough detail or proof. Missing means that criterion is absent.',
                },
                {
                    q: 'What are the character limits for drafts and rubrics?',
                    a: 'You can paste up to 4,000 characters for your rubric and up to 6,000 characters for your draft without creating an account. For very long papers, check one major section at a time.',
                },
                {
                    q: 'Are my draft and rubric saved to an account?',
                    a: 'You do not sign in to use this tool. Short-lived server caching only avoids duplicate API work for identical requests and does not create user profiles.',
                },
            ],
            accuracyNote:
                'Study helper notice: rubric feedback is an automated pre-submission check. Always confirm final grading expectations against your instructor’s syllabus and follow your school’s academic integrity policy.',
        },
    },

    'ai-feynman-explainer': {
        seoTitle: 'AI Feynman Explainer & Teach-It-Back Gap Finder | ExamGhost',
        seoDescription:
            'Break down difficult concepts in plain English (ELI5) or test your understanding in Teach-It-Back mode to uncover missing links and jargon gaps.',
        ogAlt: 'ExamGhost AI Feynman Technique Explainer',
        h1: 'AI Feynman Technique & Teach-It-Back Explainer',
        aeoSummary:
            'Switch between plain-English ELI5 breakdowns and Teach-It-Back mode, where you explain a topic in your own words to spot missing steps, jargon traps, and conceptual gaps.',
        featureList: [
            'Dual ELI5 Breakdown and Teach-It-Back Gap Finder modes',
            'Everyday analogy and term-by-term jargon translation',
            'Clarity score (0–100) and gap list when teaching back',
            'Markdown study note export without creating an account',
        ],
        upsellProps: {
            hookBadge: 'AI exam solver',
            heading: 'Want plain-English answers & explanations right on your course page?',
            description:
                'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across Khan Academy, Coursera, and Canvas.',
        },
        educational: {
            howItWorksTitle: 'The 4-step Feynman study loop',
            overviewParagraphs: [
                'Named after physicist Richard Feynman, the Feynman Technique rests on a simple test: if you cannot explain an idea in everyday language without hiding behind textbook jargon, you have found a gap in your understanding.',
                'Use Explain Simply (ELI5) first when encountering a dense lecture slide or theorem, then switch to Teach It Back and type your own explanation from memory to verify that every cause-and-effect step holds together.',
            ],
            howItWorksSteps: [
                {
                    title: 'Pick a dense concept',
                    detail: 'Paste a textbook paragraph, biological pathway, economics rule, or theorem up to 8,000 characters.',
                },
                {
                    title: 'Strip out technical jargon',
                    detail: 'Read the plain-English summary and everyday analogy to build an intuitive mental picture.',
                },
                {
                    title: 'Teach it back from memory',
                    detail: 'Switch to Teach It Back mode, write your own explanation, and fix every flagged gap.',
                },
            ],
            formulas: [
                {
                    name: 'Feynman Mastery Loop',
                    expression: '1. Select Concept  ->  2. Explain in Plain Words  ->  3. Spot Gaps  ->  4. Simplify & Analogize',
                    explanation:
                        'Active recall during Step 2 exposes hand-waving phrases faster than passive rereading. Repeating Step 3 until your knowledge gaps list clears prepares you for short-answer and essay exams.',
                },
            ],
            lmsSteps: [
                {
                    lmsName: 'Khan Academy & Coursera Prep',
                    steps: [
                        'When a Khan Academy mastery exercise or Coursera video introduces an unfamiliar mechanism, copy the concept title or transcript excerpt.',
                        'Run ELI5 mode first to translate specialized vocabulary into everyday examples.',
                        'Before starting a graded unit test, switch to Teach It Back and summarize the rule without looking at your notes.',
                    ],
                },
                {
                    lmsName: 'Lecture Slides & Exam Review',
                    steps: [
                        'Paste a dense slide summary from Canvas Modules or Blackboard into the concept box.',
                        'Review the Jargon Translated table and test yourself on each term.',
                        'Export the Markdown notes into Notion, Obsidian, or Anki study decks.',
                    ],
                },
            ],
            workedExamples: [
                {
                    title: 'ELI5 Breakdown: CRISPR-Cas9 Gene Editing',
                    scenario: 'A biology student wants an intuitive model before memorizing enzyme steps.',
                    inputs: ['Mode: ELI5', 'Concept: Guide RNA and Cas9 double-strand DNA cuts'],
                    result: 'Plain explanation + programmable scissors analogy + 4 jargon terms translated',
                    walkthrough:
                        'Instead of memorizing dense acronyms blindly, you see guide RNA framed as a sticky address label that brings Cas9 molecular scissors to one exact DNA sequence.',
                },
                {
                    title: 'Teach-Back Audit: Binding Price Ceilings',
                    scenario: 'An intro microeconomics student claims everyone gets cheaper goods under a price ceiling.',
                    inputs: [
                        'Mode: Teach It Back',
                        'Explanation: "Sellers still want to sell just as much at the lower price."',
                    ],
                    result: 'Clarity Score 52/100 + Flagged gap on quantity supplied vs. quantity demanded',
                    walkthrough:
                        'Teach-Back mode catches the missing law-of-supply link: at a lower capped price, quantity supplied falls while quantity demanded rises and produces a persistent shortage.',
                },
            ],
            faqs: [
                {
                    q: 'What is the Feynman Technique?',
                    a: 'It is a four-step active learning method where you explain a topic in plain, jargon-free language, identify where your explanation breaks down, and revisit the source material until the logic is clear.',
                },
                {
                    q: 'How does ELI5 mode differ from Teach-It-Back mode?',
                    a: 'ELI5 mode generates a plain-English breakdown, an analogy, and a jargon glossary from your topic. Teach-It-Back mode requires you to write your own explanation first and grades it for missing steps and accuracy.',
                },
                {
                    q: 'What does the clarity score measure in Teach-It-Back mode?',
                    a: 'The 0–100 clarity score reflects how completely and accurately your written explanation covers the core mechanism without relying on unexplained jargon.',
                },
                {
                    q: 'Can I paste a full textbook paragraph or lecture slide?',
                    a: 'Yes. The concept field accepts up to 8,000 characters, and your Teach-Back explanation accepts up to 4,000 characters (keeping combined input within 11,500 characters).',
                },
                {
                    q: 'How does this pair with the ExamGhost Chrome extension?',
                    a: 'Use this page for deep active-recall sessions with your notes, and use the ExamGhost AI Chrome extension when you need step-by-step quiz and homework explanations directly on course pages (5 free solves/day, no card).',
                },
            ],
            accuracyNote:
                'Study helper notice: always verify technical definitions and edge cases against your textbook or lecture slides before graded exams.',
        },
    },

    'ai-lab-report-helper': {
        seoTitle: 'AI Lab Report IMRaD & Uncertainty Helper | ExamGhost',
        seoDescription:
            'Organize your recorded chemistry, physics, biology, or engineering measurements into an IMRaD lab report outline with error-propagation and unit checks.',
        ogAlt: 'ExamGhost AI Lab Report IMRaD Helper',
        h1: 'AI Lab Report IMRaD & Uncertainty Helper',
        aeoSummary:
            'Turn your real experimental observations and hypothesis into a structured IMRaD lab report scaffold with error-propagation reminders and missing-unit warnings. Never invents lab numbers.',
        featureList: [
            'Strict user-data-only Results summary (zero fabricated numbers)',
            'Full IMRaD scaffold (Introduction, Methods, Results, Discussion)',
            'Uncertainty, instrument tolerance, and missing-unit checks',
            'Copyable Markdown scaffold and clean print layout',
        ],
        upsellProps: {
            hookBadge: 'Screenshot solver',
            heading: 'Solving MasteringChemistry, WebAssign, or Gradescope lab questions?',
            description:
                'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Use the screenshot solver on lab graphs and titration curves with 5 free solves/day, no card.',
        },
        educational: {
            howItWorksTitle: 'How to structure a scientific lab report with IMRaD',
            overviewParagraphs: [
                'College lab reports follow the IMRaD convention (Introduction, Methods, Results, and Discussion) because instructors grade scientific reasoning separately from raw measurements. Even accurate trials lose points when error propagation, apparatus tolerances, or units are omitted.',
                'This helper organizes only the measurements and observations you enter. If you forget to record a temperature, sample mass, or instrument uncertainty, the Missing Data Warnings panel flags those gaps so you can check your lab notebook instead of guessing.',
            ],
            howItWorksSteps: [
                {
                    title: 'Select subject & hypothesis',
                    detail: 'Choose chemistry, physics, biology, or engineering and enter your pre-lab hypothesis.',
                },
                {
                    title: 'Paste real measurements',
                    detail: 'Include trial readings, units, equipment tolerances (±0.05 mL), and qualitative notes.',
                },
                {
                    title: 'Audit uncertainty & IMRaD',
                    detail: 'Review missing-data warnings, error-propagation prompts, and export or print your outline.',
                },
            ],
            formulas: [
                {
                    name: 'Percent Error & Propagated Uncertainty',
                    expression:
                        '% Error = (|Experimental - Theoretical| / |Theoretical|) × 100%\nAdditive:       δ(A ± B) = √(δA² + δB²)\nMultiplicative: δ(A·B) / |A·B| = √((δA / A)² + (δB / B)²)',
                    explanation:
                        'Report propagated uncertainty to 1–2 significant figures and round your final experimental mean to match the same decimal place.',
                    variables: [
                        { symbol: 'δA, δB', meaning: 'Absolute uncertainties of individual instrument readings' },
                        { symbol: '% Error', meaning: 'Relative deviation from the accepted reference value' },
                    ],
                },
            ],
            referenceTable: {
                title: 'IMRaD Section Checklist by Lab Component',
                caption: 'Use this quick check before formatting your final report in Word, Google Docs, or LaTeX.',
                headers: ['IMRaD Section', 'Primary Job', 'Common Tense', 'What to Avoid'],
                rows: [
                    ['Introduction', 'Background theory, objective, and testable hypothesis', 'Present / Past', 'Reporting final results early'],
                    ['Methods', 'Apparatus tolerances, reagents, and reproducible steps', 'Past passive', 'Copying lab manual word-for-word'],
                    ['Results', 'Recorded tables, units, means, and visual trends', 'Past', 'Interpreting why errors happened'],
                    ['Discussion', 'Compare to theory, propagate error, explain anomalies', 'Present / Past', 'Blaming vague "human error"'],
                ],
            },
            lmsSteps: [
                {
                    lmsName: 'Pearson Mastering & Cengage WebAssign Labs',
                    steps: [
                        'Record every buret, balance, or sensor tolerance shown in your lab simulator or bench manual.',
                        'Verify significant figures and lowercase-e scientific notation before typing calculated yields into WebAssign.',
                        'Paste your raw trial table here to spot missing controls or unstated units before writing the narrative.',
                    ],
                },
                {
                    lmsName: 'Gradescope Lab Report Uploads',
                    steps: [
                        'Check your Gradescope rubric for required subheadings (Hypothesis, Sample Calculations, Error Analysis).',
                        'Use the Uncertainty Checks list to verify each measurement shows both value and ± tolerance.',
                        'Print or copy the Markdown outline as your drafting checklist.',
                    ],
                },
            ],
            workedExamples: [
                {
                    title: 'Acid-Base Titration Molarity Check',
                    scenario: 'Three NaOH buret trials against 25.00 mL HCl, with Trial 3 overshooting the endpoint.',
                    inputs: [
                        'Subject: Chemistry',
                        'Trials: 24.75 mL, 24.70 mL, 25.35 mL (overshoot)',
                        'Buret tolerance: ±0.05 mL per reading',
                    ],
                    result: 'IMRaD scaffold + warning to justify excluding or flagging Trial 3 overshoot',
                    walkthrough:
                        'The helper places the three trial volumes cleanly in Results without altering values, prompts you to compute combined buret uncertainty (√(0.05² + 0.05²) = ±0.07 mL), and asks whether Trial 3 was excluded by Q-test or documented as a positive bias.',
                },
                {
                    title: 'Simple Pendulum g Measurement',
                    scenario: 'Student measured string length to top of brass bob instead of center of mass.',
                    inputs: [
                        'Subject: Physics',
                        'Lengths: 0.400 m, 0.600 m, 0.800 m; 10-oscillation timings',
                    ],
                    result: 'Systematic negative length bias flagged in Uncertainty Checks',
                    walkthrough:
                        'The Discussion and Uncertainty sections prompt you to add bob radius r to L (effective length L + r) and propagate stopwatch reaction time across 10 periods (T = t₁₀ / 10).',
                },
            ],
            faqs: [
                {
                    q: 'Will this tool generate fake lab numbers if I leave data blank?',
                    a: 'No. The tool requires your own recorded observations and is strictly instructed never to invent measurements, trials, or synthetic experimental outcomes.',
                },
                {
                    q: 'What is the IMRaD lab report format?',
                    a: 'IMRaD stands for Introduction, Methods, Results, and Discussion, the standard four-part scientific paper structure required in university chemistry, physics, biology, and engineering labs.',
                },
                {
                    q: 'How does the uncertainty check work?',
                    a: 'It inspects your pasted instrument tolerances and notes to suggest which error-propagation checks, systematic biases, and unit checks belong in your Discussion.',
                },
                {
                    q: 'What subjects are supported?',
                    a: 'You can tailor the scaffold for Chemistry, Physics, Biology, or Engineering courses.',
                },
                {
                    q: 'How should I verify significant figures before submitting on WebAssign or MasteringChemistry?',
                    a: 'Always carry full unrounded intermediate digits during calculations, then round final reported values using your instrument’s least-precise tolerance and significant-figure rules.',
                },
            ],
            accuracyNote:
                'Academic integrity notice: only report measurements you actually observed in lab or simulation. Verify all calculations, significant figures, and uncertainty formulas against your lab manual.',
        },
    },

    'ai-discussion-post-helper': {
        seoTitle: 'AI Discussion Post & Peer Reply Outliner | ExamGhost',
        seoDescription:
            'Turn Canvas, Blackboard, or Moodle discussion board prompts into structured talking points, reading citation cues, and thoughtful peer-reply questions.',
        ogAlt: 'ExamGhost AI Discussion Post Helper',
        h1: 'AI Discussion Post & Peer Reply Outliner',
        aeoSummary:
            'Convert a weekly LMS discussion prompt or classmate post into a focused core angle, thesis direction, two evidence prompts, citation reminders, and open peer-reply questions so you can write in your own voice.',
        featureList: [
            'Initial Post Outline and Peer Reply Outline modes',
            'Core angle, thesis direction, and evidence-backed talking points',
            'Reading citation cues without fabricated references',
            'Open-ended peer reply questions and rubric reminders',
        ],
        upsellProps: {
            hookBadge: 'In-page homework solver',
            heading: 'Working through Canvas, Blackboard, or Moodle reading quizzes?',
            description:
                'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) on Canvas, Blackboard, and Moodle.',
        },
        educational: {
            howItWorksTitle: 'How to structure a high-scoring LMS discussion post',
            overviewParagraphs: [
                'Weekly discussion boards on Canvas, Blackboard, Moodle, and D2L Brightspace award full credit when posts take a clear position, cite assigned course readings, and invite genuine dialogue with classmates.',
                'Instead of producing generic copy-paste paragraphs, this outliner gives you a sharp argument angle, prompts pointing to the exact types of class evidence you should pull, and non-trivial follow-up questions to write the response in your own voice.',
            ],
            howItWorksSteps: [
                {
                    title: 'Choose Initial Post or Peer Reply',
                    detail: 'Select Initial Post for new threads or Peer Reply when responding to a classmate.',
                },
                {
                    title: 'Paste prompt & course context',
                    detail: 'Add your instructor’s prompt (and your classmate’s text for peer replies) up to 8,000 chars.',
                },
                {
                    title: 'Draft in your own voice',
                    detail: 'Plug in quotes or page numbers from your assigned readings using the citation prompts.',
                },
            ],
            formulas: [
                {
                    name: '3-Part Initial Post & Peer Reply Frameworks',
                    expression:
                        'Initial Post: [Direct Claim] + [2 Assigned-Reading Proofs] + [Open Class Question]\nPeer Reply:   [Specific Affirmation] + [Extend or Contrast with Course Source] + [Follow-Up Question]',
                    explanation:
                        'Instructors quickly spot empty "I agree with your post" replies. Naming one specific point your classmate raised and introducing a second course reading or counter-example earns full discussion rubric credit.',
                },
            ],
            lmsSteps: [
                {
                    lmsName: 'Canvas & Blackboard Discussion Boards',
                    steps: [
                        'Open Discussions in Canvas or Blackboard and read both the main prompt and any attached rubric.',
                        'Check whether your instructor hides peer replies until you submit your initial post.',
                        'Copy the full prompt text, including minimum word counts and citation rules, into the outliner.',
                    ],
                },
                {
                    lmsName: 'Moodle & D2L Brightspace Forums',
                    steps: [
                        'In Moodle Forums or Brightspace Discussions, copy the prompt plus the specific peer post you plan to answer.',
                        'Switch the widget toggle to Peer Reply Outline so generated questions address your classmate’s claim directly.',
                        'Verify your citation format (APA, MLA, ASA, or Chicago) before posting.',
                    ],
                },
            ],
            workedExamples: [
                {
                    title: 'Canvas Tech Ethics Initial Post',
                    scenario: 'Prompt asks whether algorithmic hiring bias audits should be legally mandated.',
                    inputs: [
                        'Mode: Initial Post',
                        'Course: TECH 310: Technology & Society',
                    ],
                    result: 'Core angle + thesis direction + 2 evidence prompts + citation cues',
                    walkthrough:
                        'The outline gives you a defensible policy angle, prompts you to pull Chapter 6 definitions on disparate impact and proxy variables, and ends with a question about audit transparency.',
                },
                {
                    title: 'Intro Sociology Peer Reply',
                    scenario: 'Classmate argues remote work completely equalized workplace promotions.',
                    inputs: [
                        'Mode: Peer Reply',
                        'Course: SOC 101: Work & Organizations',
                    ],
                    result: 'Constructive extension on proximity bias + care-work inequalities + follow-up question',
                    walkthrough:
                        'Instead of flatly disagreeing, the outline affirms reduced commuting friction while prompting you to cite class readings on proximity bias and uneven home bandwidth.',
                },
            ],
            faqs: [
                {
                    q: 'Does this write a finished post for me to paste untouched?',
                    a: 'No. It builds a structured outline with talking points, evidence prompts, and peer-reply questions so you can draft the response in your own words and voice.',
                },
                {
                    q: 'How do Initial Post and Peer Reply modes differ?',
                    a: 'Initial Post mode focuses on framing a clear main claim and two reading-backed pillars. Peer Reply mode helps you affirm a classmate’s point, add a nuance or contrast, and ask a thoughtful follow-up question.',
                },
                {
                    q: 'Why does it give citation prompts instead of invented references?',
                    a: 'Fabricated citations violate academic integrity and fail instructor checks. Citation prompts remind you which specific lecture, textbook concept, or empirical study from your syllabus to cite accurately.',
                },
                {
                    q: 'How long should a college discussion post or reply be?',
                    a: 'Most instructors expect 200–350 words for initial posts and 100–175 words for substantive peer replies, though you should always check your specific rubric.',
                },
                {
                    q: 'How can I verify my final post against the rubric before submitting?',
                    a: 'Once you write your draft from the outline, paste it alongside your rubric into ExamGhost’s AI Assignment Rubric Checker to verify every requirement is covered.',
                },
            ],
            accuracyNote:
                'Study helper notice: use generated talking points as an outline only. Write your post in your own words and cite verified course readings per your syllabus.',
        },
    },

    'thesis-statement-generator': {
        seoTitle: 'AI Academic Thesis Statement Generator | ExamGhost',
        seoDescription:
            'Turn your essay topic, optional stance, and supporting reasons into three distinct argumentative, analytical, or expository thesis statements to copy.',
        ogAlt: 'ExamGhost AI Academic Thesis Statement Generator',
        h1: 'AI Academic Thesis Statement Generator',
        aeoSummary:
            'Enter your essay topic, optional stance, and two supporting reasons to generate three distinct academic thesis statements with rationale and roadmap clauses ready to copy.',
        featureList: [
            'Argumentative, Analytical, and Expository essay modes',
            'Three distinct thesis options with one-click per-card copy',
            'Rationale ("Why this works") and roadmap clause chips',
            'Works with topic alone or full stance plus two reasons',
        ],
        upsellProps: {
            hookBadge: 'Exam solver',
            heading: 'Preparing for Canvas reading checks or literature quizzes?',
            description:
                'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) for literature, history, and composition courses.',
        },
        educational: {
            howItWorksTitle: 'How to write a defensible academic thesis statement',
            overviewParagraphs: [
                'A strong college thesis does more than announce a topic ("This paper is about campus transit"). It states a specific, debatable claim or analytical insight and previews the line of reasoning your body paragraphs will prove.',
                'By testing three distinct angles (such as a direct claim, a nuanced concession, and a cause-and-effect framing), you can pick the structure that matches your evidence and assignment length.',
            ],
            howItWorksSteps: [
                {
                    title: 'Choose your essay type',
                    detail: 'Select Argumentative, Analytical, or Expository to set the right scholarly tone.',
                },
                {
                    title: 'Add topic, stance & reasons',
                    detail: 'Enter your prompt; add an optional stance and two reasons to sharpen the roadmap.',
                },
                {
                    title: 'Compare & copy a draft',
                    detail: 'Review why each of the three variants works, copy your favorite, and refine the wording.',
                },
            ],
            formulas: [
                {
                    name: 'Argumentative & Analytical Thesis Templates',
                    expression:
                        'Argumentative: Although [counter-view], [specific claim] because [Reason 1] and [Reason 2].\nAnalytical:    In [Work/Subject], [Author/Factor] uses [technique] to reveal [larger meaning].',
                    explanation:
                        'Including a brief concession ("Although...") signals critical thinking in college essays, while explicit roadmap clauses tell the reader the exact order of your body sections.',
                },
            ],
            referenceTable: {
                title: 'Argumentative vs. Analytical vs. Expository Thesis Comparison',
                caption: 'Match your thesis structure to what your assignment prompt asks you to prove.',
                headers: ['Essay Type', 'Primary Goal', 'Useful Signal Words', 'Avoid'],
                rows: [
                    ['Argumentative', 'Take a debatable policy or value stand', 'Should, because, despite, requires', 'Statements of pure fact'],
                    ['Analytical', 'Interpret how parts create meaning', 'Through, reveals, demonstrates, contrasts', 'Plain plot summary'],
                    ['Expository', 'Explain a mechanism or synthesis clearly', 'Driven by, shapes, results from, operates via', 'Unexplained opinion'],
                ],
            },
            lmsSteps: [
                {
                    lmsName: 'Canvas & Google Classroom Essay Prompts',
                    steps: [
                        'Check the prompt verb (argue, analyze, compare, or explain) to pick the matching essay type.',
                        'Paste the prompt into Essay Topic and enter two evidence pillars from your notes.',
                        'Copy your preferred thesis variant into the opening paragraph of your outline.',
                    ],
                },
                {
                    lmsName: 'Aligning Thesis Clauses with Body Paragraphs',
                    steps: [
                        'Treat each roadmap clause chip as one major section of your essay.',
                        'If you are writing a 1,500+ word paper, pair your thesis directly with our Essay Outline Generator.',
                        'Run a final check against your instructor’s rubric before drafting.',
                    ],
                },
            ],
            workedExamples: [
                {
                    title: 'Weak Topic to Defensible Argumentative Thesis',
                    scenario: 'Prompt asks whether universities should replace central parking with shuttles.',
                    inputs: [
                        'Type: Argumentative',
                        'Reason 1: Lower commuter cost & gridlock',
                        'Reason 2: Reclaim campus land',
                    ],
                    result: '3 options including a concession-backed policy thesis',
                    walkthrough:
                        'Turns a vague topic ("Campus parking is bad") into an arguable claim balancing commuter transition costs against shuttle reliability and reclaimed academic space.',
                },
                {
                    title: 'Plot Summary to Analytical Literature Thesis',
                    scenario: 'Prompt examines narrative structure in Mary Shelley’s Frankenstein.',
                    inputs: [
                        'Type: Analytical',
                        'Topic: Framed epistolary narration and scientific accountability',
                    ],
                    result: 'Analytical claim linking Walton’s letters and the Creature’s testimony',
                    walkthrough:
                        'Moves past summarizing plot events by showing how nested frames force readers to judge Victor’s neglect independently.',
                },
            ],
            faqs: [
                {
                    q: 'What makes a strong academic thesis statement?',
                    a: 'A strong thesis is specific, debatable (not an obvious fact), scoped to your paper’s word count, and backed by clear reasoning clauses your body paragraphs can prove.',
                },
                {
                    q: 'Should I choose argumentative, analytical, or expository?',
                    a: 'Pick Argumentative when defending a position on a debate, Analytical when interpreting a text, film, or dataset, and Expository when explaining how a system or historical trend works.',
                },
                {
                    q: 'Do I have to fill in the stance and reasons fields?',
                    a: 'No. Only the essay topic is required. Leaving stance or reasons blank lets the tool propose three distinct angles you can narrow down.',
                },
                {
                    q: 'Where does the thesis usually go in a college essay?',
                    a: 'In most humanities and social science papers, the thesis sits at the end of your introduction paragraph as a bridge into your body arguments.',
                },
                {
                    q: 'How do I turn my chosen thesis into a full outline?',
                    a: 'Copy your chosen thesis and paste it along with your assignment prompt into the Essay Outline Generator to allocate word counts across each roadmap clause.',
                },
            ],
            accuracyNote:
                'Study helper notice: treat generated thesis statements as starting drafts. Edit the claim to match your exact course evidence and instructor prompt.',
        },
    },

    'essay-outline-generator': {
        seoTitle: 'AI Essay Outline Generator & Word Budget | ExamGhost',
        seoDescription:
            'Build a structured Roman-numeral essay outline with per-section word budgets, topic sub-points, and evidence placeholders for 300 to 5,000 word papers.',
        ogAlt: 'ExamGhost AI Essay Outline Generator',
        h1: 'AI Essay Outline Generator',
        aeoSummary:
            'Enter your essay prompt, style, and target word count (300–5,000 words) to generate a balanced Roman-numeral outline with per-section word budgets, bullet points, and evidence placeholders.',
        featureList: [
            'Roman-numeral hierarchy with A/B/C sub-points',
            'Balanced per-section word-count budgets (300–5,000 words)',
            'Explicit evidence placeholders for your own quotes and data',
            'One-click Markdown copy, download, and clean print view',
        ],
        upsellProps: {
            hookBadge: 'Canvas quiz solver',
            heading: 'Tackling Canvas, Blackboard, or Moodle quizzes after outlining?',
            description:
                'ExamGhost is an AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) across 25+ learning platforms.',
        },
        educational: {
            howItWorksTitle: 'How to plan a college essay with Roman-numeral outlines',
            overviewParagraphs: [
                'Staring at a blank document on a 1,500-word paper often leads to an oversized introduction and rushed final paragraphs. Breaking your target word count into weighted Roman-numeral sections keeps every claim proportional to the grading rubric.',
                'Instead of writing full prose for you, each section includes clear A/B/C sub-points and a dashed Evidence Placeholder prompting you where to insert primary quotes, empirical studies, or course readings in your own words.',
            ],
            howItWorksSteps: [
                {
                    title: 'Set style & target word count',
                    detail: 'Choose Argumentative, Analytical, or Compare & Contrast and pick 300–5,000 words.',
                },
                {
                    title: 'Paste your essay prompt',
                    detail: 'Include prompt questions, required themes, or rubric weightings up to 8,000 characters.',
                },
                {
                    title: 'Plug in evidence & draft',
                    detail: 'Copy or print the outline, fill each evidence placeholder from your notes, and write section by section.',
                },
            ],
            formulas: [
                {
                    name: 'Standard Essay Word-Count Allocation',
                    expression:
                        'Introduction: ~10%–12% of total words (context + thesis)\nBody Claims:  ~75%–80% divided across 3–5 Roman-numeral sections\nConclusion:   ~10%–12% (synthesis + broader implication)',
                    explanation:
                        'Keeping the introduction near 10% ensures you spend the bulk of your word budget proving claims with evidence rather than repeating background facts.',
                },
            ],
            referenceTable: {
                title: 'Word-Count Budget Guide (600 to 3,000 Words)',
                caption: 'Typical section allocations for standard college essays.',
                headers: ['Total Target', 'Introduction', 'Body Sections (Each)', 'Counterargument / Synthesis', 'Conclusion'],
                rows: [
                    ['600 words', '~75 words', '2 × ~190 words', 'Included in Body II', '~75 words'],
                    ['1,200 words', '~140 words', '3 × ~250 words', '~180 words', '~130 words'],
                    ['2,000 words', '~220 words', '4 × ~330 words', '~260 words', '~200 words'],
                    ['3,000 words', '~320 words', '5 × ~400 words', '~380 words', '~300 words'],
                ],
            },
            lmsSteps: [
                {
                    lmsName: 'Moving from Outline to Google Docs & Word',
                    steps: [
                        'Click Copy or Download (.md) once your section word budgets match your assignment length.',
                        'Paste the Roman-numeral headings into Google Docs or Word as structural section headers.',
                        'Replace each Evidence Placeholder box with a citation or quote from your course readings before drafting full paragraphs.',
                    ],
                },
                {
                    lmsName: 'Canvas & Moodle Pre-Submit Check',
                    steps: [
                        'Verify your outline covers every sub-question listed in the Canvas or Moodle prompt.',
                        'After drafting from your outline, audit the finished text with our AI Assignment Rubric Checker.',
                    ],
                },
            ],
            workedExamples: [
                {
                    title: '1,200-Word Argumentative Paper (AI Radiology Triage)',
                    scenario: 'Prompt asks about clinician sign-off, safety data, workload, and legal liability.',
                    inputs: ['Style: Argumentative', 'Target Words: 1,200'],
                    result: '5 Roman-numeral sections totaling ~1,200 words with 4 evidence placeholders',
                    walkthrough:
                        'Allocates ~140 words to Intro, ~260 words each to patient safety and clinician workflow, ~220 words to liability counterarguments, and ~130 words to Conclusion.',
                },
                {
                    title: '1,500-Word Compare & Contrast (Federalist vs. Unitary)',
                    scenario: 'Prompt compares education funding, disaster speed, and policy experimentation.',
                    inputs: ['Style: Compare & Contrast', 'Target Words: 1,500'],
                    result: 'Point-by-point Roman-numeral outline across all 3 comparison axes',
                    walkthrough:
                        'Structures each body section around one criterion (funding, disaster response, policy labs) so both governance systems stay balanced.',
                },
            ],
            faqs: [
                {
                    q: 'Why does the outline use Roman numerals and evidence placeholders?',
                    a: 'Roman numerals establish clear hierarchy between major claims (I, II, III) and supporting sub-points (A, B, C), while evidence placeholders show where your own course sources belong.',
                },
                {
                    q: 'What word count range does the outline generator support?',
                    a: 'You can enter any integer word count between 300 and 5,000 words, or use the quick preset pills for 600, 1,200, 2,000, and 3,000 words.',
                },
                {
                    q: 'How are target word budgets calculated per section?',
                    a: 'The generator distributes roughly 10–12% to the introduction, 75–80% across your body sections and counterarguments, and 10–12% to the conclusion, displaying the summed total at the top.',
                },
                {
                    q: 'Can I print or copy the outline into Google Docs or Word?',
                    a: 'Yes. Use Copy to copy clean Markdown/text, Download to save a .md file, or Print to open a clean print dialog.',
                },
                {
                    q: 'Does this tool write the finished essay for me?',
                    a: 'No. It provides a structural outline and evidence prompts so you can draft the full paper in your own voice.',
                },
            ],
            accuracyNote:
                'Study helper notice: adjust section word budgets to match any specific page or section limits required by your instructor.',
        },
    },

    'ai-venn-diagram-generator': {
        seoTitle: 'AI Venn Diagram Generator (2–3 Circle SVG & PNG) | ExamGhost',
        seoDescription:
            'Generate crisp 2-circle and 3-circle SVG Venn diagrams from 2–3 topics or a study prompt, inspect every overlap region, and download SVG or 2x PNG files.',
        ogAlt: 'ExamGhost AI Venn Diagram Generator',
        h1: 'AI Venn Diagram Generator (2–3 Circle SVG)',
        aeoSummary:
            'Enter two or three concepts, or describe a comparison prompt, to generate a clean 2- or 3-circle SVG Venn diagram with clickable overlap regions, full text breakdown, and instant SVG and PNG downloads.',
        featureList: [
            'Supports both 2-circle and 3-circle Venn geometry',
            'Interactive region inspection with live SVG highlight',
            'Crisp SVG and 2x resolution PNG downloads with light background',
            'Full accessible text breakdown grid below the diagram',
        ],
        upsellProps: {
            hookBadge: 'Screenshot solver',
            heading: 'Studying visual diagrams or compare-and-contrast charts on Canvas?',
            description:
                'ExamGhost is an AI Chrome extension and screenshot solver that answers quiz and homework questions on the page, with an explanation. Free plan available (5 free solves/day, no card) on Canvas and Khan Academy.',
        },
        educational: {
            howItWorksTitle: 'How to build and read 2- and 3-circle Venn diagrams',
            overviewParagraphs: [
                'Venn diagrams help you separate traits unique to one concept from properties shared across two or three systems, such as mitosis vs. meiosis in biology, or classical, operant, and observational learning in psychology.',
                'The AI extracts structured unique sets and pairwise/center intersections into JSON, then your browser deterministically draws a clean, vector-sharp SVG with wrapped labels and exports both vector SVG and high-DPI PNG images without requiring an account.',
            ],
            howItWorksSteps: [
                {
                    title: 'Pick 2 or 3 circles',
                    detail: 'Enter two or three topic names directly, or switch to Prompt Only mode to describe your comparison.',
                },
                {
                    title: 'Inspect SVG & regions',
                    detail: 'Click any set or intersection card below the diagram to highlight that exact region inside the SVG.',
                },
                {
                    title: 'Download SVG or PNG',
                    detail: 'Export crisp vector SVG for slides and docs, 2x PNG for study sheets, or copy the Markdown breakdown.',
                },
            ],
            formulas: [
                {
                    name: 'Set Notation for 2- and 3-Circle Regions',
                    expression:
                        'Unique A:        A \\ (B ∪ C)\nPairwise Share:  (A ∩ B) \\ C\nCenter Overlap:  A ∩ B ∩ C',
                    explanation:
                        'In a 3-circle diagram, items placed in AB belong to A and B only (not C), while items shared by all three topics sit in the center ABC lens.',
                },
            ],
            referenceTable: {
                title: 'Venn Region Reference (2-Set & 3-Set Logic)',
                caption: 'Standard region identifiers displayed inside the diagram and breakdown grid.',
                headers: ['Region ID', 'Set Notation', 'Meaning', 'Study Use Case'],
                rows: [
                    ['A / B / C', 'A \\ (B ∪ C)', 'Traits unique to one topic', 'Contrast differences on essays'],
                    ['AB / AC / BC', '(A ∩ B) \\ C', 'Traits shared by exactly two topics', 'Pairwise compare-and-contrast'],
                    ['ABC', 'A ∩ B ∩ C', 'Traits shared across all three topics', 'Core unifying mechanism or rule'],
                ],
            },
            lmsSteps: [
                {
                    lmsName: 'Biology, Psychology & Literature Review',
                    steps: [
                        'Use 2-circle mode for classic exam contrasts (Mitosis vs. Meiosis, Prokaryotes vs. Eukaryotes, Federalist vs. Anti-Federalist).',
                        'Use 3-circle mode for multi-system comparisons (DNA vs. mRNA vs. tRNA, or three learning theories).',
                        'Add a short Study Context note to focus the comparison on your specific course level.',
                    ],
                },
                {
                    lmsName: 'Exporting SVG & PNG into Slides and Notes',
                    steps: [
                        'Click Download PNG for a high-resolution 2x raster image ready for Google Slides, PowerPoint, or Canvas discussions.',
                        'Click Download SVG for infinitely crisp vector graphics in Figma, Notion, or LaTeX/HTML notes.',
                        'Use Copy to grab the full text outline when you need screen-reader or study-guide bullets.',
                    ],
                },
            ],
            workedExamples: [
                {
                    title: '2-Circle Biology Contrast: Mitosis vs. Meiosis',
                    scenario: 'Preparing for an intro cell biology exam question on cell division.',
                    inputs: ['Circles: 2', 'Topics: Mitosis, Meiosis'],
                    result: '3 regions (Unique A, AB Shared, Unique B) + Study Takeaway',
                    walkthrough:
                        'Places 2 diploid daughter cells and 1 division in Mitosis (A), 4 haploid gametes and crossing over in Meiosis (B), and DNA replication during S phase in Shared (AB).',
                },
                {
                    title: '3-Circle Psychology Matrix: Learning Theories',
                    scenario: 'Distinguishing Classical Conditioning, Operant Conditioning, and Observational Learning.',
                    inputs: ['Circles: 3', 'Topics: Classical, Operant, Observational'],
                    result: '7 distinct regions (A, B, C, AB, AC, BC, ABC) rendered in 3-circle SVG',
                    walkthrough:
                        'Separates Pavlov’s involuntary stimulus pairing (A), Skinner’s reinforcement schedules (B), and Bandura’s modeling (C) while highlighting behavioral acquisition across ABC.',
                },
            ],
            faqs: [
                {
                    q: 'Can I generate both 2-circle and 3-circle Venn diagrams?',
                    a: 'Yes. Use the 2 Circles or 3 Circles toggle at the top of the widget to switch between 3-region (A, B, AB) and 7-region (A, B, C, AB, AC, BC, ABC) diagrams.',
                },
                {
                    q: 'What formats can I download my diagram in?',
                    a: 'You can download crisp vector SVG files, 2x resolution PNG images on a solid light Studio background, or copy the full Markdown text breakdown.',
                },
                {
                    q: 'Do I need an account to export SVG or PNG files?',
                    a: 'No. Diagram generation, SVG rendering, and PNG canvas rasterization run without any sign-up or login gate.',
                },
                {
                    q: 'What happens if an item label is very long?',
                    a: 'Long phrases wrap cleanly inside the SVG circles and show a "+N more" indicator if a region has many bullets, while the full text breakdown grid below displays every complete item.',
                },
                {
                    q: 'How does ExamGhost help with visual diagrams on Canvas or Khan Academy?',
                    a: 'The ExamGhost AI Chrome extension includes an on-page screenshot solver so you can capture charts, graphs, and diagrams directly on course pages for clear answers and explanations, with 5 free solves/day, no card required.',
                },
            ],
            accuracyNote:
                'Study helper notice: review placed traits and intersections against your course textbook, as introductory and upper-division courses sometimes group edge cases differently.',
        },
    },
};

export function getM5PageData(slug: M5ToolSlug): {
    tool: ToolDefinition;
    content: M5ToolContentSpec;
    jsonLd: Record<string, unknown>;
    educationalProps: ToolEducationalProps;
} {
    const tool = getToolBySlug(slug);
    if (!tool) {
        throw new Error(`Missing ToolDefinition in src/data/tools.ts for slug: ${slug}`);
    }
    const content = M5_CONTENT[slug];
    const url = `https://www.examghost.com${tool.href}`;

    const relatedTools = tool.relatedToolSlugs
        .map((s) => getToolBySlug(s))
        .filter((t): t is ToolDefinition => Boolean(t));

    const relatedLinks = tool.relatedPlatformHrefs.map((href) => ({
        label: TOOL_PLATFORM_LINK_LABELS[href] ?? href,
        href,
    }));

    const jsonLd = buildToolPageJsonLd({
        url,
        name: tool.name,
        description: content.seoDescription,
        dateModified: tool.lastModified,
        featureList: content.featureList,
        faqs: content.educational.faqs,
        breadcrumbs: [
            { name: 'Home', url: 'https://www.examghost.com' },
            { name: 'Free Tools', url: 'https://www.examghost.com/tools' },
            { name: tool.shortTitle, url },
        ],
    });

    return {
        tool,
        content,
        jsonLd,
        educationalProps: {
            ...content.educational,
            relatedTools,
            relatedLinks,
        },
    };
}

export function buildM5Metadata(slug: M5ToolSlug): Metadata {
    const tool = getToolBySlug(slug);
    const content = M5_CONTENT[slug];

    return buildToolMetadata({
        title: content.seoTitle,
        description: content.seoDescription,
        path: (tool?.href ?? `/tools/${slug}`) as `/${string}`,
        keywords: tool?.keywords,
        ogAlt: content.ogAlt,
    });
}
