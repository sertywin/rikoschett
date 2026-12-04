// Hakenschlag (hakenschlag.html): Tests mit echten Browser-Tabs.
// Startet Microsoft Edge headless und steuert ihn über das DevTools-Protokoll (Node 24, ohne Pakete).
// Aufruf: node tests/hakenschlag-e2e.mjs <URL von hakenschlag.html> [Name-Filter]
//   lokal:  node tests/hakenschlag-e2e.mjs "file:///D:/%23Claude.Code.Projekte/Rikoschett/hakenschlag.html"
//   live:   node tests/hakenschlag-e2e.mjs "https://sertywin.github.io/rikoschett/hakenschlag.html"
// Die Fälle mit „Online“ im Namen brauchen Internet (PeerJS-Server). Endet mit Code 1, wenn ein Fall scheitert.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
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
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
  proc.kill();
}
let cleaned = false;
function cleanup() {
  if (cleaned) return;
  cleaned = true;
  stopEdge();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
  catch (e) { console.error(`Profil nicht gelöscht: ${profile} (${e.code || e.message})`); }
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(sig, () => process.exit(130));
setTimeout(() => { console.log('ABBRUCH: Zeitlimit 8 Minuten'); process.exit(1); }, 480000);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = (q = '') => q ? BASE + (BASE.includes('?') ? '&' : '?') + q : BASE;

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
  const go = async u => { await call('Page.bringToFront'); await call('Page.navigate', { url: u }); await sleep(1200); };
  const close = () => call('Page.close').catch(() => {});
  return { call, ev, go, close, errors, id: t.id };
}
// Wartet, bis der Ausdruck im Tab wahr ist (höchstens ms), sonst Fehler mit dem letzten Wert von `show`
async function until(t, expr, ms, show = expr) {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) {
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
  window.begin = (map, bots, lvl = 'mittel') => { setHints(false); setMap(map); setBots(bots); setLevel(lvl); startMatch(); countT = -1; state = 'play'; };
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
      gewehre: z.length, mittig: z.every(i => i.x === M.w / 2 && solidAt(i.x - 1, i.y + TS)), freiStehend: M.items.every(i => !solidAt(i.x - 1, i.y)) };
  })`);
  for (const m of r) {
    ok(m.verbunden, m.k + ': nicht alle Luftfelder hängen zusammen');
    ok(m.spawns >= 6 && m.aufBoden, m.k + ': Startplätze fehlen oder schweben');
    ok(m.gewehre === 1 && m.mittig, m.k + ': es muss genau ein Scharfschützengewehr auf der Mittellinie liegen');
    ok(m.freiStehend, m.k + ': ein Aufsammelstück steckt im Block');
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
    me.cd = 0; me.fireBuf = 0.2; step(DT); const voll = me.cd;
    me.has.shotgun = true; me.ammo.shotgun = 10; me.want = 'shotgun'; step(DT);
    return { shotsFired, klick, voll: +voll.toFixed(2), nachWechsel: +me.cd.toFixed(2) };
  })()`);
  ok(r.shotsFired >= 20, 'in 4 s fielen nur ' + r.shotsFired + ' Pistolenschüsse (wird sie leer?)');
  eq(r.klick, 9, 'Klick 0,15 s vor „bereit“ soll einen Schuss auslösen:');
  ok(r.voll > 0.8 && r.nachWechsel <= 0.22, 'Wartezeit nach Wechsel: ' + r.voll + ' -> ' + r.nachWechsel);
});

solo('Haken: hält am Block, rutscht am Klebeband ab, lässt sich im Rücklauf neu werfen', async t => {
  const r = await t.ev(`(() => {
    begin('kaestchen', 1); const me = players[0]; players[1].dead = true; players[1].respawnT = 999;
    // unter dem schwarzen Block oben links (Zeilen 3–4, Spalten 5–10)
    me.x = 7.5 * TS; me.y = 9 * TS; me.vx = me.vy = 0; aim(me, 0, -1); me.hook.st = 'idle';
    me.hookReq = true; held.add('Mouse2'); run(0.2);
    const amBlock = me.hook.st, y0 = me.y; run(0.3); const gezogen = me.y < y0 - 20;
    held.delete('Mouse2'); step(DT); const los = me.hook.st;
    aim(me, 0, -1); me.hookReq = true; held.add('Mouse2'); step(DT); const neu = me.hook.st; held.delete('Mouse2'); run(0.5);
    // Klebeband: Zeilen 8–9, Spalten 1–4, von unten
    me.x = 2.5 * TS; me.y = 12 * TS; me.vx = me.vy = 0; aim(me, 0, -1); me.hook.st = 'idle';
    me.hookReq = true; held.add('Mouse2');
    const seen = new Set(); for (let k = 0; k < 40; k++) { step(DT); seen.add(me.hook.st); } held.delete('Mouse2');
    const amBand = seen.has('grab') ? 'hält' : seen.has('back') ? 'rutscht ab' : 'nichts';
    return { amBlock, gezogen, los, neu, amBand };
  })()`);
  eq(r, { amBlock: 'grab', gezogen: true, los: 'back', neu: 'fly', amBand: 'rutscht ab' });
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
    run(1); aim(me, 0, -1); me.hookReq = true; held.add('Mouse2'); run(1.2); held.delete('Mouse2'); run(1.2);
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
  const h = await t.ev(`card.offsetHeight`);
  ok(h <= 700, 'Menü ist ' + h + ' px hoch');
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

// ---------- Lauf ----------
const todo = cases.filter(c => c.name.toLowerCase().includes(FILTER.toLowerCase()));
let failed = 0;
for (const c of todo) {
  const t0 = Date.now();
  try { await c.fn(); console.log(`ok   ${c.name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
  catch (e) { failed++; console.log(`FAIL ${c.name}: ${e.message}`); }
}
console.log(failed ? `\n${failed} von ${todo.length} FEHLGESCHLAGEN` : `\nALLE ${todo.length} FÄLLE GRÜN`);
process.exit(failed ? 1 : 0);
