# Controller und Touch fürs iPad, Avatar-Menü mit Einstellungen

## Absicht

Die Spielesammlung soll auf dem iPad spielbar sein. Rikoschett und Hakenschlag mit einem Controller (Xbox, PlayStation,
MFi), und zwar ohne ihn zwischendurch wegzulegen: von der Startseite über die Menüs bis zur Revanche. Die übrigen
Spiele (Rauswurf, Größen, Querschläger) per Finger. Dazu kommt jetzt schon ein Menü am Avatar oben rechts auf der
Startseite, das in die Einstellungen führt. Es soll von Anfang an mit dem Controller bedienbar sein.

## Ziele

1. Ein Tipp auf den Avatar öffnet ein Aufklappmenü, darin „Einstellungen“. Die Einstellungen sind ein Sheet.
2. Alle HTML-Menüs und Sheets der Sammlung lassen sich mit dem Controller bedienen (zentral in `apfel.js`).
3. Rikoschett: auch das Canvas-Menü, Pause und Ende komplett mit dem Controller.
4. Hakenschlag: Spiel, Menü, Pause und Ende komplett mit dem Controller, Zielen mit dem rechten Stick.
5. Rauswurf: auf Touch-Geräten eine Bildschirmsteuerung für einen Spieler, dazu ein Pause-Knopf im Spiel.
6. Größen und Querschläger: Feinschliff für Touch.

## Nicht-Ziele

- Kein „Profil bearbeiten“ im Avatar-Menü (ausdrücklicher Wunsch). Name und Figur bleiben wie heute in der
  Profilgruppe der Startseite.
- Kein Controller für Rauswurf, Größen, Querschläger im Spiel. Die zentrale Menübedienung wirkt dort trotzdem
  (sie ist nicht abschaltbar pro Seite), stört aber nicht.
- Kein lokales Mehrspieler mit mehreren Controllern in Hakenschlag (das Spiel hat lokal nur einen Menschen).
- Keine Tastenbelegung zum Umstellen.
- Kein Touch für Rikoschett und Hakenschlag im Spiel (dort Controller oder Tastatur).

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)

- Man muss mit Controller in der Hand doch aufs iPad tippen, um eine Runde zu starten oder neu zu starten.
- Der Controller bedient das Menü und gleichzeitig das Spiel (A startet und schießt sofort, Stick scrollt die Seite
  im Spiel).
- Tastatur- und Mausspieler am Rechner merken etwas Störendes (Fokusring springt herum, Seite scrollt beim Spielen).
- Bildschirmsteuerung erscheint auf dem Rechner mit Maus.
- Bestehende Gamepad-Steuerung von Rikoschett im Spiel ändert sich.

## Rahmen

- Einzelne HTML-Seiten ohne Build, gemeinsames Aussehen in `apfel/apfel.css` und `apfel/apfel.js` (Apfel-Look,
  `docs/apfel.md`). Neue Bausteine im Apfel-Stil (iOS 26).
- Safari auf iPadOS meldet einen Controller erst nach dem ersten Tastendruck darauf (`gamepadconnected`).
- Gamepad-Knöpfe nach „standard mapping“: 0 A, 1 B, 2 X, 3 Y, 4 L1, 5 R1, 6 L2, 7 R2, 8 Select, 9 Start,
  10 L3, 11 R3, 12 bis 15 Steuerkreuz hoch, runter, links, rechts. Achsen 0/1 linker Stick, 2/3 rechter Stick.
- Formklau lädt `plan.css`, `plan.js`, `profil.js` von hier: nicht umbenennen, nichts brechen. Formklau lädt auch
  `apfel.js`, bekommt die Menübedienung also mit. Formklau liest selbst keine Gamepads; wer dort einen Controller
  drückt, bewegt nur den Fokus. Das ist hinnehmbar; Formklau kann später `Apfel.controller.menue(false)` im Spiel
  aufrufen (eigener PR dort, nicht Teil dieser Reihe).
- Tests: `node tests/alle.mjs` (Node-Tests und Seiten-Tests in Headless-Chrome). Gamepads lassen sich dort über
  ein überschriebenes `navigator.getGamepads` vortäuschen.
