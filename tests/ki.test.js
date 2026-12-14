// ---- KI-Stufe „Extrem“ ----
// Hilfen: leeres Spielfeld (nur Rand), Panzer platzieren, KI-Wahrnehmung sofort auslösen
const EXT = 3;
const emptyArena = () => G(`walls = walls.filter(w => w.border); navSync()`);
const place = (i, x, y, a = 0) => G(`Object.assign(players[${i}], { x: ${x}, y: ${y}, a: ${a}, v: 0, alive: true, protT: 0, shieldT: 0, ghostT: 0, confT: 0, weapon: null, ammo: 0 })`);
// 2 Panzer, Spieler 0 Mensch (steht still), Spieler 1 Extrem; ohne Countdown und ohne Power-ups
const duelSetup = (lvl = EXT) => G(`modeKey='classic'; mapKind='maze'; target=99; tankCount=2; newGame(true);
  aiCtl=[null, aiNew(1, ${lvl})]; freezeT=0; pupT=999; pups=[]; bullets=[]; mines=[]`);
const sense = (i = 1) => G(`(() => { const c = aiCtl[${i}]; aiThink(c, 1/60); c.sense = 0; aiThink(c, 1/60); return c; })()`);

test('Extrem: vierte Stufe', () => {
  eq(G(`AI_LEVELS.length`), 4);
  eq(G(`AI_LEVELS[3].name`), 'Extrem');
});
test('Extrem: Menü schaltet bis Extrem und zurück zu Leicht', () => {
  G(`state='title'; menu=null; aiLevel=0`);
  const seen = [];
  for (let k = 0; k < 4; k++) { G(`pressed.add('AiNext'); handleMeta(); pressed.clear()`); seen.push(G(`aiLevel`)); }
  eq(seen, [1, 2, 3, 0]);
});
test('Extrem: KI gegen KI 30 s ohne Fehler (2 und 6 Panzer)', () => {
  for (const n of [2, 6]) {
    G(`modeKey='classic'; target=999; tankCount=${n}; newGame(true); aiCtl=players.map((p,i)=>aiNew(i,${EXT}))`);
    sim(30);
    eq(G(`state`), 'play', `${n} Panzer`);
  }
});

// ---- Task 2: feiner zielen ----
const DEG = Math.PI / 180;
test('Extrem fine: gerader Schuss auf 0,1° genau', () => {
  duelSetup(); emptyArena(); place(1, 300, 396, 0); place(0, 1000, 431, Math.PI);
  sense();
  const a = G(`aiCtl[1].bb.shot && aiCtl[1].bb.shot.a`);
  ok(a !== null && a !== false, 'kein Schuss gefunden');
  ok(Math.abs(G(`angDiff(${a}, Math.atan2(35, 700))`)) < 0.0017, `Winkel ${a} statt ${Math.atan2(35, 700)}`);
});
test('Extrem fine: schmales Bandenfenster wird gefunden, das 2°-Raster findet es nicht', () => {
  duelSetup(); emptyArena();
  // Wand bei x=600 von y=150 bis zum unteren Rand: nur über den oberen Rand durch die Lücke kommt ein Schuss durch
  G(`walls.push({ x: 596, y: 150, w: 8, h: 550 }); navSync()`);
  place(1, 100, 396, 0);
  const opt = `{ segs: 2, len: 1500, spd: 360, lead: 0, hitR: 12 }`;
  // Szene suchen: Ziel so legen, dass das Trefferfenster < 1,5° ist, keinen 2°-Strahl, aber einen 1°-Strahl enthält
  let found = null;
  for (let y = 300; y <= 650 && !found; y += 1) {
    place(0, 1200, y, Math.PI);
    const hits = G(`(() => { const h = []; for (let k = 0; k < 3600; k++) if (aiTrace(players[1], k * Math.PI / 1800, players[0], ${opt}).hit === 1) h.push(k / 10); return h; })()`);
    if (!hits.length) continue;
    const lo = Math.min(...hits), hi = Math.max(...hits), even = [], odd = [];
    for (let d = Math.ceil(lo); d <= hi; d++) (d % 2 ? odd : even).push(d);
    if (hi - lo < 1.5 && hi - lo > 0.2 && !even.length && odd.length) found = { y, lo, hi };
  }
  ok(found, 'keine passende Szene gefunden');
  place(0, 1200, found.y, Math.PI);
  const fine = G(`aiFindShot(players[1], players[0], ${opt}, null, { fine: true })`);
  const coarse = G(`aiFindShot(players[1], players[0], ${opt}, null, {})`);
  ok(fine, `Extrem findet das Fenster ${found.lo}°–${found.hi}° nicht`);
  ok(!coarse, '2°-Raster hat das Fenster doch gefunden');
  ok(fine.a / DEG > found.lo - 0.05 && fine.a / DEG < found.hi + 0.05, 'Winkel liegt nicht im Fenster');
});
test('Extrem: Geist außerhalb 150 px wird nicht anvisiert', () => {
  duelSetup(); emptyArena(); place(1, 300, 396, 0); place(0, 900, 396, Math.PI);
  G(`players[0].ghostT = 5; players[0].flash = 0`);
  sense();
  eq(G(`aiCtl[1].bb.shot`), null);
});

