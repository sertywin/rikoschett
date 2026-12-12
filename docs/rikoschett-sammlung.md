# Rikoschett – Sammlung

Hier sammelt sich über längere Zeit, was an Rikoschett auffällt. Erst sammeln, dann gebündelt angehen.
Jeder Eintrag: Datum, was, Beleg, **Sinn?** (ja / eher ja / später / nein) mit Begründung, Aufwand. Eigene Vorschläge von Claude sind mit *(Idee Claude)* markiert. Erledigtes nach unten unter „Erledigt“ schieben.

Belege „Simulation“: Computer (Stufe Schwer) gegen Computer, direkt im Spiel durchgerechnet, zufällige Karten.

## Fehler

### F2 · Der Computer spielt Hügel und Fahnenraub nicht · 2026-12-10
- **Was:** Die KI kennt nur die Krone (König). Die Hügel-Zone und die Fahnen kommen in ihrer Zielwahl nicht vor. Sie jagt dort einfach Gegner.
- **Beleg:** Simulation, 5 Minuten je Partie: Fahnenraub endet 0:0 (keine einzige Fahne bewegt), Hügel 3:3 (nur zufällige Punkte im Vorbeifahren). Im Code (`aiSense`) gibt es nur das Ziel „Krone“.
- **Sinn? Ja, wichtig.** Betroffen sind „Gegen den Computer“ in zwei von sechs Modi, alle Plätze 3–6 (die fährt immer der Computer) und online aufgefüllte Plätze. Dort sind beide Modi im Moment sinnlos.
- **Vorschlag:** Wie bei der Krone ein Modusziel in `aiSense`: Hügel → zur Zone und darin bleiben, Fahnenraub → Fahne holen, heimbringen, eigene Fahne zurückholen. Die Stufen unterscheiden sich darin, wie konsequent sie das tun.
- **Aufwand:** mittel (KI-Tests in `tests/ki.test.js` ergänzen).

### F4 · Rakete findet den unsichtbaren Geist (Demo) · 2026-12-10
- **Was:** Im Demo-Modus ist der Geist „ganz unsichtbar“, und auch der Tintenfresser sieht ihn nicht. Die Rakete lenkt aber trotzdem auf ihn zu (`nearestEnemy` mit Sichtprüfung, ohne Geist-Prüfung).
- **Sinn? Ja.** Eine Regel („unsichtbar“) sollte für alles gelten, sonst verrät die Rakete, wo der Geist ist.
- **Aufwand:** klein.

## Verbesserungen

### V1 · Hügel: Fortschritt bleibt stehen, wenn man die Zone verlässt · 2026-12-10
- **Was:** Wer 3,9 s in der Zone war, rausfährt und später zurückkommt, punktet nach 0,1 s. Nur Sterben setzt den Fortschritt zurück.
- **Sinn? Eher ja, aber Geschmackssache.** Der Modus heißt „halten“, belohnt aber kurzes Hineinhuschen. Gerade zu zweit wird so das Verdrängen weniger wichtig.
- **Vorschlag (Demo):** Außerhalb der Zone schrumpft der Fortschritt langsam (z. B. halb so schnell, wie er wächst). Erst anspielen, dann entscheiden.
- **Aufwand:** klein.

### V2 · König wird schnell durch die erste Krone entschieden · 2026-12-10
- **Was:** Simulation zu zweit: drei von vier Partien enden 30:0, Dauer rund 50 s. Wer die Krone zuerst hat und 30 s überlebt, gewinnt.
- **Sinn? Später.** Zuerst F3 beheben (die Krone liegt ja immer näher bei Blau) und dann neu messen. Computer gegen Computer ist außerdem nicht gleich Mensch gegen Mensch. Regeln jetzt umzubauen hieße, auf einen Messfehler hin zu ändern.
- **Nachgemessen nach F3 (2026-12-10):** Jetzt gerecht (4:2 Siege nach Seite), aber 3 von 6 Partien enden weiterhin 30:0, Dauer 40–70 s. Die erste Krone entscheidet also auch ohne den Fehler oft. **Sinn jetzt: eher ja**, vorher aber einmal mit Menschen anspielen.
- **Mögliche Richtung, falls es bleibt:** Der König fährt etwas langsamer oder kann keine Power-ups aufnehmen. Dann ist die Krone ein Vorteil mit spürbarem Preis.

