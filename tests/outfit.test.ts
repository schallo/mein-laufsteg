import { expect, test } from 'vitest';
import type { Piece } from '../src/data/types';
import { WARDROBE } from '../src/data/wardrobe';
import { colorsOf, emptyOutfit, setColor, toggle, wornPieces } from '../src/logic/outfit';

const piece = (id: string) => WARDROBE.find(p => p.id === id)!;
const wear = (...ids: string[]) => ids.map(piece).reduce((o, p: Piece) => toggle(o, p), emptyOutfit());

test('a dress replaces top and trousers', () =>
  expect(wear('t-shirt', 'bequeme-jeans', 'riesiges-ballkleid').worn).toEqual({ kleid: 'riesiges-ballkleid' }));

test('a top replaces a dress', () => expect(wear('riesiges-ballkleid', 't-shirt').worn).toEqual({ oberteil: 't-shirt' }));

test('trousers replace a dress', () => expect(wear('riesiges-ballkleid', 'bequeme-jeans').worn).toEqual({ hose: 'bequeme-jeans' }));

test('tapping a worn piece takes it off', () => expect(wear('krone', 'krone').worn).toEqual({}));

test('extras of different kinds stay on together', () =>
  expect(wear('zepter', 'werkzeugguertel').worn).toEqual({ hand: 'zepter', tasche: 'werkzeugguertel' }));

test('a second hand item replaces the first', () => expect(wear('zepter', 'rasselkette').worn).toEqual({ hand: 'rasselkette' }));

test('a chosen colour survives taking the piece off and on', () => {
  let o = setColor(wear('krone'), 'krone', 'main', '#ff0000');
  o = toggle(toggle(o, piece('krone')), piece('krone'));
  expect(colorsOf(o, piece('krone'))).toEqual({ main: '#ff0000', trim: '#ff5fa8' });
});

test('trim and main colour are independent', () => {
  const o = setColor(wear('krone'), 'krone', 'trim', '#00ff00');
  expect(colorsOf(o, piece('krone'))).toEqual({ main: '#ffd02e', trim: '#00ff00' });
});

test('toggle does not change the old outfit', () => {
  const before = wear('krone');
  toggle(before, piece('krone'));
  expect(before.worn).toEqual({ kopf: 'krone' });
});

test('worn pieces come in a fixed order with their main colour', () => {
  const o = setColor(wear('zepter', 'krone', 'ballerinas', 't-shirt'), 'krone', 'main', '#ff0000');
  expect(wornPieces(o).map(w => [w.piece.id, w.color])).toEqual([
    ['t-shirt', '#1fb5ad'], ['ballerinas', '#111111'], ['krone', '#ff0000'], ['zepter', '#d8232a']]);
});
