# Apfel: das Aussehen der Spielesammlung

Die Sammlung sieht aus wie eine Apple-App von heute (iOS 26, Liquid Glass), und zwar so, wie Apple Liquid Glass
selbst einsetzt: **Der Inhalt bleibt flach** (Karten, gruppierte Listen, Spielflächen), **Glas gibt es nur auf der
Bedienebene**, die über dem Inhalt schwebt (Leiste oben, Los, Anzeigen im Spiel, Dialoge). Hell und Dunkel folgen
der Systemeinstellung oder der Wahl in den Einstellungen der Startseite; sie gilt in allen Spielen. Einen Knopf dafür haben
weder die Startseite noch die Spiele.

Apfel ist das Aussehen aller Seiten (seit 2026-12-13). Es hat den früheren Rummel-Look abgelöst; der Aufbau der Menüs
blieb (Schritte, alles auf einen Blick, Los unten rechts), nur das Aussehen ist neu.

## Dateien

| Datei | Was drin ist |
|---|---|
| `apfel/apfel.css` | Alle Farben (setzt die gemeinsamen Namen jeder Seite: `--sheet`, `--ink`, `--p1` …), Glas mit Rückfall, Textstile, Bausteine, und das iOS-Aussehen der Menü-Bausteine aus `plan.css` |
| `apfel/apfel.js` | `Apfel.TOENE` (Profilfarben), `Apfel.FARBEN` (Systemfarben für Zeichenflächen), `Apfel.glas()` (Glas auf Canvas), `Apfel.symbol()` (Symbole wie SF Symbols), `Apfel.SCHRIFT` |
| `tests/apfel-muster.html` | Musterblatt: jeder Baustein einmal, in Hell und Dunkel |
| `tests/apfel.test.mjs` | Farben, Kontrast der Profilfarben, Pflichtteile des Stils, Figuren |
| `plan.css`, `plan.js` | Menü-Bausteine. Bleiben unverändert, weil Formklau sie von hier lädt |

Jede Seite lädt `thema.js` → `schriften/schriften.css` → `plan.css` → `apfel/apfel.css` → `plan.js` → `apfel/apfel.js`.
Querschläger und Rauswurf brauchen die Menü-Bausteine aus `plan.css`/`plan.js` nicht und laden nur
`thema.js` → `schriften/schriften.css` → `apfel/apfel.css` → `apfel/apfel.js`; ihre Kacheln und Segmented Controls
sind `.a-kachel` und `.a-segmente`.

Der Online-Baustein `lib/peerjs.min.js` steht nicht als Skript in den Seiten: Sein Start hält ein Handy eine gute Sekunde auf. Die Seiten
holen die Datei nur vor (`<link rel="prefetch">`), gestartet wird sie von `Apfel.wennPeer(ja, nein, warte)`, sobald jemand auf Online geht.

## Farben

Die iOS-Systemfarben, genau:

| | Hell | Dunkel |
|---|---|---|
| Hintergrund `--a-bg` | `#F2F2F7` | `#1C1C1E` (anthrazit) |
| Fläche `--a-flaeche` | `#FFFFFF` | `#2C2C2E` |
| Schrift `--a-label` / `--a-label2` | `#000000` / `rgba(60,60,67,.6)` | `#FFFFFF` / `rgba(235,235,245,.6)` |
| Trennlinie `--a-trenner` | `rgba(60,60,67,.29)` | `rgba(84,84,88,.65)` |
| Akzent `--a-blau` | `#007AFF` | `#0A84FF` |
| Rot, Grün, Orange, Gelb | `#FF3B30` `#34C759` `#FF9500` `#FFCC00` | `#FF453A` `#30D158` `#FF9F0A` `#FFD60A` |

**Profilfarben** (`Apfel.TOENE`, eine Tabelle für alle Seiten): hell Blau `#007AFF`, Rot `#FF3B30`, Grün `#248A3D`,
Orange `#E07800`, Lila `#AF52DE`, Pink `#FF2D55`, Gelb `#A88300`, Braun `#A2845E`; dunkel die Apple-Werte. Hell sind
Grün, Orange und Gelb dunkler als bei Apple, weil Apples Töne auf Weiß zu blass sind. Spieler 1 bis 4 (`--p1…--p4`)
sind Blau, Rot, Grün, Lila. **Ausnahme:** Die Panzer in Rikoschett behalten ihre eigenen Farben und Bilder.

