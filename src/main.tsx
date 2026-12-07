import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import PreviewViewer from './components/PreviewViewer.tsx'
import MiniSiteViewer from './components/MiniSiteViewer.tsx'
import { handleGoogleRedirect } from './lib/googleAuth'

const pcode = new URLSearchParams(location.search).get('p')
const viewer = pcode && /^[A-Za-z0-9]{6,24}$/.test(pcode) ? pcode : null
const scode = new URLSearchParams(location.search).get('site')
const siteCode = scode && /^[A-Za-z0-9]{6,24}$/.test(scode) ? scode : null
if (!viewer && !siteCode) void handleGoogleRedirect()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {siteCode ? <MiniSiteViewer code={siteCode} /> : viewer ? <PreviewViewer code={viewer} /> : <App />}
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => { try { const x = new URL(u); return (x.origin === location.origin && !x.pathname.startsWith('/api/')) || /gstatic|googleapis/.test(x.hostname); } catch { return false; } });
      reg.active?.postMessage({ type: 'cache', urls: [...urls, '/'] });
    }).catch(() => undefined)
  })
}
