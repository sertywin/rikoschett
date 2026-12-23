// Tests für Hakenschlag mit Profil (hakenschlag.html?demo)
const THEMA = () => G(`document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'`);
const ROBIN = (farbe = 'rot') => G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'${farbe}'}))`);
test('Speicher leeren', () => { speicherLeeren(); G(`net = null; setMode('dm'); setBots(3)`); });
test('Hakenschlag: ohne Profil heutige Farben und „Du“', () => {
  G(`startMatch()`);
  eq(G(`pcol(0)`), G(`C.pc[0]`)); eq(G(`pcol(3)`), G(`C.pc[3]`));
  eq(G(`players[0].name`), 'Du');
});
test('Hakenschlag: Profil – Name, Farbe, Bots in anderen Farben', () => {
  ROBIN('rot');
  G(`startMatch()`);
  eq(G(`players[0].name`), 'Robin');
  eq(G(`pcol(0)`), G(`PF_TOENE['${THEMA()}'].rot`));
  eq(G(`new Set(players.map((p,i)=>pcol(i))).size`), G(`players.length`));
  eq(G(`nameOf(players[0])`), 'Du', 'in Sätzen bleibt man selbst „Du“');
});
test('Hakenschlag: Hell/Dunkel nimmt den passenden Ton', () => {
  const t0 = THEMA(), t1 = t0 === 'dark' ? 'light' : 'dark';
  try { G(`applyTheme('${t1}')`); eq(G(`pcol(0)`), G(`PF_TOENE['${t1}'].rot`)); }
  finally { G(`applyTheme('${t0}')`); }
});
test('Hakenschlag: Ende-Karte zeigt die Figuren der Profilfarben, Namen nur als Text', () => {
  G(`players[1].name = '<i>x</i>'; winner = [players[1]]; showCard('over')`);
  eq(G(`document.querySelectorAll('#card i').length`), 0);
  eq(G(`document.querySelectorAll('#card .board .dot').length`), 0, 'mit Profilfarben keine Punkte mehr');
  eq(G(`document.querySelectorAll('#card .board svg.a-figur').length`), G(`players.length`));
  eq(G(`document.querySelector('#card .board tr.me svg.a-figur').getAttribute('aria-label')`), 'Herz');
  G(`winner = null; ov.hidden = true`);
});
test('Hakenschlag: Figuren auf der Zeichenfläche (Rangliste), im Teamspiel und ohne Profil Punkte', () => {
  eq(G(`figK(0)`), 'rot');
  // Apfel.figurBild lädt asynchron: hier ein fertiges Ersatzbild, gezählt wird, was namensPunkt zeichnet
  G(`window._fb = Apfel.figurBild; window._aufrufe = []; window._bilder = 0; const d = g.drawImage;
     Apfel.figurBild = (k, gr, dk) => { _aufrufe.push([k, gr, dk]); return document.createElement('canvas'); };
     g.drawImage = function () { _bilder++; return d.apply(this, arguments); };
     try { namensPunkt(0, 50, 50, 5, 18); namensPunkt(0, 50, 50, 6, 22); Apfel.figurBild = () => null; namensPunkt(0, 50, 50, 5, 18); }
     finally { g.drawImage = d; Apfel.figurBild = _fb; }`);
  eq(G(`_aufrufe`), [['rot', 18, G(`C.dark`)], ['rot', 22, G(`C.dark`)]]);
  eq(G(`_bilder`), 2, 'Figur als Bild gezeichnet, solange sie lädt der Punkt');
  try { G(`setMode('ctf'); startMatch()`); eq(G(`figK(0)`), null, 'im Teamspiel die Teamfarbe'); }
  finally { G(`setMode('dm'); localStorage.removeItem('spiele-profil'); startMatch()`); }
  eq(G(`figK(0)`), null, 'ohne Profil der Punkt');
  G(`winner = [players[0]]; showCard('over')`);
  eq(G(`document.querySelectorAll('#card .board svg.a-figur').length`), 0);
  eq(G(`document.querySelectorAll('#card .board .dot').length`), G(`players.length`));
  G(`winner = null; ov.hidden = true`);
  ROBIN('rot'); G(`startMatch()`);
});
test('Hakenschlag: Namensfeld mit Profilnamen vorausgefüllt, eigener Name bleibt gespeichert', () => {
  G(`localStorage.setItem('hakenschlag-name', 'Alt'); myName = 'Alt'; showCard('online')`);
  eq(G(`document.getElementById('nameIn').value`), 'Robin');
  eq(G(`meinName()`), 'Robin');
  G(`document.getElementById('host').click(); teardown()`);   // „Spiel erstellen“ merkt den Namen
  eq(G(`localStorage.getItem('hakenschlag-name')`), 'Alt', 'Profilname überschreibt den Hakenschlag-Namen nicht');
  G(`showCard('online'); document.getElementById('nameIn').value = 'Robbie'; document.getElementById('host').click(); teardown()`);
  eq(G(`meinName()`), 'Robbie'); eq(G(`localStorage.getItem('hakenschlag-name')`), 'Robbie');
  G(`state = 'menu'; showCard('menu'); ov.hidden = true`);
});
test('Hakenschlag: Flaggen-Teamsieg meldet Team Blau (Namen)', () => {
  try {
    G(`setMode('ctf'); net = null; startMatch(); net = { role: 'host', code: 'ABCDE', clients: [] }`);
    G(`Profil.setzeSitz('ABCDE', Profil.laden()); caps = [3, 1]; endMatch()`);
    const e = G(`Profil.ergebnisseHolen('ABCDE')`);
    eq(e.map(x => x.text), ['Team Blau (Robbie, Spitzer)']); eq(e[0].sieger, ['aaaaaaaaaaaa']); eq(e[0].spiel, 'hakenschlag');
    G(`caps = [2, 2]; endMatch()`);
    eq(G(`Profil.ergebnisseHolen('ABCDE').map(x => x.text)`), ['–']);
  } finally { G(`setMode('dm')`); }
});
test('Hakenschlag: Einzelsieg, Computer-Sieg, Gleichstand; Abbruch nur ohne Meldung', () => {
  G(`startMatch(); net = { role: 'host', code: 'ABCDE', clients: [] }`);
  G(`players.forEach(p => p.score = 0); players[0].score = 10; endMatch()`);
  let e = G(`Profil.ergebnisseHolen('ABCDE')`);
  eq(e.map(x => x.text), ['Robbie']); eq(e[0].sieger, ['aaaaaaaaaaaa']);
  G(`players[0].score = 0; players[2].score = 10; endMatch()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x => x.text + '|' + x.sieger.length)`), ['Computer|0']);
  G(`players[1].score = 10; endMatch()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x => x.text)`), ['–']);
  G(`profilAbbruch()`); eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0);
  G(`net.gemeldet = false; profilAbbruch(); profilAbbruch()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x => x.text)`), ['–']);
  G(`net = null`);
});
test('Hakenschlag online: Nachzügler bekommt eine Farbe, die noch niemand hat', () => {
  G(`localStorage.setItem('hakenschlag-name', 'Robin'); myName = 'Robin'; startMatch(); net = { role: 'host', code: 'ABCDE', clients: [] };
     window.__cl = { conn: { open: false }, name: 'Max', idx: -1, rin: {}, pf: { id: 'bbbbbbbbbbbb', name: 'Max', farbe: 'rot' } };
     net.clients.push(__cl); state = 'play'; window.__vorher = players.map((p, i) => pcol(i)); joinRunning(__cl)`);
  eq(G(`new Set(players.map((p, i) => pcol(i))).size`), G(`players.length`));
  eq(G(`pcol(0)`), G(`__vorher[0]`), 'Robin behält Rot');
  eq(G(`players[__cl.idx].name`), 'Max');
  G(`net = null; state = 'menu'`);
});
test('Hakenschlag online: Freund übernimmt die Farben je Platz (geprüft)', () => {
  G(`net = { role: 'client', code: 'ABCDE', snapAt: 0 }; beginClient({ map: MAP_KEYS[0], tempo: 1, mode: 'dm', you: 1,
       pl: [{ name: 'Robin', ai: false, f: 'pink' }, { name: 'Max', ai: false, f: 'tuerkis' }, { name: 'Lineal', ai: true, f: 'blau' }] })`);
  eq(G(`players.map(p => p.farbe)`), ['pink', null, 'blau']);
  eq(G(`pcol(0)`), G(`PF_TOENE['${THEMA()}'].pink`));
  G(`teardown(); state = 'menu'`);
});
test('Hakenschlag: Farbtöne heutig, lesbar, unterscheidbar', () => {
  // Apfel (apfel/apfel.js): Platzfarben aus Apfel.TOENE; Flächen sind die iOS-Hintergründe und die Höhle (--hk-luft)
  const heute = { light: ['#007AFF', '#FF3B30', '#248A3D', '#A88300', '#AF52DE'], dark: ['#0A84FF', '#FF453A', '#30D158', '#FFD60A', '#BF5AF2'] };
  const bg = { light: ['#FFFFFF', '#F2F2F7'], dark: ['#1C1C1E', '#2C2C2E'] };
  const luft = { light: '#FFFFFF', dark: '#2C2C2E' };
  const t0 = THEMA();
  try {
    for (const th of ['light', 'dark']) {
      const t = G(`PF_TOENE.${th}`);
      eq(t, G(`Apfel.TOENE.${th}`), th + ': PF_TOENE ist nicht Apfel.TOENE');
      eq(G(`FARB_REIHE.slice(0, 5)`).map(k => t[k]), heute[th]);
      G(`applyTheme('${th}')`);
      eq(G(`getComputedStyle(document.documentElement).getPropertyValue('--hk-luft').trim().toUpperCase()`), luft[th], th + ': Höhlenluft');
      eq(G(`C.luft.toUpperCase()`), luft[th], th + ': Höhlenluft auf der Zeichenfläche');
      const ks = G('Profil.FARBEN');
      for (const k of ks) for (const b of bg[th].concat(luft[th])) ok(kontrast(t[k], b) >= 2.2, th + ' ' + k + ' zu blass');
      for (const a of ks) for (const b of ks) if (a < b) ok(abstand(t[a], t[b]) >= 20, th + ' ' + a + '/' + b + ' zu ähnlich');
    }
  } finally { G(`applyTheme('${t0}')`); }
});
test('Hakenschlag: Apple-Look statt Rummel (Menü, Fußleiste, Steuerung, Anzeigen)', () => {
  try {
    G(`net = null; state = 'menu'; showCard('menu')`);
    ok(G(`!window.Rummel && !document.querySelector('link[href*="rummel"],script[src*="rummel"]')`), 'Rummel wird noch geladen');
    ok(G(`!!document.querySelector('link[href*="apfel/apfel.css"]') && !!window.Apfel`), 'Apfel fehlt');
    ok(G(`![...document.querySelectorAll('[class]')].some(e => [...e.classList].some(c => /^r-/.test(c)))`), 'Rummel-Klassen auf der Seite');
    ok(G(`![...document.scripts].some(s => /Mali|Caveat|Permanent Marker/.test(s.textContent))`), 'Mali/Caveat in der Zeichenschrift');
    ok(G(`!document.querySelector('#card .markise')`), 'Wimpelmarkise noch da');
    eq(G(`document.querySelector('#card h2.a-titel') && document.querySelector('#card h2.a-titel').textContent`), 'Hakenschlag', 'Large Title');
    // Menü: nicht abgedunkelt, sondern der Grund der Seite mit den Farbflächen (sie verdecken das Spielfeld dahinter)
    eq(G(`getComputedStyle(ov).backgroundColor`), G(`getComputedStyle(document.documentElement).backgroundColor`), 'Menü liegt nicht auf dem Grund');
    ok(G(`getComputedStyle(ov).backgroundImage.includes('radial-gradient')`), 'Menü ohne Farbflächen');
    // Online sitzt als eigene Zeile im Menü, nicht mehr neben Los
    ok(G(`document.getElementById('online').matches('.a-zeile.mehr') && !document.getElementById('online').closest('.a-los')`), 'Online nicht als Zeile im Menü');
    eq(G(`[...document.querySelectorAll('#card .a-los button')].map(b => b.id)`), ['go'], 'neben Los steht noch etwas');
    // kein Glas auf Glas: die Fußleiste ordnet nur an, Los und Online sind je eigenes Glas
    eq(G(`getComputedStyle(document.querySelector('#card .plan-fuss')).backdropFilter`), 'none', 'Fußleiste hat eigenes Glas (Glas auf Glas)');
    ok(G(`/blur/.test(getComputedStyle(document.getElementById('go')).backdropFilter)`), 'Los ist kein Glas');

    eq(G(`getComputedStyle(document.querySelector('#card .plan-fuss')).position`), 'fixed', 'Fußleiste schwebt nicht');
    ok(G(`document.querySelector('#card details.more > summary').matches('.a-zeile.mehr')`), 'Steuerung und Waffen ist keine Listenzeile mit Chevron');
    G(`window.__n = 0; window.__g = Apfel.glas; Apfel.glas = function () { __n++; return __g.apply(this, arguments); };
       setMode('dm'); startMatch(); vorratLeeren(); state = 'play'; countT = -1; ov.hidden = true; draw()`);
    ok(G(`__n`) >= 3, 'Anzeigen im Spiel nicht aus Apfel.glas: ' + G(`__n`));
  } finally { G(`if (window.__g) Apfel.glas = __g; state = 'menu'; showCard('menu'); ov.hidden = true`); }
});
test('Hakenschlag: auch ohne Demo gilt das Profil', () => {
  try {
    G(`DEMO = false; startMatch()`);
    eq(G(`players[0].name`), G(`Profil.laden().name`));
  } finally { G(`DEMO = true`); }
});
test('Hakenschlag: Hammer macht 4 Schaden, ohne Rüstung reichen drei Treffer', () => {
  try {
    G(`net = null; setMode('dm'); setBots(1); startMatch(); state = 'play'; countT = -1`);
    // der Startplatz ist zufällig: den Gegner auf die Seite stellen, auf der keine Wand dazwischen liegt, und das auf jedem Platz
    for (let i = G(`M.spawns.length`) - 1; i >= 0; i--) {
    const r = G(`(() => { const [a, b] = players, hp = []; a.kills = a.score = 0; winner = null; Object.assign(a, { x: M.spawns[${i}].x, y: M.spawns[${i}].y }); const s = los(a.x, a.y, a.x + 30, a.y) ? 1 : -1; Object.assign(b, { dead: false, hp: T.hp, armor: 0 });
      for (let k = 0; k < 3; k++) { Object.assign(a, { dead: false, wpn: 'hammer', want: null, ax: s, ay: 0, cd: 0 }); Object.assign(b, { x: a.x + 30 * s, y: a.y, vx: 0, vy: 0, spawnT: 0 }); fire(a); hp.push(b.hp); } return [hp, b.dead]; })()`);
    eq(r, [[6, 2, 0], true], 'Startplatz ' + i);
    }
  } finally { G(`backToMenu()`); }
});
test('Hakenschlag: Haken zieht zügig zum Block und Gegner zügig heran', () => {
  const t = G(`(() => { const dt = 1 / 120;
    const p = { x: 0, y: 0, vx: 0, vy: 0 }; let hoch = 0; while (hoch < 3 && p.y > -200) { p.vy += T.grav * dt; pullTo(p, 0, -300, T.hookAcc, T.hookDrag, dt); p.y += p.vy * dt; hoch += dt; }
    const q = { x: 300, y: 0, vx: 0, vy: 0 }; let heran = 0; while (heran < 3 && q.x > 60) { pullTo(q, 0, 0, T.hookPullOther, T.hookDragOther, dt); q.x += q.vx * dt; heran += dt; }
    return [hoch, heran]; })()`);
  ok(t[0] < 0.45, '200 px nach oben in ' + t[0].toFixed(2) + ' s'); ok(t[1] < 0.42, 'Gegner aus 300 px in ' + t[1].toFixed(2) + ' s');
});
test('aufräumen', () => { G(`net = null; state = 'menu'; setBots(3); localStorage.removeItem('hakenschlag-name')`); speicherLeeren(); });
test('Fix: aus der Demo-Lobby führt „Zur Lobby“ in die Spiele-Lobby', () => {
  G(`window.__oz = zurSpieleLobby; window.__z = 0; zurSpieleLobby = () => { window.__z++; };
     startMatch(); net = { role: 'host', code: 'ZZZZZ', clients: [] }; Profil.setzeLobbyspiel('ZZZZZ'); state = 'over'; toLobby()`);
  try { eq(G(`window.__z`), 1); ok(G(`state !== 'lobby'`), 'eigener Raum geöffnet'); }
  finally { G(`zurSpieleLobby = window.__oz; net = null; state = 'menu'; ov.hidden = true`); speicherLeeren(); }
});
test('Demo-Menü Gefechtsplan: Spielart und Karte als Kacheln, die Wahl zeigt das blaue Häkchen', () => {
  try {
    G(`net = null; setMode('dm'); setBots(3); showCard('menu')`);
    ok(G(`card.classList.contains('plan-karte')`), 'kein breites Menüblatt');
    eq(G(`document.querySelectorAll('#card .plan-tile[data-mode]').length`), G(`Object.keys(MODES).length`));
    eq(G(`document.querySelectorAll('#card .plan-tile[data-map]').length`), G(`MAP_KEYS.length`));
    G(`document.querySelector('#card [data-mode="ctf"]').click()`);
    eq(G(`modeKey`), 'ctf');
    eq(G(`document.querySelector('#card [data-mode="ctf"]').getAttribute('aria-pressed')`), 'true');
    G(`Plan.abgleichen()`);
    ok(G(`!!document.querySelector('#card [data-mode="ctf"] > .plan-kreis')`), 'Wahl nicht markiert');
    ok(G(`getComputedStyle(document.querySelector('#card [data-mode="ctf"]'), '::after').content !== 'none'`), 'kein Häkchen an der Wahl');
    eq(G(`getComputedStyle(document.querySelector('#card [data-mode="ctf"] > .plan-kreis')).display`), 'none', 'Rotstift ist noch zu sehen');
    eq(G(`document.querySelectorAll('#card .plan-kreis').length`), 2, 'Spielart und Karte eingekreist');
    G(`document.querySelector('#card [data-bots="1"]').click()`); eq(G(`botCount`), 1);
    G(`showCard('pause')`); ok(G(`!card.classList.contains('plan-karte')`), 'Pause-Blatt ist breit');
  } finally { G(`setMode('dm'); setBots(3); state = 'menu'; ov.hidden = true`); }
});
test('Bewegung reduzieren: kein Bildschirmwackeln, Countdown ohne Zoom', () => {
  // Erste Verschiebung der Welt und Zoomaufrufe im Countdown, einmal mit, einmal ohne „Bewegung reduzieren“
  const lauf = ruhig => G(`(() => { const r = Apfel.ruhig, tr = g.translate, sc = g.scale; let welt = null, zoom = 0;
    Apfel.ruhig = () => ${ruhig};
    g.translate = function (x, y) { if (!welt) welt = [x - W / 2, y - H / 2]; return tr.apply(this, arguments); };
    try { shake = 20; draw(); g.translate = tr; g.scale = function () { zoom++; return sc.apply(this, arguments); }; state = 'count'; countT = 1.2; drawCount(); }
    finally { Apfel.ruhig = r; g.translate = tr; g.scale = sc; shake = 0; state = 'play'; countT = -1; }
    return [welt, zoom]; })()`);
  try {
    G(`net = null; setMode('dm'); startMatch(); state = 'play'; countT = -1; ov.hidden = true`);
    const [still, zoomStill] = lauf(true), [wackel, zoomWackel] = lauf(false);
    eq(still, [0, 0], 'Wackelversatz bei „Bewegung reduzieren“');
    ok(Math.abs(wackel[0]) + Math.abs(wackel[1]) > 0, 'ohne „Bewegung reduzieren“ wackelt nichts');
    eq(zoomStill, 0, 'Countdown zoomt bei „Bewegung reduzieren“');
    ok(zoomWackel > 0, 'Countdown zoomt sonst nicht');
  } finally { G(`state = 'menu'; showCard('menu'); ov.hidden = true`); }
});

// ---------- Controller (Gamepad) ----------
const PADS = n => G(`window.__pads = Array.from({ length: ${n} }, (_, j) => ({ id: 'Pad ' + j, connected: true,
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }));
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => window.__pads })`);
let ht = 50000;
const hbild = () => G(`padTick(${ht += 16}); tick(${ht}, false)`);
const hknopf = (i, an) => G(`__pads[0].buttons[${i}].pressed = ${an}; __pads[0].buttons[${i}].value = ${an ? 1 : 0}`);
const hachse = (i, v) => G(`__pads[0].axes[${i}] = ${v}`);
const htippe = i => { hknopf(i, true); hbild(); hknopf(i, false); hbild(); };
const partie = () => { PADS(1); G(`net = null; setMode('dm'); startMatch(); state = 'play'; countT = -1; ov.hidden = true; acc = 0`); hbild(); };
const padEnde = () => G(`__pads = []; padTick(${ht += 16}); padZuletzt = false; net = null; held.clear(); showBoard = false; state = 'menu'; showCard('menu'); Apfel.controller.menue(true)`);
const ich = (feld) => G(`(() => { const me = players[myIdx]; readHuman(me); return me.${feld}; })()`);

test('Controller: laufen mit Stick und Steuerkreuz', () => {
  try {
    partie();
    hachse(0, -1); hbild();
    ok(G(`held.has('PadLinks')`), 'Stick links fehlt in held');
    eq(ich('left'), true);
    hachse(0, 0); hknopf(15, true); hbild();
    eq(ich('right'), true, 'Steuerkreuz rechts');
    hknopf(15, false); hbild();
    eq([ich('left'), ich('right')], [false, false]);
  } finally { padEnde(); }
});
test('Controller: A springt, R2 schießt, L2 hakt, R1/Y/X wechseln, Select zeigt den Punktestand', () => {
  try {
    partie();
    G(`players[myIdx].buf = 0`); hknopf(0, true); G(`padTick(${ht += 16})`);
    ok(G(`players[myIdx].buf > 0`), 'A springt nicht'); hknopf(0, false); hbild();
    G(`players[myIdx].fireBuf = 0`); hknopf(7, true); G(`padTick(${ht += 16})`);
    ok(G(`players[myIdx].fireBuf > 0`), 'R2 schießt nicht'); eq(ich('fire'), true, 'R2 gehalten');
    hknopf(7, false); hbild();
    G(`players[myIdx].hookReq = false`); hknopf(6, true); G(`padTick(${ht += 16})`);
    eq(G(`players[myIdx].hookReq`), true, 'L2 hakt nicht'); eq(ich('hookHeld'), true, 'L2 gehalten');
    hknopf(6, false); hbild();
    G(`(() => { const me = players[myIdx]; me.has.shotgun = true; me.ammo.shotgun = 5; me.has.laser = true; me.ammo.laser = 5; me.wpn = 'pistol'; me.lastWpn = 'laser'; me.want = null; })()`);
    hknopf(5, true); G(`padTick(${ht += 16})`); hknopf(5, false); G(`padTick(${ht += 16})`);
    eq(G(`players[myIdx].want`), 'shotgun', 'R1 nimmt nicht die nächste Waffe');
    G(`players[myIdx].want = null`); hknopf(3, true); G(`padTick(${ht += 16})`); hknopf(3, false); G(`padTick(${ht += 16})`);
    eq(G(`players[myIdx].want`), 'shotgun', 'Y nimmt nicht die nächste Waffe');
    G(`players[myIdx].want = null`); hknopf(2, true); G(`padTick(${ht += 16})`); hknopf(2, false); G(`padTick(${ht += 16})`);
    eq(G(`players[myIdx].want`), 'laser', 'X nimmt nicht die letzte Waffe');
    hknopf(8, true); hbild(); eq(G(`showBoard`), true, 'Select zeigt den Punktestand nicht');
    hknopf(8, false); hbild(); eq(G(`showBoard`), false, 'Punktestand bleibt');
  } finally { padEnde(); }
});
test('Controller: Start pausiert, Start in der Pause spielt weiter', () => {
  try {
    partie();
    htippe(9); eq(G(`state`), 'pause');
    htippe(9); eq(G(`state`), 'play');
  } finally { padEnde(); }
});
test('Controller: Menübedienung nur außerhalb des Spiels', () => {
  try {
    partie();
    G(`document.activeElement && document.activeElement.blur()`);
    hknopf(13, true); hbild(); G(`Apfel.controller.schritt(${ht})`); hknopf(13, false); hbild(); G(`Apfel.controller.schritt(${ht})`);
    ok(G(`!document.getElementById('card').contains(document.activeElement)`), 'Menübedienung im Spiel aktiv');
    G(`backToMenu()`); hbild(); G(`Apfel.controller.schritt(${ht += 16})`);
    hknopf(9, true); G(`Apfel.controller.schritt(${ht += 16})`); hknopf(9, false); G(`Apfel.controller.schritt(${ht += 16})`);
    ok(G(`state === 'count' || state === 'play'`), 'Start klickt im Menü nicht auf Los: ' + G(`state`));
  } finally { padEnde(); }
});
test('Controller: A auf Los springt danach nicht', () => {
  try {
    PADS(1); G(`net = null; state = 'menu'; showCard('menu')`); hbild();
    hknopf(0, true); hbild();
    G(`setMode('dm'); startMatch(); players[myIdx].buf = 0`);
    hbild(); hbild(); hbild();
    eq(G(`players[myIdx].buf`), 0, 'gehaltenes A vom Menü springt im Spiel');
  } finally { padEnde(); }
});
test('Controller: Trennen bei gehaltenem R2 und L2', () => {
  try {
    partie();
    hknopf(7, true); hknopf(6, true); hbild();
    G(`__pads = []`); hbild();
    ok(G(`!held.has('PadFeuer') && !held.has('PadHaken')`), 'Codes bleiben nach dem Trennen');
    eq([ich('fire'), ich('hookHeld')], [false, false]);
  } finally { padEnde(); }
});
const mitte = () => G(`(() => { const me = players[myIdx]; cam.x = me.x; cam.y = me.y; })()`);
test('Controller: rechter Stick zielt', () => {
  try {
    partie(); mitte(); G(`mouse.x = 0; mouse.y = H / 2`);
    hachse(2, 1); hachse(3, 0); hbild();
    ok(ich('ax') > 0.9, 'Stick rechts zielt nicht nach rechts');
    hachse(2, 0); hachse(3, -1); hbild();
    ok(ich('ay') < -0.9, 'Stick hoch zielt nicht nach oben');
  } finally { padEnde(); }
});
test('Controller: losgelassener Stick behält die Richtung, auch wenn der Spieler sich bewegt', () => {
  try {
    partie(); mitte();
    hachse(2, 1); hbild(); hachse(2, 0); hbild();
    // Kamera bleibt stehen, der Spieler rückt weiter nach rechts als der Zielpunkt lag
    G(`players[myIdx].x += 1.3 * 160 / ZOOM`); hbild();
    ok(ich('ax') > 0.9, 'Richtung nach dem Loslassen verloren');
  } finally { padEnde(); }
});
test('Controller: Maus übernimmt wieder (auch für den Online-Gast: gleicher Zielpunkt)', () => {
  try {
    partie(); mitte(); G(`mouse.x = 0; mouse.y = H / 2`);
    hachse(2, 1); hbild(); hachse(2, 0);
    // der virtuelle Zielpunkt liegt rechts vom Spieler: denselben Punkt nimmt der Online-Gast (clientTick)
    ok(G(`(() => { const [sx] = toScreen(players[myIdx].x, players[myIdx].y); return mouse.x > sx + 100; })()`), 'Zielpunkt nicht gesetzt');
    G(`(() => { const r = cv.getBoundingClientRect(), [sx, sy] = toScreen(players[myIdx].x, players[myIdx].y);
      dispatchEvent(new MouseEvent('mousemove', { clientX: r.left + (sx - 200) * scale, clientY: r.top + sy * scale })); })()`);
    hbild();
    ok(ich('ax') < -0.9, 'Maus übernimmt das Zielen nicht');
  } finally { padEnde(); }
});
test('Controller: Pause und Ende fokussieren den Hauptknopf', () => {
  try {
    partie();
    G(`document.activeElement && document.activeElement.blur()`);
    htippe(9);
    eq(G(`state`), 'pause');
    eq(G(`document.activeElement && document.activeElement.id`), 'go', 'Pause: Fokus nicht auf Weiter');
    G(`showCard('over')`);
    eq(G(`document.activeElement && document.activeElement.id`), 'go', 'Ende: Fokus nicht auf Noch mal');
    G(`document.activeElement.blur(); padZuletzt = false; showCard('over')`);
    ok(G(`!document.activeElement || document.activeElement.id !== 'go'`), 'ohne Controller trotzdem fokussiert');
    // Tastatur und Maus nehmen den Controller zurück
    G(`padZuletzt = true; dispatchEvent(new MouseEvent('mousedown', { button: 0 }))`);
    eq(G(`padZuletzt`), false, 'Maus setzt padZuletzt nicht zurück');
  } finally { padEnde(); }
});
test('Controller: Tipps und Tabelle zeigen die Controller-Belegung', () => {
  try {
    G(`padZuletzt = true`);
    let t = G(`keyTable()`);
    ok(t.includes('rechter Stick') && t.includes('R2') && !t.includes('Maustaste'), 'Tabelle mit Controller: ' + t.replace(/\s+/g, ' ').slice(0, 200));
    ok(G(`hinweisText(HINTS[0])`).includes('L2'), 'Haken-Tipp ohne L2');
    ok(G(`HINTS.every(h => !/Maustaste|Mausrad|Leertaste/.test(hinweisText(h)))`), 'Tipps nennen mit Controller noch Maus oder Tasten');
    G(`padZuletzt = false`);
    t = G(`keyTable()`);
    ok(t.includes('Maustaste') && !t.includes('R2'), 'Tabelle ohne Controller verändert');
    eq(G(`hinweisText(HINTS[0])`), G(`HINTS[0].txt`));
  } finally { padEnde(); }
});
test('Controller: Online-Gast schickt Laufen, Feuer und Haken vom Controller', () => {
  try {
    partie();
    G(`window.__sent = []; net = { role: 'client', connected: true, conn: { open: true, send: m => __sent.push(m) }, seq: 0, sent: [],
      lastIn: 0, lastPing: performance.now() + 1e9, jc: 0, hc: 0, fc: 0, wc: 0, w: null, clients: [], hist: [], vox: 0, voy: 0 }`);
    hachse(0, -1); hknopf(7, true); hknopf(6, true); G(`padTick(${ht += 16})`);
    G(`netTick(performance.now() + 100000)`);
    const m = G(`__sent.filter(m => m.t === 'in').pop()`);
    ok(m, 'kein Eingabe-Paket gesendet');
    eq([m.l, m.f, m.h], [true, true, true], 'Gast schickt den Controller nicht: ' + JSON.stringify(m));
    G(`(() => { const p = players[myIdx]; p.left = false; predictMe(0); })()`);
    eq(G(`players[myIdx].left`), true, 'Vorhersage des Gasts kennt den Stick nicht');
  } finally { G(`net = null`); padEnde(); }
});
test('Controller: A kurz nach Rundenende startet nicht gleich neu', () => {
  try {
    partie();
    G(`padZuletzt = true; state = 'over'; showCard('over')`);
    G(`document.getElementById('go').click()`);
    eq(G(`state`), 'over', 'Noch mal sofort nach dem Ende');
    G(`overAt = performance.now() - 1000; document.getElementById('go').click()`);
    ok(G(`state === 'count' || state === 'play'`), 'Noch mal nach der Sperre geht nicht: ' + G(`state`));
  } finally { padEnde(); }
});
test('Controller: Online-Blatt „Kurz raus?“ fokussiert Weiter', () => {
  try {
    partie();
    G(`net = { role: 'client', connected: true, conn: { open: false, send() {} }, clients: [] }; padZuletzt = true;
      document.activeElement && document.activeElement.blur(); showCard('netmenu')`);
    eq(G(`document.activeElement && document.activeElement.id`), 'resume');
  } finally { G(`net = null; ov.hidden = true`); padEnde(); }
});
test('Controller: Zielrichtung bleibt am Bildschirmrand gerade', () => {
  try {
    partie();
    // Spieler 50 px unter dem oberen Rand, Stick nach links oben
    G(`(() => { const me = players[myIdx]; cam.x = me.x; cam.y = me.y + (H / 2 - 50) / ZOOM; })()`);
    hachse(2, -0.7071); hachse(3, -0.7071); hbild();
    const a = G(`(() => { const me = players[myIdx]; readHuman(me); return [me.ax, me.ay]; })()`);
    ok(Math.abs(a[0] - a[1]) < 0.05 && a[0] < -0.6, 'Richtung verbogen: ' + a.map(v => v.toFixed(2)));
  } finally { padEnde(); }
});
test('Farbflächen: body behält seinen Grund (die Spielfläche löscht damit), die Flächen liegen darüber', () => {
  ok(G(`getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)'`), 'body ohne Grund: die Spielfläche löscht nicht mehr zwischen zwei Bildern');
  eq(G(`getComputedStyle(document.body).isolation`), 'isolate', 'Flächen lägen unter dem body-Grund');
  eq(G(`getComputedStyle(document.body, '::before').position`), 'fixed');
})

