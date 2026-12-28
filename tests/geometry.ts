import type { BufferGeometry } from 'three';
import { expect } from 'vitest';
import { BONES } from '../src/figure/body';

export const triangles = (g: BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;

export function expectValidSkin(g: BufferGeometry) {
  const { position, skinIndex, skinWeight } = g.attributes;
  let worst = 0;
  let highest = 0;
  for (let i = 0; i < position.count; i++) {
    const sum = [0, 1, 2, 3].reduce((s, k) => s + skinWeight.getComponent(i, k), 0);
    worst = Math.max(worst, Math.abs(sum - 1));
    highest = Math.max(highest, ...[0, 1, 2, 3].map(k => skinIndex.getComponent(i, k)));
    if (!Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i))) throw new Error(`vertex ${i} is not a number`);
  }
  expect(worst).toBeLessThan(1e-5);
  expect(highest).toBeLessThan(BONES.length);
}
