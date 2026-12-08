import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Camera, CloudRain, Clock, Car, GlassWater, Filter, Heart, MapPin, Plus, Sparkles, Trash2, Users, Package, Check, Search , Globe2, X } from 'lucide-react';
import Page from './Page';
import { useApp } from '../lib/store';
import { budgetLines, budgetTotals, distKm, findConflicts, money, travelMinutes } from '../lib/engine';
import { dur, fmtShort, fmtTime } from '../lib/tz';
import { uploadFile } from '../lib/upload';
import { uid } from '../lib/types';
import { t } from '../lib/i18n';
import type { Finance, Moment, Person, Venue, WeddingCfg } from '../lib/types';

/* ---------- petits composants ---------- */
export function Avatar({ p, size = 44, ring }: { p: Pick<Person, 'name' | 'photo' | 'color'>; size?: number; ring?: string }) {
  const st: React.CSSProperties = { width: size, height: size, boxShadow: ring ? `0 0 0 2px var(--bg), 0 0 0 3.5px ${ring}` : undefined };
  return p.photo
    ? <img src={p.photo} alt={p.name} loading="lazy" className="rounded-full object-cover shrink-0" style={st} />
    : <span className="rounded-full flex items-center justify-center shrink-0 font-semibold" style={{ ...st, background: p.color, color: '#111', fontSize: size * 0.4 }}>{p.name[0]}</span>;
}
export const SimBadge = ({ real }: { real?: boolean }) => (
  <span className="badge" style={real ? { color: '#86efac', boxShadow: 'inset 0 0 0 1px rgba(134,239,172,.45)' } : { color: 'var(--glow)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>{real ? 'réel' : 'démonstration'}</span>
);
const RSVP: Record<string, { l: string; c: string }> = { accepted: { l: 'Confirmé', c: '#86efac' }, pending: { l: 'En attente', c: '#fcd34d' }, declined: { l: 'Décliné', c: '#fda4af' } };
const Pill = ({ c, children }: { c: string; children: React.ReactNode }) => <span className="inline-flex items-center gap-1.5 text-[0.82rem] font-medium rounded-full px-2.5 py-0.5" style={{ background: `color-mix(in srgb, ${c} 18%, transparent)`, color: c }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />{children}</span>;
function Field({ label, value, onCommit, multiline, placeholder, type }: { label: string; value: string; onCommit: (v: string) => void; multiline?: boolean; placeholder?: string; type?: string }) {
  const [v, setV] = useState(value); const [last, setLast] = useState(value);
  if (value !== last) { setLast(value); setV(value); }
  const props = { value: v, placeholder, onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => setV(e.target.value), onBlur: () => v !== value && onCommit(v), className: 'field' };
  return <label className="block"><span className="lbl">{label}</span>{multiline ? <textarea rows={3} {...props} /> : <input type={type || 'text'} {...props} onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()} />}</label>;
}
const useW = () => { const st = useApp((s) => s.settings); return st.universe === 'wedding' ? (st.wedding as WeddingCfg) : undefined; };
const wedPeople = (people: Record<string, Person>) => Object.values(people).filter((p) => p.universe === 'wedding');
const wedMoments = (moments: Record<string, Moment>) => Object.values(moments).filter((m) => m.universe === 'wedding' && m.owner === 'me');

/* ---------- barre de bascule + filtres ---------- */
export function UniverseToggle() {
  const A = useApp.getState; const st = useApp((s) => s.settings);
  return (
    <div className="glass rounded-full p-1 flex" role="tablist" aria-label="Univers">
        {([['life', t('Vie')], ['wedding', t('Mariage')]] as const).map(([k, l]) => {
          const on = (st.universe || 'life') === k;
          return <button key={k} role="tab" aria-selected={on} onClick={() => A().setUniverse(k)} className="relative flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[0.92rem] font-medium" style={{ color: on ? 'var(--ink)' : 'var(--dim)' }}>
            {on && <motion.span layoutId="uni-pill" className="absolute inset-0 rounded-full" style={{ background: 'var(--fg)' }} transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
            <span className="relative">{l}</span></button>;
        })}
    </div>
  );
}

export function ModeBar() {
  const A = useApp.getState; const st = useApp((s) => s.settings); const W = useW();
  const open = useApp((s) => s.filtersOpen); const setOpen = (b: boolean) => A().setFiltersOpen(b);
  const people = useApp((s) => s.data.people);
  const wed = st.universe === 'wedding';
  const provs = Object.values(people).filter((p) => p.kind === 'provider');
  const nF = W ? Object.values(W.filter).filter(Boolean).length : 0;
  return (
    <div className="fixed left-3 top-[4.6rem] sm:top-[5.4rem] z-30 flex items-center gap-2">
      {wed && W && (
        <div className="relative">
          <AnimatePresence>{open && (
            <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} className="page absolute left-0 top-full mt-2 w-[min(86vw,320px)] glass-strong rounded-3xl p-4 space-y-3 shadow-2xl z-40">
              <label className="block"><span className="lbl">Groupe d’invités</span><select className="field" value={W.filter.group || ''} onChange={(e) => A().setWFilter({ group: e.target.value || undefined })}><option value="">Tous les groupes</option>{W.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
              <label className="block"><span className="lbl">Prestataire</span><select className="field" value={W.filter.provider || ''} onChange={(e) => A().setWFilter({ provider: e.target.value || undefined })}><option value="">Tous les prestataires</option>{provs.map((p) => <option key={p.id} value={p.id}>{p.company || p.name}</option>)}</select></label>
              <label className="block"><span className="lbl">Lieu</span><select className="field" value={W.filter.venue || ''} onChange={(e) => A().setWFilter({ venue: e.target.value || undefined })}><option value="">Tous les lieux</option>{W.venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
              <div className="flex gap-2"><button className="btn-ghost flex-1" disabled={!nF} onClick={() => A().setWFilter({ group: undefined, provider: undefined, venue: undefined })}>Effacer</button><button className="btn-solid flex-1" onClick={() => setOpen(false)}>Fermer</button></div>
              <p className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>Le filtre s’applique au cadran et à la journée.</p>
            </motion.div>)}</AnimatePresence>
        </div>
      )}
    </div>
  );
}

/* ---------- Personnes ---------- */
export function PeopleSheet() {
  const A = useApp.getState; const people = useApp((s) => s.data.people); const W = useW(); const pg = useApp((s) => s.peopleGroup);
  const [tab, setTab] = useState<'guests' | 'providers'>('guests'); const [q, setQ] = useState(''); const [rs, setRs] = useState(''); const [nn, setNn] = useState(''); const [ng, setNg] = useState('amis');
  const all = wedPeople(people);
  const guests = all.filter((p) => p.kind === 'guest' || p.kind === 'family' || p.kind === 'witness');
  const provs = all.filter((p) => p.kind === 'provider');
  const cnt = { ok: guests.filter((p) => p.rsvp === 'accepted').length, wait: guests.filter((p) => p.rsvp === 'pending').length, no: guests.filter((p) => p.rsvp === 'declined').length };
  const list = (tab === 'guests' ? guests : provs).filter((p) => (!q || (p.name + ' ' + (p.company || '') + ' ' + (p.trade || '')).toLowerCase().includes(q.toLowerCase())) && (tab !== 'guests' || ((!pg || p.group === pg) && (!rs || p.rsvp === rs)))).sort((a, b) => { const pr = (x: Person) => ({ couple: 0, family: 1, witness: 2, provider: 0, guest: 3 })[x.kind || 'guest'] * 2 + (x.photo ? 0 : 1); return pr(a) - pr(b) || a.name.localeCompare(b.name, 'fr'); });
  if (!W) return <Page kicker="Mariage" title="Personnes" onClose={() => A().setPanel(null)}><div className="card text-center py-12"><p style={{ color: 'var(--dim)' }}>Activez l’univers Mariage pour gérer invités et prestataires.</p><button className="btn-solid mt-4" onClick={() => A().setUniverse('wedding')}>Passer en mode Mariage</button></div></Page>;
  const addGuest = () => { if (!nn.trim()) return; const g = W.groups.find((x) => x.id === ng); const p: Person = { id: uid(), name: nn.trim(), kind: 'guest', group: ng, color: g?.color || '#a5b4fc', universe: 'wedding', rsvp: 'pending', visible: true, role: g?.name }; A().upsertPerson(p); setNn(''); A().toast(`${p.name} ajouté·e aux invités.`); };
  return (
    <Page title="Personnes" kicker={`${W.names[0]} & ${W.names[1]} · invités et prestataires`} wide onClose={() => A().setPanel(null)}>
      <button className="btn-solid" onClick={() => A().setPanel('seating')}>Ouvrir le plan de table</button>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[['Invités attendus', `${cnt.ok + cnt.wait}`, `sur ${W.guestsTarget} prévus`], ['Confirmés', `${cnt.ok}`, `${Math.round((cnt.ok / Math.max(1, guests.length)) * 100)} % des invités`], ['En attente', `${cnt.wait}`, 'à relancer'], ['Prestataires', `${provs.length}`, 'équipe du jour J']].map(([l, v, s]) => (
          <div key={l} className="card !p-4"><div className="lbl !mb-1">{l}</div><div className="serif text-[2rem] leading-none">{v}</div><div className="text-[0.88rem] mt-1" style={{ color: 'var(--dim)' }}>{s}</div></div>))}
      </div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="glass rounded-full p-1 flex shrink-0">{([['guests', 'Invités', Users], ['providers', 'Prestataires', Camera]] as const).map(([k, l, I]) => <button key={k} onClick={() => setTab(k)} className="flex items-center gap-2 px-4 py-2 rounded-full text-[0.95rem] font-medium" style={{ background: tab === k ? 'var(--fg)' : 'transparent', color: tab === k ? 'var(--ink)' : 'var(--dim)' }}><I size={16} />{l}</button>)}</div>
        <div className="relative flex-1"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--dim)' }} /><input className="field !pl-11" placeholder={tab === 'guests' ? 'Rechercher un invité…' : 'Rechercher un prestataire…'} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {tab === 'guests' && <div className="flex flex-wrap gap-2 items-center">
        <button className={`chip ${!pg ? 'chip-on' : ''}`} onClick={() => A().setPeopleGroup('')}>Tous</button>
        {W.groups.map((g) => <button key={g.id} className={`chip ${pg === g.id ? 'chip-on' : ''}`} onClick={() => A().setPeopleGroup(pg === g.id ? '' : g.id)}><span className="inline-block w-2.5 h-2.5 rounded-full mr-2" style={{ background: g.color }} />{g.name} · {guests.filter((p) => p.group === g.id).length}</button>)}
        <span className="mx-1 opacity-30">|</span>
        {Object.entries(RSVP).map(([k, v]) => <button key={k} className={`chip ${rs === k ? 'chip-on' : ''}`} onClick={() => setRs(rs === k ? '' : k)}>{v.l}</button>)}
      </div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {list.map((p) => (
          <button key={p.id} onClick={() => A().openProfile(p.id)} className="card card-hover !p-3.5 flex items-center gap-3.5 text-left">
            <Avatar p={p} size={58} ring={p.color} />
            <div className="min-w-0 flex-1">
              <div className="text-[1.05rem] font-semibold truncate">{p.name}</div>
              <div className="text-[0.9rem] truncate" style={{ color: 'var(--dim)' }}>{p.kind === 'provider' ? `${p.trade} · ${p.company}` : p.role}</div>
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">{p.kind !== 'provider' && p.rsvp && <Pill c={RSVP[p.rsvp].c}>{RSVP[p.rsvp].l}</Pill>}{p.table && p.kind !== 'provider' && <span className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>Table {p.table}</span>}{p.kind === 'provider' && <span className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{p.contractAmount ? money(p.contractAmount) : 'Offert'}</span>}</div>
            </div>
          </button>))}
      </div>
      {list.length === 0 && <div className="card text-center py-10" style={{ color: 'var(--dim)' }}>Aucune personne ne correspond à ces filtres.</div>}
      {tab === 'guests' && (
        <div className="card space-y-3">
          <div className="lbl">Ajouter un invité</div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-3"><input className="field" placeholder="Prénom et nom" value={nn} onChange={(e) => setNn(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addGuest()} /><select className="field sm:w-60" value={ng} onChange={(e) => setNg(e.target.value)}>{W.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select><button className="btn-solid" onClick={addGuest}><Plus size={16} className="inline mr-1.5 -mt-0.5" />Ajouter</button></div>
        </div>)}
      <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Profils fictifs <SimBadge />. Aucune invitation n’est envoyée par e-mail ou SMS : ces intégrations ne sont pas connectées.</p>
    </Page>
  );
}

/* ---------- Profil ---------- */
/** Les libellés et leur réciproque : un lien n'a de sens que s'il se lit dans les deux sens. */
const REL_PAIRS: { label: string; mirror: string | null }[] = [
  { label: 'Parent', mirror: 'Enfant' },
  { label: 'Enfant', mirror: 'Parent' },
  { label: 'Grand-parent', mirror: 'Petit-enfant' },
  { label: 'Petit-enfant', mirror: 'Grand-parent' },
  { label: 'Frère / Sœur', mirror: 'Frère / Sœur' },
  { label: 'Ami·e', mirror: 'Ami·e' },
  { label: 'Famille choisie', mirror: 'Famille choisie' },
  { label: 'Proche', mirror: 'Proche' },
  { label: 'Témoin', mirror: null },
  { label: 'Parrain / Marraine', mirror: null },
];

/**
 * LES RELATIONS — le mécanisme existait (`Person.rel`, `REL_SUGGEST`, `edgesOf`,
 * `layout`) mais aucune interface ne l'écrivait. Ici, il devient utilisable :
 * on voit ses liens, on en ajoute un, on le retire. Rien de plus.
 *
 * Règle de discrétion : un lien peut être privé, et la constellation sait
 * l'exclure (`edgesOf(people, false)`). On ne force personne à publier.
 */
function RelCard({ p, people }: { p: Person; people: Record<string, Person> }) {
  const A = useApp.getState;
  const [adding, setAdding] = useState(false);
  const [to, setTo] = useState('');
  const [label, setLabel] = useState(REL_PAIRS[0].label);
  const [priv, setPriv] = useState(false);
  const rel = p.rel || [];
  const others = Object.values(people).filter((x) => x.id !== p.id);
  const named = (id: string) => people[id]?.name || '—';
  const add = () => {
    const pair = REL_PAIRS.find((x) => x.label === label) || REL_PAIRS[0];
    A().addRel(p.id, to, pair.label, { private: priv, mirror: pair.mirror });
    setAdding(false); setTo(''); setPriv(false);
  };
  return (
    <div className="card space-y-3">
      <div className="lbl">Relations</div>
      {rel.length === 0 && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Aucun lien déclaré. Un lien dit comment cette personne se situe par rapport à une autre — il ne la définit pas.</p>}
      {rel.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {rel.map((r) => (
            <span key={r.id} className="inline-flex items-center gap-1.5 text-[0.92rem] rounded-full pl-3 pr-1.5 py-1" style={{ background: 'var(--glass-2)' }}>
              <span style={{ color: 'var(--dim)' }}>{r.label}</span>
              <button className="hover:underline underline-offset-4" onClick={() => { A().setPanel(null); A().openProfile(r.to); }}>{named(r.to)}</button>
              {r.private && <span className="badge">privé</span>}
              <button className="opacity-50 hover:opacity-100 px-1" aria-label={`Retirer le lien ${r.label} ${named(r.to)}`} onClick={() => {
                const pair = REL_PAIRS.find((x) => x.label === r.label);
                A().removeRel(p.id, r.to, r.label, { mirror: pair?.mirror });
              }}><X size={12} /></button>
            </span>
          ))}
        </div>
      )}
      {adding ? (
        <div className="space-y-2">
          <label className="block"><span className="lbl">Avec</span>
            <select className="field" value={to} onChange={(e) => setTo(e.target.value)}>
              <option value="">Choisir une personne…</option>
              {others.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="block"><span className="lbl">Lien</span>
            <select className="field" value={label} onChange={(e) => setLabel(e.target.value)}>
              {REL_PAIRS.map((x) => <option key={x.label} value={x.label}>{x.label}</option>)}
            </select>
          </label>
          <button className={`chip ${priv ? 'chip-on' : ''}`} onClick={() => setPriv(!priv)} aria-pressed={priv}>Lien privé (masqué dans la constellation)</button>
          <div className="flex gap-2">
            <button className="btn-solid" disabled={!to} onClick={add}>Déclarer le lien</button>
            <button className="btn-ghost" onClick={() => { setAdding(false); setTo(''); }}>Annuler</button>
          </div>
          {REL_PAIRS.find((x) => x.label === label)?.mirror && to && <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Le lien réciproque « {REL_PAIRS.find((x) => x.label === label)!.mirror} » sera aussi déclaré chez {named(to)}.</p>}
        </div>
      ) : (
        <button className="btn-ghost w-full" onClick={() => setAdding(true)} disabled={others.length === 0}>{others.length === 0 ? 'Ajoutez d’abord une autre personne' : 'Déclarer un lien'}</button>
      )}
    </div>
  );
}

export function ProfileSheet() {
  const A = useApp.getState; const id = useApp((s) => s.profileId); const people = useApp((s) => s.data.people); const moments = useApp((s) => s.data.moments); const st = useApp((s) => s.settings); const ws = useApp((s) => s.workspace);
  const W = useW(); const fileRef = useRef<HTMLInputElement>(null); const [busy, setBusy] = useState(false);
  const p = id ? people[id] : undefined;
  const lines = useMemo(() => budgetLines({ moments, people, links: {} }).filter((l) => l.providerId === id), [moments, people, id]);
  if (!p) return <Page kicker="Mariage" title="Profil introuvable" onClose={() => A().setPanel('people')} closeLabel="Retour aux personnes"><div className="card">Cette personne n’existe plus.</div></Page>;
  const set = (patch: Partial<Person>) => A().upsertPerson({ ...p, ...patch });
  const mine = wedMoments(moments).filter((m) => (p.kind === 'provider' ? m.participants.some((q) => q.personId === p.id) : p.kind === 'couple' ? m.resources?.includes(p.id) || m.attend?.includes('all') : !!m.attend && (m.attend.includes('all') || m.attend.includes(p.group || '')))).filter((m) => m.ring !== 'finance' && m.ring !== 'memories').sort((a, b) => a.start - b.start);
  const hours = mine.reduce((a, m) => a + (m.end - m.start), 0) / 36e5;
  const docs = mine.flatMap((m) => m.docs.map((d) => ({ d, m }))).concat(moments && p.kind === 'provider' ? Object.values(moments).filter((m) => m.ring === 'finance' && m.participants.some((q) => q.personId === p.id)).flatMap((m) => m.docs.map((d) => ({ d, m }))) : []);
  const total = lines.reduce((a, l) => a + l.amount, 0); const paid = lines.filter((l) => l.status === 'encaisse').reduce((a, l) => a + l.amount, 0);
  const upload = async (f: File) => { setBusy(true); try { const r = await uploadFile(f, ws); set({ photo: r.url }); } catch (e) { A().toast((e as Error).message, { essential: true }); } finally { setBusy(false); } };
  const kindLabel = { couple: 'Les mariés', family: 'Famille proche', witness: 'Témoin', guest: 'Invité·e', provider: 'Prestataire' }[p.kind || 'guest'];
  return (
    <Page title={p.name} kicker={kindLabel} wide onClose={() => A().setPanel('people')} closeLabel="Retour aux personnes"
      aside={<div className="lg:sticky lg:top-28 flex flex-col items-center text-center gap-4">
        <button className="btn-ghost inline-flex items-center gap-2 order-last" onClick={() => { A().setPanel(null); A().openWorld({ focus: { personId: p.id } }); }}><Globe2 size={16} />Voir sur THE WORLD</button>
        <div className="relative"><div className="rounded-full p-1.5" style={{ background: 'conic-gradient(from 200deg, #3b82f6, #7c5cff, #f472b6, #3b82f6)' }}><Avatar p={p} size={168} ring="transparent" /></div>
          <button className="absolute right-1 bottom-2 btn-round !w-11 !h-11" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="Changer la photo"><Camera size={19} /></button>
          <input ref={fileRef} type="file" hidden accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f); }} /></div>
        <div><div className="serif text-[1.6rem] leading-tight">{p.name}</div><div className="text-[1rem]" style={{ color: 'var(--dim)' }}>{p.kind === 'provider' ? `${p.trade} · ${p.company}` : p.role}</div></div>
        <div className="flex gap-2 flex-wrap justify-center">{p.isDemo && <SimBadge />}{p.rsvp && p.kind !== 'provider' && <Pill c={RSVP[p.rsvp].c}>{RSVP[p.rsvp].l}</Pill>}{p.table && <span className="badge">Table {p.table}</span>}</div>
        <div className="grid grid-cols-2 gap-3 w-full"><div className="card !p-3"><div className="serif text-[1.6rem] leading-none">{mine.length}</div><div className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>moments</div></div><div className="card !p-3"><div className="serif text-[1.6rem] leading-none">{hours.toFixed(1)} h</div><div className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>de présence</div></div></div>
      </div>}>
      <div className="card space-y-4">
        <div className="lbl">Coordonnées <SimBadge /></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nom" value={p.name} onCommit={(v) => v.trim() && set({ name: v.trim() })} />
          <Field label={p.kind === 'provider' ? 'Entreprise' : 'Rôle'} value={(p.kind === 'provider' ? p.company : p.role) || ''} onCommit={(v) => set(p.kind === 'provider' ? { company: v } : { role: v })} />
          <Field label="Téléphone" value={p.phone || ''} onCommit={(v) => set({ phone: v })} type="tel" />
          <Field label="E-mail" value={p.email || ''} onCommit={(v) => set({ email: v })} type="email" />
          <Field label="Ville" value={p.city || ''} onCommit={(v) => set({ city: v })} />
          {p.kind === 'provider' ? <Field label="Métier" value={p.trade || ''} onCommit={(v) => set({ trade: v })} /> : <Field label="Régime alimentaire / allergies" value={p.diet || ''} onCommit={(v) => set({ diet: v || undefined })} placeholder="Aucun" />}
        </div>
        {p.kind !== 'provider' && p.kind !== 'couple' && W && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div><span className="lbl">Réponse</span><div className="flex gap-1.5 flex-wrap">{Object.entries(RSVP).map(([k, v]) => <button key={k} className={`chip ${p.rsvp === k ? 'chip-on' : ''}`} onClick={() => set({ rsvp: k as Person['rsvp'] })}>{v.l}</button>)}</div></div>
            <label className="block"><span className="lbl">Groupe</span><select className="field" value={p.group || ''} onChange={(e) => set({ group: e.target.value, color: W.groups.find((g) => g.id === e.target.value)?.color || p.color })}>{W.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
            <div><span className="lbl">Table</span><p className="mb-2">{p.table ? `Table ${p.table}` : "Non affectée"}</p><label className="flex items-center gap-2 text-sm mb-3"><input type="checkbox" checked={!!p.plusOne} onChange={e => set({ plusOne: e.target.checked })}/>Un accompagnant (+1)</label><button className="btn-ghost" onClick={() => A().setPanel('seating')}>Modifier le placement</button></div>
          </div>)}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block"><span className="lbl">Génération</span>
            <select className="field" value={p.gen ?? 0} onChange={(e) => set({ gen: parseInt(e.target.value, 10) })}>
              {[-3, -2, -1, 0, 1, 2, 3].map((g) => <option key={g} value={g}>{g === 0 ? 'La mienne' : g < 0 ? `${-g} avant la mienne` : `${g} après la mienne`}</option>)}
            </select>
          </label>
          <Field label="Année de naissance" value={p.born ? String(p.born) : ''} onCommit={(v) => { const n = parseInt(v, 10); set({ born: Number.isFinite(n) && n > 1900 ? n : undefined }); }} placeholder="1948" />
          <div><span className="lbl">Vivant·e</span><div className="flex gap-1.5"><button className={`chip ${!p.memorial ? 'chip-on' : ''}`} onClick={() => set({ memorial: undefined })}>Présent·e</button><button className={`chip ${p.memorial ? 'chip-on' : ''}`} onClick={() => set({ memorial: { by: 'nommé·e par vous', at: Date.now() } })}>Disparu·e</button></div></div>
        </div>
        <Field label="Notes" multiline value={p.notes || ''} onCommit={(v) => set({ notes: v })} />
      </div>

      <RelCard p={p} people={people} />

      <div className="card space-y-3">
        <div className="lbl">Contacter</div>
        {(() => {
          const intl = /^\+\d/.test((p.phone || '').trim()); const digits = (p.phone || '').replace(/\D/g, ''); const msg = encodeURIComponent(`Bonjour ${p.name.split(' ')[0]}, `);
          const off = !!p.isDemo; const cls = (ok: boolean) => `btn-ghost inline-flex items-center justify-center gap-2 ${ok ? '' : 'opacity-40 pointer-events-none'}`;
          return <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <a className={cls(!off && !!p.email)} href={p.email ? `mailto:${p.email}?subject=${encodeURIComponent('Mariage ' + (W ? `${W.names[0]} & ${W.names[1]}` : ''))}&body=${msg}` : undefined} aria-disabled={off || !p.email}>E-mail</a>
              <a className={cls(!off && intl)} href={intl ? `https://wa.me/${digits}?text=${msg}` : undefined} target="_blank" rel="noreferrer" aria-disabled={off || !intl}>WhatsApp</a>
              <a className={cls(!off && !!p.phone)} href={p.phone ? `sms:${p.phone.replace(/\s/g, '')}?&body=${msg}` : undefined} aria-disabled={off || !p.phone}>SMS</a>
              <a className={cls(!off && !!p.phone)} href={p.phone ? `tel:${p.phone.replace(/\s/g, '')}` : undefined} aria-disabled={off || !p.phone}>Appeler</a>
            </div>
            <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{off ? 'Contact fictif : les liens sont désactivés pour ne jamais écrire à un vrai numéro ou une vraie adresse.' : !intl && p.phone ? 'WhatsApp demande un numéro au format international (+33…).' : 'Ces liens ouvrent votre messagerie, WhatsApp, vos SMS ou votre téléphone : vous relisez et envoyez vous-même.'}</p>
          </>;
        })()}
      </div>

      {p.kind === 'provider' && (
        <div className="card space-y-3">
          <div className="flex items-end justify-between"><div className="lbl !mb-0">Contrat & budget</div><div className="text-right"><div className="serif text-[1.6rem] leading-none">{money(p.contractAmount || 0)}</div><div className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>{money(paid)} payés · {money(Math.max(0, total))} planifiés</div></div></div>
          {lines.length === 0 && <p style={{ color: 'var(--dim)' }}>Aucun paiement planifié.</p>}
          {lines.map((l) => <div key={l.id} className="flex items-center gap-3 py-1"><button className="flex-1 text-left hover:underline underline-offset-4 min-w-0 truncate" onClick={() => A().reveal(l.momentId)}>{l.label}</button><span className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{fmtShort(l.due, st.tz)}</span><span className="tabular-nums w-24 text-right">{money(l.amount)}</span><Pill c={l.status === 'encaisse' ? '#86efac' : l.status === 'confirme' ? '#93c5fd' : '#fcd34d'}>{l.status === 'encaisse' ? 'Payé' : l.status === 'confirme' ? 'Confirmé' : 'Estimé'}</Pill></div>)}
        </div>)}

      <div className="card space-y-2">
        <div className="lbl">{p.kind === 'provider' ? 'Intervient sur' : 'Participe à'}</div>
        {mine.length === 0 && <p style={{ color: 'var(--dim)' }}>Aucun moment associé.</p>}
        {mine.map((m) => <button key={m.id} onClick={() => A().reveal(m.id)} className="w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-white/5"><span className="w-1.5 h-9 rounded-full shrink-0" style={{ background: m.color || '#a5b4fc' }} /><div className="min-w-0 flex-1"><div className="text-[1.02rem] truncate">{m.title}</div><div className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{m.location}</div></div><div className="text-right tabular-nums"><div className="text-[1rem]">{fmtTime(m.start, st.tz)} – {fmtTime(m.end, st.tz)}</div><div className="text-[0.8rem]" style={{ color: 'var(--dim)' }}>{fmtShort(m.start, st.tz)} · {dur(m.end - m.start)}</div></div></button>)}
      </div>
      {docs.length > 0 && <div className="card space-y-2"><div className="lbl">Documents</div>{docs.map(({ d, m }) => <div key={d.id + m.id} className="flex items-center gap-3"><span className="flex-1">{d.name}</span><span className="badge">{d.kind}</span>{d.amount != null && <span className="tabular-nums text-[0.95rem]">{money(d.amount)}</span>}</div>)}</div>}
      {p.kind !== 'provider' && p.kind !== 'couple' && <button className="btn-ghost w-full" onClick={() => { A().removePerson(p.id); A().setPanel('people'); }}><Trash2 size={16} className="inline mr-2 -mt-0.5" />Retirer de la liste des invités</button>}
    </Page>
  );
}

