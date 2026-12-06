# Profil und Spieleabend – Entwurf

## Wozu
Ein Abend mit Freunden soll sich wie **ein** Abend anfühlen und **persönlich** sein – nicht wie lauter einzelne Spiele, in denen man „Spieler 1“ oder „Gastgeber“ heißt. Jeder sucht sich in der Lobby (`spiele.html`) einen Namen und eine Farbe aus und ist damit in der Lobby und in jedem Spiel gleich wiederzuerkennen. Die Lobby zählt über den Abend mit, wer welches Spiel gewonnen hat, und bei der Abstimmung sieht jeder, wer wofür gestimmt hat.

## Entscheidungen von Robin
- **Profil:** Jeder wählt in der Lobby einen eigenen **Namen** und eine eigene **Farbe**.
- **Farbe doppelt:** Wählt jemand eine Farbe, die ein anderer Spieler schon hat, wird das angezeigt („Farbe doppelt“); der andere muss die Farbe ändern – oder sie wird automatisch geändert.
- **Konsequent in jedem Spiel:** Die Farbe aus der Lobby gilt in jedem Spiel (Panzer, Figur, Schrift, Punkte …), ebenso der Name.
- **Offene Abstimmung:** Man sieht, wer abgestimmt hat und wofür.
- **Abend-Wertung:** Die Lobby merkt sich, wer welches Spiel gewonnen hat, und zeigt einen Gesamtstand und die Liste der gespielten Spiele.
- **Weg A:** Der Gastgeber der Lobby zählt (siehe Wege).
- **Neues zuerst als Demo:** alles zuerst nur im Demo-Modus (feste Regel).
- **Profil gilt überall:** nicht nur in Spielen aus der Lobby, sondern auch allein gegen den Computer, zu zweit an einer Tastatur (dort für Spieler 1) und wenn ein Spiel direkt aus dem Startmenü geöffnet wird.
- **Profil im Startmenü (Nachtrag):** Name und Farbe lassen sich auch direkt im Startmenü einstellen, ohne in einer Lobby zu sein. Das Startmenü soll insgesamt persönlicher werden.

## Ziele
1. **Profil anlegen/ändern** in der Lobby: Name (höchstens 12 Zeichen) und Farbe aus einer festen Auswahl. Der Browser merkt sich beides; beim nächsten Besuch ist es schon eingestellt. Jederzeit änderbar, solange noch nicht ausgelost ist.
2. **In der Lobby** erscheint jeder Mitspieler mit Name und Farbe (Teilnehmerliste).
3. **Farbe doppelt:** Haben zwei die gleiche Farbe, sehen beide den Hinweis „Farbe doppelt“; wer **später** in die Lobby kam (bzw. die Farbe später gewählt hat), soll ändern. Ist beim Auslosen noch eine Farbe doppelt, bekommt der Spätere automatisch die nächste freie Farbe (mit kurzem Hinweis). Im Spiel gibt es nie zwei gleiche Farben.
4. **Offene Abstimmung:** Jede Stimme erscheint sofort für alle als Stempel mit Name in seiner Farbe auf der Spielkarte. Bis alle abgestimmt haben, darf man umstimmen. Danach entscheidet die Mehrheit, bei Gleichstand wie bisher der Zufall (sichtbar animiert).
5. **Abend-Wertung:** Oben in der Lobby „Abend: Robin 3 · Max 2 · …“ und darunter die gespielten Spiele mit Gewinner (z. B. „Rikoschett – Robin“, „Größen schätzen – Max“). Ein Spiel ohne eindeutigen Gewinner (abgebrochen, unentschieden) zählt niemandem, steht aber mit „–“ in der Liste. Verlässt der Gastgeber die Lobby oder beginnt einen neuen Abend, startet die Wertung bei 0.
6. **In jedem Spiel** (Formklau, Rikoschett, Größen schätzen, Hakenschlag) – aus der Lobby wie auch direkt gestartet, allein gegen den Computer und zu zweit an einer Tastatur (dort gilt das Profil für Spieler 1): Namen statt „Spieler 1/2“, „Gastgeber“, „Freund“; Figuren/Panzer/Marker in der Profilfarbe – in dem zum Spiel passenden Ton dieser Farbe (hell und dunkel). Computer heißen weiter „Computer“ und nehmen Farben, die kein Mensch hat. Im Teammodus (Rikoschett) gelten weiter die Teamfarben; der Name bleibt.
7. **Zurück zur Lobby** („Zur Lobby“) meldet jedes Spiel, wer gewonnen hat, damit der Gastgeber zählen kann.
8. **Hakenschlag** hat schon ein eigenes Namensfeld für seinen Online-Raum: Es wird mit dem Profilnamen vorausgefüllt (und die Farbe übernommen).
9. **Profil im Startmenü:** Oben im Startmenü steht das eigene Profil (Farbpunkt und Name, „ändern“); ohne Profil die Frage „Wie heißt du?“. Name und Farbe sind dort jederzeit einstellbar, auch ohne Lobby. Es ist dasselbe Profil wie in der Lobby.
10. **Persönliches Startmenü** *(meine Vorschläge, zum Prüfen):* Begrüßung mit Namen („Hallo Robin – was spielt ihr?“); die eigene Farbe färbt das Startmenü (die eigene Figur in jeder Spielszene – Panzer, Formklau-Feld, Hakenschlag-Kreis –, der Stempel „Deine Stimme“, Fokusrahmen); ist die eigene Farbe Rot, wird die Gegenfigur Blau, damit beide unterscheidbar bleiben. Auf dem zuletzt gespielten Spiel steht „Zuletzt gespielt“.

