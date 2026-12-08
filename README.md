# Rikoschett

Panzerduell im Browser. Kugeln prallen bis zu dreimal von den Wänden ab – pass auf dich selbst auf.

**Spielen:** https://sertywin.github.io/rikoschett/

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

- **Geist:** ganz unsichtbar bis zum ersten Schuss (höchstens 30 s); auch der Tintenfresser sieht einen dann nicht.
- **Tintenfresser:** jagt 20 s, frisst nur einen, Schüsse lähmen ihn länger, Verwirrung verwirrt ihn kurz mit.
- **Zielvisier:** zeigt 20 s die ganze Schussbahn mit allen Abprallern.
- **Klon:** ein zweiter Panzer fährt 15 s als Trupp neben dir her und schießt mit, wenn du schießt.
- **Herausgenommen:** Minen und 3-fach.

Mit `?demo&fresser` taucht der Tintenfresser alle paar Sekunden auf (zum Ausprobieren).

### Kurvenkratzer (Demo)
Ein Rennen auf Karopapier. Jedes Auto hat Schwung: Es fährt so weit wie im letzten Zug, nur ein Kästchen lässt sich nachsteuern. Alle wählen gleichzeitig; wer die Bande trifft, steht still und setzt einen Zug aus, und landen zwei auf demselben Punkt, wird das langsamere weggeschubst.

- **Spielen:** https://sertywin.github.io/rikoschett/kurvenkratzer.html?demo (ohne Demo: https://sertywin.github.io/rikoschett/kurvenkratzer.html). Steht nicht im Startmenü, nur per Link.
- Fünf Strecken (Oval, Haarnadel, Schikane, Lange Gerade, Engstelle) oder Zufall; **allein gegen 1–3 Bots** (einfach oder schwer) oder **online** bis vier über Code oder Link, 10 Sekunden pro Zug.
- Tasten: `Q W E / A S D / Y X C` oder Nummernblock – einmal drücken zeigt die Fahrt, zweimal (oder `Enter`) fährt. Oder auf einen der neun Kreise klicken.
- Regeln als Code: `kurvenkratzer-regeln.js`. Tests: `node --test tests/kurvenkratzer-regeln.test.mjs`, `tests/seite.html?t=kurvenkratzer`, online `node tests/kurvenkratzer-e2e.mjs <URL von kurvenkratzer.html>`.

### Querschläger (Demo)
Ein Kartenspiel: Blackjack gegen einen Bot-Dealer, aber nach dem Ziehen schießt jeder gleichzeitig und verdeckt einem Mitspieler seine niedrigste Karte zu. Wer dadurch über 21 kommt, verliert seinen Einsatz, der Schütze bekommt so viel, wie er selbst gesetzt hat. Nach 10 Runden gewinnt, wer die meisten Chips hat.

- **Spielen:** https://sertywin.github.io/rikoschett/querschlaeger.html?demo (ohne Demo: https://sertywin.github.io/rikoschett/querschlaeger.html). Steht nicht im Startmenü und nicht in der Lobby, nur per Link.
- **Allein gegen Bots** (1–3, einfach oder schwer), **an einem Gerät** (2–4, vor der Sabotage wird das Gerät reihum weitergegeben) oder **online** bis vier über Code oder Link.
- Online hat jeder 20 Sekunden pro Entscheidung. Verlässt jemand das Spiel, übernimmt ein Bot seinen Platz.
- Tasten: `1`–`5` Einsatz, `Enter` setzen, `K` Karte, `S` stehen, in der Sabotage `1`–`3` Ziel, `Enter` schießen, `P` passen.
- Regeln als Code: `querschlaeger-regeln.js`, Simulation dazu: `docs/querschlaeger-simulation.md`.
- Tests: `node --test tests/querschlaeger-regeln.test.mjs`, `tests/seite.html?t=querschlaeger`, online `node tests/querschlaeger-e2e.mjs <URL von querschlaeger.html>`.

### Profil und Spieleabend (Demo, alle Spiele)
Startmenü mit Demo: https://sertywin.github.io/rikoschett/spiele.html?demo (ohne Demo: https://sertywin.github.io/rikoschett/spiele.html). Einmal mit `?demo` geöffnet, merkt sich der Tab das; oben rechts lässt es sich mit „Demo an/aus“ umschalten.

- **Profil:** Name (bis 12 Zeichen) und eine von acht Farben, oben im Startmenü einstellbar; das Startmenü begrüßt dich mit Namen, zeigt deine Farbe und welches Spiel du zuletzt gespielt hast.
- **Lobby:** Jeder erscheint mit Name und Farbe. Wollen zwei dieselbe Farbe, steht „Farbe doppelt“ da; wer später kam, kann umwählen, sonst bekommt er beim Auslosen eine freie Farbe.
- **Offene Abstimmung:** Jede Stimme steht sofort mit Namen auf der Karte.
- **In den Spielen:** Rikoschett, Größen schätzen, Hakenschlag und Formklau zeigen Namen und Farben aus der Lobby (im Teamspiel gelten die Teamfarben). Du selbst bleibst „Du“.
- **Abend-Wertung:** Der Gastgeber zählt mit, wer welches Spiel gewonnen hat; zurück in der Lobby sehen alle den Stand und die Liste der Partien. Siege von Computern zählen niemandem, abgebrochene Spiele stehen mit „–“ da.

Online gilt, was der Gastgeber eingestellt hat. Tests: `tests/seite.html?t=lobby|groessen|hakenschlag|formklau` und `tests/run.html` im Browser oder per `node tests/einheit.mjs <URL>`.

Online-Verbindung per WebRTC (PeerJS), direkt zwischen den Browsern.

## Tests
Alle schnellen Tests auf einmal: `node tests/alle.mjs` (Regel-Tests in Node, dann alle Seiten-Tests in Edge ohne Fenster; startet seinen eigenen Webserver). Die Online-Tests (`tests/*-e2e.mjs`) laufen einzeln gegen die veröffentlichte Seite.

Hell/Dunkel steckt für alle Seiten in `thema.js`, Name, Farbe und Abend-Wertung in `profil.js`.
