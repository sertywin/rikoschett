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

// ---------- Task 2: Startmenü ----------
test('Startmenü ohne Demo: wie heute', () => {
  G(`Profil.setzeDemo(false); history.replaceState(null,'',location.pathname); Profil.speichern({name:'Robin',farbe:'gruen'}); renderProfil()`);
  eq(G(`document.querySelector('h1').textContent`), 'Was spielt ihr?');
  ok(G(`!document.querySelector('.profil') || document.querySelector('.profil').hidden`));
  eq(G(`document.body.style.getPropertyValue('--p1')`), '');
  ok(G(`!document.querySelector('a.sheet.rikoschett').href.includes('demo')`));
});
test('Startmenü: Demo-Schalter nur, wenn Demo im Tab schon einmal an war', () => {
  G(`sessionStorage.removeItem('spiele-demo'); renderProfil()`);
  ok(G(`!document.querySelector('.demo-toggle') || document.querySelector('.demo-toggle').hidden`), 'ohne ?demo und ohne Tab-Speicher unsichtbar');
  G(`Profil.setzeDemo(false); renderProfil()`);
  ok(G(`!document.querySelector('.demo-toggle').hidden`), 'nach dem Ausschalten bleibt er sichtbar');
  eq(G(`Profil.demo()`), false);
});
test('Startmenü mit Demo: Begrüßung, eigene Farbe, Links mit ?demo', () => {
  G(`Profil.setzeDemo(true); renderProfil()`);
  eq(G(`document.querySelector('h1').textContent`), 'Hallo Robin – was spielt ihr?');
  eq(G(`document.body.style.getPropertyValue('--p1').trim()`), G(`ton('gruen')[0]`));
  ok(G(`new URL(document.querySelector('a.sheet.rikoschett').href).searchParams.has('demo')`));
  ok(G(`!document.querySelector('.demo-toggle').hidden`), 'Demo-Schalter sichtbar');
  eq(G(`document.querySelector('.demo-toggle').getAttribute('aria-pressed')`), 'true');
});
test('Startmenü: Rot als eigene Farbe macht den Gegner blau', () => {
  G(`Profil.speichern({name:'Robin',farbe:'rot'}); renderProfil()`);
  eq(G(`document.body.style.getPropertyValue('--p2').trim()`), G(`ton('blau')[0]`));
});
test('Startmenü: Profil im Editor ändern, Name nur als Text', () => {
  G(`profilEditor(); const f=document.querySelector('.profil input[type=text]'); f.value='<i>Max</i>'; document.querySelector('.profil [data-farbe=lila]').click(); document.querySelector('.profil form').requestSubmit()`);
  eq(G(`Profil.laden().name`), '<i>Max</i>'); eq(G(`Profil.laden().farbe`), 'lila');
  eq(G(`document.querySelector('.profil .name').textContent`), '<i>Max</i>');
  eq(G(`document.querySelectorAll('.profil i').length`), 0);
});
test('Startmenü: Tippen im Namensfeld startet kein Spiel', () => {
  G(`profilEditor(); window.__weg = false; const f=document.querySelector('.profil input[type=text]'); f.focus();
     f.dispatchEvent(new KeyboardEvent('keydown', {key:'r', bubbles:true}))`);
  ok(G(`location.pathname.endsWith('spiele.html')`)); ok(G(`document.activeElement === document.querySelector('.profil input[type=text]')`));
  G(`document.querySelector('.profil form').dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}))`);
  ok(G(`!document.querySelector('.profil form')`), 'Escape schließt den Editor');
});
test('Startmenü: Zuletzt gespielt', () => {
  G(`localStorage.setItem('spiele-zuletzt','groessen'); renderProfil()`);
  ok(G(`!!document.querySelector('a.sheet.groessen .zuletzt:not([hidden])')`));
  ok(G(`!document.querySelector('a.sheet.rikoschett .zuletzt:not([hidden])')`));
});
test('Startmenü: Demo-Schalter aus – alles wie heute', () => {
  G(`document.querySelector('.demo-toggle').click()`);
  eq(G(`document.querySelector('h1').textContent`), 'Was spielt ihr?');
  ok(G(`document.querySelector('.profil').hidden`));
  ok(G(`!document.querySelector('a.sheet.groessen .zuletzt:not([hidden])')`));
  eq(G(`document.body.style.getPropertyValue('--p2')`), '');
  ok(G(`!document.querySelector('.demo-toggle').hidden`), 'Schalter bleibt im Tab sichtbar');
  G(`document.querySelector('.demo-toggle').click()`);
  eq(G(`document.querySelector('h1').textContent`), 'Hallo <i>Max</i> – was spielt ihr?');
});
test('Lobby-Farben: heutige Töne, lesbar, unterscheidbar', () => {
  for (const th of ['light','dark']) {
    const t = G(`LOBBY_TOENE.${th}`), bg = th === 'light' ? '#fbf8f1' : '#222624';
    const keys = G(`Profil.FARBEN`);
    for (const k of keys) ok(kontrast(t[k][0], bg) >= 2.2, th + ' ' + k + ' zu blass');
    for (const a of keys) for (const b of keys) if (a < b) ok(abstand(t[a][0], t[b][0]) >= 20, th + ' ' + a + '/' + b + ' zu ähnlich');
  }
  eq(G(`LOBBY_TOENE.light.blau[0]`), '#1f6f86'); eq(G(`LOBBY_TOENE.dark.rot[0]`), '#f07a5c');
  eq(G(`LOBBY_REIHE`), ['blau','rot','gruen','lila','orange','pink','gelb','braun']);
});