// ---- Task 3: Schüsse, denen man schwer ausweicht ----
const OPT_N = `{ segs: 4, len: 1500, spd: 360, lead: 1, hitR: 12 }`;
const proofOf = (L = '{}') => G(`(() => { const s = aiFindShot(players[1], players[0], ${OPT_N}, null, ${L}); return s ? aiDodgeProof(players[1], players[0], s, ${OPT_N}) : -1; })()`);
test('aiDodgeProof: kurzer Schuss auf ein Ziel längs der Schusslinie trifft fast immer', () => {
  duelSetup(); emptyArena(); place(1, 400, 396, 0); place(0, 550, 396, Math.PI);
  ok(proofOf() >= 7 / 9 - 1e-9, `Anteil ${proofOf()}`); // nur Vollgas mit Einlenken entkommt
});
test('aiDodgeProof: langer Schuss auf quer fahrendes Ziel trifft selten', () => {
  duelSetup(); emptyArena(); place(1, 200, 396, 0); place(0, 1100, 396, Math.PI / 2); G(`players[0].v = 175`);
  const v = proofOf();
  ok(v >= 0 && v <= 0.4, `Anteil ${v}`);
});
test('Extrem robust: wählt einen Schuss, dem das Ziel schwerer ausweicht', () => {
  // Ziel fährt senkrecht zur direkten Linie – der direkte Schuss ist leicht auszuweichen, ein Bandenschuss weniger
  duelSetup(); emptyArena(); place(1, 800, 396, Math.PI); place(0, 400, 396, Math.PI / 2); G(`players[0].v = 175`);
  const plain = proofOf('{}'), robust = proofOf('{ robust: true }');
  ok(robust > plain, `robust ${robust} nicht besser als ohne ${plain}`);
});

