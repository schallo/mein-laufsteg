import { test as base, expect, type Page } from '@playwright/test';

/** Every test fails on a console error and on any request to another host. */
const test = base.extend<{ page: Page }>({
  page: async ({ page, baseURL }, use) => {
    const wrong: string[] = [];
    page.on('console', m => { if (m.type() === 'error') wrong.push(m.text()); });
    page.on('pageerror', e => wrong.push(e.message));
    page.on('request', r => { if (!/^(blob|data):/.test(r.url()) && !r.url().startsWith(baseURL!)) wrong.push(r.url()); });
    await use(page);
    expect(wrong).toEqual([]);
  },
});

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

async function walk(page: Page, key: string, until: string) {
  await page.keyboard.down(key);
  await expect(page.getByRole('button', { name: until, exact: true })).toBeVisible({ timeout: 20_000 });
  await page.keyboard.up(key);
}

async function enterRoom(page: Page) {
  await page.goto('/');
  await press(page, 'Start');
  await press(page, "Los geht's!");
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0);
}

test('dresses the figure', async ({ page }) => {
  await enterRoom(page);
  await walk(page, 'ArrowUp', 'Öffnen');
  await press(page, 'Öffnen');
  const shirt = page.getByRole('button', { name: 'T-Shirt', exact: true });
  await expect(page.getByRole('button', { name: 'Farbe', exact: true })).toBeDisabled();
  await expect(shirt).toHaveAttribute('aria-pressed', 'false');
  await shirt.click();
  await expect(shirt).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Farbe');
  await press(page, 'Rot');
  await expect(page.getByRole('button', { name: 'Rot', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Fertig');
  await expect(shirt).toHaveCount(0);
  await press(page, 'Öffnen');
  await expect(shirt).toHaveAttribute('aria-pressed', 'true');
});
