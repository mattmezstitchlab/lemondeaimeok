/**
 * CADRAN — le centre (partie du disque, pas une couche posée dessus)
 * ---------------------------------------------------------------
 * Il porte, dans cet ordre de lecture :
 *
 *   1. l'heure réelle — qui ne s'arrête jamais, même quand on observe ailleurs ;
 *   2. ce qu'on observe réellement — la période, nommée par le moteur (`scales.ts`) ;
 *   3. la dimension active — c'est elle qui ouvre le sélecteur ;
 *   4. l'état de lecture — présent, ou « vous observez ».
 *
 * Trois défauts d'origine sont corrigés ici :
 *
 *   · le centre affichait la date **réelle** en grand alors que le cadran
 *     observait une autre époque — le grand texte mentait ;
 *   · il était une couche HTML posée **au-dessus** du SVG, donc hors de la
 *     figure : il ne se mettait pas à l'échelle avec elle et il débordait ;
 *   · ses tailles étaient en pixels alors que tout le reste du disque est en
 *     unités du `viewBox` — ce qui rendait le texte minuscule sur téléphone.
 *
 * RÈGLE DE CE FICHIER : tout est exprimé en unités du `viewBox` (1000 de
 * large), proportionnellement au rayon intérieur `INNER` (180). Aucun pixel.
 * Une seule conversion, à la frontière, et elle n'existe pas ici.
 */

import { useApp } from '../../lib/store';
import { useNow } from '../../lib/hooks';
import { SCALES } from '../../lib/scales';
import { dur, fmtTime, parts } from '../../lib/tz';
import { dayExtras } from '../../lib/calendars';
import { moon } from '../../lib/astro';
import { t } from '../../lib/i18n';
import { INNER } from '../../lib/geo';

const moonName = (ts: number) => moon(ts + 12 * 36e5).name;

/** Le nom de la chose observée. Ce n'est jamais la date réelle. */
function observ(scale: number, title: string, sub: string): { grand: string; petit: string } {
  if (scale <= 2) return { grand: sub, petit: title };
  if (scale === 3) return { grand: title, petit: '' };
  if (scale === 9) return { grand: title, petit: sub };
  return { grand: title, petit: sub };
}

