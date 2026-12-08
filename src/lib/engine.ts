import type { Assumed, Change, Conflict, Data, Link, Moment, Person, Proposal, Settings, Universe, Venue } from './types';
import { newMoment, uid } from './types';
import { intlLocale } from './i18n';
import { instancesIn } from './recurrence';
import { dur, parts, zoned, dayStart, dayStartPlus } from './tz';

const DAY = 864e5;
const Q = 900000;

export const own = (d: Data, u: Universe = 'life') => Object.values(d.moments).filter((m) => m.owner === 'me' && (m.universe || 'life') === u);
/**
 * La fenêtre où les conflits sont regardés.
 *
 * En mode mariage, elle couvre le jour J — y compris quand il est passé. Avant,
 * la borne haute était `date + 2 j` et la borne basse `now − 1 j` : le lendemain
 * du mariage, la journée n'était plus dans la fenêtre, et les conflits de ce qui
 * a coincé devenaient invisibles. Or c'est précisément le moment où l'on veut
 * pouvoir les regarder puis les assumer, avec leur raison.
 */
export const conflictWindow = (s: Settings, now = Date.now()): [number, number] => {
  if (s.universe === 'wedding' && s.wedding) return [Math.min(now - 864e5, s.wedding.date - 864e5), Math.max(now + 14 * 864e5, s.wedding.date + 2 * 864e5)];
  return [now - 864e5, now + 14 * 864e5];
};
export const inU = (x: { universe?: Universe }, u?: Universe) => (x.universe || 'life') === (u || 'life');
export const baseId = (key: string) => key.split('@')[0];

export function isLocked(m: Moment, people: Record<string, Person>): { locked: boolean; who: string[] } {
  if (m.owner !== 'me') return { locked: true, who: [people[m.owner]?.name ?? 'un autre utilisateur'] };
  const acc = m.status === 'confirmed' ? m.participants.filter((p) => p.personId !== 'me' && p.rsvp === 'accepted') : [];
  if (acc.length) return { locked: true, who: acc.map((p) => people[p.personId]?.name ?? 'un participant') };
  if (m.shareCode && !m.shareOwner && m.sharePerm === 'read') return { locked: true, who: ['le propri\u00e9taire du moment'] };
  return { locked: false, who: [] };
}

/**
 * Les risques assumés : un conflit que l'on choisit de ne pas résoudre.
 *
 * Le moteur le voit toujours (il ne ment jamais sur l'état des données) mais il
 * le signale comme assumé, avec sa raison, et ne le propose plus à la résolution.
 * Aucun conflit n'est masqué : seul son statut change.
 */
export interface ConflictWithState extends Conflict { assumed?: Assumed }

export function markAssumed(list: Conflict[], data: Data): ConflictWithState[] {
  return list.map((c) => {
    const m = data.moments[baseId(c.a)] || (c.b ? data.moments[baseId(c.b)] : undefined);
    const a = (m?.assumed || []).find((x) => x.id === c.id || x.id === c.id.split(':').slice(0, 2).join(':'));
    return a ? { ...c, assumed: a } : c;
  });
}