**Kontrast erhöhen** (`prefers-contrast: more`, Testklasse `a-mehr-kontrast`): die kräftigeren Apple-Varianten
(Blau hell `#0040DD`, dunkel `#409CFF` usw.), deckendere Zweittexte und Trenner, Glas fast deckend mit sichtbarem
Rand. `Apfel.farben()` liefert dann dieselben Werte für Zeichenflächen, `Apfel.mehrKontrast()` sagt, ob es an ist.

## Schrift

Auf iPhone, iPad und Mac echtes **SF Pro** (die Systemschrift), sonst **Inter** aus `schriften/` (SF darf nicht
mitgeliefert werden; `thema.js` fordert sie dort gleich beim Laden mit an). Textstile wie in iOS: Large Title 34 px fett, Title 1 bis 3, Headline 17 px halbfett, Body 17 px,
Fußnote 13 px, mit der Laufweite von SF. Codes und Punktestände in `ui-monospace` / SF Mono (Rückfall JetBrains Mono).

## Glas

Halbdurchsichtig mit Unschärfe (`backdrop-filter: blur(24px) saturate(180%)`), Lichtkante innen oben, feiner Rand,
weicher Schatten. Wer „Transparenz reduzieren“ eingestellt hat oder einen Browser ohne `backdrop-filter` nutzt,
bekommt eine feste Fläche. Auf Zeichenflächen zeichnet `Apfel.glas()` dasselbe ohne Unschärfe, etwas dichter, und
bei „Transparenz reduzieren“ ebenfalls fest. Dann verschwinden auch Tönung, Schein und Leuchtrand von Los und Zurück.

**Farbflächen hinter dem Glas:** Glas braucht etwas zum Brechen, über einem einfarbigen Grund wirkt es wie ein getöntes
Rechteck. Hinter allen Seiten liegen deshalb vier weiche Farbflächen (`--a-flaechen`, über `body::before`, fest am
Bildschirm), die größte oben links in der Profilfarbe (`Apfel.akzent(farbe)` setzt `--a-akzent`, ohne Profil Blau),
dazu Lila (bei Profilfarbe Lila: Blau), Orange und Grün, so schwach, dass Zweittext auf dem Grund lesbar bleibt.
`body` ist ein eigener Stapel (`isolation:isolate`), so liegen die Flächen über seinem Grund und unter dem Inhalt. Seiten mit
einer deckenden Menü-Ebene über dem Spielfeld legen `var(--a-flaechen)` selbst darauf (Hakenschlag, Rauswurf). Bei
„Transparenz reduzieren“ und „Kontrast erhöhen“ gibt es keine Flächen. Das Glas hat eine kräftige Lichtkante oben,
einen feinen hellen Innenrand und einen schrägen Glanz; seine Deckkraft ist gleich geblieben.

**Kein Glas auf Glas:** Was auf Glas liegt, ist flach. Ein Glasknopf (`.a-knopf.glas`, `.plan-go.zweit`) im Sheet wird
grau gefüllt; der Los-Bereich hat selbst kein Glas, Los und Zweitknöpfe sind je eigenes Glas nebeneinander.

**Lichtbrechung** (nur Chromium): Kleine Glasknöpfe der Bedienebene (Zurück, Kapseln, Ton, Los) brechen
das Licht am Rand wie eine gewölbte Glaskante. `apfel.js` baut dafür je Form und Größe eine Verschiebungskarte als
SVG-Filter und setzt ihn vor die Unschärfe in `backdrop-filter`. Nicht in Sheets, nicht bei „Transparenz reduzieren“
oder „Kontrast erhöhen“. Safari und Firefox behalten die normale Unschärfe (sie können keinen SVG-Filter im
`backdrop-filter`).

**Scroll-Rand:** Läuft Inhalt unter die Leiste oder unter Los, wird er dort weich unscharf und blendet aus.
`apfel.js` legt dafür zwei Bänder (`.a-rand`) an und zeigt sie nur, wenn wirklich Inhalt darunter liegt; über einem
Spiel, das nicht scrollt, also nie.

## Bausteine

