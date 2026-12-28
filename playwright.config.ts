import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  timeout: 60_000,
  use: { baseURL: 'http://localhost:4173/', actionTimeout: 10_000 }, // a missing button fails quickly
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions: { args: process.platform === 'win32' ? ['--use-angle=d3d11'] : [] } } },
    { name: 'webkit', use: { ...devices['iPhone 14 Pro Max'] } },
  ],
});