export function findConflicts(data: Data, s: Settings, from: number, to: number): Conflict[] {
  const tz = s.tz;
  const out: Conflict[] = [];
  const U = s.universe || 'life';
  const mine = own(data, U);
  const inst = instancesIn(mine, from, to, tz);
  for (let i = 0; i < inst.length; i++) {
    const a = inst[i];
    for (let j = i + 1; j < inst.length && inst[j].start < a.end; j++) {
      const b = inst[j];
      const ov = Math.min(a.end, b.end) - b.start;
      if (ov <= 0) continue;
      if (a.m.resources && b.m.resources) {
        const shared = a.m.resources.filter((r) => b.m.resources!.includes(r));
        if (!shared.length) continue;
        const nm = (id: string) => data.people[id]?.name || s.wedding?.equipment.find((q) => q.id === id)?.name || (id === 'programme' ? 'le programme' : id.startsWith('veh') ? 'ce véhicule' : id);
        out.push({ id: `o:${a.key}|${b.key}`, type: 'overlap', a: a.key, b: b.key, hard: true, at: b.start, end: b.start + ov, message: `${shared.map(nm)[0]} est demandé·e deux fois pendant ${dur(ov)} : « ${a.m.title} » et « ${b.m.title} ».` });
        continue;
      }
      out.push({ id: `o:${a.key}|${b.key}`, type: 'overlap', a: a.key, b: b.key, hard: true, at: b.start, end: b.start + ov, message: `\u00ab ${a.m.title} \u00bb et \u00ab ${b.m.title} \u00bb se chevauchent de ${dur(ov)}.` });
    }
  }
  for (const l of Object.values(data.links)) {
    const f = data.moments[l.from], t = data.moments[l.to];
    if (!f || !t || f.recurrence || t.recurrence) continue;
    if (t.end < from || f.start > to) continue;
    if ((f.universe || 'life') !== U) continue;
    if (l.sync) { const want = f.start + (t.sound?.offset ?? 0); if (t.sound?.offset != null && Math.abs(t.start - want) > 999) out.push({ id: `d:${l.id}`, type: 'delay', a: f.id, b: t.id, hard: false, at: t.start, message: `\u00ab ${t.title} \u00bb n'est plus synchronis\u00e9 avec \u00ab ${f.title} \u00bb (${dur(Math.abs(t.start - want))} d'\u00e9cart).` }); continue; }
    const gap = t.start - f.end, need = l.minGap * 60000;
    if (gap < 0) out.push({ id: `d:${l.id}`, type: 'dependency', a: f.id, b: t.id, hard: true, at: t.start, end: t.start + 15 * 60000, message: `\u00ab ${t.title} \u00bb commence avant la fin de \u00ab ${f.title} \u00bb dont il d\u00e9pend.` });
    else if (gap < need - 999) out.push({ id: `d:${l.id}`, type: 'delay', a: f.id, b: t.id, hard: true, at: t.start, message: `D\u00e9lai insuffisant entre \u00ab ${f.title} \u00bb et \u00ab ${t.title} \u00bb : ${dur(gap)} au lieu de ${dur(need)}.` });
    else if (l.tight && Math.abs(gap - need) > 999) out.push({ id: `d:${l.id}`, type: 'delay', a: f.id, b: t.id, hard: false, at: t.start, message: `Le lien coll\u00e9 entre \u00ab ${f.title} \u00bb et \u00ab ${t.title} \u00bb n'est plus exact (${dur(gap)} d'\u00e9cart).` });
  }
  const av = s.availability;
  const people = Object.values(data.people);
  const busyByPerson = new Map<string, ReturnType<typeof instancesIn>>();
  for (const p of people) busyByPerson.set(p.id, instancesIn(Object.values(data.moments).filter((m) => m.owner === p.id), from, to, tz));
  if (U === 'wedding' && s.wedding) {
    const venues = new Map(s.wedding.venues.map((v) => [v.id, v]));
    const guests = Object.values(data.people).filter((p) => p.universe === 'wedding' && p.kind !== 'provider' && p.kind !== 'couple' && p.rsvp !== 'declined');
    for (const i of inst) {
      const v = i.m.venueId ? venues.get(i.m.venueId) : null;
      const need = i.m.guestCount ?? (i.m.attend ? (i.m.attend.includes('all') ? guests.length : guests.filter((g) => i.m.attend!.includes(g.group || '')).length) : 0);
      if (v && need > v.capacity) out.push({ id: `c:${i.key}`, type: 'participant', a: i.key, hard: true, at: i.start, end: i.end, message: `${v.name} accueille ${v.capacity} personnes au maximum ; « ${i.m.title} » en attend ${need}.` });
    }
  }
  for (const i of inst) {
    if (U === 'life' && i.m.category === 'projet' && i.m.status === 'confirmed') {
      const a = parts(i.start, tz), b = parts(i.end - 1, tz);
      const sm = a.h * 60 + a.mi, em = b.h * 60 + b.mi + 1;
      const sameDay = a.d === b.d;
      if (!av.days.includes(a.dow) || sm < av.start || !sameDay || em > av.end)
        out.push({ id: `u:${i.key}`, type: 'unavailable', a: i.key, hard: false, at: i.start, end: i.end, message: `\u00ab ${i.m.title} \u00bb est en dehors de vos disponibilit\u00e9s.` });
    }
    for (const pt of i.m.participants) {
      if (pt.personId === 'me' || pt.rsvp === 'accepted') continue;
      const busy = busyByPerson.get(pt.personId) || [];
      const ov = busy.find((b) => b.start < i.end && b.end > i.start);
      if (ov) out.push({ id: `p:${i.key}:${pt.personId}`, type: 'participant', a: i.key, hard: false, at: i.start, end: Math.min(i.end, i.start + 36e5), message: `${data.people[pt.personId]?.name ?? 'Un participant'} est indisponible pendant ${dur(Math.min(ov.end, i.end) - Math.max(ov.start, i.start))} de \u00ab ${i.m.title} \u00bb.` });
    }
  }
  /* Les conditions déclarées sur un moment ne sont pas décoratives : tant qu'une
     condition n'est pas remplie, le moment porte un risque explicite. Volontairement
     `hard: false` — une condition est un état du futur, pas une erreur : elle informe
     et empêche le déplacement automatique, elle n'interdit pas d'agir. */
  for (const i of inst) {
    const pending = i.m.conditions.filter((c) => !c.met);
    if (!pending.length) continue;
    out.push({
      id: `k:${i.key}`, type: 'condition', a: i.key, hard: false, at: i.start, end: i.end,
      message: `${pending.length > 1 ? 'Conditions non remplies' : 'Condition non remplie'} pour « ${i.m.title} » : ${pending.map((c) => c.text).join(' · ')}.`,
    });
  }
  return out.sort((x, y) => x.at - y.at);
}

