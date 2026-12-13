# Apfel: die Sammlung im Apple-Look (Liquid Glass)

## Warum
Der Nutzer will die ganze Sammlung im Apple-UI-Look, „sehr genau“: sie soll sich anfühlen wie eine echte App von
Apple von heute (iOS 26 / macOS 26, Liquid Glass), nicht nur grob in die Richtung gehen. Der Rummel-Look fliegt
komplett raus, so wie der Rummel damals den Papier-Look ersetzt hat (nicht hinter `?demo`).

## Ziele
- Alle Seiten: Startmenü (`spiele.html`), Rikoschett (`index.html`, Menü auf der Zeichenfläche), Größen schätzen,
  Hakenschlag, Querschläger, Rauswurf. Menüs, Dialoge, Anzeigen im Spiel, Endbildschirme, Lobby.
- Liquid Glass richtig: **Glas nur auf der Bedienebene**, die über dem Inhalt schwebt (Leiste oben mit Zurück und
  Hell/Dunkel, schwebender Los-Knopf, Anzeigen über dem laufenden Spiel, Dialoge/Sheets). **Inhalt bleibt flach**:
  Karten, gruppierte Listen, Spielflächen.
- Apple-Systemfarben exakt, Hell und Dunkel.
- Hell/Dunkel-Schalter bleibt (thema.js), Tests bleiben grün.

## Nicht-Ziele
- Spielregeln, Spielablauf, Steuerung, Online-Protokoll: unverändert.
- Panzerbilder (`bilder/panzer-*.png`): bleiben.
- Formklau (eigenes Projekt): lädt `plan.css`/`plan.js` von hier. Die beiden Dateien bleiben deshalb unverändert,
  das Apple-Aussehen der Bausteine kommt als Überschreibung aus `apfel/apfel.css`. Formklau selbst wird nicht umgebaut.

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)
- „Glassmorphism“ überall: milchige Karten, Glas auf Inhalt, Regenbogen-Verläufe.
- Rummel-Reste: Leuchtschrift, Glühbirnen, Markisen, Holztresen, Riesenrad, Pinselschrift, Messingtasten.
- Fast-Apple: falsche Grautöne, falsche Radien, Schatten wie Material Design, Lila-Verläufe.

## Ansätze
1. **Klassisches iOS (bis 18)**: flach, ruhig, gut lesbar. Abgelehnt: wirkt wie 2020, „sehr genau Apple“ heißt heute Liquid Glass.
2. **Liquid Glass überall**: alles aus Glas. Abgelehnt: widerspricht Apples eigenen Regeln, schlechter lesbar, langsamer.
3. **Liquid Glass richtig (gewählt)**: flacher Inhalt, Glas nur auf der schwebenden Bedienebene, iOS-26-Formen
   (Kapseln, große Radien). Der Nutzer hat das gewählt.

## Festgelegt
### Schrift
- `--font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", system-ui, sans-serif`.
  Auf Apple-Geräten echtes SF (Systemschrift), sonst **Inter** (variable, selbst gehostet in `schriften/`, OFL).
  SF Pro darf nicht mitgeliefert werden (Apple-Lizenz).
- `--mono: ui-monospace, "SF Mono", "JetBrains Mono", monospace` (Codes, Punktestände, tabular-nums).
- iOS-Textstile: Large Title 34/41 700; Title1 28/34 700; Title2 22/28 700; Title3 20/25 600; Headline 17/22 600;
  Body 17/22 400; Callout 16/21; Subheadline 15/20; Footnote 13/18; Caption 12/16; Caption2 11/13.
  Laufweite wie SF (negativ bei 15–17 px, z. B. −0,43 px bei 17).
- Mali, Caveat Brush, Permanent Marker werden nicht mehr geladen.

