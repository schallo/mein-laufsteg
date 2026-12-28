import { type BufferGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loft, rigid, type Ring, type Weights } from './loft';
import { JOINTS, type Side, SIDES, sign } from './skeleton';

export * from './skeleton';

/** Parts of the body that clothes can hide. 'top' and 'shorts' are the plain clothes she always wears underneath. */
export type Region = 'kopf' | 'top' | 'shorts' | 'oberarme' | 'unterarme' | 'haende' | 'oberschenkel' | 'schienbeine' | 'fuesse';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const merge = (gs: BufferGeometry[]) => (gs.length === 1 ? gs[0] : mergeGeometries(gs));

/** Weights for a point between joints: blends over 5 cm around each joint of the chain. */
export function chainWeights(chain: [Weights[0][0], number][], at: number): Weights {
  // chain: bones with the position where each one starts, in walking order
  const dir = Math.sign(chain[1][1] - chain[0][1]);
  let i = 0;
  while (i < chain.length - 1 && (at - chain[i + 1][1]) * dir > 0) i++;
  const blend = (joint: number) => 0.5 + ((at - joint) * dir) / 0.1;
  if (i < chain.length - 1) {
    const next = blend(chain[i + 1][1]);
    if (next > 0) return [[chain[i][0], 1 - next], [chain[i + 1][0], next]];
  }
  if (i > 0) {
    const self = blend(chain[i][1]);
    if (self < 1) return [[chain[i - 1][0], 1 - self], [chain[i][0], self]];
  }
  return [[chain[i][0], 1]];
}

export const torsoWeights = (y: number) => chainWeights([['huefte', 0.8], ['bauch', 1.0], ['brust', 1.15], ['hals', 1.36], ['kopf', 1.44]], y);
export const legWeights = (side: Side, y: number) =>
  chainWeights([[`bein${side}`, 0.95], [`schien${side}`, JOINTS.schienL[1]], [`fuss${side}`, 0.07]], y);
export const armWeights = (side: Side, x: number) =>
  chainWeights([['brust', 0], [`arm${side}`, 0.165], [`unterarm${side}`, 0.41], [`hand${side}`, 0.64]], x);

/** Torso radius by height: [y, radius]; depth is 0.8 of the width. */
export const TORSO: [number, number][] = [
  [0.84, 0.15], [0.9, 0.152], [0.96, 0.128], [1.0, 0.108], [1.05, 0.112], [1.12, 0.132], [1.18, 0.15], [1.23, 0.15], [1.27, 0.14]];

/** A tube around the torso: rows of [y, radius]. */
export const torso = (rows: [number, number][], segments = 12, open = false) =>
  loft(rows.map(([y, r]): Ring => ({ at: v(0, y, 0), rx: r, rz: r * 0.8, bones: torsoWeights(y) })), segments, { open });

/** A tube around one arm: rows of [distance from the middle, radius]. */
export const arm = (side: Side, rows: [number, number][], segments = 8, open = false) =>
  loft(rows.map(([x, r]): Ring => ({ at: v(x * sign(side), JOINTS.armL[1], 0), rx: r, rz: r, bones: armWeights(side, x) })), segments, { axis: 'x', open });

/** A tube around one leg: rows of [y, radius]. */
export const leg = (side: Side, rows: [number, number][], segments = 8, open = false) =>
  loft(rows.map(([y, r]): Ring => ({ at: v(JOINTS.beinL[0] * sign(side), y, 0), rx: r, rz: r, bones: legWeights(side, y) })), segments, { open });

export const place = (g: BufferGeometry, at: [number, number, number], scale: [number, number, number] = [1, 1, 1], turn: [number, number, number] = [0, 0, 0]) =>
  g.applyMatrix4(new Matrix4().compose(v(...at), new Quaternion().setFromEuler(new Euler(...turn)), v(...scale)));

// ---- head: the skull of the reference figure
export const HEAD = { centre: 1.42 + 0.155 * 1.05, r: 0.17 * 1.05 };
const headMatrix = new Matrix4().compose(v(0, HEAD.centre, 0.01), new Quaternion(), v(0.97, 1.06, 0.95));
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { smooth };

/** Pushes a unit sphere onto the skull; `size` may vary by direction. */
export function onSkull(g: BufferGeometry, size: number | ((d: Vector3) => number) = 1): BufferGeometry {
  const p = g.attributes.position;
  const d = new Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const jaw = smooth(0, -1, d.y);
    const r = HEAD.r * (typeof size === 'number' ? size : size(d));
    p.setXYZ(i, d.x * (1 - 0.3 * jaw * jaw - 0.06 * jaw) * r, d.y * (1 - 0.02 * jaw) * r, d.z * (1 - 0.1 * jaw) * r);
  }
  return g.applyMatrix4(headMatrix);
}

