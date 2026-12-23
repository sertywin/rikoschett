// Tests für die Controller-Menübedienung (Apfel.controller in apfel/apfel.js), auf der Startseite.
// Der Controller wird vorgetäuscht: navigator.getGamepads liefert window.__pads, die Tests schalten Knöpfe
// und rufen Apfel.controller.schritt(zeit) selbst auf (keine echte Bildschleife).
const PAD = `window.__pads=[{id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)',connected:true,index:0,mapping:'standard',
  buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}];
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__pads});`;
let uhr = 1000;
const schritt = (ms = 16) => { uhr += ms; G(`Apfel.controller.schritt(${uhr})`); };
const halte = (i, an, pad = 0) => G(`__pads[${pad}].buttons[${i}].pressed=${an}; __pads[${pad}].buttons[${i}].value=${an ? 1 : 0}`);
const druecke = (i, pad = 0) => { halte(i, true, pad); schritt(); halte(i, false, pad); schritt(); };
const fokus = () => G(`document.activeElement && document.activeElement !== document.body ? (document.activeElement.id || document.activeElement.className || document.activeElement.tagName) : null`);
// Fokuswechsel zählen: der Test-iframe hat keinen Fensterfokus, focusin feuert dort nicht; activeElement aber schon
let wechsel = 0;
const merke = () => { G(`window.__akt = document.activeElement`); };
const zaehle = () => { if (G(`window.__akt !== document.activeElement`)) { wechsel++; merke(); } return wechsel; };
const klasse = () => G(`document.documentElement.classList.contains('a-controller-fokus')`);
// Testknopf oben auf der Seite mit Zählern für Klick und Escape
const TESTKNOPF = `(() => { const b = document.createElement('button'); b.id = 'tk'; b.textContent = 'Test';
  b.style.cssText = 'position:fixed;left:300px;top:300px;z-index:99'; window.__klicks = 0; window.__esc = 0;
  b.addEventListener('click', () => __klicks++); b.addEventListener('keydown', e => { if (e.key === 'Escape') __esc++; });
  document.body.appendChild(b); b.focus(); })()`;

