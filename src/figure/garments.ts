import {
  BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, OctahedronGeometry,
  Shape as Outline, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import type { Shape } from '../data/types';
import { arm, both, HEAD, JOINTS, leg, merge, place, type Region, type Side, sign, torso, torsoWeights, TORSO, WAIST } from './body';
import { loft, rigid, type Ring, tube, type Weights } from './loft';
import { BALLGOWN, type Skirt } from './skirt';

type Part = 'main' | 'trim' | 'fest';
export interface Garment {
  /** 'fest' keeps its own colour */
  meshes: { part: Part; geometry: BufferGeometry }[];
  /** what is hidden underneath */
  covers: Region[];
  skirt?: Skirt;
  /** colour of the 'fest' parts, if not gold */
  fixed?: string;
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

/** The paper heart she holds in front of her. */
export function heart(): BufferGeometry {
  const o = new Outline().moveTo(0, -0.085);
  for (const [x, y] of [[-0.085, 0.005], [-0.088, 0.045], [-0.06, 0.072], [-0.025, 0.066], [0, 0.036], [0.025, 0.066], [0.06, 0.072], [0.088, 0.045], [0.085, 0.005]]) o.lineTo(x, y);
  return rigid(new ExtrudeGeometry(o, { depth: 0.022, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }).translate(0, 1.235, 0.32), 'brust');
}

function ballgown(): Garment {
  const zigzag = (amp: number, y0: number, y1: number) => (_a: number, i: number, y: number) => 1 + amp * ((y0 - y) / (y0 - y1)) * (i % 2 ? 1.2 : -1.2);
  const tier = (y0: number, y1: number, r0: number, r1: number, amp: number) => {
    const wave = zigzag(amp, y0, y1);
    const ring = (f: number, out = 0, down = 0) => {
      const bulge = f < 0.85 ? Math.sin((f / 0.85) * (Math.PI / 2)) ** 0.75 : 1 - (0.06 * (f - 0.85)) / 0.15;
      const y = y0 + (y1 - y0) * (f * f * 0.55 + f * 0.45);
      return skirtRing(y - down, r0 + (r1 - r0) * bulge + out, 0.94, wave);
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

/** Round top of a sleeve, so the shoulder stays covered when the arm hangs down. */
const sleeveCap = (s: Side, r: number) => rigid(place(new IcosahedronGeometry(r, 1), [sign(s) * 0.163, 1.272, 0]), `arm${s}`);

const seam = (rows: [number, number][], from: number) => rows.map(([y, r]): Ring =>
  y >= from ? { at: v(0, y, 0), rx: r, rz: r * 0.8, bones: torsoWeights(y) } : skirtRing(y, r, 0.86));

/** A long loose dress with sleeves: nightgown and ghost sheet. */
function robe({ hem, hemWidth, loose, cuff, folds, collar, ghostFace }: Extract<Shape, { form: 'gewand' }>): Garment {
  const waist = 0.125 + loose;
  const ripple: Ring['wave'] = (a, _i, y) => 1 + folds * Math.min(1, (WAIST.y - y) / 0.5) * Math.cos(a * 8);
  const down = (f: number): Ring => skirtRing(WAIST.y + (hem - WAIST.y) * f, waist + (hemWidth - waist) * f ** 0.85, 0.86, f ? ripple : undefined);
  const cloth = loft([
    ...seam([[1.352, 0.075], [1.33, 0.125], [1.29, 0.152 + loose / 2], [1.22, 0.152 + loose], [1.12, 0.137 + loose], [1.02, waist]], 0),
    ...[0, 0.12, 0.3, 0.55, 0.8, 1].map(down),
  ], 32, { open: true });
  const sleeve = (s: Side) => arm(s, [[0.12, 0.062], [0.2, 0.062 + loose / 2], [0.36, 0.05 + cuff * 0.2], [0.5, 0.04 + cuff * 0.5], [0.6, 0.03 + cuff * 0.75]], 10, true);
  const meshes: Garment['meshes'] = [{ part: 'main', geometry: merge([cloth, both(sleeve), both(s => sleeveCap(s, 0.068))]) }];
  if (collar) {
    const band = (s: Side) => arm(s, [[0.585, 0.034 + cuff * 0.75], [0.612, 0.042 + cuff * 0.75]], 10, true);
    const button = (y: number) => rigid(place(new IcosahedronGeometry(0.011, 0), [0, y, 0.8 * (0.152 + loose) + 0.004]), 'brust');
    meshes.push({ part: 'trim', geometry: merge([torso([[1.36, 0.076], [1.33, 0.142], [1.3, 0.172]], 12, true), both(band), button(1.2), button(1.24)]) });
  }
  if (ghostFace) {
    const spot = (x: number, y: number, w: number, h: number) =>
      rigid(place(new CylinderGeometry(1, 1, 0.012, 10), [x, y, 0.8 * (0.152 + loose) - Math.abs(x) * 0.18 + 0.004], [w, 1, h], [Math.PI / 2, 0, 0]), 'brust');
    meshes.push({ part: 'fest', geometry: merge([spot(-0.05, 1.235, 0.021, 0.033), spot(0.05, 1.235, 0.021, 0.033), spot(0, 1.165, 0.026, 0.02)]) });
  }
  return { meshes, fixed: '#2a2433', covers: ['top', 'shorts', 'oberarme', 'oberschenkel'], skirt: { rest: Math.atan2(hemWidth - WAIST.r, WAIST.y - hem), length: (WAIST.y - hem) * 1.06 } };
}

const trouserLegs = (loose: number, hem: number) => both(s => leg(s, [
  [0.92, 0.07], [0.86, 0.086 + loose], [0.74, 0.081 + loose], [0.6, 0.07 + loose], [0.53, 0.064 + loose], [0.49, 0.062 + loose], [0.45, 0.062 + loose],
  [0.3, 0.056 + loose], [0.18, 0.05 + loose], [hem, 0.048 + loose]], 9));
const trouserTop = (loose: number, waist: number) => torso(([[0.83, 0.12], [0.86, 0.158], [0.91, 0.16], [0.96, 0.138], [waist, 0.117]] as [number, number][]).map(([y, r]) => [y, r + loose]), 12);

function trousers({ hem, loose }: Extract<Shape, { form: 'hose' }>): Garment {
  const turnUp = (s: Side) => leg(s, [[hem + 0.035, 0.053 + loose], [hem - 0.002, 0.055 + loose]], 9, true);
  const button = rigid(place(new IcosahedronGeometry(0.012, 0), [0, 0.985, 0.8 * (0.12 + loose) + 0.004]), 'huefte');
  return {
    meshes: [{ part: 'main', geometry: merge([trouserTop(loose, 1.0), trouserLegs(loose, hem), both(turnUp)]) }, { part: 'fest', geometry: button }],
    covers: ['shorts', 'oberschenkel', 'schienbeine'],
  };
}

function overalls(): Garment {
  const vest = wider([[0.94, 0.15], ...TORSO.slice(3), [1.3, 0.14], [1.325, 0.125]], 0.026);
  // an opening in front shows the bib
  const open: Ring['wave'] = a => (Math.cos(a) > 0.93 ? 0.8 : 1);
  const jacket = loft(vest.map(([y, r]): Ring => ({ at: v(0, y, 0), rx: r, rz: r * 0.8, bones: torsoWeights(y), wave: open })), 16, { open: true });
  const band = (y: number, r: number) => torso([[y, r + 0.03], [y + 0.026, r + 0.032]], 16, true);
  const bib = rigid(place(new BoxGeometry(0.13, 0.2, 0.02), [0, 1.13, 0.122]), 'brust');
  const brace = (s: Side) => tube([v(sign(s) * 0.05, 1.22, 0.13), v(sign(s) * 0.075, 1.32, 0.1), v(sign(s) * 0.08, 1.345, 0.02)], () => 0.014, p => torsoWeights(p.y), { around: 4, along: 3, flat: 0.5 });
  const buckle = (s: Side) => rigid(place(new IcosahedronGeometry(0.014, 0), [sign(s) * 0.05, 1.215, 0.142]), 'brust');
  return {
    meshes: [
      { part: 'main', geometry: merge([trouserTop(0.014, 1.06), trouserLegs(0.016, 0.1), bib, both(brace)]) },
      { part: 'trim', geometry: jacket },
      { part: 'fest', geometry: merge([band(1.03, 0.112), band(1.15, 0.143), both(buckle)]) },
    ],
    covers: ['top', 'shorts', 'oberschenkel', 'schienbeine'],
  };
}

function shirt({ hem, sleeve, loose }: Extract<Shape, { form: 'shirt' }>): Garment {
  const rows = wider([[hem, 0.157], [0.92, 0.155], [0.97, 0.135], [1.02, 0.12], [1.12, 0.135], [1.2, 0.152], [1.3, 0.149]], loose);
  return {
    meshes: [{ part: 'main', geometry: merge([
      torso([...rows, [1.33, 0.138], [1.352, 0.09]], 12, true),
      both(s => sleeveCap(s, 0.071)),
      both(s => arm(s, [[0.11, 0.06], [0.18, 0.066], [sleeve, 0.062]], 10, true)),
    ]) }],
    covers: ['top'],
  };
}

function shoe({ size: [w, h, l], shaft, sole, crystal, deco }: Extract<Shape, { form: 'schuh' }>): Garment {
  const x = JOINTS.fussL[0] + 0.002;
  const [cy, cz] = [h + (sole ? 0.016 : 0.004), 0.038];
  const foot = (s: Side) => `fuss${s}` as const;
  const main = (s: Side) => [
    rigid(place(new IcosahedronGeometry(1, crystal ? 0 : 1), [sign(s) * x, cy, cz], [w * (crystal ? 1.15 : 1), h, l]), foot(s)),
    ...(shaft ? [leg(s, [[shaft[0], shaft[1]], [shaft[0] * 0.55, shaft[1] * 0.96], [0.06, shaft[1] * 0.9]], 9, true)] : []),
    ...(crystal ? [rigid(place(new CylinderGeometry(0.02, 0.011, 0.05, 6), [sign(s) * x, 0.026, cz - 0.075]), foot(s))] : []),
    ...(deco === 'nebel' ? [[0, 0.07, 0.11], [-0.04, 0.035, 0.09], [0.04, 0.035, 0.09], [-0.045, 0.04, -0.01], [0.045, 0.04, -0.01], [0, 0.05, -0.06], [0, 0.095, 0.03]]
      .map(([px, py, pz]) => rigid(place(new IcosahedronGeometry(0.034, 0), [sign(s) * x + px, py, pz]), foot(s))) : []),
  ];
  const meshes: Garment['meshes'] = [{ part: 'main', geometry: merge([...main('L'), ...main('R')]) }];
  const pair = (part: Part, make: (s: Side) => BufferGeometry[]) => meshes.push({ part, geometry: merge([...make('L'), ...make('R')]) });
  const top = cy + h * 0.86;
  if (sole) pair('trim', s => [rigid(place(new CylinderGeometry(1, 1.03, 0.03, 10), [sign(s) * x, 0.015, cz], [w * 1.06, 1, l * 1.04]), foot(s))]);
  if (deco === 'stern') pair('fest', s => [rigid(place(star(0.032, 0.012), [sign(s) * x, top + 0.012, cz + 0.045], [1, 1, 1], [-0.7, 0, 0]), foot(s))]);
  if (deco === 'schleife') pair('trim', s => [
    ...[-1, 1].map(k => rigid(place(new IcosahedronGeometry(0.02, 0), [sign(s) * x + k * 0.02, top, cz + 0.055], [1.1, 0.7, 0.6], [0, 0, k * 0.4]), foot(s))),
    rigid(place(new IcosahedronGeometry(0.009, 0), [sign(s) * x, top + 0.004, cz + 0.06]), foot(s)),
  ]);
  if (deco === 'streifen') pair('trim', s => [
    rigid(place(new CylinderGeometry(1, 1.02, 0.022, 10), [sign(s) * x, 0.011, cz], [w * 1.05, 1, l * 1.03]), foot(s)),
    ...[0, 1, 2].map(i => rigid(place(new BoxGeometry(w * 1.25, 0.01, 0.014), [sign(s) * x, top + 0.008 - i * 0.004, cz + 0.02 + i * 0.026], [1, 1, 1], [0.25, 0, 0]), foot(s))),
  ]);
  return { meshes, covers: ['fuesse'] };
}

function crown({ around, spikes, height }: Extract<Shape, { form: 'krone' }>): Garment {
  const [r, y] = [0.158, HEAD.centre + 0.172];
  const full = around === 1;
  const start = full ? 0 : Math.PI / 2 - Math.PI * around;
  const at = (i: number) => (full ? (i / spikes) * 2 * Math.PI + Math.PI / 2 : start + ((i + 0.5) / spikes) * 2 * Math.PI * around);
  const band = place(new TorusGeometry(r, 0.013, 4, full ? 18 : 12, 2 * Math.PI * around), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const main = [band];
  const gems: BufferGeometry[] = [];
  for (let i = 0; i < spikes; i++) {
    const a = at(i);
    // highest in front
    const tall = height * (full ? 0.72 + 0.28 * Math.max(0, Math.sin(a)) : 1 - 0.55 * Math.abs((2 * (i + 0.5)) / spikes - 1));
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    main.push(place(new ConeGeometry(0.02, tall, 4), [x, tall / 2, z]));
    gems.push(place(new OctahedronGeometry(0.014), [x, tall + 0.006, z]));
  }
  // sits a little tilted on the hair
  const seat = (gs: BufferGeometry[]) => rigid(place(merge(gs.map(g => (g.index ? g.toNonIndexed() : g))), [0, y, 0.036], [1, 1, 1], [-0.1, 0, 0]), 'kopf');
  return { meshes: [{ part: 'main', geometry: seat(main) }, { part: 'trim', geometry: seat(gems) }], covers: [] };
}

function hood(): Garment {
  // a shell around the head, open in front of the face, running to a point behind
  const shell = place(new SphereGeometry(0.225, 14, 9, 0, 2 * Math.PI, 0.92, Math.PI - 0.92), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const p = shell.attributes.position;
  const tip = v(0, 0.75, -0.66).normalize();
  for (let i = 0; i < p.count; i++) {
    const d = v(p.getX(i), p.getY(i), p.getZ(i));
    const pull = Math.max(0, d.clone().normalize().dot(tip)) ** 6;
    d.addScaledVector(tip, 0.13 * pull);
    p.setXYZ(i, d.x, d.y, d.z);
  }
  const cape = loft([[1.44, 0.12], [1.38, 0.13], [1.33, 0.172], [1.27, 0.205], [1.2, 0.222]].map(([y, r], j): Ring => ({
    at: v(0, y, 0), rx: r, rz: r * 0.88, bones: torsoWeights(y), wave: j === 4 ? (_a, i) => 1 + (i % 2 ? 0.05 : -0.05) : undefined })), 16, { open: true });
  return { meshes: [{ part: 'main', geometry: merge([rigid(place(shell, [0, HEAD.centre + 0.005, -0.005]), 'kopf'), cape]) }], covers: [] };
}

function helmet(): Garment {
  const y = HEAD.centre + 0.05;
  const dome = place(new SphereGeometry(0.212, 14, 5, 0, 2 * Math.PI, 0, Math.PI / 2), [0, y, 0], [1, 0.92, 1.04]);
  const brim = place(new CylinderGeometry(0.222, 0.232, 0.018, 16), [0, y, 0.03], [1, 1, 1.1]);
  const ridge = (x: number) => place(new TorusGeometry(0.212, 0.011, 4, 10, Math.PI), [x, y, 0], [1.04, 0.94, 1], [0, Math.PI / 2, 0]);
  const lamp = place(new CylinderGeometry(0.03, 0.036, 0.03, 8), [0, y + 0.075, 0.214], [1, 1, 1], [Math.PI / 2 - 0.35, 0, 0]);
  return {
    meshes: [
      { part: 'main', geometry: merge([dome, brim, ridge(0), ridge(-0.06), ridge(0.06)].map(g => rigid(g, 'kopf'))) },
      { part: 'fest', geometry: rigid(lamp, 'kopf') },
    ],
    covers: [],
  };
}

/** Hand items are built upright around the grip. */
const [GX, GY, GZ] = JOINTS.griff;
const held = (gs: BufferGeometry[]) => rigid(place(merge(gs.map(g => (g.index ? g.toNonIndexed() : g))), [GX, GY, GZ]), 'griff');

function sceptre(): Garment {
  const claw = [0, 1, 2, 3].map(i => {
    const a = (i / 4) * 2 * Math.PI;
    return place(new ConeGeometry(0.011, 0.075, 4), [Math.cos(a) * 0.034, 0.37, Math.sin(a) * 0.034]);
  });
  return {
    meshes: [
      { part: 'main', geometry: held([
        place(new CylinderGeometry(0.0125, 0.0125, 0.52, 6), [0, 0.07, 0]),
        place(new CylinderGeometry(0.036, 0.018, 0.04, 8), [0, 0.335, 0]),
        place(new IcosahedronGeometry(0.024, 0), [0, -0.2, 0]),
        ...claw,
      ]) },
      { part: 'trim', geometry: held([place(new IcosahedronGeometry(0.047, 0), [0, 0.405, 0])]) },
    ],
    covers: [],
  };
}

function chain(): Garment {
  const link = (i: number) => place(new TorusGeometry(0.026, 0.0085, 4, 7), [Math.sin(i * 1.3) * 0.006, 0.02 - i * 0.043, 0], [0.8, 1.15, 1], [0, (i % 2) * (Math.PI / 2), 0]);
  return {
    meshes: [{ part: 'main', geometry: held([
      ...[0, 1, 2, 3, 4, 5, 6].map(link),
      place(new IcosahedronGeometry(0.055, 1), [0, -0.33, 0]),
    ]) }],
    covers: [],
  };
}

function toolBelt(): Garment {
  const r = 0.158;
  const pouch = (s: Side) => rigid(place(new BoxGeometry(0.075, 0.085, 0.045), [sign(s) * (r - 0.004), 0.985, 0.045], [1, 1, 1], [0, sign(s) * 1.1, 0]), 'huefte');
  const buckle = rigid(place(new BoxGeometry(0.05, 0.05, 0.014), [0, 1.02, r * 0.8 + 0.004]), 'huefte');
  const hammer = [
    place(new CylinderGeometry(0.009, 0.009, 0.12, 5), [r + 0.012, 1.02, 0.05]),
    place(new BoxGeometry(0.024, 0.026, 0.075), [r + 0.012, 1.085, 0.05]),
  ];
  const spanner = [
    place(new CylinderGeometry(0.008, 0.008, 0.11, 5), [-r - 0.01, 1.02, 0.045]),
    place(new TorusGeometry(0.019, 0.007, 4, 6, Math.PI * 1.5), [-r - 0.01, 1.09, 0.045], [1, 1, 1], [0, Math.PI / 2, 0]),
  ];
  return {
    meshes: [
      { part: 'main', geometry: merge([
        loft([[1.0, r], [1.04, r]].map(([y, q]): Ring => ({ at: v(0, y, 0), rx: q, rz: q * 0.82, bones: [['huefte', 1]] })), 14, { open: true }),
        both(pouch),
      ]) },
      { part: 'trim', geometry: merge([...hammer, ...spanner].map(g => rigid(g, 'huefte'))) },
      { part: 'fest', geometry: buckle },
    ],
    covers: [],
  };
}

export function buildGarment(shape: Shape): Garment {
  switch (shape.form) {
    case 'ballkleid': return ballgown();
    case 'gewand': return robe(shape);
    case 'latzhose': return overalls();
    case 'shirt': return shirt(shape);
    case 'hose': return trousers(shape);
    case 'schuh': return shoe(shape);
    case 'krone': return crown(shape);
    case 'kapuze': return hood();
    case 'helm': return helmet();
    case 'zepter': return sceptre();
    case 'rasselkette': return chain();
    case 'werkzeugguertel': return toolBelt();
  }
}
