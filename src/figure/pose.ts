import type { MoveId } from '../data/types';
import { smooth } from './body';

export type V = [number, number, number];

/** Where hands and feet go. Hands are given as if the chest were in rest pose, feet on the ground plan. Turns in degrees. */
export interface Pose {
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


// ---- helpers for writing moves
export const TAU = 2 * Math.PI;
export const mixV = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const flip = ([x, y, z]: V): V => [-x, y, z];
export const flipTurn = ([x, y, z]: V): V => [x, -y, -z];

export const REST: Required<Pose> = {
  hip: [0, -0.01, 0], hipTurn: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
  handL: [0.27, 0.87, 0.05], handR: [-0.27, 0.87, 0.05],
  elbowL: [0.5, 0, -1], elbowR: [-0.5, 0, -1], palmL: [0, 0, 0], palmR: [0, 0, 0],
  footL: [0.09, 0.09, 0], footR: [-0.09, 0.09, 0], toeL: 0, toeR: 0, spin: 0,
};

export function mix(a: Pose, b: Pose, k: number): Pose {
  const [p, q] = [{ ...REST, ...a }, { ...REST, ...b }];
  return Object.fromEntries(Object.keys(REST).map(key => {
    const [u, w] = [p[key as 'hip'], q[key as 'hip']];
    return [key, Array.isArray(u) ? mixV(u, w, k) : (u as number) + ((w as unknown as number) - (u as number)) * k];
  })) as unknown as Pose;
}

/** The same pose seen in a mirror. */
export function mirror(pose: Pose): Pose {
  const p = { ...REST, ...pose };
  return {
    hip: flip(p.hip), hipTurn: flipTurn(p.hipTurn), chest: flipTurn(p.chest), head: flipTurn(p.head),
    handL: flip(p.handR), handR: flip(p.handL), elbowL: flip(p.elbowR), elbowR: flip(p.elbowL),
    palmL: flipTurn(p.palmR), palmR: flipTurn(p.palmL),
    footL: flip(p.footR), footR: flip(p.footL), toeL: p.toeR, toeR: p.toeL, spin: -p.spin,
  };
}

/** Eases through key poses: [time, pose]. */
export const keys = (rows: [number, Pose][]) => (t: number): Pose => {
  const i = Math.max(1, rows.findIndex(([at]) => at >= t));
  const [[t0, a], [t1, b]] = [rows[i - 1], rows[i]];
  return mix(a, b, smooth(t0, t1, t));
};

/** A value that jumps to a new target at certain beats and is carried there quickly; `via` bows the path around the body. */
export const track = (rows: { at: number; to: V; via?: V }[], quick = 0.32) => (t: number): V => {
  let i = rows.length - 1;
  while (i > 0 && rows[i].at > t) i--;
  if (t < rows[0].at) i = rows.length - 1;
  const { at, to, via = [0, 0, 0] } = rows[i];
  const from = rows[(i + rows.length - 1) % rows.length].to;
  const k = t < rows[0].at ? 1 : smooth(at, at + quick, t);
  const bow = Math.sin(Math.PI * k);
  return mixV(from, to, k).map((c, j) => c + via[j] * bow) as V;
};

/** One pose per beat, reached quickly and then held; `quick` is the share of the beat spent moving. */
export const steps = (beat: number, rows: Pose[], quick = 0.75) => (t: number): Pose => {
  const i = Math.min(rows.length - 1, Math.floor(t / beat + 1e-9));
  return mix(rows[(i + rows.length - 1) % rows.length], rows[i], smooth(0, quick, t / beat - i));
};

/** Down on every beat and up in between, 0 to 1. */
export const bounce = (t: number, beat: number) => 0.5 - 0.5 * Math.cos((TAU * t) / beat);
