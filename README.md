# Spielesammlung

Spiele für den Abend im Browser: an einem Gerät, gegen den Computer oder online mit Freunden. Die Sammlung sieht aus wie eine Apple-App (iOS 26, Liquid Glass), in Hell und Dunkel.

**Startmenü:** https://sertywin.github.io/rikoschett/ · mit Demo-Spielen und -Funktionen: https://sertywin.github.io/rikoschett/?demo

## Spiele
Alle Spiele teilen das Aussehen **Apfel** ([docs/apfel.md](docs/apfel.md)): iOS-Systemfarben, SF Pro (sonst Inter), Menüs wie die Einstellungen, Spiele als Karten wie im App Store, die Wahl mit blauem Häkchen, „Los“ als blaue Kapsel. Glas nur auf dem, was über dem Inhalt schwebt (Leiste, Los, Anzeigen im Spiel, Dialoge). Der Menü-Aufbau bleibt: Schritte von oben nach unten, alles auf einen Blick, „Los“ unten rechts.


| Spiel | Worum es geht | Wer spielt | Mehr |
|---|---|---|---|
| [Rikoschett](https://sertywin.github.io/rikoschett/rikoschett.html) | Panzerduell, Kugeln prallen dreimal von den Wänden ab | 1–2 an einem Gerät, gegen den Computer, online bis 4 | [docs/rikoschett.md](docs/rikoschett.md) |
| [Größen schätzen](https://sertywin.github.io/rikoschett/groessen.html) | Eins steht im echten Maßstab da, das andere ziehst du auf seine wahre Größe | 1–4 an einem Gerät, gegen den Computer, online bis 4 | [docs/groessen.md](docs/groessen.md) |
| [Hakenschlag](https://sertywin.github.io/rikoschett/hakenschlag.html) | Jeder gegen jeden mit Enterhaken, auch Flagge erobern, Waffenwechsel und Zeitbombe | gegen den Computer, online bis 6 | [docs/hakenschlag.md](docs/hakenschlag.md) |
| [Formklau](https://sertywin.github.io/formklau/) | eigenes Projekt, im Startmenü mit dabei | 1–2 an einem Gerät, online zu zweit | – |

Alle Spiele lassen sich auch **mit dem Finger** auf Handy und Tablet spielen, quer und hochkant.

Nur per Link, nicht im Startmenü:

| Spiel | Worum es geht | Mehr |
|---|---|---|
| [Querschläger](https://sertywin.github.io/rikoschett/querschlaeger.html?demo) | Blackjack, bei dem jeder einem anderen eine Karte zuschießt | [docs/querschlaeger.md](docs/querschlaeger.md) |
| [Rauswurf](https://sertywin.github.io/rikoschett/rauswurf.html) | Prototyp: Schüsse schubsen, raus ist, wer vom Blatt fliegt | [docs/rauswurf.md](docs/rauswurf.md) |

## Online und Spieleabend
Im Startmenü „Lobby erstellen“ und den Code oder Link an Freunde schicken; dort wird abgestimmt, was gespielt wird, und nach jeder Partie geht es zurück in die Lobby. Die Verbindung läuft per WebRTC (PeerJS) direkt zwischen den Browsern, online gilt, was der Gastgeber eingestellt hat. Profil, Farben und Abend-Wertung: [docs/spieleabend.md](docs/spieleabend.md).

Zu mehreren an einem Gerät: Im Startmenü unter „Heute Abend“ einen Spielabend für zwei bis sechs Leute starten, frei oder als Turnier mit Spielplan, Finale und Siegerehrung.

## Demo-Modus
Neues kommt zuerst hinter `?demo` (oder den Demo-Schalter im Spiel); ohne Demo bleibt alles, wie es war. Was gerade in der Demo steckt, steht bei den einzelnen Spielen.

## Für Entwickler
- Jedes Spiel ist eine einzelne HTML-Datei ohne Build-Schritt. Gemeinsam genutzt werden `thema.js` (Hell/Dunkel), `profil.js` (Name, Farbe, Abend-Wertung), `netz.js` (Online-Verbindung, bisher in Größen schätzen und Querschläger) `plan.css`/`plan.js` (Menü-Bausteine: nummerierte Schritte, Kacheln, Kreis um die Wahl; auch Formklau lädt sie aus diesem Ordner) und `apfel/` (das Aussehen aller Seiten: Farben, Glas, Bausteine, Figuren der Profilfarben, Symbole, siehe [docs/apfel.md](docs/apfel.md); Musterblätter `tests/apfel-muster.html` und `tests/figuren-muster.html`). Schriften (`schriften/`) und PeerJS (`lib/`) liegen selbst im Projekt, damit beim Laden keine Anfrage an Google Fonts oder ein CDN geht; Lizenzen jeweils in `LIZENZ.md` dort.
- **Tests:** `node tests/alle.mjs` führt alle schnellen Tests aus (Regeln und `netz.js` in Node, dann alle Seiten in Edge ohne Fenster, mit eigenem Webserver). Auf GitHub laufen sie bei jedem Hochladen von selbst (`.github/workflows/tests.yml`, dort mit Chrome und Formklaus `main`). Die Formklau-Tests liegen im Formklau-Projekt (`tests/`), nur sie: `node tests/alle.mjs formklau`.
- **Online-Tests** mit echten Verbindungen laufen einzeln: `node tests/<spiel>-e2e.mjs <URL der Seite>` (z. B. `file:///…/groessen.html` oder die veröffentlichte Seite); sie brauchen Internet für den PeerJS-Server.
