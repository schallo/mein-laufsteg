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

type Goal = 'oberteile' | 'accessoires' | 'schminktisch' | 'tanzecke' | 'tuer';
const PLACES: Record<Goal, [number, number]> = { oberteile: [0, -8.3], accessoires: [-6.4, 0], schminktisch: [-6.4, -4.8], tanzecke: [-6.4, 4.6], tuer: [6.4, 4.6] };
const ARROWS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];

/** Walks like a player: looks at the picture, presses the keys that lead there, and looks again. */
async function walk(page: Page, to: Goal, keys = ARROWS) {
  const near = 0.6;
  for (let i = 0; i < 600; i++) {
    const way = await page.evaluate(([x, z]) => {
      const { walker, room } = (window as unknown as { app: { walker: { x: number; z: number }; room: { rig: { yaw: number } } } }).app;
      const [dx, dz] = [x - walker.x, z - walker.z];
      return { far: Math.hypot(dx, dz), right: room.rig.yaw - Math.atan2(dx, dz) };
    }, PLACES[to]);
    if (way.far < near) break;
    const [up, right] = [Math.cos(way.right), Math.sin(way.right)];
    const now = [up > 0.38 && keys[0], right > 0.38 && keys[1], up < -0.38 && keys[2], right < -0.38 && keys[3]].filter(k => k !== false);
    for (const key of now) await page.keyboard.down(key);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    for (const key of now) await page.keyboard.up(key);
  }
  await expect(page.getByRole('button', { name: to === 'tuer' ? 'Zum Laufsteg' : 'Öffnen', exact: true })).toBeVisible();
}

async function enterRoom(page: Page) {
  await page.goto('/');
  await press(page, 'Start');
  await press(page, "Los geht's!");
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0);
}

test('dresses the figure', async ({ page }) => {
  await enterRoom(page);
  await walk(page, 'oberteile');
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
  await walk(page, 'tanzecke');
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
  await walk(page, 'tuer');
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
  await expect(page.getByRole('button', { name: 'Zur Bewertung', exact: true })).toBeVisible();
});