// ---- Task 4: Kugeln abschießen ----
// Enger Tunnel (36 px hoch, nach rechts offen, x 544–700) um (590, 346): Ausweichen unmöglich – ohne Abfangen stirbt jede Stufe
const deadEnd = () => G(`walls.push({ x: 536, y: 320, w: 8, h: 52 }, { x: 536, y: 320, w: 164, h: 8 }, { x: 536, y: 364, w: 164, h: 8 }); navSync()`);
const incoming = (owner, x, y, a) => G(`(() => { const b = spawnBullet(players[${owner}], ${a}, 'n', ${x}, ${y}, 1, -1); b.age = 0.5; return true; })()`);
test('aiIntercept: Kugel frontal aus 400 px → Winkel zur Kugel', () => {
  duelSetup(); emptyArena(); place(1, 600, 396, 0); place(0, 1100, 650, Math.PI);
  incoming(0, 1000, 396, Math.PI);
  const r = G(`aiIntercept(players[1], AI_LEVELS[3])`);
  ok(r, 'kein Abfangschuss gefunden');
  ok(Math.abs(G(`angDiff(${r.a}, 0)`)) < 0.05, `Winkel ${r.a}`);
});
test('Extrem fängt eine unausweichliche Kugel ab', () => {
  duelSetup(); emptyArena(); deadEnd(); place(1, 590, 346, 0); place(0, 1150, 650, Math.PI);
  incoming(0, 800, 346, Math.PI);
  sim(0.8);   // ohne Abfangen trifft die Kugel nach 0,53 s
  ok(G(`players[1].alive`), 'KI wurde getroffen');
  ok(G(`!bullets.some(b => b.g === -1)`), 'die Kugel fliegt noch');
});
test('Extrem 3 Panzer: Kugel eines Dritten wird ebenfalls abgefangen', () => {
  G(`modeKey='classic'; mapKind='maze'; target=99; tankCount=3; teamMode=false; newGame(true);
    aiCtl=[null, aiNew(1, ${EXT}), null]; freezeT=0; pupT=999; pups=[]; bullets=[]; mines=[]`);
  emptyArena(); deadEnd(); place(1, 590, 346, 0); place(0, 300, 650, 0); place(2, 1150, 150, Math.PI);
  incoming(2, 800, 346, Math.PI);
  sim(0.8);
  ok(G(`players[1].alive`), 'KI wurde von der Kugel des Dritten getroffen');
  ok(G(`!bullets.some(b => b.g === -1)`), 'die Kugel des Dritten fliegt noch');
});
test('aiTrace erkennt echte Eigentreffer (feste Karten, ≥ 75 % von 120)', () => {
  // Echter Schuss aus zufälliger Lage; trifft er den stehenden Schützen binnen 1 s, muss aiTrace das melden.
  // Früher zählte nur der Eintritt nach 60 px – Kugeln, die früher eintreten und nach der Schutzzeit noch drin sind, fehlten.
  // Fester Zufall (mitSaat aus panzer.test.js): die Lagen sind bei jedem Lauf dieselben, die Quote hängt nicht vom Glück ab.
  const r = mitSaat(1, `
    let found = 0, seen = 0;
    for (const map of ['rooms', 'pillars', 'fort']) {
      mapKind = map; tankCount = 2; newGame(false); aiCtl = [null, null]; freezeT = 0; pupT = 999; pups = []; navSync();
      const p = players[1]; Object.assign(players[0], { x: -999, y: -999, alive: false });
      let n = 0;
      for (let k = 0; k < 20000 && n < 40; k++) {
        const x = OX + 16 + Math.random() * (COLS * CS - 32), y = OY + 16 + Math.random() * (ROWS * CS - 32), a = Math.random() * 6.2832;
        if (hitsWall(x, y, TR + 1)) continue;
        Object.assign(p, { x, y, a, v: 0, alive: true, cd: 0, protT: 0, shieldT: 0, weapon: null, ammo: 0 });
        bullets = []; mines = []; fire(p);
        let died = false;
        for (let f = 0; f < 60 && !died; f++) { updBullets(1 / 60); died = !p.alive; }
        if (!died) continue;
        n++; found++;
        if (aiTrace({ x, y }, a, { x: 5000, y: 5000, a: 0, v: 0 }, { segs: 4, len: 1500, spd: 360, lead: 0, hitR: 12 }).hit === -1) seen++;
      }
    }
    bullets = []; return { found, seen };`);
  eq(r.found, 120, 'zu wenige Eigentreffer gefunden');
  ok(r.seen / r.found >= 0.75, `nur ${r.seen} von ${r.found} erkannt`);
});

