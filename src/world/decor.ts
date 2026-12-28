import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, PlaneGeometry, TorusGeometry } from 'three';
import type { ThemeId } from '../data/types';
import { Builder, dice } from './build';
import { BACK, SIDE } from './stations';

/** Neutral on purpose: the colours and clothes of a theme are for her to find. */
const STONE = '#d6cabd';
const SHADE = '#b5a597';
const WOOD = '#a98f7b';
const PALE = '#efe6da';
const IRON = '#7b6f68';
const DIM = '#97897f';

const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const rod = (top: number, bottom: number, h: number, n = 8) => new CylinderGeometry(top, bottom, h, n);
/** a surface that is bent like cloth */
function cloth(w: number, h: number, wide: number, high: number, bend: (x: number, y: number) => number): BufferGeometry {
  const g = new PlaneGeometry(w, h, wide, high);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, bend(p.getX(i), p.getY(i)));
  return g;
}

/** A castle hall: columns with arches along the back wall, banners and candle rings. */
function castle(b: Builder) {
  for (const x of [-6.3, -2.1, 2.1, 6.3]) {
    b.add(box(0.5, 0.3, 0.3), SHADE, [x, 2.55, 0.16 - BACK]).add(rod(0.17, 0.17, 1.9, 10), STONE, [x, 3.65, 0.18 - BACK]).add(box(0.5, 0.2, 0.36), SHADE, [x, 4.68, 0.18 - BACK]);
  }
  for (const x of [-4.2, 0, 4.2]) {
    b.add(new TorusGeometry(2.1, 0.13, 5, 18, Math.PI), STONE, [x, 4.75, 0.16 - BACK]);
    b.add(cloth(0.95, 1.5, 6, 3, (u) => Math.sin(u * 12) * 0.04), PALE, [x, 4.0, 0.12 - BACK]);
    b.add(new ConeGeometry(0.48, 0.4, 4, 1).rotateX(Math.PI).scale(1, 1, 0.12), PALE, [x, 3.06, 0.12 - BACK]);
    b.add(rod(0.03, 0.03, 1.2, 6).rotateZ(Math.PI / 2), WOOD, [x, 4.77, 0.14 - BACK]);
    b.add(new TorusGeometry(0.2, 0.045, 5, 12), SHADE, [x, 4.05, 0.18 - BACK]);
  }
  for (const z of [-3, 1]) {
    b.add(new TorusGeometry(0.85, 0.05, 5, 16).rotateX(Math.PI / 2), WOOD, [0, 4.0, z]).add(rod(0.015, 0.015, 4, 4), IRON, [0, 6.0, z]);
    for (let i = 0; i < 8; i++) {
      const [x, y] = [Math.cos((i * Math.PI) / 4) * 0.85, Math.sin((i * Math.PI) / 4) * 0.85];
      b.add(rod(0.035, 0.035, 0.18, 6), PALE, [x, 4.12, z + y]).add(new ConeGeometry(0.028, 0.09, 5), '#fff0d0', [x, 4.26, z + y]);
    }
  }
  for (const k of [-1, 1]) b.add(new TorusGeometry(2.7, 0.03, 4, 28).rotateX(Math.PI / 2).scale(1, 0.4, 1), k < 0 ? SHADE : STONE, [0, 0.016, -1]);
}

