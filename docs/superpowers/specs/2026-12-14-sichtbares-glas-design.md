# Stufe 6: Sichtbares Liquid Glass

## Absicht

Die Liquid-Glass-Runde war kaum zu sehen, weil Glas über einem einfarbigen Hintergrund wie ein getöntes Rechteck wirkt
(Apples Regel: Glas braucht etwas zum Brechen). Ziel: Glas soll auf allen Seiten als Glas erkennbar sein.

## Gewählter Weg (vom Nutzer: A + Lichtkante aus B + Profilfarbe)

- **A: Hintergrund mit Farbe.** Hinter allen Seiten liegen weiche Farbflächen wie ein iOS-Hintergrundbild. Karten,
  Listen und Kacheln bleiben flach und deckend; Leiste, Los, Sheets und Menüs zeigen die Farbe durch.
- **Lichtkante aus B.** Glas bekommt eine kräftigere Lichtkante (oben hell, innen feiner heller Rand) und einen
  schrägen Glanz. Die Deckkraft des Glases bleibt wie heute (Lesbarkeit).
- **Profilfarbe.** Die größte Farbfläche (oben links) hat die Profilfarbe; ohne Profil Blau. Die anderen drei Flächen
  bleiben Lila, Orange und Grün (bei Profilfarbe Lila: Blau statt Lila, damit es zwei verschiedene bleiben).

Verworfen: B allein (über Grau bleibt Grau), C große Spielbilder unter dem Glas (viel Umbau der Startseite).

## Entscheidungen des Bauenden (korrigierbar)

- Flächen über `body::before`, fest am Bildschirm (`position:fixed`, nicht `background-attachment:fixed`, das
  Safari auf dem iPad ignoriert), hinter allem (`z-index:-1`).
- Stärke: hell etwa 20 bis 30 % Deckkraft je Fläche, dunkel etwas kräftiger; Farben aus den iOS-Systemfarben.
- Bei „Transparenz reduzieren“ (System oder Einstellung) und „Kontrast erhöhen“: keine Farbflächen, ruhiger Grund.
- Gilt überall, wo `apfel.css` geladen ist, auch in Formklau. Unter Spielflächen (Canvas) sieht man es nur am Rand.
- Profilfarbe aus `spiele-profil` im `localStorage`, `apfel.js` setzt `--a-akzent`; die Startseite ruft
  `Apfel.akzent(farbe)` sofort nach dem Ändern der Farbe; andere Tabs folgen über das `storage`-Ereignis.
