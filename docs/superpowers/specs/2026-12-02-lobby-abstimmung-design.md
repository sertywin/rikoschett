# Lobby mit Abstimmung im Startmenü

## Worum es geht

Zwei Freunde an zwei Geräten verbinden sich über Code oder Link in einer Lobby im Startmenü (`rikoschett/spiele.html`). Jeder hat genau eine Stimme und muss abstimmen. Gewählt wird unter allen drei Spielen: Formklau, Rikoschett und Größen schätzen. Danach landen beide zusammen im Gewinnerspiel. Ziel: Keiner bestimmt allein, was gespielt wird.

## Entscheidungen von Robin

- Die Lobby funktioniert online, **per Code oder Link**, jeder an seinem eigenen Gerät.
- **Jeder hat eine Stimme, Abstimmen ist Pflicht.** Erst wenn beide abgestimmt haben, gibt es ein Ergebnis.
- **Bei Gleichstand entscheidet der Zufall** zwischen den beiden gewählten Spielen, sichtbar animiert.
- **Größen schätzen braucht einen Online-Modus**, damit es in der Lobby wählbar ist.
- **Ort: im Startmenü (Weg A).** Die Lobby ersetzt den Kasten „Online mit einem Freund“.

## Ziele

- Lobby erstellen: Es gibt einen Code und einen Link zum Kopieren oder Teilen. Der Freund tritt per Link oder per Code bei.
- Abstimmen direkt auf den drei Spielkarten. Ergebnis zeigen, bei Gleichstand Zufall, dann starten beide automatisch.
- Die Übergabe ins Spiel nutzt das vorhandene Verfahren: Gastgeber `?host=CODE`, Freund `?join=CODE`. Der Freund wartet bis zu 5 Minuten auf den Gastgeber.

## Nicht-Ziele

- Mehr als zwei Personen in einer Lobby. Alle drei Spiele sind online für genau zwei gebaut.
- Die Verbindung bleibt nicht über mehrere Spiele bestehen. Nach dem Spiel führt „‹ Alle Spiele“ ins Startmenü, dort öffnet man bei Bedarf eine neue Lobby.
- Kein Chat, keine Namen, keine Konten.

## Anti-Ziele

Daran wäre die Lobby trotz funktionierender Technik gescheitert:

- Einer kann allein entscheiden, zum Beispiel durch doppelte Stimme oder Umstimmen, nachdem er die Stimme des anderen gesehen hat.
- Beide landen in verschiedenen Spielen, oder einer bleibt ohne Rückmeldung hängen.
- Ein Spiel wird gewählt, das online gar nicht geht.

## Ansätze

| Ansatz | Abwägung | Gewählt |
|---|---|---|
| A: Lobby im Startmenü, ersetzt „Online mit einem Freund“ | Nur noch ein Weg zum Online-Spielen, nutzt die vorhandenen Karten und die getestete Übergabe; `spiele.html` wird größer und wird mit der Größen-Sitzung geteilt | **Ja (Robin)** |
| B: Eigene Seite `lobby.html` | Viel Platz und eigener Charakter; ein Schritt mehr, zwei Online-Wege nebeneinander | Nein |
| C: Lobby in jedem Spiel, Spielwechsel ohne Neuladen | Würde alle drei Spiele zu einer App verschmelzen, viel zu groß | Verworfen |

## Ablauf

1. **Start:** Im Kasten stehen „Lobby erstellen“ und „Code eingeben, Beitreten“. Die bisherige Spielauswahl mit den Knöpfen Formklau/Rikoschett fällt weg.
2. **Gastgeber wartet:** Code groß, dazu der Link `…/rikoschett/spiele.html?lobby=CODE` mit den Knöpfen „Link kopieren“ und „Teilen“. Status: „Warte auf deinen Freund…“.
3. **Freund kommt:** per Link (`?lobby=CODE` tritt automatisch bei, wartet bis zu 5 Minuten wie bei den Spielen) oder per Code. Beide sehen „Verbunden – stimmt ab“. Die Seite scrollt zu den Karten.
4. **Abstimmen:** Im Lobby-Modus startet ein Klick auf eine Karte (oder die Taste F/R/G) kein Spiel mehr, sondern gibt die Stimme ab. Die eigene Stimme bekommt einen Stempel auf der Karte, in der eigenen Farbe (Spieler 1 blaugrün, Spieler 2 rot). Umstimmen geht, solange der andere noch nicht abgestimmt hat.
5. **Geheime Wahl:** Was der andere gewählt hat, ist bis zum Ende verdeckt. Man sieht nur „Dein Freund hat abgestimmt“. Sobald beide abgestimmt haben, ist die Wahl fest. Beide Stempel werden gleichzeitig aufgedeckt.
6. **Ergebnis:** Bei gleicher Wahl ist das Spiel gewählt. Bei verschiedener Wahl springt eine Markierung ein paar Mal zwischen den beiden gewählten Karten hin und her und bleibt auf dem Gewinner stehen, etwa 2 Sekunden. Beide sehen dieselbe Animation mit demselben Ergebnis.
7. **Start:** „Formklau startet…“, dann nach kurzer Pause der Wechsel ins Spiel. Der Gastgeber geht mit `?host=SPIELCODE`, der Freund mit `?join=SPIELCODE`.
8. **Abbruch:** „Lobby verlassen“ ist jederzeit möglich. Bricht die Verbindung ab, sieht der andere „Dein Freund hat die Lobby verlassen“ und landet wieder im Startzustand. Bei „Reduced Motion“ entfällt die Animation, das Ergebnis steht sofort da.

