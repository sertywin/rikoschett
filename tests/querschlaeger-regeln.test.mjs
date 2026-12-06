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
