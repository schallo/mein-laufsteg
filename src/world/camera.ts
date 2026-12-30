import { PerspectiveCamera, type Scene, Vector3 } from 'three';
import { type Input, turn } from './walker';

/** How far away a camera must be to show at least this height and width. */
export function fitDistance(height: number, width: number, fovDeg: number, aspect: number): number {
  return Math.max(height, width / aspect) / 2 / Math.tan((fovDeg * Math.PI) / 360);
}

/** What the camera should show: a point, and how much around it. */
export interface Shot { x: number; y: number; z: number; height: number; width: number }

/** One of the two places she can be in. */
export interface PlaceView { scene: Scene; rig: Rig; update(dt: number): void }

/** The space the camera may be in. */
export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }
/** How the camera follows her: `y` is the height it looks at, `far` how far behind her it stays,
 * `beside` how far she stands left of the middle, `dodge`: with a wall in its back it moves round to where there is space. */
export interface Follow { x: number; y: number; z: number; far: number; fov: number; beside: number; dodge: boolean; bounds: Bounds }

/** Up on the stick is always away from the camera. `yaw`: the way the camera looks, 0 = +z, like `facing`. */
export function fromCamera(input: Input, yaw: number): Input {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return { x: -input.x * cos - input.z * sin, z: input.x * sin - input.z * cos, jump: input.jump };
}

/** How far the camera can go back from a point before it meets a wall. */
export function room(x: number, z: number, yaw: number, { minX, maxX, minZ, maxZ }: Bounds): number {
  const reach = (from: number, by: number, min: number, max: number) => (Math.abs(by) < 1e-6 ? Infinity : Math.max(0, ((by > 0 ? max : min) - from) / by));
  return Math.min(reach(x, -Math.sin(yaw), minX, maxX), reach(z, -Math.cos(yaw), minZ, maxZ));
}

/** shots at the stations look at the back wall */
const TO_BACK = Math.PI;
const SHOT_FOV = 32;
/** the camera looks a little down on her shoulders, never from above */
const LIFT = 0.1;
/** with less space than this behind it, the camera looks for a better place */
const CLOSE = 1.9;

/** A camera that walks behind her, and glides to a shot at the stations. */
export class Rig {
  readonly camera = new PerspectiveCamera(SHOT_FOV, 1, 0.1, 60);
  /** the way the following camera looks */
  yaw = TO_BACK;
  /** where the camera should turn on its own */
  private goal?: number;
  private at = new Vector3();
  private far = 5;
  private lift = 0;
  private seen = TO_BACK;
  private fresh = true;

  resize(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Look this way in the next picture, jumping there or gliding. */
  cut(yaw = this.yaw, glide = false) {
    this.yaw = yaw;
    this.goal = undefined;
    this.fresh = !glide;
  }

  /** Turn to look this way, unless she walks or the player looks around. */
  turnTo(yaw: number) {
    this.goal = yaw;
  }

  /** The player looks around. */
  look(by: number) {
    this.goal = undefined;
    this.yaw += by;
  }

  /** Swings behind her as she walks. If she comes towards the camera it stays in front of her. */
  trail(facing: number, speed: number, dt: number) {
    this.goal = undefined;
    this.yaw += Math.sin(facing - this.yaw) * speed * dt;
  }

  follow({ x, y, z, far, fov, beside, dodge, bounds }: Follow, dt: number) {
    if (this.goal !== undefined) this.yaw = turn(this.yaw, this.goal, 1 - Math.exp(-4 * dt));
    const back = room(x, z, this.yaw, bounds);
    if (dodge && back < CLOSE) {
      const space = (by: number) => room(x, z, this.yaw + by, bounds);
      const speed = 2 + 8 * (1 - back / CLOSE);
      this.yaw += (space(0.4) >= space(-0.4) ? speed : -speed) * dt;
    }
    const free = Math.min(far, room(x, z, this.yaw, bounds));
    const side = beside * (free / far);
    this.glide(x - Math.cos(this.yaw) * side, y, z + Math.sin(this.yaw) * side, free, far * LIFT, this.yaw, fov, 9, dt);
    // never through a wall, not even while gliding
    const p = this.camera.position;
    p.x = Math.min(bounds.maxX, Math.max(bounds.minX, p.x));
    p.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, p.z));
    this.camera.lookAt(this.at);
  }

  show(shot: Shot, dt: number) {
    const far = fitDistance(shot.height, shot.width, SHOT_FOV, this.camera.aspect);
    this.glide(shot.x, shot.y, shot.z, far, far * 0.09, TO_BACK, SHOT_FOV, 5, dt);
  }

  /** So near that she would fill the picture. */
  get inside(): boolean {
    return Math.hypot(this.camera.position.x - this.at.x, this.camera.position.z - this.at.z) < 0.7;
  }

  private glide(x: number, y: number, z: number, far: number, lift: number, yaw: number, fov: number, speed: number, dt: number) {
    const k = this.fresh ? 1 : 1 - Math.exp(-speed * dt);
    this.fresh = false;
    this.at.lerp(new Vector3(x, y, z), k);
    this.far += (far - this.far) * k;
    this.lift += (lift - this.lift) * k;
    this.seen = turn(this.seen, yaw, k);
    const { camera } = this;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov += (fov - camera.fov) * k;
      camera.updateProjectionMatrix();
    }
    camera.position.set(this.at.x - Math.sin(this.seen) * this.far, this.at.y + this.lift, this.at.z - Math.cos(this.seen) * this.far);
    camera.lookAt(this.at);
  }
}