- **Leiste** (`.a-leiste`): schwebt oben; darauf **Zurück** (`.a-zurueck`, Glas-Kapsel „‹ Alle Spiele“), Textknöpfe
  als Glas-Kapseln 44 hoch (`.a-kapsel`, eingeschaltet mit `aria-pressed="true"` in Blau, z. B. Demo, Steuerung) und
  Anzeigen wie der Punktestand (`.a-glas`). Den **Ton-Knopf** (`.sound-toggle`, Glas-Kreis 44 px)
  legt `apfel.css` fest oben rechts hin (mit Safe Area), wenn er direkt in `body` hängt; die Leiste hält rechts so viel Platz frei, dass ihr letzter Knopf 8 px davor endet.
  Im laufenden Spiel blendet die Seite sie mit `.away` aus (auch Knöpfe in der Leiste).
- **Abstände**: `--a-leiste-platz` ist der Abstand oben unter der Leiste (dort beginnt der Large Title, auf allen
  Seiten gleich hoch), `--a-los-platz` der Abstand unten, den der Inhalt über dem schwebenden Los frei hält.
- **Abschnitt** (`.plan-step`, `.a-kopf`): kleine graue Großbuchstaben über einer Gruppe, wie in den Einstellungen.
- **Gruppe und Liste** (`.a-gruppe`, `.a-liste` mit `.a-zeile`): eingerückte weiße Gruppen, Trennlinie ab dem Text,
  `.mehr` zeigt den Chevron, `.a-wert` den Wert rechts.
- **Kachel** (`.plan-tile`, ohne `plan.js` `.a-kachel` mit `aria-pressed`): Fläche ohne Rand, Radius 22. Gewählt: blauer
  Ring innen und blaues Häkchen oben rechts. Beide Klassen teilen sich dieselben Regeln.
- **Segmented Control** (`.plan-chips` mit `.plan-chip`): Kapsel, die Wahl als weißes bzw. graues Segment mit Schatten.
  Segmente und kleine Knöpfe sind kleiner gezeichnet, ihre Trefffläche ist aber unsichtbar 44 px hoch.
  Ohne `plan.js` dasselbe mit Radios: `<div class="a-segmente" role="radiogroup"><label><input type="radio"><span>…</span></label>…</div>`,
  mit `.breit` über die ganze Zeile (die Segmente teilen sie gleich auf).
- **Los** (`.plan-go`, `.a-knopf`): blaue Kapsel 50 px hoch. Abwandlungen: `.glas`, `.zweit` (grau getönt, blaue
  Schrift), `.klein`, `.laden` (wie der „Laden“-Knopf im App Store), `.text`, `.rot`, `.breit`.
- **Los-Bereich** (`.a-los`): schwebt unten rechts, nur Anordnung: Los und Zweitknöpfe wie „Online“ sind je eigenes
  Glas, 56 hoch, 8 px Abstand (Los ganz rechts). Auf dem Handy (bis 600 px) über die ganze Breite, 12 px vom Rand, ohne Tastenkappen.
- **Karte** (`.a-karte`): wie im App Store, große Radien, weicher Schatten.
- **Menü** (`.a-menue`, `role="menu"`): Aufklappmenü wie in iOS, schwebt rechtsbündig unter seinem Knopf (Eltern
  `position:relative`), Glas, Radius 22, 250 breit, wächst aus der Ecke am Knopf. Oben ein Kopf `.a-menue-kopf`
  (z. B. Figur und Name in `.a-menue-name`), darunter Zeilen `.a-zeile` mit `role="menuitem"`, Symbol rechts.
  Auf der Startseite öffnet der Avatar so das Konto-Menü mit „Einstellungen“.
- **Schalter** (`.a-schalter`), **Textfeld** (`.a-feld`), **Tasten** (`kbd`, kleine macOS-Tastenkappe).
- **Sheet** (`.a-sheet`): Dialog aus dichtem Glas, Radius 34, gleitet mit Feder herein. Dahinter dunkelt
  `.a-abdunkeln` ab; es blendet nur rückwärts gefüllt ein, denn eine gehaltene Deckkraft-Animation machte die Ebene zur
  Grenze für `backdrop-filter`, das Sheet darin wäre nicht mehr unscharf.

## Touch

Hover-Effekte (Kachel grau, Knopf aufgehellt) gelten nur mit Mauszeiger (`@media (hover:hover)`), sonst blieben sie
auf dem iPad nach dem Tippen hängen. Regeln, die nur Effekte aus `plan.css` zurücksetzen, stehen außerhalb. Knöpfe,
Links, Kacheln und Segmente haben `touch-action:manipulation` (kein Doppeltipp-Zoom); ohne Gewicht gesetzt, damit
eine Seite für Spielknöpfe `touch-action:none` setzen kann.