## Technik

- **Verbindung:** PeerJS über denselben CDN-Link wie in den Spielen. Präfix `spiele-lobby-v1-` plus 5 Zeichen aus `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Der Gastgeber ist die Instanz, die entscheidet.
- **Nachrichten** (JSON):
  - `{t:'vote', g}`: Freund an Gastgeber, `g` ist das Spiel oder `null`.
  - `{t:'state', host, guest, locked}`: Gastgeber an Freund. Hier steht nur, wer abgestimmt hat, nicht was.
  - `{t:'result', votes:[g1,g2], win, path:[…]}`: die Reihenfolge der Karten für die Animation.
  - `{t:'go', g, code}`: der neue Spielcode.
  - `{t:'bye'}`: Lobby verlassen.
- **Zufall:** Der Gastgeber würfelt mit `crypto.getRandomValues` und schickt das Ergebnis samt Animationsfolge. Der Freund würfelt nicht selbst, deshalb sehen beide dasselbe.
- **Spielliste:** `GAMES` bekommt `online: true|false`. Karten mit `online: false` sind im Lobby-Modus nicht wählbar und tragen den Hinweis „Online kommt bald“.
- **Übergabe:** Der Gastgeber erzeugt den Spielcode, sendet `go`, wartet etwa 600 ms und wechselt die Seite. Der Freund wechselt sofort; die Geduld von 5 Minuten im Spiel fängt die Reihenfolge ab. Das ist für Formklau und Rikoschett schon gebaut und getestet.
- **Link der Lobby:** wie bei der heutigen Einladung. Auf `*.github.io` relativ, lokal (Datei oder localhost) die veröffentlichte Adresse `https://sertywin.github.io/rikoschett/spiele.html?lobby=CODE`.

## Vereinbarung mit der Größen-Sitzung

Damit Größen schätzen in der Lobby wählbar wird, muss `groessen.html` dieselbe Übergabe können wie die anderen Spiele:

- `?host=CODE` eröffnet ein Online-Spiel zu zweit mit genau diesem Code.
- `?join=CODE` tritt bei und wartet bis zu 5 Minuten auf den Gastgeber.
- PeerJS-Präfix nach eigener Wahl, zum Beispiel `groessen-v1-`, und ein Online-Modus „Online zu zweit“ (wer zieht wann, wer sieht was).

Bis das fertig ist, steht im Startmenü `online: false` für Größen schätzen. Das Umstellen auf `true` gehört dann zum Commit der Größen-Sitzung.

## Was der Bauende selbst entscheidet

- Genaue Gestaltung von Stempel, Status-Texten und Animation, im Stil des Startmenüs: Papier und Tinte, jede Karte mit eigenem Charakter.
- Mobile Darstellung: Karten untereinander, Status-Kasten darunter, nach dem Verbinden zu den Karten scrollen.

## Eigene Festlegungen beim Ausarbeiten

Diese Punkte hat Robin nicht entschieden, ich habe sie festgelegt. Er kann sie korrigieren:

- Geheime Wahl bis beide abgestimmt haben (gegen Umstimmen nach dem Blick auf die andere Stimme).
- Umstimmen nur, solange der andere noch nicht abgestimmt hat.
- Genau zwei Personen pro Lobby; ein Dritter wird abgewiesen mit „Lobby ist voll“.
- Die alte Einladung mit Spielwahl im Startmenü entfällt; die Einladungen in den Spielen selbst bleiben.
