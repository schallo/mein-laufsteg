import { type BufferGeometry, IcosahedronGeometry, Vector3 } from 'three';
import { merge, onSkull, smooth } from './body';
import { rigid, tube, type Weights } from './loft';

export type HairId = 'lange-wellen' | 'bob';
export const HAIR: { id: HairId; name: string }[] = [
  { id: 'lange-wellen', name: 'Lange Wellen' },
  { id: 'bob', name: 'Bob' },
];

/** Points are measured from the base of the skull, as in the reference figure. */
type P = [number, number, number];

/** Hair moves with the head and turns to following the chest where it lies on the shoulders. */
function hairWeights({ y }: Vector3): Weights {
  const k = smooth(1.42, 1.22, y);
  return k > 0 ? [['kopf', 1 - k], ['brust', k]] : [['kopf', 1]];
}

function lock(points: P[], radius: number, flat: number): BufferGeometry {
  const curve = points.map(([x, y, z]) => new Vector3(x * 1.05, 1.42 + y * 1.05, z * 1.05 + 0.01));
  const thick = (v: number) => radius * 1.05 * Math.sin(Math.min(1, v * 0.88 + 0.12) * Math.PI) ** 0.6 * (1 - 0.25 * v) + 0.0005;
  return tube(curve, thick, hairWeights, { flat });
}

function cap(flat: boolean): BufferGeometry {
  // thick on top and behind, sunk into the skull where the face is
  return rigid(onSkull(new IcosahedronGeometry(1, 3), d => {
    const edge = Math.hypot(d.x / 0.88, (d.y + 0.42) / 0.9) + (d.z < 0.12 ? (0.12 - d.z) * 2 : 0);
    return 0.86 + (flat ? 0.19 : 0.27) * smooth(0.9, 1.12, edge);
  }), 'kopf');
}

const sides = (k: number, points: P[]): P[] => points.map(([x, y, z]) => [k * x, y, z]);

/** `flat`: lies close to the head, for hats. */
export function buildHair(id: HairId, flat: boolean): BufferGeometry {
  const fringe = flat ? [] : [
    lock([[0.045, 0.345, 0.07], [-0.03, 0.315, 0.155], [-0.115, 0.255, 0.158], [-0.178, 0.15, 0.105]], 0.05, 0.6),
    lock([[0.03, 0.345, 0.07], [0.09, 0.315, 0.14], [0.145, 0.25, 0.135], [0.18, 0.14, 0.095]], 0.045, 0.6),
    lock([[0.03, 0.34, 0.05], [-0.09, 0.31, 0.09], [-0.165, 0.21, 0.075], [-0.19, 0.09, 0.05]], 0.045, 0.6),
    lock([[0.03, 0.34, 0.04], [0.11, 0.305, 0.07], [0.172, 0.2, 0.065], [0.19, 0.09, 0.045]], 0.042, 0.6),
  ];
  const back = [0, 1, 2, 3, 4, 5, 6].map(i => (i - 3) * 0.055);
  const long = id === 'lange-wellen';
  // under a hat or hood long hair only starts at the neck
  const underHat = () => [
    ...[-1, 1].map(k => lock(sides(k, [[0.13, 0.1, 0.03], [0.165, 0.0, 0.05], [0.17, -0.1, 0.1], [0.155, -0.25, 0.16]]), 0.045, 0.8)),
    ...back.map((x, i) => {
      const w = i % 2 ? 0.015 : -0.015;
      return lock([[x * 0.9, 0.1, -0.13], [x * 1.05 + w, -0.05, -0.16], [x * 1.25 - w, -0.2, -0.2], [x * 1.3, -0.36, -0.18]], 0.05, 0.8);
    }),
  ];
  const bobUnderHat = () => [
    ...[-1, 1].map(k => lock(sides(k, [[0.13, 0.12, 0.02], [0.15, 0.04, 0.04], [0.135, -0.04, 0.06]]), 0.036, 0.8)),
    ...back.map(x => lock([[x * 0.9, 0.1, -0.12], [x, 0.02, -0.135], [x * 0.9, -0.05, -0.11]], 0.042, 0.8)),
  ];
  const locks = flat ? (long ? underHat() : bobUnderHat()) : long
    ? [
      ...[-1, 1].flatMap(k => [
        lock(sides(k, [[0.15, 0.2, 0.02], [0.205, 0.08, 0.03], [0.185, -0.03, 0.06], [0.2, -0.13, 0.1], [0.16, -0.25, 0.15]]), 0.05, 0.8),
        lock(sides(k, [[0.14, 0.22, -0.04], [0.22, 0.06, -0.03], [0.2, -0.06, -0.04], [0.21, -0.17, -0.12], [0.17, -0.3, -0.16]]), 0.055, 0.8),
      ]),
      ...back.map((x, i) => {
        const w = i % 2 ? 0.02 : -0.02;
        return lock([[x * 0.8, 0.26, -0.1], [x * 1.1, 0.1, -0.17], [x * 1.25 + w, -0.08, -0.17], [x * 1.35 - w, -0.22, -0.19], [x * 1.3, -0.36, -0.17]], 0.06, 0.8);
      }),
    ]
    : [
      ...[-1, 1].flatMap(k => [
        lock(sides(k, [[0.14, 0.24, 0.03], [0.2, 0.12, 0.05], [0.19, 0.02, 0.07], [0.145, -0.04, 0.09]]), 0.055, 0.8),
        lock(sides(k, [[0.13, 0.24, -0.05], [0.21, 0.1, -0.04], [0.19, 0.0, -0.04], [0.14, -0.05, -0.03]]), 0.06, 0.8),
      ]),
      ...back.map(x => lock([[x * 0.8, 0.26, -0.1], [x * 1.1, 0.12, -0.18], [x * 1.1, 0.02, -0.17], [x * 0.95, -0.05, -0.12]], 0.06, 0.8)),
    ];
  return merge([cap(flat), ...fringe, ...locks]);
}
