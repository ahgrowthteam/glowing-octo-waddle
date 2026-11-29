import type { PlatformEditorialEntry } from "./platform-editorial-types";

export const PLATFORM_EDITORIAL_BATCH_2: Record<string, PlatformEditorialEntry> = {
    "macmillan-achieve-smartwork-solver": {
        slug: "macmillan-achieve-smartwork-solver",
        metaTitle: "Macmillan Achieve & Norton Smartwork5 Helper",
        h1: "Macmillan Achieve and Norton Smartwork5 Homework Helper",
        metaDescription:
            "Work through Macmillan Achieve, LearningCurve, and W. W. Norton Smartwork5 SEM/CEM/MDM problems using Alt+S snips and Alt+3 walkthroughs. 5 free solves daily.",
        breadcrumbLabel: "Macmillan Achieve & Norton Smartwork5 Helper",
        heroSubtitle:
            "Covers two separate publisher courseware engines—Macmillan Learning Achieve (Assessments, LearningCurve, Math Palette) and W. W. Norton Smartwork5 (Question Player, SEM, CEM, MDM)—with exact screen capture.",
        aeoSummary:
            "ExamGhost supports both Macmillan Learning Achieve and W. W. Norton Smartwork5 inside Chrome, Edge, Brave, and Arc. Double-click resolves LearningCurve and standard multiple-choice prompts, while Alt+S captures Achieve Math Palette tolerances, molecular canvases, Smartwork5 SEM/CEM equations, and Economics Grapher curves. Five free solves daily require no card; unlimited access starts at $19 monthly.",
        workflowHeading: "Separating Macmillan Achieve workflows from W. W. Norton Smartwork5",
        workflowParagraphs: [
            "Although shared under one route, Macmillan Achieve and W. W. Norton Smartwork5 come from different publishers with distinct student interfaces. Inside Macmillan Achieve Assessments, a left Grading Settings drawer lists allowed tries, penalty deductions, and timers, alongside Hint, Try Again, Skip And View Solution (which forfeits item points), and an upper-right attempt history dropdown. Formative LearningCurve assignments remove fixed question counts and award variable Question Value points toward Your Target Score Progress, pairing penalty-free e-book reading links with a Personalized Study Plan.",
            "W. W. Norton Smartwork5 opens an Assignment Preview table naming each item's Question Type across fourteen formats—including Sequential (S-icon) multi-step locked problems requiring START/NEXT/FINISH progression, Adaptive chemistry paths, single-attempt Exam Assignments, and Open Response boxes capped at 1,000 characters. Chemistry and physics modules rely on dedicated Symbolic Equation (SEM), Chemical Equation (CEM), and 2D Molecule Drawing (MDM) canvases with dark-gray borders plus Terminal Carbons and Lone Pairs toggles.",
        ],
        questionFormats: [
            {
                label: "Achieve 5-Tab Math Palette & Tolerance Modes",
                detail:
                    "Basic, Trigonometric, Alphabet, More, and Help tabs supply NO SOL, UNDEF, and DNE symbols. Exact tolerance rejects 10 when 10.0 is required, whereas Numeric +/- 0 accepts equivalent forms.",
            },
            {
                label: "Achieve Molecular Canvas & Chirality Wedges",
                detail:
                    "Draw, Templates, More, Select, and Groups build skeletal rings and curved-arrow mechanisms. Wedge bonds must point their narrow end toward the stereocenter.",
            },
            {
                label: "Smartwork5 SEM, CEM & Multi-Step MDM",
                detail:
                    "Shortcut keys SHIFT+^ and SHIFT+_ format math and isotope charges, while Multi-Step organic synthesis canvases evaluate intermediate electron-pushing steps.",
            },
            {
                label: "Smartwork5 Economics Grapher & Numeric SI Units",
                detail:
                    "Economic curve shifts require 100% browser zoom and resetting prior lines between tries. Numeric Entry checks values within +/-2% alongside separate graded SI unit box.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Click twice on LearningCurve concept checks, Achieve Guided Quiz Review prompts, or Smartwork5 multiple-choice and dropdown items to read solutions right beside the question.",
            snapItNotes:
                "Highlight a region with Alt+S whenever an item renders curved-arrow organic mechanisms, Achieve Math Palette intervals, Smartwork5 CEM chemical arrows, or Economics Grapher shifts.",
            modeRecommendation:
                "Rely on Explain (Alt+3) before clicking Skip And View Solution in Achieve or View Solution in Smartwork5 Open Response; switch to Highlight (Alt+2) for LearningCurve picks and Quick (Alt+1) for fast recall drills.",
        },
        verifiedLimitations: [
            "ExamGhost will not draw bonds, lone pairs, or curved arrows inside Achieve's molecular canvas or Smartwork5's MDM and Economics Grapher; inspect coordinates via Alt+3 and draw manually.",
            "Smartwork5 Sequential questions lock Step 2 until Step 1 passes or shows its solution, so Scan page & answer only sees the currently unlocked step.",
            "Achieve Exact numeric tolerance checks decimal trailing zeros strictly, and Smartwork5 Numeric Entry requires matching the separate SI unit field.",
            "Designed exclusively for unproctored homework, LearningCurve practice, and study review rather than proctored publisher exams.",
        ],
        faqs: [
            {
                q: "Are Macmillan Achieve and W. W. Norton Smartwork5 the same platform?",
                a: "No. Achieve belongs to Macmillan Learning (featuring LearningCurve and Guided Quiz Review), while Smartwork5 is published by W. W. Norton (featuring SEM, CEM, MDM, and Sequential questions). ExamGhost handles browser-rendered prompts on both.",
            },
            {
                q: "How do I avoid losing points on Achieve Exact numeric tolerance?",
                a: "Check your Grading Settings panel and read the full unrounded digits plus trailing zeros in Explain (Alt+3). Under Exact mode, typing 10 instead of 10.0 is graded wrong.",
            },
            {
                q: "Why does Smartwork5's Economics Grapher fail on a second attempt?",
                a: "Norton documentation notes that drawing extra points over an earlier attempt without clicking Reset—or using browser zoom away from 100%—can trigger grading errors. Check curve shifts in Alt+3, reset the graph, and re-plot cleanly.",
            },
            {
                q: "Can ExamGhost solve LearningCurve without hurting my target score?",
                a: "LearningCurve lowers Question Value when you use Get a hint and gives zero points for Show answer. Checking reasoning with Explain (Alt+3) or Read the ebook page helps keep first-try accuracy high.",
            },
            {
                q: "What happens if I open ExamGhost on a Smartwork5 Sequential question?",
                a: "Sequential (S) problems reveal one locked step at a time. Trigger double-click or Alt+S on each active step as you advance from START to FINISH.",
            },
        ],
        relatedSlugs: [
            "mcgraw-hill-connect-aleks-solver",
            "pearson-mylab-mastering-solver",
            "cengage-mindtap-webassign-solver",
            "wileyplus-quiz-solver",
            "knewton-alta-solver",
        ],
    },

    "hawkes-learning-certify-solver": {
        slug: "hawkes-learning-certify-solver",
        metaTitle: "Hawkes Learning Certify & Practice Helper",
        h1: "Hawkes Learning Practice and Certify Study Helper",
        metaDescription:
            "Prepare for Hawkes Learning Practice, Certify Mastery Level strikes, and WebTests with Alt+3 steps, Hawkes Keypad formatting, and Alt+S. 5 free solves daily.",
        breadcrumbLabel: "Hawkes Learning Homework Helper",
        heroSubtitle:
            "Built around Hawkes Learning's three-stage Learn, Practice, and Certify loop—helping you master Tutor steps in Practice before Certify strikes reset your attempt.",
        aeoSummary:
            "ExamGhost helps students navigate Hawkes Learning Practice, Certify prep, and WebTests in Chrome, Edge, Brave, and Arc. Double-clicking solves standard math and multiple-choice items inline, while Alt+S captures Desmos graphing interactives, static Cartesian plots, and Hawkes Keypad syntax. New accounts include 5 free daily solves, with unlimited plans from $19/month.",
        workflowHeading: "Inside Hawkes Learning's Learn, Practice, Certify, and Strike rules",
        workflowParagraphs: [
            "Every Hawkes Learning lesson progresses through three distinct tabs: Learn, Practice, and Certify. Learn delivers multimedia digital textbook pages, worked examples, skill checks, and hawkeslearning.tv clips. Practice serves unlimited penalty-free exercises defaulting to pre-Certify difficulty, equipped with a lower-left Tutor button (Step By Step, Hint, Display Step Answer, Learn, and Solution tabs), Explain Error diagnostics, and a bottom-right AI Tutor referencing the Hawkes library.",
            "Switching to Certify strips away every built-in learning aid and presents randomized, parameterized questions graded strictly on Mastery Level %. For example, an 80% threshold across 20 items permits just 4 Strikes; missing a single step on a multi-part question costs a Strike, and exceeding your Strike allowance ends the session and restarts Certify from zero. Formal exams live separately under WebTests with Start and optional post-test review, while Save & End Certify tracks instructor-capped saves between Save & Exit and Exit Without Saving.",
        ],
        questionFormats: [
            {
                label: "Hawkes Keypad & OS Math Shortcuts",
                detail:
                    "Enter fractions with Ctrl+Shift+F or /, exponents via Shift+6, subscripts via Shift+-, and radicals via Ctrl+Alt+R (Windows) or Ctrl+Option+R (Mac). Extra variables trigger 'character is not required' warnings.",
            },
            {
                label: "Multi-Step Practice & Certify Drills",
                detail:
                    "Certain algebra and statistics prompts grade intermediate steps sequentially. Each incorrect intermediate submission counts as a Certify Strike.",
            },
            {
                label: "Desmos Interactive & Static Cartesian Graphs",
                detail:
                    "Calculus, Precalculus, College Algebra, and Algebra & Trig include WCAG 2.1 AA Desmos graphing interactives now—with graded graphing questions scheduled for Spring 2027—alongside classic zoomable plots.",
            },
            {
                label: "WebTests Quizzes & Review Exports",
                detail:
                    "Separate WebTest assessments support numeric, expression, and multiple-choice blanks, with optional instructor-enabled review screens afterward.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-clicking works across Hawkes multiple-choice and text-based algebra items, while Scan page & answer helps when reviewing exported multi-question WebTest study sheets.",
            snapItNotes:
                "Trigger Alt+S (or click the extension toolbar icon if a Hawkes view binds keyboard shortcuts) to capture Desmos interactive curves, static Cartesian plots, or fraction-heavy Keypad prompts.",
            modeRecommendation:
                "Keep Explain (Alt+3) active during Practice whenever Hawkes warns you are 'not ready for Certify' so you lock down the method before entering zero-aid Certify; use Highlight (Alt+2) or Quick (Alt+1) on conceptual checks.",
        },
        verifiedLimitations: [
            "ExamGhost does not press buttons inside the on-screen Hawkes Keypad or drag Desmos points automatically; copy the simplified form from Alt+3 and enter symbols with Hawkes shortcuts.",
            "Typing a stray variable or radical into a numeric-only blank triggers Hawkes's 'character you entered is not required' error—match the blank's expected input type.",
            "Because Certify removes Tutor and restarts on too many Strikes, verify your understanding in Practice rather than guessing blindly.",
            "Intended solely for unproctored Hawkes homework, Practice, and study review; never use during Respondus LockDown Browser WebTests.",
        ],
        faqs: [
            {
                q: "Why does Hawkes say I am 'not ready for Certify' after Practice?",
                a: "Hawkes displays that warning when your Practice accuracy falls below the lesson's Mastery Level %. Spend a few rounds in Practice with Explain (Alt+3) and Hawkes's Tutor tab before starting Certify.",
            },
            {
                q: "How do Strikes work in Hawkes Certify mode?",
                a: "Your instructor sets a Mastery Level % (such as 80% on 20 questions, allowing 4 Strikes). Every wrong answer or wrong multi-step entry adds a Strike, and running out restarts the entire Certify set.",
            },
            {
                q: "Does Hawkes already use Desmos for every graphing question?",
                a: "Not everywhere yet. Hawkes currently provides Desmos graphing interactives in Calculus, Precalculus, College Algebra, and Algebra & Trigonometry, with full graded graphing questions rolling out in Spring 2027 alongside existing static graphs.",
            },
            {
                q: "What causes 'The character you entered is not required' in Hawkes?",
                a: "That prompt appears when you type a symbol like an extra variable or radical into an expression box expecting only a number or coefficient. Check the exact target format in Alt+3 first.",
            },
            {
                q: "Are Hawkes WebTests and Certify both covered by ExamGhost's free plan?",
                a: "Yes for unproctored Practice, Certify study, and non-locked WebTest review on Chrome, Edge, Brave, and Arc—starting at 5 free solves per day with no credit card.",
            },
        ],
        relatedSlugs: [
            "knewton-alta-solver",
            "deltamath-homework-solver",
            "webwork-math-solver",
            "pearson-mylab-mastering-solver",
            "mcgraw-hill-connect-aleks-solver",
        ],
    },

    "knewton-alta-solver": {
        slug: "knewton-alta-solver",
        metaTitle: "Knewton Alta Homework & Graphing Helper",
        h1: "Knewton Alta Adaptive Assignment and Graphing Helper",
        metaDescription:
            "Work through Knewton Alta's Mastery Bar, 0-retry MCQ limits, 5-box inequality Shading panel, and Review Center with Alt+S and Alt+3. 5 free solves daily.",
        breadcrumbLabel: "Knewton Alta Homework Helper",
        heroSubtitle:
            "Built for Knewton Alta's Mastery Bar engine, strict zero-retry multiple-choice rules, Desmos Audio Trace grids, and 5-box gray-halo inequality shading.",
        aeoSummary:
            "ExamGhost assists students on Knewton Alta adaptive assignments and Review Center prep in Chrome, Edge, Brave, and Arc. Double-clicking resolves text prompts inline, while Alt+S captures equation-toolbar expressions, coordinate graphs, and the 5-box inequality Shading panel before 0-retry misses lower your Mastery Bar. Five daily solves are free.",
        workflowHeading: "How Knewton Alta's Mastery Bar, attempt limits, and remediation work",
        workflowParagraphs: [
            "Knewton Alta measures understanding through a dynamic Mastery Bar in the top-right corner rather than a fixed question counter. Expanding the V chevron breaks down progress per Learning Objective toward 100% completion. Missing a question drops your mastery estimate and can pause the main Mastery Bar while Alta routes you into just-in-time prerequisite remediation—paired with More Instruction text/video links and a View Activity Details filter.",
            "Retry rules in Alta adaptive assignments differ sharply by item type, documented directly in Knewton support articles: Free Response blanks allow one additional attempt after a miss, whereas Multiple Choice and Multi-Select questions allow zero retries. Outside adaptive homework, non-adaptive Quizzes and Tests (spanning up to 60 objectives with an auto-save counter, View Unanswered checks, and zero partial credit) pair with the Review Center, which opens 14 days ahead of scheduled exams.",
        ],
        questionFormats: [
            {
                label: "Adaptive Multiple Choice & Multi-Select (0 Retries)",
                detail:
                    "Wrong selections immediately lower the Mastery Bar without a second try. Highlight (Alt+2) lets you double-check reasoning prior to clicking Submit.",
            },
            {
                label: "Free Response & Case-Sensitive Equation Toolbar",
                detail:
                    "Free Response permits 1 retry, yet Alta grades toolbar symbols and variable casing strictly—typing uppercase X for lowercase x marks a valid answer wrong.",
            },
            {
                label: "5-Box Gray-Halo Inequality Shading Panel",
                detail:
                    "After plotting two points to draw a boundary line, drag the gray-halo dot inside the corner blue (or red and blue) 5-box column away from the solid-no-shading middle box.",
            },
            {
                label: "Desmos Graphing & Audio Trace Controls",
                detail:
                    "Interactive coordinate planes support Move, Undo/Redo/Reset, and Desmos Audio Trace via Alt+T or Option+T plus H for Hear Graph.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click handles Alta Multiple Choice, Multi-Select, and text-only Free Response prompts directly in the adaptive player, as well as single Review Center practice items.",
            snapItNotes:
                "Press Alt+S to frame coordinate planes, 5-box inequality Shading grids, Desmos curve prompts, and multi-line symbolic equations where toolbar notation matters.",
            modeRecommendation:
                "Choose Explain (Alt+3) on every Free Response and graphing item to confirm exact variable case and boundary shading; pick Highlight (Alt+2) on 0-retry Multiple Choice and Multi-Select items before submitting.",
        },
        verifiedLimitations: [
            "ExamGhost will not drag points with Alta's Move tool, click Desmos coordinates, or slide the gray-halo dot inside the 5-box Shading panel—plot lines and shading manually from Alt+3.",
            "Because Alta loads one adaptive question at a time based on live proficiency, Scan page & answer cannot batch upcoming questions.",
            "Clicking More Instruction redirects out of the active question, and overusing it without completing remediation keeps the Mastery Bar paused.",
            "Knewton Quizzes and Tests with Respondus LockDown Browser or Honorlock enabled are unsupported; keep usage to unproctored adaptive homework and Review Center study.",
        ],
        faqs: [
            {
                q: "Why did my Knewton Alta Mastery Bar stop moving or go backward?",
                a: "A missed question lowers your proficiency estimate, and Alta pauses the top-right Mastery Bar whenever it inserts just-in-time prerequisite remediation. Completing those refresher items resumes progress.",
            },
            {
                q: "How many retries do you get on Knewton Alta questions?",
                a: "In adaptive assignments, Free Response questions give 1 additional retry, while Multiple Choice and Multi-Select give 0 retries. Checking choices with Alt+2 Highlight or Alt+3 Explain beforehand prevents unnecessary remediation loops.",
            },
            {
                q: "How does the 5-box Shading panel work on Alta inequality graphs?",
                a: "Once two points define a boundary line, the corner panel shows 5 boxes (middle equals solid line with no shading). Drag the gray-halo dot to the box matching solid vs. dashed and upper vs. lower shading.",
            },
            {
                q: "Why did Alta mark my algebraically correct expression wrong?",
                a: "Knewton Alta enforces exact letter case matching the prompt plus its own equation toolbar symbols. Verify lowercase vs. uppercase variables in Alt+3 before submitting.",
            },
            {
                q: "Does ExamGhost work in Knewton Alta's Review Center?",
                a: "Yes. Review Center assignments open 14 days before tests using the same adaptive interface, so double-click and Alt+S work identically there on Chrome, Edge, Brave, and Arc.",
            },
        ],
        relatedSlugs: [
            "hawkes-learning-certify-solver",
            "mcgraw-hill-connect-aleks-solver",
            "wileyplus-quiz-solver",
            "deltamath-homework-solver",
            "pearson-mylab-mastering-solver",
        ],
    },

    "edgenuity-quiz-solver": {
        slug: "edgenuity-quiz-solver",
        metaTitle: "Imagine Edgenuity & EdgeEX Study Helper",
        h1: "Imagine Edgenuity and EdgeEX Homework Helper",
        metaDescription:
            "Study Imagine Edgenuity Courseware and EdgeEX lessons—Warm-up through Quiz—with Guided Notes, Course Tools, and Alt+3 explanations. 5 free solves daily.",
        breadcrumbLabel: "Imagine Edgenuity Homework Helper",
        heroSubtitle:
            "Supports unproctored Imagine Edgenuity Courseware and EdgeEX lessons, pairing Alt+3 reasoning with built-in eNotes, Guided Notes, CloseReader, and Course Tools.",
        aeoSummary:
            "ExamGhost supports unproctored Imagine Edgenuity Courseware and EdgeEX study modules inside Chrome, Edge, Brave, and Arc. Double-clicking or running Scan page & answer checks multiple-choice, multi-select, and short-answer practice items, while Alt+S captures EdgeEX graphs and interactive frames. Free accounts include 5 daily solves with no card.",
        workflowHeading: "Navigating Edgenuity Courseware vs. EdgeEX lessons and lock rules",
        workflowParagraphs: [
            "Imagine Learning runs two closely linked high-school and middle-school interfaces: classic 3000-series Courseware and modern EdgeEX. Standard lessons progress along a fixed sequence—Warm-up, Instruction, Summary, Assignment, and Quiz—tracked in the Course Map, alongside Pretests (which count toward fail attempts), Unit Tests, Cumulative Exams, and EdgeEX Practice Tests that assemble custom study plans. Every Courseware prompt and embedded multi-task frame grades at 1 point all-or-nothing with zero partial credit.",
            "To help students prepare, the platform embeds eNotes in the left navigation, downloadable or fillable Guided Notes PDFs, EdgeEX CloseReader side-by-side annotation in ELA 9–12, and Course Tools housing Standard, EdgeEX Scientific, Graphing, Matrix, Normal Distribution, Regression, and Statistics calculators plus Formula Sheets and a Periodic Table. Pay close attention to assessment settings: combining Save and Exit with Hide Viewed Questions permanently locks any previously opened question upon return, even if left blank.",
        ],
        questionFormats: [
            {
                label: "Warm-up, Assignment & Quiz Selection Items",
                detail:
                    "Standard single-select and multi-select prompts inside Courseware and EdgeEX respond to double-click or batch page scans during unproctored practice.",
            },
            {
                label: "1-Point All-or-Nothing Embedded Frame Tasks",
                detail:
                    "Multi-step interactive widgets grant credit only when every sub-blank passes together. Alt+S captures the full task frame cleanly.",
            },
            {
                label: "EdgeEX CloseReader & Guided Notes Prep",
                detail:
                    "Side-by-side ELA reading excerpts and math Guided Notes pair smoothly with Alt+3 summaries while you write original notes in eNotes.",
            },
            {
                label: "Graphing, Geometry & Statistics Tool Prompts",
                detail:
                    "Math 9–12 problems using regression calculators, geometry guides, or plotted curves convert cleanly from an Alt+S screen snip.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click answers multiple-choice and text-based Warm-up, Summary, and practice Assignment prompts inline; Scan page & answer works on multi-question practice screens.",
            snapItNotes:
                "Drag an Alt+S box across multi-part 1-point embedded tasks, EdgeEX CloseReader split panes, Geometry Interactive Tools diagrams, or calculator-driven math graphs.",
            modeRecommendation:
                "Select Explain (Alt+3) for multi-step math, Spiral Review refreshers, and 1-point all-or-nothing frames so every sub-part checks out before advancing past a Hide Viewed Questions boundary.",
        },
        verifiedLimitations: [
            "Strictly for unproctored study, Guided Notes review, and practice assignments; never use ExamGhost on campus-restricted Secure Access, SecureLock Browser, or Proctorio assessments.",
            "EdgeEX ELA 9–12 written prompts undergo automated plagiarism and writing checks—never paste generated essays; write all open-ended responses in your own words.",
            "If an assessment enables Hide Viewed Questions with Save and Exit, reopening locks previously viewed items; finish checking your understanding before navigating away.",
            "ExamGhost cannot manipulate interactive Course Tools sliders, World Language special-character pickers, or physical wet-lab experiments.",
        ],
        faqs: [
            {
                q: "What happens if I click Save and Exit on an Edgenuity quiz?",
                a: "When Hide Viewed Questions is turned on, Edgenuity locks every question you already opened—even unanswered ones—once you return. Review practice concepts in Assignment and Guided Notes beforehand.",
            },
            {
                q: "How are multi-part Edgenuity Assignment tasks graded?",
                a: "Courseware embedded tasks and assessment items score 1 point all-or-nothing with no partial credit. Use Alt+S in Explain mode (Alt+3) to verify every blank inside a frame before checking.",
            },
            {
                q: "Does ExamGhost replace EdgeEX Guided Notes or eNotes?",
                a: "No. Guided Notes PDFs and eNotes remain accessible inside lessons (and teacher-permitted reviews) for organizing your own study outline alongside ExamGhost explanations.",
            },
            {
                q: "Can I use ExamGhost on EdgeEX ELA written essays or SecureLock tests?",
                a: "No. Secure Access, SecureLock Browser, and Proctorio assessments are unsupported, and EdgeEX ELA essays require original student writing reviewed by automated district checks.",
            },
            {
                q: "Does the free plan work on Imagine Edgenuity and EdgeEX?",
                a: "Yes. Free accounts get 5 solves daily across Chrome, Edge, Brave, and Arc with zero credit card needed; paid tiers ($19/mo, $99/yr, $199 lifetime) lift daily caps.",
            },
        ],
        relatedSlugs: [
            "schoology-quiz-solver",
            "canvas-lms-quiz-solver",
            "deltamath-homework-solver",
            "knewton-alta-solver",
            "google-forms-quiz-solver",
        ],
    },

    "deltamath-homework-solver": {
        slug: "deltamath-homework-solver",
        metaTitle: "DeltaMath Solver & Step-by-Step Helper (Free)",
        h1: "DeltaMath Homework Solver for Skills, Proofs, and Graphs",
        metaDescription:
            "Solve DeltaMath skills across Back to Zero streaks, MathQuill inputs, Point Plotter graphs, and Geometric Proofs with Alt+S and Alt+3. 5 free solves daily.",
        breadcrumbLabel: "DeltaMath Homework Helper",
        heroSubtitle:
            "Tailored to DeltaMath's 2,500+ mastery skills, Required/Penalty streak scoring, WYSIWYG MathQuill shortcuts, and interactive Point Plotter canvases.",
        aeoSummary:
            "ExamGhost helps students learn through DeltaMath homework across Chrome, Edge, Brave, and Arc. Double-clicking reads Standard and Guided skill prompts, while Alt+S captures Point Plotter graphs, Discovery sliders, Geometric Proofs, and straightedge-compass constructions. Alt+3 Explain protects High Score streaks under Back to Zero and 1 off penalties. Five daily solves are free.",
        workflowHeading: "How DeltaMath mastery streaks, MathQuill, and Plus/Integral work",
        workflowParagraphs: [
            "DeltaMath structures homework around 2,500+ randomized skills instead of fixed static worksheets. Teachers configure a Required target (typically 5 correct) paired with a Penalty rule: No Penalty, 0.5 off (costing one extra problem per two misses), 1 off by default, or Back to Zero—a consecutive streak rule that wipes current progress to zero on any slip while preserving your highest score reached. Timed skills lock out other assignments when Restrict Other Assignments is active, and DeltaMath Plus/Integral add accuracy-graded Tests, help videos, and Solutions Shown toggles (Yes, On incorrect only, On correct only, No).",
            "Notice how sharply DeltaMath differs from university WeBWorK sets: rather than plain-text PG ASCII formulas and fixed static set numbers, DeltaMath uses eight visual skill types—Standard, Guided (with intermediate 'notice' hints), Graphing, Timed, Discovery transformation sliders, dropdown Geometric Proofs, and straightedge-compass Geometric Constructions—entered through WYSIWYG MathQuill boxes supporting typed shortcuts (nthroot, cup, \\int ENTER, \\degree ENTER) and keyboard Point Plotters.",
        ],
        questionFormats: [
            {
                label: "Standard & Guided ('Notice') MathQuill Skills",
                detail:
                    "WYSIWYG MathQuill boxes accept ARIA keyboard taps or shortcuts like le, ge, sqrt, nthroot, infty, pm, and \\int ENTER. Guided items check intermediate 'notice' steps.",
            },
            {
                label: "Point Plotter, Object Mover & Inequality Shading",
                detail:
                    "Interactive coordinate planes support Tab/Arrow Point Plotter placement, Trace Mode (T), and curve transformations captured cleanly via Alt+S.",
            },
            {
                label: "Geometric Proofs & Straightedge-Compass Constructions",
                detail:
                    "Proof tables pair text blanks with dropdown reason menus, while Constructions require dragging virtual compass arcs and straightedges manually.",
            },
            {
                label: "Discovery Sliders & Integral Student Work Upload",
                detail:
                    "Discovery items reveal visual patterns via sliders; DeltaMath Integral assignments can also require QR phone uploads of handwritten PDFs or photos.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click reads Standard text prompts, numeric blanks, and multiple-choice DeltaMath items directly inside the skill card; Scan page & answer works on visible multi-item DeltaMath Tests.",
            snapItNotes:
                "Use Alt+S on Graphing coordinate grids, Discovery slider figures, Geometric Proof diagrams, straightedge-compass targets, and complex MathQuill radical or integral notation.",
            modeRecommendation:
                "Turn on Explain (Alt+3) whenever a skill uses 1 off or Back to Zero penalties so a single typo never wipes your streak; enter the verified expression via DeltaMath's MathQuill keyboard.",
        },
        verifiedLimitations: [
            "ExamGhost cannot drag DeltaMath straightedge/compass arcs, slide Discovery transformation bars, click Point Plotter coordinates, or select Proof dropdown reasons automatically.",
            "DeltaMath Integral's Student Work Upload requires scanning handwritten pages via QR code, which sits outside browser DOM text.",
            "When Restrict Other Assignments is active on a timed skill or Plus Test, you must finish before viewing other DeltaMath videos or skills.",
            "Keep usage aligned with your teacher's policy on unproctored DeltaMath skill practice and homework.",
        ],
        faqs: [
            {
                q: "How does Back to Zero penalty work in DeltaMath?",
                a: "Under Back to Zero, any wrong answer resets your current skill counter to 0, though your grade keeps your highest High Score reached. Using Explain (Alt+3) before submitting helps protect long streaks.",
            },
            {
                q: "How is DeltaMath different from WeBWorK?",
                a: "DeltaMath grades K-12 and AP courses via dynamic Required/Penalty skill streaks, WYSIWYG MathQuill boxes, and interactive straightedge/compass or slider canvases. WeBWorK grades college sets using static numbered problems, plain-text PGML/MathObjects ASCII, and Show Me Another tabs.",
            },
            {
                q: "Can ExamGhost plot points or drag DeltaMath Geometric Constructions?",
                a: "No. Snip the graph or construction prompt with Alt+S to read the exact coordinates, intercepts, or arc sequence in Alt+3, then plot or construct them yourself.",
            },
            {
                q: "What shortcuts work inside DeltaMath's MathQuill answer box?",
                a: "DeltaMath supports typed shortcuts including ^, _, le, ge, sqrt, nthroot, sum, infty, pi, pm, cup, plus LaTeX commands like \\int ENTER and \\degree ENTER alongside its ARIA on-screen keyboard.",
            },
            {
                q: "Are Solutions Shown and Student Work Upload affected by ExamGhost?",
                a: "Teachers control Solutions Shown (Yes, On incorrect only, On correct only, No) in Plus/Integral, and Student Work Upload requires your own handwritten photo or PDF via QR upload.",
            },
        ],
        relatedSlugs: [
            "webwork-math-solver",
            "hawkes-learning-certify-solver",
            "knewton-alta-solver",
            "edgenuity-quiz-solver",
            "pearson-mylab-mastering-solver",
        ],
    },

    "webwork-math-solver": {
        slug: "webwork-math-solver",
        metaTitle: "WeBWorK Math Solver & Syntax Helper (Free Plan)",
        h1: "WeBWorK Problem Set Solver and PGML Syntax Helper",
        metaDescription:
            "Solve OpenWeBWorK sets with valid MathObjects syntax—inf, pi, (1,3], U, sqrt(), uppercase E, and MathQuill Tt units—before Preview My Answers. 5 free solves.",
        breadcrumbLabel: "WeBWorK Homework Helper",
        heroSubtitle:
            "Engineered for OpenWeBWorK's PGML/MathObjects parser, WeBWorK 2.19 per-blank feedback, Show Me Another practice tabs, and @openwebwork/mathquill 'Tt' Text Mode.",
        aeoSummary:
            "ExamGhost supports OpenWeBWorK problem sets inside Chrome, Edge, Brave, and Arc. Double-click or Scan page & answer solves PGML math prompts inline, while Alt+3 formats outputs into valid MathObjects syntax—including inf, DNE, (1,3], U, sqrt(), uppercase E, and MathQuill 'Tt' unit quotes—before you click Preview My Answers. Five daily solves cost nothing.",
        workflowHeading: "WeBWorK PGML syntax, Preview My Answers, and Show Me Another",
        workflowParagraphs: [
            "OpenWeBWorK runs college calculus, linear algebra, and differential equations homework on fixed numbered problem sets authored in PGML (BEGIN_PGML / END_PGML), moving through Open, Not Open Yet, Recently Closed, and Closed states. Unlike DeltaMath's mastery-streak skill queues and straightedge/compass sliders, WeBWorK assigns each student individualized static parameters inside a set and checks entries against MathObjects classes—Real, Formula, Vector, Point, Interval, Union, List, Matrix, Infinity, and String—using tolType relative or absolute margins.",
            "Every problem screen separates syntax checking from grading: Preview My Answers typesets your entry into MathJax without spending a submission, Check Answers unlocks post-due or inside alternate sets, and Submit Answers logs a graded attempt (with WeBWorK 2.19 attaching feedback directly beside each blank). When instructors enable Show Me Another, passing TriesNeeded opens a parallel randomized problem in a separate WW_Show_Me_Another tab up to MaxReps uses.",
        ],
        questionFormats: [
            {
                label: "MathObjects Constants, Intervals & Set Unions",
                detail:
                    "Keywords require pi, e, inf/infinity/-inf, and DNE or NONE. Intervals use (1,3] and [6,Inf), unions require uppercase U without overlapping ranges, and R-{3} excludes points.",
            },
            {
                label: "Functions, Precedence & Uppercase E Notation",
                detail:
                    "Write sqrt(x), abs(x), and radians trig; note log(x) defaults to natural log, -5^2 equals -25, 1/2x parses as (1/2)*x, scientific notation needs uppercase E (2.1E-2), and integers omit commas.",
            },
            {
                label: "@openwebwork/mathquill 'Tt' Text Mode & Units",
                detail:
                    "WeBWorK's 10-button MathQuill toolbar includes Tt (or typing \") to enter plain text—required for units like 9.18 \"m/s^2 or DNE so letters do not multiply as variables.",
            },
            {
                label: "Vector, Matrix, GraphTool & Essay Fields",
                detail:
                    "Vector/Matrix blanks appear as multi-cell grids, JSXGraph GraphTool canvases plot curves, and Essay boxes toggle LaTeX equation entry.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click reads PGML/MathJax statements on any Open WeBWorK problem, while Scan page & answer processes multi-blank sets on a single page cleanly.",
            snapItNotes:
                "Highlight with Alt+S when problems display JSXGraph GraphTool plots, TikZ/SVG figures, or dense multi-column Matrix and Vector grids.",
            modeRecommendation:
                "Always pair Explain (Alt+3) with Preview My Answers so you verify tolType five-decimal precision, uppercase E, union brackets, and 'Tt' unit quotes before spending a Submit Answers try.",
        },
        verifiedLimitations: [
            "ExamGhost cannot toggle @openwebwork/mathquill's 'Tt' button, plot on JSXGraph GraphTool canvases, or drag draggableProof.pl blocks—type verified syntax or click GraphTool manually.",
            "Entering commas in large numbers (4,321) parses as a two-number List, and overlapping interval unions like [2,4]U[3,5] fail validation even when mathematically equivalent.",
            "Decimal approximations typically need five or more digits unless exact radicals or pi/e expressions are given.",
            "Intended exclusively for unproctored WeBWorK homework and Show Me Another practice; timed Gateway Quizzes/exams (Grade Test) are out of scope.",
        ],
        faqs: [
            {
                q: "Why does WeBWorK reject my units inside the MathQuill equation editor?",
                a: "Without Text Mode, MathQuill treats letters like m/s as multiplied variables. Click the 'Tt' toolbar button or type a double quote (\") before typing units—such as 9.18 \"m/s^2—or keywords like DNE.",
            },
            {
                q: "What is the difference between Preview My Answers and Submit Answers?",
                a: "Preview My Answers renders your typed syntax in the Answer Preview panel without consuming a graded try. Submit Answers records the attempt and—since WeBWorK 2.19—shows per-blank feedback.",
            },
            {
                q: "How does WeBWorK differ from DeltaMath?",
                a: "WeBWorK uses fixed university problem sets, plain-text MathObjects rules (inf, U, uppercase E, log() as natural log), and Show Me Another tabs. DeltaMath uses K-12/AP mastery streaks with Required/Penalty rules, MathQuill shortcuts, and interactive geometry canvases.",
            },
            {
                q: "Why did WeBWorK evaluate -5^2 as -25 or reject 4,321?",
                a: "MathObjects binds ^ tighter than unary minus and treats commas as List separators. Write (-5)^2 for +25 and omit commas in large integers (4321).",
            },
            {
                q: "Can I use ExamGhost inside Show Me Another windows?",
                a: "Yes. Show Me Another opens a fresh browser window (WW_Show_Me_Another) with an alternate randomized instance where double-click and Alt+S work just like the main set.",
            },
        ],
        relatedSlugs: [
            "deltamath-homework-solver",
            "hawkes-learning-certify-solver",
            "cengage-mindtap-webassign-solver",
            "pearson-mylab-mastering-solver",
            "zybooks-homework-solver",
        ],
    },

    "gradescope-exam-solver": {
        slug: "gradescope-exam-solver",
        metaTitle: "Gradescope Online Assignment & Practice Helper",
        h1: "Gradescope Online Assignment and Problem Set Study Helper",
        metaDescription:
            "Review untimed Gradescope Online Assignments, problem sets, KaTeX $$/$$$ math formatting, and graded rubric feedback with Alt+S and Alt+3. 5 free solves daily.",
        breadcrumbLabel: "Gradescope Homework & Online Assignment Helper",
        heroSubtitle:
            "Designed strictly for untimed Gradescope Online Assignments, offline practice problem sets, programming review, and post-submission rubric or regrade understanding.",
        aeoSummary:
            "ExamGhost supports untimed Gradescope Online Assignments, practice problem sets, and post-submission rubric review in Chrome, Edge, Brave, and Arc. Double-clicking reads browser Short Answer and Multiple Choice prompts, while Alt+S captures problem-set PDFs, KaTeX equations, and graded rubric comments so you check steps or draft accurate regrade notes. Five daily solves are free.",
        workflowHeading: "Gradescope assignment formats, $$/$$$ LaTeX, and rubric regrades",
        workflowParagraphs: [
            "Gradescope separates coursework across four main submission types. Browser-based untimed Online Assignments display Short Answer, Free Response, Multiple Choice, Select All, and File Upload fields with a top completion bar, per-question Submit Answer timestamps (marking unsaved edits with *), and unlimited resubmissions before the due date. Offline Homework and Problem Set submissions use either Variable-length PDFs/images—where you tag which pages hold each problem—or Fixed-length instructor worksheets, accepting all image formats except iPhone .heic files.",
            "Computer science courses use Programming Assignments accepting up to 256 files (100 MB) or linked GitHub and Bitbucket repositories (connected directly on gradescope.com outside LMS iframes) paired with autograder test output and Submission History activation, while multiple-choice Scantron worksheets run through pencil-only Bubble Sheets. Across Online Assignments and Request Regrade explanations, Gradescope renders KaTeX and mhchem (\\ce{...}) exclusively inside $$...$$ inline and $$$...$$$ display delimiters—rejecting single $ signs.",
        ],
        questionFormats: [
            {
                label: "Untimed Online Assignment Fields",
                detail:
                    "Browser forms mix auto-gradable Short Answer, manual Free Response, Multiple Choice, Select All, and File Upload boxes with per-question Submit Answer tracking.",
            },
            {
                label: "KaTeX & mhchem ($$ Inline / $$$ Display)",
                detail:
                    "Math and chemistry notation requires double $$ or triple $$$ delimiters; single $ delimiters render as literal text due to currency conflicts.",
            },
            {
                label: "Variable-Length vs. Fixed-Length Problem Sets",
                detail:
                    "Offline PDF sets opened in a browser tab pair cleanly with Alt+S when checking algebra, proofs, or diagrams prior to final write-ups.",
            },
            {
                label: "Programming Autograders & Graded Rubric Review",
                detail:
                    "Inspecting failed test-case logs or post-submission rubric deductions helps pinpoint exact errors before resubmitting or clicking Request Regrade.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves Multiple Choice, Select All, and Short Answer items inside untimed Online Assignments, and works on graded rubric comment panels after scores post.",
            snapItNotes:
                "Press Alt+S to snip browser-opened Problem Set PDFs, KaTeX physics derivations, Programming autograder failures, or graded rubric pages during post-submission study.",
            modeRecommendation:
                "Use Explain (Alt+3) when reviewing graded rubric deductions before writing a Request Regrade note, or when checking practice problem-set math and $$...$$ LaTeX syntax.",
        },
        verifiedLimitations: [
            "ExamGhost is strictly for untimed Online Assignments, practice problem sets, and post-submission rubric review—timed assessments and graded exams are out of scope.",
            "ExamGhost cannot upload PDFs, convert .heic iPhone photos, tag Variable-length pages, fill Bubble Sheets, or push GitHub/Bitbucket code commits.",
            "Remember that Gradescope rejects single-dollar $...$ math delimiters; format Online Assignment and regrade LaTeX using $$...$$ or $$$...$$$.",
            "GitHub and Bitbucket account linking must occur directly on Gradescope rather than inside an embedded Canvas or Blackboard iframe.",
        ],
        faqs: [
            {
                q: "Why does single-dollar $x^2$ fail to render on Gradescope?",
                a: "Gradescope's KaTeX and mhchem renderer disables single $ delimiters so dollar amounts stay plain text. Wrap inline math in $$x^2$$ and display blocks in $$$...$$$ instead.",
            },
            {
                q: "How can ExamGhost help with Gradescope Request Regrade reviews?",
                a: "Open your graded submission, press Alt+S over the question and highlighted rubric deduction in Alt+3 Explain mode to verify where grading diverged, then write a concise, evidence-based Request Regrade note.",
            },
            {
                q: "What is the difference between Variable-length and Fixed-length PDF uploads?",
                a: "Fixed-length assignments align automatically to an instructor template worksheet, whereas Variable-length uploads require manually assigning page numbers to each question and reject .heic photos.",
            },
            {
                q: "Does ExamGhost handle Gradescope timed assessments or proctored exams?",
                a: "No. ExamGhost is built strictly for untimed Online Assignments, practice problem sets, programming review, and post-submission rubric study.",
            },
            {
                q: "Can I use ExamGhost on Gradescope Programming Assignment test output?",
                a: "Yes for study review—snip the prompt specification and public autograder output with Alt+S in Explain (Alt+3) mode to debug logic before pushing your own code update.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "zybooks-homework-solver",
            "webwork-math-solver",
            "d2l-brightspace-quiz-solver",
            "moodle-quiz-solver",
        ],
    },

    "tophat-quiz-solver": {
        slug: "tophat-quiz-solver",
        metaTitle: "Top Hat Homework & Review Mode Helper",
        h1: "Top Hat Homework Pages and Review Mode Study Helper",
        metaDescription:
            "Study Top Hat Homework Pages, Review Mode, Click on Target, Labeling, and Math/Chem apps with double-click and Alt+S. 5 free daily solves.",
        breadcrumbLabel: "Top Hat Homework & Review Helper",
        heroSubtitle:
            "Covers Top Hat Assigned Homework Pages, ungraded Review Mode, and interactive question apps—strictly excluding Monitored Tests.",
        aeoSummary:
            "ExamGhost assists students on Top Hat Homework Pages, Review Mode, and unmonitored study prompts inside Chrome, Edge, Brave, and Arc. Double-clicking solves Multiple Choice, Word Answer, Numeric, and Fill in the Blank items, while Alt+S handles Click on Target, Labeling, and Math, Chemistry, or Graph apps. Free accounts start with 5 daily solves.",
        workflowHeading: "Top Hat's four modes: Live Classroom, Homework, Review, and Tests",
        workflowParagraphs: [
            "Top Hat organizes student work across four separate environments. Live Classroom splits desktop screens into a Presentation Pane and Engagement Pane with timed Submit buttons and 4-digit classic SMS replies (though the New Classroom Experience skips unsupported classic Word Answer, Click on Target, Matching, and Sorting items unless presented in Classic mode). Outside lecture, the Assigned tab hosts Homework Pages (green page icon combining readings, videos, discussions, and Top Hat Ace AI) plus Review Mode, an ungraded study state revealing explanations.",
            "Standalone Tests under the Assigned tab show an Interactive Index (blue circles for saved items, grey for unattempted) and split sharply between Non-Monitored and Monitored sessions. Top Hat Monitored Tests mandate Chrome or Firefox full-screen mode with a 4-digit join code and immediately lock accounts ('Irregular Behaviour Detected' or 'Oh No! You've been locked out') on screenshots, Ctrl+F, refreshes, or focus shifts—putting Monitored Tests completely outside ExamGhost's scope.",
        ],
        questionFormats: [
            {
                label: "Click on Target & Labeling Image Markers",
                detail:
                    "Click on Target grades image coordinates with Undo/Delete controls, while Labeling pairs numbered zoomable diagram pins with dropdown menus. Alt+S clarifies targets before clicking.",
            },
            {
                label: "Word Answer (Word Cloud), Numeric & Fill in Blank",
                detail:
                    "Word Answer may enforce case sensitivity, Numeric checks significant figures without units, and Fill in the Blank warns against pasting hidden HTML markup.",
            },
            {
                label: "Sorting, Matching & Multi-Turn Scenario Chats",
                detail:
                    "Matching and Sorting use drag-and-drop tiles, while Scenario opens a multi-turn AI character dialogue that loses progress if closed early.",
            },
            {
                label: "Math, Chemistry & Tables/Graph Response Apps",
                detail:
                    "Third-party response apps supply symbol dropdowns for formulas like Ca2+ and H2O alongside Cartesian grids; Discussions award credit only for replying to the main prompt.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves Multiple Choice, Word Answer, Numeric, Fill in the Blank, and Long Answer prompts inside Top Hat Homework Pages and Review Mode.",
            snapItNotes:
                "Use Alt+S on Click on Target visuals, Labeling diagrams, Tables and Graph Response grids, and Chemistry/Math Response symbol expressions on Homework or Review pages.",
            modeRecommendation:
                "Pair Explain (Alt+3) with Review Mode and Homework Pages so you verify significant figures, exact case for Word Answer, and diagram coordinates without rushing Submit; use Highlight (Alt+2) for MCQ checks.",
        },
        verifiedLimitations: [
            "Top Hat Monitored Tests trigger immediate lockouts on screenshots, Ctrl+F, or full-screen focus loss—ExamGhost is strictly for Homework Pages, Review Mode, and unmonitored study.",
            "ExamGhost does not click Click on Target pixels, drag Matching/Sorting tiles, record Video clips, upload File Submissions, or conduct multi-turn Scenario chats.",
            "Long Answer (up to 5,000 chars) and Homework Pages do not autosave drafts before clicking Submit; confirm your work carefully before leaving the tab.",
            "Commenting on a classmate's Discussion reply earns zero participation points—always reply directly to the main Discussion prompt.",
        ],
        faqs: [
            {
                q: "Can ExamGhost be used during Top Hat Monitored Tests?",
                a: "No. Top Hat Monitored Tests enforce full-screen lockdown and immediately lock out sessions on screenshots, Ctrl+F, or focus loss. Restrict ExamGhost to Assigned Homework Pages, Review Mode, and unmonitored study.",
            },
            {
                q: "How do Click on Target and Labeling questions work with ExamGhost?",
                a: "Capture the figure and prompt with Alt+S in Explain (Alt+3) mode on a Homework or Review page. ExamGhost identifies the anatomical region or numbered label so you click or select the dropdown yourself.",
            },
            {
                q: "Why did Top Hat mark my Fill in the Blank or Word Answer wrong?",
                a: "Word Answer prompts can be case-sensitive, and Top Hat cautions that pasting into Fill in the Blank can inject hidden HTML formatting. Type your verified plain-text answer directly.",
            },
            {
                q: "How do Top Hat Discussions award participation credit?",
                a: "Top Hat awards Discussion credit only when you post directly to the main prompt (up to 5,000 characters), not when commenting on peers' responses.",
            },
            {
                q: "Does ExamGhost save me from losing Homework Page progress?",
                a: "Top Hat Homework Pages do not save drafts until you press Submit, and Scenario chats reset on exit. Review explanations in Alt+3 and submit each finished section before closing.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
            "schoology-quiz-solver",
            "google-forms-quiz-solver",
            "moodle-quiz-solver",
        ],
    },

    "sakai-lms-quiz-solver": {
        slug: "sakai-lms-quiz-solver",
        metaTitle: "Sakai Tests & Quizzes (Samigo) Study Helper",
        h1: "Sakai Tests and Quizzes (Samigo) Study Helper",
        metaDescription:
            "Solve Sakai Samigo Calculated ({x}), Numeric Response ({a|b}), Hot Spot, and Fill in the Blank practice items with Alt+S and Alt+3. 5 free solves daily.",
        breadcrumbLabel: "Sakai Tests & Quizzes Helper",
        heroSubtitle:
            "Built for Sakai's Samigo Tests & Quizzes engine, supporting Calculated formula variables, Numeric Response ranges, Question Pool draws, and Flexible navigation.",
        aeoSummary:
            "ExamGhost supports Sakai Samigo Tests & Quizzes practice assessments inside Chrome, Edge, Brave, and Arc. Double-clicking or running Scan page & answer solves Multiple Choice, True/False, Matching, and Fill in the Blank items, while Alt+S handles Hot Spot diagrams and Calculated Question variables. Five solves per day are free.",
        workflowHeading: "Inside Sakai Samigo navigation modes, Question Pools, and timers",
        workflowParagraphs: [
            "Sakai delivers quizzes through its Samigo Tests & Quizzes tool (or linked Lessons modules, flagging late-open windows in red). An introductory screen lists due dates, time limits, submission counts, and an optional Honor Pledge before Begin Assessment starts the session. Timed quizzes show a toggleable Hide/Show Time Remaining countdown that auto-submits when time runs out, and final delivery requires both Submit for Grading and a confirmation step issuing a receipt number.",
            "Assessment layout follows either Flexible (Random Access) or Linear navigation. Flexible mode supplies Next, Previous, a Table of Contents button, a collapsible Question Progress sidebar, and optional Mark for Review checkboxes marked with '?' in the TOC. Linear mode locks students to forward-only Next clicks without Table of Contents access or backtracking. Behind the scenes, instructor Question Pools power random and fixed-plus-random draws per student or per submission.",
        ],
        questionFormats: [
            {
                label: "Calculated Question ({x} & [[...]] Variables)",
                detail:
                    "Substitutes individualized numbers {x} into internal [[{x}+{y}]] expressions or @x1@ globals, grading student {{w}} answers within configured numeric tolerances.",
            },
            {
                label: "Numeric Response (Ranges, E & Explicit Complex)",
                detail:
                    "Accepts exact {9}, intervals {12.2|14.5}, period-decimal scientific {6.022E23}, and complex numbers requiring explicit coefficients like {1+1i} or {0+9i}.",
            },
            {
                label: "Fill in the Blank & Matching Dropdowns",
                detail:
                    "Blanks inside text use { } or custom delimiters with | alternates and * wildcards alongside Case Sensitive or Ignore Spaces rules; Matching uses numbered dropdowns.",
            },
            {
                label: "Hot Spot Image Zones & Media Items",
                detail:
                    "Hot Spot places rectangular click regions on uploaded images up to 600px wide; File Upload and Student Audio Response handle multimedia submissions.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves Multiple Choice, True/False, Matching dropdowns, Fill in the Blank, Numeric Response, and rendered Calculated Question prompts; Scan page & answer batches multi-item Flexible pages.",
            snapItNotes:
                "Capture with Alt+S whenever a Sakai quiz presents Hot Spot diagrams, uploaded figures, or multi-line Calculated math formulas.",
            modeRecommendation:
                "Use Explain (Alt+3) on Linear Navigation quizzes where Previous is disabled, and check explicit complex formatting ({0+9i}) or Numeric Response tolerance ranges before clicking Next.",
        },
        verifiedLimitations: [
            "ExamGhost cannot click Hot Spot image zones, upload files, or record Student Audio Response clips—review Hot Spot targets in Alt+3 and click manually.",
            "Linear Navigation disables Previous, Table of Contents, and Mark for Review, so confirm each answer before advancing with Next.",
            "Numeric Response complex fields reject shorthand like 9i or 1+i unless written explicitly as 0+9i or 1+1i.",
            "Never use ExamGhost on Honor-Pledge or timed proctored Sakai exams; restrict usage to unproctored practice sets and study review.",
        ],
        faqs: [
            {
                q: "What is the difference between Sakai Flexible and Linear navigation?",
                a: "Flexible navigation lets you jump between questions via Table of Contents, Question Progress, and Mark for Review. Linear navigation allows only Next clicks with zero backtracking.",
            },
            {
                q: "Why did Sakai reject my complex number in Numeric Response?",
                a: "Sakai Numeric Response requires explicit 1 and 0 coefficients—for example {1+1i} instead of 1+i, and {0+9i} instead of 9i. Verify exact notation in Alt+3 before saving.",
            },
            {
                q: "How does ExamGhost handle Sakai Calculated Questions?",
                a: "Because Sakai renders each student's concrete {x} numbers directly on the page, double-click or Alt+S computes the exact value for your instance within tolerance.",
            },
            {
                q: "Can ExamGhost solve Sakai Hot Spot questions?",
                a: "Yes via Alt+S screenshot capture. Drag across the image and prompt in Explain (Alt+3) to see which rectangular zone matches, then click that spot yourself.",
            },
            {
                q: "Does Sakai auto-save answers if I click Next?",
                a: "Clicking Save or Next stores your progress, while Submit for Grading plus the confirmation step finalizes your attempt and issues a confirmation number.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
            "moodle-quiz-solver",
            "d2l-brightspace-quiz-solver",
            "schoology-quiz-solver",
        ],
    },

    "zybooks-homework-solver": {
        slug: "zybooks-homework-solver",
        metaTitle: "zyBooks Participation, Challenge & zyLabs Helper",
        h1: "zyBooks Challenge Activity and zyLabs Study Helper",
        metaDescription:
            "Debug zyBooks Participation Activities, randomized Progression Challenge Activities, and Advanced zyLabs Test Bench diffs with Alt+S and Alt+3. 5 free solves.",
        breadcrumbLabel: "zyBooks Homework & zyLabs Helper",
        heroSubtitle:
            "Supports completion-scored Participation Activities, randomized Progression Challenge Activities, and Advanced zyLabs Test Bench debugging across Python, C++, Java, and SQL.",
        aeoSummary:
            "ExamGhost helps computer science and engineering students study zyBooks chapters in Chrome, Edge, Brave, and Arc. Double-clicking solves Participation and conceptual Challenge Activities inline, while Alt+S inspects 3–5 level randomized Progression prompts and Advanced zyLabs Test Bench output diffs alongside Alt+3 debugging. Accounts include 5 free solves daily.",
        workflowHeading: "Participation vs. Challenge Progressions and the 2026 zyLabs shift",
        workflowParagraphs: [
            "zyBooks splits interactive sections into two distinct grading models synced via an Assignments tab to Canvas, Blackboard, Moodle, or D2L Brightspace (requiring students to launch each assignment from its LMS link for auto-submit, or click Submit to LMS on the Activity summary card). Participation Activities (PAs) award 100% credit strictly for completion across Animations (every step must play), Multiple Choice, Short Answer, and Drag-and-Drop items—with built-in Show answer buttons and intentional answer hiding whenever you revisit a page for self-testing.",
            "Challenge Activities (CAs) grade correctness through Check or Run across 3- to 5-level randomized Progressions where solutions remain hidden, misses generate fresh algorithmic variants, and beta Socratic AI hints appear after two failed Codewriting levels. For coding labs, Classic zyLabs (separated into Develop mode with Run Program/zyTerminal vs. Submit mode) retire on July 1, 2026 in favor of Advanced zyLabs cloud IDEs (CR2, VS Code, Jupyter, RStudio) pairing Test Bench stdout diffs and Unit tests (Python unittest, JUnit) with a Coding Trail recording '-' for develop runs and numeric scores for submissions.",
        ],
        questionFormats: [
            {
                label: "Participation Activities (Animations & Self-Checks)",
                detail:
                    "Completion-scored drills let you inspect Show answer freely, though revisiting a completed section clears displayed selections for fresh recall practice.",
            },
            {
                label: "3–5 Level Randomized Progression CAs",
                detail:
                    "Each level scrambles numbers, loop bounds, or memory traces. Missing a level serves a new variant—Alt+S captures exact state before clicking Check.",
            },
            {
                label: "Advanced zyLabs Test Bench (Compare Output & Unit Tests)",
                detail:
                    "Evaluates code via stdin/stdout whitespace and trailing-newline diffs, hidden cases, or direct function Unit tests inside CR2 and VS Code workspaces.",
            },
            {
                label: "Beta Codewriting AI Hints & Coding Trails",
                detail:
                    "Codewriting CAs unlock Socratic hints after two misses, while Advanced zyLabs track run/submit history in the bottom Coding Trail.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves PA Multiple Choice and Short Answer checks plus conceptual CA code-tracing questions right inside the zyBook reading pane.",
            snapItNotes:
                "Press Alt+S over PA animation frames, hardware truth tables, Progression CA loop traces, or Advanced zyLabs specifications paired with failing Test Bench Console diffs.",
            modeRecommendation:
                "Rely on Explain (Alt+3) to trace off-by-one bugs, trailing-newline whitespace mismatches, and randomized CA logic—then type your own clean code inside the zyLab IDE.",
        },
        verifiedLimitations: [
            "Advanced zyLabs log keystroke History, paste ratios (Abnormal Development alerts), and SimChecker code similarity—use Alt+3 to understand Test Bench errors and write your own code rather than pasting generated blocks.",
            "ExamGhost will not click Play through PA Animation steps, drag matching tiles, or type directly inside CR2/VS Code zyLab editors.",
            "Remember to open each zyBook assignment from its Canvas, Blackboard, Moodle, or Brightspace link first so LMS grade auto-submit activates properly.",
            "Beta zyBooks Assessments using Respondus LockDown Browser are unsupported; keep ExamGhost to unproctored PAs, CAs, and study debugging.",
        ],
        faqs: [
            {
                q: "Why did my completed zyBooks Participation Activity answers disappear?",
                a: "zyBooks intentionally hides previous PA selections when you revisit a section so you can quiz yourself again. Your completion points remain recorded in the Activity summary.",
            },
            {
                q: "How do Challenge Activity Progressions work?",
                a: "Most CAs contain 3 to 5 levels with randomized numbers or code snippets, hidden solutions, and unlimited tries. Snip the active level with Alt+S in Explain (Alt+3) mode to trace the exact inputs on screen.",
            },
            {
                q: "What changes with Classic zyLabs deprecating on July 1, 2026?",
                a: "Classic Develop/Submit tabs retire in favor of Advanced zyLabs (CR2, VS Code, Jupyter, RStudio), featuring integrated Run/Console Test Bench diffs, Unit tests, and a Coding Trail below the editor.",
            },
            {
                q: "Why should I avoid pasting code into Advanced zyLabs?",
                a: "zyLabs record keystroke History, paste behavior, and SimChecker similarity scores across submissions. Use Explain (Alt+3) to diagnose whitespace diffs or Unit test failures, then implement the fix yourself.",
            },
            {
                q: "Why isn't my zyBooks score syncing to Canvas or Blackboard?",
                a: "zyBooks requires launching each assignment at least once via its LMS link—or clicking Submit to LMS on the Activity summary card when manual sync is enabled.",
            },
        ],
        relatedSlugs: [
            "webwork-math-solver",
            "deltamath-homework-solver",
            "pearson-mylab-mastering-solver",
            "canvas-lms-quiz-solver",
            "cengage-mindtap-webassign-solver",
        ],
    },
};
