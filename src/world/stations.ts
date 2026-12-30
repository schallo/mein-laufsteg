import type { Area } from './walker';

export type StationId = 'kleider' | 'oberteile' | 'hosen' | 'schuhe' | 'accessoires' | 'schminktisch' | 'tanzecke' | 'tuer';

/** Where she can walk in the dressing room. */
export const AREA: Area = { minX: -6.4, maxX: 6.4, minZ: -8.3, maxZ: 5.4, speed: 2.8 };

/** distance of the side walls, the back wall and the front wall from the middle */
export const [SIDE, BACK, FRONT] = [7, 9, 9.4];

/** Everything stands along the walls, so the straight way to it is always free. `facing`: towards the furniture. */
export const STATIONS: { id: StationId; name: string; x: number; z: number; facing: number }[] = [
  { id: 'kleider', name: 'Kleider & Anzüge', x: -4.2, z: -8.3, facing: Math.PI },
  { id: 'oberteile', name: 'Oberteile', x: 0, z: -8.3, facing: Math.PI },
  { id: 'hosen', name: 'Hosen & Röcke', x: 4.2, z: -8.3, facing: Math.PI },
  { id: 'schminktisch', name: 'Schminktisch', x: -6.4, z: -4.8, facing: -Math.PI / 2 },
  { id: 'accessoires', name: 'Accessoires', x: -6.4, z: 0, facing: -Math.PI / 2 },
  { id: 'tanzecke', name: 'Tanzecke', x: -6.4, z: 4.6, facing: -Math.PI / 2 },
  { id: 'schuhe', name: 'Schuhregal', x: 6.4, z: -3, facing: Math.PI / 2 },
  { id: 'tuer', name: 'Zum Laufsteg', x: 6.4, z: 4.6, facing: Math.PI / 2 },
];

export function nearest(x: number, z: number) {
  const away = (s: { x: number; z: number }) => Math.hypot(s.x - x, s.z - z);
  const best = STATIONS.reduce((a, b) => (away(b) < away(a) ? b : a));
  return away(best) <= 0.85 ? best : undefined;
}
