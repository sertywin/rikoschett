# Querschläger: Simulation

## Kurz gesagt

- **Sabotage ist nicht zu selten, eher das Gegenteil:** Mit vier Spielern wird in 78 % der Runden geschossen, im Schnitt 1,5-mal, und 4 von 5 Schüssen treffen. Zu zweit fällt nur in jeder dritten Runde ein Schuss.
- **Die Abstufung funktioniert, und Schießen lohnt sich:** Wer bei 16 steht, wird in 14 % der Fälle abgeschossen, bei 20 in 45 %, bei 21 in 65 %. Ein Bot, der nie schießt, gewinnt gegen drei schwere Bots nur 11 % der Partien; derselbe Bot mit Schießen gewinnt 29 %. Die Regel „niedrigste Karte“ schützt vor allem die Hände bis 15 (13 % → 5 % getroffen); oben bei 19 bis 21 ändert sie kaum etwas.
- **Die gekoppelte Beute bremst den Geizhals, stoppt ihn aber nicht:** Verglichen mit demselben Bot, der 10 setzt, bringt das Minimum mit festem Betrag 21 Punkte mehr Siege (36 % → 57 %), gekoppelt nur noch 5 Punkte (29 % → 34 %). Der eigentliche Grund: Gegen den Dealer verliert man im Schnitt Geld (alle enden mit rund 75 von 100 Chips), und wer wenig setzt, verliert am wenigsten. „Meiste Chips nach 10 Runden“ belohnt also Vorsicht. *Vorschlag:* ein Mindesteinsatz, der steigt (z. B. ab Runde 6 mindestens 10), oder ein Bonus für hohe Einsätze.
- **Bei 10 Runden bleiben:** „Bis einer übrig“ dauert im Schnitt 44 Runden, jede zehnte Partie über 78. Wer nach Runde 10 führt, gewinnt am Ende ohnehin in 64 % der Fälle.
- **Offen:** Die Bots spielen noch nicht optimal; der „schwere“ Bot setzt mehr und schneidet schlechter ab als der einfache. Ob vorsichtiges Stehenbleiben bei 15 besser ist als auf 20 zu gehen, misst diese Simulation nicht.

## 1. Wie oft wird geschossen, und wie oft trifft es?

Vier schwere Bots, Grundregeln (niedrigste Karte, gekoppelte Beute, 10 Runden).

| Aufstellung | Schüsse pro Runde | Runden mit Schuss | Trefferquote | Pleiten | Chips am Ende (Ø) |
| --- | --- | --- | --- | --- | --- |
| 4× schwer | 1,52 | 77,7 % | 79,3 % | 12,8 % | 74,3 |
| 4× einfach | 2,07 | 80,6 % | 55,5 % | 0,1 % | 82,5 |

Risiko je Stand: Wie oft wird ein Spieler, der vor der Sabotage bei dieser Summe steht, beschossen und getroffen?

| Steht bei | Anteil aller stehenden Hände | beschossen | getroffen |
| --- | --- | --- | --- |
| ≤15 | 26,6 % | 9,7 % | 4,9 % |
| 16 | 10,9 % | 26,8 % | 14,1 % |
| 17 | 13,9 % | 28,0 % | 15,4 % |
| 18 | 13,1 % | 32,7 % | 19,6 % |
| 19 | 12,6 % | 39,3 % | 33,9 % |
| 20 | 17,7 % | 51,7 % | 44,7 % |
| 21 | 5,2 % | 66,4 % | 65,4 % |

## 2. Lohnt sich Schießen?

Je ein Bot mit Sonderrolle gegen drei schwere Bots. **Vergleichsmaßstab ist der einfache Bot, nicht 25 %:** Die schweren Bots spielen schwächer als der einfache, deshalb liegt schon der einfache Bot über 25 %. Nie-Schießer und einfacher Bot unterscheiden sich nur darin, ob sie schießen.

| Sonderrolle | Siege | Chips am Ende (Ø) | Chips der anderen (Ø) | pleite |
| --- | --- | --- | --- | --- |
| Nie-Schießer (schießt nie) | 11,2 % | 75,1 | 80,4 | 0,7 % |
| Einfach (schießt, wenn er trifft) | 28,6 % | 93,1 | 67,4 | 0,0 % |
| Immer-Schießer (schießt jede Runde) | 33,0 % | 93,9 | 64,6 | 0,0 % |

## 3. Gekoppelte Beute oder fester Betrag?

Der Geizhals spielt wie der einfache Bot, setzt aber immer 5 statt 10. Lohnt sich das kleine, geizige Spiel? Vergleich ist jeweils der einfache Bot unter derselben Beuteregel.

| Sonderrolle | Siege | Chips am Ende (Ø) | Chips der anderen (Ø) | pleite |
| --- | --- | --- | --- | --- |
| Einfach (setzt 10), gekoppelte Beute | 28,6 % | 93,1 | 67,4 | 0,0 % |
| Geizhals (setzt 5), gekoppelte Beute | 34,0 % | 102,3 | 67,1 | 0,0 % |
| Einfach (setzt 10), fester Betrag (10) | 35,8 % | 95,7 | 63,0 | 0,0 % |
| Geizhals (setzt 5), fester Betrag (10) | 56,5 % | 117,8 | 60,3 | 0,0 % |

