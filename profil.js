// Gemeinsames Profil für alle Spiele (Name, Farbe, Sitz und Abend-Wertung aus der Lobby).
// Profil (Name, Farbe) liegt im localStorage; Sitz (endgültige Farbe für ein Spiel)
// und Ergebnisse gehen über den sessionStorage des Tabs von der Lobby ins Spiel und zurück.
// Der Abend an einem Gerät (geraet…) liegt im localStorage: Spiele für zwei melden dort ihren Sieger.
(function () {
  'use strict';
  const FARBEN = ['blau', 'rot', 'gruen', 'orange', 'lila', 'pink', 'gelb', 'braun'];
  const FARB_NAMEN = { blau: 'Blau', rot: 'Rot', gruen: 'Grün', orange: 'Orange', lila: 'Lila', pink: 'Pink', gelb: 'Gelb', braun: 'Braun' };
  const K_PROFIL = 'spiele-profil', K_DEMO = 'spiele-demo', K_SITZ = 'spiele-sitz', K_ERG = 'spiele-ergebnisse', K_LS = 'spiele-lobbyspiel';
  const ID = /^[a-z0-9]{12}$/;

  const lies = (sp, k) => { try { return sp.getItem(k); } catch (e) { return null; } };
  const schreib = (sp, k, v) => { try { v == null ? sp.removeItem(k) : sp.setItem(k, v); } catch (e) {} };
  const json = s => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  const ls = () => { try { return window.localStorage; } catch (e) { return null; } };
  const ss = () => { try { return window.sessionStorage; } catch (e) { return null; } };
  const L = k => { const s = ls(); return s ? lies(s, k) : null; };
  const S = k => { const s = ss(); return s ? lies(s, k) : null; };
  const setL = (k, v) => { const s = ls(); if (s) schreib(s, k, v); };
  const setS = (k, v) => { const s = ss(); if (s) schreib(s, k, v); };

  function zufall() {
    const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const b = new Uint8Array(12);
    try { crypto.getRandomValues(b); } catch (e) { for (let i = 0; i < 12; i++) b[i] = Math.random() * 256; }
    let s = '';
    for (let i = 0; i < 12; i++) s += a[b[i] % 36];
    return s;
  }
  // Leerraum zusammenfassen, Steuer- und Formatzeichen entfernen, auf max Codepoints kürzen
  function text(s, max = 60) {
    s = String(s == null ? '' : s).replace(/\s+/gu, ' ').replace(/\p{C}/gu, '').replace(/ +/g, ' ').trim();
    return Array.from(s).slice(0, max).join('').trim();
  }
  const name = s => text(s, 12);

  function pruefen(p) {
    if (!p || typeof p !== 'object') return null;
    const id = typeof p.id === 'string' && ID.test(p.id) ? p.id : null;
    const n = name(p.name);
    if (!id || !n || !FARBEN.includes(p.farbe)) return null;
    return { id, name: n, farbe: p.farbe };
  }
  const laden = () => pruefen(json(L(K_PROFIL)));
  function speichern(p) {
    const n = name(p && p.name), f = p && p.farbe;
    if (!n || !FARBEN.includes(f)) return null;
    const alt = json(L(K_PROFIL));
    const id = alt && typeof alt.id === 'string' && ID.test(alt.id) ? alt.id : zufall();
    const neu = { id, name: n, farbe: f };
    setL(K_PROFIL, JSON.stringify(neu));
    return laden() ? neu : null;
  }

  function demo() {
    try { if (new URLSearchParams(location.search).has('demo')) return true; } catch (e) {}
    return S(K_DEMO) === '1';
  }
  // aus: '0' merkt sich im Tab, dass es den Schalter gibt (das Startmenü zeigt ihn dann weiter)
  const setzeDemo = an => setS(K_DEMO, an ? '1' : '0');

  // Wünsche (Index = Vorrang) auf verschiedene Farben verteilen
  function verteilen(wuensche, reihenfolge) {
    const erg = [], vergeben = new Set();
    wuensche.forEach((w, i) => { if (FARBEN.includes(w) && !vergeben.has(w)) { erg[i] = w; vergeben.add(w); } });
    const frei = () => reihenfolge.concat(FARBEN).find(k => FARBEN.includes(k) && !vergeben.has(k)) || null;
    wuensche.forEach((w, i) => {
      if (erg[i]) return;
      const r = reihenfolge[i];
      const f = FARBEN.includes(r) && !vergeben.has(r) ? r : frei();
      erg[i] = f;
      if (f) vergeben.add(f);
    });
    return erg;
  }

  // dieses Spiel (Code) kam aus einer Lobby – gilt für jedes Gerät, auch ohne Profil
  const setzeLobbyspiel = code => setS(K_LS, String(code));
  const ausLobby = code => S(K_LS) === String(code) || !!sitz(code);
  function setzeSitz(code, p) {
    const q = pruefen(p);
    if (q) setzeLobbyspiel(code);
    setS(K_SITZ, q ? JSON.stringify({ code: String(code), id: q.id, name: q.name, farbe: q.farbe }) : null);
  }
  function sitz(code) {
    const s = json(S(K_SITZ));
    return s && s.code === String(code) ? pruefen(s) : null;
  }

  const ergListe = () => { const a = json(S(K_ERG)); return Array.isArray(a) ? a : []; };
  function ergebnis(code, e) {
    if (!ausLobby(code) || !e) return;
    const a = ergListe();
    a.push({
      uid: zufall(), code: String(code), spiel: String(e.spiel || ''),
      sieger: (Array.isArray(e.sieger) ? e.sieger : []).filter(x => typeof x === 'string' && ID.test(x)),
      text: text(e.text)
    });
    setS(K_ERG, JSON.stringify(a.slice(-50)));
  }
  function ergebnisseHolen(code) {
    const a = ergListe(), meine = a.filter(x => x && x.code === String(code));
    const rest = a.filter(x => !(x && x.code === String(code)));
    setS(K_ERG, rest.length ? JSON.stringify(rest) : null);
    return meine;
  }

  // ---------- Spielabend an einem Gerät ----------
  // { leute: [{id, name, farbe}] (2–6), sitze: [id, id] (wer gerade Platz 1 und 2 hat), punkte: id → Siege,
  //   liste: [{spiel, text}] neueste zuerst, zuletzt: Zeitpunkt, turnier: null oder Turnier (siehe unten) }.
  // Nach 12 Stunden ohne Partie pausiert der Abend: Der Stand bleibt, aber neue Partien zählen erst wieder nach „Weiterspielen“ im Startmenü.
  const K_GERAET = 'spiele-abend-geraet', GERAET_MAX = 6, GERAET_PAUSE = 12 * 3600e3;
  function geraetLaden() {
    const a = json(L(K_GERAET));
    if (!a || typeof a !== 'object' || !Array.isArray(a.leute)) return null;
    const leute = [];
    for (const x of a.leute) { const p = pruefen(x); if (p && leute.length < GERAET_MAX && !leute.some(y => y.id === p.id)) leute.push(p); }
    if (leute.length < 2) return null;
    const da = id => leute.some(x => x.id === id);
    let sitze = Array.isArray(a.sitze) ? a.sitze.slice(0, 2) : [];
    if (sitze.length !== 2 || sitze[0] === sitze[1] || !sitze.every(da)) sitze = [leute[0].id, leute[1].id];
    const punkte = {};
    if (a.punkte && typeof a.punkte === 'object') for (const x of leute) if (Number.isInteger(a.punkte[x.id]) && a.punkte[x.id] > 0) punkte[x.id] = a.punkte[x.id];
    const liste = (Array.isArray(a.liste) ? a.liste : []).filter(z => z && typeof z.spiel === 'string')
      .map(z => ({ spiel: z.spiel, text: text(z.text) || '–' })).slice(0, 100);
    const turnier = turnierPruefen(a.turnier, leute.map(x => x.id));
    if (turnier && turnier.los && !turnierPartie(turnier).wer.every(id => sitze.includes(id))) turnier.los = turnier.remis = false;
    return { leute, sitze, punkte, liste, zuletzt: Number.isFinite(a.zuletzt) ? a.zuletzt : 0, turnier };
  }
  function geraetSpeichern(a) { a.zuletzt = Date.now(); setL(K_GERAET, JSON.stringify(a)); return geraetLaden(); }
  const geraetLaeuft = a => !!a && Math.abs(Date.now() - a.zuletzt) < GERAET_PAUSE;
  // Abend beginnen oder seine Leute ändern. leute: [{id?, name, farbe}]; wer schon dabei ist (id), behält seine Siege,
  // doppelte Farben bekommen eine freie. null, wenn ein Name fehlt oder doppelt ist.
  // art: 'alle' oder 'kurz' lost ein neues Turnier aus; ohne Angabe wird ein laufendes an die neuen Leute angepasst
  function geraetLeute(leute, art) {
    const alt = geraetLaden() || { leute: [], sitze: [], punkte: {}, liste: [], turnier: null };
    const l = (Array.isArray(leute) ? leute : []).slice(0, GERAET_MAX).map(x => ({ id: x && x.id, name: name(x && x.name), farbe: x && x.farbe }));
    if (l.length < 2 || l.some(x => !x.name) || new Set(l.map(x => x.name.toLowerCase())).size < l.length) return null;
    const f = verteilen(l.map(x => x.farbe), FARBEN);
    alt.leute = l.map((x, i) => ({ id: alt.leute.some(y => y.id === x.id) ? x.id : zufall(), name: x.name, farbe: f[i] }));
    const ids = alt.leute.map(x => x.id);
    if (art === 'alle' || art === 'kurz') alt.turnier = turnierNeu(ids, art);
    else if (alt.turnier) alt.turnier = turnierAnpassen(alt.turnier, ids);
    return geraetSpeichern(alt);
  }
  // wer Platz 1 und 2 hat; setzt man jemanden auf den Platz, den der andere hat, tauschen die beiden
  function geraetSetzen(platz, id) {
    const a = geraetLaden();
    if (!a || (platz !== 0 && platz !== 1) || !a.leute.some(x => x.id === id)) return a;
    if (a.sitze[1 - platz] === id) a.sitze[1 - platz] = a.sitze[platz];
    a.sitze[platz] = id;
    return geraetSpeichern(a);
  }
  const geraetWeiter = () => { const a = geraetLaden(); return a ? geraetSpeichern(a) : null; };
  const geraetEnde = () => setL(K_GERAET, null);
  // für die Spiele: die beiden auf Platz 1 und 2, null ohne laufenden Abend
  function geraetPlaetze() {
    const a = geraetLaden();
    return geraetLaeuft(a) ? a.sitze.map(id => a.leute.find(x => x.id === id)) : null;
  }
  // für die Spiele: Partie zu zweit entschieden. plaetze: Siegerplätze (0, 1), leer = keiner von beiden; text: Anzeige ohne Sieger
  function geraetErgebnis(spiel, plaetze, t) {
    const a = geraetLaden();
    if (!geraetLaeuft(a)) return null;
    if (a.turnier && !a.turnier.sieger.length) return turnierErgebnis(a, String(spiel), plaetze, t);
    const ids = [...new Set(plaetze)].map(i => a.sitze[i]).filter(Boolean), leute = ids.map(id => a.leute.find(x => x.id === id));
    ids.forEach(id => { a.punkte[id] = (a.punkte[id] || 0) + 1; });
    a.liste.unshift({ spiel: String(spiel), text: leute.map(x => x.name).join(' & ') || text(t) || '–' });
    const neu = geraetSpeichern(a);
    if (neu) geraetMeldung(neu);
    return neu;
  }
  const geraetStand = a => a.leute.map(x => ({ id: x.id, name: x.name, farbe: x.farbe, punkte: a.punkte[x.id] || 0 })).sort((x, y) => y.punkte - x.punkte);

  // ---------- Turnier am Spielabend an einem Gerät ----------
  // { art: 'alle' (jeder gegen jeden) | 'kurz' (jeder zwei ausgeloste Partien) | 'duell' (nur zwei Leute: wer zuerst drei Siege hat),
  //   plan: [{ art: 'runde' | 'stechen' | 'finale', wer: [id, id], spiel, sieger: id | '' (übersprungen) | null (offen), los?: true (ausgelost) }],
  //   ko: null oder nach den Runden { weiter: [id] im Finale, offen: [id] spielen im Stechen um plaetze Finalplätze,
  //        gleich: [id] hatten gleich viele Siege, direkt: [id] kamen davon durch den direkten Vergleich weiter },
  //   los: Partie ist gestartet, remis: sie ging ohne Sieger aus, sieger: [id] am Ende (zwei teilen sich den Sieg), geehrt: Siegerehrung war zu sehen }
  // Dran ist immer die erste offene Partie. Gewertet wird nur, was über „Loslegen“ gestartet wurde, also keine Revanche im Spiel.
  const TURNIER_SPIELE = ['formklau', 'rikoschett', 'groessen'], DUELL_SIEGE = 3;
  const turnierPartie = t => t.plan.find(p => p.sieger === null) || null;
  const runden = t => t.plan.filter(p => p.art === 'runde');
  const siege = (l, id) => l.filter(p => p.sieger === id).length;
  const mischen = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; };
  const spielNach = plan => TURNIER_SPIELE[plan.length ? (TURNIER_SPIELE.indexOf(plan[plan.length - 1].spiel) + 1) % 3 : 0];
  const neuePartie = (art, wer, plan) => {   // Platz 1 bekommt, wer dort seltener saß
    const eins = id => plan.filter(p => p.wer[0] === id).length;
    return { art, wer: eins(wer[0]) > eins(wer[1]) ? [wer[1], wer[0]] : wer.slice(), spiel: spielNach(plan), sieger: null };
  };
  const paar = (l, a, b) => l.find(p => p.wer.includes(a) && p.wer.includes(b));

  function turnierPruefen(t, ids) {
    if (!t || typeof t !== 'object' || !['alle', 'kurz', 'duell'].includes(t.art) || !Array.isArray(t.plan) || t.plan.length > 40) return null;
    const da = l => Array.isArray(l) && l.every(x => ids.includes(x)) && new Set(l).size === l.length, plan = [];
    for (const p of t.plan) {
      if (!p || !['runde', 'stechen', 'finale'].includes(p.art) || !TURNIER_SPIELE.includes(p.spiel) || !Array.isArray(p.wer) || p.wer.length !== 2) return null;
      if (!p.wer.every(x => typeof x === 'string' && ID.test(x)) || p.wer[0] === p.wer[1]) return null;
      if (p.sieger === null ? !da(p.wer) : p.sieger !== '' && !p.wer.includes(p.sieger)) return null;   // wer nach den Runden geht, bleibt in alten Partien stehen
      plan.push({ art: p.art, wer: p.wer.slice(), spiel: p.spiel, sieger: p.sieger, ...(p.los === true ? { los: true } : {}) });
    }
    if (!da(t.sieger) || t.sieger.length > 2 || t.art === 'duell' && ids.length !== 2) return null;
    const k = t.ko, n = { art: t.art, plan, ko: null, los: t.los === true, remis: t.remis === true, sieger: t.sieger.slice(), geehrt: t.geehrt === true };
    if (k) {
      if (!da(k.weiter) || !da(k.offen) || !Number.isInteger(k.plaetze) || k.plaetze < 0 || k.weiter.length + k.plaetze !== 2 || k.weiter.some(x => k.offen.includes(x))) return null;
      const noch = l => (Array.isArray(l) ? l : []).filter((x, i) => ids.includes(x) && l.indexOf(x) === i);
      n.ko = { weiter: k.weiter.slice(), offen: k.offen.slice(), plaetze: k.plaetze, gleich: noch(k.gleich), direkt: noch(k.direkt) };
    }
    const p = turnierPartie(n);
    if (!n.sieger.length === !p) return null;   // entweder ist jemand dran, oder es gibt einen Sieger
    if (p && p.art === 'stechen' && !(n.ko && p.wer.every(x => n.ko.offen.includes(x)))) return null;
    if (n.art !== 'duell') {   // in den Runden sind alle gleich oft dran, ins Finale kommt man nur danach, und dort fällt die Entscheidung
      const l = runden(n), z = n.plan[n.plan.length - 1];
      if (!n.ko && !ids.every(x => l.filter(q => q.wer.includes(x)).length === (n.art === 'kurz' ? 2 : ids.length - 1))) return null;
      if (p && p.art === 'finale' && !(n.ko && p.wer.every(x => n.ko.weiter.includes(x)))) return null;
      if (!p && !(n.ko && z && z.art === 'finale' && n.sieger.every(x => z.wer.includes(x)))) return null;
    }
    if (!p || !n.los) n.los = n.remis = false;
    return n;
  }

  // Offene Runden so reihen, dass alle gleichmäßig drankommen, möglichst niemand zweimal hintereinander spielt und jeder verschiedene
  // Spiele hat. Partie für Partie die beste zu nehmen läuft am Ende in Sackgassen, darum gewinnt der beste aus ein paar Dutzend Versuchen.
  function planOrdnen(t) {
    const fest = t.plan.filter(p => p.sieger !== null), offen = t.plan.filter(p => p.sieger === null);
    if (t.los && offen.length) fest.push(offen.shift());   // läuft schon
    let bester = null, wert = Infinity;
    for (let k = 0; k < 60 && wert > 0; k++) {
      const plan = fest.slice(), rest = mischen(offen);
      let summe = 0;
      while (rest.length) {
        const spiel = spielNach(plan), last = id => {   // so ungern soll jemand jetzt drankommen
          const seine = plan.filter(p => p.wer.includes(id)), her = plan.length - 1 - plan.lastIndexOf(seine[seine.length - 1]);
          return [seine.length * 4, (!seine.length ? 0 : her === 0 ? 7 : her === 1 ? 1 : 0) + seine.filter(p => p.spiel === spiel).length ** 2 * 3];
        };
        const w = rest.map(p => p.wer.map(last)), n = w.map(([x, y]) => x[0] + x[1] + y[0] + y[1]), i = n.indexOf(Math.min(...n));
        summe += w[i][0][1] + w[i][1][1];
        plan.push(neuePartie('runde', rest.splice(i, 1)[0].wer, plan));
      }
      if (summe < wert) { bester = plan; wert = summe; }
    }
    t.plan = bester || fest;
    return t;
  }
  const leeresTurnier = (art, paare) => ({ art, plan: paare.map(wer => ({ art: 'runde', wer, spiel: TURNIER_SPIELE[0], sieger: null })), ko: null, los: false, remis: false, sieger: [], geehrt: false });
  const allePaare = ids => ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a, b]));
  function turnierNeu(ids, art) {
    if (ids.length === 2) return planOrdnen(leeresTurnier('duell', Array.from({ length: DUELL_SIEGE * 2 - 1 }, () => ids.slice())));
    if (art !== 'kurz' || ids.length < 5) return planOrdnen(leeresTurnier('alle', allePaare(ids)));
    const kreis = mischen(ids);   // jeder spielt gegen seine beiden Nachbarn
    return planOrdnen(leeresTurnier('kurz', kreis.map((x, i) => [x, kreis[(i + 1) % kreis.length]])));
  }

  // Wer steht nach den Runden im Finale? Zuerst zählen die Siege. Bei Gleichstand um einen Platz entscheidet der direkte Vergleich,
  // wenn alle Gleichen schon gegeneinander gespielt haben, sonst ein Stechen.
  function finalisten(t, ids) {
    const l = runden(t), ko = { weiter: [], offen: ids.slice(), plaetze: 2, gleich: [], direkt: [] };
    const teilen = zahl => {
      const w = ko.offen.map(id => ({ id, n: zahl(id) })).sort((a, b) => b.n - a.n), grenze = w[ko.plaetze - 1].n, gleich = w.filter(x => x.n === grenze);
      let drin = w.filter(x => x.n > grenze);
      const klar = drin.length + gleich.length === ko.plaetze;
      if (klar) drin = drin.concat(gleich);
      const weniger = klar || gleich.length < ko.offen.length;
      ko.weiter.push(...drin.map(x => x.id)); ko.plaetze -= drin.length; ko.offen = klar ? [] : gleich.map(x => x.id);
      return weniger;
    };
    teilen(id => siege(l, id));
    ko.gleich = ko.offen.slice();
    const vorher = ko.weiter.length, entschieden = (a, b) => { const p = paar(l, a, b); return !!p && !!p.sieger; };
    while (ko.offen.length && allePaare(ko.offen).every(([a, b]) => entschieden(a, b))) {
      const unter = l.filter(p => p.wer.every(x => ko.offen.includes(x)));
      if (!teilen(id => siege(unter, id))) break;
    }
    ko.direkt = ko.weiter.slice(vorher);
    return ko;
  }
  // Nach jeder Änderung: Ist die letzte Partie gespielt, kommt die nächste dazu (Stechen, Finale, Entscheidung) oder der Sieger steht fest
  function turnierWeiter(t, ids) {
    if (t.sieger.length) return t;
    if (t.art === 'duell') {
      const [a, b] = ids.map(id => siege(t.plan, id));
      if (Math.max(a, b) >= DUELL_SIEGE) t.plan = t.plan.filter(p => p.sieger !== null);
      if (turnierPartie(t)) return t;
      if (a !== b) t.sieger = [ids[a > b ? 0 : 1]];
      else t.plan.push(neuePartie('finale', ids, t.plan));
      return t;
    }
    if (turnierPartie(t)) return t;
    if (!t.ko) t.ko = finalisten(t, ids);
    const k = t.ko;
    if (k.offen.length > k.plaetze) {   // im Stechen spielen zuerst die, die dort am seltensten dran waren, sonst entscheidet das Los
      const st = t.plan.filter(p => p.art === 'stechen'), oft = id => st.filter(p => p.wer.includes(id)).length;
      t.plan.push(neuePartie('stechen', mischen(k.offen).sort((x, y) => oft(x) - oft(y)).slice(0, 2), t.plan));
    } else {
      k.weiter = k.weiter.concat(k.offen); k.offen = []; k.plaetze = 0;
      t.plan.push(neuePartie('finale', k.weiter, t.plan));
    }
    return t;
  }
  // laufende Partie abschließen; sieger '' = übersprungen: Im Stechen entscheidet dann das Los, ein ausgefallenes Finale teilen sich beide
  function turnierEintragen(t, sieger, ids) {
    const p = turnierPartie(t);
    if (p.art === 'stechen') {
      if (!sieger) { sieger = mischen(p.wer)[0]; p.los = true; }
      const k = t.ko;
      if (k.offen.length === 3 && k.plaetze === 2) { k.weiter.push(sieger); k.offen = k.offen.filter(x => x !== sieger); k.plaetze = 1; }   // so rutscht niemand kampflos ins Finale
      else k.offen = k.offen.filter(x => x === sieger || !p.wer.includes(x));
    }
    p.sieger = sieger; t.los = t.remis = false;
    if (p.art === 'finale') t.sieger = sieger ? [sieger] : p.wer.slice();
    return turnierWeiter(t, ids);
  }

  // Leute kommen oder gehen. In den Runden zählen Partien gegen jemanden, der geht, für niemanden mehr, und wer dazukommt, spielt den Rest mit.
  // Danach bleibt das Ergebnis der Runden stehen: Geht jemand, der noch um den Sieg spielt, rückt der Nächste nach.
  function turnierAnpassen(t, ids) {
    if (t.sieger.length) { t.sieger = t.sieger.filter(x => ids.includes(x)); return t.sieger.length ? t : null; }
    const lauf = turnierPartie(t), fertig = () => {
      if (t.los && turnierPartie(t) !== lauf) t.los = t.remis = false;
      return turnierWeiter(planOrdnen(t), ids);
    };
    if (t.ko) {
      if (t.ko.weiter.concat(t.ko.offen).every(x => ids.includes(x))) return t;
      const alte = ids.filter(id => runden(t).some(p => p.wer.includes(id)));
      if (alte.length < 2) return turnierNeu(ids, t.art);
      t.plan = runden(t); t.ko = null; t.los = t.remis = false;
      return turnierWeiter(t, alte);
    }
    const da = p => p.wer.every(x => ids.includes(x));
    if (ids.length === 2) {
      if (t.art === 'duell' && t.plan.every(da)) return t;
      const alt = t.plan.filter(p => p.sieger !== null && da(p)), neu = turnierNeu(ids, 'alle');
      t.art = 'duell'; t.plan = alt.concat(neu.plan.slice(alt.length));
      return fertig();
    }
    if (t.art === 'duell') return turnierNeu(ids, 'alle');
    if (t.art === 'kurz' && ids.length > 3) {   // der Kreis schließt sich: die Nachbarn spielen gegeneinander, ein Neuer setzt sich zwischen zwei
      const drin = [...new Set(t.plan.flatMap(p => p.wer))], weg = drin.filter(x => !ids.includes(x));
      if (drin.length - weg.length < 3) return turnierNeu(ids, 'kurz');
      const offen = (a, b) => ({ art: 'runde', wer: [a, b], spiel: TURNIER_SPIELE[0], sieger: null });
      for (const x of weg) {
        const [a, b] = t.plan.filter(p => p.wer.includes(x)).map(p => p.wer.find(y => y !== x));
        t.plan = t.plan.filter(p => !p.wer.includes(x)).concat(offen(a, b));
      }
      for (const x of ids.filter(y => !drin.includes(y))) {
        const p = t.plan.filter(q => q.sieger === null).pop();   // die letzte offene, die laufende nur, wenn es keine andere gibt
        t.plan = t.plan.filter(q => q !== p).concat(offen(p.wer[0], x), offen(x, p.wer[1]));
      }
      return fertig();
    }
    t.art = 'alle'; t.plan = t.plan.filter(da);
    for (const wer of allePaare(ids)) if (!paar(t.plan, ...wer)) t.plan.push({ art: 'runde', wer, spiel: TURNIER_SPIELE[0], sieger: null });
    return fertig();
  }

  // Ein Spiel meldet sein Ergebnis. Zählt nur für die gestartete Partie und nur mit genau einem Sieger, sonst bleibt sie offen
  function turnierErgebnis(a, spiel, plaetze, text0) {
    const t = a.turnier, p = turnierPartie(t);
    if (!t.los || p.spiel !== spiel) { geraetMeldung('Zählt nicht fürs Turnier'); return a; }
    const ids = [...new Set(plaetze)].map(i => a.sitze[i]).filter(Boolean), name = id => a.leute.find(x => x.id === id).name;
    if (ids.length === 1) {
      a.punkte[ids[0]] = (a.punkte[ids[0]] || 0) + 1;
      a.liste.unshift({ spiel, text: name(ids[0]) });
      turnierEintragen(t, ids[0], a.leute.map(x => x.id));
    } else { t.remis = true; a.liste.unshift({ spiel, text: text(text0) || '–' }); }
    const neu = geraetSpeichern(a);
    if (neu) geraetMeldung(ids.length !== 1 ? 'Kein Sieger, spielt noch mal' : t.sieger.length ? name(t.sieger[0]) + ' gewinnt das Turnier' : 'Sieg für ' + name(ids[0]) + ', weiter im Startmenü');
    return neu;
  }
  // „Loslegen“ und „Wiederholen“: die beiden, die dran sind, bekommen Platz 1 und 2. spiel: nur, wenn dieses Spiel dran ist
  function turnierLos(spiel) {
    const a = geraetLaden(), p = a && a.turnier && turnierPartie(a.turnier);
    if (!p || spiel && spiel !== p.spiel) return null;
    a.sitze = p.wer.slice(); a.turnier.los = true; a.turnier.remis = false;
    geraetSpeichern(a);
    return p;
  }
  function turnierUeberspringen() {
    const a = geraetLaden();
    if (a && a.turnier && turnierPartie(a.turnier)) { turnierEintragen(a.turnier, '', a.leute.map(x => x.id)); geraetSpeichern(a); }
  }
  function turnierGeehrt() { const a = geraetLaden(); if (a && a.turnier) { a.turnier.geehrt = true; setL(K_GERAET, JSON.stringify(a)); } }   // nur angesehen: Ein pausierter Abend bleibt pausiert
  // das Turnier ist vorbei oder abgesagt, der Abend geht als freies Spielen weiter; alle Siege bleiben
  function turnierEnde() { const a = geraetLaden(); if (a) { a.turnier = null; geraetSpeichern(a); } }
  // Tabelle: Siege in den Runden, am Ende mit rang (Sieger, Finalgegner, dann die anderen)
  function turnierStand(a) {
    const t = a.turnier, l = t.art === 'duell' ? t.plan : runden(t), s = a.leute.map(x => ({ id: x.id, name: x.name, farbe: x.farbe, punkte: siege(l, x.id) }));
    if (!t.sieger.length) return s.sort((x, y) => y.punkte - x.punkte);
    const oben = t.art === 'duell' ? a.leute.map(x => x.id) : t.plan[t.plan.length - 1].wer, hat = x => t.sieger.includes(x.id) ? 0 : oben.includes(x.id) ? 1 : 2;
    s.sort((x, y) => hat(x) - hat(y) || y.punkte - x.punkte);
    s.forEach(x => { x.rang = 1 + s.filter(y => hat(y) < hat(x) || hat(x) === 2 && hat(y) === 2 && y.punkte > x.punkte).length; });
    return s;
  }

  // kurzer Stand im Spiel, oben in der Mitte; fängt keine Klicks ab. a: Abend (zeigt die ersten drei) oder ein fertiger Satz
  let meldungT = 0, meldungSeit = 0;
  function geraetMeldung(a) {
    let e = document.getElementById('abendMeldung');
    if (!e) {
      e = document.createElement('div'); e.id = 'abendMeldung'; e.setAttribute('role', 'status');
      e.style.cssText = 'position:fixed;z-index:60;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);pointer-events:none;'
        + 'box-sizing:border-box;max-width:calc(100vw - 32px);padding:8px 16px;border-radius:999px;background:var(--a-flaeche,#fff);color:var(--a-label,#000);'
        + 'font:600 15px/20px var(--a-schrift,sans-serif);letter-spacing:-.24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 24px rgba(0,0,0,.22)';
      document.body.append(e);
      // spielt schon jemand weiter, ist der Stand gelesen und verdeckt nur noch
      const weg = () => { if (!e.hidden && performance.now() - meldungSeit > 1200) e.hidden = true; };
      addEventListener('pointerdown', weg, true); addEventListener('keydown', weg, true);
    }
    // schmales Fenster: unter die Leiste, sonst liegt sie auf „Alle Spiele“
    e.style.top = innerWidth < 700 ? 'calc(max(12px, env(safe-area-inset-top)) + 56px)' : 'max(12px, env(safe-area-inset-top))';
    meldungSeit = performance.now();
    e.textContent = typeof a === 'string' ? a : 'Spielabend: ' + geraetStand(a).slice(0, 3).map(x => x.name + ' ' + x.punkte).join(' · ');
    e.hidden = false;
    clearTimeout(meldungT); meldungT = setTimeout(() => { e.hidden = true; }, 6000);
  }

  function hexRgb(hex) {
    let h = String(hex).trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  }

  window.Profil = { FARBEN, FARB_NAMEN, name, text, pruefen, laden, speichern, demo, setzeDemo, verteilen, setzeSitz, sitz, setzeLobbyspiel, ausLobby, ergebnis, ergebnisseHolen, hexRgb,
    GERAET_MAX, geraetLaden, geraetLaeuft, geraetLeute, geraetSetzen, geraetWeiter, geraetEnde, geraetPlaetze, geraetErgebnis, geraetStand,
    turnierNeu, turnierPartie, turnierLos, turnierUeberspringen, turnierGeehrt, turnierEnde, turnierStand };
})();
