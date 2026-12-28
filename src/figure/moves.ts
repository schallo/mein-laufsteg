import { AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three';
import type { MoveId } from '../data/types';
import { type BoneName, JOINTS, SIDES, sign, smooth } from './body';
import { DANCE_MOVES } from './dances';
import { bend, type Limb } from './ik';
import { keys, mirror, mix, type Move, type Pose, REST, steps, TAU, type V } from './pose';

export interface Frame { t: number; hip: Vector3; turn: Partial<Record<BoneName, Quaternion>> }

// ---- the moves
/** One foot while walking on the spot: on the ground it slides back, then swings forward. */
function stride(phase: number, reach: number, lift: number): { z: number; y: number; toe: number } {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.5) return { z: reach * (1 - 4 * p), y: 0.09, toe: 0 };
  const q = (p - 0.5) * 2;
  return { z: reach * (2 * smooth(0, 1, q) - 1), y: 0.09 + lift * Math.sin(Math.PI * q), toe: 25 * Math.sin(Math.PI * q) };
}

const TRIUMPH: Pose = {
  hip: [0, -0.03, 0], chest: [-6, 0, 0], head: [-10, 0, 0],
  handL: [0.4, 1.63, 0.02], handR: [-0.4, 1.63, 0.02], elbowL: [1, 0, -0.4], elbowR: [-1, 0, -0.4],
  footL: [0.19, 0.09, 0], footR: [-0.19, 0.09, 0],
};
const HIPS: Pose = {
  hip: [0.03, -0.02, 0], hipTurn: [0, 0, -4], chest: [0, -6, 4], head: [0, 10, -4],
  handL: [0.175, 1.005, 0.05], handR: [-0.175, 1.005, 0.05], elbowL: [1, 0, -0.35], elbowR: [-1, 0, -0.35],
  palmL: [0, 0, 30], palmR: [0, 0, -30],
  footL: [0.1, 0.09, 0], footR: [-0.2, 0.09, 0.07],
};
const OPEN: Pose = { chest: [-3, 0, 0], handL: [0.52, 1.12, 0.12], handR: [-0.52, 1.12, 0.12], footR: [-0.08, 0.09, 0.1] };

const BOW: Pose = {
  hip: [0, -0.03, -0.07], hipTurn: [12, 0, 0], chest: [27, 0, 0], head: [-14, 0, 0],
  handL: [0.02, 1.08, 0.24], elbowL: [1, 0, 0], handR: [-0.3, 0.98, -0.18], elbowR: [-1, 0, -0.4], footR: [-0.1, 0.09, -0.12],
};
const CURTSY: Pose = {
  hip: [0, -0.17, -0.02], chest: [8, 0, 0], head: [10, 0, 8],
  handL: [0.42, 0.93, 0.06], handR: [-0.42, 0.93, 0.06], elbowL: [0.6, 0.3, -0.7], elbowR: [-0.6, 0.3, -0.7],
  footL: [0.07, 0.09, 0.08], footR: [0.03, 0.11, -0.24], toeR: 35,
};
const HERO: Pose = {
  hip: [0, -0.04, 0], chest: [-5, 10, 0], head: [-10, -4, 0],
  handL: [0.175, 1.005, 0.05], elbowL: [1, 0, -0.35], palmL: [0, 0, 30], handR: [-0.27, 1.73, 0.08], elbowR: [-1, 0, -0.2],
  footL: [0.2, 0.09, 0.03], footR: [-0.2, 0.09, -0.04],
};
const HEART: Pose = {
  hip: [0, -0.02, 0], hipTurn: [0, 0, -3], head: [0, 0, 8], handL: [0.13, 1.17, 0.31], handR: [-0.13, 1.17, 0.31], elbowL: [1, -0.4, 0], elbowR: [-1, -0.4, 0],
  palmL: [0, 0, 35], palmR: [0, 0, -35], footR: [-0.12, 0.09, 0.06],
};
const PEACE: Pose = {
  hip: [0.03, -0.02, 0], hipTurn: [0, 0, -4], chest: [0, 0, 4], head: [0, 6, -9],
  handL: [0.175, 1.005, 0.05], elbowL: [1, 0, -0.35], palmL: [0, 0, 30], handR: [-0.29, 1.42, 0.2], elbowR: [-0.5, -1, 0], palmR: [90, 0, 0],
  footL: [0.09, 0.09, 0], footR: [-0.2, 0.09, 0.06],
};
const LOOK_BACK: Pose = {
  spin: 148, hip: [0.03, -0.02, 0], hipTurn: [0, 0, -5], chest: [0, 18, 5], head: [0, 72, -4],
  handL: [0.175, 1.005, 0.05], elbowL: [1, 0, -0.35], palmL: [0, 0, 30], handR: [-0.175, 1.005, 0.05], elbowR: [-1, 0, -0.35], palmR: [0, 0, -30],
  footL: [0.1, 0.09, 0], footR: [-0.13, 0.09, 0.07],
};
const KISS: Pose = { handR: [-0.13, 1.4, 0.26], elbowR: [-1, -0.7, 0.2], head: [2, 0, 0], handL: [0.28, 0.9, 0.06] };
const BLOW: Pose = { handR: [-0.27, 1.34, 0.45], elbowR: [-0.5, -1, 0], palmR: [-60, 0, 0], head: [-5, -5, -7], chest: [-3, 0, 0], hip: [0, -0.01, -0.02], handL: [0.3, 0.92, 0.04], footR: [-0.13, 0.09, 0.06] };

