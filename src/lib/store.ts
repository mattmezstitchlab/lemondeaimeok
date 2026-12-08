import { create } from 'zustand';
import type { RingId as RingIdT, WeddingCfg, LiveState, SoundCue, DreamCfg, ForeverCfg, Media, Capsule, Book } from './types';
import type { Change, Data, HistoryEntry, Link, Moment, Person, Perm, Proposal, RingId, Settings, Space } from './types';
import { newMoment, uid } from './types';
import { defaultSettings } from './defaults';
import { applyChanges, baseId, chain, findConflicts, findFreeSlot, planMove, previewMap, travelMinutes } from './engine';
import { buildWedding, WEDDING_PRESETS, WEDDING_GROUPS, WEDDING_RINGS } from './wedding';
import { ensureWorld } from './worldseed';
import { demoMusic, hasDemoProgramme, seedSound } from './soundseed';
import { defaultDream } from './dream';
import { addToDate, emptyForever, foreverOf, phaseOf } from './forever';
import { instantiate, type Template } from './demo';
import { applyTheme } from './themes';
import { addDays, dur, fmtShort, fmtTime, zoned } from './tz';
import { t } from './i18n';
import { fromICS, toICS } from './ics';
import { instancesIn } from './recurrence';
import supabase from './supabase';
import { getLang, setLang } from './i18n';

const LS = 'horsloge:v1';
const ANON = 'horsloge:anon';
export type DreamTab = 'lobby' | 'poster' | 'countdown' | 'minisite';
export type ForeverTab = 'memories' | 'replay' | 'rings' | 'capsules' | 'constellation' | 'book' | 'map' | 'transmit';
export type Panel = null | 'forever' | 'dream' | 'menu' | 'search' | 'rings' | 'settings' | 'journal' | 'conflicts' | 'memory' | 'account' | 'timeline' | 'soundtrack' | 'spaces' | 'people' | 'seating' | 'person' | 'map' | 'budget' | 'scenarios' | 'sky';
export const ringsOf = (s: Settings) => (s.universe === 'wedding' && s.wedding ? s.wedding.rings : s.rings);
export const wedOn = (s: Settings) => s.universe === 'wedding' && !!s.wedding;
export const wedDefaults = (s: Settings): Partial<Moment> => (wedOn(s) ? { universe: 'wedding', ring: 'moments', resources: ['programme'], project: 'Mariage' } : {});
export interface Toast { id: string; msg: string; essential?: boolean; action?: { label: string; run: () => void } }
export interface JoinOffer { code: string; moment: Partial<Moment>; perm: Perm; rev: number }

const hex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
const code10 = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const normMoment = (m: Partial<Moment>): Moment => ({ ...newMoment({ start: m.start || 0, end: m.end || 0 }), ...m, id: m.id || uid() } as Moment);

function mergeSettings(saved: Partial<Settings> | null | undefined): Settings {
  const d = defaultSettings();
  if (!saved) return d;
  if (saved.accent === '#6366f1') saved = { ...saved, accent: d.accent };
  const s: Settings = {
    ...d, ...saved,
    categories: { ...d.categories, ...(saved.categories || {}) },
    availability: { ...d.availability, ...(saved.availability || {}) },
    rules: { ...d.rules, ...(saved.rules || {}) },
  };
  const have = new Set((s.rings || []).map((r) => r.id));
  s.rings = [...(s.rings || []), ...d.rings.filter((r) => !have.has(r.id))];
  s.spaces = saved.spaces || [];
  if (s.universe === 'wedding' && !s.wedding) s.universe = 'life';
  if (s.wedding) s.wedding = ensureWorld(s.wedding);
  return s;
}

function diff(a: Data, b: Data, label: string): HistoryEntry | null {
  const e: HistoryEntry = { id: uid(), ts: Date.now(), label, moments: {}, links: {}, people: {} };
  let n = 0;
  (['moments', 'links', 'people'] as const).forEach((k) => {
    const A = a[k] as Record<string, unknown>, B = b[k] as Record<string, unknown>;
    for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) if (A[id] !== B[id]) { (e[k] as Record<string, unknown>)[id] = [A[id] ?? null, B[id] ?? null]; n++; }
  });
  return n ? e : null;
}
function applyEntry(d: Data, e: HistoryEntry, dir: 1 | -1): Data {
  const out: Data = { moments: { ...d.moments }, links: { ...d.links }, people: { ...d.people } };
  (['moments', 'links', 'people'] as const).forEach((k) => {
    for (const [id, pair] of Object.entries(e[k] as Record<string, [unknown, unknown]>)) {
      const v = dir === 1 ? pair[1] : pair[0];
      if (v) (out[k] as Record<string, unknown>)[id] = v; else delete (out[k] as Record<string, unknown>)[id];
    }
  });
  return out;
}

async function token() { if (!supabase) return null; try { const { data } = await supabase.auth.getSession(); return data.session?.access_token ?? null; } catch { return null; } }
async function call(path: string, method = 'GET', body?: unknown) {
  const t = await token();
  const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { status: r.status, body: j });
  return j;
}

export interface AppState {
  boot: 'loading' | 'ok' | 'empty-offline';
  workspace: string; user: { id: string; email: string } | null;
  data: Data; settings: Settings; history: HistoryEntry[]; cursor: number;
  sync: 'idle' | 'saving' | 'synced' | 'offline' | 'error'; dirty: boolean; syncedAt: number; seeded: boolean; changeSeq: number;
  focus: number; follow: boolean; zoom: number; zoomTarget: number;
  selected: { id: string; occ: number } | null; selRing: RingId | null; tab: string;
  panel: Panel; panelRisk: boolean; draft: Moment | null; pin: { t: number } | null; horsLoge: boolean; art: boolean; timelineOpen: boolean;
  preview: Record<string, Moment | null> | null; proposal: Proposal | null; proposalLabel: string;
  toasts: Toast[]; queued: Toast[]; joinOffer: JoinOffer | null; cmd: string; common: string[]; setCommon: (ids: string[]) => void;
  spaceInfo: Record<string, SpaceInfo>; spaceCode: string; setSpaceCode: (c: string) => void;
  world: boolean; setWorld: (b: boolean) => void; worldOpen: boolean; worldJump: { t?: number; focus?: import('./world').WFocus } | null; openWorld: (j?: { t?: number; focus?: import('./world').WFocus }) => void; closeWorld: () => void;
  share: ShareState | null; startShare: (codes: string[], ms: number) => Promise<string | null>; stopShare: (silent?: boolean) => Promise<void>; setCastId: (id: string | undefined) => void;
  foreverSim: number | null; setForeverSim: (t: number | null) => void; foreverTab: ForeverTab; foreverFocus: { ref?: string; venueId?: string; personId?: string } | null; openForever: (tab?: ForeverTab, focus?: { ref?: string; venueId?: string; personId?: string }) => void; setForeverTab: (t: ForeverTab) => void; replayOpen: boolean; setReplay: (b: boolean) => void; constellationOpen: boolean; setConstellation: (b: boolean) => void; updateForever: (fn: (f: ForeverCfg) => ForeverCfg) => void; ensureForever: () => void;
  railOpen: boolean; setRailOpen: (b: boolean) => void;
  filtersOpen: boolean; setFiltersOpen: (b: boolean) => void;
  landing: boolean; setLanding: (b: boolean) => void; sheetPlus: boolean; setSheetPlus: (b: boolean) => void; findFree: (min: number) => void; dreamCreate: boolean; setDreamCreate: (b: boolean) => void; dreamTab: DreamTab; openDream: (tab?: DreamTab) => void; setDreamTab: (t: DreamTab) => void; trailerOpen: boolean; setTrailer: (b: boolean, start?: number) => void; trailerStart: number;
  createWorld: (i: { names: [string, string]; date: number | null; place: string; portraits: [string | undefined, string | undefined] }) => void; deleteWorld: () => void; updateDream: (p: Partial<DreamCfg>) => void;
  soundLive: boolean; soundLiveFor: string | null; setSoundLive: (b: boolean, artistId?: string | null) => void; ensureSound: () => void; createCue: (m: Partial<Moment>, forId?: string | null) => string; linkCue: (cueId: string, forId: string | null) => void;
  film: boolean; setFilm: (b: boolean) => void; liveJump: number | null; skyJump: { ts: number; lat: number; lng: number; name: string } | null;
  settingsSec: string; openSettings: (sec?: string) => void;
  profileId: string | null; mapSel: string | null; mapTab: 'lieux' | 'materiel'; peopleGroup: string; openProfile: (id: string) => void; setMapSel: (id: string | null) => void; setMapTab: (t: 'lieux' | 'materiel') => void; setPeopleGroup: (g: string) => void;
  setLive: (fn: (l: LiveState) => LiveState) => void; resetLive: () => void;
  setUniverse: (u: 'life' | 'wedding') => void; loadWedding: () => void; applyScenario: (id: string) => void; recalcTravel: (traffic: number, title?: string) => void; setWFilter: (f: Partial<WeddingCfg['filter']>) => void; setRingPreset: (on: RingIdT[]) => void;
  createSpace: (name: string, kind: string) => Promise<string | null>; joinSpace: (code: string) => Promise<string | null>; leaveSpace: (code: string) => Promise<void>; syncSpaces: () => Promise<void>;

