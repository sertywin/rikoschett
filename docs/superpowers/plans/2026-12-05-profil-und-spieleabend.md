# Profil und Spieleabend – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jeder Spieler hat einen Namen und eine Farbe (im Startmenü und in der Lobby einstellbar), die in allen vier Spielen gelten; die Lobby stimmt offen ab und zählt über den Abend, wer gewonnen hat – alles nur im Demo-Modus.

**Architecture:** Eine kleine gemeinsame Datei `profil.js` (im Rikoschett-Repo, Formklau lädt sie über `../rikoschett/profil.js`) speichert das Profil im localStorage und reicht zwischen Lobby und Spiel über den sessionStorage des Tabs weiter: den „Sitz“ (endgültige Farbe für dieses Spiel) und die Ergebnisse. Der Gastgeber ist überall maßgeblich: Die Lobby des Gastgebers löst doppelte Farben auf und führt die Abend-Wertung; im Spiel sammelt der Gastgeber die Profile der Mitspieler und schickt allen die Namen und Farben je Platz. Jedes Spiel hat eigene Farbtöne für die 8 Farbschlüssel; ohne Profil oder ohne Demo bleibt alles wie heute.

**Tech Stack:** Einzelne HTML-Dateien mit Canvas/DOM, PeerJS 1.5.4, Tests mit `tests/harness.js` (iframe + globales eval) und den E2E-Skripten `tests/*-e2e.mjs` (Edge headless, echte PeerJS-Cloud).

**Spec:** `docs/superpowers/specs/2026-12-05-profil-und-spieleabend-design.md` (mit Nachtrag „Profil im Startmenü“, Ziele 9–10)

## Global Constraints

- Alles Neue nur im Demo-Modus; ohne Demo oder ohne Profil ändert sich am heutigen Verhalten nichts (Anti-Ziel).
- Farbschlüssel genau: `blau, rot, gruen, orange, lila, pink, gelb, braun`; Anzeigenamen `Blau, Rot, Grün, Orange, Lila, Pink, Gelb, Braun`.
- Name: höchstens 12 Zeichen (Codepoints), Steuerzeichen entfernt, Leerraum zusammengefasst, nur als Text ausgegeben (`textContent`, Canvas `fillText`, nie `innerHTML` ohne `esc`).
- Profil im localStorage-Schlüssel `spiele-profil` als `{ id, name, farbe }`; `id` = 12 Zeichen `[a-z0-9]`, zufällig beim ersten Speichern, ändert sich nie.
- sessionStorage-Schlüssel: `spiele-demo` (`'1'`), `spiele-sitz`, `spiele-abend`, `spiele-ergebnisse`.
- Ohne Profil behält jeder Platz in jedem Spiel genau seine heutige Farbe (die ersten Farbschlüssel je Spiel sind die heutigen Platzfarben, Hex-genau).
- Im Spiel gibt es nie zwei gleiche Farben (außer Teamfarben im Teammodus).
- Computer heißen weiter „Computer“ (Rikoschett), „Bot · Stufe“ (Formklau) bzw. ihre Bot-Namen (Hakenschlag) und bekommen Farben, die kein Mensch hat.
- „Du“ bleibt in Sätzen an den Spieler selbst; Namen ersetzen „Spieler 1/2“, „Gastgeber“, „Freund“, „Dein Freund“.
- Im Teammodus (Rikoschett Teams, Hakenschlag Flaggen) gelten die Teamfarben; die Namen bleiben.
- Abend-Zeile: Spielname – Gewinner; Team: `Team Blau (Robin, Max)`; Computer: `Computer`; ohne eindeutigen Gewinner: `–`. Ein Computer-Sieg und ein Sieg von jemandem außerhalb der Lobby zählen niemandem.
- Jede beendete Partie zählt genau einmal, auch Revanchen; der Gastgeber zählt.
- Nur `git push` nach ausdrücklichem OK von Robin; Formklau ist ein eigenes Repo (`D:\#Claude.Code.Projekte\Formklau`, live unter `/formklau/`).
- Commit-Nachrichten enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Name mit HTML, Emoji oder Steuerzeichen** (`<b>x</b>`, `👾👾…`, `a\u202eb`): erscheint überall wörtlich als Text, gekürzt auf 12 Codepoints, ohne die Seite zu verändern – Tests in Task 1 (`Profil.name`) und Task 3 (Teilnehmerliste per `textContent`).
2. **Rückkehr aus dem Spiel in anderer Reihenfolge:** Die Freunde treten der neuen Lobby in zufälliger Reihenfolge bei; wer vorher Blau hatte, behält Blau – Test in Task 4 (`abend.reihenfolge` bestimmt den Vorrang).
3. **Ergebnisse doppelt:** Die Lobby wird nach der Rückkehr neu geladen oder dieselben Ergebnisse liegen zweimal im Speicher – jede Partie zählt einmal – Test in Task 4 (`uid` in `abend.gezaehlt`).
4. **Gemischte Demo-Stände:** Gastgeber ohne Demo, Freund mit Profil (alles wie heute); Gastgeber mit Demo, Freund ohne Profil (Freund heißt „Spieler N“, bekommt eine freie Farbe, kann in der Lobby ein Profil anlegen) – Tests in Task 3 und je Spiel.
5. **Hell/Dunkel-Wechsel mitten im Spiel mit Profilfarben:** Figuren wechseln in den passenden Ton der Profilfarbe, nicht zurück auf die Platzfarbe – Tests in Task 5, 6, 7, 8.

---

## Dateien

- Create: `profil.js` – Profil laden/speichern, Namen säubern, Farben verteilen, Sitz und Ergebnisse im sessionStorage, Demo-Schalter des Startmenüs.
- Create: `tests/seite.html` – ein Testlauf je Seite: `?t=lobby|groessen|hakenschlag|formklau` lädt `<t>.test.js` und die passende Seite mit `?demo`.
- Create: `tests/farben.js` – Kontrast- und Farbabstands-Hilfen für die Farbtests.
- Create: `tests/lobby.test.js`, `tests/groessen.test.js`, `tests/hakenschlag.test.js`, `tests/formklau.test.js`.
- Modify: `spiele.html` – Demo-Schalter, Profil-Bereich, persönliches Startmenü, Lobby mit Teilnehmerliste, offenen Stimmen, Abend-Wertung.
- Modify: `index.html` (Rikoschett), `groessen.html`, `hakenschlag.html` – Profilnamen/-farben, Profil-Austausch online, Ergebnis melden.
- Modify: `tests/panzer.test.js`, `tests/lobby-e2e.mjs`.
- Modify (Repo Formklau): `D:\#Claude.Code.Projekte\Formklau\index.html`.
- Modify: `README.md` (Demo-Abschnitt), `.claude/launch.json` im Hauptordner (Testserver „spiele“).

## Testumgebung (gilt für alle Tasks)

Die Seiten müssen wie auf GitHub Pages nebeneinander liegen (`/rikoschett/…`, `/formklau/…`). Lege einmal einen Ordner `D:\#Claude.Code.Projekte\Rikoschett\.claude\worktrees\site` mit zwei Verzweigungen an und trage einen Server dafür ein:

