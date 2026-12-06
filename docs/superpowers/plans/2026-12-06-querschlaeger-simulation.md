# Querschläger: Regelkern, Bots und Simulation – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Querschläger-Regeln als reiner, wiederverwendbarer Code, dazu Bots und eine Simulation, die Robins offene Regelfragen mit Zahlen beantwortet.

**Architecture:** Eine Datei `querschlaeger-regeln.js` (IIFE, hängt `Querschlaeger` an `globalThis`) mit Zufall, Karten, Phasen-Funktionen und Bots. Jede Phase nimmt einen JSON-tauglichen Zustand plus die Entscheidungen aller Spieler und gibt `{ z, ereignisse }` mit neuem Zustand zurück; der Eingabezustand bleibt unverändert. Node-Skript für die Simulation, Regeltests mit `node:test`.

**Tech Stack:** Vanilla JS (wie `groessen-dinge.js`), Node 24 (`node:test`, `node:assert/strict`), keine Abhängigkeiten.

**Spec:** `docs/superpowers/specs/2026-12-06-querschlaeger-simulation-design.md` (Regeln dort unter „Regeln, die der Kern umsetzt“ und „Eigene Festlegungen“)

**Branch:** Vor Task 1 `git switch -c querschlaeger-simulation` (nicht auf `main` arbeiten).

## Global Constraints

- Keine bestehende Datei ändern; nur die vier neuen Dateien (plus Spec und Plan).
- Kein `Math.random` und kein DOM in `querschlaeger-regeln.js`.
- Zustand bleibt JSON-tauglich (`JSON.parse(JSON.stringify(z))` ergibt Gleiches).
- Startchips 100, Einsatz 5–25, unter 5 Chips der Rest, 10 Runden, neu mischen bei < 30 Karten im Schuh, zwei Decks (104 Karten).
- Chips sind ganze Zahlen; bei 1,5-fach und beim Teilen abrunden, Rest an die Bank.
- Texte, Namen, Kommentare und Bericht auf Deutsch.
- Regeltests nur mit `node --test tests/querschlaeger-regeln.test.mjs` (nie den ganzen Ordner: dort liegen Browser-Tests).

## Review Focus

1. **Spieler mit 0 Chips** in einer neuen Runde: bekommt keine Karten, ist kein Ziel, schießt nicht, Status `raus` (Test in Task 2).
2. **Schuh läuft mitten in der Runde leer**: es wird ein frisches Doppeldeck ohne die Karten auf dem Tisch nachgemischt statt abzustürzen (Test in Task 2).
3. **Ungültige Entscheidungen** (Einsatz außerhalb 5–25, Ziel auf sich selbst/bust/Blackjack, „Karte“ für einen stehenden Spieler): werden begrenzt bzw. ignoriert, nie Fehler (Tests in Task 2 und 3).
4. **Niemand mehr im Spiel** (alle bust oder Blackjack): Sabotage entfällt, Abrechnung läuft trotzdem (Test in Task 3).
5. **Bots sehen die verdeckte Dealerkarte nicht**: `sicht()` ersetzt sie durch `null` (Test in Task 1).

---

### Task 1: Grundlagen – Zufall, Karten, Handwert, Spielstart, Sicht

**Files:**
- Create: `querschlaeger-regeln.js`
- Create: `tests/querschlaeger-regeln.test.mjs`
- Add: Spec und dieser Plan (im selben Commit)

