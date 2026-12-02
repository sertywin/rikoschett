// Größen schätzen online (groessen.html): Ende-zu-Ende-Test mit echten Browser-Tabs.
// Startet Microsoft Edge headless und steuert ihn über das DevTools-Protokoll (Node 24, ohne Pakete).
// Aufruf: node tests/groessen-e2e.mjs <URL von groessen.html> [Name-Filter]
//   lokal:  node tests/groessen-e2e.mjs "file:///D:/%23Claude.Code.Projekte/Rikoschett/groessen.html"
//   live:   node tests/groessen-e2e.mjs "https://sertywin.github.io/rikoschett/groessen.html"
// Braucht Internet (PeerJS-Server). Endet mit Code 1, wenn ein Fall scheitert.
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.argv[2], FILTER = process.argv[3] || '';
if (!BASE) { console.error('Aufruf: node tests/groessen-e2e.mjs <URL von groessen.html> [Filter]'); process.exit(2); }
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9500 + Math.floor(Math.random() * 400);
const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1280,900',
  '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${join(tmpdir(), 'groessen-e2e-' + port)}`, 'about:blank'],
  { stdio: 'ignore' });
const killer = setTimeout(() => { console.log('ABBRUCH: Zeitlimit 6 Minuten'); proc.kill(); process.exit(1); }, 360000);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = q => BASE + (BASE.includes('?') ? '&' : '?') + q;

// ---------- Tabs ----------
async function tab() {
  let t;
  for (let i = 0; i < 60 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(250); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const pend = new Map(); const errors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0]);
    if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  };
  await new Promise(r => ws.onopen = r);
  const call = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await call('Runtime.enable');
  const ev = async x => {
    const m = await call('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
    if (m.error || !m.result) throw new Error('CDP: ' + (m.error ? m.error.message : 'keine Antwort'));
    if (m.result.exceptionDetails) throw new Error('Im Browser: ' + (m.result.exceptionDetails.exception?.description || m.result.exceptionDetails.text).split('\n')[0]);
    return m.result.result.value;
  };
  const go = async u => { await call('Page.bringToFront'); await call('Page.navigate', { url: u }); await sleep(1500); };
  const close = () => call('Page.close').catch(() => {});
  return { call, ev, go, close, errors, id: t.id };
}
// Wartet, bis der Ausdruck im Tab wahr ist (höchstens ms), sonst Fehler mit dem letzten Wert von `show`
async function until(t, expr, ms, show = expr) {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) {
    try { if (await t.ev(`!!(${expr})`)) return; } catch (e) { last = e.message; }
    await sleep(250);
  }
  try { last = await t.ev(show); } catch (e) { last = e.message; }
  throw new Error(`nicht erfüllt nach ${ms / 1000} s: ${expr} — zuletzt: ${JSON.stringify(last)}`);
}
const randomCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const PLAYING = `typeof mode !== 'undefined' && mode === 'online' && net && net.connected && !document.getElementById('play').hidden`;
const STATUS = `document.getElementById('netStatus').textContent`;

// Gastgeber per ?host=, Freund per ?join= (wie aus der Lobby)
async function pair(guestFirst = false) {
  const code = randomCode(), host = await tab(), guest = await tab();
  if (guestFirst) { await guest.go(url('join=' + code)); await sleep(6000); await host.go(url('host=' + code)); }
  else { await host.go(url('host=' + code)); await sleep(1500); await guest.go(url('join=' + code)); }
  await until(guest, PLAYING, 30000, STATUS);
  await until(host, PLAYING, 10000, STATUS);
  return { host, guest };
}

// ---------- Fälle ----------
const cases = [];
const test = (name, fn) => cases.push({ name, fn });

test('per Link verbunden', async () => {
  const { host, guest } = await pair();
  const a = await host.ev(`document.getElementById('task').textContent`), b = await guest.ev(`document.getElementById('task').textContent`);
  if (!a || a !== b) throw new Error(`verschiedene Aufgaben: ${a} | ${b}`);
  await host.close(); await guest.close();
});

test('Freund vor dem Gastgeber', async () => {
  const { host, guest } = await pair(true);
  await host.close(); await guest.close();
});

test('Abbruch', async () => {
  const { host, guest } = await pair();
  await guest.close();
  await host.call('Page.bringToFront');
  await until(host, `!document.getElementById('start').hidden && ${STATUS}.includes('Dein Freund hat das Spiel verlassen.')`, 5000, STATUS);
  await host.close();
});

test('im Spiel erstellen', async () => {
  const t = await tab();
  await t.go(BASE);
  for (const type of ['keyDown', 'keyUp']) await t.call('Input.dispatchKeyEvent', { type, key: '3', code: 'Digit3', text: type === 'keyDown' ? '3' : undefined });
  await until(t, `document.querySelector('input[name=mode][value=online]').checked && !document.getElementById('online').hidden`, 3000, `document.querySelector('input[name=mode]:checked').value`);
  await t.ev(`document.getElementById('btnHost').click(); 0`);
  await until(t, `/^[A-Z0-9]{5}$/.test(document.getElementById('codeOut').textContent) && document.getElementById('link').value.includes('groessen.html?join=')`, 20000, STATUS);
  await t.close();
});

// ---------- Lauf ----------
let failed = 0;
try {
  for (const c of cases.filter(c => c.name.includes(FILTER))) {
    const t0 = Date.now();
    try { await c.fn(); console.log(`ok    ${c.name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
    catch (e) { failed++; console.log(`FEHL  ${c.name}: ${e.message}`); }
  }
} finally { clearTimeout(killer); proc.kill(); }
console.log(failed ? `${failed} Fall/Fälle fehlgeschlagen` : 'alle Fälle ok');
process.exit(failed ? 1 : 0);
