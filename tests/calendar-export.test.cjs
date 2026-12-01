const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { eventFor, googleCalendarUrl, buildIcs } = require('../calendar-export.js');
const exam = { kind: 'exam', name: '期末考', course: '電路學', eventId: 'exam:1:final',
  deadline: new Date(2026, 11, 22, 8).getTime(), timeKnown: 'date-only' };
test('date-only exams become all-day calendar events', () => {
  const event = eventFor(exam);
  assert.equal(event.allDay, true);
  const google = new URL(googleCalendarUrl(exam, 'Asia/Taipei'));
  assert.equal(google.searchParams.get('dates'), '20261222/20261223');
  assert.equal(google.searchParams.get('text'), '電路學｜期末考');
  const ics = buildIcs(exam);
  assert.match(ics, /DTSTART;VALUE=DATE:20261222\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20261223\r\n/);
});
test('known times and locations survive export', () => {
  const start = new Date(2026, 11, 22, 9);
  const end = new Date(2026, 11, 22, 11);
  const item = { ...exam, deadline: start.getTime(), endTime: end.getTime(), timeKnown: 'exact', location: 'ED117' };
  assert.equal(new URL(googleCalendarUrl(item, 'Asia/Taipei')).searchParams.get('dates'), '20261222T090000/20261222T110000');
  assert.match(buildIcs(item), /LOCATION:ED117/);
  assert.equal(eventFor(item).end.getTime(), end.getTime());
});
test('estimated class time and missing end time carry warnings', () => {
  const e = eventFor({ ...exam, timeKnown: 'class-slot' });
  assert.equal(e.end.getTime() - e.start.getTime(), 120 * 60000);
  assert.match(e.description, /推估/);
});
test('unsafe source links are excluded and ICS escapes embedded newlines', () => {
  const item = { ...exam, name: '報告;A,\n第二行', url: 'javascript:alert(1)' };
  const ics = buildIcs(item).replace(/\r\n /g, '');
  assert.match(ics, /SUMMARY:電路學｜報告\\;A\\,\\n第二行/);
  assert.doesNotMatch(ics, /javascript:alert/);
});
test('both extension panels load export module without new OAuth permissions', () => {
  const root = path.join(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.ok(manifest.content_scripts[0].js.indexOf('calendar-export.js') < manifest.content_scripts[0].js.indexOf('content.js'));
  assert.ok(!manifest.permissions.includes('identity'));
  const html = fs.readFileSync(path.join(root, 'all-sites-panel.html'), 'utf8');
  assert.ok(html.indexOf('calendar-export.js') < html.indexOf('content.js'));
});
