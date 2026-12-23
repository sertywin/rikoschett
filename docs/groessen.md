# Größen schätzen
Ein Ding steht in echter Größe da, das andere zieht man auf seine wahre Größe. Genau getroffen gibt 100 Punkte, dreimal zu groß oder zu klein keine. Alles in `groessen.html`, die Dinge mit Maß und Umriss in `groessen-dinge.js`.

- **Allein:** 8 Runden, der Rekord bleibt im Browser (`groessen-best`).
- **Runde am Tisch:** 2 bis 4 Plätze an einem Gerät, jeder Mensch oder Computer, mindestens ein Mensch. Zu zweit sind es 8 Runden, zu dritt und zu viert 5.
  - Die Menschen schätzen nacheinander. Vor dem nächsten Menschen deckt ein Blatt „Gib das Gerät an …“ die Bühne zu. Jede zweite Runde läuft rückwärts, damit anfängt, wer das Gerät gerade hat. Bei nur einem Menschen gibt es kein Blatt, er heißt „Du“.
  - Beim Auflösen liegen alle Schätzungen farbig übereinander. Eine Bewertung mit Sternen bekommen nur Menschen.
  - Die Wahl liegt in `groessen-tisch` (`tischPruefen` ersetzt Unbrauchbares), der Modus wie früher in `groessen-mode` (`2` = am Tisch, früher „Zu zweit“).
- **Online:** 2 bis 4, jeder an seinem Gerät, 8 Runden, ohne Computer.

## Computer
Der Computer schätzt erst beim Auflösen: echte Größe mal ein Zufallsfaktor (`computerFaktor`, Normalverteilung des Logarithmus). Was nicht auf die Bühne passt, wird ebenso weit zu klein statt zu groß. Die Stufe gilt für alle Computer am Tisch.

| Stufe | Streuung | Punkte je Runde im Schnitt |
|---|---|---|
| Pi mal Daumen | 0,6 | etwa 58 |
| Augenmaß | 0,3 | etwa 78 |
| Zollstock | 0,1 | etwa 93 |

## Spielabend an einem Gerät
Gemeldet werden nur Partien zwischen genau zwei Menschen (`zweiMenschen`), sie tragen die Namen der gewählten Paarung. Läuft ein Abend, stehen beim Öffnen der Seite deshalb zwei Menschen am Tisch, auch wenn zuletzt eine andere Runde gewählt war.
