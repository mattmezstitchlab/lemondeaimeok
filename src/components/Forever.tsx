import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Lock, Plus, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { AddMemory, useForever, MemoryMedia, AuthBadge } from './ForeverCommon';
import Page from './Page';

export default function ForeverPage() {
  const A = useApp.getState;
  const F = useForever();
  const [tab, setTab] = useState<'memories' | 'capsules' | 'book'>('memories');
  const [adding, setAdding] = useState(false);

  if (!F) return null;

  const memories = F.memories || [];
  const capsules = F.capsules || [];

  return (
    <Page kicker="Forever" title="Mémoire long terme" wide onClose={() => A().setPanel(null)}>
      <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar">
        {([['memories', 'Mémoires'], ['capsules', 'Capsules'], ['book', 'Livre de vie']] as const).map(([id, l]) => (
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

      {tab === 'book' && (
        <div className="text-center py-12 space-y-4">
          <BookOpen size={40} className="mx-auto opacity-60" />
          <p className="serif text-xl">Le livre de vie</p>
          <p style={{ color: 'var(--dim)' }}>Les chapitres se construisent à partir de vos souvenirs.</p>
          <button className="btn-ghost" onClick={() => A().toast('Le livre se remplit au fil des souvenirs.')}>Voir la structure</button>
        </div>
      )}
    </Page>
  );
}
