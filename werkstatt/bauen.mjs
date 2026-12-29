// Erzeugt alle Grafiken in ../bilder aus den Projekten nebenan. Aufruf: python3 lade.py && node bauen.mjs
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';
import os from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';

const HIER = import.meta.dirname;
const NACHBAR = (p) => path.resolve(HIER, '../..', p);
async function lade(root, datei) {
  const { createServer } = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')));
  const s = await createServer({
    root, configFile: false, appType: 'custom', logLevel: 'error', cacheDir: path.join(os.tmpdir(), 'werkstatt-vite'),
    server: { middlewareMode: true, fs: { strict: false }, ws: false }, optimizeDeps: { noDiscovery: true },
    esbuild: { jsx: 'automatic' },
  });
  return [await s.ssrLoadModule(datei), () => s.close()];
}

const MONO = "ui-monospace,'SF Mono',Menlo,Consolas,monospace";
const SANS = "Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "'Iowan Old Style',Palatino,Georgia,serif";
const JF = ['#38bdf8', '#f59e0b', '#a3e635', '#f472b6', '#a78bfa', '#2dd4bf'];
const r1 = (v) => String(Math.round(v * 10) / 10);
const r4 = (v) => String(Math.round(v * 1e4) / 1e4);

/** Attribut mit SMIL-Animation; im Standbild nur der Ruhewert. */
let still = false;
function anim(attr, werte, zeiten, dauer, ruhe, modus = 'linear') {
  if (still) return '';
  const w = [], z = [];
  werte.forEach((v, i) => { if (i && i < werte.length - 1 && v === werte[i - 1] && v === werte[i + 1]) return; w.push(v); z.push(r4(Math.min(1, zeiten[i] / dauer))); });
  z[0] = '0';
  if (modus === 'linear' && z.at(-1) !== '1') { w.push(w.at(-1)); z.push('1'); }
  return `<animate attributeName="${attr}" dur="${r1(dauer)}s" repeatCount="indefinite" calcMode="${modus}" keyTimes="${z.join(';')}" values="${w.join(';')}"/>`;
}
let kachel = null; // Ausschnitt [x, y, b, h] für die kleinen Bilder im Profil
// Das Profil ist englisch (Banner und Kacheln), die großen Bilder stehen in deutschen READMEs.
const text = (de, en) => (kachel ? en : de);
const SCHRITTE_EN = {
  'Vorposition Tisch': 'Approach table', 'Zum Werkstück': 'Move to workpiece', 'Greifer schließen': 'Close gripper',
  'Anheben': 'Lift workpiece', 'Zur Maschine': 'Move to machine', 'Einlegen': 'Insert workpiece', 'Greifer öffnen': 'Open gripper',
  'Rückzug': 'Retract', 'Ausfahren → Grundstellung': 'Return to home', 'Bearbeitung abwarten': 'Wait for machining',
};
const schrittName = (s) => {
  if (kachel && !SCHRITTE_EN[s]) throw new Error(`Schritt ohne Übersetzung: ${s}`);
  return text(s, SCHRITTE_EN[s]);
};
const svg = (w, h, titel, inhalt) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${kachel ? kachel.join(' ') : `0 0 ${w} ${h}`}" width="${kachel ? kachel[2] : w}" height="${kachel ? kachel[3] : h}" role="img"><title>${titel}</title><clipPath id="r"><rect ${kachel ? `x="${kachel[0]}" y="${kachel[1]}" width="${kachel[2]}" height="${kachel[3]}" rx="22"` : `width="${w}" height="${h}" rx="14"`}/></clipPath><g clip-path="url(#r)">${inhalt}</g></svg>`;

function kamera(auge, ziel, brenn, cx, cy) {
  const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = n(ziel.map((v, i) => v - auge[i])), re = n(kreuz(f, [0, 0, 1])), ob = kreuz(re, f);
  const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return (p) => { const v = p.map((x, i) => x - auge[i]), z = Math.max(0.15, d(v, f)); return [cx + (brenn * d(v, re)) / z, cy - (brenn * d(v, ob)) / z, brenn / z]; };
}
const pt = (p) => `${r1(p[0])},${r1(p[1])}`;
const linie = (ps) => 'M' + ps.map(pt).join('L');

function boden(K, x0, x1, y0, y1, s) {
  let d = '';
  for (let x = x0; x <= x1 + 1e-6; x += s) d += linie([K([x, y0, 0]), K([x, y1, 0])]);
  for (let y = y0; y <= y1 + 1e-6; y += s) d += linie([K([x0, y, 0]), K([x1, y, 0])]);
  return `<path d="${d}" stroke="#243044" stroke-width="1.5" fill="none"/>`;
}

/** Roboter aus runden Gliedern, animiert über alle Stellungen. */
function roboter(K, glieder, qs, zeiten, dauer, ruheIdx, farben) {
  const G = qs.map(glieder);
  const teile = [];
  const nL = G[0].links.length;
  const strich = (i, farbe, k, plus, versatz = 0, opt = '') => {
    const ds = G.map((g) => { const [a, b] = g.links[i]; const A = K(a), B = K(b); const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l; if (ny > 0 || (Math.abs(ny) < 1e-3 && nx > 0)) { nx = -nx; ny = -ny; } const w = g.links[i][2] * (A[2] + B[2]) * versatz; return linie([[A[0] + nx * w, A[1] + ny * w], [B[0] + nx * w, B[1] + ny * w]]); });
    const ws = G.map((g) => { const [a, b, r] = g.links[i]; return r1(r * (K(a)[2] + K(b)[2]) * k + plus); });
    return `<path d="${ds[ruheIdx]}" stroke="${farbe}" stroke-width="${ws[ruheIdx]}" stroke-linecap="round" fill="none" ${opt}>${anim('d', ds, zeiten, dauer)}${anim('stroke-width', ws, zeiten, dauer)}</path>`;
  };
  const gelenk = (j) => {
    const P = G.map((g) => { const [p, r] = g.gelenke[j]; const q = K(p); return [r1(q[0]), r1(q[1]), r1(q[2] * r)]; });
    const R = P[ruheIdx];
    const a = anim('cx', P.map((p) => p[0]), zeiten, dauer) + anim('cy', P.map((p) => p[1]), zeiten, dauer);
    const f = farben ? farben[j] : ['#f59e0b'];
    const fa = farben ? anim('stroke', f, zeiten, dauer) : '';
    return `<circle cx="${R[0]}" cy="${R[1]}" r="${R[2]}" fill="#2b3139" stroke="${f[Math.min(ruheIdx, f.length - 1)]}" stroke-width="6">${a}${anim('r', P.map((p) => p[2]), zeiten, dauer)}${fa}</circle>`;
  };
  for (let i = 0; i < nL; i++) {
    const dunkel = i === 0 || i === nL - 1;
    teile.push(strich(i, '#0b1017', 1, 7));
    teile.push(strich(i, dunkel ? '#4b5563' : '#a3adba', 1, 0));
    if (!dunkel) teile.push(strich(i, '#e4e8ee', 0.62, 0, 0.16));
    if (i === 2) teile.push(gelenk(0));
    if (i === 3) teile.push(gelenk(1));
    if (i === 5) teile.push(gelenk(2));
  }
  return teile.join('');
}

// ---------------------------------------------------------------- Banner
function banner(S) {
  const { striche, frames, rueck, dauer } = S.schreiben();
  const W = 1200, H = 480, SZ = 404;
  const K = kamera([4.3, -0.75, 1.35], [0.75, 0.0, 0.86], 1700, 600, 214);
  const halt = 6, ende = dauer + halt, gesamt = ende + 1.2;
  const t = [...frames.map((f) => f.t), ende, ...rueck.map((f) => f.t + halt)];
  const mit = (f) => { const v = frames.map(f); return [...v, v.at(-1), ...rueck.map(f)]; };
  const schrift = striche.map((s, i) => {
    const d = linie(s.p.map(K)), dicke = s.p.reduce((a, p) => a + K(p)[2], 0) / s.p.length * 0.098;
    const auf = [...frames.map((f) => r1(1000 * (1 - f.ist[i]))), '0', ...rueck.map(() => '0')];
    const da = [...frames.map((f) => (f.ist[i] > 0 ? '1' : '0')), '1', ...rueck.map((_, j) => String(Math.max(0, r1(1 - j / 12))))];
    return {
      plan: `<path d="${d}" stroke="${JF[s.buchstabe]}" stroke-width="2.5" stroke-dasharray="3 8" stroke-linecap="round" fill="none" opacity=".9"/>`,
      tinte: `<path d="${d}" pathLength="1000" stroke="${JF[s.buchstabe]}" stroke-width="${r1(dicke)}" stroke-dasharray="1000 2000" stroke-linecap="round" stroke-linejoin="round" fill="none">${anim('stroke-dashoffset', auf, t, gesamt)}${anim('opacity', da, t, gesamt)}</path>`,
    };
  });
  // Gelenkwinkel als Kurven, wie im Diagramm von RoboSim
  const x0 = 70, x1 = W - 34, yo = SZ + 13, yu = H - 13;
  const X = (z) => x0 + ((x1 - x0) * z) / dauer;
  const kurven = JF.map((c, k) => {
    const v = frames.map((f) => f.q[k]), lo = Math.min(...v), hi = Math.max(...v);
    return `<path d="${linie(frames.map((f) => [X(f.t), yu - ((f.q[k] - lo) / (hi - lo || 1)) * (yu - yo)]))}" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" fill="none"/>`;
  }).join('');
  const namen = JF.map((c, k) => `<text x="${k % 2 ? 40 : 14}" y="${SZ + 24 + Math.floor(k / 2) * 21}" font-family="${MONO}" font-size="16" font-weight="700" fill="${c}">J${k + 1}</text>`).join('');
  const lauf = [...frames.map((f) => r1(X(f.t))), r1(x1), ...rueck.map((_, j) => r1(x1 + ((x0 - x1) * (j + 1)) / rueck.length))];
  const kopf = `<line x1="${r1(x1)}" x2="${r1(x1)}" y1="${SZ + 8}" y2="${H - 8}" stroke="#e2e8f0" stroke-width="2.5">${anim('x1', lauf, t, gesamt)}${anim('x2', lauf, t, gesamt)}</line>`;
  const inhalt = `<rect width="${W}" height="${H}" fill="#0b1017"/>${boden(K, -2, 2.6, -3.2, 3.2, 0.4)}`
    + roboter(K, S.glieder, mit((f) => f.q), t, gesamt, frames.length - 1)
    + schrift.map((s) => s.plan).join('') + schrift.map((s) => s.tinte).join('')
    + `<rect y="${SZ}" width="${W}" height="${H - SZ}" fill="#141c28"/><path d="M0 ${SZ}H${W}" stroke="#2f3d55" stroke-width="1.5"/>${kurven}${namen}${kopf}`;
  return svg(W, H, 'An industrial robot writes the name Jonas, with its six joint angles plotted below', inhalt);
}

// ---------------------------------------------------------------- RoboSim
function robosim(S) {
  const { frames, schritte, hindernisse, maschine } = S.beladen();
  const W = 1200, H = 600, T = frames.at(-1).t;
  const K = kamera([-2.3, -4.9, 2.9], [0.5, -0.15, 0.85], 1200, 430, 300);
  const t = frames.map((f) => f.t), ruhe = Math.round(frames.length * 0.47);
  const ecken = (c, s) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [c[0] + (i & 1 ? 0.5 : -0.5) * s[0], c[1] + (i & 2 ? 0.5 : -0.5) * s[1], c[2] + (i & 4 ? 0.5 : -0.5) * s[2]]);
  // sichtbare Flächen von der Kamera (links vorne oben)
  const kasten = (c, s, f, o = 1, rand = '#0b1017') => {
    const e = ecken(c, s).map(K), fl = (a, k) => `<path d="${linie(a.map((i) => e[i]))}Z" fill="${k}" stroke="${rand}" stroke-width="1.5" stroke-linejoin="round"/>`;
    return `<g opacity="${o}">${fl([0, 2, 6, 4], f[0])}${fl([0, 1, 5, 4], f[1])}${fl([4, 5, 7, 6], f[2])}</g>`;
  };
  const m = hindernisse[0].position, teil = (n) => { const p = maschine.find((q) => q.label === n); return [p.c.map((v, i) => v + m[i]), p.s]; };
  const grau = ['#33425c', '#2a374e', '#43546f'];
  const tisch = hindernisse.find((h) => h.kind === 'table'), spann = hindernisse.find((h) => h.kind === 'workpiece');
  // Werkstück: liegt, hängt am Greifer, liegt in der Maschine
  let letzt = frames.find((f) => f.carried).tcp;
  const ws = frames.map((f) => { if (f.carried) letzt = f.tcp; const p = K([letzt[0], letzt[1], letzt[2] - 0.05]); return [p[0], p[1], p[2] * 0.13]; });
  const wd = ws.map((p) => linie([[p[0] - p[2] / 4, p[1]], [p[0] + p[2] / 4, p[1]]]));
  const werk = `<path d="${wd[ruhe]}" stroke="#7dd3fc" stroke-width="${r1(ws[ruhe][2])}" fill="none">${anim('d', wd, t, T)}</path>`;
  const warm = { ok: '#38bdf8', warning: '#f59e0b' };
  let bahn = '', i0 = 0;
  frames.forEach((f, i) => { if (i === frames.length - 1 || frames[i + 1].level !== f.level) { bahn += `<path d="${linie(frames.slice(i0, i + 2).map((g) => K(g.tcp)))}" stroke="${warm[f.level] ?? '#f97316'}" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`; i0 = i + 1; } });
  const amp = (u) => (u < 0.5 ? '#22c55e' : u < 0.8 ? '#f59e0b' : '#ef4444');
  const farben = [1, 2, 4].map((j) => frames.map((f) => amp(f.util[j])));
  const px = 905;
  const balken = JF.map((c, j) => {
    const y = 172 + j * 62, w = frames.map((f) => r1(Math.min(1, f.util[j]) * 170));
    return `<text x="${px}" y="${y + 8}" font-family="${MONO}" font-size="26" font-weight="700" fill="${c}">J${j + 1}</text><rect x="${px + 52}" y="${y - 10}" width="200" height="18" rx="4" fill="#0b1017"/><rect x="${px + 52}" y="${y - 10}" width="${w[ruhe]}" height="18" rx="4" fill="${c}">${anim('width', w, t, T)}</rect>`;
  }).join('');
  const schritt = schritte.map((s, k) => {
    const an = frames.map((f) => (f.step === k ? '1' : '0')); if (!an.includes('1')) return '';
    return `<text x="34" y="60" font-family="${SANS}" font-size="32" font-weight="600" fill="#dbe4f0" opacity="${an[ruhe]}"><tspan fill="#38bdf8" font-family="${MONO}">${k + 1}</tspan><tspan dx="16">${schrittName(s)}</tspan>${anim('opacity', an, t, T, 0, 'discrete')}</text>`;
  }).join('');
  const inhalt = `<rect width="${W}" height="${H}" fill="#0b1017"/>${boden(K, -2.4, 3.2, -2, 2.8, 0.4)}`
    + kasten(...teil('Seitenwand L'), grau) + kasten(...teil('Rückwand'), grau) + kasten(...teil('Maschinenbett'), grau)
    + kasten(spann.position, spann.size, ['#7c8798', '#697487', '#95a0b2'])
    + roboter(K, S.glieder, frames.map((f) => f.q), t, T, ruhe, farben)
    + kasten([tisch.position[0], tisch.position[1], 0.35], tisch.size, ['#4a5a4a', '#3c4a3f', '#627463']) + werk
    + kasten(...teil('Seitenwand R'), ['#7dd3fc', '#7dd3fc', '#7dd3fc'], 0.13, '#e2e8f0') + kasten(...teil('Frontblende'), grau, 0.55) + kasten(...teil('Dach'), grau, 0.75)
    + bahn
    + `<rect x="${px - 35}" width="${W - px + 35}" height="${H}" fill="#141c28"/><path d="M${px - 35} 0V${H}" stroke="#2f3d55" stroke-width="1.5"/><text x="${px}" y="60" font-family="${SANS}" font-size="28" font-weight="600" fill="#dbe4f0">${text('Auslastung', 'Motor load')}</text><text x="${px}" y="96" font-family="${SANS}" font-size="20" fill="#9aa9bf">${text('der sechs Gelenkmotoren', 'of the six joints')}</text>${balken}${schritt}`;
  return svg(W, H, text('RoboSim: Der Roboter belädt eine Werkzeugmaschine, rechts die Auslastung der Gelenke', 'RoboSim: the robot loads a machine tool'), inhalt);
}

