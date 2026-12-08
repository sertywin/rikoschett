# Kurvenkratzer – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kurvenkratzer spielbar machen: Rennen auf Karopapier mit Schwung, gleichzeitigen verdeckten Zügen, Bande und Rempeln, fünf festen Strecken, allein gegen Bots und online.

**Architecture:** Regelkern `kurvenkratzer-regeln.js` (IIFE, `globalThis.Kurvenkratzer`, Browser und Node) mit Strecken, Zugauflösung, Sicht und Bots, getestet mit `node --test`. Seite `kurvenkratzer.html` nach dem Muster von `querschlaeger.html`: Tisch `T`, Gastgeber rechnet, Gäste bekommen die Sicht und schicken nur ihre Wahl.

**Tech Stack:** Vanilla HTML/CSS/JS, SVG für die Spielfläche, PeerJS 1.5.4 (CDN wie in `querschlaeger.html`), `profil.js`, `node:test`, Browser-Testrahmen `tests/harness.js` + `tests/seite.html`, E2E mit Edge headless nach `tests/querschlaeger-e2e.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-08-kurvenkratzer-design.md`

**Branch:** Vor Task 1 `git switch -c kurvenkratzer` (von `main`).

**Testserver:** `preview_start` Name `rikoschett` (Port 8766). Seitentests: `node tests/einheit.mjs "http://localhost:8766/tests/seite.html?t=kurvenkratzer"` → `ALLE TESTS GRÜN`. Regeltests: `node --test tests/kurvenkratzer-regeln.test.mjs` → `fail 0`. E2E: `node tests/kurvenkratzer-e2e.mjs "http://localhost:8766/kurvenkratzer.html"` → `alle Fälle ok`.

## Global Constraints

- Keine bestehende Datei ändern außer `tests/seite.html` (ein Eintrag in `SEITEN`) und `README.md` (Absatz). Kein Eintrag in `spiele.html` (Startmenü/Lobby erst auf Robins Wort).
- Kein `Math.random` im Regelkern; Auslosen mit Zufall über einen Startwert im Zustand (mulberry32 wie `querschlaeger-regeln.js`). Zustand JSON-tauglich.
- 2 bis 4 Autos; online 10 000 ms pro Zug (Test-Schalter `?frist=MS` nur mit `?demo`), ohne Wahl `d = (0, 0)`.
- Tasten: Spieler `Q W E / A S D / Y X C` und Nummernblock `7 8 9 / 4 5 6 / 1 2 3`, Mitte = weiterrollen. Startseite: Leertaste startet, „Noch mal“, Ansagen ohne Ausrufezeichen, Menükarte mit „‹ Alle Spiele“ (einheitliche Oberfläche, immer).
- Profil, Lobby-Sitz und Abend-Wertung nur mit `?demo`; Spielname in der Abend-Wertung `'kurvenkratzer'`; Bots zählen niemandem.
- Gast prüft alles vom Gastgeber vor der Anzeige (ganze Zahlen, bekannte Strecken-ID, feste Werte); Namen nur über `textContent`/`esc`.
- Texte deutsch.

## Review Focus

1. **Zwei Autos rempeln auf der Ziellinie / im Zielzug:** Sieg wird auf der gefahrenen Strecke vor dem Rempeln entschieden, Rempeln ändert ihn nicht (Test in Task 1).
2. **Auto setzt aus und wird angerempelt / rempelt:** ein stehendes, aussetzendes Auto kann geschubst werden; es behält Schwung (0, 0) und sein Aussetzen (Test in Task 1).
3. **Bot steht an einer Stelle, an der alle neun Punkte krachen:** Bot wählt trotzdem gültig, das Rennen läuft weiter (Test in Task 2).
4. **Gast verlässt das Rennen mitten im Zug:** ein Bot „einfach“ übernimmt, der Zug wird ohne Warten aufgelöst (Test in Task 4).
5. **Doppelklick / Wahl während der Animation:** keine Knöpfe/Kreise während der Animation, Gastgeber verwirft Wahlen mit falscher Zugnummer oder während `busy` (Test in Task 3 und 4).