test('Online öffnet sich über dem Menü, nicht über dem Spielfeld', () => {
  try {
    G(`net = null; state = 'menu'; showCard('menu'); document.getElementById('online').click()`);
    eq(G(`state`), 'lobby');
    ok(G(`!!document.getElementById('nameIn')`), 'Online-Sheet nicht offen');
    const h = G(`(() => { const h = document.getElementById('menuHinter'); return h && { sichtbar: !h.hidden, inert: h.inert, titel: (h.querySelector('h2,h1') || {}).textContent, ids: h.querySelectorAll('[id]').length, flaechen: getComputedStyle(h).backgroundImage.includes('radial-gradient') }; })()`);
    ok(h && h.sichtbar, 'Menü liegt nicht unter dem Online-Sheet');
    eq([h.inert, h.titel, h.ids], [true, 'Hakenschlag', 0], 'Menü dahinter nicht still oder mit doppelten IDs');
    ok(h.flaechen, 'Menü dahinter ohne den Grund mit Farbflächen');
    G(`document.getElementById('back').click()`);
    ok(G(`document.getElementById('menuHinter').hidden`), 'Menü-Kopie bleibt nach Zurück');
    eq(G(`state`), 'menu');
    // im Spiel (Kurz raus?) bleibt das Blatt über dem Spielfeld
    G(`net = { role: 'host', connected: true, clients: [] }; state = 'play'; showCard('netmenu')`);
    ok(G(`document.getElementById('menuHinter').hidden`), 'Menü-Kopie mitten im Spiel');
  } finally { G(`net = null; ov.hidden = false; state = 'menu'; showCard('menu')`); }
});
test('Großer Bildschirm: Menü größer und breiter, weniger leere Fläche', () => {
  const alt = [frame.style.width, frame.style.height];
  try {
    frame.style.width = '1600px'; frame.style.height = '1000px';
    G(`state = 'menu'; showCard('menu')`);
    const r = G(`(() => { const c = document.getElementById('card'), cs = getComputedStyle(c); return { zoom: +cs.zoom, breite: c.getBoundingClientRect().width * (+cs.zoom || 1) }; })()`);
    ok(r.zoom >= 1.1, 'Menü nicht größer: zoom ' + r.zoom);
    ok(r.breite >= 1000, 'Menü schmal: ' + Math.round(r.breite));
  } finally { frame.style.width = alt[0]; frame.style.height = alt[1]; }
});

