# Stufe 2: Rikoschett komplett mit dem Controller. Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In Rikoschett lassen sich Canvas-Menü, Fenster (Steuerung, Power-ups), Pause und Ende komplett mit dem Controller bedienen, einschließlich der HTML-Leiste oben; das Fahren im Spiel bleibt unverändert.

**Architecture:** Rikoschett liest den Controller weiter selbst (`pollPads`). Neu ist `padMenue(ms)` in `index.html`: ein Fokus auf den Klickflächen (`hotspots`, Code als Schlüssel), räumlich bewegt mit `Apfel.naechstes`, A legt den Code in `pressed` wie ein Mausklick. Nach oben über den Rand geht der Fokus in die HTML-Leiste, dort übernimmt `Apfel.controller`; nach unten aus der Leiste ruft `Apfel.controller.amRand` Rikoschett zurück.

**Tech Stack:** Vanilla JS, Canvas 2D, Gamepad API; Tests mit `tests/harness.js` (`run.html` lädt `index.html` ohne `?demo`), Node-Test `tests/controller.test.js` für `apfel.js`.

**Spec:** `docs/superpowers/specs/2026-12-13-controller-touch-design.md` (Abschnitte 2 und 3)

## Global Constraints

- Im Spiel bleibt die Gamepad-Steuerung wie heute: linker Stick und Steuerkreuz fahren, A/R1/R2 schießen, Start pausiert, zwei Controller für zwei Spieler.
- Eine Regel in Menü, Pause und Ende: A drückt die markierte Fläche, B ist zurück, Start ist Los. Beim Öffnen ist markiert: Titel „Los“ (`Go`), Fenster „Schließen“ (`Close`), Pause „Weiter“ (`Escape`), Ende „Revanche/Noch mal“ (`Space`).
- B: Fenster schließen (`Close`), Pause weiter (`Escape`), Ende Menü (`Escape`), Titel ohne Fenster nichts.
- Tastatur und Maus ändern sich nicht (Pfeiltasten wählen weiter die Spielart, kein Fokusring ohne Controller).
- Fokusring: 4 px in `--a-fokus` (Blau 50 %), um die Fläche, nur solange zuletzt der Controller benutzt wurde.
- Wiederholung beim Halten wie in `apfel.js`: sofort, nach 400 ms, dann alle 120 ms; Stick ab 0,5, die stärkere Achse gewinnt.
- Kein Gedankenstrich in Texten und Kommentaren. Commits enden mit den beiden Zeilen `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01L7gwW1X5osHpdBsiV29ow8`.
- Tests: `EDGE=/usr/bin/google-chrome node tests/alle.mjs`; nur „Extrem: Rechenzeit Säulenhalle“ darf auf diesem Rechner rot sein.

## Review Focus

1. A wird beim Ende einer Runde gehalten (man schoss gerade): Das Ende darf nicht sofort eine Revanche starten, erst ein neuer Druck zählt. → Test in Task 2.
2. Pause per Start geöffnet: im ersten Bild gibt es noch keine Klickflächen; danach liegt der Fokus auf „Weiter“, nicht auf einer alten Fläche. → Test in Task 2.
3. Online-Gast im Titel (kein Menü zu bedienen): kein Fokus, keine Fehler. → Test in Task 2.
4. Zwei Controller im Menü: beide bedienen es. → Test in Task 2.
5. Maus oder Tastatur nach dem Controller: der Ring verschwindet, Pfeiltasten wählen wie früher die Spielart. → Test in Task 2.

---

### Task 1: `Apfel.controller.amRand`

**Files:** Modify `apfel/apfel.js` (in `bewegen`), `tests/controller.test.js`, `docs/apfel.md` (Abschnitt Controller)

**Interfaces:**
- Produces: `Apfel.controller.amRand: null | function (richtung: 'hoch'|'runter'|'links'|'rechts', von: Element|null)`. Wird gerufen, wenn ein Richtungsdruck kein Ziel findet (`naechstes` gibt -1). Standard `null`.

