import type { PlatformFactEntry } from "./platform-editorial-types";
import { PLATFORM_FACTS_BATCH_1 } from "./platform-facts-batch1";
import { PLATFORM_FACTS_BATCH_2 } from "./platform-facts-batch2";
import { PLATFORM_FACTS_BATCH_3 } from "./platform-facts-batch3";

export type { PlatformFactEntry } from "./platform-editorial-types";

export const PLATFORM_FACTS: Record<string, PlatformFactEntry> = {
    ...PLATFORM_FACTS_BATCH_1,
    ...PLATFORM_FACTS_BATCH_2,
    ...PLATFORM_FACTS_BATCH_3,
};

export function platformFactsFor(slug: string): PlatformFactEntry | undefined {
    return PLATFORM_FACTS[slug];
}

export function allPlatformFacts(): PlatformFactEntry[] {
    return Object.values(PLATFORM_FACTS).sort((a, b) => a.name.localeCompare(b.name));
}
