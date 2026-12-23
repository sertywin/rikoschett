// Lobby mit Abstimmung (Startmenü, index.html): Ende-zu-Ende-Test mit echten Browser-Tabs.
// Startet Microsoft Edge headless und steuert ihn über das DevTools-Protokoll (Node 24, ohne Pakete).
// Aufruf: node tests/lobby-e2e.mjs <URL des Startmenüs> [Name-Filter]
//   lokal:  node tests/lobby-e2e.mjs "file:///D:/%23Claude.Code.Projekte/Rikoschett/index.html"
//   live:   node tests/lobby-e2e.mjs "https://sertywin.github.io/rikoschett/"
// Die Profil- und Abend-Fälle brauchen je Spieler eine eigene Herkunft: beim Aufruf mit file:// startet dafür ein eigener
// kleiner Server; bei der Live-Seite scheitern sie mit einem Hinweis.
// Braucht Internet (PeerJS-Server). Endet mit Code 1, wenn ein Fall scheitert.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.argv[2], FILTER = process.argv[3] || '';
if (!BASE) { console.error('Aufruf: node tests/lobby-e2e.mjs <URL des Startmenüs> [Filter]'); process.exit(2); }
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9500 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'lobby-e2e-'));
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
const killer = setTimeout(() => { console.log('ABBRUCH: Zeitlimit 15 Minuten'); process.exit(1); }, 900000);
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
  const more = [];
  for (let k = 0; k < 2; k++) { const t = await tab(); more.push(t); await t.go(url('lobby=' + code)); await until(t, CONNECTED, 30000, STATUS); }
  const fifth = await tab();
  await fifth.go(url('lobby=' + code));
  await until(fifth, `${STATUS}.includes('Lobby ist voll') && lobby === null`, 20000, STATUS);
  if (!(await host.ev(CONNECTED)) || !(await guest.ev(CONNECTED))) throw new Error('der Fünfte hat die Lobby gestört');
  if (await host.ev('lobby.players.length') !== 4) throw new Error('nicht vier in der Lobby: ' + await host.ev('lobby.players.length'));
  for (const t of [fifth, ...more, host, guest]) await t.close();
});

test('Abbruch', async () => {
  const { host, guest } = await pair();
  await guest.close();
  await host.call('Page.bringToFront');
  await until(host, `${STATUS}.includes('Dein Freund hat die Lobby verlassen') && ${VIEW} === 'wait' && lobby && !lobby.connected`, 5000, STATUS);
  await host.close();
});

// ---------- Abstimmung (Task 2) ----------
const VOTE = role => `lobby && lobby.votes.${role === 'guest' ? 'g1' : role}`; // der erste Freund heißt g1
// Taste wie ein Mensch drücken (echte Tastatur-Ereignisse über CDP)
async function press(t, key) {
  await t.call('Page.bringToFront');
  for (const type of ['keyDown', 'keyUp']) await t.call('Input.dispatchKeyEvent', { type, key, text: type === 'keyDown' ? key : undefined, code: 'Key' + key.toUpperCase() });
}

test('Klick stimmt ab', async () => {
  const { host, guest } = await pair();
  const before = await host.ev('location.pathname');
  await host.ev(`document.querySelector('a.sheet.formklau').click()`);
  await sleep(800);
  if (await host.ev('location.pathname') !== before) throw new Error('Klick hat die Seite gewechselt');
  if (await host.ev(VOTE('host')) !== 'formklau') throw new Error('Stimme nicht gesetzt: ' + await host.ev(VOTE('host')));
  await host.close(); await guest.close();
});

test('Taste stimmt ab', async () => {
  const { host, guest } = await pair();
  await press(guest, 'r');
  await until(guest, `${VOTE('guest')} === 'rikoschett'`, 3000, VOTE('guest'));
  await until(host, `${VOTE('guest')} === 'rikoschett'`, 5000, VOTE('guest'));
  await host.close(); await guest.close();
});

test('Umstimmen gesperrt', async () => {
  const { host, guest } = await pair();
  await host.ev(`castVote('formklau')`);
  await until(guest, `lobby.otherVoted === true`, 5000, 'lobby.otherVoted');
  await guest.ev(`castVote('rikoschett')`);
  await until(guest, `lobby.locked === true`, 5000, 'lobby.locked');
  await guest.ev(`castVote('formklau')`);
  await sleep(1000);
  if (await guest.ev(VOTE('guest')) !== 'rikoschett') throw new Error('Freund konnte umstimmen');
  if (await host.ev(VOTE('guest')) !== 'rikoschett') throw new Error('Gastgeber hat die Umstimmung übernommen');
  await host.close(); await guest.close();
});

test('Größen wählbar', async () => {
  const { host, guest } = await pair();
  await host.ev(`document.querySelector('a.sheet.groessen').click()`);
  await sleep(500);
  if (await host.ev(VOTE('host')) !== 'groessen') throw new Error('Größen schätzen ließ sich nicht wählen: ' + await host.ev(VOTE('host')));
  await host.close(); await guest.close();
});

test('Lobby startet Größen', async () => {
  const { host, guest } = await pair();
  await host.ev(`castVote('groessen')`);
  await until(guest, `lobby.otherVoted === true`, 5000, 'lobby.otherVoted');
  await guest.ev(`castVote('groessen')`);
  await host.call('Page.bringToFront');
  const IN = `location.pathname.endsWith('/groessen.html') && typeof mode !== 'undefined' && mode === 'online' && net && net.connected`;
  await until(host, IN, 25000, 'location.pathname'); await until(guest, IN, 25000, 'location.pathname');
  if (await host.ev(`document.getElementById('task').textContent`) !== await guest.ev(`document.getElementById('task').textContent`)) throw new Error('verschiedene Aufgaben');
  await host.close(); await guest.close();
});

