// Alle schnellen Tests mit einem Befehl: node tests/alle.mjs
// Nur einzelne Seiten: node tests/alle.mjs formklau [lobby …] (so prüft das Formklau-Projekt sich auf GitHub)
// 1. Node-Tests ohne Browser (tests/*.test.mjs: Regeln, netz.js)
// 2. Seiten-Tests im Browser (run.html und seite.html?t=…) über tests/einheit.mjs in Edge headless (auf GitHub: Chrome).
// Startet dafür selbst einen kleinen Webserver auf dem Ordner über dem Projekt, damit auch ../formklau erreichbar ist
// (fehlt Formklau daneben, wird es übersprungen; seine Tests liegen in formklau/tests). Die Online-Tests (*-e2e.mjs) laufen nicht mit,
// sie brauchen die veröffentlichte Seite und den PeerJS-Server.
// Endet mit Code 1, wenn etwas nicht grün ist.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, sep, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const TESTS = dirname(fileURLToPath(import.meta.url));
const PROJEKT = resolve(TESTS, '..');
const WURZEL = resolve(PROJEKT, '..');
const NAME = basename(PROJEKT);
const SEITEN = ['lobby', 'groessen', 'hakenschlag', 'querschlaeger', 'controller', 'rauswurf'];
const NUR = process.argv.slice(2);
if (existsSync(join(WURZEL, 'formklau', 'tests', 'formklau.test.js'))) SEITEN.push('formklau');
else if (!NUR.includes('formklau')) console.log('Formklau mit seinen Tests fehlt neben dem Projekt – Formklau-Tests übersprungen.');
// ausdrücklich verlangte Seiten nie still überspringen
const FEHLT = NUR.filter(t => !SEITEN.includes(t));
if (FEHLT.length) { console.error('Keine Tests für: ' + FEHLT.join(', ') + ' (vorhanden: ' + SEITEN.join(', ') + ')'); process.exit(2); }

const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  try {
    let p = resolve(WURZEL, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (p !== WURZEL && !p.startsWith(WURZEL + sep)) { res.writeHead(403).end(); return; }
    if ((await stat(p)).isDirectory()) p = join(p, 'index.html');
    const daten = await readFile(p);
    res.writeHead(200, { 'Content-Type': TYP[extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(daten);
  } catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASIS = `http://127.0.0.1:${server.address().port}/${encodeURIComponent(NAME)}/tests/`;

const lauf = (args) => new Promise(r => spawn(process.execPath, args, { stdio: 'inherit', cwd: PROJEKT }).on('exit', c => r(c)));

let c1 = 0;
if (!NUR.length) {
  console.log('--- Node-Tests (Regeln, netz.js)');
  const regeln = readdirSync(TESTS).filter(f => f.endsWith('.test.mjs')).map(f => join('tests', f));
  c1 = await lauf(['--test', '--test-reporter=dot', ...regeln]);
  console.log(c1 === 0 ? 'Node-Tests grün' : 'Node-Tests FEHLGESCHLAGEN');
}

console.log('--- Seiten (Edge headless)');
const c2 = await lauf([join('tests', 'einheit.mjs'), ...(NUR.length ? [] : [BASIS + 'run.html']), ...(NUR.length ? NUR : SEITEN).map(t => BASIS + 'seite.html?t=' + t)]);

server.close();
console.log(c1 === 0 && c2 === 0 ? '\nALLES GRÜN' : '\nNICHT ALLES GRÜN');
process.exit(c1 === 0 && c2 === 0 ? 0 : 1);
