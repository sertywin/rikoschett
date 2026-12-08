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
  const r = G(`(() => {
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
    bullets = []; return { found, seen };
  })()`);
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
