import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp, ringsOf, wedOn } from '../lib/store';
import { THEMES, type Theme } from '../lib/themes';
import { SCALES, getSpan, snapFor, type Span } from '../lib/scales';
import { instancesIn } from '../lib/recurrence';
import { baseId, conflictWindow, findConflicts, financeOf, freeIntervals, inU } from '../lib/engine';
import { INNER, TIME_IDS, angDiff, arcD, layoutRings, pt, wedge, type RingBox } from '../lib/geo';
import { dayLength, dayStart, dur, fmt, fmtTime, parts, zoned } from '../lib/tz';
import { useNow } from '../lib/hooks';
import type { Data, Moment, Person, RingId, Settings } from '../lib/types';
import { newMoment } from '../lib/types';
import { dayExtras } from '../lib/calendars';
import { moon } from '../lib/astro';
import { t } from '../lib/i18n';
import { ringMeta } from '../lib/defaults';
import { WorldCenter } from './World';
import { waveBars } from '../lib/soundtrack';

interface Item { key: string; id: string; m: Moment; start: number; end: number; ring: RingId; lane: number; lanes: number; a0: number; a1: number; recurring: boolean; person?: Person; syn?: boolean; avatar?: { photo?: string; initial: string; color: string } }
interface Override { key: string; start: number; end: number }

const ringOf = (m: Moment): RingId => (m.universe === 'wedding' && m.ring ? m.ring : m.category === 'projet' ? 'projects' : m.category === 'evenement' ? 'events' : 'moments');
const SYN = new Map<string, { m: Moment; start: number; end: number; sub: string }>();
const LINKABLE = new Set<RingId>(['events', 'projects', 'moments', 'travel', 'providers']);
const winOf = (list: { start: number; end: number }[], gap: number) => { const s = [...list].sort((a, b) => a.start - b.start); const out: { start: number; end: number }[] = []; for (const x of s) { const l = out[out.length - 1]; if (l && x.start <= l.end + gap) l.end = Math.max(l.end, x.end); else out.push({ start: x.start, end: x.end }); } return out; };
const FIN_COL: Record<string, string> = { revenu: '#c7d2fe', depense: '#ff6b57', travail: '#818cf8', benevole: '#86efac', offert: '#f0abfc' };

function Bezel({ span, th, st, compact, scale }: { span: Span; th: Theme; st: Settings; compact: boolean; scale: number }) {
  const L = span.end - span.start;
  const els: React.ReactNode[] = [];
  const font = 'var(--font-serif)';
  span.ticks.forEach((tk, i) => {
    if (tk.ghost) return;
    const a = ((tk.t - span.start) / L) * 360;
    const mj = tk.kind === 'major', md = tk.kind === 'mid';
    if (th.ticks === 'dot') { const p = pt(447, a); els.push(<circle key={i} cx={p.x} cy={p.y} r={mj ? 3 : md ? 2 : 1.1} fill="var(--fg)" opacity={mj ? 0.95 : md ? 0.7 : 0.4} />); }
    else if (th.ticks === 'square') { const p = pt(446, a); const sz = mj ? 6 : md ? 4 : 2.4; els.push(<rect key={i} x={-sz / 2} y={-sz / 2} width={sz} height={sz} transform={`translate(${p.x} ${p.y}) rotate(${a + 45})`} fill="var(--fg)" opacity={mj ? 0.95 : md ? 0.7 : 0.4} />); }
    else {
      const len = mj ? 17 : md ? 11 : 6; const p = pt(452, a), q = pt(452 - len, a);
      const w = th.ticks === 'thin' ? (mj ? 0.9 : 0.5) : mj ? 3.4 : md ? 1.6 : 0.9;
      els.push(<line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--fg)" strokeWidth={w} opacity={mj ? 0.95 : md ? 0.7 : 0.4} />);
    }
  });
  if (st.showNumerals && th.numerals !== 'none') {
    let labels: { a: number; text: string }[] = [];
    if (span.labelMode === 'tick') labels = span.ticks.filter((t) => t.label).map((t) => ({ a: ((t.t - span.start) / L) * 360, text: t.label as string }));
    else labels = span.segs.filter((s) => s.label).map((s) => ({ a: (((s.start + s.end) / 2 - span.start) / L) * 360, text: s.label }));
    const n = labels.length;
    const every = th.numerals === 'cardinal' ? 0 : compact ? (n > 24 ? 3 : n > 12 ? 2 : 1) : n > 24 ? 2 : 1;
    const fs = (n > 24 ? 22 : n > 12 ? 26 : 29) * (compact ? 1.25 : 1) * (scale === 4 ? 0.8 : 1);
    labels.forEach((l, i) => {
      if (th.numerals === 'cardinal') { if (!(Math.abs(((l.a + 45) % 90) - 45) < 2 || (n <= 4))) return; }
      else if (every && i % every !== 0) return;
      const p = pt(compact ? 478 : 480, l.a);
      els.push(<text key={`l${i}`} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={fs} fill="var(--fg)" opacity={0.95} style={{ fontFamily: font, fontWeight: 500, letterSpacing: '.02em' }}>{l.text}</text>);
    });
  }
  return <g>{els}</g>;
}

