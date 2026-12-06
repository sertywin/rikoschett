// Querschläger – Simulation: spielt viele Partien Bot gegen Bot und schreibt docs/querschlaeger-simulation.md
// Aufruf: node tests/querschlaeger-sim.mjs [Partien=10000] [Startwert=1]
// Partie n nutzt den Startwert Startwert + n; gleicher Aufruf = gleiche Datei.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import '../querschlaeger-regeln.js';
const Q = globalThis.Querschlaeger;

const N = Math.max(1, parseInt(process.argv[2] || '10000', 10));
const START = parseInt(process.argv[3] || '1', 10);
const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const ZIEL = join(WURZEL, 'docs', 'querschlaeger-simulation.md');

const STAENDE = ['≤15', '16', '17', '18', '19', '20', '21'];
const standKey = t => (t <= 15 ? '≤15' : String(t));

// Eine Aufstellung: bots = Namen je Platz; die erste Rolle ist die „Sonderrolle“ und wandert reihum über die Plätze
function spiele(bots, regeln = {}) {
  const n = bots.length;
  const st = {
    partien: N, runden: 0, schuesse: 0, schussRunden: 0, treffer: 0,
    stand: Object.fromEntries(STAENDE.map(k => [k, { steht: 0, beschossen: 0, getroffen: 0 }])),
    rolle: bots.map(() => ({ chips: 0, siege: 0, pleite: 0 })),
    rundenListe: [], fuehrerGewinnt: 0, mitRunde10: 0
  };
  for (let p = 0; p < N; p++) {
    const versatz = p % n;                              // Platz der Rolle r = (r + versatz) % n
    const rolleVonPlatz = platz => (platz - versatz + n) % n;
    const z = Q.neuesSpiel({
      spieler: bots.map((_, platz) => ({ name: 'P' + platz, bot: bots[rolleVonPlatz(platz)] })),
      seed: START + p, regeln
    });
    let fuehrer10 = null;
    const r = Q.partie(z,
      zz => { if (zz.runde === 10) fuehrer10 = Q.sieger(zz); },
      (vorher, erg) => {
        if (vorher.phase !== 'sabotage') return;
        const schuesse = erg.ereignisse.filter(e => e.t === 'schuss');
        st.schuesse += schuesse.length;
        if (schuesse.length) st.schussRunden++;
        st.treffer += schuesse.filter(e => erg.z.spieler[e.an].status === 'bust').length;
        vorher.spieler.forEach((s, i) => {
          if (s.status !== 'steht') return;
          const b = st.stand[standKey(Q.wert(s.hand).summe)];
          b.steht++;
          if (schuesse.some(e => e.an === i)) b.beschossen++;
          if (erg.z.spieler[i].status === 'bust') b.getroffen++;
        });
      });
    st.runden += r.z.runde;
    st.rundenListe.push(r.z.runde);
    const sieger = Q.sieger(r.z);
    r.z.spieler.forEach((s, platz) => {
      const ro = st.rolle[rolleVonPlatz(platz)];
      ro.chips += s.chips;
      if (sieger.includes(platz)) ro.siege += 1 / sieger.length;
      if (s.chips === 0) ro.pleite++;
    });
    if (fuehrer10) { st.mitRunde10++; if (sieger.some(x => fuehrer10.includes(x))) st.fuehrerGewinnt++; }
  }
  return st;
}

// ---------- Ausgabe ----------
const pz = (a, b) => (b ? (100 * a / b).toFixed(1).replace('.', ',') + ' %' : '–');
const zahl = (x, d = 1) => x.toFixed(d).replace('.', ',');
const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const quantil = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const zeile = cells => '| ' + cells.join(' | ') + ' |';
const kopf = cells => zeile(cells) + '\n' + zeile(cells.map(() => '---'));

const lauf = (name, bots, regeln) => { const t = Date.now(); const s = spiele(bots, regeln); console.log(`${name}: ${((Date.now() - t) / 1000).toFixed(1)} s`); return s; };

