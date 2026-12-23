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
//   Apfel.figur(farbe, groesse, o) – Figur zur Profilfarbe (eigene Form je Farbe) als SVG-Zeichenkette
//   Apfel.figurBild(farbe, groesse, dunkel) – dieselbe Figur als Bild für Zeichenflächen (null, solange sie lädt)
//   Apfel.symbol(name, groesse)  : Symbol im Stil von SF Symbols als SVG-Zeichenkette (currentColor)
//   Apfel.ruhig()                : true bei „Bewegung reduzieren“ (dann kein Wackeln, Zoomen, Pulsieren)
//   Apfel.mehrKontrast()         : true bei „Kontrast erhöhen“; farben() liefert dann die kräftigeren Werte
//   Apfel.naechstes(von, richtung, rechtecke): Index des nächsten Rechtecks in der Richtung (Controller), sonst -1
//   Apfel.ohneGlas(an)           : „Transparenz reduzieren“ aus den Einstellungen lesen oder setzen (spiele-ohne-glas)
//   Apfel.akzent(farbe)          : Profilfarbe für die Farbflächen hinter dem Glas (--a-akzent), sonst Blau
//   Bewegung (alles hält sich selbst an „Bewegung reduzieren“):
//   Apfel.auftritt(elemente, o)  : nacheinander von unten hereingleiten, o: { abstand (ms), weg (px), dauer (ms), start (ms) }
//   Apfel.huepf(el, staerke)     : kurz aufhüpfen (Punktstand, Marke); Apfel.wackel(el): kurz den Kopf schütteln („geht nicht“)
//   Apfel.zahl(el, wert, o)      : Zahl steht sofort, läuft ab dem nächsten Bild vom alten Wert hoch, o: { von, dauer, text(n) }
//   Apfel.flip(eltern, aendern)  : aendern() ordnet Kinder um, sie gleiten an ihren neuen Platz (gleich: data-flip oder Element)
//   Apfel.konfetti(o)            : Konfetti über der Seite, fängt keine Klicks ab, o: { farben, menge, x, y } (x, y: 0…1)
//   Apfel.weich(ist, ziel, dt, t): für Zeichenflächen: Wert dem Ziel nähern, nach t Sekunden zu 63 %, bei jeder Bildrate gleich
//   Apfel.feder(o)               : gedämpfte Feder für Zeichenflächen { x, v, ziel, schritt(dt), setz(x) }, o: { x, steif, daempf }
//   Apfel.guete                  : melde(ms) je gezeichnetem Bild; stufe 0 voll, 1 und 2 sparsamer, wenn das Gerät nicht nachkommt
//   Apfel.wennPeer(ja, nein, warte): Online-Baustein (lib/peerjs.min.js) laden, falls er noch nicht da ist, dann ja(); solange er
//                                  lädt: warte(); klappt es nicht: nein(). Wartet mehreres, zählt der letzte Aufruf.
//                                  Ohne Angaben: nur schon mal laden
//   Apfel.controller             : Controller bedient Menüs (schritt, menue(an), verbunden(), zuletzt()), siehe unten
//   Von selbst: Sheets (.a-sheet) wachsen aus dem Knopf, der sie geöffnet hat; Scroll-Rand unter Leiste und Los;
//   in Chromium brechen kleine Glasknöpfe das Licht am Rand (Safari behält die Unschärfe).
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

  // Kontrast erhöhen (wie iOS): kräftigere Systemfarben, deckendere Zweittexte, Glas fast deckend mit Rand.
  // farben() und glas() nehmen diese Werte, wenn die Einstellung an ist (oder die Testklasse a-mehr-kontrast).
  var KONTRAST = {
    light: Object.assign({}, FARBEN.light, { blau: '#0040DD', rot: '#D70015', gruen: '#248A3D', orange: '#C93400', lila: '#8944AB', pink: '#D30F45', indigo: '#3634A3',
      label2: 'rgba(60,60,67,0.85)', label3: 'rgba(60,60,67,0.6)', trenner: 'rgba(60,60,67,0.6)', fuell3: 'rgba(118,118,128,0.2)',
      glas: 'rgba(255,255,255,0.92)', glasRand: 'rgba(60,60,67,0.6)' }),
    dark: Object.assign({}, FARBEN.dark, { blau: '#409CFF', rot: '#FF6961', gruen: '#30DB5B', orange: '#FFB340', lila: '#DA8FFF', pink: '#FF6482', indigo: '#7D7AFF',
      label2: 'rgba(235,235,245,0.85)', label3: 'rgba(235,235,245,0.6)', trenner: 'rgba(124,124,128,0.9)', fuell3: 'rgba(118,118,128,0.36)',
      glas: 'rgba(44,44,46,0.94)', glasRand: 'rgba(235,235,245,0.6)' })
  };
  var mehrKontrastMq = window.matchMedia ? matchMedia('(prefers-contrast: more)') : null;
  function mehrKontrast() { return (mehrKontrastMq && mehrKontrastMq.matches) || root.classList.contains('a-mehr-kontrast'); }
  function thema() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function farben(th) { return (mehrKontrast() ? KONTRAST : FARBEN)[th || thema()]; }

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
    var th = o.dunkel === undefined ? thema() : (o.dunkel ? 'dark' : 'light');
    var F = farben(th), dunkel = th === 'dark', kontrast = mehrKontrast(), ohne = fest() || kontrast;
    c.save();
    kapsel(c, x, y, w, h, r);
    c.shadowColor = F.schatten; c.shadowBlur = 24; c.shadowOffsetY = 8;
    c.fillStyle = o.tint || (ohne ? (dunkel ? '#2C2C2E' : '#F9F9F9') : dunkel ? 'rgba(44,44,46,0.82)' : 'rgba(255,255,255,0.86)');
    c.fill();
    c.shadowColor = 'transparent';
    if (ohne) { c.lineWidth = kontrast ? 1.5 : 1; c.strokeStyle = F.glasRand; c.stroke(); c.restore(); return; }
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
    zahnrad: '<path d="M19.56 9.71 L22.02 10.07 L22.02 13.93 L19.56 14.29 L18.96 15.73 L20.45 17.72 L17.72 20.45 L15.73 18.96 L14.29 19.56 L13.93 22.02 L10.07 22.02 L9.71 19.56 L8.27 18.96 L6.28 20.45 L3.55 17.72 L5.04 15.73 L4.44 14.29 L1.98 13.93 L1.98 10.07 L4.44 9.71 L5.04 8.27 L3.55 6.28 L6.28 3.55 L8.27 5.04 L9.71 4.44 L10.07 1.98 L13.93 1.98 L14.29 4.44 L15.73 5.04 L17.72 3.55 L20.45 6.28 L18.96 8.27Z M12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8z" fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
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


  // ---------- Figuren: eine pro Profilfarbe (Avatar, Farbwahl, Punkte in Lobby und Ranglisten) ----------
  // Jede Farbe hat ihre eigene Form, damit man sich auch ohne Farbsehen erkennt (Rot/Grün, Orange/Gelb). Gezeichnet
  // wie eine weiche Kugel: Licht oben links, dunklerer Rand, Glanzlicht, ab 28 px ein Schein in der eigenen Farbe.
  // Alle Gesichter freundlich und schlicht (zwei Augen, ein Mund), damit sie auch winzig funktionieren.
  //   Apfel.figur(schluessel, groesse, { dunkel }) – SVG-Zeichenkette, Ansichtsfeld 100 × 100
  function hexMisch(hex, ziel, t) {
    var a = [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); });
    var b = ziel === 'w' ? [255, 255, 255] : [0, 0, 0];
    return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2); }).join('');
  }
  function zacken(n, ra, ri, cx, cy, dreh) {   // Stern- und Sonnenform als Punktliste
    var p = [];
    for (var i = 0; i < n * 2; i++) {
      var a = dreh + i * Math.PI / n, r = i % 2 ? ri : ra;
      p.push((cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1));
    }
    return 'M' + p.join('L') + 'Z';
  }
  function kreise(l) { return l.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '"/>'; }).join(''); }
  var blume = [], i;
  for (i = 0; i < 6; i++) blume.push([+(50 + Math.cos(i * Math.PI / 3 - Math.PI / 2) * 27).toFixed(1), +(52 + Math.sin(i * Math.PI / 3 - Math.PI / 2) * 27).toFixed(1), 17]);
  blume.push([50, 52, 26]);
  var FORMEN = {
    kugel: '<circle cx="50" cy="52" r="40"/>',
    herz: '<path d="M50 90C22 70 8 54 9 36C10 21 22 12 35 13C43 14 48 19 50 24C52 19 57 14 65 13C78 12 90 21 91 36C92 54 78 70 50 90Z"/>',
    kleeblatt: kreise([[50, 29, 22], [73, 52, 22], [50, 75, 22], [27, 52, 22], [50, 52, 22]]),
    blume: kreise(blume),
    sonne: '<path d="' + zacken(12, 46, 36, 50, 52, -Math.PI / 2) + '" stroke-width="7" stroke-linejoin="round"/>',
    wolke: kreise([[27, 60, 17], [44, 44, 22], [65, 41, 21], [79, 59, 15]]) + '<rect x="10" y="56" width="82" height="28" rx="14"/>',
    stern: '<path d="' + zacken(5, 46, 24, 50, 56, -Math.PI / 2) + '" stroke-width="12" stroke-linejoin="round"/>',
    quadrat: '<rect x="11" y="13" width="78" height="78" rx="26"/>'
  };
  // Gesicht je Figur: Augen (offen, froh = Bögen, zwinkern), Mund (Lächeln, offen, klein rund), Wangen
  var FIGUREN = {
    blau: { form: 'kugel', name: 'Kugel', augen: 'offen', mund: 'laecheln' },
    rot: { form: 'herz', name: 'Herz', augen: 'froh', mund: 'laecheln', y: -2 },
    gruen: { form: 'kleeblatt', name: 'Kleeblatt', augen: 'offen', mund: 'offen' },
    lila: { form: 'blume', name: 'Blume', augen: 'zwinkern', mund: 'laecheln' },
    orange: { form: 'sonne', name: 'Sonne', augen: 'offen', mund: 'offen' },
    pink: { form: 'wolke', name: 'Wolke', augen: 'offen', mund: 'laecheln', wangen: true, y: 6 },
    gelb: { form: 'stern', name: 'Stern', augen: 'offen', mund: 'rund', y: 4 },
    braun: { form: 'quadrat', name: 'Würfel', augen: 'froh', mund: 'offen' }
  };
  var figurNr = 0, TINTE = '#1C1C1E';
  function gesicht(f, klein) {
    var y = 50 + (f.y || 0), h = '', auge = function (x, art) {
      if (art === 'froh') return '<path d="M' + (x - 6) + ' ' + (y + 1) + 'q6 -8 12 0" fill="none" stroke="' + TINTE + '" stroke-width="4.5" stroke-linecap="round"/>';
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="5.6" ry="7.2" fill="' + TINTE + '"/>' +
        (klein ? '' : '<circle cx="' + (x + 1.8) + '" cy="' + (y - 2.6) + '" r="2" fill="#fff"/>');
    };
    h += auge(39, f.augen === 'zwinkern' ? 'froh' : f.augen) + auge(61, f.augen);
    var m = y + 13;
    if (f.mund === 'laecheln') h += '<path d="M41 ' + m + 'q9 9 18 0" fill="none" stroke="' + TINTE + '" stroke-width="4.5" stroke-linecap="round"/>';
    else if (f.mund === 'offen') h += '<path d="M40 ' + (m - 1) + 'h20q0 12 -10 12t-10 -12z" fill="' + TINTE + '"/>' +
      (klein ? '' : '<path d="M44.5 ' + (m + 8) + 'q5.5 -5 11 0q-5.5 4 -11 0z" fill="#FF6B6B"/>');
    else if (f.mund === 'rund') h += '<ellipse cx="50" cy="' + (m + 1) + '" rx="4.2" ry="5" fill="' + TINTE + '"/>';
    if (f.wangen && !klein) h += '<ellipse cx="30" cy="' + (y + 9) + '" rx="5" ry="3" fill="#fff" opacity=".35"/><ellipse cx="70" cy="' + (y + 9) + '" rx="5" ry="3" fill="#fff" opacity=".35"/>';
    return h;
  }
  function figur(k, groesse, o) {
    o = o || {};
    var g = groesse || 44, th = o.dunkel === undefined ? thema() : (o.dunkel ? 'dark' : 'light');
    var schl = FIGUREN[k] ? k : 'blau', f = FIGUREN[schl], hex = FARBEN[th][schl];
    var id = 'a-fig-' + (++figurNr), klein = g < 24, schein = g >= 28, form = FORMEN[f.form];
    // Farben als CSS-Variable (folgen Hell/Dunkel ohne Neuzeichnen); die Hex-Werte stehen als Rückfall daneben
    // (o.fest: nur Hex, für Bilder auf Zeichenflächen, wo es keine CSS-Variablen gibt)
    var v = o.fest ? null : 'var(--a-' + schl + ',' + hex + ')';
    var stopp = function (off, hx, css) { return '<stop offset="' + off + '" stop-color="' + hx + '"' + (v ? ' style="stop-color:' + css + '"' : '') + '/>'; };
    var mal = function (hx) { return v ? ' fill="' + hx + '" stroke="' + hx + '" style="fill:' + v + ';stroke:' + v + '"' : ' fill="' + hx + '" stroke="' + hx + '"'; };
    return '<svg class="a-figur" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + g + '" height="' + g + '" role="img" aria-label="' + f.name + '" style="overflow:visible">' +
      '<defs><radialGradient id="' + id + 'v" gradientUnits="userSpaceOnUse" cx="38" cy="32" r="72">' +
      stopp(0, hexMisch(hex, 'w', 0.5), 'color-mix(in srgb,' + v + ' 50%,#fff)') + stopp(0.55, hex, v) +
      stopp(1, hexMisch(hex, 's', 0.28), 'color-mix(in srgb,' + v + ' 72%,#000)') + '</radialGradient>' +
      '<radialGradient id="' + id + 'g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      (schein ? '<filter id="' + id + 's" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>' : '') + '</defs>' +
      (schein ? '<g' + mal(hex) + ' opacity=".45" filter="url(#' + id + 's)" transform="translate(0 6)">' + form + '</g>' : '') +
      '<g fill="url(#' + id + 'v)" stroke="url(#' + id + 'v)">' + form + '</g>' +
      (klein ? '' : '<ellipse cx="36" cy="27" rx="15" ry="8" fill="url(#' + id + 'g)" transform="rotate(-24 36 27)"/>') +
      gesicht(f, klein) + '</svg>';
  }
  // Figur als Bild für Zeichenflächen (je Farbe, Größe und Thema einmal gebaut). Gibt das Bild zurück, sobald es
  // geladen ist, vorher null (dann zeichnet die Seite im nächsten Bild noch ihren Farbpunkt).
  var figurBilder = {};
  function figurBild(k, groesse, dunkel) {
    var key = k + ':' + groesse + ':' + (dunkel ? 1 : 0), b = figurBilder[key];
    if (!b) {
      b = figurBilder[key] = new Image();
      b.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(figur(k, groesse, { dunkel: !!dunkel, fest: true }));
    }
    return b.complete && b.naturalWidth ? b : null;
  }


  // Transparenz reduzieren aus den Einstellungen (Safari meldet die Systemeinstellung nicht zuverlässig): gespeichert
  // unter 'spiele-ohne-glas', gilt auf allen Seiten über die Klasse a-ohne-glas. Ohne Argument nur lesen.
  var OHNE_GLAS = 'spiele-ohne-glas';
  try { if (localStorage.getItem(OHNE_GLAS) === '1') root.classList.add('a-ohne-glas'); } catch (e) {}
  function ohneGlas(an) {
    if (an !== undefined) {
      try { if (an) localStorage.setItem(OHNE_GLAS, '1'); else localStorage.removeItem(OHNE_GLAS); } catch (e) {}
      root.classList.toggle('a-ohne-glas', !!an);
    }
    return root.classList.contains('a-ohne-glas');
  }

  // Farbflächen hinter dem Glas (apfel.css body::before): die größte in der Profilfarbe, die zweite Lila (bei Lila
  // Blau, damit es zwei verschiedene bleiben). Ohne gültige Farbe Blau. Start aus dem gespeicherten Profil.
  var AKZENTE = ['blau', 'rot', 'gruen', 'lila', 'orange', 'pink', 'gelb', 'braun'];
  function akzent(farbe) {
    var k = AKZENTE.indexOf(farbe) >= 0 ? farbe : 'blau';
    if (root.style && root.style.setProperty) {
      root.style.setProperty('--a-akzent', 'var(--a-' + k + ')');
      root.style.setProperty('--a-akzent2', 'var(--a-' + (k === 'lila' ? 'blau' : 'lila') + ')');
    }
    return k;
  }
  var profilFarbe = function (json) { try { return (JSON.parse(json) || {}).farbe; } catch (e) { return null; } };
  try { akzent(profilFarbe(localStorage.getItem('spiele-profil'))); } catch (e) { akzent(); }

  // Räumliche Navigation (Controller): von einem Rechteck {x,y,w,h} aus das nächste in der Richtung
  // ('hoch' | 'runter' | 'links' | 'rechts'). Gibt den Index in rechtecke zurück, -1 wenn dort nichts liegt.
  // Wertung: Abstand Kante zu Kante in Richtung plus dreimal der Versatz quer dazu (0, wenn sie sich überlappen),
  // so gewinnt, was in derselben Zeile oder Spalte liegt; bei Gleichstand der kleinere Mittenabstand.
  function naechstes(von, richtung, rechtecke) {
    var waag = richtung === 'links' || richtung === 'rechts', vor = richtung === 'rechts' || richtung === 'runter' ? 1 : -1;
    var mx = function (r) { return r.x + r.w / 2; }, my = function (r) { return r.y + r.h / 2; };
    var lueke = function (a1, a2, b1, b2) { return Math.max(0, b1 - a2, a1 - b2); };
    var best = -1, bWert = Infinity, bAbst = Infinity;
    for (var i = 0; i < rechtecke.length; i++) {
      var k = rechtecke[i];
      if (k.x === von.x && k.y === von.y && k.w === von.w && k.h === von.h) continue;
      var d = waag ? (mx(k) - mx(von)) * vor : (my(k) - my(von)) * vor;
      if (d <= 0) continue;
      var haupt = waag ? lueke(von.x, von.x + von.w, k.x, k.x + k.w) : lueke(von.y, von.y + von.h, k.y, k.y + k.h);
      var quer = waag ? lueke(von.y, von.y + von.h, k.y, k.y + k.h) : lueke(von.x, von.x + von.w, k.x, k.x + k.w);
      var wert = haupt + 3 * quer, abst = Math.hypot(mx(k) - mx(von), my(k) - my(von));
      if (wert < bWert || (wert === bWert && abst < bAbst)) { best = i; bWert = wert; bAbst = abst; }
    }
    return best;
  }

  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  window.Apfel = { TOENE: TOENE, REIHE: REIHE, FARBEN: FARBEN, farben: farben, SCHRIFT: SCHRIFT, glas: glas, ring: ring, symbol: symbol, SYMBOLE: S, figur: figur, figurBild: figurBild, FIGUREN: FIGUREN,
    ruhig: function () { return !!(ruhig && ruhig.matches); }, mehrKontrast: mehrKontrast, naechstes: naechstes, ohneGlas: ohneGlas, akzent: akzent };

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
  // Der Online-Baustein (PeerJS) startet erst, wenn jemand auf Online geht: allein sein Start hält ein Handy eine gute Sekunde
  // auf, und so lange stünde das Menü. Die Seiten holen die Datei nach dem Laden schon mal vor (<link rel="prefetch">).
  // Klappt es nicht (kein Internet), versucht der nächste Aufruf es noch einmal.
  var peerWunsch = 0, peerSkript = null;
  window.Apfel.wennPeer = function (ja, nein, warte) {
    var ich = ja ? ++peerWunsch : -1;
    if (window.Peer) { if (ja) ja(); return; }
    if (warte) warte();
    if (!peerSkript) {
      peerSkript = document.createElement('script'); peerSkript.src = 'lib/peerjs.min.js';
      peerSkript.addEventListener('error', function () { this.remove(); peerSkript = null; });
      document.head.appendChild(peerSkript);
    }
    var fertig = function () { if (ich !== peerWunsch) return; if (window.Peer) ja(); else if (nein) nein(); };
    peerSkript.addEventListener('load', fertig); peerSkript.addEventListener('error', fertig);
  };
  // ---------- Bewegung und Glas zum Anfassen ----------
  // (nur in einem echten Browser; der Mini-Browser der Node-Tests hat kein DOM)
  if (typeof document.createElement !== 'function' || typeof document.addEventListener !== 'function') return;
  addEventListener('storage', function (e) {
    if (e.key === OHNE_GLAS) root.classList.toggle('a-ohne-glas', e.newValue === '1');
    if (e.key === 'spiele-profil') akzent(profilFarbe(e.newValue));   // Farbe in einem anderen Tab geändert
  });
  var bereit = function (f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); };

  // Leuchtring am Ringknauf (Zurück, Los): ein eigenes Element, das nur gedreht wird (apfel.css .a-ring). Die Seiten bauen ihre
  // Knöpfe oft neu oder ersetzen den Text: der Beobachter legt den Ring dann noch vor dem nächsten Bild wieder an.
  bereit(function () {
    var KNAUF = '.a-zurueck,.a-los .plan-go:not(.zweit),.a-los .a-knopf:not(.zweit):not(.glas)';
    var ringAn = function (el) {
      for (var k = el.lastElementChild; k; k = k.previousElementSibling) if (k.className === 'a-ring') return;
      var r = document.createElement('span'); r.className = 'a-ring'; r.setAttribute('aria-hidden', 'true');
      el.appendChild(r);
    };
    var alle = function (n) {
      if (n.nodeType !== 1) return;
      if (n.matches(KNAUF)) ringAn(n);
      [].forEach.call(n.querySelectorAll(KNAUF), ringAn);
    };
    alle(document.body);
    new MutationObserver(function (liste) {
      liste.forEach(function (m) { if (m.target.matches(KNAUF)) ringAn(m.target); [].forEach.call(m.addedNodes, alle); });
    }).observe(document.body, { childList: true, subtree: true });
  });

  // Scroll-Rand: zwei feste Bänder (apfel.css .a-rand), sichtbar nur, wenn Inhalt unter der Leiste oben bzw. unter
  // Los liegt. Seiten, die nicht scrollen (Spiele), bekommen nie ein Band.
  bereit(function () {
    var oben = document.createElement('div'), unten = document.createElement('div');
    oben.className = 'a-rand oben'; unten.className = 'a-rand unten';
    oben.setAttribute('aria-hidden', 'true'); unten.setAttribute('aria-hidden', 'true');
    document.body.appendChild(oben); document.body.appendChild(unten);
    var plan = 0;
    // Was scrollt: die Seite selbst oder (Hakenschlag, Rauswurf) eine Ebene, in der Los liegt
    var scroller = function () {
      var los = document.querySelector('.a-los:not([hidden])');
      for (var e = los && los.parentElement; e && e !== document.body && e !== root; e = e.parentElement) {
        var oy = getComputedStyle(e).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && e.scrollHeight > e.clientHeight + 1) return e;
      }
      return document.scrollingElement || root;
    };
    var gerollt = true;   // seit der letzten Prüfung gescrollt oder andere Größe
    var pruefen = function () {
      plan = 0;
      // Kein Los zu sehen (laufendes Spiel) und nichts gescrollt: nichts messen, sonst rechnet der Browser die Seite doppelt
      var los = document.querySelector('.a-los:not([hidden])');
      if (los && los.closest('[hidden]')) los = null;
      if (!los && !gerollt) { root.classList.remove('a-unter-los'); return; }
      gerollt = false;
      // Scrollt eine eigene Ebene (Menü in Hakenschlag, Rauswurf), liegen Zurück und Los in deren Stapel: ein Band
      // auf Seitenebene läge über ihnen. Dann kein Band.
      var se = scroller(), seite = se === document.scrollingElement || se === root;
      var y = seite ? se.scrollTop : 0, rest = seite ? se.scrollHeight - y - innerHeight : 0;
      root.classList.toggle('a-unter-leiste', y > 2 && !!document.querySelector('.a-leiste'));
      root.classList.toggle('a-unter-los', rest > 2 && !!los && los.getClientRects().length > 0);
    };
    var bald = function () { if (!plan) plan = requestAnimationFrame(pruefen); };
    var rollt = function () { gerollt = true; bald(); };
    document.addEventListener('scroll', rollt, { passive: true, capture: true }); addEventListener('resize', rollt);
    // Nur echte Änderungen: ein neuer Text oder hidden/class mit demselben Wert noch einmal gesetzt zählt nicht
    var echt = function (m) {
      if (m.type === 'attributes') return m.oldValue !== m.target.getAttribute(m.attributeName);
      return [].some.call(m.addedNodes, function (n) { return n.nodeType === 1; }) || [].some.call(m.removedNodes, function (n) { return n.nodeType === 1; });
    };
    new MutationObserver(function (liste) { if (!plan && liste.some(echt)) bald(); })
      .observe(document.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['hidden', 'class'] });
    if (window.ResizeObserver) new ResizeObserver(rollt).observe(document.body);
    pruefen();
  });

  // Morphing: ein Sheet wächst aus dem Knopf, der es gerade geöffnet hat (wie Liquid Glass in iOS 26). Merkt sich den
  // zuletzt gedrückten Knopf; startet kurz danach die Einblende-Animation eines .a-sheet, ersetzt sie eine Feder vom
  // Knopf aus: Position und Größe gleiten vom Knopf zum Sheet, der Inhalt blendet erst danach ein. Ohne Knopf
  // (Spielende, Taste Esc) bleibt das normale Hereingleiten. Bei „Bewegung reduzieren“ gar keine Bewegung.
  var gedrueckt = null;
  var merken = function (e) {
    var t = e.target && e.target.closest ? e.target.closest('button,a,[role="button"],.a-kachel,label') : null;
    if (t) gedrueckt = { el: t, rect: t.getBoundingClientRect(), zeit: performance.now() };
  };
  document.addEventListener('pointerdown', merken, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') merken({ target: document.activeElement }); }, true);
  var MORPH = 'cubic-bezier(.32,.72,0,1)';
  try { if (CSS.supports('transition-timing-function', 'linear(0,1)')) MORPH = 'linear(0,0.033,0.114,0.221,0.337,0.453,0.561,0.657,0.74,0.81,0.866,0.91,0.944,0.969,0.988,1,1.008,1.012,1.015,1.015,1.015,1.013,1.012,1.01,1.008,1.006,1.005,1.004,1)'; } catch (e) {}
  document.addEventListener('animationstart', function (e) {
    if (e.animationName !== 'a-sheet' || !e.target.animate) return;
    var g = gedrueckt; gedrueckt = null;
    if (!g || performance.now() - g.zeit > 1000 || window.Apfel.ruhig()) return;
    var s = e.target, k = g.rect;
    if (!k.width || !k.height || s.contains(g.el)) return;
    // die CSS-Animation (Hereingleiten von unten) abbrechen, dann vom Knopf aus federn
    s.getAnimations().forEach(function (a) { if (a.animationName === 'a-sheet') a.cancel(); });
    var r = s.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dx = (k.left + k.width / 2) - (r.left + r.width / 2), dy = (k.top + k.height / 2) - (r.top + r.height / 2);
    var sx = Math.max(0.05, k.width / r.width), sy = Math.max(0.05, k.height / r.height);
    var radius = parseFloat(getComputedStyle(s).borderTopLeftRadius) || 34;
    s.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', borderRadius: (k.height / 2 / sy) + 'px / ' + (k.height / 2 / sy) + 'px', opacity: 0.85 },
      { transform: 'none', borderRadius: radius + 'px', opacity: 1 }
    ], { duration: 560, easing: MORPH });
    Array.prototype.forEach.call(s.children, function (kind) {
      kind.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
    });
  }, true);

  // Lichtbrechung am Glasrand (nur Chromium: nur dort wirkt ein SVG-Filter in backdrop-filter; Safari und Firefox
  // behalten die normale Unschärfe). Nur für kleine Knöpfe der Bedienebene, nie über dem laufenden Spiel, nicht bei
  // „Transparenz reduzieren“ oder „Kontrast erhöhen“. Jede Form (Kreis, Kapsel je Breite) bekommt ihre eigene Karte:
  // am Rand werden die Pixel dahinter nach außen gezogen wie Licht an einer gewölbten Glaskante, innen bleibt alles.
  var BRECHUNG = '.a-zurueck,.a-kapsel,body > .theme-toggle,body > .sound-toggle,.a-rund,.a-los .plan-go,.a-los .a-knopf';
  var chromium = !!(navigator.userAgentData && navigator.userAgentData.brands &&
    navigator.userAgentData.brands.some(function (b) { return /Chromium/.test(b.brand); }));
  var filterSvg = null, filterFertig = {};
  function brechKarte(w, h, rand) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'), d = g.createImageData(w, h), r = h / 2;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var px = x + 0.5, py = y + 0.5, cx = Math.min(Math.max(px, r), w - r), ddx = px - cx, ddy = py - r, dist = Math.sqrt(ddx * ddx + ddy * ddy);
      var t = Math.max(0, 1 - (r - dist) / rand), stark = Math.min(1, t * t), nx = dist ? ddx / dist : 0, ny = dist ? ddy / dist : 0, i = (y * w + x) * 4;
      d.data[i] = 128 - nx * stark * 127; d.data[i + 1] = 128 - ny * stark * 127; d.data[i + 2] = 128; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0); return c.toDataURL();
  }
  function brechFilter(w, h) {
    var id = 'a-brechung-' + w + 'x' + h;
    if (filterFertig[id]) return id;
    if (!filterSvg) {
      filterSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      filterSvg.setAttribute('aria-hidden', 'true');
      filterSvg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      document.body.appendChild(filterSvg);
    }
    var rand = Math.min(h / 2, Math.max(8, h * 0.32));
    var f = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    f.setAttribute('id', id); f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', w); f.setAttribute('height', h);
    f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse'); f.setAttribute('color-interpolation-filters', 'sRGB');
    f.innerHTML = '<feImage href="' + brechKarte(w, h, rand) + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="k"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="k" scale="' + Math.round(h * 0.7) + '" xChannelSelector="R" yChannelSelector="G"/>';
    filterSvg.appendChild(f);
    filterFertig[id] = true;
    return id;
  }
  function brechen(el) {
    var aus = fest() || mehrKontrast() || el.closest('.a-sheet');
    var w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (aus || !w || !h || h > 72 || w > 480) { el.style.removeProperty('backdrop-filter'); el.style.removeProperty('-webkit-backdrop-filter'); el.classList.remove('a-bricht'); return; }
    var wert = 'url(#' + brechFilter(w, h) + ') blur(5px) saturate(180%)';
    if (el.style.backdropFilter !== wert) { el.style.backdropFilter = wert; el.classList.add('a-bricht'); }
  }
  if (chromium && window.ResizeObserver) bereit(function () {
    var ro = new ResizeObserver(function (eintraege) { eintraege.forEach(function (e) { brechen(e.target); }); });
    var gesehen = typeof WeakSet === 'function' ? new WeakSet() : null;
    var suchen = function () {
      document.querySelectorAll(BRECHUNG).forEach(function (el) {
        if (gesehen && gesehen.has(el)) return;
        if (gesehen) gesehen.add(el);
        ro.observe(el);
      });
    };
    suchen();
    var plan = 0;
    new MutationObserver(function () { if (!plan) plan = setTimeout(function () { plan = 0; suchen(); }, 120); })
      .observe(document.body, { childList: true, subtree: true });
    // Einstellungen geändert (Transparenz, Kontrast, Testklassen): alle neu prüfen
    var neu = function () { document.querySelectorAll(BRECHUNG).forEach(brechen); };
    [wenigerGlas, mehrKontrastMq].forEach(function (mq) { if (mq && mq.addEventListener) mq.addEventListener('change', neu); });
    new MutationObserver(neu).observe(root, { attributes: true, attributeFilter: ['class'] });
  });
  // ---------- Controller in Menüs ----------
  // Steuerkreuz oder linker Stick wählt den nächsten Knopf in der Richtung (Apfel.naechstes), A drückt, B ist Esc,
  // Start drückt Los. Gilt für jede Seite; im laufenden Spiel schaltet die Seite es mit Apfel.controller.menue(false) ab.
  // Die Schleife läuft nur, solange ein Controller verbunden ist. Mit Maus, Finger oder Tastatur ändert sich nichts.
  window.Apfel.controller = (function () {
    var SEL = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
    var FENSTER = '[role=dialog], [role=menu], .a-sheet';
    var LOS = '.a-los .plan-go:not(.zweit), .a-los .a-knopf:not(.zweit):not(.glas)';
    var menueAn = true, frisch = false, zuletzt = 'andere', vorher = {}, halten = null, schleife = 0;
    function pads() {
      try { return [].slice.call(navigator.getGamepads ? navigator.getGamepads() : []).filter(function (p) { return p && p.connected !== false; }); }
      catch (e) { return []; }
    }
    function gedrueckt(ps, i) { return ps.some(function (p) { var b = p.buttons && p.buttons[i]; return !!b && (b.pressed || b.value > 0.5); }); }
    function richtung(ps) {
      if (gedrueckt(ps, 12)) return 'hoch'; if (gedrueckt(ps, 13)) return 'runter';
      if (gedrueckt(ps, 14)) return 'links'; if (gedrueckt(ps, 15)) return 'rechts';
      for (var i = 0; i < ps.length; i++) {
        var ax = ps[i].axes[0] || 0, ay = ps[i].axes[1] || 0;
        if (Math.max(Math.abs(ax), Math.abs(ay)) > 0.5) return Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'rechts' : 'links') : (ay > 0 ? 'runter' : 'hoch');
      }
      return null;
    }
    function sichtbar(el) {
      if (!el.isConnected || !el.getClientRects().length || el.disabled) return false;
      if (el.closest('[hidden], [inert], .away')) return false;
      return getComputedStyle(el).visibility !== 'hidden';
    }
    // Was man sieht, wenn el den Fokus hat: unsichtbare Radios im Segmented Control zählen mit ihrem Segment,
    // Schalter in einer Listenzeile mit der ganzen Zeile (sonst läge der Schalter rechts außen und würde übersprungen)
    function flaeche(el) {
      if (el.matches('.a-segmente input')) return el.closest('label') || el;
      if (el.matches('input, select, textarea')) return el.closest('label.a-zeile') || el;
      return el;
    }
    function rechteck(el) { var r = flaeche(el).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
    // Schwebendes (Leiste oben, Los unten) darf den Fokus nicht verdecken: um den Rest weiterscrollen
    function scroller(el) {
      for (var e = el.parentElement; e && e !== document.body && e !== root; e = e.parentElement) {
        var oy = getComputedStyle(e).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && e.scrollHeight > e.clientHeight + 1) return e;
      }
      return null;
    }
    function freilegen(z) {
      if (z.closest('.a-los, .a-leiste')) return;
      var r = z.getBoundingClientRect(), oben = 0, unten = innerHeight;
      [].slice.call(document.querySelectorAll('.a-los')).filter(sichtbar).forEach(function (l) {
        [].slice.call(l.children).forEach(function (k) { var kr = k.getBoundingClientRect(); if (kr.height) unten = Math.min(unten, kr.top); });
      });
      [].slice.call(document.querySelectorAll('.a-leiste > *, body > .sound-toggle')).filter(sichtbar).forEach(function (k) {
        var kr = k.getBoundingClientRect(); if (kr.height && kr.left < r.right && kr.right > r.left) oben = Math.max(oben, kr.bottom);
      });
      var d = r.bottom + 12 > unten ? r.bottom + 12 - unten : r.top - 12 < oben ? r.top - 12 - oben : 0;
      if (!d) return;
      var sc = scroller(z);
      if (sc) sc.scrollTop += d; else scrollBy(0, d);
    }
    function fenster() {
      var f = [].slice.call(document.querySelectorAll(FENSTER)).filter(sichtbar);
      return f.length ? f[f.length - 1] : document;
    }
    function kandidaten() { return [].slice.call(fenster().querySelectorAll(SEL)).filter(sichtbar); }
    function fokussiere(el) {
      el.focus({ preventScroll: true });
      var z = flaeche(el);
      if (z.scrollIntoView) z.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      freilegen(z);
    }
    function anfang(ks) {
      var los = [].slice.call(document.querySelectorAll(LOS)).filter(function (el) { return ks.indexOf(el) >= 0; })[0];
      if (los) return los;
      return ks.slice().sort(function (a, b) { var ra = rechteck(a), rb = rechteck(b); return (ra.y - rb.y) || (ra.x - rb.x); })[0];
    }
    function bewegen(r) {
      var ks = kandidaten(), akt = document.activeElement;
      if (!ks.length) return;
      if (ks.indexOf(akt) < 0) { fokussiere(anfang(ks)); return; }
      var i = naechstes(rechteck(akt), r, ks.map(rechteck));
      if (i >= 0) fokussiere(ks[i]);
      else if (typeof api.amRand === 'function') api.amRand(r, akt);   // die Seite darf den Rand übernehmen
    }
    // Klasse nur schreiben, wenn sie sich ändert: jede Änderung an <html class> lässt die Lichtbrechung neu messen
    function benutzt() { zuletzt = 'controller'; if (!root.classList.contains('a-controller-fokus')) root.classList.add('a-controller-fokus'); }
    function andere() { zuletzt = 'andere'; if (root.classList.contains('a-controller-fokus')) root.classList.remove('a-controller-fokus'); }
    function schritt(zeit) {
      var ps = pads();
      if (!ps.length) { halten = null; vorher = {}; return; }
      var jetzt = { a: gedrueckt(ps, 0), b: gedrueckt(ps, 1), start: gedrueckt(ps, 9) }, r = richtung(ps);
      if (!menueAn || frisch) {
        // abgeschaltet, oder gerade wieder eingeschaltet: was jetzt gehalten wird, zählt erst nach dem Loslassen
        vorher = jetzt; halten = r ? { richtung: r, naechste: Infinity } : null; frisch = false;
        return;
      }
      var alt = vorher, neu = function (k) { return jetzt[k] && !alt[k]; };
      vorher = jetzt;
      if (r) {
        if (!halten || halten.richtung !== r) { halten = { richtung: r, naechste: zeit + 400 }; benutzt(); bewegen(r); }
        else if (zeit >= halten.naechste) { halten.naechste = zeit + 120; benutzt(); bewegen(r); }
      } else halten = null;
      if (neu('a')) {
        benutzt();
        var el = document.activeElement;
        if (el && kandidaten().indexOf(el) >= 0) el.click(); else bewegen('runter');
      }
      // B nur, wenn ein Menü oder Sheet offen ist (sonst nichts: im Spiel wäre Escape sonst Pause oder Verlassen)
      if (neu('b') && fenster() !== document) {
        benutzt();
        (document.activeElement || document).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
      }
      if (neu('start')) {
        benutzt();
        var los = [].slice.call(document.querySelectorAll(LOS)).filter(sichtbar)[0];
        if (los) los.click();
      }
    }
    function verbunden() { var p = pads()[0]; return p ? String(p.id).split(' (')[0] : null; }
    function laufen() {
      if (schleife) return;
      if (window.Apfel.wecken) window.Apfel.wecken();   // die Bildschleife des Spiels muss vor dieser hier dran sein, sonst startet Start das Spiel und hält es gleich wieder an
      var bild = function (t) { schleife = 0; if (!pads().length) return; schritt(t); schleife = requestAnimationFrame(bild); };
      schleife = requestAnimationFrame(bild);
    }
    function melden(text) {
      var m = document.createElement('div');
      m.className = 'a-meldung'; m.setAttribute('role', 'status'); m.textContent = text;
      document.body.appendChild(m);
      setTimeout(function () { m.classList.add('weg'); setTimeout(function () { m.remove(); }, 300); }, 2000);
    }
    var mitteilen = function () { dispatchEvent(new CustomEvent('apfel-controller', { detail: { verbunden: verbunden() } })); };
    addEventListener('gamepadconnected', function () { melden('Controller verbunden'); mitteilen(); laufen(); });
    addEventListener('gamepaddisconnected', mitteilen);
    document.addEventListener('pointerdown', andere, true);
    document.addEventListener('keydown', function (e) { if (e.isTrusted) andere(); }, true);
    bereit(function () { if (pads().length) laufen(); });
    var api = {
      amRand: null,   // function (richtung, von): in der Richtung liegt kein Ziel mehr
      schritt: schritt, verbunden: verbunden,
      menue: function (an) { if (an && !menueAn) frisch = true; menueAn = !!an; if (!an) halten = null; },
      zuletzt: function () { return zuletzt; }
    };
    return api;
  })();
})();

