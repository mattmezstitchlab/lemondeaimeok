/**
 * Lanceur d'aperçu HORS LOGE — LOCAL UNIQUEMENT.
 * Vite (code source réel du dépôt) + middleware `/api/*` en mémoire.
 * Aucun fichier du dépôt n'est modifié à l'exécution.
 */
import { createServer } from 'vite';
import { apiShim } from './api-shim.mjs';

const PORT = Number(process.env.PORT || 5173);
const HOST = '0.0.0.0';

const server = await createServer({
  server: {
    host: HOST,
    port: PORT,
    strictPort: true,
    // L'aperçu est servi sous un hôte proxifié par la plateforme :
    // on autorise tous les hôtes pour que l'iframe et le live-preview fonctionnent.
    allowedHosts: true,
    cors: true,
    hmr: { clientPort: 443, protocol: 'wss' },
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
  },
  plugins: [
    {
      name: 'horsloge-api-shim',
      configureServer(s) {
        // Diagnostic : trace minimale côté terminal (avant le shim).
        s.middlewares.use((req, _res, next) => {
          if (req.url?.startsWith('/api/')) console.log('[api]', req.method, req.url);
          next();
        });
        s.middlewares.use(apiShim());
      },
    },
  ],
});

await server.listen();
server.printUrls();
console.log(`\n  HORS LOGE — aperçu local sur http://${HOST}:${PORT}`);
console.log('  Backend : mémoire du serveur (api-shim.mjs), aucune base de données.\n');