// ---- Task 5: Schießen in Bewegung ----
// Stellungswechsel (moveT) schaltet das normale Zielen ab – so prüfen wir nur das Abdrücken im Vorbeifahren
const driving = () => G(`(() => { const c = aiCtl[1]; aiThink(c, 1/60); c.moveT = 2; c.fireT = 0; players[1].cd = 0; players[1].v = 175; return true; })()`);
const ownShots = () => G(`bullets.filter(b => b.owner === players[1]).length`);
test('Extrem schießt im Fahren', () => {
  // y = 346 ist eine Zellmitte – dort lenkt die Wegsuche nicht seitlich weg
  duelSetup(); emptyArena(); place(1, 300, 346, 0); place(0, 900, 346, Math.PI); driving();
  sim(0.1);
  ok(ownShots() > 0, 'kein Schuss, obwohl der Lauf genau auf das Ziel zeigt');
});
test('aiShotNow: nie Spezialwaffen im Vorbeifahren', () => {
  duelSetup(); emptyArena(); place(1, 300, 346, 0); place(0, 900, 346, Math.PI);
  eq(G(`aiShotNow(players[1], players[0], AI_LEVELS[3])`), true, 'ohne Waffe');
  for (const w of ['cluster', 'mine', 'shotgun', 'rocket', 'drill']) {
    G(`players[1].weapon = '${w}'; players[1].ammo = 1`);
    eq(G(`aiShotNow(players[1], players[0], AI_LEVELS[3])`), false, w);
  }
});
test('aiShotNow: kein Schuss in die eigene Bahn', () => {
  // Lauf zeigt 36 px vor die linke Wand, das Ziel steht dahinter in Linie: die Kugel käme zuerst zurück in die KI
  duelSetup(); emptyArena(); place(1, 80, 346, Math.PI); place(0, 900, 346, Math.PI);
  eq(G(`aiShotNow(players[1], players[0], AI_LEVELS[3])`), false);
});
test('Extrem dreht beim Ausweichen in Schussrichtung', () => {
  // Kugel kommt von vorn: links und rechts herum ausweichen ist gleich sicher – die Schussrichtung entscheidet
  duelSetup(); emptyArena(); place(1, 600, 346, 0); place(0, 1150, 650, Math.PI);
  incoming(0, 950, 346, Math.PI);
  for (const want of [1, -1]) eq(G(`aiEvade(players[1], { thr: 0, rot: 0 }, AI_LEVELS[3], 4, players[1].a + ${want})`).rot, want, `aimA ${want > 0 ? 'rechts' : 'links'}`);
});