/**
 * Une condition non remplie protège un moment comme un engagement : elle exprime
 * une dépendance réelle (« le contrat doit être signé avant »). Le moteur propose
 * alors à l'utilisateur de la lever, plutôt que de déplacer un moment qui n'est
 * pas encore prêt.
 */
export const isConditionned = (m: Moment) => m.conditions.some((c) => !c.met);

/**
 * Le nombre de conditions non remplies sur la fenêtre que le moteur analyse.
 * Une seule source de vérité : la pastille de la pilule et le contenu de la fiche
 * « À risque » lisent la même fenêtre, sinon elles se contredisent.
 */
export function pendingConditions(data: Data, s: Settings): { count: number; ids: string[] } {
  const w = conflictWindow(s);
  const inst = instancesIn(own(data, s.universe || 'life'), w[0], w[1], s.tz);
  const ids = [...new Set(inst.filter((i) => !i.m.isDemo && isConditionned(i.m)).map((i) => i.id))];
  return { count: inst.reduce((n, i) => (i.m.isDemo ? n : n + i.m.conditions.filter((c) => !c.met).length), 0), ids };
}

/** Free windows (me + optional persons) inside availability hours. */
export function freeIntervals(data: Data, s: Settings, from: number, to: number, personIds: string[] = [], minLen = Q, ignore: string[] = []): { start: number; end: number }[] {
  const tz = s.tz, av = s.availability;
  const busy: [number, number][] = [];
  for (const i of instancesIn(own(data, s.universe).filter((m) => !ignore.includes(m.id)), from - DAY, to + DAY, tz)) busy.push([i.start, i.end]);
  if (personIds.length) for (const i of instancesIn(Object.values(data.moments).filter((m) => personIds.includes(m.owner)), from - DAY, to + DAY, tz)) busy.push([i.start, i.end]);
  busy.sort((a, b) => a[0] - b[0]);
  const out: { start: number; end: number }[] = [];
  const buf = (s.rules.minBuffer || 0) * 60000;
  for (let d = dayStart(from, tz); d < to; d = dayStartPlus(d, 1, tz)) {
    const p = parts(d, tz);
    if (!av.days.includes(p.dow)) continue;
    const ws = Math.max(from, zoned(p.y, p.m, p.d, 0, av.start, 0, tz)), we = Math.min(to, zoned(p.y, p.m, p.d, 0, av.end, 0, tz));
    let cur = ws;
    for (const [bs, be] of busy) {
      if (be + buf <= cur) continue;
      if (bs - buf >= we) break;
      if (bs - buf > cur && bs - buf - cur >= minLen) out.push({ start: cur, end: Math.min(we, bs - buf) });
      cur = Math.max(cur, be + buf);
    }
    if (we > cur && we - cur >= minLen) out.push({ start: cur, end: we });
  }
  return out;
}

export function findFreeSlot(data: Data, s: Settings, durMs: number, after: number, o: { days?: number; personIds?: string[]; ignore?: string[]; before?: number } = {}): { start: number; end: number } | null {
  const horizon = after + (o.days ?? 21) * DAY;
  const gaps = freeIntervals(data, s, after, horizon, o.personIds || [], Math.min(durMs, Q), o.ignore || []);
  for (const g of gaps) {
    const st = Math.ceil(Math.max(g.start, after) / Q) * Q;
    if (st + durMs <= g.end && (o.before == null || st + durMs <= o.before)) return { start: st, end: st + durMs };
  }
  return null;
}