- Kein Gedankenstrich in Texten der Oberfläche.

## Wege (besprochen)

- **A. Controller überall, zentral (gewählt).** Einmal in `apfel.js` gebaut, gilt für alle HTML-Menüs; Rikoschett
  bekommt dasselbe Prinzip über seine Liste von Klickflächen auf dem Canvas. Mehr Aufwand vorab, dafür legt man den
  Controller nie weg und es fühlt sich überall gleich an.
- B. Jede Seite legt ihre Menüreihenfolge selbst fest: mehr Kontrolle, mehr Arbeit, uneinheitlich.
- C. Controller nur im Spiel, Menüs per Finger: am billigsten, aber man greift zwischen den Runden zum iPad.

## Entwurf

### 1. Avatar-Menü und Einstellungen (spiele.html)

- Ein Tipp (oder A) auf den Avatar öffnet ein **Aufklappmenü** direkt unter dem Avatar, rechtsbündig, im Stil eines
  iOS-Menüs (Glas, Radius wie iOS, Zeilen 44 hoch). Kopf: Figur und Name (ohne Profil: „Kein Profil“). Darunter eine
  Zeile **„Einstellungen“** mit Zahnrad-Symbol. Schließt bei Tipp daneben, Esc oder B.
- Ohne Profil bleibt der Avatar das graue Personensymbol und öffnet dasselbe Menü.
- Der heutige Sprung zum Namensfeld fällt weg.
- **Einstellungen** sind ein `.a-sheet` (wächst durch das vorhandene Morphing aus dem Menü), Titel „Einstellungen“,
  Knopf „Fertig“ oben rechts. Gruppen:
  - **Darstellung:** Segmente „Automatisch · Hell · Dunkel“ (Automatisch = Systemeinstellung, heute schon das
    Verhalten von `thema.js`, wenn nichts gespeichert ist). Schalter „Transparenz reduzieren“ (setzt `a-ohne-glas`
    auf allen Seiten, weil Safari die Systemeinstellung nicht zuverlässig meldet).
  - **Spiele:** Schalter „Demo-Funktionen“, genau wie der heutige Demo-Knopf: nur sichtbar, wenn der Demo-Knopf
    heute sichtbar wäre (Tab einmal mit `?demo` geöffnet), und gilt wie heute nur für diesen Tab (`sessionStorage`).
    Ist er nicht sichtbar, entfällt die Gruppe „Spiele“ ganz. *(Entscheidung des Entwurfs: die Demo bleibt versteckt.)*
  - **Controller:** Zeile mit Status („Verbunden: <Name>“ oder „Kein Controller. Drück eine Taste am Controller.“)
    und eine Zeile „Tastenbelegung“, die ein zweites Blatt mit der Belegung für Menüs, Rikoschett und Hakenschlag zeigt.
- Gespeichert in `localStorage`, gültig auf allen Seiten: Thema wie heute unter `spiele-theme`, Transparenz unter
  `spiele-ohne-glas` (wird von `apfel.js` beim Laden jeder Seite angewendet).
- Die einzelnen Knöpfe für Hell/Dunkel und Demo auf der Startseite bleiben (schneller Zugriff), sie bleiben synchron.

### 2. Controller in Menüs (apfel.js, für alle Seiten)

- `apfel.js` fragt Gamepads in einer eigenen Schleife ab (`requestAnimationFrame`), aber nur, solange einer
  verbunden ist, und nur, solange die Seite sagt, dass Menü ist (siehe unten).
- **Richtung** (Steuerkreuz oder linker Stick, Stick mit Totzone und Wiederholung beim Halten wie bei Tasten, z. B.
  erst nach 400 ms, dann alle 120 ms): Fokus springt zum nächsten sichtbaren, bedienbaren Element in dieser
  Richtung (räumliche Navigation über `getBoundingClientRect`). Bedienbar: Buttons, Links, Inputs, Kacheln,
  Segmente, Schalter, Elemente mit `tabindex`. Innerhalb eines offenen Sheets oder Menüs bleibt der Fokus darin.
  Das fokussierte Element wird bei Bedarf in den sichtbaren Bereich gescrollt.
