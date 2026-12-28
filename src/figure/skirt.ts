import { type Bone, Matrix4, Vector3 } from 'three';
import { type BoneName, JOINTS as REST, SIDES, WAIST } from './skeleton';

/** `rest`: outward angle in radians. `length`: from the waist to the hem in metres. */
export interface Skirt { rest: number; length: number }

export const BALLGOWN: Skirt = { rest: Math.atan2(0.5 - WAIST.r, WAIST.y - 0.33), length: 0.78 };

const HIP = REST.huefte[1];
const JOINTS = 8;
const DIRECTIONS = Array.from({ length: JOINTS }, (_, i) => {
  const a = (i / JOINTS) * 2 * Math.PI;
  return new Vector3(Math.sin(a), 0, Math.cos(a));
});
const STEEPEST = (85 * Math.PI) / 180;
/** how strongly speed swings the cloth, and its spring: radians per second and damping */
const SWAY = 0.09;
const SPRING = 11;
const DAMPING = 0.45;

// hip space has its origin at the hip joint, a little below the waist
const BELOW_WAIST = new Vector3(0, HIP - WAIST.y, 0);

/** Points along both legs in hip space, with y 0 at the waist. */
export function legPoints(bone: Record<BoneName, Bone>): Vector3[] {
  const toHip = new Matrix4().copy(bone.huefte.matrixWorld).invert();
  const at = (name: BoneName) => new Vector3().setFromMatrixPosition(bone[name].matrixWorld).applyMatrix4(toHip).add(BELOW_WAIST);
  return SIDES.flatMap(s => {
    const [hip, knee, foot] = [at(`bein${s}`), at(`schien${s}`), at(`fuss${s}`)];
    return [hip.clone().lerp(knee, 0.6), knee, ...[0.25, 0.5, 0.75].map(k => knee.clone().lerp(foot, k)), foot];
  });
}

/** Lets the eight skirt joints swing and keeps them clear of the legs. */
export class SkirtSolver {
  private angle: number[];
  private speed: number[] = Array(JOINTS).fill(0);

  constructor(private skirt: Skirt) {
    this.angle = Array(JOINTS).fill(skirt.rest);
  }

  /** Returns the outward angle of each joint. `velocity` is in hip space, metres per second. */
  solve(legs: Vector3[], velocity: Vector3, dt: number): number[] {
    const { rest, length } = this.skirt;
    // exact solution of a damped spring, so the frame rate does not matter
    const wd = SPRING * Math.sqrt(1 - DAMPING ** 2);
    const decay = Math.exp(-DAMPING * SPRING * dt);
    const [cos, sin] = [Math.cos(wd * dt), Math.sin(wd * dt)];
    for (let i = 0; i < JOINTS; i++) {
      const target = Math.max(0.02, rest - SWAY * velocity.dot(DIRECTIONS[i]) - SWAY * Math.min(0, velocity.y));
      const x = this.angle[i] - target;
      const b = (this.speed[i] + DAMPING * SPRING * x) / wd;
      this.angle[i] = target + decay * (x * cos + b * sin);
      this.speed[i] = decay * (this.speed[i] * cos - ((SPRING ** 2 * x + DAMPING * SPRING * this.speed[i]) / wd) * sin);
      const clear = this.clearance(legs, i, length);
      if (this.angle[i] < clear) {
        this.angle[i] = clear;
        this.speed[i] = Math.max(0, this.speed[i]);
      }
    }
    return [...this.angle];
  }

  /** The smallest angle at which joint i misses every leg point. */
  private clearance(legs: Vector3[], i: number, length: number): number {
    let angle = 0;
    for (const p of legs) {
      const flat = Math.hypot(p.x, p.z);
      if (Math.hypot(p.y, flat - WAIST.r) > length) continue; // below the hem
      const cos = flat ? (p.x * DIRECTIONS[i].x + p.z * DIRECTIONS[i].z) / flat : 0;
      if (cos < Math.cos((67.5 * Math.PI) / 180)) continue;
      const depth = Math.max(0.05, -p.y);
      // 0.08: thickness of the leg plus a little air; 1.08: the cloth is flat between two joints
      angle = Math.max(angle, Math.atan2(1.08 * (flat + 0.08) * cos - WAIST.r, depth));
    }
    return Math.min(angle, STEEPEST);
  }
}