/* ---------- Carte schématique ---------- */
function MiniMap({ venues, W, sel, onSel, travel }: { venues: Venue[]; W: WeddingCfg; sel: string | null; onSel: (id: string) => void; travel: Moment[] }) {
  const clusters = useMemo(() => {
    const cl: Venue[][] = [];
    for (const v of venues) { const c = cl.find((g) => g.some((x) => distKm(x, v) < 8)); if (c) c.push(v); else cl.push([v]); }
    return cl.sort((a, b) => a[0].lat - b[0].lat);
  }, [venues]);
  const CW = 640, CH = 250, PAD = 54;
  const inter = (a: Venue[], b: Venue[]) => travel.filter((m) => a.some((v) => v.id === m.fromVenue) && b.some((v) => v.id === m.toVenue) || b.some((v) => v.id === m.fromVenue) && a.some((v) => v.id === m.toVenue));
  return (
    <div className="space-y-2">
      {clusters.slice().reverse().map((c, ci, arr) => {
        const lat0 = Math.min(...c.map((v) => v.lat)), lat1 = Math.max(...c.map((v) => v.lat)), lng0 = Math.min(...c.map((v) => v.lng)), lng1 = Math.max(...c.map((v) => v.lng));
        const kx = Math.cos(((lat0 + lat1) / 2 * Math.PI) / 180) * 111.3, dx = Math.max(0.5, (lng1 - lng0) * kx), dy = Math.max(0.5, (lat1 - lat0) * 111.3);
        const sc = Math.min((CW - PAD * 2) / dx, (CH - PAD * 2) / dy, 160);
        const ox = (CW - dx * sc) / 2, oy = (CH - dy * sc) / 2;
        const raw = c.map((v) => ({ id: v.id, x: ox + (v.lng - lng0) * kx * sc, y: CH - oy - (v.lat - lat0) * 111.3 * sc }));
        for (let it = 0; it < 60; it++) for (let a = 0; a < raw.length; a++) for (let b2 = a + 1; b2 < raw.length; b2++) {
          let dx2 = raw[b2].x - raw[a].x, dy2 = raw[b2].y - raw[a].y; let d2 = Math.hypot(dx2, dy2);
          if (d2 < 54) { if (d2 < 0.01) { dx2 = 1; dy2 = 0.3; d2 = 1.04; } const push = (54 - d2) / 2; raw[a].x -= (dx2 / d2) * push; raw[a].y -= (dy2 / d2) * push; raw[b2].x += (dx2 / d2) * push; raw[b2].y += (dy2 / d2) * push; }
        }
        raw.forEach((q) => { q.x = Math.min(CW - 40, Math.max(40, q.x)); q.y = Math.min(CH - 30, Math.max(30, q.y)); });
        const P = (v: Venue) => raw.find((q) => q.id === v.id) as { x: number; y: number };
        const routes = travel.filter((m) => c.some((v) => v.id === m.fromVenue) && c.some((v) => v.id === m.toVenue) && m.fromVenue !== m.toVenue);
        const next = arr[ci + 1]; const iv = next ? inter(c, next) : [];
        return (
          <div key={c[0].id}>
            <div className="card !p-0 overflow-hidden relative">
              <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full h-auto block" role="group" aria-label="Plan schématique des lieux">
                <defs><radialGradient id={`mg${ci}`} cx="50%" cy="50%" r="60%"><stop offset="0" stopColor="var(--accent)" stopOpacity=".16" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></radialGradient></defs>
                <rect width={CW} height={CH} fill={`url(#mg${ci})`} />
                {[60, 110, 160, 210, 270].map((r) => <circle key={r} cx={CW / 2} cy={CH / 2} r={r} fill="none" stroke="var(--fg)" strokeOpacity={0.06} />)}
                {Array.from({ length: 11 }, (_, i) => <line key={i} x1={i * 64} y1={0} x2={i * 64} y2={CH} stroke="var(--fg)" strokeOpacity={0.035} />)}
                {routes.map((m) => { const a = P(venues.find((v) => v.id === m.fromVenue) as Venue), b = P(venues.find((v) => v.id === m.toVenue) as Venue); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
                  return <g key={m.id}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--glow)" strokeWidth={2} strokeDasharray="6 6" opacity={0.75} /><g transform={`translate(${mx} ${my})`}><rect x={-25} y={-12} width={50} height={24} rx={12} fill="var(--bg)" fillOpacity={0.85} stroke="var(--glass-b)" /><text textAnchor="middle" dominantBaseline="central" fontSize={13} fill="var(--fg)" fontWeight={600}>{Math.round((m.end - m.start) / 60000)} min</text></g></g>; })}
                {c.map((v) => { const q = P(v); const on = sel === v.id; const idx = venues.indexOf(v) + 1; const right = q.x < CW - 220;
                  return <g key={v.id} transform={`translate(${q.x} ${q.y})`} onClick={() => onSel(v.id)} style={{ cursor: 'pointer' }} role="button" tabIndex={0} aria-label={v.name} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSel(v.id)}>
                    {on && <circle r={26} fill={v.color} opacity={0.25} className="pulse-now" />}
                    <circle r={17} fill={v.color} stroke="var(--bg)" strokeWidth={3} /><text textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={700} fill="#111">{idx}</text>
                    <text x={right ? 26 : -26} y={1} textAnchor={right ? 'start' : 'end'} dominantBaseline="central" fontSize={15} fontWeight={on ? 700 : 500} fill="var(--fg)" stroke="var(--bg)" strokeWidth={4} paintOrder="stroke">{v.name}</text>
                  </g>; })}
              </svg>
              <span className="absolute top-3 left-4 badge">Plan schématique · démonstration</span>
            </div>
            {next && <div className="flex items-center gap-3 px-4 py-3 text-[0.95rem]" style={{ color: 'var(--dim)' }}><span className="h-8 border-l-2 border-dashed" style={{ borderColor: 'var(--glow)' }} /><Car size={17} style={{ color: 'var(--glow)' }} /><span>{c[0].name.includes('Hôtel') || c.length > 1 ? 'Lyon' : c[0].name} → {next[0].name.includes('Domaine') || next.length > 1 ? 'Domaine & Beaujolais' : next[0].name} · {Math.round(distKm(c[0], next[0]))} km · {travelMinutes(c[0], next[0])} min <SimBadge /></span>{iv.length > 0 && <span className="ml-auto">{iv.length} trajet{iv.length > 1 ? 's' : ''} prévu{iv.length > 1 ? 's' : ''}</span>}</div>}
          </div>
        );
      })}
    </div>
  );
}

export function MapSheet() {
  const A = useApp.getState; const W = useW(); const moments = useApp((s) => s.data.moments); const people = useApp((s) => s.data.people); const st = useApp((s) => s.settings);
  const sel0 = useApp((s) => s.mapSel); const tab = useApp((s) => s.mapTab); const [traffic, setTraffic] = useState(1);
  if (!W) return <Page kicker="Mariage" title="Carte" onClose={() => A().setPanel(null)}><div className="card text-center py-12"><button className="btn-solid" onClick={() => A().setUniverse('wedding')}>Passer en mode Mariage</button></div></Page>;
  if (!W.venues.length) return <Page kicker="Mariage" title="Carte & lieux" onClose={() => A().setPanel(null)}><div className="card text-center py-12 space-y-4"><p className="text-[1.1rem]">Aucun lieu n’est encore enregistré.</p><div className="flex flex-wrap gap-3 justify-center"><button className="btn-solid" onClick={() => { A().setPanel(null); A().openWorld({ focus: { view: 'places' } }); }}>Ajouter un lieu dans THE WORLD</button><button className="btn-ghost" onClick={() => A().openDream('lobby')}>Répondre à l’assistant du salon</button></div></div></Page>;
  const sel = sel0 && W.venues.some((v) => v.id === sel0) ? sel0 : W.venues[Math.min(3, W.venues.length - 1)].id;
  const venue = W.venues.find((v) => v.id === sel) as Venue;
  const wm = wedMoments(moments).sort((a, b) => a.start - b.start);
  const travel = wm.filter((m) => m.kind === 'travel' && m.fromVenue && m.toVenue);
  const here = wm.filter((m) => m.venueId === sel && m.ring !== 'finance');
  const guests = wedPeople(people).filter((p) => p.kind !== 'provider' && p.kind !== 'couple' && p.rsvp !== 'declined').length;
  const peak = Math.max(0, ...here.map((m) => m.guestCount ?? (m.attend ? (m.attend.includes('all') ? guests : wedPeople(people).filter((p) => m.attend!.includes(p.group || '') && p.rsvp !== 'declined' && p.kind !== 'provider').length) : 0)));
  const setV = (id: string, patch: Partial<Venue>) => A().setSettings({ wedding: { ...W, venues: W.venues.map((v) => (v.id === id ? { ...v, ...patch } : v)) } });
  const provHere = [...new Set(here.flatMap((m) => m.participants.map((q) => q.personId)))].map((id) => people[id]).filter((p) => p?.kind === 'provider');
  return (
    <Page title="Carte & lieux" kicker="Lieux, trajets et matériel" wide onClose={() => A().setPanel(null)}>
      <button className="btn-solid inline-flex items-center gap-2" onClick={() => { A().setPanel(null); A().openWorld(); }}><Globe2 size={17} />Ouvrir THE WORLD · carte plein écran, radar, plans</button>
      <div className="glass rounded-full p-1 flex w-fit">{([['lieux', 'Lieux', MapPin], ['materiel', 'Matériel', Package]] as const).map(([k, l, I]) => <button key={k} onClick={() => A().setMapTab(k)} className="flex items-center gap-2 px-5 py-2 rounded-full text-[0.95rem] font-medium" style={{ background: tab === k ? 'var(--fg)' : 'transparent', color: tab === k ? 'var(--ink)' : 'var(--dim)' }}><I size={16} />{l}</button>)}</div>
      {tab === 'lieux' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-6 items-start">
          <MiniMap venues={W.venues} W={W} sel={sel} onSel={(id) => A().setMapSel(id)} travel={travel} />
          <div className="space-y-4 lg:sticky lg:top-28">
            <div className="card space-y-4">
              {venue.photo && <img src={venue.photo} alt={venue.name} className="w-full h-44 object-cover rounded-2xl" />}
              <div><div className="kicker">{venue.kind}</div><h2 className="serif text-[1.7rem] leading-tight">{venue.name}</h2><div className="text-[0.98rem]" style={{ color: 'var(--dim)' }}>{venue.address}</div></div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="lbl">Capacité</span><input className="field" inputMode="numeric" defaultValue={venue.capacity} key={venue.id + venue.capacity} onBlur={(e) => { const n = parseInt(e.target.value, 10); if (n >= 0) setV(venue.id, { capacity: n }); }} /></label>
                <div><span className="lbl">Affluence max</span><div className="serif text-[1.8rem] leading-none mt-2" style={{ color: peak > venue.capacity ? '#f9a8d4' : 'var(--fg)' }}>{peak}<span className="text-[1rem]" style={{ color: 'var(--dim)' }}> / {venue.capacity || '—'}</span></div></div>
              </div>
              {peak > venue.capacity && venue.capacity > 0 && <p className="text-[0.95rem]" style={{ color: '#f9a8d4' }}>Capacité dépassée : voir la page Conflits.</p>}
              <label className="block"><span className="lbl">Notes</span><textarea className="field" rows={2} defaultValue={venue.notes || ''} key={venue.id} onBlur={(e) => setV(venue.id, { notes: e.target.value })} /></label>
              {provHere.length > 0 && <div><span className="lbl">Prestataires sur place</span><div className="flex -space-x-2">{provHere.map((p) => <button key={p.id} onClick={() => A().openProfile(p.id)} title={p.company} aria-label={p.name}><Avatar p={p} size={40} ring="var(--bg)" /></button>)}</div></div>}
            </div>
            <div className="card space-y-1">
              <div className="lbl">Au programme ici</div>
              {here.length === 0 && <p style={{ color: 'var(--dim)' }}>Rien de prévu dans ce lieu.</p>}
              {here.map((m) => <button key={m.id} onClick={() => A().reveal(m.id)} className="w-full flex items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-white/5"><span className="tabular-nums text-[0.92rem] w-[7.2rem] shrink-0" style={{ color: 'var(--dim)' }}>{fmtShort(m.start, st.tz)} {fmtTime(m.start, st.tz)}</span><span className="truncate flex-1">{m.title}</span></button>)}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {W.equipment.map((q) => { const use = wm.filter((m) => m.equipIds?.includes(q.id)); const own = q.owner ? people[q.owner] : undefined; return (
            <div key={q.id} className="card space-y-3">
              <div className="flex items-center gap-3"><span className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: `color-mix(in srgb, ${q.color} 25%, transparent)` }}><Package size={22} style={{ color: q.color }} /></span><div className="min-w-0 flex-1"><div className="text-[1.05rem] font-semibold">{q.name}</div><div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{own ? `Fourni par ${own.company}` : 'Fourni par vous'}</div></div>
                <input className="field !w-20 text-center" inputMode="numeric" defaultValue={q.qty} aria-label={`Quantité : ${q.name}`} onBlur={(e) => { const n = parseInt(e.target.value, 10); if (n > 0) A().setSettings({ wedding: { ...W, equipment: W.equipment.map((x) => (x.id === q.id ? { ...x, qty: n } : x)) } }); }} /></div>
              <div className="space-y-1">{use.length === 0 && <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Non utilisé pour l’instant.</p>}{use.map((m) => <button key={m.id} onClick={() => A().reveal(m.id)} className="w-full flex items-center gap-3 text-left text-[0.95rem] hover:underline underline-offset-4"><span className="tabular-nums w-24 shrink-0" style={{ color: 'var(--dim)' }}>{fmtTime(m.start, st.tz)} – {fmtTime(m.end, st.tz)}</span><span className="truncate">{m.title}</span></button>)}</div>
            </div>); })}
        </div>
      )}
      <div className="card space-y-4">
        <div className="flex items-center gap-3 flex-wrap"><div className="lbl !mb-0 flex-1">Déplacements · durées simulées</div><SimBadge />
          <div className="glass rounded-full p-1 flex">{([[0.85, 'Fluide'], [1, 'Normal'], [1.6, 'Dense']] as const).map(([v, l]) => <button key={l} onClick={() => setTraffic(v)} className="px-3.5 py-1.5 rounded-full text-[0.9rem] font-medium" style={{ background: traffic === v ? 'var(--fg)' : 'transparent', color: traffic === v ? 'var(--ink)' : 'var(--dim)' }}>{l}</button>)}</div>
          <button className="btn-solid" onClick={() => A().recalcTravel(traffic)}>Recalculer les trajets</button></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
          {travel.map((m) => <button key={m.id} onClick={() => A().reveal(m.id)} className="flex items-center gap-3 py-2 text-left hover:bg-white/5 rounded-xl px-2"><Car size={17} style={{ color: 'var(--glow)' }} className="shrink-0" /><span className="truncate flex-1 text-[0.98rem]">{m.title}</span><span className="tabular-nums text-[0.9rem]" style={{ color: 'var(--dim)' }}>{fmtTime(m.start, st.tz)} · {Math.round((m.end - m.start) / 60000)} min</span></button>)}
        </div>
        <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Les durées viennent de la distance entre les lieux, d’une vitesse moyenne et d’un coefficient de trafic. Aucun service de cartographie ni de navigation n’est connecté. « Recalculer » propose les conséquences avant toute modification.</p>
      </div>
    </Page>
  );
}

