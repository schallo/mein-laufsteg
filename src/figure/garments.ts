import {
  BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, OctahedronGeometry,
  Shape as Outline, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import type { Shape } from '../data/types';
import { arm, both, HEAD, JOINTS, leg, merge, place, type Region, type Side, sign, torso, torsoWeights, TORSO, WAIST } from './body';
import { loft, rigid, type Ring, tube, type Weights } from './loft';
import { BALLGOWN, type Skirt } from './skirt';

type Part = 'main' | 'trim' | 'fest';
type V = [number, number, number];

export interface Garment {
  /** 'fest' keeps its own colour */
  meshes: { part: Part; geometry: BufferGeometry }[];
  /** what is hidden underneath */
  covers: Region[];
  skirt?: Skirt;
  /** hands have to keep clear of it */
  wide?: boolean;
}

/** Colour of 'fest' parts: metal, buckles, reflectors. */
export const FIXED = '#f5b93a';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const wider = (rows: [number, number][], by: number) => rows.map(([y, r]): [number, number] => [y, r + by]);

/** Cloth below the waist hangs from the two nearest skirt joints. */
function skirtWeights(angle: number, y: number): Weights {
  const k = Math.min(1, Math.max(0, (WAIST.y - 0.01 - y) / 0.08));
  if (k === 0) return torsoWeights(y);
  const at = ((angle / (2 * Math.PI) + 1) % 1) * 8;
  const [i, f] = [Math.floor(at) % 8, at % 1];
  const joint = (n: number) => `rock${n % 8}` as Weights[0][0];
  return [['huefte', 1 - k], [joint(i), k * (1 - f)], [joint(i + 1), k * f]];
}
const skirtRing = (y: number, r: number, depth: number, wave?: Ring['wave']): Ring =>
  ({ at: v(0, y, 0), rx: r, rz: r * depth, bones: a => skirtWeights(a, y), wave });

function star(r: number, depth: number): BufferGeometry {
  const o = new Outline();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const l = i % 2 ? r * 0.48 : r;
    o[i ? 'lineTo' : 'moveTo'](Math.cos(a) * l, Math.sin(a) * l);
  }
  return new ExtrudeGeometry(o, { depth, bevelEnabled: false });
}

function ballgown(): Garment {
  const zigzag = (amp: number, y0: number, y1: number) => (_a: number, i: number, y: number) => 1 + amp * ((y0 - y) / (y0 - y1)) * (i % 2 ? 1.2 : -1.2);
  const tier = (y0: number, y1: number, r0: number, r1: number, amp: number) => {
    const wave = zigzag(amp, y0, y1);
    const ring = (f: number, out = 0, down = 0) => {
      const bulge = f < 0.85 ? Math.sin((f / 0.85) * (Math.PI / 2)) ** 0.75 : 1 - (0.06 * (f - 0.85)) / 0.15;
      const y = y0 + (y1 - y0) * (f * f * 0.55 + f * 0.45);
      return skirtRing(y - down, r0 + (r1 - r0) * bulge + out, 0.94, (a, i) => wave(a, i, y));
    };
    return {
      cloth: loft([0, 0.12, 0.3, 0.55, 0.85, 1].map(f => ring(f)), 24, { open: true }),
      ruffle: loft([ring(0.97, 0.004), ring(0.97, 0.06, 0.045)], 24, { open: true }),
    };
  };
  const tiers = [tier(0.535, 0.33, 0.27, 0.5, 0.04), tier(0.735, 0.54, 0.19, 0.42, 0.045), tier(1.0, 0.74, 0.108, 0.33, 0.05)];
  const puff = (s: Side) => rigid(place(new IcosahedronGeometry(0.1, 1), [sign(s) * 0.2, 1.28, 0], [1, 0.92, 0.95]), `arm${s}`);
  const loop = (s: Side) => rigid(place(new IcosahedronGeometry(0.05, 1), [sign(s) * 0.05, 1.012, 0.115], [1.05, 0.72, 0.42], [0, 0, sign(s) * 0.3]), 'bauch');
  const ribbon = (s: Side) => tube([v(sign(s) * 0.01, 1.0, 0.12), v(sign(s) * 0.05, 0.94, 0.265), v(sign(s) * 0.08, 0.85, 0.335)],
    f => 0.012 + 0.012 * f, p => skirtWeights(Math.atan2(p.x, p.z), p.y), { around: 4, along: 4, flat: 0.4 });
  const bodice = wider(TORSO.slice(3), 0.012);
  return {
    meshes: [
      { part: 'main', geometry: merge([...tiers.map(t => t.cloth), torso(bodice, 12, true), both(puff)]) },
      { part: 'trim', geometry: merge([
        ...tiers.map(t => t.ruffle),
        torso([[1.25, 0.158], [1.29, 0.176]], 12, true),
        both(loop), both(ribbon),
      ]) },
      { part: 'fest', geometry: merge([
        torso([[0.992, 0.122], [1.035, 0.124]], 12, true),
        rigid(place(new IcosahedronGeometry(0.02, 1), [0, 1.012, 0.14]), 'bauch'),
      ]) },
    ],
    covers: ['top'],
    skirt: BALLGOWN,
    wide: true,
  };
}

const TODO = (): Garment => ({ meshes: [], covers: [] });

export function buildGarment(shape: Shape): Garment {
  switch (shape.form) {
    case 'ballkleid': return ballgown();
    default: return TODO();
  }
}
void [BoxGeometry, ConeGeometry, CylinderGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry, arm, HEAD, JOINTS, leg, star];
export type { V };
