import { expect, test } from 'vitest';
import { DANCES } from '../src/data/dances';
import { SWATCHES, THEMES } from '../src/data/themes';
import type { ThemeId } from '../src/data/types';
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

test('ten dances: three free, seven to buy', () =>
  expect(DANCES.map(d => [d.name, d.price])).toEqual([
    ['Dab', 0], ['Floss', 0], ['Running Man', 0], ['Macarena', 5], ['Gangnam Style', 10], ['Griddy', 10],
    ['Electro Shuffle', 15], ['Orange Justice', 15], ['Say So', 20], ['Renegade', 25]]));

const ALL: ThemeId[] = ['geheimagent', 'prinzessin', 'saengerin', 'bauarbeiterin', 'mama', 'baby', 'geist', 'popstar', 'oma', 'millionaer'];
test.each(ALL)('at least two dances fit %s', theme => expect(DANCES.filter(d => d.fits.includes(theme)).length).toBeGreaterThanOrEqual(2));
