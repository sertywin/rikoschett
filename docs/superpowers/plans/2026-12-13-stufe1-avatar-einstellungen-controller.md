# Stufe 1: Avatar-Menü, Einstellungen, Controller in Menüs. Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Auf der Startseite öffnet der Avatar ein Aufklappmenü mit „Einstellungen“ (Sheet), und alle HTML-Menüs der Sammlung lassen sich mit einem Controller bedienen.

**Architecture:** Die Controller-Menübedienung lebt zentral in `apfel/apfel.js` (`Apfel.controller`, räumliche Navigation `Apfel.naechstes`), Aussehen neuer Bausteine (`.a-menue`, `.a-meldung`, Controller-Fokusring) in `apfel/apfel.css`. Avatar-Menü und Einstellungs-Sheet sind Teil von `spiele.html`. `thema.js` bekommt `Thema.setzen` für „Automatisch“.

**Tech Stack:** Einzelne HTML-Seiten, Vanilla JS (ES5-Stil in `apfel.js`/`thema.js`, moderner Stil in Seiten), Gamepad API, Tests mit dem eigenen Rahmen (`tests/harness.js`, Node `node:test` für `tests/apfel.test.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-13-controller-touch-design.md` (Abschnitte 1 und 2, „Reihenfolge“ Punkt 1)

## Global Constraints

- Kein Gedankenstrich (– oder —) in Oberflächentexten, Kommentaren und Doku.
- Aussehen im Apfel-Stil (`docs/apfel.md`): iOS-Systemfarben über `--a-*`, Glas nur auf der Bedienebene, Zeilen 44 hoch oder mehr.
- „Profil bearbeiten“ gibt es im Avatar-Menü nicht.
- `plan.css`, `plan.js`, `profil.js` nicht umbenennen (Formklau lädt sie).
- Mit Maus, Finger oder Tastatur ändert sich nichts an heutigem Verhalten außer dem Avatar-Klick.
- Gespeichert: Thema unter `spiele-theme` (wie heute, „Automatisch“ = Schlüssel entfernt), Transparenz unter `spiele-ohne-glas` (`'1'` = an).
- Demo-Schalter in den Einstellungen nur sichtbar, wenn `.demo-toggle` sichtbar ist; gilt wie heute nur im Tab.
- Tests: `EDGE=/usr/bin/google-chrome node tests/alle.mjs`. „Extrem: Rechenzeit Säulenhalle“ ist auf diesem Rechner bekannt rot (Wanduhr), alles andere muss grün sein.
- Commits enden mit:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01L7gwW1X5osHpdBsiV29ow8
  ```

## Review Focus

1. Das fokussierte Element verschwindet (Menü schließt, Liste wird neu gebaut): der nächste Richtungsdruck darf nicht werfen und landet auf einem sichtbaren Element. → Test in Task 2.
2. Unsichtbare Elemente (`hidden`, `display:none`, `visibility:hidden`, `.away`, Elemente hinter einem offenen Sheet) bekommen nie den Fokus. → Test in Task 2.
3. Zwei Controller verbunden: jeder bedient das Menü. → Test in Task 2.
4. Controller wird während gehaltener Richtung getrennt: keine weiterlaufende Wiederholung. → Test in Task 2.
5. Tastatur (Pfeiltasten, Tab) löst keinen Controller-Fokus aus und ändert nichts. → Test in Task 2.

---

### Task 1: Räumliche Navigation `Apfel.naechstes`

**Files:**
- Modify: `apfel/apfel.js` (Funktion vor dem DOM-Schutz `if (typeof document.createElement !== 'function' …) return;`, damit sie auch im Node-Test existiert; in `window.Apfel` aufnehmen)
- Test: `tests/apfel.test.mjs`

**Interfaces:**
- Produces: `Apfel.naechstes(von: {x,y,w,h}, richtung: 'hoch'|'runter'|'links'|'rechts', rechtecke: Array<{x,y,w,h}>) -> number` (Index in `rechtecke`, `-1` wenn nichts in der Richtung liegt). Rein rechnerisch, kein DOM. Stufe 2 nutzt sie für die Klickflächen auf dem Canvas.

- [ ] **Step 1: Failing test** `test('Apfel: räumliche Navigation findet den Nachbarn in der Richtung', …)`:
  ```js
  const R = (x, y, w, h) => ({ x, y, w, h });
  const A = R(0,0,100,40), B = R(120,0,100,40), C = R(0,60,100,40), D = R(120,60,100,40), L = [A,B,C,D];
  assert.equal(Apfel.naechstes(A, 'rechts', L), 1);
  assert.equal(Apfel.naechstes(A, 'runter', L), 2);
  assert.equal(Apfel.naechstes(D, 'links', L), 2);
  assert.equal(Apfel.naechstes(D, 'hoch', L), 1);
  assert.equal(Apfel.naechstes(A, 'links', L), -1);
  assert.equal(Apfel.naechstes(A, 'hoch', L), -1);
  // gleiche Zeile schlägt näheres, aber schräg liegendes Ziel
  assert.equal(Apfel.naechstes(A, 'rechts', [R(300,0,100,40), R(130,200,100,40)]), 0);
  // breites Element darunter wird gefunden, auch von rechts oben
  assert.equal(Apfel.naechstes(B, 'runter', [R(0,60,220,40)]), 0);
  // das Ausgangsrechteck selbst ist nie das Ziel
  assert.equal(Apfel.naechstes(A, 'rechts', [A]), -1);
  ```
- [ ] **Step 2:** `node tests/apfel.test.mjs` → FAIL (`Apfel.naechstes is not a function`).
- [ ] **Step 3: Implement** in `apfel/apfel.js`. Algorithmus (für `rechts`, die anderen gespiegelt): Kandidat zählt, wenn seine Mitte rechts von der Mitte von `von` liegt und er nicht `von` selbst ist (gleiche Werte). `haupt` = Abstand Kante zu Kante in Richtung (`max(0, k.x - (von.x + von.w))`), `quer` = Abstand der Bereiche quer dazu (0, wenn sie sich überlappen, sonst Lücke zwischen den y-Bereichen). Wertung `haupt + 3 * quer`, kleinste gewinnt; bei Gleichstand der kleinere Mittenabstand.
- [ ] **Step 4:** `node tests/apfel.test.mjs` → PASS.
- [ ] **Step 5: Commit** `apfel/apfel.js tests/apfel.test.mjs` „Apfel.naechstes: räumliche Navigation für Controller“.

### Task 2: Controller-Menübedienung `Apfel.controller`

**Files:**
- Modify: `apfel/apfel.js` (im DOM-Teil am Ende), `apfel/apfel.css` (Fokusring, `.a-meldung`)
- Create: `tests/controller.test.js`
- Modify: `tests/seite.html` (`controller: '../spiele.html'` in `SEITEN`), `tests/alle.mjs` (`'controller'` in `SEITEN`)
- Modify: `docs/apfel.md` (neuer Abschnitt „Controller“)

**Interfaces:**
- Consumes: `Apfel.naechstes` (Task 1).
- Produces:
  - `Apfel.controller.schritt(zeit: number) -> void`: liest `navigator.getGamepads()` einmal und wertet aus; `zeit` in ms (die eigene Schleife übergibt `performance.now()`). Tests rufen es direkt.
  - `Apfel.controller.menue(an: boolean) -> void`: Menübedienung an/aus (Standard an). Beim Einschalten zählen Knöpfe, die gerade gehalten werden, erst nach dem Loslassen wieder.
  - `Apfel.controller.verbunden() -> string|null`: Name des ersten verbundenen Controllers, gekürzt bis vor `" ("` (aus `"Xbox Wireless Controller (STANDARD GAMEPAD …)"` wird `"Xbox Wireless Controller"`), sonst `null`.
  - `Apfel.controller.zuletzt() -> 'controller'|'andere'`: zuletzt benutztes Gerät (für Hinweise ab Stufe 2).
  - Klasse `a-controller-fokus` auf `<html>`, solange der Controller zuletzt benutzt wurde; `pointerdown` entfernt sie.
  - Ereignis `apfel-controller` auf `window` bei Verbinden und Trennen (`detail: { verbunden: string|null }`).

**Verhalten** (Spec Abschnitt 2):
- Bedienbar: `button, a[href], input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"])`, nicht `disabled`, mit Rechteck (`getClientRects().length`), nicht `visibility:hidden`, nicht in `[hidden]`, `[inert]`, `.away`. Rechteck von `.a-segmente input` = Rechteck seines `label`.
- Gibt es ein sichtbares offenes Fenster (`[role=dialog]`, `[role=menu]`, `.a-sheet`), gelten nur Elemente darin (das zuletzt im DOM stehende sichtbare).
- Richtung: Steuerkreuz (12 hoch, 13 runter, 14 links, 15 rechts) oder linker Stick (Achse über 0,5, die stärkere Achse gewinnt). Erster Druck sofort, Wiederholung nach 400 ms, dann alle 120 ms.
- Ohne gültigen Fokus (nichts fokussiert, Element weg oder außerhalb des offenen Fensters): erster Richtungsdruck fokussiert den Los-Knopf (`.a-los .plan-go:not(.zweit)`, `.a-los .a-knopf:not(.zweit):not(.glas)`), sonst das erste Element oben links.
- Fokus mit `focus({ preventScroll: true })`, danach `scrollIntoView({ block: 'nearest' })`.
- Knopf 0 (A): `click()` auf das fokussierte Element. Knopf 1 (B): `keydown` Escape (`key:'Escape', code:'Escape', bubbles:true`) auf dem fokussierten Element oder `document`. Knopf 9 (Start): `click()` auf den sichtbaren Los-Knopf.
- Mehrere Controller: alle zählen (gedrückt, wenn auf irgendeinem gedrückt).
- Schleife mit `requestAnimationFrame` nur, solange `navigator.getGamepads()` einen Controller liefert; Start bei `gamepadconnected` und beim Laden.
- Bei `gamepadconnected`: Meldung `.a-meldung` „Controller verbunden“ unten mittig, Glas, 2 s sichtbar (ohne Animation bei „Bewegung reduzieren“), `role="status"`.
- CSS: `html.a-controller-fokus :focus{outline:4px solid var(--a-fokus);outline-offset:2px}`.

- [ ] **Step 1: Failing tests** in `tests/controller.test.js`. Hilfen oben in der Datei:
  ```js
  const PAD = `window.__pads=[{id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)',connected:true,index:0,mapping:'standard',
    buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}];
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__pads});`;
  let uhr = 1000;
  const schritt = (ms = 16) => { uhr += ms; G(`Apfel.controller.schritt(${uhr})`); };
  const halte = (i, an, pad = 0) => G(`__pads[${pad}].buttons[${i}].pressed=${an}; __pads[${pad}].buttons[${i}].value=${an ? 1 : 0}`);
  const druecke = (i, pad = 0) => { halte(i, true, pad); schritt(); halte(i, false, pad); schritt(); };
  const fokus = () => G(`document.activeElement && (document.activeElement.id || document.activeElement.className || document.activeElement.tagName)`);
  ```
  Tests (Namen und Kernprüfungen):
  - `'Controller: ohne Controller passiert nichts'`: vor `PAD`: `schritt()`; `eq(G('Apfel.controller.verbunden()'), null)`; `ok(!G("document.documentElement.classList.contains('a-controller-fokus')"))`.
  - `'Controller: Name gekürzt, Meldung beim Verbinden'`: `G(PAD)`; `G("dispatchEvent(new Event('gamepadconnected'))")`; `eq(G('Apfel.controller.verbunden()'), 'Xbox Wireless Controller')`; `ok(G("[...document.querySelectorAll('.a-meldung')].some(m => m.textContent === 'Controller verbunden')"))`.
  - `'Controller: Steuerkreuz runter fokussiert und wandert nach unten'`: `G('document.activeElement.blur()')`; `druecke(13)`; `ok(fokus())`; Klasse `a-controller-fokus` gesetzt; obere Kante merken, `druecke(13)`, neue obere Kante größer.
  - `'Controller: A klickt, B schickt Escape'`: Testknopf einfügen (`<button id="tk">` mit Klickzähler, `keydown`-Zähler für Escape), fokussieren, `druecke(0)` → 1 Klick; `druecke(1)` → 1 Escape.
  - `'Controller: Start drückt Los'`: `<div class="a-los" id="tl"><button class="a-knopf" id="tlos">` einfügen, Klickzähler, `druecke(9)` → 1; danach entfernen.
  - `'Controller: Wiederholung beim Halten'`: Zähler der Fokuswechsel über `focusin`; `halte(13,true)`; `schritt(0)` → 1; `schritt(300)` → 1; `schritt(120)` (gesamt 420) → 2; `schritt(120)` → 3; `halte(13,false)`; `schritt()` → 3.
  - `'Controller: menue(false) schaltet ab, gehaltener Knopf zählt nach dem Einschalten nicht'`: Testknopf fokussieren; `G('Apfel.controller.menue(false)')`; `druecke(13)` → Fokus unverändert; `halte(0,true)`; `schritt()`; `G('Apfel.controller.menue(true)')`; `schritt()` → 0 Klicks; `halte(0,false)`; `schritt()`; `druecke(0)` → 1 Klick.
  - `'Controller: Zeiger nimmt den Controller-Fokus weg'`: `G("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")` → Klasse weg; `eq(G('Apfel.controller.zuletzt()'), 'andere')`.
  - Review Focus 1 `'Controller: fokussiertes Element verschwindet'`: Testknopf fokussieren, entfernen, `druecke(13)` wirft nicht, `ok(G("document.activeElement !== document.body"))`.
  - Review Focus 2 `'Controller: Unsichtbares und Verdecktes bekommt nie den Fokus'`: drei Knöpfe mit `hidden`, `style="visibility:hidden"`, `class="away"` einfügen; 40× `druecke(13)` und 40× `druecke(15)`, dabei nie einer davon fokussiert. Dazu ein offenes `<div role="dialog" id="tdlg"><button id="d1"><button id="d2"></div>`: nach `d1.focus()` bleibt der Fokus bei 20× `druecke(13)` in `#tdlg`.
  - Review Focus 3 `'Controller: zweiter Controller bedient auch'`: zweites Pad in `__pads` anhängen, `druecke(0, 1)` klickt den fokussierten Testknopf.
  - Review Focus 4 `'Controller: Trennen während gehaltener Richtung'`: `halte(13,true)`; `schritt(0)`; `G('__pads=[]')`; `schritt(500)`; `schritt(500)` → nur 1 Fokuswechsel.
  - Review Focus 5 `'Controller: Tastatur bleibt unberührt'`: Klasse weg (pointerdown), `G("document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',code:'ArrowDown',bubbles:true}))")` → Klasse bleibt weg, `zuletzt()` bleibt `'andere'`.
  - Aufräumen am Ende: eingefügte Testelemente entfernen, `__pads=[]`.
