import type { Area } from './walker';

export type StationId = 'kleider' | 'oberteile' | 'hosen' | 'schuhe' | 'accessoires' | 'schminktisch' | 'tanzecke' | 'tuer';

/** Where she can walk in the dressing room. */
export const AREA: Area = { minX: -3.2, maxX: 3.2, minZ: -4.3, maxZ: 3.2 };

/** Everything stands along the walls, so the straight way to it is always free. `facing`: towards the furniture. */
export const STATIONS: { id: StationId; name: string; x: number; z: number; facing: number }[] = [
  { id: 'kleider', name: 'Kleider & Anzüge', x: -2, z: -4.3, facing: Math.PI },
  { id: 'oberteile', name: 'Oberteile', x: 0, z: -4.3, facing: Math.PI },
  { id: 'hosen', name: 'Hosen & Röcke', x: 2, z: -4.3, facing: Math.PI },
  { id: 'schminktisch', name: 'Schminktisch', x: -3.2, z: -2.5, facing: -Math.PI / 2 },
  { id: 'accessoires', name: 'Accessoires', x: -3.2, z: 0, facing: -Math.PI / 2 },
  { id: 'tanzecke', name: 'Tanzecke', x: -3.2, z: 2.4, facing: -Math.PI / 2 },
  { id: 'schuhe', name: 'Schuhregal', x: 3.2, z: -1.2, facing: Math.PI / 2 },
  { id: 'tuer', name: 'Zum Laufsteg', x: 3.2, z: 2.4, facing: Math.PI / 2 },
];

export function nearest(x: number, z: number) {
  const away = (s: { x: number; z: number }) => Math.hypot(s.x - x, s.z - z);
  const best = STATIONS.reduce((a, b) => (away(b) < away(a) ? b : a));
  return away(best) <= 0.85 ? best : undefined;
}
