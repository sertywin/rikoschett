// Tests für Formklau mit Profil (../formklau/index.html?demo, lädt ../rikoschett/profil.js)
const ROBIN = (farbe = 'rot') => G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'${farbe}'}))`);
test('Speicher leeren', () => { speicherLeeren(); G(`net = null`); });
test('Formklau: ohne Profil wie heute', () => {
  G(`startMatch('2p')`);
  eq(G(`players[0].name`), 'Spieler 1'); eq(G(`players[0].color`), G(`COLORS[0].c`)); eq(G(`players[1].color`), G(`COLORS[1].c`));
});
test('Formklau: ohne Demo wie heute (auch mit Profil)', () => {
  ROBIN('lila');
  try {
    G(`DEMO = false; demoOn = false; startMatch('2p')`);
    eq(G(`players[0].name`), 'Spieler 1'); eq(G(`players[0].color`), G(`COLORS[0].c`));
  } finally { G(`DEMO = true; demoOn = true`); }
});
test('Formklau: Profil – Name und Farbe, Bot in anderer Farbe', () => {
  ROBIN('blau');
  G(`startMatch('bot')`);
  eq(G(`players[0].name`), 'Robin'); eq(G(`players[0].color`), G(`COLORS[0].c`));
  ROBIN('rot');
  G(`startMatch('bot')`);
  eq(G(`players[0].name`), 'Robin'); eq(G(`players[0].color`), G(`PF_TOENE[themeName].rot.c`));
  ok(G(`players[0].color !== players[1].color`), 'gleiche Farbe');
  eq(G(`players[1].color`), G(`PF_TOENE[themeName].blau.c`));
  ok(G(`players[1].name.startsWith('Bot · ')`));
});
test('Formklau: Hell/Dunkel nimmt den passenden Ton der Profilfarbe', () => {
  ROBIN('pink'); G(`startMatch('2p')`);
  const t0 = G(`themeName`), t1 = t0 === 'dark' ? 'light' : 'dark';
  try { G(`applyTheme('${t1}')`); eq(G(`players[0].color`), G(`PF_TOENE['${t1}'].pink.c`)); eq(G(`players[0].ink`), G(`PF_TOENE['${t1}'].pink.ink`)); }
  finally { G(`applyTheme('${t0}')`); }
  eq(G(`players[0].color`), G(`PF_TOENE['${t0}'].pink.c`));
  eq(G(`players[1].color`), G(`COLORS[1].c`), 'Spieler 2 behält Rot');
});
test('Formklau online: heißt der Freund mit Namen, man selbst bleibt „Du“', () => {
  G(`net = { role: 'client', code: 'ABCDE', connected: true, gotSnap: true }; players = [makePlayer(0, false), makePlayer(1, false)]; mode = 'online'; setOnlineNames();
     onNetData({ t: 'pf', l: [['Max', 'gruen'], ['Robin', 'rot']] })`);
  eq(G(`players[0].name`), 'Max'); eq(G(`players[1].name`), 'Du');
  eq(G(`players[0].color`), G(`PF_TOENE[themeName].gruen.c`));
  winnerTest();
  G(`onNetData({ t: 'pf', l: [['X', 'tuerkis'], 7] })`);
  eq(G(`players[0].name`), 'Freund'); eq(G(`players[0].color`), G(`COLORS[0].c`));
  G(`net = null`);
});
// in der Demo (einheitliche Oberfläche) stehen die Ansagen ohne Ausrufezeichen, sonst wie bisher
function winnerTest() {
  const bang = G(`typeof UI_NEU !== 'undefined' && UI_NEU`) ? '' : '!';
  G(`winner = players[1]`); eq(G(`winLine(true)`), 'Du gewinnst' + bang); G(`winner = players[0]`); eq(G(`winLine(true)`), 'Max gewinnt' + bang); G(`winner = null`);
}
test('Formklau online: Gastgeber verteilt die Farben (doppelt → frei)', () => {
  ROBIN('lila');
  G(`window.__out = []; net = { role: 'host', code: 'ABCDE', connected: true, conn: { open: true, send: m => __out.push(m) } }; startMatch('online');
     onNetData({ t: 'pf', p: { id: 'bbbbbbbbbbbb', name: 'Max', farbe: 'lila' } })`);
  eq(G(`__out.filter(m => m.t === 'pf').pop().l`), [['Robin', 'lila'], ['Max', 'rot']]);
  eq(G(`players.map(p => p.name)`), ['Du', 'Max']);
  ok(G(`players[0].color !== players[1].color`));
});
test('Formklau online: Sieg nur mit Sitz, mit Namen; Abbruch nur ohne Meldung', () => {
  G(`winRound(Object.assign(players[0], { wins: 2 }))`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0, 'ohne Sitz keine Meldung');
  G(`Profil.setzeSitz('ABCDE', Profil.laden()); startMatch('online'); players[1].wins = 2; winRound(players[1])`);
  const e = G(`Profil.ergebnisseHolen('ABCDE')`);
  eq(e.map(x => x.text), ['Max']); eq(e[0].sieger, ['bbbbbbbbbbbb']); eq(e[0].spiel, 'formklau');
  G(`profilAbbruch()`); eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0);
  G(`net.gemeldet = false; profilAbbruch(); profilAbbruch()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x => x.text)`), ['–']);
  G(`net = null; state = 'menu'`);
});
test('Formklau: ohne profil.js läuft das Spiel', () => {
  try {
    G(`PF = null; startMatch('2p')`);
    eq(G(`players[0].name`), 'Spieler 1'); eq(G(`players[0].color`), G(`COLORS[0].c`));
  } finally { G(`PF = window.Profil`); }
});
test('Formklau: Farbtöne heutig, lesbar, unterscheidbar', () => {
  for (const th of ['light', 'dark']) {
    const t = G(`PF_TOENE.${th}`), p = G(`THEMES.${th}.p`), bg = G(`THEMES.${th}.paper`);
    eq([t.blau, t.rot], p);
    const ks = G('Profil.FARBEN');
    for (const k of ks) { ok(kontrast(t[k].c, bg) >= 2.2, th + ' ' + k); ok(kontrast(t[k].ink, bg) >= 3, th + ' ' + k + ' ink'); eq(t[k].rgb, G(`Profil.hexRgb('${t[k].c}')`)); }
    for (const a of ks) for (const b of ks) if (a < b) ok(abstand(t[a].c, t[b].c) >= 20, th + ' ' + a + '/' + b);
  }
});
test('aufräumen', () => { G(`net = null; state = 'menu'`); speicherLeeren(); });
