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
