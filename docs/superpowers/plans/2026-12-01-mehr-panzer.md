# Mehr Panzer (2–6, jeder gegen jeden) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Im Menü wählbar 2–6 Panzer; alle über den/die Menschen hinaus fährt die KI; jeder gegen jeden, lokal und online.

**Architecture:** Alles bleibt in `index.html`. `players` wird von genau 2 auf `tankCount` (2–6) Plätze verallgemeinert; jede Stelle, die heute „der andere“ (`other(p)`, `players[1 - p.i]`, Indizes `? 1 : 0`) annimmt, fragt künftig „alle Gegner“ (`enemies(p)`) bzw. „den nächsten Gegner“ (`nearestEnemy(p)`). Gegnerschaft läuft über `p.team` (vorerst `team = i`). Online bleibt Gastgeber-autoritativ; der Schnappschuss trägt die Platzanzahl.

**Tech Stack:** Plain JavaScript, Canvas 2D, PeerJS (WebRTC), keine Build-Tools. Tests: eigene Browser-Testseite `tests/run.html`, die `index.html` in einem iframe lädt und über indirektes `eval` des iframes auf die Spielvariablen zugreift (top-level `let`/`const` sind keine `window`-Eigenschaften, aber per `iframeWindow.eval` erreichbar).

**Spec:** `docs/superpowers/specs/2026-12-01-mehr-panzer-design.md`

## Global Constraints

- Panzerzahl `tankCount`: 2–6, Standard 2.
- Platz 0 = Mensch; Platz 1 = Mensch bei „Zu zweit“ und online, sonst KI; Plätze 2–5 immer KI.
- Mit 2 Panzern verhält sich alles wie heute (Steuerung, gespiegelte Startplätze, Regeln inkl. Jagd „anderer bekommt den Punkt“, Fahnenraub, KI-Stärke, Online, Anzeige links/rechts).
- `team = i` für jeden Panzer; „Gegner“ heißt `a.team !== b.team`.
- Namen: Menschen „Spieler 1“/„Spieler 2“; KI „Computer“ (bei genau einer KI) sonst „Computer 1“, „Computer 2“ … in Platzreihenfolge.
- Ab 3 Panzern: Nummer 1–6 (= Platz + 1) auf dem Panzer und in der Anzeige.
- Klassisch/Chaos ab 3 Panzern: Abschuss +1 für den Verursacher, Überlebender +1 Bonus, Selbsttreffer 0.
- Jagd ab 3 Panzern: Abschuss +1 für den Verursacher, Selbsttreffer −1 (nicht unter 0), Verursacher unbekannt → 0.
- Zeitraffer (nur Klassisch/Chaos): kein Mensch lebt mehr, ≥ 2 Panzer leben → Simulation ×3, Hinweis „Zeitraffer“.
- Fahnenraub nur mit 2 Panzern.
- Verwirrung trifft alle anderen lebenden Panzer; Rakete sucht den nächsten lebenden Gegner mit freier Sicht.
- Menü-Klickcodes: `TankNext` / `TankPrev`, keine Taste.
- Live erst nach ausdrücklichem OK von Robin; vor dem Zusammenführen Sitzungen „UI überarbeiten“ und „Game AI für Panzer“ informieren.

## Review Focus

1. **Theme-Wechsel mit 6 Panzern:** `applyTheme` liest `TH.p[i]` für jeden `PDEF`-Eintrag – fehlen Paare im dunklen Theme, stürzt das Umschalten ab. Erwartung: Umschalten hell↔dunkel mitten im Spiel mit 6 Panzern läuft, alle Panzer behalten ihre Theme-Farbe. → Test in Task 1.
2. **Revanche / neues Spiel nach geänderter Panzerzahl:** `aiCtl`, `players`, `flags` müssen zur neuen Zahl passen. Erwartung: 6 → 2 → 4 hintereinander gestartet, keine Reste alter KI-Plätze. → Test in Task 1.
3. **Online-Freund tritt bei 6 Panzern bei:** Der erste Schnappschuss kommt, bevor der Freund 6 Plätze kennt. Erwartung: Der Freund baut die Plätze aus dem Schnappschuss auf, keine Fehler, Platz 1 gehorcht dem Freund. → Test in Task 7.
4. **Die letzten beiden sterben gleichzeitig (Mine, Streubombe) bei ≥ 3 Panzern:** Erwartung: Abschusspunkte werden vergeben, kein Bonus, „Unentschieden“-Anzeige, Spiel läuft weiter. → Test in Task 2.
5. **Fahnenraub über Umwege bei > 2 Panzern** (Modus blättern, Revanche, Online-Gastgeber): Erwartung: Fahnenraub startet nie mit mehr als 2 Panzern. → Test in Task 6.

