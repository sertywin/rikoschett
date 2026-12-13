# Apfel: das Aussehen der Spielesammlung

Die Sammlung sieht aus wie eine Apple-App von heute (iOS 26, Liquid Glass), und zwar so, wie Apple Liquid Glass
selbst einsetzt: **Der Inhalt bleibt flach** (Karten, gruppierte Listen, Spielflächen), **Glas gibt es nur auf der
Bedienebene**, die über dem Inhalt schwebt (Leiste oben, Los, Anzeigen im Spiel, Dialoge). Hell und Dunkel folgen
der Systemeinstellung oder dem runden Knopf oben rechts (Mond = Dunkel einschalten, Sonne = Hell).

Seit 2026-12-13 ersetzt Apfel den Rummel ([rummel.md](rummel.md)). Der Aufbau der Menüs bleibt (Schritte, alles auf
einen Blick, Los unten rechts), nur das Aussehen ist neu. Entwurf: [superpowers/specs/2026-12-13-apfel-design.md](superpowers/specs/2026-12-13-apfel-design.md).

## Dateien

| Datei | Was drin ist |
|---|---|
| `apfel/apfel.css` | Alle Farben (setzt die gemeinsamen Namen jeder Seite: `--sheet`, `--ink`, `--p1` …), Glas mit Rückfall, Textstile, Bausteine, und das iOS-Aussehen der Menü-Bausteine aus `plan.css` |
| `apfel/apfel.js` | `Apfel.TOENE` (Profilfarben), `Apfel.FARBEN` (Systemfarben für Zeichenflächen), `Apfel.glas()` (Glas auf Canvas), `Apfel.symbol()` (Symbole wie SF Symbols), `Apfel.SCHRIFT`; Sonne/Mond im Hell/Dunkel-Knopf |
| `tests/apfel-muster.html` | Musterblatt: jeder Baustein einmal, in Hell und Dunkel |
| `tests/apfel.test.mjs` | Farben, Kontrast der Profilfarben, Pflichtteile des Stils |
| `plan.css`, `plan.js` | Menü-Bausteine. Bleiben unverändert, weil Formklau sie von hier lädt |

Jede Seite lädt `thema.js` → `schriften/schriften.css` → `plan.css` → `apfel/apfel.css` → `plan.js` → `apfel/apfel.js`.

## Farben

Die iOS-Systemfarben, genau:

| | Hell | Dunkel |
|---|---|---|
| Hintergrund `--a-bg` | `#F2F2F7` | `#000000` |
| Fläche `--a-flaeche` | `#FFFFFF` | `#1C1C1E` |
| Schrift `--a-label` / `--a-label2` | `#000000` / `rgba(60,60,67,.6)` | `#FFFFFF` / `rgba(235,235,245,.6)` |
| Trennlinie `--a-trenner` | `rgba(60,60,67,.29)` | `rgba(84,84,88,.65)` |
| Akzent `--a-blau` | `#007AFF` | `#0A84FF` |
| Rot, Grün, Orange, Gelb | `#FF3B30` `#34C759` `#FF9500` `#FFCC00` | `#FF453A` `#30D158` `#FF9F0A` `#FFD60A` |

**Profilfarben** (`Apfel.TOENE`, eine Tabelle für alle Seiten): hell Blau `#007AFF`, Rot `#FF3B30`, Grün `#248A3D`,
Orange `#E07800`, Lila `#AF52DE`, Pink `#FF2D55`, Gelb `#A88300`, Braun `#A2845E`; dunkel die Apple-Werte. Hell sind
Grün, Orange und Gelb dunkler als bei Apple, weil Apples Töne auf Weiß zu blass sind. Spieler 1 bis 4 (`--p1…--p4`)
sind Blau, Rot, Grün, Lila. **Ausnahme:** Die Panzer in Rikoschett behalten ihre eigenen Farben und Bilder.

## Schrift

Auf iPhone, iPad und Mac echtes **SF Pro** (die Systemschrift), sonst **Inter** aus `schriften/` (SF darf nicht
mitgeliefert werden). Textstile wie in iOS: Large Title 34 px fett, Title 1 bis 3, Headline 17 px halbfett, Body 17 px,
Fußnote 13 px, mit der Laufweite von SF. Codes und Punktestände in `ui-monospace` / SF Mono (Rückfall JetBrains Mono).

## Glas

Halbdurchsichtig mit Unschärfe (`backdrop-filter: blur(24px) saturate(180%)`), Lichtkante innen oben, feiner Rand,
weicher Schatten. Wer „Transparenz reduzieren“ eingestellt hat oder einen Browser ohne `backdrop-filter` nutzt,
bekommt eine feste Fläche. Auf Zeichenflächen zeichnet `Apfel.glas()` dasselbe ohne Unschärfe, etwas dichter.

## Bausteine

- **Leiste** (`.a-leiste`): schwebt oben; darauf **Zurück** (`.a-zurueck`, Glas-Kapsel „‹ Alle Spiele“) und runde
  Glas-Knöpfe (`.theme-toggle`, `.sound-toggle`, `.a-rund`).
- **Abschnitt** (`.plan-step`, `.a-kopf`): kleine graue Großbuchstaben über einer Gruppe, wie in den Einstellungen.
- **Gruppe und Liste** (`.a-gruppe`, `.a-liste` mit `.a-zeile`): eingerückte weiße Gruppen, Trennlinie ab dem Text,
  `.mehr` zeigt den Chevron, `.a-wert` den Wert rechts.
- **Kachel** (`.plan-tile`): Fläche ohne Rand, Radius 22. Gewählt: blauer Ring innen und blaues Häkchen oben rechts.
- **Segmented Control** (`.plan-chips` mit `.plan-chip`): Kapsel, die Wahl als weißes bzw. graues Segment mit Schatten.
- **Los** (`.plan-go`, `.a-knopf`): blaue Kapsel 50 px hoch. Abwandlungen: `.glas`, `.zweit` (grau getönt, blaue
  Schrift), `.klein`, `.laden` (wie der „Laden“-Knopf im App Store), `.text`, `.rot`, `.breit`.
- **Karte** (`.a-karte`): wie im App Store, große Radien, weicher Schatten.
- **Schalter** (`.a-schalter`), **Textfeld** (`.a-feld`), **Tasten** (`kbd`, kleine macOS-Tastenkappe).
- **Sheet** (`.a-sheet`): Dialog aus dichtem Glas, Radius 34, gleitet mit Feder herein.

## Bewegung

Federn wie in iOS (`--a-feder` für Sheets, `--a-druck` für Knöpfe), höchstens 0,4 s: Knöpfe und Kacheln geben beim
Drücken nach, das Häkchen springt auf, Sheets gleiten herein. Wer weniger Bewegung eingestellt hat, bekommt keine.
