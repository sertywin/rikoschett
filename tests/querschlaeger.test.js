// Tests für die Querschläger-Seite (querschlaeger.html?demo)
// Aufruf: node tests/einheit.mjs "http://localhost:8766/tests/seite.html?t=querschlaeger"

// Sabotage-Tisch: Du (10,7,2 = 19), Bot 1 (K,D = 20), Bot 2 (10,7 = 17); Bots schießen nie
function sabotageTisch() {
  G(`starte({ modus: 'allein', bots: 2, staerke: 'einfach', seed: 3 })`);
  G(`(() => {
    const z = Q.neuesSpiel({ spieler: [{ name: 'Du' }, { name: 'Bot 1', bot: 'nie' }, { name: 'Bot 2', bot: 'nie' }], seed: 3 });
    const k = (...r) => r.map(x => ({ r: x, f: 0 }));
    z.runde = 1; z.phase = 'sabotage'; z.dealer.hand = k(9, 8);
    [[10, 7, 2], [13, 12], [10, 7]].forEach((h, i) => { z.spieler[i].hand = k(...h); z.spieler[i].status = 'steht'; z.spieler[i].einsatz = 10; z.spieler[i].chips = 90; });
    T.plaetze[1].bot = T.plaetze[2].bot = 'nie';
    ladeZustand(z);
  })()`);
}

test('Speicher leeren', () => { speicherLeeren(); G(`TEMPO = 0`); });

test('Allein: Block mit Dealer und drei Plätzen', () => {
  G(`starte({ modus: 'allein', bots: 2, staerke: 'einfach', seed: 1 })`);
  eq(G(`document.querySelectorAll('#block .zeile').length`), 4);
  eq(G(`document.querySelector('.zeile.ich .name').textContent.trim()`), 'Du');
  eq(G(`T.plaetze.map(p => p.name)`), ['Du', 'Bot 1', 'Bot 2']);
  G(`waehle(0, 10)`);
  if (!G(`T.vorbei`) && G(`T.s.phase`) !== 'einsatz') ok(G(`!!document.querySelector('.zeile.dealer .k.zu')`), 'verdeckte Dealerkarte nach dem Austeilen');
  ok(G(`document.getElementById('start').hidden`), 'Startbildschirm weg');
});

test('Setzen: Knopf 20 und Setzen ergeben Einsatz 20', () => {
  G(`starte({ modus: 'allein', bots: 1, seed: 2 })`);
  eq(G(`document.querySelectorAll('.zeile.ich [data-einsatz]').length`), 5);
  G(`document.querySelector('.zeile.ich [data-einsatz="20"]').click(); document.querySelector('.zeile.ich .setzen').click()`);
  eq(G(`T.s.spieler[0].einsatz`), 20);
  ok(G(`['ziehen', 'sabotage', 'einsatz'].includes(T.s.phase)`));
});

test('Ziehen: Karte gibt eine Karte, Stehen beendet', () => {
  G(`starte({ modus: 'allein', bots: 1, staerke: 'einfach', seed: 11 })`);
  G(`waehle(0, 10)`);
  if (G(`T.s.phase`) !== 'ziehen' || G(`T.s.spieler[0].status`) !== 'aktiv') return; // Blackjack o. ä.: Fall passt bei diesem Startwert nicht
  const n = G(`T.s.spieler[0].hand.length`);
  G(`document.querySelector('.zeile.ich .karte').click()`);
  eq(G(`T.s.spieler[0].hand.length`), n + 1);
  if (G(`T.s.spieler[0].status`) === 'aktiv') {
    G(`document.querySelector('.zeile.ich .stehen').click()`);
    ok(G(`T.s.spieler[0].status`) === 'steht');
  }
});

test('Sabotage: Zielknöpfe nach trifft(), Gefahr-Hinweis, Treffer streicht durch', () => {
  sabotageTisch();
  ok(G(`document.querySelector('.zeile[data-platz="1"] .ziel').textContent.includes('trifft')`));
  ok(G(`document.querySelector('.zeile[data-platz="2"] .ziel').textContent.includes('daneben')`));
  ok(G(`!!document.querySelector('.zeile[data-platz="1"] .gefahr')`), 'Bot 1 hätte eine 10 für dich');
  ok(G(`!!document.querySelector('.zeile.ich .k.waffe')`), 'Munition markiert');
  G(`waehle(0, 1)`);
  ok(G(`document.querySelector('.zeile[data-platz="1"]').classList.contains('getroffen')`));
});

