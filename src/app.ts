import { Raycaster, Vector2, type WebGLRenderer } from 'three';
import { Sound } from './audio';
import { DANCES } from './data/dances';
import type { MoveId } from './data/types';
import { Figure, FIRST_LOOK, type Look } from './figure/figure';
import { POSES } from './figure/moves';
import { createPicker } from './logic/comment';
import { emptyOutfit, type Outfit } from './logic/outfit';
import { finish, nextTheme, type Round } from './logic/round';
import { Savings, type Volume } from './logic/savings';
import { button, h } from './ui/dom';
import { Controls } from './ui/controls';
import { performance as performanceButtons } from './ui/performance';
import { showStars } from './ui/screens';
import { soundPanel } from './ui/sound-panel';
import { openStation } from './ui/station';
import { openTanzecke } from './ui/tanzecke';
import { fromCamera, type PlaceView, type Shot } from './world/camera';
import { Catwalk, CATWALK } from './world/catwalk';
import { createRenderer } from './world/lights';
import { Room } from './world/room';
import { AREA, nearest, STATIONS } from './world/stations';
import { type Area, step, turn, type Walker } from './world/walker';

export type Screen = 'start' | 'thema' | 'umkleide' | 'laufsteg' | 'sterne';
const FADE = 300;
/** one for each pose; W, A, S and D walk */
const POSE_KEYS = [...'1234567890qe'];
/** metres from one footstep to the next */
const STEP = 0.63;
/** how fast the camera swings behind her, radians per second: gently on the narrow catwalk */
const SWING = { umkleide: 1.9, laufsteg: 0.5 };

/** Owns the figure, the round and the screen she is on. */
export class App {
  readonly figure = new Figure();
  readonly savings = new Savings(() => localStorage);
  readonly pick = createPicker(Math.random);
  readonly walker: Walker = { x: 0, z: 0, y: 0, vy: 0, facing: 0 };
  round: Round = { theme: nextTheme(undefined, Math.random), outfit: emptyOutfit() };
  look: Look = FIRST_LOOK;

  /** the panel of the current screen */
  readonly ui = h('div', { class: 'ui' });
  private canvas = h('canvas', { class: 'welt', aria: { label: 'Deine Figur' } });
  private curtain = h('div', { class: 'blende' });
  private renderer: WebGLRenderer = createRenderer(this.canvas);
  readonly controls: Controls;
  readonly room = new Room(this.walker);
  private catwalk?: Catwalk;
  readonly sound = new Sound(() => new AudioContext());
  /** metres walked since the last footstep was heard */
  private walked = 0;
  private place: PlaceView = this.room;
  private area: Area = AREA;
  private screen: Screen = 'start';
  private busy = false;
  /** the open station: where she stands meanwhile and which way she is turned */
  private station?: { x: number; z: number; facing: number };
  private dialog?: HTMLElement;
  /** she turns to the guests to show something */
  private presenting = false;
  /** the move whose button is marked */
  private marked: MoveId = '';
  private act = button('', () => this.useStation());

  constructor(private root: HTMLElement) {
    const controls = h('div', { class: 'steuerung' });
    root.append(this.canvas, controls, this.ui, soundPanel(this), this.curtain);
    this.controls = new Controls(controls);
    this.room.scene.add(this.figure.group);
    for (const which of ['music', 'sounds'] as const) this.sound.setVolume(which, this.savings.get()[which]);
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    this.pointer();
    this.spaceBar();
    this.show('start');

    let before = performance.now();
    this.renderer.setAnimationLoop(now => {
      this.update(Math.min(0.05, Math.max(0, now - before) / 1000));
      before = now;
      this.renderer.render(this.place.scene, this.place.rig.camera);
    });
  }

  private resize() {
    const { clientWidth: w, clientHeight: height } = this.canvas;
    if (!w || !height) return;
    this.renderer.setSize(w, height, false);
    this.place.rig.resize(w / height);
    this.renderer.render(this.place.scene, this.place.rig.camera);
  }

  /** Changes the screen behind a short fade. */
  async go(screen: Screen) {
    if (this.busy) return;
    this.busy = true;
    this.controls.show(false);
    this.curtain.classList.add('zu');
    await new Promise(done => setTimeout(done, FADE));
    this.show(screen);
    this.curtain.classList.remove('zu');
    this.busy = false;
  }

