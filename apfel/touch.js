// Bildschirmsteuerung für alle Spiele der Sammlung (Aussehen: apfel/touch.css, Anleitung: docs/apfel.md „Touch“).
//   Finger.aktiv()              wird gerade mit dem Finger gespielt? Zuletzt benutzt gewinnt (Finger gegen Maus, Tastatur,
//                              Controller); vor der ersten Eingabe zählt, ob das Gerät ein Touch-Gerät ist
//   Finger.anders()             ein Controller wurde benutzt (Maus und Tastatur merkt Finger selbst)
//   Finger.beiWechsel(fn)       fn(aktiv) bei jedem Wechsel; <html> trägt so lange die Klasse a-touch-aktiv
//   Finger.stick(el, o)         Steuerfeld: der Stick erscheint, wo der Daumen aufsetzt. Liefert { an, x, y, len, winkel, los() }
//                              x, y = Auslenkung −1 … 1, len = 0 … 1. o: { radius = 52, fest, start(s), zug(s), ende(s) }
//                              fest: el ist ein runder Knopf, der Stick sitzt in seiner Mitte (Zielen auf dem Knopf)
//   Finger.knopf(el, o)         Knopf zum Halten. Liefert { an, los() }. o: { an(), aus() }
//   Finger.tipp(el, fn)         Knopf zum Antippen statt onclick: geht auch, während andere Finger liegen (dann schickt der
//                              Browser keinen Klick); Maus, Tastatur und Vorlesehilfen lösen wie gewohnt über den Klick aus
//   Finger.loslassen()          alles loslassen (Pause, Spielende): nichts bleibt hängen, alle ende/aus laufen einmal
//   Finger.vollbild({ quer })   Vollbild und Querformat, soweit das Gerät es kann (nur direkt nach einer Eingabe: Loslassen oder
//                              Klick, nicht Aufsetzen); ist das Vollbild schon da, nur Querformat (braucht keine Eingabe).
//                              quer: false = ohne Querformat, für Spiele, die auch hochkant gut gehen
//   Finger.drehbar()            Querformat wieder freigeben (zurück im Menü)
// Jeder Finger gehört genau einem Element, beliebig viele Finger gleichzeitig.
(function () {
  var html = document.documentElement, teile = [], hoerer = [], zuletzt = null;
  var mq = window.matchMedia ? matchMedia('(hover: none) and (pointer: coarse)') : null;
  var Finger = window.Finger = {};   // „Touch“ heißt im Browser schon eine eigene Klasse

  function stand() { return zuletzt ? zuletzt === 'touch' : !!(mq && mq.matches); }
  Finger.aktiv = stand;
  var gemeldet = null;
  function melden() {
    var a = Finger.aktiv();
    if (a === gemeldet) return;
    gemeldet = a; html.classList.toggle('a-touch-aktiv', a);
    if (!a) Finger.loslassen();
    hoerer.forEach(function (f) { f(a); });
  }
  function benutzt(was) { if (zuletzt !== was) { zuletzt = was; melden(); } }
  // Maus, Tastatur, Controller: nicht umschalten, solange ein Finger liegt oder gerade noch einer da war. So können zu
  // zweit einer mit dem Finger und einer mit Tastatur oder Controller spielen.
  var fingerZeit = -Infinity, liegen = {};
  function anders() { for (var k in liegen) return; if (performance.now() - fingerZeit > 3000) benutzt('anders'); }
  Finger.anders = anders;
  // Der erste Tipp auf einem Notebook mit Touchscreen: erst nach seinem Klick umschalten, sonst baut sich die Seite
  // zwischen Aufsetzen und Klick um, und der Tipp trifft etwas anderes
  function fingerDa(e) { liegen[e.pointerId] = 1; fingerZeit = performance.now(); }
  function fingerWeg(e) {
    if (!liegen[e.pointerId]) return;
    delete liegen[e.pointerId]; fingerZeit = performance.now();
    if (zuletzt !== 'touch') setTimeout(function () { benutzt('touch'); }, 80);
  }
  Finger.beiWechsel = function (f) { hoerer.push(f); };
  // isTrusted: von Spielen oder Tests nachgestellte Eingaben wechseln das Gerät nicht
  addEventListener('pointerdown', function (e) { if (!e.isTrusted) return; if (e.pointerType === 'mouse') anders(); else fingerDa(e); }, true);
  addEventListener('pointermove', function (e) { if (e.isTrusted && e.pointerType === 'mouse' && (e.movementX || e.movementY)) anders(); }, true);
  addEventListener('pointerup', fingerWeg, true); addEventListener('pointercancel', fingerWeg, true);
  // Tippen in ein Textfeld ist die Bildschirmtastatur, kein Wechsel zur Tastatur
  addEventListener('keydown', function (e) {
    if (e.isTrusted && !(e.target.closest && e.target.closest('input,textarea'))) anders();
  }, true);
  if (mq && mq.addEventListener) mq.addEventListener('change', melden);

  function fang(el, e) { try { el.setPointerCapture(e.pointerId); } catch (err) {} }
  // gemeinsamer Rahmen: ein Element, ein Finger
  function zeiger(el, druck, zug, los) {
    var id = null;
    el.addEventListener('pointerdown', function (e) {
      if (id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); id = e.pointerId; fang(el, e); druck(e);
    });
    el.addEventListener('pointermove', function (e) { if (e.pointerId === id && zug) zug(e); });
    function ende(e) { if (e.pointerId !== id) return; id = null; los(); }
    el.addEventListener('pointerup', ende);
    el.addEventListener('pointercancel', ende);
    el.addEventListener('lostpointercapture', ende);   // Element verschwindet mitten im Halten
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return function () { if (id === null) return; id = null; los(); };
  }

  Finger.stick = function (el, o) {
    o = o || {};
    var R = o.radius || 52, mx = 0, my = 0;
    var bild = document.createElement('div'), griff = document.createElement('i');
    bild.className = 'a-stick' + (o.fest ? ' fest' : ''); bild.appendChild(griff);
    bild.setAttribute('aria-hidden', 'true');
    if (!o.fest) bild.hidden = true;
    bild.style.setProperty('--a-stick-r', R + 'px');
    el.appendChild(bild);
    var s = { an: false, x: 0, y: 0, len: 0, winkel: 0 };
    // Weg bis zum vollen Ausschlag in Richtung (ux, uy): nahe am Bildschirmrand kürzer, sonst käme der Daumen dort nie hin
    function weg(ux, uy) {
      var t = Math.min(ux > 0 ? (innerWidth - mx) / ux : ux < 0 ? -mx / ux : Infinity, uy > 0 ? (innerHeight - my) / uy : uy < 0 ? -my / uy : Infinity);
      return o.fest ? R : Math.max(18, Math.min(R, t * 0.85));
    }
    function stelle(e) {
      var dx = e.clientX - mx, dy = e.clientY - my, d = Math.hypot(dx, dy), ux = d ? dx / d : 0, uy = d ? dy / d : 0;
      s.len = d ? Math.min(1, d / weg(ux, uy)) : 0; s.x = ux * s.len; s.y = uy * s.len;
      if (d > 1) s.winkel = Math.atan2(dy, dx);
      griff.style.transform = 'translate(' + s.x * R + 'px,' + s.y * R + 'px)';
    }
    s.los = zeiger(el, function (e) {
      var r = el.getBoundingClientRect();
      if (o.fest) { mx = r.left + r.width / 2; my = r.top + r.height / 2; }
      else {
        mx = e.clientX; my = e.clientY;   // aufgelegt heißt Ausschlag 0, auch in der Ecke
        bild.style.left = mx - r.left + 'px'; bild.style.top = my - r.top + 'px'; bild.hidden = false;
      }
      s.an = true; el.classList.add('an');
      s.x = s.y = s.len = 0; griff.style.transform = '';
      if (o.start) o.start(s);
    }, function (e) { stelle(e); if (o.zug) o.zug(s); }, function () {
      s.an = false; s.x = s.y = s.len = 0; griff.style.transform = ''; el.classList.remove('an');
      if (!o.fest) bild.hidden = true;
      if (o.ende) o.ende(s);
    });
    teile.push(s);
    return s;
  };

  Finger.knopf = function (el, o) {
    o = o || {};
    var s = { an: false };
    s.los = zeiger(el, function () { s.an = true; el.classList.add('an'); if (o.an) o.an(); }, null,
      function () { s.an = false; el.classList.remove('an'); if (o.aus) o.aus(); });
    teile.push(s);
    return s;
  };

  // Nach einem Tipp schickt der Browser noch einen Klick an dieselbe Stelle. Hat der Tipp die Seite schon verändert
  // (Blatt zu, Leiste da), träfe er, was jetzt dort liegt: einmal schlucken
  var nachklick = null;
  addEventListener('pointerdown', function () { nachklick = null; }, true);
  addEventListener('click', function (e) {
    var n = nachklick; nachklick = null;
    if (!n || !e.isTrusted || performance.now() - n.zeit > 700 || Math.hypot(e.clientX - n.x, e.clientY - n.y) > 30) return;
    if (!n.el.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  Finger.tipp = function (el, fn) {
    var zeit = -Infinity, id = null;
    el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') id = e.pointerId; });
    el.addEventListener('pointercancel', function (e) { if (e.pointerId === id) id = null; });
    el.addEventListener('pointerup', function (e) {
      if (e.pointerId !== id) return;
      id = null;
      var r = el.getBoundingClientRect();   // weggezogen und woanders losgelassen: kein Tipp
      if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) return;
      zeit = performance.now(); nachklick = { el: el, x: e.clientX, y: e.clientY, zeit: zeit }; fn(e);
    });
    // der Klick, den der Browser nach einem einzelnen Tipp noch schickt, zählt nicht noch einmal
    el.addEventListener('click', function (e) { if (performance.now() - zeit > 700) fn(e); });
  };

  Finger.loslassen = function () { teile.forEach(function (t) { t.los(); }); };
  function allesWeg() { liegen = {}; Finger.loslassen(); }
  addEventListener('blur', allesWeg);
  document.addEventListener('visibilitychange', function () { if (document.hidden) allesWeg(); });
  // Safari zoomt mit zwei Fingern trotz touch-action: auf der Bildschirmsteuerung nicht
  document.addEventListener('gesturestart', function (e) { if (document.querySelector('.a-touch:not([hidden])')) e.preventDefault(); });

  Finger.vollbild = function (o) {
    var quer = function () { if (o && o.quer === false) return; try { var p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(function () {}); } catch (e) {} };
    if (document.fullscreenElement) { quer(); return; }
    if (!html.requestFullscreen) return;   // iPhone kann kein Vollbild
    try { html.requestFullscreen({ navigationUI: 'hide' }).then(quer, function () {}); } catch (e) {}
  };
  Finger.drehbar = function () { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {} };
  melden();
})();