// ---- Zusatz: zweistufig ausweichen (erst drehen, dann fahren) ----
// Drei echte Lagen aus KI-gegen-KI-Spielen (Säulenhalle), in denen keines der 9 einfachen Manöver sicher war
const TRAPS = [{"map":"pillars","p":{"x":75.702,"y":226.519,"a":-4.709,"v":-104.635,"speedT":0},"B":[[719.986,336.03,208.691,293.34,3.717,7,4,"n",3,0,917],[78.79,279.869,-129.832,-335.773,0.85,7,4,"n",0,1,922],[135.222,489.238,117.768,340.192,0.783,7,4,"n",1,0,923],[166.245,499.32,-120.605,-339.197,0.2,7,4,"n",0,1,924]],"W":[[236,192,108,8,0],[436,292,108,8,0],[136,392,108,8,0],[1036,392,108,8,0],[736,492,108,8,0],[936,592,108,8,0],[836,92,8,108,0],[436,592,8,108,0],[627,383,26,26,0],[427,583,26,26,0],[827,183,26,26,0],[227,183,26,26,0],[1027,583,26,26,0],[327,283,26,26,0],[927,483,26,26,0],[627,583,26,26,0],[627,183,26,26,0],[827,383,26,26,0],[427,383,26,26,0],[327,483,26,26,0],[927,283,26,26,0],[527,283,26,26,0],[727,483,26,26,0],[36,92,1208,8,1],[36,692,1208,8,1],[36,92,8,608,1],[1236,92,8,608,1]]},{"map":"pillars","p":{"x":1218.946,"y":527.534,"a":-2.237,"v":-50.343,"speedT":0},"B":[[550.527,343.785,-253.914,255.202,3.617,7,4,"n",3,0,984],[999.77,311.992,-161.193,-321.896,2.55,7,4,"n",3,0,986],[1077.924,385.533,-175.566,-314.287,2.267,7,4,"n",2,1,987],[1126.434,394.868,359.095,-25.504,0.05,3.5,4,"n",0,0,990],[1124.43,404.484,319.02,166.812,0.05,3.5,4,"n",0,0,990],[1120.177,409.823,233.964,273.607,0.05,3.5,4,"n",0,0,990],[1113.863,413.319,107.667,343.523,0.05,3.5,4,"n",0,0,990],[1104.466,413.69,-80.274,350.936,0.05,3.5,4,"n",0,0,990],[1097.054,410.052,-228.509,278.179,0.05,3.5,4,"n",0,0,990],[1092.903,405.164,-311.529,180.415,0.05,3.5,4,"n",0,0,990],[1090.507,395.14,-359.441,-20.056,0.05,3.5,4,"n",0,0,990],[1092.186,388.492,-325.864,-153.013,0.05,3.5,4,"n",0,0,990],[1097.865,381.605,-212.282,-290.752,0.05,3.5,4,"n",0,0,990],[1104.546,378.578,-78.668,-351.299,0.05,3.5,4,"n",0,0,990],[1112.832,378.677,87.065,-349.313,0.05,3.5,4,"n",0,0,990],[1120.708,382.935,244.573,-264.167,0.05,3.5,4,"n",0,0,990],[1124.901,388.771,328.426,-147.433,0.05,3.5,4,"n",0,0,990]],"W":[[236,392,108,8,0],[436,392,108,8,0],[736,392,108,8,0],[936,392,108,8,0],[536,92,8,108,0],[1036,92,8,108,0],[236,592,8,108,0],[736,592,8,108,0],[927,483,26,26,0],[327,283,26,26,0],[727,283,26,26,0],[527,483,26,26,0],[927,383,26,26,0],[327,383,26,26,0],[1127,583,26,26,0],[127,183,26,26,0],[427,583,26,26,0],[827,183,26,26,0],[727,483,26,26,0],[527,283,26,26,0],[827,583,26,26,0],[427,183,26,26,0],[327,183,26,26,0],[927,583,26,26,0],[36,92,1208,8,1],[36,692,1208,8,1],[36,92,8,608,1],[1236,92,8,608,1]]},{"map":"pillars","p":{"x":649.821,"y":360.535,"a":0.885,"v":129.596,"speedT":0},"B":[[405.941,194.825,355.972,-53.7,4.2,7,4,"n",3,1,1317],[1060.103,183.073,-231.644,275.574,3.617,7,4,"n",3,0,1318],[80.527,243.546,356.058,-53.132,3.333,7,4,"n",3,1,1319],[1194.965,594.854,-354.965,59.997,2.8,7,4,"n",2,1,1320],[939.423,564.625,-326.958,-150.66,2.633,7,4,"n",2,0,1321],[838.368,554.89,-353.386,68.691,2.1,7,4,"n",1,0,1322],[992.85,479.091,316.513,171.522,1.567,7,4,"n",3,0,1323],[699.899,291.649,240.372,-68.71,0.983,1.1,7,"c",1,1,1324],[505.128,172.818,-125.408,337.45,0.9,7,4,"n",1,0,1325],[705.424,362.308,-353.837,-66.33,0.167,7,4,"n",0,1,1326]],"W":[[836,292,108,8,0],[236,392,108,8,0],[436,392,108,8,0],[736,392,108,8,0],[936,392,108,8,0],[336,492,108,8,0],[936,292,8,108,0],[336,392,8,108,0],[427,383,26,26,0],[527,183,26,26,0],[727,583,26,26,0],[627,283,26,26,0],[627,483,26,26,0],[1127,483,26,26,0],[127,283,26,26,0],[527,383,26,26,0],[127,483,26,26,0],[1127,283,26,26,0],[36,92,1208,8,1],[36,692,1208,8,1],[36,92,8,608,1],[1236,92,8,608,1]]}];
const loadTrap = s => G(`(() => { const s = ${JSON.stringify(s)};
  modeKey='classic'; target=99; tankCount=2; newGame(true); aiCtl=[aiNew(0, 3), null]; freezeT=0; pups=[]; mines=[];
  walls = s.W.map(w => ({ x: w[0], y: w[1], w: w[2], h: w[3], border: w[4] || undefined })); navSync();
  Object.assign(players[0], s.p, { alive: true, protT: 0, shieldT: 0, ghostT: 0, confT: 0, weapon: null, ammo: 0 });
  Object.assign(players[1], { x: -999, y: -999, alive: false });
  bullets = s.B.map(b => ({ x: b[0], y: b[1], vx: b[2], vy: b[3], age: b[4], life: b[5], r: b[6], kind: b[7], bn: b[8], owner: players[b[9]], g: b[10], color: '#000' }));
  return true; })()`);
