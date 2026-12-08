// Kurvenkratzer – Regelkern (ohne Oberfläche)
//
// Rennen auf Karopapier: Jedes Auto hat Schwung v; der nächste Punkt ist p + v + d mit d in {-1,0,1}².
// Alle wählen verdeckt, dann fahren alle gleichzeitig. Bande = Krach (letzter sicherer Punkt, Schwung 0,
// ein Zug aussetzen). Landen Autos auf demselben Punkt, bleibt das schnellste, die anderen fliegen ein Kästchen.
// Entwurf: docs/superpowers/specs/2026-12-08-kurvenkratzer-design.md
//
// - Läuft im Browser (<script>) und in Node (Tests): hängt `Kurvenkratzer` an globalThis.
// - Zustand JSON-tauglich; zug() gibt { z, ereignisse } zurück und lässt die Eingabe unverändert.
// - Kein Math.random: ausgelost wird mit z.rng (gleicher Startwert = gleiches Rennen).
// - Koordinaten: x nach rechts, y nach unten, ganze Zahlen (Kreuzungspunkte des Karopapiers).

(function () {
  'use strict';

  const kopie = o => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
  const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const gleich = (a, b) => a[0] === b[0] && a[1] === b[1];
  const sgn = x => (x > 0 ? 1 : x < 0 ? -1 : 0);
  const laenge2 = v => v[0] * v[0] + v[1] * v[1];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

  function zufall(z) {
    z.rng = (z.rng + 0x6D2B79F5) >>> 0;
    let t = z.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // ---------- Geometrie ----------
  const kreuz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const zwischen = (a, b, c) => Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1]);
  const aufStrecke = (a, b, p) => kreuz(a, b, p) === 0 && zwischen(a, b, p);
  // schneiden oder berühren sich die Strecken p1p2 und q1q2?
  function schneiden(p1, p2, q1, q2) {
    const d1 = kreuz(q1, q2, p1), d2 = kreuz(q1, q2, p2), d3 = kreuz(p1, p2, q1), d4 = kreuz(p1, p2, q2);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
    return (d1 === 0 && zwischen(q1, q2, p1)) || (d2 === 0 && zwischen(q1, q2, p2)) || (d3 === 0 && zwischen(p1, p2, q1)) || (d4 === 0 && zwischen(p1, p2, q2));
  }
  // kleinster Anteil t in [0,1] entlang p1→p2, an dem q1q2 berührt wird (null = gar nicht)
  function schnittT(p1, p2, q1, q2) {
    if (!schneiden(p1, p2, q1, q2)) return null;
    const r = minus(p2, p1), s = minus(q2, q1), n = r[0] * s[1] - r[1] * s[0];
    if (n !== 0) return Math.max(0, Math.min(1, ((q1[0] - p1[0]) * s[1] - (q1[1] - p1[1]) * s[0]) / n));
    // parallel und überlappend: frühester gemeinsamer Punkt
    const rr = laenge2(r);
    if (rr === 0) return 0;
    const ts = [q1, q2].map(q => dot(minus(q, p1), r) / rr).filter(t => t >= 0 && t <= 1);
    return ts.length ? Math.min(...ts) : 0;
  }
  const kanten = poly => poly.map((p, i) => [p, poly[(i + 1) % poly.length]]);
  function innen(poly, p) {
    let drin = false;
    for (const [a, b] of kanten(poly)) {
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) drin = !drin;
    }
    return drin;
  }
  const alleKanten = st => st._kanten || (st._kanten = [...kanten(st.aussen), ...kanten(st.innen)]);
  const aufBegrenzung = (st, p) => alleKanten(st).some(([a, b]) => aufStrecke(a, b, p));
  function aufBahn(st, p) {
    return !aufBegrenzung(st, p) && innen(st.aussen, p) && !innen(st.innen, p);
  }
  // erster Anteil t, an dem die Fahrt von a nach b die Bande berührt (null = frei)
  function wandT(st, a, b) {
    let t = null;
    for (const [q1, q2] of alleKanten(st)) {
      const u = schnittT(a, b, q1, q2);
      if (u !== null && (t === null || u < t)) t = u;
    }
    if (t === null && !aufBahn(st, b)) t = 1;
    return t;
  }

  // Rasterpunkte von a nach b (Bresenham), beide Enden eingeschlossen
  function linienPunkte(a, b) {
    let [x0, y0] = a;
    const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    const pts = [];
    for (;;) {
      pts.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return pts;
  }
  // Krach: Fahrstrecke Kästchen für Kästchen abgehen, letzter sicherer Punkt
  function aufprall(st, a, b) {
    const pts = linienPunkte(a, b);
    let letzter = a;
    for (let k = 1; k < pts.length; k++) {
      if (!aufBahn(st, pts[k]) || wandT(st, pts[k - 1], pts[k]) !== null) break;
      letzter = pts[k];
    }
    return letzter;
  }

  // ---------- Strecken ----------
  const STRECKEN = [
    { id: 'test', name: 'Teststrecke', breite: 30, hoehe: 20,
      aussen: [[0, 0], [30, 0], [30, 20], [0, 20]], innen: [[8, 8], [22, 8], [22, 12], [8, 12]],
      ziel: [[15, 12], [15, 20]], vorwaerts: [1, 0],
      tore: [[[22, 10], [30, 10]], [[15, 0], [15, 8]], [[0, 10], [8, 10]]],
      start: [[13, 13], [13, 15], [13, 17], [13, 19]] },
    // Alle Strecken: 60 × 40 Kästchen, gefahren wird unten nach rechts, rechts hoch, oben nach links, links runter
    // (bei der Schikane umgekehrt beginnend oben). Start hinter der Ziellinie, der erste Durchgang zählt noch nicht.
    { id: 'oval', name: 'Oval', breite: 60, hoehe: 40,
      aussen: [[8, 2], [52, 2], [58, 8], [58, 32], [52, 38], [8, 38], [2, 32], [2, 8]],
      innen: [[16, 10], [44, 10], [50, 16], [50, 24], [44, 30], [16, 30], [10, 24], [10, 16]],
      ziel: [[30, 30], [30, 38]], vorwaerts: [1, 0],
      tore: [[[50, 20], [58, 20]], [[30, 2], [30, 10]], [[2, 20], [10, 20]]],
      start: [[28, 31], [28, 33], [28, 35], [28, 37]] },
    { id: 'haarnadel', name: 'Haarnadel', breite: 60, hoehe: 40,
      aussen: [[14, 4], [54, 4], [58, 8], [58, 32], [54, 36], [14, 36], [8, 24], [8, 16]],
      innen: [[16, 12], [48, 12], [50, 14], [50, 26], [48, 28], [16, 28], [12, 21], [12, 19]],
      ziel: [[32, 28], [32, 36]], vorwaerts: [1, 0],
      tore: [[[50, 20], [58, 20]], [[32, 4], [32, 12]], [[8, 20], [12, 20]]],
      start: [[30, 29], [30, 31], [30, 33], [30, 35]] },
    { id: 'schikane', name: 'Schikane', breite: 60, hoehe: 40,
      aussen: [[8, 2], [52, 2], [58, 8], [58, 32], [52, 38], [40, 38], [36, 32], [24, 32], [20, 38], [8, 38], [2, 32], [2, 8]],
      innen: [[16, 10], [44, 10], [50, 16], [50, 24], [44, 30], [40, 30], [36, 24], [24, 24], [20, 30], [16, 30], [10, 24], [10, 16]],
      ziel: [[38, 2], [38, 10]], vorwaerts: [-1, 0],
      tore: [[[2, 20], [10, 20]], [[46, 27], [46, 38]], [[50, 20], [58, 20]]],
      start: [[40, 3], [40, 5], [40, 7], [40, 9]] },
    { id: 'gerade', name: 'Lange Gerade', breite: 60, hoehe: 40,
      aussen: [[10, 2], [58, 2], [58, 38], [2, 38], [2, 10]],
      innen: [[16, 10], [50, 10], [50, 30], [10, 30], [10, 16]],
      ziel: [[14, 30], [14, 38]], vorwaerts: [1, 0],
      tore: [[[50, 20], [58, 20]], [[30, 2], [30, 10]], [[2, 20], [10, 20]]],
      start: [[12, 31], [12, 33], [12, 35], [12, 37]] },
    { id: 'engstelle', name: 'Engstelle', breite: 60, hoehe: 40,
      aussen: [[8, 2], [24, 2], [27, 7], [33, 7], [36, 2], [52, 2], [58, 8], [58, 32], [52, 38], [8, 38], [2, 32], [2, 8]],
      innen: [[16, 10], [44, 10], [50, 16], [50, 24], [44, 30], [16, 30], [10, 24], [10, 16]],
      ziel: [[30, 30], [30, 38]], vorwaerts: [1, 0],
      tore: [[[50, 20], [58, 20]], [[30, 7], [30, 10]], [[2, 20], [10, 20]]],
      start: [[28, 31], [28, 33], [28, 35], [28, 37]] }
  ];
  const strecke = id => STRECKEN.find(s => s.id === id) || null;
  const zielL = st => dot(st.ziel[0], st.vorwaerts);
  // Fahrtrichtung der Strecke an einem Punkt (für Schubsen ohne Schwung): zum Nachbarn mit der kleinsten Restentfernung
  function fahrtrichtung(st, p) {
    const r = richtungBei(st, p);
    return r || [sgn(st.vorwaerts[0]), sgn(st.vorwaerts[1])];
  }

  // ---------- Rennen ----------
  function neuesRennen({ strecke: id, spieler, seed }) {
    const st = strecke(id);
    if (!st) throw new Error('Kurvenkratzer: unbekannte Strecke ' + id);
    if (!Array.isArray(spieler) || spieler.length < 1 || spieler.length > st.start.length) throw new Error('Kurvenkratzer: 1 bis ' + st.start.length + ' Autos');
    const z = { strecke: id, zug: 0, phase: 'wahl', rng: Number(seed) >>> 0, autos: [], sieger: [] };
    const plaetze = st.start.map((_, i) => i);
    for (let i = plaetze.length - 1; i > 0; i--) { const j = Math.floor(zufall(z) * (i + 1)); [plaetze[i], plaetze[j]] = [plaetze[j], plaetze[i]]; }
    z.autos = spieler.map((s, i) => {
      const p = st.start[plaetze[i]].slice();
      return { name: String(s.name), bot: s.bot || null, p, v: [0, 0], aussetzen: 0, tor: 0, spur: [p.slice()], platz: plaetze[i] };
    });
    return z;
  }

  const D_LISTE = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  function moeglichePunkte(z, i) {
    const a = z.autos[i];
    if (!a || z.phase !== 'wahl' || a.aussetzen > 0) return [];
    return D_LISTE.map(d => plus(plus(a.p, a.v), d));
  }
  const gueltigesD = d => Array.isArray(d) && d.length === 2 && d.every(x => x === -1 || x === 0 || x === 1);

  // Ein Auto fährt mit Korrektur d: neuer Ort/Schwung, Krach, passierte Tore, Weite hinter der Ziellinie (oder null)
  function fahre(st, p, v, tor, d) {
    const ziel = plus(plus(p, v), d), t = wandT(st, p, ziel);
    let ende = ziel, np = ziel, nv = minus(ziel, p), krach = false;
    if (t !== null) {
      ende = [p[0] + t * (ziel[0] - p[0]), p[1] + t * (ziel[1] - p[1])];
      np = aufprall(st, p, ziel); nv = [0, 0]; krach = true;
    }
    const tore = [];
    let weite = null, nt = tor;
    if (!gleich(p, ende)) {
      while (nt < st.tore.length && schneiden(p, ende, st.tore[nt][0], st.tore[nt][1])) tore.push(nt++);
      const L = zielL(st);
      if (nt === st.tore.length && dot(p, st.vorwaerts) <= L && dot(ende, st.vorwaerts) > L && schneiden(p, ende, st.ziel[0], st.ziel[1])) weite = dot(ende, st.vorwaerts) - L;
    }
    return { p: np, v: nv, tor: nt, krach, tore, weite };
  }

  function zug(z0, wahlen) {
    if (z0.phase !== 'wahl') throw new Error('Kurvenkratzer: Rennen ist vorbei');
    const z = kopie(z0), st = strecke(z.strecke), ereignisse = [], weite = [];
    // 1. alle fahren; Tore, Ziel und Krach auf der gefahrenen Strecke
    z.autos.forEach((a, i) => {
      if (a.aussetzen > 0) { a.aussetzen--; return; }
      const d = gueltigesD(wahlen && wahlen[i]) ? wahlen[i] : [0, 0];
      const von = a.p, f = fahre(st, a.p, a.v, a.tor, d);
      a.p = f.p; a.v = f.v; a.tor = f.tor;
      if (f.krach) { a.aussetzen = 1; ereignisse.push({ t: 'krach', a: i, bei: a.p.slice() }); }
      ereignisse.push({ t: 'fahrt', a: i, von: von.slice(), nach: a.p.slice() });
      f.tore.forEach(k => ereignisse.push({ t: 'tor', a: i, k }));
      if (f.weite !== null) weite[i] = f.weite;
      a.spur.push(a.p.slice());
    });
    // 2. Rempeln: auf jedem mehrfach besetzten Punkt bleibt das schnellste, die anderen fliegen ein Kästchen
    const gruppen = new Map();
    z.autos.forEach((a, i) => { const k = a.p.join(','); if (!gruppen.has(k)) gruppen.set(k, []); gruppen.get(k).push(i); });
    for (const liste of gruppen.values()) {
      if (liste.length < 2) continue;
      const schnell = liste.slice().sort((i, j) => laenge2(z.autos[j].v) - laenge2(z.autos[i].v) || z.autos[i].platz - z.autos[j].platz)[0];
      const vs = z.autos[schnell].v, punkt = z.autos[schnell].p;
      const r = vs[0] || vs[1] ? [sgn(vs[0]), sgn(vs[1])] : fahrtrichtung(st, punkt);
      for (const i of liste) {
        if (i === schnell) continue;
        const a = z.autos[i], neu = plus(punkt, r);
        if (!aufBahn(st, neu) || wandT(st, punkt, neu) !== null) {
          a.v = [0, 0]; a.aussetzen = 1;
          ereignisse.push({ t: 'krach', a: i, bei: a.p.slice() });
        } else {
          a.p = neu; a.spur.push(neu.slice());
          ereignisse.push({ t: 'rempel', a: i, von: punkt.slice(), nach: neu.slice(), durch: schnell });
        }
      }
    }
    // 3. Ziel
    const durch = weite.map((w, i) => (w === undefined ? null : i)).filter(i => i !== null);
    if (durch.length) {
      const max = Math.max(...durch.map(i => weite[i]));
      z.sieger = durch.filter(i => weite[i] === max);
      z.phase = 'ende';
      ereignisse.push({ t: 'ziel', sieger: z.sieger.slice() });
    }
    z.zug++;
    return { z, ereignisse };
  }

  // Fortschritt: Tore zählen, dann Nähe zur nächsten Linie (bzw. Entfernungsfeld, wenn vorhanden)
  function fortschritt(z, i) {
    const st = strecke(z.strecke), a = z.autos[i];
    { const r = restBei(st, a.p, a.tor); if (r !== null) return -r; }
    const linie = a.tor < st.tore.length ? st.tore[a.tor] : st.ziel;
    const mitte = [(linie[0][0] + linie[1][0]) / 2, (linie[0][1] + linie[1][1]) / 2];
    return a.tor * 1e6 - Math.hypot(a.p[0] - mitte[0], a.p[1] - mitte[1]);
  }
  function platzierung(z) {
    const rest = z.autos.map((_, i) => i).filter(i => !z.sieger.includes(i)).sort((i, j) => fortschritt(z, j) - fortschritt(z, i));
    return [...z.sieger, ...rest];
  }
  function sicht(z) { const s = kopie(z); delete s.rng; return s; }

  // ---------- Entfernungsfeld ----------
  // Je Zielinie (Tore der Reihe nach, dann Ziellinie) eine Breitensuche über die Rasterpunkte der Bahn
  // (8 Nachbarn, keine Kante durch die Bande, keine Kante über die Ziellinie). Restentfernung eines Autos
  // = Weg bis zu seinem nächsten Tor + feste Wege von Tor zu Tor bis zum Ziel. Wird je Strecke einmal berechnet.
  const NACHBARN = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  function entfernung(id) {
    const st = typeof id === 'string' ? strecke(id) : id;
    if (st._feld) return st._feld;
    const W = st.breite + 1, H = st.hoehe + 1, idx = (x, y) => y * W + x;
    const auf = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) auf[idx(x, y)] = aufBahn(st, [x, y]) ? 1 : 0;
    const linien = [...st.tore, st.ziel], L = zielL(st);
    // Ziellinie (die Linie selbst zählt zur hinteren Seite): Die Suche läuft vom Ziel weg, eine Kante a→b ist also
    // die Fahrt b→a. Zu den Toren darf man die Linie vorwärts überqueren (vom Start aus nötig), aber nie rückwärts;
    // fürs Ziel selbst ist die Linie ganz gesperrt (man muss die Runde fahren).
    const hinten = q => dot(q, st.vorwaerts) <= L;
    const ueberZiel = (a, b, nurRueckwaerts) => (nurRueckwaerts ? (!hinten(b) && hinten(a)) : (hinten(a) !== hinten(b))) && schneiden(a, b, st.ziel[0], st.ziel[1]);
    const kanteOk = (a, b, istZiel) => wandT(st, a, b) === null && !ueberZiel(a, b, !istZiel);
    const felder = linien.map((lin, k) => {
      const f = new Float64Array(W * H).fill(Infinity), q = [];
      const istZiel = k === linien.length - 1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!auf[idx(x, y)]) continue;
        const a = [x, y];
        const startet = NACHBARN.some(([dx, dy]) => {
          const b = [x + dx, y + dy];
          if (!schneiden(a, b, lin[0], lin[1]) || wandT(st, a, b) !== null) return false;
          return istZiel ? dot(a, st.vorwaerts) <= L && dot(b, st.vorwaerts) > L : true;
        });
        if (startet) { f[idx(x, y)] = 1; q.push(a); }
      }
      for (let h = 0; h < q.length; h++) {
        const a = q[h], fa = f[idx(a[0], a[1])];
        for (const [dx, dy] of NACHBARN) {
          const b = [a[0] + dx, a[1] + dy];
          if (b[0] < 0 || b[1] < 0 || b[0] >= W || b[1] >= H || !auf[idx(b[0], b[1])] || f[idx(b[0], b[1])] <= fa + 1) continue;
          if (!kanteOk(a, b, istZiel)) continue;
          f[idx(b[0], b[1])] = fa + 1; q.push(b);
        }
      }
      return { f, start: q.filter(a => f[idx(a[0], a[1])] === 1) };
    });
    // feste Wege: vom Tor k (seine Startpunkte) zum nächsten Ziel
    const C = new Array(linien.length).fill(0);
    for (let k = linien.length - 2; k >= 0; k--) {
      const nach = felder[k + 1].f;
      C[k] = Math.min(...felder[k].start.map(a => nach[idx(a[0], a[1])])) + C[k + 1];
    }
    st._feld = { W, H, idx, auf, felder, C };
    return st._feld;
  }
  function restBei(st, p, tor) {
    const e = entfernung(st);
    if (p[0] < 0 || p[1] < 0 || p[0] >= e.W || p[1] >= e.H || !e.auf[e.idx(p[0], p[1])]) return null;
    const k = Math.min(tor, e.felder.length - 1), v = e.felder[k].f[e.idx(p[0], p[1])] + e.C[k];
    return Number.isFinite(v) ? v : null;
  }
  function richtungBei(st, p) {
    const e = entfernung(st), f = e.felder[e.felder.length - 1].f;
    let best = null, bw = Infinity;
    for (const d of NACHBARN) {
      const b = plus(p, d);
      if (b[0] < 0 || b[1] < 0 || b[0] >= e.W || b[1] >= e.H || !e.auf[e.idx(b[0], b[1])]) continue;
      const w = f[e.idx(b[0], b[1])];
      if (w < bw) { bw = w; best = d; }
    }
    return best;
  }

  // ---------- Bots ----------
  // Beide bekommen nur sicht(z): Orte, Schwung und Spuren, keine fremden Wahlen des laufenden Zugs.
  const ZIELWERT = 1e6, KRACH = -1e5;
  // Kommt das Auto aus diesem Zustand die nächsten Züge ohne Krach durch (bremsen und lenken erlaubt)?
  // Tiefensuche, langsamere Fortsetzungen zuerst; stehen bleiben ist immer sicher.
  function kannBremsen(st, p, v, tor, tiefe = 6, memo = new Map()) {
    if (!v[0] && !v[1]) return true;
    if (tiefe === 0) return true;
    const key = p[0] + ',' + p[1] + ',' + v[0] + ',' + v[1] + ',' + tiefe;
    if (memo.has(key)) return memo.get(key);
    memo.set(key, false);
    const reihe = D_LISTE.map(d => fahre(st, p, v, tor, d)).filter(f => !f.krach).sort((x, y) => laenge2(x.v) - laenge2(y.v));
    let ok = false;
    for (const f of reihe) if (kannBremsen(st, f.p, f.v, f.tor, tiefe - 1, memo)) { ok = true; break; }
    memo.set(key, ok);
    return ok;
  }
  // geschätzte Züge bis ins Ziel: aus Tempo s mit Beschleunigung 1 pro Zug die Strecke r schaffen
  const zuegeFuer = (r, sp) => Math.max(0, Math.ceil(-sp + Math.sqrt(sp * sp + 2 * r)));
  // Wert eines Zustands nach `schritt + 1` Zügen: früh und weit ins Ziel am besten, sonst wenige geschätzte Züge
  function wertNach(st, f, schritt) {
    if (f.weite !== null) return ZIELWERT - schritt * 1000 + f.weite;
    const r = restBei(st, f.p, f.tor);
    if (r === null) return KRACH * 2;
    const sp = Math.max(Math.abs(f.v[0]), Math.abs(f.v[1]));
    return -(schritt + 1 + zuegeFuer(r, sp)) * 10 - r * 0.01 + (f.krach ? KRACH : 0);
  }
  // Schwer: Suche über Ort und Schwung, drei Züge voraus; Wert am Ende = −(Züge bis dahin + geschätzte Züge aus
  // Restentfernung und Tempo); verboten ist ein
  // Zustand, aus dem man nicht mehr gefahrlos anhalten kann; Krachen kostet sehr viel, Ankommen zählt am meisten
  // (früher und weiter hinter der Linie besser). Rempelt gezielt, wenn der Punkt, auf den ein Gegner ungelenkt
  // rollt, erreichbar ist, man selbst dort schneller ist und höchstens einen geschätzten Zug verliert.
  function sucheWert(st, p, v, tor, tiefe, schritt) {
    let best = -Infinity;
    for (const d of D_LISTE) {
      const f = fahre(st, p, v, tor, d);
      let w;
      if (f.weite !== null || f.krach || tiefe === 1) {
        w = wertNach(st, f, schritt);
        if (!f.krach && f.weite === null && !kannBremsen(st, f.p, f.v, f.tor)) w -= 5000;
      } else w = sucheWert(st, f.p, f.v, f.tor, tiefe - 1, schritt + 1);
      if (w > best) best = w;
    }
    return best;
  }
  function bewerteAlle(st, a, tiefe) {
    return D_LISTE.map(d => {
      const f = fahre(st, a.p, a.v, a.tor, d);
      let w;
      if (f.weite !== null || f.krach || tiefe === 1) {
        w = wertNach(st, f, 0);
        if (!f.krach && f.weite === null && !kannBremsen(st, f.p, f.v, f.tor)) w -= 5000;
      } else w = sucheWert(st, f.p, f.v, f.tor, tiefe - 1, 1);
      return { d, f, w };
    });
  }
  const schwer = {
    waehle(s, i) {
      const st = strecke(s.strecke), a = s.autos[i];
      const alle = bewerteAlle(st, a, 3);
      let best = alle.reduce((b, x) => (x.w > b.w ? x : b));
      // gezielt rempeln
      for (const [j, g] of s.autos.entries()) {
        if (j === i) continue;
        const q = plus(g.p, g.aussetzen > 0 ? [0, 0] : g.v);
        const o = alle.find(x => !x.f.krach && gleich(x.f.p, q));
        if (o && laenge2(o.f.v) > laenge2(g.aussetzen > 0 ? [0, 0] : g.v) && o.w >= best.w - 10 && best.w < ZIELWERT / 2) best = o; // höchstens ein Zug Verlust
      }
      return best.d.slice();
    }
  };
  // Einfach: ein Zug voraus, Tempo höchstens 4 je Richtung, will anhalten können – außer bei einem gelegentlichen
  // Verschätzer (aus Zug und Platz abgeleitet, also ohne Zufall), dann kann es krachen.
  const einfach = {
    waehle(s, i) {
      const st = strecke(s.strecke), a = s.autos[i];
      const fehler = (((s.zug + 1) * 73856093) ^ ((i + 1) * 19349663)) >>> 0;
      const verschaetzt = fehler % 100 < 15;
      const alle = D_LISTE.map(d => {
        const f = fahre(st, a.p, a.v, a.tor, d);
        let w = wertNach(st, f, 0);
        if (!f.krach && f.weite === null) {
          if (Math.max(Math.abs(f.v[0]), Math.abs(f.v[1])) > 4) w -= 50;
          if (!verschaetzt && !kannBremsen(st, f.p, f.v, f.tor)) w -= 5000;
        }
        return { d, w };
      });
      return alle.reduce((b, x) => (x.w > b.w ? x : b)).d.slice();
    }
  };
  const BOTS = { einfach, schwer };

  // Ganzes Rennen mit den Bots der Autos (ohne Bot: einfach); beiZug(z) nach jedem Zug
  function rennen(z, beiZug) {
    const ereignisse = [];
    for (let k = 0; z.phase === 'wahl'; k++) {
      if (k >= 200) throw new Error('Kurvenkratzer: Rennen endet nicht');
      const s = sicht(z);
      const w = z.autos.map((a, i) => (moeglichePunkte(z, i).length ? (BOTS[a.bot] || einfach).waehle(s, i) : null));
      const r = zug(z, w);
      z = r.z; for (const e of r.ereignisse) ereignisse.push(e);
      if (beiZug) beiZug(z);
    }
    return { z, ereignisse, zuege: z.zug };
  }

  const Kurvenkratzer = {
    STRECKEN, strecke, aufBahn, linienPunkte, neuesRennen, moeglichePunkte, zug, fortschritt, platzierung, sicht,
    entfernung, restBei, richtungBei, BOTS, rennen, fahre,
    _intern: { schneiden, wandT, aufprall, zufall, D_LISTE, zielL, plus, minus, sgn, dot, laenge2, gueltigesD }
  };
  globalThis.Kurvenkratzer = Kurvenkratzer;
})();
