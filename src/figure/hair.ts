import { type BufferGeometry, IcosahedronGeometry, Vector3 } from 'three';
import { merge, onSkull, place, smooth } from './body';
import { rigid, tube, type Weights } from './loft';

export type HairId =
  | 'lange-wellen' | 'glatt-und-lang' | 'bob' | 'pixie' | 'pferdeschwanz'
  | 'zwei-zoepfe' | 'dutt' | 'locken' | 'afro' | 'flechtzopf';

/** What is on her head: nothing, a crown that presses the hair down on top, a hat with hair below the brim, or a hood around it all. */
export type HairFit = 'frei' | 'krone' | 'hut' | 'kapuze';

/** Points are measured from the base of the skull, as in the reference figure. */
type P = [number, number, number];

/** Hair moves with the head and turns to following the chest where it lies on the shoulders. */
function hairWeights({ y }: Vector3): Weights {
  const k = smooth(1.42, 1.22, y);
  return k > 0 ? [['kopf', 1 - k], ['brust', k]] : [['kopf', 1]];
}

const inWorld = ([x, y, z]: P) => new Vector3(x * 1.05, 1.42 + y * 1.05, z * 1.05 + 0.01);

function lock(points: P[], radius: number, flat: number): BufferGeometry {
  const thick = (v: number) => radius * 1.05 * Math.sin(Math.min(1, v * 0.88 + 0.12) * Math.PI) ** 0.6 * (1 - 0.25 * v) + 0.0005;
  return tube(points.map(inWorld), thick, hairWeights, { flat });
}

/** A corkscrew hanging down along the points. */
function curl(points: P[], turns = 3, wide = 0.022): BufferGeometry {
  const n = turns * 5;
  const spiral = Array.from({ length: n + 1 }, (_, i) => {
    const at = (i / n) * (points.length - 1);
    const j = Math.min(points.length - 2, Math.floor(at));
    const a = (i / 5) * 2 * Math.PI;
    const p = points[j].map((c, k) => c + (points[j + 1][k] - c) * (at - j));
    return inWorld([p[0] + Math.cos(a) * wide, p[1], p[2] + Math.sin(a) * wide]);
  });
  return tube(spiral, v => 0.021 * Math.sin(Math.min(1, v * 0.85 + 0.15) * Math.PI) ** 0.4 + 0.001, hairWeights, { around: 4, along: n });
}

/** Three strands, shown as links that lie across each other. */
function braid(points: P[], radius: number): BufferGeometry {
  const n = 9;
  const at = (i: number): P => {
    const f = (Math.min(i, n) / n) * (points.length - 1);
    const j = Math.min(points.length - 2, Math.floor(f));
    return points[j].map((c, k) => c + (points[j + 1][k] - c) * (f - j)) as P;
  };
  return merge(Array.from({ length: n - 1 }, (_, i) => {
    const side = (i % 2 ? 1 : -1) * radius * 0.55;
    const [[x0, y0, z0], [x1, y1, z1]] = [at(i), at(i + 1.9)];
    return lock([[x0 + side, y0, z0], [(x0 + x1) / 2 + side * 0.6, (y0 + y1) / 2, (z0 + z1) / 2 + 0.004], [x1 - side, y1, z1]], radius * (1 - 0.04 * i), 0.8);
  }));
}

const ball = ([x, y, z]: P, r: number, scale: P = [1, 1, 1]) => {
  const p = inWorld([x, y, z]);
  return rigid(place(new IcosahedronGeometry(r, 1), [p.x, p.y, p.z], scale), 'kopf');
};

/** `thick`: how far the hair stands off the head, `top`: on top of it. */
function cap(thick: number, top = thick): BufferGeometry {
  // thick on top and behind, sunk into the skull where the face is
  return rigid(onSkull(new IcosahedronGeometry(1, 3), d => {
    const edge = Math.hypot(d.x / 0.88, (d.y + 0.42) / 0.9) + (d.z < 0.12 ? (0.12 - d.z) * 2 : 0);
    return 0.86 + (thick + (top - thick) * smooth(0.35, 0.75, d.y)) * smooth(0.9, 1.12, edge);
  }), 'kopf');
}

const sides = (k: number, points: P[]): P[] => points.map(([x, y, z]) => [k * x, y, z]);
const both = (points: P[], radius: number, flat = 0.8) => [-1, 1].map(k => lock(sides(k, points), radius, flat));
const across = [0, 1, 2, 3, 4, 5, 6].map(i => (i - 3) * 0.055);

