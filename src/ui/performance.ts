import type { App } from '../app';
import { DANCES } from '../data/dances';
import type { MoveId } from '../data/types';
import { MOVES, POSES } from '../figure/moves';
import { button, h } from './dom';

/** Buttons on the catwalk: poses, dances, music and the way to the rating. */
export function performance(app: App): HTMLElement[] {
  const hint = h('p', { class: 'hinweis' }, 'Dein letzter Tanz zählt!');
  const row = h('div', { class: 'reihe' });
  const dances = DANCES.filter(d => app.savings.owns(d.id));

  const move = (id: MoveId, name: string) => button(name, () => app.perform(id));
  const tabs = (['Posen', 'Tänze'] as const).map(name => button(name, () => show(name)));
  function show(name: 'Posen' | 'Tänze') {
    for (const t of tabs) t.setAttribute('aria-pressed', String(t.textContent === name));
    hint.classList.toggle('weg', name === 'Posen');
    row.replaceChildren(...(name === 'Posen' ? POSES.map(id => move(id, MOVES[id].name)) : dances.map(d => move(d.id, d.name))));
    row.scrollLeft = 0;
  }
  show('Posen');

  const music = h('button', { type: 'button', class: 'musik' });
  const label = () => {
    const on = app.savings.get().music;
    music.textContent = '♪';
    music.classList.toggle('aus', !on);
    music.setAttribute('aria-label', on ? 'Musik aus' : 'Musik an');
    music.title = on ? 'Musik aus' : 'Musik an';
  };
  music.onclick = () => {
    app.setMusic(!app.savings.get().music);
    label();
  };
  label();

  return [
    music,
    h('div', { class: 'auftritt' }, hint, h('div', { class: 'wahl' }, ...tabs), row),
    h('div', { class: 'fertig' }, button('Zur Bewertung', () => app.go('sterne'), 'gross')),
  ];
}
