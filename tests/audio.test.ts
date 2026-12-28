import { beforeEach, expect, test, vi } from 'vitest';
import { type Effect, EFFECTS, Sound } from '../src/audio';

const param = (value: number) => ({
  value,
  setTargetAtTime(v: number) { this.value = v; }, setValueAtTime(v: number) { this.value = v; },
  linearRampToValueAtTime(v: number) { this.value = v; }, exponentialRampToValueAtTime(v: number) { this.value = v; },
});

/** Behaves like a browser's AudioContext, as far as the game needs it. */
class FakeContext {
  state = 'suspended';
  currentTime = 0;
  sampleRate = 8000;
  destination = {};
  gains: { gain: ReturnType<typeof param> }[] = [];
  songs: { playing: boolean; of: string }[] = [];
  effects = 0;
  resume = async () => { this.state = 'running'; };
  suspend = async () => { this.state = 'suspended'; };
  decodeAudioData = async (d: ArrayBuffer) => ({ duration: 10, of: new TextDecoder().decode(d) });
  private node = (more: object) => ({ connect: (x: unknown) => x, disconnect() {}, ...more });
  createGain = () => { const g = this.node({ gain: param(1) }) as unknown as FakeContext['gains'][0]; this.gains.push(g); return g; };
  createBiquadFilter = () => this.node({ frequency: param(0), Q: param(0), type: '' });
  createOscillator = () => this.node({ frequency: param(0), type: '', start: () => { this.effects++; }, stop() {} });
  createBuffer = (_c: number, n: number) => ({ duration: n / 8000, getChannelData: () => new Float32Array(n) });
  createBufferSource = () => {
    const song = { playing: false, of: '' };
    return {
      connect: (x: unknown) => x,
      set buffer(b: { of?: string }) { song.of = b.of ?? ''; }, loop: false,
      start: () => { if (!song.of) this.effects++; else { song.playing = true; this.songs.push(song); } }, stop: () => { song.playing = false; },
    };
  };
  get playing() { return this.songs.filter(s => s.playing).map(s => s.of); }
}

let context: FakeContext;
let page: EventTarget & { hidden: boolean };
const sound = () => new Sound(() => context as unknown as AudioContext);
const unlocked = async () => { const s = sound(); s.unlock(); await Promise.resolve(); return s; };
const hide = (hidden: boolean) => { page.hidden = hidden; page.dispatchEvent(new Event('visibilitychange')); };
const settled = () => new Promise(done => setTimeout(done, 5));
const UMKLEIDE = 'musik/umkleide.mp3';
const LAUFSTEG = 'musik/laufsteg.mp3';

beforeEach(() => {
  context = new FakeContext();
  page = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal('document', page);
  vi.stubGlobal('fetch', async (url: string) => new Response(url));
});

test.each(['music', 'sounds'] as const)('%s: off means silence, also at full level', async which => {
  const s = sound();
  s.setVolume(which, { on: false, level: 1 });
  s.unlock();
  const [music, sounds] = context.gains;
  const mine = which === 'music' ? music : sounds;
  expect(mine.gain.value).toBe(0);
  s.setVolume(which, { on: true, level: 0.5 });
  const half = mine.gain.value;
  expect(half).toBeGreaterThan(0);
  s.setVolume(which, { on: true, level: 1 });
  expect(mine.gain.value).toBeGreaterThan(half);
  s.setVolume(which, { on: true, level: 0 });
  expect(mine.gain.value).toBe(0);
});

test('a hidden page suspends, a visible page resumes', async () => {
  await unlocked();
  hide(true);
  expect(context.state).toBe('suspended');
  hide(false);
  expect(context.state).toBe('running');
});

test('an interrupted context resumes on the next tap', async () => {
  await unlocked();
  context.state = 'interrupted'; // a phone call on an iPhone; for a finger only lifting it counts as a tap
  page.dispatchEvent(new Event('pointerup'));
  expect(context.state).toBe('running');
});

test('a song asked for before the first tap plays after it', async () => {
  const s = sound();
  s.song('umkleide');
  s.unlock();
  await settled();
  expect(context.playing).toEqual([UMKLEIDE]);
});

test('songs change over', async () => {
  const s = await unlocked();
  s.song('umkleide');
  await settled();
  expect(context.playing).toEqual([UMKLEIDE]);
  s.song('laufsteg');
  await settled();
  expect(context.playing).toEqual([LAUFSTEG]);
  s.song();
  expect(context.playing).toEqual([]);
});

test('a quick change while both still load plays only the last one', async () => {
  const s = await unlocked();
  for (const id of ['umkleide', 'laufsteg', 'umkleide', 'laufsteg'] as const) s.song(id);
  await settled();
  expect(context.playing).toEqual([LAUFSTEG]);
});

test('leaving before it is loaded means it never starts', async () => {
  const s = await unlocked();
  s.song('laufsteg');
  s.song();
  await settled();
  expect(context.songs).toHaveLength(0);
});

test('plays once, however often it is asked to', async () => {
  const s = await unlocked();
  s.song('laufsteg');
  s.song('laufsteg');
  await settled();
  s.song('laufsteg');
  await settled();
  expect(context.songs).toHaveLength(1);
});

test('a song that cannot be loaded is tried again next time', async () => {
  vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
  const s = await unlocked();
  s.song('laufsteg');
  await settled();
  expect(context.songs).toHaveLength(0);
  vi.stubGlobal('fetch', async (url: string) => new Response(url));
  s.song('laufsteg');
  await settled();
  expect(context.playing).toEqual([LAUFSTEG]);
});

test('a browser without sound does not stop the game', () => {
  const s = new Sound(() => { throw new Error('no sound'); });
  s.unlock();
  s.song('laufsteg');
  s.play('sprung');
  s.clap(1);
});

test.each(EFFECTS)('effect %s makes a sound once there was a tap', async (effect: Effect) => {
  const s = sound();
  s.play(effect);
  expect(context.effects).toBe(0);
  s.unlock();
  await Promise.resolve();
  const before = context.effects; // the applause runs all the time, turned down
  s.play(effect);
  expect(context.effects).toBeGreaterThan(before);
});

test('effects do not pile up while the page is away', async () => {
  const s = await unlocked();
  hide(true);
  const before = context.effects;
  s.play('sprung');
  expect(context.effects).toBe(before);
});
