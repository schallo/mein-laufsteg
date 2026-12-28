import type { Piece } from './types';

export const WARDROBE: Piece[] = [
  // Kleider & Anzüge
  { id: 'riesiges-ballkleid', name: 'Riesiges Ballkleid', place: 'kleid', typical: 'prinzessin', fits: ['saengerin'],
    color: '#2f9e44', trim: { label: 'Rüschen', color: '#ffffff' } },
  { id: 'geisterlaken', name: 'Geisterlaken', place: 'kleid', typical: 'geist', fits: [], color: '#ffffff' },
  { id: 'latzhose-mit-warnweste', name: 'Latzhose mit Warnweste', place: 'kleid', typical: 'bauarbeiterin', fits: [],
    color: '#1f3a8a', trim: { label: 'Weste', color: '#f5821f' } },
  { id: 'langes-nachthemd', name: 'Langes Nachthemd', place: 'kleid', fits: ['oma', 'geist'],
    color: '#e6d3b1', trim: { label: 'Kragen', color: '#ffffff' } },
  // Oberteile
  { id: 't-shirt', name: 'T-Shirt', place: 'oberteil', fits: ['bauarbeiterin', 'mama'], color: '#1fb5ad' },
  // Hosen & Röcke
  { id: 'bequeme-jeans', name: 'Bequeme Jeans', place: 'hose', typical: 'mama', fits: ['popstar', 'bauarbeiterin'], color: '#8ecbf5' },
  // Schuhe
  { id: 'kristallschuhe', name: 'Kristallschuhe', place: 'schuhe', typical: 'prinzessin', fits: ['saengerin'], color: '#8ecbf5' },
  { id: 'nebelschuhe', name: 'Nebelschuhe', place: 'schuhe', typical: 'geist', fits: [], color: '#7b3fb5' },
  { id: 'sicherheitsstiefel', name: 'Sicherheitsstiefel', place: 'schuhe', typical: 'bauarbeiterin', fits: [],
    color: '#7a4a24', trim: { label: 'Sohle', color: '#111111' } },
  { id: 'turnschuhe', name: 'Turnschuhe', place: 'schuhe', fits: ['popstar', 'mama', 'bauarbeiterin'],
    color: '#ffffff', trim: { label: 'Streifen', color: '#d8232a' } },
  { id: 'ballerinas', name: 'Ballerinas', place: 'schuhe', fits: ['prinzessin', 'mama', 'saengerin'],
    color: '#111111', trim: { label: 'Schleife', color: '#ffffff' } },
  // Kopf
  { id: 'krone', name: 'Krone', place: 'kopf', typical: 'prinzessin', fits: [],
    color: '#ffd02e', trim: { label: 'Steine', color: '#ff5fa8' } },
  { id: 'geisterkapuze', name: 'Geisterkapuze', place: 'kopf', typical: 'geist', fits: ['geheimagent'], color: '#111111', flatHair: true },
  { id: 'schutzhelm', name: 'Schutzhelm', place: 'kopf', typical: 'bauarbeiterin', fits: [], color: '#ffd02e', flatHair: true },
  { id: 'diadem', name: 'Diadem', place: 'kopf', fits: ['prinzessin', 'saengerin'],
    color: '#9a9a9a', trim: { label: 'Steine', color: '#8ecbf5' } },
  // Extras
  { id: 'zepter', name: 'Zepter', place: 'extra', kind: 'hand', typical: 'prinzessin', fits: ['millionaer'],
    color: '#d8232a', trim: { label: 'Stein', color: '#ffd02e' } },
  { id: 'rasselkette', name: 'Rasselkette', place: 'extra', kind: 'hand', typical: 'geist', fits: [], color: '#9a9a9a' },
  { id: 'werkzeugguertel', name: 'Werkzeuggürtel', place: 'extra', kind: 'tasche', typical: 'bauarbeiterin', fits: [],
    color: '#7a4a24', trim: { label: 'Werkzeug', color: '#9a9a9a' } },
];
