import type { Moment, Recurrence } from './types';
import { newMoment } from './types';
import { dayStartPlus, zoned } from './tz';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const unesc = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
const utc = (ts: number) => new Date(ts).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
function fold(line: string) {
  const out: string[] = [];
  let l = line;
  while (l.length > 73) { out.push(l.slice(0, 73)); l = ' ' + l.slice(73); }
  out.push(l);
  return out.join('\r\n');
}

export function toICS(moments: Moment[]): string {
  const L: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HORS LOGE//Time Operating System//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:HORS LOGE'];
  const stamp = utc(Date.now());
  for (const m of moments) {
    L.push('BEGIN:VEVENT', `UID:${m.id}@horsloge`, `DTSTAMP:${stamp}`, `DTSTART:${utc(m.start)}`, `DTEND:${utc(m.end)}`, `SUMMARY:${esc(m.title)}`);
    if (m.description) L.push(`DESCRIPTION:${esc(m.description)}`);
    if (m.location) L.push(`LOCATION:${esc(m.location)}`);
    L.push(`STATUS:${m.status === 'confirmed' ? 'CONFIRMED' : 'TENTATIVE'}`, `X-HL-CATEGORY:${m.category}`, `X-HL-KIND:${m.kind}`);
    if (m.tags.length) L.push(`CATEGORIES:${m.tags.map(esc).join(',')}`);
    if (m.recurrence) {
      const r = m.recurrence;
      let rr = `RRULE:FREQ=${r.freq.toUpperCase()};INTERVAL=${r.interval || 1}`;
      if (r.byday?.length) rr += `;BYDAY=${r.byday.map((d) => DAYS[d]).join(',')}`;
      if (r.until) rr += `;UNTIL=${utc(r.until)}`;
      if (r.count) rr += `;COUNT=${r.count}`;
      L.push(rr);
      if (m.exdates.length) L.push(`EXDATE:${m.exdates.map(utc).join(',')}`);
    }
    for (const r of m.reminders) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(m.title)}`, `TRIGGER:-PT${r}M`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

function parseDate(v: string, params: string, tz: string): { ts: number; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v.trim());
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  if (m[4] == null) return { ts: zoned(y, mo, d, 0, 0, 0, tz), allDay: true };
  const [h, mi, s] = [+m[4], +m[5], +(m[6] || 0)];
  if (m[7]) return { ts: Date.UTC(y, mo - 1, d, h, mi, s), allDay: false };
  const tzid = /TZID=([^;:]+)/.exec(params)?.[1];
  try { return { ts: zoned(y, mo, d, h, mi, s, tzid || tz), allDay: false }; } catch { return { ts: zoned(y, mo, d, h, mi, s, tz), allDay: false }; }
}

export function fromICS(text: string, tz: string): Moment[] {
  const lines: string[] = [];
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    if ((raw.startsWith(' ') || raw.startsWith('\t')) && lines.length) lines[lines.length - 1] += raw.slice(1); else lines.push(raw);
  }
  const out: Moment[] = [];
  let cur: Record<string, { v: string; p: string }[]> | null = null;
  let alarm = false;
  const reminders: number[] = [];
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = {}; reminders.length = 0; continue; }
    if (line === 'BEGIN:VALARM') { alarm = true; continue; }
    if (line === 'END:VALARM') { alarm = false; continue; }
    if (line === 'END:VEVENT' && cur) {
      const g = (k: string) => cur![k]?.[0];
      const ds = g('DTSTART');
      if (ds) {
        const st = parseDate(ds.v, ds.p, tz);
        const de = g('DTEND');
        let en = de ? parseDate(de.v, de.p, tz)?.ts : undefined;
        const du = g('DURATION')?.v;
        if (en == null && du) { const dm = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(du); if (dm) en = (st as { ts: number }).ts + ((+dm[1] || 0) * 1440 + (+dm[2] || 0) * 60 + (+dm[3] || 0)) * 60000; }
        if (st) {
          if (en == null) en = st.allDay ? dayStartPlus(st.ts, 1, tz) : st.ts + 3600000;
          let rec: Recurrence | null = null;
          const rr = g('RRULE')?.v;
          if (rr) {
            const kv = Object.fromEntries(rr.split(';').map((x) => x.split('=')));
            const fr = String(kv.FREQ || '').toLowerCase();
            if (['daily', 'weekly', 'monthly', 'yearly'].includes(fr)) {
              rec = { freq: fr as Recurrence['freq'], interval: parseInt(kv.INTERVAL || '1', 10) || 1 };
              if (kv.BYDAY) rec.byday = String(kv.BYDAY).split(',').map((d: string) => DAYS.indexOf(d.slice(-2))).filter((x: number) => x >= 0);
              if (kv.COUNT) rec.count = parseInt(kv.COUNT, 10);
              if (kv.UNTIL) rec.until = parseDate(String(kv.UNTIL), '', tz)?.ts ?? null;
            }
          }
          const ex = (cur['EXDATE'] || []).flatMap((e) => e.v.split(',').map((x) => parseDate(x, e.p, tz)?.ts).filter((x): x is number => x != null));
          out.push(newMoment({
            start: st.ts, end: Math.max(en, st.ts + 60000), title: unesc(g('SUMMARY')?.v || 'Sans titre'), description: unesc(g('DESCRIPTION')?.v || ''), location: unesc(g('LOCATION')?.v || ''),
            status: g('STATUS')?.v === 'TENTATIVE' ? 'tentative' : 'confirmed', category: (['moment', 'projet', 'evenement'].includes(g('X-HL-CATEGORY')?.v || '') ? g('X-HL-CATEGORY')!.v : 'evenement') as Moment['category'],
            kind: g('X-HL-KIND')?.v === 'travel' ? 'travel' : 'normal', tags: (g('CATEGORIES')?.v || '').split(',').map((x) => unesc(x).trim()).filter(Boolean),
            recurrence: rec, exdates: ex, reminders: [...reminders],
          }));
        }
      }
      cur = null; continue;
    }
    if (!cur) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const head = line.slice(0, i), v = line.slice(i + 1);
    const [name, ...pr] = head.split(';');
    if (alarm) { if (name === 'TRIGGER') { const m = /-PT(\d+)([MHD])/.exec(v); if (m) reminders.push(+m[1] * (m[2] === 'H' ? 60 : m[2] === 'D' ? 1440 : 1)); } continue; }
    (cur[name.toUpperCase()] ||= []).push({ v, p: pr.join(';') });
  }
  return out;
}
