import type { ExtraKind, Hex, Piece, PieceId } from '../data/types';
import { WARDROBE } from '../data/wardrobe';

export interface PieceColors { main: Hex; trim?: Hex }
export type Slot = 'kleid' | 'oberteil' | 'hose' | 'schuhe' | 'kopf' | ExtraKind;
export interface Outfit { worn: Partial<Record<Slot, PieceId>>; colors: Record<PieceId, PieceColors> }
export interface WornPiece { piece: Piece; color: Hex }

const SLOTS: Slot[] = ['kleid', 'oberteil', 'hose', 'schuhe', 'kopf', 'gesicht', 'hals', 'hand', 'tasche'];

export const slotOf = (piece: Piece): Slot => (piece.place === 'extra' ? piece.kind! : piece.place);

export const emptyOutfit = (): Outfit => ({ worn: {}, colors: {} });

/** Puts the piece on, or takes it off if it is already worn. */
export function toggle(o: Outfit, piece: Piece): Outfit {
  const slot = slotOf(piece);
  const worn = { ...o.worn };
  if (worn[slot] === piece.id) {
    delete worn[slot];
    return { ...o, worn };
  }
  if (slot === 'kleid') {
    delete worn.oberteil;
    delete worn.hose;
  }
  if (slot === 'oberteil' || slot === 'hose') delete worn.kleid;
  worn[slot] = piece.id;
  return { ...o, worn };
}

export const colorsOf = (o: Outfit, piece: Piece): PieceColors =>
  o.colors[piece.id] ?? { main: piece.color, trim: piece.trim?.color };

export function setColor(o: Outfit, id: PieceId, part: 'main' | 'trim', hex: Hex): Outfit {
  const piece = WARDROBE.find(p => p.id === id)!;
  return { ...o, colors: { ...o.colors, [id]: { ...colorsOf(o, piece), [part]: hex } } };
}

export const wornPieces = (o: Outfit): WornPiece[] =>
  SLOTS.flatMap(slot => WARDROBE.filter(p => p.id === o.worn[slot]))
    .map(piece => ({ piece, color: colorsOf(o, piece).main }));