```
mklink /J "D:\#Claude.Code.Projekte\Rikoschett\.claude\worktrees\site\rikoschett" "<Rikoschett-Worktree>"
mklink /J "D:\#Claude.Code.Projekte\Rikoschett\.claude\worktrees\site\formklau"   "<Formklau-Worktree>"
```

`.claude/launch.json` (Hauptordner): `{ "name": "spiele", "runtimeExecutable": "python", "runtimeArgs": ["-m","http.server","8780","--directory","D:/#Claude.Code.Projekte/Rikoschett/.claude/worktrees/site"], "port": 8780, "autoPort": false }`.

- Einheitstests: `http://localhost:8780/rikoschett/tests/seite.html?t=<name>` bzw. `…/tests/run.html` (Rikoschett). Erwartet: letzte Zeile `ALLE TESTS GRÜN`. Testdateien werden zwischengespeichert: vor dem Lauf `fetch(u, {cache:'reload'})` auf die geänderten Dateien, dann `location.reload()`.
- E2E: `node tests/lobby-e2e.mjs http://localhost:8780/rikoschett/spiele.html <Filter>`.
- Am Ende Verzweigungen mit `rmdir` entfernen (nie `rm -rf` auf eine Verzweigung).

---

### Task 1: Gemeinsames Profil (`profil.js`) und Testlauf je Seite

**Files:**
- Create: `profil.js`, `tests/seite.html`, `tests/farben.js`, `tests/lobby.test.js`
- Modify: `spiele.html` (nur `<script src="profil.js"></script>` vor dem Hauptskript)

**Interfaces:**
- Produces (global `window.Profil`, alles ohne Abhängigkeiten, jede Speicher-Ausnahme abgefangen):
  - `FARBEN: string[]` – die 8 Schlüssel in der Reihenfolge der Global Constraints.
  - `FARB_NAMEN: {[key]: string}` – Anzeigenamen.
  - `name(s: any) -> string` – säubert: `\p{C}` entfernen, Leerraum zu einem Leerzeichen, trimmen, auf 12 Codepoints kürzen (`Array.from`).
  - `text(s: any, max = 60) -> string` – wie `name`, mit anderer Länge (für Abend-Zeilen).
  - `pruefen(p: any) -> {id, name, farbe} | null` – gültig nur mit `id` `/^[a-z0-9]{12}$/`, nicht leerem Namen nach `name()`, `farbe` in `FARBEN`.
  - `laden() -> Profil | null` – aus `spiele-profil`, durch `pruefen`.
  - `speichern({name, farbe}) -> Profil | null` – behält die vorhandene `id`, sonst neue; gibt das gespeicherte Profil zurück (oder `null` bei ungültigem Namen/Farbe).
  - `demo() -> boolean` – `?demo` in `location.search` oder sessionStorage `spiele-demo === '1'`.
  - `setzeDemo(an: boolean)` – schreibt/entfernt `spiele-demo`.
  - `verteilen(wuensche: (string|null)[], reihenfolge: string[]) -> string[]` – siehe Algorithmus.
  - `setzeSitz(code: string, p: Profil)` / `sitz(code: string) -> Profil | null` – `spiele-sitz` = `{code, id, name, farbe}`; `sitz` liefert nur bei gleichem Code (geprüft mit `pruefen`).
  - `ergebnis(code: string, e: {spiel, sieger: string[], text})` – hängt `{uid, code, spiel, sieger, text}` an `spiele-ergebnisse` an, **nur wenn `sitz(code)` existiert** (Spiel kam aus einer Demo-Lobby); `uid` 12 Zeichen zufällig.
  - `ergebnisseHolen(code: string) -> Eintrag[]` – nimmt alle Einträge mit diesem Code aus dem Speicher und gibt sie zurück (andere bleiben liegen).
  - `hexRgb(hex: string) -> 'r,g,b'` – für Spiele, die `rgb`-Strings brauchen.

`verteilen`-Algorithmus (Vorrang hat der kleinere Index):

```
erg = []; vergeben = Set()
für i: w = wuensche[i]; wenn w gültig und nicht vergeben → erg[i] = w, vergeben += w
für i ohne erg[i]: nimm reihenfolge[i] wenn frei, sonst den ersten freien Schlüssel aus reihenfolge, dann aus FARBEN
```

`tests/seite.html`: wie `tests/run.html`, lädt `harness.js`, `farben.js`, dann `<t>.test.js` (Name aus `?t=`, nur `[a-z]+`) und ruft `runAll(SEITEN[t] + '&v=' + v, …)` mit
`SEITEN = { lobby: '../spiele.html?demo', groessen: '../groessen.html?demo', hakenschlag: '../hakenschlag.html?demo', formklau: '../../formklau/index.html?demo' }`.

`tests/farben.js`: `kontrast(hexA, hexB) -> number` (WCAG-Kontrastverhältnis) und `abstand(hexA, hexB) -> number` (CIE76 ΔE in Lab, D65). Jede Testdatei beginnt mit `test('Speicher leeren', …)`, das die fünf Schlüssel aus Global Constraints im localStorage/sessionStorage der Testseite entfernt (gleiche Herkunft wie der iframe).

- [ ] **Step 1: Tests schreiben** in `tests/lobby.test.js` (über `G('Profil…')`):

```js
test('Profil: Name gesäubert und gekürzt', () => {
  eq(G(`Profil.name('  Ro\\u0000bin \\n  der   Große  ')`), 'Robin der Gr');
  eq(G(`Profil.name('<b>x</b>')`), '<b>x</b>');
  eq(G(`Array.from(Profil.name('👾'.repeat(20))).length`), 12);
  eq(G(`Profil.name('a\\u202eb')`), 'ab');
});
test('Profil: speichern behält die id, ungültig wird abgelehnt', () => {
  const a = G(`Profil.speichern({name:'Robin', farbe:'gruen'})`);
  ok(/^[a-z0-9]{12}$/.test(a.id));
  const b = G(`Profil.speichern({name:'Rob', farbe:'lila'})`);
  eq(b.id, a.id); eq(G(`Profil.laden().name`), 'Rob');
  eq(G(`Profil.speichern({name:'  ', farbe:'lila'})`), null);
  eq(G(`Profil.speichern({name:'X', farbe:'tuerkis'})`), null);
  G(`localStorage.setItem('spiele-profil', '{kaputt')`); eq(G(`Profil.laden()`), null);
});
test('Profil: verteilen', () => {
  const R = `['blau','rot','gruen','orange']`;
  eq(G(`Profil.verteilen([null,null,null], ${R})`), ['blau','rot','gruen']);
  eq(G(`Profil.verteilen(['rot',null], ${R})`), ['rot','blau']);
  eq(G(`Profil.verteilen(['blau','blau'], ${R})`), ['blau','rot']);
  eq(G(`Profil.verteilen([null,'blau'], ${R})`), ['rot','blau']);
  eq(G(`new Set(Profil.verteilen(Array(8).fill('gelb'), Profil.FARBEN)).size`), 8);
});
test('Profil: Sitz nur für den eigenen Code, Ergebnis nur mit Sitz', () => {
  const p = G(`Profil.speichern({name:'Robin', farbe:'rot'})`);
  G(`Profil.ergebnis('AAAAA', {spiel:'rikoschett', sieger:[], text:'–'})`);
  eq(G(`Profil.ergebnisseHolen('AAAAA').length`), 0);
  G(`Profil.setzeSitz('AAAAA', Profil.laden())`);
  eq(G(`Profil.sitz('BBBBB')`), null); eq(G(`Profil.sitz('AAAAA').id`), p.id);
  G(`Profil.ergebnis('AAAAA', {spiel:'rikoschett', sieger:['${p.id}'], text:'Robin'})`);
  const e = G(`Profil.ergebnisseHolen('AAAAA')`);
  eq(e.length, 1); eq(e[0].text, 'Robin'); ok(/^[a-z0-9]{12}$/.test(e[0].uid));
  eq(G(`Profil.ergebnisseHolen('AAAAA').length`), 0);
});
```

