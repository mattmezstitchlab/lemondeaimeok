import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Check, GitBranch, Lock, Sparkles, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { applyChanges, baseId, findConflicts } from '../lib/engine';
import { fmtShort, fmtTime, parts } from '../lib/tz';
import type { Change, Moment } from '../lib/types';

export default function ProposalModal() {
  const p = useApp((s) => s.proposal), data = useApp((s) => s.data), st = useApp((s) => s.settings), label = useApp((s) => s.proposalLabel);
  const A = useApp.getState;
  const info = useMemo(() => {
    if (!p) return null;
    const touched = p.changes.filter((c) => c.after || c.before);
    const times = touched.flatMap((c) => [c.before?.start, c.after?.start, c.before?.end, c.after?.end]).filter((x): x is number => typeof x === 'number');
    const lo = Math.min(...times) - 864e5, hi = Math.max(...times) + 864e5;
    const ids = new Set(touched.map((c) => c.id));
    const rel = (c: { a: string; b?: string }) => ids.has(baseId(c.a)) || (c.b ? ids.has(baseId(c.b)) : false);
    const before = findConflicts(data, st, lo, hi).filter((c) => c.hard && rel(c));
    const after = findConflicts(applyChanges(data, p.changes), st, lo, hi).filter((c) => c.hard && rel(c));
    return { before, after };
  }, [p, data, st]);
  if (!p || !info) return null;
  const tz = st.tz;
  const rng = (m: Moment) => `${fmtShort(m.start, tz)} · ${fmtTime(m.start, tz, st.hour12)}–${fmtTime(m.end, tz, st.hour12)}`;
  const sameDay = (a: Moment, b: Moment) => parts(a.start, tz).d === parts(b.start, tz).d;
  const suggested = p.changes.filter((c) => c.tag === 'suggested');
  const allSug = suggested.length > 0 && suggested.every((c) => c.checked);
  const tagMeta: Record<Change['tag'], { l: string; c: string }> = { primary: { l: 'Votre action', c: 'var(--fg)' }, cascade: { l: 'Conséquence', c: 'var(--glow)' }, suggested: { l: 'Suggestion', c: '#fde68a' }, blocked: { l: 'Protégé', c: '#fcd34d' } };
  const idx = (c: Change) => p.changes.indexOf(c);
  const hasPrimary = p.changes.some((c) => c.tag === 'primary');

  return (
    <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      className="page fixed z-[45] inset-x-0 bottom-0 sm:bottom-4 sm:left-1/2 sm:-translate-x-1/2 sm:w-[min(94vw,720px)] max-h-[72vh] lg:left-auto lg:translate-x-0 lg:right-4 lg:top-24 lg:bottom-4 lg:w-[440px] lg:max-h-none glass-strong rounded-t-[2rem] sm:rounded-[2rem] flex flex-col shadow-2xl" role="dialog" aria-label="Aperçu des conséquences">
      <div className="px-6 pt-5 pb-3 flex items-start gap-3">
        <div className="w-9 h-9 rounded-full border flex items-center justify-center shrink-0" style={{ borderColor: 'var(--glow)' }}><GitBranch size={15} style={{ color: 'var(--glow)' }} /></div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] uppercase tracking-[.3em]" style={{ color: 'var(--dim)' }}>Moteur de causalité · aperçu</div>
          <h3 className="serif text-[1.5rem] leading-tight">{label || p.title}</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--dim)' }}>Voici ce qui change. Rien n’est définitif avant validation.</p>
        </div>
        <button className="btn-ghost" onClick={() => A().setProposal(null)} aria-label="Annuler"><X size={15} /></button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-3 space-y-3">
        {p.confirmPeople.length > 0 && (
          <div className="rounded-2xl border px-3 py-2.5 text-xs flex gap-2" style={{ borderColor: 'var(--glow)' }}>
            <Lock size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--glow)' }} />
            <span>Engagement confirmé avec <b>{p.confirmPeople.join(', ')}</b>. Le moment passera en <i>provisoire</i> et leur réponse repassera « en attente » : le nouvel horaire leur est proposé, pas imposé. Aucun message n'est envoyé automatiquement.</span>
          </div>
        )}
        <div className="space-y-1.5">
          {p.changes.map((c) => {
            const m = (c.after || c.before) as Moment; const meta = tagMeta[c.tag];
            const moved = c.before && c.after;
            return (
              <div key={`${c.id}-${idx(c)}`} className="rounded-2xl border px-4 py-3 flex gap-3.5 items-start" style={{ borderColor: 'transparent', opacity: c.checked || c.locked || c.tag === 'primary' ? 1 : 0.6 }}>
                <button disabled={c.tag === 'primary' || c.locked} onClick={() => A().toggleChange(idx(c))} className="w-6 h-6 rounded-lg border mt-0.5 flex items-center justify-center shrink-0 disabled:opacity-60" style={{ borderColor: 'var(--faint)', background: c.checked && !c.locked ? 'var(--accent)' : 'transparent' }} aria-label={`Inclure : ${m.title}`} aria-pressed={c.checked}>
                  {c.locked ? <Lock size={10} /> : c.checked && <Check size={12} />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="text-[0.75rem] font-semibold uppercase tracking-[.1em]" style={{ color: meta.c }}>{meta.l}</span><span className="text-[1.05rem] truncate">{m.title}</span></div>
                  {moved ? (
                    <div className="text-[11px] tabular-nums flex items-center gap-1.5 flex-wrap mt-0.5" style={{ color: 'var(--dim)' }}>
                      <span className="line-through opacity-70">{sameDay(c.before!, c.after!) ? `${fmtTime(c.before!.start, tz, st.hour12)}–${fmtTime(c.before!.end, tz, st.hour12)}` : rng(c.before!)}</span><ArrowRight size={11} />
                      <span style={{ color: 'var(--fg)' }}>{sameDay(c.before!, c.after!) ? `${fmtTime(c.after!.start, tz, st.hour12)}–${fmtTime(c.after!.end, tz, st.hour12)}` : rng(c.after!)}</span>
                    </div>
                  ) : <div className="text-[11px] tabular-nums mt-0.5" style={{ color: 'var(--dim)' }}>{c.after ? `Nouveau · ${rng(c.after)}` : 'Supprimé'}</div>}
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--dim)' }}>{c.reason}</div>
                  {c.lockedReason && <div className="text-[11px] mt-1" style={{ color: '#fcd34d' }}>{c.lockedReason}{c.after && ` Horaire souhaité : ${fmtTime(c.after.start, tz)}.`}</div>}
                </div>
              </div>
            );
          })}
        </div>

        {suggested.length > 0 && (
          <button className="btn-ghost w-full" onClick={() => suggested.forEach((c) => { if (c.checked === allSug) A().toggleChange(idx(c)); })}><Sparkles size={13} className="inline mr-1.5 -mt-0.5" />{allSug ? 'Ignorer les suggestions' : 'Accepter la réorganisation intelligente'}</button>
        )}

        <div className="rounded-2xl border px-3 py-2.5 text-xs space-y-1.5" style={{ borderColor: 'transparent', background: info.after.length ? 'color-mix(in srgb, #fbbf24 10%, transparent)' : undefined }}>
          <div className="flex items-center gap-2 uppercase tracking-[.2em] text-[10px]" style={{ color: info.after.length ? '#fcd34d' : 'var(--glow)' }}>
            {info.after.length ? <AlertTriangle size={12} /> : <Check size={12} />}
            {info.after.length ? `${info.after.length} conflit${info.after.length > 1 ? 's' : ''} restant${info.after.length > 1 ? 's' : ''}` : 'Aucun conflit après validation'}
            <span className="ml-auto" style={{ color: 'var(--dim)' }}>avant : {info.before.length}</span>
          </div>
          {info.after.map((c) => <div key={c.id} style={{ color: 'var(--dim)' }}>· {c.message}</div>)}
        </div>
        {p.notes.map((n, i) => <p key={i} className="text-[11px]" style={{ color: 'var(--dim)' }}>· {n}</p>)}
        <p className="text-[11px]" style={{ color: 'var(--dim)' }}>Aperçu en direct sur le cadran. Rien n'est enregistré avant validation, et chaque modification reste annulable.</p>
      </div>

      <div className="p-5 flex gap-3 border-t" style={{ borderColor: 'var(--faint)' }}>
        <button className="btn-ghost flex-1" onClick={() => A().setProposal(null)}>Annuler</button>
        <button className="btn-solid flex-[2]" disabled={!hasPrimary} onClick={() => A().applyProposal()}>Valider les changements</button>
      </div>
    </motion.div>
  );
}
