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
       setMode('dm'); startMatch(); state = 'play'; countT = -1; ov.hidden = true; draw()`);
    ok(G(`__n`) >= 3, 'Anzeigen im Spiel nicht aus Apfel.glas: ' + G(`__n`));
  } finally { G(`if (window.__g) Apfel.glas = __g; state = 'menu'; showCard('menu'); ov.hidden = true`); }
});
test('Hakenschlag: auch ohne Demo gilt das Profil', () => {
  try {
    G(`DEMO = false; startMatch()`);
    eq(G(`players[0].name`), G(`Profil.laden().name`));
  } finally { G(`DEMO = true`); }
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
    eq(G(`document.querySelectorAll('#card .plan-tile[data-mode]').length`), 2);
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
