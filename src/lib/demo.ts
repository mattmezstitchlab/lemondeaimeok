import type { Data, Link, Moment, Person, Space } from './types';
import { newMoment, uid } from './types';
import { dayStartPlus, parts, zoned } from './tz';

export interface Template {
  people: { key: string; name: string; color: string; role?: string; space?: string }[];
  spaces: { key: string; name: string; kind: string; members: string[] }[];
  moments: any[];
  links: { from: string; to: string; minGap: number; tight: boolean }[];
}

export function instantiate(tpl: Template, tz: string, now: number): { data: Data; spaces: Space[] } {
  const people: Record<string, Person> = {};
  const pid: Record<string, string> = { me: 'me' };
  for (const p of tpl.people) { const id = uid(); pid[p.key] = id; people[id] = { id, name: p.name, color: p.color, role: p.role, space: p.space, isDemo: true, visible: true }; }
  const spaces: Space[] = tpl.spaces.map((s) => ({ id: uid(), name: s.name, kind: s.kind, members: s.members.map((k) => pid[k]).filter(Boolean), visible: true, isDemo: true }));
  for (const p of Object.values(people)) if (p.space) p.space = spaces.find((s, i) => tpl.spaces[i].key === p.space)?.id;
  const moments: Record<string, Moment> = {};
  const mid: Record<string, string> = {};
  for (const t of tpl.moments) {
    const [h, mi] = String(t.at).split(':').map(Number);
    let day = t.day || 0;
    if (t.recurrence?.byday?.length) {
      for (let g = 0; g < 8; g++) {
        const dow = parts(dayStartPlus(now, day, tz), tz).dow;
        if (t.recurrence.byday.includes(dow)) break;
        day--;
      }
    }
    const p = parts(now, tz);
    const start = zoned(p.y, p.m, p.d + day, h, mi, 0, tz);
    const end = start + t.dur * 60000;
    const m = newMoment({
      start, end, owner: t.owner ? pid[t.owner] : 'me', title: t.title, description: t.description || '', category: t.category || 'moment',
      kind: t.kind || 'normal', status: t.status || 'confirmed', location: t.location || '', project: t.project, tags: t.tags || [], important: !!t.important,
      participants: (t.participants || []).map((x: any) => ({ personId: pid[x.person], perm: x.perm, rsvp: x.rsvp })).filter((x: any) => x.personId),
      tasks: (t.tasks || []).map((x: any) => ({ id: uid(), text: x.text, done: !!x.done })),
      docs: (t.docs || []).map((x: any) => ({ id: uid(), name: x.name, kind: x.kind, amount: x.amount, url: x.url })),
      media: (t.media || []).map((x: any, i: number) => ({ id: uid(), kind: x.kind, url: x.url, text: x.text, ts: end + i * 60000 })),
      messages: (t.messages || []).map((x: any) => ({ id: uid(), author: x.author === 'me' ? 'me' : pid[x.author], text: x.text, ts: start + (x.minutesAfter || 0) * 60000 })),
      finance: t.finance || null, reminders: t.reminders || [], conditions: (t.conditions || []).map((x: any) => ({ id: uid(), text: x.text, met: !!x.met })),
      recurrence: t.recurrence ? { freq: t.recurrence.freq, interval: t.recurrence.interval || 1, byday: t.recurrence.byday } : null, isDemo: true,
    });
    moments[m.id] = m; mid[t.key] = m.id;
  }
  const links: Record<string, Link> = {};
  for (const l of tpl.links) { const id = uid(); if (mid[l.from] && mid[l.to]) links[id] = { id, from: mid[l.from], to: mid[l.to], minGap: l.minGap, tight: l.tight, isDemo: true }; }
  return { data: { moments, links, people }, spaces };
}
