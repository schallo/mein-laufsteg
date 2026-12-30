# Mein Laufsteg: Design

Status: approved on 2026-12-28.

Items marked **(call)** were decided by the author of this document and can be changed. Everything else comes from the brief or was agreed in conversation.

## Intent

A calm, kind 3D dress-up game for one player aged 10 or older. She gets a theme, walks through a dressing room full of closets, styles a paper-like figure without time pressure, performs and dances on the catwalk herself and gets a fair star rating. The stars she earns buy new dances. The wardrobe is large and the rating is strict enough that 5 stars are an achievement.

**Goals**
- Playable in the browser on a computer and on an iPhone XS Max, with nothing to install.
- All in-game text in German, short and easy to read.
- The player can try an early version on both devices, and her feedback shapes the rest.

**Not in this game**
- Real money in any form. The only thing to buy is dances, and only with stars earned by playing.
- Timer, accounts, photo album, saved outfits.
- AI, a server, tracking, or loading anything from other sites while playing.
- Android as a target.
- Copied assets, names or music from Dress to Impress or anyone else. The one exception is the dances, see Dances.

**It would be a failure if** the comments felt unkind, the clothes poked through each other in poses, the game stuttered on her phone, or 5 stars felt random.

## Constraints

- Minimum: iPhone XS Max with iOS 18 Safari, portrait. Computer: current Chrome, Edge, Firefox and Safari **(call)**.
- Target of 60 frames per second on the XS Max. If it falls short, simplify the audience first, then the shadows, never the figure.
- Static site on GitHub Pages. It must work from a sub-path (`/<repo>/`).
- **Privacy:** the site and its code are public. The real name of the player must not appear anywhere in them: title, address, repository name, package name, code, comments, documents, file names or commit messages. The title is "Mein Laufsteg" and the repository is `mein-laufsteg` **(call)**. An automatic check searches the finished site for the name; the name it searches for is kept outside the repository.
- Touch targets at least 44 x 44 points, clear of the notch and home bar.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **A: Tailored in code (chosen)** | Clothes are generated around the figure's measurements and bend with its skeleton. New pieces are mostly new measurements. Unusual shapes need extra care. |
| B: Modelled in Blender | Finest shapes, but 121 pieces to model, fit and export one by one, and all to refit if the figure changes. |
| C: Stiff parts like a paper doll | Quickest, but gaps at elbows and knees, and tight clothes break in poses. |

A was chosen because it suits 121 pieces and continues the look of `reference/main.js`. The reference is one frozen pose made of separate overlapping parts, so its shapes, colours and lighting carry over, but the skeleton, bending clothes and moving hair are new work.

**The dressing room and the catwalk**

| Approach | Trade-off |
|---|---|
| **A: Two separate 3D places (chosen)** | Same figure and walking controls in both, and only one place is drawn at a time. A short fade at the door instead of walking straight through. |
| B: One connected world | Best entrance, but room, stage and audience can be in view together. Highest risk of stuttering on the phone. |
| C: Painted room, 3D figure | Quickest and smoothest, but closets cannot really open and it does not match the catwalk. |

A was chosen because it feels like a real place and still protects smooth movement on the iPhone.

## A round

1. **Thema.** The theme appears large, with "Los geht's!" and "Anderes Thema". Swapping is unlimited, and the same theme never comes twice in a row **(call)**.
2. **Umkleide.** She walks around the dressing room and styles the figure, as long as she likes, then goes through the door to the catwalk.
3. **Laufsteg.** She walks, jumps, poses and dances, as long as she likes, then taps "Zur Bewertung" **(call)**.
4. **Sterne.** The stars appear one by one, then the comment, then the dance bonus if she earned it, then her new star total, then "Neue Runde".

The first screen is a start button. That tap also unlocks sound in Safari.

For a new round, clothes come off and face, hair, skin and make-up stay until the page is closed **(call)**. The figure always wears a plain top and shorts underneath, so it is never undressed **(call)**.

## Umkleide

A 3D room she walks through. The figure she moves is the one she is dressing.