**Interfaces:**
- Produces (alles unter `globalThis.Querschlaeger`, im Test `const Q = globalThis.Querschlaeger` nach `import '../querschlaeger-regeln.js'`):
  - Karte: `{ r: 1..13, f: 0..3 }` (1 = Ass, 11–13 = Bube/Dame/König; `f` nur Farbe fürs Bild später).
  - `wert(hand: Karte[]) -> { summe: number, weich: boolean }` – Asse als 11, solange das ≤ 21 bleibt.
  - `niedrigste(hand: Karte[]) -> number` – Index der Karte mit kleinstem Schusswert (Ass = 1, Bild = 10); bei Gleichstand der erste.
  - `REGELN` – Standard: `{ beute: 'gekoppelt', festBetrag: 10, schuss: 'niedrigste', ende: 'runden', runden: 10, startChips: 100, minEinsatz: 5, maxEinsatz: 25, mischenUnter: 30 }`.
  - `neuesSpiel({ spieler: { name: string, bot?: string }[], seed: number, regeln?: Partial<REGELN> }) -> Zustand`
  - Zustand: `{ runde: 0, phase: 'einsatz', regeln, rng: number, schuh: Karte[], dealer: { hand: Karte[], offen: false }, spieler: [{ name, bot, chips, einsatz: 0, hand: [], status: 'aktiv' }] }`. Status-Werte: `'aktiv' | 'steht' | 'bust' | 'blackjack' | 'raus'`. Phasen: `'einsatz' | 'ziehen' | 'sabotage' | 'abrechnen' | 'ende'`.
  - Gezogen wird immer mit `schuh.pop()` (vom Ende) – Tests legen so die Reihenfolge fest.
  - `zufall(z) -> number` in [0,1), mulberry32 über `z.rng` (verändert `z.rng`); intern zum Mischen.
  - `sicht(z) -> Zustand` – Kopie ohne `schuh` und mit `dealer.hand[1] = null`, solange `dealer.offen` falsch ist (`setzen` setzt es auf `false`, `abrechnen` auf `true`).

- [ ] **Step 1: Failing Tests schreiben**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import '../querschlaeger-regeln.js';
const Q = globalThis.Querschlaeger;
const k = (...rs) => rs.map(r => ({ r, f: 0 }));

test('Handwert mit Assen', () => {
  assert.deepEqual(Q.wert(k(1, 13)), { summe: 21, weich: true });
  assert.equal(Q.wert(k(1, 1, 9)).summe, 21);
  assert.deepEqual(Q.wert(k(1, 13, 5)), { summe: 16, weich: false });
  assert.equal(Q.wert(k(13, 12, 2)).summe, 22);
});
test('Niedrigste Karte: Ass zählt 1, Bilder 10', () => {
  assert.equal(Q.niedrigste(k(13, 1, 5)), 1);
  assert.equal(Q.niedrigste(k(12, 10, 11)), 0);
});
test('Neues Spiel: 104 Karten, 100 Chips, gleicher Startwert = gleicher Schuh', () => {
  const a = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 7 });
  const b = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 7 });
  assert.equal(a.schuh.length, 104);
  assert.deepEqual(a.spieler.map(s => s.chips), [100, 100]);
  assert.deepEqual(a, b);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
});
test('Sicht verbirgt die Dealerkarte und den Schuh', () => {
  const z = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 1 });
  z.dealer.hand = k(9, 8); z.phase = 'sabotage';
  const s = Q.sicht(z);
  assert.equal(s.dealer.hand[1], null);
  assert.equal(s.schuh, undefined);
  assert.equal(z.dealer.hand[1].r, 8);
});
```

- [ ] **Step 2:** `node --test tests/querschlaeger-regeln.test.mjs` → FAIL („Cannot read properties of undefined“).
- [ ] **Step 3:** `querschlaeger-regeln.js` als IIFE mit `'use strict'` anlegen und obige Funktionen umsetzen; Mischen per Fisher-Yates mit `zufall(z)`.
- [ ] **Step 4:** Tests laufen grün.
- [ ] **Step 5: Commit**

```bash
git add querschlaeger-regeln.js tests/querschlaeger-regeln.test.mjs docs/superpowers/specs/2026-12-06-querschlaeger-simulation-design.md docs/superpowers/plans/2026-12-06-querschlaeger-simulation.md
git commit -m "Querschläger: Regelkern-Grundlagen (Karten, Handwert, Spielstart)"
```

---

### Task 2: Einsätze, Austeilen, Blackjack, Ziehrunden

**Files:** Modify `querschlaeger-regeln.js`, `tests/querschlaeger-regeln.test.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - Ergebnis aller Phasen-Funktionen: `{ z: Zustand, ereignisse: Ereignis[] }`; Eingabe bleibt unverändert (`structuredClone`).
  - `setzen(z, einsaetze: number[]) -> Ergebnis` – nur in `'einsatz'`. Erhöht `runde`, mischt neu wenn `schuh.length < mischenUnter`, setzt Spieler mit 0 Chips auf `'raus'` (sonst `'aktiv'`, Hand leer), begrenzt Einsatz auf 5–25 bzw. den Rest, zieht ihn von `chips` ab, teilt aus (je Spieler 2, Dealer 2; `dealer.hand[1]` ist die verdeckte). Blackjack: Status `'blackjack'`, sofort `chips += einsatz + floor(1,5 × einsatz)`. Danach Phase `'ziehen'`, oder `'sabotage'`, wenn niemand `'aktiv'` ist.
  - `ziehen(z, wahl: boolean[]) -> Ergebnis` – nur in `'ziehen'`; eine Ziehrunde. Für jeden `'aktiv'`-Spieler: `true` → eine Karte, `false` → `'steht'`. Über 21 → `'bust'`, genau 21 → `'steht'`. Ist niemand mehr `'aktiv'`, Phase `'sabotage'`. Wahl für Nicht-Aktive wird ignoriert.
  - Interner Nachzieher `karte(z)`: ist der Schuh leer, frisches Doppeldeck ohne die Karten auf dem Tisch mischen.
  - Ereignisse (Form `{ t, ... }`): `{ t:'einsatz', s, betrag }`, `{ t:'blackjack', s, gewinn }`, `{ t:'karte', s, karte }`, `{ t:'steht', s }`, `{ t:'bust', s }`, `{ t:'raus', s }`, `{ t:'gemischt' }`.

