/** 38 to 48: the call, "खाना खाया?", and now it is your turn. */
import { MOUTH, sparrow } from "../sparrow.js";
import { AT, LENGTH, PICK_UP, RINGS } from "../timing.js";
import {
  CALL, ORANGE, PINK, SOFT, WHITE, YOURS, Place, at, back, clamp, into, io, lerp, out, seg, soft, wobble, world,
} from "../stage.js";
import { aim, dadi, fly, glow, iris, person, phone, rush, stand } from "./parts.js";

/** 1 while the bell sounds, until she answers. */
const bell = (T) => T >= PICK_UP ? 0 : Math.max(...RINGS.flatMap((begin) => [0, 0.6].map((d) => (T > begin + d && T < begin + d + 0.4 ? Math.sin(Math.PI * seg(T, begin + d, begin + d + 0.4)) ** 0.4 : 0))));

/** Where the three of them wait: she is only an outline until she answers. */
const WAIT = { dadi: [-480, -10, 215], green: [0, 10, 140], kavin: [420, 70, 108] };
function call(stage, t) {
  const T = t + AT.call, k = 1.04, e = out(seg(t, 0, 0.5)), press = Math.sin(Math.PI * seg(t, 0.7, 0.98)), go = io(seg(t, 1.0, 1.55)), quiet = soft(seg(t, 1.1, 3.1)), shake = bell(T) * Math.sin(t * 95);
  const falls = into(seg(t, 1.0, 1.6)), lean = lerp(24, 13, soft(t / 1.5)), still = at(-430, 0, 300).ry(lean).rx(4).rz(-5).s(k).t(-195, -422, 1.2);
  // Slowly closer and closer, and the light goes down to the three of them.
  stage.cam({ x: -20 * go, y: 20 * go, dist: lerp(2240 - t * 40, 2080 - 350 * soft(seg(t, 1.1, 3.2)), go), yaw: lerp(-5, 0, go), aperture: 7 });
  stage.dark = lerp(0.05, 0.14, quiet);
  glow(stage, -900, 300, 900, PINK, 0.14 * (1 - quiet)); glow(stage, 500, -300, 1000, YOURS, 0.16 * (1 - quiet));
  const caption = 1 - seg(t, 1.2, 1.36);
  stand(stage, at(70, -75, 4), "Then, a reason", seg(t, 0.1, 0.32) * caption, { size: 118, align: "left" });
  stand(stage, at(70, 62, 4), "to call.", seg(t, 0.2, 0.42) * caption, { size: 118, align: "left" });
  if (falls < 1) phone(stage, at(-430 - falls * 260, 900 * (1 - e) + falls * 1500, 300).ry(lean).rx(4 - falls * 50).rz(-5 - falls * 24), k, "call");
  const flown = (x, y, z, [tx, ty, tr]) => { const f = still.at(x, y, z); return { x: lerp(f[0], tx, go), y: lerp(f[1] + 900 * (1 - e), ty, go), z: lerp(f[2], 60, go), r: lerp(120 * k, tr, go) }; };
  // Each ring runs out from the button, and she trembles when it reaches her.
  for (const begin of RINGS) for (const d of [0, 0.6]) for (const more of [0, 0.13, 0.26]) { const age = T - begin - d - more; if (age > 0 && age < 1.5) stage.ring(at(WAIT.green[0], WAIT.green[1], 1), WAIT.green[2] + age * 620, 15 * Math.exp(-age * 1.2), CALL, { a: 0.62 * Math.exp(-age * 2.3) }); }
  const her = flown(109.8, 431, 24, WAIT.dadi), you = flown(280.2, 431, 44, WAIT.kavin), green = flown(195, 431, 70, WAIT.green), hears = bell(T - 0.12) * Math.sin(t * 80) * go;
  const empty = seg(go, 0.35, 0.85), line = at(her.x + hears * 7, her.y, her.z);
  if (empty < 1) stage.disc(line, her.r, PINK, { sheen: 0.05, a: 1 - empty });
  if (empty > 0) { stage.ring(line, her.r, 11, PINK, { a: empty }); stage.ring(line.t(her.r * 0.46, -her.r * 1.02, -4), her.r * 0.4, 11, PINK, { a: empty }); }
  // Kavin starts alone in the middle, becomes "you" on the page, and then waits. Every ring lifts him, every pause lets him sink.
  const hope = bell(T) * go, pause = (1 - bell(T)) * seg(t, 1.6, 1.8), closer = 46 * soft(seg(t, 1.6, 3.2)), letter = Math.max(1 - seg(t, 0.02, 0.2), seg(go, 0.4, 0.9));
  person(stage, world, at(lerp(0, you.x, e) - closer, lerp(0, you.y - 900 * (1 - e) * (1 - go), e) - hope * 26 + pause * 8, lerp(40, you.z, e)), lerp(64, you.r, e), YOURS, letter > 0 ? "அ" : null, { squash: 0.1 * pause - 0.08 * hope, tilt: -8 * go, size: 0.95 * Math.max(0.01, letter), shadow: 0.34 });
  const button = at(green.x + shake * 5, green.y, green.z + 1).s((1 - press * 0.1) * (1 + 0.05 * bell(T)));
  stage.shade(world, button, green.r * 2, green.r * 2, green.r, "#7fa08d", { a: 0.5 });
  stage.box(button, green.r * 2, green.r * 2, green.r, CALL, { sheen: 0.05 });
  stage.icon(button.t(0, -30 * (1 - go), 1).rz(shake * 14), "phone", lerp(58, 118, go), WHITE, { print: false });
  stage.text(button.t(0, 28, 1), "Call Asha now", { size: 29, color: WHITE, print: false, a: 1 - seg(go, 0, 0.3) });
}

