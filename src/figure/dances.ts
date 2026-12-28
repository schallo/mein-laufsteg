import { type Side, sign, smooth } from './body';
import { bounce, flip, keys, mirror, mix, type Move, type Pose, REST, steps, TAU, track, type V } from './pose';

/** The dances, animated from scratch. Long routines are a loop of their best-known part. */
const DAB: Pose = {
  hip: [0.03, -0.05, 0], hipTurn: [0, 0, -4], chest: [14, -6, 6], head: [38, -30, 8],
  handL: [0.52, 1.52, 0.0], elbowL: [0, -1, -0.3],
  handR: [0.06, 1.47, 0.25], elbowR: [-1, 0.35, 0.5],
  footL: [0.15, 0.09, 0], footR: [-0.15, 0.09, 0],
};
const READY: Pose = { ...REST, handL: [0.27, 1.02, 0.16], handR: [-0.27, 1.02, 0.16], hip: [0, -0.04, 0], footL: [0.13, 0.09, 0], footR: [-0.13, 0.09, 0] };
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
const HIPS_OPEN: Pose = {
  handL: [0.175, 1.005, 0.05], handR: [-0.175, 1.005, 0.05], elbowL: [1, 0, -0.35], elbowR: [-1, 0, -0.35], palmL: [0, 0, 30], palmR: [0, 0, -30],
};

const L_ON_HIP = { handL: [0.175, 1.005, 0.05], elbowL: [1, 0, -0.35], palmL: [0, 0, 30] } satisfies Partial<Pose>;

/** Gangnam Style: riding with crossed wrists, then with a lasso. */
function gangnam(t: number): Pose {
  const beat = 0.45;
  const n = Math.min(7, Math.floor(t / beat + 1e-9));
  const f = t / beat - n;
  const up = Math.sin(Math.PI * smooth(0, 0.9, f));
  const right = [1, 0, 1, 1, 0, 1, 0, 0][n];
  const rein = 0.05 * Math.cos((TAU * t) / beat);
  const lasso = smooth(3.6, 4, t / beat) * smooth(8, 7.6, t / beat);
  const turn = (TAU * t) / beat;
  const crossed: Pose = { handL: [-0.03, 1.1 + rein, 0.33], handR: [0.03, 1.15 + rein, 0.36], elbowL: [1, -0.5, 0], elbowR: [-1, -0.5, 0] };
  const swinging: Pose = {
    handL: [0.0, 1.17, 0.27], elbowL: [1, 0.1, 0],
    handR: [-0.3 + 0.07 * Math.cos(turn), 1.66, 0.07 * Math.sin(turn)], elbowR: [-1, 0, -0.2],
  };
  const arms = mix(crossed, swinging, lasso);
  arms.handR[0] -= 0.2 * Math.sin(Math.PI * lasso); // around the head, not through it
  return {
    ...arms,
    hip: [(right ? 0.03 : -0.03) * up, -0.12 + 0.05 * up, 0], chest: [8, 0, 0], head: [-6, 0, 0],
    footL: [0.17, 0.09 + (right ? 0 : 0.15 * up), 0.02], footR: [-0.17, 0.09 + (right ? 0.15 * up : 0), 0.02],
    toeL: right ? 0 : 20 * up, toeR: right ? 20 * up : 0,
  };
}

/** Griddy: heel taps with swinging arms, then hands around the eyes like goggles. */
function griddy(t: number): Pose {
  const beat = 0.3;
  const n = Math.floor(t / beat + 1e-9);
  const tap = Math.sin(Math.PI * smooth(0, 1, t / beat - n));
  const swing = Math.sin((Math.PI * t) / beat);
  const goggles = smooth(8, 8.8, t / beat) * smooth(12, 11.2, t / beat);
  const arms: Pose = { handL: [0.27, 0.96 + 0.05 * Math.abs(swing), 0.06 + 0.22 * swing], handR: [-0.27, 0.96 + 0.05 * Math.abs(swing), 0.06 - 0.22 * swing] };
  const eyes: Pose = { handL: [0.2, 1.53, 0.2], handR: [-0.2, 1.53, 0.2], elbowL: [1, 0.1, 0.1], elbowR: [-1, 0.1, 0.1] };
  const heel: V = [0.1, 0.09 + 0.03 * tap, 0.2 * tap];
  return {
    ...mix(arms, eyes, goggles), ...(n % 2 ? { footL: heel, toeL: -28 * tap } : { footR: flip(heel), toeR: -28 * tap }),
    hip: [0, -0.05 + 0.03 * tap, 0], chest: [6, 6 * swing * (1 - goggles), 0], head: [-2, 0, 0],
  };
}

