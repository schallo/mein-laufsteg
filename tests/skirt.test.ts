import { Quaternion, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { type BoneName, buildSkeleton, WAIST } from '../src/figure/body';
import { bake, MOVES } from '../src/figure/moves';
import { BALLGOWN, legPoints, SkirtSolver } from '../src/figure/skirt';

const still = new Vector3();
const standing = () => {
  const { bone } = buildSkeleton();
  return legPoints(bone);
};

test('stays at rest when standing still', () => {
  const skirt = new SkirtSolver(BALLGOWN);
  let angles: number[] = [];
  for (let i = 0; i < 120; i++) angles = skirt.solve(standing(), still, 1 / 60);
  for (const a of angles) expect(Math.abs(a - BALLGOWN.rest)).toBeLessThan(0.01);
});

test('swings back when she moves forward', () => {
  const skirt = new SkirtSolver(BALLGOWN);
  let angles: number[] = [];
  for (let i = 0; i < 60; i++) angles = skirt.solve([], new Vector3(0, 0, 1.4), 1 / 60);
  expect(angles[4]).toBeGreaterThan(BALLGOWN.rest + 0.05); // the back
  expect(angles[0]).toBeLessThan(BALLGOWN.rest - 0.05); // the front
});

test('same result at 30 and 120 frames per second', () => {
  const run = (rate: number) => {
    const skirt = new SkirtSolver(BALLGOWN);
    let angles: number[] = [];
    for (let i = 0; i < rate; i++) angles = skirt.solve(standing(), new Vector3(1, 0, 1), 1 / rate);
    return angles;
  };
  const [slow, fast] = [run(30), run(120)];
  slow.forEach((a, i) => expect(Math.abs(a - fast[i])).toBeLessThan(0.02));
});

test.each(Object.keys(MOVES))('legs stay inside the ballgown during %s', id => {
  const { root, bone } = buildSkeleton();
  const skirt = new SkirtSolver(BALLGOWN);
  let previous = 0;
  for (const frame of bake(MOVES[id], true)) {
    root.position.copy(frame.hip);
    for (const [name, q] of Object.entries(frame.turn)) bone[name as BoneName].quaternion.copy(q as Quaternion);
    root.updateMatrixWorld(true);
    const legs = legPoints(bone);
    const angles = skirt.solve(legs, still, frame.t - previous);
    previous = frame.t;
    for (const p of legs) {
      const h = -p.y;
      const flat = Math.hypot(p.x, p.z);
      if (h < 0.08 || Math.hypot(h, flat - WAIST.r) > BALLGOWN.length) continue; // at the waist, or below the hem
      const at = ((Math.atan2(p.x, p.z) / (2 * Math.PI) + 1) % 1) * 8;
      const i = Math.floor(at);
      const radius = (j: number) => WAIST.r + h * Math.tan(angles[j % 8]);
      const cloth = radius(i) * (1 - (at - i)) + radius(i + 1) * (at - i);
      expect(cloth, `${id} at ${frame.t.toFixed(2)}`).toBeGreaterThanOrEqual(flat + 0.05);
    }
  }
});
