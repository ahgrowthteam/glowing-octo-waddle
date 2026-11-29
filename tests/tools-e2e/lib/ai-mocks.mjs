/**
 * Canonical per-tool AI mock responses aligned 1:1 with `AiToolResultMap` in
 * `src/lib/tools/openrouter.ts`. Shared across Tier 1, Tier 3, and Tier 4.
 */

const MOCK_RESULTS = {
    'word-problem-solver': {
        problemType: 'Distance-Rate-Time Linear System',
        givenValues: [
            'Train 1 departs at 9:00 AM at 60 mph',
            'Train 2 departs at 10:00 AM at 80 mph',
        ],
        unknowns: ['t = hours traveled by Train 1 until catch-up'],
        steps: [
            {
                title: 'Define distance expressions',
                equation: 'd_1 = 60t, d_2 = 80(t - 1)',
                explanation: 'Let t represent hours elapsed since 9:00 AM.',
            },
            {
                title: 'Set distances equal and solve for t',
                equation: '60t = 80(t - 1) => 20t = 80 => t = 4',
                explanation: 'Train 2 catches up 4 hours after 9:00 AM, which is 1:00 PM.',
            },
        ],
        finalAnswer: '1:00 PM (240 miles from the station)',
        verificationCheck: 'Train 1 travels 60 * 4 = 240 mi; Train 2 travels 80 * 3 = 240 mi.',
    },
    'ai-answer-generator': {
        directAnswer:
            'Competitive inhibitors bind to the enzyme active site and increase apparent Km without altering Vmax, whereas noncompetitive inhibitors bind an allosteric site and reduce Vmax without changing Km.',
        keyTakeaway:
            'High substrate concentrations can outcompete competitive inhibitors, but cannot overcome noncompetitive inhibition.',
        reasoningSteps: [
            'Identify binding location: active site (competitive) vs allosteric site (noncompetitive).',
            'Evaluate Michaelis-Menten parameters Km and Vmax for each inhibition mode.',
        ],
        commonPitfall:
            'Do not confuse noncompetitive inhibition with uncompetitive inhibition, which lowers both Km and Vmax.',
        confidenceNote: 'Consistent with standard undergraduate biochemistry Michaelis-Menten kinetics.',
    },
    'ai-study-guide-generator': {
        title: 'Cellular Respiration Exam Study Guide',
        overview:
            'Tracks carbon oxidation and ATP production from cytosolic glycolysis through mitochondrial oxidative phosphorylation.',
        keyConcepts: [
            {
                term: 'Glycolysis',
                explanation: 'Splits one glucose molecule into two pyruvate molecules in the cytosol.',
                example: 'Net yield: 2 ATP and 2 NADH per glucose.',
            },
            {
                term: 'Oxidative Phosphorylation',
                explanation:
                    'Uses the proton-motive force across the inner mitochondrial membrane to drive ATP synthase.',
                example: 'Produces roughly 26 to 28 ATP per glucose.',
            },
        ],
        formulasOrRules: [
            'C6H12O6 + 6 O2 -> 6 CO2 + 6 H2O + ATP',
            'NADH yields ~2.5 ATP; FADH2 yields ~1.5 ATP',
        ],
        reviewChecklist: [
            'Track ATP and NADH yields for each stage',
            'Compare lactic acid vs alcoholic fermentation under anaerobic conditions',
        ],
        practicePrompts: [
            'Explain why oxidative phosphorylation stops when oxygen is absent as the terminal electron acceptor.',
        ],
    },
    'ai-quiz-generator': {
        title: 'Microeconomics Supply & Demand Practice Quiz',
        questions: [
            {
                id: 1,
                question: 'What occurs when a binding price ceiling is set below equilibrium?',
                options: [
                    'A persistent shortage (Qd > Qs)',
                    'A surplus (Qs > Qd)',
                    'An outward supply shift',
                    'Higher producer surplus',
                ],
                correctIndex: 0,
                explanation: 'Quantity demanded exceeds quantity supplied below the equilibrium price.',
            },
            {
                id: 2,
                question: 'What causes deadweight loss in a competitive market?',
                options: [
                    'Preventing mutually beneficial trades',
                    'Clearing at equilibrium price',
                    'Decreasing marginal cost',
                    'Perfect price information',
                ],
                correctIndex: 0,
                explanation: 'Deadweight loss is lost total surplus from foregone efficient transactions.',
            },
            {
                id: 3,
                question: 'How is consumer surplus defined?',
                options: [
                    'Maximum willingness to pay minus price paid',
                    'Price paid minus marginal cost',
                    'Total revenue minus fixed cost',
                    'Quantity sold times market price',
                ],
                correctIndex: 0,
                explanation: 'Consumer surplus equals the net gain buyers receive above the market price.',
            },
        ],
    },
    'ai-study-schedule-generator': {
        examTitle: 'AP Calculus AB Exam Study Plan',
        totalDays: 4,
        strategySummary:
            'Alternates focused concept review with timed problem sets ahead of the exam date.',
        sessions: [
            {
                dayNumber: 1,
                dateIso: '2027-05-01',
                topic: 'Derivatives & Chain Rule',
                durationMinutes: 120,
                focusType: 'learn',
                tasks: [
                    'Review product, quotient, and chain rule formulas',
                    'Work through 15 mixed derivative drills',
                ],
            },
            {
                dayNumber: 2,
                dateIso: '2027-05-02',
                topic: 'Optimization & Related Rates',
                durationMinutes: 120,
                focusType: 'practice',
                tasks: [
                    'Solve 6 timed FRQ-style related rates problems',
                    'Verify domain endpoints and units',
                ],
            },
            {
                dayNumber: 3,
                dateIso: '2027-05-03',
                topic: 'Definite Integrals & FTC',
                durationMinutes: 90,
                focusType: 'review',
                tasks: [
                    'Practice u-substitution and accumulation functions',
                    'Review common Riemann sum error bounds',
                ],
            },
        ],
    },
    'ai-flashcard-generator': {
        deckTitle: 'Cell Division & Genetics Deck',
        cards: [
            {
                id: 1,
                type: 'qa',
                front: 'What does mitosis produce?',
                back: 'Two genetically identical diploid daughter cells.',
                tag: 'cell-cycle',
            },
            {
                id: 2,
                type: 'cloze',
                front: 'Crossing over occurs during {{c1::Prophase I}} of meiosis.',
                back: 'Homologous chromosomes exchange genetic segments during Prophase I.',
                tag: 'meiosis',
            },
            {
                id: 3,
                type: 'qa',
                front: 'How many haploid gametes does meiosis produce?',
                back: 'Four genetically distinct haploid gametes.',
                tag: 'meiosis',
            },
        ],
    },
    'ai-cornell-notes-generator': {
        title: 'US Federalism Lecture Notes',
        cueQuestions: [
            'How does federalism divide authority?',
            'What powers does Article I Section 8 grant?',
            'What does the Tenth Amendment reserve?',
        ],
        mainNotes: [
            {
                heading: 'Enumerated vs Reserved Powers',
                bullets: [
                    'Article I Section 8 lists enumerated powers delegated to Congress.',
                    'The Tenth Amendment reserves unallocated powers to the states or the people.',
                ],
            },
            {
                heading: 'Concurrent Powers',
                bullets: [
                    'Both national and state governments can levy taxes and operate court systems.',
                ],
            },
        ],
        summary:
            'Federalism splits governing authority between enumerated national powers under Article I and state-reserved powers under the Tenth Amendment.',
    },
    'ai-cheat-sheet-generator': {
        title: 'AP Physics 1 Kinematics & Dynamics Reference',
        sections: [
            {
                heading: '1D Kinematics Equations',
                items: [
                    {
                        label: 'Velocity-Time',
                        formulaOrRule: 'v = v0 + a * t',
                        note: 'Valid under constant acceleration',
                    },
                    {
                        label: 'Displacement',
                        formulaOrRule: 'x = x0 + v0 * t + 0.5 * a * t^2',
                        note: 'Requires initial velocity v0',
                    },
                ],
            },
            {
                heading: 'Newtonian Dynamics',
                items: [
                    {
                        label: 'Second Law',
                        formulaOrRule: 'F_net = m * a',
                        note: 'Resolve vectors along perpendicular axes',
                    },
                ],
            },
        ],
        commonTraps: [
            'Confusing instantaneous velocity with average velocity',
            'Dropping the negative sign for downward gravitational acceleration',
        ],
    },
    'ai-rubric-checker': {
        overallSummary:
            'The draft presents a clear central claim but needs cited quantitative evidence and an explicit counterargument.',
        criteriaChecks: [
            {
                criterion: 'Clear thesis claim',
                status: 'met',
                evidenceFound:
                    'States that renewable energy adoption lowers grid emissions over time.',
                gapAction: 'Specify the regional grid or policy timeframe to sharpen scope.',
            },
            {
                criterion: 'Two quantitative data points with sources',
                status: 'partial',
                evidenceFound: 'Mentions a 70% cost decline without an attributed source.',
                gapAction: 'Add two primary citations (e.g., NREL or EIA) with units and years.',
            },
            {
                criterion: 'Counterargument addressed',
                status: 'missing',
                evidenceFound: 'No counterargument paragraph found in the draft.',
                gapAction:
                    'Add a paragraph examining grid intermittency and storage balancing costs.',
            },
        ],
        topPriorities: [
            'Cite quantitative emissions and cost sources',
            'Address grid intermittency counterarguments',
        ],
    },
    'ai-feynman-explainer': {
        conceptTitle: 'Entropy and the Second Law of Thermodynamics',
        simpleExplanation:
            'Energy naturally spreads out from concentrated pockets into more evenly distributed states unless work is done to concentrate it again.',
        analogy:
            'Think of a neatly stacked tower of blocks: there is only one tidy arrangement, but thousands of scattered ways the blocks can fall when bumped.',
        jargonTranslated: [
            {
                term: 'Entropy (S)',
                plainMeaning: 'A measure of how many microscopic arrangements produce the same macroscopic state.',
            },
            {
                term: 'Spontaneous process',
                plainMeaning: 'A change that proceeds naturally because the final state has more accessible arrangements.',
            },
        ],
        knowledgeGaps: [
            'Clarify that local entropy can drop (like freezing water) whenever total entropy of system plus surroundings rises.',
        ],
        nextStepPrompt:
            'Explain in your own words how a refrigerator cools food inside while warming the room outside.',
    },
    'ai-lab-report-helper': {
        title: 'Freezing Point Depression of Aqueous NaCl',
        imradScaffold: {
            introduction: [
                'State the colligative property hypothesis linking NaCl molality to freezing point depression.',
            ],
            methodsChecklist: [
                'Document thermometer calibration and analytical balance uncertainty.',
                'Record cooling curves for 0g, 5g, and 10g NaCl per 100 mL water.',
            ],
            resultsSummary:
                'Recorded freezing points decreased from 0.0 C (0g) to -1.5 C (5g/100mL) and -3.1 C (10g/100mL).',
            discussionPoints: [
                'Compare the observed slope against deltaTf = i * Kf * m.',
                'Evaluate supercooling or incomplete dissolution as systematic error sources.',
            ],
        },
        uncertaintyChecks: [
            'Report +/- balance uncertainty for NaCl mass and +/- thermometer resolution.',
        ],
        missingDataWarnings: [
            'Graduated cylinder volume uncertainty and replicate trial counts were not provided.',
        ],
    },
    'ai-discussion-post-helper': {
        coreAngle:
            'Connect movable-type print standardization to faster error correction and cross-regional empirical critique.',
        thesisOption:
            'By turning isolated manuscripts into reproducible reference editions, the printing press shifted 16th-century science toward cumulative, verifiable collaboration.',
        talkingPoints: [
            {
                point: 'Standardized astronomical tables and woodcut diagrams',
                evidencePrompt:
                    'Note how identical tables allowed readers across Europe to spot and report calculation errors.',
            },
            {
                point: 'Wider vernacular participation beyond university Latin',
                evidencePrompt:
                    'Give an example of artisans and navigators sharing empirical measurements.',
            },
        ],
        citationPrompts: [
            'Cite Elizabeth Eisenstein or Adrian Johns on print standardization and errata sheets.',
        ],
        peerReplyQuestions: [
            'How did published errata sheets alter scholarly trust compared with hand-copied manuscripts?',
            'Which scientific discipline relied most on identical printed diagrams?',
        ],
        rubricCheckReminder:
            'Confirm minimum word count and include at least one direct reference to the assigned reading.',
    },
    'thesis-statement-generator': {
        variants: [
            {
                label: 'Analytical',
                thesis: 'Expanding bus rapid transit in mid-sized US cities lowers per-capita commute emissions while widening access to regional employment centers.',
                whyItWorks: 'Connects measurable environmental impact with a clear labor-market mechanism.',
                roadmapClauses: ['per-capita emission reductions', 'regional job access'],
            },
            {
                label: 'Argumentative',
                thesis: 'Mid-sized municipalities should reallocate highway widening budgets to frequent public transit because it cuts household commuting costs and urban carbon output.',
                whyItWorks: 'Takes a direct policy stance backed by two testable reasons.',
                roadmapClauses: ['household commuting savings', 'urban carbon reduction'],
            },
            {
                label: 'Nuanced Concession',
                thesis: 'Although upfront capital outlays for dedicated transit lanes are substantial, mid-sized cities achieve durable air-quality and workforce-mobility gains when corridors pair with housing reform.',
                whyItWorks: 'Addresses fiscal tradeoffs before advancing the main claim.',
                roadmapClauses: ['upfront capital tradeoff', 'long-term mobility and land-use synergy'],
            },
        ],
    },
    'essay-outline-generator': {
        workingTitle: 'Credit Fragility and Policy Shocks in the 1929 Stock Market Crash',
        thesisPlaceholder:
            'Speculative margin lending, uneven industrial demand, and rigid monetary tightening converted the 1929 market downturn into a prolonged economic contraction.',
        sections: [
            {
                numeral: 'I',
                heading: 'Introduction & 1920s Market Context',
                targetWords: 200,
                points: [
                    'Summarize late-1920s industrial expansion and retail stock participation.',
                    'Introduce central thesis.',
                ],
                evidencePlaceholder: 'Cite September 1929 DJIA peak and broker-loan volume.',
            },
            {
                numeral: 'II',
                heading: 'Margin Debt & Banking Fragility',
                targetWords: 450,
                points: [
                    'Explain low margin requirements and forced selling cascades in October 1929.',
                    'Connect market losses to regional bank failures.',
                ],
                evidencePlaceholder: 'Insert Federal Reserve margin-lending data (1927-1929).',
            },
            {
                numeral: 'III',
                heading: 'Policy Responses & Contraction',
                targetWords: 350,
                points: [
                    'Analyze monetary tightening and Smoot-Hawley tariff impacts.',
                    'Evaluate New Deal regulatory reforms.',
                ],
                evidencePlaceholder: 'Cite trade contraction figures and Glass-Steagall provisions.',
            },
            {
                numeral: 'IV',
                heading: 'Conclusion',
                targetWords: 200,
                points: ['Synthesize financial structure lessons for modern market regulation.'],
                evidencePlaceholder: 'Reference creation of the SEC and FDIC.',
            },
        ],
    },
    'ai-venn-diagram-generator': {
        title: 'Mitosis vs Meiosis Comparison',
        sets: [
            {
                id: 'A',
                label: 'Mitosis',
                uniqueItems: [
                    'Produces 2 identical diploid cells',
                    'Single cell division',
                    'No crossing over',
                ],
            },
            {
                id: 'B',
                label: 'Meiosis',
                uniqueItems: [
                    'Produces 4 unique haploid gametes',
                    'Two consecutive divisions',
                    'Crossing over in Prophase I',
                ],
            },
        ],
        intersections: [
            {
                region: 'AB',
                label: 'Both',
                items: [
                    'DNA replication during S phase',
                    'Spindle fibers separate chromosomes',
                ],
            },
        ],
        studyTakeaway:
            'Mitosis preserves chromosome number for somatic growth and repair, while meiosis halves chromosome number to generate genetic diversity in gametes.',
    },
};

export function buildMockAiResult(toolSlug) {
    const result = MOCK_RESULTS[toolSlug];
    if (!result) {
        throw new Error(`No mock AI result schema defined for tool "${toolSlug}"`);
    }
    return structuredClone(result);
}

export function buildMockAiResponse(toolSlug, model = 'mock/openrouter-e2e') {
    return {
        ok: true,
        tool: toolSlug,
        model,
        cached: false,
        result: buildMockAiResult(toolSlug),
    };
}
