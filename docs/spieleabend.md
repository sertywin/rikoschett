# Profil und Spieleabend (Demo, alle Spiele)
Startmenü mit Demo: https://sertywin.github.io/rikoschett/spiele.html?demo (ohne Demo: https://sertywin.github.io/rikoschett/spiele.html). Einmal mit `?demo` geöffnet, merkt sich der Tab das; oben rechts lässt es sich mit „Demo an/aus“ umschalten.

- **Profil:** Name (bis 12 Zeichen) und eine von acht Farben, oben im Startmenü einstellbar; das Startmenü begrüßt dich mit Namen, zeigt deine Farbe und welches Spiel du zuletzt gespielt hast.
- **Lobby:** Jeder erscheint mit Name und Farbe. Wollen zwei dieselbe Farbe, steht „Farbe doppelt“ da; wer später kam, kann umwählen, sonst bekommt er beim Auslosen eine freie Farbe.
- **Offene Abstimmung:** Jede Stimme steht sofort mit Namen auf der Karte.
- **In den Spielen:** Rikoschett, Größen schätzen, Hakenschlag und Formklau zeigen Namen und Farben aus der Lobby (im Teamspiel gelten die Teamfarben). Du selbst bleibst „Du“.
- **Abend-Wertung:** Der Gastgeber zählt mit, wer welches Spiel gewonnen hat; zurück in der Lobby sehen alle den Stand und die Liste der Partien. Siege von Computern zählen niemandem, abgebrochene Spiele stehen mit „–“ da.

Online gilt, was der Gastgeber eingestellt hat. Tests: `tests/seite.html?t=lobby|groessen|hakenschlag|formklau` und `tests/run.html` im Browser, alle zusammen mit `node tests/alle.mjs`; online `node tests/lobby-e2e.mjs <URL von spiele.html>`.