/* ---------- Budget ---------- */
export function BudgetSheet() {
  const A = useApp.getState; const W = useW(); const data = useApp((s) => s.data); const st = useApp((s) => s.settings);
  const lines = useMemo(() => budgetLines(data), [data]);
  if (!W) return <Page kicker="Mariage" title="Budget" onClose={() => A().setPanel(null)}><div className="card text-center py-12"><button className="btn-solid" onClick={() => A().setUniverse('wedding')}>Passer en mode Mariage</button></div></Page>;
  const t = budgetTotals(lines, W.budget);
  const R = 120, C = 2 * Math.PI * R; const seg = (v: number) => (Math.min(v, Math.max(1, W.budget)) / Math.max(1, W.budget)) * C;
  const now = Date.now(); const next = lines.filter((l) => l.status !== 'encaisse' && l.due > now).slice(0, 4);
  const cats = Object.entries(t.byCat).sort((a, b) => b[1].paid + b[1].firm + b[1].est - (a[1].paid + a[1].firm + a[1].est));
  const setStatus = (id: string, status: Finance['status']) => { const m = data.moments[id]; if (m?.finance) A().updateMoment(id, { finance: { ...m.finance, status } }, `Budget : ${m.title}`); };
  const setAmount = (id: string, v: string) => { const m = data.moments[id]; const n = parseFloat(v.replace(',', '.')); if (m?.finance && Number.isFinite(n) && n >= 0 && n !== m.finance.amount) A().updateMoment(id, { finance: { ...m.finance, amount: n } }, `Budget : ${m.title}`); };
  return (
    <Page title="Budget" kicker={`Enveloppe de ${money(W.budget)}`} wide onClose={() => A().setPanel(null)}>
      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        <div className="card flex flex-col items-center gap-5 lg:sticky lg:top-28">
          <div className="relative" style={{ width: 280, height: 280 }}>
            <svg viewBox="-150 -150 300 300" className="w-full h-full -rotate-90" role="img" aria-label={`${money(t.total)} engagés sur ${money(W.budget)}`}>
              <defs><linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b82f6" /><stop offset=".6" stopColor="#7c5cff" /><stop offset="1" stopColor="#f472b6" /></linearGradient></defs>
              <circle r={R} fill="none" stroke="var(--fg)" strokeOpacity={0.1} strokeWidth={22} />
              <circle r={R} fill="none" stroke="url(#bg1)" strokeWidth={22} strokeLinecap="round" strokeDasharray={`${seg(t.paid)} ${C}`} />
              <circle r={R} fill="none" stroke="#93c5fd" strokeOpacity={0.9} strokeWidth={22} strokeDasharray={`${Math.max(0, seg(t.paid + t.firm) - seg(t.paid) - 3)} ${C}`} strokeDashoffset={-seg(t.paid) - 3} />
              <circle r={R} fill="none" stroke="#fcd34d" strokeOpacity={0.75} strokeWidth={22} strokeDasharray={`${Math.max(0, seg(t.total) - seg(t.paid + t.firm) - 3)} ${C}`} strokeDashoffset={-seg(t.paid + t.firm) - 3} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center"><div className="lbl !mb-0">Engagé</div><div className="serif text-[2.4rem] leading-none tabular-nums">{money(t.total)}</div><div className="text-[0.95rem] mt-1" style={{ color: t.left < 0 ? '#f9a8d4' : 'var(--dim)' }}>{t.left >= 0 ? `${money(t.left)} de marge` : `${money(-t.left)} de dépassement`}</div></div>
          </div>
          <div className="w-full space-y-2 text-[1rem]">{([['Payé', t.paid, 'url(#bg1)', '#7c5cff'], ['Confirmé', t.firm, '#93c5fd', '#93c5fd'], ['Estimé', t.est, '#fcd34d', '#fcd34d']] as const).map(([l, v, , c]) => <div key={l} className="flex items-center gap-3"><span className="w-3 h-3 rounded-full" style={{ background: c }} /><span className="flex-1">{l}</span><span className="tabular-nums font-medium">{money(v)}</span></div>)}</div>
        </div>
        <div className="space-y-5 min-w-0">
          {next.length > 0 && <div className="card space-y-2"><div className="lbl">Prochaines échéances</div>{next.map((l) => <button key={l.id} onClick={() => A().reveal(l.momentId)} className="w-full flex items-center gap-3 text-left rounded-xl px-2 py-1.5 hover:bg-white/5"><span className="tabular-nums text-[0.92rem] w-28" style={{ color: 'var(--dim)' }}>{fmtShort(l.due, st.tz)}</span><span className="flex-1 truncate">{l.label}</span><span className="tabular-nums font-medium">{money(l.amount)}</span></button>)}</div>}
          <div className="card space-y-3.5">
            <div className="lbl">Par poste</div>
            {cats.map(([c, v]) => { const tot = v.paid + v.firm + v.est; return (
              <div key={c}><div className="flex justify-between text-[1rem] mb-1.5"><span>{c}</span><span className="tabular-nums"><b>{money(tot)}</b><span style={{ color: 'var(--dim)' }}> · {Math.round((tot / Math.max(1, W.budget)) * 100)} %</span></span></div>
                <div className="h-2.5 rounded-full overflow-hidden flex" style={{ background: 'var(--glass-2)' }}><span style={{ width: `${(v.paid / Math.max(1, W.budget)) * 100 * 3}%`, background: 'linear-gradient(90deg,#3b82f6,#7c5cff)' }} /><span style={{ width: `${(v.firm / Math.max(1, W.budget)) * 100 * 3}%`, background: '#93c5fd' }} /><span style={{ width: `${(v.est / Math.max(1, W.budget)) * 100 * 3}%`, background: '#fcd34d' }} /></div></div>); })}
          </div>
          <div className="card space-y-1">
            <div className="lbl">Toutes les lignes · {lines.length}</div>
            {lines.map((l) => { const pv = l.providerId ? data.people[l.providerId] : undefined; return (
              <div key={l.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[auto_minmax(0,1fr)_7rem_auto_auto] items-center gap-3 py-2 border-b last:border-0" style={{ borderColor: 'var(--glass-b)' }}>
                {pv ? <Avatar p={pv} size={34} /> : <span className="w-[34px] h-[34px] rounded-full flex items-center justify-center" style={{ background: 'var(--glass-2)' }}><Heart size={15} /></span>}
                <button className="text-left min-w-0" onClick={() => A().reveal(l.momentId)}><div className="truncate text-[1rem]">{l.label}</div><div className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>{l.cat} · {fmtShort(l.due, st.tz)}</div></button>
                <div className="hidden sm:flex gap-1 justify-end">{(['estime', 'confirme', 'encaisse'] as const).map((s) => <button key={s} onClick={() => setStatus(l.id, s)} aria-label={`Marquer ${s}`} aria-pressed={l.status === s} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: l.status === s ? ({ estime: '#fcd34d', confirme: '#93c5fd', encaisse: '#86efac' })[s] : 'var(--glass-2)', color: '#111' }}>{l.status === s && <Check size={14} />}</button>)}</div>
                <Pill c={l.status === 'encaisse' ? '#86efac' : l.status === 'confirme' ? '#93c5fd' : '#fcd34d'}>{l.status === 'encaisse' ? 'Payé' : l.status === 'confirme' ? 'Confirmé' : 'Estimé'}</Pill>
                <input className="field !w-28 !py-1.5 text-right tabular-nums" inputMode="decimal" defaultValue={l.amount} key={l.id + l.amount} aria-label={`Montant : ${l.label}`} onBlur={(e) => setAmount(l.id, e.target.value)} />
              </div>); })}
          </div>
          <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Suivi déclaratif <SimBadge /> : « Payé » signifie que vous le déclarez. Aucun paiement n’est effectué ni simulé, et aucune banque ou plateforme de paiement n’est connectée.</p>
        </div>
      </div>
    </Page>
  );
}

