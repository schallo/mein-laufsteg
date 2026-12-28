import { AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three';
import type { MoveId } from '../data/types';
import { type BoneName, JOINTS, type Side, SIDES, sign, smooth } from './body';
import { bend, type Limb } from './ik';

type V = [number, number, number];

/** Where hands and feet go. Hands are given as if the chest were in rest pose, feet on the ground plan. Turns in degrees. */
interface Pose {
  /** moves the hips, metres */
  hip?: V;
  hipTurn?: V;
  chest?: V;
  head?: V;
  /** wrist position and elbow direction */
  handL: V; handR: V;
  elbowL?: V; elbowR?: V;
  palmL?: V; palmR?: V;
  /** ankle position */
  footL?: V; footR?: V;
  /** heel up */
  toeL?: number; toeR?: number;
  spin?: number;
}

export interface Move {
  id: MoveId;
  name: string;
  /** seconds */
  length: number;
  loop: boolean;
  /** needs both hands, so an item in the hand is put away */
  bothHands: boolean;
  pose: (t: number) => Pose;
}

export interface Frame { t: number; hip: Vector3; turn: Partial<Record<BoneName, Quaternion>> }

// ---- helpers for writing moves
const TAU = 2 * Math.PI;
const mixV = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const flip = ([x, y, z]: V): V => [-x, y, z];
const flipTurn = ([x, y, z]: V): V => [x, -y, -z];

const REST: Required<Pose> = {
  hip: [0, -0.01, 0], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
  handL: [0.27, 0.87, 0.05], handR: [-0.27, 0.87, 0.05],
  elbowL: [0.5, 0, -1], elbowR: [-0.5, 0, -1], palmL: [0, 0, 0], palmR: [0, 0, 0],
  footL: [0.09, 0.09, 0], footR: [-0.09, 0.09, 0], toeL: 0, toeR: 0, spin: 0,
};

function mix(a: Pose, b: Pose, k: number): Pose {
  const [p, q] = [{ ...REST, ...a }, { ...REST, ...b }];
  return Object.fromEntries(Object.keys(REST).map(key => {
    const [u, w] = [p[key as 'hip'], q[key as 'hip']];
    return [key, Array.isArray(u) ? mixV(u, w, k) : (u as number) + ((w as unknown as number) - (u as number)) * k];
  })) as unknown as Pose;
}

/** The same pose seen in a mirror. */
function mirror(pose: Pose): Pose {
  const p = { ...REST, ...pose };
  return {
    hip: flip(p.hip), hipTurn: flipTurn(p.hipTurn), chest: flipTurn(p.chest), head: flipTurn(p.head),
    handL: flip(p.handR), handR: flip(p.handL), elbowL: flip(p.elbowR), elbowR: flip(p.elbowL),
    palmL: flipTurn(p.palmR), palmR: flipTurn(p.palmL),
    footL: flip(p.footR), footR: flip(p.footL), toeL: p.toeR, toeR: p.toeL, spin: -p.spin,
  };
}

/** Eases through key poses: [time, pose]. */
const keys = (rows: [number, Pose][]) => (t: number): Pose => {
  const i = Math.max(1, rows.findIndex(([at]) => at >= t));
  const [[t0, a], [t1, b]] = [rows[i - 1], rows[i]];
  return mix(a, b, smooth(t0, t1, t));
};

/** A value that jumps to a new target at certain beats and is carried there quickly; `via` bows the path around the body. */
const track = (rows: { at: number; to: V; via?: V }[], quick = 0.32) => (t: number): V => {
  let i = rows.length - 1;
  while (i > 0 && rows[i].at > t) i--;
  if (t < rows[0].at) i = rows.length - 1;
  const { at, to, via = [0, 0, 0] } = rows[i];
  const from = rows[(i + rows.length - 1) % rows.length].to;
  const k = t < rows[0].at ? 1 : smooth(at, at + quick, t);
  const bow = Math.sin(Math.PI * k);
  return mixV(from, to, k).map((c, j) => c + via[j] * bow) as V;
};

// ---- the moves
/** One foot while walking on the spot: on the ground it slides back, then swings forward. */
function stride(phase: number, reach: number, lift: number): { z: number; y: number; toe: number } {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.5) return { z: reach * (1 - 4 * p), y: 0.09, toe: 0 };
  const q = (p - 0.5) * 2;
  return { z: reach * (2 * smooth(0, 1, q) - 1), y: 0.09 + lift * Math.sin(Math.PI * q), toe: 25 * Math.sin(Math.PI * q) };
}

const DAB: Pose = {
  hip: [0.03, -0.05, 0], hipTurn: [0, 0, -4], chest: [14, -6, 6], head: [38, -30, 8],
  handL: [0.52, 1.52, 0.0], elbowL: [0, -1, -0.3],
  handR: [0.06, 1.47, 0.25], elbowR: [-1, 0.35, 0.5],
  footL: [0.15, 0.09, 0], footR: [-0.15, 0.09, 0],
};
const READY: Pose = { ...REST, handL: [0.27, 1.02, 0.16], handR: [-0.27, 1.02, 0.16], hip: [0, -0.04, 0], footL: [0.13, 0.09, 0], footR: [-0.13, 0.09, 0] };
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

