import type { PlatformEditorialEntry } from "./platform-editorial-types";
import { PLATFORM_EDITORIAL_BATCH_1 } from "./platform-editorial-batch1";
import { PLATFORM_EDITORIAL_BATCH_2 } from "./platform-editorial-batch2";
import { PLATFORM_EDITORIAL_BATCH_3 } from "./platform-editorial-batch3";

export type {
    PlatformEditorialEntry,
    PlatformExamghostUsage,
    PlatformFaq,
    PlatformQuestionFormat,
} from "./platform-editorial-types";

export const PLATFORM_EDITORIAL: Record<string, PlatformEditorialEntry> = {
    ...PLATFORM_EDITORIAL_BATCH_1,
    ...PLATFORM_EDITORIAL_BATCH_2,
    ...PLATFORM_EDITORIAL_BATCH_3,
};

export function platformEditorialFor(slug: string): PlatformEditorialEntry | undefined {
    return PLATFORM_EDITORIAL[slug];
}
