/** 33.5 to 44: the call, "खाना खाया?", and now it is your turn. */
import { PICK_UP, RINGS } from "../timing.js";
import {
  CALL, ORANGE, PINK, SOFT, WHITE, YOURS, Place, at, back, clamp, into, io, lerp, out, seg, soft, wobble, world,
} from "../stage.js";
import { aim, dadi, fly, glow, iris, person, phone, rush, stand } from "./parts.js";

/** 1 while the bell sounds. */
const bell = (T) => Math.max(...RINGS.flatMap((begin) => [0, 0.6].map((d) => (T > begin + d && T < begin + d + 0.4 ? Math.sin(Math.PI * seg(T, begin + d, begin + d + 0.4)) ** 0.4 : 0))));

function call(stage, t) {
  const T = t + 33.5, k = 1.04, e = out(seg(t, -0.06, 0.45)), press = Math.sin(Math.PI * seg(t, 0.9, 1.2)), near = io(seg(t, 1.0, 2.1)), shake = T < PICK_UP ? bell(T) * Math.sin(t * 95) : 0;
  const place = at(-430, 620 * (1 - e), 300).ry(lerp(lerp(24, 13, soft(t / 1.5)), 0, near)).rx(lerp(4, 0, near)).rz(lerp(-5, 0, near) + shake * 0.7), screen = place.s(k).t(-195, -422, 1.2), button = screen.at(195, 431, 70);
  stage.cam({ ...aim(fly([0, 0, 0, 2240 - t * 40], [button[0], button[1], button[2], 323], near)), yaw: lerp(-5, 0, near), aperture: 8 * (1 - near) });
  glow(stage, -900, 300, 900, PINK, 0.14); glow(stage, 500, -300, 1000, YOURS, 0.16);
  stand(stage, at(70, -75, 4), "Then, a reason", seg(t, 0.15, 0.4), { size: 118, align: "left" });
  stand(stage, at(70, 62, 4), "to call.", seg(t, 0.3, 0.55), { size: 118, align: "left" });
  phone(stage, place, k, "call");
  const p = (x, y, z) => new Place(screen.m).by(at(x, y, z).m), breathe = 10 * Math.sin(t * 2.2);
  stage.float(screen, at(127.8 - 18 * e, 431, 24 + breathe), 120, PINK, { sheen: 0.05 }); stage.float(screen, at(262.2 + 18 * e, 431, 44 - breathe), 120, YOURS, { sheen: 0.05 });
  for (let i = 0; i < 9; i++) { const born = RINGS[0] - 33.5 + [0, 0.6, 1.2, 1.8][i % 4], age = t - born; if (i < 4 && age > 0) stage.ring(p(195, 431, 60), 120 + age * 260, 7, CALL, { print: false, a: 0.75 * Math.exp(-age * 2.4) }); }
  stage.shade(screen, at(195, 431, 70), 240, 240, 120, "#7fa08d", { a: 0.5 });
  const green = p(195, 431, 70 - press * 50).s(1 - press * 0.08);
  stage.box(green, 240, 240, 120, CALL, { sheen: 0.05 });
  stage.icon(green.t(0, -28 * (1 - near), 1).rz(shake * 12).s(lerp(1, 1.5, near)), "phone", 56, WHITE, { print: false });
  stage.text(green.t(0, 26 + 20 * near, 1), "Call Asha now", { size: 28, color: WHITE, print: false, a: 1 - near });
  iris(stage, WHITE, t, 0.1);
  rush(stage, t + 0.08, [PINK, YOURS, CALL]);
}

