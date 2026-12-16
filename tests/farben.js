// Farb-Hilfen für die Farbtests: WCAG-Kontrast und Farbabstand (CIE76, Lab, D65).
function hexListe(h) {
  h = String(h).trim().replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
}
function linear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function luminanz(hex) {
  const [r, g, b] = hexListe(hex).map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function kontrast(a, b) {
  const x = luminanz(a), y = luminanz(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function lab(hex) {
  const [r, g, b] = hexListe(hex).map(linear);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 1.0;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  const fx = f(X), fy = f(Y), fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function abstand(a, b) {
  const p = lab(a), q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
// Jede Testdatei beginnt damit: die Schlüssel aus dem Bauplan leeren (gleiche Herkunft wie der iframe).
function speicherLeeren() {
  for (const k of ['spiele-profil', 'spiele-zuletzt', 'spiele-abend-geraet']) localStorage.removeItem(k);
  for (const k of ['spiele-demo', 'spiele-sitz', 'spiele-abend', 'spiele-ergebnisse']) sessionStorage.removeItem(k);
}
