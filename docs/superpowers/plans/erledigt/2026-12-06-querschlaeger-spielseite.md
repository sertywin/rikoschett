# Querschläger: Spielseite – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Querschläger spielbar machen: Seite `querschlaeger.html` im Spielblock-Look, allein gegen Bots, an einem Gerät, online über die Lobby, mit Profil und Abend-Wertung; Startmenü-Karte nur in der Demo.

**Architecture:** Eine Seite mit eingebettetem CSS/JS wie `groessen.html`. Die Regeln kommen ausschließlich aus `querschlaeger-regeln.js` (`globalThis.Querschlaeger`). Eine Ablaufsteuerung („Tisch“ `T`) sammelt je Phase die Entscheidungen aller Plätze, lässt Bots entscheiden, ruft die Kernfunktion auf und spielt die Ereignisse ab. Online rechnet nur der Gastgeber; Gäste bekommen `Querschlaeger.sicht(z)` und schicken Entscheidungen.

**Tech Stack:** Vanilla HTML/CSS/JS, PeerJS 1.5.4 (CDN wie in `groessen.html`), `profil.js`, Browser-Testrahmen `tests/harness.js` + `tests/seite.html`, E2E mit Edge headless nach Muster `tests/groessen-e2e.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-06-querschlaeger-spielseite-design.md`

**Branch:** Vor Task 1 `git switch -c querschlaeger-spielseite` (von `main`).

**Testserver:** `preview_start` mit Name `rikoschett` (Port 8766, dient den Repo-Ordner). Seitentests: `node tests/einheit.mjs "http://localhost:8766/tests/seite.html?t=querschlaeger"` → erwartet `ALLE TESTS GRÜN`. Regeltests: `node --test tests/querschlaeger-regeln.test.mjs` → `fail 0`.

## Global Constraints

- Regeln nie in der Seite nachrechnen: nur `Querschlaeger.neuesSpiel/setzen/ziehen/sabotage/abrechnen/erlaubteZiele/trifft/niedrigste/wert/sicht/sieger/BOTS` benutzen. `querschlaeger-regeln.js` bleibt unverändert, außer ein Task sagt es ausdrücklich.
- Gemeinsamer Stil wie `groessen.html`: Schriften Mali / Permanent Marker / Caveat Brush / JetBrains Mono, Farbvariablen, Hell/Dunkel über `spiele-theme`, runder Knopf oben rechts, „‹ Alle Spiele“ → `spiele.html`.
- Spielblock: **liniertes Papier**, gedruckte Kopfzeile „QUERSCHLÄGER · Runde n/10“, roter Randstrich links; **kein Karopapier**.
- Zeitlimit **nur online**: 20 000 ms für Setzen, jede Ziehrunde, Sabotage. Ablauf: Setzen = letzter Einsatz (Runde 1: 10), Ziehen = Stehen, Sabotage = Passen.
- Namen: allein „Du“; an einem Gerät Platz 0 = Profilname (ohne Profil „Spieler 1“), dann „Spieler 2…4“; Bots „Bot 1…“, online übernommener Platz: Name + „ (Bot)“.
- Partie endet nach 10 Runden, wenn nur einer Chips hat (Kern) **oder sobald kein Mensch mehr Chips hat** (Seite). Sieger = `Querschlaeger.sieger(z)`.
- Abend-Wertung nur Gastgeber, nur `Profil.ausLobby(code)`, Spielname `'querschlaeger'`; Bot- und übernommene Plätze zählen niemandem; Gleichstand mehrere Sieger; vorzeitiges Ende einmal `'–'`.
- Ohne Demo bleibt `spiele.html` für Nutzer unverändert.
- Texte deutsch, Tasten wie in der Spec (Setzen `1`–`5`/`Enter`, `K`/`S`, Ziel `1`–`3`/`Enter`/`P`, Ende `Enter`/`L`; Startmenü `Q`).

## Review Focus

