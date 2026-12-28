import { Box3, Color, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { THEMES } from '../src/data/themes';
import { decorate } from '../src/world/decor';
import { AREA, STATIONS } from '../src/world/stations';

const meshes = (theme: (typeof THEMES)[number]['id']) => {
  const found: Mesh[] = [];
  decorate(theme).traverse(o => { if (o instanceof Mesh) found.push(o); });
  return found;
};

test('every theme has its own decoration', () => {
  const sizes = THEMES.map(t => meshes(t.id).reduce((n, m) => n + m.geometry.attributes.position.count, 0));
  expect(Math.min(...sizes)).toBeGreaterThan(200);
  expect(new Set(sizes).size).toBe(THEMES.length);
});

test.each(THEMES)('$name: neutral colours only, so the room gives nothing away', ({ id }) => {
  for (const { geometry } of meshes(id)) {
    const c = geometry.attributes.color;
    for (let i = 0; i < c.count; i++) {
      const { r, g, b } = new Color(c.getX(i), c.getY(i), c.getZ(i)).getRGB({ r: 0, g: 0, b: 0 }, 'srgb');
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.3);
    }
  }
});

test.each(THEMES)('$name: nothing stands in her way or before a station', ({ id }) => {
  const p = new Vector3();
  for (const mesh of meshes(id)) {
    const at = mesh.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i);
      if (p.y > 2.6 || p.y < 0.03) continue; // above her head or flat on the floor
      const walkable = p.x > AREA.minX - 0.1 && p.x < AREA.maxX + 0.1 && p.z > AREA.minZ - 0.1 && p.z < AREA.maxZ + 0.1;
      expect(walkable, `${p.x.toFixed(2)} ${p.z.toFixed(2)}`).toBe(false);
      for (const s of STATIONS) expect(Math.hypot(p.x - s.x, p.z - s.z), s.id).toBeGreaterThan(0.6);
    }
  }
});

test('decorations are light', () => THEMES.forEach(({ id }) => {
  expect(meshes(id).length).toBeLessThanOrEqual(2);
  expect(new Box3().setFromObject(decorate(id)).isEmpty()).toBe(false);
}));
