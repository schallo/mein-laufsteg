# Mein Laufsteg

Ein ruhiges Anzieh- und Laufsteg-Spiel in 3D für den Browser. Du bekommst ein Thema, suchst in der Umkleide Kleider, Schuhe, Accessoires, Haare und Farben aus und gehst damit auf den Laufsteg. Dort läufst, springst, posierst und tanzt du. Am Ende gibt es Sterne, und mit den Sternen kaufst du neue Tänze.

**Spielen:** https://schallo.github.io/mein-laufsteg/

## Auf dem iPhone

Öffne die Seite in Safari und tippe auf **Teilen → Zum Home-Bildschirm**. So startet das Spiel wie eine App, und deine Sterne bleiben erhalten. Mach das am besten vor dem ersten Spielen: Sterne, die du vorher in Safari gesammelt hast, kommen vielleicht nicht mit.

## Steuerung

| | Computer | Handy |
|---|---|---|
| Laufen | Pfeiltasten oder W, A, S, D | Joystick |
| Weiter im Menü | Leertaste | rosa Knopf |
| Springen | Leertaste (wo es nichts zu öffnen gibt) | Knopf rechts unten |
| Schrank öffnen | Leertaste, Enter oder „Öffnen“ | „Öffnen“ oder Schrank antippen |
| Umsehen | mit der Maus ziehen | mit dem Finger ziehen |
| Figur drehen (am Schrank) | mit der Maus ziehen | mit dem Finger ziehen |
| Posen | Tasten 1 bis 9, 0, Q und E | Knöpfe |
| Musik und Geräusche | Knopf ♪ oben rechts | Knopf ♪ oben rechts |

## Entwickeln

```
npm install
npm run dev
```

`npm test` prüft die Regeln, `npm run types` die Typen. `npm run build && npm run smoke` spielt das Spiel in zwei Browsern durch (beim ersten Mal vorher `npx playwright install chromium webkit`).

Das Spiel speichert nur Sterne, gekaufte Tänze, die Lautstärken und den Namen, den du am Start eingibst (freiwillig), und nur auf dem eigenen Gerät. Musik und Quellen: [CREDITS.md](CREDITS.md).
