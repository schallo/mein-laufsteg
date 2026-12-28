import { expect, test } from 'vitest';
import { CELEBRATE, GENERAL, PRAISE, TIPS } from '../src/data/comments';
import { THEMES } from '../src/data/themes';
import { WARDROBE } from '../src/data/wardrobe';
import { comment, createPicker } from '../src/logic/comment';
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

test('nothing worn gives general praise and a tip for a top', () => {
  const c = say(PINK);
  expect(GENERAL).toContain(c.praise);
  expect(tips.oberteil).toContain(c.tip);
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