const list: Move[] = [
  { id: 'stehen', name: 'Stehen', length: 3, loop: true, bothHands: false,
    pose: t => ({ ...REST, chest: [1.2 * Math.sin((TAU * t) / 3), 0, 0], hip: [0, -0.012 + 0.002 * Math.sin((TAU * t) / 3), 0] }) },
  { id: 'gehen', name: 'Gehen', length: 0.9, loop: true, bothHands: false, pose: t => {
    const p = t / 0.9;
    const [l, r] = [stride(p, 0.29, 0.1), stride(p + 0.5, 0.29, 0.1)];
    const swing = Math.cos(TAU * p);
    return {
      hip: [0.012 * Math.sin(TAU * p), -0.055 + 0.012 * Math.cos(2 * TAU * p + Math.PI), 0], hipTurn: [0, -6 * swing, 0], chest: [2, 10 * swing, 0],
      handL: [0.26, 0.9, 0.04 - 0.17 * swing], handR: [-0.26, 0.9, 0.04 + 0.17 * swing],
      footL: [0.07, l.y, l.z], footR: [-0.07, r.y, r.z], toeL: l.toe, toeR: r.toe,
    };
  } },
  { id: 'springen', name: 'Springen', length: 0.65, loop: false, bothHands: false, pose: keys([
    [0, REST],
    [0.18, { hip: [0, 0.02, 0], handL: [0.42, 1.5, 0.05], handR: [-0.42, 1.5, 0.05], elbowL: [1, -0.4, 0], elbowR: [-1, -0.4, 0], footL: [0.1, 0.2, -0.12], footR: [-0.1, 0.16, 0.04], toeL: 35, toeR: 25 }],
    [0.45, { handL: [0.45, 1.36, 0.05], handR: [-0.45, 1.36, 0.05], footL: [0.1, 0.16, -0.06], footR: [-0.1, 0.13, 0.02], toeL: 20, toeR: 15 }],
    [0.65, { ...REST, hip: [0, -0.06, 0] }]]) },
  { id: 'winken', name: 'Winken', length: 1, loop: true, bothHands: false, pose: t => ({
    hip: [0.02, -0.015, 0], hipTurn: [0, 0, -3], chest: [0, 0, 3], head: [0, -6, -5],
    handL: [0.3, 0.9, 0.06], handR: [-0.42 + 0.07 * Math.sin(TAU * t), 1.52, 0.1], elbowR: [-0.4, -1, 0], palmR: [90, 0, 14 * Math.sin(TAU * t)],
    footR: [-0.15, 0.09, 0.05],
  }) },
  { id: 'haende-in-die-hueften', name: 'Hände in die Hüften', length: 0.4, loop: false, bothHands: true, pose: () => HIPS },
  { id: 'siegerpose', name: 'Siegerpose', length: 0.4, loop: false, bothHands: false, pose: () => TRIUMPH },
  { id: 'drehung', name: 'Drehung', length: 1.4, loop: false, bothHands: false,
    pose: t => ({ ...mix(REST, OPEN, smooth(0, 0.35, t)), spin: 360 * smooth(0, 1.2, t) }) },
  { id: 'luftkuss', name: 'Luftkuss', length: 2.4, loop: true, bothHands: false, pose: keys([[0, KISS], [0.45, KISS], [0.95, BLOW], [1.9, BLOW], [2.4, KISS]]) },
  { id: 'herz', name: 'Herz', length: 0.4, loop: false, bothHands: true, pose: () => HEART },
  { id: 'verbeugung', name: 'Verbeugung', length: 2.2, loop: false, bothHands: true, pose: keys([[0, REST], [0.6, BOW], [1.4, BOW], [2.2, REST]]) },
  { id: 'knicks', name: 'Knicks', length: 0.5, loop: false, bothHands: true, pose: () => CURTSY },
  { id: 'superheldin', name: 'Superheldin', length: 0.4, loop: false, bothHands: false, pose: () => HERO },
  { id: 'peace', name: 'Peace', length: 0.4, loop: false, bothHands: false, pose: () => PEACE },
  { id: 'tanzschritt', name: 'Tanzschritt', length: 2, loop: true, bothHands: false, pose: t => {
    const side: Pose = {
      hip: [0.08, -0.05, 0], hipTurn: [0, 0, -5], chest: [0, 10, 5], head: [0, 0, 5],
      handL: [0.36, 1.2, 0.2], handR: [-0.24, 1.08, 0.26], elbowL: [0.7, -1, 0], elbowR: [-0.7, -1, 0], footL: [0.2, 0.09, 0], footR: [-0.05, 0.11, 0.02], toeR: 25,
    };
    const middle: Pose = { hip: [0, -0.02, 0], handL: [0.28, 1.05, 0.16], handR: [-0.28, 1.05, 0.16], footL: [0.1, 0.09, 0], footR: [-0.1, 0.09, 0] };
    return steps(0.5, [side, middle, mirror(side), middle])(t);
  } },
  { id: 'schulterblick', name: 'Schulterblick', length: 0.6, loop: false, bothHands: true, pose: () => LOOK_BACK },
  ...DANCE_MOVES,
];

