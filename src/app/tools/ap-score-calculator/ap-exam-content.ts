import type { ApExamConfig } from '@/data/tools';
import type {
    ToolEducationalProps,
    ToolFaqItem,
    ToolLmsStepGroup,
} from '@/components/tools/ToolEducationalContent';
import {
    calculateApScore,
    buildApPresetInputs,
    type ApScoreInput,
} from '@/lib/tools/ap-curves';

interface ApWorkedScenario {
    title: string;
    scenario: string;
    input: ApScoreInput;
    walkthroughNote: string;
}

interface ApSubjectNote {
    discipline: string;
    seoTitle: string;
    seoDescription: string;
    aeoHook: string;
    examFormatNote: string;
    unitWeights: string;
    frqBreakdown: string;
    calculatorTip: string;
    prepTip: string;
    scoringContext: string;
    lmsSteps: ToolLmsStepGroup[];
    exampleScenarios: ApWorkedScenario[];
    subjectFaqs: ToolFaqItem[];
    peerSlugs: string[];
}

const SUBJECT_NOTES: Record<string, ApSubjectNote> = {
    'ap-precalculus': {
        discipline: 'AP Mathematics',
        seoTitle: 'AP Precalculus Score Calculator (2026 Curve) | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP Precalculus score with 40 Part A/B MCQs (62.5%) and 4 FRQs (37.5%) on the 100-point composite scale with 2026 cutoff targets.',
        aeoHook:
            'With a 62.5% multiple-choice weight and four 6-point FRQs, clearing roughly 72/100 composite aligns with a 5 and 43/100 aligns with a qualifying 3.',
        examFormatNote:
            'The AP Precalculus exam splits Section 1 into Part A (28 non-calculator MCQs in 80 minutes) and Part B (12 graphing-calculator MCQs in 40 minutes), followed by 4 Free-Response Questions worth 6 points each (37.5% combined weight).',
        unitWeights:
            'College Board Course and Exam Description (CED) unit weights cover Unit 1: Polynomial and Rational Functions (30–40%), Unit 2: Exponential and Logarithmic Functions (27–40%), and Unit 3: Trigonometric and Polar Functions (30–35%).',
        frqBreakdown:
            'Section 2 features four 6-point FRQs over 60 minutes: FRQ 1 (Function Concepts, calculator allowed), FRQ 2 (Modeling a Non-Periodic Context, calculator allowed), FRQ 3 (Modeling a Periodic Context, no calculator), and FRQ 4 (Symbolic Manipulations, no calculator).',
        calculatorTip:
            'Part A of Multiple Choice and FRQs 3–4 disallow calculators, whereas Part B and FRQs 1–2 require a graphing calculator for regression and function modeling.',
        prepTip:
            'Focus on polynomial, rational, exponential, logarithmic, and trigonometric modeling because FRQ #1 and FRQ #2 test function representations directly.',
        scoringContext:
            'With a 62.5% MCQ weight, strong multiple-choice accuracy creates a wide safety margin before entering the four 6-point FRQs.',
        lmsSteps: [
            {
                lmsName: 'AP Classroom Unit 1–3 Progress Checks',
                steps: [
                    'Separate your AP Classroom practice scores into Part A (28 non-calculator items) and Part B (12 graphing-calculator items) before summing your raw count out of 40.',
                    'Practice Unit 1–3 rate-of-change and asymptote justifications without a calculator so Part A pacing stays under 2.5 minutes per question.',
                    'Enter your combined Section 1 score above to see how many points you need across the four 6-point FRQs.',
                ],
            },
            {
                lmsName: 'FRQ #1–#4 Function Representation Drills',
                steps: [
                    'Drill FRQ 1 and FRQ 2 with a graphing calculator for exponential regression residuals, domain/range intervals, and inverse evaluations.',
                    'Rehearse FRQ 3 sinusoidal phase shifts and FRQ 4 log/trig identities strictly by hand, then compare your projected composite against the Target 5 preset.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Strong STEM Foundation (Target 5 on AP Precalculus)',
                scenario:
                    'Student handles non-calculator polynomial/trig MCQs accurately and earns consistent partial credit across all four 6-point FRQs.',
                input: { mcqCorrect: 34, frqScores: [17] },
                walkthroughNote:
                    'Averaging just over 4 out of 6 on each FRQ pairs with 85% MCQ accuracy to clear the 72-point 5 cutoff cleanly.',
            },
            {
                title: 'Solid Qualifying Pace (Target 3 on AP Precalculus)',
                scenario:
                    'Student scores 60% on Section 1 MCQs and picks up foundational modeling points on FRQs 1–4.',
                input: { mcqCorrect: 24, frqScores: [10] },
                walkthroughNote:
                    'Even with 10/24 on FRQs, the heavy 62.5% MCQ weight carries the composite comfortably past the 43-point qualifying threshold.',
            },
        ],
        subjectFaqs: [
            {
                q: 'Which sections of the AP Precalculus exam allow a graphing calculator?',
                a: 'A graphing calculator is required on Section 1 Part B (12 MCQs) and Section 2 Part A (FRQs 1 and 2). Calculators are strictly prohibited on Section 1 Part A (28 MCQs) and Section 2 Part B (FRQs 3 and 4).',
            },
        ],
        peerSlugs: ['ap-calculus-ab', 'ap-calculus-bc', 'ap-statistics'],
    },
    'ap-us-history': {
        discipline: 'AP History & Social Studies',
        seoTitle: 'AP U.S. History (APUSH) Score Calculator 2026 | ExamGhost',
        seoDescription:
            'Estimate your 1-5 APUSH score using 55 MCQs (40%), 3 SAQs (20%), DBQ (25%), and LEQ (15%) sliders on the 100-point composite scale with 2026 cutoffs.',
        aeoHook:
            'Written SAQ, DBQ, and LEQ responses drive 60% of the APUSH composite score, with historical cutoffs placing a 5 around 73/100 and a 3 around 45/100.',
        examFormatNote:
            'AP U.S. History (APUSH) weights 55 stimulus-based multiple-choice questions at 40%, 3 Short Answer Questions (SAQs) at 20%, the Document-Based Question (DBQ) at 25%, and the Long Essay Question (LEQ) at 15%.',
        unitWeights:
            'The APUSH CED spans 9 historical periods (1491 to present): Period 1 (4–6%), Period 2 (6–8%), Periods 3 through 8 (10–17% each, forming the bulk of the exam), and Period 9 (4–6%).',
        frqBreakdown:
            'Section 1B gives 40 minutes for 3 three-point SAQs (Q1 and Q2 required; choose Q3 or Q4). Section 2 gives 100 minutes total: a 7-point DBQ (Thesis 1, Contextualization 1, Evidence 3, Analysis and Reasoning 2) recommended at 60 minutes, plus a 6-point LEQ recommended at 40 minutes.',
        calculatorTip:
            'No calculator is used on APUSH. Section 1 allocates 55 minutes for MCQs and 40 minutes for 3 SAQs, followed by 100 minutes for the DBQ and LEQ.',
        prepTip:
            'Securing the thesis, contextualization, and document-sourcing points on the 7-point DBQ carries a full quarter of your composite score.',
        scoringContext:
            'Because 60% of the APUSH composite comes from written SAQ, DBQ, and LEQ rubrics, partial rubric points add up rapidly toward a 4 or 5.',
        lmsSteps: [
            {
                lmsName: 'AP Classroom Stimulus MCQ & SAQ Drills',
                steps: [
                    'Score released 55-question stimulus MCQ sets in AP Classroom to establish your baseline out of 40% composite weight.',
                    'Grade 3 SAQs using the ACE method (Answer, Cite specific historical evidence, Explain causation or continuity) on a 0–3 point rubric per question.',
                    'Prioritize Periods 3–8 (1754–1980), which carry 10–17% weight each.',
                ],
            },
            {
                lmsName: 'Timed 100-Minute DBQ + LEQ Practice',
                steps: [
                    'Spend the 15-minute reading period grouping all 7 DBQ documents into two or three analytical categories and tagging sourcing angles (HIPP).',
                    'Allocate 45 minutes to write the DBQ and 40 minutes for your strongest LEQ time period, then enter your rubric estimates above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'High-Scoring DBQ & MCQ Balance (Target 5 on APUSH)',
                scenario:
                    'Student earns 80% on stimulus MCQs, averages over 2/3 on SAQs, and hits 5.5/7 on the DBQ.',
                input: { mcqCorrect: 44, frqScores: [7, 5.5, 4.5] },
                walkthroughNote:
                    'Strong DBQ sourcing and outside evidence push the 100-point composite solidly past the 73-point 5 boundary.',
            },
            {
                title: 'Solid Qualifying Essay Structure (Target 3 on APUSH)',
                scenario:
                    'Student gets 30/55 MCQs right and reliably secures thesis, context, and baseline evidence points on the DBQ and LEQ.',
                input: { mcqCorrect: 30, frqScores: [5, 3.5, 3] },
                walkthroughNote:
                    'Even mid-range written scores (5/9 SAQ, 3.5/7 DBQ, 3/6 LEQ) combine with 30 MCQs to clear the 45-point 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'How is the 7-point APUSH DBQ rubric scored?',
                a: 'The College Board APUSH DBQ awards 1 point for a defensible thesis, 1 point for historical contextualization, up to 3 points for using documents plus one piece of outside evidence, and up to 2 points for sourcing (HIPP) at least two documents and demonstrating historical complexity.',
            },
        ],
        peerSlugs: ['ap-world-history', 'ap-english-language', 'ap-seminar'],
    },
    'ap-macroeconomics': {
        discipline: 'AP Economics',
        seoTitle: 'AP Macroeconomics Score Calculator 2026 Curve | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP Macro score using 60 MCQs (66.7%) and 3 FRQs (33.3%) on the 90-point composite scale with Target 5 and Target 3 curve presets.',
        aeoHook:
            'AP Macroeconomics uses a 90-point composite scale where 60 MCQs carry two-thirds (66.7%) of your score and roughly 68/90 typically earns a 5.',
        examFormatNote:
            'AP Macroeconomics scales to a 90-point composite where 60 multiple-choice questions supply two-thirds (66.7%) of the score and Section 2 splits across one 10-point long FRQ and two 5-point short FRQs.',
        unitWeights:
            'The AP Macro CED spans 6 units: Unit 1 Basic Economic Concepts (5–10%), Unit 2 Economic Indicators and the Business Cycle (12–17%), Unit 3 National Income and Price Determination (17–27%), Unit 4 Financial Sector (18–23%), Unit 5 Long-Run Consequences of Stabilization Policies (20–30%), and Unit 6 Open Economy and Forex (10–13%).',
        frqBreakdown:
            'Section 2 lasts 60 minutes (including a 10-minute reading period) with 3 FRQs totaling 20 raw points: FRQ 1 (10-point long question, 16.7% weight) plus FRQ 2 and FRQ 3 (5-point short questions, 16.6% combined weight).',
        calculatorTip:
            'Four-function calculators are permitted on AP Macroeconomics for spending multipliers, reserve ratios, and GDP deflator arithmetic.',
        prepTip:
            'Label every AD/AS, money market, loanable funds, and foreign exchange graph axis clearly because graphing points are awarded independently on FRQs.',
        scoringContext:
            'A 90-point composite scale means every multiple-choice question equals 1.0 composite point, while each FRQ point scales by roughly 1.5 composite points.',
        lmsSteps: [
            {
                lmsName: 'Graph & Multiplier Accuracy Drills',
                steps: [
                    'Practice drawing AD/AS, Phillips curve, money market, loanable funds, and foreign exchange graphs with exact axis labels (Price Level, Real GDP, Nominal Interest Rate).',
                    'Verify spending, tax, and money multiplier problems using a basic four-function calculator before checking AP Classroom solutions.',
                ],
            },
            {
                lmsName: 'Policy Shock Tracing Workflows',
                steps: [
                    'Trace fiscal and monetary policy chains step by step: policy action, interest rate shift, capital flows, and exchange-rate appreciation or depreciation.',
                    'Grade released FRQ 1 (10 pts) and FRQs 2–3 (5 pts each) against College Board scoring rubrics, then test scenarios on the 90-point scale above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Clean Graph & Policy Chain (Target 5 on AP Macro)',
                scenario:
                    'Student gets 50/60 MCQs right and earns strong partial credit across the long AD/AS FRQ and both short FRQs.',
                input: { mcqCorrect: 50, frqScores: [8, 7.5] },
                walkthroughNote:
                    'Because MCQs account for 60 of the 90 composite points, 50/60 plus 15.5/20 raw FRQ points easily exceeds the 68-point 5 cutoff.',
            },
            {
                title: 'Baseline Multiplier Mastery (Target 3 on AP Macro)',
                scenario:
                    'Student scores 34/60 on MCQs and picks up half the available FRQ points on graph setups and basic multipliers.',
                input: { mcqCorrect: 34, frqScores: [5, 4.5] },
                walkthroughNote:
                    'Reaching 48.3 out of 90 clears the 42-point qualifying 3 cutoff with room to spare.',
            },
        ],
        subjectFaqs: [
            {
                q: 'Why does AP Macroeconomics use a 90-point composite scale?',
                a: 'College Board historically weights AP Macroeconomics on a 90-point composite so each of the 60 multiple-choice questions equals 1.0 composite point (60 points, or 66.7%) and the 20 raw FRQ points scale by 1.5x to contribute the remaining 30 composite points (33.3%).',
            },
        ],
        peerSlugs: ['ap-statistics', 'ap-calculus-ab', 'ap-us-history'],
    },
    'ap-english-literature': {
        discipline: 'AP English',
        seoTitle: 'AP English Literature Score Calculator (2026) | ExamGhost',
        seoDescription:
            'Calculate your 1-5 AP Lit score using 55 passage MCQs (45%) and Poetry, Prose, and Literary Argument essays (55%) on the 100-point composite scale.',
        aeoHook:
            'Each of the three 6-point AP Literature essays carries ~18.3% of your composite score, where earning ~72/100 typically secures a 5 and ~44/100 earns a 3.',
        examFormatNote:
            'AP English Literature & Composition evaluates 55 passage-based MCQs at 45% alongside three 6-point analytical essays (Poetry Analysis, Prose Fiction Analysis, and Literary Argument) at 55% combined.',
        unitWeights:
            'The AP Lit CED organizes skills around Short Fiction I–III (42–49% of exam questions), Poetry I–III (36–45%), and Longer Fiction or Drama I–III (15–18%).',
        frqBreakdown:
            'Section 2 gives 2 hours (40 minutes recommended per essay) for three 6-point essays scored on the 0–1–4–1 analytic rubric: Q1 Poetry Analysis, Q2 Prose Fiction Analysis, and Q3 Literary Argument.',
        calculatorTip:
            'No calculator is permitted. Plan roughly 40 minutes per essay during the 2-hour Section 2 writing block.',
        prepTip:
            'All three essays share the 0–1–4–1 analytic rubric (Thesis, Evidence & Commentary, and Sophistication), so earning 4/6 across every essay pairs with ~70% MCQ to reach a 4 or 5.',
        scoringContext:
            'Because each essay is scored out of 6 points and contributes ~18.33% of your composite, avoiding an off-prompt thesis keeps your score stable.',
        lmsSteps: [
            {
                lmsName: 'Passage Annotation & Line-of-Reasoning Outlines',
                steps: [
                    'Annotate tonal shifts, speaker perspective, syntax patterns, and figurative contrasts in 55-question poetry and short-fiction MCQ sets.',
                    'Outline Q1 (Poetry) and Q2 (Prose) essays around a defensible interpretation rather than listing literary devices without commentary.',
                ],
            },
            {
                lmsName: 'Q3 Literary Argument Anchor Text Prep',
                steps: [
                    'Prepare 3 to 4 novels or plays of literary merit with memorized character arcs, settings, motifs, and ending scenes that fit diverse Q3 prompts.',
                    'Score practice essays against the 0–1–4–1 rubric (1 pt Thesis, 0–4 pts Evidence & Commentary, 1 pt Sophistication) and test your composite above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Consistent 4.5 Essays & Strong MCQ (Target 5 on AP Lit)',
                scenario:
                    'Student scores 43/55 on close-reading MCQs and earns 4.5, 4.5, and 4 out of 6 across the three essays.',
                input: { mcqCorrect: 43, frqScores: [4.5, 4.5, 4] },
                walkthroughNote:
                    'Consistent 4/6 Evidence & Commentary marks plus occasional Sophistication points clear the 72-point 5 boundary even without perfect 6/6 essays.',
            },
            {
                title: 'Reliable Thesis & Evidence (Target 3 on AP Lit)',
                scenario:
                    'Student answers 30/55 MCQs correctly and earns 3, 3, and 2.5 out of 6 on the three Section 2 essays.',
                input: { mcqCorrect: 30, frqScores: [3, 3, 2.5] },
                walkthroughNote:
                    'Securing the thesis point and 2/4 on Evidence & Commentary keeps the composite comfortably above the 44-point qualifying 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'How does the 0-1-4-1 AP Literature essay rubric work?',
                a: 'Every AP English Literature essay is scored out of 6 points: 0–1 point for a defensible thesis, 0–4 points for specific textual evidence and line-of-reasoning commentary, and 0–1 point for sophistication of style or complexity of interpretation.',
            },
        ],
        peerSlugs: ['ap-english-language', 'ap-seminar', 'ap-us-history'],
    },
    'ap-chemistry': {
        discipline: 'AP Physical Sciences',
        seoTitle: 'AP Chemistry Score Calculator (2026 Curve) | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP Chem score with 60 MCQs (50%), 3 long FRQs (32.6%), and 4 short FRQs (17.4%) on the 100-point composite curve. Free, no sign-up.',
        aeoHook:
            'AP Chemistry splits 50/50 between 60 MCQs and 7 FRQs (3 ten-point long + 4 four-point short), with historical cutoffs near 72/100 for a 5 and 42/100 for a 3.',
        examFormatNote:
            'AP Chemistry balances 60 MCQs (50% weight) with 3 ten-point long FRQs (32.6% weight) and 4 four-point short FRQs (17.4% weight) on a 100-point composite scale.',
        unitWeights:
            'The 9-unit AP Chemistry CED weights Unit 1 Atomic Structure (7–9%), Unit 2 Compound Structure (7–9%), Unit 3 Properties of Substances & Mixtures (18–22%), Unit 4 Chemical Reactions (7–9%), Unit 5 Kinetics (7–9%), Unit 6 Thermochemistry (7–9%), Unit 7 Equilibrium (7–9%), Unit 8 Acids & Bases (11–15%), and Unit 9 Thermodynamics & Electrochemistry (7–9%).',
        frqBreakdown:
            'Section 2 spans 105 minutes with 7 FRQs totaling 46 raw points: Questions 1–3 are 10-point long FRQs (~23 minutes each) and Questions 4–7 are 4-point short FRQs (~9 minutes each).',
        calculatorTip:
            'Scientific or graphing calculators are permitted across both Section 1 MCQ and Section 2 FRQ alongside the AP Chemistry periodic table and equations sheet.',
        prepTip:
            'Show units and equilibrium ICE setups in FRQs #1–#3 because method points are awarded even if a final arithmetic step is off.',
        scoringContext:
            'Historic AP Chemistry cutoffs place a 5 near 72/100 and a qualifying 3 near 42/100 due to multi-step thermodynamics and kinetics questions.',
        lmsSteps: [
            {
                lmsName: 'Equations Sheet & Sig-Fig Calibration',
                steps: [
                    'Practice Unit 3 intermolecular forces and Unit 8 titration curves using the official AP Chemistry Equations and Constants sheet.',
                    'Check stoichiometry and equilibrium sig figs with our Sig Fig Calculator because FRQ scoring deducts 1 point across an exam for major sig-fig errors.',
                ],
            },
            {
                lmsName: 'Long vs. Short FRQ Pacing',
                steps: [
                    'Time FRQs 1–3 at roughly 23 minutes each (30 raw points total) and FRQs 4–7 at roughly 9 minutes each (16 raw points total).',
                    'Verify your projected 100-point composite against the 42-point (3) and 72-point (5) thresholds above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Strong Stoichiometry & Equilibrium (Target 5 on AP Chem)',
                scenario:
                    'Student hits 47/60 on MCQs and earns 22/30 across the three long FRQs plus 12/16 on the four short FRQs.',
                input: { mcqCorrect: 47, frqScores: [22, 12] },
                walkthroughNote:
                    'Solid partial credit on titration, Kp, and electrochemistry sub-parts pairs with 78% MCQ accuracy to exceed 72/100.',
            },
            {
                title: 'Mid-Tier Qualifying Balance (Target 3 on AP Chem)',
                scenario:
                    'Student scores 30/60 on MCQs, 13/30 on long FRQs, and 7/16 on short FRQs.',
                input: { mcqCorrect: 30, frqScores: [13, 7] },
                walkthroughNote:
                    'Half of MCQ points plus ~43% of FRQ points produces 46.7/100, clearing the 42-point 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'Are calculators allowed on both AP Chemistry sections?',
                a: 'Yes. Since the 2023 College Board policy update, scientific or graphing calculators are permitted on both Section 1 (60 MCQs) and Section 2 (7 FRQs) alongside the periodic table and equations sheet.',
            },
        ],
        peerSlugs: ['ap-physics-1', 'ap-biology', 'ap-calculus-bc'],
    },
    'ap-seminar': {
        discipline: 'AP Capstone',
        seoTitle: 'AP Seminar Score Calculator (2026 Rubric) | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP Seminar score using PT1 (20%), PT2 (35%), EOC Part A (13.5%), and EOC Part B (31.5%) sliders on the 100-point composite scale.',
        aeoHook:
            'Through-course Performance Tasks PT1 (20%) and PT2 (35%) determine 55% of your AP Seminar score before exam day, with a 5 typically requiring ~76/100.',
        examFormatNote:
            'AP Seminar blends through-course Performance Task 1 (Team Project & Presentation, 20%), Performance Task 2 (Individual Research Essay & Presentation, 35%), End-of-Course Part A (3 Short-Answer Questions, 13.5%), and Part B (Evidence-Based Argument Essay, 31.5%).',
        unitWeights:
            'Unlike content-memorization courses, AP Seminar assesses the QUEST inquiry framework across all components: Question and Explore, Understand and Analyze, Evaluate Multiple Perspectives, Synthesize Ideas, and Team, Transform, and Transmit.',
        frqBreakdown:
            'PT1 splits into the Individual Research Report (10%) and Team Multimedia Presentation + Oral Defense (10%, 48 raw pts). PT2 splits into the Individual Written Argument, Multimedia Presentation, and Oral Defense (60 raw pts, 35%). Exam day comprises EOC Part A (3 SAQs, 15 raw pts, 30 min) and EOC Part B (Argument Essay, 24 raw pts, 90 min).',
        calculatorTip:
            'Instead of a 55-question MCQ section, this model maps End-of-Course Part A (3 questions worth 15 raw points) alongside PT1, PT2, and EOC Part B.',
        prepTip:
            'Because PT1 and PT2 together make up 55% of your AP Seminar score before exam day, polished citations and oral defense responses anchor a 4 or 5.',
        scoringContext:
            'AP Seminar uses one of the higher qualifying thresholds (~76/100 for a 5 and ~48/100 for a 3) because performance tasks are completed over several months.',
        lmsSteps: [
            {
                lmsName: 'PT1 & PT2 Rubric Milestone Audits',
                steps: [
                    'Check your PT1 Individual Research Report (1,200 words) and PT2 Individual Written Argument (2,000 words) against High-level rubric rows for source credibility and opposing perspectives.',
                    'Rehearse Oral Defense answers in Canvas or class workshops so your PT1 and PT2 combined 55% baseline stays high before May.',
                ],
            },
            {
                lmsName: 'Timed 2-Hour EOC Part A + Part B Simulation',
                steps: [
                    'Practice identifying an author’s main claim, line of reasoning, and evidence validity on EOC Part A in 30 minutes.',
                    'Spend 90 minutes synthesizing at least two stimulus sources into an evidence-based argument for EOC Part B, then check your 100-point composite above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'High PT1/PT2 & Strong EOC Essay (Target 5 on AP Seminar)',
                scenario:
                    'Student scores 40/48 on PT1, 50/60 on PT2, 12/15 on EOC Part A, and 18/24 on EOC Part B.',
                input: { mcqCorrect: 12, frqScores: [40, 50, 18] },
                walkthroughNote:
                    'Strong rubric marks on the 55%-weighted performance tasks carry the composite to 80.3/100, above the 76-point 5 cutoff.',
            },
            {
                title: 'Steady Qualifying Portfolio (Target 3 on AP Seminar)',
                scenario:
                    'Student earns mid-level rubric rows (28/48 PT1, 34/60 PT2) and solid EOC responses (8/15 Part A, 12/24 Part B).',
                input: { mcqCorrect: 8, frqScores: [28, 34, 12] },
                walkthroughNote:
                    'Reaching 54.5/100 clears the 48-point qualifying threshold for a 3.',
            },
        ],
        subjectFaqs: [
            {
                q: 'How much of my AP Seminar score comes from PT1 and PT2 before exam day?',
                a: 'Performance Task 1 (20%) and Performance Task 2 (35%) combine for 55% of your total AP Seminar score before you sit for the 2-hour End-of-Course exam (45%).',
            },
        ],
        peerSlugs: ['ap-english-language', 'ap-english-literature', 'ap-us-history'],
    },
    'ap-calculus-ab': {
        discipline: 'AP Mathematics',
        seoTitle: 'AP Calculus AB Score Calculator (2026 Curve) | ExamGhost',
        seoDescription:
            'Calculate your 1-5 AP Calc AB score using 45 MCQs (50%) and 6 nine-point FRQs (50%) on the official 108-point composite scale with 2026 curve presets.',
        aeoHook:
            'AP Calculus AB runs on a 108-point composite (45 MCQs = 54 pts, 6 FRQs = 54 pts), where ~70/108 typically earns a 5 and ~43/108 earns a qualifying 3.',
        examFormatNote:
            'AP Calculus AB runs on a 108-point composite scale split evenly: 45 multiple-choice questions (54 composite points via 1.2x multiplier) and 6 nine-point FRQs (54 composite points).',
        unitWeights:
            'The 8-unit AP Calculus AB CED weights Limits and Continuity (10–12%), Differentiation Basics (10–12%), Composite/Implicit/Inverse Differentiation (9–13%), Contextual Applications (10–15%), Analytical Applications of Differentiation (15–18%), Integration and Accumulation of Change (17–20%), Differential Equations (6–12%), and Applications of Integration (10–15%).',
        frqBreakdown:
            'Section 2 includes 6 FRQs worth 9 points each (90 minutes total): Part A (FRQs 1 and 2, 30 minutes, graphing calculator required) and Part B (FRQs 3–6, 60 minutes, non-calculator).',
        calculatorTip:
            'Graphing calculators are allowed only on Part B of Section 1 (15 MCQs) and Part A of Section 2 (FRQs #1 and #2).',
        prepTip:
            'Remember to justify extrema, concavity, and accumulation integrals with explicit derivative signs and units on every non-calculator FRQ.',
        scoringContext:
            'A composite around 70 out of 108 (roughly 65%) typically earns a 5 on AP Calculus AB, while ~43 out of 108 earns a qualifying 3.',
        lmsSteps: [
            {
                lmsName: 'Calculator vs. Non-Calculator Section Splits',
                steps: [
                    'Track accuracy separately across the 30 non-calculator MCQs (60 min) and 15 graphing-calculator MCQs (45 min).',
                    'Practice calculator-assisted numerical derivatives, definite integrals, and intersection root-finding for FRQs 1 and 2.',
                ],
            },
            {
                lmsName: 'Justification Rubric Practice',
                steps: [
                    'Write complete theorem conditions before applying IVT, MVT, or EVT on FRQs 3–6, and explicitly state sign changes for relative extrema.',
                    'Score 6 FRQs out of 54 points using released College Board rubrics, then test your 108-point composite above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Balanced 75% MCQ & 6/9 FRQ Average (Target 5 on Calc AB)',
                scenario:
                    'Student solves 34/45 MCQs and averages 6/9 points across all six FRQs (36/54).',
                input: { mcqCorrect: 34, frqScores: [36] },
                walkthroughNote:
                    '34 MCQs yield 40.8 composite points (34 x 1.2), and 36 FRQ points bring the total to 76.8/108, well above the 70-point 5 cutoff.',
            },
            {
                title: 'Qualifying Core Derivatives & Integrals (Target 3 on Calc AB)',
                scenario:
                    'Student answers 22/45 MCQs correctly and averages ~3.7/9 on FRQs (22/54).',
                input: { mcqCorrect: 22, frqScores: [22] },
                walkthroughNote:
                    '26.4 MCQ composite points plus 22 FRQ points reaches 48.4/108, clearing the 43-point 3 threshold.',
            },
        ],
        subjectFaqs: [
            {
                q: 'Which units carry the highest weight on AP Calculus AB?',
                a: 'Unit 6 (Integration and Accumulation of Change, 17–20%) and Unit 5 (Analytical Applications of Differentiation, 15–18%) carry the largest share of AP Calculus AB questions, followed by Units 4 and 8 (10–15% each).',
            },
        ],
        peerSlugs: ['ap-calculus-bc', 'ap-precalculus', 'ap-physics-1'],
    },
    'ap-calculus-bc': {
        discipline: 'AP Mathematics',
        seoTitle: 'AP Calculus BC Score Calculator (2026 Curve) | ExamGhost',
        seoDescription:
            'Calculate your 1-5 AP Calc BC score using 45 MCQs (50%) and 6 FRQs (50%) on the 108-point composite scale, including Taylor series FRQ #6 weighting.',
        aeoHook:
            'AP Calculus BC uses the 108-point composite scale with a generous curve (~66/108 for a 5 and ~41/108 for a 3) and awards an AB subscore automatically.',
        examFormatNote:
            'AP Calculus BC shares the 108-point composite structure (45 MCQs = 54 pts, 6 FRQs × 9 pts = 54 pts) while adding parametric, polar, vector, and Taylor series topics.',
        unitWeights:
            'AP Calculus BC covers all 8 AB units plus BC-exclusive integration techniques (integration by parts, partial fractions, improper integrals), Euler’s method and logistic models, Unit 9 Parametric/Polar/Vector Calculus (11–12%), and Unit 10 Infinite Sequences and Series (17–18%).',
        frqBreakdown:
            'Section 2 features 6 nine-point FRQs (FRQs 1–2 with calculator; FRQs 3–6 non-calculator). Three FRQs overlap with Calc AB topics, while BC-specific FRQs regularly target polar/parametric motion and FRQ #6 focuses on Taylor/Maclaurin series.',
        calculatorTip:
            'Graphing calculators are permitted on MCQ Part B (15 questions) and FRQs #1–#2; FRQs #3–#6 are strictly non-calculator.',
        prepTip:
            'FRQ #6 consistently focuses on Taylor and Maclaurin series convergence, error bounds, and interval of convergence. Mastering that single 9-point FRQ strongly boosts your 5 odds.',
        scoringContext:
            'AP Calculus BC historically uses a slightly lower 5 threshold (~66/108) than AB because of the faster pace and series content.',
        lmsSteps: [
            {
                lmsName: 'BC-Only Integration, Polar & Euler Drills',
                steps: [
                    'Drill integration by parts, partial fraction decomposition, improper integrals, and Euler step tables from AP Classroom Units 6, 7, and 9.',
                    'Practice polar area formulas (1/2 integral of r^2 d-theta) and parametric speed/arc-length setups with a graphing calculator for FRQ #1/#2.',
                ],
            },
            {
                lmsName: 'FRQ #6 Taylor Series Checklists',
                steps: [
                    'Memorize Maclaurin series for e^x, sin(x), cos(x), and 1/(1-x), then verify Ratio Test endpoint checks and Lagrange or Alternating Series error bounds.',
                    'Combine your 45-item MCQ score and 54-point FRQ estimate above to check your 108-point composite.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Strong Series & Polar Performance (Target 5 on Calc BC)',
                scenario:
                    'Student earns 33/45 on MCQs and 33/54 across the six FRQs, including solid points on FRQ #6 Taylor series.',
                input: { mcqCorrect: 33, frqScores: [33] },
                walkthroughNote:
                    '39.6 MCQ composite points plus 33 FRQ points gives 72.6/108, clearing the 66-point 5 threshold comfortably.',
            },
            {
                title: 'Solid AB Core + Partial Series Credit (Target 3 on Calc BC)',
                scenario:
                    'Student scores 21/45 on MCQs and 20/54 on FRQs.',
                input: { mcqCorrect: 21, frqScores: [20] },
                walkthroughNote:
                    '25.2 MCQ composite points plus 20 FRQ points reaches 45.2/108, above the 41-point 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'Do I still earn an AB subscore when I take AP Calculus BC?',
                a: 'Yes. College Board automatically reports an AP Calculus AB subscore (1–5) alongside your BC score based on the roughly 60% of Calc BC questions that test AB topics.',
            },
        ],
        peerSlugs: ['ap-calculus-ab', 'ap-physics-1', 'ap-computer-science-a'],
    },
    'ap-biology': {
        discipline: 'AP Life Sciences',
        seoTitle: 'AP Biology Score Calculator (2026 Curve) | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP Bio score using 60 MCQs (50%), 2 long FRQs (26.5%), and 4 short FRQs (23.5%) on the 100-point composite scale with 2026 cutoffs.',
        aeoHook:
            'AP Biology balances 60 MCQs (50%) with 2 long experimental-design FRQs (26.5%) and 4 short FRQs (23.5%), where ~74/100 earns a 5 and ~43/100 earns a 3.',
        examFormatNote:
            'AP Biology weights 60 multiple-choice questions at 50%, 2 nine-point long FRQs (experimental design and data analysis) at 26.5%, and 4 four-point short FRQs at 23.5%.',
        unitWeights:
            'The 8-unit AP Biology CED covers Unit 1 Chemistry of Life (8–11%), Unit 2 Cell Structure and Function (10–13%), Unit 3 Cellular Energetics (12–16%), Unit 4 Cell Communication and Cell Cycle (10–15%), Unit 5 Heredity (8–11%), Unit 6 Gene Expression and Regulation (12–16%), Unit 7 Natural Selection (13–20%), and Unit 8 Ecology (10–15%).',
        frqBreakdown:
            'Section 2 provides 90 minutes for 6 FRQs (34 raw points): Questions 1–2 are 9-point long FRQs focused on Interpreting/Evaluating Experimental Results and Graphing; Questions 3–6 are 4-point short FRQs covering Scientific Investigation, Conceptual Analysis, Model Analysis, and Data Analysis.',
        calculatorTip:
            'A four-function, scientific, or graphing calculator is allowed throughout the AP Biology exam for chi-square, Hardy-Weinberg, and water potential formulas.',
        prepTip:
            'Use the AP Biology Equations and Formulas sheet to verify standard error bars and chi-square degrees of freedom on FRQ #1 and FRQ #2.',
        scoringContext:
            'Scoring ~74% composite generally secures a 5 on AP Biology, while ~43% composite reaches a qualifying 3.',
        lmsSteps: [
            {
                lmsName: 'Quantitative Biology & Chi-Square Drills',
                steps: [
                    'Practice Hardy-Weinberg allele frequencies, water potential, surface-area-to-volume ratios, and chi-square p = 0.05 critical value tests using the official equations sheet.',
                    'Focus extra MCQ practice on Unit 7 Natural Selection (13–20%) and Units 3 & 6 (12–16% each).',
                ],
            },
            {
                lmsName: 'Long FRQ Graphing & Null-Hypothesis Practice',
                steps: [
                    'On FRQ #2, always plot labeled axes with units, appropriate scaling, error bars (+/- 2 SEM), and a clear statistical overlap comparison.',
                    'Enter your 60-item MCQ score and separate Long (18 pts) / Short (16 pts) FRQ scores above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Strong Data Analysis & Graphing (Target 5 on AP Bio)',
                scenario:
                    'Student gets 48/60 MCQs right and scores 14/18 on the two long FRQs plus 12/16 on the four short FRQs.',
                input: { mcqCorrect: 48, frqScores: [14, 12] },
                walkthroughNote:
                    '80% MCQ accuracy plus strong experimental-design points lifts the composite to 78.2/100, comfortably past the 74-point 5 cutoff.',
            },
            {
                title: 'Qualifying Core Concepts (Target 3 on AP Bio)',
                scenario:
                    'Student scores 32/60 on MCQs, 8/18 on long FRQs, and 8/16 on short FRQs.',
                input: { mcqCorrect: 32, frqScores: [8, 8] },
                walkthroughNote:
                    'Earning just over half on MCQs and ~47% of FRQ points produces 50.2/100, solidly above the 43-point 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'What should I include on AP Biology experimental design FRQs?',
                a: 'Explicitly identify the independent and dependent variables, state the control group (positive or negative), propose a testable null hypothesis, and explain how overlapping +/- 2 SEM error bars affect statistical significance.',
            },
        ],
        peerSlugs: ['ap-chemistry', 'ap-psychology', 'ap-statistics'],
    },
    'ap-psychology': {
        discipline: 'AP Social Sciences',
        seoTitle: 'AP Psychology Score Calculator (2026 Curve) | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP Psych score on the redesigned exam using 75 MCQs (66.7%), the 7-pt AAQ (16.7%), and the 7-pt EBQ (16.7%) on the 100-point scale.',
        aeoHook:
            'On the redesigned 5-unit AP Psychology exam, 75 MCQs carry 66.7% of the score alongside the 7-pt AAQ and 7-pt EBQ, with a 5 near 74/100.',
        examFormatNote:
            'The redesigned AP Psychology exam features 75 multiple-choice questions weighted at two-thirds (66.7%) and two 7-point FRQs (the Article Analysis Question (AAQ) and Evidence-Based Question (EBQ)) weighted at 33.3% combined.',
        unitWeights:
            'The redesigned 5-unit AP Psychology CED distributes weight evenly across all five units (15–25% each): Unit 1 Biological Bases of Behavior, Unit 2 Cognition, Unit 3 Development and Learning, Unit 4 Social Psychology and Personality, and Unit 5 Mental and Physical Health.',
        frqBreakdown:
            'Section 2 spans 70 minutes for two 7-point FRQs: the Article Analysis Question (AAQ, 25 minutes recommended, evaluating research design, variables, and statistics from a summarized study) and the Evidence-Based Question (EBQ, 50 minutes recommended including reading, synthesizing three research sources to support a claim).',
        calculatorTip:
            'A four-function calculator is permitted for basic descriptive statistics or correlation reasoning inside the AAQ.',
        prepTip:
            'In the EBQ and AAQ, explicitly name psychological concepts and tie each one back to the research design, confounding variables, or empirical evidence provided.',
        scoringContext:
            'With 75 MCQs driving two-thirds of the composite, strong vocabulary recall across biological bases, cognition, and clinical disorders sets up a 4 or 5.',
        lmsSteps: [
            {
                lmsName: 'Redesigned 5-Unit Concept & Research Method Drills',
                steps: [
                    'Review operational definitions, random assignment vs. random sampling, confounding variables, and p < 0.05 statistical significance across all 5 CED units.',
                    'Practice 75-item timed MCQ blocks because two-thirds of your AP Psych composite comes directly from Section 1.',
                ],
            },
            {
                lmsName: 'AAQ & EBQ Claim-Evidence-Reasoning Practice',
                steps: [
                    'On the AAQ, practice extracting mean/SD differences, ethics issues, and generalizability limits from a single study summary in 25 minutes.',
                    'On the EBQ, practice taking a clear stance supported by evidence from at least two provided sources and naming relevant psychological terms.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'High MCQ Recall & Crisp AAQ/EBQ (Target 5 on AP Psych)',
                scenario:
                    'Student gets 60/75 on MCQs and earns 5.5/7 on the AAQ plus 5/7 on the EBQ.',
                input: { mcqCorrect: 60, frqScores: [5.5, 5] },
                walkthroughNote:
                    '80% MCQ accuracy supplies 53.4 composite points, and 10.5/14 combined FRQ points pushes the total to 78.3/100, above the 74-point 5 cutoff.',
            },
            {
                title: 'Steady Terminology Foundation (Target 3 on AP Psych)',
                scenario:
                    'Student scores 43/75 on MCQs with 3.5/7 on the AAQ and 3/7 on the EBQ.',
                input: { mcqCorrect: 43, frqScores: [3.5, 3] },
                walkthroughNote:
                    '38.2 MCQ composite points plus 15.5 FRQ composite points reaches 53.7/100, clearing the 48-point 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'How did the AP Psychology FRQ format change into the AAQ and EBQ?',
                a: 'College Board replaced the older two-question concept-application/research-design FRQs with 75 MCQs (down from 100) and two 7-point structured analysis tasks: the Article Analysis Question (AAQ) and the Evidence-Based Question (EBQ).',
            },
        ],
        peerSlugs: ['ap-biology', 'ap-statistics', 'ap-us-history'],
    },
    'ap-world-history': {
        discipline: 'AP History & Social Studies',
        seoTitle: 'AP World History (WHAP) Score Calculator 2026 | ExamGhost',
        seoDescription:
            'Calculate your 1-5 AP World History (WHAP) score using 55 MCQs (40%), 3 SAQs (20%), DBQ (25%), and LEQ (15%) on the 100-point curve with 2026 cutoffs.',
        aeoHook:
            'WHAP weights 55 MCQs at 40% and written SAQ/DBQ/LEQ responses at 60%, with typical cutoffs near 73/100 for a 5 and 44/100 for a qualifying 3.',
        examFormatNote:
            'AP World History: Modern (WHAP) uses the standard AP History weights: 55 stimulus MCQs (40%), 3 SAQs worth 9 points (20%), a 7-point DBQ (25%), and a 6-point LEQ (15%).',
        unitWeights:
            'The 9-unit WHAP CED spans 1200 CE to present: Units 1–2 State Building & Cultural Exchange (c. 1200–1450) and Networks of Exchange (8–10% each), Units 3–6 Land-Based Empires, Transoceanic Interconnections, Revolutions, and Industrialization (12–15% each), and Units 7–9 Global Conflict, Cold War/Decolonization, and Globalization (8–10% each).',
        frqBreakdown:
            'Section 1B allocates 40 minutes for 3 three-point SAQs. Section 2 allocates 100 minutes for the 7-point DBQ (60 minutes recommended, 25% of exam) and 6-point LEQ (40 minutes recommended, 15% of exam).',
        calculatorTip:
            'No calculator is used. Organize your 100-minute Section 2 block with ~60 minutes for the DBQ and ~40 minutes for the LEQ.',
        prepTip:
            'Compare global empires, trade networks, and industrialization waves across regions (1200 CE–present) to earn complexity and contextualization points reliably.',
        scoringContext:
            'Roughly 73/100 composite earns a 5 on WHAP, and ~44/100 composite aligns with a qualifying 3.',
        lmsSteps: [
            {
                lmsName: 'Cross-Regional Comparison Matrices',
                steps: [
                    'Build comparison charts across major WHAP eras (1200–1450, 1450–1750, 1750–1900, 1900–present) focusing on Units 3–6 (12–15% weight each).',
                    'Practice primary-source stimulus MCQs in AP Classroom to aim for 40+ correct out of 55.',
                ],
            },
            {
                lmsName: 'DBQ Grouping & Sourcing Drills',
                steps: [
                    'Practice sourcing at least 3–4 DBQ documents using HIPP (Historical Situation, Intended Audience, Purpose, Point of View) to safeguard the 2 reasoning/sourcing points.',
                    'Pair outside historical evidence with a clear comparative or causation LEQ thesis, then estimate your 100-point composite above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Strong DBQ & Cross-Regional Essays (Target 5 on WHAP)',
                scenario:
                    'Student scores 43/55 on MCQs, 7/9 on SAQs, 5.5/7 on the DBQ, and 4.5/6 on the LEQ.',
                input: { mcqCorrect: 43, frqScores: [7, 5.5, 4.5] },
                walkthroughNote:
                    'Strong rubric execution across the 60% written sections brings the composite to 77.7/100, clearing the 73-point 5 cutoff.',
            },
            {
                title: 'Balanced Qualifying Essay Run (Target 3 on WHAP)',
                scenario:
                    'Student answers 29/55 MCQs and earns 5/9 SAQ, 3.5/7 DBQ, and 3/6 LEQ.',
                input: { mcqCorrect: 29, frqScores: [5, 3.5, 3] },
                walkthroughNote:
                    'Reaching 52.2/100 puts the student comfortably above the 44-point qualifying 3 line.',
            },
        ],
        subjectFaqs: [
            {
                q: 'Which time periods carry the highest weight on AP World History (WHAP)?',
                a: 'Units 3 through 6 (1450–1900, covering Land-Based Empires, Transoceanic Interconnections, Revolutions, and Consequences of Industrialization) carry 12–15% each and account for roughly half of the exam.',
            },
        ],
        peerSlugs: ['ap-us-history', 'ap-english-language', 'ap-seminar'],
    },
    'ap-computer-science-a': {
        discipline: 'AP Computer Science',
        seoTitle: 'AP Computer Science A Score Calculator (2026) | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP CSA score using 40 Java MCQs (50%) and 4 nine-point FRQs (50%) on the 80-point composite scale with Target 5 and Target 3 presets.',
        aeoHook:
            'AP Computer Science A scales 40 Java MCQs and 4 nine-point FRQs equally onto an 80-point composite, where ~62/80 earns a 5 and ~37/80 earns a 3.',
        examFormatNote:
            'AP Computer Science A uses an 80-point composite scale split 50/50 between 40 multiple-choice questions (40 pts) and 4 nine-point Java Free-Response Questions (36 raw pts scaled to 40 pts).',
        unitWeights:
            'The 10-unit AP CSA Java CED weights Primitive Types (2.5–5%), Using Objects (5–7.5%), Boolean Expressions and if Statements (15–17.5%), Iteration (17.5–22.5%), Writing Classes (5–7.5%), Array (10–15%), ArrayList (2.5–7.5%), 2D Array (7.5–10%), Inheritance (5–10%), and Recursion (5–7.5%).',
        frqBreakdown:
            'Section 2 spans 90 minutes for 4 nine-point Java FRQs (36 raw points): FRQ 1 Methods and Control Structures, FRQ 2 Class Design, FRQ 3 Array/ArrayList, and FRQ 4 2D Array.',
        calculatorTip:
            'No calculator is allowed. You receive the AP CSA Java Quick Reference showing String, Math, Integer, Double, and ArrayList methods.',
        prepTip:
            'Check loop bounds, null guards, and 2D array row/column indexing carefully on FRQs because minor off-by-one slips only deduct 1 point when the overall algorithm is sound.',
        scoringContext:
            'On the 80-point AP CSA composite scale, roughly 62/80 earns a 5 and ~37/80 earns a 3.',
        lmsSteps: [
            {
                lmsName: 'Hand-Tracing Java Loops & Recursion Trees',
                steps: [
                    'Trace nested loops, String substring indices, and recursive call stacks on paper using the AP CSA Java Quick Reference.',
                    'Focus extra MCQ drills on Iteration (17.5–22.5%) and Boolean/if logic (15–17.5%), which together drive over a third of Section 1.',
                ],
            },
            {
                lmsName: 'Timed 4-FRQ Handwriting Drills',
                steps: [
                    'Practice writing exact method headers, constructors, ArrayList traversals (avoiding ConcurrentModification/index-skip bugs on remove), and row-major 2D array loops by hand.',
                    'Score each FRQ out of 9 against College Board canonical solutions and check your 80-point composite above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Clean Java Algorithms & Tracing (Target 5 on AP CSA)',
                scenario:
                    'Student scores 34/40 on Java MCQs and averages 7/9 across the four FRQs (28/36).',
                input: { mcqCorrect: 34, frqScores: [28] },
                walkthroughNote:
                    '34 MCQ points plus 31.11 scaled FRQ points yields 65.1/80, clearing the 62-point 5 cutoff.',
            },
            {
                title: 'Solid Control Flow & Arrays (Target 3 on AP CSA)',
                scenario:
                    'Student solves 22/40 MCQs and earns 17/36 raw FRQ points.',
                input: { mcqCorrect: 22, frqScores: [17] },
                walkthroughNote:
                    '22 MCQ points plus 18.89 scaled FRQ points gives 40.9/80, clearing the 37-point 3 boundary.',
            },
        ],
        subjectFaqs: [
            {
                q: 'What are the four standard FRQ types on AP Computer Science A?',
                a: 'AP CSA always tests four 9-point Java FRQs in order: Question 1 (Methods and Control Structures), Question 2 (Class Design), Question 3 (Array and ArrayList), and Question 4 (2D Array).',
            },
        ],
        peerSlugs: ['ap-calculus-bc', 'ap-statistics', 'ap-physics-1'],
    },
    'ap-statistics': {
        discipline: 'AP Mathematics',
        seoTitle: 'AP Statistics Score Calculator (2026 Curve) | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP Stats score with 40 MCQs (50%), 5 standard FRQs (37.5%), and Investigative Task FRQ #6 (12.5%) on the 100-point composite scale.',
        aeoHook:
            'AP Statistics weights 40 MCQs at 50%, standard FRQs #1–#5 at 37.5%, and Investigative Task FRQ #6 at 12.5%, with a 5 typically near 68/100.',
        examFormatNote:
            'AP Statistics combines 40 MCQs (50% weight) with 5 four-point standard FRQs (37.5% weight) and FRQ #6, the 4-point Investigative Task (12.5% weight).',
        unitWeights:
            'The 9-unit AP Statistics CED covers Exploring One-Variable Data (15–23%), Exploring Two-Variable Data (5–7%), Collecting Data (12–15%), Probability/Random Variables/Distributions (10–20%), Sampling Distributions (7–12%), Inference for Proportions (12–15%), Inference for Means (10–18%), Chi-Square (2–5%), and Inference for Slopes (2–5%).',
        frqBreakdown:
            'Section 2 spans 90 minutes for 6 four-point FRQs graded E (Essentially Correct = 1 pt), P (Partially Correct = 0.5 pt), or I (Incorrect = 0 pt). FRQs 1–5 (~12 minutes each) make up 37.5% (7.5% each), while FRQ 6 Investigative Task (~25 minutes) carries 12.5% by itself.',
        calculatorTip:
            'A graphing calculator with statistical distributions, confidence intervals, and hypothesis tests is expected across the entire exam.',
        prepTip:
            'Always state assumptions/conditions, test statistic, p-value, and context-specific conclusion ("Because p < alpha, we reject H0...") to earn full E (Essentially Correct) credit on inference FRQs.',
        scoringContext:
            'Even if FRQ #6 feels unfamiliar, earning 3s on standard FRQs #1–#5 alongside 68%+ MCQ typically keeps you in 4 or 5 territory.',
        lmsSteps: [
            {
                lmsName: 'Four-Step Inference Checklist',
                steps: [
                    'Follow State, Plan, Do, Conclude on every confidence interval and hypothesis test FRQ, checking Random, 10% Independence, and Normal/Large Counts conditions explicitly.',
                    'Practice interpreting slope, R^2, and residuals in context using our Curve Fitting Calculator.',
                ],
            },
            {
                lmsName: 'FRQ #6 Investigative Task Practice',
                steps: [
                    'Reserve 25 minutes of Section 2 for FRQ #6 because its 12.5% weight equals nearly two standard FRQs.',
                    'Score FRQs 1–5 out of 20 and FRQ 6 out of 4 using College Board E/P/I rubrics, then test your composite above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Strong Inference & Solid FRQ #6 (Target 5 on AP Stats)',
                scenario:
                    'Student hits 31/40 on MCQs, averages 3/4 on standard FRQs #1–#5 (15/20), and earns 2.5/4 on Investigative Task FRQ #6.',
                input: { mcqCorrect: 31, frqScores: [15, 2.5] },
                walkthroughNote:
                    '38.75 MCQ composite points plus 28.13 standard FRQ and 7.81 FRQ #6 points yields 74.7/100, comfortably past the 68-point 5 cutoff.',
            },
            {
                title: 'Steady Standard FRQs (Target 3 on AP Stats)',
                scenario:
                    'Student scores 20/40 on MCQs, 9/20 across FRQs #1–#5, and 1.5/4 on FRQ #6.',
                input: { mcqCorrect: 20, frqScores: [9, 1.5] },
                walkthroughNote:
                    '25 MCQ points plus 21.57 FRQ composite points reaches 46.6/100, clearing the 40-point 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'Why is FRQ #6 (Investigative Task) weighted separately in the AP Statistics calculator?',
                a: 'College Board weights each standard FRQ (#1–#5) at 7.5% of the total exam (37.5% combined), whereas FRQ #6 alone accounts for 12.5% (equivalent to 1.67x a standard FRQ) because it asks you to extend statistical reasoning to a novel problem.',
            },
        ],
        peerSlugs: ['ap-precalculus', 'ap-macroeconomics', 'ap-psychology'],
    },
    'ap-physics-1': {
        discipline: 'AP Physical Sciences',
        seoTitle: 'AP Physics 1 Score Calculator (2026 Curve) | ExamGhost',
        seoDescription:
            'Calculate your 1-5 AP Physics 1 score using 40 MCQs (50%) and 4 FRQs totaling 40 points (50%) on the 100-point composite scale with 2026 curve cutoffs.',
        aeoHook:
            'The updated 8-unit AP Physics 1 exam weights 40 MCQs and 4 FRQs (40 raw pts) at 50% each, with typical cutoffs near 69/100 for a 5 and 39/100 for a 3.',
        examFormatNote:
            'AP Physics 1 uses a 100-point composite split evenly: 40 multiple-choice questions (50%) and 4 Free-Response Questions totaling 40 raw points (50%).',
        unitWeights:
            'The updated 8-unit algebra-based AP Physics 1 CED (including Fluids) weights Kinematics (10–15%), Force and Translational Dynamics (18–23%), Work/Energy/Power (18–23%), Linear Momentum (10–15%), Torque and Rotational Dynamics (10–15%), Energy and Momentum of Rotating Systems (5–8%), Oscillations (5–8%), and Fluids (10–15%).',
        frqBreakdown:
            'Section 2 provides 100 minutes for 4 distinct FRQ types totaling 40 raw points: Mathematical Routines, Translation Between Representations, Experimental Design and Analysis, and Qualitative/Quantitative Translation.',
        calculatorTip:
            'Scientific or graphing calculators are permitted on both sections along with the AP Physics 1 table of equations.',
        prepTip:
            'Practice paragraph-length qualitative explanations and experimental design FRQs using conservation of energy, momentum, and rotational dynamics.',
        scoringContext:
            'Because AP Physics 1 emphasizes conceptual justification over plug-and-chug arithmetic, a composite around 69/100 generally yields a 5 and ~39/100 earns a 3.',
        lmsSteps: [
            {
                lmsName: 'Free-Body Diagram & Conservation Law Drills',
                steps: [
                    'Solve kinematics, force, energy, torque, and fluid pressure problems symbolically before substituting numbers.',
                    'Focus extra MCQ practice on Forces (18–23%) and Work/Energy/Power (18–23%), which represent ~40% of Section 1.',
                ],
            },
            {
                lmsName: 'Experimental Design & Representation FRQs',
                steps: [
                    'Practice sketching linearized experimental graphs (e.g., T^2 vs. L) and writing concise cause-and-effect justifications without contradictions.',
                    'Enter your 40-item MCQ score and 40-point FRQ total above to check your 100-point composite.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Strong Symbolic Reasoning (Target 5 on AP Physics 1)',
                scenario:
                    'Student solves 31/40 MCQs and earns 28/40 raw points across the four FRQs.',
                input: { mcqCorrect: 31, frqScores: [28] },
                walkthroughNote:
                    '38.75 MCQ composite points plus 35 FRQ composite points gives 73.8/100, exceeding the 69-point 5 boundary.',
            },
            {
                title: 'Qualifying Core Mechanics (Target 3 on AP Physics 1)',
                scenario:
                    'Student answers 19/40 MCQs correctly and earns 16/40 on Section 2 FRQs.',
                input: { mcqCorrect: 19, frqScores: [16] },
                walkthroughNote:
                    '23.75 MCQ points plus 20 FRQ points produces 43.8/100, comfortably past the 39-point 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'What topics and FRQ formats appear on the updated AP Physics 1 exam?',
                a: 'The updated 8-unit AP Physics 1 framework includes Fluids (Unit 8, 10–15%) alongside mechanics and uses 40 MCQs (80 min) plus 4 FRQs totaling 40 raw points (100 min): Mathematical Routines, Translation Between Representations, Experimental Design, and Qualitative/Quantitative Translation.',
            },
        ],
        peerSlugs: ['ap-chemistry', 'ap-calculus-ab', 'ap-calculus-bc'],
    },
    'ap-english-language': {
        discipline: 'AP English',
        seoTitle: 'AP English Language Score Calculator (2026) | ExamGhost',
        seoDescription:
            'Estimate your 1-5 AP Lang score using 45 MCQs (45%) and Synthesis, Rhetorical Analysis, and Argument essays (55%) on the 100-point composite scale.',
        aeoHook:
            'AP English Language combines 45 rhetorical MCQs (45%) with Synthesis, Rhetorical Analysis, and Argument essays (55%), where ~72/100 earns a 5.',
        examFormatNote:
            'AP English Language & Composition pairs 45 rhetorical reading and writing MCQs (45% weight) with three 6-point essays (Synthesis, Rhetorical Analysis, and Argument) totaling 55% weight.',
        unitWeights:
            'The 9-unit AP Lang skills spiral tests Rhetorical Situation, Claims and Evidence, Reasoning and Organization, and Style across Reading questions (23–25 items analyzing nonfiction passages) and Writing questions (20–22 items evaluating revision choices).',
        frqBreakdown:
            'Section 2 spans 2 hours 15 minutes (including a 15-minute reading period) for three 6-point essays on the 0–1–4–1 rubric: Q1 Synthesis (combining at least 3 of 6–7 sources), Q2 Rhetorical Analysis, and Q3 Argument.',
        calculatorTip:
            'No calculator is used. Reserve 15 minutes at the start of Section 2 to read and annotate the Synthesis packet before drafting.',
        prepTip:
            'In Rhetorical Analysis, connect specific speaker choices (diction, contrast, appeals) directly to audience impact rather than merely summarizing the passage.',
        scoringContext:
            'Averaging 4/6 across the three essays combined with ~72% on the 45 MCQs puts you squarely in the 4–5 range.',
        lmsSteps: [
            {
                lmsName: 'Timed Synthesis Packet Annotation',
                steps: [
                    'Use the 15-minute reading period to label each Synthesis source’s position, qualification, and bias, selecting 3+ sources that converse with each other.',
                    'Practice 20–22 Writing revision MCQs in AP Classroom to pick up fast points on transitions, conciseness, and claim placement.',
                ],
            },
            {
                lmsName: 'Rhetorical Choices vs. Summary Audits',
                steps: [
                    'On Q2 Rhetorical Analysis, frame body paragraphs chronologically around what the speaker does and why that choice moves the specific audience.',
                    'Score each essay on the 0–1–4–1 rubric and verify your composite score above.',
                ],
            },
        ],
        exampleScenarios: [
            {
                title: 'Strong Rhetorical Analysis & Synthesis (Target 5 on AP Lang)',
                scenario:
                    'Student earns 36/45 on MCQs and 4.5, 4.5, and 4 out of 6 on the three Section 2 essays.',
                input: { mcqCorrect: 36, frqScores: [4.5, 4.5, 4] },
                walkthroughNote:
                    '36/45 MCQs supply 36 composite points, and averaging ~4.33/6 across the essays yields 75.7/100, clearing the 72-point 5 threshold.',
            },
            {
                title: 'Qualifying Thesis & Source Integration (Target 3 on AP Lang)',
                scenario:
                    'Student scores 24/45 on MCQs and 3, 3, and 2.5 out of 6 on the essays.',
                input: { mcqCorrect: 24, frqScores: [3, 3, 2.5] },
                walkthroughNote:
                    '24 MCQ composite points plus 26 FRQ composite points brings the total to 50.0/100, above the 44-point 3 cutoff.',
            },
        ],
        subjectFaqs: [
            {
                q: 'How is the 15-minute reading period used on AP English Language?',
                a: 'The 15-minute reading period at the start of Section 2 is intended for reading the 6–7 sources in Question 1 (Synthesis) and outlining your argument before you begin the 2 hours of essay writing.',
            },
        ],
        peerSlugs: ['ap-english-literature', 'ap-seminar', 'ap-us-history'],
    },
};

export function getApExamSeoMeta(exam: ApExamConfig): {
    title: string;
    description: string;
} {
    const note = SUBJECT_NOTES[exam.slug];
    if (note) {
        return {
            title: note.seoTitle,
            description: note.seoDescription,
        };
    }

    const mcqPct = Math.round(exam.mcqWeight * 1000) / 10;
    return {
        title: `${exam.name} (2026 Curve) | ExamGhost`,
        description: `Estimate your 1-5 ${exam.shortName} exam score using Section 1 (${exam.mcqCount} items, ${mcqPct}%) and Section 2 FRQ sliders on the ${exam.compositeMax}-point composite scale.`,
    };
}

export function getApExamEducationalProps(
    exam: ApExamConfig,
    allExams: ApExamConfig[],
    relatedTools: ToolEducationalProps['relatedTools'],
    relatedLinks: { label: string; href: string }[]
): Omit<ToolEducationalProps, 'relatedTools' | 'relatedLinks'> & {
    relatedTools: ToolEducationalProps['relatedTools'];
    relatedLinks: { label: string; href: string }[];
    aeoSummary: string;
    pageTitle: string;
    pageDescription: string;
    h1: string;
} {
    const seoMeta = getApExamSeoMeta(exam);
    const mcqPct = Math.round(exam.mcqWeight * 1000) / 10;
    const frqTotalPct = Math.round((1 - exam.mcqWeight) * 1000) / 10;

    const note = SUBJECT_NOTES[exam.slug];

    const peerLinks = (note?.peerSlugs ?? [])
        .map((slug) => allExams.find((e) => e.slug === slug))
        .filter((e): e is ApExamConfig => Boolean(e))
        .map((e) => ({
            label: `${e.shortName} Calculator`,
            href: `/tools/ap-score-calculator/${e.slug}`,
        }));

    const formulaLines = [
        `MCQ Weighted = (MCQ_Correct / ${exam.mcqCount}) * ${exam.mcqWeight} * ${exam.compositeMax}`,
        ...exam.frqSections.map(
            (s, i) => `FRQ_${i + 1} Weighted = (FRQ_${i + 1}_Raw / ${s.maxPoints}) * ${s.weight} * ${exam.compositeMax}`
        ),
        `Composite (out of ${exam.compositeMax}) = MCQ Weighted + Sum(FRQ Weighted)`,
    ].join('\n');

    const bandMax = (minVal: number, nextCutoff: number) =>
        Math.max(minVal, Number((nextCutoff - 0.1).toFixed(1)));
    const cutoffRows: string[][] = [
        ['5 (Extremely Well Qualified)', `${exam.cutoffs[5]} - ${exam.compositeMax}`, `${Math.round((exam.cutoffs[5] / exam.compositeMax) * 100)}% - 100%`],
        ['4 (Well Qualified)', `${exam.cutoffs[4]} - ${bandMax(exam.cutoffs[4], exam.cutoffs[5])}`, `${Math.round((exam.cutoffs[4] / exam.compositeMax) * 100)}% - ${Math.round((bandMax(exam.cutoffs[4], exam.cutoffs[5]) / exam.compositeMax) * 100)}%`],
        ['3 (Qualified)', `${exam.cutoffs[3]} - ${bandMax(exam.cutoffs[3], exam.cutoffs[4])}`, `${Math.round((exam.cutoffs[3] / exam.compositeMax) * 100)}% - ${Math.round((bandMax(exam.cutoffs[3], exam.cutoffs[4]) / exam.compositeMax) * 100)}%`],
        ['2 (Possibly Qualified)', `${exam.cutoffs[2]} - ${bandMax(exam.cutoffs[2], exam.cutoffs[3])}`, `${Math.round((exam.cutoffs[2] / exam.compositeMax) * 100)}% - ${Math.round((bandMax(exam.cutoffs[2], exam.cutoffs[3]) / exam.compositeMax) * 100)}%`],
        ['1 (No Recommendation)', `0 - ${bandMax(0, exam.cutoffs[2])}`, `0% - ${Math.round((bandMax(0, exam.cutoffs[2]) / exam.compositeMax) * 100)}%`],
    ];

    const coreFaqs: ToolFaqItem[] = [
        {
            q: `What composite score do I need for a 5 on ${exam.shortName}?`,
            a: `Based on released ${exam.shortName} scoring guidelines, a composite score of ${exam.cutoffs[5]} or higher out of ${exam.compositeMax} (${Math.round((exam.cutoffs[5] / exam.compositeMax) * 100)}%+) typically earns a 5, while ${exam.cutoffs[3]} or higher earns a qualifying 3.`,
        },
        {
            q: `How are Section 1 and Section 2 weighted on ${exam.shortName}?`,
            a: `Section 1 (${exam.mcqLabel ?? `${exam.mcqCount} Multiple-Choice Questions`}) accounts for ${mcqPct}% of your ${exam.shortName} composite score, and Section 2 (${exam.frqSections.map((s) => s.label).join(', ')}) accounts for the remaining ${frqTotalPct}%.`,
        },
        {
            q: `Is there a guessing penalty on the ${exam.shortName} multiple-choice section?`,
            a: `No. College Board does not deduct points for wrong multiple-choice answers on ${exam.shortName}, so your Section 1 score depends strictly on the number of correct answers out of ${exam.mcqCount}.`,
        },
        {
            q: `How accurate are online ${exam.shortName} score curve calculators?`,
            a: `College Board calibrates exact score boundaries after each May administration through statistical equating. Using historical ${exam.compositeMax}-point composite cutoffs (${exam.cutoffs[5]}/${exam.cutoffs[4]}/${exam.cutoffs[3]}/${exam.cutoffs[2]}) gives a reliable planning estimate within a few points.`,
        },
    ];

    const faqs = [...coreFaqs, ...(note?.subjectFaqs ?? [])];

    const workedExamples = note
        ? note.exampleScenarios.map((ex) => {
              const res = calculateApScore(exam, ex.input);
              const frqTotalWeighted = res.frqBreakdowns
                  .reduce((sum, item) => sum + item.weightedPoints, 0)
                  .toFixed(1);
              return {
                  title: ex.title,
                  scenario: ex.scenario,
                  inputs: [
                      `Section 1: ${res.mcqCorrect} / ${exam.mcqCount} (${mcqPct}%)`,
                      ...res.frqBreakdowns.map((f) => `${f.label}: ${f.raw} / ${f.maxPoints}`),
                  ],
                  result: `Composite = ${res.compositeScore} / ${exam.compositeMax} -> AP Score ${res.apScore}`,
                  walkthrough: `Section 1 contributes ${res.mcqWeightedPoints} points and Section 2 contributes ${frqTotalWeighted} points (${res.compositeScore} / ${exam.compositeMax}). ${ex.walkthroughNote}`,
              };
          })
        : (() => {
              const target5Input = buildApPresetInputs(exam, 'target-5');
              const target5Res = calculateApScore(exam, target5Input);
              const target3Input = buildApPresetInputs(exam, 'target-3');
              const target3Res = calculateApScore(exam, target3Input);
              return [
                  {
                      title: `Target 5 Scenario on ${exam.shortName}`,
                      scenario: `Strong performance across both Section 1 (${target5Input.mcqCorrect}/${exam.mcqCount}) and Section 2 FRQs.`,
                      inputs: [
                          `Section 1: ${target5Input.mcqCorrect} / ${exam.mcqCount} (${mcqPct}%)`,
                          ...target5Res.frqBreakdowns.map((f) => `${f.label}: ${f.raw} / ${f.maxPoints}`),
                      ],
                      result: `Composite = ${target5Res.compositeScore} / ${exam.compositeMax} -> AP Score ${target5Res.apScore}`,
                      walkthrough: `Section 1 contributes ${target5Res.mcqWeightedPoints} points and Section 2 contributes ${target5Res.frqBreakdowns.reduce((a, b) => a + b.weightedPoints, 0).toFixed(1)} points, clearing the ${exam.cutoffs[5]}-point threshold for a 5.`,
                  },
                  {
                      title: `Target 3 Qualifying Scenario on ${exam.shortName}`,
                      scenario: 'Balanced mid-tier performance aiming for college-credit qualifying score.',
                      inputs: [
                          `Section 1: ${target3Input.mcqCorrect} / ${exam.mcqCount} (${mcqPct}%)`,
                          ...target3Res.frqBreakdowns.map((f) => `${f.label}: ${f.raw} / ${f.maxPoints}`),
                      ],
                      result: `Composite = ${target3Res.compositeScore} / ${exam.compositeMax} -> AP Score ${target3Res.apScore}`,
                      walkthrough: `Combining ${target3Res.mcqWeightedPoints} MCQ composite points with FRQ rubric points reaches ${target3Res.compositeScore} out of ${exam.compositeMax}, clearing the ${exam.cutoffs[3]}-point threshold for a 3.`,
                  },
              ];
          })();

    const lmsSteps: ToolLmsStepGroup[] = note
        ? note.lmsSteps
        : [
              {
                  lmsName: `AP Classroom & ${exam.shortName} Practice`,
                  steps: [
                      `Open AP Classroom or a released ${exam.shortName} practice exam to count your raw Section 1 score out of ${exam.mcqCount}.`,
                      'Grade each FRQ against official College Board scoring guidelines to enter realistic raw rubric points.',
                      'Compare Target 3 and Target 5 presets above to identify which section yields the fastest composite gains.',
                  ],
              },
              {
                  lmsName: 'Canvas & Khan Academy Study Prep',
                  steps: [
                      `Pair your weak ${exam.shortName} units in Canvas or Khan Academy with focused FRQ drills.`,
                      'Use our AI Study Schedule Generator or AI Flashcard Generator to build spaced review before exam week.',
                  ],
              },
          ];

    const overviewParagraphs = note
        ? [
              note.examFormatNote,
              note.unitWeights,
              note.frqBreakdown,
              `${note.scoringContext} ${note.calculatorTip}`,
              note.prepTip,
          ]
        : [
              `${exam.name} combines Section 1 (${exam.mcqCount} items) with Section 2 free-response tasks on a ${exam.compositeMax}-point composite scale.`,
              `Estimated composite cutoffs map ${exam.cutoffs[5]}+ to a 5 and ${exam.cutoffs[3]}+ to a qualifying 3.`,
          ];

    return {
        pageTitle: seoMeta.title,
        pageDescription: seoMeta.description,
        h1: exam.name,
        aeoSummary: note
            ? `Calculate your projected 1-5 ${exam.shortName} score in your browser with no sign-up using Section 1 (${mcqPct}% weight) and Section 2 sliders (${frqTotalPct}% weight). ${note.aeoHook}`
            : `Calculate your projected 1-5 ${exam.shortName} score directly in your browser without creating an account. Adjust Section 1 (${mcqPct}% weight) and Section 2 FRQ sliders (${frqTotalPct}% weight) to test your ${exam.compositeMax}-point composite against historical cutoffs.`,
        howItWorksTitle: `How ${exam.shortName} scoring and composite curves work`,
        overviewParagraphs,
        howItWorksSteps: [
            {
                title: `Set your Section 1 score (/${exam.mcqCount})`,
                detail: `Drag the Section 1 slider or type your raw correct count out of ${exam.mcqCount} (${mcqPct}% of the ${exam.shortName} composite).`,
            },
            {
                title: 'Adjust each FRQ section',
                detail: `Score each free-response component (${exam.frqSections.map((s) => `${s.label}: /${s.maxPoints}`).join('; ')}) using half-point precision.`,
            },
            {
                title: 'Check your 1-5 band and next cutoff',
                detail: `Inspect your ${exam.compositeMax}-point composite score, 1-5 AP qualification label, and exact points needed for the next tier.`,
            },
        ],
        formulas: [
            {
                name: `${exam.shortName} Composite Score Formula`,
                expression: formulaLines,
                explanation: `Your raw section scores are scaled by their College Board percentage weights onto a ${exam.compositeMax}-point composite scale before applying the 1-5 cutoff curve.`,
                variables: [
                    { symbol: 'MCQ_Correct', meaning: `Raw correct answers out of ${exam.mcqCount} (no guessing penalty)` },
                    { symbol: 'CompositeMax', meaning: `${exam.compositeMax} total composite points for ${exam.shortName}` },
                ],
            },
        ],
        referenceTable: {
            title: `${exam.shortName} Estimated 1-5 Composite Cutoffs`,
            caption: `Historical composite score ranges out of ${exam.compositeMax} for ${exam.name}.`,
            headers: ['AP Score', 'Composite Range', 'Approx. % of Composite'],
            rows: cutoffRows,
        },
        lmsSteps,
        workedExamples,
        faqs,
        relatedTools,
        relatedLinks: [...peerLinks, ...relatedLinks],
        lastModifiedIso: exam.lastModified,
    };
}
