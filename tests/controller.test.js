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
test('Controller: A klickt, B schickt Escape', () => {
  G(TESTKNOPF);
  druecke(0);
  eq(G('__klicks'), 1, 'A');
  druecke(1);
  eq(G('__esc'), 1, 'B');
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
test('Controller: aufräumen', () => {
  G(`document.getElementById('tk') && document.getElementById('tk').remove(); __pads = []`);
  schritt();
  ok(true);
});
