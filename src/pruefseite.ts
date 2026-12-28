import { Color, PerspectiveCamera, Scene } from 'three';
import { WARDROBE } from './data/wardrobe';
import { Figure, FIRST_LOOK, type Look } from './figure/figure';
import { HAIR, type HairId } from './figure/hair';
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
  renderer.setAnimationLoop(null);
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

// ---- by hand: any piece in any move
const form = document.querySelector('form')!;
const field = <T extends HTMLElement>(label: string, el: T) => {
  const l = document.createElement('label');
  l.append(label, el);
  form.append(l);
  return el;
};
const list = (label: string, options: [string, string][]) => {
  const s = document.createElement('select');
  for (const [value, text] of options) s.add(new Option(text, value));
  return field(label, s);
};
const pieces: [string, string][] = [['', '–'], ...WARDROBE.map((p): [string, string] => [p.id, p.name])];
const chosen = [1, 2, 3, 4].map(n => list(`Teil ${n}`, pieces));
const color = field('Farbe von Teil 1', Object.assign(document.createElement('input'), { type: 'color', value: '#e8437f' }));
const hair = list('Haare', HAIR.map((h): [string, string] => [h.id, h.name]));
const move = list('Bewegung', Object.values(MOVES).map((m): [string, string] => [m.id, m.name]));
const time = field('Anhalten bei', Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '1', step: '0.01', value: '0' }));
const hold = field('Angehalten', Object.assign(document.createElement('input'), { type: 'checkbox' }));
const readout = field('', document.createElement('output'));

function dress() {
  let outfit = chosen.map(s => s.value).filter(Boolean).reduce((o, id) => toggle(o, WARDROBE.find(p => p.id === id)!), emptyOutfit());
  if (chosen[0].value) outfit = setColor(outfit, chosen[0].value, 'main', color.value);
  figure.wear(outfit);
  figure.setLook({ ...FIRST_LOOK, hair: hair.value as HairId });
  figure.play(move.value, true);
}
form.addEventListener('input', dress);
canvas.addEventListener('pointermove', e => { if (e.buttons) figure.group.rotation.y += e.movementX / 100; });

let before = performance.now();
let [frames, since] = [0, before];
renderer.setAnimationLoop(now => {
  if (canvas.width !== Math.floor(canvas.clientWidth * renderer.getPixelRatio()) || canvas.height !== Math.floor(canvas.clientHeight * renderer.getPixelRatio())) {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.position.set(0, 1.1, 5);
    camera.lookAt(0, 0.92, 0);
    camera.updateProjectionMatrix();
  }
  if (hold.checked) figure.freeze(move.value, +time.value * MOVES[move.value].length);
  else figure.update(Math.min(0.05, (now - before) / 1000));
  before = now;
  renderer.render(scene, camera);
  frames++;
  if (now - since > 500) {
    const { calls, triangles } = renderer.info.render;
    readout.value = `${Math.round((frames * 1000) / (now - since))} Bilder/s, ${calls} Aufrufe, ${triangles} Dreiecke`;
    [frames, since] = [0, now];
  }
});
