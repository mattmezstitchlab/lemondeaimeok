import crypto from 'node:crypto';
import supabase from './db-client.js';

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'private, no-store');
};
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const newCode = () => Array.from(crypto.randomBytes(10), (b) => ALPHA[b % ALPHA.length]).join('');
const hashPin = (code, pin) => crypto.createHash('sha256').update(`${code}:${String(pin || '')}`).digest('hex');

async function authorize(req, wid) {
  if (!wid || typeof wid !== 'string' || wid.length < 8 || wid.length > 80 || !/^[A-Za-z0-9_-]+$/.test(wid)) return 400;
  if (wid.startsWith('u_')) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) return 401;
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user || 'u_' + data.user.id !== wid) return 401;
  }
  return 0;
}

/* Liste blanche stricte : budgets, contrats, coordonnées, notes, tâches, positions : impossibles à stocker. */
const S = (v, n) => String(v ?? '').replace(/[<>]/g, '').slice(0, n);
const N = (v) => (Number.isFinite(+v) ? +v : 0);
const URLOK = (u) => (typeof u === 'string' && /^(\/|https:\/\/)/.test(u) && u.length < 500 ? u : undefined);
const HTTPS = (v) => { if (typeof v !== 'string' || v.length > 500) return undefined; try { const u = new URL(v.trim()); return u.protocol === 'https:' && !u.username && !u.password ? u.href : undefined; } catch { return undefined; } };
const COLOR = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : undefined);
const STYLES = ['floral', 'cinema', 'editorial', 'med', 'wild', 'stars', 'white', 'world'];
const SECTIONS = ['poster', 'couple', 'countdown', 'program', 'info', 'venues', 'rsvp', 'photos', 'music', 'messages', 'contrib'];
const KINDS = ['photo', 'video', 'audio', 'text', 'drawing'];
const VIS = ['private', 'shared', 'family'];
const PRESETS = ['', 'next', 'y1', 'y5', 'y10', 'y25', 'y50'];
const OKMIME = /^(image|audio|video)\//;
const MODES = ['private', 'guest', 'public'];

