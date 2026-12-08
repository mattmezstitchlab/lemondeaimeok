/**
 * LA FICHE DU JOUR J — l'objet qui survit à une batterie vide.
 *
 * Inspirée de la fiche ROSACE, qui est le meilleur legs du corpus : elle porte
 *  1. le déroulé (heures, lieux, personnes),
 *  2. la LÉGENDE des statuts (on lit sans distinguer les couleurs),
 *  3. les HYPOTHÈSES assumées (trajets estimés, pas de navigation connectée),
 *  4. une empreinte du document (date de génération + version des données),
 *  5. un code de retour : la fiche se réimporte pour retrouver l'état exact.
 *
 * Rien n'est calculé ici : tout vient du programme. Aucune donnée n'est écrite.
 */
import type { Data, Moment, Settings, WeddingCfg } from './types';
import { dayStart, fmtTime } from './tz';
import { dur } from './tz';
import { legendOf, speechMeta, speechOfMoment, type MomentSpeech } from './speech';
import { dayMoments } from './forever';
import { useApp } from './store';

const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

/** Empreinte courte et stable : même programme ⇒ même code. Sert de version de la fiche. */
export function ficheFingerprint(data: Data, W: WeddingCfg, tz: string): string {
  const ms = dayMoments(data, W, tz);
  const sig = ms.map((m) => `${m.id}:${m.title}:${m.start}:${m.end}:${m.status}:${m.lived ? 'L' : '-'}:${m.venueId || ''}`).join('|');
  let h = 2166136261;
  for (let i = 0; i < sig.length; i++) { h ^= sig.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, '0');
}

const MARK = 'AIME-FICHE';

interface Row { m: Moment; speech: MomentSpeech }

function rowsOf(data: Data, W: WeddingCfg, tz: string): Row[] {
  return dayMoments(data, W, tz).map((m) => ({ m, speech: speechOfMoment(m) }));
}

/** Les hypothèses réellement contenues dans les données — jamais génériques. */
function assumptions(rows: Row[], W: WeddingCfg): string[] {
  const out: string[] = [];
  if (rows.some((r) => r.m.simulated)) out.push('Les durées de trajet sont estimées à vol d’oiseau (détour routier moyen, vitesse moyenne) : aucune navigation n’est connectée.');
  if (rows.some((r) => r.m.conditions.some((c) => !c.met))) out.push('Certains moments portent des conditions non remplies : ils sont signalés « à risque », pas annulés.');
  if (rows.some((r) => r.m.status === 'tentative')) out.push('Certains moments sont encore provisoires : un prestataire ou un participant n’a pas confirmé.');
  const imported = rows.filter((r) => r.m.source === 'ics').length;
  if (imported) out.push(`${imported} moment${imported > 1 ? 's' : ''} vien${imported > 1 ? 'nent' : 't'} d’un calendrier importé : ces heures n’ont pas été confirmées ici.`);
  if (W.venues.length === 0) out.push('Aucun lieu n’est enregistré : les lieux ne figurent pas sur cette fiche.');
  if (rows.length === 0) out.push('Le programme de la journée est vide : cette fiche ne contient que l’état civil de l’événement.');
  out.push('Les heures sont celles du fuseau réglé dans AIME ; un invité dans un autre fuseau doit convertir.');
  return out;
}