function khana(stage, late) {
  const t = late + 0.2, up = out(seg(t, 0.2, 0.62)), talk = stage.level("khana", late + AT.khana), warm = soft(seg(t, 1.7, 2.6)), leave = into(seg(t, 2.6, 3));
  stage.cam({ x: lerp(-20, 0, up), y: lerp(20, 0, up), dist: lerp(1730, 2230 - t * 26, up), yaw: lerp(0, lerp(-4, 3, soft(t / 3)), up), pitch: up, aperture: 6 });
  stage.dark = lerp(0.14, 0.05, up);
  glow(stage, -700, 200, 1000, PINK, 0.2 * up); glow(stage, 0, 600, 900, YOURS, 0.2 * warm);
  const say = back(seg(t, 0.72, 0.98), 1.4), two = back(seg(t, 1.12, 1.36), 1.4);
  const word = (x, y, words, k) => { if (k > 0) stage.text(at(x, y, 6).s(lerp(0.6, 1, k)), words, { size: 232, align: "left", a: clamp(k * 4) }); };
  word(-104, -180, "खाना", say); word(-104, 50, "खाया?", two);
  stand(stage, at(-96, 226, 4), "Have you eaten?", seg(t, 1.15, 1.45), { size: 84, weight: 600, align: "left", color: SOFT });
  // He leans on her, and where they touch the two colours print over each other.
  const hop = Math.sin(Math.PI * seg(t, 1.72, 2.05)) * 90, near = back(seg(t, 1.72, 2.12), 1.2), tilt = lerp(-8, -9, near);
  const from = (a, b) => lerp(a, b, up), pulse = wobble(t - 0.35, 14, 5), [dx, dy, dr] = WAIT.dadi, [kx, ky, kr] = WAIT.kavin;
  // She answers: the outline fills, and the button between them is gone.
  if (up < 1) stage.ring(at(from(dx, -560), from(dy, 40), 60), from(dr, 300), 11, PINK, { a: 1 - up });
  dadi(stage, world, at(from(dx, -560 - 6 * near), from(dy, 40 - talk * 10), from(60, 70)), from(dr, 300) * (1 + talk * 0.03), { a: clamp(up * 1.6), squash: (0.04 - talk * 0.16 + 0.05 * pulse) * up, late: (stage.level("khana", late + AT.khana - 0.07) - 0.3) * 0.5, tilt: 3 * near, size: 0.95 * Math.max(0.01, up), shadow: 0.34 * up });
  person(stage, world, at(from(kx - 46, lerp(-245, -318, near)), from(ky, 318 - hop), from(60, 90)), from(kr, 135), YOURS, "அ", { tilt, squash: 0.12 * wobble(t - 2.05, 18, 6), shadow: 0.34 });
  stand(stage, at(-96, 356, 4), "2 words. He understood both.", seg(t, 1.9, 2.15), { size: 68, align: "left" });
  const shut = 1 - into(seg(t, 0.2, 0.36));
  if (shut > 0) { stage.box(at(0, 10, 61), 280 * shut, 280 * shut, 140 * shut, CALL); stage.icon(at(0, 10, 62), "phone", 118 * shut, WHITE, { print: false }); }
  if (leave > 0) { stage.flatten(); stage.box(at(-300 * (1 - leave), 318 * (1 - leave)), 2700 * leave, 2700 * leave, 1350, YOURS); }
  rush(stage, t - 2.87, [PINK, ORANGE]);
}

