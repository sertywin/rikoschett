// Gefechtsplan (Demo): Rotstift-Kreis um die gewählte Kachel oder den gewählten Knopf.
// Jedes Element mit data-plan="<Gruppe>" bekommt einen Kreis, solange es gewählt ist – gewählt heißt
// aria-pressed="true", Klasse „on“ oder ein angehaktes <input> darin. Neu gewählt zeichnet sich der Kreis ein;
// bleibt die Wahl beim Neuzeichnen der Seite dieselbe (Schlüssel data-plan-key oder Text), steht er sofort da.
// Dazu nur in der Demo (.ui-neu), wie im Asset-Blatt: Knöpfe und Kacheln mit Tusche-Rand von Hand (leicht wackelig,
// die Linie läuft an der Ecke ein Stück über) und Buntstift-Schraffur, ein kurzes Aufploppen, wenn eine Gruppe Kacheln
// neu erscheint, und beim Wechsel zwischen den Seiten ein umblätterndes Blatt (View Transitions). Aussehen: plan.css.
(function () {
  var root = document.documentElement, zuletzt = {}, geplant = false;
  var SVG = 'http://www.w3.org/2000/svg';
  var demo = root.classList.contains('ui-neu');
  // Umblättern zwischen den Seiten: beide Seiten müssen es wollen, also nur in der Demo einschalten
  if (demo && document.head) {
    var st = document.createElement('style');
    st.textContent = '@view-transition{navigation:auto}';
    document.head.appendChild(st);
    // führt der Weg zu einer Seite ohne Demo, bricht der Browser das Umblättern ab: das ist gewollt, keine Fehlermeldung
    var still = function (e) { var v = e.viewTransition; if (v) ['ready', 'finished', 'updateCallbackDone'].forEach(function (k) { if (v[k]) v[k].catch(function () {}); }); };
    addEventListener('pageswap', still); addEventListener('pagereveal', still);
  }
  function hoch(w, h) { return h > 140 || w / h < 1.6; }
  // Breite, flache Elemente: Oval (wie im Rikoschett-Menü). Hohe Blätter: ein Oval würde durch den Inhalt schneiden,
  // dort läuft der Strich als gerundetes Rechteck außen herum (Superellipse).
  function pfad(w, h, seed) {
    var a0 = -2.4 + seed * 0.7, span = Math.PI * 2 * 1.08, rx = w / 2 - 2, ry = h / 2 - 2, d = '';
    var e = hoch(w, h) ? 2 / 10 : 1;
    var pw = function (v) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); };
    for (var a = 0; a <= span; a += 0.03) {
      var t = a0 + a, wob = 1 + (e < 1 ? 0.012 : 0.03) * Math.sin(3 * t + seed) + (e < 1 ? 0.02 : 0.035) * a / (Math.PI * 2);
      d += (a === 0 ? 'M' : 'L') + (w / 2 + pw(Math.cos(t)) * rx * wob).toFixed(1) + ' ' + (h / 2 + pw(Math.sin(t)) * ry * wob).toFixed(1);
    }
    return d;
  }

  // ---------- Rand von Hand ----------
  // Pfade für ein w × h großes Feld mit Eckradius r: flaeche (geschlossen, leicht wackelig), strich (läuft ~4 % über
  // den Anfang hinaus und driftet dabei etwas nach außen) und schraffur (schräge Buntstiftstriche über das ganze Feld,
  // ungleich weit und lang; wird auf die Fläche beschnitten). Rikoschett zeichnet dieselben Pfade auf die Zeichenfläche.
  function zufall(seed) { var s = (seed * 2654435761) >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
  function umriss(w, h, r) {   // Punkte des gerundeten Rechtecks im Uhrzeigersinn, alle ~3 px
    var p = [], n = 8, i, k;
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    var ecken = [[w - r, r, -Math.PI / 2], [w - r, h - r, 0], [r, h - r, Math.PI / 2], [r, r, Math.PI]];
    for (k = 0; k < 4; k++) for (i = 0; i <= n; i++) {
      var a = ecken[k][2] + i / n * Math.PI / 2;
      p.push([ecken[k][0] + Math.cos(a) * r, ecken[k][1] + Math.sin(a) * r]);
    }
    p.push(p[0]);
    var aus = [], L = 0, len = [0];
    for (i = 1; i < p.length; i++) { L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); len.push(L); }
    var schritte = Math.max(24, Math.round(L / 3)), j = 1;
    for (i = 0; i < schritte; i++) {
      var s = i / schritte * L;
      while (len[j] < s) j++;
      var f = (s - len[j - 1]) / ((len[j] - len[j - 1]) || 1);
      aus.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * f, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * f]);
    }
    return aus;
  }
  function rand(w, h, r, seed) {
    var z = zufall(seed), P = umriss(w - 2, h - 2, r), n = P.length, i;
    var amp = Math.min(1.1, Math.max(0.5, Math.min(w, h) / 40));
    var k1 = 2 + Math.floor(z() * 2), k2 = 5 + Math.floor(z() * 3), f1 = z() * 6.28, f2 = z() * 6.28;
    function punkt(t, drift) {   // t in Umläufen; Versatz entlang der Normalen
      var u = ((t % 1) + 1) % 1, x = u * n, a = Math.floor(x) % n, b = (a + 1) % n, f = x - Math.floor(x);
      var px = P[a][0] + (P[b][0] - P[a][0]) * f, py = P[a][1] + (P[b][1] - P[a][1]) * f;
      var tx = P[b][0] - P[(a + n - 1) % n][0], ty = P[b][1] - P[(a + n - 1) % n][1], tl = Math.hypot(tx, ty) || 1;
      var o = amp * (0.6 * Math.sin(t * 6.2832 * k1 + f1) + 0.4 * Math.sin(t * 6.2832 * k2 + f2)) + drift;
      return (1 + px - ty / tl * o).toFixed(1) + ' ' + (1 + py + tx / tl * o).toFixed(1);
    }
    var flaeche = '', strich = '', t0 = z();
    for (i = 0; i < n; i++) flaeche += (i ? 'L' : 'M') + punkt(i / n, 0);
    flaeche += 'Z';
    var m = Math.round(n * 1.04);
    for (i = 0; i <= m; i++) strich += (i ? 'L' : 'M') + punkt(t0 + i / n, 1.4 * i / m - 0.3);
    // Schraffur: Striche von links unten nach rechts oben (~55°), wie mit dem Buntstift schnell drübergemalt
    var schraffur = '', dx = Math.cos(-0.96), dy = Math.sin(-0.96), nx = -dy, ny = dx, diag = Math.hypot(w, h);
    for (var c = -diag / 2 + z() * 3; c < diag / 2; c += 3.6 + z() * 2.6) {
      var cx = w / 2 + nx * c, cy = h / 2 + ny * c, a0 = -diag / 2 + z() * 6, a1 = diag / 2 - z() * 6, kipp = (z() - 0.5) * 0.06;
      schraffur += 'M' + (cx + (dx - kipp * nx) * a0).toFixed(1) + ' ' + (cy + (dy - kipp * ny) * a0).toFixed(1) +
        'L' + (cx + (dx + kipp * nx) * a1).toFixed(1) + ' ' + (cy + (dy + kipp * ny) * a1).toFixed(1);
    }
    return { flaeche: flaeche, strich: strich, schraffur: schraffur };
  }
  // Krakel-Schrift für große Momente („Spieleabend“, „gewinnt!“): jeder Buchstabe etwas schief und in einer anderen
  // Buntstiftfarbe. Gibt HTML zurück; ohne Demo bleibt der Text, wie er ist.
  function krakel(t) {
    if (!root.classList.contains('ui-neu')) return esc(t);
    var h = '', n = 0;
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (ch === ' ') { h += ' '; continue; }
      h += '<span style="--k:var(--krakel-' + (n % 6 + 1) + ');--r:' + (Math.sin(n * 1.7 + 0.4) * 7).toFixed(1) + 'deg;--y:' + (Math.sin(n * 2.3) * 0.05).toFixed(3) + 'em">' + esc(ch) + '</span>';
      n++;
    }
    return '<span class="krakel" aria-label="' + esc(t) + '">' + h + '</span>';
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Für Zeichenflächen (Rikoschett, Hakenschlag): dieselben Pfade als Path2D, je Größe einmal gebaut.
  // o: { fill, stroke, hatch (Deckkraft der Schraffur, 0 = keine), hatchColor }
  var kastenCache = {}, kastenZahl = 0;
  function kasten(c, x, y, w, h, r, seed, o) {
    w = Math.round(w); h = Math.round(h);
    var k = w + 'x' + h + ':' + r + ':' + seed, p = kastenCache[k];
    if (!p) {
      if (++kastenZahl > 400) { kastenCache = {}; kastenZahl = 1; }
      var a = rand(w, h, r, seed);
      p = kastenCache[k] = { flaeche: new Path2D(a.flaeche), strich: new Path2D(a.strich), strich2: new Path2D(rand(w, h, r, seed + 1).strich), schraffur: new Path2D(a.schraffur) };
    }
    c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
    if (o.fill) { c.fillStyle = o.fill; c.fill(p.flaeche); }
    if (o.hatch > 0) { c.save(); c.clip(p.flaeche); c.globalAlpha *= o.hatch; c.strokeStyle = o.hatchColor || o.stroke; c.lineWidth = 1.1; c.stroke(p.schraffur); c.restore(); }
    if (o.stroke) {
      c.strokeStyle = o.stroke;
      c.save(); c.globalAlpha *= 0.45; c.lineWidth = 1; c.stroke(p.strich2); c.restore();
      c.lineWidth = o.width || 1.5; c.stroke(p.strich);
    }
    c.restore();
  }
  // Welche Elemente einen Rand von Hand bekommen. Die Seiten fügen mit Plan.hand('…') eigene Knöpfe hinzu.
  // Plan.hand(sel, art) legt die Art fest, sonst entscheidet art(): karte = Blatt/Taste mit Papierfläche ohne Hover-Bewegung.
  var HAND = ['.plan-tile', '.plan-chip', '.plan-go', '.theme-toggle', '.sound-toggle', '.demo-toggle'], FEST = [];
  function art(el) {   // blatt: Kachel auf Papier, voll: Tusche-Knopf, leer: Knopf mit Rand; '' = kein Rand (ohne Rahmen)
    for (var f = 0; f < FEST.length; f++) if (el.matches(FEST[f][0])) return FEST[f][1];
    if (el.classList.contains('plan-tile')) return 'blatt';
    if (el.classList.contains('plan-chip')) return 'leer';
    if (el.classList.contains('plan-go')) return el.classList.contains('zweit') ? 'leer' : 'voll';
    // voll: deckende Fläche, die sich vom Papier abhebt wie Tusche (hell: dunkler als die Schrift darauf, dunkel: heller)
    var cs = getComputedStyle(el), werte = function (c) { return (c.match(/[\d.]+/g) || []).map(Number); };
    var hell = function (v) { return 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]; }, bg = werte(cs.backgroundColor), fg = werte(cs.color);
    if (bg.length >= 3 && (bg.length < 4 || bg[3] > 0.5) && (root.getAttribute('data-theme') === 'dark' ? hell(bg) > hell(fg) : hell(bg) < hell(fg))) return 'voll';
    return parseFloat(cs.borderTopWidth) > 0 && !/rgba\(.*,\s*0\)|transparent/.test(cs.borderTopColor) ? 'leer' : '';
  }
  var nr = 0;
  function randSetzen(el) {
    if (el.dataset.hand === undefined) {
      var a = art(el);
      var rad = getComputedStyle(el).borderTopLeftRadius;   // „50%“ = rund
      el.dataset.handR = /%/.test(rad) ? 999 : parseFloat(rad) || 0;
      el.dataset.hand = a;
    }
    if (!el.dataset.hand || !el.offsetWidth) return;
    var w = el.offsetWidth, h = el.offsetHeight, mass = w + 'x' + h, s = el.querySelector(':scope > .plan-rand');
    if (s && s.dataset.mass === mass) return;
    if (!s) {
      s = document.createElementNS(SVG, 'svg'); s.setAttribute('class', 'plan-rand'); s.setAttribute('aria-hidden', 'true');
      var id = 'plan-rand-' + (++nr);
      s.innerHTML = '<defs><clipPath id="' + id + '"><path/></clipPath></defs><path class="plan-rand-flaeche"/>' +
        '<path class="plan-rand-schraffur" clip-path="url(#' + id + ')"/><path class="plan-rand-strich zwei"/><path class="plan-rand-strich"/>';
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.insertBefore(s, el.firstChild);
    }
    var seed = streu((el.dataset.planKey || el.textContent.trim()) + mass), rr = Math.min(+el.dataset.handR || 0, h / 2);
    var r = rand(w, h, rr, seed), r2 = rand(w, h, rr, seed + 1);   // zweiter, blasser Strich: wie zweimal nachgezogen
    s.dataset.mass = mass;
    s.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    s.style.width = w + 'px'; s.style.height = h + 'px';   // als Stil: Seiten setzen für Icons im Knopf oft svg{width:…}
    s.style.left = -(el.clientLeft || 0) + 'px'; s.style.top = -(el.clientTop || 0) + 'px';
    var p = s.querySelectorAll('path');
    p[0].setAttribute('d', r.flaeche); p[1].setAttribute('d', r.flaeche); p[2].setAttribute('d', r.schraffur); p[3].setAttribute('d', r2.strich); p[4].setAttribute('d', r.strich);
  }

  function gewaehlt(el) {
    return el.getAttribute('aria-pressed') === 'true' || el.classList.contains('on') || !!el.querySelector('input:checked');
  }
  function streu(s) { var n = 0; for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) | 0; return Math.abs(n); }
  function zahl(s) { return streu(s) % 9 + 1; }
  var ruhig = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, gruppenVorher = {};
  function abgleichen() {
    geplant = false;
    var neu = root.classList.contains('ui-neu');   // Demo: Rand von Hand, Aufploppen
    if (neu) { var hs = document.querySelectorAll(HAND.join(',')); for (var j = 0; j < hs.length; j++) randSetzen(hs[j]); }
    var els = document.querySelectorAll('[data-plan]'), gruppen = {};
    for (var i = 0; i < els.length; i++) {
      var el = els[i], k = el.querySelector(':scope > .plan-kreis');
      // Aufploppen: nur wenn die Gruppe gerade erst erscheint (nicht, wenn die Seite sie beim Wählen neu baut)
      if (el.offsetWidth) {
        var g = el.dataset.plan, idx = gruppen[g] = (gruppen[g] || 0) + 1;
        if (neu && !gruppenVorher[g] && !ruhig && !el.dataset.planAuf) {
          el.dataset.planAuf = '1'; el.style.setProperty('--plan-i', idx - 1); el.classList.add('plan-auf');
          el.addEventListener('animationend', function weg(e) { if (e.animationName === 'plan-auf') { this.classList.remove('plan-auf'); this.removeEventListener('animationend', weg); } });
        }
      }
      if (!gewaehlt(el) || !el.offsetWidth) { if (k) k.remove(); continue; }
      var gruppe = el.dataset.plan, schluessel = el.dataset.planKey || el.textContent.trim();
      // Kreis etwas größer als das Element; bei kleinen Knöpfen enger
      var w = el.offsetWidth, h = el.offsetHeight, px = hoch(w, h) ? 14 : h < 40 ? 6 : 9, py = hoch(w, h) ? 14 : h < 40 ? 5 : 7;
      var W = w + 2 * px, H = h + 2 * py, mass = W + 'x' + H;
      if (k && k.dataset.mass === mass) { zuletzt[gruppe] = schluessel; continue; }
      if (!k) {
        k = document.createElementNS(SVG, 'svg');
        k.setAttribute('class', 'plan-kreis' + (zuletzt[gruppe] !== undefined && zuletzt[gruppe] !== schluessel ? ' neu' : ''));
        k.setAttribute('aria-hidden', 'true');
        k.appendChild(document.createElementNS(SVG, 'path')).setAttribute('pathLength', '1');
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        el.appendChild(k);
      }
      k.dataset.mass = mass;
      k.setAttribute('width', W); k.setAttribute('height', H); k.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      k.style.left = -px - (el.clientLeft || 0) + 'px'; k.style.top = -py - (el.clientTop || 0) + 'px';
      k.firstChild.setAttribute('d', pfad(W, H, zahl(gruppe + schluessel)));
      zuletzt[gruppe] = schluessel;
    }
    gruppenVorher = gruppen;
  }
  function spaeter() { if (!geplant) { geplant = true; requestAnimationFrame(abgleichen); } }
  function eigen(t) {   // eigene Kreise und Ränder lösen nichts aus
    for (; t && t.classList; t = t.parentNode) if (t.classList.contains('plan-kreis') || t.classList.contains('plan-rand')) return true;
    return false;
  }
  window.Plan = {
    abgleichen: abgleichen, rand: rand,
    krakel: krakel,
    hand: function (sel, a) { HAND.push(sel); if (a) FEST.push([sel, a]); spaeter(); },
    kasten: kasten,
  };
  function los() {
    new MutationObserver(function (m) {
      for (var i = 0; i < m.length; i++) {
        if (m[i].type === 'attributes' && m[i].attributeName === 'class' && m[i].target.classList.contains('plan-auf') !== /\bplan-auf\b/.test(m[i].oldValue || '')) continue;
        if (!eigen(m[i].target)) return spaeter();
      }
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['aria-pressed', 'class', 'hidden'] });
    document.addEventListener('change', spaeter, true);
    addEventListener('resize', spaeter);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(spaeter);
    spaeter();
  }
  if (document.body) los(); else document.addEventListener('DOMContentLoaded', los);
})();
