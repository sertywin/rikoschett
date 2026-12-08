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

// ---------- Strecken und Bots ----------
const IDS = ['oval', 'haarnadel', 'schikane', 'gerade', 'engstelle'];
// ein Auto auf festem Startplatz (Startplätze werden sonst ausgelost)
function alleinAuf(id, platz, bot = 'schwer') {
  const z = K.neuesRennen({ strecke: id, spieler: [{ name: 'B', bot }], seed: 1 });
  const st = K.strecke(id);
  Object.assign(z.autos[0], { p: st.start[platz].slice(), platz, spur: [st.start[platz].slice()] });
  return z;
}

test('Fünf Strecken mit Namen, Toren und vier Startplätzen auf der Bahn', () => {
  assert.deepEqual(IDS.map(id => K.strecke(id).name), ['Oval', 'Haarnadel', 'Schikane', 'Lange Gerade', 'Engstelle']);
  for (const id of IDS) {
    const st = K.strecke(id);
    assert.equal(st.start.length, 4, id);
    assert.ok(st.tore.length >= 2, id);
    st.start.forEach(p => assert.ok(K.aufBahn(st, p), id + ' Start ' + p));
  }
});

test('Jede Strecke ist vom schweren Bot in höchstens 45 Zügen schaffbar', () => {
  for (const id of IDS) {
    const r = K.rennen(alleinAuf(id, 0));
    assert.deepEqual(r.z.sieger, [0], id);
    assert.ok(r.zuege <= 45, id + ': ' + r.zuege + ' Züge');
  }
});

test('Startplätze fair: höchstens ein Zug Unterschied', () => {
  for (const id of IDS) {
    const zuege = [0, 1, 2, 3].map(pl => K.rennen(alleinAuf(id, pl)).zuege);
    assert.ok(Math.max(...zuege) - Math.min(...zuege) <= 1, id + ': ' + zuege.join(', '));
  }
});

test('Schwer schlägt einfach in mindestens 80 % der Rennen', () => {
  let siege = 0, n = 0;
  for (const id of IDS) for (let k = 0; k < 10; k++) {
    const spieler = k % 2 ? [{ name: 'S', bot: 'schwer' }, { name: 'E', bot: 'einfach' }] : [{ name: 'E', bot: 'einfach' }, { name: 'S', bot: 'schwer' }];
    const r = K.rennen(K.neuesRennen({ strecke: id, spieler, seed: 100 + k }));
    const s = k % 2 ? 0 : 1;
    if (r.z.sieger.includes(s) && r.z.sieger.length === 1) siege++;
    n++;
  }
  assert.ok(siege / n >= 0.8, siege + ' von ' + n);
});

test('Bots sind schnell', () => {
  const z = K.neuesRennen({ strecke: 'schikane', spieler: [{ name: 'A', bot: 'schwer' }, { name: 'B', bot: 'schwer' }, { name: 'C', bot: 'schwer' }, { name: 'D', bot: 'schwer' }], seed: 5 });
  let s = K.sicht(z), zeit = 0, n = 0;
  for (let k = 0; k < 50 && s.phase === 'wahl'; k++) {
    const t0 = performance.now();
    const w = s.autos.map((_, i) => (K.moeglichePunkte(s, i).length ? K.BOTS.schwer.waehle(s, i) : null));
    zeit += performance.now() - t0; n += 4;
    s = K.sicht(K.zug(Object.assign(K.sicht(s), { rng: 1 }), w).z);
  }
  assert.ok(zeit / n < 100, (zeit / n).toFixed(1) + ' ms');
});

test('Bot ohne krachfreien Punkt wählt trotzdem gültig', () => {
  const z = alleinAuf('oval', 0);
  Object.assign(z.autos[0], { p: [55, 20], v: [6, 0] });
  for (const art of ['einfach', 'schwer']) {
    const d = K.BOTS[art].waehle(K.sicht(z), 0);
    assert.ok(Array.isArray(d) && d.every(x => x === -1 || x === 0 || x === 1), art);
    K.zug(z, [d]);
  }
});

test('Bots bekommen nur die Sicht', () => {
  const z = K.neuesRennen({ strecke: 'oval', spieler: [{ name: 'A', bot: 'einfach' }, { name: 'B', bot: 'schwer' }], seed: 3 });
  const s = K.sicht(z);
  assert.equal(s.rng, undefined);
  assert.equal(K.BOTS.einfach.waehle(s, 0).length, 2);
  assert.equal(K.BOTS.schwer.waehle(s, 1).length, 2);
});

test('Einfacher Bot fährt vom Start vorwärts und kommt in höchstens 60 Zügen ins Ziel', () => {
  for (const id of IDS) {
    const st = K.strecke(id);
    const z = alleinAuf(id, 0, 'einfach');
    const d = K.BOTS.einfach.waehle(K.sicht(z), 0);
    assert.ok(d[0] * st.vorwaerts[0] + d[1] * st.vorwaerts[1] > 0, id + ': erster Zug ' + d + ' geht nicht vorwärts');
    for (const seed of [1, 2, 3]) {
      const r = K.rennen(K.neuesRennen({ strecke: id, spieler: [{ name: 'E', bot: 'einfach' }], seed }));
      assert.ok(r.zuege <= 60, id + ' Startwert ' + seed + ': ' + r.zuege + ' Züge');
    }
  }
});

test('Restentfernung wird vom Start aus vorwärts kleiner', () => {
  for (const id of IDS) {
    const st = K.strecke(id), p = st.start[0], vor = [p[0] + st.vorwaerts[0], p[1] + st.vorwaerts[1]];
    assert.ok(K.restBei(st, vor, 0) < K.restBei(st, p, 0), id);
  }
});