- [ ] **Step 2: Lauf, erwartet FAIL** – `…/tests/seite.html?t=lobby`: `Profil is not defined`.
- [ ] **Step 3: `profil.js` bauen** (Interfaces oben), in `spiele.html` vor dem Hauptskript einbinden.
- [ ] **Step 4: Lauf, erwartet `ALLE TESTS GRÜN`.**
- [ ] **Step 5: Commit** – `git add profil.js spiele.html tests/seite.html tests/farben.js tests/lobby.test.js` – „Profil: gemeinsame Datei für Name, Farbe, Sitz und Ergebnisse (Demo)“.

---

### Task 2: Startmenü – Demo-Schalter, Profil einstellen, persönlicher

**Files:**
- Modify: `spiele.html`
- Test: `tests/lobby.test.js`

**Interfaces:**
- Consumes: `Profil.*` (Task 1).
- Produces (global in `spiele.html`):
  - `LOBBY_TOENE: {light: {[key]: [farbe, soft]}, dark: {...}}` – `blau/rot/gruen/lila` exakt die heutigen `--p1/--p2/--p3/--p4` (hell `#1f6f86 #d0553a #4d7a2a #7a4a8c`, dunkel `#4fb3cf #f07a5c #8cc65a #c08ad6`), `soft` wie heute `rgba(…,.22)` bzw. dunkel `.26`; `orange, pink, gelb, braun` frei gewählt (Test unten).
  - `LOBBY_REIHE = ['blau','rot','gruen','lila','orange','pink','gelb','braun']` – heutige Platzfarben zuerst.
  - `demoAn() -> boolean` – im Startmenü `Profil.demo()`; in einer Lobby als Freund die Demo-Einstellung des Gastgebers (Task 3).
  - `renderProfil()` – zeichnet Profil-Bereich, Begrüßung, Farben, „Zuletzt gespielt“ neu; wird nach jeder Änderung von Profil, Demo oder Hell/Dunkel aufgerufen.
  - `profilEditor(onSave?: (p) => void)` – öffnet den Bearbeiten-Zustand (Name + 8 Farbknöpfe + „Speichern“); wird in Task 3 auch in der Lobby benutzt.
  - Ton eines Schlüssels: `ton(key) -> [farbe, soft]` nach aktuellem `data-theme`.

Gestaltung (im Look der Seite, Mali-Schrift, Papierkarten):
- Demo-Schalter: kleiner Textknopf links neben dem Hell/Dunkel-Knopf, fest oben rechts, Beschriftung „Demo aus“/„Demo an“, `aria-pressed`. Schaltet `Profil.setzeDemo`; entfernt `?demo` aus der Adresse beim Ausschalten (`history.replaceState`). Nur sichtbar, wenn die Seite mit `?demo` geöffnet wurde oder `spiele-demo` gesetzt ist – sonst ist das Startmenü pixelgleich zu heute. *(Entdecken: wer `?demo` einmal benutzt, behält den Schalter im Tab.)*
- Profil-Bereich (nur Demo) rechts im `<header>`: mit Profil Farbpunkt + Name + Knopf „ändern“; ohne Profil „Wie heißt du?“ + Knopf „Profil anlegen“. Editor: Textfeld (`maxlength=12`), 8 runde Farbknöpfe als Radiogruppe mit `aria-label` = Farbname, „Speichern“ (Enter), „Abbrechen“ (Escape). Schon gewählte Farben anderer Lobby-Mitspieler bekommen einen Strich (Task 3).
- Persönlich (nur Demo und mit Profil): `h1` = „Hallo {Name} – was spielt ihr?“; `--p1`/`--p1-soft` und `--me` auf `<body>` = Profilfarbe; ist die Profilfarbe `rot`, wird `--p2`/`--p2-soft` auf `ton('blau')` gesetzt; auf dem Blatt aus localStorage `spiele-zuletzt` ein Etikett „Zuletzt gespielt“ (gleicher Stil wie `.soon`). `spiele-zuletzt` schreibt das Startmenü beim Start eines Spiels per Klick/Taste und `goPlay`/Freund-Wechsel ins Spiel.
- Links zu Spielen: im Demo-Modus hängt das Startmenü `?demo` an jedes `a.sheet`-Ziel (und `playUrl` in Task 3 `&demo`).

- [ ] **Step 1: Tests schreiben**:

```js
test('Startmenü ohne Demo: wie heute', () => {
  G(`Profil.setzeDemo(false); history.replaceState(null,'',location.pathname); Profil.speichern({name:'Robin',farbe:'gruen'}); renderProfil()`);
  eq(G(`document.querySelector('h1').textContent`), 'Was spielt ihr?');
  ok(G(`!document.querySelector('.profil') || document.querySelector('.profil').hidden`));
  eq(G(`document.body.style.getPropertyValue('--p1')`), '');
  ok(G(`!document.querySelector('a.sheet.rikoschett').href.includes('demo')`));
});
test('Startmenü mit Demo: Begrüßung, eigene Farbe, Links mit ?demo', () => {
  G(`Profil.setzeDemo(true); renderProfil()`);
  eq(G(`document.querySelector('h1').textContent`), 'Hallo Robin – was spielt ihr?');
  eq(G(`document.body.style.getPropertyValue('--p1').trim()`), G(`ton('gruen')[0]`));
  ok(G(`new URL(document.querySelector('a.sheet.rikoschett').href).searchParams.has('demo')`));
});
test('Startmenü: Rot als eigene Farbe macht den Gegner blau', () => {
  G(`Profil.speichern({name:'Robin',farbe:'rot'}); renderProfil()`);
  eq(G(`document.body.style.getPropertyValue('--p2').trim()`), G(`ton('blau')[0]`));
});
test('Startmenü: Profil im Editor ändern, Name nur als Text', () => {
  G(`profilEditor(); const f=document.querySelector('.profil input[type=text]'); f.value='<i>Max</i>'; document.querySelector('.profil [data-farbe=lila]').click(); document.querySelector('.profil form').requestSubmit()`);
  eq(G(`Profil.laden().name`), '<i>Max</i>'); eq(G(`Profil.laden().farbe`), 'lila');
  eq(G(`document.querySelector('.profil .name').textContent`), '<i>Max</i>');
  eq(G(`document.querySelectorAll('.profil i').length`), 0);
});
test('Startmenü: Zuletzt gespielt', () => {
  G(`localStorage.setItem('spiele-zuletzt','groessen'); renderProfil()`);
  ok(G(`!!document.querySelector('a.sheet.groessen .zuletzt:not([hidden])')`));
  ok(G(`!document.querySelector('a.sheet.rikoschett .zuletzt:not([hidden])')`));
});
test('Lobby-Farben: heutige Töne, lesbar, unterscheidbar', () => {
  for (const th of ['light','dark']) {
    const t = G(`LOBBY_TOENE.${th}`), bg = th === 'light' ? '#fbf8f1' : '#222624';
    const keys = G(`Profil.FARBEN`);
    for (const k of keys) ok(kontrast(t[k][0], bg) >= 2.2, th + ' ' + k + ' zu blass');
    for (const a of keys) for (const b of keys) if (a < b) ok(abstand(t[a][0], t[b][0]) >= 20, th + ' ' + a + '/' + b + ' zu ähnlich');
  }
  eq(G(`LOBBY_TOENE.light.blau[0]`), '#1f6f86'); eq(G(`LOBBY_TOENE.dark.rot[0]`), '#f07a5c');
});
```

