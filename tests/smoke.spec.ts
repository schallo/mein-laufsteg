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

async function openTanzecke(page: Page, stars: number) {
  await page.addInitScript(n => {
    if (!localStorage.getItem('mein-laufsteg:v1')) localStorage.setItem('mein-laufsteg:v1', JSON.stringify({ stars: n, bought: [], music: true }));
  }, stars);
  await enterRoom(page);
  await reachTanzecke(page);
}

async function reachTanzecke(page: Page) {
  await page.keyboard.down('ArrowDown');
  await walk(page, 'ArrowLeft', 'Öffnen');
  await page.keyboard.up('ArrowDown');
  await press(page, 'Öffnen');
}

test('buys Macarena once', async ({ page }) => {
  await openTanzecke(page, 6);
  const macarena = page.getByRole('listitem').filter({ hasText: 'Macarena' });
  await expect(page.getByText('6 Sterne', { exact: true })).toBeVisible();
  await expect(macarena).toContainText('5 Sterne');
  await macarena.getByRole('button', { name: 'Macarena kaufen' }).click();
  await expect(page.getByText('Macarena für 5 Sterne kaufen?')).toBeVisible();
  await page.getByRole('button', { name: 'Ja, kaufen' }).dblclick();
  await expect(page.getByText('1 Stern', { exact: true })).toBeVisible();
  await expect(macarena).toContainText('Gehört dir');

  await enterRoom(page); // loads the page again
  await reachTanzecke(page);
  await expect(page.getByText('1 Stern', { exact: true })).toBeVisible();
  await expect(macarena).toContainText('Gehört dir');
});

test('shows what is missing', async ({ page }) => {
  await openTanzecke(page, 2);
  await expect(page.getByText('Noch 3 Sterne', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Macarena kaufen' })).toHaveCount(0);
});

async function reachCatwalk(page: Page) {
  await page.keyboard.down('ArrowDown');
  await walk(page, 'ArrowRight', 'Zum Laufsteg');
  await page.keyboard.up('ArrowDown');
  await press(page, 'Zum Laufsteg');
}

test('performs on the catwalk', async ({ page }) => {
  await enterRoom(page);
  await reachCatwalk(page);
  await press(page, 'Tänze');
  await expect(page.getByText('Dein letzter Tanz zählt!')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Macarena' })).toHaveCount(0);
  await press(page, 'Floss');
  await press(page, 'Posen');
  await press(page, 'Siegerpose');
  await press(page, 'Musik aus');
  await expect(page.getByRole('button', { name: 'Musik an', exact: true })).toBeVisible();
  await enterRoom(page);
  await reachCatwalk(page);
  await expect(page.getByRole('button', { name: 'Musik an', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Zur Bewertung', exact: true })).toBeVisible();
});

test('plays a full round and starts the next', async ({ page }) => {
  await enterRoom(page);
  const theme = await page.locator('.thema').innerText();
  await walk(page, 'ArrowUp', 'Öffnen');
  await press(page, 'Öffnen');
  await press(page, 'T-Shirt');
  await press(page, 'Zurück');
  await reachCatwalk(page);
  await press(page, 'Tänze');
  await press(page, 'Floss');
  await page.getByRole('button', { name: 'Zur Bewertung' }).dblclick();

  const stars = page.getByRole('img', { name: /^[1-5] von 5 Sternen$/ });
  await expect(stars).toBeVisible();
  const shown = parseInt((await stars.getAttribute('aria-label'))!);
  const bonus = theme === 'Geist' ? 2 : 0;
  await expect(page.getByText('Passender Tanz! +2 Sterne')).toHaveCount(bonus ? 1 : 0);
  const total = shown + bonus;
  await expect(page.getByText(`Du hast jetzt ${total} ${total === 1 ? 'Stern' : 'Sterne'}`, { exact: true })).toBeVisible();

  await press(page, 'Neue Runde');
  const next = page.getByRole('heading', { level: 1 });
  await expect(next).toBeVisible();
  await expect(next).not.toHaveText(theme);
  await press(page, "Los geht's!");
  await expect(next).toHaveCount(0);
  await walk(page, 'ArrowUp', 'Öffnen');
  await press(page, 'Öffnen');
  await expect(page.getByRole('button', { name: 'T-Shirt', exact: true })).toHaveAttribute('aria-pressed', 'false');
});

test('nothing worn still gets a kind result', async ({ page }) => {
  await enterRoom(page);
  await reachCatwalk(page);
  await press(page, 'Zur Bewertung');
  await expect(page.getByRole('img', { name: '1 von 5 Sternen' })).toBeVisible();
  await expect(page.locator('.lob')).toHaveText(/\S{3,}/);
  await expect(page.locator('.tipp')).toHaveText(/\S{3,}/);
  await expect(page.getByText('Du hast jetzt 1 Stern', { exact: true })).toBeVisible();
});
