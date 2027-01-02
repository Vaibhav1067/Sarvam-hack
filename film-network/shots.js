/** The looks: every shot is a function of time that gives a scene, a camera and lamps. */
import { Scene, at, add, back, clamp, drift, lerp, seg, soft } from "./engine.js";
import { dadi, kavin, voice, WHITE } from "./characters.js";
import { balcony, metro } from "./sets.js";

const screens = "/film/assets/screens/";
export const PAGES = { recording: screens + "recording.webp", home: screens + "home.webp", record: screens + "record.webp" };

export const MORNING = {
  keyDir: [0.62, 0.72, 0.62], keyCol: ["#ffe7c4", 2.1], keySize: 0.13, rimDir: [-0.5, 0.45, -0.75], rimCol: ["#ffb0d8", 0.6],
  zenith: ["#ffe6d2", 0.8], horizon: ["#ffd2a0", 0.85], ground: ["#e8946a", 0.5], bounce: ["#ffd9c0", 0.62],
  sunDir: [0.24, 0.16, -1], sunCol: ["#ffcf70", 0.8], skyTop: ["#ffb9cf", 1.15], skyLow: ["#ffdcae", 1.6], haze: ["#ffc6b4", 1.4], hazeFrom: 9, hazeDepth: 17, exposure: 0.86, vignette: 0.45,
};
export const NIGHT = {
  keyDir: [-0.5, 0.55, 0.85], keyCol: ["#d79af0", 0.42], keySize: 0.2, rimDir: [0.5, 0.5, -0.8], rimCol: ["#d99bff", 0.55],
  zenith: ["#6e2a78", 0.42], horizon: ["#8a3590", 0.3], ground: ["#5a2360", 0.35], bounce: ["#a45a9c", 0.2],
  sunDir: [-0.1, 0.3, -1], sunCol: ["#ff9ac8", 0.1], skyTop: ["#57206c", 0.6], skyLow: ["#c75a94", 0.75], haze: ["#9a4590", 0.6], hazeFrom: 8, hazeDepth: 12, exposure: 1.27, vignette: 1.1,
};
export const METRO = {
  keyDir: [0.45, 0.8, 0.85], keyCol: ["#fff0dc", 1.75], keySize: 0.22, rimDir: [-0.45, 0.6, -0.55], rimCol: ["#ffc48a", 0.9],
  zenith: ["#fff0e6", 0.85], horizon: ["#ffd3b0", 0.8], ground: ["#a868b8", 0.45], bounce: ["#ffe0d6", 0.6],
  sunDir: [-0.4, 0.25, -1], sunCol: ["#ffd27a", 0.8], skyTop: ["#ffa9b4", 1.3], skyLow: ["#ffd3b0", 1.6], haze: ["#ffc8b4", 1.4], hazeFrom: 8.5, hazeDepth: 11, exposure: 0.88, vignette: 0.45,
};

/** How a mouth moves when somebody talks, without words. */
const talk = (t) => clamp(0.42 + 0.34 * Math.sin(t * 13.1) + 0.26 * Math.sin(t * 21.7 + 1) + 0.18 * Math.sin(t * 5.3));
const blinks = (t, times) => 1 - Math.max(0, ...times.map((b) => 1 - Math.abs(clamp((t - b) / 0.09, -1, 1.6)) ** 1.5 * 1));

/** Dadi tells her phone about her day. t = 0 is the still. */
function morning(t, live = 0) {
  const s = new Scene(), say = live * talk(t), beat = live * drift(t * 2.4, 1), slow = live * drift(t, 3), follow = live * soft(seg(t, 1, 1.4)) * (1 - soft(seg(t, 2.25, 2.7)));
  balcony(s, { t });
  const lids = live ? clamp(blinks(t, [0.55, 2.3]), 0, 1) : 1;
  dadi(s, {
    at: [-0.55, 0, 0.1], yaw: 40, lean: 7 + beat * 2.5, tilt: slow * 2, twist: beat * 5, squash: 1 + beat * 0.012, sway: slow,
    head: [-17 + slow * 6 + follow * 13, -4 + beat * 5 - follow * 5, -5 + slow * 4],
    face: { look: [9 + follow * 8, follow * 14], lids: lids * 0.9, cheer: 0.55, brows: 0.75 + beat * 0.3, worry: 0.15, open: live ? 0.12 + say * 0.88 : 0.8, wide: live ? 0.75 - say * 0.25 : 0.62, smile: 0.62 },
    hands: [
      { M: (R) => R.t(-0.5 - 0.09 * beat, 1.42 + 0.17 * beat, 0.42 + 0.06 * beat).rz(14 + beat * 20).rx(-14).ry(38), curl: 0.16 + 0.1 * slow, spread: 0.9, thumb: 1, flip: -1 },
      { M: (R) => R.t(0.27, 1.5 + 0.02 * beat, 0.93).ry(180 + 8).rx(-48 + beat * 3), phone: 1, side: -1 },
    ],
    phone: { lamp: 0.55 },
  });
  // the voice hops out
  const go = live ? seg((t - 0.9) % 10, 0, 1.5) : 0.5, jump = live ? go : 0.4, start = [0.12, 1.8, 0.7], end = [2.7, 2.14, 0.1];
  if (jump > 0) {
    const p = add(lerp(start, end, jump), [0, Math.sin(jump * Math.PI) * 0.4, 0]), size = back(seg(jump, 0, 0.22), 2.2), fast = Math.cos(jump * Math.PI);
    // drops of voice between the phone and the ball
    for (let i = 1; i < 6; i++) {
      const k = jump - i * 0.062 - 0.035, d = 0.05 * (1 - i / 7) * Math.min(1, seg(k, 0, 0.05)) * (1 - seg(jump, 0.75, 1));
      if (d > 0.002) s.group().ball(at(...add(lerp(start, end, k), [0, Math.sin(k * Math.PI) * 0.4, 0])), d, { c: "#ff6aa4", emit: 0.7, gloss: 0.5 });
    }
    voice(s, at(...p).rz(-18 * fast), 0.2 * Math.max(0.05, size), { squash: 1 + 0.16 * Math.abs(fast) * (jump > 0.05 ? 1 : -1), look: [-6, 4], happy: 1 });
  }
  return { scene: s, page: "recording", lamps: MORNING, camera: { from: [0.5, 1.85, 6.6], to: [0.36, 1.76, 0], fov: 21, lens: 0.055, focus: [-0.4, 1.9, 0.35] } };
}