export function applyChanges(data: Data, changes: Change[]): Data {
  const moments = { ...data.moments };
  for (const c of changes) {
    if (!c.checked || c.locked) continue;
    if (c.after) moments[c.id] = c.after; else delete moments[c.id];
  }
  return { ...data, moments };
}
export function previewMap(changes: Change[]): Record<string, Moment | null> {
  const o: Record<string, Moment | null> = {};
  for (const c of changes) if (c.checked && !c.locked) o[c.id] = c.after;
  return o;
}

export function planMove(data: Data, s: Settings, id: string, occ: number | undefined, newStart: number, newEnd: number, title = 'Conséquences du déplacement'): Proposal | null {
  const base = data.moments[id];
  if (!base) return null;
  const work: Record<string, Moment> = { ...data.moments };
  const changes = new Map<string, Change>();
  const notes: string[] = [];
  const lk0 = isLocked(base, data.people);
  const conditionned0 = isConditionned(base);
  const confirmPeople: string[] = [];
  const now = Date.now();
  let primary: Moment;
  const stamp = (m: Moment, extra: Partial<Moment> = {}): Moment => ({ ...m, updatedAt: now, ...extra });
  if (base.owner === 'me' && lk0.locked) {
    confirmPeople.push(...lk0.who);
  }
  /* Un moment conditionné n'est pas déplacé en silence : la note dit pourquoi, et
     la décision reste humaine. On ne bloque pas — on empêche l'automatisme. */
  if (conditionned0) {
    const pending = base.conditions.filter((c) => !c.met).map((c) => c.text);
    notes.push(`Ce moment porte ${pending.length > 1 ? 'des conditions non remplies' : 'une condition non remplie'} (${pending.join(' · ')}) : vérifiez qu’elle est toujours valable à la nouvelle heure.`);
  }
  const reopen = (m: Moment): Partial<Moment> => lk0.locked && base.owner === 'me' ? {
    status: 'tentative', participants: m.participants.map((p) => (p.rsvp === 'accepted' ? { ...p, rsvp: 'pending' as const } : p)),
    messages: [...m.messages, { id: uid(), author: 'me', text: 'Proposition de nouvel horaire — en attente de votre confirmation.', ts: now }],
  } : {};
  if (base.recurrence && occ != null) {
    const nm = newMoment({ ...base, id: uid(), recurrence: null, exdates: [], start: newStart, end: newEnd, shareCode: null, shareOwner: false, messages: [], ...reopen(base) });
    const nb = stamp(base, { exdates: [...base.exdates, occ] });
    work[nb.id] = nb; work[nm.id] = nm; primary = nm;
    changes.set(nb.id, { id: nb.id, before: base, after: nb, tag: 'cascade', reason: 'Cette occurrence quitte la série r\u00e9currente', checked: true });
    changes.set(nm.id, { id: nm.id, before: null, after: nm, tag: 'primary', reason: 'Occurrence d\u00e9plac\u00e9e', checked: true });
  } else {
    const fm = base.sound?.forMoment ? work[base.sound.forMoment] : undefined;
    primary = stamp(base, { start: newStart, end: newEnd, ...reopen(base), ...(base.sound && fm ? { sound: { ...base.sound, offset: newStart - fm.start } } : {}) });
    work[id] = primary;
    changes.set(id, { id, before: base, after: primary, tag: 'primary', reason: 'D\u00e9placement demand\u00e9', checked: true });
  }
  const links = Object.values(data.links);
  const blockedIds = new Set<string>();
  const shift = (cur: Moment, ns: number, reason: string, tag: Change['tag']): boolean => {
    const lk = isLocked(cur, data.people);
    if (lk.locked) {
      if (!blockedIds.has(cur.id + reason)) {
        blockedIds.add(cur.id + reason);
        const d = cur.end - cur.start;
        changes.set(`blocked:${cur.id}:${blockedIds.size}`, { id: cur.id, before: cur, after: { ...cur, start: ns, end: ns + d }, tag: 'blocked', reason, checked: false, locked: true, lockedReason: `Engagement confirm\u00e9 avec ${lk.who.join(', ')} : non modifi\u00e9 automatiquement. Proposez-leur un nouvel horaire.` });
        notes.push(`\u00ab ${cur.title} \u00bb est confirm\u00e9 avec ${lk.who.join(', ')} et ne sera pas modifi\u00e9 sans leur accord.`);
      }
      return false;
    }
    const d = cur.end - cur.start;
    const after = stamp(cur, { start: ns, end: ns + d });
    work[cur.id] = after;
    const prev = changes.get(cur.id);
    changes.set(cur.id, { id: cur.id, before: prev?.before ?? data.moments[cur.id], after, tag: prev?.tag === 'primary' ? 'primary' : tag, reason: prev?.tag === 'primary' ? prev.reason : reason, checked: tag !== 'suggested' });
    return true;
  };
  const propagate = (startId: string, tag: Change['tag']) => {
    if (!s.rules.propagate && tag === 'cascade') return;
    const stack = [startId];
    let guard = 0;
    while (stack.length && guard++ < 300) {
      const id0 = stack.pop() as string;
      const cur = work[id0];
      for (const l of links) {
        const gapMs = l.minGap * 60000;
        const gl = l.minGap ? ` (+${l.minGap} min)` : '';
        if (l.from === id0 && l.sync) {
          const d = work[l.to];
          if (!d || d.recurrence || changes.get(d.id)?.tag === 'primary') continue;
          const need = cur.start + (d.sound?.offset ?? 0);
          if (Math.abs(d.start - need) > 999) if (shift(d, need, `Suit le d\u00e9calage de \u00ab ${cur.title} \u00bb`, tag)) stack.push(d.id);
          continue;
        }
        if (l.to === id0 && l.sync) continue;
        if (l.from === id0) {
          const d = work[l.to];
          if (!d || d.recurrence || changes.get(d.id)?.tag === 'primary') continue;
          const need = cur.end + gapMs;
          if (l.tight ? Math.abs(d.start - need) > 999 : d.start < need) if (shift(d, need, `D\u00e9pend de \u00ab ${cur.title} \u00bb${gl}`, tag)) stack.push(d.id);
        }
        if (l.to === id0) {
          const p = work[l.from];
          if (!p || p.recurrence || changes.get(p.id)?.tag === 'primary') continue;
          const need = cur.start - gapMs;
          if (l.tight ? Math.abs(p.end - need) > 999 : p.end > need) if (shift(p, need - (p.end - p.start), `Doit pr\u00e9c\u00e9der \u00ab ${cur.title} \u00bb${gl}`, tag)) stack.push(p.id);
        }
      }
    }
  };
  propagate(primary.id, 'cascade');
  // smart reorganisation suggestions
  const touched = () => [...changes.values()].filter((c) => c.after && !c.locked);
  const lo = Math.min(...touched().map((c) => c.after!.start)) - DAY, hi = Math.max(...touched().map((c) => c.after!.end)) + DAY;
  const eff: Data = { ...data, moments: work };
  const conf = findConflicts(eff, s, lo, hi).filter((c) => c.type === 'overlap');
  const tchIds = new Set(touched().map((c) => c.id));
  const hasTight = (id0: string) => links.some((l) => l.tight && (l.from === id0 || l.to === id0));
  let sugg = 0;
  for (const c of conf) {
    if (sugg >= 4) break;
    const a = work[baseId(c.a)], b = work[baseId(c.b!)];
    if (!a || !b) continue;
    const pid = primary.id;
    if (!(tchIds.has(a.id) || tchIds.has(b.id))) continue;
    const cands = [a, b].filter((m) => m.id !== pid && !m.recurrence && !isLocked(m, data.people).locked && !hasTight(m.id) && !(changes.get(m.id)?.tag === 'suggested'));
    if (!cands.length) continue;
    const cand = cands.find((m) => !tchIds.has(m.id)) || cands[0];
    const other = cand === a ? b : a;
    const slot = findFreeSlot({ ...data, moments: work }, s, cand.end - cand.start, Math.max(cand.start, other.start - DAY / 2), { ignore: [cand.id], personIds: cand.participants.filter((p) => p.rsvp !== 'declined').map((p) => p.personId) });
    if (!slot) continue;
    if (shift(cand, slot.start, `Lib\u00e8re le cr\u00e9neau de \u00ab ${other.title} \u00bb`, 'suggested')) {
      const ch = changes.get(cand.id)!;
      ch.tag = 'suggested'; ch.checked = false; sugg++;
      propagate(cand.id, 'suggested');
    }
  }
  return { title, changes: [...changes.values()], notes: [...new Set(notes)], confirmPeople: [...new Set(confirmPeople)] };
}

