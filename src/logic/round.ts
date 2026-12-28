import { DANCES } from '../data/dances';
import { THEMES } from '../data/themes';
import type { MoveId, Theme } from '../data/types';
import { comment, type Picker } from './comment';
import { wornPieces, type Outfit } from './outfit';
import { rate, type Rating } from './rating';
import type { Savings } from './savings';

export interface Result { rating: Rating; praise: string; tip?: string; bonus: 0 | 2; total: number }
export interface Round { theme: Theme; outfit: Outfit; lastDance?: MoveId; result?: Result }

export function nextTheme(previous: Theme | undefined, rnd: () => number): Theme {
  const others = THEMES.filter(t => t.id !== previous?.id);
  return others[Math.floor(rnd() * others.length)];
}

/** Rates the round and pays out the stars. A second call changes nothing. */
export function finish(round: Round, savings: Savings, pick: Picker): Result {
  if (round.result) return round.result;
  const rating = rate(round.theme, wornPieces(round.outfit));
  const dance = DANCES.find(d => d.id === round.lastDance);
  const bonus = dance?.fits.includes(round.theme.id) ? 2 : 0;
  savings.add(rating.stars + bonus);
  round.result = { rating, ...comment(round.theme, rating, pick), bonus, total: savings.get().stars };
  return round.result;
}