- [ ] **Step 2: Lauf, erwartet FAIL** (`renderProfil is not defined`).
- [ ] **Step 3: Bauen** wie oben beschrieben.
- [ ] **Step 4: Lauf, erwartet `ALLE TESTS GRÜN`**; außerdem `node tests/lobby-e2e.mjs http://localhost:8780/rikoschett/spiele.html` → `alle Fälle ok` (ohne Demo unverändert).
- [ ] **Step 5: Screenshots** hell und dunkel, mit und ohne Profil (Browser-Fenster, `?demo`) prüfen: Profil-Bereich passt in den Kopf, nichts verrutscht bei 720 px Breite.
- [ ] **Step 6: Commit** – „Startmenü: Profil einstellen und persönliche Begrüßung (Demo)“.

---

### Task 3: Lobby – Teilnehmer mit Namen und Farbe, „Farbe doppelt“, offene Abstimmung

**Files:**
- Modify: `spiele.html`
- Test: `tests/lobby.test.js`, `tests/lobby-e2e.mjs`

**Interfaces:**
- Consumes: `Profil.*`, `LOBBY_TOENE`, `LOBBY_REIHE`, `ton`, `profilEditor`, `renderProfil` (Task 2).
- Produces:
  - Nachrichten (alle Felder nur, wenn der Gastgeber im Demo-Modus ist; ohne Demo exakt die heutigen Nachrichten):
    - Freund → Gastgeber: `hi` bekommt `p: Profil|null`; neu `{t:'profil', p}` (Profil geändert, nur solange nicht `locked`).
    - Gastgeber → Freund `state` bekommt `dm: true`, `leute: [{lid, name, farbe, doppelt, aendern}]` (Reihenfolge = `l.players`), `stimmen: {lid: spiel}` (alle Stimmen offen).
    - `result` bekommt `dm: true`, `sitze: {lid: {id, name, farbe}}` (endgültige Farben).
  - Beim Gastgeber: `l.profile: {lid: Profil|null}`; `lobbyLeute(l) -> [{lid, id, name, farbe, doppelt, aendern}]`:
    - Name = Profilname, sonst `'Spieler ' + (Index+1)`.
    - Vorrang-Reihenfolge = zuerst Profil-ids in `abend.reihenfolge` (Task 4), dann Beitrittsreihenfolge. Task 3 legt dafür `let abend = null` an; `null` zählt als leere Reihenfolge.
    - `farbe` = Wunsch; `doppelt` = ein anderer hat denselben Wunsch; `aendern` = er ist der Spätere davon. Ohne Wunsch: `farbe` = `Profil.verteilen` (freie Farbe).
  - `sitzeAuslosen(l) -> {lid: {id, name, farbe}}` = `Profil.verteilen` über die Wünsche in Vorrang-Reihenfolge mit `LOBBY_REIHE`.
  - `demoAn()` liefert beim Freund `!!l.hostDm` solange verbunden.

Verhalten:
- Teilnehmerliste ersetzt im Demo die vier Punkte in `#seats`: je Spieler ein Chip „● Name“ in seinem `ton(farbe)`, der eigene mit „(du)“, Gastgeber zuerst; daneben „{n} von 4“. Zu wenige → leere Plätze bleiben als Ring.
- „Farbe doppelt“: Chip mit gestrichelter Umrandung und Hinweis „Farbe doppelt“; wer `aendern` hat, sieht im Status „Grün hat schon {Name} – such dir eine andere Farbe aus.“ und den Knopf „Farbe ändern“ (öffnet `profilEditor`). Im Editor sind Farben anderer durchgestrichen, bleiben aber wählbar.
- Ein Freund ohne Profil bei Demo-Gastgeber sieht „Wie heißt du?“ im Lobby-Kasten (Editor); Speichern schickt `{t:'profil'}`.
- Offene Abstimmung: jeder Stempel auf der Karte zeigt den Namen in seiner Farbe (`.stamp` je Stimme, Text = Name, eigener zusätzlich „(du)“); sofort sichtbar, Umstimmen bis alle abgestimmt haben (wie heute). Ohne Demo heutige Stempel („Deine Stimme“, „Stimme deines Freundes“, „n weitere Stimmen“).
- Beim Auslosen: wessen Farbe sich ändert, bekommt im Status „Blau war doppelt – du spielst heute in Grün.“; jedes Gerät schreibt `Profil.setzeSitz(spielCode, sitz)` für sich (der Gastgeber in `onAllVoted`, der Freund in `onLobbyData` `result`). `playUrl` hängt im Demo `&demo` an `host=`/`join=`.
- Texte mit Namen: „{Name} hat die Lobby verlassen.“ statt „Dein Freund…“/„Ein Spieler…“, wenn ein Name bekannt ist.

- [ ] **Step 1: Einheitstests** (in `tests/lobby.test.js`; Lobby-Zustand direkt bauen: `lobby = newLobby('host','ABCDE',null); lobby.players=['host','g1','g2']; lobby.connected=true; lobby.profile={…}` und `lobbyLeute(lobby)` prüfen):

```js
test('Lobby: doppelte Farbe – der Spätere ändert', () => {
  // host blau, g1 blau, g2 ohne Profil
  const L = G(`(lobby=newLobby('host','ABCDE',null), lobby.players=['host','g1','g2'], lobby.connected=true,
    lobby.profile={host:{id:'aaaaaaaaaaaa',name:'Robin',farbe:'blau'}, g1:{id:'bbbbbbbbbbbb',name:'Max',farbe:'blau'}, g2:null},
    lobbyLeute(lobby))`);
  eq(L.map(x => [x.name, x.doppelt, x.aendern]), [['Robin',true,false],['Max',true,true],['Spieler 3',false,false]]);
  ok(L[2].farbe !== 'blau');
  eq(Object.values(G(`sitzeAuslosen(lobby)`)).map(s => s.farbe), ['blau','rot','gruen']);
});
test('Lobby: Teilnehmerliste zeigt Namen nur als Text', () => {
  G(`lobby.profile.g1.name='<img src=x onerror=alert(1)>'; renderSeats()`);
  eq(G(`document.querySelectorAll('#seats img').length`), 0);
  ok(G(`[...document.querySelectorAll('#seats .chip')].some(c => c.textContent.includes('<img'))`));
});
test('Lobby: offene Stempel mit Namen', () => {
  G(`lobby.votes={host:'groessen', g1:'groessen'}; renderVotes()`);
  eq(G(`[...document.querySelectorAll('a.sheet.groessen .stamp.on')].map(s=>s.textContent)`), ['Robin (du)', '<img src=x onerror=alert(1)>']);
});
test('Lobby ohne Demo: heutige Nachrichten', () => {
  G(`Profil.setzeDemo(false); history.replaceState(null,'',location.pathname)`);
  G(`lobby.guests = new Map([['g1', {send: x => window.__m = x}]]); hostUpdate()`);
  const s = G(`window.__m`); eq(Object.keys(s).sort(), ['dropped','locked','mine','players','t','voted']);
  G(`teardownLobby(); Profil.setzeDemo(true)`);
});
```

