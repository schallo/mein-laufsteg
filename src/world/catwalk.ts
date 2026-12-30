import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Scene, SphereGeometry, TetrahedronGeometry, TorusGeometry } from 'three';
import type { Hex } from '../data/types';
import { Builder, dice } from './build';
import { type Bounds, Rig, type PlaceView } from './camera';
import { addLights } from './lights';
import type { Area, Walker } from './walker';

/** Where she can walk; the edge of the catwalk is at 0.85. */
export const CATWALK: Area = { minX: -0.6, maxX: 0.6, minZ: -4.5, maxZ: 1.5, speed: 2 };

/** between the backdrop and the last rows */
const CAMERA: Bounds = { minX: -4, maxX: 4, minZ: -5.9, maxZ: 6.2 };

const WALL = '#2b8a8f';
const GOLD = '#f5b93a';
const PINK = '#f7739f';
const LIGHT = '#ffe2a0';
const CROWD: Hex[] = ['#2a7f8b', '#2f847c', '#386f9b'];
/** pieces of confetti: always, and with five stars */
const [SOME, LOTS] = [110, 420];
const CONFETTI: Hex[] = ['#e8437f', GOLD, '#ffd9e4', PINK, '#5fd3ff'];
const [ARCH_Y, ARCH_Z, ARCH_R] = [1.25, -3.6, 1.55];

const flat = () => new MeshLambertMaterial({ flatShading: true, side: DoubleSide });

/** Many equal things in one draw call. */
function many(geometry: BufferGeometry, material: MeshLambertMaterial | MeshBasicMaterial, colors: Hex[]) {
  const m = new InstancedMesh(geometry, material, colors.length);
  m.frustumCulled = false;
  colors.forEach((c, i) => m.setColorAt(i, new Color(c)));
  return m;
}

interface Guest { at: Matrix4; speed: number; phase: number }

export class Catwalk implements PlaceView {
  readonly scene = new Scene();
  readonly rig = new Rig();
  private sun = addLights(this.scene);
  private time = 0;
  /** until when the guests clap fast */
  private until = 0;
  private open = 0;
  private curtains: Group[] = [];
  private guests: Guest[] = [];
  private arms: InstancedMesh;
  private confetti: InstancedMesh;
  private pieces: { x: number; y: number; z: number; spin: number }[] = [];

