/* SOUNDTRACK — aucune plateforme n'est simulée : seuls les lecteurs intégrés officiels et les fichiers autorisés sont lus. */
import type { CueKind, CueStatus, LibItem, LiveFlag, Moment, Person, SoundLib, SourceKind, Track } from './types';

export const CUE_KIND: Record<CueKind, { fr: string; hint: string }> = {
  track: { fr: 'Morceau', hint: 'Un titre précis lancé à un instant donné.' },
  playlist: { fr: 'Playlist', hint: 'Une sélection de morceaux qui accompagne un moment.' },
  ambience: { fr: 'Ambiance sonore', hint: 'Un fond sonore discret, sans titre imposé.' },
  live: { fr: 'Intervention live', hint: 'Un artiste joue sur place.' },
  silence: { fr: 'Silence volontaire', hint: 'Aucune musique : un moment laissé au silence.' },
};
export const CUE_STATUS: Record<CueStatus, { fr: string; c: string; hint: string }> = {
  free: { fr: 'Liberté artistique', c: '#a5b4fc', hint: 'Les mariés laissent l’artiste choisir.' },
  request: { fr: 'Demande des mariés', c: '#fcd34d', hint: 'Souhait formulé, pas encore confirmé par l’artiste.' },
  proposed: { fr: 'Proposé par l’artiste', c: '#f9a8d4', hint: 'L’artiste propose, les mariés doivent valider.' },
  confirmed: { fr: 'Confirmé par l’artiste', c: '#86efac', hint: 'Engagement confirmé : il ne change pas sans accord.' },
};
export const LIVE_FLAG: Record<LiveFlag, { fr: string; c: string }> = {
  ready: { fr: 'Prêt', c: '#86efac' }, playing: { fr: 'En intervention', c: '#a5b4fc' }, done: { fr: 'Terminé', c: '#94a3b8' }, late: { fr: 'Retard', c: '#fcd34d' }, unavailable: { fr: 'Indisponible', c: '#f9a8d4' },
};
export const SOURCE: Record<SourceKind, { fr: string; c: string }> = {
  youtube: { fr: 'YouTube', c: '#fca5a5' }, spotify: { fr: 'Spotify', c: '#86efac' }, apple: { fr: 'Apple Music', c: '#f9a8d4' }, deezer: { fr: 'Deezer', c: '#c4b5fd' }, file: { fr: 'Fichier audio', c: '#7dd3fc' }, link: { fr: 'Lien', c: '#cbd5e1' }, none: { fr: 'Sans source', c: '#94a3b8' },
};

/* Bibliothèque personnalisable : rien n'est imposé — ce sont des points de départ. */
export const DEFAULT_LIB: LibItem[] = [
  { id: 'reveil', label: 'Réveil', min: 15, kind: 'ambience' }, { id: 'prepa', label: 'Préparatifs', min: 120, kind: 'playlist' }, { id: 'decouverte', label: 'Découverte des mariés', min: 10, kind: 'track' },
  { id: 'mairie_in', label: 'Entrée à la mairie', min: 3, kind: 'track' }, { id: 'cer_in', label: 'Entrée de cérémonie', min: 5, kind: 'track' }, { id: 'alliances', label: 'Échange des alliances', min: 3, kind: 'silence' },
  { id: 'signatures', label: 'Signatures', min: 8, kind: 'live' }, { id: 'cer_out', label: 'Sortie de cérémonie', min: 5, kind: 'track' }, { id: 'cocktail', label: 'Cocktail', min: 90, kind: 'playlist' },
  { id: 'sax', label: 'Saxophone live', min: 60, kind: 'live' }, { id: 'salle_in', label: 'Entrée en salle', min: 4, kind: 'track' }, { id: 'discours', label: 'Discours', min: 30, kind: 'silence' },
  { id: 'repas', label: 'Repas', min: 90, kind: 'ambience' }, { id: 'surprises', label: 'Surprises', min: 15, kind: 'track' }, { id: 'piece', label: 'Pièce montée', min: 6, kind: 'track' },
  { id: 'bal_open', label: 'Ouverture de bal', min: 5, kind: 'track' }, { id: 'parents', label: 'Danse avec les parents', min: 5, kind: 'track' }, { id: 'soiree', label: 'Soirée dansante', min: 120, kind: 'playlist' },
  { id: 'last', label: 'Dernière danse', min: 5, kind: 'track' }, { id: 'depart', label: 'Départ', min: 5, kind: 'track' }, { id: 'brunch', label: 'Brunch', min: 90, kind: 'playlist' },
];
export const libOf = (m?: SoundLib): LibItem[] => [...DEFAULT_LIB, ...(m?.lib || [])];

