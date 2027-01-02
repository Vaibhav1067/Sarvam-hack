/** The places of the film. Dadi's balcony looks at the city; Kavin's metro looks at nothing for long. */
import { at, rand } from "./engine.js";
import { GREEN, INK, ORANGE, ORCHID, PINK, WHITE, YELLOW } from "./characters.js";

// ---- Jaipur -----------------------------------------------------------------------------------
const WALL = -1.25, ARCH = 1.0;
export function balcony(s, { night = 0, stool = null, t = 0 } = {}) {
  const O = at(0, 0, 0);
  s.group().box(O.t(0, -0.2, 0.6), [6, 0.2, 2.2], 0.02, { c: "#ffe9d2", c2: "#f7b48c", mode: [2, 0.62] });
  // the wall and its opening with petals
  const inside = { op: "cut", c: "#fff4e6", k: 0.03 };
  s.group().box(O.t(-0.5, 2.5, WALL), [6, 3, 0.17], 0.02, { c: night ? "#d79aa6" : "#ffd2b0" });
  s.box(O.t(ARCH, 1.0, WALL), [1.2, 1.1, 0.5], 0.02, inside);
  for (const [x, y, r] of [[-0.86, 2.18, 0.34], [0.86, 2.18, 0.34], [-0.56, 2.58, 0.36], [0.56, 2.58, 0.36], [0, 2.84, 0.42]]) s.drum(O.t(ARCH + x, y, WALL).rx(90), 0.5, r, r, 0.02, inside);
  s.box(O.t(ARCH, 2.2, WALL), [0.8, 0.45, 0.5], 0.02, inside);
  s.box(O.t(-0.5, 0.2, WALL + 0.2), [7, 0.56, 0.2], 0.01, { op: "paint", c: night ? "#a8486a" : "#f58a55", k: 0.004 });
  s.box(O.t(-0.5, 0.79, WALL + 0.2), [7, 0.022, 0.2], 0.01, { op: "paint", c: WHITE, k: 0.004 });
  // the green door
  const D = O.t(-1.62, 0, WALL + 0.17), door = night ? "#57a83e" : "#2fb872", hollow = night ? "#478f33" : "#27a263";
  s.group().box(D.t(0, 1.0, 0), [0.62, 1.1, 0.06], 0.03, { c: WHITE }).drum(D.t(0, 2.08, 0).rx(90), 0.06, 0.62, 0.62, 0.03, { c: WHITE });
  s.box(D.t(0, 0.98, 0.05), [0.5, 1.08, 0.04], 0.02, { c: door }).drum(D.t(0, 2.05, 0.05).rx(90), 0.04, 0.5, 0.5, 0.02, { c: door });
  for (const x of [-0.24, 0.24]) for (const y of [0.52, 1.2, 1.84]) s.box(D.t(x, y, 0.1), [0.17, 0.26, 0.03], 0.03, { op: "cut", c: hollow, k: 0.02 });
  s.box(D.t(0, 1.2, 0.1), [0.008, 1.3, 0.03], 0.004, { op: "cut", c: night ? "#2f6622" : "#1f8a53", k: 0.01 });
  s.ball(D.t(0.07, 1.12, 0.12), 0.035, { c: YELLOW, gloss: 0.8 });
  // the railing
  const L = O.t(ARCH, 0, WALL + 0.02), rail = { c: WHITE };
  s.group().box(L.t(0, 0.98, 0), [1.25, 0.05, 0.1], 0.045, rail).box(L.t(0, 0.09, 0), [1.25, 0.05, 0.08], 0.03, rail);
  s.drum(L.t(0, 0.5, 0), 0.44, 0.03, 0.03, 0.01, { ...rail, rep: [0.24, 5] }).ball(L.t(0, 0.42, 0), [0.066, 0.2, 0.066], { ...rail, k: 0.05, rep: [0.24, 5] }).ball(L.t(0, 0.76, 0), [0.05, 0.05, 0.05], { ...rail, k: 0.03, rep: [0.24, 5] });
  // marigolds over the arch
  const T = O.t(ARCH, 2.73, WALL + 0.24);
  s.group().ball(T, 0.056, { c: ORANGE, bend: 0.36, rep: [0.18, 7], k: 0.01 }).ball(T.t(0.09, 0, 0), 0.052, { c: YELLOW, bend: 0.36, rep: [0.18, 7], k: 0.01 });
  // plants
  const pot = (x, z, r, c, leaf, n, high) => {
    const P = O.t(x, 0, z);
    s.group().drum(P.t(0, r * 0.95, 0), r * 0.95, r * 0.72, r, 0.03, { c }).drum(P.t(0, r * 1.8, 0), r * 0.17, r * 1.14, r * 1.14, 0.03, { c, k: 0.02 });
    s.group();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, k = Math.sqrt((i + 0.4) / n), y = r * 2 + high * (1 - k * k * 0.7) * (0.75 + 0.3 * rand(i + x * 9)), sway = Math.sin(t * 1.4 + i) * 0.008;
      s.ball(P.t(Math.cos(a) * k * r * 1.25 + sway, y, Math.sin(a) * k * r * 1.2).rz(-Math.cos(a) * 45 * k).rx(Math.sin(a) * 45 * k), [r * 0.42, r * 0.62, r * 0.34], { c: night ? (i % 3 ? "#55a03a" : "#7cc04e") : i % 3 ? leaf : "#62dc93", k: 0.05, blend: 1 });
    }
    return P;
  };
  pot(2.22, -0.62, 0.3, "#ee6f45", "#2fb56c", 13, 0.62);
  const P = pot(-2.55, -0.55, 0.26, night ? "#e07fb4" : ORCHID, "#35bd72", 9, 0.3);
  s.group(); for (let i = 0; i < 6; i++) { const a = i * 2.4 + 0.5, k = 0.1 + i * 0.035; s.ball(P.t(Math.cos(a) * k * 1.4, 0.98 - k * 0.6, Math.sin(a) * k * 1.4), 0.078, { c: i % 2 ? YELLOW : ORANGE }); }
  // a lantern in the arch
  const Q = O.t(-1.0, 2.5, WALL + 0.6).rz(Math.sin(t * 0.9) * 2);
  if (night) s.group().limb(Q, [0, 0.12, 0], [0, 2.6, 0], 0.008, 0.008, { c: INK }).ball(Q, [0.1, 0.125, 0.1], { c: "#ffb04a", emit: night ? 1.5 : 0.15, gloss: 0.4 }).drum(Q.t(0, 0.12, 0), 0.025, 0.07, 0.045, 0.01, { c: INK });
  if (night) s.light(Q.o, "#ffa14d", 1.3, 0.85, 0.36);
  // the city, soft and far
  const far = (x, z, w, h, c, dome) => {
    const F = O.t(x, -1.5, z);
    s.box(F.t(0, h / 2, 0), [w, h / 2, w * 0.7], 0.12, { c });
    if (dome) { s.ball(F.t(0, h + w * 0.18, 0), [w * 0.8, w * 0.85, w * 0.7], { c, k: 0.05 }); s.limb(F, [0, h + w, 0], [0, h + w * 1.5, 0], w * 0.09, w * 0.02, { c, k: 0.1 }); }
    if (night) for (let i = 0; i < 3; i++) s.box(F.t(0, h * (0.55 + 0.17 * i), w * 0.7), [w * 0.1, 0.1, 0.05], 0.03, { op: "paint", c: rand(i + x * 3) > 0.4 ? "#ffcf70" : "#ff8a3d", emit: 1.3, k: 0.01, rep: [w * 0.5, 1] });
  };
  s.group(); far(-1.6, -9, 0.9, 3.5, "#f79aa8", 1); far(0.6, -10, 0.7, 2.9, "#e9a2e6", 0); far(2.2, -9.4, 0.62, 3.9, "#ffa477", 1); far(3.6, -9, 0.8, 2.7, "#f3a0c4", 0);
  s.group(); far(4.9, -10, 0.75, 3.8, "#f79aa8", 1); far(6.6, -11, 1.1, 3.2, "#ffab7d", 1); far(-0.5, -13, 0.8, 4.4, "#ddb0f2", 1); far(3.4, -14, 1.0, 4.6, "#eab3dd", 1);
  s.group().ball(O.t(-2, -8, -22), [12, 11.3, 4], { c: "#e7b6ee" }).ball(O.t(11, -8, -24), [12, 11.6, 4], { c: "#f3bfd9", k: 1 });
  if (stool) {
    const S = O.t(...stool), h = 0.6, w = { c: "#d9713a", gloss: 0.2 };
    s.group().drum(S.t(0, h - 0.045, 0), 0.045, 0.36, 0.38, 0.03, { ...w, c: ORANGE });
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; s.limb(S, [Math.cos(a) * 0.24, h - 0.06, Math.sin(a) * 0.24], [Math.cos(a) * 0.33, 0.04, Math.sin(a) * 0.33], 0.045, 0.034, { ...w, k: 0.03 }); }
    s.ring(S.t(0, 0.25, 0).rx(90), 0.29, 0.02, 180, { ...w, k: 0.02 });
  }
}

