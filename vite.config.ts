import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { rollupOptions: { input: ['index.html', 'pruefseite.html'].filter(f => existsSync(f)) } },
  test: { include: ['tests/*.test.ts'] },
});