function sanitize(s) {
  const p = s.poster || {}; const names = [S(s.names?.[0], 40), S(s.names?.[1], 40)];
  return {
    v: 1, names, demo: !!s.demo, tz: S(s.tz, 60), date: Number.isFinite(+s.date) && s.date ? N(s.date) : undefined, dateText: S(s.dateText, 80), place: S(s.place, 120),
    heroVideo: HTTPS(s.heroVideo), giftUrl: HTTPS(s.giftUrl), giftText: S(s.giftText, 500),
    sections: Object.fromEntries(SECTIONS.map((k) => [k, !!s.sections?.[k]])), welcome: S(s.welcome, 600), couple: S(s.couple, 1200), info: S(s.info, 1500),
    poster: { style: STYLES.includes(p.style) ? p.style : 'floral', title: S(p.title, 60), tagline: S(p.tagline, 140), dateText: S(p.dateText, 80), placeText: S(p.placeText, 120), names, accent: COLOR(p.accent), photo: URLOK(p.photo), photoX: N(p.photoX) || 50, photoY: N(p.photoY) || 50, photoZoom: Math.max(1, Math.min(3, N(p.photoZoom) || 1)), layout: ['center', 'left', 'bottom'].includes(p.layout) ? p.layout : 'center', portraits: !!p.portraits, shade: Math.max(0, Math.min(0.8, N(p.shade))) },
    portraits: (s.portraits || []).slice(0, 2).map(URLOK).filter(Boolean),
    program: (s.program || []).slice(0, 60).map((m) => ({ id: S(m.id, 60), title: S(m.title, 120), start: N(m.start), end: N(m.end), venue: S(m.venue, 120) })),
    venues: (s.venues || []).slice(0, 20).map((v) => ({ id: S(v.id, 60), name: S(v.name, 120), address: S(v.address, 200), photo: URLOK(v.photo), hours: S(v.hours, 120), lat: Number.isFinite(+v.lat) ? N(v.lat) : undefined, lng: Number.isFinite(+v.lng) ? N(v.lng) : undefined })),
    photos: (s.photos || []).slice(0, 24).map(URLOK).filter(Boolean),
    tracks: (s.tracks || []).slice(0, 20).map((t) => ({ id: S(t.id, 60), title: S(t.title, 120), artist: S(t.artist, 120), src: S(t.src, 12), url: URLOK(t.url), cover: URLOK(t.cover) })),
    milestones: (s.milestones || []).slice(0, 12).map((m) => ({ days: N(m.days), label: S(m.label, 20), message: S(m.message, 400), photo: URLOK(m.photo) })),
    messages: (s.messages || []).slice(0, 40).map((m) => ({ text: S(m.text, 400), author: S(m.author, 60) })),
    contribMoments: (s.contribMoments || []).slice(0, 40).map((m) => ({ id: S(m.id, 60), title: S(m.title, 120), start: N(m.start) })), sharedAt: Date.now(),
  };
}
const gate = (row, pin) => { if (row.mode === 'private') return { code: 403, body: { error: 'Ce mini-site est privé.', private: true } }; if (row.mode === 'guest' && row.pin_hash !== hashPin(row.code, pin)) return { code: 401, body: { needPin: true, error: pin ? 'Code d’accès incorrect.' : undefined } }; return null; };

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const code = String(req.query.code || '').toLowerCase();
      if (!/^[a-z0-9]{6,24}$/.test(code)) return res.status(400).json({ error: 'Lien invalide' });
      const { data: row, error } = await supabase.from('hl_minisites').select('*').eq('code', code).maybeSingle();
      if (error) throw error; if (!row) return res.status(404).json({ error: 'Ce mini-site n’existe pas ou a été retiré.' });
      const g = gate(row, req.query.pin); if (g) return res.status(g.code).json(g.body);
      const ms = await supabase.from('hl_rsvps').select('name,message').eq('code', code).eq('show_msg', true).order('created_at', { ascending: true }).limit(40);
      const snap = { ...row.snapshot, messages: row.snapshot?.sections?.messages ? (ms.data || []).filter((m) => m.message).map((m) => ({ text: S(m.message, 400), author: S(m.name, 60) })) : [] };
      const cm = row.snapshot?.sections?.contrib ? await supabase.from('hl_contribs').select('id,author,kind,text,url,created_at').eq('code', code).eq('status', 'approved').eq('vis', 'shared').eq('capsule', '').order('created_at', { ascending: true }).limit(60) : { data: [] };
      const shared = (cm.data || []).map((x) => ({ id: x.id, author: S(x.author, 60), kind: x.kind, text: S(x.text, 600), url: URLOK(x.url), at: Date.parse(x.created_at) }));
      return res.status(200).json({ snapshot: snap, mode: row.mode, shared });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { action } = req.body || {};
    if (action === 'rsvp') {
      const code = String(req.body.code || '').toLowerCase(); const { data: row } = await supabase.from('hl_minisites').select('code,mode,pin_hash,snapshot').eq('code', code).maybeSingle();
      if (!row) return res.status(404).json({ error: 'Ce mini-site n’existe pas.' }); const g = gate(row, req.body.pin); if (g) return res.status(g.code).json(g.body);
      if (!row.snapshot?.sections?.rsvp) return res.status(403).json({ error: 'Les réponses ne sont pas ouvertes.' });
      const name = S(req.body.name, 80).trim(); const att = ['yes', 'no', 'maybe'].includes(req.body.attending) ? req.body.attending : null;
      if (!name || !att) return res.status(400).json({ error: 'Indiquez votre nom et votre réponse.' });
      const cnt = await supabase.from('hl_rsvps').select('id', { count: 'exact', head: true }).eq('code', code); if ((cnt.count || 0) >= 400) return res.status(429).json({ error: 'Le nombre de réponses maximal est atteint.' });
      const ins = await supabase.from('hl_rsvps').insert({ id: crypto.randomUUID(), code, name, attending: att, guests: Math.max(1, Math.min(10, Math.round(+req.body.guests) || 1)), diet: S(req.body.diet, 160), message: S(req.body.message, 400), show_msg: false, applied: false });
      if (ins.error) throw ins.error; return res.status(201).json({ ok: true });
    }
    if (action === 'upload' || action === 'contribute') {
      const code = String(req.body.code || '').toLowerCase(); const { data: row } = await supabase.from('hl_minisites').select('code,mode,pin_hash,snapshot').eq('code', code).maybeSingle();
      if (!row) return res.status(404).json({ error: 'Ce mini-site n\u2019existe pas.' }); const g = gate(row, req.body.pin); if (g) return res.status(g.code).json(g.body);
      if (!row.snapshot?.sections?.contrib) return res.status(403).json({ error: 'Les contributions ne sont pas ouvertes.' });
      const cnt = await supabase.from('hl_contribs').select('id', { count: 'exact', head: true }).eq('code', code); if ((cnt.count || 0) >= 300) return res.status(429).json({ error: 'Le nombre maximal de contributions est atteint.' });
      if (action === 'upload') {
        const { fileName, fileBase64, contentType } = req.body; if (!fileName || !fileBase64) return res.status(400).json({ error: 'Fichier manquant' }); if (!OKMIME.test(contentType || '')) return res.status(400).json({ error: 'Type de fichier non pris en charge (image, audio ou vid\u00e9o).' });
        const buffer = Buffer.from(fileBase64, 'base64'); if (buffer.length > 3.2 * 1024 * 1024) return res.status(413).json({ error: 'Fichier trop volumineux (3 Mo maximum).' });
        const list = await supabase.storage.from('hl-media').list(`site-${code}`, { limit: 200 }); if ((list.data || []).length >= 150) return res.status(429).json({ error: 'Espace de contributions plein.' });
        const path = `site-${code}/${crypto.randomUUID()}-${S(fileName, 60).replace(/[^A-Za-z0-9._-]+/g, '_').slice(-50)}`;
        const up = await supabase.storage.from('hl-media').upload(path, buffer, { contentType, upsert: false }); if (up.error) throw up.error;
        return res.status(200).json({ url: supabase.storage.from('hl-media').getPublicUrl(path).data.publicUrl });
      }
      const author = S(req.body.author, 80).trim(); const kind = KINDS.includes(req.body.kind) ? req.body.kind : null; if (!author || !kind) return res.status(400).json({ error: 'Indiquez votre nom et le type de contribution.' });
      const url = req.body.url ? String(req.body.url) : ''; const text = S(req.body.text, 1200).trim();
      if (kind === 'text' && !text) return res.status(400).json({ error: '\u00c9crivez votre message.' }); if (kind !== 'text' && !url) return res.status(400).json({ error: 'Ajoutez un fichier.' });
      if (url && !(url.startsWith('https://') && url.includes(`/hl-media/site-${code}/`))) return res.status(400).json({ error: 'Fichier non reconnu.' });
      const ins = await supabase.from('hl_contribs').insert({ id: crypto.randomUUID(), code, author, kind, text, url: url || null, moment_id: S(req.body.momentId, 60), person_name: S(req.body.personName, 80), place_text: S(req.body.placeText, 100), vis: VIS.includes(req.body.vis) ? req.body.vis : 'private', capsule: PRESETS.includes(req.body.capsule) ? req.body.capsule : '', status: 'pending', applied: false });
      if (ins.error) throw ins.error; return res.status(201).json({ ok: true });
    }
    const { workspace } = req.body || {}; const bad = await authorize(req, workspace); if (bad) return res.status(bad).json({ error: bad === 401 ? 'Non autorisé' : 'Identifiant invalide' });
    const code0 = String(req.body.code || '').toLowerCase();
    const mine = async (c) => { const { data } = await supabase.from('hl_minisites').select('code,owner_workspace,mode').eq('code', c).maybeSingle(); return data && data.owner_workspace === workspace ? data : null; };
    if (action === 'publish') {
      const mode = MODES.includes(req.body.mode) ? req.body.mode : 'private'; let code = code0; const row = code ? await mine(code) : null; if (!row) code = newCode();
      const pin = mode === 'guest' ? String(req.body.pin || '').trim() : ''; if (mode === 'guest' && pin.length < 3) return res.status(400).json({ error: 'Choisissez un code d’accès d’au moins 3 caractères.' });
      const payload = { owner_workspace: workspace, mode, pin_hash: mode === 'guest' ? hashPin(code, pin) : null, snapshot: sanitize(req.body.snapshot || {}), updated_at: new Date().toISOString() };
      const q = row ? supabase.from('hl_minisites').update(payload).eq('code', code) : supabase.from('hl_minisites').insert({ code, ...payload }); const r = await q; if (r.error) throw r.error;
      return res.status(row ? 200 : 201).json({ code, mode });
    }
    if (action === 'revoke') { if (!(await mine(code0))) return res.status(403).json({ error: 'Action non autorisée' }); await supabase.from('hl_minisites').delete().eq('code', code0); return res.status(200).json({ ok: true }); }
    if (action === 'list') {
      if (!(await mine(code0))) return res.status(403).json({ error: 'Action non autorisée' });
      const r = await supabase.from('hl_rsvps').select('*').eq('code', code0).order('created_at', { ascending: false }).limit(400); if (r.error) throw r.error;
      return res.status(200).json({ rsvps: r.data.map((x) => ({ id: x.id, name: x.name, attending: x.attending, guests: x.guests, diet: x.diet, message: x.message, showMsg: !!x.show_msg, applied: !!x.applied, at: Date.parse(x.created_at) })) });
    }
    if (action === 'update') {
      if (!(await mine(code0))) return res.status(403).json({ error: 'Action non autorisée' }); const patch = {};
      if (typeof req.body.showMsg === 'boolean') patch.show_msg = req.body.showMsg; if (typeof req.body.applied === 'boolean') patch.applied = req.body.applied;
      const r = await supabase.from('hl_rsvps').update(patch).eq('id', S(req.body.id, 60)).eq('code', code0); if (r.error) throw r.error; return res.status(200).json({ ok: true });
    }
    if (action === 'contribs') {
      if (!(await mine(code0))) return res.status(403).json({ error: 'Action non autoris\u00e9e' });
      const r = await supabase.from('hl_contribs').select('*').eq('code', code0).order('created_at', { ascending: false }).limit(300); if (r.error) throw r.error;
      return res.status(200).json({ contribs: r.data.map((x) => ({ id: x.id, author: x.author, kind: x.kind, text: x.text || '', url: x.url || '', momentId: x.moment_id || '', person: x.person_name || '', place: x.place_text || '', vis: x.vis, capsule: x.capsule || '', status: x.status, applied: !!x.applied, at: Date.parse(x.created_at) })) });
    }
    if (action === 'contrib-update') {
      if (!(await mine(code0))) return res.status(403).json({ error: 'Action non autoris\u00e9e' }); const patch = {};
      if (['pending', 'approved', 'rejected'].includes(req.body.status)) patch.status = req.body.status; if (typeof req.body.applied === 'boolean') patch.applied = req.body.applied; if (VIS.includes(req.body.vis)) patch.vis = req.body.vis;
      const r = await supabase.from('hl_contribs').update(patch).eq('id', S(req.body.id, 60)).eq('code', code0); if (r.error) throw r.error; return res.status(200).json({ ok: true });
    }
    if (action === 'contrib-remove') {
      if (!(await mine(code0))) return res.status(403).json({ error: 'Action non autoris\u00e9e' }); const id = S(req.body.id, 60);
      const { data: x } = await supabase.from('hl_contribs').select('url').eq('id', id).eq('code', code0).maybeSingle();
      if (x?.url && x.url.includes(`/hl-media/site-${code0}/`)) { const p = decodeURIComponent(x.url.split('/hl-media/')[1] || '').split('?')[0]; if (p.startsWith(`site-${code0}/`) && !req.body.keepFile) await supabase.storage.from('hl-media').remove([p]); }
      await supabase.from('hl_contribs').delete().eq('id', id).eq('code', code0); return res.status(200).json({ ok: true });
    }
    if (action === 'remove') { if (!(await mine(code0))) return res.status(403).json({ error: 'Action non autorisée' }); await supabase.from('hl_rsvps').delete().eq('id', S(req.body.id, 60)).eq('code', code0); return res.status(200).json({ ok: true }); }
    return res.status(400).json({ error: 'Action inconnue' });
  } catch (err) {
    console.error('minisite error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
