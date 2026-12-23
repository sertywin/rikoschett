# Hakenschlag – Brief

Jeder gegen jeden auf Punktrasterpapier: allein gegen 1, 3 oder 5 Computergegner, allein zum Üben oder online mit bis zu sechs Spielern. Eigene Karten, eigene Figuren (die Kreise mit Augen aus Rauswurf), eigene Höhlen im Apfel-Look ([apfel.md](apfel.md)); gespielt wird wie in einem schnellen 2D-Arena-Shooter mit Enterhaken.

## Regeln
- Wer zuerst **10 Punkte** hat, gewinnt – oder nach **5 Minuten** die meisten.
- Jemanden erwischen: +1. Selbst in den Rotstift fallen: −1, außer man wurde in den 3 Sekunden davor getroffen oder gezogen – dann bekommt der andere den Punkt.
- 10 Leben, bis zu 10 Rüstung (schluckt Schaden zuerst). Nach 1,1 s geht es am Startplatz weiter, der am weitesten von allen anderen weg ist.

## Flagge erobern
Im Menü unter „Spielart“ (Taste `S`), online wählt sie der Gastgeber in der Lobby.
- Zwei Teams: **Blau** startet links, **Rot** rechts. Die Plätze wechseln sich ab (du bist Blau, der erste Gegner Rot, der nächste wieder Blau …). Alle tragen ihre Teamfarbe.
- Im eigenen Team tut nichts weh.
- Die fremde Flagge berühren heißt mitnehmen. Mit ihr zum **eigenen Stand** laufen, solange die eigene Flagge dort steht: ein Punkt fürs Team (und 3 für dich in der Rangliste).
- Wer die Flagge trägt und ausscheidet, lässt sie liegen. Das eigene Team bringt sie durch Berühren sofort zurück; sonst kehrt sie nach 20 Sekunden von selbst heim (auch, wenn sie in den Rotstift fällt).
- Das Team, das zuerst **3 Flaggen** erobert, gewinnt – oder nach 5 Minuten das mit mehr Flaggen; bei Gleichstand unentschieden.
- Liegt eine Flagge außerhalb des Bildes, zeigt ein Fähnchen am Rand die Richtung.
- Computergegner: Wer die Flagge trägt, läuft heim; ist die eigene weg, jagen sie den Träger; liegt sie herum, holen sie sie zurück; sonst greifen sie an (bei drei im Team bleibt einer als Abwehr).

Getestet Computer gegen Computer (Tempo 100 %, je drei Runden): alle Runden enden mit drei Flaggen – Notizblock zu viert 48–108 s, Tintenhöhle zu sechst 77–98 s, Kästchen zu zweit 54–88 s, Notizblock zu sechst auf Schwer 104–249 s.

## Waffenwechsel
- Alle halten immer dieselbe Waffe. Alle **20 Sekunden** (echte, wie die Spielzeit) bekommen alle gleichzeitig eine neue; drei Sekunden vorher zeigt eine große Einblendung, welche.
- Hammer, Pistole, Schrotflinte, Granatwerfer und Laser kommen reihum in zufälliger Folge dran: jede einmal, bevor sich eine wiederholt, nie dieselbe zweimal hintereinander. Das Scharfschützengewehr bleibt draußen, sein zweiter Treffer ist immer tödlich.
- Munition ist unbegrenzt, auf der Karte liegen nur Herzen und Rüstung. Umschalten entfällt: Oben steht statt der Leiste die gemeinsame Waffe und wie lange sie noch bleibt.
- Punkte wie bei Jeder gegen jeden, bis 10. Alles Weitere steht im Code bei `wechsel` (`naechsteWaffe`, `gleicheWaffe`, `stepWechsel`).

Getestet Computer gegen Computer (Tempo 100 %, je vier Runden, alle Karten): zu viert auf Mittel 44–120 s, zu sechst auf Schwer 27–68 s, im Duell auf Leicht 221 s bis zur vollen Zeit. In der Granatenphase erwischt es auf Mittel etwa acht Figuren in 20 Sekunden, mit Schrotflinte und Laser sieben bis acht, mit Hammer und Pistole rund fünf; kürzer als die anderen Phasen muss sie deshalb nicht sein.

