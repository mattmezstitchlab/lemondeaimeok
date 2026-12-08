import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, Coins, Copy, FileText, Image as ImageIcon, Link2, ListChecks, Lock, MessageCircle, Plus, Share2, Star, Trash2, Upload, Users, X } from 'lucide-react';
import { intlLocale } from '../lib/i18n';
import { CueDetails } from './SoundCore';
import { useApp, wedOn } from '../lib/store';
import Page from './Page';
import { dur, fmtDay, fmtTime, fromInput, parts, toInput, zoned } from '../lib/tz';
import { financeOf, findFreeSlot, freeIntervals, isLocked, money, own } from '../lib/engine';
import { describeRecurrence } from '../lib/recurrence';
import { uploadFile } from '../lib/upload';
import { PERSON_COLORS } from '../lib/themes';
import type { Doc, Finance, Moment, Perm, Person } from '../lib/types';
import { uid } from '../lib/types';

const TABS = [
  { id: 'details', label: 'Moment', icon: Clock }, { id: 'people', label: 'Personnes', icon: Users }, { id: 'tasks', label: 'Tâches', icon: ListChecks },
  { id: 'docs', label: 'Documents', icon: FileText }, { id: 'memories', label: 'Souvenirs', icon: ImageIcon }, { id: 'chat', label: 'Discussion', icon: MessageCircle },
  { id: 'value', label: 'Valeur', icon: Coins }, { id: 'links', label: 'Causalité', icon: Link2 },
];
const PERMS: { id: Perm; label: string }[] = [{ id: 'private', label: 'Privé' }, { id: 'read', label: 'Lecture' }, { id: 'collab', label: 'Collaboration' }, { id: 'admin', label: 'Administration' }];

function Txt({ value, onCommit, multiline, placeholder, className, error, type = 'text', inputMode }: { value: string; onCommit: (v: string) => void; multiline?: boolean; placeholder?: string; className?: string; error?: boolean; type?: string; inputMode?: 'numeric' | 'decimal' }) {
  const [v, setV] = useState(value); const [last, setLast] = useState(value);
  if (value !== last) { setLast(value); setV(value); }
  const props = { value: v, placeholder, onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => setV(e.target.value), onBlur: () => v !== value && onCommit(v), className: `field ${error ? 'field-err' : ''} ${className || ''}` };
  return multiline ? <textarea rows={3} {...props} /> : <input type={type} inputMode={inputMode} {...props} onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()} />;
}

export default function MomentSheet() {
  const sel = useApp((s) => s.selected), draft = useApp((s) => s.draft), tab = useApp((s) => s.tab), setTab = useApp((s) => s.setTab);
  const stored = useApp((s) => (s.selected ? s.data.moments[s.selected.id] : null));
  const prev = useApp((s) => (s.selected ? s.preview?.[s.selected.id] : null));
  const st = useApp((s) => s.settings), people = useApp((s) => s.data.people);
  const A = useApp.getState;
  const m = draft ?? prev ?? stored;
  const isDraft = !!draft;
  const [titleErr, setTitleErr] = useState(false);
  const occ = sel?.occ || 0;
  const readOnly = !!m && !!m.shareCode && !m.shareOwner && m.sharePerm === 'read';
  const lock = useMemo(() => (m && !isDraft ? isLocked(m, people) : { locked: false, who: [] as string[] }), [m, people, isDraft]);
  if (!m) return null;
  const patch = (p: Partial<Moment>, label?: string) => { if (readOnly) { A().toast('Ce moment est en lecture seule pour vous.'); return; } if (isDraft) A().setDraft({ ...m, ...p }); else A().updateMoment(m.id, p, label); };
  const close = () => { if (isDraft) A().setDraft(null); else A().select(null); };
  const start = occ || m.start, end = start + (m.end - m.start);
  const tabs = isDraft ? TABS.filter((t) => ['details', 'people', 'tasks', 'value'].includes(t.id)) : TABS;
  const create = () => {
    if (!m.title.trim()) { setTitleErr(true); A().toast('Donnez un titre à ce moment.', { essential: true }); return; }
    if (m.end <= m.start) { A().toast('La fin doit suivre le début.', { essential: true }); return; }
    const id = A().createMoment({ ...m, title: m.title.trim() });
    A().setDraft(null); A().select(id, 0);
    const c = A().data.moments[id];
    if (c) useApp.setState({ focus: c.start, follow: false });
  };

  const counts: Record<string, number> = { people: m.participants.length, tasks: m.tasks.length, docs: m.docs.length, memories: m.media.length, chat: m.messages.length, links: Object.values(useApp.getState().data.links).filter((l) => l.from === m.id || l.to === m.id).length };
  const kicker = isDraft ? 'Nouveau moment' : `${st.categories[m.category].label.replace(/s$/, '')}${m.recurrence ? ' · ' + describeRecurrence(m.recurrence) : ''}`;

  return (
    <Page kicker={kicker} title={m.title || 'Nouveau moment'} wide onClose={close} closeLabel={isDraft ? 'Annuler' : 'Retour au cadran'}
      aside={<Hub tabs={tabs} tab={tab} setTab={setTab} counts={counts} start={start} end={end} tz={st.tz} h12={st.hour12} />}
      footer={isDraft ? <div className="flex gap-3"><button className="btn-ghost flex-1" onClick={close}>Annuler</button><button className="btn-solid flex-[2]" onClick={create}>Créer le moment</button></div> : undefined}>
      {isDraft && wedOn(st) && (
        <div className="card space-y-3">
          <div className="lbl">Structure du jour J</div>
          <p className="text-sm" style={{ color: 'var(--dim)' }}>Un clic pour poser le premier moment. Vous pourrez tout ajuster ensuite.</p>
          <div className="flex flex-wrap gap-2">
            {[
              ['Cérémonie', 16, 17],
              ['Cocktail', 17, 19],
              ['Dîner', 19, 21],
              ['Soirée / Bal', 21, 1],
              ['Préparatifs', 10, 14],
            ].map(([title, h1, h2]) => (
              <button key={title} className="chip" onClick={() => {
                const d = new Date(start); d.setHours(h1 as number, 0, 0, 0);
                const s = d.getTime();
                const e = h2 === 1 ? s + 4 * 3600000 : s + ((h2 as number) - (h1 as number)) * 3600000;
                patch({ title: title as string, start: s, end: e });
              }}>{title}</button>
            ))}
          </div>
        </div>
      )}
      <div className="card space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[1.15rem] tabular-nums">{fmtDay(start, st.tz)} · {fmtTime(start, st.tz, st.hour12)} – {fmtTime(end, st.tz, st.hour12)}</span>
          <span style={{ color: 'var(--dim)' }}>· {dur(end - start)}</span>
          {m.isDemo && <span className="badge">démo</span>}
          {m.status === 'tentative' && <span className="badge">provisoire</span>}
          {m.shareCode && <span className="badge"><Share2 size={11} className="inline -mt-0.5" /> {m.shareOwner ? 'partagé' : m.sharePerm === 'read' ? 'lecture' : 'collab'}</span>}
        </div>
        {!isDraft && <LivedRow m={m} patch={patch} tz={st.tz} hour12={st.hour12} />}
        {lock.locked && <p className="text-[0.98rem] flex items-start gap-2" style={{ color: 'var(--glow)' }}><Lock size={16} className="mt-1 shrink-0" />Engagement confirmé avec {lock.who.join(', ')} : tout déplacement leur sera proposé, jamais imposé.</p>}
        {readOnly && <p className="text-[0.98rem] flex items-center gap-2" style={{ color: 'var(--glow)' }}><Lock size={16} />Vous consultez ce moment en lecture seule.</p>}
      </div>
      <div className="flex items-center gap-3"><h2 className="serif text-[1.6rem]">{tabs.find((x) => x.id === tab)?.label}</h2></div>
      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        {tab === 'details' && <Details m={m} patch={patch} isDraft={isDraft} occ={occ} readOnly={readOnly} titleErr={titleErr} setTitleErr={setTitleErr} />}
        {tab === 'people' && <PeopleTab m={m} patch={patch} isDraft={isDraft} readOnly={readOnly} />}
        {tab === 'tasks' && <TasksTab m={m} patch={patch} />}
        {tab === 'docs' && <DocsTab m={m} patch={patch} />}
        {tab === 'memories' && <MemoriesTab m={m} patch={patch} />}
        {tab === 'chat' && <ChatTab m={m} patch={patch} />}
        {tab === 'value' && <ValueTab m={m} patch={patch} />}
        {tab === 'links' && <LinksTab m={m} occ={occ} />}
      </motion.div>
    </Page>
  );
}

