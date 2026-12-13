# Rummel: das frühere Aussehen der Spielesammlung

> **Abgelöst am 2026-12-13 durch [Apfel](apfel.md).** Keine Seite dieses Projekts lädt `rummel/` noch. Die Dateien bleiben liegen, weil Formklau `rummel/rummel.css` und `rummel/rummel.js` von hier lädt.

Die Sammlung ist ein **Rummelplatz**. Das Startmenü ist der Platz selbst, jedes Spiel ist eine **Bude** darauf.
Hell heißt **Rummel am Tag** (Sägemehl, Sahne-Lack, die Glühbirnen sind aus), Dunkel heißt **Rummel bei Nacht**
(Nachtblau, die Glühbirnen leuchten). Der runde Knopf oben rechts schaltet zwischen Tag (Sonne) und Nacht (Mond).

Seit 2026-12-12 ersetzt der Rummel den alten Papier-und-Tinte-Look mit Rotstift (Gefechtsplan). Der Aufbau der
Menüs bleibt (Schritte, alles auf einen Blick, Los unten rechts), nur das Aussehen ist neu.

## Dateien

| Datei | Was drin ist |
|---|---|
| `rummel/rummel.css` | Alle Farben (überschreibt die alten Farben jeder Seite, gleiche Namen: `--sheet`, `--ink`, `--p1` …), Leuchtschrift, Himmel, Knöpfe, und das Rummel-Aussehen der Menü-Bausteine aus `plan.css` |
| `rummel/rummel.js` | `Rummel.lichter()` (Leuchtschrift aus Glühbirnen), `Rummel.himmel()` (Himmel, Riesenrad, Zelt, Lichterkette), ersetzt `Plan.krakel` durch Leuchtschrift und schaltet `Plan.hand` ab |
| `plan.css`, `plan.js` | Menü-Bausteine (Schritte, Kacheln, Wahlknöpfe, Kreis um die Wahl). Bleiben, weil Formklau sie von hier lädt |

Jede Seite lädt `rummel/rummel.css` **nach** `plan.css` und `rummel/rummel.js` **nach** `plan.js`.

## Farben

Lack der Buden (in beiden Tageszeiten gleich): Budenrot `--r-rot #d63b2f`, Sahne `--r-sahne #fbf0d9`, Messing
`--r-gold #f0b429`, Türkis `--r-tuerkis #1d8f8a`, Pflaume `--r-pflaume #6e3a86`, Senf `--r-senf #f2c230`,
Schildschwarz `--r-schild #22172f` (die dunklen Leuchtschild-Kästen).

| | Tag (hell) | Nacht (dunkel) |
|---|---|---|
| Fläche `--sheet` | `#fdf6e6` Sahne | `#1b2147` Nachtblau |
| Schrift `--ink` | `#24182f` Pflaumentinte | `#fbefd6` warmes Sahneweiß |
| Spieler 1–4 `--p1…--p4` | `#1b7f8c` `#d63b2f` `#4f8a2b` `#7d3c8c` | `#3fc3c0` `#ff6a55` `#8fd35e` `#c98ae0` |
| Glühbirne `--r-birne` | `#f6e6b9` (aus) | `#ffd36a` (glüht) |
| Birne an `--r-birne-an` | `#ffc642` | `#ffe08a` |
| Ring um die Wahl `--r-ring` | Budenrot | Birnengelb, leuchtend |

Zeichenflächen (Canvas) lesen ihre Farben aus den Tabellen der Spiele (`THEMES` o. ä.); dort stehen dieselben Werte.

## Schrift

- **Leuchtschrift** (eigene Glühbirnen-Schrift, 5 × 7 Birnen, `Rummel.lichter`): Eingangsschild, Budenschilder,
  Spieltitel, große Momente (Sieg, „Fertig“). Nur Großbuchstaben, ß wird SS. Der Text bleibt für Vorleseprogramme lesbar.
- **Caveat Brush** (`--brush`): gemalte Budenschilder – Überschriften, Schritte, Stempel.
- **Mali** (`--ui`): alles andere.
- **JetBrains Mono** (`--mono`): nur Lobby-Codes und Punktestände.

## Bausteine

- **Bude**: Leuchtschild oben (`h2`), Markise darunter, Schaukasten mit Szene, Text, Holztresen mit „… starten“.
  Die Kante der Markise verrät das Spiel: Formklau Klötzchen (türkis), Rikoschett Bögen wie an der Schießbude (rot),
  Größen schätzen ein gelbes Maßband, Hakenschlag Wimpel (pflaume).
- **Gewählt** heißt: das Schild geht an (bei Tag gehen die Birnen an, bei Nacht strahlen sie, außen läuft das Licht).
  Auf den Spielseiten liegt statt des Rotstifts ein **Ring aus Glühbirnen** um die Wahl.
- **Los**: der dicke rote Jahrmarktsknopf mit Messingrand, der sich beim Klick eindrückt.
- **Kacheln** sind Eintrittskarten (gestrichelte Abrisskante innen), **Wahlknöpfe** Wertmarken (gewählt = Budenrot).
- **Tasten** sind Messingmarken.
- **Kasse** (Online mit Freunden): der Code ist eine gelbe Eintrittskarte mit Kerben; der Code wird in den
  Schlitz am Kassenhäuschen getippt.
- **Eintrittsband**: Name und Farbe, wie ein Stoffband am Handgelenk mit Druckknopf.
- **Gewinnzettel** „Heute Abend“: Losbuden-Zettel mit rotem Rand.
- **Wegweiser** (`.r-wegweiser`): das kleine Schild „‹ Alle Spiele“.
- **Holztresen** (`.r-tresen`): Holzstreifen ganz unten an einer Bude oder Karte.

## Bewegung

Ein großer Moment: Beim Laden schalten sich die Leuchtschriften einmal von links nach rechts ein. Sonst bewegt sich
von selbst nur das Riesenrad (eine Umdrehung in gut zwei Minuten) und ein paar funkelnde Birnen bei Nacht. Alles
andere antwortet auf die Maus. Wer weniger Bewegung eingestellt hat, bekommt keine.