/** The curved patch the face is painted on. Keeps its uv. */
export function facePatch(): BufferGeometry {
  const g = onSkull(new SphereGeometry(1, 20, 18, Math.PI / 2 - 1.05, 2.1, Math.PI / 2 - 0.8, 1.75), 1.012);
  const bound = rigid(g, 'kopf');
  bound.setAttribute('uv', g.attributes.uv);
  return bound;
}

function hand(side: Side, peace = false): BufferGeometry {
  const s = sign(side);
  const [x, y] = [JOINTS.handL[0], JOINTS.handL[1]];
  const parts = [place(new IcosahedronGeometry(1, 1), [s * (x + 0.035), y, 0], [0.042, 0.02, 0.036])];
  const finger = (from: Vector3, to: Vector3, r: number) => {
    const along = to.clone().sub(from);
    const g = new IcosahedronGeometry(1, 0).applyMatrix4(new Matrix4().compose(
      from.clone().add(to).multiplyScalar(0.5),
      new Quaternion().setFromUnitVectors(v(1, 0, 0), along.clone().normalize()),
      v(along.length() * 0.62, r, r)));
    parts.push(g);
  };
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.018;
    // for the peace sign two fingers are spread and the others folded
    if (peace && i < 2) finger(v(s * (x + 0.055), y - 0.012, z), v(s * (x + 0.06), y - 0.03, z), 0.012);
    else if (peace) finger(v(s * (x + 0.06), y, z), v(s * (x + 0.145), y, i === 2 ? -0.012 : 0.062), 0.0115);
    else finger(v(s * (x + 0.06), y, z), v(s * (x + 0.125 - Math.abs(i - 1.6) * 0.008), y, z * 1.5), 0.0105);
  }
  if (!peace) finger(v(s * (x + 0.02), y, 0.025), v(s * (x + 0.065), y, 0.066), 0.012);
  return rigid(merge(parts.map(g => { g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; })), `hand${side}`);
}

/** Hands with a peace sign on the right. */
export const peaceHands = () => merge([hand('L'), hand('R', true)]);

export const both = (make: (side: Side) => BufferGeometry) => merge(SIDES.map(make));

export function buildBody(): { region: Region; geometry: BufferGeometry }[] {
  const ear = (side: Side) => rigid(place(new IcosahedronGeometry(1, 1), [sign(side) * 0.166, HEAD.centre - 0.02, 0.01], [0.017, 0.029, 0.023]), 'kopf');
  const foot = (side: Side) => rigid(place(new IcosahedronGeometry(1, 1), [sign(side) * 0.082, 0.035, 0.04], [0.045, 0.036, 0.095]), `fuss${side}`);
  return [
    { region: 'kopf', geometry: merge([
      rigid(onSkull(new IcosahedronGeometry(1, 3)), 'kopf'),
      both(ear),
      torso([[1.2, 0.145], [1.25, 0.142], [1.3, 0.142], [1.335, 0.115], [1.36, 0.055], [1.47, 0.046]], 10),
    ]) },
    { region: 'top', geometry: torso(TORSO.slice(2).map(([y, r]) => [y, r + 0.008]), 12) },
    { region: 'shorts', geometry: merge([
      torso([[0.84, 0.15], [0.9, 0.157], [0.96, 0.134], [1.0, 0.114]], 12),
      both(side => leg(side, [[0.9, 0.074], [0.82, 0.086], [0.74, 0.088]])),
    ]) },
    { region: 'oberschenkel', geometry: both(side => leg(side, [[0.88, 0.07], [0.74, 0.072], [0.6, 0.062], [0.53, 0.057], [0.49, 0.055], [0.45, 0.055]])) },
    { region: 'schienbeine', geometry: both(side => leg(side, [[0.5, 0.054], [0.45, 0.055], [0.36, 0.055], [0.2, 0.045], [0.1, 0.038], [0.05, 0.036]])) },
    { region: 'fuesse', geometry: both(foot) },
    { region: 'oberarme', geometry: both(side => merge([
      arm(side, [[0.13, 0.05], [0.18, 0.05], [0.28, 0.043], [0.36, 0.038], [0.41, 0.037], [0.45, 0.036]]),
      rigid(place(new IcosahedronGeometry(0.054, 1), [sign(side) * 0.165, 1.272, 0]), `arm${side}`), // round shoulder, closes the gap when the arm hangs down
    ])) },
    { region: 'unterarme', geometry: both(side => arm(side, [[0.4, 0.036], [0.45, 0.036], [0.52, 0.033], [0.6, 0.026], [0.65, 0.025]])) },
    { region: 'haende', geometry: both(s => hand(s)) },
  ];
}
