import { expect, test } from 'vitest';
import { SWATCHES } from '../src/data/themes';
import { colorGroup } from '../src/logic/colors';

test.each(SWATCHES)('swatch $name', s => expect(colorGroup(s.hex)).toBe(s.group));

test.each([
  ['#e8437f', 'rosa'], ['#f5b93a', 'gelb'], ['#ff0000', 'rot'], ['#00ff00', 'gruen'], ['#0000ff', 'dunkelblau'],
  ['#00ffff', 'tuerkis'], ['#ff00ff', 'rosa'], ['#800080', 'lila'], ['#ffa500', 'orange'], ['#87ceeb', 'hellblau'],
  ['#f5f5dc', 'beige'], ['#808080', 'grau'], ['#8b4513', 'braun'], ['#fdfdfd', 'weiss'], ['#333333', 'schwarz'],
  ['#e6e6fa', 'lila'], ['#ffc0cb', 'rosa'], ['#006400', 'gruen'],
])('%s is %s', (hex, group) => expect(colorGroup(hex)).toBe(group));

test('upper case works', () => expect(colorGroup('#FF0000')).toBe('rot'));
