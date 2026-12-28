import { type BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshLambertMaterial, SRGBColorSpace, Sprite, SpriteMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Hex } from '../data/types';

const COLORED = new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide });

/** Collects still parts of many colours and draws them all at once. */
export class Builder {
  private parts: BufferGeometry[] = [];
  private origin = [0, 0];

  /** Everything added from here on is moved by this much. */
  shift(x: number, z: number): this {
    this.origin = [x, z];
    return this;
  }

  add(geometry: BufferGeometry, color: Hex, at: [number, number, number] = [0, 0, 0], turnY = 0, shade?: (i: number) => number): this {
    const g = (geometry.index ? geometry.toNonIndexed() : geometry).rotateY(turnY).translate(at[0] + this.origin[0], at[1], at[2] + this.origin[1]);
    g.deleteAttribute('uv');
    const colors: number[] = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      // one shade per triangle gives the folded paper look
      const c = new Color(color).offsetHSL(0, 0, shade?.(Math.floor(i / 3)) ?? 0);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    this.parts.push(g);
    return this;
  }

  /** Walls and floors only catch shadows, they do not throw any. */
  build(throws = true): Mesh {
    const m = new Mesh(mergeGeometries(this.parts), COLORED);
    m.castShadow = throws;
    m.receiveShadow = true;
    return m;
  }
}

/** A repeatable random number, so the paper looks the same every time. */
export function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** A sign that always faces the viewer. */
export function sign(text: string): Sprite {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 112 });
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff7ea';
  g.beginPath();
  g.roundRect(6, 6, 500, 100, 50);
  g.fill();
  g.fillStyle = '#4a3340';
  g.font = '600 50px ui-rounded, "Segoe UI", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 60, 460);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(new SpriteMaterial({ map, alphaTest: 0.5 }));
  sprite.scale.set(0.96, 0.21, 1);
  return sprite;
}
