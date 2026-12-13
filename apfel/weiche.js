// Weiche zwischen den beiden Aussehen: Ohne Demo zeigt jede Seite den Rummel (die Seiten wie bisher), mit Demo
// die Apfel-Fassung (iOS-Look, Datei mit „-apfel“ im Namen). Demo heißt: ?demo in der Adresse oder die im Tab
// gemerkte Wahl (sessionStorage 'spiele-demo', wie profil.js sie führt). Ein ?demo gilt danach im ganzen Tab.
// Als erstes Skript im <head> laden, damit beim Umleiten nichts aufblitzt. Adresse (Code, Lobby …) und # bleiben.
//
//   Weiche.pruefen()  – nach dem Umschalten der Demo neu entscheiden (z. B. der Demo-Knopf im Startmenü)
(function () {
  var APFEL = {
    'spiele.html': 'spiele-apfel.html', 'index.html': 'rikoschett-apfel.html', '': 'rikoschett-apfel.html',
    'groessen.html': 'groessen-apfel.html', 'hakenschlag.html': 'hakenschlag-apfel.html',
    'querschlaeger.html': 'querschlaeger-apfel.html', 'rauswurf.html': 'rauswurf-apfel.html'
  };
  var RUMMEL = {};
  for (var k in APFEL) if (k) RUMMEL[APFEL[k]] = k;

  function flagge() { try { return sessionStorage.getItem('spiele-demo'); } catch (e) { return null; } }
  function merken(v) { try { sessionStorage.setItem('spiele-demo', v); } catch (e) {} }

  function pruefen() {
    var datei = location.pathname.split('/').pop();
    var imLink = new URLSearchParams(location.search).has('demo');
    if (imLink) merken('1');
    var f = flagge(), ziel = null;
    if (RUMMEL[datei]) {
      // Apfel-Fassung: bleibt, außer die Demo wurde im Tab ausgeschaltet; direkt geöffnet schaltet sie die Demo ein
      if (f === '0' && !imLink) ziel = RUMMEL[datei];
      else if (f === null) merken('1');
    } else if (datei in APFEL && (imLink || f === '1')) {
      ziel = APFEL[datei];
    }
    if (ziel) location.replace(ziel + location.search + location.hash);
    return ziel;
  }

  window.Weiche = { pruefen: pruefen };
  pruefen();
})();
