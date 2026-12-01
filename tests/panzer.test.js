test('2 Panzer: Klassisch – Überlebender bekommt den Punkt', () => {
  G(`modeKey='classic'; mapKind='pillars'; target=99; tankCount=2; newGame(false)`); sim(2);
  G(`hit(players[1])`); sim(3);
  eq(G(`players.map(p=>p.score).join(':')`), '1:0');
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
test('Farben: 6 verschiedene je Theme, keine gleich einer Power-up-Farbe', () => {
  for (const th of ['light','dark']) {
    const pc = G(`THEMES.${th}.p.map(x=>x[0])`), pu = G(`Object.values(THEMES.${th}.pups).map(x=>x[0])`);
    eq(new Set(pc).size, 6); ok(pc.every(c => !pu.includes(c)), th);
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
