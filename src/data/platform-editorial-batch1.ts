import type { PlatformEditorialEntry } from "./platform-editorial-types";

export const PLATFORM_EDITORIAL_BATCH_1: Record<string, PlatformEditorialEntry> = {
    "canvas-lms-quiz-solver": {
        slug: "canvas-lms-quiz-solver",
        metaTitle: "Canvas Quiz Solver: Classic & New Quizzes (Free)",
        h1: "Canvas Quiz Solver and Homework Helper for Chrome",
        metaDescription:
            "Solve Canvas Classic and New Quizzes with inline answers, Alt+S Stimulus snips, and Alt+3 step-by-step explanations. Includes 5 free daily solves.",
        breadcrumbLabel: "Canvas Quiz Solver",
        heroSubtitle:
            "Built for both Classic Quizzes under /quizzes/ and New Quizzes LTI assignments, with inline double-click support and Alt+S capture for split-pane Stimulus layouts.",
        aeoSummary:
            "ExamGhost is a desktop Chromium study extension for Canvas Classic Quizzes and New Quizzes. Double-clicking a question or running Scan page & answer fills multiple-choice, multi-select, dropdown, and matching items inline, while Alt+S captures New Quizzes Stimulus panes, Formula questions, and Hot Spot visuals. Five solves per day are free; unlimited plans start at $19 monthly.",
        workflowHeading: "How Canvas Classic Quizzes and New Quizzes differ on screen",
        workflowParagraphs: [
            "Instructure maintains two distinct assessment engines inside Canvas, and the browser layout changes depending on which one your instructor selects. Classic Quizzes live directly under the course /quizzes/ path with an outlined rocket icon, pulling questions from Question Banks and rendering single-question or full-page HTML forms with separate Fill in the Blank, Fill in Multiple Blanks, Multiple Dropdowns, and Formula [x] types.",
            "New Quizzes launch inside an embedded LTI single-page application under /assignments/ marked by a filled rocket icon. Questions draw from Item Banks and add interactive types such as Categorization, Ordering, Hot Spot, and split-pane Stimulus blocks that pin a reading passage, dataset, or chart alongside multiple dependent questions. Because Stimulus media and one-question-at-a-time navigation often prevent backtracking, reviewing each item carefully before advancing matters.",
        ],
        questionFormats: [
            {
                label: "Classic vs. New Quizzes MCQ & Multi-Select",
                detail:
                    "Standard radio buttons and checkboxes render cleanly in both engines. Double-click reads the prompt and options right inside the active tab without switching windows.",
            },
            {
                label: "Multiple Dropdowns & Unified Fill in the Blank",
                detail:
                    "Classic Quizzes separate single blanks, multiple blanks, and multiple dropdowns, whereas New Quizzes unify them under one bank format with word-bank or typed inputs.",
            },
            {
                label: "Stimulus Split-Pane Passages & Charts",
                detail:
                    "New Quizzes pair a shared passage, table, or diagram on the left with several questions on the right. Dragging an Alt+S box across both panes preserves full context.",
            },
            {
                label: "Formula ([x]) & Numeric Tolerance",
                detail:
                    "Algorithmic Canvas Formula problems generate per-student numbers inside bracketed variables and check decimal precision against instructor-configured error margins.",
            },
            {
                label: "Categorization, Ordering & Hot Spot",
                detail:
                    "Interactive New Quizzes items require dragging cards into buckets, sorting sequences, or clicking an image coordinate after checking the reasoning.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click handles Classic and New Quizzes text items—Multiple Choice, Multiple Answers, True/False, Matching, and dropdown blanks—while Scan page & answer batches multi-question Canvas quiz pages at once.",
            snapItNotes:
                "Press Alt+S to drag a capture box across New Quizzes Stimulus passages paired with charts, Formula equations, or Hot Spot diagrams where DOM text alone misses visual layout.",
            modeRecommendation:
                "Pick Alt+3 Explain for Formula derivations, Stimulus synthesis, and one-at-a-time quizzes where backtracking is locked. Use Alt+2 Highlight to mark options with a checkmark, or Alt+1 Quick to fill and copy fast.",
        },
        verifiedLimitations: [
            "New Quizzes Hot Spot items grade an image coordinate click rather than text radio buttons; capture the figure with Alt+S and click the explained region yourself.",
            "Categorization and Ordering tiles do not auto-drag across columns; read the sorted buckets or sequence in the Alt+3 panel and place each card manually.",
            "File Upload assignments and long Essay prompts with New Quizzes word limits require original student writing; use ExamGhost only to check concepts on practice attempts.",
            "Intended strictly for unproctored Canvas Practice Quizzes and homework review under your course academic integrity rules.",
        ],
        faqs: [
            {
                q: "Does ExamGhost work on both Canvas Classic Quizzes and New Quizzes?",
                a: "Yes. Standard text questions in both Classic Quizzes (/quizzes/) and the New Quizzes LTI interface (/assignments/) respond to double-click, and Alt+S captures embedded New Quizzes frames or split-pane layouts reliably.",
            },
            {
                q: "How should I solve Canvas New Quizzes Stimulus questions?",
                a: "Stimulus layouts display a shared passage, table, or graph next to attached questions. Press Alt+S and drag across both the Stimulus panel and the active question so ExamGhost reads the full reference before answering.",
            },
            {
                q: "Can ExamGhost auto-drag New Quizzes Categorization or Ordering items?",
                a: "No. Drag-and-drop Categorization cards, Ordering sequences, and Hot Spot image pins require manual placement. Open Alt+3 Explain to review the exact order, category mapping, or target coordinate first.",
            },
            {
                q: "What if my Canvas quiz shows one question at a time without backtracking?",
                a: "Switch to Alt+3 Explain or Alt+2 Highlight before clicking Next. You see the reasoning and verified option on screen before locking in that question.",
            },
            {
                q: "Are Canvas graded quizzes covered under ExamGhost's study policy?",
                a: "Many instructors restrict AI tools on graded Canvas exams and quizzes. Check your syllabus first and limit ExamGhost to unproctored practice quizzes, study guides, and allowed homework review.",
            },
        ],
        relatedSlugs: [
            "blackboard-quiz-solver",
            "moodle-quiz-solver",
            "d2l-brightspace-quiz-solver",
            "schoology-quiz-solver",
            "google-forms-quiz-solver",
        ],
    },

    "blackboard-quiz-solver": {
        slug: "blackboard-quiz-solver",
        metaTitle: "Blackboard Quiz Solver: Original & Ultra (Free)",
        h1: "Blackboard Quiz Solver for Original and Ultra Courses",
        metaDescription:
            "Solve Blackboard Original and Ultra quizzes with Alt+S OCR for Calculated Formula SVG equations, WIRIS math, Jumbled Sentence, and Alt+3 explanations.",
        breadcrumbLabel: "Blackboard Quiz Solver",
        heroSubtitle:
            "Supports Blackboard Learn Original Course View and Ultra Course View tests, pairing inline text solving with Alt+S LaTeX/OCR reconstruction for SVG formulas and WIRIS math.",
        aeoSummary:
            "ExamGhost assists students across Blackboard Original Course View and Ultra Course View tests. Double-clicking solves multiple choice, multiple answer, matching, and Jumbled Sentence dropdowns inline, while Alt+S reconstructs SVG-rendered Calculated Formula variables and WIRIS math expressions using LaTeX OCR. Accounts start with 5 free solves daily on Chrome, Edge, Brave, and Arc.",
        workflowHeading: "Navigating Blackboard Original vs. Ultra tests and math editors",
        workflowParagraphs: [
            "Anthology Blackboard deployments run either Original Course View—with framed test pages and legacy Pools—or Ultra Course View, which renders assessments in a modern slide-over panel. Across both interfaces, instructors frequently mix standard selection items with Jumbled Sentence ([word]) prompts containing bracketed dropdowns and distractors, Fill in Multiple Blanks, and partial-credit Multiple Answer checklists.",
            "STEM courses add two specialized layers documented in Blackboard Help: Calculated Formula questions, which substitute randomized [x] variables alongside reserved constants like pi, e, sin, and cos into SVG-rendered math expressions, and the WIRIS rich-text math editor used for fractions, integrals, and chemical equations. Because SVG formulas and WIRIS boxes sit outside plain selectable HTML text, screenshot capture bridges what DOM clicks alone skip.",
        ],
        questionFormats: [
            {
                label: "Jumbled Sentence ([word] Dropdowns)",
                detail:
                    "Inline select menus appear inside a sentence alongside distractor choices and partial-credit rules. Double-click or Scan page & answer evaluates the full sentence context together.",
            },
            {
                label: "Calculated Formula ([x] Variables)",
                detail:
                    "Variables randomize per student attempt and render as crisp SVG equations. Alt+S captures your screen's exact numbers and Alt+3 shows the step-by-step substitution.",
            },
            {
                label: "WIRIS & MathJax Equation Prompts",
                detail:
                    "Symbolic chemistry and calculus expressions built in Blackboard's WIRIS editor convert through ExamGhost's LaTeX and OCR pipeline when snipped with Alt+S.",
            },
            {
                label: "Multiple Answer & Fill in Multiple Blanks",
                detail:
                    "Blackboard allows negative or partial-credit deductions on Multiple Answer checkboxes. Alt+2 Highlight marks verified options before you confirm each box.",
            },
            {
                label: "Hot Spot (Hidden Pin vs. Visible Zones)",
                detail:
                    "Standard Hot Spot prompts hide answer zones behind an image pin drop, while Ultra variants can show labeled MC/MA zones. Alt+S explains the target location.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves Multiple Choice, Multiple Answer, True/False, Matching, Fill in Multiple Blanks, and Jumbled Sentence dropdowns in Original and Ultra views; Scan page & answer processes scrollable multi-question Blackboard tests.",
            snapItNotes:
                "Use Alt+S whenever a test includes SVG-rendered Calculated Formula expressions, WIRIS math/chemistry blocks, Hot Spot images, or customized Ultra containers that ignore double-click.",
            modeRecommendation:
                "Choose Alt+3 Explain to check Calculated Formula intermediate steps and Jumbled Sentence context clues. Use Alt+2 Highlight on partial-credit Multiple Answer items, or Alt+1 Quick for straightforward MCQ practice.",
        },
        verifiedLimitations: [
            "Answers requiring input inside Blackboard's interactive WIRIS visual palette (fractions, radicals, matrices) must be entered manually using the Alt+3 solution.",
            "Hot Spot pin-drop coordinates and File Response or rubric-graded Essay prompts are not auto-submitted; use the explanation to verify your work.",
            "University-customized Blackboard Ultra frames occasionally isolate DOM events; switch to Alt+S whenever double-click does not trigger on a panel.",
            "Built for unproctored Blackboard practice tests and homework study within your institution's academic policy.",
        ],
        faqs: [
            {
                q: "Does ExamGhost work in both Blackboard Original Course View and Ultra?",
                a: "Yes. Standard HTML question blocks in Original Course View and Ultra Course View respond to double-click, and Alt+S captures any Ultra slide-over test container directly from your screen.",
            },
            {
                q: "How do I solve Blackboard Calculated Formula and WIRIS math questions?",
                a: "Because Blackboard renders Calculated Formula equations as SVG graphics and embeds WIRIS notation, press Alt+S to drag a box around the equation. ExamGhost rebuilds the math via LaTeX OCR and shows full steps in Alt+3.",
            },
            {
                q: "Can ExamGhost handle Blackboard Jumbled Sentence dropdowns?",
                a: "Yes. Jumbled Sentence items place multiple bracketed dropdowns inside one passage with distractor words. Double-clicking the question block or running Scan page & answer evaluates every blank together.",
            },
            {
                q: "Why use Alt+2 Highlight on Blackboard Multiple Answer questions?",
                a: "Blackboard instructors can enable partial credit with deductions for wrong checkboxes. Highlight mode (Alt+2) marks verified choices with a green check so you review every box before submitting.",
            },
            {
                q: "Does ExamGhost click Hot Spot pins or type into the WIRIS palette?",
                a: "No. For Hot Spot diagrams and WIRIS palette inputs, Alt+S identifies the right region or symbolic expression in the side panel, and you place the pin or enter the symbols yourself.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "moodle-quiz-solver",
            "d2l-brightspace-quiz-solver",
            "schoology-quiz-solver",
            "pearson-mylab-mastering-solver",
        ],
    },

    "moodle-quiz-solver": {
        slug: "moodle-quiz-solver",
        metaTitle: "Moodle Quiz Solver: Cloze & Matching Helper",
        h1: "Moodle Quiz Solver for Cloze, Calculated, and Custom Themes",
        metaDescription:
            "Solve Moodle .que quiz blocks, Embedded Answers (Cloze) blanks, and Calculated wildcards with double-click or Alt+S fallback across custom university themes.",
        breadcrumbLabel: "Moodle Quiz Solver",
        heroSubtitle:
            "Works across institution-customized Boost and Classic Moodle themes, handling .que quiz containers, inline Cloze passages, Matching dropdowns, and Calculated wildcard math.",
        aeoSummary:
            "ExamGhost supports Moodle mod_quiz pages across university Boost, Classic, and custom child themes. Double-click or Scan page & answer handles standard multiple choice, matching, and Embedded Answers (Cloze) inline blanks inside .que containers, while Alt+S handles custom theme overrides and drag-and-drop image questions. Free accounts include 5 solves daily.",
        workflowHeading: "How Moodle themes, .que blocks, and Cloze syntax behave",
        workflowParagraphs: [
            "Unlike hosted SaaS portals with one fixed layout, Moodle is self-hosted by thousands of universities running Boost, Classic, or heavily modified child themes. Moodle's mod_quiz engine wraps each item inside standardized .que blocks—such as .que.multichoice, .que.match, and .que.calculated—split into formulation and answer regions, though local CSS overrides can alter how clicks register.",
            "Moodle also features unusually dense inline formats documented in MoodleDocs. Embedded Answers (Cloze) questions weave MULTICHOICE dropdowns or radio buttons, SHORTANSWER text boxes, and NUMERICAL tolerance inputs directly into a single reading paragraph, while Calculated and Calculated Simple problems inject {a} and {b} dataset wildcards that generate unique numbers per attempt.",
        ],
        questionFormats: [
            {
                label: "Embedded Answers (Cloze) Mixed Blanks",
                detail:
                    "Combines inline dropdown menus, short-answer fields, and numeric tolerance boxes inside one paragraph. ExamGhost solves each numbered blank in order.",
            },
            {
                label: "Calculated & Calculated Simple ({a} Wildcards)",
                detail:
                    "Swaps randomized dataset values into formulas and checks answers against configured rounding or tolerance margins. Alt+3 shows unrounded steps.",
            },
            {
                label: "Drag and Drop Into Text ([[1]]) & Onto Image",
                detail:
                    "Text placeholders use draggable word tiles, while Onto Image and Markers pin labels over diagrams. Alt+S maps each tile to its numbered slot.",
            },
            {
                label: "Matching & True/False inside .que Blocks",
                detail:
                    "Standard Moodle select dropdowns and radio lists inside .que.match and .que.truefalse respond cleanly to double-click and batch page scans.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click targets Moodle .que containers for Multiple Choice, True/False, Short Answer, Matching dropdowns, and standard Cloze blanks; Scan page & answer handles multi-question Moodle quiz pages.",
            snapItNotes:
                "Press Alt+S whenever a campus Boost or Classic child theme blocks DOM clicks, or when solving Drag and drop onto image, Drag and drop markers, and wild-card math figures.",
            modeRecommendation:
                "Use Alt+3 Explain on Cloze passages and Calculated NUMERICAL items so you see each numbered blank and its tolerance margin. Pick Alt+2 Highlight or Alt+1 Quick for multi-option review.",
        },
        verifiedLimitations: [
            "Drag and drop into text ([[1]]), Drag and drop onto image, and Drag and drop markers require dragging each word or pin manually after checking Alt+3.",
            "Third-party Moodle plugins such as STACK, Gapfill, or Wiris Quizzes, as well as custom campus CSS overrides, may ignore double-click; use Alt+S instead.",
            "Whether you see Immediate feedback, Interactive with multiple tries, or Deferred feedback depends on the instructor's Moodle Quiz settings.",
            "Designed for unproctored Moodle practice attempts and study review in line with your school's academic integrity rules.",
        ],
        faqs: [
            {
                q: "Why does ExamGhost work even if my university uses a custom Moodle theme?",
                a: "Moodle core renders questions in standard .que containers across Boost and Classic themes for double-click solving, and Alt+S captures the rendered screen directly whenever a custom child theme modifies DOM selectors.",
            },
            {
                q: "How does ExamGhost solve Moodle Embedded Answers (Cloze) questions?",
                a: "Cloze questions mix dropdowns, text inputs, and numerical boxes inside a single paragraph. Double-clicking the block or using Alt+S analyzes the full passage and lists the answer for each blank sequentially.",
            },
            {
                q: "Can ExamGhost place tiles in Moodle Drag and drop onto image questions?",
                a: "ExamGhost does not drag visual markers automatically. Snip the image and word bank with Alt+S in Explain mode (Alt+3) to see which label belongs on each target, then drag the tiles yourself.",
            },
            {
                q: "How should I format Moodle Calculated and NUMERICAL answers?",
                a: "Moodle NUMERICAL and Calculated questions check values against an instructor-set tolerance margin. Use Alt+3 Explain to view full decimal precision before typing your rounded figure.",
            },
            {
                q: "Does Moodle Adaptive mode or Deferred feedback change how ExamGhost works?",
                a: "Adaptive mode lets you re-check answers with penalties, whereas Deferred feedback waits until submission. ExamGhost answers the visible question either way on unproctored practice attempts.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
            "d2l-brightspace-quiz-solver",
            "schoology-quiz-solver",
            "google-forms-quiz-solver",
        ],
    },

    "d2l-brightspace-quiz-solver": {
        slug: "d2l-brightspace-quiz-solver",
        metaTitle: "D2L Brightspace Quiz Solver: Free Chrome Tool",
        h1: "D2L Brightspace Quiz Solver and Homework Helper",
        metaDescription:
            "Solve D2L Brightspace quizzes, Arithmetic (2+2) with Round to Half Even, Significant Figures (x10), and Multi-Select items using Alt+S and Alt+3 Explain.",
        breadcrumbLabel: "D2L Brightspace Quiz Solver",
        heroSubtitle:
            "Tailored to Brightspace Quizzes and Question Library formats, including Multi-Select grading rules, Arithmetic (2+2) rounding, and Significant Figures (x10) unit checks.",
        aeoSummary:
            "ExamGhost supports D2L Brightspace Quizzes and Question Library assessments in Chromium browsers. Double-clicking or scanning the page solves multiple choice, multi-select, true/false, fill-in-the-blank, and matching items, while Alt+S and Alt+3 Explain help verify Arithmetic (2+2) banker's rounding and Significant Figures (x10) scientific notation. Five daily solves are free.",
        workflowHeading: "Brightspace Question Library types, rounding rules, and Submission Views",
        workflowParagraphs: [
            "D2L Brightspace builds assessments from a centralized Question Library spanning eleven core types: True/False, Multiple Choice (M/C), Multi-Select (M-S), Short Answer (SA), Multi-Short Answer (MSA), Fill in the Blanks (FIB), Matching (MAT), Ordering (ORD), Written Response (WR), Arithmetic (2+2), and Significant Figures (x10). Instructors can set Multi-Select items to All or Nothing or partial-credit deductions, and Written Response essays remain in Pending Evaluation until graded against a rubric.",
            "Two quantitative rules documented in D2L's knowledge base trip up students most often. Brightspace Arithmetic questions apply Round to Half Even—banker's rounding to the nearest even digit on exact .5 ties—and Significant Figures (x10) enforce strict scientific notation, exact sig-fig counts, and case-sensitive units with automatic percentage penalties for formatting errors. Post-attempt visibility also depends on Submission Views configured under Evaluation and Feedback.",
        ],
        questionFormats: [
            {
                label: "Arithmetic (2+2) & Round to Half Even",
                detail:
                    "Uses {a} and {b} randomized variables and applies Round to Half Even on .5 midpoints. Alt+3 displays unrounded decimals so you round accurately.",
            },
            {
                label: "Significant Figures (x10) & Unit Checks",
                detail:
                    "Requires scientific notation, exact sig-fig counts, and matching units (such as kg or m/s) to avoid Brightspace's automatic sig-fig point deduction.",
            },
            {
                label: "Multi-Select (M-S) & Matching (MAT)",
                detail:
                    "Multi-Select can deduct points for wrong checkboxes under partial grading. Alt+2 Highlight marks verified options while leaving final clicks to you.",
            },
            {
                label: "Fill in the Blanks (FIB), SA, MSA & Ordering (ORD)",
                detail:
                    "Inline blanks and short responses fill via double-click or page scan, while Ordering number sequences are verified in the Alt+3 panel.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click answers M/C, T/F, M-S, FIB, SA, MSA, and MAT dropdown questions directly inside Brightspace Quizzes; Scan page & answer batches multi-question quiz pages in one pass.",
            snapItNotes:
                "Use Alt+S to capture MathML-rendered Arithmetic (2+2) and Significant Figures (x10) prompts, embedded lab graphs, or multi-part Question Library sections.",
            modeRecommendation:
                "Use Alt+3 Explain for Significant Figures scientific notation, units, and Round to Half Even verification. Use Alt+2 Highlight on Multi-Select (M-S) items with penalty grading, or Alt+1 Quick for standard M/C.",
        },
        verifiedLimitations: [
            "Significant Figures (x10) boxes enforce exact scientific notation, sig-fig count, and case-sensitive unit formatting; verify notation in Alt+3 before submitting.",
            "Ordering (ORD) sequence numbers and Written Response (WR) rubric essays require manual entry and original student writing.",
            "Brightspace hides past quiz questions and answer keys by default unless the instructor enables a Submission View under Evaluation and Feedback.",
            "Use ExamGhost solely on unproctored Brightspace practice quizzes and study checks according to your syllabus.",
        ],
        faqs: [
            {
                q: "How does ExamGhost handle Brightspace Significant Figures (x10) and Arithmetic (2+2)?",
                a: "Capture the prompt with Alt+S in Explain mode (Alt+3). ExamGhost prints the unrounded calculation, target significant figures, and units so you can apply Brightspace's Round to Half Even rule cleanly.",
            },
            {
                q: "What is D2L Brightspace's Round to Half Even rule?",
                a: "When an Arithmetic question lands midway at .5, Brightspace rounds toward the nearest even digit rather than always rounding up. Reading the exact decimal in Alt+3 keeps rounding consistent.",
            },
            {
                q: "Does ExamGhost work on Brightspace Multi-Select (M-S) and Matching (MAT)?",
                a: "Yes. Double-click or Scan page & answer identifies matching dropdown pairs and Multi-Select options; Alt+2 Highlight is especially useful when wrong Multi-Select clicks carry partial-credit deductions.",
            },
            {
                q: "Why can't I see answers in Brightspace after submitting a quiz?",
                a: "Brightspace controls post-quiz visibility through instructor Submission Views. Unless your instructor enabled question and answer display after submission, the LMS hides past items.",
            },
            {
                q: "Can ExamGhost complete Brightspace Ordering or Written Response items?",
                a: "Written Response essays require original work and manual grading, while Ordering boxes require typing sequence numbers yourself after reviewing the steps in Alt+3.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
            "moodle-quiz-solver",
            "schoology-quiz-solver",
            "mcgraw-hill-connect-aleks-solver",
        ],
    },

    "schoology-quiz-solver": {
        slug: "schoology-quiz-solver",
        metaTitle: "Schoology Quiz Solver: Assessments & TEIs (Free)",
        h1: "Schoology Quiz Solver and Assessment Helper",
        metaDescription:
            "Solve Schoology legacy Test/Quiz items and modern Assessments—including Number Line, Label Image, and Math Short Answer—with double-click and Alt+S snips.",
        breadcrumbLabel: "Schoology Quiz & Assessment Helper",
        heroSubtitle:
            "Covers both Schoology's orange-icon legacy Test/Quiz tool and purple-icon Assessments with Standard and Enhanced technology-enhanced items via Alt+S.",
        aeoSummary:
            "ExamGhost works on both Schoology assessment engines in Chromium browsers. Double-click and Scan page & answer solve legacy Test/Quiz questions and Standard Assessment prompts inline, while Alt+S screenshot capture handles Enhanced items including Number Line, Label Image, Highlight Hotspot, and Math Short Answer. Includes 5 free solves daily.",
        workflowHeading: "Legacy Test/Quiz vs. modern Schoology Assessments (Standard and Enhanced)",
        workflowParagraphs: [
            "PowerSchool Schoology runs two separate assessment builders that look and behave differently for students. Legacy Test/Quiz assignments—identified by an orange puzzle-piece icon—use classic web forms for True/False, Multiple Choice, Ordering, Short Answer/Essay, Fill-in-the-Blank underscore fields, and Matching.",
            "Modern Schoology Assessments—marked by a purple icon on the AMP engine—split into Standard questions and Enhanced technology-enhanced items (TEIs). Enhanced items include interactive Number Line plots with custom min/max and fraction or decimal tick snapping, Label Image diagrams, Highlight Hotspot maps, Highlight Text passages, Drag and Drop banks, Fill in the Blank Dropdowns, and Math Short Answer boxes paired with a virtual symbol keypad.",
        ],
        questionFormats: [
            {
                label: "Legacy Test/Quiz (MC, T/F, Matching & Blanks)",
                detail:
                    "Orange-icon quizzes render standard HTML inputs and dropdowns that double-click and Scan page & answer solve directly in the active course tab.",
            },
            {
                label: "Assessments Standard & Fill in the Blank Dropdown",
                detail:
                    "Purple-icon Standard prompts and inline dropdown sentences support partial-match scoring and direct selection via Alt+1 or Alt+2.",
            },
            {
                label: "Number Line & Math Short Answer (Enhanced)",
                detail:
                    "Number Line items use snap-to-ticks fractions or decimals, while Math Short Answer opens an on-screen math keyboard. Alt+S solves the prompt cleanly.",
            },
            {
                label: "Label Image, Highlight Hotspot & Drag and Drop",
                detail:
                    "Visual diagrams and clickable anatomy or map zones cannot be read from plain text alone; Alt+S captures the graphic alongside the answer choices.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click handles orange-icon Test/Quiz items and Standard purple-icon Assessment questions, while Scan page & answer works across multi-question legacy Schoology pages.",
            snapItNotes:
                "Use Alt+S on Schoology Enhanced TEIs—Number Line scales, Label Image diagrams, Highlight Hotspot zones, Highlight Text excerpts, and Math Short Answer symbol prompts.",
            modeRecommendation:
                "Pick Alt+3 Explain to get exact fraction tick positions, coordinate labels, and stepped math work before entering symbols on Schoology's math keypad. Use Alt+2 Highlight or Alt+1 Quick for MCQ checks.",
        },
        verifiedLimitations: [
            "Enhanced interactive items (Drag and Drop, Label Image, Highlight Hotspot, Highlight Image, and Number Line) do not auto-click or auto-drag; place points manually from Alt+3.",
            "Math Short Answer relies on Schoology's virtual mathematical keyboard and unit blocks; read the expression in Alt+3 and enter it with the on-screen keys.",
            "Audio/Video recording responses and Essay prompts are teacher-graded and require original student submissions.",
            "School district policies govern AI usage on graded Schoology Assessments; use ExamGhost strictly for unproctored study and practice.",
        ],
        faqs: [
            {
                q: "What is the difference between Schoology's orange Test/Quiz and purple Assessments?",
                a: "Orange-icon Test/Quiz items use legacy HTML forms (MC, T/F, Matching, Ordering, Blanks), whereas purple-icon Assessments add Enhanced interactive items like Number Line, Label Image, and Highlight Hotspot that pair best with Alt+S.",
            },
            {
                q: "Can ExamGhost solve Schoology Number Line and Label Image questions?",
                a: "Yes, via Alt+S screenshot capture. Drag a box over the number line or diagram and open Alt+3 Explain to see the exact tick mark or label placement before clicking it yourself.",
            },
            {
                q: "Does ExamGhost type symbols into Schoology's Math Short Answer keypad?",
                a: "ExamGhost solves the equation and shows the formatted result in Alt+3 Explain, while you click the virtual fraction, exponent, and unit buttons inside Schoology's math keyboard.",
            },
            {
                q: "How does Highlight mode (Alt+2) help on Schoology practice quizzes?",
                a: "Alt+2 marks the correct choice with a subtle checkmark so you confirm your own reasoning before clicking submit—helpful for reviewing before district benchmarks.",
            },
            {
                q: "Is ExamGhost free to try on Schoology?",
                a: "Yes. Every account includes 5 free solves per day with no credit card required, covering both double-click solves and Alt+S diagram snips.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
            "moodle-quiz-solver",
            "d2l-brightspace-quiz-solver",
            "google-forms-quiz-solver",
        ],
    },

    "google-forms-quiz-solver": {
        slug: "google-forms-quiz-solver",
        metaTitle: "Google Forms Quiz Solver: Grids & Quizzes (Free)",
        h1: "Google Forms Quiz Solver with Step-by-Step Explanations",
        metaDescription:
            "Solve Google Forms quizzes, Multiple choice grids, Checkbox grids, and Short answers with Scan page & answer, Alt+S snips, and Alt+3 explanations.",
        breadcrumbLabel: "Google Forms Quiz Solver",
        heroSubtitle:
            "Designed for Google Forms quizzes with Answer Keys, handling single-page forms, row-by-column matrix grids, and Response validation rules without leaving your tab.",
        aeoSummary:
            "ExamGhost solves Google Forms quiz questions directly inside Chrome, Edge, Brave, and Arc. Double-clicking or clicking Scan page & answer handles Multiple choice, Checkboxes, Dropdown, and Short answer blocks, while Alt+S captures Multiple choice grids, Checkbox grids, and embedded charts. Free accounts include 5 daily solves, with unlimited plans from $19 monthly.",
        workflowHeading: "How Google Forms quizzes, matrix grids, and branching sections work",
        workflowParagraphs: [
            "When an instructor flips Settings > Make this a quiz in Google Forms, the form attaches an Answer Key, point weights, and optional written or video feedback to supported fields. Auto-grading runs on Multiple choice, Checkboxes, Dropdown, Short answer, Multiple choice grid (one choice per row), and Checkbox grid (multiple picks per row), whereas Paragraph and File upload items wait for manual review.",
            "Two Google Forms features shape how extensions interact with a form. First, authors can enable Response validation on Short answer, Paragraph, or Checkboxes to enforce Regular Expressions, numeric bounds, character counts, or exact checkbox totals before letting you advance. Second, section branching ('Go to section based on answer') loads only one section in the DOM at a time rather than the entire quiz.",
        ],
        questionFormats: [
            {
                label: "Multiple Choice, Checkboxes & Dropdowns",
                detail:
                    "Standard Google Forms selection cards—with or without an 'Other' option—fill directly on double-click or during a Scan page & answer pass.",
            },
            {
                label: "Multiple Choice Grid & Checkbox Grid",
                detail:
                    "Row-by-column matrix tables compare several prompts against shared column headers. Alt+S captures the entire grid header and row structure cleanly.",
            },
            {
                label: "Short Answer & Paragraph Prompts",
                detail:
                    "One-line Short answers auto-fill or copy to clipboard, while Paragraph responses benefit from reviewing a structured outline in Alt+3 Explain.",
            },
            {
                label: "Linear Scale (0–10), Rating & Embedded Images",
                detail:
                    "Scale endpoints and embedded question charts render visually above choices; Alt+S reads the image context alongside the scale labels.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click any Multiple choice, Checkboxes, Dropdown, or Short answer card to solve inline; on single-section forms, Scan page & answer scrolls and fills all visible items in one batch.",
            snapItNotes:
                "Use Alt+S for Multiple choice grids, Checkbox grids, Linear scales, or embedded graphs where keeping column headers aligned with each row prevents misreads.",
            modeRecommendation:
                "Use Alt+1 Quick or Alt+2 Highlight for fast radio and checkbox checks, and switch to Alt+3 Explain when a Short answer must satisfy strict Response validation formatting.",
        },
        verifiedLimitations: [
            "Per-question Response validation (RegEx patterns, numeric bounds, exact character length, or required checkbox counts) will block submission if pasted text breaks the author's format rule.",
            "Forms using 'Go to section based on answer' branching render one section at a time, so Scan page & answer only sees the currently loaded section.",
            "File upload fields require uploading your own work, and Paragraph responses are graded manually by the form owner.",
            "Always follow your instructor's or organization's rules on AI tools for graded Google Forms quizzes.",
        ],
        faqs: [
            {
                q: "Does ExamGhost work on Google Forms Multiple Choice Grid and Checkbox Grid questions?",
                a: "Yes. Because grid matrices split row prompts across shared column headers, press Alt+S and drag a box around the full grid so ExamGhost maps every row to the right column.",
            },
            {
                q: "How does Scan page & answer handle multi-section Google Forms?",
                a: "Scan page & answer reads every question currently visible in the browser DOM. If your form uses section branching or Next buttons, run a scan on each section as it loads.",
            },
            {
                q: "Why might a Google Forms Short Answer fail Response Validation?",
                a: "Form creators can attach RegEx patterns, number ranges, or length rules that reject mismatched formatting. Open Alt+3 Explain to check the exact format required before pasting.",
            },
            {
                q: "Which mode works best for Google Forms Paragraph vs. Multiple Choice items?",
                a: "Use Alt+1 Quick or Alt+2 Highlight on radio buttons, checkboxes, and dropdowns. Switch to Alt+3 Explain for Paragraph prompts so you can read the reasoning and write in your own words.",
            },
            {
                q: "Can I try ExamGhost on Google Forms without a credit card?",
                a: "Yes. Every account receives 5 free solves per day with zero card required; paid plans ($19/month, $99/year, or $199 lifetime) remove daily caps with a 14-day refund window.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "moodle-quiz-solver",
            "schoology-quiz-solver",
            "blackboard-quiz-solver",
            "d2l-brightspace-quiz-solver",
        ],
    },

    "mcgraw-hill-connect-aleks-solver": {
        slug: "mcgraw-hill-connect-aleks-solver",
        metaTitle: "McGraw Hill Connect & ALEKS Solver (Free Plan)",
        h1: "McGraw Hill Connect and ALEKS Homework Helper",
        metaDescription:
            "Get step-by-step help for McGraw Hill Connect, SmartBook 2.0 Concepts, and ALEKS Learning Mode using Alt+S for graphs, Number Lines, and Equation Palettes.",
        breadcrumbLabel: "McGraw Hill Connect & ALEKS Homework Helper",
        heroSubtitle:
            "Built for Connect assignments, SmartBook 2.0 adaptive Concept checks, and ALEKS Learning Mode topics with Alt+S capture for Graphing Palettes and equation templates.",
        aeoSummary:
            "ExamGhost supports McGraw Hill Connect homework, SmartBook 2.0 Concepts, and ALEKS Learning Mode in Chrome, Edge, Brave, and Arc. Double-clicking solves text-based Connect and SmartBook cards inline, while Alt+S and Alt+3 Explain break down ALEKS Equation Entry, Graphing Palette plots, and Number Line inequalities. Free accounts include 5 daily solves.",
        workflowHeading: "Connect assignments, SmartBook 2.0 Concepts, and ALEKS Learning Mode",
        workflowParagraphs: [
            "McGraw Hill splits coursework across two distinct environments. Connect pairs standard instructor-built homework and quiz banks with SmartBook 2.0, an adaptive reading system organized around granular Concepts. Answering typically two questions correctly completes a Concept, wrong answers send you 'Back to Book' to review yellow-highlighted passages, and ungraded Recharge mode unlocks after completion with blue highlights on fading topics.",
            "ALEKS operates separately around an adaptive Knowledge Space measured by the ALEKS Pie. Initial and Progress Knowledge Checks (usually 25 to 30 open-response questions without hints) calibrate what sits in your Topic Carousel for Learning Mode. Inside Learning Mode, problems rely on an interactive Answer Editor / Equation Entry Palette for fractions, radicals, and matrices, plus Cartesian Graphing Palettes, Number Line tools, and chemistry templates.",
        ],
        questionFormats: [
            {
                label: "Connect Homework & Accounting Tables",
                detail:
                    "Standard multiple choice, fill-in-the-blank, and multi-question Connect worksheets respond to double-click or Scan page & answer on scrollable pages.",
            },
            {
                label: "SmartBook 2.0 Concepts & Recharge Cards",
                detail:
                    "Single adaptive cards test yellow-highlighted reading objectives one concept at a time. Double-click or Alt+2 verifies each concept check before advancing.",
            },
            {
                label: "ALEKS Answer Editor & Equation Entry Palette",
                detail:
                    "Fractions, exponents, radicals, and matrices live inside custom template cursors navigated with Arrow and Tab keys. Alt+S captures the prompt cleanly.",
            },
            {
                label: "ALEKS Graphing Palette & Number Line Tools",
                detail:
                    "Plotting points, parabolas, asymptotes, shaded regions, or open/closed number-line circles happens on HTML canvases best captured via Alt+S.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click works on text-based Connect questions and individual SmartBook 2.0 Concept or Recharge cards, while Scan page & answer helps on multi-question Connect assignments.",
            snapItNotes:
                "Use Alt+S as your default trigger on ALEKS Learning Mode problems, Equation Entry prompts, Graphing Palette grids, Number Line inequalities, and multi-column Connect accounting schedules.",
            modeRecommendation:
                "Run Alt+3 Explain on ALEKS Learning Mode and Connect quantitative problems to see exact coordinates, fraction syntax, and step-by-step derivations; use Alt+2 Highlight on SmartBook Concept checks.",
        },
        verifiedLimitations: [
            "ExamGhost cannot directly click ALEKS Graphing Palette tools, toggle open/closed Number Line endpoints, or move template cursors inside the Equation Entry Palette—enter the solved steps yourself.",
            "SmartBook 2.0 and ALEKS Learning Mode display one adaptive item at a time, so Scan page & answer cannot pre-solve upcoming concepts.",
            "ALEKS Progress Knowledge Checks hide explanations and reduce mastered Pie slices if concepts were memorized superficially; use Alt+3 in Learning Mode and SmartBook Recharge to build real retention.",
            "Intended for unproctored homework and adaptive practice aligned with your course policy.",
        ],
        faqs: [
            {
                q: "How does ExamGhost handle SmartBook 2.0 Concepts vs. standard Connect homework?",
                a: "SmartBook 2.0 and Recharge serve one adaptive Concept card at a time, so double-click or Alt+2 Highlight works per card. Multi-question Connect assignments also support Scan page & answer across visible prompts.",
            },
            {
                q: "Why should I use Alt+S instead of double-clicking on ALEKS problems?",
                a: "ALEKS renders math expressions, chemical formulas, number lines, and coordinate grids inside specialized interactive canvases. Alt+S captures the exact visual problem and equations on your screen.",
            },
            {
                q: "Can ExamGhost plot points on the ALEKS Graphing Palette or type into the Answer Editor?",
                a: "No. ExamGhost calculates the exact expression, intercepts, or inequalities in the Alt+3 Explain drawer, and you enter them using ALEKS's fraction templates, Arrow/Tab keys, and graphing tools.",
            },
            {
                q: "Which ExamGhost mode works best for ALEKS Learning Mode?",
                a: "Alt+3 Explain is ideal because ALEKS requires multi-step open-response accuracy, and understanding the method in Learning Mode prepares you for unassisted Progress Knowledge Checks.",
            },
            {
                q: "Are Alt+S screenshot solves on ALEKS included in the free plan?",
                a: "Yes. Every free account includes 5 total solves per day across double-click and Alt+S snips, with unlimited plans at $19/month, $99/year, or $199 lifetime.",
            },
        ],
        relatedSlugs: [
            "pearson-mylab-mastering-solver",
            "cengage-mindtap-webassign-solver",
            "wileyplus-quiz-solver",
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
        ],
    },

    "pearson-mylab-mastering-solver": {
        slug: "pearson-mylab-mastering-solver",
        metaTitle: "Pearson MyLab & Mastering Helper (Free Plan)",
        h1: "Pearson MyLab and Mastering Homework Helper",
        metaDescription:
            "Solve Pearson MyLab Math, Stat, and Mastering Chemistry or Physics problems with Alt+S for Grapher plots, Math Palette syntax, and Alt+3 steps.",
        breadcrumbLabel: "Pearson MyLab & Mastering Homework Helper",
        heroSubtitle:
            "Built for the MyLab/MathXL Player and Mastering STEM assignments, pairing Alt+S Grapher and free-body capture with Alt+3 walkthroughs that keep your exact numbers.",
        aeoSummary:
            "ExamGhost helps students work through Pearson MyLab and Mastering homework across Chrome, Edge, Brave, and Arc. Double-clicking handles text and multiple-choice items, while Alt+S captures MyLab Grapher grids, Math Palette equations, and Mastering symbolic physics or chemistry prompts. Alt+3 Explain works through your active randomized numbers without resetting the problem. Five daily solves are free.",
        workflowHeading: "Inside the MyLab/MathXL Player, Grapher, and Mastering toolbars",
        workflowParagraphs: [
            "Pearson's homework suite divides into two distinct interfaces documented in Pearson student help guides. MyLab Math, Statistics, and Economics run inside the MyLab/MathXL Player featuring a bottom Math Palette for fractions, mixed numbers, roots, exponents, and matrices—plus an interactive Grapher that expands via 'Click to enlarge graph' to expose Line, Parabola, Circle, Curve, Solid/Dashed, and Region Shading tools before requiring a Save click.",
            "Mastering Chemistry, Physics, Biology, and Engineering use symbolic math toolbars with Templates and Symbols menus (for Greek letters, vectors, and reduced Planck constant hbar) alongside Value-with-Units boxes. Unlike Pearson's built-in 'Help Me Solve This'—which forces a brand-new randomized problem afterward—or 'View an Example' with different numbers, working from your active screen keeps your exact coefficients intact.",
        ],
        questionFormats: [
            {
                label: "MyLab Math Palette & Keyboard Shortcuts",
                detail:
                    "Fractions, exponents, radicals, and matrices use backslash commands or bottom toolbar templates inside the MathXL Player.",
            },
            {
                label: "MyLab Interactive Grapher (Enlarged Canvas)",
                detail:
                    "Expanding the graph window unlocks multi-point curves, conics, asymptotes, and shaded inequalities—capture the prompt and grid with Alt+S.",
            },
            {
                label: "Mastering Symbolic Math & Value with Units",
                detail:
                    "Physics and chemistry inputs check both numerical precision and exact unit formatting, returning 'No credit lost, try again' on syntax errors.",
            },
            {
                label: "Sequential Multi-Part Mastering Problems",
                detail:
                    "Many Mastering exercises lock Part B until Part A is submitted, recording partial progress part by part into the gradebook.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves standard MyLab multiple choice, dropdown selections, and text-based Mastering questions; Scan page & answer works best on static multi-question review sheets rather than single-item player screens.",
            snapItNotes:
                "Use Alt+S on MyLab Grapher tasks, Math Palette equation prompts, Mastering physics vector or free-body diagrams, and chemistry reaction schemes.",
            modeRecommendation:
                "Pair Alt+3 Explain with Pearson homework whenever you want stepped algebra or unit conversions for your exact randomized numbers; use Alt+1 Quick or Alt+2 Highlight for fast conceptual checks.",
        },
        verifiedLimitations: [
            "ExamGhost cannot click Grapher drawing tools, toggle solid/dashed lines, shade regions, or press Save on the enlarged MyLab graph window—use the intercepts and points from Alt+3 to plot manually.",
            "Sequential Mastering problems often hide later parts until earlier parts are submitted, so each unlocked part must be checked in turn.",
            "Symbolic Templates, Greek symbols, and Value-with-Units boxes require Pearson's exact toolbar syntax; heed 'No credit lost, try again' formatting hints before spending graded attempts.",
            "Use ExamGhost on unproctored homework and Study Plan practice according to your course rules.",
        ],
        faqs: [
            {
                q: "How does ExamGhost compare to Pearson's Help Me Solve This and View an Example?",
                a: "Pearson's Help Me Solve This replaces your active problem with new randomized numbers afterward, and View an Example walks through different numbers. ExamGhost's Alt+3 Explain explains the steps for the exact numbers on your screen.",
            },
            {
                q: "Can ExamGhost solve Pearson MyLab Grapher questions?",
                a: "Yes, using Alt+S. Capture the prompt and grid to get exact ordered pairs, intercepts, vertex coordinates, and shading direction in Alt+3, then plot them in the enlarged Grapher and click Save.",
            },
            {
                q: "Why do Mastering Physics or Chemistry parts unlock one by one?",
                a: "Mastering logs partial credit per part and frequently keeps Part B hidden until Part A is graded. Trigger double-click or Alt+S as each new part appears.",
            },
            {
                q: "Does ExamGhost type into the MyLab Math Palette or Mastering Value-with-Units boxes?",
                a: "Plain text and numeric boxes accept quick fill or paste, while specialized Math Palette templates, vectors, and unit dropdowns should be entered through Pearson's toolbar using the Alt+3 expression.",
            },
            {
                q: "Which browsers support ExamGhost on Pearson MyLab and Mastering?",
                a: "ExamGhost runs on Chrome, Edge, Brave, and Arc on macOS and Windows, starting with 5 free daily solves and no credit card required.",
            },
        ],
        relatedSlugs: [
            "mcgraw-hill-connect-aleks-solver",
            "cengage-mindtap-webassign-solver",
            "wileyplus-quiz-solver",
            "canvas-lms-quiz-solver",
            "d2l-brightspace-quiz-solver",
        ],
    },

    "cengage-mindtap-webassign-solver": {
        slug: "cengage-mindtap-webassign-solver",
        metaTitle: "Cengage MindTap & WebAssign Helper (Free Plan)",
        h1: "Cengage MindTap and WebAssign Homework Helper",
        metaDescription:
            "Solve Cengage MindTap (CNOWv2, Aplia, OWLv2) and WebAssign STEM problems with Alt+S for calcPad/chemPad notation, sig figs, and Alt+3 explanations.",
        breadcrumbLabel: "Cengage MindTap & WebAssign Homework Helper",
        heroSubtitle:
            "Handles MindTap learning paths (CNOWv2, Aplia, OWLv2) and WebAssign algorithmic STEM homework with Alt+3 checks for sig figs, lowercase-e notation, and pad syntax.",
        aeoSummary:
            "ExamGhost supports Cengage MindTap activities and WebAssign STEM homework in Chrome, Edge, Brave, and Arc. Double-clicking or Scan page & answer solves MindTap reading quizzes, Aplia prompts, and scrollable WebAssign sheets, while Alt+S and Alt+3 Explain verify calcPad, chemPad, physPad, and scientific-notation significant figures before you spend a limited submission. Five solves daily are free.",
        workflowHeading: "MindTap integrated apps vs. WebAssign pads and submission rules",
        workflowParagraphs: [
            "Cengage splits coursework between MindTap's unit learning path and WebAssign's STEM homework engine. Inside MindTap, clicking an activity's Start button can launch native practice quizzes or embedded discipline tools: CNOWv2 for accounting and finance schedules, Aplia for multi-part economics sets, OWLv2 for chemistry mastery, and SAM for Microsoft Office simulations and downloadable file projects.",
            "WebAssign serves physics, calculus, and chemistry problems with per-student randomized values shown in red, paired with specialized entry palettes—mathPad, calcPad, chemPad, and physPad Symbolic mode. WebAssign enforces strict formatting documented in Cengage's student guides: case-sensitive variables (x versus X), no commas inside large numbers (5280), lowercase 'e' scientific notation (1.23e-5), and significant-figure checks (2.3e4) alongside limited per-part or per-question Submit Answer attempts.",
        ],
        questionFormats: [
            {
                label: "WebAssign calcPad, mathPad & physPad Symbolic",
                detail:
                    "Integrals, matrices, vectors, and Mathematica-graded physics expressions use pad templates and case-sensitive symbols best verified in Alt+3.",
            },
            {
                label: "WebAssign chemPad Equations & Charges",
                detail:
                    "Balanced chemical formulas, isotopes, oxidation states, and reaction arrows render cleanly when captured with Alt+S.",
            },
            {
                label: "Scientific Notation (1.23e-5) & Sig-Fig Rules",
                detail:
                    "Numerical sig-fig questions check both value (+/-2% or +/-1 last digit) and digit count, requiring lowercase 'e' notation.",
            },
            {
                label: "MindTap CNOWv2, Aplia & OWLv2 Activities",
                detail:
                    "Browser-rendered accounting tables, economics graphs, and chemistry mastery steps respond to double-click and Alt+S.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click works on MindTap reading checks, Aplia multiple choice, and standard WebAssign items; Scan page & answer processes long, single-page scrollable WebAssign assignment sheets in batches.",
            snapItNotes:
                "Use Alt+S for WebAssign randomized math integrals, chemPad chemical equations, physPad vector diagrams, and multi-column CNOWv2 accounting schedules.",
            modeRecommendation:
                "Use Alt+3 Explain on WebAssign so you verify significant figures, lowercase 'e' scientific notation, and variable casing before clicking Submit Answer; use Alt+2 Highlight on MindTap reading checks.",
        },
        verifiedLimitations: [
            "WebAssign randomizes algorithmic numbers per student; never rely on static external keys—solve or Alt+S snip the exact numbers on your own screen.",
            "ExamGhost does not click calcPad, chemPad, or physPad palette buttons automatically, nor does it complete downloadable SAM Office (.docx/.xlsx) file-upload projects.",
            "Check WebAssign's Scoring and Assignment Information banner for submission caps per part or question, and remove commas before submitting large numbers.",
            "Follow your instructor's course rules on AI assistance for graded MindTap and WebAssign assignments.",
        ],
        faqs: [
            {
                q: "Why do my WebAssign numbers differ from a classmate's assignment?",
                a: "WebAssign generates per-student randomized algorithmic values (often highlighted in red). ExamGhost reads the exact numbers rendered on your browser screen via double-click, Scan page & answer, or Alt+S.",
            },
            {
                q: "How do I avoid wasting WebAssign submission attempts on formatting errors?",
                a: "Use Alt+3 Explain to check full-precision intermediate steps, target significant figures, lowercase 'e' scientific notation (such as 1.23e-5), and variable casing before clicking Submit Answer.",
            },
            {
                q: "Does ExamGhost work inside MindTap's CNOWv2, Aplia, and OWLv2 tools?",
                a: "Yes for browser-based questions, tables, and problem sets using double-click or Alt+S. Downloadable SAM Microsoft Office simulation files run outside browser quiz DOMs.",
            },
            {
                q: "Can ExamGhost enter formulas directly into calcPad, chemPad, or physPad?",
                a: "ExamGhost shows the exact symbolic or chemical expression in the Alt+3 panel so you can enter fractions, subscripts, charges, or vectors accurately using WebAssign's pad.",
            },
            {
                q: "Can Scan page & answer solve an entire WebAssign homework sheet at once?",
                a: "Yes. Because WebAssign typically displays assignment items on one scrollable page, Scan page & answer works through visible questions in batches for you to review before submitting.",
            },
        ],
        relatedSlugs: [
            "pearson-mylab-mastering-solver",
            "mcgraw-hill-connect-aleks-solver",
            "wileyplus-quiz-solver",
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
        ],
    },

    "wileyplus-quiz-solver": {
        slug: "wileyplus-quiz-solver",
        metaTitle: "WileyPlus Homework & Quiz Helper (Free Plan)",
        h1: "WileyPlus Homework and Adaptive Practice Helper",
        metaDescription:
            "Solve WileyPLUS assignments, Adaptive Practice (ORION), and multi-step accounting schedules using Expand Question, Alt+S snips, and Alt+3 explanations.",
        breadcrumbLabel: "WileyPlus Homework & Quiz Helper",
        heroSubtitle:
            "Built for WileyPLUS homework exercises, accounting List of Accounts dropdowns, and Adaptive Practice (formerly ORION) Pre-Lecture, Practice, and Review sessions.",
        aeoSummary:
            "ExamGhost supports WileyPLUS homework and Adaptive Practice (formerly ORION) across Chrome, Edge, Brave, and Arc. Double-clicking answers multiple-choice and dropdown items inline, while pairing WileyPLUS's Expand Question view with Alt+S and Alt+3 Explain solves wide accounting schedules and algorithmic STEM tables accurately. Free accounts include 5 solves daily.",
        workflowHeading: "WileyPLUS Adaptive Practice (ORION) and multi-step accounting tables",
        workflowParagraphs: [
            "WileyPLUS splits coursework between standard or algorithmic assignments and Adaptive Practice (formerly ORION), which pairs Wiley Reader sections with Pre-Lecture, Practice, and Review modes. Adaptive Practice tracks Performance—your ratio of correct to attempted or skipped items—separately from Proficiency, which weighs question difficulty, objective importance, and your self-reported confidence level.",
            "In accounting, finance, and quantitative STEM exercises, WileyPLUS relies on dense multi-part worksheets featuring List of Accounts Dropdowns, Type-ahead auto-suggest boxes, and linked Numeric / Free Entry schedules. Wiley's student best-practices guide highlights two key habits: clicking Expand Question to view wide schedules without horizontal clipping, and picking an account name directly from the Type-ahead suggestion menu rather than free-typing.",
        ],
        questionFormats: [
            {
                label: "Adaptive Practice (ORION) Pre-Lecture, Practice & Review",
                detail:
                    "Presents one adaptive question at a time tied to Wiley Reader objectives and a student confidence slider.",
            },
            {
                label: "Accounting Dropdowns & Type-Ahead List of Accounts",
                detail:
                    "Journal entries and financial statements require selecting exact account titles from dropdown or type-ahead auto-suggest menus.",
            },
            {
                label: "Multi-Line Algorithmic Schedules (Expand Question)",
                detail:
                    "Balance sheets, cash-flow tables, and multi-part STEM tables use per-student randomized figures across linked cells.",
            },
            {
                label: "Multiple Choice & Wiley Reader Concept Checks",
                detail:
                    "Standard selection questions and end-of-section reading checks respond directly to double-click and Alt+2 Highlight.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click solves WileyPLUS multiple-choice questions, dropdown blocks, and single Adaptive Practice cards, while Scan page & answer handles multi-question standard homework sets.",
            snapItNotes:
                "Click Expand Question on wide WileyPLUS accounting or finance tables, then press Alt+S to snip the full journal schedule or Wiley Reader figure cleanly.",
            modeRecommendation:
                "Use Alt+3 Explain to check debit/credit balances, multi-step formulas, and weak Adaptive Practice objectives so your Proficiency score reflects real understanding; use Alt+2 Highlight for MCQ review.",
        },
        verifiedLimitations: [
            "WileyPLUS docs note that free-typing into Type-ahead account fields instead of clicking a menu suggestion can fail grading; always select the suggested account item after checking Alt+3.",
            "Adaptive Practice (ORION) adapts one question at a time based on difficulty and confidence, so Scan page & answer cannot pre-solve upcoming adaptive items.",
            "Very large algorithmic accounting schedules can contain dozens of linked rows; expand the question and capture one table section at a time with Alt+S for reliable arithmetic.",
            "Follow your instructor's course rules regarding AI tools on graded WileyPLUS assignments.",
        ],
        faqs: [
            {
                q: "Does ExamGhost work on WileyPLUS Adaptive Practice (formerly ORION)?",
                a: "Yes. Trigger double-click or Alt+S on each Pre-Lecture, Practice, or Review question as it appears. Reading Alt+3 Explain helps address weak objectives so your Proficiency metric improves alongside Performance.",
            },
            {
                q: "How should I solve wide WileyPLUS accounting journal entries and balance sheets?",
                a: "Click WileyPLUS's Expand Question toggle so all columns fit cleanly on screen, then capture the schedule with Alt+S in Alt+3 Explain mode to verify every account line and numeric cell.",
            },
            {
                q: "Why shouldn't I paste directly into WileyPLUS Type-ahead account fields?",
                a: "WileyPLUS best-practice guides warn that manual typing without selecting an item from the auto-suggest dropdown can cause grading errors. Read the account title from ExamGhost and click the matching menu option.",
            },
            {
                q: "Does ExamGhost handle WileyPLUS algorithmic numbers?",
                a: "Yes. Because ExamGhost solves straight from your active browser screen, every calculation uses the exact randomized numbers assigned to your WileyPLUS attempt.",
            },
            {
                q: "Is there a free plan for WileyPLUS homework help?",
                a: "Yes. Every user gets 5 free solves per day with no credit card required; paid plans ($19/month, $99/year, or $199 lifetime) remove daily limits and include a 14-day money-back guarantee.",
            },
        ],
        relatedSlugs: [
            "mcgraw-hill-connect-aleks-solver",
            "pearson-mylab-mastering-solver",
            "cengage-mindtap-webassign-solver",
            "canvas-lms-quiz-solver",
            "d2l-brightspace-quiz-solver",
        ],
    },
};
