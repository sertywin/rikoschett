// Tests für profil.js und das Startmenü/die Lobby (index.html?demo)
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

// Partie in einer Abend-Liste (#abend in der Lobby, #zettel im Startmenü): Spiel und Sieger stehen in eigenen Elementen
const PARTIE = (box, spiel, sieger) => `[...document.querySelectorAll('#${box} .partien li')].some(li => li.querySelector('.spiel').textContent === '${spiel}' && li.querySelector('.sieger').textContent === '${sieger}')`;
// Startzustand der Online-Gruppe: genau zwei Zeilen (Lobby erstellen, Code eingeben), keine Erklärabsätze
const START_ZEILEN = `[...document.querySelectorAll('.inv-karte > *')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.className.split(' ')[0])`;
const START_RUHIG = `${START_ZEILEN}.join() === 'inv-host,inv-join' && ![...document.querySelectorAll('.inv-karte p')].some(p => p.offsetParent !== null)`;

// ---------- Task 2: Startmenü ----------
test('Startmenü ohne Demo: Profil gilt, Links ohne ?demo', () => {
  G(`Profil.setzeDemo(false); history.replaceState(null,'',location.pathname); Profil.speichern({name:'Robin',farbe:'gruen'}); renderProfil()`);
  eq(G(`document.getElementById('gruss').textContent`), 'Hallo Robin, was spielt ihr?');
  ok(G(`!document.querySelector('.profil').hidden`));
  eq(G(`document.body.style.getPropertyValue('--p1').trim()`), G(`ton('gruen')[0]`));
  ok(G(`!document.querySelector('a.sheet.rikoschett').href.includes('demo')`));
});
test('Startmenü: Avatar oben rechts ist die Figur der Profilfarbe', () => {
  eq(G(`document.querySelector('#avatar svg.a-figur').getAttribute('aria-label')`), 'Kleeblatt', 'Grün ist das Kleeblatt');
  eq(G(`document.getElementById('avatar').dataset.figur`), 'gruen');
  eq(G(`document.getElementById('kontoName').textContent`), 'Robin', 'Name unter dem Avatar');
  ok(G(`getComputedStyle(document.getElementById('kontoName')).display !== 'none'`), 'Name unter dem Avatar unsichtbar');
  eq(G(`document.querySelectorAll('#profil .farben button svg.a-figur').length`), 8, 'Farbwahl zeigt die acht Figuren');
});
test('Startmenü: Avatar oben rechts groß genug, Name gut lesbar', () => {
  G(`document.getAnimations().forEach(a => a.effect.getTiming().iterations === Infinity || a.finish())`);   // der Auftritt läuft noch
  const r = G(`(() => { const a = document.getElementById('avatar'), f = a.querySelector('svg.a-figur'), n = document.getElementById('kontoName');
    return { avatar: a.getBoundingClientRect().width, figur: f ? f.getBoundingClientRect().width : 0, schrift: parseFloat(getComputedStyle(n).fontSize) }; })()`);
  ok(r.avatar >= 56 && r.figur >= 56, 'Avatar zu klein: ' + JSON.stringify(r));
  ok(r.schrift >= 15, 'Name zu klein: ' + r.schrift);
});
test('Startmenü: Avatar öffnet das Menü mit Figur, Name und Einstellungen', () => {
  G(`document.getElementById('avatar').click()`);
  ok(G(`!document.getElementById('kontoMenue').hidden`), 'Menü nicht offen');
  eq(G(`document.getElementById('avatar').getAttribute('aria-expanded')`), 'true');
  eq(G(`document.getElementById('avatar').getAttribute('aria-haspopup')`), 'menu');
  eq(G(`document.querySelector('#kontoMenue .a-menue-name').textContent`), 'Robin');
  ok(G(`!!document.querySelector('#kontoMenue .a-menue-kopf svg.a-figur')`), 'Figur fehlt im Kopf');
  eq(G(`[...document.querySelectorAll('#kontoMenue [role=menuitem]')].map(e => e.textContent.trim())`), ['Einstellungen']);
  ok(G(`!/Profil bearbeiten/.test(document.getElementById('kontoMenue').textContent)`), '„Profil bearbeiten“ steht im Menü');
  ok(G(`getComputedStyle(document.getElementById('kontoMenue')).display !== 'none'`), 'Menü unsichtbar');
});
test('Startmenü: Avatar-Menü schließt bei Klick daneben und Escape', () => {
  G(`document.querySelector('main').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); document.querySelector('main').click()`);
  ok(G(`document.getElementById('kontoMenue').hidden`), 'Klick daneben schließt nicht');
  eq(G(`document.getElementById('avatar').getAttribute('aria-expanded')`), 'false');
  G(`document.getElementById('avatar').click()`);
  ok(G(`!document.getElementById('kontoMenue').hidden`));
  G(`document.querySelector('#kontoMenue [role=menuitem]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))`);
  ok(G(`document.getElementById('kontoMenue').hidden`), 'Escape schließt nicht');
  ok(G(`document.activeElement === document.getElementById('avatar')`), 'Fokus nicht zurück auf dem Avatar');
  G(`document.activeElement.blur()`);
});
test('Startmenü: Escape schließt das Avatar-Menü auch ohne Fokus darin (iPad-Tipp)', () => {
  G(`document.getElementById('avatar').click(); document.activeElement && document.activeElement.blur()`);
  try {
    G(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))`);
    ok(G(`document.getElementById('kontoMenue').hidden`), 'Menü bleibt offen');
  } finally { G(`if (!document.getElementById('kontoMenue').hidden) document.getElementById('avatar').click()`); }
});
test('Startmenü: Avatar-Menü ohne Profil und Name nur als Text', () => {
  G(`Profil.speichern({name:'<b>x</b>', farbe:'gruen'}); renderProfil(); document.getElementById('avatar').click()`);
  eq(G(`document.querySelector('#kontoMenue .a-menue-name').textContent`), '<b>x</b>');
  ok(G(`!document.querySelector('#kontoMenue .a-menue-name b')`), 'Name als HTML');
  G(`document.getElementById('avatar').click()`);
  G(`localStorage.removeItem('spiele-profil'); renderProfil(); document.getElementById('avatar').click()`);
  eq(G(`document.querySelector('#kontoMenue .a-menue-name').textContent`), 'Kein Profil');
  G(`document.getElementById('avatar').click()`);
  ok(G(`document.getElementById('kontoMenue').hidden`), 'zweiter Klick auf den Avatar schließt nicht');
  G(`Profil.speichern({name:'Robin', farbe:'gruen'}); renderProfil()`);
});
const einstAuf = () => G(`document.getElementById('avatar').click(); document.getElementById('zuEinstellungen').click()`);
const einstOffen = () => G(`!document.getElementById('einstellungen').hidden && getComputedStyle(document.getElementById('einstellungen')).display !== 'none'`);
test('Einstellungen: öffnen aus dem Avatar-Menü, schließen mit Fertig, Escape', () => {
  einstAuf();
  ok(einstOffen(), 'Einstellungen nicht offen');
  ok(G(`document.getElementById('kontoMenue').hidden`), 'Menü bleibt offen');
  eq(G(`document.getElementById('einstTitel').textContent`), 'Einstellungen');
  ok(G(`!!document.querySelector('#einstellungen .a-sheet[role=dialog][aria-modal=true]')`), 'kein Dialog');
  ok(G(`document.getElementById('einstellungen').contains(document.activeElement)`), 'Fokus nicht in den Einstellungen');
  G(`document.getElementById('einstFertig').click()`);
  ok(!einstOffen(), 'Fertig schließt nicht');
  ok(G(`document.activeElement === document.getElementById('avatar')`), 'Fokus nicht zurück auf dem Avatar');
  einstAuf();
  G(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))`);
  ok(!einstOffen(), 'Escape schließt nicht');
});
test('Startseite: kein Hell/Dunkel-Knopf oben rechts, die Wahl steht in den Einstellungen', () => {
  eq(G(`document.querySelectorAll('.theme-toggle').length`), 0);
  eq(G(`document.querySelectorAll('#einstellungen input[name=einstThema]').length`), 3);
});
test('Kein Spiel hat noch einen Hell/Dunkel-Knopf', () => {
  for (const s of ['rikoschett', 'groessen', 'hakenschlag', 'querschlaeger', 'rauswurf']) {
    const x = new XMLHttpRequest(); x.open('GET', '../' + s + '.html', false); x.send();
    ok(x.status === 200 && x.responseText.includes('thema.js'), s + ' nicht geladen');
    ok(!/Thema\.knopf|theme-toggle/.test(x.responseText), s + ': Knopf noch da');
  }
});
test('Einstellungen: Thema Automatisch, Hell, Dunkel', () => {
  const alt = G(`localStorage.getItem('spiele-theme')`);
  einstAuf();
  const waehle = w => G(`document.querySelector('#einstellungen input[name=einstThema][value=${w}]').closest('label').click()`);
  waehle('dark');
  eq(G(`document.documentElement.getAttribute('data-theme')`), 'dark');
  eq(G(`localStorage.getItem('spiele-theme')`), 'dark');
  waehle('light');
  eq(G(`document.documentElement.getAttribute('data-theme')`), 'light');
  eq(G(`localStorage.getItem('spiele-theme')`), 'light');
  waehle('auto');
  eq(G(`localStorage.getItem('spiele-theme')`), null);
  G(`document.getElementById('einstFertig').click(); Thema.setzen('dark')`);
  einstAuf();
  ok(G(`document.querySelector('#einstellungen input[name=einstThema][value=dark]').checked`), 'Segment folgt nicht dem gespeicherten Thema');
  G(`document.getElementById('einstFertig').click(); Thema.setzen(${JSON.stringify(alt)})`);
});
test('Einstellungen: Transparenz reduzieren gilt überall und bleibt gespeichert', () => {
  einstAuf();
  G(`document.getElementById('einstGlas').click()`);
  ok(G(`document.documentElement.classList.contains('a-ohne-glas')`), 'Klasse fehlt');
  eq(G(`localStorage.getItem('spiele-ohne-glas')`), '1');
  eq(G(`Apfel.ohneGlas()`), true);
  G(`document.getElementById('einstGlas').click()`);
  ok(!G(`document.documentElement.classList.contains('a-ohne-glas')`), 'Klasse bleibt');
  eq(G(`localStorage.getItem('spiele-ohne-glas')`), null);
  eq(G(`Apfel.ohneGlas()`), false);
  G(`document.getElementById('einstFertig').click()`);
});
test('Einstellungen: Demo nur, wenn der Demo-Schalter sichtbar ist, und synchron', () => {
  const alt = G(`[location.search, sessionStorage.getItem('spiele-demo')]`);
  G(`DEMO_ADRESSE = false; renderProfil()`);
  einstAuf();
  ok(G(`document.getElementById('einstSpiele').hidden`), 'Demo-Gruppe sichtbar, obwohl der Demo-Schalter versteckt ist');
  G(`DEMO_ADRESSE = true`);
  G(`document.getElementById('einstFertig').click(); Profil.setzeDemo(false); renderProfil()`);
  einstAuf();
  ok(!G(`document.getElementById('einstSpiele').hidden`), 'Demo-Gruppe fehlt');
  eq(G(`document.getElementById('einstDemo').checked`), false);
  G(`document.getElementById('einstDemo').click()`);
  eq(G(`Profil.demo()`), true);
  eq(G(`document.querySelector('.demo-toggle').getAttribute('aria-pressed')`), 'true', 'Demo-Knopf oben folgt nicht');
  G(`document.getElementById('einstFertig').click()`);
  G(`history.replaceState(null, '', location.pathname + ${JSON.stringify(alt[0])});
    ${alt[1] === null ? "sessionStorage.removeItem('spiele-demo')" : `sessionStorage.setItem('spiele-demo', ${JSON.stringify(alt[1])})`}; renderProfil()`);
});
test('Einstellungen: Controller-Status und Tastenbelegung', () => {
  G(`window.__gpAlt = Object.getOwnPropertyDescriptor(navigator, 'getGamepads');
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [] })`);
  einstAuf();
  eq(G(`document.getElementById('einstController').textContent.trim()`), 'Kein Controller verbunden');
  G(`Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{ id: 'Xbox Wireless Controller (STANDARD GAMEPAD)', connected: true,
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] });
    dispatchEvent(new Event('gamepadconnected'))`);
  eq(G(`document.getElementById('einstController').textContent.trim()`), 'Verbunden: Xbox Wireless Controller');
  G(`document.getElementById('einstBelegung').click()`);
  ok(G(`!document.getElementById('einstBelegungSeite').hidden`), 'Tastenbelegung nicht offen');
  const k = G(`[...document.querySelectorAll('#einstBelegungSeite .a-kopf')].map(e => e.textContent.trim())`);
  ok(k.includes('Menüs') && k.includes('Rikoschett'), 'Überschriften: ' + k);
  ok(G(`[...document.querySelectorAll('#einstBelegungSeite .a-kopf')].find(e => e.textContent.trim() === 'Rikoschett').nextElementSibling.textContent.includes('Steuerkreuz')`),
    'Rikoschett-Belegung ohne Steuerkreuz im Menü');
  ok(G(`(() => { const h = [...document.querySelectorAll('#einstBelegungSeite .a-kopf')].find(e => e.textContent.trim() === 'Hakenschlag');
    return !!h && h.nextElementSibling.textContent.includes('R2') && /rechter stick/i.test(h.nextElementSibling.textContent); })()`), 'Hakenschlag-Belegung fehlt');
  G(`document.getElementById('einstZurueck').click()`);
  ok(G(`document.getElementById('einstBelegungSeite').hidden`), 'Zurück schließt die Tastenbelegung nicht');
  G(`document.getElementById('einstFertig').click();
    if (__gpAlt) Object.defineProperty(navigator, 'getGamepads', __gpAlt); else delete navigator.getGamepads`);
});
test('Farbflächen: die größte folgt der Profilfarbe sofort', () => {
  const alt = G(`localStorage.getItem('spiele-profil')`);
  try {
    G(`Profil.speichern({ name: 'Robin', farbe: 'gruen' }); renderProfil()`);
    G(`[...document.querySelectorAll('#profil .farben button')].find(b => b.querySelector('svg.a-figur[aria-label="Blume"]')).click()`);
    eq(G(`Profil.laden().farbe`), 'lila', 'Farbwahl hat Lila nicht gespeichert');
    eq(G(`document.documentElement.style.getPropertyValue('--a-akzent')`), 'var(--a-lila)');
  } finally { G(`localStorage.setItem('spiele-profil', ${JSON.stringify(alt)}); renderProfil(); Apfel.akzent((Profil.laden() || {}).farbe)`); }
});
test('Thema.setzen: null nimmt die Systemeinstellung', () => {
  const alt = G(`localStorage.getItem('spiele-theme')`);
  G(`Thema.setzen('dark')`);
  eq(G(`Thema.gespeichert()`), 'dark');
  G(`Thema.setzen(null)`);
  eq(G(`Thema.gespeichert()`), null);
  G(`Thema.setzen(${JSON.stringify(alt)})`);
});
test('Startmenü: Demo-Schalter nur, wenn die Seite mit ?demo geöffnet wurde', () => {
  G(`DEMO_ADRESSE = false; Profil.setzeDemo(true); renderProfil()`);
  ok(G(`document.querySelector('.demo-toggle').hidden`), 'ohne ?demo sichtbar, obwohl die Demo im Tab an ist');
  G(`DEMO_ADRESSE = true; Profil.setzeDemo(false); renderProfil()`);
  ok(G(`!document.querySelector('.demo-toggle').hidden`), 'mit ?demo unsichtbar');
  eq(G(`Profil.demo()`), false);
});
test('Startmenü mit Demo: Begrüßung, eigene Farbe, Links mit ?demo', () => {
  G(`Profil.setzeDemo(true); renderProfil()`);
  eq(G(`document.getElementById('gruss').textContent`), 'Hallo Robin, was spielt ihr?');
  eq(G(`document.body.style.getPropertyValue('--p1').trim()`), G(`ton('gruen')[0]`));
  ok(G(`new URL(document.querySelector('a.sheet.rikoschett').href).searchParams.has('demo')`));
  ok(G(`!document.querySelector('.demo-toggle').hidden`), 'Demo-Schalter sichtbar');
  eq(G(`document.querySelector('.demo-toggle').getAttribute('aria-pressed')`), 'true');
});
test('Querschläger steht weder im Startmenü noch in der Lobby (nur per Link)', () => {
  for (const an of [false, true]) {
    G(`Profil.setzeDemo(${an}); renderProfil()`);
    ok(G(`!document.querySelector('a.sheet.querschlaeger')`), 'keine Karte' + (an ? ' mit Demo' : ''));
    eq(G(`fits('querschlaeger')`), false);
  }
  ok(G(`!('querschlaeger' in GAMES)`));
  eq(G(`document.querySelectorAll('a.sheet').length`), 4);
});
test('Startmenü: Rot als eigene Farbe macht den Gegner blau', () => {
  G(`Profil.speichern({name:'Robin',farbe:'rot'}); renderProfil()`);
  eq(G(`document.body.style.getPropertyValue('--p2').trim()`), G(`ton('blau')[0]`));
});
test('Startmenü: Profil im Editor ändern, Name nur als Text', () => {
  G(`profilEditor(); const f=document.querySelector('.profil input[type=text]'); f.value='<i>Max</i>'; document.querySelector('.profil [data-farbe=lila]').click(); document.querySelector('.profil form').requestSubmit()`);
  eq(G(`Profil.laden().name`), '<i>Max</i>'); eq(G(`Profil.laden().farbe`), 'lila');
  eq(G(`document.querySelector('.profil .schild input').value`), '<i>Max</i>');
  eq(G(`document.querySelectorAll('.profil i').length`), 0);
});
test('Startmenü: Tippen im Namensfeld startet kein Spiel', () => {
  G(`profilEditor(); window.__weg = false; const f=document.querySelector('.profil input[type=text]'); f.focus();
     f.dispatchEvent(new KeyboardEvent('keydown', {key:'r', bubbles:true}))`);
  ok(G(`location.pathname.endsWith('/index.html')`)); ok(G(`document.activeElement === document.querySelector('.profil input[type=text]')`));
  G(`document.querySelector('.profil form').dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}))`);
  ok(G(`!document.querySelector('.profil form')`), 'Escape schließt den Editor');
});
test('Startmenü: Zuletzt gespielt', () => {
  G(`localStorage.setItem('spiele-zuletzt','groessen'); renderProfil()`);
  ok(G(`!!document.querySelector('a.sheet.groessen .zuletzt:not([hidden])')`));
  ok(G(`!document.querySelector('a.sheet.rikoschett .zuletzt:not([hidden])')`));
});
test('Startmenü: Demo-Schalter aus – Profil bleibt, nur ?demo fällt weg', () => {
  G(`document.querySelector('.demo-toggle').click()`);
  eq(G(`sessionStorage.getItem('spiele-demo')`), '0');
  eq(G(`document.getElementById('gruss').textContent`), 'Hallo <i>Max</i>, was spielt ihr?');
  ok(G(`!document.querySelector('.profil').hidden`));
  ok(G(`!!document.querySelector('a.sheet.groessen .zuletzt:not([hidden])')`));
  ok(G(`!new URL(document.querySelector('a.sheet.rikoschett').href).searchParams.has('demo')`));
  ok(G(`!document.querySelector('.demo-toggle').hidden`), 'Schalter bleibt im Tab sichtbar');
  G(`document.querySelector('.demo-toggle').click()`);
  ok(G(`new URL(document.querySelector('a.sheet.rikoschett').href).searchParams.has('demo')`));
});
test('Lobby-Farben: Apple-Töne aus Apfel.TOENE, lesbar, unterscheidbar', () => {
  for (const th of ['light','dark']) {
    const t = G(`LOBBY_TOENE.${th}`), bg = th === 'light' ? '#F2F2F7' : '#1C1C1E';   // iOS-Hintergrund (hell systemGroupedBackground, dunkel die erhöhte Fassung, anthrazit)
    const keys = G(`Profil.FARBEN`);
    for (const k of keys) ok(kontrast(t[k][0], bg) >= 2.2, th + ' ' + k + ' zu blass');
    for (const a of keys) for (const b of keys) if (a < b) ok(abstand(t[a][0], t[b][0]) >= 20, th + ' ' + a + '/' + b + ' zu ähnlich');
    for (const k of keys) eq(t[k][0], G(`Apfel.TOENE.${th}.${k}`), th + ' ' + k + ' nicht aus Apfel.TOENE');
  }
  ok(G(`LOBBY_TOENE.light.blau[0] === '#007AFF'`)); eq(G(`LOBBY_TOENE.dark.rot[0]`), '#FF453A');
  eq(G(`LOBBY_REIHE`), ['blau','rot','gruen','lila','orange','pink','gelb','braun']);
});
test('Apfel statt Rummel: Systemfarben, kein Rummel geladen, kein Himmel', () => {
  G(`Thema.anwenden('light')`);
  eq(G(`getComputedStyle(document.documentElement).getPropertyValue('--a-blau').trim()`), '#007AFF');
  eq(G(`getComputedStyle(document.body).backgroundColor`), 'rgb(242, 242, 247)');
  eq(G(`document.querySelector('link[href*="rummel"]')`), null);
  eq(G(`document.querySelector('script[src*="rummel"]')`), null);
  eq(G(`document.querySelector('.r-himmel, .r-lichter')`), null);
  eq(G(`typeof Rummel`), 'undefined');
  eq(G(`document.querySelector('h1').textContent`), 'Spieleabend');
  eq(G(`document.querySelectorAll('a.sheet.a-karte').length`), 4, 'Spiele als App-Store-Karten');
  G(`Thema.anwenden('dark')`);
  eq(G(`getComputedStyle(document.body).backgroundColor`), 'rgb(28, 28, 30)');   // dunkel anthrazit (#1C1C1E)
  G(`Thema.anwenden(Thema.bevorzugt())`);
});

