import { useMemo, useRef, useState } from 'react';
import Page from './Page';
import { GoogleG } from './TopBar';
import { layoutRings } from '../lib/geo';
import { AlertTriangle, ArrowDown, Copy, LogOut, Users, ArrowUp, Check, Download, Eye, EyeOff, Maximize2, Plus, RotateCcw, RotateCw, Trash2, Upload, Volume2, X } from 'lucide-react';
import { useApp, ringsOf, wedOn } from '../lib/store';
import { THEMES, PERSON_COLORS } from '../lib/themes';
import { ringMeta, defaultSettings } from '../lib/defaults';
import { WEDDING_PRESETS } from '../lib/wedding';
import { GLYPH } from './Dial';
import { SimBadge } from './Wedding';
import { conflictWindow, findConflicts, freeIntervals, markAssumed, resolveConflict, summarize, money } from '../lib/engine';
import { instancesIn } from '../lib/recurrence';
import { getSpan } from '../lib/scales';
import { dur, fmtDay, fmtShort, fmtTime, localTz, parts, tzList, zoned, dayStart, dayStartPlus, fmt } from '../lib/tz';
import { signInWithGoogle } from '../lib/googleAuth';
import { chime, soft, tick } from '../lib/sound';
import { uid } from '../lib/types';
import type { Person, RingId, Space } from '../lib/types';

export function Sheet({ title, kicker, children, wide }: { title: string; kicker: string; children: React.ReactNode; wide?: boolean }) {
  return <Page title={title} kicker={kicker} wide={wide} onClose={() => useApp.getState().setPanel(null)}>{children}</Page>;
}
const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (b: boolean) => void; label: string }) => (
  <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="w-12 h-7 rounded-full relative transition shrink-0" style={{ background: on ? 'var(--accent)' : 'color-mix(in srgb, var(--fg) 14%, transparent)' }}>
    <span className="absolute top-[3px] rounded-full transition-all" style={{ width: 22, height: 22, left: on ? 23 : 3, background: '#fff' }} />
  </button>
);
const Row = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 py-2.5"><div className="min-w-0"><div className="text-[1.05rem]">{label}</div>{hint && <div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{hint}</div>}</div>{children}</div>
);

