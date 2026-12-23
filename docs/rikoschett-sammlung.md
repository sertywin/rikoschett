# Rikoschett – Sammlung

Hier sammelt sich über längere Zeit, was an Rikoschett auffällt. Erst sammeln, dann gebündelt angehen.
Jeder Eintrag: Datum, was, Beleg, **Sinn?** (ja / eher ja / später / nein) mit Begründung, Aufwand. Eigene Vorschläge von Claude sind mit *(Idee Claude)* markiert. Erledigtes nach unten unter „Erledigt“ schieben.

Belege „Simulation“: Computer (Stufe Schwer) gegen Computer, direkt im Spiel durchgerechnet, zufällige Karten.

## Fehler

### F4 · Rakete findet den unsichtbaren Geist (Demo) · 2026-12-10 · erledigt 2026-12-22
- **Behoben:** `nearestEnemy` überspringt mit Sichtprüfung den Demo-Geist; er zieht auch keine Kettenspur mehr und zeigt keine Verwirrungspunkte.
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
- **Geändert 2026-12-16 (Robins Wunsch):** Die Krone fällt beim Abschuss aufs Feld, statt zum Schützen zu springen. Je 8 Partien Computer gegen Computer zu zweit (alt → neu, Leicht/Mittel/Schwer): der Zweite holt 13,6/10,6/8,9 → 21,6/16,3/11,0 Punkte, Dauer 64/63/57 → 120/123/73 s.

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

### V6 · Ton-Knopf gibt es nur in der Demo · 2026-12-13 *(Idee Claude)*
- **Was:** Der Lautsprecher-Knopf oben rechts neben Tag/Nacht erscheint nur mit `?demo` (CSS `.ui-neu .sound-toggle`). Ohne Demo schaltet man den Ton nur mit `M` aus, und das steht nirgends sichtbar.
- **Beleg:** Angesehen 2026-12-13: Ohne Demo gibt es oben rechts einen Knopf, mit Demo zwei. In Hakenschlag gibt es den Ton-Knopf schon ohne Demo.
- **Sinn? Ja.** Am Spieleabend will man den Ton schnell aus- und anschalten, und ein Knopf ist dafür leichter zu finden als eine Taste. Das ist eine erprobte Demo-Funktion ohne Einfluss aufs Spiel.
- **Aufwand:** sehr klein.

### V7 · Tintenfresser stammt noch aus dem Papier-Look · 2026-12-13 *(Idee Claude)*
- **Was:** Name und Bild (wabernder Tintenklecks mit Zähnen) gehören zur alten Papier-und-Tinte-Welt. Auf dem Rummel ist er der einzige Rest davon, der im Spiel auftaucht.
- **Sinn? Eher ja, Geschmackssache.** Vorschlag: aus ihm eine **Krake** machen. Das ist ein klassisches Rummel-Fahrgeschäft, und Kraken haben Tinte, die Verbindung zum alten Namen bleibt also. An den Regeln ändert sich nichts.
- **Aufwand:** klein (Name, Zeichnung in `drawFresser`, Texte).

## Inhalte (neue Modi, Karten, Power-ups …)

### I1 · Partie-Rückblick am Ende · 2026-12-10 *(Idee Claude)*
- **Was:** Auf dem Siegerbild ein paar Zeilen wie „Bester Bandenschuss: Robin, 3 Abpraller“, „Eigentreffer: Computer 2 ×2“, „Längstes Überleben“.
- **Sinn? Ja.** Das gibt Gesprächsstoff am Spieleabend und ändert nichts an der Balance, also besteht keine Gefahr einer dominanten Strategie. Der Abpraller-Zähler je Kugel (`bn`) ist schon da.
- **Aufwand:** klein bis mittel.

### I3 · Karte mit runden Pollern (Autoscooter) · 2026-12-10, angepasst 2026-12-13 *(Idee Claude)*
- **Was:** Statt nur gerader Wände gibt es runde Hindernisse, an denen Kugeln schräg abprallen. Früher als „Tintenkleckse“ gedacht, auf dem Rummel passen gummierte Poller wie an der Autoscooter-Bahn besser.
- **Sinn? Eher ja, aber erst als kurzer Prototyp.** Alle Wände sind heute waagrecht oder senkrecht, Abpraller sind daher immer Spiegelwinkel, die man irgendwann auswendig kennt. Runde Hindernisse bringen neue Winkel. Risiko: Es fühlt sich zufällig an. Ob das passiert, zeigt nur Anspielen.
- **Aufwand:** hoch (Physik, Laser, KI-Bahnberechnung).