  init: () => Promise<void>; pull: () => Promise<void>; pushNow: () => Promise<void>;
  commit: (label: string, fn: (d: Data) => Data) => HistoryEntry | null;
  undo: () => void; redo: () => void; revertEntry: (id: string) => void;
  setFocus: (t: number) => void; setZoomTarget: (z: number) => void; setZoom: (z: number) => void; goNow: () => void;
  select: (id: string | null, occ?: number) => void; reveal: (id: string, occ?: number) => void;
  /** `o.risk` ouvre la fiche Conflits directement sur les conditions en attente. */
  setPanel: (p: Panel, o?: { risk?: boolean }) => void; setPin: (t: number | null) => void; setTab: (t: string) => void; setSelRing: (r: RingId | null) => void;
  openDraft: (start: number, end: number, partial?: Partial<Moment>) => void; setDraft: (m: Moment | null) => void;
  createMoment: (m: Partial<Moment> & { start: number; end: number }, label?: string) => string;
  updateMoment: (id: string, patch: Partial<Moment>, label?: string) => void;
  deleteMoment: (id: string, occ?: number) => void; duplicateMoment: (id: string) => void;
  requestMove: (id: string, occ: number | undefined, start: number, end: number, title?: string) => void;
  setProposal: (p: Proposal | null, label?: string) => void; toggleChange: (i: number) => void; applyProposal: () => void; setPreview: (p: Record<string, Moment | null> | null) => void;
  addLink: (from: string, to: string, minGap?: number, tight?: boolean) => void; removeLink: (id: string) => void; updateLink: (id: string, patch: Partial<Link>) => void;
  upsertPerson: (p: Person) => void; removePerson: (id: string) => void;
  /**
   * Les liens entre personnes. `Person.rel` portait déjà les données ; aucune
   * action ne permettait de les écrire. Ces deux actions sont réversibles et
   * symétriques là où le sens l'exige (un parent est aussi un enfant).
   */
  /** Laisser un risque ouvert, avec sa raison. Réversible (`assumeRisk([ids], null)`). */
  assumeRisk: (momentIds: string | string[], risk: { id: string; text: string; reason?: string } | null) => void;
  addRel: (from: string, to: string, label: string, o?: { private?: boolean; mirror?: string | null }) => void;
  removeRel: (from: string, to: string, label: string, o?: { mirror?: string | null }) => void;
  setSettings: (patch: Partial<Settings>) => void; setRing: (id: RingId, patch: { on?: boolean }) => void; moveRing: (id: RingId, dir: -1 | 1) => void; setSpaces: (s: Space[]) => void;
  setHorsLoge: (b: boolean) => void; setArt: (b: boolean) => void; setTimelineOpen: (b: boolean) => void; setCmd: (s: string) => void;
  toast: (msg: string, o?: { essential?: boolean; action?: Toast['action'] }) => void; dismissToast: (id: string) => void;
  exportJSON: (includeDemo: boolean) => string; importJSON: (text: string, mode: 'merge' | 'replace') => string;
  exportICS: (includeDemo: boolean) => string; importICS: (text: string) => string;
  purgeDemo: () => void; reloadDemo: () => Promise<void>; eraseAll: () => Promise<void>;
  shareMoment: (id: string, perm: Perm) => Promise<void>; refreshShared: () => Promise<void>; acceptJoin: () => void; dismissJoin: () => void;
  signIn: (email: string, pw: string, up: boolean) => Promise<string | null>; signOut: () => Promise<void>;
}

export interface SpaceMember { id: string; self: boolean; name: string; color: string; online: boolean; updatedAt: number; personId?: string; castId?: string; loc?: { lat: number; lng: number; acc?: number | null; at: number }; until?: number }
export interface SpaceInfo { owner: boolean; members: SpaceMember[] }
interface RemoteSnap { space: { code: string; name: string; kind: string; owner: boolean }; members: { id: string; self: boolean; name: string; color: string; busy: [number, number][]; online: boolean; updatedAt: number; castId?: string; loc?: { lat: number; lng: number; acc?: number | null; at: number }; until?: number }[] }
let remoteCache: Record<string, RemoteSnap> = {};
const sigOf = (x: RemoteSnap) => JSON.stringify([x.space, x.members.map((m) => [m.id, m.name, m.color, m.busy, m.online, m.castId, m.loc?.at, m.until])]);
const isReal = <T extends { remote?: boolean }>(o: Record<string, T>) => Object.values(o).filter((x) => !x.remote);
const realData = (d: Data): Data => ({ moments: Object.fromEntries(isReal(d.moments).map((m) => [m.id, m])), people: Object.fromEntries(isReal(d.people).map((p) => [p.id, p])), links: d.links });
let spT: ReturnType<typeof setTimeout> | undefined;
const syncedHist = new Set<string>();
let pushT: ReturnType<typeof setTimeout> | undefined, saveT: ReturnType<typeof setTimeout> | undefined;
const emptyData = (): Data => ({ moments: {}, links: {}, people: {} });

