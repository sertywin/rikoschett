// Tests für profil.js und das Startmenü/die Lobby (spiele.html?demo)
test('Speicher leeren', () => { speicherLeeren(); ok(!localStorage.getItem('spiele-profil')); });
test('Profil: Name gesäubert und gekürzt', () => {
  eq(G(`Profil.name('  Ro\\u0000bin \\n  der   Große  ')`), 'Robin der Gr');
  eq(G(`Profil.name('<b>x</b>')`), '<b>x</b>');
  eq(G(`Array.from(Profil.name('👾'.repeat(20))).length`), 12);
  eq(G(`Profil.name('a\\u202eb')`), 'ab');
});
test('Profil: speichern behält die id, ungültig wird abgelehnt', () => {
  const a = G(`Profil.speichern({name:'Robin', farbe:'gruen'})`);
  ok(/^[a-z0-9]{12}$/.test(a.id));
  const b = G(`Profil.speichern({name:'Rob', farbe:'lila'})`);
  eq(b.id, a.id); eq(G(`Profil.laden().name`), 'Rob');
  eq(G(`Profil.speichern({name:'  ', farbe:'lila'})`), null);
  eq(G(`Profil.speichern({name:'X', farbe:'tuerkis'})`), null);
  G(`localStorage.setItem('spiele-profil', '{kaputt')`); eq(G(`Profil.laden()`), null);
});
test('Profil: verteilen', () => {
  const R = `['blau','rot','gruen','orange']`;
  eq(G(`Profil.verteilen([null,null,null], ${R})`), ['blau','rot','gruen']);
  eq(G(`Profil.verteilen(['rot',null], ${R})`), ['rot','blau']);
  eq(G(`Profil.verteilen(['blau','blau'], ${R})`), ['blau','rot']);
  eq(G(`Profil.verteilen([null,'blau'], ${R})`), ['rot','blau']);
  eq(G(`new Set(Profil.verteilen(Array(8).fill('gelb'), Profil.FARBEN)).size`), 8);
});
test('Profil: Sitz nur für den eigenen Code, Ergebnis nur mit Sitz', () => {
  const p = G(`Profil.speichern({name:'Robin', farbe:'rot'})`);
  G(`Profil.ergebnis('AAAAA', {spiel:'rikoschett', sieger:[], text:'–'})`);
  eq(G(`Profil.ergebnisseHolen('AAAAA').length`), 0);
  G(`Profil.setzeSitz('AAAAA', Profil.laden())`);
  eq(G(`Profil.sitz('BBBBB')`), null); eq(G(`Profil.sitz('AAAAA').id`), p.id);
  G(`Profil.ergebnis('AAAAA', {spiel:'rikoschett', sieger:['${p.id}'], text:'Robin'})`);
  const e = G(`Profil.ergebnisseHolen('AAAAA')`);
  eq(e.length, 1); eq(e[0].text, 'Robin'); ok(/^[a-z0-9]{12}$/.test(e[0].uid));
  eq(G(`Profil.ergebnisseHolen('AAAAA').length`), 0);
});
