import LeanPlatform, { leanPlatformMetadata } from "@/components/platform/LeanPlatform";

export const metadata = leanPlatformMetadata("wayground-quizizz-solver");

export default function Page() {
    return <LeanPlatform slug="wayground-quizizz-solver" />;
}