test('Umentscheiden: die letzte Wahl zählt, danach wird nichts mehr angenommen', () => {
  sabotageTisch();
  G(`document.querySelector('.zeile[data-platz="1"] .ziel').click(); document.querySelector('.zeile[data-platz="2"] .ziel').click()`);
  ok(G(`document.querySelector('.zeile[data-platz="2"] .ziel').classList.contains('gewaehlt')`));
  ok(G(`!document.querySelector('.zeile[data-platz="1"] .ziel').classList.contains('gewaehlt')`));
  G(`document.querySelector('.zeile.ich .schiessen').click()`);
  eq(G(`T.s.spieler[2].hand.length`), 3, 'Karte landet bei Platz 2');
  const vorher = G(`T.s.spieler[1].hand.length`);
  G(`waehle(0, 1)`);
  eq(G(`T.s.spieler[1].hand.length`), vorher, 'nach dem Auflösen keine Wahl mehr');
});

test('Ganze Partie allein bis zum Ende, Nochmal startet neu', () => {
  G(`starte({ modus: 'allein', bots: 3, staerke: 'schwer', seed: 4 })`);
  G(`for (let n = 0; n < 500 && !T.vorbei; n++) { const p = T.s.phase;
       waehle(0, p === 'einsatz' ? 10 : p === 'ziehen' ? Q.wert(T.s.spieler[0].hand).summe < 15 : null); }`);
  ok(G(`T.vorbei`), 'Partie vorbei');
  ok(G(`!document.getElementById('ende').hidden`), 'Ende sichtbar');
  ok(G(`document.querySelectorAll('#ende .sieger').length >= 1`), 'Sieger markiert');
  G(`document.getElementById('again').click()`);
  eq(G(`T.s.runde`), 0, 'neue Partie, noch nicht gesetzt');
  eq(G(`T.s.phase`), 'einsatz');
  eq(G(`T.vorbei`), false);
  ok(G(`document.getElementById('ende').hidden`));
});

test('Kopfzeile zeigt in der Einsatzphase die kommende Runde', () => {
  G(`starte({ modus: 'allein', bots: 1, seed: 6 })`);
  ok(G(`document.querySelector('#block .kopf').textContent.includes('Runde 1/10')`));
  G(`(() => { const z = Q.neuesSpiel({ spieler: [{ name: 'Du' }, { name: 'Bot 1', bot: 'einfach' }], seed: 6 }); z.runde = 3; ladeZustand(z); })()`);
  ok(G(`document.querySelector('#block .kopf').textContent.includes('Runde 4/10')`));
});

const taste = k => G(`dispatchEvent(new KeyboardEvent('keydown', { key: '${k}' }))`);
// Sabotage an einem Gerät: Spieler 1 (10,7,2), Spieler 2 (K,D), Bot 1 (10,7, schießt nie)
function geraetSabotage() {
  G(`starte({ modus: 'geraet', menschen: 2, bots: 1, staerke: 'einfach', seed: 8 })`);
  G(`(() => {
    const z = Q.neuesSpiel({ spieler: [{ name: 'S1' }, { name: 'S2' }, { name: 'Bot 1', bot: 'nie' }], seed: 8 });
    const k = (...r) => r.map(x => ({ r: x, f: 0 }));
    z.runde = 1; z.phase = 'sabotage'; z.dealer.hand = k(9, 8);
    [[10, 7, 2], [13, 12], [10, 7]].forEach((h, i) => { z.spieler[i].hand = k(...h); z.spieler[i].status = 'steht'; z.spieler[i].einsatz = 10; z.spieler[i].chips = 90; });
    T.plaetze[2].bot = 'nie';
    ladeZustand(z);
  })()`);
}

test('An einem Gerät: jede Menschen-Zeile hat eigene Knöpfe', () => {
  speicherLeeren(); G(`TEMPO = 0`);
  G(`starte({ modus: 'geraet', menschen: 3, bots: 0, seed: 5 })`);
  eq(G(`document.querySelectorAll('#block .zeile .setzen').length`), 3);
  eq(G(`T.ich`), null);
  eq(G(`T.plaetze.map(p => p.name)`), ['Spieler 1', 'Spieler 2', 'Spieler 3']);
});

