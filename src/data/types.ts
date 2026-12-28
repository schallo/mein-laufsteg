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

/** What a piece looks like: a basic form with its measurements in metres. */
export type Shape =
  | { form: 'ballkleid' }
  /** a long loose dress; `folds` ripples the hem */
  | { form: 'gewand'; hem: number; hemWidth: number; loose: number; cuff: number; folds: number; collar?: boolean; ghostFace?: boolean }
  | { form: 'latzhose' }
  | { form: 'shirt'; hem: number; sleeve: number; loose: number }
  | { form: 'hose'; hem: number; loose: number }
  /** size: half width, half height, half length; shaft: height and radius */
  | { form: 'schuh'; size: [number, number, number]; shaft?: [number, number]; sole?: boolean; crystal?: boolean; deco?: 'stern' | 'schleife' | 'streifen' | 'nebel' }
  /** `around`: share of the head the band goes around */
  | { form: 'krone'; around: number; spikes: number; height: number }
  | { form: 'kapuze' }
  | { form: 'helm' }
  | { form: 'zepter' }
  | { form: 'rasselkette' }
  | { form: 'werkzeugguertel' };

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
  /** headwear: what the hair has to fit under, if not a crown */
  hair?: 'hut' | 'kapuze';
  shape: Shape;
}

export interface Dance { id: MoveId; name: string; price: number; fits: ThemeId[] }
