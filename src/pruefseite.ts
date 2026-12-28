import { Color, PerspectiveCamera, Scene } from 'three';
import { Figure } from './figure/figure';
import { addLights, createRenderer } from './world/lights';

const canvas = document.querySelector('canvas')!;
const renderer = createRenderer(canvas);
const scene = new Scene();
scene.background = new Color('#2b8a8f');
addLights(scene);
const figure = new Figure();
scene.add(figure.group);
const camera = new PerspectiveCamera(27, 1, 0.1, 60);

interface View { turn?: number; bones?: Record<string, [number, number, number]> }

/** Draws many views into one picture, for checking by eye. */
function sheet(views: View[], columns: number, tile = [240, 300]) {
  const rows = Math.ceil(views.length / columns);
  renderer.setPixelRatio(1);
  renderer.setSize(columns * tile[0], rows * tile[1]);
  renderer.setScissorTest(true);
  camera.aspect = tile[0] / tile[1];
  camera.position.set(0, 1.1, 4.6);
  camera.lookAt(0, 0.92, 0);
  camera.updateProjectionMatrix();
  views.forEach((view, i) => {
    figure.group.rotation.y = ((view.turn ?? 0) * Math.PI) / 180;
    for (const [name, [x, y, z]] of Object.entries(view.bones ?? {})) figure.bone[name as 'kopf'].rotation.set(x, y, z);
    const at = [(i % columns) * tile[0], (rows - 1 - Math.floor(i / columns)) * tile[1], tile[0], tile[1]] as const;
    renderer.setViewport(...at);
    renderer.setScissor(...at);
    renderer.render(scene, camera);
    for (const name of Object.keys(view.bones ?? {})) figure.bone[name as 'kopf'].rotation.set(0, 0, 0);
  });
  return canvas.toDataURL('image/png');
}
Object.assign(window, { sheet });
