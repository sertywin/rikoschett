# Kurvenkratzer: Rennen auf Karopapier

## Warum

Robin will ein neues Spiel für die Sammlung. Aus neun Vorschlägen hat er **Kurvenkratzer** gewählt: ein Autorennen auf Karopapier, bei dem jedes Auto Schwung hat und alle gleichzeitig und verdeckt ihren nächsten Punkt wählen. Es soll **pur mit Rempeln** sein (keine Extras), auf **festen, von Hand gebauten Strecken** gefahren werden und **allein gegen Bots** sowie **online** spielbar sein, auch ohne Reden.

Hintergrund aus früheren Entscheidungen: Jede Entscheidung braucht einen spürbaren Grund, das Ziel muss greifbar sein (hier: zuerst über die Ziellinie). Neues kommt zuerst hinter `?demo`. Querschläger wurde aus dem Startmenü wieder herausgenommen; deshalb kommt Kurvenkratzer erst ins Startmenü, wenn Robin es sagt.

## Ziele

- **Ein Rennen auf Karopapier** mit den Regeln unten, fünf festen Strecken und 2 bis 4 Autos.
- **Allein gegen Bots:** 1 bis 3 Bots, Stärke „einfach“ oder „schwer“.
- **Online:** 2 bis 4 Menschen über Code oder Link, freie Plätze auf Wunsch mit Bots; 10 Sekunden pro Zug; wer geht, wird durch einen Bot ersetzt.
- **Bedienung:** Klick oder Tippen auf einen der neun Zielkreise, oder Tasten `Q W E / A S D / Y X C` bzw. Nummernblock `7 8 9 / 4 5 6 / 1 2 3` (Mitte = einfach weiterrollen).
- **Look:** Karopapier, jedes Auto ein Punkt in seiner Farbe mit Bleistiftspur, Bande als dicker Tintenstrich, im Papier-und-Tinte-System der Sammlung.
- **Profil und Abend-Wertung** wie in den anderen Spielen der Demo.
- **Getestet:** Regeln mit schnellen Node-Tests, Seite mit dem Browser-Testrahmen, Online mit zwei Browsern.

## Nicht-Ziele

- Extras wie Ölflecken, Abkürzungen, Boost.
- Zufällige oder selbst gebaute Strecken, Streckeneditor.
- Mehrere Menschen an einem Gerät.
- Mehrere Runden pro Rennen, Meisterschaft über mehrere Rennen.
- Ton.
- Karte im Startmenü und Abstimmung in der Lobby (kommt erst auf Robins Wort, siehe unten).

## Anti-Ziele

- Ein Startplatz ist klar im Vorteil, oder eine Strecke ist kaum schaffbar.
- Ein Spieler sieht vor dem Aufdecken, wohin ein anderer fährt.
- Das Rennen hängt, weil jemand nicht wählt oder weg ist.
- Das Ergebnis eines Zugs hängt von der Reihenfolge ab, in der Wahlen eingetroffen sind.

## Regeln

**Raster.** Gefahren wird auf den Kreuzungspunkten des Karopapiers (ganzzahlige Koordinaten). Ein Auto hat einen Ort `p` und einen Schwung `v` (der Schritt seines letzten Zugs). Beim Start ist `v = (0, 0)`.

**Zug.** Der Zielpunkt ohne Lenken ist `p + v`. Jeder wählt einen der neun Punkte `p + v + d` mit `d` in `{-1, 0, 1}²`. Alle wählen verdeckt; erst wenn alle gewählt haben (oder die Zeit um ist), fahren alle gleichzeitig. Der neue Schwung ist der gefahrene Schritt.

**Bande.** Jede Strecke ist ein Band zwischen einer äußeren und einer inneren Begrenzung (geschlossene Linienzüge). Schneidet oder berührt die Fahrstrecke von `p` zum Zielpunkt eine Begrenzung, oder liegt der Zielpunkt außerhalb, **kracht** das Auto: Die Fahrstrecke wird Kästchen für Kästchen abgegangen (Rasterpunkte entlang der Linie, wie beim Zeichnen einer Linie auf Karopapier, Bresenham). Das Auto steht am letzten dieser Punkte, der noch sicher auf der Strecke liegt (nicht hinter der Bande, nicht auf ihr). So bringt jeder Krach das Auto ungefähr gleich weit vor die Bande, egal in welchem Winkel es fährt. `v` wird `(0, 0)`, und es **setzt den nächsten Zug aus** (es wählt nicht, es bleibt stehen).

**Rempeln.** Landen nach dem Zug (nach dem Krachen) zwei oder mehr Autos auf demselben Punkt, bleibt das **schnellste** dort (größte Länge von `v`; bei Gleichstand das, dessen Startplatz weiter vorn ausgelost wurde). Jedes andere wird **ein Kästchen** weggeschubst, in die Richtung des schnellsten (Vorzeichen der Komponenten seines Schwungs; ist der `(0, 0)`, in Fahrtrichtung der Strecke an dieser Stelle). Der Schwung des Geschubsten bleibt. Läge der neue Punkt außerhalb oder auf der Bande, kracht der Geschubste stattdessen (bleibt auf dem gemeinsamen Punkt, `v = (0, 0)`, setzt aus). Es gibt keine Kettenreaktion: Landet ein Geschubster auf einem besetzten Punkt, teilen sie sich den Punkt. Fahrstrecken, die sich nur kreuzen, sind kein Rempeln.

