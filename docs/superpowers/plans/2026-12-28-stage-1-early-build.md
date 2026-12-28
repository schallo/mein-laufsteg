# Stage 1 (Early Build) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A small version of "Mein Laufsteg" that is playable from theme to stars, online, for the player to try on a computer and an iPhone.

**Architecture:** Game rules are plain TypeScript with no 3D, tested with Vitest. One skinned figure is shared by two 3D places (dressing room, catwalk), of which only one is drawn at a time. Clothes are generated from the body's measurements and bound to the same skeleton. Buttons and dialogs are HTML over the canvas.

**Tech Stack:** TypeScript 7.1.2, Three.js 0.188.0, Vite 8.4.6, Vitest 5.1.2, Playwright 1.66.1 (tests only), Node 22.

**Spec:** `docs/superpowers/specs/2026-12-28-mein-laufsteg-design.md`. Read it with this plan. This plan covers only item 1 under "Stages".

## Global Constraints

- iPhone XS Max with iOS 18 Safari, portrait. Computer: current Chrome, Edge, Firefox, Safari.
- Target 60 frames per second on the XS Max. If it falls short, simplify the audience first, then the shadows, never the figure.
- Must work from a sub-path: Vite `base: './'`, no absolute URLs.
- No requests to other sites while playing. No accounts, server, tracking or AI.
- All in-game text in German, addressed as "du", short and easy to read. No sentence criticises her or the figure.
- **The player's real name appears nowhere**: code, comments, documents, file names, commit messages. If you learn it, do not write it down.
- Touch targets at least 44 x 44 points, clear of notch and home bar.
- The game never shows which pieces or dances fit a theme.
- Dances are animated from scratch: no files, music, logos or character names from anyone else.
- Runtime dependency: `three` only.
- Work on branch `stage-1`, not on `main`. Pushing to `main` publishes the site.
- Independent checks run at the same time in one command, e.g. `npm run types & npm test & wait`.

## Review Focus

1. Saved data is damaged, or the browser blocks saving: the game starts normally with 0 stars and the free dances. (Task 5)
2. A double tap on "Zur Bewertung" or "Kaufen", or a second open tab: stars are added once, spent once, and a purchase is never lost. (Tasks 5, 11, 13)
3. A finger slides off the joystick, or a call interrupts: the figure stops instead of walking on forever. (Task 9)
4. She goes to the catwalk wearing nothing extra: 1 star, a kind sentence and a tip, no error. (Tasks 3, 4, 13)
5. The phone is locked and unlocked mid-round: no jump in movement, and the song resumes. (Tasks 9 and 12)

## File Structure

| File | Responsibility |
|---|---|
| `src/data/types.ts` | shared types |
| `src/data/themes.ts`, `wardrobe.ts`, `dances.ts`, `comments.ts` | content lists, no logic |
| `src/logic/colors.ts`, `rating.ts`, `outfit.ts`, `comment.ts`, `savings.ts`, `round.ts` | rules, no Three.js, no DOM |
| `src/figure/body.ts`, `loft.ts`, `moves.ts`, `skirt.ts`, `garments.ts`, `hair.ts`, `face.ts`, `figure.ts` | the figure and everything it wears or does |
| `src/world/walker.ts`, `camera.ts`, `room.ts`, `catwalk.ts` | walking, views and the two places |
| `src/ui/controls.ts`, `station.ts`, `tanzecke.ts`, `screens.ts`, `thumbnails.ts`, `style.css` | HTML over the canvas |
| `src/audio.ts` | the catwalk song |
| `src/app.ts`, `src/main.ts` | which screen is active; start-up and the no-3D message |
| `pruefseite.html`, `src/pruefseite.ts` | hidden test page: any piece, any move |
| `scripts/check-name.mjs` | searches for the player's name |

---

### Task 1: Project and content lists

**Files:**
- Create: `package.json`, `tsconfig.json` (strict), `vite.config.ts`, `index.html`, `.gitignore`, `.gitattributes` (`* text=auto eol=lf`), `src/main.ts`, `src/data/types.ts`, `src/data/themes.ts`, `src/data/wardrobe.ts`, `src/data/dances.ts`
- Test: `tests/data.test.ts`

**Interfaces (Produces):**

```ts
type ThemeId = 'geheimagent'|'prinzessin'|'saengerin'|'bauarbeiterin'|'mama'|'baby'|'geist'|'popstar'|'oma'|'millionaer';
type ColorGroup = 'weiss'|'grau'|'schwarz'|'braun'|'beige'|'rot'|'orange'|'gelb'|'gruen'|'tuerkis'|'hellblau'|'dunkelblau'|'lila'|'rosa';
type Place = 'kleid'|'oberteil'|'hose'|'schuhe'|'kopf'|'extra';
type ExtraKind = 'gesicht'|'hals'|'hand'|'tasche';
type PieceId = string; type MoveId = string; type Hex = string; // '#rrggbb'
interface Theme { id: ThemeId; name: string; colors: ColorGroup[] }
interface Piece { id: PieceId; name: string; place: Place; kind?: ExtraKind; typical?: ThemeId; fits: ThemeId[];
  color: Hex; trim?: { label: string; color: Hex }; flatHair?: boolean }   // Task 8 adds `shape`
interface Dance { id: MoveId; name: string; price: number; fits: ThemeId[] }
export const THEMES: Theme[]; export const WARDROBE: Piece[]; export const DANCES: Dance[];
export const SWATCHES: { group: ColorGroup; name: string; hex: Hex }[]; // themes.ts
```

- `THEMES` holds only prinzessin, geist, bauarbeiterin, with colours from the spec's theme colour table. Pieces and dances keep their full `fits` list from the spec, including themes that come later.
- `DANCES`: Dab 0, Floss 0, Running Man 0, Macarena 5, with `fits` from the spec.
- Ids are lower case with ä→ae, ö→oe, ü→ue, ß→ss and hyphens: `riesiges-ballkleid`, `t-shirt`, `running-man`.
- `SWATCHES`, in this order: Weiß `#ffffff`, Grau `#9a9a9a`, Schwarz `#111111`, Braun `#7a4a24`, Beige `#e6d3b1`, Rot `#d8232a`, Orange `#f5821f`, Gelb `#ffd02e`, Grün `#2f9e44`, Türkis `#1fb5ad`, Hellblau `#8ecbf5`, Dunkelblau `#1f3a8a`, Lila `#7b3fb5`, Rosa `#ff5fa8`.