export function resolveConflict(data: Data, s: Settings, c: Conflict): Proposal | null {
  const day = 864e5;
  if (c.type === 'dependency' || c.type === 'delay') {
    const l = Object.values(data.links).find((x) => `d:${x.id}` === c.id) as Link | undefined;
    if (!l) return null;
    const f = data.moments[l.from], t = data.moments[l.to];
    if (!f || !t) return null;
    const need = f.end + l.minGap * 60000;
    if (!isLocked(t, data.people).locked) return planMove(data, s, t.id, undefined, need, need + (t.end - t.start), 'Respecter la d\u00e9pendance');
    return planMove(data, s, f.id, undefined, t.start - l.minGap * 60000 - (f.end - f.start), t.start - l.minGap * 60000, 'Respecter la d\u00e9pendance');
  }
  const ids = [c.a, c.b].filter(Boolean).map((k) => baseId(k as string));
  const ms = ids.map((i) => data.moments[i]).filter(Boolean);
  if (ms.length === 2 && ms[0].resources && ms[1].resources) {
    const movable = ms.filter((m) => !isLocked(m, data.people).locked && !m.recurrence).sort((x, y) => y.start - x.start)[0];
    if (!movable) return null;
    const other = ms.find((m) => m !== movable) as Moment; const d0 = movable.end - movable.start;
    const ns = movable.start >= other.start ? other.end : other.start - d0;
    return planMove(data, s, movable.id, undefined, ns, ns + d0, 'Résoudre le conflit');
  }
  const cand = ms.filter((m) => !isLocked(m, data.people).locked && !m.recurrence).sort((x, y) => (x.status === 'tentative' ? -1 : 1) - (y.status === 'tentative' ? -1 : 1) || y.start - x.start)[0];
  if (!cand) return null;
  const slot = findFreeSlot(data, s, cand.end - cand.start, cand.start - day / 4, { ignore: [cand.id], personIds: cand.participants.filter((p) => p.rsvp !== 'declined').map((p) => p.personId) });
  if (!slot) return null;
  return planMove(data, s, cand.id, undefined, slot.start, slot.end, 'R\u00e9soudre le conflit');
}

