import LeanPlatform, { leanPlatformMetadata } from "@/components/platform/LeanPlatform";

export const metadata = leanPlatformMetadata("khan-academy-homework-solver");

export default function Page() {
    return <LeanPlatform slug="khan-academy-homework-solver" />;
}
