import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `vite build --mode standalone` produces an offline build (on-device storage, relative paths).
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'standalone' ? './' : '/',
  define: mode === 'standalone' ? { 'import.meta.env.VITE_STANDALONE': JSON.stringify('true') } : {},
  build: { outDir: mode === 'standalone' ? 'dist-standalone' : 'dist', chunkSizeWarningLimit: 1500 },
  server: { port: 5173, proxy: { '/api': 'http://localhost:8787' } },
}));