- [ ] **Step 2: E2E-Fälle** in `tests/lobby-e2e.mjs` (Seiten mit `?demo`, Profil per `localStorage` vor dem Laden gesetzt):
  - `Profil: drei mit Namen, doppelte Farbe wird beim Auslosen aufgelöst` – A (Robin, blau) öffnet, B (Max, blau) und C (ohne Profil) treten bei; bei B steht „Farbe doppelt“; alle stimmen für Größen; erwartet bei B der Status „…du spielst heute in…“ und in jedem Tab `JSON.parse(sessionStorage['spiele-sitz']).farbe` paarweise verschieden.
  - `Profil: Stimmen sind sofort offen` – A stimmt für Rikoschett; bei B steht auf der Rikoschett-Karte ein Stempel mit „Robin“, bevor B abstimmt.
  - `Profil: Gastgeber ohne Demo – alles wie heute` – A ohne `?demo`, B mit Profil und `?demo`; bei B keine Chips, Stempel „Stimme deines Freundes“ erst nach beiden Stimmen.
- [ ] **Step 3: Lauf, erwartet FAIL.**
- [ ] **Step 4: Bauen.**
- [ ] **Step 5: Lauf** – Einheitstests `ALLE TESTS GRÜN`; `node tests/lobby-e2e.mjs … Profil` → `alle Fälle ok`; ganzer E2E-Lauf ohne Filter `alle Fälle ok`.
- [ ] **Step 6: Commit** – „Lobby: Namen und Farben, Farbe doppelt, offene Abstimmung (Demo)“.

---

### Task 4: Lobby – Abend-Wertung

**Files:**
- Modify: `spiele.html`
- Test: `tests/lobby.test.js`, `tests/lobby-e2e.mjs`

**Interfaces:**
- Consumes: `Profil.ergebnisseHolen`, `sitzeAuslosen`, `lobbyLeute` (Task 3).
- Produces:
  - sessionStorage `spiele-abend` (nur Gastgeber): `{ code, reihenfolge: string[], leute: {id: {name, farbe}}, punkte: {id: number}, liste: [{spiel, text}], gezaehlt: string[] }`.
  - `abendNeu(code)`, `abendLaden(code) -> Abend` (gleicher `code` → weiter, sonst neu), `abendSpeichern()`.
  - `abendEintragen(abend, eintraege: Eintrag[])` – je Eintrag mit unbekannter `uid`: `liste.unshift({spiel, text: Profil.text(text)})`; `+1` für jede `sieger`-id, die in `abend.leute` steht; `uid` nach `gezaehlt`. Unbekanntes `spiel` → überspringen.
  - `state` bekommt `abend: {stand: [{name, farbe, punkte}], liste}` (stand: alle aus `leute`, absteigend nach Punkten, dann `reihenfolge`; `liste` höchstens 20 Zeilen).

Ablauf:
- „Lobby erstellen“ → `abendNeu(lobbyCode)`. Jeder neue Teilnehmer mit Profil kommt in `reihenfolge`/`leute` (Name und Farbe aktualisiert sich bei Änderung).
- `onAllVoted`: `abend.code = spielCode`; `leute[id].farbe` = endgültige Farbe; speichern.
- `?lobbyhost=CODE`: `abendLaden(CODE)`, dann `abendEintragen(abend, Profil.ergebnisseHolen(CODE))`, speichern, dann `abend.code = CODE` bleibt (die Lobby läuft unter diesem Code weiter).
- „Lobby verlassen“ des Gastgebers → `spiele-abend` löschen.
- Anzeige (nur Demo, sobald `liste` nicht leer): im Lobby-Kasten oben eine Zeile „Abend: ● Robin 3 · ● Max 2 · …“ (Farbpunkt je Name) und darunter die Liste „Rikoschett – Robin“, neueste oben. Freunde zeigen, was der Gastgeber schickt.

- [ ] **Step 1: Tests schreiben**:

```js
test('Abend: Sieg zählt einmal, Computer und Fremde zählen nicht', () => {
  const a = G(`(()=>{ const a = abendNeu('ABCDE'); a.reihenfolge=['aaaaaaaaaaaa','bbbbbbbbbbbb'];
    a.leute={aaaaaaaaaaaa:{name:'Robin',farbe:'blau'}, bbbbbbbbbbbb:{name:'Max',farbe:'rot'}};
    const e = [{uid:'u1',code:'ABCDE',spiel:'rikoschett',sieger:['aaaaaaaaaaaa'],text:'Robin'},
               {uid:'u2',code:'ABCDE',spiel:'groessen',sieger:[],text:'Computer'},
               {uid:'u3',code:'ABCDE',spiel:'hakenschlag',sieger:['cccccccccccc'],text:'Lisa'},
               {uid:'u4',code:'ABCDE',spiel:'rikoschett',sieger:['aaaaaaaaaaaa','bbbbbbbbbbbb'],text:'Team Blau (Robin, Max)'}];
    abendEintragen(a, e); abendEintragen(a, e); return a; })()`);
  eq(a.punkte, { aaaaaaaaaaaa: 2, bbbbbbbbbbbb: 1 });
  eq(a.liste.map(z => z.spiel + ' – ' + z.text), ['rikoschett – Team Blau (Robin, Max)','hakenschlag – Lisa','groessen – Computer','rikoschett – Robin']);
});
test('Abend: Rückkehr mit gleichem Code macht weiter, anderer Code fängt neu an', () => {
  G(`(()=>{ const a = abendNeu('QWERT'); a.punkte={aaaaaaaaaaaa:3}; abend=a; abendSpeichern(); })()`);
  eq(G(`abendLaden('QWERT').punkte.aaaaaaaaaaaa`), 3);
  eq(G(`JSON.stringify(abendLaden('ZZZZZ').punkte)`), '{}');
});
test('Abend: Vorrang bei Farben folgt der Abend-Reihenfolge, nicht dem Beitritt', () => {
  // Max kam am Abend zuerst; nach der Rückkehr tritt Robin zuerst bei – Max behält Blau
  const L = G(`(abend=abendNeu('ABCDE'), abend.reihenfolge=['bbbbbbbbbbbb','aaaaaaaaaaaa'],
    lobby=newLobby('host','ABCDE',null), lobby.players=['host','g1'], lobby.connected=true,
    lobby.profile={host:{id:'aaaaaaaaaaaa',name:'Robin',farbe:'blau'}, g1:{id:'bbbbbbbbbbbb',name:'Max',farbe:'blau'}},
    lobbyLeute(lobby))`);
  eq(L.map(x => x.aendern), [true, false]);
});
```

