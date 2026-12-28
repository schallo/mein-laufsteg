import type { App } from '../app';
import { button, h } from './dom';

/** The "Ton" button in the corner of every screen, with a slider and a switch for music and for sounds. */
export function soundPanel(app: App): HTMLElement {
  const row = (which: 'music' | 'sounds', name: string) => {
    const now = app.savings.get()[which];
    const on = h('input', { type: 'checkbox', checked: now.on, aria: { label: name } });
    const level = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(now.level), aria: { label: name } });
    const set = () => app.setVolume(which, { on: on.checked, level: +level.value });
    on.onchange = set;
    level.oninput = () => {
      on.checked = true; // whoever moves the slider wants to hear something
      set();
    };
    if (which === 'sounds') level.onchange = () => app.sound.play('pose');
    return h('div', { class: 'regler' }, h('label', {}, on, name), level);
  };
  const panel = h('div', { class: 'tafel', hidden: true }, row('music', 'Musik'), row('sounds', 'Geräusche'));
  const open = button('♪', () => show(!!panel.hidden), 'ton');
  open.setAttribute('aria-label', 'Ton');
  open.title = 'Ton';
  const box = h('div', { class: 'tonecke' }, open, panel);
  function show(on: boolean) {
    panel.hidden = !on;
    open.setAttribute('aria-expanded', String(on));
  }
  show(false);
  // arrow keys and space belong to the sliders and switches, not to her
  panel.addEventListener('keydown', e => e.stopPropagation());
  // Safari does not focus a switch that is clicked, so the page listens
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || panel.hidden) return;
    e.stopPropagation(); // the dialog behind it stays open
    show(false);
    open.focus();
  }, true);
  addEventListener('pointerdown', e => { if (!box.contains(e.target as Node)) show(false); }, true);
  return box;
}
