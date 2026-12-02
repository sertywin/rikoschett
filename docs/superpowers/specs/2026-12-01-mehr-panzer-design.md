# Mehr Panzer: 2 bis 6 Panzer, jeder gegen jeden

Stand: 2026-12-01 · Projekt: Rikoschett (`index.html`, eine Datei, Canvas + PeerJS)

## Absicht

Im Menü soll man einstellen können, wie viele Panzer in einer Partie mitfahren. Die Panzer, die über
die Menschen am Rechner hinausgehen, fährt der Computergegner. Es spielt jeder gegen jeden. Das soll
lokal und online gehen.

Der Wunsch kam im Gespräch über das **Spielgefühl**: Mehr Panzer heißt mehr Kugeln, die durch das
Labyrinth prallen, also mehr Chaos und mehr Gelegenheiten, dass ein Schuss über drei Banden jemand
Unerwarteten trifft. Das Spiel soll sich dadurch lebendiger anfühlen, nicht komplizierter.

## Ziele

- Einstellung **„Panzer: 2–6“** im Menü, zusätzlich zu Modus, Karte, Ziel und Computer-Stärke.
- Zusätzliche Panzer werden von der vorhandenen KI gefahren, alle auf der im Menü gewählten Stufe.
- **Jeder gegen jeden** in den Modi Klassisch, Jagd, Hügel und Chaos.
- Funktioniert **lokal** („Zu zweit“, „Gegen den Computer“) und **online** (Gastgeber + ein Freund +
  Computerpanzer).
- Mit 2 Panzern verhält sich alles genau wie heute.

## Nicht-Ziele

- **Teams.** Die Umstellung soll Teams später leicht machen (jeder Panzer bekommt eine Team-Nummer),
  aber Teamregeln, Teamfarben und Team-KI werden jetzt nicht gebaut.
- **Mehr als zwei Menschen.** Es bleiben höchstens zwei Menschen pro Partie: lokal zwei an einer
  Tastatur oder online du und ein Freund. Mehr menschliche Online-Spieler sind ein eigenes Projekt.
- **Fahnenraub mit mehr als 2 Panzern.** Der Modus braucht genau zwei Seiten (siehe unten).
- Größere Karten. Das Feld bleibt 12 × 6 Zellen.

## Anti-Ziele (wäre ein Fehlschlag, selbst wenn es technisch läuft)

- Mit 2 Panzern spielt sich etwas anders als vorher (Regeln, KI-Stärke, Steuerung, Online).
- Bei 6 Panzern wird das Spiel unübersichtlich: Man erkennt nicht mehr, welcher Panzer welcher ist
  oder wer gerade wie viele Punkte hat.
- Computerpanzer verbünden sich faktisch gegen den Menschen (alle jagen nur dich). Jeder gegen jeden
  heißt: Die KI sucht sich ihre Ziele unter allen anderen Panzern, auch unter anderen Computerpanzern.
- Online ruckelt es mit 6 Panzern spürbar mehr als mit 2.

## Rahmenbedingungen

- Alles steckt in einer Datei `index.html` (≈2250 Zeilen). Zwei andere Claude-Sitzungen arbeiten
  parallel daran: „UI überarbeiten“ (Menü, Themes; baut gerade ein neues Titelmenü „Schussbahn-Menü“,
  `drawTitleV2`, `MENU_V2`) und „Game AI für Panzer“ (KI). Dieser Umbau berührt fast jede Stelle,
  deshalb wird er in einer eigenen Arbeitskopie gebaut (Branch `feature/mehr-panzer`) und vor dem
  Zusammenführen mit beiden Sitzungen abgestimmt.
- Online ist Gastgeber-autoritativ: Der Gastgeber rechnet alles und schickt ~60-mal pro Sekunde einen
  Schnappschuss (`sendSnap`/`applySnap`). Der Freund schickt nur seine Eingaben.
- Farben laufen über Themes (`THEMES.light.p`, `THEMES.dark.p`, `applyTheme`, `themeColor`/`CIDX`);
  jede Spielerfarbe braucht ein Paar `[color, ink]` in beiden Themes.

## Wege (Approaches)

1. **Das Spiel auf beliebig viele Panzer umstellen** (gewählt). Überall, wo heute „der andere Spieler“
   steht, heißt es künftig „alle anderen“ bzw. „der nächste Gegner“. 6 Panzerplätze; Platz 1 und 2
   können Menschen sein, die übrigen fährt die KI. Eine Spiellogik für alle Modi, lokal und online.
   Teams später sind ein kleiner Schritt. Nachteil: berührt fast die ganze Datei.
