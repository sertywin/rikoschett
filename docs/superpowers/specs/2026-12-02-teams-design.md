# Teams: 2 gegen 2 und 3 gegen 3

Stand: 2026-12-02 · Projekt: Rikoschett (`index.html`, Tests unter `tests/`)

## Absicht

Panzer spielen in zwei Teams gegeneinander: „2 gegen 2“ und „3 gegen 3“. Teams sind das Fundament für den
späteren Koop-Modus „Wellen“ (Menschen zusammen gegen Computer); der kommt danach, nicht jetzt.

## Entscheidungen von Robin (bestätigt)

- Teams werden über die Einstellung **„Panzer“** gewählt: die Werte lauten künftig 2, 3, 4, 5, 6, **2 gegen 2**,
  **3 gegen 3** (keine neue Menüzeile).
- **Zu zweit und online:** die zwei Menschen spielen **gegeneinander**, jeder führt ein Team mit Computer-Mitspielern.
  **Gegen den Computer:** du mit Computer-Mitspielern gegen ein Computer-Team.
- **Keine Treffer im eigenen Team:** Kugeln, Laser und Minen von Mitspielern schaden nicht; Kugeln fliegen durch
  Mitspieler hindurch. **Eigene** Abpraller treffen dich weiterhin.
- **Aussehen:** Team **Blau** (Farbe von Platz 1) und Team **Rot** (Farbe von Platz 2); Nummern auf den Panzern
  unterscheiden die Mitspieler. Oben links Team Blau, rechts Team Rot, je mit Teampunkten. Team Blau startet links,
  Team Rot rechts.
- **Punkte je Modus:** Klassisch/Chaos – das Team, das als letztes Panzer auf dem Feld hat, bekommt den Punkt. Jagd –
  jeder Abschuss zählt fürs eigene Team. Hügel – nur ein Team in der Zone gibt Fortschritt, beide = umkämpft. König –
  die Sekunden des Königs zählen fürs Team. Fahnenraub – geht mit 4 und 6 Panzern, eine Fahne/Basis pro Team.
- **KI:** schießt nur auf Gegner, spielt mit ihren Teamkollegen; kein ausgefeiltes Zusammenspiel (Deckung, Absprachen).
- Bauweise: Plan + Helfer pro Schritt + Prüfer.

## Ziele / Nicht-Ziele / Anti-Ziele

- Ziele: oben genannte Regeln in allen sechs Modi, lokal und online, 2 gegen 2 und 3 gegen 3.
- Nicht-Ziele: Menschen im selben Team (kommt mit „Wellen“), ungleiche Teams (2 gegen 1), mehr als zwei Teams,
  Team-Taktik der KI, Treffer im eigenen Team als Option.
- Anti-Ziele: Ohne Teams (2–6 Panzer, jeder gegen jeden) ändert sich nichts. Man darf nicht rätseln, wer zu welchem
  Team gehört. Ein Team darf nicht durch seine eigenen Mitspieler blockiert oder bestraft werden.

## Entwurf (Entscheidungen von Claude, korrigierbar)

- **Zustand:** `teamMode` (bool) zusätzlich zu `tankCount`; „2 gegen 2“ = `tankCount 4, teamMode true`, „3 gegen 3“ =
  `tankCount 6, teamMode true`. Team = Platz modulo 2 (Platz 1, 3, 5 → Blau = Team 0; Platz 2, 4, 6 → Rot = Team 1).
- **Teampunkte über den Kapitän:** Alle Punkte eines Teams landen beim **Kapitän** (Platz 1 für Blau, Platz 2 für Rot).
  Dadurch funktionieren Siegprüfung, Zielanzeige und Online-Schnappschuss ohne neue Punktestruktur; die Anzeige zeigt
  den Kapitänsstand als Teampunkte.
- **Farben:** Panzer eines Teams nutzen die Farbe ihres Kapitäns (über den Prototyp, damit Theme-Wechsel greift).
- **Startplätze:** Team Blau links, Team Rot rechts, gespiegelt; bei „Festungen“ starten die Kapitäne in den Burgen.
  Wiedereinstieg: eigene Hälfte, weit weg vom nächsten Gegner; Fahnenraub: an der eigenen Basis.
- **Fahnenraub:** zwei Fahnen (je Team), Basis = Startplatz des Kapitäns; jedes Teammitglied kann die gegnerische
  Fahne tragen und die eigene zurückholen.
- **Online:** Schnappschuss trägt `teamMode`; neuer Online-Präfix, weil sich das Format ändert.

## Dem Builder überlassen

Gestaltung der Teamanzeige oben und des Endbildschirms (lesbar bei 3 gegen 3), genaue Startzellen je Team, wie die KI
fremde von verbündeten Geschossen beim Ausweichen unterscheidet (Verbündete können ihr nicht schaden).
