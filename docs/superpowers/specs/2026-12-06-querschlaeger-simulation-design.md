# Querschläger: Regelkern, Bots und Simulation

## Warum

Querschläger ist Robins eigenes Kartenspiel für die Sammlung: Blackjack gegen einen Bot-Dealer, danach schießt jeder gleichzeitig und verdeckt einem Mitspieler seine niedrigste Karte zu. Das Regelwerk (`C:\Users\robin\Downloads\Querschläger Regelwerk.md`, Stand 2026-12-06, plus die fünf Ergänzungen unten) hat offene Punkte, die sich nur mit vielen Partien beantworten lassen. Robin hat entschieden: **erst durchrechnen, dann die Oberfläche bauen.**

Dieser Schritt baut deshalb nur den Regelkern ohne Oberfläche, die Bots und eine Simulation, die viele Partien Bot gegen Bot spielt und die offenen Fragen mit Zahlen beantwortet. Tisch, Online, Lobby und Startmenü-Karte kommen in einem eigenen zweiten Schritt, wenn die Regeln feststehen.

## Ziele

- **Regelkern** als reine Funktionen ohne DOM, der später unverändert von `querschlaeger.html` (Gastgeber-Seite) benutzt wird.
- **Bots** „einfach“ und „schwer“ wie im Regelwerk, dazu Mess-Bots nur für die Simulation.
- **Simulation**, die tausende Partien spielt und einen lesbaren Bericht schreibt, der diese Fragen beantwortet:
  1. Wie oft wird pro Runde geschossen, und wie oft trifft es? Aufgeschlüsselt nach dem Stand des Ziels (16, 17, …, 21), damit man sieht, ob „vorsichtig bei 16“ praktisch unangreifbar ist.
  2. Lohnt sich Schießen? Ein Bot, der nie schießt, gegen Bots, die schießen: Wer hat am Ende mehr Chips, wer gewinnt öfter?
  3. Gekoppelte Beute gegen festen Betrag pro Treffer: Lohnt sich unter einer der beiden Regeln das Minimum zu setzen und hohe Einsätze zu jagen?
  4. 10 Runden gegen „bis nur einer Chips hat“: Wie lange dauert die zweite Variante, und wie oft steht der Sieger nach 10 Runden schon fest?
  5. Zum Vergleich die alte Regel „beliebige Karte schießen“, um den Unterschied zur niedrigsten Karte zu zeigen.
  6. Unterschied zwischen 2, 3 und 4 Spielern am Tisch.
- **Tests** für die Regeln, vor allem für die Ass-Fälle, den Doppelschuss und das gleichzeitige Verschieben.

## Nicht-Ziele

- Keine Oberfläche, kein Online, keine Lobby, keine Startmenü-Karte, kein Look. Das ist Schritt 2.
- Keine Änderung an bestehenden Spielen oder Dateien außer den neuen.
- Keine Blackjack-Extras wie Verdoppeln, Teilen oder Versicherung.

## Anti-Ziele

- Die Simulation spielt andere Regeln als das Regelwerk. Jede Abweichung oder eigene Festlegung steht ausdrücklich im Bericht.
- Der Regelkern ist so mit der Simulation verwoben, dass die Spielseite ihn in Schritt 2 nicht direkt nutzen kann.
- Ergebnisse sind nicht nachvollziehbar: Jeder Lauf muss mit demselben Startwert dieselben Zahlen liefern.

## Ansätze

| Ansatz | Abwägung | Gewählt |
|---|---|---|
| Erst Regelkern, Bots und Simulation, dann die Spielseite | Offene Regelfragen werden mit Zahlen geklärt, bevor Oberfläche entsteht; Robin klickt etwas später zum ersten Mal | **Ja** (Robin) |
| Alles in einem Rutsch | Am schnellsten spielbar, aber Regeländerungen treffen fertige Oberfläche | Nein |
| Gemeinsamer Kartentisch-Baustein für mehrere Kartenspiele | Lohnt sich nur, wenn weitere Kartenspiele kommen | Nein |

## Regeln, die der Kern umsetzt

Grundlage ist das Regelwerk. Zusammengefasst und mit den Ergänzungen vom 2026-12-06:

