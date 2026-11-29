export type CitationSourceType = 'book' | 'journal' | 'website' | 'chapter' | 'conference';

export type CitationStyleId = 'chicago-notes' | 'chicago-author-date' | 'asa' | 'bibtex' | 'ieee';

export interface CitationAuthor {
    firstName: string;
    middleName?: string;
    lastName: string;
    suffix?: string;
}

export interface CitationSource {
    id?: string;
    sourceType: CitationSourceType;

    // Authorship
    authors: CitationAuthor[];
    isCorporateAuthor?: boolean;
    corporateAuthor?: string;
    editors?: CitationAuthor[];

    // Core Titles
    title: string;
    containerTitle?: string;
    chapterTitle?: string;

    // Publication & Periodical Details
    volume?: string;
    issue?: string;
    pages?: string;
    year?: string;
    month?: string;
    day?: string;
    publisher?: string;
    city?: string;
    edition?: string;

    // Conference-Specific
    conferenceName?: string;
    conferenceLocation?: string;

    // Identifiers & Retrieval
    doi?: string;
    url?: string;
    isbn?: string;
    accessDate?: string;
    citeKeyOverride?: string;
    pinpointPage?: string;
}

export interface CitationSegment {
    text: string;
    italic?: boolean;
}

export interface FormattedText {
    plain: string;
    segments: CitationSegment[];
    markdown: string;
}

export interface ChicagoFormattedResult {
    mode: 'notes-bibliography' | 'author-date';
    bibliography: FormattedText;
    fullNote: FormattedText;
    shortNote: FormattedText;
    inText: FormattedText;
}

export interface AsaFormattedResult {
    reference: FormattedText;
    inTextFirst: FormattedText;
    inTextSubsequent: FormattedText;
}

export type BibtexEntryType = 'article' | 'book' | 'inproceedings' | 'incollection' | 'misc';

export interface BibtexFormatOptions {
    usedKeys?: Set<string>;
    entryTypeOverride?: BibtexEntryType;
    preserveAcronyms?: boolean;
}

export interface BibtexFormattedResult {
    entryType: BibtexEntryType;
    citeKey: string;
    bibtex: string;
    warnings: string[];
}

export interface BibtexLibraryResult {
    bibtex: string;
    entries: BibtexFormattedResult[];
    filename: string;
}

export interface IeeeFormattedResult {
    index: number;
    reference: FormattedText;
    referenceBody: FormattedText;
    inTextSingle: string;
    inTextRangeHint: string;
}

export interface ParsedDoi {
    valid: boolean;
    doi: string | null;
    canonicalUrl: string | null;
    prefix: string | null;
    suffix: string | null;
    publisherHint: string | null;
    sourceTypeHint: CitationSourceType | null;
    error?: string;
}

export interface ParsedIsbn {
    valid: boolean;
    format: 'ISBN-10' | 'ISBN-13' | null;
    cleaned: string | null;
    isbn10: string | null;
    isbn13: string | null;
    formatted13: string | null;
    languageGroupHint: string | null;
    error?: string;
}

export interface ParsedUrl {
    valid: boolean;
    cleanUrl: string | null;
    hostname: string | null;
    siteNameGuess: string | null;
    isDoiUrl: boolean;
    extractedDoi: string | null;
    todayIso: string;
    error?: string;
}

export interface QuickIdentifierResult {
    kind: 'doi' | 'isbn' | 'url' | 'invalid';
    valid: boolean;
    message: string;
    patch: Partial<CitationSource>;
    doiInfo?: ParsedDoi;
    isbnInfo?: ParsedIsbn;
    urlInfo?: ParsedUrl;
}

export interface NormalizedDateParts {
    year: string;
    monthNumber: number | null;
    fullMonth: string;
    ieeeMonth: string;
    bibtexMonth: string;
    day: string;
}

export interface CitationPreset {
    id: string;
    label: string;
    description: string;
    recommendedFor: ('chicago' | 'asa' | 'bibtex' | 'ieee')[];
    source: CitationSource;
}

// ---------------------------------------------------------------------------
// Static Prefix & Domain Knowledge Maps (100% offline, deterministic)
// ---------------------------------------------------------------------------

const DOI_PREFIX_MAP: Record<string, { publisher: string; sourceType?: CitationSourceType }> = {
    '10.1001': { publisher: 'American Medical Association (JAMA)', sourceType: 'journal' },
    '10.1002': { publisher: 'Wiley', sourceType: 'journal' },
    '10.1007': { publisher: 'Springer Nature', sourceType: 'journal' },
    '10.1016': { publisher: 'Elsevier', sourceType: 'journal' },
    '10.1017': { publisher: 'Cambridge University Press', sourceType: 'journal' },
    '10.1037': { publisher: 'American Psychological Association', sourceType: 'journal' },
    '10.1038': { publisher: 'Nature Portfolio', sourceType: 'journal' },
    '10.1056': { publisher: 'New England Journal of Medicine', sourceType: 'journal' },
    '10.1080': { publisher: 'Taylor & Francis', sourceType: 'journal' },
    '10.1086': { publisher: 'University of Chicago Press', sourceType: 'journal' },
    '10.1093': { publisher: 'Oxford University Press', sourceType: 'journal' },
    '10.1109': { publisher: 'IEEE', sourceType: 'journal' },
    '10.1111': { publisher: 'Wiley-Blackwell', sourceType: 'journal' },
    '10.1126': { publisher: 'AAAS (Science)', sourceType: 'journal' },
    '10.1145': { publisher: 'ACM', sourceType: 'conference' },
    '10.1177': { publisher: 'SAGE Publications', sourceType: 'journal' },
    '10.1257': { publisher: 'American Economic Association', sourceType: 'journal' },
    '10.1371': { publisher: 'PLOS', sourceType: 'journal' },
    '10.1515': { publisher: 'De Gruyter', sourceType: 'book' },
    '10.2307': { publisher: 'JSTOR', sourceType: 'journal' },
    '10.3389': { publisher: 'Frontiers', sourceType: 'journal' },
    '10.3390': { publisher: 'MDPI', sourceType: 'journal' },
    '10.48550': { publisher: 'arXiv', sourceType: 'journal' },
    '10.7551': { publisher: 'MIT Press', sourceType: 'book' },
};

const KNOWN_SITE_NAMES: Record<string, string> = {
    'arxiv.org': 'arXiv',
    'asanet.org': 'American Sociological Association',
    'bbc.com': 'BBC News',
    'cdc.gov': 'Centers for Disease Control and Prevention',
    'chicagomanualofstyle.org': 'The Chicago Manual of Style',
    'dl.acm.org': 'ACM Digital Library',
    'github.com': 'GitHub',
    'harvard.edu': 'Harvard University',
    'ieee.org': 'IEEE',
    'ieeexplore.ieee.org': 'IEEE Xplore',
    'jstor.org': 'JSTOR',
    'loc.gov': 'Library of Congress',
    'mit.edu': 'MIT',
    'nasa.gov': 'NASA',
    'nature.com': 'Nature',
    'ncbi.nlm.nih.gov': 'National Library of Medicine',
    'nist.gov': 'National Institute of Standards and Technology',
    'nih.gov': 'National Institutes of Health',
    'nytimes.com': 'The New York Times',
    'pewresearch.org': 'Pew Research Center',
    'plos.org': 'PLOS',
    'pubmed.ncbi.nlm.nih.gov': 'PubMed',
    'purdue.edu': 'Purdue University',
    'sciencedirect.com': 'ScienceDirect',
    'springer.com': 'Springer',
    'stanford.edu': 'Stanford University',
    'un.org': 'United Nations',
    'who.int': 'World Health Organization',
    'wikipedia.org': 'Wikipedia',
    'en.wikipedia.org': 'Wikipedia',
};

const ISBN_LANGUAGE_GROUPS: Record<string, string> = {
    '0': 'English-language publishing group',
    '1': 'English-language publishing group',
    '2': 'French-language publishing group',
    '3': 'German-language publishing group',
    '4': 'Japanese-language publishing group',
    '5': 'Russian-language publishing group',
    '7': 'Chinese-language publishing group',
    '84': 'Spanish-language publishing group',
    '88': 'Italian-language publishing group',
    '90': 'Dutch-language publishing group',
};

const TRACKING_QUERY_PARAMS = new Set([
    'fbclid',
    'gclid',
    'dclid',
    'msclkid',
    'mc_cid',
    'mc_eid',
    'igshid',
    'ref',
    'ref_src',
    'source',
    'si',
]);

// ---------------------------------------------------------------------------
// Date & Month Helpers
// ---------------------------------------------------------------------------

interface MonthMeta {
    num: number;
    full: string;
    ieee: string;
    bibtex: string;
}

const MONTHS: MonthMeta[] = [
    { num: 1, full: 'January', ieee: 'Jan.', bibtex: 'jan' },
    { num: 2, full: 'February', ieee: 'Feb.', bibtex: 'feb' },
    { num: 3, full: 'March', ieee: 'Mar.', bibtex: 'mar' },
    { num: 4, full: 'April', ieee: 'Apr.', bibtex: 'apr' },
    { num: 5, full: 'May', ieee: 'May', bibtex: 'may' },
    { num: 6, full: 'June', ieee: 'June', bibtex: 'jun' },
    { num: 7, full: 'July', ieee: 'July', bibtex: 'jul' },
    { num: 8, full: 'August', ieee: 'Aug.', bibtex: 'aug' },
    { num: 9, full: 'September', ieee: 'Sept.', bibtex: 'sep' },
    { num: 10, full: 'October', ieee: 'Oct.', bibtex: 'oct' },
    { num: 11, full: 'November', ieee: 'Nov.', bibtex: 'nov' },
    { num: 12, full: 'December', ieee: 'Dec.', bibtex: 'dec' },
];

const MONTH_LOOKUP: Record<string, MonthMeta> = (() => {
    const map: Record<string, MonthMeta> = {};
    for (const m of MONTHS) {
        map[String(m.num)] = m;
        map[String(m.num).padStart(2, '0')] = m;
        map[m.full.toLowerCase()] = m;
        map[m.bibtex] = m;
        map[m.ieee.toLowerCase().replace(/\.$/, '')] = m;
    }
    map['sept'] = MONTHS[8];
    return map;
})();

export function parseDateParts(year?: string, month?: string, day?: string): NormalizedDateParts {
    const cleanYear = cleanStr(year);
    const cleanMonth = cleanStr(month).toLowerCase().replace(/\.$/, '');
    const cleanDay = cleanStr(day).replace(/^0+/, '');
    const meta = MONTH_LOOKUP[cleanMonth] ?? null;

    return {
        year: cleanYear,
        monthNumber: meta ? meta.num : null,
        fullMonth: meta ? meta.full : cleanStr(month),
        ieeeMonth: meta ? meta.ieee : cleanStr(month),
        bibtexMonth: meta ? meta.bibtex : cleanStr(month),
        day: cleanDay,
    };
}

function parseIsoDateString(iso?: string): NormalizedDateParts | null {
    const raw = cleanStr(iso);
    if (!raw) return null;
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
    if (isoMatch) {
        return parseDateParts(isoMatch[1], isoMatch[2], isoMatch[3]);
    }
    const ymMatch = /^(\d{4})-(\d{1,2})$/.exec(raw);
    if (ymMatch) {
        return parseDateParts(ymMatch[1], ymMatch[2], undefined);
    }
    return null;
}

function formatReadableDate(parts: NormalizedDateParts, useIeeeMonth = false): string {
    const m = useIeeeMonth ? parts.ieeeMonth : parts.fullMonth;
    if (m && parts.day && parts.year) return `${m} ${parts.day}, ${parts.year}`;
    if (m && parts.year) return `${m} ${parts.year}`;
    if (parts.year) return parts.year;
    return '';
}