- [ ] **Step 1: Failing test** `'Controller: am Rand meldet die Richtung'`: offenes `<div role="dialog" id="trand">` mit einem einzigen Knopf `#tr1`, fokussiert; `G("window.__rand = []; Apfel.controller.amRand = (r, v) => __rand.push(r + ':' + (v && v.id))")`; `druecke(15)` → `eq(G('__rand'), ['rechts:tr1'])`; danach `amRand = null`, Fenster entfernen (in `finally`).
- [ ] **Step 2:** `EDGE=/usr/bin/google-chrome node /tmp/claude-0/s/213196189254/scratchpad/einzeln.cjs 'seite.html?t=controller'` → FAIL (`__rand` leer).
- [ ] **Step 3: Implement** in `bewegen`: `if (i >= 0) fokussiere(ks[i]); else if (typeof api.amRand === 'function') api.amRand(r, akt);` (das zurückgegebene Objekt als `api` halten).
- [ ] **Step 4:** Einzeltest grün. Doku: eine Zeile in `docs/apfel.md`.
- [ ] **Step 5: Commit** „Apfel.controller.amRand: Richtung ohne Ziel melden“.

### Task 2: Fokus auf den Klickflächen von Rikoschett

**Files:** Modify `index.html`, `tests/panzer.test.js`

**Interfaces:**
- Consumes: `Apfel.naechstes` (Stufe 1).
- Produces (globale Bindungen in `index.html`, Tests greifen per `G` darauf zu):
  - `let padFokus = null` (Code der markierten Fläche), `let padZuletzt = false` (zuletzt Controller benutzt).
  - `padZiele() -> Array<{x,y,w,h,code}>`: `hotspots` ohne `Noop`, `SbField` und ohne Flächen, die mindestens 90 % von Breite und Höhe decken (Klick-daneben-`Close`); leer außer im Titel (nicht als Online-Gast), in der Pause und im Ende.
  - `padStandard() -> string|null`: `menu` ? `'Close'` : Titel `'Go'`, Pause `'Escape'`, Ende `'Space'`.
  - `padMenue(ms: number) -> void`: einmal pro Bild in `step` direkt nach `pollPads()` und vor `handleMeta()`. Ablauf: Lobby offen oder `leisteFokus` (Task 3) → nichts. Ziele leer → `padFokus = null`. Wechselt der Zustand (Schlüssel aus `state`, `paused`, `menu`) → `padFokus = padStandard()`. Liegt `padFokus` nicht in den Zielen → `padStandard()`, sonst das erste Ziel. Richtung (Steuerkreuz 12 bis 15 oder Stick, Wiederholung wie oben) → `padZuletzt = true`, `Apfel.naechstes` vom Rechteck der markierten Fläche. A-Flanke (Knopf 0) → `pressed.add(padFokus)`. B-Flanke (Knopf 1) → Code laut Global Constraints in `pressed`. Jede Taste oder Richtung setzt `padZuletzt = true`.
  - `zeichnePadFokus() -> {x,y,w,h}|null`: zeichnet den Ring um `padFokus` (3 px nach außen, Radius `min(22, h / 2)`) mit derselben Transformation wie `render()`, gibt das gezeichnete Rechteck zurück, sonst `null` (kein Controller zuletzt, kein Fokus, Lobby, Leiste). In `step` nach `render()` aufgerufen.
- Änderungen: `startPressed` ohne `p.edge(0)` (A läuft über den Fokus); im Titel wählt das Steuerkreuz nicht mehr die Spielart (Pfeiltasten schon). `keydown` (echt) und `mousemove`/`mousedown` auf dem Canvas setzen `padZuletzt = false`.

