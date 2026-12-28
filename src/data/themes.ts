import type { ColorGroup, Hex, Theme } from './types';

export const THEMES: Theme[] = [
  { id: 'prinzessin', name: 'Prinzessin', colors: ['rosa', 'lila', 'hellblau', 'gelb', 'weiss'] },
  { id: 'geist', name: 'Geist', colors: ['weiss', 'grau', 'hellblau'] },
  { id: 'bauarbeiterin', name: 'Bauarbeiterin', colors: ['orange', 'gelb', 'dunkelblau', 'grau'] },
];

export const SWATCHES: { group: ColorGroup; name: string; hex: Hex }[] = [
  { group: 'weiss', name: 'Weiß', hex: '#ffffff' },
  { group: 'grau', name: 'Grau', hex: '#9a9a9a' },
  { group: 'schwarz', name: 'Schwarz', hex: '#111111' },
  { group: 'braun', name: 'Braun', hex: '#7a4a24' },
  { group: 'beige', name: 'Beige', hex: '#e6d3b1' },
  { group: 'rot', name: 'Rot', hex: '#d8232a' },
  { group: 'orange', name: 'Orange', hex: '#f5821f' },
  { group: 'gelb', name: 'Gelb', hex: '#ffd02e' },
  { group: 'gruen', name: 'Grün', hex: '#2f9e44' },
  { group: 'tuerkis', name: 'Türkis', hex: '#1fb5ad' },
  { group: 'hellblau', name: 'Hellblau', hex: '#8ecbf5' },
  { group: 'dunkelblau', name: 'Dunkelblau', hex: '#1f3a8a' },
  { group: 'lila', name: 'Lila', hex: '#7b3fb5' },
  { group: 'rosa', name: 'Rosa', hex: '#ff5fa8' },
];