## Zeitbombe
- Einer trägt eine tickende Bombe über dem Kopf; wer es ist und wie lange noch, steht oben links, liegt er außerhalb des Bildes, zeigt eine Bombe am Rand die Richtung. Die erste und jede weitere bekommt jemand Zufälliges.
- Los wird man sie, indem man einen anderen **berührt**, mit dem **Hammer** trifft oder mit dem **Haken** packt. Wer sie gerade abgegeben hat, kann sie **2 Sekunden** lang nicht zurückbekommen.
- Geht sie hoch, verliert der Träger einen Punkt, und wer sie ihm zugesteckt hat, bekommt einen (hat sie ihm niemand zugesteckt, bekommt keiner etwas). Fällt der Träger in den Rotstift, zählt das genauso. Wer ohne Bombe hineinfällt, verliert einen Punkt, sonst wäre ein Sturz der beste Fluchtweg; einen Punkt fürs Schubsen gibt es nicht.
- Waffen schubsen nur, auch der zweite Scharfschuss. Deshalb liegen auf der Karte nur Waffen, keine Herzen und keine Rüstung.
- Wer zuerst **3 Punkte** hat, gewinnt, sonst zählt der Stand nach 5 Minuten.
- Unter „Üben“ gesperrt (und umgekehrt): Sie braucht mindestens einen Gegner. In der Lobby startet sie ab zwei Spielern.
- **Zündzeit** (`zuend` in `MAP_SRC`): Tintenhöhle 17, Notizblock 15, Kästchen 13 Sekunden. Sie zählt im Tempo des Spiels, damit der Träger bei „Gemütlich“ genauso weit kommt; angezeigt werden echte Sekunden.
- Computergegner: Wer sie trägt, jagt den, der auf dem kürzesten Weg liegt, nimmt den Hammer und wirft ab Mittel oft den Haken. Die anderen weichen aus, sobald der Träger näher als 8, 13 oder 18 Kästchen ist (Leicht, Mittel, Schwer): zu einem Platz, an dem sie vor ihm sind. Sonst laufen sie herum, nehmen Waffen mit und halten sich den Träger mit Schüssen vom Leib.

Getestet Computer gegen Computer (Tempo 100 %, je fünf Runden auf allen Karten und Stufen mit 2, 3, 4 und 6 Figuren): Je Bombe wechselt sie im Schnitt 1,3- bis 6,5-mal den Besitzer, am seltensten im Duell auf Leicht (dort geht rund jede vierte beim Ersten hoch), am häufigsten zu sechst auf Schwer. Auf Leicht geben sie sie zu knapp drei Vierteln durch Berühren und Hammer weiter, auf Schwer zu gut vier Fünfteln mit dem Haken. Hängen blieb niemand. Gleich starke Computergegner nehmen sich die Punkte gegenseitig wieder ab: Deshalb reichen 3 Punkte: In 288 Runden dauerte eine damit in der Mitte 166 s, und 28 % liefen über die vollen 5 Minuten. Mit 5 Punkten waren es 74 %. Eine kürzere Zündzeit (8 bis 11 Sekunden) ändert daran wenig, dann gehen aber im Duell auf Leicht 30 bis 40 % der Bomben beim Ersten hoch.

## Üben und Tipps
- **Üben** (Gegner: „Üben“): allein auf der Karte, ohne Zeit und ohne Ende. Zurück über Esc.
- **Tipps**: In den ersten Runden steht unten im Bild ein Tipp nach dem anderen (Haken werfen, loslassen und nachspringen, Klebeband und Rotstift, Waffen wechseln, Gegner heranziehen). Jeder verschwindet, sobald man es einmal gemacht hat, spätestens nach 7–60 s. Der Stand bleibt gespeichert; die Taste `H` blendet sie aus, im Menü unter „Steuerung und Waffen“ lassen sie sich wieder einschalten. Der Tipp zum Heranziehen wartet auf eine Runde mit Gegnern, der zum Waffenwechseln auf eine, in der man die Waffe selbst wählt.

## Tempo
Im Menü (oder Taste `T`): **Gemütlich** (70 %), **Ruhig** (85 %, voreingestellt), **Schnell** (100 %). Das ganze Spiel läuft gleichmäßig langsamer – Laufen, Haken, Schüsse, Gegner. Die Spielzeit zählt trotzdem echte Sekunden.