  private show(screen: Screen) {
    this.screen = screen;
    this.ui.replaceChildren();
    this.ui.dataset.screen = screen;
    if (screen === 'start') this.showStart();
    if (screen === 'thema') this.showTheme();
    if (screen === 'umkleide') this.enterRoom();
    if (screen === 'laufsteg') this.enterCatwalk();
    if (screen === 'sterne') this.showRating();
    this.sound.song(screen === 'laufsteg' || screen === 'sterne' ? 'laufsteg' : 'umkleide');
    this.controls.show(screen === 'umkleide' || screen === 'laufsteg');
    this.ui.querySelector<HTMLElement>('.bewertung, .karte button')?.focus({ preventScroll: true });
  }

  private showStart() {
    const name = h('input', { type: 'text', value: this.savings.get().name, placeholder: 'Dein Name', maxLength: 20, autocomplete: 'off', enterKeyHint: 'go' });
    const form = h('form', {}, h('label', {}, 'Wie heißt du?', name), h('button', { type: 'submit', class: 'gross' }, 'Start'));
    form.onsubmit = e => {
      e.preventDefault();
      name.blur(); // closes the keyboard
      this.savings.setName(name.value);
      this.sound.unlock();
      this.go('thema');
    };
    this.ui.append(h('main', { class: 'karte' }, h('h1', {}, 'Mein Laufsteg'), form));
  }

  /** She stays on the catwalk, the rating appears beside her. */
  private showRating() {
    const result = finish(this.round, this.savings, this.pick);
    Object.assign(this.walker, { y: 0, vy: 0, target: undefined });
    this.present();
    this.figure.play('siegerpose', true);
    this.catwalk?.celebrate(result.rating.stars === 5);
    for (let i = 0; i < result.rating.stars; i++) this.sound.play('stern', 0.4 + i * 0.5); // as they appear
    this.ui.append(showStars(result, () => this.go('thema')));
  }

  private showTheme() {
    if (this.round.result) {
      // a new round: the clothes come off, hair and skin stay
      this.round = { theme: nextTheme(this.round.theme, Math.random), outfit: emptyOutfit() };
      this.figure.wear(this.round.outfit);
    }
    this.standInRoom();
    const name = h('h1', { aria: { live: 'polite' } }, this.round.theme.name);
    const player = this.savings.get().name;
    this.ui.append(h('main', { class: 'karte' },
      h('p', {}, player ? `Hallo ${player}! Dein Thema` : 'Dein Thema'), name,
      button("Los geht's!", () => this.go('umkleide'), 'gross'),
      button('Anderes Thema', () => {
        this.round.theme = nextTheme(this.round.theme, Math.random);
        this.room.setTheme(this.round.theme.id);
        name.textContent = this.round.theme.name;
      })));
  }

  /** Brings her to one of the two places; only that one is drawn. */
  private moveTo(place: PlaceView, area: Area, yaw: number) {
    this.place = place;
    this.area = area;
    this.figure.pace = area.speed;
    place.scene.add(this.figure.group);
    this.presenting = false;
    place.rig.cut(yaw);
    this.resize();
  }

  private enterCatwalk() {
    this.catwalk ??= new Catwalk(this.walker);
    this.moveTo(this.catwalk, CATWALK, 0);
    Object.assign(this.walker, { x: 0, z: -4.4, y: 0, vy: 0, facing: 0, target: { x: 0, z: -2.6 } }); // steps out through the curtain
    this.figure.play('stehen');
    this.catwalk.enter();
    this.ui.append(h('p', { class: 'thema' }, this.round.theme.name), ...performanceButtons(this));
  }

  /** A pose or a dance on the catwalk. */
  perform(id: MoveId) {
    this.walker.target = undefined;
    this.present();
    this.figure.play(id, true);
    this.sound.play('pose');
    this.catwalk?.thrill();
    if (DANCES.some(d => d.id === id)) this.round.lastDance = id;
  }

  /** She faces the guests and the camera comes round to the front, so everyone sees the outfit. */
  private present() {
    this.presenting = true;
    this.catwalk?.rig.turnTo(Math.PI);
  }

  setVolume(which: 'music' | 'sounds', volume: Volume) {
    this.savings.setVolume(which, volume);
    this.sound.setVolume(which, volume);
  }

