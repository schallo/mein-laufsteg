import { expect, test } from 'vitest';
import { SWATCHES, THEMES } from '../src/data/themes';
import type { ExtraKind, Piece, Place } from '../src/data/types';
import { WARDROBE } from '../src/data/wardrobe';
import type { WornPiece } from '../src/logic/outfit';
import { rate } from '../src/logic/rating';

const prinzessin = THEMES.find(t => t.id === 'prinzessin')!;
const PINK = '#ff5fa8';
const BLACK = '#111111';

const w = (points: 0 | 1 | 2, place: Place, color: string, kind?: ExtraKind): WornPiece => ({
  color,
  piece: {
    id: `${place}-${kind}-${points}`, name: 'Test', place, kind, color,
    typical: points === 2 ? 'prinzessin' : undefined, fits: points === 1 ? ['prinzessin'] : [], shape: { form: 'helm' },
  },
});
const spec = (c: string) => [w(2, 'kleid', c), w(2, 'kopf', c), w(1, 'schuhe', c), w(1, 'extra', c, 'hals')];

test('spec example in black: 8 points, 4 stars', () =>
  expect(rate(prinzessin, spec(BLACK))).toMatchObject({ clothes: 8, color: 0, stars: 4 }));

test('spec example in pink: 5 stars', () =>
  expect(rate(prinzessin, spec(PINK))).toMatchObject({ clothes: 8, color: 2, stars: 5 }));

test('all 10 clothes points without colour stay at 4 stars', () =>
  expect(rate(prinzessin, [w(2, 'kleid', BLACK), w(2, 'schuhe', BLACK), w(2, 'kopf', BLACK), w(2, 'extra', BLACK, 'hand')]))
    .toMatchObject({ clothes: 10, stars: 4 }));

test('nothing worn gives 1 star', () =>
  expect(rate(prinzessin, [])).toEqual({ stars: 1, clothes: 0, color: 0, counted: [] }));

test('a dress counts as two pieces for colour', () =>
  expect(rate(prinzessin, [w(0, 'kleid', PINK), w(0, 'schuhe', BLACK)]).color).toBe(1));

test('exactly 50% gives 1', () =>
  expect(rate(prinzessin, [w(0, 'oberteil', PINK), w(0, 'hose', BLACK)]).color).toBe(1));

test('exactly 75% gives 2', () =>
  expect(rate(prinzessin, [w(0, 'oberteil', PINK), w(0, 'hose', PINK), w(0, 'schuhe', PINK), w(0, 'kopf', BLACK)]).color).toBe(2));

test('only the best extra counts', () =>
  expect(rate(prinzessin, [w(1, 'extra', PINK, 'hals'), w(2, 'extra', BLACK, 'hand')])).toMatchObject({ clothes: 2, color: 0 }));

test('equal extras: the one in a theme colour counts', () =>
  expect(rate(prinzessin, [w(1, 'extra', BLACK, 'hals'), w(1, 'extra', PINK, 'hand')]).color).toBe(2));

test.each(THEMES)('$name can reach all five ratings', theme => {
  const options = (place: Place): (Piece | undefined)[] => [undefined, ...WARDROBE.filter(p => p.place === place)];
  const bodies = [
    ...options('kleid').slice(1).map(k => [k]),
    ...options('oberteil').flatMap(o => options('hose').map(h => [o, h])),
  ];
  const themeColor = SWATCHES.find(s => theme.colors.includes(s.group))!.hex;
  const seen = new Set<number>();
  for (const color of [themeColor, '#2f9e44'])
    for (const body of bodies) for (const s of options('schuhe')) for (const k of options('kopf')) for (const e of options('extra'))
      seen.add(rate(theme, [...body, s, k, e].filter(p => !!p).map(piece => ({ piece, color }))).stars);
  expect([...seen].sort()).toEqual([1, 2, 3, 4, 5]);
});
