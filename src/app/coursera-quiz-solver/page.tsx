import LeanPlatform, { leanPlatformMetadata } from "@/components/platform/LeanPlatform";

export const metadata = leanPlatformMetadata("coursera-quiz-solver");

export default function Page() {
    return <LeanPlatform slug="coursera-quiz-solver" />;
}