Pieces (theme points come from the spec's wardrobe tables; starting colours are swatches):

| Piece | Place | Start | Trim |
|---|---|---|---|
| Riesiges Ballkleid | kleid | Grün | Rüschen, Weiß |
| Geisterlaken | kleid | Weiß | – |
| Latzhose mit Warnweste | kleid | Dunkelblau | Weste, Orange |
| Langes Nachthemd | kleid | Beige | Kragen, Weiß |
| T-Shirt | oberteil | Türkis | – |
| Bequeme Jeans | hose | Hellblau | – |
| Kristallschuhe | schuhe | Hellblau | – |
| Nebelschuhe | schuhe | Lila | – |
| Sicherheitsstiefel | schuhe | Braun | Sohle, Schwarz |
| Turnschuhe | schuhe | Weiß | Streifen, Rot |
| Ballerinas | schuhe | Schwarz | Schleife, Weiß |
| Krone | kopf | Gelb | Steine, Rosa |
| Geisterkapuze (`flatHair`) | kopf | Schwarz | – |
| Schutzhelm (`flatHair`) | kopf | Gelb | – |
| Diadem | kopf | Grau | Steine, Hellblau |
| Zepter | extra, hand | Rot | Stein, Gelb |
| Rasselkette | extra, hand | Grau | – |
| Werkzeuggürtel | extra, tasche | Braun | Werkzeug, Grau |

- [ ] **Step 1: Set up the project.** Pin the versions above exactly. Scripts: `dev` = `vite --host`, `build` = `vite build`, `types` = `tsc --noEmit`, `test` = `vitest run`, `smoke` = `playwright test`. Vite builds `index.html` and, once Task 6 adds it, `pruefseite.html`. Vitest includes only `tests/*.test.ts`. `.gitignore`: `node_modules`, `dist`, `test-results`, `playwright-report`, `.env*`.
- [ ] **Step 2: Write the failing test** `tests/data.test.ts`

```ts
const groupOf = (hex: string) => SWATCHES.find(s => s.hex === hex)!.group;
test('18 pieces with unique ids', () => { expect(WARDROBE).toHaveLength(18); expect(new Set(WARDROBE.map(p => p.id)).size).toBe(18); });
test.each(THEMES)('$name: 4 typical pieces, at most half start in a theme colour', t => {
  const typical = WARDROBE.filter(p => p.typical === t.id);
  expect(typical).toHaveLength(4);
  expect(typical.filter(p => t.colors.includes(groupOf(p.color))).length).toBeLessThanOrEqual(2);
});
test('extras, and only extras, have a kind', () => WARDROBE.forEach(p => expect(!!p.kind).toBe(p.place === 'extra')));
test('no piece is both typical and fitting for one theme', () => WARDROBE.forEach(p => expect(p.fits).not.toContain(p.typical)));
test('three free dances and Macarena for 5', () => expect(DANCES.map(d => [d.id, d.price])).toEqual([['dab',0],['floss',0],['running-man',0],['macarena',5]]));
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, modules missing.
- [ ] **Step 4:** Write the types and lists above.
- [ ] **Step 5:** Run `npm run types & npm test & npm run build & wait`. Expected: all pass, `dist/index.html` uses relative paths.
- [ ] **Step 6:** Commit `feat: project setup and stage 1 content lists`.

### Task 2: Colour groups

**Files:** Create `src/logic/colors.ts`. Test `tests/colors.test.ts`.

**Interfaces:** Produces `colorGroup(hex: Hex): ColorGroup`

- [ ] **Step 1: Write the failing test**

```ts
test.each(SWATCHES)('swatch $name', s => expect(colorGroup(s.hex)).toBe(s.group));
test.each([['#e8437f','rosa'],['#f5b93a','gelb'],['#ff0000','rot'],['#00ff00','gruen'],['#0000ff','dunkelblau'],['#00ffff','tuerkis'],
  ['#ff00ff','rosa'],['#800080','lila'],['#ffa500','orange'],['#87ceeb','hellblau'],['#f5f5dc','beige'],['#808080','grau'],
  ['#8b4513','braun'],['#fdfdfd','weiss'],['#333333','schwarz'],['#e6e6fa','lila'],['#ffc0cb','rosa'],['#006400','gruen']])
  ('%s is %s', (hex, group) => expect(colorGroup(hex)).toBe(group));
test('upper case works', () => expect(colorGroup('#FF0000')).toBe('rot'));
```

- [ ] **Step 2:** Run `npx vitest run tests/colors.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Convert to OKLab and return the group of the nearest anchor (Euclidean distance). These anchors were tested against all values above:

```ts
const ANCHORS: Record<ColorGroup, Hex[]> = {
  weiss:['#ffffff'], grau:['#9a9a9a','#5f6368','#c8ccd0'], schwarz:['#111111','#303030'], braun:['#7a4a24','#4e2f1a'],
  beige:['#e6d3b1','#f3ecd2'], rot:['#d8232a','#8e1620'], orange:['#f5821f','#ffa31a'], gelb:['#ffd02e','#f5b93a','#d4a017','#fff08a'],
  gruen:['#2f9e44','#8bc34a','#1b5e20'], tuerkis:['#1fb5ad','#8fe3dc'], hellblau:['#8ecbf5','#4aa3e8'], dunkelblau:['#1f3a8a','#2456c4'],
  lila:['#7b3fb5','#c3a6ea','#e2dcfa'], rosa:['#ff5fa8','#ffc1dc','#e8437f'] };
```

- [ ] **Step 4:** Run the test again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: sort any colour into a colour group`.

### Task 3: Outfit and rating

**Files:** Create `src/logic/outfit.ts`, `src/logic/rating.ts`. Test `tests/outfit.test.ts`, `tests/rating.test.ts`.

**Interfaces:**
- Consumes: Task 1 types, `colorGroup`
- Produces:

```ts
// outfit.ts
interface PieceColors { main: Hex; trim?: Hex }
interface Outfit { worn: Partial<Record<'kleid'|'oberteil'|'hose'|'schuhe'|'kopf'|ExtraKind, PieceId>>; colors: Record<PieceId, PieceColors> }
interface WornPiece { piece: Piece; color: Hex }
emptyOutfit(): Outfit;
toggle(o: Outfit, piece: Piece): Outfit;           // on, or off if worn; returns a new outfit
setColor(o: Outfit, id: PieceId, part: 'main'|'trim', hex: Hex): Outfit;
colorsOf(o: Outfit, piece: Piece): PieceColors;    // chosen, or the starting colours
wornPieces(o: Outfit): WornPiece[];                // order: kleid, oberteil, hose, schuhe, kopf, extras
// rating.ts
interface Counted { place: Place; piece: Piece; points: number; max: number; inColor: boolean }
interface Rating { stars: 1|2|3|4|5; clothes: number; color: 0|1|2; counted: Counted[] }
rate(theme: Theme, worn: WornPiece[]): Rating;
```

`points` is the value for the place (0-4 with `max` 4 for a dress, otherwise 0-2 with `max` 2). `counted` holds only the best extra: most points, then the one in a theme colour, then the first.

- [ ] **Step 1: Write the failing outfit tests**
  - `'a dress replaces top and trousers'`: T-Shirt and Jeans on, toggle Ballkleid → only `kleid` is set. `'a top replaces a dress'`: the other way round.
  - `'tapping a worn piece takes it off'`; `'extras of different kinds stay on together'` (Zepter and Werkzeuggürtel); `'a second hand item replaces the first'` (Zepter, then Rasselkette).
  - `'a chosen colour survives taking the piece off and on'`; `'toggle does not change the old outfit'`.
- [ ] **Step 2: Write the failing rating tests.** Helper `w(points: 0|1|2, place, color, kind?)` builds a `WornPiece` with that value for Prinzessin.

```ts
const PINK = '#ff5fa8', BLACK = '#111111';
const spec = (c: string) => [w(2,'kleid',c), w(2,'kopf',c), w(1,'schuhe',c), w(1,'extra',c,'hals')];
test('spec example in black: 8 points, 4 stars', () => expect(rate(prinzessin, spec(BLACK))).toMatchObject({ clothes: 8, color: 0, stars: 4 }));
test('spec example in pink: 5 stars', () => expect(rate(prinzessin, spec(PINK))).toMatchObject({ clothes: 8, color: 2, stars: 5 }));
test('all 10 clothes points without colour stay at 4 stars', () =>
  expect(rate(prinzessin, [w(2,'kleid',BLACK), w(2,'schuhe',BLACK), w(2,'kopf',BLACK), w(2,'extra',BLACK,'hand')])).toMatchObject({ clothes: 10, stars: 4 }));
test('nothing worn gives 1 star', () => expect(rate(prinzessin, [])).toEqual({ stars: 1, clothes: 0, color: 0, counted: [] }));
test('a dress counts as two pieces for colour', () => expect(rate(prinzessin, [w(0,'kleid',PINK), w(0,'schuhe',BLACK)]).color).toBe(1)); // 2 of 3
test('exactly 50% gives 1, exactly 75% gives 2', () => {
  expect(rate(prinzessin, [w(0,'oberteil',PINK), w(0,'hose',BLACK)]).color).toBe(1);
  expect(rate(prinzessin, [w(0,'oberteil',PINK), w(0,'hose',PINK), w(0,'schuhe',PINK), w(0,'kopf',BLACK)]).color).toBe(2); });
test('only the best extra counts', () => expect(rate(prinzessin, [w(1,'extra',PINK,'hals'), w(2,'extra',BLACK,'hand')])).toMatchObject({ clothes: 2, color: 0 }));
test('equal extras: the one in a theme colour counts', () => expect(rate(prinzessin, [w(1,'extra',BLACK,'hals'), w(1,'extra',PINK,'hand')]).color).toBe(2));
```

  - `'every theme can reach all five ratings'`: for each theme, go through every combination of the stage 1 wardrobe (dress or top/trousers, shoes, head, one extra, each place may be empty), once all in a theme colour and once all in `#2f9e44` (Grün, in none of the three themes). Expect the set of stars to equal {1,2,3,4,5}.
- [ ] **Step 3:** Run `npx vitest run tests/outfit.test.ts tests/rating.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement both files.** Points to stars: 0-3 → 1, 4-5 → 2, 6-7 → 3, 8-9 → 4, 10-12 → 5, capped at 4 when `color` is 0. Colour: share of counted pieces in a theme colour, a dress weighing 2; ≥ 0.75 → 2, ≥ 0.5 → 1, nothing counted → 0.
- [ ] **Step 5:** Run again. Expected: PASS.
- [ ] **Step 6:** Commit `feat: outfit rules and star rating`.

### Task 4: Comments

**Files:** Create `src/data/comments.ts`, `src/logic/comment.ts`. Test `tests/comment.test.ts`.

**Interfaces:**
- Consumes: `Rating`, `Counted`, `Theme`
- Produces:

```ts
// comment.ts
type Picker = (key: string, options: string[]) => string;   // never the same option twice in a row for one key
createPicker(rnd: () => number): Picker;
comment(theme: Theme, rating: Rating, pick: Picker): { praise: string; tip?: string };
// comments.ts
const PRAISE: Record<PieceId, string[]>; const CELEBRATE: string[]; const GENERAL: string[];
const TIPS: Record<ThemeId, Record<Place | 'farbe', string[]>>;   // Partial: active themes only
```

Rules:
- **Praise:** the counted piece with the most points, the first on a tie. Typical piece: one of its own sentences. Only fitting: "Gute Idee: {Name}!" or "{Name}: Das passt!". Nothing fits: "Mutig kombiniert!" or "Das ist ganz dein eigener Stil!". 5 stars: a celebratory sentence instead.
- **Tip (below 5 stars):** missing points per place are `max - points`, or 2 for an empty place. When a dress is worn, the body is one place out of 4 (`kleid`); otherwise `oberteil` and `hose` count separately. Colour is missing `2 - color`. Choose colour only if it is missing more than every place. On a tie between places the order is kleid, oberteil, hose, schuhe, kopf, extra.
- A tip names a place or colour, never a piece.

- [ ] **Step 1: Write the failing tests**
  - `'spec example in black'`: praise is from `PRAISE['riesiges-ballkleid']`, tip from `TIPS.prinzessin.farbe`.
  - `'missing headwear'`: pink Ballkleid and Kristallschuhe → tip from `TIPS.prinzessin.kopf`.
  - `'nothing worn'`: praise from `GENERAL`, tip from `TIPS.prinzessin.oberteil`.
  - `'5 stars'`: praise from `CELEBRATE`, `tip` undefined.
  - `'never the same sentence twice in a row'`: 50 calls with `rnd = () => 0`.
  - `'enough sentences'`: 2 per typical piece of an active theme, 2 per place and colour for each active theme, 3 in `CELEBRATE`.
  - `'no tip contains a piece name'`: all tips against all `WARDROBE` names, ignoring case.
- [ ] **Step 2:** Run `npx vitest run tests/comment.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write the sentences and the logic.** Fixed by the spec: "Auf dem Kopf fehlt noch etwas Königliches." (prinzessin, kopf) and "Mutig kombiniert!". Write the rest in the same tone, at most 12 words each, and about the clothes only, never about her body. Examples to match: Krone "Die Krone funkelt wie in einem echten Schloss!", Geist colour tip "Geister mögen es hell und neblig.", Bauarbeiterin shoes tip "Auf der Baustelle brauchen deine Füße mehr Schutz."
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: kind comments with one tip`.

### Task 5: Rounds, star savings and buying

**Files:** Create `src/logic/savings.ts`, `src/logic/round.ts`. Test `tests/savings.test.ts`, `tests/round.test.ts`.

**Interfaces:**
- Consumes: `rate`, `wornPieces`, `comment`, `Picker`, `DANCES`, `THEMES`
- Produces:

```ts
// savings.ts, storage key 'mein-laufsteg:v1'
interface Saved { stars: number; bought: MoveId[]; music: boolean }
type Store = Pick<Storage, 'getItem'|'setItem'>;
class Savings { constructor(getStore: () => Store);       // a function, because reading window.localStorage can itself throw
  get(): Saved; owns(id: MoveId): boolean; add(stars: number): void;
  buy(d: Dance): 'gekauft' | 'schon-da' | { missing: number }; setMusic(on: boolean): void }
// round.ts
interface Round { theme: Theme; outfit: Outfit; lastDance?: MoveId; result?: Result }
interface Result { rating: Rating; praise: string; tip?: string; bonus: 0|2; total: number }
nextTheme(previous: Theme | undefined, rnd: () => number): Theme;
finish(round: Round, savings: Savings, pick: Picker): Result;  // the second call returns the first result and adds nothing
```

Every change reads the store again first, so two tabs do not overwrite each other. If the store throws, `Savings` carries on in memory. Unknown dance ids in `bought` are kept in the store, so stage 2 can still use them, but ignored.

- [ ] **Step 1: Write the failing savings tests.** `fakeStore(raw?)` is an in-memory `Store`; `macarena` costs 5.

```ts
test.each(['', 'kein json', '[]', 'null', '{"stars":-5,"bought":"x"}', '{"stars":"9"}', '{"stars":1.5}'])('damaged data %s starts fresh', raw => {
  const s = new Savings(() => fakeStore(raw)); expect(s.get()).toEqual({ stars: 0, bought: [], music: true }); expect(s.owns('floss')).toBe(true); });
test('blocked storage still counts stars', () => { const s = new Savings(() => { throw new Error('blocked'); }); s.add(4); expect(s.get().stars).toBe(4); });
test('buying costs stars once', () => { s.add(7); expect(s.buy(macarena)).toBe('gekauft'); expect(s.buy(macarena)).toBe('schon-da'); expect(s.get().stars).toBe(2); });
test('too few stars', () => { s.add(2); expect(s.buy(macarena)).toEqual({ missing: 3 }); expect(s.get().stars).toBe(2); });
test('two tabs share one store', () => { a.add(5); b.add(3); a.buy(macarena); expect(b.get()).toMatchObject({ stars: 3, bought: ['macarena'] }); });
```

  - `'full storage still counts stars'`: `setItem` throws, `add(4)` then `add(3)` → 7.
- [ ] **Step 2: Write the failing round tests:** `'never the same theme twice in a row'` (200 draws); `'fitting last dance gives 2 bonus stars'` (Geist with floss: total = rating stars + 2); `'a dance that does not fit gives 0'` (Prinzessin with floss); `'no dance gives 0'`; `'finishing twice adds stars once'`.
- [ ] **Step 3:** Run `npx vitest run tests/savings.test.ts tests/round.test.ts`. Expected: FAIL.
- [ ] **Step 4:** Implement both files.
- [ ] **Step 5:** Run `npm run types & npm test & wait`. Expected: PASS.
- [ ] **Step 6:** Commit `feat: rounds, star savings and buying dances`.

### Task 6: Figure and test page

**Files:** Create `src/figure/body.ts`, `loft.ts`, `figure.ts`, `face.ts`, `pruefseite.html`, `src/pruefseite.ts`. Test `tests/figure.test.ts`.

**Interfaces (Produces):**

```ts
// body.ts: metres, taken from the lowpoly figure in reference/main.js; rest pose with the arms straight out (T)
const BONES = ['huefte','bauch','brust','hals','kopf','armL','unterarmL','handL','armR','unterarmR','handR',
  'beinL','schienL','fussL','beinR','schienR','fussR','rock0','rock1','rock2','rock3','rock4','rock5','rock6','rock7'] as const;
type BoneName = typeof BONES[number];
const JOINTS: Record<BoneName, [number, number, number]>;   // world position in rest pose
type Region = 'rumpf'|'huefte'|'oberarme'|'unterarme'|'oberschenkel'|'schienbeine'|'fuesse';
buildSkeleton(): { root: Bone; skeleton: Skeleton; bone: Record<BoneName, Bone> };
// loft.ts
interface Ring { at: Vector3; rx: number; rz: number; bones: [BoneName, number][]; axis?: 'x'|'y' }  // up to 4 bones, weights sum to 1
loft(rings: Ring[], segments: number): BufferGeometry;       // with skinIndex and skinWeight, open ends closed
rigid(geometry: BufferGeometry, bone: BoneName): BufferGeometry;  // bound to one bone
// figure.ts
class Figure { group: Group; bone: Record<BoneName, Bone>; constructor();
  setSkin(hex: Hex): void; update(dt: number): void }
```

Rest positions (y up, z towards the viewer): huefte y 0.93, bauch 1.00, brust 1.18, hals 1.34, kopf 1.42; arm x ±0.17 y 1.275, unterarm x ±0.41, hand x ±0.63; bein x ±0.08 y 0.90, schien y 0.49, fuss y 0.09. `rock0-7` sit in a ring of radius 0.10 at y 0.98, children of `huefte`, `rock0` at the front, going round towards +x. L is +x.

- [ ] **Step 1: Write the failing test:** `'skin weights sum to 1'` for every body region; `'every bone index exists'`; `'the figure stands on the floor'` (lowest point between -0.01 and 0.01); `'the figure is under 12,000 triangles'`.
- [ ] **Step 2:** Run `npx vitest run tests/figure.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** One mesh per region, all sharing the skeleton, so covered regions can be hidden. Flat shading, look and proportions as in `reference/4-lowpoly.jpg`, with no outline and no glow. A plain top and shorts are always there. `face.ts` paints the lowpoly face from the reference onto a 512 px canvas, on a head patch. Nothing touches `document` when the module loads, so the geometry can be tested in Node.
- [ ] **Step 4: Build the test page:** the figure on a plain background, drag to turn, lists for piece, second piece, hair, move and colour, a time slider that freezes a move, and a readout of draw calls, triangles and frames per second. The game does not link to it.
- [ ] **Step 5:** Run `npm run types & npm test & wait`, then open `/pruefseite.html` and compare a screenshot with the reference picture. Expected: clearly the same character, and no gaps at the joints when a bone is turned by 90°.
- [ ] **Step 6:** Commit `feat: figure with skeleton and test page`.

### Task 7: Moves, poses and dances

**Files:** Create `src/figure/moves.ts`. Modify `src/figure/figure.ts`, `src/pruefseite.ts`. Test `tests/moves.test.ts`.

**Interfaces:**
- Consumes: `BoneName`, `buildSkeleton`, `Figure`
- Produces:

```ts
type Angles = Partial<Record<BoneName, [number, number, number]>>;      // degrees, relative to the rest pose
interface Move { id: MoveId; name: string; length: number; loop: boolean; bothHands: boolean; frames: { t: number; turn: Angles; lift?: number; spin?: number }[] }
const MOVES: Record<MoveId, Move>;     // stehen, gehen, springen, winken, haende-in-die-hueften, siegerpose, drehung, dab, floss, running-man, macarena
const POSES: MoveId[];                 // winken, haende-in-die-hueften, siegerpose, drehung, in button order
clipFrom(move: Move): AnimationClip;
// Figure gains:
play(id: MoveId): void;                // 0.2 s crossfade with Three's AnimationMixer
current: MoveId;
```

Moves that do not loop hold their last frame. Moves never change `rock` bones; Task 8 owns those. `bothHands` is true for haende-in-die-hueften, dab, floss and macarena. Hand items are held in the left hand, so `winken` uses the right.

What each dance has to show:

| Dance | Loop | Content |
|---|---|---|
| Dab | 2 s | Head drops into the bent right elbow while the left arm points up and out; back; mirrored |
| Floss | 1.6 s | Straight arms swing together to one side, one in front of the body and one behind, hips go the other way; front and back arm swap each swing |
| Running Man | 1 s | Knee up, then both feet slide apart, alternating; bent arms pump down on each step |
| Macarena | 8 s | On each beat, right then left: arm out palm down, palm up, hand to opposite shoulder, behind the head, to the opposite hip, to the own hip; then three hip swings and a quarter-turn hop that turns back |

- [ ] **Step 1: Write the failing test:** `'loops end where they start'` (first and last frame equal for every looping move); `'frames are in order and end at length'`; `'feet stay out of the floor'` (every move, 20 samples: ankle joints never below y 0.05); `'elbows and knees bend the right way'` (0 to 150°, never backwards); `'every dance and pose has a move'`.
- [ ] **Step 2:** Run `npx vitest run tests/moves.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the moves and `play`.
- [ ] **Step 4:** Run the test again. Expected: PASS.
- [ ] **Step 5: Look at it.** On the test page, take screenshots of each move at 0, 25, 50 and 75% and compare them with the table. Fix what looks wrong.
- [ ] **Step 6:** Commit `feat: walking, jumping, four poses and four dances`.

### Task 8: Clothes and hair, ballgown first

**Files:** Create `src/figure/skirt.ts`, `garments.ts`, `hair.ts`. Modify `src/data/types.ts`, `src/data/wardrobe.ts`, `src/figure/figure.ts`, `src/pruefseite.ts`. Test `tests/skirt.test.ts`, `tests/garments.test.ts`.

**Interfaces:**
- Consumes: `loft`, `rigid`, `Region`, `MOVES`, `Outfit`, `colorsOf`
- Produces:

```ts
// types.ts: Piece gains `shape: Shape`, a union on `form` with measurements only, no functions
// garments.ts
interface Garment { meshes: { part: 'main'|'trim'|'fest'; geometry: BufferGeometry }[]; covers: Region[]; skirt?: { rest: number } } // 'fest' = fixed colour
buildGarment(shape: Shape): Garment;
// skirt.ts: outward angle in radians for each of the 8 skirt joints
class SkirtSolver { constructor(rest: number); solve(legs: Vector3[], velocity: Vector3, dt: number): number[] } // legs in hip space, waist at y 0
// hair.ts
type HairId = 'lange-wellen'|'bob'; const HAIR: { id: HairId; name: string }[]; buildHair(id: HairId, flat: boolean): BufferGeometry;
// Figure gains:
interface Look { hair: HairId; hairColor: Hex; skin: Hex }
wear(outfit: Outfit): void; setLook(look: Look): void;   // geometry is rebuilt only when pieces change, so colour changes are instant
```

Skirt algorithm: each joint `i` at direction φᵢ springs towards `rest` minus a share of the velocity, damped and independent of frame rate. Then it is pushed clear of the legs. For each leg point (knee, middle of shin, ankle) at depth `h` below the waist, horizontal distance ρ and direction φ, and for every joint with |Δφ| < 67.5°: `tan(angle) ≥ (1.08·(ρ + 0.08)·cos Δφ − 0.10) / h`. Use h = 0.05 if smaller, and cap at 85°. The factor 1.08 covers the flat stretch between two joints.

- [ ] **Step 1: Write the failing skirt test**
  - `'stays at rest when standing still'`: each angle within 0.01 of `rest` after 2 s.
  - `'same result at 30 and 120 frames per second'`: within 0.02 after 1 s of constant velocity.
  - `'legs stay inside the ballgown'`, for every entry in `MOVES`, 40 samples: the skirt radius at each leg point's height and direction, interpolated between joints, is at least its distance + 0.05.
- [ ] **Step 2:** Run `npx vitest run tests/skirt.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the solver and the Riesiges Ballkleid** (three tiers with ruffles, puffy sleeves, bow, as in the reference).
- [ ] **Step 4: Ballgown gate.** The test passes, and test page screenshots of all 11 moves from the front, side and back show no skin or leg poking through. **If this cannot be made to work, stop and tell the user.** The spec's approach depends on it.
- [ ] **Step 5:** Commit `feat: ballgown that follows every move`.
- [ ] **Step 6: Write the failing garment test:** every piece builds; weights sum to 1; under 4,000 triangles each; exactly the pieces with a `trim` have a `trim` mesh; a hand item is hidden while a `bothHands` move plays and visible afterwards; a `flatHair` piece switches to flat hair, and taking it off switches back; changing a colour does not rebuild geometry.
- [ ] **Step 7: Build the other 17 pieces and both hairstyles.** Pieces that share a form differ only in measurements. The T-Shirt hangs outside the jeans. The ghost sheet covers arms and body, with openings for face and hands. Long hair blends from `kopf` to `brust` by height, so it bends at the shoulders.
- [ ] **Step 8:** Run `npm run types & npm test & wait`. Expected: PASS.
- [ ] **Step 9: Look at it.** Screenshots of every piece in Siegerpose, Floss and Running Man, plus both hairstyles with every head piece. Fix anything poking through.
- [ ] **Step 10:** Commit `feat: all 18 pieces and two hairstyles`.

### Task 9: Walking and the dressing room

**Files:** Create `src/world/walker.ts`, `camera.ts`, `room.ts`, `src/ui/controls.ts`, `src/ui/style.css`, `src/app.ts`. Modify `src/main.ts`, `index.html`. Test `tests/walker.test.ts`, `tests/camera.test.ts`.

**Interfaces:**
- Consumes: `Figure`, `Round`, `nextTheme`, `Savings`
- Produces:

```ts
// walker.ts
interface Walker { x: number; z: number; y: number; vy: number; facing: number; target?: { x: number; z: number } }
interface Input { x: number; z: number; jump: boolean }   // x and z from -1 to 1
interface Area { minX: number; maxX: number; minZ: number; maxZ: number }
step(w: Walker, input: Input, dt: number, area: Area): { walking: boolean; landed: boolean; arrived: boolean };
// camera.ts
fitDistance(height: number, width: number, fovDeg: number, aspect: number): number;
// room.ts
type StationId = 'kleider'|'oberteile'|'hosen'|'schuhe'|'accessoires'|'schminktisch'|'tanzecke'|'tuer';
const STATIONS: { id: StationId; name: string; x: number; z: number; facing: number }[];
nearest(x: number, z: number): StationId | undefined;     // within 0.6 m
interface PlaceView { scene: Scene; camera: PerspectiveCamera; update(dt: number): void; resize(aspect: number): void }
// controls.ts
class Controls { input: Input; constructor(root: HTMLElement); show(options: { joystick: boolean; jump: boolean }): void; reset(): void }
// app.ts
class App { figure: Figure; round: Round; savings: Savings; look: Look;
  go(screen: 'start'|'thema'|'umkleide'|'laufsteg'|'sterne'): void }
```

- Walking 1.4 m/s, jump speed 3.2 m/s, gravity 9.8. `step` limits `dt` to 0.05 s. Any joystick or key input cancels `target`.
- Walkable area x ±1.7, z -2.4 to 2.0, start at 0/0. Stations stand along the walls, so the straight line to any of them is free. Back wall (z -2.4): Kleider x -1.2, Oberteile x 0, Hosen & Röcke x 1.2. Left wall (x -1.7): Schminktisch z -1.4, Accessoires z 0, Tanzecke z 1.4. Right wall (x 1.7): Schuhregal z -1.0, door z 1.0.
- The camera looks from the front, follows the figure smoothly, and never leaves the room.
- `App` owns the renderer, draws only the active place, and fades for 0.3 s between places. Pixel ratio at most 2, shadow map 1024.

- [ ] **Step 1: Write the failing tests**
  - Walker: `'stops at the wall'`; `'diagonal is not faster'` (input 1/1 for 1 s moves 1.4 m); `'walks to a target and arrives'`; `'input cancels the target'`; `'a jump lands at y 0 and cannot be repeated in the air'`; `'a 30 s pause moves her at most 7 cm'` (`dt` = 30); `'every station can be reached and is the nearest one there'`.
  - Camera: `'height and width both fit'` at aspect 0.46 and 1.78.
- [ ] **Step 2:** Run `npx vitest run tests/walker.test.ts tests/camera.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement walking, camera and room.** Low poly furniture in neutral colours, with a German sign over each station and no wearable pieces on show. Identical parts are drawn as one instanced mesh.
- [ ] **Step 4: Implement the controls.** Arrow keys, space, joystick bottom left, jump button bottom right. Tapping a station walks there and opens it. "Öffnen" appears at a station, "Zum Laufsteg" at the door, and Enter does the same. `reset()` runs on `pointercancel`, `lostpointercapture`, window `blur` and `visibilitychange`. No page scrolling, zooming or text selection. Use `viewport-fit=cover` and the safe area insets.
- [ ] **Step 5:** Start screen with "Mein Laufsteg" and "Start"; theme screen with the theme in large letters, "Los geht's!" and "Anderes Thema". The theme stays visible at the top of the room. If WebGL cannot start, show: "Das Spiel braucht 3D. Das klappt in diesem Browser leider nicht."
- [ ] **Step 6:** Run `npm run types & npm test & wait`, then try it at 414 x 896 and 1440 x 900. Expected: every station can be reached by joystick, keys and tapping; letting go outside the joystick or switching tabs stops her; under 120 draw calls and 150,000 triangles.
- [ ] **Step 7:** Commit `feat: walk through the dressing room`.

### Task 10: Station dialog

**Files:** Create `src/ui/station.ts`, `src/ui/thumbnails.ts`, `playwright.config.ts`. Modify `src/app.ts`, `src/world/room.ts`, `src/ui/style.css`. Test `tests/smoke.spec.ts`.

**Interfaces:**
- Consumes: `App`, `toggle`, `setColor`, `colorsOf`, `Figure.wear`, `Figure.setLook`, `STATIONS`, `SWATCHES`
- Produces: `openStation(id: StationId, app: App): void`, `closeStation(): void`, `thumbnail(piece: Piece, colors: PieceColors): Promise<string>` (an image URL)

Behaviour, from the spec's "At a station":
- The closet doors open and the camera moves to the station's view (whole body, feet, face, or the part that suits the kind of accessory). The canvas takes the space above the dialog on a phone and beside it on a computer. Dragging turns the figure.
- Screen 1: pictures, "Zurück", and "Farbe", which is disabled until something is chosen. Screen 2: one row per colour part with the 14 swatches and a native `<input type="color">`, then "< {station name}" and "Fertig".
- Every tap and every `input` event of the picker shows on the figure at once.
- Accessoires has tabs Kopf, Gesicht, Hals & Schultern, In der Hand, Taschen & mehr; tabs with no pieces are hidden. Schminktisch has tabs Haare and Haut. Haut opens directly on the colour screen, with 8 skin tones from light to dark plus the picker.
- Pictures are drawn as they scroll into view, one per frame, 160 px, and reused while piece and colours are the same. Old image URLs are released.
- Buttons have German labels for screen readers, `aria-pressed` for worn pieces, and a visible focus. Escape goes back.

- [ ] **Step 1: Write the failing smoke test** against `vite preview`, in two projects that run at the same time: `chromium` at 1440 x 900 and `webkit` with the `iPhone 14 Pro Max` profile. Fail on any console error and on any request to another host.
  - `'dresses the figure'`: Start → "Los geht's!" → hold ArrowUp until "Öffnen" is visible → open Oberteile → "Farbe" is disabled → tap T-Shirt → `aria-pressed` is true → "Farbe" → "Rot" → "Fertig" → the room is back. Reopen: T-Shirt is still worn.
- [ ] **Step 2:** Run `npm run build && npm run smoke`. Expected: FAIL after "Öffnen", because no dialog opens.
- [ ] **Step 3:** Implement the dialog and the pictures.
- [ ] **Step 4:** Run again. Expected: PASS in both projects.
- [ ] **Step 5: Look at it.** Screenshots of every station, both screens, at both sizes. Expected: the figure is never hidden by the dialog, and all touch targets are at least 44 px.
- [ ] **Step 6:** Commit `feat: choose clothes and colours at the closets`.

### Task 11: Tanzecke

**Files:** Create `src/ui/tanzecke.ts`. Modify `src/app.ts`, `tests/smoke.spec.ts`.

**Interfaces:** Consumes `App`, `DANCES`, `Savings`, `Figure.play`. Produces `openTanzecke(app: App): void`.

- Lists every dance with its price or "Gehört dir", and shows her star total. Tapping a dance plays it on her figure for free, in her outfit. Which themes a dance fits is not shown.
- "Kaufen" asks "{Name} für {n} Sterne kaufen?" with "Ja, kaufen" and "Lieber nicht". With too few stars it shows "Noch {n} Sterne" instead (for 1: "Noch 1 Stern").

- [ ] **Step 1: Extend the smoke test:** `'buys Macarena once'`: start with 6 saved stars, walk to the Tanzecke, double-click "Ja, kaufen" → total 1 and "Gehört dir", and both are still there after a reload. `'shows what is missing'`: with 2 saved stars → "Noch 3 Sterne".
- [ ] **Step 2:** Run `npm run build && npm run smoke`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: watch and buy dances in the Tanzecke`.

### Task 12: Catwalk and song

**Files:** Create `src/world/catwalk.ts`, `src/audio.ts`, `public/musik/laufsteg.mp3`, `CREDITS.md`. Modify `src/app.ts`, `src/ui/controls.ts`, `tests/smoke.spec.ts`. Test `tests/audio.test.ts`.

**Interfaces:**
- Consumes: `PlaceView`, `step`, `fitDistance`, `POSES`, `DANCES`, `Savings`
- Produces: `class Song { constructor(makeContext: () => AudioContext, url: string); unlock(): void; play(): Promise<void>; stop(): void; setOn(on: boolean): void }`

- Look from the reference: teal backdrop, gold and pink arch, lights along the catwalk, confetti. Everything repeated is instanced. The curtain opens as she enters.
- Audience of simple figures on both sides, clapping by moving instanced arms, faster for 3 s after a pose, dance or jump.
- Walkable area x ±0.6, z -4.5 to 1.5. The camera follows from the front and keeps the whole outfit in view.
- One swipeable button row with a "Posen"/"Tänze" switch. Keys 1-4 are the poses. Only dances she owns are listed. "Dein letzter Tanz zählt!" appears above the dances. Starting a dance sets `round.lastDance`; walking, jumping or posing afterwards does not clear it.
- Song: one CC0 track, energetic, loopable, under 2 MB. Open the licence on the source page before using it, and record title, author, source and licence in `CREDITS.md`, together with the dance creators where known. It plays only on the catwalk, through a Web Audio gain node, and is unlocked by the "Start" tap. The button "Musik an/aus" is remembered.

- [ ] **Step 1: Write the failing audio test** with a fake context: `'off means gain 0'`; `'a hidden page suspends, a visible page resumes'`; `'an interrupted context resumes on the next tap'`; `'a song that cannot be loaded does not stop the game'`.
- [ ] **Step 2: Extend the smoke test:** `'performs on the catwalk'`: through the door → "Tänze" → Macarena is not listed → "Floss" → "Posen" → "Siegerpose" → "Musik aus", still off after a reload → "Zur Bewertung" is visible.
- [ ] **Step 3:** Run `npx vitest run tests/audio.test.ts & (npm run build && npm run smoke) & wait`. Expected: the new tests FAIL.
- [ ] **Step 4:** Implement.
- [ ] **Step 5:** Run again. Expected: PASS. Look at the catwalk at both sizes and check `renderer.info`: under 120 draw calls.
- [ ] **Step 6:** Commit `feat: catwalk with audience, poses, dances and a song`.

### Task 13: Stars and a full round

**Files:** Create `src/ui/screens.ts`. Modify `src/app.ts`, `tests/smoke.spec.ts`.

**Interfaces:** Consumes `App`, `finish`, `Result`. Produces `showStars(result: Result, onNext: () => void): void`.

- Order: stars one by one (0.5 s apart), praise and tip, "Passender Tanz! +2 Sterne" only if earned, "Du hast jetzt {n} Sterne", "Neue Runde". Extra confetti at 5 stars. A screen reader hears "{n} von 5 Sternen". With reduced motion switched on, everything appears at once.
- "Neue Runde" takes the clothes off, keeps hair and skin, and picks a different theme.

- [ ] **Step 1: Extend the smoke test:** `'plays a full round and starts the next'`: read the theme, dance the Floss, double-click "Zur Bewertung" → stars shown + bonus (2 for Geist, otherwise 0) equals the total → "Neue Runde" → a different theme → no clothes are worn. `'nothing worn still gets a kind result'`: straight through → 1 star, a praise sentence and a tip.
- [ ] **Step 2:** Run `npm run build && npm run smoke`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run types & npm test & (npm run build && npm run smoke) & wait`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: star rating and the next round`.

### Task 14: Publish and try on both devices

**Files:** Create `scripts/check-name.mjs`, `.github/workflows/seite.yml`, `README.md`, `public/manifest.webmanifest`, `public/icon-180.png`, `public/icon-512.png`. Modify `index.html`. Test `tests/check-name.test.ts`.

**Interfaces:** Produces `findName(names: string[], files: { path: string; text?: string }[]): string[]`: paths that contain a name as a whole word in their path or text, ignoring case. It throws on an empty list.

- `check-name.mjs` reads `PLAYER_NAME` (several names separated by commas), checks all tracked files, `dist` and all commit messages, and fails if a name is found. **It also fails if `PLAYER_NAME` is empty.** It prints paths or commit ids, never the name.
- `seite.yml`: on pull requests and on `main`, three jobs run side by side: types with unit tests, build with smoke tests, and build with the name check. On `main`, the site is published after all three pass. Pull requests from forks cannot read the secret, so the name check is skipped for them. Actions: `checkout@v7` (full history for the name check), `setup-node@v7`, `configure-pages@v6`, `upload-pages-artifact@v5`, `deploy-pages@v5`.
- `README.md` in German: what the game is, how to start it, and how to add it to the home screen on an iPhone (Teilen → Zum Home-Bildschirm) so the stars are kept. It says nothing about who the player is.

- [ ] **Step 1: Write the failing test** with the made-up name "Testname": found in text, in a file name and in a different case; "Testnamen" is not a match; an empty list throws.
- [ ] **Step 2:** Run `npx vitest run tests/check-name.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the script, workflow, README, icons and manifest.
- [ ] **Step 4: Ask the user** to store the name themselves, so it never appears in the session: `gh secret set PLAYER_NAME --repo schallo/mein-laufsteg`.
- [ ] **Step 5:** Commit `feat: publish the site after all checks`, push `stage-1`, switch GitHub Pages to "GitHub Actions", and open a pull request. Expected: all checks green.
- [ ] **Step 6: Ask the user** before merging, because merging puts the game online.
- [ ] **Step 7:** After the merge, open `https://schallo.github.io/mein-laufsteg/`. Expected: a full round works and no request goes to another host.
- [ ] **Step 8: The user tries it on the XS Max and the computer:** movement feels smooth in the room and on the catwalk; the joystick, "Öffnen" and the home bar do not get in each other's way; the colour picker updates the figure live; the song plays, stops on lock and comes back; stars survive closing Safari; dances are recognisable. Fix what fails, in the order given in Global Constraints for speed problems.
- [ ] **Step 9:** The player tries it. Write down what she says, without her name, as input for the stage 2 plan. Watch above all whether the rating feels fair or frustrating.