```
+--------------------------------+
| Kleider   Oberteile   Hosen &  |
| [closet]  [closet]    Röcke    |
|                       [closet] |
| Schminktisch                   |
| [mirror]      she     Schuh-   |
|                       regal    |
| Accessoires                    |
| [hats, bags, glasses]          |
| Tanzecke              Laufsteg>|
+--------------------------------+
```

| Station | What she picks there |
|---|---|
| Closet Kleider & Anzüge | dresses and suits |
| Closet Oberteile | tops |
| Closet Hosen & Röcke | trousers and skirts |
| Schuhregal | shoes |
| Accessoires | Kopf and Extras, sorted by kind |
| Schminktisch | Haare, Gesicht, Schminke, Haut |
| Tanzecke | watch and buy dances, see Dances |

**Moving around**
- Third person, never from above: the camera follows behind her at shoulder height and swings round as she walks. Up is always away from the camera. Dragging looks around. (Asked for by the owner on 2026-12-30.)
- She walks with the joystick or arrow keys, as on the catwalk. Tapping or clicking a station makes the figure walk there and opens it. **(call)**
- When she stands at a station, an "Öffnen" button appears. On a computer, Enter does the same **(call)**.
- Each round starts in the middle of the room, in the plain top and shorts **(call)**. The theme stays visible at the top.
- The door to the catwalk is always open, whatever she is wearing **(call)**.

**Decoration (call)**
- One room, with decorations that change with the theme.
- Decorations use neutral colours and never show wearable pieces, otherwise the room would give away the right colours or clothes.
- Mirrors are only decoration, because a real reflection means drawing everything twice. The close-up view does the mirror's job.

**At a station**

This applies to every station except the Tanzecke. The closet opens and the view moves in, with the figure beside it. The dialog has two screens:

```
1. Aussuchen                 2. Farbe
+-----------------------+    +-----------------------+
|  closet  |  she       |    |  closet  |  she       |
|-----------------------|    |-----------------------|
| [ ] [*] [ ] [ ]  >    |    | Farbe:   o o o o o [+]|
|                       |    | Rüschen: o o o o o [+]|
| [Zurück] [Farbe >]    |    | [< Kleider]  [Fertig] |
+-----------------------+    +-----------------------+
```

- **Screen 1, the piece.** She swipes through big pictures. Tapping a piece puts it on the figure at once, in its starting colour. Tapping it again takes it off.
- **Screen 2, the colour.** It opens with "Farbe", which can be tapped once something is chosen. It does not open by itself, so that trying on several pieces stays quick **(call)**. "Fertig" goes back to the room.
- **Every choice shows on the figure at once**, colours included, even while she drags in the free colour picker. This applies to clothes, trims, shoes, accessories, hair, make-up, eyes and skin. She keeps the outfit on in the room and on the catwalk.
- **The view fits the station:** whole body at the closets, feet at the shoe rack, face at the dressing table, and the matching part of the body for accessories. She can always turn the figure **(call)**.
- On an iPhone the pictures are below the 3D view, on a computer beside it **(call)**.

**Pieces and colours**
- One piece per place. A dress or suit replaces top and bottom, and the other way round.
- **Extras:** one of each kind at the same time, so up to four plus something on the head. The kinds are Gesicht, Hals & Schultern, In der Hand, and Taschen & mehr.
- In poses that need both hands, the item in the hand disappears for the length of the pose **(call)**.
- **Pictures** are made by the game from the real pieces, in their current colour. They are created as they scroll into view so that opening a closet stays quick.
- **Colours:** a row of ready-made colours plus a free colour picker. Pieces with a second part (trim, ruffles, buttons) have a second colour, but only the main colour counts for the rating **(call)**.
- **The game never shows which pieces fit a theme.**
- **Starting colours are deliberately mixed.** At most about half of a theme's typical pieces start in one of its colours, otherwise the colour points would come for free **(call)**.
- **Gesicht:** 6 eye shapes, 4 brows, 5 mouths, free eye colour **(call)**.
- **Schminke:** lipstick, blush, eyeshadow and lashes, each with free colour, or none. **(call)**
- **Haut** has only a colour, so it opens directly on the colour screen **(call)**.
- **Haare (10) (call):** Lange Wellen, Glatt & lang, Bob, Pixie, Pferdeschwanz, Zwei Zöpfe, Dutt, Locken, Afro, Flechtzopf. Headwear must sit properly on all of them, so each hairstyle has a flatter version for wearing under hats.

