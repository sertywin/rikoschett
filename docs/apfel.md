# Apfel: das Aussehen der Spielesammlung

Die Sammlung sieht aus wie eine Apple-App von heute (iOS 26, Liquid Glass), und zwar so, wie Apple Liquid Glass
selbst einsetzt: **Der Inhalt bleibt flach** (Karten, gruppierte Listen, Spielflächen), **Glas gibt es nur auf der
Bedienebene**, die über dem Inhalt schwebt (Leiste oben, Los, Anzeigen im Spiel, Dialoge). Hell und Dunkel folgen
der Systemeinstellung oder dem runden Knopf oben rechts (Mond = Dunkel einschalten, Sonne = Hell).

Apfel ist das Aussehen **in der Demo** (seit 2026-12-13). Ohne Demo bleibt der Rummel ([rummel.md](rummel.md)). Der Aufbau
der Menüs ist in beiden gleich (Schritte, alles auf einen Blick, Los unten rechts), nur das Aussehen unterscheidet sich.

## Zwei Fassungen und die Weiche

Jede Seite gibt es zweimal: die Rummel-Seite (`spiele.html`, `index.html`, `groessen.html`, `hakenschlag.html`,
`querschlaeger.html`, `rauswurf.html`) und daneben ihre Apfel-Fassung (`spiele-apfel.html`, `rikoschett-apfel.html`,
`groessen-apfel.html`, `hakenschlag-apfel.html`, `querschlaeger-apfel.html`, `rauswurf-apfel.html`).
`apfel/weiche.js` ist das erste Skript jeder Seite und entscheidet:

- `?demo` in der Adresse oder die im Tab gemerkte Demo (`sessionStorage 'spiele-demo' = '1'`): Rummel-Seite leitet auf
  die Apfel-Fassung um. Adresse (Code, Lobby) und `#` bleiben erhalten, ein `?demo` gilt danach im ganzen Tab.
- Demo im Tab ausgeschaltet (`'0'`): die Apfel-Fassung leitet zurück auf die Rummel-Seite.
- Eine Apfel-Fassung direkt geöffnet schaltet die Demo im Tab ein.
- Der Demo-Knopf im Startmenü fragt nach dem Umschalten `Weiche.pruefen()`, außer mitten in einer Lobby (die
  Verbindung risse sonst ab); dann wechselt das Aussehen beim nächsten Seitenwechsel.

Die Links zwischen den Seiten zeigen in beiden Fassungen auf die Rummel-Namen (`spiele.html` …); die Weiche führt
weiter. Ein Freund, der ohne Demo einem Spiel beitritt, sieht den Rummel-Look; gespielt wird gleich.
**Änderungen an einem Spiel gehören in beide Dateien.** Tests: `tests/run.html` (Rikoschett, Rummel) und
`tests/run-apfel.html` (Rikoschett, Apfel) mit denselben Testdateien; die Seiten-Tests (`seite.html`) prüfen die
Apfel-Fassungen; die Online-Tests (`*-e2e.mjs`) mit der Adresse der gewünschten Fassung aufrufen. Entwurf: [superpowers/specs/2026-12-13-apfel-design.md](superpowers/specs/2026-12-13-apfel-design.md).

## Dateien

| Datei | Was drin ist |
|---|---|
| `apfel/apfel.css` | Alle Farben (setzt die gemeinsamen Namen jeder Seite: `--sheet`, `--ink`, `--p1` …), Glas mit Rückfall, Textstile, Bausteine, und das iOS-Aussehen der Menü-Bausteine aus `plan.css` |
| `apfel/apfel.js` | `Apfel.TOENE` (Profilfarben), `Apfel.FARBEN` (Systemfarben für Zeichenflächen), `Apfel.glas()` (Glas auf Canvas), `Apfel.symbol()` (Symbole wie SF Symbols), `Apfel.SCHRIFT`; Sonne/Mond im Hell/Dunkel-Knopf |
| `tests/apfel-muster.html` | Musterblatt: jeder Baustein einmal, in Hell und Dunkel |
| `apfel/weiche.js` | Weiche: mit Demo die Apfel-Fassung, ohne Demo die Rummel-Seite |
| `tests/apfel.test.mjs` | Farben, Kontrast der Profilfarben, Pflichtteile des Stils, Weiche |
| `plan.css`, `plan.js` | Menü-Bausteine. Bleiben unverändert, weil Formklau sie von hier lädt |

