import { CanvasTexture, Color, SRGBColorSpace } from 'three';
import { BROWS, EYES, type Features } from '../data/face';
import type { Hex } from '../data/types';

const SIZE = 512;
const hex = (c: Color) => `#${c.getHexString()}`;
const rgba = (color: Hex, alpha: number) => `rgba(${[1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)).join(',')},${alpha})`;

/** Paints her face. Brows follow the hair colour. */
export class Face {
  private canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  readonly texture = new CanvasTexture(this.canvas);
  private painted?: string;

  constructor() {
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;
  }

  paint(features: Features, hairColor: Hex) {
    const { eyeColor, lipstick, blush, shadow, lashes } = features;
    const now = JSON.stringify([features, hairColor]);
    if (this.painted === now) return;
    this.painted = now;
    const g = this.canvas.getContext('2d')!;
    g.setTransform(SIZE / 1024, 0, 0, SIZE / 1024, 0, 0); // drawn on a 1024 grid like the reference
    g.clearRect(0, 0, 1024, 1024);
    g.lineCap = g.lineJoin = 'round';
    const oval = (x: number, y: number, a: number, b: number, fill: string | CanvasGradient) => {
      g.fillStyle = fill;
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, 7);
      g.fill();
    };
    const { size: [a, b], lift } = EYES.find(e => e.id === features.eyes)!;
    const brow = BROWS.find(e => e.id === features.brows)!;
    const y = 520;
    for (const k of [-1, 1]) {
      const x = 512 + k * 190;
      if (blush) {
        const glow = g.createRadialGradient(x + k * 50, y + 190, 5, x + k * 50, y + 190, 95);
        glow.addColorStop(0, rgba(blush, 0.5));
        glow.addColorStop(1, rgba(blush, 0));
        oval(x + k * 50, y + 190, 100, 95, glow);
      }
      // the eye is drawn around its own middle and tilted
      g.save();
      g.translate(x, y);
      g.rotate(-k * lift);
      if (shadow) {
        const lid = g.createRadialGradient(0, -b * 0.55, 10, 0, -b * 0.55, a * 1.3);
        lid.addColorStop(0, rgba(shadow, 0.95));
        lid.addColorStop(0.6, rgba(shadow, 0.7));
        lid.addColorStop(1, rgba(shadow, 0));
        oval(k * 8, -b * 0.5, a * 1.28, b * 0.5 + 58, lid);
      }
      g.save();
      g.beginPath();
      g.ellipse(0, 0, a, b, 0, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.clip();
      const iris = g.createLinearGradient(0, -b, 0, b);
      iris.addColorStop(0, hex(new Color(eyeColor).multiplyScalar(0.3)));
      iris.addColorStop(1, hex(new Color(eyeColor).lerp(new Color('#fff'), 0.35)));
      const [ex, r] = [-k * 8, Math.min(a * 0.72, Math.max(b, 78) * 0.8)];
      oval(ex, 4, r, r * 1.1, iris);
      oval(ex, 2, r * 0.5, r * 0.56, '#120a1c');
      oval(ex - r * 0.35, -b * 0.32, r * 0.3, r * 0.26, '#fff');
      oval(ex + r * 0.35, b * 0.35, r * 0.15, r * 0.13, 'rgba(255,255,255,.9)');
      g.fillStyle = 'rgba(60,20,60,.22)';
      g.fillRect(-a, -b, 2 * a, b * 0.35);
      g.restore();

      g.strokeStyle = lashes ?? '#6b4a45';
      g.lineWidth = lashes ? 20 : 9;
      g.beginPath();
      g.ellipse(0, 4, a + 4, b + 4, 0, Math.PI * 1.06, Math.PI * 1.94);
      g.stroke();
      g.lineWidth = 13;
      for (let i = 0; lashes && i < 3; i++) {
        const t = k > 0 ? -0.12 - i * 0.27 : Math.PI + 0.12 + i * 0.27;
        const [lx, ly] = [Math.cos(t) * (a + 4), 4 + Math.sin(t) * (b + 4)];
        g.beginPath();
        g.moveTo(lx, ly);
        g.quadraticCurveTo(lx + k * 26, ly - 6, lx + k * (42 - i * 6), ly - 28 - i * 6);
        g.stroke();
      }
      g.restore();

      const top = y - Math.max(b, 88);
      g.strokeStyle = hex(new Color(hairColor).multiplyScalar(0.65));
      g.lineWidth = brow.width;
      g.beginPath();
      g.moveTo(x - k * 70, top - brow.line[0]);
      g.quadraticCurveTo(x + k * 20, top - brow.line[1], x + k * 88, top - brow.line[2]);
      g.stroke();
    }
    this.mouth(g, features.mouth, lipstick ?? '#c4776b');
    g.strokeStyle = 'rgba(150,60,50,.45)';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(512, 695, 20, 0.5, Math.PI - 0.5);
    g.stroke();
    this.texture.needsUpdate = true;
  }

  /** Drawn around the middle of the mouth. */
  private mouth(g: CanvasRenderingContext2D, id: Features['mouth'], lips: Hex) {
    const shape = (fill: string, from: [number, number], ...curves: [number, number, number, number][]) => {
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(...from);
      for (const c of curves) g.quadraticCurveTo(...c);
      g.fill();
    };
    const line = (color: string, width: number, from: [number, number], ...curves: [number, number, number, number][]) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(...from);
      for (const c of curves) g.quadraticCurveTo(...c);
      g.stroke();
    };
    const dark = hex(new Color(lips).multiplyScalar(0.45));
    g.save();
    g.translate(512, 790);
    g.scale(1.45, 1.35);
    const upper: [number, number, number, number][] = [[-42, -24, -20, -22], [0, -10, 20, -22], [42, -24, 92, -14]];
    if (id === 'laecheln') {
      shape(lips, [-92, -14], ...upper, [0, 88, -92, -14]);
      shape('#fff', [-64, -3], [0, 8, 64, -3], [0, 42, -64, -3]);
    } else if (id === 'zart') {
      shape(lips, [-62, -8], [-26, -20, -12, -18], [0, -10, 12, -18], [26, -20, 62, -8], [0, 38, -62, -8]);
      line(dark, 5, [-66, -10], [0, 16, 66, -10]);
    } else if (id === 'lachen') {
      shape(lips, [-104, -24], [-46, -32, -20, -28], [0, -18, 20, -28], [46, -32, 104, -24], [0, 142, -104, -24]);
      shape('#6d1f2e', [-82, -13], [0, -4, 82, -13], [0, 112, -82, -13]);
      shape('#fff', [-78, -11], [0, -4, 78, -11], [0, 32, -78, -11]);
      shape('#e8788a', [-34, 34], [0, 12, 34, 34], [0, 58, -34, 34]);
    } else if (id === 'voll') {
      shape(lips, [-74, 0], [-34, -36, -16, -32], [0, -20, 16, -32], [34, -36, 74, 0], [36, 46, 0, 44], [-36, 46, -74, 0]);
      line(dark, 5, [-72, 0], [-24, 4, 0, 1], [24, 4, 72, 0]);
      shape('rgba(255,255,255,.4)', [-26, 22], [0, 14, 26, 22], [0, 34, -26, 22]);
    } else {
      shape(lips, [-60, 8], [-22, -12, -6, -12], [8, -8, 20, -16], [50, -24, 86, -32], [40, 48, -60, 8]);
      line(dark, 5, [-64, 8], [30, 24, 92, -36]);
    }
    g.restore();
  }
}