1. **Gast verlässt das Spiel mitten in der Sabotagewahl:** ein einfacher Bot übernimmt sofort, wählt für den Platz, die Runde läuft weiter (Test in Task 3).
2. **Verspätete Wahl** (Nachricht mit alter Runde/Phase, z. B. nach Zeitablauf): wird ignoriert, ändert nichts (Test in Task 3).
3. **Doppelklick / Umentscheiden** vor dem Auflösen: die letzte Wahl zählt; nach dem Auflösen wird nichts mehr angenommen (Test in Task 1).
4. **Uhr des Gasts** läuft mit der *Restzeit* vom Gastgeber, nicht mit dessen Uhrzeit (verschiedene Rechneruhren) (Test in Task 3).
5. **Weitergeben an einem Gerät:** zwischen zwei Menschen ist nichts von der vorigen Wahl zu sehen (Test in Task 2).

---

### Task 1: Seite, Spielblock und „Allein gegen Bots“

**Files:**
- Create: `querschlaeger.html`
- Create: `tests/querschlaeger.test.js`
- Modify: `tests/seite.html` (Eintrag `querschlaeger: '../querschlaeger.html?demo'` in `SEITEN`)
- Add: Spec und dieser Plan (im ersten Commit)

**Interfaces (globale Namen in `querschlaeger.html`, für Tests per `G(...)` erreichbar):**
- `const Q = globalThis.Querschlaeger`, `const PF = window.Profil || null`, `let DEMO` (aus `?demo`).
- `let TEMPO = 1` – Faktor für alle Animationsdauern; bei `0` läuft alles sofort und synchron.
- `let T = null` – Tisch: `{ modus: 'allein'|'geraet'|'online', plaetze: [{ name, farbe, art: 'du'|'mensch'|'bot'|'gast', bot: 'einfach'|'schwer'|null, id: string|null }], ich: number|null, z, s, wahl: any[], gewaehlt: boolean[], frist: number|null, uebergabe: number|null, vorbei: boolean, letzteEinsaetze: number[] }`. `z` nur beim Gastgeber/offline, `s` = Sicht für die Anzeige.
- `starte({ modus, menschen = 1, bots, staerke = 'schwer', seed? }) -> void` – 2 bis 4 Plätze; Menschen zuerst, dann Bots. Ohne `seed` ein zufälliger 32-Bit-Wert (`crypto.getRandomValues`).
- `waehle(platz, wert) -> void` – `wert`: Einsatz (Zahl), Ziehen (`true` = Karte, `false` = Stehen), Sabotage (Zielplatz oder `null`). Nimmt nur Wahlen für Plätze an, die dieses Gerät steuert und die in der laufenden Phase noch entscheiden; überschreibt eine frühere Wahl. Sind alle Menschen fertig → `aufloesen()`. Muss in einer Phase kein Mensch entscheiden (alle über 21, Blackjack, kein erlaubtes Ziel, Abrechnung), löst die Steuerung sofort selbst auf.
- `aufloesen() -> void` – Bots entscheiden (`Q.BOTS[bot]` mit `Q.sicht(z)`), passende Kernfunktion, `abspielen(ereignisse)`, danach `pruefeEnde()`; leert `wahl`/`gewaehlt`.
- `ladeZustand(z) -> void` – setzt `T.z` (für Tests und Online-Gast nicht benutzt), rendert.
- `render() -> void`; DOM: `#block` mit `.zeile.dealer` und `.zeile[data-platz="i"]` (eigene: zusätzlich `.ich`), darin `.name`, `.chips`, `.karten .k` (verdeckt: `.k.zu`, Munition: `.k.waffe`), `.summe`, `.aktion`. Aktionen: `button[data-einsatz="5|10|15|20|25"]`, `button.setzen`, `button.karte`, `button.stehen`, `button.ziel[data-ziel="j"]` mit Text „trifft!“ bzw. „daneben“, `.gefahr`, `button.schiessen`, `button.passen`; Status-Text bei anderen: „setzt …“, „überlegt …“, „fertig“, „steht“, „über 21“, „hat gewählt“. Getroffene Zeile: Klasse `.getroffen`.
- `#start` mit `input[name=modus][value=allein|geraet|online]`, `#bots` (1–3), `#staerke` (`einfach`/`schwer`), `#los`; `#ende` mit Endständen (`.sieger` = Kringel), `#again` „Nochmal“, `#toLobby` (nur online sichtbar). `nochmal() -> void` startet mit gleichen Plätzen neu.

- [ ] **Step 1: Failing Tests** in `tests/querschlaeger.test.js` (Kopf wie `groessen.test.js`; zuerst `G('TEMPO = 0')`):