// ---------- Finger (Bildschirmsteuerung) ----------
// Finger.aktiv ist hier festgelegt: nachgestellte Berührungen wechseln das Gerät absichtlich nicht
const zeiger = (id, typ, pid, x, y) => G(`(() => { const e = document.getElementById('${id}') || document.querySelector('${id}'), r = e.getBoundingClientRect();
  e.dispatchEvent(new PointerEvent('${typ}', { pointerId: ${pid}, clientX: r.left + r.width / 2 + ${x}, clientY: r.top + r.height / 2 + ${y}, bubbles: true, pointerType: 'touch' })); })()`);
const fbild = (dt = 0) => G(`touchTick(performance.now() + ${dt})`);
const tcodes = () => G(`[...held].filter(c => c.startsWith('Touch')).sort()`);
const fpartie = (b = 844, h = 390) => {
  frame.style.width = b + 'px'; frame.style.height = h + 'px';
  G(`window.__aktiv = window.__aktiv || Finger.aktiv; Finger.aktiv = () => true; net = null; setMode('dm'); setBots(3); setMap('block'); resize(); startMatch();
    state = 'play'; countT = -1; held.clear(); Object.assign(players[0], { buf: 0, fireBuf: 0, hookReq: false, want: null })`);
  fbild();
};
const fende = () => {
  frame.style.width = '1280px'; frame.style.height = '720px';
  G(`Finger.loslassen(); Finger.aktiv = __aktiv; zielGeraet = 'maus'; net = null; held.clear(); hakenBis = tafel.bis = 0; showBoard = tafel.ist = false; resize(); setMap('hoehle'); state = 'menu'; showCard('menu'); touchTick(0)`);
};
test('Finger: Steuerung nur im laufenden Spiel und nur mit dem Finger, ohne ihn bleibt das Bild 1280 × 720', () => {
  try {
    fpartie();
    ok(!G(`touchUi.hidden`), 'im Spiel unsichtbar');
    G(`pause()`); fbild(); ok(G(`touchUi.hidden`), 'in der Pause sichtbar');
    G(`resume()`); fbild(); ok(!G(`touchUi.hidden`), 'nach der Pause weg');
    G(`net = { role: 'host', connected: true, clients: [] }; showCard('netmenu')`); fbild(); ok(G(`touchUi.hidden`), 'unter „Kurz raus?“ sichtbar');
    G(`net = null; ov.hidden = true; Finger.aktiv = () => false; resize()`); fbild();
    ok(G(`touchUi.hidden`), 'mit der Maus sichtbar');
    eq(G(`[W, H, TL, blickY]`), [1280, 720, null, 360], 'Bild mit der Maus verändert');
  } finally { fende(); }
});
test('Finger: nichts überlappt, nichts ragt heraus, alles mindestens 44 groß', () => {
  try {
    for (const [b, h] of [[844, 390], [667, 375], [390, 844], [320, 568], [1024, 768], [768, 1024]]) {
      fpartie(b, h);
      const f = G(`(() => { const o = [], k = ['touchPause', 'touchPunkte', 'touchWaffen', 'touchSchuss', 'touchHaken', 'touchSprung'].map(i => [i, document.getElementById(i).getBoundingClientRect()]);
        k.push(['leben', { left: TL.leben.x, top: TL.leben.y, right: TL.leben.x + TL.leben.b, bottom: TL.leben.y + TL.leben.h, width: TL.leben.b, height: 44 }]);
        const rund = { touchSchuss: 1, touchHaken: 1, touchSprung: 1 };
        for (const [i, p] of k) {
          if (p.left < 0 || p.top < 0 || p.right > innerWidth || p.bottom > innerHeight) o.push(i + ' ragt heraus');
          if (p.width < 44 || p.height < 44) o.push(i + ' zu klein');
          for (const [j, q] of k) if (i < j) {
            const d = Math.hypot((p.left + p.right - q.left - q.right) / 2, (p.top + p.bottom - q.top - q.bottom) / 2);
            if (rund[i] && rund[j] ? d < (p.width + q.width) / 2 + 6 : p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) o.push(i + ' auf ' + j);
          }
        }
        if (document.querySelector('[data-waffe]').getBoundingClientRect().width < 44) o.push('Waffen zu schmal');
        return o; })()`);
      eq(f, [], b + ' × ' + h);
      ok(G(`Math.abs(W * scale - innerWidth) < 1 && Math.abs(H * scale - innerHeight) < 1`), 'Bild füllt das Fenster nicht');
    }
  } finally { fende(); }
});
test('Finger: links laufen, hochziehen springt, erst zurück und wieder hoch springt noch einmal', () => {
  try {
    fpartie();
    zeiger('touchFeld', 'pointerdown', 1, -60, 40); zeiger('touchFeld', 'pointermove', 1, -100, 40); fbild();
    eq(tcodes(), ['TouchLinks']); eq(ich('left'), true);
    zeiger('touchFeld', 'pointermove', 1, -20, 40); fbild(); eq(tcodes(), ['TouchRechts']);
    const hoch = y => { G(`players[0].buf = 0`); zeiger('touchFeld', 'pointermove', 1, -20, 40 + y); return G(`players[0].buf > 0`); };
    eq([hoch(-10), hoch(-70), hoch(-60), hoch(-30), hoch(-5), hoch(-70)], [false, true, false, false, false, true]);
    zeiger('touchFeld', 'pointerup', 1, 0, 0); fbild(); eq(tcodes(), []);
    G(`players[0].buf = 0`); zeiger('touchSprung', 'pointerdown', 2, 0, 0); ok(G(`players[0].buf > 0`), 'Sprungknopf'); zeiger('touchSprung', 'pointerup', 2, 0, 0);
  } finally { fende(); }
});
test('Finger: Schießen zielt beim Ziehen, schießt ab halber Auslenkung; ein Tipp schießt in die letzte Richtung', () => {
  try {
    fpartie();
    zeiger('touchSchuss', 'pointerdown', 1, 25, 20);   // neben der Mitte aufgesetzt: gezogen wird vom Finger aus
    zeiger('touchSchuss', 'pointermove', 1, 25, 5); fbild();
    eq(tcodes(), [], 'wenig gezogen schießt schon'); ok(ich('ay') < -0.99, 'zielt nicht nach oben');
    zeiger('touchSchuss', 'pointermove', 1, 25, -30); fbild();
    eq(tcodes(), ['TouchFeuer']); eq(ich('fire'), true); ok(G(`players[0].fireBuf > 0`), 'kein Druckpunkt');
    zeiger('touchSchuss', 'pointermove', 1, 300, -30); zeiger('touchSchuss', 'pointermove', 1, 220, -30); fbild();
    ok(ich('ax') < -0.95, 'Gegenrichtung nach weitem Ziehen nicht sofort da');
    zeiger('touchSchuss', 'pointerup', 1, 220, -30); fbild(); eq(tcodes(), []);
    G(`players[0].fireBuf = 0`); zeiger('touchSchuss', 'pointerdown', 2, 10, 10); zeiger('touchSchuss', 'pointerup', 2, 10, 10); fbild();
    ok(G(`players[0].fireBuf > 0`), 'Tipp schießt nicht'); ok(ich('ax') < -0.95, 'Tipp verliert die letzte Richtung');
  } finally { fende(); }
});
test('Finger: Haken wirft erst mit klarer Richtung, hält beim Laufen und lässt beim Loslassen los', () => {
  try {
    fpartie();
    zeiger('touchFeld', 'pointerdown', 1, -60, 40); zeiger('touchFeld', 'pointermove', 1, -20, 40);
    zeiger('touchHaken', 'pointerdown', 2, 0, 0); zeiger('touchHaken', 'pointermove', 2, 8, -8); fbild();
    eq(G(`players[0].hookReq`), false, 'wirft zu früh');
    zeiger('touchHaken', 'pointermove', 2, 25, -25); fbild();
    eq(G(`players[0].hookReq`), true); eq(tcodes(), ['TouchHaken', 'TouchRechts']);
    const a = [ich('ax'), ich('ay')]; ok(Math.abs(a[0] - 0.707) < 0.02 && Math.abs(a[1] + 0.707) < 0.02, 'Richtung ' + a);
    zeiger('touchHaken', 'pointerup', 2, 25, -25); fbild(); eq(tcodes(), ['TouchRechts'], 'Haken hängt oder Laufen weg');
    // ohne Ziehen: noch nie gezielt heißt schräg nach oben, dahin, wohin man läuft
    G(`touchZiel = null; players[0].hookReq = false`);
    zeiger('touchHaken', 'pointerdown', 3, 0, 0); fbild(); eq(tcodes(), ['TouchRechts']); fbild(300);
    eq(tcodes(), ['TouchHaken', 'TouchRechts'], 'Halten ohne Ziehen wirft nicht'); ok(ich('ax') > 0.7 && ich('ay') < -0.7, 'nicht schräg nach oben');
    zeiger('touchHaken', 'pointerup', 3, 0, 0); fbild(); eq(tcodes(), ['TouchRechts']);
  } finally { fende(); }
});
test('Finger: Waffenleiste, Punktestand halten und antippen', () => {
  try {
    fpartie();
    const tipp = w => { G(`players[0].want = null`); zeiger('[data-waffe=' + w + ']', 'pointerdown', 4, 0, 0); zeiger('[data-waffe=' + w + ']', 'pointerup', 4, 0, 0); return G(`players[0].want`); };
    eq([tipp('hammer'), tipp('laser')], ['hammer', null], 'fehlende Waffe gewählt');
    G(`players[0].has.laser = true; players[0].ammo.laser = 3`); eq(tipp('laser'), 'laser');
    zeiger('touchPunkte', 'pointerdown', 5, 0, 0); fbild(); eq(G(`showBoard`), true); zeiger('touchPunkte', 'pointerup', 5, 0, 0); fbild(); eq(G(`showBoard`), true, 'nach dem Tipp gleich weg');
    fbild(3500); eq(G(`showBoard`), false, 'bleibt für immer');
  } finally { fende(); }
});
test('Finger: nichts bleibt hängen (Pause, Abbruch, Drehen)', () => {
  try {
    const druck = () => { zeiger('touchFeld', 'pointerdown', 1, -60, 40); zeiger('touchFeld', 'pointermove', 1, -20, 40); zeiger('touchHaken', 'pointerdown', 2, 0, 0); zeiger('touchHaken', 'pointermove', 2, 30, -30); fbild(); eq(tcodes(), ['TouchHaken', 'TouchRechts']); };
    fpartie(); druck();
    G(`pause()`); eq(tcodes(), [], 'Pause'); fbild(); G(`resume()`); fbild(); eq(tcodes(), [], 'nach der Pause');
    druck(); zeiger('touchHaken', 'pointercancel', 2, 0, 0); zeiger('touchFeld', 'pointercancel', 1, 0, 0); fbild(); eq(tcodes(), [], 'Abbruch');
    druck(); frame.style.width = '390px'; frame.style.height = '844px'; G(`resize()`); fbild(); eq(tcodes(), [], 'Drehen');
  } finally { fende(); }
});
test('Finger: Online-Gast schickt Ziel, Feuer und Haken im selben Paket', () => {
  try {
    fpartie();
    G(`window.__sent = []; net = { role: 'client', connected: true, conn: { open: true, send: m => __sent.push(m) }, seq: 0, sent: [],
      lastIn: 0, lastPing: performance.now() + 1e9, jc: 0, hc: 0, fc: 0, wc: 0, w: null, clients: [], hist: [], vox: 0, voy: 0 }`);
    zeiger('touchHaken', 'pointerdown', 2, 0, 0); zeiger('touchHaken', 'pointermove', 2, 0, -30); fbild(); G(`netTick(performance.now() + 100000)`);
    let m = G(`__sent.pop()`); eq([m.h, m.hc, m.f], [true, 1, false]); ok(Math.abs(m.a + Math.PI / 2) < 0.03, 'Ziel ' + m.a);
    zeiger('touchHaken', 'pointerup', 2, 0, -30); zeiger('touchSchuss', 'pointerdown', 3, 0, 0); zeiger('touchSchuss', 'pointermove', 3, 40, 0); fbild(); G(`netTick(performance.now() + 200000)`);
    m = G(`__sent.pop()`); eq([m.h, m.f, m.fc], [false, true, 1]); ok(Math.abs(m.a) < 0.03, 'Ziel ' + m.a);
  } finally { G(`net = null`); fende(); }
});
test('Finger: „Noch mal“ geht, während der andere Daumen liegt, aber nicht gleich nach dem Ende', () => {
  try {
    fpartie(); G(`state = 'over'; showCard('over')`);
    const tipp = () => { zeiger('go', 'pointerdown', 7, 0, 0); zeiger('go', 'pointerup', 7, 0, 0); };   // ohne Klick, wie mit einem zweiten Finger
    tipp(); eq(G(`state`), 'over', 'gleich nach dem Ende');
    G(`overAt = performance.now() - 1000`); tipp(); eq(G(`state`), 'count');
    G(`pause()`); tipp(); eq(G(`state`), 'count', 'Weiter');
  } finally { fende(); }
});
test('Finger: Tipps und Tabelle erklären die Bildschirmsteuerung', () => {
  try {
    G(`window.__aktiv = window.__aktiv || Finger.aktiv; Finger.aktiv = () => true`);
    ok(G(`HINTS.every(h => !/Maus|Leertaste|taste|rechten Stick|R1/.test(hinweisText(h)))`), 'Tipps nennen Tasten');
    const t = G(`keyTable()`); ok(t.includes('Daumen') && !/<kbd>|Maus|Stick/.test(t), t);
  } finally { G(`Finger.aktiv = __aktiv`); }
});
// ---------- Fehlersuche 2026-12-22 ----------
const HK_ENDE = () => G(`net = null; myIdx = 0; setMode('dm'); setBots(3); state = 'menu'; players = []; shots = []; winner = null; showCard('menu')`);
const HK_TASTE = (sel, code) => G(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.focus({ focusVisible: true }); if (!e.matches(':focus-visible')) return 'kein Fokus'; e.dispatchEvent(new KeyboardEvent('keydown', { code: '${code}', bubbles: true, cancelable: true })); held.delete('${code}'); return state; })()`);
test('Nach dem Rundenende ändern sich die Punkte nicht mehr', () => {
  try { G(`setMode('dm'); setBots(3); startMatch(); state = 'play'; players[0].score = T.frags; endMatch(); const v = 0; window.__v = players.map(p => [p.score, p.kills, p.deaths]) + ''; die(players[0], null, 'death'); die(players[1], players[2], 'hammer')`);
    eq(G(`players.map(p => [p.score, p.kills, p.deaths]) + ''`), G(`__v`)); } finally { HK_ENDE(); }
});
test('Flagge: einen Mitspieler in den Rotstift zu ziehen gibt keinen Punkt, einen Gegner schon', () => {
  try { G(`setMode('ctf'); setBots(3); startMatch(); state = 'play'; window.__m = players.find(p => mates(p, players[0])); window.__g = players.find(p => p.i && !mates(p, players[0])); for (const q of [__m, __g]) q.lastHit = { by: 0, t: time, w: 'hook' }`);
    G(`die(__m, null, 'death')`); eq(G(`[players[0].score, __m.score]`), [0, -1]); G(`die(__g, null, 'death')`); eq(G(`players[0].score`), 1); } finally { HK_ENDE(); }
});
test('Tastatur: Enter auf einem Knopf mit Fokus startet keine Runde, sonst schon; Strg+C ändert nichts', () => {
  try { HK_ENDE();
    for (const [s, c] of [['#online', 'Enter'], ['.a-zurueck', 'Enter'], ['button[data-map]', 'Space']]) eq(HK_TASTE(s, c), 'menu', s);
    const l = G(`level`); G(`dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC', ctrlKey: true }))`); eq(G(`level`), l);
    G(`document.activeElement.blur(); dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); held.clear()`); ok(['count', 'play'].includes(G(`state`))); } finally { HK_ENDE(); }
});
test('Online: liegt „Kurz raus?“ darüber, steht die eigene Figur still', () => {
  try { G(`startMatch(); state = 'play'; ov.hidden = false; held.add('KeyD'); held.add('Mouse0'); readHuman(players[0])`); eq(G(`[players[0].right, players[0].fire]`), [false, false]);
    G(`ov.hidden = true; readHuman(players[0])`); eq(G(`[players[0].right, players[0].fire]`), [true, true]); } finally { G(`held.clear()`); HK_ENDE(); }
});
test('Online: bricht der Gastgeber die Runde ab, landet der Freund im Wartezimmer; „Zur Spiele-Lobby“ gilt ohne Demo', () => {
  try { G(`startMatch(); state = 'play'; net = { role: 'client', code: 'ABCDE', jc: 0, hc: 0, fc: 0, wc: 0, sent: [], hist: [] }; onClientData({ t: 'room', names: ['A', 'B'], you: 1, map: mapKey, mode: 'dm', total: 2, playing: false, lobby: true })`);
    eq(G(`[state, players.length, ov.hidden]`), ['lobby', 0, false]);
    ok(G(`!/DEMO && net\\.code/.test(onClientData + '')`)); } finally { HK_ENDE(); }
});
test('Online: hört der Gastgeber länger nichts, gilt keine Taste mehr als gedrückt', () => {
  const lies = alt => G(`(() => { const p = players[1]; p.ai = null; p.remote = { rin: { l: false, r: true, f: true, h: true, a: 0, jc: 0, hc: 0, fc: 0, wc: 0, w: '' }, jc: 0, hc: 0, fc: 0, wc: 0, idx: 1, inAt: performance.now() - ${alt} }; readRemote(p); return [p.right, p.fire, p.hookHeld]; })()`);
  try { G(`startMatch(); state = 'play'`); eq(lies(50), [true, true, true]); eq(lies(3000), [false, false, false]); } finally { HK_ENDE(); }
});