/** Electro Shuffle: quick kicks to alternating sides, arms swinging against them. */
function shuffle(t: number): Pose {
  const kick: Pose = {
    hip: [0.05, -0.05, 0], hipTurn: [0, 14, 0], chest: [4, -20, 0], head: [0, 6, 0],
    handL: [0.1, 1.08, 0.32], handR: [-0.46, 1.05, 0.02], elbowL: [1, -0.3, 0], elbowR: [-0.5, 0.2, -1],
    footL: [0.08, 0.09, 0], footR: [-0.3, 0.17, 0.2], toeR: -15,
  };
  const gather: Pose = {
    hip: [0, -0.02, 0], handL: [0.28, 1.05, 0.2], handR: [-0.28, 1.05, 0.2],
    footL: [0.07, 0.12, -0.08], footR: [-0.05, 0.09, 0.06], toeL: 25,
  };
  return steps(0.24, [kick, gather, kick, mirror(gather), mirror(kick), mirror(gather), mirror(kick), gather], 0.95)(t);
}

/** Orange Justice: knees swaying from side to side; arms crossed, down, shrugging, down, clapping, down. */
function justice(t: number): Pose {
  const beat = 0.42;
  const sway = Math.sin((Math.PI * t) / beat - Math.PI / 2);
  const down: Pose = { handL: [0.3, 0.9, 0.08], handR: [-0.3, 0.9, 0.08] };
  const arms = steps(beat, [
    { handL: [-0.11, 0.98, 0.25], handR: [0.11, 0.96, 0.31], elbowL: [1, 0, 0.1], elbowR: [-1, 0, 0.1] }, down,
    { handL: [0.46, 1.3, 0.14], handR: [-0.46, 1.3, 0.14], elbowL: [0.3, -1, 0], elbowR: [-0.3, -1, 0], palmL: [0, 0, -30], palmR: [0, 0, 30] }, down,
    { handL: [0.07, 1.56, 0.31], handR: [-0.07, 1.56, 0.31], elbowL: [1, -0.3, 0], elbowR: [-1, -0.3, 0], palmL: [0, 0, 40], palmR: [0, 0, -40] }, down,
  ], 0.9)(t);
  return {
    ...arms, hip: [0.1 * sway, -0.13 + 0.03 * Math.abs(sway), 0], hipTurn: [0, 0, -6 * sway], chest: [4, 0, 5 * sway], head: [0, 0, -4 * sway],
    footL: [0.17, 0.09, 0], footR: [-0.17, 0.09, 0],
  };
}

/** Say So: soft hips, hands gliding up beside the face, rolling and pointing. */
function sayso(t: number): Pose {
  const beat = 0.5;
  const sway = Math.cos((Math.PI * t) / beat);
  const roll = (TAU * t) / beat;
  const rolling: Pose = {
    handL: [0.05, 1.15 + 0.05 * Math.sin(roll), 0.3 + 0.05 * Math.cos(roll)], handR: [-0.05, 1.15 - 0.05 * Math.sin(roll), 0.3 - 0.05 * Math.cos(roll)],
    elbowL: [1, -0.3, 0], elbowR: [-1, -0.3, 0],
  };
  const glide: Pose = { handL: [0.36, 1.5, 0.16], elbowL: [0.6, -1, 0], palmL: [-90, 0, 0], handR: [-0.32, 0.98, 0.14], head: [0, 12, 6] };
  const point: Pose = { ...L_ON_HIP, handR: [-0.3, 1.38, 0.38], elbowR: [-0.7, -1, 0], head: [0, -8, -5] };
  const cheeks: Pose = { handL: [0.2, 1.36, 0.22], handR: [-0.2, 1.36, 0.22], elbowL: [0.3, -1, 0.2], elbowR: [-0.3, -1, 0.2], palmL: [0, 0, 20], palmR: [0, 0, -20], head: [0, 0, 8] };
  const arms = steps(beat, [glide, mirror(glide), glide, mirror(glide), rolling, rolling, point, mirror(point), cheeks, { ...cheeks, head: [0, 0, -8] }, HIPS_OPEN, READY])(t);
  return {
    ...arms, hip: [0.06 * sway, -0.05, 0], hipTurn: [0, 0, -7 * sway], chest: [0, 0, 6 * sway],
    footL: [0.12, 0.09 + (sway < 0 ? -0.03 * sway : 0), 0], footR: [-0.12, 0.09 + (sway > 0 ? 0.03 * sway : 0), 0], toeL: sway < 0 ? -18 * sway : 0, toeR: sway > 0 ? 18 * sway : 0,
  };
}