/** An old attic at night: cobwebs, a bare tree, hanging cloths and bats. */
function attic(b: Builder) {
  const rnd = dice(23);
  for (const k of [-1, 1]) {
    // cobweb across the upper corner
    for (let ray = 0; ray < 5; ray++) {
      const a = (ray / 4) * (Math.PI / 2);
      b.add(box(1.9, 0.018, 0.018).translate(-k * 0.95, 0, 0).rotateZ(k * a), PALE, [k * (SIDE - 0.04), 5.2, 0.1 - BACK]);
    }
    for (const r of [0.55, 1.05, 1.55]) b.add(new TorusGeometry(r, 0.011, 3, 8, Math.PI / 2).rotateZ(k < 0 ? -Math.PI / 2 : Math.PI), PALE, [k * (SIDE - 0.04), 5.2, 0.1 - BACK]);
    // bare branches behind the plants
    const x = k * (SIDE - 0.3);
    b.add(rod(0.05, 0.1, 2.2, 6), IRON, [x, 3.0, 0.22 - BACK]);
    for (let i = 0; i < 6; i++) {
      const long = 0.7 + rnd() * 0.6;
      b.add(rod(0.012, 0.04, long, 5).translate(0, long / 2, 0).rotateZ(k * (0.5 + rnd() * 0.8)), IRON, [x, 2.7 + i * 0.26, 0.22 - BACK]);
    }
  }
  for (const [x, w] of [[-4.2, 2.6], [0.2, 2.2], [4.3, 2.5]]) {
    // torn cloth hanging over a beam
    b.add(cloth(w, 1.3, 14, 4, (u, y) => Math.sin(u * 7) * 0.06 + (0.65 - y) * 0.05), SHADE, [x, 4.1, 0.2 - BACK]);
    for (let i = 0; i < 7; i++) {
      const long = 0.2 + rnd() * 0.45;
      b.add(new ConeGeometry(w / 14, long, 3).rotateX(Math.PI).scale(1, 1, 0.2), SHADE, [x - w / 2 + (i + 0.5) * (w / 7), 3.46 - long / 2, 0.24 - BACK]);
    }
  }
  b.add(box(2 * SIDE, 0.2, 0.2), WOOD, [0, 4.8, 0.16 - BACK]);
  for (let i = 0; i < 9; i++) {
    const [x, y, z, s] = [(rnd() - 0.5) * 10, 3.5 + rnd() * 1.6, -7 + rnd() * 6, 0.7 + rnd() * 0.5];
    b.add(new IcosahedronGeometry(0.07 * s, 0).scale(0.8, 1.2, 0.8), IRON, [x, y, z]);
    for (const k of [-1, 1]) b.add(new ConeGeometry(0.12 * s, 0.34 * s, 3).rotateZ((-k * Math.PI) / 2 + k * 0.35).scale(1, 1, 0.15), IRON, [x + k * 0.2 * s, y + 0.05, z]);
  }
}

/** A building site: scaffolding, a wall half built, a ladder, crates and a crane hook. */
function site(b: Builder) {
  const beam = (w: number, x: number, y: number) => b.add(rod(0.045, 0.045, w, 6).rotateZ(Math.PI / 2), DIM, [x, y, 0.3 - BACK]);
  for (let x = -6.4; x <= 6.41; x += 1.6) b.add(rod(0.045, 0.045, 3.1, 6), DIM, [x, 4.2, 0.3 - BACK]);
  for (const y of [2.75, 4.1, 5.5]) beam(12.9, 0, y);
  for (const y of [2.85, 4.2]) b.add(box(12.6, 0.06, 0.34), WOOD, [0, y, 0.24 - BACK]);
  for (const x of [-5.6, -0.8, 4.0]) b.add(rod(0.03, 0.03, 2.05, 5).rotateZ(0.86), DIM, [x + 0.8, 3.45, 0.36 - BACK]);
  // bricks, laid on the planks
  const rnd = dice(5);
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - row * 1.5; i++)
    b.add(box(0.36, 0.17, 0.16), rnd() > 0.5 ? STONE : SHADE, [-5.9 + i * 0.4 + (row % 2) * 0.2, 4.33 + row * 0.19, 0.24 - BACK]);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++)
    b.add(box(0.36, 0.17, 0.16), rnd() > 0.5 ? STONE : SHADE, [2.4 + i * 0.4 + row * 0.2, 2.98 + row * 0.19, 0.24 - BACK]);
  // ladder on the wall
  for (const k of [-1, 1]) b.add(box(0.06, 3.6, 0.05), WOOD, [1.2 + k * 0.24, 4.6, 0.52 - BACK]);
  for (let i = 0; i < 10; i++) b.add(box(0.46, 0.045, 0.045), WOOD, [1.2, 3.0 + i * 0.35, 0.52 - BACK]);
  // hook of a crane
  b.add(rod(0.02, 0.02, 3.2, 4), IRON, [0, 6.0, -2.5]).add(box(0.34, 0.3, 0.2), DIM, [0, 4.35, -2.5]).add(new TorusGeometry(0.17, 0.045, 5, 10, Math.PI * 1.4).rotateZ(Math.PI * 0.8), IRON, [0, 4.05, -2.5]);
  // crates and planks in the front corner
  for (const [x, y, s] of [[6.75, 0.2, 0.4], [6.77, 0.58, 0.34]]) b.add(box(s * 0.7, s, s), WOOD, [x, y, 1.0]).add(box(s * 0.74, 0.05, s * 1.06), PALE, [x, y + s * 0.3, 1.0]);
}

const DECOR: Partial<Record<ThemeId, (b: Builder) => void>> = { prinzessin: castle, geist: attic, bauarbeiterin: site };

/** What makes the dressing room look like the theme. */
export function decorate(theme: ThemeId): Group {
  const group = new Group();
  const build = DECOR[theme];
  if (!build) return group;
  const b = new Builder();
  build(b);
  return group.add(b.build(false));
}