test('Weitergeben vor der Sabotage, nichts vom Vorigen sichtbar', () => {
  geraetSabotage();
  ok(G(`!document.getElementById('uebergabe').hidden`), 'Übergabe sichtbar');
  ok(G(`document.getElementById('uebergabe').textContent.includes('Spieler 1')`));
  eq(G(`document.querySelectorAll('#block .ziel').length`), 0, 'keine Zielknöpfe unter der Abdeckung');
  G(`bereit()`);
  ok(G(`document.getElementById('uebergabe').hidden`));
  ok(G(`document.querySelectorAll('#block .ziel').length > 0`));
  ok(G(`[...document.querySelectorAll('#block .ziel')].every(b => b.dataset.p === '0')`), 'nur Spieler 1 zielt');
  G(`waehle(0, 1)`);
  ok(G(`!document.getElementById('uebergabe').hidden`), 'wieder abgedeckt');
  ok(G(`document.getElementById('uebergabe').textContent.includes('Spieler 2')`));
  eq(G(`document.querySelectorAll('#block .ziel.gewaehlt').length`), 0);
  ok(G(`!document.getElementById('block').textContent.includes('schießen')`), 'keine Wahl des Vorigen zu sehen');
  G(`waehle(1, 0)`);
  eq(G(`T.s.phase === 'sabotage'`), true, 'ohne bereit() nimmt die Seite keine Wahl an');
  G(`bereit(); waehle(1, null)`);
  ok(G(`T.s.phase !== 'sabotage'`), 'Sabotage aufgelöst');
});

test('Namen: Profil auf Platz 1, dann Spieler 2; allein Du in Profilfarbe', () => {
  G(`localStorage.setItem('spiele-profil', JSON.stringify({ id: 'aaaaaaaaaaaa', name: 'Robin', farbe: 'orange' }))`);
  G(`starte({ modus: 'geraet', menschen: 2, bots: 0, seed: 9 })`);
  eq(G(`T.plaetze.map(p => p.name)`), ['Robin', 'Spieler 2']);
  const th = G(`document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'`);
  eq(G(`getComputedStyle(document.querySelector('.zeile[data-platz="0"]')).getPropertyValue('--c').trim()`), G(`PF_TOENE['${th}'].orange`));
  // mit Profilfarbe die Figur vor dem Namen statt des Punkts (Orange: Sonne), der Dealer behält seinen Punkt
  eq(G(`document.querySelector('.zeile[data-platz="0"] .name svg.a-figur').getAttribute('aria-label')`), 'Sonne');
  eq(G(`getComputedStyle(document.querySelector('.zeile[data-platz="0"] .name'), '::before').content`), 'none');
  eq(G(`document.querySelectorAll('.zeile.dealer svg.a-figur').length`), 0);
  ok(G(`getComputedStyle(document.querySelector('.zeile.dealer .name'), '::before').content !== 'none'`), 'Dealer ohne Punkt');
  G(`starte({ modus: 'allein', bots: 1, seed: 9 })`);
  eq(G(`T.plaetze[0].name`), 'Du');
  eq(G(`getComputedStyle(document.querySelector('.zeile.ich')).getPropertyValue('--c').trim()`), G(`PF_TOENE['${th}'].orange`));
  G(`localStorage.removeItem('spiele-profil')`);
  G(`starte({ modus: 'geraet', menschen: 2, bots: 0, seed: 9 })`);
  eq(G(`T.plaetze.map(p => p.name)`), ['Spieler 1', 'Spieler 2']);
  eq(G(`document.querySelectorAll('#block svg.a-figur').length`), 0, 'ohne Profil bleiben die Punkte');
});

test('Partie endet, wenn kein Mensch mehr Chips hat', () => {
  G(`starte({ modus: 'allein', bots: 2, seed: 10 })`);
  G(`(() => {
    const z = Q.neuesSpiel({ spieler: [{ name: 'Du' }, { name: 'Bot 1', bot: 'einfach' }, { name: 'Bot 2', bot: 'einfach' }], seed: 10 });
    const k = (...r) => r.map(x => ({ r: x, f: 0 }));
    z.runde = 4; z.phase = 'abrechnen'; z.dealer.hand = k(10, 8);
    [[10, 10, 5], [10, 9], [10, 7]].forEach((h, i) => { z.spieler[i].hand = k(...h); z.spieler[i].einsatz = 10; });
    z.spieler[0].status = 'bust'; z.spieler[0].chips = 0;
    z.spieler[1].status = 'steht'; z.spieler[1].chips = 120;
    z.spieler[2].status = 'steht'; z.spieler[2].chips = 60;
    ladeZustand(z);
  })()`);
  G(`aufloesen()`);
  ok(G(`T.vorbei`), 'vorbei');
  ok(G(`!document.getElementById('ende').hidden`));
  eq(G(`T.s.runde`), 4, 'endet sofort, die Bots spielen nicht weiter');
  eq(G(`Q.sieger(T.s)`), [1], 'ein Bot gewinnt');
});