function Hub({ tabs, tab, setTab, counts, start, end, tz, h12 }: { tabs: { id: string; label: string; icon: React.ComponentType<{ size?: number }> }[]; tab: string; setTab: (t: string) => void; counts: Record<string, number>; start: number; end: number; tz: string; h12: boolean }) {
  const n = tabs.length; const R = 128; const act = Math.max(0, tabs.findIndex((t) => t.id === tab));
  const pos = (i: number) => { const a = (i / n) * Math.PI * 2; return { x: Math.sin(a) * R, y: -Math.cos(a) * R }; };
  const ap = pos(act);
  return (
    <div className="lg:sticky lg:top-28 mx-auto w-full max-w-[340px]">
      <div className="relative mx-auto" style={{ width: 320, height: 320, maxWidth: '100%' }} role="tablist" aria-label="Dimensions du moment">
        <svg viewBox="-160 -160 320 320" className="absolute inset-0 w-full h-full pointer-events-none">
          <circle r={R} fill="none" stroke="var(--fg)" strokeOpacity={0.12} />
          <circle r={R - 34} fill="none" stroke="var(--fg)" strokeOpacity={0.07} strokeDasharray="2 6" />
          <line x1={0} y1={0} x2={ap.x} y2={ap.y} stroke="var(--glow)" strokeWidth={1.4} strokeOpacity={0.7} />
          <circle r={58} fill="color-mix(in srgb, var(--accent) 14%, transparent)" stroke="var(--glow)" strokeOpacity={0.5} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="serif text-[1.25rem] leading-tight tabular-nums">{fmtTime(start, tz, h12)}</span>
          <span className="text-[0.8rem] tabular-nums" style={{ color: 'var(--dim)' }}>{fmtTime(end, tz, h12)}</span>
          <span className="text-[0.78rem] mt-1 font-semibold uppercase tracking-[.08em]" style={{ color: 'var(--glow)' }}>{tabs[act].label}</span>
        </div>
        {tabs.map((t, i) => { const p = pos(i); const on = t.id === tab; const c = counts[t.id]; return (
          <motion.button key={t.id} role="tab" aria-selected={on} aria-label={t.label} title={t.label} onClick={() => setTab(t.id)}
            initial={{ opacity: 0, x: 0, y: 0 }} animate={{ opacity: 1, x: p.x, y: p.y }} transition={{ delay: 0.05 * i, type: 'spring', stiffness: 220, damping: 20 }}
            className="absolute rounded-full flex items-center justify-center" style={{ left: 'calc(50% - 31px)', top: 'calc(50% - 31px)', width: 62, height: 62, background: on ? 'var(--accent)' : 'var(--glass-2)', color: on ? '#fff' : 'var(--fg)', backdropFilter: 'blur(16px) saturate(180%)', WebkitBackdropFilter: 'blur(16px) saturate(180%)', border: on ? 'none' : '1px solid var(--glass-b)', boxShadow: on ? '0 0 0 4px color-mix(in srgb, var(--accent) 30%, transparent), 0 0 28px color-mix(in srgb, var(--accent) 60%, transparent)' : '0 6px 18px -8px rgba(0,0,0,.6)' }}>
            <t.icon size={26} />
            {c > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[22px] h-[22px] px-1 rounded-full text-[0.75rem] font-semibold flex items-center justify-center" style={{ background: 'var(--fg)', color: 'var(--ink)' }}>{c}</span>}
          </motion.button>); })}
      </div>
    </div>
  );
}

type PP = { m: Moment; patch: (p: Partial<Moment>, label?: string) => void };

function DateField({ label, ts, tz, onApply, error }: { label: string; ts: number; tz: string; onApply: (t: number) => void; error?: string }) {
  const cur = toInput(ts, tz);
  const [v, setV] = useState(cur); const [last, setLast] = useState(cur);
  if (cur !== last) { setLast(cur); setV(cur); }
  const dirty = v !== cur;
  const apply = () => { const t = fromInput(v, tz); if (t != null) onApply(t); };
  return (
    <label className="block flex-1 min-w-0">
      <span className="lbl">{label}</span>
      <div className="flex gap-1">
        <input type="datetime-local" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && apply()} className={`field tabular-nums ${error ? 'field-err' : ''}`} style={{ colorScheme: 'dark' }} />
        {dirty && <button className="btn-solid !px-2.5" onClick={apply} aria-label="Appliquer"><Check size={14} /></button>}
      </div>
      {error && <span className="text-[11px]" style={{ color: '#f9a8d4' }}>{error}</span>}
    </label>
  );
}

/**
 * Le vécu, dans la fiche du moment — la même déclaration que dans le Jour J,
 * au même endroit logique : juste sous les horaires qu'elle corrige.
 *
 * Trois états seulement, et aucun formulaire :
 *  - à venir            → rien à déclarer ; on le dit et on s'arrête ;
 *  - terminé, non dit   → « ça s'est passé comme prévu ? » ;
 *  - déclaré            → on affiche le réel, l'écart éventuel, et on peut revenir.
 */
