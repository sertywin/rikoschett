// Regeltests für Kurvenkratzer (reiner Regelkern, ohne Browser)
// Aufruf: node --test tests/kurvenkratzer-regeln.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../kurvenkratzer-regeln.js';
const K = globalThis.Kurvenkratzer;

// Teststrecke 'test': Ring außen 0..30 × 0..20, Insel 8..22 × 8..12; Ziel bei x = 15 unten, vorwärts nach rechts.
// Autos von Hand setzen: [{ p, v, tor, aussetzen }]
function lage(autos) {
  const z = K.neuesRennen({ strecke: 'test', spieler: autos.map((_, i) => ({ name: 'A' + i })), seed: 1 });
  autos.forEach((a, i) => Object.assign(z.autos[i], { p: a.p, v: a.v || [0, 0], tor: a.tor || 0, aussetzen: a.aussetzen || 0, spur: [a.p] }));
  return z;
}
const rollen = z => z.autos.map(() => [0, 0]);

test('Neun Punkte aus Schwung', () => {
  const z = lage([{ p: [5, 15], v: [2, 1] }, { p: [3, 13] }]);
  const m = K.moeglichePunkte(z, 0);
  assert.equal(m.length, 9);
  assert.deepEqual(m[4], [7, 16]);
  assert.deepEqual(m[0], [6, 15]);
  assert.deepEqual(m[8], [8, 17]);
});

test('Bresenham', () => {
  assert.deepEqual(K.linienPunkte([0, 0], [6, 2]), [[0, 0], [1, 0], [2, 1], [3, 1], [4, 1], [5, 2], [6, 2]]);
  assert.deepEqual(K.linienPunkte([10, 13], [12, 7]), [[10, 13], [10, 12], [11, 11], [11, 10], [11, 9], [12, 8], [12, 7]]);
});

test('aufBahn', () => {
  const st = K.strecke('test');
  assert.equal(K.aufBahn(st, [5, 15]), true);
  assert.equal(K.aufBahn(st, [15, 10]), false, 'Insel');
  assert.equal(K.aufBahn(st, [30, 10]), false, 'auf der Außenkante');
  assert.equal(K.aufBahn(st, [10, 12]), false, 'auf der Inselkante');
  assert.equal(K.aufBahn(st, [31, 10]), false, 'draußen');
});

test('Krach: Ziel außerhalb – letzter sicherer Punkt, Schwung null, ein Zug aussetzen', () => {
  const z = lage([{ p: [26, 17], v: [4, 0] }, { p: [3, 13] }]);
  let r = K.zug(z, [[1, 1], [0, 0]]);
  assert.deepEqual(r.z.autos[0].p, [29, 18]);
  assert.deepEqual(r.z.autos[0].v, [0, 0]);
  assert.equal(r.z.autos[0].aussetzen, 1);
  assert.ok(r.ereignisse.some(e => e.t === 'krach' && e.a === 0));
  assert.deepEqual(K.moeglichePunkte(r.z, 0), [], 'setzt aus');
  r = K.zug(r.z, [[1, 1], [0, 0]]);
  assert.deepEqual(r.z.autos[0].p, [29, 18], 'bleibt stehen');
  assert.equal(K.moeglichePunkte(r.z, 0).length, 9, 'danach wieder dran');
});

