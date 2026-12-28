import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // The Netlify site already defines these without a VITE_ prefix.
  envPrefix: ['VITE_', 'FIREBASE_', 'FIRESTORE_'],
  server: { port: 1234 },
  preview: { port: 1234 },
  build: { sourcemap: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test-setup.ts'],
    restoreMocks: true
  }
});
