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
  //   liste: [{spiel, text}] neueste zuerst, zuletzt: Zeitpunkt }. Nach 12 Stunden ohne Partie pausiert der Abend:
  // Der Stand bleibt, aber neue Partien zählen erst wieder nach „Weiterspielen“ im Startmenü.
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
    return { leute, sitze, punkte, liste, zuletzt: Number.isFinite(a.zuletzt) ? a.zuletzt : 0 };
  }
  function geraetSpeichern(a) { a.zuletzt = Date.now(); setL(K_GERAET, JSON.stringify(a)); return geraetLaden(); }
  const geraetLaeuft = a => !!a && Math.abs(Date.now() - a.zuletzt) < GERAET_PAUSE;
  // Abend beginnen oder seine Leute ändern. leute: [{id?, name, farbe}]; wer schon dabei ist (id), behält seine Siege,
  // doppelte Farben bekommen eine freie. null, wenn ein Name fehlt oder doppelt ist
  function geraetLeute(leute) {
    const alt = geraetLaden() || { leute: [], sitze: [], punkte: {}, liste: [] };
    const l = (Array.isArray(leute) ? leute : []).slice(0, GERAET_MAX).map(x => ({ id: x && x.id, name: name(x && x.name), farbe: x && x.farbe }));
    if (l.length < 2 || l.some(x => !x.name) || new Set(l.map(x => x.name.toLowerCase())).size < l.length) return null;
    const f = verteilen(l.map(x => x.farbe), FARBEN);
    alt.leute = l.map((x, i) => ({ id: alt.leute.some(y => y.id === x.id) ? x.id : zufall(), name: x.name, farbe: f[i] }));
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
    const ids = [...new Set(plaetze)].map(i => a.sitze[i]).filter(Boolean), leute = ids.map(id => a.leute.find(x => x.id === id));
    ids.forEach(id => { a.punkte[id] = (a.punkte[id] || 0) + 1; });
    a.liste.unshift({ spiel: String(spiel), text: leute.map(x => x.name).join(' & ') || text(t) || '–' });
    const neu = geraetSpeichern(a);
    if (neu) geraetMeldung(neu);
    return neu;
  }
  const geraetStand = a => a.leute.map(x => ({ id: x.id, name: x.name, farbe: x.farbe, punkte: a.punkte[x.id] || 0 })).sort((x, y) => y.punkte - x.punkte);
  // kurzer Stand im Spiel, oben in der Mitte; fängt keine Klicks ab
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
    e.textContent = 'Spielabend: ' + geraetStand(a).slice(0, 3).map(x => x.name + ' ' + x.punkte).join(' · ');
    e.hidden = false;
    clearTimeout(meldungT); meldungT = setTimeout(() => { e.hidden = true; }, 6000);
  }

  function hexRgb(hex) {
    let h = String(hex).trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  }

  window.Profil = { FARBEN, FARB_NAMEN, name, text, pruefen, laden, speichern, demo, setzeDemo, verteilen, setzeSitz, sitz, setzeLobbyspiel, ausLobby, ergebnis, ergebnisseHolen, hexRgb,
    GERAET_MAX, geraetLaden, geraetLaeuft, geraetLeute, geraetSetzen, geraetWeiter, geraetEnde, geraetPlaetze, geraetErgebnis, geraetStand };
})();
