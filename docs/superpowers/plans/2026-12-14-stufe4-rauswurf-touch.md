# Stufe 4: Rauswurf mit Touch. Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Auf Touch-Geräten (iPad) lässt sich Rauswurf für den Menschen an diesem Gerät spielen: Steuerfeld links, Springen und Schießen rechts, dazu ein Pause-Knopf im Spiel für alle Geräte.

**Architecture:** Die Bildschirmsteuerung legt eigene Codes in `held` (`TouchLinks`, `TouchRechts`, `TouchRunter`, `TouchSprung`, `TouchFeuer`), ein dritter Tastensatz `TOUCH` neben `KEYS` macht sie für den Menschen an diesem Gerät gültig (`keySets`, Senden des Online-Gasts). Drücke (Springen, Durchfallen) laufen über eine aus dem `keydown`-Teil herausgezogene Funktion `spielDruck(code)`, damit Tastatur und Touch denselben Weg nehmen (auch die Zähler des Online-Gasts).

**Tech Stack:** Vanilla JS, Pointer Events, Canvas 2D; neue Testseite `tests/rauswurf.test.js` (`seite.html?t=rauswurf`, lädt `rauswurf.html?demo`).

**Spec:** `docs/superpowers/specs/2026-12-13-controller-touch-design.md` (Abschnitt 5)

## Global Constraints

- Bildschirmsteuerung nur auf Touch-Geräten (`(hover: none) and (pointer: coarse)`, als Funktion `touchGeraet()`, Tests dürfen sie ersetzen) und nur im laufenden Spiel (`play`/`count`, `#ov` versteckt). Der Pause-Knopf (Glas-Kreis 44) erscheint im Spiel auf allen Geräten.
- Steuerfeld: linke Bildhälfte, es erscheint, wo der Daumen aufsetzt; Daumen über 18 px nach links/rechts = laufen, über 28 px nach unten = Durchfallen (beim Hineinziehen ein Druck) und gehalten „runter“ für schräges Schießen.
- Rechts unten zwei runde Knöpfe: Springen (halten springt höher, Doppelsprung), Schießen (halten). Mehrfachberührung: Steuerfeld und Knöpfe gleichzeitig.
- Touch steuert den Menschen an diesem Gerät: offline Blau (Platz 0), online als Gastgeber Blau, als Gast Rot (über das Senden des Gasts). Zu zweit an einem Touch-Gerät: Hinweis im Menü, dass Rot eine Tastatur braucht.
- Canvas und Steuerung: `touch-action:none`, kein Markieren, keine Lupe.
- Tastentabelle auf Touch-Geräten: Bildschirmsteuerung statt Tasten.
- Aussehen nach `docs/apfel.md` (Glas, halbdurchsichtig über dem Spiel). Kein Gedankenstrich. Commits mit den beiden bekannten Schlusszeilen.
- Tests: `EDGE=/usr/bin/google-chrome node tests/alle.mjs`; nur „Extrem: Rechenzeit Säulenhalle“ darf rot sein.

## Review Focus

1. Finger verlässt den Bildschirm außerhalb des Knopfs oder das Spiel wird pausiert, während gedrückt: nichts bleibt hängen (`pointercancel`, `pointerup` außerhalb, Pause). → Test in Task 1.
2. Online-Gast am iPad: Laufen, Springen, Schießen kommen an (gleiche Zähler wie Tasten). → Test in Task 1.
3. Rechner mit Maus: keine Bildschirmsteuerung, rechte Maustaste und Tasten wie bisher. → Test in Task 1.
4. Pause-Knopf beim Online-Gast: schickt Pause an den Gastgeber statt lokal zu pausieren. → Test in Task 2.
5. Ende der Runde mit gehaltenem Finger: neue Runde startet ohne hängende Eingabe. → Test in Task 1.

---

### Task 1: Bildschirmsteuerung

**Files:** Modify `rauswurf.html`; Create `tests/rauswurf.test.js`; Modify `tests/seite.html` (`rauswurf: '../rauswurf.html?demo'`), `tests/alle.mjs` (`'rauswurf'`)

**Interfaces:**
- Produces: `const TOUCH = { left: 'TouchLinks', right: 'TouchRechts', up: 'TouchSprung', down: 'TouchRunter', fire: ['TouchFeuer'] }`; `let touchGeraet = () => matchMedia('(hover: none) and (pointer: coarse)').matches`; `keySets(i)` enthält `TOUCH` für den Menschen an diesem Gerät (Platz 0; beim Gast sendet `netTick` mit `KEYS` und `TOUCH`); `function spielDruck(code)` (Springen/Durchfallen wie bisher im `keydown`); DOM `#touch` mit `#touchFeld` (linke Hälfte), `#touchSprung`, `#touchFeuer`; `function touchSync()` (Sichtbarkeit, in jedem Bild aus `frame`); `function touchLoslassen()` (räumt alle Touch-Codes, bei Pause, Ende, Kartenwechsel).

