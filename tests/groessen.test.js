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
test('Größen: Punktestand zeigt die Figuren der Profilfarben statt der Punkte', () => {
  // Robin rot, der Zweite blau: Herz und Kugel; ohne Profil die Punkte wie heute
  G(`renderScore()`);
  eq(G(`[...document.querySelectorAll('#score svg.a-figur')].map(s => s.getAttribute('aria-label'))`), ['Herz', 'Kugel']);
  eq(G(`getComputedStyle(document.querySelector('#score > span'), '::before').content`), 'none');
  try {
    G(`localStorage.removeItem('spiele-profil'); startGame(); renderScore()`);
    eq(G(`document.querySelectorAll('#score svg.a-figur').length`), 0);
    ok(G(`getComputedStyle(document.querySelector('#score > span'), '::before').content !== 'none'`), 'ohne Profil kein Punkt');
  } finally { G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'rot'})); startGame()`); }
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
  // Apfel-Farben (apfel/apfel.js): Platzfarben und Flächen in Hell und Dunkel
  const heute = { light: ['#007AFF', '#FF3B30', '#248A3D', '#AF52DE'], dark: ['#0A84FF', '#FF453A', '#30D158', '#BF5AF2'] };
  const bg = { light: ['#FFFFFF', '#F2F2F7'], dark: ['#1C1C1E', '#2C2C2E'] };
  for (const th of ['light', 'dark']) {
    const t = G(`PF_TOENE.${th}`);
    eq(t, G(`Apfel.TOENE.${th}`), th + ': PF_TOENE weicht von Apfel.TOENE ab');
    eq(G(`FARB_REIHE.slice(0,4)`).map(k => t[k]), heute[th]);
    const ks = G('Profil.FARBEN');
    for (const k of ks) for (const b of bg[th]) ok(kontrast(t[k], b) >= 2.2, th + ' ' + k + ' zu blass');
    for (const a of ks) for (const b of ks) if (a < b) ok(abstand(t[a], t[b]) >= 20, th + ' ' + a + '/' + b + ' zu ähnlich');
  }
});
test('Größen: Apfel-Look statt Rummel (Large Title, Ränge als Liste, So geht’s als Liste)', () => {
  G(`toStart()`);
  ok(G(`!window.Rummel && !!window.Apfel`), 'Rummel noch geladen oder Apfel fehlt');
  eq(G(`[...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.getAttribute('href')).filter(h => /rummel|mali/.test(h)).length`), 0, 'Rummel-CSS oder Mali geladen:');
  eq(G(`document.querySelectorAll('.lukas, .massband, .r-lichter, .r-wegweiser').length`), 0, 'Rummel-Teile übrig:');
  ok(G(`document.querySelector('#start h1').classList.contains('a-titel')`), 'Titel ist kein Large Title');
  ok(G(`!!document.querySelector('.a-leiste .a-zurueck[href="index.html"]')`), 'kein Zurück in der Leiste');
  eq(G(`[...document.querySelectorAll('#raenge .a-zeile .g-rang')].map(e => e.textContent)`), G(`RANKS.map(r => r[2])`));
  ok(G(`document.querySelector('#start .how').classList.contains('a-liste')`), '„So geht’s“ ist keine Liste');
  eq(G(`getComputedStyle(document.body).fontFamily.includes('Mali')`), false);
});
test('Größen: Spielfläche flach, Griff als Slider-Knopf, Ergebnis und Ende als Sheet', () => {
  G(`document.querySelector('input[name=mode][value="1"]').checked = true; startGame()`);
  // immer beide Designs: GitHub läuft hell, ein Rechner mit dunklem Windows dunkel
  const th = THEMA();
  try {
    for (const [t, farbe] of [['light', 'rgb(255, 255, 255)'], ['dark', 'rgb(44, 44, 46)']]) {
      G(`Thema.anwenden('${t}')`);
      eq(G(`getComputedStyle(document.getElementById('stage')).backgroundColor`), farbe, 'Spielfläche ' + t + ':');
    }
  } finally { G(`Thema.anwenden('${th}')`); }
  const knopf = G(`(() => { const r = document.querySelector('#svg .knob').getBoundingClientRect(); return [Math.round(r.width), getComputedStyle(document.querySelector('#svg .knob')).fill]; })()`);
  ok(Math.abs(knopf[0] - 28) <= 1, 'Griff ist ' + knopf[0] + ' px statt 28');
  eq(knopf[1], 'rgb(255, 255, 255)');
  eq(G(`document.querySelectorAll('#svg .knob-ring').length`), 0, 'Birnenring am Griff übrig');
  G(`lockIn()`);
  ok(G(`document.getElementById('revealUi').classList.contains('a-sheet')`), 'Ergebnis ist kein Sheet');
  G(`round = ROUNDS - 1; next()`);
  ok(G(`!!document.querySelector('#end .a-sheet')`), 'Ende ist kein Sheet');
  G(`toStart()`);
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
test('Touch: Tastenhinweis auf Touch-Geräten aus, Hover nur mit Mauszeiger', () => {
  const r = G(`(() => { let keys = false; const raus = [];
    const geh = (regeln, media) => { for (const x of regeln) {
      if (x.media) geh(x.cssRules, media + ' ' + (x.conditionText || x.media.mediaText));
      else if (x.selectorText) {
        if (/pointer:\\s*coarse/.test(media) && /hover:\\s*none/.test(media) && x.selectorText.includes('.keys') && x.style.display === 'none') keys = true;
        if (x.selectorText.includes(':hover') && !/hover:\\s*hover/.test(media)) raus.push(x.selectorText);
      } } };
    for (const sh of document.styleSheets) if (!sh.href) geh(sh.cssRules, '');
    return { keys, raus }; })()`);
  ok(r.keys, 'Tastenhinweis bleibt auf Touch-Geräten');
  eq(r.raus, [], 'Hover außerhalb von (hover: hover)');
});
const zeigerK = (typ, x = 0) => G(`document.getElementById('plus').dispatchEvent(new PointerEvent('${typ}', { pointerId: 7, bubbles: true, pointerType: 'touch', clientX: ${x} }))`);
test('Touch: Plus gedrückt halten wiederholt, ein Tipp zählt einmal', () => {
  // Spielraum nach oben: das Motiv ist zufällig, nahe am größten erlaubten Maß würde setK den Schritt kappen
  G(`document.querySelector('input[name=mode][value="1"]').checked = true; startGame(); cur.kMax = k * 100; window.__k0 = k`);
  const faktor = () => Math.round(Math.log(G(`k / __k0`)) / Math.log(1.02) * 100) / 100;
  try {
    G(`window.__t0 = performance.now()`);
    zeigerK('pointerdown');
    eq(faktor(), 1, 'Druck macht nicht genau einen Schritt');
    // erste Wiederholung 400 ms nach dem Druck (der Druck liegt Bruchteile einer Millisekunde nach __t0)
    ok(G(`halten.naechste - __t0 >= 400 && halten.naechste - __t0 < 420`), 'Wiederholung nicht nach 400 ms geplant');
    G(`window.__n = halten.naechste; halteSchritt(__n - 100)`); eq(faktor(), 1, 'vor 400 ms schon wiederholt');
    G(`halteSchritt(__n)`); eq(faktor(), 2, 'nach 400 ms nicht wiederholt');
    G(`halteSchritt(__n + 80)`); eq(faktor(), 3, 'nicht alle 80 ms');
    zeigerK('pointerup');
    G(`halteSchritt(__n + 1000)`); eq(faktor(), 3, 'nach dem Loslassen weiter');
    // der Klick, den der Browser nach dem Loslassen schickt (detail 1), zählt nicht noch einmal, auch nach langem Halten
    G(`document.getElementById('plus').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))`); eq(faktor(), 3, 'Klick nach dem Halten zählt doppelt');
    // Finger rutscht vom Knopf: Wiederholung hört auf
    G(`window.__t0 = performance.now(); window.__k0 = k`);
    zeigerK('pointerdown'); zeigerK('pointerleave');
    G(`halteSchritt(__t0 + 1000)`); eq(faktor(), 1, 'nach dem Verlassen weiter');
    // Tastatur (Klick ohne Zeiger davor): genau ein Schritt
    G(`window.__k0 = k; document.getElementById('plus').click()`); eq(faktor(), 1, 'Klick ohne Zeiger');
  } finally { G(`halten = null`); }
});
// Finger spielen: in der Seite gilt Finger.aktiv() als wahr und <html> trägt a-touch-aktiv, Fenster in Handygröße
const mitFinger = (w, h, fn) => {
  const alt = frame.style.cssText;
  G(`window.__aktiv = Finger.aktiv; Finger.aktiv = () => true; document.documentElement.classList.add('a-touch-aktiv')`);
  frame.style.width = w + 'px'; frame.style.height = h + 'px';
  try { fn(); } finally {
    frame.style.cssText = alt;
    G(`Finger.aktiv = __aktiv; document.documentElement.classList.remove('a-touch-aktiv'); drag = null; toStart()`);
  }
};
const runde = m => G(`document.querySelector('input[name=mode][value="${m}"]').checked = true; startGame(); relayout()`);
for (const [w, h] of [[844, 390], [667, 375], [390, 844], [320, 568], [1024, 768], [768, 1024]])
  test(`Touch: eine Runde passt ohne Scrollen auf ${w}×${h}`, () => mitFinger(w, h, () => {
    runde(2);
    const r = G(`(() => { const b = id => document.getElementById(id).getBoundingClientRect(); return { hoch: document.documentElement.scrollHeight, breit: document.documentElement.scrollWidth, lock: b('lock').bottom, plus: b('plus').height, buehne: [b('stage').width, b('stage').height] }; })()`);
    ok(r.hoch <= h && r.breit <= w, 'Seite scrollt: ' + r.breit + '×' + r.hoch);
    ok(r.lock <= h, 'Festlegen unter dem Rand'); ok(r.plus >= 44, 'Plus zu klein: ' + r.plus);
    ok(r.buehne[0] >= 280 && r.buehne[1] >= 200, 'Spielfläche zu klein: ' + r.buehne);
  }));
for (const [w, h] of [[844, 390], [667, 375], [1024, 768]])
  test(`Touch: das Ergebnis passt auf ${w}×${h}, Weiter ist sofort zu sehen`, () => mitFinger(w, h, () => {
    runde(2); G(`lockIn(); bereit(); lockIn(); relayout(); document.getAnimations().forEach(a => a.effect.getTiming().iterations === Infinity || a.finish())`);
    const r = G(`(() => { const b = document.getElementById('next').getBoundingClientRect(); return { hoch: document.documentElement.scrollHeight, u: b.bottom, r: b.right, l: document.getElementById('lines').getBoundingClientRect().top - document.getElementById('revealUi').getBoundingClientRect().top }; })()`);
    ok(r.hoch <= h, 'Seite scrollt: ' + r.hoch); ok(r.u <= h && r.r <= w, 'Weiter außerhalb'); ok(r.l >= 8, 'Ergebnis oben abgeschnitten');
  }));
test('Touch: neben dem Griff anfassen verändert die Größe nicht, ziehen schon; ein zweiter Finger stört nicht', () => mitFinger(667, 375, () => {
  runde(1);
  const zieh = (typ, id, x, y) => G(`(() => { const p = new DOMPoint(${x}, ${y}); (document.elementFromPoint(p.x, p.y) || stage).dispatchEvent(new PointerEvent('${typ}', { pointerId: ${id}, clientX: p.x, clientY: p.y, bubbles: true, pointerType: 'touch' })); })()`);
  G(`window.__cap = stage.setPointerCapture; window.__has = stage.hasPointerCapture; window.__c = new Set(); stage.setPointerCapture = i => __c.add(i); stage.hasPointerCapture = i => __c.has(i)`);
  try {
    // neu würfeln, solange der Griff so nah am Rand sitzt, dass die Stelle daneben nicht mehr auf der Spielfläche liegt
    const lage = () => G(`(() => { const r = document.querySelector('.knob').getBoundingClientRect(), s = stage.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [x, y, x + 23 < s.right && y - 23 > s.top]; })()`);
    let g = lage(); for (let i = 0; i < 50 && !g[2]; i++) { runde(1); g = lage(); }
    const k0 = G('k');
    zieh('pointerdown', 1, g[0] + 22, g[1] - 22); eq(G('drag && drag.which'), 'size', 'Griff von außen nicht zu fassen');
    zieh('pointermove', 1, g[0] + 22, g[1] - 22); ok(Math.abs(G('k') / k0 - 1) < 0.002, 'Größe springt beim Anfassen: ' + G('k') / k0);
    zieh('pointermove', 1, g[0] + 2, g[1] + 2); const k1 = G('k'); ok(k1 < k0, 'Ziehen ohne Wirkung');
    zieh('pointerdown', 2, g[0] - 5, g[1] + 10); zieh('pointermove', 2, 50, 300); eq(G('k'), k1, 'zweiter Finger zieht mit');
    zieh('pointerup', 2, 50, 300); ok(G('!!drag'), 'zweiter Finger beendet das Ziehen');
    zieh('pointerup', 1, g[0], g[1]); ok(!G('drag'), 'Ziehen endet nicht');
  } finally { G(`stage.setPointerCapture = __cap; stage.hasPointerCapture = __has`); }
}));
test('Touch: Doppeltipp auf Festlegen legt nicht für beide fest', () => mitFinger(390, 844, () => {
  runde(2); G(`letzterTipp = -Infinity`);
  G(`$('lock').click(); $('lock').click()`); eq(G(`[cur.step, cur.phase]`), [1, 'gib']);
  G(`$('bereit').click()`); eq(G(`cur.phase`), 'gib', 'Doppeltipp nimmt auch das Blatt weg');
  G(`letzterTipp -= 600; $('bereit').click(); letzterTipp -= 600; $('lock').click()`); eq(G(`cur.phase`), 'reveal');
  G(`$('next').click()`); eq(G(`round`), 0, 'Ergebnis übersprungen');
}));
test('Großer Bildschirm: Menü größer und breiter, weniger leere Fläche', () => {
  const alt = [frame.style.width, frame.style.height];
  try {
    frame.style.width = '1600px'; frame.style.height = '1000px';
    G(`toStart()`);   // vorher lief im Test ein Spiel: zurück ins Startmenü
    const r = G(`(() => { const c = document.getElementById('start'), cs = getComputedStyle(c); return { zoom: +cs.zoom, breite: c.getBoundingClientRect().width * (+cs.zoom || 1) }; })()`);
    ok(r.zoom >= 1.1, 'Menü nicht größer: zoom ' + r.zoom);
    ok(r.breite >= 1100, 'Menü schmal: ' + Math.round(r.breite));
  } finally { frame.style.width = alt[0]; frame.style.height = alt[1]; }
});
test('Gehaltenes Enter legt nicht mehrmals fest', () => {
  G(`net = null; document.querySelector('input[name=mode][value="2"]').checked = true; startGame()`);
  G(`document.activeElement.blur(); for (let i = 0; i < 12; i++) dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: i > 0, cancelable: true }))`);
  eq(G(`[round, cur.phase, cur.step]`), [0, 'gib', 1]); G(`toStart()`);
});
test('Online: Namen und Farben vom Gastgeber gelten auch ohne Demo', () => {
  const dm = G(`DEMO`);
  try {
    G(`DEMO = false; net = { role: 'guest', me: 0, n: 2, code: 'ABCDE', connected: true, guests: new Map() }`);
    G(`(() => { const d = buildDeck(); acceptStart({ deck: d.map(([a, b]) => [a.name, b.name]), params: d.map(() => ({ pr: 0.9, sf: 0.6 })), n: 2, you: 1, pf: [['Ben', 'lila'], ['Robin', 'rot']] }); })()`);
    eq(G(`[who(0).name, who(1).name, pfPlaetze && pfPlaetze[0].farbe]`), ['Ben', 'Du', 'lila']);
  } finally { G(`DEMO = ${dm}; net = null; mode = 1; toStart()`); }
});
test('Touch: der Griff deckt sehr kleine Dinge nicht zu', () => mitFinger(390, 844, () => {
  for (let i = 0; i < 25; i++) { runde(2); G(`setK(cur.kMin)`);
    const r = G(`(() => { const g = document.querySelector('.item.live').getBoundingClientRect(), n = document.querySelector('.knob').getBoundingClientRect(), x = n.left + n.width / 2, y = n.top + n.height / 2, r = n.width / 2;
      return Math.hypot(g.left - x, g.bottom - y) > r; })()`); ok(r, 'Runde ' + i + ' ganz verdeckt'); }
}));
test('Spielabend an einem Gerät: Namen, Farben und Sieger zu zweit; allein zählt nicht', () => {
  G(`net = null; Profil.geraetEnde(); Profil.geraetLeute([{ name: 'Anna', farbe: 'lila' }, { name: 'Max', farbe: 'gelb' }])`);
  try {
    G(`document.querySelector('input[name=mode][value="2"]').checked = true; startGame()`);
    eq(G(`[who(0).name, who(1).name, pfPlaetze[0].farbe, pfPlaetze[1].farbe]`), ['Anna', 'Max', 'lila', 'gelb']);
    const ende = (a, b) => { runde(2); G(`lockIn(); bereit(); lockIn(); totals = [${a}, ${b}]; finish()`); };
    const punkte = () => G(`Profil.geraetStand(Profil.geraetLaden()).map(x => x.name + ' ' + x.punkte)`);
    ende(300, 500); eq(punkte(), ['Max 1', 'Anna 0']);
    ende(400, 400); eq(punkte(), ['Max 1', 'Anna 0'], 'Unentschieden'); eq(G(`Profil.geraetLaden().liste[0].text`), 'Unentschieden');
    G(`document.querySelector('input[name=mode][value="1"]').checked = true; startGame()`); ok(G(`pfPlaetze === null || !pfPlaetze[1] || pfPlaetze[1].name === null`), 'allein mit Abend-Namen');
  } finally { G(`Profil.geraetEnde(); toStart()`); }
});
// ---------- Runde am Tisch ----------
const amTisch = (art, stufe = 'augenmass') => { G(`tischSetzen({ n: ${art.length}, art: [...'${art}'].map(x => x === 'c' ? 'computer' : 'mensch'), stufe: '${stufe}' })`); runde(2); };
const tischZurueck = () => G(`Profil.geraetEnde(); tischSetzen({ n: 2, art: [], stufe: 'augenmass' }); document.querySelector('input[name=mode][value="1"]').checked = true; toStart(); syncMode()`);
const rundeZuEnde = () => G(`(() => { while (cur.phase !== 'reveal') cur.phase === 'gib' ? bereit() : lockIn(); })()`);
test('Tisch: gespeicherte Auswahl – Unbrauchbares wird ersetzt, „2“ von früher heißt zwei Menschen', () => {
  const p = t => G(`(() => { const t = tischPruefen(${t}); return [t.n, t.art.join(), t.stufe]; })()`), vier = 'mensch,mensch,mensch,mensch';
  for (const t of ['null', '7', '"x"', '[]', '{ n: 9, art: "computer", stufe: "toString" }', '{ n: "3", art: [1, null, {}] }']) eq(p(t), [2, vier, 'augenmass'], t);
  eq(p(`{ n: 2, art: ['computer', 'computer', 'mensch'], stufe: 'daumen' }`), [2, 'mensch,computer,mensch,mensch', 'daumen'], 'kein Mensch am Tisch');
  eq(p(`{ n: 3, art: ['computer', 'computer', 'mensch'], stufe: 'zollstock' }`), [3, 'computer,computer,mensch,mensch', 'zollstock']);
});
test('Tisch: Menü – Plätze und Computer wählen, der letzte Mensch bleibt, die Wahl bleibt gespeichert', () => {
  tischZurueck();
  try {
    const klick = x => G(`document.querySelector('#tisch input[name=${x}]').click()`);
    ok(G(`$('tisch').hidden`), 'Tisch bei „Allein“ zu sehen');
    G(`document.querySelector('input[name=mode][value="2"]').click()`);
    const bild = () => G(`[...document.querySelectorAll('#tisch [data-platz]:not([hidden])')].map(z => z.querySelector('.n').textContent + ' ' + z.querySelector('input:checked').value + (z.querySelector('input:disabled') ? ' fest' : ''))`);
    ok(G(`!$('tisch').hidden && $('howRunden').textContent.startsWith('8 Runden')`)); eq(bild().map(x => x.split(' ').pop()), ['mensch', 'mensch']);
    ok(G(`[...document.querySelectorAll('input[name=stufe]')].every(x => x.disabled)`), 'Stufe ohne Computer wählbar');
    klick('platz1][value=computer'); eq(bild(), ['Du mensch fest', 'Computer computer']);
    klick('platz0][value=computer'); eq(bild(), ['Du mensch fest', 'Computer computer'], 'letzter Mensch weg');
    klick('plaetze][value="4"'); klick('platz3][value=computer'); klick('stufe][value=zollstock');
    eq(bild().slice(1), ['Computer 1 computer', 'Spieler 3 mensch', 'Computer 2 computer']);
    ok(G(`$('howRunden').textContent.startsWith('5 Runden')`)); eq(G(`document.querySelector('#raenge .a-wert').textContent`), 'ab 450');
    eq(G(`JSON.parse(localStorage.getItem('groessen-tisch'))`), { n: 4, art: ['mensch', 'computer', 'mensch', 'computer'], stufe: 'zollstock' });
    G(`document.querySelector('input[name=mode][value="1"]').click()`); ok(G(`$('tisch').hidden && $('howRunden').textContent.startsWith('8 Runden')`)); eq(G(`document.querySelector('#raenge .a-wert').textContent`), 'ab 720');
  } finally { tischZurueck(); }
});
test('Tisch: Übergabeblatt nur zwischen verschiedenen Menschen, wer zuletzt dran war, fängt an', () => {
  try {
    amTisch('mcmm');
    const zu = () => G(`!$('uebergabe').hidden`);
    eq(G(`[runden, deck.length, totals.length]`), [5, 5, 4]); eq(G(`cur.order`), [0, 2, 3]); ok(!zu(), 'Blatt vor dem Ersten');
    G(`setK(cur.kTrue * 0.8); lockIn()`); ok(zu()); ok(G(`$('uebergabeText').textContent`).startsWith('Gib das Gerät an Spieler 3'), G(`$('uebergabeText').textContent`));
    eq(G(`[k === cur.kStart, cur.phase, $('play').inert, cur.guesses[1]]`), [true, 'gib', true, null], 'Schätzung noch zu sehen oder Computer schon fertig');
    G(`window.__k = k; setK(k * 0.9); setKweich(k * 0.9); lockIn()`); eq(G(`[k === __k, cur.step]`), [true, 1], 'unter dem Blatt bedienbar');
    G(`document.activeElement.blur(); dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }))`); ok(!zu(), 'Enter'); eq(G(`[cur.phase, $('play').inert]`), ['guess', false]);
    G(`lockIn(); bereit()`); eq(G(`$('lock').textContent`), 'Festlegen'); G(`lockIn()`);
    ok(!zu(), 'Blatt vor der Auflösung'); eq(G(`cur.phase`), 'reveal');
    eq(G(`[cur.order.length, document.querySelectorAll('.item.guess').length, document.querySelectorAll('.tag').length, $('lines').children.length]`), [4, 4, 4, 4]);
    eq(G(`new Set([...document.querySelectorAll('.item.guess')].map(x => getComputedStyle(x).stroke)).size`), 4, 'nicht vier Farben');
    G(`next()`); eq(G(`cur.order`), [3, 2, 0]); ok(!zu(), 'Blatt vor dem, der das Gerät schon hat');
    amTisch('cm'); eq(G(`[runden, cur.order.join(), who(1).name, $('turn').textContent]`), [8, '1', 'Du', '']);
    G(`lockIn()`); eq(G(`[cur.phase, $('uebergabe').hidden, Number.isFinite(cur.guesses[0])]`), ['reveal', true, true]);
  } finally { tischZurueck(); }
});
test('Tisch: die drei Stufen liegen deutlich auseinander, nichts verlässt die Bühne', () => {
  const punkte = s => G(`(() => { let a = 0; for (let i = 0; i < 6000; i++) a += score(computerFaktor('${s}'), 1); return a / 6000; })()`);
  const [d, a, z] = ['daumen', 'augenmass', 'zollstock'].map(punkte);
  ok(d > 50 && d < 65, 'Pi mal Daumen: ' + d); ok(a > 73 && a < 83, 'Augenmaß: ' + a); ok(z > 89 && z < 96, 'Zollstock: ' + z);
  const gross = G(`(() => { let g = 0; for (let i = 0; i < 6000; i++) g += computerFaktor('daumen') > 1; return g / 6000; })()`); ok(gross > 0.46 && gross < 0.54, 'einseitig: ' + gross);
  try { amTisch('mccc', 'daumen'); eq(G(`(() => { for (let i = 0; i < 500; i++) { const kk = computerK(); if (!(kk >= cur.kMin && kk <= cur.kMax)) return kk; } return 'ok'; })()`), 'ok'); } finally { tischZurueck(); }
});
test('Tisch: ganze Partie zu viert, Siegersatz, Bewertung nur für Menschen, Computer ohne Konfetti', () => {
  try {
    amTisch('mcmc'); for (let i = 0; i < 5; i++) { rundeZuEnde(); if (i < 4) G(`next()`); }
    eq(G(`[$('next').textContent, history.length]`), ['Ergebnis', 5]); eq(G(`totals.every((t, p) => t === history.reduce((a, h) => a + h.pts[p], 0))`), true);
    G(`next()`); eq(G(`[$('end').hidden, $('ratings').children.length, document.querySelectorAll('#sumHead th').length]`), [false, 2, 6]);
    const satz = (art, t) => { amTisch(art); G(`totals = ${JSON.stringify(t)}`); return G(`tischErgebnis()`); };
    eq(satz('mm', [300, 500]), 'Spieler 2 gewinnt, 500 zu 300!'); eq(satz('mm', [400, 400]), 'Unentschieden, 400 zu 400!');
    eq(satz('mc', [500, 300]), 'Du hast gewonnen, 500 zu 300!'); eq(satz('mc', [300, 500]), 'Der Computer gewinnt, 500 zu 300!');
    eq(satz('mcc', [300, 200, 400]), 'Computer 2 gewinnt mit 400 Punkten, du hast 300.'); eq(satz('mcc', [410, 200, 400]), 'Du hast gewonnen, 410 Punkte!');
    eq(satz('mmm', [1, 2, 3]), 'Spieler 3 gewinnt mit 3 Punkten!'); eq(satz('mmc', [3, 2, 3]), 'Unentschieden an der Spitze, 3 Punkte!');
    G(`window.__kf = Apfel.konfetti; window.__kn = 0; window.__st = window.setTimeout; Apfel.konfetti = () => { __kn++; }; window.setTimeout = (f, ms) => ms === 380 ? (f(), 0) : __st(f, ms)`);
    try {
      amTisch('mc'); rundeZuEnde(); G(`totals = [1, 2]; finish()`); eq(G(`__kn`), 0, 'Konfetti für den Computer');
      amTisch('mc'); rundeZuEnde(); G(`totals = [2, 1]; finish()`); eq(G(`__kn`), G(`bewegt()`) ? 1 : 0, 'Konfetti für den Menschen');
    } finally { G(`Apfel.konfetti = __kf; window.setTimeout = __st`); }
  } finally { tischZurueck(); }
});
test('Tisch: Profil für den ersten Menschen, freie Farben für alle anderen', () => {
  const alt = G(`localStorage.getItem('spiele-profil')`);
  try {
    G(`localStorage.setItem('spiele-profil', JSON.stringify({ id: 'aaaaaaaaaaaa', name: 'Robin', farbe: 'rot' }))`);
    amTisch('cmcm'); eq(G(`[0, 1, 2, 3].map(p => who(p).name)`), ['Computer 1', 'Robin', 'Computer 2', 'Spieler 4']);
    eq(G(`pfPlaetze[1].farbe`), 'rot'); eq(G(`new Set(pfPlaetze.map(x => x.farbe)).size`), 4);
    amTisch('cm'); eq(G(`[who(1).name, pfPlaetze[1].farbe]`), ['Du', 'rot']);
  } finally { G(alt === null ? `localStorage.removeItem('spiele-profil')` : `localStorage.setItem('spiele-profil', ${JSON.stringify(alt)})`); tischZurueck(); }
});
test('Tisch im Spielabend: nur Partien zwischen genau zwei Menschen zählen', () => {
  G(`Profil.geraetEnde(); Profil.geraetLeute([{ name: 'Anna', farbe: 'lila' }, { name: 'Max', farbe: 'gelb' }])`);
  try {
    const ende = (art, t) => { amTisch(art); rundeZuEnde(); G(`totals = ${JSON.stringify(t)}; finish()`); return G(`Profil.geraetLaden().liste.length`); };
    eq(ende('mc', [100, 500]), 0, 'Sieg des Computers gezählt'); eq(ende('mc', [500, 100]), 0, 'Sieg gegen den Computer gezählt');
    eq(ende('mmc', [500, 100, 0]), 0, 'zwei Menschen mit Computer gezählt'); eq(ende('mmm', [500, 100, 0]), 0, 'zu dritt gezählt');
    G(`toStart()`); ok(G(`!$('tischHinweis').hidden`), 'kein Hinweis'); G(`tischSetzen({ n: 2 })`); ok(G(`$('tischHinweis').hidden`), 'Hinweis zu zweit');
    eq(G(`[...document.querySelectorAll('#tisch [data-platz]:not([hidden]) .n')].map(x => x.textContent)`), ['Anna', 'Max'], 'Paarung im Menü');
    eq(ende('mm', [500, 100]), 1); eq(G(`Profil.geraetLaden().liste[0].text`), 'Anna');
  } finally { tischZurueck(); }
});
test('Tisch: neu geöffnet gilt die gespeicherte Runde, im Spielabend sitzen zuerst die zwei Gewählten da', async () => {
  const lade = async () => { const f = document.createElement('iframe'); f.style.cssText = 'width:900px;height:700px'; f.src = frame.contentWindow.location.pathname; document.body.appendChild(f);
    await new Promise(r => { f.onload = r; }); const e = f.contentWindow.eval(`[document.querySelector('input[name=mode]:checked').value, tisch.n, tisch.art.slice(0, tisch.n).join(), $('tisch').hidden]`); f.remove(); return JSON.parse(JSON.stringify(e)); };
  const alt = G(`localStorage.getItem('groessen-mode')`);
  try {
    G(`Profil.geraetEnde(); localStorage.setItem('groessen-mode', '2'); localStorage.removeItem('groessen-tisch')`); eq(await lade(), ['2', 2, 'mensch,mensch', false], '„Zu zweit“ von früher');
    G(`localStorage.setItem('groessen-tisch', '{kaputt')`); eq(await lade(), ['2', 2, 'mensch,mensch', false], 'kaputter Speicher');
    G(`localStorage.setItem('groessen-tisch', JSON.stringify({ n: 3, art: ['mensch', 'computer', 'mensch'] }))`); eq(await lade(), ['2', 3, 'mensch,computer,mensch', false]);
    G(`Profil.geraetLeute([{ name: 'Anna', farbe: 'lila' }, { name: 'Max', farbe: 'gelb' }])`); eq(await lade(), ['2', 2, 'mensch,mensch', false], 'Paarung');
  } finally { G(alt === null ? `localStorage.removeItem('groessen-mode')` : `localStorage.setItem('groessen-mode', '${alt}')`); tischZurueck(); }
});
for (const [w, h] of [[390, 844], [844, 390], [320, 568], [1024, 768]])
  test(`Tisch: zu viert passt alles auf ${w}×${h} (Menü, Blatt, Auflösung, Tabelle)`, () => mitFinger(w, h, () => {
    try {
      G(`document.querySelector('input[name=mode][value="2"]').click()`); amTisch('mcmc'); G(`toStart()`);
      eq(G(`[...document.querySelectorAll('#tisch .a-segmente span, #start .plan-s')].filter(e => e.scrollWidth > e.clientWidth || e.getClientRects().length > 1).map(e => e.textContent)`), [], 'abgeschnitten');
      ok(G(`document.documentElement.scrollWidth`) <= w, 'Menü zu breit');
      runde(2); G(`relayout()`); ok(G(`document.documentElement.scrollHeight`) <= h, 'Runde scrollt');
      G(`lockIn()`); const b = G(`(() => { const r = $('bereit').getBoundingClientRect(); return [r.bottom, r.height]; })()`); ok(b[0] <= h && b[1] >= 44, 'Bereit: ' + b);
      G(`bereit(); lockIn(); relayout(); document.getAnimations().forEach(a => a.effect.getTiming().iterations === Infinity || a.finish())`);
      const l = G(`[$('lines').lastElementChild.getBoundingClientRect().bottom, $('revealUi').getBoundingClientRect().bottom]`); if (h > 380 && w > 320) ok(l[0] <= l[1] + 14, 'vierte Schätzung nicht zu sehen: ' + l);
      G(`round = runden - 1; next()`); ok(G(`document.querySelector('#end table').scrollWidth <= document.querySelector('.g-tabelle').clientWidth`), 'Tabelle abgeschnitten');
    } finally { tischZurueck(); }
  }));
test('Tisch: Namensschilder liegen auch bei gleichen Schätzungen nebeneinander', () => {
  try {
    amTisch('mmmm'); G(`(() => { while (cur.phase !== 'reveal') { if (cur.phase === 'gib') bereit(); setK(cur.kTrue); lockIn(); } })()`);
    const o = G(`Object.values(namenOrte(1)).map(p => [p.x, p.y])`);
    for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) ok(Math.hypot(o[i][0] - o[j][0], o[i][1] - o[j][1]) > 18, 'Schilder ' + j + ' und ' + i);
  } finally { tischZurueck(); }
});
test('Tisch: wer beim Festlegen noch zieht, verschiebt dem Nächsten nichts', () => {
  try {
    amTisch('mm'); G(`setK(k); window.__cap = stage.hasPointerCapture; stage.hasPointerCapture = () => true`);
    const zieh = () => G(`stage.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, clientX: 300, clientY: 200 }))`), griff = () => G(`drag = { which: 'ref', dx: 0, dy: 0, id: 7 }`);
    griff(); G(`lockIn(); window.__pos = JSON.stringify(pos)`); zieh(); eq(G(`JSON.stringify(pos) === __pos`), true, 'unter dem Blatt'); G(`bereit()`); zieh(); eq(G(`JSON.stringify(pos) === __pos`), true, 'beim Nächsten');
    griff(); G(`lockIn()`); eq(G(`[cur.phase, drag]`), ['reveal', null]);
  } finally { G(`stage.hasPointerCapture = __cap; drag = null`); tischZurueck(); }
});
for (const [w, h] of [[390, 844], [844, 390]])
  test(`Tisch: Schilder bleiben auf der Bühne und verdecken das Maß nicht (${w}×${h})`, () => mitFinger(w, h, () => {
    try {
      amTisch('mmmm');
      // schmal und hoch neben dem Rand; hoch bis unter die Decke; niedrig und breit
      for (const [ref, tar, q] of [['Burj Khalifa', 'Petronas Towers', [0.87, 1.14, 1.11, 0.89]], ['Mensch', 'Giraffe', [1.55, 1.56, 1.57, 1.58]], ['Freiheitsstatue (mit Sockel)', 'Empire State Building (mit Antenne)', [1.5, 1.55, 1.6, 0.7]]]) {
        const r = G(`(() => { const d = n => ITEMS.find(x => x.name === n); deck[0] = [d('${ref}'), d('${tar}')]; round = 0; startRound(); relayout();
          const q = ${JSON.stringify(q)}; while (cur.phase !== 'reveal') { if (cur.phase === 'gib') bereit(); setK(cur.kTrue * q[currentPlayer()]); lockIn(); }
          enth = null; relayout(); render(); const b = e => e.getBoundingClientRect(), s = b($('stage')), t = [...document.querySelectorAll('.tag circle')].map(b), m = b(document.querySelector('.pill-text'));
          return [t.every(x => x.top > s.top - 1 && x.right < s.right + 1), t.every(x => x.right < m.left + 1 || x.left > m.right - 1 || x.bottom < m.top + 1 || x.top > m.bottom - 1)]; })()`);
        eq(r, [true, true], ref + ' / ' + tar);
      }
    } finally { tischZurueck(); }
  }));
// ---------- Bewegung ----------
test('Ziehen ändert nur die Lage: dieselben Teile bleiben stehen, die Größe sitzt sofort', () => {
  runde(1); G(`window.__teil = document.querySelector('.item.live'); setK(k * 1.05)`);
  ok(G(`__teil === document.querySelector('.item.live')`), 'Bühne beim Ziehen neu aufgebaut');
  ok(G(`__teil.getAttribute('transform').includes('scale(' + k + ')')`), 'Größe nicht direkt am Finger'); G(`toStart()`);
});
test('Auflösung: der Umriss wächst von der Schätzung zur echten Größe, die Punkte stehen am Ende richtig', () => {
  runde(1); G(`cur.kMax = cur.kTrue * 3; setK(cur.kTrue * 0.5); lockIn()`);
  if (!G(`bewegt()`)) return;   // „Bewegung reduzieren“ auf diesem Rechner
  const mass = t => G(`(() => { enthBild(enth.t0 + ${t}); return +/scale\\(([\\d.e-]+)\\)/.exec(document.querySelector('.item.truth').getAttribute('transform'))[1] / cur.kTrue; })()`);
  ok(Math.abs(mass(0) - 0.5) < 0.01, 'beginnt nicht bei der Schätzung'); const m = mass(650); ok(m > 0.55 && m < 0.98, 'wächst nicht: ' + m);
  ok(Math.abs(mass(5000) - 1) < 1e-9, 'endet nicht bei der echten Größe'); ok(G(`enth === null`));
  G(`next()`); eq(G(`[round, cur.phase, document.querySelector('#score b').dataset.w]`), [1, 'guess', '' + G(`totals[0]`)], 'Weiter mitten in der Bewegung');
  G(`toStart()`);
});
test('Auflösung: schnell zum Ergebnis, hinter dem Endblatt steht sie fertig', () => {
  runde(1); G(`cur.kMax = cur.kTrue * 3; setK(cur.kTrue * 0.5); lockIn(); show('end')`);
  eq(G(`[teile.truth.style.opacity || '1', teile.pille.style.opacity || '1', teile.pille.lastElementChild.textContent === measure(cur.tar, cur.tar.size)]`), ['1', '1', true]); G(`toStart()`);
});
test('Neue Runde: das alte Paar gleitet als stille Kopie weg, das neue ist sofort bedienbar', () => {
  runde(1); G(`lockIn(); next()`);
  if (G(`bewegt()`)) ok(G(`!!document.querySelector('.stage .geist') && getComputedStyle(document.querySelector('.stage .geist')).pointerEvents === 'none'`), 'keine Kopie');
  G(`lockIn()`); eq(G(`cur.phase`), 'reveal'); eq(G(`document.querySelectorAll('.stage .geist').length`), 0); G(`toStart()`);
});
test('aufräumen', () => { G(`net = null; mode = 1`); speicherLeeren(); });
