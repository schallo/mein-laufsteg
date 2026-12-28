import type { App } from '../app';
import { BROWS, EYES, MOUTHS } from '../data/face';
import { SWATCHES } from '../data/themes';
import type { Hex, Piece } from '../data/types';
import { WARDROBE } from '../data/wardrobe';
import { HAIR } from '../figure/hair';
import { colorsOf, setColor, type Slot, slotOf, toggle } from '../logic/outfit';
import type { Shot } from '../world/camera';
import { STATIONS, type StationId } from '../world/stations';
import { button, h } from './dom';
import { headThumbnail, thumbnail } from './thumbnails';

type View = Pick<Shot, 'y' | 'height' | 'width'>;
const BODY: View = { y: 0.93, height: 2.1, width: 1.45 };
const HEAD: View = { y: 1.56, height: 0.8, width: 0.72 };
const FACE: View = { y: 1.56, height: 0.52, width: 0.46 };

interface Tab { name: string; view: View; slot?: Slot; what?: 'haare' | 'gesicht' | 'schminke' | 'haut' }

const TABS: Partial<Record<StationId, Tab[]>> = {
  kleider: [{ name: '', view: BODY, slot: 'kleid' }],
  oberteile: [{ name: '', view: BODY, slot: 'oberteil' }],
  hosen: [{ name: '', view: BODY, slot: 'hose' }],
  schuhe: [{ name: '', view: { y: 0.2, height: 0.75, width: 0.8 }, slot: 'schuhe' }],
  accessoires: [
    { name: 'Kopf', view: HEAD, slot: 'kopf' },
    { name: 'Gesicht', view: HEAD, slot: 'gesicht' },
    { name: 'Hals & Schultern', view: { y: 1.3, height: 0.85, width: 0.8 }, slot: 'hals' },
    { name: 'In der Hand', view: { y: 1.05, height: 1.7, width: 1.2 }, slot: 'hand' },
    { name: 'Taschen & mehr', view: { y: 0.98, height: 1.1, width: 0.9 }, slot: 'tasche' },
  ],
  schminktisch: [{ name: 'Haare', view: { y: 1.42, height: 1.0, width: 0.85 }, what: 'haare' }, { name: 'Gesicht', view: FACE, what: 'gesicht' },
    { name: 'Schminke', view: FACE, what: 'schminke' }, { name: 'Haut', view: BODY, what: 'haut' }],
};

const SKIN: { name: string; hex: Hex }[] = [
  { name: 'Sehr hell', hex: '#ffe3d1' }, { name: 'Hell', hex: '#fbc7a4' }, { name: 'Hell und warm', hex: '#f0b48a' }, { name: 'Leicht gebräunt', hex: '#dd9c6e' },
  { name: 'Gebräunt', hex: '#c07f52' }, { name: 'Braun', hex: '#9c6240' }, { name: 'Dunkelbraun', hex: '#74462e' }, { name: 'Sehr dunkel', hex: '#4f2f22' },
];

const MAKEUP = [['lipstick', 'Lippenstift'], ['blush', 'Rouge'], ['shadow', 'Lidschatten'], ['lashes', 'Wimpern']] as const;
/** tabs without pictures, that open on the colours */
const onlyColors = (tab: Tab) => tab.what === 'haut' || tab.what === 'schminke';

const inSlot = (slot: Slot) => WARDROBE.filter(p => slotOf(p) === slot);

