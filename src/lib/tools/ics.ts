import {
    addDaysToIsoDate,
    getTodayIsoLocal,
    parseCalendarDate,
    type NormalizedStudySchedule,
} from '@/lib/tools/m4-normalize';

function escapeIcsText(value: string): string {
    return value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .replace(/\\/g, '\\\\')
        .replace(/\r\n|\r|\n/g, '\\n')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,');
}

/**
 * RFC 5545 Section 3.1 line folding: max 75 octets per line,
 * continuing on subsequent lines with CRLF + single SPACE.
 */
export function foldIcsLine(line: string): string {
    const encoder = new TextEncoder();
    if (encoder.encode(line).length <= 75) return line;

    const chunks: string[] = [];
    let current = '';
    let currentBytes = 0;

    for (const char of line) {
        const charBytes = encoder.encode(char).length;
        const limit = chunks.length === 0 ? 75 : 74; // continuation line has leading ' ' (1 octet)
        if (currentBytes + charBytes > limit && current.length > 0) {
            chunks.push(chunks.length === 0 ? current : ` ${current}`);
            current = char;
            currentBytes = charBytes;
        } else {
            current += char;
            currentBytes += charBytes;
        }
    }
    if (current.length > 0) {
        chunks.push(chunks.length === 0 ? current : ` ${current}`);
    }
    return chunks.join('\r\n');
}

function formatUtcTimestamp(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    const hh = String(date.getUTCHours()).padStart(2, '0');
    const mm = String(date.getUTCMinutes()).padStart(2, '0');
    const ss = String(date.getUTCSeconds()).padStart(2, '0');
    return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function formatFloatingDateTime(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number
): string {
    return (
        String(year).padStart(4, '0') +
        String(month).padStart(2, '0') +
        String(day).padStart(2, '0') +
        'T' +
        String(hour).padStart(2, '0') +
        String(minute).padStart(2, '0') +
        String(second).padStart(2, '0')
    );
}

function computeStartAndEnd(
    dateIso: string,
    durationMinutes: number,
    startHour = 18,
    startMinute = 0
): { dtStart: string; dtEnd: string } {
    const parsed = parseCalendarDate(dateIso) ?? parseCalendarDate(getTodayIsoLocal())!;
    const safeMinutes = Math.max(15, Math.min(720, Math.round(durationMinutes || 60)));

    const startUtc = Date.UTC(parsed.year, parsed.month - 1, parsed.day, startHour, startMinute, 0);
    const endDate = new Date(startUtc + safeMinutes * 60_000);

    const dtStart = formatFloatingDateTime(
        parsed.year,
        parsed.month,
        parsed.day,
        startHour,
        startMinute,
        0
    );
    const dtEnd = formatFloatingDateTime(
        endDate.getUTCFullYear(),
        endDate.getUTCMonth() + 1,
        endDate.getUTCDate(),
        endDate.getUTCHours(),
        endDate.getUTCMinutes(),
        endDate.getUTCSeconds()
    );
    return { dtStart, dtEnd };
}

export function buildStudyScheduleIcs(schedule: NormalizedStudySchedule): string {
    const now = new Date();
    const dtStamp = formatUtcTimestamp(now);
    const calName = escapeIcsText(schedule.examTitle || 'ExamGhost Study Schedule');

    const lines: string[] = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//ExamGhost//Study Schedule Generator//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        `X-WR-CALNAME:${calName}`,
    ];

    let lastValidIso = getTodayIsoLocal();

    schedule.sessions.forEach((session, idx) => {
        const trimmedIso = session.dateIso.trim();
        const candidateIso = parseCalendarDate(trimmedIso)
            ? trimmedIso
            : addDaysToIsoDate(lastValidIso, idx === 0 ? 0 : 1);
        lastValidIso = candidateIso;

        const { dtStart, dtEnd } = computeStartAndEnd(candidateIso, session.durationMinutes);
        const focusLabel =
            session.focusType.charAt(0).toUpperCase() + session.focusType.slice(1);
        const safeDayNumber = Number.isFinite(session.dayNumber)
            ? Math.max(1, Math.trunc(session.dayNumber))
            : idx + 1;
        const summary = escapeIcsText(
            `[${focusLabel}] ${session.topic || `Study Session ${idx + 1}`}`
        );
        const taskList =
            session.tasks.length > 0
                ? session.tasks.map((t, tIdx) => `${tIdx + 1}. ${t}`).join('\n')
                : `Review ${session.topic}`;
        const description = escapeIcsText(
            `Course: ${schedule.examTitle}\nDay ${safeDayNumber} (${session.durationMinutes} min · ${focusLabel})\n\nTasks:\n${taskList}`
        );

        const uidSlug = candidateIso.replace(/-/g, '');
        const uid = `examghost-study-${uidSlug}-${safeDayNumber}-${idx + 1}@examghost.com`;

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${uid}`);
        lines.push(`DTSTAMP:${dtStamp}`);
        lines.push(`DTSTART:${dtStart}`);
        lines.push(`DTEND:${dtEnd}`);
        lines.push(`SUMMARY:${summary}`);
        lines.push(`DESCRIPTION:${description}`);
        lines.push('STATUS:CONFIRMED');
        lines.push('END:VEVENT');
    });

    lines.push('END:VCALENDAR');

    return lines.map(foldIcsLine).join('\r\n') + '\r\n';
}

export function downloadIcsFile(filename: string, icsContent: string): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const safeName = filename.endsWith('.ics') ? filename : `${filename}.ics`;
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
