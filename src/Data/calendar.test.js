import { calendarFile } from './calendar';

test('calendar uses the event date, exclusive next day, escaped text and folded UTF-8 lines', () => {
    const file = calendarFile({ id: 'event-1', title: 'Meeting; notes, next steps', description: 'First\nSecond\rATTENDEE:untrusted', date: '2026-12-31' });
    expect(file).toContain('DTSTART;VALUE=DATE:20261231\r\n');
    expect(file).toContain('DTEND;VALUE=DATE:20270101\r\n');
    expect(file).toContain('SUMMARY:Meeting\\; notes\\, next steps');
    expect(file).toContain('DESCRIPTION:First\\nSecond\\nATTENDEE:untrusted');
    const long = calendarFile({ id: 'event-2', title: 'Résumé '.repeat(40), date: '2028-02-29' });
    expect(long).toContain('DTEND;VALUE=DATE:20280301');
    expect(long.split('\r\n').every(line => new TextEncoder().encode(line).length <= 75)).toBe(true);
    expect(() => calendarFile({ date: '2026-02-30' })).toThrow('valid event date');
    expect(() => calendarFile({ date: '' })).toThrow('event date');
});
