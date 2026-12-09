# Rikoschett

Panzerduell im Browser. Kugeln prallen bis zu dreimal von den Wänden ab – pass auf dich selbst auf.

**Spielen:** https://sertywin.github.io/rikoschett/ · Tests: `tests/run.html` (Teil von `node tests/alle.mjs`)

## Starten
Im Menü mit den Pfeiltasten (oder per Klick) eine Spielart wählen und mit der Leertaste starten:

- **Zu zweit:** an einer Tastatur – Spieler 1 = WASD + Leertaste, Spieler 2 = Pfeiltasten + Enter
- **Gegen den Computer:** du steuerst mit WASD oder den Pfeiltasten; die Stärke (Leicht, Mittel, Schwer, Extrem) unten bei „Computer“ wählen
- **Online:** „Spiel erstellen“ → Einladungslink oder Code an einen Freund schicken

Unter den Spielarten lassen sich per Klick einstellen: **Modus**, **Karte**, **Ziel**, **Panzer** (2 bis 6, auch „2 gegen 2“ und „3 gegen 3“) und **Computer**-Stärke. `Esc` oder `P` pausiert, `M` schaltet den Ton.

## Modi
- **Klassisch:** Wer die Runde überlebt, punktet; jede Runde eine neue Karte.
- **Jagd:** Nach 2 Sekunden wieder im Spiel – wer zuerst genug Abschüsse hat, gewinnt.
- **Hügel:** Halte die Zone in der Mitte allein.
- **Fahnenraub:** Klau die gegnerische Fahne und bring sie zu deiner Basis.
- **Chaos:** Power-ups regnen vom Himmel, jeder startet bewaffnet.
- **König:** Wer die Krone trägt, bekommt jede Sekunde einen Punkt; wer den König abschießt, übernimmt sie.

Mit mehr als zwei Panzern fährt alle Plätze über die Menschen hinaus der Computer, jeder gegen jeden (auch online). In Teams treffen sich Mitspieler nicht, Punkte zählen fürs Team.

## Power-ups
Laser, 3-fach, Rakete, Minen, Schrot, Bohrer, Streubombe, Schild, Turbo, Geist, Verwirrung und der seltene **Tintenfresser**, der 30 Sekunden lang die Gegner jagt. Die Übersicht steht im Menü unter „Power-ups“.

## Demo-Modus
Neues kommt zuerst in den Demo-Modus: unten rechts im Menü „Demo: an“ klicken oder https://sertywin.github.io/rikoschett/?demo öffnen. Online gilt die Einstellung dessen, der das Spiel eröffnet. Zurzeit in der Demo:

- **Hauptmenü „Gefechtsplan“:** drei Schritte – Wer spielt?, Was?, Wo? – mit allen Spielarten, Modi (mit Symbol) und Karten (als Skizze) auf einen Blick; ein Klick wählt, der Rotstift kreist die Wahl ein. Computer-Stufe, Ziel und Panzerzahl stehen als Knöpfe daneben, „Los“ unten rechts. Tastatur wie bisher: ↑/↓ Spielart, Leertaste los. Bei Fahnenraub sind 3–6 Panzer ausgegraut.
- **Geist:** ganz unsichtbar bis zum ersten Schuss (höchstens 30 s); auch der Tintenfresser sieht einen dann nicht.
- **Tintenfresser:** jagt 20 s, frisst nur einen, Schüsse lähmen ihn länger, Verwirrung verwirrt ihn kurz mit.
- **Zielvisier:** zeigt 20 s die ganze Schussbahn mit allen Abprallern.
- **Klon:** ein zweiter Panzer fährt 15 s als Trupp neben dir her und schießt mit, wenn du schießt.
- **Teams:** Wer im Teamspiel (2 gegen 2, 3 gegen 3) abgeschossen wird, ist erst nach 6 statt 2 Sekunden wieder dabei – ein Abschuss bringt dem anderen Team spürbar Überzahl.
- **Herausgenommen:** Minen und 3-fach.

Mit `?demo&fresser` taucht der Tintenfresser alle paar Sekunden auf (zum Ausprobieren).