// ---------- Task 3: Lobby mit Namen und Farben ----------
test('Lobby: doppelte Farbe – der Spätere ändert', () => {
  // host blau, g1 blau, g2 ohne Profil
  const L = G(`(lobby=newLobby('host','ABCDE',null), lobby.players=['host','g1','g2'], lobby.connected=true,
    lobby.profile={host:{id:'aaaaaaaaaaaa',name:'Robin',farbe:'blau'}, g1:{id:'bbbbbbbbbbbb',name:'Max',farbe:'blau'}, g2:null},
    lobbyLeute(lobby))`);
  eq(L.map(x => [x.name, x.doppelt, x.aendern]), [['Robin',true,false],['Max',true,true],['Spieler 3',false,false]]);
  ok(L[2].farbe !== 'blau');
  eq(Object.values(G(`sitzeAuslosen(lobby)`)).map(s => s.farbe), ['blau','rot','gruen']);
});
test('Lobby: Teilnehmerliste zeigt Namen nur als Text', () => {
  G(`lobby.profile.g1.name='<img src=x onerror=alert(1)>'; renderSeats()`);
  eq(G(`document.querySelectorAll('#seats img').length`), 0);
  ok(G(`[...document.querySelectorAll('#seats .chip')].some(c => c.textContent.includes('<img'))`));
  ok(G(`[...document.querySelectorAll('#seats .chip')][0].textContent.includes('Robin (du)')`), 'Gastgeber zuerst, mit (du)');
});
test('Lobby: offene Stempel mit Namen', () => {
  G(`lobby.votes={host:'groessen', g1:'groessen'}; renderVotes()`);
  eq(G(`[...document.querySelectorAll('a.sheet.groessen .stamp.on')].map(s=>s.textContent)`), ['Robin (du)', '<img src=x onerror=alert(1)>']);
  G(`teardownLobby(); renderVotes(); renderSeats()`);
});
test('Lobby: wer ändern muss, sieht den Hinweis und „Farbe ändern“', () => {
  G(`(()=>{ const l = newLobby('guest','ABCDE',null); l.me='g1'; l.players=['host','g1']; l.connected=true; l.hostDm=true; lobby=l;
     Profil.speichern({name:'Max', farbe:'blau'});
     onLobbyData({t:'state', players:['host','g1'], voted:['host'], locked:false, mine:null, dropped:false, dm:true,
       leute:[{lid:'host',name:'Robin',farbe:'blau',doppelt:true,aendern:false},{lid:'g1',name:'Max',farbe:'blau',doppelt:true,aendern:true}],
       stimmen:{host:'rikoschett'}}); })()`);
  ok(G(`document.getElementById('lobbyProfil').textContent.includes('Blau hat schon Robin – such dir eine andere Farbe aus.')`));
  ok(G(`[...document.querySelectorAll('#lobbyProfil button')].some(b => b.textContent === 'Farbe ändern')`));
  eq(G(`[...document.querySelectorAll('a.sheet.rikoschett .stamp.on')].map(s=>s.textContent)`), ['Robin']);
  eq(G(`document.querySelectorAll('#seats .chip.doppelt').length`), 2);
  ok(G(`[...document.querySelectorAll('#seats .chip.doppelt')][1].textContent.includes('Farbe doppelt')`));
});
test('Lobby: Freund ändert die Farbe – Profil geht an den Gastgeber', () => {
  G(`window.__out = []; lobby.conn = {send: x => __out.push(x), close(){}}; profilEditor(null, document.getElementById('lobbyProfil'));
     document.querySelector('#lobbyProfil [data-farbe=lila]').click(); document.querySelector('#lobbyProfil form').requestSubmit()`);
  eq(G(`__out.map(x => x.t + ':' + x.p.farbe)`), ['profil:lila']);
  ok(G(`[...document.querySelectorAll('.pf-edit .belegt')].length === 0`), 'Editor wieder zu');
});
test('Lobby: Freund schreibt beim Ergebnis seinen Sitz', () => {
  G(`Profil.speichern({name:'Max', farbe:'blau'});
     onLobbyData({t:'result', votes:['groessen','groessen'], win:'groessen', path:['groessen'], code:'QQQQQ', n:2, dm:true,
       sitze:{host:{id:'aaaaaaaaaaaa',name:'Robin',farbe:'blau'}, g1:{id:Profil.laden().id, name:'Max', farbe:'rot'}}})`);
  eq(G(`Profil.sitz('QQQQQ').farbe`), 'rot');
  ok(G(`document.getElementById('lobbyStatus').textContent.includes('Blau war doppelt – du spielst heute in Rot.')`), G(`document.getElementById('lobbyStatus').textContent`));
  G(`teardownLobby(); leaveLobby('')`);
});
test('Startmenü: ?demo bleibt im Tab gemerkt (Rückkehr aus dem Spiel ohne ?demo)', () => {
  G(`sessionStorage.removeItem('spiele-demo'); history.replaceState(null,'',location.pathname + '?demo'); demoAusAdresse(); history.replaceState(null,'',location.pathname)`);
  eq(G(`Profil.demo()`), true);
});
test('Lobby: Code beim Zurückkommen noch belegt – der Gastgeber wartet weiter, Abend und Code bleiben', () => {
  // PeerJS und setTimeout nachgebildet: jeder Versuch scheitert mit „unavailable-id“, die Wartezeit läuft von Hand ab
  G(`window.__peer = window.Peer; window.__st = window.setTimeout; window.__pend = [];
     window.Peer = function () { this.on = (ev, f) => { if (ev === 'error') this.fehler = f; }; this.destroy = () => {}; };
     window.setTimeout = f => { __pend.push(f); return 0; };
     abend = abendNeu('ABCDE'); abend.liste = [{ spiel: 'rikoschett', text: 'Robin' }];
     openLobby('ABCDE')`);
  try {
    for (let k = 1; k <= 10; k++) {   // länger belegt, als der Gastgeber bisher gewartet hat (5 Versuche)
      G(`lobby.peer.fehler({ type: 'unavailable-id' }); __pend.splice(0).forEach(f => f())`);
      eq(G(`lobby && lobby.code`), 'ABCDE', 'nach Versuch ' + k + ':');
    }
    eq(G(`abend && abend.code`), 'ABCDE', 'Abend verloren:');
    ok(G(`document.getElementById('lobbyStatus').textContent.includes('wieder geöffnet')`), G(`document.getElementById('lobbyStatus').textContent`));
  } finally {
    G(`window.Peer = window.__peer; window.setTimeout = window.__st; teardownLobby(); abend = null; setLobbyView('start'); lobbyStatus('')`);
  }
});
test('Lobby ohne Demo: Namen, Stimmen und Abend gehen mit, demo ist aus', () => {
  G(`Profil.setzeDemo(false); history.replaceState(null,'',location.pathname)`);
  G(`lobby=newLobby('host','ABCDE',null); lobby.players=['host','g1']; lobby.connected=true; lobby.votes={host:'groessen'};
     lobby.guests = new Map([['g1', {send: x => window.__m = x}]]); hostUpdate()`);
  const s = G(`window.__m`);
  eq(Object.keys(s).sort(), ['abend','demo','dm','dropped','leute','locked','mine','players','stimmen','t','voted']);
  eq(s.dm, true); eq(s.demo, false);
  G(`teardownLobby(); Profil.setzeDemo(true)`);
});
test('Lobby: Freund übernimmt die Demo nur, wenn der Gastgeber sie an hat', () => {
  for (const d of [false, true]) {
    G(`(()=>{ const l = newLobby('guest','DEMOX',null); l.me='g1'; l.players=['host','g1']; l.connected=true; lobby=l;
       onLobbyData({t:'state', players:['host','g1'], voted:[], locked:false, mine:null, dropped:false, dm:true, demo:${d}, leute:[], stimmen:{}, abend:null}); })()`);
    eq(G(`demoAn()`), d); eq(G(`profilAn()`), true);
    eq(G(`new URL(document.querySelector('a.sheet.rikoschett').href).searchParams.has('demo')`), d);
    G(`teardownLobby(); lobby = null`);
  }
  G(`Profil.setzeDemo(true); renderProfil()`);
});

