// Hakenschlag (hakenschlag.html): Tests mit echten Browser-Tabs.
// Startet Microsoft Edge headless und steuert ihn über das DevTools-Protokoll (Node 24, ohne Pakete).
// Aufruf: node tests/hakenschlag-e2e.mjs <URL von hakenschlag.html> [Name-Filter]
//   lokal:  node tests/hakenschlag-e2e.mjs "file:///D:/%23Claude.Code.Projekte/Rikoschett/hakenschlag.html"
//   live:   node tests/hakenschlag-e2e.mjs "https://sertywin.github.io/rikoschett/hakenschlag.html"
// Die Fälle mit „Online“ im Namen brauchen Internet (PeerJS-Server). Endet mit Code 1, wenn ein Fall scheitert.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.argv[2], FILTER = process.argv[3] || '';
if (!BASE) { console.error('Aufruf: node tests/hakenschlag-e2e.mjs <URL von hakenschlag.html> [Filter]'); process.exit(2); }
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9500 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'hakenschlag-e2e-'));
const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1300,760',
  '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
// Edge samt Unterprozessen beenden und das Profil wieder löschen: bei Erfolg, Fehlschlag, Absturz, Zeitlimit und Strg+C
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
setTimeout(() => { console.log('ABBRUCH: Zeitlimit 8 Minuten'); process.exit(1); }, 480000);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = (q = '') => q ? BASE + (BASE.includes('?') ? '&' : '?') + q : BASE;