test('Extrem findet in ausweglos scheinenden Lagen ein zweistufiges Manöver', () => {
  TRAPS.forEach((s, k) => {
    loadTrap(s);
    const v = G(`aiEvade(players[0], { thr: 0, rot: 0 }, AI_LEVELS[3], 4).v`);
    ok(v >= 0, `Lage ${k + 1}: kein sicheres Manöver (v = ${v})`);
  });
});
// Budget aus dem Entwurf: bei 6 Panzern im Schnitt ≤ 5 ms; keine spürbaren Spitzen = 99 % der Bilder unter einem 60-fps-Bild
test('Extrem: Rechenzeit Säulenhalle (2 und 6 Panzer): Schnitt < 5 ms, 99 % der Bilder < 16,7 ms', () => {
  for (const n of [2, 6]) {
    const r = G(`(() => { modeKey='classic'; mapKind='pillars'; target=1e9; tankCount=${n}; newGame(true); aiCtl=players.map((p,i)=>aiNew(i,${EXT}));
      const ms = []; for (let f = 0; f < 30 * 60; f++) { time += 1/60; const t0 = performance.now(); update(1/60); ms.push(performance.now() - t0); }
      ms.sort((a, b) => a - b); return { avg: ms.reduce((s, x) => s + x, 0) / ms.length, p99: ms[Math.floor(ms.length * 0.99)] }; })()`);
    ok(r.avg < 5 && r.p99 < 16.7, `${n} Panzer: Schnitt ${r.avg.toFixed(2)} ms, 99 % ${r.p99.toFixed(1)} ms`);
  }
});

// ---- Task 7: Abnahme ----
test('Extrem: alle Modi × Karten je 20 s, 4 Panzer, ohne Fehler', () => {
  const combos = G(`Object.keys(MODES).flatMap(m => MAP_POOL.map(k => [m, k]))`);
  for (const [m, k] of combos) {
    G(`modeKey='${m}'; mapKind='${k}'; target=999; teamMode=false; tankCount=4; newGame(true); aiCtl=players.map((p,i)=>aiNew(i,${EXT}))`);
    sim(20);
    eq(G(`state`), 'play', `${m}/${k}`);
  }
});