---

### Task 1: Regelkern – Geometrie und Zugauflösung

**Files:**
- Create: `kurvenkratzer-regeln.js`, `tests/kurvenkratzer-regeln.test.mjs`
- Add: Spec und dieser Plan (im ersten Commit)

**Interfaces (Produces, alles unter `globalThis.Kurvenkratzer`, im Test `const K = globalThis.Kurvenkratzer` nach `import '../kurvenkratzer-regeln.js'`):**
- Punkt `[x, y]` (ganze Zahlen). Strecke: `{ id, name, aussen: Punkt[], innen: Punkt[], ziel: [Punkt, Punkt], vorwaerts: [dx, dy], tore: [[Punkt, Punkt], …], start: Punkt[4], breite, hoehe }`. `aussen`/`innen` geschlossene Linienzüge; `tore` = Kontrolllinien quer über die Bahn in Fahrtreihenfolge; `vorwaerts` = Richtung, in der die Ziellinie gültig überquert wird.
- `STRECKEN: Strecke[]` (in Task 1 nur die Teststrecke `'test'`: ein Rechteck-Ring, z. B. außen `[[0,0],[30,0],[30,20],[0,20]]`, innen `[[8,8],[22,8],[22,12],[8,12]]`, Ziel bei `x = 15` unten, vier Tore).
- `strecke(id) -> Strecke`
- `aufBahn(st, pt) -> boolean` – Punkt liegt echt innerhalb `aussen` und echt außerhalb `innen` (nicht auf einer Begrenzung).
- `linienPunkte(a, b) -> Punkt[]` – Rasterpunkte von `a` nach `b` inkl. beider Enden (Bresenham).
- `neuesRennen({ strecke: id, spieler: { name: string, bot?: 'einfach'|'schwer' }[], seed: number }) -> Zustand` – Zustand: `{ strecke, zug: 0, phase: 'wahl', rng, autos: [{ name, bot, p, v: [0,0], aussetzen: 0, tor: 0, spur: [p], platz }], sieger: [] }`; Startplätze per Zufall verteilt (`platz` = Index in `strecke.start`).
- `moeglichePunkte(z, i) -> Punkt[]` – die neun Punkte `p + v + d` (Reihenfolge `d` zeilenweise von `[-1,-1]` bis `[1,1]`), leer, wenn `aussetzen > 0` oder `phase !== 'wahl'`.
- `zug(z, wahlen: ([dx,dy] | null)[]) -> { z, ereignisse }` – Eingabe unverändert. Ungültige oder fehlende Wahl = `[0,0]`; aussetzende Autos bleiben stehen (Aussetzen zählt 1 herunter). Reihenfolge: (1) alle fahren, je Auto auf der gefahrenen Strecke: Tore, Ziellinie, Krach (Bresenham, letzter sicherer Punkt, `v = [0,0]`, `aussetzen = 1`); (2) Rempeln wie in der Spec. Ziel: gültig nur in `vorwaerts`-Richtung und mit `tor === tore.length`; Krach hinter der Linie zählt; Gleichstand nach Weite hinter der Linie (gefahrener Endpunkt bzw. Krachpunkt, vor dem Rempeln, Projektion auf `vorwaerts`), sonst mehrere `sieger`. Gibt es Sieger: `phase = 'ende'`.
- Ereignisse: `{ t:'fahrt', a, von, nach }`, `{ t:'krach', a, bei }`, `{ t:'rempel', a, von, nach, durch }`, `{ t:'tor', a, k }`, `{ t:'ziel', sieger }`.
- `fortschritt(z, i) -> number` und `platzierung(z) -> number[]` (Indizes, Sieger zuerst, dann nach Fortschritt: Tore, dann Entfernung zur nächsten Linie).
- `sicht(z) -> Zustand` ohne `rng`.