const SWEPT = () => [
  lock([[0.045, 0.345, 0.07], [-0.03, 0.315, 0.155], [-0.115, 0.255, 0.158], [-0.178, 0.15, 0.105]], 0.05, 0.6),
  lock([[0.03, 0.345, 0.07], [0.09, 0.315, 0.14], [0.145, 0.25, 0.135], [0.18, 0.14, 0.095]], 0.045, 0.6),
  lock([[0.03, 0.34, 0.05], [-0.09, 0.31, 0.09], [-0.165, 0.21, 0.075], [-0.19, 0.09, 0.05]], 0.045, 0.6),
  lock([[0.03, 0.34, 0.04], [0.11, 0.305, 0.07], [0.172, 0.2, 0.065], [0.19, 0.09, 0.045]], 0.042, 0.6),
];
const PARTED = () => [
  ...both([[0.005, 0.345, 0.08], [0.07, 0.32, 0.14], [0.14, 0.24, 0.135], [0.18, 0.12, 0.09]], 0.045, 0.55),
  ...both([[0.005, 0.345, 0.03], [0.1, 0.315, 0.07], [0.175, 0.2, 0.06], [0.185, 0.08, 0.04]], 0.045, 0.6),
];
/** combed back from the forehead */
const COMBED = () => [-0.12, -0.075, -0.03, 0.02, 0.065, 0.11].map(x =>
  lock([[x, 0.272 - x * x * 3.2, 0.142 - x * x * 2.4], [x * 1.05, 0.325 - x * x * 3.5, 0.08], [x * 0.9, 0.345 - x * x * 3, -0.02], [x * 0.4, 0.3, -0.15]], 0.034, 0.5));

// ---- under a hat or hood, where the hair may only show below the brim
const longUnderHat = () => [
  ...both([[0.13, 0.1, 0.03], [0.165, 0.0, 0.05], [0.17, -0.1, 0.1], [0.155, -0.25, 0.16]], 0.045),
  ...across.map((x, i) => {
    const w = i % 2 ? 0.015 : -0.015;
    return lock([[x * 0.9, 0.1, -0.13], [x * 1.05 + w, -0.05, -0.16], [x * 1.25 - w, -0.2, -0.2], [x * 1.3, -0.36, -0.18]], 0.05, 0.8);
  }),
];
const bobUnderHat = () => [
  ...both([[0.13, 0.12, 0.02], [0.15, 0.04, 0.04], [0.135, -0.04, 0.06]], 0.036),
  ...across.map(x => lock([[x * 0.9, 0.1, -0.12], [x, 0.02, -0.135], [x * 0.9, -0.05, -0.11]], 0.042, 0.8)),
];
const shortUnderHat = () => across.map(x => lock([[x * 0.8, 0.12, -0.12], [x * 0.85, 0.06, -0.125], [x * 0.8, 0.02, -0.105]], 0.03, 0.7));

const SHOULDER_BRAID: P[] = [[0.1, 0.05, -0.12], [0.175, -0.03, -0.03], [0.175, -0.1, 0.09], [0.15, -0.2, 0.155], [0.145, -0.38, 0.15]];

interface Style { id: HairId; name: string; thick: number; open: (crowned: boolean) => BufferGeometry[]; underHat: () => BufferGeometry[] }

