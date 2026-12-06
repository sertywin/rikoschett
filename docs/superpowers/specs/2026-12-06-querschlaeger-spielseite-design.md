# Querschläger: die Spielseite

## Warum

Querschläger ist Robins eigenes Kartenspiel für den Spieleabend: Blackjack gegen einen Bot-Dealer, danach schießt jeder gleichzeitig und verdeckt einem Mitspieler seine niedrigste Karte zu. Die Regeln stehen als getesteter Kern in `querschlaeger-regeln.js`. Die Simulation dazu liegt in `docs/querschlaeger-simulation.md`, der Entwurf in `docs/superpowers/specs/2026-12-06-querschlaeger-simulation-design.md`.

Jetzt soll man es spielen können: online mit Freunden über Discord, aber auch ganz ohne Reden. Außerdem allein gegen Bots und zu mehreren an einem Gerät. Robin hat entschieden, **die Regeln vorerst so zu lassen**, wie sie im Kern stehen, und am Spieleabend selbst auszuprobieren, ob kleine Einsätze zu stark sind.

## Ziele

- Eine neue Seite **`querschlaeger.html`** in der Sammlung, im gemeinsamen Stil:
  - Papier und Tinte, im Dunkelmodus die Tafel
  - „‹ Alle Spiele“
  - runder Hell/Dunkel-Knopf oben rechts
  - gleiche Knöpfe wie die anderen Spiele
- **Drei Wege ins Spiel** im Startbildschirm der Seite:
  - **Allein gegen Bots:** 1 bis 3 Bots, Stärke „einfach“ oder „schwer“.
  - **An einem Gerät:** 2 bis 4 Menschen, auf Wunsch plus Bots bis zu 4 Plätzen.
  - **Online:** „Spiel erstellen“ mit Code und Link oder „Code eingeben“; dazu die Übergabe aus der Lobby.
- **Look: der Spielblock** (Robins Wahl, Entwurf B):
  - Ein Punkteblock mit **linierten Zeilen**, gedruckter Kopfzeile und rotem Randstrich, ausdrücklich *kein* Karopapier (das hat Formklau).
  - Eine Zeile pro Platz: oben der Dealer, abgesetzt durch eine Doppellinie, darunter die Spieler und die eigene Zeile hervorgehoben.
  - Je Zeile stehen Name mit Farbpunkt, Einsatz und Chips, die Karten, die Summe groß in Handschrift und rechts die Aktions- bzw. Statusspalte.
- **Ablauf einer Runde auf dem Block:**
  1. **Setzen:**
     - In der eigenen Zeile stehen Knöpfe 5 / 10 / 15 / 20 / 25 und „Setzen“. Wer weniger als 5 Chips hat, setzt automatisch den Rest.
     - Bei den anderen steht „setzt …“ oder schon der Betrag.
  2. **Ziehrunden:**
     - In der eigenen Zeile stehen „Karte“ und „Stehen“.
     - Bei den anderen steht „überlegt …“, „fertig“, „steht“ oder „über 21“.
     - Erst wenn alle gewählt haben, kommen die neuen Karten gleichzeitig.
  3. **Sabotage:**
     - Die eigene niedrigste Karte ist als Munition markiert.
     - Jede erlaubte Zeile zeigt einen Ziel-Knopf mit „trifft!“ oder „daneben“. Grundlage ist `trifft()`, also der Fall, dass das Ziel nicht selbst schießt.
     - Ein Hinweis zeigt, ob dessen niedrigste Karte *dich* treffen würde.
     - Dazu kommen „Auf X schießen“ und „Passen“.
  4. **Aufdecken:**
     - Die geschossenen Karten rutschen gleichzeitig in ihre Zielzeilen.
     - Getroffene Zeilen werden durchgestrichen und mit „über 21“ markiert.
     - Danach deckt der Dealer auf und zieht Karte für Karte.
  5. **Abrechnung:** In jeder Zeile steht kurz handschriftlich „+20“ oder „−15“. Danach folgt die nächste Runde.
- **Ende nach 10 Runden** (oder wenn nur noch einer Chips hat). Außerdem endet die Partie sofort, **sobald kein Mensch mehr Chips hat**, damit niemand Bots beim Weiterspielen zusehen muss. Gewertet wird dann nach dem aktuellen Chipstand, ein Bot kann also gewinnen.
  - Der Block zeigt die Endstände, der Sieger bekommt einen Kringel.
  - Es gibt „Nochmal“ und, online, „Zur Lobby“.