- **Karten:** zwei Decks (104 Karten). 2–10 nach Augenzahl, Bube/Dame/König 10, Ass 1 oder 11, was besser ist.
- **Start:** 2 bis 4 Spieler plus Dealer, je 100 Chips. Einsatz pro Runde 5 bis 25. **Wer weniger als 5 hat, setzt den Rest.** Wer 0 hat, ist raus.
- **Austeilen:** Jeder Spieler 2 offene Karten, Dealer eine offene und eine verdeckte.
- **Blackjack** (21 mit den ersten 2 Karten): sofort Einsatz plus 1,5-fach, raus aus der Runde, kann nicht beschossen werden und darf nicht schießen. Er gilt auch gegen einen Dealer-Blackjack.
- **Ziehen:** gleichzeitig in Ziehrunden. Alle, die noch ziehen dürfen, wählen zugleich „Karte“ oder „Stehen“; dann bekommt jeder mit „Karte“ eine Karte. Wer steht, bleibt stehen. Wer über 21 kommt, verliert seinen Einsatz, darf nicht schießen und kann nicht beschossen werden.
- **Sabotage:** gleichzeitig und verdeckt wählt jeder Berechtigte ein Ziel oder passt. Geschossen wird mit der niedrigsten Karte; ein Ass zählt dabei als 1. Alle Karten werden gleichzeitig verschoben: Erst verlässt jede geschossene Karte die Hand ihres Schützen, dann landen alle beim jeweiligen Ziel. Beim Ziel zählt ein Ass, wie es für das Ziel am besten ist.
- **Treffer:** Ziel kommt über 21 und verliert den ganzen Einsatz. Der Schütze bekommt so viel, wie er selbst gesetzt hat, höchstens den Einsatz des Ziels. Der Rest geht an die Bank. **Der Schütze bekommt seine Beute auch dann, wenn er in derselben Runde selbst über 21 geschossen wird.**
- **Doppelschuss:** Alle Karten landen beim Ziel. Ist es über 21, bekommt jeder Schütze seinen eigenen Einsatz, zusammen aber höchstens den Einsatz des Ziels. Reicht der nicht, wird er gleichmäßig geteilt (siehe eigene Festlegungen).
- **Dealer:** deckt am Ende auf und zieht, bis er mindestens 17 hat. **Ein Dealer-Blackjack schlägt jede Spielerhand außer einem Spieler-Blackjack**, auch eine 21 aus drei Karten.
- **Auszahlung:** Näher an 21 als der Dealer oder Dealer über 21: Einsatz plus 1-fach. Gleichstand: Einsatz zurück. Sonst Einsatz weg.
- **Spielende:** nach 10 Runden, **oder sofort, wenn nur noch ein Spieler Chips hat.** Es gewinnt, wer die meisten Chips hat.

## Technik

- **`querschlaeger-regeln.js`** im Projektordner, gebaut wie `groessen-dinge.js` als IIFE ohne Abhängigkeiten. Es hängt `Querschlaeger` an `globalThis`, damit dieselbe Datei im Browser (Schritt 2, per `<script>`) und in Node (Simulation, Tests) läuft.
- **Zustand als reines, JSON-taugliches Objekt** (Spieler, Hände, Einsätze, Chips, Schuh, Dealer, Phase, Runde). Die Funktionen bekommen Zustand und Entscheidungen und geben den neuen Zustand zurück. So kann der Gastgeber in Schritt 2 den Zustand verschicken (die verdeckte Dealerkarte filtert er vorher heraus).
- **Phasen** in dieser Reihenfolge: Einsätze → Austeilen/Blackjack → Ziehrunden → Sabotage → Dealer → Auszahlung. Jede Phase ist eine eigene Funktion, die Entscheidungen aller Spieler auf einmal annimmt (passend zum gleichzeitigen Spiel).
- **Ereignisliste:** Jeder Schritt liefert, was passiert ist (wer hat wen beschossen, Treffer, Beute, Auszahlungen). Die Simulation zählt daraus, die Spielseite zeigt es später an.
- **Zufall mit Startwert:** Mischen über einen eigenen, festen Zufallsgenerator mit Startwert, kein `Math.random` im Kern.
- **Regelvarianten** als Schalter im Zustand, nur für die Simulation: Beute (`gekoppelt` oder `fest` mit Betrag), Schuss (`niedrigste` oder `frei`), Spielende (`10 Runden` oder `bis einer übrig`).
- **Bots** in derselben Datei, als Funktionen, die aus dem sichtbaren Zustand eine Entscheidung machen (Einsatz, Karte/Stehen, Ziel). Bots sehen nur, was ein Spieler auch sieht, also nicht die verdeckte Dealerkarte und nicht die Ziele der anderen.
  - **Einfach:** setzt immer 10. Zieht nach einfacher Blackjack-Regel (unter 17 ziehen; unter 12 ziehen, wenn der Dealer 2 bis 6 zeigt). Schießt auf ein Ziel, wenn die eigene niedrigste Karte es über 21 bringt, falls das Ziel nicht selbst schießt; trifft er mehrere, nimmt er das mit dem höchsten Einsatz; sonst passt er.
  - **Schwer:** wählt den Einsatz nach Lage (mehr, wenn er hinten liegt und wenige Runden übrig sind). Bleibt tiefer stehen, wenn viele Gegner Karten halten, die ihn treffen würden. Schießt, wenn der erwartete Gewinn (Wahrscheinlichkeit eines Treffers mal Beute) größer ist als das, was er durch die abgegebene Karte gegen den Dealer verliert; bevorzugt Ziele mit hohem Einsatz.
  - **Mess-Bots (nur Simulation):** „Nie-Schießer“ (spielt wie einfach, schießt nie), „Immer-Schießer“ (schießt jede Runde auf das Ziel mit der höchsten Summe) und „Geizhals“ (setzt immer 5 und schießt, wann immer er trifft, bevorzugt auf hohe Einsätze; zeigt, ob sich das kleine, geizige Spiel unter der jeweiligen Beuteregel lohnt).
  - **Variante „beliebige Karte“:** Dort schießt jeder Bot mit der niedrigsten Karte, die das Ziel gerade noch über 21 bringt; gibt es keine, passt er.
