// Apfel: gemeinsames Aussehen der Spielesammlung im Stil einer Apple-App von heute (iOS 26, Liquid Glass).
// Inhalt flach (Karten, gruppierte Listen, Spielflächen), Glas nur auf der Bedienebene, die darüber schwebt
// (Leiste oben, Los, Anzeigen im Spiel, Dialoge). Aussehen: apfel.css. Entwurf: docs/apfel.md.
// Nach thema.js und plan.js laden (falls die Seite sie nutzt).
//
//   Apfel.TOENE[th][schluessel]  : Profilfarben ('blau' … 'braun') je Thema ('light' | 'dark'), '#RRGGBB'
//   Apfel.REIHE                  : Reihenfolge der Profilfarben; die ersten vier sind --p1…--p4
//   Apfel.FARBEN[th] / farben()  : iOS-Systemfarben für Zeichenflächen (bg, flaeche, label, blau, glas …)
//   Apfel.SCHRIFT                : Schriftstapel für ctx.font (SF auf Apple-Geräten, sonst Inter)
//   Apfel.glas(c, x, y, w, h, r, o): Glas-Kapsel auf einer Zeichenfläche (ohne Unschärfe), o: { dunkel, tint }
//   Apfel.ring(c, cx, cy, r, o)   – Ringknauf (Zurück, Los) auf einer Zeichenfläche, o: { symbol, dunkel, zeit }
//   Apfel.symbol(name, groesse)  : Symbol im Stil von SF Symbols als SVG-Zeichenkette (currentColor)
(function () {
  var root = document.documentElement;
  root.classList.add('apfel');

  var TOENE = {
    light: { blau: '#007AFF', rot: '#FF3B30', gruen: '#248A3D', orange: '#E07800', lila: '#AF52DE', pink: '#FF2D55', gelb: '#A88300', braun: '#A2845E' },
    dark: { blau: '#0A84FF', rot: '#FF453A', gruen: '#30D158', orange: '#FF9F0A', lila: '#BF5AF2', pink: '#FF375F', gelb: '#FFD60A', braun: '#AC8E68' }
  };
  var REIHE = ['blau', 'rot', 'gruen', 'lila', 'orange', 'pink', 'gelb', 'braun'];

  var FARBEN = {
    light: {
      bg: '#F2F2F7', flaeche: '#FFFFFF', flaeche3: '#F2F2F7',
      label: '#000000', label2: 'rgba(60,60,67,0.6)', label3: 'rgba(60,60,67,0.3)', trenner: 'rgba(60,60,67,0.29)',
      fuell: 'rgba(120,120,128,0.2)', fuell2: 'rgba(120,120,128,0.16)', fuell3: 'rgba(118,118,128,0.12)',
      blau: '#007AFF', rot: '#FF3B30', gruen: '#34C759', orange: '#FF9500', gelb: '#FFCC00', tuerkis: '#30B0C7',
      lila: '#AF52DE', indigo: '#5856D6', pink: '#FF2D55', braun: '#A2845E',
      grau: '#8E8E93', grau2: '#AEAEB2', grau3: '#C7C7CC', grau4: '#D1D1D6', grau5: '#E5E5EA', grau6: '#F2F2F7',
      glas: 'rgba(255,255,255,0.62)', glasKante: 'rgba(255,255,255,0.9)', glasRand: 'rgba(0,0,0,0.08)', schatten: 'rgba(0,0,0,0.12)'
    },
    dark: {
      bg: '#1C1C1E', flaeche: '#2C2C2E', flaeche3: '#3A3A3C',   // erhöhte Grautöne (anthrazit)
      label: '#FFFFFF', label2: 'rgba(235,235,245,0.6)', label3: 'rgba(235,235,245,0.3)', trenner: 'rgba(84,84,88,0.65)',
      fuell: 'rgba(120,120,128,0.36)', fuell2: 'rgba(120,120,128,0.32)', fuell3: 'rgba(118,118,128,0.24)',
      blau: '#0A84FF', rot: '#FF453A', gruen: '#30D158', orange: '#FF9F0A', gelb: '#FFD60A', tuerkis: '#40C8E0',
      lila: '#BF5AF2', indigo: '#5E5CE6', pink: '#FF375F', braun: '#AC8E68',
      grau: '#8E8E93', grau2: '#636366', grau3: '#48484A', grau4: '#3A3A3C', grau5: '#2C2C2E', grau6: '#1C1C1E',
      glas: 'rgba(44,44,46,0.55)', glasKante: 'rgba(255,255,255,0.16)', glasRand: 'rgba(255,255,255,0.1)', schatten: 'rgba(0,0,0,0.4)'
    }
  };
  var SCHRIFT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", system-ui, sans-serif';

  function thema() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function farben() { return FARBEN[thema()]; }

  // Glas auf der Zeichenfläche: halbdurchsichtige Fläche, weicher Schatten, Lichtkante oben, feiner Rand. Echte Unschärfe
  // gibt es dort nicht, die Fläche ist dafür etwas dichter als F.glas im CSS. Mit „Transparenz reduzieren“ (oder der
  // Testklasse a-ohne-glas) fest wie im CSS: #F9F9F9 bzw. #2C2C2E, ohne Glanz.
  var wenigerGlas = window.matchMedia ? matchMedia('(prefers-reduced-transparency: reduce)') : null;
  function fest() { return (wenigerGlas && wenigerGlas.matches) || root.classList.contains('a-ohne-glas'); }
  function kapsel(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  }
  function glas(c, x, y, w, h, r, o) {
    o = o || {};
    var F = FARBEN[o.dunkel === undefined ? thema() : (o.dunkel ? 'dark' : 'light')];
    var dunkel = F === FARBEN.dark, ohne = fest();
    c.save();
    kapsel(c, x, y, w, h, r);
    c.shadowColor = F.schatten; c.shadowBlur = 24; c.shadowOffsetY = 8;
    c.fillStyle = o.tint || (ohne ? (dunkel ? '#2C2C2E' : '#F9F9F9') : dunkel ? 'rgba(44,44,46,0.82)' : 'rgba(255,255,255,0.86)');
    c.fill();
    c.shadowColor = 'transparent';
    if (ohne) { c.lineWidth = 1; c.strokeStyle = F.glasRand; c.stroke(); c.restore(); return; }
    // Glanz: oben heller, zur Mitte hin weg
    var g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, dunkel ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.55)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fill();
    // Lichtkante innen oben und feiner Rand außen
    c.lineWidth = 1;
    c.strokeStyle = F.glasRand; c.stroke();
    kapsel(c, x + 0.75, y + 0.75, w - 1.5, h - 1.5, Math.max(0, r - 0.75));
    var k = c.createLinearGradient(0, y, 0, y + h);
    k.addColorStop(0, o.tint ? 'rgba(255,255,255,0.45)' : F.glasKante);
    k.addColorStop(0.35, 'rgba(255,255,255,0)');
    c.strokeStyle = k; c.stroke();
    c.restore();
  }

  // Symbole im Stil von SF Symbols (Strichstärke wie „semibold“), Ansichtsfeld 24 × 24
  var S = {
    chevronLinks: '<path d="M15 4.5 7.5 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    chevronRechts: '<path d="M9 4.5 16.5 12 9 19.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    chevronRunter: '<path d="M4.5 9 12 16.5 19.5 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    haken: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    kreuz: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    sonne: '<circle cx="12" cy="12" r="4.6" fill="currentColor"/><path d="M12 1.8v2.6M12 19.6v2.6M4.8 4.8l1.85 1.85M17.35 17.35l1.85 1.85M1.8 12h2.6M19.6 12h2.6M4.8 19.2l1.85-1.85M17.35 6.65l1.85-1.85" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mond: '<path d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a8.6 8.6 0 1 0 11 11z" fill="currentColor"/>',
    ton: '<path d="M3.5 9.2h3.3L11.6 5v14l-4.8-4.2H3.5z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M15 8.6a4.8 4.8 0 0 1 0 6.8M17.9 5.8a8.8 8.8 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    tonAus: '<path d="M3.5 9.2h3.3L11.6 5v14l-4.8-4.2H3.5z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    person: '<circle cx="12" cy="7.6" r="4.1" fill="currentColor"/><path d="M4 20.2c0-4 3.6-6.6 8-6.6s8 2.6 8 6.6z" fill="currentColor"/>',
    personen: '<circle cx="9" cy="8" r="3.6" fill="currentColor"/><path d="M2.4 19.6c0-3.5 3-5.8 6.6-5.8s6.6 2.3 6.6 5.8z" fill="currentColor"/><circle cx="16.6" cy="8.6" r="3" fill="currentColor" opacity=".55"/><path d="M16.6 13.2c3 0 5.2 2 5.2 5h-4.5" fill="currentColor" opacity=".55"/>',
    globus: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.7 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.7-3.8-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="1.9"/>',
    spielen: '<path d="M7 4.6v14.8c0 .8.9 1.3 1.6.9l12-7.4c.6-.4.6-1.3 0-1.7l-12-7.4C7.9 3.3 7 3.8 7 4.6z" fill="currentColor"/>',
    info: '<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="M12 10.8v6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7.4" r="1.4" fill="#fff"/>',
    haus: '<path d="M12 2.6 1.6 12.2h3.2v9.2h5.4v-6.3h3.6v6.3h5.4v-9.2h3.2z" fill="currentColor"/>',
    pokal: '<path d="M7 3.5h10v5.2a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 5.5H3.8c0 3 1.4 4.6 3.6 4.9M17 5.5h3.2c0 3-1.4 4.6-3.6 4.9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.6 13.4h2.8l.5 4H10.1zM7.5 18.4h9v2.1h-9z" fill="currentColor"/>'
  };

  // Ringknauf (Zurück und Los): runder, leicht gewölbter Knauf mit silbernem Symbol, darum ein schillernder Ring, der
  // oben warm leuchtet. Dieselben Farben wie --a-ring im CSS. Für Zeichenflächen; der Ring dreht sich langsam
  // (eine Runde in 9 s), außer bei „Bewegung reduzieren“. o: { symbol: 'spielen' | 'haus', dunkel, zeit (ms) }
  var RING = [[0, '#ffffff'], [0.05, '#ffc46b'], [0.1, '#ff5a36'], [0.18, '#2c2c30'], [0.32, '#2c2c30'], [0.39, '#3d8bff'],
    [0.46, '#ffffff'], [0.52, '#ffd07a'], [0.57, '#ff4d6d'], [0.63, '#8a5cff'], [0.7, '#2c2c30'], [0.84, '#2c2c30'], [0.92, '#4aa8ff'], [1, '#ffffff']];
  var ICON = { spielen: 'M8.2 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.3 0-1.7L9.8 4.4c-.7-.5-1.6 0-1.6.8z', haus: 'M12 2.6 1.6 12.2h3.2v9.2h5.4v-6.3h3.6v6.3h5.4v-9.2h3.2z' };
  var ruhig = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  function ring(c, cx, cy, r, o) {
    o = o || {};
    var dunkel = o.dunkel === undefined ? thema() === 'dark' : o.dunkel;
    var w = (ruhig && ruhig.matches) ? 0 : ((o.zeit === undefined ? Date.now() : o.zeit) / 9000) * Math.PI * 2;
    var lw = Math.max(1.5, r * 0.16);
    c.save();
    // Leuchten: oben warm, links kühl
    var g = c.createRadialGradient(cx, cy - r * 0.75, 0, cx, cy - r * 0.75, r * 1.5);
    g.addColorStop(0, dunkel ? 'rgba(255,170,80,0.42)' : 'rgba(255,170,80,0.28)'); g.addColorStop(1, 'rgba(255,170,80,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy - r * 0.75, r * 1.5, 0, 6.2832); c.fill();
    // Ring
    var rg;
    if (c.createConicGradient) { rg = c.createConicGradient(w - Math.PI / 2, cx, cy); RING.forEach(function (s) { rg.addColorStop(s[0], s[1] === '#2c2c30' && !dunkel ? '#d1d1d6' : s[1]); }); }
    else { rg = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); rg.addColorStop(0, '#4aa8ff'); rg.addColorStop(0.5, '#ffffff'); rg.addColorStop(1, '#ff5a36'); }
    c.beginPath(); c.arc(cx, cy, r - lw / 2, 0, 6.2832); c.lineWidth = lw; c.strokeStyle = rg; c.stroke();
    // Knauf
    var kr = r - lw * 1.15, kg = c.createRadialGradient(cx, cy - kr * 0.45, 0, cx, cy, kr);
    kg.addColorStop(0, dunkel ? '#4a4a4f' : '#ffffff'); kg.addColorStop(1, dunkel ? '#26262a' : '#e3e3e8');
    c.beginPath(); c.arc(cx, cy, kr, 0, 6.2832); c.fillStyle = kg; c.fill();
    c.lineWidth = 1; c.strokeStyle = dunkel ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)'; c.stroke();
    // Symbol in Silber (dunkel) bzw. Graphit (hell)
    var p = ICON[o.symbol] || ICON.spielen, k = kr * 0.96 / 12 * 0.5;
    if (window.Path2D) {
      c.translate(cx - 12 * k, cy - 12 * k); c.scale(k, k);
      var sg = c.createLinearGradient(0, 3, 0, 21);
      sg.addColorStop(0, dunkel ? '#ffffff' : '#7c7c82'); sg.addColorStop(1, dunkel ? '#b4b4ba' : '#2c2c30');
      c.fillStyle = sg; c.fill(new Path2D(p));
    }
    c.restore();
  }
  function symbol(name, groesse) {
    var g = groesse || 20;
    return '<svg class="a-symbol" viewBox="0 0 24 24" width="' + g + '" height="' + g + '" aria-hidden="true" focusable="false">' + (S[name] || '') + '</svg>';
  }

  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  window.Apfel = { TOENE: TOENE, REIHE: REIHE, FARBEN: FARBEN, farben: farben, SCHRIFT: SCHRIFT, glas: glas, ring: ring, symbol: symbol, SYMBOLE: S };

  // Große Momente (früher Krakel- oder Leuchtschrift) sind schlichter, fetter Text; Ränder von Hand gibt es nicht
  if (window.Plan) {
    Plan.krakel = function (t) { return '<span class="a-moment">' + esc(t) + '</span>'; };
    Plan.hand = function () {};
  }
  // Hell/Dunkel-Knopf (thema.js) mit Symbolen wie in iOS: Mond = Dunkel einschalten, Sonne = Hell einschalten
  if (window.Thema && Thema.knopf) {
    var knopf = Thema.knopf;
    Thema.knopf = function () {
      var b = knopf.apply(this, arguments);
      var sync = function () { b.innerHTML = symbol(Thema.aktuell() === 'dark' ? 'sonne' : 'mond', 20); };
      new MutationObserver(function () { if (!b.querySelector('.a-symbol')) sync(); }).observe(b, { childList: true });
      sync();
      return b;
    };
  }
})();