- [ ] **Step 1: Failing Tests** (Hilfsfunktion `tisch(hands, …)` im Test darf einen Zustand per `neuesSpiel` bauen und `schuh` überschreiben):
  - `Rest setzen unter 5 Chips`: chips 3, `setzen([10, 10])` → einsatz 3, chips 0.
  - `Einsatz wird auf 5–25 begrenzt`: `setzen([1, 99])` → einsätze `[5, 25]`.
  - `Spieler ohne Chips ist raus`: chips 0 → Status `'raus'`, Hand leer, und er zählt bei `ziehen` nicht.
  - `Spieler-Blackjack wird sofort bezahlt, auch gegen Dealer-Blackjack`: Schuh so gelegt, dass Spieler A,K und Dealer A,K bekommt; einsatz 10 → chips 100 − 10 + 25 = 115; einsatz 5 → 112 (abgerundet).
  - `Ziehrunde: Karte, Stehen, Bust, 21 steht automatisch` mit festgelegtem Schuh.
  - `Leerer Schuh wird nachgemischt`: Schuh mit 1 Karte, zwei Spieler ziehen → kein Fehler, beide haben eine Karte mehr, keine Karte doppelt auf dem Tisch über 2 Exemplare hinaus.
- [ ] **Step 2:** Tests rot. **Step 3:** umsetzen. **Step 4:** grün.
- [ ] **Step 5:** Commit „Querschläger: Einsätze, Austeilen, Blackjack und Ziehrunden“.

---

### Task 3: Sabotage, Abrechnung, Spielende, Varianten

**Files:** Modify `querschlaeger-regeln.js`, `tests/querschlaeger-regeln.test.mjs`

