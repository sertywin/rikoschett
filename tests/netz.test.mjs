// netz.js ohne Browser und ohne Internet: PeerJS wird nachgebaut, die Uhr ist künstlich.
// Aufruf: node --test tests/netz.test.mjs (läuft auch in node tests/alle.mjs mit)
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';

const QUELLE = readFileSync(new URL('../netz.js', import.meta.url), 'utf8');

// Kleiner Ereignis-Sender wie bei PeerJS (on/once/emit)
class Sender {
  constructor() { this.h = {}; }
  on(e, f) { (this.h[e] = this.h[e] || []).push(f); }
  once(e, f) { const g = (...a) => { this.h[e] = this.h[e].filter(x => x !== g); f(...a); }; this.on(e, g); }
  emit(e, ...a) { (this.h[e] || []).slice().forEach(f => f(...a)); }
}
class Leitung extends Sender {
  constructor(peer) { super(); this.peer = peer; this.gesendet = []; this.zu = false; this.open = false; }
  send(m) { if (this.zu) throw new Error('zu'); this.gesendet.push(JSON.parse(JSON.stringify(m))); }   // wie PeerJS: serialisiert
  close() { if (!this.zu) { this.zu = true; this.emit('close'); } }
}
function welt(hostname = 'localhost') {
  const peers = [];
  class Peer extends Sender {
    constructor(id, opt) { super(); this.id = typeof id === 'string' ? id : null; this.zerstoert = false; this.leitungen = []; peers.push(this); }
    connect(id) { const c = new Leitung(this); c.ziel = id; this.leitungen.push(c); return c; }
    destroy() { this.zerstoert = true; }
  }
  const window = {};
  const ctx = vm.createContext({ window, Peer, crypto: webcrypto, location: { hostname, href: 'http://' + hostname + '/rikoschett/spiel.html' },
    URL, navigator: {}, Promise, setTimeout, clearTimeout, Uint32Array, Array, String });
  vm.runInContext(QUELLE, ctx);
  return { Netz: window.Netz, peers };
}

test('Code: 5 Zeichen ohne verwechselbare', () => {
  const { Netz } = welt();
  for (let i = 0; i < 200; i++) {
    const c = Netz.code();
    assert.match(c, /^[A-HJ-NP-Z2-9]{5}$/);
    assert.ok(Netz.gueltig(c));
  }
});

test('Code säubern und prüfen', () => {
  const { Netz } = welt();
  assert.equal(Netz.sauber(' ab-c d1234 '), 'ABCD1');
  assert.equal(Netz.sauber(null), '');
  assert.ok(!Netz.gueltig('ABCD'));
  assert.ok(!Netz.gueltig('abcde'));
  assert.ok(!Netz.gueltig(undefined));
});

test('Einladungslink: lokal die veröffentlichte Seite, online relativ', () => {
  assert.equal(welt('localhost').Netz.link('groessen.html', 'ABCDE', false), 'https://sertywin.github.io/rikoschett/groessen.html?join=ABCDE');
  assert.equal(welt('localhost').Netz.link('q.html', 'ABCDE', true), 'https://sertywin.github.io/rikoschett/q.html?join=ABCDE&demo');
  assert.equal(welt('sertywin.github.io').Netz.link('q.html', 'ABCDE', false), 'http://sertywin.github.io/rikoschett/q.html?join=ABCDE');
});

test('anAlle: Gastgeber an alle Gäste, Gast nur verbunden an den Gastgeber', () => {
  const { Netz } = welt();
  const a = new Leitung(), b = new Leitung();
  Netz.anAlle({ role: 'host', guests: new Map([[1, a], [2, b]]) }, { t: 'x' });
  assert.deepEqual([a.gesendet, b.gesendet], [[{ t: 'x' }], [{ t: 'x' }]]);
  const c = new Leitung();
  Netz.anAlle({ role: 'guest', conn: c, connected: false }, { t: 'y' });
  assert.equal(c.gesendet.length, 0);
  Netz.anAlle({ role: 'guest', conn: c, connected: true }, { t: 'y' });
  assert.deepEqual(c.gesendet, [{ t: 'y' }]);
  Netz.anAlle(null, { t: 'z' });   // keine Sitzung: nichts passiert
  c.close(); Netz.senden(c, { t: 'nach dem Schließen' });   // wirft nicht
});

test('abbauen schließt Leitungen und zerstört den Peer', () => {
  const { Netz } = welt();
  const a = new Leitung(), b = new Leitung(), peer = { destroy() { this.weg = true; } };
  Netz.abbauen({ guests: new Map([[1, a]]), conn: b, peer });
  assert.ok(a.zu && b.zu && peer.weg);
  Netz.abbauen(null);
});

function gastgeber(Netz, peers, ueber = {}) {
  const log = [];
  let aktuell = true, voll = false;
  const o = Object.assign({
    id: 'spiel-ABCDE', aktuell: () => aktuell, voll: () => voll,
    offen: () => log.push('offen'), daten: (c, m) => log.push(['daten', m]), weg: c => log.push('weg'), fehler: e => log.push(['fehler', e.type])
  }, ueber);
  const peer = Netz.gastgeben(o);
  return { peer, log, setAktuell: v => { aktuell = v; }, setVoll: v => { voll = v; } };
}

