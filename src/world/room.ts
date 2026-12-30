import { Box3, BoxGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, type Mesh, PlaneGeometry, type Ray, Scene, type Sprite, Vector3 } from 'three';
import { Builder, dice, sign } from './build';
import { type Bounds, Rig, type PlaceView, type Shot } from './camera';
import { decorate } from './decor';
import { addLights } from './lights';
import { AREA, BACK, FRONT, SIDE, STATIONS, type StationId } from './stations';
import type { ThemeId } from '../data/types';
import type { Walker } from './walker';

const WALL = '#cfc3b8';
const WOOD = '#a98f7b';
const LIGHT_WOOD = '#d9c8b4';
const DARK = '#7b6a60';
const GLASS = '#dfe9ea';
/** walls: high enough to fill a phone held upright */
const HIGH = 8;
/** The furniture along the sides is described for a wall at 2.3. */
const OUT = SIDE - 2.3;
const atSide = (s: { x: number }) => Math.abs(s.x) === AREA.maxX;

/** heights of the signs that do not hang above a closet */
const SIGN: Partial<Record<StationId, number>> = { schuhe: 2.1, schminktisch: 2.0, accessoires: 2.12, tanzecke: 2.25 };

/** the camera stays clear of the walls and closets */
const CAMERA: Bounds = { minX: 0.5 - SIDE, maxX: SIDE - 0.5, minZ: 0.9 - BACK, maxZ: FRONT - 0.4 };

const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);

/** The dressing room. Neutral colours only: nothing here may hint at a theme. */
export class Room implements PlaceView {
  readonly scene = new Scene();
  readonly rig = new Rig();
  /** set while she stands at an open station */
  shot?: Shot;
  private sun = addLights(this.scene);
  private decor = new Group();
  /** the side of the room that station pictures are taken from */
  private front: Mesh;
  private theme?: ThemeId;
  private doors = new Map<StationId, Group[]>();
  private open?: StationId;
  private signs: { label: Sprite; atSide: boolean; y: number }[] = [];
  private touch = new Map<StationId, Box3>();

  constructor(private walker: Walker) {
    this.scene.background = new Color('#b9aca2');
    const shell = new Builder();
    const rnd = dice(7);
    const paperShade = () => (rnd() - 0.5) * 0.035;
    shell.add(new PlaneGeometry(2 * SIDE, 28, 14, 28).rotateX(-Math.PI / 2), '#e3d6c6', [0, 0, 14 - BACK], 0, paperShade);
    shell.add(new PlaneGeometry(2 * SIDE, HIGH, 16, 9), WALL, [0, HIGH / 2, -BACK], 0, paperShade);
    for (const k of [-1, 1]) shell.add(new PlaneGeometry(28, HIGH, 28, 9), WALL, [k * SIDE, HIGH / 2, 14 - BACK], (-k * Math.PI) / 2, paperShade);
    shell.add(new CylinderGeometry(3.2, 3.2, 0.012, 22), WOOD, [0, 0.006, -1]).add(new CylinderGeometry(3.02, 3.02, 0.016, 22), '#efe6da', [0, 0.008, -1]);

    this.scene.add(shell.build(false));

    const b = new Builder();
    for (const id of ['kleider', 'oberteile', 'hosen'] as const) this.closet(b, id);
    // the pieces below stand where the first, smaller room had them
    const z = (id: StationId) => STATIONS.find(s => s.id === id)!.z;
    for (const beside of [-1.15, 0, 1.15]) {
      this.dressingTable(b.shift(-OUT, z('schminktisch') + 1.4 + beside));
      this.accessories(b.shift(-OUT, z('accessoires') + beside));
      this.shoeRack(b.shift(OUT, z('schuhe') + 1 + beside));
    }
    this.danceCorner(b.shift(-OUT, z('tanzecke') - 1.4));
    this.door(b.shift(OUT, z('tuer') - 1));
    for (const k of [-1, 1]) {
      this.plant(b.shift(k * (SIDE - 0.45), 0.45 - BACK));
      this.plant(b.shift(k * 2.1, 0.45 - BACK));
      for (const z of [-5, -1]) this.lamp(b.shift(k * 2.6, z));
    }
    this.scene.add(b.build());
    this.front = this.lounge();
    this.scene.add(this.front);

    for (const s of STATIONS) {
      const label = sign(s.name);
      label.position.set(s.x, SIGN[s.id] ?? 2.28, s.z + (atSide(s) ? 0 : -0.2));
      this.signs.push({ label, atSide: atSide(s), y: label.position.y });
      this.scene.add(label);
      const into = atSide(s) ? new Vector3(Math.sign(s.x) * 0.35, 0, 0) : new Vector3(0, 0, -0.35);
      const centre = new Vector3(s.x, 1.15, s.z).add(into);
      this.touch.set(s.id, new Box3().setFromCenterAndSize(centre, new Vector3(...(atSide(s) ? [0.6, 2.5, s.id === 'tuer' || s.id === 'tanzecke' ? 1.2 : 3.4] : [3.5, 2.5, 0.6]) as [number, number, number])));
    }
  }

