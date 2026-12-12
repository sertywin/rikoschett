// Tests für Größen schätzen mit Profil (groessen.html?demo)
const CSSV = v => G(`getComputedStyle(document.documentElement).getPropertyValue('${v}').trim()`);
const THEMA = () => G(`document.documentElement.dataset.theme`);
test('Speicher leeren', () => { speicherLeeren(); G(`net = null`); });
test('Größen: Demo-Menü Gefechtsplan – „Wer spielt?“ als drei Kacheln, Los unten', () => {
  eq(G(`document.querySelectorAll('#start .pick .plan-tile[data-plan="wer"]').length`), 3);
  ok(G(`document.getElementById('go').classList.contains('plan-go')`), 'Los-Knopf ohne Gefechtsplan-Aussehen');
  eq(G(`document.getElementById('start').lastElementChild.id`), 'goWrap');
  G(`document.querySelector('#start .pick input[value="online"]').click()`);
  ok(G(`!document.getElementById('online').hidden`), 'Online-Kachel öffnet den Online-Teil nicht');
  G(`document.querySelector('#start .pick input[value="1"]').click()`);
  ok(G(`document.getElementById('online').hidden`), 'Allein schließt den Online-Teil nicht');
});
test('Größen: ohne Profil heutige Farben', () => {
  G(`profilFarben([null,null,null,null])`);
  eq(CSSV('--p1'), G(`PF_TOENE[document.documentElement.dataset.theme].blau`));
  eq(CSSV('--p2'), G(`PF_TOENE[document.documentElement.dataset.theme].rot`));
});
test('Größen: Profil färbt Platz 1, Name in der Wertung', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'orange'}))`);
  G(`document.querySelector('input[name=mode][value="2"]').checked = true; startGame()`);
  eq(G(`who(0).name`), 'Robin'); eq(G(`who(1).name`), 'Spieler 2');
  eq(CSSV('--p1'), G(`PF_TOENE[document.documentElement.dataset.theme].orange`));
  eq(CSSV('--p2'), G(`PF_TOENE[document.documentElement.dataset.theme].rot`));
});
test('Größen: Rot als Profilfarbe – der Zweite wird blau', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'rot'})); startGame()`);
  eq(CSSV('--p1'), G(`PF_TOENE[document.documentElement.dataset.theme].rot`));
  eq(CSSV('--p2'), G(`PF_TOENE[document.documentElement.dataset.theme].blau`));
});
test('Größen: allein heißt man weiter „Du“, in der Profilfarbe', () => {
  G(`document.querySelector('input[name=mode][value="1"]').checked = true; startGame()`);
  eq(G(`who(0).name`), 'Du');
  eq(CSSV('--p2'), G(`PF_TOENE[document.documentElement.dataset.theme].rot`));
});
test('Größen: Hell/Dunkel nimmt den passenden Ton der Profilfarbe', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'gelb'})); document.querySelector('input[name=mode][value="2"]').checked = true; startGame()`);
  const t0 = THEMA(), t1 = t0 === 'dark' ? 'light' : 'dark';
  try {
    G(`applyTheme('${t1}')`);
    eq(CSSV('--p1'), G(`PF_TOENE['${t1}'].gelb`));
  } finally { G(`applyTheme('${t0}')`); }
  eq(CSSV('--p1'), G(`PF_TOENE['${t0}'].gelb`));
});
test('Größen: Namen nur als Text (Wertung, Kopfzeile)', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'<i>x</i>',farbe:'gelb'})); startGame(); renderScore(); render()`);
  eq(G(`document.querySelectorAll('#score i, #turn i').length`), 0);
  ok(G(`document.getElementById('turn').textContent.includes('<i>x</i>')`), G(`document.getElementById('turn').textContent`));
});
test('Größen: auch ohne Demo gilt das Profil', () => {
  try {
    G(`DEMO = false; startGame()`);
    eq(G(`who(0).name`), G(`Profil.laden().name`));
  } finally { G(`DEMO = true`); }
});
test('Größen: Farbtöne heutig, lesbar, unterscheidbar', () => {
  // Rummel-Farben (rummel/rummel.css): Platzfarben und Flächen bei Tag und bei Nacht
  const heute = { light: ['#1b7f8c', '#d63b2f', '#4f8a2b', '#7d3c8c'], dark: ['#3fc3c0', '#ff6a55', '#8fd35e', '#c98ae0'] };
  const bg = { light: ['#fdf6e6', '#f4e7c9'], dark: ['#1b2147', '#151a3b'] };
  for (const th of ['light', 'dark']) {
    const t = G(`PF_TOENE.${th}`);
    eq(G(`FARB_REIHE.slice(0,4)`).map(k => t[k]), heute[th]);
    const ks = G('Profil.FARBEN');
    for (const k of ks) for (const b of bg[th]) ok(kontrast(t[k], b) >= 2.2, th + ' ' + k + ' zu blass');
    for (const a of ks) for (const b of ks) if (a < b) ok(abstand(t[a], t[b]) >= 20, th + ' ' + a + '/' + b + ' zu ähnlich');
  }
});
test('Größen online: Freund sieht Namen und Farben vom Gastgeber, sich selbst als „Du“', () => {
  G(`mode = 'online'; net = { role: 'guest', me: 1, n: 2, code: 'ABCDE', present: new Set([0, 1]) };
     profilAusStart([['Robin', 'pink'], ['Max', 'blau']])`);
  eq(G(`who(0).name`), 'Robin'); eq(G(`who(1).name`), 'Du');
  eq(CSSV('--p1'), G(`PF_TOENE[document.documentElement.dataset.theme].pink`));
  G(`profilAusStart([['X', 'tuerkis'], 7])`);
  eq(G(`who(0).name`), 'Dein Freund');
});
test('Größen online: Gastgeber verteilt die Farben (doppelt → frei)', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'lila'}));
     net = { role: 'host', me: 0, n: 2, code: 'ABCDE', present: new Set([0, 1]), guests: new Map([[1, { slot: 1, pf: { id: 'bbbbbbbbbbbb', name: 'Max', farbe: 'lila' } }]]) }`);
  eq(G(`profilFuerStart()`), [['Robin', 'lila'], ['Max', 'rot']]);
  eq(G(`net.pf.map(x => x.id)`), ['aaaaaaaaaaaa', 'bbbbbbbbbbbb']);
});
test('Größen online: Sieg meldet den Namen, Gleichstand –, nur mit Sitz', () => {
  G(`mode = 'online'; totals = [500, 300]; profilErgebnis()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0, 'ohne Sitz keine Meldung');
  G(`Profil.setzeSitz('ABCDE', Profil.laden()); profilErgebnis()`);
  let e = G(`Profil.ergebnisseHolen('ABCDE')`);
  eq(e.map(x => x.text), ['Robin']); eq(e[0].sieger, ['aaaaaaaaaaaa']); eq(e[0].spiel, 'groessen');
  G(`totals = [300, 300]; profilErgebnis()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x => x.text + '|' + x.sieger.length)`), ['–|0']);
  G(`profilAbbruch()`); eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0, 'nach einer Meldung kein –');
  G(`net.gemeldet = false; profilAbbruch(); profilAbbruch()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x => x.text)`), ['–']);
});
test('aufräumen', () => { G(`net = null; mode = 1`); speicherLeeren(); });