test('Gastgeber: grüßt neue Leitung, gibt Daten und Weggehen weiter', () => {
  const { Netz, peers } = welt();
  const g = gastgeber(Netz, peers);
  assert.equal(g.peer.id, 'spiel-ABCDE');
  g.peer.emit('open');
  const c = new Leitung();
  g.peer.emit('connection', c);
  c.emit('open');
  assert.deepEqual(c.gesendet, [{ t: 'hello' }]);
  c.emit('data', { t: 'hi' });
  c.close();
  assert.deepEqual(g.log, ['offen', ['daten', { t: 'hi' }], 'weg']);
});

test('Gastgeber: volles Spiel schickt „full“ und schließt nach 500 ms', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { Netz, peers } = welt();
    const g = gastgeber(Netz, peers);
    g.setVoll(true);
    const c = new Leitung();
    g.peer.emit('connection', c);
    c.emit('open');
    assert.deepEqual(c.gesendet, [{ t: 'full' }]);
    assert.equal(c.zu, false);
    mock.timers.tick(500);
    assert.equal(c.zu, true);
  } finally { mock.timers.reset(); }
});

test('Gastgeber: alte Sitzung nimmt nichts mehr an und meldet nichts', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { Netz, peers } = welt();
    const g = gastgeber(Netz, peers);
    g.setAktuell(false);
    g.peer.emit('open'); g.peer.emit('error', { type: 'network' });
    const c = new Leitung();
    g.peer.emit('connection', c);
    c.emit('open'); c.emit('data', { t: 'hi' });
    assert.deepEqual(c.gesendet, []);
    mock.timers.tick(500);
    assert.equal(c.zu, true);
    assert.deepEqual(g.log, []);
  } finally { mock.timers.reset(); }
});

test('Gastgeber: Fehler gehen an die Seite', () => {
  const { Netz, peers } = welt();
  const g = gastgeber(Netz, peers);
  g.peer.emit('error', { type: 'unavailable-id' });
  assert.deepEqual(g.log, [['fehler', 'unavailable-id']]);
});

function gast(Netz, ueber = {}) {
  const log = [];
  const st = { aktuell: true, verbunden: false, conn: null };
  const o = Object.assign({
    id: 'spiel-ABCDE', code: 'ABCDE', geduldig: false, aktuell: () => st.aktuell, verbunden: () => st.verbunden,
    leitung: c => { st.conn = c; log.push('leitung'); }, daten: m => log.push(['daten', m]), offen: c => log.push('offen'), scheitern: t => log.push(['scheitern', t])
  }, ueber);
  const peer = Netz.beitreten(o);
  return { peer, log, st };
}

test('Gast: hört schon vor „open“ mit und meldet die offene Leitung', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { Netz } = welt();
    const g = gast(Netz);
    g.peer.emit('open');
    assert.equal(g.st.conn.ziel, 'spiel-ABCDE');
    g.st.conn.emit('data', { t: 'hello' });      // Gruß kommt vor unserem „open“
    g.st.conn.emit('open');
    g.st.verbunden = true;
    mock.timers.tick(20000);                       // verbunden: keine Zeitüberschreitung
    assert.deepEqual(g.log, ['leitung', ['daten', { t: 'hello' }], 'offen']);
  } finally { mock.timers.reset(); }
});

test('Gast: ohne Leitung nach 15 s (per Link nach 8 s) „Keine Verbindung“', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { Netz } = welt();
    const g = gast(Netz);
    mock.timers.tick(14999); assert.deepEqual(g.log, []);
    mock.timers.tick(1);
    assert.deepEqual(g.log, [['scheitern', 'Keine Verbindung. Stimmt der Code? Ist das Spiel noch offen?']]);
    const h = gast(Netz, { geduldig: true });
    mock.timers.tick(8000);
    assert.equal(h.log.length, 1);
  } finally { mock.timers.reset(); }
});

test('Gast: offen, aber kein Gruß nach 15 s „Keine Antwort“', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { Netz } = welt();
    const g = gast(Netz);
    g.peer.emit('open'); g.st.conn.emit('open');
    mock.timers.tick(15000);
    assert.deepEqual(g.log.at(-1), ['scheitern', 'Keine Antwort vom Spiel. Bitte nochmal versuchen.']);
    assert.equal(g.log.filter(x => x[0] === 'scheitern').length, 1);   // „Keine Verbindung“ kam nicht, die Leitung war offen
  } finally { mock.timers.reset(); }
});

test('Gast: unbekannter Code und andere Fehler', () => {
  const { Netz } = welt();
  const g = gast(Netz);
  g.peer.emit('error', { type: 'peer-unavailable' });
  g.peer.emit('error', { type: 'network' });
  assert.deepEqual(g.log, [['scheitern', 'Kein Spiel mit dem Code ABCDE gefunden.'], ['scheitern', 'Verbindungsfehler (network).']]);
});

test('Gast: alte Sitzung baut keine Leitung mehr auf', () => {
  const { Netz } = welt();
  const g = gast(Netz);
  g.st.aktuell = false;
  g.peer.emit('open');
  assert.equal(g.st.conn, null);
  assert.equal(g.peer.leitungen.length, 0);
});