- **Namen an einem Gerät:** wie bei Größen schätzen „Zu zweit“. Platz 1 trägt Profilname und -farbe (ohne Profil „Spieler 1“), die weiteren heißen „Spieler 2“ bis „Spieler 4“ und bekommen freie Farben über `Profil.verteilen`. Allein gegen Bots heißt man „Du“. Es gibt keine Namenseingabe.
- **An einem Gerät:**
  - Setzen und Ziehen laufen offen auf einem Bildschirm, denn Einsätze und Karten sind ohnehin für alle sichtbar. Jede Menschen-Zeile hat ihre eigenen Knöpfe.
  - Nur vor der Sabotage kommt reihum ein **Weitergeben-Bildschirm**: „Gib das Gerät an Lena – nicht hinschauen“, danach „Lena: Bereit“.
  - Dann wählt Lena verdeckt, der Bildschirm wird wieder abgedeckt, und der Nächste ist dran. Bots wählen ohne Weitergeben.
- **Online:**
  - **Der Gastgeber rechnet alles** mit dem Regelkern und spielt Dealer und Bots.
  - Jeder Gast bekommt nur `sicht(z)`, also ohne Schuh, ohne Zufallszustand und ohne verdeckte Dealerkarte, bis aufgedeckt wird.
  - Gäste schicken nur ihre Entscheidungen.
  - Die Sabotagewahlen der anderen sieht niemand vor dem Aufdecken, auch nicht als „hat auf X gezielt“, sondern nur als „hat gewählt“.
- **Zeitlimit:**
  - **Online** gelten 20 Sekunden für Setzen, jede Ziehrunde und die Sabotagewahl. Eine sichtbare Uhr steht in der eigenen Zeile.
  - Wer nicht rechtzeitig wählt, bleibt beim Setzen beim letzten Einsatz (in Runde 1: 10), beim Ziehen bleibt er stehen, und bei der Sabotage passt er.
- **Verbindung bricht ab:** Verlässt ein Gast das Spiel, übernimmt ein Bot („einfach“) seinen Platz mit seinen Chips. In seiner Zeile steht dann „(Bot)“. Verlässt der Gastgeber das Spiel, endet es für alle mit einem Hinweis, wie in den anderen Spielen.
- **Profil und Abend-Wertung** wie in den anderen Spielen der Demo:
  - Namen und Farben kommen aus Profil und Lobby. Du selbst bist „Du“. Bots heißen „Bot 1“, „Bot 2“, … und bekommen freie Farben.
  - Am Ende meldet der Gastgeber den Sieger an die Abend-Wertung (`Profil.ergebnis`, Spielname `querschlaeger`), aber nur, wenn das Spiel aus einer Demo-Lobby kam (`Profil.ausLobby`).
  - Gewinnt ein Bot, zählt der Sieg niemandem. Das gilt auch für einen Platz, den nach einem Verbindungsabbruch ein Bot übernommen hat. Bei Gleichstand gibt es mehrere Sieger.
  - Endet die Partie vorzeitig, weil alle „Zur Lobby“ gehen, bevor sie fertig ist, wird sie einmal mit „–“ eingetragen, wie bei Größen schätzen (`profilAbbruch`).
- **Startmenü und Lobby (`spiele.html`):**
  - Querschläger bekommt eine eigene Karte mit eigenem Charakter. Sie erscheint **nur mit Demo** (`Profil.demo()`); ohne Demo bleibt das Startmenü genau wie heute.
  - Die Lobby bietet Querschläger nur zur Abstimmung an, wenn die Demo des Gastgebers an ist (`demoAn()`). Möglich sind 2 bis 4 Spieler.
- **Demo:** Die Seite selbst funktioniert auch ohne `?demo`, ist ohne Demo aber nirgends verlinkt. Profil, Lobby-Sitz und Abend-Wertung gelten wie bei den anderen Spielen nur mit Demo.
- **README:** In der Demo-Liste kommt ein Absatz zu Querschläger dazu, mit beiden Links (mit und ohne `?demo`).

## Nicht-Ziele

- **Regeländerungen:** Einsatz, Beute und Rundenzahl bleiben wie im Regelkern.
- **Ton:** Geräusche und ein Lautsprecher-Knopf kommen bei Bedarf später.
- **Zuschauer und Spielstände:** Es gibt keine Zuschauer und keine Spielstände, die einen Neustart überstehen.
- **Mehr als 4 Plätze.**
- **Änderungen an bestehenden Spielen**, außer dem Eintrag im Startmenü bzw. in der Lobby und der README.

## Anti-Ziele