// ---- Gesamtprüfung: Befunde ----
// Aufgezeichnete Lage aus der Gesamtprüfung: zwei Panzer berühren sich (35 px), Mündung liegt schon im Trefferkreis
const TOUCH = { W: [[136,392,108,8,0],[236,392,108,8,0],[336,392,108,8,0],[436,392,108,8,0],[736,392,108,8,0],[836,392,108,8,0],[936,392,108,8,0],[1036,392,108,8,0],[836,92,8,108,0],[436,192,8,108,0],[836,192,8,108,0],[436,292,8,108,0],[836,392,8,108,0],[436,492,8,108,0],[836,492,8,108,0],[436,592,8,108,0],[228,234,24,24,0],[228,534,24,24,0],[628,234,24,24,0],[628,534,24,24,0],[1028,234,24,24,0],[1028,534,24,24,0],[36,92,1208,8,1],[36,692,1208,8,1],[36,92,8,608,1],[1236,92,8,608,1]],
  P: [[694.316, 233.058, 0.68068], [726.761, 246.823, 3.84342]] };
const loadTouch = () => G(`(() => { const s = ${JSON.stringify(TOUCH)};
  modeKey='classic'; target=99; tankCount=2; newGame(true); aiCtl=[aiNew(0, 3), null]; freezeT=0; pupT=999; pups=[]; bullets=[]; mines=[];
  walls = s.W.map(w => ({ x: w[0], y: w[1], w: w[2], h: w[3], border: w[4] || undefined })); navSync();
  s.P.forEach((q, i) => Object.assign(players[i], { x: q[0], y: q[1], a: q[2], v: 0, alive: true, protT: 0, shieldT: 0, ghostT: 0, confT: 0, weapon: null, ammo: 0, cd: 0 }));
  return true; })()`);
test('Panzer berühren sich: aiTrace meldet den Treffer (Mündung liegt schon im Ziel)', () => {
  loadTouch();
  eq(G(`aiTrace(players[0], players[0].a, players[1], { segs: 4, len: 1500, spd: 360, lead: 0, hitR: TR + BR + 2 }).hit`), 1);
});
test('Extrem schießt auf Tuchfühlung (aufgezeichnete Lage, Gegner steht)', () => {
  loadTouch();
  sim(1.5);
  ok(!G(`players[1].alive`), 'Gegner lebt noch – Extrem hat nicht geschossen');
});
test('aiIntercept rechnet die Nachladezeit ein', () => {
  duelSetup(); emptyArena(); place(1, 600, 346, 0); place(0, 1150, 650, Math.PI);
  incoming(0, 800, 346, Math.PI); G(`players[1].cd = 0.5`);
  eq(G(`aiIntercept(players[1], AI_LEVELS[3])`), null, 'nah: reicht mit 0,5 s Nachladen nicht');
  G(`bullets = []`); incoming(0, 1150, 346, Math.PI);
  const r = G(`aiIntercept(players[1], AI_LEVELS[3])`);
  ok(r && r.t >= 0.5, 'fern: Abfangen erst nach dem Nachladen');
});
test('Extrem fängt nicht ab, solange ein sicheres Ausweichmanöver bleibt', () => {
  duelSetup(); emptyArena(); place(1, 600, 346, 0); place(0, 1150, 650, Math.PI);
  incoming(0, 1000, 346, Math.PI);
  const icpt = G(`(() => { const ev = aiEvade; aiEvade = () => ({ thr: 1, rot: 0, v: 5 });
    try { const c = aiCtl[1]; aiThink(c, 1/60); c.evT = 0; aiThink(c, 1/60); return c.state; } finally { aiEvade = ev; } })()`);
  ok(icpt !== 'abfangen', 'KI fängt ab statt auszuweichen');
});

// ---- Modusziele (Demo): Hügel und Fahnenraub ----
// 2 Panzer, Spieler 0 Mensch (tut nichts), Spieler 1 Computer; demo nur für diesen Test an
const duelCode = (mode, lvl = 2, tg = 99) => `demo=true; modeKey='${mode}'; mapKind='pillars'; teamMode=false; target=${tg}; tankCount=2;
  newGame(true); aiCtl=[null, aiNew(1, ${lvl})]; freezeT=0; keys.clear()`;
