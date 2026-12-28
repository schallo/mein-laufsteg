import './ui/style.css';
import { App } from './app';
import { h } from './ui/dom';

const root = document.querySelector<HTMLElement>('#spiel')!;
try {
  new App(root);
} catch (error) {
  console.warn(error);
  root.replaceChildren(h('main', { class: 'karte' }, h('h1', {}, 'Mein Laufsteg'), h('p', {}, 'Das Spiel braucht 3D. Das klappt in diesem Browser leider nicht.')));
}