// ---------- Flüssig und lebendig ----------
const HK_RUNDE = (bots = 3, map = 'block') => G(`net = null; setMode('dm'); setMap('${map}'); setBots(${bots}); startMatch(); state = 'play'; countT = -1; ov.hidden = true; acc = 0; held.clear()`);
test('Zwischenbilder: gezeichnet wird zwischen den Rechenschritten, Sprünge werden nicht verwischt, danach gilt wieder der echte Stand', () => {
  try {
    HK_RUNDE(1);
    const r = G(`(() => { const [a, b] = players; mouse.x = 0; remember();
      a.x += 10; a.y += 4; b.x += 500; Object.assign(a.hook, { st: 'grab', tgt: b, x: b.x - 9, y: b.y });
      shots = [{ w: 'pistol', owner: 0, x: 118, y: 50, ox: 100, oy: 50, vx: 1, vy: 0, r: 5, life: 1 }];
      const echt = [a.x, a.y, b.x, a.hook.x, 118]; viewBegin(0.25);
      const bild = [a.x - echt[0], a.y - echt[1], b.x - echt[2], a.hook.x - b.x, shots[0].x]; viewEnd();
      return { bild, gleich: [a.x, a.y, b.x, a.hook.x, shots[0].x] + '' === echt + '' }; })()`);
    eq(r.bild.map(v => Math.round(v * 100) / 100), [-7.5, -3, 0, 0, 104.5]); ok(r.gleich, 'viewEnd stellt den Stand nicht wieder her');
  } finally { HK_ENDE(); }
});
test('Zeichnen ändert die Partie nicht: mit festem Zufall endet sie mit und ohne Bilder gleich', () => {
  const lauf = zeichnen => G(`(() => { const r0 = Math.random, ton = AC; let s = 11; AC = null; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
    try { flowCache.clear(); hintsOn = false; startMatch(); state = 'play'; players[0].ai = newAi();
      for (let k = 0; k < 480; k++) { step(DT); if (${zeichnen} && k % 4 === 0) { viewBegin(0.4); optik(1 / 30); draw(); viewEnd(); } }
      return players.map(p => [p.x, p.y, p.hp, p.score, p.wpn]) + ''; } finally { Math.random = r0; AC = ton; } })()`);
  try { HK_RUNDE(3); eq(lauf(true), lauf(false)); } finally { HK_ENDE(); }
});
test('Wegekarte: dieselben Abstände wie die einfache Breitensuche', () => {
  try {
    for (const k of G(`MAP_KEYS`)) eq(G(`(() => { setMap('${k}'); flowCache.clear(); const s = M.spawns[0], gx = Math.floor(s.x / TS), gy = Math.floor(s.y / TS), d = flowField(gx, gy);
      const frei = (x, y) => !!M.grid[y] && M.grid[y][x] !== undefined && !isSolidC(M.grid[y][x]) && M.grid[y][x] !== '^' && !(M.grid[y + 1] && M.grid[y + 1][x] === '^');
      const e = new Int16Array(d.length).fill(-1), q = [[gx, gy]]; e[gy * M.cols + gx] = 0;
      for (const [x, y] of q) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const n = (y + oy) * M.cols + x + ox;
        if (!frei(x + ox, y + oy) || e[n] >= 0 || (ox && oy && (!frei(x + ox, y) || !frei(x, y + oy)))) continue;
        e[n] = e[y * M.cols + x] + 1; q.push([x + ox, y + oy]); }
      return q.length > 200 && e.join() === d.join() && flowField(0, 0) === null; })()`), true, k);
  } finally { G(`setMap('hoehle')`); HK_ENDE(); }
});
test('Anzeigen: neu gemalt wird nur, was sich geändert hat', () => {
  try {
    HK_RUNDE(3); G(`hintsOn = false; for (let k = 0; k < 90; k++) optik(1 / 30); draw(); window.__h = 0; window.__hp = heartPath; heartPath = (...a) => { __h++; __hp(...a); }; items = []`);
    G(`draw(); draw()`); eq(G(`__h`), 0, 'Herzen ohne Änderung neu gemalt');
    G(`players[0].hp = 4; optik(1 / 60); draw()`); ok(G(`__h`) >= 10, 'verlorene Herzen nicht zu sehen');
    G(`for (let k = 0; k < 60; k++) optik(1 / 60)`); eq(G(`hud.hp.map(Math.round) + ''`), '1,1,1,1,0,0,0,0,0,0');
  } finally { G(`if (window.__hp) heartPath = __hp`); HK_ENDE(); }
});
test('Bewegung reduzieren: Anzeigen und Figuren stehen sofort richtig, kein Konfetti', () => {
  try {
    HK_RUNDE(1); G(`window.__r = Apfel.ruhig; Apfel.ruhig = () => true; optik(1 / 60); rings = []; players[0].hp = 3; players[0].want = null; players[0].wpn = 'hammer'; players[0].land = 1; optik(1 / 60)`);
    eq(G(`[hud.hp + '', hud.wx, players[0].o.sq.x, rein(3), rings.length, players[0].o.leiste]`), ['1,1,1,0,0,0,0,0,0,0', 0, 0, 1, 0, 3]);
    G(`winner = [players[0]]; siegFeier()`); eq(G(`document.querySelectorAll('.a-konfetti').length`), 0);
    eq([G(`gewonnen()`), G(`(winner = [...players], gewonnen())`), G(`(winner = [players[1]], gewonnen())`)], [true, false, false]);
  } finally { G(`Apfel.ruhig = __r`); HK_ENDE(); }
});
test('Online: beim Freund laufen die anderen Figuren gleichmäßig, auch wenn die Pakete zittern', () => {
  try {
    HK_RUNDE(1);
    const r = G(`(() => { const now0 = performance.now; let uhr = 0; tempo = 1;
      const a = [100, 100, 0, 10, 0, 1, 0, 3, [0, 0, 0, 0], 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 1, 0, 0];
      try { performance.now = () => uhr; resetRound();
        net = { role: 'client', code: 'x', rtt: 60, gap: SNAP_MS, snapAt: 0, vox: 0, voy: 0, hist: [], sent: [], seq: 0, jc: 0, hc: 0, fc: 0, wc: 0, base: Infinity, late: 0 };
        state = 'count'; const pakete = []; for (let k = 0; k < 60; k++) pakete.push({ an: 40 + k * 33 + [0, 21, 4, 17, 9][k % 5], t: k * 0.033 });
        const weg = []; let vor = null;
        for (; uhr < 1900; uhr += 1000 / 144) {
          while (pakete.length && pakete[0].an <= uhr) { const q = pakete.shift(), b = a.slice(); b[0] = 100 + q.t * 400; b[26] = 400; applySnap({ st: 1, ct: -1, mt: 100, tm: q.t, p: [a, b], s: [], it: [], e: [] }); }
          clientTick(1 / 144, uhr); viewBegin(1); const x = players[1].x; viewEnd(); if (uhr > 500) weg.push(x - vor); vor = x;
        }
        return [Math.min(...weg), Math.max(...weg)]; } finally { performance.now = now0; } })()`);
    ok(r[0] > 2.2 && r[1] < 3.4, 'je Bild ' + r.map(v => v.toFixed(2)) + ' px, gleichmäßig wären 2,78');
  } finally { G(`setTempo(tempoKey)`); HK_ENDE(); }
});
test('Handy: Beitreten geht auch dann ins Vollbild, wenn der Online-Baustein noch lädt', () => {
  G(`window.__m = [Finger.aktiv, Finger.vollbild, Apfel.wennPeer, window.Peer]; window.__voll = 0; Finger.aktiv = () => true; Finger.vollbild = () => { __voll++; };
    Apfel.wennPeer = (ja, nein, warte) => { if (warte) warte(); }; window.Peer = undefined; state = 'lobby'; showCard('online')`);
  try {
    G(`card.querySelector('#codeIn').value = 'ABC'; card.querySelector('#join').click()`); eq(G(`__voll`), 0, 'Code unvollständig');
    G(`card.querySelector('#codeIn').value = 'ABCDE'; card.querySelector('#join').click()`); eq(G(`__voll`), 1);
    ok(/lädt noch/.test(G(`card.querySelector('#status').textContent`)), 'keine Meldung, dass er lädt');
  } finally { G(`[Finger.aktiv, Finger.vollbild, Apfel.wennPeer, window.Peer] = __m; leaveOnline()`); }
});