## Steuerung
| | |
|---|---|
| Laufen | A / D |
| Springen (2×) | Leertaste oder W |
| Zielen | Maus |
| Schießen | linke Maustaste |
| Haken | rechte Maustaste oder E halten |
| Waffe | 1–6, Mausrad, Q = letzte |
| Punktestand | Tab halten |
| Ton an / leise / aus | M (oder der Lautsprecher-Knopf oben rechts) |

## Controller
Ein Controller (Xbox, PlayStation, MFi): linker Stick oder Steuerkreuz läuft, A oder L1 springt, der rechte Stick
zielt (losgelassen bleibt die Richtung), R2 schießt, L2 hält den Haken, R1 oder Y nimmt die nächste Waffe, X die
letzte, Select halten zeigt den Punktestand, Start pausiert (online öffnet es das Blatt wie Esc). Technisch setzt der
rechte Stick einen unsichtbaren Mauszeiger, deshalb zielen Kamera, Fadenkreuz und der Online-Gast wie mit der Maus.
Bewegt man die Maus, zielt wieder die Maus.

Menü, Pause und Ende bedient die gemeinsame Controller-Steuerung aus `apfel.js` (Steuerkreuz wählt, A drückt, B ist
zurück, Start ist Los); in der Pause spielt Start weiter. Öffnen sich Pause oder Ende nach dem Controller, liegt der
Fokus gleich auf „Weiter“ bzw. „Noch mal“. Tipps und die Tastentabelle zeigen dann die Controller-Tasten.

## Finger
Auf Handy und Tablet liegt die Steuerung auf dem Bildschirm (Baustein `apfel/touch.js`, hier Abschnitt „Finger“). Sie erscheint
nur im laufenden Spiel und nur, solange mit dem Finger gespielt wird.

| | |
|---|---|
| Laufen | links den Daumen auflegen und nach links oder rechts ziehen |
| Springen (2×) | links hochziehen (für den Doppelsprung zurück zur Mitte und wieder hoch) oder rechts den Pfeil antippen |
| Schießen | Fadenkreuz ziehen: wenig ziehen zielt nur, ab halbem Weg wird geschossen. Antippen schießt einmal in die letzte Richtung |
| Haken | Haken-Knopf ziehen: ab 40 % des Wegs fliegt er, halten hält, loslassen lässt los. Ohne Ziehen halten oder antippen: letzte Richtung, zu Beginn schräg nach oben in Laufrichtung |
| Waffe | oben in der Leiste antippen |
| Punktestand | oben auf die Zeit tippen (3 Sekunden) oder halten |
| Pause | Knopf oben links, online öffnet er „Kurz raus?“ |
| Tipps ausblenden | × am Tipp |

- Gezogen wird vom Aufsetzpunkt aus, nicht von der Knopfmitte, und der Nullpunkt kommt bei weitem Ziehen nach. Deshalb rechnen die
  beiden Zielknöpfe selbst (`zielKnopf`) und nehmen nicht `Finger.stick` mit `fest`.
- Wie beim Controller setzt das Ziel einen unsichtbaren Mauszeiger, Gehaltenes steht als `Touch…` in `held`. `touchTick` setzt beides
  in jedem Bild neu; so bleibt bei Pause, Ende und Drehen nichts hängen, und der Online-Gast schickt dieselben Nachrichten.
- **Bild:** Das Spiel füllt das ganze Fenster, quer wie hochkant. Zu sehen ist gleich viel Karte wie sonst (gleiche Fläche, andere
  Form). Am Kartenrand fährt die Kamera weiter hinaus, damit die Figur nie unter den Daumen steht; hochkant steht sie über den Knöpfen.
- `touchLage()` legt alle Maße an einer Stelle fest (mit den Rändern für Notch und Home-Balken), `drawHudTouch` zeichnet danach.
- Die Knöpfe auf Pause, Ende und „Kurz raus?“ gehen auch, während der andere Daumen noch liegt (`tippe`). In den ersten 0,9 Sekunden
  nach dem Rundenende nimmt das Blatt keinen Tipp an.
- „Los geht’s“ schaltet, wo es geht, auf Vollbild im Querformat.

## Haken
Fliegt bis 430 px. Hängt er an einem schwarzen Block, zieht er dich hin (und du kannst schwingen); am grauen Klebeband rutscht er ab. Trifft er einen Gegner, ziehst du ihn 1,25 s lang zu dir heran. Seit dem 15.12.2026 zieht er gut ein Drittel kräftiger (200 px nach oben in 0,41 statt 0,58 s).