```js
test('Allein: Block mit Dealer und drei Plätzen', () => {
  G(`starte({ modus: 'allein', bots: 2, staerke: 'einfach', seed: 1 })`);
  eq(G(`document.querySelectorAll('#block .zeile').length`), 4);
  eq(G(`document.querySelector('.zeile.ich .name').textContent.trim()`), 'Du');
  eq(G(`T.plaetze.map(p => p.name)`), ['Du', 'Bot 1', 'Bot 2']);
  ok(G(`!!document.querySelector('.zeile.dealer .k.zu')`), 'verdeckte Dealerkarte');
});
test('Setzen: Knopf 20 und Setzen ergeben Einsatz 20', () => {
  G(`starte({ modus: 'allein', bots: 1, seed: 2 })`);
  G(`document.querySelector('.zeile.ich [data-einsatz="20"]').click(); document.querySelector('.zeile.ich .setzen').click()`);
  eq(G(`T.s.spieler[0].einsatz`), 20);
  ok(G(`['ziehen','sabotage','einsatz'].includes(T.s.phase)`));
});
test('Sabotage: Zielknöpfe nach trifft(), Gefahr-Hinweis, Treffer streicht durch', () => {
  G(`starte({ modus: 'allein', bots: 2, seed: 3 })`);
  G(`(() => { const z = Q.neuesSpiel({ spieler: [{name:'Du'},{name:'Bot 1',bot:'nie'},{name:'Bot 2',bot:'nie'}], seed: 3 });
     const k = (...r) => r.map(x => ({ r: x, f: 0 }));
     z.runde = 1; z.phase = 'sabotage'; z.dealer.hand = k(9, 8);
     [[10,7,2],[13,12],[10,7]].forEach((h, i) => { z.spieler[i].hand = k(...h); z.spieler[i].status = 'steht'; z.spieler[i].einsatz = 10; z.spieler[i].chips = 90; });
     T.plaetze[1].bot = T.plaetze[2].bot = 'nie'; ladeZustand(z); })()`);
  eq(G(`document.querySelector('.zeile[data-platz="1"] .ziel').textContent.includes('trifft')`), true);
  eq(G(`document.querySelector('.zeile[data-platz="2"] .ziel').textContent.includes('daneben')`), true);
  ok(G(`!!document.querySelector('.zeile[data-platz="1"] .gefahr')`));
  ok(G(`!!document.querySelector('.zeile.ich .k.waffe')`));
  G(`waehle(0, 1)`);
  ok(G(`document.querySelector('.zeile[data-platz="1"]').classList.contains('getroffen')`));
});
test('Umentscheiden: die letzte Wahl zählt, danach wird nichts mehr angenommen', () => {
  sabotageTisch();   // Hilfsfunktion im Test: baut den Zustand aus dem vorigen Test und lädt ihn
  G(`document.querySelector('.zeile[data-platz="1"] .ziel').click(); document.querySelector('.zeile[data-platz="2"] .ziel').click()`);
  ok(G(`document.querySelector('.zeile[data-platz="2"] .ziel').classList.contains('gewaehlt')`));
  ok(G(`!document.querySelector('.zeile[data-platz="1"] .ziel').classList.contains('gewaehlt')`));
  G(`document.querySelector('.zeile.ich .schiessen').click()`);
  eq(G(`T.s.spieler[2].hand.length`), 3, 'Karte landet bei Platz 2');
  const vorher = G(`T.s.spieler[1].hand.length`);
  G(`waehle(0, 1)`);
  eq(G(`T.s.spieler[1].hand.length`), vorher, 'nach dem Auflösen keine Wahl mehr');
});
test('Ganze Partie allein bis zum Ende, Nochmal startet neu', () => {
  G(`starte({ modus: 'allein', bots: 3, staerke: 'schwer', seed: 4 })`);
  G(`for (let n = 0; n < 500 && !T.vorbei; n++) { const p = T.s.phase;
       waehle(0, p === 'einsatz' ? 10 : p === 'ziehen' ? Q.wert(T.s.spieler[0].hand).summe < 15 : null); }`);
  ok(G(`T.vorbei`)); ok(G(`!document.getElementById('ende').hidden`));
  ok(G(`document.querySelectorAll('#ende .sieger').length >= 1`));
  G(`document.getElementById('again').click()`);
  eq(G(`T.s.runde`), 1); eq(G(`T.vorbei`), false);
});
```

  Die Ziel-Auswahl ist ein Zwischenzustand der Oberfläche: `button.ziel` markiert `.gewaehlt`, erst `button.schiessen` ruft `waehle`. Den Zustandsaufbau aus dem Sabotage-Test als Hilfsfunktion `sabotageTisch()` im Test herausziehen.

