import type { PlatformFactEntry } from "./platform-editorial-types";

export const PLATFORM_FACTS_BATCH_1: Record<string, PlatformFactEntry> = {
    "canvas-lms-quiz-solver": {
        slug: "canvas-lms-quiz-solver",
        name: "Canvas",
        officialDocsUrls: [
            "https://community.instructure.com/en/en/kb/articles/662767-what-are-quizzes",
            "https://community.instructure.com/en/en/kb/articles/658474-classic-quizzes-vs-new-quizzes-feature-comparison",
            "https://community.instructure.com/en/en/kb/articles/661051-how-do-i-create-a-categorization-question-in-new-quizzes",
            "https://community.instructure.com/en/en/kb/articles/661063-how-do-i-insert-stimulus-content-in-new-quizzes",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Anchor LMS page with clear US search demand and distinct Classic Quizzes vs. New Quizzes workflow coverage.",
        searchDemandNote:
            "US demand: 'canvas quiz' (1,300/mo, KD 7), 'canvas quiz solver' (390/mo, KD 0), 'canvas answers' (170/mo, KD 0), 'canvas quiz solver extension' (170/mo, KD 1).",
        notes:
            "Instructure KB documents two separate engines: Classic Quizzes (/quizzes/, Question Banks, separate Fill-in-Blank, Multiple-Blanks, and Multiple-Dropdowns, Formula [x] questions) and New Quizzes (LTI SPA under /assignments/, Item Banks, Stimulus split-pane content, Categorization, Ordering, Hot Spot, and unified Fill in the Blank). Also verified kb/articles/661078 (bank migration), 661061 (Ordering), 661056 (Hot Spot), and 660995 (quiz options).",
    },
    "blackboard-quiz-solver": {
        slug: "blackboard-quiz-solver",
        name: "Blackboard",
        officialDocsUrls: [
            "https://help.anthology.com/blackboard/instructor/en/assessments/questions/question-types.html",
            "https://help.anthology.com/blackboard/instructor/en/original-course-view/tests,-pools,-and-surveys/question-types.html",
            "https://help.anthology.com/blackboard/instructor/en/assessments/questions/question-types/calculated-formula-questions.html",
            "https://help.anthology.com/blackboard/instructor/en/course-and-content-management/add-content/content-editor/math-editor.html",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Major higher-ed LMS with measurable US search demand and distinct Original vs. Ultra Course View, Calculated Formula, Jumbled Sentence, and WIRIS mechanics.",
        searchDemandNote:
            "US demand: 'blackboard quiz' (390/mo, KD 5), 'blackboard ai' (210/mo, KD 19), 'blackboard quiz answers' (40/mo, KD 6), 'blackboard answers' (10/mo, KD 13).",
        notes:
            "Anthology Blackboard Help covers both Original Course View and Ultra Course View. Key question types verified: Calculated Formula ([x] randomized variables, reserved constants/functions pi/e/sin/cos, SVG-rendered formulas), Jumbled Sentence ([word] bracket dropdowns with distractors and partial credit), Hot Spot (hidden pin vs visible MC/MA zones), Fill in Multiple Blanks, Multiple Answer, and WIRIS/MathJax rich-text equation editor. Also verified hotspot-questions.html and jumbled-sentence-questions.html.",
    },
    "moodle-quiz-solver": {
        slug: "moodle-quiz-solver",
        name: "Moodle",
        officialDocsUrls: [
            "https://docs.moodle.org/en/Quiz_activity",
            "https://docs.moodle.org/en/Question_types",
            "https://docs.moodle.org/en/Embedded_Answers_(Cloze)_question_type",
            "https://docs.moodle.org/en/Drag_and_drop_into_text_question_type",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "High-demand global LMS with unique Cloze syntax, Calculated wildcards, Drag-and-drop families, and custom .que theme architectures.",
        searchDemandNote: "US demand: 'moodle answers' (4,400/mo, KD 2), 'moodle quiz solver' (10/mo).",
        notes:
            "MoodleDocs documents mod_quiz rendering every item inside .que containers (.que.multichoice, .que.match, .que.calculated) styled per institution using Boost or Classic child themes. Core question types include Embedded Answers (Cloze) mixing inline MULTICHOICE dropdowns/radios, SHORTANSWER text fields, and NUMERICAL tolerance inputs; Matching; Calculated and Calculated Simple ({a}+{b} wildcards); Drag and drop into text ([[1]] placeholders); Drag and drop onto image and markers. Also verified Quiz_settings doc.",
    },
    "d2l-brightspace-quiz-solver": {
        slug: "d2l-brightspace-quiz-solver",
        name: "D2L Brightspace",
        officialDocsUrls: [
            "https://community.d2l.com/brightspace/kb/articles/5319-about-quizzes",
            "https://community.d2l.com/brightspace/kb/articles/3302-about-question-library",
            "https://community.d2l.com/brightspace/kb/articles/2800-creating-question-library-questions",
            "https://community.d2l.com/brightspace/kb/articles/34121-about-brightspace-rounding-rules",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Major North American higher-ed LMS with verified US search demand and unique Arithmetic (2+2), Significant Figures (x10), Round-to-Half-Even, and Submission Views mechanics.",
        searchDemandNote:
            "US demand: 'brightspace quiz' (140/mo, KD 1), 'brightspace quiz answers' (50/mo, KD 0), 'brightspace ai' (30/mo, KD 0).",
        notes:
            "D2L Brightspace KB documents the Quizzes tool and Question Library supporting T/F, M/C, Multi-Select (M-S with All or Nothing or partial grading), SA, MSA, FIB, Matching (MAT), Ordering (ORD), Written Response (WR, manual grading with rubrics), Arithmetic (2+2 with {a}/{b} variables and Round to Half Even banker's rounding per kb/34121), and Significant Figures (x10 requiring scientific notation plus unit checks and configurable sig-fig percentage deductions). Submission Views under Evaluation and Feedback control post-attempt question/answer visibility.",
    },
    "schoology-quiz-solver": {
        slug: "schoology-quiz-solver",
        name: "Schoology",
        officialDocsUrls: [
            "https://uc.powerschool-docs.com/en/schoology/latest/test-and-quiz-question-types",
            "https://uc.powerschool-docs.com/en/schoology/latest/assessment-question-types-overview",
            "https://uc.powerschool-docs.com/en/schoology/latest/assessment-question-types",
            "https://uc.powerschool-docs.com/en/schoology/latest/math-short-answer-enhanced-question-type",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Core K-12 LMS differentiated cleanly via PowerSchool's legacy Test/Quiz vs. modern Assessments (Standard and Enhanced technology-enhanced items).",
        searchDemandNote: "US demand: 'schoology answers' (90/mo, KD 1).",
        notes:
            "PowerSchool Schoology docs distinguish legacy Test/Quiz (orange icon: True/False, Multiple Choice, Ordering, Short Answer/Essay, Fill-in-the-Blank via underscores, Matching) from modern Assessments (purple icon, AMP engine) split into Standard types and Enhanced technology-enhanced items (TEIs): Drag and Drop, Fill in the Blank Dropdown, Highlight Hotspot, Highlight Text, Highlight Image, Label Image, Math Short Answer (math keyboard/units), and Number Line (min/max, fraction/decimal ticks, snap-to-ticks, threshold).",
    },
    "google-forms-quiz-solver": {
        slug: "google-forms-quiz-solver",
        name: "Google Forms",
        officialDocsUrls: [
            "https://support.google.com/docs/answer/7032287?hl=en",
            "https://support.google.com/docs/answer/7322334?hl=en",
            "https://support.google.com/docs/answer/3378864?hl=en",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Active US search demand and distinct Google Forms quiz mode, matrix grids, response validation, and section branching structure.",
        searchDemandNote:
            "US demand: 'google forms ai' (210/mo, KD 10), 'google forms answer finder' (170/mo, KD 0), 'google forms solver' (30/mo, KD 0), 'google forms quiz solver' (10/mo).",
        notes:
            "Google Forms quizzes enable Settings > Make this a quiz with Answer Key, point values, and written/YouTube feedback. Supports Multiple choice, Checkboxes, Dropdown, Short answer, Paragraph, Linear scale (0/1 to 2-10), Rating, Multiple choice grid (1 per row), and Checkbox grid (multi-select per row), plus per-question Response validation (RegEx, number range, length, checkbox count) and section branching.",
    },
    "mcgraw-hill-connect-aleks-solver": {
        slug: "mcgraw-hill-connect-aleks-solver",
        name: "McGraw Hill Connect & ALEKS",
        officialDocsUrls: [
            "https://www.mheducation.com/highered/digital-products/connect/student-tools/smartbook.html",
            "https://info.mheducation.com/rs/128-SJW-347/images/2023_Student_Guide_to_SmartBook.pdf",
            "https://www.aleks.com/resources/ALEKS_Knowledge_Checks_Overview_for_Students.pdf",
            "https://www.aleks.com/highered/math/New_ALEKS_Student_Module_Reference_Guide.pdf",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "High US search demand and distinct Connect assignments, SmartBook 2.0 adaptive reading, and ALEKS Knowledge Check / Learning Mode workflows.",
        searchDemandNote:
            "US demand: 'mcgraw hill connect answers' (2,400/mo, KD 1), 'aleks answers' (720/mo, KD 0), 'smartbook solver' (590/mo, KD 0), 'aleks math solver' (20/mo), 'mcgraw hill connect solver' (20/mo).",
        notes:
            "Connect pairs standard question-bank assignments with SmartBook 2.0 adaptive reading, where students complete granular Concepts (typically 2 correct questions per concept; wrong answers trigger Back to Book) and can review later in ungraded Recharge mode (blue highlights on weak concepts). ALEKS is an adaptive system built around Knowledge Checks (Initial & Progress, ~25-30 open-response items updating the ALEKS Pie) and Learning Mode (Topic Carousel), using an interactive Answer Editor / Equation Entry Palette, Graphing Palette, Number Line tools, and chemistry templates.",
    },
    "pearson-mylab-mastering-solver": {
        slug: "pearson-mylab-mastering-solver",
        name: "Pearson MyLab & Mastering",
        officialDocsUrls: [
            "https://help.pearsoncmg.com/xl/student/mml_global/Content/enter_answers_mxl_player.htm",
            "https://help.pearsoncmg.com/xl/student/mml_global/Content/use_math_palette.htm",
            "https://help.pearsoncmg.com/xl/student/mml_global/Content/use_grapher.htm",
            "https://help.pearsoncmg.com/mastering/student/standalone/TopicsStudent/enter_symbolic_math.htm",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Very high US search demand and rich platform-specific MathXL Player, Grapher, Math Palette, and Mastering symbolic math mechanics.",
        searchDemandNote:
            "US demand: 'pearson mylab answers' (14,800/mo, KD 16), 'mastering chemistry answers' (2,900/mo, KD 0).",
        notes:
            "MyLab (Math/Stat/Economics) runs in the MyLab/MathXL Player featuring the Math Palette (fractions, mixed numbers, roots, exponents, matrices) and interactive Grapher ('Click to enlarge graph' / magnifying glass opens full Line, Parabola, Circle, Curve, Shading, Solid/Dashed palette, requiring Save). Mastering (Physics/Chemistry/Biology) uses symbolic math Templates/Symbols menus (Greek letters, hbar, vectors, Value-with-Units), sequential multi-part questions logging partial progress, and wrong-answer feedback ('No credit lost, try again' vs attempt deductions). Learning aids include Help Me Solve This (resets with new randomized numbers) and View an Example.",
    },
    "cengage-mindtap-webassign-solver": {
        slug: "cengage-mindtap-webassign-solver",
        name: "Cengage MindTap & WebAssign",
        officialDocsUrls: [
            "https://help.cengage.com/mindtap/mt-student/mindtap/course-activities.html",
            "https://help.cengage.com/webassign/student_guide/webassign/t_s_answering_calcpad.htm",
            "https://help.cengage.com/webassign/student_guide/webassign/t_s_answering_chempad.htm",
            "https://help.cengage.com/webassign/student_guide/webassign/t_s_answering_numerical_sigfigs.htm",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Major publisher platform with 4,000+/mo combined US search demand previously marked noindex; rich distinct mechanics across MindTap apps and WebAssign STEM pads.",
        searchDemandNote:
            "US demand: 'cengage mindtap answers' (3,600/mo, KD 0), 'webassign answers' (390/mo, KD 0), 'webassign solver' (40/mo, KD 0), 'cengage solver' (10/mo).",
        notes:
            "MindTap organizes readings and graded activities into a learning path integrating CNOWv2 (accounting/finance), Aplia (economics/social sciences), SAM (Office simulations & file uploads), OWLv2 (chemistry mastery), and practice quizzes. WebAssign serves STEM homework with per-student randomized algorithmic values, specialized entry pads (mathPad, calcPad, chemPad, physPad Symbolic/Mathematica modes), strict scientific notation (lowercase 'e', e.g., 1.23e-5) and significant-figure rules (e.g., 2.3e4; default +/-2% or +/-1 last-digit tolerance), and submission limits under Question Parts, Questions, or Entire Assignment rules (Submit Answer vs Submit Assignment).",
    },
    "wileyplus-quiz-solver": {
        slug: "wileyplus-quiz-solver",
        name: "WileyPlus",
        officialDocsUrls: [
            "https://wpsupport.wiley.com/s/article/How-Students-Complete-a-WileyPLUS-Adaptive-Assignment",
            "https://wpsupport.wiley.com/s/article/What-are-Assignment-Types-in-Adaptive-Practice-for-Students",
            "https://wpsupport.wiley.com/s/article/Best-Practices-for-Completing-Exercises-in-WileyPLUS",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Clear US search demand and genuinely distinct Adaptive Practice (ORION Pre-Lecture/Practice/Review, Proficiency vs Performance) and multi-step accounting/finance table mechanics.",
        searchDemandNote: "US demand: 'wileyplus answers' (140/mo, KD 0, nav), 'wileyplus solver' (comm).",
        notes:
            "WileyPLUS combines Wiley Reader / Reading Content with Adaptive Practice (formerly ORION) across Pre-Lecture, Practice, and Review assignment types. It tracks Performance (correct vs attempted/skipped) separately from Proficiency (mastery factoring in difficulty, objective weight, and self-reported confidence). Standard and algorithmic homework exercises (especially accounting, finance, and STEM) rely heavily on Dropdown fields (e.g., List of Accounts), Type-ahead auto-suggest fields, and multi-line Numeric / Free Entry tables with an Expand Question view.",
    },
};