**Bildschirmsteuerung** (`apfel/touch.js`, `apfel/touch.css`, globales `Finger`): Steuerfelder, Ziel-Sticks und Knöpfe für alle
Spiele. `Finger.aktiv()` sagt, ob gerade mit dem Finger gespielt wird: zuletzt benutzt gewinnt, auf einem Notebook mit
Touchscreen wechselt es also mit. `<html>` trägt dann `a-touch-aktiv` (Tastenkappen auf Knöpfen verschwinden).

- `Finger.stick(el, {…})`: Der Stick erscheint, wo der Daumen aufsetzt; mit `fest: true` ist `el` selbst ein runder Ziel-Knopf.
- `Finger.knopf(el, { an, aus })`: Knopf zum Halten.
- `Finger.tipp(el, fn)` statt `onclick` für alles, was man im Spiel, in der Pause oder am Ende antippt: Solange irgendwo noch ein
  Finger liegt, schickt der Browser keinen Klick.
- Vollbild und Ton erlaubt der Browser erst beim Loslassen (`pointerup`, Klick), nicht schon beim Aufsetzen.
- `Finger.loslassen()`: bei Pause, Ende und Seitenwechsel, damit nichts hängen bleibt. Die Steuerung nur im laufenden Spiel zeigen.
- `.a-touch-leiste`: große Knöpfe für Pause und Ende statt Tastenhinweisen. Nach dem Einblenden kurz nicht annehmen (Rikoschett:
  500 ms), sonst trifft man am Rundenende aus Versehen „Noch mal“.
- Viewport mit `minimum-scale=1` (sonst zoomt das Handy beim Drehen heraus) und `viewport-fit=cover` mit `env(safe-area-inset-*)`.

## Bewegung

Federn wie in iOS: `--a-sprung` federt sichtbar nach (Glasknöpfe), `--a-morph` kaum (Sheets). Beide sind echte
gedämpfte Schwingungen, als CSS `linear()` abgetastet; ältere Browser nehmen die Bézier-Kurven `--a-druck` und
`--a-feder`. Glas wird beim Drücken etwas größer (wie in iOS 26), Kacheln und volle Knöpfe geben nach, das Häkchen
springt auf.

**Morphing:** Ein Sheet wächst aus dem Knopf, der es geöffnet hat. `apfel.js` merkt sich den zuletzt gedrückten
Knopf; startet kurz danach die Einblende-Animation eines `.a-sheet`, gleitet es stattdessen mit `--a-morph` von Ort
und Größe des Knopfs auf seine eigene, der Inhalt blendet danach ein. Ohne Knopf (Spielende, Esc) gleitet es wie
bisher von unten herein. Die Seiten müssen dafür nichts tun.

**Schließen:** Ein Sheet über `.a-abdunkeln` und ein Menü geben beim Verstecken (`hidden`) kurz nach und blenden aus; Klicks gehen
dabei schon durch. Das macht CSS allein (`display … allow-discrete`), die Seiten setzen weiter nur `hidden`. Ein Sheet im
Seitenfluss verschwindet sofort, sonst hielte es noch seinen Platz.

**Segmente:** Die Wahl gleitet zum neuen Segment, auch wenn die Seite die Knöpfe beim Klick neu baut (`.a-gleiter`).

**Seitenwechsel** (`@view-transition`): Ins Spiel kommt die neue Seite leicht aus der Tiefe, zurück zur Startseite andersherum.
Hell/Dunkel überblendet beim Umstellen (`Thema.setzen`). Browser ohne View Transitions wechseln wie früher.

**Leuchtring** (Zurück, Los): Der Knauf ist das `::before` des Knopfs und steht still. Darüber dreht sich `.a-ring`, ein eigenes
Element, das `apfel.js` von selbst in jeden dieser Knöpfe legt. Eine reine Drehung macht die Grafikkarte allein; den Winkel des
Farbverlaufs zu animieren hielte das Handy im Menü dauernd mit Neumalen beschäftigt. Eine Seite, die ihn still haben will (Formklau), setzt
`.a-ring{animation:none}`.

**Bausteine für die Spiele** (`apfel.js`), Grundsatz: Der Endzustand gilt sofort, nur die Darstellung holt weich nach.

