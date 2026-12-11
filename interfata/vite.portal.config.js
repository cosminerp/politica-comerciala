import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';

// Portalul clienților: construcție separată (stiluri și cod complet izolate de platforma internă),
// publicată în htdocs/client. Rulează după construcția principală (care golește dist/).
export default defineConfig({
  plugins: [react()],
  root: fileURLToPath(new URL('./client', import.meta.url)),
  base: './',
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: fileURLToPath(new URL('./dist/client', import.meta.url)),
    emptyOutDir: true,
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
  },
});
