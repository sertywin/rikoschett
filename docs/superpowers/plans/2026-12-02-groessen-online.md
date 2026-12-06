# Größen schätzen online – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel:** „Größen schätzen“ zu zweit online: gleichzeitig und geheim schätzen, gemeinsame Auflösung, per Code/Link im Spiel und über die Lobby.

**Architektur:** Alles in `groessen.html`. Der Gastgeber entscheidet: Er verteilt die Runden und deckt auf. Dazu kommt eine Zeile in `spiele.html` (`groessen.online = true`).

**Tech:** HTML/JS ohne Build, PeerJS 1.5.4. Tests mit Node 24 und Edge headless über CDP, nach dem Muster von `tests/lobby-e2e.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-02-groessen-online-design.md`

## Globale Vorgaben

- Präfix `groessen-v1-`, Code 5 Zeichen aus `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- `?host=CODE` übernimmt genau diesen Code. Ist er belegt, wird ein neuer vergeben. `?join=CODE` wartet bis zu 5 Minuten, wiederholt sich alle 2,5 s und bricht einen einzelnen Versuch nach 8 s ab.
- Über die Leitung gehen keine Pixel. Erlaubt sind nur Namen, `pr`, `sf` und `q = k / kTrue`.
- Texte: „Online“, „Spiel erstellen“, „Code eingeben“, „Warte auf deinen Freund…“, „Dein Freund hat das Spiel verlassen.“, „Du“, „Dein Freund“.
- Farben: Gastgeber `--p1`, Freund `--p2`.

## Prüfschwerpunkte

1. Der Freund öffnet den Link vor dem Gastgeber. Er wartet und beide spielen (Test in Task 1).
2. Ein schmaler und ein breiter Bildschirm (`fitStage` 460 gegenüber 800). Beide bekommen dieselben Punkte (Test in Task 2).
3. Der Freund legt zuerst fest. Er sieht die Schätzung des Gastgebers nicht, bevor dieser festgelegt hat. Auch auf der Leitung geht sie erst danach raus (Test in Task 2).
4. Einer drückt „Weiter“, der andere noch nicht. Die nächste Runde startet erst, wenn beide gedrückt haben (Test in Task 2).
5. Ein Tab schließt mitten im Spiel. Der andere sieht die Meldung und ist am Start (Test in Task 1).

---

### Task 1: Verbindung und Start im Online-Modus

**Dateien:** `groessen.html` (Modus „Online“, Online-Kasten, PeerJS im `<head>`, Verbindungscode), neu `tests/groessen-e2e.mjs`

**Schnittstellen:**
- Erzeugt `net` (`null` oder `{ role: 'host'|'guest', code, peer, conn, connected, me: 0|1 }`, wobei `me` beim Gastgeber 0 und beim Freund 1 ist).
- Erzeugt die Funktionen `hostOnline(fixed)`, `joinOnline(code, patient)`, `leaveOnline(msg)` und `netSend(m)`.
- Erzeugt `startOnlineGame(deck, params)`, das beide Seiten aufrufen. `mode` ist danach `'online'`.

- [ ] **Schritt 1: Test schreiben.** `tests/groessen-e2e.mjs` mit diesen Fällen:
  - `per Link verbunden`: Gastgeber `?host=CODE`, Freund `?join=CODE`. Danach ist bei beiden `#play` sichtbar, `mode === 'online'` und `#task` ist auf beiden Geräten gleich.
  - `Freund vor dem Gastgeber`: Der Freund öffnet `?join=` 6 s früher. Die Verbindung steht trotzdem innerhalb von 20 s.
  - `Abbruch`: Der Freund schließt den Tab. Der Gastgeber zeigt innerhalb von 5 s `#start` und die Meldung „Dein Freund hat das Spiel verlassen.“.
  - `im Spiel erstellen`: Am Start den Modus `3` wählen, dann „Spiel erstellen“. Ein Code und ein Link mit `groessen.html?join=` erscheinen.
