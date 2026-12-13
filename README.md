# Spielesammlung

Spiele für den Abend im Browser: an einem Gerät, gegen den Computer oder online mit Freunden. Die Sammlung ist ein Rummelplatz, jedes Spiel eine Bude, bei Tag (hell) oder bei Nacht (dunkel, mit leuchtenden Glühbirnen). In der Demo (`?demo`) sieht sie aus wie eine Apple-App (iOS 26, Liquid Glass).

**Startmenü:** https://sertywin.github.io/rikoschett/spiele.html · mit Demo-Spielen und -Funktionen: https://sertywin.github.io/rikoschett/spiele.html?demo

## Spiele
Alle Spiele teilen das Aussehen **Rummel** ([docs/rummel.md](docs/rummel.md)): Titel in Leuchtschrift aus Glühbirnen, jede Bude mit eigener Markise, Eintrittskarten als Kacheln, ein Ring aus Glühbirnen um die Wahl, der rote Jahrmarktsknopf für „Los“. **In der Demo** zeigt jede Seite stattdessen ihre Fassung im Aussehen **Apfel** ([docs/apfel.md](docs/apfel.md)): iOS-Systemfarben, SF Pro (sonst Inter), Menüs wie die Einstellungen, Spiele als Karten wie im App Store, die Wahl mit blauem Häkchen, „Los“ als blaue Kapsel. Glas nur auf dem, was über dem Inhalt schwebt (Leiste, Los, Anzeigen im Spiel, Dialoge). Der Menü-Aufbau bleibt: Schritte von oben nach unten, alles auf einen Blick, „Los“ unten rechts.


| Spiel | Worum es geht | Wer spielt | Mehr |
|---|---|---|---|
| [Rikoschett](https://sertywin.github.io/rikoschett/) | Panzerduell, Kugeln prallen dreimal von den Wänden ab | 1–2 an einem Gerät, gegen den Computer, online bis 4 | [docs/rikoschett.md](docs/rikoschett.md) |
| [Größen schätzen](https://sertywin.github.io/rikoschett/groessen.html) | Eins steht im echten Maßstab da, das andere ziehst du auf seine wahre Größe | allein, zu zweit an einem Gerät, online bis 4 | – |
| [Hakenschlag](https://sertywin.github.io/rikoschett/hakenschlag.html) | Jeder gegen jeden mit Enterhaken, auch Flagge erobern | gegen den Computer, online bis 6 | [docs/hakenschlag.md](docs/hakenschlag.md) |
| [Formklau](https://sertywin.github.io/formklau/) | eigenes Projekt, im Startmenü mit dabei | 1–2 an einem Gerät, online zu zweit | – |

Nur per Link, nicht im Startmenü:

| Spiel | Worum es geht | Mehr |
|---|---|---|
| [Querschläger](https://sertywin.github.io/rikoschett/querschlaeger.html?demo) | Blackjack, bei dem jeder einem anderen eine Karte zuschießt | [docs/querschlaeger.md](docs/querschlaeger.md) |
| [Rauswurf](https://sertywin.github.io/rikoschett/rauswurf.html) | Prototyp: Schüsse schubsen, raus ist, wer vom Blatt fliegt | [docs/rauswurf.md](docs/rauswurf.md) |

## Online und Spieleabend
Im Startmenü „Lobby erstellen“ und den Code oder Link an Freunde schicken; dort wird abgestimmt, was gespielt wird, und nach jeder Partie geht es zurück in die Lobby. Die Verbindung läuft per WebRTC (PeerJS) direkt zwischen den Browsern, online gilt, was der Gastgeber eingestellt hat. Profil, Farben und Abend-Wertung: [docs/spieleabend.md](docs/spieleabend.md).

## Demo-Modus
Neues kommt zuerst hinter `?demo` (oder den Demo-Schalter im Spiel); ohne Demo bleibt alles, wie es war. Was gerade in der Demo steckt, steht bei den einzelnen Spielen.

## Für Entwickler
- Jedes Spiel ist eine einzelne HTML-Datei ohne Build-Schritt. Gemeinsam genutzt werden `thema.js` (Hell/Dunkel), `profil.js` (Name, Farbe, Abend-Wertung), `netz.js` (Online-Verbindung, bisher in Größen schätzen und Querschläger) `plan.css`/`plan.js` (Menü-Bausteine: nummerierte Schritte, Kacheln, Kreis um die Wahl; auch Formklau lädt sie aus diesem Ordner) `rummel/` (das Aussehen ohne Demo, siehe [docs/rummel.md](docs/rummel.md)) und `apfel/` (das Aussehen in der Demo: Farben, Glas, Bausteine, Symbole, siehe [docs/apfel.md](docs/apfel.md); Musterblatt `tests/apfel-muster.html`). Jede Seite gibt es zweimal: `spiele.html`, `index.html` (Rikoschett), `groessen.html` … im Rummel-Look und daneben `spiele-apfel.html`, `rikoschett-apfel.html`, `groessen-apfel.html` … im Apfel-Look. `apfel/weiche.js` (als erstes Skript jeder Seite) leitet mit `?demo` oder eingeschalteter Demo auf die Apfel-Fassung und ohne Demo zurück. Änderungen an einem Spiel also in beiden Dateien machen. Schriften (`schriften/`) und PeerJS (`lib/`) liegen selbst im Projekt, damit beim Laden keine Anfrage an Google Fonts oder ein CDN geht; Lizenzen jeweils in `LIZENZ.md` dort.
- **Tests:** `node tests/alle.mjs` führt alle schnellen Tests aus (Regeln und `netz.js` in Node, dann alle Seiten in Edge ohne Fenster, mit eigenem Webserver). Auf GitHub laufen sie bei jedem Hochladen von selbst (`.github/workflows/tests.yml`, dort mit Chrome und ohne Formklau).
- **Online-Tests** mit echten Verbindungen laufen einzeln: `node tests/<spiel>-e2e.mjs <URL der Seite>` (z. B. `file:///…/groessen.html` oder die veröffentlichte Seite); sie brauchen Internet für den PeerJS-Server.
- Entwürfe und Baupläne: `docs/superpowers/` (erledigte Pläne unter `plans/erledigt/`).
