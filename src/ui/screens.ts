import type { Result } from '../logic/round';
import { button, h } from './dom';
import { starCount } from './tanzecke';

/** The rating, one part after the other: stars, praise and tip, dance bonus, total, next round. */
export function showStars({ rating, praise, tip, bonus, total }: Result, onNext: () => void): HTMLElement {
  let wait = 0.4;
  const next = <T extends HTMLElement>(el: T, pause: number): T => {
    el.classList.add('nacheinander');
    el.style.animationDelay = `${wait}s`;
    wait += pause;
    return el;
  };
  const stars = h('p', { class: 'sterne', aria: { label: `${rating.stars} von 5 Sternen` } }, ...[1, 2, 3, 4, 5].map(i =>
    h('span', { class: 'stern' }, i <= rating.stars && next(h('span', {}, '★'), 0.5))));
  stars.setAttribute('role', 'img');
  const card = h('main', { class: 'karte bewertung', tabIndex: -1 },
    stars,
    next(h('p', { class: 'lob' }, praise), tip ? 0.7 : 1),
    !!tip && next(h('p', { class: 'tipp' }, tip), 1),
    bonus > 0 && next(h('p', { class: 'bonus' }, 'Passender Tanz! +2 Sterne'), 0.8),
    next(h('p', { class: 'gesamt' }, `Du hast jetzt ${starCount(total)}`), 0.4),
    next(button('Neue Runde', onNext, 'gross'), 0));
  return card;
}
