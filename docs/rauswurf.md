# Rauswurf – Prototyp-Brief

**Frage, die der Prototyp beantworten soll:** Macht es Spaß, wenn Schüsse nicht verletzen, sondern schubsen – und man nur verliert, wenn man aus der Arena fliegt?

## Kern
- Zwei Kreise an einer Tastatur, eine Arena: ein festes Hauptpodest und drei Plattformen, durch die man von unten springen und mit „runter“ durchfallen kann.
- Jeder Treffer erhöht den **Prozentwert** des Getroffenen. Je höher er ist, desto weiter fliegt man beim nächsten Treffer.
- Raus ist, wer den Rand des Blatts verlässt. Jeder hat 3 Leben.
- Eine Waffe, der **Schubser**: 6 Schuss pro Magazin, dann kurz nachladen. Rückstoß schiebt einen selbst ein Stück zurück.
- Laufen, Springen mit Doppelsprung, kurzer und langer Sprung, Coyote Time, schnelles Fallen.

## Steuerung
| | Blau | Rot |
|---|---|---|
| Laufen | A / D | ← / → |
| Springen (2×) | W | ↑ |
| Durchfallen / schnell fallen | S | ↓ |
| Schießen | Leertaste | Enter |

## Waffen
Der **Schubser** ist immer dabei. Alle 6–9 s fällt eine Waffenkarte auf eine zufällige Fläche (höchstens 2 gleichzeitig); drüberlaufen hebt sie auf, leer geht's zurück zum Schubser.
- **Abprall-Gewehr** (5 Schuss): prallt bis zu dreimal von Blöcken, Plattformen und Blatträndern ab – danach trifft es auch den Schützen. Gruß an Rikoschett.
- **Puster** (4 Schuss): 6 Schrotkugeln auf etwa 300 px, jede weitere Kugel desselben Schusses stößt stärker. Starker Rückstoß; schräg nach unten in der Luft gibt er etwas Auftrieb.
- **Runter + Schießen** zielt bei allen Waffen schräg nach unten.

## Arenen
- **Heft** (1280 × 720): klein, Kamera steht still. Rausflug aus der Mitte ab ~108 %, an der Kante ab ~48 %.
- **Doppelseite** (2000 × 1050): aufgeschlagenes Heft mit Falz, zwei Blöcke mit Lücke in der Mitte, Brücke darüber, Vorsprünge außen. Kamera folgt beiden und zoomt raus. Rausflug aus der Mitte ab ~128–148 %, außen ab ~88 %.

## Computergegner
Im Menü unter „Gegner“ (oder Taste `C`): Mensch, Leicht, Mittel, Schwer. Der Computer spielt Rot; der Mensch steuert Blau dann mit WASD oder den Pfeiltasten.
- Drückt dieselben „Tasten“ wie ein Mensch, entscheidet in Abständen neu (Leicht 0,34 s, Mittel 0,2 s, Schwer 0,1 s).
- Hält je nach Waffe Abstand (Puster: ganz nah), zielt geradeaus oder schräg nach unten, Mittel/Schwer zielen vor.
- Springt zu höheren Gegnern, fällt zu tieferen durch (nur wenn darunter etwas ist), springt über die Lücke, läuft nicht von Kanten.
- Kommt nach Treffern zurück aufs Blatt (Doppelsprung am höchsten Punkt, unter Blöcken außen herum), weicht Kugeln aus, holt Waffenkarten.
- Getestet Computer gegen Computer, je 6 Spiele: Schwer schlägt Mittel 5–6 von 6, Mittel schlägt Leicht 6 von 6; alle Spiele enden (Heft ~30–60 s, Doppelseite ~40–115 s); 5 von 192 Rausflügen ohne vorherigen Treffer.

## Look
Gleiches System wie die anderen Spiele (Papier/Tinte, Tafel im Dunkelmodus, „‹ Alle Spiele“, Hell/Dunkel-Knopf).
Eigener Charakter: liniertes Heftpapier mit rotem Rand, Plattformen als dicke Filzstiftstriche, wer rausfliegt, hinterlässt einen Tintenklecks am Blattrand.

## Bewusst noch nicht drin
Online (im Startmenü steht in der Lobby deshalb „Online kommt bald“).