export const HAIR: Style[] = [
  { id: 'lange-wellen', name: 'Lange Wellen', thick: 0.27, underHat: longUnderHat, open: () => [
    ...SWEPT(),
    ...both([[0.15, 0.2, 0.02], [0.205, 0.08, 0.03], [0.185, -0.03, 0.06], [0.2, -0.13, 0.1], [0.16, -0.25, 0.15]], 0.05),
    ...both([[0.14, 0.22, -0.04], [0.22, 0.06, -0.03], [0.2, -0.06, -0.04], [0.21, -0.17, -0.12], [0.17, -0.3, -0.16]], 0.055),
    ...across.map((x, i) => {
      const w = i % 2 ? 0.02 : -0.02;
      return lock([[x * 0.8, 0.26, -0.1], [x * 1.1, 0.1, -0.17], [x * 1.25 + w, -0.08, -0.17], [x * 1.35 - w, -0.22, -0.19], [x * 1.3, -0.36, -0.17]], 0.06, 0.8);
    }),
  ] },
  { id: 'glatt-und-lang', name: 'Glatt & lang', thick: 0.24, underHat: longUnderHat, open: () => [
    ...PARTED(),
    ...both([[0.15, 0.24, 0.02], [0.192, 0.1, 0.04], [0.182, -0.04, 0.07], [0.165, -0.18, 0.13], [0.15, -0.36, 0.16]], 0.044, 0.7),
    ...both([[0.14, 0.24, -0.04], [0.195, 0.08, -0.03], [0.185, -0.08, -0.07], [0.18, -0.24, -0.15], [0.17, -0.46, -0.16]], 0.05, 0.7),
    ...across.map(x => lock([[x * 0.8, 0.28, -0.1], [x * 1.05, 0.1, -0.17], [x * 1.1, -0.1, -0.17], [x * 1.15, -0.28, -0.185], [x * 1.15, -0.48, -0.17]], 0.052, 0.7)),
  ] },
  { id: 'bob', name: 'Bob', thick: 0.27, underHat: bobUnderHat, open: () => [
    ...SWEPT(),
    ...both([[0.14, 0.24, 0.03], [0.2, 0.12, 0.05], [0.19, 0.02, 0.07], [0.145, -0.04, 0.09]], 0.055),
    ...both([[0.13, 0.24, -0.05], [0.21, 0.1, -0.04], [0.19, 0.0, -0.04], [0.14, -0.05, -0.03]], 0.06),
    ...across.map(x => lock([[x * 0.8, 0.26, -0.1], [x * 1.1, 0.12, -0.18], [x * 1.1, 0.02, -0.17], [x * 0.95, -0.05, -0.12]], 0.06, 0.8)),
  ] },
  { id: 'pixie', name: 'Pixie', thick: 0.21, underHat: shortUnderHat, open: crowned => [
    lock([[0.09, 0.335, 0.05], [0.02, 0.325, 0.14], [-0.08, 0.27, 0.158], [-0.155, 0.2, 0.115]], 0.055, 0.55),
    lock([[0.1, 0.33, 0.02], [0.0, 0.345, 0.1], [-0.11, 0.3, 0.11], [-0.18, 0.18, 0.07]], 0.05, 0.6),
    lock([[0.07, 0.335, 0.06], [0.12, 0.3, 0.11], [0.16, 0.23, 0.1], [0.175, 0.16, 0.07]], 0.036, 0.6),
    ...both([[0.15, 0.24, 0.03], [0.185, 0.17, 0.045], [0.178, 0.09, 0.05]], 0.032, 0.6),
    ...both([[0.12, 0.3, -0.05], [0.185, 0.2, -0.04], [0.17, 0.09, -0.04]], 0.045, 0.7),
    ...across.map((x, i) => lock([[x * 0.6, crowned ? 0.3 : 0.35, i % 2 ? -0.02 : 0], [x * 0.95, crowned ? 0.23 : 0.27, crowned ? -0.13 : -0.14], [x * 0.95, 0.12, -0.165], [x * 0.75, 0.03, -0.12]], 0.044, 0.7)),
  ] },
  { id: 'pferdeschwanz', name: 'Pferdeschwanz', thick: 0.2, open: () => [
    ...COMBED(),
    ball([0, 0.31, -0.19], 0.042),
    ...[-0.05, -0.02, 0.015, 0.05].map((x, i) =>
      lock([[x * 0.3, 0.31, -0.19], [x, 0.29, -0.29], [x * 1.5, 0.12, -0.33 + (i % 2) * 0.03], [x * 1.4, -0.06, -0.29], [x * 0.7, -0.22, -0.25]], 0.052, 0.85)),
  ], underHat: () => [
    ...shortUnderHat(),
    ...[-0.03, 0, 0.03].map(x => lock([[x * 0.4, 0.07, -0.14], [x, -0.02, -0.2], [x * 1.3, -0.18, -0.22], [x * 0.8, -0.34, -0.19]], 0.042, 0.85)),
  ] },
  { id: 'zwei-zoepfe', name: 'Zwei Zöpfe', thick: 0.21, open: () => [
    ...PARTED(),
    ...[-1, 1].flatMap(k => [
      ball([k * 0.2, 0.2, -0.05], 0.034),
      ...[-0.03, 0, 0.03].map(z => lock(sides(k, [[0.2, 0.2, -0.05], [0.265, 0.17, -0.05 + z], [0.295, 0.03, -0.03 + z * 1.4], [0.27, -0.1, 0.0 + z], [0.24, -0.2, 0.04 + z * 0.5]]), 0.044, 0.85)),
    ]),
  ], underHat: () => [
    ...shortUnderHat(),
    ...[-1, 1].flatMap(k => [-0.02, 0.02].map(z =>
      lock(sides(k, [[0.13, 0.07, -0.04], [0.19, -0.0, 0.0 + z], [0.2, -0.1, 0.07 + z], [0.165, -0.26, 0.15 + z * 0.4]]), 0.038, 0.85))),
  ] },
  { id: 'dutt', name: 'Dutt', thick: 0.2, underHat: shortUnderHat, open: () => [
    ...COMBED(),
    ball([0, 0.4, -0.07], 0.085, [1, 0.82, 1]),
    ...[0, 1, 2].map(i => {
      const a = (i / 3) * 2 * Math.PI;
      const round = (b: number, y: number): P => [Math.cos(a + b) * 0.083, y, -0.07 + Math.sin(a + b) * 0.083];
      return lock([round(0, 0.355), round(0.9, 0.38), round(1.8, 0.41), round(2.7, 0.44)], 0.032, 0.8);
    }),
  ] },
  { id: 'locken', name: 'Locken', thick: 0.26, open: () => [
    ...SWEPT().slice(0, 2),
    ...[-1, 1].flatMap(k => [
      curl(sides(k, [[0.17, 0.27, 0.06], [0.215, 0.12, 0.07], [0.2, -0.02, 0.09], [0.185, -0.14, 0.13]])),
      curl(sides(k, [[0.17, 0.28, 0.0], [0.23, 0.1, 0.0], [0.225, -0.1, 0.0], [0.23, -0.2, 0.02]])),
      curl(sides(k, [[0.15, 0.29, -0.07], [0.22, 0.12, -0.08], [0.23, -0.06, -0.12], [0.22, -0.2, -0.15]])),
    ]),
    ...across.flatMap((x, i) => [
      curl([[x * 0.8, 0.27, -0.14], [x * 1.2, 0.1, -0.2], [x * 1.3, -0.08, -0.2], [x * 1.35, (i % 2 ? -0.22 : -0.27), -0.2]]),
      lock([[x * 0.8, 0.26, -0.1], [x * 1.1, 0.12, -0.17], [x * 1.15, -0.02, -0.16], [x * 1.1, -0.14, -0.16]], 0.05, 0.8),
    ]),
  ], underHat: () => [
    ...[-1, 1].flatMap(k => [
      curl(sides(k, [[0.15, 0.09, 0.03], [0.18, 0, 0.07], [0.175, -0.14, 0.13]]), 2),
      curl(sides(k, [[0.15, 0.09, -0.05], [0.2, -0.02, -0.06], [0.22, -0.18, -0.13]]), 2),
    ]),
    ...across.map(x => curl([[x * 0.9, 0.09, -0.14], [x * 1.2, -0.06, -0.17], [x * 1.35, -0.24, -0.2]], 2)),
  ] },
  { id: 'afro', name: 'Afro', thick: 0.75, open: crowned => {
    // small bumps all around, but none towards the face
    const bumps: BufferGeometry[] = [];
    for (let i = 0; i < 46; i++) {
      const y = 1 - (i / 45) * 1.35;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = i * 2.4;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      if ((z > 0.3 && y < 0.72) || (crowned && y > 0.35)) continue;
      bumps.push(ball([x * 0.225, 0.165 + y * 0.225, -0.025 + z * 0.205], 0.07));
    }
    return bumps;
  }, underHat: () => [
    ...[-1, 1].flatMap(k => [ball([k * 0.175, 0.09, 0.0], 0.06), ball([k * 0.165, 0.07, -0.08], 0.065), ball([k * 0.17, 0.02, -0.03], 0.055)]),
    ...[-0.09, 0, 0.09].flatMap(x => [ball([x, 0.07, -0.16], 0.065), ball([x * 1.2, 0.0, -0.14], 0.055)]),
  ] },
  { id: 'flechtzopf', name: 'Flechtzopf', thick: 0.21, open: () => [
    ...PARTED(),
    ...across.map(x => lock([[x * 0.8, 0.28, -0.1], [x * 1.05, 0.14, -0.165], [x * 0.7 + 0.03, 0.05, -0.15], [0.08, 0.03, -0.13]], 0.046, 0.7)),
    braid(SHOULDER_BRAID, 0.042),
  ], underHat: () => [...shortUnderHat(), braid(SHOULDER_BRAID, 0.04)] },
];

export function buildHair(id: HairId, fit: HairFit): BufferGeometry {
  const style = HAIR.find(h => h.id === id)!;
  if (fit === 'kapuze') return cap(0.19); // the rest is tucked in
  if (fit === 'hut') return merge([cap(0.19), ...style.underHat()]);
  const crowned = fit === 'krone';
  return merge([cap(style.thick, crowned ? Math.min(0.27, style.thick) : undefined), ...style.open(crowned)]);
}