**Interfaces:**
- Consumes: Task 1–2.
- Produces:
  - `erlaubteZiele(z, i) -> number[]` – andere Spieler mit Status `'steht'`; leer, wenn `i` selbst nicht `'steht'` ist.
  - `sabotage(z, ziele: (number|null)[], karten?: (number|null)[]) -> Ergebnis` – nur in `'sabotage'`. Ungültige Ziele zählen als Passen. Karte je Schütze: `niedrigste` oder bei `regeln.schuss === 'frei'` der Index aus `karten[i]` (ungültig → niedrigste). Erst alle Karten entfernen, dann zustellen. Treffer: Ziel `'bust'`, Beute je Schütze `regeln.beute === 'gekoppelt' ? eigener Einsatz : festBetrag`, Summe höchstens Einsatz des Ziels; reicht er nicht: gleichmäßig verteilen, keiner über seinen Anspruch, Überschuss an die anderen, abrunden. Beute geht auch an Schützen, die selbst getroffen wurden. Danach Phase `'abrechnen'`.
  - `abrechnen(z) -> Ergebnis` – nur in `'abrechnen'`. Dealer zieht bis ≥ 17 (steht auf jeder 17). Auszahlung für `'steht'`: Dealer-Blackjack (2 Karten, 21) schlägt alles; sonst Dealer > 21 oder höher → `einsatz × 2`, gleich → `einsatz`, sonst 0. Danach `einsatz = 0` für alle. Spielende, wenn `runde >= runden` (bei `ende === 'runden'`) oder höchstens ein Spieler `chips > 0` hat → Phase `'ende'`, sonst `'einsatz'`.
  - `sieger(z) -> number[]` – Indizes mit den meisten Chips (mehrere bei Gleichstand).
  - Ereignisse zusätzlich: `{ t:'schuss', von, an, karte }`, `{ t:'treffer', an, beute: { [schuetze]: betrag } }`, `{ t:'fehlschuss', an }`, `{ t:'dealer', hand, summe }`, `{ t:'auszahlung', s, ergebnis: 'sieg'|'gleich'|'verlust', betrag }`, `{ t:'ende', sieger }`.

- [ ] **Step 1: Failing Tests** (Zustand direkt in Phase `'sabotage'` bauen; Chips sind bereits um den Einsatz verringert):

```js
test('Beispielrunde aus dem Regelwerk', () => {
  const z = tisch([[10, 8], [7, 5, 6], [13, 7]], { einsatz: [20, 10, 15], dealer: [9, 8] });
  let r = Q.sabotage(z, [null, 0, 1]);
  assert.equal(Q.wert(r.z.spieler[1].hand).summe, 20);
  r = Q.abrechnen(r.z);
  assert.deepEqual(r.z.spieler.map(s => s.chips), [80, 120, 85]);
});
```

  - `Kreuzschuss: beide Karten wechseln gleichzeitig`: A (10,7) ↔ B (9,8) → A = 10,8 (18), B = 9,7 (16), kein Treffer.
  - `Doppelschuss mit Deckelung`: Ziel (10,9) Einsatz 20; Schützen (10,3) Einsatz 5 und (10,2) Einsatz 25 → Ziel 24 bust, Beute 5 und 15.
  - `Schütze bekommt Beute, obwohl selbst getroffen`: A (10,9,2) Einsatz 10 → B (10,10) Einsatz 20; C (10,3) → A. A und B bust, A bekommt 10.
  - `Ass beim Ziel zählt bestmöglich`: Ziel (10,10) bekommt ein Ass → 21, Fehlschuss; Ziel (10,9,2) bekommt ein Ass → 22, Treffer.
  - `Ungültige Ziele zählen als Passen`: Ziel auf sich selbst / auf Blackjack / auf bust → keine Karte bewegt.
  - `Niemand mehr im Spiel`: alle bust oder Blackjack → `sabotage(z, [])` ändert nichts, `abrechnen` läuft.
  - `Dealer-Blackjack schlägt 21 aus drei Karten`: Dealer (1,13), Spieler (7,7,7) → Verlust.
  - `Dealer steht auf weicher 17`: Dealer (1,6) zieht nicht.
  - `Fester Betrag`: `regeln.beute = 'fest'`, Schütze Einsatz 5, Ziel Einsatz 25 → Beute 10.
  - `Variante frei`: `regeln.schuss = 'frei'`, `karten[i]` wählt die gewünschte Karte.
  - `Spielende nach 10 Runden und bei nur einem Spieler mit Chips`; `Gleichstand ergibt mehrere Sieger`.
- [ ] **Step 2:** rot. **Step 3:** umsetzen. **Step 4:** grün.
- [ ] **Step 5:** Commit „Querschläger: Sabotage, Abrechnung und Spielende“.

---

### Task 4: Bots

**Files:** Modify `querschlaeger-regeln.js`, `tests/querschlaeger-regeln.test.mjs`

