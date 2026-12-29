import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { serviceWorker } from './scripts/service-worker.ts';

export default defineConfig({
  plugins: [react(), serviceWorker()],
  // The Netlify site already defines these without a VITE_ prefix.
  envPrefix: ['VITE_', 'FIREBASE_', 'FIRESTORE_'],
  server: { port: 1234 },
  // Not the port of the dev server: the build's service worker would answer there too.
  preview: { port: 1236 },
  build: { sourcemap: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test-setup.ts'],
    restoreMocks: true
  }
});
