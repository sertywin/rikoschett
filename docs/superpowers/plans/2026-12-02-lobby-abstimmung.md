# Lobby mit Abstimmung – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel:** Zwei Freunde verbinden sich im Startmenü über Code/Link, stimmen geheim auf den Spielkarten ab, bei Gleichstand entscheidet der Zufall, dann starten beide im Gewinnerspiel.

**Architektur:** Alles in `spiele.html` (eine Datei, kein Build, wie das ganze Repo). PeerJS-Verbindung nur für die Lobby; der Gastgeber entscheidet und schickt Zustand, Ergebnis und den neuen Spielcode. Die Übergabe ins Spiel nutzt das vorhandene `?host=CODE` / `?join=CODE` (mit 5 Minuten Geduld im Spiel).

**Tech:** HTML/CSS/JS ohne Build, PeerJS 1.5.4 (CDN wie in `index.html`), Tests per Node 24 + Edge headless über CDP.

**Spec:** `docs/superpowers/specs/2026-12-02-lobby-abstimmung-design.md`

## Globale Vorgaben

- PeerJS-Präfix: `spiele-lobby-v1-`; Code 5 Zeichen aus `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- Lobby-Link: `…/rikoschett/spiele.html?lobby=CODE`. Auf `*.github.io` relativ, sonst `https://sertywin.github.io/rikoschett/spiele.html?lobby=CODE`.
- Spiel-Übergabe: Gastgeber `?host=SPIELCODE`, Freund `?join=SPIELCODE`. Der Gastgeber wechselt etwa 600 ms nach `go`.
- Genau 2 Personen. Ein Dritter sieht „Lobby ist voll“.
- `GAMES[g].online`: formklau `true`, rikoschett `true`, groessen `false`. Eine Karte mit `false` ist im Lobby-Modus nicht wählbar und trägt den Hinweis „Online kommt bald“.
- Texte auf Deutsch, Stil des Startmenüs: Papier/Tinte, Spieler 1 `--p1`, Spieler 2 `--p2`, Tafel im Dunkelmodus.
- Reduced Motion: keine Animation, Ergebnis sofort.

## Prüfschwerpunkte

1. Ein Freund öffnet den Link, bevor die Lobby des Gastgebers bereit ist. Er wartet bis zu 5 Minuten und tritt dann bei (Test in Task 1).
2. Ein Freund stimmt um, nachdem der Gastgeber schon abgestimmt hat. Das wird abgelehnt, die Stimme bleibt (Test in Task 2).
3. Der Freund versucht, die Stimme des Gastgebers vor dem Aufdecken zu sehen. Der Zustand, der an ihn geht, enthält keine Stimmen (Test in Task 2).
4. Bei Gleichstand sehen beide dasselbe Ergebnis und landen im selben Spiel mit demselben Code (Test in Task 3).
5. Einer schließt den Tab mitten in der Lobby. Der andere sieht „Dein Freund hat die Lobby verlassen“ und ist wieder im Startzustand (Test in Task 1).

---

### Task 1: Verbindung und Lobby-Kasten

**Dateien:**
- Ändern: `spiele.html` (Abschnitt `<section class="invite">`, CSS dazu, JS-Block „Online“, `<script src>` von PeerJS in den `<head>`)
- Test: `tests/lobby-e2e.mjs` (neu, Node + Edge CDP, Muster wie die bisherigen Scratchpad-Skripte)

**Schnittstellen:**
- Erzeugt: `lobby` (Objekt oder `null`): `{ role: 'host'|'guest', code, peer, conn, connected, votes: { host: g|null, guest: g|null }, locked: false }`
- Erzeugt: `openLobby()`, `joinLobby(code, patient=false)`, `leaveLobby(msg='')`, `lobbySend(m)`, `setLobbyView(view)` mit `view` aus `'start'|'wait'|'vote'|'result'`
- Erzeugt: `document.body.classList` `lobby-on`, solange die Lobby verbunden ist (Task 2 hängt den Abstimmungsmodus daran)

- [ ] **Schritt 1: Test schreiben.** `tests/lobby-e2e.mjs` startet Edge headless mit 2 Tabs auf die per Argument übergebene Basis-URL. Es prüft:
  - `verbindet per Link`: Tab A `openLobby()`, Tab B öffnet `?lobby=CODE`. Danach ist in beiden Tabs `lobby.connected === true` und `body.lobby-on` gesetzt.
  - `Link vor dem Gastgeber`: Tab B öffnet `?lobby=CODE` 6 s bevor Tab A `openLobby(CODE)` aufruft. Trotzdem sind beide innerhalb von 20 s verbunden.
  - `voll`: ein dritter Tab mit `?lobby=CODE` zeigt im Status „Lobby ist voll“, und `lobby` ist dort `null`.
  - `Abbruch`: Tab B wird geschlossen. In Tab A zeigt der Status nach höchstens 5 s „Dein Freund hat die Lobby verlassen“, und die Ansicht ist `start`.