  /** Benches, plants and windows on the side where she comes in. */
  private lounge(): Mesh {
    const b = new Builder();
    const rnd = dice(19);
    b.add(new PlaneGeometry(2 * SIDE, HIGH, 16, 9), WALL, [0, HIGH / 2, FRONT], Math.PI, () => (rnd() - 0.5) * 0.035);
    for (const x of [-4.4, 0, 4.4]) {
      b.add(box(2.3, 3.5, 0.08), LIGHT_WOOD, [x, 2.75, FRONT - 0.04]).add(box(2.06, 3.26, 0.1), GLASS, [x, 2.75, FRONT - 0.05]);
      b.add(box(0.06, 3.3, 0.12), LIGHT_WOOD, [x, 2.75, FRONT - 0.06]).add(box(2.1, 0.06, 0.12), LIGHT_WOOD, [x, 3.1, FRONT - 0.06]);
      b.add(box(2.7, 0.12, 0.5), LIGHT_WOOD, [x, 0.42, 6.15]).add(box(2.6, 0.12, 0.44), '#efe6da', [x, 0.52, 6.15]);
      for (const k of [-1, 1]) b.add(box(0.1, 0.38, 0.42), WOOD, [x + k * 1.15, 0.19, 6.15]);
    }
    for (const k of [-1, 1]) {
      this.plant(b.shift(k * 2.2, 6.15));
      this.plant(b.shift(k * 2.2, FRONT - 0.4));
    }
    return b.build();
  }

  private closet(b: Builder, id: 'kleider' | 'oberteile' | 'hosen') {
    const s = STATIONS.find(s => s.id === id)!;
    for (const beside of [-1.16, 1.16]) {
      this.cabinet(b, s.x + beside, s.z - 0.45);
      for (const k of [-1, 1]) this.leaf(b, k, s.x + beside + k * 0.53, s.z - 0.23);
    }
    this.cabinet(b, s.x, s.z - 0.45);
    // only the middle one opens
    this.doors.set(id, [-1, 1].map(k => {
      const hinge = new Group();
      hinge.position.set(s.x + k * 0.53, 0, s.z - 0.23);
      hinge.add(this.leaf(new Builder(), k, 0, 0).build());
      this.scene.add(hinge);
      return hinge;
    }));
  }

  /** One half of a closet door, hanging at x. */
  private leaf(b: Builder, k: number, x: number, z: number): Builder {
    return b.add(box(0.52, 1.94, 0.035), LIGHT_WOOD, [x - k * 0.262, 1.1, z])
      .add(box(0.38, 0.8, 0.012), WOOD, [x - k * 0.262, 1.56, z + 0.02])
      .add(box(0.38, 0.72, 0.012), WOOD, [x - k * 0.262, 0.68, z + 0.02])
      .add(new CylinderGeometry(0.02, 0.02, 0.03, 6).rotateX(Math.PI / 2), DARK, [x - k * 0.47, 1.1, z + 0.03]);
  }

  private cabinet(b: Builder, x: number, z: number) {
    b.add(box(1.06, 2.1, 0.03), DARK, [x, 1.05, z - 0.2]);
    for (const k of [-1, 1]) b.add(box(0.04, 2.1, 0.44), WOOD, [x + k * 0.53, 1.05, z]);
    b.add(box(1.14, 0.07, 0.5), WOOD, [x, 2.12, z]).add(box(1.06, 0.12, 0.44), WOOD, [x, 0.06, z]);
    b.add(new CylinderGeometry(0.014, 0.014, 1.02, 6).rotateZ(Math.PI / 2), LIGHT_WOOD, [x, 1.85, z]);
    for (let i = 0; i < 6; i++) b.add(new CylinderGeometry(0.004, 0.13, 0.09, 3), LIGHT_WOOD, [x - 0.38 + i * 0.15, 1.77, z], Math.PI / 6);
    b.add(box(1.0, 0.03, 0.4), LIGHT_WOOD, [x, 0.5, z]);
  }