## Waffen
- **Hammer** (immer): nah, 4 Schaden (drei Treffer ohne Rüstung), schleudert hoch.
- **Pistole** (immer): 2 Schaden alle 0,28 s, wird nie leer – fünf Treffer bis zum Rauswurf.
- **Schrotflinte**: 6 Kugeln auf kurze Strecke, je 1 Schaden.
- **Granatwerfer**: Bogenflug, Explosion bis 6 Schaden. Die eigene Granate macht halben Schaden, schubst aber voll – damit springt man hoch.
- **Laser**: trifft sofort, 5 Schaden alle 0,65 s, prallt einmal von der Wand ab (und kann dann auch dich treffen).
- **Scharfschützengewehr** (Taste 6): trifft sofort und sehr weit (1800 px), prallt nicht ab, 1,2 s Nachladen, nur 5 Schuss. Der erste Treffer macht 5 Schaden und zeichnet das Ziel (gestrichelter roter Ring); ein **zweiter Treffer innerhalb von 20 Sekunden ist sofort tödlich**, egal wie viel Leben und Rüstung noch da sind (in den letzten 4 Sekunden blinkt der Ring). Liegt nur einmal pro Karte, genau in der Mitte, und wächst nach 25 s nach. Mit dem Gewehr in der Hand schaut die Kamera viel weiter in Zielrichtung.

Herzen, Rüstung und Waffen liegen an festen Stellen und wachsen nach 12–18 s nach.

Die Waffe wechselt nie von selbst: Aufsammeln zeigt nur einen Hinweis, leer geschossen klickt es und am Fadenkreuz steht „leer“.

## Kampfgefühl
- Ein Klick bis 0,2 s vor Ende der Nachladezeit zählt und löst aus, sobald die Waffe bereit ist.
- Nach dem Waffenwechsel wartet man höchstens 0,22 s, auch wenn die alte Waffe noch nachlädt (Laser, dann Schrot).
- Der Haken lässt sich neu werfen, während er noch zurückkommt.
- Unten links stehen die drei Besten der Runde mit Punkten (bei Gleichstand vorn, wer seltener raus war). Ist man selbst nicht dabei, steht der eigene Platz als vierte Zeile darunter.
- Am Fadenkreuz: Trefferzeichen (größer, wenn man jemanden erwischt), Ring für die Nachladezeit langsamer Waffen.
- Getroffene Gegner zeigen 2,5 s lang Leben und Rüstung; ein roter Bogen an der eigenen Figur zeigt, woher ein Treffer kam.
- Gezeichnet wird zwischen zwei Rechenschritten (120 pro Sekunde), damit die Bewegung nicht ruckelt.

## Karten
Gespiegelt, nur die linke Hälfte steht im Code (`MAP_SRC`). Die Kamera ist nah dran (zeigt rund 1070 × 600 Pixel der Karte).
- **Tintenhöhle** (72 × 40 Kästchen): zusammenhängendes Gelände mit drei Ebenen – oben eine offene Mulde mit Hügel (Laser) und eine Höhle, in der Mitte Räume und Gänge, unten eine große Halle mit Rotstift-Grube. Links und rechts je ein Schacht über alle Ebenen. Für 4–6. Nur der Rand zur Luft ist mit Tinte ausgemalt, das Innere der Erde ist schraffiert.
- **Notizblock** (64 × 36 Kästchen): groß, für 4–6.
- **Kästchen** (48 × 28): klein, für 2–3. Der Rotstift liegt in zwei kleinen Gruben unter einer Platte – von oben fällt man nicht hinein.

## Computergegner
Leicht, Mittel, Schwer. Finden den Weg über eine Wegekarte (Breitensuche über die Kästchen), springen und ziehen sich mit dem Haken hoch, holen Herzen und Waffen, wählen die Waffe nach Abstand, zielen vor (ab Mittel) und packen dich mit dem Haken (ab Mittel). Kommen sie 1,4 s nicht voran, lassen sie los und versuchen es anders. Weit laufen sie nur für Herzen (ab 4 Leben oder weniger) oder wenn sie ohne Sonderwaffe dastehen; sonst nehmen sie Sachen bloß im Vorbeigehen mit und suchen den Gegner.