const modeDuel = (...a) => G(duelCode(...a));
const demoAus = () => G(`demo=false`);
const goalOf = (i = 1) => G(`(() => { const c = aiCtl[${i}]; c.objT = time + 99; c.objOn = true; c.sense = 0; aiThink(c, 1/60); return c.bb.goal && { kind: c.bb.goal.kind, x: c.bb.goal.x, y: c.bb.goal.y, rush: !!c.bb.goal.rush }; })()`);
test('Demo Hügel: Computer fährt in die Zone, bleibt dort stehen und punktet', () => {
  try {
    modeDuel('koth');
    eq(goalOf().kind, 'erobern', 'außerhalb der Zone: hinfahren');
    place(1, G(`ZONE.x`), G(`ZONE.y`)); place(0, 100, 150);
    const gl = goalOf(); eq(gl.kind, 'halten', 'in der Zone: halten');
    eq(G(`aiFollow(aiCtl[1], players[1], 1/60).thr`), 0, 'beim Halten fährt er nicht');
    // Fester Zufall und Spielzeit 0 (partien aus panzer.test.js): Labyrinth und KI hängen nicht von vorherigen Tests ab
    const r = partien(duelCode('koth'), 40, [1, 2, 3]).map(p => p[1]);
    ok(Math.min(...r) > 0, 'nach 40 s kein Punkt für den Computer (je Partie ' + r.join(', ') + ')');
  } finally { demoAus(); }
});
// Früher ein einzelnes Spiel mit freiem Zufall: selten (gemessen etwa eine von 500 Partien) holt der Computer in 60 s keine Fahne,
// so war der Test auf GitHub mal grün, mal rot. Jetzt drei feste Partien, im Schnitt mindestens eine Fahne je Partie.
test('Demo Fahnenraub: Computer holt die Fahne und bringt sie heim (3 × 60 s)', () => {
  try {
    const r = partien(duelCode('ctf'), 60, [1, 2, 3]).map(p => p[1]);
    ok(r.reduce((a, b) => a + b, 0) >= 3, 'zu wenige Fahnen erobert (je Partie ' + r.join(', ') + ')');
  } finally { demoAus(); }
});
test('Demo Fahnenraub: mit Beute heim, eigene liegende Fahne zuerst zurückholen, Dieb jagen', () => {
  try {
    modeDuel('ctf');
    let g = goalOf();
    eq([g.kind, g.x, g.y], ['erobern', G(`flags[0].x`), G(`flags[0].y`)], 'ohne Beute: gegnerische Fahne holen');
    G(`Object.assign(flags[0], { carrier: players[1], home: false })`);
    g = goalOf(); eq([g.x, g.y, g.rush], [G(`flags[1].hx`), G(`flags[1].hy`), true], 'mit Beute: heim, ohne Anhalten');
    G(`Object.assign(flags[1], { home: false, x: 500, y: 300, dropT: 10 })`);
    g = goalOf(); eq([g.x, g.y], [500, 300], 'eigene Fahne liegt: erst zurückholen');
    G(`Object.assign(flags[0], { carrier: null, home: true, x: flags[0].hx, y: flags[0].hy }); Object.assign(flags[1], { carrier: players[0], home: false, dropT: 0 })`);
    g = goalOf(); eq([g.x, g.y, g.rush], [G(`players[0].x`), G(`players[0].y`), false], 'Dieb mit der eigenen Fahne jagen');
  } finally { demoAus(); }
});
test('Ohne Demo: Computer kennt keine Modusziele (Spiel bleibt wie bisher)', () => {
  G(`demo=false; modeKey='koth'; mapKind='pillars'; target=99; tankCount=2; newGame(true); aiCtl=[null, aiNew(1, 2)]; freezeT=0`);
  const g = G(`(() => { const c = aiCtl[1]; c.sense = 0; aiThink(c, 1/60); return c.bb.goal && c.bb.goal.kind; })()`);
  ok(g !== 'erobern' && g !== 'halten', 'Modusziel ohne Demo: ' + g);
});
