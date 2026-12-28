import { beforeEach, expect, test, vi } from 'vitest';
import { Song } from '../src/audio';

/** Behaves like a browser's AudioContext, as far as the song needs it. */
class FakeContext {
  state = 'suspended';
  currentTime = 0;
  destination = {};
  started = 0;
  stopped = 0;
  gain = { value: 1, setTargetAtTime(v: number) { this.value = v; } };
  resume = async () => { this.state = 'running'; };
  suspend = async () => { this.state = 'suspended'; };
  decodeAudioData = async () => ({ duration: 10 });
  createGain = () => ({ gain: this.gain, connect: (x: unknown) => x });
  createBufferSource = () => ({ connect: (x: unknown) => x, start: () => { this.started++; }, stop: () => { this.stopped++; }, loop: false, buffer: null });
}

let context: FakeContext;
let page: EventTarget & { hidden: boolean };
const song = () => new Song(() => context as unknown as AudioContext, 'lied.mp3');
const hide = (hidden: boolean) => { page.hidden = hidden; page.dispatchEvent(new Event('visibilitychange')); };

beforeEach(() => {
  context = new FakeContext();
  page = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal('document', page);
  vi.stubGlobal('fetch', async () => new Response(new ArrayBuffer(8)));
});

test('off means gain 0', async () => {
  const s = song();
  s.setOn(false);
  s.unlock();
  await s.play();
  expect(context.gain.value).toBe(0);
  s.setOn(true);
  expect(context.gain.value).toBeGreaterThan(0);
});

test('a hidden page suspends, a visible page resumes', async () => {
  const s = song();
  s.unlock();
  await s.play();
  hide(true);
  expect(context.state).toBe('suspended');
  hide(false);
  expect(context.state).toBe('running');
});

test('an interrupted context resumes on the next tap', async () => {
  const s = song();
  s.unlock();
  await s.play();
  context.state = 'interrupted'; // a phone call on an iPhone; for a finger only lifting it counts as a tap
  page.dispatchEvent(new Event('pointerup'));
  expect(context.state).toBe('running');
});

test('a song that cannot be loaded does not stop the game', async () => {
  vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
  const s = song();
  s.unlock();
  await expect(s.play()).resolves.toBeUndefined();
  expect(context.started).toBe(0);
});

test('a browser without sound does not stop the game', async () => {
  const s = new Song(() => { throw new Error('no sound'); }, 'lied.mp3');
  s.unlock();
  await expect(s.play()).resolves.toBeUndefined();
});

test('leaving before it is loaded means it never starts', async () => {
  const s = song();
  s.unlock();
  const playing = s.play();
  s.stop();
  await playing;
  expect(context.started).toBe(0);
});

test('plays once, however often it is asked to', async () => {
  const s = song();
  s.unlock();
  await Promise.all([s.play(), s.play()]);
  expect(context.started - context.stopped).toBe(1);
});