---

### Task 1: Testseite und Panzerplätze

**Files:**
- Create: `tests/run.html`, `tests/harness.js`, `tests/panzer.test.js`
- Modify: `index.html` – `THEMES.dark.p` (~Z. 126), `PDEF` (~Z. 140–146), `THEMES.light.p` (~Z. 162), `applyTheme` (~Z. 176), `mkPlayers`/`resetPlayer`/`newGame`/`newRound` (~Z. 568–596), `const other` (~Z. 701), `let aiLevel … aiCtl` (~Z. 844), `padFor`/`getInput` (~Z. 242–262)

**Interfaces:**
- Produces:
  - `const MAX_TANKS = 6; let tankCount = 2;`
  - `function isAI(i) -> boolean` (true, wenn `aiCtl[i]` gesetzt)
  - `function enemies(p) -> Player[]` (alle mit `q.team !== p.team`)
  - `function nearestEnemy(p, { alive = true, sight = false } = {}) -> Player | null` (Abstand; `sight` = `clearLine`)
  - `function spawnCells(n) -> Array<[col, row, angle]>` (n = 2 → heutige gespiegelte Startzellen inkl. Festungen)
  - Spieler-Objekt bekommt `team` (number) und `num` (Platz + 1)
  - `other(p)` bleibt nur als `nearestEnemy(p, { alive: false })` erhalten, damit unberührter Code weiter läuft
  - Tests: `tests/harness.js` stellt `G(code)` (eval im Spiel), `sim(seconds)` (60-Hz-Schritte über `update(1/60)`), `test(name, fn)`, `eq(a, b, msg)`, `ok(cond, msg)` bereit; `run.html` zeigt am Ende „ALLE TESTS GRÜN“ oder die Fehlerliste.

- [ ] **Step 1: Testseite anlegen und Basistests für heute schreiben** (müssen auf dem unveränderten Spiel grün sein)

```js
test('2 Panzer: Klassisch – Überlebender bekommt den Punkt', () => {
  G(`modeKey='classic'; mapKind='pillars'; target=99; tankCount=2; newGame(false)`); sim(2);
  G(`hit(players[1])`); sim(3);
  eq(G(`players.map(p=>p.score).join(':')`), '1:0');
});
test('2 Panzer: Jagd – auch Selbsttreffer gibt dem anderen den Punkt', () => {
  G(`modeKey='hunt'; target=99; tankCount=2; newGame(false)`); sim(2);
  G(`hit(players[0], players[0])`);
  eq(G(`players[1].score`), 1);
});
test('2 Panzer: Startplätze gespiegelt', () => {
  G(`modeKey='classic'; tankCount=2; newGame(false)`);
  const [a, b] = G(`players.map(p=>[p.x,p.y])`);
  eq(a[0] + b[0], 2 * G('OX') + G('COLS*CS')); eq(a[1] + b[1], 2 * G('OY') + G('ROWS*CS'));
});
test('2 Panzer: KI gegen KI 30 s ohne Fehler', () => {
  G(`modeKey='hunt'; target=99; tankCount=2; newGame(true); aiCtl=[aiNew(0,2), aiNew(1,1)]`); sim(30);
  ok(G(`state`) === 'play');
});
```

- [ ] **Step 2: Testseite öffnen** – `python -m http.server 8767 --bind 127.0.0.1` im Worktree, Browser: `http://127.0.0.1:8767/tests/run.html`. Erwartet: „ALLE TESTS GRÜN“ (Basis). Danach Tests für Plätze ergänzen und Rot sehen:

```js
test('6 Panzer: Plätze, Teams, Namen, KI', () => {
  G(`tankCount=6; newGame(true)`);
  eq(G(`players.length`), 6);
  eq(G(`players.map(p=>p.team).join()`), '0,1,2,3,4,5');
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Spieler 1|Computer 1|Computer 2|Computer 3|Computer 4|Computer 5');
  eq(G(`players.map((p,i)=>isAI(i)?1:0).join('')`), '011111');
});
test('4 Panzer zu zweit: Plätze 2–3 KI, Namen Computer 1–2', () => {
  G(`tankCount=4; newGame(false)`);
  eq(G(`players.map((p,i)=>isAI(i)?1:0).join('')`), '0011');
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Spieler 1|Spieler 2|Computer 1|Computer 2');
});
test('Startplätze 3–6: frei, verschieden, ≥ 2 Zellen auseinander', () => {
  for (const n of [3,4,5,6]) for (const m of ['maze','mirror','pillars','fort','rooms']) {
    G(`tankCount=${n}; mapKind='${m}'; newGame(true)`);
    const ps = G(`players.map(p=>[p.x,p.y,hitsWall(p.x,p.y,TR)])`);
    ok(ps.every(p => !p[2]), `${m}/${n}: Startplatz in Wand`);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
      ok(Math.hypot(ps[i][0]-ps[j][0], ps[i][1]-ps[j][1]) >= 2 * G('CS'), `${m}/${n}: Plätze ${i},${j} zu nah`);
  }
});
test('Theme-Wechsel mit 6 Panzern', () => {                       // Review Focus 1
  G(`tankCount=6; newGame(true); applyTheme('dark'); applyTheme('light')`);
  eq(new Set(G(`players.map(p=>p.def.color)`)).size, 6);
});
test('Farben: 6 verschiedene je Theme, keine gleich einer Power-up-Farbe', () => {
  for (const th of ['light','dark']) {
    const pc = G(`THEMES.${th}.p.map(x=>x[0])`), pu = G(`Object.values(THEMES.${th}.pups).map(x=>x[0])`);
    eq(new Set(pc).size, 6); ok(pc.every(c => !pu.includes(c)), th);
  }
});
test('Panzerzahl wechseln: 6 → 2 → 4', () => {                    // Review Focus 2
  for (const n of [6,2,4]) { G(`tankCount=${n}; newGame(true)`); sim(1);
    eq(G(`players.length`), n); eq(G(`aiCtl.length`), n); }
});
```

Erwartet: FAIL (`tankCount`/`isAI` unbekannt, nur 2 Plätze).

- [ ] **Step 3: Implementieren**
  - `PDEF` um 4 Einträge erweitern (nur `name`, `color`, `ink`, `rgb`; keine Tastenfelder); passende Paare in `THEMES.dark.p` (4 neue). Farbtöne: Builder-Wahl im Druckfarben-Stil, Test oben muss grün sein.
  - `mkPlayers()`: `tankCount` Plätze (online immer `tankCount` mit Platz 1 = Freund); `team = i`, `num = i + 1`; Namen nach Global Constraints.
  - `newGame(ai)`: `aiCtl = Array.from({ length: tankCount }, (_, i) => i === 0 || (i === 1 && (!vsAI || net)) ? null : aiNew(i, aiLevel))`.
  - `newRound()`: Startplätze aus `spawnCells(players.length)`; Winkel zeigt zur Feldmitte (bei 2: 0 / π wie heute).
  - `spawnCells(n)`: n = 2 → heutige Logik (`spawnCell` + Spiegelung); n ≥ 3 → feste Reihenfolge (0,0), (11,5), (11,0), (0,5), (5,0), (6,5); belegte Wandzellen durch die nächste freie Zelle ersetzen.
  - `getInput(i, dt)`: KI-Plätze über `aiCtl[i]`; Online-Host liest `net.remoteIn` für Platz 1 wie heute; `padFor(i)` nur für Plätze 0/1.