- [ ] **Step 2:** Server starten, `node tests/einheit.mjs "http://localhost:8766/tests/seite.html?t=querschlaeger"` → `FEHLER`/`FEHLGESCHLAGEN` (Seite fehlt).
- [ ] **Step 3:** `querschlaeger.html` bauen: Grundgerüst und Stil aus `groessen.html` übernehmen (Kopf, Theme-Skript, Hell/Dunkel-Knopf, „‹ Alle Spiele“), Startbildschirm, Spielblock, Ablaufsteuerung, Animationen (Karte gleitet in Zeile, Schuss-Karte rutscht in Zielzeile, Durchstreichen, Dealer zieht Karte für Karte, „+20“/„−15“ handschriftlich), Ende-Ansicht. Online-Teil des Startbildschirms ist in diesem Task nur sichtbar, aber ohne Funktion (`disabled`, „kommt gleich“).
- [ ] **Step 4:** Seitentests grün, Regeltests grün. Sichtprüfung im Browser (Screenshot Hell und Dunkel, schmal 375 px).
- [ ] **Step 5:** Commit „Querschläger: Spielseite mit Spielblock, allein gegen Bots“.

---

### Task 2: An einem Gerät, Namen und Farben, Tastatur, frühes Ende

**Files:** Modify `querschlaeger.html`, `tests/querschlaeger.test.js`

**Interfaces:**
- Consumes: Task 1.
- Produces: `starte({ modus: 'geraet', menschen: 2..4, bots: 0..2 })`; `#menschen` (2–4) und `#bots` (0–2) im Startbildschirm für „An einem Gerät“. `#uebergabe` (Overlay, deckt den Block ganz ab) mit Text „Gib das Gerät an NAME – nicht hinschauen“ und `button#bereit`; `bereit() -> void`. Während der Sabotage an einem Gerät gilt `T.uebergabe` = Platz, der gerade wählt; `waehle` nimmt nur dessen Wahl an. `pruefeEnde() -> void` setzt `T.vorbei`, wenn der Kern `'ende'` meldet oder kein Platz mit `art` `du`/`mensch`/`gast` mehr Chips hat. Farben: `PF_TOENE` (Hell/Dunkel-Tabelle wie `groessen.html`) und `profilFarben()`; Platz 0 = `PF.laden()`-Farbe, übrige über `PF.verteilen`.

- [ ] **Step 1: Failing Tests:**
  - `An einem Gerät: jede Menschen-Zeile hat eigene Knöpfe` – `starte({ modus:'geraet', menschen:3, bots:0, seed:5 })` → drei `.zeile .setzen`; `T.ich === null`.
  - `Weitergeben vor der Sabotage, nichts vom Vorigen sichtbar` – Zustand in Sabotage mit Menschen 0 und 1 laden → `#uebergabe` sichtbar, Text enthält den Namen von Platz 0, keine `button.ziel` im DOM; `bereit()` → nur Zeile 0 hat `.ziel`-Knöpfe; `waehle(0, 1)` → `#uebergabe` wieder sichtbar mit Namen von Platz 1, kein `.ziel.gewaehlt` und kein Text „Auf … schießen“ im DOM; `bereit(); waehle(1, null)` → Sabotage aufgelöst.
  - `Namen: Profil auf Platz 1, dann Spieler 2` – `localStorage['spiele-profil'] = {id:'aaaaaaaaaaaa',name:'Robin',farbe:'orange'}` → Namen `['Robin','Spieler 2']`, Farbe Platz 0 = `PF_TOENE[theme].orange`; ohne Profil `['Spieler 1','Spieler 2']`; allein `'Du'` in Profilfarbe.
  - `Partie endet, wenn kein Mensch mehr Chips hat` – Zustand Phase `abrechnen`, Mensch `bust`, `chips: 0`, Bots mit Chips → `aufloesen()` → `T.vorbei === true`, `#ende` sichtbar, Sieger ist ein Bot.
  - `Tastatur` – in Setzen: Taste `3` markiert `[data-einsatz="15"]`, `Enter` setzt 15; in Ziehen: `S` → Stehen; in Sabotage: `1` wählt erstes erlaubtes Ziel, `P` passt.
