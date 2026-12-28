import type { ColorGroup, Hex } from '../data/types';

const ANCHORS: Record<ColorGroup, Hex[]> = {
  weiss: ['#ffffff'],
  grau: ['#9a9a9a', '#5f6368', '#c8ccd0'],
  schwarz: ['#111111', '#303030'],
  braun: ['#7a4a24', '#4e2f1a'],
  beige: ['#e6d3b1', '#f3ecd2'],
  rot: ['#d8232a', '#8e1620'],
  orange: ['#f5821f', '#ffa31a'],
  gelb: ['#ffd02e', '#f5b93a', '#d4a017', '#fff08a'],
  gruen: ['#2f9e44', '#8bc34a', '#1b5e20'],
  tuerkis: ['#1fb5ad', '#8fe3dc'],
  hellblau: ['#8ecbf5', '#4aa3e8'],
  dunkelblau: ['#1f3a8a', '#2456c4'],
  lila: ['#7b3fb5', '#c3a6ea', '#e2dcfa'],
  rosa: ['#ff5fa8', '#ffc1dc', '#e8437f'],
};

/** OKLab: equal distances look about equally different to the eye. */
function oklab(hex: Hex): [number, number, number] {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const POINTS = Object.entries(ANCHORS).flatMap(([group, hexes]) =>
  hexes.map(hex => ({ group: group as ColorGroup, lab: oklab(hex) })));

export function colorGroup(hex: Hex): ColorGroup {
  const c = oklab(hex);
  const distance = (p: { lab: number[] }) => Math.hypot(...c.map((v, i) => v - p.lab[i]));
  return POINTS.reduce((best, p) => (distance(p) < distance(best) ? p : best)).group;
}
