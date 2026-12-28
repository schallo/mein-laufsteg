# Stage 2 (Everything Around It) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** All 12 poses, all 10 dances, music and sounds with two sliders, face, make-up, 10 hairstyles, and a dressing room decorated for each of the first three themes.

**Architecture:** Extends the lists of stage 1 (moves, dances, hair) and adds three small units: `Sound` (all audio), `Makeup` (what the face painter draws) and `decor` (theme decorations). Rating rules, wardrobe and themes do not change.

**Tech Stack:** as in stage 1; no new dependency.

**Spec:** `docs/superpowers/specs/2026-12-28-mein-laufsteg-design.md`, item 2 under "Stages". The owner asked to continue without another review of the plan ("continue implementation according plan, will test later"), so nothing goes online before they have tested it.

## Global Constraints

Those of `2026-12-28-stage-1-early-build.md` apply unchanged, except the branch: work on `stage-2`, never merge without the owner's yes. In addition:

- Effects are generated with Web Audio; only the room song is a new file, and it is CC0.
- Decorations use neutral colours and never show wearable pieces.
- Data saved by stage 1 (stars, dances, name, `music: false`) stays valid.

## Decisions

- Poses 11 and 12 are on Q and E, because W walks since the first play test (the spec said Q and W).
- A saved `music: false` becomes music off with the volume kept.
- Face (eyes, brows, mouth) and make-up belong to `Look`, which already survives a new round.
- Hairstyles without long hair share one flat version under hats; long ones share the existing long one.

## Review Focus

1. Saved data from stage 1 is opened with stage 2: stars and dances are kept, music stays off if it was off. (Task 1)
2. A slider is dragged to 0, or the switch is off: complete silence, also for effects already scheduled. (Task 1)
3. Rapid changes room → catwalk → room while songs still load: never two songs at once. (Task 1)
4. Any hairstyle with any headwear, and any pose with the ball gown: nothing pokes through. (Tasks 3, 4, 5)
5. Make-up set to "Ohne": the face looks clean, and the colour screen cannot be opened for nothing. (Task 6)

---

### Task 1: Volumes, songs and effects

**Files:** Modify `src/logic/savings.ts`, `src/audio.ts`, `src/app.ts`; add `public/musik/umkleide.mp3`; tests `tests/savings.test.ts`, `tests/audio.test.ts`.

**Interfaces — Produces:**
- `Saved { stars; bought; name; music: Volume; sounds: Volume }`, `Volume { on: boolean; level: number }` (level 0..1), `Savings.setVolume(which: 'music' | 'sounds', v: Volume)`
- `class Sound { unlock(); song(id?: 'umkleide' | 'laufsteg'); play(effect: Effect); clap(on: boolean); setVolume(which, v) }`
- `type Effect = 'schritt' | 'sprung' | 'landung' | 'pose' | 'anziehen' | 'schrank' | 'tuer' | 'stern'`

- [ ] Tests first: old data `{music:false}` reads as `{on:false, level:0.7}`; levels outside 0..1 or not numbers fall back; `setVolume` survives a reload; off means gain 0; switching songs stops the old one after a soft change; asked for A then B while loading, only B plays; effects before unlock or without sound do nothing; the existing song tests still hold.
- [ ] Run them (fail), implement, run (pass), commit.

### Task 2: Sound panel on every screen

**Files:** Create `src/ui/sound-panel.ts`; modify `src/app.ts`, `src/ui/performance.ts`, `src/ui/style.css`; test `tests/smoke.spec.ts`.

- [ ] Play-through test first: on start, room, open station, catwalk and rating a button "Ton" opens a panel with sliders "Musik" and "Geräusche" and a switch each; settings survive a reload; Escape closes it; arrow keys in a slider do not walk her.
- [ ] Hook the effects to footsteps, jump, landing, pose, dressing, closet, door, stars and the audience. Commit.

### Task 3: Twelve poses

**Files:** Modify `src/figure/moves.ts`, `src/app.ts`; tests `tests/moves.test.ts`, `tests/smoke.spec.ts`.

- [ ] Tests first: `POSES` has the 12 of the spec in its order; the existing checks run on each; hands never enter head or chest in any pose or dance; keys 1-9, 0, Q, E.
- [ ] Animate, look at each from the front and side, commit.

### Task 4: Six dances

**Files:** Modify `src/data/dances.ts`, `src/figure/moves.ts`, `src/logic/savings.ts`, `CREDITS.md`; tests `tests/data.test.ts`, `tests/moves.test.ts`, `tests/savings.test.ts`.

- [ ] Tests first: the spec's ten dances with prices and themes; at least two fitting dances per theme; every dance has a move.
- [ ] Animate Gangnam Style, Griddy, Electro Shuffle, Orange Justice, Say So, Renegade as short loops; look at frame rows; commit.

### Task 5: Ten hairstyles

**Files:** Modify `src/figure/hair.ts`; tests `tests/garments.test.ts`.

- [ ] Tests first: the ten names of the spec in order; each valid, flat and not, under 4,000 triangles; no hair in front of the eyes.
- [ ] Build, look at front, side, back, with every headwear, commit.

### Task 6: Face and make-up

**Files:** Create `src/data/face.ts`; modify `src/figure/face.ts`, `src/figure/figure.ts`, `src/ui/station.ts`, `src/ui/thumbnails.ts`; tests `tests/face.test.ts`, `tests/smoke.spec.ts`.

**Interfaces — Produces:** `Features { eyes; eyeColor; brows; mouth; lipstick?; blush?; shadow?; lashes? }` where the last four are a colour or undefined for none; `EYES` (6), `BROWS` (4), `MOUTHS` (5), each `{ id, name }`.

- [ ] Tests first: 6, 4 and 5 shapes; every shape paints differently; none means that layer is not painted; the play-through chooses eyes, a lipstick with colour, and removes it again.
- [ ] Paint, add tabs "Gesicht" and "Schminke" to the dressing table, look at all, commit.

### Task 7: Room decorations

**Files:** Create `src/world/decor.ts`; modify `src/world/room.ts`, `src/app.ts`; tests `tests/decor.test.ts`.

**Interfaces — Produces:** `decorate(theme: ThemeId): Object3D | undefined`; `Room.setTheme(theme: ThemeId)`.

- [ ] Tests first: each of the three themes has its own decoration, only in neutral colours (saturation below 0.35), and none of it stands where she walks.
- [ ] Build, look at each, commit.

### Task 8: Finish

- [ ] README, CREDITS, spec changes from "Decisions"; all checks; speed at phone and computer size; pictures of every screen.
- [ ] Final review by a fresh reviewer, one fix pass, push, pull request. The owner tests before it is merged.