// zuerst: spätere Prüfungen wandern durch die Lobby und laden den Baustein damit schon
test('Online-Baustein: lädt erst bei Bedarf; wartet mehreres, zählt der letzte Aufruf; fehlt er, geht es beim nächsten Mal neu', async () => {
  const alt = G(`window.Peer`);
  G(`window.Peer = undefined; window.__pl = []; window.__ce = document.createElement;
     document.createElement = function (n) { const e = __ce.call(document, n); if (n === 'script') Object.defineProperty(e, 'src', { set() { e.setAttribute('src', 'lib/gibt-es-nicht.js'); } }); return e; };`);
  const bis = async f => { for (let i = 0; i < 200 && !f(); i++) await new Promise(r => setTimeout(r, 25)); };
  try {
    ok(!G(`document.querySelector('script[src*="peerjs"]')`), 'schon beim Laden der Seite gestartet');
    G(`Apfel.wennPeer(() => __pl.push('ja'), () => __pl.push('nein'), () => __pl.push('warte'))`);
    eq(G(`__pl`), ['warte']); await bis(() => G(`__pl.length`) > 1); eq(G(`__pl`), ['warte', 'nein'], 'ohne Netz');
    G(`document.createElement = __ce; delete document.createElement; __pl.length = 0`);
    G(`Apfel.wennPeer(() => __pl.push('eins')); Apfel.wennPeer(() => __pl.push('zwei')); Apfel.wennPeer()`);
    await bis(() => G(`__pl.length`) > 0); await new Promise(r => setTimeout(r, 50)); eq(G(`__pl`), ['zwei'], 'letzter Aufruf');
    eq(G(`typeof window.Peer`), 'function'); G(`Apfel.wennPeer(() => __pl.push('sofort'))`); eq(G(`__pl.length`), 2, 'da: gleich ausführen');
  } finally { G(`delete document.createElement`); frame.contentWindow.Peer = alt; }
});
test('Controller: ohne Controller passiert nichts', () => {
  G(`Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]})`);
  G(`document.activeElement && document.activeElement.blur()`);
  schritt();
  eq(G('Apfel.controller.verbunden()'), null);
  ok(!klasse(), 'Controller-Fokus ohne Controller');
  eq(fokus(), null, 'Fokus ohne Controller gesetzt');
});
test('Controller: Name gekürzt, Meldung beim Verbinden', () => {
  G(PAD);
  G(`dispatchEvent(new Event('gamepadconnected'))`);
  eq(G('Apfel.controller.verbunden()'), 'Xbox Wireless Controller');
  ok(G(`[...document.querySelectorAll('.a-meldung')].some(m => m.textContent === 'Controller verbunden' && m.getAttribute('role') === 'status')`), 'keine Meldung');
});
test('Controller: Steuerkreuz runter fokussiert und wandert nach unten', () => {
  G(`document.activeElement && document.activeElement.blur(); scrollTo(0, 0)`);
  druecke(13);
  ok(fokus(), 'erster Druck setzt keinen Fokus');
  ok(klasse(), 'Klasse a-controller-fokus fehlt');
  const oben = G(`document.activeElement.getBoundingClientRect().top`);
  druecke(13);
  ok(G(`document.activeElement.getBoundingClientRect().top`) > oben, 'Fokus nicht nach unten gewandert');
});
test('Controller: A klickt, B schickt Escape in einem offenen Fenster', () => {
  G(TESTKNOPF);
  druecke(0);
  eq(G('__klicks'), 1, 'A');
  G(`(() => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.id = 'tbdlg';
    d.style.cssText = 'position:fixed;left:40px;top:40px;z-index:99;background:#fff';
    d.innerHTML = '<button id="tbk">x</button>'; document.body.appendChild(d); window.__escD = 0;
    const b = document.getElementById('tbk'); b.addEventListener('keydown', e => { if (e.key === 'Escape') __escD++; }); b.focus(); })()`);
  try { druecke(1); eq(G('__escD'), 1, 'B'); }
  finally { G(`document.getElementById('tbdlg').remove(); document.getElementById('tk').focus()`); }
});
test('Controller: Start drückt Los', () => {
  G(`(() => { const d = document.createElement('div'); d.className = 'a-los'; d.id = 'tl';
    d.innerHTML = '<button class="a-knopf" id="tlos">Los</button>'; document.body.appendChild(d);
    window.__los = 0; document.getElementById('tlos').addEventListener('click', () => __los++); })()`);
  druecke(9);
  eq(G('__los'), 1);
  G(`document.getElementById('tl').remove()`);
});
test('Controller: Wiederholung beim Halten', () => {
  G(`document.getElementById('tk').focus()`); merke(); wechsel = 0;
  halte(13, true);
  schritt(0); eq(zaehle(), 1, 'sofort');
  schritt(300); eq(zaehle(), 1, 'nach 300 ms');
  schritt(120); eq(zaehle(), 2, 'nach 420 ms');
  schritt(120); eq(zaehle(), 3, 'nach 540 ms');
  halte(13, false); schritt();
  eq(zaehle(), 3, 'nach dem Loslassen');
});
test('Controller: menue(false) schaltet ab, gehaltener Knopf zählt nach dem Einschalten nicht', () => {
  G(`document.getElementById('tk').focus(); __klicks = 0`);
  G('Apfel.controller.menue(false)');
  druecke(13);
  eq(fokus(), 'tk', 'Fokus trotz abgeschaltetem Menü bewegt');
  halte(0, true); schritt();
  G('Apfel.controller.menue(true)');
  schritt();
  eq(G('__klicks'), 0, 'gehaltenes A hat nach dem Einschalten geklickt');
  halte(0, false); schritt();
  druecke(0);
  eq(G('__klicks'), 1, 'neues A klickt nicht');
});
test('Controller: Zeiger nimmt den Controller-Fokus weg', () => {
  druecke(13);
  ok(klasse());
  G(`document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
  ok(!klasse(), 'Klasse bleibt nach pointerdown');
  eq(G('Apfel.controller.zuletzt()'), 'andere');
});
test('Controller: fokussiertes Element verschwindet', () => {
  G(TESTKNOPF);
  G(`document.getElementById('tk').remove()`);
  druecke(13);
  ok(G(`document.activeElement !== document.body && document.activeElement.isConnected`), 'kein Fokus nach dem Verschwinden');
});
test('Controller: Unsichtbares und Verdecktes bekommt nie den Fokus', () => {
  G(`(() => { const h = document.createElement('div'); h.id = 'tunsichtbar';
    h.innerHTML = '<button id="u1" hidden>a</button><button id="u2" style="visibility:hidden">b</button><button id="u3" class="away">c</button>';
    document.body.appendChild(h); })()`);
  G(`document.activeElement && document.activeElement.blur(); scrollTo(0, 0)`);
  const verboten = ['u1', 'u2', 'u3'];
  for (let i = 0; i < 40; i++) { druecke(13); ok(!verboten.includes(fokus()), 'unsichtbar fokussiert: ' + fokus()); }
  for (let i = 0; i < 40; i++) { druecke(15); ok(!verboten.includes(fokus()), 'unsichtbar fokussiert: ' + fokus()); }
  G(`document.getElementById('tunsichtbar').remove()`);
  G(`(() => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.id = 'tdlg';
    d.style.cssText = 'position:fixed;left:40px;top:40px;z-index:99;background:#fff;padding:8px';
    d.innerHTML = '<button id="d1">eins</button><br><button id="d2">zwei</button>'; document.body.appendChild(d);
    document.getElementById('d1').focus(); })()`);
  for (let i = 0; i < 20; i++) { druecke(13); ok(G(`document.getElementById('tdlg').contains(document.activeElement)`), 'Fokus hat das Fenster verlassen'); }
  G(`document.getElementById('tdlg').remove()`);
});
test('Controller: zweiter Controller bedient auch', () => {
  G(`__pads.push({id:'DualSense Wireless Controller',connected:true,index:1,mapping:'standard',
    buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]})`);
  G(TESTKNOPF);
  druecke(0, 1);
  eq(G('__klicks'), 1);
  G(`__pads.pop()`);
});
test('Controller: Trennen während gehaltener Richtung', () => {
  G(`document.getElementById('tk').focus()`); merke(); wechsel = 0;
  halte(13, true);
  schritt(0);
  eq(zaehle(), 1);
  G(`window.__alt = __pads; __pads = []`);
  schritt(500); zaehle(); schritt(500);
  eq(zaehle(), 1, 'Wiederholung läuft nach dem Trennen weiter');
  G(`__pads = __alt; __pads[0].buttons[13].pressed = false; __pads[0].buttons[13].value = 0`);
  schritt();
});
test('Controller: Tastatur bleibt unberührt', () => {
  G(`document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
  G(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true }))`);
  ok(!klasse(), 'Pfeiltaste setzt Controller-Fokus');
  eq(G('Apfel.controller.zuletzt()'), 'andere');
});
test('Controller: B ohne offenes Fenster schickt kein Escape', () => {
  G(TESTKNOPF);
  druecke(1);
  eq(G('__esc'), 0, 'B ohne Menü oder Sheet hat Escape geschickt');
  G(`document.getElementById('tk').remove()`);
});
test('Controller: Schalter in einer Zeile sind nach unten erreichbar', () => {
  G(`(() => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.id = 'tzeilen';
    d.style.cssText = 'position:fixed;left:20px;top:20px;width:400px;z-index:99;background:#fff';
    d.innerHTML = '<button id="z0" style="width:120px">links</button><div class="a-liste">' +
      '<label class="a-zeile"><span>Schalter</span><input type="checkbox" class="a-schalter" id="z1" style="margin-left:auto"></label>' +
      '<button class="a-zeile" id="z2">Zeile</button></div>';
    document.body.appendChild(d); document.getElementById('z0').focus(); })()`);
  try { druecke(13); eq(fokus(), 'z1', 'Schalter übersprungen'); }
  finally { G(`document.getElementById('tzeilen').remove()`); }
});
test('Controller: Fokus wird nicht von Los oder der Leiste verdeckt', () => {
  G(`(() => { const s = document.createElement('div'); s.id = 'tlang';
    s.innerHTML = Array.from({ length: 40 }, (_, i) => '<button style="display:block;height:40px;margin:8px 0" id="tl' + i + '">' + i + '</button>').join('');
    document.querySelector('main').appendChild(s);
    const l = document.createElement('div'); l.className = 'a-los'; l.id = 'tlos2'; l.innerHTML = '<button class="a-knopf zweit" id="tlosk">x</button>';
    document.body.appendChild(l); document.getElementById('tl0').focus(); })()`);
  try { for (let i = 0; i < 30; i++) {
    druecke(13);
    const r = G(`(() => { const a = document.activeElement.getBoundingClientRect(), l = document.getElementById('tlos2').getBoundingClientRect(),
      t = document.querySelector('.a-leiste') ? document.querySelector('.a-leiste').getBoundingClientRect() : { bottom: 0 };
      return document.activeElement.closest('.a-los') ? 'ok' : (a.bottom <= l.top && a.top >= 0 ? 'ok' : document.activeElement.id + ' ' + a.top + '-' + a.bottom + ' los ' + l.top); })()`);
    eq(r, 'ok', 'verdeckt');
  } } finally { G(`document.getElementById('tlang').remove(); document.getElementById('tlos2').remove(); scrollTo(0, 0)`); }
});
test('Controller: Klasse wird nicht ständig neu gesetzt', () => {
  const zaehleKlasse = code => G(`(() => { const mo = new MutationObserver(() => {}); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    ${code}; const n = mo.takeRecords().length; mo.disconnect(); return n; })()`);
  druecke(13);
  eq(zaehleKlasse(`for (let i = 0; i < 5; i++) { __pads[0].buttons[13].pressed = true; Apfel.controller.schritt(${uhr += 16});
    __pads[0].buttons[13].pressed = false; Apfel.controller.schritt(${uhr += 16}); }`), 0, 'Controller schreibt die Klasse neu');
  G(`document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
  eq(zaehleKlasse(`for (let i = 0; i < 5; i++) document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`), 0, 'Zeiger schreibt die Klasse neu');
});
test('Controller: am Rand meldet die Richtung', () => {
  G(`(() => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.id = 'trand';
    d.style.cssText = 'position:fixed;left:40px;top:40px;z-index:99;background:#fff';
    d.innerHTML = '<button id="tr1">x</button>'; document.body.appendChild(d); document.getElementById('tr1').focus();
    window.__rand = []; Apfel.controller.amRand = (r, v) => __rand.push(r + ':' + (v && v.id)); })()`);
  try { druecke(15); eq(G('__rand'), ['rechts:tr1']); }
  finally { G(`Apfel.controller.amRand = null; document.getElementById('trand').remove()`); }
});
test('Controller: aufräumen', () => {
  G(`document.getElementById('tk') && document.getElementById('tk').remove(); __pads = []`);
  schritt();
  ok(true);
});