## Laufsteg

| Action | Computer | iPhone |
|---|---|---|
| Walk | arrow keys or W, A, S, D | virtual joystick, bottom left |
| Jump | space, where there is nothing to open | button, bottom right |
| Open a station, press the main button of a menu | space (never confirms spending stars) | tap |
| Poses 1-10 | keys 1-9 and 0, or buttons | buttons |
| Poses 11-12 | keys Q and E, or buttons **(call)** | buttons |
| Dances | buttons | buttons |

**Poses (12) (call):** Winken, Hände in die Hüften, Siegerpose, Drehung, Luftkuss, Herz, Verbeugung, Knicks, Superheldin, Peace, Tanzschritt, Schulterblick.

- The buttons sit in one row she can swipe, with a switch between "Posen" and "Tänze" **(call)**.
- A pose is held until she walks, jumps or picks another pose or dance. Movements blend smoothly.
- The curtain opens and the audience starts clapping as she enters **(call)**.
- The figure stays on the catwalk and cannot fall off.
- The camera follows behind her, as in the dressing room. For a pose, a dance and the rating she turns to the audience and the camera comes round to the front, so the outfit is seen.
- The audience is made of simple low poly figures. It claps throughout, and louder after poses and jumps.
- Poses, dances and walking do not affect the rating. A fitting dance earns bonus stars, see Dances.

## Dances

The dances are recreations of well-known dances. This was decided by the owner of the project.

| Dance | Price in stars | Fits |
|---|---|---|
| Dab | free | Geheimagent, Popstar, Millionär |
| Floss | free | Baby, Geist |
| Running Man | free | Bauarbeiterin, Geheimagent, Mama |
| Macarena | 5 | Prinzessin, Mama, Oma |
| Gangnam Style | 10 | Sängerin, Oma, Millionär |
| Griddy | 10 | Popstar, Millionär |
| Electro Shuffle | 15 | Geist, Geheimagent |
| Orange Justice | 15 | Bauarbeiterin, Baby |
| Say So | 20 | Prinzessin, Sängerin |
| Renegade | 25 | Popstar, Sängerin |

**How they are made**
- Every move is animated from scratch. No files, music, logos or character names from Fortnite, TikTok or anyone else. The dances play to the game's own catwalk music.
- Each dance is one entry in a list, so it can be removed without changes elsewhere. Someone who has already bought a removed dance gets the stars back **(call)**.
- Long routines are shortened to a loop of their best-known part.
- The original creator is named in `CREDITS.md` where known **(call)**.

**Dancing**
- A dance loops until she walks, jumps or picks another dance or a pose. Only dances she owns appear on the catwalk.
- An item in the hand disappears during dances that need both hands, as with poses.

**Earning stars**
- After each round, the rating (1 to 5) is added to her star total. Spending stars never changes a rating.
- **The last dance she starts before "Zur Bewertung" counts.** If it fits the theme, she gets 2 bonus stars. The catwalk says "Dein letzter Tanz zählt!"
- A dance that does not fit, or no dance at all, adds nothing and costs nothing, and gets no comment.
- The game does not show in advance which dances fit. A hit is celebrated: "Passender Tanz! +2 Sterne".

**Buying in the Tanzecke (call)**
- Her figure shows any dance for free, in the outfit she is wearing.
- "Kaufen" asks once more before the stars are spent. If she does not have enough, it says how many are missing: "Noch 3 Sterne".
- The star total is shown in the Tanzecke and with the rating.

**Saving**
- The star total and the bought dances are saved in the browser, separately on each device. There is no account, so the computer and the iPhone do not share them.
- Stars are added once per round, at the moment the rating is shown, so reloading the page cannot add them twice.
- Safari can delete saved data after about a week without a visit. The game can be added to the iPhone's home screen, which largely avoids this, and `README.md` explains how **(call)**.
- If saving is not possible, the game still works, and the total lasts until the page is closed.

