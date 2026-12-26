/**
 * Dadi, Kavin, the voices, and the phone. Everybody is made from a pose, so everything can move.
 *
 * face:  look [right, up] in degrees; lids 0 closed to 1 open (one number, or [their right, their left]);
 *        cheer 0 to 1 lifts the lower lids; brows -1 to 1; worry -1 angry to 1 worried;
 *        open, wide, smile: the mouth. smile below 0 is sad.
 * hands: a place in the character's own space: origin at the wrist, +y to the fingers, +z out of the palm.
 */
import { Place, add, clamp, cross, lerp, len, mul, sub, unit } from "./engine.js";

export const PINK = "#ff5c9a", YELLOW = "#ffc928", ORANGE = "#ff8a3d", ORCHID = "#dd8bff", GREEN = "#3ccb7f", INK = "#3b0a45", WHITE = "#fffaf4", GOLD = "#ffb52e";
const both = (f) => { f(-1, 0); f(1, 1); };

// ---- parts that everybody has -----------------------------------------------------------------
/** Where the elbow goes. The arm grows a little when it wants something very much. */
function elbow(a, b, l1, l2, hint) {
  const v = sub(b, a), d = len(v), grow = Math.max(1, d / ((l1 + l2) * 0.995)), A = l1 * grow, B = l2 * grow;
  const x = clamp((A * A - B * B + d * d) / (2 * d), -A, A), h = Math.sqrt(Math.max(0, A * A - x * x)), u = unit(v);
  const side = unit(sub(hint, mul(u, hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2])));
  return add(a, add(mul(u, x), mul(side, h)));
}

function mitten(s, M, side, skin, { curl = 0.25, spread = 0.3, thumb = 0.5 } = {}) {
  s.ball(M.t(0, 0.075, 0), [0.075, 0.088, 0.045], { ...skin, k: 0.05, blend: 1 });
  const D = Math.PI / 180;
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.038, f = M.t(x * 1.05, 0.125 - Math.abs(i - 1.4) * 0.008, 0).rz(-(i - 1.5) * 14 * spread), L = [0.075, 0.09, 0.088, 0.07][side > 0 ? 3 - i : i] , a = curl * 150 * D;
    const b = [0, L * 0.6 * Math.cos(a * 0.35), L * 0.6 * Math.sin(a * 0.35)], c = add(b, [0, L * 0.7 * Math.cos(a), L * 0.7 * Math.sin(a)]);
    s.tube(f, [0, 0, 0], b, c, 0.026, 0.023, { ...skin, k: 0.016, blend: 1 });
  }
  const T = M.t(side * 0.05, 0.04, 0.012);
  s.tube(T, [0, 0, 0], [side * 0.06, 0.03, 0.012], [side * (0.05 + 0.05 * thumb), 0.09, 0.02 + 0.03 * curl], 0.03, 0.025, { ...skin, k: 0.03, blend: 1 });
}

/** The phone itself. Its face looks along +z. */
export const PHONE = [0.108, 0.222, 0.013];
export function phone(s, M, { c = WHITE, glow = 1, lamp = 0.5, colour = "#ffb3d0" } = {}) {
  const [w, h, d] = PHONE;
  s.group().box(M, [w, h, d], 0.012, { c, gloss: 0.4 });
  s.box(M.t(0, 0, 0.004), [w - 0.008, h - 0.008, d - 0.002], 0.008, { c: "#1c0622", gloss: 0.9, k: 0.002, emit: glow, mode: [4, w - 0.011, h - 0.011] });
  s.box(M.t(w * 0.45, h * 0.72, -d - 0.002), [0.036, 0.042, 0.007], 0.006, { c: "#f3dfe9", gloss: 0.4, k: 0.004 });
  both((i) => s.drum(M.t(w * 0.45, h * 0.72 + i * 0.018, -d - 0.009).rx(90), 0.004, 0.013, 0.013, 0.002, { c: INK, gloss: 0.9 }));
  if (lamp) s.light(M.at(0, 0, 0.12), colour, lamp, 0.34);
}
/** A hand round a phone: the palm behind it, a thumb on one side and fingertips on the other. */
function grip(s, M, side, skin) {
  const [w] = PHONE, o = { ...skin, k: 0.03, blend: 1 };
  s.ball(M.t(side * 0.015, -0.07, -0.062), [0.078, 0.095, 0.042], o);
  for (let i = 0; i < 4; i++) {
    const y = 0.075 - i * 0.046;
    s.tube(M, [side * 0.01, y - 0.035, -0.055], [-side * (w + 0.045), y - 0.008, -0.05], [-side * (w + 0.004 - 0.004 * i), y, 0.026], 0.026, 0.0215, { ...skin, k: 0.012, blend: 1 });
  }
  s.tube(M, [side * 0.055, -0.11, -0.05], [side * (w + 0.06), -0.05, -0.03], [side * (w + 0.002), 0.035, 0.03], 0.032, 0.025, o);
}
const wristOf = (M, side) => M.at(side * 0.02, -0.165, -0.07);

