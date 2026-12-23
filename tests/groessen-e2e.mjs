// Größen schätzen online (groessen.html): Ende-zu-Ende-Test mit echten Browser-Tabs.
// Startet Microsoft Edge headless und steuert ihn über das DevTools-Protokoll (Node 24, ohne Pakete).
// Aufruf: node tests/groessen-e2e.mjs <URL von groessen.html> [Name-Filter]
//   lokal:  node tests/groessen-e2e.mjs "file:///D:/%23Claude.Code.Projekte/Rikoschett/groessen.html"
//   live:   node tests/groessen-e2e.mjs "https://sertywin.github.io/rikoschett/groessen.html"
// Braucht Internet (PeerJS-Server). Endet mit Code 1, wenn ein Fall scheitert.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.argv[2], FILTER = process.argv[3] || '';
if (!BASE) { console.error('Aufruf: node tests/groessen-e2e.mjs <URL von groessen.html> [Filter]'); process.exit(2); }
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9500 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'groessen-e2e-'));
const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1280,900',
  '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: 'ignore' });
// Edge samt Unterprozessen beenden und das Profil (500–850 MB) wieder löschen: bei Erfolg, Fehlschlag,
// Absturz, Zeitlimit und Strg+C. Windows sperrt die Dateien, solange noch ein Edge-Prozess läuft.
function stopEdge() {
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    // Helferprozesse, die sich vom Hauptprozess gelöst haben, halten das Profil sonst noch gesperrt: alles beenden, was dieses Profil benutzt
    spawnSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | Where-Object { $_.CommandLine -like '*" + profile.split(/[\\/]/).pop() + "*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"], { stdio: 'ignore' });
  }
  proc.kill();
}
let cleaned = false;
function cleanup() {
  if (cleaned) return;
  cleaned = true;
  stopEdge();
  // Windows gibt die Dateien erst frei, wenn die Prozesse wirklich weg sind: bis zu 15 s lang immer wieder versuchen.
  // Atomics.wait wartet ohne await – das geht auch im exit-Handler.
  const wait = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  let err = null;
  for (let k = 0; k < 50; k++) { try { rmSync(profile, { recursive: true, force: true }); err = null; break; } catch (e) { err = e; wait(300); } }
  if (err) console.error(`Profil nicht gelöscht: ${profile} (${err.code || err.message})`);
}
// Reste früherer Läufe wegräumen (älter als 10 Minuten, damit ein gerade laufender zweiter Test nichts verliert)
for (const d of readdirSync(tmpdir())) {
  if (!/^(hakenschlag|lobby|groessen)-e2e-/.test(d) || join(tmpdir(), d) === profile) continue;
  try { if (Date.now() - statSync(join(tmpdir(), d)).mtimeMs > 600000) rmSync(join(tmpdir(), d), { recursive: true, force: true }); } catch (e) {}
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(sig, () => process.exit(130));
const killer = setTimeout(() => { console.log('ABBRUCH: Zeitlimit 6 Minuten'); process.exit(1); }, 360000);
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

// ---------- Schätzen, aufdecken, weiter (Task 2) ----------
const REVEALED = `!document.getElementById('revealUi').hidden`;
const LINES = `document.getElementById('lines').innerText`;
const lockAt = (t, f) => t.ev(`setK(cur.kTrue * ${f}); document.getElementById('lock').click(); 0`);

test('geheim', async () => {
  const { host, guest } = await pair();
  await guest.ev(`window.__rx = []; net.conn.on('data', d => __rx.push(JSON.stringify(d))); 0`);
  await lockAt(guest, 1.1);
  await sleep(1500);
  if (await guest.ev(`__rx.some(x => x.includes('"reveal"'))`)) throw new Error('Auflösung kam, bevor der Gastgeber festgelegt hat');
  if (await guest.ev(REVEALED)) throw new Error('Freund sieht die Auflösung zu früh');
  await lockAt(host, 0.8);
  await until(guest, REVEALED, 5000, '__rx');
  await host.close(); await guest.close();
});

test('gleiche Punkte', async () => {
  const { host, guest } = await pair();
  await guest.call('Emulation.setDeviceMetricsOverride', { width: 500, height: 900, deviceScaleFactor: 1, mobile: false });
  await host.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await guest.ev('startRound(); 0'); await host.ev('startRound(); 0'); // Bühne neu zuschneiden wie nach dem Laden
  await lockAt(host, 1.3); await lockAt(guest, 0.9);
  await until(host, REVEALED, 5000, 'cur.phase'); await until(guest, REVEALED, 5000, 'cur.phase');
  const th = await host.ev('JSON.stringify(totals)'), tg = await guest.ev('JSON.stringify(totals)');
  if (th !== tg) throw new Error(`Punkte verschieden: ${th} | ${tg}`);
  const lh = await host.ev(LINES), lg = await guest.ev(LINES);
  if (!lh.includes('Du') || !lh.includes('Dein Freund') || !lg.includes('Du') || !lg.includes('Dein Freund')) throw new Error('Namen fehlen: ' + lh + ' | ' + lg);
  await host.close(); await guest.close();
});

test('zusammen weiter', async () => {
  const { host, guest } = await pair();
  await lockAt(host, 1); await lockAt(guest, 1);
  await until(host, REVEALED, 5000, 'cur.phase'); await until(guest, REVEALED, 5000, 'cur.phase');
  await host.ev(`document.getElementById('next').click(); 0`);
  await sleep(1500);
  if (await host.ev('round') !== 0 || await guest.ev('round') !== 0) throw new Error('eine Seite ist allein weiter');
  if (!(await host.ev(STATUS + ` + document.getElementById('play').innerText`)).includes('Warte auf deinen Freund')) throw new Error('kein Hinweis „Warte auf deinen Freund…“');
  await guest.ev(`document.getElementById('next').click(); 0`);
  await until(host, 'round === 1 && cur.phase === "guess"', 5000, 'round'); await until(guest, 'round === 1 && cur.phase === "guess"', 5000, 'round');
  await host.close(); await guest.close();
});

test('ganzes Spiel', async () => {
  const { host, guest } = await pair();
  for (let r = 0; r < 8; r++) {
    await lockAt(host, 1 + r * 0.05); await lockAt(guest, 1.2);
    await until(host, REVEALED, 5000, 'round'); await until(guest, REVEALED, 5000, 'round');
    await host.ev(`document.getElementById('next').click(); 0`); await guest.ev(`document.getElementById('next').click(); 0`);
    if (r < 7) { await until(host, `round === ${r + 1} && cur.phase === 'guess'`, 5000, 'round'); await until(guest, `round === ${r + 1} && cur.phase === 'guess'`, 5000, 'round'); }
  }
  await until(host, `!document.getElementById('end').hidden`, 5000, 'round'); await until(guest, `!document.getElementById('end').hidden`, 5000, 'round');
  if (await host.ev('JSON.stringify(totals)') !== await guest.ev('JSON.stringify(totals)')) throw new Error('Summen verschieden');
  const fh = await host.ev(`document.getElementById('final').textContent`), fg = await guest.ev(`document.getElementById('final').textContent`);
  if (!/Du hast gewonnen|Dein Freund hat gewonnen|Unentschieden/.test(fh) || !/Du hast gewonnen|Dein Freund hat gewonnen|Unentschieden/.test(fg)) throw new Error(fh + ' | ' + fg);
  await host.close(); await guest.close();
});

// ---------- Ohne Netz unverändert ----------
test('allein und zu zweit am Tisch', async () => {
  const t = await tab();
  await t.go(BASE);
  await t.ev(`selectMode('1'); document.getElementById('go').click(); 0`);
  await t.ev(`document.getElementById('lock').click(); 0`);
  await until(t, `${REVEALED} && document.querySelectorAll('#lines li').length === 1`, 3000, 'cur.phase');
  await t.ev(`toStart(); selectMode('2'); document.getElementById('go').click(); 0`);
  await t.ev(`document.getElementById('lock').click(); 0`);
  if (await t.ev(REVEALED)) throw new Error('zu zweit nach dem ersten Festlegen schon aufgedeckt');
  await t.ev(`document.getElementById('bereit').click(); document.getElementById('lock').click(); 0`);   // dazwischen liegt das Übergabeblatt
  await until(t, `${REVEALED} && document.querySelectorAll('#lines li').length === 2`, 3000, 'cur.phase');
  await t.ev(`document.getElementById('next').click(); 0`);
  if (await t.ev('round') !== 1) throw new Error('Weiter geht zu zweit nicht');
  await t.close();
});

// ---------- Abschlussprüfung ----------
const key = async (t, k, code) => { for (const type of ['keyDown', 'keyUp']) await t.call('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: k === 'Enter' ? 13 : undefined, text: type === 'keyDown' ? (k === 'Enter' ? '\r' : k) : undefined }); };

test('Enter auf gewähltem Modus startet', async () => {
  const t = await tab();
  await t.go(BASE);
  await t.ev(`document.querySelector('input[name=mode][value="1"]').focus(); document.querySelector('input[name=mode][value="1"]').click(); 0`);
  await key(t, 'Enter', 'Enter');
  await until(t, `!document.getElementById('play').hidden && mode === 1`, 3000, `[document.activeElement.tagName, mode]`);
  await t.close();
});

test('Online im Hintergrund stört allein nicht', async () => {
  const host = await tab(), guest = await tab();
  await host.go(BASE);
  await host.ev(`selectMode('online'); document.getElementById('btnHost').click(); 0`);
  await until(host, `/^[A-Z0-9]{5}$/.test(document.getElementById('codeOut').textContent)`, 20000, STATUS);
  const code = await host.ev(`document.getElementById('codeOut').textContent`);
  await host.ev(`document.querySelector('input[name=mode][value="1"]').click(); document.getElementById('go').click(); 0`);
  await guest.go(url('join=' + code));
  await sleep(8000);
  await host.call('Page.bringToFront');
  if (await host.ev(`mode`) !== 1 || await host.ev(`net !== null`)) throw new Error('Online-Sitzung hat das Spiel allein übernommen: ' + await host.ev(`JSON.stringify({ mode, net: !!net })`));
  await host.close(); await guest.close();
});

test('Beitreten abbrechen', async () => {
  const t = await tab();
  await t.go(url('join=' + randomCode()));
  await until(t, `!document.getElementById('btnStop').hidden`, 5000, STATUS);
  await t.ev(`document.getElementById('btnStop').click(); 0`);
  await until(t, `net === null && document.getElementById('btnStop').hidden`, 3000, `[${STATUS}, String(net && net.role), document.getElementById('btnStop').hidden, document.getElementById('online').hidden, document.querySelector('input[name=mode]:checked').value]`);
  await sleep(3500); // keine Wiederholung mehr
  if (await t.ev('net !== null')) throw new Error('Beitritt läuft weiter');
  await t.close();
});

test('Ergebnis bleibt, wenn der Freund danach geht', async () => {
  const { host, guest } = await pair();
  for (let r = 0; r < 8; r++) {
    await lockAt(host, 1); await lockAt(guest, 1.1);
    await until(host, REVEALED, 5000, 'round'); await until(guest, REVEALED, 5000, 'round');
    await host.ev(`document.getElementById('next').click(); 0`); await guest.ev(`document.getElementById('next').click(); 0`);
    if (r < 7) await until(host, `round === ${r + 1} && cur.phase === 'guess'`, 5000, 'round');
  }
  await until(host, `!document.getElementById('end').hidden`, 5000, 'round');
  await guest.close();
  await host.call('Page.bringToFront');
  await sleep(3000);
  if (await host.ev(`document.getElementById('end').hidden`)) throw new Error('Ergebnis verschwunden');
  if (!(await host.ev(`document.getElementById('end').innerText`)).includes('Dein Freund hat das Spiel verlassen.')) throw new Error('kein Hinweis auf dem Ergebnis');
  await host.ev(`document.getElementById('again').click(); 0`);
  await until(host, `!document.getElementById('start').hidden && net === null`, 3000, 'net');
  await host.close();
});

// ---------- Nach dem Spiel: weiterspielen oder zurück zur Lobby ----------
async function playToEnd(host, guest) {
  for (let r = 0; r < 8; r++) {
    await lockAt(host, 1); await lockAt(guest, 1.1);
    await until(host, REVEALED, 5000, 'round'); await until(guest, REVEALED, 5000, 'round');
    await host.ev(`document.getElementById('next').click(); 0`); await guest.ev(`document.getElementById('next').click(); 0`);
    if (r < 7) { await until(host, `round === ${r + 1} && cur.phase === 'guess'`, 5000, 'round'); await until(guest, `round === ${r + 1} && cur.phase === 'guess'`, 5000, 'round'); }
  }
  await until(host, `!document.getElementById('end').hidden`, 5000, 'round'); await until(guest, `!document.getElementById('end').hidden`, 5000, 'round');
}
const IN_LOBBY = `location.pathname.endsWith('/index.html') && typeof lobby !== 'undefined' && lobby && lobby.connected && document.querySelector('.invite').dataset.view === 'vote'`;

test('Zur Lobby nur online', async () => {
  const t = await tab();
  await t.go(BASE);
  await t.ev(`selectMode('1'); document.getElementById('go').click(); 0`);
  await t.ev(`round = ROUNDS - 1; cur.phase = 'guess'; document.getElementById('lock').click(); document.getElementById('next').click(); 0`);
  await until(t, `!document.getElementById('end').hidden`, 3000, 'round');
  if (await t.ev(`!!document.getElementById('toLobby').offsetParent`)) throw new Error('„Zur Lobby“ ohne Online-Spiel sichtbar');
  await t.close();
});

test('Zur Lobby am Ende bringt beide in die Lobby', async () => {
  const { host, guest } = await pair();
  await playToEnd(host, guest);
  if (!(await guest.ev(`!!document.getElementById('toLobby').offsetParent`))) throw new Error('kein „Zur Lobby“ am Ende');
  await guest.ev(`document.getElementById('toLobby').click(); 0`);
  await until(guest, IN_LOBBY, 40000, `[location.pathname, typeof lobby !== 'undefined' && lobby && lobby.role]`);
  await host.call('Page.bringToFront');
  await until(host, IN_LOBBY, 10000, `[location.pathname, typeof lobby !== 'undefined' && lobby && lobby.role]`);
  if (await host.ev('lobby.role') !== 'host' || await guest.ev('lobby.role') !== 'guest') throw new Error('Rollen in der Lobby vertauscht');
  await host.close(); await guest.close();
});

test('Nochmal geht weiter wie bisher', async () => {
  const { host, guest } = await pair();
  await playToEnd(host, guest);
  await host.ev(`document.getElementById('again').click(); 0`); await guest.ev(`document.getElementById('again').click(); 0`);
  await until(host, PLAYING + ` && round === 0`, 8000, 'round'); await until(guest, PLAYING + ` && round === 0`, 8000, 'round');
  await host.close(); await guest.close();
});

test('Lobby-Wunsch kommt auch nach Nochmal an', async () => {
  const { host, guest } = await pair();
  await host.ev(`onHostData(net.guests.get(1), { t: 'lobby' }); 0`); // mitten im Spiel, z. B. nach einem Neustart
  await until(host, `location.pathname.endsWith('/index.html') && typeof lobby !== 'undefined' && lobby && lobby.role === 'host'`, 15000, 'location.pathname');
  await host.close(); await guest.close();
});

// ---------- Mehr als zwei (aus der Lobby mit ?n=) ----------
async function trio() {
  const code = randomCode(), host = await tab(), a = await tab(), b = await tab();
  await host.go(url('host=' + code + '&n=3')); await sleep(1500);
  await a.go(url('join=' + code)); await b.go(url('join=' + code));
  for (const t of [b, a, host]) { await t.call('Page.bringToFront'); await until(t, PLAYING, 30000, STATUS); }
  return { host, a, b, all: [host, a, b] };
}

test('drei schätzen zusammen', async () => {
  const { host, a, b, all } = await trio();
  const tasks = new Set(); for (const t of all) tasks.add(await t.ev(`document.getElementById('task').textContent`));
  if (tasks.size !== 1) throw new Error('verschiedene Aufgaben');
  await lockAt(host, 1.1); await lockAt(a, 0.9);
  await sleep(1000);
  for (const t of all) if (await t.ev(REVEALED)) throw new Error('aufgedeckt, bevor alle festgelegt haben');
  if (!(await a.ev(`document.getElementById('turn').textContent`)).includes('Warte auf die anderen')) throw new Error('Warte-Hinweis fehlt');
  await lockAt(b, 1.3);
  for (const t of all) await until(t, REVEALED + ` && document.querySelectorAll('#lines li').length === 3`, 5000, LINES);
  const tot = new Set(); for (const t of all) tot.add(await t.ev('JSON.stringify(totals)'));
  if (tot.size !== 1) throw new Error('Punkte verschieden: ' + [...tot]);
  if (!(await b.ev(LINES)).includes('Du')) throw new Error('eigene Zeile fehlt');
  // weiter erst, wenn alle wollen
  await host.ev(`document.getElementById('next').click(); 0`); await a.ev(`document.getElementById('next').click(); 0`);
  await sleep(1200);
  for (const t of all) if (await t.ev('round') !== 0) throw new Error('weiter, obwohl einer noch nicht wollte');
  await b.ev(`document.getElementById('next').click(); 0`);
  for (const t of all) await until(t, `round === 1 && cur.phase === 'guess'`, 5000, 'round');
  for (const t of all) await t.close();
});

test('drei bis zum Ende', async () => {
  const { all } = await trio();
  for (let r = 0; r < 8; r++) {
    for (const [i, t] of all.entries()) await lockAt(t, 1 + i * 0.1);
    for (const t of all) await until(t, REVEALED, 5000, 'round');
    for (const t of all) await t.ev(`document.getElementById('next').click(); 0`);
    if (r < 7) for (const t of all) await until(t, `round === ${r + 1} && cur.phase === 'guess'`, 5000, 'round');
  }
  for (const t of all) await until(t, `!document.getElementById('end').hidden`, 5000, 'round');
  for (const t of all) {
    const cols = await t.ev(`document.querySelectorAll('#sumHead th.num').length`);
    if (cols !== 4) throw new Error('Spalten im Ergebnis: ' + cols); // Richtig + drei Spieler
  }
  const f = await all[0].ev(`document.getElementById('final').textContent`);
  if (!/Du hast gewonnen|gewinnt|Unentschieden/.test(f)) throw new Error(f);
  if (!(await all[2].ev(`document.getElementById('final').textContent`)).length) throw new Error('kein Ergebnis beim Dritten');
  for (const t of all) await t.close();
});

test('Gastgeber wartet auf alle, kann aber früher starten', async () => {
  const code = randomCode(), host = await tab(), a = await tab();
  await host.go(url('host=' + code + '&n=3')); await sleep(1500);
  await a.go(url('join=' + code));
  await host.call('Page.bringToFront');
  await until(host, `!document.getElementById('btnGoNow').hidden && ${STATUS}.includes('2 von 3')`, 30000, STATUS);
  if (await host.ev(PLAYING)) throw new Error('ohne den Dritten schon gestartet');
  await host.ev(`document.getElementById('btnGoNow').click(); 0`);
  await until(host, PLAYING, 5000, STATUS); await until(a, PLAYING, 8000, STATUS);
  if (await host.ev('totals.length') !== 2) throw new Error('Spieler: ' + await host.ev('totals.length'));
  await host.close(); await a.close();
});

test('Einer geht, die anderen spielen weiter', async () => {
  const { host, a, b } = await trio();
  await b.close();
  await host.call('Page.bringToFront');
  await sleep(1500);
  if (!(await host.ev(PLAYING))) throw new Error('Spiel beim Gastgeber beendet');
  await lockAt(host, 1); await lockAt(a, 1.2);
  await until(host, REVEALED + ` && document.querySelectorAll('#lines li').length === 2`, 8000, LINES);
  await until(a, REVEALED + ` && document.querySelectorAll('#lines li').length === 2`, 5000, LINES);
  await host.close(); await a.close();
});

test('Zur Lobby nimmt alle mit', async () => {
  const { all } = await trio();
  await all[1].ev(`toLobby(); 0`); // ein Freund wählt die Lobby: der Gastgeber gibt es an alle weiter
  for (const t of all) { await t.call('Page.bringToFront'); await until(t, `location.pathname.endsWith('/index.html')`, 15000, 'location.pathname'); }
  await all[0].call('Page.bringToFront');
  await until(all[0], `typeof lobby !== 'undefined' && lobby && lobby.role === 'host' && lobby.players.length === 3`, 40000, `lobby && lobby.players`);
  for (const t of all) await t.close();
});

test('unpassender Start meldet sich statt zu hängen', async () => {
  const code = randomCode(), host = await tab(), guest = await tab();
  await host.go(url('host=' + code));
  await sleep(1500);
  await host.ev(`beginHost = () => { net.started = true; netSend({ t: 'start', deck: [['Gibt es nicht', 'Auch nicht']], params: [{ pr: 0.8, sf: 1.4 }], n: 2, you: 1 }); }; 0`);
  await guest.go(url('join=' + code));
  await until(guest, `!document.getElementById('start').hidden && ${STATUS}.includes('neu')`, 20000, STATUS);
  await until(host, `${STATUS}.includes('Dein Freund hat das Spiel verlassen.')`, 5000, STATUS);
  await host.close(); await guest.close();
});

// ---------- Lauf ----------
let failed = 0;
try {
  for (const c of cases.filter(c => c.name.includes(FILTER))) {
    const t0 = Date.now();
    try { await c.fn(); console.log(`ok    ${c.name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
    catch (e) { failed++; console.log(`FEHL  ${c.name}: ${e.message}`); }
  }
} finally { clearTimeout(killer); cleanup(); }
console.log(failed ? `${failed} Fall/Fälle fehlgeschlagen` : 'alle Fälle ok');
process.exit(failed ? 1 : 0);