/* ---------------- Anneaux ---------------- */
export function RingSheet() {
  const A = useApp.getState;
  const st = useApp((s) => s.settings), selRing = useApp((s) => s.selRing), data = useApp((s) => s.data), common = useApp((s) => s.common), focus = useApp((s) => s.focus), follow = useApp((s) => s.follow), zoom = useApp((s) => s.zoom);
  const wed = wedOn(st); const rs = ringsOf(st);
  const [nm, setNm] = useState(''); const [spName, setSpName] = useState(''); const [spKind, setSpKind] = useState('famille');
  const f = follow ? Date.now() : focus;
  const scale = Math.min(8, Math.max(2, Math.round(zoom)));
  const span = useMemo(() => getSpan(scale, f, st.tz, st.weekStart, st.hour12, st.birthYear), [scale, Math.floor(f / 60000), st.tz, st.weekStart]); // eslint-disable-line react-hooks/exhaustive-deps
  const ds = dayStart(f, st.tz), de = dayStartPlus(f, 1, st.tz);
  const people = Object.values(data.people);
  const fin = useMemo(() => summarize(instancesIn(Object.values(data.moments).filter((m) => m.owner === 'me' && m.finance), span.start, span.end, st.tz).map((i) => ({ m: i.m, start: i.start, end: i.end }))), [data.moments, span, st.tz]);
  const byProject = useMemo(() => {
    const o: Record<string, ReturnType<typeof summarize>> = {};
    const list = instancesIn(Object.values(data.moments).filter((m) => m.owner === 'me' && m.finance), span.start, span.end, st.tz);
    for (const p of new Set(list.map((i) => i.m.project || 'Sans projet'))) o[p] = summarize(list.filter((i) => (i.m.project || 'Sans projet') === p).map((i) => ({ m: i.m, start: i.start, end: i.end })));
    return o;
  }, [data.moments, span, st.tz]);
  const together = useMemo(() => (common.length ? freeIntervals(data, st, Math.max(ds, Date.now() - 36e5 * 0), de, common, 30 * 60000) : []), [data, st, ds, de, common]);
  const docs = useMemo(() => instancesIn(Object.values(data.moments).filter((m) => m.owner === 'me' && m.docs.length), span.start, span.end, st.tz), [data.moments, span, st.tz]);
  const mems = useMemo(() => instancesIn(Object.values(data.moments).filter((m) => m.owner === 'me' && (m.universe || 'life') === (st.universe || 'life') && (m.media.length || m.important)), span.start, span.end, st.tz), [data.moments, span, st.tz]);
  const addPerson = () => { if (!nm.trim()) return; const p: Person = { id: uid(), name: nm.trim(), color: PERSON_COLORS[people.length % PERSON_COLORS.length], visible: true }; A().upsertPerson(p); setNm(''); };
  const addSpace = () => { if (!spName.trim()) return; const s: Space = { id: uid(), name: spName.trim(), kind: spKind, members: [], visible: true }; A().setSpaces([...st.spaces, s]); setSpName(''); };

  return (
    <Page title="Anneaux" kicker="Dimensions du temps" wide onClose={() => A().setPanel(null)} aside={<RingDiagram />}>
      <p className="text-[1.02rem]" style={{ color: 'var(--dim)' }}>Chaque anneau est une dimension du cadran. Touchez un anneau sur le schéma ou dans la liste pour le sélectionner, masquez-le, ou réorganisez-les de l'extérieur vers le centre.</p>
      {wed && <div><div className="lbl">Vues prêtes à l’emploi</div><div className="flex flex-wrap gap-2">{WEDDING_PRESETS.map((pr) => <button key={pr.id} className="chip" onClick={() => A().setRingPreset(pr.on)}>{pr.label}</button>)}</div></div>}
      {wed && selRing && ['guests', 'providers', 'venues', 'travel', 'equipment', 'conflicts', 'finance', 'people', 'soundtrack'].includes(selRing) && (
        <div className="card flex items-center gap-4 flex-wrap"><span className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'var(--glass-2)' }}><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="var(--fg)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={GLYPH[selRing] || GLYPH.moments} /></svg></span><div className="flex-1 min-w-[10rem]"><div className="text-[1.1rem] font-semibold">{ringMeta(selRing, true).label}</div><div className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>{ringMeta(selRing, true).hint}</div></div>
          <button className="btn-solid" onClick={() => A().setPanel((({ guests: 'people', providers: 'people', people: 'people', venues: 'map', travel: 'map', equipment: 'map', conflicts: 'conflicts', finance: 'budget', soundtrack: 'soundtrack' }) as Record<string, 'people' | 'map' | 'conflicts' | 'budget' | 'soundtrack'>)[selRing])}>Ouvrir</button></div>)}
      <div className="space-y-1.5">
        {rs.map((r, i) => {
          const time = r.id === 'seconds' || r.id === 'minutes' || r.id === 'hours';
          return (
            <div key={r.id} className="flex items-center gap-2 rounded-2xl border px-4 py-3" style={{ borderColor: selRing === r.id ? 'var(--glow)' : 'transparent', opacity: r.on ? 1 : 0.55 }}>
              <button className="flex-1 text-left min-w-0" onClick={() => A().setSelRing(selRing === r.id ? null : r.id)} aria-pressed={selRing === r.id}><div className="text-[1.05rem] font-medium">{ringMeta(r.id, wed).label}</div><div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{ringMeta(r.id, wed).hint}</div></button>
              {!time && <><button className="btn-ghost !p-2.5" disabled={i === 0 || ['seconds', 'minutes', 'hours'].includes(rs[i - 1]?.id)} onClick={() => A().moveRing(r.id, -1)} aria-label="Monter"><ArrowUp size={16} /></button>
                <button className="btn-ghost !p-2.5" disabled={i === rs.length - 1} onClick={() => A().moveRing(r.id, 1)} aria-label="Descendre"><ArrowDown size={16} /></button></>}
              <button className="btn-ghost !p-2.5" onClick={() => A().setRing(r.id, { on: !r.on })} aria-label={r.on ? 'Masquer' : 'Afficher'}>{r.on ? <Eye size={18} /> : <EyeOff size={18} />}</button>
            </div>
          );
        })}
      </div>

      <div>
        <div className="lbl">Catégories · noms et couleurs</div>
        <div className="space-y-1.5">
          {(['moment', 'projet', 'evenement'] as const).map((c) => (
            <div key={c} className="flex items-center gap-2">
              <input type="color" aria-label={`Couleur ${c}`} className="w-8 h-8 rounded-full bg-transparent border-0 p-0" value={st.categories[c].color} onChange={(e) => A().setSettings({ categories: { ...st.categories, [c]: { ...st.categories[c], color: e.target.value } } })} />
              <input className="field" defaultValue={st.categories[c].label} onBlur={(e) => e.target.value.trim() && A().setSettings({ categories: { ...st.categories, [c]: { ...st.categories[c], label: e.target.value.trim() } } })} aria-label={`Nom de la catégorie ${c}`} />
            </div>
          ))}
        </div>
      </div>

      {selRing === 'people' && !wed && (
        <div className="space-y-4">
          <div className="lbl">Temps partagé · espaces communs</div>
          <div className="space-y-1.5">
            {st.spaces.filter((sp) => !sp.code).length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Aucun espace. Créez un espace pour votre couple, votre famille, votre équipe, une association…</p>}
            {st.spaces.filter((sp) => !sp.code).map((sp) => (
              <div key={sp.id} className="rounded-2xl border px-3 py-2" style={{ borderColor: 'var(--faint)', opacity: sp.visible ? 1 : 0.55 }}>
                <div className="flex items-center gap-2"><div className="flex-1"><div className="text-sm">{sp.name} {sp.isDemo && <span className="badge">démo</span>}</div><div className="text-[11px]" style={{ color: 'var(--dim)' }}>{sp.kind} · {sp.members.length} membre{sp.members.length > 1 ? 's' : ''}</div></div>
                  <button className="btn-ghost !p-2.5" onClick={() => A().setSpaces(st.spaces.map((x) => (x.id === sp.id ? { ...x, visible: !x.visible } : x)))} aria-label="Afficher ou masquer l'espace">{sp.visible ? <Eye size={18} /> : <EyeOff size={18} />}</button>
                  <button className="btn-ghost !p-2.5" onClick={() => A().setSpaces(st.spaces.filter((x) => x.id !== sp.id))} aria-label="Supprimer l'espace"><Trash2 size={13} /></button></div>
                <div className="flex flex-wrap gap-1 mt-1.5">{people.map((p) => <button key={p.id} className={`chip !py-0.5 !text-[11px] ${sp.members.includes(p.id) ? 'chip-on' : ''}`} onClick={() => A().setSpaces(st.spaces.map((x) => (x.id === sp.id ? { ...x, members: x.members.includes(p.id) ? x.members.filter((m) => m !== p.id) : [...x.members, p.id] } : x)))}>{p.name.split(' ')[0]}</button>)}</div>
              </div>
            ))}
            <div className="flex gap-1.5"><input className="field" placeholder="Nouvel espace commun" value={spName} onChange={(e) => setSpName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSpace()} />
              <select className="field !w-auto" value={spKind} onChange={(e) => setSpKind(e.target.value)} aria-label="Type d'espace">{['couple', 'famille', 'équipe', 'artistes', 'association', 'artisans', 'entreprise', 'événement'].map((k) => <option key={k}>{k}</option>)}</select>
              <button className="btn-solid !px-3" onClick={addSpace} aria-label="Créer l'espace"><Plus size={14} /></button></div>
          </div>
          <div>
            <div className="lbl">Personnes · superposées en anneau</div>
            <div className="space-y-1.5">
              {people.map((p) => (
                <div key={p.id} className="flex items-center gap-2">
                  <button onClick={() => A().setCommon(common.includes(p.id) ? common.filter((x) => x !== p.id) : [...common, p.id])} className="w-6 h-6 rounded-md border flex items-center justify-center" style={{ borderColor: 'var(--faint)', background: common.includes(p.id) ? 'var(--accent)' : 'transparent' }} aria-label={`Disponibilités communes avec ${p.name}`}>{common.includes(p.id) && <Check size={12} />}</button>
                  <span className="w-5 h-5 rounded-full" style={{ background: p.color }} /><span className="text-sm flex-1">{p.name}<span className="text-[11px] ml-2" style={{ color: 'var(--dim)' }}>{p.role}</span></span>
                  <button className="btn-ghost !p-2.5" onClick={() => A().upsertPerson({ ...p, visible: p.visible === false })} aria-label="Afficher ou masquer">{p.visible === false ? <EyeOff size={13} /> : <Eye size={13} />}</button>
                  {!p.remote && <button className="btn-ghost !p-2.5" onClick={() => A().removePerson(p.id)} aria-label={`Retirer ${p.name}`}><Trash2 size={12} /></button>}
                </div>
              ))}
              <div className="flex gap-1.5"><input className="field" placeholder="Ajouter une personne" value={nm} onChange={(e) => setNm(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addPerson()} /><button className="btn-solid !px-3" onClick={addPerson} aria-label="Ajouter"><Plus size={14} /></button></div>
            </div>
          </div>
          <div>
            <div className="lbl">Disponibilités communes · {fmtDay(ds, st.tz)}</div>
            {common.length === 0 ? <p className="text-xs" style={{ color: 'var(--dim)' }}>Cochez des personnes : les créneaux libres pour vous et elles s'illuminent sur l'anneau.</p> : together.length === 0 ? <p className="text-xs" style={{ color: 'var(--dim)' }}>Aucun créneau commun aujourd'hui dans vos disponibilités ({String(Math.floor(st.availability.start / 60)).padStart(2, '0')}h–{String(Math.floor(st.availability.end / 60)).padStart(2, '0')}h).</p> :
              <div className="space-y-1.5">{together.map((g) => <button key={g.start} className="w-full chip !rounded-xl !py-2 text-left flex justify-between" onClick={() => A().openDraft(Math.ceil(g.start / 9e5) * 9e5, Math.min(g.end, Math.ceil(g.start / 9e5) * 9e5 + 3600000), { participants: common.map((id) => ({ personId: id, perm: 'read' as const, rsvp: 'pending' as const })), status: 'tentative' })}><span>{fmtTime(g.start, st.tz)} – {fmtTime(g.end, st.tz)}</span><span style={{ color: 'var(--dim)' }}>{dur(g.end - g.start)} · créer ici</span></button>)}</div>}
          </div>
        </div>
      )}

      {selRing === 'finance' && !wed && (
        <div className="space-y-3">
          <div className="lbl">La valeur du temps · {span.title} {span.subtitle}</div>
          <div className="grid grid-cols-2 gap-2">
            <Stat l="Revenus attendus" v={money(fin.incomeEst, st.currency)} note="estimation" est />
            <Stat l="Revenus confirmés" v={money(fin.incomeConf, st.currency)} note="déclarés fermes" />
            <Stat l="Revenus encaissés" v={money(fin.incomeCash, st.currency)} note="déclarés reçus" />
            <Stat l="Dépenses" v={`${money(fin.expPaid, st.currency)} payées`} note={`+ ${money(fin.expEst, st.currency)} estimées`} />
            <Stat l="Temps travaillé" v={`${fin.workedH.toFixed(1)} h`} note={fin.effRate ? `${money(fin.effRate, st.currency)}/h réel` : 'taux réel : —'} />
            <Stat l="Bénévole · offert" v={`${fin.volH.toFixed(1)} h · ${fin.giftH.toFixed(1)} h`} note={`valeur ${money((fin.volH + fin.giftH) * st.hourlyRate, st.currency)}`} />
          </div>
          {Object.entries(byProject).length > 0 && <div><div className="lbl">Par projet</div>{Object.entries(byProject).map(([p, s]) => <div key={p} className="flex justify-between text-sm py-1 border-b" style={{ borderColor: 'var(--faint)' }}><span>{p}</span><span className="tabular-nums" style={{ color: 'var(--dim)' }}>{s.workedH.toFixed(1)} h · {money(s.incomeEst + s.incomeConf + s.incomeCash, st.currency)}</span></div>)}</div>}
          <p className="text-[11px]" style={{ color: 'var(--dim)' }}>Pointillé = estimation · trait plein = confirmé. Aucun paiement n'est effectué ni simulé.</p>
        </div>
      )}
      {selRing === 'documents' && <div className="space-y-1.5"><div className="lbl">Documents · {span.title}</div>{docs.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Aucun document sur la période.</p>}{docs.map((i) => <button key={i.key} onClick={() => A().reveal(i.id, i.recurring ? i.start : undefined)} className="w-full text-left rounded-xl border px-3 py-2" style={{ borderColor: 'var(--faint)' }}><div className="text-sm">{i.m.title}</div><div className="text-[11px]" style={{ color: 'var(--dim)' }}>{i.m.docs.map((d) => d.name).join(' · ')}</div></button>)}</div>}
      {selRing === 'memories' && <div className="space-y-1.5"><div className="lbl">Souvenirs · {span.title}</div>{mems.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Aucun souvenir sur cette période.</p>}{mems.map((i) => <button key={i.key} onClick={() => A().reveal(i.id, i.recurring ? i.start : undefined)} className="w-full text-left rounded-xl border px-3 py-2" style={{ borderColor: 'var(--faint)' }}><div className="text-sm">{i.m.title}</div><div className="text-[11px]" style={{ color: 'var(--dim)' }}>{fmtShort(i.start, st.tz)} · {i.m.media.length} élément{i.m.media.length > 1 ? 's' : ''}</div></button>)}</div>}
      {(selRing === 'seconds' || selRing === 'minutes' || selRing === 'hours') && <p className="text-xs" style={{ color: 'var(--dim)' }}>{ringMeta(selRing as RingId, wed).hint} Cet anneau suit l'heure réelle de {st.tz}, quel que soit le niveau de zoom.</p>}
      <button className="btn-ghost w-full" onClick={() => { if (wed) A().setRingPreset(WEDDING_PRESETS[0].on); else A().setSettings({ rings: defaultSettings().rings }); A().setSelRing(null); }}><RotateCcw size={12} className="inline mr-1.5 -mt-0.5" />Réinitialiser les anneaux</button>
    </Page>
  );
}
const Stat = ({ l, v, note, est }: { l: string; v: string; note: string; est?: boolean }) => (
  <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--faint)', borderStyle: est ? 'dashed' : 'solid' }}><div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--dim)' }}>{l}</div><div className="serif text-xl mt-0.5">{v}</div><div className="text-[10px]" style={{ color: 'var(--dim)' }}>{note}</div></div>
);