function formatAccessDateReadable(accessDate?: string, useIeeeMonth = false): string {
    const raw = cleanStr(accessDate);
    if (!raw) return '';
    const parsed = parseIsoDateString(raw);
    if (parsed) {
        return formatReadableDate(parsed, useIeeeMonth);
    }
    return raw;
}

// ---------------------------------------------------------------------------
// Deterministic Offline Identifier Parsers
// ---------------------------------------------------------------------------

export function parseDoi(input: string): ParsedDoi {
    const trimmed = (input ?? '').trim().replace(/^<+|>+$/g, '');
    if (!trimmed) {
        return {
            valid: false,
            doi: null,
            canonicalUrl: null,
            prefix: null,
            suffix: null,
            publisherHint: null,
            sourceTypeHint: null,
            error: 'Enter a DOI such as 10.1086/225469 or https://doi.org/10.1109/ACCESS.2024.123456.',
        };
    }

    let cleaned = trimmed;
    if (/^https?:\/\/(?:dx\.)?doi\.org\//i.test(cleaned)) {
        try {
            const parsedUrl = new URL(cleaned);
            cleaned = parsedUrl.pathname.replace(/^\/+/, '');
        } catch {
            cleaned = cleaned.split(/[?#]/)[0];
        }
    }

    try {
        cleaned = decodeURIComponent(cleaned);
    } catch {
        // Keep raw if malformed percent encoding
    }

    cleaned = cleaned
        .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
        .replace(/^doi:\s*/i, '')
        .trim();

    // Strip trailing punctuation often copied from sentences, keeping balanced parens
    while (/[.,;]$/.test(cleaned)) {
        cleaned = cleaned.slice(0, -1);
    }
    if (cleaned.endsWith(')') && (cleaned.match(/\(/g)?.length ?? 0) < (cleaned.match(/\)/g)?.length ?? 0)) {
        cleaned = cleaned.slice(0, -1);
    }

    const match = /^(10\.\d{4,9})\/([^\s"'<>]+)$/.exec(cleaned);
    if (!match) {
        return {
            valid: false,
            doi: null,
            canonicalUrl: null,
            prefix: null,
            suffix: null,
            publisherHint: null,
            sourceTypeHint: null,
            error: 'Invalid DOI format. A valid DOI starts with 10.xxxx/ followed by a suffix.',
        };
    }

    const prefix = match[1];
    const suffix = match[2];
    const canonical = `${prefix}/${suffix}`;
    const hint = DOI_PREFIX_MAP[prefix];

    return {
        valid: true,
        doi: canonical,
        canonicalUrl: `https://doi.org/${canonical}`,
        prefix,
        suffix,
        publisherHint: hint?.publisher ?? null,
        sourceTypeHint: hint?.sourceType ?? null,
    };
}

function computeIsbn13CheckDigit(twelveDigits: string): string {
    let sum = 0;
    for (let i = 0; i < 12; i++) {
        const d = Number(twelveDigits[i]);
        sum += d * (i % 2 === 0 ? 1 : 3);
    }
    const check = (10 - (sum % 10)) % 10;
    return String(check);
}

function computeIsbn10CheckDigit(nineDigits: string): string {
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        const d = Number(nineDigits[i]);
        sum += (10 - i) * d;
    }
    const r = (11 - (sum % 11)) % 11;
    return r === 10 ? 'X' : String(r);
}

function getIsbnLanguageGroupHint(isbn13: string): string | null {
    const rest = isbn13.slice(3);
    if (ISBN_LANGUAGE_GROUPS[rest.slice(0, 2)]) {
        return ISBN_LANGUAGE_GROUPS[rest.slice(0, 2)];
    }
    if (ISBN_LANGUAGE_GROUPS[rest[0]]) {
        return ISBN_LANGUAGE_GROUPS[rest[0]];
    }
    return null;
}

function formatIsbn13Display(isbn13: string): string {
    // Standard structural presentation for 978/979 + group + body + check
    const prefix = isbn13.slice(0, 3);
    const body = isbn13.slice(3, 12);
    const check = isbn13.slice(12);
    return `${prefix}-${body[0]}-${body.slice(1, 5)}-${body.slice(5)}-${check}`;
}

export function parseIsbn(input: string): ParsedIsbn {
    const raw = (input ?? '').trim();
    if (!raw) {
        return {
            valid: false,
            format: null,
            cleaned: null,
            isbn10: null,
            isbn13: null,
            formatted13: null,
            languageGroupHint: null,
            error: 'Enter a 10-digit or 13-digit ISBN (for example, 978-0-19-513373-8).',
        };
    }

    const stripped = raw
        .replace(/^isbn(?:-?(?:10|13))?\s*:?\s*/i, '')
        .replace(/[\s\-–—]/g, '')
        .toUpperCase();

    if (/^\d{9}[\dX]$/.test(stripped)) {
        let sum = 0;
        for (let i = 0; i < 10; i++) {
            const val = stripped[i] === 'X' ? 10 : Number(stripped[i]);
            sum += (10 - i) * val;
        }
        if (sum % 11 !== 0) {
            return {
                valid: false,
                format: 'ISBN-10',
                cleaned: stripped,
                isbn10: null,
                isbn13: null,
                formatted13: null,
                languageGroupHint: null,
                error: 'Invalid ISBN-10 checksum (mod-11 check failed). Verify each digit.',
            };
        }
        const core9 = stripped.slice(0, 9);
        const isbn13 = `978${core9}${computeIsbn13CheckDigit(`978${core9}`)}`;
        return {
            valid: true,
            format: 'ISBN-10',
            cleaned: stripped,
            isbn10: stripped,
            isbn13,
            formatted13: formatIsbn13Display(isbn13),
            languageGroupHint: getIsbnLanguageGroupHint(isbn13),
        };
    }

    if (/^(978|979)\d{10}$/.test(stripped)) {
        let sum = 0;
        for (let i = 0; i < 13; i++) {
            const d = Number(stripped[i]);
            sum += d * (i % 2 === 0 ? 1 : 3);
        }
        if (sum % 10 !== 0) {
            return {
                valid: false,
                format: 'ISBN-13',
                cleaned: stripped,
                isbn10: null,
                isbn13: null,
                formatted13: null,
                languageGroupHint: null,
                error: 'Invalid ISBN-13 checksum (mod-10 check failed). Verify each digit.',
            };
        }
        const isbn10 = stripped.startsWith('978')
            ? `${stripped.slice(3, 12)}${computeIsbn10CheckDigit(stripped.slice(3, 12))}`
            : null;
        return {
            valid: true,
            format: 'ISBN-13',
            cleaned: stripped,
            isbn10,
            isbn13: stripped,
            formatted13: formatIsbn13Display(stripped),
            languageGroupHint: getIsbnLanguageGroupHint(stripped),
        };
    }

    return {
        valid: false,
        format: null,
        cleaned: stripped,
        isbn10: null,
        isbn13: null,
        formatted13: null,
        languageGroupHint: null,
        error: 'ISBN must contain 10 digits (ending in 0–9 or X) or 13 digits starting with 978 or 979.',
    };
}

function guessSiteNameFromHost(host: string): string {
    if (KNOWN_SITE_NAMES[host]) return KNOWN_SITE_NAMES[host];
    const parts = host.split('.');
    const base = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    if (!base) return host;
    return base
        .split(/[-_]+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}

export function parseCitationUrl(input: string, referenceDateIso?: string): ParsedUrl {
    const todayIso = referenceDateIso ?? new Date().toISOString().slice(0, 10);
    const trimmed = (input ?? '').trim();
    if (!trimmed) {
        return {
            valid: false,
            cleanUrl: null,
            hostname: null,
            siteNameGuess: null,
            isDoiUrl: false,
            extractedDoi: null,
            todayIso,
            error: 'Enter an http:// or https:// web address.',
        };
    }

    const compactSchemeCheck = trimmed.replace(/[\s\u0000-\u001f\u007f]+/g, '');
    const looksLikeSchemelessHostPort =
        /^(?:[a-z0-9-]+\.)+(?:[a-z]{2,}|xn--[a-z0-9-]{2,}):\d{1,5}(?:[/?#]|$)/i.test(trimmed) ||
        /^localhost:\d{1,5}(?:[/?#]|$)/i.test(trimmed);
    if (
        !/^https?:\/\//i.test(trimmed) &&
        !looksLikeSchemelessHostPort &&
        /^[a-z][a-z0-9+.-]*:/i.test(compactSchemeCheck)
    ) {
        return {
            valid: false,
            cleanUrl: null,
            hostname: null,
            siteNameGuess: null,
            isDoiUrl: false,
            extractedDoi: null,
            todayIso,
            error: 'Only http:// and https:// URLs are supported.',
        };
    }

    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

    let parsed: URL;
    try {
        parsed = new URL(withScheme);
    } catch {
        return {
            valid: false,
            cleanUrl: null,
            hostname: null,
            siteNameGuess: null,
            isDoiUrl: false,
            extractedDoi: null,
            todayIso,
            error: 'Invalid URL syntax. Example: https://www.nist.gov/publications/digital-identity',
        };
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return {
            valid: false,
            cleanUrl: null,
            hostname: null,
            siteNameGuess: null,
            isDoiUrl: false,
            extractedDoi: null,
            todayIso,
            error: 'Only http:// and https:// protocols are allowed.',
        };
    }

    const hostname = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const isValidLocalhost =
        hostname === 'localhost' && (Boolean(parsed.port) || /^https?:\/\/localhost\b/i.test(trimmed));
    if (!hostname || (!hostname.includes('.') && !isValidLocalhost)) {
        return {
            valid: false,
            cleanUrl: null,
            hostname: null,
            siteNameGuess: null,
            isDoiUrl: false,
            extractedDoi: null,
            todayIso,
            error: 'URL must include a valid domain name.',
        };
    }

    if (hostname === 'doi.org' || hostname === 'dx.doi.org') {
        const doiResult = parseDoi(parsed.href);
        if (doiResult.valid && doiResult.doi && doiResult.canonicalUrl) {
            return {
                valid: true,
                cleanUrl: doiResult.canonicalUrl,
                hostname,
                siteNameGuess: doiResult.publisherHint ?? 'Crossref DOI',
                isDoiUrl: true,
                extractedDoi: doiResult.doi,
                todayIso,
            };
        }
    }

    // Strip tracking query parameters
    const nextParams = new URLSearchParams();
    parsed.searchParams.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (lower.startsWith('utm_') || TRACKING_QUERY_PARAMS.has(lower)) return;
        nextParams.append(key, value);
    });
    const cleanQuery = nextParams.toString();
    const cleanUrl = `${parsed.protocol}//${parsed.host}${parsed.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${parsed.hash}`;

    return {
        valid: true,
        cleanUrl,
        hostname,
        siteNameGuess: guessSiteNameFromHost(hostname),
        isDoiUrl: false,
        extractedDoi: null,
        todayIso,
    };
}

export function parseQuickIdentifier(input: string, referenceDateIso?: string): QuickIdentifierResult {
    const raw = (input ?? '').trim();
    if (!raw) {
        return {
            kind: 'invalid',
            valid: false,
            message: 'Paste a DOI, ISBN-10/ISBN-13, or webpage URL to parse offline.',
            patch: {},
        };
    }

    // Check arXiv:YYMM.NNNNN shorthand
    const bareArxivMatch = /^arxiv:\s*(\d{2})(\d{2})\.(\d{4,5})(?:v\d+)?$/i.exec(raw);
    if (bareArxivMatch) {
        const arxivId = `${bareArxivMatch[1]}${bareArxivMatch[2]}.${bareArxivMatch[3]}`;
        const year = `20${bareArxivMatch[1]}`;
        const month = bareArxivMatch[2];
        return {
            kind: 'url',
            valid: true,
            message: `Parsed arXiv ID ${arxivId} (${year}-${month}).`,
            patch: {
                sourceType: 'conference',
                containerTitle: 'arXiv',
                year,
                month,
                doi: `10.48550/arXiv.${arxivId}`,
                url: `https://arxiv.org/abs/${arxivId}`,
            },
        };
    }

    // Check explicit DOI or doi.org URL first
    if (/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*|10\.\d{4,9}\/)/i.test(raw)) {
        const doiInfo = parseDoi(raw);
        if (!doiInfo.valid || !doiInfo.doi) {
            return {
                kind: 'doi',
                valid: false,
                message: doiInfo.error ?? 'Invalid DOI format.',
                patch: {},
                doiInfo,
            };
        }
        const patch: Partial<CitationSource> = {
            doi: doiInfo.doi,
            url: doiInfo.canonicalUrl ?? undefined,
        };
        if (doiInfo.sourceTypeHint) patch.sourceType = doiInfo.sourceTypeHint;
        if (doiInfo.publisherHint) patch.publisher = doiInfo.publisherHint;
        // arXiv DOI 10.48550/arXiv.YYMM.NNNNN hint
        const arxivMatch = /arXiv\.(\d{2})(\d{2})\.\d+/i.exec(doiInfo.doi);
        if (arxivMatch) {
            patch.year = `20${arxivMatch[1]}`;
            patch.month = arxivMatch[2];
            patch.containerTitle = 'arXiv';
        }
        return {
            kind: 'doi',
            valid: true,
            message: doiInfo.publisherHint
                ? `Valid DOI (${doiInfo.publisherHint} prefix detected).`
                : `Valid DOI normalized to ${doiInfo.doi}.`,
            patch,
            doiInfo,
        };
    }

    // Check ISBN if prefixed with ISBN or looks like 10/13-digit numeric pattern without dots/slashes
    const looksLikeIsbn = /^isbn/i.test(raw) || (/^[\d\s\-–—X]{10,20}$/i.test(raw) && !raw.includes('.'));
    if (looksLikeIsbn) {
        const isbnInfo = parseIsbn(raw);
        if (!isbnInfo.valid || !isbnInfo.isbn13) {
            return {
                kind: 'isbn',
                valid: false,
                message: isbnInfo.error ?? 'Invalid ISBN.',
                patch: {},
                isbnInfo,
            };
        }
        return {
            kind: 'isbn',
            valid: true,
            message: `Valid ${isbnInfo.format}${isbnInfo.languageGroupHint ? ` (${isbnInfo.languageGroupHint})` : ''}. Normalized to ISBN-13 ${isbnInfo.formatted13}.`,
            patch: {
                sourceType: 'book',
                isbn: isbnInfo.formatted13 ?? isbnInfo.isbn13,
            },
            isbnInfo,
        };
    }

    // Otherwise try URL parser (also handles arxiv.org/abs/YYMM.NNNNN)
    const urlInfo = parseCitationUrl(raw, referenceDateIso);
    if (!urlInfo.valid || !urlInfo.cleanUrl) {
        return {
            kind: 'invalid',
            valid: false,
            message: urlInfo.error ?? 'Could not recognize a valid DOI, ISBN, or http(s) URL.',
            patch: {},
            urlInfo,
        };
    }

    if (urlInfo.isDoiUrl && urlInfo.extractedDoi) {
        const doiInfo = parseDoi(urlInfo.extractedDoi);
        return {
            kind: 'doi',
            valid: true,
            message: doiInfo.publisherHint
                ? `Extracted DOI (${doiInfo.publisherHint}) from doi.org link.`
                : `Extracted DOI ${urlInfo.extractedDoi}.`,
            patch: {
                doi: urlInfo.extractedDoi,
                url: urlInfo.cleanUrl,
                ...(doiInfo.sourceTypeHint ? { sourceType: doiInfo.sourceTypeHint } : {}),
                ...(doiInfo.publisherHint ? { publisher: doiInfo.publisherHint } : {}),
            },
            doiInfo,
            urlInfo,
        };
    }

    const patch: Partial<CitationSource> = {
        sourceType: 'website',
        url: urlInfo.cleanUrl,
        accessDate: urlInfo.todayIso,
    };
    if (urlInfo.siteNameGuess) {
        patch.containerTitle = urlInfo.siteNameGuess;
    }
    if (urlInfo.hostname === 'arxiv.org') {
        const arxivPath = /\/(?:abs|pdf)\/(\d{2})(\d{2})\.\d+/.exec(urlInfo.cleanUrl);
        if (arxivPath) {
            patch.year = `20${arxivPath[1]}`;
            patch.month = arxivPath[2];
        }
    }

    return {
        kind: 'url',
        valid: true,
        message: `Cleaned URL (${urlInfo.hostname ?? 'web'}) and set access date to ${urlInfo.todayIso}.`,
        patch,
        urlInfo,
    };
}

// ---------------------------------------------------------------------------
// Author Parsing & Cleanup Helpers
// ---------------------------------------------------------------------------

const SUFFIX_SET = new Set([
    'jr', 'jr.', 'sr', 'sr.', 'ii', 'iii', 'iv', 'v',
    'phd', 'ph.d', 'ph.d.', 'md', 'm.d', 'm.d.',
]);

function cleanStr(val?: string | null): string {
    return (val ?? '').replace(/\s+/g, ' ').trim();
}

export function parseSingleAuthor(raw: string): CitationAuthor | null {
    const text = cleanStr(raw);
    if (!text) return null;

    if (text.includes(',')) {
        const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
        if (parts.length === 2 && SUFFIX_SET.has(parts[1].toLowerCase())) {
            const nameTokens = parts[0].split(/\s+/).filter(Boolean);
            const suffix = parts[1];
            if (nameTokens.length >= 2) {
                const lastName = nameTokens.pop() ?? '';
                const firstName = nameTokens[0] ?? '';
                const middleName = nameTokens.slice(1).join(' ') || undefined;
                return { firstName, middleName, lastName, suffix };
            }
            return { firstName: '', lastName: parts[0], suffix };
        }

        const lastName = parts[0] ?? '';
        let givenPart = parts[1] ?? '';
        let suffix = parts[2] ?? '';

        if (!suffix && givenPart) {
            const tokens = givenPart.split(/\s+/);
            const maybeSuffix = tokens[tokens.length - 1]?.toLowerCase() ?? '';
            if (tokens.length > 1 && SUFFIX_SET.has(maybeSuffix)) {
                suffix = tokens.pop() ?? '';
                givenPart = tokens.join(' ');
            }
        }

        const givenTokens = givenPart.split(/\s+/).filter(Boolean);
        const firstName = givenTokens[0] ?? '';
        const middleName = givenTokens.slice(1).join(' ') || undefined;
        return { firstName, middleName, lastName, ...(suffix ? { suffix } : {}) };
    }

    const tokens = text.split(/\s+/).filter(Boolean);
    if (tokens.length === 1) {
        return { firstName: '', lastName: tokens[0] };
    }
    let suffix: string | undefined;
    const lastToken = tokens[tokens.length - 1]?.toLowerCase() ?? '';
    if (tokens.length > 2 && SUFFIX_SET.has(lastToken)) {
        suffix = tokens.pop();
    }
    const lastName = tokens.pop() ?? '';
    const firstName = tokens[0] ?? '';
    const middleName = tokens.slice(1).join(' ') || undefined;
    return { firstName, middleName, lastName, ...(suffix ? { suffix } : {}) };
}

export function parseAuthorList(raw: string): CitationAuthor[] {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) return [];

    // Split on semicolons or newlines first, then split " and " / ", and " author separators
    const primaryChunks =
        trimmed.includes(';') || trimmed.includes('\n')
            ? trimmed.split(/[;\n]+/)
            : [trimmed];

    const chunks: string[] = [];
    for (const part of primaryChunks) {
        const sub = part.trim();
        if (!sub) continue;
        if (/\band\b/i.test(sub)) {
            chunks.push(...sub.split(/\s*(?:,\s*)?\band\b\s+/i));
        } else {
            chunks.push(sub);
        }
    }

    const authors: CitationAuthor[] = [];
    for (const chunk of chunks) {
        const cleaned = chunk.replace(/^\s*and\s+/i, '').trim();
        const parsed = parseSingleAuthor(cleaned);
        if (parsed && (parsed.lastName || parsed.firstName)) {
            authors.push(parsed);
        }
    }
    return authors;
}

function getValidAuthors(authors?: CitationAuthor[]): CitationAuthor[] {
    return (authors ?? []).filter((a) => cleanStr(a.lastName) !== '' || cleanStr(a.firstName) !== '');
}

function formatAuthorNormal(a: CitationAuthor): string {
    const parts = [cleanStr(a.firstName), cleanStr(a.middleName), cleanStr(a.lastName)].filter(Boolean);
    const base = parts.join(' ');
    const suf = cleanStr(a.suffix);
    return suf ? `${base}, ${suf}` : base;
}

function formatAuthorInverted(a: CitationAuthor): string {
    const last = cleanStr(a.lastName);
    const first = [cleanStr(a.firstName), cleanStr(a.middleName)].filter(Boolean).join(' ');
    const suf = cleanStr(a.suffix);
    if (!last) return first;
    if (!first) return suf ? `${last}, ${suf}` : last;
    return suf ? `${last}, ${first}, ${suf}` : `${last}, ${first}`;
}

function formatInitials(name?: string): string[] {
    const cleaned = cleanStr(name);
    if (!cleaned) return [];
    return cleaned
        .split(/[\s]+/)
        .filter(Boolean)
        .map((token) => {
            if (token.includes('-')) {
                return token
                    .split('-')
                    .filter(Boolean)
                    .map((sub) => `${sub.charAt(0).toUpperCase()}.`)
                    .join('-');
            }
            const cleanTok = token.replace(/\.$/, '');
            return `${cleanTok.charAt(0).toUpperCase()}.`;
        });
}

function formatIeeeAuthor(a: CitationAuthor): string {
    const last = cleanStr(a.lastName);
    const suf = cleanStr(a.suffix);
    if (!last) {
        const mono = [cleanStr(a.firstName), cleanStr(a.middleName)].filter(Boolean).join(' ');
        return suf ? `${mono}, ${suf}` : mono;
    }
    const initials = [...formatInitials(a.firstName), ...formatInitials(a.middleName)];
    const base = [...initials, last].filter(Boolean).join(' ');
    return suf ? `${base}, ${suf}` : base;
}

function getShortAuthorLabel(a: CitationAuthor): string {
    return cleanStr(a.lastName) || cleanStr(a.firstName) || formatAuthorNormal(a);
}

// ---------------------------------------------------------------------------
// Segment & Punctuation Engine (XSS-safe declarative segments)
// ---------------------------------------------------------------------------

function segPlain(text: string): CitationSegment {
    return { text };
}

function segItalic(text: string): CitationSegment {
    return { text, italic: true };
}

function buildFormattedText(rawSegments: CitationSegment[]): FormattedText {
    const merged: CitationSegment[] = [];
    for (const seg of rawSegments) {
        if (!seg.text) continue;
        const last = merged[merged.length - 1];
        if (last && Boolean(last.italic) === Boolean(seg.italic)) {
            last.text += seg.text;
        } else {
            merged.push({ text: seg.text, ...(seg.italic ? { italic: true } : {}) });
        }
    }

    const plain = merged
        .map((s) => s.text)
        .join('')
        .replace(/\s+/g, ' ')
        .trim();

    const markdown = merged
        .map((s) => (s.italic ? `*${s.text}*` : s.text))
        .join('')
        .replace(/\s+/g, ' ')
        .trim();

    return { plain, segments: merged, markdown };
}

function ensurePeriod(text: string): string {
    const t = cleanStr(text);
    if (!t) return '';
    if (/[.!?]["'”’)]?$/.test(t)) return t;
    return `${t}.`;
}

function quoteWithPeriodInside(title: string): string {
    const t = cleanStr(title);
    if (!t) return '';
    const trimmed = t.replace(/[.]+$/, '');
    if (/[!?]$/.test(trimmed)) return `"${trimmed}"`;
    return `"${trimmed}."`;
}

function quoteWithCommaInside(title: string): string {
    const t = cleanStr(title);
    if (!t) return '';
    const trimmed = t.replace(/[.,]+$/, '');
    if (/[!?]$/.test(trimmed)) return `"${trimmed}"`;
    return `"${trimmed},"`
}

function normalizePagesRange(pages?: string): string {
    return cleanStr(pages).replace(/\s*-\s*/g, '–').replace(/–+/g, '–');
}

function normalizeEditionLabel(edition?: string): string {
    const ed = cleanStr(edition);
    if (!ed) return '';
    if (/\bed\.?$/i.test(ed)) return ed.endsWith('.') ? ed : `${ed}.`;
    return `${ed} ed.`;
}

function getEffectiveTitle(source: CitationSource): string {
    if (source.sourceType === 'chapter') {
        return cleanStr(source.chapterTitle) || cleanStr(source.title);
    }
    return cleanStr(source.title);
}

function getShortTitle(title: string): string {
    const clean = cleanStr(title).replace(/[.:!?]+$/, '');
    if (!clean) return 'Untitled';
    const colonIdx = clean.indexOf(':');
    const main = colonIdx > 0 ? clean.slice(0, colonIdx).trim() : clean;
    const words = main.split(/\s+/);
    if (words.length <= 4) return main;
    const withoutArticle = /^(?:the|an?)$/i.test(words[0]) ? words.slice(1) : words;
    return withoutArticle.slice(0, 4).join(' ');
}

function getCanonicalDoiUrl(source: CitationSource): string {
    const rawDoi = cleanStr(source.doi);
    if (!rawDoi) return '';
    const parsed = parseDoi(rawDoi);
    if (parsed.valid && parsed.canonicalUrl) return parsed.canonicalUrl;
    const stripped = rawDoi.replace(/\.+$/, '');
    if (!stripped || /^https?:\/\/(?:dx\.)?doi\.org\/?$/i.test(stripped)) return '';
    return stripped.startsWith('http') ? stripped : `https://doi.org/${stripped}`;
}

function getCleanBareDoi(source: CitationSource): string {
    const rawDoi = cleanStr(source.doi);
    if (!rawDoi) return '';
    const parsed = parseDoi(rawDoi);
    if (parsed.valid && parsed.doi) return parsed.doi;
    return rawDoi
        .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
        .replace(/\.+$/, '');
}

function pushBookTitleWithTerminalPeriod(segs: CitationSegment[], title: string): void {
    const cleaned = cleanStr(title).replace(/\.+$/, '') || cleanStr(title);
    if (!cleaned) return;
    segs.push(segItalic(cleaned));
    if (!/[.!?]$/.test(cleaned)) {
        segs.push(segPlain('.'));
    }
}

// ---------------------------------------------------------------------------
// Style 1: Chicago 17th Edition (Notes-Bibliography & Author-Date)
// ---------------------------------------------------------------------------

function formatChicagoBibAuthors(source: CitationSource): string {
    if (source.isCorporateAuthor && cleanStr(source.corporateAuthor)) {
        return cleanStr(source.corporateAuthor);
    }
    const authors = getValidAuthors(source.authors);
    if (authors.length === 0) return '';
    if (authors.length === 1) return formatAuthorInverted(authors[0]);

    // CMOS 17th 14.76: 2-10 authors all listed; 11+ first 7 + et al.
    const cap = authors.length > 10 ? 7 : authors.length;
    const parts: string[] = [formatAuthorInverted(authors[0])];
    for (let i = 1; i < cap; i++) {
        parts.push(formatAuthorNormal(authors[i]));
    }
    if (authors.length > 10) {
        return `${parts.join(', ')}, et al.`;
    }
    if (parts.length === 2) {
        return `${parts[0]}, and ${parts[1]}`;
    }
    return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

function formatChicagoNoteAuthors(source: CitationSource): string {
    if (source.isCorporateAuthor && cleanStr(source.corporateAuthor)) {
        return cleanStr(source.corporateAuthor);
    }
    const authors = getValidAuthors(source.authors);
    if (authors.length === 0) return '';
    if (authors.length === 1) return formatAuthorNormal(authors[0]);
    if (authors.length === 2) return `${formatAuthorNormal(authors[0])} and ${formatAuthorNormal(authors[1])}`;
    if (authors.length === 3) {
        return `${formatAuthorNormal(authors[0])}, ${formatAuthorNormal(authors[1])}, and ${formatAuthorNormal(authors[2])}`;
    }
    // CMOS 17th 14.76: 4+ authors -> First Author et al. in notes
    return `${formatAuthorNormal(authors[0])} et al.`;
}

function formatChicagoShortAuthors(source: CitationSource): string {
    if (source.isCorporateAuthor && cleanStr(source.corporateAuthor)) {
        return cleanStr(source.corporateAuthor);
    }
    const authors = getValidAuthors(source.authors);
    if (authors.length === 0) return '';
    if (authors.length === 1) return getShortAuthorLabel(authors[0]);
    if (authors.length === 2) return `${getShortAuthorLabel(authors[0])} and ${getShortAuthorLabel(authors[1])}`;
    if (authors.length === 3) {
        return `${getShortAuthorLabel(authors[0])}, ${getShortAuthorLabel(authors[1])}, and ${getShortAuthorLabel(authors[2])}`;
    }
    return `${getShortAuthorLabel(authors[0])} et al.`;
}

function formatEditorsPhrase(editors?: CitationAuthor[], verb = 'edited by'): string {
    const valid = getValidAuthors(editors);
    if (valid.length === 0) return '';
    if (valid.length === 1) return `${verb} ${formatAuthorNormal(valid[0])}`;
    if (valid.length === 2) return `${verb} ${formatAuthorNormal(valid[0])} and ${formatAuthorNormal(valid[1])}`;
    if (valid.length === 3) {
        return `${verb} ${formatAuthorNormal(valid[0])}, ${formatAuthorNormal(valid[1])}, and ${formatAuthorNormal(valid[2])}`;
    }
    return `${verb} ${formatAuthorNormal(valid[0])} et al.`;
}

export function formatChicago(
    source: CitationSource,
    mode: 'notes-bibliography' | 'author-date' = 'notes-bibliography'
): ChicagoFormattedResult {
    const title = getEffectiveTitle(source) || 'Untitled Source';
    const container = cleanStr(source.containerTitle);
    const confName = cleanStr(source.conferenceName) || container;
    const publisher = cleanStr(source.publisher);
    const city = cleanStr(source.city);
    const edition = normalizeEditionLabel(source.edition);
    const pages = normalizePagesRange(source.pages);
    const volume = cleanStr(source.volume);
    const issue = cleanStr(source.issue);
    const pinpoint = normalizePagesRange(source.pinpointPage);
    const dateParts = parseDateParts(source.year, source.month, source.day);
    const yearStr = dateParts.year || 'n.d.';
    const fullDateStr = formatReadableDate(dateParts, false) || 'n.d.';
    const accessReadable = formatAccessDateReadable(source.accessDate, false);
    const doiUrl = getCanonicalDoiUrl(source);
    const cleanUrl = cleanStr(source.url);
    const linkSuffix = doiUrl || cleanUrl;

    const bibAuthor = formatChicagoBibAuthors(source);
    const noteAuthor = formatChicagoNoteAuthors(source);
    const shortAuthor = formatChicagoShortAuthors(source);

    // --- 1. Notes-Bibliography: Bibliography Entry ---
    const nbBibSegments: CitationSegment[] = [];
    if (bibAuthor) {
        nbBibSegments.push(segPlain(`${ensurePeriod(bibAuthor)} `));
    }

    if (source.sourceType === 'book') {
        pushBookTitleWithTerminalPeriod(nbBibSegments, title);
        if (edition) nbBibSegments.push(segPlain(` ${edition}`));
        const edPhrase = formatEditorsPhrase(source.editors, 'Edited by');
        if (edPhrase) nbBibSegments.push(segPlain(` ${ensurePeriod(edPhrase)}`));
        const pubBlock = [city && publisher ? `${city}: ${publisher}` : publisher || city, dateParts.year]
            .filter(Boolean)
            .join(', ');
        if (pubBlock) nbBibSegments.push(segPlain(` ${ensurePeriod(pubBlock)}`));
        else if (!dateParts.year) nbBibSegments.push(segPlain(' n.d.'));
    } else if (source.sourceType === 'chapter') {
        nbBibSegments.push(segPlain(`${quoteWithPeriodInside(title)} `));
        const edPhrase = formatEditorsPhrase(source.editors, 'edited by');
        const midClauses = [edPhrase, pages].filter(Boolean);
        if (container) {
            nbBibSegments.push(segPlain('In '));
            nbBibSegments.push(segItalic(container));
            if (midClauses.length > 0) {
                nbBibSegments.push(segPlain(`, ${ensurePeriod(midClauses.join(', '))}`));
            } else if (!/[.!?]$/.test(container)) {
                nbBibSegments.push(segPlain('.'));
            }
        } else if (midClauses.length > 0) {
            const capEd = formatEditorsPhrase(source.editors, 'Edited by');
            const fallbackClauses = [capEd, !capEd && pages ? `pp. ${pages}` : pages].filter(Boolean);
            nbBibSegments.push(segPlain(`${ensurePeriod(fallbackClauses.join(', '))}`));
        }
        const pubBlock = [city && publisher ? `${city}: ${publisher}` : publisher || city, yearStr]
            .filter(Boolean)
            .join(', ');
        if (pubBlock) nbBibSegments.push(segPlain(` ${ensurePeriod(pubBlock)}`));
    } else if (source.sourceType === 'journal') {
        nbBibSegments.push(segPlain(`${quoteWithPeriodInside(title)} `));
        if (container) nbBibSegments.push(segItalic(container));
        const volIssue = [volume, issue ? `no. ${issue}` : ''].filter(Boolean).join(', ');
        const dateParen = dateParts.fullMonth && dateParts.year
            ? `(${dateParts.fullMonth} ${dateParts.year})`
            : dateParts.year
              ? `(${dateParts.year})`
              : '';
        const head = [volIssue, dateParen].filter(Boolean).join(' ');
        if (head) nbBibSegments.push(segPlain(container ? ` ${head}` : head));
        if (pages) {
            if (container || head) nbBibSegments.push(segPlain(`: ${pages}`));
            else nbBibSegments.push(segPlain(`pp. ${pages}`));
        }
        const lastNbText = nbBibSegments[nbBibSegments.length - 1]?.text ?? '';
        if ((container || head || pages) && !/[.!?]$/.test(lastNbText)) {
            nbBibSegments.push(segPlain('.'));
        }
    } else if (source.sourceType === 'conference') {
        nbBibSegments.push(segPlain(`${quoteWithPeriodInside(title)} `));
        if (confName) {
            nbBibSegments.push(segPlain('In '));
            nbBibSegments.push(segItalic(confName));
            if (pages) nbBibSegments.push(segPlain(`, ${pages}.`));
            else if (!/[.!?]$/.test(confName)) nbBibSegments.push(segPlain('.'));
        } else if (pages) {
            nbBibSegments.push(segPlain(`pp. ${pages}.`));
        }
        const loc = cleanStr(source.conferenceLocation) || city;
        const pubBlock = [loc && publisher ? `${loc}: ${publisher}` : publisher || loc, yearStr]
            .filter(Boolean)
            .join(', ');
        if (pubBlock) nbBibSegments.push(segPlain(` ${ensurePeriod(pubBlock)}`));
    } else {
        // website
        nbBibSegments.push(segPlain(`${quoteWithPeriodInside(title)} `));
        if (container && container.toLowerCase() !== bibAuthor.toLowerCase()) {
            nbBibSegments.push(segItalic(`${ensurePeriod(container)} `));
        }
        if (dateParts.year || dateParts.fullMonth) {
            nbBibSegments.push(segPlain(`${ensurePeriod(fullDateStr)}`));
        } else if (accessReadable) {
            nbBibSegments.push(segPlain(`Accessed ${ensurePeriod(accessReadable)}`));
        } else {
            nbBibSegments.push(segPlain('n.d.'));
        }
    }

    if (linkSuffix) {
        nbBibSegments.push(segPlain(` ${ensurePeriod(linkSuffix)}`));
    }
    const nbBibliography = buildFormattedText(nbBibSegments);

    // --- 2. Notes-Bibliography: Full Footnote ---
    const noteSegments: CitationSegment[] = [];
    if (noteAuthor) noteSegments.push(segPlain(`${noteAuthor}, `));
    let noteEndsWithPeriod = false;

    if (source.sourceType === 'book') {
        noteSegments.push(segItalic(title));
        const edPhrase = formatEditorsPhrase(source.editors, 'ed.');
        if (edPhrase && source.editors && source.editors.length > 0) {
            noteSegments.push(segPlain(`, ${formatEditorsPhrase(source.editors, 'edited by')}`));
        }
        if (edition) noteSegments.push(segPlain(`, ${edition.replace(/\.$/, '')}`));
        const pubParen = [city && publisher ? `${city}: ${publisher}` : publisher || city, dateParts.year || 'n.d.']
            .filter(Boolean)
            .join(', ');
        if (pubParen) noteSegments.push(segPlain(` (${pubParen})`));
        if (pinpoint) noteSegments.push(segPlain(`, ${pinpoint}`));
    } else if (source.sourceType === 'chapter') {
        const edPhrase = formatEditorsPhrase(source.editors, 'ed.');
        const pubText = city && publisher ? `${city}: ${publisher}` : publisher || city;
        const pubYear = container || pubText ? yearStr : dateParts.year;
        const pubParen = [pubText, pubYear].filter(Boolean).join(', ');
        const pageOut = pinpoint || pages;
        const hasBody = Boolean(container || edPhrase || pubParen || pageOut);
        if (!hasBody && !linkSuffix) {
            noteSegments.push(segPlain(quoteWithPeriodInside(title)));
            noteEndsWithPeriod = true;
        } else {
            noteSegments.push(segPlain(quoteWithCommaInside(title)));
            if (container) {
                noteSegments.push(segPlain(' in '));
                noteSegments.push(segItalic(container));
                if (edPhrase) noteSegments.push(segPlain(`, ${edPhrase}`));
                if (pubParen) noteSegments.push(segPlain(` (${pubParen})`));
                if (pageOut) noteSegments.push(segPlain(`, ${pageOut}`));
            } else {
                if (edPhrase) noteSegments.push(segPlain(` ${edPhrase}`));
                if (pubParen) noteSegments.push(segPlain(` (${pubParen})`));
                if (pageOut) noteSegments.push(segPlain(` ${pageOut}`));
            }
        }
    } else if (source.sourceType === 'journal') {
        const volIssue = [volume, issue ? `no. ${issue}` : ''].filter(Boolean).join(', ');
        const dateParen = dateParts.fullMonth && dateParts.year
            ? `(${dateParts.fullMonth} ${dateParts.year})`
            : dateParts.year
              ? `(${dateParts.year})`
              : container || volIssue
                ? `(${yearStr})`
                : '';
        const pageOut = pinpoint || pages;
        const hasBody = Boolean(container || volIssue || dateParen || pageOut);
        if (!hasBody && !linkSuffix) {
            noteSegments.push(segPlain(quoteWithPeriodInside(title)));
            noteEndsWithPeriod = true;
        } else {
            const useTitleWithComma = Boolean(container || volIssue || (!dateParen && (pageOut || linkSuffix)));
            noteSegments.push(segPlain(useTitleWithComma ? quoteWithCommaInside(title) : `"${title.replace(/[.,]+$/, '')}"`));
            if (container) {
                noteSegments.push(segPlain(' '));
                noteSegments.push(segItalic(container));
            }
            if (volIssue) noteSegments.push(segPlain(` ${volIssue}`));
            if (dateParen) noteSegments.push(segPlain(` ${dateParen}`));
            if (pageOut) {
                noteSegments.push(segPlain(container || volIssue || dateParen ? `: ${pageOut}` : ` ${pageOut}`));
            }
        }
    } else if (source.sourceType === 'conference') {
        const loc = cleanStr(source.conferenceLocation) || city;
        const pubText = loc && publisher ? `${loc}: ${publisher}` : publisher || loc;
        const pubYear = confName || pubText ? yearStr : dateParts.year;
        const pubParen = [pubText, pubYear].filter(Boolean).join(', ');
        const pageOut = pinpoint || pages;
        const hasBody = Boolean(confName || pubParen || pageOut);
        if (!hasBody && !linkSuffix) {
            noteSegments.push(segPlain(quoteWithPeriodInside(title)));
            noteEndsWithPeriod = true;
        } else {
            noteSegments.push(segPlain(quoteWithCommaInside(title)));
            if (confName) {
                noteSegments.push(segPlain(' in '));
                noteSegments.push(segItalic(confName));
                if (pubParen) noteSegments.push(segPlain(` (${pubParen})`));
                if (pageOut) noteSegments.push(segPlain(`, ${pageOut}`));
            } else {
                if (pubParen) noteSegments.push(segPlain(` (${pubParen})`));
                if (pageOut) noteSegments.push(segPlain(` ${pageOut}`));
            }
        }
    } else {
        const hasSite = Boolean(container && container.toLowerCase() !== noteAuthor.toLowerCase());
        const webDateClause =
            dateParts.year || dateParts.fullMonth
                ? fullDateStr
                : accessReadable
                  ? `accessed ${accessReadable}`
                  : '';
        const hasTrailing = hasSite || Boolean(webDateClause) || Boolean(linkSuffix);
        noteSegments.push(segPlain(hasTrailing ? `${quoteWithCommaInside(title)}` : `${quoteWithPeriodInside(title)}`));
        if (hasSite) {
            noteSegments.push(segPlain(' '));
            noteSegments.push(segItalic(container));
        }
        if (webDateClause) {
            noteSegments.push(segPlain(hasSite ? `, ${webDateClause}` : ` ${webDateClause}`));
        }
        if (linkSuffix) {
            noteSegments.push(segPlain(hasSite || webDateClause ? `, ${linkSuffix}` : ` ${linkSuffix}`));
        }
        if (hasTrailing) {
            const finalText = noteSegments[noteSegments.length - 1]?.text ?? '';
            if (!/[.!?]$/.test(finalText)) {
                noteSegments.push(segPlain('.'));
            }
        }
    }
    if (source.sourceType !== 'website' && !noteEndsWithPeriod) {
        if (linkSuffix) {
            const lastText = noteSegments[noteSegments.length - 1]?.text ?? '';
            noteSegments.push(segPlain(lastText.endsWith(',"') ? ` ${linkSuffix}` : `, ${linkSuffix}`));
        }
        const finalText = noteSegments[noteSegments.length - 1]?.text ?? '';
        if (!/[.!?]$/.test(finalText)) {
            noteSegments.push(segPlain('.'));
        }
    }
    const fullNote = buildFormattedText(noteSegments);

    // --- 3. Notes-Bibliography: Short Footnote ---
    const shortSegs: CitationSegment[] = [];
    if (shortAuthor) shortSegs.push(segPlain(`${shortAuthor}, `));
    const shortTitle = getShortTitle(title);
    if (source.sourceType === 'book') {
        shortSegs.push(segItalic(shortTitle));
        if (pinpoint) shortSegs.push(segPlain(`, ${pinpoint}`));
        shortSegs.push(segPlain('.'));
    } else if (pinpoint) {
        shortSegs.push(segPlain(`${quoteWithCommaInside(shortTitle)} ${pinpoint}.`));
    } else {
        shortSegs.push(segPlain(quoteWithPeriodInside(shortTitle)));
    }
    const shortNote = buildFormattedText(shortSegs);

    // --- 4. Author-Date: In-Text & Reference List ---
    const inTextLead = shortAuthor || `"${getShortTitle(title)}"`;
    const inTextRaw = pinpoint ? `(${inTextLead} ${yearStr}, ${pinpoint})` : `(${inTextLead} ${yearStr})`;
    const inText = buildFormattedText([segPlain(inTextRaw)]);

    const adSegments: CitationSegment[] = [];
    const emitAdFormattedTitle = () => {
        if (source.sourceType === 'book') {
            pushBookTitleWithTerminalPeriod(adSegments, title);
        } else {
            adSegments.push(segPlain(quoteWithPeriodInside(title)));
        }
    };

    if (bibAuthor) {
        adSegments.push(segPlain(`${ensurePeriod(bibAuthor)} ${ensurePeriod(yearStr)} `));
        emitAdFormattedTitle();
    } else {
        emitAdFormattedTitle();
        adSegments.push(segPlain(` ${ensurePeriod(yearStr)}`));
    }

    if (source.sourceType === 'book') {
        if (edition) adSegments.push(segPlain(` ${edition}`));
        const pub = [city && publisher ? `${city}: ${publisher}` : publisher || city].filter(Boolean).join('');
        if (pub) adSegments.push(segPlain(` ${ensurePeriod(pub)}`));
    } else if (source.sourceType === 'chapter') {
        const edPhrase = formatEditorsPhrase(source.editors, 'edited by');
        const mid = [edPhrase, pages].filter(Boolean).join(', ');
        if (container) {
            adSegments.push(segPlain(' In '));
            adSegments.push(segItalic(container));
            if (mid) adSegments.push(segPlain(`, ${ensurePeriod(mid)}`));
            else if (!/[.!?]$/.test(container)) adSegments.push(segPlain('.'));
        } else if (mid) {
            const capEd = formatEditorsPhrase(source.editors, 'Edited by');
            const fallbackMid = [capEd, !capEd && pages ? `pp. ${pages}` : pages].filter(Boolean).join(', ');
            adSegments.push(segPlain(` ${ensurePeriod(fallbackMid)}`));
        }
        const pub = [city && publisher ? `${city}: ${publisher}` : publisher || city].filter(Boolean).join('');
        if (pub) adSegments.push(segPlain(` ${ensurePeriod(pub)}`));
    } else if (source.sourceType === 'journal') {
        const volIssue = volume && issue ? `${volume} (${issue})` : volume || (issue ? `(${issue})` : '');
        if (container || volIssue || pages) {
            adSegments.push(segPlain(' '));
            if (container) adSegments.push(segItalic(container));
            if (volIssue) adSegments.push(segPlain(container ? ` ${volIssue}` : volIssue));
            if (pages) {
                adSegments.push(segPlain(container || volIssue ? `: ${pages}` : `pp. ${pages}`));
            }
            const lastAdText = adSegments[adSegments.length - 1]?.text ?? '';
            if (!/[.!?]$/.test(lastAdText)) {
                adSegments.push(segPlain('.'));
            }
        }
    } else if (source.sourceType === 'conference') {
        if (confName) {
            adSegments.push(segPlain(' In '));
            adSegments.push(segItalic(confName));
            if (pages) adSegments.push(segPlain(`, ${pages}.`));
            else if (!/[.!?]$/.test(confName)) adSegments.push(segPlain('.'));
        } else if (pages) {
            adSegments.push(segPlain(` pp. ${pages}.`));
        }
        const loc = cleanStr(source.conferenceLocation) || city;
        const pub = [loc && publisher ? `${loc}: ${publisher}` : publisher || loc].filter(Boolean).join('');
        if (pub) adSegments.push(segPlain(` ${ensurePeriod(pub)}`));
    } else {
        if (container && container.toLowerCase() !== bibAuthor.toLowerCase()) {
            adSegments.push(segPlain(' '));
            adSegments.push(segItalic(ensurePeriod(container)));
        }
        if (dateParts.fullMonth && dateParts.day) {
            adSegments.push(segPlain(` ${dateParts.fullMonth} ${dateParts.day}.`));
        } else if (accessReadable) {
            adSegments.push(segPlain(` Accessed ${ensurePeriod(accessReadable)}`));
        }
    }
    if (linkSuffix) adSegments.push(segPlain(` ${ensurePeriod(linkSuffix)}`));
    const adReference = buildFormattedText(adSegments);

    return {
        mode,
        bibliography: mode === 'author-date' ? adReference : nbBibliography,
        fullNote: mode === 'author-date' ? adReference : fullNote,
        shortNote,
        inText,
    };
}

// ---------------------------------------------------------------------------
// Style 2: ASA (American Sociological Association 6th/7th)
// ---------------------------------------------------------------------------

function formatAsaAuthors(source: CitationSource): string {
    if (source.isCorporateAuthor && cleanStr(source.corporateAuthor)) {
        return cleanStr(source.corporateAuthor);
    }
    const authors = getValidAuthors(source.authors);
    if (authors.length === 0) return '';
    if (authors.length === 1) return formatAuthorInverted(authors[0]);

    // ASA: list up to 10 authors; 11+ lists first 7 + et al.
    const cap = authors.length > 10 ? 7 : authors.length;
    const parts: string[] = [formatAuthorInverted(authors[0])];
    for (let i = 1; i < cap; i++) {
        parts.push(formatAuthorNormal(authors[i]));
    }
    if (authors.length > 10) {
        return `${parts.join(', ')}, et al.`;
    }
    if (parts.length === 2) {
        return `${parts[0]}, and ${parts[1]}`;
    }
    return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

export function formatAsa(source: CitationSource): AsaFormattedResult {
    const title = getEffectiveTitle(source) || 'Untitled Source';
    const container = cleanStr(source.containerTitle);
    const confName = cleanStr(source.conferenceName) || container;
    const publisher = cleanStr(source.publisher);
    const city = cleanStr(source.city);
    const edition = normalizeEditionLabel(source.edition);
    const pages = normalizePagesRange(source.pages);
    const volume = cleanStr(source.volume);
    const issue = cleanStr(source.issue);
    const pinpoint = normalizePagesRange(source.pinpointPage);
    const dateParts = parseDateParts(source.year, source.month, source.day);
    const yearStr = dateParts.year || 'n.d.';
    const accessReadable = formatAccessDateReadable(source.accessDate, false);
    const bareDoi = getCleanBareDoi(source);
    const cleanUrl = cleanStr(source.url);

    const refAuthor = formatAsaAuthors(source);
    const segs: CitationSegment[] = [];
    const emitAsaFormattedTitle = () => {
        if (source.sourceType === 'book') {
            pushBookTitleWithTerminalPeriod(segs, title);
        } else {
            segs.push(segPlain(quoteWithPeriodInside(title)));
        }
    };

    if (refAuthor) {
        segs.push(segPlain(`${ensurePeriod(refAuthor)} ${ensurePeriod(yearStr)} `));
        emitAsaFormattedTitle();
    } else {
        emitAsaFormattedTitle();
        segs.push(segPlain(` ${ensurePeriod(yearStr)} `));
    }

    if (source.sourceType === 'book') {
        if (edition) segs.push(segPlain(` ${edition}`));
        const edPhrase = formatEditorsPhrase(source.editors, 'Edited by');
        if (edPhrase) segs.push(segPlain(` ${ensurePeriod(edPhrase)}`));
        const pub = city && publisher ? `${city}: ${publisher}` : publisher || city;
        if (pub) segs.push(segPlain(` ${ensurePeriod(pub)}`));
        if (bareDoi) segs.push(segPlain(` doi:${bareDoi}.`));
        else if (cleanUrl) segs.push(segPlain(` ${ensurePeriod(cleanUrl)}`));
    } else if (source.sourceType === 'chapter') {
        const edPhrase = formatEditorsPhrase(source.editors, 'edited by');
        if (container) {
            if (pages) segs.push(segPlain(` Pp. ${pages} in `));
            else segs.push(segPlain(' In '));
            segs.push(segItalic(container));
            if (edPhrase) segs.push(segPlain(`, ${ensurePeriod(edPhrase)}`));
            else if (!/[.!?]$/.test(container)) segs.push(segPlain('.'));
        } else if (pages || edPhrase) {
            if (pages && edPhrase) segs.push(segPlain(` Pp. ${pages}, ${ensurePeriod(edPhrase)}`));
            else if (pages) segs.push(segPlain(` Pp. ${pages}.`));
            else segs.push(segPlain(` ${ensurePeriod(formatEditorsPhrase(source.editors, 'Edited by'))}`));
        }
        const pub = city && publisher ? `${city}: ${publisher}` : publisher || city;
        if (pub) segs.push(segPlain(` ${ensurePeriod(pub)}`));
        if (bareDoi) segs.push(segPlain(` doi:${bareDoi}.`));
    } else if (source.sourceType === 'journal') {
        const volIssue = volume && issue ? `${volume}(${issue})` : volume || (issue ? `(${issue})` : '');
        if (container) {
            segs.push(segPlain(' '));
            segs.push(segItalic(container));
            if (volIssue && pages) {
                segs.push(segPlain(` ${volIssue}:${pages}.`));
            } else if (volIssue) {
                segs.push(segPlain(` ${volIssue}.`));
            } else if (pages) {
                segs.push(segPlain(`:${pages}.`));
            } else if (!/[.!?]$/.test(container)) {
                segs.push(segPlain('.'));
            }
        } else if (volIssue || pages) {
            if (volIssue && pages) {
                segs.push(segPlain(` ${volIssue}:${pages}.`));
            } else if (volIssue) {
                segs.push(segPlain(` ${volIssue}.`));
            } else {
                segs.push(segPlain(` Pp. ${pages}.`));
            }
        }
        if (bareDoi) {
            segs.push(segPlain(` doi:${bareDoi}.`));
        } else if (cleanUrl) {
            const ret = accessReadable ? `Retrieved ${accessReadable}` : 'Retrieved';
            segs.push(segPlain(` ${ret} (${cleanUrl}).`));
        }
    } else if (source.sourceType === 'conference') {
        const confParts = [
            confName ? 'Presented at the ' : '',
            dateParts.fullMonth && dateParts.day
                ? `${dateParts.fullMonth} ${dateParts.day}`
                : dateParts.fullMonth || '',
            cleanStr(source.conferenceLocation) || city,
        ];
        if (confName) {
            segs.push(segPlain(' Presented at the '));
            segs.push(segItalic(confName));
            const tail = [confParts[1], confParts[2]].filter(Boolean).join(', ');
            if (tail) segs.push(segPlain(`, ${ensurePeriod(tail)}`));
            else if (!/[.!?]$/.test(confName)) segs.push(segPlain('.'));
        } else {
            const tail = [confParts[1], confParts[2]].filter(Boolean).join(', ');
            if (tail) segs.push(segPlain(` ${ensurePeriod(tail)}`));
        }
        if (bareDoi) segs.push(segPlain(` doi:${bareDoi}.`));
        else if (cleanUrl) segs.push(segPlain(` (${cleanUrl}).`));
    } else {
        // website
        if (container && container.toLowerCase() !== refAuthor.toLowerCase()) {
            segs.push(segPlain(` ${ensurePeriod(container)}`));
        }
        const ret = accessReadable ? `Retrieved ${accessReadable}` : 'Retrieved';
        if (cleanUrl) {
            segs.push(segPlain(` ${ret} (${cleanUrl}).`));
        } else {
            segs.push(segPlain(` ${ensurePeriod(ret)}`));
        }
    }

    const reference = buildFormattedText(segs);

    // ASA In-Text Citations: no space after colon before page (:45)
    const authors = getValidAuthors(source.authors);
    const pageSuffix = pinpoint ? `:${pinpoint}` : '';
    let firstLead = '';
    let subLead = '';

    if (source.isCorporateAuthor && cleanStr(source.corporateAuthor)) {
        firstLead = cleanStr(source.corporateAuthor);
        subLead = firstLead;
    } else if (authors.length === 0) {
        firstLead = `"${getShortTitle(title)}"`;
        subLead = firstLead;
    } else if (authors.length === 1) {
        firstLead = getShortAuthorLabel(authors[0]);
        subLead = firstLead;
    } else if (authors.length === 2) {
        firstLead = `${getShortAuthorLabel(authors[0])} and ${getShortAuthorLabel(authors[1])}`;
        subLead = firstLead;
    } else if (authors.length === 3) {
        firstLead = `${getShortAuthorLabel(authors[0])}, ${getShortAuthorLabel(authors[1])}, and ${getShortAuthorLabel(authors[2])}`;
        subLead = `${getShortAuthorLabel(authors[0])} et al.`;
    } else {
        firstLead = `${getShortAuthorLabel(authors[0])} et al.`;
        subLead = firstLead;
    }

    const inTextFirst = buildFormattedText([segPlain(`(${firstLead} ${yearStr}${pageSuffix})`)]);
    const inTextSubsequent = buildFormattedText([segPlain(`(${subLead} ${yearStr}${pageSuffix})`)]);

    return { reference, inTextFirst, inTextSubsequent };
}

// ---------------------------------------------------------------------------
// Style 3: BibTeX (.bib Generator & LaTeX Escaper)
// ---------------------------------------------------------------------------

const LATEX_SPECIAL_CHAR_RE = /[\\{}&%$#_~^]/g;

const LATEX_REPLACEMENTS: Record<string, string> = {
    '\\': '\\textbackslash{}',
    '{': '\\{',
    '}': '\\}',
    '&': '\\&',
    '%': '\\%',
    '$': '\\$',
    '#': '\\#',
    '_': '\\_',
    '~': '\\textasciitilde{}',
    '^': '\\textasciicircum{}',
};

const KNOWN_ACRONYM_TOKENS = new Set(['LaTeX', 'BibTeX', 'arXiv', 'macOS', 'iOS', 'PhD']);

export function escapeLatex(value: string, options?: { preserveAcronyms?: boolean }): string {
    if (!value) return '';
    // Single-pass escaping prevents double-escaping backslashes inserted by earlier replacements
    const escaped = value.replace(LATEX_SPECIAL_CHAR_RE, (ch) => LATEX_REPLACEMENTS[ch] ?? ch);
    if (!options?.preserveAcronyms) return escaped;

    // Preserve uppercase acronyms (2+ caps like IEEE, DNA, SQL, COVID-19, AI) and mixed-case known tokens
    return escaped.replace(/\b([A-Za-z][A-Za-z0-9-]*)\b/g, (token) => {
        if (KNOWN_ACRONYM_TOKENS.has(token)) {
            return `{${token}}`;
        }
        // Only wrap if >= 2 consecutive uppercase letters (e.g. IEEE, US, DNA, NLP, COVID-19)
        // Skip already-escaped tokens like \textbackslash
        if (/^[A-Z]{2,}(?:-[A-Z0-9]+)*$/.test(token)) {
            return `{${token}}`;
        }
        return token;
    });
}

const NON_NFD_LATIN_MAP: Record<string, string> = {
    'Ł': 'L', 'ł': 'l',
    'Ø': 'O', 'ø': 'o',
    'Đ': 'D', 'đ': 'd',
    'Ð': 'D', 'ð': 'd',
    'Æ': 'AE', 'æ': 'ae',
    'Œ': 'OE', 'œ': 'oe',
    'ß': 'ss', 'ẞ': 'SS',
    'Þ': 'Th', 'þ': 'th',
    'Ħ': 'H', 'ħ': 'h',
    'İ': 'I', 'ı': 'i',
    'Ŧ': 'T', 'ŧ': 't',
    'Ŋ': 'N', 'ŋ': 'n',
    'ĸ': 'k',
};

function transliterateNonNfdLatin(str: string): string {
    return str.replace(/[ŁłØøĐđÐðÆæŒœßẞÞþĦħİıŦŧŊŋĸ]/g, (ch) => NON_NFD_LATIN_MAP[ch] ?? ch);
}

function foldAscii(str: string): string {
    return transliterateNonNfdLatin(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
}

function sanitizeBibtexUrlOrDoi(value: string): string {
    return value.replace(/[\\{}%]/g, (ch) => {
        if (ch === '\\') return '\\textbackslash{}';
        return `\\${ch}`;
    });
}

const KEY_STOPWORDS = new Set([
    'a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'into', 'is', 'of', 'on', 'or', 'the', 'to', 'with',
]);

export function generateBibtexKey(source: CitationSource, usedKeys?: Set<string>): string {
    const override = cleanStr(source.citeKeyOverride);
    let baseKey: string;

    if (override) {
        baseKey = transliterateNonNfdLatin(override)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9:_-]/g, '');
    } else {
        const authors = getValidAuthors(source.authors);
        let authorPart = '';
        if (source.isCorporateAuthor && cleanStr(source.corporateAuthor)) {
            const corpWords = cleanStr(source.corporateAuthor)
                .split(/\s+/)
                .map(foldAscii)
                .filter((w) => w && !KEY_STOPWORDS.has(w));
            authorPart = corpWords[0] ?? 'org';
        } else if (authors.length > 0) {
            authorPart = foldAscii(authors[0].lastName) || foldAscii(authors[0].firstName) || 'author';
        } else {
            authorPart = 'anon';
        }

        const yearDigits = cleanStr(source.year).replace(/[^0-9]/g, '');
        const yearPart = yearDigits.length >= 4 ? yearDigits.slice(0, 4) : yearDigits || 'nd';

        const titleWords = getEffectiveTitle(source)
            .split(/\s+/)
            .map(foldAscii)
            .filter((w) => w && !KEY_STOPWORDS.has(w));
        const titlePart = titleWords.find((w) => w.length >= 3) ?? titleWords[0] ?? 'source';

        baseKey = `${authorPart}${yearPart}${titlePart}`;
    }

    if (!baseKey) baseKey = 'source';

    if (!usedKeys) return baseKey;

    if (!usedKeys.has(baseKey)) {
        usedKeys.add(baseKey);
        return baseKey;
    }

    const letters = 'abcdefghijklmnopqrstuvwxyz';
    for (let i = 0; i < letters.length; i++) {
        const candidate = `${baseKey}${letters[i]}`;
        if (!usedKeys.has(candidate)) {
            usedKeys.add(candidate);
            return candidate;
        }
    }
    let counter = 2;
    while (usedKeys.has(`${baseKey}${counter}`)) {
        counter += 1;
    }
    const fallback = `${baseKey}${counter}`;
    usedKeys.add(fallback);
    return fallback;
}

function formatBibtexAuthorsField(source: CitationSource): string {
    if (source.isCorporateAuthor && cleanStr(source.corporateAuthor)) {
        return `{${escapeLatex(cleanStr(source.corporateAuthor))}}`;
    }
    const authors = getValidAuthors(source.authors);
    if (authors.length === 0) return '';
    return authors
        .map((a) => escapeLatex(formatAuthorInverted(a)))
        .join(' and ');
}

function formatBibtexEditorsField(editors?: CitationAuthor[]): string {
    const valid = getValidAuthors(editors);
    if (valid.length === 0) return '';
    return valid.map((e) => escapeLatex(formatAuthorInverted(e))).join(' and ');
}

function mapSourceTypeToBibtex(sourceType: CitationSourceType): BibtexEntryType {
    switch (sourceType) {
        case 'journal':
            return 'article';
        case 'book':
            return 'book';
        case 'chapter':
            return 'incollection';
        case 'conference':
            return 'inproceedings';
        case 'website':
        default:
            return 'misc';
    }
}

const VALID_BIBTEX_MONTH_MACROS = new Set(MONTHS.map((m) => m.bibtex));

export function formatBibtex(
    source: CitationSource,
    options?: BibtexFormatOptions
): BibtexFormattedResult {
    const entryType = options?.entryTypeOverride ?? mapSourceTypeToBibtex(source.sourceType);
    const preserveAcronyms = options?.preserveAcronyms ?? true;
    const citeKey = generateBibtexKey(source, options?.usedKeys);
    const warnings: string[] = [];

    const title = getEffectiveTitle(source) || 'Untitled Source';
    const container = cleanStr(source.containerTitle);
    const confName = cleanStr(source.conferenceName) || container;
    const authorField = formatBibtexAuthorsField(source);
    const editorField = formatBibtexEditorsField(source.editors);
    const dateParts = parseDateParts(source.year, source.month, source.day);
    const pages = cleanStr(source.pages).replace(/\s*-\s*/g, '--').replace(/–/g, '--');
    const bareDoi = getCleanBareDoi(source);
    const cleanUrl = cleanStr(source.url);
    const cleanIsbn = cleanStr(source.isbn);
    const accessDate = cleanStr(source.accessDate);

    if (!authorField && !editorField) {
        warnings.push('No author or editor provided; consider adding an author or corporate organization.');
    }
    if (!dateParts.year) {
        warnings.push('No publication year provided; BibTeX styles typically expect a year field.');
    }

    const fields: { key: string; value: string; rawBraced?: boolean; unquotedMacro?: boolean }[] = [];
    const pushEscaped = (key: string, val?: string, preserve = false) => {
        const cleaned = cleanStr(val);
        if (!cleaned) return;
        fields.push({ key, value: escapeLatex(cleaned, { preserveAcronyms: preserve }) });
    };

    const pushMonthField = () => {
        if (!dateParts.bibtexMonth) return;
        const isMacro = VALID_BIBTEX_MONTH_MACROS.has(dateParts.bibtexMonth);
        if (isMacro) {
            fields.push({ key: 'month', value: dateParts.bibtexMonth, unquotedMacro: true });
        } else {
            fields.push({ key: 'month', value: escapeLatex(dateParts.bibtexMonth) });
        }
    };

    if (authorField) fields.push({ key: 'author', value: authorField, rawBraced: true });
    if (editorField && (entryType === 'book' || entryType === 'incollection' || entryType === 'inproceedings')) {
        fields.push({ key: 'editor', value: editorField, rawBraced: true });
    }
    pushEscaped('title', title, preserveAcronyms);

    if (entryType === 'article') {
        pushEscaped('journal', container);
        pushEscaped('year', dateParts.year);
        pushEscaped('volume', source.volume);
        pushEscaped('number', source.issue);
        pushEscaped('pages', pages);
        pushMonthField();
    } else if (entryType === 'book') {
        pushEscaped('publisher', source.publisher);
        pushEscaped('address', source.city);
        pushEscaped('edition', source.edition);
        pushEscaped('year', dateParts.year);
        pushEscaped('isbn', cleanIsbn);
    } else if (entryType === 'incollection') {
        pushEscaped('booktitle', container, preserveAcronyms);
        pushEscaped('publisher', source.publisher);
        pushEscaped('address', source.city);
        pushEscaped('edition', source.edition);
        pushEscaped('pages', pages);
        pushEscaped('year', dateParts.year);
        pushEscaped('isbn', cleanIsbn);
    } else if (entryType === 'inproceedings') {
        pushEscaped('booktitle', confName, preserveAcronyms);
        pushEscaped('year', dateParts.year);
        pushEscaped('pages', pages);
        pushEscaped('address', cleanStr(source.conferenceLocation) || cleanStr(source.city));
        pushMonthField();
        pushEscaped('publisher', source.publisher);
    } else {
        // @misc
        if (cleanUrl) {
            fields.push({
                key: 'howpublished',
                value: `\\url{${sanitizeBibtexUrlOrDoi(cleanUrl)}}`,
                rawBraced: true,
            });
        } else if (container) {
            pushEscaped('howpublished', container);
        }
        pushEscaped('year', dateParts.year);
        pushMonthField();
        if (accessDate) {
            fields.push({ key: 'note', value: `Accessed: ${escapeLatex(accessDate)}` });
        }
    }

    // Preserve clean DOI & URL for hyperref/biblatex without LaTeX underscore/ampersand mangling,
    // while escaping braces, backslashes, and % comment breaks.
    if (bareDoi) {
        fields.push({ key: 'doi', value: sanitizeBibtexUrlOrDoi(bareDoi), rawBraced: true });
    }
    if (cleanUrl) {
        fields.push({ key: 'url', value: sanitizeBibtexUrlOrDoi(cleanUrl), rawBraced: true });
    }

    const lines = fields.map((f, idx) => {
        const comma = idx < fields.length - 1 ? ',' : '';
        if (f.unquotedMacro) {
            return `  ${f.key} = ${f.value}${comma}`;
        }
        return `  ${f.key} = {${f.value}}${comma}`;
    });

    const bibtex = `@${entryType}{${citeKey},\n${lines.join('\n')}\n}`;
    return { entryType, citeKey, bibtex, warnings };
}

export function buildBibtexLibrary(
    sources: CitationSource[],
    options?: Omit<BibtexFormatOptions, 'usedKeys'>
): BibtexLibraryResult {
    const usedKeys = new Set<string>();
    const entries = sources.map((src) => formatBibtex(src, { ...options, usedKeys }));
    const bibtex = entries.map((e) => e.bibtex).join('\n\n') + (entries.length > 0 ? '\n' : '');
    return {
        bibtex,
        entries,
        filename: 'references.bib',
    };
}

// ---------------------------------------------------------------------------
// Style 4: IEEE ([1] Engineering & Computer Science References)
// ---------------------------------------------------------------------------

function formatIeeeAuthors(source: CitationSource): string {
    if (source.isCorporateAuthor && cleanStr(source.corporateAuthor)) {
        return cleanStr(source.corporateAuthor);
    }
    const authors = getValidAuthors(source.authors);
    if (authors.length === 0) return '';
    if (authors.length === 1) return formatIeeeAuthor(authors[0]);
    if (authors.length === 2) {
        return `${formatIeeeAuthor(authors[0])} and ${formatIeeeAuthor(authors[1])}`;
    }
    // IEEE Reference Guide: 1-6 authors listed; >6 -> First Author et al.
    if (authors.length > 6) {
        return `${formatIeeeAuthor(authors[0])} et al.`;
    }
    const formatted = authors.map(formatIeeeAuthor);
    return `${formatted.slice(0, -1).join(', ')}, and ${formatted[formatted.length - 1]}`;
}

export function formatIeeeInText(indices: number[], pinpoint?: string): string {
    const sorted = Array.from(new Set(indices.filter((n) => Number.isInteger(n) && n > 0))).sort((a, b) => a - b);
    if (sorted.length === 0) return '[1]';
    const cleanPin = normalizePagesRange(pinpoint);
    if (sorted.length === 1) {
        return cleanPin ? `[${sorted[0]}, p. ${cleanPin}]` : `[${sorted[0]}]`;
    }
    if (sorted.length === 2) {
        return `[${sorted[0]}], [${sorted[1]}]`;
    }
    // Check if strictly contiguous
    let contiguous = true;
    for (let i = 1; i < sorted.length; i++) {
        if (sorted[i] !== sorted[i - 1] + 1) {
            contiguous = false;
            break;
        }
    }
    if (contiguous) {
        return `[${sorted[0]}]–[${sorted[sorted.length - 1]}]`;
    }
    return sorted.map((n) => `[${n}]`).join(', ');
}

export function formatIeee(source: CitationSource, index = 1): IeeeFormattedResult {
    const title = getEffectiveTitle(source) || 'Untitled Source';
    const container = cleanStr(source.containerTitle);
    const confName = cleanStr(source.conferenceName) || container;
    const publisher = cleanStr(source.publisher);
    const city = cleanStr(source.city);
    const edition = normalizeEditionLabel(source.edition);
    const pages = normalizePagesRange(source.pages);
    const volume = cleanStr(source.volume);
    const issue = cleanStr(source.issue);
    const dateParts = parseDateParts(source.year, source.month, source.day);
    const ieeeDate = formatReadableDate(dateParts, true);
    const accessReadable = formatAccessDateReadable(source.accessDate, true);
    const bareDoi = getCleanBareDoi(source);
    const cleanUrl = cleanStr(source.url);

    const authorStr = formatIeeeAuthors(source);
    const bodySegs: CitationSegment[] = [];

    if (authorStr) {
        bodySegs.push(segPlain(`${authorStr}, `));
    }

    if (source.sourceType === 'journal') {
        const tailParts = [
            volume ? `vol. ${volume}` : '',
            issue ? `no. ${issue}` : '',
            pages ? `pp. ${pages}` : '',
            ieeeDate,
            bareDoi ? `doi: ${bareDoi}` : '',
        ].filter(Boolean);

        if (container) {
            bodySegs.push(segPlain(`${quoteWithCommaInside(title)} `));
            bodySegs.push(segItalic(container));
            if (tailParts.length > 0) {
                bodySegs.push(segPlain(`, ${tailParts.join(', ')}`));
            }
            const lastBodyText = bodySegs[bodySegs.length - 1]?.text ?? '';
            if (!/[.!?]$/.test(lastBodyText)) {
                bodySegs.push(segPlain('.'));
            }
        } else if (tailParts.length > 0) {
            bodySegs.push(segPlain(`${quoteWithCommaInside(title)} ${ensurePeriod(tailParts.join(', '))}`));
        } else {
            bodySegs.push(segPlain(quoteWithPeriodInside(title)));
        }
        if (!bareDoi && cleanUrl) {
            bodySegs.push(segPlain(` [Online]. Available: ${cleanUrl}`));
        }
    } else if (source.sourceType === 'conference') {
        const loc = cleanStr(source.conferenceLocation) || city;
        const tailParts = [
            loc,
            ieeeDate,
            pages ? `pp. ${pages}` : '',
            bareDoi ? `doi: ${bareDoi}` : '',
        ].filter(Boolean);

        if (confName) {
            bodySegs.push(segPlain(`${quoteWithCommaInside(title)} in `));
            const procLabel = /^proc\./i.test(confName) ? confName : `Proc. ${confName}`;
            bodySegs.push(segItalic(procLabel));
            if (tailParts.length > 0) {
                bodySegs.push(segPlain(`, ${tailParts.join(', ')}`));
            }
            const lastBodyText = bodySegs[bodySegs.length - 1]?.text ?? '';
            if (!/[.!?]$/.test(lastBodyText)) {
                bodySegs.push(segPlain('.'));
            }
        } else if (tailParts.length > 0) {
            bodySegs.push(segPlain(`${quoteWithCommaInside(title)} ${ensurePeriod(tailParts.join(', '))}`));
        } else {
            bodySegs.push(segPlain(quoteWithPeriodInside(title)));
        }
        if (!bareDoi && cleanUrl) {
            bodySegs.push(segPlain(` [Online]. Available: ${cleanUrl}`));
        }
    } else if (source.sourceType === 'book') {
        const cleanBookTitle = cleanStr(title).replace(/\.+$/, '') || cleanStr(title);
        bodySegs.push(segItalic(cleanBookTitle));
        if (edition) bodySegs.push(segPlain(`, ${edition}`));
        const pub = [city && publisher ? `${city}: ${publisher}` : publisher || city, dateParts.year]
            .filter(Boolean)
            .join(', ');
        if (pub) bodySegs.push(segPlain(`, ${pub}`));
        const lastBookText = bodySegs[bodySegs.length - 1]?.text ?? '';
        if (!/[.!?]$/.test(lastBookText)) {
            bodySegs.push(segPlain('.'));
        }
        if (bareDoi) bodySegs.push(segPlain(` doi: ${bareDoi}.`));
        else if (cleanUrl) bodySegs.push(segPlain(` [Online]. Available: ${cleanUrl}`));
    } else if (source.sourceType === 'chapter') {
        const validEds = getValidAuthors(source.editors);
        const edStr =
            validEds.length > 0
                ? `${validEds.map(formatIeeeAuthor).join(', ')}, ${validEds.length > 1 ? 'Eds.' : 'Ed.'}`
                : '';
        const pub = [city && publisher ? `${city}: ${publisher}` : publisher || city, dateParts.year]
            .filter(Boolean)
            .join(', ');
        const tailParts = [edStr, pub, pages ? `pp. ${pages}` : ''].filter(Boolean);

        if (container) {
            bodySegs.push(segPlain(`${quoteWithCommaInside(title)} in `));
            bodySegs.push(segItalic(container));
            if (tailParts.length > 0) {
                bodySegs.push(segPlain(`, ${tailParts.join(', ')}`));
            }
            const lastBodyText = bodySegs[bodySegs.length - 1]?.text ?? '';
            if (!/[.!?]$/.test(lastBodyText)) {
                bodySegs.push(segPlain('.'));
            }
        } else if (tailParts.length > 0) {
            bodySegs.push(segPlain(`${quoteWithCommaInside(title)} ${ensurePeriod(tailParts.join(', '))}`));
        } else {
            bodySegs.push(segPlain(quoteWithPeriodInside(title)));
        }
        if (bareDoi) bodySegs.push(segPlain(` doi: ${bareDoi}.`));
    } else {
        // website
        bodySegs.push(segPlain(`${quoteWithPeriodInside(title)} `));
        if (container && container.toLowerCase() !== authorStr.toLowerCase()) {
            bodySegs.push(segPlain(`${ensurePeriod(container)} `));
        }
        if (accessReadable) {
            bodySegs.push(segPlain(`${ensurePeriod(`Accessed: ${accessReadable}`)} `));
        }
        if (cleanUrl) {
            bodySegs.push(segPlain(`[Online]. Available: ${cleanUrl}`));
        }
    }

    const referenceBody = buildFormattedText(bodySegs);
    const reference = buildFormattedText([segPlain(`[${index}] `), ...bodySegs]);

    return {
        index,
        reference,
        referenceBody,
        inTextSingle: `[${index}]`,
        inTextRangeHint: `[${index}], [${index + 1}] or [${index}]–[${index + 2}]`,
    };
}

export function formatIeeeBibliography(sources: CitationSource[]): IeeeFormattedResult[] {
    return sources.map((src, i) => formatIeee(src, i + 1));
}

export function reorderSource<T>(items: T[], fromIndex: number, toIndex: number): T[] {
    if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= items.length ||
        toIndex >= items.length
    ) {
        return items;
    }
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
}

// ---------------------------------------------------------------------------
// Realistic Academic Sample Presets
// ---------------------------------------------------------------------------

export const CITATION_PRESETS: CitationPreset[] = [
    {
        id: 'journal-doi',
        label: 'Load Journal Sample (DOI)',
        description: 'Peer-reviewed sociology journal article with DOI, volume, issue, and pages.',
        recommendedFor: ['chicago', 'asa', 'bibtex', 'ieee'],
        source: {
            id: 'preset-journal-doi',
            sourceType: 'journal',
            authors: [{ firstName: 'Mark', middleName: 'S.', lastName: 'Granovetter' }],
            title: 'The Strength of Weak Ties',
            containerTitle: 'American Journal of Sociology',
            volume: '78',
            issue: '6',
            pages: '1360-1380',
            year: '1973',
            month: 'May',
            doi: '10.1086/225469',
            url: 'https://doi.org/10.1086/225469',
            pinpointPage: '1365',
        },
    },
    {
        id: 'book-isbn',
        label: 'Load Book Sample (ISBN)',
        description: 'Classic academic monograph with ISBN-13, edition, city, and publisher.',
        recommendedFor: ['chicago', 'asa', 'bibtex', 'ieee'],
        source: {
            id: 'preset-book-isbn',
            sourceType: 'book',
            authors: [{ firstName: 'C.', middleName: 'Wright', lastName: 'Mills' }],
            title: 'The Sociological Imagination',
            publisher: 'Oxford University Press',
            city: 'New York',
            edition: '40th anniversary',
            year: '2000',
            isbn: '978-0-19-513373-8',
            pinpointPage: '14',
        },
    },
    {
        id: 'conference-8-authors',
        label: 'Load Conference (8 Authors)',
        description: 'NeurIPS paper with 8 authors testing et al. truncation in Chicago/IEEE vs full BibTeX list.',
        recommendedFor: ['bibtex', 'ieee', 'chicago'],
        source: {
            id: 'preset-conference-8',
            sourceType: 'conference',
            authors: [
                { firstName: 'Ashish', lastName: 'Vaswani' },
                { firstName: 'Noam', lastName: 'Shazeer' },
                { firstName: 'Niki', lastName: 'Parmar' },
                { firstName: 'Jakob', lastName: 'Uszkoreit' },
                { firstName: 'Llion', lastName: 'Jones' },
                { firstName: 'Aidan', middleName: 'N.', lastName: 'Gomez' },
                { firstName: 'Lukasz', lastName: 'Kaiser' },
                { firstName: 'Illia', lastName: 'Polosukhin' },
            ],
            title: 'Attention Is All You Need',
            conferenceName: 'Advances in Neural Information Processing Systems (NeurIPS)',
            conferenceLocation: 'Long Beach, CA, USA',
            publisher: 'Curran Associates',
            pages: '5998-6008',
            year: '2017',
            month: 'December',
            url: 'https://arxiv.org/abs/1706.03762',
            pinpointPage: '6000',
        },
    },
    {
        id: 'website-org',
        label: 'Load Corporate Website',
        description: 'Technical standards webpage with an organizational author and access date.',
        recommendedFor: ['chicago', 'asa', 'ieee', 'bibtex'],
        source: {
            id: 'preset-website-org',
            sourceType: 'website',
            authors: [],
            isCorporateAuthor: true,
            corporateAuthor: 'National Institute of Standards and Technology',
            title: 'Digital Identity Guidelines: Authentication and Lifecycle Management',
            containerTitle: 'NIST Special Publication 800-63B',
            year: '2024',
            month: 'August',
            day: '20',
            url: 'https://pages.nist.gov/800-63-4/sp800-63b.html',
            accessDate: '2026-11-28',
        },
    },
    {
        id: 'chapter-edited',
        label: 'Load Edited Book Chapter',
        description: 'Book chapter with separate chapter title, edited volume title, and editors.',
        recommendedFor: ['chicago', 'asa', 'bibtex', 'ieee'],
        source: {
            id: 'preset-chapter',
            sourceType: 'chapter',
            authors: [{ firstName: 'Pierre', lastName: 'Bourdieu' }],
            editors: [{ firstName: 'John', middleName: 'G.', lastName: 'Richardson' }],
            title: 'The Forms of Capital',
            chapterTitle: 'The Forms of Capital',
            containerTitle: 'Handbook of Theory and Research for the Sociology of Education',
            pages: '241-258',
            publisher: 'Greenwood Press',
            city: 'New York',
            year: '1986',
            pinpointPage: '248',
        },
    },
    {
        id: 'journal-4-authors',
        label: 'Load 4-Author Journal',
        description: 'Multi-author STEM paper demonstrating 4-author handling across Chicago, ASA, and IEEE.',
        recommendedFor: ['asa', 'chicago', 'ieee', 'bibtex'],
        source: {
            id: 'preset-4-authors',
            sourceType: 'journal',
            authors: [
                { firstName: 'Yann', lastName: 'LeCun' },
                { firstName: 'Leon', lastName: 'Bottou' },
                { firstName: 'Yoshua', lastName: 'Bengio' },
                { firstName: 'Patrick', lastName: 'Haffner' },
            ],
            title: 'Gradient-Based Learning Applied to Document Recognition',
            containerTitle: 'Proceedings of the IEEE',
            volume: '86',
            issue: '11',
            pages: '2278-2324',
            year: '1998',
            month: 'November',
            doi: '10.1109/5.726791',
            url: 'https://doi.org/10.1109/5.726791',
            pinpointPage: '2284',
        },
    },
];

export function getPresetsForStyle(style: 'chicago' | 'asa' | 'bibtex' | 'ieee'): CitationPreset[] {
    return CITATION_PRESETS.filter((p) => p.recommendedFor.includes(style));
}
