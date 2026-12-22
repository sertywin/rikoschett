# Rauswurf – Prototyp-Brief

> Seit dem 4.12.2026 steht Rauswurf nicht mehr im Startmenü (`index.html`) und ist dort in der Lobby nicht mehr wählbar. Das Spiel selbst ist unverändert und über `rauswurf.html` direkt spielbar, auch online über den eigenen Code oder Einladungslink.

**Frage, die der Prototyp beantworten soll:** Macht es Spaß, wenn Schüsse nicht verletzen, sondern schubsen – und man nur verliert, wenn man aus der Arena fliegt?

## Kern
- Zwei Kreise an einem Gerät (Tastatur oder Touchscreen), eine Arena: ein festes Hauptpodest und drei Plattformen, durch die man von unten springen und mit „runter“ durchfallen kann.
- Jeder Treffer erhöht den **Prozentwert** des Getroffenen. Je höher er ist, desto weiter fliegt man beim nächsten Treffer.
- Raus ist, wer den Rand des Blatts verlässt. Jeder hat 3 Leben.
- Eine Waffe, der **Schubser**: 6 Schuss pro Magazin, dann kurz nachladen. Rückstoß schiebt einen selbst ein Stück zurück.
- Laufen, Springen mit Doppelsprung, kurzer und langer Sprung, Coyote Time, schnelles Fallen.

## Steuerung
| | Blau | Rot |
|---|---|---|
| Laufen | A / D | ← / → |
| Springen (2×) | Leertaste oder W | ↑ |
| Durchfallen / schnell fallen | S | ↓ |
| Schießen | rechte Maustaste (gedrückt halten) | Enter |

Gegen den Computer und online gehen beide Tastensätze für den einen Menschen. Auf der Siegkarte startet die Leertaste erst nach knapp einer Sekunde eine neue Runde, damit ein letzter Sprung nicht aus Versehen neu startet.

## Touch
Wer mit dem Finger spielt (`touchGeraet()` = `Finger.aktiv()` aus `apfel/touch.js`: zuletzt benutzt gewinnt, also auch am
Notebook mit Touchscreen), bekommt im laufenden Spiel eine Bildschirmsteuerung:
- **Allein und online:** Die linke Hälfte ist das Steuerfeld. Der Stick erscheint, wo der Daumen aufsetzt (ein leiser Ring
  zeigt die Ruhelage): zur Seite laufen, nach unten durchfallen und schräg nach unten schießen. Rechts unten die Knöpfe
  Pfeil (Springen, halten springt höher, Doppelsprung) und Fadenkreuz (Schießen, halten).
- **Zu zweit an einem Gerät:** Blau hat die linke, Rot die rechte Bildschirmhälfte, außen das Steuerfeld, innen die Knöpfe in
  der Spielerfarbe. Quer liegen sie nebeneinander unter dem Podest, hochkant übereinander unter dem Spielfeld.

Beliebig viele Finger gleichzeitig. Intern sind es zwei weitere Tastensätze (`TOUCH`, `TOUCH2`), deren Codes in `held` stehen;
Springen und Durchfallen laufen über `spielDruck()` wie die Tasten, auch beim Online-Gast. Der Punktestand liegt mit dem Finger
oben statt unten, hochkant rückt das Spielfeld nach oben. Oben links gibt es im Spiel auf allen Geräten einen Pause-Knopf (wie
Esc). In der Pause stehen die Knöpfe vor der Erklärung, und gleich nach dem Ende (0,6 s) zählt ein Tipp noch nicht. Die Tabelle
„Steuerung“ zeigt mit dem Finger die Bildschirmsteuerung statt der Tasten.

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

## Online
Im Menü „Online mit einem Freund“ (Taste `O`): Spiel erstellen (Code + Einladungslink) oder Code eingeben. Auch über die Lobby im Startmenü (`?host=CODE` / `?join=CODE`), zurück mit „Zur Lobby“.
- Wie Rikoschett: Der Gastgeber spielt Blau, rechnet alles und schickt ~60 Schnappschüsse pro Sekunde; der Freund spielt Rot und schickt nur seine Tasten (Sprung und Durchfallen als Zähler, damit kein kurzer Druck verloren geht). Beide steuern mit WASD oder den Pfeilen.
- Effekte und Töne laufen über `emit()`: lokal sofort, online zusätzlich als Ereignis im Schnappschuss. Farben gehen als Spielernummer mit, damit sie zum Hell/Dunkel des Freundes passen.
- Der Gastgeber wählt die Arena (auch zwischen den Runden); Pause, „Noch mal“, „Zur Lobby“ und „Spiel verlassen“ gehen von beiden aus.
- Steht die Schleife des Gastgebers (Tab im Hintergrund oder verdeckt), treiben die Tasten des Freundes das Spiel weiter.
- Ohne Vorhersage: Der Freund sieht sich selbst um die Verzögerung später laufen. Getestet mit zwei Tabs; über echtes Internet noch nicht.

Zwischen den Schnappschüssen laufen Figuren und Kugeln beim Gast mit ihrer Geschwindigkeit weiter, Abweichungen werden weich
ausgeglichen. Der Schnappschuss trägt dafür Zeitpunkt, Trefferstopp und Landehöhe der Waffenkarte. Auch ohne Netz wird zwischen den
letzten zwei Rechenschritten gezeichnet, damit auf 144 Hz nichts ruckt.

## Look
Gleiches System wie die anderen Spiele (Apfel, [apfel.md](apfel.md)): flache Spielfläche mit feinem Raster, Plattformen
als graue Leisten, Punktestand als Glas-Kapseln, Pause und Ende als Sheets, „Alle Spiele“ als Glas-Knopf.

## Bewusst noch nicht drin
Vorhersage für den Online-Freund (er sieht seine eigenen Bewegungen um die Verzögerung später), mehr als zwei Spieler.
