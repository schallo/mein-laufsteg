import { beforeAll, expect, test, vi } from 'vitest';
import { BROWS, EYES, FEATURES, type Features, MOUTHS } from '../src/data/face';
import { Face } from '../src/figure/face';

let strokes: string[] = [];
beforeAll(() => {
  // writes down what is painted
  const context = new Proxy({}, {
    get: (_, name) => (...args: unknown[]) => {
      strokes.push(`${String(name)} ${JSON.stringify(args)}`);
      return { addColorStop: (at: number, color: string) => strokes.push(`${at} ${color}`) };
    },
    set: (_, name, value) => { strokes.push(`${String(name)}=${typeof value === 'string' || typeof value === 'number' ? value : '…'}`); return true; },
  });
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) });
});

function painted(change: Partial<Features> = {}, hair = '#8c3b2a') {
  strokes = [];
  new Face().paint({ ...FEATURES, ...change }, hair);
  return strokes.join('\n');
}

test('6 eyes, 4 brows, 5 mouths', () => {
  expect([EYES.length, BROWS.length, MOUTHS.length]).toEqual([6, 4, 5]);
  expect(new Set([...EYES, ...BROWS, ...MOUTHS].map(x => x.name)).size).toBe(15);
});

test('every shape is painted differently', () => {
  const all = [...EYES.map(e => painted({ eyes: e.id })), ...BROWS.map(b => painted({ brows: b.id })), ...MOUTHS.map(m => painted({ mouth: m.id }))];
  expect(new Set(all).size).toBe(13); // the first of each kind is what she starts with
});

test.each(['lipstick', 'blush', 'shadow', 'lashes'] as const)('%s: shows in its colour, or not at all', layer => {
  const color = '#12ab34';
  const rgb = '18,171,52';
  const with_ = painted({ [layer]: color });
  expect(with_.includes(color) || with_.includes(rgb)).toBe(true);
  const without = painted({ [layer]: undefined });
  expect(without).not.toBe(with_);
  expect(without.includes(color) || without.includes(rgb)).toBe(false);
});

test('the same face is not painted twice', () => {
  const face = new Face();
  face.paint(FEATURES, '#8c3b2a');
  strokes = [];
  face.paint({ ...FEATURES }, '#8c3b2a');
  expect(strokes).toEqual([]);
});
