const LOUD = 0.5;
/** seconds of silence at the start and end of laufsteg.mp3, left out so the loop has no gap */
const SILENCE = { start: 0.14, end: 0.04 };

/** One looping song. Whatever goes wrong with sound, the game goes on without it. */
export class Song {
  private context?: AudioContext;
  private gain?: GainNode;
  private buffer?: Promise<AudioBuffer>;
  private source?: AudioBufferSourceNode;
  private wanted = false;
  private on = true;

  constructor(private makeContext: () => AudioContext, private url: string) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.context?.suspend().catch(() => {});
      else this.wake();
    });
    // iPhones stop the sound for a call and only allow it again on a tap;
    // for a finger that is lifting it, not touching down
    document.addEventListener('pointerup', () => this.wake());
  }

  private wake() {
    if (this.context && this.context.state !== 'running' && !document.hidden) this.context.resume().catch(() => {});
  }

  /** Browsers only allow sound after a tap: call this from one. */
  unlock() {
    if (!this.context) {
      try {
        this.context = this.makeContext();
        this.gain = this.context.createGain();
        this.gain.connect(this.context.destination);
        this.setOn(this.on);
        this.load();
      } catch (error) {
        console.warn('no sound', error);
        this.context = undefined;
      }
    }
    this.wake();
  }

  private load(): Promise<AudioBuffer> {
    this.buffer ??= fetch(this.url)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status}`))))
      .then(data => this.context!.decodeAudioData(data));
    // try again next time
    this.buffer.catch(() => { this.buffer = undefined; });
    return this.buffer;
  }

  async play() {
    this.wanted = true;
    if (!this.context) return;
    try {
      const buffer = await this.load();
      if (!this.wanted || this.source) return; // she has left already, or it is playing
      this.source = this.context.createBufferSource();
      this.source.buffer = buffer;
      this.source.loop = true;
      this.source.loopStart = SILENCE.start;
      this.source.loopEnd = buffer.duration - SILENCE.end;
      this.source.connect(this.gain!);
      this.source.start(0, SILENCE.start);
    } catch (error) {
      console.warn('no song', error);
    }
  }

  stop() {
    this.wanted = false;
    this.source?.stop();
    this.source = undefined;
  }

  setOn(on: boolean) {
    this.on = on;
    if (this.gain) this.gain.gain.setTargetAtTime(on ? LOUD : 0, this.context!.currentTime, 0.05);
  }
}
