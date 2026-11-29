import type { Metadata } from 'next';

const BASE_URL = 'https://www.examghost.com';
const BRAND_SUFFIX = ' | ExamGhost';

export interface BuildToolMetadataOptions {
    /** 50-60 chars including " | ExamGhost" (appended automatically if omitted). */
    title: string;
    /** 140-160 chars meta description (no em dashes). */
    description: string;
    /** Canonical route path starting with "/" (e.g. "/tools" or "/tools/gpa-calculator"). */
    path: `/${string}`;
    /** Optional keyword list (pass tool.keywords / exam.keywords). */
    keywords?: string[];
    /** Optional Open Graph image alt text; defaults to resolved full title. */
    ogAlt?: string;
}

export const TOOL_PLATFORM_LINK_LABELS: Record<string, string> = {
    '/canvas-lms-quiz-solver': 'Canvas LMS study guide',
    '/blackboard-quiz-solver': 'Blackboard study guide',
    '/moodle-quiz-solver': 'Moodle study guide',
    '/d2l-brightspace-quiz-solver': 'D2L Brightspace study guide',
    '/schoology-quiz-solver': 'Schoology study guide',
    '/google-classroom-quiz-solver': 'Google Classroom guide',
    '/gradescope-exam-solver': 'Gradescope guide',
    '/pearson-mylab-mastering-solver': 'Pearson MyLab & Mastering',
    '/cengage-mindtap-webassign-solver': 'Cengage MindTap & WebAssign',
    '/mcgraw-hill-connect-aleks-solver': 'McGraw Hill Connect & ALEKS',
    '/deltamath-homework-solver': 'DeltaMath study guide',
    '/webwork-math-solver': 'WeBWorK math guide',
    '/wileyplus-quiz-solver': 'WileyPLUS guide',
    '/zybooks-homework-solver': 'zyBooks guide',
    '/khan-academy-homework-solver': 'Khan Academy study guide',
    '/apex-learning-quiz-solver': 'Apex Learning study guide',
    '/coursera-quiz-solver': 'Coursera guide',
    '/ixl-homework-solver': 'IXL guide',
    '/wayground-quizizz-solver': 'Wayground / Quizizz guide',
    '/canvas-quiz-solver-free-demo': 'Try free Canvas demo',
    '/blog/canvas-quiz-log-explained-what-professors-see': 'Canvas Quiz Log Explained',
    '/blog/does-canvas-detect-extensions-2026': 'Does Canvas Detect Extensions?',
    '/gauth-vs-examghost': 'Gauth vs ExamGhost',
    '/solvely-vs-examghost': 'Solvely vs ExamGhost',
    '/knowt-vs-examghost': 'Knowt vs ExamGhost',
    '/features': 'All ExamGhost features',
    '/compare': 'Compare study tools',
};

export function buildToolMetadata({
    title,
    description,
    path,
    keywords,
    ogAlt,
}: BuildToolMetadataOptions): Metadata {
    const baseTitle = title.trim().replace(/\s*\|\s*ExamGhost$/i, '').trim();
    const fullTitle = `${baseTitle}${BRAND_SUFFIX}`;
    const cleanDescription = description.trim();
    const canonicalUrl = `${BASE_URL}${path}`;

    if (fullTitle.length < 50 || fullTitle.length > 60) {
        throw new Error(
            `[buildToolMetadata] "${path}" title must be 50-60 chars (got ${fullTitle.length}): "${fullTitle}"`
        );
    }
    if (fullTitle.includes('—')) {
        throw new Error(
            `[buildToolMetadata] "${path}" title must not contain em dash (—): "${fullTitle}"`
        );
    }
    if (cleanDescription.length < 140 || cleanDescription.length > 160) {
        throw new Error(
            `[buildToolMetadata] "${path}" description must be 140-160 chars (got ${cleanDescription.length}): "${cleanDescription}"`
        );
    }
    if (cleanDescription.includes('—')) {
        throw new Error(
            `[buildToolMetadata] "${path}" description must not contain em dash (—): "${cleanDescription}"`
        );
    }

    const cleanKeywords = keywords?.map((k) => k.trim()).filter(Boolean);

    return {
        title: { absolute: fullTitle },
        description: cleanDescription,
        ...(cleanKeywords && cleanKeywords.length > 0 ? { keywords: cleanKeywords } : {}),
        alternates: {
            canonical: canonicalUrl,
            types: {
                'text/markdown': [
                    { url: `${BASE_URL}/llms.txt`, title: 'ExamGhost LLM Summary' },
                    { url: `${BASE_URL}/llms-full.txt`, title: 'ExamGhost Full LLM Dossier' },
                    { url: `${BASE_URL}/pricing.md`, title: 'ExamGhost Pricing & Plans' },
                ],
            },
        },
        openGraph: {
            type: 'website',
            locale: 'en_US',
            url: canonicalUrl,
            siteName: 'ExamGhost',
            title: fullTitle,
            description: cleanDescription,
            images: [
                {
                    url: '/og-image.jpg',
                    width: 1200,
                    height: 630,
                    alt: ogAlt ?? fullTitle,
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title: fullTitle,
            description: cleanDescription,
            images: ['/og-image.jpg'],
            creator: '@examghost',
        },
    };
}
