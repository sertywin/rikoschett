// Tests für Rauswurf (rauswurf.html?demo): Bildschirmsteuerung auf Touch-Geräten
const zeiger = (id, typ, pid, x, y) => G(`document.getElementById('${id}').dispatchEvent(new PointerEvent('${typ}',
  { pointerId: ${pid}, clientX: ${x}, clientY: ${y}, bubbles: true, pointerType: 'touch', isPrimary: ${pid === 1} }))`);
const partie = (touch = true) => G(`net = null; touchGeraet = () => ${touch}; opp = 'leicht'; startMatch(); state = 'play'; countT = 0; ov.hidden = true;
  players[0].buf = 0; players[0].dropReq = false; touchSync()`);
const taste = k => G(`btn(players[0], '${k}')`);
const touchCodes = () => G(`[...held].filter(c => c.startsWith('Touch'))`);
const ende = () => G(`touchLoslassen(); held.clear(); net = null; touchGeraet = () => false; state = 'menu'; showCard('menu'); touchSync()`);

test('Touch: nur auf Touch-Geräten und nur im Spiel', () => {
  try {
    partie(false);
    ok(G(`document.getElementById('touch').hidden`), 'ohne Touch sichtbar');
    partie(true);
    ok(!G(`document.getElementById('touch').hidden`), 'mit Touch im Spiel unsichtbar');
    G(`state = 'menu'; showCard('menu'); touchSync()`);
    ok(G(`document.getElementById('touch').hidden`), 'im Menü sichtbar');
  } finally { ende(); }
});
test('Touch: Steuerfeld läuft und fällt durch', () => {
  try {
    partie();
    zeiger('touchFeld', 'pointerdown', 1, 200, 500);
    zeiger('touchFeld', 'pointermove', 1, 140, 500);
    eq([taste('left'), taste('right')], [true, false], 'links');
    zeiger('touchFeld', 'pointermove', 1, 260, 500);
    eq([taste('left'), taste('right')], [false, true], 'rechts');
    zeiger('touchFeld', 'pointermove', 1, 200, 560);
    eq(taste('down'), true, 'runter');
    eq(G(`players[0].dropReq`), true, 'Durchfallen nicht ausgelöst');
    zeiger('touchFeld', 'pointerup', 1, 200, 560);
    eq([taste('left'), taste('right'), taste('down')], [false, false, false], 'nach dem Loslassen');
  } finally { ende(); }
});
test('Touch: Springen und Schießen gleichzeitig mit dem Steuerfeld', () => {
  try {
    partie();
    zeiger('touchFeld', 'pointerdown', 1, 200, 500);
    zeiger('touchFeld', 'pointermove', 1, 140, 500);
    zeiger('touchSprung', 'pointerdown', 2, 1000, 600);
    ok(G(`players[0].buf > 0`), 'Springen nicht ausgelöst');
    eq(taste('up'), true, 'Springen nicht gehalten');
    zeiger('touchFeuer', 'pointerdown', 3, 1100, 520);
    eq(taste('fire'), true, 'Schießen nicht gehalten');
    zeiger('touchSprung', 'pointerup', 2, 1000, 600);
    zeiger('touchFeuer', 'pointerup', 3, 1100, 520);
    eq([taste('up'), taste('fire'), taste('left')], [false, false, true], 'Knöpfe los, Feld bleibt gehalten');
  } finally { ende(); }
});
test('Touch: nichts bleibt hängen (Abbruch, Pause)', () => {
  try {
    partie();
    zeiger('touchFeld', 'pointerdown', 1, 200, 500);
    zeiger('touchFeld', 'pointermove', 1, 140, 500);
    zeiger('touchFeld', 'pointercancel', 1, 140, 500);
    eq(taste('left'), false, 'Abbruch lässt Laufen hängen');
    zeiger('touchFeuer', 'pointerdown', 3, 1100, 520);
    G(`pause()`);
    eq(touchCodes(), [], 'Pause lässt Touch-Codes hängen');
  } finally { ende(); }
});
test('Touch: Online-Gast schickt die Touch-Eingabe', () => {
  try {
    partie();
    G(`window.__sent = []; net = { role: 'client', connected: true, conn: { send: m => __sent.push(m) }, jc: 0, dc: 0 }`);
    zeiger('touchFeld', 'pointerdown', 1, 200, 500);
    zeiger('touchFeld', 'pointermove', 1, 140, 500);
    zeiger('touchSprung', 'pointerdown', 2, 1000, 600);
    G(`netTick(performance.now() + 1e5)`);
    const m = G(`__sent.filter(m => m.t === 'in').pop()`);
    ok(m, 'kein Eingabe-Paket');
    eq([m.l, m.u, m.jc], [1, 1, 1], 'Gast schickt Touch nicht: ' + JSON.stringify(m));
  } finally { ende(); }
});
test('Touch: mit Maus keine Bildschirmsteuerung, Tasten wie bisher', () => {
  try {
    partie(false);
    ok(G(`document.getElementById('touch').hidden`));
    G(`held.add('KeyA')`);
    eq(taste('left'), true);
  } finally { ende(); }
});
test('Touch: Ende mit gehaltenem Finger', () => {
  try {
    partie();
    zeiger('touchFeuer', 'pointerdown', 3, 1100, 520);
    G(`state = 'over'; showCard('over')`);
    eq(touchCodes(), [], 'Siegkarte lässt Touch-Codes hängen');
  } finally { ende(); }
});
test('Touch: Pause-Knopf im Spiel auf allen Geräten', () => {
  try {
    partie(false);
    ok(G(`!document.getElementById('touchPause').hidden && getComputedStyle(document.getElementById('touchPause')).display !== 'none'`), 'Pause-Knopf ohne Touch unsichtbar');
    G(`document.getElementById('touchPause').click()`);
    eq(G(`state`), 'pause');
    G(`touchSync()`);
    ok(G(`document.getElementById('touchPause').hidden`), 'Pause-Knopf in der Pause sichtbar');
  } finally { ende(); }
});
test('Touch: Pause-Knopf beim Online-Gast schickt Pause', () => {
  try {
    partie();
    G(`window.__sent = []; net = { role: 'client', connected: true, conn: { send: m => __sent.push(m) }, jc: 0, dc: 0 }`);
    G(`document.getElementById('touchPause').click()`);
    ok(G(`__sent.some(m => m.t === 'pause')`), 'keine Pause geschickt');
    eq(G(`state`), 'play', 'Gast pausiert lokal');
  } finally { ende(); }
});
const zuZweit = () => G(`net = null; touchGeraet = () => true; opp = 'mensch'; startMatch(); state = 'play'; countT = 0; ov.hidden = true; touchSync()`);
const ende2 = () => { G(`opp = 'leicht'`); ende(); };
const taste2 = k => G(`btn(players[1], '${k}')`);
test('Touch: zu zweit an einem Gerät hat jeder eine Bildschirmhälfte, ein Hinweis auf die Tastatur entfällt', () => {
  try {
    zuZweit();
    const r = G(`Object.fromEntries(['touchFeld', 'touchSprung', 'touchFeuer', 'touchFeld2', 'touchSprung2', 'touchFeuer2'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, [r.left, r.right]]; }))`), m = G(`innerWidth / 2`);
    for (const id of ['touchFeld', 'touchSprung', 'touchFeuer']) ok(r[id][1] > 0 && r[id][1] <= m, id + ' nicht links: ' + r[id]);
    for (const id of ['touchFeld2', 'touchSprung2', 'touchFeuer2']) ok(r[id][0] >= m && r[id][1] > 0, id + ' nicht rechts: ' + r[id]);
    ok(r.touchFeld[1] <= r.touchSprung[0] && r.touchFeld2[0] >= r.touchSprung2[1], 'Steuerfeld nicht außen');
    ok(G(`state = 'menu'; showCard('menu'); !/Rot braucht eine Tastatur/.test(card.textContent) && /linken Bildschirmhälfte/.test(keyTable())`), 'Menü erklärt die Hälften nicht');
  } finally { ende2(); }
});
test('Touch: zu zweit steuern beide gleichzeitig, jeder nur seinen Spieler', () => {
  try {
    zuZweit();
    zeiger('touchFeld', 'pointerdown', 1, 150, 600); zeiger('touchFeld', 'pointermove', 1, 90, 600);
    zeiger('touchFeld2', 'pointerdown', 2, 1130, 600); zeiger('touchFeld2', 'pointermove', 2, 1190, 600);
    eq([taste('left'), taste('right'), taste2('left'), taste2('right')], [true, false, false, true], 'Laufen');
    zeiger('touchSprung2', 'pointerdown', 3, 900, 660); zeiger('touchFeuer', 'pointerdown', 4, 460, 660);
    ok(G(`players[1].buf > 0 && !(players[0].buf > 0)`), 'Springen trifft nicht nur Rot');
    eq([taste('fire'), taste('up'), taste2('fire'), taste2('up')], [true, false, false, true], 'Knöpfe');
    zeiger('touchFeld2', 'pointermove', 2, 1130, 660);
    ok(G(`players[1].dropReq && !players[0].dropReq`), 'Durchfallen trifft nicht nur Rot');
    zeiger('touchFeld', 'pointerup', 1, 90, 600);
    eq([taste('left'), taste2('down')], [false, true], 'Loslassen von Blau nimmt Rot etwas weg');
    G(`pause()`); eq(touchCodes(), [], 'Pause lässt etwas hängen');
  } finally { ende2(); }
});
test('Touch: allein und online gibt es nur die Steuerung für einen', () => {
  try {
    zuZweit(); ok(G(`!document.getElementById('touchFeld2').hidden`));
    partie();
    eq(G(`['touchFeld2', 'touchSprung2', 'touchFeuer2'].map(id => document.getElementById(id).hidden)`), [true, true, true], 'gegen den Computer');
    G(`opp = 'mensch'; net = { role: 'client', connected: true, conn: { send() {} }, jc: 0, dc: 0 }; touchSync()`);
    ok(G(`document.getElementById('touchFeld2').hidden`), 'online');
  } finally { ende2(); }
});
test('Touch: ohne Vorgabe entscheidet das zuletzt benutzte Gerät (Finger.aktiv)', () => {
  const alt = G(`window.__alt = Finger.aktiv; String(touchGeraet)`);
  try {
    G(`touchGeraet = () => Finger.aktiv(); Finger.aktiv = () => true; net = null; opp = 'leicht'; startMatch(); touchSync()`);
    ok(!G(`document.getElementById('touch').hidden`), 'Finger benutzt, Steuerung fehlt');
    G(`Finger.aktiv = () => false; touchSync()`);
    ok(G(`document.getElementById('touch').hidden`), 'Maus benutzt, Steuerung bleibt');
  } finally { G(`Finger.aktiv = __alt`); ende(); }
});
test('Touch: gleich nach dem Ende löst ein Tipp noch kein „Noch mal“ aus, danach schon', () => {
  try {
    partie();
    G(`winner = 0; state = 'over'; showCard('over'); document.getElementById('go').click()`);
    eq(G(`state`), 'over', 'zu früher Tipp startet neu');
    G(`overAt -= 700; document.getElementById('go').click()`);
    eq(G(`state`), 'count', 'später Tipp startet nicht');
    G(`touchGeraet = () => false; winner = 0; state = 'over'; showCard('over'); document.getElementById('go').click()`);
    eq(G(`state`), 'count', 'mit der Maus muss es sofort gehen');
  } finally { ende(); }
});
test('Touch: Weiter, Noch mal und Menü gehen, während noch ein Finger liegt (kein Klick vom Browser)', () => {
  const tippe = id => { const r = G(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); zeiger(id, 'pointerdown', 7, ...r); zeiger(id, 'pointerup', 7, ...r); };
  try {
    partie(); zeiger('touchFeld', 'pointerdown', 1, 200, 500); G(`pause()`);
    tippe('go'); eq(G(`state`), 'play', 'Weiter');
    G(`winner = 0; state = 'over'; showCard('over'); overAt -= 700`); tippe('go'); eq(G(`state`), 'count', 'Noch mal');
    G(`pause()`); tippe('restart'); eq(G(`state`), 'count', 'Neu starten');
    G(`pause()`); tippe('tomenu'); eq(G(`state`), 'menu', 'Menü');
  } finally { ende(); }
});
test('Touch: in der Pause stehen die Knöpfe vor der Erklärung, die Karte beginnt oben', () => {
  try {
    const vor = () => G(`!!(document.getElementById('go').compareDocumentPosition(card.querySelector('.rw-tabelle')) & 4)`);
    partie(); G(`pause()`); ok(vor(), 'mit dem Finger');
    partie(false); G(`pause()`); ok(!vor(), 'mit Maus und Tastatur verändert');
  } finally { ende(); }
});
test('Touch: Hochformat rückt das Spielfeld nach oben, mit der Maus bleibt es in der Mitte', () => {
  const f = G('window').frameElement, alt = f.style.cssText;
  try {
    f.style.width = '390px'; f.style.height = '844px';
    const oben = () => G(`resize(); cv.getBoundingClientRect().top`);
    G(`touchGeraet = () => false`); const mitte = oben();
    G(`touchGeraet = () => true`); const hoch = oben();
    ok(Math.abs(mitte - (844 - 219.4) / 2) < 2, 'Maus: ' + mitte);
    ok(hoch < mitte - 60 && hoch > 60, 'Finger: ' + hoch);
  } finally { f.style.cssText = alt; ende(); G(`resize()`); }
});
test('Touch: Tabelle zeigt die Bildschirmsteuerung', () => {
  try {
    G(`touchGeraet = () => true`);
    const t = G(`keyTable()`);
    ok(t.includes('Steuerfeld') && !t.includes('<kbd>'), 'Tabelle mit Touch: ' + t.replace(/\s+/g, ' ').slice(0, 160));
    G(`touchGeraet = () => false`);
    ok(G(`keyTable()`).includes('<kbd>'), 'Tabelle ohne Touch verändert');
  } finally { ende(); }
});
test('Touch: Pause-Knopf geht auch, während ein anderer Finger liegt (ohne Klick)', () => {
  try {
    partie();
    zeiger('touchFeld', 'pointerdown', 1, 200, 500);
    zeiger('touchPause', 'pointerdown', 4, 30, 30);
    zeiger('touchPause', 'pointerup', 4, 30, 30);
    eq(G(`state`), 'pause', 'Tipp auf Pause bei liegendem Finger pausiert nicht');
  } finally { ende(); }
});
test('Touch: Pause-Knopf beim Online-Gast schickt genau eine Pause (Tipp und Klick)', () => {
  try {
    partie();
    G(`window.__sent = []; net = { role: 'client', connected: true, conn: { send: m => __sent.push(m) }, jc: 0, dc: 0 }`);
    zeiger('touchPause', 'pointerdown', 4, 30, 30);
    zeiger('touchPause', 'pointerup', 4, 30, 30);
    G(`document.getElementById('touchPause').click()`);   // der Klick, den der Browser nach einem Einzeltipp noch schickt
    eq(G(`__sent.filter(m => m.t === 'pause').length`), 1, 'Pause doppelt geschickt');
  } finally { ende(); }
});
test('Touch: kein Doppeltipp-Zoom auf der Seite', () => {
  eq(G(`getComputedStyle(document.body).touchAction`), 'manipulation');
});
test('Farbflächen: das Menü liegt auf dem Grund mit Farbflächen', () => {
  G(`state = 'menu'; showCard('menu')`);
  ok(G(`getComputedStyle(document.getElementById('ov')).backgroundImage.includes('radial-gradient')`), 'Menü ohne Farbflächen');
});
test('Online: eigene Zeile im Menü, nicht neben Los', () => {
  G(`net = null; state = 'menu'; showCard('menu')`);
  ok(G(`document.getElementById('online').matches('.a-zeile.mehr') && !document.getElementById('online').closest('.a-los')`), 'Online nicht als Zeile im Menü');
  eq(G(`[...document.querySelectorAll('#card .a-los button')].map(b => b.id)`), ['go'], 'neben Los steht noch etwas');
});
test('Online öffnet sich über dem Menü, nicht über dem Spielfeld', () => {
  try {
    G(`net = null; state = 'menu'; showCard('menu'); document.getElementById('online').click()`);
    eq(G(`state`), 'lobby');
    const h = G(`(() => { const h = document.getElementById('menuHinter'); return h && { sichtbar: !h.hidden, inert: h.inert, titel: (h.querySelector('h1,h2') || {}).textContent, ids: h.querySelectorAll('[id]').length, flaechen: getComputedStyle(h).backgroundImage.includes('radial-gradient') }; })()`);
    ok(h && h.sichtbar, 'Menü liegt nicht unter dem Online-Sheet');
    eq([h.inert, h.titel, h.ids], [true, 'Rauswurf', 0], 'Menü dahinter nicht still oder mit doppelten IDs');
    ok(h.flaechen, 'Menü dahinter ohne den Grund mit Farbflächen');
    G(`document.getElementById('back').click()`);
    ok(G(`document.getElementById('menuHinter').hidden`), 'Menü-Kopie bleibt nach Zurück');
    eq(G(`state`), 'menu');
  } finally { G(`net = null; state = 'menu'; showCard('menu')`); }
});
test('Beide Arenen lassen sich zeichnen, hell und dunkel (der Falz der Doppelseite hatte keine Farbe)', () => {
  const alt = G(`document.documentElement.getAttribute('data-theme')`);
  try {
    for (const t of ['light', 'dark']) for (const k of ['heft', 'doppel']) G(`applyTheme('${t}'); net = null; opp = 'leicht'; M = MAPS.${k}; startMatch(); draw()`);
  } finally { G(`M = MAPS[mapKey]; applyTheme(${JSON.stringify(alt)})`); ende(); }
});