test('Tastatur: 3 und Enter setzen 15, S steht, 1 und P in der Sabotage', () => {
  G(`starte({ modus: 'allein', bots: 1, staerke: 'einfach', seed: 12 })`);
  taste('3');
  ok(G(`document.querySelector('.zeile.ich [data-einsatz="15"]').classList.contains('an')`));
  taste('Enter');
  eq(G(`T.s.spieler[0].einsatz || T.letzteEinsaetze[0]`), 15);
  if (G(`T.s.phase`) === 'ziehen' && G(`T.s.spieler[0].status`) === 'aktiv') { taste('s'); eq(G(`T.s.spieler[0].status`), 'steht'); }
  sabotageTisch();
  taste('1');
  eq(G(`T.auswahl.ziel`), 1);
  taste('p');
  ok(G(`T.s.phase !== 'sabotage'`), 'gepasst und aufgelöst');
  eq(G(`T.s.spieler[1].hand.length`), 2, 'nicht geschossen');
});

test('Gast: bösartiger Zustand vom Gastgeber kommt nicht als HTML auf die Seite', () => {
  G(`T = null; zustandAnnehmen({ t: 'zustand', platz: 1, schritt: 1, busy: false, vorbei: false, rest: null, markiert: {}, geflogen: {}, getroffen: [], dealerZeigen: null, chipsVorher: [],
    plaetze: [{ name: 'A', farbe: null, art: 'du' }, { name: 'B', farbe: null, art: 'gast' }], gewaehlt: [false, false],
    s: { runde: 1, phase: 'einsatz', regeln: { runden: '<img id=boese1 src=x>' }, dealer: { hand: [], offen: false },
         spieler: [{ name: 'A', chips: '<img id=boese2 src=x>', einsatz: 0, hand: [{ r: '<img id=boese3 src=x>', f: 0 }], status: 'steht' },
                   { name: 'B', chips: 50, einsatz: 0, hand: [], status: 'steht' }] } })`);
  ok(G(`!document.getElementById('boese1') && !document.getElementById('boese2') && !document.getElementById('boese3')`), 'kein eingeschleustes Element');
  G(`T = null; zeigeStart('allein')`);
});

test('Gastgeber: „lobby“ von einer Verbindung ohne Platz wird ignoriert', () => {
  G(`net = { role: 'host', guests: new Map(), connected: true, started: true, code: 'ABCDE' }; onHostData({}, { t: 'lobby' })`);
  ok(G(`!net.toLobby`), 'keine Lobby-Weiterleitung');
  G(`net = null`);
});

test('Gastgeber aus der Lobby: belegter Code führt nicht zu einem neuen Code', () => {
  G(`window.__peer = window.Peer; window.Peer = function () { this.on = (ev, f) => { if (ev === 'error') this.fehler = f; }; this.destroy = () => {}; };
     hostOnline('ABCDE', 2, true); net.peer.fehler({ type: 'unavailable-id' })`);
  ok(G(`!net || net.code === 'ABCDE'`), 'kein stiller Wechsel auf einen anderen Code');
  ok(G(`document.getElementById('netStatus').textContent.includes('ABCDE')`), 'Hinweis nennt den Code');
  G(`window.Peer = window.__peer; net = null; zeigeStart('allein')`);
});

