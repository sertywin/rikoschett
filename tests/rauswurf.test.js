// Tests für Rauswurf (rauswurf.html?demo): Bildschirmsteuerung auf Touch-Geräten
const zeiger = (id, typ, pid, x, y) => G(`document.getElementById('${id}').dispatchEvent(new PointerEvent('${typ}',
  { pointerId: ${pid}, clientX: ${x}, clientY: ${y}, bubbles: true, pointerType: 'touch', isPrimary: ${pid === 1} }))`);
const partie = (touch = true) => G(`net = null; touchGeraet = () => ${touch}; opp = 'leicht'; startMatch(); state = 'play'; countT = 0; ov.hidden = true;
  players[0].buf = 0; players[0].dropReq = false; touchSync()`);
const taste = k => G(`btn(players[0], '${k}')`);
const touchCodes = () => G(`[...held].filter(c => c.startsWith('Touch'))`);
const ende = () => G(`touchLoslassen(); pauseGetippt = -Infinity; held.clear(); net = null; touchGeraet = () => false; state = 'menu'; showCard('menu'); touchSync()`);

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
test('Touch: zu zweit am Touch-Gerät Hinweis auf die Tastatur', () => {
  try {
    G(`net = null; opp = 'mensch'; touchGeraet = () => true; state = 'menu'; showCard('menu')`);
    ok(G(`!!document.getElementById('zweitTastatur')`), 'Hinweis fehlt');
    G(`touchGeraet = () => false; showCard('menu')`);
    ok(G(`!document.getElementById('zweitTastatur')`), 'Hinweis ohne Touch');
  } finally { G(`opp = 'leicht'`); ende(); }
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