// ---------- Task 4: Abend-Wertung ----------
test('Abend: Sieg zählt einmal, Computer und Fremde zählen nicht', () => {
  const a = G(`(()=>{ const a = abendNeu('ABCDE'); a.reihenfolge=['aaaaaaaaaaaa','bbbbbbbbbbbb'];
    a.leute={aaaaaaaaaaaa:{name:'Robin',farbe:'blau'}, bbbbbbbbbbbb:{name:'Max',farbe:'rot'}};
    const e = [{uid:'u1',code:'ABCDE',spiel:'rikoschett',sieger:['aaaaaaaaaaaa'],text:'Robin'},
               {uid:'u2',code:'ABCDE',spiel:'groessen',sieger:[],text:'Computer'},
               {uid:'u3',code:'ABCDE',spiel:'hakenschlag',sieger:['cccccccccccc'],text:'Lisa'},
               {uid:'u4',code:'ABCDE',spiel:'rikoschett',sieger:['aaaaaaaaaaaa','bbbbbbbbbbbb'],text:'Team Blau (Robin, Max)'}];
    abendEintragen(a, e); abendEintragen(a, e); return a; })()`);
  eq(a.punkte, { aaaaaaaaaaaa: 2, bbbbbbbbbbbb: 1 });
  eq(a.liste.map(z => z.spiel + ' – ' + z.text), ['rikoschett – Team Blau (Robin, Max)','hakenschlag – Lisa','groessen – Computer','rikoschett – Robin']);
});
test('Abend: unbekanntes Spiel wird übersprungen, Text gesäubert', () => {
  const a = G(`(()=>{ const a = abendNeu('ABCDE'); abendEintragen(a, [{uid:'x1',code:'ABCDE',spiel:'quatsch',sieger:[],text:'x'},
    {uid:'x2',code:'ABCDE',spiel:'groessen',sieger:[],text:'<b>' + 'y'.repeat(100)}]); return a; })()`);
  eq(a.liste.length, 1); eq(a.liste[0].text.length, 60);
});
test('Abend: Rückkehr mit gleichem Code macht weiter, anderer Code fängt neu an', () => {
  G(`(()=>{ const a = abendNeu('QWERT'); a.punkte={aaaaaaaaaaaa:3}; abend=a; abendSpeichern(); })()`);
  eq(G(`abendLaden('QWERT').punkte.aaaaaaaaaaaa`), 3);
  eq(G(`JSON.stringify(abendLaden('ZZZZZ').punkte)`), '{}');
});
test('Abend: Vorrang bei Farben folgt der Abend-Reihenfolge, nicht dem Beitritt', () => {
  // Max kam am Abend zuerst; nach der Rückkehr tritt Robin zuerst bei – Max behält Blau
  const L = G(`(abend=abendNeu('ABCDE'), abend.reihenfolge=['bbbbbbbbbbbb','aaaaaaaaaaaa'],
    lobby=newLobby('host','ABCDE',null), lobby.players=['host','g1'], lobby.connected=true,
    lobby.profile={host:{id:'aaaaaaaaaaaa',name:'Robin',farbe:'blau'}, g1:{id:'bbbbbbbbbbbb',name:'Max',farbe:'blau'}},
    lobbyLeute(lobby))`);
  eq(L.map(x => x.aendern), [true, false]);
});
test('Abend: Stand geht an die Freunde und steht im Lobby-Kasten', () => {
  G(`abend.leute={aaaaaaaaaaaa:{name:'Robin',farbe:'blau'}, bbbbbbbbbbbb:{name:'Max',farbe:'rot'}};
     abend.punkte={bbbbbbbbbbbb:1}; abend.liste=[{spiel:'rikoschett', text:'Max'}];
     window.__m = null; lobby.guests = new Map([['g1', {send: x => window.__m = x}]]); hostUpdate()`);
  eq(G(`__m.abend.stand.map(x => x.name + ' ' + x.punkte)`), ['Max 1', 'Robin 0']);
  eq(G(`__m.abend.liste`), [{spiel:'rikoschett', text:'Max'}]);
  ok(G(`document.getElementById('abend').textContent.includes('Max 1')`), G(`document.getElementById('abend').textContent`));
  ok(G(PARTIE('abend', 'Rikoschett', 'Max')), G(`document.getElementById('abend').textContent`));
  G(`teardownLobby(); abend = null; renderAbend()`);
});
test('Lobby: Figuren, Stempel und Abend folgen Hell/Dunkel sofort', () => {
  G(`(()=>{ Thema.anwenden('light'); const l = newLobby('host','THEMA',null); l.players=['host','g1']; l.connected=true; l.guests=new Map();
     l.profile={host:{id:'aaaaaaaaaaaa',name:'Robin',farbe:'rot'}, g1:{id:'bbbbbbbbbbbb',name:'Max',farbe:'gruen'}}; l.votes={g1:'rikoschett'}; lobby=l;
     abend=abendNeu('THEMA'); abend.reihenfolge=['aaaaaaaaaaaa']; abend.leute={aaaaaaaaaaaa:{name:'Robin',farbe:'rot'}}; abend.liste=[{spiel:'groessen',text:'Robin'}];
     renderSeats(); renderVotes(); })()`);
  // Figuren (Lobby, Abend): Grundton aus den kräftigen Apple-Farben; Stempel: Platzfarbe
  const farben = () => G(`[getComputedStyle(document.querySelector('#seats .chip .fig stop[offset="0.55"]')).stopColor,
    getComputedStyle(document.querySelector('a.sheet.rikoschett .stamp.open')).backgroundColor,
    getComputedStyle(document.querySelector('#abend .rang .fig stop[offset="0.55"]')).stopColor]`);
  const rgb = h => 'rgb(' + G(`Profil.hexRgb('${h}')`).split(',').map(Number).join(', ') + ')';
  eq(farben(), [rgb(G(`Apfel.FARBEN.light.rot`)), rgb(G(`Apfel.TOENE.light.gruen`)), rgb(G(`Apfel.FARBEN.light.rot`))]);
  G(`Thema.anwenden('dark')`);
  eq(farben(), [rgb(G(`Apfel.FARBEN.dark.rot`)), rgb(G(`Apfel.TOENE.dark.gruen`)), rgb(G(`Apfel.FARBEN.dark.rot`))], 'nach dem Umschalten');
  G(`lobby.connected = false; teardownLobby(); abend = null; leaveLobby(''); Thema.anwenden(Thema.bevorzugt())`);
  ok(G(`document.getElementById('abend').hidden`));
});
test('Abend: Rückkehr des Gastgebers trägt die Ergebnisse ein', () => {
  G(`(()=>{ Profil.speichern({name:'Robin', farbe:'blau'}); const id = Profil.laden().id;
     const a = abendNeu('RRRRR'); a.reihenfolge=[id]; a.leute={[id]:{name:'Robin',farbe:'blau'}}; abend=a; abendSpeichern();
     Profil.setzeSitz('RRRRR', Profil.laden()); Profil.ergebnis('RRRRR', {spiel:'groessen', sieger:[id], text:'Robin'});
     abend = null; abendRueckkehr('RRRRR'); })()`);
  eq(G(`abend.liste.map(z => z.text)`), ['Robin']);
  eq(G(`Object.values(abend.punkte)`), [1]);
  G(`abendRueckkehr('RRRRR')`);
  eq(G(`Object.values(abend.punkte)`), [1]);
  G(`sessionStorage.removeItem('spiele-abend'); abend = null`);
});

