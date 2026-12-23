test('2 Panzer: Klassisch – Überlebender bekommt den Punkt', () => {
  G(`modeKey='classic'; mapKind='pillars'; target=99; tankCount=2; newGame(false)`); sim(2);
  G(`hit(players[1])`); sim(3);
  eq(G(`players.map(p=>p.score).join(':')`), '1:0');
});
test('Klassisch: wer als Sieger angesagt ist, behält den Punkt – auch wenn er danach noch stirbt', () => {
  G(`modeKey='classic'; mapKind='pillars'; target=99; tankCount=2; newGame(false); freezeT=0`);
  G(`hit(players[1], players[0])`); sim(1);
  eq(G(`lastRoundWinner`), 0, 'Ansage');
  G(`hit(players[0], players[0])`); sim(2);
  eq(G(`players.map(p=>p.score).join(':')`), '1:0');
  // stirbt er noch vor der Ansage, ist es unentschieden und keiner punktet
  G(`modeKey='classic'; mapKind='pillars'; target=99; tankCount=2; newGame(false); freezeT=0`);
  G(`hit(players[1], players[0])`); sim(0.3); G(`hit(players[0], players[0])`); sim(3);
  eq(G(`players.map(p=>p.score).join(':')`), '0:0');
});
test('2 Panzer: Jagd – auch Selbsttreffer gibt dem anderen den Punkt', () => {
  G(`modeKey='hunt'; target=99; tankCount=2; newGame(false)`); sim(2);
  G(`hit(players[0], players[0])`);
  eq(G(`players[1].score`), 1);
});
test('2 Panzer: Startplätze gespiegelt', () => {
  G(`modeKey='classic'; tankCount=2; newGame(false)`);
  const [a, b] = G(`players.map(p=>[p.x,p.y])`);
  eq(a[0] + b[0], 2 * G('OX') + G('COLS*CS')); eq(a[1] + b[1], 2 * G('OY') + G('ROWS*CS'));
});
test('2 Panzer: KI gegen KI 30 s ohne Fehler', () => {
  G(`modeKey='hunt'; target=99; tankCount=2; newGame(true); aiCtl=[aiNew(0,2), aiNew(1,1)]`); sim(30);
  ok(G(`state`) === 'play');
});
test('6 Panzer: Plätze, Teams, Namen, KI', () => {
  G(`tankCount=6; newGame(true)`);
  eq(G(`players.length`), 6);
  eq(G(`players.map(p=>p.team).join()`), '0,1,2,3,4,5');
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Spieler 1|Computer 1|Computer 2|Computer 3|Computer 4|Computer 5');
  eq(G(`players.map((p,i)=>isAI(i)?1:0).join('')`), '011111');
});
test('4 Panzer zu zweit: Plätze 2–3 KI, Namen Computer 1–2', () => {
  G(`tankCount=4; newGame(false)`);
  eq(G(`players.map((p,i)=>isAI(i)?1:0).join('')`), '0011');
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Spieler 1|Spieler 2|Computer 1|Computer 2');
});
test('Startplätze 3–6: frei, verschieden, ≥ 2 Zellen auseinander', () => {
  for (const n of [3,4,5,6]) for (const m of ['maze','mirror','pillars','fort','rooms']) {
    G(`tankCount=${n}; mapKind='${m}'; newGame(true)`);
    const ps = G(`players.map(p=>[p.x,p.y,hitsWall(p.x,p.y,TR)])`);
    ok(ps.every(p => !p[2]), `${m}/${n}: Startplatz in Wand`);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
      ok(Math.hypot(ps[i][0]-ps[j][0], ps[i][1]-ps[j][1]) >= 2 * G('CS'), `${m}/${n}: Plätze ${i},${j} zu nah`);
  }
});
test('Theme-Wechsel mit 6 Panzern', () => {
  G(`tankCount=6; newGame(true); applyTheme('dark'); applyTheme('light')`);
  eq(new Set(G(`players.map(p=>p.def.color)`)).size, 6);
});
test('Farben: 12 verschiedene je Theme, keine gleich einer Power-up-Farbe', () => {
  for (const th of ['light','dark']) {
    const pc = G(`THEMES.${th}.p.map(x=>x[0])`), pu = G(`Object.values(THEMES.${th}.pups).map(x=>x[0])`);
    eq(new Set(pc).size, 12); ok(pc.every(c => !pu.includes(c)), th);
    for (const a of pc) for (const b of pc) if (a < b) ok(abstand(a, b) >= 15, th + ': zu ähnlich ' + a + '/' + b);
  }
});
test('Panzerzahl wechseln: 6 → 2 → 4', () => {
  for (const n of [6,2,4]) { G(`tankCount=${n}; newGame(true)`); sim(1);
    eq(G(`players.length`), n); eq(G(`aiCtl.length`), n); }
});
test('Festungen ab 3 Panzern: Platz 1/2 in den Burgen', () => {
  for (const n of [3,4,5,6]) {
    G(`tankCount=${n}; mapKind='fort'; newGame(true)`);
    const [c, r] = G(`spawnCell`);
    const cell = i => G(`[(players[${i}].x-OX)/CS|0, (players[${i}].y-OY)/CS|0]`);
    eq(cell(0), [c, r], `n=${n}: Platz 0`);
    eq(cell(1), [G('COLS')-1-c, G('ROWS')-1-r], `n=${n}: Platz 1`);
  }
});

// ---- Task 2: Treffer-Verursacher und Punkte je Modus ----
test('Klassisch 4 Panzer: Abschuss +1, Überlebender +1 Bonus, Selbsttreffer 0', () => {
  G(`modeKey='classic'; target=99; tankCount=4; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`hit(players[1], players[0]); hit(players[2], players[2]); hit(players[3], players[0])`); sim(3);
  eq(G(`players.map(p=>p.score).join(':')`), '3:0:0:0');
});
test('Klassisch 3 Panzer: letzte zwei sterben gleichzeitig', () => {
  G(`modeKey='classic'; target=99; tankCount=3; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`hit(players[2], players[0]); hit(players[0], players[1]); hit(players[1], players[1])`); sim(1);
  eq(G(`lastRoundWinner`), 99);
  sim(2); eq(G(`players.map(p=>p.score).join(':')`), '1:1:0'); eq(G(`state`), 'play');
});
test('Jagd 3 Panzer: Verursacher +1, Selbsttreffer −1 (nicht unter 0), unbekannt 0', () => {
  G(`modeKey='hunt'; target=99; tankCount=3; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`hit(players[1], players[2])`); eq(G(`players[2].score`), 1);
  G(`players[0].score=0; players[0].protT=0; hit(players[0], players[0])`); eq(G(`players[0].score`), 0);
  G(`players[2].protT=0; hit(players[2], null)`); eq(G(`players.map(p=>p.score).join(':')`), '0:0:1');
});
test('Mine und Streubombe nennen den Leger/Werfer als Verursacher', () => {
  G(`modeKey='hunt'; target=99; tankCount=3; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`const m={x:players[1].x,y:players[1].y,owner:players[2],age:2,armed:true}; mines.push(m); explodeMine(m)`);
  eq(G(`players[2].score`), 1);
});
test('Verwirrung trifft alle anderen', () => {
  G(`modeKey='classic'; tankCount=4; newGame(true); freezeT=0; pups=[{x:players[0].x,y:players[0].y,type:'confuse',age:1,life:15}]`); sim(0.05);
  eq(G(`players.map(p=>p.confT>0?1:0).join('')`), '0111');
});
test('Rakete lenkt zum nächsten Gegner mit freier Sicht', () => {
  G(`modeKey='classic'; tankCount=3; newGame(true); freezeT=0; walls=walls.filter(w=>w.border); aiCtl=aiCtl.map(()=>null);
     Object.assign(players[0],{x:200,y:400}); Object.assign(players[1],{x:1100,y:150}); Object.assign(players[2],{x:500,y:400});
     players[0].a=-Math.PI/2; shotId++; spawnBullet(players[0], -Math.PI/2, 'r', 200, 360)`); sim(3);
  ok(!G(`players[2].alive`) && G(`players[1].alive`));
});
test('Hügel 3 Panzer: zwei in der Zone = umkämpft', () => {
  G(`modeKey='koth'; tankCount=3; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null);
     Object.assign(players[0],{x:ZONE.x,y:ZONE.y}); Object.assign(players[2],{x:ZONE.x+20,y:ZONE.y})`); sim(1);
  eq(G(`zoneOwner`), 99);
});

// ---- Task 2 Fix: Sicht von der Rakete aus ----
function rocketSight(n) {
  G(`modeKey='classic'; tankCount=${n}; newGame(true); freezeT=0; walls=walls.filter(w=>w.border); aiCtl=aiCtl.map(()=>null);
     Object.assign(players[0],{x:200,y:600,protT:9}); Object.assign(players[1],{x:700,y:200,protT:0});
     ${n>2?'Object.assign(players[2],{x:1200,y:650,protT:9});':''}
     walls.push({x:330,y:430,w:20,h:200});
     shotId++; const rb=spawnBullet(players[0], 0, 'r', 600, 200); rb.vx=0; rb.vy=100; rb.age=0.4; window.rb=rb`);
  sim(0.2);
  return G(`Math.atan2(rb.vy,rb.vx)`);
}
test('Rakete (3 Panzer): Sicht von der Rakete, nicht vom Besitzer', () => {
  const a = rocketSight(3);
  ok(a < 1.2 || G(`!players[1].alive`), 'Rakete dreht zum Gegner (angle ' + a + ')');
});
test('Rakete (2 Panzer): lenkt trotz verdecktem Besitzer', () => {
  const a = rocketSight(2);
  ok(a < 1.2 || G(`!players[1].alive`), 'Rakete dreht zum Gegner (angle ' + a + ')');
});

test('Zeitraffer: Mensch tot, ≥ 2 KI leben → ×3, sonst ×1', () => {
  G(`modeKey='classic'; tankCount=4; newGame(true); freezeT=0`);
  eq(G(`timeScale()`), 1);
  G(`hit(players[0], players[1])`); eq(G(`timeScale()`), 3);
  G(`modeKey='hunt'`); eq(G(`timeScale()`), 1);
});
test('Zeitraffer: update(1/60) simuliert dreimal', () => {
  G(`modeKey='classic'; target=99; tankCount=6; newGame(true); freezeT=0; hit(players[0], players[1])`);
  G(`window.__n=0; const s=simulate; simulate=(...a)=>{window.__n++; return s(...a)}; update(1/60); simulate=s`);
  eq(G(`window.__n`), 3);
});

// ---- Panzer schieben sich alle gegenseitig ----
test('Panzer schieben sich alle gegenseitig weg (Plätze 3 und 4)', () => {
  G(`modeKey='classic'; target=99; tankCount=4; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null);
     players[3].x=players[2].x; players[3].y=players[2].y`); sim(0.2);
  const d = G(`Math.hypot(players[2].x-players[3].x, players[2].y-players[3].y)`);
  ok(d >= 2 * G('TR') - 1, 'Abstand ' + d.toFixed(1));
});

// ---- Task 4: KI wählt Ziele unter allen Gegnern ----
// Statistische KI-Tests: fester Zufall (Mulberry32) und Spielzeit 0, Aufbau und Simulation in einem Schritt. So hängt
// das Ergebnis weder von der Rechnerlast noch von vorherigen Tests ab (vorher gelegentlich rot auf GitHub, z. B. 8:8).
// Mehrere Partien werden zusammengezählt, damit eine einzelne Ausreißerpartie nicht entscheidet. Liefert je Partie die Punkte.
// mitSaat führt Code im Spiel mit festem Zufall aus und stellt Math.random danach wieder her (auch für ki.test.js).
const mitSaat = (saat, code) => G(`(() => {
  const mr = Math.random; let s = ${saat} >>> 0;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { ${code} } finally { Math.random = mr; } })()`);
const partien = (setup, sekunden, saaten) => saaten.map(saat => mitSaat(saat,
  `time = 0; ${setup}; for (let k = 0, n = Math.round(${sekunden} * 60); k < n; k++) { time += 1 / 60; update(1 / 60); } return players.map(p => p.score);`));
const summe = r => r[0].map((_, i) => r.reduce((a, p) => a + p[i], 0));
test('KI zielt nicht nur auf Menschen: 4 KI, 3 × 90 s, Abschüsse verteilt', () => {
  const s = summe(partien(`modeKey='hunt'; target=999; tankCount=4; newGame(true); aiCtl=players.map((p,i)=>aiNew(i,1))`, 90, [1, 2, 3]));
  const sum = s.reduce((a,b)=>a+b,0);
  ok(sum >= 24, 'zu wenige Abschüsse: ' + s);
  ok(Math.max(...s) <= 0.6 * sum, 'ein Platz dominiert: ' + s);
});
test('KI-Rechenzeit mit 5 KI < 2 ms pro Frame', () => {
  G(`modeKey='hunt'; target=999; tankCount=6; newGame(true)`); sim(2);
  const t0 = performance.now(); sim(10); const ms = (performance.now() - t0) / 600;
  ok(ms < 2, ms.toFixed(2) + ' ms');
});
test('2 Panzer: KI-Stärke unverändert (Schwer gegen Leicht gewinnt klar, 3 × 120 s)', () => {
  const r = partien(`modeKey='hunt'; target=999; tankCount=2; newGame(true); aiCtl=[aiNew(0,2), aiNew(1,0)]`, 120, [1, 2, 3]);
  const [a, b] = summe(r); ok(a > b * 1.5, a + ':' + b + ' (je Partie ' + r.map(x => x.join(':')).join(', ') + ')');
});
// Offenes Feld (nur Rand), 4 Panzer ohne KI-Steuerung an festen Plätzen
function pickSetup(pos) {
  G(`modeKey='hunt'; target=999; tankCount=4; newGame(true); freezeT=0; walls=walls.filter(w=>w.border); aiCtl=aiCtl.map(()=>null); pups=[];
     ${pos.map(([x, y], i) => `Object.assign(players[${i}],{x:${x},y:${y},protT:0,shieldT:0,ghostT:0});`).join('')}
     window.c=aiNew(0,1); aiReset(c); navSync()`);
}
test('KI-Zielwahl: nächster lebender Gegner, Tote zählen nicht', () => {
  pickSetup([[300, 360], [400, 360], [600, 360], [1000, 360]]);
  G(`players[1].alive=false`);
  eq(G(`aiPickTarget(c, players[0]).i`), 2);
});
test('KI-Zielwahl: Schild und Schutz machen ein Ziel unattraktiv', () => {
  pickSetup([[300, 360], [400, 360], [520, 360], [1000, 360]]);
  G(`players[1].shieldT=5`); eq(G(`aiPickTarget(c, players[0]).i`), 2);
  G(`players[1].shieldT=0; players[1].protT=1`); eq(G(`aiPickTarget(c, players[0]).i`), 2);
});
test('KI-Zielwahl: Trägheit – Wechsel erst, wenn ein anderes Ziel > 30 % besser ist', () => {
  pickSetup([[300, 360], [1000, 100], [600, 360], [300, 610]]);
  G(`c.target=players[2]`);
  eq(G(`aiPickTarget(c, players[0]).i`), 2, 'knapp besser: bleibt');
  G(`players[3].y=460`);
  eq(G(`aiPickTarget(c, players[0]).i`), 3, 'deutlich besser: wechselt');
});
test('KI-Zielwahl: Wechsel löscht, was die KI über das alte Ziel wusste', () => {
  pickSetup([[300, 360], [1000, 100], [1100, 600], [400, 360]]);
  G(`players[1].alive=false; c.target=players[3]; c.bb.ex=400; c.bb.ey=360; c.bb.seen=time; c.bb.vis=true;
     players[3].alive=false; players[2].ghostT=5`);
  G(`aiSense(c, players[0], AI_LEVELS[1])`);
  eq(G(`c.target.i`), 2);
  eq(G(`c.bb.shot`), null, 'kein Schuss auf ein unsichtbares Ziel');
  eq(G(`c.bb.goal && c.bb.goal.kind`), 'suchen', 'sucht das neue Ziel statt zum alten zu fahren');
});
// ---- Task 5: Anzeige für viele Panzer ----
const textsOf = code => G(`(() => { const out = [], f = ctx.fillText; ctx.fillText = function (t) { out.push(String(t)); return f.apply(this, arguments); };
  try { ${code} } finally { ctx.fillText = f; } return out; })()`);
test('Anzeige zeichnet 2, 4, 6 Panzer ohne Fehler, auch Endbildschirm', () => {
  for (const n of [2,4,6]) {
    G(`tankCount=${n}; newGame(true); render()`);
    G(`players[0].score=target; state='over'; winner=0; render()`);
  }
  ok(true);
});
test('Endbildschirm nutzt players[].def (Name „Computer 3“)', () => {
  G(`tankCount=5; newGame(true); winner=3; state='over'`);
  eq(G(`players[winner].def.name`), 'Computer 3');
});
test('Panzernummer nur bei mehr als 2 Panzern auf dem Rumpf', () => {
  G(`tankCount=2; newGame(true)`);
  eq(textsOf(`tankBody(players[0]);`).includes('1'), false);
  G(`tankCount=4; newGame(true)`);
  eq(textsOf(`tankBody(players[3]);`).includes('4'), true);
});
test('Mehrspieler-HUD nennt alle Namen, Ende zeigt Rangliste statt „x : y“', () => {
  G(`tankCount=6; newGame(true); state='play'; freezeT=0; players[2].alive=false; players[2].respawnT=2.5`);
  const hud = textsOf(`render();`);
  G(`players.map(p => p.def.name)`).forEach(n => ok(hud.some(t => t.includes(n)), 'Name ' + n));
  ok(hud.some(t => t.includes('zurück in 2.5')), 'Respawn-Anzeige');
  G(`players[1].score=3; players[4].score=7; winner=4; state='over'`);
  const end = textsOf(`render();`);
  ok(!end.some(t => /^\d+ : \d+$/.test(t)), 'kein x : y');
  ok(end.includes('Computer 4'), 'Siegername');
});
test('Fahne/Feuerwerk: ambient läuft mit Sieger 5 bei 6 Panzern', () => {
  G(`tankCount=6; newGame(true); winner=5; state='over'; fwT=0; ambient(0.1)`);
  ok(true);
});
test('Mehrspieler-HUD zeigt Online-Zeile (Rolle, Ping) und Computer-Stufe', () => {
  G(`tankCount=4; newGame(true); state='play'; freezeT=0`);
  const ai = textsOf(`render();`);
  ok(ai.some(t => t.includes('Computer · ' + G(`AI_LEVELS[aiLevel].name`))), 'Computer-Stufe: ' + ai.join('|'));
  G(`window.__net0 = net; net = { role: 'host', connected: true, ping: 42, conn: {} }`);
  try {
    const on = textsOf(`render();`);
    ok(on.some(t => t.includes('du bist')), 'du bist');
    ok(on.some(t => t.includes('42')), 'Ping');
  } finally { G(`net = window.__net0`); }
});

test('TankNext/TankPrev blättern 2–6, dann die Teamaufstellungen', () => {
  G(`state='title'; modeKey='classic'; teamMode=false; tankCount=2`);
  for (let k = 0; k < 4; k++) G(`pressed.add('TankNext'); handleMeta(); pressed.clear()`);
  eq(G(`tankCount`), 6); eq(G(`teamMode`), false);
  G(`pressed.add('TankPrev'); handleMeta(); pressed.clear()`); eq(G(`tankCount`), 5);
  G(`teamMode=false; tankCount=2`);
});
test('Fahnenraub: ohne Teams nie mehr als 2 Panzer', () => {
  G(`state='title'; teamMode=false; tankCount=5; modeKey='hunt'`);
  for (let k = 0; k < 5; k++) { G(`pressed.add('ModeNext'); handleMeta(); pressed.clear()`);
    if (G(`modeKey`) === 'ctf') eq(G(`tankCount`), 2); }
  G(`modeKey='ctf'; teamMode=false; tankCount=2; pressed.add('TankNext'); handleMeta(); pressed.clear()`); eq(G(`tankLabel()`), '2 gegen 2');
  G(`modeKey='ctf'; teamMode=false; tankCount=4; newGame(false)`); eq(G(`players.length`), 2);
});

// ---- Task 7: Online mit bis zu 6 Panzern ----
// Host-Spiel mit verbundenem Freund (Platz 1 = Freund) bauen, einen Schnappschuss aufnehmen
const SNAP_HOST = (setup) => `window.__cap=null; window.__s=netSend; window.__n0=net; netSend=m=>{window.__cap=m};
  net={role:'host',connected:true,conn:{},remoteIn:{thr:0,rot:0,fire:0}}; ${setup}; sendSnap();`;
// Schnappschuss als Freund anwenden; keep = Platzanzahl, auf die players vorher gekürzt wird
const SNAP_CLIENT = (keep, mod = '') => `try { net={role:'client',connected:true,conn:{},gotSnap:false}; players=players.slice(0,${keep});
  ${mod}; applySnap(window.__cap); } finally { netSend=window.__s; net=window.__n0; }`;