export const ARTIST_RE = /dj|musique|sono|chant|saxo|guitar|groupe|orchestre|violon|piano|quatuor|musicien|chanteu|harpe|accord/i;
export const isArtist = (p: Person) => p.kind === 'provider' && ARTIST_RE.test(`${p.trade || ''} ${p.role || ''} ${p.company || ''}`);
export const cuesOf = (moments: Moment[] | Record<string, Moment>): Moment[] => (Array.isArray(moments) ? moments : Object.values(moments)).filter((m) => m.ring === 'soundtrack' && m.sound).sort((a, b) => a.start - b.start);
export const fmtDur = (s?: number) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);
export const trackMap = (m?: SoundLib) => new Map((m?.tracks || []).map((t) => [t.id, t]));
export const cueTracks = (cue: Moment, m?: SoundLib): Track[] => {
  const T = trackMap(m); const ids = [...(cue.sound?.trackIds || []), ...((m?.playlists.find((p) => p.id === cue.sound?.playlistId)?.trackIds) || [])];
  return [...new Set(ids)].map((i) => T.get(i)).filter((t): t is Track => !!t);
};
export const cueTitleMusic = (cue: Moment, m?: SoundLib): { title: string } | undefined => { const t = cueTracks(cue, m); return t.length ? { title: t.length > 1 ? `${t[0].title} + ${t.length - 1}` : t[0].title } : undefined; };
export const playableTrack = (t?: Track) => (t && t.src === 'file' && t.url ? t.url : undefined);

/* ---------- lecteurs officiels : liens collés par les mariés ---------- */
export interface Embed { src: SourceKind; embed?: string; h: number }
export function detectSource(url: string): SourceKind {
  try {
    const u = new URL(url.trim()); const h = u.hostname.replace(/^www\.|^m\./, '');
    if (/(^|\.)youtube\.com$|^youtu\.be$|youtube-nocookie\.com$/.test(h)) return 'youtube';
    if (/(^|\.)spotify\.com$/.test(h)) return 'spotify';
    if (/(^|\.)music\.apple\.com$|embed\.music\.apple\.com$/.test(h)) return 'apple';
    if (/(^|\.)deezer\.com$|^deezer\.page\.link$/.test(h)) return 'deezer';
    return 'link';
  } catch { return 'link'; }
}
export function embedOf(url?: string): Embed | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim()); const h = u.hostname.replace(/^www\.|^m\./, ''); const p = u.pathname;
    if (/(^|\.)youtube\.com$|^youtu\.be$|youtube-nocookie\.com$/.test(h)) {
      const list = u.searchParams.get('list'); const id = h === 'youtu.be' ? p.slice(1).split('/')[0] : u.searchParams.get('v') || /\/(?:shorts|embed|live)\/([\w-]{6,})/.exec(p)?.[1] || '';
      if (/^[\w-]{6,}$/.test(id)) return { src: 'youtube', embed: `https://www.youtube-nocookie.com/embed/${id}${list ? `?list=${encodeURIComponent(list)}` : ''}`, h: 220 };
      if (list) return { src: 'youtube', embed: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}`, h: 220 };
      return { src: 'youtube', h: 0 };
    }
    if (/(^|\.)spotify\.com$/.test(h)) { const m = /\/(track|album|playlist|episode|artist|show)\/([A-Za-z0-9]+)/.exec(p); return m ? { src: 'spotify', embed: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, h: m[1] === 'track' || m[1] === 'episode' ? 152 : 352 } : { src: 'spotify', h: 0 }; }
    if (h === 'music.apple.com') { const m = /^\/([a-z]{2})\/(album|playlist|song|station)\/.+/i.exec(p); return m ? { src: 'apple', embed: `https://embed.music.apple.com${p}${u.search}`, h: m[2] === 'song' ? 175 : 450 } : { src: 'apple', h: 0 }; }
    if (/(^|\.)deezer\.com$/.test(h)) { const m = /\/(?:[a-z]{2}\/)?(track|album|playlist|artist)\/(\d+)/.exec(p); return m ? { src: 'deezer', embed: `https://widget.deezer.com/widget/dark/${m[1]}/${m[2]}`, h: m[1] === 'track' ? 150 : 300 } : { src: 'deezer', h: 0 }; }
  } catch { /* lien invalide */ }
  return null;
}
export const searchUrl = (kind: Exclude<SourceKind, 'file' | 'link' | 'none'>, q: string) => {
  const e = encodeURIComponent(q);
  return kind === 'youtube' ? `https://www.youtube.com/results?search_query=${e}` : kind === 'spotify' ? `https://open.spotify.com/search/${e}` : kind === 'apple' ? `https://music.apple.com/search?term=${e}` : `https://www.deezer.com/search/${e}`;
};

