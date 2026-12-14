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