// ---------------------------------------------------------------- Ladesession-Explorer
function laden() {
  const D = JSON.parse(readFileSync(path.join(HIER, 'lade.json'), 'utf8'));
  const W = 1200, H = 760, k = 82, cos = Math.cos((51.2 * Math.PI) / 180);
  const P = (lo, la) => [700 + (lo - 5.85) * k * cos, 26 + (55.08 - la) * k];
  const takt = 0.6, halt = 5, n = D.jahre.length, T = n * takt + halt;
  const zeiten = D.jahre.map((_, i) => i * takt);
  const land = D.land.map((r) => linie(r.map(([lo, la]) => P(lo, la))) + 'Z').join('');
  const stufe = (z) => (z < 12 ? 0 : z < 45 ? 1 : z < 150 ? 2 : 3), dick = [3.2, 4.6, 6.6, 10], ton = ['#3987e5', '#5ea2f2', '#f0a24f', '#ffd98a'];
  const an = (i) => (still ? '' : anim('opacity', [...(i ? ['0'] : []), '1'], [...(i ? [0] : []), zeiten[i]], T, 1, 'discrete'));
  let punkte = '';
  for (let s = 0; s < 4; s++) D.jahre.forEach(([j], i) => {
    const d = D.zellen.filter((z) => z[2] === j && stufe(z[3]) === s).map((z) => `M${pt(P(z[1], z[0]))}h0`).join('');
    if (d) punkte += `<path d="${d}" stroke="${ton[s]}" stroke-width="${dick[s]}" stroke-linecap="round" fill="none">${an(i)}</path>`;
  });
  let summe = 0; const max = Math.max(...D.jahre.map((j) => j[1]));
  const bx = 56, bb = 32, by = 640, bh = 250;
  const links = D.jahre.map(([j, z], i) => {
    summe += z;
    const nur = zeiten.length - 1 === i ? an(i) : still ? '' : anim('opacity', i ? ['0', '1', '0'] : ['1', '0'], i ? [0, zeiten[i], zeiten[i + 1]] : [0, zeiten[1]], T, 0, 'discrete');
    const h = Math.max(2, (z / max) * bh);
    const o = i === n - 1 ? 1 : 0;
    return `<g opacity="${o}">${nur}<text x="52" y="160" font-size="132" font-weight="800" letter-spacing="-5" fill="#eef1f8">${j}</text><text x="56" y="236" font-size="44" font-weight="700" fill="#ffd98a">${summe.toLocaleString(text('de-DE', 'en-US'))}</text></g>`
      + `<rect x="${bx + i * bb}" y="${r1(by - h)}" width="${bb - 6}" height="${r1(h)}" rx="3" fill="#7b93ff">${an(i)}</rect>`;
  }).join('');
  const achse = [0, 5, 10, 15].map((i) => `<text x="${bx + i * bb + 13}" y="${by + 32}" font-size="20" text-anchor="middle" fill="#9aa3b5">${D.jahre[i][0]}</text>`).join('');
  return svg(W, H, text('Karte der öffentlichen Ladepunkte in Deutschland, wie sie seit 2010 dazugekommen sind', 'Map of public charging points in Germany, added year by year since 2010'),
    `<rect width="${W}" height="${H}" fill="#0d1118"/><path d="${land}" fill="#1a212d" stroke="#3a4558" stroke-width="1.5" stroke-linejoin="round"/>${punkte}<g font-family="${SANS}">${links}<text x="56" y="272" font-size="22" fill="#9aa3b5">${text('öffentliche Ladepunkte', 'public charging points')}</text><path d="M${bx} ${by + 5}h${n * bb - 6}" stroke="#3a4558" stroke-width="1.5"/>${achse}<text x="56" y="722" font-size="17" fill="#7d879a">${text('Heutiger Bestand nach Jahr der Inbetriebnahme. Stand 12.11.2026', 'Points in service today, by year commissioned. As of 12 Nov 2026')}, Bundesnetzagentur.de</text></g>`);
}

