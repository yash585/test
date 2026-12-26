import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // `npm run dev` forwards /api to the backend (the browser then talks to one origin, so no CORS). Set VITE_API_PROXY to point elsewhere.
  server: { proxy: { '/api': { target: process.env.VITE_API_PROXY ?? 'http://127.0.0.1:9000', changeOrigin: false } } },
  resolve: { alias: { '@ds': fileURLToPath(new URL('./src/design-system', import.meta.url)), '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    globals: true,
    css: false,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.tsx'],
  },
});
