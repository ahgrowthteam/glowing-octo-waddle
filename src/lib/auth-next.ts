/**
 * Where to go after signing in. Only the extension connect page is accepted, so a crafted link
 * can't send someone to another site.
 */
export function safeNextPath(value: unknown): string | undefined {
    return typeof value === 'string' && value.startsWith('/extension/connect?') ? value : undefined;
}

export function authHref(path: '/sign-in' | '/sign-up', next: string | undefined): string {
    return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}
