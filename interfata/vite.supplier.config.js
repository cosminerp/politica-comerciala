import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';

// Portalul furnizorilor (achiziții): construcție separată, publicată în htdocs/furnizor.
// Folosește stilul portalului clienților; codul și sesiunile sunt complet separate de platforma internă.
export default defineConfig({
  plugins: [react()],
  root: fileURLToPath(new URL('./furnizor', import.meta.url)),
  base: './',
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: fileURLToPath(new URL('./dist/furnizor', import.meta.url)),
    emptyOutDir: true,
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
  },
});