const grund = lauf('4× schwer', ['schwer', 'schwer', 'schwer', 'schwer']);
const einfach4 = lauf('4× einfach', ['einfach', 'einfach', 'einfach', 'einfach']);
const nie = lauf('Nie-Schießer', ['nie', 'schwer', 'schwer', 'schwer']);
const immer = lauf('Immer-Schießer', ['immer', 'schwer', 'schwer', 'schwer']);
const einfachGegen = lauf('Einfach gegen schwer', ['einfach', 'schwer', 'schwer', 'schwer']);
const geizG = lauf('Geizhals gekoppelt', ['geiz', 'schwer', 'schwer', 'schwer'], { beute: 'gekoppelt' });
const geizF = lauf('Geizhals fest', ['geiz', 'schwer', 'schwer', 'schwer'], { beute: 'fest' });
const einfachF = lauf('Einfach gegen schwer, fest', ['einfach', 'schwer', 'schwer', 'schwer'], { beute: 'fest' });
const schwerF = lauf('4× schwer fest', ['schwer', 'schwer', 'schwer', 'schwer'], { beute: 'fest' });
const bisEiner = lauf('Bis einer übrig', ['schwer', 'schwer', 'schwer', 'schwer'], { ende: 'bisEiner' });
const frei = lauf('Beliebige Karte', ['schwer', 'schwer', 'schwer', 'schwer'], { schuss: 'frei' });
const zwei = lauf('2× schwer', ['schwer', 'schwer']);
const drei = lauf('3× schwer', ['schwer', 'schwer', 'schwer']);

const schussZeile = (name, s) => zeile([name, zahl(s.schuesse / s.runden, 2), pz(s.schussRunden, s.runden), pz(s.treffer, s.schuesse), pz(s.rolle.reduce((a, r) => a + r.pleite, 0), s.partien * s.rolle.length), zahl(s.rolle.reduce((a, r) => a + r.chips, 0) / (s.partien * s.rolle.length))]);
const SCHUSS_KOPF = kopf(['Aufstellung', 'Schüsse pro Runde', 'Runden mit Schuss', 'Trefferquote', 'Pleiten', 'Chips am Ende (Ø)']);
const rolleZeile = (name, s) => {
  const r = s.rolle[0], rest = s.rolle.slice(1);
  const restChips = rest.reduce((a, x) => a + x.chips, 0) / (s.partien * rest.length);
  return zeile([name, pz(r.siege, s.partien), zahl(r.chips / s.partien), zahl(restChips), pz(r.pleite, s.partien)]);
};
const ROLLE_KOPF = kopf(['Sonderrolle', 'Siege', 'Chips am Ende (Ø)', 'Chips der anderen (Ø)', 'pleite']);

