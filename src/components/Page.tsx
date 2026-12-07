import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { t } from '../lib/i18n';

export const pageStyle: React.CSSProperties = { background: 'color-mix(in srgb, var(--bg) 95%, transparent)', backdropFilter: 'blur(28px)', WebkitBackdropFilter: 'blur(28px)' };

export default function Page({ kicker, title, onClose, children, wide, footer, closeLabel = 'Retour au cadran', aside }: { kicker: string; title: string; onClose: () => void; children: React.ReactNode; wide?: boolean; footer?: React.ReactNode; closeLabel?: string; aside?: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.99 }} transition={{ duration: 0.28, ease: 'easeOut' }}
      className="page fixed inset-0 z-40 overflow-y-auto" style={pageStyle} role="dialog" aria-label={title}>
      <div className="mx-auto px-5 sm:px-8 md:pl-[4.5rem] pt-[5.4rem] sm:pt-[6.4rem] pb-28" style={{ maxWidth: wide ? 1120 : 840 }}>
        <button onClick={onClose} className="inline-flex items-center gap-2 text-[0.95rem] mb-5 opacity-70 hover:opacity-100 transition" style={{ color: 'var(--fg)' }}><ArrowLeft size={18} />{t(closeLabel)}</button>
        <div className="mb-8">
          <div className="kicker">{kicker}</div>
          <h1 className="serif text-[2.1rem] sm:text-[3.1rem] leading-[1.05] mt-1.5" style={{ fontWeight: 700, letterSpacing: '-.03em' }}>{title}</h1>
        </div>
        {aside ? <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-8 lg:gap-12 items-start">{aside}<div className="space-y-7 min-w-0">{children}</div></div> : <div className="space-y-8">{children}</div>}
      </div>
      {footer && <div className="sticky bottom-0 z-10 border-t" style={{ borderColor: 'var(--faint)', background: 'color-mix(in srgb, var(--bg) 70%, transparent)', backdropFilter: 'blur(30px) saturate(1.8)', WebkitBackdropFilter: 'blur(30px) saturate(1.8)' }}><div className="mx-auto px-5 sm:px-8 py-4" style={{ maxWidth: wide ? 1120 : 840 }}>{footer}</div></div>}
    </motion.div>
  );
}
