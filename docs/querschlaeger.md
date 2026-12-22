# Querschläger (Demo)
Ein Kartenspiel: Blackjack gegen einen Bot-Dealer, aber nach dem Ziehen schießt jeder gleichzeitig und verdeckt einem Mitspieler seine niedrigste Karte zu. Wer dadurch über 21 kommt, verliert seinen Einsatz, der Schütze bekommt so viel, wie er selbst gesetzt hat, höchstens aber den Einsatz des Getroffenen (bei mehreren Treffern geteilt). Nach 10 Runden gewinnt, wer die meisten Chips hat.

- **Spielen:** https://sertywin.github.io/rikoschett/querschlaeger.html?demo (ohne Demo: https://sertywin.github.io/rikoschett/querschlaeger.html). Steht nicht im Startmenü und nicht in der Lobby, nur per Link.
- **Allein gegen Bots** (1–3, einfach oder schwer), **an einem Gerät** (2–4, vor der Sabotage wird das Gerät reihum weitergegeben) oder **online** bis vier über Code oder Link.
- Online hat jeder 20 Sekunden pro Entscheidung. Verlässt jemand das Spiel, übernimmt ein Bot seinen Platz.
- Tasten: `1`–`5` Einsatz, `Enter` setzen, `K` Karte, `S` stehen, in der Sabotage `1`–`3` Ziel, `Enter` schießen, `P` passen.
- Touch: alles geht über die Knöpfe am Tisch, Tastenhinweise verschwinden. An einem Gerät dürfen mehrere gleichzeitig tippen (der Finger löst beim Loslassen aus, nicht erst der Klick des Browsers). Am Handy quer liegt jeder Platz in einer flachen Zeile: Dealer und drei Spieler passen ohne Scrollen.
- Regeln als Code: `querschlaeger-regeln.js`, Simulation dazu: `docs/querschlaeger-simulation.md`.
- Tests: `node --test tests/querschlaeger-regeln.test.mjs`, `tests/seite.html?t=querschlaeger`, online `node tests/querschlaeger-e2e.mjs <URL von querschlaeger.html>`.