- [ ] **Step 1: Failing Tests** (Teststrecke `'test'`, Hilfsfunktion `rennen(autos)` setzt Orte/Schwung direkt):
  - `Neun Punkte aus Schwung`: `p=[5,3], v=[2,1]` → Mitte der Liste ist `[7,4]`, Länge 9.
  - `Bresenham`: `linienPunkte([0,0],[6,2])` → `[[0,0],[1,0],[2,1],[3,1],[4,1],[5,2],[6,2]]`.
  - `aufBahn`: Punkt im Ring wahr, im Loch falsch, auf Begrenzung falsch.
  - `Krach: Strecke schneidet Bande` – Auto fährt schräg in die Außenwand → steht auf letztem sicheren Bresenham-Punkt, `v=[0,0]`, `aussetzen=1`, Ereignis `krach`; nächster Zug: `moeglichePunkte` leer, Auto bleibt stehen, danach wieder 9 Punkte.
  - `Krach: Ziel auf der Bande` und `Krach: Ziel außerhalb` – jeweils gekracht.
  - `Rempeln zu zweit`: A `v=[3,0]`, B `v=[1,0]` landen auf demselben Punkt → A bleibt, B ein Kästchen in `[1,0]`-Richtung, B behält `v`.
  - `Rempeln zu dritt` und `Schubsen in die Bande = Krach` und `kein Kettenschubsen` (Geschubster landet auf besetztem Punkt → teilen).
  - `Aussetzendes Auto wird geschubst, behält Aussetzen` (Review Focus 2).
  - `Ziel: rückwärts oder ohne alle Tore zählt nicht`.
  - `Ziel: Krach hinter der Linie zählt`.
  - `Ziel: Gleichstand nach Weite, sonst mehrere Sieger`.
  - `Ziel vor dem Rempeln: Rempeln nimmt den Sieg nicht weg und schafft keinen` (Review Focus 1).
  - `Gleicher Startwert, gleiche Startplätze`; `Eingabe bleibt unverändert`; `JSON-tauglich`.
- [ ] **Step 2:** `node --test tests/kurvenkratzer-regeln.test.mjs` → rot (Datei fehlt).
- [ ] **Step 3:** Umsetzen. Schnitt- und Berührtests mit ganzzahliger Orientierung (Kreuzprodukt), Punkt-in-Polygon mit Strahlmethode plus „auf Kante“-Prüfung.
- [ ] **Step 4:** grün.
- [ ] **Step 5:** Commit „Kurvenkratzer: Regelkern mit Bande, Rempeln und Ziel“.

---

### Task 2: Fünf Strecken und Bots