- **Ein Gast sieht zu früh, was verdeckt ist:** die verdeckte Dealerkarte, den Kartenstapel oder die Sabotagewahl eines anderen, bevor aufgedeckt wird.
- **Weitergeben ohne Abdeckung:** An einem Gerät sieht der Nächste beim Weitergeben die Wahl des Vorigen.
- **Ein Spieler hängt ohne Rückmeldung:** Das Spiel wartet ewig auf jemanden, der weg ist, oder zeigt nicht, auf wen es wartet.
- **Das Startmenü ohne Demo ändert sich.**
- **Die Seite rechnet Regeln selbst nach**, statt den Regelkern zu benutzen. Dann laufen Seite und Simulation auseinander.

## Ansätze

| Ansatz | Abwägung | Gewählt |
|---|---|---|
| Gastgeber rechnet mit dem Regelkern, Gäste bekommen `sicht()` und schicken Entscheidungen | Niemand außer dem Gastgeber sieht den Stapel; gleiches Muster wie Größen schätzen und Hakenschlag | **Ja** |
| Jeder Browser rechnet selbst mit gleichem Startwert | Jeder kennt den Stapel samt Dealerkarte (genau das Leck, das gerade geschlossen wurde); Zeitablauf und Abbrüche laufen auseinander | Nein |
| Gemeinsamer Kartentisch-Baustein für mehrere Kartenspiele | Nur ein Kartenspiel geplant, Aufwand ohne Nutzen | Nein |
| Tisch-Look: Spieltisch (A) oder Schießbude (C) | Robin hat den Spielblock (B) gewählt: am übersichtlichsten, gut fürs Handy | Nein |

## Technik

- **Eine Seite** `querschlaeger.html` mit eingebettetem CSS und JS wie die anderen Spiele. Sie lädt `querschlaeger-regeln.js` und `profil.js` per `<script>` und PeerJS 1.5.4 vom CDN wie die anderen.
- **Regeln** kommen ausschließlich aus `Querschlaeger`: `neuesSpiel`, `setzen`, `ziehen`, `sabotage`, `abrechnen`, `erlaubteZiele`, `trifft`, `sicht`, `sieger`, `BOTS`. Bots entscheiden über `BOTS[name].einsatz/ziehen/ziel/karte` mit `sicht(z)`.
- **Ablaufsteuerung (nur Gastgeber bzw. offline):**
  - Pro Phase werden die Entscheidungen aller Plätze gesammelt: Menschen über Knöpfe oder Netz, Bots sofort.
  - Sind alle da (oder ist die Zeit abgelaufen), ruft der Gastgeber die passende Kernfunktion auf und verteilt den neuen Zustand mit den Ereignissen.
  - Die Oberfläche spielt die Ereignisse als kurze Animationen ab: Karte kommt, Schuss, Treffer, Dealer zieht, Auszahlung.
