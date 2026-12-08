import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, CornerDownLeft, Sparkles, X } from 'lucide-react';
import { useApp, type AppState } from '../lib/store';
import { aimeEntries, sideOfPanel, type AimeEntry, type Universe } from '../lib/aime';
import { fillFromPrompt, isPrompt } from '../lib/promptfill';
import { fmtShort, fmtTime, dur } from '../lib/tz';
import { describeRecurrence } from '../lib/recurrence';

/**
 * AIME — la pilule signature.
 * AI · + · ME
 *
 * Elle ne remplace aucune fonctionnalité : elle les rend atteignables depuis un
 * seul objet, au centre bas de l'écran. Le cadran reste le lieu ; la pilule est
 * l'intention.
 */

type Side = 'ai' | 'plus' | 'me';

const SPRING = { type: 'spring' as const, stiffness: 420, damping: 34 };

export default function AimeBar() {
  const A = useApp.getState;
  const panel = useApp((s) => s.panel);
  const selected = useApp((s) => s.selected), draft = useApp((s) => s.draft);
  const horsLoge = useApp((s) => s.horsLoge), film = useApp((s) => s.film), worldOpen = useApp((s) => s.worldOpen);
  const soundLive = useApp((s) => s.soundLive), dreamCreate = useApp((s) => s.dreamCreate), trailerOpen = useApp((s) => s.trailerOpen);
  const foreverSim = useApp((s) => s.foreverSim);
  /* Lu en tant qu'abonnement (et non getState) : le composant se démonte
     dans certains états, et la carte doit pouvoir apparaître après un rendu. */
  const sheetPlus = useApp((s) => s.sheetPlus);
  const wedU = useApp((s) => s.settings.universe === 'wedding');
  /* Les entrées portent des comptes : ils doivent suivre les données, pas le montage.
     On les recalcule quand le programme change — jamais quand la feuille s'ouvre,
     pour que la pastille reste juste même fermée. */
  const moments = useApp((s) => s.data.moments);
  const entries = useMemo(() => aimeEntries(), [moments]); // eslint-disable-line react-hooks/exhaustive-deps
  const u: Universe = { wedding: wedU, hasWedding: useApp((s) => !!s.settings.wedding) };
  const [open, setOpen] = useState<Side | null>(null);
  /* Une vue ouverte depuis ailleurs (raccourci, commande, lien) allume l'entrée
     correspondante sans ouvrir de feuille : l'état est dérivé, jamais stocké deux fois. */
  const outside = sideOfPanel(panel);
  const lit = open ?? outside;
  const box = useRef<HTMLDivElement>(null);

  /* Fermeture : Échap, ou clic hors de l'ensemble pilule + feuille.
     Écoute en phase de capture *avant* le gestionnaire global de App.tsx,
     qui sinon consomme Échap pour fermer le cadran. */
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();
      setOpen(null);
    };
    const d = (e: Event) => {
      const t = e.target as Node | null;
      if (!t || !box.current) return;
      if (!box.current.contains(t)) setOpen(null);
    };
    for (const tgt of [window, document] as (Window | Document)[]) {
      tgt.addEventListener('keydown', k as EventListener, true);
      tgt.addEventListener('pointerdown', d, true);
      tgt.addEventListener('mousedown', d, true);
    }
    return () => {
      for (const tgt of [window, document] as (Window | Document)[]) {
        tgt.removeEventListener('keydown', k as EventListener, true);
        tgt.removeEventListener('pointerdown', d, true);
        tgt.removeEventListener('mousedown', d, true);
      }
    };
  }, [open]);

  const replayOpen = useApp((s) => s.replayOpen);
  const constellationOpen = useApp((s) => s.constellationOpen);
  const over = film || replayOpen || constellationOpen || worldOpen || horsLoge || soundLive || trailerOpen || dreamCreate || !!foreverSim || A().art || !!panel;
  if (over) return null;

  const busy = !!selected || !!draft;
  const side = open;

  const go = (s: Side) => {
    if (s === 'plus') { setOpen(null); A().setSheetPlus(!sheetPlus); return; }
    if (sheetPlus) A().setSheetPlus(false);
    setOpen((o) => (o === s ? null : s));
  };

  return (
    <div ref={box} className="aime-root" data-busy={busy || undefined}>
      {/* la feuille, au-dessus de la pilule */}
      <AnimatePresence custom={side}>
        {side === 'ai' && <Sheet key="ai" side="ai" entries={entries.ai} u={u} onPick={() => setOpen(null)} />}
        {side === 'me' && <Sheet key="me" side="me" entries={entries.me} u={u} onPick={() => setOpen(null)} />}
      </AnimatePresence>

      {/* la pilule */}
      <motion.div layout transition={SPRING} className="aime-pill" role="group" aria-label="AIME — AI, créer, ME" title="AIME">
        <button
          className={`aime-side ${lit === 'ai' ? 'on' : ''}`}
          aria-expanded={side === 'ai'} aria-haspopup="dialog"
          onClick={() => go('ai')}
        >
          AI
        </button>
        <button
          className={`aime-core ${busy ? 'busy' : ''}`}
          aria-label="Créer un moment" aria-expanded={sheetPlus} aria-haspopup="dialog"
          onClick={() => go('plus')}
        >
          {/* Le centre n'est pas un « + » : c'est l'étoile à quatre branches,
              le signe d'AIME. Créer n'est pas ajouter — c'est faire apparaître.
              La rotation de 45° reste : elle dit « je me referme », et elle se
              lit aussi bien sur une étoile que sur une croix. */}
          <motion.span animate={{ rotate: busy ? 45 : 0 }} transition={SPRING} className="aime-core-ic">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
              <path d="M12 1.6c.5 4.1 2.3 6.9 5.4 8.4 1.6.8 3.3 1.4 5 2-4.1.5-6.9 2.3-8.4 5.4-.8 1.6-1.4 3.3-2 5-.5-4.1-2.3-6.9-5.4-8.4-1.6-.8-3.3-1.4-5-2 4.1-.5 6.9-2.3 8.4-5.4.8-1.6 1.4-3.3 2-5Z" fill="currentColor" />
            </svg>
          </motion.span>
        </button>
        <button
          className={`aime-side ${lit === 'me' ? 'on' : ''}`}
          aria-expanded={side === 'me'} aria-haspopup="dialog"
          onClick={() => go('me')}
        >
          ME
        </button>
      </motion.div>

      {/* la carte du + : les quatre gestes, et le champ d'intention */}
      <AnimatePresence>{sheetPlus && <CreateCard key="plus" onClose={() => A().setSheetPlus(false)} />}</AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ feuille */

function Sheet({ side, entries, u, onPick }: { side: 'ai' | 'me'; entries: AimeEntry[]; u: Universe; onPick: () => void }) {
  const A = useApp.getState;
  const available = entries.filter((e) => e.keep(u));
  const [advanced, setAdvanced] = useState(false);
  const secondary = new Set(['anneaux', 'scenarios', 'journal', 'espaces', 'soundtrack']);
  const list = available.filter(e => advanced || !secondary.has(e.id));
  const groups: { label: string; items: AimeEntry[] }[] = side === 'ai'
    ? [
      { label: 'Le monde', items: list.filter((e) => ['ciel', 'monde', 'conflits'].includes(e.id)) },
      { label: 'Les autres', items: list.filter((e) => ['personnes'].includes(e.id)) },
      { label: 'Leur temps', items: list.filter((e) => ['jourj'].includes(e.id)) },
    ]
    : [
      { label: 'Ce que je vis', items: list.filter((e) => ['anneaux', 'soundtrack', 'budget', 'scenarios', 'salon'].includes(e.id)) },
      { label: 'Ce dont je me souviens', items: list.filter((e) => ['memoire', 'journal'].includes(e.id)) },
      { label: 'Ce que je partage', items: list.filter((e) => ['espaces'].includes(e.id)) },
      { label: 'Ce qui me définit', items: list.filter((e) => ['reglages'].includes(e.id)) },
    ];
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
      className="aime-sheet" role="dialog" aria-label={side === 'ai' ? 'AI — le monde et les autres' : 'ME — votre univers'}
    >
      <div className="aime-sheet-head">
        <span className="aime-sheet-kicker">{side === 'ai' ? 'AI' : 'ME'}</span>
        <span className="aime-sheet-title">{side === 'ai' ? 'Ce qui nous accompagne' : 'Ce qui vient de vous'}</span>
        <span className="aime-sheet-n">{list.length}</span>
      </div>
      <div className="aime-sheet-body">
        {groups.filter((g) => g.items.length).map((g) => (
          <div key={g.label} className="aime-group">
            <div className="aime-group-label">{g.label}</div>
            {g.items.map((e) => (
              <button key={e.id} className="aime-row" onClick={() => { A().setSheetPlus(false); e.run(); onPick(); }}>
                <span className="aime-row-ic"><e.icon size={16} strokeWidth={1.7} /></span>
                <span className="aime-row-txt">
                  <span className="aime-row-l">{e.label}</span>
                  {e.hint && <span className="aime-row-h">{e.hint}</span>}
                </span>
                {(() => { const n = e.count?.(); return n ? <span className="aime-row-n">{n}</span> : null; })()}
                <ArrowRight size={13} className="aime-row-arrow" />
              </button>
            ))}
          </div>
        ))}
      </div>
      {available.some(e => secondary.has(e.id)) && <button className="btn-ghost w-full" onClick={() => setAdvanced(v => !v)} aria-expanded={advanced}>{advanced ? "Masquer les outils avancés" : "Outils avancés"}</button>}
      <div className="aime-sheet-foot">
        <kbd>Échap</kbd> ferme · <kbd>/</kbd> commande universelle
      </div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------- créer */

const GESTURES = [
  { id: 'intention', label: 'Une intention', hint: '« Rendez-vous vendredi à 14 heures »', icon: Sparkles },
  { id: 'moment', label: 'Un moment', hint: 'Le formulaire complet : durée, lieu, personnes.', icon: CornerDownLeft },
  { id: 'libre', label: 'Un temps libre', hint: 'Trouver la première plage où personne ne vous attend.', icon: Check },
  { id: 'rapide', label: 'Ce que vous venez de faire', hint: 'Hier, maintenant : inscrire un instant déjà vécu.', icon: ArrowRight },
];

function CreateCard({ onClose }: { onClose: () => void }) {
  const A = useApp.getState;
  const st = useApp((s) => s.settings);
  const [text, setText] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);

  const proposal = useMemo(() => (isPrompt(text) ? fillFromPrompt(text, st, st.tz) : null), [text, st.tz]);
  const submit = () => {
    if (!proposal?.ok) return;
    const m = proposal.moment;
    onClose();
    A().openDraft(m.start, m.end, m);
  };
  const act = (id: string) => {
    const now = Date.now();
    const q = 15 * 60000;
    if (id === 'intention') { A().setSheetPlus(false); A().setPanel('search'); if (text) A().setCmd(text); return; }
    if (id === 'moment') { const s0 = Math.ceil(now / q) * q; onClose(); A().openDraft(s0, s0 + 36e5); return; }
    if (id === 'libre') { onClose(); A().findFree(60); return; }
    if (id === 'rapide') {
      /* Un instant déjà vécu : la dernière demi-heure, ou la dernière heure si elle est entamée. */
      const start = Math.floor((now - 30 * 60000) / q) * q;
      onClose(); A().openDraft(start, start + 30 * 60000, { important: true });
    }
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 440, damping: 36 }}
      className="aime-card" role="dialog" aria-label="Créer"
    >
      <div className="aime-create-in">
        <input
          ref={ref} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && proposal?.ok) submit(); if (e.key === 'Escape') onClose(); }}
          className="aime-in" placeholder="Écrire une intention…" aria-label="Écrire une intention"
          spellCheck={false} autoComplete="off"
        />
        <span className="aime-in-hint">{proposal?.ok ? <><CornerDownLeft size={12} /> Entrée</> : <><kbd>/</kbd> commande complète</>}</span>
      </div>

      <AnimatePresence>
        {proposal?.ok && (
          <motion.button initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="aime-proposal" onClick={submit}>
            <span className="aime-proposal-l">{proposal.moment.title || 'Sans titre'}</span>
            <span className="aime-proposal-m">
              {fmtShort(proposal.moment.start, st.tz)} · {fmtTime(proposal.moment.start, st.tz, st.hour12)}
              {' → '}{fmtTime(proposal.moment.end, st.tz, st.hour12)} <em>{dur(proposal.moment.end - proposal.moment.start)}</em>
              {proposal.moment.recurrence && <em> · {describeRecurrence(proposal.moment.recurrence)}</em>}
            </span>
            <span className="aime-proposal-go">Ouvrir<ArrowRight size={12} /></span>
          </motion.button>
        )}
      </AnimatePresence>

      <div className="aime-gestures">
        {GESTURES.map((g) => (
          <button key={g.id} className="aime-gesture" onClick={() => act(g.id)}>
            <g.icon size={15} strokeWidth={1.7} />
            <span className="aime-gesture-l">{g.label}</span>
            <span className="aime-gesture-h">{g.hint}</span>
          </button>
        ))}
      </div>
      <button className="aime-card-x" onClick={onClose} aria-label="Fermer"><X size={13} /></button>
    </motion.div>
  );
}
