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