2. **Computerpanzer als Zusatzfiguren neben den zwei Spielern.** Anfangs wenig Umbau, aber Punkte,
   Treffer, Power-ups und Online müssten doppelt geschrieben werden; fehleranfällig, Teams später
   mühsam. Verworfen.

Gewählt von Robin: **Weg 1**.

## Entscheidungen von Robin

- Zusätzliche Panzer fährt der **Computer**.
- **Jeder gegen jeden.**
- **Auch online.**
- Weg 1.

## Entwurf

### Panzerplätze und wer sie fährt

- Es gibt bis zu **6 Plätze** (Indizes 0–5). Die Einstellung `tankCount` (2–6, Standard 2) legt fest,
  wie viele Plätze in einer Partie belegt sind.
- Platz 0 ist immer ein Mensch (lokal: WASD + Leertaste; online: der Gastgeber).
- Platz 1 ist ein Mensch bei „Zu zweit“ (Pfeile + Enter) oder online (der Freund), sonst die KI.
- Plätze 2–5 fährt immer die KI.
- „Gegen den Computer“ heißt also: du allein gegen `tankCount − 1` Computerpanzer.
  „Zu zweit“: ihr zwei plus `tankCount − 2` Computerpanzer. Online genauso wie „Zu zweit“.
- Jeder Panzer bekommt `team = i` (eigenes Team). Alles, was „Gegner“ prüft, fragt künftig
  `a.team !== b.team` statt `a !== b`, damit Teams später nur die Team-Nummern ändern müssen.
- Computerpanzer heißen „Computer 1“, „Computer 2“ … (bei nur einem Computerpanzer weiterhin
  „Computer“). Menschen heißen weiter „Spieler 1“ / „Spieler 2“.

### Farben

- `PDEF` wird auf 6 Einträge erweitert, jeder mit eigener Farbe und `ink`, in `THEMES.light.p` und
  `THEMES.dark.p`. Die Farben müssen untereinander und von den Power-up-Farben gut unterscheidbar
  sein, auf Papier und auf der Tafel. Die Wahl der vier neuen Farbtöne ist Sache des Builders
  (im Stil der bestehenden Druckfarben).
- **Nummer auf dem Panzer** (Entscheidung Claude, nach Prüfer-Hinweis): Viele naheliegende Farbtöne
  (Ocker, Moosgrün, Violett, Schiefer) liegen dicht an Power-up-Farben (Laser, 3-fach, Turbo, Bohrer,
  Geist). Die Power-up-Farben bleiben unverändert; stattdessen trägt jeder Panzer ab 3 Panzern seine
  Platznummer (1–6) gut lesbar auf dem Turm oder Rumpf, und dieselbe Nummer steht in der Anzeige oben.
  So bleibt jeder Panzer auch bei ähnlichen Farben eindeutig erkennbar. Bei 2 Panzern ohne Nummer.
- Die Tasten-/Steuerungsbelegung (`up/down/left/right/fire`) bleibt nur für Platz 0 und 1 relevant.

### Startplätze

- 2 Panzer: wie heute (gespiegelte Startzelle aus der Karte).
- 3–6 Panzer: feste, möglichst weit verteilte Startzellen, z. B. Ecken zuerst, dann die Mitten der
  langen Seiten: (0,0), (11,5), (11,0), (0,5), (5,0)/(6,5) … Reihenfolge so wählen, dass jede Anzahl
  möglichst fair verteilt ist. Panzer schauen zur Feldmitte. Bei „Festungen“ starten Platz 0/1 in den
  Burgen, weitere Panzer an den verteilten Startzellen. Startzellen müssen frei sein (die Karten sind
  garantiert zusammenhängend; bei Säulen/Wänden genügt die gleiche Prüfung wie beim Wiedereinstieg).
- Wiedereinstieg (Jagd/Hügel): eine Zelle möglichst weit weg vom **nächsten** lebenden Gegner
  (heute: weit weg vom einen Gegner, auf der eigenen Hälfte; die „eigene Hälfte“ entfällt bei > 2).

### Regeln je Modus (jeder gegen jeden)

Grundlage: `hit(p)` bekommt den Verursacher mitgeliefert (`hit(p, by)`): Kugel → `b.owner`,
Laser → Schütze, Mine → Leger, Splitter der Streubombe → Werfer, sonst `null`.