// ---------- Waffenwechsel ----------
const HK_ART = (art, bots = 3, map = 'block') => G(`net = null; setMode('${art}'); setMap('${map}'); setBots(${bots}); hintsOn = false; startMatch(); state = 'play'; countT = -1; ov.hidden = true; acc = 0; held.clear()`);
const HK_ART_ENDE = () => { G(`setTempo('ruhig'); setMap('hoehle'); hintsOn = true; hint = null`); HK_ENDE(); };
// Was der Freund aus einem Paket des Gastgebers macht: dieselbe Runde noch einmal als Gast, Paket wie nach der Leitung (JSON)
const HK_GAST = (aendern = '') => G(`(() => { const s = JSON.parse(JSON.stringify(makeSnap())), pl = players.map(p => ({ name: p.name, ai: !!p.ai })); ${aendern}
  net = { role: 'client', code: 'ABCDE', snapAt: 0, hist: [], sent: [], seq: 0, rtt: 60, gap: 33, base: Infinity, late: 0 }; const art = mode; mode = 'dm';
  beginClient({ t: 'start', map: mapKey, tempo: 1, mode: art, you: 1, pl }); applySnap(s); })()`);
test('Waffenwechsel: jede Waffe kommt dran, nie dieselbe zweimal hintereinander, kein Scharfschützengewehr', () => {
  try {
    HK_ART('wechsel');
    const r = G(`(() => { const o = []; for (let k = 0; k < 400; k++) { o.push(wechsel.w); const n = wechsel.next; wechsel = naechsteWaffe(wechsel); if (wechsel.w !== n) return 'andere als angesagt'; } return o; })()`);
    ok(Array.isArray(r), r); ok(r.every((w, i) => w !== r[i - 1]), 'zweimal hintereinander');
    eq([...new Set(r)].sort(), ['grenade', 'hammer', 'laser', 'pistol', 'shotgun']);
    for (let i = 0; i + 5 <= r.length; i += 5) eq(new Set(r.slice(i, i + 5)).size, 5, 'Durchgang ab ' + i + ': ' + r.slice(i, i + 5));
  } finally { HK_ART_ENDE(); }
});
test('Waffenwechsel: alle 20 echten Sekunden für alle eine neue, wechseln kann niemand, auch der Computer nicht', () => {
  try {
    HK_ART('wechsel', 5); G(`setTempo('gemuetlich'); window.__w = wechsel.next; window.__alt = wechsel.w`);
    const lauf = s => G(`(() => { for (let k = 0; k < ${s} * tempo * 120; k++) { players[0].want = ORDER[k % 6]; step(DT); if (players.some(p => p.wpn !== wechsel.w || ORDER.some(w => p.has[w] !== (w === wechsel.w)))) return 'eigene Waffe nach ' + k + ' Schritten'; } return wechsel.w; })()`);
    eq(lauf(19.5), G(`__alt`)); eq(lauf(1), G(`__w`));
    G(`spawn(players[2])`); eq(G(`players[2].wpn`), G(`wechsel.w`), 'nach dem Wiedereinstieg');
  } finally { HK_ART_ENDE(); }
});
test('Waffenwechsel: Munition geht nie aus, nur Herzen und Rüstung liegen herum, in den anderen Spielarten bleibt alles wie es war', () => {
  try {
    HK_ART('wechsel');
    eq(G(`[...new Set(items.map(i => i.kind))].sort()`), ['armor', 'heart']);
    eq(G(`(() => { const p = players[0]; for (const w of ['shotgun', 'grenade', 'laser', 'pistol']) { wechsel.w = w; gleicheWaffe(p); for (let k = 0; k < 40; k++) fire(p); if (p.ammo[w] !== AMMO_MAX) return w + ' ' + p.ammo[w]; } shots = []; return 'voll'; })()`), 'voll');
    HK_ART('dm');
    eq(G(`wechsel`), null); eq(G(`items.length`), G(`M.items.length`)); eq(G(`players[0].wpn`), 'pistol');
    eq(G(`(() => { const p = players[0]; p.has.laser = true; p.wpn = 'laser'; p.ammo.laser = 3; fire(p); return p.ammo.laser; })()`), 2);
  } finally { HK_ART_ENDE(); }
});
test('Waffenwechsel: große Einblendung nur in den letzten drei Sekunden, der Tipp zum Waffenwechsel wartet', () => {
  try {
    HK_ART('wechsel');
    const hoehe = t => G(`(() => { wechsel.t = ${t}; return drawAnsage(W / 2, 82); })()`);
    eq([hoehe(12), hoehe(3.1), hoehe(2.9), hoehe(0.2)], [0, 0, 84, 84]);
    G(`hintsOn = true; hint = { i: HINTS.findIndex(h => h.eigeneWaffen), t: 0, acc: 0, okT: 0, wait: false }; stepHints(0.1)`); eq(G(`hint.wait`), true);
    HK_ART('dm'); G(`hintsOn = true; hint = { i: HINTS.findIndex(h => h.eigeneWaffen), t: 0, acc: 0, okT: 0, wait: false }; stepHints(0.1)`); eq(G(`hint.wait`), false);
  } finally { HK_ART_ENDE(); }
});
test('Waffenwechsel mit dem Finger: keine Leiste zum Umschalten, in den anderen Spielarten schon', () => {
  try {
    fpartie(); eq(G(`touchLeiste.hidden`), false);
    G(`setMode('wechsel'); startMatch(); state = 'play'`); fbild(); eq(G(`[touchLeiste.hidden, getComputedStyle(touchLeiste).display]`), [true, 'none']);
    G(`draw()`);
  } finally { fende(); HK_ART_ENDE(); }
});
test('Waffenwechsel online: der Freund sieht dieselbe Waffe, dieselbe Ansage und dieselben Sachen; Unsinn aus der Leitung zählt nicht', () => {
  try {
    HK_ART('wechsel'); G(`wechsel = { w: 'laser', next: 'hammer', rest: [], t: 2.5 }; players.forEach(gleicheWaffe); window.__items = items.length`);
    HK_GAST();
    eq(G(`[mode, modeKey, wechsel.w, wechsel.next, wechsel.t, players.every(p => p.wpn === 'laser'), items.length === __items]`), ['wechsel', 'wechsel', 'laser', 'hammer', 2.5, true, true]);
    ok(G(`drawAnsage(W / 2, 82)`) > 0, 'keine Ansage beim Freund');
    for (const ww of [`['x', 2, 1]`, `[4, 5, 1]`, `[-1, 0, 1]`, `[4, null, 1]`, `'constructor'`, `null`]) {
      G(`(() => { const s = { st: 1, ct: -1, mt: 100, tm: time, p: players.map(() => 0), s: [], it: [], e: [], ww: ${ww} }; applySnap(s); })()`);
      eq(G(`[wechsel.w, wechsel.next]`), ['laser', 'hammer'], ww);
    }
    G(`applySnap({ st: 1, ct: -1, mt: 100, tm: time, p: players.map(() => 0), s: [], it: [], e: [], ww: [4, 0, 1e9] })`); eq(G(`wechsel.t`), 20);
    G(`clientTick(0.05, performance.now())`); ok(G(`wechsel.t`) < 20, 'Zeit läuft beim Freund nicht weiter');
  } finally { HK_ART_ENDE(); }
});
test('Waffenwechsel: Computer gegen Computer endet auf jeder Karte vor der Zeit mit 10 Punkten', () => {
  try {
    for (const k of G(`MAP_KEYS`)) {
      HK_ART('wechsel', 3, k);
      const r = G(`(() => { const e = emit; emit = () => {}; tempo = 1; players[0].ai = newAi(); try { let s = 0; while (winner === null && s++ < 300 * 120) step(DT); return [Math.round(s / 120), Math.max(...players.map(p => p.score))]; } finally { emit = e; } })()`);
      ok(r[1] === 10, k + ': ' + r);
    }
  } finally { HK_ART_ENDE(); }
});

