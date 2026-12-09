/** Micro-dollars (1_000_000 = $1) as text. Small amounts keep more digits so they do not show as $0.00. */
export function formatUsd(micros: number): string {
    const dollars = micros / 1_000_000;
    return `$${dollars.toFixed(dollars < 1 ? 4 : 2)}`;
}

export function formatTokens(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
}