- [ ] **Schritt 2:** Test laufen lassen, er muss fehlschlagen.
- [ ] **Schritt 3: Umsetzen.**
  - Online-Kasten am Start: „Spiel erstellen“, Codefeld mit „Beitreten“, Warteansicht mit Code und Link, „Abbrechen“.
  - Der Gastgeber legt beim Verbinden `deck` (`buildDeck()` als Namenspaare) und `params` (8× `{pr: rand(0.72, 1), sf: Zufall 0.4–0.7 oder 1.35–1.7}`) fest, schickt `start` und startet selbst.
  - `startRound` nimmt im Online-Modus `pr` und `sf` aus `params[round]` statt `rand`.
  - Beim Verlassen der Seite (`pagehide`) geht `bye` raus.
- [ ] **Schritt 4:** Test laufen lassen, er muss grün sein.
- [ ] **Schritt 5:** Commit „Größen online: verbinden und gemeinsam starten“.

### Task 2: Geheim schätzen, gemeinsam aufdecken, zusammen weiter

**Dateien:** `groessen.html`, `tests/groessen-e2e.mjs`

**Schnittstellen:**
- Benutzt `net`, `netSend` und `startOnlineGame` aus Task 1.
- Erzeugt `onlineLock()` (statt `lockIn` im Online-Modus), `onlineReveal(r, q)` und `onlineReady()`.

- [ ] **Schritt 1: Testfälle ergänzen.**
  - `geheim`: Der Freund legt zuerst fest. Bis der Gastgeber festlegt, enthält keine Nachricht an den Freund `reveal`, und `#revealUi` bleibt beim Freund verborgen.
  - `gleiche Punkte`: Der Freund läuft bei 500×900, der Gastgeber bei 1280×900. Beide legen fest. `#lines` ist danach bei beiden textgleich, mit beiden Namen in eigener Sicht.
  - `zusammen weiter`: Nur der Gastgeber drückt „Weiter“. Nach 1,5 s ist bei beiden noch `round === 0`, und der Gastgeber zeigt „Warte auf deinen Freund…“. Drückt der Freund danach auch, gilt bei beiden `round === 1`.
  - `ganzes Spiel`: 8 Runden durchspielen. Danach zeigen beide `#end`, die Summen (`totals`) sind gleich, und `#final` nennt den Sieger aus eigener Sicht.
- [ ] **Schritt 2:** Test laufen lassen, die neuen Fälle müssen fehlschlagen.
- [ ] **Schritt 3: Umsetzen.**
  - `lock {r, q}` geht an den Gastgeber. Der Gastgeber schickt `reveal {r, q}`, sobald beide festgelegt haben.
  - Die Auflösung zeigt beide Schätzungen umgerechnet auf den eigenen Maßstab.
  - `ready` funktioniert wie ein Handschlag. `again` für „Nochmal“: Der Gastgeber mischt neu und schickt `start`.
  - Kopfzeile: `Du: X · Dein Freund: Y`.
- [ ] **Schritt 4:** Den ganzen Test laufen lassen, alles muss grün sein.
- [ ] **Schritt 5:** Commit „Größen online: geheim schätzen, gemeinsam aufdecken“.

### Task 3: In der Lobby wählbar

**Dateien:** `spiele.html` (`groessen.online = true`), `tests/lobby-e2e.mjs`

- [ ] **Schritt 1: Test anpassen.** Der Fall `nicht online` wird zu `Größen wählbar`: Mit `lobby-on` setzt ein Klick auf die Größen-Karte die Stimme auf `'groessen'`. Neuer Fall `Lobby startet Größen`: Beide stimmen für `groessen`. Danach sind beide in `groessen.html` mit `mode === 'online'` und verbunden.
- [ ] **Schritt 2:** Test laufen lassen, er muss fehlschlagen.
- [ ] **Schritt 3:** In `spiele.html` `online: true` setzen.
- [ ] **Schritt 4:** `tests/lobby-e2e.mjs`, `tests/groessen-e2e.mjs` und `tests/run.html` laufen lassen, alles muss grün sein.
- [ ] **Schritt 5:** Commit „Startmenü: Größen schätzen in der Lobby wählbar“.
