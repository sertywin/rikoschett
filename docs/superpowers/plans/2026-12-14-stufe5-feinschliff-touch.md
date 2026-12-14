# Stufe 5: Feinschliff für Touch (Größen, Querschläger, allgemein). Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Größen und Querschläger fühlen sich auf dem iPad an wie eine App: keine hängenden Hover-Effekte nach dem Tippen, kein Doppeltipp-Zoom auf Knöpfen, Tippflächen mindestens 44 hoch, keine Tastenhinweise ohne Tastatur, Plus und Minus in Größen lassen sich gedrückt halten.

**Architecture:** Zentral in `apfel/apfel.css`: Hover-Effekte (Hintergrund, Aufhellen) nur noch in `@media (hover:hover)`; Regeln, die nur Effekte aus `plan.css` zurücksetzen, bleiben unbedingt. Bedienelemente bekommen `touch-action:manipulation`. In den Seiten dasselbe für ihre eigenen Hover-Regeln, dazu unsichtbare Trefferflächen (`::before`) wie in Stufe 1 und eine Halte-Wiederholung für Plus und Minus.

**Spec:** `docs/superpowers/specs/2026-12-13-controller-touch-design.md` (Abschnitt 6)

## Global Constraints

- Am Rechner mit Maus sieht und verhält sich alles wie vorher (Hover-Effekte bleiben dort).
- Tippflächen mindestens 44 px hoch; die Zeichnung bleibt (Querschläger: Chips 36, Ziele 34).
- Halten von Plus/Minus: sofort ein Schritt, nach 400 ms Wiederholung alle 80 ms, Ende bei Loslassen, Verlassen, Abbruch; Tastatur (Enter/Leertaste auf dem Knopf) wie bisher genau ein Schritt.
- Kein Gedankenstrich. Commits mit den bekannten Schlusszeilen. Tests: `EDGE=/usr/bin/google-chrome node tests/alle.mjs`; nur Säulenhalle darf rot sein.

## Review Focus

1. Ein Tipp auf Plus zählt genau einmal (nicht Schritt beim Drücken und noch einmal beim Klick). → Test in Task 2.
2. Finger rutscht beim Halten vom Knopf oder wird abgebrochen: die Wiederholung hört auf. → Test in Task 2.
3. Benachbarte Chips: die vergrößerte Trefffläche des einen nimmt dem anderen nicht dessen sichtbare Fläche weg. → Test in Task 2.

---

### Task 1: Hover nur mit Mauszeiger, kein Doppeltipp-Zoom (apfel.css)

**Files:** `apfel/apfel.css`, `tests/apfel.test.mjs`, `docs/apfel.md`

- [ ] **Step 1: Failing test** `'Apfel: Hover-Effekte nur mit Mauszeiger, Knöpfe ohne Doppeltipp-Zoom'` (Node): Inhalt aller `@media (hover:hover){…}`-Blöcke herauslösen (Klammern zählen); die Effekt-Regeln `button.a-zeile:hover`, `.a-kachel:hover{background`, `.plan-chip:hover:not(`, `.a-segmente label:hover`, `.a-knopf.zweit:hover`, `.a-knopf.laden:hover`, `.a-knopf.text:hover` und das Aufhellen `filter:brightness(1.06)` von Los kommen nur dort vor; außerhalb steht `touch-action:manipulation` für Knöpfe, Links, Kacheln und Segmente.
- [ ] **Step 2:** `node tests/apfel.test.mjs` → FAIL. **Step 3:** Implement (Rücksetz-Teile wie `translate:none`, `border-color`, `box-shadow:none` bleiben außerhalb). **Step 4:** grün, Doku-Zeile in `docs/apfel.md`.
- [ ] **Step 5: Commit** „Apfel: Hover nur mit Mauszeiger, kein Doppeltipp-Zoom auf Knöpfen“.

### Task 2: Querschläger und Größen

**Files:** `querschlaeger.html`, `groessen.html`, `tests/querschlaeger.test.js`, `tests/groessen.test.js`

**Interfaces:** In `groessen.html`: `function halteSchritt(jetzt: number)` (wird von einem Intervall mit `performance.now()` gerufen, Tests rufen sie direkt), Zustand `halten = null | { fn, naechste }`.

- [ ] **Step 1: Failing tests**:
  - Querschläger `'Touch: Chips und Ziele mit 44 px Trefffläche, ohne Doppeltipp-Zoom'`: Testknöpfe `.chip` und `.ziel` einfügen, `document.elementFromPoint` 4 px über der sichtbaren Kante trifft den Knopf; `touchAction` `'manipulation'`. Review Focus 3: zwei `.chip` nebeneinander (Abstand wie im Spiel), die Mitte des rechten trifft den rechten.
  - Querschläger `'Touch: Hover nur mit Mauszeiger'`: im eigenen Stylesheet der Seite keine Regel mit `:hover` außerhalb einer Medienregel mit `hover: hover`.
  - Größen `'Touch: Tastenhinweis auf Touch-Geräten aus, Hover nur mit Mauszeiger'`: Stylesheet enthält eine Medienregel `(hover: none) and (pointer: coarse)` mit `.keys{display:none}`; `button.step:hover` nur in `hover: hover`.
  - Größen `'Touch: Plus gedrückt halten wiederholt'`: `pointerdown` (touch) auf `#plus` → `k` ×1,02 (einmal); `halteSchritt(t0 + 300)` → unverändert; `halteSchritt(t0 + 400)` → ×1,02²; `halteSchritt(t0 + 480)` → ×1,02³; `pointerup` → `halteSchritt(t0 + 1000)` ändert nichts. Review Focus 1: der folgende `click` ändert `k` nicht. Review Focus 2: `pointerdown`, dann `pointerleave` → Wiederholung aus.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `EDGE=/usr/bin/google-chrome node tests/alle.mjs` → nur Säulenhalle rot.
- [ ] **Step 5: Commit** „Querschläger und Größen: Feinschliff für Touch“.

### Abschluss

- [ ] Hochladen, Pull Request, bei grünen Tests zusammenführen, live prüfen.
