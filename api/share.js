import supabase from './db-client.js';

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
};
const PERMS = ['read', 'collab', 'admin'];

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const code = String(req.query.code || '');
      if (!/^[A-Za-z0-9]{6,24}$/.test(code)) return res.status(400).json({ error: 'Code invalide' });
      const { data, error } = await supabase.from('hl_shared').select('*').eq('code', code).maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ error: 'Moment partagé introuvable ou révoqué' });
      return res.status(200).json({ code: data.code, perm: data.perm, rev: data.rev, moment: data.moment, updatedAt: Date.parse(data.updated_at) });
    }
    if (req.method === 'POST') {
      const { code, workspace, moment, perm, baseRev } = req.body || {};
      if (!/^[A-Za-z0-9]{6,24}$/.test(String(code)) || !workspace || !moment || !PERMS.includes(perm)) return res.status(400).json({ error: 'Requête invalide' });
      let { data: row, error } = await supabase.from('hl_shared').select('*').eq('code', code).maybeSingle();
      if (error) throw error;
      const safe = { ...moment };
      delete safe.finance; delete safe.reminders; delete safe.isDemo; delete safe.owner; delete safe.shareOwner; delete safe.recurrence; delete safe.exdates;
      if (!row) {
        const ins = await supabase.from('hl_shared').insert({ code, owner_workspace: workspace, perm, rev: 1, moment: safe }).select().single();
        if (!ins.error) return res.status(201).json({ rev: 1, perm });
        if (ins.error.code !== '23505') throw ins.error;
        const again = await supabase.from('hl_shared').select('*').eq('code', code).maybeSingle();
        if (again.error || !again.data) throw ins.error;
        row = again.data;
      }
      const isOwner = row.owner_workspace === workspace;
      if (!isOwner && !['collab', 'admin'].includes(row.perm)) return res.status(403).json({ error: 'Ce moment est en lecture seule pour vous.' });
      if (baseRev != null && baseRev < row.rev && !isOwner) return res.status(409).json({ error: 'Version obsolète', rev: row.rev, moment: row.moment, perm: row.perm });
      const newPerm = isOwner || row.perm === 'admin' ? perm : row.perm;
      const rev = row.rev + 1;
      const up = await supabase.from('hl_shared').update({ moment: safe, perm: newPerm, rev, updated_at: new Date().toISOString() }).eq('code', code).select().single();
      if (up.error) throw up.error;
      return res.status(200).json({ rev, perm: newPerm });
    }
    if (req.method === 'DELETE') {
      const { code, workspace } = req.body || {};
      const { data: row } = await supabase.from('hl_shared').select('owner_workspace').eq('code', code).maybeSingle();
      if (row && row.owner_workspace !== workspace) return res.status(403).json({ error: 'Seul le propriétaire peut révoquer le partage.' });
      await supabase.from('hl_shared').delete().eq('code', code);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('share error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