### V3 · Mehr als zwei Menschen an einem Gerät (Gamepads) · 2026-12-10 *(Idee Claude)*
- **Was:** Gamepads werden nur für Platz 1 und 2 gelesen, die Plätze 3–6 fährt immer der Computer.
- **Sinn? Ja.** Für den Spieleabend am Fernseher ist „vier Leute, vier Controller“ der naheliegende Fall. Die Teams (2 gegen 2) gibt es schon, sie lassen sich lokal aber nur mit Computern füllen.
- **Vorschlag (Demo):** Jedes verbundene Gamepad bekommt einen Platz. Im Menü unter „Wer spielt?“ steht, wie viele Menschen erkannt sind.
- **Aufwand:** mittel.

### V4 · Demo-Panzer passen nicht zum Rummel · 2026-12-13 *(Idee Claude)*
- **Was:** Mit `?demo` zeichnet Rikoschett die Panzer aus `bilder/panzer-*.png`: gemalte Buntstift-Bilder in den alten Papierfarben. Sie wirken auf dem Rummel fremd, und ihre Farben weichen leicht von den neuen Spielerfarben ab.
- **Beleg:** Angesehen auf der Live-Seite mit `?demo` (2026-12-13); im Code in `tankBody`.
- **Sinn? Ja.** Die Panzer sind das, worauf man im Spiel die ganze Zeit schaut. Entweder abschalten (dann gelten die gezeichneten Rummel-Panzer, ein Einzeiler) oder neue Bilder im Rummel-Stil.
- **Aufwand:** klein (abschalten) bis mittel (neue Bilder).

### V5 · Menü-Kopf etwas eng · 2026-12-13 *(Idee Claude)*
- **Was:** Unter dem Leuchtschild „RIKOSCHETT“ klebt die Unterzeile fast am Schild, und „1 Wer spielt?“ sitzt dicht auf den Kacheln (gesehen bei 1280 × 720).
- **Sinn? Eher ja.** Reiner Feinschliff, aber man sieht es in jedem Menü.
- **Aufwand:** klein.

## Inhalte (neue Modi, Karten, Power-ups …)

### I1 · Partie-Rückblick am Ende · 2026-12-10 *(Idee Claude)*
- **Was:** Auf dem Siegerbild ein paar Zeilen wie „Bester Bandenschuss: Robin, 3 Abpraller“, „Eigentreffer: Computer 2 ×2“, „Längstes Überleben“.
- **Sinn? Ja.** Das gibt Gesprächsstoff am Spieleabend und ändert nichts an der Balance, also besteht keine Gefahr einer dominanten Strategie. Der Abpraller-Zähler je Kugel (`bn`) ist schon da.
- **Aufwand:** klein bis mittel.

### I2 · Modus „Bande“: nur Abpraller treffen · 2026-12-10 *(Idee Claude)*
- **Was:** Eine Kugel trifft erst, wenn sie mindestens einmal abgeprallt ist. Direkte Schüsse prallen am Gegner wirkungslos ab oder verpuffen.
- **Sinn? Ja, als eigener Modus.** Der Spielname verspricht Querschläger, heute gewinnt aber oft der direkte Schuss. **Prüfung auf dominante Strategien:** Direkte Sichtlinie wird sicher, Stehenbleiben Auge in Auge hilft aber nicht, weil jede Bande trifft. Man muss also Winkel denken, und das ist genau der Kern. Risiko: Für Neulinge ist es schwer, deshalb nur als Modus und nicht als Standard.
- **Aufwand:** klein für die Regel, mittel für die KI (sie muss Schüsse mit 0 Abprallern verwerfen, das kann `aiTrace` schon zählen).

### I3 · Karte mit runden Tintenklecksen · 2026-12-10 *(Idee Claude)*
- **Was:** Statt nur gerader Wände gibt es runde Hindernisse, an denen Kugeln schräg abprallen.
- **Sinn? Eher ja, aber erst als kurzer Prototyp.** Alle Wände sind heute waagrecht oder senkrecht, Abpraller sind daher immer Spiegelwinkel, die man irgendwann auswendig kennt. Runde Hindernisse bringen neue Winkel und passen zum Tinte-auf-Papier-Look. Risiko: Es fühlt sich zufällig an. Ob das passiert, zeigt nur Anspielen.
- **Aufwand:** hoch (Physik, Laser, KI-Bahnberechnung).

