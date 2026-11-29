import LeanPlatform, { leanPlatformMetadata } from "@/components/platform/LeanPlatform";

export const metadata = leanPlatformMetadata("edpuzzle-homework-helper");

export default function Page() {
    return <LeanPlatform slug="edpuzzle-homework-helper" />;
}
