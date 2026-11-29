import type { PlatformFactEntry } from "./platform-editorial-types";

export const PLATFORM_FACTS_BATCH_2: Record<string, PlatformFactEntry> = {
    "macmillan-achieve-smartwork-solver": {
        slug: "macmillan-achieve-smartwork-solver",
        name: "Macmillan Achieve & W. W. Norton Smartwork5",
        officialDocsUrls: [
            "https://mhe.my.site.com/macmillanlearning/s/article/Achieve-Introduction-to-Assessments-for-Students",
            "https://mhe.my.site.com/macmillanlearning/s/article/Introduction-to-LearningCurve-for-students",
            "https://mhe.my.site.com/macmillanlearning/s/article/Writing-mathematical-expressions-in-Achieve-Assessments",
            "https://knowledgebase.wwnorton.com/help/smartwork5-students-question-player",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Borderline US search demand (10/mo each) justified for indexation by deep technical differentiation across two distinct publisher engines (Macmillan Achieve and W. W. Norton Smartwork5), >=350 words, and passing 5-gram Jaccard/cosine thresholds.",
        searchDemandNote:
            "US demand: 'macmillan achieve answers' (10/mo, KD 4), 'smartwork5 answers' (10/mo, KD 13).",
        notes:
            "Two unrelated publisher platforms under one legacy slug. Macmillan Learning Achieve features Assessments (left Grading Settings panel, Hint/Feedback/Try Again/Skip And View Solution, highest-take Retakes, Guided Quiz Review sparkles AI with Priority Focus/On Track cards), LearningCurve adaptive quizzing (Your Target Score Progress, Read the ebook page 0-penalty, Get a hint penalty, Show answer 0 points, Personalized Study Plan), 5-tab Math Palette (Basic/Trigonometric/Alphabet/More/Help with NO SOL/UNDEF/DNE), Exact vs Numeric +/- vs Percentage +/- tolerance, and 2D Molecular Drawing (Draw/Templates/More/Select/Groups). W. W. Norton Smartwork5 features Question Player Assignment Preview (14+ types), Submit Answer, Adaptive chemistry pathways, 1-attempt Exam Assignments, Sequential (S) locked steps, Open Response (1,000 chars), Symbolic Equation Module (SEM), Chemical Equation Module (CEM), 2D Molecule Drawing Module (MDM) + Multi-Step synthesis/mechanisms (Terminal Carbons & Lone Pairs toggles), Economics Graphing Tool (reset between attempts, 100% zoom), and Numeric Entry (+/-2% tolerance + SI unit boxes).",
    },
    "hawkes-learning-certify-solver": {
        slug: "hawkes-learning-certify-solver",
        name: "Hawkes Learning",
        officialDocsUrls: [
            "https://www.hawkeslearning.com/supportcenter/what-are-learn-practice-and-certify-modes",
            "https://www.hawkeslearning.com/supportcenter/certify-what-is-the-mastery-level",
            "https://www.hawkeslearning.com/supportcenter/what-is-tutor-mode",
            "https://www.hawkeslearning.com/keyboard-shortcuts",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Top-priority US search demand (301,000/mo + 201,000/mo, KD 0) previously marked noindex; genuinely distinct Learn/Practice/Certify mastery model, Strikes, Tutor/Explain Error/AI Tutor, WebTests, and Hawkes Keypad mechanics.",
        searchDemandNote:
            "US demand: 'hawkes learning answers' (301,000/mo, KD 0), 'hawkes learning certify answers' (201,000/mo, KD 0).",
        notes:
            "Hawkes Learning structures each lesson into Learn (multimedia eBook, examples, skill checks, hawkeslearning.tv), Practice (unlimited penalty-free problems, pre-Certify difficulty selector, lower-left Tutor button with Step By Step/Hint/Display Step Answer/Learn/Solution tabs, Explain Error, and bottom-right AI Tutor), and Certify (graded randomly ordered/parameterized mastery assessment with all learning aids removed, Mastery Level % threshold, Strike limit resetting attempt when exceeded, and Save & End Certify save limits). Separate WebTests tab hosts quizzes/tests/finals. Math entry relies on the on-screen Hawkes Keypad or OS shortcuts (/, Shift+6, Shift+-, Ctrl+Alt+R/Ctrl+Option+R, etc.), flagging unneeded symbols with 'The character you entered is not required in this answer. Please try again!'. Desmos interactive graphing (WCAG 2.1 AA) provides interactives in Calculus, Precalculus, College Algebra, and Algebra & Trig, with graded graphing questions rolling out in Spring 2027 alongside static Cartesian zoom graphs.",
    },
    "knewton-alta-solver": {
        slug: "knewton-alta-solver",
        name: "Knewton Alta",
        officialDocsUrls: [
            "https://support.knewton.com/s/article/Assignment-Mastery-in-Knewton-Alta",
            "https://support.knewton.com/s/article/Mastery-Bar-Moving-Backwards-or-Not-Moving-in-Knewton-Alta",
            "https://support.knewton.com/s/article/Answering-Graphing-Questions-in-Knewton-Alta",
            "https://support.knewton.com/s/article/Question-Attempts-in-Alta-s-Adaptive-Assignments-for-Students",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "High US search demand (49,500/mo, KD 0) previously marked noindex; unique Mastery Bar, remediation pauses, asymmetric retry limits (1 vs 0), 5-box gray-halo Shading panel, and Review Center mechanics.",
        searchDemandNote:
            "US demand: 'knewton alta answers' (49,500/mo, KD 0), 'knewton alta homework answers' (10/mo, KD 44).",
        notes:
            "Knewton Alta adaptive assignments track progress via the top-right Mastery Bar (100% completion target, chevron expands per-objective proficiency). Missed questions lower proficiency and trigger just-in-time remediation where the Mastery Bar pauses during prerequisite refreshers, paired with Review Instruction, More Instruction, and View Activity Details. Attempt rules: Free Response grants 1 additional retry, whereas Multiple Choice and Multi-Select grant 0 retries. Graphing includes coordinate plotting, Move, Undo/Redo/Reset, Desmos Audio Trace (Alt+T / Option+T, H Hear Graph), and a corner Shading panel (1 blue column or red+blue pair, 5 boxes each with a draggable gray-halo dot; middle box = solid line, no shading). Equation toolbar inputs enforce exact letter case. Non-adaptive Quizzes & Tests (auto-save counter, View Unanswered/Submit Anyway, no partial credit, optional LockDown Browser) pair with the Review Center opening 14 days before assessments.",
    },
    "edgenuity-quiz-solver": {
        slug: "edgenuity-quiz-solver",
        name: "Imagine Edgenuity",
        officialDocsUrls: [
            "https://www.imaginelearning.com/programs/imagine-edgenuity/",
            "https://help.imagineedgenuity.com/hc/en-us/articles/360053611133-Features-by-Course-Type",
            "https://help.imagineedgenuity.com/hc/en-us/articles/360042627974-Quizzes-Tests-and-Exams",
            "https://help.imagineedgenuity.com/hc/en-us/articles/15509906555543-Course-tools",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "High US search demand (40,500/mo + 1,900/mo, KD 0) previously marked noindex; distinct Courseware/EdgeEX lesson sequencing, eNotes/Guided Notes/CloseReader/Course Tools, Save and Exit + Hide Viewed Questions mechanics, and strict R4 unproctored study framing.",
        searchDemandNote:
            "US demand: 'edgenuity unit test answers' (40,500/mo, KD 0), 'edgenuity answers' (1,900/mo, KD 0), 'edgenuity solver' (30/mo, KD 0).",
        notes:
            "Imagine Edgenuity (classic Courseware 3000-series and EdgeEX) structures standard lessons as Warm-up -> Instruction -> Summary -> Assignment -> Quiz, alongside Pretests (counting toward fail attempts), Unit Tests, Cumulative Exams, and EdgeEX Practice Tests/Exams. Courseware items and embedded interactive tasks score 1 point all-or-nothing with no partial credit. Built-in tools include eNotes, downloadable/fillable Guided Notes PDFs, EdgeEX CloseReader side-by-side annotation, and Course Tools (Standard, EdgeEX Scientific, Graphing, Matrix, Normal Distribution, Regression, Statistics calculators, Formula Sheets, Periodic Table, Geometry Interactive Tools Guide, Grammar Handbook). Save and Exit combined with Hide Viewed Questions locks previously viewed items upon re-entry. Strictly framed for unproctored study and practice only; campus Secure Access, SecureLock Browser, Proctorio, and AI-checked EdgeEX ELA 9-12 essays are unsupported.",
    },
    "deltamath-homework-solver": {
        slug: "deltamath-homework-solver",
        name: "DeltaMath",
        officialDocsUrls: [
            "https://help.deltamath.com/en_US/assignments/assignment-skill-settings",
            "https://help.deltamath.com/en_US/getting-started/content-overview",
            "https://help.deltamath.com/accessibility",
            "https://help.deltamath.com/en_US/assignments/assignment-overview-settings",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Clear US search demand (5,400/mo + 720/mo, KD 0) previously trapped in noindex due to legacy 0.533 overlap with WeBWorK; primary-source skill types, Required/Penalty/Back to Zero streaks, MathQuill, and straightedge/compass tools differentiate it cleanly.",
        searchDemandNote:
            "US demand: 'deltamath answers' (5,400/mo, KD 0), 'deltamath solver' (720/mo, KD 0).",
        notes:
            "DeltaMath covers 2,500+ math skills across 8 skill types including Standard, Guided (intermediate 'notice' hints), Graphing, Timed, Discovery transformation sliders, Geometric Proofs (dropdown reason menus), and Geometric Constructions (interactive straightedge and compass). Grading configures Required (default 5) and Penalty (No Penalty, 0.5 off, 1 off default, Back to Zero consecutive streak reset) scored by High Score reached. MathQuill input boxes support an ARIA on-screen keyboard, shortcuts (^, _, le, ge, sqrt, nthroot, sum, infty, pi, pm, approx, cup, lim, |a|), and LaTeX (\\int ENTER, \\degree ENTER), plus keyboard-accessible Point Plotter, Object Mover, and Trace Mode (T). Plus/Integral tiers add Solutions Shown (Yes, On incorrect only, On correct only, No), help videos, accuracy-graded Tests (no lockdown browser), Print to PDF, and Integral Student Work Upload (QR photo/PDF).",
    },
    "webwork-math-solver": {
        slug: "webwork-math-solver",
        name: "WeBWorK",
        officialDocsUrls: [
            "https://wiki.openwebwork.org/wiki/Completing_homework_online",
            "https://wiki.openwebwork.org/wiki/Available_Functions",
            "https://wiki.openwebwork.org/wiki/Interval_Notation",
            "https://wiki.openwebwork.org/wiki/Show_Me_Another",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Clear US search demand (1,600/mo + 720/mo) previously marked noindex; genuinely distinct PGML/MathObjects syntax, Preview/Check/Submit workflow (2.19 per-blank feedback), Show Me Another, and @openwebwork/mathquill 'Tt' Text Mode rules vs DeltaMath.",
        searchDemandNote:
            "US demand: 'webwork solver' (1,600/mo, KD 2), 'webwork answers' (720/mo, KD 0).",
        notes:
            "OpenWeBWorK serves university-level problem sets authored in PGML (BEGIN_PGML/END_PGML) and graded by MathObjects (Real, Formula, Vector, Point, Interval, Union, List, Matrix, Infinity, String) with per-student randomized parameters and tolType relative/absolute tolerances. Required syntax includes pi, e, inf/infinity/-inf, DNE/NONE, intervals like (1,3] and union U (non-overlapping), sqrt(), log() as natural log unless redefined, uppercase E scientific notation (2.1E-2), no commas in large integers (4321), and operator precedence (-5^2 = -25, 1/2x = (1/2)*x). Buttons separate Preview My Answers (non-graded typeset check), Check Answers (post-due/SMA), Submit Answers (WeBWorK 2.19 attaches per-blank feedback directly), and Show Me Another (alternate problem tab after TriesNeeded). @openwebwork/mathquill includes the 'Tt' Text Mode toggle (\") needed for units like 9.18 \"m/s^2 or DNE.",
    },
    "gradescope-exam-solver": {
        slug: "gradescope-exam-solver",
        name: "Gradescope",
        officialDocsUrls: [
            "https://guides.gradescope.com/hc/en-us/articles/21864811508749-Submitting-an-Online-Assignment",
            "https://guides.gradescope.com/hc/en-us/articles/22137710570765-Submitting-an-Exam-Quiz-or-Homework-Problem-Set-assignment",
            "https://guides.gradescope.com/hc/en-us/articles/21865616724749-Submitting-a-Code-assignment",
            "https://guides.gradescope.com/hc/en-us/articles/21591530268429-Can-I-use-LaTeX-on-Gradescope",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Borderline US search demand (70/mo + 10/mo) eligible for indexation under strict R4 framing around untimed Online Assignments, practice problem sets, programming review, and post-submission rubric/regrade checks, passing >=350 words and Jaccard/cosine gates.",
        searchDemandNote:
            "US demand: 'gradescope ai' (70/mo, KD 13), 'gradescope answers' (10/mo). AI-detection queries explicitly excluded under R4.",
        notes:
            "Gradescope handles untimed Online Assignments (per-question Submit Answer timestamps, * unsaved marker, Short Answer/Free Response/MC/Select All/File Upload), offline Problem Set uploads (Variable-length page tagging vs Fixed-length template PDFs; all common formats accepted except .heic), Programming Assignments (up to 256 files/100 MB or GitHub/Bitbucket linking outside LMS iframes, autograder test output, Submission History activation), Bubble Sheets (pencil-only), and post-submission rubric inspection with Request Regrade workflows. KaTeX and mhchem (\\ce{...}) require $$...$$ inline and $$$...$$$ display delimiters while rejecting single $ delimiters. Strictly scoped to untimed Online Assignments, practice sets, and post-submission rubric review; timed assessments and graded exams are out of scope.",
    },
    "tophat-quiz-solver": {
        slug: "tophat-quiz-solver",
        name: "Top Hat",
        officialDocsUrls: [
            "https://support.tophat.com/article/Student-Answering-Questions",
            "https://support.tophat.com/article/Student-Assignments-Homework-Pages",
            "https://support.tophat.com/article/Student-Classroom",
            "https://support.tophat.com/article/Student-Discussions",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Borderline US search demand (20/mo + 20/mo + 10/mo) eligible for indexation due to highly distinct Classroom/Homework/Review workflows, Click on Target, Labeling, Word Answer, Sorting, Scenario, and Math/Chem/Graph apps, passing >=350w and Jaccard/cosine gates with strict Monitored Test exclusion.",
        searchDemandNote:
            "US demand: 'top hat answers' (20/mo, KD 0), 'tophat answers' (20/mo, KD 0), 'top hat quiz answers' (10/mo).",
        notes:
            "Top Hat separates Classroom Live Presentation (Presentation Pane + Engagement Pane, timed Submit, 4-digit classic SMS submission, New Classroom Experience vs Classic presentation compatibility), Homework Pages (Assigned tab green page icon, Submit with no saved drafts, Top Hat Ace AI), Review Mode (ungraded self-study with revealed explanations), and Tests (Non-Monitored vs Monitored). Question formats include Multiple Choice, Word Answer (case-sensitive / live Word Cloud), Numeric Answer (sig figs), Fill in the Blank (manual typing avoids hidden HTML), Click on Target, Matching, Sorting, Long Answer (5,000 chars, no autosave), File Submission, Video, Labeling (dropdowns on numbered image pins), Scenario (multi-turn AI chat), third-party Math/Chemistry/Tables & Graph apps, and Discussions (5,000 chars; points require replying to main prompt). Monitored Tests lock out on screenshots, Ctrl+F, or focus loss and are strictly out of scope.",
    },
    "sakai-lms-quiz-solver": {
        slug: "sakai-lms-quiz-solver",
        name: "Sakai",
        officialDocsUrls: [
            "https://sakai.screenstepslive.com/s/sakai_help/m/127913/l/1917102-what-is-the-tests-quizzes-tool",
            "https://sakai.screenstepslive.com/s/sakai_help/m/127913/l/1917195-how-do-i-create-a-calculated-question",
            "https://sakai.screenstepslive.com/s/sakai_help/m/127913/l/1917202-how-do-i-create-a-hot-spot-question",
            "https://sakai.screenstepslive.com/s/sakai_help/m/127913/l/1917259-how-do-students-submit-an-assessment-i-e-test-or-quiz",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: false,
        indexationReason:
            "Keep noindex (excluded from sitemap.ts) because DataForSEO shows zero measurable US search volume across all Sakai quiz/answers/solver queries; fully authored for direct visitors and LLM reference.",
        searchDemandNote:
            "US demand: unavailable across all tested Sakai quiz, answers, and solver queries.",
        notes:
            "Sakai Samigo Tests & Quizzes launches from the Tool Menu or Lessons (red Due Date/Time indicates open late window), displaying time limits, submission caps, optional Honor Pledge, Hide/Show Time Remaining clock, Save/Next, and Submit for Grading confirmation numbers. Navigation splits into Flexible (Next, Previous, Table of Contents, Question Progress drawer, Mark for Review '?' flags) vs Linear (forward-only Next, no TOC or Mark for Review). Question Pools support random and fixed+random draws. Specialized types include Calculated Question ({x} variables, [[{x}+{y}]] internal formulas, @x1@ globals, {{w}} tolerance inputs), Hot Spot (rectangular click zones on images <=600px wide), Numeric Response ({9}, range {12.2|14.5}, {6.022E23}, explicit complex {1+1i}/{0+9i}), Fill in the Blank ({ } or custom markers, | alternates, * wildcards), Matching dropdowns, Short Answer/Essay, File Upload, and Student Audio Response.",
    },
    "zybooks-homework-solver": {
        slug: "zybooks-homework-solver",
        name: "zyBooks",
        officialDocsUrls: [
            "https://support.zybooks.com/hc/en-us/articles/360008562913-Students-Getting-started",
            "https://support.zybooks.com/hc/en-us/articles/360007333794-About-zyBooks",
            "https://support.zybooks.com/hc/en-us/articles/360051330714-zyLabs-Intro-and-advice",
            "https://support.zybooks.com/hc/en-us/articles/17435129584795-How-to-use-Advanced-zyLabs-in-your-zyBook",
        ],
        lastChecked: "2026-11-27",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Clear US search demand (880/mo + 590/mo, KD 0) previously marked noindex; genuinely distinct completion-based Participation Activities, 3-5 level randomized Progression Challenge Activities, Advanced zyLabs cloud IDE/Test Bench/Coding Trails, and July 2026 Classic deprecation.",
        searchDemandNote:
            "US demand: 'zybooks answers' (880/mo, KD 0), 'zybooks challenge activity answers chapter 2' (590/mo, KD 0), 'zybooks solver' (20/mo, KD 1).",
        notes:
            "zyBooks interactive textbooks sync with Canvas, Blackboard, Moodle, and D2L Brightspace via an Assignments tab (auto-submit after opening LMS links or manual Submit to <LMS> on Activity summary). Participation Activities (PAs) score 100% on completion across Animations (all steps must play), MC/T-F/Short Answer (Show answer explanations), and Drag and Drop; revisiting a section intentionally hides previous PA answers for self-testing. Challenge Activities (CAs) score correctness across 3-5 level randomized Progressions with unlimited retries, hidden solutions, and beta Socratic AI hints after two missed attempts on Codewriting levels. Classic zyLabs (Develop/Run Program vs Submit mode) deprecate July 1, 2026 in favor of Advanced zyLabs cloud IDE (CR2, VS Code, Jupyter, RStudio) featuring Test Bench stdout diffs (whitespace/newline rules, hidden cases) plus Unit tests (Python unittest/JUnit), Coding Trails (- for develop runs, numeric scores for submissions), keystroke History, and SimChecker similarity checks.",
    },
};