// ---------- Abschlussprüfung: Gastgeber ohne Profil ----------
test('Fix: aus der Demo-Lobby gekommen zählt auch ohne eigenes Profil', () => {
  G(`localStorage.removeItem('spiele-profil'); sessionStorage.removeItem('spiele-sitz'); Profil.setzeLobbyspiel('LLLLL')`);
  eq(G(`Profil.ausLobby('LLLLL')`), true); eq(G(`Profil.ausLobby('MMMMM')`), false);
  G(`Profil.ergebnis('LLLLL', {spiel:'rikoschett', sieger:['bbbbbbbbbbbb'], text:'Max'})`);
  eq(G(`Profil.ergebnisseHolen('LLLLL').map(e => e.text)`), ['Max']);
});
test('Fix: Freund ohne Profil merkt sich beim Ergebnis das Lobby-Spiel', () => {
  G(`(()=>{ const l = newLobby('guest','ABCDE',null); l.me='g1'; l.players=['host','g1']; l.connected=true; l.hostDm=true; lobby=l;
     onLobbyData({t:'result', votes:['groessen','groessen'], win:'groessen', path:['groessen'], code:'NNNNN', n:2, dm:true,
       sitze:{host:{id:'aaaaaaaaaaaa',name:'Robin',farbe:'blau'}, g1:{id:null, name:'Spieler 2', farbe:'rot'}}}); })()`);
  eq(G(`Profil.ausLobby('NNNNN')`), true);
  G(`teardownLobby(); leaveLobby('')`);
});