function khana(stage, t) {
  const T = t + 37, up = out(seg(T, PICK_UP, PICK_UP + 0.42)), talk = stage.level("khana", T), warm = soft(seg(t, 1.7, 2.6)), leave = into(seg(t, 2.6, 3));
  stage.cam({ x: 0, dist: 2230 - t * 26, yaw: lerp(-4, 3, soft(t / 3)), pitch: 1, aperture: 6 });
  glow(stage, -700, 200, 1000, PINK, 0.2 * up); glow(stage, 0, 600, 900, YOURS, 0.2 * warm);
  const say = back(seg(T, 37.72, 37.98), 1.4), two = back(seg(T, 38.12, 38.36), 1.4);
  const word = (x, y, words, k) => { if (k > 0) stage.text(at(x, y, 6).s(lerp(0.6, 1, k)), words, { size: 232, align: "left", a: clamp(k * 4) }); };
  word(-104, -180, "खाना", say); word(-104, 50, "खाया?", two);
  stand(stage, at(-96, 226, 4), "Have you eaten?", seg(t, 1.15, 1.45), { size: 84, weight: 600, align: "left", color: SOFT });
  // He leans on her, and where they touch the two colours print over each other.
  const hop = Math.sin(Math.PI * seg(t, 1.72, 2.05)) * 90, near = back(seg(t, 1.72, 2.12), 1.2), tilt = lerp(0, -9, near);
  // The two circles behind the button become the two of them.
  const from = (a, b) => lerp(a, b, up), pulse = wobble(t - 0.35, 14, 5);
  dadi(stage, world, at(from(-591, -560 - 6 * near), from(0, 40 - talk * 10), 70 * up), from(850, 300) * (1 + talk * 0.03), { bun: seg(up, 0.6, 1), squash: (0.04 - talk * 0.16 + 0.05 * pulse) * up, late: (stage.level("khana", T - 0.07) - 0.3) * 0.5, tilt: 3 * near, size: 0.95 * Math.max(0.01, up), shadow: 0.34 * up });
  person(stage, world, at(from(591, lerp(-245, -318, near)), from(0, 318 - hop), 90 * up), from(850, 135), YOURS, up > 0.5 ? "அ" : null, { tilt, squash: 0.12 * wobble(t - 2.05, 18, 6), shadow: 0.34 * up });
  stand(stage, at(-96, 356, 4), "2 words. He understood both.", seg(t, 1.9, 2.15), { size: 68, align: "left" });
  if (up < 1) { stage.flatten(); const r = 850 * (1 - up); stage.box(at(-250 * up, 60 * up), r * 2, r * 2, r, CALL); stage.icon(at(-250 * up, 60 * up), "phone", 582 * (1 - up), WHITE, { print: false }); }
  if (leave > 0) { stage.flatten(); stage.box(at(-300 * (1 - leave), 318 * (1 - leave)), 2700 * leave, 2700 * leave, 1350, YOURS); }
  rush(stage, t - 2.87, [PINK, ORANGE]);
}

const PRODUCTS = ["Saaras   Sarvam 105B   Mayura   Bulbul   Document AI", "Dictate   Prism   Token Factory   Dubbing"];
function end(stage, t) {
  // The yellow field is you. It draws back into the mark and rings.
  const back1 = io(seg(t, 0.74, 1.14)), pulse = 1 + 0.02 * Math.sin(t * 5) * back1, r = lerp(1500, 285, back1), x = lerp(0, 610, back1), y = lerp(0, -40, back1);
  stage.cam({ dist: 2200 - t * 16, yaw: lerp(0, -5, back1) + t, pitch: 1, aperture: 5 });
  glow(stage, 700, 300, 900, YOURS, 0.2 * back1); glow(stage, -900, -500, 900, PINK, 0.12 * back1);
  const ringing = t - 2.9 > 0 && t - 2.9 < 0.4 ? 1 : 0;
  for (let i = 0; i < 3; i++) { const age = t - 1.14 - i * 0.62; if (age > 0) stage.ring(at(x, y, 1), 285 + age * 330, 9, YOURS, { a: 0.8 * Math.exp(-age * 1.6) }); }
  const pinkIn = back(seg(t, 0.8, 1.22), 0.9);
  if (pinkIn > 0) stage.float(world, at(lerp(-1300, 325, pinkIn), y, 30), 285, PINK, { sheen: 0.07 });
  if (back1 > 0) stage.shade(world, at(x, y, 60), r * 2, r * 2, r, YOURS, { a: 0.34 * back1 });
  stage.disc(at(x + ringing * Math.sin(t * 90) * 5, y, 60).s(pulse), r, YOURS, { sheen: 0.07 * back1 });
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
  { id: "call", start: 33.5, length: 3.5, label: 1, draw: call },
  { id: "khana", start: 37, length: 3, label: 1, draw: khana },
  { id: "end", start: 40, length: 4, label: 1, draw: end },
];