- [ ] **Step 2: E2E-Fall** `Abend: Rikoschett-Sieg zählt nach der Rückkehr einmal` – A (Robin) und B (Max) in Demo-Lobby, Abstimmung Rikoschett; im Spiel beim Gastgeber `G`-ähnlich per `evaluate`: `players.forEach((p,i)=>{ if(i) p.alive=false })` und Spielende erzwingen, bis `state==='over'`; dann „L“ drücken; erwartet in beiden Lobbys „Abend: ● Robin 1“ und die Zeile „Rikoschett – Robin“; A lädt die Lobby neu (`?lobbyhost=` gleicher Code) → weiterhin 1.
- [ ] **Step 3: Lauf, erwartet FAIL.**
- [ ] **Step 4: Bauen** (der E2E-Fall wird erst mit Task 5 grün – bis dahin mit `Abend:`-Filter überspringen und das in der Commit-Nachricht nicht als fertig melden).
- [ ] **Step 5: Lauf** – Einheitstests `ALLE TESTS GRÜN`, E2E ohne Filter (außer dem neuen Fall) `alle Fälle ok`.
- [ ] **Step 6: Commit** – „Lobby: Abend-Wertung (Demo)“.

---

### Task 5: Rikoschett – Namen, Farben, Ergebnis

**Files:**
- Modify: `index.html`
- Test: `tests/panzer.test.js`
- Modify: `index.html` `<head>`: `<script src="profil.js"></script>` vor dem Spielskript.
- Modify: `tests/run.html` – `farben.js` vor `panzer.test.js` laden.

**Interfaces:**
- Consumes: `Profil.laden, sitz, verteilen, ergebnis, hexRgb, pruefen, FARB_NAMEN`.
- Produces:
  - `THEMES.light.pf` / `THEMES.dark.pf`: `{[key]: [color, ink]}`; `FARB_REIHE = ['blau','rot','gruen','orange','lila','pink','gelb','braun']`; Pflicht: `FARB_REIHE.slice(0,6).map(k => TH.pf[k])` gleich `TH.p` (heutige Töne).
  - `profilAn() -> boolean` = `demo && (net ? !!net.pf : !!Profil.laden())`.
  - `platzProfile() -> ({name, farbe, id} | null)[]` je Platz: lokal Platz 0 = eigenes Profil, sonst `null`; online `net.pf`.
  - `mkPlayers()` setzt bei `profilAn()` für jeden Platz `def = Object.create(PDEF[team])` mit eigenem `name` (Profilname für Menschen mit Profil, sonst wie heute) und Gettern `color/ink/rgb`, die aus `TH.pf[farbe]` lesen (Hell/Dunkel-Wechsel ohne Neuaufbau). `farbe` je Platz aus `Profil.verteilen(wünsche, FARB_REIHE)`; im Teammodus Farben wie heute (Team), nur der Name wechselt.
  - Online: Freund schickt nach `open` `{t:'pf', p: Profil.sitz(code) || Profil.laden()}`; Gastgeber merkt `c.pf = Profil.pruefen(m.p)`; in `newGame` (Gastgeber, Demo) `net.pf = [eigenes, …je Platz c.pf…]` mit endgültigen Farben und `netSend({t:'pf', l: net.pf.map(x => x && [x.name, x.farbe])})`; der Freund prüft jedes Paar (`Profil.name`, Schlüssel in `FARBEN`), setzt `net.pf` und ruft `mkPlayers` erneut nur für Namen/Farben (Spielstand bleibt).
  - `profilSieg()` – beim Gastgeber, wenn `state` zu `'over'` wechselt (Zeile mit `winner = champ.i`): `Profil.ergebnis(net.code, {spiel:'rikoschett', sieger, text})` mit
    - Einzelsieg Mensch → `[id]`, Name; Computer → `[]`, `'Computer'`;
    - Team → alle Profil-ids des Teams, `'Team ' + FARB_NAMEN[FARB_REIHE[team]] + ' (' + Namen + ')'`.
  - `toLobby`: hat dieser Gastgeber für `net.code` noch kein Ergebnis gemeldet → `Profil.ergebnis(net.code, {spiel:'rikoschett', sieger:[], text:'–'})`.
  - Anzeige „Online · du bist X“ zeigt den Profilnamen.

- [ ] **Step 1: Tests schreiben** (in `tests/panzer.test.js`; vorher Speicher leeren, `demo=true`, am Ende `demo=false` und Profil löschen):

```js
test('Profil: ohne Demo heißen und färben sich Panzer wie heute', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'lila'})); demo=false; tankCount=2; newGame(true)`);
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Spieler 1|Computer');
  eq(G(`players[0].def.color`), G(`TH.p[0][0]`));
});
test('Profil: allein gegen Computer – Name und Farbe, Computer nimmt eine andere', () => {
  G(`demo=true; tankCount=4; newGame(true)`);
  eq(G(`players[0].def.name`), 'Robin'); eq(G(`players[0].def.color`), G(`TH.pf.lila[0]`));
  eq(G(`new Set(players.map(p=>p.def.color)).size`), 4);
  eq(G(`players[1].def.name`), 'Computer 1');
});
test('Profil: Hell/Dunkel wechselt den Ton der Profilfarbe', () => {
  G(`applyTheme('dark')`); eq(G(`players[0].def.color`), G(`THEMES.dark.pf.lila[0]`));
  G(`applyTheme('light')`); eq(G(`players[0].def.color`), G(`THEMES.light.pf.lila[0]`));
});
test('Profil: Teammodus behält Teamfarben, Name bleibt', () => {
  G(`tankCount=4; teamMode=true; newGame(true)`);
  eq(G(`players[0].def.color`), G(`TH.p[0][0]`)); eq(G(`players[0].def.name`), 'Robin');
  G(`teamMode=false`);
});
test('Profil: Farbtöne heutig, lesbar, unterscheidbar', () => {
  for (const th of ['light','dark']) {
    eq(G(`FARB_REIHE.slice(0,6).map(k=>THEMES.${th}.pf[k])`), G(`THEMES.${th}.p`));
    const t = G(`THEMES.${th}.pf`), bg = G(`THEMES.${th}.paper || THEMES.${th}.PAPER`);
    for (const k of G('Profil.FARBEN')) { ok(kontrast(t[k][0], bg) >= 2.2, k); ok(kontrast(t[k][1], bg) >= 4.5, k + ' ink'); }
    const ks = G('Profil.FARBEN');
    for (const a of ks) for (const b of ks) if (a < b) ok(abstand(t[a][0], t[b][0]) >= 20, a + '/' + b);
  }
});
test('Profil online: Gastgeber verteilt Namen und Farben je Platz', () => {
  // wie die SNAP-Hilfen: Gastgeber-Netz vortäuschen
  G(`net={role:'host', n:2, code:'ABCDE', guests:new Map([[1,{slot:1, pf:{id:'bbbbbbbbbbbb',name:'Max',farbe:'lila'}, send(){}}]]), remoteIns:{1:{thr:0,rot:0,fire:0}}, connected:true, started:true}; tankCount=2; newGame()`);
  eq(G(`net.pf.map(x=>x&&x.name)`), ['Robin','Max']);
  ok(G(`net.pf[0].farbe !== net.pf[1].farbe`));   // beide wollten Lila: Gastgeber behält, Max bekommt eine freie
});
test('Profil online: Sieg wird nur mit Sitz gemeldet, Team-Text', () => {
  G(`Profil.setzeSitz('ABCDE', Profil.laden()); winner=0; profilSieg()`);
  const e = G(`Profil.ergebnisseHolen('ABCDE')`);
  eq(e.map(x=>x.text), ['Robin']); eq(e[0].sieger, ['aaaaaaaaaaaa']);
  G(`net=null; sessionStorage.removeItem('spiele-sitz')`);
});
```

(Die genauen Feldnamen für Papierfarbe in `THEMES` übernimmt der Bauende aus `index.html`; der Kontrast wird gegen die Spielfläche gemessen.)

- [ ] **Step 2: Lauf `…/tests/run.html`, erwartet FAIL** bei den neuen Tests.
- [ ] **Step 3: Bauen.**
- [ ] **Step 4: Lauf, erwartet `ALLE TESTS GRÜN`** (alle bisherigen 125 Tests weiter grün).
- [ ] **Step 5: E2E** – `node tests/lobby-e2e.mjs http://localhost:8780/rikoschett/spiele.html Rikoschett` und der `Abend:`-Fall aus Task 4 → `alle Fälle ok`.
- [ ] **Step 6: Commit** – „Rikoschett: Profilname und -farbe, Sieg an die Abend-Wertung (Demo)“.

