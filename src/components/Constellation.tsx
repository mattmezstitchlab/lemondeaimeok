import { useMemo, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Layers } from 'lucide-react';
import { useApp } from '../lib/store';
import { edgesOf, layout, lifeBounds, memoriesOf } from '../lib/forever';
import { useForever } from './ForeverCommon';
import { Avatar } from './Wedding';
import type { Person } from '../lib/types';

/**
 * LA CONSTELLATION DE VIE — une lecture, pas une seconde application.
 *
 * Tout le mécanisme existait déjà : `Person.rel` (les liens), `Person.gen`
 * (les générations), `Person.born` (les origines), `edgesOf()` (le graphe, avec
 * les liens privés retirés), `layout()` (la disposition par forces, commentée
 * « aucune hiérarchie n'est imposée »). Aucun de ces éléments n'était appelé.
 *
 * Trois principes tenus ici :
 *  1. **On ne déplace pas les coordonnées pour comparer.** Il n'y a qu'une
 *     disposition ; les options changent la *lecture* (générations, liens
 *     privés), jamais la place des personnes.
 *  2. **Un lien ne prouve rien.** Il est dessiné comme une déclaration, avec
 *     son libellé, et il peut être privé.
 *  3. **Rien n'est inventé.** Sans liens déclarés, la vue le dit et propose
 *     d'en déclarer un — elle ne fabrique pas un arbre.
 */