// ---------- Startmenü verfeinert (Demo) ----------
const EHRUNG_KNOPF = t => G(`[...document.querySelectorAll('#ehrung button')].find(b => b.textContent === '${t}').click()`);
const ZETTEL_KNOPF = t => `[...document.querySelectorAll('#zettel button')].find(b => b.textContent === '${t}')`;
test('Schild: ohne Profil leeres Namensfeld, Farbe wählen, Name speichert', () => {
  G(`Profil.setzeDemo(true); localStorage.removeItem('spiele-profil'); sessionStorage.removeItem('spiele-abend'); sessionStorage.removeItem('spiele-abend-gast'); renderProfil()`);
  ok(G(`!!document.querySelector('#profil .schild')`), 'kein Namensschild');
  eq(G(`document.querySelector('#profil .schild input').value`), '');
  eq(G(`document.querySelectorAll('#profil .schild [data-farbe]').length`), 8);
  G(`document.querySelector('#profil .schild [data-farbe=orange]').click()`);
  eq(G(`Profil.laden()`), null, 'ohne Name noch nichts gespeichert');
  G(`const i = document.querySelector('#profil .schild input'); i.value = 'Robin'; i.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true}))`);
  eq(G(`Profil.laden().name`), 'Robin'); eq(G(`Profil.laden().farbe`), 'orange');
  eq(G(`document.getElementById('gruss').textContent`), 'Hallo Robin, was spielt ihr?');
});
test('Schild: Farbklecks speichert sofort und färbt das Menü', () => {
  G(`document.querySelector('#profil .schild [data-farbe=lila]').click()`);
  eq(G(`Profil.laden().farbe`), 'lila');
  eq(G(`document.body.style.getPropertyValue('--p1').trim()`), G(`ton('lila')[0]`));
  eq(G(`document.querySelector('#profil .schild [data-farbe=lila]').getAttribute('aria-checked')`), 'true');
});
test('Schild: Name ändern beim Verlassen des Feldes, leerer Name wird nicht gespeichert', () => {
  G(`const i = document.querySelector('#profil .schild input'); i.value = 'Robbie'; i.dispatchEvent(new Event('change'))`);
  eq(G(`Profil.laden().name`), 'Robbie');
  G(`const i = document.querySelector('#profil .schild input'); i.value = '   '; i.dispatchEvent(new Event('change'))`);
  eq(G(`Profil.laden().name`), 'Robbie');
  eq(G(`document.querySelector('#profil .schild input').value`), 'Robbie', 'Feld zeigt wieder den gespeicherten Namen');
});
test('Schild: Tippen startet kein Spiel', () => {
  G(`const i = document.querySelector('#profil .schild input'); i.focus(); i.dispatchEvent(new KeyboardEvent('keydown', {key:'r', bubbles:true}))`);
  ok(G(`location.pathname.endsWith('/index.html')`));
});
test('Blatt: zuletzt gespielt liegt obenauf, Marken mit Spielerzahl', () => {
  G(`localStorage.setItem('spiele-zuletzt','rikoschett'); renderProfil()`);
  ok(G(`document.querySelector('a.sheet.rikoschett').classList.contains('oben')`));
  ok(G(`!document.querySelector('a.sheet.groessen').classList.contains('oben')`));
  eq(G(`document.querySelector('a.sheet.hakenschlag .marken').textContent`), 'allein gegen Computer · online bis 6');
  eq(G(`document.querySelector('a.sheet.formklau .marken').textContent`), '1–2 an einem Gerät · online zu zweit');
  ok(G(`getComputedStyle(document.querySelector('a.sheet.formklau .marken')).display !== 'none'`));
});
test('Online-Gruppe mit Demo: im Start nur die zwei Zeilen Lobby erstellen und Code', () => {
  ok(G(`document.body.classList.contains('demo')`));
  ok(G(START_RUHIG), G(START_ZEILEN));
});
test('Zettel: Gastgeber-Abend liegt im Startmenü, Lobby wieder öffnen, Abend beenden', () => {
  G(`(()=>{ const id = Profil.laden().id; const a = abendNeu('ZETTL'); a.reihenfolge=[id,'bbbbbbbbbbbb'];
     a.leute={[id]:{name:'Robbie',farbe:'lila'}, bbbbbbbbbbbb:{name:'Max',farbe:'rot'}}; a.punkte={[id]:2};
     a.liste=[{spiel:'groessen',text:'Robbie'},{spiel:'rikoschett',text:'Robbie'}]; abend=a; abendSpeichern(); abend=null; renderZettel(); })()`);
  ok(G(`!document.getElementById('zettel').hidden`), 'kein Zettel');
  ok(G(`document.getElementById('zettel').textContent.includes('Robbie 2')`), G(`document.getElementById('zettel').textContent`));
  ok(G(PARTIE('zettel', 'Größen schätzen', 'Robbie')), G(`document.getElementById('zettel').textContent`));
  G(`window.__ol = openLobby; window.__oc = null; openLobby = c => { window.__oc = c; }; ${ZETTEL_KNOPF('Lobby wieder öffnen')}.click(); openLobby = window.__ol`);
  eq(G(`window.__oc`), 'ZETTL');
  G(`${ZETTEL_KNOPF('Abend beenden')}.click()`);
  ok(G(`!$('ehrung').hidden`), 'keine Siegerehrung'); eq(G(`$('ehrungTitel').textContent`), 'Robbie gewinnt den Abend');
  eq(G(`document.querySelector('#ehrung .a-sub').textContent`), '2 Siege in 2 Partien.');
  EHRUNG_KNOPF('Weiterspielen'); ok(G(`$('ehrung').hidden && sessionStorage.getItem('spiele-abend') !== null`), 'Weiterspielen beendet den Abend');
  G(`${ZETTEL_KNOPF('Abend beenden')}.click()`); EHRUNG_KNOPF('Abend beenden'); ok(G(`$('ehrung').hidden`));
  ok(G(`document.getElementById('zettel').hidden`)); eq(G(`sessionStorage.getItem('spiele-abend')`), null);
});
test('Zettel: Lobby verlassen behält den Abend', () => {
  G(`(()=>{ const a = abendNeu('KEEPS'); a.liste=[{spiel:'formklau',text:'Max'}]; a.leute={bbbbbbbbbbbb:{name:'Max',farbe:'rot'}}; a.reihenfolge=['bbbbbbbbbbbb']; abend=a; abendSpeichern();
     lobby = newLobby('host','KEEPS',null); renderZettel(); })()`);
  ok(G(`document.getElementById('zettel').hidden`), 'in der Lobby kein Zettel');
  G(`document.getElementById('btnLeave').click()`);
  ok(G(`sessionStorage.getItem('spiele-abend') !== null`), 'Abend gelöscht');
  ok(G(`!document.getElementById('zettel').hidden`));
  ok(G(PARTIE('zettel', 'Formklau', 'Max')), G(`document.getElementById('zettel').textContent`));
  G(`sessionStorage.removeItem('spiele-abend'); abend = null; renderZettel()`);
});
test('Zettel: Freund merkt sich den Stand und kann wieder beitreten', () => {
  G(`(()=>{ const l = newLobby('guest','GASTX',null); l.me='g1'; l.players=['host','g1']; l.connected=true; l.hostDm=true; lobby=l;
     onLobbyData({t:'state', players:['host','g1'], voted:[], locked:false, mine:null, dropped:false, dm:true,
       leute:[{lid:'host',name:'Robin',farbe:'blau',doppelt:false,aendern:false},{lid:'g1',name:'Max',farbe:'rot',doppelt:false,aendern:false}], stimmen:{},
       abend:{stand:[{name:'Robin',farbe:'blau',punkte:1},{name:'Max',farbe:'rot',punkte:0}], liste:[{spiel:'rikoschett',text:'Robin'}]}}); })()`);
  ok(G(`document.getElementById('zettel').hidden`), 'in der Lobby kein Zettel');
  G(`leaveLobby('')`);
  ok(G(`!document.getElementById('zettel').hidden`), 'kein Zettel beim Freund');
  ok(G(`document.getElementById('zettel').textContent.includes('Robin 1')`));
  G(`window.__oj = joinLobby; window.__jc = null; joinLobby = (c, p) => { window.__jc = [c, p]; }; ${ZETTEL_KNOPF('Wieder in die Lobby')}.click(); joinLobby = window.__oj`);
  eq(G(`window.__jc`), ['GASTX', true]);
  G(`${ZETTEL_KNOPF('Ausblenden')}.click()`);
  ok(G(`document.getElementById('zettel').hidden`)); eq(G(`sessionStorage.getItem('spiele-abend-gast')`), null);
});
test('Ohne Demo: Schild, Zettel, Marken, obenauf und ruhiger Online-Kasten', () => {
  G(`(()=>{ const a = abendNeu('OHNED'); a.liste=[{spiel:'formklau',text:'Max'}]; a.leute={bbbbbbbbbbbb:{name:'Max',farbe:'rot'}};
     a.reihenfolge=['bbbbbbbbbbbb']; abend=a; abendSpeichern(); abend=null; lobby=null; localStorage.setItem('spiele-zuletzt','groessen'); })();
     if (!Profil.laden()) Profil.speichern({name:'Robbie', farbe:'lila'});
     Profil.setzeDemo(false); history.replaceState(null,'',location.pathname); renderProfil()`);
  ok(G(`!document.getElementById('profil').hidden && !!document.querySelector('#profil .schild')`), 'kein Namensschild');
  ok(G(`!document.getElementById('zettel').hidden`), 'kein Zettel');
  ok(G(`!document.body.classList.contains('demo')`));
  ok(G(`getComputedStyle(document.querySelector('a.sheet.formklau .marken')).display !== 'none'`), 'keine Marken');
  ok(G(`!!document.querySelector('a.sheet.groessen.oben')`), 'nichts obenauf');
  ok(G(START_RUHIG), 'Online-Gruppe nicht ruhig: ' + G(START_ZEILEN));
  G(`sessionStorage.removeItem('spiele-abend'); Profil.setzeDemo(true); renderProfil()`);
});