| Aufruf | Wofür |
|---|---|
| `Apfel.auftritt(elemente, {abstand, weg, dauer, start})` | nacheinander hereingleiten |
| `Apfel.huepf(el)`, `Apfel.wackel(el)` | Punkt bekommen, „geht nicht“ |
| `Apfel.zahl(el, wert)` | Zahl steht sofort und läuft ab dem nächsten Bild hoch |
| `Apfel.flip(eltern, aendern)` | umgeordnete Zeilen gleiten an ihren Platz (`data-flip` als Name) |
| `Apfel.konfetti({farben, menge, x, y})` | Sieg; eine Zeichenfläche über allem, verschwindet von selbst |
| `Apfel.weich(ist, ziel, dt, t)`, `Apfel.feder({steif, daempf})` | Zeichenflächen, bei jeder Bildrate gleich schnell |
| `Apfel.schleife(bild, still)`, `Apfel.wecken()` | Bildschleife eines Spiels; nennt `still()` Millisekunden, ruht sie so lange oder bis zur nächsten Eingabe (stilles Menü, Pause) |
| `Apfel.guete.melde(ms)`, `Apfel.guete.stufe` | je Bild melden; Stufe 1 und 2 heißen: Gerät kommt nicht nach, sparsamer zeichnen |

Wer weniger Bewegung eingestellt hat, bekommt keine: kein Federn, kein Morphing, kein Wackeln
(`Apfel.ruhig()` für Zeichenflächen).

## Controller

Jede Seite mit `apfel.js` lässt sich mit einem Controller (Xbox, PlayStation, MFi) bedienen, sobald einer verbunden
ist. Safari auf dem iPad meldet ihn erst nach dem ersten Tastendruck darauf; dann erscheint kurz die Meldung
„Controller verbunden“ (`.a-meldung`).

| Knopf | im Menü |
|---|---|
| Steuerkreuz oder linker Stick | zum nächsten Knopf in der Richtung (halten wiederholt nach 400 ms alle 120 ms) |
| A | drücken |
| B | zurück (wie Esc: Menü oder Sheet schließen) |
| Start | Los |

Ist ein Menü oder Sheet offen (`[role=dialog]`, `[role=menu]`, `.a-sheet`), bleibt der Fokus darin. Unsichtbares
(`hidden`, `.away`, `visibility:hidden`) wird übersprungen. Solange der Controller zuletzt benutzt wurde, trägt
`<html>` die Klasse `a-controller-fokus` und der Fokus zeigt immer den blauen Ring; Maus oder Finger nehmen sie weg.

- `Apfel.controller.menue(false)` im laufenden Spiel, `menue(true)` in Menü, Pause und Ende. Was beim Einschalten
  gehalten wird, zählt erst nach dem Loslassen, damit „Los“ mit A nicht gleich als Schuss ankommt.
- `Apfel.controller.verbunden()` gibt den Namen des Controllers (oder `null`), das Ereignis `apfel-controller`
  meldet Verbinden und Trennen, `Apfel.controller.zuletzt()` sagt, ob zuletzt der Controller benutzt wurde.
- `Apfel.naechstes(von, richtung, rechtecke)` ist die räumliche Suche dahinter, auch für Zeichenflächen nutzbar.
- `Apfel.controller.amRand = function (richtung, von) {…}` wird gerufen, wenn in der Richtung kein Knopf mehr liegt;
  so holt Rikoschett den Fokus aus der Leiste zurück auf sein Canvas-Menü.

## Einstellungen

Auf der Startseite öffnet der Avatar das Konto-Menü, darin „Einstellungen“ (Sheet). Die Werte gelten auf allen Seiten:

- **Darstellung:** Automatisch, Hell, Dunkel. `Thema.setzen('light' | 'dark' | null)` in `thema.js` speichert unter
  `spiele-theme`; `null` heißt Automatisch (nichts gespeichert, es gilt die Systemeinstellung).
- **Transparenz reduzieren:** `Apfel.ohneGlas(an)` speichert unter `spiele-ohne-glas` und setzt `a-ohne-glas` auf
  `<html>`. `apfel.js` liest den Wert beim Laden jeder Seite (auch Änderungen aus anderen Tabs). Gedacht für Safari,
  das die Systemeinstellung nicht zuverlässig meldet.
- **Demo-Funktionen:** derselbe Schalter wie oben in der Leiste, nur sichtbar, wenn er dort sichtbar ist, gilt nur im Tab.
- **Controller:** Status (`Apfel.controller.verbunden()`) und die Tastenbelegung als zweite Ansicht im Sheet.
