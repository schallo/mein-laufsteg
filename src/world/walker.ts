export interface Walker { x: number; z: number; y: number; vy: number; facing: number; target?: { x: number; z: number } }
/** x to the right, z towards the viewer, both from -1 to 1; `step` wants them along the axes of the room */
export interface Input { x: number; z: number; jump: boolean }
/** where she can walk, and how fast in metres per second */
export interface Area { minX: number; maxX: number; minZ: number; maxZ: number; speed: number }

const JUMP = 3.2;
const GRAVITY = 9.8;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Moves her by one frame. A long pause counts as 0.05 s, so she never leaps after the phone was locked. */
export function step(w: Walker, input: Input, dt: number, area: Area): { walking: boolean; landed: boolean; arrived: boolean } {
  dt = Math.min(dt, 0.05);
  let arrived = false;
  let [dx, dz] = [input.x, input.z];
  const push = Math.hypot(dx, dz);
  if (push > 1) [dx, dz] = [dx / push, dz / push];
  if (push > 0) w.target = undefined;
  if (w.target) {
    const [tx, tz] = [w.target.x - w.x, w.target.z - w.z];
    const left = Math.hypot(tx, tz);
    if (left <= area.speed * dt) {
      [w.x, w.z] = [w.target.x, w.target.z];
      w.target = undefined;
      arrived = true;
    } else [dx, dz] = [tx / left, tz / left];
  }
  const walking = !arrived && Math.hypot(dx, dz) > 0.05;
  if (walking) {
    w.x = clamp(w.x + dx * area.speed * dt, area.minX, area.maxX);
    w.z = clamp(w.z + dz * area.speed * dt, area.minZ, area.maxZ);
    w.facing = turn(w.facing, Math.atan2(dx, dz), 12 * dt);
  }
  if (input.jump && w.y === 0) w.vy = JUMP;
  let landed = false;
  if (w.y > 0 || w.vy > 0) {
    w.y += w.vy * dt;
    w.vy -= GRAVITY * dt;
    if (w.y <= 0) {
      [w.y, w.vy] = [0, 0];
      landed = true;
    }
  }
  return { walking, landed, arrived };
}

/** Turns an angle towards another the short way round. */
export function turn(from: number, to: number, k: number): number {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + d * Math.min(1, k);
}
