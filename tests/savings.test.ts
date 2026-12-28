import { beforeEach, expect, test } from 'vitest';
import { DANCES } from '../src/data/dances';
import { Savings } from '../src/logic/savings';
import { fakeStore } from './fake-store';

const macarena = DANCES.find(d => d.id === 'macarena')!;
let s: Savings;
beforeEach(() => {
  const store = fakeStore();
  s = new Savings(() => store);
});

test.each(['', 'kein json', '[]', 'null', '{"stars":-5,"bought":"x"}', '{"stars":"9"}', '{"stars":1.5}'])(
  'damaged data %j starts fresh', raw => {
    const damaged = new Savings(() => fakeStore(raw));
    expect(damaged.get()).toEqual({ stars: 0, bought: [], music: { on: true, level: 0.7 }, sounds: { on: true, level: 0.7 }, name: '' });
    expect(damaged.owns('floss')).toBe(true);
  });

test('blocked storage still counts stars', () => {
  const blocked = new Savings(() => { throw new Error('blocked'); });
  blocked.add(4);
  expect(blocked.get().stars).toBe(4);
});

test('full storage still counts stars', () => {
  const full = { ...fakeStore(), setItem: () => { throw new Error('full'); } };
  const savings = new Savings(() => full);
  savings.add(4);
  savings.add(3);
  expect(savings.get().stars).toBe(7);
});

test('buying costs stars once', () => {
  s.add(7);
  expect(s.owns('macarena')).toBe(false);
  expect(s.buy(macarena)).toBe('gekauft');
  expect(s.buy(macarena)).toBe('schon-da');
  expect(s.get().stars).toBe(2);
  expect(s.owns('macarena')).toBe(true);
});

test('too few stars', () => {
  s.add(2);
  expect(s.buy(macarena)).toEqual({ missing: 3 });
  expect(s.get().stars).toBe(2);
});

test('two tabs share one store', () => {
  const store = fakeStore();
  const [a, b] = [new Savings(() => store), new Savings(() => store)];
  a.add(5);
  b.add(3);
  a.buy(macarena);
  expect(b.get()).toMatchObject({ stars: 3, bought: ['macarena'] });
});

test('a bought dance this version does not know is kept', () => {
  const store = fakeStore('{"stars":9,"bought":["renegade"],"music":true}');
  new Savings(() => store).buy(macarena);
  expect(new Savings(() => store).get()).toEqual({ stars: 4, bought: ['renegade', 'macarena'], music: { on: true, level: 0.7 }, sounds: { on: true, level: 0.7 }, name: '' });
});

test('her name is remembered, trimmed and kept short', () => {
  const store = fakeStore('{"stars":3,"bought":[],"music":true}');
  new Savings(() => store).setName('  Eine sehr lange Beispielspielerin ');
  expect(new Savings(() => store).get()).toMatchObject({ stars: 3, name: 'Eine sehr lange Beis' });
  new Savings(() => store).setName('   ');
  expect(new Savings(() => store).get().name).toBe('');
});

test('a damaged name is ignored', () => {
  expect(new Savings(() => fakeStore('{"stars":3,"name":7}')).get()).toMatchObject({ stars: 3, name: '' });
});

test('volumes saved by the first version still count', () => {
  const old = new Savings(() => fakeStore('{"stars":3,"bought":["macarena"],"music":false}'));
  expect(old.get().music).toEqual({ on: false, level: 0.7 });
  expect(old.get().sounds).toEqual({ on: true, level: 0.7 });
  expect(old.get().stars).toBe(3);
  expect(old.owns('macarena')).toBe(true);
});

test.each(['{"on":true,"level":2}', '{"on":true,"level":-1}', '{"on":true,"level":"laut"}', '7', 'null'])('damaged volume %s falls back', raw => {
  const damaged = new Savings(() => fakeStore(`{"sounds":${raw}}`));
  expect(damaged.get().sounds).toEqual({ on: true, level: 0.7 });
});

test('volumes are kept', () => {
  const store = fakeStore();
  new Savings(() => store).setVolume('sounds', { on: false, level: 0.2 });
  expect(new Savings(() => store).get().sounds).toEqual({ on: false, level: 0.2 });
  expect(new Savings(() => store).get().music).toEqual({ on: true, level: 0.7 });
});