function LivedRow({ m, patch, tz, hour12 }: { m: Moment; patch: (p: Partial<Moment>, label?: string) => void; tz: string; hour12: boolean }) {
  const ended = m.end <= Date.now();
  if (m.lived) {
    const d = Math.round((m.lived.start - m.start) / 60000);
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <span className="badge" style={{ color: '#86efac', borderColor: 'rgba(134,239,172,.4)' }}>vécu</span>
        <span className="tabular-nums text-[1.02rem]">{fmtTime(m.lived.start, tz, hour12)} – {fmtTime(m.lived.end, tz, hour12)}</span>
        {d !== 0 && <span className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>{d > 0 ? `+${d}` : d} min par rapport au prévu</span>}
        <button className="text-[0.86rem] underline underline-offset-4 opacity-70 hover:opacity-100" onClick={() => patch({ lived: undefined }, 'Vécu retiré')}>modifier</button>
      </div>
    );
  }
  if (!ended) return null;
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="badge">terminé · non confirmé</span>
      <span className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Ça s’est passé comme prévu ?</span>
      <button className="chip !py-1 !px-2.5" onClick={() => patch({ lived: { start: m.start, end: m.end, at: Date.now() } }, 'Vécu : comme prévu')}>Oui</button>
      <button className="chip !py-1 !px-2.5" onClick={() => patch({ lived: { start: m.start + 15 * 60000, end: m.end + 15 * 60000, at: Date.now() } }, 'Vécu : décalé de 15 min')}>Décalé</button>
    </div>
  );
}

