import type { Area } from './walker';

export type StationId = 'kleider' | 'oberteile' | 'hosen' | 'schuhe' | 'accessoires' | 'schminktisch' | 'tanzecke' | 'tuer';

/** Where she can walk in the dressing room. */
export const AREA: Area = { minX: -1.7, maxX: 1.7, minZ: -2.4, maxZ: 2.0 };

/** Everything stands along the walls, so the straight way to it is always free. `facing`: towards the furniture. */
export const STATIONS: { id: StationId; name: string; x: number; z: number; facing: number }[] = [
  { id: 'kleider', name: 'Kleider & Anzüge', x: -1.2, z: -2.4, facing: Math.PI },
  { id: 'oberteile', name: 'Oberteile', x: 0, z: -2.4, facing: Math.PI },
  { id: 'hosen', name: 'Hosen & Röcke', x: 1.2, z: -2.4, facing: Math.PI },
  { id: 'schminktisch', name: 'Schminktisch', x: -1.7, z: -1.4, facing: -Math.PI / 2 },
  { id: 'accessoires', name: 'Accessoires', x: -1.7, z: 0, facing: -Math.PI / 2 },
  { id: 'tanzecke', name: 'Tanzecke', x: -1.7, z: 1.4, facing: -Math.PI / 2 },
  { id: 'schuhe', name: 'Schuhregal', x: 1.7, z: -1.0, facing: Math.PI / 2 },
  { id: 'tuer', name: 'Zum Laufsteg', x: 1.7, z: 1.0, facing: Math.PI / 2 },
];

export function nearest(x: number, z: number) {
  const away = (s: { x: number; z: number }) => Math.hypot(s.x - x, s.z - z);
  const best = STATIONS.reduce((a, b) => (away(b) < away(a) ? b : a));
  return away(best) <= 0.65 ? best : undefined;
}
