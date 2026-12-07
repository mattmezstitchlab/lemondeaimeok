import crypto from 'node:crypto';
import supabase from './db-client.js';

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
};
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const newCode = () => Array.from(crypto.randomBytes(12), (b) => ALPHA[b % ALPHA.length]).join('');
const hashPin = (code, pin) => crypto.createHash('sha256').update(`legacy:${code}:${String(pin || '')}`).digest('hex');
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
/* Liste blanche stricte : seuls des souvenirs choisis volontairement, jamais de budget, contrat, coordonn\u00e9e ou relation priv\u00e9e. */
const S = (v, n) => String(v ?? '').replace(/[<>]/g, '').slice(0, n);
const N = (v) => (Number.isFinite(+v) ? +v : 0);
const URLOK = (u) => (typeof u === 'string' && /^(\/|https:\/\/)/.test(u) && u.length < 600 ? u : undefined);
const KIND = (k) => (['photo', 'video', 'audio', 'text'].includes(k) ? k : 'text');
const item = (m) => ({ kind: KIND(m.kind), url: URLOK(m.url), text: S(m.text, 1500), caption: S(m.caption, 200), date: N(m.date), by: S(m.by, 80) });
function sanitize(s) {
  return {
    v: 1, perm: s.perm === 'download' ? 'download' : 'view', title: S(s.title, 120), to: S(s.to, 80), message: S(s.message, 1500), from: S(s.from, 80), tz: S(s.tz, 60), demo: !!s.demo,
    book: s.book ? { title: S(s.book.title, 120), subtitle: S(s.book.subtitle, 160), chapters: (s.book.chapters || []).slice(0, 40).map((c) => ({ title: S(c.title, 120), text: S(c.text, 3000), items: (c.items || []).slice(0, 80).map(item) })) } : undefined,
    capsules: (s.capsules || []).slice(0, 40).map((c) => ({ title: S(c.title, 120), author: S(c.author, 80), text: S(c.text, 4000), openAt: N(c.openAt), media: (c.media || []).slice(0, 8).map((x) => ({ kind: KIND(x.kind), url: URLOK(x.url), name: S(x.name, 100) })) })),
    memories: (s.memories || []).slice(0, 200).map(item), sharedAt: Date.now(),
  };
}
/* Le serveur retient r\u00e9ellement ce qui n'est pas encore ouvert. */
function seal(snap, openAt, now) {
  const sealed = openAt && now < openAt;
  const caps = (snap.capsules || []).map((c) => (now < (c.openAt || 0) ? { title: c.title, author: c.author, openAt: c.openAt, sealed: true, text: '', media: [] } : c));
  if (sealed) return { sealed: true, openAt, title: snap.title, to: snap.to, from: snap.from };
  return { sealed: false, snapshot: { ...snap, capsules: caps }, openAt };
}
export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const code = String(req.query.code || '').toLowerCase(); if (!/^[a-z0-9]{8,24}$/.test(code)) return res.status(400).json({ error: 'Lien invalide' });
      const { data: row, error } = await supabase.from('hl_legacies').select('*').eq('code', code).maybeSingle(); if (error) throw error;
      if (!row || row.revoked) return res.status(404).json({ error: 'Ce lien n\u2019est plus disponible : il a \u00e9t\u00e9 retir\u00e9 par son auteur.' });
      if (row.pin_hash && row.pin_hash !== hashPin(code, req.query.pin)) return res.status(401).json({ needPin: true, error: req.query.pin ? 'Code d\u2019acc\u00e8s incorrect.' : undefined });
      return res.status(200).json(seal(row.snapshot || {}, row.open_at ? Date.parse(row.open_at) : 0, Date.now()));
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { action, workspace } = req.body || {}; const bad = await authorize(req, workspace); if (bad) return res.status(bad).json({ error: bad === 401 ? 'Non autoris\u00e9' : 'Identifiant invalide' });
    const code0 = String(req.body.code || '').toLowerCase();
    const mine = async (c) => { if (!c) return null; const { data } = await supabase.from('hl_legacies').select('code,owner_workspace').eq('code', c).maybeSingle(); return data && data.owner_workspace === workspace ? data : null; };
    if (action === 'publish') {
      let code = code0; const row = await mine(code); if (!row) code = newCode();
      const pin = String(req.body.pin || '').trim(); const openAt = Number.isFinite(+req.body.openAt) && +req.body.openAt > 0 ? new Date(+req.body.openAt).toISOString() : null;
      const payload = { owner_workspace: workspace, pin_hash: pin ? hashPin(code, pin) : null, open_at: openAt, revoked: false, snapshot: sanitize(req.body.snapshot || {}), updated_at: new Date().toISOString() };
      const r = row ? await supabase.from('hl_legacies').update(payload).eq('code', code) : await supabase.from('hl_legacies').insert({ code, ...payload }); if (r.error) throw r.error;
      return res.status(row ? 200 : 201).json({ code });
    }
    if (action === 'revoke') { if (!(await mine(code0))) return res.status(403).json({ error: 'Action non autoris\u00e9e' }); await supabase.from('hl_legacies').delete().eq('code', code0); return res.status(200).json({ ok: true }); }
    return res.status(400).json({ error: 'Action inconnue' });
  } catch (err) {
    console.error('forever error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
