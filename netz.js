// Online-Verbindung für die Spiele der Sammlung (PeerJS, direkt zwischen den Browsern).
// Ablauf: Der Gastgeber öffnet unter PREFIX + CODE, nimmt Leitungen an und grüßt jede mit { t: 'hello' }
// (ist das Spiel voll oder schon gestartet, bekommt sie { t: 'full' } und wird geschlossen).
// Der Gast verbindet sich, hört sofort mit (der Gruß kann vor seinem „open“ ankommen) und antwortet mit { t: 'hi' };
// erst dann belegt er einen Platz. Gruß, Antwort und alles Weitere regelt die Seite in ihren Rückrufen.
// Jede Seite hält ihre Sitzung selbst (let net = …); aktuell() sagt, ob ein Rückruf noch zu dieser Sitzung gehört.
// Genutzt von groessen.html und querschlaeger.html. Rikoschett, Hakenschlag und Rauswurf haben noch eigene Fassungen.
(function () {
  var ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var Netz = window.Netz = {
    // neuer Spiel-Code: 5 Zeichen ohne leicht verwechselbare (0/O, 1/I)
    code: function () {
      return Array.from(crypto.getRandomValues(new Uint32Array(5)), function (n) { return ZEICHEN[n % ZEICHEN.length]; }).join('');
    },
    // Eingabe zu einem Code säubern (Großbuchstaben, nur Buchstaben und Ziffern, höchstens 5)
    sauber: function (roh) { return String(roh || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); },
    gueltig: function (code) { return typeof code === 'string' && /^[A-Z0-9]{5}$/.test(code); },
    // Einladungslink: online relativ zur Seite, lokal (Datei, localhost) die veröffentlichte Seite, damit der Freund ihn öffnen kann
    link: function (seite, code, demo) {
      return (/\.github\.io$/.test(location.hostname) ? new URL(seite, location.href).href
        : 'https://sertywin.github.io/rikoschett/' + seite) + '?join=' + code + (demo ? '&demo' : '');
    },
    senden: function (c, m) { try { c.send(m); } catch (e) {} },
    // Gastgeber: an alle Gäste; Gast: an den Gastgeber, sobald verbunden
    anAlle: function (n, m) {
      if (!n) return;
      if (n.role === 'host') { if (n.guests) n.guests.forEach(function (c) { Netz.senden(c, m); }); }
      else if (n.conn && n.connected) Netz.senden(n.conn, m);
    },
    // Leitung ablehnen: kurz warten, damit „full“ noch ankommt
    abweisen: function (c) { Netz.senden(c, { t: 'full' }); setTimeout(function () { try { c.close(); } catch (e) {} }, 500); },
    // alle Leitungen und den Peer einer Sitzung schließen
    abbauen: function (n) {
      if (!n) return;
      try { n.conn && n.conn.close(); } catch (e) {}
      if (n.guests) n.guests.forEach(function (c) { try { c.close(); } catch (e) {} });
      try { n.peer && n.peer.destroy(); } catch (e) {}
    },

    // Reißt die Leitung hart ab (Gerät aus, Netz weg), meldet PeerJS nichts, nur der Browser: dann schließen, das löst „close“ aus
    abrissMelden: function (c) {
      var p = c.peerConnection;
      if (p) p.addEventListener('connectionstatechange', function () { if (p.connectionState === 'failed') c.close(); });
    },

    // Gastgeber. o = { id, aktuell(), offen(), voll(), daten(c, m), weg(c), fehler(e) } → Peer
    // offen: Code ist vergeben, Einladen geht los; voll: neue Leitung ablehnen?; weg: Leitung zu oder kaputt.
    gastgeben: function (o) {
      var peer = new Peer(o.id, { debug: 0 });
      peer.on('open', function () { if (o.aktuell()) o.offen(); });
      peer.on('connection', function (c) {
        // eine alte Sitzung nimmt nichts mehr an
        if (!o.aktuell()) { c.on('open', function () { setTimeout(function () { c.close(); }, 500); }); return; }
        c.on('data', function (m) { if (o.aktuell()) o.daten(c, m); });
        // verbunden erst, wenn der Gast den Gruß beantwortet: eine halb offene Leitung belegt keinen Platz
        c.on('open', function () {
          if (!o.aktuell()) return;
          if (o.voll()) { Netz.abweisen(c); return; }
          Netz.abrissMelden(c);
          Netz.senden(c, { t: 'hello' });
        });
        var weg = function () { if (o.aktuell()) o.weg(c); };
        c.on('close', weg); c.on('error', weg);
      });
      // Vermittlung weg (Handy kurz in einer anderen App): neu anmelden, sonst findet niemand mehr den Code
      peer.on('disconnected', function () {
        // kurz warten: „disconnected“ kommt auch, wenn die Seite den Peer gerade selbst schließt
        setTimeout(function () { try { if (o.aktuell() && !peer.destroyed && peer.disconnected) peer.reconnect(); } catch (e) {} }, 1500);
      });
      peer.on('error', function (e) { if (o.aktuell()) o.fehler(e); });
      return peer;
    },

    // Gast. o = { id, code, geduldig, aktuell(), verbunden(), leitung(c), daten(m), offen(c), scheitern(text) } → Peer
    // leitung: die Leitung steht (noch nicht offen); offen: sie ist offen; verbunden: hat der Gastgeber gegrüßt?
    // scheitern kommt höchstens einmal je offener Wartezeit; ob es dann noch zählt, entscheidet die Seite.
    // Zeiten: ohne Leitung nach 8 s (per Link, danach neuer Versuch) bzw. 15 s; offen, aber kein Gruß nach 15 s.
    beitreten: function (o) {
      var peer = new Peer({ debug: 0 }), offen = false;
      setTimeout(function () { if (!offen) o.scheitern('Keine Verbindung. Stimmt der Code? Ist das Spiel noch offen?'); }, o.geduldig ? 8000 : 15000);
      peer.on('open', function () {
        if (!o.aktuell()) return;
        var c = peer.connect(o.id, { reliable: true });
        o.leitung(c);
        // gleich mithören: der Gruß des Gastgebers kann vor unserem „open“ ankommen
        c.on('data', function (m) { if (o.aktuell()) o.daten(m); });
        c.on('open', function () {
          if (!o.aktuell()) return;
          offen = true; Netz.abrissMelden(c); o.offen(c);
          setTimeout(function () {
            if (o.aktuell() && !o.verbunden()) { offen = false; o.scheitern('Keine Antwort vom Spiel. Bitte nochmal versuchen.'); }
          }, 15000);
        });
      });
      peer.on('error', function (e) {
        o.scheitern(e.type === 'peer-unavailable' ? 'Kein Spiel mit dem Code ' + o.code + ' gefunden.' : 'Verbindungsfehler (' + e.type + ').');
      });
      return peer;
    },

    // Link in die Zwischenablage; klappt das nicht, bleibt er im Feld markiert
    kopieren: function (feld, status, okText) {
      (navigator.clipboard ? navigator.clipboard.writeText(feld.value) : Promise.reject())
        .then(function () { status(okText); },
              function () { feld.select(); status('Kopieren hat nicht geklappt. Der Link ist markiert, kopiere ihn mit Strg+C.'); });
    }
  };
})();