**Files:** Modify `kurvenkratzer-regeln.js`, `tests/kurvenkratzer-regeln.test.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `STRECKEN` zusätzlich mit `'oval'`, `'haarnadel'`, `'schikane'`, `'gerade'`, `'engstelle'` (Namen „Oval“, „Haarnadel“, „Schikane“, „Lange Gerade“, „Engstelle“), je etwa 60 × 40, Bahnbreite meist 5–8, Engstelle 3, vier Startplätze hinter der Ziellinie.
  - `entfernung(streckenId) -> Map/Array` – vorberechnete Restentfernung (Zahl je Rasterpunkt der Bahn bis zum Ziel unter Beachtung der Tore), zwischengespeichert.
  - `BOTS: { einfach: { waehle(s, i) -> [dx,dy] }, schwer: { waehle(s, i) -> [dx,dy] } }` – bekommen nur `sicht(z)`. „Einfach“ nutzt keinen globalen Zufall, sondern einen aus `s.zug` und `i` abgeleiteten Wert (deterministisch). Gibt es keinen Punkt ohne Krach, wählen beide den mit dem geringsten Schaden statt abzustürzen.
  - `rennen(z, beiZug?) -> { z, ereignisse, zuege }` – spielt mit den `bot`-Namen aller Autos bis `phase === 'ende'` (höchstens 200 Züge, sonst Fehler).
- Formel/Suchtiefe des schweren Bots als Kommentar über `BOTS.schwer`.

- [ ] **Step 1: Failing Tests:**
  - `Jede Strecke ist vom schweren Bot in höchstens 45 Zügen schaffbar` (je Strecke ein Auto, `rennen`).
  - `Startplätze fair`: je Strecke und Startplatz ein schwerer Bot allein → max − min Züge ≤ 1.
  - `Schwer schlägt einfach in mindestens 80 % der Rennen` (je Strecke 20 Rennen 1 gegen 1, Startplätze wechseln).
  - `Bots sind schnell`: 200 Aufrufe `BOTS.schwer.waehle` im Schnitt < 100 ms.
  - `Bot ohne krachfreien Punkt wählt trotzdem gültig` (Review Focus 3): Auto mit hohem Schwung direkt vor der Wand → `waehle` liefert `d` in `{-1,0,1}²`, `zug` läuft.
  - `Bots kennen keine fremden Wahlen`: `waehle` bekommt `sicht(z)`, ohne `rng`.
- [ ] **Step 2:** rot. **Step 3:** Strecken zeichnen, Entfernungsfeld (Breitensuche über Rasterpunkte der Bahn, Tore als Reihenfolge), Bots. **Step 4:** grün.
- [ ] **Step 5:** Commit „Kurvenkratzer: fünf Strecken und Bots“.

---

### Task 3: Seite – allein gegen Bots

**Files:**
- Create: `kurvenkratzer.html`, `tests/kurvenkratzer.test.js`
- Modify: `tests/seite.html` (`kurvenkratzer: '../kurvenkratzer.html?demo'`)

**Interfaces (globale Namen der Seite):**
- `const K = globalThis.Kurvenkratzer`, `PF`, `DEMO`, `let TEMPO = 1` (0 = sofort), `let T = null`.
- `T = { modus: 'allein'|'online', plaetze: [{ name, farbe, art: 'du'|'gast'|'bot', bot, id }], ich, z (nur Gastgeber/offline), s (Sicht), wahl: [], gewaehlt: [], zugNr, busy, vorbei, auswahl: [dx,dy]|null, frist, fristEnde, optionen }`.
- `starte({ bots = 2, staerke = 'schwer', strecke = 'zufall', seed }) -> void` (allein: Platz 0 = „Du“).
- `waehle(platz, d: [dx,dy]) -> void` – nimmt nur eigene Wahl in `'wahl'`-Phase an, nicht während `busy`; Mensch fertig → `aufloesen()`.
- `aufloesen() -> void` – Bots wählen, `K.zug`, Animation (Autos gleiten gleichzeitig ihre Strecke entlang, Krach-Stern, Rempel-Pfeil), `busy` vor dem Zeichnen setzen.
- `render() -> void`; DOM: `#feld` (SVG mit Karopapier, `path.bande`, `line.ziel`, `polyline.spur[data-a]`, `circle.auto[data-a]`, `circle.ziel-kreis[data-d="dx,dy"]` nur in der eigenen Wahl, `path.vorschau`), `#stand` (Zug, Platzierung, „✓ gewählt“ je Auto), `#ende` mit `#endeTitel`, `#endeListe`, `#again` („Noch mal“), `#toLobby` (nur online).
- `#start` als Menükarte: `a.home` „‹ Alle Spiele“, Auswahl als Kästen: Strecke (fünf + „Zufall“), Bots (1–3), Stärke; `#los` „Los geht’s“ mit Leertaste; `#online`-Knopf „Online“ (in diesem Task deaktiviert).
- Tasten: `TASTEN = { q:[-1,-1], w:[0,-1], e:[1,-1], a:[-1,0], s:[0,0], d:[1,0], y:[-1,1], x:[0,1], c:[1,1], '7':…, '8':…, '9':…, '4':…, '5':…, '6':…, '1':…, '2':…, '3':… }` (y nach unten). Erster Druck markiert, zweiter Druck derselben Taste oder `Enter`/Leertaste bestätigt; Klick auf einen Kreis bestätigt sofort.

