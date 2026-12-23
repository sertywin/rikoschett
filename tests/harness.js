// Mini-Testrahmen: lädt das Spiel in einen iframe und treibt es per update(1/60) an.
// Kein requestAnimationFrame – so laufen die Tests auch, wenn der Tab im Hintergrund pausiert.
const tests = [];
let frame = null;
const test = (name, fn) => tests.push({ name, fn });
const G = code => frame.contentWindow.eval(code);          // globales eval: sieht let/const des Spiels
// Die ganze Schleife läuft in EINEM eval (nicht eines pro Bild)
const sim = seconds => G(`for (let k = 0, n = Math.round(${seconds} * 60); k < n; k++) { time += 1 / 60; update(1 / 60); }`);
const eq = (a, b, msg = '') => {
  if (a !== b && JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} erwartet ${JSON.stringify(b)}, erhalten ${JSON.stringify(a)}`);
};
const ok = (cond, msg = 'Bedingung verletzt') => { if (!cond) throw new Error(msg); };

async function runAll(src, out) {
  frame = document.createElement('iframe');
  frame.style.cssText = 'width:1280px;height:720px;border:0;position:absolute;left:-9999px';
  document.body.appendChild(frame);
  await new Promise(res => { frame.onload = res; frame.src = src; });
  const fails = [];
  let pass = 0;
  for (const t of tests) {
    try { await t.fn(); pass++; out(`ok   ${t.name}`); }
    catch (e) { fails.push(t.name); out(`FAIL ${t.name}: ${e.message}`); }
  }
  out('');
  if (fails.length) { out(`${fails.length} FEHLGESCHLAGEN, ${pass} bestanden:`); fails.forEach(n => out(' - ' + n)); }
  else out('ALLE TESTS GRÜN');
}