- [ ] **Step 4: Testseite neu laden.** Erwartet: „ALLE TESTS GRÜN“.

- [ ] **Step 5: Commit**

```bash
git add tests index.html
git commit -m "Panzerplätze 2–6: Teams, Namen, Startplätze, Farben, Testseite"
```

### Task 2: Treffer-Verursacher und Punkte je Modus

**Files:**
- Modify: `index.html` – `fire` (~Z. 729), `hit` (~Z. 766), `explodeMine` (~Z. 791), `detonateCluster` (~Z. 803), `updBullets` (Treffer-Aufrufe), `finishRound`/`checkWin` (~Z. 597–610), `respawn` (~Z. 611), `updMode` Hügel (~Z. 640), Verwirrung in `updTank` (~Z. 1224), Raketen-Lenkung in `updBullets` (~Z. 1278)
- Test: `tests/panzer.test.js`

**Interfaces:**
- Consumes: `enemies`, `nearestEnemy`, `tankCount`, `players[i].team` (Task 1)
- Produces: `hit(p, by = null)`; `function awardKill(victim, by)` (vergibt Punkte nach Modus und Panzerzahl); Geschosse/Minen tragen `owner` (Player) wie heute, Streubomben-Splitter erben `owner`.

- [ ] **Step 1: Tests schreiben**