  private lamp(b: Builder) {
    b.add(new CylinderGeometry(0.01, 0.01, 5, 4), DARK, [0, 5.6, 0]).add(new IcosahedronGeometry(0.24, 1), '#fff3cf', [0, 3.0, 0]);
  }

  private plant(b: Builder) {
    b.add(new CylinderGeometry(0.17, 0.12, 0.34, 8), DARK, [0, 0.17, 0]).add(new CylinderGeometry(0.02, 0.03, 0.6, 5), WOOD, [0, 0.6, 0]);
    for (const [x, y, z, r] of [[0, 1.2, 0, 0.27], [0.17, 0.95, 0.08, 0.19], [-0.17, 1.0, 0.06, 0.2], [0.03, 1.5, -0.03, 0.18]]) b.add(new IcosahedronGeometry(r, 0), '#8f9d84', [x, y, z]);
  }

  private dressingTable(b: Builder) {
    const [x, z] = [-2.08, -1.4];
    b.add(box(0.4, 0.05, 0.95), LIGHT_WOOD, [x, 0.76, z]).add(box(0.36, 0.16, 0.9), WOOD, [x, 0.66, z]);
    for (const k of [-1, 1]) for (const j of [-1, 1]) b.add(box(0.045, 0.6, 0.045), DARK, [x + k * 0.15, 0.3, z + j * 0.42]);
    b.add(new CylinderGeometry(0.4, 0.4, 0.04, 14).rotateZ(Math.PI / 2), WOOD, [-2.26, 1.36, z]);
    b.add(new CylinderGeometry(0.35, 0.35, 0.05, 14).rotateZ(Math.PI / 2), GLASS, [-2.25, 1.36, z]);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (i / 8);
      b.add(new CylinderGeometry(0.022, 0.022, 0.05, 6).rotateZ(Math.PI / 2), '#fff3cf', [-2.22, 1.36 + Math.sin(a) * 0.4, z + Math.cos(a) * 0.4]);
    }
    for (const [dz, h] of [[-0.3, 0.12], [-0.2, 0.08], [0.28, 0.1], [0.36, 0.06]]) b.add(new CylinderGeometry(0.03, 0.035, h, 7), GLASS, [x - 0.04, 0.785 + h / 2, z + dz]);
  }

  private accessories(b: Builder) {
    const [x, z] = [-2.14, 0];
    for (const k of [-1, 1]) b.add(box(0.3, 1.9, 0.04), WOOD, [x, 0.95, z + k * 0.5]);
    for (const y of [0.1, 0.55, 1.0, 1.45, 1.9]) b.add(box(0.32, 0.035, 1.04), LIGHT_WOOD, [x, y, z]);
    for (const [y, dz, w, h] of [[0.1, -0.24, 0.36, 0.26], [0.1, 0.22, 0.34, 0.18], [0.55, 0, 0.5, 0.22], [1.0, -0.26, 0.3, 0.2], [1.0, 0.2, 0.36, 0.28], [1.45, 0.1, 0.42, 0.2]])
      b.add(new CylinderGeometry(w / 2, w / 2, h, 9), DARK, [x, y + 0.02 + h / 2, z + dz]).add(new CylinderGeometry(w / 2 + 0.012, w / 2 + 0.012, 0.05, 9), WOOD, [x, y + 0.02 + h, z + dz]);
  }

  private danceCorner(b: Builder) {
    const [x, z] = [-1.75, 1.4];
    b.add(new CylinderGeometry(0.5, 0.54, 0.02, 12), WOOD, [x, 0.012, z]).add(new CylinderGeometry(0.42, 0.42, 0.024, 12), LIGHT_WOOD, [x, 0.014, z]);
    b.add(box(0.03, 2.0, 1.0), WOOD, [-2.27, 1.05, z]).add(box(0.035, 1.9, 0.9), GLASS, [-2.262, 1.05, z]);
    for (const k of [-1, 1]) {
      b.add(box(0.22, 0.5, 0.22), DARK, [-2.12, 0.25, z + k * 0.62]);
      for (const [y, r] of [[0.16, 0.075], [0.37, 0.05]]) b.add(new CylinderGeometry(r, r, 0.02, 9).rotateZ(Math.PI / 2), GLASS, [-2.005, y, z + k * 0.62]);
    }
  }

  private shoeRack(b: Builder) {
    const [x, z] = [2.14, -1.0];
    for (const k of [-1, 1]) b.add(box(0.3, 1.3, 0.04), WOOD, [x, 0.65, z + k * 0.5]);
    for (const y of [0.08, 0.38, 0.68, 0.98, 1.28]) b.add(box(0.34, 0.03, 1.04), LIGHT_WOOD, [x, y, z]);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) if ((r + i) % 4 !== 3)
      b.add(box(0.24, 0.12, 0.26), r % 2 ? WALL : DARK, [x, 0.16 + r * 0.3, z - 0.32 + i * 0.32]).add(box(0.25, 0.03, 0.27), GLASS, [x, 0.225 + r * 0.3, z - 0.32 + i * 0.32]);
  }

  private door(b: Builder) {
    const [x, z] = [2.26, 1.0];
    b.add(box(0.04, 2.05, 1.0), '#5e5257', [x + 0.02, 1.03, z]);
    for (const k of [-1, 1]) b.add(box(0.1, 2.1, 0.09), LIGHT_WOOD, [x - 0.02, 1.05, z + k * 0.53]);
    b.add(box(0.12, 0.1, 1.2), LIGHT_WOOD, [x - 0.02, 2.12, z]);
    // drawn curtain
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.add(new CylinderGeometry(0.035, 0.05, 2.0, 5), '#efe3d3', [x - 0.03, 1.02, z + k * (0.46 - i * 0.07)]);
    for (let i = 0; i < 7; i++) b.add(new CylinderGeometry(0.026, 0.026, 0.05, 6).rotateZ(Math.PI / 2), '#fff3cf', [x - 0.09, 2.12, z - 0.51 + i * 0.17]);
  }

  /** Decorates the room for this theme. */
  setTheme(theme: ThemeId) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.scene.remove(this.decor);
    for (const m of this.decor.children) (m as Mesh).geometry.dispose();
    this.decor = decorate(theme);
    this.scene.add(this.decor);
  }

  /** The station a tap hits, if any. */
  hit(ray: Ray): StationId | undefined {
    let best: { id: StationId; far: number } | undefined;
    for (const [id, area] of this.touch) {
      const p = ray.intersectBox(area, new Vector3());
      const far = p?.distanceTo(ray.origin);
      if (far !== undefined && (!best || far < best.far)) best = { id, far };
    }
    return best?.id;
  }

  /** Opens this station, or closes it. True if closet doors move. */
  setOpen(id?: StationId): boolean {
    const moving = this.doors.has((id ?? this.open)!);
    this.open = id;
    return moving;
  }

  update(dt: number) {
    for (const [id, pair] of this.doors) pair.forEach((hinge, i) => {
      const goal = this.open === id ? (i ? 1.9 : -1.9) : 0;
      hinge.rotation.y += (goal - hinge.rotation.y) * (1 - Math.exp(-7 * dt));
    });
    const { x, z } = this.walker;
    const looks = Math.sin(this.rig.yaw);
    const eye = this.rig.camera.position;
    for (const { label, atSide, y } of this.signs) {
      // from afar bigger, and higher so that her head does not hide it
      const away = Math.min(1, Math.max(0, (Math.hypot(label.position.x - eye.x, label.position.z - eye.z) - 3) / 5));
      label.position.y = y + 0.45 * away;
      label.scale.set(0.96, 0.21, 1).multiplyScalar(1 + 1.1 * away);
      // seen along the wall they would cover each other: then only the ones next to her
      const ahead = atSide && looks * Math.sign(label.position.x) > 0.6;
      label.visible = !this.shot && (!atSide || ahead || Math.hypot(label.position.x - x, label.position.z - z) < 2.6);
    }
    this.front.visible = !this.shot;
    this.sun.position.set(x + 2.4, 3.6, z + 3.2);
    this.sun.target.position.set(x, 0.6, z);
    if (this.shot) return this.rig.show(this.shot, dt);
    const phone = this.rig.camera.aspect < 1;
    this.rig.follow({ x, y: phone ? 1.05 : 1.2, z, far: phone ? 3.3 : 2.9, fov: phone ? 58 : 48, beside: phone ? 0.12 : 0.4, dodge: true, bounds: CAMERA }, dt);
  }
}
