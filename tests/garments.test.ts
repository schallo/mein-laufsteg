import { SkinnedMesh, Vector3 } from 'three';
import { beforeAll, expect, test, vi } from 'vitest';
import type { PieceId } from '../src/data/types';
import { WARDROBE } from '../src/data/wardrobe';
import { HEAD } from '../src/figure/body';
import { Figure } from '../src/figure/figure';
import { buildGarment } from '../src/figure/garments';
import { buildHair, HAIR, type HairFit } from '../src/figure/hair';
import { emptyOutfit, setColor, toggle } from '../src/logic/outfit';
import { expectValidSkin, triangles } from './geometry';

beforeAll(() => {
  // the face paints on a canvas; nothing here looks at the picture
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) });
});

const wear = (...ids: PieceId[]) => ids.reduce((o, id) => toggle(o, WARDROBE.find(p => p.id === id)!), emptyOutfit());
const visible = (f: Figure, name: string) => f.group.children.filter(c => c.name.startsWith(name) && c.visible) as SkinnedMesh[];

test.each(WARDROBE)('$name can be sewn', piece => {
  const { meshes } = buildGarment(piece.shape);
  for (const { geometry } of meshes) expectValidSkin(geometry);
  expect(meshes.reduce((n, m) => n + triangles(m.geometry), 0)).toBeLessThan(4000);
  expect(meshes.some(m => m.part === 'main')).toBe(true);
  expect(meshes.some(m => m.part === 'trim')).toBe(!!piece.trim);
});

test.each(WARDROBE)('$name does not sink into the floor', piece => {
  for (const { geometry } of buildGarment(piece.shape).meshes) {
    geometry.computeBoundingBox();
    if (piece.kind !== 'hand') expect(geometry.boundingBox!.min.y).toBeGreaterThan(-0.005);
  }
});

const FITS: HairFit[] = ['frei', 'krone', 'hut', 'kapuze'];
test.each(HAIR.flatMap(h => FITS.map(fit => [h.id, fit] as const)))('hair %s (%s) is valid', (id, fit) => {
  const g = buildHair(id, fit);
  expectValidSkin(g);
  expect(triangles(g)).toBeLessThan(4000);
});

test('ten hairstyles', () => expect(HAIR.map(h => h.name)).toEqual(
  ['Lange Wellen', 'Glatt & lang', 'Bob', 'Pixie', 'Pferdeschwanz', 'Zwei Zöpfe', 'Dutt', 'Locken', 'Afro', 'Flechtzopf']));

test.each(HAIR.flatMap(h => FITS.map(fit => [h.id, fit] as const)))('hair %s (%s) leaves the eyes free', (id, fit) => {
  const p = buildHair(id, fit).attributes.position;
  for (let i = 0; i < p.count; i++) {
    const beside = Math.hypot((Math.abs(p.getX(i)) - 0.066) / 0.045, (p.getY(i) - 1.566) / 0.045);
    const outside = Math.hypot(p.getX(i) / 0.97, (p.getY(i) - HEAD.centre) / 1.06, (p.getZ(i) - 0.01) / 0.95) > HEAD.r;
    if (outside && p.getZ(i) > 0.12) expect(beside, `point ${i}`).toBeGreaterThan(1);
  }
});

test.each(HAIR)('$name fits under hats', ({ id }) => {
  // above the brow line nothing sticks out further than the flat cap
  const p = buildHair(id, 'hut').attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 1.64) expect(Math.hypot(p.getX(i), p.getY(i) - 1.583, p.getZ(i) - 0.01), `point ${i}`).toBeLessThan(0.205);
});

// tied up hair looks out of it on purpose
test.each(HAIR.filter(h => h.id !== 'dutt' && h.id !== 'pferdeschwanz'))('a crown is not swallowed by $name at the back', ({ id }) => {
  const p = buildHair(id, 'krone').attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < -0.06) expect(p.getY(i), `point ${i}`).toBeLessThan(1.78);
});

test.each(HAIR)('$name stays inside a hood', ({ id }) => {
  const p = buildHair(id, 'kapuze').attributes.position;
  for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getY(i) - HEAD.centre, p.getZ(i) - 0.01), `point ${i}`).toBeLessThan(0.205);
});

test('hair fits what she wears on her head', () => {
  const f = new Figure();
  for (const [piece, fit] of [['krone', 'krone'], ['schutzhelm', 'hut'], ['geisterkapuze', 'kapuze'], ['t-shirt', 'frei']]) {
    f.wear(wear(piece));
    expect(visible(f, 'haar').map(m => m.name)).toEqual([`haar-lange-wellen-${fit}`]);
  }
});

test('worn pieces are shown and others are not', () => {
  const f = new Figure();
  f.wear(wear('krone', 't-shirt'));
  expect(visible(f, 'krone').length).toBeGreaterThan(0);
  f.wear(wear('t-shirt'));
  expect(visible(f, 'krone')).toHaveLength(0);
  expect(visible(f, 't-shirt').length).toBeGreaterThan(0);
});

test('a hand item is put away while a move needs both hands', () => {
  const f = new Figure();
  f.wear(wear('zepter'));
  expect(visible(f, 'zepter').length).toBeGreaterThan(0);
  f.play('floss');
  expect(visible(f, 'zepter')).toHaveLength(0);
  f.play('stehen');
  expect(visible(f, 'zepter').length).toBeGreaterThan(0);
});

test('the heart and the peace sign only show in their pose', () => {
  const f = new Figure();
  for (const id of ['herz', 'peace']) {
    expect(visible(f, id)).toHaveLength(0);
    f.play(id);
    expect(visible(f, id)).toHaveLength(1);
    f.play('stehen');
    expect(visible(f, id)).toHaveLength(0);
  }
});

test('changing a colour keeps the geometry', () => {
  const f = new Figure();
  const outfit = wear('krone');
  f.wear(outfit);
  const before = visible(f, 'krone').map(m => m.geometry);
  f.wear(setColor(outfit, 'krone', 'main', '#ff0000'));
  expect(visible(f, 'krone').map(m => m.geometry)).toEqual(before);
  const colors = visible(f, 'krone').map(m => (m.material as unknown as { color: { getHexString(): string } }).color.getHexString());
  expect(colors).toContain('ff0000');
});

test('a piece fits the same when she puts it on while turned and away from the middle', () => {
  const sleeve = (turned: boolean) => {
    const f = new Figure();
    if (turned) {
      f.group.rotation.y = 1.2;
      f.group.position.set(1, 0, -2);
    }
    f.wear(wear('t-shirt'));
    f.freeze('siegerpose', 0.4);
    const [mesh] = visible(f, 't-shirt');
    const p = mesh.geometry.attributes.position;
    return Array.from({ length: p.count }, (_, i) => mesh.applyBoneTransform(i, new Vector3().fromBufferAttribute(p, i)));
  };
  const turned = sleeve(true);
  sleeve(false).forEach((p, i) => expect(p.distanceTo(turned[i])).toBeLessThan(1e-4));
});