// ---- Chennai ----------------------------------------------------------------------------------
export function metro(s, { t = 0 } = {}) {
  const O = at(0, 0, 0), B = -0.62, shake = Math.sin(t * 9) * 0.002;
  s.group().box(O.t(0, -0.2, 1), [7, 0.2, 2.2], 0.02, { c: "#8d5aa0", c2: "#84509a", mode: [2, 0.7] });
  // wall and windows
  const hole = { op: "cut", c: "#8a55a6", k: 0.02 };
  s.group().box(O.t(0, 2, B - 0.1), [7, 2.2, 0.1], 0.02, { c: "#fff1e4" });
  s.box(O.t(0, 2.08, B), [1.32, 0.66, 0.04], 0.24, { ...hole, c: ORCHID, rep: [2.9, 2] });
  s.box(O.t(0, 2.08, B), [1.24, 0.58, 0.5], 0.2, { ...hole, rep: [2.9, 2] });
  s.box(O.t(0, 3.0, B), [7, 0.02, 0.1], 0.01, { op: "paint", c: PINK, k: 0.004 });
  s.ball(O.t(0, 3.0, B), 0.062, { op: "paint", c: INK, k: 0.004, rep: [0.55, 9] }).ball(O.t(0, 3.0, B), 0.038, { op: "paint", c: WHITE, k: 0.004, rep: [0.55, 9] });
  // the bench
  s.group().box(O.t(0, 0.56, -0.12), [3.4, 0.085, 0.42], 0.08, { c: "#c77af0" }).box(O.t(0, 1.05, B + 0.12).rx(-6), [3.4, 0.44, 0.085], 0.08, { c: "#d58bfa", k: 0.05 });
  s.box(O.t(0.36, 0.95, -0.1), [0.007, 0.7, 0.9], 0.004, { op: "cut", c: "#a55ad0", k: 0.05, rep: [0.95, 3] });
  s.group().box(O.t(0, 0.24, -0.3), [3.4, 0.25, 0.2], 0.03, { c: "#fff1e4" });
  // poles and handles
  const pole = { c: ORANGE, gloss: 0.6 };
  s.group().limb(O, [-2.15, 0, 0.42], [-2.15, 3.6, 0.42], 0.042, 0.042, pole).limb(O, [2.4, 0, 0.42], [2.4, 3.6, 0.42], 0.042, 0.042, pole).limb(O, [-4, 3.12, 0.42], [4, 3.12, 0.42], 0.036, 0.036, pole);
  const H = O.t(0.1, 0.22, 0.42);
  s.group().box(H.t(shake * 8, 2.98, 0), [0.022, 0.13, 0.012], 0.01, { c: WHITE, rep: [0.72, 3] }).ring(H.t(shake * 12, 2.76, 0), 0.1, 0.021, 180, { c: GREEN, gloss: 0.5, rep: [0.72, 3], k: 0.01 });
  // the city runs past
  const run = (z, step, speed, f) => { for (let i = -4; i <= 4; i++) { const k = ((t * speed) % step + step) % step; f(O.t(i * step - k, 0, z), Math.round(i + Math.floor((t * speed) / step))); } };
  s.group(); run(-7, 1.9, 5, (F, i) => { const h = 1.5 + rand(i) * 1.5; s.box(F.t(0, h / 2, 0), [0.62 + rand(i + 5) * 0.25, h / 2, 0.5], 0.08, { c: ["#ff9f6b", "#f590b4", "#e39af5", "#ffc06a"][((i % 4) + 4) % 4] }); });
  s.group(); run(-5, 3.1, 7, (F, i) => {
    const h = 2.3 + rand(i + 3) * 0.7;
    s.tube(F, [0, 0, 0], [0.15, h * 0.6, 0], [0.05, h, 0], 0.07, 0.05, { c: "#b5647a" });
    for (let n = 0; n < 6; n++) { const a = (n / 6) * Math.PI * 2 + 0.3; s.tube(F.t(0.05, h, 0), [0, 0, 0], [Math.cos(a) * 0.4, 0.32, Math.sin(a) * 0.3], [Math.cos(a) * 0.78, -0.12, Math.sin(a) * 0.5], 0.07, 0.03, { c: "#3cc07c", k: 0.04 }); }
  });
}