test('Sieger bleibt, wer zuerst gewonnen hat, auch wenn er danach selbst fällt', () => {
  try { partie(false); G(`players[0].stocks = players[1].stocks = 1; ko(players[1]); ko(players[0])`); eq(G(`winner`), 0); } finally { G(`winner = -1`); ende(); }
});
test('Computer: klettert zu einem stillstehenden Gegner ganz oben und geht von der Brücke zu ihm hinunter', () => {
  const nah = (x0, y0, x1, y1, wpn) => G(`(() => { M = MAPS.doppel; opp = 'mittel'; startMatch(); state = 'play'; countT = -1; const [a, b] = players; pickT = 999;
    Object.assign(a, { x: ${x0}, y: ${y0}, inv: 0 }); Object.assign(b, { x: ${x1}, y: ${y1}, wpn: '${wpn}', ammo: 4 }); let best = 9999, t = 0; a.pct = 0;
    for (; t < 25 && a.pct === 0 && a.stocks === 3 && b.stocks === 3; t += 1 / 120) { step(1 / 120); best = Math.min(best, Math.hypot(a.x - b.x, a.y - b.y)); } return [a.pct > 0 || a.stocks < 3, Math.round(best), Math.round(t)]; })()`);
  try { for (const w of ['puster', 'schubser']) { ok(nah(1000, 300, 1000, 575, w)[0], 'oben, ' + w); ok(nah(883, 680, 941, 580, w)[0], 'Brücke, ' + w); } } finally { G(`setMap('heft')`); ende(); }
});
test('Tastatur: Enter auf einem Knopf mit Fokus startet keine Partie, sonst schon', () => {
  const t = (sel, code) => G(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.focus({ focusVisible: true }); if (!e.matches(':focus-visible')) return 'kein Fokus'; e.dispatchEvent(new KeyboardEvent('keydown', { code: '${code}', bubbles: true, cancelable: true })); held.clear(); return state; })()`);
  try { ende(); for (const s of ['[data-map="doppel"]', '[data-opp="schwer"]', '#online', '.a-zurueck']) eq(t(s, 'Enter'), 'menu', s);
    G(`document.activeElement.blur(); dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); held.clear()`); ok(G(`state`) !== 'menu', 'Leertaste startet nicht'); } finally { ende(); }
});

// ---------- Flüssigkeit und Bewegung ----------
test('Zeichnen mischt zwischen den Schritten: gleichmäßiger Weg bei 144 Bildern je Sekunde', () => {
  try {
    partie(false);
    const wege = G(`(() => { M = MAPS.doppel; opp = 'mensch'; startMatch(); state = 'play'; countT = -1; pickT = 999; const p = players[0], a = []; players[1].x = 1500;
      Object.assign(p, { x: 420, y: 700 - T.r, vx: T.run }); held.add('KeyD'); last = 1e6; acc = 0; let v = null;
      for (let i = 1; i <= 40; i++) { tick(1e6 + i * 1000 / 144, false); if (v !== null) a.push(p.zx - v); v = p.zx; } last = performance.now(); return a.slice(4); })()`);
    const soll = 340 / 144; ok(wege.every(w => Math.abs(w - soll) < 0.05), 'ungleichmäßig: ' + wege.map(w => w.toFixed(2)).join(' '));
  } finally { G(`held.clear(); setMap('heft'); last = performance.now(); acc = 0`); ende(); }
});
test('Online-Gast: zwischen zwei Schnappschüssen geht es weiter, eine Abweichung wird weich ausgeglichen, Wiedereinstieg springt', () => {
  try {
    const r = G(`(() => { partieG = (x, o = {}) => ({ t: 's', st: 'play', ct: -1, wn: -1, mp: 'heft', sh: 0, z: o.z, hs: o.hs || 0, B: [[600, 300, 1150, 0, 0, 'schubser', 0]], K: [], E: [],
        P: [[x, 502, 340, 0, 1, 0, 3, 'schubser', 6, 0, 0, 0, o.tot || 0, 0, 0, 0, 0, 0], [840, 502, 0, 0, -1, 0, 3, 'schubser', 6, 0, 0, 0, 0, 0, 0, 0, 0, 0]] });
      net = { role: 'client', connected: true, conn: { send() {} }, jc: 0, dc: 0 }; const t0 = performance.now(), p = () => players[0].zx;
      applySnap(partieG(400, { z: t0 })); net.uhr = 0; gastOrte(0, t0 + 20); const weiter = p() - 400, kugel = bullets[0].zx - 600;
      gastOrte(0, t0 + 5000); const kappe = p() - 400;
      gastOrte(0, t0); applySnap(partieG(430, { z: t0, hs: 1 })); gastOrte(0, t0 + 20); const sprung = p() - 400; gastOrte(1, t0 + 20); const danach = p();
      applySnap(partieG(900, { z: t0, hs: 1 })); gastOrte(0, t0); return { weiter, kugel, kappe, sprung, danach, weit: p() }; })()`);
    ok(Math.abs(r.weiter - 6.8) < 0.01 && Math.abs(r.kugel - 23) < 0.01, 'nicht weitergeführt: ' + JSON.stringify(r));
    ok(r.kappe < 21, 'läuft ohne Pakete endlos weiter: ' + r.kappe);
    ok(Math.abs(r.sprung) < 1 && Math.abs(r.danach - 430) < 0.1, 'Abweichung springt: ' + JSON.stringify(r));
    eq(r.weit, 900, 'weiter Sprung muss sofort gelten');
  } finally { ende(); }
});
test('Arena oder Gegner wählen lässt die Karte stehen (nur das Häkchen wechselt)', () => {
  const alt = G(`[opp, mapKey]`);
  try {
    ende(); G(`window.__h1 = card.querySelector('h1'); card.querySelector('[data-opp="schwer"]').click(); card.querySelector('[data-map="doppel"]').click()`);
    ok(G(`__h1.isConnected`), 'Karte neu gebaut');
    eq(G(`[opp, mapKey, ...[...card.querySelectorAll('.opt[aria-pressed="true"]')].map(b => b.dataset.opp || b.dataset.map)]`), ['schwer', 'doppel', 'doppel', 'schwer']);
  } finally { G(`setMap('${alt[1]}'); setOpp('${alt[0]}')`); ende(); }
});
test('Hinter dem Menü wird die Arena nicht gezeichnet, im Spiel und hinter Pause schon', () => {
  const gemalt = () => G(`(() => { const alt = g.setTransform; let n = 0; g.setTransform = function (...a) { n++; return alt.apply(this, a); }; try { tick(performance.now()); } finally { delete g.setTransform; } return n > 0; })()`);
  try {
    ende(); eq(gemalt(), false, 'im Menü'); G(`state = 'lobby'; showCard('online')`); eq(gemalt(), false, 'unter dem Online-Sheet');
    G(`backToMenu(); startMatch()`); eq(gemalt(), true, 'beim Start'); G(`state = 'pause'; showCard('pause')`); eq(gemalt(), true, 'hinter Pause');
  } finally { ende(); }
});
test('Schleife ruht im stillen Menü und kurz nach der Pause, im Spiel und mit Freund nie', () => {
  try {
    ende(); eq(G(`still()`), 250, 'im Menü'); G(`net = { role: 'host' }`); eq(G(`still()`), 0, 'mit Freund'); G(`net = null; startMatch()`); eq(G(`still()`), 0, 'im Spiel');
    G(`shake = 0; players.forEach(p => { p.flash = 0; }); pause(); lastFrame = bewegt + 500`); eq(G(`still()`), 0, 'Pause eben erst begonnen');
    G(`lastFrame = bewegt + 1500`); eq(G(`still()`), 250, 'Pause'); G(`shake = 5`); eq(G(`still()`), 0, 'Pause, Bild wackelt noch');
    // aufgewacht zählt die Wartezeit nicht als Spielzeit
    G(`shake = 0; still(); state = 'play'; countT = -1; last = performance.now() - 250; window.__t = time; frame(performance.now())`); ok(G(`time - __t`) < 0.01, 'Sprung nach dem Aufwachen');
  } finally { G(`net = null`); ende(); }
});
