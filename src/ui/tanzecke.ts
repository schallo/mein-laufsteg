import type { App } from '../app';
import { DANCES } from '../data/dances';
import type { Dance } from '../data/types';
import { button, h } from './dom';

export const starCount = (n: number) => `${n} ${n === 1 ? 'Stern' : 'Sterne'}`;

/** Every dance can be watched for free, in her own outfit. */
export function openTanzecke(app: App): HTMLElement {
  const title = h('h2', { tabIndex: -1 }, 'Tanzecke');
  const total = h('p', { class: 'guthaben', aria: { live: 'polite' } });
  const body = h('div', { class: 'inhalt' });
  const foot = h('div', { class: 'fuss' });
  const dialog = h('section', { class: 'dialog', aria: { label: 'Tanzecke' } }, h('header', {}, title, total), body, foot);
  dialog.setAttribute('role', 'dialog');
  let asking: Dance | undefined;
  let watching = '';

  function row(dance: Dance) {
    const watch = h('button', { type: 'button', class: 'tanz', aria: { pressed: String(watching === dance.id) } }, `▶ ${dance.name}`);
    watch.setAttribute('aria-label', `${dance.name} ansehen`);
    watch.onclick = () => {
      watching = dance.id;
      app.figure.play(dance.id, true);
      for (const b of body.querySelectorAll('.tanz')) b.setAttribute('aria-pressed', String(b === watch));
    };
    const missing = dance.price - app.savings.get().stars;
    const mine = app.savings.owns(dance.id);
    const buy = button('Kaufen', () => ask(dance));
    buy.setAttribute('aria-label', `${dance.name} kaufen`);
    return h('li', {}, watch, h('span', {}, mine ? 'Gehört dir' : starCount(dance.price)),
      !mine && (missing > 0 ? h('span', { class: 'fehlt' }, `Noch ${starCount(missing)}`) : buy));
  }

  function ask(dance?: Dance) {
    asking = dance;
    render();
    title.focus({ preventScroll: true });
  }

  function render() {
    total.textContent = starCount(app.savings.get().stars);
    if (asking) {
      const dance = asking;
      // up here and not in the foot: a quick second tap must not land on "Fertig"
      foot.replaceChildren();
      body.replaceChildren(h('p', { class: 'frage', aria: { live: 'polite' } }, `${dance.name} für ${starCount(dance.price)} kaufen?`),
        h('div', { class: 'fuss' }, button('Lieber nicht', () => ask()), button('Ja, kaufen', () => {
          app.savings.buy(dance);
          ask();
        }, 'gross kaufen')));
    } else {
      body.replaceChildren(h('ul', { class: 'taenze' }, ...DANCES.map(row)));
      foot.replaceChildren(button('Fertig', () => app.leaveStation(), 'gross'));
    }
  }

  dialog.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (asking) ask();
    else app.leaveStation();
  });
  render();
  app.aim({ y: 0.98, height: 2.2, width: 1.7 });
  return dialog;
}
