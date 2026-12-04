// End-to-end tests: the real app in Chromium at phone size (412 × 915, a Pixel 7), with every
// network call answered from local fixtures (e2e/mock.ts). Run: npm run e2e
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'], // a stray test.only fails the CI run
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Pixel 7'],
    browserName: 'chromium',
    baseURL: 'http://localhost:4300',
    geolocation: { latitude: 36.85, longitude: 11.1 }, // Kélibia
    permissions: ['geolocation'],
    timezoneId: 'Africa/Tunis',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npx ng serve --port 4300',
    url: 'http://localhost:4300',
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