### I4 · Schießbude für einen allein · 2026-12-13 *(Idee Claude)*
- **Was:** Ein Modus ohne Gegner: Blechfiguren fahren auf einer Schiene hinter Wänden vorbei, du hast 60 s und triffst sie nur über Banden. Mehr Abpraller geben mehr Punkte, die Bestleistung wird gespeichert.
- **Sinn? Eher ja, aber nur als kurzer Prototyp.** Allein kann man Rikoschett heute nur gegen den Computer spielen. Die Markise von Rikoschett zeigt seit dem Umbau ohnehin die Bögen einer Schießbude, das Spielfeld ist also schon eine. Der Modus übt genau den Kern (Winkel). **Prüfung auf dominante Strategien:** Gibt es eine Stelle, von der aus jede Figur mit einer Bande erreichbar ist, wird der Modus zum Abspulen. Darum wechseln Karte und Schiene jede Runde.
- **Aufwand:** mittel.

### Abgelehnt (überlegt, aber ohne guten Grund)
- **Sudden Death in Klassisch** (Feld wird nach X s kleiner): In der Simulation dauert eine Runde im Schnitt etwa 22 s und keine hängt fest. Es gibt kein Problem, das das lösen müsste.
- **Power-up „Tintenwand“** (kurze Wand hinter sich ziehen) *(Idee Claude, verworfen)*: Es doppelt den Schild als Schutz, und bei Fahnenraub ließe sich damit die eigene Basis zumauern. Das wäre eine dominante Strategie.
- **Einfach mehr Power-ups:** Es gibt schon 14. Jedes neue macht die anderen seltener, und die Demo nimmt gerade eher welche heraus. Neues nur, wenn es ein altes ersetzt. **Ausnahme 2026-12-23 (Robins Entscheidung):** Klon und Zielvisier kamen für alle dazu, ohne dass etwas wegfällt (siehe I5). Für alles Weitere gilt die Regel wieder.

## Empfohlene Reihenfolge
1. ~~F1, F3, F5~~ erledigt
2. ~~F2~~ erledigt
3. Kleinigkeiten in einem Rutsch: F4 (Demo-Fehler), V6 (Ton-Knopf), V4 (Demo-Panzer abschalten oder neu), V5
4. I1, danach V3 (I2 ist erledigt)
5. V1, V2 und V7 nach dem Anspielen entscheiden, I3 und I4 nur als Prototyp

## Erledigt

### I5 · Klon und Zielvisier für alle · 2026-12-23
- **Was:** Beide lagen bisher nur mit `?demo` auf dem Feld. Jetzt kommen sie in jedem Spiel vor, der Klon halb so oft wie die anderen. Minen, 3-fach und alle übrigen Power-ups bleiben, es sind also 14 statt 12. Die anderen Demo-Regeln (unsichtbarer Geist, kürzerer Tintenfresser) bleiben in der Demo.
- **Gemessen:** Battle Royale mit zwölf Computern, Rechenzeit je Bild (Schwer/Extrem): ohne Klone 4,1/5,0 ms, mit vier Klonen 4,9/5,5 ms, mit zwölf 5,8/6,3 ms; 99 % der Bilder unter 13 ms. Den größten Teil machen die zusätzlichen Kugeln aus.

### I2 · Modus „Bande“: nur Abpraller treffen · 2026-12-10 *(Idee Claude)*
- **Was:** Eine Kugel trifft erst, wenn sie mindestens einmal abgeprallt ist. Direkte Schüsse prallen am Gegner wirkungslos ab oder verpuffen.
- **Sinn? Ja, als eigener Modus.** Der Spielname verspricht Querschläger, heute gewinnt aber oft der direkte Schuss. **Prüfung auf dominante Strategien:** Direkte Sichtlinie wird sicher, Stehenbleiben Auge in Auge hilft aber nicht, weil jede Bande trifft. Man muss also Winkel denken, und das ist genau der Kern. Risiko: Für Neulinge ist es schwer, deshalb nur als Modus und nicht als Standard.
- **Aufwand:** klein für die Regel, mittel für die KI (sie muss Schüsse mit 0 Abprallern verwerfen, das kann `aiTrace` schon zählen).
- **Erledigt 2026-12-23 (Robins Wunsch), gleich für alle:** Direkte Schüsse verpuffen. Power-ups nur Laser (auch erst ab der ersten Wand), 3-fach, Schild, Turbo, Verwirrung. Computer gegen Computer dauern Runden je nach Stufe 20 bis 40 % länger als in Klassisch (Schwer 28 statt 20 s), keine hing fest. Mehr Power-ups oder mehr geplante Abpraller änderten daran kaum etwas, darum blieb beides wie in Klassisch. Beim Schützen selbst landen mehr Treffer: auf Schwer 22 statt 8 %.

