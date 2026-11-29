import LeanPlatform, { leanPlatformMetadata } from "@/components/platform/LeanPlatform";

export const metadata = leanPlatformMetadata("apex-learning-quiz-solver");

export default function Page() {
    return <LeanPlatform slug="apex-learning-quiz-solver" />;
}
