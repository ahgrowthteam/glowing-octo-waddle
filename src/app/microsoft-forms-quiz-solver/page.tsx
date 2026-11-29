import LeanPlatform, { leanPlatformMetadata } from "@/components/platform/LeanPlatform";

export const metadata = leanPlatformMetadata("microsoft-forms-quiz-solver");

export default function Page() {
    return <LeanPlatform slug="microsoft-forms-quiz-solver" />;
}