test('Krach: Ziel auf der Bande', () => {
  const r = K.zug(lage([{ p: [26, 17], v: [4, 0] }, { p: [3, 13] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.autos[0].p, [29, 17]);
  assert.equal(r.z.autos[0].aussetzen, 1);
});

test('Krach: Fahrstrecke schneidet die Insel', () => {
  const r = K.zug(lage([{ p: [10, 13], v: [2, -6] }, { p: [3, 13] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.autos[0].p, [10, 13], 'erster Punkt danach liegt schon auf der Inselkante');
  assert.equal(r.z.autos[0].aussetzen, 1);
});

test('Ungültige Wahl zählt als Weiterrollen', () => {
  const r = K.zug(lage([{ p: [5, 15], v: [1, 0] }, { p: [3, 13] }]), [[5, 5], 'x']);
  assert.deepEqual(r.z.autos[0].p, [6, 15]);
});

test('Rempeln zu zweit: das schnellere bleibt, das andere fliegt ein Kästchen und behält Schwung', () => {
  const r = K.zug(lage([{ p: [10, 15], v: [3, 0] }, { p: [12, 15], v: [1, 0] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.autos[0].p, [13, 15]);
  assert.deepEqual(r.z.autos[1].p, [14, 15]);
  assert.deepEqual(r.z.autos[1].v, [1, 0]);
  assert.ok(r.ereignisse.some(e => e.t === 'rempel' && e.a === 1 && e.durch === 0));
});

test('Rempeln zu dritt', () => {
  const r = K.zug(lage([{ p: [10, 15], v: [3, 0] }, { p: [12, 15], v: [1, 0] }, { p: [13, 13], v: [0, 2] }]), [[0, 0], [0, 0], [0, 0]]);
  assert.deepEqual(r.z.autos.map(a => a.p), [[13, 15], [14, 15], [14, 15]]);
});

test('Schubsen in die Bande ist ein Krach', () => {
  const r = K.zug(lage([{ p: [25, 17], v: [3, 2] }, { p: [27, 19], v: [1, 0] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.autos[1].p, [28, 19]);
  assert.deepEqual(r.z.autos[1].v, [0, 0]);
  assert.equal(r.z.autos[1].aussetzen, 1);
});

test('Kein Kettenschubsen', () => {
  const r = K.zug(lage([{ p: [10, 15], v: [3, 0] }, { p: [12, 15], v: [1, 0] }, { p: [14, 15], v: [0, 0], aussetzen: 1 }]), [[0, 0], [0, 0], [0, 0]]);
  assert.deepEqual(r.z.autos[1].p, [14, 15], 'teilt sich den Punkt');
  assert.deepEqual(r.z.autos[2].p, [14, 15], 'wird nicht weitergeschubst');
});

test('Aussetzendes Auto wird geschubst', () => {
  const r = K.zug(lage([{ p: [10, 15], v: [3, 0] }, { p: [13, 15], v: [0, 0], aussetzen: 1 }]), [[0, 0], [1, 1]]);
  assert.deepEqual(r.z.autos[1].p, [14, 15]);
  assert.deepEqual(r.z.autos[1].v, [0, 0]);
  assert.equal(r.z.autos[1].aussetzen, 0, 'hat diesen Zug ausgesetzt, ist danach wieder dran');
});

test('Ziel: nur vorwärts und nach allen Toren', () => {
  let r = K.zug(lage([{ p: [13, 15], v: [3, 0], tor: 3 }, { p: [3, 13] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.sieger, [0]);
  assert.equal(r.z.phase, 'ende');
  r = K.zug(lage([{ p: [17, 15], v: [-3, 0], tor: 3 }, { p: [3, 13] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.sieger, [], 'rückwärts');
  r = K.zug(lage([{ p: [13, 15], v: [3, 0], tor: 2 }, { p: [3, 13] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.sieger, [], 'ein Tor fehlt');
  r = K.zug(lage([{ p: [12, 17], v: [3, 0], tor: 3 }, { p: [3, 13] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.sieger, [], 'genau auf der Linie ist noch nicht drüber');
});

test('Tore zählen in Reihenfolge', () => {
  const r = K.zug(lage([{ p: [26, 13], v: [0, -4], tor: 0 }, { p: [3, 13] }]), [[0, 0], [0, 0]]);
  assert.equal(r.z.autos[0].tor, 1);
  assert.ok(r.ereignisse.some(e => e.t === 'tor' && e.a === 0 && e.k === 0));
});

test('Ziel: Krach hinter der Linie zählt', () => {
  const r = K.zug(lage([{ p: [13, 17], v: [4, 4], tor: 3 }, { p: [3, 13] }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.sieger, [0]);
  assert.deepEqual(r.z.autos[0].p, [15, 19]);
});

test('Ziel: Gleichstand nach Weite, sonst mehrere Sieger', () => {
  let r = K.zug(lage([{ p: [13, 14], v: [4, 0], tor: 3 }, { p: [13, 16], v: [3, 0], tor: 3 }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.sieger, [0]);
  r = K.zug(lage([{ p: [13, 14], v: [4, 0], tor: 3 }, { p: [13, 16], v: [4, 0], tor: 3 }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.sieger, [0, 1]);
});

test('Ziel vor dem Rempeln: Rempeln nimmt keinen Sieg und schafft keinen', () => {
  let r = K.zug(lage([{ p: [13, 15], v: [3, 0], tor: 3 }, { p: [20, 15], v: [-4, 0], tor: 3 }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.sieger, [0], 'zurückgeschubst, gewinnt trotzdem');
  assert.deepEqual(r.z.autos[0].p, [15, 15]);
  r = K.zug(lage([{ p: [15, 17], v: [0, 0], tor: 3 }, { p: [12, 17], v: [3, 0], tor: 0 }]), [[0, 0], [0, 0]]);
  assert.deepEqual(r.z.autos[0].p, [16, 17], 'über die Linie geschubst');
  assert.deepEqual(r.z.sieger, [], 'Schubsen zählt nicht als Durchgang');
});

test('Startplätze: gleicher Startwert, gleiche Plätze; Eingabe bleibt; JSON-tauglich', () => {
  const neu = s => K.neuesRennen({ strecke: 'test', spieler: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], seed: s });
  const a = neu(7), b = neu(7);
  assert.deepEqual(a, b);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.equal(new Set(a.autos.map(x => x.platz)).size, 3);
  a.autos.forEach(x => assert.deepEqual(x.p, K.strecke('test').start[x.platz]));
  const vorher = JSON.stringify(a);
  K.zug(a, rollen(a));
  assert.equal(JSON.stringify(a), vorher);
  assert.equal(K.sicht(a).rng, undefined);
});

test('Platzierung: Sieger zuerst, dann nach Fortschritt', () => {
  const z = lage([{ p: [5, 15], tor: 0 }, { p: [26, 5], tor: 1 }, { p: [13, 15], v: [3, 0], tor: 3 }]);
  const r = K.zug(z, rollen(z));
  assert.deepEqual(K.platzierung(r.z), [2, 1, 0]);
});
