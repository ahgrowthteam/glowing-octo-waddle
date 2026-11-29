import type { ApExamConfig, ToolDefinition } from '@/data/tools';

const BASE = 'https://www.examghost.com';

function buildSiteIdentityNodes(): Record<string, unknown>[] {
    return [
        {
            '@type': 'WebSite',
            '@id': `${BASE}/#website`,
            url: BASE,
            name: 'ExamGhost',
            description:
                'An AI Chrome extension that answers quiz and homework questions on the page, with an explanation. Free plan available.',
            publisher: { '@id': `${BASE}/#organization` },
        },
        {
            '@type': 'Organization',
            '@id': `${BASE}/#organization`,
            name: 'ExamGhost',
            legalName: 'FoundryOne LLC',
            url: BASE,
            email: 'support@examghost.com',
            address: {
                '@type': 'PostalAddress',
                streetAddress: '1209 Mountain Road Pl NE, Ste N',
                addressLocality: 'Albuquerque',
                addressRegion: 'NM',
                postalCode: '87110',
                addressCountry: 'US',
            },
            logo: {
                '@type': 'ImageObject',
                url: `${BASE}/icon-512.png`,
                width: 512,
                height: 512,
            },
            contactPoint: {
                '@type': 'ContactPoint',
                email: 'support@examghost.com',
                contactType: 'customer support',
                availableLanguage: 'English',
            },
            sameAs: ['https://discord.gg/aCcsyKYJq4', 'https://www.youtube.com/@examghost'],
        },
    ];
}

export interface JsonLdFaqItem {
    q: string;
    a: string;
}

export interface ToolJsonLdInput {
    url: string;
    name: string;
    description: string;
    dateModified: string;
    featureList: string[];
    faqs: JsonLdFaqItem[];
    breadcrumbs: { name: string; url: string }[];
    howTo?: {
        name: string;
        description?: string;
        steps: { name: string; text: string }[];
    };
    mathSolver?: {
        mathExpressionInput: string;
        eduQuestionType: string[];
    };
}

export function buildToolsHubJsonLd(
    tools: ToolDefinition[],
    faqs?: JsonLdFaqItem[],
    lastModified = '2026-11-28',
    apExams: ApExamConfig[] = []
): Record<string, unknown> {
    const hubUrl = `${BASE}/tools`;
    const graph: Record<string, unknown>[] = [
        {
            '@type': 'CollectionPage',
            '@id': `${hubUrl}#webpage`,
            url: hubUrl,
            name: 'Free Student Tools: GPA, STEM & AI Helpers | ExamGhost',
            description:
                'Use 33 free student calculators, citation builders, Canvas utilities, 15 AP score estimators, and AI study helpers in your browser with no sign-up.',
            inLanguage: 'en-US',
            dateModified: lastModified,
            isPartOf: { '@id': `${BASE}/#website` },
            publisher: { '@id': `${BASE}/#organization` },
            breadcrumb: { '@id': `${hubUrl}#breadcrumb` },
            mainEntity: { '@id': `${hubUrl}#itemlist` },
            ...(apExams.length > 0 ? { hasPart: { '@id': `${hubUrl}#ap-exams` } } : {}),
            speakable: {
                '@type': 'SpeakableSpecification',
                cssSelector: ['h1', '.aeo-summary'],
            },
        },
        {
            '@type': 'ItemList',
            '@id': `${hubUrl}#itemlist`,
            name: 'ExamGhost Free Student Tools',
            numberOfItems: tools.length,
            itemListElement: tools.map((t, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: t.name,
                url: `${BASE}${t.href}`,
                description: t.tagline,
            })),
        },
        {
            '@type': 'BreadcrumbList',
            '@id': `${hubUrl}#breadcrumb`,
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
                { '@type': 'ListItem', position: 2, name: 'Free Tools', item: hubUrl },
            ],
        },
    ];

    if (apExams.length > 0) {
        graph.push({
            '@type': 'ItemList',
            '@id': `${hubUrl}#ap-exams`,
            name: '15 AP Exam Score Calculators',
            numberOfItems: apExams.length,
            itemListElement: apExams.map((exam, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: exam.name,
                url: `${BASE}/tools/ap-score-calculator/${exam.slug}`,
                description: `Estimate your 1-5 ${exam.shortName} exam score on the ${exam.compositeMax}-point composite scale.`,
            })),
        });
    }

    if (faqs && faqs.length > 0) {
        graph.push({
            '@type': 'FAQPage',
            '@id': `${hubUrl}#faq`,
            mainEntity: faqs.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
        });
    }

    graph.push(...buildSiteIdentityNodes());

    return {
        '@context': 'https://schema.org',
        '@graph': graph,
    };
}

export function buildToolPageJsonLd(input: ToolJsonLdInput): Record<string, unknown> {
    const { url, name, description, dateModified, featureList, faqs, breadcrumbs, howTo, mathSolver } = input;

    const graph: Record<string, unknown>[] = [
        {
            '@type': 'WebPage',
            '@id': `${url}#webpage`,
            url,
            name,
            description,
            inLanguage: 'en-US',
            dateModified,
            isPartOf: { '@id': `${BASE}/#website` },
            about: { '@id': `${url}#app` },
            breadcrumb: { '@id': `${url}#breadcrumb` },
            speakable: {
                '@type': 'SpeakableSpecification',
                cssSelector: ['h1', '.aeo-summary'],
            },
        },
        {
            '@type': 'WebApplication',
            '@id': `${url}#app`,
            name,
            url,
            description,
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'Any',
            browserRequirements: 'Requires JavaScript. Works in modern desktop and mobile browsers.',
            isAccessibleForFree: true,
            featureList,
            publisher: { '@id': `${BASE}/#organization` },
            offers: {
                '@type': 'Offer',
                name: 'Free Online Tool',
                price: '0',
                priceCurrency: 'USD',
                priceValidUntil: '2027-12-31',
                availability: 'https://schema.org/InStock',
                description:
                    'Free to use online without creating an account. ExamGhost Chrome extension includes 5 free solves/day, no credit card required.',
            },
        },
        {
            '@type': 'BreadcrumbList',
            '@id': `${url}#breadcrumb`,
            itemListElement: breadcrumbs.map((b, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: b.name,
                item: b.url,
            })),
        },
    ];

    if (faqs && faqs.length > 0) {
        graph.push({
            '@type': 'FAQPage',
            '@id': `${url}#faq`,
            mainEntity: faqs.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
        });
    }

    if (howTo && howTo.steps.length > 0) {
        graph.push({
            '@type': 'HowTo',
            '@id': `${url}#howto`,
            name: howTo.name,
            ...(howTo.description ? { description: howTo.description } : {}),
            step: howTo.steps.map((s, index) => ({
                '@type': 'HowToStep',
                position: index + 1,
                name: s.name,
                text: s.text,
            })),
        });
    }

    if (mathSolver) {
        graph.push({
            '@type': 'MathSolver',
            '@id': `${url}#mathsolver`,
            name,
            url,
            usageInfo: url,
            eduQuestionType: mathSolver.eduQuestionType,
            potentialAction: {
                '@type': 'SolveMathAction',
                target: url,
                mathExpressionInput: mathSolver.mathExpressionInput,
            },
        });
    }

    graph.push(...buildSiteIdentityNodes());

    return {
        '@context': 'https://schema.org',
        '@graph': graph,
    };
}
