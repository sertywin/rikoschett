# Stufe 3: Hakenschlag mit dem Controller. Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hakenschlag lässt sich komplett mit einem Controller spielen: laufen, springen, zielen mit dem rechten Stick, schießen, haken, Waffen wechseln, Pause, Punktestand; Menü, Pause und Ende über die zentrale Menübedienung.

**Architecture:** `padTick(ms)` in `hakenschlag.html` liest einmal pro Bild die Controller (vor dem Spielschritt in `tick`) und übersetzt sie in das, was Tastatur und Maus heute liefern: gehaltene Codes in `held` (`PadLinks`, `PadRechts`, `PadFeuer`, `PadHaken`), Druck-Aktionen über `act()`, und Zielen als virtuelle Mausposition (`mouse` = Spieler auf dem Schirm + Zielrichtung × 160). So arbeiten `readHuman`, Kamera, Fadenkreuz und Online-Senden unverändert. Außerhalb des Spiels bedient `Apfel.controller` die HTML-Menüs; `padTick` schaltet `Apfel.controller.menue()` passend um.

**Tech Stack:** Vanilla JS, Canvas 2D, Gamepad API; Tests in `tests/hakenschlag.test.js` (Seite `seite.html?t=hakenschlag`, lädt `hakenschlag.html?demo`).

**Spec:** `docs/superpowers/specs/2026-12-13-controller-touch-design.md` (Abschnitte 2 und 4)

## Global Constraints

- Belegung im Spiel (Spec 4): linker Stick (Achse 0 über 0,4) oder Steuerkreuz links/rechts (14/15) laufen; A (0) oder L1 (4) springen; rechter Stick (Achsen 2/3, ab 0,3) zielen, losgelassen bleibt die letzte Richtung; R2 (7) schießen (halten); L2 (6) Haken (drücken und halten); R1 (5) oder Y (3) nächste Waffe; X (2) letzte Waffe; Start (9) Pause (online: Blatt `netmenu` wie Esc); Select (8) halten: Punktestand.
- Zuletzt benutzt gewinnt: Mausbewegung schaltet das Zielen zurück auf die Maus, rechter Stick wieder auf den Controller.
- Ein Knopf, der im Menü gedrückt wurde (z. B. A auf „Los“), löst im Spiel nichts aus: nur Flanken zählen, und `padTick` merkt sich die Knöpfe in jedem Bild, auch im Menü.
- Menübedienung (`Apfel.controller.menue`) aus, solange gespielt wird (`state` `play`/`count` und `#ov` versteckt), sonst an. In der Pause: Start spielt weiter; B ist Escape (zentral). Beim Öffnen von Pause und Ende mit dem Controller liegt der Fokus auf dem Hauptknopf (`#go`: „Weiter“ bzw. „Noch mal“).
- Tastatur und Maus unverändert.
- Kein Gedankenstrich in Texten und Kommentaren. Commits enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01L7gwW1X5osHpdBsiV29ow8`.
- Tests: `EDGE=/usr/bin/google-chrome node tests/alle.mjs`; nur „Extrem: Rechenzeit Säulenhalle“ darf auf diesem Rechner rot sein.

## Review Focus

1. A auf „Los geht’s“ im Menü startet die Runde, darf aber im Countdown oder Spiel nicht zusätzlich springen. → Test in Task 1.
2. Controller getrennt, während R2 oder L2 gehalten wird: kein Dauerfeuer, kein hängender Haken. → Test in Task 1.
3. Rechter Stick losgelassen: Zielrichtung bleibt, das Fadenkreuz wandert mit dem Spieler mit. → Test in Task 2.
4. Maus bewegt nach dem Controller: Zielen folgt wieder der Maus, nicht mehr dem Stick. → Test in Task 2.
5. Online-Gast: Zielen mit dem Stick kommt beim Gastgeber an (gleicher Weg wie die Maus). → Test in Task 2.

---

### Task 1: Controller im Spiel (laufen, springen, schießen, haken, Waffen, Pause, Punktestand)

**Files:** Modify `hakenschlag.html` (`padTick`, Aufruf in `tick`, `readHuman`), Test `tests/hakenschlag.test.js`

**Interfaces:**
- Produces (globale Bindungen): `let padZuletzt = false`; `function padTick(ms: number)`: einmal pro Bild am Anfang von `tick`; Flanken über die Knopfzustände des letzten Bilds (je Controller-Index); alle Controller zählen. `readHuman` liest zusätzlich `PadLinks`/`PadRechts`/`PadFeuer`/`PadHaken` aus `held`. Ohne Controller räumt `padTick` diese vier Codes aus `held`.
- `padTick` setzt `Apfel.controller.menue(!(spielt))` mit `spielt = (state === 'play' || state === 'count') && ov.hidden`.

- [ ] **Step 1: Failing tests** in `tests/hakenschlag.test.js` (Hilfen wie in `tests/panzer.test.js`: `PADS(n)`, `knopf(i, an)`, `achse(i, v)`; `bild = () => G(\`padTick(${t += 16}); tick(${t}, false)\`)`; Partie: `setMode('dm'); startMatch(); state = 'play'; countT = -1; ov.hidden = true`), jeweils mit Aufräumen in `finally`:
  - `'Controller: laufen mit Stick und Steuerkreuz'`: Achse 0 = −1 → nach `bild()` `held.has('PadLinks')` und `players[myIdx].left === true` nach `readHuman(players[myIdx])`; Steuerkreuz 15 → `right === true`; losgelassen → beide `false`.
  - `'Controller: A springt, R2 schießt, L2 hakt, R1/Y/X wechseln, Select zeigt den Punktestand'`: A-Flanke → `players[myIdx].buf > 0`; R2 gehalten → `players[myIdx].fireBuf > 0` und `fire === true` nach `readHuman`; L2 → `hookReq === true` und `hookHeld === true`; Waffen: zwei Waffen geben (`players[myIdx].ammo`/Waffenliste wie in vorhandenen Tests), R1 → `want` ist die nächste; X → `want === lastWpn`; Select gehalten → `showBoard === true`, losgelassen → `false`.
  - `'Controller: Start pausiert, Start in der Pause spielt weiter'`: Start → `state === 'pause'`; Start → `state === 'play'`.
  - `'Controller: Menübedienung nur außerhalb des Spiels'`: im Spiel `bild()` → ein A-Druck fokussiert nichts in `#card` (Apfel aus); im Menü (`backToMenu()` o. ä.) ist sie an: Start klickt Los (über `Apfel.controller.schritt`).
  - Review Focus 1 `'Controller: A auf Los springt danach nicht'`: im Menü A halten, `startMatch()` (wie der Klick), `bild()` mehrmals mit gehaltenem A → `players[myIdx].buf` bleibt 0.
  - Review Focus 2 `'Controller: Trennen bei gehaltenem R2 und L2'`: R2 und L2 halten, `bild()`, Controller weg (`__pads = []`), `bild()` → `held` ohne `PadFeuer`/`PadHaken`, `readHuman` → `fire === false`, `hookHeld === false`.
