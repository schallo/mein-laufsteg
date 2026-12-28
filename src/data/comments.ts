import type { PieceId, Place, ThemeId } from './types';

/** Own sentences for the pieces that are typical for a theme. */
export const PRAISE: Record<PieceId, string[]> = {
  'riesiges-ballkleid': ['In diesem Ballkleid gehört dir der ganze Tanzsaal!', 'So viele Rüschen, das ist wahrhaft königlich!'],
  kristallschuhe: ['Deine Kristallschuhe glitzern bei jedem Schritt!', 'Mit diesen Schuhen beginnt jedes Märchen!'],
  krone: ['Die Krone funkelt wie in einem echten Schloss!', 'Mit dieser Krone verneigt sich das ganze Publikum!'],
  zepter: ['Mit dem Zepter regierst du den Laufsteg!', 'Das Zepter ist ein königlicher Einfall!'],
  geisterlaken: ['Das Geisterlaken ist herrlich schaurig!', 'Buh! In diesem Laken spukt es richtig schön!'],
  nebelschuhe: ['Mit den Nebelschuhen schwebst du fast!', 'Deine Schuhe sehen aus wie aus Nebel gemacht!'],
  geisterkapuze: ['Die Kapuze macht dich wunderbar geheimnisvoll!', 'Unter dieser Kapuze wohnt ein echter Spuk!'],
  rasselkette: ['Die Kette rasselt wie im alten Spukschloss!', 'Klirr, klirr! Die Rasselkette ist richtig schön gruselig!'],
  'latzhose-mit-warnweste': ['Mit Latzhose und Weste kann der Bau beginnen!', 'So sieht eine echte Chefin auf der Baustelle aus!'],
  sicherheitsstiefel: ['Mit diesen Stiefeln stehst du überall sicher!', 'Die Stiefel sind bereit für jede Baustelle!'],
  schutzhelm: ['Helm auf und los, das ist perfekt!', 'Mit dem Schutzhelm denkst du an alles!'],
  werkzeugguertel: ['Mit dem Werkzeuggürtel reparierst du einfach alles!', 'Alles griffbereit, der Gürtel ist eine tolle Wahl!'],
};

/** For pieces that fit but are not typical. */
export const FITS = (name: string): string[] => [`Gute Idee: ${name}!`, `${name}: Das passt!`];

export const GENERAL = ['Mutig kombiniert!', 'Das ist ganz dein eigener Stil!'];

export const CELEBRATE = [
  'Wow, das Publikum tobt! Einfach perfekt!',
  'Fünf Sterne! Besser geht es nicht!',
  'Was für ein Auftritt! Alles passt zusammen!',
  'Der ganze Saal jubelt dir zu!',
];

/** A tip names a place or a colour, never the exact piece. */
export const TIPS: Partial<Record<ThemeId, Record<Place | 'farbe', string[]>>> = {
  prinzessin: {
    kleid: ['Dein Kleid darf noch festlicher sein.', 'Für den Schlossball geht es noch prächtiger.'],
    oberteil: ['Obenherum fehlt noch etwas Festliches.', 'Im Schloss trägt man gern etwas Prächtiges.'],
    hose: ['Zum Tanzen im Schloss passt etwas Schwungvolles.', 'Untenherum darf es noch märchenhafter werden.'],
    schuhe: ['Deine Füße wünschen sich etwas Märchenhaftes.', 'Bei den Schuhen darf es noch mehr funkeln.'],
    kopf: ['Auf dem Kopf fehlt noch etwas Königliches.', 'Dein Haar wartet noch auf etwas Funkelndes.'],
    extra: ['Etwas Königliches in der Hand wäre toll.', 'Ein edles Extra macht den Auftritt noch schöner.'],
    farbe: ['Probier doch mal zarte Märchenfarben.', 'Rosa, Lila oder Gold passen gut ins Schloss.'],
  },
  geist: {
    kleid: ['Dein Gewand darf noch schauriger flattern.', 'Zum Spuken passt etwas ganz Weites.'],
    oberteil: ['Obenherum darf es noch geisterhafter werden.', 'Zum Spuken fehlt noch etwas Flatterndes.'],
    hose: ['Geister tragen gern etwas, das schwebt.', 'Untenherum darf es noch mehr wehen.'],
    schuhe: ['Geister treten ganz leise auf, auch bei den Schuhen.', 'Deine Füße dürfen noch geheimnisvoller aussehen.'],
    kopf: ['Auf dem Kopf fehlt noch etwas Geheimnisvolles.', 'Geister verstecken ihren Kopf gern ein bisschen.'],
    extra: ['Ein Geist hat gern etwas Unheimliches dabei.', 'Mit etwas, das klirrt, spukt es sich besser.'],
    farbe: ['Geister mögen es hell und neblig.', 'Probier doch mal Farben wie Mondlicht.'],
  },
  bauarbeiterin: {
    kleid: ['Auf der Baustelle braucht es etwas Robustes.', 'Deine Kleidung darf noch mehr nach Arbeit aussehen.'],
    oberteil: ['Obenherum hilft etwas, das man weit sieht.', 'Für den Bau fehlt oben noch etwas Robustes.'],
    hose: ['Zum Anpacken passt etwas mit festem Stoff.', 'Untenherum darf es noch robuster werden.'],
    schuhe: ['Auf der Baustelle brauchen deine Füße mehr Schutz.', 'Bei den Schuhen darf es ruhig fester sein.'],
    kopf: ['Dein Kopf braucht auf der Baustelle noch Schutz.', 'Auf dem Kopf fehlt noch etwas Sicheres.'],
    extra: ['Zum Bauen fehlt dir noch das richtige Zubehör.', 'Wo sind denn deine Schrauben und Zangen?'],
    farbe: ['Leuchtende Farben sieht man auf der Baustelle besser.', 'Probier doch mal kräftige Warnfarben.'],
  },
};
