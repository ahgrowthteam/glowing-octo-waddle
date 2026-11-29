import type { PlatformFactEntry } from "./platform-editorial-types";

export const PLATFORM_FACTS_BATCH_3: Record<string, PlatformFactEntry> = {
    "ixl-homework-solver": {
        slug: "ixl-homework-solver",
        name: "IXL",
        officialDocsUrls: [
            "https://www.ixl.com/help-center/article/1272663/how_does_the_smartscore_work",
            "https://www.ixl.com/help-center/article/1412270/what_is_the_challenge_zone",
            "https://www.ixl.com/materials/SmartScore_Guide.pdf",
            "https://www.ixl.com/help-center/article/1318660/how_do_i_include_fractions__exponents__and_special_characters_in_my_answer",
        ],
        lastChecked: "2026-11-28",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Very high US search demand and distinct SmartScore (0-100), Challenge Zone (90-99) penalty math, Symbol Pad, and Flex/LevelUp Diagnostic mechanics.",
        searchDemandNote:
            "US demand: 'ixl answers' (110,000/mo, KD 12, $2.83 CPC), 'ixl solver' (590/mo, KD 0, $2.50 CPC).",
        notes:
            "IXL measures skill mastery using SmartScore (0-100, non-percentage: 80 Proficient, 90 Excellence/Challenge Zone, 100 Mastery). In the Challenge Zone (90-99), correct answers add 1-2 points while wrong answers deduct 3-8 points and reveal a step-by-step explanation. Question types include clickable multiple choice, multi-select, blue-box Symbol Pad fraction/exponent inputs, interactive coordinate graphing and number lines, drag-and-drop sorting, ELA passage highlighting, and sequential multi-part yellow-dot items. Unsigned previews hit a 10-question daily cap, and LevelUp Diagnostics enforce 3- to 5-minute per-question timers.",
    },
    "wayground-quizizz-solver": {
        slug: "wayground-quizizz-solver",
        name: "Wayground (Quizizz)",
        officialDocsUrls: [
            "https://help.wayground.com/support/solutions/articles/158000403867-quizizz-is-now-wayground-what-s-changing-and-what-s-not",
            "https://help.wayground.com/support/solutions/articles/158000411419-question-types-explained",
            "https://help.wayground.com/support/solutions/articles/158000404919-async-homework-session-modes-on-wayground",
            "https://help.wayground.com/support/solutions/articles/158000404918-live-session-modes-on-wayground",
        ],
        lastChecked: "2026-11-28",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "High dual-brand US search demand following the mid-2025 Quizizz-to-Wayground rebrand and rich 19+ question-type / Student-Paced / Async workflow.",
        searchDemandNote:
            "US demand: 'wayground quiz' (12,100/mo, KD 16), 'wayground answers' (390/mo, KD 4), 'wayground ai' (320/mo, KD 16), 'quizizz answers' (720/mo, KD 6), 'quizizz ai' (390/mo, KD 14), 'quizizz solver' (110/mo, KD 4).",
        notes:
            "Quizizz rebranded to Wayground (wayground.com; legacy quizizz.com and joinmyquiz.com links redirect automatically). Live modes split between Teacher-Led (including physical Paper Mode QR cards) and Student-Paced (Classic, Mastery Peak, Test Mode, Team Mode). Async homework runs in Practice Mode, Accuracy Mode, or Testing Mode (with configurable Universal Tools such as Desmos calculators, Line Reader, and Answer Eliminator, plus optional Anti-cheating Monitor). Auto-graded and interactive formats cover MCQ, partial-credit Multi-Select, Fill in the Blanks (text, dropdown, separate letter boxes, and f(x) math), Math Response with Mathematical Equivalence, Graphing, Match, Reorder, Categorize, Hot Text, Hotspot, Labeling, Draw, Open-Ended (1,000-char cap), Audio/Video Response, and Interactive Video checkpoints.",
    },
    "khan-academy-homework-solver": {
        slug: "khan-academy-homework-solver",
        name: "Khan Academy",
        officialDocsUrls: [
            "https://support.khanacademy.org/hc/en-us/articles/115002552631-What-are-Course-and-Unit-Mastery",
            "https://support.khanacademy.org/hc/en-us/articles/5548760867853--How-do-Khan-Academy-s-Mastery-levels-work",
            "https://support.khanacademy.org/hc/en-us/articles/26236154715789-Update-Navigate-Questions-at-Your-Own-Pace-with-the-Skip-Button",
            "https://support.khanacademy.org/hc/en-us/articles/202896260-How-do-I-enter-math-symbols-in-an-exercise",
        ],
        lastChecked: "2026-11-28",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Strong US study demand and unique 5-tier Mastery progression, Perseus/Mafs widgets, PEMDAS expression parsing, Bonus questions, and non-restartable Course Challenges.",
        searchDemandNote:
            "US demand: 'khan academy answers' (2,900/mo, KD 7), 'khan academy ai' (1,000/mo, KD 42), 'khan academy solver' (50/mo, KD 0).",
        notes:
            "Khan Academy tracks skills across five levels (Not Started, Attempted, Familiar, Proficient, Mastered). Practice Exercises (4-7 questions) offer upfront hints (counting the item wrong for mastery), a Bonus question for a single miss, and Start Over after 2 misses/skips. Quizzes (>=5 Qs), Unit Tests (>=9 Qs), Mastery Challenges (6 Qs, 12h cooldown), and Course Challenges (30 Qs, no restart) withhold upfront hints unless you click Skip (next to Check) or miss an item. Open-source Perseus widgets include radio MCQ/multi-select, expression/numeric-input with strict PEMDAS and bracket validation, React Mafs interactive graphs, number lines, dropdown, orderer, matcher, sorter, categorizer, and embedded Desmos calculators.",
    },
    "apex-learning-quiz-solver": {
        slug: "apex-learning-quiz-solver",
        name: "Apex Learning",
        officialDocsUrls: [
            "https://cdn.apexlearning.com/documents/gsg/gsg_teacher_courses.pdf",
            "https://cdn.apexlearning.com/documents/gsg/gsg_student_courses.pdf",
            "https://cdn.apexlearning.com/documents/Best-Practices_Academic_Integrity.pdf",
            "https://www.edmentum.com/articles/15-technology-enhanced-item-types-promote-critical-thinking/",
        ],
        lastChecked: "2026-11-28",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Solid US search demand and distinct Apex Courses (apexvs.com) / Edmentum Courseware Study/Checkup/Practice/Quiz/CST/TST hierarchy, TEIs, and copy-paste/proctoring boundaries.",
        searchDemandNote: "US demand: 'apex learning answers' (1,600/mo, KD 0).",
        notes:
            "Apex Courses (now united with Edmentum Courseware; accessed via apexvs.com My Dashboard) organize units into Study, Study Sheet (answers appear on the final Study page), Checkup, Practice, Quiz (computer-scored), Diagnostic, CST (Computer-Scored Test), TST (Teacher-Scored Test), Exam, and Final Exam (Tutorials use Learn It, Try It, Review It, Test It, Pretest, Posttest). Mastery-Based Learning typically enforces a 70% pass score and 2 attempts. Summative CSTs, TSTs, Exams, and Pretests can enforce teacher locks, Auto-Proctoring (30-min inactivity lock), Closed-Book navigation, and Disabled Copy/Paste. Question types span randomized MCQ/multi-response plus Edmentum TEIs (Fill in the Blank, Cloze dropdowns, Equation, Hot Spot, Hot Text, Matched Pairs, Graphic Gap Match, Sequence, Graphing, Number Line, Constructed Response).",
    },
    "edpuzzle-homework-helper": {
        slug: "edpuzzle-homework-helper",
        name: "Edpuzzle",
        officialDocsUrls: [
            "https://support.edpuzzle.com/hc/en-us/articles/360007501671-What-types-of-questions-can-I-add",
            "https://support.edpuzzle.com/hc/en-us/articles/360007745911-How-can-I-hold-my-students-accountable",
            "https://support.edpuzzle.com/hc/en-us/articles/12883625699981-Can-I-allow-multiple-attempts",
            "https://support.edpuzzle.com/hc/en-us/articles/360009934172-How-do-I-add-rich-text-links-images-and-formulas-to-questions-and-notes",
        ],
        lastChecked: "2026-11-28",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Strong US search demand with low competition and unique paused-video checkpoint mechanics (Prevent Skipping, Automatic Video Pause, Retry, f(x) LaTeX, audio answers).",
        searchDemandNote:
            "US demand: 'edpuzzle answers' (1,300/mo, KD 4), 'edpuzzle solver' (320/mo, KD 2), 'edpuzzle chrome extension' (90/mo), 'edpuzzle ai' (50/mo).",
        notes:
            "Edpuzzle pauses embedded video lessons at teacher-configured timestamps to display Multiple-choice (single, T/F, multi-answer), Open-ended (text or Answer with audio), Notes, Polls, or Reflection checkpoints. Questions support rich text, links, up to 4 images/GIFs, and an f(x) LaTeX formula editor, and often reference visuals shown on the paused video frame. Prevent Skipping blocks forward scrubbing while permitting backward rewatch; Automatic Video Pause halts playback on browser tab switches. Multiple Attempts adds a Retry button for MCQs and ungraded open-ended questions before final Submit (unavailable for open-ended-only or zero-question videos).",
    },
    "coursera-quiz-solver": {
        slug: "coursera-quiz-solver",
        name: "Coursera",
        officialDocsUrls: [
            "https://www.coursera.support/s/learner-help-center-quizzes-assignments",
            "https://www.coursera.support/s/article/learner-000001563",
            "https://www.coursera.support/s/article/learner-000001576",
            "https://www.coursera.support/s/article/learner-000002188",
            "https://www.coursera.support/s/article/learner-000001212",
        ],
        lastChecked: "2026-11-28",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Substantial US search demand and distinct Practice vs. Graded cooldown mechanics (3 attempts/8h or 24h), Math syntax (*, sqrt(), Preview Answer), Peer-graded rubrics, and Coursera Labs.",
        searchDemandNote:
            "US demand: 'coursera ai' (1,000/mo, KD 58), 'coursera quiz answers' (720/mo, KD 0), 'coursera answers' (320/mo, KD 0).",
        notes:
            "Coursera separates Practice Quizzes (ungraded, unlimited tries), Graded Quizzes (auto-graded for Course Certificates; commonly 3 attempts per 8 hours or 24h cooldown, highest score saved, stricter caps on degree/private courses), Peer-Graded Assignments (My submission tab, rubric review, peer-grading requirement, resubmission re-entering queue), and Coursera Labs (cloud Jupyter Notebooks, RStudio, and VS Code). Question types include single/multi-select MCQ, Drop-down menus, Short Answer, and Math Assignments requiring explicit multiplication (3*x), sqrt(), cos(), ln(), constants (E, EulerGamma, GoldenRatio), and Preview Answer checks.",
    },
    "google-classroom-quiz-solver": {
        slug: "google-classroom-quiz-solver",
        name: "Google Classroom",
        officialDocsUrls: [
            "https://support.google.com/edu/classroom/answer/9095575?hl=en",
            "https://support.google.com/edu/classroom/answer/6020293?hl=en",
            "https://support.google.com/edu/classroom/answer/6020285?hl=en",
            "https://support.google.com/edu/classroom/answer/9335069?hl=en",
        ],
        lastChecked: "2026-11-28",
        verified: true,
        confidence: "high",
        indexable: true,
        indexationReason:
            "Real US search demand, resolves existing internal site mentions, and differentiates cleanly from /google-forms-quiz-solver by owning Classwork Question posts, Docs/Slides/Rubrics, and Chromebook Locked mode boundaries.",
        searchDemandNote:
            "US demand: 'google classroom ai' (320/mo, KD 54), 'google classroom quiz' (170/mo, KD 13), 'google classroom answers' (70/mo).",
        notes:
            "Google Classroom (classroom.google.com) serves as the Classwork hub rather than a standalone multi-question form builder. Classwork distributes standalone Question posts (Short answer with no character limit and optional peer replies/edits, or Multiple choice with optional class summary), Assignments (attached Google Docs, Slides, Sheets, Drawings, or recordings evaluated with Rubrics up to 50 criteria and 10 levels, submitted via Turn in / Mark as Done / Unsubmit), and Quiz assignments (which attach a Google Forms Blank Quiz with optional Grade importing and Locked mode on school-managed Chromebooks Chrome OS 75+, restricting unmanaged browsers, extra tabs, screenshots, and copy/paste).",
    },
    "microsoft-forms-quiz-solver": {
        slug: "microsoft-forms-quiz-solver",
        name: "Microsoft Forms",
        officialDocsUrls: [
            "https://support.microsoft.com/en-us/forms/create-a-quiz-with-microsoft-forms",
            "https://support.microsoft.com/en-us/forms/create-a-math-quiz-in-microsoft-forms",
            "https://support.microsoft.com/en-us/forms/adjust-your-form-or-quiz-settings-in-microsoft-forms",
            "https://support.microsoft.com/en-us/forms/branch-your-form-or-quiz-using-microsoft-forms",
            "https://support.microsoft.com/en-us/forms/add-questions-that-allow-for-file-uploads-in-microsoft-forms",
        ],
        lastChecked: "2026-11-28",
        verified: true,
        confidence: "high",
        indexable: false,
        indexationReason:
            "Kept noindex, follow despite verified browser support and distinct Microsoft Forms features (Math switch, Ranking, Likert, NPS, Practice mode, Windows 10 Take a Test) because US solver demand is ~10/mo, the 'microsoft forms ai' SERP focuses on Copilot form creation, and general browser form solving overlaps with /google-forms-quiz-solver.",
        searchDemandNote:
            "US demand: 'microsoft forms quiz' (880/mo, KD 20, creator intent), 'microsoft forms answers' (10/mo, KD 73), 'microsoft forms solver' (10/mo), 'microsoft forms ai' (10/mo, Copilot creation SERP).",
        notes:
            "Microsoft Forms (forms.office.com / forms.microsoft.com, also embedded in Teams Assignments) distinguishes New Form from New Quiz with answer keys, Practice mode (self-paced immediate checking), Show results automatically, Set time duration (auto-submit on timeout), Shuffle questions (disabled with Sections), and Open with Windows 10 Take a Test app (locked shell where browser extensions do not run). Question types include Choice (up to 200 options), Text with an optional Math equation keyboard switch, Ranking (drag or arrow reorder), Likert matrices, Rating, Net Promoter Score (0-10), Date, Upload file (org-only, max 10 files / 1GB, non-auto-graded), and forward-only Section branching.",
    },
};