| Aufstellung | Schüsse pro Runde | Runden mit Schuss | Trefferquote | Pleiten | Chips am Ende (Ø) |
| --- | --- | --- | --- | --- | --- |
| 4× schwer, gekoppelt | 1,52 | 77,7 % | 79,3 % | 12,8 % | 74,3 |
| 4× schwer, fester Betrag | 1,25 | 72,5 % | 87,2 % | 14,2 % | 71,5 |

## 4. 10 Runden oder bis nur einer übrig ist?

Vier schwere Bots mit „bis einer übrig“.

| Runden im Schnitt | Median | 90 % der Partien enden bis Runde | Führender nach Runde 10 gewinnt am Ende |
| --- | --- | --- | --- |
| 43,7 | 37 | 78 | 63,8 % |

## 5. Niedrigste Karte gegen beliebige Karte

| Aufstellung | Schüsse pro Runde | Runden mit Schuss | Trefferquote | Pleiten | Chips am Ende (Ø) |
| --- | --- | --- | --- | --- | --- |
| Niedrigste Karte (Grundregel) | 1,52 | 77,7 % | 79,3 % | 12,8 % | 74,3 |
| Beliebige Karte (alte Regel) | 2,21 | 90,7 % | 69,1 % | 10,3 % | 78,7 |

| Steht bei | getroffen (niedrigste) | getroffen (beliebige) |
| --- | --- | --- |
| ≤15 | 4,9 % | 12,9 % |
| 16 | 14,1 % | 18,1 % |
| 17 | 15,4 % | 17,9 % |
| 18 | 19,6 % | 21,9 % |
| 19 | 33,9 % | 36,8 % |
| 20 | 44,7 % | 42,0 % |
| 21 | 65,4 % | 58,9 % |

## 6. 2, 3 oder 4 Spieler

| Aufstellung | Schüsse pro Runde | Runden mit Schuss | Trefferquote | Pleiten | Chips am Ende (Ø) |
| --- | --- | --- | --- | --- | --- |
| 2× schwer | 0,40 | 34,4 % | 75,8 % | 13,2 % | 78,8 |
| 3× schwer | 0,96 | 62,8 % | 76,8 % | 13,0 % | 76,5 |
| 4× schwer | 1,52 | 77,7 % | 79,3 % | 12,8 % | 74,3 |

## Einstellungen

- 10000 Partien je Aufstellung, Startwert 1 (Partie n mit Startwert 1 + n). Aufruf: `node tests/querschlaeger-sim.mjs 10000 1`.
- Die Sonderrolle wandert von Partie zu Partie über alle Plätze.
- „Trefferquote“: Anteil der Schüsse, nach denen das Ziel über 21 ist. Bei einem Doppelschuss zählt jeder Schuss.
- „Pleiten“: Anteil der Spieler, die die Partie mit 0 Chips beenden.
- **Bot einfach:** setzt 10; zieht unter 12, steht ab 17, bei 12–16 steht er nur gegen eine offene Dealerkarte 2–6. Schießt, wenn seine niedrigste Karte ein Ziel über 21 bringt (falls das Ziel nicht selbst schießt), auf den höchsten Einsatz.
- **Bot schwer:** setzt 15; 25, wenn er in den letzten 3 Runden hinten liegt; 5, wenn er mehr als 40 Chips vorn liegt. Zieht wie einfach, bleibt aber bei 15/16 gegen eine Dealerkarte 7–Ass stehen, wenn mindestens die Hälfte der Gegner eine niedrigste Karte von 4 oder mehr hält. Schießt, wenn P(Treffer) × Beute größer ist als das, was er durch die abgegebene Karte gegen den Dealer im Schnitt verliert; P(Treffer) = 1, wenn er auch trifft, nachdem das Ziel selbst geschossen hat, sonst 0,5.
- **Mess-Bots:** Nie-Schießer und Immer-Schießer spielen wie einfach, schießen aber nie bzw. jede Runde (auf die höchste Summe). Der Geizhals spielt wie einfach, setzt aber immer 5.
- **Variante „beliebige Karte“:** Jeder Bot schießt mit der kleinsten Karte, die das Ziel noch über 21 bringt.

### Festlegungen, die nicht im Regelwerk stehen

- Der Dealer bleibt bei jeder 17 stehen, auch bei einer weichen.
- Wer genau 21 hat, bleibt automatisch stehen.
- Neu gemischt wird, wenn vor einer Runde weniger als 30 Karten im Schuh sind.
- Ziele sind nur andere Spieler, die noch stehen.
- Doppelschuss, wenn der Einsatz des Ziels nicht reicht: gleichmäßig teilen, niemand über seinen eigenen Anspruch, Überschuss an die anderen.
- Chips sind ganze Zahlen; bei 1,5-fach und beim Teilen wird abgerundet, ein Rest geht an die Bank.
- Gleichstand am Ende: mehrere Sieger (ein Sieg zählt dann anteilig).
- Fester Betrag in der Vergleichsvariante: 10 Chips pro Treffer.