/** Eyes, lids, brows and mouth on a head. e holds the measures of this face. */
function face(s, H, e, f) {
  const lids = Array.isArray(f.lids) ? f.lids : [f.lids ?? 1, f.lids ?? 1], cheer = f.cheer ?? 0, [lx, ly] = f.look ?? [0, 0];
  const eyes = [-1, 1].map((i) => H.t(i * e.eye[0], e.eye[1], e.eye[2]).ry(i * e.turn));
  // the lids belong to the skin
  eyes.forEach((E, n) => {
    const i = n ? 1 : -1, L = E.rz(i * (f.worry ?? 0) * -9), low = lerp(-58, -8, cheer), high = lerp(low + 2, 58, clamp(lids[n], 0, 1.15)), r = e.r * 1.09, D = Math.PI / 180;
    s.ball(L, [r, r * e.tall, r], { ...e.skin, c: e.lid, c2: e.lash, k: 0.018, blend: 1, trim: [0, -Math.cos(high * D), Math.sin(high * D), 0], trimK: 0.008, band: e.lashSize });
    s.ball(L, [r * 0.99, r * e.tall * 0.99, r * 0.99], { ...e.skin, c: e.lid, k: 0.02, blend: 1, trim: [0, Math.cos(low * D), -Math.sin(low * D), 0], trimK: 0.012 });
  });
  // the mouth: a hollow that bends, then lips
  const { open = 0, wide = 0.5, smile = 0.4 } = f, m = e.mouth, w = m.w * lerp(0.62, 1.2, wide), h = 0.006 + open * m.h, bend = smile * 1.9 / (0.6 + wide);
  const M = H.t(f.side ?? 0, m.at[1] - smile * 0.012, m.at[2]).rx(m.tip ?? 8);
  const line = (y, x = 1) => [[-w * x, bend * w * w * x * x + y * 0.15, m.back], [0, -bend * w * w * 0.95 + y * 2, m.front], [w * x, bend * w * w * x * x + y * 0.15, m.back]];
  const up = line(h * 0.12 + 0.008), down = line(-h * 1.3 - 0.012);
  s.tube(M, ...up, m.lip * 0.75, m.lip * 0.75, { ...e.skin, c: e.lips, k: 0.028, blend: 1 });
  s.tube(M, ...down, m.lip, m.lip, { ...e.skin, c: e.lips, k: 0.03, blend: 1 });
  s.ball(M.t(0, -h * 0.35, 0), [w, h, 0.15], { op: "cut", c: "#4a0d2c", gloss: 0.3, k: 0.01, bend, trim: [0, 1, 0, h * 0.42], trimK: h * 0.5 + 0.004 });
  both((i) => s.ball(M.t(i * (w + 0.012), bend * w * w * 1.1, m.back + 0.02), 0.013 + 0.006 * smile, { ...e.skin, op: "cut", c: e.fold, k: 0.03, blend: 1 }));
  for (const [i, x, y, z, r] of [[-1, ...e.blush], [1, ...e.blush]]) s.ball(H.t(i * x, y, z), r, { ...e.skin, op: "paint", c: e.rose, k: 0.1, blend: 1 });
  if (open > 0.12) {
    s.group().ball(M.t(0, -h * 1.12, -0.03), [w * 0.6, h * 0.5, 0.075], { c: "#f0607c", gloss: 0.4 });
    s.box(M.t(0, h * 0.02, -0.03), [w * 0.78, Math.min(0.03, h * 0.45), 0.035], 0.012, { c: "#fff8ee", gloss: 0.5, bend, emit: 0.35 });
  }
  // the eyes
  eyes.forEach((E, n) => {
    const r = e.r, i = n ? 1 : -1, look = E.ry(-i * e.turn * 0.75 + lx).rx(-ly), one = E.s(1, e.tall, 1);
    const spot = (x, y, z) => look.at(x * r, y * r * e.tall, z * r);
    s.group().ball(one, [r, r, r], { c: "#fff3e6", gloss: 0.75 });
    s.ball(new Place(E.x, E.y, E.z, spot(0, 0, 0.93)), [r * e.iris, r * e.iris * e.tall, r * e.iris], { op: "paint", c: e.brown, gloss: 0.9, k: 0.006 });
    s.ball(new Place(E.x, E.y, E.z, spot(0, -0.16, 0.98)), [r * e.iris * 0.72, r * e.iris * 0.6, r], { op: "paint", c: e.amber, gloss: 0.9, k: 0.028, blend: 1 });
    s.ball(new Place(E.x, E.y, E.z, spot(0, 0, 0.98)), r * e.iris * 0.6, { op: "paint", c: "#160410", gloss: 1, k: 0.005 });
    s.ball(new Place(E.x, E.y, E.z, add(spot(0, 0, 0.98), H.turn(-r * 0.24, r * 0.27, 0))), r * 0.2, { op: "paint", c: "#ffffff", emit: 1.3, k: 0.004 });
    s.ball(new Place(E.x, E.y, E.z, add(spot(0, 0, 0.98), H.turn(r * 0.24, -r * 0.25, 0))), r * 0.1, { op: "paint", c: "#ffe9d8", emit: 0.9, k: 0.006 });
  });
  // the brows
  s.group();
  both((i, n) => {
    const b = e.brow, up = (Array.isArray(f.brows) ? f.brows[n] : f.brows ?? 0) * 0.055, tilt = (f.worry ?? 0) * 0.035;
    s.tube(H, [i * b[0], b[1] + up + tilt, b[2]], [i * (b[0] + b[3]) * 1.05 * 0.62, b[1] + b[4] + up * 1.35, b[2] + 0.02], [i * (b[0] + b[3]), b[1] - 0.012 + up * 0.8 - tilt, b[2] - 0.085], b[5], b[5] * 0.62, { c: e.hair, k: 0.01 });
  });
}

