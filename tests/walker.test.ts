import { expect, test } from 'vitest';
import { AREA as ROOM, nearest, STATIONS } from '../src/world/stations';
import { step, type Walker } from '../src/world/walker';

const start = (): Walker => ({ x: 0, z: 0, y: 0, vy: 0, facing: 0 });
const none = { x: 0, z: 0, jump: false };
const run = (w: Walker, input: typeof none, seconds: number, dt = 1 / 60) => {
  const seen = { walking: false, landed: 0, arrived: 0 };
  for (let t = 0; t < seconds - 1e-9; t += dt) {
    const r = step(w, input, dt, ROOM);
    seen.walking ||= r.walking;
    seen.landed += Number(r.landed);
    seen.arrived += Number(r.arrived);
  }
  return seen;
};

test('stops at the wall', () => {
  const w = start();
  run(w, { ...none, x: 1 }, 5);
  expect(w.x).toBe(ROOM.maxX);
});

test('diagonal is not faster', () => {
  const w = start();
  run(w, { x: 1, z: 1, jump: false }, 1);
  expect(Math.hypot(w.x, w.z)).toBeCloseTo(ROOM.speed, 1);
});

test('half a push walks half as fast', () => {
  const w = start();
  run(w, { ...none, x: 0.5 }, 1);
  expect(w.x).toBeCloseTo(ROOM.speed / 2, 1);
});

test('walks to a target and arrives once', () => {
  const w = { ...start(), target: { x: 1, z: -1 } };
  const seen = run(w, none, 3);
  expect(w.x).toBeCloseTo(1);
  expect(w.z).toBeCloseTo(-1);
  expect(seen.arrived).toBe(1);
  expect(w.target).toBeUndefined();
});

test('input cancels the target', () => {
  const w: Walker = { ...start(), target: { x: 1, z: -1 } };
  step(w, { ...none, x: -1 }, 1 / 60, ROOM);
  expect(w.target).toBeUndefined();
  expect(w.x).toBeLessThan(0);
});

test('a jump lands at 0 and cannot be repeated in the air', () => {
  const w = start();
  let top = 0;
  let landed = 0;
  for (let i = 0; i < 60; i++) { // holds the button for a second: one jump of 0.65 s, then the next one starts
    landed += Number(step(w, { ...none, jump: i < 30 }, 1 / 60, ROOM).landed);
    top = Math.max(top, w.y);
  }
  expect(top).toBeGreaterThan(0.4);
  expect(top).toBeLessThan(0.56);
  expect(landed).toBe(1);
  expect(w.y).toBe(0);
});

test('a 30 second pause moves her no further than a twentieth of a second', () => {
  const w = start();
  step(w, { ...none, x: 1 }, 30, ROOM);
  expect(w.x).toBeLessThanOrEqual(ROOM.speed * 0.05 + 1e-9);
});

test('she looks where she walks', () => {
  const w = start();
  run(w, { ...none, x: 1 }, 1);
  expect(w.facing).toBeCloseTo(Math.PI / 2, 1);
});

test.each(STATIONS)('$name can be reached and is the nearest station there', s => {
  const w = { ...start(), target: { x: s.x, z: s.z } };
  expect(run(w, none, 5).arrived).toBe(1);
  expect(nearest(w.x, w.z)?.id).toBe(s.id);
});

test('nothing is near in the middle of the room', () => expect(nearest(0, 0)).toBeUndefined());

test('the corner beside the Tanzecke still belongs to it', () => expect(nearest(ROOM.minX, ROOM.maxZ)?.id).toBe('tanzecke'));

test('the room has space to walk around', () => {
  expect(ROOM.maxX - ROOM.minX).toBeGreaterThanOrEqual(12);
  expect(ROOM.maxZ - ROOM.minZ).toBeGreaterThanOrEqual(13);
});