/* ---------- Scénarios ---------- */
const SCN_ICON: Record<string, typeof Clock> = { rain: CloudRain, clock: Clock, glass: GlassWater, car: Car };
export function ScenariosSheet() {
  const A = useApp.getState; const W = useW(); const data = useApp((s) => s.data); const st = useApp((s) => s.settings);
  const info = useMemo(() => {
    const wm = wedMoments(data.moments).filter((m) => m.ring !== 'finance' && m.ring !== 'memories' && m.start > (W?.date || 0) - 864e5 && m.start < (W?.date || 0) + 2 * 864e5);
    const last = data.moments['wm_bal'] || wm.filter((m) => m.ring === 'moments').sort((a, b) => b.end - a.end)[0];
    const conf = findConflicts(data, st, (W?.date || 0) - 864e5, (W?.date || 0) + 2 * 864e5).filter((c) => c.hard).length;
    const trav = wm.filter((m) => m.kind === 'travel').reduce((a, m) => a + (m.end - m.start), 0);
    return { last, conf, trav };
  }, [data, st, W]);
  if (!W) return <Page kicker="Mariage" title="Scénarios" onClose={() => A().setPanel(null)}><div className="card text-center py-12"><button className="btn-solid" onClick={() => A().setUniverse('wedding')}>Passer en mode Mariage</button></div></Page>;
  return (
    <Page title="Scénarios" kicker="Et si… ? Le moteur de causalité recalcule" wide onClose={() => A().setPanel(null)}>
      <div className="grid grid-cols-3 gap-3">
        <div className="card !p-4"><div className="lbl !mb-1">Fin du bal</div><div className="serif text-[1.8rem] leading-none tabular-nums">{info.last ? fmtTime(info.last.end, st.tz) : '—'}</div></div>
        <div className="card !p-4"><div className="lbl !mb-1">Trajets</div><div className="serif text-[1.8rem] leading-none tabular-nums">{Math.round(info.trav / 60000)} min</div></div>
        <div className="card !p-4"><div className="lbl !mb-1">Conflits</div><div className="serif text-[1.8rem] leading-none tabular-nums" style={{ color: info.conf ? '#f9a8d4' : '#86efac' }}>{info.conf}</div></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {W.scenarios.map((sc) => { const I = SCN_ICON[sc.icon] || Sparkles; return (
          <div key={sc.id} className="card space-y-4 flex flex-col">
            <div className="flex items-start gap-4"><span className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, #3b82f6 35%, transparent), color-mix(in srgb, #f472b6 30%, transparent))' }}><I size={26} /></span><div><h3 className="serif text-[1.3rem] leading-snug">{sc.name}</h3><p className="text-[1rem] mt-1" style={{ color: 'var(--dim)' }}>{sc.desc}</p></div></div>
            <button className="btn-solid mt-auto" onClick={() => A().applyScenario(sc.id)}>Simuler les conséquences</button>
          </div>); })}
      </div>
      <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Chaque scénario ouvre un aperçu : vous voyez ce qui bouge, ce qui est protégé (prestataires confirmés) et les conflits restants. Rien n’est appliqué avant validation, et tout reste annulable depuis l’historique.</p>
    </Page>
  );
}
