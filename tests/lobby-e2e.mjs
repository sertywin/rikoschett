// Lobby mit Abstimmung (spiele.html): Ende-zu-Ende-Test mit echten Browser-Tabs.
// Startet Microsoft Edge headless und steuert ihn über das DevTools-Protokoll (Node 24, ohne Pakete).
// Aufruf: node tests/lobby-e2e.mjs <URL von spiele.html> [Name-Filter]
//   lokal:  node tests/lobby-e2e.mjs "file:///D:/%23Claude.Code.Projekte/Rikoschett/spiele.html"
//   live:   node tests/lobby-e2e.mjs "https://sertywin.github.io/rikoschett/spiele.html"
// Braucht Internet (PeerJS-Server). Endet mit Code 1, wenn ein Fall scheitert.
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.argv[2], FILTER = process.argv[3] || '';
if (!BASE) { console.error('Aufruf: node tests/lobby-e2e.mjs <URL von spiele.html> [Filter]'); process.exit(2); }
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9500 + Math.floor(Math.random() * 400);
const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1280,900',
  '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${join(tmpdir(), 'lobby-e2e-' + port)}`, 'about:blank'],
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
const VIEW = `document.querySelector('.invite').dataset.view`;
const STATUS = `document.getElementById('lobbyStatus').textContent`;
const CONNECTED = `typeof lobby !== 'undefined' && lobby && lobby.connected && document.body.classList.contains('lobby-on')`;

// Zwei verbundene Tabs: Gastgeber erstellt, Freund kommt per Link
async function pair() {
  const host = await tab(), guest = await tab();
  await host.go(BASE);
  await host.ev('openLobby()');
  await until(host, `lobby && lobby.code && ${VIEW} === 'wait'`, 20000, STATUS);
  const code = await host.ev('lobby.code');
  await guest.go(url('lobby=' + code));
  await until(guest, CONNECTED, 30000, STATUS);
  await until(host, CONNECTED, 10000, STATUS);
  return { host, guest, code };
}

// ---------- Fälle ----------
const cases = [];
const test = (name, fn) => cases.push({ name, fn });

test('verbindet per Link', async () => {
  const { host, guest } = await pair();
  if (await host.ev(VIEW) !== 'vote' || await guest.ev(VIEW) !== 'vote') throw new Error('Ansicht nach dem Verbinden ist nicht „vote“');
  await host.close(); await guest.close();
});

test('Link vor dem Gastgeber', async () => {
  const code = randomCode(), host = await tab(), guest = await tab();
  await guest.go(url('lobby=' + code));
  await sleep(6000);
  await host.go(BASE);
  await host.ev(`openLobby(${JSON.stringify(code)})`);
  await until(guest, CONNECTED, 20000, STATUS);
  await until(host, CONNECTED, 10000, STATUS);
  await host.close(); await guest.close();
});

test('voll', async () => {
  const { host, guest, code } = await pair();
  const third = await tab();
  await third.go(url('lobby=' + code));
  await until(third, `${STATUS}.includes('Lobby ist voll') && lobby === null`, 20000, STATUS);
  if (!(await host.ev(CONNECTED)) || !(await guest.ev(CONNECTED))) throw new Error('der Dritte hat die Lobby gestört');
  await third.close(); await host.close(); await guest.close();
});

test('Abbruch', async () => {
  const { host, guest } = await pair();
  await guest.close();
  await host.call('Page.bringToFront');
  await until(host, `${STATUS}.includes('Dein Freund hat die Lobby verlassen') && ${VIEW} === 'start'`, 5000, STATUS);
  await host.close();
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