### Regeln der Abend-Wertung (Entscheidungen beim Ausarbeiten – zum Prüfen)
- **Jede beendete Partie zählt**, auch Revanchen hintereinander im selben Spiel, bevor man zur Lobby zurückkehrt. Das Spiel sammelt dafür eine Liste der Ergebnisse und gibt sie bei „Zur Lobby“ mit; die Liste der gespielten Spiele hat eine Zeile pro Partie.
- **Teamsieg** (Rikoschett im Teammodus, Hakenschlag Blau gegen Rot): Jedes Mitglied des Gewinnerteams bekommt einen Punkt; die Zeile zeigt „Team Blau (Robin, Max)“.
- **Sieg eines Computers** oder von jemandem, der nicht in der Lobby ist: Steht in der Liste („Rikoschett – Computer“), zählt aber für niemanden im Gesamtstand.
- **Wem ein Sieg gehört:** einer festen, zufälligen Kennung je Gerät, die mit dem Profil gespeichert wird – nicht dem Namen. Umbenennen, Verlassen und Wiederkommen behalten die Siege. Gleiche Namen werden mit ihrem Farbpunkt unterschieden.

## Nicht-Ziele
- Keine Konten, keine Speicherung auf einem Server, kein Chat, keine Bilder/Avatare.
- Kein zweites Profil auf demselben Gerät: Zu zweit an einer Tastatur gilt das eigene Profil für Spieler 1; Spieler 2 heißt „Spieler 2“ mit einer anderen Farbe.
- Rauswurf (nicht mehr in der Lobby) bleibt unverändert.
- Keine Wertung über mehrere Abende hinweg.

## Anti-Ziele (dann ist es gescheitert, auch wenn es „läuft“)
- In einem Spiel sind zwei Spieler gleich oder kaum unterscheidbar gefärbt – oder eine Profilfarbe ist im hellen/dunklen Look eines Spiels schlecht zu sehen oder zerstört dessen eigenen Look.
- Ein Name kann Seiten kaputt machen oder Code einschleusen (Namen nur als Text ausgeben, Länge begrenzen, Steuerzeichen entfernen).
- Die Wertung zählt doppelt, verliert Siege oder zeigt bei den Mitspielern andere Stände als beim Gastgeber.
- Ohne Profil oder ohne Demo-Modus ändert sich irgendetwas am heutigen Verhalten.

## Rahmen
- Alle Seiten sind einzelne HTML-Dateien auf GitHub Pages; Formklau liegt in einem eigenen Ordner/Repo (`../formklau/`), aber unter derselben Adresse `sertywin.github.io` – Browser-Speicher (localStorage, sessionStorage) ist für alle Spiele derselbe.
- Online über PeerJS, der Gastgeber ist maßgeblich. Übergabe Lobby → Spiel heute: Gastgeber `?host=CODE`, Freunde `?join=CODE`; „Zur Lobby“ bringt alle zurück in die Lobby.
- **Grundlage:** die Vier-Spieler-Lobby (live seit 2026-12-05, Commit 066f0ad): Mehrheit entscheidet, `?n=` an die Spiele, Rikoschett, Größen schätzen und Hakenschlag online zu viert, Formklau zu zweit.
- Jedes Spiel hat seinen eigenen, zum Spiel passenden Look (gemeinsames System, eigener Charakter) – deshalb feste Farbauswahl mit eigenem Ton je Spiel.
- Demo-Regel: Neues zuerst nur im Demo-Modus.