// ---------- Startmenü: die Fassung „Alle“ ist fest ----------
test('Kein Wechsler mehr: alle drei Richtungen gelten, mit und ohne Demo', () => {
  for (const d of [true, false]) {
    G(`Profil.setzeDemo(${d}); if (!Profil.laden()) Profil.speichern({name:'Robbie', farbe:'lila'}); renderProfil()`);
    ok(G(`!document.querySelector('.varianten')`), 'Wechsler noch da');
    ok(G(`['v-a','v-b','v-c'].every(k => document.body.classList.contains(k))`), 'nicht alle Richtungen');
    ok(G(`!!document.querySelector('#profil .schild')`), 'kein Namensschild');
  }
  G(`Profil.setzeDemo(true); sessionStorage.removeItem('spiele-abend'); renderProfil()`);
});
test('Startmenü Demo: Gefechtsplan – zwei Schritte, ein Blatt eingekreist, Pfeiltaste wandert mit', () => {
  eq(G(`document.querySelectorAll('.plan-step').length`), 2);
  eq(G(`document.querySelectorAll('.sheet.on').length`), 1);
  const vor = G(`[...document.querySelectorAll('.sheet')].findIndex(s => s.classList.contains('on'))`);
  G(`document.activeElement && document.activeElement.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`);
  const nach = G(`[...document.querySelectorAll('.sheet')].findIndex(s => s.classList.contains('on'))`);
  ok(nach !== vor, 'Pfeiltaste bewegt die Wahl nicht');
  G(`Plan.abgleichen()`);
  eq(G(`document.querySelectorAll('.sheet > .plan-kreis').length`), 1, 'genau ein Blatt eingekreist');
});
// Finger spielen: Finger.aktiv() gilt als wahr, <html> trägt a-touch-aktiv, Fenster in Handygröße
const mitFinger = (w, h, fn) => {
  const alt = frame.style.cssText;
  G(`window.__aktiv = Finger.aktiv; Finger.aktiv = () => true; document.documentElement.classList.add('a-touch-aktiv')`);
  frame.style.width = w + 'px'; frame.style.height = h + 'px';
  try { fn(); } finally { frame.style.cssText = alt; G(`Finger.aktiv = __aktiv; document.documentElement.classList.remove('a-touch-aktiv')`); }
};
test('Touch: keine Tastenhinweise, Textfelder 44 hoch und ab 16 px Schrift, Texte sagen „Tipp“', () => mitFinger(667, 375, () => {
  ok(G(`![...document.querySelectorAll('kbd')].some(k => k.getClientRects().length)`), 'Tastenkappe zu sehen');
  const f = G(`(() => { const i = document.querySelector('.invite'), alt = i.dataset.view, m = id => { const e = document.getElementById(id); return [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).fontSize)]; };
    i.dataset.view = 'wait'; const link = m('link'); i.dataset.view = 'start'; const code = m('codeIn'); i.dataset.view = alt; return { link, code }; })()`);
  for (const k in f) ok(f[k][0] >= 44 && f[k][1] >= 16, k + ': ' + f[k]);
  eq(G(`tippWort()`), 'Tipp');
}));
test('Touch: mit Maus und Tastatur bleibt es beim „Klick“ und den Tastenhinweisen', () => {
  const alt = G(`window.__a = Finger.aktiv; Finger.aktiv = () => false; document.documentElement.classList.remove('a-touch-aktiv'); tippWort()`);
  try { eq(alt, 'Klick'); ok(G(`document.querySelector('.plan-tasten').getClientRects().length > 0`)); } finally { G(`Finger.aktiv = __a`); }
});
test('Touch: Einstellungen am Handy quer, Fertig bleibt beim Scrollen stehen', () => mitFinger(667, 375, () => {
  G(`einstAuf(); document.getAnimations().forEach(a => a.effect.getTiming().iterations === Infinity || a.finish())`);
  try {
    const s = `einst.querySelector('.a-sheet')`;
    ok(G(`${s}.getBoundingClientRect().bottom`) <= 375, 'Sheet ragt heraus');
    G(`${s}.scrollTop = 9999`); ok(G(`${s}.scrollTop`) > 50, 'Sheet scrollt nicht');
    ok(G(`(() => { const r = $('einstFertig').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && e.id === 'einstFertig'; })()`), 'Fertig nicht zu treffen');
  } finally { G(`einstZu()`); }
}));
test('Profil: Name getippt, dann gleich eine Farbe: der Farbknopf bleibt derselbe und die Farbe kommt an', () => {
  const p = G(`localStorage.getItem('spiele-profil')`);
  try {
    G(`localStorage.removeItem('spiele-profil'); renderProfil()`);
    G(`(() => { const i = $('schildName'), b = document.querySelector('.schild [data-farbe="gruen"]'); i.value = 'Testi'; i.dispatchEvent(new Event('change')); b.click(); })()`);
    eq(G(`[Profil.laden().name, Profil.laden().farbe, document.querySelector('.schild [aria-checked="true"]').dataset.farbe]`), ['Testi', 'gruen', 'gruen']);
  } finally { G(p == null ? `localStorage.removeItem('spiele-profil'); renderProfil()` : `localStorage.setItem('spiele-profil', ${JSON.stringify(p)}); renderProfil()`); }
});
test('Hover nur mit Mauszeiger (bliebe auf dem Handy nach dem Tippen hängen)', () => {
  eq(G(`(() => { const raus = []; const geh = (regeln, an) => { for (const r of regeln) { if (r.media) geh(r.cssRules, an || /hover:\\s*hover/.test(r.media.mediaText)); else if (r.selectorText && r.selectorText.includes(':hover') && !an && !/transform:\\s*none/.test(r.cssText)) raus.push(r.selectorText); } };
    for (const sh of document.styleSheets) if (!sh.href) geh(sh.cssRules, false); return raus; })()`), []);
});