- [ ] **Schritt 2: Test ausführen**, er schlägt fehl (`openLobby is not defined`).
  `node tests/lobby-e2e.mjs "file:///D:/%23Claude.Code.Projekte/Rikoschett/spiele.html"`
- [ ] **Schritt 3: Umsetzen.**
  - Kasten mit vier Ansichten:
    - `start`: „Lobby erstellen“ sowie das Codefeld mit „Beitreten“.
    - `wait`: Code, Link, „Link kopieren“, „Teilen“, Status „Warte auf deinen Freund…“.
    - `vote`: „Verbunden – stimmt ab“, der Stimmstatus beider und „Lobby verlassen“.
    - `result`: der Ergebnistext.
  - Die alte Spielauswahl (`.pick`) und `btnGo` entfallen.
  - `openLobby(fixed)` übernimmt `fixed` wie `hostGame(fixed)` in den Spielen; die Neuvergabe bei `unavailable-id` ebenfalls.
  - `joinLobby(code, true)` wiederholt es bei `peer-unavailable` bis 5 Minuten lang, wie `joinGame(patient)` in `index.html`.
  - Der Gastgeber nimmt genau eine Verbindung an. Weitere bekommen `{t:'full'}` und werden geschlossen.
  - Seitenparameter `?lobby=CODE`: per `history.replaceState` entfernen, dann `joinLobby(code, true)`.
  - Sobald beide verbunden sind: zu den Karten scrollen (`.desk.scrollIntoView({ behavior: 'smooth', block: 'start' })`, bei Reduced Motion ohne `smooth`).
  - Schließen/Verlassen: `{t:'bye'}` senden. Beim Empfang oder bei `close`: `leaveLobby('Dein Freund hat die Lobby verlassen')`.
- [ ] **Schritt 4: Test ausführen**, alle 4 Fälle ok.
- [ ] **Schritt 5: Commit.** `git add spiele.html tests/lobby-e2e.mjs` mit der Meldung „Lobby: verbinden per Code/Link“.

### Task 2: Geheime Abstimmung auf den Karten

**Dateien:**
- Ändern: `spiele.html` (Klick/Taste auf Karten, Stempel-CSS, `GAMES.online`, Lobby-Nachrichten)
- Test: `tests/lobby-e2e.mjs` (Fälle ergänzen)

**Schnittstellen:**
- Benutzt: `lobby`, `lobbySend`, `body.lobby-on` aus Task 1
- Erzeugt: `castVote(g)` (eigene Stimme setzen oder umstimmen), `applyState({ host, guest, locked })` beim Freund mit Booleans, ob abgestimmt wurde, `onBothVoted()` beim Gastgeber (Übergang zu Task 3)

- [ ] **Schritt 1: Testfälle ergänzen.**
  - `Klick stimmt ab`: Mit `lobby-on` öffnet ein Klick auf die Formklau-Karte keine neue Seite (`location.pathname` bleibt gleich). Danach ist `lobby.votes[meineRolle] === 'formklau'`.
  - `Taste stimmt ab`: Mit `lobby-on` setzt die Taste `R` die Stimme auf `rikoschett`.
  - `geheim`: Hat nur der Gastgeber abgestimmt, enthält beim Freund keine empfangene Nachricht ein Spiel. Dafür werden alle `data` mitgeschrieben und gegen `/formklau|rikoschett|groessen/` geprüft. Das ist erst nach `locked` erlaubt.
  - `Umstimmen gesperrt`: Erst stimmt der Gastgeber ab, dann der Freund. Danach `castVote('formklau')` beim Freund. Ergebnis: `lobby.locked === true`, die Stimme ist unverändert.
  - `nicht online`: Mit `lobby-on` ändert ein Klick auf die Größen-Karte die Stimme nicht, und die Karte trägt den sichtbaren Hinweis „Online kommt bald“.