### Farben (iOS-Systemfarben)
| | Hell | Dunkel |
|---|---|---|
| Hintergrund (systemGroupedBackground) | `#F2F2F7` | `#000000` |
| Fläche (secondarySystemGroupedBackground) | `#FFFFFF` | `#1C1C1E` |
| Fläche 3 (tertiary) | `#F2F2F7` | `#2C2C2E` |
| label | `#000000` | `#FFFFFF` |
| secondaryLabel | `rgba(60,60,67,.6)` | `rgba(235,235,245,.6)` |
| tertiaryLabel | `rgba(60,60,67,.3)` | `rgba(235,235,245,.3)` |
| separator | `rgba(60,60,67,.29)` | `rgba(84,84,88,.65)` |
| fill / secondaryFill / tertiaryFill | `rgba(120,120,128,.2/.16)`, `rgba(118,118,128,.12)` | `rgba(120,120,128,.36/.32)`, `rgba(118,118,128,.24)` |
| Blau (Akzent) | `#007AFF` | `#0A84FF` |
| Rot / Grün / Orange / Gelb | `#FF3B30` `#34C759` `#FF9500` `#FFCC00` | `#FF453A` `#30D158` `#FF9F0A` `#FFD60A` |
| Türkis / Lila / Indigo / Pink | `#30B0C7` `#AF52DE` `#5856D6` `#FF2D55` | `#40C8E0` `#BF5AF2` `#5E5CE6` `#FF375F` |
- Profilfarben (eine Tabelle für alle Seiten): hell `blau #007AFF, rot #FF3B30, gruen #248A3D, orange #E07800,
  lila #AF52DE, pink #FF2D55, gelb #A88300, braun #A2845E`; dunkel die Apple-Werte `#0A84FF #FF453A #30D158 #FF9F0A
  #BF5AF2 #FF375F #FFD60A #AC8E68`. Hell sind Grün, Orange und Gelb abgedunkelt, weil Apples Werte auf Weiß die
  Farbtests (Kontrast ≥ 2,2) nicht schaffen. Spieler 1–4 (`--p1…--p4`) = Blau, Rot, Grün, Lila.
- Rikoschett-Panzer behalten ihre Farben (am 2026-12-12 ausdrücklich zurückgeholt).
- Die alten Variablennamen (`--sheet`, `--paper`, `--desk`, `--ink`, `--text-2`, `--muted`, `--line`,
  `--line-strong`, `--p1…--p4`, `--hot`, `--ui`, `--mono`) bleiben und zeigen auf die Apple-Werte, damit jede Seite
  sie übernimmt.

### Glas (nur Bedienebene)
- Fläche: halbtransparent (hell `rgba(255,255,255,.62)`, dunkel `rgba(44,44,46,.55)`),
  `backdrop-filter: blur(24px) saturate(180%)`, Lichtkante innen (`inset 0 1px 0 rgba(255,255,255,.6)` hell,
  `.14` dunkel), feiner Rand `0.5px` und weicher Schatten `0 8px 32px rgba(0,0,0,.12)`.
- `prefers-reduced-transparency: reduce` → feste Fläche (`#F9F9F9` / `#2C2C2E`), kein Blur.
- Wo: Leiste oben (Zurück, Hell/Dunkel, Ton, Demo), schwebender Los-Bereich, Punktestände/HUD im Spiel,
  Sheets und Dialoge (Endbildschirm, Online-Lobby, Pause).

### Bausteine (in `apfel/apfel.css`, Überschreibung der `plan.css`-Klassen)
- **Zurück** „‹ Alle Spiele“: Glas-Kapsel, Chevron + Text, Höhe 44.
- **Hell/Dunkel, Ton**: Glas-Kreis 44 px, Symbole im Stil von SF Symbols (sun.max, moon, speaker.wave.2).
- **Abschnitte** (`.plan-step`): Footnote 13 px, GROSSBUCHSTABEN, secondaryLabel, 16 px eingerückt, über der Gruppe.
  Keine Nummernkreise mehr (Nummer ausgeblendet, bleibt für Vorleseprogramme).
- **Gruppen / Kacheln** (`.plan-tile`): Fläche, Radius 22 (kleine Kacheln 16), kein Rand, kein Schatten auf grauem
  Grund. Gewählt: blauer Ring `0 0 0 2.5px` Blau + blaues Häkchen-Abzeichen oben rechts. Titel Headline, Untertitel
  Footnote secondaryLabel. Hover (Maus): leichte Aufhellung, Druck: `scale(.98)` mit Feder.