- [ ] **Step 1: Failing Tests** (`tests/kurvenkratzer.test.js`, Kopf wie `tests/querschlaeger.test.js`, zuerst `TEMPO = 0`):
  - `Allein: Karopapier, Bande, Ziellinie, drei Autos`.
  - `Neun Kreise nur für das eigene Auto, Klick fährt` (Zugnummer steigt, Spur wird länger).
  - `Tasten: S zweimal rollt weiter, Q markiert und Enter bestätigt`.
  - `Krach wird angezeigt` (Zustand per Testhilfe vor die Wand setzen, `waehle` → `.krach`-Markierung, nächster Zug ohne Kreise).
  - `Ganzes Rennen allein bis zum Ende, Noch mal startet neu` (Schleife mit `waehle(0, BOTS.schwer.waehle(...))`).
  - `Während der Animation keine Kreise` (Review Focus 5, mit `TEMPO = 1`).
  - `Startseite: Menükarte, Leertaste startet, Ansage ohne Ausrufezeichen`.
- [ ] **Step 2:** rot. **Step 3:** umsetzen (Stil aus `querschlaeger.html` übernehmen; Farben je Platz wie dort, Profilfarbe für „Du“ mit Demo). **Step 4:** grün; Sichtprüfung Hell, Dunkel, 375 px breit.
- [ ] **Step 5:** Commit „Kurvenkratzer: Seite, allein gegen Bots“.

---

### Task 4: Online

**Files:**
- Modify: `kurvenkratzer.html`, `tests/kurvenkratzer.test.js`, `README.md`
- Create: `tests/kurvenkratzer-e2e.mjs` (Gerüst aus `tests/querschlaeger-e2e.mjs`)

**Interfaces:**
- Consumes: Task 1–3.
- Produces: Netz wie `querschlaeger.html`: `net`, `PEER_PREFIX = 'kurvenkratzer-v1-'`, Code 5 Zeichen, `hostOnline(code?, n?, lobby?)`, `joinOnline(code, patient?)`, `?host=CODE&n=N` / `?join=CODE`; Warteraum mit Strecke, Bots („automatisch“ = zu zweit ein schwerer Bot), Stärke, „Jetzt starten“ ab 2 Menschen. Nachrichten: Gastgeber → Gast `{ t:'zustand', platz, s, plaetze, gewaehlt, zugNr, rest, busy, vorbei, animation }`; Gast → Gastgeber `{ t:'wahl', zugNr, d }`; dazu `hi`, `full`, `again`, `lobby`, `bye`. Gastgeber verwirft Wahlen mit falscher `zugNr`, während `busy`, von Plätzen, die nicht `'gast'` sind, und `lobby` von Verbindungen ohne Platz. Gast prüft `s` (Strecken-ID bekannt, Orte/Schwung ganze Zahlen im Feld, Spurlänge ≤ 300). Frist 10 000 ms, Ablauf = `[0,0]` für alle Offenen. Gast geht → Platz wird Bot „einfach“, Name + „ (Bot)“, Zug sofort weiter. Abend-Wertung `spiel: 'kurvenkratzer'` wie `profilErgebnis` in `querschlaeger.html`.
- README: Absatz „Kurvenkratzer (Demo)“ mit Link, Regeln in drei Sätzen, Tasten, Hinweis „nicht im Startmenü, nur per Link“, Testbefehle.

- [ ] **Step 1: Failing Tests:** Seitentests `Gast: bösartiger Zustand kommt nicht auf die Seite`, `Gastgeber verwirft Wahl während busy und mit falscher Zugnummer`; E2E-Fälle `zu zweit aus dem Link mit Bot`, `Wahl bleibt verdeckt` (Gast sieht beim Gastgeber nur „✓ gewählt“, keinen Kreis), `Zeitlimit rollt weiter`, `Uhr nach Restzeit`, `Gast geht mitten im Zug, Bot übernimmt` (Review Focus 4), `Gastgeber geht`, `ganzes Rennen`, `direkt erstellt mit Bot-Einstellung`.
- [ ] **Step 2:** rot. **Step 3:** umsetzen, Online-Knopf freischalten, README. **Step 4:** Seiten-, Regel- und E2E-Tests grün.
- [ ] **Step 5:** Commit „Kurvenkratzer: online“.
