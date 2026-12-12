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
test('Hakenschlag: Ende-Karte färbt Punkte in der Profilfarbe, Namen nur als Text', () => {
  G(`players[1].name = '<i>x</i>'; winner = [players[1]]; showCard('over')`);
  eq(G(`document.querySelectorAll('#card i').length`), 0);
  ok(G(`[...document.querySelectorAll('#card .dot')].some(d => d.style.getPropertyValue('--pc') === PF_TOENE['${THEMA()}'].rot)`),
    G(`[...document.querySelectorAll('#card .dot')].map(d => d.style.getPropertyValue('--pc')).join()`));
  G(`winner = null; ov.hidden = true`);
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
  // Rummel-Farben (rummel/rummel.css, Höhle --hk-luft): Platzfarben und Flächen bei Tag und bei Nacht
  const heute = { light: ['#1b7f8c', '#d63b2f', '#4f8a2b', '#b98a10', '#7d3c8c'], dark: ['#3fc3c0', '#ff6a55', '#8fd35e', '#f2c230', '#c98ae0'] };
  const bg = { light: ['#f3e4c2', '#fdf6e6'], dark: ['#161c40', '#1b2147'] };
  for (const th of ['light', 'dark']) {
    const t = G(`PF_TOENE.${th}`);
    eq(G(`FARB_REIHE.slice(0, 5)`).map(k => t[k]), heute[th]);
    const ks = G('Profil.FARBEN');
    for (const k of ks) for (const b of bg[th]) ok(kontrast(t[k], b) >= 2.2, th + ' ' + k + ' zu blass');
    for (const a of ks) for (const b of ks) if (a < b) ok(abstand(t[a], t[b]) >= 20, th + ' ' + a + '/' + b + ' zu ähnlich');
  }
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
test('Demo-Menü Gefechtsplan: Spielart und Karte als Kacheln, die Wahl kreist der Rotstift ein', () => {
  try {
    G(`net = null; setMode('dm'); setBots(3); showCard('menu')`);
    ok(G(`card.classList.contains('plan-karte')`), 'kein breites Menüblatt');
    eq(G(`document.querySelectorAll('#card .plan-tile[data-mode]').length`), 2);
    eq(G(`document.querySelectorAll('#card .plan-tile[data-map]').length`), G(`MAP_KEYS.length`));
    G(`document.querySelector('#card [data-mode="ctf"]').click()`);
    eq(G(`modeKey`), 'ctf');
    eq(G(`document.querySelector('#card [data-mode="ctf"]').getAttribute('aria-pressed')`), 'true');
    G(`Plan.abgleichen()`);
    ok(G(`!!document.querySelector('#card [data-mode="ctf"] > .plan-kreis')`), 'kein Rotstift um die Wahl');
    eq(G(`document.querySelectorAll('#card .plan-kreis').length`), 2, 'Spielart und Karte eingekreist');
    G(`document.querySelector('#card [data-bots="1"]').click()`); eq(G(`botCount`), 1);
    G(`showCard('pause')`); ok(G(`!card.classList.contains('plan-karte')`), 'Pause-Blatt ist breit');
  } finally { G(`setMode('dm'); setBots(3); state = 'menu'; ov.hidden = true`); }
});