// ---------- Ergebnis und Start (Task 3) ----------
test('decideResult gleich', async () => {
  const t = await tab();
  await t.go(BASE);
  const r = await t.ev(`decideResult(['formklau', 'formklau'], () => 0.9)`);
  if (JSON.stringify(r) !== JSON.stringify({ win: 'formklau', path: ['formklau'] })) throw new Error(JSON.stringify(r));
  await t.close();
});

test('decideResult Zufall', async () => {
  const t = await tab();
  await t.go(BASE);
  const wins = new Set();
  for (const x of [0.1, 0.9]) {
    const r = await t.ev(`decideResult(['formklau', 'rikoschett'], () => ${x})`);
    const ok = ['formklau', 'rikoschett'].includes(r.win) && r.path.at(-1) === r.win
      && r.path.every((g, i) => i === 0 || g !== r.path[i - 1]) && r.path.length >= 7 && r.path.length <= 8;
    if (!ok) throw new Error(`rnd ${x}: ` + JSON.stringify(r));
    wins.add(r.win);
  }
  if (wins.size !== 2) throw new Error('nur ein Gewinner möglich: ' + [...wins]);
  await t.close();
});

test('gleiches Ziel', async () => {
  const { host, guest } = await pair();
  // Gastgeber würfelt so, dass die Stimme des Freundes (Rikoschett) gewinnt – Formklau liegt lokal nicht immer daneben
  await host.ev(`lobbyRnd = () => 0.9; 0`);
  await host.ev(`castVote('formklau')`);
  await until(guest, `lobby.otherVoted === true`, 5000, 'lobby.otherVoted');
  await guest.ev(`castVote('rikoschett')`);
  await host.call('Page.bringToFront'); // jeder Spieler hat sein Gerät im Vordergrund; Hintergrund-Tabs bremsen Zeitgeber
  await until(host, `document.body.dataset.view === 'result'`, 5000, `[document.body.dataset.view, document.getElementById('voteTitle').textContent]`);
  const IN_GAME = `location.pathname.endsWith('/rikoschett.html') && typeof net !== 'undefined' && net`;
  await until(host, IN_GAME, 10000, 'location.pathname');
  await until(guest, IN_GAME, 10000, 'location.pathname');
  if (await host.ev('location.pathname') !== await guest.ev('location.pathname')) throw new Error('verschiedene Spiele');
  if (await host.ev('net.role') !== 'host' || await guest.ev('net.role') !== 'client') throw new Error('Rollen falsch');
  if (await host.ev('net.code') !== await guest.ev('net.code')) throw new Error('verschiedene Codes');
  await until(host, 'net.connected', 20000, 'net && net.connected');
  await until(guest, 'net.connected', 20000, 'net && net.connected');
  await host.close(); await guest.close();
});

// ---------- Abschlussprüfung: Wege aus jeder Phase ----------
test('hängender Verbindungsaufbau blockiert nicht', async () => {
  const host = await tab(), guest = await tab();
  await host.go(BASE);
  await host.ev('openLobby()');
  await until(host, `lobby && lobby.code && ${VIEW} === 'wait'`, 20000, STATUS);
  const code = await host.ev('lobby.code');
  // eine Verbindung, die nie aufgeht (abgebrochener Aufbau), kommt zuerst an
  await host.ev(`lobby.peer.emit('connection', { on() {}, close() {}, send() {} }); 0`);
  await guest.go(url('lobby=' + code));
  await until(guest, CONNECTED, 30000, STATUS);
  await host.close(); await guest.close();
});

test('halb offene Verbindung zählt nicht als verbunden', async () => {
  const host = await tab(), guest = await tab();
  await host.go(BASE);
  await host.ev('openLobby()');
  await until(host, `lobby && lobby.code && ${VIEW} === 'wait'`, 20000, STATUS);
  const code = await host.ev('lobby.code');
  // Leitung geht beim Gastgeber auf, der Freund dahinter gibt aber auf (langsames Netz) und meldet sich nie
  await host.ev(`(() => { const h = {}; lobby.peer.emit('connection', { on(e, f) { h[e] = f; }, close() {}, send() {} }); h.open && h.open(); return 0; })()`);
  await guest.go(url('lobby=' + code));
  await until(guest, CONNECTED, 30000, STATUS);
  await until(host, CONNECTED, 10000, STATUS);
  await host.close(); await guest.close();
});

test('Freund startet ohne Zutun des Gastgebers', async () => {
  const { host, guest } = await pair();
  await host.ev(`lobbyRnd = () => 0.9; goPlay = () => {}; 0`); // Gastgeber hängt nach dem Auslosen (z. B. Handy gesperrt)
  await host.ev(`castVote('formklau')`);
  await until(guest, `lobby.otherVoted === true`, 5000, 'lobby.otherVoted');
  await guest.ev(`castVote('rikoschett')`);
  await until(guest, `typeof net !== 'undefined' && net && net.role === 'client'`, 15000, 'location.pathname');
  await host.close(); await guest.close();
});

test('Verlassen während des Auslosens räumt auf', async () => {
  const { host, guest } = await pair();
  await host.ev(`lobbyRnd = () => 0.9; 0`);
  await host.ev(`castVote('formklau')`);
  await until(guest, `lobby.otherVoted === true`, 5000, 'lobby.otherVoted');
  await guest.ev(`castVote('rikoschett')`);
  await host.call('Page.bringToFront');
  await until(host, `document.body.dataset.view === 'result'`, 5000, VIEW);
  await sleep(700);
  await guest.close();
  await until(host, `${VIEW} === 'wait'`, 5000, STATUS);
  await sleep(4000); // länger als die ganze Animation
  const left = await host.ev(`[document.querySelectorAll('a.sheet.pick, a.sheet.winner').length, document.getElementById('voteTitle').textContent, location.pathname]`);
  if (left[0] !== 0 || left[1].includes('startet') || !left[2].endsWith('/index.html')) throw new Error('Reste des Auslosens: ' + JSON.stringify(left));
  await host.close();
});

