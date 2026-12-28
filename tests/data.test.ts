import { expect, test } from 'vitest';
import { DANCES } from '../src/data/dances';
import { SWATCHES, THEMES } from '../src/data/themes';
import { WARDROBE } from '../src/data/wardrobe';

const groupOf = (hex: string) => SWATCHES.find(s => s.hex === hex)!.group;

test('18 pieces with unique ids', () => {
  expect(WARDROBE).toHaveLength(18);
  expect(new Set(WARDROBE.map(p => p.id)).size).toBe(18);
});

test.each(THEMES)('$name: 4 typical pieces, at most half start in a theme colour', t => {
  const typical = WARDROBE.filter(p => p.typical === t.id);
  expect(typical).toHaveLength(4);
  expect(typical.filter(p => t.colors.includes(groupOf(p.color))).length).toBeLessThanOrEqual(2);
});

test('extras, and only extras, have a kind', () => WARDROBE.forEach(p => expect(!!p.kind).toBe(p.place === 'extra')));

test('no piece is both typical and fitting for one theme', () => WARDROBE.forEach(p => expect(p.fits).not.toContain(p.typical)));

test('three free dances and Macarena for 5', () =>
  expect(DANCES.map(d => [d.id, d.price])).toEqual([['dab', 0], ['floss', 0], ['running-man', 0], ['macarena', 5]]));