export default function Center({ scale, compact, size, spanTitle, spanSub, pickerOpen, onOpenPicker }: {
  scale: number; compact: boolean; size: number;
  spanTitle: string; spanSub: string;
  pickerOpen: boolean; onOpenPicker: () => void;
}) {
  const st = useApp((s) => s.settings);
  const follow = useApp((s) => s.follow);
  const selected = useApp((s) => s.selected);
  const moment = useApp((s) => (s.selected ? s.preview?.[s.selected.id] ?? s.data.moments[s.selected.id] : null));
  const goNow = useApp((s) => s.goNow); const select = useApp((s) => s.select);
  const now = useNow(1000);
  const p = parts(now, st.tz);
  /* `size` ne sert pas à calculer : il sert à décider si le détail tient.
     Toutes les tailles ci-dessous sont en unités du viewBox, donc déjà
     proportionnelles à ce cadran-ci. */
  void size;

  /* ---- un moment est sélectionné : le centre devient sa fiche courte ---- */
  if (moment && selected) {
    const occStart = selected.occ || moment.start;
    const d = moment.end - moment.start;
    const left = occStart - now;
    const statut = now >= occStart + d ? 'terminé' : now >= occStart ? `en cours · ${dur(occStart + d - now)} restant` : `dans ${dur(left)}`;
    return (
      <g role="button" tabIndex={0} aria-label={`${moment.title || 'Moment'} — ${t('Quitter le moment')}`}
        style={{ cursor: 'pointer' }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); select(null); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(null); } }}>
        <circle r={INNER - 16} fill="transparent" />
        <text textAnchor="middle" y={-16} fontSize={30} fill="var(--fg)"
          style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic' }} pointerEvents="none">{tronc(moment.title || 'Nouveau moment', 24)}</text>
        <text textAnchor="middle" y={10} fontSize={19} fill="var(--dim)"
          style={{ fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums' }} pointerEvents="none">
          {fmtTime(occStart, st.tz, st.hour12)} – {fmtTime(occStart + d, st.tz, st.hour12)}
        </text>
        {!compact && <text textAnchor="middle" y={32} fontSize={17} fill="var(--glow)"
          style={{ fontFamily: 'var(--font-sans)' }} pointerEvents="none">{statut}</text>}
      </g>
    );
  }

  const SC = SCALES[Math.round(scale)];
  const dimension = (SC?.label || '').toUpperCase();
  const { grand, petit } = observ(Math.round(scale), spanTitle, spanSub);
  const timeStr = fmtTime(now, st.tz, st.hour12);

  /* La date réelle n'apparaît QUE lorsqu'on est au présent : hors du présent
     elle serait fausse, et c'est précisément ce que le brief interdit. */
  const SEMAINE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const dateReelle = `${SEMAINE[p.dow]} ${p.d} ${MOIS[p.m - 1]}`;
  const extras = (st.calSecondary || st.holidays) ? dayExtras(now, st.tz, { calSecondary: st.calSecondary, holidays: st.holidays }).join(' · ') : '';

  /* ---- proportions, en unités du disque (INNER = 180) ---- */
  /* Les tailles sont en unités du disque (rayon intérieur : 180). Elles
     restent fixes d'un cadran à l'autre — parce que le disque entier se met
     à l'échelle, un téléphone de 360 px et un écran de 1600 px voient la
     même composition, simplement plus ou moins grande. C'est ce qui manquait
     quand les tailles étaient en pixels. */
  const F_TIME = 54;
  const F_SEC = 19;
  const F_PER = 23;
  const F_SUB = 18;
  const F_DET = 15.5;
  const F_DIM = 14;
  const CHIP_H = 23;

  const timeY = -2;
  const perY = timeY + 40;
  const subY = perY + 25;
  const detY = (petit ? subY : perY) + 22;
  const chipY = -INNER + 36;
  const moonY = INNER - 30;

  const chipW = dimension.length * F_DIM * 0.92 + 34;
  const largTime = timeStr.length * F_TIME * 0.55;

  return (
    <g onPointerDown={(e) => e.stopPropagation()} style={{ cursor: 'pointer' }}
      role="group"
      aria-label={`${t('Heure réelle')} ${timeStr}. ${follow ? t('Vous observez le présent') : `${t('Vous observez')} ${grand}`}.`}>
      {/* zone de clic : le disque intérieur entier — revenir au présent */}
      <circle r={INNER - 16} fill="transparent" onClick={(e) => { e.stopPropagation(); goNow(); }} />

      {/* 1 — l'heure réelle. Elle ne s'arrête jamais, même hors du présent. */}
      <g pointerEvents="none">
        <text textAnchor="middle" x={st.showSeconds ? -10 : 0} y={timeY} fontSize={F_TIME} fill="var(--fg)"
          dominantBaseline="central"
          style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, letterSpacing: '-.04em', fontVariantNumeric: 'tabular-nums' }}>
          {timeStr}
        </text>
        {st.showSeconds && (
          <text x={largTime / 2 - 14} y={timeY - 14} fontSize={F_SEC} fill="var(--dim)" dominantBaseline="central"
            style={{ fontFamily: 'var(--font-sans)', fontVariantNumeric: 'tabular-nums', letterSpacing: '.02em' }}>
            {String(p.s).padStart(2, '0')}
          </text>
        )}
      </g>

      {/* 2 — ce qu'on observe. Le grand texte est la période, jamais la date du jour. */}
      <g pointerEvents="none">
        <text textAnchor="middle" y={perY} fontSize={F_PER} fill="var(--fg)" dominantBaseline="central"
          style={{ fontFamily: 'var(--font-sans)', fontWeight: 600, letterSpacing: '.01em', textTransform: 'capitalize' }}>{grand}</text>
        {petit && (
          <text textAnchor="middle" y={subY} fontSize={F_SUB} fill="var(--dim)" dominantBaseline="central"
            style={{ fontFamily: 'var(--font-sans)', letterSpacing: '.02em', textTransform: 'capitalize' }}>{petit}</text>
        )}
        {/* ni le présent réel ni la date du jour quand on observe ailleurs */}
        {!follow && (
          <text textAnchor="middle" y={detY} fontSize={F_DET} fill="var(--glow)" dominantBaseline="central"
            style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, letterSpacing: '.13em', textTransform: 'uppercase' }}>{t('Vous observez')}</text>
        )}
        {follow && !compact && st.showDate && Math.round(scale) >= 4 && (
          <text textAnchor="middle" y={detY} fontSize={F_DET} fill="var(--dim)" dominantBaseline="central"
            style={{ fontFamily: 'var(--font-sans)', textTransform: 'capitalize', letterSpacing: '.02em' }}>{dateReelle}</text>
        )}
        {follow && !compact && extras && (
          <text textAnchor="middle" y={detY + 18} fontSize={F_DET * 0.92} fill="var(--dim)" dominantBaseline="central"
            style={{ fontFamily: 'var(--font-sans)' }}>{tronc(extras, 44)}</text>
        )}
      </g>

      {/* 3 — la dimension active, en tête du disque : c'est elle qui ouvre le
             sélecteur. La barre permanente de dix crans n'occupe plus l'écran. */}
      <g role="button" tabIndex={0} aria-haspopup="listbox" aria-expanded={pickerOpen}
        aria-label={`${t('Dimension de temps')} : ${SC?.label || ''}. ${t('Changer de dimension')}`}
        style={{ cursor: 'pointer' }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); onOpenPicker(); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onOpenPicker(); } }}>
        <rect x={-chipW / 2} y={chipY} width={chipW} height={CHIP_H} rx={CHIP_H / 2}
          fill={pickerOpen ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 58%, transparent)'}
          stroke="var(--glow)" strokeOpacity={pickerOpen ? 1 : 0.7} strokeWidth={1} />
        <text textAnchor="middle" y={chipY + CHIP_H / 2} fontSize={F_DIM} fill="#fff" dominantBaseline="central"
          pointerEvents="none"
          style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, letterSpacing: '.14em' }}>{dimension}</text>
        <path d="M-4 -2 L0 2 L4 -2" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"
          transform={`translate(${chipW / 2 - 12} ${chipY + CHIP_H / 2}) rotate(${pickerOpen ? 180 : 0})`} pointerEvents="none" />
      </g>

      {/* La lune : un repère astronomique réel, jamais une décoration. */}
      {st.moonOn && !compact && (
        <text textAnchor="middle" y={moonY} fontSize={15} fill="var(--dim)" dominantBaseline="central" pointerEvents="none">
          <title>{moonName(now)}</title>☾ {moonName(now)}
        </text>
      )}
    </g>
  );
}

/** Tronque sans mentir : trois points, jamais une coupe muette. */
const tronc = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
