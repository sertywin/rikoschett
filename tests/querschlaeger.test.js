// Tests für die Querschläger-Seite (querschlaeger.html?demo)
// Aufruf: node tests/einheit.mjs "http://localhost:8766/tests/seite.html?t=querschlaeger"

// Sabotage-Tisch: Du (10,7,2 = 19), Bot 1 (K,D = 20), Bot 2 (10,7 = 17); Bots schießen nie
function sabotageTisch() {
  G(`starte({ modus: 'allein', bots: 2, staerke: 'einfach', seed: 3 })`);
  G(`(() => {
    const z = Q.neuesSpiel({ spieler: [{ name: 'Du' }, { name: 'Bot 1', bot: 'nie' }, { name: 'Bot 2', bot: 'nie' }], seed: 3 });
    const k = (...r) => r.map(x => ({ r: x, f: 0 }));
    z.runde = 1; z.phase = 'sabotage'; z.dealer.hand = k(9, 8);
    [[10, 7, 2], [13, 12], [10, 7]].forEach((h, i) => { z.spieler[i].hand = k(...h); z.spieler[i].status = 'steht'; z.spieler[i].einsatz = 10; z.spieler[i].chips = 90; });
    T.plaetze[1].bot = T.plaetze[2].bot = 'nie';
    ladeZustand(z);
  })()`);
}

test('Speicher leeren', () => { speicherLeeren(); G(`TEMPO = 0`); });

test('Allein: Block mit Dealer und drei Plätzen', () => {
  G(`starte({ modus: 'allein', bots: 2, staerke: 'einfach', seed: 1 })`);
  eq(G(`document.querySelectorAll('#block .zeile').length`), 4);
  eq(G(`document.querySelector('.zeile.ich .name').textContent.trim()`), 'Du');
  eq(G(`T.plaetze.map(p => p.name)`), ['Du', 'Bot 1', 'Bot 2']);
  G(`waehle(0, 10)`);
  if (!G(`T.vorbei`) && G(`T.s.phase`) !== 'einsatz') ok(G(`!!document.querySelector('.zeile.dealer .k.zu')`), 'verdeckte Dealerkarte nach dem Austeilen');
  ok(G(`document.getElementById('start').hidden`), 'Startbildschirm weg');
});

test('Setzen: Knopf 20 und Setzen ergeben Einsatz 20', () => {
  G(`starte({ modus: 'allein', bots: 1, seed: 2 })`);
  eq(G(`document.querySelectorAll('.zeile.ich [data-einsatz]').length`), 5);
  G(`document.querySelector('.zeile.ich [data-einsatz="20"]').click(); document.querySelector('.zeile.ich .setzen').click()`);
  eq(G(`T.s.spieler[0].einsatz`), 20);
  ok(G(`['ziehen', 'sabotage', 'einsatz'].includes(T.s.phase)`));
});

test('Ziehen: Karte gibt eine Karte, Stehen beendet', () => {
  G(`starte({ modus: 'allein', bots: 1, staerke: 'einfach', seed: 11 })`);
  G(`waehle(0, 10)`);
  if (G(`T.s.phase`) !== 'ziehen' || G(`T.s.spieler[0].status`) !== 'aktiv') return; // Blackjack o. ä.: Fall passt bei diesem Startwert nicht
  const n = G(`T.s.spieler[0].hand.length`);
  G(`document.querySelector('.zeile.ich .karte').click()`);
  eq(G(`T.s.spieler[0].hand.length`), n + 1);
  if (G(`T.s.spieler[0].status`) === 'aktiv') {
    G(`document.querySelector('.zeile.ich .stehen').click()`);
    ok(G(`T.s.spieler[0].status`) === 'steht');
  }
});

test('Sabotage: Zielknöpfe nach trifft(), Gefahr-Hinweis, Treffer streicht durch', () => {
  sabotageTisch();
  ok(G(`document.querySelector('.zeile[data-platz="1"] .ziel').textContent.includes('trifft')`));
  ok(G(`document.querySelector('.zeile[data-platz="2"] .ziel').textContent.includes('daneben')`));
  ok(G(`!!document.querySelector('.zeile[data-platz="1"] .gefahr')`), 'Bot 1 hätte eine 10 für dich');
  ok(G(`!!document.querySelector('.zeile.ich .k.waffe')`), 'Munition markiert');
  G(`waehle(0, 1)`);
  ok(G(`document.querySelector('.zeile[data-platz="1"]').classList.contains('getroffen')`));
});

test('Umentscheiden: die letzte Wahl zählt, danach wird nichts mehr angenommen', () => {
  sabotageTisch();
  G(`document.querySelector('.zeile[data-platz="1"] .ziel').click(); document.querySelector('.zeile[data-platz="2"] .ziel').click()`);
  ok(G(`document.querySelector('.zeile[data-platz="2"] .ziel').classList.contains('gewaehlt')`));
  ok(G(`!document.querySelector('.zeile[data-platz="1"] .ziel').classList.contains('gewaehlt')`));
  G(`document.querySelector('.zeile.ich .schiessen').click()`);
  eq(G(`T.s.spieler[2].hand.length`), 3, 'Karte landet bei Platz 2');
  const vorher = G(`T.s.spieler[1].hand.length`);
  G(`waehle(0, 1)`);
  eq(G(`T.s.spieler[1].hand.length`), vorher, 'nach dem Auflösen keine Wahl mehr');
});

test('Ganze Partie allein bis zum Ende, Nochmal startet neu', () => {
  G(`starte({ modus: 'allein', bots: 3, staerke: 'schwer', seed: 4 })`);
  G(`for (let n = 0; n < 500 && !T.vorbei; n++) { const p = T.s.phase;
       waehle(0, p === 'einsatz' ? 10 : p === 'ziehen' ? Q.wert(T.s.spieler[0].hand).summe < 15 : null); }`);
  ok(G(`T.vorbei`), 'Partie vorbei');
  ok(G(`!document.getElementById('ende').hidden`), 'Ende sichtbar');
  ok(G(`document.querySelectorAll('#ende .sieger').length >= 1`), 'Sieger markiert');
  G(`document.getElementById('again').click()`);
  eq(G(`T.s.runde`), 0, 'neue Partie, noch nicht gesetzt');
  eq(G(`T.s.phase`), 'einsatz');
  eq(G(`T.vorbei`), false);
  ok(G(`document.getElementById('ende').hidden`));
});

test('Kopfzeile zeigt in der Einsatzphase die kommende Runde', () => {
  G(`starte({ modus: 'allein', bots: 1, seed: 6 })`);
  ok(G(`document.querySelector('#block .kopf').textContent.includes('Runde 1/10')`));
  G(`(() => { const z = Q.neuesSpiel({ spieler: [{ name: 'Du' }, { name: 'Bot 1', bot: 'einfach' }], seed: 6 }); z.runde = 3; ladeZustand(z); })()`);
  ok(G(`document.querySelector('#block .kopf').textContent.includes('Runde 4/10')`));
});

test('aufräumen', () => { G(`T = null`); speicherLeeren(); });
