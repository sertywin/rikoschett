// Hell/Dunkel für alle Spiele der Sammlung: gemeinsame Wahl in localStorage 'spiele-theme', sonst die Systemeinstellung.
// Im <head> laden: setzt data-theme auf <html>, bevor etwas gezeichnet wird, damit nichts aufblitzt.
// Muss eine Seite beim Wechsel mehr tun (Farben neu lesen, neu zeichnen), ersetzt sie Thema.anwenden;
// die Ersatzfunktion setzt data-theme selbst. Wechsel aus anderen Tabs und vom System laufen über Thema.anwenden.
(function () {
  var KEY = 'spiele-theme', root = document.documentElement;
  var dq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function gespeichert() {
    try { var t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; }
  }
  function bevorzugt() { return gespeichert() || (dq && dq.matches ? 'dark' : 'light'); }
  function aktuell() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

  // Wechsel durch den Menschen: alte und neue Farben überblenden, statt schlagartig umzuspringen (nur wo der Browser es kann,
  // nur im Hauptfenster, nicht bei „Bewegung reduzieren“); sonst gilt der neue Zustand sofort
  function wechseln(t) {
    var ruhig = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || ruhig || document.hidden || window !== window.top) { Thema.anwenden(t); return; }
    try { document.startViewTransition(function () { Thema.anwenden(t); }); } catch (e) { Thema.anwenden(t); }
  }
  var Thema = window.Thema = {
    gespeichert: gespeichert, bevorzugt: bevorzugt, aktuell: aktuell,
    anwenden: function (t) { root.setAttribute('data-theme', t); },
    // Wahl aus den Einstellungen: 'light' | 'dark' speichern, null = Automatisch (Systemeinstellung, nichts gespeichert)
    setzen: function (t) {
      try { if (t === 'light' || t === 'dark') localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) {}
      var z = bevorzugt();
      if (z !== aktuell()) wechseln(z);
    },
    umschalten: function () {
      var t = aktuell() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, t); } catch (e) {}
      wechseln(t);
    },
    // Nur noch für die Musterseiten in tests/: in den Spielen und auf der Startseite gibt es keinen Knopf, umgestellt wird in
    // den Einstellungen der Startseite. Kleiner Knopf oben rechts (Klasse theme-toggle, das Aussehen bestimmt die Seite): Mond = Dunkel einschalten,
    // Sonne = Hell einschalten. Folgt data-theme, also auch Wechseln aus anderen Tabs. Erst aufrufen, wenn <body> da ist.
    knopf: function () {
      var svg = function (d) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
      };
      var MOND = svg('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>');
      var SONNE = svg('<circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v2.5M12 20v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M1.5 12H4M20 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/>');
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'theme-toggle';
      var sync = function () {
        var dunkel = aktuell() === 'dark', label = dunkel ? 'Hellmodus einschalten' : 'Dunkelmodus einschalten';
        b.innerHTML = dunkel ? SONNE : MOND; b.setAttribute('aria-label', label); b.title = label;
      };
      // blur: sonst löst die Leertaste im Spiel den Knopf noch einmal aus
      b.addEventListener('click', function () { Thema.umschalten(); b.blur(); });
      new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      document.body.appendChild(b); sync();
      return b;
    }
  };

  // Die Schrift gleich mit anfordern: der Browser merkt sonst erst beim ersten Text, dass er sie braucht, und der Text springt
  // spät um. Apple-Geräte haben ihre eigene Schrift und laden sie nicht; als Datei geöffnet geht es ohne.
  var hier = document.currentScript;
  if (hier && /^https?:$/.test(location.protocol) && !/Mac|iPhone|iPad|iPod/.test(navigator.platform)) {
    var l = document.createElement('link');
    l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = 'anonymous';
    l.href = new URL('schriften/inter-latin-wght-normal.woff2', hier.src).href;
    document.head.appendChild(l);
  }

  root.setAttribute('data-theme', bevorzugt());
  function folgen() { var t = bevorzugt(); if (t !== aktuell()) Thema.anwenden(t); }
  addEventListener('storage', function (e) { if (e.key === KEY) folgen(); });
  addEventListener('pageshow', folgen);
  if (dq && dq.addEventListener) dq.addEventListener('change', folgen);
})();
