import { expect, test } from 'vitest';
import { CELEBRATE, GENERAL, PRAISE, TIPS } from '../src/data/comments';
import { THEMES } from '../src/data/themes';
import { WARDROBE } from '../src/data/wardrobe';
import { comment, createPicker } from '../src/logic/comment';
import { emptyOutfit, type Outfit, toggle, wornPieces } from '../src/logic/outfit';
import { rate } from '../src/logic/rating';

const prinzessin = THEMES.find(t => t.id === 'prinzessin')!;
const say = (color: string, ...ids: string[]) =>
  comment(prinzessin, rate(prinzessin, ids.map(id => ({ piece: WARDROBE.find(p => p.id === id)!, color }))), createPicker(Math.random));
const PINK = '#ff5fa8';
const BLACK = '#111111';
const tips = TIPS.prinzessin!;

test('a good outfit in black praises the dress and tips colour', () => {
  const c = say(BLACK, 'riesiges-ballkleid', 'ballerinas', 'krone', 'zepter');
  expect(PRAISE['riesiges-ballkleid']).toContain(c.praise);
  expect(tips.farbe).toContain(c.tip);
});

test('missing headwear gives a head tip', () => expect(tips.kopf).toContain(say(PINK, 'riesiges-ballkleid', 'kristallschuhe').tip));

test('a piece that only fits is praised by name', () => expect(say(PINK, 'diadem').praise).toContain('Diadem'));

test('nothing worn gives general praise and a tip for a dress', () => {
  const c = say(PINK);
  expect(GENERAL).toContain(c.praise);
  expect(tips.kleid).toContain(c.tip); // no top in this wardrobe suits a princess
});

test('nothing fits gives general praise', () => expect(GENERAL).toContain(say(PINK, 'schutzhelm').praise));

test('5 stars are celebrated without a tip', () => {
  const c = say(PINK, 'riesiges-ballkleid', 'kristallschuhe', 'krone', 'zepter');
  expect(CELEBRATE).toContain(c.praise);
  expect(c.tip).toBeUndefined();
});

test('never the same sentence twice in a row', () => {
  const pick = createPicker(() => 0);
  let last = '';
  for (let i = 0; i < 50; i++) {
    const next = pick('x', ['a', 'b', 'c']);
    expect(next).not.toBe(last);
    last = next;
  }
});

test('there are enough sentences, all at most 12 words', () => {
  expect(CELEBRATE.length).toBeGreaterThanOrEqual(3);
  for (const t of THEMES) {
    for (const p of WARDROBE.filter(p => p.typical === t.id)) expect(PRAISE[p.id], p.id).toHaveLength(2);
    for (const key of ['kleid', 'oberteil', 'hose', 'schuhe', 'kopf', 'extra', 'farbe'] as const)
      expect(TIPS[t.id]![key].length, `${t.id} ${key}`).toBeGreaterThanOrEqual(2);
  }
  const all = [...CELEBRATE, ...GENERAL, ...Object.values(PRAISE).flat(), ...Object.values(TIPS).flatMap(t => Object.values(t).flat())];
  for (const s of all) expect(s.split(' ').length, s).toBeLessThanOrEqual(12);
});

test('no tip contains a piece name', () => {
  for (const s of Object.values(TIPS).flatMap(t => Object.values(t).flat()))
    for (const p of WARDROBE) expect(s.toLowerCase()).not.toContain(p.name.toLowerCase());
});

test.each(THEMES)('$name: every tip can be followed to more points', theme => {
  let outfits: Outfit[] = [emptyOutfit()];
  for (const place of ['kleid', 'oberteil', 'hose', 'schuhe', 'kopf', 'extra'] as const)
    outfits = outfits.flatMap(o => [o, ...WARDROBE.filter(p => p.place === place).map(p => toggle(o, p))]);
  for (const o of outfits) {
    const now = rate(theme, wornPieces(o));
    let where = '';
    comment(theme, now, (key, options) => {
      if (key.startsWith('tipp-')) where = key.slice(5);
      return options[0];
    });
    if (!where) expect(now.stars).toBe(5);
    else if (where === 'farbe') expect(now.color).toBeLessThan(2);
    else {
      const better = WARDROBE.filter(p => p.place === where && !Object.values(o.worn).includes(p.id))
        .some(p => rate(theme, wornPieces(toggle(o, p))).clothes > now.clothes);
      expect(better, `${Object.values(o.worn)} -> ${where}`).toBe(true);
    }
  }
});
