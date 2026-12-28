import { Bone, Skeleton } from 'three';

export const BONES = [
  'huefte', 'bauch', 'brust', 'hals', 'kopf',
  'armL', 'unterarmL', 'handL', 'armR', 'unterarmR', 'handR',
  'beinL', 'schienL', 'fussL', 'beinR', 'schienR', 'fussR',
  'rock0', 'rock1', 'rock2', 'rock3', 'rock4', 'rock5', 'rock6', 'rock7',
  'griff', // holds the item in her left hand
] as const;
export type BoneName = typeof BONES[number];

export type Side = 'L' | 'R';
export const SIDES: Side[] = ['L', 'R'];
export const sign = (side: Side) => (side === 'L' ? 1 : -1);

type Point = [number, number, number];
export const WAIST = { y: 0.98, r: 0.1 };
const skirtJoint = (i: number): Point => {
  const a = (i / 8) * 2 * Math.PI;
  return [Math.sin(a) * WAIST.r, WAIST.y, Math.cos(a) * WAIST.r];
};

/** Rest pose in metres: arms straight out, facing +z, so L is +x. Measured from the reference figure. */
export const JOINTS: Record<BoneName, Point> = {
  huefte: [0, 0.93, 0], bauch: [0, 1.0, 0], brust: [0, 1.18, 0], hals: [0, 1.34, 0], kopf: [0, 1.42, 0],
  armL: [0.17, 1.275, 0], unterarmL: [0.41, 1.275, 0], handL: [0.63, 1.275, 0],
  armR: [-0.17, 1.275, 0], unterarmR: [-0.41, 1.275, 0], handR: [-0.63, 1.275, 0],
  beinL: [0.08, 0.9, 0], schienL: [0.08, 0.49, 0], fussL: [0.08, 0.09, 0],
  beinR: [-0.08, 0.9, 0], schienR: [-0.08, 0.49, 0], fussR: [-0.08, 0.09, 0],
  rock0: skirtJoint(0), rock1: skirtJoint(1), rock2: skirtJoint(2), rock3: skirtJoint(3),
  rock4: skirtJoint(4), rock5: skirtJoint(5), rock6: skirtJoint(6), rock7: skirtJoint(7),
  griff: [0.67, 1.275, 0.01],
};

function parentOf(name: BoneName): BoneName | undefined {
  if (name === 'huefte') return undefined;
  if (name.startsWith('rock')) return 'huefte';
  if (name === 'griff') return 'handL';
  const side = name.slice(-1);
  const chain: Partial<Record<BoneName, BoneName>> = {
    bauch: 'huefte', brust: 'bauch', hals: 'brust', kopf: 'hals',
    [`arm${side}`]: 'brust', [`unterarm${side}`]: `arm${side}`, [`hand${side}`]: `unterarm${side}`,
    [`bein${side}`]: 'huefte', [`schien${side}`]: `bein${side}`, [`fuss${side}`]: `schien${side}`,
  };
  return chain[name];
}

export function buildSkeleton(): { root: Bone; skeleton: Skeleton; bone: Record<BoneName, Bone> } {
  const bone = {} as Record<BoneName, Bone>;
  for (const name of BONES) {
    const b = new Bone();
    b.name = name;
    const [x, y, z] = JOINTS[name];
    const parent = parentOf(name);
    const [px, py, pz] = parent ? JOINTS[parent] : [0, 0, 0];
    b.position.set(x - px, y - py, z - pz);
    if (parent) bone[parent].add(b);
    bone[name] = b;
  }
  bone.huefte.updateMatrixWorld(true);
  return { root: bone.huefte, skeleton: new Skeleton(BONES.map(n => bone[n])), bone };
}
