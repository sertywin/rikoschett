# Schriften

Die Schriften liegen hier selbst, damit beim Spielen keine Anfrage an Google Fonts geht. Es sind unveränderte WOFF2-Dateien aus Google Fonts (Inter aus dem npm-Paket @fontsource-variable/inter), nur die lateinischen Zeichensätze (latin, latin-ext; Permanent Marker gibt es nur in latin).

| Schrift | Von | Lizenz | Lizenztext |
|---|---|---|---|
| Caveat Brush | Impallari Type | SIL Open Font License 1.1 | [lizenzen/caveat-brush-OFL.txt](lizenzen/caveat-brush-OFL.txt) |
| Inter (variabel) | The Inter Project Authors (Rasmus Andersson) | SIL Open Font License 1.1 | [lizenzen/inter-OFL.txt](lizenzen/inter-OFL.txt) |
| JetBrains Mono | JetBrains, Philipp Nurullin, Konstantin Bulenkov | SIL Open Font License 1.1 | [lizenzen/jetbrains-mono-OFL.txt](lizenzen/jetbrains-mono-OFL.txt) |
| Mali | Cadson Demak | SIL Open Font License 1.1 | [lizenzen/mali-OFL.txt](lizenzen/mali-OFL.txt) |
| Permanent Marker | Font Diner | Apache License 2.0 | [lizenzen/permanent-marker-LICENSE.txt](lizenzen/permanent-marker-LICENSE.txt) |

Eingebunden über `schriften.css` (alle Schnitte) bzw. `schriften-mali-400-600.css` (Mali nur 400 und 600, für Seiten, die vorher nur diese geladen haben).

Inter ist der Rückfall für Apples Systemschrift SF Pro, die nicht mitgeliefert werden darf: Auf iPhone, iPad und Mac zeigen die Seiten echtes SF, sonst Inter.
