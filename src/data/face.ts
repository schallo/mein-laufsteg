import type { Hex } from './types';

/** Shape of an eye: half width, half height, how far the outer corner is lifted (radians). */
export const EYES = [
  { id: 'rund', name: 'Runde Augen', size: [104, 106], lift: 0 },
  { id: 'mandel', name: 'Mandelaugen', size: [116, 84], lift: 0.1 },
  { id: 'gross', name: 'Große Augen', size: [114, 126], lift: 0 },
  { id: 'katze', name: 'Katzenaugen', size: [118, 86], lift: 0.27 },
  { id: 'sanft', name: 'Sanfte Augen', size: [110, 92], lift: -0.2 },
  { id: 'schmal', name: 'Schmale Augen', size: [116, 64], lift: 0.06 },
] as const;

/** Heights of the inner end, the arch and the outer end above the eye, and the thickness. */
export const BROWS = [
  { id: 'geschwungen', name: 'Geschwungene Brauen', line: [46, 84, 42], width: 16 },
  { id: 'gerade', name: 'Gerade Brauen', line: [50, 58, 54], width: 17 },
  { id: 'hoch', name: 'Hohe Brauen', line: [50, 128, 52], width: 13 },
  { id: 'kraeftig', name: 'Kräftige Brauen', line: [44, 82, 44], width: 30 },
] as const;

export const MOUTHS = [
  { id: 'laecheln', name: 'Lächeln' },
  { id: 'zart', name: 'Zartes Lächeln' },
  { id: 'lachen', name: 'Lachen' },
  { id: 'voll', name: 'Volle Lippen' },
  { id: 'frech', name: 'Freches Grinsen' },
] as const;

export interface Features {
  eyes: (typeof EYES)[number]['id'];
  eyeColor: Hex;
  brows: (typeof BROWS)[number]['id'];
  mouth: (typeof MOUTHS)[number]['id'];
  /** make-up, undefined for none */
  lipstick?: Hex;
  blush?: Hex;
  shadow?: Hex;
  lashes?: Hex;
}

/** What she starts with: the face of the reference figure. */
export const FEATURES: Features = {
  eyes: 'rund', eyeColor: '#2f8fa8', brows: 'geschwungen', mouth: 'laecheln',
  lipstick: '#d92f62', blush: '#ff5582', lashes: '#24121c',
};
