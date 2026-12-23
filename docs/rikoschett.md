# Rikoschett

Panzerduell im Browser. Kugeln prallen bis zu dreimal von den Wänden ab – pass auf dich selbst auf.

**Spielen:** https://sertywin.github.io/rikoschett/rikoschett.html · Tests: `tests/run.html` (Teil von `node tests/alle.mjs`)

## Starten
Das Menü zeigt drei Schritte wie die iOS-Einstellungen ([apfel.md](apfel.md)), alles mit einem Klick wählbar; die Wahl bekommt einen blauen Rahmen mit Häkchen:

1. **Wer spielt?**
   - **Zu zweit:** an einer Tastatur – Spieler 1 = WASD + Leertaste, Spieler 2 = Pfeiltasten + Enter
   - **Gegen den Computer:** du steuerst mit WASD oder den Pfeiltasten; die Stärke (Leicht, Mittel, Schwer, Extrem) gleich in der Kachel wählen
   - **Online:** „Spiel erstellen“ → Einladungslink oder Code an einen Freund schicken
2. **Was?** einer der acht Modi (mit Symbol)
3. **Wo?** eine der Karten (als Skizze)

Darunter stehen **Ziel** und **Panzer** (2 bis 6, auch „2 gegen 2“ und „3 gegen 3“; bei Fahnenraub sind 3–6 ausgegraut, im Battle Royale sind es 6 bis 12) und unten rechts „Los“. Tastatur: `↑`/`↓` Spielart, Leertaste los. `Esc` oder `P` pausiert, `M` schaltet den Ton.

## Controller
Ein oder zwei Controller (Xbox, PlayStation, MFi). Im Spiel: linker Stick oder Steuerkreuz fährt, A, R1 oder R2 schießt,
Start pausiert; mit zwei Controllern steuert jeder einen Panzer.

Im Menü, in den Fenstern (Steuerung, Power-ups), in der Pause und im Ende markiert der Controller eine Fläche mit einem
blauen Ring: Steuerkreuz oder Stick wandert (halten wiederholt), A drückt, B ist zurück (Fenster schließen, Pause
weiter, Ende ins Menü), Start ist Los bzw. Revanche. Beim Öffnen ist markiert: Titel „Los“, Fenster „Schließen“, Pause
„Weiter“, Ende „Revanche“. Ganz oben noch einmal hoch springt in die Leiste (Alle Spiele, Demo, Steuerung, Power-ups,
Spuren, Ton), runter von dort zurück ins Menü. Solange zuletzt der Controller benutzt wurde, zeigen die Hinweise
Controller-Tasten (B, Start) statt Tastatur-Tasten. Maus oder Tastatur nehmen den Ring wieder weg.

## Modi
- **Klassisch:** Wer die Runde überlebt, punktet; jede Runde eine neue Karte.
- **Jagd:** Nach 2 Sekunden wieder im Spiel – wer zuerst genug Abschüsse hat, gewinnt.
- **Hügel:** Halte die Zone in der Mitte allein.
- **Fahnenraub:** Klau die gegnerische Fahne und bring sie zu deiner Basis.
- **Chaos:** Power-ups regnen vom Himmel, jeder startet bewaffnet.
- **König:** Wer die Krone trägt, bekommt jede Sekunde einen Punkt; wird der König abgeschossen, fällt sie an Ort und Stelle aufs Feld, und jeder kann sie einsammeln (auch der Schütze muss hinfahren). Solange sie frei liegt, steigt niemand näher als zweieinhalb Felder neben ihr ein.
- **Bande:** Nur Abpraller treffen. Bis zur ersten Wand ist jede Kugel blass und verpufft an jedem Panzer, auch am eigenen; danach ist sie scharf. Sonst zählt alles wie in Klassisch (siehe unten).
- **Battle Royale:** Große Karte, 6 bis 12 Panzer, kein Wiedereinstieg; der letzte gewinnt (siehe unten).

**Computer** spielen auf das Ziel des Modus: In Hügel fahren sie in die Zone und halten sie, in Fahnenraub holen sie die gegnerische Fahne, bringen sie heim, holen die eigene zurück und jagen den Fahnendieb. Je höher die Stufe, desto konsequenter (`aiObjective`).

Mit mehr als zwei Panzern fährt alle Plätze über die Menschen hinaus der Computer, jeder gegen jeden (auch online). In Teams treffen sich Mitspieler nicht, Punkte zählen fürs Team, und wer abgeschossen wird, ist erst nach 6 Sekunden wieder dabei.