const PRODUCTS = ["Saaras   Sarvam 105B   Mayura   Bulbul   Document AI", "Dictate   Prism   Token Factory   Dubbing"];
function end(stage, t) {
  // The yellow field is you. It draws back into the mark and rings.
  const back1 = io(seg(t, 0.74, 1.14)), r = lerp(1500, 0, back1), x = lerp(0, 610, back1), y = lerp(0, -40, back1);
  stage.cam({ dist: 2200 - t * 16, yaw: lerp(0, -5, back1) + t, pitch: 1, aperture: 5 });
  glow(stage, 700, 300, 900, PINK, 0.16 * back1); glow(stage, -900, -500, 900, PINK, 0.12 * back1);
  if (r > 1) stage.disc(at(x, y, 40), r, YOURS);
  // The sparrow flies in and lands, looks at us with its head on one side, sings one ring of sound, and blinks.
  const fly2 = seg(t, 0.78, 1.32), land = wobble(t - 1.32, 17, 6), look = soft(seg(t, 1.75, 1.98)) * (1 - soft(seg(t, 2.95, 3.2))), sing = back(seg(t, 2.2, 2.34), 1.6) * (1 - soft(seg(t, 2.72, 2.95))), breath = Math.sin(t * 3.4) * seg(t, 1.6, 2);
  const high = 440, foot = at(lerp(1250, 520, soft(fly2)), lerp(-760, -70, fly2 ** 1.5) - Math.abs(Math.sin(Math.PI * seg(t, 1.46, 1.68))) * 34, 70).t(0, high / 2).rz(lerp(16, 0, fly2) - 9 * look - 3 * sing).s(1 + 0.12 * land + 0.006 * breath, 1 - 0.12 * land + 0.014 * breath + 0.03 * sing, 1).t(0, -high / 2);
  const scale = high / 202, mouth = foot.at((MOUTH[0] - 132) * scale, (MOUTH[1] - 127) * scale);
  for (const [late, wide] of [[0, 1], [0.12, 0.6]]) { const age = t - 2.26 - late; if (age > 0) stage.ring(at(mouth[0], mouth[1], 30), 30 + 560 * (1 - Math.exp(-age * 0.9)), 26 * wide * Math.exp(-age * 0.5), YOURS, { a: 0.95 * wide * Math.exp(-age * 0.75) }); }
  if (fly2 > 0) sparrow(stage, world, foot, high, { sing, blink: Math.sin(Math.PI * seg(t, 3.3, 3.48)), flap: fly2 < 1 ? Math.sin(t * 52) * 0.8 : 0.16 * sing, shadow: 0.34 });
  // Two words, as large as they go, then they make room for the name.
  const big = (words, y0, y1, k0) => { const e = back(seg(t, k0, k0 + 0.28), 1.3), size = lerp(300, 150, back1); if (e > 0) stage.text(at(lerp(-860, -866, back1), lerp(y0, y1, back1), 70).s(lerp(0.8, 1, e)), words, { size, align: "left", a: clamp(e * 4), deep: 22 * (1 - back1), side: "#c98a00", print: false }); };
  big("Now call", -160, -385, -0.08); big("yours.", 150, -235, 0.36);
  const row = (words, y0, k0, o) => stand(stage, at(-860, y0, 4), words, seg(t, k0, k0 + 0.25), { align: "left", ...o });
  row("Ghar FM", -20, 1.04, { size: 124 });
  row("Team Cracked. Built with Sarvam.", 112, 1.08, { size: 52, weight: 700 });
  row("#SarvamYearEndHackathon", 186, 1.11, { size: 46, weight: 600 });
  row("github.com/Vaibhav1067/Sarvam-hack", 250, 1.14, { size: 46, weight: 600 });
  PRODUCTS.forEach((line, i) => row(line, 344 + i * 72, 1.17 + i * 0.03, { size: 54, weight: 700, track: 0 }));
  rush(stage, t + 0.13, [PINK, ORANGE]);
}

export const ending = [
  { id: "call", start: AT.call, length: LENGTH.call, label: 1, draw: call },
  { id: "khana", start: AT.khana, length: LENGTH.khana, label: 1, draw: khana },
  { id: "end", start: AT.end, length: LENGTH.end, label: 1, draw: end },
];
