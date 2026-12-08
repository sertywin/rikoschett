// Tests für die Kurvenkratzer-Seite (kurvenkratzer.html?demo)
// Aufruf: node tests/einheit.mjs "http://localhost:8766/tests/seite.html?t=kurvenkratzer"

const taste = k => G(`dispatchEvent(new KeyboardEvent('keydown', { key: '${k}' }))`);
const kreise = () => G(`document.querySelectorAll('#feld circle.ziel-kreis').length`);

test('Speicher leeren', () => { speicherLeeren(); G(`TEMPO = 0`); });

test('Allein: Karopapier, Bande, Ziellinie, drei Autos', () => {
  G(`starte({ bots: 2, staerke: 'einfach', strecke: 'oval', seed: 1 })`);
  ok(G(`document.getElementById('start').hidden && !document.getElementById('rennen').hidden`));
  eq(G(`document.querySelectorAll('#feld path.bande').length`), 2);
  ok(G(`!!document.querySelector('#feld line.ziel')`));
  eq(G(`document.querySelectorAll('#feld circle.auto').length`), 3);
  eq(G(`T.plaetze.map(p => p.name)`), ['Du', 'Bot 1', 'Bot 2']);
});

test('Neun Kreise nur für das eigene Auto, Klick fährt', () => {
  G(`starte({ bots: 1, staerke: 'einfach', strecke: 'oval', seed: 2 })`);
  eq(kreise(), 9);
  const spur = G(`T.s.autos[0].spur.length`);
  G(`document.querySelector('#feld circle.ziel-kreis[data-d="1,0"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
  eq(G(`T.s.zug`), 1);
  eq(G(`T.s.autos[0].spur.length`), spur + 1);
  eq(G(`T.s.autos[0].v`), [1, 0]);
});

test('Tasten: S zweimal rollt weiter, D markiert und Enter bestätigt', () => {
  G(`starte({ bots: 1, staerke: 'einfach', strecke: 'oval', seed: 3 })`);
  taste('s');
  eq(G(`T.s.zug`), 0, 'erster Druck markiert nur');
  ok(G(`!!document.querySelector('#feld path.vorschau')`), 'Vorschau sichtbar');
  taste('s');
  eq(G(`T.s.zug`), 1);
  taste('d'); taste('Enter');
  eq(G(`T.s.zug`), 2);
  eq(G(`T.s.autos[0].v`), [1, 0]);
  taste('6'); taste('6');
  eq(G(`T.s.autos[0].v`), [2, 0], 'Nummernblock 6 = rechts');
});

test('Krach wird angezeigt, danach geht es ohne Wahl weiter', () => {
  G(`starte({ bots: 1, staerke: 'einfach', strecke: 'oval', seed: 4 })`);
  G(`(() => { const z = K.neuesRennen({ strecke: 'oval', spieler: [{ name: 'Du' }, { name: 'Bot 1', bot: 'einfach' }], seed: 4 });
     Object.assign(z.autos[0], { p: [55, 20], v: [3, 0], spur: [[55, 20]] }); ladeZustand(z); })()`);
  G(`waehle(0, [0, 0])`);
  ok(G(`!!document.querySelector('#feld .krach')`), 'Krach-Markierung');
  eq(G(`T.s.zug`), 2, 'der Zug zum Aussetzen läuft von allein');
  eq(kreise(), 9, 'danach wieder dran');
});

test('Ganzes Rennen allein bis zum Ende, Noch mal startet neu', () => {
  G(`starte({ bots: 2, staerke: 'schwer', strecke: 'oval', seed: 5 })`);
  G(`for (let n = 0; n < 200 && !T.vorbei; n++) waehle(0, K.BOTS.schwer.waehle(K.sicht(T.z), 0))`);
  ok(G(`T.vorbei`), 'Rennen vorbei');
  ok(G(`!document.getElementById('ende').hidden`));
  ok(G(`!document.getElementById('endeTitel').textContent.includes('!')`), 'Ansage ohne Ausrufezeichen');
  eq(G(`document.getElementById('again').firstChild.textContent.trim()`), 'Noch mal');
  eq(G(`document.querySelectorAll('#endeListe li').length`), 3);
  G(`document.getElementById('again').click()`);
  eq(G(`T.vorbei`), false);
  eq(G(`T.s.zug`), 0);
});

test('Während der Animation keine Kreise', () => {
  G(`TEMPO = 1; starte({ bots: 1, staerke: 'einfach', strecke: 'oval', seed: 6 }); waehle(0, [1, 0])`);
  ok(G(`T.busy`), 'Animation läuft');
  eq(kreise(), 0);
  G(`waehle(0, [1, 0])`);
  eq(G(`T.s.zug`), 1, 'Wahl während der Animation verworfen');
  G(`TEMPO = 0`);
});

test('Startseite: Menükarte mit „‹ Alle Spiele“, Strecken als Kästen, Leertaste startet', () => {
  G(`T = null; zeigeStart()`);
  ok(G(`!!document.querySelector('#start a.home[href="spiele.html"]')`));
  eq(G(`document.querySelectorAll('#start input[name=strecke]').length`), 6, 'fünf Strecken und Zufall');
  G(`document.querySelector('#start input[name=strecke][value=engstelle]').click()`);
  taste(' ');
  ok(G(`!!T && T.s.strecke === 'engstelle'`));
});

test('Profilfarbe für „Du“ in der Demo', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({ id: 'aaaaaaaaaaaa', name: 'Robin', farbe: 'orange' }))`);
  G(`starte({ bots: 1, strecke: 'oval', seed: 7 })`);
  eq(G(`T.plaetze[0].name`), 'Du');
  eq(G(`T.plaetze[0].farbe`), 'orange');
  G(`localStorage.removeItem('spiele-profil')`);
});

test('aufräumen', () => { G(`T = null`); speicherLeeren(); });
