import type { BufferGeometry } from 'three';
import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { BONES, buildBody, buildSkeleton, JOINTS } from '../src/figure/body';
import { loft, rigid } from '../src/figure/loft';
import { expectValidSkin, triangles } from './geometry';

const parts = buildBody();
const all: [string, BufferGeometry][] = parts.map(p => [p.region, p.geometry]);

test.each(all)('%s is bound to real bones with weights that sum to 1', (_name, g) => expectValidSkin(g));

test('the figure stands on the floor', () => {
  const lowest = Math.min(...all.map(([, g]) => { g.computeBoundingBox(); return g.boundingBox!.min.y; }));
  expect(lowest).toBeGreaterThan(-0.01);
  expect(lowest).toBeLessThan(0.01);
});

test('the figure is under 12,000 triangles', () =>
  expect(all.reduce((n, [, g]) => n + triangles(g), 0)).toBeLessThan(12000));

test('bones rest where the joints are', () => {
  const { bone } = buildSkeleton();
  for (const name of BONES) {
    const p = bone[name].getWorldPosition(new Vector3());
    expect(p.distanceTo(new Vector3(...JOINTS[name])), name).toBeLessThan(1e-6);
  }
});

test('left and right mirror each other', () => {
  for (const name of BONES.filter(b => b.endsWith('L'))) {
    const [x, y, z] = JOINTS[name];
    expect(JOINTS[name.replace(/L$/, 'R') as typeof name]).toEqual([-x, y, z]);
  }
});

test('a loft closes its ends', () => {
  const g = loft([{ at: new Vector3(0, 0, 0), rx: 1, rz: 1, bones: [['huefte', 1]] }, { at: new Vector3(0, 1, 0), rx: 1, rz: 1, bones: [['huefte', 1]] }], 6);
  expect(triangles(g)).toBe(6 * 2 + 6 + 6);
  expectValidSkin(rigid(g, 'kopf'));
});
