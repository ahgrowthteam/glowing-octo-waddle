import type { VennDiagramResult } from '@/lib/tools/openrouter';

export type VennSetId = 'A' | 'B' | 'C';
export type VennIntersectionId = 'AB' | 'AC' | 'BC' | 'ABC';
export type VennRegionId = VennSetId | VennIntersectionId;

export interface NormalizedVennSet {
    id: VennSetId;
    label: string;
    uniqueItems: string[];
}

export interface NormalizedVennIntersection {
    region: VennIntersectionId;
    label: string;
    items: string[];
}

export interface NormalizedVennData {
    title: string;
    circleCount: 2 | 3;
    sets: NormalizedVennSet[];
    intersections: NormalizedVennIntersection[];
    studyTakeaway: string;
}

function asNonEmptyString(value: unknown, fallback = ''): string {
    if (typeof value === 'string') {
        const trimmed = value.trim();
        return trimmed || fallback;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
    }
    return fallback;
}

function asCleanItems(value: unknown): string[] {
    if (Array.isArray(value)) {
        const out: string[] = [];
        for (const entry of value) {
            if (typeof entry === 'string') {
                const t = entry.trim();
                if (t) out.push(t);
            } else if (entry && typeof entry === 'object') {
                const obj = entry as Record<string, unknown>;
                const text = asNonEmptyString(obj.label ?? obj.text ?? obj.item ?? obj.name);
                if (text) out.push(text);
            }
        }
        return out;
    }
    if (typeof value === 'string') {
        return value
            .split(/\r?\n|;|•/)
            .map((s) => s.trim())
            .filter(Boolean);
    }
    return [];
}

function normalizeSetId(rawId: unknown, index: number): VennSetId | null {
    const s = asNonEmptyString(rawId).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s === 'A' || s === '1' || s === 'SETA') return 'A';
    if (s === 'B' || s === '2' || s === 'SETB') return 'B';
    if (s === 'C' || s === '3' || s === 'SETC') return 'C';
    if (index === 0) return 'A';
    if (index === 1) return 'B';
    if (index === 2) return 'C';
    return null;
}

function normalizeRegionId(rawRegion: unknown): VennIntersectionId | null {
    const raw = asNonEmptyString(rawRegion).toUpperCase();
    if (!raw) return null;

    if (
        raw.includes('ALL THREE') ||
        /\bALL\s+3\b/.test(raw) ||
        raw.includes('SHARED ALL') ||
        raw.includes('SHARED BY ALL') ||
        raw === 'ALL' ||
        /\bCENTER\b/.test(raw) ||
        /\bMIDDLE\b/.test(raw)
    ) {
        return 'ABC';
    }

    // Strip negated clauses such as "(not C)", "(C excluded)", "but not in C", "excluding C", "without A"
    const withoutNegated = raw
        .replace(/\(\s*(?:NOT|EXCEPT|EXCLUDING|WITHOUT|MINUS)\b[^)]*\)/g, ' ')
        .replace(
            /\(\s*(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123])(?:\s*(?:AND|OR|,|&)\s*(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123]))*\s+(?:EXCLUDED|OMITTED|NOT\s+INCLUDED)\s*\)/g,
            ' '
        )
        .replace(
            /\b(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123])\s+(?:EXCLUDED|OMITTED|NOT\s+INCLUDED)\b/g,
            ' '
        )
        .replace(
            /\b(?:BUT\s+)?(?:NOT|EXCEPT|EXCLUDING|WITHOUT|MINUS)\s+(?:(?:IN|FROM|FOR|OF)\s+)?(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123])(?:\s*(?:AND|OR|,|&)\s*(?:(?:IN|FROM|FOR|OF)\s+)?(?:(?:SET|CIRCLE)\s*)?(?:[ABC]|[123]))*\b/g,
            ' '
        );

    let hasA = false;
    let hasB = false;
    let hasC = false;

    const addLetter = (letter: string) => {
        if (letter === 'A' || letter === '1') hasA = true;
        else if (letter === 'B' || letter === '2') hasB = true;
        else if (letter === 'C' || letter === '3') hasC = true;
    };

    const compact = withoutNegated.replace(/[∩∪&+/,\-\s()]/g, '');
    if (/^[ABC]{2,3}$/.test(compact)) {
        for (const ch of compact) addLetter(ch);
    } else {
        const compactMatches = withoutNegated.match(
            /\b(?:AB|BA|AC|CA|BC|CB|ABC|ACB|BAC|BCA|CAB|CBA)\b/g
        );
        if (compactMatches) {
            for (const token of compactMatches) {
                for (const ch of token) addLetter(ch);
            }
        }

        const setLetterMatches = withoutNegated.matchAll(/\b(?:(?:SET|CIRCLE)\s*)?([ABC])\b/g);
        for (const match of setLetterMatches) {
            addLetter(match[1]);
        }

        const setDigitMatches = withoutNegated.matchAll(/\b(?:SET|CIRCLE)\s*([123])\b/g);
        for (const match of setDigitMatches) {
            addLetter(match[1]);
        }
    }

    if (hasA && hasB && hasC) return 'ABC';
    if (hasA && hasB) return 'AB';
    if (hasA && hasC) return 'AC';
    if (hasB && hasC) return 'BC';
    return null;
}