// Gastgeber online ohne Netz: Platz 0 = du, Platz 1 = Gast, Platz 2 = Bot
function hostTisch() {
  G(`net = { role: 'host', guests: new Map(), started: true, connected: true, code: 'ABCDE', again: new Set(), lobby: false };
     tischAufbauen([{ name: 'A', art: 'du', farbe: null, bot: null, id: null }, { name: 'B', art: 'gast', farbe: null, bot: null, id: null },
                    { name: 'Bot 1', art: 'bot', farbe: null, bot: 'nie', id: null }], 'online', 0, { modus: 'online' }, 21)`);
}
test('Während der Animation keine Knöpfe, und der Gastgeber nimmt dann keine Wahl an', () => {
  G(`TEMPO = 1`);
  G(`starte({ modus: 'allein', bots: 1, staerke: 'einfach', seed: 31 }); waehle(0, 10)`);
  ok(G(`T.busy`), 'nach dem Setzen läuft die Animation');
  eq(G(`document.querySelectorAll('#block .karte, #block .setzen, #block .ziel').length`), 0, 'keine Knöpfe während der Animation');
  G(`TEMPO = 0`);
  hostTisch();
  G(`T.busy = true; onHostData({ slot: 1 }, { t: 'wahl', runde: T.z.runde, phase: T.z.phase, schritt: T.schritt, wert: 10 })`);
  ok(G(`!T.gewaehlt[1]`), 'Wahl während der Animation verworfen');
  G(`T.busy = false; fristLoeschen(); net = null`);
});

test('Ein Gast, der zielt, löscht die Zielauswahl des Gastgebers nicht', () => {
  hostTisch();
  G(`(() => { const z = T.z, k = (...r) => r.map(x => ({ r: x, f: 0 }));
     z.runde = 1; z.phase = 'sabotage'; z.dealer.hand = k(9, 8);
     [[10, 7, 2], [13, 12], [10, 7]].forEach((h, i) => { z.spieler[i].hand = k(...h); z.spieler[i].status = 'steht'; z.spieler[i].einsatz = 10; z.spieler[i].chips = 90; });
     ladeZustand(z); })()`);
  G(`T.auswahl.ziel = 2; onHostData({ slot: 1 }, { t: 'wahl', runde: T.z.runde, phase: 'sabotage', schritt: T.schritt, wert: null })`);
  ok(G(`T.gewaehlt[1]`), 'Gast hat gewählt');
  eq(G(`T.auswahl.ziel`), 2, 'Auswahl des Gastgebers bleibt');
  G(`fristLoeschen(); net = null`);
});

test('Lobby mit drei: „Jetzt starten“, sobald zwei da sind', () => {
  G(`net = { role: 'host', lobby: true, n: 3, guests: new Map([[1, {}]]), started: false }; hostWaiting()`);
  ok(G(`!document.getElementById('btnGoNow').hidden`));
  G(`net = { role: 'host', lobby: true, n: 2, guests: new Map(), started: false }; hostWaiting()`);
  ok(G(`document.getElementById('btnGoNow').hidden`), 'zu zweit startet es ohnehin von selbst');
  G(`net = null; document.getElementById('btnGoNow').hidden = true; T = null; zeigeStart('allein')`);
});

test('Einheitliche Oberfläche (Demo): Leiste mit „‹ Alle Spiele“, Leertaste startet', () => {
  G(`T = null; zeigeStart('allein')`);
  ok(G(`document.documentElement.classList.contains('ui-neu')`), 'mit ?demo an');
  ok(G(`!!document.querySelector('.a-leiste a.a-zurueck[href="index.html"]')`), '‹ Alle Spiele in der Leiste');
  eq(G(`document.querySelector('#los kbd').textContent`), 'Leertaste');
  G(`dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))`);
  ok(G(`!!T && document.getElementById('start').hidden`), 'Leertaste startet');
});

test('Einheitliche Oberfläche (Demo): „Noch mal“ und Ansage ohne Ausrufezeichen', () => {
  G(`starte({ modus: 'allein', bots: 1, staerke: 'einfach', seed: 4 })`);
  G(`for (let n = 0; n < 500 && !T.vorbei; n++) { const p = T.s.phase; waehle(0, p === 'einsatz' ? 10 : p === 'ziehen' ? false : null); }`);
  ok(G(`T.vorbei`));
  eq(G(`document.getElementById('again').firstChild.textContent.trim()`), 'Noch mal');
  ok(G(`!document.getElementById('endeTitel').textContent.includes('!')`), 'ohne Ausrufezeichen');
  G(`dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))`);
  eq(G(`T.vorbei`), false, 'Leertaste spielt noch mal');
});

