export async function uploadFile(file: File, workspace: string): Promise<{ url: string; name: string }> {
  if (file.size > 3 * 1024 * 1024) throw new Error('Fichier trop volumineux (3 Mo maximum).');
  const b64 = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('Lecture impossible')); r.readAsDataURL(file); });
  const r = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ workspace, fileName: file.name, fileBase64: b64, contentType: file.type }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Échec du téléversement');
  return j;
}

/** Supprime réellement un fichier téléversé (le dossier doit appartenir à cet espace de travail). */
export async function deleteUploaded(url: string, workspace: string): Promise<boolean> {
  if (!/\/storage\/v1\/object\/public\/hl-media\//.test(url)) return false;
  try { const r = await fetch('/api/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ workspace, url }) }); return r.ok; } catch { return false; }
}
