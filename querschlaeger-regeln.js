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
    delete s.rng; // aus dem Zufallszustand ließe sich der ganze Schuh samt verdeckter Dealerkarte zurückrechnen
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

  // Wen darf Spieler i beschießen? Nur wer selbst steht, und nur andere, die noch stehen.
  function erlaubteZiele(z, i) {
    if (!z.spieler[i] || z.spieler[i].status !== 'steht') return [];
    return z.spieler.map((s, j) => j).filter(j => j !== i && z.spieler[j].status === 'steht');
  }

  // Beute eines Treffers verteilen: jeder höchstens seinen Anspruch, zusammen höchstens der Einsatz des Ziels.
  // Reicht der nicht, gleichmäßig teilen; wer weniger beansprucht, gibt den Überschuss an die anderen. Abrunden.
  function beuteVerteilen(topf, ansprueche) {
    const erg = {}, reihe = Object.keys(ansprueche).sort((a, b) => ansprueche[a] - ansprueche[b]);
    let rest = topf;
    reihe.forEach((j, n) => {
      const teil = Math.min(ansprueche[j], Math.floor(rest / (reihe.length - n)));
      erg[j] = teil; rest -= teil;
    });
    return erg;
  }

  function sabotage(z0, ziele, karten) {
    phasePruefen(z0, 'sabotage');
    const z = kopie(z0), ereignisse = [], r = z.regeln;
    // erst alle Schüsse festlegen (gegen den Zustand vor der Phase), dann alle Karten entfernen, dann zustellen
    const schuesse = [];
    z.spieler.forEach((s, i) => {
      const an = ziele ? ziele[i] : null;
      if (!erlaubteZiele(z0, i).includes(an)) return;
      let idx = niedrigste(s.hand);
      if (r.schuss === 'frei' && karten && Number.isInteger(karten[i]) && karten[i] >= 0 && karten[i] < s.hand.length) idx = karten[i];
      schuesse.push({ von: i, an, idx, karte: s.hand[idx] });
    });
    // je Spieler höchstens ein Schuss, also bleibt jeder Index gültig
    schuesse.forEach(x => { z.spieler[x.von].hand.splice(x.idx, 1); });
    schuesse.forEach(x => {
      z.spieler[x.an].hand.push(x.karte);
      ereignisse.push({ t: 'schuss', von: x.von, an: x.an, karte: x.karte, zielVorher: wert(z0.spieler[x.an].hand).summe });
    });

    const ziel = [...new Set(schuesse.map(x => x.an))].sort((a, b) => a - b);
    for (const an of ziel) {
      const s = z.spieler[an];
      if (wert(s.hand).summe <= 21) { ereignisse.push({ t: 'fehlschuss', an }); continue; }
      s.status = 'bust';
      const ansprueche = {};
      schuesse.filter(x => x.an === an).forEach(x => {
        ansprueche[x.von] = r.beute === 'fest' ? r.festBetrag : z.spieler[x.von].einsatz;
      });
      const beute = beuteVerteilen(s.einsatz, ansprueche);
      for (const j in beute) z.spieler[j].chips += beute[j];
      ereignisse.push({ t: 'treffer', an, beute });
    }
    z.phase = 'abrechnen';
    return { z, ereignisse };
  }

  function sieger(z) {
    const max = Math.max(...z.spieler.map(s => s.chips));
    return z.spieler.map((s, i) => i).filter(i => z.spieler[i].chips === max);
  }

  function abrechnen(z0) {
    phasePruefen(z0, 'abrechnen');
    const z = kopie(z0), ereignisse = [], r = z.regeln;
    z.dealer.offen = true;
    while (wert(z.dealer.hand).summe < 17) z.dealer.hand.push(karte(z, ereignisse));
    const d = wert(z.dealer.hand).summe, dealerBJ = z.dealer.hand.length === 2 && d === 21;
    ereignisse.push({ t: 'dealer', hand: z.dealer.hand.slice(), summe: d });

    z.spieler.forEach((s, i) => {
      if (s.status !== 'steht') return;
      const p = wert(s.hand).summe;
      let ergebnis, betrag;
      if (!dealerBJ && (d > 21 || p > d)) { ergebnis = 'sieg'; betrag = 2 * s.einsatz; }
      else if (!dealerBJ && p === d) { ergebnis = 'gleich'; betrag = s.einsatz; }
      else { ergebnis = 'verlust'; betrag = 0; }
      s.chips += betrag;
      ereignisse.push({ t: 'auszahlung', s: i, ergebnis, betrag });
    });
    z.spieler.forEach(s => { s.einsatz = 0; });

    const mitChips = z.spieler.filter(s => s.chips > 0).length;
    if ((r.ende === 'runden' && z.runde >= r.runden) || mitChips <= 1) {
      z.phase = 'ende';
      ereignisse.push({ t: 'ende', sieger: sieger(z) });
    } else z.phase = 'einsatz';
    return { z, ereignisse };
  }

  // ---------- Bots ----------
  // Bots sehen nur sicht(z): keine verdeckte Dealerkarte, keinen Schuh, nicht die Ziele der anderen.

  // Endstand des Dealers je offener Karte (unendlicher Schuh, steht auf jeder 17): Index 17..21, 22 = über 21
  const DEALER = (() => {
    const memo = new Map();
    function vert(h, ass) {
      const key = h + (ass ? 'a' : '');
      if (memo.has(key)) return memo.get(key);
      const v = ass && h + 10 <= 21 ? h + 10 : h, erg = new Array(23).fill(0);
      if (v >= 17) erg[Math.min(v, 22)] = 1;
      else for (let c = 1; c <= 10; c++) {
        const p = c === 10 ? 4 / 13 : 1 / 13, sub = vert(h + c, ass || c === 1);
        for (let t = 17; t <= 22; t++) erg[t] += p * sub[t];
      }
      memo.set(key, erg);
      return erg;
    }
    const tab = {};
    for (let up = 1; up <= 10; up++) tab[up] = vert(up, up === 1);
    return tab;
  })();

  // Erwartete Rückzahlung gegen den Dealer (Sieg 2×, Gleichstand 1×) bei Summe t und offener Dealerkarte
  function erwartung(t, up, einsatz) {
    if (t > 21) return 0;
    const d = DEALER[Math.min(up.r, 10)];
    let sieg = d[22], gleich = 0;
    for (let v = 17; v <= 21; v++) { if (v < t) sieg += d[v]; else if (v === t) gleich += d[v]; }
    return einsatz * (2 * sieg + gleich);
  }

  const ohne = (hand, idx) => hand.filter((_, n) => n !== idx);

  // Trifft Spieler i das Ziel mit der Karte idx (Standard: niedrigste), falls das Ziel nicht selbst schießt?
  function trifft(s, i, ziel, idx) {
    const h = s.spieler[i].hand;
    if (idx == null) idx = niedrigste(h);
    if (idx < 0 || !h[idx]) return false;
    return wert([...s.spieler[ziel].hand, h[idx]]).summe > 21;
  }

  // Welche Karte schießt Spieler i auf das Ziel? Grundregel: die niedrigste.
  // Variante „frei“: die kleinste Karte, die noch trifft; gibt es keine, die niedrigste.
  function karteFuer(s, i, ziel) {
    const h = s.spieler[i].hand;
    if (s.regeln.schuss !== 'frei') return niedrigste(h);
    const reihe = h.map((_, n) => n).sort((a, b) => kartenwert(h[a]) - kartenwert(h[b]));
    const t = reihe.find(n => trifft(s, i, ziel, n));
    return t == null ? niedrigste(h) : t;
  }

  const anspruch = (s, i) => (s.regeln.beute === 'fest' ? s.regeln.festBetrag : s.spieler[i].einsatz);
  const hoechsterEinsatz = (s, liste) => liste.reduce((b, j) => (b == null || s.spieler[j].einsatz > s.spieler[b].einsatz ? j : b), null);

  function ziehenEinfach(s, i) {
    const t = wert(s.spieler[i].hand).summe, up = Math.min(s.dealer.hand[0].r, 10);
    if (t < 12) return true;
    if (t >= 17) return false;
    return !(up >= 2 && up <= 6);
  }
  function zielWennTreffer(s, i) {
    return hoechsterEinsatz(s, erlaubteZiele(s, i).filter(j => trifft(s, i, j, karteFuer(s, i, j))));
  }

  // Schwer:
  // - Einsatz: 15; 25, wenn er in den letzten 3 Runden hinten liegt; 5, wenn er mehr als 40 Chips vorn liegt.
  // - Ziehen: wie einfach, aber bei 15/16 gegen eine starke Dealerkarte (7–Ass) bleibt er stehen, wenn mindestens
  //   die Hälfte der Gegner eine niedrigste Karte von 4 oder mehr hält (also eine 18 abschießen könnte).
  // - Schießen: Wert = P(Treffer) × Beute − (Erwartung gegen den Dealer vorher − nachher).
  //   P(Treffer) = 1, wenn er auch trifft, nachdem das Ziel seine eigene niedrigste Karte abgegeben hat
  //   (oder das Ziel nicht schießen kann), sonst 0,5. Schießt auf das Ziel mit dem höchsten Wert > 0;
  //   bei Gleichstand auf den höheren Einsatz.
  const schwer = {
    einsatz(s, i) {
      const ich = s.spieler[i].chips, vorn = Math.max(...s.spieler.filter((_, j) => j !== i).map(p => p.chips));
      const rest = s.regeln.ende === 'runden' ? s.regeln.runden - s.runde : Infinity;
      if (rest <= 3 && ich < vorn) return 25;
      if (ich > vorn + 40) return 5;
      return 15;
    },
    ziehen(s, i) {
      const t = wert(s.spieler[i].hand).summe, up = Math.min(s.dealer.hand[0].r, 10);
      if (t >= 15 && t <= 16 && !(up >= 2 && up <= 6)) {
        const gegner = s.spieler.filter((p, j) => j !== i && (p.status === 'aktiv' || p.status === 'steht'));
        const gefahr = gegner.filter(p => kartenwert(p.hand[niedrigste(p.hand)]) >= 4).length;
        if (gegner.length && gefahr * 2 >= gegner.length) return false;
      }
      return ziehenEinfach(s, i);
    },
    ziel(s, i) {
      const ich = s.spieler[i], up = s.dealer.hand[0];
      let best = null, bestWert = 0;
      for (const j of erlaubteZiele(s, i)) {
        const idx = karteFuer(s, i, j);
        if (!trifft(s, i, j, idx)) continue;
        const zh = s.spieler[j].hand, zielSchiesst = erlaubteZiele(s, j).length > 0;
        const sicher = !zielSchiesst || wert([...ohne(zh, niedrigste(zh)), ich.hand[idx]]).summe > 21;
        const gewinn = (sicher ? 1 : 0.5) * Math.min(anspruch(s, i), s.spieler[j].einsatz);
        const kosten = erwartung(wert(ich.hand).summe, up, ich.einsatz) - erwartung(wert(ohne(ich.hand, idx)).summe, up, ich.einsatz);
        const w = gewinn - kosten;
        if (w > bestWert || (w === bestWert && best != null && s.spieler[j].einsatz > s.spieler[best].einsatz)) { best = j; bestWert = w; }
      }
      return best;
    },
    karte: karteFuer
  };

  const BOTS = {
    // spielt einfaches Blackjack, setzt 10, schießt nur, wenn er trifft (falls das Ziel nicht selbst schießt)
    einfach: { einsatz: () => 10, ziehen: ziehenEinfach, ziel: zielWennTreffer, karte: karteFuer },
    schwer,
    // Mess-Bots, nur für die Simulation
    nie: { einsatz: () => 10, ziehen: ziehenEinfach, ziel: () => null, karte: karteFuer },
    immer: {
      einsatz: () => 10, ziehen: ziehenEinfach, karte: karteFuer,
      ziel: (s, i) => erlaubteZiele(s, i).reduce((b, j) => (b == null || wert(s.spieler[j].hand).summe > wert(s.spieler[b].hand).summe ? j : b), null)
    },
    geiz: { einsatz: () => 5, ziehen: ziehenEinfach, ziel: zielWennTreffer, karte: karteFuer }
  };

  // Ganze Partie mit den Bots der Spieler (spieler[i].bot, sonst „einfach“).
  // beiRunde(z) nach jeder Abrechnung; beiSchritt(zVorher, { z, ereignisse }) nach jeder Phase.
  function partie(z, beiRunde, beiSchritt) {
    const ereignisse = [];
    const bot = i => BOTS[z.spieler[i].bot] || BOTS.einfach;
    for (let schritte = 0; z.phase !== 'ende'; schritte++) {
      if (schritte > 100000) throw new Error('Querschläger: Partie endet nicht');
      const s = sicht(z), alle = f => z.spieler.map((_, i) => f(i));
      let r;
      if (z.phase === 'einsatz') r = setzen(z, alle(i => bot(i).einsatz(s, i)));
      else if (z.phase === 'ziehen') r = ziehen(z, alle(i => z.spieler[i].status === 'aktiv' && bot(i).ziehen(s, i)));
      else if (z.phase === 'sabotage') {
        const ziele = alle(i => (z.spieler[i].status === 'steht' ? bot(i).ziel(s, i) : null));
        r = sabotage(z, ziele, alle(i => (ziele[i] == null ? null : bot(i).karte(s, i, ziele[i]))));
      } else {
        r = abrechnen(z);
        if (beiRunde) beiRunde(r.z);
      }
      if (beiSchritt) beiSchritt(z, r);
      z = r.z;
      for (const e of r.ereignisse) ereignisse.push(e);
    }
    return { z, ereignisse };
  }

  globalThis.Querschlaeger = {
    REGELN, zufall, wert, niedrigste, neuesSpiel, sicht, setzen, ziehen,
    erlaubteZiele, sabotage, abrechnen, sieger,
    BOTS, trifft, erwartung, partie
  };
})();