/** One arm from the shoulder to the wrist, with a sleeve. Everything in the world. */
function arm(s, a, w, hint, l1, l2, skin, sleeve) {
  const W = new Place(), e = elbow(a, w, l1, l2, hint);
  if (skin) {
    s.group().limb(W, a, e, 0.082, 0.066, { ...skin });
    s.limb(W, e, w, 0.066, 0.046, { ...skin, k: 0.05, blend: 1 });
  }
  return { e, W, sleeve };
}

// ---- Dadi -------------------------------------------------------------------------------------
const D_SKIN = { c: "#c98d66", skin: 1, gloss: 0.18 }, HAIR = "#f4ebe6";
const D_FACE = {
  eye: [0.163, 0.045, 0.335], turn: 13, r: 0.105, tall: 1.05, iris: 0.66, brown: "#4a2114", amber: "#8a4a22", lid: "#bd8059", lash: "#4b2330", lashSize: 0.012, skin: D_SKIN,
  lips: "#b9584f", fold: "#a95f3d", rose: "#ec7a62", hair: HAIR, blush: [0.285, -0.12, 0.33, 0.075],
  brow: [0.075, 0.235, 0.435, 0.2, 0.075, 0.021], mouth: { at: [0, -0.262, 0.37], w: 0.135, h: 0.085, lip: 0.019, front: 0.062, back: 0.02 },
};
const BLOUSE = "#a84fd6";
const SARI = { c: PINK, c2: YELLOW, gloss: 0.1 };