- [ ] **Step 2:** rot. **Step 3:** umsetzen. **Step 4:** grün (Seiten- und Regeltests).
- [ ] **Step 5:** Commit „Querschläger: an einem Gerät, Namen und Farben, Tastatur“.

---

### Task 3: Online, Lobby-Übergabe, Abend-Wertung

**Files:**
- Modify: `querschlaeger.html`
- Create: `tests/querschlaeger-e2e.mjs` (Gerüst aus `tests/groessen-e2e.mjs` übernehmen: Edge headless, `tab()`, `until()`, Aufräumen)
- Modify: `tests/querschlaeger.test.js` (Profil/Abend-Hilfsfunktionen ohne Netz)

**Interfaces:**
- Consumes: Task 1–2.
- Produces:
  - `let net = null` – `{ role: 'host'|'guest', me, n, code, peer, guests: Map<platz, conn>, conn, connected, started, pf, gemeldet }` nach Muster `groessen.html`.
  - `PEER_PREFIX = 'querschlaeger-v1-'`, `CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'`, Code-Länge 5.
  - `let FRIST = 20000`; Test-Schalter `?frist=MS` überschreibt (nur zusammen mit `?demo`).
  - Gastgeber → Gast: `{ t:'zustand', s, platz, plaetze, gewaehlt, rest, ereignisse, vorbei }` (`rest` = Restzeit in ms beim Senden, `s` = `Q.sicht(z)`); Gast → Gastgeber: `{ t:'wahl', runde, phase, wert }`; außerdem `'hi'` (mit Profil), `'again'`, `'lobby'`, `'bye'` wie in `groessen.html`.
  - Start aus der Lobby: `?host=CODE&n=N` / `?join=CODE` (Gast wartet bis 5 min); Spiel startet, sobald alle `n` da sind; bei genau 2 Menschen kommt ein Bot `schwer` dazu, bei 3–4 keiner.
  - Direkt erstellt („Online“ → „Spiel erstellen“): Warteraum mit Code, Link, „Link kopieren“, Bot-Anzahl (0 bis 4 − Menschen) und Stärke; Standard wie Lobby; „Jetzt starten“.
  - Gast verlässt das Spiel: `T.plaetze[p].art = 'bot'`, `bot = 'einfach'`, Name + „ (Bot)“, Platz offen gewählt wird sofort entschieden; zählt in der Abend-Wertung niemandem. Gastgeber geht: Gäste sehen „Der Gastgeber hat das Spiel verlassen.“ und kommen zum Start.
  - `profilErgebnis()` / `profilAbbruch()` nach Muster `groessen.html` mit `spiel: 'querschlaeger'`; Sieger-IDs nur von Plätzen mit `art` `du`/`mensch`/`gast` und `id`.
  - Guard: Wahl mit `runde !== z.runde` oder `phase !== z.phase` wird ignoriert.