### Abgelehnt (überlegt, aber ohne guten Grund)
- **Sudden Death in Klassisch** (Feld wird nach X s kleiner): In der Simulation dauert eine Runde im Schnitt etwa 22 s und keine hängt fest. Es gibt kein Problem, das das lösen müsste.
- **Power-up „Tintenwand“** (kurze Wand hinter sich ziehen) *(Idee Claude, verworfen)*: Es doppelt den Schild als Schutz, und bei Fahnenraub ließe sich damit die eigene Basis zumauern. Das wäre eine dominante Strategie.
- **Einfach mehr Power-ups:** Es gibt schon 14. Jedes neue macht die anderen seltener, und die Demo nimmt gerade eher welche heraus. Neues nur, wenn es ein altes ersetzt.

## Empfohlene Reihenfolge
1. ~~F1, F3, F5~~ erledigt
2. F2: macht zwei Modi gegen den Computer erst spielbar
3. F4 (Demo-Fehler, klein)
4. I1, danach V3, dann I2 als Demo
5. V1 und V2 nach dem Anspielen entscheiden, I3 nur als Prototyp

## Erledigt

### F1 · „Punkt für …“ angesagt, aber kein Punkt vergeben · 2026-12-10
- **Was:** In Klassisch und Chaos steht 1,4 s vor Rundenende „Punkt für Spieler 1“. Stirbt der Sieger in dieser Zeit noch (eigener Abpraller, letzte gegnerische Kugel, Mine), bekommt niemand den Punkt. Die Ansage war dann falsch.
- **Beleg:** nachgestellt: Computer abgeschossen, Ansage „Punkt für Spieler 1“, danach eigener Treffer → Stand 0:0, nächste Runde.
- **Sinn? Ja.** Was das Spiel ansagt, muss stimmen, sonst fühlt es sich wie Betrug an.
- **Vorschlag:** Den Punkt bekommt, wer angesagt wurde (`lastRoundWinner` in `finishRound` verwenden). So bleiben die Regeln gleich, nur die Ansage gilt.
- **Aufwand:** klein.
- **Erledigt 2026-12-10:** `finishRound` gibt den Punkt an `lastRoundWinner` (neue Hilfsfunktion `roundWinner`). Test „Klassisch: wer als Sieger angesagt ist, behält den Punkt …“. Nachgeprüft: Stand jetzt 1:0.

### F3 · Die Krone startet immer auf der blauen Seite · 2026-12-10
- **Was:** `crownHome` nimmt von den vier gleich nahen Zellen um die Feldmitte immer die erste (oben links). Damit liegt die Krone stets auf der Hälfte von Spieler 1.
- **Beleg:** Auf allen Karten bei (590, 346) statt in der Mitte (640, 396). Simulation: Blau holt die Krone zuerst in 13 von 20 Partien, auch auf der Spiegel-Karte, die für beide gleich sein soll.
- **Sinn? Ja.** Im König-Modus entscheidet die erste Krone viel (siehe V2), das darf nicht vom Platz abhängen.
- **Vorschlag:** Unter den gleich nahen Zellen zufällig wählen oder die Krone genau in die Mitte legen, wenn dort keine Wand ist.
- **Aufwand:** klein.
- **Erledigt 2026-12-10:** Krone liegt genau in der Mitte, wenn dort Platz ist, sonst zufällig auf einer der gleich nahen Zellen. Nachgeprüft in 40 Partien: 23× Mitte, 9× links, 8× rechts; die Krone holte zuerst Blau 18×, Rot 22×. Test „König: Krone startet fair …“.

### F5 · Beschreibung veraltet: Klon und Zielvisier · 2026-12-10
- **Was:** `docs/rikoschett.md` sagt „Klon 15 s“ und „Zielvisier: ganze Schussbahn mit allen Abprallern“. Im Spiel sind es seit Commit a8f5161 30 s und eine Bahn nur bis zur ersten Wand.
- **Sinn? Ja.** Zwei Minuten Arbeit, und wer liest, wird nicht in die Irre geführt.
- **Aufwand:** sehr klein.
- **Erledigt 2026-12-10:** `docs/rikoschett.md` berichtigt.
