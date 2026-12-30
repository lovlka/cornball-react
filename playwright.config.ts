import { defineConfig, devices } from '@playwright/test';

/** Runs against a build, since only a build has a service worker. */
const OFFLINE = '**/offline.spec.ts';
const OFFLINE_BUILD = '--outDir node_modules/.cache/offline-build';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:1235',
    locale: 'en-US',
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'desktop', testIgnore: OFFLINE, use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', testIgnore: OFFLINE, use: { ...devices['Pixel 7'], viewport: { width: 915, height: 412 } } },
    { name: 'offline', testMatch: OFFLINE, use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:1237' } }
  ],
  webServer: [
    {
      command: 'npm start -- --port 1235 --strictPort',
      url: 'http://localhost:1235',
      reuseExistingServer: !process.env.CI
    },
    {
      command: `npm run build -- ${OFFLINE_BUILD} --emptyOutDir && npm run preview -- ${OFFLINE_BUILD} --port 1237 --strictPort`,
      url: 'http://localhost:1237',
      // Firestore for a project that does not exist: the test answers for it.
      env: { FIREBASE_API_KEY: 'test', FIREBASE_AUTH_DOMAIN: 'localhost', FIRESTORE_PROJECT_ID: 'cornball-test' }
    }
  ]
});