/** Kavin smiles at his phone. Three voices wait. */
function train(t) {
  const s = new Scene(), sway = drift(t, 2);
  metro(s, { t: t + 2.2 });
  kavin(s, {
    at: [-0.85, 0.66, -0.05], yaw: 13, lean: 1 + sway, tilt: 1.5 + sway, head: [4, 9, -5 + sway], wind: sway,
    face: { look: [-7, -17], lids: 0.9, cheer: 0.34, brows: [0.25, 0.6], worry: 0.1, open: 0, wide: 0.72, smile: 0.95, side: 0.008 },
    hands: [
      { M: (R) => R.t(-0.12, 0.62, 0.66).ry(180 - 10).rx(-24), phone: 1, side: 1 },
      { M: (R) => R.t(0.33, 0.33, 0.42).rx(98).rz(-8), curl: 0.2, spread: 0.35, thumb: 0.5, flip: -1, back: -0.7 },
    ],
    phone: { c: WHITE, lamp: 0.25 },
  });
  const sit = 0.645, breathe = (n) => 0.94 + 0.02 * Math.sin(t * 2 + n);
  voice(s, at(0.12, sit + 0.21, 0.02), 0.225, { squash: breathe(0), look: [-26, 22] });
  voice(s, at(0.66, sit + 0.185, 0.06), 0.2, { squash: breathe(1), look: [-34, 16] });
  voice(s, at(1.17, sit + 0.2, 0), 0.215, { squash: breathe(2) * 0.97, look: [-30, 12], blink: 0.05 });
  return { scene: s, page: "home", lamps: METRO, camera: { from: [0.55, 1.75, 6.3], to: [0.1, 1.5, 0], fov: 22, lens: 0.06, focus: [-0.6, 1.7, 0.3] } };
}

/** Night: she thinks it is the network. */
function roof(t) {
  const s = new Scene(), wave = drift(t, 1), stool = [0.2, 0, 0];
  balcony(s, { night: 1, stool, t });
  dadi(s, {
    at: [0.2, 0.6, 0], yaw: 12, lean: -3, tilt: 5 + wave, tiptoe: 1, sway: 0.6 + wave * 0.4,
    head: [2, -15, 9 + wave * 2],
    face: { look: [12, 17], lids: 1, cheer: 0.12, brows: 1, worry: 0.75, open: 0.3, wide: 0, smile: -0.3 },
    hands: [
      { M: (R) => R.t(-0.56, 1.36 + wave * 0.04, 0.16).rz(62).ry(30), curl: 0.12, spread: 1, thumb: 1, flip: -1 },
      { M: (R) => R.t(0.62 + wave * 0.03, 2.62, 0.3).ry(-52).rx(24).rz(-10 + wave * 5), phone: 1, side: 1, raise: 1 },
    ],
    phone: { lamp: 2.2, glow: 1.15, colour: "#ffb0d0" },
  });
  s.light([0.72, 2.95, 0.85], "#ffd0dc", 2.1, 0.58);
  s.light([-0.75, 2.5, 1.5], "#ffbe88", 1.0, 0.7);
  s.group().ball(at(4.5, 5.8, -20), 0.7, { c: "#ffe7b0", emit: 1.4 });
  s.light([4.5, 5.8, -20], "#ffd9a0", 0.9, 0.5, 1.7);
  return { scene: s, page: "home", lamps: NIGHT, camera: { from: [0.1, 1.35, 7.6], to: [0.34, 1.8, 0], fov: 27.6, lens: 0.07, focus: [0.25, 2.2, 0.25] } };
}

/** Close pictures, to judge the faces. */
const close = (shot, to, from) => (t) => { const m = shot(t); return { ...m, camera: { from, to, fov: 13, lens: 0.03 } }; };

export const SHOTS = {
  dadi: (t) => morning(t), kavin: train, night: roof, test: (t) => morning(t, 1),
  dadiClose: close((t) => morning(t), [-0.4, 1.95, 0.3], [0.42, 1.95, 6.6]), kavinClose: close(train, [-0.8, 1.85, 0.2], [0.4, 1.85, 6.4]),
};