/** Shows the dialog of a station. It is not modal: she can be turned around while it is open. */
export function openStation(id: StationId, app: App): HTMLElement {
  const station = STATIONS.find(s => s.id === id)!;
  const tabs = TABS[id]!.filter(t => !t.slot || inSlot(t.slot).length);
  let tab = tabs[0];
  let coloring = false;

  const title = h('h2', { tabIndex: -1 }, station.name);
  const tabRow = h('div', { class: 'reiter' });
  const body = h('div', { class: 'inhalt' });
  const foot = h('div', { class: 'fuss' });
  const dialog = h('section', { class: 'dialog', aria: { label: station.name } }, title, tabRow, body, foot);
  dialog.setAttribute('role', 'dialog');

  // pictures are only drawn once they scroll into view
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      seen.unobserve(e.target);
      draw.get(e.target)?.();
    }
  }, { root: body, rootMargin: '80px' });
  const draw = new WeakMap<Element, () => void>();

  /** which picture is chosen right now */
  let cards: { b: HTMLElement; on: () => boolean }[] = [];
  const mark = () => { for (const { b, on } of cards) b.setAttribute('aria-pressed', String(on())); };

  function card(name: string, on: () => boolean, image: () => Promise<string>, choose: () => void) {
    const img = h('img', { alt: '', width: 160, height: 160 });
    draw.set(img, () => void image().then(url => { img.src = url; }, () => {}));
    seen.observe(img);
    const b = h('button', { type: 'button', class: 'bild' }, img, h('span', {}, name));
    b.onclick = () => {
      choose();
      mark();
      buttons();
    };
    cards.push({ b, on });
    return b;
  }

  const wornHere = (): Piece | undefined => WARDROBE.find(p => p.id === app.round.outfit.worn[tab.slot!]);

  function pictures() {
    if (tab.what === 'haare')
      return HAIR.map(({ id, name }) => card(name, () => app.look.hair === id, () => headThumbnail(`haar-${id}`, { ...app.look, hair: id }), () => app.setLook({ ...app.look, hair: id })));
    if (tab.what === 'gesicht') {
      const row = (label: string, of: 'eyes' | 'brows' | 'mouth', options: readonly { id: string; name: string }[]) => [h('h3', {}, label), ...options.map(({ id, name }) => {
        const look = () => ({ ...app.look, [of]: id });
        return card(name, () => app.look[of] === id, () => headThumbnail(`${of}-${id}`, look(), of === 'mouth' ? 'mund' : 'augen'), () => app.setLook(look()));
      })];
      return [...row('Augen', 'eyes', EYES), ...row('Augenbrauen', 'brows', BROWS), ...row('Mund', 'mouth', MOUTHS)];
    }
    return inSlot(tab.slot!).map(p => card(p.name, () => wornHere() === p, () => thumbnail(p, colorsOf(app.round.outfit, p)), () => app.setOutfit(toggle(app.round.outfit, p))));
  }

  /** `none`: called for "Ohne", if that is a choice. */
  function colorRow(label: string, options: { name: string; hex: Hex }[], now: Hex | undefined, set: (hex: Hex) => void, none?: () => void) {
    const without = none && button('Ohne', () => { none(); show(undefined); }, 'ohne');
    const show = (hex?: Hex) => {
      for (const b of row.querySelectorAll<HTMLElement>('button')) b.setAttribute('aria-pressed', String(b === without ? !hex : b.dataset.hex === hex));
      if (hex) own.value = hex;
    };
    const own = h('input', { type: 'color', aria: { label: `${label}: eigene Farbe` } });
    own.oninput = () => { set(own.value); show(own.value); };
    const row = h('div', { class: options.length > 8 ? 'farben' : 'farben wenige' }, without, ...options.map(({ name, hex }) => {
      const b = h('button', { type: 'button', class: 'farbe', title: name, aria: { label: name } });
      b.style.background = b.dataset.hex = hex;
      b.onclick = () => { set(hex); show(hex); };
      return b;
    }), h('label', { class: 'eigene' }, own, 'Eigene Farbe'));
    show(now);
    const group = h('fieldset', {}, h('legend', {}, label), row);
    return group;
  }

  function colors() {
    const swatches = SWATCHES.map(({ name, hex }) => ({ name, hex }));
    if (tab.what === 'haut') return [colorRow('Haut', SKIN, app.look.skin, skin => app.setLook({ ...app.look, skin }))];
    if (tab.what === 'schminke') return MAKEUP.map(([layer, name]) =>
      colorRow(name, swatches, app.look[layer], hex => app.setLook({ ...app.look, [layer]: hex }), () => app.setLook({ ...app.look, [layer]: undefined })));
    if (tab.what === 'gesicht') return [colorRow('Augenfarbe', swatches, app.look.eyeColor, eyeColor => app.setLook({ ...app.look, eyeColor }))];
    if (tab.what === 'haare') return [colorRow('Haarfarbe', swatches, app.look.hairColor, hairColor => app.setLook({ ...app.look, hairColor }))];
    const piece = wornHere()!;
    const now = colorsOf(app.round.outfit, piece);
    const set = (part: 'main' | 'trim') => (hex: Hex) => app.setOutfit(setColor(app.round.outfit, piece.id, part, hex));
    return [colorRow(piece.name, swatches, now.main, set('main')), ...(piece.trim ? [colorRow(piece.trim.label, swatches, now.trim!, set('trim'))] : [])];
  }

  function buttons() {
    if (onlyColors(tab)) return foot.replaceChildren(button('Fertig', () => app.leaveStation(), 'gross'));
    if (coloring) return foot.replaceChildren(button(`‹ ${station.name}`, () => showColors(false)), button('Fertig', () => app.leaveStation(), 'gross'));
    const color = button('Farbe', () => showColors(true), 'gross');
    color.disabled = !!tab.slot && !wornHere();
    foot.replaceChildren(button('Zurück', () => app.leaveStation()), color);
  }

  function showColors(on: boolean) {
    coloring = on;
    render();
    title.focus({ preventScroll: true });
  }

  function render() {
    seen.disconnect();
    const choosing = !coloring && !onlyColors(tab);
    cards = [];
    tabRow.hidden = tabs.length < 2 || coloring;
    tabRow.replaceChildren(...tabs.map(t => {
      const b = button(t.name, () => {
        tab = t;
        render();
        (tabRow.querySelector('[aria-pressed=true]') as HTMLElement).focus({ preventScroll: true });
      });
      b.setAttribute('aria-pressed', String(t === tab));
      return b;
    }));
    body.className = choosing ? 'inhalt bilder' : 'inhalt';
    body.replaceChildren(...(choosing ? pictures() : colors()));
    mark();
    body.scrollTop = 0;
    buttons();
    app.aim(tab.view);
  }

  dialog.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (coloring) showColors(false);
    else app.leaveStation();
  });
  render();
  return dialog;
}
