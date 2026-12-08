// Diagnostic (LOCAL) : build non minifié en mode développement, pour lire les messages React complets.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  logLevel: 'warn',
  define: { 'process.env.NODE_ENV': '"development"' },
  build: { outDir: '/tmp/hldev', emptyOutDir: true, minify: false, lib: { entry: 'src/main.tsx', name: 'HL', formats: ['iife'], fileName: () => 'hl.js' } },
});