// ---------------------------------------------------------------- Hotel Agent Lab
function hotel(Art, Figur, zuText, h) {
  const TAG = { 1: '#fbf3e4', 2: '#ead6b5', 3: '#d5b88d', 4: '#b08f64', 5: '#7a5a3a', 6: '#4d3826', glow: '#ffe2a0', water: '#d9cdb7', leaf: '#a9a27b' };
  const NACHT = { 1: '#2b221a', 2: '#3b2f23', 3: '#57442f', 4: '#8a6c49', 5: '#b7946a', 6: '#dcc3a0', glow: '#ffcf7a', water: '#33302a', leaf: '#6d6a4c' };
  const f = (s, m) => s.replace(/var\(--art-(\w+)\)/g, (_, k) => m[k]).replace(/var\(--color-brass\)/g, '#86591a').replace(/var\(--color-(ok|blue)\)/g, '#4c6b37');
  const innen = (s) => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const W = 1200, H = 560, T = 16;
  const szene = (night) => `<g transform="translate(124 -42) scale(2.069 2.069) translate(0 14)">${innen(f(zuText(h(Art.HotelScene, { night })), night ? NACHT : TAG))}</g>`;
  const zeig = (von, bis) => (still ? '' : anim('opacity', ['0', '0', '1', '1', '0', '0'], [0, von, von + 0.35, bis, bis + 0.35, T], T));
  const figur = (dep, seed, x, y, s, spiegel) => `<g transform="translate(${x} ${y}) scale(${spiegel ? -s : s} ${s})">${innen(f(zuText(h(Figur.StaffFigure, { department: dep, seed })), TAG))}</g>`;
  const blase = (x, y, zeilen, seite, von, bis, ruhe) => {
    const w = Math.max(...zeilen.map((z) => z.length)) * 14.2 + 48, hh = zeilen.length * 35 + 32, X = seite === 'r' ? x - w : x;
    const zx = seite === 'r' ? X + w - 58 : X + 34;
    return `<g opacity="${ruhe ? 1 : 0}">${zeig(von, bis)}<path d="M${zx} ${y + hh - 4}l${seite === 'r' ? 30 : -6} 30l${seite === 'r' ? -4 : 30} -30z" fill="${seite === 'r' ? '#7a5232' : '#fffbf4'}"/><rect x="${r1(X)}" y="${y}" width="${r1(w)}" height="${hh}" rx="18" fill="${seite === 'r' ? '#7a5232' : '#fffbf4'}"/>${zeilen.map((z, i) => `<text x="${r1(X + 24)}" y="${y + 43 + i * 35}" font-family="${SERIF}" font-size="28" fill="${seite === 'r' ? '#fffaf1' : '#2e241a'}">${z}</text>`).join('')}</g>`;
  };
  const nacht = still ? '' : anim('opacity', ['0', '0', '1', '1', '0'], [0, 7.4, 9, 15.2, T], T);
  return svg(W, H, text('Hotel Agent Lab: Ein Gast fragt nach dem Frühstück, der KI-Agent antwortet', 'Hotel Agent Lab: a guest and the receptionist in front of the hotel'),
    `<rect width="${W}" height="${H}" fill="#f5eee2"/>${szene(false)}<g opacity="0">${nacht}<rect width="${W}" height="${H}" fill="#1b1612"/>${szene(true)}</g>`
    + figur('guest', 0, kachel ? 205 : 40, 318, 4.1) + figur('front_desk', 2, kachel ? 995 : 1160, 318, 4.1, true)
    + (kachel ? '' : blase(48, 176, ['Kommen wir Samstag um', 'halb elf noch ans Frühstück?'], 'l', 0.6, 6.9, true)
    + blase(1152, 176, ['Ja, samstags gibt es das', 'Buffet bis 11 Uhr.'], 'r', 2.6, 6.9, true)
    + blase(48, 176, ['Ich komme nicht mehr', 'in mein Zimmer.'], 'l', 9.3, 15, false)
    + blase(1152, 176, ['Da hole ich jemanden', 'vom Team dazu.'], 'r', 11.3, 15, false)));
}

