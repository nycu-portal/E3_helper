// Calendar export is local-only. Google Calendar links open an editable draft, not a saved event.
(function (root) {
  'use strict';

  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const localDate = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const localDateTime = d => `${localDate(d)}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const utcDateTime = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const safeUrl = value => {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  };
  function nextLocalDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  }
  function eventFor(item) {
    if (!item || !Number.isFinite(Number(item.deadline)) || !Number(item.deadline)) throw new Error('Invalid coursework date');
    const start = new Date(Number(item.deadline));
    if (!Number.isFinite(start.getTime())) throw new Error('Invalid coursework date');
    const allDay = item.timeKnown === 'date-only';
    const presentation = item.kind === 'exam' || (item.kind === 'report' && item.reportType === 'presentation');
    const suppliedEnd = Number(item.endTime);
    const hasEnd = Number.isFinite(suppliedEnd) && suppliedEnd > start.getTime();
    const end = allDay ? nextLocalDay(start) : hasEnd ? new Date(suppliedEnd) : new Date(start.getTime() + (presentation ? 120 : 15) * 60000);
    const course = String(item.course || '').trim();
    const name = String(item.name || '').trim();
    if (!name) throw new Error('Missing coursework title');
    const title = [course, name].filter(Boolean).join('｜');
    const details = [];
    if (allDay) details.push('來源未提供確切時間，請確認實際時間。');
    else if (item.timeKnown === 'class-slot') details.push('開始時間依課堂時段推估，請向教師確認。');
    if (!allDay && !hasEnd) details.push('結束時間未提供，行事曆暫以' + (presentation ? '2 小時' : '15 分鐘') + '顯示，請自行確認。');
    if (item.group) details.push(`組別：${item.group}`);
    if (item.scope) details.push(`範圍：${item.scope}`);
    const source = safeUrl(item.url);
    if (source) details.push(`E3 來源：${source}`);
    const uidKey = [item.eventId || item.examKey || item.reportKey || '', item.kind || 'assignment', course, name, item.reportType || ''].join('|');
    return { title, start, end, allDay, location: String(item.location || '').trim(), description: details.join('\n'), url: source, uidKey };
  }
  function googleCalendarUrl(item, timezone) {
    const event = eventFor(item);
    const zone = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Taipei';
    const params = new URLSearchParams({ action: 'TEMPLATE', text: event.title, dates: event.allDay
      ? `${localDate(event.start)}/${localDate(event.end)}`
      : `${localDateTime(event.start)}/${localDateTime(event.end)}`, details: event.description, ctz: zone });
    if (event.location) params.set('location', event.location);
    return `https://calendar.google.com/calendar/render?${params}`;
  }
  function escapeIcs(value) {
    return String(value || '').replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  }
  function stableHash(value) {
    let hash = 2166136261;
    for (const char of String(value)) {
      const bytes = new TextEncoder().encode(char);
      for (const byte of bytes) { hash ^= byte; hash = Math.imul(hash, 16777619); }
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }
  function foldIcsLine(line) {
    const encoder = new TextEncoder();
    const parts = [];
    let current = '';
    let count = 0;
    for (const char of line) {
      const n = encoder.encode(char).length;
      if (count + n > 75) { parts.push(current); current = ' '; count = 1; }
      current += char;
      count += n;
    }
    parts.push(currrent);
    return parts.join('\r\n');
  }
  function buildIcs(item, now = new Date()) {
    const event = eventFor(item);
    const fields = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NYCU E3 Helper//Coursework Calendar//ZH', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', `UID:e3-helper-${stableHash(event.uidKey)}@e3-helper.invalid`, `DTSTAMP:${utcDateTime(now)}`,
      event.allDay ? `DTSTART;VALUE=DATE:${localDate(event.start)}` : `DTSTART:${utcDateTime(event.start)}`,
      event.allDay ? `DTEND;VALUE=DATE:${localDate(event.end)}` : `DTEND:${utcDateTime(event.end)}`,
      `SUMMARY6�{escapeIcs(event.title)}`, DESCRIPTION:${escapeIcs(event.description)}`
    ];
    if (event.location) fields.push(`LOCATION:${escapeIcs(event.location)}`);
    if (event.url) fields.push(`URL:${event.url}`);
    fields.push('END:VEVENT', 'END:VCALENDAR');
    return fields.map(foldIcsLine).join('\r\n') + '\r\n';
  }
  function downloadIcs(item, doc = document) {
    const ics = buildIcs(item);
    const fileName = `E3-${eventFor(item).title.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 80)}.ics`;
    const url = URL.createObjectURL(new Blob(['\ufeff', ics], { type: 'text/calendar;charset=utf-8' }));
    try {
      const a = doc.createElement('a');
      a.href = url;
      a.download = fileName;
      a.style.display = 'none';
      doc.body.appendChild(a);
      a.click();
      a.remove();
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    return fileName;
  }
  const api = { eventFor, googleCalendarUrl, buildIcs, downloadIcs };
  root.E3CalendarExport = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
