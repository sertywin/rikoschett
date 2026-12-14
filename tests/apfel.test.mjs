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
const root = { classList: { _s: new Set(), add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); } }, getAttribute: () => 'light',
  style: { _p: {}, setProperty(k, v) { this._p[k] = v; }, getPropertyValue(k) { return this._p[k] || ''; } } };
const ctx = { document: { documentElement: root }, Plan: { krakel: null, hand: null } };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(lies('apfel/apfel.js'), ctx);
vm.runInContext(lies('tests/farben.js'), ctx);
vm.runInContext(lies('profil.js').replace(/^\(function \(\) \{/, '(function () { var localStorage = null, sessionStorage = null;'), ctx);
const A = ctx.Apfel;
const eq = (a, b, m) => assert.equal(a, b, m);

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

test('Apfel: Kontrast erhöhen, Bewegung reduzieren, kein Glas auf Glas', () => {
  const css = lies('apfel/apfel.css');
  // Kontrast erhöhen: Apple-Werte für den kräftigeren Akzent, in der Medienabfrage und als Testklasse
  assert.match(css, /@media \(prefers-contrast:more\)\{[^]*--a-blau:#0040DD[^]*--a-blau:#409CFF/);
  assert.ok(css.includes(':root:root.a-mehr-kontrast{--a-blau:#0040DD'));
  root.classList.add('a-mehr-kontrast');
  try {
    assert.equal(A.mehrKontrast(), true);
    assert.equal(A.farben().blau, '#0040DD');
    assert.equal(A.farben('dark').blau, '#409CFF');
    assert.equal(A.FARBEN.light.blau, '#007AFF', 'Grundfarben bleiben');
  } finally { root.classList._s.delete('a-mehr-kontrast'); }
  assert.equal(A.mehrKontrast(), false);
  assert.equal(typeof A.ruhig, 'function');
  assert.equal(A.ruhig(), false);
  // Los-Bereich ist nur Anordnung: kein eigenes Glas, Los und Zweitknöpfe sind je eigenes Glas
  const los = css.match(/:root:root \.a-los\{[^}]*\}/)[0];
  assert.match(los, /backdrop-filter:none/); assert.match(los, /background:none/);
  // im Sheet ist ein Glasknopf flach
  assert.match(css, /\.a-sheet \.a-knopf\.glas\{background:var\(--a-fuell3\);-webkit-backdrop-filter:none;backdrop-filter:none/);
  // Transparenz reduzieren nimmt auch Schein und Leuchtrand von Los und Zurück
  assert.match(css, /prefers-reduced-transparency:reduce\)\{\s*:root:root\{--a-glasknopf-ton/);
  // Controller: Fokusring immer sichtbar, auf Zeilen innen (Listen und Menüs schneiden außen ab)
  assert.ok(css.includes('html.a-controller-fokus :focus{outline:4px solid var(--a-fokus);outline-offset:2px}'));
  assert.ok(css.includes('html.a-controller-fokus .a-zeile:focus{outline-offset:-4px}'), 'Ring auf Zeilen nicht innen');
  // Glas wird beim Drücken größer, nicht kleiner
  assert.ok(css.includes('.a-zurueck:active{transform:scale(1.06)}'));
});

test('Apfel: räumliche Navigation findet den Nachbarn in der Richtung', () => {
  const R = (x, y, w, h) => ({ x, y, w, h });
  const A_ = A, P = R(0,0,100,40), B = R(120,0,100,40), C = R(0,60,100,40), D = R(120,60,100,40), L = [P,B,C,D];
  assert.equal(A_.naechstes(P, 'rechts', L), 1);
  assert.equal(A_.naechstes(P, 'runter', L), 2);
  assert.equal(A_.naechstes(D, 'links', L), 2);
  assert.equal(A_.naechstes(D, 'hoch', L), 1);
  assert.equal(A_.naechstes(P, 'links', L), -1);
  assert.equal(A_.naechstes(P, 'hoch', L), -1);
  // gleiche Zeile schlägt näheres, aber schräg liegendes Ziel
  assert.equal(A_.naechstes(P, 'rechts', [R(300,0,100,40), R(130,200,100,40)]), 0);
  // breites Element darunter wird gefunden, auch von rechts oben
  assert.equal(A_.naechstes(B, 'runter', [R(0,60,220,40)]), 0);
  // das Ausgangsrechteck selbst ist nie das Ziel
  assert.equal(A_.naechstes(P, 'rechts', [P]), -1);
});

test('Apfel: Hover-Effekte nur mit Mauszeiger, Knöpfe ohne Doppeltipp-Zoom', () => {
  const css = lies('apfel/apfel.css');
  // Inhalt aller @media (hover:hover){…}-Blöcke herauslösen, der Rest bleibt außen
  let innen = '', aussen = '', i = 0;
  while (i < css.length) {
    const j = css.indexOf('@media (hover:hover){', i);
    if (j < 0) { aussen += css.slice(i); break; }
    aussen += css.slice(i, j);
    let k = j + '@media (hover:hover){'.length, tiefe = 1;
    const start = k;
    while (tiefe && k < css.length) { if (css[k] === '{') tiefe++; else if (css[k] === '}') tiefe--; k++; }
    innen += css.slice(start, k - 1); i = k;
  }
  for (const s of ['button.a-zeile:hover', '.a-kachel:hover{background', '.plan-chip:hover:not(', '.a-segmente label:hover',
    '.a-knopf.zweit:hover', '.a-knopf.laden:hover', '.a-knopf.text:hover', 'filter:brightness(1.06)']) {
    assert.ok(innen.includes(s), 'nicht im Hover-Block: ' + s);
    // außen nur als eigene Regel verboten (spezifischere Rücksetzer wie „.a-los .a-knopf.zweit:hover“ dürfen bleiben)
    const eigen = new RegExp('(^|[\\n},])\\s*' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    assert.ok(!eigen.test(aussen), 'auch außerhalb des Hover-Blocks: ' + s);
  }
  assert.match(aussen, /touch-action:manipulation/, 'Knöpfe ohne touch-action:manipulation');
  // Hover darf Drücken und Deaktiviert nicht überschreiben (der Block steht weiter hinten in der Datei)
  assert.ok(innen.includes('button.a-zeile:hover:not(:active)'), 'Hover der Zeilen überdeckt das Drücken');
  assert.ok(innen.includes('.a-knopf:hover:not(:disabled){filter:brightness(1.06)}'), 'deaktivierte Knöpfe hellen beim Hover auf');
  assert.ok(!/\.a-knopf:hover\{filter:brightness/.test(innen), 'Aufhellen ohne :not(:disabled)');
});

test('Apfel: Farbflächen hinter dem Glas, die größte in der Profilfarbe', () => {
  const v = k => root.style.getPropertyValue(k);
  eq(A.akzent('gruen'), 'gruen'); eq(v('--a-akzent'), 'var(--a-gruen)'); eq(v('--a-akzent2'), 'var(--a-lila)');
  eq(A.akzent('lila'), 'lila'); eq(v('--a-akzent2'), 'var(--a-blau)', 'Lila zweimal');
  eq(A.akzent('quatsch'), 'blau'); eq(v('--a-akzent'), 'var(--a-blau)');
  eq(A.akzent(), 'blau');
  const css = lies('apfel/apfel.css');
  assert.match(css, /html\.apfel body::before\{[^}]*position:fixed[^}]*\}/, 'Farbflächen nicht fest am Bildschirm');
  assert.match(css, /html\.apfel\{--a-flaechen:[^}]*var\(--a-akzent\)/, 'Profilfarbe fehlt in den Flächen');
  assert.match(css, /body::before\{[^}]*background:var\(--a-flaechen\)/, 'body::before ohne die Flächen');
  assert.match(css, /html\.apfel body\{isolation:isolate\}/, 'Flächen lägen unter einem gefärbten body');
  assert.ok(!/html\.apfel body\{background:transparent\}/.test(css), 'body darf seinen Grund behalten (Seiten lesen ihn)');
  // Transparenz reduzieren / Kontrast erhöhen: auch im Dunkelmodus ohne Flächen (sonst gewinnt die dunkle Regel)
  for (const mq of ['prefers-reduced-transparency:reduce', 'prefers-contrast:more']) {
    const i = css.indexOf('@media (' + mq + '){html.apfel body::before');
    assert.ok(i >= 0 && css.slice(i, css.indexOf('}}', i)).includes('html.apfel[data-theme="dark"]'), mq + ' im Dunkelmodus mit Flächen');
  }
  // Zweittext direkt auf dem Grund bleibt lesbar: dunkel mindestens 4,5:1, hell nicht deutlich unter Apples 3,3:1
  const staerke = th => { const m = css.match(new RegExp((th === 'dark' ? 'html\\.apfel\\[data-theme="dark"\\]' : 'html\\.apfel') + '\\{--a-flaechen:[^}]*?var\\(--a-akzent\\) (\\d+)%')); return m && +m[1] / 100; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const misch = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
  const lum = c => { const l = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const [th, grund, label, mindest] of [['dark', '#1C1C1E', [235, 235, 245], 4.5], ['light', '#F2F2F7', [60, 60, 67], 2.9]]) {
    const s = staerke(th);
    assert.ok(s, th + ': Stärke der Profilfläche nicht gefunden');
    for (const farbe of A.REIHE) {
      const bg = misch(rgb(grund), rgb(A.FARBEN[th][farbe]), s), text = misch(bg, label, 0.6);
      assert.ok(kontrast(text, bg) >= mindest, th + ' ' + farbe + ' bei ' + s + ': ' + kontrast(text, bg).toFixed(2));
    }
  }
  // ruhiger Grund bei weniger Transparenz und mehr Kontrast
  assert.match(css, /prefers-reduced-transparency:reduce\)\{[^@]*body::before\{display:none\}/, 'Flächen bei Transparenz reduzieren');
  assert.match(css, /prefers-contrast:more\)\{[^@]*body::before\{display:none\}/, 'Flächen bei Kontrast erhöhen');
  assert.ok(css.includes('.a-ohne-glas body::before,') || css.includes('.a-ohne-glas body::before{'), 'Flächen bei a-ohne-glas');
  assert.ok(css.includes('.a-mehr-kontrast body::before'), 'Flächen bei a-mehr-kontrast');
});

test('Apfel: kräftigere Lichtkante am Glas, Text darauf bleibt lesbar', () => {
  const css = lies('apfel/apfel.css');
  const wert = (block, name) => { const m = block.match(new RegExp(name + ':([^;]+);')); return m && m[1]; };
  const hell = css.slice(css.indexOf(':root:root{'), css.indexOf(':root:root[data-theme="dark"]{'));
  assert.match(wert(hell, '--a-glas-schatten') || '', /inset 0 1\.5px 0/, 'keine kräftige Lichtkante oben');
  assert.match(wert(hell, '--a-glas-schatten') || '', /inset 0 0 0 1px/, 'kein heller Innenrand');
  assert.match(wert(hell, '--a-glas-glanz') || '', /linear-gradient\(160deg/, 'Glanz nicht schräg');
  // Lesbarkeit: Glas (Deckkraft wie bisher) über der kräftigsten Fläche, für jede Profilfarbe, hell und dunkel
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const misch = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
  const lum = c => { const l = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const [th, grund, glas, glasA, text, staerke] of [['light', '#F2F2F7', '#FFFFFF', 0.62, '#000000', 0.30], ['dark', '#1C1C1E', '#2C2C2E', 0.55, '#FFFFFF', 0.34]]) {
    for (const farbe of A.REIHE) {
      const unten = misch(rgb(grund), rgb(A.FARBEN[th][farbe]), staerke), oben = misch(unten, rgb(glas), glasA);
      assert.ok(kontrast(oben, rgb(text)) >= 4.5, th + ' ' + farbe + ': ' + kontrast(oben, rgb(text)).toFixed(2));
    }
  }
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
