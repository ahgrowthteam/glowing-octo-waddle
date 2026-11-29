import type { PlatformEditorialEntry } from "./platform-editorial-types";

export const PLATFORM_EDITORIAL_BATCH_3: Record<string, PlatformEditorialEntry> = {
    "ixl-homework-solver": {
        slug: "ixl-homework-solver",
        metaTitle: "IXL Homework Helper: SmartScore & Math Solver (Free)",
        h1: "IXL Homework Helper for SmartScore Practice and Math Skills",
        metaDescription:
            "Study IXL skills and Challenge Zone (90-99) problems with inline answers, Alt+S coordinate-graph capture, and Alt+3 steps. Start with 5 free daily solves.",
        breadcrumbLabel: "IXL Homework Helper",
        heroSubtitle:
            "Built for IXL's SmartScore skill ladder, blue-box Symbol Pad fractions, coordinate-plane graphs, and multi-part yellow-dot sequences.",
        aeoSummary:
            "ExamGhost works on IXL skill practice inside Chrome, Edge, Brave, and Arc. Double-clicking solves text-based multiple-choice, grammar, and fill-in-the-blank items inline, while Alt+S captures interactive coordinate graphs, number lines, and stacked Symbol Pad equations. Using Alt+3 Explain before submitting helps students avoid 3-to-8 point SmartScore drops in the Challenge Zone. Five daily solves are free.",
        workflowHeading: "How IXL SmartScore, the Challenge Zone, and Diagnostics shape each session",
        workflowParagraphs: [
            "Unlike percentage-graded worksheets, IXL tracks mastery across more than 17,000 skills using SmartScore from 0 to 100. Early answers from 0 to 70 earn sizable gains with modest penalties, reaching 80 signals Proficiency, and crossing 90 earns the third ribbon and enters the Challenge Zone. Between 90 and 99, IXL serves the hardest problems in the skill: correct responses add just 1 or 2 points while misses deduct 3 to 8 points, meaning a single slip can undo several minutes of steady work toward a 100 gold medal.",
            "IXL also distinguishes daily skill practice—where 'Learn with an example' sits at the top of the page and wrong answers display an immediate worked solution—from diagnostic modes. The Flex Diagnostic (formerly Real-Time Diagnostic) adapts continuously across six math strands and four ELA strands to build an Action Plan, whereas the LevelUp Diagnostic runs as a timed benchmark (three minutes per Math or ELA question, or five minutes for Grades 6+ Reading) with no 'I don't know this yet' option and no immediate right-or-wrong feedback.",
        ],
        questionFormats: [
            {
                label: "Blue-Box Symbol Pad & Fraction/Exponent Builders",
                detail:
                    "Nested numerator, denominator, exponent, and degree boxes accept either toolbar clicks or keyboard slash notation. Alt+3 prints exact values so you place each term cleanly.",
            },
            {
                label: "Coordinate Plane Graphs & Number Lines",
                detail:
                    "Plotting points, linear equations, parabolas, bar charts, and inequality rays happens on interactive SVG canvases. Snip the grid and prompt together with Alt+S.",
            },
            {
                label: "Multi-Part Yellow-Dot Sequences",
                detail:
                    "Questions marked with yellow dots in the upper-right corner grade each sub-step independently and unlock later parts only after earlier entries are submitted.",
            },
            {
                label: "ELA Passage Highlighting & Grammar Tiles",
                detail:
                    "Reading skills ask learners to click specific words, phrases, or sentences inside a passage alongside statement-selection cards and sortable word tiles.",
            },
            {
                label: "Multiple Choice, Multi-Select & Sorting Boards",
                detail:
                    "Radio options, checkboxes, and category buckets mix text prompts with visual shapes, tables, or Venn diagrams.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-clicking resolves plain-text multiple choice, grammar selections, and single-box numeric or word prompts directly inside an active IXL skill tab.",
            snapItNotes:
                "Press Alt+S to drag a box across coordinate grids, number lines, geometric figures, stacked Symbol Pad equations, and passage-highlighting boards where plain DOM text misses visual layout.",
            modeRecommendation:
                "Switch to Alt+3 Explain once you reach SmartScore 90 in the Challenge Zone so you verify every calculation before risking a 3-to-8 point drop; use Alt+2 Highlight for quick concept checks.",
        },
        verifiedLimitations: [
            "Coordinate-plane plotting, number-line dots, geometric constructions, and drag-and-drop sorting tiles require manual clicks and drags after reading the Alt+3 solution.",
            "Nested blue-box Symbol Pad fields for fractions and exponents expect keyboard slash shortcuts or pad clicks rather than single-string text pasting.",
            "Multi-part problems with upper-right yellow dots reveal dependent steps one at a time, so each newly unlocked sub-question needs its own check.",
            "Unsigned preview accounts hit a 10-question daily cap, and timed LevelUp benchmarks enforce strict per-item clocks; restrict ExamGhost to unproctored skill practice and homework study.",
        ],
        faqs: [
            {
                q: "Why does Alt+3 Explain matter most in IXL's Challenge Zone?",
                a: "Once your SmartScore hits 90, right answers only add 1 or 2 points while wrong answers subtract 3 to 8 points and demand up to 10 consecutive correct answers for 100. Reviewing the worked steps in Alt+3 helps you catch arithmetic slips before submitting.",
            },
            {
                q: "Can ExamGhost plot points or drag lines on IXL coordinate graphs?",
                a: "No. Capture the axes and prompt with Alt+S to see the exact coordinates, slope, and intercepts in the side panel, then plot each point manually on IXL's graph.",
            },
            {
                q: "How do I handle IXL questions with yellow dots in the top-right corner?",
                a: "Each yellow dot represents a separate scored part that stays hidden until you submit the preceding step. Solve the visible step first, then trigger double-click or Alt+S as the next dot activates.",
            },
            {
                q: "Does ExamGhost type fractions into IXL's blue-box Symbol Pad?",
                a: "Plain text boxes fill directly, while nested numerator/denominator and exponent pads require clicking the Symbol Pad buttons or typing / using the simplified expression shown in Alt+3.",
            },
            {
                q: "Can I try ExamGhost on IXL before paying for a plan?",
                a: "Yes. Every account receives five daily solves at zero cost without entering payment details, and paid plans add unlimited usage backed by a 14-day refund policy.",
            },
        ],
        relatedSlugs: [
            "khan-academy-homework-solver",
            "mcgraw-hill-connect-aleks-solver",
            "schoology-quiz-solver",
            "google-classroom-quiz-solver",
            "pearson-mylab-mastering-solver",
        ],
    },

    "wayground-quizizz-solver": {
        slug: "wayground-quizizz-solver",
        metaTitle: "Wayground (Quizizz) Solver: Quizzes & Math (Free)",
        h1: "Wayground (formerly Quizizz) Quiz Solver and Homework Helper",
        metaDescription:
            "Solve Wayground and Quizizz Practice Mode, Student-Paced quizzes, and f(x) Math Response items using double-click, Alt+S snips, and Alt+3 explanations.",
        breadcrumbLabel: "Wayground (Quizizz) Solver",
        heroSubtitle:
            "Supports both wayground.com and redirected quizizz.com links across Practice Mode, Accuracy Mode, Student-Paced sessions, and interactive math questions.",
        aeoSummary:
            "ExamGhost supports Wayground (formerly Quizizz) quizzes and homework sessions in desktop Chromium browsers. Double-click handles Student-Paced and async Practice Mode multiple-choice, multi-select, dropdown, and text blank items, while Alt+S captures Graphing canvases, Hotspot diagrams, Drag-and-Drop boards, and f(x) Math Response prompts. New users get five free daily solves.",
        workflowHeading: "From Quizizz to Wayground: session modes and Universal Tools",
        workflowParagraphs: [
            "Quizizz completed its rebrand to Wayground in mid-2025, moving student join links to wayground.com/join while automatically redirecting legacy quizizz.com and joinmyquiz.com URLs and preserving Canvas, Schoology, and Google Classroom connections. How questions appear on your screen depends entirely on which session mode the teacher picks.",
            "Live activities split into Teacher-Led sessions—including Paper Mode using printed QR cards—and Student-Paced modes (Classic with Strike and Shield, Mastery Peak, Test Mode, and Team Mode) where full prompts render in your own browser. Async homework runs as self-paced Practice Mode with Redemption retries and Power-Ups, Accuracy Mode with reattempts toward a target score, or distraction-free Testing Mode featuring Review & Submit bookmarking, optional Universal Tools (Desmos calculators, Line Reader, Answer Eliminator), and an optional Anti-cheating Monitor.",
        ],
        questionFormats: [
            {
                label: "Multiple-Choice, Multi-Select & True/False",
                detail:
                    "Prompts display two to five answer tiles, with Multi-Select awarding partial credit when you pick valid subsets. Double-click evaluates all visible choices inline.",
            },
            {
                label: "Fill in the Blanks (Text, Dropdown & Letter Boxes)",
                detail:
                    "Teachers choose single text inputs, separate character-by-character boxes, sentence dropdowns with distractors, or f(x) symbol fields.",
            },
            {
                label: "Math Response (Equivalence) & Graphing",
                detail:
                    "Equation inputs accept mathematically equivalent forms such as 1.5, 1 1/2, or 3/2 by default, whereas Graphing items plot up to 10 points, parabolas, asymptotes, and shaded inequalities.",
            },
            {
                label: "Match, Reorder, Categorize, Hot Text & Hotspot",
                detail:
                    "Higher-order blocks drag items into up to four categories, highlight numbered passage phrases, label images, or click circular and freeform Hotspot regions.",
            },
            {
                label: "Paused Interactive Video & Multi-Part (Parts A-E)",
                detail:
                    "Video lessons pause at embedded questions, while Multi-Part cards bundle linked prompts from Part A through Part E inside one screen.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves Multiple-Choice, Multi-Select, True/False, Drop-Down, and text Fill in the Blanks on Student-Paced and async Practice or Accuracy screens; Scan page & answer helps on Review & Submit or Multi-Part views.",
            snapItNotes:
                "Use Alt+S to capture Graphing canvases, Hotspot or Labeling diagrams, Drag-and-Drop Match/Categorize boards, f(x) Math Response boxes, and paused Interactive Video frames.",
            modeRecommendation:
                "Run Alt+3 Explain on Math Response equivalence checks, Graphing coordinates, and partial-credit Multi-Select items; pick Alt+2 Highlight or Alt+1 Quick for rapid Practice Mode review.",
        },
        verifiedLimitations: [
            "Interactive Graphing plots, Hotspot image clicks, Labeling pins, and Drag-and-Drop Match/Reorder/Categorize cards require manual mouse placement using the Alt+3 solution.",
            "Freehand Draw canvases, 5-second to 5-minute Audio/Video Responses, and Open-Ended text boxes (capped at 1,000 characters) require original student input or recordings.",
            "Teacher-Led live sessions advance centrally, and Paper Mode uses physical QR cards rather than selectable browser questions.",
            "Testing Mode supports an Anti-cheating Monitor and locked feedback; use ExamGhost strictly for unproctored Practice Mode, Accuracy Mode, and permitted study review.",
        ],
        faqs: [
            {
                q: "Does ExamGhost still work after Quizizz rebranded to Wayground?",
                a: "Yes. Both wayground.com/join and redirected quizizz.com or joinmyquiz.com links load standard browser assessment views where double-click and Alt+S operate as usual.",
            },
            {
                q: "Why does Alt+S work better than double-click on Wayground Graphing and Hotspot items?",
                a: "Graphing canvases, Hotspot target zones, and Drag-and-Drop Categorize layouts rely on visual coordinates and graphics rather than plain paragraphs. Snipping with Alt+S sends the exact visual layout alongside the prompt.",
            },
            {
                q: "What is Mathematical Equivalence in Wayground Math Response questions?",
                a: "Unless disabled by the teacher, Wayground treats equivalent expressions—such as 3/2, 1.5, and 1 1/2—as identical. Alt+3 Explain shows simplified exact forms so you can match the expected notation.",
            },
            {
                q: "Can ExamGhost solve Teacher-Led Wayground games or Paper Mode?",
                a: "Paper Mode relies on physical printed QR cards instead of browser choices, and Teacher-Led games control screen pacing centrally. ExamGhost fits Student-Paced sessions, Practice Mode, and Accuracy Mode best.",
            },
            {
                q: "Does ExamGhost run inside Wayground Testing Mode with Anti-cheating Monitor?",
                a: "ExamGhost is built for unproctored practice and homework review rather than monitored formal exams. Check your teacher's guidelines and stick to Practice Mode or allowed study sessions.",
            },
        ],
        relatedSlugs: [
            "edpuzzle-homework-helper",
            "google-classroom-quiz-solver",
            "google-forms-quiz-solver",
            "schoology-quiz-solver",
            "canvas-lms-quiz-solver",
        ],
    },

    "khan-academy-homework-solver": {
        slug: "khan-academy-homework-solver",
        metaTitle: "Khan Academy Homework Helper & Math Solver (Free)",
        h1: "Khan Academy Homework Helper for Mastery Exercises and Quizzes",
        metaDescription:
            "Study Khan Academy Exercises, Unit Tests, and Mafs interactive graphs with Alt+S capture, PEMDAS syntax checks, and Alt+3 steps. Includes 5 free daily solves.",
        breadcrumbLabel: "Khan Academy Homework Helper",
        heroSubtitle:
            "Built around Khan Academy's five Mastery levels, Perseus exercise widgets, Mafs coordinate graphs, and strict expression syntax rules.",
        aeoSummary:
            "ExamGhost assists students on Khan Academy Practice Exercises, Quizzes, and Unit Tests across Chrome, Edge, Brave, and Arc. Double-clicking solves Perseus multiple-choice and dropdown prompts inline, while Alt+S and Alt+3 Explain check strict PEMDAS math syntax and Mafs interactive graphs without triggering hint penalties on your Mastery level. Five solves per day are free.",
        workflowHeading: "Mastery levels, Skip-for-hints behavior, and Perseus expression rules",
        workflowParagraphs: [
            "Khan Academy grades skills across five progressive tiers: Not Started, Attempted (under 70% on an exercise), Familiar (70-99%), Proficient (100% on an exercise or leveled up via a mixed assessment), and Mastered (already Proficient plus correct on a mixed assessment). Only Proficient and Mastered skills raise your Course and Unit Mastery percentages, and missing items on mixed Quizzes, Unit Tests, Mastery Challenges (six questions with a 12-hour cooldown), or 30-question Course Challenges can demote skills downward.",
            "On 4-to-7 question Practice Exercises, opening a built-in hint marks that question wrong for mastery, though missing just one item offers a final Bonus question to recover Proficient status and two misses activate Start Over. On Quizzes, Unit Tests, and Course Challenges, upfront hints stay hidden unless you click Skip next to Check (which counts as incorrect to reveal the step-by-step guide). Even worse, Course Challenges cannot be restarted once begun, and Khan Academy's Perseus parser rejects square brackets or implied denominators like 1/2p when 1/(2p) is meant.",
        ],
        questionFormats: [
            {
                label: "Perseus Radio Multiple Choice & Multi-Select",
                detail:
                    "Single-choice and select-all cards sit inside standardized Perseus containers across Math, Science, Humanities, and SAT prep.",
            },
            {
                label: "Math Expression & Numeric Input (PEMDAS)",
                detail:
                    "Context-sensitive Math Keypad inputs accept expressions such as sqrt(x), x^(1/3), and 12/(5n) while strictly enforcing parentheses around denominators.",
            },
            {
                label: "Mafs Interactive Graphs & Plotters",
                detail:
                    "React-based Mafs coordinate planes drag points, lines, quadratics, sinusoids, and shaded regions alongside dot, bar, and histogram plotters.",
            },
            {
                label: "Interactive Number Lines & Measurers",
                detail:
                    "Tick-mark divisions, draggable dots, and open or closed inequality endpoints require careful coordinate checks via Alt+S.",
            },
            {
                label: "Orderer, Matcher, Sorter, Categorizer & Dropdowns",
                detail:
                    "Inline sentence dropdowns, draggable sequence cards, category grids, and image-labeling widgets test conceptual relationships.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-clicking handles Perseus radio multiple choice, multi-select cards, grammar questions, and dropdown blanks directly in the active Khan Academy tab.",
            snapItNotes:
                "Press Alt+S for Mafs interactive graphs, number lines, histogram plotters, geometry diagrams, and stacked KaTeX expressions—especially during Quizzes and Unit Tests where upfront hints are disabled.",
            modeRecommendation:
                "Use Alt+3 Explain to verify algebra steps, parentheses, and PEMDAS formatting before clicking Check so you preserve Proficient streaks without burning a hint penalty.",
        },
        verifiedLimitations: [
            "Mafs interactive graphs, number lines, and Perseus orderer, matcher, sorter, and categorizer widgets must be dragged or plotted manually after reading the Alt+3 steps.",
            "Khan Academy's expression evaluator enforces strict PEMDAS syntax and rejects square brackets [ ]; inspect parentheses carefully before submitting.",
            "Course Challenges (30 questions) offer no Retake or Start Over button, and clicking Skip on tests still counts the item incorrect toward Mastery.",
            "Khan Academy Writing Coach essays and Coding projects (cs-program or python-program) require original student writing and live code execution.",
        ],
        faqs: [
            {
                q: "Why use Alt+3 Explain instead of Khan Academy's built-in Get a Hint?",
                a: "On Practice Exercises, viewing a Khan Academy hint marks that question wrong for Mastery tracking. Reading a step-by-step breakdown in Alt+3 lets you check your own work before clicking Check.",
            },
            {
                q: "Why did Khan Academy mark my algebra answer wrong for syntax?",
                a: "Perseus parses expressions strictly by PEMDAS: typing 1/2p evaluates as (1/2)*p rather than 1/(2p), and square brackets [ ] trigger a formatting error. Check the exact parenthesized expression in Alt+3 first.",
            },
            {
                q: "Can ExamGhost drag points on Khan Academy Mafs graphs?",
                a: "No. Snip the graph and prompt with Alt+S to view the exact vertex, slope, asymptote, or open/closed endpoints in Alt+3, then move the handles yourself.",
            },
            {
                q: "Does ExamGhost work during Khan Academy Quizzes and Unit Tests?",
                a: "Yes. Because Khan Academy hides hints upfront on Quizzes (5+ questions), Unit Tests (9+ questions), and Course Challenges, double-click and Alt+S help you review questions during independent study.",
            },
            {
                q: "Can I restart a Khan Academy Course Challenge if I miss questions?",
                a: "No. Khan Academy allows retakes on Practice Exercises, Quizzes, and Unit Tests, whereas Course Challenges have no restart button once started.",
            },
        ],
        relatedSlugs: [
            "ixl-homework-solver",
            "mcgraw-hill-connect-aleks-solver",
            "pearson-mylab-mastering-solver",
            "coursera-quiz-solver",
            "google-classroom-quiz-solver",
        ],
    },

    "apex-learning-quiz-solver": {
        slug: "apex-learning-quiz-solver",
        metaTitle: "Apex Learning Quiz Solver & Study Helper (Free)",
        h1: "Apex Learning Quiz Solver and Study Helper for Unproctored Work",
        metaDescription:
            "Get help on unproctored Apex Learning Study, Checkup, Practice, and Quiz activities with Alt+S when copy/paste is locked and Alt+3 explanations. Free plan.",
        breadcrumbLabel: "Apex Learning Quiz Solver",
        heroSubtitle:
            "Covers Apex Courses (apexvs.com) and Edmentum Courseware Study, Checkup, Practice, and unproctored Quiz activities—never locked or proctored CSTs and Exams.",
        aeoSummary:
            "ExamGhost supports unproctored Apex Learning coursework on apexvs.com across desktop Chromium browsers. Double-click resolves selectable Study, Checkup, and standard multiple-choice prompts, while Alt+S captures visual Edmentum Technology-Enhanced Items (Hot Spot, Graphing, Cloze, and Matched Pairs) even when copy/paste is restricted. Five solves daily are free; proctored CSTs and Exams are excluded.",
        workflowHeading: "Apex Courses activity types, Mastery-Based Learning, and assessment locks",
        workflowParagraphs: [
            "Accessed through apexvs.com My Dashboard and now united with Edmentum Courseware, Apex Courses divide each unit into distinct activity types. Unscored learning pages include Study, Study Sheet (guided note packets whose answer keys appear only on the final Study page), Review, and self-assessed Checkup problems, while teacher-scored items span Practice worksheets, Journals, Discussions, Labs, and Logs. Tutorials follow a parallel cycle of Learn It, Try It, Review It, Test It, Pretest, and Posttest.",
            "Computer-scored lesson Quizzes, Diagnostics, CSTs (Computer-Scored Tests), and Semester Exams sit alongside printable TSTs (Teacher-Scored Tests) in the Grade Book. Under Mastery-Based Learning, students typically need at least 70% within two attempts to move forward. While Study, Checkup, and routine Quizzes support everyday learning, summative CSTs, TSTs, Exams, and Pretests can be locked by staff and guarded with Auto-Proctoring (re-locking after 30 minutes of inactivity), Closed-Book navigation, and Disabled Copy/Paste.",
        ],
        questionFormats: [
            {
                label: "Randomized Multiple Choice & Multiple Response",
                detail:
                    "Lesson Quizzes and Diagnostics pull randomized questions and scrambled option orders from unit banks for each attempt.",
            },
            {
                label: "Fill in the Blank, Cloze Dropdowns & Equation Items",
                detail:
                    "Inline Cloze dropdown menus, open alphanumeric blanks, and math-notation equation editors appear across core math and ELA units.",
            },
            {
                label: "Matched Pairs, Graphic Gap Match & Sequence",
                detail:
                    "Edmentum Technology-Enhanced Items ask students to drag tiles into pairs, diagram gaps, or chronological steps.",
            },
            {
                label: "Hot Spot & Hot Text Selections",
                detail:
                    "Visual items highlight clickable regions on maps or diagrams or ask students to select blue text segments inside a passage.",
            },
            {
                label: "Coordinate Graphing, Number Lines & Constructed Response",
                detail:
                    "Grid widgets plot points, open points, rays, segments, and lines alongside rubric-scored written Constructed Response items.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click works on unlocked, text-selectable Study concept checks, Checkup prompts, and standard Quiz multiple-choice blocks inside the Course Window.",
            snapItNotes:
                "Use Alt+S when copy/paste is disabled in an active window or whenever a question uses Hot Spot images, Coordinate Graphing, Number Lines, Matched Pairs, or Graphic Gap Match visuals.",
            modeRecommendation:
                "Pick Alt+3 Explain on unproctored Checkups, Practice worksheets, and lesson Quiz reviews so you grasp the 70% Mastery-Based Learning material before any supervised CST.",
        },
        verifiedLimitations: [
            "Summative CSTs, TSTs, Exams, and Pretests locked in the Grade Book or running under Auto-Proctoring and Closed-Book rules are outside scope; ExamGhost is strictly for unproctored Study, Checkup, Practice, and allowed Quiz review.",
            "Active Apex assessments can enable Disabled Copy/Paste Functionality; Alt+S reads visible screen pixels for study review, while answers still require manual entry.",
            "Interactive Hot Spot pins, coordinate grid rays/segments, Number Line plots, Matched Pairs, and Graphic Gap Match drags must be placed manually from Alt+3.",
            "Teacher-Scored Tests (TSTs), Practice worksheets, Journals, Discussions, Labs, and Constructed Responses require original student writing and manual teacher grading.",
        ],
        faqs: [
            {
                q: "Which Apex Learning activities should I use ExamGhost on?",
                a: "Use ExamGhost strictly on unproctored Study pages, Checkup practice sets, Practice worksheets, and permitted Quiz or Diagnostic review. Do not use it on locked or Auto-Proctored CSTs, TSTs, or Semester Exams.",
            },
            {
                q: "When should I use Alt+S on Apex Learning?",
                a: "Use Alt+S on unproctored Study, Checkup, and Practice activities to capture visual Technology-Enhanced Items—including Coordinate Graphing, Number Lines, Hot Spot diagrams, Matched Pairs, and Graphic Gap Match boards—that plain text selection cannot parse. Assessments locked with Auto-Proctoring, Closed-Book, or Disabled Copy/Paste rules are outside ExamGhost's scope.",
            },
            {
                q: "Can ExamGhost drag Graphic Gap Match or plot Apex Graphing items?",
                a: "No. Interactive TEIs—including Graphing rays/lines, Number Lines, Hot Spot clicks, Sequence tiles, and Matched Pairs—must be completed manually using the coordinates or pairs explained in Alt+3.",
            },
            {
                q: "What happens if an Apex CST or Exam sits idle for 30 minutes?",
                a: "Under Apex Auto-Proctoring rules, an active assessment locks automatically after 30 minutes of inactivity (or 90 minutes if unstarted) until a teacher or mentor re-unlocks it.",
            },
            {
                q: "Does ExamGhost work on Apex Tutorials (Learn It, Try It, Review It)?",
                a: "Yes. Browser-based Learn It, Try It, and Review It practice cards in Chromium browsers work with double-click and Alt+S.",
            },
        ],
        relatedSlugs: [
            "ixl-homework-solver",
            "schoology-quiz-solver",
            "canvas-lms-quiz-solver",
            "google-classroom-quiz-solver",
            "edpuzzle-homework-helper",
        ],
    },

    "edpuzzle-homework-helper": {
        slug: "edpuzzle-homework-helper",
        metaTitle: "Edpuzzle Homework Helper: Video Checkpoints (Free)",
        h1: "Edpuzzle Homework Helper for Video Checkpoints and Formulas",
        metaDescription:
            "Solve Edpuzzle paused video checkpoints, f(x) LaTeX equations, and whiteboard diagrams using Alt+S frame capture and Alt+3 explanations. 5 daily solves free.",
        breadcrumbLabel: "Edpuzzle Homework Helper",
        heroSubtitle:
            "Designed for Edpuzzle's paused-video checkpoint player—capturing both the video diagram and question card together via Alt+S without losing your spot.",
        aeoSummary:
            "ExamGhost helps students study Edpuzzle video assignments inside desktop Chromium browsers. Double-clicking resolves plain-text multiple-choice and open-ended checkpoint cards, while dragging an Alt+S box across both the paused video frame and question pane captures whiteboard work, lab visuals, and f(x) LaTeX math together. Every free account includes five daily solves.",
        workflowHeading: "How Edpuzzle checkpoints, Prevent Skipping, and Retry attempts work",
        workflowParagraphs: [
            "Edpuzzle embeds questions directly along a video timeline under your Assignments (In Progress and Upcoming) and Completed tabs. Whenever playback reaches a teacher-placed timestamp, the video pauses to present a Multiple-choice checkpoint (single answer, True/False, or multi-answer, auto-graded immediately), an Open-ended prompt (written box or optional microphone Answer with audio, graded manually or via teacher-assisted AI Autograde), a Note, an ungraded Poll, or a Reflection.",
            "Two accountability controls shape how students interact with the player. Prevent Skipping locks forward scrubbing past unwatched timestamps while still permitting backward rewatching up to your furthest point, and Automatic Video Pause halts playback if you switch browser tabs. When teachers turn on Multiple Attempts for lessons containing multiple-choice items, a Retry button lets you revise wrong selections before clicking final Submit (only your last attempt is saved, and assignments with only open-ended questions or zero questions do not show Retry).",
        ],
        questionFormats: [
            {
                label: "Multiple-Choice Checkpoints (Single, T/F, Multi-Answer)",
                detail:
                    "Auto-graded radio or checkbox cards pause the player beside or over the video frame until an answer is submitted.",
            },
            {
                label: "Video-Frame & Whiteboard-Dependent Questions",
                detail:
                    "Checkpoints often refer directly to a graph, molecule, slide, or step drawn inside the paused video frame rather than repeating it in text.",
            },
            {
                label: "Rich-Media & f(x) LaTeX Formula Prompts",
                detail:
                    "Teachers can attach up to four images or GIFs, clickable links, and f(x) LaTeX equations inside any question or Note card.",
            },
            {
                label: "Open-Ended & Reflection Boxes (Text or Audio)",
                detail:
                    "Written response cards—and optional Answer with audio microphone recordings—wait for teacher evaluation after submission.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click solves standalone text Multiple-choice and Open-ended checkpoint cards inside the Edpuzzle player when the question itself contains all needed facts.",
            snapItNotes:
                "Use Alt+S as your go-to shortcut on Edpuzzle whenever a question refers to the paused video frame, an embedded GIF/image, or an f(x) LaTeX expression—drag one box across both the video frame and checkpoint card.",
            modeRecommendation:
                "Choose Alt+3 Explain to check the reasoning behind a video concept before clicking Submit (especially on single-attempt lessons), or Alt+2 Highlight for fast multiple-choice confirmation.",
        },
        verifiedLimitations: [
            "Scan page & answer cannot pre-solve an entire Edpuzzle assignment upfront because checkpoints unlock sequentially along the timeline—especially when Prevent Skipping is active.",
            "Switching browser tabs while a video plays triggers Automatic Video Pause; stay on the paused checkpoint card while reviewing Alt+3 in the side panel.",
            "Open-ended questions and Answer with audio microphone clips are reviewed by your teacher and require original writing or spoken explanations.",
            "The Retry button only appears when enabled by the instructor on lessons with multiple-choice questions; follow your course policy on study aids.",
        ],
        faqs: [
            {
                q: "Why should I capture both the paused video and the question with Alt+S on Edpuzzle?",
                a: "Edpuzzle prompts frequently ask about a whiteboard equation, lab setup, or diagram visible only in the paused video frame. Dragging one Alt+S box over both the video player and the checkpoint card preserves that visual context.",
            },
            {
                q: "Does Scan page & answer solve all Edpuzzle checkpoints at once?",
                a: "No. Edpuzzle reveals one paused checkpoint at a time as you watch the timeline, so solve each checkpoint as playback reaches it.",
            },
            {
                q: "Does Automatic Video Pause interfere with ExamGhost?",
                a: "No. Automatic Video Pause only halts active playback when you leave the browser tab. When a checkpoint pauses the video, ExamGhost runs inside the same tab without switching away.",
            },
            {
                q: "Why isn't the Retry button showing on my Edpuzzle assignment?",
                a: "Per Edpuzzle documentation, Multiple Attempts must be enabled by the teacher and is unavailable on assignments containing only open-ended questions or zero questions.",
            },
            {
                q: "Can ExamGhost record Edpuzzle Answer with audio responses?",
                a: "No. When an open-ended prompt requests an audio recording, use Alt+3 Explain to clarify the concept and record your own spoken explanation.",
            },
        ],
        relatedSlugs: [
            "wayground-quizizz-solver",
            "google-classroom-quiz-solver",
            "schoology-quiz-solver",
            "canvas-lms-quiz-solver",
            "khan-academy-homework-solver",
        ],
    },

    "coursera-quiz-solver": {
        slug: "coursera-quiz-solver",
        metaTitle: "Coursera Quiz Solver: Practice & Math Help (Free)",
        h1: "Coursera Quiz Solver for Practice Quizzes, Math, and Labs",
        metaDescription:
            "Work through Coursera Practice Quizzes, Math syntax (*, sqrt, Preview Answer), and Coursera Labs with Alt+S and Alt+3 explanations. 5 free daily solves.",
        breadcrumbLabel: "Coursera Quiz Solver",
        heroSubtitle:
            "Covers Practice Quizzes, Graded Module Assessments, symbolic Math syntax checks, and Coursera Labs cloud workspaces (Jupyter, VS Code, RStudio).",
        aeoSummary:
            "ExamGhost supports Coursera learners across Practice Quizzes, Graded Quizzes, and Coursera Labs in desktop Chromium browsers. Double-clicking or Scan page & answer handles multiple-choice, multi-select, dropdown, and short-answer prompts inline, while Alt+S and Alt+3 Explain verify Math Assignment syntax (*, sqrt(), Preview Answer) and debug Jupyter Notebook tracebacks. Five daily solves are free.",
        workflowHeading: "Practice vs. Graded cooldowns, Math syntax, and Coursera Labs",
        workflowParagraphs: [
            "Coursera divides coursework across four distinct assessment formats. Practice Quizzes and ungraded checks allow unlimited retries with zero grade impact, whereas auto-graded Module Assessments and Graded Quizzes count toward your Course Certificate. Most self-paced courses keep your highest score across retakes while enforcing attempt cooldowns (commonly three attempts per eight hours or a 24-hour wait), and degree or private enterprise courses can cap total tries permanently.",
            "Beyond standard selection quizzes, Coursera runs specialized quantitative and hands-on tools. Math Assignments enforce strict parser syntax—explicit multiplication such as 3*x, functions like sqrt(), cos(), and ln(), and constants like E, EulerGamma, or GoldenRatio—paired with a Preview Answer checker. Peer-Graded Assignments require submitting work under My submission and reviewing classmates via rubrics, while Coursera Labs launch cloud Jupyter Notebooks (.ipynb with MathJax markdown), RStudio, or VS Code.",
        ],
        questionFormats: [
            {
                label: "Single- & Multi-Select Multiple Choice",
                detail:
                    "Practice and Graded Quizzes mix radio buttons and multi-select checkboxes across full-page scrollable assessment views.",
            },
            {
                label: "Inline Drop-Downs & Short Answer Fields",
                detail:
                    "Ordered proof steps, code-tracing blanks, and concise text or numeric fields fill directly on double-click or page scan.",
            },
            {
                label: "Math Assignments (* Multiplication & Preview Answer)",
                detail:
                    "Symbolic auto-graders reject implicit multiplication like 3x and require checking formatted output inside Preview Answer.",
            },
            {
                label: "Coursera Labs (Jupyter, VS Code & RStudio)",
                detail:
                    "Sandboxed cloud workspaces pair LaTeX notebook instructions with Python, R, or SQL cells evaluated by unit tests or submission tokens.",
            },
            {
                label: "Peer-Graded Rubric Prompts",
                detail:
                    "Written case studies, slide decks, and URLs are evaluated against structured rubrics by fellow learners.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves single MCQ, multi-select, dropdown, and short-answer prompts on Coursera's web quiz player; Scan page & answer batches multi-question Practice and Graded Quiz pages at once.",
            snapItNotes:
                "Use Alt+S on Coursera Math Assignments, embedded data-science charts or confusion matrices, and sandboxed Coursera Labs notebooks (Jupyter/VS Code/RStudio) where code cells sit inside cloud frames.",
            modeRecommendation:
                "Run Alt+3 Explain before clicking Submit on Graded Quizzes with 8-hour cooldowns, and double-check explicit * multiplication and parentheses against Coursera's Preview Answer.",
        },
        verifiedLimitations: [
            "Exhausting a Graded Quiz attempt window (such as three tries per eight hours) locks retries until the timer expires, and degree courses may cap attempts permanently.",
            "Math Assignments fail parsing if you omit * (writing 3x instead of 3*x) or mistype functions like sqrt(); always check Alt+3 output in Preview Answer.",
            "ExamGhost does not edit files, execute code, or generate Lab submission tokens inside Coursera Labs Jupyter, RStudio, or VS Code containers—use Alt+S to study failing test cases.",
            "Peer-Graded Assignments require original work and completing peer reviews under Coursera's Honor Code; restrict ExamGhost to study and Practice Quiz review.",
        ],
        faqs: [
            {
                q: "Can Scan page & answer solve a full Coursera Practice Quiz at once?",
                a: "Yes. Because Coursera Practice and Graded Quizzes generally display all questions on one scrollable page, Scan page & answer can evaluate visible items in batches for review.",
            },
            {
                q: "Why did Coursera mark my Math Assignment syntax invalid?",
                a: "Coursera's math parser requires explicit multiplication (3*x rather than 3x) and exact function syntax like sqrt(17) or cos(5*x). Open Alt+3 Explain and verify the rendered expression in Preview Answer.",
            },
            {
                q: "How does ExamGhost work inside Coursera Labs and Jupyter Notebooks?",
                a: "Because Jupyter, RStudio, and VS Code run inside sandboxed cloud frames, press Alt+S to capture the markdown prompt, code cell, or error traceback and read the debugging steps in Alt+3.",
            },
            {
                q: "Do Coursera Graded Quizzes keep my highest score on retakes?",
                a: "On most self-paced certificate courses, yes—Coursera retains your highest score across attempts subject to cooldown limits (often 3 attempts per 8 hours). Degree courses may impose stricter caps.",
            },
            {
                q: "Does ExamGhost complete Coursera Peer-Graded Assignments?",
                a: "No. Peer-Graded Assignments must be authored, uploaded, and peer-reviewed by you directly under Coursera's Honor Code.",
            },
        ],
        relatedSlugs: [
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
            "moodle-quiz-solver",
            "d2l-brightspace-quiz-solver",
            "khan-academy-homework-solver",
        ],
    },

    "google-classroom-quiz-solver": {
        slug: "google-classroom-quiz-solver",
        metaTitle: "Google Classroom Quiz & Classwork Helper (Free)",
        h1: "Google Classroom Quiz Solver and Classwork Assignment Helper",
        metaDescription:
            "Study Google Classroom Question posts, Docs/Slides worksheets, Rubrics, and unlocked Blank Quiz links with Alt+S and Alt+3 steps. 5 daily solves free.",
        breadcrumbLabel: "Google Classroom Quiz Solver",
        heroSubtitle:
            "Built for Google Classroom's Classwork hub—covering standalone Question posts, attached Docs/Slides Rubrics, and unlocked Blank Quiz assignments.",
        aeoSummary:
            "ExamGhost assists students on unproctored Google Classroom Classwork in Chrome, Edge, Brave, and Arc. Double-clicking solves standalone Classwork Question posts (Multiple Choice and Short Answer) and unlocked Google Forms Blank Quiz tabs, while Alt+S captures attached Google Docs, Slides, Drawings, and Rubrics. ExamGhost does not run in Chromebook Locked mode. Five solves daily are free.",
        workflowHeading: "How Google Classroom Classwork, Question posts, and Blank Quiz links work",
        workflowParagraphs: [
            "Google Classroom (classroom.google.com) functions as the central Classwork hub rather than a standalone multi-question survey engine. Teachers distribute three distinct item types under Classwork: standalone Question posts (either a single Multiple choice check with optional class summary or an unlimited-length Short answer where classmates may reply or edit before grading), Assignments attaching starter Google Docs, Slides, Sheets, Drawings, or Rubrics (up to 50 criteria and 10 scoring levels), and Quiz assignments.",
            "When an instructor clicks Create > Quiz assignment, Classroom automatically generates and attaches a Google Forms Blank Quiz with optional Grade importing back to the gradebook. For detailed help with Google Forms matrix grids, Response validation rules, and branching sections, see our Google Forms Quiz Solver guide. Teachers can also toggle Locked mode on Chromebooks on a Quiz assignment—which restricts access exclusively to school-managed Chromebooks on Chrome OS 75+ and blocks extra tabs, extensions, copy/paste, and screenshots.",
        ],
        questionFormats: [
            {
                label: "Classwork Question Posts (Short Answer)",
                detail:
                    "Single-prompt Classwork or Stream cards include an open text box with no character cap plus optional classmate reply threads after turning in.",
            },
            {
                label: "Classwork Question Posts (Multiple Choice)",
                detail:
                    "Inline radio questions appear directly in the Classroom Stream or Classwork card and may reveal a class summary once submitted.",
            },
            {
                label: "Attached Blank Quiz (Google Forms Handoff)",
                detail:
                    "Clicking a Quiz assignment opens an attached Google Forms Blank Quiz tab that imports scores back into Classroom when enabled.",
            },
            {
                label: "Google Docs, Slides, Sheets & Drawings Worksheets",
                detail:
                    "Per-student copies open inside Google Editors and are submitted from the Your work panel using Turn in or Unsubmit before the due date.",
            },
            {
                label: "Multi-Criterion Assignment Rubrics",
                detail:
                    "Projects display up to 50 teacher-defined Rubric criteria and point tiers so you can check expectations before turning work in.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click handles standalone Classwork Multiple Choice and Short Answer Question posts inside Classroom, as well as unlocked Google Forms Blank Quiz tabs (where Scan page & answer also batches visible sections).",
            snapItNotes:
                "Press Alt+S when working on attached Google Docs, Google Slides, Drawings, PDF worksheets, or Rubric tables—Google Editors render on custom canvas layers that plain DOM clicks cannot parse.",
            modeRecommendation:
                "Use Alt+3 Explain to outline ideas for Short Answer peer threads, Rubric essays, and Google Docs worksheets before typing in your own words; pick Alt+2 Highlight for unlocked Multiple Choice checks.",
        },
        verifiedLimitations: [
            "ExamGhost explicitly does not operate when Locked mode on Chromebooks is enabled; Locked mode blocks unmanaged browsers, extensions, extra tabs, copy/paste, and screenshots entirely.",
            "Google Docs, Slides, and Sheets render inside custom canvas/editor layers rather than quiz HTML forms; snip prompts with Alt+S and type your own responses into the document.",
            "Classwork Short Answer posts may be visible to classmates once turned in and lock against editing after grading or due dates; write original responses.",
            "Scan page & answer applies inside an opened, unlocked Google Forms Blank Quiz rather than across Classroom's main Classwork assignment list.",
        ],
        faqs: [
            {
                q: "Does ExamGhost work on Google Classroom Locked mode quizzes?",
                a: "No. When a teacher enables Locked mode on Chromebooks, Google restricts the quiz to school-managed Chrome OS 75+ devices and blocks all extensions, tabs, copy/paste, and screenshots. ExamGhost works only on unproctored desktop Chromium coursework.",
            },
            {
                q: "How is Google Classroom different from Google Forms in ExamGhost?",
                a: "Google Classroom manages Classwork Question posts, attached Docs/Slides worksheets, Rubrics, and Turn in status, whereas Quiz assignments open an attached Google Forms Blank Quiz. Visit our Google Forms Quiz Solver page for grid and Response validation tips.",
            },
            {
                q: "Can ExamGhost read questions inside attached Google Docs or Slides worksheets?",
                a: "Yes, via Alt+S screenshot capture. Because Google Docs and Slides use custom editor canvases, drag an Alt+S box over the worksheet problem or diagram and read the explanation in Alt+3.",
            },
            {
                q: "Does double-click work on Google Classroom Question posts?",
                a: "Yes. Standalone Multiple Choice and Short Answer Question cards posted directly in Classroom's Stream or Classwork tab respond to double-click.",
            },
            {
                q: "Can I edit a Classroom Question post after clicking Turn in?",
                a: "Only if your teacher enabled 'Students can edit answer' and has not yet graded your submission. Review Alt+3 before turning in work.",
            },
        ],
        relatedSlugs: [
            "google-forms-quiz-solver",
            "edpuzzle-homework-helper",
            "wayground-quizizz-solver",
            "schoology-quiz-solver",
            "canvas-lms-quiz-solver",
        ],
    },

    "microsoft-forms-quiz-solver": {
        slug: "microsoft-forms-quiz-solver",
        metaTitle: "Microsoft Forms Quiz Solver: Math & Ranking (Free)",
        h1: "Microsoft Forms Quiz Solver for Math, Ranking, and Practice Mode",
        metaDescription:
            "Study Microsoft Forms quizzes on forms.office.com—including Math toggle equations, Ranking, Likert matrices, and Practice mode—with Alt+S and Alt+3 steps.",
        breadcrumbLabel: "Microsoft Forms Quiz Solver",
        heroSubtitle:
            "Covers browser-rendered Microsoft Forms and Teams Quiz assignments across Choice, Math switch equations, Ranking lists, Likert matrices, and Practice mode.",
        aeoSummary:
            "ExamGhost helps students study browser-based Microsoft Forms quizzes on forms.office.com and forms.microsoft.com in Chrome, Edge, Brave, and Arc. Double-clicking solves Choice and plain Text questions inline, while Alt+S handles Math toggle equations, Likert matrices, and Ranking lists. ExamGhost does not run inside the Windows 10 Take a Test app. Five daily solves are free.",
        workflowHeading: "Microsoft Forms New Quiz, Math switch, Practice mode, and Take a Test",
        workflowParagraphs: [
            "Microsoft Forms separates ungraded New Form surveys from scored New Quiz assessments—frequently embedded inside Microsoft Teams Assignments or OneNote. In New Quiz settings, instructors assign point keys, enable Show results automatically or Copilot-generated Show answer explanations, or activate Practice mode so learners check answers step by step at their own pace. Authors can also set a countdown via Set time duration (auto-submitting when time expires) or randomize items with Shuffle questions (though Shuffle disables whenever multi-page Sections are added).",
            "Two structural features set Microsoft Forms apart from Google Forms. First, turning on the Math toggle inside a Text question switches input to an interactive math keyboard for fractions, exponents, and roots while offering teachers distractor choices. Second, Microsoft Forms includes auto-gradable Ranking items (reordered via drag-and-drop or up/down arrows), Likert agreement grids, Net Promoter Score (0-10) bars, forward-only Section branching, and an optional Open with Windows 10 Take a Test app lock.",
        ],
        questionFormats: [
            {
                label: "Choice (Single & Multi-Select, up to 200 Options)",
                detail:
                    "Standard radio buttons and checkboxes respond to double-click or a per-section Scan page & answer pass.",
            },
            {
                label: "Text + Math Switch Equation Keyboard",
                detail:
                    "Enabling the Math switch turns short-answer inputs into symbolic math prompts entered through Microsoft's on-screen equation pad.",
            },
            {
                label: "Ranking (Drag-or-Arrow Reordering)",
                detail:
                    "Auto-gradable quiz items ask respondents to sort statements into the right sequence using drag handles or arrow buttons.",
            },
            {
                label: "Likert Matrices, Rating & Net Promoter Score (0-10)",
                detail:
                    "Statement-by-scale tables, star ratings (up to 10), and 0-10 NPS bars pair row prompts with shared horizontal headers.",
            },
            {
                label: "Forward-Only Sections & Org File Uploads",
                detail:
                    "Branching jumps forward across Sections one page at a time, while Upload file (up to 10 files / 1 GB, org-only) carries no auto-graded quiz points.",
            },
        ],
        examghostUsage: {
            doubleClickNotes:
                "Double-click resolves Choice and plain Text items inside browser-rendered Microsoft Forms quizzes; Scan page & answer handles all questions visible in the current Section.",
            snapItNotes:
                "Press Alt+S on Math switch equations rendered visually, Likert matrix tables (preserving column labels above every row), Ranking lists, and embedded Teams Assignment iframes.",
            modeRecommendation:
                "Use Alt+3 Explain on Math keyboard expressions, multi-step Ranking sequences, and Practice mode study reviews; use Alt+2 Highlight or Alt+1 Quick for Choice blocks.",
        },
        verifiedLimitations: [
            "When a quiz enables Open with Windows 10 Take a Test app, it launches inside a locked Windows testing shell outside standard Chrome/Edge tabs where ExamGhost does not run.",
            "Ranking items must be dragged or moved with Microsoft Forms' arrow buttons manually, and Math keyboard symbols must be clicked using the Alt+3 expression.",
            "Multi-page forms using Sections and forward-only Branching load one Section at a time, so Scan page & answer covers only visible questions.",
            "Timed quizzes using Set time duration auto-submit when the clock expires, and Upload file prompts require your own documents; use ExamGhost strictly on unproctored Practice mode and study review.",
        ],
        faqs: [
            {
                q: "Does ExamGhost work when a Microsoft Forms quiz uses Windows 10 Take a Test?",
                a: "No. Opening a quiz in the Windows 10 Take a Test app runs inside an isolated testing shell outside standard browser tabs, so Chrome and Edge extensions do not run there.",
            },
            {
                q: "How do I solve Microsoft Forms Math switch and Ranking questions?",
                a: "Capture Math toggle equations or Ranking item lists with Alt+S in Explain mode (Alt+3). You then enter the symbols via Microsoft's math keyboard or click the up/down arrows to order the Ranking list.",
            },
            {
                q: "Why did Scan page & answer only solve part of my Microsoft Form?",
                a: "Microsoft Forms with multiple Sections or Add branching render one Section page at a time. Click Next to load the following Section, then scan or double-click again.",
            },
            {
                q: "Does ExamGhost work inside Microsoft Teams Assignments embedding a Microsoft Form?",
                a: "Yes in desktop Chromium browsers via Alt+S screenshot capture if Teams renders the form inside a nested frame, or directly via double-click when opened in a standalone forms.office.com tab.",
            },
            {
                q: "What is Microsoft Forms Practice mode?",
                a: "Practice mode is an instructor setting that lets students check answers immediately per question and review explanations while studying at their own pace.",
            },
        ],
        relatedSlugs: [
            "google-forms-quiz-solver",
            "google-classroom-quiz-solver",
            "canvas-lms-quiz-solver",
            "blackboard-quiz-solver",
            "moodle-quiz-solver",
        ],
    },
};
