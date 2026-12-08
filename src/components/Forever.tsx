import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Download, Lock, Plus, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { AddMemory, useForever, MemoryMedia, AuthBadge, saveBlobAs } from './ForeverCommon';
import Page from './Page';
import { buildArchive } from '../lib/archive';
import { checkFiche, ficheFingerprint } from '../lib/fiche';
import { chaptersOrdered, composeBook } from '../lib/forever';

export default function ForeverPage() {
  const A = useApp.getState;
  const F = useForever();
  const [tab, setTab] = useState<'memories' | 'capsules' | 'book' | 'keep'>('memories');
  const [adding, setAdding] = useState(false);
  const [arch, setArch] = useState<{ done: number; total: number; label: string } | null>(null);
  const [code, setCode] = useState('');
  const [verdict, setVerdict] = useState<'same' | 'changed' | 'unknown' | null>(null);
  const exportArchive = async () => {
    if (!F) return;
    setArch({ done: 0, total: 0, label: 'Préparation' });
    try {
      const r = await buildArchive(useApp.getState().data, useApp.getState().settings, F.f!, (done, total, label) => setArch({ done, total, label }));
      saveBlobAs(r.blob, `AIME-archive-${new Date().toISOString().slice(0, 10)}.zip`);
      A().toast(`Dossier prêt : ${r.files} fichier${r.files > 1 ? 's' : ''}${r.failed.length ? `, ${r.failed.length} média non récupéré` : ''}.`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      A().toast(`L’archive n’a pas pu être construite (${msg.slice(0, 90)}). Réessayez depuis un ordinateur.`, { essential: true });
    } finally { setArch(null); }
  };

  if (!F) return null;

  const memories = F.mems || [];
  const capsules = F.f?.capsules || [];

  return (
    <Page kicker="Forever" title="Mémoire long terme" wide onClose={() => A().setPanel(null)}>
      <button className="btn-ghost mb-4" onClick={() => A().setPanel('memory')}>Retour à la mémoire</button>
      <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar">
        {([['memories', 'Mémoires'], ['capsules', 'Capsules'], ['book', 'Livre de vie'], ['keep', 'Conserver']] as const).map(([id, l]) => (
          <button key={id} className={`chip ${tab === id ? 'chip-on' : ''}`} onClick={() => setTab(id)}>{l}</button>
        ))}
      </div>

      {tab === 'memories' && (
        <div className="space-y-4">
          <button className="btn-solid" onClick={() => setAdding(true)}><Plus size={16} className="inline mr-1.5 -mt-0.5" />Ajouter un souvenir</button>
          {adding && <AddMemory onDone={() => setAdding(false)} />}
          {memories.length === 0 && <p className="text-center py-8" style={{ color: 'var(--dim)' }}>Aucun souvenir long terme pour l’instant.</p>}
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
            {memories.map((m) => (
              <div key={m.ref} className="card space-y-2">
                <MemoryMedia m={m} />
                <div className="flex items-center gap-2">
                  <AuthBadge a={m.auth} />
                  <span className="text-sm truncate">{m.moment?.title || 'Souvenir'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'capsules' && (
        <div className="space-y-3">
          <p className="text-sm" style={{ color: 'var(--dim)' }}>Capsules scellées. Elles s’ouvriront à la date prévue.</p>
          {capsules.length === 0 && <p className="text-center py-8" style={{ color: 'var(--dim)' }}>Aucune capsule pour l’instant.</p>}
          {capsules.map((c) => (
            <div key={c.id} className="card flex items-center gap-3">
              <Lock size={18} style={{ color: 'var(--glow)' }} />
              <div className="flex-1 min-w-0">
                <div className="font-medium">{c.author}</div>
                <div className="text-sm" style={{ color: 'var(--dim)' }}>S’ouvre le {new Date(c.openAt).toLocaleDateString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'keep' && (
        <div className="space-y-4">
          <div className="card space-y-2">
            <div className="lbl">Le dossier qui se lit sans AIME</div>
            <p>Un dossier unique à conserver en lieu sûr : le livre de vie en page web, les photographies et enregistrements, et toutes les données lisibles (relations, chronologie du vécu, risques assumés, capsules). Il s’ouvre dans un navigateur, même dans vingt ans, sans l’application.</p>
            <p className="text-sm" style={{ color: 'var(--dim)' }}>Il contient aussi les contenus privés et les capsules encore scellées. C’est voulu : une transmission incomplète n’est pas une transmission. Conservez-le comme un album de famille.</p>
          </div>
          <div className="card space-y-2">
            <div className="lbl flex items-center gap-2"><ShieldCheck size={16} /> Trois copies, trois lieux</div>
            <p className="text-sm">Un disque chez vous, un cloud personnel, un proche. Aucune conservation éternelle n’est garantie par l’application — la transmission est un geste, pas un service.</p>
            <p className="text-sm" style={{ color: 'var(--dim)' }}>Ce dossier n’est ni un testament, ni un dispositif juridique successoral.</p>
          </div>
          {F.W && (() => {
            const cur = ficheFingerprint(useApp.getState().data, F.W!, useApp.getState().settings.tz);
            return (
              <div className="card space-y-2">
                <div className="lbl">Lire une empreinte</div>
                <p className="text-sm">Chaque fiche du Jour J porte une empreinte. Si quelqu’un vous montre une fiche imprimée, saisissez son empreinte : vous saurez si le programme a changé depuis.</p>
                <p className="text-sm" style={{ color: 'var(--dim)' }}>Une empreinte n’est pas une signature : elle ne prouve pas qui a imprimé la fiche, seulement si les deux versions disent la même chose.</p>
                <div className="flex gap-2">
                  <input className="field flex-1" placeholder="ex. 1NQD3VK" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} aria-label="Empreinte de la fiche" />
                  <button className="btn-ghost shrink-0" onClick={() => setVerdict(checkFiche(code))} disabled={!code.trim()}>Vérifier</button>
                </div>
                {verdict === 'same' && <p className="text-sm" style={{ color: '#86efac' }}>Même programme : cette fiche correspond à ce que contient AIME aujourd’hui.</p>}
                {verdict === 'changed' && <p className="text-sm" style={{ color: '#ff6b57' }}>Programme changé depuis l’impression : quelque chose a bougé (un horaire, un lieu, un état, un vécu). Comparez avant de vous fier à la fiche. Empreinte actuelle : <span className="mono">{cur}</span>.</p>}
                {verdict === 'unknown' && <p className="text-sm" style={{ color: '#fcd34d' }}>Empreinte illisible, ou aucun mariage actif : rien à comparer.</p>}
              </div>
            );
          })()}
          <button className="btn-solid" onClick={exportArchive} disabled={!!arch}>
            <Download size={16} className="inline mr-2 -mt-0.5" />
            {arch ? `${arch.label}${arch.total ? ` · ${arch.done}/${arch.total}` : ''}` : 'Construire le dossier de transmission'}
          </button>
          {arch && <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--glass-b)' }}><div style={{ width: arch.total ? `${Math.round((arch.done / arch.total) * 100)}%` : '8%', background: 'var(--fg)', height: '100%', transition: 'width .2s' }} /></div>}
        </div>
      )}

      {tab === 'book' && (() => {
        /* Le livre se compose à la lecture : chaque souvenir déjà présent trouve son chapitre.
           On ne stocke rien ici — composer n'écrit pas. */
        const bk = composeBook(F.f!.book, useApp.getState().data);
        const chs = chaptersOrdered(bk, useApp.getState().data);
        const total = chs.reduce((n, c) => n + c.items.length, 0);
        return (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <BookOpen size={22} className="opacity-70" />
              <div><div className="serif text-xl">{bk.title}</div><div className="text-sm" style={{ color: 'var(--dim)' }}>{chs.length} chapitre{chs.length > 1 ? 's' : ''} · {total} souvenir{total > 1 ? 's' : ''}</div></div>
            </div>
            {total === 0 && <p className="text-center py-8" style={{ color: 'var(--dim)' }}>Aucun souvenir pour l’instant. Le livre se remplit des moments marqués « important » et des photos, vidéos et enregistrements conservés.</p>}
            {chs.map((c) => (
              <div key={c.id} className="card">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="font-medium">{c.title}</div>
                  <span className="text-sm shrink-0" style={{ color: 'var(--dim)' }}>{c.items.length}</span>
                </div>
                {c.items.length === 0 && <p className="text-sm mt-1" style={{ color: 'var(--dim)' }}>Chapitre ouvert, encore vide.</p>}
                <div className="mt-2 space-y-1">
                  {c.items.slice(0, 6).map((it) => { const mm = F.mems?.find((x) => x.ref === it.ref); return mm ? <div key={it.ref} className="text-sm truncate" style={{ color: 'var(--dim)' }}>· {it.caption || mm.title}</div> : null; })}
                  {c.items.length > 6 && <div className="text-sm" style={{ color: 'var(--dim)' }}>et {c.items.length - 6} autre{c.items.length - 6 > 1 ? 's' : ''}…</div>}
                </div>
              </div>
            ))}
            <p className="text-sm" style={{ color: 'var(--dim)' }}>Le livre se compose à la lecture ; il ne réécrit jamais vos souvenirs. L’onglet « Conserver » en fait un dossier qui se lit sans AIME.</p>
          </div>
        );
      })()}
    </Page>
  );
}