test('Schnappschuss mit 6 Panzern: Freund baut 6 Plätze auf', () => {
  try {
    G(SNAP_HOST(`modeKey='classic'; tankCount=6; newGame(false); freezeT=0`));
    G(SNAP_CLIENT(2));
  } finally { G(`netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
  eq(G(`players.length`), 6);
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Spieler 1|Spieler 2|Computer 1|Computer 2|Computer 3|Computer 4');
});
test('Schnappschuss: Kugel von Platz 5 behält Besitzer', () => {
  G(SNAP_HOST(`modeKey='classic'; tankCount=6; newGame(false); freezeT=0; shotId++; spawnBullet(players[5], 0, 'n', 640, 400)`));
  G(SNAP_CLIENT(6));
  eq(G(`bullets.at(-1).owner.i`), 5);
});
test('Schnappschuss: Mine von Platz 4 und Fahnenträger behalten Besitzer', () => {
  G(SNAP_HOST(`modeKey='classic'; tankCount=6; newGame(false); freezeT=0; mines.push({x:300,y:300,owner:players[4],armed:true})`));
  G(SNAP_CLIENT(6));
  eq(G(`mines.at(-1).owner.i`), 4);
});
test('Schnappschuss: ungültige Indizes werden verworfen, nicht geglaubt', () => {
  G(SNAP_HOST(`modeKey='classic'; tankCount=3; newGame(false); freezeT=0; shotId++; spawnBullet(players[2], 0, 'n', 640, 400);
    mines.push({x:300,y:300,owner:players[2],armed:true})`));
  G(SNAP_CLIENT(3, `window.__cap=JSON.parse(JSON.stringify(window.__cap)); const c=window.__cap;
    c.B.push([1,1,0,0,0,1,7,'n'],[1,1,0,0,0,1,-1,'n'],[1,1,0,0,0,1,1.5,'n'],[1,1,0,0,0,1,'x','n']);
    c.M.push([1,1,9,1],[1,1,-2,1],[1,1,null,1]); c.F=[[1,1,8,1,0,1,1],[1,1,-1,1,0,1,1]]; c.wn=42; c.zo=77`));
  eq(G(`bullets.length`), 1); eq(G(`mines.length`), 1);
  eq(G(`flags.map(f=>f.carrier).join()`), ',');
  eq(G(`winner`), -1); eq(G(`zoneOwner`), -1);
});
test('Schnappschuss: ungültige Platzanzahl wird ignoriert', () => {
  G(SNAP_HOST(`modeKey='classic'; tankCount=4; newGame(false); freezeT=0`));
  G(SNAP_CLIENT(4, `window.__cap=JSON.parse(JSON.stringify(window.__cap)); window.__cap.n=99; window.__cap.ai='zz'`));
  eq(G(`players.length`), 4);
});
test('Schnappschuss: Zeitraffer-Hinweis kommt vom Host-Flag, der Freund rafft nicht selbst', () => {
  // Host: beide Menschen tot, mindestens zwei KI leben -> Zeitraffer, Schnappschuss trägt tl=1
  G(SNAP_HOST(`modeKey='classic'; tankCount=4; newGame(false); freezeT=0; state='play'; endT=0; players[0].alive=false; players[1].alive=false`));
  eq(G(`window.__cap.tl`), 1);
  G(`net={role:'client',connected:true,conn:{},gotSnap:false}`);
  try {
    G(`applySnap(window.__cap)`);
    ok(textsOf(`render();`).includes('Zeitraffer'), 'Hinweis beim Freund');
    G(`const c=JSON.parse(JSON.stringify(window.__cap)); c.tl=0; applySnap(c)`);
    ok(!textsOf(`render();`).includes('Zeitraffer'), 'kein Hinweis ohne Flag');
  } finally { G(`netSend=window.__s; net=window.__n0`); }
  // Host ohne Zeitraffer sendet tl=0
  G(SNAP_HOST(`players[0].alive=true`)); eq(G(`window.__cap.tl`), 0); G(`netSend=window.__s; net=window.__n0`);
});
test('Dauerlauf: alle Modi × Karten mit 6 KI je 30 s', () => {
  const fails = [];
  for (const mk of ['classic', 'hunt', 'koth', 'ctf', 'chaos', 'king']) {
    for (const map of ['maze', 'mirror', 'pillars', 'fort', 'rooms']) {
      try {
        G(`modeKey='${mk}'; mapKind='${map}'; target=999; tankCount=6; newGame(true); aiCtl = players.map((p,i)=>aiNew(i,1))`);
        sim(30);
        const st = G(`state`);
        if (st !== 'play') fails.push(mk + '/' + map + ': state=' + st);
      } catch (e) { fails.push(mk + '/' + map + ': ' + (e && e.message)); }
    }
  }
  ok(fails.length === 0, fails.join(' | '));
});
test('Dauerlauf Teams: alle Modi × Karten, 2 gegen 2 und 3 gegen 3 nur mit KI je 20 s', () => {
  const fails = [];
  try {
    for (const n of [4, 6]) for (const mk of ['classic', 'hunt', 'koth', 'ctf', 'chaos', 'king']) {
      for (const map of ['maze', 'mirror', 'pillars', 'fort', 'rooms']) {
        try {
          G(`modeKey='${mk}'; mapKind='${map}'; target=999; teamMode=true; tankCount=${n}; newGame(true); aiCtl = players.map((p,i)=>aiNew(i,1))`);
          sim(20);
          const st = G(`state`);
          if (st !== 'play') fails.push(n + '/' + mk + '/' + map + ': state=' + st);
        } catch (e) { fails.push(n + '/' + mk + '/' + map + ': ' + (e && e.message)); }
      }
    }
  } finally { G(`teamMode=false; tankCount=2; mapKind='maze'; modeKey='classic'`); }
  ok(fails.length === 0, fails.join(' | '));
});

// ---- Abschluss-Review: Fixes ----
test('Klassisch 4 Panzer: Ziel mitten in der Runde beendet sie, späte Abschüsse und Bonus zählen nicht', () => {
  G(`modeKey='classic'; target=5; tankCount=4; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null);
     players[0].score=4; players[2].score=4`);
  G(`hit(players[1], players[0])`);
  eq(G(`players[0].score`), 5);
  ok(G(`endT`) > 0, 'Rundenend-Timer läuft');
  G(`hit(players[0], players[2]); hit(players[3], players[2])`);
  eq(G(`players[2].score`), 4, 'Abschüsse nach der Entscheidung zählen nicht');
  sim(3);
  eq(G(`state`), 'over'); eq(G(`winner`), 0);
  eq(G(`players[2].score`), 4, 'kein Überlebensbonus nach der Entscheidung');
});
test('Klassisch 4 Panzer: liegen zwei über dem Ziel, gewinnt der höhere Punktestand', () => {
  G(`modeKey='classic'; target=5; tankCount=4; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null);
     players[0].score=5; players[2].score=5`);
  G(`hit(players[1], players[2])`);           // Platz 2 → 6, Platz 0 bleibt 5
  eq(G(`lastRoundWinner`), 2, 'checkWin nimmt den höchsten Stand');
  sim(3);
  eq(G(`state`), 'over'); eq(G(`winner`), 2);
  G(`modeKey='classic'; target=5; tankCount=4; newGame(true); players[0].score=5; players[2].score=7; finishRound()`);
  eq(G(`winner`), 2, 'finishRound nimmt den höchsten Stand');
  G(`modeKey='classic'; target=5; tankCount=4; newGame(true); players[1].score=6; players[3].score=6; finishRound()`);
  eq(G(`winner`), 1, 'Gleichstand: kleinerer Platz');
});
test('Schnappschuss: Unentschieden und umkämpft (99) kommen beim Freund an', () => {
  G(SNAP_HOST(`modeKey='koth'; tankCount=2; newGame(false); freezeT=0; lastRoundWinner=NOBODY_SPECIAL; zoneOwner=NOBODY_SPECIAL`));
  G(SNAP_CLIENT(2));
  eq(G(`lastRoundWinner`), 99); eq(G(`zoneOwner`), 99);
  G(SNAP_HOST(`lastRoundWinner=1; zoneOwner=0`)); G(SNAP_CLIENT(2));
  eq(G(`lastRoundWinner`), 1); eq(G(`zoneOwner`), 0);
  G(SNAP_HOST(``));
  G(SNAP_CLIENT(2, `window.__cap=JSON.parse(JSON.stringify(window.__cap)); window.__cap.lw=98; window.__cap.zo='99'`));
  eq(G(`lastRoundWinner`), -1); eq(G(`zoneOwner`), -1);
});
test('Zeitraffer: die Uhr (time) läuft mit der simulierten Zeit', () => {
  const frame = `(() => { const t0 = time; time += 1 / 60; update(1 / 60); return time - t0; })()`;
  G(`modeKey='classic'; target=99; tankCount=6; newGame(true); freezeT=0; hit(players[0], players[1])`);
  eq(G(`timeScale()`), 3);
  const d3 = G(frame);
  ok(Math.abs(d3 - 3 / 60) < 1e-9, 'Zeitraffer: ' + d3);
  G(`newGame(true); freezeT=0`);
  eq(G(`timeScale()`), 1);
  const d1 = G(frame);
  ok(Math.abs(d1 - 1 / 60) < 1e-9, 'ohne Zeitraffer: ' + d1);
});
test('Wiedereinstieg (4 Panzer): weit weg von allen lebenden Gegnern, Blick zur Mitte', () => {
  for (let k = 0; k < 6; k++) {
    G(`modeKey='hunt'; target=999; tankCount=4; newGame(true); freezeT=0; walls=walls.filter(w=>w.border); aiCtl=aiCtl.map(()=>null);
       Object.assign(players[1],{x:90,y:146}); Object.assign(players[2],{x:1190,y:146}); Object.assign(players[3],{x:1190,y:646});
       Object.assign(players[0],{x:190,y:146,alive:false}); respawn(players[0])`);
    const d = G(`Math.min(...players.slice(1).map(q=>Math.hypot(q.x-players[0].x,q.y-players[0].y)))`);
    const best = G(`(() => { let b = 0; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = OX + c*CS + CS/2, y = OY + r*CS + CS/2;
      b = Math.max(b, Math.min(...players.slice(1).map(q=>Math.hypot(q.x-x,q.y-y)))); } return b; })()`);
    ok(d >= 2 * G('CS') && d >= best - 1, `Abstand ${d.toFixed(0)}, bestmöglich ${best.toFixed(0)}`);
    const [c, r, a] = G(`[(players[0].x-OX)/CS|0, (players[0].y-OY)/CS|0, players[0].a]`);
    ok(Math.abs(a - Math.atan2(G('ROWS') / 2 - 0.5 - r, G('COLS') / 2 - 0.5 - c)) < 1e-9, 'Blick zur Mitte');
  }
});
test('Startplätze 3 Panzer: oben links, oben rechts, unten Mitte', () => {
  G(`tankCount=3; mapKind='pillars'; newGame(true)`);
  const cells = G(`players.map(p=>[(p.x-OX)/CS|0, (p.y-OY)/CS|0])`);
  ok(cells[0][0] <= 1 && cells[0][1] <= 1, 'Platz 0: ' + cells[0]);
  ok(cells[1][0] >= 10 && cells[1][1] <= 1, 'Platz 1: ' + cells[1]);
  ok(cells[2][0] >= 4 && cells[2][0] <= 7 && cells[2][1] >= 4, 'Platz 2: ' + cells[2]);
});
test('Klassisch: Modustext passt zur Panzerzahl', () => {
  G(`state='title'; modeKey='classic'; tankCount=2`);
  ok(G(`modeDesc()`).includes('überlebt, punktet'), G(`modeDesc()`));
  G(`tankCount=4`);
  ok(G(`modeDesc()`).includes('Jeder Abschuss zählt'), G(`modeDesc()`));
  ok(textsOf(`render();`).includes(G(`modeDesc()`)), 'Menü zeigt modeDesc()');
});
test('Fahnenraub-Blättern merkt sich die Panzerzahl (5 → 2 → 5)', () => {
  G(`state='title'; modeKey='koth'; tankCount=5`);
  G(`pressed.add('ModeNext'); handleMeta(); pressed.clear()`); eq(G(`modeKey`), 'ctf'); eq(G(`tankCount`), 2);
  G(`pressed.add('ModeNext'); handleMeta(); pressed.clear()`); eq(G(`modeKey`), 'chaos'); eq(G(`tankCount`), 5);
  G(`pressed.add('ModePrev'); handleMeta(); pressed.clear(); pressed.add('ModePrev'); handleMeta(); pressed.clear()`);
  eq(G(`modeKey`), 'koth'); eq(G(`tankCount`), 5);
});

// ---- König ----
// Spiel im Modus König ohne KI aufsetzen; Krone und Panzer lassen sich dann gezielt platzieren
const KING = (n = 3, extra = '') => G(`modeKey='king'; mapKind='pillars'; target=30; tankCount=${n}; newGame(true);
  aiCtl=aiCtl.map(()=>null); freezeT=0; walls=walls.filter(w=>w.border); ${extra}`);
test('König: Krone liegt zu Beginn frei, nahe der Feldmitte und nicht in einer Wand', () => {
  for (const m of ['maze', 'mirror', 'pillars', 'fort', 'rooms']) {
    G(`modeKey='king'; mapKind='${m}'; tankCount=4; newGame(true)`);
    ok(G(`crown && crown.holder === null`), m + ': Krone hat schon einen Träger');
    ok(!G(`hitsWall(crown.x, crown.y, 10)`), m + ': Krone in Wand');
    ok(G(`Math.hypot(crown.x - (OX + COLS*CS/2), crown.y - (OY + ROWS*CS/2)) <= 1.5*CS`), m + ': Krone zu weit von der Mitte');
  }
});
test('König: Krone startet fair – frei in der Mitte, sonst nicht immer auf derselben Seite', () => {
  KING(2);
  G(`crown = { holder: null, ...crownHome() }`);
  eq(G(`[crown.x, crown.y]`), G(`[OX + COLS*CS/2, OY + ROWS*CS/2]`), 'ohne Wände genau in der Mitte');
  for (const m of ['maze', 'mirror']) {
    let left = 0, right = 0;
    for (let k = 0; k < 30; k++) {
      G(`modeKey='king'; mapKind='${m}'; tankCount=2; newGame(true)`);
      const x = G(`crown.x - (OX + COLS*CS/2)`);
      if (x < -1) left++; else if (x > 1) right++;
    }
    ok(left <= 24 && right <= 24, `${m}: Krone ${left}× links, ${right}× rechts`);
  }
});
test('König: Krone aufnehmen, dann 1 Punkt pro Sekunde, Abschüsse zählen nicht', () => {
  KING(3, `Object.assign(players[0], {x: crown.x, y: crown.y})`);
  sim(0.1);
  eq(G(`crown.holder && crown.holder.i`), 0);
  sim(3);
  const s = G(`players[0].score`); ok(s >= 2 && s <= 3, 'Punkte nach 3 s: ' + s);
  G(`hit(players[2], players[1])`); eq(G(`players[1].score`), 0);
});
test('König: Wer den König abschießt, bekommt die Krone nicht – sie liegt frei, bis jemand hinfährt', () => {
  KING(3, `Object.assign(players[0], {x: crown.x, y: crown.y})`); sim(0.1);
  G(`players[0].x += 40; window.__kx = players[0].x; window.__ky = players[0].y; Object.assign(players[1], {x: 100, y: 150}); hit(players[0], players[1])`);
  ok(G(`crown.holder === null && Math.abs(crown.x - __kx) < 1 && Math.abs(crown.y - __ky) < 1`), 'Krone nicht an der Todesstelle');
  sim(1);
  ok(G(`crown.holder === null && players.every(p => p.score === 0)`), 'Krone liegt nicht frei oder gibt Punkte');
  G(`Object.assign(players[1], {x: crown.x - 20, y: crown.y})`); sim(0.1);
  eq(G(`crown.holder && crown.holder.i`), 1, 'der Schütze kann sie nicht einsammeln');
});
test('König: niemand steigt direkt neben der freien Krone wieder ein', () => {
  for (const n of [2, 3]) {
    KING(n);
    for (let k = 0; k < 40; k++) {
      G(`crown.holder = null; crown.x = OX + 1.5 * CS; crown.y = OY + 2.5 * CS; Object.assign(players[1], {x: 1150, y: 600}); respawn(players[0])`);
      const d = G(`Math.hypot(players[0].x - crown.x, players[0].y - crown.y)`);
      ok(d >= 250 - 1, n + ' Panzer: Einstieg ' + Math.round(d) + ' px neben der Krone');
    }
  }
});
test('König: Selbsttreffer oder unbekannter Verursacher – die Krone fällt an Ort und Stelle', () => {
  KING(3, `Object.assign(players[0], {x: crown.x, y: crown.y})`); sim(0.1);
  G(`players[0].x += 40; window.__kx = players[0].x; window.__ky = players[0].y; hit(players[0], players[0])`);
  ok(G(`crown.holder === null && Math.abs(crown.x - window.__kx) < 1 && Math.abs(crown.y - window.__ky) < 1`), 'Krone nicht an der Todesstelle');
  KING(3, `Object.assign(players[1], {x: crown.x, y: crown.y})`); sim(0.1);
  G(`hit(players[1], null)`); ok(G(`crown.holder === null`), 'unbekannter Verursacher: Krone hätte fallen müssen');
});
test('König: Ziel erreicht → Spiel vorbei, König gewinnt', () => {
  KING(3, `Object.assign(players[2], {x: crown.x, y: crown.y}); players[2].score = 29`);
  sim(1.3); eq(G(`lastRoundWinner`), 2);
  sim(3); eq(G(`state`), 'over'); eq(G(`winner`), 2);
});
test('König: Computer holen eine freie Krone', () => {
  // offenes Feld, ein Computer-Panzer 2 Zellen von der Krone; die anderen stehen weit weg, still und unsichtbar (Geist), damit er nicht zielt, sondern zur Krone fährt
  KING(3, `aiCtl[0]=aiNew(0,1); Object.assign(players[0], {x: crown.x - 2*CS, y: crown.y, a: 0});
    Object.assign(players[1], {x: OX+30, y: OY+30, ghostT: 99}); Object.assign(players[2], {x: OX+COLS*CS-30, y: OY+ROWS*CS-30, ghostT: 99})`);
  ok(G(`crown.holder === null`), 'Krone muss anfangs frei sein');
  sim(6);
  ok(G(`crown.holder !== null || players.some(p => p.score > 0)`), 'nach 6 s hat der nahe Computer die Krone nicht geholt');
});
test('König: Computer nehmen bevorzugt den König ins Visier', () => {
  KING(3, `Object.assign(players[0], {x: 640, y: 400}); Object.assign(players[1], {x: 440, y: 400}); Object.assign(players[2], {x: 840, y: 400});
    crown.holder = players[2]`);
  ok(G(`aiTargetScore(players[0], players[2]) > aiTargetScore(players[0], players[1])`), 'König ist nicht attraktiver');
  // in anderen Modi zählt die Krone nicht
  G(`modeKey='hunt'`);
  ok(G(`Math.abs(aiTargetScore(players[0], players[2]) - aiTargetScore(players[0], players[1])) < 1e-9`), 'Krone wirkt außerhalb von König');
});
test('König online: Schnappschuss überträgt Träger und Lage der Krone', () => {
  try {
    G(SNAP_HOST(`modeKey='king'; tankCount=4; newGame(false); freezeT=0; crown.holder = players[3]`));
    G(SNAP_CLIENT(4));
    eq(G(`crown && crown.holder && crown.holder.i`), 3);
    G(SNAP_HOST(`crown.holder = null; crown.x = 500; crown.y = 300`));
    G(SNAP_CLIENT(4, `window.__cap=JSON.parse(JSON.stringify(window.__cap))`));
    ok(G(`crown.holder === null && crown.x === 500 && crown.y === 300`), 'freie Krone falsch übertragen');
    G(SNAP_HOST(`crown.holder = players[1]`));
    G(SNAP_CLIENT(4, `window.__cap=JSON.parse(JSON.stringify(window.__cap)); window.__cap.K[0] = 17`));
    ok(G(`crown.holder === null`), 'ungültiger Träger-Index wurde übernommen');
  } finally { G(`netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
});

// ---- Spuren ----
const SPUR = (o, code) => G(`(() => { const alt = localStorage.getItem('rikoschett-spuren'), n0 = net, s0 = netSend; localStorage.setItem('rikoschett-spuren', '${JSON.stringify(o)}'); spurIch = spurLesen();
  try { return (() => { ${code} })(); } finally { net = n0; netSend = s0; notice = null; menu = null; alt === null ? localStorage.removeItem('rikoschett-spuren') : localStorage.setItem('rikoschett-spuren', alt); spurIch = spurLesen(); } })()`);
const JAGD = `modeKey='hunt'; teamMode=false; tankCount=3; target=30; newGame(true); freezeT=0;`;
test('Spuren: Abschüsse, Abpraller-Treffer und Siege zählen nur für den eigenen Panzer', () => {
  eq(SPUR({}, `${JAGD} hit(players[1], players[0], 2); hit(players[2], players[0]); return [spurIch.kills, spurIch.banden, spurIch.siege]`), [2, 1, 0]);
  eq(SPUR({}, `${JAGD} hit(players[0], players[1], 1); hit(players[2], players[1], 1); return [spurIch.kills, spurIch.banden]`), [0, 0], 'fremde Treffer zählen');
  eq(SPUR({}, `${JAGD} hit(players[0], players[0], 1); return spurIch.kills`), 0, 'Selbsttreffer zählt');
  eq(SPUR({}, `${JAGD} players[1].shieldT = 5; hit(players[1], players[0], 1); return spurIch.kills`), 0, 'Treffer auf den Schild zählt');
  eq(SPUR({}, `${JAGD} players[0].score = 30; finishRound(); return [state, spurIch.siege]`), ['over', 1]);
  eq(SPUR({}, `${JAGD} players[1].score = 30; finishRound(); return [state, spurIch.siege]`), ['over', 0], 'Sieg des Computers zählt');
});
test('Spuren: ein echter Abpraller kommt als Abpraller an', () => {
  const r = SPUR({}, `${JAGD} walls = walls.filter(w => w.border); renderWalls(); aiCtl = aiCtl.map((c, i) => i ? c : null);
    Object.assign(players[0], { x: 200, y: 300 }); Object.assign(players[1], { x: 200, y: 500, protT: 0 }); Object.assign(players[2], { x: 1200, y: 650 });
    shotId++; const b = spawnBullet(players[0], Math.PI / 2 * 3, 'n', 200, 200); b.age = 0; players[0].x = 400;
    for (let i = 0; i < 200 && players[1].alive; i++) updBullets(1 / 60);
    return [players[1].alive, spurIch.kills, spurIch.banden]`);
  eq(r, [false, 1, 1]);
});
test('Spuren: freischalten legt die erste gleich an, eigene Wahl bleibt, gesperrte lassen sich nicht wählen', () => {
  eq(SPUR({ kills: 9 }, `${JAGD} spurTreffer(0, 0); return [spurIch.spur, notice && notice.text, JSON.parse(localStorage.getItem('rikoschett-spuren')).kills]`), ['funken', 'Neue Spur: Funken', 10]);
  eq(SPUR({ kills: 9, gewaehlt: true }, `${JAGD} spurTreffer(0, 0); return [spurIch.spur, !!notice]`), [null, true], '„Keine“ wurde überschrieben');
  eq(SPUR({ kills: 10 }, `return [spurWaehlen('flammen'), spurWaehlen('funken'), spurIch.spur, spurWaehlen('keine'), spurIch.spur, spurWaehlen('__proto__')]`), [false, true, 'funken', true, null, false]);
  eq(SPUR({ kills: -3, banden: 'x', siege: 1.5, spur: 'regenbogen' }, `return [spurIch.kills, spurIch.banden, spurIch.siege, spurIch.spur]`), [0, 0, 0, null], 'kaputter Speicher');
});
test('Spuren online: Gastgeber verteilt, prüft fremde Angaben und lässt Computer ohne Spur', () => {
  const r = SPUR({ kills: 10, spur: 'funken', gewaehlt: true }, `const raus = []; netSend = m => raus.push(m);
    const c = { slot: 1, send() {} }; net = { role: 'host', connected: true, started: true, guests: new Map([[1, c]]), remoteIns: { 1: {} }, n: 2, code: 'AAAAA' };
    modeKey = 'hunt'; teamMode = false; tankCount = 3; newGame(false);
    onNetData({ t: 'sp', s: 'flammen' }, c); const a = [spurVon(0), spurVon(1), spurVon(2)];
    onNetData({ t: 'sp', s: 'constructor' }, c); const b = spurVon(1);
    return [a, b, raus.filter(m => m.t === 'sp').length >= 3]`);
  eq(r, [['funken', 'flammen', null], null, true]);
  eq(SPUR({}, `net = { role: 'client', connected: true, me: 1 }; onNetData({ t: 'sp', l: ['blitz', 'böse', null] }, {}); return net.spuren`), ['blitz', null, null]);
});
test('Spuren online: eine mitten in der Partie freigeschaltete Spur geht gleich an alle', () => {
  eq(SPUR({ kills: 9 }, `${JAGD} const raus = []; netSend = m => raus.push(m); net = { role: 'client', connected: true, me: 1 }; aiCtl = []; spurTreffer(1, 0); return raus`), [{ t: 'sp', s: 'funken' }]);
  eq(SPUR({ kills: 9 }, `${JAGD} netSend = () => {}; net = { role: 'host', connected: true, guests: new Map(), remoteIns: {} }; spurTreffer(0, 0); return spurVon(0)`), 'funken');
  eq(SPUR({ kills: 9, gewaehlt: true }, `${JAGD} const raus = []; netSend = m => raus.push(m); net = { role: 'client', connected: true, me: 1 }; aiCtl = []; spurTreffer(1, 0); return raus`), [], 'eigene Wahl überschrieben');
});
test('Spuren online: der Freund zählt seine Abschüsse und seinen Sieg aus dem Schnappschuss', () => {
  try {
    G(SNAP_HOST(`modeKey='hunt'; teamMode=false; tankCount=2; newGame(false); freezeT=0; netRec = true; net.connected = true; hit(players[0], players[1], 1); netRec = false`));
    const ev = G(`window.__cap.E.filter(e => e[0] === 'k')`);
    eq(ev, [['k', 1, 1]]);
    eq(SPUR({}, `state = 'play'; net = { role: 'client', connected: true, me: 1, conn: {} }; const m = JSON.parse(JSON.stringify(window.__cap)); applySnap(m); const a = [spurIch.kills, spurIch.banden];
      applySnap({ ...m, E: [], st: 'over', wn: 1 }); applySnap({ ...m, E: [], st: 'over', wn: 1 }); return [...a, spurIch.siege]`), [1, 1, 1]);
  } finally { G(`netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0; netRec=false; state='title'; genMaze()`); }
});
test('Spuren: alle lassen sich malen, ein Geist zieht keine, nach dem Wiedereinstieg kein Strich quer übers Feld', () => {
  const r = SPUR({ kills: 99, banden: 999, siege: 99, gewaehlt: true }, `${JAGD} const t0 = time, n = [];
    for (const k of SPUR_KEYS.filter(k => k !== 'keine')) { spurIch.spur = k; spurBahn = []; players[0].ghostT = 0;
      for (let i = 0; i < 12; i++) { players[0].x = 300 + i * 6; players[0].y = 300; time += 0.02; drawSpuren(); }
      n.push(spurBahn[0].length); players[0].x = 900; drawSpuren(); }
    players[0].ghostT = 5; const g0 = spurBahn[0].length; players[0].x = 950; drawSpuren(); n.push(spurBahn[0].length - g0); time = t0; return n`);
  eq(r, [12, 12, 12, 12, 12, 0]);
});
test('Spuren: Fenster zeigt alle sechs, ein Klick wählt, gesperrte nehmen keinen Klick an (quer und hochkant)', () => {
  const r = SPUR({ kills: 10 }, `state = 'title'; menu = 'spuren'; render();
    const c = hotspots.map(h => h.code).filter(c => c.startsWith('Spur:')).sort(); pressed.add('Spur:funken'); handleMeta(); pressed.clear(); return [c, spurIch.spur, menu]`);
  eq(r, [['Spur:funken', 'Spur:keine'], 'funken', 'spuren']);
  const hoch = SPUR({ kills: 10, banden: 999, siege: 99 }, `state = 'title'; menu = 'spuren'; drawMenuHoch(); const n = hotspots.filter(h => h.code.startsWith('Spur:')).length; hotspots = []; return n`);
  ok(hoch >= 2, 'hochkant keine Kacheln: ' + hoch);
});

test('Teams: 3 gegen 3 – Teams, Farben, Namen', () => {
  G(`modeKey='classic'; teamMode=true; tankCount=6; newGame(true)`);
  eq(G(`players.map(p=>p.team).join('')`), '010101');
  eq(new Set(G(`players.filter(p=>p.team===0).map(p=>p.def.color)`)).size, 1);
  ok(G(`players[2].def.color === players[0].def.color && players[3].def.color === players[1].def.color`), 'Teamfarben');
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Spieler 1|Computer 1|Computer 2|Computer 3|Computer 4|Computer 5');
  G(`teamMode=false; tankCount=2`);
});
test('Teams: Startplätze – Blau links, Rot rechts, frei', () => {
  for (const m of ['maze','mirror','pillars','fort','rooms']) for (const n of [4, 6]) {
    G(`teamMode=true; tankCount=${n}; mapKind='${m}'; modeKey='classic'; newGame(true)`);
    const ps = G(`players.map(p=>[p.x, p.team, hitsWall(p.x,p.y,TR)])`), mid = G(`OX + COLS*CS/2`);
    ok(ps.every(([x, t, w]) => !w && (t === 0 ? x < mid : x > mid)), m + '/' + n);
  }
  G(`teamMode=false; tankCount=2; mapKind='maze'`);
});
test('Teams: Menü blättert 2…6, 2 gegen 2, 3 gegen 3; Fahnenraub nur 2 / Teams', () => {
  G(`state='title'; modeKey='classic'; teamMode=false; tankCount=6`);
  G(`pressed.add('TankNext'); handleMeta(); pressed.clear()`); eq(G(`tankLabel()`), '2 gegen 2');
  G(`pressed.add('TankNext'); handleMeta(); pressed.clear()`); eq(G(`tankLabel()`), '3 gegen 3');
  G(`pressed.add('TankNext'); handleMeta(); pressed.clear()`); eq(G(`tankLabel()`), '2');
  G(`modeKey='ctf'; teamMode=false; tankCount=2; pressed.add('TankNext'); handleMeta(); pressed.clear()`); eq(G(`tankLabel()`), '2 gegen 2');
  G(`pressed.add('TankNext'); handleMeta(); pressed.clear()`); eq(G(`tankLabel()`), '3 gegen 3');
  G(`modeKey='ctf'; teamMode=true; tankCount=6; newGame(false)`); eq(G(`players.length`), 6);
  G(`modeKey='ctf'; teamMode=false; tankCount=5; newGame(false)`); eq(G(`players.length`), 2);
  G(`modeKey='classic'; teamMode=false; tankCount=2; state='title'`);
});
test('Teams: Theme-Wechsel und Rückkehr zu jeder gegen jeden', () => {
  G(`teamMode=true; tankCount=4; modeKey='classic'; newGame(true); applyTheme('dark')`);
  ok(G(`players[2].def.color === players[0].def.color`), 'dunkel: Teamfarbe');
  G(`applyTheme('light'); teamMode=false; tankCount=4; newGame(true)`);
  eq(G(`players.map(p=>p.team).join('')`), '0123'); eq(new Set(G(`players.map(p=>p.def.color)`)).size, 4);
  G(`tankCount=2`);
});

test('Teams: Kugel eines Mitspielers fliegt durch, eigene trifft', () => {   // Review Focus 4
  G(`teamMode=true; tankCount=4; modeKey='hunt'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null);
     walls=walls.filter(w=>w.border); Object.assign(players[2],{x:640,y:400,protT:0,shieldT:0}); Object.assign(players[0],{x:300,y:200});
     shotId++; const b=spawnBullet(players[0], 0, 'n', 600, 400); b.age=1`); sim(0.3);
  ok(G(`players[2].alive`), 'Mitspieler getroffen');
  G(`shotId++; const b2=spawnBullet(players[2], 0, 'n', 600, 400); b2.age=1`); sim(0.3);
  ok(!G(`players[2].alive`), 'eigene Kugel trifft nicht');
});
test('Teams: Laser und Minen verschonen Mitspieler', () => {
  G(`teamMode=true; tankCount=4; modeKey='hunt'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null); walls=walls.filter(w=>w.border);
     Object.assign(players[0],{x:200,y:400,a:0}); Object.assign(players[2],{x:500,y:400,protT:0}); Object.assign(players[1],{x:800,y:400,protT:0,shieldT:0});
     players[0].weapon='laser'; players[0].ammo=1; players[0].cd=0; pressed.add('Space'); update(1/60); pressed.clear()`);
  ok(G(`players[2].alive && !players[1].alive`), 'Laser: Mitspieler verschont, Gegner getroffen');
  G(`newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null); Object.assign(players[2],{x:600,y:400,protT:0}); Object.assign(players[1],{x:640,y:400,protT:0,shieldT:0});
     const m={x:620,y:400,owner:players[0],age:2,armed:true}; mines.push(m); explodeMine(m)`);
  ok(G(`players[2].alive && !players[1].alive`), 'Mine: Mitspieler verschont');
});
test('Ohne Teams treffen Kugeln weiterhin jeden', () => {
  G(`teamMode=false; tankCount=4; modeKey='hunt'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null); walls=walls.filter(w=>w.border);
     Object.assign(players[2],{x:640,y:400,protT:0,shieldT:0}); shotId++; const b=spawnBullet(players[0], 0, 'n', 600, 400); b.age=1`); sim(0.3);
  ok(!G(`players[2].alive`), 'Treffer fehlt ohne Teams');
});

