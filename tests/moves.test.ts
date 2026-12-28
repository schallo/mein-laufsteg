import { Quaternion, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { DANCES } from '../src/data/dances';
import { type BoneName, buildSkeleton, HEAD, JOINTS } from '../src/figure/body';
import { bake, clipFrom, MOVES, POSES } from '../src/figure/moves';

const ids = Object.keys(MOVES);
const at = (bone: ReturnType<typeof buildSkeleton>['bone'], name: BoneName) => bone[name].getWorldPosition(new Vector3());

/** Puts a skeleton into every baked frame of a move. */
function eachFrame(id: string, wide: boolean, check: (bone: ReturnType<typeof buildSkeleton>['bone'], t: number) => void) {
  const { root, bone } = buildSkeleton();
  for (const frame of bake(MOVES[id], wide)) {
    root.position.copy(frame.hip);
    for (const [name, q] of Object.entries(frame.turn)) bone[name as BoneName].quaternion.copy(q as Quaternion);
    root.updateMatrixWorld(true);
    check(bone, frame.t);
  }
}

test('every dance and pose has a move', () => {
  for (const id of [...DANCES.map(d => d.id), ...POSES, 'stehen', 'gehen', 'springen']) expect(MOVES[id]?.id).toBe(id);
  expect(POSES.map(id => MOVES[id].name)).toEqual(['Winken', 'Hände in die Hüften', 'Siegerpose', 'Drehung', 'Luftkuss', 'Herz', 'Verbeugung', 'Knicks', 'Superheldin', 'Peace', 'Tanzschritt', 'Schulterblick']);
});

test.each(ids.filter(id => MOVES[id].loop))('%s ends where it starts', id => {
  const frames = bake(MOVES[id]);
  const [first, last] = [frames[0], frames.at(-1)!];
  expect(first.hip.distanceTo(last.hip)).toBeLessThan(1e-6);
  for (const name of Object.keys(first.turn) as BoneName[]) expect(first.turn[name]!.angleTo(last.turn[name]!), name).toBeLessThan(1e-3);
});

test.each(ids)('%s: frames are in order and end at its length', id => {
  const times = bake(MOVES[id]).map(f => f.t);
  expect(times[0]).toBe(0);
  expect(times.at(-1)).toBeCloseTo(MOVES[id].length);
  times.slice(1).forEach((t, i) => expect(t).toBeGreaterThan(times[i]));
});

test.each(ids)('%s: feet stay out of the floor', id =>
  eachFrame(id, false, (bone, t) => {
    for (const foot of ['fussL', 'fussR'] as const) expect(at(bone, foot).y, `${foot} at ${t}`).toBeGreaterThanOrEqual(0.05);
  }));

test.each(ids.flatMap(id => [[id, false], [id, true]] as const))('%s (wide skirt: %s): elbows and knees bend the right way', (id, wide) =>
  eachFrame(id, wide, (bone, t) => {
    for (const s of ['L', 'R'] as const) {
      for (const [a, b, c] of [[`arm${s}`, `unterarm${s}`, `hand${s}`], [`bein${s}`, `schien${s}`, `fuss${s}`]] as [BoneName, BoneName, BoneName][]) {
        const upper = at(bone, b).sub(at(bone, a));
        const lower = at(bone, c).sub(at(bone, b));
        expect((upper.angleTo(lower) * 180) / Math.PI, `${b} at ${t}`).toBeLessThanOrEqual(151);
      }
      // the shin never folds forwards past the thigh
      const back = new Vector3(0, 0, -1).applyQuaternion(bone[`bein${s}`].getWorldQuaternion(new Quaternion()));
      const shin = at(bone, `fuss${s}`).sub(at(bone, `schien${s}`));
      expect(shin.dot(back), `knee ${s} at ${t}`).toBeGreaterThan(-0.01);
    }
  }));

test('a wide skirt keeps hanging hands outside', () =>
  eachFrame('stehen', true, bone => {
    const hand = at(bone, 'handL');
    expect(Math.hypot(hand.x, hand.z)).toBeGreaterThan(0.34);
  }));

test('moves become clips and leave the skirt joints alone', () => {
  const clip = clipFrom(MOVES.floss);
  expect(clip.duration).toBeCloseTo(MOVES.floss.length);
  expect(clip.tracks.some(t => t.name.startsWith('rock'))).toBe(false);
});

test.each(ids.flatMap(id => [[id, false], [id, true]] as const))('%s (wide skirt: %s): hands stay outside the head and the body', (id, wide) =>
  eachFrame(id, wide, (bone, t) => {
    for (const s of ['L', 'R'] as const) {
      const tip = bone[`hand${s}`].localToWorld(new Vector3(s === 'L' ? 0.11 : -0.11, 0, 0));
      for (const [part, p] of [['wrist', at(bone, `hand${s}`)], ['fingers', tip]] as const) {
        const head = bone.kopf.worldToLocal(p.clone()).add(new Vector3(...JOINTS.kopf)).sub(new Vector3(0, HEAD.centre, 0.01));
        expect(head.length(), `${part} ${s} in the head at ${t}`).toBeGreaterThan(0.15);
        const chest = bone.brust.worldToLocal(p.clone()).add(new Vector3(...JOINTS.brust));
        if (chest.y > 1.02 && chest.y < 1.3) expect(Math.hypot(chest.x / 0.14, chest.z / 0.11), `${part} ${s} in the body at ${t}`).toBeGreaterThan(1);
      }
    }
  }));
