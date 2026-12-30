import { type BufferGeometry, DirectionalLight, DoubleSide, HemisphereLight, Mesh, MeshLambertMaterial, type Scene, WebGLRenderer } from 'three';
import type { Hex } from '../data/types';

/** The flat, matt paper look of the whole game. */
export const paper = (color: Hex) => new MeshLambertMaterial({ color, flatShading: true, side: DoubleSide });

export function mesh(geometry: BufferGeometry, material: MeshLambertMaterial, shadow = true) {
  const m = new Mesh(geometry, material);
  m.castShadow = m.receiveShadow = shadow;
  return m;
}

/** Lighting of the reference picture. Returns the light that casts the shadow. */
export function addLights(scene: Scene): DirectionalLight {
  scene.add(new HemisphereLight('#fff1dc', '#c98a7c', 1.35));
  const sun = new DirectionalLight('#fff0d4', 2.6);
  sun.position.set(2.4, 3.6, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.9, bottom: -1.6, near: 0.1, far: 12 });
  sun.shadow.bias = -0.002;
  const rim = new DirectionalLight('#ff9ab8', 0.8);
  rim.position.set(-3, 1, 1);
  const front = new DirectionalLight('#fff4ee', 0.8);
  front.position.set(-1.2, 0.9, 5);
  // she is seen from behind most of the time
  const back = new DirectionalLight('#fff0e4', 1);
  back.position.set(1.4, 1.6, -4);
  scene.add(sun, sun.target, rim, front, back);
  return sun;
}

export function createRenderer(canvas: HTMLCanvasElement, alpha = false): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  return renderer;
}