export function normalizeVennResult(
    raw: unknown,
    circleCountHint?: 2 | 3
): NormalizedVennData {
    const obj = raw && typeof raw === 'object' && !Array.isArray(raw)
        ? (raw as Record<string, unknown>)
        : {};

    const rawSets = Array.isArray(obj.sets) ? obj.sets : [];
    const rawIntersections = Array.isArray(obj.intersections) ? obj.intersections : [];

    const setMap = new Map<VennSetId, NormalizedVennSet>();
    rawSets.forEach((entry, idx) => {
        if (!entry || typeof entry !== 'object') return;
        const rec = entry as Record<string, unknown>;
        const id = normalizeSetId(rec.id, idx);
        if (!id) return;
        const label = asNonEmptyString(rec.label, `Topic ${id}`);
        const uniqueItems = asCleanItems(rec.uniqueItems ?? rec.items);
        const existing = setMap.get(id);
        if (existing) {
            setMap.set(id, {
                id,
                label: existing.label || label,
                uniqueItems: [...existing.uniqueItems, ...uniqueItems],
            });
        } else {
            setMap.set(id, { id, label, uniqueItems });
        }
    });

    const intersectionMap = new Map<VennIntersectionId, NormalizedVennIntersection>();
    for (const entry of rawIntersections) {
        if (!entry || typeof entry !== 'object') continue;
        const rec = entry as Record<string, unknown>;
        const region = normalizeRegionId(rec.region);
        if (!region) continue;
        const items = asCleanItems(rec.items ?? rec.sharedItems);
        const label = asNonEmptyString(rec.label, defaultIntersectionLabel(region));
        const existing = intersectionMap.get(region);
        if (existing) {
            intersectionMap.set(region, {
                region,
                label: existing.label || label,
                items: [...existing.items, ...items],
            });
        } else {
            intersectionMap.set(region, { region, label, items });
        }
    }

    const hasThirdSignal =
        setMap.has('C') ||
        intersectionMap.has('AC') ||
        intersectionMap.has('BC') ||
        intersectionMap.has('ABC');

    const circleCount: 2 | 3 = circleCountHint ?? (hasThirdSignal ? 3 : 2);
    const setOrder: VennSetId[] = circleCount === 3 ? ['A', 'B', 'C'] : ['A', 'B'];
    const intersectionOrder: VennIntersectionId[] =
        circleCount === 3 ? ['AB', 'AC', 'BC', 'ABC'] : ['AB'];

    const sets: NormalizedVennSet[] = setOrder.map((id) => {
        const found = setMap.get(id);
        return (
            found ?? {
                id,
                label: `Topic ${id}`,
                uniqueItems: [],
            }
        );
    });

    const intersections: NormalizedVennIntersection[] = intersectionOrder.map((region) => {
        const found = intersectionMap.get(region);
        return (
            found ?? {
                region,
                label: defaultIntersectionLabel(region, sets),
                items: [],
            }
        );
    });

    return {
        title: asNonEmptyString(obj.title, 'Concept Comparison Diagram'),
        circleCount,
        sets,
        intersections,
        studyTakeaway: asNonEmptyString(
            obj.studyTakeaway,
            'Review the shared overlaps alongside each topic’s unique traits.'
        ),
    };
}

