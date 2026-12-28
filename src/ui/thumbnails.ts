import { Box3, type BufferGeometry, DoubleSide, Group, Mesh, MeshLambertMaterial, PerspectiveCamera, Scene, Vector3 } from 'three';
import type { Hex, Piece } from '../data/types';
import { buildBody, facePatch } from '../figure/body';
import { Face } from '../figure/face';
import type { Look } from '../figure/figure';
import { buildGarment, FIXED } from '../figure/garments';
import { buildHair, type HairId } from '../figure/hair';
import type { PieceColors } from '../logic/outfit';
import { addLights, createRenderer, paper } from '../world/lights';

const SIZE = 160;

/** Lazily made: a small stage where one thing at a time is photographed. */
let stage: { renderer: ReturnType<typeof createRenderer>; scene: Scene; camera: PerspectiveCamera } | undefined;
function getStage() {
  if (!stage) {
    const renderer = createRenderer(document.createElement('canvas'), true);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
    renderer.setSize(SIZE * 2, SIZE * 2, false); // twice the size for sharp phone screens
    const scene = new Scene();
    addLights(scene);
    stage = { renderer, scene, camera: new PerspectiveCamera(20, 1, 0.05, 30) };
  }
  return stage;
}

/** One picture per animation frame, so scrolling stays smooth. */
let line: Promise<unknown> = Promise.resolve();
const pictures = new Map<string, { of: string; url: Promise<string> }>();

/** `of` says what the picture shows: as long as it is the same, the old picture is used again. */
function picture(key: string, of: string, build: () => Group): Promise<string> {
  const old = pictures.get(key);
  if (old?.of === of) return old.url;
  const url = line.then(() => new Promise(requestAnimationFrame)).then(() => shoot(build()));
  line = url.catch(() => {});
  pictures.set(key, { of, url });
  old?.url.then(URL.revokeObjectURL, () => {});
  return url;
}

function shoot(thing: Group): Promise<string> {
  const { renderer, scene, camera } = getStage();
  thing.rotation.y = -0.35;
  scene.add(thing);
  const box = new Box3().setFromObject(thing, true);
  const [centre, size] = [box.getCenter(new Vector3()), box.getSize(new Vector3())];
  const far = (Math.max(size.x, size.y) * 0.56) / Math.tan(Math.PI / 18) + size.z / 2;
  camera.position.copy(centre).add(new Vector3(0, far * 0.16, far));
  camera.lookAt(centre);
  renderer.render(scene, camera);
  scene.remove(thing);
  thing.traverse(o => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    o.material.map?.dispose();
    o.material.dispose();
  });
  return new Promise((done, failed) => renderer.domElement.toBlob(b => (b ? done(URL.createObjectURL(b)) : failed(new Error('no picture')))));
}

const part = (geometry: BufferGeometry, color: Hex) => new Mesh(geometry, paper(color));

export function thumbnail(piece: Piece, colors: PieceColors): Promise<string> {
  return picture(piece.id, `${colors.main} ${colors.trim}`, () => {
    const garment = buildGarment(piece.shape);
    return new Group().add(...garment.meshes.map(m =>
      part(m.geometry, m.part === 'main' ? colors.main : m.part === 'trim' ? colors.trim! : garment.fixed ?? FIXED)));
  });
}

export function hairThumbnail(id: HairId, look: Look): Promise<string> {
  return picture(`haar-${id}`, `${look.hairColor} ${look.skin}`, () => {
    const face = new Face();
    face.paint(look.hairColor);
    const skin = new Mesh(facePatch(), new MeshLambertMaterial({ map: face.texture, transparent: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    return new Group().add(part(buildBody().find(b => b.region === 'kopf')!.geometry, look.skin), skin, part(buildHair(id, false), look.hairColor));
  });
}