- [ ] **Step 2:** `node /tmp/claude-0/s/213196189254/scratchpad/einzeln.cjs 'seite.html?t=controller'` (aus dem Repo-Ordner, `EDGE=/usr/bin/google-chrome`) → FAIL.
- [ ] **Step 3: Implement** `Apfel.controller` in `apfel/apfel.js` und CSS in `apfel/apfel.css` laut „Verhalten“; Testseite in `tests/seite.html` und `tests/alle.mjs` eintragen.
- [ ] **Step 4:** Einzeltest → ALLE TESTS GRÜN; dann `node tests/apfel.test.mjs` grün.
- [ ] **Step 5: Doku** `docs/apfel.md`: Abschnitt „Controller“ (Belegung Menü, `Apfel.controller.menue`, Fokusring, Meldung).
- [ ] **Step 6: Commit** „Controller bedient alle Menüs (Apfel.controller)“.

### Task 3: Avatar-Menü auf der Startseite

**Files:**
- Modify: `spiele.html` (Avatar-Knopf, Menü-Markup und Logik), `apfel/apfel.css` (Baustein `.a-menue`)
- Modify: `tests/lobby.test.js` (Test „Klick führt zum Namensfeld“ ersetzen)
- Modify: `docs/apfel.md` (Baustein „Menü“)