## Wege
- **A – Der Gastgeber zählt (gewählt).** Die Lobby des Gastgebers führt die Wertung und schickt den Stand an alle; jedes Spiel gibt beim Zurückkehren nur den Gewinner mit. Kleinste Änderung je Spiel, eine eindeutige Zählung, baut auf der vorhandenen Übergabe auf. Nachteil: Schließt der Gastgeber den Browser, ist die Abend-Wertung weg.
- **B – Jedes Gerät zählt selbst.** Überlebt den Abgang des Gastgebers, aber Stände laufen auseinander (Neuladen, früher Abgang) – fehleranfällig. Verworfen.
- **C – Eine durchgehende Seite** (Spiele laufen in einem Fenster der Lobby, Verbindung reißt nie ab). Am elegantesten, aber alle Spiele müssten Start und Verbindung umbauen; kollidiert mit der Vier-Spieler-Arbeit. Verworfen.

## Wie es funktioniert (Vorschlag, Details beim Bauen)
- **Farbauswahl:** 8 feste Farben mit Schlüssel: `blau, rot, gruen, orange, lila, pink, gelb, braun`. Jedes Spiel legt für jeden Schlüssel seinen eigenen Ton fest (hell und dunkel, inkl. dunklerer Textvariante). *Meine Entscheidung:* feste Auswahl statt freier Farbe, damit jede Farbe in jedem Spiel gut aussieht. *Beim Bauplan geändert:* Türkis durch Braun ersetzt – „Blau“ ist in allen Spielen schon ein Petrolblau, ein Türkis daneben wäre kaum zu unterscheiden. Ohne Profil behält jeder Platz genau seine heutige Farbe.
- **„Du“ bleibt „Du“** *(meine Entscheidung):* Sätze, die den Spieler selbst ansprechen („Du gewinnst!“), bleiben; Namen ersetzen „Spieler 1/2“, „Gastgeber“, „Freund“, „Dein Freund“ und stehen in Anzeigetafeln und an den Figuren.
- **Demo als Link-Schalter** *(meine Entscheidung):* Das Startmenü bekommt einen Demo-Schalter (gemerkt im Tab); Spiele aus dem Startmenü oder der Lobby werden dann mit `?demo` geöffnet, so wie Rikoschett und Formklau es heute schon kennen. Online entscheidet die Demo-Einstellung des Gastgebers.
- **Profil speichern:** im localStorage (gemeinsamer Schlüssel für alle Spiele), z. B. `{ id, name, farbe }` – `id` zufällig beim ersten Anlegen. Jedes Spiel liest es auch ohne Lobby (lokal, gegen Computer, direkt gestartet).
- **Abend und Plätze:** Der Gastgeber vergibt die endgültigen Farben (inkl. automatischer Auflösung von Doppelten) und schickt allen die Teilnehmerliste `[{ platz, name, farbe }]` und den Wertungsstand. Beim Start eines Spiels liegt diese Liste jedem Gerät vor (z. B. im sessionStorage des Tabs, der bei der Übergabe erhalten bleibt, oder über die bestehende Spiel-Verbindung) – so wissen alle Spiele, welcher Platz welchen Namen und welche Farbe hat.
- **Gewinner melden:** Am Spielende hält der Gastgeber des Spiels den Gewinner fest; beim Zurückkehren über „Zur Lobby“ trägt die Lobby des Gastgebers ihn in die Wertung ein und verteilt den neuen Stand. Nur der Gastgeber zählt.
- **Demo:** Profil, offene Abstimmung, Abend-Wertung und Profilfarben in den Spielen sind nur aktiv, wenn der Demo-Modus an ist – in der Lobby über einen Schalter bzw. `?demo` wie in Rikoschett; das Spiel übernimmt die Einstellung aus der Lobby.

## Dem Bauenden überlassen
- Genaue Farbtöne je Spiel (hell/dunkel), Gestaltung des Profil-Bereichs und der Teilnehmerliste in der Lobby (im Look der Lobby).
- Nachrichtenformate, wie die Teilnehmerliste ins Spiel kommt (sessionStorage oder Spiel-Verbindung), Reihenfolge der Spiele beim Umbau.
- Welche Stellen eines Spiels „Name/Farbe“ zeigen (Kopfzeile, Siegbildschirm, Figuren, Schüsse …), solange es durchgehend ist.
- Tests: je Spiel mindestens Profilfarbe/Name aus der Teilnehmerliste übernommen, keine Doppelfarbe im Spiel, Gewinner-Meldung; Lobby: Doppelte auflösen, offene Stimmen, Wertung zählt genau einmal.