function dadiHead(s, H, f) {
  s.group();
  s.ball(H.t(0, 0.05, 0), [0.455, 0.45, 0.43], D_SKIN);
  const S = { ...D_SKIN, blend: 1 };
  both((i) => s.ball(H.t(i * (0.225 + 0.012 * (f.smile ?? 0)), -0.15 + 0.03 * (f.cheer ?? 0), 0.2), [0.2, 0.175, 0.185], { ...S, k: 0.14 }));
  s.ball(H.t(0, -0.225 - 0.035 * (f.open ?? 0), 0.07), [0.32, 0.24, 0.29], { ...S, k: 0.16 });
  s.ball(H.t(0, -0.395 - 0.045 * (f.open ?? 0), 0.265), [0.1, 0.075, 0.08], { ...S, k: 0.1 });
  s.limb(H, [0, 0.06, 0.41], [0, -0.07, 0.455], 0.03, 0.045, { ...S, k: 0.06 });
  s.ball(H.t(0, -0.085, 0.475), [0.074, 0.062, 0.062], { ...S, k: 0.035, c: "#d2875b" });
  both((i) => s.ball(H.t(i * 0.062, -0.1, 0.44), [0.036, 0.034, 0.04], { ...S, k: 0.03 }));
  both((i) => {
    const E = H.t(i * 0.455, -0.03, -0.02).ry(i * -22).rz(i * -8);
    s.ball(E, [0.045, 0.115, 0.08], { ...S, k: 0.03 });
    s.ball(E.t(i * 0.05, 0.012, 0.012), [0.035, 0.07, 0.045], { ...S, op: "cut", c: "#b36f4a", k: 0.03 });
    // the lines of many laughs
    s.tube(H, [i * 0.105, -0.115, 0.475], [i * 0.215, -0.165, 0.5], [i * 0.205, -0.3, 0.395], 0.008, 0.004, { ...S, op: "cut", c: "#b87048", k: 0.035 });
  });
  s.ball(H.t(0, -0.25, 0.335), [0.165, 0.11, 0.085], { ...S, k: 0.09 });
  face(s, H, D_FACE, f);
  // bindi and nose pin
  s.group().ball(H.t(0, 0.205, 0.415), [0.026, 0.026, 0.014], { c: "#e3174f", gloss: 0.35 });
  s.group().ball(H.t(0.088, -0.095, 0.462), 0.0125, { c: GOLD, gloss: 0.9, emit: 0.25 });
  // white hair, parted in the middle, and a bun with flowers
  s.group();
  both((i) => s.ball(H.t(i * 0.018, 0.085, -0.035), [0.472, 0.462, 0.462], { c: HAIR, k: 0.018, trim: [-i * 0.62, -0.74, 0.42, -0.075], trimK: 0.05, ripple: [0.0035, 62, 0] }));
  s.ball(H.t(0, -0.08, -0.2), [0.42, 0.34, 0.28], { c: HAIR, k: 0.08 });
  s.ball(H.t(0, 0.5, -0.22), [0.2, 0.175, 0.19], { c: HAIR, k: 0.03, ripple: [0.006, 48, 1] });
  s.group();
  for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; s.ball(H.t(Math.cos(a) * 0.178, 0.425 + 0.02 * Math.sin(a), -0.21 + Math.sin(a) * 0.175), 0.041, { c: i % 3 ? ORANGE : YELLOW, k: 0.008 }); }
  // earrings
  s.group(); both((i) => { s.ball(H.t(i * 0.475, -0.155, 0.02), 0.032, { c: GOLD, gloss: 0.8 }); s.ball(H.t(i * 0.478, -0.21, 0.02), [0.026, 0.034, 0.026], { c: PINK, gloss: 0.5 }); });
  // round glasses
  const G = H.t(0, 0.035 + (f.glasses ?? 0), 0);
  s.group();
  both((i) => {
    s.ring(G.t(i * 0.172, 0, 0.475).ry(i * 14), 0.152, 0.0145, 180, { c: INK, gloss: 0.7 });
    s.limb(G, [i * 0.318, 0.02, 0.435], [i * 0.46, 0.035, 0.03], 0.012, 0.011, { c: INK, gloss: 0.7, k: 0.01 });
  });
  s.tube(G, [-0.028, 0.03, 0.51], [0, 0.062, 0.525], [0.028, 0.03, 0.51], 0.0125, 0.0125, { c: INK, gloss: 0.7, k: 0.01 });
}

