import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Moment } from '../lib/types';

export interface ChipInfo { text: string; alert?: boolean }

/** Bouton de scène : l'info utile défile en boucle dans le bouton actif ; une alerte fait clignoter un point ambre. */
export default function SceneChip({ m, on, time, infos, alert, onClick }: { m: Moment; on: boolean; time: string; infos: ChipInfo[]; alert: boolean; onClick: () => void }) {
  const [k, setK] = useState(0); const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { setK(0); }, [m.id, infos.length]);
  useEffect(() => { if (!on || infos.length < 2) return; const id = setInterval(() => setK((x) => (x + 1) % infos.length), 3200); return () => clearInterval(id); }, [on, infos.length]);
  useEffect(() => { if (on) ref.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }, [on, m.id]);
  const cur = infos.length ? infos[Math.min(k, infos.length - 1)] : null; const al = alert || !!cur?.alert;
  return (
    <button ref={ref} onClick={onClick} aria-pressed={on} aria-label={`${time} ${m.title}${infos.length ? '. ' + infos.map((i) => i.text).join('. ') : ''}`} title={infos.map((i) => i.text).join('\n') || undefined}
      className={`shrink-0 rounded-full px-3 py-1.5 text-[0.82rem] sm:text-[0.9rem] font-medium whitespace-nowrap inline-flex items-center gap-2 ${al ? 'chip-alert' : ''}`} style={{ background: on ? '#fff' : 'var(--glass-2)', color: on ? '#05051a' : '#fff' }}>
      {al && <span className="blink-alert w-2 h-2 rounded-full shrink-0" style={{ background: '#f59e0b' }} aria-hidden />}
      <span><span className="tabular-nums opacity-80 mr-1.5">{time}</span>{m.title.length > 26 ? `${m.title.slice(0, 25)}…` : m.title}</span>
      {on && cur && <span className="inline-flex items-center overflow-hidden border-l pl-2 text-[0.8rem] sm:text-[0.86rem] font-normal" style={{ borderColor: 'rgba(5,5,26,.25)', color: cur.alert ? '#b45309' : 'rgba(5,5,26,.78)', maxWidth: 'min(52vw, 26rem)' }}>
        <AnimatePresence mode="wait" initial={false}><motion.span key={`${m.id}${k}`} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: 0.28 }} className={`truncate ${cur.alert ? 'font-semibold' : ''}`}>{cur.text}</motion.span></AnimatePresence></span>}
    </button>
  );
}