// ---------- Spielabend an einem Gerät ----------
const GERAET_KNOPF = t => G(`[...document.querySelectorAll('#geraet button')].find(b => b.textContent === '${t}').click()`);
const GERAET_NAMEN = l => G(`(() => { const f = [...document.querySelectorAll('#geraet input')]; ${JSON.stringify(l)}.forEach((n, i) => { f[i].value = n; f[i].dispatchEvent(new Event('input')); }); document.querySelector('#geraet form').requestSubmit(); })()`);
const GERAET_STAND = () => G(`[...document.querySelectorAll('#geraet .rang li')].map(li => li.querySelector('.nm').textContent + ' ' + li.querySelector('.pkt').textContent)`);
test('Geräte-Abend: starten, Namen Pflicht und verschieden', () => {
  G(`lobby = null; Profil.geraetEnde(); Profil.speichern({ name: 'Robin', farbe: 'gruen' }); renderProfil()`);
  eq(G(`Profil.geraetPlaetze()`), null); eq(G(`Profil.geraetErgebnis('formklau', [0])`), null, 'zählt ohne Abend');
  GERAET_KNOPF('Starten');
  eq(G(`[...document.querySelectorAll('#geraet input')].map(i => i.value)`), ['Robin', '']);
  GERAET_NAMEN(['Robin', '  ']); ok(G(`document.querySelector('#geraet .fehler').textContent.includes('Namen')`)); eq(G(`Profil.geraetLaden()`), null);
  GERAET_NAMEN(['Robin', 'robin']); ok(G(`document.querySelector('#geraet .fehler').textContent.includes('gleich')`)); eq(G(`Profil.geraetLaden()`), null);
  GERAET_NAMEN(['Robin', 'Anna']);
  eq(GERAET_STAND(), ['Robin 0', 'Anna 0']);
  eq(G(`Profil.geraetPlaetze().map(x => x.name)`), ['Robin', 'Anna']); eq(G(`Profil.geraetPlaetze()[0].farbe`), 'gruen');
  eq(G(`document.querySelectorAll('#geraet select').length`), 0, 'zu zweit gibt es nichts zu wählen');
});
test('Geräte-Abend: Siege zählen, Unentschieden gibt keinen Punkt, Stand kurz eingeblendet', () => {
  G(`Profil.geraetErgebnis('rikoschett', [1]); Profil.geraetErgebnis('groessen', [], 'Unentschieden'); renderGeraet()`);
  eq(GERAET_STAND(), ['Anna 1', 'Robin 0']);
  ok(G(PARTIE('geraet', 'Größen schätzen', 'Unentschieden'))); ok(G(PARTIE('geraet', 'Rikoschett', 'Anna')));
  eq(G(`$('abendMeldung').textContent`), 'Spielabend: Anna 1 · Robin 0'); eq(G(`getComputedStyle($('abendMeldung')).pointerEvents`), 'none');
  G(`$('abendMeldung').hidden = true`);
});
test('Geräte-Abend: Person dazu behält den Stand, Plätze wählen und tauschen', () => {
  GERAET_KNOPF('Leute ändern'); GERAET_KNOPF('Person dazu'); GERAET_NAMEN(['Robin', 'Anna', 'Max']);
  eq(GERAET_STAND(), ['Anna 1', 'Robin 0', 'Max 0']);
  eq(G(`new Set(Profil.geraetLaden().leute.map(x => x.farbe)).size`), 3);
  const waehle = (p, n) => G(`(() => { const w = document.querySelectorAll('#geraet select')[${p}]; w.value = [...w.options].find(o => o.text === '${n}').value; w.dispatchEvent(new Event('change')); })()`);
  waehle(0, 'Max'); eq(G(`Profil.geraetPlaetze().map(x => x.name)`), ['Max', 'Anna']);
  waehle(0, 'Anna'); eq(G(`Profil.geraetPlaetze().map(x => x.name)`), ['Anna', 'Max'], 'tauschen');
  G(`Profil.geraetErgebnis('formklau', [1]); renderGeraet()`); eq(GERAET_STAND(), ['Anna 1', 'Max 1', 'Robin 0']);
});
test('Geräte-Abend: nach 12 Stunden Pause zählt nichts, bis jemand weiterspielt', () => {
  G(`(() => { const a = JSON.parse(localStorage.getItem('spiele-abend-geraet')); a.zuletzt -= 13 * 3600e3; localStorage.setItem('spiele-abend-geraet', JSON.stringify(a)); renderGeraet(); })()`);
  eq(G(`Profil.geraetPlaetze()`), null); eq(G(`Profil.geraetErgebnis('formklau', [0])`), null); eq(GERAET_STAND(), ['Anna 1', 'Max 1', 'Robin 0']);
  GERAET_KNOPF('Weiterspielen'); ok(G(`Profil.geraetPlaetze() !== null`));
});
test('Geräte-Abend: Siegerehrung, geteilter Sieg, Escape beendet nichts, danach wieder leer', () => {
  GERAET_KNOPF('Abend beenden');
  eq(G(`$('ehrungTitel').textContent`), 'Anna und Max teilen sich den Abend'); eq(G(`document.querySelector('#ehrung .a-sub').textContent`), 'Je 1 Sieg in 3 Partien.');
  eq(G(`[...document.querySelectorAll('#ehrung .stufe')].map(e => e.firstChild.data)`), ['1', '1']); eq(G(`document.querySelector('#ehrung .rang .nm').textContent`), 'Robin');
  G(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  ok(G(`$('ehrung').hidden && !!Profil.geraetLaden()`), 'Escape hat den Abend beendet');
  GERAET_KNOPF('Abend beenden'); EHRUNG_KNOPF('Abend beenden');
  eq(G(`Profil.geraetLaden()`), null); ok(G(`$('geraet').textContent.includes('Starten')`));
  eq(G(`ehrungText([{name:'A',punkte:0}], 2)`), ['Kein Sieger heute Abend', '2 Partien gespielt, niemand hat einen Sieg.']);
});
test('Geräte-Abend: kaputter Speicher wird ignoriert', () => {
  for (const v of ['{kaputt', '[]', '{"leute":[{}]}', '{"leute":"x"}']) { G(`localStorage.setItem('spiele-abend-geraet', ${JSON.stringify(v)})`); eq(G(`Profil.geraetLaden()`), null, v); }
  G(`Profil.geraetEnde(); renderGeraet()`);
});
test('Lobby: Siegerehrung geht an die Freunde, danach beginnt ein neuer Abend; in der Lobby kein Geräte-Abend', () => {
  G(`window.__m = []; abend = abendNeu('ABCDE'); abend.reihenfolge = ['aaaaaaaaaaaa', 'bbbbbbbbbbbb']; abend.leute = { aaaaaaaaaaaa: { name: 'Robin', farbe: 'blau' }, bbbbbbbbbbbb: { name: 'Max', farbe: 'rot' } };
     abend.punkte = { bbbbbbbbbbbb: 2 }; abend.liste = [{ spiel: 'rikoschett', text: 'Max' }, { spiel: 'formklau', text: 'Max' }];
     lobby = newLobby('host', 'ABCDE', null); lobby.connected = true; lobby.players = ['host', 'g1']; lobby.guests.set('g1', { send: m => window.__m.push(m), close() {} }); renderSeats()`);
  ok(G(`$('geraet').hidden`));
  G(`document.querySelector('#abend .abend-ende button').click()`);
  const m = G(`window.__m.find(x => x.t === 'ehrung')`); eq(m.partien, 2); eq(m.stand[0].name, 'Max');
  EHRUNG_KNOPF('Abend beenden');
  eq(G(`[abend.code, abend.liste.length, Object.keys(abend.punkte).length]`), ['ABCDE', 0, 0]); ok(G(`$('abend').hidden`));
  // beim Freund: ansehen, nichts beenden; Unsinn wird verworfen
  G(`lobby.connected = false; teardownLobby(); abend = null; lobby = newLobby('guest', 'ABCDE', null); lobby.connected = true; lobby.me = 'g1'; lobby.players = ['host', 'g1'];
     onLobbyData({ t: 'ehrung', stand: 'x', partien: 2 }); onLobbyData({ t: 'ehrung', stand: [{ name: 'Max', farbe: 'rot', punkte: 2 }], partien: 'viele' })`);
  ok(G(`$('ehrung').hidden`));
  G(`onLobbyData(${JSON.stringify(m)})`);
  eq(G(`$('ehrungTitel').textContent`), 'Max gewinnt den Abend'); eq(G(`[...document.querySelectorAll('#ehrung button')].map(b => b.textContent)`), ['Fertig']);
  EHRUNG_KNOPF('Fertig'); G(`lobby.connected = false; teardownLobby(); leaveLobby(''); sessionStorage.removeItem('spiele-abend')`);
  ok(G(`!$('geraet').hidden`));
});
// ---------- Fehlersuche 2026-12-22 ----------
const ABEND_DA = `(() => { const a = abendNeu('ALTER'); a.reihenfolge = ['aaaaaaaaaaaa', 'bbbbbbbbbbbb']; a.leute = { aaaaaaaaaaaa: { name: 'Robin', farbe: 'blau' }, bbbbbbbbbbbb: { name: 'Max', farbe: 'rot' } }; a.punkte = { bbbbbbbbbbbb: 1 }; a.liste = [{ spiel: 'rikoschett', text: 'Max' }]; return a; })()`;
const ABEND_WEG = () => G(`if (lobby) lobby.connected = false; teardownLobby(); leaveLobby(''); abend = null; for (const k of ['spiele-abend', 'spiele-abend-gast', 'spiele-ergebnisse']) sessionStorage.removeItem(k); ehrungZu(); renderZettel()`);
test('Abend: Ergebnis zählt auch, wenn der Gastgeber nicht über „Zur Lobby“ zurückkommt', () => {
  try { G(`abend = ${ABEND_DA}; abend.liste = []; abend.punkte = {}; abendSpeichern(); abend = null; Profil.setzeLobbyspiel('ALTER'); Profil.ergebnis('ALTER', { spiel: 'formklau', sieger: ['bbbbbbbbbbbb'], text: 'Max' }); renderZettel()`);
    ok(G(`!$('zettel').hidden && $('zettel').textContent.includes('Max 1')`), G(`$('zettel').textContent`)); G(`renderZettel()`); ok(G(`$('zettel').textContent.includes('Max 1')`), 'doppelt gezählt'); } finally { ABEND_WEG(); }
});
test('Abend: neue Lobby löscht den gespeicherten Abend nicht, sondern führt ihn weiter', () => {
  try { G(`abend = ${ABEND_DA}; abendSpeichern(); abend = null; window.__p = window.Peer; window.Peer = function () { this.on = () => {}; this.destroy = () => {}; }; openLobby()`);
    eq(G(`[abend.liste.length, abend.code === lobby.code, JSON.parse(sessionStorage.getItem('spiele-abend')).punkte.bbbbbbbbbbbb]`), [1, true, 1]); } finally { G(`window.Peer = __p`); ABEND_WEG(); }
});
test('Abend: beendet während der Auslosung lost nicht noch einmal aus, der neue Abend gehört zum laufenden Spiel', () => {
  try { G(`abend = ${ABEND_DA}; abend.code = 'SPIEL'; window.__n = 0; window.__o = onAllVoted; onAllVoted = () => { __n++; }; lobby = newLobby('host', 'LOBBY', null); Object.assign(lobby, { connected: true, players: ['host', 'g1'], locked: true, going: true, votes: { host: 'rikoschett', g1: 'rikoschett' } }); lobby.guests.set('g1', { send() {}, close() {} }); abendEhren(false)`);
    EHRUNG_KNOPF('Abend beenden'); eq(G(`[__n, abend.code, abend.liste.length]`), [0, 'SPIEL', 0]); } finally { G(`onAllVoted = __o`); ABEND_WEG(); }
});
test('Abend beim Freund: Code des Spiels übernehmen, nach dem Ende des Abends kein alter Stand', () => {
  try { G(`window.__nav = navigateTo; navigateTo = () => {}; window.__sr = showResult; showResult = () => {}; lobby = newLobby('guest', 'LOBBY', null); Object.assign(lobby, { connected: true, me: 'g1', players: ['host', 'g1'], hostDm: true }); const s = { t: 'state', players: ['host', 'g1'], voted: [], locked: false, mine: null, dm: true, demo: false, leute: [], stimmen: {} };
       window.__s = s; onLobbyData({ ...s, abend: { stand: [{ name: 'Max', farbe: 'rot', punkte: 1 }], liste: [{ spiel: 'rikoschett', text: 'Max' }] } }); onLobbyData({ t: 'result', votes: ['rikoschett'], win: 'rikoschett', path: ['rikoschett'], code: 'NEU42', dm: true })`);
    eq(G(`JSON.parse(sessionStorage.getItem('spiele-abend-gast')).code`), 'NEU42'); G(`onLobbyData({ ...__s, abend: { stand: [{ name: 'Max', farbe: 'rot', punkte: 0 }], liste: [] } })`); eq(G(`sessionStorage.getItem('spiele-abend-gast')`), null);
  } finally { G(`navigateTo = __nav; showResult = __sr`); ABEND_WEG(); }
});
test('Einstellungen offen: Pfeiltasten und Buchstaben bedienen nicht die Seite dahinter', () => {
  try { G(`einstAuf(); window.__e = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }); document.activeElement.dispatchEvent(__e)`); eq(G(`[__e.defaultPrevented, !!document.activeElement.closest('#einstellungen')]`), [false, true]); } finally { G(`einstZu()`); }
});
test('Siegerehrung am Handy quer beginnt oben; gleich viele Siege, gleicher Platz', () => {
  const alt = [frame.style.width, frame.style.height];
  try { frame.style.width = '667px'; frame.style.height = '375px'; G(`ehrungZeigen([1, 2, 3, 4, 5, 6].map(i => ({ name: 'Person ' + i, farbe: 'blau', punkte: i < 3 ? 2 : 1 })), 9, () => {})`); eq(G(`$('ehrungBlatt').scrollTop`), 0); ok(G(`$('ehrungTitel').getBoundingClientRect().top`) >= 0);
    eq(G(`[...abendListen([{ name: 'A', farbe: 'blau', punkte: 2 }, { name: 'B', farbe: 'rot', punkte: 2 }, { name: 'C', farbe: 'gelb', punkte: 1 }], [])[0].querySelectorAll('.platz')].map(e => e.textContent)`), ['1', '1', '3']); } finally { G(`ehrungZu()`); frame.style.width = alt[0]; frame.style.height = alt[1]; }
});
// ---------- Bewegung: der Zustand gilt sofort, nur die Darstellung holt nach ----------
const LOBBY_DREI = () => G(`lobby = newLobby('host', 'BEWEG', null); Object.assign(lobby, { connected: true, players: ['host', 'g1', 'g2'], votes: {} });
  lobby.profile = { host: { id: 'aaaaaaaaaaaa', name: 'Robin', farbe: 'blau' }, g1: { id: 'bbbbbbbbbbbb', name: 'Max', farbe: 'rot' }, g2: { id: 'cccccccccccc', name: 'Lisa', farbe: 'gelb' } };
  for (const id of ['g1', 'g2']) lobby.guests.set(id, { send() {}, close() {} }); setLobbyView('vote'); hostUpdate()`);
test('Auslosung: läuft langsam aus, dauert aber genauso lange wie 250 ms je Schritt', () => {
  for (const n of [2, 7, 8, 10]) {
    const z = G(`losZeiten(${n})`), d = z.slice(1).map((t, i) => t - z[i]);
    eq([z.length, z[0], z[n]], [n + 1, 0, n * 250], 'Gesamtdauer');
    ok(d.every((x, i) => x >= 80 && (!i || x >= d[i - 1])), 'wird nicht langsamer: ' + d);
  }
});
test('Ring: die Wahl gilt sofort, höchstens ein gleitender Ring, er liegt über der neuen Karte', () => {
  G(`document.body.dataset.view = ''; waehle(sheets[0]); waehle(sheets[2]); waehle(sheets[3])`);
  eq(G(`[...document.querySelectorAll('.sheet.on')].map(gameOf)`), ['hakenschlag']);
  ok(G(`(() => { const r = [...document.querySelectorAll('.ring')]; return r.length === (still() ? 0 : 1) && r.every(x => x.parentNode === sheets[3].closest('li') && x.getAttribute('aria-hidden') === 'true'); })()`), 'Ring falsch');
  eq(G(`sheets[3].closest('li').querySelector('.ring') ? getComputedStyle(document.querySelector('.ring')).pointerEvents : 'none'`), 'none');
});
test('Lobby: gleicher Stand baut Chips, Stempel und Rangliste nicht neu, umstimmen nimmt den Stempel mit', () => {
  try {
    LOBBY_DREI(); G(`abend = ${ABEND_DA}; lobby.votes.g1 = 'groessen'; hostUpdate()`);
    const teile = `[...document.querySelectorAll('#seats .chip, a.sheet .stamp.open, #abend .rang li')]`;
    ok(G(`window.__vor = ${teile}; hostUpdate(); __vor.length === 7 && ${teile}.every((e, i) => e === __vor[i])`), 'neu gebaut: ' + G(`__vor.length`));
    G(`window.__s = document.querySelector('a.sheet.groessen .stamp.open'); lobby.votes.g1 = 'hakenschlag'; hostUpdate()`);
    eq(G(`[...document.querySelectorAll('a.sheet .stamp.open')].map(e => gameOf(e.closest('a')) + ' ' + e.textContent)`), ['hakenschlag Max']);
    ok(G(`document.querySelector('a.sheet.hakenschlag .stamp.open') === __s`), 'anderer Stempel');
  } finally { ABEND_WEG(); }
});
test('Lobby: wer geht, ist sofort weg; die ausblendende Kopie ist für niemanden bedienbar oder vorgelesen', () => {
  try {
    LOBBY_DREI(); G(`lobby.votes.g1 = 'groessen'; hostUpdate(); guestLeft('g1')`);
    eq(G(`[...document.querySelectorAll('#seats .chip .nm')].map(e => e.textContent)`), ['Robin (du)', 'Lisa']);
    eq(G(`document.querySelectorAll('a.sheet .stamp.open').length`), 0);
    ok(G(`[...document.querySelectorAll('.geist')].every(e => e.inert && e.getAttribute('aria-hidden') === 'true' && e.parentNode === document.body)`));
  } finally { ABEND_WEG(); }
});
test('Geräte-Abend: Person entfernen behält Namen und Reihenfolge, die Nummer der Zeile wird nicht gespeichert', () => {
  try {
    G(`Profil.geraetEnde(); lobby = null; renderGeraet()`); GERAET_KNOPF('Starten'); GERAET_KNOPF('Person dazu');
    G(`['Robin', 'Anna', 'Max'].forEach((n, i) => { const f = document.querySelectorAll('#geraet input')[i]; f.value = n; f.dispatchEvent(new Event('input')); }); document.querySelectorAll('#geraet .weg')[1].click()`);
    eq(G(`[...document.querySelectorAll('#geraet input')].map(i => i.value)`), ['Robin', 'Max']);
    G(`document.querySelector('#geraet form').requestSubmit()`); eq(GERAET_STAND(), ['Robin 0', 'Max 0']);
    ok(!G(`localStorage.getItem('spiele-abend-geraet')`).includes('zeile'));
  } finally { G(`geraetForm = null; Profil.geraetEnde(); renderGeraet()`); }
});
test('Auslosung: die Maus zieht den Ring nicht auf eine andere Karte', () => {
  try {
    G(`ringWechsel(document.querySelector('a.sheet.groessen'), () => gewinnerZeigen(document.querySelector('a.sheet.groessen'))); document.querySelectorAll('.desk .ring').forEach(ringWeg); document.body.dataset.view = 'result'; waehle(document.querySelector('a.sheet.hakenschlag'))`);
    eq(G(`document.querySelectorAll('.desk .ring').length`), 0); ok(G(`document.querySelector('a.sheet.groessen').matches('.winner') && document.querySelector('a.sheet.hakenschlag').matches('.on')`));
  } finally { G(`document.body.dataset.view = ''; gewinnerZeigen(null)`); }
});
test('Siegerehrung: Stufen fahren nacheinander hoch, der Erste zuletzt', () => {
  try {
    G(`ehrungZeigen([{ name: 'A', farbe: 'blau', punkte: 3 }, { name: 'B', farbe: 'rot', punkte: 2 }, { name: 'C', farbe: 'gelb', punkte: 1 }], 6, null)`);
    const d = G(`[...document.querySelectorAll('#ehrung .podest > div')].map(e => [e.querySelector('.stufe').firstChild.data, parseFloat(e.style.getPropertyValue('--d'))]).sort((a, b) => a[0] - b[0]).map(x => x[1])`);
    ok(d.length === 3 && d[0] > d[1] && d[1] > d[2] && d[0] + .7 <= 2, 'Reihenfolge: ' + d);
  } finally { G(`ehrungZu()`); }
});