export function dadi(s, p) {
  const q = p.squash ?? 1, R0 = new Place().t(...p.at).ry(p.yaw ?? 0), R = R0.s(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)), up = p.tiptoe ?? 0, f = p.face ?? {};
  const B = R.t(0, up * 0.13, 0), C = B.t(0, 0.86, 0).rx(p.lean ?? 0).rz(p.tilt ?? 0).ry(p.twist ?? 0);
  // the sari: a skirt with pleats, one more turn of cloth, a yellow hem
  s.group();
  s.drum(B.t(0, 0.47, 0), 0.42, 0.4, 0.315, 0.05, { ...SARI, trim: [0, -1, 0, 0.405], band: 0.075, trimK: 0.03, ripple: [0.011, -22, 0] });
  s.ball(B.t(0, 0.87, 0.005), [0.36, 0.25, 0.315], { ...SARI, k: 0.12 });
  s.drum(B.t(0, 0.52, 0), 0.41, 0.41, 0.335, 0.05, { ...SARI, k: 0.006, trim: [0.62, -0.8, 0.12, 0.06], band: 0.055, trimK: 0.02 });
  // the blouse, the turn over the chest and the end over the shoulder
  s.group();
  s.ball(C.t(0, 0.27, 0), [0.32, 0.36, 0.245], { c: BLOUSE });
  s.limb(C, [-0.2, 0.46, 0], [0.2, 0.46, 0], 0.125, 0.125, { c: BLOUSE, k: 0.12 });
  s.ball(C.t(0, 0.15, 0.03), [0.365, 0.45, 0.325], { ...SARI, k: 0.006, trim: [-0.62, 0.78, 0, 0.13], band: 0.055, trimK: 0.02 });
  s.ball(C.t(0.235, 0.47, -0.01), [0.175, 0.165, 0.21], { ...SARI, k: 0.05, trim: [-1, 0.3, 0, 0.105], band: 0.05, trimK: 0.02 });
  const sway = p.sway ?? 0;
  s.box(C.t(0.25, 0.12, -0.27).rx(8 + sway * 6).rz(sway * 5), [0.15, 0.46, 0.032], 0.03, { ...SARI, k: 0.06, trim: [0, -1, 0, 0.42], band: 0.085, ripple: [0.012, 44, 0] });
  s.group().limb(C, [0, 0.48, 0], [0, 0.72, 0.035], 0.125, 0.115, D_SKIN);
  s.ring(C.t(0, 0.585, 0.035).rx(72), 0.15, 0.011, 180, { c: GOLD, gloss: 0.8 });
  // feet
  s.group();
  both((i) => {
    const F = R.t(i * 0.15, 0.05 + up * 0.05, 0.27 - up * 0.02).rx(up * 34);
    s.ball(F, [0.082, 0.052, 0.13], { ...D_SKIN, k: 0.01 });
    for (let n = 0; n < 4; n++) s.ball(F.t((n - 1.5) * 0.036, -0.01, 0.115 - Math.abs(n - (i > 0 ? 1 : 2)) * 0.014), 0.025, { ...D_SKIN, k: 0.02, blend: 1 });
    s.box(R.t(i * 0.15, 0.012, 0.29), [0.085, 0.012, 0.15 - 0.05 * up], 0.012, { c: ORANGE });
  });
  dadiHead(s, C.t(0, 0.62, 0.02).ry(p.head?.[0] ?? 0).rx(p.head?.[1] ?? 0).rz(p.head?.[2] ?? 0).t(0, 0.4, 0.05), f);

  // arms: 0 is her right, 1 her left
  let held = null;
  both((i, n) => {
    const hand = p.hands[n], shoulder = C.at(i * 0.285, 0.46 + (hand.raise ?? 0) * 0.1, 0), M = hand.M(R0);
    const wrist = hand.phone ? wristOf(M, hand.side) : M.o, { e } = arm(s, shoulder, wrist, R0.turn(i * 0.6, -0.8, -0.25), 0.36, 0.34, D_SKIN);
    if (hand.phone) { grip(s, M, hand.side, D_SKIN); held = M; } else mitten(s, M, -i * (hand.flip ?? 1), D_SKIN, hand);
    // sleeve and bangles
    const W = new Place(), cut = lerp(shoulder, e, 0.62), L = len(sub(cut, shoulder));
    s.group().limb(W, shoulder, add(cut, mul(unit(sub(e, shoulder)), 0.06)), 0.115, 0.1, { c: BLOUSE, c2: YELLOW, trim: [0, 1, 0, L], band: 0.03, trimK: 0.015 });
    if (n === 1) s.ball(new Place(C.x, C.y, C.z, shoulder), [0.145, 0.13, 0.15], { c: PINK, k: 0.03 });
    const A = Place.along(lerp(e, wrist, 0.8), sub(wrist, e)).rx(90);
    s.group(); [GREEN, YELLOW, GREEN].forEach((c, j) => s.ring(A.t(0, 0, (1 - j) * 0.026), 0.061, 0.0115, 180, { c, gloss: 0.8 }));
  });
  if (held) phone(s, held, p.phone);
  return { held };
}