// Apfel-Look: keine Rummel-Reste mehr, Profilfarben aus dem gemeinsamen System, Modus als Segmented Control
test('Apfel: Profilfarben sind Apfel.TOENE, kein Rummel geladen', () => {
  eq(G(`PF_TOENE`), G(`Apfel.TOENE`));
  eq(G(`typeof window.Rummel`), 'undefined', 'rummel.js nicht geladen');
  ok(G(`!document.querySelector('link[href*="rummel"], script[src*="rummel"], link[href*="mali"]')`), 'keine Rummel-Dateien');
});

test('Apfel: Start ohne Leuchtschrift, Modus als Segmented Control, Pop-up-Knöpfe', () => {
  G(`T = null; zeigeStart('allein')`);
  ok(G(`!document.querySelector('.r-lichter, .r-schrift, [class*="r-hell"], [class*="r-wegweiser"]')`), 'keine r-Klassen am Start');
  eq(G(`document.querySelector('#start h1').textContent.trim()`), 'Querschläger');
  eq(G(`document.querySelectorAll('.a-segmente input[name=modus]').length`), 3, 'Modus als Segmented Control');
  eq(G(`document.querySelector('.a-segmente').getAttribute('role')`), 'radiogroup');
  ok(G(`!!document.querySelector('#optAllein .popup #bots')`), 'Bots als Pop-up');
  ok(G(`!!document.querySelector('#optAllein .popup #staerke')`), 'Stärke als Pop-up');
  ok(G(`!!document.querySelector('#start .regeln .a-zeile')`), 'Regeln als Liste');
});

test('Apfel: im Spiel und am Ende keine r-Klassen und keine Leuchtschrift', () => {
  G(`starte({ modus: 'allein', bots: 1, staerke: 'einfach', seed: 4 })`);
  eq(G(`document.querySelector('.r-lichter')`), null, 'nach dem Start kein .r-lichter');
  ok(G(`![...document.querySelectorAll('body *')].some(e => [...e.classList].some(c => /^r-/.test(c)))`), 'keine r-Klassen im Spiel');
  G(`for (let n = 0; n < 500 && !T.vorbei; n++) { const p = T.s.phase; waehle(0, p === 'einsatz' ? 10 : p === 'ziehen' ? false : null); }`);
  ok(G(`T.vorbei && !document.getElementById('ende').hidden`), 'Ende sichtbar');
  eq(G(`document.querySelector('.r-lichter')`), null, 'am Ende kein .r-lichter');
  ok(G(`document.getElementById('ende').classList.contains('a-sheet')`), 'Ende als Sheet');
  ok(G(`document.getElementById('endeTitel').children.length === 0`), 'Titel ist schlichter Text');
});

