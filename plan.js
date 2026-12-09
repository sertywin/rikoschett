// Gefechtsplan (Demo): Rotstift-Kreis um die gewählte Kachel oder den gewählten Knopf.
// Jedes Element mit data-plan="<Gruppe>" bekommt einen Kreis, solange es gewählt ist – gewählt heißt
// aria-pressed="true", Klasse „on“ oder ein angehaktes <input> darin. Neu gewählt zeichnet sich der Kreis ein;
// bleibt die Wahl beim Neuzeichnen der Seite dieselbe (Schlüssel data-plan-key oder Text), steht er sofort da.
// Läuft nur, wenn die Seite .ui-neu trägt (Demo). Aussehen: plan.css.
(function () {
  var root = document.documentElement, zuletzt = {}, geplant = false;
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
  function gewaehlt(el) {
    return el.getAttribute('aria-pressed') === 'true' || el.classList.contains('on') || !!el.querySelector('input:checked');
  }
  function zahl(s) { var n = 0; for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) | 0; return Math.abs(n) % 9 + 1; }
  function abgleichen() {
    geplant = false;
    if (!root.classList.contains('ui-neu')) return;
    var els = document.querySelectorAll('[data-plan]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], k = el.querySelector(':scope > .plan-kreis');
      if (!gewaehlt(el) || !el.offsetWidth) { if (k) k.remove(); continue; }
      var gruppe = el.dataset.plan, schluessel = el.dataset.planKey || el.textContent.trim();
      // Kreis etwas größer als das Element; bei kleinen Knöpfen enger
      var w = el.offsetWidth, h = el.offsetHeight, px = hoch(w, h) ? 14 : h < 40 ? 6 : 9, py = hoch(w, h) ? 14 : h < 40 ? 5 : 7;
      var W = w + 2 * px, H = h + 2 * py, mass = W + 'x' + H;
      if (k && k.dataset.mass === mass) { zuletzt[gruppe] = schluessel; continue; }
      if (!k) {
        k = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        k.setAttribute('class', 'plan-kreis' + (zuletzt[gruppe] !== undefined && zuletzt[gruppe] !== schluessel ? ' neu' : ''));
        k.setAttribute('aria-hidden', 'true');
        k.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')).setAttribute('pathLength', '1');
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        el.appendChild(k);
      }
      k.dataset.mass = mass;
      k.setAttribute('width', W); k.setAttribute('height', H); k.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      k.style.left = -px - (el.clientLeft || 0) + 'px'; k.style.top = -py - (el.clientTop || 0) + 'px';
      k.firstChild.setAttribute('d', pfad(W, H, zahl(gruppe + schluessel)));
      zuletzt[gruppe] = schluessel;
    }
  }
  function spaeter() { if (!geplant) { geplant = true; requestAnimationFrame(abgleichen); } }
  window.Plan = { abgleichen: abgleichen };
  function los() {
    new MutationObserver(function (m) {
      // eigene Kreise lösen nichts aus
      for (var i = 0; i < m.length; i++) {
        var t = m[i].target;
        if (!(t.classList && t.classList.contains('plan-kreis')) && !(t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('plan-kreis'))) return spaeter();
      }
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'class', 'hidden'] });
    document.addEventListener('change', spaeter, true);
    addEventListener('resize', spaeter);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(spaeter);
    spaeter();
  }
  if (document.body) los(); else document.addEventListener('DOMContentLoaded', los);
})();
