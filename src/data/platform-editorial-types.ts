export interface PlatformFactEntry {
    slug: string;
    name: string;
    officialDocsUrls: string[];
    lastChecked: string; // ISO date, e.g. "2026-11-27"
    verified: boolean;
    confidence: "high" | "medium";
    indexable: boolean;
    indexationReason: string;
    searchDemandNote: string;
    notes: string;
}

export interface PlatformQuestionFormat {
    label: string;
    detail: string;
}

export interface PlatformExamghostUsage {
    doubleClickNotes: string;
    snapItNotes: string;
    modeRecommendation: string;
}

export interface PlatformFaq {
    q: string;
    a: string;
}

export interface PlatformEditorialEntry {
    slug: string;
    metaTitle: string; // <= 60 chars
    h1: string;
    metaDescription: string; // 130-160 chars
    breadcrumbLabel: string; // accurate noun, e.g. "Canvas Quiz Solver" or "WileyPlus Homework & Quiz Helper"
    heroSubtitle: string;
    aeoSummary: string; // 45-65 words, direct factual answer
    workflowHeading: string;
    workflowParagraphs: string[]; // 2-3 concrete paragraphs grounded in primary-source docs
    questionFormats: PlatformQuestionFormat[]; // 3-5 real platform-specific formats
    examghostUsage: PlatformExamghostUsage;
    verifiedLimitations: string[]; // 3-4 honest scope/limitation bullets
    faqs: PlatformFaq[]; // 4-5 bespoke platform-specific Q&As
    relatedSlugs: string[]; // 4-6 indexable contextual peer slugs
}