- **A** = Klick auf das fokussierte Element (bei Segmenten/Radios: auswählen; bei Schaltern: umschalten; bei
  Textfeldern: Fokus, die iPad-Tastatur erscheint).
- **B** = zurück: offenes Menü oder Sheet schließen (wie Esc), sonst nichts.
- **Start** = den Los-Knopf der Seite drücken (`.a-los` Hauptknopf), wenn einer sichtbar ist.
- **Eine Regel überall, auch in Pause und Ende:** A klickt immer das fokussierte Element. Öffnet sich Pause oder
  Ende, liegt der Fokus schon auf der Hauptaktion (Weiter bzw. Revanche/Nochmal), also wirkt A sofort wie gewohnt.
  B ist immer „zurück“ (Sheet schließen, in der Pause: weiter spielen; im Ende: zum Menü). Alle anderen Ziele
  (Alle Spiele, Neu starten, Karte wechseln, Leiste oben) erreicht man mit dem Steuerkreuz.
  *(Entscheidung des Entwurfs, damit sich beide Controller-Spiele gleich anfühlen.)*
- Fokusring: der vorhandene blaue Ring (`:focus-visible`). Er erscheint erst, wenn der Controller benutzt wird;
  mit Maus oder Finger bleibt alles wie heute.
- Erster Druck ohne Fokus: Fokus auf den Los-Knopf, sonst auf das erste bedienbare Element oben links.
- **Spiel läuft:** Seiten schalten die Menübedienung ab, solange gespielt wird
  (`Apfel.controller.menue(false)`), und wieder an im Menü, in Pause und Ende. Ohne Aufruf ist sie an.
- **Kein Doppeltreffer:** Ein Knopfdruck, der das Menü verlässt (z. B. A auf „Los“), darf im Spiel nicht sofort
  als Schuss ankommen. Das Spiel wertet nur Knöpfe aus, die nach dem Wechsel neu gedrückt wurden.
- Hinweis beim ersten Verbinden: kleine Glas-Meldung unten „Controller verbunden“ (2 s), entfällt bei
  „Bewegung reduzieren“ nicht, nur ihre Animation.

### 3. Rikoschett (index.html)

- **Im Spiel bleibt alles wie heute** (linker Stick, Steuerkreuz, A/R1/R2 schießen, Start Pause, bis zu zwei
  Controller für zwei Spieler).
- **Canvas-Menü:** Steuerkreuz/Stick wandert durch die Klickflächen (`hotspots`) räumlich, die gewählte Fläche
  bekommt denselben blauen Fokusring wie im HTML. A = Klick auf die Fläche. Start = Los. B schließt offene Fenster
  (Steuerung, Power-ups). Die HTML-Leiste oben (Zurück, Demo, Steuerung, Power-ups, Ton, Hell/Dunkel) ist von dort
  aus erreichbar, wenn man oben über den Rand hinaus drückt (und umgekehrt). Online-Lobby (HTML-Sheet) über die
  zentrale Menübedienung.
- **Pause und Ende:** nach der allgemeinen Regel aus Abschnitt 2. Die Klickflächen von Pause und Ende (Weiter,
  Menü, Revanche, Lobby) sind per Steuerkreuz erreichbar, der Fokus liegt beim Öffnen auf Weiter bzw. Revanche,
  B = Weiter (Pause) bzw. Menü (Ende). Start in der Pause = weiter (wie heute).
- Angezeigte Hinweise und Tastenkappen auf dem Canvas zeigen Controller-Symbole statt Tasten, solange zuletzt der
  Controller benutzt wurde (z. B. „Ⓐ Los“ statt „Leertaste“).

### 4. Hakenschlag (hakenschlag.html)