  /** The camera looks at the closets. `facing`: she looks the same way, or at the player. */
  private standInRoom(facing = 0) {
    this.room.setTheme(this.round.theme.id);
    this.moveTo(this.room, AREA, Math.PI);
    Object.assign(this.walker, { x: 0, z: 0, y: 0, vy: 0, facing, target: undefined });
    this.figure.play('stehen');
  }

  private enterRoom() {
    this.standInRoom(Math.PI);
    this.act.className = 'gross';
    this.act.hidden = true;
    this.ui.append(h('p', { class: 'thema' }, this.round.theme.name), h('div', { class: 'unten' }, this.act));
  }

  setOutfit(outfit: Outfit) {
    if (outfit.worn !== this.round.outfit.worn) this.sound.play('anziehen'); // not for a new colour
    this.round.outfit = outfit;
    this.figure.wear(outfit);
  }

  setLook(look: Look) {
    this.look = look;
    this.figure.setLook(look);
  }

  /** Opens the station she stands at, or goes through the door. */
  private useStation() {
    const s = nearest(this.walker.x, this.walker.z);
    if (this.screen !== 'umkleide' || this.station || !s) return;
    if (s.id === 'tuer') {
      if (!this.busy) this.sound.play('tuer');
      return void this.go('laufsteg');
    }
    // a step away from the furniture, looking at the player
    this.station = { x: s.x - 0.5 * Math.sin(s.facing), z: s.z - 0.5 * Math.cos(s.facing), facing: 0 };
    this.walker.target = undefined;
    Object.assign(this.walker, { y: 0, vy: 0 });
    this.controls.show(false);
    this.figure.play('stehen');
    if (this.room.setOpen(s.id)) this.sound.play('schrank');
    this.act.hidden = true;
    this.root.classList.add('offen');
    this.dialog = s.id === 'tanzecke' ? openTanzecke(this) : openStation(s.id, this);
    this.ui.append(this.dialog);
    this.dialog.querySelector('h2')?.focus({ preventScroll: true });
  }

  leaveStation() {
    if (!this.station) return;
    this.station = undefined;
    this.dialog?.remove();
    this.root.classList.remove('offen');
    if (this.room.setOpen()) this.sound.play('schrank');
    this.room.shot = undefined;
    const s = nearest(this.walker.x, this.walker.z);
    if (s) this.room.rig.cut(s.facing, true); // behind her again, looking at the furniture
    this.figure.play('stehen'); // ends a dance she was watching
    this.controls.show(true);
    this.act.hidden = false;
    this.act.focus({ preventScroll: true });
  }

  /** What the open station wants to see of her. */
  aim(view: Pick<Shot, 'y' | 'height' | 'width'>) {
    // some air above her head for the theme label
    this.room.shot = { x: this.station!.x, y: view.y + view.height * 0.07, z: this.station!.z, height: view.height * 1.16, width: view.width };
  }

