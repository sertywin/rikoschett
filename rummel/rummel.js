// Rummel: gemeinsames Aussehen der Spielesammlung. Die Sammlung ist ein Rummelplatz, jedes Spiel eine Bude.
// Hell = Rummel am Tag (Glühbirnen aus), Dunkel = Rummel bei Nacht (Glühbirnen leuchten). Aussehen: rummel.css.
// Nach plan.js laden (falls die Seite es nutzt): Rummel ersetzt die Krakel-Schrift durch Leuchtschrift und
// schaltet die Ränder von Hand ab, die nicht zum Rummel passen.
//
//   Rummel.lichter(el | Selektor, { text, breite, rahmen })  – Leuchtschrift aus Glühbirnen in el, Text bleibt lesbar
//   Rummel.lichterHTML(text, opts)                           – dasselbe als HTML-Zeichenkette
//   Rummel.himmel()                                          – Himmel, Riesenrad, Zelt und Lichterkette hinter der Seite
//   Rummel.girlande()                                        – nur die Lichterkette als SVG-Zeichenkette
(function () {
  var root = document.documentElement;
  root.classList.add('rummel');

  // ---------- Leuchtschrift: eigene Glühbirnen-Schrift, 5 × 7 Birnen, darüber eine Zeile für Umlaut-Punkte ----------
  var F = {
    A: '.###.' + '#...#' + '#...#' + '#####' + '#...#' + '#...#' + '#...#', B: '####.#...##...#####.#...##...#####.', C: '.###.#...##....#....#....#...#.###.',
    D: '####.#...##...##...##...##...#####.', E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....',
    G: '.###.#...##....#.####...##...#.####', H: '#...##...##...#######...##...##...#', I: '.###...#....#....#....#....#...###.',
    J: '..###...#....#....#....#.#..#..##..', K: '#...##..#.#.#..##...#.#..#..#.#...#', L: '#....#....#....#....#....#....#####',
    M: '#...###.###.#.##.#.##...##...##...#', N: '#...##...###..##.#.##..###...##...#', O: '.###.#...##...##...##...##...#.###.',
    P: '####.#...##...#####.#....#....#....', Q: '.###.#...##...##...##.#.##..#..##.#', R: '####.#...##...#####.#.#..#..#.#...#',
    S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..', U: '#...##...##...##...##...##...#.###.',
    V: '#...##...##...##...##...#.#.#...#..', W: '#...##...##...##.#.##.#.##.#.#.#.#.', X: '#...##...#.#.#...#...#.#.#...##...#',
    Y: '#...##...#.#.#...#....#....#....#..', Z: '#####....#...#...#...#...#....#####',
    '0': '.###.#...##..###.#.###..##...#.###.', '1': '..#...##....#....#....#....#...###.', '2': '.###.#...#....#...#...#...#...#####',
    '3': '####.....#....#.###.....#....#####.', '4': '...#...##..#.#.#..#.#####...#....#.', '5': '######....####.....#....##...#.###.',
    '6': '.###.#....#....####.#...##...#.###.', '7': '#####....#...#...#...#....#....#...', '8': '.###.#...##...#.###.#...##...#.###.',
    '9': '.###.#...##...#.####....#....#.###.', '!': '..#....#....#....#....#.........#..', '?': '.###.#...#....#...#...#.........#..',
    '-': '.....'.repeat(3) + '.###.' + '.....'.repeat(3), '.': '.....'.repeat(6) + '..#..', "'": '..#....#..' + '.....'.repeat(5),
    ':': '.....' + '..#..' + '.....'.repeat(3) + '..#..' + '.....', '&': '.##..#..#.#.#...#...#.#.##..#..##.#'
  };
  var PUNKTE = { 'Ä': 'A', 'Ö': 'O', 'Ü': 'U' };
  function normal(t) {
    return String(t).toUpperCase().replace(/ß|ẞ/g, 'SS').replace(/[–—]/g, '-').replace(/[ \t]+/g, ' ').trim();
  }
  // Zeilen nach Wörtern umbrechen, höchstens breite Zeichen je Zeile (0 = nie umbrechen; \n bricht immer)
  function umbrechen(t, breite) {
    var aus = [];
    t.split('\n').forEach(function (absatz) {
      if (!breite) { aus.push(absatz.trim()); return; }
      var z = '';
      absatz.trim().split(' ').forEach(function (w) {
        if (z && (z + ' ' + w).length > breite) { aus.push(z); z = w; } else z = z ? z + ' ' + w : w;
      });
      aus.push(z);
    });
    return aus;
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function zeichenBreite(ch) { return ch === ' ' ? 3 : 6; }

  function lichterHTML(text, o) {
    o = o || {};
    var zeilen = umbrechen(normal(String(text).replace(/\\n/g, '\n')), o.breite || 0);
    var Z = 10, rahmen = o.rahmen !== false, rand = rahmen ? 2 : 0, HOCH = 8;
    var breiten = zeilen.map(function (z) { var b = 0; for (var i = 0; i < z.length; i++) b += zeichenBreite(z[i]); return Math.max(0, b - 1); });
    var spalten = Math.max.apply(null, breiten.concat([1])) + rand * 2;
    var reihen = zeilen.length * HOCH + (zeilen.length - 1) + rand * 2 - (rahmen ? 0 : 1);
    var an = '', aus = '';
    zeilen.forEach(function (z, zi) {
      var x0 = rand + Math.floor((spalten - rand * 2 - breiten[zi]) / 2), y0 = rand + zi * (HOCH + 1) - (rahmen ? 0 : 1);
      for (var i = 0; i < z.length; i++) {
        var ch = z[i], basis = PUNKTE[ch] || ch, g = F[basis];
        if (g) for (var r = -1; r < 7; r++) for (var c = 0; c < 5; c++) {
          var ein = r < 0 ? (PUNKTE[ch] && (c === 1 || c === 3)) : g[r * 5 + c] === '#';
          var cx = (x0 + c) * Z + Z / 2, cy = (y0 + r + 1) * Z + Z / 2;
          if (ein) an += '<circle class="b" cx="' + cx + '" cy="' + cy + '" r="3.4" style="--i:' + (x0 + c) + '"/>';
          else if (r >= 0) aus += '<circle cx="' + cx + '" cy="' + cy + '" r="1.3"/>';
        }
        x0 += zeichenBreite(ch);
      }
    });
    var W = spalten * Z, H = reihen * Z, kette = '';
    if (rahmen) {   // Birnen außen herum, abwechselnd drei Gruppen fürs Lauflicht
      var k = 0, punkt = function (x, y) { kette += '<circle cx="' + x + '" cy="' + y + '" r="2.6" class="k' + (k++ % 3) + '"/>'; };
      for (var x = Z / 2; x < W - Z / 2; x += Z) punkt(x, Z / 2);
      for (var y = Z / 2; y < H - Z / 2; y += Z) punkt(W - Z / 2, y);
      for (x = W - Z / 2; x > Z / 2; x -= Z) punkt(x, H - Z / 2);
      for (y = H - Z / 2; y > Z / 2; y -= Z) punkt(Z / 2, y);
    }
    return '<span class="r-lesen">' + esc(text) + '</span>' +
      '<svg class="r-schrift" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false" style="--spalten:' + spalten + '">' +
      '<g class="r-aus">' + aus + '</g><g class="r-an">' + an + '</g>' + (rahmen ? '<g class="r-kette">' + kette + '</g>' : '') + '</svg>';
  }
  function lichter(el, o) {
    var els = typeof el === 'string' ? document.querySelectorAll(el) : (el && el.length !== undefined ? el : [el]);
    for (var i = 0; i < els.length; i++) {
      var e = els[i]; if (!e) continue;
      var t = o && o.text != null ? o.text : (e.dataset.lichter || e.textContent);
      e.innerHTML = lichterHTML(t, o);
      e.classList.add('r-lichter');
      e.setAttribute('aria-label', String(t).replace(/\n/g, ' '));
    }
  }

  // ---------- Lichterkette: durchhängender Draht, bunte Birnen ----------
  function girlande() {
    var W = 1600, bogen = 4, d = '', birnen = '', n = 0, FARBEN = ['rot', 'gold', 'tuerkis', 'sahne'];
    for (var b = 0; b < bogen; b++) {
      var x0 = b * W / bogen, x1 = (b + 1) * W / bogen, tief = 46 + (b % 2) * 14;
      d += (b ? '' : 'M0 6') + ' Q' + ((x0 + x1) / 2) + ' ' + (tief * 2) + ' ' + x1 + ' 6';
      for (var s = 1; s < 10; s++) {
        var t = s / 10, x = x0 + (x1 - x0) * t, y = 6 + (1 - Math.pow(2 * t - 1, 2)) * (tief - 6) * 1;
        birnen += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" class="g-' + FARBEN[n % 4] + ' z' + (n % 5) + '">' +
          '<rect x="-2.5" y="0" width="5" height="5" rx="1"/><ellipse cx="0" cy="11" rx="5" ry="7"/></g>';
        n++;
      }
    }
    return '<svg class="r-girlande" viewBox="0 0 ' + W + ' 110" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '"/>' + birnen + '</svg>';
  }

  // ---------- Riesenrad: dreht sich ganz langsam, Gondeln hängen immer gerade ----------
  function riesenrad() {
    var R = 150, sp = '', gond = '', lampen = '';
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6, x = Math.cos(a) * R, y = Math.sin(a) * R;
      sp += '<line x1="0" y1="0" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>';
      gond += '<g class="gondel" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><g><line x1="0" y1="0" x2="0" y2="8"/><path d="M-11 8h22l-3 16h-16z"/></g></g>';
    }
    for (i = 0; i < 48; i++) {
      var b = i * Math.PI / 24;
      lampen += '<circle cx="' + (Math.cos(b) * R).toFixed(1) + '" cy="' + (Math.sin(b) * R).toFixed(1) + '" r="2.4" class="z' + (i % 4) + '"/>';
    }
    return '<svg class="r-rad" viewBox="-200 -190 400 400" aria-hidden="true">' +
      '<path class="r-stuetze" d="M0 0L-95 205M0 0L95 205M-120 205h240"/>' +
      '<g class="r-dreh"><circle r="' + R + '" class="r-felge"/><circle r="' + (R - 14) + '" class="r-felge"/>' + sp + gond +
      '<g class="r-lampen">' + lampen + '</g></g><circle r="9" class="r-nabe"/></svg>';
  }
  // Karussellzelt links: Spitzdach mit Streifen und Wimpel
  function zelt() {
    var streifen = '';
    for (var i = 0; i < 8; i++) streifen += '<path class="' + (i % 2 ? 'za' : 'zb') + '" d="M0 0L' + (-120 + i * 30) + ' 90L' + (-90 + i * 30) + ' 90Z"/>';
    return '<svg class="r-zelt" viewBox="-140 -40 280 220" aria-hidden="true">' +
      '<path class="r-wimpel" d="M0 0V-34l18 7-18 7"/>' + streifen +
      '<path class="r-zeltwand" d="M-112 90h224v86h-224z"/><path class="r-zelttuer" d="M-22 176v-52q22-22 44 0v52z"/></svg>';
  }
  function himmel() {
    if (document.querySelector('.r-himmel')) return;
    var h = document.createElement('div');
    h.className = 'r-himmel'; h.setAttribute('aria-hidden', 'true');
    h.innerHTML = '<div class="r-sterne"></div>' + riesenrad() + zelt() + '<div class="r-boden"></div>' + girlande();
    document.body.insertBefore(h, document.body.firstChild);
  }

  var Rummel = window.Rummel = { lichter: lichter, lichterHTML: lichterHTML, himmel: himmel, girlande: girlande };

  // Krakel-Schrift (große Momente) wird Leuchtschrift; Ränder von Hand gehören zum alten Papier-Look und bleiben aus
  if (window.Plan) {
    Plan.krakel = function (t) { return '<span class="r-lichter r-moment" aria-label="' + esc(t) + '">' + lichterHTML(t, { rahmen: false }) + '</span>'; };
    Plan.hand = function () {};
  }
})();