- **Netz:**
  - Präfix `querschlaeger-v1-`, Code mit 5 Zeichen aus `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
  - `?host=CODE[&n=N]` und `?join=CODE` aus der Lobby, wie bei Größen schätzen. Der Gast wartet bis zu 5 Minuten.
  - Nachrichten (Vorschlag, Form dem Entwickler überlassen):
    - Gastgeber → Gast: `zustand { sicht, platz, gewaehlt: bool[], frist, ereignisse }`
    - Gast → Gastgeber: `wahl { runde, phase, wert }` (veraltete Runde oder Phase wird ignoriert)
    - dazu `again`, `lobby`, `bye` wie in Größen schätzen
  - **Geheimhaltung:**
    - Sabotagewahlen bleiben beim Gastgeber, bis alle gewählt haben. Erst danach läuft `sabotage()`.
    - `gewaehlt` verrät nur, *dass* jemand gewählt hat.
    - Der Gastgeber zeigt auf seinem eigenen Bildschirm ebenfalls nur „hat gewählt“, er ist aber die vertrauenswürdige Seite, wie in der Lobby.
- **Plätze online:**
  - Platz 0 ist der Gastgeber, die Gäste folgen in Beitrittsreihenfolge.
  - **Aus der Lobby startet das Spiel sofort**, sobald alle angekommen sind, wie bei Größen schätzen und Hakenschlag (Robins Entscheidung). Sind es nur zwei Menschen, sitzt automatisch ein schwerer Bot mit am Tisch; zu dritt oder zu viert keiner. Die Simulation zeigt, dass zu zweit nur in jeder dritten Runde geschossen wird.
  - **Wer ein Online-Spiel direkt in Querschläger erstellt**, stellt im Warteraum vor dem Start ein, wie viele Bots dazukommen und wie stark sie sind. Standard: wie aus der Lobby (zu zweit ein schwerer Bot).
- **Profilfarben:** über die gemeinsame `Profil`-Schnittstelle (`verteilen`, `sitz`, `laden`) und eine Farbtabelle für Hell und Dunkel wie `PF_TOENE` in Größen schätzen.
- **Tastatur:**
  - Setzen: `1`–`5` für 5–25, `Enter` zum Setzen.
  - Ziehen: `K` für Karte, `S` für Stehen.
  - Sabotage: `1`–`3` wählt ein Ziel in Zeilenreihenfolge, `Enter` schießt, `P` passt.
  - Ende: `Enter` für Nochmal, `L` für Zur Lobby.
- **Schmale Bildschirme:** Die Zeilen bleiben Zeilen. Karten werden kleiner und überlappen stärker, die Aktionsspalte rutscht unter die Karten der eigenen Zeile.
- **Startmenü:**
  - `GAMES` bekommt den Eintrag `querschlaeger: { name: 'Querschläger', dir: './', page: 'querschlaeger.html', key: 'q', online: true, max: 4, demo: true }`.
  - Ohne Demo wird die Karte ausgeblendet und das Spiel in der Lobby nicht angeboten.
  - Die Karte zeigt ein liniertes Blatt mit Szene: ein Ausschnitt des Blocks, eine Karte fliegt gestrichelt in eine fremde Zeile, die durchgestrichen ist.
  - Dazu die Zeile in der Spielerliste: „allein gegen Bots · an einem Gerät · online bis 4“.
- **Tests:**
  - Seitentests über den vorhandenen Browser-Testrahmen (`tests/seite.html?t=querschlaeger`, neue Datei `tests/querschlaeger.test.js`). Sie prüfen:
    - Start allein mit Bots und eine Runde bis zur Abrechnung
    - Einsatz-Knöpfe und Rest
    - Ziel-Knöpfe mit „trifft!/daneben“ und Gefahr-Hinweis
    - den Weitergeben-Ablauf an einem Gerät
    - die Profilnamen und -farben
  - Ein Online-Test mit zwei Browsern nach dem Muster von `tests/groessen-e2e.mjs` (`tests/querschlaeger-e2e.mjs`). Er prüft:
    - Der Gast sieht keine verdeckte Dealerkarte.
    - Sabotagewahlen bleiben bis zum Aufdecken verborgen.
    - Das Zeitlimit lässt stehen bzw. passen.
    - Verlässt der Gast das Spiel, übernimmt ein Bot.
    - Die Abend-Wertung bekommt den Sieger.
  - Lobby-Tests: Querschläger erscheint nur mit Demo.
  - Die bestehenden Regeltests bleiben grün.

## Eigene Festlegungen

Diese Punkte hat Robin nicht ausdrücklich entschieden. Ich lege sie so fest, er kann sie korrigieren:

- **Punkteblock mit Linien statt Karopapier**, damit Querschläger nicht wie Formklau aussieht.
- **Zeitlimit nur online.** Allein und an einem Gerät gibt es keine Uhr, weil man zusammensitzt.
- **Bei Ablauf der Zeit beim Setzen** bleibt man beim letzten Einsatz, in Runde 1 bei 10.
- **Online-Standard:** zu zweit kommt ein schwerer Bot dazu, zu dritt oder zu viert keiner. Nur wer direkt in Querschläger erstellt, kann das vor dem Start ändern.
- **Für einen Gast, der das Spiel verlässt,** übernimmt ein einfacher Bot.
- **Abend-Wertung bei Gleichstand:** mehrere Sieger; Bot-Siege zählen niemandem.
- **Kein Ton** in diesem Schritt.
- **Tastenbelegung** wie oben, Startmenü-Taste `Q`.
- **Namen an einem Gerät** wie bei Größen schätzen: Profil auf Platz 1, sonst „Spieler 2…4“, keine Namenseingabe.
- **Partie endet sofort, wenn kein Mensch mehr Chips hat**; Wertung nach Chipstand.
- **Ein Platz, den ein Bot nach Verbindungsabbruch übernommen hat**, zählt in der Abend-Wertung niemandem. Ein vorzeitiges Ende gibt einen Eintrag „–“ für die ganze Partie.

## Was dem Entwickler überlassen bleibt

- Genaue Maße, Abstände und Animationsdauern im Spielblock-Stil, solange alles in die Sammlung passt (Schriften, Farben, Knöpfe wie in `spiele.html` und `groessen.html`).
- Die genaue Form der Netz-Nachrichten.
- Die Szene auf der Startmenü-Karte im beschriebenen Sinn.
- Die Reihenfolge der Arbeit: erst allein und an einem Gerät, dann online und Lobby, zuletzt Startmenü und README.