/* ---------- forme d'onde élégante : stable pour un id donné, jamais présentée comme l'audio réel ---------- */
export function waveBars(seed: string, n: number): number[] {
  let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  const out: number[] = []; let ph = (h % 628) / 100;
  for (let i = 0; i < n; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177); const r = ((h >>> 0) % 1000) / 1000; ph += 0.35 + r * 0.25; out.push(0.28 + 0.5 * Math.abs(Math.sin(ph)) * (0.6 + 0.4 * r) + 0.15 * r); }
  return out;
}

/* ---------- plateau audio : lecture volontaire, fondu enchaîné ---------- */
export class SoundDeck {
  private a: HTMLAudioElement | null = null; url = ''; vol = 0.8; muted = false; private tm = new Set<ReturnType<typeof setInterval>>();
  onEnd: (() => void) | null = null;
  private ramp(el: HTMLAudioElement, to: number, ms: number, done?: () => void) {
    const from = el.volume; const t0 = performance.now(); const id = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / ms); el.volume = Math.max(0, Math.min(1, from + (to - from) * p)); if (p >= 1) { clearInterval(id); this.tm.delete(id); done?.(); } }, 40); this.tm.add(id);
  }
  get playing() { return !!this.a && !this.a.paused; }
  get time() { return this.a ? { t: this.a.currentTime, d: this.a.duration || 0 } : { t: 0, d: 0 }; }
  async play(url: string, o: { loop?: boolean; fade?: number; from?: number } = {}): Promise<boolean> {
    if (this.a && this.url === url) { try { await this.a.play(); this.ramp(this.a, this.muted ? 0 : this.vol, o.fade ?? 700); return true; } catch { return false; } }
    const old = this.a; if (old) this.ramp(old, 0, o.fade ?? 900, () => { old.pause(); old.src = ''; });
    const el = new Audio(url); el.loop = !!o.loop; el.volume = 0; el.preload = 'auto'; if (o.from) el.currentTime = o.from; el.onended = () => this.onEnd?.();
    try { await el.play(); } catch { return false; }
    this.a = el; this.url = url; this.ramp(el, this.muted ? 0 : this.vol, o.fade ?? 900); return true;
  }
  pause(fade = 500) { const el = this.a; if (el) this.ramp(el, 0, fade, () => el.pause()); }
  resume() { const el = this.a; if (!el) return; void el.play().then(() => this.ramp(el, this.muted ? 0 : this.vol, 500)).catch(() => undefined); }
  setVolume(v: number) { this.vol = v; if (this.a && !this.muted) this.a.volume = v; }
  setMuted(m: boolean) { this.muted = m; if (this.a) this.ramp(this.a, m ? 0 : this.vol, 300); }
  seek(s: number) { if (this.a) this.a.currentTime = Math.max(0, s); }
  stop() { for (const id of this.tm) clearInterval(id); this.tm.clear(); if (this.a) { this.a.pause(); this.a.src = ''; this.a = null; } this.url = ''; }
}
