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
      start: [[13, 13], [13, 15], [13, 17], [13, 19]] }
  ];
  const strecke = id => STRECKEN.find(s => s.id === id) || null;
  const zielL = st => dot(st.ziel[0], st.vorwaerts);
  // Fahrtrichtung der Strecke an einem Punkt (für Schubsen ohne Schwung); ohne Entfernungsfeld: vorwärts
  function fahrtrichtung(st, p) {
    if (Kurvenkratzer.richtungBei) { const r = Kurvenkratzer.richtungBei(st, p); if (r) return r; }
    return [sgn(st.vorwaerts[0]), sgn(st.vorwaerts[1])];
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

  function zug(z0, wahlen) {
    if (z0.phase !== 'wahl') throw new Error('Kurvenkratzer: Rennen ist vorbei');
    const z = kopie(z0), st = strecke(z.strecke), ereignisse = [], L = zielL(st), weite = [];
    // 1. alle fahren; Tore, Ziel und Krach auf der gefahrenen Strecke
    z.autos.forEach((a, i) => {
      if (a.aussetzen > 0) { a.aussetzen--; return; }
      const d = gueltigesD(wahlen && wahlen[i]) ? wahlen[i] : [0, 0];
      const von = a.p, ziel = plus(plus(a.p, a.v), d);
      const t = wandT(st, von, ziel);
      let ende = ziel;
      if (t === null) { a.v = minus(ziel, von); a.p = ziel; }
      else {
        ende = [von[0] + t * (ziel[0] - von[0]), von[1] + t * (ziel[1] - von[1])];
        a.p = aufprall(st, von, ziel); a.v = [0, 0]; a.aussetzen = 1;
        ereignisse.push({ t: 'krach', a: i, bei: a.p.slice() });
      }
      ereignisse.push({ t: 'fahrt', a: i, von: von.slice(), nach: a.p.slice() });
      if (!gleich(von, ende)) {
        while (a.tor < st.tore.length && schneiden(von, ende, st.tore[a.tor][0], st.tore[a.tor][1])) {
          ereignisse.push({ t: 'tor', a: i, k: a.tor }); a.tor++;
        }
        if (a.tor === st.tore.length && dot(von, st.vorwaerts) <= L && dot(ende, st.vorwaerts) > L && schneiden(von, ende, st.ziel[0], st.ziel[1])) {
          weite[i] = dot(ende, st.vorwaerts) - L;
        }
      }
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
    if (Kurvenkratzer.restBei) { const r = Kurvenkratzer.restBei(st, a.p, a.tor); if (r !== null) return -r; }
    const linie = a.tor < st.tore.length ? st.tore[a.tor] : st.ziel;
    const mitte = [(linie[0][0] + linie[1][0]) / 2, (linie[0][1] + linie[1][1]) / 2];
    return a.tor * 1e6 - Math.hypot(a.p[0] - mitte[0], a.p[1] - mitte[1]);
  }
  function platzierung(z) {
    const rest = z.autos.map((_, i) => i).filter(i => !z.sieger.includes(i)).sort((i, j) => fortschritt(z, j) - fortschritt(z, i));
    return [...z.sieger, ...rest];
  }
  function sicht(z) { const s = kopie(z); delete s.rng; return s; }

  const Kurvenkratzer = {
    STRECKEN, strecke, aufBahn, linienPunkte, neuesRennen, moeglichePunkte, zug, fortschritt, platzierung, sicht,
    _intern: { schneiden, wandT, aufprall, zufall, D_LISTE, zielL, plus, minus, sgn, dot, laenge2, gueltigesD }
  };
  globalThis.Kurvenkratzer = Kurvenkratzer;
})();