---

### Task 6: Größen schätzen – Namen, Farben, Ergebnis

**Files:**
- Modify: `groessen.html` (`<script src="profil.js">`, `const DEMO = new URLSearchParams(location.search).has('demo')`; jede `history.replaceState` behält `?demo`)
- Test: `tests/groessen.test.js`

**Interfaces:**
- Consumes: wie Task 5.
- Produces:
  - `PF_TOENE = {light: {[key]: hex}, dark: {...}}`, `FARB_REIHE = ['blau','rot','gruen','lila','orange','pink','gelb','braun']` (heutige `--p1..--p4` zuerst, Hex-genau).
  - `profilFarben(farben: (string|null)[])` – setzt auf `document.documentElement.style` je Platz `--p{n}` und `--p{n}-soft` (Alpha wie heute `.30`/`.32`); `null` entfernt die Eigenschaft. Bei Hell/Dunkel-Wechsel erneut anwenden.
  - `who(p)` – im Demo: online `name` = Name aus `net.pf[p]` (eigener Platz weiter „Du“), lokal 2 Spieler: Platz 0 Profilname statt „Spieler 1“; allein: Farbe = Profilfarbe (über `--p2`, weil `SOLO` heute `--p2` nutzt).
  - Online: `hi` bekommt `p: Profil.sitz(code) || Profil.laden()`; Gastgeber `cl.pf = Profil.pruefen(m.p)`; `start` bekommt `pf: [[name, farbe] | null, …]` je Platz (Gastgeber zuerst, Farben über `Profil.verteilen`), nur im Demo. Freund prüft wie in Task 5.
  - Ergebnis beim Gastgeber am Spielende (online, Zeile mit `ranked`): eindeutiger Erster → `[id]`/Name (oder `[]`/`'–'` ohne Profil-id: Name trotzdem als Text, Sieger leer); Gleichstand → `[]`, `'–'`. `toLobby` ohne Meldung → `'–'` wie Task 5.

- [ ] **Step 1: Tests schreiben** (`tests/groessen.test.js`):