Jede Apfel-Fassung lädt `apfel/weiche.js` → `thema.js` → `schriften/schriften.css` → `plan.css` → `apfel/apfel.css` → `plan.js` → `apfel/apfel.js`.
Querschläger und Rauswurf brauchen die Menü-Bausteine aus `plan.css`/`plan.js` nicht und laden nur
`thema.js` → `schriften/schriften.css` → `apfel/apfel.css` → `apfel/apfel.js`; ihre Kacheln und Segmented Controls
sind `.a-kachel` und `.a-segmente`.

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
bekommt eine feste Fläche. Auf Zeichenflächen zeichnet `Apfel.glas()` dasselbe ohne Unschärfe, etwas dichter, und
bei „Transparenz reduzieren“ ebenfalls fest.

## Bausteine

- **Leiste** (`.a-leiste`): schwebt oben; darauf **Zurück** (`.a-zurueck`, Glas-Kapsel „‹ Alle Spiele“), Textknöpfe
  als Glas-Kapseln 44 hoch (`.a-kapsel`, eingeschaltet mit `aria-pressed="true"` in Blau, z. B. Demo, Steuerung) und
  Anzeigen wie der Punktestand (`.a-glas`). **Hell/Dunkel und Ton** (`.theme-toggle`, `.sound-toggle`, Glas-Kreise 44 px)
  legt `apfel.css` fest oben rechts hin (mit Safe Area, 8 px Abstand zueinander), wenn sie direkt in `body` hängen,
  wie `Thema.knopf()` es tut; die Leiste hält rechts so viel Platz frei, dass ihr letzter Knopf 8 px davor endet.
  Im laufenden Spiel blendet die Seite sie mit `.away` aus (auch Knöpfe in der Leiste).
- **Abstände**: `--a-leiste-platz` ist der Abstand oben unter der Leiste (dort beginnt der Large Title, auf allen
  Seiten gleich hoch), `--a-los-platz` der Abstand unten, den der Inhalt über dem schwebenden Los frei hält.
- **Abschnitt** (`.plan-step`, `.a-kopf`): kleine graue Großbuchstaben über einer Gruppe, wie in den Einstellungen.
- **Gruppe und Liste** (`.a-gruppe`, `.a-liste` mit `.a-zeile`): eingerückte weiße Gruppen, Trennlinie ab dem Text,
  `.mehr` zeigt den Chevron, `.a-wert` den Wert rechts.
- **Kachel** (`.plan-tile`, ohne `plan.js` `.a-kachel` mit `aria-pressed`): Fläche ohne Rand, Radius 22. Gewählt: blauer
  Ring innen und blaues Häkchen oben rechts. Beide Klassen teilen sich dieselben Regeln.
- **Segmented Control** (`.plan-chips` mit `.plan-chip`): Kapsel, die Wahl als weißes bzw. graues Segment mit Schatten.
  Ohne `plan.js` dasselbe mit Radios: `<div class="a-segmente" role="radiogroup"><label><input type="radio"><span>…</span></label>…</div>`,
  mit `.breit` über die ganze Zeile (die Segmente teilen sie gleich auf).
- **Los** (`.plan-go`, `.a-knopf`): blaue Kapsel 50 px hoch. Abwandlungen: `.glas`, `.zweit` (grau getönt, blaue
  Schrift), `.klein`, `.laden` (wie der „Laden“-Knopf im App Store), `.text`, `.rot`, `.breit`.
- **Los-Bereich** (`.a-los`): schwebt unten rechts als Glas-Kapsel mit 8 px Rand, darin Los und Zweitknöpfe wie
  „Online“ (Los ganz rechts). Auf dem Handy (bis 600 px) über die ganze Breite, 12 px vom Rand, ohne Tastenkappen.
- **Karte** (`.a-karte`): wie im App Store, große Radien, weicher Schatten.
- **Schalter** (`.a-schalter`), **Textfeld** (`.a-feld`), **Tasten** (`kbd`, kleine macOS-Tastenkappe).
- **Sheet** (`.a-sheet`): Dialog aus dichtem Glas, Radius 34, gleitet mit Feder herein. Dahinter dunkelt
  `.a-abdunkeln` ab; es blendet nur rückwärts gefüllt ein, denn eine gehaltene Deckkraft-Animation machte die Ebene zur
  Grenze für `backdrop-filter`, das Sheet darin wäre nicht mehr unscharf.

## Bewegung

Federn wie in iOS (`--a-feder` für Sheets, `--a-druck` für Knöpfe), höchstens 0,4 s: Knöpfe und Kacheln geben beim
Drücken nach, das Häkchen springt auf, Sheets gleiten herein. Wer weniger Bewegung eingestellt hat, bekommt keine.