function Details({ m, patch, isDraft, occ, readOnly, titleErr, setTitleErr }: PP & { isDraft: boolean; occ: number; readOnly: boolean; titleErr: boolean; setTitleErr: (b: boolean) => void }) {
  const st = useApp((s) => s.settings); const A = useApp.getState;
  const tz = st.tz; const wed = st.universe === 'wedding' ? st.wedding : undefined;
  const start = occ || m.start, d = m.end - m.start, end = start + d;
  const [scope, setScope] = useState<'occ' | 'series'>('occ');
  const move = (ns: number, ne: number) => {
    if (readOnly) return;
    if (ne <= ns) { A().toast('La fin doit suivre le début.', { essential: true }); return; }
    if (isDraft) { patch({ start: ns, end: ne }); return; }
    if (m.recurrence && scope === 'series') { patch({ start: m.start + (ns - start), end: m.start + (ne - start) }, 'Modifier la série'); return; }
    A().requestMove(m.id, m.recurrence ? occ : undefined, ns, ne);
  };
  const shift = (ms: number) => move(start + ms, end + ms);
  const nextFree = () => {
    const slot = findFreeSlot(A().data, st, d, end, { ignore: [m.id], personIds: m.participants.map((p) => p.personId) });
    if (slot) move(slot.start, slot.end); else A().toast('Aucun créneau libre trouvé dans les 3 prochaines semaines.');
  };
  const byday = m.recurrence?.byday || [];
  return (
    <>
      {m.ring === 'soundtrack' && m.sound && <div className="card !p-4"><CueDetails cue={m} embedded onOpenMoment={(id) => A().select(id)} /></div>}
      <label className="block"><span className="lbl">Titre</span><Txt value={m.title} placeholder="Titre du moment" error={titleErr} onCommit={(v) => { if (!v.trim()) { setTitleErr(true); return; } setTitleErr(false); patch({ title: v.trim() }); }} />{titleErr && <span className="text-[0.9rem]" style={{ color: '#fbbf24' }}>Un titre est nécessaire.</span>}</label>
      <div className="flex gap-2 flex-col sm:flex-row">
        <DateField label="Début" ts={start} tz={tz} onApply={(t) => move(t, t + d)} />
        <DateField label="Fin" ts={end} tz={tz} onApply={(t) => move(start, t)} error={end <= start ? 'La fin doit suivre le début.' : undefined} />
      </div>
      {m.recurrence && !isDraft && <div className="flex gap-1 text-[11px]"><button className={`chip ${scope === 'occ' ? 'chip-on' : ''}`} onClick={() => setScope('occ')}>Cette occurrence</button><button className={`chip ${scope === 'series' ? 'chip-on' : ''}`} onClick={() => setScope('series')}>Toute la série</button></div>}
      <div>
        <span className="lbl">Durée</span>
        <div className="flex flex-wrap gap-1.5">{[15, 30, 45, 60, 90, 120, 180].map((x) => <button key={x} className={`chip ${d / 60000 === x ? 'chip-on' : ''}`} onClick={() => move(start, start + x * 60000)}>{x < 60 ? `${x} min` : `${x / 60} h`}</button>)}</div>
      </div>
      <div>
        <span className="lbl">Déplacer{isDraft ? '' : ' et vérifier les conséquences'}</span>
        <div className="flex flex-wrap gap-1.5">
          {[['−1 j', -864e5], ['−1 h', -36e5], ['−15 min', -9e5], ['+15 min', 9e5], ['+1 h', 36e5], ['+1 j', 864e5]].map(([l, v]) => <button key={l as string} className="chip" onClick={() => shift(v as number)}>{l}</button>)}
          {!isDraft && <button className="chip" onClick={nextFree}>Prochain créneau libre</button>}
        </div>
      </div>
      <label className="block"><span className="lbl">Description</span><Txt multiline value={m.description} placeholder="De quoi s'agit-il ?" onCommit={(v) => patch({ description: v })} /></label>
      <label className="block"><span className="lbl">Lieu</span><Txt value={m.location} placeholder="Adresse, visio, lieu…" onCommit={(v) => patch({ location: v })} /></label>
      {!wed && (st.places?.length ?? 0) > 0 && <label className="block"><span className="lbl">Lieu enregistré (THE WORLD)</span><select className="field" value={m.venueId || ''} onChange={(e) => { const v = st.places?.find((x) => x.id === e.target.value); patch({ venueId: v?.id, location: v ? v.name : m.location }); }}><option value="">Aucun lieu</option>{st.places?.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>}
      {wed && <>
        <label className="block"><span className="lbl">Lieu enregistré</span><select className="field" value={m.venueId || ''} onChange={(e) => { const v = wed.venues.find((x) => x.id === e.target.value); patch({ venueId: v?.id, location: v ? v.name : m.location }); }}><option value="">Aucun lieu</option>{wed.venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
        <div><span className="lbl">Anneau du cadran</span><div className="flex gap-1.5 flex-wrap">{([['moments', 'Programme'], ['providers', 'Prestataires'], ['travel', 'Déplacements'], ['finance', 'Budget'], ['memories', 'Souvenirs']] as const).map(([r, l]) => <button key={r} className={`chip ${(m.ring || 'moments') === r ? 'chip-on' : ''}`} onClick={() => patch({ ring: r, kind: r === 'travel' ? 'travel' : m.kind })}>{l}</button>)}</div></div>
        <div><span className="lbl">Invités concernés</span><div className="flex gap-1.5 flex-wrap">
          <button className={`chip ${!m.attend?.length ? 'chip-on' : ''}`} onClick={() => patch({ attend: undefined })}>Aucun</button>
          <button className={`chip ${m.attend?.includes('all') ? 'chip-on' : ''}`} onClick={() => patch({ attend: ['all'] })}>Tous</button>
          {wed.groups.map((g) => <button key={g.id} className={`chip ${m.attend?.includes(g.id) && !m.attend.includes('all') ? 'chip-on' : ''}`} onClick={() => { const cur = (m.attend || []).filter((x) => x !== 'all'); patch({ attend: cur.includes(g.id) ? cur.filter((x) => x !== g.id) : [...cur, g.id] }); }}><span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: g.color }} />{g.name}</button>)}
        </div></div>
        <div><span className="lbl">Matériel utilisé</span><div className="flex gap-1.5 flex-wrap">{wed.equipment.map((q) => <button key={q.id} className={`chip ${m.equipIds?.includes(q.id) ? 'chip-on' : ''}`} onClick={() => { const cur = m.equipIds || []; patch({ equipIds: cur.includes(q.id) ? cur.filter((x) => x !== q.id) : [...cur, q.id] }); }}>{q.name}</button>)}</div></div>
        {m.simulated && <p className="text-[0.95rem]" style={{ color: 'var(--glow)' }}>Trajet simulé : la durée vient de la distance entre les lieux, sans service de navigation connecté.</p>}
        {m.source === 'ics' && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Importé depuis un calendrier (.ics) : les heures viennent de ce fichier, pas d’une confirmation. Corrigez-les si votre agenda s’est trompé.</p>}
        {m.source === 'share' && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Reçu d’un partage : cette heure n’est pas la vôtre tant que vous ne l’avez pas confirmée.</p>}
      </>}
      <div>
        <span className="lbl">{wed ? 'Nature' : 'Anneau'}</span>
        <div className="flex gap-1.5 flex-wrap">
          {!wed && (['moment', 'projet', 'evenement'] as const).map((c) => <button key={c} className={`chip ${m.category === c ? 'chip-on' : ''}`} onClick={() => patch({ category: c })}><span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: st.categories[c].color }} />{st.categories[c].label}</button>)}
          <button className={`chip ${m.kind === 'travel' ? 'chip-on' : ''}`} onClick={() => patch({ kind: m.kind === 'travel' ? 'normal' : 'travel' })}>Déplacement</button>
          <button className={`chip ${m.status === 'tentative' ? 'chip-on' : ''}`} onClick={() => patch({ status: m.status === 'tentative' ? 'confirmed' : 'tentative' })}>Provisoire</button>
          <button className={`chip ${m.important ? 'chip-on' : ''}`} onClick={() => patch({ important: !m.important })}><Star size={11} className="inline -mt-0.5 mr-1" />Important</button>
        </div>
      </div>
      <div className="flex gap-2">
        <label className="block flex-1"><span className="lbl">Projet</span><Txt value={m.project || ''} placeholder="Nom du projet" onCommit={(v) => patch({ project: v || undefined })} /></label>
        <label className="block flex-1"><span className="lbl">Étiquettes</span><Txt value={m.tags.join(', ')} placeholder="a, b, c" onCommit={(v) => patch({ tags: v.split(',').map((x) => x.trim()).filter(Boolean) })} /></label>
      </div>
      <div>
        <span className="lbl">Couleur</span>
        <div className="flex gap-1.5 flex-wrap items-center">
          {['#a5b4fc', '#6366f1', '#f3f0e8', '#f0abfc', '#7dd3fc', '#fde68a', '#86efac', '#fdba74'].map((c) => <button key={c} aria-label={`Couleur ${c}`} onClick={() => patch({ color: c })} className="w-6 h-6 rounded-full border-2" style={{ background: c, borderColor: m.color === c ? 'var(--fg)' : 'transparent' }} />)}
          {m.color && <button className="chip" onClick={() => patch({ color: undefined })}>Par défaut</button>}
        </div>
      </div>
      <div>
        <span className="lbl">Récurrence</span>
        <div className="flex gap-1.5 flex-wrap">
          {[['', 'Aucune'], ['daily', 'Chaque jour'], ['weekly', 'Chaque semaine'], ['monthly', 'Chaque mois'], ['yearly', 'Chaque année']].map(([k, l]) => (
            <button key={k} className={`chip ${(m.recurrence?.freq || '') === k ? 'chip-on' : ''}`} onClick={() => patch({ recurrence: k ? { freq: k as 'daily', interval: 1, byday: k === 'weekly' ? [parts(m.start, st.tz).dow] : undefined } : null, exdates: [] })}>{l}</button>
          ))}
        </div>
        {m.recurrence?.freq === 'weekly' && <div className="flex gap-1 mt-2">{['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((l, i) => <button key={i} aria-label={`Jour ${i}`} className={`w-8 h-8 rounded-full text-xs border ${byday.includes(i) ? 'chip-on' : ''}`} style={{ borderColor: 'var(--faint)' }} onClick={() => { const nb = byday.includes(i) ? byday.filter((x) => x !== i) : [...byday, i]; if (nb.length) patch({ recurrence: { ...m.recurrence!, byday: nb } }); }}>{l}</button>)}</div>}
        {m.recurrence && <label className="block mt-2"><span className="lbl">Jusqu'au (facultatif)</span><input type="date" className="field" style={{ colorScheme: 'dark' }} value={m.recurrence.until ? toInput(m.recurrence.until, st.tz).slice(0, 10) : ''} onChange={(e) => { const v = e.target.value; patch({ recurrence: { ...m.recurrence!, until: v ? zoned(+v.slice(0, 4), +v.slice(5, 7), +v.slice(8, 10), 23, 59, 0, st.tz) : null } }); }} /></label>}
      </div>
      <div>
        <span className="lbl">Rappels (dans l'application)</span>
        <div className="flex gap-1.5 flex-wrap">{[[5, '5 min'], [15, '15 min'], [30, '30 min'], [60, '1 h'], [1440, '1 jour']].map(([x, l]) => <button key={x} className={`chip ${m.reminders.includes(x as number) ? 'chip-on' : ''}`} onClick={() => patch({ reminders: m.reminders.includes(x as number) ? m.reminders.filter((y) => y !== x) : [...m.reminders, x as number] })}>{l}</button>)}</div>
      </div>
      <div>
        <div><span className="lbl">Conditions</span><p className="text-[0.85rem] -mt-1 mb-1.5" style={{ color: 'var(--dim)' }}>Tant qu’une condition n’est pas remplie, le moment apparaît « à risque » dans Conflits et n’est jamais déplacé automatiquement.</p></div>
        <div className="space-y-1">
          {m.conditions.map((c) => (
            <div key={c.id} className="flex items-center gap-2 text-sm">
              <button className={`w-5 h-5 rounded border flex items-center justify-center ${c.met ? 'chip-on' : ''}`} style={{ borderColor: 'var(--faint)' }} onClick={() => patch({ conditions: m.conditions.map((x) => (x.id === c.id ? { ...x, met: !x.met } : x)) })} aria-label="Condition remplie">{c.met && <Check size={12} />}</button>
              <span className={c.met ? 'line-through opacity-60' : ''}>{c.text}</span>
              <button className="ml-auto opacity-50 hover:opacity-100" onClick={() => patch({ conditions: m.conditions.filter((x) => x.id !== c.id) })} aria-label="Retirer"><X size={12} /></button>
            </div>
          ))}
          <AddLine placeholder="Ex. : contrat signé, météo favorable…" onAdd={(t) => patch({ conditions: [...m.conditions, { id: uid(), text: t, met: false }] })} />
        </div>
      </div>
      {!isDraft && (
        <div className="flex gap-2 pt-2">
          <button className="btn-ghost flex-1" onClick={() => A().duplicateMoment(m.id)}><Copy size={13} className="inline mr-1.5 -mt-0.5" />Dupliquer</button>
          <button className="btn-ghost flex-1" style={{ color: '#f9a8d4' }} onClick={() => A().deleteMoment(m.id, m.recurrence ? occ : undefined)}><Trash2 size={13} className="inline mr-1.5 -mt-0.5" />{m.recurrence ? 'Supprimer l’occurrence' : 'Supprimer'}</button>
        </div>
      )}
      {!isDraft && m.recurrence && <button className="btn-ghost w-full" style={{ color: '#f9a8d4' }} onClick={() => { A().deleteMoment(m.id); }}>Supprimer toute la série</button>}
    </>
  );
}

function AddLine({ placeholder, onAdd, button }: { placeholder: string; onAdd: (t: string) => void; button?: string }) {
  const [v, setV] = useState('');
  const go = () => { if (v.trim()) { onAdd(v.trim()); setV(''); } };
  return <div className="flex gap-1.5"><input className="field" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} /><button className="btn-solid !px-3" onClick={go} aria-label={button || 'Ajouter'}><Plus size={14} /></button></div>;
}

function Avatar({ p, size = 28 }: { p: Person; size?: number }) {
  if (p.photo) return <img src={p.photo} alt={p.name} className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />;
  return <span className="rounded-full flex items-center justify-center shrink-0 font-medium" style={{ width: size, height: size, background: p.color, color: '#111', fontSize: size * 0.42 }}>{p.name[0]}</span>;
}

function PeopleTab({ m, patch, isDraft, readOnly }: PP & { isDraft: boolean; readOnly: boolean }) {
  const people = useApp((s) => s.data.people), st = useApp((s) => s.settings); const A = useApp.getState;
  const [name, setName] = useState('');
  const [sug, setSug] = useState<{ start: number; end: number }[] | null>(null);
  const wedU = st.universe === 'wedding';
  const avail = Object.values(people).filter((p) => (p.universe || 'life') === (st.universe || 'life') && (!wedU || p.kind === 'provider') && !m.participants.some((x) => x.personId === p.id)).slice(0, 30);
  const link = m.shareCode ? `${location.origin}/?m=${m.shareCode}` : '';
  const addNew = () => {
    if (!name.trim()) return;
    const p: Person = { id: uid(), name: name.trim(), color: PERSON_COLORS[Object.keys(people).length % PERSON_COLORS.length], visible: true };
    A().upsertPerson(p); patch({ participants: [...m.participants, { personId: p.id, perm: 'read', rsvp: 'pending' }] }); setName('');
  };
  const find = () => {
    const d = m.end - m.start;
    const ids = m.participants.map((p) => p.personId);
    const gaps = freeIntervals(A().data, st, Math.max(Date.now(), m.start - 864e5), Math.max(Date.now(), m.start) + 10 * 864e5, ids, d, [m.id]);
    setSug(gaps.map((g) => ({ start: Math.ceil(g.start / 9e5) * 9e5, end: Math.ceil(g.start / 9e5) * 9e5 + d })).filter((g) => g.end <= gaps.find((x) => x.start <= g.start && x.end >= g.end)!.end).slice(0, 5));
  };
  return (
    <>
      <div>
        <span className="lbl">Participants</span>
        {m.participants.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Personne pour l'instant. Ajoutez des proches, collègues ou clients.</p>}
        <div className="space-y-2">
          {m.participants.map((pt) => { const p = people[pt.personId]; if (!p) return null; return (
            <div key={pt.personId} className="flex items-center gap-2">
              <Avatar p={p} /><div className="min-w-0 flex-1"><div className="text-sm truncate">{p.name}</div><div className="text-[10px]" style={{ color: 'var(--dim)' }}>{p.role || ''}</div></div>
              <select className="field !w-auto !py-1 text-xs" value={pt.rsvp} onChange={(e) => patch({ participants: m.participants.map((x) => (x.personId === pt.personId ? { ...x, rsvp: e.target.value as 'accepted' } : x)) })} aria-label="Réponse"><option value="accepted">Accepté</option><option value="pending">En attente</option><option value="declined">Décliné</option></select>
              <select className="field !w-auto !py-1 text-xs" value={pt.perm} onChange={(e) => patch({ participants: m.participants.map((x) => (x.personId === pt.personId ? { ...x, perm: e.target.value as Perm } : x)) })} aria-label="Permission">{PERMS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
              <button className="opacity-50 hover:opacity-100" onClick={() => patch({ participants: m.participants.filter((x) => x.personId !== pt.personId) })} aria-label="Retirer"><X size={14} /></button>
            </div>
          ); })}
        </div>
        {avail.length > 0 && <div className="flex flex-wrap gap-1.5 mt-3">{avail.map((p) => <button key={p.id} className="chip" onClick={() => patch({ participants: [...m.participants, { personId: p.id, perm: 'read', rsvp: 'pending' }] })}><Plus size={10} className="inline mr-1" />{p.name}</button>)}</div>}
        <div className="flex gap-1.5 mt-3"><input className="field" placeholder="Inviter une nouvelle personne" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addNew()} /><button className="btn-solid !px-3" onClick={addNew} aria-label="Ajouter la personne"><Plus size={14} /></button></div>
        <p className="text-[11px] mt-2" style={{ color: 'var(--dim)' }}>Aucune invitation n'est envoyée par e-mail : les personnes rejoignent un moment via son lien de partage.</p>
      </div>
      {m.participants.length > 0 && (
        <div>
          <button className="btn-ghost w-full" onClick={find}>Trouver un créneau commun</button>
          {sug && <div className="mt-2 space-y-1.5">{sug.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Aucune disponibilité commune dans les 10 jours.</p>}{sug.map((g) => <button key={g.start} className="w-full text-left chip !rounded-xl !py-2" onClick={() => !isDraft && A().requestMove(m.id, undefined, g.start, g.end)} disabled={isDraft}>{fmtDay(g.start, st.tz)} · {fmtTime(g.start, st.tz)} – {fmtTime(g.end, st.tz)}</button>)}</div>}
        </div>
      )}
      {!isDraft && (
        <div>
          <span className="lbl">Partage · référence unique</span>
          <div className="flex gap-1.5 flex-wrap">{PERMS.map((x) => <button key={x.id} disabled={readOnly || (m.shareCode != null && !m.shareOwner)} className={`chip ${m.sharePerm === x.id ? 'chip-on' : ''}`} onClick={() => A().shareMoment(m.id, x.id)}>{x.label}</button>)}</div>
          {m.shareCode && (
            <div className="mt-2">
              <div className="flex gap-1.5"><input readOnly className="field text-xs" value={link} onFocus={(e) => e.currentTarget.select()} /><button className="btn-solid !px-3" onClick={() => { navigator.clipboard?.writeText(link).then(() => A().toast('Lien d’invitation copié.'), () => A().toast('Copie impossible : sélectionnez le lien.')); }} aria-label="Copier le lien"><Copy size={14} /></button></div>
              <p className="text-[11px] mt-1.5" style={{ color: 'var(--dim)' }}>Une seule référence : les modifications autorisées ({m.sharePerm === 'read' ? 'aucune, lecture seule' : 'collaboration'}) sont répercutées chez toutes les personnes qui ont rejoint ce lien. Finances et rappels restent privés.</p>
            </div>
          )}
          {!m.shareCode && <p className="text-[11px] mt-1.5" style={{ color: 'var(--dim)' }}>Privé : visible de vous seul. Choisissez un niveau pour générer un lien d'invitation.</p>}
        </div>
      )}
    </>
  );
}

function TasksTab({ m, patch }: PP) {
  const done = m.tasks.filter((t) => t.done).length;
  return (
    <>
      {m.tasks.length > 0 && <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--faint)' }}><div className="h-full transition-all" style={{ width: `${(done / m.tasks.length) * 100}%`, background: 'var(--glow)' }} /></div>}
      <div className="space-y-1.5">
        {m.tasks.map((t) => (
          <div key={t.id} className="flex items-center gap-2.5 text-sm">
            <button className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${t.done ? 'chip-on' : ''}`} style={{ borderColor: 'var(--faint)' }} onClick={() => patch({ tasks: m.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) })} aria-label="Basculer la tâche">{t.done && <Check size={12} />}</button>
            <span className={t.done ? 'line-through opacity-50' : ''}>{t.text}</span>
            <button className="ml-auto opacity-40 hover:opacity-100" onClick={() => patch({ tasks: m.tasks.filter((x) => x.id !== t.id) })} aria-label="Supprimer"><X size={13} /></button>
          </div>
        ))}
      </div>
      {m.tasks.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Aucune tâche. Découpez ce moment en gestes concrets.</p>}
      <AddLine placeholder="Nouvelle tâche" onAdd={(t) => patch({ tasks: [...m.tasks, { id: uid(), text: t, done: false }] })} />
    </>
  );
}

function useUpload() {
  const [busy, setBusy] = useState(false); const ws = useApp((s) => s.workspace); const A = useApp.getState;
  return { busy, run: async (f: File) => { setBusy(true); try { return await uploadFile(f, ws); } catch (e) { A().toast((e as Error).message, { essential: true }); return null; } finally { setBusy(false); } } };
}

function DocsTab({ m, patch }: PP) {
  const [name, setName] = useState(''); const [kind, setKind] = useState<Doc['kind']>('document'); const [amount, setAmount] = useState('');
  const up = useUpload(); const fileRef = useRef<HTMLInputElement>(null); const cur = useApp((s) => s.settings.currency);
  const add = (extra: Partial<Doc> = {}) => {
    const n = (extra.name || name).trim(); if (!n) { useApp.getState().toast('Nommez le document.'); return; }
    const a = amount ? parseFloat(amount.replace(',', '.')) : undefined;
    patch({ docs: [...m.docs, { id: uid(), name: n, kind, amount: a != null && !Number.isNaN(a) ? a : undefined, ...extra }] }); setName(''); setAmount('');
  };
  const tot = (k: string) => m.docs.filter((d) => d.kind === k && d.amount).reduce((a, d) => a + (d.amount || 0), 0);
  return (
    <>
      <div className="space-y-1.5">
        {m.docs.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Devis, factures, contrats, notes : tout ce qui appartient à ce moment.</p>}
        {m.docs.map((d) => (
          <div key={d.id} className="flex items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: 'var(--faint)' }}>
            <FileText size={14} className="shrink-0" style={{ color: 'var(--glow)' }} />
            <div className="min-w-0 flex-1"><div className="text-sm truncate">{d.url ? <a href={d.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{d.name}</a> : d.name}</div><div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--dim)' }}>{d.kind}{d.amount != null ? ` · ${money(d.amount, cur)}` : ''}{!d.url ? ' · référence' : ''}</div></div>
            <button className="opacity-40 hover:opacity-100" onClick={() => patch({ docs: m.docs.filter((x) => x.id !== d.id) })} aria-label="Retirer le document"><X size={13} /></button>
          </div>
        ))}
      </div>
      {(tot('devis') > 0 || tot('facture') > 0) && <p className="text-xs" style={{ color: 'var(--dim)' }}>Devis : {money(tot('devis'), cur)} · Factures : {money(tot('facture'), cur)}</p>}
      <div className="space-y-2 rounded-2xl border p-3" style={{ borderColor: 'var(--faint)' }}>
        <input className="field" placeholder="Nom du document" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex gap-2">
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value as Doc['kind'])}>{['document', 'devis', 'facture', 'contrat', 'autre'].map((k) => <option key={k}>{k}</option>)}</select>
          <input className="field" inputMode="decimal" placeholder={`Montant (${cur})`} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button className="btn-solid flex-1" onClick={() => add()}>Ajouter la référence</button>
          <button className="btn-ghost flex-1" disabled={up.busy} onClick={() => fileRef.current?.click()}><Upload size={13} className="inline mr-1.5 -mt-0.5" />{up.busy ? 'Envoi…' : 'Téléverser'}</button>
          <input ref={fileRef} type="file" hidden accept="image/*,application/pdf,text/plain" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = await up.run(f); if (r) add({ name: name.trim() || f.name, url: r.url }); }} />
        </div>
      </div>
    </>
  );
}

function MemoriesTab({ m, patch }: PP) {
  const [text, setText] = useState(''); const up = useUpload(); const fileRef = useRef<HTMLInputElement>(null);
  const st = useApp((s) => s.settings);
  const past = m.end < Date.now();
  const addText = () => { if (!text.trim()) return; patch({ media: [...m.media, { id: uid(), kind: 'text', text: text.trim(), ts: Date.now() }], important: m.important || past }); setText(''); };
  return (
    <>
      {!past && <p className="text-xs" style={{ color: 'var(--dim)' }}>Ce moment est à venir : il deviendra un souvenir quand vous y associerez photos, sons ou textes.</p>}
      {past && !m.important && m.media.length === 0 && <button className="btn-ghost w-full" onClick={() => patch({ important: true }, 'Transformer en souvenir')}><Star size={13} className="inline mr-1.5 -mt-0.5" />Transformer en souvenir</button>}
      <div className="grid grid-cols-2 gap-2">
        {m.media.map((x) => (
          <div key={x.id} className={`relative rounded-xl overflow-hidden border group ${x.kind === 'text' ? 'col-span-2 p-4' : ''}`} style={{ borderColor: 'var(--faint)' }}>
            {x.kind === 'photo' && x.url && <img src={x.url} alt={x.text || 'Photographie du souvenir'} className="w-full aspect-[4/3] object-cover" loading="lazy" />}
            {x.kind === 'video' && x.url && <video src={x.url} controls className="w-full aspect-[4/3] bg-black" />}
            {x.kind === 'audio' && x.url && <div className="p-3"><audio src={x.url} controls className="w-full" /></div>}
            {x.kind === 'text' && <p className="serif italic text-lg leading-snug">« {x.text} »</p>}
            {x.kind !== 'text' && x.text && <p className="text-[11px] px-2 py-1" style={{ color: 'var(--dim)' }}>{x.text}</p>}
            <button className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center" onClick={() => patch({ media: m.media.filter((y) => y.id !== x.id) })} aria-label="Retirer"><X size={12} /></button>
            <span className="absolute bottom-1 right-2 text-[9px] opacity-60">{new Date(x.ts).toLocaleDateString(intlLocale(), { timeZone: st.tz })}</span>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <textarea className="field" rows={2} placeholder="Un souvenir, une phrase, une sensation…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-2"><button className="btn-solid flex-1" onClick={addText}>Ajouter le texte</button>
          <button className="btn-ghost flex-1" disabled={up.busy} onClick={() => fileRef.current?.click()}><Upload size={13} className="inline mr-1.5 -mt-0.5" />{up.busy ? 'Envoi…' : 'Photo · vidéo · son'}</button></div>
        <input ref={fileRef} type="file" hidden accept="image/*,video/*,audio/*" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = await up.run(f); if (r) patch({ media: [...m.media, { id: uid(), kind: f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'photo', url: r.url, text: '', name: f.name, ts: Date.now() }], important: m.important || past }); }} />
        <p className="text-[11px]" style={{ color: 'var(--dim)' }}>Fichiers de 3 Mo maximum, stockés de façon non listée.</p>
      </div>
    </>
  );
}

function ChatTab({ m, patch }: PP) {
  const people = useApp((s) => s.data.people), st = useApp((s) => s.settings);
  const [v, setV] = useState('');
  const send = () => { if (!v.trim()) return; patch({ messages: [...m.messages, { id: uid(), author: 'me', text: v.trim(), ts: Date.now() }] }); setV(''); };
  return (
    <>
      <div className="space-y-2">
        {m.messages.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>La conversation de ce moment vit avec lui, pas dans une messagerie à part.</p>}
        {m.messages.map((x) => {
          const me = x.author === 'me'; const p = people[x.author];
          return <div key={x.id} className={`flex ${me ? 'justify-end' : 'justify-start'}`}><div className="max-w-[82%] rounded-2xl px-3 py-2 text-sm" style={{ background: me ? 'color-mix(in srgb, var(--accent) 35%, transparent)' : 'var(--faint)' }}>
            {!me && <div className="text-[10px] mb-0.5" style={{ color: p?.color }}>{p?.name || 'Participant'}</div>}{x.text}
            <div className="text-[9px] opacity-50 mt-0.5 tabular-nums">{new Date(x.ts).toLocaleString(intlLocale(), { timeZone: st.tz, dateStyle: 'short', timeStyle: 'short' })}</div></div></div>;
        })}
      </div>
      <div className="flex gap-1.5"><input className="field" placeholder="Écrire un message…" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} /><button className="btn-solid !px-3" onClick={send}>Envoyer</button></div>
    </>
  );
}

const FK: { id: Finance['kind']; label: string }[] = [{ id: 'revenu', label: 'Revenu attendu' }, { id: 'depense', label: 'Dépense' }, { id: 'travail', label: 'Temps travaillé' }, { id: 'benevole', label: 'Temps bénévole' }, { id: 'offert', label: 'Temps offert' }];
function ValueTab({ m, patch }: PP) {
  const st = useApp((s) => s.settings);
  const f = m.finance;
  const fi = financeOf(m);
  if (!f) return (
    <div className="text-center py-6 space-y-3">
      <p className="text-sm" style={{ color: 'var(--dim)' }}>Associez une valeur économique à ce moment : revenu, dépense, temps travaillé, bénévole ou offert.</p>
      <button className="btn-solid" onClick={() => patch({ finance: { kind: 'travail', rate: st.hourlyRate, status: 'estime' } }, 'Associer une valeur')}>Associer une valeur</button>
    </div>
  );
  const set = (p: Partial<Finance>) => patch({ finance: { ...f, ...p } });
  const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return v.trim() === '' || Number.isNaN(n) ? undefined : n; };
  const money$ = f.kind === 'revenu' || f.kind === 'depense';
  return (
    <>
      <div className="flex flex-wrap gap-1.5">{FK.map((k) => <button key={k.id} className={`chip ${f.kind === k.id ? 'chip-on' : ''}`} onClick={() => set({ kind: k.id })}>{k.label}</button>)}</div>
      <div className="flex gap-2">
        {money$ && <label className="flex-1 block"><span className="lbl">Montant ({st.currency})</span><Txt inputMode="decimal" value={f.amount != null ? String(f.amount) : ''} onCommit={(v) => set({ amount: num(v) })} placeholder="auto" /></label>}
        <label className="flex-1 block"><span className="lbl">Taux horaire ({st.currency}/h)</span><Txt inputMode="decimal" value={f.rate != null ? String(f.rate) : ''} onCommit={(v) => set({ rate: num(v) })} placeholder={String(st.hourlyRate)} /></label>
      </div>
      {money$ && (
        <div>
          <span className="lbl">Statut</span>
          <div className="flex gap-1.5">{([['estime', 'Estimé'], ['confirme', 'Confirmé'], ['encaisse', f.kind === 'depense' ? 'Payé' : 'Encaissé']] as const).map(([k, l]) => <button key={k} className={`chip ${f.status === k ? 'chip-on' : ''}`} onClick={() => set({ status: k })}>{l}</button>)}</div>
        </div>
      )}
      {fi && (
        <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--faint)' }}>
          <div className="text-[10px] uppercase tracking-[.25em]" style={{ color: 'var(--dim)' }}>{money$ ? (fi.confirmed ? 'Montant confirmé' : 'Estimation') : 'Valeur du temps'}</div>
          <div className="serif text-3xl mt-1">{f.kind === 'depense' ? '−' : ''}{money(fi.value, st.currency)}{!fi.confirmed && money$ && <span className="text-base ml-2" style={{ color: 'var(--dim)' }}>~</span>}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--dim)' }}>{dur(m.end - m.start)} · {fi.computed ? `calculé : ${(f.rate ?? 0)} ${st.currency}/h × ${fi.h.toFixed(2)} h` : f.rate ? `soit ${money(fi.value / fi.h, st.currency)}/h` : 'montant saisi'}</div>
        </div>
      )}
      <p className="text-[11px]" style={{ color: 'var(--dim)' }}>Suivi déclaratif : HORS LOGE ne réalise ni ne simule aucun paiement. Les montants « confirmés » sont ceux que vous déclarez comme tels.</p>
      <button className="btn-ghost w-full" style={{ color: '#f9a8d4' }} onClick={() => patch({ finance: null }, 'Retirer la valeur')}>Retirer la valeur</button>
    </>
  );
}

function LinksTab({ m, occ }: { m: Moment; occ: number }) {
  const links = useApp((s) => s.data.links), moments = useApp((s) => s.data.moments), st = useApp((s) => s.settings); const A = useApp.getState;
  const deps = Object.values(links).filter((l) => l.to === m.id), nxt = Object.values(links).filter((l) => l.from === m.id);
  const [other, setOther] = useState(''); const [dir, setDir] = useState<'dep' | 'pre'>('dep'); const [gap, setGap] = useState('0'); const [tight, setTight] = useState(false); const [sim, setSim] = useState('30');
  const cands = own(A().data, st.universe).filter((x) => x.id !== m.id && !x.recurrence && !m.recurrence).sort((a, b) => a.start - b.start).filter((x) => x.end > Date.now() - 30 * 864e5);
  const status = (l: (typeof deps)[number]) => { const f = moments[l.from], t = moments[l.to]; if (!f || !t) return null; const g = t.start - f.end; if (g < 0) return { ok: false, t: `chevauchement de ${dur(-g)}` }; if (g < l.minGap * 60000 - 999) return { ok: false, t: `délai ${dur(g)} < ${l.minGap} min` }; return { ok: true, t: `${dur(g)} d'écart` }; };
  const Row = ({ l, who }: { l: (typeof deps)[number]; who: string }) => { const s = status(l); const o = moments[who]; if (!o) return null; return (
    <div className="rounded-xl border px-3 py-2 space-y-1.5" style={{ borderColor: 'transparent', background: s && !s.ok ? 'color-mix(in srgb, #fbbf24 10%, transparent)' : undefined }}>
      <div className="flex items-center gap-2"><button className="text-sm truncate text-left flex-1 hover:underline underline-offset-4" onClick={() => A().reveal(o.id)}>{o.title}</button><span className="text-[10px]" style={{ color: s?.ok ? 'var(--glow)' : '#fcd34d' }}>{s?.t}</span><button className="opacity-50 hover:opacity-100" onClick={() => A().removeLink(l.id)} aria-label="Retirer le lien"><X size={13} /></button></div>
      <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--dim)' }}>
        <label className="flex items-center gap-1.5">Délai min <input className="field !w-16 !py-0.5 text-xs" inputMode="numeric" defaultValue={l.minGap} onBlur={(e) => { const n = Math.max(0, parseInt(e.target.value, 10) || 0); if (n !== l.minGap) A().updateLink(l.id, { minGap: n }); }} /> min</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={l.tight} onChange={(e) => A().updateLink(l.id, { tight: e.target.checked })} />Collé (suit exactement)</label>
      </div>
    </div>); };
  return (
    <>
      <div className="text-xs" style={{ color: 'var(--dim)' }}>Moteur de causalité : si un moment bouge, ses dépendances sont recalculées. Les engagements confirmés avec d'autres ne sont jamais modifiés sans accord.</div>
      <div><span className="lbl">Ce moment dépend de</span><div className="space-y-1.5">{deps.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Aucune dépendance en amont.</p>}{deps.map((l) => <Row key={l.id} l={l} who={l.from} />)}</div></div>
      <div><span className="lbl">Ce moment précède</span><div className="space-y-1.5">{nxt.length === 0 && <p className="text-xs" style={{ color: 'var(--dim)' }}>Rien n'en dépend.</p>}{nxt.map((l) => <Row key={l.id} l={l} who={l.to} />)}</div></div>
      {!m.recurrence && (
        <div className="rounded-2xl border p-3 space-y-2" style={{ borderColor: 'var(--faint)' }}>
          <span className="lbl">Relier à un autre moment</span>
          <div className="flex gap-1.5"><button className={`chip ${dir === 'dep' ? 'chip-on' : ''}`} onClick={() => setDir('dep')}>dépend de…</button><button className={`chip ${dir === 'pre' ? 'chip-on' : ''}`} onClick={() => setDir('pre')}>précède…</button></div>
          <select className="field" value={other} onChange={(e) => setOther(e.target.value)}><option value="">Choisir un moment</option>{cands.map((x) => <option key={x.id} value={x.id}>{new Date(x.start).toLocaleDateString(intlLocale(), { timeZone: st.tz, day: 'numeric', month: 'short' })} · {x.title}</option>)}</select>
          <div className="flex gap-3 items-center text-xs"><label className="flex items-center gap-1.5">Délai min <input className="field !w-16 !py-0.5" inputMode="numeric" value={gap} onChange={(e) => setGap(e.target.value)} /> min</label><label className="flex items-center gap-1.5"><input type="checkbox" checked={tight} onChange={(e) => setTight(e.target.checked)} />Collé</label></div>
          <button className="btn-solid w-full" disabled={!other} onClick={() => { const g = Math.max(0, parseInt(gap, 10) || 0); if (dir === 'dep') A().addLink(other, m.id, g, tight); else A().addLink(m.id, other, g, tight); setOther(''); }}>Créer la dépendance</button>
        </div>
      )}
      {!m.recurrence && (
        <div className="rounded-2xl border p-3 space-y-2" style={{ borderColor: 'var(--faint)' }}>
          <span className="lbl">Simuler un décalage</span>
          <div className="flex gap-2 items-center text-xs"><input className="field !w-20" inputMode="numeric" value={sim} onChange={(e) => setSim(e.target.value)} /> minutes
            <button className="btn-ghost" onClick={() => { const n = parseInt(sim, 10) || 0; A().requestMove(m.id, occ || undefined, m.start - n * 60000, m.end - n * 60000, 'Simulation : plus tôt'); }}>Plus tôt</button>
            <button className="btn-ghost" onClick={() => { const n = parseInt(sim, 10) || 0; A().requestMove(m.id, occ || undefined, m.start + n * 60000, m.end + n * 60000, 'Simulation : plus tard'); }}>Plus tard</button></div>
          <p className="text-[11px]" style={{ color: 'var(--dim)' }}>Un aperçu des conséquences s'ouvre avant toute validation.</p>
        </div>
      )}
    </>
  );
}