test('Apfel: Einsatzphase ohne Karten behält die Spalten (Aktion bleibt breit)', () => {
  G(`starte({ modus: 'allein', bots: 1, staerke: 'einfach', seed: 2 })`);
  ok(G(`document.querySelector('.zeile.ich .aktion').getBoundingClientRect().width > 200`), 'Aktion in der breiten Spalte');
});
test('Touch: Chips und Ziele mit 44 px Trefffläche, ohne Doppeltipp-Zoom', () => {
  G(`(() => { const d = document.createElement('div'); d.id = 'tchips'; d.className = 'aktion';
    d.style.cssText = 'position:fixed;left:40px;top:200px;z-index:99';
    d.innerHTML = '<button class="chip" id="tc1">5</button><button class="chip" id="tc2">10</button><button class="ziel" id="tz">Ziel</button>';
    document.body.appendChild(d); })()`);
  try {
    const treffer = (id, dy) => G(`(() => { const r = document.getElementById('${id}').getBoundingClientRect();
      const el = document.elementFromPoint(r.left + r.width / 2, ${dy < 0 ? 'r.top' : 'r.bottom'} + (${dy})); return el && el.id; })()`);
    eq(treffer('tc1', -4), 'tc1', 'Chip: 4 px über der Kante kein Treffer');
    eq(treffer('tz', 4), 'tz', 'Ziel: 4 px unter der Kante kein Treffer');
    // die größere Fläche des linken Chips nimmt dem rechten nicht dessen Mitte
    eq(G(`(() => { const r = document.getElementById('tc2').getBoundingClientRect(); return document.elementFromPoint(r.left + 3, r.top + r.height / 2).id; })()`), 'tc2');
    eq(G(`getComputedStyle(document.getElementById('tc1')).touchAction`), 'manipulation');
  } finally { G(`document.getElementById('tchips').remove()`); }
});
test('Touch: Hover nur mit Mauszeiger', () => {
  const draussen = G(`(() => { const raus = []; const geh = (regeln, imHover) => { for (const r of regeln) {
      if (r.media) geh(r.cssRules, imHover || /hover:\\s*hover/.test(r.conditionText || r.media.mediaText));
      else if (r.selectorText && r.selectorText.includes(':hover') && !imHover) raus.push(r.selectorText); } };
    for (const sh of document.styleSheets) if (!sh.href) geh(sh.cssRules, false);
    return raus; })()`);
  eq(draussen, [], 'Hover außerhalb von (hover: hover)');
});
// Finger spielen: Finger.aktiv() gilt als wahr, <html> trägt a-touch-aktiv, Fenster in Handygröße
const mitFinger = (w, h, fn) => {
  const alt = frame.style.cssText;
  G(`window.__aktiv = Finger.aktiv; Finger.aktiv = () => true; document.documentElement.classList.add('a-touch-aktiv')`);
  frame.style.width = w + 'px'; frame.style.height = h + 'px';
  try { fn(); } finally { frame.style.cssText = alt; G(`Finger.aktiv = __aktiv; document.documentElement.classList.remove('a-touch-aktiv')`); }
};
const tippQ = (typ, id, sel) => G(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  document.elementFromPoint(x, y).dispatchEvent(new PointerEvent('${typ}', { pointerId: ${id}, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' })); })()`);
test('Touch: zwei tippen an einem Gerät gleichzeitig, beide Wahlen zählen und keine doppelt', () => mitFinger(390, 844, () => {
  G(`starte({ modus: 'geraet', menschen: 2, bots: 0, seed: 7 }); scrollTo(0, 0)`);
  const A = '[data-einsatz="20"][data-p="0"]', B = '[data-einsatz="15"][data-p="1"]';
  tippQ('pointerdown', 1, A); tippQ('pointerdown', 2, B);
  tippQ('pointerup', 1, A);   // baut den Tisch neu auf, der andere Finger liegt noch
  tippQ('pointerup', 2, B);
  eq(G(`T.auswahl.einsatz.slice(0, 2)`), [20, 15]);
  tippQ('pointerdown', 1, '.setzen[data-p="0"]'); tippQ('pointerup', 1, '.setzen[data-p="0"]');
  eq(G(`!!T.gewaehlt[0] && !T.gewaehlt[1] && T.s.phase`), 'einsatz');
  // der Klick, den der Browser nach einem einzelnen Tipp noch schickt, trifft jetzt etwas anderes und zählt nicht
  G(`document.querySelector('.setzen[data-p="1"]').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))`);
  ok(G(`!T.gewaehlt[1]`), 'Klick nach dem Tipp zählt noch einmal');
  // weggezogen und auf einem anderen Knopf losgelassen: nichts
  tippQ('pointerdown', 2, B); tippQ('pointerup', 2, '.setzen[data-p="1"]'); ok(G(`!T.gewaehlt[1]`), 'Loslassen auf einem anderen Knopf zählt');
}));
test('Touch: Handy quer zeigt Dealer und drei Spieler ohne Scrollen, Auswahllisten 44 hoch', () => {
  for (const [w, h] of [[667, 375], [844, 390]]) mitFinger(w, h, () => {
    G(`starte({ modus: 'geraet', menschen: 3, bots: 0, seed: 7 })`);
    ok(G(`document.documentElement.scrollHeight`) <= h, w + '×' + h + ': ' + G(`document.documentElement.scrollHeight`));
    ok(G(`[...document.querySelectorAll('.zeile')].every(z => z.scrollWidth <= z.clientWidth + 1)`), 'Zeile läuft über');
  });
  mitFinger(320, 568, () => {
    G(`T = null; zeigeStart('allein')`);
    ok(G(`document.getElementById('bots').getBoundingClientRect().height`) >= 44, 'Auswahlliste zu niedrig');
    ok(G(`[...document.querySelectorAll('.a-segmente span')].every(s => s.scrollWidth <= s.clientWidth)`), 'Modus abgeschnitten');
  });
});
test('Einsatz: mit wenig Chips ist nie ein gesperrter Knopf gewählt', () => {
  G(`starte({ modus: 'allein', bots: 1, seed: 7 }); T.z.spieler[0].chips = 8; T.s = Q.sicht(T.z); T.auswahl.einsatz[0] = 10; render()`);
  eq(G(`(() => { const an = document.querySelector('.chip.an[data-p="0"]'); return [an.textContent, an.disabled, T.auswahl.einsatz[0]]; })()`), ['5', false, 5]);
});
test('Enter auf einem Knopf mit Fokus drückt diesen Knopf, nicht die Spieltaste', () => {
  G(`T = null; zeigeStart('allein')`);
  ok(G(`(() => { const a = document.querySelector('.a-zurueck, a[href="index.html"]'); a.focus({ focusVisible: true }); a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return !$('start').hidden && a.matches(':focus-visible'); })()`), 'Partie gestartet');
});
// ---------- Bewegung ----------
test('Neuzeichnen lässt liegende Karten und laufende Bewegungen in Ruhe', () => {
  try {
    G(`TEMPO = 0; starte({ modus: 'allein', bots: 2, staerke: 'einfach', seed: 1 }); TEMPO = 1; waehle(0, 10)`);
    const k = () => G(`[...document.querySelectorAll('#block .zeile .k')]`), vor = k(), n = G(`document.querySelectorAll('#block .zeile .k').length`);
    ok(n >= 8, 'nicht ausgeteilt');
    const flug = () => G(`[...document.querySelectorAll('#block .zeile .k')].map(x => x.getAnimations().filter(a => a.id === 'karte').length)`), a = flug();
    if (G(`bewegt()`)) ok(a.every(x => x === 1), 'Karten fliegen nicht vom Stapel: ' + a);
    G(`render(); render()`);
    eq(flug(), a, 'Bewegung doppelt oder abgebrochen'); ok(k().every((x, i) => x === vor[i]), 'Karten neu gebaut');
  } finally { G(`TEMPO = 0; T = null; zeigeStart('allein')`); }
});
test('Querschläger: die Karte fliegt vom Schützen zum Ziel, die übrigen bleiben liegen', () => {
  try {
    sabotageTisch(); G(`TEMPO = 1; window.__liegt = [...document.querySelectorAll('.zeile[data-platz="1"] .k')]; waehle(0, 1)`);
    const r = G(`(() => { const z = [...document.querySelectorAll('.zeile[data-platz="1"] .k')]; return { n: z.length, liegt: __liegt.every((x, i) => x === z[i]), ab: z[2].getAnimations().map(a => a.effect.getKeyframes()[0].transform), summe: document.querySelector('.zeile[data-platz="1"] .summe').textContent }; })()`);
    eq([r.n, r.liegt, r.summe], [3, true, '22']);
    if (G(`bewegt()`)) ok(/^translate\(-?[\d.]+px, -[1-9]/.test(r.ab[0]), 'fliegt nicht von der Zeile darüber los: ' + r.ab);
  } finally { G(`TEMPO = 0; T = null; zeigeStart('allein')`); }
});
test('Querschläger: bis zum Einschlag steht die alte Summe da, „über 21“ kommt erst danach', () => {
  try {
    sabotageTisch(); const alt = G(`document.querySelector('.zeile[data-platz="1"] .summe').textContent`); G(`TEMPO = 1; waehle(0, 1)`);
    if (!G(`bewegt()`)) return;
    eq(G(`document.querySelector('.zeile[data-platz="1"] .summe').dataset.vorher`), alt);
    const s = G(`(() => { const e = document.querySelector('.zeile[data-platz="1"] .aktion .status'); return [e.textContent, Math.min(...e.getAnimations().map(a => a.effect.getTiming().delay))]; })()`);
    eq(s[0], 'über 21'); ok(s[1] > 400, 'schon nach ' + s[1] + ' ms');
  } finally { G(`TEMPO = 0; T = null; zeigeStart('allein')`); }
});
test('Einsatz wählen lässt die Knöpfe stehen', () => {
  G(`starte({ modus: 'allein', bots: 1, seed: 2 }); window.__b = document.querySelector('.zeile.ich [data-einsatz="20"]'); __b.click()`);
  ok(G(`__b.isConnected && __b.classList.contains('an') && document.querySelectorAll('.zeile.ich .an').length === 1`));
});
test('aufräumen', () => { G(`T = null`); speicherLeeren(); });
