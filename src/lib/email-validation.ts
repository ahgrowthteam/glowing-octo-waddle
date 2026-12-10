import { resolve4, resolveMx } from 'node:dns/promises';
import disposableDomains from 'disposable-email-domains';
import wildcardDomains from 'disposable-email-domains/wildcard.json';

const blocked = new Set<string>(disposableDomains);
const blockedWildcards = new Set<string>(wildcardDomains);

function isDisposable(domain: string) {
    if (blocked.has(domain)) return true;
    // Wildcard entries also block every subdomain.
    const parts = domain.split('.');
    return parts.some((_, i) => blockedWildcards.has(parts.slice(i).join('.')));
}

const NOT_FOUND = new Set(['ENOTFOUND', 'ENODATA']);

// These providers certainly receive mail, so skip the DNS lookup and answer faster.
const KNOWN_MAIL_DOMAINS = new Set([
    'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'yahoo.com',
    'ymail.com', 'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'zoho.com', 'gmx.com',
]);

async function canReceiveMail(domain: string) {
    if (KNOWN_MAIL_DOMAINS.has(domain)) return true;
    try {
        const records = await resolveMx(domain);
        // A single empty exchange is a "null MX": the domain explicitly accepts no mail.
        return records.some((r) => r.exchange && r.exchange !== '.');
    } catch (error) {
        const code = (error as NodeJS.ErrnoException).code ?? '';
        // A DNS outage must not block real users. The OTP still proves ownership.
        if (!NOT_FOUND.has(code)) return true;
        // Without an MX record, mail falls back to the A record.
        return resolve4(domain).then(
            () => true,
            (e: NodeJS.ErrnoException) => !NOT_FOUND.has(e.code ?? '')
        );
    }
}

/** Returns a user-facing reason to reject the address, or null if it looks usable. */
export async function getEmailRejection(email: string): Promise<string | null> {
    const domain = email.split('@')[1]?.trim().toLowerCase();
    if (!domain) return 'Enter a valid email address.';
    if (isDisposable(domain)) return 'Temporary email addresses are not allowed. Use your real email.';
    if (!(await canReceiveMail(domain))) return 'That email domain cannot receive mail. Check the spelling.';
    return null;
}