## Battle Royale
- **Feld:** 28 × 14 Zellen statt 12 × 6, nur im laufenden Spiel (`feldSync`, darum sind `COLS` und `ROWS` veränderlich). Alle Karten gibt es auch groß; bei Festungen hat jeder seine eigene Burg (`BURGEN`).
- **Kamera:** `kameraSync`/`mitKamera`. Sie folgt dem eigenen Panzer im gewohnten Maßstab, zu zweit an einem Gerät beiden; zum Start, für Ausgeschiedene und am Ende zeigt sie das ganze Feld. Alles, was zur Welt gehört, wird in `mitKamera` gezeichnet.
- **Zone:** Ein Rechteck schrumpft in sechs Stufen (`STURM_STUFEN`: Spalten, Reihen, Wartezeit, Dauer) bis auf nichts, damit jede Runde endet, das nächste Ziel ist blau gestrichelt. Wer 4 Sekunden draußen ist, scheidet aus, auch mit Schild. Minikarte oben rechts: Zone, Ziel, Ausschnitt und der eigene Panzer, keine Gegner.
- **Schild:** Jeder startet mit einem, das bis zum ersten Treffer hält; danach ist man 1,5 Sekunden geschützt.
- **Computer:** Sie sehen nicht weiter als ein Mensch auf seinem Ausschnitt, am Anfang lauern und sammeln sie und werden mit jeder Stufe der Zone angriffslustiger. Gemessen Computer gegen Computer: 50 bis 75 Sekunden je Runde, erster Abschuss nach rund 10 Sekunden.
- **Ton und Wackeln** nur von dem, was in der Nähe passiert (`nah`). Sind alle Menschen ausgeschieden, läuft der Rest im Zeitraffer.
- **Online** bis zu vier Menschen, den Rest fährt der Computer. Zu dritt und zu viert geht es über die Spiele-Lobby; gespielt wird, was der Gastgeber zuletzt im Rikoschett-Menü gewählt hat (gespeichert unter `rikoschett-wahl`). Der Schnappschuss enthält zusätzlich die Zone (`Z`) und geht nur jedes zweite Bild raus, weil er doppelt so groß ist.

## Bande
- **Regel:** `blass(b)`: keine Wand berührt, also harmlos. Blasse Kugeln sind hohl gezeichnet, verbrauchen keinen Schild und heben sich mit anderen Kugeln auf wie sonst auch. Der Laser zählt ebenso erst ab der ersten Wand; ein Panzer hält das blasse Stück auf. Das gilt auch für die Kugeln eines Klons.
- **Power-ups:** nur Laser, 3-fach, Schild, Turbo und Verwirrung (`BANDE_PUPS`).
- **Computer:** Direkte Schüsse gelten bei der Suche nicht als Treffer (`aiTrace`). Blassen Kugeln weichen sie nicht aus, sie rechnen aber mit, was nach der ersten Wand kommt (`aiBulletPaths`).
- **Rundendauer** Computer gegen Computer zu zweit, Klassisch → Bande: Leicht 9 → 11 s, Mittel 14 → 16 s, Schwer 20 → 28 s, Extrem 34 → 43 s (je 100 bis 200 Runden); keine Runde hing fest.
- **Online:** Je Kugel geht zusätzlich mit, ob sie schon abgeprallt ist, nur in diesem Modus. Zwischen zwei Schnappschüssen wird sie beim Gast schon an der Wand scharf.
- Für die Spuren zählt hier jeder Abschuss als Abpraller-Treffer.

## Eigener Panzer
Nach jedem Einstieg (Rundenstart und Wiedereinstieg) ziehen sich zwei Ringe auf den eigenen Panzer zusammen, danach bleibt rund
zwei Sekunden ein Ring mit dem Schild „Du“; am Rundenstart leuchtet er zusätzlich durch den Schleier (`fundSync`, `drawFund`). Online
sieht jeder nur seine eigene Markierung, zu zweit an einem Gerät bekommen beide eine mit Namen. Auf kleinen Bildschirmen ist sie
größer; bei „Bewegung reduzieren“ steht sie still.

## Bewegung und Tempo
- **Online-Gast:** Zwischen zwei Schnappschüssen schreibt `gastBild` alles in jedem Bild fort (Panzer, Klone, Tintenfresser, Kugeln samt Abprallern, Zone). Abweichungen laufen weich aus, Wiedereinstieg und neue Runde springen. Der eigene Panzer fährt schon mit den Eingaben, die noch unterwegs sind (`gastSelbst`); entschieden wird alles beim Gastgeber, auch Rempeln. Im Schnappschuss stehen dafür die Uhr des Gastgebers (`T`) und je Kugel eine Nummer, ältere Seiten kommen ohne beides aus.
- **Ruhebild:** Menü und Pause werden nur neu gezeichnet, wenn sich etwas ändert. Kopfzeile und Endblatt liegen auf eigenen Ebenen, im Battle Royale wird nur der Ausschnitt gezeichnet. Kommt das Gerät nicht nach (`Apfel.guete`), wird gröber gezeichnet.
- Animationen ändern nie Regeln oder Zeiten; bei „Bewegung reduzieren“ steht sofort der Endzustand.

