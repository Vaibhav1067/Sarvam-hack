/** 25.83 to 33.5: every language, an old letter, a video wish. */
import {
  CALL, GREEN, INK, LINE, ORANGE, ORCHID, PINK, SOFT, WHITE, YOURS, Place, at, back, clamp, into, io, lerp, out, rand, seg, soft, wobble, world,
} from "../stage.js";
import { LANGUAGES, aim, dadi, fly, glow, phone, slam, stand, iris, rush, tag } from "./parts.js";

const COLOURS = [PINK, ORANGE, ORCHID, GREEN, PINK, ORANGE, ORCHID];

// ---- 25.83, every language in one place ----------------------------------------------------------------
/** The palette at one brightness (relative luminance 0.42), so that only the hue changes and nothing flashes. */
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const light = (rgb) => rgb.reduce((sum, v, i) => sum + linear(v) * [0.2126, 0.7152, 0.0722][i], 0);
const even = (hex) => {
  const from = channels(hex), to = light(from) < 0.42 ? 1 : 0;
  let k = 0;
  while (k < 1 && (light(from.map((v) => lerp(v, to, k))) < 0.42) === (to === 1)) k += 0.005;
  return `#${from.map((v) => Math.round(lerp(v, to, k) * 255).toString(16).padStart(2, "0")).join("")}`;
};
const FIELDS = [PINK, GREEN, ORCHID, ORANGE].map(even);
/** Three greetings to a beat. The last of the eleven falls on the beat at 27.5. */
const EVERY = 1 / 6, STOP = 10 * EVERY;
function languages(stage, t) {
  const turn = Math.min(10, Math.floor((t + 0.01) / EVERY)), age = Math.max(0, t - turn * EVERY), after = Math.max(0, t - STOP), leave = into(seg(t, 2.42, 16 / 6));
  const burst = back(seg(after, 0, 0.42), 1.25), small = io(seg(after, 0.02, 0.32)), punch = 1 + 0.1 * Math.exp(-age * 20), r = lerp(350, 250, small);
  stage.cam({ dist: 2200, roll: leave * 26, aperture: 0 });
  // The colour of the last field draws away from the circle, and the paper is there again.
  const field = FIELDS[turn % 4], hole = after > 0 ? 1450 * seg(after, 0, 0.3) ** 1.5 + r * 0.9 : 0;
  if (after < 0.3) stage.box(at(0, 0, -2), 2300, 1400, 0, field, hole ? { clip: [[0, 0, hole, -1]] } : {});
  if (after < 0.3) stage.box(at(0, 0, -1).s(1 + 1.1 * out(seg(age, 0, 0.2))), r * 2, r * 2, r, WHITE, { a: 0.28 * (1 - seg(age, 0, 0.2)) });
  // The other ten were behind it all the time.
  if (after > 0) LANGUAGES.forEach(([letter], i) => {
    const angle = (i / 11) * Math.PI * 2 - Math.PI / 2 + (1 - burst) * 1.3 + t * 0.1, far = burst * (1 + leave * 1.5);
    const p = at(Math.cos(angle) * 700 * far, Math.sin(angle) * 385 * far, Math.sin(Math.PI * clamp(burst)) * 500 + (i % 3) * 30).rz(Math.sin(t * 3 + i) * 8), size = 84 + (i % 3) * 14;
    stage.float(world, p, size, COLOURS[(i * 3) % 7], { sheen: 0.08 }); stage.text(p.t(0, 0, 1), letter, { size, weight: 700, ink: true });
  });
  const middle = at(0, 0, 4).s(punch * (1 + leave * 6));
  stage.box(middle, r * 2, r * 2, r, YOURS, { sheen: 0.05 });
  const words = LANGUAGES[turn][1], gone = seg(after, 0.03, 0.1);
  if (gone < 1) stage.text(at(0, 0, 6).s(punch * (1 - 0.3 * gone)), words, { size: Math.min(210, (r * 164) / stage.wide(words.split("\n")[0], { size: 100 })), lh: 1.15, print: false, a: 1 - gone });
  slam(stage, at(0, -48, 60), "11 languages", seg(after, 0.1, 0.36), { size: 150, deep: 20, side: "#a4521f", from: 700, shadow: 0 });
  slam(stage, at(0, 88, 60), "One family", seg(after, 0.22, 0.48), { size: 100, from: 600, shadow: 0 });
}