### F2 · Der Computer spielt Hügel und Fahnenraub nicht · 2026-12-10
- **Was:** Die KI kennt nur die Krone (König). Die Hügel-Zone und die Fahnen kommen in ihrer Zielwahl nicht vor. Sie jagt dort einfach Gegner.
- **Beleg:** Simulation, 5 Minuten je Partie: Fahnenraub endet 0:0 (keine einzige Fahne bewegt), Hügel 3:3 (nur zufällige Punkte im Vorbeifahren). Im Code (`aiSense`) gibt es nur das Ziel „Krone“.
- **Sinn? Ja, wichtig.** Betroffen sind „Gegen den Computer“ in zwei von sechs Modi, alle Plätze 3–6 (die fährt immer der Computer) und online aufgefüllte Plätze. Dort sind beide Modi im Moment sinnlos.
- **Vorschlag:** Wie bei der Krone ein Modusziel in `aiSense`: Hügel → zur Zone und darin bleiben, Fahnenraub → Fahne holen, heimbringen, eigene Fahne zurückholen. Die Stufen unterscheiden sich darin, wie konsequent sie das tun.
- **Aufwand:** mittel (KI-Tests in `tests/ki.test.js` ergänzen).
- **Erledigt 2026-12-13 (in der Demo):** neue Funktion `aiObjective`: Hügel → zur Zone, darin stehen bleiben und zum Gegner drehen; Fahnenraub → gegnerische Fahne holen, mit Beute heim (ohne für Fernschüsse anzuhalten), eigene liegende Fahne zurückholen, Fahnendieb jagen. Die Stufen verfolgen das Ziel unterschiedlich konsequent (`obj` in `AI_LEVELS`: Leicht 55 %, Mittel 80 %, Schwer 95 %, Extrem immer). Ohne Demo bleibt alles wie bisher.
- **Gemessen:** Gegen einen Menschen, der nichts tut, gewinnt der Computer jetzt beide Modi. Hügel bis 5: Leicht 73 s, Mittel 35 s, Schwer 29 s. Fahnenraub bis 3: Leicht 83 s, Mittel 59 s, Schwer 54 s. Vorher kam in 5 Minuten keine Fahne an. Computer gegen Computer (Schwer) erobert etwa alle 50 s eine Fahne; auf niedrigen Stufen schießen sie sich vor allem gegenseitig ab.
- **Tests:** vier neue in `tests/ki.test.js` (Zone halten und punkten, Fahne erobern, Zielwahl mit und ohne Beute, ohne Demo kein Modusziel).
- **Fest übernommen 2026-12-22 (Robins Wunsch):** gilt jetzt für alle. Nachgemessen gegen einen stillstehenden Menschen (je 10 Partien): Hügel im Mittel Leicht 68 s, Mittel 37 s, Schwer 30 s, Extrem 29 s; Fahnenraub Leicht 88 s, Mittel 70 s, Schwer 79 s, Extrem 72 s.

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
- **Erledigt 2026-12-10:** Krone liegt genau in der Mitte, wenn dort Platz ist, sonst zufällig auf einer der gleich nahen Zellen. Nachgeprüft in 40 Partien: 23× Mitte, 9× links, 8× rechts; die Krone holte zuerst Blau 18×, Rot 22×. Test „König: Krone startet fair …“. Nachgeprüft 2026-12-13 im Rummel-Stand: Die Computer brauchen bis zur ersten Krone nicht länger als vorher (im Schnitt 12,4 s, vorher 12,3 s).

### F5 · Beschreibung veraltet: Klon und Zielvisier · 2026-12-10
- **Was:** `docs/rikoschett.md` sagt „Klon 15 s“ und „Zielvisier: ganze Schussbahn mit allen Abprallern“. Im Spiel sind es seit Commit a8f5161 30 s und eine Bahn nur bis zur ersten Wand.
- **Sinn? Ja.** Zwei Minuten Arbeit, und wer liest, wird nicht in die Irre geführt.
- **Aufwand:** sehr klein.
- **Erledigt 2026-12-10:** `docs/rikoschett.md` berichtigt.