- [ ] **Schritt 2: Test ausführen**, er schlägt fehl.
- [ ] **Schritt 3: Umsetzen.**
  - Im Lobby-Modus fangen die Klick- und Tasten-Handler der Karten (`a.sheet`) ab und rufen `castVote`.
  - Die eigene Stimme zeigt sich als Stempel „Deine Stimme“ auf der Karte, in der Farbe der eigenen Rolle (Gastgeber `--p1`, Freund `--p2`).
  - Der Freund schickt `{t:'vote', g}`. Der Gastgeber speichert die Stimme und schickt `{t:'state', host:bool, guest:bool, locked}`.
  - Umstimmen nur, solange der andere noch `null` ist. Wenn beide gesetzt sind, gilt `locked = true` und `onBothVoted()` läuft.
  - Status zum anderen: „Dein Freund hat abgestimmt“ oder „Dein Freund überlegt noch“.
- [ ] **Schritt 4: Test ausführen**, alle Fälle ok.
- [ ] **Schritt 5: Commit** mit „Lobby: geheime Abstimmung auf den Karten“.

### Task 3: Ergebnis, Zufall und gemeinsamer Start

**Dateien:**
- Ändern: `spiele.html` (Ergebnislogik, Animation, Übergabe)
- Test: `tests/lobby-e2e.mjs` (Fälle ergänzen)

**Schnittstellen:**
- Benutzt: `onBothVoted()`, `lobby.votes` aus Task 2. `playUrl(g, q)` existiert bereits in `spiele.html`.
- Erzeugt: `decideResult(votes: [string, string], rnd: () => number) -> { win: string, path: string[] }`. Bei gleichen Stimmen gilt `path = [win]`. Sonst wechselt `path` zwischen beiden Spielen, ist 7 oder 8 Einträge lang (passend, damit es auf `win` endet) und hat `win` als letzten Eintrag.
- Erzeugt: `showResult({ votes, win, path })`. Deckt beide Stempel auf, lässt die Markierung über `path` laufen (alle 250 ms ein Schritt, bei Reduced Motion sofort das Ende) und zeigt „<Spielname> startet…“.

- [ ] **Schritt 1: Testfälle ergänzen.**
  - `decideResult gleich`: `decideResult(['formklau','formklau'], () => 0.9)` ergibt `{ win: 'formklau', path: ['formklau'] }`.
  - `decideResult Zufall`: Für `rnd` = `() => 0.1` und `() => 0.9` gilt jeweils: `win` ist eines der beiden Spiele, `path.at(-1) === win`, zwei benachbarte Einträge sind nie gleich, und `path.length` liegt zwischen 7 und 8. Über die zwei `rnd`-Werte kommen beide Gewinner einmal vor.
  - `gleiches Ziel`: Beide stimmen verschieden ab. Danach landen beide Tabs innerhalb von 10 s im selben Spielpfad. Der Gastgeber hat `net.role === 'host'`, der Freund `net.role === 'client'`, und `net.code` ist bei beiden gleich. Nach höchstens 20 s ist bei beiden `net.connected === true`.
- [ ] **Schritt 2: Test ausführen**, er schlägt fehl.
- [ ] **Schritt 3: Umsetzen.**
  - Der Gastgeber würfelt mit `() => crypto.getRandomValues(new Uint32Array(1))[0] / 2**32` und sendet `{t:'result', votes, win, path}`.
  - Beide rufen `showResult`.
  - Nach der Animation erzeugt der Gastgeber einen neuen Spielcode, sendet `{t:'go', g: win, code}` und wechselt nach 600 ms zu `playUrl(win, 'host=' + code)`.
  - Der Freund wechselt beim Empfang von `go` sofort zu `playUrl(g, 'join=' + code)`.
- [ ] **Schritt 4: Test ausführen**, alle Fälle aus Task 1 bis 3 ok.
- [ ] **Schritt 5: Bilder prüfen.** Screenshots von Ansicht `vote` und `result` hell, dunkel und bei 600×1000 ansehen: Stempel lesbar, nichts überlappt.
- [ ] **Schritt 6: Commit** mit „Lobby: Ergebnis, Zufall bei Gleichstand, gemeinsamer Start“.

### Task 4: Live-Prüfung

- [ ] **Schritt 1:** Nach Robins OK pushen.
- [ ] **Schritt 2:** Warten, bis der Pages-Build fertig ist (`gh api repos/sertywin/rikoschett/pages/builds/latest`).
- [ ] **Schritt 3:** Den Test gegen die Live-Seite laufen lassen: `node tests/lobby-e2e.mjs "https://sertywin.github.io/rikoschett/spiele.html"`. Alle Fälle ok.
