import { Matrix4, Quaternion, Vector3 } from 'three';

/** Rotation that takes the frame (dir, side) onto (dir2, side2). */
function frame(dir: Vector3, side: Vector3): Matrix4 {
  const normal = new Vector3().crossVectors(dir, side).normalize();
  return new Matrix4().makeBasis(dir, new Vector3().crossVectors(normal, dir), normal);
}

export interface Limb { upper: number; lower: number; restDir: Vector3; restPole: Vector3 }

/** Closest the end may come to the start: joints bend to 150 degrees at most. */
const nearest = ({ upper, lower }: Limb) => Math.sqrt(upper ** 2 + lower ** 2 - 2 * upper * lower * Math.cos(Math.PI / 6)) + 1e-4;

/**
 * Bends a two-bone limb so its end reaches `target`, with elbow or knee towards `pole`.
 * Everything is relative to the start of the limb. Out of reach means as close as possible.
 */
export function bend(limb: Limb, target: Vector3, pole: Vector3): { upper: Quaternion; lower: Quaternion } {
  const { upper, lower, restDir, restPole } = limb;
  const dir = target.clone().normalize();
  const d = Math.min(Math.max(target.length(), nearest(limb)), upper + lower - 1e-3);
  const side = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (side.lengthSq() < 1e-6) side.copy(restPole);
  side.normalize();
  const cos = (upper ** 2 + d ** 2 - lower ** 2) / (2 * upper * d);
  const joint = dir.clone().multiplyScalar(upper * cos).addScaledVector(side, upper * Math.sqrt(Math.max(0, 1 - cos ** 2)));
  const first = joint.clone().normalize();
  const second = dir.clone().multiplyScalar(d).sub(joint).normalize();
  // both bones turn around the same hinge, so the limb does not twist
  const hinge = new Vector3().crossVectors(dir, side);
  const rest = frame(restDir, restPole).transpose();
  const turn = (to: Vector3) => new Quaternion().setFromRotationMatrix(
    frame(to, new Vector3().crossVectors(hinge, to)).multiply(rest));
  const [q1, q2] = [turn(first), turn(second)];
  return { upper: q1, lower: q1.clone().invert().multiply(q2) };
}