```js
test('Klassisch 4 Panzer: Abschuss +1, Überlebender +1 Bonus, Selbsttreffer 0', () => {
  G(`modeKey='classic'; target=99; tankCount=4; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`hit(players[1], players[0]); hit(players[2], players[2]); hit(players[3], players[0])`); sim(3);
  eq(G(`players.map(p=>p.score).join(':')`), '3:0:0:0');
});
test('Klassisch 3 Panzer: letzte zwei sterben gleichzeitig', () => {   // Review Focus 4
  G(`modeKey='classic'; target=99; tankCount=3; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`hit(players[2], players[0]); hit(players[0], players[1]); hit(players[1], players[1])`); sim(1);
  eq(G(`lastRoundWinner`), 99);   // 99 = Unentschieden bei > 2 Panzern (bei 2 bleibt es 2)
  sim(2); eq(G(`players.map(p=>p.score).join(':')`), '1:1:0'); eq(G(`state`), 'play');
});
test('Jagd 3 Panzer: Verursacher +1, Selbsttreffer −1 (nicht unter 0), unbekannt 0', () => {
  G(`modeKey='hunt'; target=99; tankCount=3; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`hit(players[1], players[2])`); eq(G(`players[2].score`), 1);
  G(`players[0].score=0; players[0].protT=0; hit(players[0], players[0])`); eq(G(`players[0].score`), 0);
  G(`players[2].protT=0; hit(players[2], null)`); eq(G(`players.map(p=>p.score).join(':')`), '0:0:1');
});
test('Mine und Streubombe nennen den Leger/Werfer als Verursacher', () => {
  G(`modeKey='hunt'; target=99; tankCount=3; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`const m={x:players[1].x,y:players[1].y,owner:players[2],age:2,armed:true}; mines.push(m); explodeMine(m)`);
  eq(G(`players[2].score`), 1);
});
test('Verwirrung trifft alle anderen', () => {
  G(`modeKey='classic'; tankCount=4; newGame(true); freezeT=0; pups=[{x:players[0].x,y:players[0].y,type:'confuse',age:1,life:15}]`); sim(0.05);
  eq(G(`players.map(p=>p.confT>0?1:0).join('')`), '0111');
});
test('Rakete lenkt zum nächsten Gegner mit freier Sicht', () => {
  G(`modeKey='classic'; tankCount=3; newGame(true); freezeT=0; walls=walls.filter(w=>w.border); aiCtl=aiCtl.map(()=>null);
     Object.assign(players[0],{x:200,y:400}); Object.assign(players[1],{x:1100,y:150}); Object.assign(players[2],{x:500,y:400});
     players[0].a=-Math.PI/2; shotId++; spawnBullet(players[0], -Math.PI/2, 'r', 200, 360)`); sim(3);
  ok(!G(`players[2].alive`) && G(`players[1].alive`));
});
test('Hügel 3 Panzer: zwei in der Zone = umkämpft', () => {
  G(`modeKey='koth'; tankCount=3; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null);
     Object.assign(players[0],{x:ZONE.x,y:ZONE.y}); Object.assign(players[2],{x:ZONE.x+20,y:ZONE.y})`); sim(1);
  eq(G(`zoneOwner`), 99);   // 99 = umkämpft (heute 2; bei 2 Panzern bleibt 2)
});
```

Hinweis an den Builder: Die Sonderwerte „unentschieden“ und „umkämpft“ sind heute die Zahl `2` (= es gibt keinen Platz 2). Bei > 2 Panzern kollidiert das mit Platz 2; deshalb eine Konstante `const NOBODY_SPECIAL = 99` einführen und überall statt `2` verwenden (auch in `render`, `drawModeBack`, Schnappschuss). Die Tests oben prüfen 99; die Basistests aus Task 1 für 2 Panzer bleiben gültig, weil `render` nur die Bedeutung, nicht die Zahl zeigt.

- [ ] **Step 2: Testseite laden.** Erwartet: die neuen Tests FAIL.
- [ ] **Step 3: Implementieren** – `hit(p, by)`; alle Aufrufer geben den Verursacher mit (Kugel → `b.owner`, Laser → Schütze in `fire`, Mine → `m.owner`, Splitter → `owner` der Streubombe). `awardKill` nach Global Constraints; bei 2 Panzern exakt heutiges Verhalten. Klassisch/Chaos: Runde endet bei ≤ 1 lebendem Panzer; Bonus in `finishRound` nur ab 3 Panzern. `respawn`: Zelle weit weg vom nächsten lebenden Gegner, „eigene Hälfte“ nur bei 2 Panzern. Verwirrung: Schleife über `enemies(p)`. Raketen-Lenkung und `aiSense`-Raketenvorhersage: `nearestEnemy(b.owner, { sight: true })`.
- [ ] **Step 4: Testseite laden.** Erwartet: „ALLE TESTS GRÜN“ (inkl. Basistests aus Task 1).
- [ ] **Step 5: Commit** – `git commit -am "Treffer-Verursacher, Punkte für jeden gegen jeden"`

### Task 3: Zeitraffer, wenn nur noch Computer leben

**Files:**
- Modify: `index.html` – `update(dt)` (~Z. 1368), `render()` (Hinweis), `sfx` (Drosselung)

**Interfaces:**
- Consumes: `isAI(i)` (Task 1)
- Produces: `function timeScale() -> 1 | 3`; `update(dt)` ruft `simulate(dt)` so oft, wie `timeScale()` angibt.

- [ ] **Step 1: Tests schreiben**

```js
test('Zeitraffer: Mensch tot, ≥ 2 KI leben → ×3, sonst ×1', () => {
  G(`modeKey='classic'; tankCount=4; newGame(true); freezeT=0`);
  eq(G(`timeScale()`), 1);
  G(`hit(players[0], players[1])`); eq(G(`timeScale()`), 3);
  G(`modeKey='hunt'`); eq(G(`timeScale()`), 1);
});
test('Zeitraffer: update(1/60) simuliert dreimal', () => {
  G(`modeKey='classic'; target=99; tankCount=6; newGame(true); freezeT=0; hit(players[0], players[1])`);
  G(`window.__n=0; const s=simulate; simulate=(...a)=>{window.__n++; return s(...a)}; update(1/60); simulate=s`);
  eq(G(`window.__n`), 3);
});
```

- [ ] **Step 2: Testseite laden.** Erwartet: FAIL (`timeScale` unbekannt).
- [ ] **Step 3: Implementieren** – `timeScale()`: 3, wenn Modus Klassisch oder Chaos, `state === 'play'`, `endT <= 0`, kein Platz mit `!isAI(i)` lebt und ≥ 2 Panzer leben; sonst 1. `update(dt)` simuliert `timeScale()`-mal. Hinweis „Zeitraffer“ oben in der Mitte zeichnen, solange aktiv. Sounds während Zeitraffer: höchstens ein Abprall-/Schuss-Ton pro 0,1 s.
- [ ] **Step 4: Testseite laden.** Erwartet: grün.
- [ ] **Step 5: Commit** – `git commit -am "Zeitraffer, wenn nur noch Computer leben"`

### Task 4: KI wählt Ziele unter allen Gegnern

**Files:**
- Modify: `index.html` – KI-Block (`aiNew` ~Z. 1124, `aiThink` ~Z. 1138, `aiSense` ~Z. 964, `aiPickShot` ~Z. 939)

**Interfaces:**
- Consumes: `enemies`, `nearestEnemy` (Task 1)
- Produces: `function aiPickTarget(c, p) -> Player | null` (bewertet Sichtbarkeit, Abstand, Schild/Schutz; behält das bisherige Ziel `c.target`, solange ein anderes nicht um > 30 % besser ist); `aiThink` nutzt `c.target` statt `other(p)`.

- [ ] **Step 1: Tests schreiben**

```js
test('KI zielt nicht nur auf Menschen: 4 KI, 90 s, Abschüsse verteilt', () => {
  G(`modeKey='hunt'; target=999; tankCount=4; newGame(true); aiCtl=players.map((p,i)=>aiNew(i,1))`); sim(90);
  const s = G(`players.map(p=>p.score)`), sum = s.reduce((a,b)=>a+b,0);
  ok(sum >= 8, 'zu wenige Abschüsse: ' + s);
  ok(Math.max(...s) <= 0.6 * sum, 'ein Platz dominiert: ' + s);
});
test('KI-Rechenzeit mit 5 KI < 2 ms pro Frame', () => {
  G(`modeKey='hunt'; target=999; tankCount=6; newGame(true)`); sim(2);
  const t0 = performance.now(); sim(10); const ms = (performance.now() - t0) / 600;
  ok(ms < 2, ms.toFixed(2) + ' ms');
});
test('2 Panzer: KI-Stärke unverändert (Schwer gegen Leicht gewinnt klar)', () => {
  G(`modeKey='hunt'; target=999; tankCount=2; newGame(true); aiCtl=[aiNew(0,2), aiNew(1,0)]`); sim(120);
  const [a, b] = G(`players.map(p=>p.score)`); ok(a > b * 1.5, a + ':' + b);
});
```

- [ ] **Step 2: Testseite laden.** Erwartet: FAIL beim Verteilungstest (KI kennt nur `other(p)`).
- [ ] **Step 3: Implementieren** – `aiPickTarget` 10-mal pro Sekunde in `aiSense`; Ausweichen und Minen-Meiden prüfen alle fremden Geschosse/Minen (heute schon alle Geschosse – mit `b.owner !== p`-Stellen gegenprüfen); jede KI hat eigenen Zustand in `aiCtl[i]`.
- [ ] **Step 4: Testseite laden.** Erwartet: grün.
- [ ] **Step 5: Commit** – `git commit -am "KI: Zielwahl unter allen Gegnern"`

### Task 5: Anzeige für viele Panzer

**Files:**
- Modify: `index.html` – `tankBody` (~Z. 1415), `drawHud` (~Z. 1622), `render` (Rundensieger, Endbildschirm ~Z. 1981–2050), `ambient` (Feuerwerk ~Z. 2296)

**Interfaces:**
- Consumes: `p.num`, `players[i].def` (Task 1), `NOBODY_SPECIAL` (Task 2)
- Produces: `function drawHudMulti()` (nur bei `players.length > 2`; `drawHud` bleibt für 2 Panzer unverändert).

- [ ] **Step 1: Tests schreiben**

```js
test('Anzeige zeichnet 2, 4, 6 Panzer ohne Fehler, auch Endbildschirm', () => {
  for (const n of [2,4,6]) {
    G(`tankCount=${n}; newGame(true); render()`);
    G(`players[0].score=target; state='over'; winner=0; render()`);
  }
  ok(true);
});
test('Endbildschirm nutzt players[].def (Name „Computer 3“)', () => {
  G(`tankCount=5; newGame(true); winner=3; state='over'`);
  eq(G(`players[winner].def.name`), 'Computer 3');
});
```

- [ ] **Step 2: Testseite laden.** Erwartet: FAIL (Endbildschirm liest `players[0..1]` bzw. `PDEF[winner]`).
- [ ] **Step 3: Implementieren** – `tankBody`: Nummer `p.num` gut lesbar auf dem Turm, nur bei > 2 Panzern. `drawHudMulti`: eine Zeile pro Panzer am oberen Rand (Farbfleck, Nummer, Name, Punkte als Kreise bis Ziel 10, darüber als Zahl, Spezialwaffen-Symbol, „zurück in … s“), lesbar bei 6 Panzern in 1280 px Breite. Endbildschirm: Rangliste nach Punkten statt „x : y“. Rundensieger, Siegername und Feuerwerk über `players[i].def`; „Unentschieden“ bei `NOBODY_SPECIAL`.
- [ ] **Step 4: Testseite laden, zusätzlich Bildschirmfoto bei 6 Panzern im Spiel und am Ende ansehen.** Erwartet: grün; Namen, Nummern, Punkte lesbar.
- [ ] **Step 5: Commit** – `git commit -am "Anzeige und Endbildschirm für bis zu 6 Panzer"`

### Task 6: Menü-Einstellung „Panzer“ und Fahnenraub-Regel

**Files:**
- Modify: `index.html` – `drawTitle` (Einstellungszeile ~Z. 1896–1899), `handleMeta` Titel-Zweig (~Z. 2057–2083), `cycleMode`

**Interfaces:**
- Consumes: `tankCount`, `MAX_TANKS` (Task 1)
- Produces: Klickcodes `TankNext`, `TankPrev`; `function setTanks(n)` (klemmt auf 2–6; bei `modeKey === 'ctf'` immer 2).

- [ ] **Step 1: Tests schreiben**

```js
test('TankNext/TankPrev blättern 2–6 und klemmen', () => {
  G(`state='title'; modeKey='classic'; tankCount=2`);
  for (let k = 0; k < 6; k++) G(`pressed.add('TankNext'); handleMeta(); pressed.clear()`);
  eq(G(`tankCount`), 6);
  G(`pressed.add('TankPrev'); handleMeta(); pressed.clear()`); eq(G(`tankCount`), 5);
});
test('Fahnenraub nie mit > 2 Panzern', () => {               // Review Focus 5
  G(`state='title'; tankCount=5; modeKey='hunt'`);
  for (let k = 0; k < 5; k++) { G(`pressed.add('ModeNext'); handleMeta(); pressed.clear()`);
    if (G(`modeKey`) === 'ctf') eq(G(`tankCount`), 2); }
  G(`modeKey='ctf'; pressed.add('TankNext'); handleMeta(); pressed.clear()`); eq(G(`tankCount`), 2);
  G(`modeKey='ctf'; tankCount=4; newGame(false)`); eq(G(`players.length`), 2);
});
```

- [ ] **Step 2: Testseite laden.** Erwartet: FAIL.
- [ ] **Step 3: Implementieren** – Neue Randnotiz „Panzer: n“ mit `noteSetting(..., 'TankPrev', 'TankNext')` in der Einstellungszeile; Abstände so, dass die Zeile bei „Fahnenraub“/„Säulenhalle“ nicht über 1280 px läuft. `newGame` erzwingt bei Fahnenraub `tankCount = 2`.
- [ ] **Step 4: Testseite laden + Bildschirmfoto Titel.** Erwartet: grün, Zeile passt.
- [ ] **Step 5: Commit** – `git commit -am "Menü: Panzeranzahl, Fahnenraub nur zu zweit"`

### Task 7: Online mit bis zu 6 Panzern

**Files:**
- Modify: `index.html` – `sendSnap` (~Z. 2214), `applySnap` (~Z. 2230), Freund-Beitritt (`joinGame`, `mkPlayers`-Aufruf)

**Interfaces:**
- Consumes: `tankCount`, `isAI`, Namen/Teams (Task 1), `NOBODY_SPECIAL` (Task 2)
- Produces: Schnappschuss-Felder `n` (Platzanzahl) und `ai` (String aus `0`/`1` je Platz); `applySnap` baut `players` neu auf, wenn `n` oder `ai` vom Stand abweicht; alle Indizes in `B`, `M`, `F`, Schützen werden auf `0 … n − 1` geprüft (statt `? 1 : 0`).

- [ ] **Step 1: Tests schreiben** (Schnappschuss-Rundreise in einer Seite, wie bei früheren Tests: `netSend` abfangen, `net` umschalten)

```js
test('Schnappschuss mit 6 Panzern: Freund baut 6 Plätze auf', () => {     // Review Focus 3
  G(`tankCount=6; newGame(true); freezeT=0`); sim(1);
  G(`window.__cap=null; const s=netSend; netSend=m=>{window.__cap=m}; const n0=net;
     net={role:'host',connected:true,conn:{}}; sendSnap();
     net={role:'client',connected:true,conn:{},gotSnap:false}; players=players.slice(0,2);
     applySnap(window.__cap); netSend=s; net=n0`);
  eq(G(`players.length`), 6);
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Spieler 1|Spieler 2|Computer 1|Computer 2|Computer 3|Computer 4');
});
test('Schnappschuss: Kugel von Platz 5 behält Besitzer', () => {
  G(`tankCount=6; newGame(true); freezeT=0; shotId++; spawnBullet(players[5], 0, 'n', 640, 400)`);
  G(`const s=netSend; netSend=m=>{window.__cap=m}; const n0=net; net={role:'host',connected:true,conn:{}}; sendSnap();
     net={role:'client',connected:true,conn:{},gotSnap:false}; applySnap(window.__cap); netSend=s; net=n0`);
  eq(G(`bullets.at(-1).owner.i`), 5);
});
```

Hinweis an den Builder: Online heißt Platz 1 „Spieler 2“ (Freund), die KI-Plätze beginnen bei Platz 2 – daher „Computer 1–4“ im ersten Test.

- [ ] **Step 2: Testseite laden.** Erwartet: FAIL.
- [ ] **Step 3: Implementieren** – siehe Interfaces. Datenmenge mit 6 Panzern einmal messen (`JSON.stringify(m).length`), Ziel < 6 KB pro Schnappschuss.
- [ ] **Step 4: Testseite laden + echter Online-Test mit zwei Tabs** (Gastgeber 6 Panzer Jagd, Freund per `?join=CODE`, beide Tabs per `setInterval(()=>step(performance.now(), true), 16)` antreiben). Erwartet: Freund sieht 6 Panzer, steuert Platz 1, keine Konsolenfehler.
- [ ] **Step 5: Commit** – `git commit -am "Online: Schnappschuss für bis zu 6 Panzer"`

### Task 8: Abschluss, Zusammenführen, Abstimmung

**Files:**
- Modify: `README.md` (eine Zeile: Panzeranzahl 2–6 im Menü)

- [ ] **Step 1:** Komplette Testseite grün; zusätzlich alle 25 Modus/Karten-Kombinationen mit 6 KI je 30 s ohne Fehler (Test „Dauerlauf“ in `panzer.test.js`).
- [ ] **Step 2:** Sitzungen „UI überarbeiten“ und „Game AI für Panzer“ per Nachricht bitten, während des Zusammenführens nichts zu pushen.
- [ ] **Step 3:** `git fetch origin && git rebase origin/main`; Konflikte lösen; Testseite erneut grün.
- [ ] **Step 4:** Beide Sitzungen über die neuen Begriffe informieren (`players` bis 6, `team`, `num`, `enemies`, `nearestEnemy`, `hit(p, by)`, `NOBODY_SPECIAL`, `aiPickTarget`, Klickcodes `TankNext/TankPrev`).
- [ ] **Step 5:** Robin fragen, ob live gestellt werden soll; erst nach „Ja“ `git push origin feature/mehr-panzer:main`.