## Rating

Fixed rules, calculated on the device.

**Clothes, 0-10 points.** Each piece is typical (2), fitting (1) or unrelated (0) for the theme.

| Place | Points |
|---|---|
| Oberteil and Hose/Rock | 0-2 each |
| *or* Kleid/Anzug | its value counts twice, 0-4 |
| Schuhe, Kopf, Extra | 0-2 each |

Empty places give 0. Nothing takes points away.

**Several extras:** only the best one counts, for clothes points and for colour. If two are equally good, the one in a theme colour counts. The others are just for fun and never cost anything.

**Colours, 0-2 points.** Share of counted pieces whose main colour is a theme colour, with a dress or suit counting as two pieces: 75% or more gives 2, 50% or more gives 1 **(call on the percentages)**.

| Points | 0-3 | 4-5 | 6-7 | 8-9 | 10-12 |
|---|---|---|---|---|---|
| Stars | 1 | 2 | 3 | 4 | 5 |

5 stars also need at least one colour point. With 10 clothes points and none for colour, she gets 4 stars.

**Example, Prinzessin:** Riesiges Ballkleid 4 + Krone 2 + Ballerinas 1 + Perlenkette 1 = 8. In black that is 4 stars. In pink it is 10 points and 5 stars.

**Theme colours (call).** Every freely chosen colour is sorted into the nearest of these groups: Weiß, Grau, Schwarz, Braun, Beige, Rot, Orange, Gelb/Gold, Grün, Türkis, Hellblau, Dunkelblau, Lila, Rosa/Pink.

| Theme | Colours that count |
|---|---|
| Geheimagent | Schwarz, Grau, Weiß, Dunkelblau |
| Prinzessin | Rosa/Pink, Lila, Hellblau, Gelb/Gold, Weiß |
| Sängerin | Rot, Schwarz, Gelb/Gold, Lila |
| Bauarbeiterin | Orange, Gelb/Gold, Dunkelblau, Grau |
| Mama | Beige, Braun, Grün, Hellblau, Dunkelblau, Rot |
| Baby | Hellblau, Rosa/Pink, Gelb/Gold, Weiß, Türkis |
| Geist | Weiß, Grau, Hellblau |
| Popstar | Rosa/Pink, Lila, Türkis, Schwarz, Gelb/Gold |
| Oma | Lila, Beige, Braun, Grau, Rosa/Pink |
| Millionär | Gelb/Gold, Schwarz, Weiß, Dunkelblau |

**The comment** is one sentence of praise, plus one tip below 5 stars.
- **Praise** is about the worn piece with the most points. Each typical piece has its own sentence. If nothing fits, the praise is general: "Mutig kombiniert!"
- **The tip** is about the place where the most points are missing, or about colour if that would gain more. It names a place or a colour, never the exact piece: "Auf dem Kopf fehlt noch etwas Königliches."
- Several versions of each, never the same one twice in a row. No sentence criticises her or the figure.
- 5 stars get their own celebratory sentences and extra confetti.

## Wardrobe

121 pieces: 60 typical (6 per theme) and 61 to mix. Lookalikes are intended: the Diadem gives a Prinzessin 1 point where the Krone gives 2, and the Langes Nachthemd is only a near miss for Geist.

A calculation over all combinations confirmed that every theme can reach all five ratings, and that each has at least 130 outfits worth 5 stars in theme colours. Almost any random outfit gets 1 star, so she has to choose deliberately. Whether that is fun or frustrating is the main thing to watch when the player tries it.

### Kleider & Anzüge (24)

