import { CELEBRATE, FITS, GENERAL, PRAISE, TIPS } from '../data/comments';
import type { Place, Theme } from '../data/types';
import type { Rating } from './rating';

/** Never returns the same option twice in a row for one key. */
export type Picker = (key: string, options: string[]) => string;

export function createPicker(rnd: () => number): Picker {
  const last = new Map<string, string>();
  return (key, options) => {
    const fresh = options.filter(o => o !== last.get(key));
    const choice = fresh[Math.floor(rnd() * fresh.length)] ?? options[0];
    last.set(key, choice);
    return choice;
  };
}

function praise(theme: Theme, { stars, counted }: Rating, pick: Picker): string {
  if (stars === 5) return pick('jubel', CELEBRATE);
  const best = counted.reduce<typeof counted[number] | undefined>((a, b) => (a && a.points >= b.points ? a : b), undefined);
  if (!best?.points) return pick('allgemein', GENERAL);
  const own = best.piece.typical === theme.id && PRAISE[best.piece.id];
  return pick(best.piece.id, own || FITS(best.piece.name));
}

function weakest({ color, counted }: Rating): Place | 'farbe' {
  const dress = counted.some(c => c.place === 'kleid');
  const places: Place[] = dress ? ['kleid', 'schuhe', 'kopf', 'extra'] : ['oberteil', 'hose', 'schuhe', 'kopf', 'extra'];
  const missing = (place: Place) => {
    const c = counted.find(c => c.place === place);
    return c ? c.max - c.points : 2;
  };
  const place = places.reduce((a, b) => (missing(b) > missing(a) ? b : a));
  return 2 - color > missing(place) ? 'farbe' : place;
}

export function comment(theme: Theme, rating: Rating, pick: Picker): { praise: string; tip?: string } {
  const result = { praise: praise(theme, rating, pick) };
  if (rating.stars === 5) return result;
  const where = weakest(rating);
  return { ...result, tip: pick(`tipp-${where}`, TIPS[theme.id]![where]) };
}