export const MOVES: Record<MoveId, Move> = Object.fromEntries(list.map(m => [m.id, m]));
export const POSES: MoveId[] = [
  'winken', 'haende-in-die-hueften', 'siegerpose', 'drehung', 'luftkuss', 'herz', 'verbeugung', 'knicks', 'superheldin', 'peace', 'tanzschritt', 'schulterblick',
];

// ---- from targets to joint angles
const joint = (name: BoneName) => new Vector3(...JOINTS[name]);
const limb = (a: BoneName, b: BoneName, c: BoneName, restPole: Vector3): Limb => ({
  upper: joint(a).distanceTo(joint(b)), lower: joint(b).distanceTo(joint(c)), restDir: joint(b).sub(joint(a)).normalize(), restPole,
});
const LIMBS = {
  L: { arm: limb('armL', 'unterarmL', 'handL', new Vector3(0, 0, -1)), leg: limb('beinL', 'schienL', 'fussL', new Vector3(0, 0, 1)) },
  R: { arm: limb('armR', 'unterarmR', 'handR', new Vector3(0, 0, -1)), leg: limb('beinR', 'schienR', 'fussR', new Vector3(0, 0, 1)) },
};
const turnOf = ([x, y, z]: V) => new Quaternion().setFromEuler(new Euler((x * Math.PI) / 180, (y * Math.PI) / 180, (z * Math.PI) / 180, 'YXZ'));

/** Hands need this much distance from the middle to clear a ballgown at height y. */
const skirtRoom = (y: number) => (y >= 1 ? 0 : 0.16 + 0.25 * Math.min(1, Math.sqrt((1 - y) / 0.16)));

function solve(pose: Pose, wide: boolean): Omit<Frame, 't'> {
  const p = { ...REST, ...pose };
  const spin = turnOf([0, p.spin, 0]);
  const hipTurn = turnOf(p.hipTurn);
  const hip = joint('huefte').add(new Vector3(...p.hip));
  const chest = turnOf(p.chest);
  const half = new Quaternion().slerp(chest, 0.5); // belly and chest share the bend
  const turn: Frame['turn'] = {
    huefte: spin.clone().multiply(hipTurn), bauch: half, brust: half.clone(),
    hals: new Quaternion().slerp(turnOf(p.head), 0.4), kopf: new Quaternion().slerp(turnOf(p.head), 0.6),
  };
  for (const s of SIDES) {
    const hand = new Vector3(...p[`hand${s}`]);
    if (wide) {
      const flat = Math.hypot(hand.x, hand.z);
      const room = skirtRoom(hand.y);
      if (flat < room) {
        hand.x *= room / flat;
        hand.z *= room / flat;
      }
    }
    const a = bend(LIMBS[s].arm, hand.sub(joint(`arm${s}`)), new Vector3(...p[`elbow${s}`]));
    turn[`arm${s}`] = a.upper;
    turn[`unterarm${s}`] = a.lower;
    turn[`hand${s}`] = turnOf(p[`palm${s}`]);

    // the foot target is on the floor, so take the hips' own movement out of it
    const back = hipTurn.clone().invert();
    const foot = new Vector3(...p[`foot${s}`]).sub(hip).applyQuaternion(back).sub(joint(`bein${s}`).sub(joint('huefte')));
    const l = bend(LIMBS[s].leg, foot, new Vector3(sign(s) * 0.12, 0, 1));
    turn[`bein${s}`] = l.upper;
    turn[`schien${s}`] = l.lower;
    turn[`fuss${s}`] = hipTurn.clone().multiply(l.upper).multiply(l.lower).invert().multiply(turnOf([p[`toe${s}`], 0, 0]));
  }
  return { hip: hip.applyQuaternion(spin), turn };
}

const RATE = 30;

export function bake(move: Move, wide = false): Frame[] {
  const n = Math.max(1, Math.round(move.length * RATE));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * move.length;
    return { t, ...solve(move.pose(t), wide) };
  });
}

/** `wide`: hands keep clear of a ballgown. */
export function clipFrom(move: Move, wide = false): AnimationClip {
  const frames = bake(move, wide);
  const times = frames.map(f => f.t);
  const bones = Object.keys(frames[0].turn) as BoneName[];
  return new AnimationClip(move.id, move.length, [
    new VectorKeyframeTrack('huefte.position', times, frames.flatMap(f => f.hip.toArray())),
    ...bones.map(b => new QuaternionKeyframeTrack(`${b}.quaternion`, times, frames.flatMap(f => f.turn[b]!.toArray()))),
  ]);
}
