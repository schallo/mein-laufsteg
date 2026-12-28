import { defineConfig, devices } from '@playwright/test';

/** GitHub's computers have no graphics card: a smaller picture and more patience there. SLOW=1 tries that at home. */
const slow = !!process.env.CI || !!process.env.SLOW;

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  workers: slow ? 2 : 4,
  timeout: slow ? 150_000 : 60_000,
  expect: { timeout: slow ? 20_000 : 5_000 },
  use: { baseURL: 'http://localhost:4173/', actionTimeout: slow ? 30_000 : 10_000 }, // a missing button fails quickly
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: slow ? { width: 720, height: 450 } : { width: 1440, height: 900 }, launchOptions: { args: slow ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : process.platform === 'win32' ? ['--use-angle=d3d11'] : [] } } },
    { name: 'webkit', use: { ...devices['iPhone 14 Pro Max'] } },
  ],
});