// ---- 28.5, a letter from long ago ------------------------------------------------------------------------
const LETTER = [["प्रिय मीरा,", "அன்புள்ள மீரா,"], ["आम का", "மாங்காய்"], ["अचार", "ஊறுகாய்"]];
function letter(stage, t) {
  const k = 0.98, open = io(seg(t, 0.05, 0.5)), leave = into(seg(t, 2.46, 2.7)), w = 590, h = 250;
  const place = at(560, 10, 280).ry(lerp(-34, -20, soft(t / 2.5))).rx(4).rz(4), screen = place.s(k).t(-195, -422, 1.2), from = screen.at(163, 164);
  stage.cam({
    ...aim(fly(fly([...from, 260], [0, 0, 0, 2230 - t * 16], out(seg(t, 0, 0.55))), [-420, 0, 300, 160], leave)),
    yaw: lerp(20, -4, out(seg(t, 0, 0.7))) + t * 0.8, pitch: 3, roll: lerp(6, -1, out(seg(t, 0, 0.7))), aperture: 10,
  });
  glow(stage, -700, 400, 1000, PINK, 0.16); glow(stage, 600, -500, 900, YOURS, 0.2);
  phone(stage, place, k, "letter", { next: "letter-read", turn: seg(t, 0.95, 1.05) });
  if (t > 1) ["प्रिय मीरा,", "आम का", "अचार"].forEach((line, i) => stage.text(new Place(screen.m).by(at(20, 264 + i * 33, 2).m), line, { size: 24, weight: 400, align: "left", a: seg(t, 1 + i * 0.1, 1.1 + i * 0.1) }));
  // The page flies out of the screen and unfolds twice. Folded paper prints darker.
  const e = io(seg(t, 0, 0.5)), sheet = at(lerp(from[0], -545, e), lerp(from[1], -20, e), lerp(from[2], 170, e) + Math.sin(Math.PI * e) * 420).rz(lerp(0, -4, e)).ry(lerp(-34, 9, e)).s(lerp(0.26, 1, e));
  const top = sheet.t(0, -h / 2).rx(172 * (1 - open)).t(0, -h / 2), low = sheet.t(0, h / 2).rx(-172 * (1 - io(seg(t, 0.2, 0.62)))).t(0, h / 2), folds = [top, sheet, low];
  stage.shade(at(0), sheet, w, h * (1 + 2 * open), 0, PINK, { a: 0.3 * e });
  for (const fold of folds) stage.shape(fold, { w, h, r: 0, color: PINK, sheen: 0.05 });
  // Yellow comes over it, and the words under it are yours.
  const over = back(seg(t, 0.58, 0.92), 0.6), cx = lerp(1500, 6, over), cy = lerp(-300, 0, over), r = 405, rise = 26 + 70 * over;
  LETTER.forEach(([hers, yours], i) => {
    const y = (i - 1) * h * 0.86, words = sheet.t(-w / 2 + 52, y, rise), clip = [cx + w / 2 - 52, cy - y, r];
    if (t < 0.26 + i * 0.08) return;
    const look = { align: "left", a: seg(t, 0.26 + i * 0.08, 0.36 + i * 0.08) };
    stage.text(words, hers, { size: 128, ...look, clip: [[...clip, -1]] });
    if (over > 0) stage.text(words, yours, { size: [66, 98, 98][i], ...look, clip: [[...clip, 1]] });
  });
  if (over > 0) { const lid = sheet.t(cx, cy, rise + 3); stage.shade(at(0), lid, r * 2, r * 2, r, YOURS, { a: 0.3 }); stage.disc(lid, r, YOURS, { sheen: 0.06 }); }
  stand(stage, at(-92, -236, 4), "Old letters,", seg(t, 0.25, 0.5), { size: 92, align: "left" });
  stand(stage, at(-92, -130, 4), "read aloud.", seg(t, 0.4, 0.65), { size: 92, align: "left" });
  tag(stage, at(-130, 330, 60), "Document AI reads the page", PINK, seg(t, 1.0, 1.25), 34);
  iris(stage, YOURS, t, 0.32);
  if (leave > 0) { stage.flatten(); stage.box(at(lerp(-400, 0, leave), 0), 2700 * leave, 2700 * leave, 1350, INK); }
}