// ---- Kavin ------------------------------------------------------------------------------------
const K_SKIN = { c: "#a8653c", skin: 1, gloss: 0.18 }, K_HAIR = "#2b1220";
const K_FACE = {
  eye: [0.158, 0.02, 0.318], turn: 12, r: 0.112, tall: 1.08, iris: 0.66, brown: "#3a1710", amber: "#7a3f1f", lid: "#9b5934", lash: "#240b18", lashSize: 0.017, skin: K_SKIN,
  lips: "#a0504a", fold: "#844a2c", rose: "#d9694c", hair: K_HAIR, blush: [0.265, -0.14, 0.32, 0.06],
  brow: [0.07, 0.185, 0.43, 0.21, 0.055, 0.03], mouth: { at: [0, -0.265, 0.345], w: 0.125, h: 0.08, lip: 0.019, front: 0.068, back: 0.03 },
};
const HOOD = { c: YELLOW, gloss: 0.08 };

function kavinHead(s, H, f, wind = 0) {
  const S = { ...K_SKIN, blend: 1 };
  s.group().ball(H.t(0, 0.06, 0), [0.425, 0.44, 0.415], K_SKIN);
  s.ball(H.t(0, -0.2, 0.06), [0.3, 0.27, 0.29], { ...S, k: 0.18 });
  both((i) => s.ball(H.t(i * 0.195, -0.145 + 0.03 * (f.cheer ?? 0), 0.215), [0.15, 0.13, 0.15], { ...S, k: 0.13 }));
  s.ball(H.t(0, -0.405 - 0.045 * (f.open ?? 0), 0.235), [0.105, 0.08, 0.08], { ...S, k: 0.12 });
  s.limb(H, [0, 0.07, 0.39], [0, -0.08, 0.455], 0.028, 0.042, { ...S, k: 0.06 });
  s.ball(H.t(0, -0.095, 0.465), [0.06, 0.052, 0.058], { ...S, k: 0.035, c: "#ad6640" });
  both((i) => {
    s.ball(H.t(i * 0.052, -0.108, 0.432), [0.031, 0.029, 0.036], { ...S, k: 0.03 });
    const E = H.t(i * 0.425, -0.04, -0.02).ry(i * -25).rz(i * -8);
    s.ball(E, [0.045, 0.105, 0.075], { ...S, k: 0.03 });
    s.ball(E.t(i * 0.048, 0.012, 0.012), [0.033, 0.064, 0.042], { ...S, op: "cut", c: "#8c4f2f", k: 0.03 });
  });
  s.ball(H.t(0, -0.25, 0.315), [0.15, 0.1, 0.085], { ...S, k: 0.09 });
  face(s, H, K_FACE, f);
  // hair: a cap, then soft locks that go where they want
  const o = { c: K_HAIR, gloss: 0.3, k: 0.045 };
  s.group().ball(H.t(0, 0.125, -0.045), [0.455, 0.44, 0.44], { ...o, trim: [0, -0.8, 0.6, -0.02], trimK: 0.05 });
  s.ball(H.t(0, -0.08, -0.17), [0.41, 0.34, 0.29], { ...o, k: 0.08 });
  const w = wind * 0.02;
  for (const [x, y, z, bx, by, bz, cx, cy, cz, r] of [
    // the fringe falls to his right, one lock goes the other way
    [0.16, 0.42, 0.14, 0.02, 0.5, 0.44, -0.2, 0.28, 0.42, 0.14], [0.02, 0.46, 0.1, -0.2, 0.52, 0.4, -0.36, 0.2, 0.31, 0.14], [0.2, 0.42, 0.14, 0.24, 0.46, 0.44, 0.07, 0.29, 0.46, 0.12],
    [0.26, 0.38, 0.08, 0.42, 0.42, 0.34, 0.35, 0.17, 0.35, 0.12], [-0.36, 0.2, 0.02, -0.48, 0.16, 0.16, -0.42, 0, 0.2, 0.09], [0.36, 0.2, 0.02, 0.48, 0.16, 0.18, 0.43, 0, 0.2, 0.09],
    // the top stands up as he slept on it
    [0.08, 0.44, -0.02, 0.2, 0.66, 0.06, 0.36, 0.56, 0.16, 0.15], [-0.12, 0.44, 0, -0.1, 0.66, 0.08, -0.27, 0.6, 0.2, 0.16], [0.28, 0.3, -0.1, 0.48, 0.44, -0.04, 0.54, 0.28, 0.04, 0.13], [-0.28, 0.3, -0.08, -0.46, 0.4, -0.02, -0.5, 0.2, 0.06, 0.13],
    [0, 0.46, 0.04, 0.06, 0.68, 0.22, -0.06, 0.6, 0.32, 0.13],
  ]) s.tube(H, [x, y, z], [bx + w, by, bz], [cx + w * 2, cy + w, cz], r, 0.034, { ...o, k: 0.07 });
}