// ---------- Bewegung ----------
// Kleine Bausteine für alle Seiten, damit sich alles gleich anfühlt. Grundsatz: Der Endzustand gilt sofort (Text, Werte, Lage
// im Dokument), nur die Darstellung holt weich nach. So wartet nichts auf eine Animation, und bei „Bewegung reduzieren“
// bleibt einfach der Endzustand stehen.
(function () {
  'use strict';
  var A = window.Apfel, doc = document;
  var feder = function (n) { return getComputedStyle(doc.documentElement).getPropertyValue(n).trim() || 'ease-out'; };
  var alle = function (x) { return !x ? [] : x.nodeType ? [x] : Array.prototype.slice.call(x); };
  var still = function () { return A.ruhig() || doc.hidden; };

  A.auftritt = function (elemente, o) {
    o = o || {};
    if (still()) return;
    alle(elemente).filter(function (e) { return e && e.animate && e.getClientRects().length; }).forEach(function (e, i) {
      e.animate([{ opacity: 0, transform: 'translateY(' + (o.weg === undefined ? 14 : o.weg) + 'px)' }, { opacity: 1, transform: 'none' }],
        { duration: o.dauer || 420, delay: (o.start || 0) + Math.min(i, 12) * (o.abstand === undefined ? 35 : o.abstand), easing: feder('--a-morph'), fill: 'backwards' });
    });
  };
  A.huepf = function (el, staerke) {
    if (!el || !el.animate || still()) return;
    el.animate([{ scale: 1 }, { scale: 1 + (staerke || 0.18), offset: 0.3 }, { scale: 1 }], { duration: 380, easing: 'cubic-bezier(.3,.7,.3,1)' });
  };
  A.wackel = function (el) {
    if (!el || !el.animate || still()) return;
    el.animate([0, -7, 6, -4, 2, 0].map(function (x) { return { translate: x + 'px 0' }; }), { duration: 340, easing: 'ease-out' });
  };
  var laeuft = new WeakMap();
  A.zahl = function (el, wert, o) {
    o = o || {};
    if (!el) return;
    var zeige = o.text || function (n) { return String(n); }, alt = laeuft.get(el);
    var von = o.von !== undefined ? o.von : alt ? alt.wert : parseFloat(String(el.textContent).replace(/\./g, '').replace(',', '.'));
    if (alt) cancelAnimationFrame(alt.bild);
    el.textContent = zeige(wert);
    var z = { wert: wert, bild: 0 };
    laeuft.set(el, z);
    if (still() || !isFinite(von) || von === wert) return;
    var t0 = 0, dauer = o.dauer || Math.min(900, 280 + Math.abs(wert - von) * 12);
    var lauf = function (t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dauer), e = 1 - Math.pow(1 - k, 3);
      el.textContent = zeige(k < 1 ? Math.round(von + (wert - von) * e) : wert);
      if (k < 1 && el.isConnected) z.bild = requestAnimationFrame(lauf); else el.textContent = zeige(wert);
    };
    z.bild = requestAnimationFrame(lauf);
  };
  A.flip = function (eltern, aendern) {
    var name = function (e) { return e.getAttribute('data-flip') || e; }, vor = new Map();
    if (!still()) alle(eltern.children).forEach(function (e) { vor.set(name(e), e.getBoundingClientRect()); });
    var r = aendern();
    if (vor.size) alle(eltern.children).forEach(function (e) {
      var a = vor.get(name(e)), b = e.getBoundingClientRect();
      if (!a) { A.auftritt(e, { weg: 8, dauer: 300 }); return; }
      var dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 440, easing: feder('--a-morph') });
    });
    return r;
  };

  // ---- Konfetti: eine Zeichenfläche über allem, verschwindet von selbst ----
  var konfettiLeinwand = null;
  A.konfetti = function (o) {
    o = o || {};
    if (still() || konfettiLeinwand) return;
    var F = A.farben(), farben = o.farben && o.farben.length ? o.farben : [F.blau, F.rot, F.gruen, F.gelb, F.lila, F.orange];
    var cv = konfettiLeinwand = doc.createElement('canvas'), w = innerWidth, h = innerHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (A.guete.stufe) d = 1;
    cv.className = 'a-konfetti'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:70;pointer-events:none';
    cv.width = w * d; cv.height = h * d; doc.body.appendChild(cv);
    var g = cv.getContext('2d'), n = Math.round((o.menge || 130) * (A.guete.stufe ? 0.5 : 1)), teile = [], mitte = o.x !== undefined, kraft = Math.min(1100, 520 + h * 0.75);
    for (var i = 0; i < n; i++) {
      // ohne Ort: aus beiden unteren Ecken schräg nach oben, sonst rundum vom Ort aus
      var links = i % 2 === 0, wi = mitte ? Math.random() * 6.283 : (links ? -1.05 : -2.09) + (Math.random() - 0.5) * 0.75, v = kraft * (mitte ? 0.15 + Math.random() * 0.5 : 0.55 + Math.random() * 0.6);
      teile.push({ x: mitte ? o.x * w : links ? -10 : w + 10, y: mitte ? (o.y === undefined ? 0.4 : o.y) * h : h * 0.86, vx: Math.cos(wi) * v, vy: Math.sin(wi) * v - (mitte ? kraft * 0.25 : 0),
        r: Math.random() * 6.283, vr: (Math.random() - 0.5) * 13, k: Math.random() * 6.283, b: 5 + Math.random() * 5, l: 8 + Math.random() * 7, f: farben[i % farben.length], rund: i % 5 === 0 });
    }
    var t0 = 0, vor = 0, DAUER = 2800;
    var weg = function () { cv.remove(); konfettiLeinwand = null; };
    var bild = function (t) {
      if (!t0) { t0 = vor = t; }
      var dt = Math.min(0.04, (t - vor) / 1000), alter = t - t0; vor = t;
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      var deck = alter > DAUER - 600 ? Math.max(0, (DAUER - alter) / 600) : 1, brems = Math.exp(-1.7 * dt), da = false;
      for (var j = 0; j < teile.length; j++) {
        var p = teile[j];
        p.vx *= brems; p.vy = p.vy * brems + 900 * dt; p.k += dt * 7; p.r += p.vr * dt;
        p.x += (p.vx + Math.sin(p.k) * 34) * dt; p.y += p.vy * dt;
        if (p.y > h + 20) continue;
        da = true;
        var c = Math.cos(p.r), s = Math.sin(p.r);
        g.setTransform(d * c, d * s, -d * s, d * c, p.x * d, p.y * d); g.globalAlpha = deck; g.fillStyle = p.f;
        if (p.rund) { g.beginPath(); g.arc(0, 0, p.b / 2, 0, 6.2832); g.fill(); } else { var q = Math.abs(Math.cos(p.k)); g.fillRect(-p.b / 2, -p.l / 2 * q, p.b, Math.max(1, p.l * q)); }
      }
      if (alter < DAUER && da) requestAnimationFrame(bild); else weg();
    };
    requestAnimationFrame(bild);
  };

  // ---- für Zeichenflächen ----
  A.weich = function (ist, ziel, dt, t) { return A.ruhig() ? ziel : ist + (ziel - ist) * (1 - Math.exp(-dt / (t || 0.08))); };
  A.feder = function (o) {
    o = o || {};
    var k = o.steif || 260, c = o.daempf || 22;
    return { x: o.x || 0, v: 0, ziel: o.x || 0,
      setz: function (x) { this.x = this.ziel = x; this.v = 0; return x; },
      schritt: function (dt) {
        if (A.ruhig()) return this.setz(this.ziel);
        // in kleinen Schritten, damit die Feder auch bei einem Ruckler nicht ausschlägt
        for (var rest = Math.min(dt, 0.1); rest > 0; rest -= 1 / 120) { var h = Math.min(rest, 1 / 120); this.v += ((this.ziel - this.x) * k - this.v * c) * h; this.x += this.v * h; }
        return this.x;
      } };
  };
  // Bildschleife der Spiele: bild(jetzt) läuft je Bild, solange still() 0 liefert. Sonst ist erst nach so vielen ms das nächste
  // dran, bei jeder Eingabe sofort. Ohne Bildschleife ruht im stillen Menü der ganze Hauptfaden (der Leuchtring dreht allein).
  A.schleife = function (bild, still) {
    var uhr = 0;
    var lauf = function (t) { var ms = 0; try { bild(t); ms = still(); } finally { if (ms) uhr = setTimeout(weiter, Math.max(1, ms - (performance.now() - t))); else requestAnimationFrame(lauf); } };
    var weiter = function () { if (uhr) { clearTimeout(uhr); uhr = 0; requestAnimationFrame(lauf); } };
    ['pointerdown', 'pointermove', 'pointerup', 'click', 'keydown', 'keyup', 'wheel', 'touchstart', 'change', 'resize', 'gamepadconnected', 'focus'].forEach(function (e) { addEventListener(e, weiter, { capture: true, passive: true }); });
    doc.addEventListener('visibilitychange', weiter);
    A.wecken = weiter;
    requestAnimationFrame(lauf);
  };
  // Kommt das Gerät nicht nach (im Schnitt über 21 ms je Bild), schaltet die Stufe hoch; die Spiele zeichnen dann sparsamer.
  // Bringt das nichts (das Gerät ist fest auf 30 Bilder gedrosselt, z. B. im Stromsparmodus), geht es zurück und bleibt dabei.
  A.guete = { stufe: 0, mittel: 16, melde: function (ms) {
    if (!(ms > 0) || ms > 250 || doc.hidden) { this.seit = 0; return this.stufe; }
    this.mittel += (ms - this.mittel) * 0.03;
    if (this.fest) return this.stufe;
    this.seit = this.mittel > 21 ? (this.seit || 0) + ms : 0;
    if (this.seit > 1500) {
      if (this.vorher && this.mittel > this.vorher * 0.9) { this.stufe = 0; this.fest = true; }
      else if (this.stufe < 2) { this.vorher = this.mittel; this.stufe++; }
      this.seit = -1500;
    }
    return this.stufe;
  } };

  // ---- Segmented Control: die Wahl gleitet ----
  // Gemerkt wird beim Drücken, wo die Wahl lag; nach dem Klick gleitet sie von dort zum neuen Segment. Das klappt auch, wenn
  // die Seite die Knöpfe beim Klick neu baut: gesucht wird dann dieselbe Gruppe (nach ihrer Stelle im Dokument).
  var GRUPPE = '.a-segmente,.plan-chips', WAHL = 'input:checked + span,.plan-chip[aria-pressed="true"]', gemerkt = null;
  var kasten = function (g, e) { var a = g.getBoundingClientRect(), b = e.getBoundingClientRect(), f = a.width ? g.offsetWidth / a.width : 1; return { x: (b.left - a.left) * f, y: (b.top - a.top) * f, w: b.width * f, h: b.height * f }; };
  var merke = function (e) {
    var g = e.target && e.target.closest ? e.target.closest(GRUPPE) : null, w = g && g.querySelector(WAHL);
    gemerkt = w ? { nr: Array.prototype.indexOf.call(doc.querySelectorAll(GRUPPE), g), von: kasten(g, w), text: w.textContent, zeit: performance.now() } : null;
  };
  var gleite = function () {
    var m = gemerkt; gemerkt = null;
    if (!m || still() || performance.now() - m.zeit > 1500) return;
    requestAnimationFrame(function () {
      var g = doc.querySelectorAll(GRUPPE)[m.nr], w = g && g.querySelector(WAHL);
      if (!w || w.textContent === m.text) return;
      var z = kasten(g, w), p = doc.createElement('i');
      if (!z.w || (Math.abs(z.x - m.von.x) < 1 && Math.abs(z.y - m.von.y) < 1)) return;
      alle(g.querySelectorAll('.a-gleiter')).forEach(function (x) { x.remove(); });
      p.className = 'a-gleiter'; p.setAttribute('aria-hidden', 'true'); p.style.width = z.w + 'px'; p.style.height = z.h + 'px';
      g.classList.add('a-gleitet'); g.insertBefore(p, g.firstChild);
      var ort = function (k) { return { transform: 'translate(' + (k.x - g.clientLeft) + 'px,' + (k.y - g.clientTop) + 'px)', width: k.w + 'px' }; };
      var fertig = function () { p.remove(); if (!g.querySelector('.a-gleiter')) g.classList.remove('a-gleitet'); };
      var an = p.animate([ort(m.von), ort(z)], { duration: 420, easing: feder('--a-morph'), fill: 'forwards' });
      an.onfinish = an.oncancel = fertig;
    });
  };
  if (!doc.addEventListener) return;   // im Node-Test ohne Browser
  doc.addEventListener('pointerdown', merke, true);
  doc.addEventListener('keydown', merke, true);
  doc.addEventListener('click', gleite);
  doc.addEventListener('change', gleite);

  // ---- Seitenwechsel: Richtung für die Überblendung (apfel.css) ----
  var start = function (u) { try { var p = new URL(u, location.href).pathname; return !/formklau/i.test(p) && /(\/|index\.html)$/.test(p); } catch (e) { return false; } };
  addEventListener('pagereveal', function (e) {
    var a = window.navigation && navigation.activation;
    if (!e.viewTransition || !e.viewTransition.types || !a || !a.from || !a.from.url) return;
    var von = start(a.from.url), nach = start(location.href);
    if (von !== nach) e.viewTransition.types.add(von ? 'hin' : 'zurueck');
  });
})();
