// Regeltests für Querschläger (reiner Regelkern, ohne Browser)
// Aufruf: node --test tests/querschlaeger-regeln.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../querschlaeger-regeln.js';
const Q = globalThis.Querschlaeger;
const k = (...rs) => rs.map(r => ({ r, f: 0 }));

test('Handwert mit Assen', () => {
  assert.deepEqual(Q.wert(k(1, 13)), { summe: 21, weich: true });
  assert.equal(Q.wert(k(1, 1, 9)).summe, 21);
  assert.deepEqual(Q.wert(k(1, 13, 5)), { summe: 16, weich: false });
  assert.equal(Q.wert(k(13, 12, 2)).summe, 22);
});

test('Niedrigste Karte: Ass zählt 1, Bilder 10', () => {
  assert.equal(Q.niedrigste(k(13, 1, 5)), 1);
  assert.equal(Q.niedrigste(k(12, 10, 11)), 0);
});

test('Neues Spiel: 104 Karten, 100 Chips, gleicher Startwert = gleicher Schuh', () => {
  const a = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 7 });
  const b = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 7 });
  const c = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 8 });
  assert.equal(a.schuh.length, 104);
  assert.deepEqual(a.spieler.map(s => s.chips), [100, 100]);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.schuh, c.schuh);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
});

test('Sicht verbirgt die Dealerkarte und den Schuh', () => {
  const z = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 1 });
  z.dealer.hand = k(9, 8); z.phase = 'sabotage';
  const s = Q.sicht(z);
  assert.equal(s.dealer.hand[1], null);
  assert.equal(s.schuh, undefined);
  assert.equal(z.dealer.hand[1].r, 8);
  z.dealer.offen = true;
  assert.equal(Q.sicht(z).dealer.hand[1].r, 8);
});

// Tisch von Hand bauen: haende = [[r, r, …], …]; o.einsatz/o.chips/o.status je Spieler, o.dealer, o.schuh (gezogen wird vom Ende)
function tisch(haende, o = {}) {
  const z = Q.neuesSpiel({ spieler: haende.map((_, i) => ({ name: 'S' + i })), seed: 1, regeln: o.regeln });
  z.runde = o.runde ?? 1;
  z.phase = o.phase || 'sabotage';
  z.spieler.forEach((s, i) => {
    s.hand = k(...haende[i]);
    s.einsatz = o.einsatz ? o.einsatz[i] : 10;
    s.chips = o.chips ? o.chips[i] : 100 - s.einsatz;
    s.status = o.status ? o.status[i] : (z.phase === 'ziehen' ? 'aktiv' : 'steht');
  });
  z.dealer = { hand: k(...(o.dealer || [10, 7])), offen: false };
  if (o.schuh) z.schuh = k(...o.schuh);
  return z;
}
const fueller = n => Array(n).fill(5);

test('Rest setzen unter 5 Chips', () => {
  const z = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 3 });
  z.spieler[0].chips = 3;
  const { z: n } = Q.setzen(z, [10, 10]);
  assert.equal(n.spieler[0].einsatz, 3);
  assert.equal(n.spieler[0].chips, 0);
  assert.equal(n.spieler[1].einsatz, 10);
  assert.equal(n.spieler[1].chips, 90);
  assert.equal(n.runde, 1);
  assert.equal(z.runde, 0, 'Eingabe bleibt unverändert');
});

test('Einsatz wird auf 5–25 begrenzt', () => {
  const z = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 3 });
  const { z: n } = Q.setzen(z, [1, 99]);
  assert.deepEqual(n.spieler.map(s => s.einsatz), [5, 25]);
  assert.deepEqual(Q.setzen(z, ['x', null]).z.spieler.map(s => s.einsatz), [5, 5]);
});