**Reihenfolge eines Zugs.** 1. Alle fahren ihre gewählte Strecke; dabei werden Krach, Kontrollpunkte und Ziellinie **auf der gefahrenen Strecke** geprüft. 2. Danach wird gerempelt. Das Rempeln verschiebt nur noch Orte: Es nimmt keinen Zieldurchgang weg und schafft keinen (auch keinen Kontrollpunkt).

**Ziel.** Die Ziellinie ist eine Strecke quer über die Bahn. Gültig ist ein Überqueren nur in Fahrtrichtung und nachdem das Auto alle Kontrollpunkte der Strecke in Reihenfolge passiert hat (damit niemand rückwärts über die Linie rollt). Das erste Auto, das gültig überquert, gewinnt. Kracht ein Auto erst hinter der Linie, zählt der Durchgang trotzdem (es hat die Linie vor dem Krach überquert). Überqueren mehrere im selben Zug, gewinnt, wer **mit seiner gefahrenen Strecke** weiter hinter die Linie kommt (Endpunkt der Fahrt bzw. Krachpunkt, in Fahrtrichtung gemessen, vor dem Rempeln); ist auch das gleich, gibt es mehrere Sieger. Das Rennen endet mit dem ersten Zug, in dem jemand gewinnt. Die anderen bekommen eine Platzierung nach Fortschritt auf der Strecke.

**Start.** Bis zu vier Startplätze nebeneinander hinter der Ziellinie; die Plätze werden ausgelost.

## Strecken

Fünf feste Strecken, jede mit Namen und Charakter:

1. **Oval** – zum Lernen, breit, zwei lange Geraden.
2. **Haarnadel** – eine sehr enge Kehre, die nur langsam geht.
3. **Schikane** – schnelle Links-rechts-Folge.
4. **Lange Gerade** – viel Tempo, danach eine harte Kurve, die Mutige bestraft.
5. **Engstelle** – eine Verengung auf 3 Kästchen, an der gerempelt wird.

Größe etwa 60 × 40 Kästchen, Bahnbreite meist 5 bis 8 Kästchen. Ein Rennen dauert etwa 3 bis 5 Minuten (rund 25 bis 40 Züge). Vor dem Start wählbar, auch „Zufall“.

## Bots

- **Einfach:** fährt vorsichtig Richtung nächster Kontrollpunkt mit begrenztem Tempo, verschätzt sich gelegentlich und kracht dann.
- **Schwer:** fährt die schnelle Linie (Suche über Ort und Schwung, einige Züge voraus, mit einer vorberechneten Entfernung zum Ziel), kracht praktisch nie und rempelt gezielt, wenn es sich lohnt.
- Bots sehen nur, was ein Spieler sieht: Orte, Schwung und Spuren aller Autos, aber nicht die verdeckten Wahlen des laufenden Zugs.

## Online

Wie Querschläger und die anderen Spiele: **Der Gastgeber rechnet**, jeder Gast bekommt den Stand und schickt nur seine Wahl (`d`) mit Zugnummer. Wahlen bleiben beim Gastgeber, bis alle gewählt haben; die anderen sehen nur „✓ gewählt“. 10 Sekunden pro Zug; wer nicht wählt, rollt weiter (`d = (0, 0)`). Die Uhr läuft auf jedem Gerät mit der vom Gastgeber geschickten Restzeit. Verlässt ein Gast das Rennen, übernimmt ein Bot „einfach“ seinen Platz. Der Gast prüft alles, was vom Gastgeber kommt, bevor es angezeigt wird (nur ganze Zahlen, bekannte Strecken, feste Werte), wie bei Querschläger.

Erstellen: „Online“ → „Spiel erstellen“ mit Code und Link, Strecke und Bots einstellbar, „Jetzt starten“ ab 2 Menschen; „Code eingeben“ zum Beitreten. `?host=CODE&n=N` und `?join=CODE` funktionieren wie bei den anderen Spielen, damit die Lobby später nur noch die Karte braucht.

## Ansätze

| Ansatz | Abwägung | Gewählt |
|---|---|---|
| Regeln als eigene Datei mit Node-Tests, Seite benutzt sie, Gastgeber rechnet | Randfälle (Bande, Rempeln, Ziel) sicher testbar; Muster aus Querschläger erprobt | **Ja** |
| Alles in einer HTML-Datei | Regeln nur im Browser testbar | Nein |
| Jeder Browser rechnet selbst, Gastgeber verteilt nur Wahlen | Sparsamer, aber Rennen laufen bei Abweichung auseinander | Nein |
| Zufällige Strecken | Oft langweilig oder unfair, viel Aufwand | Nein (Robin: feste Strecken) |
| Extras (Öl, Abkürzungen, Boost) | Mehr Chaos | Nein (Robin: pur mit Rempeln) |
| Mehrere Menschen an einem Gerät | Verdeckte Wahl an einem Gerät umständlich | Nein (Robin: online und mit Bots) |