| Piece | Typical (2) | Fits (1) |
|---|---|---|
| Schwarzer Anzug | Geheimagent | Millionär |
| Trenchcoat | Geheimagent | Mama |
| Riesiges Ballkleid | Prinzessin | Sängerin |
| Schleppenkleid | Prinzessin | Sängerin, Geist |
| Glitzer-Abendkleid | Sängerin | Popstar, Millionär |
| Paillettenkleid | Sängerin | Popstar |
| Latzhose mit Warnweste | Bauarbeiterin | – |
| Wickelkleid | Mama | Oma |
| Strampler | Baby | – |
| Häschenanzug | Baby | – |
| Geisterlaken | Geist | – |
| Zerfetztes Nebelkleid | Geist | – |
| Neon-Jumpsuit | Popstar | – |
| Blümchenkleid mit Schürze | Oma | Mama |
| Goldener Anzug | Millionär | Popstar, Sängerin |
| Kunstpelzmantel | Millionär | Sängerin |
| Sommerkleid | – | Mama, Oma |
| Langes Nachthemd | – | Oma, Geist |
| Samtkleid | – | Sängerin, Prinzessin, Millionär |
| Cocktailkleid | – | Sängerin, Millionär, Popstar |
| Jeans-Latzhose | – | Baby, Mama, Bauarbeiterin |
| Tüllkleid | – | Prinzessin, Popstar |
| Kapuzenumhang | – | Geist, Geheimagent |
| Trainingsanzug | – | Popstar, Mama |

### Oberteile (22)

| Piece | Typical (2) | Fits (1) |
|---|---|---|
| Rollkragenpulli | Geheimagent | – |
| Warnweste | Bauarbeiterin | – |
| Kuschliger Strickpulli | Mama | Oma |
| Glitzerjacke | Popstar | Sängerin |
| Strickjacke | Oma | Mama |
| T-Shirt | – | Bauarbeiterin, Mama |
| Bluse mit Kragen | – | Geheimagent, Mama, Millionär |
| Kapuzenpulli | – | Popstar, Bauarbeiterin |
| Rüschenbluse | – | Prinzessin, Oma, Sängerin |
| Ringelshirt | – | Baby, Mama |
| Holzfällerhemd | – | Bauarbeiterin |
| Lederjacke | – | Popstar, Geheimagent, Sängerin |
| Blazer | – | Geheimagent, Millionär, Mama |
| Frackjacke | – | Millionär, Geheimagent, Sängerin |
| Paillettentop | – | Sängerin, Popstar |
| Strickweste | – | Oma, Mama |
| Samtweste | – | Millionär |
| Puffärmel-Oberteil | – | Prinzessin, Baby |
| Regenjacke | – | Bauarbeiterin, Mama |
| Fransenponcho | – | Oma, Geist |
| Flatterbluse | – | Geist, Sängerin |
| Sternenshirt | – | Popstar, Baby |

### Hosen & Röcke (21)

| Piece | Typical (2) | Fits (1) |
|---|---|---|
| Prinzessinnenrock | Prinzessin | Sängerin |
| Arbeitshose | Bauarbeiterin | – |
| Bequeme Jeans | Mama | Popstar, Bauarbeiterin |
| Windelhose | Baby | – |
| Neon-Leggings | Popstar | – |
| Langer Wollrock | Oma | Mama |
| Stoffhose | – | Geheimagent, Millionär, Mama |
| Faltenrock | – | Mama, Oma |
| Tüllrock | – | Prinzessin, Baby, Popstar |
| Glitzerhose | – | Popstar, Sängerin |
| Jogginghose | – | Mama, Baby |
| Anzughose | – | Geheimagent, Millionär |
| Cargohose | – | Bauarbeiterin, Geheimagent |
| Kurze Hose | – | Baby, Bauarbeiterin |
| Samtrock | – | Sängerin, Millionär |
| Flatterrock | – | Geist, Sängerin, Prinzessin |
| Karorock | – | Oma, Popstar |
| Leder-Leggings | – | Popstar, Geheimagent, Sängerin |
| Zipfelrock | – | Geist |
| Rüschenrock | – | Prinzessin, Sängerin, Oma |
| Pluderhose | – | Baby, Geist |

### Schuhe (18)

