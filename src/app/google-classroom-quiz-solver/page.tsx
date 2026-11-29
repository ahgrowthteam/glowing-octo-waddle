import LeanPlatform, { leanPlatformMetadata } from "@/components/platform/LeanPlatform";

export const metadata = leanPlatformMetadata("google-classroom-quiz-solver");

export default function Page() {
    return <LeanPlatform slug="google-classroom-quiz-solver" />;
}