function defaultIntersectionLabel(
    region: VennIntersectionId,
    sets?: NormalizedVennSet[]
): string {
    const labelA = sets?.find((s) => s.id === 'A')?.label ?? 'Topic A';
    const labelB = sets?.find((s) => s.id === 'B')?.label ?? 'Topic B';
    const labelC = sets?.find((s) => s.id === 'C')?.label ?? 'Topic C';
    switch (region) {
        case 'AB':
            return `${labelA} & ${labelB}`;
        case 'AC':
            return `${labelA} & ${labelC}`;
        case 'BC':
            return `${labelB} & ${labelC}`;
        case 'ABC':
            return 'Shared across all three';
    }
}

function stripInvalidXmlChars(text: string): string {
    let out = '';
    for (let i = 0; i < text.length; i += 1) {
        const code = text.charCodeAt(i);
        if (
            (code >= 0x0000 && code <= 0x0008) ||
            code === 0x000b ||
            code === 0x000c ||
            (code >= 0x000e && code <= 0x001f) ||
            code === 0x007f ||
            code === 0xfffe ||
            code === 0xffff
        ) {
            continue;
        }
        if (code >= 0xd800 && code <= 0xdbff) {
            const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;
            if (next >= 0xdc00 && next <= 0xdfff) {
                out += text[i] + text[i + 1];
                i += 1;
            }
            continue;
        }
        if (code >= 0xdc00 && code <= 0xdfff) {
            continue;
        }
        out += text[i];
    }
    return out;
}

function escapeXml(text: string): string {
    return stripInvalidXmlChars(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function wrapTextToLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const words = clean.split(' ');
    const lines: string[] = [];
    let current = '';

    for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (candidate.length <= maxCharsPerLine) {
            current = candidate;
        } else {
            if (current) {
                lines.push(current);
                current = word.length > maxCharsPerLine ? `${word.slice(0, maxCharsPerLine - 1)}…` : word;
            } else {
                lines.push(`${word.slice(0, maxCharsPerLine - 1)}…`);
                current = '';
            }
            if (lines.length >= maxLines) break;
        }
    }

    if (current && lines.length < maxLines) {
        lines.push(current);
    }

    if (lines.length > maxLines) {
        lines.length = maxLines;
    }

    return lines;
}

interface RegionTextBlock {
    region: VennRegionId;
    cx: number;
    cy: number;
    maxChars: number;
    maxTotalLines: number;
    items: string[];
    accentColor: string;
    heading?: string;
}