// ---------- Bewegung (apfel.js) ----------
test('Bewegung: Zahl und Text gelten sofort', () => {
  G(`(() => { const e = document.createElement('b'); e.id = 'bz'; e.textContent = '3'; document.body.append(e); Apfel.zahl(e, 12); })()`); eq(G(`document.getElementById('bz').textContent`), '12');
  G(`Apfel.zahl(document.getElementById('bz'), 40, { text: n => n + ' Punkte' })`); eq(G(`document.getElementById('bz').textContent`), '40 Punkte'); G(`document.getElementById('bz').remove()`);
});
test('Bewegung: Feder und weich kommen bei jeder Bildrate am Ziel an und schießen kaum über', () => {
  for (const fps of [30, 60, 144]) {
    const r = G(`(() => { const f = Apfel.feder({ x: 0 }); f.ziel = 100; let max = 0; for (let i = 0; i < ${fps}; i++) max = Math.max(max, f.schritt(1 / ${fps})); let w = 0; for (let i = 0; i < ${fps} / 2; i++) w = Apfel.weich(w, 100, 1 / ${fps}, 0.1); return [f.x, max, w]; })()`);
    if (G(`Apfel.ruhig()`)) { eq(r, [100, 100, 100]); continue; }
    ok(Math.abs(r[0] - 100) < 1 && r[1] < 125 && Math.abs(r[2] - 99.3) < 0.3, fps + ': ' + r);
  }
});
test('Bewegung: Güte schaltet erst nach längerem Ruckeln herunter und lässt eine feste 30er-Bildrate in Ruhe', () => {
  const alt = G(`JSON.stringify(Apfel.guete)`);
  const lauf = (ms, n) => G(`(() => { for (let i = 0; i < ${n}; i++) Apfel.guete.melde(${ms}); return Apfel.guete.stufe; })()`);
  try {
    eq(lauf(7, 500), 0); eq(lauf(60, 3), 0, 'einzelne Ruckler'); lauf(7, 200); ok(lauf(30, 160) >= 1, 'dauernd langsam');
    ok(lauf(33, 600) === 0 && G(`Apfel.guete.fest`), 'gedrosseltes Gerät'); eq(lauf(5000, 5), 0);
  } finally { G(`Object.assign(Apfel.guete, { seit: 0, vorher: undefined, fest: undefined }, ${alt})`); }
});
test('Bewegung: Segment gleitet auch, wenn die Knöpfe neu gebaut werden; danach kein Rest', () => {
  G(`(() => { const d = document.createElement('div'); d.id = 'bs'; const bau = w => { d.innerHTML = '<div class="plan-chips">' + ['A', 'B', 'C'].map(t => '<button class="plan-chip" aria-pressed="' + (t === w) + '">' + t + '</button>').join('') + '</div>'; d.querySelectorAll('button').forEach(b => b.onclick = () => bau(b.textContent)); }; bau('A'); document.body.append(d); window.__raf = requestAnimationFrame; window.requestAnimationFrame = f => f(performance.now()); const b = d.querySelectorAll('button')[2]; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.click(); window.requestAnimationFrame = __raf; })()`);
  try {
    if (!G(`Apfel.ruhig() || document.hidden`)) { ok(G(`!!document.querySelector('#bs .a-gleiter')`), 'kein Gleiter'); G(`document.querySelector('#bs .a-gleiter').getAnimations().forEach(a => a.cancel())`); }
    eq(G(`document.querySelector('#bs [aria-pressed="true"]').textContent`), 'C');
  } finally { G(`document.getElementById('bs').remove()`); }
});
test('Leuchtring: Los und Zurück haben genau einen, auch nach neuem Text oder neu gebautem Knopf; Zweitknöpfe keinen', async () => {
  const ringe = () => G(`[...document.querySelectorAll('#rt button, #rt a')].map(b => b.querySelectorAll(':scope > .a-ring').length)`);
  const html = '<a class="a-zurueck" href="#">Alle Spiele</a><div class="a-los"><button class="a-knopf zweit">Online</button><button class="plan-go">Los</button></div>';
  G(`(() => { const d = document.createElement('div'); d.id = 'rt'; d.innerHTML = '${html}'; document.body.append(d); })()`);
  try {
    await 0; eq(ringe(), [1, 0, 1], 'neu eingefügt');
    G(`document.querySelector('#rt .plan-go').textContent = 'Weiter'`); await 0; eq(ringe(), [1, 0, 1], 'neuer Text');
    eq(G(`document.querySelector('#rt .plan-go').textContent`), 'Weiter');
    G(`document.getElementById('rt').innerHTML = document.getElementById('rt').innerHTML`); await 0; eq(ringe(), [1, 0, 1], 'neu gebaut');
    // nur gedreht (Grafikkarte), kein Verlaufswinkel: der kostete bei jedem Bild neues Malen
    const bew = G(`getComputedStyle(document.querySelector('#rt .plan-go > .a-ring')).animationName`); eq(bew, G(`Apfel.ruhig()`) ? 'none' : 'a-ring');
    eq(G(`getComputedStyle(document.querySelector('#rt .plan-go'), '::before').animationName`), 'none', 'der Knauf dreht sich mit');
  } finally { G(`document.getElementById('rt').remove()`); }
});
test('Apfel.schleife: ruht, solange still() Millisekunden nennt, und läuft bei einer Eingabe oder mit Controller sofort weiter', async () => {
  const warte = ms => new Promise(r => setTimeout(r, ms));
  G(`window.__n = 0; window.__ms = 5000; window.__wecken = Apfel.wecken; Apfel.schleife(() => { __n++; }, () => __ms)`);
  try {
    const bis = async n => { for (let i = 0; i < 60 && G(`__n`) < n; i++) await warte(25); return G(`__n`); };
    eq(await bis(1), 1); await warte(150); eq(G(`__n`), 1, 'ruht nicht');
    G(`dispatchEvent(new KeyboardEvent('keydown', { key: 'F13', code: 'F13' }))`); eq(await bis(2), 2, 'Taste weckt nicht');
    G(`Apfel.wecken()`); eq(await bis(3), 3, 'wecken'); await warte(100); eq(G(`__n`), 3);
    G(`__ms = 0; Apfel.wecken()`); ok(await bis(8) >= 8, 'läuft nicht durch');
  } finally { G(`__ms = 1e9; Apfel.wecken = __wecken`); }
});
