import type { Input } from '../world/walker';
import { h } from './dom';

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
/** with shift or caps lock too */
const nameOf = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
const REACH = 44;

/** Arrow keys or WASD and space on a computer, joystick and jump button on a phone. */
export class Controls {
  readonly input: Input = { x: 0, z: 0, jump: false };
  private held = new Set<string>();
  private knob = h('span', { class: 'knopf' });
  private stick = h('div', { class: 'joystick', aria: { hidden: 'true' } }, this.knob);
  private jump = h('button', { type: 'button', class: 'sprung', aria: { label: 'Springen' } }, '⤒');
  private active = false;

  constructor(root: HTMLElement) {
    root.append(this.stick, this.jump);
    this.show(false);

    this.stick.addEventListener('pointerdown', e => {
      this.stick.setPointerCapture(e.pointerId);
      this.push(e);
    });
    this.stick.addEventListener('pointermove', e => {
      if (this.stick.hasPointerCapture(e.pointerId)) this.push(e);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      this.stick.addEventListener(end, () => this.centre());
      this.jump.addEventListener(end, () => { this.input.jump = false; });
    }
    this.jump.addEventListener('pointerdown', e => {
      this.jump.setPointerCapture(e.pointerId);
      this.input.jump = true;
    });

    addEventListener('keydown', e => {
      if (!this.active || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = nameOf(e);
      if (!(key in KEYS) && key !== ' ') return;
      e.preventDefault(); // no scrolling, and space does not press the focused button
      this.held.add(key);
      this.keys();
    });
    addEventListener('keyup', e => {
      if (!this.held.delete(nameOf(e))) return;
      if (e.key === ' ') e.preventDefault();
      this.keys();
    });
    // a call, another app or another tab: let go of everything
    addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => this.reset());
  }

  show(on: boolean) {
    this.active = on;
    this.stick.hidden = this.jump.hidden = !on;
    this.reset();
  }

  reset() {
    this.held.clear();
    this.input.jump = false;
    this.centre();
  }

  private centre() {
    this.input.x = this.input.z = 0;
    this.knob.style.transform = '';
  }

  private push(e: PointerEvent) {
    const r = this.stick.getBoundingClientRect();
    let [x, y] = [(e.clientX - r.left - r.width / 2) / REACH, (e.clientY - r.top - r.height / 2) / REACH];
    const far = Math.hypot(x, y);
    if (far > 1) [x, y] = [x / far, y / far];
    [this.input.x, this.input.z] = far < 0.2 ? [0, 0] : [x, y];
    this.knob.style.transform = `translate(${x * REACH}px, ${y * REACH}px)`;
  }

  private keys() {
    const sum = [...this.held].reduce(([x, z], k) => [x + (KEYS[k]?.[0] ?? 0), z + (KEYS[k]?.[1] ?? 0)], [0, 0]);
    [this.input.x, this.input.z] = sum;
    this.input.jump = this.held.has(' ');
  }
}