// ----------------------------------------------------------------
const robo = NACHBAR('industrial-robot-simulator'), hot = NACHBAR('hotel-agent-lab/frontend');
const [S, zu1] = await lade(robo, path.join(HIER, 'szenen.ts'));
console.log('IK-Prüfung', S.schreiben().pruefung);
const [Art, zu2] = await lade(hot, '/src/components/Art.tsx');
const [Figur, zu3] = await lade(hot, '/src/team/StaffFigure.tsx');
const req = createRequire(path.join(hot, 'package.json'));
const { renderToStaticMarkup } = req('react-dom/server'), { createElement } = req('react');
for (still of [false, true]) {
  const aus = { banner: banner(S), robosim: robosim(S), laden: laden(), hotel: hotel(Art, Figur, renderToStaticMarkup, createElement) };
  for (const [n, s] of Object.entries(aus)) { writeFileSync(path.join(HIER, '../bilder', `${n}${still ? '-still' : ''}.svg`), s); console.log(n, still ? 'still' : '', Math.round(s.length / 1024) + ' KB'); }
}
for (still of [false, true]) {
  const aus = {};
  kachel = [0, 0, 870, 580]; aus.robosim = robosim(S);
  kachel = [30, 0, 1140, 760]; aus.laden = laden();
  kachel = [180, 0, 840, 560]; aus.hotel = hotel(Art, Figur, renderToStaticMarkup, createElement);
  for (const [n, s] of Object.entries(aus)) writeFileSync(path.join(HIER, '../bilder', `kachel-${n}${still ? '-still' : ''}.svg`), s);
}
await Promise.all([zu1(), zu2(), zu3()]);
process.exit(0);
