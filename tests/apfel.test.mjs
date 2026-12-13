// Apfel (apfel/apfel.js, apfel/apfel.css): Profilfarben, Systemfarben und die Pflichtteile des Stils.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const P = join(dirname(fileURLToPath(import.meta.url)), '..');
const lies = f => readFileSync(join(P, f), 'utf8');

// Mini-Browser: nur so viel, wie apfel.js beim Laden anfasst
const root = { classList: { _s: new Set(), add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); } }, getAttribute: () => 'light' };
const ctx = { document: { documentElement: root }, Plan: { krakel: null, hand: null } };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(lies('apfel/apfel.js'), ctx);
vm.runInContext(lies('tests/farben.js'), ctx);
vm.runInContext(lies('profil.js').replace(/^\(function \(\) \{/, '(function () { var localStorage = null, sessionStorage = null;'), ctx);
const A = ctx.Apfel;

const HELL = { blau: '#007AFF', rot: '#FF3B30', gruen: '#248A3D', orange: '#E07800', lila: '#AF52DE', pink: '#FF2D55', gelb: '#A88300', braun: '#A2845E' };
const DUNKEL = { blau: '#0A84FF', rot: '#FF453A', gruen: '#30D158', orange: '#FF9F0A', lila: '#BF5AF2', pink: '#FF375F', gelb: '#FFD60A', braun: '#AC8E68' };

test('Apfel: setzt html.apfel und ersetzt Krakel-Schrift und Ränder von Hand', () => {
  assert.ok(root.classList.contains('apfel'));
  assert.equal(ctx.Plan.krakel('Max <3'), '<span class="a-moment">Max &lt;3</span>');
  assert.equal(typeof ctx.Plan.hand, 'function');
});

test('Apfel: Profilfarben exakt, für jeden Profilschlüssel', () => {
  assert.deepEqual({ ...A.TOENE.light }, HELL);
  assert.deepEqual({ ...A.TOENE.dark }, DUNKEL);
  assert.deepEqual([...A.REIHE].sort(), [...ctx.Profil.FARBEN].sort());
  assert.deepEqual([...A.REIHE.slice(0, 4)], ['blau', 'rot', 'gruen', 'lila']);
});

test('Apfel: Profilfarben lesbar und unterscheidbar', () => {
  const bg = { light: ['#FFFFFF', '#F2F2F7'], dark: ['#1C1C1E', '#2C2C2E'] };
  for (const th of ['light', 'dark']) {
    const t = A.TOENE[th], ks = Object.keys(t);
    for (const k of ks) for (const b of bg[th]) assert.ok(ctx.kontrast(t[k], b) >= 2.2, `${th} ${k} zu blass auf ${b}`);
    for (const a of ks) for (const b of ks) if (a < b) assert.ok(ctx.abstand(t[a], t[b]) >= 19, `${th} ${a}/${b} zu ähnlich`);
  }
});

test('Apfel: Systemfarben wie iOS', () => {
  const L = A.FARBEN.light, D = A.FARBEN.dark;
  assert.equal(L.blau, '#007AFF'); assert.equal(D.blau, '#0A84FF');
  assert.equal(L.bg, '#F2F2F7'); assert.equal(D.bg, '#1C1C1E');
  assert.equal(L.flaeche, '#FFFFFF'); assert.equal(D.flaeche, '#2C2C2E');
  assert.equal(L.label2, 'rgba(60,60,67,0.6)'); assert.equal(D.label2, 'rgba(235,235,245,0.6)');
  const felder = ['bg', 'flaeche', 'flaeche3', 'label', 'label2', 'label3', 'trenner', 'fuell', 'fuell2', 'fuell3', 'blau', 'rot', 'gruen', 'orange',
    'gelb', 'tuerkis', 'lila', 'indigo', 'pink', 'braun', 'grau', 'grau2', 'grau3', 'grau4', 'grau5', 'grau6', 'glas', 'glasKante', 'glasRand', 'schatten'];
  for (const f of felder) { assert.ok(L[f], 'hell fehlt ' + f); assert.ok(D[f], 'dunkel fehlt ' + f); }
  assert.equal(A.farben(), A.FARBEN.light);
  assert.match(A.SCHRIFT, /^-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter"/);
  assert.equal(typeof A.glas, 'function');
});

test('Apfel: CSS mit Glas, Rückfall ohne Glas und ohne Bewegung, ohne Rummel-Schriften', () => {
  const css = lies('apfel/apfel.css');
  for (const s of ['backdrop-filter', 'prefers-reduced-transparency', '@supports not', 'prefers-reduced-motion', '--a-blau:#007AFF', '--a-blau:#0A84FF'])
    assert.ok(css.includes(s), 'fehlt: ' + s);
  assert.ok(!/Mali|Caveat|Permanent Marker/.test(css), 'alte Schriften im CSS');
  assert.ok(!/r-schild|r-birne|r-holz/.test(css), 'Rummel-Reste im CSS');
  const sc = lies('schriften/schriften.css');
  assert.match(sc, /font-family:\s*'Inter'/);
});

// Weiche (apfel/weiche.js): mit Demo die Apfel-Fassung einer Seite, ohne Demo die alte Rummel-Seite
function weiche(pfad, suche, flagge) {
  const speicher = new Map(flagge == null ? [] : [['spiele-demo', flagge]]);
  const ziel = [];
  const c = {
    location: { pathname: pfad, search: suche, hash: '#x', replace: u => ziel.push(u) },
    sessionStorage: { getItem: k => (speicher.has(k) ? speicher.get(k) : null), setItem: (k, v) => speicher.set(k, String(v)) },
    URLSearchParams
  };
  c.window = c;
  vm.createContext(c);
  vm.runInContext(lies('apfel/weiche.js'), c);
  return { ziel: ziel[0] || null, flagge: speicher.get('spiele-demo') ?? null, Weiche: c.Weiche };
}

test('Weiche: ohne Demo bleibt die Rummel-Seite', () => {
  assert.equal(weiche('/rikoschett/spiele.html', '', null).ziel, null);
  assert.equal(weiche('/rikoschett/index.html', '?join=AB', '0').ziel, null);
});
test('Weiche: mit ?demo oder eingeschalteter Demo zur Apfel-Fassung, Adresse bleibt erhalten', () => {
  const a = weiche('/rikoschett/spiele.html', '?demo&lobby=ABCDE', null);
  assert.equal(a.ziel, 'spiele-apfel.html?demo&lobby=ABCDE#x');
  assert.equal(a.flagge, '1', '?demo gilt danach im ganzen Tab');
  assert.equal(weiche('/rikoschett/index.html', '?join=AB', '1').ziel, 'rikoschett-apfel.html?join=AB#x');
  assert.equal(weiche('/rikoschett/', '', '1').ziel, 'rikoschett-apfel.html#x', 'Ordner = Rikoschett');
  for (const s of ['groessen', 'hakenschlag', 'querschlaeger', 'rauswurf'])
    assert.equal(weiche(`/rikoschett/${s}.html`, '', '1').ziel, `${s}-apfel.html#x`);
});
test('Weiche: Apfel-Fassung bleibt, außer die Demo wurde ausgeschaltet', () => {
  const a = weiche('/rikoschett/groessen-apfel.html', '', null);
  assert.equal(a.ziel, null); assert.equal(a.flagge, '1', 'Apfel direkt geöffnet schaltet die Demo ein');
  assert.equal(weiche('/rikoschett/groessen-apfel.html', '', '1').ziel, null);
  assert.equal(weiche('/rikoschett/groessen-apfel.html', '?host=AB', '0').ziel, 'groessen.html?host=AB#x');
  assert.equal(weiche('/rikoschett/rikoschett-apfel.html', '', '0').ziel, 'index.html#x');
  assert.equal(weiche('/rikoschett/groessen-apfel.html', '?demo', '0').ziel, null, '?demo schlägt die gemerkte Wahl');
});
test('Weiche: unbekannte Seiten bleiben unberührt, pruefen() entscheidet neu', () => {
  assert.equal(weiche('/formklau/index2.html', '?demo', null).ziel, null);
  const w = weiche('/rikoschett/spiele.html', '', null);
  assert.equal(typeof w.Weiche.pruefen, 'function');
});

test('Figuren: eine pro Profilfarbe, in der Farbe des Themas, eigene Form, scharf in jeder Größe', () => {
  const formen = new Set();
  for (const k of A.REIHE) {
    const s = A.figur(k, 44);
    assert.match(s, /^<svg [^>]*viewBox="0 0 100 100"[^>]*width="44"[^>]*height="44"/, k + ': kein SVG in 44 px');
    assert.ok(s.includes(A.FARBEN.light[k]), k + ': Grundfarbe (kräftige Apple-Farbe) fehlt');
    assert.ok(/role="img"/.test(s) && /aria-label="[^"]+"/.test(s), k + ': kein Name für Vorleseprogramme');
    formen.add(A.FIGUREN[k].form);
  }
  assert.equal(formen.size, 8, 'jede Farbe braucht eine eigene Form');
  const a = A.figur('blau', 44), b = A.figur('blau', 44);
  const ids = t => [...t.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids(a).length && ids(a).every(i => !ids(b).includes(i)), 'Verläufe brauchen eindeutige ids');
  assert.ok(A.figur('rot', 60).includes('filter'), 'große Figuren leuchten');
  assert.ok(!A.figur('rot', 16).includes('filter'), 'winzige Figuren ohne Schein');
  assert.ok(A.figur('gibtsnicht', 30).includes(A.FARBEN.light.blau), 'unbekannte Farbe fällt auf Blau zurück');
});