- [ ] **Step 1: Failing tests** in `tests/panzer.test.js`, Hilfe oben im Block:
  ```js
  const PADS = n => G(`window.__pads = Array.from({ length: ${n} }, (_, j) => ({ id: 'Pad ' + j, connected: true,
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }));
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => window.__pads })`);
  let pt = 9000;
  const bild = () => G(`pollPads(); padMenue(${pt += 16}); handleMeta(); render(); pressed.clear()`);
  const knopf = (i, an, pad = 0) => G(`__pads[${pad}].buttons[${i}].pressed = ${an}`);
  const tippe = (i, pad = 0) => { knopf(i, true, pad); bild(); knopf(i, false, pad); bild(); };
  ```
  Tests (jeder räumt in `finally` auf: `__pads = []`, `state = 'title'`, `paused = false`, `menu = null`, `padFokus = null`, `padZuletzt = false`):
  - `'Controller Menü: Titel startet auf Los, Steuerkreuz wandert, A drückt die Fläche'`: `state='title'; menu=null`, `bild()` → `padFokus === 'Go'`; `tippe(12)` → `padFokus !== 'Go'` und `padZuletzt === true`; `zeichnePadFokus()` liefert das Rechteck der Fläche `padFokus`; Fläche `Mode:` ansteuern (so lange `tippe` in eine Richtung, bis `padFokus` mit `'Mode:'` beginnt, höchstens 12 Schritte), Code merken, `tippe(0)` → `modeKey` ist der Modus aus dem Code.
  - `'Controller Menü: Start ist Los, B im Titel tut nichts'`: `bild()`, `tippe(1)` → `state === 'title'`; `tippe(9)` → `state === 'play'`.
  - `'Controller Menü: Fenster Steuerung, B schließt'`: `menu='controls'; bild(); bild()` → `padFokus === 'Close'`; `tippe(1)` → `menu === null`.
  - `'Controller Menü: Pause mit Fokus auf Weiter, B spielt weiter'` (Review Focus 2): Spiel starten (`newGame()`, `state='play'`), `tippe(9)` → `paused === true`; `bild()` → `padFokus === 'Escape'`; `tippe(1)` → `paused === false`.
  - `'Controller Menü: Ende startet nicht mit gehaltenem A'` (Review Focus 1): `knopf(0, true); bild()` im Spiel, dann `state='over'`, zwei `bild()` mit gehaltenem A → `state === 'over'`; `knopf(0,false); bild(); tippe(0)` → `state === 'play'`.
  - `'Controller Menü: Online-Gast im Titel hat keinen Fokus'` (Review Focus 3): `net = { role: 'client' }` (danach wieder `null`), `bild()` → `padFokus === null`, `zeichnePadFokus() === null`.
  - `'Controller Menü: zweiter Controller bedient auch'` (Review Focus 4): `PADS(2)`, `tippe(12, 1)` → `padFokus !== 'Go'`.
  - `'Controller Menü: Maus und Tastatur danach wie früher'` (Review Focus 5): nach `tippe(12)`: `cv.dispatchEvent(new MouseEvent('mousemove'))` → `padZuletzt === false`, `zeichnePadFokus() === null`; `menuSel = 0; pressed.add('ArrowDown'); handleMeta()` → `menuSel === 1`.
  - Bestehenden Test `'Controller: im Rikoschett-Menü bedient der Controller nur das Spiel, nicht die Leiste'` behalten (A drückt nie „Alle Spiele“, solange der Fokus auf dem Canvas liegt).
- [ ] **Step 2:** `EDGE=/usr/bin/google-chrome node /tmp/claude-0/s/213196189254/scratchpad/einzeln.cjs run.html` → die neuen Tests FAIL.
- [ ] **Step 3: Implement** die Bindungen und Funktionen in `index.html`, Aufrufe in `step`.
- [ ] **Step 4:** `run.html` → nur Säulenhalle rot.
- [ ] **Step 5: Commit** „Rikoschett: Menü, Pause und Ende mit dem Controller“.

### Task 3: Leiste oben mit dem Controller

**Files:** Modify `index.html` (Übergabe, `leisteSync`), `tests/panzer.test.js`

**Interfaces:**
- Consumes: `Apfel.controller.amRand` (Task 1), `padMenue`, `padFokus`, `padStandard` (Task 2).
- Produces: `let leisteFokus = false`. In `padMenue`: Richtung `hoch` ohne Ziel → `leisteFokus = true`, `Apfel.controller.menue(true)`, Fokus auf den ersten sichtbaren Knopf der Leiste in DOM-Reihenfolge (`#zurueck`, Knöpfe in `#rkMenue`, Ton, Hell/Dunkel), `a-controller-fokus` auf `<html>`. `leisteSync`: `Apfel.controller.menue(lobbyOpen() || leisteFokus)`. `Apfel.controller.amRand = r => { if (leisteFokus && r === 'runter') { leisteFokus = false; document.activeElement.blur(); Apfel.controller.menue(false); padFokus = padStandard(); } }`. `leisteFokus` wird `false`, wenn das Spiel läuft (`state === 'play' && !paused`), bei `mousedown` und bei echtem `keydown`.

