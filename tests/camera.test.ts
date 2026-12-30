import { expect, test } from 'vitest';
import { fitDistance, type Follow, fromCamera, Rig, room } from '../src/world/camera';

test.each([0.46, 1, 1.78])('height and width both fit at aspect %s', aspect => {
  const d = fitDistance(2, 1.2, 30, aspect);
  const seenHeight = 2 * d * Math.tan((15 * Math.PI) / 180);
  expect(seenHeight).toBeGreaterThanOrEqual(2 - 1e-9);
  expect(seenHeight * aspect).toBeGreaterThanOrEqual(1.2 - 1e-9);
  // and no further away than needed
  expect(Math.min(seenHeight / 2, (seenHeight * aspect) / 1.2)).toBeCloseTo(1);
});

const push = (x: number, z: number, yaw: number) => {
  const { x: dx, z: dz } = fromCamera({ x, z, jump: false }, yaw);
  return [dx, dz];
};
const near = ([x, z]: number[], [wx, wz]: number[]) => {
  expect(x).toBeCloseTo(wx);
  expect(z).toBeCloseTo(wz);
};

test('up is always away from the camera', () => {
  for (const yaw of [0, 1, Math.PI / 2, Math.PI, -2]) near(push(0, -1, yaw), [Math.sin(yaw), Math.cos(yaw)]);
});

test('right is right in the picture', () => {
  near(push(1, 0, Math.PI), [1, 0]); // looking at the closets
  near(push(1, 0, 0), [-1, 0]); // looking the other way
});

const HALL = { minX: -6, maxX: 6, minZ: -8, maxZ: 9 };
test('space behind the camera', () => {
  expect(room(0, 0, Math.PI, HALL)).toBeCloseTo(9);
  expect(room(-5, 0, Math.PI / 2, HALL)).toBeCloseTo(1);
  expect(room(-6.4, 0, Math.PI / 2, HALL)).toBe(0);
});

const her = (x: number, z: number): Follow => ({ x, y: 1.2, z, far: 3, fov: 48, beside: 0, dodge: true, bounds: HALL });

test('swings behind her when she walks to the side', () => {
  const rig = new Rig();
  rig.cut(Math.PI);
  for (let i = 0; i < 240; i++) rig.trail(Math.PI / 2, 1.9, 1 / 60);
  expect(rig.yaw).toBeCloseTo(Math.PI / 2, 1);
});

test('does not spin when she comes towards it', () => {
  const rig = new Rig();
  rig.cut(Math.PI);
  for (let i = 0; i < 120; i++) rig.trail(0, 1.9, 1 / 60);
  expect(rig.yaw).toBeCloseTo(Math.PI);
});

test.each([[-6.4, 0, Math.PI / 2], [6.4, 0, -Math.PI / 2], [0, -8.3, 0], [-6.4, -8.3, 0.8], [6.4, 5.4, -Math.PI / 2]])(
  'at the wall (%s, %s) it finds a place at eye level inside the room', (x, z, yaw) => {
    const rig = new Rig();
    rig.cut(yaw);
    for (let i = 0; i < 180; i++) {
      rig.follow(her(x, z), 1 / 60);
      const p = rig.camera.position;
      expect(p.x).toBeGreaterThanOrEqual(HALL.minX);
      expect(p.x).toBeLessThanOrEqual(HALL.maxX);
      expect(p.z).toBeGreaterThanOrEqual(HALL.minZ);
      expect(p.y).toBeLessThan(1.7); // never from above
    }
    expect(Math.hypot(rig.camera.position.x - x, rig.camera.position.z - z)).toBeGreaterThan(1.5);
  });

test('comes round to the front for a pose, until the player looks around', () => {
  const rig = new Rig();
  rig.cut(0);
  rig.turnTo(Math.PI);
  for (let i = 0; i < 180; i++) rig.follow({ ...her(0, 0), dodge: false }, 1 / 60);
  expect(rig.camera.position.z).toBeGreaterThan(2.5);
  rig.look(1);
  const yaw = rig.yaw;
  rig.follow({ ...her(0, 0), dodge: false }, 1 / 60);
  expect(rig.yaw).toBe(yaw);
});