function floss(t: number): Pose {
  // four swings; both arms go to one side, one passing in front of her and one behind, the hips go the other way
  const beat = 0.4;
  const swing = (side: Side) => {
    const s = sign(side);
    const outer = (z: number): V => [s * 0.5, 0.98, z];
    const across = (z: number): V => [s * -0.13, 0.9, z];
    const rows = side === 'R'
      ? [across(0.24), outer(0.1), across(-0.22), outer(-0.1)]
      : [outer(-0.1), across(-0.22), outer(0.1), across(0.24)];
    return track(rows.map((to, i) => ({ at: i * beat, to })), beat)(t);
  };
  const hips = track([0, 1, 2, 3].map(i => ({ at: i * beat, to: [i % 2 ? 0.075 : -0.075, -0.05, 0] as V })), beat)(t);
  return {
    hip: hips, hipTurn: [0, 0, hips[0] * -90], chest: [0, 0, hips[0] * 60],
    handL: swing('L'), handR: swing('R'), elbowL: [1, 0, -0.3], elbowR: [-1, 0, -0.3],
    footL: [0.15, 0.09, 0], footR: [-0.15, 0.09, 0],
  };
}

function runningMan(t: number): Pose {
  // each half: the back knee comes up and lands in front while the front foot slides back
  const half = (t % 0.5) / 0.5;
  const slide: V = [-0.09, 0.09, 0.22 - 0.44 * smooth(0.45, 1, half)];
  const up = Math.sin(Math.PI * smooth(0, 1, half));
  const step: V = [0.09, 0.09 + 0.36 * up, -0.22 + 0.44 * smooth(0, 0.9, half)];
  const pump = Math.sin(Math.PI * half);
  const pose: Pose = {
    hip: [0, -0.07 + 0.03 * up, 0], chest: [10, 0, 0], head: [-6, 0, 0],
    handL: [0.24, 1.2 - 0.14 * pump, 0.24], handR: [-0.24, 1.2 - 0.14 * pump, 0.24],
    footL: step, footR: slide, toeL: 20 * up,
  };
  return t % 1 < 0.5 ? pose : mirror(pose);
}

function macarena(t: number): Pose {
  // R leads, L follows one beat (half a second) later
  const row = (side: Side) => {
    const s = sign(side);
    const own = (x: number, y: number, z: number): V => [s * x, y, z];
    const first = side === 'R' ? 0 : 0.5;
    return [
      { at: first, to: own(0.2, 1.27, 0.45), via: own(0.1, 0, 0.12) },
      { at: first + 1, to: own(0.2, 1.31, 0.44), via: own(0, -0.05, 0) },
      { at: first + 2, to: own(-0.13, 1.27, 0.17), via: own(0.06, 0, 0.06) },
      { at: first + 3, to: own(0.13, 1.5, -0.17), via: own(0.32, 0.1, 0.18) },
      { at: first + 4, to: own(-0.1, 1.02, 0.17), via: own(0.32, 0, 0.26) },
      { at: first + 5, to: own(0.19, 0.99, 0.04), via: own(0.16, 0, 0.1) },
    ];
  };
  const palms = (side: Side) => {
    const first = side === 'R' ? 0 : 0.5;
    return track([{ at: first, to: [0, 0, 0] }, { at: first + 1, to: [180, 0, 0] }, { at: first + 2, to: [0, 0, 0] }])(t);
  };
  const elbow = (side: Side): V => {
    const first = side === 'R' ? 0 : 0.5;
    const s = sign(side);
    return track([
      { at: first, to: [s * 0.6, -1, 0] }, { at: first + 2, to: [s * 0.5, -1, 0.5] }, { at: first + 3, to: [s, 0.3, 0.1] },
      { at: first + 4, to: [s * 1, -0.3, 0.3] }, { at: first + 5, to: [s, 0, -0.4] }])(t);
  };
  const sway = t < 6 ? 0.02 * Math.sin(TAU * t) : 0.09 * Math.sin((TAU * (t - 6)) / 1) * smooth(7.5, 7.4, t);
  const hop = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 7.5) / 0.5)));
  return {
    hip: [sway, -0.05 + 0.1 * hop, 0], hipTurn: [0, 0, sway * -80], chest: [0, 0, sway * 60],
    handL: track(row('L'))(t), handR: track(row('R'))(t), elbowL: elbow('L'), elbowR: elbow('R'), palmL: palms('L'), palmR: palms('R'),
    footL: [0.12, 0.09 + 0.09 * hop, 0], footR: [-0.12, 0.09 + 0.09 * hop, 0], spin: 45 * hop,
  };
}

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
  { id: 'dab', name: 'Dab', length: 2, loop: true, bothHands: true, pose: keys([
    [0, READY], [0.25, DAB], [0.75, DAB], [1, READY], [1.25, mirror(DAB)], [1.75, mirror(DAB)], [2, READY]]) },
  { id: 'floss', name: 'Floss', length: 1.6, loop: true, bothHands: true, pose: floss },
  { id: 'running-man', name: 'Running Man', length: 1, loop: true, bothHands: false, pose: runningMan },
  { id: 'macarena', name: 'Macarena', length: 8, loop: true, bothHands: true, pose: macarena },
];

export const MOVES: Record<MoveId, Move> = Object.fromEntries(list.map(m => [m.id, m]));
export const POSES: MoveId[] = ['winken', 'haende-in-die-hueften', 'siegerpose', 'drehung'];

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
