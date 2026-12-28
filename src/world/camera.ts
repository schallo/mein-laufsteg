import { PerspectiveCamera, type Scene, Vector3 } from 'three';

/** How far away a camera must be to show at least this height and width. */
export function fitDistance(height: number, width: number, fovDeg: number, aspect: number): number {
  return Math.max(height, width / aspect) / 2 / Math.tan((fovDeg * Math.PI) / 360);
}

/** What the camera should show: a point, and how much around it. */
export interface Shot { x: number; y: number; z: number; height: number; width: number }

/** One of the two places she can be in. */
export interface PlaceView { scene: Scene; rig: Rig; update(dt: number): void }

/** A camera in front of her that glides to each new shot. */
export class Rig {
  readonly camera = new PerspectiveCamera(32, 1, 0.1, 60);
  private at = new Vector3();
  private far = 5;
  private fresh = true;

  resize(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Jump to the next shot instead of gliding. */
  cut() {
    this.fresh = true;
  }

  show(shot: Shot, dt: number) {
    const k = this.fresh ? 1 : 1 - Math.exp(-5 * dt);
    this.fresh = false;
    this.at.lerp(new Vector3(shot.x, shot.y, shot.z), k);
    this.far += (fitDistance(shot.height, shot.width, this.camera.fov, this.camera.aspect) - this.far) * k;
    this.camera.position.set(this.at.x, this.at.y + this.far * 0.09, this.at.z + this.far);
    this.camera.lookAt(this.at);
  }
}
