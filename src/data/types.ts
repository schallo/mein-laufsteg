export type ThemeId =
  | 'geheimagent' | 'prinzessin' | 'saengerin' | 'bauarbeiterin' | 'mama'
  | 'baby' | 'geist' | 'popstar' | 'oma' | 'millionaer';
export type ColorGroup =
  | 'weiss' | 'grau' | 'schwarz' | 'braun' | 'beige' | 'rot' | 'orange'
  | 'gelb' | 'gruen' | 'tuerkis' | 'hellblau' | 'dunkelblau' | 'lila' | 'rosa';
export type Place = 'kleid' | 'oberteil' | 'hose' | 'schuhe' | 'kopf' | 'extra';
export type ExtraKind = 'gesicht' | 'hals' | 'hand' | 'tasche';
export type PieceId = string;
export type MoveId = string;
/** '#rrggbb' */
export type Hex = string;

export interface Theme { id: ThemeId; name: string; colors: ColorGroup[] }

export interface Piece {
  id: PieceId;
  name: string;
  place: Place;
  kind?: ExtraKind;
  /** worth 2 points for this theme */
  typical?: ThemeId;
  /** worth 1 point for these themes */
  fits: ThemeId[];
  color: Hex;
  trim?: { label: string; color: Hex };
  /** hair has to lie flat underneath */
  flatHair?: boolean;
}

export interface Dance { id: MoveId; name: string; price: number; fits: ThemeId[] }