function Tracks({ boxes, th, sel }: { boxes: RingBox[]; th: Theme; sel: RingId | null }) {
  return (
    <g>
      {boxes.map((b) => {
        const on = sel === b.id;
        if (b.kind === 'time') return <circle key={b.id} r={b.r} fill="none" stroke="var(--fg)" strokeOpacity={on ? 0.5 : 0.16} strokeWidth={1} />;
        const poly = th.polygon;
        const d = (r: number) => { const n = 24; return Array.from({ length: n }, (_, i) => { const p = pt(r, (i / n) * 360); return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('') + 'Z'; };
        return (
          <g key={b.id} data-ring={b.id}>
            {poly ? <path d={d(b.r)} fill="none" stroke="var(--accent)" strokeOpacity={on ? 0.35 : 0.1} strokeWidth={b.t} /> : <circle r={b.r} fill="none" stroke={on ? 'var(--accent)' : 'var(--fg)'} strokeOpacity={on ? 0.22 : 0.05} strokeWidth={b.t} />}
            {poly ? <><path d={d(b.r + b.t / 2)} fill="none" stroke="var(--fg)" strokeOpacity={0.18} /><path d={d(b.r - b.t / 2)} fill="none" stroke="var(--fg)" strokeOpacity={0.18} /></> : <>
              <circle r={b.r + b.t / 2} fill="none" stroke="var(--fg)" strokeOpacity={on ? 0.4 : 0.14} strokeWidth={0.8} strokeDasharray={th.id === 'astronomique' ? '2 6' : undefined} />
              <circle r={b.r - b.t / 2} fill="none" stroke="var(--fg)" strokeOpacity={on ? 0.4 : 0.14} strokeWidth={0.8} strokeDasharray={th.id === 'astronomique' ? '2 6' : undefined} />
            </>}
          </g>
        );
      })}
    </g>
  );
}

interface CommonProps { eff: Data; moments: Moment[]; settings: Settings; boxes: RingBox[]; visPeople: Person[]; nowQ: number; selRing: RingId | null; selKey: string | null; override: Override | null; ghosts: Moment[]; common: string[]; compact: boolean }

function DetailContent({ span, scale, p }: { span: Span; scale: number; p: CommonProps }) {
  const { eff, moments, settings: st, boxes, visPeople, nowQ, selKey, override, ghosts, common } = p;
  const th = THEMES[st.theme];
  const S = span.start, E = span.end, L = E - S;
  const box = useMemo(() => Object.fromEntries(boxes.map((b) => [b.id, b])) as Record<string, RingBox>, [boxes]);
  const inst = useMemo(() => instancesIn(moments, S - 864e5, E + 864e5, st.tz).filter((i) => i.end > S && i.start < E), [moments, S, E, st.tz]);
  const minA = scale === 3 ? 1.1 : 1.6;
  const ang = (t: number) => ((Math.min(E, Math.max(S, t)) - S) / L) * 360;
  const items = useMemo(() => {
    const out: Item[] = [];
    const mk = (i: (typeof inst)[number], ring: RingId, extra: Partial<Item> = {}): Item => {
      let start = i.start, end = i.end;
      if (override && override.key === i.key) { start = override.start; end = override.end; }
      let a0 = ang(start), a1 = ang(end);
      if (a1 - a0 < minA) { const c = (a0 + a1) / 2; a0 = Math.max(0, c - minA / 2); a1 = a0 + minA; }
      return { key: i.key, id: i.id, m: i.m, start, end, ring, lane: 0, lanes: 1, a0, a1, recurring: i.recurring, ...extra };
    };
    const byRing: Record<string, Item[]> = {};
    const add = (it: Item) => (byRing[it.ring] ||= []).push(it);
    const W = st.universe === 'wedding' ? st.wedding : undefined;
    const provOf = (m: Moment) => m.participants.map((q) => eff.people[q.personId]).find((q) => q?.kind === 'provider');
    for (const i of inst) {
      if (i.m.owner === 'me') {
        const r = ringOf(i.m);
        if (box[r]) { const pv = r === 'providers' || r === 'soundtrack' ? provOf(i.m) : undefined; add(mk(i, r, pv ? { avatar: { photo: pv.photo, initial: pv.name[0], color: pv.color } } : {})); }
        if (box.documents && i.m.docs.length && r !== 'documents') add(mk(i, 'documents'));
        if (box.finance && i.m.finance && r !== 'finance') add(mk(i, 'finance'));
        if (box.memories && (i.m.media.length || i.m.important) && r !== 'memories' && (!W || i.m.media.length)) add(mk(i, 'memories'));
      } else if (box.people && !W) {
        const per = visPeople.findIndex((v) => v.id === i.m.owner);
        if (per >= 0) add(mk(i, 'people', { lane: per, lanes: visPeople.length, person: visPeople[per] }));
      }
    }
    if (W) {
      const syn = (key: string, title: string, sub: string, color: string, w: { start: number; end: number }, n: number, ring: RingId, extra: Partial<Item> = {}) => {
        const m = newMoment({ id: key, owner: 'me', title, description: sub, start: w.start, end: w.end, color });
        SYN.set(`${key}#${n}`, { m, start: w.start, end: w.end, sub });
        const it = mk({ key: `${key}#${n}`, id: key, m, start: w.start, end: w.end, recurring: false }, ring, { syn: true, ...extra });
        add(it);
      };
      const mine = inst.filter((i) => i.m.owner === 'me');
      const venueName = Object.fromEntries(W.venues.map((v) => [v.id, v]));
      if (box.venues) {
        const by: Record<string, { start: number; end: number }[]> = {};
        for (const i of mine) if (i.m.venueId && venueName[i.m.venueId]) (by[i.m.venueId] ||= []).push({ start: i.start, end: i.end });
        Object.entries(by).forEach(([vid, l]) => winOf(l, 30 * 60000).forEach((w, n) => syn(`venue:${vid}`, venueName[vid].name, venueName[vid].kind, venueName[vid].color, w, n, 'venues')));
      }
      if (box.guests) {
        const gs = W.groups.filter((g) => !W.filter.group || W.filter.group === g.id);
        gs.forEach((g, gi) => {
          const l = mine.filter((i) => i.m.attend && (i.m.attend.includes('all') || i.m.attend.includes(g.id))).map((i) => ({ start: i.start, end: i.end }));
          const n = Object.values(eff.people).filter((q) => q.group === g.id && q.rsvp !== 'declined').length;
          winOf(l, 20 * 60000).forEach((w, k) => syn(`group:${g.id}`, g.name, `${n} invités attendus`, g.color, w, k, 'guests', { lane: gi, lanes: gs.length }));
        });
      }
      if (box.people) {
        const ent: [string, string, string, (i: (typeof inst)[number]) => boolean, Item['avatar']][] = [
          ['ent:wp_camille', 'Camille', 'La mariée', (i) => !!i.m.resources?.includes('wp_camille') || !!i.m.attend?.includes('all'), { photo: eff.people['wp_camille']?.photo, initial: 'C', color: '#f9a8d4' }],
          ['ent:wp_gabriel', 'Gabriel', 'Le marié', (i) => !!i.m.resources?.includes('wp_gabriel') || !!i.m.attend?.includes('all'), { photo: eff.people['wp_gabriel']?.photo, initial: 'G', color: '#93c5fd' }],
          ['ent:parents', 'Parents', 'Les quatre parents', (i) => !!i.m.attend && (i.m.attend.includes('all') || i.m.attend.includes('fam-camille') || i.m.attend.includes('fam-gabriel')), { photo: eff.people['wp_cm']?.photo, initial: 'P', color: '#fcd34d' }],
          ['ent:temoins', 'Témoins', 'Les quatre témoins', (i) => !!i.m.attend?.includes('all') || i.m.id === 'wm_civil', { photo: eff.people['wp_w1']?.photo, initial: 'T', color: '#86efac' }],
        ];
        ent.forEach(([key, title, sub, test, avatar], li) => winOf(mine.filter(test).map((i) => ({ start: i.start, end: i.end })), 25 * 60000).forEach((w, k) => syn(key, title, sub, avatar!.color, w, k, 'people', { lane: li, lanes: ent.length, avatar })));
      }
      if (box.equipment) {
        for (const q of W.equipment) winOf(mine.filter((i) => i.m.equipIds?.includes(q.id)).map((i) => ({ start: i.start, end: i.end })), 20 * 60000).forEach((w, k) => syn(`equip:${q.id}`, q.name, `${q.qty} unité${q.qty > 1 ? 's' : ''}`, q.color, w, k, 'equipment'));
      }
      if (box.conflicts) {
        for (const c of findConflicts(eff, st, S, E)) syn(`conflict:${c.id}`, c.type === 'overlap' ? 'Ressource demandée deux fois' : c.type === 'participant' ? 'Capacité dépassée' : 'Dépendance à revoir', c.message, '#f9a8d4', { start: c.at, end: c.end ?? c.at + 15 * 60000 }, 0, 'conflicts');
      }
    }
    for (const [ring, list] of Object.entries(byRing)) {
      if (ring === 'documents' || ring === 'memories' || (ring === 'people' && (W || !list.some((x) => x.syn))) || (ring === 'guests')) continue;
      list.sort((a, b) => a.start - b.start);
      const ends: number[] = [];
      for (const it of list) { let l = ends.findIndex((e) => e <= it.start); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = it.end; it.lane = l; }
      list.forEach((it) => (it.lanes = Math.max(1, ends.length)));
    }
    return Object.values(byRing).flat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inst, box, visPeople, override, S, E, st.wedding, eff.people, st.universe]);

  const conflicts = useMemo(() => findConflicts(eff, st, S, E), [eff, st, S, E]);
  const hard = useMemo(() => { const k = new Set<string>(), soft = new Set<string>(); for (const c of conflicts) { const t = c.hard ? k : soft; t.add(c.a); if (c.b) t.add(c.b); } return { hard: k, soft }; }, [conflicts]);
  const free = useMemo(() => (st.showFree && st.universe !== 'wedding' && (scale === 3 || scale === 4) ? freeIntervals(eff, st, S, E, [], 20 * 60000) : []), [eff, st, S, E, scale]);
  const commonFree = useMemo(() => (common.length && box.people && (scale === 3 || scale === 4) ? freeIntervals(eff, st, S, E, common, 30 * 60000) : []), [eff, st, S, E, scale, common, box.people]);

  const mid = (it: Item) => (it.a0 + it.a1) / 2;
  const primary = (id: string) => items.find((i) => i.id === id && !i.syn && LINKABLE.has(i.ring));
  const selItem = selKey ? items.find((i) => i.key === selKey && !i.syn && LINKABLE.has(i.ring)) || items.find((i) => i.key === selKey) : null;
  const selId = selKey ? baseId(selKey) : null;

  const links = useMemo(() => {
    if (!st.showLinks) return [];
    const out: { id: string; d: string; bad: boolean; hot: boolean; x: number; y: number; dx: number; dy: number }[] = [];
    for (const l of Object.values(eff.links)) {
      const a = primary(l.from), b = primary(l.to);
      if (!a || !b) continue;
      const pa = pt(box[a.ring].r, mid(a)), pb = pt(box[b.ring].r, mid(b));
      const cx = (pa.x + pb.x) * 0.12, cy = (pa.y + pb.y) * 0.12;
      out.push({ id: l.id, d: `M${pa.x.toFixed(1)} ${pa.y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${pb.x.toFixed(1)} ${pb.y.toFixed(1)}`, bad: conflicts.some((c) => c.id === `d:${l.id}`), hot: !!selId && (l.from === selId || l.to === selId), x: pa.x, y: pa.y, dx: pb.x, dy: pb.y });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, eff.links, conflicts, selId, st.showLinks]);

  const colorOf = (it: Item) => (th.mono ? 'var(--fg)' : it.person ? it.person.color : it.m.color || st.categories[it.m.category]?.color || 'var(--accent)');
  const state = (it: Item) => (it.end <= nowQ ? 'past' : it.start <= nowQ ? 'now' : 'future');
  const sel = !!selKey;

  const lanePos = (it: Item) => {
    const b = box[it.ring]; const lt = Math.min(it.person ? 22 : 34, (b.t - 6) / it.lanes);
    return { r: b.r + b.t / 2 - 3 - lt * (it.lane + 0.5), lt };
  };

  return (
    <g>
      {st.showFree && free.map((f, i) => { const a0 = ang(f.start), a1 = ang(f.end); return a1 - a0 > 0.4 ? <path key={i} d={arcD(INNER - 8, a0, a1)} fill="none" stroke="var(--glow)" strokeWidth={4} strokeLinecap="round" opacity={0.7} filter="url(#glow)"><title>{`Disponible ${fmtTime(f.start, st.tz)}–${fmtTime(f.end, st.tz)} · ${dur(f.end - f.start)}`}</title></path> : null; })}
      {commonFree.map((f, i) => { const b = box.people; const a0 = ang(f.start), a1 = ang(f.end); return <path key={`c${i}`} d={arcD(b.r, a0, a1)} fill="none" stroke="var(--fg)" strokeWidth={b.t - 8} strokeLinecap="butt" opacity={0.2} filter="url(#glow)"><title>{`Libre ensemble ${fmtTime(f.start, st.tz)}–${fmtTime(f.end, st.tz)}`}</title></path>; })}

      {selItem && <g pointerEvents="none">
        <path d={wedge(INNER - 4, 442, selItem.a0, selItem.a1)} fill="var(--accent)" opacity={0.1} />
        {[selItem.a0, selItem.a1].map((a, i) => { const p1 = pt(INNER - 4, a), p2 = pt(442, a); return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="var(--glow)" strokeWidth={0.8} opacity={0.8} />; })}
        {[[selItem.a0, selItem.start], [selItem.a1, selItem.end]].map(([a, t], i) => { const q = pt(compactR(p.compact), a); return <text key={i} x={q.x} y={q.y} fontSize={p.compact ? 24 : 17} textAnchor="middle" dominantBaseline="central" fill="var(--glow)" style={{ fontFamily: 'var(--font-sans)', fontWeight: 500 }}>{fmtTime(t, st.tz, st.hour12)}</text>; })}
      </g>}

      {ghosts.map((g) => { const b = box[ringOf(g)]; if (!b) return null; const a0 = ang(g.start), a1 = ang(g.end); if (g.end < S || g.start > E) return null; return <path key={`g${g.id}`} d={arcD(b.r, a0, Math.max(a1, a0 + 1))} fill="none" stroke="var(--fg)" strokeOpacity={0.45} strokeWidth={Math.min(b.t - 8, 14)} strokeDasharray="2 4" pointerEvents="none" />; })}

      {items.map((it) => {
        const b = box[it.ring]; if (!b) return null;
        const col = colorOf(it);
        const isSel = it.key === selKey || (selId === it.id && it.ring !== 'people');
        const isHard = hard.hard.has(it.key) || hard.hard.has(it.id);
        const isSoft = hard.soft.has(it.key) || hard.soft.has(it.id);
        const stt = state(it);
        const base = stt === 'past' ? 0.42 : 1;
        const op0 = sel && !isSel ? Math.min(base, 0.4) : it.person ? 0.78 : base;
        const op = p.selRing && it.ring !== p.selRing ? Math.min(op0, 0.2) : op0;
        const m = it.m;
        const interactive = it.ring !== 'people' || !!it.syn;
        const aria = `${m.title}, ${fmtTime(it.start, st.tz)} à ${fmtTime(it.end, st.tz)}`;
        const hit = { 'data-k': interactive && !it.syn ? it.key : undefined, 'data-syn': it.syn ? it.key : undefined, role: interactive ? 'button' : undefined, tabIndex: interactive ? 0 : undefined, 'aria-label': interactive ? aria : undefined };

        if (it.ring === 'documents' || it.ring === 'memories') {
          const q = pt(b.r, mid(it)); const R = Math.min(11, b.t / 2 - 2);
          return (
            <g key={`${it.ring}:${it.key}`} opacity={op} transform={`translate(${q.x} ${q.y})`} {...hit}>
              <circle r={Math.max(R + 5, 14)} fill="transparent" />
              {it.ring === 'documents'
                ? <><path d={`M${-R * 0.7} ${-R}H${R * 0.2}L${R * 0.7} ${-R * 0.4}V${R}H${-R * 0.7}Z`} fill="var(--bg)" stroke={col} strokeWidth={1.4} pointerEvents="none" /><text y={R * 0.35} textAnchor="middle" fontSize={R * 0.9} fill="var(--fg)" pointerEvents="none">{m.docs.length}</text></>
                : <path d={`M0 ${-R}L${R * 0.28} ${-R * 0.28}L${R} 0L${R * 0.28} ${R * 0.28}L0 ${R}L${-R * 0.28} ${R * 0.28}L${-R} 0L${-R * 0.28} ${-R * 0.28}Z`} fill={m.media.length ? col : 'none'} stroke={col} strokeWidth={1.3} filter={stt === 'past' ? undefined : 'url(#glow)'} pointerEvents="none" />}
            </g>
          );
        }
        if (it.ring === 'finance') {
          const f = m.finance!; const fi = financeOf({ ...m, start: it.start, end: it.end })!;
          const fc = th.mono ? 'var(--fg)' : FIN_COL[f.kind] || col; const lt = b.t - 12;
          return (
            <g key={`f:${it.key}`} opacity={op} {...hit}>
              <path d={arcD(b.r, it.a0, it.a1)} fill="none" stroke="transparent" strokeWidth={Math.max(lt, 18)} pointerEvents="stroke" />
              <path d={arcD(b.r, it.a0, it.a1)} fill="none" stroke={fc} strokeWidth={lt} strokeOpacity={fi.confirmed ? 0.95 : 0.35} strokeDasharray={fi.confirmed ? undefined : '5 4'} strokeLinecap={th.cap} pointerEvents="none" />
              {fi.confirmed && <path d={arcD(b.r, it.a0, it.a1)} fill="none" stroke="var(--bg)" strokeWidth={1} strokeOpacity={0.5} pointerEvents="none" />}
            </g>
          );
        }
        const { r, lt } = lanePos(it);
        const dash = m.simulated ? `${Math.max(5, lt * 0.6)} ${Math.max(3, lt * 0.32)}` : m.status === 'tentative' && !it.person ? `${Math.max(4, lt * 0.35)} ${Math.max(3, lt * 0.22)}` : undefined;
        const av = it.avatar; const isSelRing = p.selRing === it.ring; const avR = isSelRing ? Math.max(14, Math.min(28, lt * 1.25)) : Math.max(12, Math.min(23, lt * 0.95)); const avOn = !!av && (isSelRing || lt >= 10) && lt >= 5.5 && (((it.a1 - it.a0) * Math.PI) / 180) * r > avR * 2.4;
        const avP = avOn ? pt(r, it.a0) : null; const cid = `av-${it.ring}-${it.key.replace(/[^A-Za-z0-9]/g, '')}`;
        const mono = th.mono ? (m.category === 'moment' ? 0.55 : m.category === 'projet' ? 0.8 : 1) : 1;
        return (
          <g key={`${it.ring}:${it.key}`} opacity={op * mono} className={stt === 'now' && !it.person ? 'pulse-now' : undefined} filter={th.organic && !it.person ? 'url(#organic)' : undefined} {...hit}>
            {(isHard || isSoft) && !it.person && <path d={arcD(r, it.a0, it.a1)} fill="none" stroke="#f472b6" strokeWidth={lt + 5} strokeLinecap={th.cap} strokeOpacity={isHard ? 0.85 : 0.5} strokeDasharray={isHard ? undefined : '2 3'} pointerEvents="none" />}
            {isSel && <path d={arcD(r, it.a0, it.a1)} fill="none" stroke="var(--fg)" strokeWidth={lt + 5} strokeLinecap={th.cap} pointerEvents="none" opacity={0.95} />}
            <path d={arcD(r, it.a0, it.a1)} fill="none" stroke={col} strokeWidth={lt} strokeLinecap={th.cap} strokeDasharray={dash} pointerEvents="none" filter={stt !== 'past' && !it.person && !th.mono ? 'url(#pill)' : undefined} />
            {it.m.kind === 'travel' && <path d={arcD(r, it.a0, it.a1)} fill="none" stroke="var(--bg)" strokeWidth={1.2} strokeDasharray="1 5" pointerEvents="none" opacity={0.8} />}
            {it.ring === 'soundtrack' && m.sound && (() => {
              const len = (((it.a1 - it.a0) * Math.PI) / 180) * r; const n = Math.max(4, Math.min(120, Math.floor(len / 4.4))); const bars = waveBars(m.id, n); const sil = m.sound.kind === 'silence'; const amb = m.sound.kind === 'ambience';
              return <g pointerEvents="none" stroke="var(--bg)" strokeLinecap="round" strokeOpacity={sil ? 0.45 : 0.62} strokeWidth={Math.max(1.3, Math.min(2.4, lt / 12))}>{bars.map((b, k) => { const a = it.a0 + ((it.a1 - it.a0) * (k + 0.5)) / n; const hgt = sil ? 1.6 : amb ? lt * (0.22 + 0.2 * Math.sin(k / 3.2)) : lt * 0.82 * b; const p0 = pt(r - hgt / 2, a), p1 = pt(r + hgt / 2, a); return <line key={k} x1={p0.x.toFixed(1)} y1={p0.y.toFixed(1)} x2={p1.x.toFixed(1)} y2={p1.y.toFixed(1)} />; })}</g>;
            })()}
            {interactive && <path d={arcD(r, Math.max(0, it.a0 - 1.5), it.a1 + 1.5)} fill="none" stroke="transparent" strokeWidth={Math.max(lt, 20)} pointerEvents="stroke" />}
            {avP && av && <g transform={`translate(${avP.x.toFixed(1)} ${avP.y.toFixed(1)})`} pointerEvents="none">
              <clipPath id={cid}><circle r={avR} /></clipPath>
              {av.photo ? <image href={av.photo} x={-avR} y={-avR} width={avR * 2} height={avR * 2} clipPath={`url(#${cid})`} preserveAspectRatio="xMidYMid slice" /> : <><circle r={avR} fill={av.color} /><text textAnchor="middle" dominantBaseline="central" fontSize={avR} fill="#111" fontWeight={600}>{av.initial}</text></>}
              <circle r={avR} fill="none" stroke="#fff" strokeWidth={2.2} /><circle r={avR + 1.6} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth={1.4} />
            </g>}
            {isSel && interactive && it.m.owner === 'me' && (scale >= 2 && scale <= 4) && ['s', 'e'].map((h) => { const q = pt(r, h === 's' ? it.a0 : it.a1); return <circle key={h} data-h={h} data-k={it.key} cx={q.x} cy={q.y} r={p.compact ? 15 : 9} fill="var(--bg)" stroke="var(--fg)" strokeWidth={1.6} style={{ cursor: 'ew-resize' }} />; })}
          </g>
        );
      })}

      {links.map((l) => (
        <g key={l.id} pointerEvents="none" opacity={st.universe === 'wedding' ? (l.hot ? 1 : 0.14) : sel && !l.hot ? 0.25 : 1}>
          <path d={l.d} fill="none" stroke={l.bad ? 'var(--coral)' : 'var(--glow)'} strokeWidth={l.hot ? 3.2 : 1.6} opacity={0.35} filter="url(#glow)" />
          <path d={l.d} fill="none" stroke={l.bad ? 'var(--coral)' : 'var(--fg)'} strokeWidth={l.hot ? 1.8 : 1} className={p.compact || true ? 'flow' : ''} strokeDasharray="3 7" />
          <circle cx={l.dx} cy={l.dy} r={3.2} fill={l.bad ? 'var(--coral)' : 'var(--fg)'} />
          <circle cx={l.x} cy={l.y} r={2} fill={l.bad ? 'var(--coral)' : 'var(--glow)'} />
        </g>
      ))}
    </g>
  );
}
const compactR = (c: boolean) => (c ? 418 : 424);

function HeatContent({ span, scale, p }: { span: Span; scale: number; p: CommonProps }) {
  const { moments, settings: st, boxes, visPeople, selKey } = p;
  const th = THEMES[st.theme];
  const S = span.start, E = span.end, L = E - S;
  const segs = span.segs;
  const inst = useMemo(() => instancesIn(moments, S - 864e5, E + 864e5, st.tz).filter((i) => i.end > S && i.start < E), [moments, S, E, st.tz]);
  const heat = useMemo(() => {
    const H: Record<string, number[]> = {};
    const add = (ring: string, i: number, v: number) => { (H[ring] ||= new Array(segs.length).fill(0))[i] += v; };
    for (const it of inst) {
      const mine = it.m.owner === 'me';
      for (let k = 0; k < segs.length; k++) {
        const sg = segs[k];
        if (it.start >= sg.end || it.end <= sg.start) { if (it.start >= sg.end) break; continue; }
        const ov = Math.min(it.end, sg.end) - Math.max(it.start, sg.start);
        const w = ov / (sg.end - sg.start);
        if (mine) {
          add(ringOf(it.m), k, w);
          if (it.m.docs.length) add('documents', k, 0.12);
          if (it.m.finance) add('finance', k, 0.15);
          if (it.m.media.length || it.m.important) add('memories', k, 0.2);
          if (it.m.venueId) add('venues', k, w);
          if (it.m.attend) add('guests', k, w);
          if (it.m.equipIds?.length) add('equipment', k, w);
          if (it.m.universe === 'wedding' && it.m.attend) add('people', k, w);
        } else add('people:' + it.m.owner, k, w);
      }
    }
    return H;
  }, [inst, segs]);
  const stars = useMemo(() => inst.filter((i) => i.m.owner === 'me' && (i.m.important || i.m.media.length)).slice(0, 400), [inst]);
  const ang = (t: number) => ((Math.min(E, Math.max(S, t)) - S) / L) * 360;
  const starRing = boxes.find((b) => b.id === 'memories') || boxes.find((b) => b.kind === 'data');
  return (
    <g>
      {boxes.filter((b) => b.kind === 'data').map((b) => segs.map((sg, k) => {
        let v = 0, col = 'var(--accent)';
        if (b.id === 'people' && st.universe !== 'wedding') { v = visPeople.reduce((a, pe) => a + (heat['people:' + pe.id]?.[k] || 0), 0); col = 'var(--fg)'; }
        else { v = heat[b.id]?.[k] || 0; col = b.id === 'moments' ? st.categories.moment.color : b.id === 'projects' ? st.categories.projet.color : b.id === 'events' ? st.categories.evenement.color : b.id === 'finance' ? '#c7d2fe' : 'var(--fg)'; }
        const inten = Math.min(1, v / (scale === 8 ? 0.05 : scale === 7 ? 0.1 : 0.16));
        const a0 = ang(sg.start) + 0.35, a1 = ang(sg.end) - 0.35;
        if (a1 <= a0) return null;
        return <path key={`${b.id}${k}`} d={arcD(b.r, a0, a1)} fill="none" stroke={th.mono ? 'var(--fg)' : col} strokeWidth={b.t - 8} strokeOpacity={0.05 + 0.9 * inten} strokeLinecap="butt" pointerEvents="none" />;
      }))}
      {starRing && stars.map((i) => { const a = (ang(i.start) + ang(i.end)) / 2; const q = pt(starRing.r, a); const R = Math.min(9, starRing.t / 2 - 2);
        return <g key={i.key} data-k={i.key} role="button" tabIndex={0} aria-label={i.m.title} transform={`translate(${q.x} ${q.y})`} opacity={selKey && selKey !== i.key ? 0.5 : 1}>
          <circle r={14} fill="transparent" />
          <path d={`M0 ${-R}L${R * 0.28} ${-R * 0.28}L${R} 0L${R * 0.28} ${R * 0.28}L0 ${R}L${-R * 0.28} ${R * 0.28}L${-R} 0L${-R * 0.28} ${-R * 0.28}Z`} fill="var(--fg)" stroke="var(--bg)" strokeWidth={1} filter="url(#glow)" pointerEvents="none" />
        </g>; })}
      <text textAnchor="middle" y={-INNER + 40} fontSize={14} fill="var(--dim)" opacity={0.7} style={{ fontFamily: 'var(--font-sans)', letterSpacing: '.25em' }} pointerEvents="none">{scale === 6 ? 'SEMAINES' : scale === 7 ? 'SEMAINES' : 'MOIS'}</text>
    </g>
  );
}

function LifeYearLabels({ st, nowQ }: { st: Settings; nowQ: number }) {
  const py = parts(nowQ, st.tz).y; const first = Math.min(st.birthYear, py); const n = py - first + 1; const r0 = 190, r1 = 430; const dr = n > 1 ? (r1 - r0) / (n - 1) : 0;
  const ys: number[] = []; for (let y = first; y <= py; y++) if (y === py || y === first || (y % 5 === 0 && py - y >= 3 && y - first >= 3)) ys.push(y);
  return (
    <g pointerEvents="none" aria-hidden>
      {ys.map((y) => { const cur = y === py; const w = cur ? 50 : 44; const cy = -(r0 + (y - first) * dr);
        return <g key={y} transform={`translate(0 ${cy})`}><rect x={-w / 2} y={-10} width={w} height={20} rx={10} fill={cur ? '#fff' : 'rgba(0,0,0,.62)'} stroke={cur ? 'none' : 'rgba(255,255,255,.35)'} strokeWidth={0.8} /><text textAnchor="middle" dominantBaseline="central" y={0.5} fontSize={cur ? 14 : 13} fontWeight={cur ? 700 : 600} fill={cur ? '#111' : '#fff'} style={{ fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums' }}>{y}</text></g>; })}
    </g>
  );
}
function LifeContent({ p }: { p: CommonProps }) {
  const { moments, settings: st, selKey, nowQ } = p;
  const th = THEMES[st.theme];
  const py = parts(nowQ, st.tz).y;
  const years: number[] = []; for (let y = Math.min(st.birthYear, py); y <= py; y++) years.push(y);
  const n = years.length; const r0 = 190, r1 = 430; const dr = n > 1 ? (r1 - r0) / (n - 1) : 0;
  const rOf = (y: number) => r0 + (y - years[0]) * dr;
  const fracYear = (ts: number, y: number) => (ts - zoned(y, 1, 1, 0, 0, 0, st.tz)) / (zoned(y + 1, 1, 1, 0, 0, 0, st.tz) - zoned(y, 1, 1, 0, 0, 0, st.tz));
  const stars = useMemo(() => {
    const out: { key: string; id: string; m: Moment; y: number; a: number; r: number; big: boolean; rec: boolean; ts: number }[] = [];
    for (const m of moments) {
      if (m.owner !== 'me' || !(m.important || m.media.length || m.recurrence?.freq === 'yearly')) continue;
      const y0 = parts(m.start, st.tz).y;
      if (m.recurrence?.freq === 'yearly') { for (let y = y0; y <= py; y++) { if (y < years[0]) continue; const ts = zoned(y, parts(m.start, st.tz).m, parts(m.start, st.tz).d, 12, 0, 0, st.tz); out.push({ key: y === y0 ? m.id : `${m.id}@${zoned(y, parts(m.start, st.tz).m, parts(m.start, st.tz).d, parts(m.start, st.tz).h, parts(m.start, st.tz).mi, 0, st.tz)}`, id: m.id, m, y, a: fracYear(ts, y) * 360, r: 0, big: y === y0, rec: y !== y0, ts }); } }
      else if (y0 >= years[0] && y0 <= py) out.push({ key: m.id, id: m.id, m, y: y0, a: fracYear(m.start, y0) * 360, r: 0, big: true, rec: false, ts: m.start });
    }
    return out.map((s) => ({ ...s, r: rOf(s.y) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moments, st.tz, st.birthYear, py]);
  const lines = useMemo(() => {
    const byP: Record<string, typeof stars> = {};
    for (const s of stars) if (s.big) for (const pt0 of s.m.participants) (byP[pt0.personId] ||= []).push(s);
    return Object.entries(byP).filter(([, l]) => l.length > 1).map(([pid, l]) => ({ pid, pts: [...l].sort((a, b) => a.ts - b.ts).map((s) => pt(s.r, s.a)) }));
  }, [stars]);
  const people = useApp((s) => s.data.people);
  const nowPos = pt(rOf(py), fracYear(nowQ, py) * 360);
  return (
    <g>
      {years.map((y) => (
        <g key={y}>
          <circle r={rOf(y)} fill="none" stroke="var(--fg)" strokeOpacity={y === py ? 0.7 : y % 10 === 0 ? 0.4 : 0.18} strokeWidth={y % 10 === 0 || y === py ? 0.9 : 0.5} />
          <circle r={rOf(y)} fill="none" stroke="transparent" strokeWidth={Math.max(dr, 6)} data-zt={`${zoned(y, 7, 1, 0, 0, 0, st.tz)}:7`} style={{ cursor: 'pointer' }} />
        </g>
      ))}
      {lines.map((l) => <path key={l.pid} d={l.pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('')} fill="none" stroke={people[l.pid]?.color || 'var(--glow)'} strokeWidth={0.9} strokeOpacity={0.55} strokeDasharray="1 4" pointerEvents="none" />)}
      {stars.map((s) => { const q = pt(s.r, s.a); const R = s.rec ? 2.6 : 4 + Math.min(6, s.m.media.length * 1.5 + (s.m.important ? 2 : 0));
        return <g key={s.key} data-k={s.key} role="button" tabIndex={0} aria-label={s.m.title} transform={`translate(${q.x} ${q.y})`} opacity={selKey && selKey !== s.key ? 0.55 : 1}>
          <circle r={12} fill="transparent" />
          {s.rec ? <circle r={R} fill="var(--fg)" opacity={0.7} pointerEvents="none" /> : <path d={`M0 ${-R}L${R * 0.25} ${-R * 0.25}L${R} 0L${R * 0.25} ${R * 0.25}L0 ${R}L${-R * 0.25} ${R * 0.25}L${-R} 0L${-R * 0.25} ${-R * 0.25}Z`} fill={s.m.media.length ? 'var(--fg)' : 'var(--glow)'} filter="url(#glow)" pointerEvents="none" />}
        </g>; })}
      <circle cx={nowPos.x} cy={nowPos.y} r={5} fill="var(--accent)" stroke="var(--fg)" strokeWidth={1.5} className="pulse-now" pointerEvents="none" />
      <text textAnchor="middle" y={-INNER + 26} fontSize={13} fill="var(--dim)" style={{ fontFamily: 'var(--font-sans)', letterSpacing: '.3em' }} pointerEvents="none">{th.id === 'monochrome' ? 'CONSTELLATIONS' : 'CONSTELLATIONS · 1 ANNEAU = 1 AN'}</text>
    </g>
  );
}

const Layer = memo(function Layer({ scale, focus, opacity, tf, p }: { scale: number; focus: number; opacity: number; tf: number; p: CommonProps }) {
  const st = p.settings; const th = THEMES[st.theme];
  const span = useMemo(() => getSpan(scale, focus, st.tz, st.weekStart, st.hour12, st.birthYear), [scale, focus, st.tz, st.weekStart, st.hour12, st.birthYear]);
  return (
    <g opacity={opacity} transform={`scale(${tf})`} style={{ transition: 'none' }}>
      {scale < 9 && <Bezel span={span} th={th} st={st} compact={p.compact} scale={scale} />}
      {scale === 9 ? <LifeContent p={p} /> : scale >= 6 ? <HeatContent span={span} scale={scale} p={p} /> : <DetailContent span={span} scale={scale} p={p} />}
    </g>
  );
});

function NowLayer({ boxes, span, scale, st }: { boxes: RingBox[]; span: Span; scale: number; st: Settings }) {
  const smooth = st.motion === 'full';
  const now = useNow(smooth ? 40 : 1000);
  const p = parts(now, st.tz);
  const frac: Record<string, number> = {
    seconds: (p.s + (now % 1000) / 1000) / 60, minutes: (p.mi + p.s / 60) / 60,
    hours: (now - dayStart(now, st.tz)) / dayLength(now, st.tz),
  };
  const inSpan = now >= span.start && now < span.end;
  const a = ((now - span.start) / (span.end - span.start)) * 360;
  const h = pt(INNER - 6, a), h2 = pt(444, a);
  return (
    <g pointerEvents="none">
      {boxes.filter((b) => b.kind === 'time').map((b) => {
        const f = Math.max(0.0005, frac[b.id]); const head = pt(b.r, f * 360);
        return <g key={b.id}><path d={arcD(b.r, 0, f * 360)} fill="none" stroke={THEMES[st.theme].mono ? 'var(--accent)' : 'url(#tg)'} strokeWidth={b.t + 3} strokeLinecap="round" filter="url(#glow)" /><circle cx={head.x} cy={head.y} r={b.id === 'seconds' ? 3.4 : 4.2} fill="var(--fg)" /></g>;
      })}
      {inSpan && scale < 9 && <g>
        <line x1={h.x} y1={h.y} x2={h2.x} y2={h2.y} stroke="var(--fg)" strokeWidth={1.3} opacity={0.9} filter="url(#glow)" />
        <circle cx={h2.x} cy={h2.y} r={4} fill="var(--fg)" />
      </g>}
    </g>
  );
}

const moonName = (ts: number) => moon(ts + 12 * 36e5).name;
function CenterClock({ size, scale, span, compact }: { size: number; scale: number; span: Span; compact: boolean }) {
  const st = useApp((s) => s.settings);
  const follow = useApp((s) => s.follow);
  const selected = useApp((s) => s.selected);
  const moment = useApp((s) => (s.selected ? s.preview?.[s.selected.id] ?? s.data.moments[s.selected.id] : null));
  const goNow = useApp((s) => s.goNow); const select = useApp((s) => s.select);
  const now = useNow(1000);
  const p = parts(now, st.tz);
  const tfont = Math.max(20, size * 0.068), small = Math.max(11, size * 0.022);
  const box = (INNER - 10) * 2 * (size / 1000);
  const wrap: React.CSSProperties = { position: 'absolute', left: (size - box) / 2, top: (size - box) / 2, width: box, height: box, borderRadius: '50%' };
  if (moment && selected) {
    const occStart = selected.occ || moment.start;
    const d = moment.end - moment.start;
    const left = occStart - now;
    const status = now >= occStart + d ? 'terminé' : now >= occStart ? `en cours · ${dur(occStart + d - now)} restant` : `dans ${dur(left)}`;
    return (
      <button onClick={() => select(null)} aria-label="Quitter le moment" style={wrap} className="flex flex-col items-center justify-center text-center px-3 anim-fade focus-visible:outline-none">
        <span className="serif italic leading-tight" style={{ fontSize: Math.max(13, size * 0.034), maxWidth: '92%', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{moment.title || 'Nouveau moment'}</span>
        <span className="mt-1 tabular-nums" style={{ fontSize: small * 1.1, color: 'var(--dim)' }}>{fmtTime(occStart, st.tz, st.hour12)} – {fmtTime(occStart + d, st.tz, st.hour12)}</span>
        {!compact && <span className="mt-0.5" style={{ fontSize: small, color: 'var(--glow)' }}>{status}</span>}
      </button>
    );
  }
  const WC = wedOn(st) ? st.wedding : undefined;
  const date = fmt(now, st.tz, { weekday: 'long', day: 'numeric', month: 'long' });
  const timeStr = fmtTime(now, st.tz, st.hour12);
  const scaleName = SCALES[Math.round(scale)]?.label || '';
  return (
    <div style={wrap} className="flex flex-col items-center justify-center">
      <button onClick={goNow} aria-label={t('Revenir au moment présent')} title={t('Revenir à maintenant')} className="flex flex-col items-center justify-center rounded-full w-full h-full focus-visible:outline-none" style={{ gap: Math.max(4, size * 0.012) }}>
        <span className="tabular-nums leading-none flex items-baseline" style={{ fontSize: tfont * 1.12, fontWeight: 500, letterSpacing: '-.04em', fontFamily: 'var(--font-serif)' }}>
          {timeStr}
          {st.showSeconds && <span style={{ fontSize: tfont * 0.42, marginLeft: 4, color: 'var(--fg)', fontWeight: 400 }}>{String(p.s).padStart(2, '0')}</span>}
        </span>
        {st.showDate && <span className="capitalize" style={{ fontSize: small * 1.05, color: 'var(--dim)', letterSpacing: '.03em' }}>{date}</span>}
        {scaleName && !compact && <span className="uppercase tracking-[.18em]" style={{ fontSize: small * 0.78, color: 'var(--glow)', opacity: 0.85, marginTop: 2 }}>{scaleName}</span>}
        {!compact && (st.calSecondary || st.holidays) && <span className="text-center leading-tight" style={{ fontSize: small * 0.88, color: 'var(--dim)' }}>{dayExtras(now, st.tz, { calSecondary: st.calSecondary, holidays: st.holidays }).join(' · ')}</span>}
        {st.moonOn && <span aria-label="Phase de la lune" title={moonName(now)} style={{ fontSize: small * 1.45, lineHeight: 1, color: 'var(--dim)' }}>☾</span>}
      </button>
    </div>
  );
}

export default function Dial({ size }: { size: number }) {
  const data = useApp((s) => s.data), settings = useApp((s) => s.settings), preview = useApp((s) => s.preview);
  const zoom = useApp((s) => s.zoom), focus = useApp((s) => s.focus), follow = useApp((s) => s.follow);
  const selected = useApp((s) => s.selected), selRing = useApp((s) => s.selRing), pin = useApp((s) => s.pin), common = useApp((s) => s.common);
  const A = useApp.getState;
  const compact = size < 560;
  const th = THEMES[settings.theme];
  const scaleR = Math.round(zoom);
  const now = useNow(follow && zoom < 1.5 ? 200 : 15000);
  const effFocus = follow ? now : focus;
  const worldOn = useApp((s) => s.world);
  const fq = (s: number) => (s === 0 ? Math.floor(effFocus / 1000) * 1000 : Math.floor(effFocus / 60000) * 60000);
  const nowQ = scaleR === 0 ? Math.floor(now / 1000) * 1000 : Math.floor(now / 15000) * 15000;

  const draft = useApp((s) => s.draft);
  const eff = useMemo<Data>(() => {
    if (!preview && !draft) return data;
    const moments = { ...data.moments };
    for (const [k, v] of Object.entries(preview || {})) { if (v) moments[k] = v; else delete moments[k]; }
    if (draft) moments[draft.id] = draft;
    return { ...data, moments };
  }, [data, preview, draft]);
  const universe = settings.universe || 'life'; const WD = wedOn(settings) ? settings.wedding : undefined;
  const moments = useMemo(() => {
    const fl = WD?.filter || {};
    const pass = (m: Moment) => {
      if (m.owner !== 'me') return universe === 'life';
      if (!inU(m, universe)) return false;
      if (!WD) return true;
      if (fl.venue && m.venueId !== fl.venue) return false;
      if (fl.provider && !m.participants.some((q) => q.personId === fl.provider)) return false;
      if (fl.group && !(m.attend && (m.attend.includes('all') || m.attend.includes(fl.group)))) return false;
      return true;
    };
    return Object.values(eff.moments).filter(pass);
  }, [eff.moments, universe, WD]);
  const ghosts = useMemo(() => (preview ? Object.keys(preview).map((id) => data.moments[id]).filter((m): m is Moment => !!m && !m.recurrence) : []), [preview, data.moments]);
  const ringsNow = ringsOf(settings);
  const boxes = useMemo(() => layoutRings(ringsNow, selRing), [ringsNow, selRing]);
  const visPeople = useMemo(() => {
    const hidden = new Set<string>();
    for (const p of Object.values(eff.people)) {
      const sp = settings.spaces.filter((s) => s.members.includes(p.id));
      if (p.visible === false || (sp.length && !sp.some((s) => s.visible))) hidden.add(p.id);
    }
    return Object.values(eff.people).filter((p) => !hidden.has(p.id) && inU(p, universe));
  }, [eff.people, settings.spaces, universe]);

  const [override, setOverride] = useState<Override | null>(null);
  const [range, setRange] = useState<{ start: number; end: number } | null>(null);
  const selKey = selected ? (selected.occ ? `${selected.id}@${selected.occ}` : selected.id) : draft ? draft.id : null;
  const common$: CommonProps = { eff, moments, settings, boxes, visPeople, nowQ, selRing, selKey, override, ghosts, common, compact };

  const span = useMemo(() => getSpan(scaleR, fq(scaleR), settings.tz, settings.weekStart, settings.hour12, settings.birthYear),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scaleR, Math.floor(effFocus / (scaleR === 0 ? 1000 : 60000)), settings.tz, settings.weekStart, settings.hour12, settings.birthYear]);
  const spanRef = useRef(span); spanRef.current = span;
  const scaleRef = useRef(scaleR); scaleRef.current = scaleR;

  const z0 = Math.floor(zoom), fr = zoom - z0;
  const layers: { scale: number; opacity: number; tf: number }[] = fr < 0.015 || z0 >= 9 ? [{ scale: Math.min(9, Math.round(zoom)), opacity: 1, tf: 1 }]
    : fr > 0.985 ? [{ scale: z0 + 1, opacity: 1, tf: 1 }]
      : [{ scale: z0, opacity: 1 - fr, tf: 1 - fr * 0.22 }, { scale: z0 + 1, opacity: fr, tf: 1 + (1 - fr) * 0.22 }];

  /* ---------------- gestures ---------------- */
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  type G = { kind: 'pending' | 'jog' | 'create' | 'move' | 'resizeS' | 'resizeE' | 'pinch'; x0: number; y0: number; a0: number; lastA: number; acc: number; moved: boolean; key?: string; id?: string; occ?: number; start?: number; end?: number; zoom0?: number; dist0?: number; target?: Element | null; region: 'bezel' | 'data'; t0: number };
  const g = useRef<G | null>(null);

  const polar = (cx: number, cy: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const k = 1000 / r.width;
    const dx = (cx - (r.left + r.width / 2)) * k, dy = (cy - (r.top + r.height / 2)) * k;
    return { r: Math.hypot(dx, dy), a: ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360 };
  };
  const timeAt = (a: number, snap = true) => {
    const sp = spanRef.current; let t = sp.start + (a / 360) * (sp.end - sp.start);
    const sn = snapFor(scaleRef.current);
    if (snap && sn) t = sp.start + Math.round((t - sp.start) / sn) * sn;
    return Math.max(sp.start, Math.min(sp.end, t));
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.button > 0) return;
    svgRef.current?.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2) {
      const [p1, p2] = [...ptrs.current.values()];
      g.current = { kind: 'pinch', x0: 0, y0: 0, a0: 0, lastA: 0, acc: 0, moved: true, zoom0: A().zoom, dist0: Math.hypot(p1.x - p2.x, p1.y - p2.y), region: 'data', t0: 0 };
      return;
    }
    const po = polar(e.clientX, e.clientY);
    const target = (e.target as Element).closest('[data-k],[data-zt],[data-h],[data-syn],[data-rl]');
    const handle = (e.target as Element).getAttribute?.('data-h');
    const key = target?.getAttribute('data-k') || undefined;
    g.current = { kind: handle === 's' ? 'resizeS' : handle === 'e' ? 'resizeE' : 'pending', x0: e.clientX, y0: e.clientY, a0: po.a, lastA: po.a, acc: 0, moved: false, key, target, region: po.r > 440 ? 'bezel' : 'data', t0: Date.now() };
    if (key) {
      const id = baseId(key); const m = A().data.moments[id];
      if (m) { g.current.id = id; g.current.occ = key.includes('@') ? +key.split('@')[1] : undefined; const inst = instancesIn([m], spanRef.current.start - 864e5 * 400, spanRef.current.end + 864e5, A().settings.tz).find((i) => i.key === key); g.current.start = inst?.start ?? m.start; g.current.end = inst?.end ?? m.end; }
    }
  };
  const [hover, setHover] = useState<{ key: string; x: number; y: number } | null>(null);
  const onHover = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || g.current) return;
    const el = (e.target as Element).closest?.('[data-k],[data-syn]');
    const k = el?.getAttribute('data-k') || el?.getAttribute('data-syn');
    const r = wrapRef.current?.getBoundingClientRect();
    if (k && r) setHover({ key: k, x: e.clientX - r.left, y: e.clientY - r.top }); else if (hover) setHover(null);
  };
  const onMove = (e: React.PointerEvent) => {
    onHover(e);
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const gg = g.current; if (!gg) return;
    if (gg.kind === 'pinch') {
      if (ptrs.current.size < 2) return;
      const [p1, p2] = [...ptrs.current.values()];
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      const z = (gg.zoom0 ?? 3) - Math.log2(d / (gg.dist0 || d)) * 2.2;
      const zz = Math.max(0, Math.min(9, z));
      A().setZoom(zz); useApp.setState({ zoomTarget: zz });
      return;
    }
    if (ptrs.current.size > 1) return;
    const dxy = Math.hypot(e.clientX - gg.x0, e.clientY - gg.y0);
    if (!gg.moved && dxy < 6) return;
    const po = polar(e.clientX, e.clientY);
    const da = angDiff(po.a, gg.lastA);
    if (!gg.moved) { gg.moved = true; }
    gg.lastA = po.a; gg.acc += da;
    const sp = spanRef.current, L = sp.end - sp.start, sc = scaleRef.current;
    if (gg.kind === 'pending') {
      const own = gg.id && A().data.moments[gg.id]?.owner === 'me';
      if (gg.region === 'bezel') gg.kind = 'jog';
      else if (gg.key && own && sc >= 2 && sc <= 4) { gg.kind = 'move'; }
      else if (!gg.key && sc >= 2 && sc <= 4 && po.r > INNER - 10) gg.kind = 'create';
      else gg.kind = 'jog';
      if (gg.kind === 'jog') A().setFocus(follow ? Date.now() : A().focus);
      gg.acc = da;
    }
    if (gg.kind === 'jog') { A().setFocus(A().focus + (da / 360) * L * (sc >= 5 ? 0.6 : 1)); return; }
    if (gg.kind === 'create') {
      const sn = snapFor(sc) || 60000;
      const raw = sp.start + ((gg.a0 + gg.acc) / 360) * L;
      const t2 = Math.max(sp.start, Math.min(sp.end, sp.start + Math.round((raw - sp.start) / sn) * sn));
      const t1 = timeAt(gg.a0);
      setRange({ start: Math.min(t1, t2), end: Math.max(t1, t2) });
      return;
    }
    if (gg.kind === 'move' || gg.kind === 'resizeS' || gg.kind === 'resizeE') {
      const sn = snapFor(sc) || 60000;
      const dt = Math.round(((gg.acc / 360) * L) / sn) * sn;
      let ns = gg.start!, ne = gg.end!;
      if (gg.kind === 'move') { ns += dt; ne += dt; } else if (gg.kind === 'resizeS') ns = Math.min(ne - sn, ns + dt); else ne = Math.max(ns + sn, ne + dt);
      const m = A().data.moments[gg.id!];
      setOverride({ key: gg.key!, start: ns, end: ne });
      if (m && !m.recurrence) A().setPreview({ [m.id]: { ...m, start: ns, end: ne } });
    }
  };
  const onUp = (e: React.PointerEvent) => {
    const gg = g.current;
    ptrs.current.delete(e.pointerId);
    if (gg?.kind === 'pinch') { if (ptrs.current.size < 2) { const z = Math.round(A().zoom); A().setZoomTarget(z); g.current = null; } return; }
    g.current = null;
    if (!gg) return;
    const finish = () => { setOverride(null); setRange(null); };
    if (gg.kind === 'create') {
      if (range && range.end - range.start >= 60000) A().openDraft(range.start, range.end); else tap(gg);
      finish(); return;
    }
    if (gg.kind === 'move' || gg.kind === 'resizeS' || gg.kind === 'resizeE') {
      const ov = override; finish(); A().setPreview(null);
      if (ov && gg.id && (ov.start !== gg.start || ov.end !== gg.end)) A().requestMove(gg.id, gg.occ, ov.start, ov.end);
      return;
    }
    if (gg.kind === 'jog') return;
    tap(gg);
  };
  const tap = (gg: G) => {
    const t = gg.target; const sc = scaleRef.current; const st = A();
    const zt = t?.getAttribute('data-zt');
    const rl = t?.getAttribute('data-rl');
    if (rl) { st.setSelRing(st.selRing === rl ? null : (rl as RingId)); return; }
    const syn = t?.getAttribute('data-syn');
    if (syn) {
      const [kind, rest] = syn.split('#')[0].split(':');
      if (kind === 'venue') { st.setMapSel(rest); st.setMapTab('lieux'); st.setPanel('map'); }
      else if (kind === 'equip') { st.setMapTab('materiel'); st.setPanel('map'); }
      else if (kind === 'group') { st.setPeopleGroup(rest); st.setPanel('people'); }
      else if (kind === 'ent') { if (rest.startsWith('wp_')) st.openProfile(rest); else { st.setPeopleGroup(''); st.setPanel('people'); } }
      else if (kind === 'conflict') st.setPanel('conflicts');
      return;
    }
    if (gg.key && gg.id) { if (sc >= 6) st.reveal(gg.id, gg.occ); else st.select(gg.id, gg.occ ?? 0); return; }
    if (zt) { const [ts, s] = zt.split(':').map(Number); useApp.setState({ focus: ts, follow: false }); st.setZoomTarget(s); return; }
    if (st.selected) { st.select(null); return; }
    if (st.pin) { st.setPin(null); }
    if (gg.region === 'bezel') return;
    if (sc >= 2 && sc <= 4) { st.setPin(timeAt(gg.a0)); return; }
    if (sc >= 5 && sc <= 8) {
      const sp = spanRef.current; const t0 = sp.start + (gg.a0 / 360) * (sp.end - sp.start);
      const sg = sp.segs.find((s) => t0 >= s.start && t0 < s.end);
      if (sg) { useApp.setState({ focus: sg.start + (sg.end - sg.start) / 2, follow: false }); st.setZoomTarget(sc === 8 ? 7 : sc === 7 ? 5 : sc - 1); }
    }
  };
  const onCancel = (e: React.PointerEvent) => { ptrs.current.delete(e.pointerId); g.current = null; setOverride(null); setRange(null); A().setPreview(null); };

  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    let tmr: ReturnType<typeof setTimeout> | undefined;
    let base: number | null = null;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (base == null) base = Math.round(A().zoomTarget);
      const k = e.ctrlKey ? 0.012 : 0.0035;
      A().setZoomTarget(A().zoomTarget + Math.max(-60, Math.min(60, e.deltaY)) * k * 1.4);
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        const diff = A().zoomTarget - (base as number);
        const steps = Math.abs(diff) >= 0.18 ? Math.max(1, Math.round(Math.abs(diff))) * Math.sign(diff) : 0;
        A().setZoomTarget((base as number) + steps); base = null;
      }, 180);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { el.removeEventListener('wheel', wheel); clearTimeout(tmr); };
  }, [A]);

  const onKey = (e: React.KeyboardEvent) => {
    const k = (e.target as Element).getAttribute?.('data-k');
    if (k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const id = baseId(k); A().select(id, k.includes('@') ? +k.split('@')[1] : 0); }
  };

  const toPx = (x: number, y: number) => ({ left: ((x + 500) / 1000) * size, top: ((y + 500) / 1000) * size });
  const pinA = pin && pin.t >= span.start && pin.t <= span.end ? ((pin.t - span.start) / (span.end - span.start)) * 360 : null;
  const pinP = pinA != null ? pt(300, pinA) : null;
  const ringLabels = boxes.filter((b) => b.kind === 'data');

  return (
    <div ref={wrapRef} className="relative select-none" style={{ width: size, height: size, touchAction: 'none' }}>
      <svg ref={svgRef} viewBox="-500 -500 1000 1000" width={size} height={size} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} onPointerLeave={() => setHover(null)} onKeyDown={onKey}
        role="group" aria-label="Cadran universel du temps" style={{ overflow: 'visible', display: 'block', touchAction: 'none' }}>
        <defs>
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feMerge><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="soft" filterUnits="userSpaceOnUse" x="-520" y="-520" width="1040" height="1040"><feGaussianBlur stdDeviation="0.5" /></filter>
          <filter id="organic" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="7" /></filter>
          <linearGradient id="tg" gradientUnits="userSpaceOnUse" x1="-460" y1="0" x2="460" y2="0"><stop offset="0" stopColor="#2f6bff" /><stop offset=".55" stopColor="#6fa0ff" /><stop offset="1" stopColor="#cfe0ff" /></linearGradient>
          <filter id="pill" filterUnits="userSpaceOnUse" x="-520" y="-520" width="1040" height="1040"><feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#000" floodOpacity=".55" /></filter>
          <radialGradient id="halo" r="50%"><stop offset="0" stopColor="var(--accent)" stopOpacity="0.16" /><stop offset="0.7" stopColor="var(--accent)" stopOpacity="0.03" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></radialGradient>
        </defs>
        <circle r={520} fill="url(#halo)" pointerEvents="none" />
        <circle r={462} fill="none" stroke="var(--fg)" strokeOpacity={0.1} strokeWidth={0.8} />
        <circle r={INNER - 12} fill="none" stroke="var(--fg)" strokeOpacity={0.3} strokeWidth={0.9} />
        {!th.mono && scaleR < 9 && <circle r={INNER - 12} fill="none" stroke="url(#tg)" strokeWidth={7} pointerEvents="none" />}
        <Tracks boxes={scaleR === 9 ? boxes.filter((b) => b.kind === 'time') : boxes} th={th} sel={selRing} />
        {layers.map((l) => <Layer key={l.scale} scale={l.scale} focus={fq(l.scale)} opacity={l.opacity} tf={l.tf} p={common$} />)}
        <NowLayer boxes={boxes} span={span} scale={scaleR} st={settings} />
        {scaleR === 9 && <LifeYearLabels st={settings} nowQ={nowQ} />}
        {pinA != null && <g pointerEvents="none"><line x1={pt(INNER, pinA).x} y1={pt(INNER, pinA).y} x2={pt(446, pinA).x} y2={pt(446, pinA).y} stroke="var(--glow)" strokeWidth={1} strokeDasharray="2 4" /><circle cx={pt(446, pinA).x} cy={pt(446, pinA).y} r={6} fill="var(--glow)" /></g>}
        {range && (() => { const L = span.end - span.start; const a0 = ((range.start - span.start) / L) * 360, a1 = ((range.end - span.start) / L) * 360; return <g pointerEvents="none"><path d={wedge(INNER - 4, 442, a0, Math.max(a1, a0 + 0.8))} fill="var(--accent)" opacity={0.22} /><path d={arcD(compactBand(boxes), a0, Math.max(a1, a0 + 0.8))} stroke="var(--fg)" strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.9} /></g>; })()}
        {scaleR < 9 && <g className="ring-labels">{ringLabels.map((b) => {
          const on = selRing === b.id; const full = on || b.t >= 44; const meta = ringMeta(b.id, !!WD);
          if (!full) {
            const gr = Math.max(9, Math.min(b.t / 2 + 2, compact ? 17 : 15)); const gs = (gr * 1.25) / 24;
            return <g key={b.id} data-rl={b.id} role="button" tabIndex={0} aria-label={`${meta.label} : développer l’anneau`} transform={`translate(0 ${-b.r})`} style={{ cursor: 'pointer' }}>
              <circle r={gr + 4} fill="transparent" /><circle r={gr} fill="var(--bg)" fillOpacity={0.7} stroke="var(--glass-b)" />
              <g transform={`scale(${gs}) translate(-12 -12)`} fill="none" stroke="var(--fg)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none"><path d={GLYPH[b.id] || GLYPH.moments} /></g>
            </g>;
          }
          const fs = compact ? 23 : 19; const txt = meta.label.toUpperCase(); const wd = txt.length * fs * 0.8 + 90;
          return <g key={b.id} data-rl={b.id} role="button" tabIndex={0} aria-label={`${meta.label} : ${on ? 'réduire' : 'développer'} l’anneau`} transform={`translate(0 ${-b.r + b.t / 2 - 2 + (b.t > 40 ? -8 : 0)})`} opacity={on ? 1 : 0.85} style={{ cursor: 'pointer' }}>
            <rect x={-wd / 2} y={-fs * 1.3} width={wd} height={fs * 2.6} rx={fs * 1.3} fill={on ? 'var(--accent)' : 'transparent'} fillOpacity={0.3} />
            <g transform={`translate(${-wd / 2 + fs * 1.6} 0) scale(${fs / 24 * 2}) translate(-12 -12)`} fill="none" stroke="var(--fg)" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none"><path d={GLYPH[b.id] || GLYPH.moments} /></g>
            <text x={fs * 1.6} textAnchor="middle" dominantBaseline="central" fontSize={fs} fill="var(--fg)" pointerEvents="none" style={{ fontFamily: 'var(--font-sans)', letterSpacing: '.08em', fontWeight: 500 }}>{txt}</text>
          </g>; })}</g>}
      </svg>
      {worldOn ? <WorldCenter size={size} ts={effFocus} sim={Math.abs(effFocus - Date.now()) > 6 * 36e5} /> : <CenterClock size={size} scale={scaleR} span={span} compact={compact} />}
      {range && <div className="absolute left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs tabular-nums pointer-events-none" style={{ top: '35%', background: 'var(--bg)', border: '1px solid var(--faint)' }}>{fmtTime(range.start, settings.tz)} → {fmtTime(range.end, settings.tz)} · {dur(range.end - range.start)}</div>}
      {pinP && pin && (
        <div className="absolute z-10 anim-fade" style={{ ...toPx(pinP.x, pinP.y), transform: 'translate(-50%,-50%)' }}>
          <div className="glass rounded-2xl px-3 py-2 flex flex-col items-center gap-1.5 shadow-2xl">
            <span className="text-[11px] tracking-widest uppercase" style={{ color: 'var(--dim)' }}>{fmtTime(pin.t, settings.tz, settings.hour12)}</span>
            <button className="btn-solid" onClick={() => A().openDraft(pin.t, pin.t + 3600000)}>Créer ici</button>
            <button className="text-[11px] underline-offset-4 hover:underline" style={{ color: 'var(--dim)' }} onClick={() => { A().setPin(null); A().setPanel('rings'); }}>Anneaux</button>
          </div>
        </div>
      )}
      {hover && !selected && (() => {
        const sy = SYN.get(hover.key); const m0 = sy ? sy.m : A().data.moments[baseId(hover.key)]; if (!m0) return null;
        const inst0 = sy ? sy.start : hover.key.includes('@') ? +hover.key.split('@')[1] : m0.start; const en = sy ? sy.end : inst0 + (m0.end - m0.start);
        const ppl = A().data.people; const who = (m0.participants || []).map((q) => ppl[q.personId]).filter((x): x is Person => !!x); const face = who.find((x) => x.kind === 'provider') || who.find((x) => x.photo) || who[0];
        const AV = 44;
        return <div className="absolute z-20 pointer-events-none glass-strong rounded-2xl px-3 py-2.5 max-w-[19rem] flex items-center gap-3" style={{ left: Math.min(Math.max(hover.x, 120), size - 120), top: Math.max(hover.y - 16, 0), transform: 'translate(-50%,-100%)' }}>
          {face && (face.photo ? <img src={face.photo} alt="" className="rounded-full object-cover shrink-0" style={{ width: AV, height: AV, boxShadow: '0 0 0 2px #fff' }} /> : <span className="rounded-full shrink-0 flex items-center justify-center font-semibold" style={{ width: AV, height: AV, background: face.color, color: '#111', boxShadow: '0 0 0 2px #fff', fontSize: 18 }}>{face.name[0]}</span>)}
          <div className="min-w-0">
          <div className="text-[1rem] font-semibold leading-tight">{m0.title}</div>
          <div className="text-[0.88rem] tabular-nums mt-0.5" style={{ color: 'var(--dim)' }}>{fmtTime(inst0, settings.tz, settings.hour12)} – {fmtTime(en, settings.tz, settings.hour12)} · {dur(en - inst0)}</div>
          {(sy ? sy.sub : m0.location) && <div className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>{sy ? sy.sub : m0.location}</div>}
          {m0.simulated && <div className="text-[0.78rem] mt-1 font-semibold uppercase tracking-[.06em]" style={{ color: 'var(--glow)' }}>Trajet simulé</div>}
          {face && <div className="text-[0.8rem] mt-0.5" style={{ color: 'var(--dim)' }}>{face.name}{face.role || face.trade ? ` · ${face.trade || face.role}` : ''}</div>}
          </div>
        </div>; })()}
      {scaleR < 9 && <div className="sr-only" aria-live="polite">{span.title} {span.subtitle}</div>}
    </div>
  );
}
export const GLYPH: Record<string, string> = {
  guests: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
  soundtrack: 'M9 18V5l12-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM21 16a3 3 0 11-6 0 3 3 0 016 0z',
  providers: 'M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zM16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16',
  venues: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0zM12 13a3 3 0 100-6 3 3 0 000 6z',
  travel: 'M5 17a2 2 0 104 0 2 2 0 00-4 0zM15 17a2 2 0 104 0 2 2 0 00-4 0zM3 17V8a2 2 0 012-2h9l5 5v6M3 12h16M9 17h6',
  equipment: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  conflicts: 'M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01',
  moments: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  projects: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  events: 'M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2zM3 10h18M8 3v4M16 3v4',
  people: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0112 0v1M17 4a4 4 0 010 7M22 21v-1a6 6 0 00-4-5.6',
  documents: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7',
  finance: 'M12 3v18M16.5 7.5C15.5 6.5 14 6 12 6c-2.5 0-4 1.2-4 3s1.5 2.6 4 3 4 1.2 4 3-1.5 3-4 3c-2 0-3.5-.6-4.5-1.6',
  memories: 'M12 2l2.4 7.6H22l-6.2 4.5 2.4 7.6L12 17.2 5.8 21.7l2.4-7.6L2 9.6h7.6z',
};
const compactBand = (boxes: RingBox[]) => (boxes.find((b) => b.kind === 'data' && b.id === 'moments') || boxes.find((b) => b.kind === 'data'))?.r ?? 300;
export { TIME_IDS };