- **Klassisch / Chaos:** Die Runde endet, wenn höchstens noch ein Panzer lebt.
  - **2 Panzer:** wie heute: Der Überlebende bekommt den Punkt; sterben beide gleichzeitig,
    ist es unentschieden.
  - **Ab 3 Panzern (Entscheidung Robin):** Jeder Abschuss gibt dem **Verursacher 1 Punkt**, und der
    **Überlebende** bekommt am Rundenende **1 Bonuspunkt**. Selbsttreffer geben keinen Punkt und
    ziehen keinen ab (Entscheidung Claude: in Klassisch soll Pech nicht zusätzlich bestrafen).
    Grund: Bei 6 Panzern würde man sonst nur etwa jede 6. Runde punkten und ein Spiel bis 5 bräuchte
    25–30 Runden. Das Ziel im Menü bleibt unverändert.
  - Wird das Ziel mitten in der Runde durch Abschusspunkte erreicht, endet die Runde wie heute über
    den Rundenend-Timer und danach das Spiel (der Bonuspunkt kann dann nichts mehr ändern).
- **Zeitraffer, wenn kein Mensch mehr lebt (Klassisch / Chaos, Entscheidung Robin):** Sobald alle
  menschlichen Panzer der Runde ausgeschieden sind, aber noch zwei oder mehr Computerpanzer leben,
  läuft die Simulation **dreimal so schnell** (z. B. drei Simulationsschritte pro Frame), bis höchstens
  einer übrig ist. Ein Hinweis „Zeitraffer“ ist sichtbar. Online gilt das beim Gastgeber, der Freund
  sieht es über die Schnappschüsse. Sounds im Zeitraffer dürfen gedrosselt werden, damit es nicht
  dröhnt. In den Modi mit Wiedereinstieg (Jagd, Hügel) gibt es keinen Zeitraffer.
- **Jagd:** Ein Abschuss gibt dem **Verursacher** +1. Trifft man sich selbst, gibt es **−1** (nicht
  unter 0). Kein Verursacher bekannt → kein Punkt. (Heute bekommt bei 2 Panzern immer der andere den
  Punkt, auch bei Selbsttreffern. Bei 2 Panzern soll das so bleiben, damit sich nichts ändert; die
  neue Regel gilt ab 3 Panzern.)
- **Hügel:** Punkte bekommt, wer **allein** in der Zone steht. Zwei oder mehr in der Zone: umkämpft,
  niemand bekommt Fortschritt.
- **Fahnenraub:** nur mit genau 2 Panzern. Steht `tankCount > 2`, ist der Modus im Menü ausgegraut
  bzw. wird beim Durchblättern übersprungen; wechselt man auf Fahnenraub, springt die Panzerzahl auf 2.

### Effekte, die heute „den anderen“ treffen

- **Verwirrung:** trifft **alle** anderen lebenden Panzer (jeder gegen jeden), nicht nur einen.
- **Rakete:** sucht den **nächsten** lebenden Gegner mit freier Sicht (heute: den einen anderen).
- **KI-Vorhersage für Raketen** (`aiSense`) muss dieselbe Zielwahl verwenden.

### Computergegner

- Für jeden KI-Platz gibt es einen eigenen KI-Zustand (`aiCtl[i] = aiNew(i, aiLevel)`).
- Heute nimmt die KI `o = other(p)` als einzigen Gegner. Künftig wählt sie ihr **Ziel** unter allen
  lebenden Gegnern: bevorzugt sichtbar, nah und bereits angeschossen, mit etwas Trägheit, damit sie
  nicht jede Zehntelsekunde wechselt. Ausweichen und Minen-Meiden berücksichtigen **alle** fremden
  Geschosse und Minen (prüfen, ob das heute schon so ist).
- Die KI darf Menschen nicht bevorzugt jagen (Anti-Ziel). Das wird mit KI-gegen-KI-Läufen gemessen:
  Bei 4 KI-Panzern sollte sich die Abschussverteilung nicht auffällig auf einen Platz konzentrieren.
- Rechenzeit: heute ~0,15 ms pro KI und Frame; bei 5 KIs muss es flüssig bleiben (Ziel < 2 ms/Frame
  für die ganze KI).

### Anzeige