// ---- Teams: Punkte in allen Modi ----
test('Teams Klassisch: Team mit Überlebenden bekommt den Punkt', () => {
  G(`teamMode=true; tankCount=4; modeKey='classic'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`hit(players[1], players[0]); hit(players[0], players[3])`);   // Blau: noch Platz 2, Rot: noch Platz 3
  ok(G(`endT <= 0`), 'Runde endet zu früh');
  G(`hit(players[3], players[2])`); sim(3);
  eq(G(`captain(0).score + ':' + captain(1).score`), '1:0');
});
test('Teams Jagd: Abschuss zählt fürs Team, auch wenn der Kapitän tot ist', () => {   // Review Focus 3
  G(`teamMode=true; tankCount=4; modeKey='hunt'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  G(`hit(players[0], players[1]); hit(players[3], players[2])`);
  eq(G(`captain(0).score + ':' + captain(1).score`), '1:1');
});
test('Teams Hügel: zwei aus einem Team in der Zone = Fortschritt, gemischt = umkämpft', () => {
  G(`teamMode=true; tankCount=4; modeKey='koth'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null);
     Object.assign(players[0],{x:ZONE.x-15,y:ZONE.y}); Object.assign(players[2],{x:ZONE.x+15,y:ZONE.y})`); sim(4.2);
  eq(G(`captain(0).score`), 1);
  G(`Object.assign(players[1],{x:ZONE.x,y:ZONE.y+20})`); sim(0.2); eq(G(`zoneOwner`), 99);
});
test('Teams König: Sekunden des Königs zählen fürs Team', () => {
  G(`teamMode=true; tankCount=4; modeKey='king'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null);
     Object.assign(players[3],{x:crown.x,y:crown.y})`); sim(2.1);
  ok(G(`captain(1).score`) >= 2, 'Team Rot hat keine Punkte'); eq(G(`players[3].score`), 0);
});
test('Teams Fahnenraub: Mitspieler erobert die gegnerische Fahne für sein Team', () => {
  G(`teamMode=true; tankCount=4; modeKey='ctf'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  eq(G(`flags.length`), 2);
  G(`Object.assign(players[2],{x:flags[1].x,y:flags[1].y})`); sim(0.1);
  ok(G(`flags[1].carrier === players[2]`), 'Fahne nicht geklaut');
  G(`Object.assign(players[2],{x:flags[0].hx,y:flags[0].hy})`); sim(0.1);
  eq(G(`captain(0).score`), 1);
});
test('Teams: Kopfzeile zeigt Team Blau und Team Rot mit Teampunkten', () => {
  const t = textsOf(`teamMode=true; tankCount=6; modeKey='hunt'; target=15; newGame(true); captain(0).score=9; captain(1).score=11; render()`);
  ok(t.some(s => s.includes('Blau')) && t.some(s => s.includes('Rot')), 'Teamnamen fehlen');
  ok(t.includes('9') && t.includes('11'), 'Teampunkte 9 / 11 fehlen: ' + t.join('|'));
  eq(t.filter(s => s === '/ 15').length, 2, 'Ziel „/ 15“ je Team');
  G(`target=5`);
});
test('Teams: Rundenbanner und Endbildschirm nennen das Team', () => {
  const t1 = textsOf(`teamMode=true; tankCount=4; modeKey='classic'; newGame(true); freezeT=0; lastRoundWinner=1; endT=1; render()`);
  ok(t1.some(s => s.includes('Rot')), 'Banner ohne Team');
  const t2 = textsOf(`state='over'; winner=0; render()`);
  ok(t2.some(s => s.includes('Blau')), 'Endbildschirm ohne Team');
});

// ---- Task 5 (Teams): Online ----
test('Teams online: Freund baut 3 gegen 3 mit Teams und Teamfarben auf', () => {
  try {
    G(SNAP_HOST(`modeKey='hunt'; teamMode=true; tankCount=6; newGame(false); freezeT=0`));
    G(SNAP_CLIENT(2));
    ok(G(`teamMode`), 'teamMode fehlt beim Freund');
    eq(G(`players.map(p=>p.team).join('')`), '010101');
    ok(G(`players[4].def.color === players[0].def.color`), 'Teamfarbe beim Freund');
  } finally { G(`teamMode=false; netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
});
test('Teams online: Freund mit lokalem teamMode=true übernimmt Nicht-Team-Schnappschuss', () => {
  try {
    G(SNAP_HOST(`teamMode=false; modeKey='classic'; tankCount=3; newGame(false); freezeT=0`));
    G(SNAP_CLIENT(2, `teamMode=true`));
    eq(G(`teamMode`), false);
    eq(G(`players.map(p=>p.team).join('')`), '012');
  } finally { G(`teamMode=false; netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
});
test('Teams online: ungültiges tm wird ignoriert', () => {
  try {
    for (const bad of [`'x'`, `2`, `'1'`]) {
      G(SNAP_HOST(`teamMode=false; modeKey='classic'; tankCount=3; newGame(false); freezeT=0`));
      G(SNAP_CLIENT(3, `teamMode=true; window.__cap=JSON.parse(JSON.stringify(window.__cap)); window.__cap.tm=${bad}`));
      eq(G(`teamMode`), true, 'tm=' + bad);
    }
  } finally { G(`teamMode=false; netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
});

// ---- Task 5 Fix: Menüwahl des Freundes bleibt erhalten ----
const FRIEND_LEAVES = (menuTeam, menuCount, snapMod = '') => `try { net={role:'client',connected:true,conn:{send(){},close(){}},gotSnap:false}; players=players.slice(0,2);
  teamMode=${menuTeam}; tankCount=${menuCount}; ${snapMod}; applySnap(window.__cap); }
  catch (e) { net=window.__n0; throw e; }`;
test('Teams online: Freund verlässt 3 gegen 3, lokale Wahl (2, ohne Teams) bleibt', () => {
  try {
    G(SNAP_HOST(`modeKey='hunt'; teamMode=true; tankCount=6; newGame(false); freezeT=0`));
    G(FRIEND_LEAVES(false, 2));
    ok(G(`teamMode`), 'während des Spiels zeigt der Freund das Team des Gastgebers');
    G(`leaveOnline()`);
    eq(G(`teamMode`), false); eq(G(`tankCount`), 2); eq(G(`tankLabel()`), '2');
  } finally { G(`teamMode=false; netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
});
test('Teams online: nach dem Verlassen startet der Freund (4 Panzer) kein Teamspiel', () => {
  try {
    G(SNAP_HOST(`modeKey='hunt'; teamMode=true; tankCount=6; newGame(false); freezeT=0`));
    G(FRIEND_LEAVES(false, 4));
    G(`leaveOnline()`);
    G(`modeKey='classic'; newGame(false)`);
    eq(G(`players.map(p=>p.team).join('')`), '0123');
  } finally { G(`teamMode=false; tankCount=2; netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
});
test('Teams online: gültiges tm bei ungültigem n/ai ändert nichts', () => {
  try {
    G(SNAP_HOST(`teamMode=false; modeKey='classic'; tankCount=4; newGame(false); freezeT=0`));
    G(SNAP_CLIENT(4, `teamMode=true; window.__cap=JSON.parse(JSON.stringify(window.__cap)); window.__cap.tm=0; window.__cap.n=99; window.__cap.ai='zz'`));
    eq(G(`teamMode`), true); eq(G(`players.length`), 4);
  } finally { G(`teamMode=false; netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
});

// ---- Task 6 (Teams): Wiedereinstieg Fahnenraub, Hügel-Fortschritt ----
test('Teams Fahnenraub: Mitspieler steigt an der Basis seines Teams wieder ein', () => {
  G(`teamMode=true; tankCount=4; modeKey='ctf'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  eq(G(`players[2].team`), 0);
  G(`Object.assign(players[2],{x:flags[1].x,y:flags[1].y}); players[2].protT=0; players[2].shieldT=0; hit(players[2], players[1])`);
  ok(!G(`players[2].alive`), 'Mitspieler lebt noch');
  sim(8);
  ok(G(`players[2].alive`), 'kein Wiedereinstieg');
  eq(G(`[(players[2].x-OX)/CS|0, (players[2].y-OY)/CS|0]`), G(`[(flags[0].hx-OX)/CS|0, (flags[0].hy-OY)/CS|0]`), 'nicht an der Blau-Basis');
  G(`teamMode=false; tankCount=2; modeKey='classic'`);
});
test('Teams Hügel: Zonenfortschritt des Teams überlebt den Tod des Kapitäns', () => {
  G(`teamMode=true; tankCount=4; modeKey='koth'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null); walls=walls.filter(w=>w.border);
     Object.assign(players[0],{x:ZONE.x,y:ZONE.y})`); sim(2);
  const before = G(`captain(0).hold`);
  ok(before >= 1.9 && before < 4, 'Fortschritt vor dem Tod: ' + before);
  G(`players[0].protT=0; players[0].shieldT=0; hit(players[0], players[1])`);
  ok(!G(`players[0].alive`), 'Kapitän lebt noch');
  sim(8);
  ok(G(`players[0].alive`), 'kein Wiedereinstieg');
  ok(G(`Math.hypot(players[0].x-ZONE.x, players[0].y-ZONE.y) >= ZONE.r`), 'Wiedereinstieg mitten in der Zone');
  const after = G(`captain(0).hold`);
  ok(after >= before, 'Fortschritt verloren: ' + before + ' → ' + after);
  eq(G(`captain(0).score`), 0);
  G(`Object.assign(players[0],{x:ZONE.x,y:ZONE.y})`); sim(2.5);
  eq(G(`captain(0).score`), 1, 'Team Blau punktet nach der Restzeit');
  G(`teamMode=false; tankCount=2; modeKey='classic'`);
});

// ---- Teams: Abschluss-Fixes ----
test('Teams Regeltexte: Menü und Hügel-Rundenstart zeigen Teamtexte', () => {
  G(`state='title'; teamMode=true; tankCount=4; modeKey='classic'`);
  let tx = textsOf(`render();`).join('|');
  ok(tx.includes('zuletzt noch Panzer auf dem Feld'), 'Teamtext Klassisch fehlt');
  ok(!tx.includes('Jeder Abschuss zählt'), 'FFA-Text im Teammenü');
  G(`teamMode=false; tankCount=4`);
  ok(textsOf(`render();`).join('|').includes('Jeder Abschuss zählt'), 'FFA-Text fehlt ohne Teams');
  G(`teamMode=true; tankCount=4; modeKey='koth'; target=99; newGame(true)`);
  tx = textsOf(`render();`).join('|');
  ok(tx.includes('mit eurem Team') && !tx.includes('allein'), 'Hügel-Teamtext im Spiel: ' + tx);
  G(`teamMode=false; tankCount=2; modeKey='classic'; state='title'`);
});
test('Teams Fahnenraub: Teamwahl bleibt beim Moduswechsel', () => {
  G(`state='title'; teamMode=false; tankCount=2; modeKey='koth'; tankChoice=[2,false]`);
  G(`cycleMode(1)`); eq(G(`modeKey`), 'ctf');
  G(`teamMode=true; tankCount=6`);
  G(`cycleMode(1)`); G(`cycleMode(1)`); eq(G(`modeKey`), 'king');
  eq(G(`tankLabel()`), '3 gegen 3');
  // ohne Teamwahl in Fahnenraub: die alte Wahl (5) kommt zurück
  G(`modeKey='koth'; teamMode=false; tankCount=5; cycleMode(1)`); eq(G(`tankCount`), 2);
  G(`cycleMode(1)`); eq(G(`tankCount`), 5);
  G(`teamMode=false; tankCount=2; modeKey='classic'`);
});
test('Teams Wiedereinstieg: eigene Hälfte', () => {
  G(`teamMode=true; tankCount=6; modeKey='hunt'; target=99; newGame(true); freezeT=0; aiCtl=aiCtl.map(()=>null)`);
  for (let k = 0; k < 12; k++) {
    const i = [0, 2, 4, 1, 3, 5][k % 6];
    G(`respawn(players[${i}])`);
    const left = G(`players[${i}].x < OX + COLS * CS / 2`);
    eq(left, i % 2 === 0, 'Platz ' + i + ' falsche Hälfte');
  }
  G(`teamMode=false; tankCount=2; modeKey='classic'`);
});
test('Teams Rendern: 3 gegen 3 mit Minen ohne Fehler', () => {
  G(`teamMode=true; tankCount=6; modeKey='classic'; target=99; newGame(true); freezeT=0; aiCtl=players.map((p,i)=>i<2?null:aiNew(i,1));
     mines.push({x:players[0].x+40,y:players[0].y,owner:players[0],armed:true},{x:players[1].x+40,y:players[1].y,owner:players[1],armed:true})`);
  G(`render()`); G(`render()`);
  G(`teamMode=false; tankCount=2; modeKey='classic'`);
});


// ---- Tintenfresser ----
// Jagd mit 3 Panzern ohne KI und ohne Innenwände; danach lassen sich Panzer und Fresser gezielt setzen
const FRESS = (n = 3, extra = '') => G(`modeKey='hunt'; teamMode=false; mapKind='pillars'; target=99; tankCount=${n}; newGame(true);
  aiCtl=aiCtl.map(()=>null); freezeT=0; walls=walls.filter(w=>w.border); renderWalls(); ${extra}`);
test('Tintenfresser: Power-up ruft ihn weit weg vom Rufer, für 30 s', () => {
  FRESS(3, `Object.assign(players[0],{x:200,y:400}); pups=[{x:200,y:400,type:'fresser',age:1,life:15}]`);
  sim(0.05);
  ok(G(`!!monster && monster.owner === players[0]`), 'kein Fresser');
  ok(G(`Math.hypot(monster.x-players[0].x, monster.y-players[0].y) > 4*CS`), 'zu nah am Rufer');
  ok(G(`monster.t > 29 && monster.t <= 30`), 'Dauer stimmt nicht');
  ok(!G(`hitsWall(monster.x, monster.y, FRESS_R)`), 'in der Wand');
});
test('Tintenfresser: jagt und frisst den nächsten Gegner, der Punkt geht an den Rufer', () => {
  FRESS(3, `Object.assign(players[0],{x:150,y:150}); Object.assign(players[1],{x:700,y:400,protT:0,shieldT:0}); Object.assign(players[2],{x:1150,y:650,protT:0});
    monster = { x: 900, y: 400, owner: players[0], t: 30, stun: 0 }`);
  sim(1.6);   // nach ~1 s gefressen; in der Jagd nach 2 s wieder im Spiel, daher nicht länger warten
  ok(!G(`players[1].alive`), 'Gegner nicht gefressen');
  eq(G(`players[0].score`), 1);
  ok(G(`players[0].alive`), 'Rufer gefressen');
});
test('Tintenfresser: Rufer und Mitspieler bleiben verschont', () => {
  try {
    G(`modeKey='hunt'; teamMode=true; mapKind='pillars'; target=99; tankCount=4; newGame(true); aiCtl=aiCtl.map(()=>null); freezeT=0;
       walls=walls.filter(w=>w.border); renderWalls();
       Object.assign(players[0],{x:640,y:400,protT:0}); Object.assign(players[2],{x:670,y:420,protT:0});
       Object.assign(players[1],{x:150,y:150}); Object.assign(players[3],{x:1150,y:650});
       monster = { x: 650, y: 405, owner: players[0], t: 30, stun: 0 }`);
    sim(0.2);
    ok(G(`players[0].alive && players[2].alive`), 'Rufer oder Mitspieler gefressen');
  } finally { G(`teamMode=false`); }
});
test('Tintenfresser: eine Kugel drängt ihn zurück und verschwindet', () => {
  FRESS(3, `Object.assign(players[1],{x:300,y:400,protT:0,shieldT:0}); Object.assign(players[0],{x:150,y:150}); Object.assign(players[2],{x:1150,y:650});
    monster = { x: 600, y: 400, owner: players[0], t: 30, stun: 0 }; shotId++; const b = spawnBullet(players[1], 0, 'n', 540, 400); b.age = 1`);
  sim(0.2);
  ok(G(`monster.stun > 0`), 'nicht zurückgedrängt');
  eq(G(`bullets.length`), 0);
  const x0 = G(`monster.x`); sim(0.3);
  ok(G(`monster.x`) >= x0 - 1, 'läuft trotz Treffer weiter aufs Ziel zu');
});
test('Tintenfresser: der Laser lähmt ihn länger', () => {
  FRESS(3, `Object.assign(players[1],{x:300,y:400,a:0,protT:0}); players[1].weapon='laser'; players[1].ammo=1; players[1].cd=0;
    Object.assign(players[0],{x:150,y:150}); Object.assign(players[2],{x:1150,y:650});
    monster = { x: 700, y: 400, owner: players[0], t: 30, stun: 0 }; fire(players[1])`);
  ok(G(`monster.stun >= 2`), 'Laser lähmt nicht');
});
test('Tintenfresser: nach Ablauf der Zeit ist er weg', () => {
  FRESS(3, `Object.assign(players[0],{x:150,y:150}); Object.assign(players[1],{x:150,y:650,protT:99}); Object.assign(players[2],{x:300,y:650,protT:99});
    monster = { x: 1100, y: 150, owner: players[0], t: 1, stun: 0 }`);
  sim(1.2);
  ok(G(`monster === null`), 'noch da');
});
test('Tintenfresser: Computer fliehen vor ihm', () => {
  FRESS(3, `aiCtl[1] = aiNew(1, 1); Object.assign(players[1],{x:640,y:400}); Object.assign(players[0],{x:150,y:150,ghostT:99}); Object.assign(players[2],{x:150,y:650,ghostT:99});
    monster = { x: 800, y: 400, owner: players[0], t: 30, stun: 99 }`);
  const d0 = G(`Math.hypot(monster.x-players[1].x, monster.y-players[1].y)`);
  sim(1.5);
  const d1 = G(`Math.hypot(monster.x-players[1].x, monster.y-players[1].y)`);
  ok(d1 > d0 + 60, 'flieht nicht: ' + Math.round(d0) + ' → ' + Math.round(d1));
});
test('Tintenfresser online: Schnappschuss überträgt ihn, ein ungültiger Rufer wird verworfen', () => {
  try {
    G(SNAP_HOST(`modeKey='hunt'; teamMode=false; tankCount=3; newGame(false); freezeT=0; monster = { x: 500, y: 300, owner: players[2], t: 12.5, stun: 0 }`));
    G(SNAP_CLIENT(3));
    ok(G(`!!monster && monster.owner === players[2] && monster.x === 500 && monster.y === 300`), 'nicht übertragen');
    G(SNAP_HOST(`monster = { x: 500, y: 300, owner: players[1], t: 5, stun: 0 }`));
    G(SNAP_CLIENT(3, `window.__cap=JSON.parse(JSON.stringify(window.__cap)); window.__cap.X[2] = 42`));
    ok(G(`monster === null`), 'ungültiger Rufer übernommen');
  } finally { G(`netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0`); }
});
test('Tintenfresser: Dauerlauf mit 6 Computern in allen Modi', () => {
  const fails = [];
  for (const mk of ['classic', 'hunt', 'koth', 'ctf', 'chaos', 'king']) {
    try {
      G(`modeKey='${mk}'; teamMode=false; mapKind='maze'; target=999; tankCount=6; newGame(true); aiCtl = players.map((p,i)=>aiNew(i,1)); freezeT=0; summonFresser(players[0])`);
      sim(20);
      if (G(`state`) !== 'play') fails.push(mk + ': state=' + G(`state`));
    } catch (e) { fails.push(mk + ': ' + (e && e.message)); }
  }
  ok(fails.length === 0, fails.join(' | '));
});
test('Tintenfresser-Demo (?fresser): legt schnell Tintenfresser aus, ohne Demo bleibt er selten', () => {
  try {
    FRESS(2, `fresserDemo = true; pups = []; pupT = 0; Object.assign(players[0],{x:150,y:150}); Object.assign(players[1],{x:1100,y:600})`);
    G(`updPups(0.01)`);
    eq(G(`pups.map(u => u.type)`), ['fresser']);
    ok(G(`pupT >= 2 && pupT <= 3`), 'Abstand zu lang: ' + G(`pupT`));
    G(`pupT = 0; updPups(0.01)`);
    ok(G(`pups.filter(u => u.type === 'fresser').length === 1`), 'zwei Tintenfresser auf dem Feld');
    G(`fresserDemo = false; let n = 0; for (let i = 0; i < 400; i++) { pups = []; monster = null; pupT = 0; updPups(0.01); if (pups[0] && pups[0].type === 'fresser') n++; } window.__fn = n`);
    ok(G(`window.__fn < 40`), 'ohne Demo zu häufig: ' + G(`window.__fn`) + ' von 400');
  } finally { G(`fresserDemo = false`); }
});
// ---- Geist (Demo ?demo): unsichtbar bis zum Schuss ----
const GHOST_SETUP = `modeKey='hunt'; teamMode=false; tankCount=2; newGame(true); aiCtl=aiCtl.map(()=>null); freezeT=0; walls=walls.filter(w=>w.border); renderWalls();
     Object.assign(players[0],{x:300,y:360}); Object.assign(players[1],{x:1000,y:360}); pups=[{x:300,y:360,type:'ghost',age:0,life:15}]`;
test('Geist ohne Demo: wie bisher 8 s, Schießen beendet ihn nicht', () => {
  G(`demo = false; ` + GHOST_SETUP);
  sim(0.1);
  ok(G(`players[0].ghostT > 7 && players[0].ghostT <= 8`), 'Geist nicht 8 s: ' + G(`players[0].ghostT`));
  G(`players[0].cd = 0; fire(players[0])`);
  ok(G(`players[0].ghostT > 7`), 'Schuss beendet den Geist ohne Demo');
  ok(G(`ghostAlpha(players[0]) > 0`), 'ohne Demo ganz unsichtbar');
  eq(G(`pupDesc('ghost')`), 'Fast unsichtbar');
});
test('Demo-Geist: hält 30 s, der erste Schuss beendet ihn', () => {
  try {
    G(`demo = true; ` + GHOST_SETUP);
    sim(0.1);
    ok(G(`players[0].ghostT > 29`), 'Geist nicht 30 s: ' + G(`players[0].ghostT`));
    G(`players[0].cd = 0; fire(players[0])`);
    eq(G(`players[0].ghostT`), 0, 'Schuss beendet den Geist nicht');
    eq(G(`pupDesc('ghost')`), 'Unsichtbar bis zum Schuss');
  } finally { G(`demo = false`); }
});
test('Demo-Geist: für die anderen ganz unsichtbar, nur der eigene Bildschirm zeigt einen Hauch', () => {
  try {
    G(`demo = true; modeKey='hunt'; teamMode=false; tankCount=3; newGame(true); aiCtl=[null, aiNew(1,1), aiNew(2,1)]; players[0].ghostT=10; players[1].ghostT=10`);
    ok(G(`ghostAlpha(players[0]) > 0.1`), 'allein gegen Computer: sich selbst nicht sehen');
    eq(G(`ghostAlpha(players[1])`), 0, 'Computer-Geist sichtbar');
    G(`aiCtl=[null, null, aiNew(2,1)]`);
    eq(G(`ghostAlpha(players[0])`), 0, 'zu zweit an einem Bildschirm: Geist sichtbar');
    G(`window.__n0 = net; net = { role: 'client' }`);
    ok(G(`ghostAlpha(players[1]) > 0.1 && ghostAlpha(players[0]) === 0`), 'online: falscher Panzer zu sehen');
    G(`net = window.__n0; players[1].ghostT = 1; time = 0.05`);
    ok(G(`ghostAlpha(players[1]) > 0.5`), 'kurz vor Ablauf blinkt er nicht');
  } finally { G(`demo = false; net = window.__n0 === undefined ? net : window.__n0`); }
});
test('Demo-Geist: Computer sehen ihn erst, wenn er fast anstößt (ohne Demo schon aus 150 px)', () => {
  try {
    pickSetup([[300, 360], [420, 360], [1100, 100], [1100, 600]]);
    G(`players[2].alive = false; players[3].alive = false; players[1].ghostT = 10; c.target = players[1]`);
    G(`demo = false; aiSense(c, players[0], AI_LEVELS[1])`);
    eq(G(`c.bb.vis`), true, 'ohne Demo: sieht den Geist auf 120 px nicht');
    G(`demo = true; aiSense(c, players[0], AI_LEVELS[1])`);
    eq(G(`c.bb.vis`), false, 'Demo: sieht den Geist auf 120 px');
    G(`players[1].x = 345; aiSense(c, players[0], AI_LEVELS[1])`);
    eq(G(`c.bb.vis`), true, 'Demo: sieht ihn auch beim Anstoßen nicht');
  } finally { G(`demo = false`); }
});
test('Demo online: der Freund übernimmt die Demo-Einstellung des Gastgebers und verliert sie beim Verlassen', () => {
  try {
    G(`demo = true`);
    G(SNAP_HOST(`modeKey='hunt'; teamMode=false; tankCount=2; newGame(false); freezeT=0`));
    G(`demo = false`);
    G(SNAP_CLIENT(2));
    eq(G(`demo`), true, 'Demo nicht übernommen');
    G(`net = { role: 'client', menuDemo: false }; leaveOnline()`);
    eq(G(`demo`), false, 'Demo bleibt nach dem Verlassen');
  } finally { G(`netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0; demo = false`); }
});
test('Demo im Menü: „Demo: an“ schaltet um, und ein eröffnetes Online-Spiel schickt es dem Freund', () => {
  try {
    G(`leaveOnline(); demo = false; state = 'title'; menu = null; pressed.add('Demo'); handleMeta(); pressed.clear()`);
    eq(G(`demo`), true, 'Menü schaltet Demo nicht ein');
    G(SNAP_HOST(`modeKey='hunt'; teamMode=false; tankCount=2; newGame(false); freezeT=0`));
    eq(G(`window.__cap.dm`), 1, 'Gastgeber schickt Demo nicht');
    G(`netSend=window.__s; net=window.__n0; state = 'title'; pressed.add('Demo'); handleMeta(); pressed.clear()`);
    eq(G(`demo`), false, 'Menü schaltet Demo nicht aus');
  } finally { G(`netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0; demo = false; state = 'title'`); }
});
test('Hauptmenü Gefechtsplan (ohne Demo): Klicks wählen Spielart, Stufe, Modus, Karte, Ziel und Panzer; Fahnenraub sperrt 3–6', () => {
  const CLICK = c => G(`pressed.add(${JSON.stringify(c)}); handleMeta(); pressed.clear()`);
  try {
    G(`demo = false; state = 'title'; menu = null; menuSel = 0; modeKey = 'classic'; mapKind = 'maze'; tankCount = 2; teamMode = false; target = 5; aiLevel = 1; render()`);
    const codes = G(`hotspots.map(h => h.code)`);
    for (const c of ['Art0', 'Art2', 'Ai:3', 'Mode:king', 'Map:rooms', 'Goal:10', 'Tank:4', 'Go'])
      ok(codes.includes(c), 'Klickfläche fehlt: ' + c);
    // Zurück, Demo, Steuerung, Power-ups und Ton liegen in der Leiste (DOM), nicht auf der Zeichenfläche
    for (const c of ['Demo', 'ShowPups', 'GameMenu', 'Sound', 'ShowControls']) ok(!codes.includes(c), 'noch auf der Zeichenfläche: ' + c);
    CLICK('Ai:3'); eq(G(`[menuSel, aiLevel]`), [1, 3]);
    CLICK('Mode:hunt'); eq(G(`[modeKey, target]`), ['hunt', 10]);
    CLICK('Map:rooms'); eq(G(`mapKind`), 'rooms');
    CLICK('Goal:20'); eq(G(`target`), 20);
    CLICK('Tank:4'); eq(G(`[tankCount, teamMode]`), [6, false]);
    CLICK('Mode:ctf'); eq(G(`tankCount`), 2, 'Fahnenraub setzt auf 2');
    G(`render()`); ok(!G(`hotspots.some(h => h.code === 'Tank:2')`), 'bei Fahnenraub ist 4 wählbar');
    CLICK('Tank:2'); eq(G(`tankCount`), 2, 'Fahnenraub nimmt 4 Panzer an');
    CLICK('Tank:5'); eq(G(`[tankCount, teamMode]`), [4, true]);
    CLICK('Go'); eq(G(`[state, vsAI]`), ['play', true]);
  } finally { G(`demo = false; state = 'title'; menu = null; modeKey = 'classic'; mapKind = 'maze'; tankCount = 2; teamMode = false; target = 5; aiLevel = 1; menuSel = 0; genMaze()`); }
});
test('Hauptmenü: Los-Knopf gleich groß und an derselben Stelle in allen Spielarten, ohne Leertaste', () => {
  G(`window.__caps = []; window.__kc = keycap; keycap = function (l) { __caps.push(l); return __kc.apply(this, arguments); }`);
  try {
    const go = [0, 1, 2].map(k => G(`__caps = []; demo = false; state = 'title'; menu = null; menuSel = ${k}; render();
      const h = hotspots.find(h => h.code === 'Go'); [h.x, h.y, h.w, h.h, __caps.join(',')]`));
    eq(go[1].slice(0, 4), go[0].slice(0, 4), 'Gegen den Computer');
    eq(go[2].slice(0, 4), go[0].slice(0, 4), 'Online');
    // die längste Beschriftung passt hinein (Ring links, Text daneben)
    ok(G(`textW('Spiel erstellen', 17, 600) + 6 + 44 + 12 + 16 <= ${go[0][2]}`), 'Spiel erstellen passt nicht: ' + go[0][2]);
    for (const g of go) ok(!/Leertaste/.test(g[4]), 'Leertaste noch zu sehen: ' + g[4]);
  } finally { G(`keycap = __kc; menuSel = 0; render()`); }
});
test('Leiste oben (DOM wie auf den anderen Seiten): Zurück, Demo, Steuerung, Power-ups, Spuren und Ton; kein Hell/Dunkel; im Spiel weg', () => {
  try {
    G(`demo = false; state = 'title'; menu = null; paused = false; leisteSync()`);
    ok(G(`!!document.querySelector('.a-leiste a.a-zurueck[href="index.html"]')`), 'kein „‹ Alle Spiele“ in der Leiste');
    eq(G(`[...document.querySelectorAll('#rkMenue .a-kapsel')].map(b => b.textContent)`), ['Demo aus', 'Steuerung', 'Power-ups', 'Spuren']);
    eq(G(`Math.round(document.getElementById('btnSteuerung').getBoundingClientRect().height)`), 44, 'Kapsel nicht 44 hoch');
    ok(G(`!!document.querySelector('body > .sound-toggle svg') && getComputedStyle(document.querySelector('body > .sound-toggle')).display !== 'none'`), 'Ton-Knopf fehlt ohne Demo');
    G(`document.getElementById('btnPups').click(); handleMeta(); pressed.clear()`);
    eq(G(`menu`), 'pups', 'Power-ups öffnet das Fenster nicht');
    G(`menu = null; document.getElementById('btnSpuren').click(); handleMeta(); pressed.clear()`);
    eq(G(`menu`), 'spuren', 'Spuren öffnet das Fenster nicht');
    G(`menu = null; document.getElementById('btnSteuerung').click(); handleMeta(); pressed.clear()`);
    eq(G(`menu`), 'controls', 'Steuerung öffnet das Fenster nicht');
    G(`menu = null; document.getElementById('btnDemo').click(); handleMeta(); pressed.clear(); leisteSync()`);
    eq(G(`[demo, document.getElementById('btnDemo').textContent, document.getElementById('btnDemo').getAttribute('aria-pressed')]`), [true, 'Demo an', 'true'], 'Demo schaltet nicht um');
    G(`demo = false; modeKey = 'classic'; teamMode = false; tankCount = 2; newGame(false); leisteSync()`);
    ok(G(`document.getElementById('zurueck').classList.contains('away') && document.querySelector('body > .sound-toggle').classList.contains('away')`), 'im Spiel nicht weg');
    eq(G(`document.querySelectorAll('.theme-toggle').length`), 0, 'Hell/Dunkel-Knopf noch da');
    ok(G(`document.getElementById('rkMenue').classList.contains('away')`), 'Kapseln im Spiel sichtbar');
    G(`paused = true; leisteSync()`);
    ok(G(`!document.getElementById('zurueck').classList.contains('away')`), 'in der Pause kein Zurück');
    ok(G(`document.getElementById('rkMenue').classList.contains('away')`), 'Kapseln in der Pause sichtbar');
  } finally { G(`paused = false; state = 'title'; menu = null; demo = false; document.documentElement.classList.remove('ui-neu'); genMaze(); leisteSync()`); }
});
test('Hauptmenü in kleinen Fenstern: Stufen-Knöpfe bleiben in ihrer Kachel (Mindestschrift macht sie breiter)', () => {
  const drin = k => G(`(() => { const k0 = K; K = ${k}; state = 'title'; menu = null; render();
    const tile = hotspots.find(h => h.code === 'Art1'), ai = hotspots.filter(h => h.code.startsWith('Ai:'));
    const ok = ai.length === 4 && ai.every(h => h.x >= tile.x && h.x + h.w <= tile.x + tile.w && h.y >= tile.y && h.y + h.h <= tile.y + tile.h);
    K = k0; render(); return ok; })()`);
  ok(drin(1), 'großes Fenster');
  ok(drin(0.6), 'mittleres Fenster');
  ok(drin(0.45), 'kleines Fenster');
});
test('Hauptmenü im Hochformat (unter 700 px Breite): alle Klickflächen im Fenster, Stufen in ihrer Kachel, Inhalt scrollt, Los bleibt', () => {
  const alt = [frame.style.width, frame.style.height];
  try {
    frame.style.width = '700px'; frame.style.height = '800px';
    G(`demo = false; state = 'title'; menu = null; resize()`);
    ok(!G(`planHoch()`), 'schon bei 700 px Hochformat');
    frame.style.width = '375px'; frame.style.height = '812px';
    G(`resize(); hoch.scroll = 0; render(); render()`);
    ok(G(`planHoch()`), 'kein Hochformat bei 375 px');
    const codes = G(`hotspots.map(h => h.code)`);
    for (const c of ['Art0', 'Art1', 'Art2', 'Ai:0', 'Ai:3', 'Mode:classic', 'Mode:king', 'Map:maze', 'Map:random', 'Goal:5', 'Tank:0', 'Tank:6', 'Go'])
      ok(codes.includes(c), 'Klickfläche fehlt: ' + c);
    ok(G(`hotspots.every(h => h.x * K + VX >= -0.5 && (h.x + h.w) * K + VX <= innerWidth + 0.5)`), 'Klickfläche ragt seitlich aus dem Fenster');
    ok(G(`(() => { const t = hotspots.find(h => h.code === 'Art1');
      return hotspots.filter(h => h.code.startsWith('Ai:')).every(h => h.x >= t.x && h.x + h.w <= t.x + t.w && h.y >= t.y && h.y + h.h <= t.y + t.h); })()`), 'Stufen nicht in ihrer Kachel');
    ok(G(`hoch.max > 0`), 'Inhalt passt angeblich ganz ins Handyfenster');
    const go0 = G(`hotspots.find(h => h.code === 'Go').y`);
    G(`hoch.scroll = 1e4; render()`);
    eq(G(`Math.round(hoch.scroll)`), G(`Math.round(hoch.max)`), 'Scrollen nicht begrenzt');
    eq(G(`hotspots.find(h => h.code === 'Go').y`), go0, 'Los wandert beim Scrollen');
    ok(G(`(() => { const t = hotspots.find(h => h.code === 'Tank:6'), g = hotspots.find(h => h.code === 'Go'); return t.y + t.h <= g.y; })()`), 'ganz unten verdeckt Los die Panzer');
    // unter der Leiste weggescrollte Kacheln nehmen keinen Klick an
    eq(G(`hotspotAt({ clientX: 50, clientY: 30 }).code`), 'Noop', 'Klick oben trifft eine weggescrollte Kachel');
    // Klicks wählen wie im Querformat
    G(`pressed.add('Tank:5'); handleMeta(); pressed.clear()`);
    eq(G(`[tankCount, teamMode]`), [4, true]);
  } finally {
    frame.style.width = alt[0]; frame.style.height = alt[1];
    G(`tankCount = 2; teamMode = false; hoch.scroll = 0; state = 'title'; menu = null; resize(); render()`);
  }
});
test('Demo-Geist: der Tintenfresser sieht ihn nicht und jagt einen anderen (ohne Demo jagt er ihn)', () => {
  try {
    const setup = `Object.assign(players[1],{x:500,y:360,ghostT:20}); Object.assign(players[2],{x:1100,y:600,ghostT:0}); Object.assign(players[0],{x:150,y:150});
      monster = { x: 300, y: 360, owner: players[0], t: 30, stun: 0 }`;
    FRESS(3, `demo = true; ` + setup);
    sim(0.3);
    eq(G(`monster.target && monster.target.i`), 2, 'Demo: jagt den Geist');
    G(`players[2].ghostT = 20; monster.retarget = 0`);
    sim(0.3);
    eq(G(`monster.target`), null, 'Demo: jagt einen Geist, obwohl alle unsichtbar sind');
    FRESS(3, `demo = false; ` + setup);
    sim(0.3);
    eq(G(`monster.target && monster.target.i`), 1, 'ohne Demo: jagt den nächsten (Geist) nicht');
  } finally { G(`demo = false`); }
});
test('Tintenfresser erscheint nie auf oder dicht neben einem Panzer', () => {
  const bad = G(`(() => { const bad = []; for (let t = 0; t < 20; t++) { modeKey='hunt'; teamMode=false; mapKind=['maze','rooms','pillars'][t%3]; tankCount=[2,4,6][t%3]; newGame(true); freezeT=0; summonFresser(players[0]);
    const d = Math.min(...players.slice(1).map(p => Math.hypot(p.x - monster.x, p.y - monster.y))); if (d < FRESS_SAFE) bad.push(Math.round(d)); } return bad; })()`);
  eq(bad, [], 'zu nah an einem Panzer');
});
test('Demo-Tintenfresser: 20 s, ein Schuss lähmt 1,5 s, nach dem ersten Opfer satt (ohne Demo: 30 s, 0,6 s, frisst weiter)', () => {
  try {
    const three = `Object.assign(players[0],{x:150,y:150}); for (const i of [1,2,3]) Object.assign(players[i],{x:640,y:400,protT:0,shieldT:0,ghostT:0});
      monster = { x: 640, y: 400, owner: players[0], t: 15, stun: 0 }`;
    FRESS(4, `demo = true; summonFresser(players[0])`);
    eq(G(`monster.t`), 20, 'Demo: nicht 20 s');
    FRESS(4, `demo = true; summonFresser(players[0]); bullets = []`);
    G(`spawnBullet(players[1], 0, 'n', monster.x - 10, monster.y); updBullets(1/60)`);
    ok(G(`monster.stun > 1.4`), 'Demo: Schuss lähmt nicht 1,5 s: ' + G(`monster.stun`));
    FRESS(4, `demo = true; ` + three);
    sim(0.05);
    eq(G(`monster`), null, 'Demo: nach dem ersten Opfer nicht satt');
    eq(G(`players.filter(p => !p.alive).length`), 1, 'Demo: frisst mehr als einen');
    FRESS(4, `demo = false; ` + three);
    sim(0.05);
    ok(G(`monster !== null && monster.eaten === 3`), 'ohne Demo: hört nach 3 auf');
    FRESS(4, `demo = false; summonFresser(players[0])`);
    eq(G(`monster.t`), 30, 'ohne Demo: nicht 30 s');
  } finally { G(`demo = false`); }
});
test('KI zittert nicht vor einem Geist: fährt zur letzten bekannten Stelle, statt bei 90 px vor- und zurückzusetzen', () => {
  try {
    G(`demo = true; modeKey='hunt'; teamMode=false; tankCount=2; newGame(true); freezeT=0; pups=[]; pupT=999; walls=walls.filter(w=>w.border); renderWalls();
       aiCtl=[null, aiNew(1,1)]; navSync(); Object.assign(players[0],{x:675,y:400,ghostT:20,protT:99}); Object.assign(players[1],{x:590,y:400,a:0});
       aiReset(aiCtl[1]); Object.assign(aiCtl[1], { target: players[0], wander: -1 }); Object.assign(aiCtl[1].bb, { ex: 675, ey: 400, seen: time - 1 });
       window.__fl = 0; window.__ls = 0; window.__near = 999; window.__o = aiThink;
       aiThink = (cc, dt) => { const r = window.__o(cc, dt); if (cc.i === 1) { const s = Math.sign(r.thr); if (s && window.__ls && s !== window.__ls) window.__fl++; if (s) window.__ls = s;
         window.__near = Math.min(window.__near, Math.hypot(players[0].x - players[1].x, players[0].y - players[1].y)); } return r; }`);
    G(`for (let k = 0; k < 120; k++) { players[0].ghostT = 20; players[0].protT = 99; pupT = 999; time += 1/60; update(1/60); }`);
    ok(G(`window.__fl`) <= 2, 'Vor/Zurück-Wechsel in 2 s: ' + G(`window.__fl`));
    ok(G(`window.__near`) < 60, 'fährt nicht zur letzten bekannten Stelle: ' + Math.round(G(`window.__near`)));
  } finally { G(`aiThink = window.__o || aiThink; demo = false`); }
});
// ---- Zielvisier ----
test('Klon und Zielvisier: für alle auf dem Feld und im Power-up-Fenster, kein anderes Power-up fällt dafür weg', () => {
  try {
    const roll = `modeKey='hunt'; teamMode=false; tankCount=2; newGame(true); freezeT=0; window.__seen = {}; for (let i = 0; i < 3000; i++) { pups = []; monster = null; pupT = 0; updPups(0.01); if (pups[0]) window.__seen[pups[0].type] = (window.__seen[pups[0].type] || 0) + 1; }`;
    G(`demo = false; ` + roll);
    eq(G(`pupKeys()`), G(`Object.keys(PUPS)`), 'im Fenster fehlt etwas');
    eq(G(`Object.keys(PUPS).filter(k => !window.__seen[k])`), [], 'nie ausgelegt');
    ok(G(`window.__seen.klon < window.__seen.visier`), 'der Klon soll seltener sein: ' + G(`JSON.stringify(window.__seen)`));
    G(`demo = true; ` + roll);
    ok(G(`window.__seen.visier && window.__seen.klon`), 'Demo: nie ausgelegt');
  } finally { G(`demo = false`); }
});
test('Zielvisier: hält 20 s und zeigt die Schussbahn bis zur ersten Wand; ein Demo-Geist verrät sich damit nicht', () => {
  try {
    G(`demo = true; modeKey='hunt'; teamMode=false; tankCount=2; newGame(true); aiCtl=[null, null]; freezeT=0; walls=walls.filter(w=>w.border); renderWalls();
       Object.assign(players[0],{x:300,y:360,a:0}); Object.assign(players[1],{x:1000,y:150}); pups=[{x:300,y:360,type:'visier',age:0,life:15}]`);
    sim(0.1);
    ok(G(`players[0].visT > 19.8 && players[0].visT <= 20`), 'nicht 20 s: ' + G(`players[0].visT`));
    G(`window.__rl = []; window.__orl = ricochetLine; ricochetLine = (pts, b, a, c) => window.__rl.push({ pts: pts.length, b: b.length, endX: pts[pts.length - 1][0] }); drawLaserAim()`);
    eq(G(`window.__rl.length`), 1, 'keine Bahn gezeichnet');
    // Nach rechts gezielt: ein Stück Linie bis zur rechten Randwand, dort ein Punkt, kein Abpraller dahinter
    eq(G(`window.__rl[0].pts`), 2, 'Bahn geht über die erste Wand hinaus');
    eq(G(`window.__rl[0].b`), 1, 'kein Punkt an der Wand');
    ok(G(`window.__rl[0].endX > 1100`), 'Bahn endet nicht an der rechten Wand: ' + G(`window.__rl[0].endX`));
    G(`aiCtl = [null, null]; players[0].ghostT = 10; window.__rl = []; drawLaserAim()`);
    eq(G(`window.__rl.length`), 0, 'Geist verrät sich mit dem Visier');
    G(`players[0].ghostT = 0; players[0].visT = 0; window.__rl = []; drawLaserAim()`);
    eq(G(`window.__rl.length`), 0, 'Bahn nach Ablauf noch da');
  } finally { G(`ricochetLine = window.__orl || ricochetLine; demo = false`); }
});
test('Zielvisier online: der Schnappschuss überträgt die Restzeit', () => {
  try {
    G(SNAP_HOST(`demo = false; modeKey='hunt'; teamMode=false; tankCount=2; newGame(false); freezeT=0; players[1].visT = 12.5`));
    G(SNAP_CLIENT(2));
    eq(G(`players[1].visT`), 12.5);
  } finally { G(`netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0; demo = false`); }
});
// ---- Klon ----
const KLON = (extra = '') => G(`demo = false; modeKey='hunt'; teamMode=false; tankCount=2; newGame(true); aiCtl=[null, null]; freezeT=0; pups=[]; pupT=999;
  walls=walls.filter(w=>w.border); renderWalls(); navSync(); Object.assign(players[0],{x:400,y:400,a:0}); Object.assign(players[1],{x:1100,y:150,a:Math.PI}); ${extra}`);
test('Klon: erscheint neben dem Besitzer und hält 30 s', () => {
  try {
    KLON(`pups=[{x:400,y:400,type:'klon',age:0,life:15}]`);
    G(`time += 1/60; update(1/60)`);
    eq(G(`clones.length`), 1, 'kein Klon');
    ok(G(`players[0].cloneT > 29.9 && players[0].cloneT <= 30`), 'nicht 30 s: ' + G(`players[0].cloneT`));
    const d = G(`Math.hypot(clones[0].x - players[0].x, clones[0].y - players[0].y)`);
    ok(d > 30 && d < 60, 'nicht neben dem Besitzer: ' + Math.round(d));
  } finally { G(`demo = false`); }
});
test('Klon: fährt als Trupp mit und richtet sich nach dem Besitzer aus', () => {
  try {
    KLON(`summonClone(players[0])`);
    // Besitzer fährt 2 s nach rechts unten (eingesetzt statt Tastatur), der Klon soll dranbleiben
    G(`for (let k = 0; k < 120; k++) { players[0].a = 0.4; players[0].x += 140/60 * Math.cos(0.4); players[0].y += 140/60 * Math.sin(0.4); time += 1/60; update(1/60); }`);
    const d = G(`Math.hypot(clones[0].x - players[0].x, clones[0].y - players[0].y)`);
    ok(d < 90, 'Klon bleibt zurück: ' + Math.round(d));
    G(`for (let k = 0; k < 90; k++) { time += 1/60; update(1/60); }`);
    ok(G(`Math.abs(angDiff(clones[0].a, players[0].a)) < 0.15`), 'nicht ausgerichtet: ' + G(`clones[0].a`));
  } finally { G(`demo = false`); }
});
test('Klon: schießt mit, wenn der Besitzer schießt; sein Abschuss zählt für den Besitzer', () => {
  try {
    KLON(`summonClone(players[0]); for (let k = 0; k < 60; k++) { time += 1/60; update(1/60); } bullets = []`);
    G(`players[0].cd = 0; fire(players[0])`);
    eq(G(`bullets.filter(b => b.kl).length`), 1, 'Klon schießt nicht mit');
    eq(G(`bullets.filter(b => b.kl)[0].owner === players[0]`), true, 'Kugel gehört nicht dem Besitzer');
    // Gegner direkt vor den Klon stellen, Klon schießt: Punkt für den Besitzer
    G(`bullets = []; const c = clones[0]; Object.assign(players[1], { x: c.x + Math.cos(c.a) * 80, y: c.y + Math.sin(c.a) * 80, protT: 0, shieldT: 0 }); c.cd = 0; players[0].cd = 0; players[0].a += Math.PI; fire(players[0]);
       for (let k = 0; k < 40; k++) { time += 1/60; update(1/60); }`);
    eq(G(`players[0].score`), 1, 'Abschuss zählt nicht für den Besitzer');
  } finally { G(`demo = false`); }
});
test('Klon: ein Treffer zerstört nur ihn; stirbt der Besitzer oder läuft die Zeit ab, verschwindet er', () => {
  try {
    KLON(`summonClone(players[0]); bullets = []`);
    G(`const c = clones[0]; spawnBullet(players[1], 0, 'n', c.x - 12, c.y); updBullets(1/60)`);
    eq(G(`clones.length`), 0, 'Treffer zerstört den Klon nicht');
    eq(G(`players[0].alive`), true);
    KLON(`summonClone(players[0]); players[0].protT = 0; players[0].shieldT = 0; hit(players[0], players[1]); time += 1/60; update(1/60)`);
    eq(G(`clones.length`), 0, 'Klon bleibt nach dem Tod des Besitzers');
    KLON(`summonClone(players[0]); players[0].cloneT = 0.01; time += 1/60; update(1/60); time += 1/60; update(1/60)`);
    eq(G(`clones.length`), 0, 'Klon bleibt nach Ablauf');
  } finally { G(`demo = false`); }
});
test('Klon online: Schnappschuss überträgt ihn, ungültige Besitzer werden verworfen; Zeichnen ohne Fehler', () => {
  try {
    G(SNAP_HOST(`demo = false; modeKey='hunt'; teamMode=false; tankCount=2; newGame(false); freezeT=0; summonClone(players[1])`));
    G(SNAP_CLIENT(2));
    ok(G(`clones.length === 1 && clones[0].owner === players[1]`), 'nicht übertragen');
    G(`render()`);
    G(SNAP_HOST(`summonClone(players[1])`));
    G(SNAP_CLIENT(2, `window.__cap=JSON.parse(JSON.stringify(window.__cap)); window.__cap.C[0][3] = 7`));
    eq(G(`clones.length`), 0, 'ungültiger Besitzer übernommen');
  } finally { G(`netSend=window.__s||netSend; net=window.__n0===undefined?net:window.__n0; demo = false; clones = []`); }
});
test('Klon: Dauerlauf mit 6 Computern, alle mit Klon, in allen Modi', () => {
  const fails = [];
  try {
    for (const mk of ['classic', 'hunt', 'koth', 'ctf', 'chaos', 'king', 'bande']) {
      try {
        G(`demo = false; modeKey='${mk}'; teamMode=false; mapKind='maze'; target=999; tankCount=6; newGame(true); aiCtl = players.map((p,i)=>aiNew(i,1)); freezeT=0; players.forEach(p => summonClone(p))`);
        sim(12);
        G(`render()`);
        if (G(`state`) !== 'play') fails.push(mk + ': state=' + G(`state`));
      } catch (e) { fails.push(mk + ': ' + (e && e.message)); }
    }
  } finally { G(`demo = false`); }
  ok(fails.length === 0, fails.join(' | '));
});
test('Demo: Minen und 3-fach sind herausgenommen (liegen nicht aus, nicht im Fenster, nicht im Chaos); ohne Demo wie bisher', () => {
  try {
    const roll = `window.__seen = new Set(); for (let i = 0; i < 600; i++) { pups = []; monster = null; pupT = 0; updPups(0.01); if (pups[0]) window.__seen.add(pups[0].type); }
      modeKey='chaos'; newGame(true); for (let r = 0; r < 40; r++) { newRound(); players.forEach(p => window.__seen.add('chaos:' + p.weapon)); }`;
    G(`demo = true; modeKey='hunt'; teamMode=false; tankCount=6; newGame(true); freezeT=0; ` + roll);
    ok(G(`!pupKeys().includes('mine') && !pupKeys().includes('triple')`), 'Demo: noch im Fenster');
    ok(G(`!window.__seen.has('mine') && !window.__seen.has('triple')`), 'Demo: liegen noch aus');
    ok(G(`!window.__seen.has('chaos:mine') && !window.__seen.has('chaos:triple')`), 'Demo: im Chaos noch dabei');
    ok(G(`typeof PUPS.mine === 'object' && typeof PUPS.triple === 'object'`), 'gelöscht statt herausgenommen');
    G(`demo = false; modeKey='hunt'; newGame(true); freezeT=0; ` + roll);
    ok(G(`pupKeys().includes('mine') && pupKeys().includes('triple') && window.__seen.has('mine') && window.__seen.has('triple')`), 'ohne Demo fehlen sie');
  } finally { G(`demo = false; modeKey = 'classic'`); }
});
test('Demo: Verwirrung verwirrt auch den gegnerischen Tintenfresser 1,5 s, er läuft dann vom Ziel weg (ohne Demo nicht)', () => {
  try {
    const setup = `Object.assign(players[0],{x:150,y:150}); Object.assign(players[1],{x:600,y:400,protT:0}); Object.assign(players[2],{x:1100,y:650});
      monster = { x: 800, y: 400, owner: players[0], t: 15, stun: 0 }; pups = [{ x: 1100, y: 650, type: 'confuse', age: 0, life: 15 }]`;
    FRESS(3, `demo = true; ` + setup);
    G(`time += 1/60; update(1/60)`);
    ok(G(`monster.confT > 1.4 && monster.confT <= 1.5`), 'nicht 1,5 s verwirrt: ' + G(`monster.confT`));
    const d0 = G(`Math.hypot(monster.x - players[1].x, monster.y - players[1].y)`);
    sim(0.6);
    const d1 = G(`Math.hypot(monster.x - players[1].x, monster.y - players[1].y)`);
    ok(d1 > d0 + 40, 'läuft verwirrt nicht weg: ' + Math.round(d0) + ' → ' + Math.round(d1));
    sim(1.2);
    eq(G(`monster.confT <= 0`), true, 'bleibt länger als 1,5 s verwirrt');
    G(`window.__tg = monster.target`);
    const d2 = G(`Math.hypot(monster.x - window.__tg.x, monster.y - window.__tg.y)`);
    sim(0.3);
    ok(G(`Math.hypot(monster.x - window.__tg.x, monster.y - window.__tg.y)`) < d2 - 20, 'jagt danach nicht wieder');
    // der eigene Rufer verwirrt seinen Fresser nicht
    FRESS(3, `demo = true; ` + setup + `; pups = [{ x: 150, y: 150, type: 'confuse', age: 0, life: 15 }]`);
    G(`time += 1/60; update(1/60)`);
    ok(G(`!(monster.confT > 0)`), 'eigener Fresser verwirrt');
    FRESS(3, `demo = false; ` + setup);
    G(`time += 1/60; update(1/60)`);
    ok(G(`!(monster.confT > 0)`), 'ohne Demo verwirrt');
  } finally { G(`demo = false`); }
});

// ---------- Demo: Power-ups per Tab setzen (versteckt) ----------
const SB_SETUP = `modeKey='hunt'; teamMode=false; tankCount=2; newGame(true); aiCtl=[null, null]; freezeT=0; paused=false; pups=[]; sb.open=false; sb.pick=null`;
const KEY = code => G(`pressed.add('${code}'); handleMeta(); pressed.clear()`);
test('Demo-Leiste: Tab öffnet sie nur im Demo-Modus während einer Runde', () => {
  try {
    G(`demo = false; ` + SB_SETUP); KEY('Tab');
    ok(G(`!sb.open`), 'ohne Demo offen');
    G(`demo = true; ` + SB_SETUP); KEY('Tab');
    ok(G(`sb.open`), 'mit Demo nicht offen');
    KEY('Tab'); ok(G(`!sb.open`), 'zweites Tab schließt nicht');
    G(`state = 'title'`); KEY('Tab'); ok(G(`!sb.open`), 'im Titelmenü offen');
  } finally { G(`demo = false; sb.open = false; state = 'title'`); }
});
test('Demo-Leiste: Power-up wählen und aufs Feld setzen; gleiches Feld ersetzt; außerhalb abgelehnt; verfällt nicht', () => {
  try {
    G(`demo = true; ` + SB_SETUP); KEY('Tab');
    G(`lastClick = [OX + 3 * CS + 30, OY + 2 * CS + 70]`);
    KEY('SbField'); eq(G(`pups.length`), 0, 'ohne Wahl gesetzt');
    KEY('SbPick:laser'); eq(G(`sb.pick`), 'laser');
    KEY('SbField');
    eq(G(`pups.length`), 1, 'nicht gesetzt');
    eq(G(`[pups[0].x, pups[0].y, pups[0].type]`), G(`[OX + 3 * CS + CS / 2, OY + 2 * CS + CS / 2, 'laser']`), 'nicht in der Zellmitte');
    KEY('SbPick:rocket'); KEY('SbField');
    eq(G(`pups.length`), 1, 'zweites auf demselben Feld');
    eq(G(`pups[0].type`), 'rocket', 'nicht ersetzt');
    ok(!G(`sbPlace(10, 10)`), 'außerhalb des Feldes gesetzt');
    // gesetzte verfallen nicht wie zufällige (15 s)
    KEY('Tab'); sim(20);
    ok(G(`pups.some(u => u.type === 'rocket')`), 'gesetztes Power-up nach 20 s verschwunden');
  } finally { G(`demo = false; sb.open = false; state = 'title'`); }
});
test('Demo-Leiste: offline steht das Spiel, Esc schließt nur die Leiste (keine Pause)', () => {
  try {
    G(`demo = true; ` + SB_SETUP); KEY('Tab');
    G(`players[0].x = 300; players[0].y = 360; window.__ft = pupT`);
    G(`step(performance.now() + 500, false); step(performance.now() + 1000, false)`);
    eq(G(`pupT`), G(`window.__ft`), 'Spiel läuft bei offener Leiste weiter');
    KEY('Escape');
    ok(G(`!sb.open`), 'Esc schließt die Leiste nicht');
    ok(G(`!paused`), 'Esc hat pausiert');
    G(`paused = true`); KEY('Tab'); ok(G(`!sb.open`), 'in der Pause offen');
  } finally { G(`demo = false; sb.open = false; paused = false; state = 'title'`); }
});
test('Demo-Leiste: nirgends erwähnt (Power-up-Fenster und Steuerung nennen Tab nicht)', () => {
  try {
    G(`window.__txt = []; window.__ot = text; text = (t, ...a) => { window.__txt.push(String(t)); return window.__ot(t, ...a); }; window.__kc = keycap; keycap = (l, ...a) => { window.__txt.push(String(l)); return window.__kc(l, ...a); }`);
    G(`demo = true; state = 'title'; menu = 'pups'; drawMenu(); menu = 'controls'; drawMenu(); menu = null; drawTitle()`);
    ok(!G(`window.__txt.some(t => /\bTab\b|setzen|platzier/i.test(t))`), 'Hinweis gefunden: ' + G(`window.__txt.filter(t => /\bTab\b|setzen|platzier/i.test(t)).join(' | ')`));
  } finally { G(`text = window.__ot || text; keycap = window.__kc || keycap; demo = false; menu = null`); }
});
test('KI: 6 Computer denken nicht alle im selben Bild nach (verteilt die Rechenlast)', () => {
  try {
    G(`modeKey='hunt'; teamMode=false; mapKind='maze'; target=999; tankCount=6; newGame(true); aiCtl = players.map((p,i)=>aiNew(i,2)); freezeT=0;
       window.__os = aiSense; window.__mx = 0; window.__cnt = 0; aiSense = (c, p, L) => { window.__cnt++; return window.__os(c, p, L); };
       for (let f = 0; f < 240; f++) { window.__cnt = 0; time += 1/60; update(1/60); window.__mx = Math.max(window.__mx, window.__cnt); }`);
    ok(G(`window.__mx`) <= 2, 'so viele Computer denken im selben Bild: ' + G(`window.__mx`));
  } finally { G(`aiSense = window.__os || aiSense`); }
});
test('Demo-Geist online zu viert: der Gast auf Platz 3 sieht seinen eigenen Geist, nicht den von Platz 2', () => {
  try {
    G(`demo = true; modeKey='hunt'; teamMode=false; tankCount=4; newGame(false); players[1].ghostT = 10; players[2].ghostT = 10;
       window.__n0 = net; net = { role: 'client', me: 2 }`);
    ok(G(`ghostAlpha(players[2]) > 0.1 && ghostAlpha(players[1]) === 0`), 'falscher Panzer zu sehen');
  } finally { G(`net = window.__n0 === undefined ? net : window.__n0; demo = false`); }
});

// ---------- Profil (Name, Farbe) und Abend-Wertung ----------
test('Profil: Speicher leeren', () => { speicherLeeren(); G(`demo = false; net = null`); });
test('Profil: auch ohne Demo heißen und färben sich Panzer nach dem Profil', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({id:'aaaaaaaaaaaa',name:'Robin',farbe:'lila'})); demo=false; teamMode=false; modeKey='classic'; tankCount=2; newGame(true)`);
  eq(G(`players.map(p=>p.def.name).join('|')`), 'Robin|Computer');
  eq(G(`players[0].def.color`), G(`TH.pf.lila[0]`));
});
test('Profil: allein gegen Computer – Name und Farbe, Computer nimmt eine andere', () => {
  G(`demo=true; tankCount=4; newGame(true)`);
  eq(G(`players[0].def.name`), 'Robin'); eq(G(`players[0].def.color`), G(`TH.pf.lila[0]`));
  eq(G(`players[0].def.ink`), G(`TH.pf.lila[1]`)); eq(G(`players[0].def.rgb`), G(`Profil.hexRgb(TH.pf.lila[0])`));
  eq(G(`new Set(players.map(p=>p.def.color)).size`), 4);
  eq(G(`players[1].def.name`), 'Computer 1');
  eq(G(`PDEF[0].name`), 'Spieler 1', 'PDEF bleibt unverändert');
});
test('Profil: Hell/Dunkel wechselt den Ton der Profilfarbe', () => {
  try {
    G(`applyTheme('dark')`); eq(G(`players[0].def.color`), G(`THEMES.dark.pf.lila[0]`));
    eq(G(`players[1].def.color`), G(`THEMES.dark.pf.rot[0]`));
  } finally { G(`applyTheme('light')`); }
  eq(G(`players[0].def.color`), G(`THEMES.light.pf.lila[0]`));
});
test('Profil: Teammodus behält Teamfarben, Name bleibt', () => {
  try {
    G(`tankCount=4; teamMode=true; newGame(true)`);
    eq(G(`players[0].def.color`), G(`TH.p[0][0]`)); eq(G(`players[0].def.name`), 'Robin');
    eq(G(`players[2].def.color`), G(`TH.p[0][0]`));
  } finally { G(`teamMode=false`); }
});
test('Profil: Farbtöne heutig, lesbar, unterscheidbar', () => {
  for (const th of ['light','dark']) {
    eq(G(`FARB_REIHE.slice(0,6).map(k=>THEMES.${th}.pf[k])`), G(`THEMES.${th}.p.slice(0,6)`));
    const t = G(`THEMES.${th}.pf`), bg = G(`THEMES.${th}.paper`);
    // Schrift (ink): 3,0 – die heutigen Töne von Orange und Pink (hell) liegen darunter nicht, bleiben aber Hex-genau
    for (const k of G('Profil.FARBEN')) { ok(kontrast(t[k][0], bg) >= 2.2, th + ' ' + k); ok(kontrast(t[k][1], bg) >= 3, th + ' ' + k + ' ink'); }
    const ks = G('Profil.FARBEN');
    for (const a of ks) for (const b of ks) if (a < b) ok(abstand(t[a][0], t[b][0]) >= 20, th + ' ' + a + '/' + b);
  }
});
test('Profil online: Gastgeber verteilt Namen und Farben je Platz', () => {
  G(`net={role:'host', n:2, code:'ABCDE', guests:new Map([[1,{slot:1, pf:{id:'bbbbbbbbbbbb',name:'Max',farbe:'lila'}, send(m){ if (m.t === 'pf') window.__pfm = m; }}]]), remoteIns:{1:{thr:0,rot:0,fire:0}}, connected:true, started:true}; tankCount=2; newGame()`);
  eq(G(`net.pf.map(x=>x&&x.name)`), ['Robin','Max']);
  ok(G(`net.pf[0].farbe !== net.pf[1].farbe`));   // beide wollten Lila: Gastgeber behält, Max bekommt eine freie
  eq(G(`players.map(p=>p.def.name)`), ['Robin','Max']);
  eq(G(`window.__pfm.t + ':' + JSON.stringify(window.__pfm.l)`), 'pf:[["Robin","lila"],["Max","rot"]]');
});
test('Profil online: Sieg wird nur mit Sitz gemeldet, Abbruch nur ohne Meldung', () => {
  G(`winner=0; profilSieg()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0, 'ohne Sitz keine Meldung');
  G(`Profil.setzeSitz('ABCDE', Profil.laden()); winner=0; profilSieg()`);
  const e = G(`Profil.ergebnisseHolen('ABCDE')`);
  eq(e.map(x=>x.text), ['Robin']); eq(e[0].sieger, ['aaaaaaaaaaaa']);
  G(`profilAbbruch()`); eq(G(`Profil.ergebnisseHolen('ABCDE').length`), 0, 'nach einem Sieg kein –');
  G(`net.gemeldet = false; profilAbbruch(); profilAbbruch()`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x=>x.text)`), ['–']);
});
test('Profil online: Computer-Sieg und Team-Sieg', () => {
  G(`winner=1; aiCtl[1]=aiNew(1,1); profilSieg(); aiCtl[1]=null`);
  eq(G(`Profil.ergebnisseHolen('ABCDE').map(x=>x.text + '|' + x.sieger.length)`), ['Computer|0']);
  try {
    G(`tankCount=4; teamMode=true; newGame(); winner=2; profilSieg()`);
    const e = G(`Profil.ergebnisseHolen('ABCDE')`);
    eq(e.map(x=>x.text), ['Team Blau (Robin, Computer 1)']); eq(e[0].sieger, ['aaaaaaaaaaaa']);
  } finally { G(`teamMode=false; tankCount=2`); }
});
test('Profil online: Freund übernimmt Namen und Farben vom Gastgeber', () => {
  G(`net={role:'client', me:1, code:'ABCDE', connected:true}; tankCount=2; aiCtl=[null,null]; demo=true; mkPlayers();
     onNetData({t:'pf', l:[['Robin','lila'],['<b>Max</b>','rot']]})`);
  eq(G(`players.map(p=>p.def.name)`), ['Robin','<b>Max</b>']);
  eq(G(`players[1].def.color`), G(`TH.pf.rot[0]`));
  G(`onNetData({t:'pf', l:[['X','tuerkis'], 5]})`);
  eq(G(`players.map(p=>p.def.name)`), ['Spieler 1','Spieler 2']);
});
test('Profil: aufräumen', () => { G(`net = null; demo = false; teamMode = false; tankCount = 2; state = 'title'`); speicherLeeren(); });
test('Fix: Gastgeber ohne Profil meldet den Sieg des Freundes', () => {
  speicherLeeren();
  G(`demo = true; net={role:'host', n:2, code:'HHHHH', guests:new Map([[1,{slot:1, pf:{id:'bbbbbbbbbbbb',name:'Max',farbe:'lila'}, send(){}}]]), remoteIns:{1:{thr:0,rot:0,fire:0}}, connected:true, started:true}; tankCount=2; newGame()`);
  G(`Profil.setzeLobbyspiel('HHHHH'); winner = 1; profilSieg()`);
  eq(G(`Profil.ergebnisseHolen('HHHHH').map(e => e.text)`), ['Max']);
  G(`net = null; demo = false; state = 'title'`); speicherLeeren();
});
test('Teamspiel: 6 s bis zum Wiedereinstieg (mit und ohne Demo), ohne Team weiter 2 s', () => {
  const treffer = () => G(`players[1].protT = 0; players[1].shieldT = 0; hit(players[1], players[0]); players[1].respawnT`);
  try {
    G(`demo = false; modeKey = 'hunt'; target = 99; tankCount = 4; teamMode = true; newGame(true)`);
    eq(treffer(), 6, 'Team, ohne Demo');
    ok(G(`modeDesc()`).startsWith('Nach 6 Sekunden'), G(`modeDesc()`));
    G(`demo = true; newGame(true)`);
    eq(treffer(), 6, 'Team, Demo');
    G(`teamMode = false; newGame(true)`);
    eq(treffer(), 2, 'ohne Team, Demo');
    G(`demo = false; newGame(true)`);
    eq(treffer(), 2, 'ohne Team, ohne Demo');
    ok(G(`modeDesc()`).startsWith('Nach 2 Sekunden'), G(`modeDesc()`));
  } finally { G(`demo = false; teamMode = false; tankCount = 2; modeKey = 'classic'; state = 'title'`); }
});

// ---------- Apfel: Apple-Look (iOS-Systemfarben), Panzer behalten ihre Farben ----------
// Panzerfarben vom 2026-12-12 (Robin hat sie ausdrücklich zurückgeholt): hell aus PDEF, dunkel aus THEMES.dark.p
const PANZER_HELL = [['#1f6f86', '#185a6d'], ['#d0553a', '#a8402a'], ['#2e8b57', '#256f46'], ['#e0861a', '#b56a12'], ['#6a4fb0', '#563f91'], ['#d66a8c', '#b0536f']];
const PANZER_DUNKEL = [['#4fb3cf', '#73c6dd'], ['#f07a5c', '#f59a82'], ['#5fcf8a', '#85dda6'], ['#f0a83a', '#f5c06a'], ['#9c86e8', '#b6a5f0'], ['#f08fae', '#f4aec6']];
test('Apfel: Flächen in iOS-Systemfarben, kein Rummel-Lack mehr', () => {
  eq(G(`THEMES.light.sheet`), '#FFFFFF'); eq(G(`THEMES.light.paper`), '#F2F2F7');
  eq(G(`THEMES.dark.sheet`), '#2C2C2E'); eq(G(`THEMES.dark.paper`), '#1C1C1E');
  eq(G(`typeof THEMES.light.r`), 'undefined', 'Rummel-Lack hell'); eq(G(`typeof THEMES.dark.r`), 'undefined', 'Rummel-Lack dunkel');
  ok(G(`typeof Apfel === 'object' && typeof Rummel === 'undefined'`), 'Apfel geladen, Rummel nicht');
  ok(!G(`[...document.querySelectorAll('link[rel=stylesheet],script[src]')].some(e => /rummel|mali/i.test(e.getAttribute('href') || e.getAttribute('src')))`), 'Rummel-Dateien geladen');
  ok(!G(`/Mali|Caveat|Permanent/.test(UI + MONO)`), 'alte Schrift auf der Zeichenfläche');
  ok(G(`document.querySelector('#lobby .card').classList.contains('a-sheet')`), 'Online-Karte ist kein Sheet');
});
test('Apfel: Panzer behalten ihre Farben (PDEF, Ketten, Turm)', () => {
  try {
    G(`applyTheme('light')`);
    eq(G(`PDEF.slice(0, 6).map(d => [d.color, d.ink])`), PANZER_HELL, 'PDEF hell');
    eq(G(`THEMES.light.p.slice(0, 6)`), PANZER_HELL); eq(G(`THEMES.dark.p.slice(0, 6)`), PANZER_DUNKEL);
    eq(G(`[THEMES.light.kette, THEMES.light.glied, THEMES.light.turm, THEMES.dark.kette, THEMES.dark.glied, THEMES.dark.turm]`),
      ['#2b2620', 'rgba(243,238,227,0.45)', '#fbf8f1', '#d4d0c5', 'rgba(26,29,27,0.55)', '#222624']);
    G(`applyTheme('dark')`);
    eq(G(`PDEF.slice(0, 6).map(d => [d.color, d.ink])`), PANZER_DUNKEL, 'PDEF dunkel');
  } finally { G(`applyTheme('light')`); }
});
// Kopfzeile zu zweit: Power-ups, Punkte und Kapseln liegen nie unter der Glas-Fläche in der Mitte und nie über der oberen Feldwand
test('Apfel: Kopfzeile zu zweit überdeckt nichts (Ziel 10 mit 4 Wirkungen, König bis 30, kleine Fenster)', () => {
  const lage = (k, vy, setup) => G(`(() => { const k0 = K, vy0 = VY, g0 = glas, r = [];
    try { K = ${k}; VY = ${vy}; ${setup}; state = 'play'; freezeT = 0; goT = 0; paused = false; endT = 0; lastRoundWinner = -1;
      glas = (x, y, w, h) => r.push([x, y, w, h]); drawHud(); } finally { K = k0; VY = vy0; glas = g0; }
    return r; })()`);
  const faelle = [
    ['Ziel 10, 4 Wirkungen', 1, 0, `modeKey='classic'; tankCount=2; teamMode=false; newGame(true); target=10;`],
    ['König bis 30', 1, 0, `modeKey='king'; tankCount=2; teamMode=false; newGame(true); target=30; players[0].score=22;`],
    ['Querformat 844 × 390', 0.54, 0, `modeKey='classic'; tankCount=2; teamMode=false; newGame(true); target=10;`],
    ['Hochformat 390 × 844', 0.3047, 312, `modeKey='classic'; tankCount=2; teamMode=false; newGame(true); target=5;`],
    ['Hochformat, König bis 30', 0.3047, 312, `modeKey='king'; tankCount=2; teamMode=false; newGame(true); target=30;`],
  ];
  try {
    for (const [name, k, vy, setup] of faelle) {
      const r = lage(k, vy, setup + ` for (const p of players) { p.weapon='laser'; p.ammo=1; p.shieldT=8; p.speedT=6; p.confT=4; }`);
      const mitte = r.find(([x, y, w]) => Math.abs(x + w / 2 - G('W') / 2) < 1);
      ok(mitte, name + ': Mitte fehlt');
      ok(r.length === 1 + 2 + 2 * 4, name + ': Kapseln fehlen (' + r.length + ')');
      const wand = G('OY - T / 2');
      const schnitt = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
      r.forEach((q, i) => {
        ok(q[1] + q[3] <= wand + 0.5, name + ': reicht über die Feldwand ' + JSON.stringify(q));
        r.forEach((o, j) => { if (j > i) ok(!schnitt(q, o), name + ': Kapseln überdecken sich ' + JSON.stringify([q, o])); });
      });
    }
  } finally { G(`modeKey='classic'; target=5; state='title'; for (const p of players) { p.weapon=null; p.shieldT=0; p.speedT=0; p.confT=0; }`); }
});
test('Bewegung reduzieren: kein Bildschirmwackeln, „Los“ ohne Zoom', () => {
  // Versatz der Wände beim Zeichnen mit Wackeln (shake = 20), einmal mit, einmal ohne „Bewegung reduzieren“
  const lauf = ruhig => G(`(() => { const r = Apfel.ruhig, d = ctx.drawImage, t = ctx.fillText; let wand = null, los = null;
    Apfel.ruhig = () => ${ruhig};
    ctx.drawImage = function (b, x, y) { if (!wand && b === wallCv) wand = [x, y]; return d.apply(this, arguments); };
    ctx.fillText = function (s) { if (s === 'Los') los = ctx.font; return t.apply(this, arguments); };
    try { shake = 20; goT = 0.5; render(); } finally { Apfel.ruhig = r; ctx.drawImage = d; ctx.fillText = t; shake = 0; goT = 0; }
    return [wand, los]; })()`);
  try {
    G(`tankCount=2; newGame(true); state='play'; freezeT=0; paused=false; lastRoundWinner=-1`);
    const [still, losStill] = lauf(true), [wackel, losWackel] = lauf(false);
    eq(still, [0, 0], 'Wackelversatz bei „Bewegung reduzieren“');
    ok(Math.abs(wackel[0]) + Math.abs(wackel[1]) > 0, 'ohne „Bewegung reduzieren“ wackelt nichts');
    ok(losStill && losWackel && losStill !== losWackel, 'Größe von „Los“ hängt nicht an „Bewegung reduzieren“: ' + losStill + ' / ' + losWackel);
  } finally { G(`state='title'`); }
});
test('Controller: im Rikoschett-Menü bedient der Controller nur das Spiel, nicht die Leiste', () => {
  G(`state='title'; paused=false; menu=null; window.__pads=[{id:'Pad',connected:true,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}];
     Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__pads});
     document.activeElement && document.activeElement.blur(); pressed.clear(); leisteSync()`);
  let t = 5000;
  const tipp = i => { G(`__pads[0].buttons[${i}].pressed=true; Apfel.controller.schritt(${t += 16})`); G(`__pads[0].buttons[${i}].pressed=false; Apfel.controller.schritt(${t += 16})`); };
  try {
    tipp(13); tipp(0); tipp(1);
    ok(!G(`pressed.has('GameMenu')`), 'A hat „Alle Spiele“ gedrückt');
    ok(G(`document.activeElement !== document.getElementById('zurueck')`), 'Fokus auf „Alle Spiele“');
  } finally { G(`pressed.clear(); __pads = []; Apfel.controller.schritt(${t += 16}); menuSel = 0`); }
});
test('Demo-Knopf in der Leiste nur mit ?demo in der Adresse', () => {
  // die Testseite lädt Rikoschett ohne ?demo
  eq(G(`DEMO_URL`), false);
  G(`leisteSync()`);
  ok(G(`document.getElementById('btnDemo').hidden`), 'Demo-Knopf ohne ?demo sichtbar');
});

// ---------- Controller im Menü (Canvas): Fokus auf den Klickflächen ----------
const PADS = n => G(`window.__pads = Array.from({ length: ${n} }, (_, j) => ({ id: 'Pad ' + j, connected: true,
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }));
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => window.__pads })`);
let pt = 9000;
const bild = () => G(`pollPads(); padMenue(${pt += 16}); handleMeta(); render(); pressed.clear()`);
const knopf = (i, an, pad = 0) => G(`__pads[${pad}].buttons[${i}].pressed = ${an}`);
const tippe = (i, pad = 0) => { knopf(i, true, pad); bild(); knopf(i, false, pad); bild(); };
const padAufraeumen = () => G(`__pads = []; pollPads(); net = null; state = 'title'; paused = false; menu = null; padFokus = null; padZuletzt = false; pressed.clear(); genMaze()`);
const padStart = () => { PADS(1); G(`state = 'title'; paused = false; menu = null; net = null; padFokus = null; padZuletzt = false; pressed.clear(); render()`); bild(); };

test('Controller Menü: Titel startet auf Los, Steuerkreuz wandert, A drückt die Fläche', () => {
  try {
    padStart();
    eq(G(`padFokus`), 'Go');
    tippe(12);
    ok(G(`padFokus !== 'Go'`), 'Steuerkreuz hoch bewegt nicht');
    ok(G(`padZuletzt`), 'padZuletzt nicht gesetzt');
    const r = G(`(() => { const h = hotspots.find(h => h.code === padFokus), z = zeichnePadFokus(); return !!h && !!z && z.x <= h.x && z.y <= h.y && z.x + z.w >= h.x + h.w; })()`);
    ok(r, 'Ring nicht um die markierte Fläche');
    for (let i = 0; i < 12 && !G(`String(padFokus).startsWith('Mode:')`); i++) tippe(12);
    const code = G(`padFokus`);
    ok(code.startsWith('Mode:'), 'keine Modus-Kachel erreicht: ' + code);
    // eine andere Kachel als die gewählte ansteuern, damit A etwas ändert
    if (code.slice(5) === G(`modeKey`)) tippe(15);
    const ziel = G(`padFokus`);
    ok(ziel.startsWith('Mode:'), 'rechts keine Modus-Kachel: ' + ziel);
    tippe(0);
    eq(G(`modeKey`), ziel.slice(5), 'A drückt die markierte Kachel nicht');
  } finally { padAufraeumen(); }
});
test('Controller Menü: Start ist Los, B im Titel tut nichts', () => {
  try {
    padStart();
    tippe(1);
    eq(G(`state`), 'title', 'B im Titel');
    tippe(9);
    eq(G(`state`), 'play', 'Start startet nicht');
  } finally { padAufraeumen(); }
});
test('Controller Menü: Fenster Steuerung, B schließt', () => {
  try {
    padStart();
    G(`menu = 'controls'`); bild(); bild();
    eq(G(`padFokus`), 'Close');
    tippe(1);
    eq(G(`menu`), null, 'B schließt das Fenster nicht');
  } finally { padAufraeumen(); }
});
test('Controller Menü: Pause mit Fokus auf Weiter, B spielt weiter', () => {
  try {
    padStart();
    G(`newGame(); state = 'play'; paused = false`); bild();
    tippe(9);
    ok(G(`paused`), 'Start pausiert nicht');
    bild();
    eq(G(`padFokus`), 'Escape', 'Fokus nicht auf Weiter');
    tippe(1);
    ok(!G(`paused`), 'B spielt nicht weiter');
  } finally { padAufraeumen(); }
});
test('Controller Menü: Ende startet nicht mit gehaltenem A', () => {
  try {
    padStart();
    G(`newGame(); state = 'play'`);
    knopf(0, true); bild();
    G(`players[0].score = target; winner = 0; state = 'over'`);
    bild(); bild();
    eq(G(`state`), 'over', 'gehaltenes A startet die Revanche');
    eq(G(`padFokus`), 'Space', 'Fokus nicht auf Revanche');
    knopf(0, false); bild();
    tippe(0); eq(G(`state`), 'over', 'gleich nach dem Sieg gedrückt'); knopf(0, false); bild();
    G(`overSeit = -Infinity`); tippe(0);
    eq(G(`state`), 'play', 'neues A startet die Revanche nicht');
  } finally { padAufraeumen(); }
});
test('Controller Menü: Online-Gast im Titel hat keinen Fokus', () => {
  try {
    padStart();
    G(`net = { role: 'client' }`); bild(); tippe(13);
    eq(G(`padFokus`), null);
    eq(G(`zeichnePadFokus()`), null);
  } finally { padAufraeumen(); }
});
test('Controller Menü: zweiter Controller bedient auch', () => {
  try {
    padStart(); PADS(2); bild();
    tippe(12, 1);
    ok(G(`padFokus !== 'Go'`), 'zweiter Controller bewegt nicht');
  } finally { padAufraeumen(); }
});
test('Controller Menü: Maus und Tastatur danach wie früher', () => {
  try {
    padStart();
    tippe(12);
    G(`cv.dispatchEvent(new MouseEvent('mousemove'))`);
    ok(!G(`padZuletzt`), 'Maus nimmt den Controller nicht weg');
    eq(G(`zeichnePadFokus()`), null, 'Ring bleibt nach der Maus');
    G(`menuSel = 0; pressed.add('ArrowDown'); handleMeta(); pressed.clear()`);
    eq(G(`menuSel`), 1, 'Pfeiltaste wählt die Spielart nicht mehr');
  } finally { padAufraeumen(); G(`menuSel = 0`); }
});
test('Controller Menü: hoch aus dem Titel in die Leiste und wieder zurück', () => {
  try {
    padStart();
    for (let i = 0; i < 15 && !G(`leisteFokus`); i++) tippe(12);
    ok(G(`leisteFokus`), 'Leiste nicht erreicht');
    eq(G(`document.activeElement.id`), 'zurueck', 'Fokus nicht auf „Alle Spiele“');
    ok(G(`document.documentElement.classList.contains('a-controller-fokus')`), 'kein Fokusring in der Leiste');
    eq(G(`zeichnePadFokus()`), null, 'Ring auf dem Canvas bleibt, obwohl die Leiste den Fokus hat');
    // in der Leiste bedient apfel.js; runter findet dort nichts mehr und gibt an Rikoschett zurück
    // erst ein leeres Bild (wie im echten Ablauf zwischen zwei Drücken), dann runter
    G(`leisteSync(); Apfel.controller.schritt(${pt += 16}); __pads[0].buttons[13].pressed = true; Apfel.controller.schritt(${pt += 16})`);
    G(`__pads[0].buttons[13].pressed = false; Apfel.controller.schritt(${pt += 16})`);
    ok(!G(`leisteFokus`), 'runter holt den Fokus nicht zurück');
    eq(G(`padFokus`), 'Go');
    ok(G(`document.activeElement !== document.getElementById('zurueck')`), 'Fokus bleibt auf „Alle Spiele“');
  } finally { G(`leisteFokus = false; Apfel.controller.menue(false)`); padAufraeumen(); }
});
test('Controller Menü: Titel, Pause und Ende zeigen Controller-Tasten', () => {
  G(`window.__caps = []; window.__kc = keycap; keycap = function (l) { __caps.push(l); return __kc.apply(this, arguments); }`);
  const caps = code => { G(`__caps = []; ${code}; render()`); return G(`__caps`); };
  try {
    // im Titel keine Kappe für Los (weder auf dem Knopf noch im Hinweis darunter)
    let c = caps(`state = 'title'; menu = null; padZuletzt = true`);
    ok(!c.includes('Start') && !c.includes('Leertaste'), 'Titel mit Controller: ' + c);
    c = caps(`padZuletzt = false`);
    ok(!c.includes('Leertaste') && !c.includes('Start'), 'Titel ohne Controller: ' + c);
    G(`newGame(); state = 'play'`);
    c = caps(`paused = true; padZuletzt = true`);
    ok(c.includes('B') && !c.includes('Esc'), 'Pause mit Controller: ' + c);
    c = caps(`padZuletzt = false`);
    ok(c.includes('Esc'), 'Pause ohne Controller: ' + c);
    c = caps(`paused = false; players[0].score = target; winner = 0; state = 'over'; padZuletzt = true`);
    ok(c.includes('Start') && c.includes('B') && !c.includes('Esc'), 'Ende mit Controller: ' + c);
  } finally { G(`keycap = __kc`); padAufraeumen(); }
});
// echte Bilder (step), damit auch update() läuft: A darf nicht im selben Bild weiterspielen und schießen
const schritt2 = () => G(`step(${pt += 16}, true)`);
const tippeEcht = i => { knopf(i, true); schritt2(); knopf(i, false); schritt2(); };
test('Controller Menü: A auf Weiter spielt weiter, ohne zu schießen', () => {
  try {
    padStart();
    G(`newGame(); state = 'play'; paused = false; freezeT = 0; bullets.length = 0`); schritt2(); schritt2();
    tippeEcht(9);
    ok(G(`paused`), 'Start pausiert nicht');
    eq(G(`padFokus`), 'Escape');
    G(`bullets.length = 0`);
    tippeEcht(0);
    ok(!G(`paused`), 'A auf Weiter spielt nicht weiter');
    eq(G(`bullets.length`), 0, 'A hat beim Weiterspielen geschossen');
  } finally { padAufraeumen(); }
});
test('Controller Menü: Start im Spiel zeigt danach Controller-Tasten und Ring', () => {
  try {
    padStart();
    G(`newGame(); state = 'play'; paused = false; padZuletzt = false`); schritt2();
    tippeEcht(9);
    ok(G(`paused`));
    ok(G(`padZuletzt`), 'Controller im Spiel zählt nicht als zuletzt benutzt');
  } finally { padAufraeumen(); }
});
// ---- „Da bist du“: Markierung am eigenen Panzer nach jedem Einstieg ----
const fundAn = () => G(`Object.keys(fund).filter(i => fund[i].rest > 0).map(Number)`);
test('Eigener Panzer wird nach Rundenstart und Wiedereinstieg kurz markiert, Computer nicht', () => {
  try {
    G(`net = null; demo = false; modeKey = 'hunt'; teamMode = false; tankCount = 6; mapKind = 'maze'; fund = {}; newGame(true); fundSync(0)`);
    eq(fundAn(), [0], 'Rundenstart');
    G(`render()`);
    G(`freezeT = 0; fundSync(1.4); fundSync(1.8)`); eq(fundAn(), [0], 'nach dem Start zu früh weg');
    G(`fundSync(0.2)`); eq(fundAn(), [], 'bleibt stehen');
    G(`players[0].alive = false; fundSync(0.1)`); eq(fundAn(), [], 'markiert einen kaputten Panzer');
    G(`players[2].alive = false; fundSync(0.1); respawn(players[2]); fundSync(0.1)`); eq(fundAn(), [], 'Computer markiert');
    G(`respawn(players[0]); fundSync(0.1)`); eq(fundAn(), [0], 'Wiedereinstieg');
    G(`paused = true; fundSync(5); paused = false`); eq(fundAn(), [0], 'läuft in der Pause ab');
    G(`fundSync(5); round++; fundSync(0)`); eq(fundAn(), [0], 'neue Runde');
    G(`state = 'title'; fundSync(0)`); eq(fundAn(), []);
  } finally { G(`state = 'title'; modeKey = 'classic'; tankCount = 2; vsAI = false; fund = {}; genMaze()`); }
});
test('Eigener Panzer: zu zweit an einem Gerät beide mit Namen, online nur der eigene mit „Du“', () => {
  G(`window.__t = []; window.__tx = text; text = function (t) { __t.push(t); return __tx.apply(this, arguments); }`);
  const schilder = () => G(`(__t = [], drawFund(), __t.filter(t => ['Du', 'Spieler 1', 'Spieler 2'].includes(t)))`);
  try {
    G(`net = null; demo = false; modeKey = 'classic'; teamMode = false; tankCount = 2; fund = {}; newGame(false); fundSync(0)`);
    eq(fundAn(), [0, 1]); eq(schilder(), ['Spieler 1', 'Spieler 2']);
    for (const [rolle, platz] of [[`{ role: 'host', guests: new Map(), remoteIns: {} }`, 0], [`{ role: 'client', me: 1 }`, 1]]) {
      G(`net = ${rolle}; aiCtl = [null, null]; fund = {}; fundSync(0)`);
      eq(fundAn(), [platz], rolle); eq(schilder(), ['Du'], rolle);
    }
    // beim Gast kommt das Wiedereinsteigen nur über den Spielstand des Gastgebers an
    G(`fundSync(9); players[1].alive = false; fundSync(0.1); players[1].alive = true; players[1].x = 300; fundSync(0.1)`); eq(fundAn(), [1], 'Gast');
    G(`endT = 1`); eq(schilder(), [], 'nach dem Rundenende'); G(`endT = 0`);
  } finally { G(`text = __tx; net = null; state = 'title'; vsAI = false; fund = {}; genMaze()`); }
});
// ---- Bildschirmsteuerung (apfel/touch.js) ----
const finger = (id, typ, pid, x, y) => G(`document.getElementById('${id}').dispatchEvent(new PointerEvent('${typ}',
  { pointerId: ${pid}, clientX: ${x}, clientY: ${y}, bubbles: true, pointerType: 'touch' }))`);
const touchStart = (zwei = false) => G(`window.__fa = window.__fa || Finger.aktiv; Finger.aktiv = () => true; net = null; demo = false; menu = null; modeKey = 'classic';
  teamMode = false; tankCount = 2; mapKind = 'maze'; newGame(${!zwei}); freezeT = 0; goT = 0; pressed.clear(); touchSync()`);
const touchEnde = () => G(`Finger.loslassen(); Finger.aktiv = window.__fa; net = null; paused = false; state = 'title'; vsAI = false; pressed.clear(); touchSync(); resize(); genMaze()`);
const ecke = (id, fx = 0.5, fy = 0.5) => G(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return [r.left + r.width * ${fx}, r.top + r.height * ${fy}]; })()`);
test('Touch: Bildschirmsteuerung nur mit dem Finger und nur im laufenden Spiel; zu zweit zwei Hälften', () => {
  try {
    const da = () => G(`[!touchUi.hidden, !document.getElementById('touchFeuer1').hidden]`);
    touchStart(); eq(da(), [true, false], 'gegen den Computer');
    touchStart(true); eq(da(), [true, true], 'zu zweit');
    const [a, b, c, d] = ['touchFeld0', 'touchFeuer0', 'touchFeuer1', 'touchFeld1'].map(i => G(`(() => { const r = document.getElementById('${i}').getBoundingClientRect(); return [r.left, r.right]; })()`));
    ok(a[1] <= b[0] && b[1] <= c[0] && c[1] <= d[0], 'Felder und Knöpfe überlappen: ' + JSON.stringify([a, b, c, d]));
    G(`paused = true; touchSync()`); ok(G(`touchUi.hidden`), 'in der Pause sichtbar');
    eq(G(`[...touchKnoepfe.querySelectorAll('button')].map(b => b.textContent)`), ['Weiter', 'Zum Menü']);
    // der andere spielt mit Tastatur oder Controller: die Steuerung bleibt das Spiel über da
    G(`paused = false; Finger.aktiv = () => false; touchSync()`); ok(!G(`touchUi.hidden`), 'zu zweit weg, sobald einer die Tastatur benutzt');
    touchStart(); G(`Finger.aktiv = () => false; touchSync()`); ok(G(`touchUi.hidden && touchKnoepfe.hidden`), 'allein ohne Finger sichtbar');
  } finally { touchEnde(); }
});
test('Touch: zu zweit hochkant überlappen die Knöpfe nicht, ab vier Panzern passt der Punktekopf über das Feld', () => {
  const alt = [frame.style.width, frame.style.height];
  try {
    for (const [w, h] of [[390, 844], [375, 553], [320, 568]]) {
      frame.style.width = w + 'px'; frame.style.height = h + 'px';
      touchStart(true); G(`resize()`);
      const r = ['touchFeuer0', 'touchFeuer1', 'touchFeld0', 'touchFeld1'].map(i => G(`(() => { const r = document.getElementById('${i}').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`));
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++)
        ok(r[i][2] <= r[j][0] || r[j][2] <= r[i][0] || r[i][3] <= r[j][1] || r[j][3] <= r[i][1], w + ' × ' + h + ': ' + i + ' und ' + j + ' überlappen ' + JSON.stringify([r[i], r[j]]));
      ok(r[0][1] >= G(`VY + (OY + ROWS * CS) * K`), w + ' × ' + h + ': Knopf liegt auf dem Feld');
      G(`tankCount = 6; newGame(true); resize()`); ok(G(`drawHudHoch()`), w + ' × ' + h + ': Punktekopf passt nicht');
    }
  } finally { frame.style.width = alt[0]; frame.style.height = alt[1]; G(`tankCount = 2`); touchEnde(); }
});
test('Touch: Daumen in der Ecke aufgelegt lenkt nicht; am Rand reicht ein kürzerer Weg', () => {
  try {
    touchStart();
    const unten = G(`innerHeight`) - 4;
    finger('touchFeld0', 'pointerdown', 1, 4, unten); eq(G(`[touchStick[0].an, touchStick[0].len]`), [true, 0], 'aufgelegt');
    finger('touchFeld0', 'pointermove', 1, 4, unten - 52); eq(G(`touchStick[0].len`), 1, 'nach oben');
    finger('touchFeld0', 'pointerup', 1, 4, unten);
    finger('touchFeld0', 'pointerdown', 2, 30, 400); finger('touchFeld0', 'pointermove', 2, 4, 400);
    eq(G(`[touchStick[0].len, Math.abs(touchStick[0].winkel) > 3.1]`), [1, true], 'zum nahen Rand');
  } finally { touchEnde(); }
});
test('Controller mit Achse in Ruhe auf −1 nimmt dem Finger die Steuerung nicht weg', () => {
  try {
    padStart(); G(`__pads[0].axes = [0, 0, -1, 0]`); bild(); G(`padZuletzt = false`); bild(); bild();
    ok(!G(`padZuletzt`), 'ruhende Achse zählt als Benutzung');
    G(`__pads[0].axes = [1, 0, -1, 0]`); bild(); ok(G(`padZuletzt`), 'echte Bewegung zählt nicht');
  } finally { padAufraeumen(); }
});
test('Touch: wenig ziehen zielt nur, weit ziehen fährt; loslassen hält an', () => {
  try {
    touchStart();
    G(`Object.assign(players[0], { x: 640, y: 396, a: 0, v: 0 }); segs = []`);
    const [x, y] = ecke('touchFeld0');
    const lenken = (dx, dy) => { finger('touchFeld0', 'pointermove', 1, x + dx, y + dy); return G(`readInput(HUMAN, null, 0)`); };
    finger('touchFeld0', 'pointerdown', 1, x, y);
    eq(G(`(({ thr, rot }) => [thr, rot])(readInput(HUMAN, null, 0))`), [0, 0], 'Daumen liegt nur');
    let i = lenken(0, 20); ok(i.rot === 1 && i.thr === 0, 'zielen nach unten: ' + JSON.stringify(i));
    i = lenken(52, 0); ok(i.rot === 0 && i.thr === 1, 'fahren nach rechts: ' + JSON.stringify(i));
    i = lenken(-52, 1); ok(Math.abs(i.rot) === 1 && i.thr === 0, 'umdrehen, ohne vorher loszufahren: ' + JSON.stringify(i));
    finger('touchFeld0', 'pointerup', 1, x, y);
    eq(G(`(({ thr, rot }) => [thr, rot])(readInput(HUMAN, null, 0))`), [0, 0], 'losgelassen');
  } finally { touchEnde(); }
});
test('Touch: der Panzer schwingt beim Zielen nicht nach und trifft die Richtung genau', () => {
  try {
    touchStart();
    const weg = G(`(() => { const p = players[0]; p.a = 0; let max = 0; for (let k = 0; k < 120; k++) { const i = touchFahrt(p, 1.2, 0.4); p.a += i.rot * 3.3 / 60; max = Math.max(max, p.a); } return [p.a, max]; })()`);
    ok(Math.abs(weg[0] - 1.2) < 0.005 && weg[1] < 1.21, 'Ziel 1,2, erreicht ' + weg);
    // verwirrt: updatePlayer dreht Lenken und Gas um, der Panzer fährt genau verkehrt herum
    const i = G(`(() => { const p = players[0]; p.a = Math.PI; p.confT = 5; return touchFahrt(p, 0, 1); })()`);
    ok(i.thr === -1 && Math.abs(i.rot) < 0.01, 'verwirrt: ' + JSON.stringify(i));
  } finally { touchEnde(); }
});
test('Touch: zu zweit lenkt und schießt jeder nur seinen Panzer, auch gleichzeitig', () => {
  try {
    touchStart(true);
    const [x, y] = ecke('touchFeld1');
    finger('touchFeld1', 'pointerdown', 2, x, y); finger('touchFeld1', 'pointermove', 2, x, y - 52);
    G(`players[0].a = 0; players[1].a = 0`);
    const a = G(`getInput(0, 1 / 60)`), b = G(`getInput(1, 1 / 60)`);
    eq([a.thr, a.rot], [0, 0], 'Panzer 1 fährt mit'); eq(b.rot, -1, 'Panzer 2 dreht nicht');
    finger('touchFeuer0', 'pointerdown', 3, 5, 5); finger('touchFeuer1', 'pointerdown', 4, 5, 5);
    eq(G(`[getInput(0, 1 / 60).fire, getInput(1, 1 / 60).fire]`), [true, true]);
    G(`pressed.clear()`); eq(G(`getInput(0, 1 / 60).fire`), false, 'ein Druck, ein Schuss');
  } finally { touchEnde(); }
});
test('Touch: nichts bleibt hängen (Abbruch, Pause, Rundenende)', () => {
  try {
    touchStart();
    const [x, y] = ecke('touchFeld0'), an = () => G(`touchStick[0].an`);
    finger('touchFeld0', 'pointerdown', 1, x, y); finger('touchFeld0', 'pointermove', 1, x + 50, y); ok(an());
    finger('touchFeld0', 'pointercancel', 1, x, y); ok(!an(), 'nach Abbruch');
    finger('touchFeld0', 'pointerdown', 1, x, y); G(`paused = true; touchSync()`); ok(!an(), 'in der Pause');
    G(`paused = false; touchSync()`); finger('touchFeld0', 'pointermove', 1, x + 50, y); ok(!an(), 'alter Finger lenkt nach der Pause weiter');
    finger('touchFeld0', 'pointerdown', 2, x, y); G(`winner = 0; state = 'over'; touchSync()`); ok(!an(), 'am Ende');
    eq(G(`[...touchKnoepfe.querySelectorAll('button')].map(b => b.textContent)`), ['Noch mal', 'Menü']);
    G(`touchKnoepfe.querySelector('button').click()`); ok(!G(`pressed.has('Space')`), 'Tipp im ersten Moment startet schon neu');
    G(`touchLeisteSeit = -1e6; touchKnoepfe.querySelector('button').click()`); ok(G(`pressed.has('Space')`), 'Noch mal geht nicht');
  } finally { touchEnde(); }
});
test('Touch online: der Gast schickt die Richtung, der Gastgeber lenkt; Unsinn aus dem Netz zählt nicht', () => {
  try {
    touchStart();
    G(`net = { role: 'host', n: 2, connected: true, guests: new Map(), remoteIns: { 1: { thr: 0, rot: 0, fire: 0 } } }; players[1].a = 0; players[1].confT = 0; aiCtl[1] = null`);
    const gast = m => { G(`onNetData(${m}, { slot: 1 })`); return G(`getInput(1, 1 / 60)`); };
    let i = gast(`{ t: 'in', thr: 0, rot: 0, f: 1, z: 1.5, g: 1 }`); ok(i.rot === 1 && i.fire === true, JSON.stringify(i));
    i = gast(`{ t: 'in', thr: 0, rot: 0, f: 0, z: 0, g: 1 }`); ok(i.thr === 1 && i.rot === 0, JSON.stringify(i));
    i = gast(`{ t: 'in', thr: 0, rot: 0, f: 0, z: 0, g: 99 }`); eq(i.thr, 1, 'Auslenkung nicht begrenzt');
    for (const z of [`'x'`, 'NaN', 'Infinity', '{}', 'null']) { i = gast(`{ t: 'in', thr: 0.5, rot: -0.5, f: 0, z: ${z}, g: 1 }`); eq([i.thr, i.rot], [0.5, -0.5], 'z = ' + z); }
    // als Gast: die Nachricht trägt Richtung und Auslenkung, losgelassen nicht mehr
    G(`window.__m = []; window.__s = netSend; netSend = m => __m.push(m); net = { role: 'client', me: 1, connected: true }; touchSync()`);
    const [x, y] = ecke('touchFeld0');
    finger('touchFeld0', 'pointerdown', 1, x, y); finger('touchFeld0', 'pointermove', 1, x, y + 52); G(`lastPing = 1e12; netTick(0.016, 1)`);
    finger('touchFeld0', 'pointerup', 1, x, y); G(`netTick(0.016, 2)`);
    const ms = G(`__m.filter(m => m.t === 'in')`); ok(Math.abs(ms[0].z - 1.571) < 0.01 && ms[0].g === 1, JSON.stringify(ms[0])); ok(!('z' in ms[1]), 'Richtung nach dem Loslassen: ' + JSON.stringify(ms[1]));
  } finally { G(`if (window.__s) netSend = __s; lastPing = 0`); touchEnde(); }
});
test('Touch: Menü auf dem Handy quer in Bildschirmgröße (Los rechts), Steuerung erklärt die Daumen', () => {
  const alt = [frame.style.width, frame.style.height];
  try {
    G(`window.__fa = window.__fa || Finger.aktiv; Finger.aktiv = () => true`);
    frame.style.width = '844px'; frame.style.height = '390px';
    G(`state = 'title'; menu = null; resize(); hoch.scroll = 0; render(); render()`);
    ok(G(`planHoch()`), 'quer wird das große Menü verkleinert');
    const r = c => G(`(() => { const h = hotspots.find(h => h.code === '${c}'); return [h.x * K + VX, h.y * K + VY, h.w * K, h.h * K]; })()`), go = r('Go'), art = r('Art0');
    ok(go[0] >= art[0] + art[2] && go[0] + go[2] <= 844 && go[1] + go[3] <= 390, 'Los liegt falsch: ' + go);
    ok(r('Ai:0')[2] >= 44, 'Stufen zu schmal zum Tippen');
    G(`menu = 'controls'; render()`); eq(G(`hotspots.map(h => h.code)`), ['Close', 'Noop', 'Close']);
    G(`Finger.aktiv = () => false`); ok(!G(`planHoch()`), 'mit der Maus ändert sich das Menü');
  } finally { frame.style.width = alt[0]; frame.style.height = alt[1]; G(`menu = null`); touchEnde(); }
});
test('Fenster im Hochformat: Steuerung und Power-ups bleiben im Schirm, Menü dahinter springt nicht, kleines Handy scrollt', () => {
  const alt = [frame.style.width, frame.style.height];
  const imSchirm = `hotspots.filter(h => h.code === 'Noop' || h === hotspots[0]).every(h => h.x * K + VX >= -0.5 && (h.x + h.w) * K + VX <= innerWidth + 0.5
    && h.y * K + VY >= -0.5 && (h.y + h.h) * K + VY <= innerHeight + 0.5)`;
  try {
    padStart();
    frame.style.width = '375px'; frame.style.height = '812px';
    G(`demo = false; state = 'title'; menu = null; resize(); leisteSync(); render()`);
    const oben = G(`hoch.oben`);
    for (const m of ['controls', 'pups']) {
      G(`menu = '${m}'; leisteSync(); render()`);
      eq(G(`hotspots.map(h => h.code)`), ['Close', 'Noop', 'Close'], m);
      ok(G(imSchirm), m + ': ragt aus dem Schirm');
      eq(G(`fensterHoch.max`), 0, m + ': scrollt schon auf normalem Handy');
      eq(G(`hoch.oben`), oben, m + ': Menü dahinter springt');
    }
    // kleines Handy: Inhalt länger als das Fenster, Steuerkreuz runter scrollt ihn (nicht das Menü dahinter)
    frame.style.width = '320px'; frame.style.height = '568px';
    G(`menu = 'pups'; resize()`); bild(); bild();
    ok(G(imSchirm), 'kleines Handy: ragt aus dem Schirm');
    ok(G(`fensterHoch.max > 0`), 'kleines Handy: nichts zu scrollen');
    knopf(13, true); bild(); knopf(13, false); bild();
    eq(G(`[fensterHoch.scroll > 0, hoch.scroll, menu, padFokus]`), [true, 0, 'pups', 'Close']);
    G(`hochRollen(1e4); render()`); eq(G(`fensterHoch.scroll`), G(`fensterHoch.max`), 'Scrollen nicht begrenzt');
    // anderes Fenster beginnt wieder oben; Kreuz schließt
    G(`menu = 'controls'; render()`); eq(G(`fensterHoch.scroll`), 0, 'neues Fenster beginnt nicht oben');
    eq(G(`(() => { const h = hotspots[0]; return hotspotAt({ clientX: (h.x + h.w / 2) * K + VX, clientY: (h.y + h.h / 2) * K + VY }).code; })()`), 'Close');
  } finally {
    frame.style.width = alt[0]; frame.style.height = alt[1];
    G(`menu = null; state = 'title'; hoch.scroll = 0; resize(); leisteSync(); render()`); padAufraeumen();
  }
});
test('Controller Menü: hoch im offenen Fenster bleibt im Fenster', () => {
  try {
    padStart();
    G(`menu = 'controls'`); bild(); bild();
    eq(G(`padFokus`), 'Close');
    tippe(12); tippe(12);
    ok(!G(`leisteFokus`), 'hoch verlässt das offene Fenster in die Leiste');
    eq(G(`padFokus`), 'Close');
  } finally { G(`leisteFokus = false; Apfel.controller.menue(false)`); padAufraeumen(); }
});
test('Controller Menü: verbrauchtes A gilt im selben Bild für niemanden mehr (auch nicht für den Online-Gast)', () => {
  try {
    padStart();
    G(`newGame(); state = 'play'; paused = true; render()`); bild();
    knopf(0, true);
    eq(G(`pollPads(); padMenue(${pt += 16}); [pressed.has('Escape'), pads[0].edge(0), readInput(HUMAN, pads[0]).fire]`), [true, false, false]);
  } finally { padAufraeumen(); }
});
test('Skalierung: Menü höchstens in Originalgröße, das Spiel füllt das Fenster', () => {
  const alt = [frame.style.width, frame.style.height];
  try {
    frame.style.width = '1920px'; frame.style.height = '1080px';
    G(`state = 'title'; menu = null; resize()`);
    eq(G(`K`), 1, 'Menü größer als 1280 × 720');
    G(`newGame(); state = 'play'; paused = false; step(performance.now() + 50, true)`);
    const feld = () => G(`[(OX - T / 2) * K + VX, innerWidth - ((OX + COLS * CS + T / 2) * K + VX), innerHeight - ((OY + ROWS * CS + T / 2) * K + VY), 4 * K + VY]`);
    let r = feld(); ok(r[0] + r[1] < 1920 * 0.05 && Math.abs(r[0] - r[1]) < 1, 'leerer Rand an den Seiten: ' + r); ok(r[2] >= 0 && r[3] >= 0, 'ragt oben oder unten hinaus: ' + r);
    frame.style.width = '800px'; frame.style.height = '900px'; G(`resize()`); r = feld();
    ok(r[0] >= 0 && r[0] + r[1] < 800 * 0.05, 'schmales Fenster: ' + r);
    frame.style.width = '1920px'; frame.style.height = '1080px';
    G(`state = 'title'; step(performance.now() + 100, true)`);
    eq(G(`K`), 1, 'zurück im Menü nicht wieder Originalgröße');
    // kleines Fenster: weiter verkleinern wie bisher
    frame.style.width = '960px'; frame.style.height = '540px';
    G(`resize()`);
    eq(G(`K`), 0.75);
  } finally { frame.style.width = alt[0]; frame.style.height = alt[1]; G(`state = 'title'; resize(); genMaze()`); }
});
test('Spielabend an einem Gerät: Namen und Farben auf beiden Plätzen, der Sieger bekommt den Punkt', () => {
  const vor = G(`({ modeKey, tankCount, teamMode, target })`);
  const sieg = i => G(`players.forEach(p => { p.score = 0; }); players[${i}].score = target; finishRound()`), punkte = () => G(`Profil.geraetStand(Profil.geraetLaden()).map(x => x.name + ' ' + x.punkte)`);
  G(`Profil.geraetEnde(); Profil.geraetLeute([{ name: 'Anna', farbe: 'lila' }, { name: 'Max', farbe: 'gelb' }]); net = null; modeKey = 'hunt'; teamMode = false; tankCount = 3; target = 5`);
  try {
    G(`newGame(false); freezeT = 0`);
    eq(G(`players.map(p => p.def.name)`), ['Anna', 'Max', 'Computer']); eq(G(`players[0].def.color`), G(`TH.pf.lila[0]`)); eq(G(`players[1].def.color`), G(`TH.pf.gelb[0]`));
    sieg(1); eq(G(`state`), 'over'); eq(punkte(), ['Max 1', 'Anna 0']);
    G(`newGame(false); freezeT = 0`); sieg(2); eq(punkte(), ['Max 1', 'Anna 0'], 'Computer gewinnt'); eq(G(`Profil.geraetLaden().liste[0].text`), 'Computer');
    G(`teamMode = true; tankCount = 4; newGame(false); freezeT = 0`); sieg(2); eq(punkte(), ['Anna 1', 'Max 1'], 'Team: der Mensch im Siegerteam');
    G(`teamMode = false; tankCount = 2; newGame(true); freezeT = 0`); ok(G(`players[0].def.name !== 'Anna'`)); sieg(0); eq(G(`Profil.geraetLaden().liste.length`), 3, 'gegen den Computer zählt nicht');
  } finally { G(`Profil.geraetEnde(); ({ modeKey, tankCount, teamMode, target } = ${JSON.stringify(vor)}); vsAI = false; state = 'title'; mkPlayers(); if ($('abendMeldung')) $('abendMeldung').remove()`.replace(/\$\('abendMeldung'\)/g, `document.getElementById('abendMeldung')`)); }
});

// ---------- Battle Royale ----------
const ROYALE = (code, map = 'maze', n = 12, ai = true) => {
  const vor = G(`({ modeKey, mapKind, tankCount, teamMode, target, aiLevel })`);
  G(`net = null; state = 'title'; modeKey = 'royale'; mapKind = '${map}'; teamMode = false; tankCount = ${n}; target = 1; newGame(${ai}); freezeT = 0`);
  try { code(); } finally { G(`({ modeKey, mapKind, tankCount, teamMode, target, aiLevel } = ${JSON.stringify(vor)}); vsAI = false; net = null; aiCtl = [null, null]; state = 'title'; mkPlayers(); genMaze()`); }
};
test('Battle Royale: großes Feld nur im Spiel, zwölf Panzer mit Schild, verschiedene Farben, Plätze frei und weit auseinander', () => {
  for (const map of ['maze', 'mirror', 'pillars', 'fort', 'rooms']) ROYALE(() => {
    eq(G(`[COLS, ROWS, players.length, curMap]`), [28, 14, 12, map]);
    ok(G(`players.every(p => p.shieldT > 100 && !hitsWall(p.x, p.y, TR))`), map + ': Schild oder Platz');
    eq(G(`new Set(players.map(p => p.def.color)).size`), 12, map + ': Farben');
    ok(G(`Math.min(...players.flatMap(p => players.filter(q => q !== p).map(q => Math.hypot(p.x - q.x, p.y - q.y))))`) >= 300, map + ': zu dicht');
    // jede Zelle erreichbar, mit einem panzerbreiten Weg
    ok(G(`(navSync(), bfs(cellOf(players[0].x, players[0].y), new Set()).dist.every(Number.isFinite))`), map + ': abgeschnittene Zelle');
  }, map);
  eq(G(`[COLS, ROWS]`), [12, 6], 'zurück im Menü wieder klein');
});
test('Battle Royale: mit Profil bleiben alle zwölf Farben verschieden, hell wie dunkel', () => {
  const p = G(`localStorage.getItem('spiele-profil')`), th = G(`themeName`);
  try {
    for (const f of ['gelb', 'lila']) for (const t of ['light', 'dark']) { G(`applyTheme('${t}'); Profil.speichern({ name: 'Robin', farbe: '${f}' })`);
      ROYALE(() => eq(G(`new Set(players.map(p => p.def.color)).size`), 12, f + ' ' + t)); }
  } finally { G(`applyTheme('${th}'); ${p == null ? `localStorage.removeItem('spiele-profil')` : `localStorage.setItem('spiele-profil', ${JSON.stringify(p)})`}`); }
});
test('Battle Royale: Zone schrumpft in das angezeigte Ziel, Ziel liegt immer in der Zone', () => ROYALE(() => {
  G(`players.forEach(p => { p.alive = true; })`);
  const r = G(`(() => { const out = []; let s = sturm; for (let k = 0; k < 60 * 160 && s.stufe < STURM_STUFEN.length; k++) { for (const p of players) { p.x = (s.ist[0] + s.ist[2]) / 2; p.y = (s.ist[1] + s.ist[3]) / 2; }
    if (!(s.ziel[0] >= s.ist[0] - .1 && s.ziel[1] >= s.ist[1] - .1 && s.ziel[2] <= s.ist[2] + .1 && s.ziel[3] <= s.ist[3] + .1)) out.push('Ziel ragt hinaus ' + s.stufe); updSturm(1 / 60); }
    return { out, b: (s.ist[2] - s.ist[0]) / CS, h: (s.ist[3] - s.ist[1]) / CS, text: sturmText() }; })()`);
  eq(r.out, []); eq([r.b, r.h, r.text], [0, 0, 'Keine Zone mehr']);
}));
test('Battle Royale: draußen scheidet man nach vier Sekunden aus, auch mit Schild; einer bleibt immer übrig', () => ROYALE(() => {
  G(`sturm.ist = [OX, OY, OX + 100, OY + 100]; sturm.ziel = sturm.ist; sturm.stufe = STURM_STUFEN.length; players.forEach((p, i) => { p.x = OX + 1500 + i * 60; p.y = OY + 700; p.outT = i * 0.01; })`);
  G(`for (let k = 0; k < 60 * 3; k++) updSturm(1 / 60)`); eq(G(`uebrig()`), 12);
  G(`for (let k = 0; k < 60 * 2; k++) updSturm(1 / 60)`); eq(G(`uebrig()`), 1, 'niemand gewinnt'); ok(G(`players[0].alive && endT > 0`));
  eq(G(`players.map(p => p.platz).sort((a, b) => a - b)`), [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  G(`state = 'play'; while (state === 'play') { time += 1 / 60; simulate(1 / 60); }`); eq(G(`[state, winner, players[0].score]`), ['over', 0, 1]);
  G(`render()`);
}));
test('Battle Royale: Schild schluckt einen Treffer und schützt kurz nach, Abschüsse zählen, geben aber keine Punkte', () => ROYALE(() => {
  G(`hit(players[1], players[0])`); ok(G(`players[1].alive && !(players[1].shieldT > 0) && players[1].protT > 1`)); G(`hit(players[1], players[0])`); ok(G(`players[1].alive`));
  G(`players[1].protT = 0; hit(players[1], players[0])`); eq(G(`[players[1].alive, players[0].kills, players[0].score, players[1].platz]`), [false, 1, 0, 12]);
}));
test('Battle Royale: Kamera folgt dem eigenen Panzer, zeigt zu zweit beide und Zuschauern alles', () => {
  const sicht = i => G(`(() => { const p = players[${i}], x = (p.x - kamera.x) * kamera.z, y = (p.y - kamera.y) * kamera.z; return Math.abs(x) <= FELD_B / 2 && Math.abs(y) <= FELD_H / 2; })()`);
  ROYALE(() => {
    for (const [x, y] of [[50, 50], [2750, 1350], [1400, 700]]) { G(`players[0].x = OX + ${x}; players[0].y = OY + ${y}; kamera.da = false; kameraSync(1)`); ok(sicht(0), 'Panzer nicht im Bild'); eq(G(`kamera.z`), 1); }
    ok(G(`kamera.x - FELD_B / 2 >= OX && kamera.x + FELD_B / 2 <= OX + COLS * CS`), 'über den Rand');
    G(`players[0].alive = false; kamera.da = false; kameraSync(1)`); ok(Math.abs(G(`kamera.z`) - 1200 / 2800) < 1e-6);
  });
  ROYALE(() => { G(`players[0].x = OX + 50; players[0].y = OY + 50; players[1].x = OX + 2750; players[1].y = OY + 1350; kamera.da = false; kameraSync(1)`); ok(sicht(0) && sicht(1)); G(`render()`); }, 'rooms', 12, false);
});
test('Battle Royale: Computer spielen eine Partie zu Ende und meiden die Zone', () => ROYALE(() => {
  G(`aiCtl = aiCtl.map((_, i) => aiNew(i, 1))`);
  const r = G(`(() => { let t = 0, zone = 0; while (state === 'play' && t < 240) { const a = players.map(p => p.alive && p.outT > 3.95); time += 1 / 60; simulate(1 / 60); players.forEach((p, i) => { if (a[i] && !p.alive) zone++; }); t += 1 / 60; } return { state, t, zone }; })()`);
  eq(r.state, 'over'); ok(r.zone <= 6, r.zone + ' in der Zone geblieben');
}, 'pillars'));
test('Battle Royale: online kommen Feld, Zone, Abschüsse und Platz beim Freund an; Unsinn wird verworfen', () => {
  const m = G(`(() => { const a = [modeKey, mapKind, tankCount, teamMode, target]; state = 'title'; modeKey = 'royale'; mapKind = 'maze'; tankCount = 12; teamMode = false; target = 1;
    const raus = []; net = { role: 'host', n: 2, guests: new Map(), remoteIns: { 1: { thr: 0, rot: 0, fire: 0 } }, connected: true, ping: 20 }; const alt = netSend; netSend = x => raus.push(JSON.parse(JSON.stringify(x)));
    try { newGame(false); freezeT = 0; players[2].shieldT = 0; hit(players[2], players[1]); players[1].outT = 1.5; updSturm(0.5); sendSnap(); } finally { netSend = alt; }
    window.__w = JSON.stringify(walls); [modeKey, mapKind, tankCount, teamMode, target] = a; net = null; state = 'title'; aiCtl = [null, null]; mkPlayers(); genMaze(); return raus.find(x => x.t === 's'); })()`);
  eq(m.P.length, 12); ok(Array.isArray(m.Z));
  try {
    G(`net = { role: 'client', me: 1, connected: true, ping: 20 }; onNetData({ t: 'm', w: JSON.parse(window.__w) }); applySnap(${JSON.stringify(m)})`);
    eq(G(`[COLS, ROWS, players.length, uebrig(), players[1].kills, players[2].platz, sturm.ziel.length]`), [28, 14, 12, 11, 1, 12, 4]); ok(G(`!!wandPfad`), 'Wände nicht gezeichnet');
    G(`kameraSync(1); render()`);
    for (const z of ['"x"', '[1,2]', '[[1,2,3,"a"],[1,2,3,4],1,0,0]']) { G(`applySnap({ ...${JSON.stringify(m)}, Z: ${z} })`); eq(G(`sturm`), null, z); G(`render()`); }
    // Geräusche weit weg hört man nicht
    eq(G(`(() => { let n = 0; const alt = SFX.boom; SFX.boom = () => n++; const E = (x, y) => applySnap({ ...${JSON.stringify(m)}, E: [['s', 'boom', x, y]] }); try { const p = players[1]; E(p.x, p.y); E(p.x + 2000, p.y); } finally { SFX.boom = alt; } return n; })()`), 1);
  } finally { G(`net = null; state = 'title'; modeKey = 'classic'; aiCtl = [null, null]; mkPlayers(); genMaze(); netEvents = []`); }
  eq(G(`COLS`), 12);
});
test('Menü: Battle Royale stellt zwölf Panzer ein und danach die alte Wahl zurück', () => {
  const vor = G(`({ modeKey, tankCount, teamMode, target })`);
  try {
    G(`state = 'title'; modeKey = 'king'; tankCount = 4; teamMode = true; cycleMode(1); cycleMode(1)`); eq(G(`[modeKey, tankCount, teamMode, target, MODE().unit]`), ['royale', 12, false, 1, 'Sieg']);
    G(`stepTanks(-1)`); eq(G(`tankCount`), 10); eq(G(`tankOpts().map(o => o[0])`), [6, 8, 10, 12]);
    G(`cycleMode(1)`); eq(G(`[modeKey, tankCount, teamMode]`), ['classic', 4, true]);
    G(`tankCount = 3; teamMode = false; cycleMode(-1); cycleMode(-4)`); eq(G(`[modeKey, tankCount]`), ['ctf', 2]); G(`cycleMode(-1)`); eq(G(`tankCount`), 3);
  } finally { G(`({ modeKey, tankCount, teamMode, target } = ${JSON.stringify(vor)}); genMaze()`); }
});
test('Battle Royale: stehen zwei nur herum, endet die Runde trotzdem', () => ROYALE(() => {
  G(`players.forEach((p, i) => { if (i > 1) { p.alive = false; } }); aiCtl = [null, null, ...aiCtl.slice(2)]; pups = []`);
  const t = G(`(() => { const alt = getInput; getInput = () => ({ thr: 0, rot: 0, fire: false }); let t = 0; try { while (state === 'play' && t < 300) { time += 1 / 60; pups = []; simulate(1 / 60); t += 1 / 60; } } finally { getInput = alt; } return t; })()`);
  eq(G(`state`), 'over'); ok(t < 200, 'dauert ' + t);
}, 'maze', 12, false));
test('Battle Royale: ein aufgesammeltes Schild verkürzt das Startschild nicht', () => ROYALE(() => {
  G(`pups = [{ x: players[0].x, y: players[0].y, type: 'shield', age: 0, life: 15 }]; updTank(players[0], 1 / 60)`); eq(G(`pups.length`), 0); ok(G(`players[0].shieldT > 900`));
}));
test('Battle Royale: Geräusche tragen den Ort, an dem sie entstehen', () => ROYALE(() => {
  const orte = (code) => G(`(() => { const a = []; const alt = sfx; sfx = n => a.push([n, ort && Math.round(ort.x)]); try { ${code} } finally { sfx = alt; } return a; })()`);
  G(`bullets = []; const p = players[0]; mines = [{ x: p.x + 60, y: p.y, owner: players[5], age: 0.99, armed: false }]`.replace('const p = players[0];', 'window.__p = players[0];').replace(/\bp\./g, '__p.'));
  eq(orte(`updBullets(1 / 30)`)[0], ['arm', G(`Math.round(players[0].x + 60)`)]); G(`mines = []`);
}));
test('Online verlassen: Panzerzahl passt wieder zum Modus (kein Absturz mit zwölf Panzern)', () => {
  const vor = G(`({ modeKey, tankCount, teamMode, target })`);
  try {
    G(`state = 'title'; modeKey = 'classic'; tankCount = 4; teamMode = false; cycleMode(-1); net = { role: 'client', me: 1, connected: false }; modeKey = 'classic'; leaveOnline()`);
    eq(G(`[modeKey, tankCount, teamMode]`), ['classic', 4, false]);
    G(`tankCount = 12; newGame(true)`); eq(G(`players.length`), 6); ok(G(`players.every(p => Number.isFinite(p.x) && p.x > OX)`));
    G(`state = 'title'; modeKey = 'king'; tankCount = 2; net = { role: 'client', me: 1, connected: false }; modeKey = 'royale'; leaveOnline()`); eq(G(`tankCount`), 12);
  } finally { G(`net = null; ({ modeKey, tankCount, teamMode, target } = ${JSON.stringify(vor)}); notice = null; state = 'title'; vsAI = false; aiCtl = [null, null]; mkPlayers(); genMaze()`); }
});
test('Battle Royale: die Meldung einer neuen Spur steht im Bild', () => ROYALE(() => {
  const y = G(`(() => { const alt = glas; let y = null; notice = { text: 'Neue Spur: Funken', t: 3 }; glas = (x, a, w, h) => { y = a + h; }; try { drawSpurNeu(); } finally { glas = alt; notice = null; } return y; })()`);
  ok(y > 0 && y <= 720, 'y ' + y);
}));
// ---------- Fehlersuche 2026-12-22 ----------
const NACHHER = code => { const vor = G(`({ modeKey, mapKind, tankCount, teamMode, target, aiLevel, demo })`); try { code(); } finally { G(`({ modeKey, mapKind, tankCount, teamMode, target, aiLevel, demo } = ${JSON.stringify(vor)}); vsAI = false; net = null; aiCtl = [null, null]; walls = []; state = 'title'; mkPlayers(); genMaze()`); } };
test('KI: wer 3 s zielt und nie schießt, bewegt sich auch aus nächster Nähe und zielt neu', () => NACHHER(() => {
  G(`modeKey = 'classic'; tankCount = 3; teamMode = false; newGame(true); freezeT = 0; walls = walls.filter(w => w.border); nav.walls = null; players[0].alive = false;
     Object.assign(players[1], { x: 500, y: 400, a: 0, cd: 0 }); Object.assign(players[2], { x: 600, y: 400, a: Math.PI, cd: 0 }); aiCtl[1] = aiNew(1, 1); aiThink(aiCtl[1], 1 / 60)`);
  eq(G(`(() => { const c = aiCtl[1], p = players[1]; c.sense = 9; c.evT = 9; c.fireT = 99; c.target = players[2]; c.bb.shot = { a: 0, tol: 0.02, r: { len: 100, bounces: 0 } }; c.bb.vis = true; c.aimA = 0; c.noise = 0.5; c.aimClock = 2.99; c.moveT = 0;
    aiThink(c, 0.05); const n = c.noise, bleibt = c.moveT; aiThink(c, 0.05); return [n !== 0.5, bleibt > 1, c.moveT > 1]; })()`), [true, true, true]);
}));
test('Ende: Leertaste gleich nach dem Sieg startet keine Revanche', () => NACHHER(() => {
  G(`modeKey = 'classic'; tankCount = 2; newGame(false); handleMeta(); players[0].score = target; finishRound(); pressed.add('Space'); handleMeta(); pressed.clear()`); eq(G(`state`), 'over');
  G(`overSeit = -Infinity; pressed.add('Space'); handleMeta(); pressed.clear()`); eq(G(`state`), 'play');
}));
test('Battle Royale: der Letzte gewinnt, auch wenn noch eine Kugel fliegt', () => ROYALE(() => {
  G(`players.forEach((p, i) => { p.shieldT = p.protT = 0; if (i > 1) p.alive = false; }); hit(players[1], players[0]); hit(players[0], players[1])`);
  eq(G(`[uebrig(), players[0].alive]`), [1, true]); G(`while (state === 'play') { time += 1 / 60; simulate(1 / 60); }`); eq(G(`[state, winner]`), ['over', 0]);
}));
test('Mine: mit dem Heck an der Wand bleibt sie auf der eigenen Seite', () => NACHHER(() => {
  G(`modeKey = 'classic'; tankCount = 2; newGame(false); freezeT = 0; walls = [...walls.filter(w => w.border), { x: 336, y: 296, w: 8, h: 208 }]; nav.walls = null`);
  for (const x of [359, 40 + 19]) { G(`mines = []; Object.assign(players[0], { x: ${x}, y: 400, a: 0, weapon: 'mine', ammo: 3, cd: 0 }); fire(players[0])`);
    const m = G(`[mines[0].x, hitsWall(mines[0].x, mines[0].y, MINE_R - 1)]`); ok(m[0] > (x === 359 ? 344 : 44) && !m[1], x + ': ' + m); }
  G(`mines = []; Object.assign(players[0], { x: 700, y: 400, a: 0, weapon: 'mine', ammo: 3, cd: 0 }); fire(players[0])`); eq(G(`mines[0].x`), 673, 'mit Platz wie bisher');
}));
test('Demo-Geist: Rakete findet ihn nicht, keine Kettenspur, keine Verwirrungspunkte', () => NACHHER(() => {
  G(`demo = true; modeKey = 'classic'; tankCount = 2; newGame(false); freezeT = 0; walls = walls.filter(w => w.border); Object.assign(players[0], { x: 300, y: 400 }); Object.assign(players[1], { x: 600, y: 400, ghostT: 20, confT: 3 })`);
  eq(G(`nearestEnemy(players[0], { sight: true })`), null); G(`players[1].ghostT = 0`); ok(G(`nearestEnemy(players[0], { sight: true }) === players[1]`));
  G(`players[1].ghostT = 20; spuren.length = 0; for (let k = 0; k < 20; k++) { players[1].x += 8; time += 0.02; drawTracks(); }`); eq(G(`spuren.length`), 0);
}));
test('Touch zu zweit: Schussknöpfe in den Farben der Spieler', () => NACHHER(() => {
  const p = G(`localStorage.getItem('spiele-profil')`);
  try {
    G(`Profil.speichern({ name: 'Robin', farbe: 'rot' }); window.__aktiv = Finger.aktiv; Finger.aktiv = () => true; modeKey = 'classic'; tankCount = 2; teamMode = false; newGame(false); touchSync()`);
    eq(G(`[touchUi.style.getPropertyValue('--touch-p1'), touchUi.style.getPropertyValue('--touch-p2')]`), G(`players.map(p => p.def.ink)`)); ok(G(`players[0].def.ink !== PDEF[0].ink`));
  } finally { G(`Finger.aktiv = __aktiv; ${p == null ? `localStorage.removeItem('spiele-profil')` : `localStorage.setItem('spiele-profil', ${JSON.stringify(p)})`}; state = 'title'; touchSync()`); }
}));
test('Kopfzeile: Name überdeckt nie Waffe oder Punkte, auch klein und mit langem Namen', () => NACHHER(() => {
  const alt = [frame.style.width, frame.style.height];
  try {
    for (const [w, h, ziel] of [[844, 390, 10], [1280, 720, 10], [390, 844, 30], [320, 568, 30]]) {
      frame.style.width = w + 'px'; frame.style.height = h + 'px';
      G(`modeKey = '${ziel === 30 ? 'king' : 'hunt'}'; target = ${ziel}; teamMode = false; tankCount = 6; newGame(false); freezeT = 0; window.__a = Finger.aktiv; Finger.aktiv = () => ${w < 1000}; resize();
         players.forEach(p => { p.def = Object.create(p.def, { name: { value: 'Maximilian12' } }); p.weapon = 'mine'; p.ammo = 3; p.score = 12; }); players[1].alive = false; players[1].respawnT = 1.7`);
      const eng = G(`(() => { const n = [], ic = [], tf = textFit, di = drawPupIcon, tx = text; textFit = (t, x, y, s, c, wg, al, f, mw) => { if (/^(Max|in |\\d+ s)/.test(t)) n.push([x, x + Math.min(mw, 9999), y]); }; drawPupIcon = (k, x, y) => ic.push([x, y]); text = () => {};
        try { if (!drawHudHoch()) drawHudMulti(); } finally { textFit = tf; drawPupIcon = di; text = tx; } return n.filter(([a, b, y]) => b < a || ic.some(([x, i]) => Math.abs(i - y) < 5 && x > a && x < b + 6)); })()`);
      G(`Finger.aktiv = __a`); eq(eng, [], w + '×' + h);
    }
  } finally { frame.style.width = alt[0]; frame.style.height = alt[1]; G(`state = 'title'; resize()`); }
}));
test('Online: Profil des zuletzt Beigetretenen gilt auch ohne Demo; geht er, heißt sein Platz überall Computer', () => NACHHER(() => {
  const p = G(`localStorage.getItem('spiele-profil')`), sende = G(`window.__ns = netSend, netSend = () => {}, 1`);
  try {
    G(`demo = false; modeKey = 'classic'; tankCount = 3; Profil.speichern({ name: 'Anna', farbe: 'blau' }); window.__c1 = { slot: 1, send() {}, close() {} }; window.__c2 = { slot: 2, send() {}, close() {} };
       net = { role: 'host', n: 3, code: 'ABCDE', guests: new Map([[1, __c1], [2, __c2]]), remoteIns: { 1: {}, 2: {} }, connected: true, started: true, ping: 0 }; newGame(false); onNetData({ t: 'pf', p: { id: 'bbbbbbbbbbbb', name: 'Ben', farbe: 'gruen' } }, __c1)`);
    eq(G(`[players[1].def.name, players[1].def.color === TH.pf.gruen[0], net.pf[1].id]`), ['Ben', true, 'bbbbbbbbbbbb']);
    G(`guestGone(1)`); eq(G(`[players[1].def.name, notice.text.startsWith('Ben hat')]`), ['Computer', true]);
  } finally { G(`netSend = __ns; notice = null; ${p == null ? `localStorage.removeItem('spiele-profil')` : `localStorage.setItem('spiele-profil', ${JSON.stringify(p)})`}`); }
}));
test('Online: Zurück im Warten baut das Spiel ab, auch wenn schon jemand da ist', () => NACHHER(() => {
  G(`window.__m = []; net = { role: 'host', n: 3, guests: new Map([[1, { send: m => __m.push(m.t), close() {} }]]), remoteIns: {}, connected: true, started: false }; closeLobby()`); eq(G(`[net, __m[0]]`), [null, 'bye']);
}));
test('Menüwahl bleibt gespeichert und wird geprüft', () => NACHHER(() => {
  const w = G(`localStorage.getItem(K_WAHL)`);
  try {
    G(`modeKey = 'royale'; mapKind = 'fort'; target = 2; tankCount = 10; teamMode = false; wahlMerken(); modeKey = 'classic'; mapKind = 'maze'; target = 5; tankCount = 2; wahlLaden()`); eq(G(`[modeKey, mapKind, target, tankCount]`), ['royale', 'fort', 2, 10]);
    for (const x of ['{kaputt', '{"modeKey":"constructor"}', '[]']) { G(`modeKey = 'classic'; tankCount = 2; localStorage.setItem(K_WAHL, ${JSON.stringify(x)}); wahlLaden()`); eq(G(`[modeKey, tankCount]`), ['classic', 2], x); }
    G(`localStorage.setItem(K_WAHL, '{"modeKey":"hunt","tankCount":99,"target":"x","mapKind":5}'); wahlLaden()`); eq(G(`[modeKey, tankCount, target]`), ['hunt', 2, 10]);
  } finally { G(w == null ? `localStorage.removeItem(K_WAHL)` : `localStorage.setItem(K_WAHL, ${JSON.stringify(w)})`); }
}));

// ---------- Bewegung der Anzeige ----------
// Online-Gast: ein Stand mit fahrenden Panzern und einer Kugel, dann ohne neues Paket weiter
const GAST = (setup, code) => {
  try {
    G(SNAP_HOST(`modeKey='classic'; teamMode=false; tankCount=2; target=5; newGame(false); freezeT=0; goT=0; walls=walls.filter(w=>w.border);
      Object.assign(players[0],{x:400,y:300,a:0,v:175}); Object.assign(players[1],{x:700,y:500,a:0,v:0}); ${setup}`));
    G(`netSend=()=>{}; gast.net=null; keys.clear(); gastEing=[]; net={role:'client',me:1,connected:true,ping:40,conn:{}}; applySnap(JSON.parse(JSON.stringify(window.__cap))); window.__z=gast.zeit`);
    code();
  } finally { G(`netSend=window.__s; net=window.__n0; gastEing=[]; keys.clear(); bewegt=false; state='title'; mkPlayers(); genMaze()`); }
};
test('Online-Gast: zwischen zwei Schnappschüssen fährt und fliegt alles weiter, Kugeln prallen ab; in der Pause steht es', () => GAST(
  `bullets=[]; shotId++; spawnBullet(players[0],0,'n',400,600); spawnBullet(players[0],0,'n',OX+COLS*CS-14,400)`, () => {
    eq(G(`players[0].x`), 400, 'applySnap setzt den Stand genau');
    const [x, k, prall] = G(`(gastBild(__z + 50, 0.05), [players[0].x, bullets[0].x, bullets[1]])`);
    ok(Math.abs(x - 408.75) < 0.5, 'Panzer: ' + x); ok(Math.abs(k - 418) < 1.5, 'Kugel: ' + k);
    ok(prall.vx < 0 && prall.x < G(`OX+COLS*CS`), 'prallt nicht ab: ' + prall.x);
    ok(G(`(gastBild(__z + 5000, 0.03), players[0].x)`) < 425, 'ohne Pakete nicht endlos weiter');
    eq(G(`(paused = true, players[0].x = 0, gastBild(__z + 50, 0.05), players[0].x)`), 400, 'fährt in der Pause'); G(`paused = false`);
  }));
test('Online-Gast: neuer Stand ruckt nicht, der Rest läuft weich aus; Wiedereinstieg und neue Runde springen sofort', () => GAST('', () => {
  const neu = mod => G(`(() => { bewegt = true; const c = JSON.parse(JSON.stringify(window.__cap)); c.T = undefined; ${mod}; applySnap(c); gastBild(performance.now(), 0.001); return players[0].x; })()`);
  G(`bewegt = true; gastBild(performance.now(), 0.01)`);
  const vorher = G(`players[0].x`), gleich = neu(`c.P[0][0] = 420; c.P[0][11] = 0`);
  ok(Math.abs(gleich - vorher) < 2, 'ruckt um ' + (gleich - vorher));
  ok(Math.abs(G(`(() => { for (let i = 0; i < 40; i++) gastBild(performance.now(), 0.016); return players[0].x; })()`) - 420) < 0.1, 'kommt nicht an');
  eq(neu(`c.P[0][0] = 1000; c.P[0][11] = 0`), 1000, 'gleitet nach dem Wiedereinstieg quer übers Feld');
  eq(neu(`c.P[0][0] = 960; c.P[0][11] = 0; c.rd++`), 960, 'gleitet in die neue Runde');
}));
test('Online-Gast: der eigene Panzer folgt der Taste sofort, ohne auf den Gastgeber zu warten', () => GAST('', () => {
  G(`keys.add('KeyW'); letzteEing = ''; netTick(0.016, __z); gastBild(__z + 90, 0.09)`);
  ok(G(`players[1].x`) > 703, 'steht noch: ' + G(`players[1].x`));
  eq(G(`players[0].y`), 300);
}));
test('Online-Gast: gegen einen anderen Panzer gefahren zappelt der eigene nicht', () => GAST(`Object.assign(players[0],{x:640,y:500,v:0}); Object.assign(players[1],{x:600,y:500,a:0,v:175})`, () => {
  // der Gastgeber hält den Panzer an Ort und Stelle fest, der Gast drückt weiter; die Uhr läuft in Schritten von 8 ms
  const sprung = G(`(() => { bewegt = true; const c = JSON.parse(JSON.stringify(window.__cap)); c.T = undefined; const echt = performance.now; let t = echt.call(performance), alt = null, max = 0;
    performance.now = () => t; keys.add('KeyW');
    try { for (let i = 0; i < 120; i++) { t += 8; netTick(0.008, t); if (i % 3 === 0) applySnap(JSON.parse(JSON.stringify(c))); gastBild(t, 0.008); if (alt !== null && i > 20) max = Math.max(max, alt - players[1].x); alt = players[1].x; } }
    finally { delete performance.now; } return max; })()`);
  ok(sprung < 2, 'springt zurück um ' + sprung);
}));
test('Online-Gast: unsinnige Kugeln vom Gastgeber werden verworfen und halten das Spiel nicht an', () => GAST(`bullets=[]; shotId++; spawnBullet(players[0],0,'n',400,600)`, () => {
  G(`(() => { const c = JSON.parse(JSON.stringify(window.__cap)), k = c.B[0]; c.B = [k, [...k], [...k], [...k], null, 5]; c.B[1][2] = 1e12; c.B[2][3] = null; c.B[3][0] = 'x'; applySnap(c); })()`);
  eq(G(`bullets.length`), 1); G(`applySnap({ ...JSON.parse(JSON.stringify(window.__cap)), B: 'x' })`); eq(G(`bullets.length`), 0);
  G(`gastKugel({ x: 400, y: 400, vx: 1e300, vy: 0, r: 4, kind: 'n' }, 1)`);
}));
test('Menü: Ring und Häkchen gleiten zur neuen Wahl, die Wahl gilt sofort; ruht das Menü, wird nicht neu gezeichnet', () => {
  const vor = G(`({ modeKey, tankCount, teamMode, target })`), ruhig = G(`window.__ru = Apfel.ruhig, Apfel.ruhig()`);
  try {
    G(`Apfel.ruhig = () => false; net = null; state = 'title'; menu = null; modeKey = 'classic'; notice = null; window.__tt = performance.now() + 60; window.__b = n => { for (let i = 0; i < n; i++) step(__tt += 16, true); }; __b(60)`);
    const x = () => G(`gleitOrt(gleiter.mode)[0]`), a = x();
    G(`pressed.add('Mode:king'); __b(1)`); eq(G(`modeKey`), 'king');
    G(`__b(3)`); const b = x(); G(`__b(60)`); const c = x();
    ok(b > a + 5 && b < c - 5, 'gleitet nicht: ' + [a, b, c]);
    ok(G(`(() => { const r = hotspots.find(h => h.code === 'Mode:king'); return planHoch() || Math.abs(r.x - ${c}) < 0.01; })()`), 'Ring nicht auf der Kachel');
    eq(textsOf(`__b(3);`).filter(t => t === 'Rikoschett').length <= 1, true, 'malt das ruhende Menü in jedem Bild');
    ok(textsOf(`pressed.add('Map:rooms'); __b(1);`).includes('Rikoschett'), 'neue Wahl nicht gezeichnet');
    // „Bewegung reduzieren“: gleich am Ziel
    G(`Apfel.ruhig = () => true; pressed.add('Mode:hunt'); __b(1)`);
    eq(G(`[gleitOrt(gleiter.mode)[0], blende]`), [G(`gleiter.mode.ziel[0]`), null]);
  } finally { G(`Apfel.ruhig = window.__ru; ({ modeKey, tankCount, teamMode, target } = ${JSON.stringify(vor)}); mapKind = 'maze'; genMaze()`); }
});
test('Konfetti nur, wenn ein Mensch an diesem Bildschirm gewinnt; Punkt und Abschuss werden für die Anzeige gemerkt', () => {
  const k = w => G(`(() => { let n = 0; const alt = Apfel.konfetti; Apfel.konfetti = () => n++; try { schauSync(); players[0].score = 0; players[${w}].score = target; winner = ${w}; state = 'over'; schauSync(); schauSync(); } finally { Apfel.konfetti = alt; } return n; })()`);
  try {
    G(`net = null; modeKey = 'hunt'; teamMode = false; tankCount = 4; target = 5; newGame(true); freezeT = 0`); eq(k(2), 0, 'Computer');
    G(`newGame(true); freezeT = 0`); eq(k(0), 1, 'Mensch');
    G(`newGame(true); freezeT = 0; schauSync(); players[1].protT = 0; hit(players[1], players[0]); schauSync()`);
    eq(G(`[treffer.length, treffer[0].mein, schau[0].punkt === uhr, schau[2].punkt === uhr]`), [1, true, true, false]);
  } finally { G(`modeKey = 'classic'; tankCount = 2; vsAI = false; aiCtl = [null, null]; state = 'title'; schauSync(); mkPlayers(); genMaze()`); }
});
test('Kopfzeile aus der Ebene: zeigt dieselben Texte und wird neu gezeichnet, sobald sich etwas ändert', () => {
  try {
    G(`net = null; modeKey = 'hunt'; teamMode = false; tankCount = 3; target = 5; newGame(true); freezeT = 0; goT = 0; ebenenLeeren(); schau = []; hotspots = []`);
    // die Ebene hat eine eigene Zeichenfläche: Texte aller Flächen mitlesen
    const kopf = () => G(`(() => { const P = CanvasRenderingContext2D.prototype, f = P.fillText, out = []; P.fillText = function (t) { out.push(String(t)); return f.apply(this, arguments); }; lebt = true; try { drawKopf(); } finally { lebt = false; P.fillText = f; } return out; })()`);
    ok(kopf().includes('Spieler 1'), 'leer'); eq(kopf(), [], 'zeichnet ohne Änderung neu');
    G(`players[1].alive = false; players[1].respawnT = 1.5`); ok(kopf().some(t => /1.5|in 2/.test(t)), 'Wiedereinstieg fehlt');
  } finally { G(`modeKey = 'classic'; tankCount = 2; vsAI = false; aiCtl = [null, null]; state = 'title'; mkPlayers(); genMaze()`); }
});

// ---- Bande: nur Abpraller treffen ----
// Offenes Feld (nur Rand), Spieler 1 bei (400, 400), Spieler 2 bei (800, 400), beide stehen; Kugeln laufen über simulate
const BANDE = (extra = '', n = 2) => G(`net = null; demo = false; modeKey = 'bande'; mapKind = 'maze'; teamMode = false; target = 9; tankCount = ${n}; newGame(true); aiCtl = players.map(() => null); keys.clear();
  freezeT = 0; pups = []; pupT = 999; walls = walls.filter(w => w.border); renderWalls(); navSync(); Object.assign(players[0], { x: 400, y: 400, a: 0 }); Object.assign(players[1], { x: 800, y: 400, a: Math.PI });
  ${extra}`);
const bandeEnde = () => G(`netSend = window.__s || netSend; net = null; demo = false; teamMode = false; modeKey = 'classic'; tankCount = 2; vsAI = false; aiCtl = [null, null]; clones = []; state = 'title'; mkPlayers(); genMaze()`);
const bandeTest = (name, fn) => test('Bande: ' + name, () => { try { fn(); } finally { bandeEnde(); } });
bandeTest('ein direkter Schuss verpufft am Gegner, nach der ersten Wand trifft er; in Klassisch trifft auch der direkte', () => {
  const direkt = `fire(players[0]); for (let k = 0; k < 90; k++) { time += 1/60; update(1/60); }`;
  BANDE(direkt);
  eq(G(`[players[1].alive, bullets.length]`), [true, 0], 'direkt');
  // von hinten über die rechte Wand: am Gegner vorbei, abprallen, treffen
  BANDE(`shotId++; spawnBullet(players[0], 0, 'n', 900, 400); for (let k = 0; k < 60; k++) { time += 1/60; update(1/60); }`);
  eq(G(`[players[1].alive, bullets.some(b => b.bn > 0)]`), [true, true], 'noch unterwegs, aber schon scharf');
  sim(1.2); eq(G(`players[1].alive`), false, 'Abpraller trifft nicht');
  BANDE(`modeKey = 'classic'; ` + direkt); eq(G(`players[1].alive`), false, 'Klassisch geändert');
});
bandeTest('blasse Kugeln verpuffen am eigenen Panzer und lassen den Schild heil, scharfe treffen auch einen selbst', () => {
  BANDE(`const b = spawnBullet(players[0], 0, 'n', 382, 400); b.age = 1; updBullets(1/60)`);
  eq(G(`[players[0].alive, bullets.length]`), [true, 0], 'eigener Panzer');
  BANDE(`players[1].shieldT = 9; spawnBullet(players[0], 0, 'n', 782, 400); updBullets(1/60)`);
  eq(G(`[players[1].shieldT, bullets.length]`), [9, 0], 'Schild verbraucht');
  BANDE(`const b = spawnBullet(players[0], 0, 'n', 382, 400); b.age = 1; b.bn = 1; updBullets(1/60)`);
  eq(G(`players[0].alive`), false, 'scharfe Kugel trifft den Schützen nicht');
});
bandeTest('Laser zählt erst ab der ersten Wand', () => {
  BANDE(`players[0].weapon = 'laser'; players[0].ammo = 1; fire(players[0])`);
  eq(G(`[players[1].alive, beams[0].pts.length]`), [true, 2], 'direkter Strahl geht nicht durch den Panzer');
  // über die obere Wand gespiegelt: Winkel so, dass der Abpraller den Gegner trifft
  BANDE(`const oben = walls.find(w => w.border && w.w > w.h).y + 8; players[0].a = Math.atan2(-(400 - oben), 200); players[0].weapon = 'laser'; players[0].ammo = 1; fire(players[0])`);
  eq(G(`players[1].alive`), false, 'Abpraller trifft nicht');
  G(`render()`);
});
bandeTest('Kugeln des Klons gelten genauso, und auch an einem Klon verpufft Blasses', () => {
  BANDE(`summonClone(players[0]); Object.assign(clones[0], { x: 400, y: 500, a: 0, cd: 0 }); Object.assign(players[1], { x: 500, y: 500 }); cloneShoot(clones[0]); for (let k = 0; k < 30; k++) updBullets(1/60)`);
  eq(G(`[players[1].alive, bullets.length]`), [true, 0], 'direkter Schuss des Klons');
  BANDE(`summonClone(players[1]); Object.assign(clones[0], { x: 800, y: 500 }); spawnBullet(players[0], 0, 'n', 782, 500); updBullets(1/60)`);
  eq(G(`[clones.length, bullets.length]`), [1, 0], 'blasse Kugel zerstört den Klon');
  G(`const b = spawnBullet(players[0], 0, 'n', 782, 500); b.bn = 1; updBullets(1/60)`); eq(G(`clones.length`), 0, 'scharfe nicht');
  // Zielvisier: ein Stück über die erste Wand hinaus, vorher blass
  BANDE(`players[0].a = -0.6; players[0].visT = 9; window.__orl = ricochetLine; window.__rl = []; ricochetLine = (p, b, a) => window.__rl.push([p.length, b.length, a])`);
  try { G(`drawLaserAim()`); const r = G(`window.__rl`); eq(r.map(x => x.slice(0, 2)), [[2, 0], [2, 2]]); ok(r[0][2] < r[1][2], 'erstes Stück nicht blasser'); } finally { G(`ricochetLine = window.__orl`); }
});
bandeTest('nur Laser, 3-fach, Schild, Turbo und Verwirrung liegen aus, auch in der Demo', () => {
  for (const d of [false, true]) {
    BANDE(`demo = ${d}; window.__seen = new Set(); for (let i = 0; i < 600; i++) { pups = []; pupT = 0; updPups(0.01); if (pups[0]) window.__seen.add(pups[0].type); }`);
    eq(G(`[...window.__seen].sort()`), ['confuse', 'laser', 'shield', 'speed', 'triple'], 'Demo ' + d);
  }
});
bandeTest('gezählt wird wie in Klassisch (ab 3 Panzern je Abschuss, dazu der Bonus), Zeitraffer inklusive', () => {
  BANDE(`Object.assign(players[2], { x: 200, y: 600 }); hit(players[1], players[0], 1)`, 3);
  eq(G(`[players[0].score, endT]`), [1, 0]);
  G(`hit(players[2], players[0], 1)`); sim(2.4); eq(G(`[players[0].score, round]`), [3, 2], 'Bonuspunkt');
  BANDE(`aiCtl = [null, aiNew(1, 1), aiNew(2, 1)]; players[0].alive = false`, 3); eq(G(`timeScale()`), 3);
});
bandeTest('Computer verwirft direkte Schüsse, auch auf Tuchfühlung, und findet den über die Wand', () => {
  for (const l of [0, 1, 2, 3]) {
    BANDE(`window.__r = (() => { const L = AI_LEVELS[${l}], s = aiPickShot(aiNew(0, ${l}), players[0], players[1], L, bfs(cellOf(400, 400), new Set()), null); return s && [s.r.bounces, Math.abs(angDiff(s.a, 0))]; })()`);
    const r = G(`window.__r`); ok(r && r[0] >= 1 && r[1] > 0.1, G(`AI_LEVELS[${l}].name`) + ': ' + JSON.stringify(r));
  }
  eq(G(`aiShotNow(players[0], players[1], AI_LEVELS[3])`), false, 'Lauf zeigt direkt auf den Gegner');
  G(`players[1].x = 436`); eq(G(`aiTrace(players[0], 0, players[1], { segs: 4, len: 1500, spd: 360, lead: 0, hitR: 21 }).hit`), 0, 'Tuchfühlung');
});
bandeTest('Computer weicht blassen Kugeln nicht aus und schießt sie nicht ab, scharfen und bald scharfen schon', () => {
  const ev = extra => { BANDE(extra); return G(`!!aiEvade(players[1], { thr: 0, rot: 0 }, AI_LEVELS[3], 4)`); };
  eq(ev(`const b = spawnBullet(players[0], 0, 'n', 700, 400); b.age = 1`), false, 'weicht einer blassen aus');
  eq(ev(`const b = spawnBullet(players[0], 0, 'n', 700, 400); b.age = 1; b.bn = 1`), true, 'weicht einer scharfen nicht aus');
  // noch blass, prallt aber gleich hinter ihm ab und kommt scharf zurück
  eq(ev(`players[1].x = 1180; spawnBullet(players[0], 0.5, 'n', 1100, 300).age = 1`), true, 'sieht den Abpraller nicht kommen');
  BANDE(`const b = spawnBullet(players[0], 0, 'n', 500, 400); b.age = 1`); eq(G(`aiInterceptBullet(players[1], bullets[0])`), null, 'fängt eine blasse ab');
  G(`bullets[0].bn = 1`); ok(G(`!!aiInterceptBullet(players[1], bullets[0])`), 'fängt eine scharfe nicht ab');
});
bandeTest('Computer gegen Computer: jede Stufe entscheidet Runden, nie durch einen direkten Schuss', () => {
  for (const l of [0, 1, 2]) {
    const r = mitSaat(5, `net = null; demo = false; time = 0; modeKey = 'bande'; mapKind = 'random'; teamMode = false; target = 99; tankCount = 2; newGame(true); aiCtl = players.map((p, i) => aiNew(i, ${l}));
      const h = hit; let direkt = 0; hit = (p, by, bn) => { if (!bn) direkt++; return h(p, by, bn); };
      try { for (let k = 0; k < 120 * 60; k++) { time += 1/60; update(1/60); } } finally { hit = h; } return [round, direkt];`);
    ok(r[0] >= 3, G(`AI_LEVELS[${l}].name`) + ': nur ' + (r[0] - 1) + ' Runden in 120 s'); eq(r[1], 0, 'direkte Treffer');
  }
});
bandeTest('online: der Gast sieht, welche Kugel scharf ist, auch schon an der Wand; Unsinn gilt als blass', () => {
  G(SNAP_HOST(`demo = false; modeKey = 'bande'; teamMode = false; tankCount = 2; newGame(false); freezeT = 0; walls = walls.filter(w => w.border); bullets = []; shotId++; spawnBullet(players[0], 0, 'n', 600, 300); spawnBullet(players[1], 0, 'n', 600, 500).bn = 2`));
  eq(G(`window.__cap.B.map(b => b[9])`), [0, 1], 'Schnappschuss');
  G(`window.__cap = JSON.parse(JSON.stringify(window.__cap)); window.__cap.T = undefined; window.__cap.E = [['L', 'quatsch'], ['L', [[1, 2]]], ['L', [[1, 2], null]], ['L', [[100, 200], [300, 200]]]]; beams = []`);
  G(SNAP_CLIENT(2)); eq(G(`[modeKey, bullets.map(blass), beams.length]`), ['bande', [true, false], 1]);
  G(`render()`);
  G(`const b = { x: 1200, y: 300, vx: 360, vy: 0, r: 4, kind: 'n', bn: 0 }; window.__b = b; gastKugel(b, 0.02); window.__vor = blass(b); gastKugel(b, 0.3)`);
  eq(G(`[window.__vor, blass(window.__b)]`), [true, false], 'wird beim Gast nicht an der Wand scharf');
  for (const x of ['7', 'null', '"1"', '{}']) { G(SNAP_CLIENT(2, `window.__cap.B[1][9] = ${x}`)); eq(G(`blass(bullets[1])`), true, x); }
  // die anderen Modi schicken nichts zusätzlich
  G(SNAP_HOST(`modeKey = 'classic'; newGame(false); freezeT = 0; spawnBullet(players[0], 0, 'n', 600, 300)`)); eq(G(`window.__cap.B[0].length`), 9);
  G(`netSend = window.__s; net = window.__n0`);
});
bandeTest('Menü: acht Modi, hochkant füllt die letzte Zeile die Breite, kein Name gestaucht', () => {
  const alt = [frame.style.width, frame.style.height];
  const breit = () => G(`(() => { const f = textFit, eng = []; textFit = (t, x, y, s, c, w, a, u, m) => { if (MODE_KEYS.some(k => MODES[k].name === t) && textW(t, s, w, u) > m) eng.push(t); return f(t, x, y, s, c, w, a, u, m); }; try { render(); } finally { textFit = f; } return eng; })()`);
  try {
    G(`demo = false; state = 'title'; menu = null; modeKey = 'bande'; resize(); render()`);
    eq(G(`hotspots.filter(h => h.code.startsWith('Mode:')).length`), 8); eq(breit(), [], 'quer');
    G(`pressed.add('Mode:classic'); handleMeta(); pressed.clear(); pressed.add('Mode:bande'); handleMeta(); pressed.clear()`); eq(G(`[modeKey, target]`), ['bande', 5]);
    frame.style.width = '390px'; frame.style.height = '844px'; G(`resize(); render()`);
    const r = G(`hotspots.filter(h => h.code.startsWith('Mode:')).map(h => [Math.round(h.x * K + VX), Math.round(h.y * K + VY), Math.round((h.x + h.w) * K + VX)])`);
    eq([r[6][0], r[7][2]], [r[0][0], r[2][2]], 'letzte Zeile füllt nicht'); eq(r[6][1], r[7][1]); ok(r[6][2] < r[7][0], 'überlappen'); eq(breit(), [], 'hochkant');
  } finally { frame.style.width = alt[0]; frame.style.height = alt[1]; G(`hoch.scroll = 0; resize(); render()`); }
});
test('Suchraster: Kugeln, Panzer und Strahlen finden dieselben Wände wie die volle Liste, auch nach zerstörten Wänden', () => {
  const alt = G(`[modeKey, mapKind, tankCount]`);
  try {
    for (const [m, n] of [['classic', 2], ['chaos', 6], ['royale', 12]]) {
      G(`modeKey = '${m}'; mapKind = 'maze'; tankCount = ${n}; target = 1; newGame(false)`);
      for (let k = 0; k < 2; k++) {
        const r = G(`(() => {
          const alle = (x, y, r) => walls.some(w => { const dx = x - clamp(x, w.x, w.x + w.w), dy = y - clamp(y, w.y, w.y + w.h); return dx * dx + dy * dy < r * r; });
          const weit = (x, y, dx, dy, bis) => { let b = bis, g = -1; for (const w of walls) { const t = rayT(x, y, dx, dy, w); if (t >= 0 && t < b) { b = t; g = rayAx; } } return g < 0 ? [-1, 0] : [b, g]; };
          let punkt = 0, strahlen = 0, treffer = 0;
          for (let i = 0; i < 4000; i++) {
            const x = OX - 60 + Math.random() * (COLS * CS + 120), y = OY - 60 + Math.random() * (ROWS * CS + 120), r = 2 + Math.random() * 26;
            if (hitsWall(x, y, r) !== alle(x, y, r)) punkt++;
            const a = i % 5 ? Math.random() * 6.2832 : (i % 4) * Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a), bis = i % 3 ? 900 : Infinity;
            const s = weit(x, y, dx, dy, bis), t = strahl(walls, x, y, dx, dy, bis);
            if (t !== s[0] || t >= 0 && strahlAx !== s[1]) strahlen++; else if (t >= 0) treffer++;
          }
          return [punkt, strahlen, treffer > 1000];
        })()`);
        eq(r, [0, 0, true], m + (k ? ' nach zerstörten Wänden' : ''));
        G(`for (const w of walls.filter(w => !w.border).slice(0, 4)) breakWall(w)`);
      }
    }
  } finally { G(`modeKey = '${alt[0]}'; mapKind = '${alt[1]}'; tankCount = ${alt[2]}; newGame(false)`); }
});
test('Battle Royale: kein Geist auf dem Feld, in den anderen Modi schon', () => {
  const alt = G(`[modeKey, mapKind, tankCount, demo]`);
  const liegt = (m, d) => G(`(() => { demo = ${d}; modeKey = '${m}'; mapKind = 'maze'; tankCount = 2; target = 1; newGame(false); const da = new Set(pups.map(u => u.type));
    for (let k = 0; k < 900; k++) { pups.length = 0; pupT = 0; updPups(0); pups.forEach(u => da.add(u.type)); } return [...da]; })()`);
  try {
    for (const d of [false, true]) {
      const br = liegt('royale', d); ok(!br.includes('ghost'), 'Geist in Battle Royale'); eq(br.sort(), G(`pupKeys().filter(k => k !== 'ghost').sort()`), 'sonst fehlt etwas');
      ok(liegt('classic', d).includes('ghost'), 'Geist fehlt in Klassisch');
    }
  } finally { G(`demo = ${alt[3]}; modeKey = '${alt[0]}'; mapKind = '${alt[1]}'; tankCount = ${alt[2]}; newGame(false)`); }
});
