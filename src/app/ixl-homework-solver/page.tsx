import LeanPlatform, { leanPlatformMetadata } from "@/components/platform/LeanPlatform";

export const metadata = leanPlatformMetadata("ixl-homework-solver");

export default function Page() {
    return <LeanPlatform slug="ixl-homework-solver" />;
}
