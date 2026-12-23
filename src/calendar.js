const minute = 60_000;
const dateTime = (time) => new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const escapeValue = (value) => value.replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, '\\n');

export function quickCallFile(record, startsAt, now = Date.now()) {
  const start = Date.parse(startsAt);
  if (!Number.isFinite(start)) throw new Error('Choose a call date and time.');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Creator Desk//Quick call//EN',
    'BEGIN:VEVENT', `UID:${escapeValue(record.id)}-${start}@creator-desk.local`,
    `DTSTAMP:${dateTime(now)}`, `DTSTART:${dateTime(start)}`, `DTEND:${dateTime(start + 15 * minute)}`,
    `SUMMARY:${escapeValue(`Creator quick call · ${record.name.slice(0, 50)}`)}`,
    'DESCRIPTION:Discuss goals and availability for the creator trial.',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