// ---------- Tabs ----------
let allErrors = [];   // Konsolenfehler aller Tabs des laufenden Falls
// Tab, der während des Wartens im Vordergrund bleiben soll: nur der vordere Tab wird gezeichnet. Schließt ein
// anderer Tab, holt der Browser sonst irgendeinen nach vorn – dann stünden der Freund und mit ihm der Gastgeber still.
let keepFront = null;
async function tab() {
  let t;
  for (let i = 0; i < 60 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(250); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const pend = new Map(); const errors = [];
  allErrors.push(errors);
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
  const go = async u => { await call('Page.bringToFront'); await call('Page.navigate', { url: u }); await sleep(1200); };
  const close = () => call('Page.close').catch(() => {});
  return { call, ev, go, close, errors, id: t.id };
}
// Wartet, bis der Ausdruck im Tab wahr ist (höchstens ms), sonst Fehler mit dem letzten Wert von `show`
async function until(t, expr, ms, show = expr) {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) {
    if (keepFront) await keepFront.call('Page.bringToFront');
    try { if (await t.ev(`!!(${expr})`)) return; } catch (e) { last = e.message; }
    await sleep(200);
  }
  try { last = await t.ev(show); } catch (e) { last = e.message; }
  throw new Error(`nicht erfüllt nach ${ms / 1000} s: ${expr} — zuletzt: ${JSON.stringify(last)}`);
}
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} erwartet ${JSON.stringify(b)}, erhalten ${JSON.stringify(a)}`); };

const cases = [];
const test = (name, fn) => cases.push({ name, fn });
// Ein Fall in einem frischen Tab mit geladenem Spiel. PRE richtet Hilfen ein, die viele Fälle brauchen.
const PRE = `
  window.run = s => { for (let k = 0; k < Math.round(s * 120); k++) { step(DT); stepFx(DT); } };
  // Runde ohne Countdown starten; Tipps aus, damit sie nichts verfälschen
  window.begin = (map, bots, lvl = 'mittel', art = 'dm') => { setHints(false); setMode(art); setMap(map); setBots(bots); setLevel(lvl); startMatch(); countT = -1; state = 'play'; };
  // Maus so stellen, dass der Spieler genau in Richtung (dx, dy) zielt (run() bewegt die Kamera nicht)
  window.aim = (p, dx, dy) => { cam.x = p.x; cam.y = p.y; mouse.x = W / 2 + dx * 200; mouse.y = H / 2 + dy * 200; };
  // Gegner stillstellen
  window.freeze = p => { p.ai = null; p.left = p.right = p.fire = p.hookHeld = false; };
  true`;
const solo = (name, fn) => test(name, async () => {
  const t = await tab();
  try {
    await t.go(url());
    await until(t, `typeof startMatch === 'function' && state === 'menu'`, 8000, `typeof state`);
    await t.ev(PRE);
    await fn(t);
    eq(t.errors, [], 'Fehler in der Konsole:');
  } finally { await t.close(); }
});

// ---------- Karten ----------
solo('Karten: alles verbunden, Startplätze auf Boden, je ein Gewehr auf der Mittellinie', async t => {
  const r = await t.ev(`MAP_KEYS.map(k => {
    setMap(k);
    const walk = (x, y) => x >= 0 && y >= 0 && x < M.cols && y < M.rows && !isSolidC(M.grid[y][x]);
    let total = 0, start = null;
    for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) if (walk(x, y)) { total++; start = start || [x, y]; }
    const seen = new Set([start.join()]), q = [start];
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const kk = (x+dx)+','+(y+dy); if (!seen.has(kk) && walk(x+dx, y+dy)) { seen.add(kk); q.push([x+dx, y+dy]); } } }
    const z = M.items.filter(i => i.c === 'z');
    return { k, verbunden: seen.size === total, spawns: M.spawns.length, aufBoden: M.spawns.every(s => !solidAt(s.x, s.y) && solidAt(s.x, s.y + TS)),
      flaggen: M.flagHome.length === 2 && M.flagHome.every(h => !solidAt(h.x, h.y) && solidAt(h.x, h.y + TS)) && M.flagHome[0].x + M.flagHome[1].x === M.w,
      gewehre: z.length, mittig: z.every(i => i.x === M.w / 2 && solidAt(i.x - 1, i.y + TS)), freiStehend: M.items.every(i => !solidAt(i.x - 1, i.y)) };
  })`);
  for (const m of r) {
    ok(m.verbunden, m.k + ': nicht alle Luftfelder hängen zusammen');
    ok(m.spawns >= 6 && m.aufBoden, m.k + ': Startplätze fehlen oder schweben');
    ok(m.gewehre === 1 && m.mittig, m.k + ': es muss genau ein Scharfschützengewehr auf der Mittellinie liegen');
    ok(m.freiStehend, m.k + ': ein Aufsammelstück steckt im Block');
    ok(m.flaggen, m.k + ': die Flaggenstände fehlen, schweben oder sind nicht gespiegelt');
  }
});

// ---------- Waffen ----------
solo('Scharfschützengewehr: erster Treffer zeichnet, zweiter ist tödlich (auch bei voller Rüstung)', async t => {
  const r = await t.ev(`(() => {
    begin('block', 1); const me = players[0], bot = players[1]; freeze(bot);
    const place = () => { me.x = 10 * TS; me.y = 29 * TS + 2; bot.x = 22 * TS; bot.y = 29 * TS + 2; me.vx = me.vy = bot.vx = bot.vy = 0; me.ax = 1; me.ay = 0; me.cd = 0; };
    me.has.sniper = true; me.ammo.sniper = 5; me.wpn = 'sniper'; bot.hp = 10; bot.armor = 10; place();
    fire(me);
    const a = { hp: bot.hp, armor: bot.armor, mark: bot.sniped > time, dead: bot.dead, ammo: me.ammo.sniper };
    bot.hp = 10; bot.armor = 10; place(); const s0 = me.score;
    fire(me);
    const b = { dead: bot.dead, punkt: me.score - s0, w: feed[feed.length - 1].w };
    run(1.4);
    const nachher = { mark: bot.sniped > time, hp: bot.hp };
    // Der Ring verfällt: nach 20 s ist ein Treffer wieder nur der erste
    bot.hp = 10; bot.armor = 0; place(); me.ammo.sniper = 5; fire(me); const markiert = bot.sniped > time;
    run(20.5); bot.hp = 10; place(); bot.x = 22 * TS; fire(me);
    return { a, b, nachher, verfall: { markiert, nach20s: bot.dead ? 'tot' : 'lebt', wiederMarkiert: bot.sniped > time } };
  })()`);
  eq(r.a, { hp: 10, armor: 5, mark: true, dead: false, ammo: 4 }, 'erster Treffer:');
  eq(r.b, { dead: true, punkt: 1, w: 'sniper' }, 'zweiter Treffer:');
  eq(r.nachher, { mark: false, hp: 10 }, 'nach dem Wiedereinstieg:');
  eq(r.verfall, { markiert: true, nach20s: 'lebt', wiederMarkiert: true }, 'Verfall nach 20 s:');
});

solo('Scharfschützengewehr: andere Waffen lösen die Regel nicht aus', async t => {
  const r = await t.ev(`(() => {
    begin('block', 1); const me = players[0], bot = players[1]; freeze(bot);
    bot.sniped = time + 20; bot.hp = 10; bot.armor = 0;
    hurt(bot, 1, me, 'pistol');
    return [bot.hp, bot.dead];
  })()`);
  eq(r, [9, false]);
});

solo('Waffe wechselt nie von selbst: weder beim Aufsammeln noch leer geschossen', async t => {
  const r = await t.ev(`(() => {
    begin('block', 1); const me = players[0]; players[1].dead = true; players[1].respawnT = 999;
    const sg = items.find(i => i.kind === 'shotgun');
    me.x = sg.x; me.y = sg.y; me.vx = me.vy = 0; me.wpn = 'pistol';
    step(DT);
    const nachAufsammeln = [me.wpn, me.has.shotgun, me.ammo.shotgun];
    me.wpn = 'shotgun'; me.ammo.shotgun = 0; me.cd = 0; fire(me); step(DT);
    return { nachAufsammeln, leer: me.wpn };
  })()`);
  eq(r.nachAufsammeln, ['pistol', true, 10], 'nach dem Aufsammeln:');
  eq(r.leer, 'shotgun', 'leer geschossen:');
});

solo('Schießen: Pistole wird nie leer, ein früher Klick zählt, Waffenwechsel kürzt die Wartezeit', async t => {
  const r = await t.ev(`(() => {
    begin('block', 1); const me = players[0]; players[1].dead = true; players[1].respawnT = 999;
    me.wpn = 'pistol'; me.cd = 0; held.add('Mouse0');
    let shotsFired = 0;
    for (let k = 0; k < 480; k++) { const c0 = me.cd; step(DT); if (me.cd > c0 + 0.05) shotsFired++; }
    held.delete('Mouse0'); run(1);
    me.has.laser = true; me.ammo.laser = 10; me.wpn = 'laser'; me.cd = 0.15; me.fireBuf = T.fireBuffer; run(0.25);
    const klick = me.ammo.laser;
    me.hp = 10;   // der Laser kann von der Wand auf einen selbst zurückprallen – das soll diesen Fall nicht stören
    me.cd = 0; me.fireBuf = 0.2; step(DT); const voll = me.cd;
    me.has.shotgun = true; me.ammo.shotgun = 10; me.want = 'shotgun'; step(DT);
    return { shotsFired, klick, voll: +voll.toFixed(2), nachWechsel: +me.cd.toFixed(2) };
  })()`);
  ok(r.shotsFired >= 12, 'in 4 s fielen nur ' + r.shotsFired + ' Pistolenschüsse (wird sie leer?)');
  eq(r.klick, 9, 'Klick 0,15 s vor „bereit“ soll einen Schuss auslösen:');
  ok(r.voll > 0.6 && r.nachWechsel <= 0.22, 'Wartezeit nach Wechsel: ' + r.voll + ' -> ' + r.nachWechsel);
});

solo('Haken: hält am Block, rutscht am Klebeband ab, lässt sich im Rücklauf neu werfen', async t => {
  const r = await t.ev(`(() => {
    begin('kaestchen', 1); const me = players[0]; players[1].dead = true; players[1].respawnT = 999;
    // unter dem schwarzen Block oben links (Zeilen 3–4, Spalten 5–10)
    me.x = 7.5 * TS; me.y = 9 * TS; me.vx = me.vy = 0; aim(me, 0, -1); me.hook.st = 'idle';
    me.hookReq = true; held.add('Mouse2'); run(0.2);
    const amBlock = me.hook.st, y0 = me.y;
    // loslassen, solange das Seil noch lang ist: nah am Block (unter rund 40 Einheiten) ist es im selben Schritt schon eingeholt
    held.delete('Mouse2'); step(DT); const los = me.hook.st;
    aim(me, 0, -1); me.hookReq = true; held.add('Mouse2'); step(DT); const neu = me.hook.st;
    run(0.4); const gezogen = me.y < y0 - 20; held.delete('Mouse2'); run(0.5);
    // Klebeband: Zeilen 8–9, Spalten 1–4, von unten
    me.x = 2.5 * TS; me.y = 12 * TS; me.vx = me.vy = 0; aim(me, 0, -1); me.hook.st = 'idle';
    me.hookReq = true; held.add('Mouse2');
    const seen = new Set(); for (let k = 0; k < 40; k++) { step(DT); seen.add(me.hook.st); } held.delete('Mouse2');
    const amBand = seen.has('grab') ? 'hält' : seen.has('back') ? 'rutscht ab' : 'nichts';
    return { amBlock, gezogen, los, neu, amBand };
  })()`);
  eq(r, { amBlock: 'grab', gezogen: true, los: 'back', neu: 'fly', amBand: 'rutscht ab' });
});

solo('Pistole: zwei Schaden pro Treffer, fünf Treffer bis zum Rauswurf', async t => {
  const r = await t.ev(`(() => {
    begin('block', 1); const me = players[0], bot = players[1]; freeze(bot);
    me.wpn = 'pistol'; bot.hp = 10; bot.armor = 0;
    const hps = [];
    for (let k = 0; k < 5; k++) {
      me.x = 10 * TS; me.y = 29 * TS + 2; bot.x = 14 * TS; bot.y = 29 * TS + 2; me.vx = me.vy = bot.vx = bot.vy = 0; me.ax = 1; me.ay = 0; me.cd = 0;
      fire(me);
      for (let n = 0; n < 30 && shots.length; n++) stepShots(DT);
      hps.push(bot.dead ? 'raus' : bot.hp);
    }
    return hps;
  })()`);
  eq(r, [8, 6, 4, 2, 'raus']);
});

// ---------- Regeln und Anzeige ----------
solo('Tempo: das Spiel läuft langsamer, die Uhr zählt echte Sekunden', async t => {
  const r = await t.ev(`Object.keys(TEMPOS).map(k => {
    setTempo(k); begin('block', 1); players[1].dead = true; players[1].respawnT = 999;
    const t0 = time, m0 = matchT; let now = last;
    for (let f = 0; f < 300; f++) { now += 1000 / 60; tick(now); }
    return [k, time - t0, m0 - matchT];
  })`);
  const soll = { gemuetlich: 3.5, ruhig: 4.25, schnell: 5 };
  for (const [k, spiel, uhr] of r) {
    ok(Math.abs(spiel - soll[k]) < 0.06, k + ': in 5 echten Sekunden lief das Spiel ' + spiel.toFixed(2) + ' s statt ' + soll[k]);
    ok(Math.abs(uhr - 5) < 0.06, k + ': die Uhr zählte ' + uhr.toFixed(2) + ' s statt 5');
  }
});

solo('Üben: allein, die Uhr steht, keine Rangliste, Zeichnen läuft', async t => {
  const r = await t.ev(`(() => {
    begin('hoehle', 0); const m0 = matchT; run(3); draw();
    return [players.length, m0 - matchT, practice(), winner];
  })()`);
  eq(r, [1, 0, true, null]);
});

solo('Tipps: gehen der Reihe nach weiter; der Gegner-Tipp wartet beim Üben', async t => {
  const r = await t.ev(`(() => {
    setMap('hoehle'); setBots(0); setHints(true); startMatch(); countT = -1; state = 'play';
    const me = players[0], out = [];
    // fester Platz in der Höhle oben links: darüber ist schwarze Decke (an einem zufälligen Startplatz könnte Klebeband sein)
    run(1); me.x = 8.5 * TS; me.y = 9 * TS + 18; me.vx = me.vy = 0;
    aim(me, 0, -1); me.hookReq = true; held.add('Mouse2'); run(1.2); held.delete('Mouse2'); run(1.2);
    out.push(hint.i);                                   // Haken geschafft -> Tipp 2
    me.buf = T.buffer; run(0.15); me.buf = T.buffer; run(1.3);
    out.push(hint.i);                                   // nachgesprungen -> Tipp 3 (nur Text)
    run(8); out.push(hint.i);                           // nach 7 s -> Tipp 4
    me.has.shotgun = true; me.ammo.shotgun = 10; me.want = 'shotgun'; run(1.5);
    out.push(hint.i, hint.wait, hintsOn);               // Waffe gewechselt -> Tipp 5 wartet auf Gegner
    setBots(1); startMatch(); countT = -1; state = 'play'; run(0.5);
    out.push(hint.wait);
    return out;
  })()`);
  eq(r, [1, 2, 3, 4, true, true, false]);
});

solo('Rangliste und Anzeigen zeichnen in jeder Lage', async t => {
  const r = await t.ev(`(() => {
    const out = [];
    begin('hoehle', 5); run(1);
    [2, 7, 4, 7, 1, 5].forEach((s, i) => { players[i].score = s; }); players[1].deaths = 3; players[3].deaths = 1;
    draw(); out.push('hinten');
    const ranked = [...players].sort((a, b) => b.score - a.score || a.deaths - b.deaths).map(p => p.i);
    players[0].score = 9; draw(); out.push('vorn');
    showBoard = true; draw(); showBoard = false; out.push('tab');
    players[0].dead = true; players[0].respawnT = 5; draw(); out.push('raus');
    begin('kaestchen', 1); run(0.2); draw(); out.push('duell');
    applyTheme('dark'); draw(); applyTheme('light'); draw(); out.push('dunkel');
    return { out, ranked };
  })()`);
  eq(r.out, ['hinten', 'vorn', 'tab', 'raus', 'duell', 'dunkel']);
  eq(r.ranked.slice(0, 3), [3, 1, 5], 'bei Gleichstand vorn, wer seltener raus war:');
});

solo('Menü: passt auf einen Laptop, Auswahl und Tasten funktionieren', async t => {
  // vier Spielarten brauchen zwei Reihen Kacheln; alles bis zum Tempo steht trotzdem ohne Scrollen im Bild
  const [h, wahl] = await t.ev(`[card.offsetHeight, card.querySelector('.wahl').getBoundingClientRect().bottom]`);
  ok(h <= 790, 'Menü ist ' + h + ' px hoch'); ok(wahl <= 720, 'die Auswahl reicht bis ' + wahl + ' px');
  const r = await t.ev(`(() => {
    const out = [];
    card.querySelector('[data-map="kaestchen"]').click(); out.push(mapKey);
    card.querySelector('[data-bots="5"]').click(); out.push(botCount);
    card.querySelector('[data-level="schwer"]').click(); out.push(level);
    card.querySelector('[data-tempo="gemuetlich"]').click(); out.push(tempoKey);
    card.querySelector('#go').click(); out.push(state, players.length, M.key);
    return out;
  })()`);
  eq(r, ['kaestchen', 5, 'schwer', 'gemuetlich', 'count', 6, 'kaestchen']);
});

solo('Ton: Taste M schaltet an, leise, aus; alle Geräusche laufen ohne Fehler', async t => {
  const r = await t.ev(`(() => {
    audioInit(); setVol('an');
    const out = [volKey];
    for (let k = 0; k < 3; k++) { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' })); out.push(volKey + ':' + VOLS[volKey]); }
    for (const k of Object.keys(SFX)) SFX[k]();
    return { out, ac: !!AC, knopf: !!document.querySelector('.sound-toggle svg') };
  })()`);
  eq(r.out, ['an', 'leise:0.2', 'aus:0', 'an:0.5']);
  ok(r.ac && r.knopf, 'AudioContext oder Lautsprecher-Knopf fehlt');
});

// ---------- Flagge erobern ----------
solo('Flagge erobern: klauen, heimbringen, Punkt fürs Team; drei Flaggen gewinnen', async t => {
  const r = await t.ev(`(() => {
    begin('block', 1, 'mittel', 'ctf'); const me = players[0], bot = players[1]; freeze(bot);
    const out = { teams: [teamOf(me), teamOf(bot)], seiten: [me.x < M.w / 2, bot.x > M.w / 2], staende: flags.map(f => f.st) };
    const at = (p, x, y) => { p.x = x; p.y = y; p.vx = p.vy = 0; };
    const blau = flags[0], rot = flags[1];
    bot.x = M.w / 2; bot.y = 3 * TS;                       // der Gegner steht weit weg von beiden Flaggen
    at(me, rot.hx, rot.hy); step(DT);
    out.geklaut = [rot.st, rot.by === me];
    at(me, M.w / 2, 20 * TS); run(0.2);
    out.getragen = Math.hypot(rot.x - me.x, rot.y - me.y) < 40;
    at(me, blau.hx, blau.hy); step(DT);
    out.punkt = [caps[0], caps[1], rot.st, rot.x === rot.hx, me.score];
    for (let k = 0; k < 2; k++) { at(me, rot.hx, rot.hy); step(DT); at(me, blau.hx, blau.hy); step(DT); }
    out.ende = [caps[0], winner && winner.map(p => p.i)];
    return out;
  })()`);
  eq(r.teams, [0, 1], 'Teams:'); eq(r.seiten, [true, true], 'jeder startet auf seiner Seite:'); eq(r.staende, ['home', 'home']);
  eq(r.geklaut, ['carried', true], 'nach dem Berühren der roten Flagge:');
  ok(r.getragen, 'die Flagge kommt nicht mit');
  eq(r.punkt, [1, 0, 'home', true, 3], 'nach dem Heimbringen:');
  eq(r.ende, [3, [0]], 'nach drei Flaggen:');
});

solo('Flagge erobern: Träger scheidet aus → Flagge liegt, eigenes Team holt sie zurück; nach 20 s kehrt sie von selbst heim', async t => {
  const r = await t.ev(`(() => {
    begin('block', 1, 'mittel', 'ctf'); const me = players[0], bot = players[1]; freeze(bot);
    const at = (p, x, y) => { p.x = x; p.y = y; p.vx = p.vy = 0; };
    const rot = flags[1], out = {};
    at(bot, M.w / 2, 3 * TS);
    at(me, rot.hx, rot.hy); step(DT);
    at(me, 22 * TS, 32 * TS + 18); step(DT);                // auf dem Boden, weit weg vom Stand
    hurt(me, 99, bot, 'pistol');
    out.liegt = [rot.st, rot.by, Math.abs(rot.x - 22 * TS) < 2];
    at(bot, rot.x, rot.y); step(DT);                        // Rot berührt die eigene Flagge
    out.zurueck = [rot.st, rot.x === rot.hx];
    // noch einmal: diesmal bleibt sie liegen
    run(1.3); at(bot, M.w / 2, 3 * TS); me.hp = 10;
    at(me, rot.hx, rot.hy); step(DT); at(me, 22 * TS, 32 * TS + 18); step(DT); hurt(me, 99, bot, 'pistol');
    at(bot, M.w / 2, 3 * TS); freeze(bot);
    for (let k = 0; k < 120 * 19; k++) { bot.x = M.w / 2; bot.y = 3 * TS; bot.vy = 0; if (!me.dead) { me.x = 3 * TS; me.y = 3 * TS; me.vy = 0; } step(DT); }
    out.nach19s = rot.st;
    for (let k = 0; k < 120 * 2; k++) { bot.x = M.w / 2; bot.y = 3 * TS; bot.vy = 0; if (!me.dead) { me.x = 3 * TS; me.y = 3 * TS; me.vy = 0; } step(DT); }
    out.nach21s = rot.st;
    return out;
  })()`);
  eq(r.liegt, ['dropped', null, true], 'nach dem Ausscheiden:');
  eq(r.zurueck, ['home', true], 'Rot berührt die eigene Flagge:');
  eq([r.nach19s, r.nach21s], ['dropped', 'home'], 'Rückkehr nach 20 s:');
});

solo('Flagge erobern: im eigenen Team tut nichts weh, Farben richten sich nach dem Team', async t => {
  const r = await t.ev(`(() => {
    begin('block', 3, 'mittel', 'ctf'); players.forEach(freeze);
    const [a, b, c] = players;
    hurt(c, 3, a, 'pistol'); const mate = c.hp;             // 0 und 2 sind beide Blau
    hurt(b, 3, a, 'pistol'); const foe = b.hp;
    a.has.sniper = true; a.ammo.sniper = 5; a.wpn = 'sniper'; a.cd = 0;
    a.x = 10 * TS; a.y = 29 * TS + 2; c.x = 16 * TS; c.y = 29 * TS + 2; a.ax = 1; a.ay = 0; fire(a);
    return { mate, foe, markiert: c.sniped > time, farben: players.map(p => pcol(p.i)), blau: C.pc[0], rot: C.pc[1], teams: players.map(teamOf) };
  })()`);
  eq([r.mate, r.foe, r.markiert], [10, 7, false]);
  eq(r.teams, [0, 1, 0, 1]);
  eq(r.farben, [r.blau, r.rot, r.blau, r.rot]);
});

for (const [map, bots] of [['block', 3], ['hoehle', 5], ['kaestchen', 1]]) {
  solo(`Flagge erobern: Computer gegen Computer erobert Flaggen und die Runde endet – ${map}, ${bots + 1} Spieler`, async t => {
    const r = await t.ev(`(() => {
      begin('${map}', ${bots}, 'mittel', 'ctf'); setTempo('schnell'); countT = 0; players[0].ai = newAi();
      let n = 0, takes = 0; const last = flags.map(f => f.st);
      while (winner === null && n < 120 * 300) {
        step(DT); n++;
        flags.forEach((f, k) => { if (f.st === 'carried' && last[k] !== 'carried') takes++; last[k] = f.st; });
      }
      draw();
      return { secs: Math.round(n / 120), caps, takes, ende: winner !== null };
    })()`);
    ok(r.ende, 'die Runde endete nicht');
    ok(r.takes >= 2 && r.caps[0] + r.caps[1] >= 1, `in ${r.secs} s: ${r.takes}× geklaut, erobert ${r.caps}`);
  });
}

// ---------- Computergegner ----------
for (const [map, bots, lvl] of [['hoehle', 3, 'mittel'], ['block', 3, 'mittel'], ['kaestchen', 1, 'mittel'], ['block', 5, 'schwer']]) {
  solo(`Computer gegen Computer endet vor der Zeit: ${map}, ${bots} Gegner, ${lvl}`, async t => {
    const r = await t.ev(`(() => {
      begin('${map}', ${bots}, '${lvl}'); setTempo('schnell'); countT = 0; players[0].ai = newAi();
      let n = 0, self = 0, kills = 0;
      while (winner === null && n < 120 * 300) {
        step(DT); n++;
        for (const f of feed) if (!f.counted) { f.counted = true; f.k === null ? self++ : kills++; }
      }
      return { secs: Math.round(n / 120), self, kills, best: Math.max(...players.map(p => p.score)) };
    })()`);
    ok(r.secs < 300 && r.best >= 10, `lief ${r.secs} s, bester Stand ${r.best}`);
    ok(r.self <= r.kills / 3, `${r.self} Selbst-Rausfälle bei ${r.kills} Treffern`);
  });
}

// ---------- Online (zwei bis drei Tabs, braucht Internet) ----------
const randomCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
async function open() {
  const t = await tab();
  await t.go(url());
  await until(t, `typeof startMatch === 'function' && state === 'menu'`, 8000, `typeof state`);
  await t.ev(`setHints(false); setTempo('schnell'); setMode('dm'); true`);
  return t;
}
// Gastgeber erstellt ein Spiel, n Freunde treten bei; alle sitzen danach in der Lobby
async function party(n, names = ['Mia', 'Tom', 'Lea']) {
  const host = await open(), code = randomCode(), friends = [];
  try {
    await t_ok(host, `myName = 'Robin'; openOnline(); hostGame('${code}'); true`);
    await until(host, `net && net.connected && state === 'lobby'`, 20000, `card.textContent.slice(0, 120)`);
    for (let k = 0; k < n; k++) {
      const f = await open(); friends.push(f);
      await f.ev(`myName = '${names[k]}'; openOnline(); joinGame('${code}'); true`);
      await until(f, `net && net.connected && net.room && card.querySelector('h2').textContent === 'Verbunden'`, 20000, `card.textContent.slice(0, 160)`);
    }
    await until(host, `net.clients.length === ${n} && net.clients.every(c => c.name)`, 10000, `JSON.stringify(net.clients.map(c => c.name))`);
  } catch (e) { await host.close(); for (const f of friends) await f.close(); throw e; }
  return { host, friends, code, close: async () => { await host.close(); for (const f of friends) await f.close(); } };
}
const t_ok = (t, x) => t.ev(x);
// Der Tab im Vordergrund wird gezeichnet; der Gastgeber läuft im Hintergrund über die Eingaben der Freunde weiter
const front = t => { keepFront = t; return t.call('Page.bringToFront'); };

test('Online: Lobby zeigt alle Namen, die Einstellung des Gastgebers kommt bei den Freunden an', async () => {
  const p = await party(2);
  try {
    const [a, b] = p.friends;
    eq(await p.host.ev(`[...card.querySelectorAll('.roster li')].map(li => li.textContent)`), ['Robin (du)', 'Mia', 'Tom'], 'Gastgeber sieht:');
    await until(b, `net.room.names.length === 3`, 8000, `JSON.stringify(net.room)`);
    eq(await b.ev(`[...card.querySelectorAll('.roster li')].map(li => li.textContent)`), ['Robin', 'Mia', 'Tom (du)'], 'Tom sieht:');
    await p.host.ev(`card.querySelector('[data-map="kaestchen"]').click(); card.querySelector('[data-bots="3"]').click(); true`);
    await until(a, `net.room.map === 'kaestchen' && net.room.total === 4`, 8000, `JSON.stringify(net.room)`);
    ok((await a.ev(`card.textContent`)).includes('Kästchen'), 'die Karte steht nicht auf dem Blatt der Freundin');
    eq([...p.host.errors, ...a.errors, ...b.errors], [], 'Fehler in der Konsole:');
  } finally { await p.close(); }
});

test('Online: Runde startet bei allen, Freunde steuern ihre Figur, Computergegner füllen auf', async () => {
  const p = await party(2);
  try {
    const [a, b] = p.friends;
    await p.host.ev(`setMap('block'); setBots(3); roomChanged(); startMatch(); true`);
    await front(a);
    await until(a, `(state === 'count' || state === 'play') && players.length === 4 && myIdx === 1`, 10000, `state + ' ' + players.length + ' ' + myIdx`);
    await until(b, `(state === 'count' || state === 'play') && players.length === 4 && myIdx === 2`, 10000, `state + ' ' + players.length + ' ' + myIdx`);
    eq(await a.ev(`[M.key, players.map(q => nameOf(q)), players.map(q => !!q.ai)]`), ['block', ['Robin', 'Du', 'Tom', 'Tintenklecks'], [false, false, false, true]], 'Mia sieht:');
    await until(a, `state === 'play' && net.snapAt > 0 && !players[1].dead`, 12000, `state + ' ' + countT`);
    // Mia läuft nach rechts und springt: der Gastgeber rechnet es, alle sehen es
    const x0 = await p.host.ev(`players[1].x`);
    await a.ev(`held.add('KeyD'); act('jump'); true`);
    await until(p.host, `players[1].x > ${x0} + 40 || players[1].dead`, 8000, `players[1].x + ' von ${x0}'`);
    await a.ev(`held.delete('KeyD'); true`);
    await until(b, `Math.abs(players[1].x - ${x0}) > 30 || players[1].dead`, 8000, `players[1].x`);
    // Waffenwunsch und Schuss kommen an
    await p.host.ev(`players[1].has.shotgun = true; players[1].ammo.shotgun = 10; true`);
    await until(a, `players[1].has.shotgun`, 5000);
    await a.ev(`act('want', 'shotgun'); true`);
    await until(p.host, `players[1].wpn === 'shotgun' || players[1].dead`, 5000, `players[1].wpn`);
    await a.ev(`act('fire'); true`);
    await until(p.host, `players[1].ammo.shotgun < 10 || players[1].dead`, 5000, `players[1].ammo.shotgun`);
    eq([...p.host.errors, ...a.errors, ...b.errors], [], 'Fehler in der Konsole:');
  } finally { await p.close(); }
});

test('Online: Treffer, Punkte und das Ende kommen bei allen an; „Noch mal“ startet für alle neu', async () => {
  const p = await party(1);
  try {
    const [a] = p.friends;
    await p.host.ev(`setMap('block'); setBots(1); roomChanged(); startMatch(); true`);
    await front(a);
    await until(a, `state === 'play' && net.snapAt > 0`, 12000, `state`);
    // Die Zeichen am Fadenkreuz sind nur Sekundenbruchteile zu sehen – deshalb zählen, wie oft sie ausgelöst wurden
    await a.ev(`window.seen = { hit: 0, kill: 0 }; for (const k of ['hit', 'kill']) { const o = PFX[k]; PFX[k] = (...x) => { seen[k]++; o(...x); }; } true`);
    // Mia (Platz 1) trifft Robin (Platz 0): sie bekommt das Trefferzeichen, er den Bogen – jeder an seinem Gerät
    await p.host.ev(`hurt(players[0], 3, players[1], 'pistol'); [players[0].hp, hitMark]`);
    await until(a, `players[0].hp === 7 && seen.hit === 1`, 5000, `players[0].hp + ' ' + JSON.stringify(seen)`);
    eq(await p.host.ev(`[hitMark, players[0].hitFromT > 0]`), [0, true], 'beim Gastgeber:');
    // Robin scheidet aus: Punkt für Mia, Eintrag in der Liste bei beiden
    await p.host.ev(`hurt(players[0], 99, players[1], 'pistol'); true`);
    await until(a, `players[1].score === 1 && feed.length > 0 && seen.kill === 1`, 5000, `players[1].score + ' ' + feed.length + ' ' + JSON.stringify(seen)`);
    // Ende: Mia hat 10 Punkte
    await p.host.ev(`players[1].score = 9; players[0].dead = false; players[0].hp = 1; hurt(players[0], 5, players[1], 'pistol'); true`);
    await until(p.host, `state === 'over'`, 8000, `JSON.stringify([state, winner && winner.map(q => q.i), overT, players.map(q => q.score), document.hidden])`);
    await until(a, `state === 'over'`, 8000, `state`);
    ok((await a.ev(`card.querySelector('h2').textContent`)).includes('Du gewinnst'), 'Mia sieht nicht, dass sie gewonnen hat');
    ok((await p.host.ev(`card.querySelector('h2').textContent`)).includes('Mia gewinnt'), 'Robin sieht nicht, dass Mia gewonnen hat');
    ok(await a.ev(`!card.querySelector('#go')`), 'die Freundin darf keinen „Noch mal“-Knopf haben');
    // Gleich nach dem Ende (0,9 s) zählt ein Druck noch als Spieleingabe, erst danach als „Noch mal“
    eq(await p.host.ev(`overAt = performance.now(); card.querySelector('#go').click(); state`), 'over', 'Druck gleich nach dem Ende:');
    await until(p.host, `performance.now() - overAt > 950`, 5000, `performance.now() - overAt`);
    await p.host.ev(`card.querySelector('#go').click(); true`);
    await until(a, `(state === 'count' || state === 'play') && players[1].score === 0`, 10000, `state`);
    eq([...p.host.errors, ...a.errors], [], 'Fehler in der Konsole:');
  } finally { await p.close(); }
});

test('Online: geht ein Freund, übernimmt ein Computergegner; geht der Gastgeber, landet der Freund im Menü', async () => {
  const p = await party(2);
  try {
    const [a, b] = p.friends;
    await p.host.ev(`setMap('block'); setBots(1); roomChanged(); startMatch(); true`);
    await front(a);
    await until(a, `state === 'play' && net.snapAt > 0`, 12000, `state`);
    await b.ev(`leaveOnline(); true`);
    await until(p.host, `net.clients.length === 1 && !!players[2].ai && players[2].name.includes('weg')`, 8000, `net.clients.length + ' ' + players[2].name`);
    await until(a, `!!players[2].ai`, 5000, `players[2].name`);
    eq(await b.ev(`[state, net]`), ['menu', null], 'Tom nach dem Verlassen:');
    await p.host.ev(`leaveOnline(); true`);
    await until(a, `state === 'menu' && net === null`, 8000, `state`);
    ok((await a.ev(`card.textContent`)).includes('beendet'), 'Hinweis fehlt, dass der Gastgeber das Spiel beendet hat');
  } finally { await p.close(); }
});

test('Online: wer mitten in der Runde kommt, spielt sofort mit – auf dem Platz eines Computergegners oder einem neuen', async () => {
  const host = await open(), code = randomCode(), friends = [];
  try {
    await host.ev(`myName = 'Robin'; openOnline(); hostGame('${code}'); true`);
    await until(host, `net && net.connected && state === 'lobby'`, 20000, `state`);
    await host.ev(`setMap('block'); setBots(1); startMatch(); countT = -1; state = 'play'; players[1].score = 4; true`);   // Robin gegen einen Computergegner
    for (const [name, idx, total] of [['Mia', 1, 2], ['Tom', 2, 3]]) {
      const f = await open(); friends.push(f);
      await f.ev(`myName = '${name}'; openOnline(); joinGame('${code}'); true`);
      await front(f);
      await until(f, `state === 'play' && net.snapAt > 0 && players.length === ${total} && myIdx === ${idx}`, 20000, `state + ' ' + players.length + ' ' + myIdx`);
      eq(await host.ev(`[players.length, players[${idx}].name, !!players[${idx}].ai, !!players[${idx}].remote, players[${idx}].score, players[${idx}].dead]`), [total, name, false, true, 0, false], name + ' beim Gastgeber:');
    }
    // Mia (schon drin) sieht Tom als dritten Spieler
    await front(friends[0]);
    await until(friends[0], `players.length === 3 && players[2].name === 'Tom' && !players[2].ai`, 8000, `JSON.stringify(players.map(q => q.name))`);
    eq([...host.errors, ...friends[0].errors, ...friends[1].errors], [], 'Fehler in der Konsole:');
  } finally { await host.close(); for (const f of friends) await f.close(); }
});

test('Online: die eigene Figur läuft beim Freund sofort los und stimmt danach mit dem Gastgeber überein', async () => {
  const p = await party(1);
  try {
    const [a] = p.friends;
    await p.host.ev(`setMap('block'); setBots(0); roomChanged(); startMatch(); true`);
    await front(a);
    await until(a, `state === 'play' && net.snapAt > 0 && !players[1].dead && onGround(players[1])`, 15000, `state`);
    await sleep(600);
    // Die Eingaben kommen 400 ms lang nicht beim Gastgeber an: die Figur muss sich am eigenen Gerät trotzdem bewegen
    const before = await a.ev(`(() => { window.realSend = net.conn.send.bind(net.conn); net.conn.send = () => {}; held.add('KeyD'); return players[1].x; })()`);
    const hostBefore = await p.host.ev(`players[1].x`);
    await sleep(400);
    const during = await a.ev(`players[1].x`), hostDuring = await p.host.ev(`players[1].x`);
    ok(during - before > 40, 'die eigene Figur hat sich am eigenen Gerät kaum bewegt: ' + (during - before).toFixed(1) + ' px');
    ok(Math.abs(hostDuring - hostBefore) < 2, 'beim Gastgeber hätte sie noch stehen müssen');
    // Leitung wieder frei: weiterlaufen, springen, anhalten – danach müssen beide Seiten übereinstimmen
    await a.ev(`net.conn.send = window.realSend; true`);
    await sleep(500);
    await a.ev(`act('jump'); true`);
    await sleep(500);
    await a.ev(`held.delete('KeyD'); true`);
    await sleep(1500);
    const mine = await a.ev(`[players[1].x, players[1].y, players[1].dead]`), theirs = await p.host.ev(`[players[1].x, players[1].y, players[1].dead]`);
    ok(mine[2] || theirs[2] || (Math.abs(mine[0] - theirs[0]) < 6 && Math.abs(mine[1] - theirs[1]) < 6), 'nach dem Anhalten: eigenes Gerät ' + mine + ', Gastgeber ' + theirs);
    ok(await a.ev(`net.gotPong && net.rtt >= 0 && net.rtt < 2000`), 'Laufzeit der Verbindung wurde nicht gemessen');
    eq([...p.host.errors, ...a.errors], [], 'Fehler in der Konsole:');
  } finally { await p.close(); }
});

test('Online: Flagge erobern – Spielart, Flaggen und Teamstand kommen beim Freund an', async () => {
  const p = await party(1);
  try {
    const [a] = p.friends;
    await p.host.ev(`setMode('ctf'); setMap('block'); setBots(1); roomChanged(); startMatch(); true`);
    await front(a);
    await until(a, `state === 'play' && net.snapAt > 0`, 15000, `state`);
    eq(await a.ev(`[mode, modeKey, flags.length, teamOf(players[myIdx]), pcol(myIdx) === C.pc[1]]`), ['ctf', 'dm', 2, 1, true], 'beim Freund:');
    // Robin klaut die rote Flagge und bringt sie heim
    await p.host.ev(`players[1].x = M.w / 2; players[1].y = 3 * TS; players[0].x = flags[1].hx; players[0].y = flags[1].hy; true`);
    await until(a, `flags[1].st === 'carried' && flags[1].by === players[0]`, 6000, `flags[1].st`);
    await p.host.ev(`players[0].x = flags[0].hx; players[0].y = flags[0].hy; true`);
    await until(a, `caps[0] === 1 && flags[1].st === 'home'`, 6000, `JSON.stringify(caps)`);
    await p.host.ev(`caps[0] = 2; players[0].x = flags[1].hx; players[0].y = flags[1].hy; true`);
    await until(p.host, `flags[1].st === 'carried'`, 4000, `flags[1].st`);
    await p.host.ev(`players[0].x = flags[0].hx; players[0].y = flags[0].hy; true`);
    await until(a, `state === 'over'`, 8000, `state + ' ' + JSON.stringify(caps)`);
    ok((await a.ev(`card.querySelector('h2').textContent`)).includes('Blau gewinnt'), 'beim Freund (Rot) steht nicht, dass Blau gewonnen hat');
    ok((await p.host.ev(`card.querySelector('h2').textContent`)).includes('Dein Team gewinnt'), 'beim Gastgeber (Blau) steht nicht „Dein Team gewinnt“');
    await a.ev(`leaveOnline(); true`);
    eq(await a.ev(`[mode, flags.length >= 0]`), ['dm', true], 'nach dem Verlassen gilt wieder die eigene Spielart:');
    eq([...p.host.errors, ...a.errors], [], 'Fehler in der Konsole:');
  } finally { await p.close(); }
});

test('Online: Waffenwechsel und Zeitbombe – gemeinsame Waffe, Ansage, Träger, Restzeit und Knall kommen beim Freund an', async () => {
  const p = await party(1);
  try {
    const [a] = p.friends;
    await p.host.ev(`card.querySelector('[data-mode="wechsel"]').click(); setMap('block'); setBots(1); roomChanged(); true`);
    await until(a, `card.textContent.includes('Waffenwechsel')`, 8000, `card.textContent.slice(0, 200)`);
    await p.host.ev(`startMatch(); true`);
    await front(a);
    await until(a, `state === 'play' && net.snapAt > 0`, 15000, `state`);
    eq(await a.ev(`[mode, modeKey, items.every(i => !WPN[i.kind])]`), ['wechsel', 'dm', true], 'beim Freund:');
    const kommt = await p.host.ev(`wechsel.t = 2.5; wechsel.next`);
    await until(a, `wechsel.next === '${kommt}' && wechsel.t < 2.6 && drawAnsage(W / 2, 82) > 0`, 3000, `JSON.stringify(wechsel)`);
    await until(a, `wechsel.w === '${kommt}' && players.every(q => q.wpn === '${kommt}')`, 6000, `JSON.stringify(wechsel)`);
    // Zeitbombe: Robin steckt sie dem Freund zu, sie geht bei ihm hoch
    await p.host.ev(`setMode('bombe'); setBots(1); startMatch(); true`);
    await until(a, `mode === 'bombe' && state === 'play' && time > 0.2 && time < 6`, 15000, `mode + ' ' + state`);
    await p.host.ev(`Object.assign(bombe, { by: players[0], von: null, t: 9 }); players[1].x = players[0].x + 20; players[1].y = players[0].y; true`);
    await until(a, `bombe.by === players[myIdx] && bombe.t > 3`, 4000, `bombe.by && bombe.by.i`);
    await p.host.ev(`Object.assign(bombe, { by: players[1], von: players[0], t: 0.2 }); true`);
    await until(a, `players[0].score === 1 && players[1].score === -1 && !bombe.by`, 4000, `JSON.stringify(players.map(q => q.score))`);
    await p.host.ev(`players[0].score = 2; Object.assign(bombe, { by: players[1], von: players[0], t: 0.05 }); true`);
    await until(a, `state === 'over'`, 9000, `state`);
    ok((await a.ev(`card.textContent`)).includes('Robin hat als Erstes 3 Punkte'), 'Ende beim Freund: ' + await a.ev(`card.textContent.slice(0, 160)`));
    await a.ev(`leaveOnline(); true`); eq(await a.ev(`mode`), 'dm', 'nach dem Verlassen gilt wieder die eigene Spielart:');
    eq([...p.host.errors, ...a.errors], [], 'Fehler in der Konsole:');
  } finally { await p.close(); }
});

// Verzögerung je Richtung in ms (base) plus zufällig bis zu jitter ms, Reihenfolge bleibt erhalten. Beides wird beim Freund
// eingebaut: sein Tab ist vorn, dort laufen Zeitgeber genau – im Hintergrund-Tab des Gastgebers bremst der Browser sie.
const slowLine = (t, base, jitter) => t.ev(`(() => {
  const line = deliver => { let last = 0; return m => { const now = performance.now(), at = Math.max(last + 0.5, now + ${base} + Math.random() * ${jitter}); last = at; setTimeout(() => deliver(m), at - now); }; };
  net.conn.send = line(net.conn.send.bind(net.conn)); onClientData = line(onClientData);
  return true;
})()`);
for (const [base, jitter] of [[80, 0], [60, 120]]) {
  test(`Online: bei ${base}${jitter ? '–' + (base + jitter) : ''} ms Verzögerung je Richtung läuft die eigene Figur ruhig und stimmt am Ende mit dem Gastgeber überein`, async () => {
    const p = await party(1);
    try {
      const [a] = p.friends;
      await slowLine(a, base, jitter);
      await p.host.ev(`setMap('block'); setBots(0); roomChanged(); startMatch(); true`);
      await front(a);
      await until(a, `state === 'play' && net.snapAt > 0 && !players[1].dead && onGround(players[1])`, 20000, `state`);
      await p.host.ev(`(() => { const q = players[1]; q.x = 12 * TS; q.y = 32 * TS + 18; q.vx = q.vy = 0; return true; })()`);   // unten links: Platz nach rechts, Decke darüber
      await sleep(900 + base * 4);
      // Messfühler: gezeichnete Position in jedem Bild, und wie oft der Abgleich den Stand des Gastgebers ganz übernimmt
      await a.ev(`(() => {
        window.S = []; window.ADOPT = 0;
        const r0 = reconcile;
        reconcile = function (q, px, py, svx, svy, wasDead) { r0(q, px, py, svx, svy, wasDead); if (net.hist.length === 0) ADOPT++; };
        (function loop() { const q = players[myIdx]; if (q) S.push([performance.now(), q.x + net.vox, q.y + net.voy, q.dead ? 1 : 0, q.deaths]); requestAnimationFrame(loop); })();
        return true;
      })()`);
      const act = async (js, ms) => { await a.ev(js + '; true'); await sleep(ms); };
      await act(`held.add('KeyD')`, 500);
      await act(`act('jump')`, 450);
      await act(`act('jump')`, 500);
      await act(`held.delete('KeyD'); held.add('KeyA')`, 500);
      await act(`act('jump')`, 600);
      await act(`held.delete('KeyA')`, 600);
      await act(`(() => { const q = players[myIdx]; cam.x = q.x; cam.y = q.y; mouse.x = W / 2 + 60; mouse.y = H / 2 - 200; held.add('Mouse2'); act('hook'); })()`, 900);   // Haken an die Decke
      await act(`held.delete('Mouse2')`, 2200 + (base + jitter) * 6);
      const r = await a.ev(`(() => {
        let jerks = 0, worst = 0;
        for (let k = 1; k < S.length; k++) {
          if (S[k][3] || S[k - 1][3] || S[k][4] !== S[k - 1][4]) continue;                       // Wiedereinstieg ist kein Ruck
          const dt = Math.min(0.1, (S[k][0] - S[k - 1][0]) / 1000), over = Math.hypot(S[k][1] - S[k - 1][1], S[k][2] - S[k - 1][2]) - (1300 * dt + 3);
          if (over > 0) { jerks++; worst = Math.max(worst, over); }                                // schneller als freier Fall = Ruck
        }
        const q = players[myIdx];
        return { bilder: S.length, jerks, worst: Math.round(worst), adopt: ADOPT, rtt: Math.round(net.rtt), x: q.x, y: q.y, dead: q.dead, raus: q.deaths };
      })()`);
      const theirs = await p.host.ev(`[players[1].x, players[1].y, players[1].dead]`);
      ok(r.bilder > 200, 'zu wenige Bilder gemessen: ' + r.bilder);
      ok(r.rtt > base * 1.5, 'die Verzögerung kam nicht an: gemessene Laufzeit ' + r.rtt + ' ms');
      ok(r.jerks <= 4 && r.worst <= 40, `${r.jerks} Rucke, der größte ${r.worst} px (Laufzeit ${r.rtt} ms)`);
      ok(r.adopt <= 5, 'der Abgleich hat ' + r.adopt + '-mal den ganzen Stand übernommen');
      ok(r.dead || theirs[2] || r.raus > 0 || (Math.abs(r.x - theirs[0]) < 12 && Math.abs(r.y - theirs[1]) < 12), `am Ende: eigenes Gerät ${Math.round(r.x)},${Math.round(r.y)} · Gastgeber ${Math.round(theirs[0])},${Math.round(theirs[1])}`);
      eq([...p.host.errors, ...a.errors], [], 'Fehler in der Konsole:');
    } finally { await p.close(); }
  });
}

test('Online: falscher Code gibt eine klare Meldung; Einladungslink tritt direkt bei', async () => {
  const lone = await open();
  try {
    await lone.ev(`openOnline(); joinGame('ZZZZ9'); true`);
    await until(lone, `(card.querySelector('#status') || {}).textContent && card.querySelector('#status').textContent.includes('Kein Spiel')`, 20000, `card.textContent.slice(-120)`);
  } finally { await lone.close(); }
  const host = await open(), code = randomCode(), f = await tab();
  try {
    await host.ev(`openOnline(); hostGame('${code}'); true`);
    await until(host, `net && net.connected && state === 'lobby'`, 20000, `state`);
    await f.go(url('join=' + code));
    await until(f, `typeof net !== 'undefined' && net && net.connected && net.room`, 20000, `typeof card !== 'undefined' && card.textContent.slice(0, 120)`);
    await until(host, `net.clients.length === 1`, 8000, `net.clients.length`);
    ok(!(await f.ev(`location.search`)), 'der Code steht noch in der Adresse');
  } finally { await host.close(); await f.close(); }
});

test('Online: aus der Lobby des Startmenüs (?host / ?join) startet die Runde von selbst, auch wenn der Freund zuerst da ist', async () => {
  const code = randomCode(), f = await tab(), host = await tab();
  try {
    await f.go(url('join=' + code));                       // der Freund ist schneller als der Gastgeber
    await until(f, `typeof state !== 'undefined' && state === 'lobby'`, 8000, `typeof state`);
    await sleep(2500);
    await host.go(url('host=' + code));
    await front(f);
    await until(host, `typeof net !== 'undefined' && net && net.clients.length === 1`, 25000, `typeof card !== 'undefined' && card.textContent.slice(0, 100)`);
    await until(f, `(state === 'count' || state === 'play') && myIdx === 1`, 15000, `state`);
    await until(host, `state === 'count' || state === 'play'`, 5000, `state`);
    ok(!(await host.ev(`location.search`)) && !(await f.ev(`location.search`)), 'der Code steht noch in der Adresse');
    eq([...host.errors, ...f.errors], [], 'Fehler in der Konsole:');
  } finally { await host.close(); await f.close(); }
});

// ---------- Lauf ----------
const todo = cases.filter(c => c.name.toLowerCase().includes(FILTER.toLowerCase()));
let failed = 0;
for (const c of todo) {
  const t0 = Date.now(); allErrors = []; keepFront = null;
  try { await c.fn(); console.log(`ok   ${c.name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
  catch (e) { failed++; const errs = [...new Set(allErrors.flat())]; console.log(`FAIL ${c.name}: ${e.message}`); for (const x of errs) console.log('     Konsole: ' + x); }
}
console.log(failed ? `\n${failed} von ${todo.length} FEHLGESCHLAGEN` : `\nALLE ${todo.length} FÄLLE GRÜN`);
process.exit(failed ? 1 : 0);