- [ ] **Step 2:** `EDGE=/usr/bin/google-chrome node /tmp/claude-0/s/213196189254/scratchpad/einzeln.cjs 'seite.html?t=hakenschlag'` → FAIL.
- [ ] **Step 3: Implement** `padTick` und die Erweiterung von `readHuman`.
- [ ] **Step 4:** Einzeltest grün.
- [ ] **Step 5: Commit** „Hakenschlag: Controller im Spiel“.

### Task 2: Zielen mit dem rechten Stick

**Files:** Modify `hakenschlag.html` (`padTick`, `mousemove`), Test `tests/hakenschlag.test.js`

**Interfaces:**
- Consumes: `padTick` (Task 1).
- Produces: `let padZiel = null` (`{x, y}` Einheitsvektor oder `null`), `let zielGeraet = 'maus'` (`'maus'|'pad'`). Rechter Stick über 0,3 → `padZiel` = normierte Richtung, `zielGeraet = 'pad'`. Solange `zielGeraet === 'pad'` und `padZiel` gesetzt: in jedem Bild `mouse` = `toScreen(me.x, me.y)` + `padZiel` × 160, begrenzt auf den Bildschirm (`0..W`, `0..H`). `mousemove` setzt `zielGeraet = 'maus'`.

- [ ] **Step 1: Failing tests**:
  - `'Controller: rechter Stick zielt'`: Achsen 2/3 = (1, 0) → nach `bild()` und `readHuman(me)` `me.ax > 0.9`; (0, −1) → `me.ay < -0.9`.
  - Review Focus 3 `'Controller: losgelassener Stick behält die Richtung'`: (0, 1), `bild()`, Achsen auf 0, `me.y += 50`, `bild()` → `readHuman(me)` gibt weiter `me.ay > 0.9`.
  - Review Focus 4 `'Controller: Maus übernimmt wieder'`: nach Stick (1, 0) `dispatchEvent(new MouseEvent('mousemove', { clientX, clientY }))` links vom Spieler → `bild()`, `readHuman(me)` → `me.ax < 0`.
  - Review Focus 5 `'Controller: Online-Gast schickt die Stick-Richtung'`: wie der vorhandene Test zum Gast-Winkel (`tests/hakenschlag.test.js`, Suche nach dem Senden des Winkels), nur mit Stick statt Maus: gesendeter Winkel ≈ 0 bei Stick (1, 0).