- **`tests/querschlaeger-sim.mjs`:** lädt die Regeln in Node, spielt mehrere Tischbesetzungen und Varianten mit festem Startwert durch (Standard: 10.000 Partien je Aufstellung) und schreibt den Bericht nach `docs/querschlaeger-simulation.md`. Aufruf: `node tests/querschlaeger-sim.mjs [Partien] [Startwert]`.
- **`tests/querschlaeger-regeln.test.mjs`:** Regeltests mit `node:test`, Aufruf `node --test tests/querschlaeger-regeln.test.mjs` (nicht den ganzen Ordner, dort liegen Browser-Tests). Mindestens: Handwert mit Assen; niedrigste Karte mit Ass; gleichzeitiges Verschieben bei Kreuzschüssen (A auf B, B auf A); Doppelschuss mit Deckelung; Beute für einen Schützen, der selbst getroffen wird; Dealer-Blackjack gegen 21 aus drei Karten; Spieler-Blackjack gegen Dealer-Blackjack; Rest setzen unter 5 Chips; Spielende bei nur einem übrigen Spieler; die Beispielrunde aus dem Regelwerk ergibt Anna −20, Ben +20, Cem −15.

## Der Bericht

`docs/querschlaeger-simulation.md`, auf Deutsch und für Robin lesbar: oben drei bis fünf Sätze mit den wichtigsten Erkenntnissen und Vorschlägen, darunter je offene Frage eine kleine Tabelle. Am Ende die verwendeten Einstellungen (Partien, Startwert, Bot-Verhalten) und alle eigenen Festlegungen aus diesem Dokument. Vorschläge zu Regeländerungen stehen dort nur als Vorschlag; das Regelwerk ändert Robin selbst.

## Eigene Festlegungen

Diese Punkte hat Robin nicht ausdrücklich entschieden. Ich lege sie so fest, er kann sie korrigieren:

- Der Dealer bleibt bei jeder 17 stehen, auch bei einer weichen (Ass als 11).
- Wer genau 21 hat (ohne Blackjack), bleibt in den Ziehrunden automatisch stehen.
- Neu gemischt wird, wenn weniger als 30 Karten im Schuh sind, und zwar vor dem Austeilen einer Runde.
- Ziele dürfen nur Spieler sein, die noch im Spiel sind (nicht über 21, kein Blackjack, nicht man selbst). Gibt es kein erlaubtes Ziel, entfällt die Sabotagephase für diesen Spieler.
- Doppelschuss, wenn der Einsatz des Ziels nicht für alle reicht: gleichmäßig teilen, aber niemand bekommt mehr als seinen eigenen Einsatz; was einer nicht nehmen darf, geht an die anderen. Beispiel: Schützen mit 5 und 25, Ziel mit 20 → 5 und 15.
- Chips sind ganze Zahlen. Bei 1,5-fach und beim Teilen wird abgerundet, ein Rest geht an die Bank.
- Gleichstand am Ende: mehrere Sieger (die Abend-Wertung kann das schon).
- Der feste Betrag in der Vergleichsvariante ist 10 Chips pro Treffer.

## Was dem Entwickler überlassen bleibt

- Die genaue Formel des schweren Bots, solange sie dem beschriebenen Verhalten folgt und im Bericht erklärt wird.
- Welche Tischbesetzungen genau simuliert werden, solange jede Frage oben beantwortet wird.
- Form und Benennung der Funktionen im Regelkern.

## Danach

Wenn Robin den Bericht gelesen und das Regelwerk angepasst hat, folgt ein eigener Entwurf für Schritt 2: `querschlaeger.html` mit Tisch, Bots, Online über die Lobby (2–4 Spieler, Gastgeber rechnet), Weitergeben-Bildschirm an einem Gerät, Profil und Abend-Wertung, Startmenü-Karte mit eigenem Look, alles zuerst hinter `?demo`.
