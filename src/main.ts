import './ui/style.css';
import { App } from './app';
import { h } from './ui/dom';

const root = document.querySelector<HTMLElement>('#spiel')!;
try {
  const app = new App(root);
  Object.assign(window, { app }); // for the play-through tests and for trying things out in the console
} catch (error) {
  console.warn(error);
  root.replaceChildren(h('main', { class: 'karte' }, h('h1', {}, 'Mein Laufsteg'), h('p', {}, 'Das Spiel braucht 3D. Das klappt in diesem Browser leider nicht.')));
}
