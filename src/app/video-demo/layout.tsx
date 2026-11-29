import type { Metadata } from "next";

const URL = "https://www.examghost.com/video-demo";
const TITLE = "Watch ExamGhost Demos | AI Quiz Solver Chrome Extension";
const DESCRIPTION = "Watch ExamGhost solve quiz questions on the page, and jump to the guide for your platform: Canvas, Blackboard, Moodle, D2L and more.";

export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: URL },
    robots: { index: false, follow: true },
    openGraph: {
        type: "website",
        locale: "en_US",
        title: TITLE,
        description: DESCRIPTION,
        url: URL,
        siteName: "ExamGhost",
        images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "ExamGhost demos" }],
    },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og-image.jpg"] },
};

export default function VideoDemoLayout({ children }: { children: React.ReactNode }) {
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebPage",
                "@id": `${URL}#webpage`,
                url: URL,
                name: TITLE,
                description: DESCRIPTION,
                inLanguage: "en-US",
                dateModified: "2026-11-28",
                isPartOf: { "@id": "https://www.examghost.com/#website" },
                breadcrumb: { "@id": `${URL}#breadcrumb` },
                speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".aeo-summary"] },
            },
            {
                "@type": "BreadcrumbList",
                "@id": `${URL}#breadcrumb`,
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.examghost.com" },
                    { "@type": "ListItem", position: 2, name: "Video Demo", item: URL },
                ],
            },
        ],
    };

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            {children}
        </>
    );
}