- [ ] **Step 1: Failing test** `'Controller Menü: hoch aus dem Titel in die Leiste und wieder zurück'`: `bild()` (Fokus Los), mehrfach `tippe(12)` (höchstens 15) bis `leisteFokus === true`; dann `document.activeElement.id === 'zurueck'`; für den Rückweg `Apfel.controller.schritt` direkt treiben (`__pads[0].buttons[13].pressed=true; Apfel.controller.schritt(t)`, loslassen, `schritt`) → `leisteFokus === false`, `padFokus === 'Go'`, `document.activeElement !== zurueck`. In `finally`: `leisteFokus = false; Apfel.controller.menue(false)`.
- [ ] **Step 2:** `run.html` → FAIL.
- [ ] **Step 3: Implement** wie oben.
- [ ] **Step 4:** `run.html` → nur Säulenhalle rot; dazu `seite.html?t=controller` grün.
- [ ] **Step 5: Commit** „Rikoschett: Leiste oben mit dem Controller erreichbar“.

### Task 4: Controller-Zeichen statt Tasten

**Files:** Modify `index.html` (`keyHints`, `hintMass`, Los-Knopf, Pause, Ende), `spiele.html` (Tastenbelegung Rikoschett), `docs/rikoschett.md`, `tests/panzer.test.js`, `tests/lobby.test.js`

**Interfaces:**
- Consumes: `padZuletzt` (Task 2).
- Produces: Einträge von `keyHints`/`hintMass` dürfen `pad: string[]` tragen; ist `padZuletzt` wahr und `pad` gesetzt, gelten diese statt `keys` (in beiden Funktionen gleich, damit Maße und Zeichnung passen). Werte: Pause `Weiter` → `['B']`, `zum Menü/Spiel verlassen` → `[]`; Ende `Revanche/Noch mal` → `['Start']`, `Zur Lobby` → `[]`, `Menü/Verlassen` → `['B']`; Los-Knopf: Tastenkappe `'Start'` statt `'Leertaste'`.
- Tastenbelegung in `spiele.html`, Gruppe „Rikoschett“ bekommt die Zeilen „Steuerkreuz im Menü: auswählen“ und „B in Pause und Ende: weiter bzw. Menü“.

- [ ] **Step 1: Failing tests**: `'Controller Menü: Pause und Ende zeigen Controller-Tasten'`: `keycap` umhüllen (`window.__caps = []; const k = keycap; keycap = function (l) { __caps.push(l); return k.apply(this, arguments); }`), Pause mit `padZuletzt = true` zeichnen → `__caps` enthält `'B'`, nicht `'Esc'`; mit `padZuletzt = false` → `'Esc'`; Ende mit `padZuletzt = true` → `'Start'` und `'B'`; Titel → Los-Kappe `'Start'`. Danach `keycap = k`. In `tests/lobby.test.js` im Test zur Tastenbelegung: Gruppe „Rikoschett“ enthält eine Zeile mit „Steuerkreuz“.
- [ ] **Step 2:** `run.html` und `seite.html?t=lobby` → FAIL.
- [ ] **Step 3: Implement**; `docs/rikoschett.md`: Abschnitt „Controller“ (Menü, Pause, Ende, Leiste).
- [ ] **Step 4:** `EDGE=/usr/bin/google-chrome node tests/alle.mjs` → nur Säulenhalle rot.
- [ ] **Step 5: Commit** „Rikoschett: Hinweise zeigen Controller-Tasten“.

### Abschluss

- [ ] Hochladen, Pull Request nach `main`, bei grünen Tests zusammenführen (CLAUDE.md), live prüfen: `index.html` ohne Fehler, Canvas-Menü zeichnet.
