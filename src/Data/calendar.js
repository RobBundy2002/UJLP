const escapeText = value => String(value || '').replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');

// Calendar lines are folded at 75 UTF-8 bytes, including continuation whitespace.
function foldLine(line) {
    const encoder = new TextEncoder();
    let result = '';
    let size = 0;
    for (const character of line) {
        const length = encoder.encode(character).length;
        if (size + length > 75) {
            result += '\r\n ';
            size = 1;
        }
        result += character;
        size += length;
    }
    return result;
}

export function calendarFile({ id, title, description, date }) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Choose an event date.');
    const start = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== date) throw new Error('Choose a valid event date.');
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    const compact = value => value.toISOString().slice(0, 10).replaceAll('-', '');
    return [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UJLP//Events//EN', 'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT', `UID:${encodeURIComponent(id || title)}-${compact(start)}@ujlawandpolitics.org`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
        `DTSTART;VALUE=DATE:${compact(start)}`, `DTEND;VALUE=DATE:${compact(end)}`,
        `SUMMARY:${escapeText(title)}`, `DESCRIPTION:${escapeText(description)}`,
        'END:VEVENT', 'END:VCALENDAR', ''
    ].map(foldLine).join('\r\n');
}