/* ---------- finance ---------- */
export interface FinSummary { workedH: number; incomeEst: number; incomeConf: number; incomeCash: number; expEst: number; expPaid: number; volH: number; giftH: number; timeValue: number; effRate: number | null; count: number }
export function financeOf(m: Moment) {
  const f = m.finance; if (!f) return null;
  const h = (m.end - m.start) / 36e5;
  const hasAmount = f.amount != null && !Number.isNaN(f.amount);
  const value = hasAmount && (f.kind === 'revenu' || f.kind === 'depense') ? (f.amount as number) : (f.rate ?? 0) * h;
  return { h, value, computed: !hasAmount, confirmed: f.status !== 'estime' };
}
export function summarize(items: { m: Moment; start: number; end: number }[]): FinSummary {
  const o: FinSummary = { workedH: 0, incomeEst: 0, incomeConf: 0, incomeCash: 0, expEst: 0, expPaid: 0, volH: 0, giftH: 0, timeValue: 0, effRate: null, count: 0 };
  for (const it of items) {
    const f = it.m.finance; if (!f) continue;
    const h = (it.end - it.start) / 36e5;
    const v = financeOf({ ...it.m, start: it.start, end: it.end })!.value;
    o.count++;
    if (f.kind === 'travail') { o.workedH += h; o.timeValue += v; }
    else if (f.kind === 'revenu') { o.workedH += h; if (f.status === 'estime') o.incomeEst += v; else if (f.status === 'confirme') o.incomeConf += v; else o.incomeCash += v; }
    else if (f.kind === 'depense') { if (f.status === 'encaisse') o.expPaid += v; else o.expEst += v; }
    else if (f.kind === 'benevole') o.volH += h;
    else o.giftH += h;
  }
  const sure = o.incomeConf + o.incomeCash;
  o.effRate = o.workedH > 0 && sure > 0 ? sure / o.workedH : null;
  return o;
}
export const money = (n: number, cur = '\u20ac') => `${Math.round(n).toLocaleString(intlLocale())} ${cur}`;

