import { defineConfig, devices } from '@playwright/test';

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
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 915, height: 412 } } }
  ],
  webServer: {
    command: 'npm start -- --port 1235 --strictPort',
    url: 'http://localhost:1235',
    reuseExistingServer: !process.env.CI
  }
});