## Spielfeld
Das Spiel füllt das Fenster: `resize` passt im Spiel nur Kopfzeile und Feld ein (`SPIEL_RAND`), ohne Obergrenze. Nur das Menü
bleibt höchstens in Originalgröße. Leerer Rand bleibt nur, wenn das Fenster deutlich breiter oder höher als 16:9 ist.

## Spuren
Was der eigene Panzer beim Fahren hinter sich herzieht, reine Optik (Menü „Spuren“, `SPUREN` in `rikoschett.html`):

| Spur | freigeschaltet mit |
|---|---|
| Funken | 10 Abschüssen |
| Tinte | 5 Siegen |
| Blitz | 25 Abpraller-Treffern |
| Flammen | 100 Abpraller-Treffern |
| Regenbogen | 25 Siegen |

Abpraller-Treffer sind Abschüsse, bei denen der Schuss vorher mindestens einmal abgeprallt ist. Gezählt wird in allen Modi, auch
gegen den Computer, und zwar nur für den eigenen Panzer (zu zweit an einem Gerät: Spieler 1). Der Stand liegt im Browser
(`rikoschett-spuren` im localStorage); wer die Browserdaten löscht, fängt neu an. Online schickt jeder seine Wahl an den
Gastgeber (Nachricht `sp`), die Abschüsse kommen als Ereignis `k` im Schnappschuss. Ein Geist zieht keine Spur.

## Touch
Auf Handy und Tablet (und auf Notebooks mit Touchscreen, sobald man ihn benutzt) liegt im Spiel eine Bildschirmsteuerung über
dem Feld (`touchSync`, Baustein `apfel/touch.js`):

- **Links** den Daumen irgendwo auflegen und ziehen: Der Panzer dreht sich in diese Richtung. Bis gut zur Hälfte gezogen zielt
  man nur, weiter gezogen fährt er los, sobald er ungefähr dorthin zeigt (`touchFahrt`).
- **Rechts** das Fadenkreuz: ein Tipp, ein Schuss.
- **Zu zweit an einem Gerät** hat jeder eine Bildschirmhälfte, außen der Daumen zum Fahren, innen das Fadenkreuz (hochkant
  darüber). Einer darf auch mit Tastatur oder Controller spielen.
- **Online** schickt der Gast Richtung und Auslenkung (`z`, `g`), gelenkt wird beim Gastgeber. So schwingt der Panzer auch bei
  langsamer Leitung nicht nach.

Pause liegt oben links (unten in der Mitte, wenn neben dem Feld kein Platz ist). Pause und Ende haben große Knöpfe unten. Das Menü
zeichnet auf dem Handy in Bildschirmgröße (`planHoch`), auch quer; dort liegt Los rechts. Hochkant rückt das Feld nach oben, darunter
ist Platz für die Daumen, und ab drei Panzern stehen die Spieler als Raster über dem Feld (`drawHudHoch`).

## Power-ups
Laser, 3-fach, Rakete, Minen, Schrot, Bohrer, Streubombe, Schild, Turbo, Geist, Verwirrung und der seltene **Tintenfresser**, der 30 Sekunden lang die Gegner jagt. Den Geist gibt es im Battle Royale nicht. Dazu:

- **Klon:** Ein zweiter Panzer in deiner Farbe fährt 30 Sekunden neben dir her und schießt mit, wenn du schießt. Ein Treffer zerstört nur ihn.
- **Zielvisier:** Zeigt 20 Sekunden, wohin die nächste Kugel fliegt, bis zur ersten Wand.

Die Übersicht steht im Menü unter „Power-ups“.

## Demo-Modus
Neues kommt zuerst in den Demo-Modus: https://sertywin.github.io/rikoschett/rikoschett.html?demo öffnen; dort schaltet der Knopf „Demo an“ oben in der Leiste ihn aus und wieder ein. Online gilt die Einstellung dessen, der das Spiel eröffnet. Zurzeit in der Demo:

- **Geist:** ganz unsichtbar bis zum ersten Schuss (höchstens 30 s); auch der Tintenfresser sieht einen dann nicht.
- **Tintenfresser:** jagt 20 s, frisst nur einen, Schüsse lähmen ihn länger, Verwirrung verwirrt ihn kurz mit.
- **Herausgenommen:** Minen und 3-fach.

Mit `?demo&fresser` taucht der Tintenfresser alle paar Sekunden auf (zum Ausprobieren).
