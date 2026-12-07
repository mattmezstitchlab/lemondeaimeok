import crypto from 'node:crypto';
import supabase from './db-client.js';

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
};
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const newCode = () => Array.from(crypto.randomBytes(8), (b) => ALPHA[b % ALPHA.length]).join('');
const hash = (ws, code) => crypto.createHash('sha256').update(`${ws}:${code}`).digest('hex').slice(0, 12);
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
const color = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#a5b4fc');
const MAX_MEMBERS = 40;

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

function sanitizeBusy(busy) {
  if (!Array.isArray(busy)) return [];
  const now = Date.now();
  const out = [];
  for (const b of busy) {
    if (!Array.isArray(b) || out.length >= 600) continue;
    const s = Number(b[0]), e = Number(b[1]);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) continue;
    if (e < now - 864e5 || s > now + 75 * 864e5) continue;
    out.push([Math.round(s), Math.round(e)]);
  }
  return out;
}

async function snapshot(code, me) {
  const [sp, mem, locs] = await Promise.all([
    supabase.from('hl_spaces').select('*').eq('code', code).maybeSingle(),
    supabase.from('hl_space_members').select('*').eq('code', code).limit(100),
    supabase.from('hl_space_locs').select('*').eq('code', code).limit(100),
  ]);
  if (sp.error) throw sp.error;
  if (mem.error) throw mem.error;
  if (!sp.data) return null;
  const now = Date.now();
  const L = new Map((locs.error ? [] : locs.data).map((r) => [r.member_hash, r]));
  return {
    space: { code, name: sp.data.name, kind: sp.data.kind, owner: sp.data.owner_hash === me },
    members: mem.data.map((m) => {
      const r = L.get(m.member_hash); const until = r?.until ? Date.parse(r.until) : 0; const live = r?.loc && until > now;
      return { id: m.member_hash, self: m.member_hash === me, name: m.name, color: m.color, busy: m.busy || [], online: now - Date.parse(m.updated_at) < 90000, updatedAt: Date.parse(m.updated_at), castId: r?.person_id || undefined, loc: live ? r.loc : undefined, until: live ? until : undefined };
    }),
  };
}
const CASTID = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(v) ? v : null);
const LOC = (l) => { const lat = +l?.lat, lng = +l?.lng, acc = +l?.acc; if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null; return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, acc: Number.isFinite(acc) ? Math.min(5000, Math.round(acc)) : null, at: Date.now() }; };
const MAX_SHARE_MS = 12 * 36e5;

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { action, workspace } = req.body || {};
    const bad = await authorize(req, workspace);
    if (bad) return res.status(bad).json({ error: bad === 401 ? 'Non autorisé' : 'Identifiant invalide' });
    const name = clean(req.body.displayName, 40) || 'Membre';

    if (action === 'create') {
      const spaceName = clean(req.body.name, 60);
      if (!spaceName) return res.status(400).json({ error: 'Donnez un nom à l’espace.' });
      let code = '';
      for (let i = 0; i < 5; i++) {
        code = newCode();
        const me = hash(workspace, code);
        const ins = await supabase.from('hl_spaces').insert({ code, name: spaceName, kind: clean(req.body.kind, 30) || 'équipe', owner_hash: me }).select().single();
        if (!ins.error) break;
        if (ins.error.code !== '23505') throw ins.error;
        code = '';
      }
      if (!code) return res.status(500).json({ error: 'Création impossible, réessayez.' });
      const me = hash(workspace, code);
      const up = await supabase.from('hl_space_members').upsert({ id: `${code}:${me}`, code, member_hash: me, name, color: color(req.body.color), busy: sanitizeBusy(req.body.busy), updated_at: new Date().toISOString() });
      if (up.error) throw up.error;
      return res.status(201).json(await snapshot(code, me));
    }

    const code = clean(req.body.code, 24).toLowerCase();
    if (!/^[a-z0-9]{6,24}$/.test(code)) return res.status(400).json({ error: 'Code invalide' });
    const me = hash(workspace, code);

    if (action === 'join') {
      const snap = await snapshot(code, me);
      if (!snap) return res.status(404).json({ error: 'Aucun espace ne correspond à ce code.' });
      if (!snap.members.some((m) => m.self) && snap.members.length >= MAX_MEMBERS) return res.status(409).json({ error: 'Cet espace est complet.' });
      const up = await supabase.from('hl_space_members').upsert({ id: `${code}:${me}`, code, member_hash: me, name, color: color(req.body.color), busy: sanitizeBusy(req.body.busy), updated_at: new Date().toISOString() });
      if (up.error) throw up.error;
      return res.status(200).json(await snapshot(code, me));
    }

    if (action === 'sync') {
      const row = await supabase.from('hl_space_members').select('id').eq('id', `${code}:${me}`).maybeSingle();
      if (row.error) throw row.error;
      if (!row.data) return res.status(404).json({ error: 'Vous ne faites plus partie de cet espace.' });
      const patch = { busy: sanitizeBusy(req.body.busy), updated_at: new Date().toISOString() };
      if (req.body.displayName) patch.name = name;
      if (req.body.color) patch.color = color(req.body.color);
      const up = await supabase.from('hl_space_members').update(patch).eq('id', `${code}:${me}`);
      if (up.error) throw up.error;
      if (CASTID(req.body.castId)) await supabase.from('hl_space_locs').upsert({ id: `${code}:${me}`, code, member_hash: me, person_id: CASTID(req.body.castId) });
      const snap = await snapshot(code, me);
      if (!snap) return res.status(404).json({ error: 'Cet espace n’existe plus.' });
      return res.status(200).json(snap);
    }

    if (action === 'locshare' || action === 'locupdate') {
      const row = await supabase.from('hl_space_members').select('id').eq('id', `${code}:${me}`).maybeSingle();
      if (row.error) throw row.error;
      if (!row.data) return res.status(404).json({ error: 'Vous ne faites pas partie de cet espace.' });
      const loc = LOC(req.body.loc); if (!loc) return res.status(400).json({ error: 'Position invalide' });
      const id = `${code}:${me}`;
      const cur = await supabase.from('hl_space_locs').select('until').eq('id', id).maybeSingle();
      let until;
      if (action === 'locshare') { const ms = Math.max(5 * 60000, Math.min(MAX_SHARE_MS, +req.body.ms || 3600000)); until = Date.now() + ms; }
      else { until = cur.data?.until ? Date.parse(cur.data.until) : 0; if (until <= Date.now()) return res.status(409).json({ error: 'Le partage est terminé.' }); }
      const payload = { id, code, member_hash: me, loc, until: new Date(until).toISOString(), updated_at: new Date().toISOString() };
      if (CASTID(req.body.castId)) payload.person_id = CASTID(req.body.castId);
      const up = await supabase.from('hl_space_locs').upsert(payload);
      if (up.error) throw up.error;
      return res.status(200).json({ until });
    }
    if (action === 'locstop') {
      const up = await supabase.from('hl_space_locs').update({ loc: null, until: null, updated_at: new Date().toISOString() }).eq('id', `${code}:${me}`);
      if (up.error) throw up.error;
      return res.status(200).json({ ok: true });
    }

    if (action === 'leave') {
      await supabase.from('hl_space_members').delete().eq('id', `${code}:${me}`);
      await supabase.from('hl_space_locs').delete().eq('id', `${code}:${me}`);
      const left = await supabase.from('hl_space_members').select('id').eq('code', code).limit(1);
      if (!left.error && !left.data?.length) await supabase.from('hl_spaces').delete().eq('code', code);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: 'Action inconnue' });
  } catch (err) {
    console.error('space error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