test('Spieler ohne Chips ist raus', () => {
  const z = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], seed: 3 });
  z.spieler[0].chips = 0;
  const r = Q.setzen(z, [10, 10, 10]);
  assert.equal(r.z.spieler[0].status, 'raus');
  assert.deepEqual(r.z.spieler[0].hand, []);
  assert.equal(r.z.spieler[0].einsatz, 0);
  if (r.z.phase === 'ziehen') assert.deepEqual(Q.ziehen(r.z, [true, false, false]).z.spieler[0].hand, []);
});

test('Spieler-Blackjack wird sofort bezahlt, auch gegen Dealer-Blackjack', () => {
  // ausgeteilt wird reihum: S0, S1, Dealer, S0, S1, Dealer
  const z = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 3 });
  z.schuh = k(...fueller(40), 13, 5, 13, 1, 5, 1);
  const r = Q.setzen(z, [10, 10]);
  assert.equal(r.z.spieler[0].status, 'blackjack');
  assert.equal(r.z.spieler[0].chips, 115);
  assert.deepEqual(r.z.dealer.hand.map(c => c.r), [1, 13]);
  assert.ok(r.ereignisse.some(e => e.t === 'blackjack' && e.s === 0 && e.gewinn === 25));
  z.schuh = k(...fueller(40), 13, 5, 13, 1, 5, 1);
  assert.equal(Q.setzen(z, [5, 10]).z.spieler[0].chips, 107, '1,5-fach wird abgerundet');
});

test('Ziehrunde: Karte, Stehen, Bust, 21 steht automatisch', () => {
  const z = tisch([[10, 6], [10, 5], [9, 2]], { phase: 'ziehen', schuh: [...fueller(40), 3, 6, 10] });
  let r = Q.ziehen(z, [true, true, true]);
  assert.deepEqual(r.z.spieler.map(s => s.status), ['bust', 'steht', 'aktiv']);
  assert.equal(r.z.phase, 'ziehen');
  assert.ok(r.ereignisse.some(e => e.t === 'bust' && e.s === 0));
  r = Q.ziehen(r.z, [true, true, false]);
  assert.equal(r.z.spieler[0].hand.length, 3, 'Wahl für Nicht-Aktive wird ignoriert');
  assert.deepEqual(r.z.spieler.map(s => s.status), ['bust', 'steht', 'steht']);
  assert.equal(r.z.phase, 'sabotage');
});

test('Leerer Schuh wird nachgemischt', () => {
  const z = tisch([[2, 3], [4, 5]], { phase: 'ziehen', schuh: [7] });
  const r = Q.ziehen(z, [true, true]);
  assert.deepEqual(r.z.spieler.map(s => s.hand.length), [3, 3]);
  const tischKarten = [...r.z.spieler.flatMap(s => s.hand), ...r.z.dealer.hand, ...r.z.schuh];
  const zaehl = {};
  for (const c of tischKarten) zaehl[c.r + '/' + c.f] = (zaehl[c.r + '/' + c.f] || 0) + 1;
  assert.ok(Object.values(zaehl).every(n => n <= 2), 'keine Karte öfter als zweimal');
});

test('Neu gemischt wird vor dem Austeilen, wenn weniger als 30 Karten übrig sind', () => {
  const z = Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 3 });
  z.schuh = z.schuh.slice(0, 29);
  const r = Q.setzen(z, [10, 10]);
  assert.ok(r.ereignisse.some(e => e.t === 'gemischt'));
  assert.equal(r.z.schuh.length, 104 - 6);
});

const summen = z => z.spieler.map(s => Q.wert(s.hand).summe);

test('Beispielrunde aus dem Regelwerk', () => {
  const z = tisch([[10, 8], [7, 5, 6], [13, 7]], { einsatz: [20, 10, 15], dealer: [9, 8] });
  let r = Q.sabotage(z, [null, 0, 1]);
  assert.equal(Q.wert(r.z.spieler[1].hand).summe, 20);
  assert.deepEqual(r.z.spieler.map(s => s.status), ['bust', 'steht', 'steht']);
  assert.equal(r.z.phase, 'abrechnen');
  r = Q.abrechnen(r.z);
  assert.deepEqual(r.z.spieler.map(s => s.chips), [80, 120, 85]);
  assert.equal(r.z.dealer.offen, true);
  assert.deepEqual(r.z.spieler.map(s => s.einsatz), [0, 0, 0]);
});