export default function Constellation({ onBack }: { onBack: () => void }) {
  const A = useApp.getState;
  const { people, data } = useForever();
  const [byGen, setByGen] = useState(false);
  const [showPrivate, setShowPrivate] = useState(false);
  const [sel, setSel] = useState<string | null>(null);

  /* Les personnes de l'univers courant : on ne mélange pas deux mondes. */
  /* L'univers par défaut n'est pas nommé : on compare des valeurs normalisées,
     sinon un univers absent exclut les personnes d'un univers absent. */
  const U = A().settings.universe || 'life';
  /* Même règle que la fiche Personnes : l'univers mariage est nommé explicitement,
     les personnes non marquées appartiennent à la vie. */
  const list = useMemo(() => people.filter((p) => (U === 'wedding' ? p.universe === 'wedding' : !p.universe || p.universe === 'life')), [people, U]);
  const edges = useMemo(() => edgesOf(list, showPrivate), [list, showPrivate]);
  const W = 900, H = 560;
  const pos = useMemo(() => layout(list, edges, W, H, byGen), [list, edges, byGen]);
  const selected = sel ? list.find((p) => p.id === sel) : null; // eslint-disable-line react-hooks/exhaustive-deps
  /* L'étendue réelle des vies : années de naissance connues et souvenirs conservés.
     La constellation ne cadre pas sur une décennie choisie, mais sur ce qui existe. */
  const span = useMemo(() => lifeBounds(memoriesOf(data), list), [data, list]);

  return (
    <div className="fixed inset-0 z-[70] overflow-hidden" style={{ background: 'var(--bg)', color: 'var(--fg)' }}>
      <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-3 px-4 sm:px-8 py-4">
        <button className="btn-round" onClick={onBack} aria-label="Retour"><ArrowLeft size={19} /></button>
        <button className="chip font-semibold tracking-widest" onClick={() => A().setLanding(true)} aria-label="AIME · retour à l’accueil">AIME®</button>
        <div className="min-w-0">
          <div className="kicker">Mémoire vivante</div>
          <h1 className="serif text-[1.5rem] leading-tight">Constellation de vie</h1>
          {span && <div className="text-[0.85rem] mt-0.5" style={{ color: 'var(--dim)' }}>{new Date(span.first).getFullYear()} — {new Date(span.last).getFullYear()}</div>}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button className={`chip ${byGen ? 'chip-on' : ''}`} onClick={() => setByGen(!byGen)} aria-pressed={byGen}>
            <Layers size={12} className="inline -mt-0.5 mr-1" />Générations
          </button>
          <button className={`chip ${showPrivate ? 'chip-on' : ''}`} onClick={() => setShowPrivate(!showPrivate)} aria-pressed={showPrivate}>
            {showPrivate ? <Eye size={12} className="inline -mt-0.5 mr-1" /> : <EyeOff size={12} className="inline -mt-0.5 mr-1" />}
            Liens privés
          </button>
        </div>
      </div>

      {list.length < 2 ? (
        <Empty />
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" role="img" aria-label="Constellation des personnes et de leurs liens">
          <defs>
            <radialGradient id="cg-glow"><stop offset="0%" stopColor="var(--glow)" stopOpacity=".22" /><stop offset="100%" stopColor="var(--glow)" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width={W} height={H} fill="url(#cg-glow)" opacity=".5" />
          {edges.map((e) => {
            const a = pos[e.a], b = pos[e.b]; if (!a || !b) return null;
            const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            return (
              <g key={e.id} opacity={sel && sel !== e.a && sel !== e.b ? 0.18 : e.private ? 0.35 : 0.55}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeWidth={e.private ? 0.8 : 1.1} strokeDasharray={e.private ? '4 5' : undefined} />
                <text x={mx} y={my - 5} textAnchor="middle" fontSize="9.5" fill="currentColor" opacity=".62" style={{ letterSpacing: '.02em' }}>{e.label}</text>
              </g>
            );
          })}
          {/* L'échelle des générations : les rangs réellement présents, nommés.
              Rien n'est calculé à partir du vide — un rang absent ne s'affiche pas. */}
          {byGen && (() => {
            const gens = [...new Set(list.map((p) => p.gen ?? 0))].sort((a, b) => a - b);
            if (gens.length < 2) return null;
            const y0 = 70, y1 = H - 46;
            return gens.map((g, i) => {
              const y = gens.length === 1 ? H / 2 : y0 + (i * (y1 - y0)) / (gens.length - 1);
              const n = list.filter((p) => (p.gen ?? 0) === g).length;
              return (
                <g key={`gen${g}`} opacity=".5">
                  <line x1={40} x2={W - 40} y1={y} y2={y} stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 6" />
                  <text x={44} y={y - 7} fontSize="9.5" fill="currentColor" style={{ letterSpacing: '.08em' }}>{g === 0 ? 'MA GÉNÉRATION' : g < 0 ? `${-g} AVANT` : `${g} APRÈS`} · {n}</text>
                </g>
              );
            });
          })()}
          {list.map((p) => {
            const q = pos[p.id]; if (!q) return null;
            const dim = !!sel && sel !== p.id;
            return (
              <g key={p.id} transform={`translate(${q.x} ${q.y})`} opacity={dim ? 0.35 : 1} style={{ cursor: 'pointer' }} onClick={() => setSel(sel === p.id ? null : p.id)}>
                <circle r={26} fill="var(--bg)" stroke="var(--glass-b)" />
                <circle r={26} fill="transparent" />
                {p.memorial && <circle r={30} fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 4" opacity=".5" />}
                <text y={5} textAnchor="middle" fontSize="15" fontWeight="600" fill="currentColor">{(p.name || '?').trim().charAt(0)}</text>
                <text y={44} textAnchor="middle" fontSize="11.5" fill="currentColor" opacity=".9">{(p.name || '').split(' ')[0]}</text>
                {(p.rel || []).length > 0 && <text y={58} textAnchor="middle" fontSize="9" fill="currentColor" opacity=".5">{(p.rel || []).length} lien{(p.rel || []).length > 1 ? 's' : ''}</text>}
              </g>
            );
          })}
        </svg>
      )}

      {selected && (
        <div className="absolute z-20 card" style={{ right: 20, bottom: 20, width: 'min(22rem, calc(100% - 40px))' }}>
          <div className="flex items-center gap-3">
            <Avatar p={selected} size={44} />
            <div className="min-w-0">
              <div className="font-semibold truncate">{selected.name}</div>
              <div className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>{selected.role || (selected.kind === 'provider' ? selected.company : '') || '—'}</div>
            </div>
          </div>
          {selected.born && <p className="text-[0.9rem] mt-2" style={{ color: 'var(--dim)' }}>Né·e en {selected.born}.</p>}
          {selected.memorial && <p className="text-[0.9rem] mt-2" style={{ color: 'var(--dim)' }}>Présence mémoire — déclarée par {selected.memorial.by}.</p>}
          <RelList p={selected} all={list} />
          <button className="btn-ghost w-full mt-2" onClick={() => { A().setPanel(null); A().openProfile(selected.id); }}>Ouvrir la fiche</button>
        </div>
      )}
    </div>
  );
}

function RelList({ p, all }: { p: Person; all: Person[] }) {
  const rel = p.rel || [];
  if (!rel.length) return <p className="text-[0.9rem] mt-2" style={{ color: 'var(--dim)' }}>Aucun lien déclaré.</p>;
  return (
    <ul className="mt-2 space-y-0.5">
      {rel.map((r) => (
        <li key={r.id} className="text-[0.92rem]">
          <span style={{ color: 'var(--dim)' }}>{r.label} · </span>{all.find((x) => x.id === r.to)?.name || '—'}{r.private && <span className="badge ml-1.5">privé</span>}
        </li>
      ))}
    </ul>
  );
}

function Empty() {
  const A = useApp.getState;
  return (
    <div className="absolute inset-0 flex items-center justify-center px-6">
      <div className="card text-center max-w-md py-10">
        <div className="serif text-2xl mb-2">Personne à relier, pour l’instant.</div>
        <p style={{ color: 'var(--dim)' }} className="mb-4">La constellation ne dessine que des liens déclarés. Rien n’est déduit d’un même nom ni d’un même lieu.</p>
        <button className="btn-solid" onClick={() => { A().setPanel('people'); }}>Ouvrir les personnes</button>
      </div>
    </div>
  );
}
