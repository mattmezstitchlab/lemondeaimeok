import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Music2, Pause, Pencil, Play, RotateCcw, ShieldCheck, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { DARKV, LivingSky, PhotoPicker, photoPool, useDream } from './DreamCommon';
import { Avatar } from './Wedding';
import { chaptersOf, countdown, dateLabel, posterNames } from '../lib/dream';
import { deck } from '../lib/deck';
import { playableTrack } from '../lib/soundtrack';
import { fmtTime } from '../lib/tz';

const CH_MS = 9000;
export default function Trailer() {
  const A = useApp.getState; const { st, data, W, dream, loc } = useDream(); const [idx, setIdx] = useState(() => useApp.getState().trailerStart); const [playing, setPlaying] = useState(false); const [prog, setProg] = useState(0); const [music, setMusic] = useState(false); const [edit, setEdit] = useState(false); const tx = useRef(0);
  const chapters = useMemo(() => (W && dream ? chaptersOf(data, W, st, dream) : []), [data, W, st, dream]);
  const ch = idx >= 0 ? chapters[idx] : null; const n = chapters.length;
  const go = (i: number) => { setIdx(Math.max(-1, Math.min(n - 1, i))); setProg(0); };
  useEffect(() => { if (!playing) return; const t0 = performance.now() - prog * CH_MS; const id = setInterval(() => { const p = (performance.now() - t0) / CH_MS; if (p >= 1) { if (idx >= n - 1) { setPlaying(false); setProg(1); } else { setIdx((i) => i + 1); setProg(0); } } else setProg(p); }, 100); return () => clearInterval(id); }, [playing, idx, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const url = ch?.track ? playableTrack(ch.track) : undefined;
  useEffect(() => { if (music && url) void deck.play(url, { loop: true, fade: 900 }); else deck.pause(600); }, [music, url]);
  useEffect(() => () => deck.stop(), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const el = e.target as HTMLElement; if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName)) return; if (e.key === 'Escape') { e.preventDefault(); if (edit) setEdit(false); else A().setTrailer(false); } else if (e.key === 'ArrowRight') go(idx + 1); else if (e.key === 'ArrowLeft') go(idx - 1); else if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [idx, edit, n]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!W || !dream) return null;
  const names = posterNames(W, dream); const real = W.isDemo === false; const cd = countdown(W.date, Date.now(), st.tz); const T = (x: number) => fmtTime(x, st.tz, st.hour12);
  const where = ch?.venue ? { lat: ch.venue.lat, lng: ch.venue.lng } : loc; const photo = ch?.photos[0];
  const upd = (patch: { title?: string; text?: string; photo?: string }) => { if (!ch) return; A().updateDream({ chapters: { ...dream.chapters, [ch.id]: { ...dream.chapters[ch.id], ...patch } } }); };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="fixed inset-0 z-[64] overflow-hidden select-none" style={{ ...DARKV, background: '#0b0816' }} role="dialog" aria-label="Bande-annonce de votre mariage"
      onTouchStart={(e) => { tx.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - tx.current; if (Math.abs(dx) > 60) go(idx + (dx < 0 ? 1 : -1)); }}>
      <AnimatePresence mode="sync">
        <motion.div key={`bg${idx}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} className="absolute inset-0">
          {idx < 0 ? <div className="absolute inset-0 kenburns" style={{ backgroundImage: `url(${dream.poster.photo || '/dream/floral.jpg'})`, backgroundSize: 'cover', backgroundPosition: 'center' }} /> : photo ? <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover kenburns" /> : <LivingSky t={ch?.t ?? W.date} lat={where.lat} lng={where.lng} />}
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(rgba(5,5,26,.5), rgba(5,5,26,.1) 28%, rgba(5,5,26,.15) 45%, rgba(5,5,26,.82))' }} />
      {/* haut : progression + commandes */}
      <div className="absolute inset-x-0 top-0 z-20 px-3 sm:px-8 pt-3 sm:pt-5 space-y-3">
        <div className="flex gap-1.5" role="tablist" aria-label="Chapitres">{chapters.map((c, i) => <button key={c.id} role="tab" aria-selected={i === idx} aria-label={`Chapitre ${c.num} : ${c.title}`} onClick={() => go(i)} className="flex-1 h-6 flex items-center"><span className="block w-full h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,.3)' }}><span className="block h-full rounded-full" style={{ width: `${i < idx ? 100 : i === idx ? prog * 100 : 0}%`, background: '#fff' }} /></span></button>)}</div>
        <div className="flex items-center gap-2"><button className="btn-round" onClick={() => A().setTrailer(false)} aria-label="Quitter la bande-annonce"><X size={19} /></button><span className="text-[0.78rem] tracking-[.3em] uppercase opacity-85 hidden sm:inline">Le Monde Aime · bande-annonce</span>
          <div className="ml-auto flex items-center gap-2"><button className="btn-round" onClick={() => go(idx - 1)} aria-label="Chapitre précédent" disabled={idx < 0}><ChevronLeft size={19} /></button><button className="btn-round" onClick={() => (idx >= n - 1 && prog >= 1 ? (go(0), setPlaying(true)) : setPlaying(!playing))} aria-label={playing ? 'Pause' : idx >= n - 1 && prog >= 1 ? 'Rejouer' : 'Lecture automatique'} style={{ background: '#fff', color: '#05051a' }}>{playing ? <Pause size={18} /> : idx >= n - 1 && prog >= 1 ? <RotateCcw size={18} /> : <Play size={18} />}</button><button className="btn-round" onClick={() => go(idx + 1)} aria-label="Chapitre suivant" disabled={idx >= n - 1}><ChevronRight size={19} /></button><button className="btn-round" onClick={() => setMusic(!music)} aria-pressed={music} aria-label={music ? 'Couper la musique' : 'Activer la musique'} title={url ? 'Musique du chapitre' : 'Aucune musique associée à ce chapitre'}>{music ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>{idx >= 0 && <button className="btn-round" onClick={() => setEdit(!edit)} aria-pressed={edit} aria-label="Personnaliser ce chapitre"><Pencil size={17} /></button>}</div></div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={`c${idx}`} initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.8 }} className="absolute inset-x-0 bottom-0 z-10 px-5 sm:px-12 pb-8 sm:pb-14 pt-24 max-h-[88vh] overflow-y-auto no-scrollbar" style={{ maxWidth: 1180, marginLeft: 'auto', marginRight: 'auto' }}>
          {idx < 0 ? (
            <div className="space-y-5"><div className="text-[0.8rem] tracking-[.5em] uppercase opacity-85">{real ? 'Bande-annonce de votre mariage' : 'Démonstration · Camille & Gabriel'}</div>
              <h1 className="serif leading-[.98]" style={{ fontSize: 'clamp(3.2rem, 13vw, 9rem)', fontWeight: 400 }}>{names[0]}<span className="opacity-70"> & </span>{names[1]}</h1>
              <p className="text-[1.25rem] sm:text-[1.6rem] tracking-[.06em]">{dateLabel(W, dream, st.tz)}{dream.poster.placeText ?? dream.place ? ` · ${dream.poster.placeText ?? dream.place}` : ''}</p>
              {dream.dateKnown && !cd.past && <p className="opacity-85 text-[1.05rem]">Dans {cd.totalDays} jour{cd.totalDays > 1 ? 's' : ''}.</p>}
              <div className="flex flex-wrap gap-3 pt-3"><button className="rounded-full px-8 py-4 text-[1.1rem] font-semibold inline-flex items-center gap-2" style={{ background: '#fff', color: '#05051a' }} onClick={() => { go(0); setPlaying(true); }}><Play size={18} />Lancer la bande-annonce</button><button className="btn-ghost !px-7 !py-4" onClick={() => go(0)}>Naviguer chapitre par chapitre</button></div>
              <p className="text-[0.85rem] opacity-75 max-w-lg pt-2">{n} chapitres construits à partir de vos moments, lieux, personnes et musiques. Aucune intelligence artificielle : si une donnée manque, le chapitre le dit.</p></div>
          ) : ch && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 flex-wrap"><span className="text-[0.85rem] tracking-[.4em] uppercase opacity-90">Chapitre {ch.num}</span>{ch.kind === 'day' && <span className="rounded-full px-3 py-1 text-[0.75rem] font-semibold tracking-[.1em] uppercase" style={{ background: 'rgba(255,255,255,.2)', backdropFilter: 'blur(10px)' }}>Programme prévu · aperçu</span>}{ch.kind === 'story' && !dream.story && !dream.chapters.c1?.text && <span className="rounded-full px-3 py-1 text-[0.75rem] tracking-[.1em] uppercase" style={{ background: 'rgba(255,255,255,.2)' }}>À écrire par vous</span>}</div>
              <h1 className="serif leading-[1]" style={{ fontSize: 'clamp(2.8rem, 10vw, 7rem)', fontWeight: 400, textShadow: '0 4px 50px rgba(0,0,0,.4)' }}>{ch.title}</h1>
              {ch.kind === 'day' && <div className="serif tabular-nums" style={{ fontSize: 'clamp(2rem, 7vw, 4.6rem)', fontWeight: 300 }}>{T(ch.start as number)} <span className="opacity-60">—</span> {T(ch.end as number)}</div>}
              {ch.kind === 'story' && <p className="text-[1.25rem] sm:text-[1.7rem] leading-snug max-w-3xl" style={{ fontFamily: "'Didot','Bodoni 72',Georgia,serif", fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>{ch.text || 'Deux prénoms, une date, un lieu : le reste, c’est vous qui l’écrirez.'}</p>}
              {ch.kind === 'close' && <p className="text-[1.25rem] sm:text-[1.7rem] leading-snug max-w-3xl" style={{ fontFamily: "'Didot','Bodoni 72',Georgia,serif", fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>{ch.text || `${names[0]} & ${names[1]}, ${dateLabel(W, dream, st.tz)}.`}</p>}
              {ch.moments.length > 0 && <div className="space-y-1.5 max-w-3xl">{ch.moments.slice(0, 6).map((m) => <div key={m.id} className="flex items-baseline gap-4"><span className="serif tabular-nums text-[1.5rem] sm:text-[2rem] w-[4.4ch] shrink-0">{T(m.start)}</span><span className="text-[1.1rem] sm:text-[1.4rem]">{m.title}</span></div>)}{ch.moments.length > 6 && <div className="opacity-70">+ {ch.moments.length - 6} autres moments</div>}</div>}
              <div className="flex items-center gap-4 flex-wrap">{ch.people.length > 0 && <div className="flex -space-x-3">{ch.people.slice(0, 8).map((p) => <Avatar key={p.id} p={p} size={ch.kind === 'story' ? 76 : 56} ring="rgba(255,255,255,.9)" />)}</div>}
                <div className="space-y-1 text-[1.05rem]">{ch.venue && <div>{ch.venue.name}</div>}{ch.cues.length > 0 && <div className="inline-flex items-center gap-2 opacity-90"><Music2 size={16} />{ch.cues.slice(0, 3).map((c) => c.title).join(' · ')}{ch.track && !music && <button className="underline underline-offset-4 ml-1" onClick={() => setMusic(true)}>écouter</button>}</div>}</div></div>
              {ch.kind === 'day' && <p className="text-[0.82rem] opacity-70 flex items-center gap-2"><ShieldCheck size={14} />Scène issue de votre programme : elle n’a pas encore été vécue.</p>}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>{edit && ch && <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="absolute z-30 inset-x-3 sm:inset-x-auto sm:right-8 bottom-3 sm:bottom-8 sm:w-[26rem] glass-strong rounded-3xl p-5 space-y-3 max-h-[70vh] overflow-y-auto" role="dialog" aria-label="Personnaliser le chapitre">
        <div className="flex items-center"><b className="flex-1">Chapitre {ch.num}</b><button onClick={() => setEdit(false)} aria-label="Fermer"><X size={18} /></button></div>
        <label className="block"><span className="lbl">Titre</span><input className="field" defaultValue={ch.title} key={ch.id + ch.title} maxLength={50} onBlur={(e) => e.target.value.trim() && upd({ title: e.target.value.trim() })} /></label>
        {(ch.kind === 'story' || ch.kind === 'close') && <label className="block"><span className="lbl">{ch.kind === 'story' ? 'Votre histoire (vos mots)' : 'Message de clôture'}</span><textarea className="field" rows={4} maxLength={700} defaultValue={ch.text || ''} key={ch.id + (ch.text || '')} onBlur={(e) => { const v = e.target.value; if (ch.kind === 'story') A().updateDream({ story: v || undefined, chapters: { ...dream.chapters, c1: { ...dream.chapters.c1, text: v || undefined } } }); else upd({ text: v || undefined }); }} /></label>}
        {ch.kind === 'day' && <label className="block"><span className="lbl">Texte du chapitre (facultatif)</span><textarea className="field" rows={3} maxLength={400} defaultValue={dream.chapters[ch.id]?.text || ''} key={ch.id + 't'} onBlur={(e) => upd({ text: e.target.value || undefined })} /></label>}
        <PhotoPicker value={dream.chapters[ch.id]?.photo} onChange={(u) => upd({ photo: u })} pool={W ? photoPool(data, W, dream) : []} label="Photographie du chapitre" />
        <p className="text-[0.8rem]" style={{ color: 'var(--dim)' }}>Les chapitres se construisent seuls à partir de votre programme ; vous ne modifiez ici que le texte et l’image.</p>
      </motion.div>}</AnimatePresence>
    </motion.div>
  );
}