test('Kreuzschuss: beide Karten wechseln gleichzeitig', () => {
  const r = Q.sabotage(tisch([[10, 7], [9, 8]]), [1, 0]);
  assert.deepEqual(summen(r.z), [18, 16]);
  assert.deepEqual(r.z.spieler.map(s => s.status), ['steht', 'steht']);
  assert.equal(r.ereignisse.filter(e => e.t === 'fehlschuss').length, 2);
});

test('Doppelschuss mit Deckelung', () => {
  const r = Q.sabotage(tisch([[10, 9], [10, 3], [10, 2]], { einsatz: [20, 5, 25] }), [null, 0, 0]);
  assert.equal(r.z.spieler[0].status, 'bust');
  assert.equal(Q.wert(r.z.spieler[0].hand).summe, 24);
  assert.deepEqual(r.ereignisse.find(e => e.t === 'treffer').beute, { 1: 5, 2: 15 });
  assert.deepEqual(r.z.spieler.map(s => s.chips), [80, 100, 90]);
});

test('Schütze bekommt Beute, obwohl selbst getroffen', () => {
  const r = Q.sabotage(tisch([[10, 9, 2], [10, 10], [10, 3]], { einsatz: [10, 20, 10] }), [1, null, 0]);
  assert.deepEqual(r.z.spieler.map(s => s.status), ['bust', 'bust', 'steht']);
  assert.equal(r.z.spieler[0].chips, 100);
  assert.equal(r.z.spieler[2].chips, 100);
});

test('Ass beim Ziel zählt bestmöglich', () => {
  let r = Q.sabotage(tisch([[10, 10], [1, 5]]), [null, 0]);
  assert.equal(r.z.spieler[0].status, 'steht');
  assert.equal(summen(r.z)[0], 21);
  r = Q.sabotage(tisch([[10, 9, 2], [1, 5]]), [null, 0]);
  assert.equal(r.z.spieler[0].status, 'bust');
});

test('Ungültige Ziele zählen als Passen', () => {
  const z = tisch([[10, 8], [10, 9], [1, 13], [10, 10, 5]], { status: ['steht', 'steht', 'blackjack', 'bust'] });
  assert.deepEqual(Q.erlaubteZiele(z, 0), [1]);
  assert.deepEqual(Q.erlaubteZiele(z, 3), []);
  const r = Q.sabotage(z, [0, 2, 0, 0]);
  assert.deepEqual(r.z.spieler.map(s => s.hand), z.spieler.map(s => s.hand));
  assert.equal(r.ereignisse.filter(e => e.t === 'schuss').length, 0);
});

test('Niemand mehr im Spiel', () => {
  const z = tisch([[10, 10, 5], [1, 13]], { status: ['bust', 'blackjack'], chips: [90, 115] });
  let r = Q.sabotage(z, []);
  assert.deepEqual(r.z.spieler.map(s => s.hand), z.spieler.map(s => s.hand));
  r = Q.abrechnen(r.z);
  assert.deepEqual(r.z.spieler.map(s => s.chips), [90, 115]);
  assert.equal(r.z.phase, 'einsatz');
});

test('Dealer-Blackjack schlägt 21 aus drei Karten', () => {
  const r = Q.abrechnen(tisch([[7, 7, 7], [10, 9]], { phase: 'abrechnen', dealer: [1, 13] }));
  assert.deepEqual(r.z.spieler.map(s => s.chips), [90, 90]);
});