  /** Space opens the station she stands at and presses the main button of a menu. Anywhere else it is a jump. */
  private spaceBar() {
    let taken = false; // this press has done something: no jump, and no click when the key comes up
    let tabbing = false; // someone who moves from button to button with the keyboard presses the focused one
    addEventListener('pointerdown', () => { tabbing = false; }, true);
    addEventListener('keydown', e => {
      if (e.key === 'Tab') tabbing = true;
      if (e.key !== ' ') return;
      if (!e.repeat) taken = this.goOn(tabbing);
      if (!taken) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    addEventListener('keyup', e => {
      if (e.key === ' ' && taken) e.preventDefault();
    }, true);
  }

  private goOn(tabbing: boolean): boolean {
    const at = document.activeElement;
    if ((at instanceof HTMLInputElement && at.type === 'text') || at?.closest('.tafel')) return false;
    if (this.busy) return true;
    if (this.screen === 'laufsteg') return false;
    if (this.screen === 'umkleide' && !this.station) {
      if (!nearest(this.walker.x, this.walker.z)) return false;
      this.useStation();
      return true;
    }
    if (tabbing && at?.matches('button, input')) return false;
    // buying needs a real press on its button, so stars are never spent by accident
    const menu = (this.station && this.dialog) || this.ui;
    const next = menu.querySelector<HTMLElement>('button.gross:not(:disabled, .kaufen)') ?? menu.querySelector<HTMLElement>('.fuss button:not(:disabled)');
    if (next && getComputedStyle(next).visibility === 'visible') next.click();
    return true;
  }

  private pointer() {
    let down: PointerEvent | undefined;
    this.canvas.addEventListener('pointerdown', e => {
      down = e;
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', e => {
      // at a station, dragging turns her around
      if (!down) return;
      const by = (e.movementX / this.canvas.clientWidth) * 5;
      if (this.station) this.station.facing += by;
      else if (this.screen === 'umkleide' || this.screen === 'laufsteg') this.place.rig.look(by * 0.7); // otherwise the player looks around
    });
    this.canvas.addEventListener('pointercancel', () => { down = undefined; });
    this.canvas.addEventListener('pointerup', e => {
      const tap = down && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 10;
      down = undefined;
      if (!tap || this.screen !== 'umkleide' || this.station) return;
      const r = this.canvas.getBoundingClientRect();
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.room.rig.camera);
      const s = STATIONS.find(s => s.id === this.room.hit(ray.ray));
      if (s) this.walker.target = { x: s.x, z: s.z };
    });
    addEventListener('keydown', e => {
      // a click may have moved the focus out of the dialog
      if (e.key === 'Escape' && this.station && !this.dialog!.contains(e.target as Node)) this.dialog!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      if (e.repeat) return; // a held key strikes a pose once
      const pose = e.ctrlKey || e.metaKey || e.altKey ? undefined : POSES[POSE_KEYS.indexOf(e.key.toLowerCase())];
      if (pose && this.screen === 'laufsteg' && !this.busy) this.perform(pose);
      if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') this.useStation();
    });
  }

  private update(dt: number) {
    const { walker: w, figure } = this;
    const [x, y, z] = [w.x, w.y, w.z];
    if ((this.screen === 'umkleide' || this.screen === 'laufsteg') && !this.station) {
      const { walking, arrived } = step(w, fromCamera(this.controls.input, this.place.rig.yaw), dt, this.area);
      if (walking) {
        this.presenting = false;
        this.place.rig.trail(w.facing, SWING[this.screen], dt);
      }
      if (w.y > 0) {
        if (y === 0) { // only as she takes off: a dance tapped in the air goes on
          figure.play('springen');
          this.sound.play('sprung');
          this.catwalk?.thrill();
        }
      } else if (walking) {
        figure.play('gehen');
        this.walked += Math.hypot(w.x - x, w.z - z);
        if (this.walked > STEP) {
          this.walked = 0;
          this.sound.play('schritt');
        }
      }
      else if (figure.current === 'gehen' || figure.current === 'springen') figure.play('stehen');
      if (y > 0 && w.y === 0) this.sound.play('landung');
      if (this.screen === 'umkleide') this.atStation(walking, arrived, dt);
    }
    if (this.station) {
      const k = 1 - Math.exp(-8 * dt);
      w.x += (this.station.x - w.x) * k;
      w.z += (this.station.z - w.z) * k;
      w.facing = turn(w.facing, this.station.facing, k);
    }
    if (this.presenting) w.facing = turn(w.facing, 0, 1 - Math.exp(-8 * dt));
    figure.group.position.set(w.x, w.y, w.z);
    figure.group.rotation.y = w.facing;
    if (dt > 0) figure.velocity.set((w.x - x) / dt, (w.y - y) / dt, (w.z - z) / dt);
    figure.update(dt);
    if (figure.current !== this.marked) {
      this.marked = figure.current;
      for (const b of this.ui.querySelectorAll<HTMLElement>('[data-move]')) b.setAttribute('aria-pressed', String(b.dataset.move === this.marked));
    }
    this.place.update(dt);
    figure.group.visible = !this.place.rig.inside;
    this.sound.clap(this.place !== this.catwalk ? 0 : this.catwalk.thrilled ? 1 : 0.3);
  }

  private atStation(walking: boolean, arrived: boolean, dt: number) {
    const s = nearest(this.walker.x, this.walker.z);
    if (s && !walking) this.walker.facing = turn(this.walker.facing, s.facing, 6 * dt);
    const label = !s ? '' : s.id === 'tuer' ? s.name : 'Öffnen';
    if (this.act.textContent !== label) this.act.textContent = label;
    this.act.hidden = !s;
    if (arrived) this.useStation();
  }
}