- Oben: eine kompakte Reihe pro Panzer statt „links / rechts“: Farbfleck, Name, Punkte (Kreise bis zum
  Ziel; ab Ziel > 10 als Zahl), aktive Spezialwaffe als kleines Symbol. Bei 2 Panzern darf es wie heute
  aussehen (links/rechts).
- „Zurück in … s“ bleibt pro Panzer.
- Rundensieger, Endbildschirm und Feuerwerk nutzen `players[i].def` (Name, Farbe) statt `PDEF[i]`.
- Endbildschirm: Rangliste aller Panzer statt „x : y“.

### Menü

- Neue Einstellung **„Panzer: n“** mit ‹ ›, im Stil der übrigen Einstellungen.
- Das Titelmenü hat die UI-Sitzung umgebaut (das alte Kachel-Menü ist entfernt, `drawTitleV2` heißt
  jetzt `drawTitle`). Einstellungen gehen dort nur per Klick; die Klicks kommen als Codes
  (`ModeNext/ModePrev`, `MapNext/MapPrev`, `GoalUp/GoalDown`, `AiNext/AiPrev` …), ausgewertet im
  Titel-Zweig von `handleMeta` (Helfer `key(...codes)`). „Panzer“ bekommt passend
  **`TankNext/TankPrev`**. Keine eigene Taste.
- Die neue Zeile wird in die Einstellungs-Liste des neuen Menüs eingehängt, nachdem dessen Umbau
  auf `origin/main` liegt (siehe Ablauf).
- Online: Die Einstellung des Gastgebers gilt; der Freund sieht sie im Spiel.

### Online

- Der Schnappschuss überträgt bereits Listen; überall, wo heute ein Index auf 0/1 gezwungen wird
  (`a[6] ? 1 : 0` usw.), wird er auf `0 … players.length − 1` geprüft.
- Neu im Schnappschuss: Anzahl der Plätze und je Platz Name und Team (oder genug, um sie beim Freund
  aufzubauen: Platzanzahl + welche Plätze KI sind). Der Freund baut `players` passend auf.
- KI läuft nur beim Gastgeber. Der Freund steuert Platz 1.
- Datenmenge: pro Panzer ~19 Zahlen; 6 Panzer bei 60 Hz sind unkritisch, trotzdem einmal messen.

### Was mit 2 Panzern gleich bleiben muss (Prüfliste)

Steuerung beider Plätze, gespiegelte Startplätze, alle Modus-Regeln inkl. Jagd-Punktvergabe und
Fahnenraub, KI-Stärke (Messung wie bisher: KI gegen KI, Schwer–Mittel und Mittel–Leicht ungefähr wie
vorher), Online mit Freund, Anzeige links/rechts.

## Ablauf und Zusammenarbeit

1. Bauen in einer eigenen Arbeitskopie (`.claude/worktrees/mehr-panzer`), Branch
   `feature/mehr-panzer`, vor dem Start auf den dann aktuellen `origin/main` bringen.
2. Vor dem Zusammenführen: aktuellen `origin/main` holen (enthält dann vermutlich das neue Titelmenü
   der UI-Sitzung), Konflikte lösen, Menüzeile dort einhängen.
3. Die Sitzungen „UI überarbeiten“ und „Game AI für Panzer“ vorher bitten, für die Dauer des
   Zusammenführens nichts zu pushen, und danach über die neuen Begriffe informieren (`players` mit
   bis zu 6 Plätzen, `team`, `hit(p, by)`, Zielwahl der KI).
4. Live erst nach ausdrücklichem OK von Robin.

## Prüfer-Rückfragen und Antworten

- Klassisch/Chaos, wenn nur noch Computer leben → Zeitraffer (Robin).
- Ziel bei vielen Panzern → Abschusspunkte + Überlebensbonus ab 3 Panzern, Ziel unverändert (Robin).
- Farben ähneln Power-ups → Nummer auf dem Panzer, Power-up-Farben bleiben (Claude).

## Dem Builder überlassen

- Die vier neuen Farbtöne (mit Prüfung gegen Power-up-Farben, hell und dunkel).
- Genaue Reihenfolge und Koordinaten der Startzellen für 3–6.
- Die Gewichtung der KI-Zielwahl (nah / sichtbar / angeschlagen / Trägheit).
- Gestaltung der Mehrspieler-Anzeige oben, solange sie bei 6 Panzern lesbar bleibt.
- Ob die Jagd-Regel „−1 für Selbsttreffer“ als eigene Konstante geführt wird.
