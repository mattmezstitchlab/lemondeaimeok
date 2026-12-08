/**
 * AIME — DESIGN SYSTEM / CONTRÔLES
 * ---------------------------------
 * Les quelques contrôles que la planche utilise pour *montrer* le système :
 * curseur avec valeur et unité intégrées, segmenté, interrupteur, champ,
 * sélecteur de couleur. Ils sont écrits ici, une fois, et réutilisés dans
 * toutes les familles — c'est la démonstration la plus honnête du principe
 * « un seul composant, plusieurs usages ».
 *
 * Choix de conception, tirés de ScreenTune :
 *  - un curseur porte sa valeur dans le même contrôle (pas d'étiquette
 *    séparée à surveiller des yeux) ;
 *  - le libellé est à gauche, la valeur à droite, le rail en dessous ;
 *  - un contrôle avancé ne se distingue pas par la complexité, mais par le
 *    fait qu'il est derrière un dépliant.
 *
 * Ces composants ne sont montés QUE dans la planche. Ils n'entrent pas dans
 * l'application : la mission est de montrer le système, pas de le substituer
 * à ce qui existe déjà.
 */

import { useId, useState, type ReactNode } from 'react';

/* ------------------------------------------------------------------ curseur */

export interface CurseurProps {
  label: string;
  valeur: number;
  min: number;
  max: number;
  pas?: number;
  /** Unité affichée dans le même contrôle : 'px', 'rem', '%', 'ms'… */
  unite?: string;
  onChange: (v: number) => void;
  /** Valeur par défaut, pour le double-clic de réinitialisation. */
  defaut?: number;
  /** Aide courte, révélée sous le contrôle. */
  aide?: string;
}

/**
 * Le curseur intégré. Trois détails qui font la différence :
 *  1. la valeur est lisible AVANT d'interagir (`<output>`) ;
 *  2. le clavier la modifie par pas (flèches) et la remet par défaut
 *     (double-clic ou touche « Home ») ;
 *  3. la valeur est exprimée en unité réelle, pas en pourcentage interne.
 */
export function Curseur({ label, valeur, min, max, pas = 1, unite = '', onChange, defaut, aide }: CurseurProps) {
  const id = useId();
  return (
    <div className="ds-ctrl">
      <div className="ds-ctrl-tete">
        <label htmlFor={id} className="ds-ctrl-label">{label}</label>
        <output htmlFor={id} className="ds-ctrl-valeur" aria-live="off">
          {valeur}{unite && <span className="ds-ctrl-unite">{unite}</span>}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="ds-range"
        min={min}
        max={max}
        step={pas}
        value={valeur}
        onChange={(e) => onChange(Number(e.target.value))}
        onDoubleClick={() => defaut !== undefined && onChange(defaut)}
        onKeyDown={(e) => { if (e.key === 'Home' && defaut !== undefined) onChange(defaut); }}
        aria-valuetext={`${valeur}${unite ? ' ' + unite : ''}`}
      />
      {aide && <p className="ds-ctrl-aide">{aide}</p>}
    </div>
  );
}

/* ----------------------------------------------------------------- segmenté */

export function Segmente<T extends string>({ label, options, valeur, onChange }: {
  label: string;
  options: { id: T; nom: string }[];
  valeur: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="ds-ctrl">
      <span className="ds-ctrl-label" id={`${label}-lbl`}>{label}</span>
      <div className="ds-seg" role="radiogroup" aria-labelledby={`${label}-lbl`}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={valeur === o.id}
            className={`ds-seg-item ${valeur === o.id ? 'on' : ''}`}
            onClick={() => onChange(o.id)}
          >
            {o.nom}
          </button>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- interrupteur */

export function Interrupteur({ label, actif, onChange, aide }: {
  label: string; actif: boolean; onChange: (v: boolean) => void; aide?: string;
}) {
  return (
    <div className="ds-ctrl">
      <div className="ds-ctrl-tete">
        <span className="ds-ctrl-label">{label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={actif}
          aria-label={label}
          className={`ds-switch ${actif ? 'on' : ''}`}
          onClick={() => onChange(!actif)}
        >
          <span className="ds-switch-bille" />
        </button>
      </div>
      {aide && <p className="ds-ctrl-aide">{aide}</p>}
    </div>
  );
}

/* -------------------------------------------------------------------- champ */

export function Champ({ label, valeur, onChange, placeholder, aide, erreur }: {
  label: string; valeur: string; onChange: (v: string) => void;
  placeholder?: string; aide?: string; erreur?: string;
}) {
  const id = useId();
  const decrit = aide ? `${id}-aide` : undefined;
  return (
    <div className="ds-ctrl">
      <label htmlFor={id} className="ds-ctrl-label">{label}</label>
      <input
        id={id}
        className={`ds-input ${erreur ? 'err' : ''}`}
        value={valeur}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={decrit}
        aria-invalid={erreur ? true : undefined}
      />
      {aide && <p id={decrit} className="ds-ctrl-aide">{aide}</p>}
      {erreur && <p className="ds-ctrl-erreur" role="alert">{erreur}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------- couleur */

export function CouleurReglable({ label, valeur, onChange, origine }: {
  label: string; valeur: string; onChange: (v: string) => void; origine?: string;
}) {
  const id = useId();
  return (
    <div className="ds-ctrl">
      <div className="ds-ctrl-tete">
        <label htmlFor={id} className="ds-ctrl-label">{label}</label>
        <span className="ds-ctrl-valeur ds-mono">{valeur}</span>
      </div>
      <div className="ds-couleur">
        <input id={id} type="color" className="ds-swatch-input" value={valeur} onChange={(e) => onChange(e.target.value)} aria-label={`${label} — choisir une couleur`} />
        <span className="ds-couleur-pastille" style={{ background: valeur }} aria-hidden />
        {origine && <span className="ds-couleur-origine">{origine}</span>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- dépliant */

export function Depliant({ titre, sous, children, ouvertParDefaut }: {
  titre: string; sous?: string; children: ReactNode; ouvertParDefaut?: boolean;
}) {
  const [ouvert, setOuvert] = useState(!!ouvertParDefaut);
  return (
    <div className={`ds-depliant ${ouvert ? 'ouvert' : ''}`}>
      <button type="button" className="ds-depliant-tete" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
        <span className="ds-depliant-chevron" aria-hidden>▸</span>
        <span className="ds-depliant-titre">{titre}</span>
        {sous && <span className="ds-depliant-sous">{sous}</span>}
      </button>
      {ouvert && <div className="ds-depliant-corps">{children}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ étiquette */

export function Etat({ ton = 'neutre', children }: { ton?: 'neutre' | 'ok' | 'warn' | 'err' | 'info'; children: ReactNode }) {
  return <span className={`ds-etat ds-etat-${ton}`}>{children}</span>;
}
