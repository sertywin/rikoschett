// Gemeinsames Profil für alle Spiele (Name, Farbe, Sitz und Abend-Wertung aus der Lobby).
// Profil (Name, Farbe) liegt im localStorage; Sitz (endgültige Farbe für ein Spiel)
// und Ergebnisse gehen über den sessionStorage des Tabs von der Lobby ins Spiel und zurück.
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

  function hexRgb(hex) {
    let h = String(hex).trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  }

  window.Profil = { FARBEN, FARB_NAMEN, name, text, pruefen, laden, speichern, demo, setzeDemo, verteilen, setzeSitz, sitz, setzeLobbyspiel, ausLobby, ergebnis, ergebnisseHolen, hexRgb };
})();
