import { useMemo, useRef, useState } from 'react';
import { Camera, Check, CloudRain, Clock, Copy, GitBranch, MapPin, Music2, Plus, Trash2, Truck, UserPlus, Wallet, X, Link2, ArrowRight, Users, ShieldCheck, EyeOff } from 'lucide-react';
import type { PanelCtx } from './Preview';
import { useApp, wedDefaults } from '../lib/store';
import { budgetLines, budgetTotals, money } from '../lib/engine';
import { buildDraft, finishDraft, ROLES, toSnap, type Draft, type PData, type WhatIf } from '../lib/preview';
import { fmtTime, fromInput, toInput, dur } from '../lib/tz';
import { uploadFile } from '../lib/upload';
import { uid, type Data, type Finance, type Person, type Settings } from '../lib/types';
import supabase from '../lib/supabase';

const Sec = ({ children }: { children: React.ReactNode }) => <div className="card space-y-3">{children}</div>;
const Note = ({ children }: { children: React.ReactNode }) => <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{children}</p>;
const Lbl = ({ children }: { children: React.ReactNode }) => <span className="lbl">{children}</span>;

/* ---------------------------------------------------------------- Personnaliser */
const TABS = [['time', 'Horaire', Clock], ['place', 'Lieu', MapPin], ['music', 'Musique', Music2], ['photo', 'Photo', Camera], ['prov', 'Prestataire', Truck], ['guest', 'Invité', UserPlus], ['budget', 'Budget', Wallet], ['add', 'Nouveau moment', Plus]] as const;
export function EditPanel({ c, data, st, P }: { c: PanelCtx; data: Data; st: Settings; P: PData }) {
  const A = useApp.getState; const W = st.wedding; const tz = st.tz;
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('time');
  const prog = P.moments.filter((m) => (m.ring || 'moments') === 'moments');
  const [pick, setPick] = useState<string | null>(c.scene?.id ?? null);
  const sceneId = pick || c.scene?.id || prog[0]?.id || '';
  const m = data.moments[sceneId]; const view = P.moments.find((x) => x.id === sceneId);
  const [busy, setBusy] = useState(false); const mu = useRef<HTMLInputElement>(null); const ph = useRef<HTMLInputElement>(null);
  const [start, setStart] = useState(''); const [end, setEnd] = useState(''); const [sk, setSk] = useState('');
  if (sk !== sceneId && m) { setSk(sceneId); setStart(toInput(m.start, tz)); setEnd(toInput(m.end, tz)); }
  if (!W) return null;
  if (!m) return <div className="card"><p>{view ? 'Ce moment fait partie d’un brouillon « Et si… » : validez-le ou abandonnez-le d’abord.' : 'Aucune scène à modifier à cette heure.'}</p></div>;
  const upd = (patch: Parameters<ReturnType<typeof useApp.getState>['updateMoment']>[1], label?: string) => A().updateMoment(m.id, patch, label);
  const up = async (f: File, kind: 'audio' | 'image') => { setBusy(true); try { const r = await uploadFile(f, A().workspace); if (kind === 'audio') upd({ music: { title: m.music?.title || r.name.replace(/\.[^.]+$/, ''), url: r.url } }, `Musique : ${m.title}`); else upd({ media: [...m.media, { id: uid(), kind: 'photo', url: r.url, text: '', name: r.name, ts: Date.now() }], important: true }, `Photo : ${m.title}`); A().toast(kind === 'audio' ? 'Musique associée à la scène.' : 'Photographie associée.'); } catch (e) { A().toast((e as Error).message, { essential: true }); } finally { setBusy(false); } };
  const providers = Object.values(data.people).filter((p) => p.universe === 'wedding' && p.kind === 'provider');
  const [pv, setPv] = useState(''); const [slot, setSlot] = useState(true); const [np, setNp] = useState({ name: '', company: '', trade: '' });
  const [g, setG] = useState({ name: '', group: W.groups[0]?.id || '', email: '' });
  const [fin, setFin] = useState({ amount: '', cat: 'Divers & imprévus' });
  const [nm, setNm] = useState({ title: '', start: toInput(m.end, tz), min: '45', venue: m.venueId || '', dep: true });
  const lines = budgetLines(data); const tot = budgetTotals(lines, W.budget); const cats = [...new Set(lines.map((l) => l.cat))];
  const venues = W.venues;
  const attach = (pid: string) => {
    const pr = data.people[pid]; if (!pr) return;
    if (slot) { const id = A().createMoment({ ...wedDefaults(st), title: `${pr.trade || 'Prestataire'} — ${m.title}`, ring: 'providers', category: 'projet', color: pr.color, start: m.start, end: m.end, venueId: m.venueId, location: m.location, status: 'tentative', resources: [pid], participants: [{ personId: pid, perm: 'collab', rsvp: 'pending' }] }, `Prestataire : ${pr.company || pr.name}`); void id; }
    else upd({ participants: [...m.participants.filter((q) => q.personId !== pid), { personId: pid, perm: 'collab', rsvp: 'pending' }] }, `Prestataire : ${pr.company || pr.name}`);
    A().toast(`${pr.company || pr.name} ajouté·e : visible sur le cadran, la journée et Jour J · Live.`);
  };
  return (
    <>
      <label className="block"><Lbl>Scène à personnaliser</Lbl><select className="field" value={sceneId} onChange={(e) => setPick(e.target.value)} aria-label="Scène">{prog.map((x) => <option key={x.id} value={x.id}>{fmtTime(x.start, tz)} · {x.title}</option>)}</select></label>
      <div className="flex flex-wrap gap-1.5">{TABS.map(([id, l, I]) => <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className={`chip inline-flex items-center gap-1.5 ${tab === id ? 'chip-on' : ''}`}><I size={15} />{l}</button>)}</div>

      {tab === 'time' && <Sec>
        <label className="block"><Lbl>Titre</Lbl><input className="field" defaultValue={m.title} key={m.id + m.title} onBlur={(e) => e.target.value.trim() && e.target.value !== m.title && upd({ title: e.target.value.trim() })} /></label>
        <div className="grid grid-cols-1 gap-3"><label className="block"><Lbl>Début</Lbl><input type="datetime-local" className="field" style={{ colorScheme: 'dark' }} value={start} onChange={(e) => setStart(e.target.value)} /></label><label className="block"><Lbl>Fin</Lbl><input type="datetime-local" className="field" style={{ colorScheme: 'dark' }} value={end} onChange={(e) => setEnd(e.target.value)} /></label></div>
        <div className="flex flex-wrap gap-1.5">{[['−15 min', -15], ['+15 min', 15], ['+30 min', 30], ['+1 h', 60]].map(([l, v]) => <button key={l as string} className="chip" onClick={() => { const s2 = m.start + (v as number) * 60000; A().requestMove(m.id, undefined, s2, m.end + (v as number) * 60000); }}>{l}</button>)}</div>
        <button className="btn-solid w-full" onClick={() => { const s2 = fromInput(start, tz), e2 = fromInput(end, tz); if (s2 == null || e2 == null || e2 <= s2) { A().toast('La fin doit suivre le début.', { essential: true }); return; } A().requestMove(m.id, undefined, s2, e2); }}>Appliquer et voir les conséquences</button>
        <Note>Le moteur de causalité recalcule la suite et vous montre ce qui bouge avant toute modification. Les prestataires confirmés sont protégés.</Note>
      </Sec>}

      {tab === 'place' && <Sec>
        <label className="block"><Lbl>Lieu enregistré</Lbl><select className="field" value={m.venueId || ''} onChange={(e) => { const v = venues.find((x) => x.id === e.target.value); upd({ venueId: v?.id, location: v ? v.name : m.location }, `Lieu : ${m.title}`); }}><option value="">Aucun lieu</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
        {m.venueId && (() => { const v = venues.find((x) => x.id === m.venueId); return v ? <Note>{v.address} · capacité {v.capacity || '—'}</Note> : null; })()}
        <button className="btn-ghost w-full" onClick={() => { A().setFilm(false); A().setPanel('map'); }}>Ouvrir la carte et les lieux</button>
        <Note>Les trajets simulés ne sont pas recalculés ici : utilisez « Et si… → Changement de lieu » pour voir l’effet sur les trajets.</Note>
      </Sec>}

      {tab === 'music' && <Sec>
        <label className="block"><Lbl>Musique de cette scène</Lbl><input className="field" placeholder="Titre ou ambiance (ex. Clair de lune)" defaultValue={m.music?.title || ''} key={m.id + (m.music?.title || '')} onBlur={(e) => { const v = e.target.value.trim(); if (!v && !m.music?.url) { if (m.music) upd({ music: undefined }); } else if (v !== (m.music?.title || '')) upd({ music: { ...m.music, title: v || 'Musique' } }, `Musique : ${m.title}`); }} /></label>
        <div className="flex gap-2"><button className="btn-ghost flex-1" disabled={busy} onClick={() => mu.current?.click()}>{busy ? 'Envoi…' : m.music?.url ? 'Remplacer le fichier audio' : 'Ajouter un fichier audio'}</button>{m.music && <button className="btn-ghost" onClick={() => upd({ music: undefined }, `Musique retirée : ${m.title}`)} aria-label="Retirer la musique"><Trash2 size={16} /></button>}</div>
        <input ref={mu} type="file" hidden accept="audio/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void up(f, 'audio'); }} />
        {m.music?.url && <audio src={m.music.url} controls className="w-full" />}
        <Note>Le titre est une indication pour vos prestataires. Un fichier audio (3 Mo maximum) est lu pendant la scène si l’ambiance sonore est activée ; sans fichier, une ambiance est générée sur votre appareil.</Note>
      </Sec>}

      {tab === 'photo' && <Sec>
        <div className="grid grid-cols-2 gap-2">{m.media.filter((x) => x.kind === 'photo' && x.url).map((x) => <div key={x.id} className="relative"><img src={x.url} alt={x.text || 'Photographie'} className="rounded-2xl w-full aspect-[4/3] object-cover" /><button className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-black/60 flex items-center justify-center" onClick={() => upd({ media: m.media.filter((y) => y.id !== x.id) })} aria-label="Retirer"><X size={15} /></button></div>)}</div>
        <button className="btn-solid w-full" disabled={busy} onClick={() => ph.current?.click()}><Camera size={16} className="inline mr-2 -mt-0.5" />{busy ? 'Envoi…' : 'Associer une photographie'}</button>
        <input ref={ph} type="file" hidden accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void up(f, 'image'); }} />
        <Note>La photo apparaît dans la scène, dans la fiche du moment et dans la mémoire vivante. Fichier de 3 Mo maximum.</Note>
      </Sec>}

      {tab === 'prov' && <Sec>
        <div className="space-y-1.5"><Lbl>Déjà sur cette scène</Lbl>{P.moments.filter((x) => x.ring === 'providers' && x.start < m.end && x.end > m.start).flatMap((x) => x.participants.map((q) => q.personId)).filter((v, i, a) => a.indexOf(v) === i).map((id) => <div key={id} className="text-[0.98rem]">{data.people[id]?.company || data.people[id]?.name}</div>)}</div>
        <label className="block"><Lbl>Ajouter un prestataire existant</Lbl><select className="field" value={pv} onChange={(e) => setPv(e.target.value)}><option value="">Choisir…</option>{providers.map((p) => <option key={p.id} value={p.id}>{p.company} · {p.trade}</option>)}</select></label>
        <label className="flex items-center gap-2 text-[0.95rem]"><input type="checkbox" checked={slot} onChange={(e) => setSlot(e.target.checked)} />Créer son créneau d’intervention sur la scène</label>
        <button className="btn-solid w-full" disabled={!pv} onClick={() => attach(pv)}>Ajouter à la scène</button>
        <div className="border-t pt-3 space-y-2" style={{ borderColor: 'var(--glass-b)' }}><Lbl>Ou créer un nouveau prestataire</Lbl>
          <input className="field" placeholder="Nom du contact" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} /><div className="grid grid-cols-2 gap-2"><input className="field" placeholder="Entreprise" value={np.company} onChange={(e) => setNp({ ...np, company: e.target.value })} /><input className="field" placeholder="Métier" value={np.trade} onChange={(e) => setNp({ ...np, trade: e.target.value })} /></div>
          <button className="btn-ghost w-full" disabled={!np.name.trim() || !np.trade.trim()} onClick={() => { const id = uid(); const p: Person = { id, name: np.name.trim(), company: np.company.trim() || np.name.trim(), trade: np.trade.trim(), kind: 'provider', universe: 'wedding', color: '#d8b4fe', visible: true, rsvp: 'pending', role: `${np.trade.trim()} · ${np.company.trim() || np.name.trim()}` }; A().upsertPerson(p); setNp({ name: '', company: '', trade: '' }); setPv(id); A().toast('Prestataire créé. Ajoutez-le à la scène.'); }}>Créer le prestataire</button></div>
        <Note>Un nouveau créneau est contrôlé par le moteur : un prestataire déjà occupé déclenche un conflit.</Note>
      </Sec>}

      {tab === 'guest' && <Sec>
        <input className="field" placeholder="Prénom et nom" value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} />
        <select className="field" value={g.group} onChange={(e) => setG({ ...g, group: e.target.value })} aria-label="Groupe">{W.groups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <input className="field" type="email" placeholder="E-mail (facultatif, jamais utilisé pour envoyer)" value={g.email} onChange={(e) => setG({ ...g, email: e.target.value })} />
        <button className="btn-solid w-full" disabled={!g.name.trim()} onClick={() => { const gr = W.groups.find((x) => x.id === g.group); A().upsertPerson({ id: uid(), name: g.name.trim(), kind: 'guest', group: g.group, color: gr?.color || '#a5b4fc', universe: 'wedding', rsvp: 'pending', visible: true, role: gr?.name, email: g.email.trim() || undefined }); setG({ ...g, name: '', email: '' }); A().toast('Invité·e ajouté·e : aucune invitation n’est envoyée.'); }}>Inviter</button>
        <div className="space-y-1.5"><Lbl>Réponses en attente</Lbl>{P.people.filter((p) => p.rsvp === 'pending' && p.kind !== 'provider').slice(0, 6).map((p) => <div key={p.id} className="flex items-center gap-2 text-[0.96rem]"><span className="flex-1 truncate">{p.name}</span><button className="chip !py-1" onClick={() => A().upsertPerson({ ...data.people[p.id], rsvp: 'accepted' })}>Confirmé</button><button className="chip !py-1" onClick={() => A().upsertPerson({ ...data.people[p.id], rsvp: 'declined' })}>Décliné</button></div>)}</div>
        <Note>{P.people.filter((p) => ['guest', 'family', 'witness'].includes(p.kind || '') && p.rsvp !== 'declined').length} invités attendus sur {W.guestsTarget} prévus. Le comptage de chaque scène et la capacité des lieux se mettent à jour.</Note>
      </Sec>}

      {tab === 'budget' && <Sec>
        <div className="flex items-end justify-between"><div><div className="serif text-[1.8rem] leading-none tabular-nums">{money(tot.total)}</div><div className="text-[0.88rem]" style={{ color: tot.left < 0 ? '#f9a8d4' : 'var(--dim)' }}>{tot.left >= 0 ? `${money(tot.left)} de marge sur ${money(W.budget)}` : `${money(-tot.left)} de dépassement`}</div></div></div>
        <div className="h-2.5 rounded-full overflow-hidden flex" style={{ background: 'var(--glass-2)' }}><span style={{ width: `${Math.min(100, (tot.paid / Math.max(1, W.budget)) * 100)}%`, background: 'linear-gradient(90deg,#3b82f6,#7c5cff)' }} /><span style={{ width: `${Math.min(100, (tot.firm / Math.max(1, W.budget)) * 100)}%`, background: '#93c5fd' }} /><span style={{ width: `${Math.min(100, (tot.est / Math.max(1, W.budget)) * 100)}%`, background: '#fcd34d' }} /></div>
        <div className="border-t pt-3 space-y-2" style={{ borderColor: 'var(--glass-b)' }}><Lbl>« {m.title} »</Lbl>
          {m.finance ? <>
            <label className="block"><Lbl>Montant (€)</Lbl><input className="field" inputMode="decimal" defaultValue={m.finance.amount ?? ''} key={m.id + (m.finance.amount ?? '')} onBlur={(e) => { const n = parseFloat(e.target.value.replace(',', '.')); if (Number.isFinite(n) && n >= 0 && n !== m.finance!.amount) upd({ finance: { ...(m.finance as Finance), amount: n } }, `Budget : ${m.title}`); }} /></label>
            <div className="flex gap-1.5">{([['estime', 'Estimé'], ['confirme', 'Confirmé'], ['encaisse', 'Payé']] as const).map(([k, l]) => <button key={k} className={`chip flex-1 ${m.finance!.status === k ? 'chip-on' : ''}`} onClick={() => upd({ finance: { ...(m.finance as Finance), status: k } }, `Budget : ${m.title}`)}>{l}</button>)}</div>
            <button className="btn-ghost w-full" onClick={() => upd({ finance: null }, `Budget retiré : ${m.title}`)}>Retirer la dépense</button>
          </> : <>
            <input className="field" inputMode="decimal" placeholder="Montant de la dépense (€)" value={fin.amount} onChange={(e) => setFin({ ...fin, amount: e.target.value })} />
            <input className="field" list="bud-cats" value={fin.cat} onChange={(e) => setFin({ ...fin, cat: e.target.value })} aria-label="Poste" /><datalist id="bud-cats">{cats.map((x) => <option key={x} value={x} />)}</datalist>
            <button className="btn-solid w-full" onClick={() => { const n = parseFloat(fin.amount.replace(',', '.')); if (!Number.isFinite(n) || n < 0) { A().toast('Saisissez un montant valide.', { essential: true }); return; } upd({ finance: { kind: 'depense', amount: n, status: 'estime', cat: fin.cat.trim() || 'Divers' } }, `Budget : ${m.title}`); setFin({ ...fin, amount: '' }); }}>Ajouter une dépense estimée</button></>}</div>
        <Note>Suivi déclaratif : aucun paiement n’est effectué ni simulé. Le budget n’est jamais inclus dans une version partagée.</Note>
      </Sec>}

      {tab === 'add' && <Sec>
        <input className="field" placeholder="Titre du nouveau moment" value={nm.title} onChange={(e) => setNm({ ...nm, title: e.target.value })} />
        <div className="grid grid-cols-2 gap-2"><label className="block"><Lbl>Début</Lbl><input type="datetime-local" className="field" style={{ colorScheme: 'dark' }} value={nm.start} onChange={(e) => setNm({ ...nm, start: e.target.value })} /></label><label className="block"><Lbl>Durée (min)</Lbl><input className="field" inputMode="numeric" value={nm.min} onChange={(e) => setNm({ ...nm, min: e.target.value })} /></label></div>
        <select className="field" value={nm.venue} onChange={(e) => setNm({ ...nm, venue: e.target.value })} aria-label="Lieu"><option value="">Sans lieu</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
        <label className="flex items-center gap-2 text-[0.95rem]"><input type="checkbox" checked={nm.dep} onChange={(e) => setNm({ ...nm, dep: e.target.checked })} />Il dépend de « {m.title} » (lien de causalité)</label>
        <button className="btn-solid w-full" onClick={() => { const s2 = fromInput(nm.start, tz), d = parseInt(nm.min, 10); if (!nm.title.trim() || s2 == null || !(d > 0)) { A().toast('Titre, début et durée sont nécessaires.', { essential: true }); return; } const v = venues.find((x) => x.id === nm.venue); const id = A().createMoment({ ...wedDefaults(st), title: nm.title.trim(), start: s2, end: s2 + d * 60000, venueId: v?.id, location: v?.name || '', color: '#bae6fd' }, `Nouveau moment : ${nm.title.trim()}`); if (nm.dep) A().addLink(m.id, id, 0, false); setNm({ ...nm, title: '' }); A().toast('Moment ajouté : visible partout.'); c.jump(s2); }}><Plus size={16} className="inline mr-2 -mt-0.5" />Ajouter au programme</button>
      </Sec>}
    </>
  );
}