function renderRegionItemsSvg(block: RegionTextBlock, isHighlighted: boolean): string {
    const items = block.items;
    const lineHeight = 17;
    const fontSize = 12.5;
    const linesToDraw: { text: string; isBulletStart: boolean; isMuted?: boolean }[] = [];

    if (items.length === 0) {
        linesToDraw.push({ text: 'No items listed', isBulletStart: false, isMuted: true });
    } else {
        for (let i = 0; i < items.length; i += 1) {
            const wrapped = wrapTextToLines(items[i], block.maxChars, 2);
            for (let j = 0; j < wrapped.length; j += 1) {
                if (linesToDraw.length >= block.maxTotalLines) break;
                linesToDraw.push({
                    text: j === 0 ? `• ${wrapped[j]}` : `  ${wrapped[j]}`,
                    isBulletStart: j === 0,
                });
            }
            if (linesToDraw.length >= block.maxTotalLines) {
                const remaining = items.length - (i + 1);
                if (remaining > 0) {
                    linesToDraw[linesToDraw.length - 1] = {
                        text: `+${remaining} more (see list below)`,
                        isBulletStart: false,
                        isMuted: true,
                    };
                }
                break;
            }
        }
    }

    const totalHeight = linesToDraw.length * lineHeight + (block.heading ? 22 : 0);
    const startY = block.cy - totalHeight / 2 + 12;

    const parts: string[] = [];
    if (isHighlighted) {
        parts.push(
            `<rect x="${block.cx - 84}" y="${startY - 18}" width="168" height="${totalHeight + 16}" rx="12" fill="#FFFFFF" fill-opacity="0.88" stroke="${block.accentColor}" stroke-width="1.5" />`
        );
    }

    let cursorY = startY;
    if (block.heading) {
        parts.push(
            `<text x="${block.cx}" y="${cursorY}" text-anchor="middle" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="${block.accentColor}">${escapeXml(block.heading)}</text>`
        );
        cursorY += 20;
    }

    for (const line of linesToDraw) {
        parts.push(
            `<text x="${block.cx}" y="${cursorY}" text-anchor="middle" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${line.isMuted ? '500' : '500'}" fill="${line.isMuted ? '#5E626B' : '#101114'}">${escapeXml(line.text)}</text>`
        );
        cursorY += lineHeight;
    }

    return parts.join('\n  ');
}