// ---------- Zeitbombe ----------
// Runde ohne Computer: Alle stehen weit auseinander, players[wer] trägt die Bombe
const HK_BOMBE = (n = 3, wer = 0) => { HK_ART('bombe', n); G(`players.forEach((p, i) => { p.ai = null; p.remote = null; Object.assign(p, { x: M.spawns[i].x, y: M.spawns[i].y, vx: 0, vy: 0, left: false, right: false, fire: false, hookHeld: false }); }); players.forEach(p => { if (p.i) p.remote = { rin: {}, inAt: performance.now() }; }); Object.assign(bombe, { by: players[${wer}], von: null, t: 10 })`); };
const traeger = () => G(`bombe.by ? bombe.by.i : -1`);
test('Zeitbombe: Berühren, Hammer und Haken geben sie weiter, zurück geht erst nach zwei Sekunden', () => {
  try {
    HK_BOMBE();
    G(`players[1].x = players[0].x + 20; players[1].y = players[0].y; stepBombe(DT)`); eq([traeger(), G(`bombe.von.i`)], [1, 0], 'Berühren');
    G(`time += 1.9; stepBombe(DT)`); eq(traeger(), 1, 'vor Ablauf der Sperre zurück');
    G(`time += 0.2; stepBombe(DT)`); eq(traeger(), 0, 'nach der Sperre nicht zurück');
    G(`Object.assign(players[1], M.spawns[1]); players[2].x = players[0].x + 45; players[2].y = players[0].y; Object.assign(players[0], { wpn: 'hammer', ax: 1, ay: 0 }); players[2].vx = 0; fire(players[0])`);
    eq([traeger(), G(`players[2].hp`)], [2, 10], 'Hammer'); ok(G(`players[2].vx`) > 100, 'Hammer schubst nicht');
    G(`time += 3; players[0].x = players[2].x + 200; players[0].y = players[2].y; Object.assign(players[2].hook, { st: 'grab', tgt: players[0], t: 0 }); players[2].hookHeld = true; stepHook(players[2], DT)`); eq(traeger(), 0, 'Haken');
    // wer sie nicht hat, gibt auch nichts weiter – und Tote bekommen sie nicht
    G(`time += 3; Object.assign(players[1].hook, { st: 'grab', tgt: players[2], t: 0 }); players[1].hookHeld = true; stepHook(players[1], DT); players[2].dead = true; zustecken(players[0], players[2])`); eq(traeger(), 0);
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe: beim Knall verliert der Träger einen Punkt, wer sie ihm zugesteckt hat, bekommt einen; ohne Absender verliert nur er', () => {
  try {
    HK_BOMBE();
    G(`bombe.von = players[2]; bombe.t = 0; stepBombe(DT)`);
    eq(G(`[players.map(p => p.score), players[0].dead, players[0].deaths, players[2].kills, bombe.by]`), [[-1, 0, 1, 0], true, 1, 1, null]);
    G(`(() => { for (let k = 0; k < 3 * 120; k++) step(DT); })()`); ok(traeger() >= 0, 'keine neue Bombe'); ok(G(`bombe.t > M.zuend - 3`), 'neue Bombe ohne volle Zeit'); eq(G(`players[0].dead`), false);
    HK_BOMBE(); G(`bombe.t = 0; stepBombe(DT)`); eq(G(`players.map(p => p.score)`), [-1, 0, 0, 0]);
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe: mit ihr in den Rotstift zählt wie der Knall, ohne sie kostet es nur einen Punkt', () => {
  try {
    HK_BOMBE(); G(`bombe.von = players[1]; players[0].lastHit = { by: 3, t: time, w: 'grenade' }; die(players[0], null, 'death')`);
    eq(G(`[players.map(p => p.score), bombe.by]`), [[-1, 1, 0, 0], null]);
    HK_BOMBE(); G(`players[2].lastHit = { by: 3, t: time, w: 'hook' }; die(players[2], null, 'death')`);
    eq([G(`players.map(p => p.score)`), traeger()], [[0, 0, -1, 0], 0]);
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe: Waffen schubsen nur, auch der zweite Scharfschuss; auf der Karte liegen nur Waffen', () => {
  try {
    HK_BOMBE(3, 3);
    G(`(() => { const p = players[1]; for (let k = 0; k < 20; k++) for (const w of ['pistol', 'grenade', 'laser', 'sniper']) hurt(p, 6, players[0], w); explode(p.x + 10, p.y, 0); })()`);
    G(`(() => { const [a, b] = players; a.x = 200; b.x = 260; a.y = b.y = 2 * TS; a.ax = 1; a.ay = 0; b.vx = b.vy = 0; for (let k = 0; k < 3; k++) beamShot(a, 210, 2 * TS, 'sniper'); })()`);
    eq(G(`[players[1].hp, players[1].dead, players[1].sniped, players[0].score]`), [10, false, 0, 0]); ok(G(`Math.hypot(players[1].vx, players[1].vy)`) > 300, 'kein Schub');
    ok(G(`items.length > 4 && items.every(i => WPN[i.kind])`), 'Herz oder Rüstung auf der Karte');
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe: wer zuerst 3 Punkte hat, gewinnt', () => {
  try {
    HK_BOMBE(); G(`players[1].score = 1; bombe.von = players[1]; bombe.t = 0; stepBombe(DT)`); eq(G(`winner`), null); HK_BOMBE(); G(`players[1].score = 2; bombe.von = players[1]; bombe.t = 0; stepBombe(DT)`); eq(G(`winner && winner.map(p => p.i)`), [1]);
    G(`showCard('over')`); ok(G(`card.textContent.includes('als Erstes 3 Punkte')`), G(`card.querySelector('p').textContent`));
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe: beim Üben gesperrt, mit Zeitbombe ist „Üben“ gesperrt, auch über die Tasten und beim Laden', () => {
  const taste = c => G(`dispatchEvent(new KeyboardEvent('keydown', { code: '${c}' })); held.clear()`), neu = !G(`UI_NEU`);
  try {
    G(`net = null; state = 'menu'; setMode('dm'); setBots(0); showCard('menu')`);
    eq(G(`(() => { const k = card.querySelector('[data-mode="bombe"]'); k.click(); return [k.disabled, modeKey, k.textContent.includes('nur mit Gegnern')]; })()`), [true, 'dm', true]);
    G(`setBots(1); showCard('menu'); card.querySelector('[data-mode="bombe"]').click()`); eq(G(`modeKey`), 'bombe');
    eq(G(`[...card.querySelectorAll('[data-bots]')].map(b => b.disabled)`), [true, false, false, false]);
    if (neu) { for (let k = 0; k < 6; k++) { taste('KeyG'); ok(G(`botCount`) > 0, 'Taste G wählt Üben'); } G(`setMode('dm'); setBots(0); showCard('menu')`); for (let k = 0; k < 6; k++) { taste('KeyS'); ok(G(`modeKey`) !== 'bombe', 'Taste S wählt die Zeitbombe'); } }
    // in der Lobby „Auffüllen: nein“: dort startet sie erst zu zweit, zurück im Menü gibt es wieder Gegner
    G(`setMode('bombe'); setBots(0); net = { role: 'host', code: 'ABCDE', connected: true, clients: [] }; state = 'lobby'; showCard('wait')`);
    eq(G(`(() => { startMatch(); return [state, card.querySelector('#start').disabled]; })()`), ['lobby', true]);
    G(`net = null; state = 'menu'; showCard('menu')`); eq(G(`[modeKey, botCount]`), ['bombe', 3]);
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe online: ist nach der Runde niemand mehr da, führt „Noch mal“ in die Lobby statt ins Leere', () => {
  try {
    HK_ART('bombe', 1); G(`net = { role: 'host', code: 'ABCDE', connected: true, clients: [] }; setBots(0); endMatch(); state = 'over'; showCard('over'); overAt = -9999; card.querySelector('#go').click()`);
    eq(G(`[state, card.querySelector('#start').disabled, card.querySelector('#status').textContent]`), ['lobby', true, 'Die Zeitbombe geht erst ab zwei Spielern.']);
    // mit Computergegnern geht es gleich weiter
    G(`setBots(1); players = roster(); state = 'over'; showCard('over'); overAt = -9999; card.querySelector('#go').click()`); eq(G(`[state, players.length]`), ['count', 2]);
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe: der Computer mit Bombe läuft auf den Nächsten zu, die anderen laufen weg', () => {
  try {
    for (const lv of ['leicht', 'mittel', 'schwer']) {
      const lauf = traegt => G(`(() => { setLevel('${lv}'); setBots(1); startMatch(); state = 'play'; const [a, b] = players, e = emit; emit = () => {}; tempo = 1; let sum = 0, n = 0;
        try { for (let k = 0; k < 12; k++) { a.ai = null; b.ai = newAi(); Object.assign(a, { x: M.spawns[k % M.spawns.length].x, y: M.spawns[k % M.spawns.length].y, vx: 0, vy: 0, dead: false });
          const t = [4, -4].map(q => a.x + q * TS).find(x => !boxHits(x, a.y, a.r) && los(a.x, a.y, x, a.y)); if (t === undefined) continue; Object.assign(b, { x: t, y: a.y, vx: 0, vy: 0, dead: false, ohneBis: 0 }); a.ohneBis = 0;
          bombe.by = ${traegt} ? b : a; bombe.von = null; bombe.t = 99; const d0 = Math.hypot(a.x - b.x, a.y - b.y); a.remote = { rin: {}, inAt: performance.now() };
          for (let i = 0; i < (${traegt} ? 360 : 200) && bombe.by === (${traegt} ? b : a); i++) step(DT); n++; sum += ${traegt} ? bombe.by === a : (bombe.by === a ? Math.hypot(a.x - b.x, a.y - b.y) : 0) - d0; } } finally { emit = e; } return sum / n; })()`);
      HK_ART('bombe', 1); const hin = lauf(true), weg = lauf(false);
      ok(hin >= 0.5, lv + ': Träger wird sie in drei Sekunden nur in ' + Math.round(hin * 100) + ' % los'); ok(weg > 60, lv + ': weicht nicht aus: ' + Math.round(weg));
    }
  } finally { G(`setLevel('mittel')`); HK_ART_ENDE(); }
});
test('Zeitbombe: Computer gegen Computer wechselt sie auf jeder Karte den Besitzer, keiner bleibt hängen', () => {
  try {
    for (const k of G(`MAP_KEYS`)) {
      HK_ART('bombe', 3, k);
      const r = G(`(() => { const e = emit, z = zustecken; let weiter = 0, steht = 0; emit = () => {}; zustecken = (p, q) => { const ja = z(p, q); weiter += ja; return ja; }; tempo = 1; players[0].ai = newAi(); const o = players.map(p => [p.x, p.y, 0]);
        try { for (let s = 0; s < 90 * 120 && winner === null; s++) { step(DT); if (s % 60 === 0) players.forEach((p, i) => { if (p.dead || Math.hypot(p.x - o[i][0], p.y - o[i][1]) > 40) o[i] = [p.x, p.y, s]; else steht = Math.max(steht, s - o[i][2]); }); }
          return [weiter, steht / 120, players.reduce((a, p) => a + p.deaths, 0)]; } finally { emit = e; zustecken = z; } })()`);
      ok(r[0] >= 5 && r[2] >= 3, k + ': weitergegeben, raus ' + r); ok(r[1] < 6, k + ': steht ' + r[1] + ' s');
    }
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe: steigt jemand auf dem Platz des Trägers ein, fängt er nicht mit ihr an', () => {
  try {
    HK_ART('bombe'); G(`net = { role: 'host', code: 'ABCDE', clients: [] }; window.__cl = { conn: { open: false }, name: 'Max', idx: -1, rin: {} }; net.clients.push(__cl); Object.assign(bombe, { by: players.find(p => p.ai), von: null, t: 3 }); joinRunning(__cl)`);
    eq([G(`__cl.idx > 0`), traeger()], [true, -1]);
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe online: der Freund sieht Träger, Restzeit und Sachen; Unsinn aus der Leitung zählt nicht', () => {
  try {
    HK_ART('bombe'); G(`Object.assign(bombe, { by: players[1], t: 7.25 }); window.__items = items.length`); HK_GAST();
    eq(G(`[mode, bombe.by.i, bombe.t, items.length === __items, bombe.by === players[myIdx]]`), ['bombe', 1, 7.25, true, true]);
    G(`optik(0.016); draw()`); ok(G(`drawAnsage(W / 2, 82)`) > 0, 'keine Einblendung, dass man sie hat');
    G(`clientTick(0.05, performance.now())`); ok(G(`bombe.t`) < 7.25, 'Zeit läuft beim Freund nicht weiter');
    for (const bo of [`[99, 5]`, `['__proto__', 5]`, `['length', 5]`, `[1.5, 5]`, `[null, 'x']`, `[-1, 1e9]`]) {
      eq(G(`(() => { applySnap({ st: 1, ct: -1, mt: 100, tm: time, p: players.map(() => 0), s: [], it: [], e: [], bo: ${bo} }); optik(0.016); draw(); return [bombe.by, bombe.t >= 0 && bombe.t <= M.zuend]; })()`), [null, true], bo);
    }
  } finally { HK_ART_ENDE(); }
});
test('Zeitbombe mit dem Finger, hell und dunkel, mit „Bewegung reduzieren“: alles wird gezeichnet', () => {
  const t0 = THEMA(), bild = () => G(`(() => { for (const w of [0, 1, null]) { bombe.by = w === null ? null : players[w]; bombe.t = 2; if (w === 1) players[1].x = M.w - players[0].x; optik(0.016); draw(); } })()`);
  try {
    HK_ART('bombe'); for (const th of ['light', 'dark']) { G(`applyTheme('${th}')`); bild(); }
    G(`window.__r = Apfel.ruhig; Apfel.ruhig = () => true`); bild(); G(`Apfel.ruhig = __r`);
    for (const [b, h] of [[844, 390], [390, 844]]) { fpartie(b, h); G(`setMode('bombe'); startMatch(); state = 'play'`); fbild(); eq(G(`touchLeiste.hidden`), false); bild(); }
  } finally { G(`if (window.__r) Apfel.ruhig = __r; applyTheme('${t0}')`); fende(); HK_ART_ENDE(); }
});