```js
test('Größen: ohne Profil heutige Farben', () => {
  G(`profilFarben([null,null,null,null])`);
  eq(G(`getComputedStyle(document.documentElement).getPropertyValue('--p1').trim()`), G(`PF_TOENE[document.documentElement.dataset.theme].blau`));
});
test('Größen: Profil färbt Platz 1, Name in der Wertung', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'orange'}))`);
  G(`setMode(2)`);   // zwei Spieler an einem Gerät – Funktionsname aus groessen.html übernehmen
  eq(G(`who(0).name`), 'Robin'); eq(G(`who(1).name`), 'Spieler 2');
  eq(G(`getComputedStyle(document.documentElement).getPropertyValue('--p1').trim()`), G(`PF_TOENE[document.documentElement.dataset.theme].orange`));
});
test('Größen: Farbtöne heutig, lesbar, unterscheidbar', () => { /* wie Task 5, gegen PF_TOENE und die Papierfarbe von groessen.html */ });
test('Größen online: Gleichstand meldet –', () => {
  // net als Gastgeber mit zwei Plätzen vortäuschen, totals gleich setzen, Ende auslösen
  G(`Profil.setzeSitz('ABCDE', Profil.laden())`);
  /* totals=[300,300]; Ende-Funktion aufrufen */
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(e=>e.text)`), ['–']);
});
```

Der Bauende ersetzt die Kommentare durch die passenden Aufrufe aus `groessen.html` (Endauswertung ab Zeile ~690, `who` Zeile ~435); die Erwartungen bleiben wie notiert.

- [ ] **Step 2: Lauf `…/tests/seite.html?t=groessen`, erwartet FAIL.**
- [ ] **Step 3: Bauen.**
- [ ] **Step 4: Lauf, erwartet `ALLE TESTS GRÜN`**; `node tests/groessen-e2e.mjs` (Aufruf wie in der Datei beschrieben) → alle ok.
- [ ] **Step 5: Commit** – „Größen schätzen: Profilname und -farbe, Sieg an die Abend-Wertung (Demo)“.

---

### Task 7: Hakenschlag – Namen, Farben, Ergebnis

**Files:**
- Modify: `hakenschlag.html` (`<script src="profil.js">`, `DEMO` wie Task 6)
- Test: `tests/hakenschlag.test.js`

**Interfaces:**
- Consumes: wie Task 5.
- Produces:
  - `PF_TOENE` (hell/dunkel, 8 Schlüssel), `FARB_REIHE` = heutige `--p1..--p6` in Reihenfolge, dann die zwei übrigen.
  - Spieler bekommen `p.farbe` (Schlüssel oder `null`); `pcol(i)` = im Flaggenmodus wie heute, sonst `PF_TOENE[theme][players[i].farbe]` wenn gesetzt, sonst `C.pc[i]`. `.dot`-Elemente (`--pc`) folgen `pcol`.
  - Name: im Demo mit Profil ist `myName` vorausgefüllt mit `Profil.sitz(code) || Profil.laden()` → `.name`, solange der Spieler das Feld in Hakenschlag nicht selbst ändert (`hakenschlag-name` bleibt für Nicht-Demo unverändert). Lokal gegen Bots: Platz 0 heißt Profilname statt „Du“, Farbe Profilfarbe; Bots nehmen freie Farben (`Profil.verteilen`).
  - Online: `hi` bekommt `p`; Gastgeber `cl.pf`; `pl`-Einträge in `start`/`roster` bekommen `f` (Farbschlüssel) – auch bei `joinRunning` für Nachzügler, mit einer Farbe, die noch niemand hat; Freund prüft `f` gegen `Profil.FARBEN`.
  - Ergebnis in `endMatch` (nur Gastgeber online): `winner.length === 1` → Profil-id und Name (Bot → `[]`, `'Computer'`); Flaggenmodus mit Siegerteam → `'Team Blau (…)'` / `'Team Rot (…)'` (Namen aus `TEAMS`); Gleichstand → `'–'`. `toLobby` ohne Meldung → `'–'`.

- [ ] **Step 1: Tests schreiben** (`tests/hakenschlag.test.js`):

```js
test('Hakenschlag: ohne Profil heutige Farben und „Du“', () => { /* Spiel gegen Bots starten; pcol(0) === C.pc[0]; players[0].name === 'Du' */ });
test('Hakenschlag: Profil – Name, Farbe, Bots in anderen Farben', () => {
  /* Profil {name:'Robin', farbe:'rot'}; Spiel gegen 3 Bots */
  eq(G(`players[0].name`), 'Robin');
  eq(G(`pcol(0)`), G(`PF_TOENE[document.documentElement.dataset.theme].rot`));
  eq(G(`new Set(players.map((p,i)=>pcol(i))).size`), G(`players.length`));
});
test('Hakenschlag: Namensfeld mit Profilnamen vorausgefüllt', () => { /* Online-Karte öffnen; #nameIn.value === 'Robin' */ });
test('Hakenschlag: Flaggen-Teamsieg meldet Team Blau (Namen)', () => { /* Sitz setzen, ctf, caps=[3,1], endMatch(); Text beginnt mit 'Team Blau (' */ });
test('Hakenschlag: Farbtöne heutig, lesbar, unterscheidbar', () => { /* wie Task 5 */ });
```

Der Bauende füllt die Kommentare mit den Startaufrufen aus `hakenschlag.html` (`mkPlayer`, Startkarte, `endMatch`); die Erwartungen in den Kommentaren sind verbindlich.

- [ ] **Step 2: Lauf `…/tests/seite.html?t=hakenschlag`, erwartet FAIL.**
- [ ] **Step 3: Bauen.**
- [ ] **Step 4: Lauf, erwartet `ALLE TESTS GRÜN`**; `node tests/hakenschlag-e2e.mjs` → alle ok.
- [ ] **Step 5: Commit** – „Hakenschlag: Profilname und -farbe, Sieg an die Abend-Wertung (Demo)“.

---

### Task 8: Formklau – Namen, Farben, Ergebnis (eigenes Repo)

**Files:**
- Modify (Repo Formklau, eigener Worktree `D:\#Claude.Code.Projekte\Formklau\.claude\worktrees\profil`): `index.html` – `<script src="../rikoschett/profil.js"></script>` vor dem Spielskript; im Spiel `const PF = window.Profil || null` – fehlt die Datei, läuft alles wie heute.
- Test: `tests/formklau.test.js` (im Rikoschett-Repo, läuft über den Server „spiele“).

**Interfaces:**
- Consumes: wie Task 5, über `PF`.
- Produces:
  - `PF_TOENE` je Theme mit `{c, ink, rgb}` je Schlüssel; `blau`/`rot` = heutige `COLORS[0]`/`COLORS[1]` Hex-genau.
  - `makePlayer(i, level)` – im `DEMO` mit Profil: Platz 0 (lokal) Profilname und -farbe; Platz 1 „Spieler 2“ bzw. „Bot · Stufe“ mit freier Farbe (`PF.verteilen`).
  - Online: Freund schickt nach `open` `{t:'pf', p}`; Gastgeber antwortet `{t:'pf', l:[[name, farbe], [name, farbe]]}`; `setOnlineNames` setzt den eigenen Namen auf „Du“ (Sätze wie `winLine` bleiben) und den anderen auf seinen Profilnamen statt „Freund“; Farben je Platz aus `l`.
  - Ergebnis beim Gastgeber in `winRound`, wenn `state` `'matchEnd'` wird: Sieger-id und -name (Bot → `'Computer'`); `toLobby` ohne Meldung → `'–'`.

- [ ] **Step 1: Tests schreiben** (`tests/formklau.test.js`):

```js
test('Formklau: ohne Demo wie heute', () => { /* DEMO=false; startMatch('2p'); players[0].name === 'Spieler 1'; players[0].color === COLORS[0].c */ });
test('Formklau: Profil – Name und Farbe, Bot in anderer Farbe', () => {
  /* DEMO=true; Profil {name:'Robin', farbe:'blau'} → anderes testen: farbe:'rot'; startMatch('bot') */
  eq(G(`players[0].name`), 'Robin'); ok(G(`players[0].color !== players[1].color`));
});
test('Formklau: online heißt der Freund mit Namen', () => { /* pf-Nachricht vom Gastgeber anwenden; players[1-me].name === 'Max' */ });
test('Formklau: ohne profil.js läuft das Spiel', () => { /* PF=null; startMatch('2p'); Name 'Spieler 1' */ });
test('Formklau: Farbtöne heutig, lesbar, unterscheidbar', () => { /* wie Task 5 */ });
```

- [ ] **Step 2: Lauf `…/tests/seite.html?t=formklau`, erwartet FAIL.**
- [ ] **Step 3: Bauen** (im Formklau-Worktree; Verzweigung `site\formklau` zeigt dorthin).
- [ ] **Step 4: Lauf, erwartet `ALLE TESTS GRÜN`**; `node tests/lobby-e2e.mjs http://localhost:8780/rikoschett/spiele.html Formklau` → alle ok.
- [ ] **Step 5: Commit im Formklau-Repo** – „Formklau: Profilname und -farbe, Sieg an die Abend-Wertung (Demo)“; Commit der Testdatei im Rikoschett-Repo.

---

### Task 9: Gesamtprobe und Doku

**Files:**
- Modify: `README.md` (Abschnitt Demo-Modus: Profil, offene Abstimmung, Abend-Wertung; beide Links normal und mit `?demo`)
- Test: `tests/lobby-e2e.mjs`

- [ ] **Step 1: E2E-Fall** `Abend: drei Spiele hintereinander` – drei Tabs mit Profilen (zwei mit gleicher Farbe), Demo-Lobby → Größen (Gastgeber gewinnt per erzwungenem Punktestand) → zurück → Hakenschlag (abbrechen über „Zur Lobby“) → zurück; erwartet: Stand „Robin 1“, Liste `Hakenschlag – –`, `Größen schätzen – Robin`; in jedem Spiel waren die Farben je Platz verschieden (aus `sessionStorage['spiele-sitz']` und der Spielanzeige gelesen); Stand bei allen drei gleich.
- [ ] **Step 2: Lauf**, erwartet `alle Fälle ok`; dazu alle Einheitstests (`run.html`, `seite.html?t=lobby|groessen|hakenschlag|formklau`) `ALLE TESTS GRÜN` und alle E2E-Skripte ohne Filter grün.
- [ ] **Step 3: Sichtprüfung** im Browser-Fenster, hell und dunkel: Startmenü mit Profil, Lobby zu dritt mit „Farbe doppelt“, je ein Spiel mit Profilfarbe – Screenshots für Robin.
- [ ] **Step 4: README ergänzen, Commit** – „Profil und Spieleabend: Gesamtprobe, README“.
- [ ] **Step 5: Verzweigungen `site\rikoschett`, `site\formklau` mit `rmdir` entfernen.** Nicht pushen – Robin entscheidet über das Live-Stellen (beide Repos).
