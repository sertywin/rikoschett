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
