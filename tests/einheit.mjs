// Einheitstests ohne Fenster: öffnet eine Testseite (run.html / seite.html?t=…) in Edge headless
// und wartet auf „ALLE TESTS GRÜN“ oder „FEHLGESCHLAGEN“.
// Aufruf: node tests/einheit.mjs <URL> [<URL> …]   z. B. http://localhost:8780/rikoschett/tests/seite.html?t=lobby
// Endet mit Code 1, wenn eine Seite nicht grün ist.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URLS = process.argv.slice(2);
if (!URLS.length) { console.error('Aufruf: node tests/einheit.mjs <URL> [<URL> …]'); process.exit(2); }
// Browser: Edge unter Windows, sonst über EDGE einen Chrome/Chromium angeben (z. B. EDGE=/usr/bin/google-chrome auf GitHub)
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const profile = mkdtempSync(join(tmpdir(), 'einheit-'));
let port, proc;
// --no-sandbox nur außerhalb von Windows: auf den Linux-Rechnern von GitHub startet Chrome sonst nicht
function starte() {
  port = 9100 + Math.floor(Math.random() * 300);
  proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--window-size=1280,900', ...(process.platform === 'win32' ? [] : ['--no-sandbox']),
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
}
starte();
const sleep = ms => new Promise(r => setTimeout(r, ms));
function cleanup() {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
  proc.kill();
  for (let k = 0; k < 20; k++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch (e) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300); } }
}
process.on('exit', cleanup);

// Debug-Schnittstelle des Browsers: auf langsamen Rechnern (GitHub) braucht Chrome manchmal länger als 15 s. Bis zu 60 s
// warten; kommt nach 20 s nichts, Chrome einmal auf einem neuen Port neu starten (der alte Port war evtl. belegt).
async function tab() {
  let neu = false;
  for (let i = 0; i < 120; i++) {
    try {
      const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
      if (t && t.webSocketDebuggerUrl) return t;
    } catch (e) {}
    if (i === 40 && !neu) { neu = true; try { proc.kill(); } catch (e) {} starte(); }
    await sleep(500);
  }
  throw new Error('Browser antwortet nicht (Debug-Port ' + port + ')');
}
async function lauf(u) {
  const t = await tab();
  const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  await new Promise(r => ws.onopen = r);
  const call = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await call('Network.enable'); await call('Network.setCacheDisabled', { cacheDisabled: true });
  await call('Emulation.setFocusEmulationEnabled', { enabled: true });   // sonst gilt :focus-visible ohne sichtbares Fenster nie
  await call('Page.navigate', { url: u });
  const end = Date.now() + 180000; let text = '';
  while (Date.now() < end) {
    await sleep(500);
    const m = await call('Runtime.evaluate', { expression: "document.getElementById('out') ? document.getElementById('out').textContent : ''", returnByValue: true });
    text = (m.result && m.result.result && m.result.result.value) || '';
    if (/ALLE TESTS GRÜN|FEHLGESCHLAGEN|FEHLER:/.test(text)) break;
  }
  ws.close();
  return text;
}
let bad = 0;
for (const u of URLS) {
  const text = await lauf(u);
  const gruen = /ALLE TESTS GRÜN/.test(text);
  if (!gruen) bad++;
  console.log(`=== ${u}`);
  console.log(gruen ? text.split('\n').filter(z => z.startsWith('ok')).length + ' Tests – ALLE TESTS GRÜN' : (text.trim() || 'keine Ausgabe (Zeitlimit)'));
}
process.exit(bad ? 1 : 0);
