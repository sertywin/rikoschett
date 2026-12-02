# KI-Stufe „Extrem“ – Kurzentwurf

## Wozu
Eine vierte Computer-Stufe über „Schwer“: **fair, aber perfekt**. Sie spielt nach exakt denselben Regeln wie ein Mensch
(gleiche Physik, gleiche Nachladezeit, höchstens 5 Kugeln, Geist nur aus der Nähe sichtbar), nutzt diese Regeln aber so
gut wie möglich. Sie soll sich anfühlen wie ein Gegner ohne Lücken, nicht wie einer mit Sonderrechten.

## Ziele
- „Extrem“ erscheint im Menü als vierte Stufe (durchschalten wie bisher) und in allen Modi/Karten, auch mit 2–6 Panzern.
- Sie schließt die Lücken, die man heute ausnutzen kann (siehe Bausteine).
- Gemessen klar stärker: KI gegen KI gewinnt „Extrem“ deutlich gegen „Schwer“ und gegen das alte, starke „Schwer“
  (vor der Abschwächung).

## Nicht-Ziele
- Leicht, Mittel, Schwer bleiben unverändert.
- Keine Spielziele für Hügel/Fahnenraub (eigenes Thema).

## Anti-Ziele (dann ist es gescheitert, auch wenn es „läuft“)
- Sie schummelt: mehr Kugeln, schneller fahren/nachladen, sieht den Geist von weitem.
- Das Spiel ruckelt: Rechenzeit pro Extrem-KI im Schnitt höchstens ~1 ms pro Frame, keine spürbaren Spitzen –
  auch mit mehreren Extrem-KIs gleichzeitig.

## Wege (besprochen)
- **A – nur Werte hochdrehen:** schnell, aber die KI bleibt zum Zielen stehen, prüft nur alle 2° und schießt nicht
  beim Ausweichen. Stärker, nicht perfekt.
- **B – Werte + schlauere KI nur für Extrem:** neue Fähigkeiten, einzeln an-/abschaltbar und einzeln gemessen. **Gewählt.**
- **C – Vorausplanen wie ein Schachcomputer:** zu rechenintensiv für 60 fps mit bis zu 6 Panzern. Verworfen.

## Bausteine (nur für Extrem, per Schalter in `AI_LEVELS`)
1. **Werte:** Reaktion ~0,05 s, kein Zielfehler, bis 4 Abpraller planen, Kugeln ~1,1 s voraus und sofort bemerken,
   voller Vorhalt, merkt Verwirrung nach ~0,3 s. Die Spielregeln (Nachladen 0,12 s, max. 5 Kugeln) gelten unverändert.
2. **Feiner zielen:** doppelt so viele Richtungen und um den besten Treffer fein nachjustieren; in die Mitte des
   Trefferfensters schießen statt an den Rand.
3. **Schwer auszuweichende Schüsse:** die besten Kandidaten zusätzlich dagegen prüfen, was der Gegner bis zum Einschlag
   tun könnte (vor, zurück, stehen, drehen); Schüsse bevorzugen, die in möglichst vielen Fällen treffen und kurz fliegen.
4. **Kugeln abschießen:** kommt eine Kugel, der sie nicht sicher ausweichen kann (oder abschießen ist sicherer),
   schießt sie ihr entgegen – Kugeln zerstören sich gegenseitig, das ist eine normale Spielregel.
5. **Schießen in Bewegung:** sie drückt ab, sobald der aktuelle Lauf trifft – auch beim Fahren und Ausweichen; beim
   Ausweichen wählt sie unter den sicheren Manövern das, das sie Richtung Schuss dreht.
6. **Deckung:** wenn sie gerade keinen Schuss hat, aber der Gegner einen auf sie, wechselt sie die Stellung, statt
   stehen zu bleiben. Wird als letzter Baustein gebaut und nur behalten, wenn die Messung es lohnt.

## Prüfung
- KI gegen KI ohne Grafik: Extrem gegen Schwer, gegen altes Schwer und gegen sich selbst; Abschüsse zählen.
- Jeder Baustein einzeln an/aus gemessen; was nichts bringt oder zu teuer ist, fliegt raus.
- Rechenzeit pro Frame (Schnitt und Spitzen), auch mit 6 Panzern, davon 5 Extrem.
- Keine Fehler in der Konsole, alle Modi/Karten kurz durchgespielt.
- Danach kurz echtes Spiel im Browser mit `?kidebug`.

## Dem Bauenden überlassen
Genaue Zahlen, Anzahl der geprüften Kandidaten und Gegner-Manöver, Takt der Prüfungen – innerhalb des Rechenbudgets.
