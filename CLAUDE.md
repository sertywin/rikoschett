# Hinweise für Claude

## Pull Requests
- Nach jedem Hochladen automatisch einen Pull Request nach `main` anlegen (oder den offenen PR des Branches weiterführen).
- Den Pull Request gleich nach dem Anlegen auf automatisches Zusammenführen stellen: `gh pr merge <Nummer> --auto --merge`. GitHub führt ihn zusammen, sobald der Pflicht-Test „tests“ grün ist, und löscht den Branch auf GitHub.
- Ist etwas rot: Ursache finden und beheben, den Test nicht mit `--admin` umgehen.

## Aussehen
- Alle Seiten sind im Apfel-Look (`apfel/`, Details: `docs/apfel.md`). `?demo` schaltet nur neue Spielfunktionen frei, nicht das Aussehen.
- Formklau (eigenes Projekt) lädt `plan.css`, `plan.js` und `profil.js` von hier: nicht löschen und nicht umbenennen.