let md = `# Querschläger: Simulation

## Kurz gesagt

_(wird nach dem Lauf von Hand ergänzt)_

## 1. Wie oft wird geschossen, und wie oft trifft es?

Vier schwere Bots, Grundregeln (niedrigste Karte, gekoppelte Beute, 10 Runden).

${SCHUSS_KOPF}
${schussZeile('4× schwer', grund)}
${schussZeile('4× einfach', einfach4)}

Risiko je Stand: Wie oft wird ein Spieler, der vor der Sabotage bei dieser Summe steht, beschossen und getroffen?

${kopf(['Steht bei', 'Anteil aller stehenden Hände', 'beschossen', 'getroffen'])}
${STAENDE.map(k => { const b = grund.stand[k], alle = STAENDE.reduce((a, x) => a + grund.stand[x].steht, 0); return zeile([k, pz(b.steht, alle), pz(b.beschossen, b.steht), pz(b.getroffen, b.steht)]); }).join('\n')}

## 2. Lohnt sich Schießen?

Je ein Bot mit Sonderrolle gegen drei schwere Bots. **Vergleichsmaßstab ist der einfache Bot, nicht 25 %:** Die schweren Bots spielen schwächer als der einfache, deshalb liegt schon der einfache Bot über 25 %. Nie-Schießer und einfacher Bot unterscheiden sich nur darin, ob sie schießen.

${ROLLE_KOPF}
${rolleZeile('Nie-Schießer (schießt nie)', nie)}
${rolleZeile('Einfach (schießt, wenn er trifft)', einfachGegen)}
${rolleZeile('Immer-Schießer (schießt jede Runde)', immer)}

## 3. Gekoppelte Beute oder fester Betrag?

Der Geizhals spielt wie der einfache Bot, setzt aber immer 5 statt 10. Lohnt sich das kleine, geizige Spiel? Vergleich ist jeweils der einfache Bot unter derselben Beuteregel.

${ROLLE_KOPF}
${rolleZeile('Einfach (setzt 10), gekoppelte Beute', einfachGegen)}
${rolleZeile('Geizhals (setzt 5), gekoppelte Beute', geizG)}
${rolleZeile('Einfach (setzt 10), fester Betrag (10)', einfachF)}
${rolleZeile('Geizhals (setzt 5), fester Betrag (10)', geizF)}

${SCHUSS_KOPF}
${schussZeile('4× schwer, gekoppelt', grund)}
${schussZeile('4× schwer, fester Betrag', schwerF)}

## 4. 10 Runden oder bis nur einer übrig ist?

Vier schwere Bots mit „bis einer übrig“.

${kopf(['Runden im Schnitt', 'Median', '90 % der Partien enden bis Runde', 'Führender nach Runde 10 gewinnt am Ende'])}
${zeile([zahl(bisEiner.runden / bisEiner.partien), String(median(bisEiner.rundenListe)), String(quantil(bisEiner.rundenListe, 0.9)), pz(bisEiner.fuehrerGewinnt, bisEiner.mitRunde10)])}

## 5. Niedrigste Karte gegen beliebige Karte

${SCHUSS_KOPF}
${schussZeile('Niedrigste Karte (Grundregel)', grund)}
${schussZeile('Beliebige Karte (alte Regel)', frei)}

${kopf(['Steht bei', 'getroffen (niedrigste)', 'getroffen (beliebige)'])}
${STAENDE.map(k => zeile([k, pz(grund.stand[k].getroffen, grund.stand[k].steht), pz(frei.stand[k].getroffen, frei.stand[k].steht)])).join('\n')}

## 6. 2, 3 oder 4 Spieler

${SCHUSS_KOPF}
${schussZeile('2× schwer', zwei)}
${schussZeile('3× schwer', drei)}
${schussZeile('4× schwer', grund)}

## Einstellungen

- ${N} Partien je Aufstellung, Startwert ${START} (Partie n mit Startwert ${START} + n). Aufruf: \`node tests/querschlaeger-sim.mjs ${N} ${START}\`.
- Die Sonderrolle wandert von Partie zu Partie über alle Plätze.
- „Trefferquote“: Anteil der Schüsse, nach denen das Ziel über 21 ist. Bei einem Doppelschuss zählt jeder Schuss.
- „Pleiten“: Anteil der Spieler, die die Partie mit 0 Chips beenden.
- **Bot einfach:** setzt 10; zieht unter 12, steht ab 17, bei 12–16 steht er nur gegen eine offene Dealerkarte 2–6. Schießt, wenn seine niedrigste Karte ein Ziel über 21 bringt (falls das Ziel nicht selbst schießt), auf den höchsten Einsatz.
- **Bot schwer:** setzt 15; 25, wenn er in den letzten 3 Runden hinten liegt; 5, wenn er mehr als 40 Chips vorn liegt. Zieht wie einfach, bleibt aber bei 15/16 gegen eine Dealerkarte 7–Ass stehen, wenn mindestens die Hälfte der Gegner eine niedrigste Karte von 4 oder mehr hält. Schießt, wenn P(Treffer) × Beute größer ist als das, was er durch die abgegebene Karte gegen den Dealer im Schnitt verliert; P(Treffer) = 1, wenn er auch trifft, nachdem das Ziel selbst geschossen hat, sonst 0,5.
- **Mess-Bots:** Nie-Schießer und Immer-Schießer spielen wie einfach, schießen aber nie bzw. jede Runde (auf die höchste Summe). Der Geizhals spielt wie einfach, setzt aber immer 5.
- **Variante „beliebige Karte“:** Jeder Bot schießt mit der kleinsten Karte, die das Ziel noch über 21 bringt.

### Festlegungen, die nicht im Regelwerk stehen

- Der Dealer bleibt bei jeder 17 stehen, auch bei einer weichen.
- Wer genau 21 hat, bleibt automatisch stehen.
- Neu gemischt wird, wenn vor einer Runde weniger als 30 Karten im Schuh sind.
- Ziele sind nur andere Spieler, die noch stehen.
- Doppelschuss, wenn der Einsatz des Ziels nicht reicht: gleichmäßig teilen, niemand über seinen eigenen Anspruch, Überschuss an die anderen.
- Chips sind ganze Zahlen; bei 1,5-fach und beim Teilen wird abgerundet, ein Rest geht an die Bank.
- Gleichstand am Ende: mehrere Sieger (ein Sieg zählt dann anteilig).
- Fester Betrag in der Vergleichsvariante: 10 Chips pro Treffer.
`;

// „Kurz gesagt“ bleibt erhalten, wenn es schon von Hand geschrieben wurde
try {
  const alt = readFileSync(ZIEL, 'utf8').replace(/\r\n/g, '\n'); // Git unter Windows checkt mit CRLF aus
  const m = alt.match(/## Kurz gesagt\n\n([\s\S]*?)\n## 1\./);
  if (m && !m[1].includes('wird nach dem Lauf von Hand ergänzt')) md = md.replace(/## Kurz gesagt\n\n[\s\S]*?\n## 1\./, `## Kurz gesagt\n\n${m[1]}\n## 1.`);
} catch { /* noch kein Bericht */ }

writeFileSync(ZIEL, md);
console.log('Bericht: ' + ZIEL);