// ---- 31, a New Year wish at night -------------------------------------------------------------------------
/** How much of a spark shows at a place: none where the words stand. */
const clear = (x, y) => {
  const away = (left, top, right, bottom) => Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
  return clamp(Math.min(away(-960, -260, -330, 150), away(300, -120, 960, 220)) / 70);
};
const ROCKETS = [[0.1, -640, -390, PINK], [0.5, 640, -400, YOURS], [0.8, -700, 400, GREEN], [1.0, 620, 420, ORCHID], [1.25, -330, -470, ORANGE], [1.5, 900, -330, PINK], [1.5, -900, -300, YOURS], [1.9, 330, -470, GREEN], [2.0, -480, 440, ORCHID]];
function wish(stage, late) {
  const t = late + 0.2; // The page before it stays 0.2 seconds longer.
  stage.paper(INK); stage.dark = 0.35;
  const k = 1.02, e = back(seg(t, 0.12, 0.62), 1), yours = t > 1, leave = into(seg(t, 2.24, 2.48));
  const place = at(0, lerp(900, 0, e), 260).ry(lerp(-26, 12, soft(t / 2.4))).rx(3).rz(lerp(10, -3, soft(t / 2.2))), screen = place.s(k).t(-195, -422, 1.2), p = (x, y, z = 1) => new Place(screen.m).by(at(x, y, z).m);
  stage.cam({ dist: 2300 - t * 50 - leave * 500, yaw: lerp(9, -7, soft(t / 2.4)), pitch: -2, roll: Math.sin(t * 1.3) * 1.5, aperture: 10 });
  const plain = { print: false };
  for (const [x, y, r, colour] of [[-900, 500, 700, PINK], [900, -500, 800, ORCHID], [0, 100, 800, ORANGE]]) stage.disc(at(x, y, -200), r, colour, { blur: r * 0.9, a: 0.2, ...plain });
  // Fireworks made of the same circles.
  ROCKETS.forEach(([when, x, y, colour], n) => {
    const age = t - when;
    if (age <= 0 || age > 1.5) return;
    for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 10 + ring * 5; i++) {
      const angle = ((i + ring * 0.5) / (10 + ring * 5)) * Math.PI * 2 + n, far = (90 + ring * 105) * out(age * 1.25), size = (25 - ring * 4) * (1 - seg(age, 0.45, 1.4));
      if (size > 0.4) stage.disc(at(x + Math.cos(angle) * far, y + Math.sin(angle) * far + 60 * age * age, -200 + Math.sin(angle * 3 + n) * 200 * age), size, ring === 1 ? ORANGE : colour, { ...plain, a: (0.9 - ring * 0.12) * clear(x + Math.cos(angle) * far, y + Math.sin(angle) * far + 60 * age * age) });
    }
  });
  stand(stage, at(-590, -110, 40), "नया साल\nमुबारक!", yours ? 0 : seg(t, 0.25, 0.5), { size: 138, color: WHITE, print: false, lh: 1.16 });
  stand(stage, at(-590, -110, 40), "புத்தாண்டு\nவாழ்த்துகள்!", yours ? seg(t, 1, 1.25) : 0, { size: 88, color: YOURS, print: false, lh: 1.45 });
  stand(stage, at(-590, 110, 40), "Happy New Year!", seg(t, 0.45, 0.7), { size: 60, weight: 600, color: WHITE, print: false });
  stand(stage, at(585, -70, 40), "Video wishes,", seg(t, 0.3, 0.55), { size: 80, color: WHITE, print: false });
  stand(stage, at(585, 40, 40), "in their language.", seg(t, 0.45, 0.7), { size: 64, color: WHITE, print: false });
  const words = "Dubbed with Sarvam", wide = stage.wide(words, { size: 38, weight: 700 }), pill = back(seg(t, 1.05, 1.3));
  if (pill > 0) { stage.box(at(585, 158, 40).s(pill), wide + 90, 72, 36, YOURS); stage.text(at(585, 158, 42).s(pill), words, { size: 38, weight: 700, print: false }); }
  phone(stage, place, k, "wish", { ground: 0 });
  // Her video, drawn: Dadi under a string of lights, waving.
  const wave = Math.sin(t * 9), at0 = 60 + 40 * e, lit = at(195, 528.3, at0);
  stage.shade(screen, lit, 288, 288, 144, "#c9a9d4", { a: 0.5 });
  stage.box(p(195, 528.3, at0), 288, 288, 144, PINK); stage.box(p(195, 528.3, at0 + 1), 272, 272, 136, "#ffe9b0");
  const inside = (x, y) => [[-x, -y, 136, 1]];
  for (let i = 0; i < 9; i++) { const x = -120 + i * 30, y = -78 + 22 * Math.sin((i / 8) * Math.PI); stage.disc(p(195 + x, 528.3 + y, at0 + 3), 8 + 2.5 * Math.sin(t * 12 + i * 2), COLOURS[i % 4], { ...plain, clip: inside(x, y) }); }
  dadi(stage, new Place(p(195, 528.3, at0 + 5).m), at(wave * 7, 44).rz(wave * 9), 70, { shadow: 0, late: Math.cos(t * 9) * 0.5, squash: 0.05 * wave });
  // The switch between her voice and your language.
  const press = 1 - 0.1 * Math.sin(Math.PI * seg(t, 0.92, 1.12));
  for (const [x, wide2, name, on, colour] of [[129.4, 163.5, "In my language", yours, YOURS], [280.7, 123, "Real voice", !yours, PINK]]) {
    const pillAt = p(x, 712.3, 14).s(on ? press * 1.06 : 1);
    stage.box(pillAt, wide2, 56, 28, INK); stage.box(pillAt.t(0, 0, 0.5), wide2 - 4, 52, 26, on ? colour : WHITE); stage.text(pillAt.t(0, 0, 1), name, { size: 18, weight: 700 });
  }
  if (leave > 0) { stage.flatten(); stage.box(at(0, 0), 2700 * leave, 2700 * leave, 1350, WHITE); }
  rush(stage, t - 2.42, [PINK, YOURS, CALL]);
}

export const more = [
  { id: "languages", start: 26 - EVERY, length: 2.5 + EVERY, draw: languages },
  { id: "letter", start: 28.5, length: 2.7, draw: letter },
  { id: "wish", start: 31.2, length: 2.3, draw: wish },
];