/* ---------------- Univers ---------------- */
/* ---------------- Journal ---------------- */
export function JournalSheet() {
  const A = useApp.getState; const history = useApp((s) => s.history), cursor = useApp((s) => s.cursor), st = useApp((s) => s.settings);
  return (
    <Sheet title="Historique" kicker="Journal des modifications">
      <div className="flex gap-2"><button className="btn-ghost flex-1" disabled={cursor === 0} onClick={() => A().undo()}><RotateCcw size={13} className="inline mr-1.5 -mt-0.5" />Annuler</button><button className="btn-ghost flex-1" disabled={cursor >= history.length} onClick={() => A().redo()}><RotateCw size={13} className="inline mr-1.5 -mt-0.5" />Rétablir</button></div>
      {history.length === 0 && <p className="text-sm text-center py-8" style={{ color: 'var(--dim)' }}>Aucune modification pour l'instant.</p>}
      <div className="space-y-1.5">
        {history.map((h, i) => ({ h, i })).reverse().map(({ h, i }) => {
          const undone = i >= cursor; const n = Object.keys(h.moments).length + Object.keys(h.links).length + Object.keys(h.people).length;
          return (
            <div key={h.id} className="rounded-2xl border px-3 py-2 flex items-center gap-3" style={{ borderColor: 'var(--faint)', opacity: undone ? 0.5 : 1 }}>
              <div className="min-w-0 flex-1"><div className="text-sm truncate" style={{ textDecoration: undone ? 'line-through' : undefined }}>{h.label}</div><div className="text-[11px] tabular-nums" style={{ color: 'var(--dim)' }}>{fmtShort(h.ts, st.tz)} · {fmtTime(h.ts, st.tz)} · {n} élément{n > 1 ? 's' : ''}{undone ? ' · annulé' : ''}</div></div>
              <button className="btn-ghost" onClick={() => A().revertEntry(h.id)}>Restaurer</button>
            </div>
          );
        })}
      </div>
      <p className="text-[11px]" style={{ color: 'var(--dim)' }}>« Restaurer » rétablit l'état d'avant cette modification, sans toucher au reste. Les 150 dernières modifications sont conservées.</p>
    </Sheet>
  );
}

/* ---------------- Conflits ---------------- */
export function ConflictsSheet() {
  const A = useApp.getState; const data = useApp((s) => s.data), st = useApp((s) => s.settings);
  const risk0 = useApp((s) => s.panelRisk);
  const [only, setOnly] = useState<'all' | 'risk'>(risk0 ? 'risk' : 'all');
  /* Un risque assumé reste TOUJOURS visible : on ne masque jamais le réel.
     Il ne compte simplement plus parmi ce qui est à résoudre. */
  const raw = useMemo(() => { const w = conflictWindow(st); return markAssumed(findConflicts(data, st, w[0], w[1]), data); }, [data, st]);
  const all = raw;
  /* Les conditions non remplies ne sont pas des conflits : ce sont des états du futur.
     On peut les regarder seules — c'est la lecture « à risque » de la grammaire. */
  const list = useMemo(() => {
    const l = only === 'risk' ? all.filter((c) => c.type === 'condition') : all;
    /* Les risques assumés se lisent en dernier : ils ne réclament rien. */
    return [...l].sort((a, b) => Number(!!a.assumed) - Number(!!b.assumed));
  }, [all, only]);
  const resolve = (c: (typeof list)[number]) => { const p = resolveConflict(data, st, c); if (!p) { A().toast('Aucune solution automatique : modifiez l’un des moments.', { essential: true }); return; } A().setPanel(null); A().setProposal(p, p.title); };
  const nHard = list.filter((c) => c.hard && !c.assumed).length;
  const nUnresolved = raw.filter((c) => !c.assumed && (c.hard || c.type === 'condition')).length;
  const nRisk = raw.filter((c) => c.type === 'condition').length;
  const nAssumed = raw.filter((c) => c.assumed).length;
  return (
    <Sheet title={only === 'risk' ? 'À risque' : 'Conflits & risques'} kicker={st.universe === 'wedding' ? 'Moteur de causalité · jusqu’au jour J' : 'Moteur de causalité · 14 prochains jours'}>
      {<div className="flex gap-1.5 flex-wrap" role="group" aria-label="Filtrer les conflits et risques">
        <button className={`chip ${only === 'all' ? 'chip-on' : ''}`} aria-pressed={only === 'all'} onClick={() => setOnly('all')}>À résoudre · {nUnresolved}</button>
        <button className={`chip ${only === 'risk' ? 'chip-on' : ''}`} aria-pressed={only === 'risk'} onClick={() => setOnly('risk')} style={{ color: only === 'risk' ? undefined : '#ff6b57' }}>À risque · {nRisk}</button>
      </div>}
      {nAssumed > 0 && <span className="chip" style={{ cursor: 'default' }} title="Visibles ci-dessous, comptés à part : ils ne demandent plus rien.">Assumés · {nAssumed}</span>}
      {list.length === 0 ? <div className="card text-center py-14"><div className="serif text-3xl mb-2">{only === 'risk' ? 'Aucune condition en attente.' : 'Tout est en harmonie.'}</div><p style={{ color: 'var(--dim)' }}>{only === 'risk' ? 'Chaque condition déclarée sur vos moments est remplie.' : 'Aucun chevauchement, délai insuffisant ni indisponibilité détecté.'}</p></div> : <>
        <div className="flex gap-3 flex-wrap"><span className="chip">{nHard} à résoudre</span><span className="chip">{list.length - nHard} à surveiller</span></div>
        <div className="grid gap-3">
          {list.map((c, i) => (
            <div key={c.id} className="card flex flex-col sm:flex-row sm:items-center gap-4">
              <span className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: c.hard ? 'color-mix(in srgb, #f472b6 22%, transparent)' : 'color-mix(in srgb, #fbbf24 18%, transparent)' }}><AlertTriangle size={22} style={{ color: c.hard ? '#f9a8d4' : '#fcd34d' }} /></span>
              <div className="min-w-0 flex-1">
                <div className="text-[0.82rem] font-semibold uppercase tracking-[.1em]" style={{ color: 'var(--dim)' }}>{{ overlap: 'Chevauchement', dependency: 'Dépendance', delay: 'Délai insuffisant', unavailable: 'Hors disponibilités', participant: 'Participant indisponible', condition: 'Condition non remplie' }[c.type]} · {fmtShort(c.at, st.tz)} · {fmtTime(c.at, st.tz)}</div>
                <div className="text-[1.1rem] mt-1 leading-snug">{c.message}</div>
                {c.assumed && <p className="text-[0.9rem] mt-1" style={{ color: 'var(--dim)' }}>Assumé le {fmtShort(c.assumed.at, st.tz)}{c.assumed.reason ? ` — « ${c.assumed.reason} »` : ''}. Le moteur continue de le voir ; il ne le propose plus à la résolution.</p>}
              </div>
              <div className="flex gap-2 shrink-0">
                <button className="btn-ghost" onClick={() => { A().setPanel(null); A().reveal(c.a.split('@')[0], c.a.includes('@') ? +c.a.split('@')[1] : undefined); }}>Voir</button>
                {c.assumed
                  ? <button className="btn-ghost" onClick={() => { A().assumeRisk([c.a.split('@')[0], c.b?.split('@')[0] || ''].filter(Boolean), null); A().toast('Risque réexaminé : il réapparaît à résoudre.'); }}>Réexaminer</button>
                  : c.type === 'condition'
                  ? <button className="btn-solid" onClick={() => { A().setPanel(null); A().reveal(c.a.split('@')[0], c.a.includes('@') ? +c.a.split('@')[1] : undefined); }}>Lever la condition</button>
                  : <>
                      {c.type !== 'unavailable' && <button className="btn-solid" onClick={() => resolve(c)}>Proposer une solution</button>}
                      <button className="btn-ghost" title="Ce risque est connu et accepté : il reste visible mais ne sera plus proposé." onClick={() => { A().assumeRisk([c.a.split('@')[0], c.b?.split('@')[0] || ''].filter(Boolean), { id: c.id, text: c.message }); A().toast('Risque assumé : il reste visible, sans être proposé à la résolution.'); }}>Assumer</button>
                    </>}
              </div>
            </div>
          ))}
        </div>
      </>}
    </Sheet>
  );
}

