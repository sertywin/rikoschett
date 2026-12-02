// Silhouetten für „Größen schätzen“
//
// Stil (für alle Dinge gleich):
// - flache Silhouette in einer Farbe, keine Linien und Verläufe; das Spiel färbt sie ein
// - Tiere und Fahrzeuge seitlich mit Blick nach rechts, Bauwerke, Mensch, Bälle, Karte und Münze von vorn
// - Unterkante steht auf dem Boden (Füße, Räder, Sockel, Kiel)
// - echte Seitenverhältnisse: gewertet wird nur das genannte Maß (dim), aber die andere Richtung soll nicht täuschen
// - Aussparungen nur, wo sie das Ding verraten (Fenster, Schallloch, Torbögen, Kartenchip); fein genug, dass sie bei 40 px nicht zu Rauschen werden
// - die Pfad-Einheiten sind frei, das Spiel misst den Umriss (getBBox) und rechnet mit size/dim in Meter um
//
// Herkunft: alle Pfade von Hand für dieses Spiel gezeichnet (keine Vorlagen, keine Bildgenerierung).

(function () {
  const EV = 'evenodd';
  const r2 = n => +n.toFixed(2);
  const poly = pts => 'M' + pts.map(p => r2(p[0]) + ' ' + r2(p[1])).join('L') + 'Z';
  const circle = (cx, cy, r) => `M${r2(cx - r)} ${r2(cy)}a${r} ${r} 0 1 0 ${r2(2 * r)} 0a${r} ${r} 0 1 0 ${r2(-2 * r)} 0z`;
  // gerade Strebe der Breite w von (x1,y1) nach (x2,y2)
  const bar = (x1, y1, x2, y2, w) => {
    const l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l * w / 2, ny = (x2 - x1) / l * w / 2;
    return poly([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]]);
  };
  const ngon = (cx, cy, r, n, rot) => poly(Array.from({ length: n }, (_, i) => {
    const a = rot + i * 2 * Math.PI / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }));
  const star = (cx, cy, r) => poly(Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  }));

  // Fußball: Fünfeck in der Mitte, Nähte nach außen, fünf Fünfecke am Rand
  function fussball() {
    let d = circle(50, 50, 50) + ' ' + ngon(50, 50, 15, 5, -Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / 5, c = Math.cos(a), s = Math.sin(a);
      d += ' ' + bar(50 + 15 * c, 50 + 15 * s, 50 + 31 * c, 50 + 31 * s, 2.6);
      d += ' ' + ngon(50 + 40 * c, 50 + 40 * s, 9, 5, a + Math.PI);
    }
    return d;
  }
  // Golfball: Dellen im Wabenraster
  function golfball() {
    let d = circle(50, 50, 50);
    for (let row = -4; row <= 4; row++) for (let col = -5; col <= 5; col++) {
      const x = 50 + col * 11 + (row % 2 ? 5.5 : 0), y = 50 + row * 9.5;
      if (Math.hypot(x - 50, y - 50) < 41) d += ' ' + circle(x, y, 3.4);
    }
    return d;
  }
  // 1-Euro-Münze: Ring, schmale Fuge zum Kern, zwölf Sterne auf dem Ring
  function euro() {
    let d = circle(50, 50, 50) + ' ' + circle(50, 50, 36.5) + ' ' + circle(50, 50, 34.5);
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 6;
      d += ' ' + star(50 + 43 * Math.cos(a), 50 + 43 * Math.sin(a), 3.2);
    }
    return d;
  }
  // Fahrrad: Räder als Ringe, Rahmen aus Streben
  function fahrrad() {
    const ring = (cx, cy) => circle(cx, cy, 35) + ' ' + circle(cx, cy, 31.5);
    const R = [35, 65], B = [80, 70], F = [140, 65];
    return [
      ring(35, 65), ring(140, 65), circle(35, 65, 3.5), circle(140, 65, 3.5),
      bar(R[0], R[1], B[0], B[1], 3), bar(R[0], R[1], 70, 30, 2.6),
      bar(B[0], B[1], 68, 22, 3.4), bar(69, 28, 124, 28, 3.2), bar(B[0], B[1], 126, 36, 3.6),
      bar(124, 24, 128, 40, 4), bar(128, 38, F[0], F[1], 3),
      bar(124, 24, 121, 12, 3), bar(114, 12, 130, 10, 3),
      circle(B[0], B[1], 7),
      'M56 19Q68 13 82 18L80 22L60 22Q55 22 56 19Z', bar(67, 22, 68, 28, 3),
    ];
  }

  window.GROESSEN_DINGE = [
    // ---------- Menschen und Tiere ----------
    { name: 'Mensch', size: 1.8, dim: 'h', word: 'groß',
      // von vorn; Arme mit kleinem Abstand zum Körper, damit die Figur auch klein noch als Mensch liest
      d: ['M15 13a10 12.5 0 1 0 20 0a10 12.5 0 1 0-20 0z',
        'M21 23L29 23L29 30Q37 31 39 38L39 104L37.5 196Q37.5 200 34 200L29 200Q27 200 27 196L26 112L24 112L23 196Q23 200 21 200L16 200Q12.5 200 12.5 196L11 104L11 38Q13 31 21 30Z',
        'M11 33Q4 34 3 42L0.5 110Q0.5 116 4 116Q7.5 116 7.5 110L9 52L11 50Z',
        'M39 33Q46 34 47 42L49.5 110Q49.5 116 46 116Q42.5 116 42.5 110L41 52L39 50Z'] },
    { name: 'Giraffe', size: 5, dim: 'h', word: 'hoch',
      d: ['M32 126Q70 108 122 94L164 16Q166 8 172 10L194 26Q202 32 198 36L192 40Q184 40 178 36L152 122Q150 140 146 150L146 246L148 250L138 250L138 170L134 170L134 246L136 250L126 250L126 166Q96 172 64 164L62 246L64 250L54 250L52 172L48 172L48 246L50 250L40 250L38 166Q30 150 30 140L25 184Q24 194 19 193Q20 184 26 134Q28 128 32 126Z',
        'M164 14L165 4Q167 2 169 4L168 14Z', 'M171 14L173 5Q175 3 177 5L175 15Z', 'M161 20L150 13Q152 22 160 24Z'] },
    { name: 'Afrikanischer Elefant', size: 3.3, dim: 'h', word: 'hoch',
      d: ['M40 70Q44 24 100 14Q140 8 170 16Q190 4 212 2Q250 0 262 30Q268 50 262 70Q262 100 270 140Q276 170 290 178Q298 182 296 190Q286 194 272 184Q250 160 244 120L240 100Q236 112 228 116L226 120L226 196L228 200L200 200L200 136L196 140L194 196L196 200L176 200L178 142Q150 150 110 146L102 196L104 200L76 200L74 142L70 138L66 196L68 200L48 200L50 120Q40 110 40 70Z',
        'M44 56Q30 80 30 118L26 126L34 126Q36 86 48 60Z',
        'M240 104Q262 118 282 108Q264 128 238 116Z'] },
    { name: 'Strauß', size: 2.5, dim: 'h', word: 'hoch',
      // breiter Rumpf mit hängenden Schwanzfedern, langer Hals, kräftige Oberschenkel
      d: ['M14 104Q4 96 12 88Q30 78 56 76Q96 66 122 84L128 28Q130 8 142 6Q152 6 156 12L164 14L154 18Q146 18 142 22L136 92Q146 122 124 146Q110 156 96 158L98 196L104 240L118 246L118 250L96 250L94 244L88 198L84 158L78 158L76 198L78 240L90 246L90 250L68 250L66 244L64 198L66 156Q40 150 26 134Q14 132 4 128Q10 118 14 104Z'] },
    { name: 'Hauskatze (mit Schwanz)', size: 0.7, dim: 'w', word: 'lang',
      d: ['M4 16Q12 14 16 22Q36 52 86 48Q130 40 190 46Q206 44 214 36L218 14L230 26L248 26L258 12L262 34Q274 44 272 56Q270 66 256 70Q240 74 232 72Q226 84 222 92L224 116L232 120L214 120L210 96L204 98L206 116L212 120L196 120L194 92Q160 96 120 88L122 116L128 120L110 120L104 92L98 90L100 116L106 120L90 120L84 84Q80 70 84 62Q34 66 8 28Q4 22 4 16Z'] },
    { name: 'Großer Tümmler (Delfin)', size: 2.5, dim: 'w', word: 'lang',
      d: ['M0 31Q12 30 24 32Q60 26 100 22Q106 21 108 21Q112 10 104 1Q124 4 142 16Q190 14 214 26Q222 32 230 34L248 36Q251 39 245 41L222 42Q200 50 170 54L152 56Q146 70 134 74Q138 62 132 56Q90 56 56 46Q40 42 24 40Q12 41 0 40Q4 35 0 31Z'] },
    { name: 'Weißer Hai', size: 4.5, dim: 'w', word: 'lang', rule: EV,
      d: ['M0 6Q20 30 40 44Q90 34 130 30L142 28Q150 12 146 0Q168 18 182 30Q236 34 266 50Q272 56 262 60Q240 64 214 64L196 68Q178 86 160 96Q170 80 172 68Q130 70 96 66L90 74L82 66Q66 62 52 60L44 56Q30 66 16 82Q26 60 36 50Q20 36 0 6Z M206 44Q208 50 206 56L208 56Q210 50 208 44Z M212 43Q214 49 212 55L214 55Q216 49 214 43Z M218 42Q220 48 218 54L220 54Q222 48 220 42Z'] },
    { name: 'Orca', size: 6.5, dim: 'w', word: 'lang', rule: EV,
      d: ['M0 70Q14 68 30 70Q70 58 110 54L118 52Q124 26 124 2Q140 28 152 50Q210 46 246 70Q262 84 254 94Q240 102 214 102L198 104Q186 130 168 132Q174 116 176 104Q130 106 90 98Q60 90 32 80Q14 80 0 80Q4 75 0 70Z M206 66Q222 60 234 68Q222 74 206 66Z'] },
    { name: 'Blauwal', size: 25, dim: 'w', word: 'lang',
      d: ['M0 30Q12 30 26 32Q60 26 100 20L104 19Q108 12 104 8Q116 12 124 17Q220 10 300 12Q350 14 372 28Q376 34 368 36Q330 44 280 48L250 50Q236 64 214 68Q226 56 230 50Q180 50 120 44Q60 40 26 38Q12 40 0 40Q4 35 0 30Z'] },
    { name: 'Tyrannosaurus rex', size: 12, dim: 'w', word: 'lang',
      d: ['M0 48Q80 30 150 10Q200 4 240 18Q262 6 300 4Q340 4 356 14Q362 22 358 28Q330 34 314 36L330 38Q318 48 300 50Q286 56 268 52L262 60L268 72L262 74L256 62Q244 66 232 70Q224 92 206 100L214 116L230 120L232 124L196 124L188 108Q176 96 170 82Q164 96 150 104L156 118L170 122L170 124L136 124L130 108Q118 92 120 70Q70 64 0 52Z'] },
    { name: 'Leistenkrokodil', size: 5, dim: 'w', word: 'lang',
      d: ['M0 30L20 29L24 26L28 28L40 26L44 23L48 25L64 23L68 20L72 22L88 21L92 18L96 20L120 18Q160 12 200 14Q230 14 250 18L254 14L262 18Q284 20 298 26Q300 30 294 32L250 34Q236 36 226 36L232 44L240 48L216 48L214 38Q170 40 130 38L138 46L148 48L120 48L116 36Q60 36 0 34Z'] },

    // ---------- Fahrzeuge ----------
    { name: 'Fahrrad', size: 1.75, dim: 'w', word: 'lang', rule: EV, d: fahrrad() },
    { name: 'Kompaktwagen', size: 4.3, dim: 'w', word: 'lang', rule: EV,
      d: ['M2 56L4 34Q6 26 14 24L40 6Q46 2 56 2L128 2Q140 2 150 10L170 26Q200 30 210 38Q214 44 212 56L196 56A18 18 0 0 0 160 56L58 56A18 18 0 0 0 22 56Z M44 9Q46 7 52 7L92 7L92 24L30 24Z M98 7L126 7Q136 7 144 14L156 24L98 24Z',
        circle(40, 58, 16) + ' ' + circle(40, 58, 6.5), circle(178, 58, 16) + ' ' + circle(178, 58, 6.5)] },
    { name: 'Linienbus', size: 12, dim: 'w', word: 'lang', rule: EV,
      d: ['M4 72L4 10Q4 2 12 2L346 2Q356 2 358 12L360 72L296 72A18 18 0 0 0 260 72L122 72A18 18 0 0 0 86 72Z M14 12H56V42H14Z M62 12H104V42H62Z M110 12H144V42H110Z M150 12H174V64H150Z M180 12H222V42H180Z M228 12H270V42H228Z M276 12H318V42H276Z M326 12H350V64H326Z',
        circle(104, 75, 15) + ' ' + circle(104, 75, 6), circle(278, 75, 15) + ' ' + circle(278, 75, 6)] },
    { name: 'Airbus A380', size: 72.7, dim: 'w', word: 'lang', rule: EV,
      d: ['M8 70L40 56L300 54Q340 54 356 70Q366 84 356 94Q344 100 320 100L80 100Q40 96 8 76Z M90 64H310V67H90Z M90 80H310V83H90Z',
        'M14 2L34 2L78 56L36 58Z', 'M4 66L30 62L54 66L30 70Z',
        'M150 92L212 90L178 104L140 102Z',
        'M176 100H206Q212 100 212 106Q212 112 206 112H176Z', 'M140 98H166Q171 98 171 103Q171 108 166 108H140Z',
        'M196 100H202V112H196Z', circle(199, 115, 5), 'M330 100H334V112H330Z', circle(332, 115, 5)] },
    { name: 'Titanic', size: 269, dim: 'w', word: 'lang', rule: EV,
      d: ['M6 50L398 50Q404 50 404 54L392 90L30 90Q14 86 10 70Q4 58 6 50Z M30 58H386V60.5H30Z',
        'M60 50L60 38L330 38L330 50Z', 'M80 38L80 30L300 30L300 38Z',
        'M108 30L112 4L126 4L122 30Z', 'M158 30L162 4L176 4L172 30Z', 'M208 30L212 4L226 4L222 30Z', 'M258 30L262 4L276 4L272 30Z',
        'M44 50L48 0L50 0L47 50Z', 'M348 50L352 0L354 0L351 50Z'] },

    // ---------- Bauwerke ----------
    { name: 'Eiffelturm', size: 330, dim: 'h', word: 'hoch', rule: EV,
      d: ['M0 330Q12 300 20 274L16 274L16 266L26 266Q36 238 44 216L40 216L40 211L46 211Q54 130 58 56L56 56L56 50L59 50L60 40L61.8 40L61.8 0L63.2 0L63.2 40L65 40L66 50L69 50L69 56L67 56Q71 130 79 211L85 211L85 216L81 216Q89 238 99 266L109 266L109 274L105 274Q113 300 125 330L94 330Q88 292 62.5 286Q37 292 31 330Z M34 262L62.5 222L91 262Z M50 205L62.5 120L75 205Z'] },
    { name: 'Kölner Dom', size: 157, dim: 'h', word: 'hoch', rule: EV,
      d: ['M0 157L0 72L2 72L2 60L4 60L4 57L11 0L18 57L18 60L20 60L20 72L22 72L22 100L30.75 78L39.5 100L39.5 72L41.5 72L41.5 60L43.5 60L43.5 57L50.5 0L57.5 57L57.5 60L59.5 60L59.5 72L61.5 72L61.5 157Z M25 157L25 130Q30.75 116 36.5 130L36.5 157Z M7 120L7 96Q11 88 15 96L15 120Z M46.5 120L46.5 96Q50.5 88 54.5 96L54.5 120Z M27 118L27 104Q30.75 92 34.5 104L34.5 118Z M9.5 50L11 24L12.5 50Z M49 50L50.5 24L52 50Z',
        'M2 60L3 50L4 60Z', 'M18 60L19 50L20 60Z', 'M41.5 60L42.5 50L43.5 60Z', 'M57.5 60L58.5 50L59.5 60Z'] },
    { name: 'Freiheitsstatue (mit Sockel)', size: 93, dim: 'h', word: 'hoch', rule: EV,
      d: ['M0 186L4 174L60 174L64 186Z', 'M8 174L8 150L56 150L56 174Z',
        'M14 150L14 102L50 102L50 150Z M23 120H28V138H23Z M36 120H41V138H36Z', 'M11 102L11 96L53 96L53 102Z',
        'M21 96Q22 70 24 52L26 40L38 40Q42 44 42 54L44 96Z', circle(32, 33, 5),
        poly([[25, 31], [22, 23], [28, 28], [30, 20], [32, 27], [34, 20], [36, 28], [42, 23], [39, 31]]),
        bar(27, 44, 21, 10, 5), 'M16 9L24 9L22 12L18 12Z', 'M17 7L23 7Q24 3 20 0Q16 3 17 7Z',
        'M41 52L47 50L49 66L43 68Z'] },
    { name: 'Burj Khalifa', size: 828, dim: 'h', word: 'hoch',
      d: ['M0 276L0 236L2 236L2 200L4 200L4 164L6 164L6 128L8 128L8 96L9.5 96L9.5 74L10.5 74L10.5 66L11.6 20L12 0L12.4 20L13.5 66L13.5 74L15 74L15 86L16.5 86L16.5 112L18.5 112L18.5 146L20.5 146L20.5 184L22 184L22 220L24 220L24 276Z'] },
    { name: 'Brandenburger Tor', size: 26, dim: 'h', word: 'hoch (mit Quadriga)', rule: EV,
      d: ['M68 104L68 48L194 48L194 104Z M75 104V56H90V104Z M97 104V56H112V104Z M119 104V56H143V104Z M150 104V56H165V104Z M172 104V56H187V104Z',
        'M64 48L64 36L198 36L198 48Z', 'M80 36L80 26L182 26L182 36Z', 'M110 26L110 22L152 22L152 26Z',
        'M112 22L114 12Q116 8 120 10L122 6L126 8L128 4L131 0L134 4L136 8L140 6L142 10Q146 8 148 12L150 22Z',
        'M4 104L4 66L64 66L64 104Z M24 104V80H44V104Z', 'M0 66L0 60L68 60L68 66Z',
        'M198 104L198 66L258 66L258 104Z M218 104V80H238V104Z', 'M194 66L194 60L262 60L262 66Z'] },
    { name: 'Cheops-Pyramide', size: 139, dim: 'h', word: 'hoch', d: ['M0 139L111 0L119 0L230 139Z'] },
    { name: 'Berliner Fernsehturm', size: 368, dim: 'h', word: 'hoch', rule: EV,
      d: ['M12 276Q18 258 19.5 232L21.5 92L26.5 92L28.5 232Q30 258 36 276Z',
        circle(24, 121, 12) + ' M13 124H35V126.5H13Z', 'M22.9 92L23.4 0L24.6 0L25.1 92Z'] },

    // ---------- Kleinkram ----------
    { name: 'Fußball', size: 0.22, dim: 'w', word: 'Durchmesser', rule: EV, d: [fussball()] },
    { name: 'Tennisball', size: 0.067, dim: 'w', word: 'Durchmesser', rule: EV,
      d: [circle(50, 50, 50) + ' M22 13Q54 50 22 87L26 89Q60 50 26 11Z M78 13Q46 50 78 87L74 89Q40 50 74 11Z'] },
    { name: 'Golfball', size: 0.0427, dim: 'w', word: 'Durchmesser', rule: EV, d: [golfball()] },
    { name: 'Bleistift', size: 0.175, dim: 'w', word: 'lang', rule: EV,
      d: ['M2 0.6H7V6.4H2Q0 6.4 0 3.5Q0 0.6 2 0.6Z', 'M6 0H14V7H6Z M9 0H10V7H9Z',
        'M14 0H150V7H14Z M16 2.2H148V2.8H16Z', 'M150 0L170 2.4V4.6L150 7Z', 'M170 2.4L175 3.5L170 4.6Z'] },
    { name: 'Bankkarte', size: 0.0856, dim: 'w', word: 'breit', rule: EV,
      d: ['M4 0H81.6Q85.6 0 85.6 4V50Q85.6 54 81.6 54H4Q0 54 0 50V4Q0 0 4 0Z M10 17H23V27H10Z M10 36H24V39H10Z M28 36H42V39H28Z M46 36H60V39H46Z M64 36H78V39H64Z M10 44H34V46H10Z'] },
    { name: '1-Euro-Münze', size: 0.02325, dim: 'w', word: 'Durchmesser', rule: EV, d: [euro()] },
    { name: 'Banane', size: 0.2, dim: 'w', word: 'lang',
      // stumpfe Spitze links, Stiel rechts, innen und außen gebogen (gut 3 cm dick)
      d: ['M20 10Q100 64 176 10L186 2L194 0L198 6L190 12L188 20Q100 104 8 24L4 16L10 8Z'] },
    { name: 'Hühnerei', size: 0.057, dim: 'h', word: 'hoch',
      d: ['M22 0C34 0 44 22 44 35C44 48 34 57 22 57C10 57 0 48 0 35C0 22 10 0 22 0Z'] },
    { name: 'Straußenei', size: 0.15, dim: 'h', word: 'hoch',
      d: ['M65 0C104 0 130 46 130 85C130 128 100 155 65 155C30 155 0 128 0 85C0 46 26 0 65 0Z'] },
    { name: 'Konzertgitarre', size: 1, dim: 'w', word: 'lang', rule: EV,
      d: ['M0 36C0 12 14 0 30 0C44 0 48 10 54 10C60 10 64 4 76 4C90 4 96 20 96 36C96 52 90 68 76 68C64 68 60 62 54 62C48 62 44 72 30 72C14 72 0 60 0 36Z ' + circle(66, 36, 8) + ' M20 30H24V42H20Z',
        'M95 31H162V41H95Z', 'M162 29L200 27V45L162 43Z M170 33H194V35H170Z M170 37H194V39H170Z'] },
  ];

  // ---------- weitere Bauwerke und Gegenstände: in echten Maßen gezeichnet (Einheit steht jeweils dabei) ----------
  const R = (x, y, w, h) => `M${r2(x)} ${r2(y)}h${r2(w)}v${r2(h)}h${r2(-w)}z`;
  const RR = (x, y, w, h, r) => `M${r2(x + r)} ${r2(y)}H${r2(x + w - r)}Q${r2(x + w)} ${r2(y)} ${r2(x + w)} ${r2(y + r)}V${r2(y + h - r)}Q${r2(x + w)} ${r2(y + h)} ${r2(x + w - r)} ${r2(y + h)}H${r2(x + r)}Q${r2(x)} ${r2(y + h)} ${r2(x)} ${r2(y + h - r)}V${r2(y + r)}Q${r2(x)} ${r2(y)} ${r2(x + r)} ${r2(y)}Z`;
  // Rundbogen-Öffnung: unten yb, Kämpfer bei ys
  const arch = (x, yb, w, ys) => `M${r2(x)} ${r2(yb)}V${r2(ys)}Q${r2(x + w / 2)} ${r2(ys - w * 0.75)} ${r2(x + w)} ${r2(ys)}V${r2(yb)}Z`;
  // gestufter Turm um die Mitte cx, Gesamthöhe H; lv = [[ab Höhe, Breite], …, [Spitze]], Höhen über dem Boden
  const steps = (cx, H, lv) => {
    const L = [], Rt = [];
    for (let i = 0; i < lv.length - 1; i++) {
      const [h0, w] = lv[i], h1 = lv[i + 1][0];
      L.push([cx - w / 2, H - h0], [cx - w / 2, H - h1]); Rt.push([cx + w / 2, H - h0], [cx + w / 2, H - h1]);
    }
    return poly(L.concat(Rt.reverse()));
  };
  const ellipse = (cx, cy, rx, ry) => `M${r2(cx - rx)} ${r2(cy)}a${rx} ${ry} 0 1 0 ${r2(2 * rx)} 0a${rx} ${ry} 0 1 0 ${r2(-2 * rx)} 0z`;
  // spitz zulaufendes Rotorblatt vom Mittelpunkt aus
  const blade = (cx, cy, len, deg) => {
    const a = deg * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    return poly([[cx + nx * 2.2, cy + ny * 2.2], [cx + ux * len + nx * 0.4, cy + uy * len + ny * 0.4],
      [cx + ux * len - nx * 0.4, cy + uy * len - ny * 0.4], [cx - nx * 2.2, cy - ny * 2.2]]);
  };

  // Schiefer Turm von Pisa (Meter): aufrecht gezeichnet, dann um 4° gekippt
  function pisa() {
    const a = 4 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const rot = pts => poly(pts.map(([x, y]) => [x * c - y * s, x * s + y * c]));
    const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    let body = rot(rect(-7.75, -48.5, 15.5, 48.5));
    for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) body += ' ' + rot(rect(-6.4 + i * 2.7, -9.8 - 6.6 * k - 4.6, 1.7, 4.6));
    let bell = rot(rect(-5.6, -56.2, 11.2, 7.7));
    for (let i = 0; i < 3; i++) bell += ' ' + rot(rect(-4.4 + i * 3.2, -54.6, 2, 4.4));
    const ledges = [];
    for (let k = 0; k <= 6; k++) ledges.push(rot(rect(-8.2, -9 - 6.6 * k - 0.7, 16.4, 0.7)));
    return [body, bell, ...ledges];
  }

  window.GROESSEN_DINGE.push(
    // ---------- Bauwerke ----------
    { name: 'Big Ben (Elizabeth Tower)', size: 96, dim: 'h', word: 'hoch', rule: EV,   // Meter
      d: [R(0, 40, 12, 56) + ' ' + R(2.6, 46, 1.4, 46) + ' ' + R(8, 46, 1.4, 46),
        R(-1, 24, 14, 16) + ' ' + circle(6, 32, 4.4),
        bar(6, 32, 6, 28.8, 0.6), bar(6, 32, 8.4, 32, 0.6),
        R(0, 16, 12, 8) + ' ' + arch(1.6, 23, 2.4, 19.5) + ' ' + arch(4.8, 23, 2.4, 19.5) + ' ' + arch(8, 23, 2.4, 19.5),
        poly([[-0.5, 16], [3, 7], [6, 0], [9, 7], [12.5, 16]]),
        poly([[-1, 24], [-0.5, 17], [0, 24]]), poly([[12, 24], [12.5, 17], [13, 24]])] },
    { name: 'Schiefer Turm von Pisa', size: 56.7, dim: 'h', word: 'hoch (höhere Seite)', rule: EV, d: pisa() },
    { name: 'Empire State Building (mit Antenne)', size: 443.2, dim: 'h', word: 'hoch', rule: EV,   // Meter
      d: [steps(64.5, 443.2, [[0, 129], [24, 104], [90, 92], [125, 70], [250, 62], [320, 46], [350, 30], [373, 18], [381, 10], [410, 4], [425, 1.6], [443.2]])
        + [-28, -18, -8, 2, 12, 22].map(dx => ' ' + R(64.5 + dx, 198.2, 3, 115)).join('')] },
    { name: 'Petronas Towers', size: 451.9, dim: 'h', word: 'hoch', rule: EV,   // Meter
      d: [23, 127].map(cx => steps(cx, 451.9, [[0, 46], [300, 40], [350, 34], [375, 28], [392, 22], [402, 14], [420, 6], [432, 2], [451.9]]))
        .concat([R(46, 275.9, 58, 5), bar(75, 280.9, 50, 331.9, 2), bar(75, 280.9, 100, 331.9, 2)]) },
    { name: 'Kolosseum in Rom', size: 48, dim: 'h', word: 'hoch', rule: EV,   // Meter, 189 m lang
      d: [(() => {
        let d = poly([[0, 48], [0, 22], [10, 22], [16, 18], [30, 18], [34, 14], [48, 13], [54, 6], [60, 0], [189, 0], [189, 48]]);
        for (let x = 3; x + 4.2 <= 187; x += 7) {
          d += ' ' + arch(x, 46, 4.2, 40.5) + ' ' + arch(x, 35, 4.2, 30);
          if (x >= 38) d += ' ' + arch(x, 24, 4.2, 19);
        }
        for (let x = 66; x < 184; x += 14) d += ' ' + R(x, 5, 2.2, 3);
        return d;
      })()] },
    { name: 'Opernhaus Sydney', size: 183, dim: 'w', word: 'lang', rule: EV,   // Meter, höchstes Dach 67 m
      d: [R(0, 50, 183, 17) + ' ' + R(8, 56, 167, 1.5),
        'M60 50Q66 10 92 0Q88 26 100 50Z', 'M92 50Q100 18 124 8Q118 30 128 50Z', 'M120 50Q128 26 148 18Q144 36 152 50Z',
        'M30 50Q34 30 52 22Q50 36 62 50Z', 'M10 50Q14 38 28 34Q26 42 34 50Z'] },
    { name: 'Taj Mahal', size: 73, dim: 'h', word: 'hoch', rule: EV,   // Meter
      d: [R(0, 66, 95, 7),
        R(18, 40, 59, 26) + ' ' + arch(40.5, 66, 14, 50) + ' ' + arch(23, 64, 7, 56) + ' ' + arch(65, 64, 7, 56) + ' ' + arch(23, 51, 7, 45) + ' ' + arch(65, 51, 7, 45),
        R(36, 30, 23, 10), 'M36 30C30 18 40 10 47.5 4C55 10 65 18 59 30Z', bar(47.5, 5, 47.5, 0, 0.9),
        R(20.5, 36, 7, 4), circle(24, 35, 3.6), R(67.5, 36, 7, 4), circle(71, 35, 3.6),
        R(2, 30, 4, 36), 'M1 30L4 23L7 30Z', R(1, 44, 6, 1.2), R(1, 56, 6, 1.2),
        R(89, 30, 4, 36), 'M88 30L91 23L94 30Z', R(88, 44, 6, 1.2), R(88, 56, 6, 1.2)] },
    { name: 'Ulmer Münster', size: 161.5, dim: 'h', word: 'hoch', rule: EV,   // Meter, höchster Kirchturm der Welt
      d: [poly([[0, 161.5], [0, 121.5], [6, 115], [15, 121.5], [15, 61.5], [18, 61.5], [18, 31.5], [26, 0], [34, 31.5], [34, 61.5], [37, 61.5], [37, 121.5], [46, 115], [52, 121.5], [52, 161.5]])
        + ' ' + arch(20, 161.5, 12, 146) + ' ' + arch(23, 108, 6, 88) + ' ' + arch(23.5, 57, 5, 42) + ' ' + poly([[25, 29], [26, 10], [27, 29]])
        + ' ' + arch(4, 150, 6, 136) + ' ' + arch(42, 150, 6, 136)] },
    { name: 'Christus-Statue in Rio (mit Sockel)', size: 38, dim: 'h', word: 'hoch',   // Meter, Armspanne 28 m
      d: [R(10, 30, 8, 8), poly([[10.5, 30], [11.6, 12], [11, 9.2], [17, 9.2], [16.4, 12], [17.5, 30]]),
        'M0 7.4Q0 6 1.5 6L26.5 6Q28 6 28 7.4Q28 8.6 26.5 8.8L17 9.8L11 9.8L1.5 8.8Q0 8.6 0 7.4Z', circle(14, 2, 2), R(13.2, 3.4, 1.6, 3)] },
    { name: 'Space Needle in Seattle', size: 184, dim: 'h', word: 'hoch',   // Meter
      d: ['M0 184Q12 120 17 69Q14 50 11 36L-1 36L-1 26L41 26L41 36L29 36Q26 50 23 69Q28 120 40 184L34 184Q24 130 20 100Q16 130 6 184Z',
        'M5 26L18 16L22 16L35 26Z', 'M19.3 16L19.8 0L20.2 0L20.7 16Z'] },
    { name: 'CN Tower in Toronto', size: 553.3, dim: 'h', word: 'hoch',   // Meter
      d: [poly([[6, 553.3], [17, 223], [27, 223], [38, 553.3]]), 'M0 210L44 210L40 223L4 223Z', 'M4 199L40 199L44 210L0 210Z',
        R(19, 105, 6, 95), R(17, 101, 10, 8), poly([[19.5, 105], [21.6, 0], [22.4, 0], [24.5, 105]])] },
    { name: 'Windrad (Enercon E-126)', size: 198.5, dim: 'h', word: 'hoch (mit Rotor)',   // Meter: Nabe 135 m, Rotor 127 m
      d: [poly([[47.75, 198.5], [53, 63.5], [57, 63.5], [62.25, 198.5]]), ellipse(55, 63.5, 8, 5.5),
        blade(55, 63.5, 63.5, -90), blade(55, 63.5, 63.5, 30), blade(55, 63.5, 63.5, 150)] },
    { name: 'Saturn-V-Rakete', size: 110.6, dim: 'h', word: 'hoch',   // Meter, 10,1 m dick
      d: [R(4.45, 68.6, 10.1, 37.4), poly([[4.45, 96], [0.3, 108], [0.3, 110], [4.45, 105]]), poly([[14.55, 96], [18.7, 108], [18.7, 110], [14.55, 105]]),
        poly([[5.6, 106], [4.9, 110.6], [8.1, 110.6], [7.5, 106]]), poly([[11.5, 106], [10.9, 110.6], [14.1, 110.6], [13.4, 106]]),
        R(4.45, 43.6, 10.1, 25), poly([[4.45, 43.6], [6.2, 39], [6.2, 25.6], [12.8, 25.6], [12.8, 39], [14.55, 43.6]]),
        poly([[6.2, 25.6], [7.55, 21], [7.55, 14.6], [11.45, 14.6], [11.45, 21], [12.8, 25.6]]),
        poly([[7.55, 14.6], [9.0, 11], [10.0, 11], [11.45, 14.6]]), R(9.1, 1, 0.8, 10.2), poly([[9, 1.2], [9.5, 0], [10, 1.2]])] },

    // ---------- Gegenstände und Fahrzeuge ----------
    { name: 'Getränkedose (0,33 l)', size: 0.115, dim: 'h', word: 'hoch', rule: EV,   // Millimeter
      d: ['M3 115Q0 115 0 110L0 14Q0 10 4 7L8 4L8 1Q8 0 10 0L56 0Q58 0 58 1L58 4L62 7Q66 10 66 14L66 110Q66 115 63 115Z M2 18H64V19.5H2Z'] },
    { name: 'Tischtennisplatte', size: 2.74, dim: 'w', word: 'lang',   // Zentimeter
      d: [R(0, 15.25, 274, 2.6), R(136, 0, 2, 15.5), R(30, 17.85, 4, 73.4), R(240, 17.85, 4, 73.4), bar(32, 56, 242, 56, 2.4),
        circle(32, 88, 3.2), circle(242, 88, 3.2)] },
    { name: 'Fußballtor (außen gemessen)', size: 7.56, dim: 'w', word: 'breit',   // Zentimeter, innen 7,32 × 2,44 m
      d: [R(0, 0, 12, 256), R(744, 0, 12, 256), R(0, 0, 756, 12)] },
    { name: 'Europalette', size: 1.2, dim: 'w', word: 'lang',   // Millimeter
      d: [R(0, 0, 1200, 21), R(0, 23, 1200, 21), R(0, 44, 145, 78), R(527.5, 44, 145, 78), R(1055, 44, 145, 78), R(0, 122, 1200, 22)] },
    { name: 'Schiffscontainer (20 Fuß)', size: 6.058, dim: 'w', word: 'lang', rule: EV,   // Zentimeter
      d: [R(0, 0, 605.8, 259.1) + Array.from({ length: 28 }, (_, i) => ' ' + R(24 + i * 20.4, 18, 4, 223)).join('')
        + ' ' + R(6, 6, 12, 8) + ' ' + R(587.8, 6, 12, 8) + ' ' + R(6, 245, 12, 8) + ' ' + R(587.8, 245, 12, 8)] },
    { name: 'Zauberwürfel', size: 0.057, dim: 'w', word: 'breit', rule: EV,   // Millimeter
      d: [RR(0, 0, 57, 57, 4) + [0, 1, 2].flatMap(r => [0, 1, 2].map(c => ' ' + RR(3.5 + c * 17, 3.5 + r * 17, 16, 16, 2))).join('')] },
    { name: 'Klemmbaustein (2 × 4)', size: 0.0318, dim: 'w', word: 'lang',   // Millimeter
      d: [R(0, 1.7, 31.8, 9.6), ...[0, 1, 2, 3].map(i => R(1.5 + i * 8, 0, 4.8, 1.8))] },
    { name: 'Schallplatte (LP)', size: 0.302, dim: 'w', word: 'Durchmesser', rule: EV,   // Millimeter
      d: [circle(151, 151, 151) + ' ' + circle(151, 151, 122) + ' ' + circle(151, 151, 119.5) + ' ' + circle(151, 151, 50), circle(151, 151, 3.6)] },
    { name: 'CD', size: 0.12, dim: 'w', word: 'Durchmesser', rule: EV,   // Millimeter
      d: [circle(60, 60, 60) + ' ' + circle(60, 60, 23) + ' ' + circle(60, 60, 21.5) + ' ' + circle(60, 60, 7.5)] },
    { name: 'Bowling-Kegel', size: 0.381, dim: 'h', word: 'hoch', rule: EV,   // Millimeter
      d: ['M86 381Q120.5 321 121 267Q118.5 191 90.5 141Q80.5 119 84.5 91Q94.5 51 82.5 16Q72.5 0 60.5 0Q48.5 0 38.5 16Q26.5 51 36.5 91Q40.5 119 30.5 141Q2.5 191 0 267Q0.5 321 35 381Z M41 124H80V128H41Z M41 131H80V135H41Z'] },
    { name: 'Tennisschläger', size: 0.686, dim: 'w', word: 'lang', rule: EV,   // Zentimeter
      d: [ellipse(52.6, 13, 16, 13) + ' ' + ellipse(52.6, 13, 14.4, 11.4),
        ...[-8, -4, 0, 4, 8].map(dy => { const hw = 14.4 * Math.sqrt(1 - (dy / 11.4) ** 2); return R(52.6 - hw, 13 + dy - 0.15, 2 * hw, 0.3); }),
        ...[-10, -5, 0, 5, 10].map(dx => { const hh = 11.4 * Math.sqrt(1 - (dx / 14.4) ** 2); return R(52.6 + dx - 0.15, 13 - hh, 0.3, 2 * hh); }),
        poly([[20, 11.6], [37.6, 6.4], [38.4, 8.2], [24, 12.4], [24, 13.6], [38.4, 17.8], [37.6, 19.6], [20, 14.4]]),
        RR(0, 11.3, 22, 3.4, 1), R(0, 10.9, 1.5, 4.2)] },
    { name: 'Englische Telefonzelle', size: 2.51, dim: 'h', word: 'hoch', rule: EV,   // Zentimeter
      d: [R(0, 236, 91, 15), R(4, 30, 83, 206) + ' ' + R(10, 34, 71, 6)
        + [0, 1, 2].flatMap(c => [0, 1, 2, 3, 4, 5, 6, 7].map(r => ' ' + R(14 + c * 22, 46 + r * 22, 19, 18))).join(''),
        'M2 30Q2 14 45.5 8Q89 14 89 30Z', 'M40 8L45.5 0L51 8Z'] },
    { name: 'Konzertflügel', size: 2.74, dim: 'w', word: 'lang',   // Zentimeter
      d: [R(0, 52, 274, 32), poly([[36, 52], [270, 52], [236, 0]]),
        R(8, 84, 9, 69), R(250, 84, 9, 69), R(118, 84, 8, 56), R(112, 140, 20, 4), R(24, 40, 22, 12)] },
    { name: 'Zimmertür', size: 1.985, dim: 'h', word: 'hoch', rule: EV,   // Zentimeter
      d: [R(0, 0, 86, 198.5) + ' ' + R(10, 12, 66, 80) + ' ' + R(12, 14, 62, 76) + ' ' + R(10, 108, 66, 80) + ' ' + R(12, 110, 62, 76)
        + ' ' + R(68, 97, 13, 2.6) + ' ' + R(73, 103, 2, 4)] },
    { name: 'Ziegelstein (Normalformat)', size: 0.24, dim: 'w', word: 'lang',   // Millimeter
      d: [RR(0, 0, 240, 71, 3)] },
    { name: 'Waschmaschine', size: 0.85, dim: 'h', word: 'hoch', rule: EV,   // Zentimeter
      d: [RR(0, 0, 60, 85, 2) + ' ' + R(2, 12, 56, 0.8) + ' ' + R(4, 3, 18, 6.5) + ' ' + circle(48, 6.2, 3.4)
        + ' ' + circle(30, 46, 19) + ' ' + circle(30, 46, 16) + ' ' + circle(30, 46, 12.5)] },
    { name: 'Schach-König (Turniergröße)', size: 0.095, dim: 'h', word: 'hoch',   // Millimeter
      d: ['M0 95L48 95L48 90Q46 86 40 85L36 82Q33 80 35 77L31 75Q28 62 30 46L34 44L35 41L30 40Q37 34 33 25L27 24L27 20L21 20L21 24L15 25Q11 34 18 40L13 41L14 44L18 46Q20 62 17 75L13 77Q15 80 12 82L8 85Q2 86 0 90Z',
        'M22.5 20V11H18V8H22.5V0H25.5V8H30V11H25.5V20Z'] },
    { name: 'Weinflasche (0,75 l)', size: 0.3, dim: 'h', word: 'hoch', rule: EV,   // Millimeter
      d: ['M2 300Q0 300 0 297L0 112Q0 92 14 80Q23 72 23 58L23 10L22 10L22 2Q22 0 24 0L51 0Q53 0 53 2L53 10L52 10L52 58Q52 72 61 80Q75 92 75 112L75 297Q75 300 73 300Z M7 172H68V238H7Z'] },
    { name: 'Glühbirne', size: 0.105, dim: 'h', word: 'hoch',   // Millimeter
      d: ['M19 77Q19 66 10 56Q0 44 0 30Q0 0 30 0Q60 0 60 30Q60 44 50 56Q41 66 41 77Z', R(17, 77, 26, 3),
        R(17, 81, 26, 3.4), R(17.5, 85.5, 25, 3.4), R(18, 90, 24, 3.4), R(19, 94.5, 22, 3.4), poly([[23, 98.6], [37, 98.6], [33, 105], [27, 105]])] },
    { name: 'Smart fortwo', size: 2.695, dim: 'w', word: 'lang', rule: EV,   // Zentimeter
      d: ['M2 124L2 100L10 36Q14 10 44 6L148 4Q172 6 196 36L232 66Q264 74 268 94L268 124L262 124A33 33 0 0 0 196 124L75 124A33 33 0 0 0 9 124Z M22 40Q24 16 46 14L100 14L100 58L20 58Z M108 14L144 14Q166 16 186 42L196 58L108 58Z',
        circle(42, 125.5, 30) + ' ' + circle(42, 125.5, 12), circle(229, 125.5, 30) + ' ' + circle(229, 125.5, 12)] },
    { name: 'Londoner Doppeldeckerbus', size: 4.39, dim: 'h', word: 'hoch', rule: EV,   // Dezimeter
      d: ['M0 38L0 4Q0 0 5 0L106 0Q112.3 0 112.3 6L112.3 38L97.5 38A5.5 5.5 0 0 0 86.5 38L29.5 38A5.5 5.5 0 0 0 18.5 38Z'
        + Array.from({ length: 7 }, (_, i) => ' ' + R(4 + i * 14.5, 4, 12.5, 10)).join('') + ' ' + R(106, 4, 4.5, 10)
        + Array.from({ length: 6 }, (_, i) => ' ' + R(4 + i * 14.5, 19, 12.5, 10)).join('') + ' ' + R(99, 18, 7, 18) + ' ' + R(108, 18, 3, 12),
        circle(24, 38.9, 5) + ' ' + circle(24, 38.9, 2), circle(92, 38.9, 5) + ' ' + circle(92, 38.9, 2)] },
  );
})();