/** He sits: p.at is the middle of the seat under him. */
export function kavin(s, p) {
  const R = new Place().t(...p.at).ry(p.yaw ?? 0), f = p.face ?? {}, C = R.t(0, 0.1, 0).rx(p.lean ?? 0).rz(p.tilt ?? 0), W = new Place();
  // legs and shoes
  s.group();
  both((i, n) => {
    const k = R.at(i * 0.21, 0.13, 0.56), a = R.at(i * 0.2 + (p.feet?.[n] ?? 0), -0.42, 0.6);
    s.limb(W, R.at(i * 0.15, 0.12, 0.02), k, 0.17, 0.135, { c: "#6b3a78" }); s.limb(W, k, a, 0.135, 0.105, { c: "#6b3a78", k: 0.05 });
  });
  s.group();
  both((i, n) => {
    const F = R.t(i * 0.2 + (p.feet?.[n] ?? 0), -0.53, 0.68).ry(i * 10);
    s.ball(F, [0.105, 0.085, 0.19], { c: WHITE, trim: [0, -1, 0, 0.06], c2: PINK, band: 0.035 });
    s.ball(F.t(0, 0.06, -0.08), [0.09, 0.08, 0.09], { c: WHITE, k: 0.05 });
  });
  // the hoodie
  s.group();
  s.ball(C.t(0, 0.3, 0), [0.36, 0.42, 0.28], HOOD);
  s.ball(C.t(0, 0.1, 0.03), [0.385, 0.22, 0.32], { ...HOOD, k: 0.1 });
  s.limb(C, [-0.21, 0.55, 0], [0.21, 0.55, 0], 0.145, 0.145, { ...HOOD, k: 0.13 });
  s.ball(C.t(0, 0.63, -0.17), [0.28, 0.17, 0.2], { ...HOOD, k: 0.05 });
  s.ring(C.t(0, 0.665, 0.02).rx(-68), 0.185, 0.066, 180, { ...HOOD, k: 0.02 });
  s.box(C.t(0, 0.13, 0.31).rx(-8), [0.19, 0.105, 0.045], 0.045, { ...HOOD, c: "#fbbd14", k: 0.012 });
  s.group();
  both((i) => { s.tube(C, [i * 0.085, 0.57, 0.225], [i * 0.1, 0.5, 0.31], [i * 0.092, 0.36, 0.305], 0.0115, 0.0115, { c: WHITE }); s.limb(C, [i * 0.092, 0.36, 0.305], [i * 0.092, 0.325, 0.305], 0.016, 0.016, { c: ORANGE }); });
  s.group().limb(C, [0, 0.55, 0], [0, 0.8, 0.03], 0.13, 0.12, K_SKIN);
  // headphones round the neck
  s.group();
  s.ring(C.t(0, 0.735, 0.0).rx(-80), 0.262, 0.026, 128, { c: WHITE, gloss: 0.5 });
  both((i) => {
    const E = C.t(i * 0.215, 0.655, 0.225).ry(i * 32).rx(18);
    s.drum(E.rx(90), 0.045, 0.1, 0.09, 0.02, { c: WHITE, gloss: 0.5, k: 0.02 });
    s.drum(E.t(0, 0, 0.045).rx(90), 0.014, 0.062, 0.055, 0.008, { c: PINK, gloss: 0.5 });
  });
  kavinHead(s, C.t(0, 0.78, 0.03).ry(p.head?.[0] ?? 0).rx(p.head?.[1] ?? 0).rz(p.head?.[2] ?? 0).t(0, 0.41, 0.04), f, p.wind);

  let held = null;
  both((i, n) => {
    const hand = p.hands[n], shoulder = C.at(i * 0.3, 0.53, 0), M = hand.M(R), wrist = hand.phone ? wristOf(M, hand.side) : M.o;
    const e = elbow(shoulder, wrist, 0.38, 0.36, R.turn(i * 0.75, -0.8, hand.back ?? -0.2)), cuff = lerp(e, wrist, 0.86);
    s.group().limb(W, shoulder, e, 0.145, 0.118, HOOD).limb(W, e, cuff, 0.118, 0.088, { ...HOOD, k: 0.06 });
    s.limb(W, lerp(e, wrist, 0.84), lerp(e, wrist, 0.95), 0.072, 0.07, { c: "#fbb80a", k: 0.008 });
    s.group().limb(W, lerp(e, wrist, 0.7), wrist, 0.05, 0.048, K_SKIN);
    if (hand.phone) { grip(s, M, hand.side, K_SKIN); held = M; } else mitten(s, M, -i * (hand.flip ?? 1), K_SKIN, hand);
  });
  if (held) phone(s, held, p.phone);
  return { held };
}

