# Größen schätzen: Online-Modus

## Warum

„Größen schätzen“ soll online per Code oder Link gehen. Dafür gibt es zwei Wege: direkt im Spiel und über die Lobby im Startmenü (`spiele.html`). Dort steht es bisher als „Online kommt bald“ und ist nicht wählbar. Robin hat den folgenden Entwurf freigegeben.

## Ziele

- **Gleichzeitig schätzen:** Jeder schätzt auf seinem Gerät. Die Schätzung des anderen bleibt verdeckt, bis beide „Festlegen“ gedrückt haben. Danach sehen beide dieselbe Auflösung: beide Schätzungen, die echte Größe und die Punkte.
- **Gleiche Runden für beide:** Der Gastgeber legt die 8 Paare fest, außerdem pro Runde den Maßstab-Zufall und die Startgröße. Der Freund bekommt genau dieselben Werte.
- **Weiter geht es erst, wenn beide „Weiter“ gedrückt haben.** Bis dahin steht dort „Warte auf deinen Freund…“. Am Ende startet „Nochmal“ ein neues Spiel, sobald beide es gedrückt haben. Die Paare werden dafür neu gemischt.
- **Im Spiel:** Neben „Allein“ und „Zu zweit“ gibt es den Modus „Online“. Er bietet „Spiel erstellen“ mit Code, Link, „Link kopieren“ und „Teilen“ sowie „Code eingeben“ zum Beitreten.
- **Übergabe aus der Lobby:** `groessen.html?host=CODE` eröffnet ein Spiel mit genau diesem Code. `?join=CODE` tritt bei und wartet bis zu 5 Minuten auf den Gastgeber. Das Verhalten ist dasselbe wie bei Formklau und Rikoschett.
- **Verbindungsabbruch:** Es erscheint „Dein Freund hat das Spiel verlassen.“ und das Spiel kehrt zum Startbildschirm zurück.
- **Startmenü:** In `GAMES` steht `groessen.online` jetzt auf `true`.

## Nicht-Ziele

- Mehr als zwei Personen.
- Zuschauer.
- Spielstände, die einen Abbruch überstehen.

## Anti-Ziele

- Einer sieht die Schätzung des anderen, bevor er selbst festgelegt hat.
- Die beiden bekommen verschiedene Aufgaben oder verschiedene Punkte.
- Einer hängt ohne Rückmeldung.

## Ansätze

| Ansatz | Abwägung | Gewählt |
|---|---|---|
| Gleichzeitig, jeder auf seinem Gerät | Kein Wegschauen, kein Warten auf den anderen | **Ja** |
| Abwechselnd wie am gemeinsamen Gerät | Online unnötig, einer wartet immer | Nein |
| Ein Gerät spielt, das andere schaut zu | Einer spielt gar nicht mit | Nein |

## Technik

- **Verbindung:** PeerJS 1.5.4 (CDN wie in den anderen Spielen), Präfix `groessen-v1-`, Code mit 5 Zeichen aus `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Der Gastgeber entscheidet.
- **Geräteunabhängige Werte:** Die Bühne ist auf schmalen Bildschirmen anders geschnitten (`fitStage`). Deshalb geht nichts in Pixeln über die Leitung:
  - Paare als Namen der Dinge
  - Maßstab-Zufall `pr` aus [0.72, 1]
  - Startfaktor `sf` relativ zur echten Größe
  - Schätzungen als Verhältnis `k / kTrue`
- **Nachrichten:**
  - `start {deck:[[ref,tar]…], params:[{pr,sf}…]}`: Gastgeber an Freund
  - `lock {r, q}`: Freund an Gastgeber
  - `reveal {r, q:[hostQ, guestQ]}`: Gastgeber an Freund, erst wenn beide festgelegt haben
  - `ready {r}`: beide Richtungen
  - `again`: beide Richtungen
  - `bye`
- **Geheimhaltung:** Der Freund bekommt die Schätzung des Gastgebers erst mit `reveal`. Wie in der Lobby ist der Gastgeber die vertrauenswürdige Seite.
- **Anzeige:** Gastgeber in `--p1`, Freund in `--p2`, wie die Stempel in der Lobby. Namen relativ zum eigenen Gerät: „Du“ und „Dein Freund“.

## Eigene Festlegungen

Diese Punkte hat Robin nicht ausdrücklich entschieden. Ich lege sie so fest, er kann sie korrigieren:

- „Nochmal“ braucht beide.
- Der Link führt außerhalb von github.io auf `https://sertywin.github.io/rikoschett/groessen.html?join=CODE`.
- Die Taste `3` wählt am Start den Modus „Online“.