/* ---------------- Mémoire ---------------- */
export function MemorySheet() {
  const A = useApp.getState; const data = useApp((s) => s.data), st = useApp((s) => s.settings), focus = useApp((s) => s.focus), follow = useApp((s) => s.follow);
  const [mode, setMode] = useState<'day' | 'month' | 'year' | 'life'>('year');
  const f = follow ? Date.now() : focus;
  const p = parts(f, st.tz);
  const range = mode === 'day' ? [dayStart(f, st.tz), dayStartPlus(f, 1, st.tz)] : mode === 'month' ? [zoned(p.y, p.m, 1, 0, 0, 0, st.tz), zoned(p.y, p.m + 1, 1, 0, 0, 0, st.tz)] : mode === 'year' ? [zoned(p.y, 1, 1, 0, 0, 0, st.tz), zoned(p.y + 1, 1, 1, 0, 0, 0, st.tz)] : [zoned(st.birthYear, 1, 1, 0, 0, 0, st.tz), Date.now() + 1];
  const mem = useMemo(() => instancesIn(Object.values(data.moments).filter((m) => m.owner === 'me' && (m.universe || 'life') === (st.universe || 'life') && (m.media.length || m.important)), range[0], range[1], st.tz).filter((i) => i.start < Date.now()).sort((a, b) => b.start - a.start), [data.moments, range[0], range[1], st.tz]); // eslint-disable-line react-hooks/exhaustive-deps
  const thatDay = useMemo(() => Object.values(data.moments).filter((m) => m.owner === 'me' && (m.universe || 'life') === (st.universe || 'life') && (m.media.length || m.important) && !m.recurrence).filter((m) => { const q = parts(m.start, st.tz); return q.d === p.d && q.m === p.m && q.y !== p.y; }), [data.moments, p.d, p.m, p.y, st.tz]);
  const anniv = Object.values(data.moments).filter((m) => m.owner === 'me' && (m.universe || 'life') === (st.universe || 'life') && m.recurrence?.freq === 'yearly');
  const label = mode === 'day' ? fmtDay(f, st.tz) : mode === 'month' ? fmt(f, st.tz, { month: 'long', year: 'numeric' }) : mode === 'year' ? String(p.y) : `${st.birthYear} → aujourd'hui`;
  return (
    <Sheet title="Mémoire vivante" kicker={label} wide>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Les espaces de mémoire">
        <button className="btn-ghost" onClick={() => A().openForever()}>Livre de vie & capsules</button>
        {!!st.wedding && <button className="btn-ghost" onClick={() => A().setReplay(true)}>Revoir la journée</button>}
      </div>
      <div className="flex gap-1.5">{([['day', 'Jour'], ['month', 'Mois'], ['year', 'Année'], ['life', 'Vie entière']] as const).map(([k, l]) => <button key={k} className={`chip ${mode === k ? 'chip-on' : ''}`} onClick={() => setMode(k)}>{l}</button>)}</div>
      {anniv.length > 0 && <div><div className="lbl">Anniversaires & moments qui reviennent</div><div className="flex flex-wrap gap-1.5">{anniv.map((m) => <button key={m.id} className="chip" onClick={() => A().reveal(m.id, m.start)}>{m.title} · {fmt(m.start, st.tz, { day: 'numeric', month: 'long' })}</button>)}</div></div>}
      {thatDay.length > 0 && <div><div className="lbl">Ce jour-là, les autres années</div>{thatDay.map((m) => <button key={m.id} onClick={() => A().reveal(m.id)} className="w-full text-left rounded-xl border px-3 py-2 mb-1.5" style={{ borderColor: 'var(--faint)' }}><div className="text-sm">{m.title}</div><div className="text-[11px]" style={{ color: 'var(--dim)' }}>{parts(m.start, st.tz).y}</div></button>)}</div>}
      <div className="lbl">Souvenirs · {mem.length}</div>
      {mem.length === 0 && <div className="text-center py-10 space-y-2"><p className="serif italic text-lg" style={{ color: 'var(--dim)' }}>Le temps se souvient quand on lui laisse une trace.</p><p className="text-sm" style={{ color: 'var(--dim)' }}>Ouvrez un moment passé et déposez une photo, un son ou une phrase.</p></div>}
      <div className="grid grid-cols-2 gap-2">
        {mem.map((i) => { const ph = i.m.media.find((x) => x.kind === 'photo' && x.url); const tx = i.m.media.find((x) => x.kind === 'text');
          return <button key={i.key} onClick={() => A().reveal(i.id, i.recurring ? i.start : undefined)} className="relative text-left rounded-2xl overflow-hidden border aspect-[4/3] group" style={{ borderColor: 'var(--faint)' }}>
            {ph && <img src={ph.url} alt={ph.text || i.m.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700" loading="lazy" />}
            <div className="absolute inset-0 p-3 flex flex-col justify-end" style={{ background: ph ? 'linear-gradient(transparent 30%, rgba(0,0,0,.85))' : 'transparent', color: ph ? '#fff' : 'var(--fg)' }}>
              {!ph && tx && <p className="serif italic text-sm leading-snug mb-1 line-clamp-3">« {tx.text} »</p>}
              <div className="text-sm leading-tight">{i.m.title}</div><div className="text-[10px] opacity-70">{fmtShort(i.start, st.tz)} {parts(i.start, st.tz).y}</div></div>
          </button>; })}
      </div>
      <button className="btn-ghost w-full" onClick={() => A().setConstellation(true)}>Explorer la constellation de ma vie</button>
    </Sheet>
  );
}


/* ---------------- Compte ---------------- */
export function AccountSheet() {
  const A = useApp.getState; const user = useApp((s) => s.user), ws = useApp((s) => s.workspace), sync = useApp((s) => s.sync);
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const auth = async (up: boolean) => { setBusy(true); setMsg(''); const e = await A().signIn(email.trim(), pw, up); setBusy(false); setMsg(e || ''); };
  return (
    <Sheet title={user ? 'Mon compte' : 'Connexion'} kicker="Compte & synchronisation">
      {user ? (
        <div className="card space-y-4">
          <div className="flex items-center gap-4"><span className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>{user.email[0].toUpperCase()}</span><div><div className="text-[1.15rem]">{user.email}</div><div className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Synchronisation : {sync === 'synced' ? 'à jour' : sync === 'saving' ? 'en cours' : sync === 'offline' ? 'hors connexion' : 'à relancer'}</div></div></div>
          <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Vos données sont rattachées à ce compte et protégées par authentification côté serveur. Vous les retrouvez sur tous vos appareils.</p>
          <button className="btn-ghost w-full" onClick={() => void A().signOut()}><LogOut size={16} className="inline mr-2 -mt-0.5" />Se déconnecter</button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5 items-stretch">
          <div className="card space-y-4 flex flex-col justify-center">
            <h2 className="serif text-2xl">Retrouvez votre temps partout</h2>
            <p className="text-[1rem]" style={{ color: 'var(--dim)' }}>Connectez-vous pour synchroniser vos moments entre vos appareils. Sans compte, votre univers reste lié à ce navigateur.</p>
            <button className="btn-google !h-14 !text-[1.05rem] !justify-center w-full" onClick={() => { if (!signInWithGoogle('HORS LOGE')) setMsg('Connexion Google indisponible dans cet environnement.'); }}><GoogleG size={22} />Continuer avec Google</button>
            {msg && <p className="text-[0.95rem]" style={{ color: '#fbbf24' }}>{msg}</p>}
          </div>
          <div className="card space-y-3">
            <div className="lbl">Ou avec une adresse e-mail</div>
            <input className="field" type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <input className="field" type="password" placeholder="Mot de passe (6 caractères min.)" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" onKeyDown={(e) => e.key === 'Enter' && email && pw.length >= 6 && void auth(false)} />
            <div className="flex gap-2"><button className="btn-solid flex-1" disabled={busy || !email || pw.length < 6} onClick={() => void auth(false)}>Se connecter</button><button className="btn-ghost flex-1" disabled={busy || !email || pw.length < 6} onClick={() => void auth(true)}>Créer un compte</button></div>
            <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Clé anonyme actuelle : {ws.slice(0, 6)}… · aucune donnée envoyée à un tiers.</p>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function RingDiagram() {
  const A = useApp.getState; const st = useApp((s) => s.settings), sel = useApp((s) => s.selRing); const rings = ringsOf(st);
  const boxes = layoutRings(rings, sel);
  const col: Record<string, string> = { moments: st.categories.moment.color, projects: st.categories.projet.color, events: st.categories.evenement.color };
  return (
    <div className="lg:sticky lg:top-28 mx-auto w-full max-w-[340px]">
      <svg viewBox="-450 -450 900 900" className="w-full h-auto" role="group" aria-label="Schéma radial des anneaux">
        <circle r={440} fill="none" stroke="var(--fg)" strokeOpacity={0.12} />
        {boxes.map((b) => { const on = sel === b.id; const time = b.kind === 'time'; return (
          <g key={b.id} onClick={() => A().setSelRing(on ? null : b.id)} style={{ cursor: 'pointer' }} role="button" tabIndex={0} aria-label={ringMeta(b.id, st.universe === 'wedding').label} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && A().setSelRing(on ? null : b.id)}>
            <circle r={b.r} fill="none" stroke="transparent" strokeWidth={Math.max(b.t, 22)} />
            <circle r={b.r} fill="none" stroke={time ? 'url(#rg)' : col[b.id] || 'var(--accent)'} strokeOpacity={on ? 1 : time ? 0.8 : 0.5} strokeWidth={time ? b.t + 3 : b.t - 6} strokeLinecap="round" strokeDasharray={time ? undefined : on ? undefined : '1 0'} />
            {on && <circle r={b.r} fill="none" stroke="var(--fg)" strokeWidth={2} strokeOpacity={0.9} />}
          </g>); })}
        <defs><linearGradient id="rg" x1="-440" y1="0" x2="440" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3b82f6" /><stop offset=".5" stopColor="#7c5cff" /><stop offset="1" stopColor="#f472b6" /></linearGradient></defs>
        <text textAnchor="middle" dominantBaseline="central" fontSize={70} fontWeight={500} fill="var(--fg)" style={{ fontFamily: 'var(--font-serif)' }}>{sel ? ringMeta(sel, st.universe === 'wedding').label : 'Cadran'}</text>
      </svg>
    </div>
  );
}



/* ---------------- Espaces partagés ---------------- */
export function SpacesSheet() {
  const A = useApp.getState;
  const st = useApp((s) => s.settings), info = useApp((s) => s.spaceInfo), pre = useApp((s) => s.spaceCode), sync = useApp((s) => s.sync);
  const [name, setName] = useState(''); const [kind, setKind] = useState('équipe'); const [code, setCode] = useState(pre);
  const [nick, setNick] = useState(st.profileName === 'Moi' ? '' : st.profileName);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [leaving, setLeaving] = useState('');
  const spaces = st.spaces.filter((x) => x.code);
  const saveNick = () => { const v = nick.trim(); if (v && v !== st.profileName) { A().setSettings({ profileName: v }); void A().syncSpaces(); } };
  const create = async () => { if (!name.trim()) { setErr('Donnez un nom à l’espace.'); return; } setBusy(true); setErr(''); saveNick(); const e = await A().createSpace(name.trim(), kind); setBusy(false); if (e) setErr(e); else setName(''); };
  const join = async () => { if (!code.trim()) { setErr('Saisissez le code reçu.'); return; } setBusy(true); setErr(''); saveNick(); const e = await A().joinSpace(code.trim().toLowerCase()); setBusy(false); if (e) setErr(e); else { setCode(''); A().setSpaceCode(''); } };
  const link = (c: string) => `${location.origin}/?s=${c}`;
  const others = (c: string) => (info[c]?.members || []).filter((m) => !m.self && m.personId).map((m) => m.personId as string);
  const together = (c: string) => {
    const ids = others(c);
    if (!ids.length) { A().toast('Personne d’autre dans cet espace pour l’instant.'); return; }
    const g = freeIntervals(A().data, st, Date.now(), Date.now() + 7 * 864e5, ids, 36e5)[0];
    if (!g) { A().toast('Aucun créneau d’une heure en commun dans les 7 prochains jours.', { essential: true }); return; }
    const s0 = Math.ceil(Math.max(g.start, Date.now()) / 9e5) * 9e5;
    A().openDraft(s0, s0 + 36e5, { participants: ids.map((id) => ({ personId: id, perm: 'read' as const, rsvp: 'pending' as const })), status: 'tentative' });
  };
  return (
    <Page title="Espaces partagés" kicker="Se connecter à plusieurs" wide onClose={() => A().setPanel(null)}>
      <div className="card space-y-4">
        <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
          <label className="block"><span className="lbl">Votre nom affiché</span><input className="field" value={nick} onChange={(e) => setNick(e.target.value)} onBlur={saveNick} placeholder="Ex. : Camille" maxLength={40} /></label>
          <div className="flex items-center gap-2 text-[0.95rem] pb-3" style={{ color: 'var(--dim)' }}><span className="w-2.5 h-2.5 rounded-full" style={{ background: sync === 'synced' ? '#86efac' : sync === 'saving' ? 'var(--glow)' : '#fbbf24' }} />{sync === 'synced' ? 'En ligne' : sync === 'offline' ? 'Hors connexion' : 'Synchronisation…'}</div>
        </div>
        <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Chaque membre garde son propre univers. Dans un espace, les autres voient seulement vos <b style={{ color: 'var(--fg)' }}>plages occupées</b> (début et fin) sous forme d’anneau : jamais les titres, lieux, documents ni montants. Les données de démonstration ne sont jamais partagées.</p>
      </div>

      {spaces.length === 0 && <div className="card text-center py-10"><Users size={34} className="mx-auto mb-3" style={{ color: 'var(--glow)' }} /><div className="serif text-[1.5rem] mb-1">Aucun espace pour l’instant</div><p style={{ color: 'var(--dim)' }}>Créez un espace pour votre couple, votre équipe ou votre famille, ou rejoignez-en un avec un code.</p></div>}

      <div className="grid gap-4">
        {spaces.map((sp) => { const inf = info[sp.code as string]; const mem = inf?.members || []; const on = mem.filter((m) => m.online).length; return (
          <div key={sp.id} className="card space-y-4" style={{ opacity: sp.visible ? 1 : 0.7 }}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1"><div className="flex items-center gap-2 flex-wrap"><h3 className="serif text-[1.45rem] leading-tight">{sp.name}</h3><span className="badge">{sp.kind}</span>{sp.owner && <span className="badge">créateur</span>}</div>
                <div className="text-[0.95rem] mt-0.5" style={{ color: 'var(--dim)' }}>{mem.length} membre{mem.length > 1 ? 's' : ''} · {on} en ligne</div></div>
              <button className="btn-ghost !p-2.5" onClick={() => A().setSpaces(st.spaces.map((x) => (x.id === sp.id ? { ...x, visible: !x.visible } : x)))} aria-label={sp.visible ? 'Masquer sur le cadran' : 'Afficher sur le cadran'}>{sp.visible ? <Eye size={18} /> : <EyeOff size={18} />}</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {mem.map((m) => (
                <span key={m.id} className="inline-flex items-center gap-2 rounded-full pl-1.5 pr-3.5 py-1.5" style={{ background: 'var(--glass-2)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
                  <span className="relative w-8 h-8 rounded-full flex items-center justify-center text-[0.9rem] font-semibold" style={{ background: m.color, color: '#111' }}>{m.name[0]?.toUpperCase()}<span className="absolute -right-0.5 -bottom-0.5 w-3 h-3 rounded-full border-2" style={{ borderColor: 'var(--bg)', background: m.online ? '#4ade80' : 'var(--dim)' }} /></span>
                  <span className="text-[1rem]">{m.self ? `${m.name} (vous)` : m.name}</span>
                </span>
              ))}
            </div>
            <div className="rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3" style={{ background: 'var(--glass-2)' }}>
              <div className="min-w-0 flex-1"><div className="lbl !mb-0.5">Code d’invitation</div><div className="text-[1.35rem] tracking-[.18em] font-semibold select-all" style={{ fontFamily: 'var(--font-serif)' }}>{sp.code}</div></div>
              <button className="btn-solid" onClick={() => { navigator.clipboard?.writeText(link(sp.code as string)).then(() => A().toast('Lien d’invitation copié.'), () => A().toast('Copie impossible : sélectionnez le code.')); }}><Copy size={16} className="inline mr-2 -mt-0.5" />Copier le lien</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost" onClick={() => { A().setCommon(others(sp.code as string)); A().setSelRing('people'); A().setPanel('rings'); }}>Disponibilités communes</button>
              <button className="btn-ghost" onClick={() => together(sp.code as string)}>Planifier ensemble</button>
              {leaving === sp.id ? <><button className="btn-ghost" onClick={() => setLeaving('')}>Annuler</button><button className="btn-solid !bg-[#be3b4a]" onClick={() => { setLeaving(''); void A().leaveSpace(sp.code as string); }}>Quitter définitivement</button></> : <button className="btn-ghost ml-auto" onClick={() => setLeaving(sp.id)}>Quitter</button>}
            </div>
          </div>
        ); })}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card space-y-3">
          <div className="lbl">Rejoindre un espace</div>
          <input className="field tracking-[.12em]" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void join()} placeholder="Code reçu" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          <button className="btn-solid w-full" disabled={busy} onClick={() => void join()}>Rejoindre</button>
        </div>
        <div className="card space-y-3">
          <div className="lbl">Créer un espace</div>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void create()} placeholder="Nom (ex. : Atelier Aurore)" maxLength={60} />
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type d'espace">{['couple', 'famille', 'équipe', 'artistes', 'association', 'artisans', 'entreprise', 'événement'].map((k) => <option key={k}>{k}</option>)}</select>
          <button className="btn-solid w-full" disabled={busy} onClick={() => void create()}>Créer l’espace</button>
        </div>
      </div>
      {err && <p className="text-[1rem]" style={{ color: '#fcd34d' }}>{err}</p>}
      <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Mise à jour automatique toutes les 15 secondes. Les modifications d’un moment partagé restent gérées par son lien de partage, depuis la fiche du moment.</p>
    </Page>
  );
}