test('Dealer steht auf weicher 17 und zieht bis mindestens 17', () => {
  let r = Q.abrechnen(tisch([[10, 8]], { phase: 'abrechnen', dealer: [1, 6], schuh: [...fueller(40), 10] }));
  assert.equal(r.z.dealer.hand.length, 2);
  assert.equal(r.z.spieler[0].chips, 110);
  r = Q.abrechnen(tisch([[10, 7]], { phase: 'abrechnen', dealer: [10, 2], schuh: [...fueller(40), 5] }));
  assert.equal(Q.wert(r.z.dealer.hand).summe, 17);
  assert.equal(r.z.spieler[0].chips, 100, 'Gleichstand: Einsatz zurück');
});

test('Fester Betrag', () => {
  const r = Q.sabotage(tisch([[10, 9], [10, 3]], { einsatz: [25, 5], regeln: { beute: 'fest' } }), [null, 0]);
  assert.equal(r.z.spieler[0].status, 'bust');
  assert.equal(r.z.spieler[1].chips, 105);
});

test('Variante frei: die gewählte Karte wird geschossen', () => {
  let r = Q.sabotage(tisch([[10, 9], [10, 3]], { regeln: { schuss: 'frei' } }), [null, 0], [null, 0]);
  assert.equal(r.z.spieler[0].status, 'bust');
  assert.deepEqual(r.z.spieler[1].hand.map(c => c.r), [3]);
  r = Q.sabotage(tisch([[10, 9], [10, 3]], { regeln: { schuss: 'frei' } }), [null, 0], [null, 7]);
  assert.deepEqual(r.z.spieler[1].hand.map(c => c.r), [10], 'ungültige Wahl: niedrigste');
  r = Q.sabotage(tisch([[10, 9], [10, 3]]), [null, 0], [null, 0]);
  assert.deepEqual(r.z.spieler[1].hand.map(c => c.r), [10], 'Grundregel: immer die niedrigste');
});

test('Spielende nach 10 Runden', () => {
  assert.equal(Q.abrechnen(tisch([[10, 8], [10, 8]], { phase: 'abrechnen', runde: 9 })).z.phase, 'einsatz');
  const r = Q.abrechnen(tisch([[10, 8], [10, 8]], { phase: 'abrechnen', runde: 10 }));
  assert.equal(r.z.phase, 'ende');
  assert.ok(r.ereignisse.some(e => e.t === 'ende'));
  assert.equal(Q.abrechnen(tisch([[10, 8], [10, 8]], { phase: 'abrechnen', runde: 10, regeln: { ende: 'bisEiner' } })).z.phase, 'einsatz');
});

test('Spielende, wenn nur ein Spieler Chips hat', () => {
  const z = tisch([[10, 10, 5], [10, 8]], { phase: 'abrechnen', runde: 3, status: ['bust', 'steht'], chips: [0, 50] });
  const r = Q.abrechnen(z);
  assert.equal(r.z.phase, 'ende');
  assert.deepEqual(Q.sieger(r.z), [1]);
});

test('Gleichstand ergibt mehrere Sieger', () => {
  const z = tisch([[10, 8], [10, 8], [10, 8]], { chips: [100, 100, 50] });
  assert.deepEqual(Q.sieger(z), [0, 1]);
});

test('Schuss-Ereignis nennt den Stand des Ziels vor dem Schuss', () => {
  const r = Q.sabotage(tisch([[10, 8], [7, 5, 6], [13, 7]], { einsatz: [20, 10, 15], dealer: [9, 8] }), [null, 0, 1]);
  const s = r.ereignisse.filter(e => e.t === 'schuss');
  assert.deepEqual(s.map(e => [e.von, e.an, e.zielVorher]), [[1, 0, 18], [2, 1, 18]]);
});

test('Einfacher Bot schießt nur, wenn er trifft – auf den höchsten Einsatz', () => {
  let s = Q.sicht(tisch([[10, 3], [10, 9], [10, 9]], { einsatz: [10, 20, 25] }));
  assert.equal(Q.BOTS.einfach.ziel(s, 0), 2);
  assert.equal(Q.trifft(s, 0, 1), true);
  s = Q.sicht(tisch([[10, 2], [10, 5], [10, 6]]));
  assert.equal(Q.BOTS.einfach.ziel(s, 0), null);
  assert.equal(Q.trifft(s, 0, 1), false);
});

