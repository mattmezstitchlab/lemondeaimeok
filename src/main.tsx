import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import PreviewViewer from './components/PreviewViewer.tsx'
import MiniSiteViewer from './components/MiniSiteViewer.tsx'
import GalerieMount from './galerie/Mount.tsx'
import { handleGoogleRedirect } from './lib/googleAuth'
import { useApp } from './lib/store'

/**
 * Point d'accès de diagnostic (lecture + actions du store), utilisé par les
 * vérifications automatisées de chaque parcours. Il n'expose rien de plus que
 * ce que l'interface permet déjà, et ne contourne aucune règle du moteur.
 * Volontairement discret : aucun écran ne s'appuie dessus.
 */
if (typeof window !== 'undefined') (window as unknown as { __store: typeof useApp }).__store = useApp

/* La galerie privée se branche AVANT tout le reste : elle a besoin du store
   réel, mais elle ne doit jamais toucher aux données réelles. Elle ouvre son
   propre monde de démonstration et le rend en sortant. */
const galerie = new URLSearchParams(location.search).has('galerie')
const pcode = new URLSearchParams(location.search).get('p')
const viewer = pcode && /^[A-Za-z0-9]{6,24}$/.test(pcode) ? pcode : null
const scode = new URLSearchParams(location.search).get('site')
const siteCode = scode && /^[A-Za-z0-9]{6,24}$/.test(scode) ? scode : null
if (!viewer && !siteCode && !galerie) {
  const q = new URLSearchParams(location.search);
  if (!q.has('atelier') && !q.has('s') && !q.has('m')) useApp.setState({ landing: true });
  void handleGoogleRedirect();
}

/* La racine elle-même, pour que les vérifications puissent démonter la galerie
   proprement : retirer les nœuds du DOM ne déclenche aucun nettoyage React, et
   c'est précisément le nettoyage qui rend le monde réel. */
const racine = createRoot(document.getElementById('root')!)
;(window as unknown as { __root: typeof racine }).__root = racine

racine.render(
  <StrictMode>
    {galerie ? <GalerieMount /> : siteCode ? <MiniSiteViewer code={siteCode} /> : viewer ? <PreviewViewer code={viewer} /> : <App />}
  </StrictMode>,
)

/* Pas d'enregistrement du service worker pour la galerie : elle met le monde
   réel de côté, elle ne doit pas en garder une copie en cache. */
if ('serviceWorker' in navigator && import.meta.env.PROD && !galerie) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => { try { const x = new URL(u); return (x.origin === location.origin && !x.pathname.startsWith('/api/')) || /gstatic|googleapis/.test(x.hostname); } catch { return false; } });
      reg.active?.postMessage({ type: 'cache', urls: [...urls, '/'] });
    }).catch(() => undefined)
  })
}