**Interfaces:**
- Consumes: nichts Neues.
- Produces: `#avatar` mit `aria-haspopup="menu"` und `aria-expanded`; Menü `<div class="a-menue" id="kontoMenue" role="menu" hidden>` mit Kopf `.a-menue-kopf` (Figur `svg.a-figur` bzw. Personensymbol, Name in `.a-menue-name`) und genau einem Eintrag `<button role="menuitem" class="a-zeile" id="zuEinstellungen">` mit Zahnrad-Symbol und Text „Einstellungen“. Task 4 hängt an `#zuEinstellungen` das Öffnen der Einstellungen. Funktionen in `spiele.html`: `kontoMenueAuf()`, `kontoMenueZu(fokusZurueck: boolean)`.
- Baustein `.a-menue`: Glas (`--a-glas-dicht`, Unschärfe, Glas-Schatten), Radius 22, Breite 250, Zeilen 44 hoch, schwebt rechtsbündig unter dem Avatar (z-index über der Leiste), öffnet mit kurzer Feder (`--a-morph`, ohne bei „Bewegung reduzieren“). Zahnrad als neues Symbol `zahnrad` in `Apfel.SYMBOLE`.

- [ ] **Step 1: Failing tests** in `tests/lobby.test.js`, ersetzt den alten Avatar-Klick-Teil (die Prüfungen zu Figur und Name bleiben):
  - `'Startmenü: Avatar öffnet das Menü mit Figur, Name und Einstellungen'`: Profil Robin/gruen; `#avatar` klicken → `!kontoMenue.hidden`, `aria-expanded` `'true'`, `.a-menue-name` Text `'Robin'`, Kopf enthält `svg.a-figur`, `[role=menuitem]` genau 1 mit Text `'Einstellungen'`, kein Element mit Text „Profil bearbeiten“.
  - `'Startmenü: Avatar-Menü schließt bei Klick daneben und Escape'`: Klick auf `main` → hidden; wieder öffnen, Escape-`keydown` → hidden, Fokus auf `#avatar`.
  - `'Startmenü: Avatar-Menü ohne Profil und Name nur als Text'`: Profil `<b>x</b>` → `.a-menue-name` `textContent` `'<b>x</b>'` und kein `b`-Element darin; Profil gelöscht → `'Kein Profil'`.
