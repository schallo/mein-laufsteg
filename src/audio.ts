import type { Volume } from './logic/savings';

/** `end`: seconds of silence in the file left out so the loop has no gap; `loud` evens out how loud the files are. */
const SONGS = {
  umkleide: { url: 'musik/umkleide.mp3', start: 0, end: 0.075, loud: 0.38 },
  laufsteg: { url: 'musik/laufsteg.mp3', start: 0.14, end: 0.04, loud: 0.7 },
};
export type SongId = keyof typeof SONGS;

/** Tones: from and to in Hz. Noise: the colour of the hiss in Hz. */
type Note = { at?: number; long: number; loud: number } & ({ tone: [number, number]; wave?: OscillatorType } | { noise: number; sharp?: number });
const chime = (hz: number, at: number, loud = 0.16): Note => ({ tone: [hz, hz], at, long: 0.5, loud });
const NOTES = {
  schritt: [{ noise: 420, long: 0.05, loud: 0.3 }],
  sprung: [{ tone: [260, 620], long: 0.18, loud: 0.16 }],
  landung: [{ tone: [150, 60], long: 0.14, loud: 0.4 }, { noise: 300, long: 0.08, loud: 0.3 }],
  pose: [chime(784, 0, 0.1), chime(1175, 0.07, 0.1)],
  anziehen: [{ noise: 2600, long: 0.16, loud: 0.22 }, { noise: 1500, at: 0.09, long: 0.2, loud: 0.2 }],
  schrank: [{ tone: [170, 240], wave: 'triangle', long: 0.28, loud: 0.12 }, { noise: 700, long: 0.24, loud: 0.12 }, { noise: 260, at: 0.24, long: 0.06, loud: 0.4 }],
  tuer: [{ noise: 900, long: 0.5, loud: 0.18, sharp: 0.7 }, chime(523, 0.12, 0.09), chime(784, 0.24, 0.09)],
  stern: [chime(1047, 0), chime(1568, 0.06), chime(2093, 0.12, 0.08)],
} satisfies Record<string, Note[]>;
export type Effect = keyof typeof NOTES;
export const EFFECTS = Object.keys(NOTES) as Effect[];

/** Everything she hears. Whatever goes wrong with sound, the game goes on without it. */
export class Sound {
  private context?: AudioContext;
  private gains?: { music: GainNode; sounds: GainNode; claps: GainNode };
  private hiss?: AudioBuffer;
  private files = new Map<SongId, Promise<AudioBuffer>>();
  private wanted?: SongId;
  private playing?: { id: SongId; source: AudioBufferSourceNode; gain: GainNode };
  private volumes: Record<'music' | 'sounds', Volume> = { music: { on: true, level: 0.7 }, sounds: { on: true, level: 0.7 } };
  private clapping = 0;

  constructor(private makeContext: () => AudioContext) {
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
        const context = this.makeContext();
        const gain = (to: AudioNode) => {
          const g = context.createGain();
          g.connect(to);
          return g;
        };
        const [music, sounds] = [gain(context.destination), gain(context.destination)];
        this.gains = { music, sounds, claps: gain(sounds) };
        this.context = context;
        for (const which of ['music', 'sounds'] as const) this.setVolume(which, this.volumes[which]);
        this.gains.claps.gain.value = 0;
        this.applause();
        this.song(this.wanted);
      } catch (error) {
        console.warn('no sound', error);
        this.context = undefined;
      }
    }
    this.wake();
  }

  setVolume(which: 'music' | 'sounds', volume: Volume) {
    this.volumes[which] = volume;
    // squared, because that is how loudness is felt
    this.gains?.[which].gain.setTargetAtTime(volume.on ? volume.level ** 2 : 0, this.context!.currentTime, 0.05);
  }

  private load(id: SongId): Promise<AudioBuffer> {
    let file = this.files.get(id);
    if (!file) {
      file = fetch(SONGS[id].url)
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status}`))))
        .then(data => this.context!.decodeAudioData(data));
      this.files.set(id, file);
      file.catch(() => this.files.delete(id)); // try again next time
    }
    return file;
  }

  /** Changes softly to this song, or to silence. */
  async song(id?: SongId) {
    this.wanted = id;
    if (!this.context) return;
    if (this.playing && this.playing.id !== id) {
      const { source, gain } = this.playing;
      gain.gain.setTargetAtTime(0, this.context.currentTime, 0.25);
      source.stop(this.context.currentTime + 1.2);
      this.playing = undefined;
    }
    if (!id) return;
    try {
      const buffer = await this.load(id);
      if (this.wanted !== id || this.playing) return; // she has left already, or it is playing
      const { start, end, loud } = SONGS[id];
      const [source, gain] = [this.context.createBufferSource(), this.context.createGain()];
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = start;
      source.loopEnd = buffer.duration - end;
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(loud, this.context.currentTime, 0.3);
      source.connect(gain);
      gain.connect(this.gains!.music);
      source.start(0, start);
      this.playing = { id, source, gain };
    } catch (error) {
      console.warn('no song', error);
    }
  }

  /** `after`: seconds from now. */
  play(effect: Effect, after = 0) {
    const c = this.context;
    if (c?.state !== 'running') return; // otherwise they would all sound at once later
    for (const note of NOTES[effect] as Note[]) {
      const at = c.currentTime + after + (note.at ?? 0);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(note.loud, at + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + note.long);
      gain.connect(this.gains!.sounds);
      let source: OscillatorNode | AudioBufferSourceNode;
      if ('tone' in note) {
        source = c.createOscillator();
        source.type = note.wave ?? 'sine';
        source.frequency.setValueAtTime(note.tone[0], at);
        source.frequency.exponentialRampToValueAtTime(note.tone[1], at + note.long);
        source.connect(gain);
      } else {
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = note.noise;
        filter.Q.value = note.sharp ?? 1.2;
        source = c.createBufferSource();
        source.buffer = this.noise();
        source.connect(filter);
        filter.connect(gain);
      }
      source.start(at);
      source.stop(at + note.long + 0.02);
    }
  }

  private noise(): AudioBuffer {
    if (!this.hiss) {
      this.hiss = this.context!.createBuffer(1, this.context!.sampleRate, this.context!.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.hiss;
  }

  /** How strongly the audience claps, 0 to 1. */
  clap(strength: number) {
    if (strength === this.clapping) return;
    this.clapping = strength;
    this.gains?.claps.gain.setTargetAtTime(strength, this.context!.currentTime, 0.3);
  }

  /** Four seconds of many hands clapping, over and over; `clap` turns it up. */
  private applause() {
    const c = this.context!;
    const [rate, long] = [c.sampleRate, 4];
    const buffer = c.createBuffer(1, rate * long, rate);
    const data = buffer.getChannelData(0);
    for (let guest = 0; guest < 26; guest++) {
      const [pause, loud, dull] = [0.2 + Math.random() * 0.12, 0.05 + Math.random() * 0.09, 0.35 + Math.random() * 0.4];
      const claps = Math.round(long / pause); // whole rounds, so the loop has no gap
      const from = Math.random();
      for (let n = 0; n < claps; n++) {
        const start = Math.floor((((n + from + Math.random() * 0.12) * long) / claps) * rate);
        let smooth = 0;
        for (let i = 0; i < rate * 0.035; i++) {
          smooth += dull * (Math.random() * 2 - 1 - smooth);
          data[(start + i) % data.length] += smooth * loud * Math.exp(-i / (rate * 0.007));
        }
      }
    }
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.gains!.claps);
    source.start();
  }
}