**Interfaces:**
- Consumes: Task 1–3, alle Bots bekommen nur `sicht(z)`.
- Produces: `BOTS: { [name]: { einsatz(s, i) -> number, ziehen(s, i) -> boolean, ziel(s, i) -> number|null, karte?(s, i, ziel) -> number|null } }` mit den Namen `einfach`, `schwer`, `nie`, `immer`, `geiz` (Verhalten genau wie in der Spec unter „Bots“). Gemeinsamer Helfer `trifft(s, i, ziel, karteIndex) -> boolean` (trifft, falls das Ziel nicht selbst schießt). In der Variante `frei` nutzen alle Bots `karte`: niedrigste Karte, die das Ziel gerade noch über 21 bringt.
  - `partie(z) -> { z, ereignisse }` – spielt eine ganze Partie mit den `bot`-Namen der Spieler bis `'ende'` (für Simulation und Tests).
- Die Formel des schweren Bots ist frei, muss aber als Kommentar über `BOTS.schwer` stehen (geht in den Bericht).

- [ ] **Step 1: Failing Tests:**
  - `Einfacher Bot schießt nur, wenn er trifft`: Lage, in der seine niedrigste Karte genau ein Ziel über 21 bringt → dieses Ziel; Lage ohne Treffer → `null`.
  - `Nie-Schießer passt immer`, `Geizhals setzt 5`.
  - `Alle Bot-Entscheidungen sind gültig`: 200 Partien mit gemischten Bots über `partie`, jede endet in `'ende'`, nach jeder Runde hat kein Spieler negative Chips, und jeder `einsatz`-Betrag liegt bei 5–25 oder ist der ganze Rest.
  - `Gleiche Startwerte, gleiche Partie`: zweimal `partie` mit Seed 42 → gleiche Endchips.
- [ ] **Step 2:** rot. **Step 3:** umsetzen. **Step 4:** grün.
- [ ] **Step 5:** Commit „Querschläger: Bots“.

---

### Task 5: Simulation und Bericht

**Files:**
- Create: `tests/querschlaeger-sim.mjs`
- Create (erzeugt): `docs/querschlaeger-simulation.md`

**Interfaces:**
- Consumes: `neuesSpiel`, `partie`, Ereignisse aus Task 1–4.
- Aufruf: `node tests/querschlaeger-sim.mjs [Partien=10000] [Startwert=1]`; Partie n nutzt Seed `Startwert + n`.

- [ ] **Step 1:** Skript schreiben, das diese Aufstellungen spielt und aus den Ereignissen zählt (je eine Tabelle im Bericht):
  1. 4× schwer (Grundregeln): Schüsse pro Runde, Trefferquote, Treffer nach Stand des Ziels 16–21 vor dem Schuss.
  2. Nie-Schießer + 3× schwer und Immer-Schießer + 3× schwer: Sieganteil und Endchips der Sonderrolle gegen den Schnitt.
  3. Geizhals + 3× schwer, einmal `beute: 'gekoppelt'`, einmal `'fest'`: Sieganteil und Endchips des Geizhalses.
  4. 4× schwer mit `ende: 'bisEiner'`: Rundenzahl (Schnitt, Median, 90 %), und wie oft der Führende nach Runde 10 am Ende gewinnt.
  5. 4× schwer mit `schuss: 'frei'` gegen Aufstellung 1: Schüsse und Trefferquote.
  6. 2×, 3×, 4× schwer: Schüsse, Treffer, Pleiten.
  Dazu je Aufstellung: Chips im Schnitt am Ende, Anteil Pleiten.
- [ ] **Step 2:** Bericht schreiben lassen: Platzhalter-Abschnitt „## Kurz gesagt“ oben (Inhalt wird in Step 4 von Hand ergänzt), danach die Tabellen, am Ende Einstellungen (Partien, Startwert, Bot-Beschreibungen inkl. Formel des schweren Bots) und alle eigenen Festlegungen aus der Spec.
- [ ] **Step 3:** `node tests/querschlaeger-sim.mjs` laufen lassen; zweiter Lauf mit gleichem Startwert ergibt eine identische Datei (`git diff --no-index` bzw. Hash vergleichen).
- [ ] **Step 4:** Zahlen lesen und „Kurz gesagt“ mit drei bis fünf Sätzen füllen: Antwort auf jede offene Frage des Regelwerks, Vorschläge nur als Vorschlag.
- [ ] **Step 5:** Commit „Querschläger: Simulation und Bericht“.