// ---- a voice ----------------------------------------------------------------------------------
/** A voice note that became a small creature: soft, warm, patient. */
export function voice(s, M, r = 0.2, { squash = 1, look = [0, 0], blink = 1, glow = 1, happy = 0 } = {}) {
  const b = [r / Math.sqrt(squash), r * squash, r / Math.sqrt(squash)], c = { c: "#ff6aa4", skin: 1, gloss: 0.5, emit: 0.24 * glow };
  s.group().ball(M, b, c);
  const E = M.ry(look[0]).rx(-look[1]), at = (x, y) => E.t(x * r, y * r * squash, Math.sqrt(Math.max(0, 1 - x * x - y * y)) * b[2]);
  both((i) => {
    s.ball(at(i * 0.56, -0.14), [r * 0.17, r * 0.12, r * 0.2], { op: "paint", c: "#ff3b6f", emit: 0.4, k: r * 0.12, blend: 1 });
    if (blink > 0.3) s.ball(at(i * 0.34, 0.07), [r * 0.125, r * 0.18 * blink, r * 0.2], { op: "paint", c: INK, gloss: 0.9, k: 0.003 });
    else s.ball(at(i * 0.34, 0.03), [r * 0.14, r * 0.028, r * 0.2], { op: "paint", c: INK, k: 0.003, bend: 2.6 / r });
    if (blink > 0.4) s.ball(at(i * 0.34 - 0.035, 0.14), r * 0.052, { op: "paint", c: "#ffffff", emit: 1, k: 0.002 });
  });
  s.ball(at(0, -0.13 - 0.03 * happy), [r * 0.1, r * (0.022 + 0.05 * happy), r * 0.2], { op: "paint", c: INK, k: 0.003, bend: 2.2 / r * 0.55 });
  s.light(M.o, "#ff4f93", 0.7 * glow, r * 1.9, r * 1.9);
}