export function buildVennSvgString(
    data: NormalizedVennData,
    options?: { activeRegion?: VennRegionId | null }
): string {
    const active = options?.activeRegion ?? null;
    const setA = data.sets.find((s) => s.id === 'A') ?? { id: 'A' as const, label: 'Topic A', uniqueItems: [] };
    const setB = data.sets.find((s) => s.id === 'B') ?? { id: 'B' as const, label: 'Topic B', uniqueItems: [] };
    const setC = data.sets.find((s) => s.id === 'C') ?? { id: 'C' as const, label: 'Topic C', uniqueItems: [] };

    const getInt = (region: VennIntersectionId) =>
        data.intersections.find((i) => i.region === region)?.items ?? [];

    const titleShort = wrapTextToLines(data.title, 62, 1)[0] ?? 'Venn Diagram';
    const descText = `${data.circleCount}-circle Venn diagram comparing ${data.sets
        .map((s) => s.label)
        .join(', ')}.`;

    if (data.circleCount === 2) {
        const w = 880;
        const h = 540;
        const activeA = active === 'A' || active === 'AB';
        const activeB = active === 'B' || active === 'AB';

        const blocks: RegionTextBlock[] = [
            {
                region: 'A',
                cx: 245,
                cy: 305,
                maxChars: 22,
                maxTotalLines: 10,
                items: setA.uniqueItems,
                accentColor: '#3B5BDB',
            },
            {
                region: 'AB',
                cx: 440,
                cy: 305,
                maxChars: 17,
                maxTotalLines: 9,
                items: getInt('AB'),
                accentColor: '#101114',
                heading: 'Shared',
            },
            {
                region: 'B',
                cx: 635,
                cy: 305,
                maxChars: 22,
                maxTotalLines: 10,
                items: setB.uniqueItems,
                accentColor: '#0F9D68',
            },
        ];

        const labelALines = wrapTextToLines(setA.label, 24, 2);
        const labelBLines = wrapTextToLines(setB.label, 24, 2);

        return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(descText)}">
  <title>${escapeXml(data.title)}</title>
  <desc>${escapeXml(descText)}</desc>
  <rect x="0" y="0" width="${w}" height="${h}" rx="20" fill="#FAF8F5" />
  <rect x="12" y="12" width="${w - 24}" height="${h - 24}" rx="16" fill="#FFFFFF" stroke="#E6E4DF" stroke-width="1.5" />
  <text x="${w / 2}" y="48" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="20" font-weight="700" fill="#101114">${escapeXml(titleShort)}</text>
  <circle cx="335" cy="300" r="190" fill="#3B5BDB" fill-opacity="${activeA ? '0.18' : '0.09'}" stroke="#3B5BDB" stroke-width="${active === 'A' ? '3.5' : '2.2'}" />
  <circle cx="545" cy="300" r="190" fill="#0F9D68" fill-opacity="${activeB ? '0.18' : '0.09'}" stroke="#0F9D68" stroke-width="${active === 'B' ? '3.5' : '2.2'}" />
  ${labelALines
      .map(
          (line, idx) =>
              `<text x="245" y="${84 + idx * 18}" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="15" font-weight="700" fill="#2B44B8">${escapeXml(line)}</text>`
      )
      .join('\n  ')}
  ${labelBLines
      .map(
          (line, idx) =>
              `<text x="635" y="${84 + idx * 18}" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="15" font-weight="700" fill="#0B7A50">${escapeXml(line)}</text>`
      )
      .join('\n  ')}
  ${blocks.map((b) => renderRegionItemsSvg(b, active === b.region)).join('\n  ')}
  <text x="${w / 2}" y="${h - 22}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#5E626B">ExamGhost Free Study Tools · examghost.com</text>
</svg>`;
    }

    // 3-circle diagram
    const w = 920;
    const h = 680;
    const activeA = active === 'A' || active === 'AB' || active === 'AC' || active === 'ABC';
    const activeB = active === 'B' || active === 'AB' || active === 'BC' || active === 'ABC';
    const activeC = active === 'C' || active === 'AC' || active === 'BC' || active === 'ABC';

    const blocks: RegionTextBlock[] = [
        {
            region: 'A',
            cx: 275,
            cy: 215,
            maxChars: 18,
            maxTotalLines: 7,
            items: setA.uniqueItems,
            accentColor: '#2B44B8',
        },
        {
            region: 'B',
            cx: 645,
            cy: 215,
            maxChars: 18,
            maxTotalLines: 7,
            items: setB.uniqueItems,
            accentColor: '#0B7A50',
        },
        {
            region: 'C',
            cx: 460,
            cy: 515,
            maxChars: 22,
            maxTotalLines: 6,
            items: setC.uniqueItems,
            accentColor: '#6D28D9',
        },
        {
            region: 'AB',
            cx: 460,
            cy: 196,
            maxChars: 15,
            maxTotalLines: 5,
            items: getInt('AB'),
            accentColor: '#101114',
            heading: 'A & B',
        },
        {
            region: 'AC',
            cx: 340,
            cy: 392,
            maxChars: 15,
            maxTotalLines: 5,
            items: getInt('AC'),
            accentColor: '#101114',
            heading: 'A & C',
        },
        {
            region: 'BC',
            cx: 580,
            cy: 392,
            maxChars: 15,
            maxTotalLines: 5,
            items: getInt('BC'),
            accentColor: '#101114',
            heading: 'B & C',
        },
        {
            region: 'ABC',
            cx: 460,
            cy: 328,
            maxChars: 14,
            maxTotalLines: 4,
            items: getInt('ABC'),
            accentColor: '#101114',
            heading: 'All 3',
        },
    ];

    const labelALines = wrapTextToLines(setA.label, 24, 2);
    const labelBLines = wrapTextToLines(setB.label, 24, 2);
    const labelCLines = wrapTextToLines(setC.label, 34, 2);

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(descText)}">
  <title>${escapeXml(data.title)}</title>
  <desc>${escapeXml(descText)}</desc>
  <rect x="0" y="0" width="${w}" height="${h}" rx="20" fill="#FAF8F5" />
  <rect x="12" y="12" width="${w - 24}" height="${h - 24}" rx="16" fill="#FFFFFF" stroke="#E6E4DF" stroke-width="1.5" />
  <text x="${w / 2}" y="46" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="20" font-weight="700" fill="#101114">${escapeXml(titleShort)}</text>
  <circle cx="355" cy="265" r="175" fill="#3B5BDB" fill-opacity="${activeA ? '0.17' : '0.09'}" stroke="#3B5BDB" stroke-width="${active === 'A' ? '3.5' : '2.2'}" />
  <circle cx="565" cy="265" r="175" fill="#0F9D68" fill-opacity="${activeB ? '0.17' : '0.09'}" stroke="#0F9D68" stroke-width="${active === 'B' ? '3.5' : '2.2'}" />
  <circle cx="460" cy="435" r="175" fill="#7C3AED" fill-opacity="${activeC ? '0.16' : '0.08'}" stroke="#7C3AED" stroke-width="${active === 'C' ? '3.5' : '2.2'}" />
  ${labelALines
      .map(
          (line, idx) =>
              `<text x="195" y="${78 + idx * 17}" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="14.5" font-weight="700" fill="#2B44B8">${escapeXml(line)}</text>`
      )
      .join('\n  ')}
  ${labelBLines
      .map(
          (line, idx) =>
              `<text x="725" y="${78 + idx * 17}" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="14.5" font-weight="700" fill="#0B7A50">${escapeXml(line)}</text>`
      )
      .join('\n  ')}
  ${labelCLines
      .map(
          (line, idx) =>
              `<text x="460" y="${632 + idx * 16}" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="14.5" font-weight="700" fill="#6D28D9">${escapeXml(line)}</text>`
      )
      .join('\n  ')}
  ${blocks.map((b) => renderRegionItemsSvg(b, active === b.region)).join('\n  ')}
  <text x="${w - 28}" y="${h - 20}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#5E626B">examghost.com</text>
</svg>`;
}

