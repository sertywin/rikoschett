// Querschläger online (querschlaeger.html): Ende-zu-Ende-Test mit echten Browser-Tabs.
// Startet Microsoft Edge headless und steuert ihn über das DevTools-Protokoll (Node 24, ohne Pakete).
// Aufruf: node tests/querschlaeger-e2e.mjs <URL von querschlaeger.html> [Name-Filter]
//   lokal:  node tests/querschlaeger-e2e.mjs "file:///D:/%23Claude.Code.Projekte/Rikoschett/querschlaeger.html"
//   live:   node tests/querschlaeger-e2e.mjs "https://sertywin.github.io/rikoschett/querschlaeger.html"
// Braucht Internet (PeerJS-Server). Endet mit Code 1, wenn ein Fall scheitert.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.argv[2], FILTER = process.argv[3] || '';
if (!BASE) { console.error('Aufruf: node tests/querschlaeger-e2e.mjs <URL von querschlaeger.html> [Filter]'); process.exit(2); }
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9500 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'querschlaeger-e2e-'));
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
  if (!/^(hakenschlag|lobby|groessen|querschlaeger)-e2e-/.test(d) || join(tmpdir(), d) === profile) continue;
  try { if (Date.now() - statSync(join(tmpdir(), d)).mtimeMs > 600000) rmSync(join(tmpdir(), d), { recursive: true, force: true }); } catch (e) {}
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(sig, () => process.exit(130));
const killer = setTimeout(() => { console.log('ABBRUCH: Zeitlimit 12 Minuten'); process.exit(1); }, 720000);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = q => BASE + (BASE.includes('?') ? '&' : '?') + q;

// ---------- Tabs ----------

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
const Q_URL = (q, frist = 3000) => url('demo&frist=' + frist + (q ? '&' + q : ''));
const PLAYING = `typeof T !== 'undefined' && T && T.modus === 'online' && net && net.connected && !document.getElementById('tisch').hidden`;
const STATUS = `document.getElementById('netStatus').textContent`;
// eigener Zug, wenn das Gerät gerade entscheiden darf: setzen 10, stehen; in der Sabotage nichts (das Zeitlimit passt),
// damit ein Test dort selbst zielen kann, ohne dass die Hilfe schon vorher gepasst hat
const ZUG = `(() => { if (!T || T.vorbei || T.busy || !T.s) return 'nichts'; const i = T.ich, p = T.s.phase;
  if (p === 'sabotage' || !entscheider(T.s).includes(i) || T.gewaehlt[i]) return 'wartet';
  waehle(i, p === 'einsatz' ? 10 : p === 'ziehen' ? false : null); return p; })()`;

// Gastgeber per ?host=, Gast per ?join= (wie aus der Lobby, zu zweit)
async function pair({ vorher, frist } = {}) {
  const code = randomCode(), host = await tab(), guest = await tab();
  if (vorher) await vorher(host, guest, code);
  await host.go(Q_URL('host=' + code + '&n=2', frist)); await sleep(1500);
  await guest.go(Q_URL('join=' + code, frist));
  await until(guest, PLAYING, 30000, STATUS);
  await until(host, PLAYING, 10000, STATUS);
  return { host, guest, code };
}
// beide spielen, bis die Bedingung beim Gastgeber gilt
async function spieleBis(host, guest, cond, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await host.ev(`!!(${cond})`)) return;
    await host.ev(ZUG); await guest.ev(ZUG);
    await sleep(200);
  }
  throw new Error('nicht erreicht: ' + cond + ' — Phase ' + await host.ev(`T && T.s && T.s.phase`));
}
// bis zu einer Sabotage, in der Gastgeber und Gast beide zielen dürfen
const BEIDE_ZIELEN = `!T.busy && T.s.phase === 'sabotage' && Q.erlaubteZiele(T.s, 0).length && Q.erlaubteZiele(T.s, 1).length && !T.gewaehlt[0] && !T.gewaehlt[1]`;

// ---------- Fälle ----------
const cases = [];
const test = (name, fn) => cases.push({ name, fn });

test('zu zweit aus der Lobby mit Bot', async () => {
  const { host, guest } = await pair();
  for (const t of [host, guest]) {
    const p = await t.ev(`T.plaetze.map(p => p.art + ':' + p.name)`);
    if (p.length !== 3 || p[2] !== 'bot:Bot 1') throw new Error('Plätze: ' + JSON.stringify(p));
  }
  if (await guest.ev(`T.ich`) !== 1 || await host.ev(`T.ich`) !== 0) throw new Error('falsche eigene Plätze');
  if (await guest.ev(`document.querySelector('.zeile.ich .name').textContent.trim()`) !== 'Du') throw new Error('Gast heißt nicht „Du“');
  await host.close(); await guest.close();
});