## Technik

- **`kurvenkratzer-regeln.js`** im Projektordner, IIFE ohne Abhängigkeiten, hängt `Kurvenkratzer` an `globalThis` (Browser und Node). Enthält Strecken als Koordinaten, die Regelfunktionen (neues Rennen, mögliche Punkte, Zug ausführen mit allen Wahlen, Sicht) und die Bots. Zustand JSON-tauglich, kein `Math.random` im Regelkern (Zufall mit Startwert für das Auslosen).
- **`kurvenkratzer.html`**: eine Seite wie die anderen Spiele, Zeichnung als SVG oder Canvas über dem Karopapier. Startseite im Stil der einheitlichen Oberfläche (Menükarte mit „‹ Alle Spiele“, Auswahl als Kästen, Leertaste startet, „Noch mal“, Ansagen ohne Ausrufezeichen), Hell/Dunkel wie überall.
- **Anzeige im Zug:** die neun Zielkreise um `p + v`, der Kreis unter der Maus zeigt die Fahrstrecke gestrichelt; gekrachte Autos bekommen einen Kritzel-Stern; geschubste Autos einen kleinen Pfeil; Spuren aller Autos als Bleistiftlinien in ihrer Farbe.
- **Tests:**
  - `tests/kurvenkratzer-regeln.test.mjs` (`node --test`): Schwung und neun Punkte; Krachen an der Bande (schneiden, berühren, Ziel außerhalb) mit richtigem Stehpunkt und Aussetzen; Rempeln mit zwei und drei Autos, Schubsen in die Bande, kein Kettenschubsen; gültiges und ungültiges Überqueren der Ziellinie; Gleichstand im Ziel; jede Strecke vom schweren Bot in höchstens 45 Zügen schaffbar; Startplätze fair (schwerer Bot braucht von jedem Startplatz höchstens einen Zug mehr als vom besten); schwer schlägt einfach in mindestens 80 % der Rennen.
  - `tests/kurvenkratzer.test.js` über `tests/seite.html?t=kurvenkratzer`: Rennen allein starten und zu Ende fahren, Tasten und Klicks, Anzeige der neun Kreise, Krach- und Rempelanzeige.
  - `tests/kurvenkratzer-e2e.mjs` mit zwei Browsern: verbinden, Wahl bleibt verdeckt, Zeitlimit rollt weiter, Gast geht → Bot, Gastgeber geht, ganzes Rennen.

## Eigene Festlegungen

Diese Punkte hat Robin nicht ausdrücklich entschieden. Ich lege sie so fest, er kann sie korrigieren:

- **Aufprallstelle** = letzter sicherer Punkt, wenn man die Fahrstrecke Kästchen für Kästchen abgeht (Bresenham); Schwung auf null; ein Zug aussetzen. So kostet ein Krach in jedem Winkel ungefähr gleich viel.
- **Ziel und Rempeln:** Ziellinie und Kontrollpunkte zählen auf der gefahrenen Strecke, vor dem Rempeln. Ein Krach hinter der Linie zählt als Durchgang; Rempeln nimmt keinen Durchgang weg und schafft keinen.
- **Rempeln:** das schnellere Auto bleibt, das andere fliegt ein Kästchen in dessen Fahrtrichtung, behält seinen Schwung; Schubsen in die Bande = Krachen; keine Kettenreaktion.
- **Ziel:** nur in Fahrtrichtung und nach allen Kontrollpunkten; Gleichstand im selben Zug nach Weite hinter der Linie, sonst mehrere Sieger.
- **Online ohne Lobby zum Start:** nur Code und Link; die Übergabe `?host`/`?join` ist trotzdem gebaut. Die Abend-Wertung zählt wie überall nur Spiele aus der Lobby, wirkt also erst mit der Karte.
- **Startseite gleich im einheitlichen Stil**, auch ohne `?demo` (es gibt keinen alten Stil). Profil und Abend-Wertung nur mit `?demo`, wie bei den anderen Spielen.
- **Karopapier:** Die Spielfläche ist Karopapier, weil das Raster die Regel ist. Für eine spätere Startmenü-Karte braucht es einen anderen Hintergrund als Formklau (dessen Karte liegt auf Karopapier).
- **Bots online:** Standard „automatisch“ = zu zweit ein schwerer Bot dazu, sonst keiner (wie Querschläger).

## Was dem Entwickler überlassen bleibt

- Die genauen Koordinaten der Strecken im beschriebenen Charakter, solange die Tests zu Schaffbarkeit und Fairness bestehen.
- Das Verfahren der Bots und die Suchtiefe des schweren Bots, solange die Tests bestehen und ein Zug des Bots im Browser unter 100 ms bleibt.
- SVG oder Canvas, Maße und Animationsdauern im Stil der Sammlung.
- Die genaue Form der Netz-Nachrichten.

## Danach

Wenn Robin es sagt: Karte im Startmenü (nur mit Demo) und Abstimmung in der Lobby.
