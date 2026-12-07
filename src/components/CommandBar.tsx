import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarPlus, CornerDownLeft, Search, Sparkles, Trash2, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { EXAMPLES, interpret, type Draft, type Intent } from '../lib/nlp';
import { fmtShort, fmtTime, fromInput, toInput, dur } from '../lib/tz';
import { describeRecurrence } from '../lib/recurrence';
import { newMoment, type Moment } from '../lib/types';
import { wedDefaults } from '../lib/store';
import { findConflicts } from '../lib/engine';

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function CommandBar() {
  const A = useApp.getState;
  const data = useApp((s) => s.data), st = useApp((s) => s.settings);
  const [text, setText] = useState(useApp.getState().cmd);
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); A().setCmd(''); }, [A]);
  const intent = useMemo<Intent | null>(() => interpret(text, data, st), [text, data, st]);
  const key = intent?.type === 'create' ? JSON.stringify(intent.drafts) : '';
  useEffect(() => { setDrafts(intent?.type === 'create' ? intent.drafts : null); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const results = useMemo(() => {
    const q = fold(text).split(/\s+/).filter((w) => w.length > 1);
    if (!q.length) return { moments: [] as Moment[], people: [] };
    const hay = (m: Moment) => fold([m.title, m.description, m.location, m.project, m.tags.join(' '), m.tasks.map((t) => t.text).join(' '), m.docs.map((d) => d.name).join(' '), m.media.map((x) => x.text).join(' '), m.messages.map((x) => x.text).join(' '), m.participants.map((p) => data.people[p.personId]?.name).join(' ')].join(' '));
    const now = Date.now();
    const moments = Object.values(data.moments).filter((m) => m.owner === 'me' && (m.universe || 'life') === (st.universe || 'life') && q.every((w) => hay(m).includes(w))).sort((a, b) => Math.abs(a.start - now) - Math.abs(b.start - now)).slice(0, 7);
    const people = Object.values(data.people).filter((p) => (p.universe || 'life') === (st.universe || 'life') && q.every((w) => fold(p.name + ' ' + (p.role || '')).includes(w))).slice(0, 4);
    return { moments, people };
  }, [text, data]);

  const actions = useMemo(() => {
    const list = [
      ...(st.universe === 'wedding' ? [{ k: 'Jour J · Live · pilotage en direct', f: () => A().setHorsLoge(true) }] : []), { k: 'Réglages · langue · fuseau · calendriers · intégrations', f: () => A().openSettings() }, { k: 'Ciel & temps · météo · phases du jour', f: () => A().setPanel('sky') }, { k: 'Salon · votre monde · affiche · compte à rebours · mini-site', f: () => A().openDream('lobby') }, { k: 'Imaginez votre mariage · créer mon univers', f: () => A().setDreamCreate(true) }, ...(st.wedding ? [{ k: 'Bande-annonce · votre mariage en chapitres', f: () => A().setTrailer(true) }, { k: 'Compte à rebours · jours avant le mariage', f: () => A().openDream('countdown') }, { k: 'Affiche du mariage · exporter', f: () => A().openDream('poster') }, { k: 'Mini-site des mariés · partager', f: () => A().openDream('minisite') }] : []), ...(st.universe === 'wedding' ? [{ k: 'Soundtrack · musique du mariage · playlist · artistes', f: () => A().setPanel('soundtrack') }, { k: 'Mode LIVE · DJ et musiciens', f: () => A().setSoundLive(true, null) }] : []), { k: 'Intégrations · Stripe · Google Agenda · WhatsApp · e-mail', f: () => A().openSettings('integrations') }, { k: 'Anneaux · personnaliser le cadran', f: () => A().setPanel('rings') },
      { k: 'Journal des modifications · historique', f: () => A().setPanel('journal') }, { k: 'Conflits · analyser', f: () => A().setPanel('conflicts') }, { k: 'Mémoire vivante · souvenirs', f: () => A().setPanel('memory') },
      { k: 'Aujourd’hui · maintenant', f: () => A().goNow() }, { k: 'Annuler la dernière modification', f: () => A().undo() }, { k: 'Plein écran · œuvre', f: () => A().setArt(true) },
      { k: 'Vivre notre mariage · aperçu cinématographique · preview', f: () => A().setFilm(true) },
      ...(st.universe === 'wedding' ? [{ k: 'Personnes · invités et prestataires', f: () => A().setPanel('people') }, { k: 'Carte et lieux', f: () => A().setPanel('map') }, { k: 'Budget du mariage', f: () => A().setPanel('budget') }, { k: 'Scénarios · et si ?', f: () => A().setPanel('scenarios') }] : []),
    ];
    const q = fold(text).trim(); return q.length > 1 ? list.filter((a) => fold(a.k).includes(q)) : [];
  }, [text, A]);

  const close = () => A().setPanel(null);
  const validateCreate = () => {
    if (!drafts?.length) return;
    const changes: import('../lib/types').Change[] = []; const newLinks: import('../lib/types').NewLink[] = [];
    for (const d of drafts) {
      if (!d.title.trim()) { A().toast('Le titre ne peut pas être vide.', { essential: true }); return; }
      if (d.end <= d.start) { A().toast('La fin doit suivre le début.', { essential: true }); return; }
      const m = newMoment({ title: d.title.trim(), start: d.start, end: d.end, category: d.category, kind: d.kind, recurrence: d.recurrence || null, ...wedDefaults(st) });
      changes.push({ id: m.id, before: null, after: m, tag: 'primary', reason: 'Nouveau moment', checked: true });
      if (d.link) newLinks.push(d.link.dir === 'before' ? { from: m.id, to: d.link.id, minGap: 0, tight: d.kind === 'travel' } : { from: d.link.id, to: m.id, minGap: 0, tight: false });
    }
    A().setProposal({ title: 'Créer', changes, newLinks, notes: [], confirmPeople: [] }, `Créer « ${drafts[0].title} »`);
    A().applyProposal();
    const first = changes[0].after as Moment;
    A().reveal(first.id);
    const c = findConflicts(A().data, A().settings, first.start - 864e5, first.end + 864e5).filter((x) => x.hard && (x.a.startsWith(first.id) || (x.b || '').startsWith(first.id)));
    if (c.length) A().toast(`Attention : ${c[0].message}`, { essential: true, action: { label: 'Examiner', run: () => A().setPanel('conflicts') } });
  };
  const edit = () => { if (!drafts?.length) return; const d = drafts[0]; A().openDraft(d.start, d.end, { title: d.title, category: d.category, kind: d.kind, recurrence: d.recurrence || null }); };
  const run = () => {
    if (!intent) { if (results.moments[0]) { A().reveal(results.moments[0].id); } return; }
    if (intent.type === 'create') validateCreate();
    else if (intent.type === 'move') { A().requestMove(intent.id, intent.occ, intent.start, intent.end, 'Simulation : ' + intent.summary); close(); }
    else if (intent.type === 'delete') { A().deleteMoment(intent.id, intent.occ); close(); }
    else if (intent.type === 'goto') { useApp.setState({ focus: intent.ts, follow: false, zoomTarget: intent.scale, panel: null }); }
    else if (intent.type === 'mode') { const m = intent.mode; if (m === 'horsloge') { if (st.universe === 'wedding') A().setHorsLoge(true); else A().toast('Le mode Jour J · Live est réservé au mariage.'); } else if (m === 'now') { A().goNow(); close(); } else A().setPanel(m === 'settings' ? 'settings' : m); }
  };
  const upd = (i: number, p: Partial<Draft>) => setDrafts((ds) => (ds ? ds.map((d, k) => (k === i ? { ...d, ...p } : d)) : ds));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="page fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[8vh] sm:pt-[12vh]" style={{ background: 'color-mix(in srgb, var(--bg) 72%, transparent)', backdropFilter: 'blur(14px)' }} onMouseDown={(e) => e.target === e.currentTarget && close()} role="dialog" aria-label="Commande universelle">
      <motion.div initial={{ y: -20, scale: 0.97 }} animate={{ y: 0, scale: 1 }} className="w-full max-w-2xl glass-strong rounded-3xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 px-5 py-4 border-b" style={{ borderColor: 'var(--faint)' }}>
          <Search size={16} style={{ color: 'var(--dim)' }} />
          <input ref={ref} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') run(); if (e.key === 'Escape') close(); }} placeholder="Dites ou cherchez quelque chose…" className="flex-1 bg-transparent text-[1.2rem] serif" style={{ outline: "none" }} aria-label="Commande en langage naturel ou recherche" />
          <button onClick={close} className="btn-ghost" aria-label="Fermer"><X size={14} /></button>
        </div>
        <div className="max-h-[62vh] overflow-y-auto p-3 space-y-3">
          {intent && (
            <div className="rounded-2xl border p-3 space-y-2.5" style={{ borderColor: 'var(--glow)' }}>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[.25em]" style={{ color: 'var(--glow)' }}><Sparkles size={12} />Proposition · à valider</div>
              <div className="text-sm">{intent.summary}</div>
              {intent.type === 'create' && drafts?.map((d, i) => (
                <div key={i} className="space-y-2">
                  <input className="field" value={d.title} onChange={(e) => upd(i, { title: e.target.value })} aria-label="Titre" />
                  <div className="flex gap-2">
                    <input type="datetime-local" className="field tabular-nums" style={{ colorScheme: 'dark' }} value={toInput(d.start, st.tz)} onChange={(e) => { const t = fromInput(e.target.value, st.tz); if (t != null) upd(i, { start: t, end: t + (d.end - d.start) }); }} aria-label="Début" />
                    <input className="field !w-24" inputMode="numeric" value={Math.round((d.end - d.start) / 60000)} onChange={(e) => { const n = parseInt(e.target.value, 10); if (n > 0) upd(i, { end: d.start + n * 60000 }); }} aria-label="Durée en minutes" />
                    <span className="self-center text-xs" style={{ color: 'var(--dim)' }}>min</span>
                  </div>
                  <div className="text-[11px] flex flex-wrap gap-x-3 gap-y-1" style={{ color: 'var(--dim)' }}>
                    <span>{fmtShort(d.start, st.tz)} · {fmtTime(d.start, st.tz, st.hour12)} → {fmtTime(d.end, st.tz, st.hour12)} ({dur(d.end - d.start)})</span>
                    {d.recurrence && <span style={{ color: 'var(--glow)' }}>↻ {describeRecurrence(d.recurrence)}</span>}
                    {d.link && <span style={{ color: 'var(--glow)' }}>⛓ {d.link.dir === 'before' ? 'précède' : 'suit'} « {d.link.title} »</span>}
                  </div>
                </div>
              ))}
              {intent.type === 'move' && <div className="text-xs tabular-nums" style={{ color: 'var(--dim)' }}>Nouvel horaire : {fmtShort(intent.start, st.tz)} · {fmtTime(intent.start, st.tz, st.hour12)} → {fmtTime(intent.end, st.tz, st.hour12)}. Un aperçu des conséquences s'ouvrira avant toute modification.</div>}
              {'notes' in intent && intent.notes.map((n, i) => <div key={i} className="text-[11px]" style={{ color: 'var(--dim)' }}>· {n}</div>)}
              <div className="flex gap-2">
                {intent.type === 'create' && <button className="btn-ghost flex-1" onClick={edit}>Modifier en détail</button>}
                <button className="btn-solid flex-[2]" onClick={run}>{intent.type === 'create' ? 'Valider' : intent.type === 'move' ? 'Voir les conséquences' : intent.type === 'delete' ? <><Trash2 size={13} className="inline mr-1 -mt-0.5" />Supprimer</> : 'Ouvrir'} <CornerDownLeft size={12} className="inline ml-1 -mt-0.5 opacity-60" /></button>
              </div>
            </div>
          )}

          {!text && (
            <div className="space-y-2">
              <button className="w-full text-left rounded-2xl border px-4 py-3 flex items-center gap-3 hover:bg-white/5" style={{ borderColor: 'var(--faint)' }} onClick={() => { const n = Math.ceil(Date.now() / 3600000) * 3600000; A().openDraft(n, n + 3600000); }}><CalendarPlus size={16} style={{ color: 'var(--glow)' }} /><span className="text-sm">Créer un moment avec le formulaire</span></button>
              <div className="text-[10px] uppercase tracking-[.25em] px-1 pt-2" style={{ color: 'var(--dim)' }}>Essayez en langage naturel</div>
              {EXAMPLES.map((e) => <button key={e} onClick={() => setText(e)} className="w-full text-left px-4 py-2.5 rounded-xl text-sm serif italic hover:bg-white/5 transition" style={{ color: 'var(--fg)' }}>« {e} »</button>)}
              <p className="text-[11px] px-1" style={{ color: 'var(--dim)' }}>Interprétation locale, sans service externe : chaque proposition reste modifiable avant validation.</p>
            </div>
          )}

          {results.moments.length > 0 && <Section title="Moments">{results.moments.map((m) => (
            <button key={m.id} onClick={() => A().reveal(m.id)} className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/5 flex items-center gap-3">
              <span className="w-1 h-7 rounded-full" style={{ background: m.color || st.categories[m.category].color }} />
              <span className="min-w-0"><span className="block text-sm truncate">{m.title}</span><span className="block text-[11px] tabular-nums" style={{ color: 'var(--dim)' }}>{fmtShort(m.start, st.tz)} · {fmtTime(m.start, st.tz, st.hour12)}{m.location ? ` · ${m.location}` : ''}</span></span>
            </button>))}</Section>}
          {results.people.length > 0 && <Section title="Personnes">{results.people.map((p) => <button key={p.id} onClick={() => { if (p.universe === 'wedding') A().openProfile(p.id); else { A().setPanel('rings'); A().setSelRing('people'); A().setCommon([p.id]); } }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/5 flex items-center gap-3"><span className="w-6 h-6 rounded-full flex items-center justify-center text-[11px]" style={{ background: p.color, color: '#111' }}>{p.name[0]}</span><span className="text-sm">{p.name}<span className="text-[11px] ml-2" style={{ color: 'var(--dim)' }}>{p.role}</span></span></button>)}</Section>}
          {actions.length > 0 && <Section title="Actions">{actions.map((a) => <button key={a.k} onClick={() => { close(); a.f(); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/5 text-sm">{a.k}</button>)}</Section>}
          {text && !intent && !results.moments.length && !results.people.length && !actions.length && <p className="text-sm text-center py-6" style={{ color: 'var(--dim)' }}>Aucun résultat. Essayez « rendez-vous demain à 10h ».</p>}
        </div>
      </motion.div>
    </motion.div>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><div className="text-[10px] uppercase tracking-[.25em] px-1 pb-1" style={{ color: 'var(--dim)' }}>{title}</div>{children}</div>;
}