/* ---------------------------------------------------------------- Et si… */
const KINDS = [['rain', 'Pluie', CloudRain], ['delay', 'Retard', Clock], ['venue', 'Autre lieu', MapPin], ['late', 'Arrivée tardive', Truck], ['cancel', 'Annulation', X], ['swap', 'Autre prestataire', Users], ['reschedule', 'Horaires', GitBranch], ['traffic', 'Trafic', Truck]] as const;
type K = (typeof KINDS)[number][0];
export function WhatIfPanel({ c, data, st, P, drafts, setDrafts, activeId, setActive, validate }: { c: PanelCtx; data: Data; st: Settings; P: PData; drafts: Draft[]; setDrafts: (d: Draft[]) => void; activeId: string | null; setActive: (id: string | null) => void; validate: (d: Draft) => void }) {
  const A = useApp.getState; const W = st.wedding; const tz = st.tz; const T = (x: number) => fmtTime(x, tz, st.hour12);
  const prog = P.moments.filter((m) => (m.ring || 'moments') === 'moments');
  const provs = Object.values(data.people).filter((p) => p.universe === 'wedding' && p.kind === 'provider');
  const [k, setK] = useState<K>('rain'); const [mid, setMid] = useState(c.scene?.id || prog[0]?.id || ''); const [venue, setVenue] = useState(W?.venues.find((v) => v.id === 'v_salle')?.id || W?.venues[0]?.id || '');
  const [min, setMin] = useState('30'); const [mode, setMode] = useState<'prolong' | 'shift'>('shift'); const [pid, setPid] = useState(provs[0]?.id || ''); const [to, setTo] = useState(provs[1]?.id || ''); const [storm, setStorm] = useState(false);
  const [ns, setNs] = useState(''); const [dm, setDm] = useState('60'); const [fac, setFac] = useState(1.6); const [open, setOpen] = useState<string | null>(null);
  const cur = data.moments[mid];
  if (!W) return null;
  const run = (w: WhatIf) => { const b = buildDraft(w, data, st); const d = finishDraft(w, b, data, st, P); if (!d) { A().toast('Ce scénario ne change rien à votre programme, ou il manque des informations.', { essential: true }); return; } setDrafts([d, ...drafts]); setActive(d.id); A().toast('Brouillon créé : rien n’est enregistré.'); c.close(); };
  const go = () => {
    const n = Math.max(0, parseInt(min, 10) || 0);
    if (k === 'rain') run({ kind: 'rain', momentId: mid, venueId: venue || undefined, delay: n, storm });
    else if (k === 'delay') run({ kind: 'delay', momentId: mid, minutes: n || 10, mode });
    else if (k === 'venue') run({ kind: 'venue', momentId: mid, venueId: venue });
    else if (k === 'late') run({ kind: 'late', providerId: pid, minutes: n || 30 });
    else if (k === 'cancel') run({ kind: 'cancel', momentId: mid });
    else if (k === 'swap') run({ kind: 'swap', fromId: pid, toId: to });
    else if (k === 'reschedule') { const s2 = fromInput(ns || toInput(cur?.start || Date.now(), tz), tz); if (s2 == null) return; run({ kind: 'reschedule', momentId: mid, start: s2, durMin: Math.max(5, parseInt(dm, 10) || 60) }); }
    else run({ kind: 'traffic', factor: fac });
  };
  const presets = W.scenarios.map((sc) => { const op = sc.ops[0]; const w: WhatIf | null = sc.traffic ? { kind: 'traffic', factor: sc.traffic } : op ? (op.venue ? { kind: 'rain', momentId: op.moment, venueId: op.venue, delay: op.shiftMin || 0 } : op.durDeltaMin ? { kind: 'delay', momentId: op.moment, minutes: op.durDeltaMin, mode: 'prolong' } : { kind: 'delay', momentId: op.moment, minutes: op.shiftMin || 0, mode: 'shift' }) : null; return { sc, w }; });
  const needMoment = ['rain', 'delay', 'venue', 'cancel', 'reschedule'].includes(k);
  return (
    <>
      <div className="rounded-2xl px-4 py-3 flex gap-3 items-start" style={{ background: 'color-mix(in srgb, #fbbf24 14%, transparent)' }}><ShieldCheck size={20} className="shrink-0 mt-0.5" style={{ color: '#fcd34d' }} /><p className="text-[0.92rem] leading-snug">Un brouillon ne modifie rien tant que vous ne le validez pas. Aucune simulation ne déclenche de réservation, de paiement, de notification réelle ni de modification contractuelle.</p></div>
      {presets.length > 0 && <div className="space-y-1.5"><Lbl>Scénarios enregistrés</Lbl><div className="flex flex-wrap gap-1.5">{presets.filter((x) => x.w).map(({ sc, w }) => <button key={sc.id} className="chip !text-[0.85rem]" onClick={() => run(w as WhatIf)}>{sc.name.length > 38 ? `${sc.name.slice(0, 37)}…` : sc.name}</button>)}</div></div>}
      <div className="flex flex-wrap gap-1.5">{KINDS.map(([id, l, I]) => <button key={id} className={`chip inline-flex items-center gap-1.5 ${k === id ? 'chip-on' : ''}`} onClick={() => setK(id)} aria-pressed={k === id}><I size={15} />{l}</button>)}</div>
      <Sec>
        {needMoment && <label className="block"><Lbl>Moment concerné</Lbl><select className="field" value={mid} onChange={(e) => setMid(e.target.value)}>{prog.map((x) => <option key={x.id} value={x.id}>{T(x.start)} · {x.title}</option>)}</select></label>}
        {(k === 'rain' || k === 'venue') && <label className="block"><Lbl>{k === 'rain' ? 'Lieu de repli' : 'Nouveau lieu'}</Lbl><select className="field" value={venue} onChange={(e) => setVenue(e.target.value)}>{k === 'rain' && <option value="">Pas de changement de lieu</option>}{W.venues.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.capacity || '—'} pers.</option>)}</select></label>}
        {k === 'rain' && <label className="flex items-center gap-2 text-[0.95rem]"><input type="checkbox" checked={storm} onChange={(e) => setStorm(e.target.checked)} />Orage (plutôt que pluie)</label>}
        {(k === 'rain' || k === 'delay' || k === 'late') && <label className="block"><Lbl>{k === 'rain' ? 'Réinstallation (min)' : 'Minutes'}</Lbl><input className="field" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} /></label>}
        {k === 'delay' && <div className="flex gap-1.5">{([['shift', 'Décaler le début'], ['prolong', 'Prolonger la fin']] as const).map(([id, l]) => <button key={id} className={`chip flex-1 ${mode === id ? 'chip-on' : ''}`} onClick={() => setMode(id)}>{l}</button>)}</div>}
        {(k === 'late' || k === 'swap') && <label className="block"><Lbl>{k === 'swap' ? 'Prestataire remplacé' : 'Prestataire en retard'}</Lbl><select className="field" value={pid} onChange={(e) => setPid(e.target.value)}>{provs.map((p) => <option key={p.id} value={p.id}>{p.company} · {p.trade}</option>)}</select></label>}
        {k === 'swap' && <label className="block"><Lbl>Remplacé par</Lbl><select className="field" value={to} onChange={(e) => setTo(e.target.value)}>{provs.filter((p) => p.id !== pid).map((p) => <option key={p.id} value={p.id}>{p.company} · {p.trade}</option>)}</select></label>}
        {k === 'reschedule' && <div className="grid grid-cols-2 gap-2"><label className="block"><Lbl>Nouveau début</Lbl><input type="datetime-local" className="field" style={{ colorScheme: 'dark' }} value={ns || (cur ? toInput(cur.start, tz) : '')} onChange={(e) => setNs(e.target.value)} /></label><label className="block"><Lbl>Durée (min)</Lbl><input className="field" inputMode="numeric" value={dm} onChange={(e) => setDm(e.target.value)} /></label></div>}
        {k === 'traffic' && <div className="flex gap-1.5">{([[0.85, 'Fluide'], [1, 'Normal'], [1.6, 'Dense']] as const).map(([v, l]) => <button key={l} className={`chip flex-1 ${fac === v ? 'chip-on' : ''}`} onClick={() => setFac(v)}>{l}</button>)}</div>}
        <button className="btn-solid w-full !py-3.5" onClick={go}>Créer le brouillon et le regarder</button>
        {k === 'cancel' && <Note>L’annulation montre les moments qui en dépendent : le moteur ne les supprime pas.</Note>}
        {k === 'late' && <Note>Les dépendances renseignées (installation avant la cérémonie, par exemple) sont recalculées.</Note>}
      </Sec>

      <div className="space-y-2"><Lbl>Vos brouillons ({drafts.length})</Lbl>{drafts.length === 0 && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Aucun brouillon. Créez-en un ci-dessus : la lecture montrera cette version alternative.</p>}
        {drafts.map((d) => { const on = activeId === d.id; const n = d.plan.changes.filter((x) => x.checked && !x.locked).length; const prot = d.plan.changes.filter((x) => x.locked).length;
          return (
            <div key={d.id} className="card !p-4 space-y-2.5" style={on ? { boxShadow: 'inset 0 0 0 2px #fbbf24' } : undefined}>
              <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><div className="text-[1.02rem] font-semibold leading-snug">{d.name}</div><div className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>{n} moment{n > 1 ? 's' : ''} modifié{n > 1 ? 's' : ''}{prot ? ` · ${prot} protégé${prot > 1 ? 's' : ''}` : ''} · conflits {d.before} <ArrowRight size={11} className="inline -mt-0.5" /> <b style={{ color: d.after > d.before ? '#f9a8d4' : d.after < d.before ? '#86efac' : undefined }}>{d.after}</b></div></div><button className="opacity-60 hover:opacity-100" onClick={() => { setDrafts(drafts.filter((x) => x.id !== d.id)); if (on) setActive(null); }} aria-label="Supprimer le brouillon"><Trash2 size={17} /></button></div>
              <div className="flex gap-2"><button className={on ? 'btn-solid flex-1' : 'btn-ghost flex-1'} onClick={() => { setActive(on ? null : d.id); if (!on) c.close(); }}>{on ? 'Masquer' : 'Regarder'}</button><button className="btn-ghost" onClick={() => setOpen(open === d.id ? null : d.id)}>Détails</button><button className="btn-ghost" onClick={() => validate(d)}><Check size={16} className="inline mr-1 -mt-0.5" />Valider</button></div>
              {open === d.id && <div className="space-y-1.5 pt-1">{d.plan.changes.map((ch, i) => { const a = ch.before, b = ch.after; const t = (b || a)?.title; return <div key={i} className="text-[0.9rem] leading-snug"><b>{t}</b>{ch.locked ? <span style={{ color: '#fcd34d' }}> · protégé (non modifié)</span> : a && b ? <span style={{ color: 'var(--dim)' }}> : {T(a.start)}–{T(a.end)} → {T(b.start)}–{T(b.end)}{a.venueId !== b.venueId ? ` · lieu ${W.venues.find((v) => v.id === b.venueId)?.name || ''}` : ''}{a.participants.map((q) => q.personId).join() !== b.participants.map((q) => q.personId).join() ? ' · prestataire changé' : ''}</span> : <span style={{ color: 'var(--dim)' }}> : {b ? 'ajouté' : 'annulé'}</span>}</div>; })}{d.notes.map((x, i) => <p key={i} className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>· {x}</p>)}{d.wx && <p className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>· Météo simulée : {d.wx === 'storm' ? 'orage' : 'pluie'}.</p>}<p className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Brouillon basé sur l’état de {T(d.at)} : valider l’applique à votre programme actuel.</p></div>}
            </div>); })}</div>
    </>
  );
}