Getestet Computer gegen Computer (Tempo 100 %): alle Runden enden vor der Zeit. Notizblock mit 3 auf Mittel ~80–100 s, Tintenhöhle mit 3 auf Mittel ~120 s, Kästchen-Duell auf Mittel ~130–180 s (vorher bis zur Zeit: die Gegner haben 91 % der Zeit gesammelt statt gekämpft), auf Leicht ~210–255 s. Selbst-Rausfälle 0–4 pro Runde.

## Online
Im Menü „Online“ (Taste `O`): Namen eingeben, dann **Spiel erstellen** oder einen **Code** eingeben. Bis zu sechs Spieler, jeder an seinem Gerät.
- Wer das Spiel erstellt, ist Gastgeber: sein Gerät rechnet alles, er wählt in der Lobby Karte, Auffüllen, Stärke und Tempo und startet die Runde. Die Freunde schicken nur ihre Eingaben und zeigen an, was rund 30-mal pro Sekunde ankommt (Spieler, Schüsse, Sachen, Effekte); gezeichnet wird geglättet zwischen zwei Ständen.
- **Auffüllen**: Computergegner füllen freie Plätze bis zur gewählten Zahl auf.
- Einladungslink `?join=CODE` tritt direkt bei. Wer mitten in der Runde dazukommt, spielt sofort mit: auf dem Platz eines Computergegners (mit 0 Punkten), sonst auf einem neuen.
- Geht ein Freund, übernimmt ein Computergegner seinen Platz. Geht der Gastgeber, landen alle mit einem Hinweis im Menü.
- Online gibt es keine Pause: Esc öffnet ein Blatt, die Runde läuft weiter.
- Aus der Lobby des Startmenüs kommen beide mit `?host=CODE` bzw. `?join=CODE`; die Runde startet dann von selbst, sobald der Freund da ist.
- Verbindung per WebRTC (PeerJS), direkt zwischen den Browsern.
- Die eigene Figur läuft beim Freund ohne Verzögerung: Laufen, Springen, Fallen und der Zug am Haken werden am eigenen Gerät sofort gerechnet und mit dem Gastgeber abgeglichen. Schießen, Treffer und der Hakenwurf kommen weiter mit der Laufzeit der Verbindung an. Die Laufzeit steht beim Freund unten rechts.
  - **Abgleich mit Quittung:** Jede Eingabe hat eine Nummer. Der Gastgeber meldet mit jedem Stand, welche Eingabe er zuletzt verarbeitet hat und seit wie vielen Millisekunden. Verglichen wird sein Stand mit dem eigenen Stand von genau diesem Zeitpunkt – so stimmt der Vergleich auch, wenn die Leitung schwankt.
  - Pro Stand wird ein Viertel des Fehlers ausgeglichen; gezeichnet wird der Ausgleich über rund eine Viertelsekunde verteilt, damit nichts springt. Liegt ein Block zwischen beiden Ständen oder ist der Abstand sehr groß (über 220 Pixel, bei hohem Tempo und langer Leitung mehr), gilt der Stand des Gastgebers. Dasselbe gilt, wenn ein spürbarer Abstand (über 24 Pixel) länger als 0,6 Sekunden bestehen bleibt.
  - Gemessen mit künstlicher Verzögerung (Laufen, Springen, Richtungswechsel, Haken): bei 0, 60 und 150 ms je Richtung sowie schwankend 30–90, 60–180 und 150–300 ms kein sichtbarer Ruck über 8 Pixel, höchstens zweimal wurde der ganze Stand übernommen, am Ende stimmen beide Seiten überein.

Beim Gast laufen die anderen Figuren und Haken auf einer geglätteten Uhr zwischen zwei Paketen; fehlt eines, höchstens 90 ms weiter.
Karte, Grafik und Computergegner werden vorbereitet, solange man ruhig im Menü ist, damit der Rundenstart nicht hängt.

## Tests
`node tests/hakenschlag-e2e.mjs "file:///…/hakenschlag.html" [Filter]` – 35 Fälle in Edge headless: Karten, Waffen, Haken, Tempo, Üben, Tipps, Rangliste, Menü, Ton, Flagge erobern, Computer gegen Computer und zwölf Online-Fälle, davon zwei mit künstlicher Verzögerung mit echten Verbindungen (brauchen Internet).

Bildschirmsteuerung, Profil und Controller: `node tests/alle.mjs hakenschlag`.

## Noch nicht drin
- Teams frei wählen (bisher wechseln sie sich nach Platz ab)
- Zurück in die Lobby des Startmenüs nach einer Runde (wie bei Rauswurf)