  constructor(private walker: Walker) {
    this.scene.background = new Color('#17575f');
    const rnd = dice(11);
    const b = new Builder();
    // catwalk
    b.add(new PlaneGeometry(1.7, 10, 4, 20).rotateX(-Math.PI / 2), '#f3dcc0', [0, 0, -2.6], 0, () => (rnd() - 0.5) * 0.06);
    for (const k of [-1, 1]) b.add(new BoxGeometry(0.05, 0.6, 10), WALL, [k * 0.86, -0.31, -2.6]);
    b.add(new BoxGeometry(1.76, 0.6, 0.05), WALL, [0, -0.31, 2.4]);
    b.add(new PlaneGeometry(30, 24).rotateX(-Math.PI / 2), '#103d43', [0, -0.6, 2]);
    // folded backdrop
    const back = new PlaneGeometry(20, 11, 48, 9);
    const p = back.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4.1 + p.getY(i) * 2.3) * 0.25 + Math.cos(p.getY(i) * 3.7 + p.getX(i)) * 0.2);
    b.add(back, WALL, [0, 4.2, -6.6]);
    // the other end of the hall, dark, so the guests stand out
    const far = new PlaneGeometry(24, 11, 30, 9);
    b.add(far, '#1d6a70', [0, 4.2, 12.5], Math.PI, () => (rnd() - 0.5) * 0.05);
    for (const k of [-1, 1]) b.add(new PlaneGeometry(20, 11, 24, 9), '#1d6a70', [k * 9.5, 4.2, 3], (-k * Math.PI) / 2, () => (rnd() - 0.5) * 0.05);
    // steps for the last rows
    for (let row = 0; row < 3; row++) b.add(new BoxGeometry(14, 0.3, 1), '#164f55', [0, -0.45 + row * 0.3, 7.6 + row]);
    // arch
    const bow = (r: number) => new TorusGeometry(r, 0.075, 5, 24, Math.PI * 1.24).rotateZ(-Math.PI * 0.12);
    b.add(bow(ARCH_R), GOLD, [0, ARCH_Y, ARCH_Z]).add(bow(1.8), PINK, [0, ARCH_Y, ARCH_Z - 0.25]);
    this.scene.add(b.build(false));

    // curtain in the arch, one half to each side
    for (const k of [-1, 1]) {
      const cloth = new PlaneGeometry(1, 1, 12, 5);
      const q = cloth.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i) + 0.5; // 0 at the outside, 1 in the middle
        const top = ARCH_Y + Math.sqrt(Math.max(0, 1.5 ** 2 - (1.5 * (1 - x)) ** 2));
        q.setXYZ(i, -k * 1.5 * x, -0.05 + (q.getY(i) + 0.5) * (top + 0.05), Math.sin(x * 40) * 0.05);
      }
      const half = new Group();
      half.position.set(k * 1.5, 0, ARCH_Z - 0.12);
      half.add(new Builder().add(cloth, '#d42f6d', [0, 0, 0], 0, i => (i % 2 ? 0.03 : -0.03)).build());
      this.curtains.push(half);
      this.scene.add(half);
    }

    // lights along the catwalk and on the arch
    const o = new Object3D();
    const bulbs: [number, number, number][] = [];
    for (const k of [-1, 1]) for (let i = 0; i < 20; i++) bulbs.push([k * 0.8, 0.035, 2.2 - i * 0.42]);
    for (let i = 0; i < 27; i++) {
      const a = -Math.PI * 0.12 + (Math.PI * 1.24 * i) / 26;
      bulbs.push([Math.cos(a) * ARCH_R, ARCH_Y + Math.sin(a) * ARCH_R, ARCH_Z + 0.08]);
    }
    const lamps = many(new IcosahedronGeometry(0.042, 0), new MeshBasicMaterial(), bulbs.map(() => LIGHT));
    bulbs.forEach((at, i) => {
      o.position.set(...at);
      o.updateMatrix();
      lamps.setMatrixAt(i, o.matrix);
    });
    this.scene.add(lamps);

    // guests on both sides, looking at the catwalk
    const colors: Hex[] = [];
    for (const k of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
      o.position.set(k * (1.3 + row * 0.5 + rnd() * 0.1), row * 0.16 + rnd() * 0.08, 1.7 - i * 0.62 - row * 0.2);
      o.rotation.set(0, (-k * Math.PI) / 2, 0);
      o.updateMatrix();
      this.guests.push({ at: o.matrix.clone(), speed: 0.8 + rnd() * 0.4, phase: rnd() * 7 });
      colors.push(CROWD[Math.floor(rnd() * CROWD.length)]);
    }
    // more guests at the end: beside the catwalk, and rows on steps behind the camera's place
    const seat = (x: number, y: number, z: number) => {
      o.position.set(x + rnd() * 0.12, y + rnd() * 0.08, z + rnd() * 0.1);
      o.rotation.set(0, Math.PI + Math.atan2(x, z + 1), 0);
      o.updateMatrix();
      this.guests.push({ at: o.matrix.clone(), speed: 0.8 + rnd() * 0.4, phase: rnd() * 7 });
      colors.push(CROWD[Math.floor(rnd() * CROWD.length)]);
    };
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) seat(k * (1.45 + i * 0.55), 0, 2.7 + (i % 2) * 0.5);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) seat((i - 5) * 0.75 + (row % 2) * 0.35, 0.1 + row * 0.3, 7.5 + row);
    const bodies = many(new SphereGeometry(0.19, 7, 5).scale(1, 1.9, 0.85).translate(0, -0.08, 0), flat(), colors);
    const heads = many(new IcosahedronGeometry(0.13, 1).translate(0, 0.38, 0), flat(), colors);
    this.arms = many(new ConeGeometry(0.045, 0.34, 5).rotateX(-Math.PI / 2).translate(0, 0, 0.17), flat(), colors.flatMap(c => [c, c]));
    this.guests.forEach(({ at }, i) => {
      bodies.setMatrixAt(i, at);
      heads.setMatrixAt(i, at);
    });
    this.scene.add(bodies, heads, this.arms);

    this.pieces = Array.from({ length: LOTS }, () => ({ x: (rnd() - 0.5) * 5, y: rnd() * 3.6, z: -3.4 + rnd() * 5.4, spin: rnd() * 6 }))
      .map((c, i) => (i < SOME && Math.abs(c.x) < 0.75 ? { ...c, x: c.x + Math.sign(c.x) * 0.75 } : c)); // not in front of her
    this.confetti = many(new TetrahedronGeometry(0.035), flat(), this.pieces.map((_, i) => CONFETTI[i % CONFETTI.length]));
    this.confetti.count = SOME;
    this.scene.add(this.confetti);
  }

  /** She comes in: the curtain is closed and opens. */
  enter() {
    this.open = 0;
    this.confetti.count = SOME;
    this.thrill();
    this.rig.cut(0); // behind her, out into the hall
  }

  get thrilled(): boolean {
    return this.time < this.until;
  }

  /** The guests clap faster for a moment. */
  thrill() {
    this.until = this.time + 3;
  }

  /** Long applause for the rating, and a rain of confetti for five stars. */
  celebrate(fiveStars: boolean) {
    this.until = this.time + 8;
    if (fiveStars) this.confetti.count = LOTS;
  }

  update(dt: number) {
    this.time += dt;
    this.open = Math.min(1, this.open + dt / 1.4);
    const drawn = 1 - 0.84 * (1 - (1 - this.open) ** 3);
    for (const half of this.curtains) half.scale.x = drawn;

    const fast = this.thrilled;
    const arm = new Object3D();
    const m = new Matrix4();
    this.guests.forEach((g, i) => {
      g.phase += dt * g.speed * (fast ? 17 : 5);
      const apart = 0.22 + (0.5 + 0.5 * Math.sin(g.phase)) * (fast ? 0.65 : 0.4);
      for (const side of [0, 1]) {
        const k = side ? 1 : -1;
        arm.position.set(k * 0.17, 0.1, 0.02);
        arm.rotation.set(-0.45, k * (apart - 0.7), 0, 'YXZ');
        arm.updateMatrix();
        this.arms.setMatrixAt(i * 2 + side, m.multiplyMatrices(g.at, arm.matrix));
      }
    });
    this.arms.instanceMatrix.needsUpdate = true;

    this.pieces.forEach((c, i) => {
      c.y -= dt * (this.confetti.count === LOTS ? 0.5 : 0.16);
      if (c.y < -0.5) c.y = 3.6;
      c.spin += dt;
      arm.position.set(c.x, c.y, c.z);
      arm.rotation.set(c.spin, c.spin * 0.7, i);
      arm.updateMatrix();
      this.confetti.setMatrixAt(i, arm.matrix);
    });
    this.confetti.instanceMatrix.needsUpdate = true;

    const { x, z } = this.walker;
    this.sun.position.set(x + 2.4, 3.6, z + 3.2);
    this.sun.target.position.set(x, 0.6, z);
    // the buttons cover the lower part, so she stands higher in the picture
    const phone = this.rig.camera.aspect < 1;
    this.rig.follow({ x, y: phone ? 0.75 : 0.78, z, far: phone ? 3.4 : 3.1, fov: phone ? 58 : 52, beside: 0, dodge: false, bounds: CAMERA }, dt);
  }
}
