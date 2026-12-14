# Stufe 6: Sichtbares Liquid Glass. Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Farbige Flächen hinter allen Seiten (größte in der Profilfarbe) und eine kräftigere Lichtkante, damit das Glas sichtbar wird.

**Architecture:** `apfel.css`: `html.apfel body::before` mit vier `radial-gradient`-Flächen, die erste in `var(--a-akzent)`; neue Werte für `--a-glas-glanz` und `--a-glas-schatten`. `apfel.js`: `Apfel.akzent(farbe)` setzt `--a-akzent` (und die Ersatzfarbe der zweiten Fläche), Start aus `spiele-profil`. Startseite ruft es nach Farbänderung.

**Spec:** `docs/superpowers/specs/2026-12-14-sichtbares-glas-design.md`

## Global Constraints

- Karten, Listen, Kacheln bleiben deckend. Glas-Deckkraft (`--a-glas`, `--a-glas-dicht`) unverändert.
- Ohne Farbflächen bei `prefers-reduced-transparency`, `a-ohne-glas` und Kontrast erhöhen (`prefers-contrast: more`, `a-mehr-kontrast`).
- Kein Gedankenstrich. Commits mit den bekannten Schlusszeilen. Tests: `EDGE=/usr/bin/google-chrome node tests/alle.mjs`.

## Review Focus

1. Profilfarbe Lila: zweite Fläche wird Blau (keine zwei gleichen). → Test in Task 1.
2. Kaputter oder fehlender Profil-Eintrag im Speicher: Blau, kein Fehler. → Test in Task 1.
3. Lesbarkeit: Text auf Glas (Leiste, Los, Sheet) bleibt mindestens 4,5:1 auch über der kräftigsten Fläche. → Test in Task 2.

---

### Task 1: Farbflächen und Profilfarbe

**Files:** `apfel/apfel.css`, `apfel/apfel.js`, `spiele.html`, `tests/apfel.test.mjs`, `tests/lobby.test.js`, `docs/apfel.md`

**Interfaces:** `Apfel.akzent(farbe?: string) -> string` (setzt `--a-akzent` auf `var(--a-<farbe>)` und `--a-akzent2` auf Lila bzw. bei Lila Blau; ohne gültige Farbe Blau; gibt den Schlüssel zurück). Beim Laden aus `spiele-profil`.

- [ ] **Step 1: Failing tests**: Node (`apfel.test.mjs`, Mini-Browser bekommt `style.setProperty`): `Apfel.akzent('gruen')` → `'gruen'`, `--a-akzent` = `var(--a-gruen)`, `--a-akzent2` = `var(--a-lila)`; `'lila'` → `--a-akzent2` = `var(--a-blau)`; `'quatsch'`/`undefined` → `'blau'`. CSS: `body::before` mit `position:fixed`, `var(--a-akzent)`; in `prefers-reduced-transparency`, `a-ohne-glas`, `prefers-contrast:more` und `a-mehr-kontrast` `body::before{display:none}` bzw. ohne Flächen. Lobby: Farbwahl Lila → `getComputedStyle(documentElement).getPropertyValue('--a-akzent')` enthält `--a-lila`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** grün. **Step 5: Commit** „Apfel: Farbflächen hinter dem Glas, größte in der Profilfarbe“.

### Task 2: Lichtkante

**Files:** `apfel/apfel.css`, `tests/apfel.test.mjs`, `tests/lobby.test.js`

- [ ] **Step 1: Failing tests**: Node: `--a-glas-schatten` hell enthält `inset 0 1.5px 0` und einen inneren Rand `inset 0 0 0 1px`; `--a-glas-glanz` ist schräg (`linear-gradient(160deg`). Browser (lobby): Kontrast `--a-label` auf der Mischfarbe aus `--a-glas` über der kräftigsten Fläche ≥ 4,5 (Review Focus 3; rechnerisch mit den Werten aus dem CSS).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `EDGE=/usr/bin/google-chrome node tests/alle.mjs` grün (bis auf Säulenhalle). **Step 5: Commit** „Apfel: kräftigere Lichtkante am Glas“.

### Abschluss

- [ ] Bilder hell/dunkel zur Kontrolle, Hochladen, Pull Request, zusammenführen bei grünen Tests, live prüfen.