| Piece | Typical (2) | Fits (1) |
|---|---|---|
| Kristallschuhe | Prinzessin | Sängerin |
| Glitzer-Pumps | Sängerin | Prinzessin, Popstar, Millionär |
| Sicherheitsstiefel | Bauarbeiterin | – |
| Bequeme Slipper | Mama | Oma |
| Babyschühchen | Baby | – |
| Nebelschuhe | Geist | – |
| Plateaustiefel | Popstar | Sängerin |
| Filzpantoffeln | Oma | Baby |
| Goldene Schuhe | Millionär | Sängerin, Prinzessin |
| Turnschuhe | – | Popstar, Mama, Bauarbeiterin |
| Ballerinas | – | Prinzessin, Mama, Sängerin |
| Gummistiefel | – | Bauarbeiterin, Baby |
| Hausschuhe | – | Oma, Baby, Mama |
| Lackschuhe | – | Geheimagent, Millionär, Sängerin |
| Schnürstiefel | – | Geheimagent, Popstar, Oma |
| Sandalen | – | Mama, Prinzessin, Geist |
| Kuschelsocken | – | Baby, Geist, Oma |
| Schnallenschuhe | – | Millionär, Prinzessin, Geheimagent |

### Kopf (17)

| Piece | Typical (2) | Fits (1) |
|---|---|---|
| Agentenhut | Geheimagent | Millionär |
| Krone | Prinzessin | – |
| Federhaarschmuck | Sängerin | Popstar |
| Schutzhelm | Bauarbeiterin | – |
| Haartuch | Mama | Oma |
| Babymützchen | Baby | – |
| Geisterkapuze | Geist | Geheimagent |
| Headset | Popstar | Sängerin |
| Kopftuch | Oma | Mama |
| Zylinder | Millionär | – |
| Diadem | – | Prinzessin, Sängerin |
| Haarschleife | – | Baby, Prinzessin, Popstar |
| Wollmütze | – | Oma, Baby, Bauarbeiterin |
| Breiter Hut | – | Millionär, Geheimagent, Sängerin, Oma |
| Schirmmütze | – | Bauarbeiterin, Popstar, Mama |
| Blumenkranz | – | Geist, Prinzessin, Mama |
| Schleier | – | Geist, Prinzessin |

### Extras (19)

| Piece | Typical (2) | Fits (1) | Kind |
|---|---|---|---|
| Sonnenbrille | Geheimagent | Popstar, Millionär | Gesicht |
| Geheimkoffer | Geheimagent | Millionär | In der Hand |
| Zepter | Prinzessin | Millionär | In der Hand |
| Mikrofon | Sängerin | Popstar | In der Hand |
| Lange Handschuhe | Sängerin | Prinzessin, Millionär | Taschen & mehr |
| Werkzeuggürtel | Bauarbeiterin | – | Taschen & mehr |
| Große Umhängetasche | Mama | Oma | Taschen & mehr |
| Schnuller | Baby | – | Gesicht |
| Rasselkette | Geist | – | In der Hand |
| Laterne | Geist | – | In der Hand |
| Sternenbrille | Popstar | Sängerin | Gesicht |
| Häkeltuch | Oma | Mama | Hals & Schultern |
| Goldkette | Millionär | Popstar, Sängerin | Hals & Schultern |
| Gehstock | Millionär | Oma | In der Hand |
| Perlenkette | – | Prinzessin, Millionär, Oma, Sängerin | Hals & Schultern |
| Federboa | – | Popstar, Sängerin, Millionär | Hals & Schultern |
| Rucksack | – | Bauarbeiterin, Mama, Geheimagent | Taschen & mehr |
| Kuscheltier | – | Baby, Mama | In der Hand |
| Lesebrille | – | Oma | Gesicht |

## Figure and clothes

- One figure with one skeleton and fixed body measurements. All clothes are generated from those measurements plus some room, so they fit by construction.
- Clothes bend with the same skeleton. Skin that is covered is hidden, so it cannot poke through.
- Wide skirts have extra joints of their own that swing with walking and jumping and keep clear of the legs.
- Long hair moves with the head and is checked in every pose and dance like the clothes, because it falls over shoulders and sleeves.
- Extras of different kinds must not poke through each other or the clothes.
- Stiff items (crown, helmet, microphone, bag) are attached to a joint.
- Each piece is one entry in a list: name, place, theme points, colours, and which basic shape with which measurements. Adding a piece should not need changes elsewhere.
- When worn over trousers or skirts, tops are always outside **(call)**.
- **The puffy Riesiges Ballkleid is built first** and checked in every pose and dance. If it works, the approach works.
- The face is painted onto an image, as in the reference, so eyes and make-up can change freely.

