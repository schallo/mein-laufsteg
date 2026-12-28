import { DANCES } from '../data/dances';
import type { Dance, MoveId } from '../data/types';

/** level: 0 to 1 */
export interface Volume { on: boolean; level: number }
export interface Saved { stars: number; bought: MoveId[]; music: Volume; sounds: Volume; name: string }
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

const KEY = 'mein-laufsteg:v1';
const FRESH: Saved = { stars: 0, bought: [], music: { on: true, level: 0.7 }, sounds: { on: true, level: 0.7 }, name: '' };

function volume(data: unknown): Volume {
  if (typeof data === 'boolean') return { ...FRESH.music, on: data }; // saved by the first version
  const { on, level } = (data ?? {}) as Partial<Volume>;
  return {
    on: typeof on === 'boolean' ? on : true,
    level: typeof level === 'number' && level >= 0 && level <= 1 ? level : FRESH.music.level,
  };
}

function parse(raw: string | null): Saved {
  let data: Partial<Saved> | null = null;
  try {
    data = JSON.parse(raw ?? 'null');
  } catch { /* damaged data: start fresh */ }
  return {
    stars: Number.isInteger(data?.stars) && data!.stars! >= 0 ? data!.stars! : FRESH.stars,
    bought: Array.isArray(data?.bought) ? data.bought.filter(id => typeof id === 'string') : [],
    music: volume(data?.music),
    sounds: volume(data?.sounds),
    name: typeof data?.name === 'string' ? data.name : FRESH.name,
  };
}

/** Her stars, bought dances and settings. Reads the store before every change, so two tabs do not overwrite each other. */
export class Savings {
  /** used once the browser refuses to save */
  private memory?: Saved;

  /** A function, because reading window.localStorage can itself throw. */
  constructor(private getStore: () => Store) {}

  get(): Saved {
    if (this.memory) return this.memory;
    try {
      return parse(this.getStore().getItem(KEY));
    } catch {
      return FRESH;
    }
  }

  private save(next: Saved) {
    if (!this.memory) {
      try {
        this.getStore().setItem(KEY, JSON.stringify(next));
        return;
      } catch { /* keep it in memory until the page closes */ }
    }
    this.memory = next;
  }

  owns(id: MoveId): boolean {
    return DANCES.some(d => d.id === id && d.price === 0) || this.get().bought.includes(id);
  }

  add(stars: number) {
    const saved = this.get();
    this.save({ ...saved, stars: saved.stars + stars });
  }

  buy(dance: Dance): 'gekauft' | 'schon-da' | { missing: number } {
    if (this.owns(dance.id)) return 'schon-da';
    const saved = this.get();
    if (saved.stars < dance.price) return { missing: dance.price - saved.stars };
    this.save({ ...saved, stars: saved.stars - dance.price, bought: [...saved.bought, dance.id] });
    return 'gekauft';
  }

  /** Stays on this device. */
  setName(name: string) {
    this.save({ ...this.get(), name: name.trim().slice(0, 20).trim() });
  }

  setVolume(which: 'music' | 'sounds', volume: Volume) {
    this.save({ ...this.get(), [which]: volume });
  }
}