test('plays a full round and starts the next', async ({ page }) => {
  await enterRoom(page);
  const theme = await page.locator('.thema').innerText();
  await walk(page, 'oberteile');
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
  await walk(page, 'oberteile');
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

test('greets her by the name she typed', async ({ page }) => {
  await page.goto('/');
  const name = page.getByLabel('Wie heißt du?');
  await expect(name).toHaveAttribute('placeholder', 'Dein Name');
  await name.fill('Testname');
  await name.press('Enter');
  await expect(page.getByText('Hallo Testname! Dein Thema', { exact: true })).toBeVisible();
  await page.goto('/');
  await expect(name).toHaveValue('Testname');
  await name.fill('');
  await press(page, 'Start');
  await expect(page.getByText('Dein Thema', { exact: true })).toBeVisible();
});

test('walks with W, A, S and D as well', async ({ page }) => {
  await enterRoom(page);
  await walk(page, 'accessoires', ['w', 'd', 's', 'a']);
  await walk(page, 'tuer', ['W', 'D', 'S', 'A']);
});

test('the space bar opens and goes on', async ({ page }) => {
  await enterRoom(page);
  await walk(page, 'oberteile');
  const shirt = page.getByRole('button', { name: 'T-Shirt', exact: true });
  await page.keyboard.press('Space');
  await shirt.click();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Rot', exact: true })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(shirt).toHaveAttribute('aria-pressed', 'true');
});

test('the space bar never spends stars', async ({ page }) => {
  await openTanzecke(page, 6);
  await page.getByRole('button', { name: 'Macarena kaufen' }).click();
  await page.keyboard.press('Space');
  await expect(page.getByText('6 Sterne', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Macarena kaufen' })).toBeVisible();
});

test('sets music and sounds on every screen', async ({ page }) => {
  const music = page.getByRole('slider', { name: 'Musik' });
  const sounds = page.getByRole('checkbox', { name: 'Geräusche' });
  await page.goto('/');
  await press(page, 'Ton');
  await music.fill('0.3');
  await sounds.uncheck();
  await page.keyboard.press('Escape');
  await expect(music).toBeHidden();

  await enterRoom(page); // loads the page again
  await press(page, 'Ton');
  await expect(music).toHaveValue('0.3');
  await expect(sounds).not.toBeChecked();
  // arrow keys belong to the slider now
  await music.focus();
  for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowUp', { delay: 20 });
  await expect(music).toHaveValue('1');
  await press(page, 'Ton');
  await expect(music).toBeHidden();

  await walk(page, 'oberteile');
  await press(page, 'Öffnen');
  await press(page, 'Ton');
  await expect(music).toBeVisible();
  // space and Escape close the panel first, not the closet behind it
  await page.keyboard.press('Space');
  await expect(music).toBeHidden();
  await expect(page.getByRole('dialog')).toBeVisible();
  await press(page, 'Ton');
  await page.keyboard.press('Escape');
  await expect(music).toBeHidden();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await reachCatwalk(page);
  await press(page, 'Ton');
  // switched on again at 0, there is something to hear
  await music.fill('0');
  const on = page.getByRole('checkbox', { name: 'Musik' });
  await on.uncheck();
  await on.check();
  await expect(music).toHaveValue('0.7');
});

test('strikes poses with the keys', async ({ page }) => {
  await enterRoom(page);
  await reachCatwalk(page);
  await expect(page.getByRole('button', { name: 'Winken', exact: true })).toBeVisible();
  for (const [key, name] of [['1', 'Winken'], ['0', 'Peace'], ['q', 'Tanzschritt'], ['E', 'Schulterblick']]) {
    await page.keyboard.press(key);
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
  }
  // repeats of a held key do not strike a pose again and again
  const struck = await page.evaluate(() => {
    dispatchEvent(new KeyboardEvent('keydown', { key: '1', repeat: true }));
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() =>
      done(document.querySelector('[data-move=winken]')!.getAttribute('aria-pressed')))));
  });
  expect(struck).toBe('false');
  await page.keyboard.down('ArrowDown'); // until she walks: a slow computer draws only a few pictures per second
  await expect(page.getByRole('button', { name: 'Schulterblick', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.up('ArrowDown');
});

test('changes face and make-up', async ({ page }) => {
  await enterRoom(page);
  await walk(page, 'schminktisch');
  await press(page, 'Öffnen');
  await expect(page.getByRole('heading', { name: 'Schminktisch' })).toBeVisible();
  await press(page, 'Afro');
  await expect(page.getByRole('button', { name: 'Afro', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await press(page, 'Gesicht');
  const cat = page.getByRole('button', { name: 'Katzenaugen', exact: true });
  await cat.click();
  await expect(cat).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Freches Grinsen');
  await expect(cat).toHaveAttribute('aria-pressed', 'true'); // one of each kind
  await press(page, 'Farbe');
  await page.getByRole('group', { name: 'Augenfarbe' }).getByRole('button', { name: 'Grün', exact: true }).click();
  await press(page, '‹ Schminktisch');

  await press(page, 'Schminke');
  const lips = page.getByRole('group', { name: 'Lippenstift' });
  await lips.getByRole('button', { name: 'Lila', exact: true }).click();
  await expect(lips.getByRole('button', { name: 'Ohne' })).toHaveAttribute('aria-pressed', 'false');
  await lips.getByRole('button', { name: 'Ohne' }).click();
  await expect(lips.getByRole('button', { name: 'Ohne' })).toHaveAttribute('aria-pressed', 'true');
  await expect(lips.getByRole('button', { name: 'Lila', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await press(page, 'Fertig');
  await press(page, 'Öffnen');
  await press(page, 'Gesicht');
  await expect(cat).toHaveAttribute('aria-pressed', 'true');
});

test('the camera follows behind her and comes to the front for a pose', async ({ page }) => {
  await enterRoom(page);
  /** 1: seen from behind, -1: from the front */
  const behind = (place: 'room' | 'catwalk') => page.evaluate(p => {
    const { app } = window as unknown as { app: Record<string, { facing: number; rig: { yaw: number } }> };
    return Math.cos(app.walker.facing - app[p].rig.yaw);
  }, place);
  expect(await behind('room')).toBeCloseTo(1);
  await page.keyboard.down('ArrowLeft');
  await expect.poll(() => page.evaluate(() => (window as unknown as { app: { room: { rig: { yaw: number } } } }).app.room.rig.yaw)).toBeGreaterThan(Math.PI + 0.5);
  await page.keyboard.up('ArrowLeft');
  await reachCatwalk(page);
  await expect(page.getByRole('button', { name: 'Siegerpose', exact: true })).toBeVisible();
  await expect.poll(() => behind('catwalk')).toBeGreaterThan(0.95);
  await press(page, 'Siegerpose');
  await expect.poll(() => behind('catwalk')).toBeLessThan(-0.95);
});