- [ ] **Step 2:** Einzeltest `seite.html?t=lobby` → FAIL.
- [ ] **Step 3: Implement** Menü in `spiele.html` (der alte Sprung zum Namensfeld entfällt), `.a-menue` in `apfel/apfel.css`, Symbol `zahnrad` in `apfel/apfel.js`.
- [ ] **Step 4:** Einzeltest lobby → grün.
- [ ] **Step 5: Doku** `docs/apfel.md` Baustein „Menü“ (`.a-menue`).
- [ ] **Step 6: Commit** „Startseite: Avatar öffnet ein Menü mit Einstellungen“.

### Task 4: Einstellungen

**Files:**
- Modify: `thema.js` (`Thema.setzen`), `apfel/apfel.js` (`Apfel.ohneGlas`, Anwenden beim Laden), `spiele.html` (Sheet), `tests/lobby.test.js`, `docs/apfel.md`

**Interfaces:**
- Consumes: `#zuEinstellungen`, `kontoMenueZu` (Task 3); `Apfel.controller.verbunden()`, Ereignis `apfel-controller` (Task 2).
- Produces:
  - `Thema.setzen(t: 'light'|'dark'|null) -> void`: `null` entfernt `spiele-theme` und wendet die Systemeinstellung an, sonst speichern und anwenden (über `Thema.anwenden`).
  - `Apfel.ohneGlas(an?: boolean) -> boolean`: ohne Argument lesen, mit Argument `spiele-ohne-glas` auf `'1'` setzen bzw. entfernen und `a-ohne-glas` auf `<html>` setzen/entfernen. Beim Laden von `apfel.js` (im Kopf jeder Seite) gilt der gespeicherte Wert, auch bei Änderungen aus anderen Tabs (`storage`).
  - Sheet `<div id="einstellungen" class="a-abdunkeln" hidden>` mit `.a-sheet[role=dialog][aria-modal=true]`, Titel `#einstTitel` „Einstellungen“, Knopf `#einstFertig` „Fertig“ (`.a-knopf.text`). Inhalte (Gruppen mit `.a-kopf` und `.a-liste`):
    - „Darstellung“: `.a-segmente.breit` mit `input[name=einstThema]` Werte `auto|light|dark`, Beschriftung „Automatisch“, „Hell“, „Dunkel“; Zeile „Transparenz reduzieren“ mit `input#einstGlas.a-schalter[role=switch]`.
    - „Spiele“ `#einstSpiele`: Zeile „Demo-Funktionen“ mit `input#einstDemo.a-schalter`; Gruppe `hidden`, wenn `.demo-toggle` versteckt ist.
    - „Controller“: Zeile `#einstController` (Text „Verbunden: <Name>“ bzw. „Kein Controller verbunden“), Fußnote „Drück eine Taste am Controller, damit das iPad ihn erkennt.“; Zeile `button#einstBelegung.a-zeile.mehr` „Tastenbelegung“.
    - Ansicht Tastenbelegung `#einstBelegungSeite` (im selben Sheet, ersetzt die Hauptansicht), Zurück-Knopf `#einstZurueck` „Einstellungen“ mit Chevron, Gruppen „Menüs“ (Steuerkreuz oder linker Stick: auswählen; A: drücken; B: zurück; Start: Los) und „Rikoschett“ (linker Stick: fahren und drehen; A, R1 oder R2: schießen; Start: Pause). Hakenschlag kommt in Stufe 3 dazu.
  - Öffnen: Menü zu, Sheet sichtbar, Fokus auf das gewählte Thema-Segment. Schließen mit „Fertig“, Escape oder Klick auf den Hintergrund; Fokus zurück auf `#avatar`.

