import { Color, PerspectiveCamera, Scene } from 'three';
import { WARDROBE } from './data/wardrobe';
import { Figure, FIRST_LOOK, type Look } from './figure/figure';
import { MOVES } from './figure/moves';
import { emptyOutfit, setColor, toggle } from './logic/outfit';
import { addLights, createRenderer } from './world/lights';

const canvas = document.querySelector('canvas')!;
const renderer = createRenderer(canvas);
const scene = new Scene();
scene.background = new Color('#2b8a8f');
addLights(scene);
const figure = new Figure();
scene.add(figure.group);
const camera = new PerspectiveCamera(27, 1, 0.1, 60);

interface View { turn?: number; move?: string; t?: number; wear?: string[]; colors?: Record<string, string>; look?: Partial<Look>; from?: [number, number, number]; to?: [number, number, number]; bones?: Record<string, [number, number, number]> }

/** Draws many views into one picture, for checking by eye. */
function sheet(views: View[], columns: number, tile = [240, 300]) {
  const rows = Math.ceil(views.length / columns);
  renderer.setPixelRatio(1);
  renderer.setSize(columns * tile[0], rows * tile[1]);
  renderer.setScissorTest(true);
  camera.aspect = tile[0] / tile[1];
  camera.updateProjectionMatrix();
  views.forEach((view, i) => {
    figure.group.rotation.y = ((view.turn ?? 0) * Math.PI) / 180;
    let outfit = (view.wear ?? []).reduce((o, id) => toggle(o, WARDROBE.find(p => p.id === id)!), emptyOutfit());
    for (const [id, hex] of Object.entries(view.colors ?? {})) outfit = setColor(outfit, id, 'main', hex);
    figure.wear(outfit);
    figure.setLook({ ...FIRST_LOOK, ...view.look });
    camera.position.set(...(view.from ?? [0, 1.1, 4.6]));
    camera.lookAt(...(view.to ?? [0, 0.92, 0]));
    figure.freeze(view.move ?? 'stehen', (view.t ?? 0) * MOVES[view.move ?? 'stehen'].length);
    for (const [name, [x, y, z]] of Object.entries(view.bones ?? {})) figure.bone[name as 'kopf'].rotation.set(x, y, z);
    const at = [(i % columns) * tile[0], (rows - 1 - Math.floor(i / columns)) * tile[1], tile[0], tile[1]] as const;
    renderer.setViewport(...at);
    renderer.setScissor(...at);
    renderer.render(scene, camera);
  });
  return canvas.toDataURL('image/png');
}
Object.assign(window, { sheet });