test('geheim', async () => {
  const { host, guest } = await pair({ frist: 10000 });
  if (await guest.ev(`T.z !== null || 'schuh' in T.s || 'rng' in T.s`)) throw new Error('Gast kennt den Regel-Zustand');
  await host.ev(`TEMPO = 0.3`);
  for (let r = 0; r < 8 && !(await host.ev(`!!(${BEIDE_ZIELEN})`)); r++) await spieleBis(host, guest, `${BEIDE_ZIELEN} || (T.s.phase === 'einsatz' && T.s.runde > ${r})`, 40000);
  if (!(await host.ev(`!!(${BEIDE_ZIELEN})`))) throw new Error('keine Sabotage, in der beide zielen');
  if (!(await guest.ev(`!!document.querySelector('.zeile.dealer .k.zu')`))) throw new Error('Gast sieht die verdeckte Dealerkarte');
  await host.ev(`waehle(0, Q.erlaubteZiele(T.s, 0)[0]); 0`);
  await until(guest, `document.querySelector('.zeile[data-platz="0"] .aktion').textContent.includes('hat gewählt')`, 5000, `JSON.stringify([T.s.phase, T.gewaehlt, document.querySelector('.zeile[data-platz="0"] .aktion').textContent])`);
  const html = await guest.ev(`document.getElementById('block').innerHTML`);
  if (/gewaehlt"|schießen/.test(html.replace(/class="chip voll schiessen"[^>]*>[^<]*</, ''))) throw new Error('Ziel des Gastgebers beim Gast sichtbar');
  await host.close(); await guest.close();
});

test('Zeitlimit', async () => {
  const { host, guest } = await pair();
  await host.ev(`waehle(0, 10); 0`);
  await until(host, `T.s.phase !== 'einsatz'`, 6000, `T.s.phase`);
  if (await host.ev(`T.s.phase === 'ziehen' && T.s.spieler[1].status === 'aktiv'`)) {
    await host.ev(`T.s.spieler[0].status === 'aktiv' && waehle(0, false); 0`);
    await until(host, `T.s.spieler[1].status !== 'aktiv'`, 6000, `T.s.spieler[1].status`);
    const st = await host.ev(`[T.s.spieler[1].status, T.s.spieler[1].hand.length]`);
    if (st[0] !== 'steht' || st[1] !== 2) throw new Error('Gast nicht stehen geblieben: ' + JSON.stringify(st));
  }
  await host.close(); await guest.close();
});

test('Uhr nach Restzeit', async () => {
  const { host, guest } = await pair({ vorher: async (h, g) => { await g.call('Page.addScriptToEvaluateOnNewDocument', { source: 'Date.now = (n => () => n() + 3600000)(Date.now);' }); } });
  await until(guest, `!!document.querySelector('.zeile.ich .uhr')`, 5000, `document.querySelector('.zeile.ich .aktion').textContent`);
  const sek = await guest.ev(`parseInt(document.querySelector('.zeile.ich .uhr').textContent.replace(/\\D+/g, ''), 10)`);
  if (!(sek >= 0 && sek <= 3)) throw new Error('Uhr zeigt ' + sek + ' s');
  await host.close(); await guest.close();
});

test('alte Wahl wird ignoriert', async () => {
  const { host, guest } = await pair();
  const vorher = await host.ev(`JSON.stringify([T.s.spieler[1], T.gewaehlt[1] || false])`);
  await guest.ev(`netSend({ t: 'wahl', runde: 0, phase: 'ziehen', schritt: -1, wert: true }); 0`);
  await sleep(1000);
  const nachher = await host.ev(`JSON.stringify([T.s.spieler[1], T.gewaehlt[1] || false])`);
  if (vorher !== nachher) throw new Error('alte Wahl hat etwas geändert');
  await host.close(); await guest.close();
});

test('Gast geht in der Sabotage, Bot übernimmt', async () => {
  const { host, guest } = await pair({ frist: 10000 });
  await host.ev(`TEMPO = 0.3`);
  for (let r = 0; r < 8 && !(await host.ev(`!!(${BEIDE_ZIELEN})`)); r++) await spieleBis(host, guest, `${BEIDE_ZIELEN} || (T.s.phase === 'einsatz' && T.s.runde > ${r})`, 40000);
  if (!(await host.ev(`!!(${BEIDE_ZIELEN})`))) throw new Error('keine Sabotage, in der beide zielen');
  await host.ev(`waehle(0, null); 0`);
  await guest.close();
  await until(host, `T.plaetze[1].name.endsWith('(Bot)') && T.plaetze[1].art === 'bot' && T.s.phase !== 'sabotage'`, 8000, `[T.plaetze[1].name, T.s.phase]`);
  await host.close();
});

test('ganzes Spiel mit Abend-Wertung und zur Lobby', async () => {
  const sitz = (t, code, p) => t.go(Q_URL('')).then(() => t.ev(`Profil.setzeSitz('${code}', ${JSON.stringify(p)}); 0`));
  const { host, guest } = await pair({ vorher: async (h, g, code) => {
    await sitz(h, code, { id: 'aaaaaaaaaaaa', name: 'Robin', farbe: 'orange' });
    await sitz(g, code, { id: 'bbbbbbbbbbbb', name: 'Lena', farbe: 'blau' });
  } });
  if (await guest.ev(`T.plaetze[0].name`) !== 'Robin') throw new Error('Gast sieht den Gastgeber nicht als Robin');
  await host.ev(`TEMPO = 0.2`);
  await spieleBis(host, guest, `T.vorbei`, 240000);
  await until(guest, `T.vorbei && !document.getElementById('ende').hidden`, 8000, `T.vorbei`);
  const erg = await host.ev(`JSON.parse(sessionStorage.getItem('spiele-ergebnisse') || '[]')`);
  const e = erg.find(x => x.spiel === 'querschlaeger');
  if (!e || !e.text) throw new Error('kein Eintrag in der Abend-Wertung: ' + JSON.stringify(erg));
  if (!e.sieger.every(id => ['aaaaaaaaaaaa', 'bbbbbbbbbbbb'].includes(id))) throw new Error('Sieger-IDs: ' + JSON.stringify(e.sieger));
  if (await host.ev(`document.getElementById('toLobby').hidden`)) throw new Error('„Zur Lobby“ fehlt');
  await host.ev(`document.getElementById('toLobby').click(); 0`);
  await until(guest, `location.pathname.endsWith('spiele.html')`, 8000, `location.href`);
  await until(host, `location.pathname.endsWith('spiele.html')`, 8000, `location.href`);
  await host.close(); await guest.close();
});

test('vorzeitig zur Lobby gibt „–“', async () => {
  const { host, guest } = await pair({ vorher: async (h, g, code) => { await h.go(Q_URL('')); await h.ev(`Profil.setzeSitz('${code}', { id: 'aaaaaaaaaaaa', name: 'Robin', farbe: 'orange' }); 0`); } });
  const erg = await host.ev(`toLobby(); JSON.parse(sessionStorage.getItem('spiele-ergebnisse') || '[]')`);
  const e = erg.find(x => x.spiel === 'querschlaeger');
  if (!e || e.text !== '–' || e.sieger.length) throw new Error('Abbruch nicht als „–“ eingetragen: ' + JSON.stringify(erg));
  await host.close(); await guest.close();
});

test('Gastgeber geht', async () => {
  const { host, guest } = await pair();
  await host.close();
  await guest.call('Page.bringToFront');
  await until(guest, `!document.getElementById('start').hidden && ${STATUS}.includes('Der Gastgeber hat das Spiel verlassen.')`, 8000, STATUS);
  await guest.close();
});

test('direkt erstellt: Warteraum mit Bot-Einstellung', async () => {
  const host = await tab(), guest = await tab();
  await host.go(Q_URL(''));
  await host.ev(`document.querySelector('input[name=modus][value=online]').click(); document.getElementById('btnHost').click(); 0`);
  await until(host, `document.getElementById('codeOut').textContent.length === 5`, 15000, STATUS);
  const code = await host.ev(`document.getElementById('codeOut').textContent`);
  await host.ev(`document.getElementById('onBots').value = '0'; 0`);
  await guest.go(Q_URL('join=' + code));
  await until(host, `net && net.guests.size === 1 && !document.getElementById('btnGoNow').hidden`, 30000, STATUS);
  await host.ev(`document.getElementById('btnGoNow').click(); 0`);
  await until(guest, PLAYING, 10000, STATUS);
  await until(host, PLAYING, 10000, STATUS);
  const n = await host.ev(`T.plaetze.length`);
  if (n !== 2) throw new Error('Plätze: ' + n);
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