- [ ] **Step 1: Failing tests** in `tests/rauswurf.test.js` (Partie: `opp = 'leicht'; startMatch(); state = 'play'; countT = 0; ov.hidden = true`; Zeiger: `new PointerEvent(typ, { pointerId, clientX, clientY, bubbles: true, pointerType: 'touch' })`), jeweils Aufräumen in `finally`:
  - `'Touch: nur auf Touch-Geräten und nur im Spiel'`: `touchGeraet = () => false; touchSync()` → `#touch` hidden; `() => true` → sichtbar im Spiel, hidden im Menü.
  - `'Touch: Steuerfeld läuft und fällt durch'`: `pointerdown` auf `#touchFeld` bei (200, 500), `pointermove` (140, 500) → `btn(players[0], 'left')`; (260, 500) → `right`; (200, 560) → `down` und `players[0].dropReq === true`; `pointerup` → alle `false`.
  - `'Touch: Springen und Schießen gleichzeitig mit dem Steuerfeld'`: Feld gehalten (id 1), `pointerdown` `#touchSprung` (id 2) → `players[0].buf > 0` und `btn(..., 'up')`; `#touchFeuer` (id 3) → `btn(..., 'fire')`; je `pointerup` → `false`; das Feld bleibt dabei gehalten.
  - Review Focus 1 `'Touch: nichts bleibt hängen'`: Feld und Feuer halten, `pointercancel` auf dem Feld → `left` `false`; Feuer halten, `pause()` → `held` ohne Touch-Codes.
  - Review Focus 2 `'Touch: Online-Gast schickt die Touch-Eingabe'`: `net = { role: 'client', connected: true, conn: { send: m => __sent.push(m) }, jc: 0, dc: 0 }`, Feld nach links und Springen drücken, `netTick(performance.now() + 1e5)` → letztes `in` mit `l: 1`, `jc: 1`.
  - Review Focus 3 `'Touch: mit Maus keine Bildschirmsteuerung, Tasten wie bisher'`: `touchGeraet = () => false`, Spiel → `#touch` hidden; `held.add('KeyA')` → `btn(players[0], 'left')`.
  - Review Focus 5 `'Touch: Ende mit gehaltenem Finger'`: Feuer halten, Siegkarte (`state = 'over'; showCard('over')`) → keine Touch-Codes in `held`.
- [ ] **Step 2:** `EDGE=/usr/bin/google-chrome node /tmp/claude-0/s/213196189254/scratchpad/einzeln.cjs 'seite.html?t=rauswurf'` → FAIL.
- [ ] **Step 3: Implement**.
- [ ] **Step 4:** Einzeltest grün.
- [ ] **Step 5: Commit** „Rauswurf: Bildschirmsteuerung für Touch“.

### Task 2: Pause-Knopf, Hinweis zu zweit, Tabelle

**Files:** Modify `rauswurf.html`, `docs/rauswurf.md`, `tests/rauswurf.test.js`

**Interfaces:**
- Produces: `#touchPause` (`.a-rund`, Glas-Kreis 44, oben, im Spiel auf allen Geräten; Klick wie Esc: offline `pause()`, Gast `netSend({ t: 'pause' })`); im Menü bei Gegner „Mensch“ und `touchGeraet()`: Hinweis `#zweitTastatur` „Rot braucht eine Tastatur; auf dem iPad steuerst du Blau.“; `keyTable()` mit `touchGeraet()`: Zeilen für Steuerfeld, Springen-Knopf, Schießen-Knopf, Pause-Knopf statt Tasten.

- [ ] **Step 1: Failing tests**: `'Touch: Pause-Knopf im Spiel auf allen Geräten'` (`touchGeraet = () => false`, Spiel → `#touchPause` sichtbar, Klick → `state === 'pause'`); Review Focus 4 `'Touch: Pause-Knopf beim Online-Gast schickt Pause'` (Gast-Stub → Klick → `__sent` enthält `{ t: 'pause' }`, `state` bleibt `play`); `'Touch: zu zweit am Touch-Gerät Hinweis auf die Tastatur'` (`opp = 'mensch'`, `touchGeraet = () => true`, `showCard('menu')` → `#zweitTastatur` vorhanden; `() => false` → fehlt); `'Touch: Tabelle zeigt die Bildschirmsteuerung'` (`keyTable()` mit Touch enthält „Steuerfeld“, ohne `kbd`; ohne Touch wie bisher mit `<kbd>`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement; `docs/rauswurf.md`: Abschnitt „Touch“. **Step 4:** `EDGE=/usr/bin/google-chrome node tests/alle.mjs` → nur Säulenhalle rot.
- [ ] **Step 5: Commit** „Rauswurf: Pause-Knopf und Touch-Hinweise“.

### Abschluss

- [ ] Hochladen, Pull Request, bei grünen Tests zusammenführen, live prüfen.