test('Zurück-Taste nach dem Start zeigt das Startmenü', async () => {
  const { host, guest } = await pair();
  await host.ev(`lobby.going = true; setLobbyView('result'); document.body.dataset.view = 'result'; 0`);
  await host.ev(`dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); 0`);
  await until(host, `${VIEW} === 'start' && lobby === null && !document.body.classList.contains('lobby-on')`, 3000, VIEW);
  await host.close(); await guest.close();
});

test('nach Code-Eingabe stimmt die Taste ab', async () => {
  const host = await tab(), guest = await tab();
  await host.go(BASE);
  await host.ev('openLobby()');
  await until(host, `lobby && lobby.code && ${VIEW} === 'wait'`, 20000, STATUS);
  const code = await host.ev('lobby.code');
  await guest.go(BASE);
  await guest.ev(`document.getElementById('codeIn').focus(); 0`);
  for (const ch of code) await guest.call('Input.insertText', { text: ch });
  for (const type of ['keyDown', 'keyUp']) await guest.call('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined });
  await until(guest, CONNECTED, 30000, STATUS);
  await press(guest, 'r');
  await until(guest, `${VOTE('guest')} === 'rikoschett'`, 3000, `[${VOTE('guest')}, document.activeElement && document.activeElement.id]`);
  await host.close(); await guest.close();
});

// ---------- Spieleranzahl und Rückkehr aus dem Spiel ----------
const SEATS = `(() => { const s = document.getElementById('seats'); return s && s.offsetParent ? s.textContent : ''; })()`;

test('Spieleranzahl', async () => {
  const host = await tab(), guest = await tab();
  await host.go(BASE);
  if (await host.ev(SEATS) !== '') throw new Error('Anzeige schon vor der Lobby: ' + await host.ev(SEATS));
  await host.ev('openLobby()');
  await until(host, `${VIEW} === 'wait' && ${SEATS}.includes('1 von 4')`, 20000, SEATS);
  const code = await host.ev('lobby.code');
  await guest.go(url('lobby=' + code));
  await until(guest, `${CONNECTED} && ${SEATS}.includes('2 von 4')`, 30000, SEATS);
  await until(host, `${CONNECTED} && ${SEATS}.includes('2 von 4')`, 10000, SEATS);
  await guest.close();
  await host.call('Page.bringToFront');
  await until(host, `${VIEW} === 'wait' && ${SEATS}.includes('1 von 4')`, 5000, SEATS);
  await host.close();
});

test('Rückkehr: ?lobbyhost öffnet die Lobby mit diesem Code', async () => {
  const code = randomCode(), host = await tab(), guest = await tab();
  await guest.go(url('lobby=' + code)); // der Freund ist oft schneller zurück
  await host.go(url('lobbyhost=' + code));
  await until(host, `lobby && lobby.code === ${JSON.stringify(code)} && lobby.role === 'host'`, 20000, `lobby && lobby.code`);
  await until(guest, CONNECTED, 30000, STATUS);
  await until(host, CONNECTED, 10000, STATUS);
  if (await host.ev('location.search') !== '') throw new Error('Code bleibt in der Adresszeile');
  await host.close(); await guest.close();
});

test('aus Rikoschett zurück in die Lobby', async () => {
  const { host, guest } = await pair();
  await host.ev(`lobbyRnd = () => 0.9; 0`);
  await host.ev(`castVote('formklau')`);
  await until(guest, `lobby.otherVoted === true`, 5000, 'lobby.otherVoted');
  await guest.ev(`castVote('rikoschett')`);
  await host.call('Page.bringToFront');
  const IN_GAME = `typeof net !== 'undefined' && net && net.connected`;
  await until(host, IN_GAME, 30000, 'location.pathname'); await until(guest, IN_GAME, 30000, 'location.pathname');
  await host.ev(`newGame(); winner = 0; state = 'over'; sendSnap(); 0`); // Runde vorbei (Stand sofort schicken: ein Tab im Hintergrund zeichnet nicht)
  await until(guest, `state === 'over'`, 5000, `[state, net && net.gotSnap]`);
  await guest.call('Page.bringToFront');
  for (const type of ['keyDown', 'keyUp']) await guest.call('Input.dispatchKeyEvent', { type, key: 'l', code: 'KeyL', windowsVirtualKeyCode: 76, text: type === 'keyDown' ? 'l' : undefined });
  const BACK = `location.pathname.endsWith('/index.html') && typeof lobby !== 'undefined' && ${CONNECTED} && ${VIEW} === 'vote'`;
  await until(guest, BACK, 40000, `[location.pathname, typeof lobby !== 'undefined' && lobby && lobby.role]`);
  await host.call('Page.bringToFront');
  await until(host, BACK, 10000, `[location.pathname, typeof lobby !== 'undefined' && lobby && lobby.role]`);
  if (await host.ev('lobby.role') !== 'host' || await guest.ev('lobby.role') !== 'guest') throw new Error('Rollen in der Lobby vertauscht');
  await host.close(); await guest.close();
});

// Formklau liegt neben dem Rikoschett-Ordner (../formklau/); lokal braucht der Fall beide Ordner nebeneinander
test('aus Formklau zurück in die Lobby', async () => {
  const fk = new URL('../formklau/index.html', BASE).href, code = randomCode(), host = await tab(), guest = await tab();
  await host.go(fk + '?host=' + code); await sleep(1500); await guest.go(fk + '?join=' + code);
  const IN_GAME = `typeof net !== 'undefined' && net && net.connected`;
  await until(guest, IN_GAME, 30000, 'location.pathname'); await until(host, IN_GAME, 10000, 'location.pathname');
  await host.call('Page.bringToFront');
  await until(host, `state === 'play' || state === 'count'`, 10000, 'state');
  await host.ev(`winner = players[0]; players[0].wins = WINS_NEEDED; state = 'matchEnd'; stateT = 1; 0`); // Match vorbei
  await until(guest, `state === 'matchEnd'`, 5000, 'state');
  await guest.call('Page.bringToFront');
  await sleep(300);
  for (const type of ['keyDown', 'keyUp']) await guest.call('Input.dispatchKeyEvent', { type, key: 'l', code: 'KeyL', windowsVirtualKeyCode: 76, text: type === 'keyDown' ? 'l' : undefined });
  const BACK = `location.pathname.endsWith('/index.html') && typeof lobby !== 'undefined' && ${CONNECTED} && ${VIEW} === 'vote'`;
  await until(guest, BACK, 40000, `[location.pathname, typeof lobby !== 'undefined' && lobby && lobby.role]`);
  await host.call('Page.bringToFront');
  await until(host, BACK, 10000, `[location.pathname, typeof lobby !== 'undefined' && lobby && lobby.role]`);
  if (await host.ev('lobby.role') !== 'host' || await guest.ev('lobby.role') !== 'guest') throw new Error('Rollen in der Lobby vertauscht');
  await host.close(); await guest.close();
});

// Der Freund wählt die Lobby, während man selbst schon die Revanche gestartet hat: man folgt trotzdem
test('Lobby-Wunsch kommt auch nach dem Neustart an (Rikoschett)', async () => {
  const code = randomCode(), host = await tab(), guest = await tab(), rk = new URL('rikoschett.html', BASE).href;
  await host.go(rk + '?host=' + code); await sleep(1500); await guest.go(rk + '?join=' + code);
  await until(guest, `net && net.connected`, 30000, 'location.pathname'); await until(host, `net && net.connected`, 10000, 'location.pathname');
  await host.call('Page.bringToFront');
  await host.ev(`newGame(); state = 'play'; onNetData({ t: 'lobby' }); 0`);
  await until(host, `location.pathname.endsWith('/index.html') && typeof lobby !== 'undefined' && lobby && lobby.role === 'host' && lobby.code === ${JSON.stringify(code)}`, 15000, 'location.pathname');
  await host.close(); await guest.close();
});

test('Lobby-Wunsch kommt auch nach dem Neustart an (Formklau)', async () => {
  const fk = new URL('../formklau/index.html', BASE).href, code = randomCode(), host = await tab(), guest = await tab();
  await host.go(fk + '?host=' + code); await sleep(1500); await guest.go(fk + '?join=' + code);
  await until(guest, `net && net.connected`, 30000, 'location.pathname'); await until(host, `net && net.connected`, 10000, 'location.pathname');
  await host.call('Page.bringToFront');
  await until(host, `state === 'play' || state === 'count'`, 10000, 'state');
  await host.ev(`onNetData({ t: 'lobby' }); 0`);
  await until(host, `location.pathname.endsWith('/index.html') && typeof lobby !== 'undefined' && lobby && lobby.role === 'host' && lobby.code === ${JSON.stringify(code)}`, 15000, 'location.pathname');
  await host.close(); await guest.close();
});

// ---------- Mehr als zwei ----------
async function trio() {
  const { host, guest, code } = await pair();
  const third = await tab();
  await third.go(url('lobby=' + code));
  await until(third, CONNECTED, 30000, STATUS);
  await until(host, `lobby.players.length === 3`, 5000, 'lobby.players');
  await until(guest, `lobby.players.length === 3`, 5000, 'lobby.players');
  return { host, guest, third, code };
}
const NO_TRAVEL = `navigateTo = () => {}; 0`; // im Test nicht ins Spiel wechseln

test('drei in der Lobby', async () => {
  const { host, guest, third } = await trio();
  for (const t of [host, guest, third]) await until(t, `${SEATS}.includes('3 von 4')`, 5000, SEATS);
  if (await third.ev('lobby.me') !== 'g2') throw new Error('Platz des Dritten: ' + await third.ev('lobby.me'));
  for (const t of [host, guest, third]) await t.close();
});

test('Mehrheit gewinnt', async () => {
  const { host, guest, third } = await trio();
  for (const t of [host, guest, third]) await t.ev(NO_TRAVEL);
  await host.ev(`castVote('groessen')`); await guest.ev(`castVote('rikoschett')`);
  await until(host, `lobby.votes.g1 === 'rikoschett'`, 5000, 'lobby.votes');
  if (await host.ev('lobby.locked')) throw new Error('fest, obwohl einer noch nicht abgestimmt hat');
  await third.ev(`castVote('rikoschett')`);
  for (const t of [host, guest, third]) {
    await t.call('Page.bringToFront');
    await until(t, `document.querySelector('a.sheet.winner') && document.querySelector('a.sheet.winner').classList.contains('rikoschett')`, 8000, `document.getElementById('voteTitle').textContent`);
  }
  const hint = await third.ev(`document.getElementById('voteHint').textContent`);
  if (!hint.includes('2 von 3')) throw new Error('Hinweis: ' + hint);
  for (const t of [host, guest, third]) await t.close();
});

test('Formklau ab drei gesperrt', async () => {
  const { host, guest, third } = await trio();
  await host.ev(`castVote('formklau')`);
  if (await host.ev(VOTE('host'))) throw new Error('Formklau ließ sich zu dritt wählen');
  if (!(await host.ev(STATUS)).includes('nur zu zweit')) throw new Error('kein Hinweis: ' + await host.ev(STATUS));
  if (!(await host.ev(`document.querySelector('a.sheet.formklau').classList.contains('toomany')`))) throw new Error('Karte nicht als gesperrt markiert');
  for (const t of [host, guest, third]) await t.close();
});

test('Stimme für Formklau fällt weg, wenn ein Dritter kommt', async () => {
  const { host, guest, code } = await pair();
  await guest.ev(`castVote('formklau')`);
  await until(host, `${VOTE('guest')} === 'formklau'`, 5000, VOTE('guest'));
  const third = await tab();
  await third.go(url('lobby=' + code));
  await until(third, CONNECTED, 30000, STATUS);
  await guest.call('Page.bringToFront');
  await until(guest, `!(${VOTE('guest')}) && ${STATUS}.includes('nochmal ab')`, 5000, `[${VOTE('guest')}, ${STATUS}]`);
  for (const t of [host, guest, third]) await t.close();
});

test('auch der Gastgeber erfährt, dass seine Formklau-Stimme weg ist', async () => {
  const { host, guest, code } = await pair();
  await host.ev(`castVote('formklau')`);
  const third = await tab();
  await third.go(url('lobby=' + code));
  await until(third, CONNECTED, 30000, STATUS);
  await host.call('Page.bringToFront');
  await until(host, `!(${VOTE('host')}) && ${STATUS}.includes('nochmal ab')`, 5000, `[${VOTE('host')}, ${STATUS}]`);
  for (const t of [host, guest, third]) await t.close();
});

test('Einer geht, die anderen bleiben', async () => {
  const { host, guest, third } = await trio();
  await third.close();
  await host.call('Page.bringToFront');
  await until(host, `lobby.players.length === 2 && ${CONNECTED} && ${SEATS}.includes('2 von 4')`, 8000, SEATS);
  await until(guest, `lobby.players.length === 2 && ${CONNECTED}`, 5000, 'lobby.players');
  await host.close(); await guest.close();
});

test('drei aus der Lobby zusammen in Größen schätzen', async () => {
  const { host, guest, third } = await trio();
  for (const t of [host, guest, third]) await t.ev(`castVote('groessen')`);
  const IN = `location.pathname.endsWith('/groessen.html') && typeof mode !== 'undefined' && mode === 'online' && net && net.started && totals.length === 3`;
  for (const t of [host, guest, third]) { await t.call('Page.bringToFront'); await until(t, IN, 40000, `[location.pathname, typeof net !== 'undefined' && net && net.n]`); }
  for (const t of [host, guest, third]) await t.close();
});

// Fund 1: die Freunde wechseln schon ins Spiel (ihre Leitung geht zu) – der Gastgeber muss trotzdem nachkommen
test('Gastgeber folgt, auch wenn die Freunde schon unterwegs sind', async () => {
  const { host, guest } = await pair();
  await host.ev(`lobbyRnd = () => 0.9; window.__went = null; navigateTo = h => { window.__went = h; }; 0`);
  await host.ev(`castVote('formklau')`);
  await until(guest, `lobby.otherVoted === true`, 5000, 'lobby.otherVoted');
  // der Freund hat sein Gerät vorn, das des Gastgebers liegt im Hintergrund (Zeitgeber gebremst)
  await guest.call('Page.bringToFront');
  await guest.ev(`castVote('rikoschett')`);
  await until(guest, `location.pathname.endsWith('/rikoschett.html')`, 15000, 'location.pathname'); // Freund ist schon im Spiel
  await host.call('Page.bringToFront');
  await until(host, `window.__went && window.__went.includes('host=')`, 10000, `[window.__went, document.querySelector('.invite').dataset.view, document.getElementById('lobbyStatus').textContent]`);
  await host.close(); await guest.close();
});

test('eigene Stimme bleibt, während sie unterwegs ist', async () => {
  const { host, guest } = await pair();
  await guest.ev(`castVote('rikoschett'); onLobbyData({ t: 'state', players: lobby.players, voted: [], locked: false, mine: null }); 0`);
  if (await guest.ev(VOTE('guest')) !== 'rikoschett') throw new Error('Stimme verschwunden: ' + await guest.ev(VOTE('guest')));
  if ((await guest.ev(STATUS)).includes('nochmal')) throw new Error('fälschlich zum Neuwählen aufgefordert');
  await host.close(); await guest.close();
});

// Fund 2: wer nach der Abstimmung kommt, bekommt keine falsche „voll“-Meldung
test('Nachzügler nach der Abstimmung', async () => {
  const { host, guest, code } = await pair();
  for (const t of [host, guest]) await t.ev(`navigateTo = () => {}; lobbyRnd = () => 0.9; 0`);
  await host.ev(`castVote('rikoschett')`); await guest.ev(`castVote('groessen')`);
  await until(host, `lobby.locked`, 5000, 'lobby.locked');
  const late = await tab();
  await late.go(url('lobby=' + code));
  await until(late, `lobby === null && ${STATUS}.length > 0`, 20000, STATUS);
  const st = await late.ev(STATUS);
  if (st.includes('voll') || !st.includes('abgestimmt')) throw new Error('Meldung: ' + st);
  for (const t of [late, host, guest]) await t.close();
});

test('Rikoschett: Menü des Gastgebers bleibt wie gewählt', async () => {
  const { host, a, b } = await rkTrio();
  await host.ev(`leaveOnline(''); 0`);
  const st = await host.ev('[tankCount, teamMode]');
  if (JSON.stringify(st) !== '[2,false]') throw new Error('Menü verändert: ' + JSON.stringify(st));
  for (const t of [host, a, b]) await t.close();
});

test('decideResult mit mehr Stimmen', async () => {
  const t = await tab();
  await t.go(BASE);
  const a = await t.ev(`decideResult(['groessen', 'rikoschett', 'groessen'], () => 0.5)`);
  if (JSON.stringify(a) !== JSON.stringify({ win: 'groessen', path: ['groessen'] })) throw new Error(JSON.stringify(a));
  const wins = new Set();
  for (const x of [0.1, 0.5, 0.9]) {
    const r = await t.ev(`decideResult(['groessen', 'rikoschett', 'formklau'], () => ${x})`);
    if (r.path.at(-1) !== r.win || r.path.length < 7 || r.path.some((g, i) => i && g === r.path[i - 1])) throw new Error(JSON.stringify(r));
    wins.add(r.win);
  }
  if (wins.size !== 3) throw new Error('nicht jedes Spiel mit den meisten Stimmen kann gewinnen: ' + [...wins]);
  await t.close();
});

// ---------- Rikoschett mit mehr als zwei (aus der Lobby mit ?n=) ----------
async function rkTrio() {
  const rk = new URL('rikoschett.html', BASE).href, code = randomCode(), host = await tab(), a = await tab(), b = await tab();
  await host.go(rk + '?host=' + code + '&n=3'); await sleep(1500);
  await a.go(rk + '?join=' + code); await b.go(rk + '?join=' + code);
  await host.call('Page.bringToFront');
  await until(host, `state === 'play' && players.length >= 3 && net.guests.size === 2`, 40000, `[state, players.length, net && net.guests && net.guests.size]`);
  for (const t of [a, b]) await until(t, `net && net.gotSnap`, 10000, `[net && net.gotSnap, notice && notice.text, document.getElementById('lobbyStatus').textContent]`); // Platz und erster Stand sind angekommen
  return { host, a, b, all: [host, a, b] };
}

test('Rikoschett zu dritt', async () => {
  const { host, a, b, all } = await rkTrio();
  const slots = [await a.ev('net.me'), await b.ev('net.me')].sort();
  if (JSON.stringify(slots) !== '[1,2]') throw new Error('Plätze: ' + slots);
  if (await host.ev('isAI(1) || isAI(2)')) throw new Error('ein Mensch fährt als Computer');
  await b.ev(`netSend({ t: 'in', thr: 1, rot: 0, f: 0 }); 0`);
  const sb = await b.ev('net.me');
  await until(host, `net.remoteIns[${sb}].thr === 1 && net.remoteIns[${3 - sb}].thr === 0`, 5000, 'JSON.stringify(net.remoteIns)');
  for (const t of all) await t.close();
});

test('Rikoschett: einer geht, der Computer übernimmt', async () => {
  const { host, a, b } = await rkTrio();
  const sb = await b.ev('net.me');
  await b.close();
  await host.call('Page.bringToFront');
  await until(host, `isAI(${sb}) && state === 'play' && net && net.connected && notice && notice.text.includes('verlassen')`, 8000, `[state, isAI(${sb}), notice && notice.text, [...net.guests.keys()], aiCtl.map(Boolean)]`);
  if (!(await a.ev('net && net.connected'))) throw new Error('der andere Freund wurde mit rausgeworfen');
  await host.close(); await a.close();
});

test('Rikoschett wartet auf alle, kann aber früher starten', async () => {
  const rk = new URL('rikoschett.html', BASE).href, code = randomCode(), host = await tab(), a = await tab();
  await host.go(rk + '?host=' + code + '&n=3'); await sleep(1500);
  await a.go(rk + '?join=' + code);
  await host.call('Page.bringToFront');
  await until(host, `!document.getElementById('btnGoNow').hidden && document.getElementById('lobbyStatus').textContent.includes('2 von 3')`, 30000, `document.getElementById('lobbyStatus').textContent`);
  if (await host.ev(`state`) === 'play') throw new Error('ohne den Dritten schon gestartet');
  await host.ev(`document.getElementById('btnGoNow').click(); 0`);
  await until(host, `state === 'play'`, 5000, 'state');
  await until(a, `net.gotSnap && state === 'play'`, 8000, 'state');
  await host.close(); await a.close();
});

// ---------- Demo: Profil (Name, Farbe) und offene Abstimmung ----------
// Jeder Spieler eine eigene Herkunft (eigener localStorage); geht nur mit einem Server auf diesem Rechner,
// der auf allen vier Adressen antwortet (viele Server lauschen nur auf 127.0.0.1)
const ORIGINS = ['localhost', '127.0.0.1', '127.0.0.2', '[::1]'];
let lokal = BASE;   // beim Aufruf mit file:// die Adresse des eigenen Servers
async function eigenerServer() {
  if (!lokal.startsWith('file:')) return;
  const datei = fileURLToPath(BASE), wurzel = dirname(datei);
  const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
  const antwort = async (req, res) => {
    try {
      const f = resolve(wurzel, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!f.startsWith(wurzel + sep)) throw new Error('außerhalb');
      const inhalt = await readFile(f);
      res.writeHead(200, { 'Content-Type': TYP[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(inhalt);
    } catch { res.writeHead(404).end(); }
  };
  const lausche = (adresse, p) => new Promise((ja, nein) => { const s = createServer(antwort); s.once('error', nein); s.listen(p, adresse, () => ja(s.address().port)); });
  const p = await lausche('127.0.0.1', 0);
  await lausche('127.0.0.2', p); await lausche('::1', p);
  lokal = `http://localhost:${p}/${datei.slice(wurzel.length + 1)}`;
}
function at(k, q = '') {
  const u = new URL(lokal);
  if (!/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) throw new Error('Profil-Fälle gehen nur lokal (file:// oder Server auf localhost)');
  u.hostname = ORIGINS[k]; u.search = q ? '?' + q : '';
  return u.href;
}
// Tab auf Herkunft k mit leerem Speicher und (optional) Profil
async function spieler(k, p) {
  await eigenerServer();
  const t = await tab();
  await t.go(at(k));
  if (await t.ev('location.protocol') !== 'http:') throw new Error('der Server antwortet nicht auf ' + ORIGINS[k]);
  await t.ev(`localStorage.removeItem('spiele-profil'); localStorage.removeItem('spiele-zuletzt'); sessionStorage.clear();
    ${p ? `localStorage.setItem('spiele-profil', ${JSON.stringify(JSON.stringify(p))});` : ''} 0`);
  return t;
}
const ROBIN = { id: 'aaaaaaaaaaaa', name: 'Robin', farbe: 'blau' }, MAX = { id: 'bbbbbbbbbbbb', name: 'Max', farbe: 'blau' };
// Gastgeber öffnet eine Demo-Lobby, die anderen treten per Link bei
async function demoLobby(profile, hostDemo = true) {
  const ts = [];
  for (let k = 0; k < profile.length; k++) ts.push(await spieler(k, profile[k]));
  await ts[0].go(at(0, hostDemo ? 'demo' : ''));
  await ts[0].ev('openLobby()');
  await until(ts[0], `lobby && lobby.code && ${VIEW} === 'wait'`, 20000, STATUS);
  const code = await ts[0].ev('lobby.code');
  for (let k = 1; k < ts.length; k++) {
    await ts[k].go(at(k, 'lobby=' + code + '&demo'));
    await until(ts[k], CONNECTED, 30000, STATUS);
  }
  await until(ts[0], `${CONNECTED} && lobby.players.length === ${ts.length}`, 10000, 'lobby.players');
  return { ts, code };
}
// Status in den Tab-Speicher spiegeln: überlebt den Wechsel ins Spiel
const STATUS_MITSCHREIBEN = `sessionStorage.setItem('__st', ''); new MutationObserver(() => sessionStorage.setItem('__st', sessionStorage.getItem('__st') + '|' + document.getElementById('lobbyStatus').textContent))
  .observe(document.getElementById('lobbyStatus'), { childList: true, characterData: true, subtree: true }); 0`;

test('Profil: drei mit Namen, doppelte Farbe wird beim Auslosen aufgelöst', async () => {
  const { ts: [a, b, c] } = await demoLobby([ROBIN, MAX, null]);
  await until(b, `[...document.querySelectorAll('#seats .chip.doppelt')].some(x => x.textContent.includes('Max (du)') && x.textContent.includes('Farbe doppelt'))
    && document.getElementById('lobbyProfil').textContent.includes('Blau hat schon Robin')`, 8000, `document.getElementById('seats').textContent + ' / ' + document.getElementById('lobbyProfil').textContent`);
  await until(c, `[...document.querySelectorAll('#seats .chip')].some(x => x.textContent.includes('Spieler 3 (du)')) && document.getElementById('lobbyProfil').textContent.includes('Wie heißt du?')`, 8000, `document.getElementById('seats').textContent`);
  await b.ev(STATUS_MITSCHREIBEN);
  for (const t of [a, b, c]) await t.ev(`castVote('groessen')`);
  const IN = `location.pathname.endsWith('/groessen.html')`;
  for (const t of [a, b, c]) await until(t, IN, 25000, 'location.href');
  const st = await b.ev(`sessionStorage.getItem('__st')`);
  if (!st.includes('Blau war doppelt – du spielst heute in')) throw new Error('kein Hinweis bei Max: ' + st);
  const fa = await a.ev(`JSON.parse(sessionStorage.getItem('spiele-sitz')).farbe`), fb = await b.ev(`JSON.parse(sessionStorage.getItem('spiele-sitz')).farbe`);
  if (fa !== 'blau' || fb === 'blau') throw new Error('Farben: Robin ' + fa + ', Max ' + fb);
  const AUFRUF = `new URL(performance.getEntriesByType('navigation')[0].name)`; // vor dem Aufräumen der Adresse durch das Spiel
  for (const t of [a, b, c]) if (!(await t.ev(`${AUFRUF}.searchParams.has('demo')`))) throw new Error('Spiel ohne ?demo geöffnet: ' + await t.ev(`${AUFRUF}.href`));
  for (const t of [a, b, c]) await t.close();
});

test('Profil: Stimmen sind sofort offen', async () => {
  const { ts: [a, b] } = await demoLobby([ROBIN, { ...MAX, farbe: 'rot' }]);
  await a.ev(`castVote('rikoschett')`);
  await until(b, `[...document.querySelectorAll('a.sheet.rikoschett .stamp.on')].some(s => s.textContent === 'Robin')`, 8000,
    `[...document.querySelectorAll('.stamp.on')].map(s => s.textContent)`);
  if (await b.ev(VOTE('guest'))) throw new Error('Max hat schon abgestimmt?');
  for (const t of [a, b]) await t.close();
});

test('Profil: Gastgeber ohne Demo – Namen und offene Stimmen trotzdem, Spiel ohne ?demo', async () => {
  const { ts: [a, b] } = await demoLobby([ROBIN, { ...MAX, farbe: 'rot' }], false);
  await until(b, `document.querySelectorAll('#seats .chip').length === 2`, 8000, `document.querySelectorAll('#seats .chip').length`);
  if (await b.ev(`document.getElementById('profil').hidden`)) throw new Error('kein Profil-Kopf beim Freund');
  if (await b.ev(`demoAn()`)) throw new Error('Freund in der Demo, obwohl der Gastgeber sie aus hat');
  await a.ev(`castVote('rikoschett')`);
  await until(b, `[...document.querySelectorAll('a.sheet.rikoschett .stamp.on')].some(s => s.textContent === 'Robin')`, 8000,
    `[...document.querySelectorAll('.stamp.on')].map(s => s.textContent)`);
  await b.ev(`castVote('rikoschett')`);
  for (const t of [a, b]) await until(t, `location.pathname.endsWith('/rikoschett.html')`, 25000, 'location.href');
  for (const t of [a, b]) if (await t.ev(`new URL(performance.getEntriesByType('navigation')[0].name).searchParams.has('demo')`)) throw new Error('Spiel mit ?demo geöffnet');
  for (const t of [a, b]) await t.close();
});

const ABEND = `(document.getElementById('abend') ? document.getElementById('abend').textContent : '')`;
// Partien im Abend als „Spiel / Sieger“, neueste zuerst (Startmenü: #abend .partien li mit .spiel und .sieger)
const PARTIEN = `[...document.querySelectorAll('#abend .partien li')].map(li => li.querySelector('.spiel').textContent + ' / ' + li.querySelector('.sieger').textContent)`;
test('Abend: Rikoschett-Sieg zählt nach der Rückkehr einmal', async () => {
  const { ts: [a, b] } = await demoLobby([ROBIN, { ...MAX, farbe: 'lila' }]);
  for (const t of [a, b]) await t.ev(`castVote('rikoschett')`);
  const IM_SPIEL = `location.pathname.endsWith('/rikoschett.html') && typeof state !== 'undefined' && state === 'play' && net && net.connected`;
  await until(a, IM_SPIEL + ' && net.pf', 30000, 'location.href'); await until(b, IM_SPIEL + ' && net.pf', 30000, 'location.href');
  // Namen und Farben je Platz: bei beiden gleich, Farben verschieden
  await until(b, `players.map(p => p.def.name).join() === 'Robin,Max'`, 5000, `players.map(p => p.def.name).join()`);
  if (await a.ev(`players.map(p => p.def.name).join()`) !== 'Robin,Max') throw new Error('Namen beim Gastgeber: ' + await a.ev(`players.map(p => p.def.name).join()`));
  if (await a.ev(`players[0].def.color === players[1].def.color`)) throw new Error('gleiche Farben');
  if (await b.ev(`players[1].def.color`) !== await b.ev(`TH.pf.lila[0]`)) throw new Error('Max nicht in Lila');
  // Gastgeber gewinnt die Partie, dann alle zurück in die Lobby
  await a.ev(`players[0].score = target; finishRound(); 0`);
  if (await a.ev(`state`) !== 'over') throw new Error('Partie nicht beendet');
  await a.ev(`toLobby(); 0`);
  for (const t of [a, b]) await until(t, `location.pathname.endsWith('/index.html') && ${ABEND}.includes('Robin 1') && ${PARTIEN}.includes('Rikoschett / Robin')`, 40000, ABEND + ` + ' / ' + location.href`);
  if (!(await a.ev(`${ABEND}.includes('Max 0')`))) throw new Error('Max fehlt im Stand: ' + await a.ev(ABEND));
  // Gastgeber lädt die Lobby neu: der Sieg zählt nicht doppelt
  const code = await a.ev('lobby.code');   // die Lobby läuft jetzt unter dem Spiel-Code
  await a.go(at(0, 'lobbyhost=' + code));
  await until(a, `lobby && lobby.code === ${JSON.stringify(code)} && ${PARTIEN}.includes('Rikoschett / Robin')`, 20000, ABEND);
  if (!(await a.ev(`${ABEND}.includes('Robin 1') && !${ABEND}.includes('Robin 2')`))) throw new Error('doppelt gezählt: ' + await a.ev(ABEND));
  for (const t of [a, b]) await t.close();
});

// Rangliste im Abend als „Name Siege“ (die Zahl zählt nach der Rückkehr erst hoch, deshalb mit until abfragen)
const RANG = `[...document.querySelectorAll('#abend .rang li')].map(li => li.querySelector('.nm').textContent + ' ' + li.querySelector('.pkt').textContent).join(', ')`;
test('Abend: drei Spiele hintereinander', async () => {
  const LISA = { id: 'cccccccccccc', name: 'Lisa', farbe: 'gruen' };
  const { ts } = await demoLobby([ROBIN, MAX, LISA]);
  const [a, b, c] = ts;
  const SITZ = `JSON.parse(sessionStorage.getItem('spiele-sitz') || 'null')`;
  // 1) Größen schätzen: Robin gewinnt (Punktestand erzwungen), dann alle zurück
  for (const t of ts) await t.ev(`castVote('groessen')`);
  const IN_G = `location.pathname.endsWith('/groessen.html') && typeof mode !== 'undefined' && mode === 'online' && net && net.connected`;
  for (const t of ts) await until(t, IN_G, 30000, 'location.href');
  const fs = []; for (const t of ts) fs.push(await t.ev(`${SITZ}.farbe`));
  if (new Set(fs).size !== 3) throw new Error('Größen: Sitz-Farben nicht verschieden: ' + fs);
  if (await a.ev(`new Set(net.pf.map(x => x.farbe)).size`) !== 3) throw new Error('Größen: Farben im Spiel doppelt');
  await until(b, `[0, 1, 2].map(p => who(p).name).sort().join() === 'Du,Lisa,Robin'`, 8000, `[0,1,2].map(p => who(p).name).join()`);   // Plätze nach Verbindungsreihenfolge
  await a.ev(`totals = [800, 100, 100]; profilErgebnis(); toLobby(); 0`);
  const LOBBY = `location.pathname.endsWith('/index.html') && lobby && lobby.connected`;
  for (const t of ts) await until(t, `${LOBBY} && ${PARTIEN}.includes('Größen schätzen / Robin')`, 40000, ABEND + ` + ' / ' + location.href`);
  await until(a, `lobby.players.length === 3`, 20000, 'lobby.players.length');
  // 2) Hakenschlag: abgebrochen über „Zur Spiele-Lobby“
  for (const t of ts) await until(t, `!lobby.locked && lobby.connected`, 10000, 'lobby.locked');
  for (const t of ts) await t.ev(`castVote('hakenschlag')`);
  const IN_H = `location.pathname.endsWith('/hakenschlag.html') && (state === 'play' || state === 'count') && players.length >= 3`;
  for (const t of ts) await until(t, IN_H, 40000, `location.href + ' ' + (typeof state !== 'undefined' ? state : '')`);
  if (await a.ev(`new Set(players.map((p, i) => pcol(i))).size !== players.length`)) throw new Error('Hakenschlag: Farben doppelt');
  if (await a.ev(`players.slice(0, 3).map(p => p.name).sort().join()`) !== 'Lisa,Max,Robin') throw new Error('Hakenschlag: Namen ' + await a.ev(`players.map(p => p.name).join()`));
  await a.ev(`zurSpieleLobby(); 0`);
  for (const t of ts) await until(t, `${LOBBY} && ${PARTIEN}.includes('Hakenschlag / –')`, 40000, ABEND + ` + ' / ' + location.href`);
  // Stand und Partien bei allen gleich: Robin 1, die anderen 0; neueste Partie oben
  for (const t of ts) {
    await until(t, `${RANG} === 'Robin 1, Max 0, Lisa 0'`, 5000, RANG);
    const partien = await t.ev(`${PARTIEN}.join(', ')`);
    if (partien !== 'Hakenschlag / –, Größen schätzen / Robin') throw new Error('Partien: ' + partien);
  }
  // „Abend beenden“ hat nur der Gastgeber
  const knopf = []; for (const t of ts) knopf.push(await t.ev(`!!document.querySelector('#abend .abend-ende button')`));
  if (knopf.join() !== 'true,false,false') throw new Error('„Abend beenden“ bei: ' + knopf);
  for (const t of ts) await t.close();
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
