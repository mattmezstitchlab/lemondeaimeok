import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, ImagePlus, RefreshCw, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useApp } from '../lib/store';
import { LIGHT, PhotoPicker, photoPool, useDream, siteUrl } from './DreamCommon';
import { SiteView } from './MiniSiteViewer';
import { buildSite, DEFAULT_SECTIONS } from '../lib/dream';
import { uploadFile } from '../lib/upload';
import supabase from '../lib/supabase';
import { dayStart, fmtShort, fmtTime } from '../lib/tz';
import { uid, type MiniSite, type Person, type SiteMode, type SiteSection } from '../lib/types';

interface Rsvp { id: string; name: string; attending: 'yes' | 'no' | 'maybe'; guests: number; diet: string; message: string; showMsg: boolean; applied: boolean; at: number }
async function api(body: Record<string, unknown>) {
  const tk = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  const r = await fetch('/api/minisite', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: `Bearer ${tk}` } : {}) }, body: JSON.stringify({ workspace: useApp.getState().workspace, ...body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`); return j;
}
const MODES: { id: SiteMode; label: string; desc: string }[] = [
  { id: 'private', label: 'Privé', desc: 'Personne ne peut ouvrir le lien : vous préparez en toute discrétion.' },
  { id: 'guest', label: 'Sur invitation', desc: 'Le lien demande un code d’accès que vous donnez à vos proches.' },
  { id: 'public', label: 'Public', desc: 'Toute personne qui a le lien peut le consulter (jamais référencé par les moteurs de recherche).' },
];
const SECS: { id: SiteSection; label: string; hint: string }[] = [
  { id: 'poster', label: 'Faire-part', hint: 'L’invitation, dans la deuxième section.' }, { id: 'couple', label: 'Présentation du couple', hint: 'Portraits et texte de votre choix.' }, { id: 'countdown', label: 'Compte à rebours', hint: 'Avec vos étapes qui ont une photo ou un message.' },
  { id: 'program', label: 'Programme', hint: 'Seulement les moments que vous cochez.' }, { id: 'info', label: 'Informations pratiques', hint: 'Accès, hébergement, dress code…' }, { id: 'venues', label: 'Lieux', hint: 'Seulement les lieux cochés ; jamais un domicile.' },
  { id: 'rsvp', label: 'Réponse à l’invitation', hint: 'Les réponses arrivent ici, dans votre salon.' }, { id: 'photos', label: 'Photographies', hint: 'Seulement celles que vous choisissez.' }, { id: 'music', label: 'Musiques', hint: 'Les morceaux cochés, avec leur lecteur officiel.' }, { id: 'messages', label: 'Messages', hint: 'Les mots d’invités que vous choisissez d’afficher.' },
];
const Chk = ({ on, onChange, children }: { on: boolean; onChange: (b: boolean) => void; children: React.ReactNode }) => <label className="flex items-start gap-3 py-2 cursor-pointer text-[1rem]"><input type="checkbox" className="mt-1.5 w-4 h-4" checked={on} onChange={(e) => onChange(e.target.checked)} /><span className="min-w-0">{children}</span></label>;

export default function DreamSite() {
  const A = useApp.getState; const { st, data, W, dream } = useDream(); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [rsvps, setRsvps] = useState<Rsvp[] | null>(null); const [prev, setPrev] = useState(false); const [pinV, setPinV] = useState(dream?.mini.pin || ''); const up = useRef<HTMLInputElement>(null);
  const mini: MiniSite | undefined = dream?.mini; const code = mini?.code;
  const set = (patch: Partial<MiniSite>) => { if (dream) A().updateDream({ mini: { ...dream.mini, ...patch } }); };
  const d0 = W ? dayStart(W.date, st.tz) : 0;
  const prog = useMemo(() => Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me' && (m.ring || 'moments') === 'moments' && m.start >= d0 - 2 * 36e5 && m.start < d0 + 36 * 36e5).sort((a, b) => a.start - b.start), [data.moments, d0]);
  const guests = useMemo(() => Object.values(data.people).filter((p) => p.universe === 'wedding' && ['guest', 'family', 'witness'].includes(p.kind || '')), [data.people]);
  const load = async () => { if (!code) return; try { setRsvps((await api({ action: 'list', code })).rsvps); setErr(''); } catch (e) { setErr((e as Error).message); } };
  useEffect(() => { void load(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!W || !dream || !mini) return null;
  const msgs = (rsvps || []).filter((r) => r.showMsg && r.message).map((r) => ({ text: r.message, author: r.name }));
  const snap = buildSite(data, W, st, dream, msgs); const sec = { ...DEFAULT_SECTIONS, ...mini.sections }; const pool = photoPool(data, W, dream);
  const preprod = import.meta.env.VITE_AIME_DEPLOYMENT === 'preproduction';
  const publish = async () => {
    if (preprod) { setErr('La publication est désactivée en préproduction. Votre brouillon reste local.'); return; }
    setErr(''); if (mini.mode === 'guest' && pinV.trim().length < 3) { setErr('Choisissez un code d’accès d’au moins 3 caractères.'); return; }
    setBusy(true); try { const r = await api({ action: 'publish', code, mode: mini.mode, pin: pinV.trim(), snapshot: snap }); A().updateDream({ mini: { ...dream.mini, code: r.code, pin: pinV.trim() || undefined, publishedAt: Date.now() } }); A().toast(mini.mode === 'private' ? 'Mini-site enregistré, resté privé.' : 'Mini-site mis en ligne : votre lien est prêt.', { essential: true }); setTimeout(() => void load(), 400); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const revoke = async () => { if (!code || !confirm('Retirer définitivement le mini-site et toutes les réponses reçues ?')) return; try { await api({ action: 'revoke', code }); A().updateDream({ mini: { ...dream.mini, code: undefined, publishedAt: undefined, mode: 'private' } }); setRsvps(null); A().toast('Mini-site retiré.'); } catch (e) { setErr((e as Error).message); } };
  const link = code ? siteUrl(code) : '';
  const copy = () => navigator.clipboard?.writeText(link).then(() => A().toast('Lien copié.'), () => A().toast('Copie impossible : sélectionnez le lien.'));
  const mark = async (r: Rsvp, patch: { showMsg?: boolean; applied?: boolean }) => { try { await api({ action: 'update', code, id: r.id, ...patch }); setRsvps((x) => x && x.map((y) => (y.id === r.id ? { ...y, ...patch } : y))); } catch (e) { setErr((e as Error).message); } };
  const status = (a: Rsvp['attending']): Person['rsvp'] => (a === 'yes' ? 'accepted' : a === 'no' ? 'declined' : 'pending');
  const link2 = (r: Rsvp, pid: string) => { const p = data.people[pid]; if (!p) return; A().upsertPerson({ ...p, rsvp: status(r.attending), diet: r.diet || p.diet }); void mark(r, { applied: true }); A().toast(`Réponse de ${r.name} reportée sur la fiche de ${p.name.split(' ')[0]} dans THE CASTING.`); };
  const add = (r: Rsvp) => { A().upsertPerson({ id: `wp_${uid().slice(0, 8)}`, name: r.name, kind: 'guest', group: 'amis', role: 'Invité·e', color: '#a5b4fc', rsvp: status(r.attending), diet: r.diet || undefined, universe: 'wedding', visible: true } as Person); void mark(r, { applied: true }); A().toast(`${r.name} rejoint THE CASTING.`); };
  const addPhoto = async (f: File) => { if (!f.type.startsWith('image/')) return; try { const u = (await uploadFile(f, A().workspace)).url; set({ photos: [...new Set([...mini.photos, u])] }); } catch (e) { A().toast((e as Error).message, { essential: true }); } };
  const T = (x: number) => fmtTime(x, st.tz, st.hour12); const stats = { yes: (rsvps || []).filter((r) => r.attending === 'yes').reduce((a, r) => a + r.guests, 0), no: (rsvps || []).filter((r) => r.attending === 'no').length, maybe: (rsvps || []).filter((r) => r.attending === 'maybe').length };
  const venues = W.venues.filter((v) => v.cat !== 'home');
  return (
    <div className="lma-white min-h-screen" style={LIGHT}>
      <div className="mx-auto px-5 sm:px-10 py-14 sm:py-20 space-y-14" style={{ maxWidth: 1060 }}>
        <div><div className="text-[0.78rem] tracking-[.4em] uppercase opacity-60 mb-3">Le mini-site des mariés</div><h2 className="serif leading-[1.04]" style={{ fontSize: 'clamp(2.2rem, 6vw, 4rem)', fontWeight: 400 }}>Partager votre univers, à votre façon.</h2><p className="text-[1.1rem] mt-4 max-w-2xl" style={{ color: 'var(--dim)' }}>Choisissez le contenu de votre invitation. Cet éditeur prépare le mini-site ; le partage réel exigera une autorisation serveur vérifiée.</p></div>

        <section className="space-y-4"><h3 className="serif text-[1.8rem]">1. Qui peut voir ?</h3>
          <div className="grid sm:grid-cols-3 gap-3">{MODES.map((m) => <button key={m.id} onClick={() => set({ mode: m.id })} aria-pressed={mini.mode === m.id} className="text-left rounded-2xl p-4" style={{ background: mini.mode === m.id ? '#17151f' : 'var(--glass)', color: mini.mode === m.id ? '#fff' : 'inherit', boxShadow: mini.mode === m.id ? 'none' : 'inset 0 0 0 1px var(--glass-b)' }}><div className="font-semibold text-[1.1rem]">{m.label}</div><div className="text-[0.9rem] mt-1 opacity-80 leading-snug">{m.desc}</div></button>)}</div>
          {mini.mode === 'guest' && <label className="block max-w-xs"><span className="lbl">Code d’accès à donner à vos proches</span><input className="field tracking-[.15em]" value={pinV} onChange={(e) => setPinV(e.target.value)} onBlur={() => set({ pin: pinV.trim() || undefined })} placeholder="Ex. : 2027" aria-label="Code d’accès" autoCapitalize="off" /></label>}
        </section>

        <section className="space-y-4"><h3 className="serif text-[1.8rem]">2. Que montrer ?</h3>
          <div className="grid md:grid-cols-2 gap-x-8">{SECS.map((s) => <Chk key={s.id} on={!!sec[s.id]} onChange={(b) => set({ sections: { ...sec, [s.id]: b } })}><b>{s.label}</b><span className="block text-[0.88rem]" style={{ color: 'var(--dim)' }}>{s.hint}</span></Chk>)}</div>
          <div className="grid md:grid-cols-2 gap-4"><label className="block"><span className="lbl">Mot de bienvenue</span><textarea className="field" rows={3} maxLength={500} defaultValue={mini.welcome || ''} key={'w' + (mini.welcome || '')} onBlur={(e) => e.target.value !== (mini.welcome || '') && set({ welcome: e.target.value || undefined })} /></label><label className="block"><span className="lbl">Présentation du couple (vos mots)</span><textarea className="field" rows={3} maxLength={1000} defaultValue={mini.couple || ''} key={'c' + (mini.couple || '')} onBlur={(e) => e.target.value !== (mini.couple || '') && set({ couple: e.target.value || undefined })} /></label></div>
          <label className="block"><span className="lbl">Informations pratiques</span><textarea className="field" rows={4} maxLength={1200} defaultValue={mini.info || ''} key={'i' + (mini.info || '')} placeholder="Accès, hébergement, dress code, enfants…" onBlur={(e) => e.target.value !== (mini.info || '') && set({ info: e.target.value || undefined })} /></label>
          {sec.program && <div><div className="lbl flex items-center gap-2">Moments visibles<button className="chip" onClick={() => set({ momentIds: prog.map((m) => m.id) })}>Tous</button><button className="chip" onClick={() => set({ momentIds: [] })}>Aucun</button></div>{prog.length === 0 && <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Votre programme est encore vide.</p>}<div className="grid sm:grid-cols-2 gap-x-6">{prog.map((m) => <Chk key={m.id} on={mini.momentIds.includes(m.id)} onChange={(b) => set({ momentIds: b ? [...mini.momentIds, m.id] : mini.momentIds.filter((x) => x !== m.id) })}><span className="tabular-nums opacity-70 mr-2">{T(m.start)}</span>{m.title}</Chk>)}</div></div>}
          {sec.venues && <div><div className="lbl">Lieux visibles (les domiciles ne sont jamais proposés)</div>{venues.length === 0 && <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Aucun lieu pour l’instant : ajoutez-le dans votre espace Lieux.</p>}<div className="grid sm:grid-cols-2 gap-x-6">{venues.map((v) => <Chk key={v.id} on={mini.venueIds.includes(v.id)} onChange={(b) => set({ venueIds: b ? [...mini.venueIds, v.id] : mini.venueIds.filter((x) => x !== v.id) })}>{v.name}</Chk>)}</div></div>}
          {sec.music && <div><div className="lbl">Morceaux visibles</div>{(W.music?.tracks.length ?? 0) === 0 && <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Aucun morceau dans SOUNDTRACK.</p>}<div className="grid sm:grid-cols-2 gap-x-6">{(W.music?.tracks || []).map((t) => <Chk key={t.id} on={mini.trackIds.includes(t.id)} onChange={(b) => set({ trackIds: b ? [...mini.trackIds, t.id] : mini.trackIds.filter((x) => x !== t.id) })}>{t.title}<span className="opacity-60"> · {t.artist}</span></Chk>)}</div></div>}
          {sec.photos && <div className="space-y-2"><div className="lbl">Photographies visibles</div><div className="flex gap-2 flex-wrap"><button className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center gap-1 text-[0.78rem]" style={{ background: 'var(--glass-2)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }} onClick={() => up.current?.click()} aria-label="Importer une photographie"><ImagePlus size={20} />Importer</button>{pool.map((u) => { const on = mini.photos.includes(u); return <button key={u} className="w-20 h-20 rounded-2xl overflow-hidden relative" style={{ boxShadow: on ? '0 0 0 3px #17151f' : 'inset 0 0 0 1px var(--glass-b)', opacity: on ? 1 : 0.6 }} onClick={() => set({ photos: on ? mini.photos.filter((x) => x !== u) : [...mini.photos, u] })} aria-pressed={on} aria-label="Afficher cette photographie"><img src={u} alt="" className="w-full h-full object-cover" loading="lazy" />{on && <span className="absolute right-1 bottom-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: '#17151f', color: '#fff' }}><Check size={12} /></span>}</button>; })}</div><input ref={up} type="file" accept="image/*" hidden onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) void addPhoto(x); }} /></div>}
        </section>

        <section className="space-y-4"><h3 className="serif text-[1.8rem]">3. Aperçu et partage</h3>
          {preprod && <p role="status" className="text-sm" style={{ color: 'var(--dim)' }}>Brouillon sur cet appareil. La publication et les réponses en ligne sont désactivées en préproduction.</p>}
          <div className="flex flex-wrap items-center gap-3"><button className="btn-solid !px-7 !py-3.5" disabled={busy || preprod} onClick={() => void publish()}>{busy ? 'Publication…' : code ? 'Mettre à jour le mini-site' : mini.mode === 'private' ? 'Enregistrer (reste privé)' : 'Mettre en ligne'}</button>{code && <button className="btn-ghost !py-3.5 inline-flex items-center gap-2" onClick={() => setPrev(!prev)}>{prev ? 'Masquer l’aperçu' : 'Aperçu'}</button>}{!code && <button className="btn-ghost !py-3.5" onClick={() => setPrev(!prev)}>{prev ? 'Masquer l’aperçu' : 'Aperçu'}</button>}</div>
          {err && <p role="alert" className="text-[0.98rem]" style={{ color: '#b45309' }}>{err}</p>}
          {code && <div className="rounded-2xl p-4 space-y-3" style={{ background: 'var(--glass)' }}><div className="flex items-center gap-2"><ShieldCheck size={18} /><b>{mini.mode === 'private' ? 'Privé : le lien ne s’ouvre pour personne.' : mini.mode === 'guest' ? 'Sur invitation : code requis.' : 'Public : accessible avec le lien.'}</b>{mini.publishedAt && <span className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>· {fmtShort(mini.publishedAt, st.tz)} {T(mini.publishedAt)}</span>}</div><input readOnly className="field" value={link} onFocus={(e) => e.target.select()} aria-label="Lien du mini-site" /><div className="flex flex-wrap gap-2"><button className="btn-solid inline-flex items-center gap-2" onClick={copy}><Copy size={15} />Copier le lien</button>{mini.mode !== 'private' && <a className="btn-ghost inline-flex items-center gap-2" href={link} target="_blank" rel="noreferrer"><ExternalLink size={15} />Ouvrir</a>}<button className="btn-ghost inline-flex items-center gap-2" style={{ color: '#be3b4a' }} onClick={() => void revoke()}><Trash2 size={15} />Retirer le mini-site</button></div></div>}
          {prev && <div className="rounded-3xl overflow-hidden" style={{ boxShadow: '0 30px 80px -30px rgba(23,21,31,.5), 0 0 0 1px rgba(23,21,31,.12)' }}><div className="px-4 py-2 text-[0.8rem] tracking-[.2em] uppercase" style={{ background: '#17151f', color: '#fff' }}>Aperçu · ce que verront vos invités</div><div style={{ maxHeight: '70vh', overflowY: 'auto' }}><SiteView snap={snap} /></div></div>}
        </section>

        {code && <section className="space-y-4"><div className="flex items-center gap-3 flex-wrap"><h3 className="serif text-[1.8rem] flex-1">4. Réponses reçues</h3><button className="btn-ghost inline-flex items-center gap-2" onClick={() => void load()}><RefreshCw size={15} />Actualiser</button></div>
          {rsvps === null && <p style={{ color: 'var(--dim)' }}>Chargement…</p>}
          {rsvps && <p className="text-[1.05rem]">{rsvps.length === 0 ? 'Aucune réponse pour le moment.' : <><b>{stats.yes}</b> personne{stats.yes > 1 ? 's' : ''} présente{stats.yes > 1 ? 's' : ''} · <b>{stats.maybe}</b> peut-être · <b>{stats.no}</b> absence{stats.no > 1 ? 's' : ''}</>}</p>}
          <div className="space-y-3">{(rsvps || []).map((r) => { const guess = guests.find((g) => g.name.toLowerCase().includes(r.name.trim().split(/\s+/)[0].toLowerCase()) && r.name.trim().length > 2); return (
            <div key={r.id} className="rounded-2xl p-4 space-y-2.5" style={{ background: 'var(--glass)' }}><div className="flex items-start gap-3 flex-wrap"><div className="min-w-0 flex-1"><div className="font-semibold text-[1.1rem]">{r.name}</div><div className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>{r.attending === 'yes' ? `Présent·e · ${r.guests} personne${r.guests > 1 ? 's' : ''}` : r.attending === 'maybe' ? 'Peut-être' : 'Ne pourra pas venir'}{r.diet ? ` · ${r.diet}` : ''}</div></div>{r.applied && <span className="chip chip-on">Dans le casting</span>}</div>
              {r.message && <p className="text-[1rem] leading-snug">« {r.message} »</p>}
              <div className="flex flex-wrap gap-2 items-center">{!r.applied && guess && <button className="btn-solid !py-2" onClick={() => link2(r, guess.id)}><Users size={14} className="inline mr-1.5 -mt-0.5" />Reporter sur {guess.name.split(' ')[0]}</button>}{!r.applied && <button className="btn-ghost !py-2" onClick={() => add(r)}>Ajouter comme invité·e</button>}{!r.applied && <select className="field !w-auto !py-2" value="" onChange={(e) => e.target.value && link2(r, e.target.value)} aria-label="Associer à un invité existant"><option value="">Associer à…</option>{guests.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>}{r.message && <button className="chip" onClick={() => void mark(r, { showMsg: !r.showMsg })} aria-pressed={r.showMsg}>{r.showMsg ? 'Message affiché' : 'Afficher le message'}</button>}<button className="chip" style={{ color: '#be3b4a' }} onClick={async () => { try { await api({ action: 'remove', code, id: r.id }); setRsvps((x) => x && x.filter((y) => y.id !== r.id)); } catch (e) { setErr((e as Error).message); } }}>Supprimer</button></div></div>); })}</div>
        </section>}
      </div>
    </div>
  );
}