/** Renegade: a fast row of arm moves to a steady bounce. */
function renegade(t: number): Pose {
  const beat = 0.3;
  const arms = (l: V, r: V, more: Partial<Pose> = {}): Pose =>
    ({ handL: l, handR: r, elbowL: [1, -0.5, 0], elbowR: [-1, -0.5, 0], ...more });
  const cross = arms([-0.07, 1.2, 0.28], [0.07, 1.14, 0.34]);
  const punch = arms([0.12, 1.0, 0.36], [-0.22, 1.24, 0.2]);
  const side = arms([0.5, 1.27, 0.14], [0.06, 1.24, 0.3], { chest: [0, 14, 0], elbowL: [0.3, -1, -0.3] });
  const wave = arms([0.4, 1.46, 0.12], [-0.42, 1.02, 0.12], { chest: [0, 0, -8], elbowL: [0.5, -1, 0] });
  const woah = arms([0.27, 1.17, 0.33], [-0.27, 1.17, 0.33], { chest: [8, 0, 0], hip: [0, -0.1, 0] });
  const clap = arms([0.06, 1.25, 0.36], [-0.06, 1.25, 0.36]);
  const pose = steps(beat, [
    cross, woah, punch, mirror(punch), side, mirror(side), wave, mirror(wave),
    wave, mirror(wave), clap, woah, cross, HIPS_OPEN, { ...HIPS_OPEN, hip: [0.07, -0.05, 0] }, { ...HIPS_OPEN, hip: [-0.07, -0.05, 0] }], 0.7)(t);
  const dip = bounce(t, beat);
  return { ...pose, hip: [pose.hip![0], pose.hip![1] - 0.05 * dip, 0], footL: [0.14, 0.09, 0], footR: [-0.14, 0.09, 0] };
}

export const DANCE_MOVES: Move[] = [
  { id: 'dab', name: 'Dab', length: 2, loop: true, bothHands: true, pose: keys([
    [0, READY], [0.25, DAB], [0.75, DAB], [1, READY], [1.25, mirror(DAB)], [1.75, mirror(DAB)], [2, READY]]) },
  { id: 'floss', name: 'Floss', length: 1.6, loop: true, bothHands: true, pose: floss },
  { id: 'running-man', name: 'Running Man', length: 1, loop: true, bothHands: false, pose: runningMan },
  { id: 'macarena', name: 'Macarena', length: 8, loop: true, bothHands: true, pose: macarena },
  { id: 'gangnam-style', name: 'Gangnam Style', length: 3.6, loop: true, bothHands: true, pose: gangnam },
  { id: 'griddy', name: 'Griddy', length: 3.6, loop: true, bothHands: true, pose: griddy },
  { id: 'electro-shuffle', name: 'Electro Shuffle', length: 1.92, loop: true, bothHands: true, pose: shuffle },
  { id: 'orange-justice', name: 'Orange Justice', length: 2.52, loop: true, bothHands: true, pose: justice },
  { id: 'say-so', name: 'Say So', length: 6, loop: true, bothHands: true, pose: sayso },
  { id: 'renegade', name: 'Renegade', length: 4.8, loop: true, bothHands: true, pose: renegade },
];