export function exportVennSvg(svgString: string, filename = 'venn-diagram.svg'): void {
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportVennPng(
    svgString: string,
    filename = 'venn-diagram.png',
    circleCount: 2 | 3 = 2,
    scale = 2
): Promise<void> {
    const width = circleCount === 3 ? 920 : 880;
    const height = circleCount === 3 ? 680 : 540;

    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error('Failed to render SVG into image buffer.'));
            image.src = svgUrl;
        });

        const canvas = document.createElement('canvas');
        canvas.width = width * scale;
        canvas.height = height * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('Canvas 2D context is unavailable in this browser.');
        }
        ctx.fillStyle = '#FAF8F5';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);

        const pngBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error('Browser could not encode PNG output.'));
            }, 'image/png');
        });

        const pngUrl = URL.createObjectURL(pngBlob);
        try {
            const link = document.createElement('a');
            link.href = pngUrl;
            link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
            document.body.appendChild(link);
            link.click();
            link.remove();
        } finally {
            setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        }
    } finally {
        URL.revokeObjectURL(svgUrl);
    }
}

export function formatVennText(data: NormalizedVennData): string {
    const lines: string[] = [`# ${data.title}`, ''];
    for (const s of data.sets) {
        lines.push(`## ${s.label} (Unique)`);
        if (s.uniqueItems.length === 0) {
            lines.push('- None listed');
        } else {
            for (const item of s.uniqueItems) lines.push(`- ${item}`);
        }
        lines.push('');
    }
    for (const inter of data.intersections) {
        lines.push(`## Shared (${inter.region}: ${inter.label})`);
        if (inter.items.length === 0) {
            lines.push('- None listed');
        } else {
            for (const item of inter.items) lines.push(`- ${item}`);
        }
        lines.push('');
    }
    lines.push('## Study Takeaway', data.studyTakeaway);
    return lines.join('\n');
}

export type RawVennInput = VennDiagramResult;