export function ficheHtml(data: Data, st: Settings, W: WeddingCfg): string {
  const tz = st.tz;
  const rows = rowsOf(data, W, tz);
  const print = ficheFingerprint(data, W, tz);
  const d = new Date(W.date);
  const dateTxt = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const legend = legendOf(rows.map((r) => r.speech));
  const venues = new Map(W.venues.map((v) => [v.id, v]));
  const people = data.people;

  const who = (m: Moment) => {
    const out: string[] = [];
    for (const p of m.participants) { const q = people[p.personId]; if (q) out.push(`${esc(q.company || q.name)}${p.rsvp === 'accepted' ? '' : ' (attente)'}`); }
    for (const r of m.resources || []) { const q = people[r]; if (q) out.push(esc(q.company || q.name)); }
    return out.join(', ');
  };

  const trs = rows.map(({ m, speech }) => {
    const meta = speechMeta(speech);
    const v = m.venueId ? venues.get(m.venueId) : undefined;
    const at = [v?.name, v?.address].filter(Boolean).map((x) => esc(String(x))).join(' · ');
    const w = who(m);
    const lv = m.lived ? ` · vécu ${fmtTime(m.lived.start, tz)}–${fmtTime(m.lived.end, tz)}` : '';
    return `<tr>
      <td class="t"><strong>${fmtTime(m.start, tz)}</strong><br><small>${fmtTime(m.end, tz)}</small></td>
      <td><strong>${esc(m.title)}</strong>${m.description ? `<br><small>${esc(m.description)}</small>` : ''}${w ? `<br><small>${w}</small>` : ''}</td>
      <td class="at">${at || '<span class="dim">—</span>'}</td>
      <td class="st"><span class="dot" style="background:${meta.color}"></span>${meta.label}${lv ? `<br><small class="dim">${esc(lv.trim())}</small>` : ''}</td>
    </tr>`;
  }).join('');

  const provs = Object.values(people).filter((p) => p.universe === 'wedding' && p.kind === 'provider');
  const provRows = provs.map((p) => {
    const calls = dayMoments(data, W, tz).filter((m) => m.participants.some((q) => q.personId === p.id) || (m.resources || []).includes(p.id));
    const first = calls[0];
    const v = first?.venueId ? venues.get(first.venueId) : undefined;
    return `<tr><td><strong>${esc(p.company || p.name)}</strong><br><small>${esc(p.trade || '')}${p.name && p.company ? ` · ${esc(p.name)}` : ''}</small></td><td>${first ? fmtTime(first.start, tz) : '<span class="dim">—</span>'}</td><td>${v ? esc(v.name) : '<span class="dim">—</span>'}</td><td>${esc(p.phone || '')}</td></tr>`;
  }).join('');

  const hosts = Object.values(people).filter((p) => p.universe === 'wedding' && p.kind === 'couple');
  const phoneList = [...provs, ...hosts].filter((p) => p.phone).map((p) => `<li><strong>${esc(p.company || p.name)}</strong> · <span class="mono">${esc(p.phone || '')}</span></li>`).join('');

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Jour J · ${esc(W.names.join(' & '))}</title><style>
  @page{size:A4 portrait;margin:12mm}
  *{box-sizing:border-box}
  body{font-family:Inter,-apple-system,'Segoe UI',Arial,sans-serif;color:#17151f;margin:0;font-size:11px;line-height:1.45;background:#fff}
  header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px solid #17151f;padding-bottom:9px}
  h1{font-family:Georgia,serif;font-weight:400;font-size:27px;margin:2px 0 3px}
  h2{font-size:10px;text-transform:uppercase;letter-spacing:1.4px;margin:16px 0 7px;border-bottom:1px solid #ddd;padding-bottom:3px}
  .kicker{font-size:8.5px;letter-spacing:2px;text-transform:uppercase;color:#6b6570}
  .meta{text-align:right;line-height:1.6;font-size:10px}
  table{border-collapse:collapse;width:100%}
  th{font-size:7.5px;text-transform:uppercase;letter-spacing:.6px;text-align:left;color:#6b6570;padding:4px 4px;border-bottom:1px solid #ddd;font-weight:600}
  td{padding:5px 4px;border-bottom:1px solid #eee;vertical-align:top}
  td.t{white-space:nowrap;width:62px;font-variant-numeric:tabular-nums}
  td.at{width:150px;font-size:10px;color:#4a4550}
  td.st{width:92px;white-space:nowrap;font-size:9.5px}
  small{font-size:9px;color:#6b6570}
  .dim{color:#9c96a1}
  .mono{font-family:ui-monospace,Menlo,monospace;font-size:10px}
  .dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px;vertical-align:1px}
  .legend{display:flex;flex-wrap:wrap;gap:9px 16px;margin-top:4px}
  .legend span{font-size:9.5px;display:inline-flex;align-items:center}
  .notes{font-size:9.5px;color:#4a4550;line-height:1.55;margin:0;padding-left:14px}
  .box{border:1px solid #ddd;padding:8px 10px;margin-top:10px;line-height:1.55;font-size:9.5px}
  .code{font-family:ui-monospace,Menlo,monospace;font-size:7.5px;word-break:break-all;color:#7d7682;display:block;margin-top:4px}
  .print{position:fixed;right:18px;bottom:18px;background:#17151f;color:#fff;border:0;border-radius:30px;padding:12px 19px;cursor:pointer;font-size:12px}
  @media print{.print{display:none}}
  </style></head><body>
  <button class="print" onclick="window.print()">Imprimer / PDF</button>
  <header>
    <div><div class="kicker">AIME · Jour J</div><h1>${esc(W.names[0])} &amp; ${esc(W.names[1])}</h1><div>${esc(dateTxt)}</div></div>
    <div class="meta"><strong>${rows.length} moment${rows.length > 1 ? 's' : ''}</strong><br>${provs.length} prestataire${provs.length > 1 ? 's' : ''}<br>Empreinte ${print}<br>Éditée le ${new Date().toLocaleDateString('fr-FR')}</div>
  </header>

  <h2>Déroulé de la journée</h2>
  ${rows.length ? `<table><thead><tr><th>Heure</th><th>Moment</th><th>Lieu</th><th>État</th></tr></thead><tbody>${trs}</tbody></table>` : '<p class="dim">Aucun moment n’est encore inscrit dans la journée.</p>'}

  <h2>Légende</h2>
  <div class="legend">${legend.map((l) => `<span><i class="dot" style="background:${l.color}"></i>${l.label}</span>`).join('')}</div>
  <p class="notes" style="margin-top:6px">${legend.map((l) => `<strong>${l.label}</strong> — ${esc(l.hint)}`).join('<br>')}</p>

  ${provRows ? `<h2>Prestataires</h2><table><thead><tr><th>Prestataire</th><th>Sur place</th><th>Lieu</th><th>Téléphone</th></tr></thead><tbody>${provRows}</tbody></table>` : ''}
  ${phoneList ? `<h2>Numéros utiles</h2><ul class="notes">${phoneList}</ul>` : ''}

  <h2>Ce que cette fiche suppose</h2>
  <ul class="notes">${assumptions(rows, W).map((a) => `<li>${esc(a)}</li>`).join('')}</ul>

  <div class="box">
    <strong>Cette fiche est une lecture, pas une source.</strong> Elle ne remplace pas le programme enregistré dans AIME.
    Elle porte une empreinte : si le programme change, l’empreinte change, et vous saurez laquelle circule.
    <span class="code">${MARK} ${print} · ${rows.length} moments · ${new Date(W.date).toISOString().slice(0, 10)} · FIN-FICHE</span>
  </div>
  </body></html>`;
}

/**
 * Lire une empreinte : la fiche retrouvée dit si elle est encore vraie.
 *
 * Un code seul ne prouve rien ; il ne vaut que comparé au programme. On répond
 * trois choses distinctes — même programme, programme changé, code illisible —
 * et jamais « authentique » : la fiche n'est pas signée.
 */
export function checkFiche(code: string): 'same' | 'changed' | 'unknown' {
  const W = useApp.getState().settings.wedding; if (!W) return 'unknown';
  const real = ficheFingerprint(useApp.getState().data, W, useApp.getState().settings.tz);
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return 'unknown';
  return clean === real ? 'same' : 'changed';
}

/** Ouvre la fiche dans une fenêtre autonome. Retourne false si le navigateur la bloque. */
export function printFiche(data: Data, st: Settings, W: WeddingCfg): boolean {
  const html = ficheHtml(data, st, W);
  const win = window.open('', '_blank', 'width=900,height=1000');
  if (!win) return false;
  win.opener = null;
  win.document.write(html);
  win.document.close();
  return true;
}