/* ---------------------------------------------------------------- Partage */
async function post(body: unknown) {
  const tk = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  const r = await fetch('/api/preview', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: `Bearer ${tk}` } : {}) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`); return j as { code?: string };
}
export function SharePanel({ P, st }: { P: PData; st: Settings }) {
  const A = useApp.getState; const W = st.wedding; const [busy, setBusy] = useState(false); const share = W?.previewShare;
  const link = share ? `${location.origin}/?p=${share.code}` : '';
  const set = (v: { code: string; at: number } | undefined) => W && A().setSettings({ wedding: { ...W, previewShare: v } });
  const publish = async () => { setBusy(true); try { const r = await post({ action: 'publish', workspace: A().workspace, code: share?.code, snapshot: toSnap(P) }); set({ code: r.code as string, at: Date.now() }); A().toast(share ? 'Version partagée mise à jour.' : 'Lien privé créé.', { essential: true }); } catch (e) { A().toast((e as Error).message, { essential: true }); } finally { setBusy(false); } };
  const revoke = async () => { if (!share) return; setBusy(true); try { await post({ action: 'revoke', workspace: A().workspace, code: share.code }); set(undefined); A().toast('Lien révoqué : il ne fonctionne plus.', { essential: true }); } catch (e) { A().toast((e as Error).message, { essential: true }); } finally { setBusy(false); } };
  const copy = () => navigator.clipboard?.writeText(link).then(() => A().toast('Lien copié.'), () => A().toast('Copie impossible : sélectionnez le lien.'));
  return (
    <>
      <p className="text-[1rem]" style={{ color: 'var(--dim)' }}>Les personnes qui ont le lien revivent la journée en lecture seule, avec le choix de leur point de vue ({ROLES.slice(1).map((r) => r.label.replace(/^Un(e)? /, '').toLowerCase()).join(', ')}).</p>
      <div className="card space-y-2"><div className="lbl flex items-center gap-2"><ShieldCheck size={15} />Inclus</div>{['Prénoms, date, lieux et horaires du jour J', 'Programme, prestataires (noms d’entreprise et métier), trajets simulés', 'Portraits, titres des musiques et photos associées aux scènes', 'Invités : prénom et initiale du nom'].map((x) => <div key={x} className="flex gap-2 text-[0.96rem]"><Check size={16} className="shrink-0 mt-0.5" style={{ color: '#86efac' }} />{x}</div>)}</div>
      <div className="card space-y-2"><div className="lbl flex items-center gap-2"><EyeOff size={15} />Jamais partagé</div>{['Budget, montants, devis, factures et contrats', 'Téléphones, e-mails et coordonnées', 'Notes internes, tâches, réponses et régimes des invités', 'Brouillons « Et si… » : seule la version enregistrée est partagée'].map((x) => <div key={x} className="flex gap-2 text-[0.96rem]"><X size={16} className="shrink-0 mt-0.5" style={{ color: '#fcd34d' }} />{x}</div>)}</div>
      {share ? <div className="card space-y-3">
        <div className="lbl flex items-center gap-2"><Link2 size={15} />Votre lien privé</div>
        <div className="flex gap-2"><input readOnly className="field text-[0.9rem]" value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Lien de partage" /><button className="btn-solid !px-4" onClick={copy} aria-label="Copier le lien"><Copy size={17} /></button></div>
        <Note>Toute personne qui possède ce lien peut regarder. Mis à jour le {new Date(share.at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}.</Note>
        <div className="grid grid-cols-2 gap-2"><button className="btn-solid" disabled={busy} onClick={() => void publish()}>{busy ? '…' : 'Mettre à jour'}</button><button className="btn-ghost" disabled={busy} onClick={() => void revoke()} style={{ color: '#f9a8d4' }}>Révoquer le lien</button></div>
      </div> : <button className="btn-solid w-full !py-3.5" disabled={busy} onClick={() => void publish()}>{busy ? 'Création…' : 'Créer un lien privé'}</button>}
      {P.demo && <Note>Mariage fictif : la version partagée est marquée « démonstration ».</Note>}
    </>
  );
}
void useMemo; void dur;
