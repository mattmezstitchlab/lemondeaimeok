import crypto from 'node:crypto';
import supabase from './db-client.js';

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
};
const OK = /^(image|video|audio)\/|^application\/pdf$|^text\/plain$/;

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'DELETE') {
    try {
      const { workspace, url } = req.body || {};
      if (!workspace || typeof url !== 'string') return res.status(400).json({ error: 'Requête invalide' });
      const m = /\/storage\/v1\/object\/public\/hl-media\/(.+)$/.exec(url.split('?')[0]);
      if (!m) return res.status(400).json({ error: 'Fichier inconnu' });
      const path = decodeURIComponent(m[1]); const folder = crypto.createHash('sha256').update(String(workspace)).digest('hex').slice(0, 20);
      if (!path.startsWith(`${folder}/`)) return res.status(403).json({ error: 'Ce fichier ne vous appartient pas.' });
      const { error } = await supabase.storage.from('hl-media').remove([path]);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    } catch (err) { console.error('upload delete error:', err); return res.status(500).json({ error: err.message || String(err) }); }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { workspace, fileName, fileBase64, contentType } = req.body || {};
    if (!workspace || !fileName || !fileBase64) return res.status(400).json({ error: 'Fichier manquant' });
    if (!OK.test(contentType || '')) return res.status(400).json({ error: 'Type de fichier non pris en charge' });
    const buffer = Buffer.from(fileBase64, 'base64');
    if (buffer.length > 3.2 * 1024 * 1024) return res.status(413).json({ error: 'Fichier trop volumineux (3 Mo maximum)' });
    const folder = crypto.createHash('sha256').update(String(workspace)).digest('hex').slice(0, 20);
    const safe = String(fileName).replace(/[^A-Za-z0-9._-]+/g, '_').slice(-60);
    const path = `${folder}/${crypto.randomUUID()}-${safe}`;
    const { error } = await supabase.storage.from('hl-media').upload(path, buffer, { contentType, upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from('hl-media').getPublicUrl(path);
    return res.status(200).json({ url: data.publicUrl, name: fileName });
  } catch (err) {
    console.error('upload error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