## Look

As in `reference/4-lowpoly.jpg`: flat facets, strong colours, teal backdrop, gold and pink arch, lights along the catwalk, confetti. Shapes, colours and lighting from the `lowpoly` variant in `reference/main.js` can be reused.

That code draws one still picture and is not suitable for a phone as it stands. The game needs far fewer separate parts (identical ones drawn together), smaller shadows, no glow effect, and a limited resolution on high-density screens.

## Sound

- Calm music in the Umkleide, energetic music on the catwalk, with a soft change between them.
- Effects: footsteps, jump, landing, poses, clapping, putting on clothes, closets opening, the door, stars.
- Two sliders, "Musik" and "Geräusche", each with an off switch, reachable from every screen. The browser remembers these settings, the star total, the bought dances and the name she types on the start screen on the device; nothing else is stored **(call)**. The name is optional and never leaves the device.
- Volume must be controlled through Web Audio, because Safari on iPhone ignores the volume of ordinary audio elements.
- Sound pauses when the page goes into the background and resumes afterwards.
- Prefer CC0. Every file is listed in `CREDITS.md` with title, author, source and licence. All files ship with the game.

## Project setup

- TypeScript, Three.js, Vite, Vitest. No UI framework: the dialogs and buttons are plain HTML over the 3D view **(call)**.
- The rating is separate from the 3D code so it can be tested alone.
- Only one place, the room or the catwalk, is drawn at a time.
- **Automatic checks:** the star limits, the colour groups, the comment choice, the best extra, the dance bonus, buying and saving, at least two fitting dances per theme, and the whole wardrobe (every theme reaches all five ratings, 6 typical pieces per theme, every typical piece has a sentence).
- **Checks by eye:** a hidden test page showing any piece in any pose or dance, to spot clothes poking through and dances that look wrong.
- **On real devices:** each stage is tried on the XS Max before it counts as finished.
- If 3D cannot start, the game shows a short German message instead of a blank page.

## Stages

1. **Early build, playable from theme to stars.** Themes Prinzessin, Geist, Bauarbeiterin. The dressing room with all seven stations, simply furnished, with the two-screen dialog. 18 pieces: Riesiges Ballkleid, Kristallschuhe, Krone, Zepter, Geisterlaken, Nebelschuhe, Geisterkapuze, Rasselkette, Latzhose mit Warnweste, Sicherheitsstiefel, Schutzhelm, Werkzeuggürtel, T-Shirt, Bequeme Jeans, Turnschuhe, and three near misses so that choosing takes some thought: Diadem, Ballerinas, Langes Nachthemd **(call)**. At the dressing table 2 hairstyles, hair colour and skin colour. Free colours, walking, jumping, 4 poses, the 3 free dances, and Macarena to buy in the Tanzecke, so that earning, saving and spending stars can be tried. Simple audience, one catwalk song with an on/off button, rating with comments and dance bonus. Online for both devices. **The player tries it.**
2. **Everything around it.** All 12 poses, the other 6 dances, the remaining music and sounds with both sliders, clapping audience, face, make-up, all 10 hairstyles, and room decorations for the first three themes.
3. **Full wardrobe.** All 10 themes and 121 pieces, added a few themes at a time, each with its room decorations. **The player tries it again**, especially the difficulty.
4. **Polish.** Speed on the XS Max, comments, star limits, dance prices and whatever the player noticed.

## Later ideas (not in the first version)

- More themes, such as Meerjungfrau, Tierärztin or Weltall.
- Different catwalks or backdrops.
- Patterns such as dots and stripes.
- An easier or harder setting.
- Two players taking turns.

## Left to the builder

Exact shapes and measurements, animation technique, wording of comments within the rules above, music selection, file structure and the order of work within a stage.
