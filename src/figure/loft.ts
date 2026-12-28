import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Uint16BufferAttribute, type Vector3 } from 'three';
import { BONES, type BoneName } from './skeleton';

export type Weights = [BoneName, number][];

/** One cross-section of a tube-like shape. Up to 4 bones, weights sum to 1. */
export interface Ring {
  at: Vector3;
  rx: number;
  rz: number;
  /** may depend on the direction around the ring, 0 = front, towards +x */
  bones: Weights | ((angle: number) => Weights);
  /** stretches the ring by direction, for ruffles and folds */
  wave?: (angle: number, i: number, y: number) => number;
}

const boneIndex = new Map(BONES.map((b, i) => [b, i]));

function pushSkin(weights: Weights, index: number[], weight: number[]) {
  for (let k = 0; k < 4; k++) {
    index.push(weights[k] ? boneIndex.get(weights[k][0])! : 0);
    weight.push(weights[k]?.[1] ?? 0);
  }
}

function geometry(position: number[], skinIndex: number[], skinWeight: number[], triangles: number[]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('skinIndex', new Uint16BufferAttribute(skinIndex, 4));
  g.setAttribute('skinWeight', new Float32BufferAttribute(skinWeight, 4));
  g.setIndex(triangles);
  return g;
}

/** Skin over a row of rings. `axis` is the direction the rings are stacked in; for 'x', rx is the height. */
export function loft(rings: Ring[], segments: number, { axis = 'y', open = false }: { axis?: 'x' | 'y'; open?: boolean } = {}): BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  const weight: number[] = [];
  const triangles: number[] = [];
  for (const { at, rx, rz, bones, wave } of rings) {
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * 2 * Math.PI;
      const f = wave?.(a, i, at.y) ?? 1;
      const [u, v] = [Math.sin(a) * rx * f, Math.cos(a) * rz * f];
      position.push(...(axis === 'y' ? [at.x + u, at.y, at.z + v] : [at.x, at.y + u, at.z + v]));
      pushSkin(typeof bones === 'function' ? bones(a) : bones, index, weight);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < segments; i++) {
      const [a, b] = [r * segments + i, r * segments + ((i + 1) % segments)];
      triangles.push(a, a + segments, b, b, a + segments, b + segments);
    }
  }
  if (!open) {
    for (const r of [0, rings.length - 1]) {
      const { at, bones } = rings[r];
      const centre = position.length / 3;
      position.push(at.x, at.y, at.z);
      pushSkin(typeof bones === 'function' ? bones(0) : bones, index, weight);
      for (let i = 0; i < segments; i++) triangles.push(centre, r * segments + i, r * segments + ((i + 1) % segments));
    }
  }
  return geometry(position, index, weight, triangles);
}

/** Binds a geometry, placed in rest pose, to one bone. */
export function rigid(source: BufferGeometry, bone: BoneName): BufferGeometry {
  const p = source.attributes.position;
  const position: number[] = [];
  const index: number[] = [];
  const weight: number[] = [];
  for (let i = 0; i < p.count; i++) {
    position.push(p.getX(i), p.getY(i), p.getZ(i));
    pushSkin([[bone, 1]], index, weight);
  }
  return geometry(position, index, weight, source.index ? [...source.index.array] : [...Array(p.count).keys()]);
}

/** A tube along a curve, for locks of hair, straps and ribbons. `flat` squeezes it. */
export function tube(points: Vector3[], radius: (v: number) => number, bones: (p: Vector3) => Weights, { around = 5, along = 6, flat = 1 } = {}): BufferGeometry {
  const curve = new CatmullRomCurve3(points);
  const { normals, binormals } = curve.computeFrenetFrames(along, false);
  const position: number[] = [];
  const index: number[] = [];
  const weight: number[] = [];
  const triangles: number[] = [];
  for (let j = 0; j <= along; j++) {
    const centre = curve.getPointAt(j / along);
    const w = bones(centre);
    const r = radius(j / along);
    for (let i = 0; i < around; i++) {
      const a = (i / around) * 2 * Math.PI;
      const p = centre.clone().addScaledVector(normals[j], Math.cos(a) * r).addScaledVector(binormals[j], Math.sin(a) * r * flat);
      position.push(p.x, p.y, p.z);
      pushSkin(w, index, weight);
      if (j < along) {
        const [k, l] = [j * around + i, j * around + ((i + 1) % around)];
        triangles.push(k, k + around, l, l, k + around, l + around);
      }
    }
  }
  return geometry(position, index, weight, triangles);
}