- [ ] **Step 1: Failing tests** in `tests/lobby.test.js`:
  - `'Einstellungen: öffnen aus dem Avatar-Menü, schließen mit Fertig'`: Avatar klicken, `#zuEinstellungen` klicken → `#einstellungen` sichtbar, `#kontoMenue` hidden, `document.activeElement` liegt in `#einstellungen`; `#einstFertig` klicken → hidden, Fokus auf `#avatar`; wieder öffnen, Escape → hidden.
  - `'Einstellungen: Thema Automatisch, Hell, Dunkel'`: Segment `dark` wählen (Label klicken) → `data-theme` `'dark'`, `localStorage['spiele-theme']` `'dark'`; `light` → `'light'`; `auto` → `localStorage.getItem('spiele-theme') === null`; Segment folgt `Thema.gespeichert()` beim Öffnen. Am Ende Thema auf den Ausgangswert.
  - `'Einstellungen: Transparenz reduzieren gilt überall und bleibt gespeichert'`: `#einstGlas` klicken → `html.a-ohne-glas`, `localStorage['spiele-ohne-glas']` `'1'`, `Apfel.ohneGlas()` `true`; nochmal → Klasse weg, Schlüssel `null`.
  - `'Einstellungen: Demo nur, wenn der Demo-Schalter sichtbar ist, und synchron'`: `sessionStorage.removeItem('spiele-demo'); renderProfil()`, ohne `?demo` → `#einstSpiele` hidden; `Profil.setzeDemo(false); renderProfil()` → sichtbar, `#einstDemo.checked === false`; `#einstDemo` klicken → `Profil.demo() === true`, `.demo-toggle[aria-pressed]` folgt. Ausgangszustand wiederherstellen.
  - `'Einstellungen: Controller-Status und Tastenbelegung'`: ohne Pad Text „Kein Controller verbunden“; Pad wie in `controller.test.js` vortäuschen, `dispatchEvent(new Event('gamepadconnected'))` → „Verbunden: Xbox Wireless Controller“; `#einstBelegung` klicken → `#einstBelegungSeite` sichtbar mit Überschriften „Menüs“ und „Rikoschett“; `#einstZurueck` → Hauptansicht. `getGamepads` danach wiederherstellen.
  - `'Thema.setzen: null nimmt die Systemeinstellung'`: `Thema.setzen('dark')` → gespeichert `'dark'`; `Thema.setzen(null)` → `Thema.gespeichert() === null`.
- [ ] **Step 2:** Einzeltest lobby → FAIL.
- [ ] **Step 3: Implement** `Thema.setzen` in `thema.js`, `Apfel.ohneGlas` in `apfel/apfel.js` (Lesen beim Laden vor dem DOM-Schutz, mit `try` um `localStorage`), Sheet in `spiele.html`. Hell/Dunkel-Knopf und Demo-Knopf oben bleiben und bleiben synchron.
- [ ] **Step 4:** Einzeltest lobby grün, dann `EDGE=/usr/bin/google-chrome node tests/alle.mjs` (nur Säulenhalle darf rot sein).
- [ ] **Step 5: Doku** `docs/apfel.md`: Einstellungen (Schlüssel `spiele-ohne-glas`, `Thema.setzen`).
- [ ] **Step 6: Commit** „Startseite: Einstellungen (Darstellung, Demo, Controller)“.

### Abschluss

- [ ] Hochladen auf `claude/great-cannon-apj8im`, PR #9 aus dem Entwurfszustand holen (`gh api -X POST repos/sertywin/rikoschett/pulls/9/ccr/ready_for_review`), Beschreibung ergänzen, bei grünen Tests zusammenführen, live prüfen (Startseite: Avatar-Menü, Einstellungen, keine Fehler).