- **Belegung im Spiel:**
  - Linker Stick oder Steuerkreuz links/rechts: laufen.
  - A: springen (Doppelsprung), L1 auch.
  - Rechter Stick: zielen (Richtung des Sticks, ohne Totzone-Zappeln; losgelassen bleibt die letzte Richtung).
  - R2: schießen (halten), L2: Haken (drücken und halten wie rechte Maustaste).
  - R1 / Y: nächste Waffe, X: letzte Waffe (wie Q).
  - Start: Pause, Select (oder Touchpad-Taste) halten: Punktestand (wie Tab).
- Die Kamera schaut wie bei der Maus ein Stück in die Zielrichtung.
- Wird der Controller benutzt, gilt er; bewegt man die Maus, gilt wieder die Maus (zuletzt benutzt gewinnt).
- Menü, Pause, Ende und Online-Sheets über die zentrale Menübedienung. Pause und Ende bekommen B = zurück wie Esc.
- Tipps im Spiel und die Tastentabelle zeigen Controller-Belegung, solange zuletzt der Controller benutzt wurde.

### 5. Rauswurf: Touch (rauswurf.html)

- Nur auf Geräten mit Touch (`pointer: coarse`), sonst unsichtbar.
- **Bildschirmsteuerung für einen Spieler** (Blau) im laufenden Spiel, halbdurchsichtiges Glas, damit das Spielfeld
  sichtbar bleibt:
  - Links unten ein Steuerfeld: Daumen nach links/rechts = laufen, nach unten = durch Plattformen fallen bzw. mit
    Schießen schräg nach unten zielen. Das Feld erscheint dort, wo der Daumen aufsetzt (linke Bildhälfte).
  - Rechts unten zwei große runde Knöpfe: **Springen** (halten springt höher, Doppelsprung) und **Schießen** (halten).
  - Oben ein **Pause-Knopf** (Glas-Kreis 44), auch mit Maus sichtbar, weil es heute gar keinen gibt.
- Die Bildschirmsteuerung steuert **den Menschen an diesem Gerät**, also auch Rot, wenn man online als Gast
  mitspielt (die Touch-Eingabe geht dann wie die Tasten in das Senden an den Gastgeber).
  *(Entscheidung des Entwurfs, damit man vom iPad aus online mitspielen kann.)*
- **Meine Entscheidung (noch korrigierbar):** Touch steuert nur einen Spieler. „Zu zweit an einem Gerät“ bleibt
  bei Tastatur; auf Touch-Geräten ohne Tastatur wird bei „Mensch“ als Gegner ein Hinweis gezeigt, dass Spieler 2
  eine Tastatur braucht.
- Mehrfachberührung: Steuerfeld und Knöpfe gleichzeitig (Laufen und Springen und Schießen).
- Canvas: `touch-action:none`, kein Markieren, kein Lupen-Menü, kein Doppeltipp-Zoom.
- Tastentabelle im Menü und in der Pause zeigt auf Touch-Geräten die Bildschirmsteuerung statt Tasten.

### 6. Größen und Querschläger: Feinschliff

- Querschläger: Tippflächen auf mindestens 44 hoch (Chips, Ziele), Hover nur bei `(hover:hover)`,
  `touch-action:manipulation` gegen Doppeltipp-Zoom.
- Größen: Tastenhinweis-Zeile auf Touch-Geräten ausblenden (nicht erst ab 640 px Breite); Plus und Minus auch
  gedrückt halten (wiederholt).
- Allgemein in `apfel.css`: `touch-action:manipulation` auf Knöpfen, Hover-Effekte nur bei `(hover:hover)`, wo
  sie auf dem iPad nach dem Tippen hängen bleiben.

## Reihenfolge (je ein Pull Request)

1. Avatar-Menü, Einstellungen, zentrale Controller-Menübedienung.
2. Rikoschett.
3. Hakenschlag.
4. Rauswurf-Touch.
5. Feinschliff Größen, Querschläger, allgemein.

## Dem Bauenden überlassen

- Genaue Maße und Glas-Stufen der neuen Bausteine (im Rahmen von `docs/apfel.md`).
- Algorithmus der räumlichen Navigation (z. B. Winkel und Abstand gewichtet).
- Ob Controller-Symbole als Text (Ⓐ) oder als kleine gezeichnete Kreise erscheinen.
- Wie die Tests Gamepads vortäuschen.
