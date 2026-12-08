// Vérification de rendu (LOCAL, outil de diagnostic) : bundle IIFE chargé ensuite dans jsdom.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  logLevel: 'warn',
  build: {
    outDir: '/tmp/hlbundle',
    emptyOutDir: true,
    minify: false,
    lib: { entry: 'src/main.tsx', name: 'HL', formats: ['iife'], fileName: () => 'hl.js' },
  },
});