export interface ShareState { codes: string[]; until: number; status: 'active' | 'denied' | 'error'; last?: { lat: number; lng: number; acc: number | null; at: number }; error?: string }
let watchId: number | null = null, pushTimer: ReturnType<typeof setInterval> | undefined, lastFix: { lat: number; lng: number; acc: number | null } | null = null, shareTok: string | null = null;
const LS_SHARE = 'horsloge:share';
async function pushFix(action: 'locshare' | 'locupdate', ms?: number) {
  const s = useApp.getState(); const sh = s.share; if (!sh || !lastFix) return;
  shareTok = await token();
  for (const code of sh.codes) { try { const r = await call('/api/space', 'POST', { action, workspace: s.workspace, code, loc: { ...lastFix }, ms, castId: s.settings.castId }); if (action === 'locshare' && r.until) useApp.setState((x) => (x.share ? { share: { ...x.share, until: Math.max(x.share.until, r.until) } } : x)); } catch (e) { if ((e as { status?: number }).status === 409 || (e as { status?: number }).status === 404) { void stopShareImpl(true); return; } } }
  useApp.setState((x) => (x.share ? { share: { ...x.share, last: { ...lastFix as { lat: number; lng: number; acc: number | null }, at: Date.now() } } } : x));
  void useApp.getState().syncSpaces();
}
async function startShareImpl(codes: string[], ms: number): Promise<string | null> {
  if (!codes.length) return 'Choisissez au moins un espace destinataire.';
  if (typeof navigator === 'undefined' || !navigator.geolocation) return 'La g\u00e9olocalisation n\u2019est pas disponible sur cet appareil.';
  await stopShareImpl(true);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition((p) => {
      lastFix = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Number.isFinite(p.coords.accuracy) ? p.coords.accuracy : null };
      useApp.setState({ share: { codes, until: Date.now() + ms, status: 'active', last: { ...lastFix, at: Date.now() } } });
      try { localStorage.setItem(LS_SHARE, JSON.stringify({ codes, until: Date.now() + ms })); } catch { /* ignore */ }
      void pushFix('locshare', ms);
      watchId = navigator.geolocation.watchPosition((q) => { lastFix = { lat: q.coords.latitude, lng: q.coords.longitude, acc: Number.isFinite(q.coords.accuracy) ? q.coords.accuracy : null }; }, () => undefined, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
      pushTimer = setInterval(() => { const sh = useApp.getState().share; if (!sh) return; if (Date.now() >= sh.until) { void stopShareImpl(false); useApp.getState().toast('Le partage de position est termin\u00e9.', { essential: true }); return; } void pushFix('locupdate'); }, 15000);
      resolve(null);
    }, (e) => { useApp.setState({ share: null }); resolve(e.code === 1 ? 'Position refus\u00e9e : autorisez la g\u00e9olocalisation dans votre navigateur.' : 'Position indisponible pour le moment.'); }, { enableHighAccuracy: true, timeout: 15000 });
  });
}
async function stopShareImpl(silent?: boolean) {
  const s = useApp.getState(); const sh = s.share;
  if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; } if (pushTimer) { clearInterval(pushTimer); pushTimer = undefined; }
  lastFix = null; try { localStorage.removeItem(LS_SHARE); } catch { /* ignore */ }
  useApp.setState({ share: null });
  if (sh) { for (const code of sh.codes) { try { await call('/api/space', 'POST', { action: 'locstop', workspace: s.workspace, code }); } catch { /* hors ligne : l'expiration serveur s'applique */ } } if (!silent) s.toast('Partage de position arr\u00eat\u00e9 : votre position n\u2019est plus visible.', { essential: true }); void s.syncSpaces(); }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => { const s = useApp.getState(); if (!s.share) return; const body = (code: string) => JSON.stringify({ action: 'locstop', workspace: s.workspace, code }); void token().then(() => undefined); for (const code of s.share.codes) { try { void fetch('/api/space', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', ...(shareTok ? { Authorization: `Bearer ${shareTok}` } : {}) }, body: body(code) }); } catch { /* ignore */ } } });
}

export const useApp = create<AppState>((set, get) => {
  const persist = () => {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const s = get();
      try { localStorage.setItem(LS, JSON.stringify({ workspace: s.workspace, data: realData(s.data), settings: s.settings, history: s.history, cursor: s.cursor, dirty: s.dirty, syncedAt: s.syncedAt, seeded: s.seeded })); } catch { /* quota */ }
    }, 250);
  };
  const markDirty = () => { set((s) => ({ dirty: true, changeSeq: s.changeSeq + 1 })); persist(); clearTimeout(pushT); pushT = setTimeout(() => void get().pushNow(), 1500); clearTimeout(spT); if (get().settings.spaces.some((x) => x.code)) spT = setTimeout(() => void get().syncSpaces(), 4000); };
  const sharePushFor = (before: Data, after: Data) => {
    for (const [id, m] of Object.entries(after.moments)) {
      if (m.shareCode && before.moments[id] !== m && (m.shareOwner || m.sharePerm === 'collab' || m.sharePerm === 'admin') && m.sharePerm !== 'private') void pushShare(m);
    }
  };
  const pushShare = async (m: Moment) => {
    try {
      const r = await call('/api/share', 'POST', { code: m.shareCode, workspace: get().workspace, moment: m, perm: m.sharePerm === 'private' ? 'read' : m.sharePerm, baseRev: m.shareRev });
      set((s) => ({ data: { ...s.data, moments: { ...s.data.moments, [m.id]: { ...s.data.moments[m.id], shareRev: r.rev } } } }));
    } catch (e) {
      const err = e as { status?: number; body?: { moment?: Partial<Moment>; rev?: number } };
      if (err.status === 409 && err.body?.moment) { applyRemote(m.id, err.body.moment, err.body.rev || 0); get().toast('Un participant a modifié ce moment : version partagée récupérée.'); }
    }
  };
  const applyRemote = (id: string, rm: Partial<Moment>, rev: number) => {
    get().commit('Mise à jour partagée', (d) => {
      const cur = d.moments[id]; if (!cur) return d;
      return { ...d, moments: { ...d.moments, [id]: { ...cur, ...rm, id, owner: cur.owner, finance: cur.finance, reminders: cur.reminders, recurrence: cur.recurrence, exdates: cur.exdates, shareCode: cur.shareCode, sharePerm: cur.sharePerm, shareOwner: cur.shareOwner, shareRev: rev, isDemo: cur.isDemo, updatedAt: Date.now() } } };
    });
  };
  const myName = () => { const s = get(); const n = (s.settings.profileName || '').trim(); return n && n !== 'Moi' ? n : s.user?.email?.split('@')[0] || 'Membre'; };
  const myBusy = () => {
    const s = get(); const now = Date.now();
    const mine = Object.values(s.data.moments).filter((m) => m.owner === 'me' && !m.remote && !m.isDemo && m.status === 'confirmed');
    return instancesIn(mine, now - 36e5, now + 60 * 864e5, s.settings.tz).map((i) => [i.start, i.end]);
  };
  const applyRemoteCache = () => {
    const s = get();
    const vis = new Map(Object.values(s.data.people).filter((p) => p.remote).map((p) => [p.id, p.visible]));
    const people: Record<string, Person> = {}, moments: Record<string, Moment> = {};
    for (const p of Object.values(s.data.people)) if (!p.remote) people[p.id] = p;
    for (const m of Object.values(s.data.moments)) if (!m.remote) moments[m.id] = m;
    const info: Record<string, SpaceInfo> = {}, membersBy: Record<string, string[]> = {};
    for (const [code, snap] of Object.entries(remoteCache)) {
      const ids: string[] = []; info[code] = { owner: snap.space.owner, members: [] };
      for (const m of snap.members) {
        const pid = `sp_${code}_${m.id}`;
        if (!m.self) {
          ids.push(pid);
          people[pid] = { id: pid, name: m.name, color: m.color, role: snap.space.name, remote: true, visible: vis.get(pid) ?? true };
          m.busy.forEach(([a, b], i) => { const mid = `spm_${code}_${m.id}_${i}`; moments[mid] = newMoment({ id: mid, owner: pid, title: 'Occupé·e', start: a, end: b, category: 'evenement', remote: true }); });
        }
        info[code].members.push({ id: m.id, self: m.self, name: m.name, color: m.color, online: m.online, updatedAt: m.updatedAt, personId: m.self ? undefined : pid, castId: m.castId, loc: m.loc, until: m.until });
      }
      membersBy[code] = ids;
    }
    set({ data: { ...s.data, people, moments }, spaceInfo: info, settings: { ...s.settings, spaces: s.settings.spaces.map((sp) => (sp.code && remoteCache[sp.code] ? { ...sp, name: remoteCache[sp.code].space.name, kind: remoteCache[sp.code].space.kind, owner: remoteCache[sp.code].space.owner, members: membersBy[sp.code] } : sp)) } });
  };
  const adopt = (r: { settings?: Settings | null; people: Person[]; moments: Moment[]; links: Link[]; history: HistoryEntry[] }) => {
    const data: Data = emptyData();
    for (const p of r.people) data.people[p.id] = p;
    for (const m of r.moments) data.moments[m.id] = normMoment(m);
    for (const l of r.links) data.links[l.id] = l;
    r.history.forEach((h) => syncedHist.add(h.id));
    set({ data, settings: mergeSettings(r.settings), history: r.history, cursor: r.history.length });
  };

  return {
    boot: 'loading', workspace: '', user: null, data: emptyData(), settings: defaultSettings(), history: [], cursor: 0,
    sync: 'idle', dirty: false, syncedAt: 0, seeded: false, changeSeq: 0,
    focus: Date.now(), follow: true, zoom: 3, zoomTarget: 3, selected: null, selRing: null, tab: 'details',
    panel: null, draft: null, pin: null, horsLoge: false, art: false, timelineOpen: false,
    panelRisk: false, preview: null, proposal: null, proposalLabel: '', toasts: [], queued: [], joinOffer: null, cmd: '', common: [], setCommon: (ids) => set({ common: ids }), spaceInfo: {}, spaceCode: '', setSpaceCode: (c) => set({ spaceCode: c }),
    world: false, setWorld: (b) => set({ world: b }), worldOpen: false, worldJump: null,
    openWorld(j) { set({ worldOpen: true, worldJump: j ?? null, film: false, horsLoge: false, panel: null, selected: null, draft: null, pin: null }); },
    closeWorld() { set({ worldOpen: false, worldJump: null }); },
    share: null, startShare: (codes, ms) => startShareImpl(codes, ms), stopShare: (silent) => stopShareImpl(silent),
    setCastId(id) { get().setSettings({ castId: id }); void get().syncSpaces(); },
    foreverSim: null, foreverTab: 'memories', foreverFocus: null, replayOpen: false, constellationOpen: false,
    setForeverSim: (t) => set({ foreverSim: t }), setForeverTab: (t) => set({ foreverTab: t }),
    openForever(tab, focus) { set((s) => ({ panel: 'forever', foreverTab: tab ?? s.foreverTab, foreverFocus: focus ?? null, selected: null, draft: null, proposal: null, film: false, worldOpen: false, horsLoge: false, landing: false, trailerOpen: false })); },
    setReplay: (b) => set({ replayOpen: b, ...(b ? { film: false, worldOpen: false, horsLoge: false, soundLive: false, trailerOpen: false, panel: null } : {}) }),
    setConstellation: (b) => set({ constellationOpen: b, ...(b ? { film: false, worldOpen: false, horsLoge: false, soundLive: false, trailerOpen: false, panel: null } : {}) }),
    updateForever(fn) { const s = get(); get().setSettings({ forever: fn(foreverOf(s.settings)) }); },
    ensureForever() {
      const s = get(); const W = s.settings.wedding; let f = s.settings.forever; const demoOn = !!W && W.isDemo !== false && hasDemoProgramme(s.data.moments);
      if (f?.lifeDemo === false || !demoOn) { if (!f && W) set({ settings: { ...s.settings, forever: emptyForever() } }); return; }
      if (f?.lifeDemo) return;
      const mo = { ...s.data.moments }; const pe = { ...s.data.people }; const nm = (n: string) => Object.values(pe).find((p) => p.name === n)?.id;
      const add = (mid: string, x: Omit<Media, 'ts' | 'auth'>) => { const m = mo[mid]; if (!m || m.media.some((y) => y.id === x.id)) return; mo[mid] = { ...m, media: [...m.media, { ...x, ts: m.start, at: m.start, auth: 'demo' }] }; };
      const lea = nm('Léa Fontaine'), ines = nm('Inès Carvalho');
      add('wm_firstlook', { id: 'fm_ph1', kind: 'photo', url: '/demo/fiancailles.jpg', caption: 'Le first look (illustration de démonstration)', vis: 'shared', by: 'Illustration' });
      add('wm_laique', { id: 'fm_ph2', kind: 'photo', url: '/demo/domaine.jpg', caption: 'Le domaine au moment de la cérémonie (illustration)', vis: 'shared', by: 'Illustration' });
      add('wm_laique', { id: 'fm_tx1', kind: 'text', text: 'Exemple de message d’invité : « Merci de nous avoir réunis ici. » (démonstration, texte fictif)', by: 'Léa Fontaine (fictive)', vis: 'shared', people: lea ? [lea] : [] });
      add('wm_discours', { id: 'fm_tx2', kind: 'text', text: 'Exemple de discours de témoin à compléter : le vrai texte remplacera celui-ci (démonstration).', by: 'Inès Carvalho (fictive)', vis: 'family', people: ines ? [ines] : [] });
      add('wm_diner', { id: 'fm_ph3', kind: 'photo', url: '/demo/anniversaire.jpg', caption: 'La table du dîner (illustration)', vis: 'shared', by: 'Illustration' });
      add('wm_bal', { id: 'fm_au1', kind: 'audio', url: '/demo/audio/premiere-danse.wav', caption: 'Première danse · composition de démonstration', name: 'Première danse', by: 'Nuit Blanche Sono (démo)', vis: 'family' });
      const rel = (a: string, b: string, label: string, id: string) => { if (pe[a] && pe[b] && !(pe[a].rel || []).some((r) => r.id === id)) pe[a] = { ...pe[a], rel: [...(pe[a].rel || []), { id, to: b, label }] }; };
      rel('wp_cm', 'wp_camille', 'Parent', 'dr1'); rel('wp_cp', 'wp_camille', 'Parent', 'dr2'); rel('wp_gm', 'wp_gabriel', 'Parent', 'dr3'); rel('wp_gp', 'wp_gabriel', 'Parent', 'dr4'); rel('wp_camille', 'wp_gabriel', 'Mariés', 'dr5'); rel('wp_w1', 'wp_camille', 'Ami·e', 'dr6'); rel('wp_w3', 'wp_gabriel', 'Ami·e', 'dr7'); rel('wp_cm', 'wp_gm', 'Famille choisie', 'dr8');
      for (const [id, g] of [['wp_cm', -1], ['wp_cp', -1], ['wp_gm', -1], ['wp_gp', -1], ['wp_camille', 0], ['wp_gabriel', 0], ['wp_w1', 0], ['wp_w3', 0]] as const) if (pe[id] && pe[id].gen == null) pe[id] = { ...pe[id], gen: g };
      const wd = W as WeddingCfg; const cap: Capsule = { id: 'cap_demo1', title: 'Exemple · une lettre pour le premier anniversaire', author: pe.wp_camille?.name || 'Camille', authorId: 'wp_camille', to: pe.wp_gabriel?.name || 'Gabriel', toId: 'wp_gabriel', text: 'Capsule d’exemple (démonstration) : le vrai message de l’auteur remplacera ce texte. Une capsule reste modifiable par son auteur tant qu’elle n’est pas ouverte.', media: [], openAt: addToDate(wd.date, { years: 1 }, s.settings.tz), preset: 'y1', perm: 'recipient', created: Date.now(), from: 'own', demo: true };
      const book: Book = { title: 'Notre livre de vie', subtitle: 'Exemple de démonstration', order: 'chrono', chapters: [{ id: 'bk_m', title: 'Notre mariage', theme: 'mariage', text: 'Chapitre d’exemple : il se compose des souvenirs que vous choisissez de garder.', items: ['wm_firstlook:fm_ph1', 'wm_laique:fm_ph2', 'wm_laique:fm_tx1', 'wm_diner:fm_ph3', 'wm_bal:fm_au1'].map((r) => ({ ref: r })), demo: true }, { id: 'bk_t', title: 'Ce que nous souhaitons transmettre', theme: 'transmettre', text: '', items: [], demo: true }] };
      const rings = wd.rings.some((r) => r.id === 'memories' && r.on) ? wd.rings : wd.rings.map((r) => (r.id === 'memories' ? { ...r, on: true } : r));
      set({ data: { ...s.data, moments: mo, people: pe }, settings: { ...s.settings, wedding: { ...wd, rings }, forever: { ...(f ?? emptyForever()), lifeDemo: true, ringOn: true, capsules: [...(f?.capsules || []).filter((c) => !c.demo), cap], book: f?.book.chapters.length ? f.book : book } } }); markDirty();
    },
    railOpen: false, setRailOpen: (b) => set({ railOpen: b }),
    filtersOpen: false, setFiltersOpen: (b) => set({ filtersOpen: b }),
    landing: false, setLanding(b) {
      const s = get();
      if (b && (s.draft || s.proposal) && !window.confirm('Revenir à l’accueil sans valider le brouillon ou la proposition ?')) return;
      if (b && s.horsLoge) get().setHorsLoge(false);
      set(b ? { landing: true, panel: null, selected: null, draft: null, proposal: null, preview: null, pin: null, sheetPlus: false, railOpen: false, filtersOpen: false, art: false, film: false, replayOpen: false, constellationOpen: false, worldOpen: false, worldJump: null, soundLive: false, soundLiveFor: null, dreamCreate: false, trailerOpen: false, foreverSim: null } : { landing: false });
    },
    sheetPlus: false,
    setSheetPlus(b) { set({ sheetPlus: b }); },
    /* « + » → temps libre : la première plage où le moteur ne voit personne. Aucune création implicite. */
    findFree(min) {
      const s = get();
      const slot = findFreeSlot(s.data, s.settings, min * 60000, Math.max(Date.now(), s.follow ? Date.now() : s.focus));
      if (!slot) { get().toast(t('Aucune plage libre dans les trois prochaines semaines — vérifiez vos disponibilités.'), { essential: true, action: { label: t('Réglages'), run: () => get().openSettings('general') } }); return; }
      get().toast(`${fmtShort(slot.start, s.settings.tz)} · ${fmtTime(slot.start, s.settings.tz, s.settings.hour12)} — ${dur(slot.end - slot.start)} ${t('de temps libre')}`, { action: { label: t('Poser ce moment'), run: () => get().openDraft(slot.start, slot.end) } });
      set({ focus: slot.start, follow: false, zoomTarget: 2 });
    },
    dreamCreate: false, setDreamCreate: (b) => { if (b) { try { localStorage.setItem('hl:landing', '1'); } catch { /* ignore */ } } set({ dreamCreate: b }); },
    dreamTab: 'lobby', setDreamTab: (t) => set({ dreamTab: t }),
    openDream(tab) { try { localStorage.setItem('hl:landing', '1'); } catch { /* ignore */ } set((s) => ({ panel: 'dream', dreamTab: tab ?? s.dreamTab, landing: false, selected: null, draft: null, proposal: null, film: false, worldOpen: false, horsLoge: false })); },
    trailerOpen: false, trailerStart: -1, setTrailer: (b, start) => set({ trailerOpen: b, trailerStart: start ?? -1, ...(b ? { film: false, worldOpen: false, horsLoge: false, soundLive: false } : {}) }),
    updateDream(p) { const s = get(); const W = s.settings.wedding; if (!W) return; const base = W.dream ?? defaultDream(W.names, W.date, true, '', s.settings.tz, W.isDemo !== false); get().setSettings({ wedding: { ...W, dream: { ...base, ...p } } }); },
    createWorld(inp) {
      const s = get(); const tz = s.settings.tz; const known = inp.date != null; const n = new Date(); const date = known ? (inp.date as number) : zoned(n.getFullYear() + 1, n.getMonth() + 1, n.getDate(), 14, 0, 0, tz);
      const moments = Object.fromEntries(Object.entries(s.data.moments).filter(([, m]) => !(m.universe === 'wedding' && m.isDemo))); const links = Object.fromEntries(Object.entries(s.data.links).filter(([, l]) => !l.isDemo));
      const people = Object.fromEntries(Object.entries(s.data.people).filter(([, p]) => !(p.universe === 'wedding' && p.isDemo)));
      const mkp = (name: string, color: string, photo?: string): Person => ({ id: `wp_${uid().slice(0, 8)}`, name, color, kind: 'couple', role: 'Marié·e', photo, universe: 'wedding', rsvp: 'accepted', visible: true });
      const a = mkp(inp.names[0], '#f9a8d4', inp.portraits[0]), b = mkp(inp.names[1], '#93c5fd', inp.portraits[1]); people[a.id] = a; people[b.id] = b;
      const W: WeddingCfg = { isDemo: false, names: inp.names, date, budget: 0, guestsTarget: 0, rings: WEDDING_RINGS.map((r) => ({ ...r })), venues: [], equipment: [], scenarios: [], groups: WEDDING_GROUPS.map((g) => (g.id === 'fam-camille' ? { ...g, name: `Famille de ${inp.names[0]}` } : g.id === 'fam-gabriel' ? { ...g, name: `Famille de ${inp.names[1]}` } : g)), filter: {}, plans: {}, music: { tracks: [], playlists: [], lib: [] }, dream: defaultDream(inp.names, date, known, inp.place, tz, false) };
      set({ data: { moments, people, links }, settings: { ...s.settings, universe: 'wedding', wedding: W }, focus: date, follow: false, zoomTarget: 3, selected: null, draft: null, proposal: null, selRing: null });
      markDirty();
    },
    deleteWorld() {
      const s = get(); const moments = Object.fromEntries(Object.entries(s.data.moments).filter(([, m]) => m.universe !== 'wedding')); const people = Object.fromEntries(Object.entries(s.data.people).filter(([, p]) => p.universe !== 'wedding'));
      const links = Object.fromEntries(Object.entries(s.data.links).filter(([, l]) => moments[l.from] && moments[l.to]));
      set({ data: { moments, people, links }, settings: { ...s.settings, universe: 'life', wedding: undefined }, panel: null, focus: Date.now(), follow: true, zoomTarget: 3, selected: null, draft: null, proposal: null, selRing: null, trailerOpen: false }); markDirty();
    },
    soundLive: false, soundLiveFor: null, setSoundLive: (b, artistId) => set({ soundLive: b, soundLiveFor: b ? artistId ?? null : null, ...(b ? { film: false, worldOpen: false, horsLoge: false, panel: null, selected: null, draft: null } : {}) }),
    createCue(m, forId) {
      const base = forId ? get().data.moments[forId] : undefined;
      const nm = normMoment({ ...newMoment({ start: m.start as number, end: m.end as number }), ...m, ring: 'soundtrack', universe: 'wedding', category: 'moment', project: 'Mariage', updatedAt: Date.now(), sound: { ...(m.sound as SoundCue), forMoment: base?.id, offset: base ? (m.start as number) - base.start : undefined } });
      const lid = uid();
      get().commit(`Intervention musicale « ${nm.title || 'Musique'} »`, (d) => ({ ...d, moments: { ...d.moments, [nm.id]: nm }, links: base ? { ...d.links, [lid]: { id: lid, from: base.id, to: nm.id, minGap: 0, tight: false, sync: true } } : d.links }));
      return nm.id;
    },
    linkCue(cueId, forId) {
      get().commit('Rattacher une musique à un moment', (d) => {
        const c = d.moments[cueId]; if (!c?.sound) return d; const base = forId ? d.moments[forId] : undefined;
        const links = Object.fromEntries(Object.entries(d.links).filter(([, l]) => !(l.to === cueId && l.sync))); const lid = uid();
        if (base) links[lid] = { id: lid, from: base.id, to: cueId, minGap: 0, tight: false, sync: true };
        return { ...d, links, moments: { ...d.moments, [cueId]: { ...c, updatedAt: Date.now(), sound: { ...c.sound, forMoment: base?.id, offset: base ? c.start - base.start : undefined } } } };
      });
    },
    ensureSound() {
      const s = get(); const W = s.settings.wedding; if (!W || W.music) return;
      if (!hasDemoProgramme(s.data.moments)) { get().setSettings({ wedding: { ...W, music: { tracks: [], playlists: [], lib: [] } } }); return; }
      const sd = seedSound(W.date, s.settings.tz, s.data.people, s.data.moments); const moments = { ...s.data.moments }, people = { ...s.data.people }, links = { ...s.data.links };
      sd.moments.forEach((m) => { if (!moments[m.id]) moments[m.id] = m; }); sd.people.forEach((p) => { people[p.id] = p; }); sd.links.forEach((l) => { links[l.id] = l; });
      set({ data: { moments, people, links }, settings: { ...s.settings, wedding: ensureWorld({ ...W, music: demoMusic() }) } }); markDirty();
    },
    film: false, liveJump: null, skyJump: null,
    setFilm(b) { if (b) { if (get().settings.universe !== 'wedding') get().setUniverse('wedding'); set({ film: true, horsLoge: false, panel: null, selected: null, draft: null, pin: null }); } else set({ film: false }); },
    settingsSec: 'general', openSettings: (sec) => set({ panel: 'settings', settingsSec: sec || get().settingsSec, selected: null, draft: null, proposal: null }),
    profileId: null, mapSel: null, mapTab: 'lieux', peopleGroup: '',
    openProfile: (id) => set({ profileId: id, panel: 'person' }), setMapSel: (id) => set({ mapSel: id }), setMapTab: (t) => set({ mapTab: t }), setPeopleGroup: (g) => set({ peopleGroup: g }),

    async init() {
      let local: { workspace: string; data: Data; settings: Settings; history: HistoryEntry[]; cursor: number; dirty: boolean; syncedAt: number; seeded: boolean } | null = null;
      try { local = JSON.parse(localStorage.getItem(LS) || 'null'); } catch { local = null; }
      let anon = localStorage.getItem(ANON);
      if (!anon) { anon = 'a_' + hex(20); localStorage.setItem(ANON, anon); }
      let ws = local?.workspace || anon;
      let user: AppState['user'] = null;
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) { user = { id: data.session.user.id, email: data.session.user.email || '' }; ws = 'u_' + user.id; }
        supabase.auth.onAuthStateChange((ev, session) => {
          const u = session?.user;
          if (ev === 'SIGNED_IN' && u && get().workspace !== 'u_' + u.id) {
            set({ user: { id: u.id, email: u.email || '' }, workspace: 'u_' + u.id, dirty: true, seeded: true });
            void get().pull(); get().toast('Compte connecté : vos moments sont désormais liés à votre compte.', { essential: true });
          }
        });
      }
      if (local && local.workspace === ws) {
        const d = emptyData();
        for (const m of Object.values(local.data.moments)) d.moments[m.id] = normMoment(m);
        d.links = local.data.links || {}; d.people = local.data.people || {};
        local.history.forEach((h) => syncedHist.add(h.id));
        set({ workspace: ws, user, data: d, settings: mergeSettings(local.settings), history: local.history || [], cursor: local.cursor ?? local.history.length, dirty: !!local.dirty, syncedAt: local.syncedAt || 0, seeded: !!local.seeded, boot: 'ok' });
      } else set({ workspace: ws, user });
      applyTheme(get().settings.theme, get().settings.accent);
      const sc = new URLSearchParams(location.search).get('s');
      if (sc && /^[A-Za-z0-9]{6,24}$/.test(sc)) { set({ spaceCode: sc.toLowerCase(), panel: 'spaces' }); history.replaceState(null, '', location.pathname); }
      const p = new URLSearchParams(location.search).get('m');
      if (p && /^[A-Za-z0-9]{6,24}$/.test(p)) {
        try { const r = await call(`/api/share?code=${p}`); set({ joinOffer: { code: p, moment: r.moment, perm: r.perm, rev: r.rev } }); } catch (e) { get().toast((e as Error).message, { essential: true }); }
        history.replaceState(null, '', location.pathname);
      }
      await get().pull();
      void get().refreshShared();
      void get().syncSpaces();
      try { const old = JSON.parse(localStorage.getItem(LS_SHARE) || 'null') as { codes: string[]; until: number } | null; if (old) { localStorage.removeItem(LS_SHARE); for (const code of old.codes) await call('/api/space', 'POST', { action: 'locstop', workspace: get().workspace, code }).catch(() => undefined); get().toast('Votre partage de position a \u00e9t\u00e9 interrompu \u00e0 la fermeture de l\u2019application. Relancez-le si besoin.', { essential: true }); } } catch { /* ignore */ }
    },

    async pull() {
      const s0 = get();
      try {
        const r = await call(`/api/workspace?id=${encodeURIComponent(s0.workspace)}`);
        const s = get();
        if (!r.seeded && r.template) {
          const inst = instantiate(r.template as Template, s.settings.tz, Date.now());
          const data: Data = { moments: { ...inst.data.moments, ...s.data.moments }, links: { ...inst.data.links, ...s.data.links }, people: { ...inst.data.people, ...s.data.people } };
          const settings = { ...s.settings, spaces: [...s.settings.spaces, ...inst.spaces] };
          set({ data, settings, seeded: true, boot: 'ok' }); markDirty();
        } else if (r.seeded) {
          if (!s.dirty && (r.updatedAt > s.syncedAt || !Object.keys(s.data.moments).length)) { adopt(r); set({ seeded: true, syncedAt: r.updatedAt, dirty: false }); persist(); }
          else if (s.dirty) { set({ seeded: true }); void get().pushNow(); }
          set({ boot: 'ok' });
        } else set({ boot: 'ok' });
        if (Object.keys(remoteCache).length) applyRemoteCache();
        applyTheme(get().settings.theme, get().settings.accent);
        if (get().sync !== 'saving') set({ sync: 'synced' });
      } catch {
        set((s) => ({ sync: 'offline', boot: Object.keys(s.data.moments).length || s.seeded ? 'ok' : 'empty-offline' }));
      }
    },

    async pushNow() {
      const s = get();
      if (!s.workspace) return;
      if (!navigator.onLine) { set({ sync: 'offline' }); return; }
      const seq = s.changeSeq;
      set({ sync: 'saving' });
      try {
        const fresh = s.history.filter((h) => !syncedHist.has(h.id));
        const r = await call('/api/workspace', 'POST', { id: s.workspace, settings: s.settings, people: isReal(s.data.people), moments: isReal(s.data.moments), links: Object.values(s.data.links), history: fresh, historyIds: s.history.map((h) => h.id), seeded: s.seeded });
        fresh.forEach((h) => syncedHist.add(h.id));
        if (get().changeSeq === seq) set({ dirty: false, sync: 'synced', syncedAt: r.updatedAt }); else { set({ syncedAt: r.updatedAt }); markDirty(); }
        persist();
      } catch { set({ sync: navigator.onLine ? 'error' : 'offline' }); }
    },

    commit(label, fn) {
      const s = get();
      const after = fn(s.data);
      if (after === s.data) return null;
      const e = diff(s.data, after, label);
      if (!e) return null;
      let history = s.history.slice(0, s.cursor); history.push(e);
      if (history.length > 150) history = history.slice(-150);
      set({ data: after, history, cursor: history.length });
      sharePushFor(s.data, after);
      markDirty();
      return e;
    },
    undo() {
      const s = get(); if (s.cursor <= 0) { s.toast('Rien à annuler.'); return; }
      const e = s.history[s.cursor - 1];
      const nd = applyEntry(s.data, e, -1); set({ data: nd, cursor: s.cursor - 1 }); sharePushFor(s.data, nd); markDirty();
      get().toast(`Annulé : ${e.label}`, { action: { label: 'Rétablir', run: () => get().redo() } });
    },
    redo() {
      const s = get(); if (s.cursor >= s.history.length) return;
      const e = s.history[s.cursor];
      const nd = applyEntry(s.data, e, 1); set({ data: nd, cursor: s.cursor + 1 }); sharePushFor(s.data, nd); markDirty();
      get().toast(`Rétabli : ${e.label}`);
    },
    revertEntry(id) {
      const e = get().history.find((h) => h.id === id); if (!e) return;
      get().commit(`Restauration : ${e.label}`, (d) => applyEntry(d, e, -1));
      get().toast(`Restauré : ${e.label}`, { action: { label: 'Annuler', run: () => get().undo() } });
    },

    setFocus: (t) => set({ focus: t, follow: false }),
    setZoomTarget: (z) => set({ zoomTarget: Math.max(0, Math.min(9, z)) }),
    setZoom: (z) => set({ zoom: Math.max(0, Math.min(9, z)) }),
    goNow() { set({ focus: Date.now(), follow: true, zoomTarget: 3, pin: null }); },
    select(id, occ) { set(id ? { selected: { id, occ: occ ?? 0 }, draft: null, pin: null, tab: 'details' } : { selected: null }); },
    reveal(id, occ) {
      const m = get().data.moments[id]; if (!m) return;
      set({ focus: occ ?? m.start, follow: false, zoomTarget: 3, selected: { id, occ: occ ?? 0 }, panel: null, draft: null, pin: null, tab: 'details' });
    },
    setPanel: (p, o) => set({ panel: p, panelRisk: !!o?.risk }),
    setPin: (t) => set({ pin: t == null ? null : { t } }),
    setTab: (t) => set({ tab: t }),
    setSelRing: (r) => set({ selRing: r }),
    openDraft(start, end, partial) { set({ draft: newMoment({ start, end, ...wedDefaults(get().settings), ...partial }), selected: null, pin: null, panel: null, tab: 'details' }); },
    setDraft: (m) => set({ draft: m }),

    createMoment(m, label) {
      const nm = normMoment({ ...newMoment({ start: m.start, end: m.end }), ...m, updatedAt: Date.now() });
      get().commit(label || `Créer « ${nm.title || 'Moment'} »`, (d) => ({ ...d, moments: { ...d.moments, [nm.id]: nm } }));
      return nm.id;
    },
    updateMoment(id, patch, label) {
      get().commit(label || `Modifier « ${get().data.moments[id]?.title || ''} »`, (d) => {
        const m = d.moments[id]; if (!m) return d;
        return { ...d, moments: { ...d.moments, [id]: { ...m, ...patch, updatedAt: Date.now() } } };
      });
    },
    deleteMoment(id, occ) {
      const m = get().data.moments[id]; if (!m) return;
      if (m.recurrence && occ) { get().updateMoment(id, { exdates: [...m.exdates, occ] }, `Supprimer une occurrence de « ${m.title} »`); }
      else {
        get().commit(`Supprimer « ${m.title} »`, (d) => {
          const moments = { ...d.moments }; delete moments[id];
          const links = Object.fromEntries(Object.entries(d.links).filter(([, l]) => l.from !== id && l.to !== id));
          return { ...d, moments, links };
        });
        if (m.shareCode && m.shareOwner) void call('/api/share', 'DELETE', { code: m.shareCode, workspace: get().workspace }).catch(() => undefined);
      }
      set({ selected: null });
      get().toast(`« ${m.title} » supprimé`, { action: { label: 'Annuler', run: () => get().undo() } });
    },
    duplicateMoment(id) {
      const m = get().data.moments[id]; if (!m) return;
      const tz = get().settings.tz;
      const c = normMoment({ ...m, id: uid(), title: `${m.title} (copie)`, start: addDays(m.start, 1, tz), end: addDays(m.start, 1, tz) + (m.end - m.start), shareCode: null, shareOwner: false, sharePerm: 'private', messages: [], exdates: [], isDemo: false, participants: m.participants.map((p) => ({ ...p, rsvp: 'pending' as const })), status: m.participants.length ? 'tentative' : m.status, createdAt: Date.now(), updatedAt: Date.now() });
      get().commit(`Dupliquer « ${m.title} »`, (d) => ({ ...d, moments: { ...d.moments, [c.id]: c } }));
      set({ selected: { id: c.id, occ: 0 }, focus: c.start });
      get().toast('Moment dupliqué au lendemain.', { action: { label: 'Annuler', run: () => get().undo() } });
    },

    requestMove(id, occ, start, end, title) {
      const s = get();
      const plan = planMove(s.data, s.settings, id, occ, start, end, title);
      if (!plan) return;
      const base = s.data.moments[id];
      const before = findConflicts(s.data, s.settings, start - 864e5, end + 864e5).filter((c) => c.a.startsWith(id) || (c.b || '').startsWith(id)).length;
      const eff = applyChanges(s.data, plan.changes);
      const after = findConflicts(eff, s.settings, start - 864e5, end + 864e5).filter((c) => c.hard && (baseId(c.a) === id || baseId(c.b || '') === id || plan.changes.some((ch) => ch.id === baseId(c.a)))).length;
      const trivial = !(title || '').startsWith('Simulation') && plan.changes.length === 1 && !plan.confirmPeople.length && !plan.notes.length && after <= before && base?.recurrence == null;
      if (trivial) { get().setProposal(plan, `Déplacer « ${base?.title} »`); get().applyProposal(); }
      else get().setProposal(plan, `Déplacer « ${base?.title} »`);
    },
    setProposal(p, label) { set({ proposal: p, proposalLabel: label || p?.title || '', preview: p ? previewMap(p.changes) : null }); },
    toggleChange(i) {
      const p = get().proposal; if (!p) return;
      const changes = p.changes.map((c, k) => (k === i && !c.locked && c.tag !== 'primary' ? { ...c, checked: !c.checked } : c));
      set({ proposal: { ...p, changes }, preview: previewMap(changes) });
    },
    applyProposal() {
      const p = get().proposal; if (!p) return;
      const label = get().proposalLabel || p.title;
      const e = get().commit(label, (d) => {
        const nd = applyChanges(d, p.changes);
        const links = { ...nd.links };
        for (const l of p.newLinks || []) { const id = uid(); links[id] = { id, ...l }; }
        return { ...nd, links };
      });
      set({ proposal: null, preview: null });
      if (e) get().toast(label, { action: { label: 'Annuler', run: () => get().undo() } });
    },
    setPreview: (p) => set({ preview: p }),

    addLink(from, to, minGap = 0, tight = false) {
      if (from === to) return;
      const d = get().data;
      if (Object.values(d.links).some((l) => l.from === from && l.to === to)) { get().toast('Ce lien existe déjà.'); return; }
      if (Object.values(d.links).some((l) => l.from === to && l.to === from)) { get().toast('Dépendance circulaire refusée.'); return; }
      const id = uid();
      get().commit('Créer une dépendance', (x) => ({ ...x, links: { ...x.links, [id]: { id, from, to, minGap, tight } } }));
    },
    removeLink(id) { get().commit('Retirer une dépendance', (d) => { const links = { ...d.links }; delete links[id]; return { ...d, links }; }); },
    updateLink(id, patch) { get().commit('Modifier une dépendance', (d) => (d.links[id] ? { ...d, links: { ...d.links, [id]: { ...d.links[id], ...patch } } } : d)); },

    upsertPerson(p) { get().commit(`Personne : ${p.name}`, (d) => ({ ...d, people: { ...d.people, [p.id]: p } })); },
    assumeRisk(momentIds, risk) {
      const ids = Array.isArray(momentIds) ? momentIds : [momentIds];
      const m = get().data.moments[ids[0]]; if (!m) return;
      /* L'horodatage est fixé ICI, jamais dans le calcul : `commit` peut rejouer le calcul
         pour vérifier qu'il est pur — un `Date.now()` à l'intérieur produirait un état
         différent du diff, et le diff écraserait sa propre écriture. */
      const at = Date.now();
      get().commit(risk ? `Risque assumé : « ${m.title} »` : `Risque réexaminé : « ${m.title} »`, (d) => {
        /* Un conflit se range sur l'un des deux moments concernés : on l'efface des deux. */
        const moments: Data['moments'] = { ...d.moments };
        for (const id of ids) {
          const cur = moments[id]; if (!cur) continue;
          /* `risk === null` veut dire « réexaminer » : on lève tous les risques assumés
             portant cet identifiant de conflit, et seulement eux. */
          const keep = risk ? (cur.assumed || []).filter((x) => x.id !== risk.id) : [];
          moments[id] = { ...cur, assumed: risk ? [...keep, { id: risk.id, text: risk.text, reason: risk.reason, at }] : keep };
        }
        return { ...d, moments };
      });
    },
    addRel(from, to, label, o) {
      const d0 = get().data; const a = d0.people[from], b = d0.people[to];
      if (!a || !b || from === to) return;
      get().commit(`Lien : ${a.name} — ${b.name}`, (d) => {
        const people = { ...d.people };
        const add = (id: string, other: string, lab: string) => {
          const p = people[id]; if (!p) return;
          if ((p.rel || []).some((r) => r.to === other && r.label === lab)) return;
          people[id] = { ...p, rel: [...(p.rel || []), { id: uid(), to: other, label: lab, private: o?.private || undefined }] };
        };
        add(from, to, label);
        if (o?.mirror) add(to, from, o.mirror);
        return { ...d, people };
      });
    },
    removeRel(from, to, label, o) {
      const d0 = get().data; const a = d0.people[from], b = d0.people[to];
      if (!a || !b) return;
      get().commit(`Lien retiré : ${a.name} — ${b.name}`, (d) => {
        const people = { ...d.people };
        const drop = (id: string, other: string, lab: string) => {
          const p = people[id]; if (!p) return;
          people[id] = { ...p, rel: (p.rel || []).filter((r) => !(r.to === other && r.label === lab)) };
        };
        drop(from, to, label);
        if (o?.mirror) drop(to, from, o.mirror);
        return { ...d, people };
      });
    },
    removePerson(id) {
      get().commit('Retirer une personne', (d) => {
        const people = { ...d.people }; delete people[id];
        const moments: Record<string, Moment> = {};
        for (const [k, m] of Object.entries(d.moments)) { if (m.owner === id) continue; moments[k] = m.participants.some((p) => p.personId === id) ? { ...m, participants: m.participants.filter((p) => p.personId !== id) } : m; }
        return { ...d, people, moments };
      });
      set((s) => ({ settings: { ...s.settings, spaces: s.settings.spaces.map((sp) => ({ ...sp, members: sp.members.filter((m) => m !== id) })) } })); markDirty();
    },

    setSettings(patch) {
      set((s) => ({ settings: { ...s.settings, ...patch } }));
      const st = get().settings; applyTheme(st.theme, st.accent); markDirty();
    },
    setRing(id, patch) {
      const st = get().settings;
      if (wedOn(st)) get().setSettings({ wedding: { ...(st.wedding as WeddingCfg), rings: (st.wedding as WeddingCfg).rings.map((r) => (r.id === id ? { ...r, ...patch } : r)) } });
      else get().setSettings({ rings: st.rings.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
    },
    moveRing(id, dir) {
      const st = get().settings; const rs = [...ringsOf(st)]; const i = rs.findIndex((r) => r.id === id); const j = i + dir;
      if (i < 0 || j < 0 || j >= rs.length) return;
      [rs[i], rs[j]] = [rs[j], rs[i]];
      if (wedOn(st)) get().setSettings({ wedding: { ...(st.wedding as WeddingCfg), rings: rs } }); else get().setSettings({ rings: rs });
    },
    setRingPreset(on) {
      const st = get().settings; if (!wedOn(st)) return; const w = st.wedding as WeddingCfg;
      get().setSettings({ wedding: { ...w, rings: w.rings.map((r) => (['seconds', 'minutes', 'hours'].includes(r.id) ? r : { ...r, on: on.includes(r.id) })) } });
      set({ selRing: null });
    },
    setLive(fn) { const st = get().settings; if (!st.wedding) return; get().setSettings({ wedding: { ...st.wedding, live: fn(st.wedding.live ?? { checkins: {}, headcount: {}, log: [] }) } }); },
    resetLive() { const st = get().settings; if (!st.wedding) return; get().setSettings({ wedding: { ...st.wedding, live: { checkins: {}, headcount: {}, log: [] } } }); },
    setWFilter(f) { const st = get().settings; if (!st.wedding) return; get().setSettings({ wedding: { ...st.wedding, filter: { ...st.wedding.filter, ...f } } }); },
    setUniverse(u) {
      if (u === 'wedding') {
        if (!get().settings.wedding) get().loadWedding();
        get().setSettings({ universe: 'wedding' });
        set({ focus: (get().settings.wedding as WeddingCfg).date, follow: false, zoomTarget: 3, selected: null, draft: null, panel: null, proposal: null, preview: null, selRing: null, common: [], pin: null });
      } else {
        get().setSettings({ universe: 'life' });
        set({ focus: Date.now(), follow: true, zoomTarget: 3, selected: null, draft: null, panel: null, proposal: null, preview: null, selRing: null, common: [], pin: null });
      }
    },
    loadWedding() {
      const s = get(); if (s.settings.wedding?.isDemo === false) { get().toast('Votre mariage est actif : supprimez-le pour recharger la démonstration.', { essential: true }); return; }
      const seed = buildWedding(s.settings.tz);
      const moments = Object.fromEntries(Object.entries(s.data.moments).filter(([, m]) => !(m.universe === 'wedding' && m.isDemo)));
      const people = Object.fromEntries(Object.entries(s.data.people).filter(([, p]) => !(p.universe === 'wedding' && p.isDemo)));
      const links = Object.fromEntries(Object.entries(s.data.links).filter(([, l]) => !l.id.startsWith('wl_')));
      for (const m of seed.moments) moments[m.id] = m;
      for (const p of seed.people) people[p.id] = p;
      for (const l of seed.links) links[l.id] = l;
      const sd = seedSound(seed.cfg.date, s.settings.tz, people, moments); sd.people.forEach((p) => { people[p.id] = p; }); sd.moments.forEach((m) => { moments[m.id] = m; }); sd.links.forEach((l) => { links[l.id] = l; });
      const keep = s.settings.wedding;
      set({ data: { moments, people, links }, settings: { ...s.settings, forever: s.settings.forever ? { ...s.settings.forever, lifeDemo: undefined } : s.settings.forever, wedding: ensureWorld({ ...(keep ? { ...seed.cfg, rings: keep.rings, filter: keep.filter, live: keep.live, previewShare: keep.previewShare } : seed.cfg), music: demoMusic(keep?.music), isDemo: true, dream: keep?.dream ?? defaultDream(seed.cfg.names, seed.cfg.date, true, 'Domaine des Pierres Dorées', s.settings.tz, true) }) } });
      markDirty();
    },
    applyScenario(id) {
      const s = get(); const w = s.settings.wedding; const sc = w?.scenarios.find((x) => x.id === id); if (!w || !sc) return;
      if (sc.traffic) { get().recalcTravel(sc.traffic, sc.name); return; }
      const ops = sc.ops.flatMap((op) => { const m = s.data.moments[op.moment]; if (!m) return []; const sh = (op.shiftMin || 0) * 60000; return [{ id: m.id, start: m.start + sh, end: m.end + sh + (op.durDeltaMin || 0) * 60000, venueId: op.venue }]; });
      const plan = chain(s.data, s.settings, ops, sc.name);
      if (!plan) { get().toast('Ce scénario ne change rien à votre programme.'); return; }
      set({ panel: null }); get().setProposal(plan, `Scénario : ${sc.name}`);
    },
    recalcTravel(traffic, title) {
      const s = get(); const w = s.settings.wedding; if (!w) return;
      const V = Object.fromEntries(w.venues.map((v) => [v.id, v]));
      const ops = Object.values(s.data.moments).filter((m) => m.universe === 'wedding' && m.kind === 'travel' && m.fromVenue && m.toVenue && V[m.fromVenue] && V[m.toVenue]).sort((a, b) => a.start - b.start)
        .map((m) => ({ id: m.id, start: m.start, end: m.start + travelMinutes(V[m.fromVenue as string], V[m.toVenue as string], traffic) * 60000, was: m.end })).filter((o) => o.end !== o.was);
      if (!ops.length) { get().toast('Les durées de trajet sont déjà à jour pour ce niveau de trafic.'); return; }
      const plan = chain(s.data, s.settings, ops, title || 'Recalcul des trajets');
      if (!plan) { get().toast('Aucune conséquence sur le programme.'); return; }
      set({ panel: null }); get().setProposal(plan, title ? `Scénario : ${title}` : 'Recalcul des trajets simulés');
    },
    setSpaces: (sp) => get().setSettings({ spaces: sp }),

    setHorsLoge(b) {
      if (!b) { const q = get().queued; set({ horsLoge: false, toasts: [...get().toasts, ...q], queued: [] }); q.forEach((t) => setTimeout(() => get().dismissToast(t.id), 6000)); }
      else if (get().settings.universe === 'wedding' && get().settings.wedding) set({ horsLoge: true, panel: null, selected: null, proposal: null, preview: null });
    },
    setArt(b) { set({ art: b, panel: null }); },
    setTimelineOpen: (b) => set({ timelineOpen: b, panel: b ? 'timeline' : get().panel === 'timeline' ? null : get().panel }),
    setCmd: (s) => set({ cmd: s }),

    toast(msg, o) {
      const t: Toast = { id: uid(), msg, essential: o?.essential, action: o?.action };
      if (get().horsLoge && !o?.essential && !wedOn(get().settings)) { set((s) => ({ queued: [...s.queued.slice(-4), t] })); return; }
      set((s) => ({ toasts: [...s.toasts.slice(-3), t] }));
      setTimeout(() => get().dismissToast(t.id), o?.action ? 8000 : 5000);
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    exportJSON(includeDemo) {
      const s = get();
      const f = <T extends { isDemo?: boolean; remote?: boolean }>(o: Record<string, T>) => Object.values(o).filter((x) => !x.remote && (includeDemo || !x.isDemo));
      const moments = f(s.data.moments);
      const ids = new Set(moments.map((m) => m.id));
      return JSON.stringify({ app: 'HORS LOGE', version: 1, exportedAt: new Date().toISOString(), settings: { ...s.settings, spaces: s.settings.spaces.filter((x) => !x.code && (includeDemo || !x.isDemo)) }, people: f(s.data.people), moments, links: Object.values(s.data.links).filter((l) => ids.has(l.from) && ids.has(l.to)), history: s.history.slice(-60) }, null, 2);
    },
    importJSON(text, mode) {
      let o: { app?: string; moments?: Partial<Moment>[]; links?: Link[]; people?: Person[]; settings?: Settings };
      try { o = JSON.parse(text); } catch { return 'Fichier JSON illisible.'; }
      if (o.app !== 'HORS LOGE' || !Array.isArray(o.moments)) return 'Ce fichier n’est pas une sauvegarde HORS LOGE.';
      const ms = o.moments.filter((m) => m && Number.isFinite(m.start) && Number.isFinite(m.end) && (m.end as number) >= (m.start as number)).map((m) => normMoment(m));
      get().commit(mode === 'replace' ? 'Import JSON (remplacement)' : 'Import JSON (fusion)', (d) => {
        const base: Data = mode === 'replace' ? emptyData() : { moments: { ...d.moments }, links: { ...d.links }, people: { ...d.people } };
        for (const m of ms) base.moments[m.id] = m;
        for (const l of o.links || []) if (l.id && base.moments[l.from] && base.moments[l.to]) base.links[l.id] = l;
        for (const p of o.people || []) if (p.id) base.people[p.id] = p;
        return base;
      });
      if (o.settings && mode === 'replace') get().setSettings(mergeSettings(o.settings));
      return `${ms.length} moment(s) importé(s).`;
    },
    exportICS(includeDemo) { return toICS(Object.values(get().data.moments).filter((m) => m.owner === 'me' && (includeDemo || !m.isDemo))); },
    importICS(text) {
      const ms = fromICS(text, get().settings.tz);
      if (!ms.length) return 'Aucun événement trouvé dans ce fichier ICS.';
      const ex = Object.values(get().data.moments);
      /* Un événement importé doit exister dans l'univers courant : sans `universe`
         ni ring « moments », il était enregistré mais invisible au cadran, à la
         journée et au Jour J. On ne le laisse pas exister hors de tout regard.
         L'origine est écrite : un import n'est pas indistingable d'une saisie. */
      const U = get().settings.universe;
      const fresh = ms.filter((m) => !ex.some((e) => e.title === m.title && e.start === m.start)).map((m) => ({
        ...m, source: 'ics' as const,
        ...(U ? { universe: U } : {}),
        ring: m.ring || 'moments', owner: m.owner || 'me',
      }));
      get().commit(`Import ICS (${fresh.length})`, (d) => ({ ...d, moments: { ...d.moments, ...Object.fromEntries(fresh.map((m) => [m.id, m])) } }));
      return `${fresh.length} événement(s) importé(s)${ms.length - fresh.length ? `, ${ms.length - fresh.length} doublon(s) ignoré(s)` : ''}.`;
    },

    purgeDemo() {
      get().commit('Supprimer les données de démonstration', (d) => {
        const moments = Object.fromEntries(Object.entries(d.moments).filter(([, m]) => !m.isDemo));
        const people = Object.fromEntries(Object.entries(d.people).filter(([, p]) => !p.isDemo));
        const links = Object.fromEntries(Object.entries(d.links).filter(([, l]) => !l.isDemo && moments[l.from] && moments[l.to]));
        return { moments, people, links };
      });
      set((s) => ({ selected: null, settings: { ...s.settings, forever: s.settings.forever ? { ...s.settings.forever, lifeDemo: false, capsules: s.settings.forever.capsules.filter((c) => !c.demo), transmissions: s.settings.forever.transmissions.filter((t) => !t.demo), book: { ...s.settings.forever.book, chapters: s.settings.forever.book.chapters.filter((c) => !c.demo) } } : s.settings.forever, universe: s.settings.wedding?.isDemo === false ? s.settings.universe : 'life', wedding: s.settings.wedding?.isDemo === false ? s.settings.wedding : undefined, spaces: s.settings.spaces.filter((x) => !x.isDemo) } })); markDirty();
      get().toast('Données de démonstration supprimées. Votre univers est vierge.', { action: { label: 'Annuler', run: () => get().undo() } });
    },
    async reloadDemo() {
      try {
        const r = await call(`/api/workspace?id=${encodeURIComponent(get().workspace)}&template=1`);
        if (!r.template) throw new Error('Modèle indisponible');
        const inst = instantiate(r.template as Template, get().settings.tz, Date.now());
        get().commit('Recharger la démonstration', (d) => ({ moments: { ...d.moments, ...inst.data.moments }, links: { ...d.links, ...inst.data.links }, people: { ...d.people, ...inst.data.people } }));
        set((s) => ({ settings: { ...s.settings, spaces: [...s.settings.spaces.filter((x) => !x.isDemo), ...inst.spaces] } })); markDirty();
        get().toast('Démonstration rechargée autour d’aujourd’hui.');
      } catch { get().toast('Impossible de charger la démonstration hors connexion.', { essential: true }); }
    },
    async eraseAll() {
      const ws = get().workspace;
      for (const sp of get().settings.spaces) if (sp.code) await call('/api/space', 'POST', { action: 'leave', workspace: ws, code: sp.code }).catch(() => undefined);
      try { await call(`/api/workspace?id=${encodeURIComponent(ws)}`, 'DELETE'); } catch { /* offline */ }
      localStorage.removeItem(LS); localStorage.removeItem(ANON);
      if (supabase && get().user) await supabase.auth.signOut();
      location.reload();
    },

    async shareMoment(id, perm) {
      const m = get().data.moments[id]; if (!m) return;
      if (perm === 'private') {
        if (m.shareCode && m.shareOwner) await call('/api/share', 'DELETE', { code: m.shareCode, workspace: get().workspace }).catch(() => undefined);
        get().updateMoment(id, { shareCode: null, sharePerm: 'private', shareOwner: false }, 'Rendre privé'); return;
      }
      const codeV = m.shareCode || code10();
      get().updateMoment(id, { shareCode: codeV, sharePerm: perm, shareOwner: m.shareCode ? m.shareOwner : true }, 'Partager un moment');
      get().toast(navigator.onLine ? 'Référence partagée créée. Copiez le lien d’invitation.' : 'Hors connexion : réessayez le partage une fois reconnecté.', { essential: true });
    },
    async refreshShared() {
      for (const m of Object.values(get().data.moments)) {
        if (!m.shareCode) continue;
        try {
          const r = await call(`/api/share?code=${m.shareCode}`);
          if ((r.rev || 0) > (m.shareRev || 0) && !m.shareOwner) { applyRemote(m.id, r.moment, r.rev); get().toast(`« ${m.title} » a été mis à jour par un participant.`); }
          else if ((r.rev || 0) > (m.shareRev || 0) && m.shareOwner) { applyRemote(m.id, r.moment, r.rev); get().toast(`Un collaborateur a modifié « ${m.title} ».`); }
        } catch (e) { if ((e as { status?: number }).status === 404 && !m.shareOwner) { get().updateMoment(m.id, { shareCode: null, sharePerm: 'private' }, 'Partage révoqué'); get().toast(`Le partage de « ${m.title} » a été révoqué.`); } }
      }
    },
    acceptJoin() {
      const j = get().joinOffer; if (!j) return;
      const ex = Object.values(get().data.moments).find((m) => m.shareCode === j.code);
      if (ex) { get().reveal(ex.id); set({ joinOffer: null }); return; }
      const m = normMoment({ ...j.moment, id: uid(), owner: 'me', shareCode: j.code, sharePerm: j.perm, shareOwner: false, shareRev: j.rev, isDemo: false, participants: [], finance: null, reminders: [], recurrence: null, exdates: [] });
      get().commit(`Rejoindre « ${m.title} »`, (d) => ({ ...d, moments: { ...d.moments, [m.id]: m } }));
      set({ joinOffer: null }); get().reveal(m.id);
    },
    dismissJoin: () => set({ joinOffer: null }),

    async syncSpaces() {
      const s = get(); const spaces = s.settings.spaces.filter((x) => x.code);
      if (!spaces.length || !s.workspace || !navigator.onLine) return;
      const busy = myBusy(); let changed = false;
      for (const sp of spaces) {
        try {
          const snap = (await call('/api/space', 'POST', { action: 'sync', workspace: s.workspace, code: sp.code, busy, displayName: myName(), color: s.settings.accent, castId: s.settings.castId })) as RemoteSnap;
          if (!remoteCache[sp.code!] || sigOf(remoteCache[sp.code!]) !== sigOf(snap)) changed = true;
          remoteCache[sp.code!] = snap;
        } catch (e) {
          if ((e as { status?: number }).status === 404) {
            delete remoteCache[sp.code!];
            set((st) => ({ settings: { ...st.settings, spaces: st.settings.spaces.filter((x) => x.code !== sp.code) } })); changed = true; markDirty();
            get().toast(`Vous ne faites plus partie de l’espace « ${sp.name} ».`, { essential: true });
          }
        }
      }
      if (changed) applyRemoteCache();
    },
    async createSpace(name, kind) {
      const s = get();
      try {
        const snap = (await call('/api/space', 'POST', { action: 'create', workspace: s.workspace, name, kind, displayName: myName(), color: s.settings.accent, busy: myBusy() })) as RemoteSnap;
        remoteCache[snap.space.code] = snap;
        set((st) => ({ settings: { ...st.settings, spaces: [...st.settings.spaces, { id: snap.space.code, name: snap.space.name, kind: snap.space.kind, members: [], visible: true, code: snap.space.code, owner: true }] } }));
        applyRemoteCache(); markDirty(); return null;
      } catch (e) { return (e as Error).message; }
    },
    async joinSpace(code) {
      const s = get();
      if (!/^[a-z0-9]{6,24}$/.test(code)) return 'Code invalide.';
      if (s.settings.spaces.some((x) => x.code === code)) return 'Vous faites déjà partie de cet espace.';
      try {
        const snap = (await call('/api/space', 'POST', { action: 'join', workspace: s.workspace, code, displayName: myName(), color: s.settings.accent, busy: myBusy() })) as RemoteSnap;
        remoteCache[snap.space.code] = snap;
        set((st) => ({ settings: { ...st.settings, spaces: [...st.settings.spaces, { id: snap.space.code, name: snap.space.name, kind: snap.space.kind, members: [], visible: true, code: snap.space.code, owner: snap.space.owner }] } }));
        applyRemoteCache(); markDirty(); return null;
      } catch (e) { return (e as Error).message; }
    },
    async leaveSpace(code) {
      try { await call('/api/space', 'POST', { action: 'leave', workspace: get().workspace, code }); } catch { get().toast('Hors connexion : réessayez pour quitter l’espace.', { essential: true }); return; }
      delete remoteCache[code];
      set((st) => ({ settings: { ...st.settings, spaces: st.settings.spaces.filter((x) => x.code !== code) } }));
      applyRemoteCache(); markDirty();
    },

    async signIn(email, pw, up) {
      if (!supabase) return 'Authentification indisponible.';
      const r = up ? await supabase.auth.signUp({ email, password: pw }) : await supabase.auth.signInWithPassword({ email, password: pw });
      if (r.error) return r.error.message;
      if (up && !r.data.session) return 'Compte créé. Vérifiez votre e-mail pour confirmer, puis connectez-vous.';
      return null;
    },
    async signOut() {
      if (supabase) await supabase.auth.signOut();
      localStorage.removeItem(LS);
      const anon = 'a_' + hex(20); localStorage.setItem(ANON, anon);
      location.reload();
    },
  };
});

useApp.subscribe((s) => { const l = s.settings.lang || 'fr'; if (l !== getLang()) setLang(l); });
setLang(useApp.getState().settings.lang || 'fr');

export const ringOn = (s: Settings, id: RingId) => !!ringsOf(s).find((r) => r.id === id)?.on;
export type { Change };
