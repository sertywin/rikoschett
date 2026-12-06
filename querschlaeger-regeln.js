// Querschläger – Regelkern (ohne Oberfläche)
//
// Blackjack gegen einen Bot-Dealer; nach dem Ziehen schießt jeder gleichzeitig und verdeckt
// einem Mitspieler seine niedrigste Karte zu. Regelwerk: Robins „Querschläger Regelwerk“,
// Entwurf: docs/superpowers/specs/2026-12-06-querschlaeger-simulation-design.md
//
// - Läuft im Browser (<script>) und in Node (Simulation, Tests): hängt `Querschlaeger` an globalThis.
// - Der Zustand ist ein reines, JSON-taugliches Objekt. Jede Phase bekommt Zustand und die
//   Entscheidungen aller Spieler und gibt { z, ereignisse } zurück; der Eingabezustand bleibt unverändert.
// - Kein Math.random: gemischt wird mit einem eigenen Zufall über z.rng (gleicher Startwert = gleiches Spiel).
// - Karten: { r: 1..13, f: 0..3 } – r 1 = Ass, 11–13 = Bube, Dame, König; f nur fürs Bild.
// - Gezogen wird immer mit schuh.pop() (vom Ende).

(function () {
  'use strict';

  const REGELN = {
    beute: 'gekoppelt',   // 'gekoppelt' (eigener Einsatz) oder 'fest' (festBetrag)
    festBetrag: 10,
    schuss: 'niedrigste', // 'niedrigste' oder 'frei' (Vergleichsvariante)
    ende: 'runden',       // 'runden' oder 'bisEiner'
    runden: 10,
    startChips: 100,
    minEinsatz: 5,
    maxEinsatz: 25,
    mischenUnter: 30
  };

  const kopie = o => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

  // mulberry32 über z.rng (uint32)
  function zufall(z) {
    z.rng = (z.rng + 0x6D2B79F5) >>> 0;
    let t = z.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function doppeldeck() {
    const d = [];
    for (let n = 0; n < 2; n++) for (let f = 0; f < 4; f++) for (let r = 1; r <= 13; r++) d.push({ r, f });
    return d;
  }

  function mischen(z, karten) {
    for (let i = karten.length - 1; i > 0; i--) {
      const j = Math.floor(zufall(z) * (i + 1));
      [karten[i], karten[j]] = [karten[j], karten[i]];
    }
    return karten;
  }

  const kartenwert = c => Math.min(c.r, 10); // Ass = 1

  function wert(hand) {
    let summe = 0, asse = 0;
    for (const c of hand) { summe += kartenwert(c); if (c.r === 1) asse++; }
    const weich = asse > 0 && summe + 10 <= 21;
    return { summe: weich ? summe + 10 : summe, weich };
  }

  function niedrigste(hand) {
    let best = -1;
    hand.forEach((c, i) => { if (best < 0 || kartenwert(c) < kartenwert(hand[best])) best = i; });
    return best;
  }

  function neuesSpiel({ spieler, seed, regeln }) {
    const r = Object.assign({}, REGELN, regeln || {});
    const z = {
      runde: 0,
      phase: 'einsatz',
      regeln: r,
      rng: (Number(seed) >>> 0),
      schuh: [],
      dealer: { hand: [], offen: false },
      spieler: spieler.map(s => ({
        name: String(s.name), bot: s.bot || null, chips: r.startChips, einsatz: 0, hand: [], status: 'aktiv'
      }))
    };
    z.schuh = mischen(z, doppeldeck());
    return z;
  }

  function sicht(z) {
    const s = kopie(z);
    delete s.schuh;
    if (!s.dealer.offen && s.dealer.hand.length > 1) s.dealer.hand[1] = null;
    return s;
  }

  function phasePruefen(z, phase) {
    if (z.phase !== phase) throw new Error(`Querschläger: Phase ist „${z.phase}“, erwartet „${phase}“`);
  }

  // Eine Karte vom Schuh; ist er leer, ein frisches Doppeldeck ohne die Karten auf dem Tisch
  function karte(z, ereignisse) {
    if (!z.schuh.length) {
      const rest = doppeldeck();
      for (const c of [...z.spieler.flatMap(s => s.hand), ...z.dealer.hand]) {
        const i = rest.findIndex(d => d.r === c.r && d.f === c.f);
        if (i >= 0) rest.splice(i, 1);
      }
      z.schuh = mischen(z, rest);
      ereignisse.push({ t: 'gemischt' });
    }
    return z.schuh.pop();
  }

  function setzen(z0, einsaetze) {
    phasePruefen(z0, 'einsatz');
    const z = kopie(z0), ereignisse = [], r = z.regeln;
    z.runde++;
    z.dealer = { hand: [], offen: false };
    z.spieler.forEach(s => { s.hand = []; s.einsatz = 0; s.status = s.chips > 0 ? 'aktiv' : 'raus'; });
    if (z.schuh.length < r.mischenUnter) { z.schuh = mischen(z, doppeldeck()); ereignisse.push({ t: 'gemischt' }); }

    z.spieler.forEach((s, i) => {
      if (s.status === 'raus') { ereignisse.push({ t: 'raus', s: i }); return; }
      let b = Math.round(Number(einsaetze && einsaetze[i]));
      if (!Number.isFinite(b)) b = r.minEinsatz;
      b = Math.min(Math.max(b, r.minEinsatz), r.maxEinsatz, s.chips);
      s.einsatz = b; s.chips -= b;
      ereignisse.push({ t: 'einsatz', s: i, betrag: b });
    });

    // reihum austeilen: alle Spieler, Dealer, alle Spieler, Dealer
    for (let n = 0; n < 2; n++) {
      z.spieler.forEach(s => { if (s.status === 'aktiv') s.hand.push(karte(z, ereignisse)); });
      z.dealer.hand.push(karte(z, ereignisse));
    }

    z.spieler.forEach((s, i) => {
      if (s.status === 'aktiv' && wert(s.hand).summe === 21) {
        const gewinn = s.einsatz + Math.floor(1.5 * s.einsatz);
        s.status = 'blackjack'; s.chips += gewinn;
        ereignisse.push({ t: 'blackjack', s: i, gewinn });
      }
    });
    z.phase = z.spieler.some(s => s.status === 'aktiv') ? 'ziehen' : 'sabotage';
    return { z, ereignisse };
  }

  function ziehen(z0, wahl) {
    phasePruefen(z0, 'ziehen');
    const z = kopie(z0), ereignisse = [];
    z.spieler.forEach((s, i) => {
      if (s.status !== 'aktiv') return;
      if (!(wahl && wahl[i] === true)) { s.status = 'steht'; ereignisse.push({ t: 'steht', s: i }); return; }
      const c = karte(z, ereignisse);
      s.hand.push(c);
      ereignisse.push({ t: 'karte', s: i, karte: c });
      const summe = wert(s.hand).summe;
      if (summe > 21) { s.status = 'bust'; ereignisse.push({ t: 'bust', s: i }); }
      else if (summe === 21) { s.status = 'steht'; ereignisse.push({ t: 'steht', s: i }); }
    });
    if (!z.spieler.some(s => s.status === 'aktiv')) z.phase = 'sabotage';
    return { z, ereignisse };
  }

  globalThis.Querschlaeger = { REGELN, zufall, wert, niedrigste, neuesSpiel, sicht, setzen, ziehen };
})();
