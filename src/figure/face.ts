import { CanvasTexture, Color, SRGBColorSpace } from 'three';
import type { Hex } from '../data/types';

const SIZE = 512;
const EYE = '#2f8fa8';
const hex = (c: Color) => `#${c.getHexString()}`;

/** Paints the face of the reference figure. Brows follow the hair colour. */
export class Face {
  private canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  readonly texture = new CanvasTexture(this.canvas);
  private painted?: Hex;

  constructor() {
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 4;
  }

  paint(hairColor: Hex) {
    if (this.painted === hairColor) return;
    this.painted = hairColor;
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
    const [a, b, y] = [104, 106, 520];
    for (const k of [-1, 1]) {
      const x = 512 + k * 190;
      g.save();
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.clip();
      const iris = g.createLinearGradient(0, y - b, 0, y + b);
      iris.addColorStop(0, hex(new Color(EYE).multiplyScalar(0.3)));
      iris.addColorStop(1, hex(new Color(EYE).lerp(new Color('#fff'), 0.35)));
      const ex = x - k * 8;
      oval(ex, y + 4, a * 0.72, b * 0.8, iris);
      oval(ex, y + 2, a * 0.36, b * 0.42, '#120a1c');
      oval(ex - a * 0.25, y - b * 0.32, a * 0.22, b * 0.2, '#fff');
      oval(ex + a * 0.25, y + b * 0.35, a * 0.11, b * 0.1, 'rgba(255,255,255,.9)');
      g.fillStyle = 'rgba(60,20,60,.22)';
      g.fillRect(x - a, y - b, 2 * a, b * 0.35);
      g.restore();

      g.strokeStyle = '#24121c';
      g.lineWidth = 20;
      g.beginPath();
      g.ellipse(x, y + 4, a + 4, b + 4, 0, Math.PI * 1.06, Math.PI * 1.94);
      g.stroke();
      g.lineWidth = 13;
      for (let i = 0; i < 3; i++) {
        const t = k > 0 ? -0.12 - i * 0.27 : Math.PI + 0.12 + i * 0.27;
        const [lx, ly] = [x + Math.cos(t) * (a + 4), y + Math.sin(t) * (b + 4)];
        g.beginPath();
        g.moveTo(lx, ly);
        g.quadraticCurveTo(lx + k * 26, ly - 6, lx + k * (42 - i * 6), ly - 28 - i * 6);
        g.stroke();
      }
      g.strokeStyle = hex(new Color(hairColor).multiplyScalar(0.65));
      g.lineWidth = 16;
      g.beginPath();
      g.moveTo(x - k * 70, y - b - 46);
      g.quadraticCurveTo(x + k * 20, y - b - 84, x + k * 88, y - b - 42);
      g.stroke();
      const blush = g.createRadialGradient(x + k * 50, y + 190, 5, x + k * 50, y + 190, 95);
      blush.addColorStop(0, 'rgba(255,85,130,.5)');
      blush.addColorStop(1, 'rgba(255,85,130,0)');
      oval(x + k * 50, y + 190, 100, 95, blush);
    }
    const m = 790;
    g.save();
    g.translate(512, m);
    g.scale(1.45, 1.35);
    g.translate(-512, -m);
    g.fillStyle = '#d92f62';
    g.beginPath();
    g.moveTo(420, m - 14);
    g.quadraticCurveTo(470, m - 24, 492, m - 22);
    g.quadraticCurveTo(512, m - 10, 532, m - 22);
    g.quadraticCurveTo(554, m - 24, 604, m - 14);
    g.quadraticCurveTo(512, m + 88, 420, m - 14);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(448, m - 3);
    g.quadraticCurveTo(512, m + 8, 576, m - 3);
    g.quadraticCurveTo(512, m + 42, 448, m - 3);
    g.fill();
    g.restore();
    g.strokeStyle = 'rgba(150,60,50,.45)';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(512, 695, 20, 0.5, Math.PI - 0.5);
    g.stroke();
    this.texture.needsUpdate = true;
  }
}