- [ ] **Step 1: Failing E2E-Fälle** (`node tests/querschlaeger-e2e.mjs "http://localhost:8766/querschlaeger.html" [Filter]`, Seiten mit `?demo&frist=3000`):
  - `zu zweit aus der Lobby mit Bot` – Gastgeber `?host=CODE&n=2`, Gast `?join=CODE` → beide sehen 3 Spielerzeilen, eine heißt „Bot 1“, `T.ich` beim Gast = 1.
  - `geheim` – beim Gast: `T.z` ist `null`, `T.s.schuh`/`T.s.rng` fehlen, Dealer-Zeile hat `.k.zu` bis zur Abrechnung; nachdem der Gastgeber in der Sabotage gewählt hat, zeigt der Gast bei ihm nur „hat gewählt“ und kein Ziel.
  - `Zeitlimit` – Gast wählt beim Ziehen nichts → nach ≤ 3,5 s steht er (`T.s.spieler[1].status === 'steht'`).
  - `Uhr nach Restzeit` – Gastseite: `Date.now` um +1 h verschoben (vor dem Beitreten per `Date.now = (n => () => n() + 3600000)(Date.now)`) → angezeigte Uhr trotzdem zwischen 0 und 3 s.
  - `alte Wahl wird ignoriert` – Gast schickt `{t:'wahl', runde: 0, phase:'ziehen', wert:true}` → Gastgeber-Zustand unverändert.
  - `Gast geht in der Sabotage, Bot übernimmt` – in der Sabotage schließt der Gast-Tab → Gastgeber: Platz 1 heißt „… (Bot)“, Phase geht ohne Warten weiter.
  - `ganzes Spiel mit Abend-Wertung` – beide Seiten mit Lobby-Sitz (`Profil.setzeSitz(code, profil)` vor dem Laden) spielen per `waehle` bis zum Ende → beim Gastgeber steht in `localStorage['spiele-ergebnisse']` ein Eintrag mit `spiel:'querschlaeger'`; Sieger-IDs nur von Menschen.
  - `Zur Lobby am Ende bringt alle in die Lobby` und `vorzeitig zur Lobby gibt „–“`.
  - `Gastgeber geht` – Gastgeber-Tab schließen → Gast sieht „Der Gastgeber hat das Spiel verlassen.“ und den Startbildschirm.
  - `direkt erstellt: Warteraum mit Bot-Einstellung` – „Spiel erstellen“, Bots auf 0 → nach Beitritt eines Gasts und „Jetzt starten“ genau 2 Spielerzeilen.
- [ ] **Step 2:** rot. **Step 3:** umsetzen (Online-Teil im Startbildschirm freischalten). **Step 4:** E2E `alle Fälle ok`, Seiten- und Regeltests grün.
- [ ] **Step 5:** Commit „Querschläger: online, Lobby-Übergabe und Abend-Wertung“.

---

### Task 4: Startmenü-Karte und Lobby nur in der Demo, README

**Files:**
- Modify: `spiele.html` (`GAMES`, Karte, `fits`, Spielerzeilen-Text, Ausblenden ohne Demo)
- Modify: `tests/lobby.test.js`
- Modify: `README.md`

**Interfaces:**
- Consumes: `querschlaeger.html` aus Task 1–3.
- Produces: `GAMES.querschlaeger = { name: 'Querschläger', dir: './', page: 'querschlaeger.html', key: 'q', online: true, max: 4, demo: true }`; `fits(g)` zusätzlich `(!GAMES[g].demo || demoAn())`; Karte `a.sheet.querschlaeger` in einem `<li>`, das ohne Demo `hidden` ist (beim Umschalten der Demo neu bewertet); Spielerzeilen-Text `querschlaeger: 'allein gegen Bots · an einem Gerät · online bis 4'`. Karten-Look: liniertes Blatt mit rotem Randstrich, Szene als SVG (Ausschnitt des Blocks: drei Zeilen, eine Karte fliegt gestrichelt in eine fremde Zeile, die durchgestrichen ist), Titel in eigener Schrift aus dem Bestand.

- [ ] **Step 1: Failing Tests** in `tests/lobby.test.js`:
  - `Querschläger nur mit Demo im Startmenü` – ohne Demo: `document.querySelector('a.sheet.querschlaeger').closest('li').hidden === true`; mit Demo sichtbar und `href` enthält `demo`; Taste `Q` öffnet nur mit Demo.
  - `Lobby bietet Querschläger nur mit Demo an` – ohne Demo `fits('querschlaeger') === false` und `castVote('querschlaeger')` setzt keine Stimme; mit Demo `fits` wahr bei 2–4 Spielern.
- [ ] **Step 2:** rot (`node tests/einheit.mjs "http://localhost:8766/tests/seite.html?t=lobby"`). **Step 3:** umsetzen; README: Absatz unter „Profil und Spieleabend (Demo, alle Spiele)“ bzw. eigener Punkt in der Demo-Liste mit Links `https://sertywin.github.io/rikoschett/querschlaeger.html?demo` und ohne `?demo`.
- [ ] **Step 4:** Lobby-Tests grün; `node tests/lobby-e2e.mjs "http://localhost:8766/spiele.html"` → `alle Fälle ok` (ohne Demo unverändert); Querschläger-Seitentests, E2E und Regeltests weiter grün.
- [ ] **Step 5:** Commit „Startmenü: Querschläger als Demo-Karte, README“.