- **Wahlknöpfe** (`.plan-chips`/`.plan-chip`): Segmented Control in Kapselform: Spur tertiaryFill, Radius 999,
  Höhe 32, gewähltes Segment weiße (dunkel `#636366`) Kapsel mit Schatten `0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)`.
- **Los** (`.plan-go`): große blaue Kapsel (Höhe 50, Headline 17/600, weiß), Lichtkante innen, Schatten in Blau.
  Zweitknopf (`.zweit`): Glas-Kapsel, Schrift label.
- **Schalter** (Ton, Demo, wo ein An/Aus da ist): iOS-Switch 51 × 31, an = Grün.
- **Tasten** (`kbd`): kleine macOS-Tastenkappe, Fläche, Radius 5, `0 1px 0` Schatten, 12 px.
- **Kreis um die Wahl** (`.plan-kreis` aus plan.js): unsichtbar (`display:none`); die Wahl zeigt der blaue Ring.
- **Eingabefelder**: iOS-Textfeld, Fläche tertiaryFill, Radius 12, Höhe 44, Fokus = blauer Ring.
- **Listen** (`.a-liste`): Inset-Grouped-Liste, Zeilen 44 px, Trennlinie 0.5px separator ab 16 px Einzug, Chevron rechts.
- **Sheet/Dialog** (`.a-sheet`): Glas oder Fläche, Radius 34 (oben), gleitet von unten mit Feder.
- **Bewegung**: Federkurven (`cubic-bezier(.32,.72,0,1)` für Sheets, `cubic-bezier(.2,.8,.2,1.1)` für Druck),
  ≤ 400 ms; `prefers-reduced-motion: reduce` → keine.

### Startmenü (`spiele.html`)
- Leiste oben (Glas, schwebend). Large Title „Spieleabend“ links, darunter ein Satz in secondaryLabel.
- Profil oben rechts als runder Avatar (Initiale in Profilfarbe, wie die Apple-Account-Zeile); Name und Farbe in einer
  Gruppe (Textfeld + Farbkreise 30 px wie im iOS-Farbwähler, gewählt mit Ring).
- Spiele als Karten wie im App Store „Heute“: Radius 26, weiß/`#1C1C1E`, weicher Schatten; oben die Spielszene
  (vorhandene Szenen, in Apple-Farben, flach), darunter Kategorie (Caption, GROSS, secondaryLabel), Titel (Title2),
  ein Satz, Knopf „Spielen“ im Stil des App-Store-„Laden“-Knopfs (Kapsel, tertiaryFill, blaue fette Schrift).
  Gewählte Karte: blauer Ring.
- Online („Kasse“): Inset-Gruppe mit Code-Feld und Knöpfen; der Code groß in `--mono`.
- „Heute Abend“: Rangliste wie Game Center (Inset-Liste, Platz, Name mit Farbpunkt, Punkte rechts).

### Spielseiten
- Menüs im Stil der iOS-Einstellungen auf systemGroupedBackground; Titel als Large Title; Los schwebt unten
  rechts im Glas-Bereich.
- Spielflächen: Inhalt gleich, flach in Apple-Farben (Wände label-farben bzw. Grautöne, Boden Fläche/Hintergrund).
  Leuchtschrift auf der Zeichenfläche wird SF/Inter-Schrift auf einer Glas-Kapsel.
- HUD/Punktestand: Glas-Kapseln. Endbildschirm: Sheet mit Large Title und Rangliste.

## Dem Bauenden überlassen
- Genaue Anordnung je Seite, solange die Bausteine oben genutzt werden.
- Wie Zeichenflächen Glas nachahmen (ohne echten Blur: halbtransparente Fläche + Lichtkante reicht).
- Welche Tests auf neue Farben/Klassen umgestellt werden (Prüfungen auf Rummel-Werte → Apple-Werte).