/* ---------- mariage : trajets simulés, scénarios, budget ---------- */
export function distKm(a: Venue, b: Venue) {
  const R = 6371, rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h)) * 1.28; // détour routier moyen
}
/** Durée de trajet SIMULÉE : distance à vol d'oiseau × détour, vitesse moyenne selon la distance, facteur de trafic. */
export function travelMinutes(a: Venue, b: Venue, traffic = 1) {
  const km = distKm(a, b);
  const speed = km < 3 ? 20 : km < 12 ? 32 : 58;
  return Math.max(5, Math.round(((km / speed) * 60 * traffic) / 5) * 5);
}

interface Op { id: string; start: number; end: number; venueId?: string }
/** Enchaîne plusieurs déplacements : chaque étape est calculée par le moteur de causalité sur l'état déjà modifié. */
export function chain(data: Data, s: Settings, ops: Op[], title: string): Proposal | null {
  let work: Data = data;
  const out = new Map<string, Change>(); const blocked: Change[] = []; const notes: string[] = []; const confirm: string[] = [];
  const primaries = new Set(ops.map((o) => o.id));
  for (const op of ops) {
    const cur = work.moments[op.id]; if (!cur) continue;
    const plan = planMove(work, s, op.id, undefined, op.start, op.end, title);
    if (!plan) continue;
    notes.push(...plan.notes); confirm.push(...plan.confirmPeople);
    for (const c of plan.changes) {
      if (c.tag === 'blocked') { if (!blocked.some((b) => b.id === c.id && b.reason === c.reason)) blocked.push({ ...c, before: data.moments[c.id] ?? c.before }); continue; }
      if (c.tag === 'suggested' || !c.checked || !c.after) continue;
      const prev = out.get(c.id);
      out.set(c.id, { id: c.id, before: prev?.before ?? data.moments[c.id] ?? c.before, after: c.after, tag: primaries.has(c.id) ? 'primary' : 'cascade', reason: primaries.has(c.id) ? c.reason : prev?.reason ?? c.reason, checked: true });
    }
    work = applyChanges(work, plan.changes.filter((c) => c.tag !== 'suggested' && c.tag !== 'blocked'));
    if (op.venueId && work.moments[op.id]) {
      const patched = { ...work.moments[op.id], venueId: op.venueId };
      work = { ...work, moments: { ...work.moments, [op.id]: patched } };
      const ch = out.get(op.id); if (ch) ch.after = patched;
    }
  }
  const changes = [...out.values(), ...blocked].filter((c) => !c.before || !c.after || c.before.start !== c.after.start || c.before.end !== c.after.end || c.before.venueId !== c.after.venueId || c.tag === 'blocked');
  if (!changes.some((c) => c.tag === 'primary')) return null;
  return { title, changes, notes: [...new Set(notes)], confirmPeople: [...new Set(confirm)] };
}

export interface BudgetLine { id: string; momentId: string; cat: string; label: string; amount: number; status: 'estime' | 'confirme' | 'encaisse'; due: number; providerId?: string }
export function budgetLines(data: Data): BudgetLine[] {
  return Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me' && m.finance && m.finance.kind === 'depense').map((m) => ({
    id: m.id, momentId: m.id, cat: m.finance!.cat || 'Divers', label: m.title, amount: m.finance!.amount || 0, status: m.finance!.status, due: m.start, providerId: m.participants.find((p) => data.people[p.personId]?.kind === 'provider')?.personId,
  })).sort((a, b) => a.due - b.due);
}
export function budgetTotals(lines: BudgetLine[], envelope: number) {
  const paid = lines.filter((l) => l.status === 'encaisse').reduce((a, l) => a + l.amount, 0);
  const firm = lines.filter((l) => l.status === 'confirme').reduce((a, l) => a + l.amount, 0);
  const est = lines.filter((l) => l.status === 'estime').reduce((a, l) => a + l.amount, 0);
  const byCat: Record<string, { paid: number; firm: number; est: number }> = {};
  for (const l of lines) { const c = (byCat[l.cat] ||= { paid: 0, firm: 0, est: 0 }); if (l.status === 'encaisse') c.paid += l.amount; else if (l.status === 'confirme') c.firm += l.amount; else c.est += l.amount; }
  return { paid, firm, est, total: paid + firm + est, left: envelope - (paid + firm + est), byCat };
}