test('Nie-Schießer passt immer, Geizhals setzt 5', () => {
  const s = Q.sicht(tisch([[10, 3], [10, 9]]));
  assert.equal(Q.BOTS.nie.ziel(s, 0), null);
  assert.equal(Q.BOTS.geiz.ziel(s, 0), 1);
  const z = Q.neuesSpiel({ spieler: [{ name: 'A', bot: 'geiz' }, { name: 'B', bot: 'einfach' }], seed: 5 });
  assert.equal(Q.BOTS.geiz.einsatz(Q.sicht(z), 0), 5);
});

test('Immer-Schießer zielt auf die höchste Summe', () => {
  const s = Q.sicht(tisch([[10, 2], [10, 5], [10, 8]]));
  assert.equal(Q.BOTS.immer.ziel(s, 0), 2);
});

test('Variante frei: Bots wählen die kleinste Karte, die noch trifft', () => {
  let s = Q.sicht(tisch([[10, 9], [10, 3]], { regeln: { schuss: 'frei' } }));
  assert.equal(Q.BOTS.einfach.karte(s, 1, 0), 1);
  s = Q.sicht(tisch([[10, 5], [10, 3]], { regeln: { schuss: 'frei' } }));
  assert.equal(Q.BOTS.einfach.ziel(s, 1), 0);
  assert.equal(Q.BOTS.einfach.karte(s, 1, 0), 0);
});

test('Alle Bot-Entscheidungen sind gültig', () => {
  const namen = ['einfach', 'schwer', 'nie', 'immer', 'geiz'];
  for (let n = 0; n < 200; n++) {
    const anzahl = 2 + (n % 3);
    const z = Q.neuesSpiel({ spieler: Array.from({ length: anzahl }, (_, i) => ({ name: 'B' + i, bot: namen[(n + i) % 5] })), seed: 1000 + n });
    const runden = [];
    const r = Q.partie(z, zz => runden.push(zz.runde));
    assert.equal(r.z.phase, 'ende');
    assert.ok(r.z.runde <= 10);
    assert.deepEqual(runden, Array.from({ length: r.z.runde }, (_, i) => i + 1));
    assert.ok(r.z.spieler.every(s => Number.isInteger(s.chips) && s.chips >= 0));
    for (const e of r.ereignisse) if (e.t === 'einsatz') assert.ok(Number.isInteger(e.betrag) && e.betrag >= 1 && e.betrag <= 25);
  }
});

test('Gleiche Startwerte, gleiche Partie', () => {
  const neu = () => Q.neuesSpiel({ spieler: [{ name: 'A', bot: 'schwer' }, { name: 'B', bot: 'einfach' }, { name: 'C', bot: 'schwer' }], seed: 42 });
  assert.deepEqual(Q.partie(neu()).z.spieler.map(s => s.chips), Q.partie(neu()).z.spieler.map(s => s.chips));
});

test('Partie meldet jeden Schritt mit dem Zustand davor', () => {
  const z = Q.neuesSpiel({ spieler: [{ name: 'A', bot: 'einfach' }, { name: 'B', bot: 'einfach' }], seed: 9 });
  const phasen = [];
  Q.partie(z, null, (vorher, r) => { phasen.push(vorher.phase); assert.ok(Array.isArray(r.ereignisse)); });
  assert.equal(phasen[0], 'einsatz');
  assert.equal(phasen.filter(p => p === 'abrechnen').length, 10);
  assert.ok(phasen.includes('sabotage'));
});

test('Sicht verrät den Zufallszustand nicht (sonst ließe sich die Dealerkarte zurückrechnen)', () => {
  const { z } = Q.setzen(Q.neuesSpiel({ spieler: [{ name: 'A' }, { name: 'B' }], seed: 12345 }), [10, 10]);
  assert.equal(Q.sicht(z).rng, undefined);
  assert.equal(typeof z.rng, 'number');
});