- [ ] **Step 2:** Einzeltest → FAIL.
- [ ] **Step 3: Implement**.
- [ ] **Step 4:** Einzeltest grün.
- [ ] **Step 5: Commit** „Hakenschlag: Zielen mit dem rechten Stick“.

### Task 3: Pause und Ende mit dem Controller

**Files:** Modify `hakenschlag.html` (`showCard`), Test `tests/hakenschlag.test.js`

**Interfaces:**
- Consumes: `padZuletzt` (Task 1; jede Controller-Eingabe setzt es, Tastatur `keydown` und Maus `mousedown`/`mousemove` setzen es zurück).
- Produces: `showCard('pause' | 'over')` fokussiert `#go` (`focus({ preventScroll: true })`), wenn `padZuletzt`.

- [ ] **Step 1: Failing tests**: `'Controller: Pause und Ende fokussieren den Hauptknopf'`: `padZuletzt = true`, Start → Pause offen und `document.activeElement.id === 'go'`; Ende (`showCard('over')`) → `#go` fokussiert; mit `padZuletzt = false` bleibt der Fokus wie heute (nicht `#go`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** grün.
- [ ] **Step 5: Commit** „Hakenschlag: Pause und Ende mit dem Controller“.

### Task 4: Controller-Belegung in Tipps, Tabelle und Einstellungen

**Files:** Modify `hakenschlag.html` (`HINTS`, Zeichnen der Tipps, `keyTable`), `spiele.html` (Tastenbelegung: Gruppe „Hakenschlag“), `docs/hakenschlag.md` (Abschnitt Controller), Tests `tests/hakenschlag.test.js`, `tests/lobby.test.js`

**Interfaces:**
- `HINTS`-Einträge bekommen `pad`: Text für den Controller (Haken: „Halte L2 und ziele mit dem rechten Stick auf einen grauen Felsblock: Der Haken zieht dich hin.“; Nachspringen: „… nachspringen (A).“; Waffen: „… dann mit R1 oder Y wechseln, X nimmt die letzte.“). Gezeichnet wird `padZuletzt && h.pad ? h.pad : h.txt`.
- `keyTable()` liefert mit `padZuletzt` die Controller-Liste (Laufen: linker Stick; Springen: A oder L1; Zielen: rechter Stick; Schießen: R2; Haken: L2 halten; Waffe: R1 oder Y, X letzte; Punktestand: Select halten; Pause: Start).
- Einstellungen, Ansicht Tastenbelegung: neue Gruppe „Hakenschlag“ mit denselben Zeilen.

- [ ] **Step 1: Failing tests**: `'Controller: Tipps und Tabelle zeigen die Controller-Belegung'`: `padZuletzt = true` → `keyTable()` enthält „rechter Stick“ und „R2“, nicht „Maustaste“; `false` → wie heute. Tipptext: die Funktion, die den aktuellen Tipp liefert (oder das Zeichnen mit umhülltem `g.fillText`), zeigt mit `padZuletzt` den `pad`-Text. In `tests/lobby.test.js` (Tastenbelegung): Überschrift „Hakenschlag“ vorhanden, Zeile „R2“.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `EDGE=/usr/bin/google-chrome node tests/alle.mjs` → nur Säulenhalle rot.
- [ ] **Step 5: Commit** „Hakenschlag: Tipps und Tabelle mit Controller-Belegung“.

### Abschluss

- [ ] Hochladen, Pull Request, bei grünen Tests zusammenführen, live prüfen (`hakenschlag.html` ohne Fehler).
