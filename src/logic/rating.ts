import type { Piece, Place, Theme } from '../data/types';
import { colorGroup } from './colors';
import type { WornPiece } from './outfit';

export interface Counted { place: Place; piece: Piece; points: number; max: number; inColor: boolean }
export interface Rating { stars: 1 | 2 | 3 | 4 | 5; clothes: number; color: 0 | 1 | 2; counted: Counted[] }

function count(theme: Theme, { piece, color }: WornPiece): Counted {
  const value = piece.typical === theme.id ? 2 : piece.fits.includes(theme.id) ? 1 : 0;
  const weight = piece.place === 'kleid' ? 2 : 1; // a dress stands for top and trousers
  return {
    place: piece.place, piece, points: value * weight, max: 2 * weight,
    inColor: theme.colors.includes(colorGroup(color)),
  };
}

export function rate(theme: Theme, worn: WornPiece[]): Rating {
  const all = worn.map(w => count(theme, w));
  const bestExtra = all.filter(c => c.place === 'extra')
    .sort((a, b) => b.points - a.points || Number(b.inColor) - Number(a.inColor))[0];
  const counted = all.filter(c => c.place !== 'extra' || c === bestExtra);

  const clothes = counted.reduce((sum, c) => sum + c.points, 0);
  const pieces = counted.reduce((sum, c) => sum + c.max, 0);
  const inColor = counted.reduce((sum, c) => sum + (c.inColor ? c.max : 0), 0);
  const share = pieces ? inColor / pieces : 0;
  const color = share >= 0.75 ? 2 : share >= 0.5 ? 1 : 0;

  const points = clothes + color;
  const stars = points >= 10 && color > 0 ? 5 : points >= 8 ? 4 : points >= 6 ? 3 : points >= 4 ? 2 : 1;
  return { stars, clothes, color, counted };
}
