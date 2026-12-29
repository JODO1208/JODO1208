// Rechnet mit dem Kern von RoboSim: eigene IK, eigene Kinematik, eigener Bahnplaner.
import { createDefaultRobot, defaultTool, HOME_Q } from '/src/core/robot/model';
import { forwardKinematics, linkWorldPoint, withinLimits } from '/src/core/robot/kinematics';
import { solveIK } from '/src/core/robot/ik';
import { DEG, mulMM, rotY } from '/src/core/math/linalg';
import { defaultScenario } from '/src/core/sim/defaults';
import { defaultProgram, simulateProgram } from '/src/core/program/program';
import { machineParts } from '/src/core/collision/world';

const model = createDefaultRobot();
const tool = defaultTool();

/** Glieder als [a, b, Radius] in Weltkoordinaten, von hinten nach vorn. */
export function glieder(q: number[]) {
  const f = forwardKinematics(model, q, tool);
  const L = (i: number, p: any) => linkWorldPoint(f, i, p);
  return {
    links: [
      [[0, 0, 0.02], [0, 0, 0.12], 0.21],
      [L(0, [0.02, 0, 0.18]), L(0, [0.12, 0, 0.4]), 0.17],
      [L(1, [0, 0, 0]), L(1, [0, 0, 0.7]), 0.095],
      [L(2, [-0.12, 0, 0.115]), L(2, [0.2, 0, 0.115]), 0.12],
      [L(3, [0.2, 0, 0]), L(3, [0.68, 0, 0]), 0.068],
      [L(4, [-0.02, 0, 0]), L(4, [0.08, 0, 0]), 0.07],
      [f.flange.p, f.tcp.p, 0.026],
    ],
    gelenke: [[f.origins[1], 0.085], [f.origins[2], 0.085], [f.origins[4], 0.05]],
    tcp: f.tcp.p,
  };
}

const bogen = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 28) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + ((a1 - a0) * i) / n) * DEG;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

// Einstrichschrift: [Breite, Striche]
const JONAS: [number, number[][][]][] = [
  [0.6, [[[0.6, 1], [0.6, 0.24], ...bogen(0.3, 0.24, 0.3, 0.24, 0, -170)]]],
  [0.72, [[...bogen(0.36, 0.7, 0.36, 0.3, 90, 180), ...bogen(0.36, 0.3, 0.36, 0.3, 180, 360), ...bogen(0.36, 0.7, 0.36, 0.3, 0, 90)]]],
  [0.68, [[[0, 0], [0, 1], [0.68, 0], [0.68, 1]]]],
  [0.78, [[[0, 0], [0.39, 1], [0.78, 0]], [[0.13, 0.3], [0.65, 0.3]]]],
  [0.64, [[...bogen(0.32, 0.75, 0.32, 0.25, 25, 270), ...bogen(0.32, 0.25, 0.32, 0.25, 90, -155)]]],
];

export function schreiben() {
  const H = 0.62, B = 0.46, LUECKE = 0.33, X = 0.92, Z0 = 0.62;
  const gesamt = JONAS.reduce((s, l) => s + l[0], 0) + LUECKE * 4;
  let y = (-gesamt * B) / 2;
  const striche: { buchstabe: number; p: number[][] }[] = [];
  JONAS.forEach(([w, ss], k) => {
    ss.forEach((s) => striche.push({ buchstabe: k, p: s.map(([u, v]) => [X, y + u * B, Z0 + v * H]) }));
    y += (w + LUECKE) * B;
  });
  const R = mulMM(rotY(90 * DEG), rotY(22 * DEG));
  const weich = (t: number) => t * t * t * (10 - 15 * t + 6 * t * t);
  const len = (p: number[][]) => p.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - p[i][0], b[1] - p[i][1], b[2] - p[i][2]), 0);
  const bei = (p: number[][], u: number) => {
    let r = u * len(p);
    for (let i = 1; i < p.length; i++) {
      const d = Math.hypot(...(p[i].map((v, k) => v - p[i - 1][k]) as [number, number, number]));
      if (r <= d || i === p.length - 1) { const f = d ? Math.min(1, r / d) : 0; return p[i].map((v, k) => p[i - 1][k] + (v - p[i - 1][k]) * f); }
      r -= d;
    }
    return p[p.length - 1];
  };
  const start = [0.82, -0.8, 1.15], ruhe = [0.82, 0.6, 0.8], dt = 0.05;
  const frames: { t: number; q: number[]; ist: number[]; strich: number; tcp: number[] }[] = [];
  let q = [...HOME_Q], t = 0, maxFehler = 0, maxSprung = 0, verfehlt = 0;
  const ist = striche.map(() => 0);
  const fahr = (p: number[][], T: number, strich: number) => {
    const n = Math.max(2, Math.round(T / dt));
    for (let i = frames.length ? 1 : 0; i <= n; i++) {
      const u = weich(i / n), ziel = bei(p, u);
      const r = solveIK(model, tool, { p: ziel as any, R }, q);
      if (!r.ok || !withinLimits(model, r.q)) verfehlt++;
      if (frames.length) maxSprung = Math.max(maxSprung, ...r.q.map((v, k) => Math.abs(v - q[k])));
      maxFehler = Math.max(maxFehler, r.posErr);
      q = r.q;
      if (strich >= 0) ist[strich] = u;
      frames.push({ t: t + (i / n) * T, q: [...q], ist: [...ist], strich, tcp: ziel });
    }
    t += T;
  };
  let pos = start;
  const weg = 0.1;
  for (let i = 0; i < striche.length; i++) {
    const p = striche[i].p, a = p[0], e = p[p.length - 1];
    fahr([pos, [a[0] - weg, a[1], a[2]], a], i ? 0.45 : 0.9, -1);
    fahr(p, 0.35 + len(p) * 0.72, i);
    pos = [e[0] - weg, e[1], e[2]];
    fahr([e, pos], 0.15, -1);
  }
  fahr([pos, ruhe], 0.9, -1);
  const dauer = t, schreibt = frames.length;
  // Rückweg als PTP: direkt im Gelenkraum zurück in die erste Stellung
  const q0 = frames[0].q, qe = [...q];
  for (let i = 1; i <= 24; i++) frames.push({ t: t + i * dt, q: qe.map((v, k) => v + (q0[k] - v) * weich(i / 24)), ist: [...ist], strich: -1, tcp: start });
  return { striche, frames: frames.slice(0, schreibt), rueck: frames.slice(schreibt), dauer, pruefung: { maxFehler, maxSprungGrad: maxSprung / DEG, verfehlt }, limits: model.joints.map((j) => j.limits) };
}

export function beladen() {
  const scn = defaultScenario();
  const prog = defaultProgram();
  const r: any = simulateProgram(scn, prog);
  const S = r.samples;
  const out: any[] = [];
  let naechst = 0;
  S.forEach((s: any, i: number) => {
    if (s.t + 1e-9 >= naechst || i === S.length - 1) { out.push({ t: s.t, q: s.q, util: s.util, level: s.level, step: s.step, carried: s.carried, tcp: s.tcp }); naechst = s.t + 0.09; }
  });
  return {
    frames: out, schritte: prog.steps.map((s: any) => s.name),
    hindernisse: scn.obstacles, maschine: machineParts(scn.obstacles[0].size as any),
  };
}
