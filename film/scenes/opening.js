/** 0 to 10.5: Dadi talks, Kavin is flattened, then his circle slides over hers. */
import { FLOOD } from "../timing.js";
import { INK, PINK, SOFT, YOURS, at, back, clamp, io, lerp, out, rand, seg, soft, wobble, world, into } from "../stage.js";
import { aim, dadi, fly, person, stand, zoom } from "./parts.js";

const LINES = [-385, -210, -35, 140, 315], SIZE = 134, LEFT = 0, FLOOR = 512, R = 190, KX = 480;
const home = { x: -545, y: 20, r: 300 };

/** Where every word lies in the paragraph. Measured once. */
let words = null;
function paragraph(stage) {
  if (words) return words;
  const x = [LEFT, LEFT, LEFT, LEFT, LEFT];
  words = FLOOD.map(([text, spoken, line], i) => {
    const wide = stage.wide(text, { size: SIZE }), place = { text, line, i, land: spoken + 0.16, x: x[line], wide };
    x[line] += wide + SIZE * 0.24;
    return place;
  });
  return words;
}
/** How far down the paragraph reaches, which is how much room Kavin has. */
function pressed(t, list) {
  let bottom = -600;
  for (const { land, line } of list) bottom = Math.max(bottom, lerp(-600, LINES[line] + 70, seg(t, land - 0.02, land + 0.05)));
  return bottom;
}
function kavin(stage, t, list, extra = {}) {
  const room = Math.min(R * 2, FLOOR - pressed(t, list)), squash = 1 - (room / (R * 2)) ** 2;
  const shiver = list.reduce((sum, { land, line }) => sum + (line > 1 ? wobble(t - land, 40, 9) * 0.05 : 0), 0);
  person(stage, world, at(KX, FLOOR - (R * Math.sqrt(1 - squash)), 3), R, YOURS, "அ", { squash: clamp(squash + shiver * (1 - squash), -0.2, 0.95), ...extra });
}

function flood(stage, t) {
  const list = paragraph(stage), talk = stage.level("flood", t), before = stage.level("flood", t - 0.07);
  const hit = list.reduce((sum, { land }) => sum + wobble(t - land, 34, 9), 0);
  const pull = io(seg(t, -0.12, 0.95));
  stage.cam({
    x: lerp(home.x - 20, 20, pull), y: lerp(home.y + 40, 0, pull) + hit * 7, dist: zoom(560, 2230, pull) - t * 12,
    yaw: lerp(-26, 5, soft(seg(t, 0, 4.7))), pitch: lerp(10, 2, soft(seg(t, 0, 4))), roll: lerp(-6, 0, pull), aperture: 9, focus: lerp(560, 2200, pull),
  });
  kavin(stage, t, list, { tilt: Math.sin(t * 3) * 6 + hit * 3 });
  dadi(stage, world, at(home.x, home.y + talk * 8, 60 + talk * 40).rz(Math.sin(t * 5.3) * 3), home.r * (1 + talk * 0.05), { squash: 0.13 - talk * 0.3, late: (before - 0.4) * 0.5 });
  for (const { text, land, line, x, wide, i } of list) {
    const k = seg(t, land - 0.42, land);
    if (k <= 0) continue;
    // Out of her mouth, over our heads, down onto the page.
    const e = k ** 1.25, far = Math.sin(Math.PI * Math.min(1, e * 1.02)), spin = (rand(i) - 0.5) * 80;
    const cx = lerp(home.x + 120, x + wide / 2, e), cy = lerp(home.y + 60, LINES[line], e) - far * (140 + rand(i + 9) * 160);
    const bounce = 1 + wobble(t - land, 30, 10) * 0.07, z = far * (820 + rand(i + 4) * 260);
    if (z > 4) stage.text(at(cx + z * 0.32, cy + z * 0.5, 0.5), text, { size: SIZE, color: "#a884b5", blur: 24, a: 0.45 });
    stage.text(at(cx, cy, z).rz(spin * far).ry(spin * 0.8 * far).s(lerp(0.25, 1, out(k * 1.4)) * bounce), text, { size: SIZE, deep: z > 4 ? 22 : 0, side: PINK, print: z <= 4 });
  }
}

function quiet(stage, t) {
  const list = paragraph(stage), pop = t - 1.32, close = out(seg(t, 0, 0.32));
  stage.cam({ x: lerp(20, 388, close), y: lerp(0, 395, close), dist: lerp(2120, 1240, close) - t * 34, yaw: lerp(5, -6, close), pitch: lerp(2, 8, close), aperture: 12 });
  // When he pops back, the whole paragraph is thrown off him.
  for (const { text, line, x, wide, i } of list) {
    const up = Math.max(0, pop - line * -0.012 - 0.03) * (1 + rand(i));
    stage.text(at(x + wide / 2 + up * (rand(i + 5) - 0.5) * 1800, LINES[line] - up * 3600, 1 + up * 2400).rz(up * (rand(i + 7) - 0.5) * 300), text, { size: SIZE });
  }
  if (pop < 0) kavin(stage, 9, list, { tilt: 0 });
  else {
    const e = back(seg(pop, 0, 0.3), 2.2);
    person(stage, world, at(KX, FLOOR - lerp(56, R, e) - Math.sin(Math.PI * seg(pop, 0, 0.4)) * 90, 60 * e), R, YOURS, "அ", { squash: lerp(0.9, 0, e), tilt: -24 * out(seg(pop, 0.1, 0.4)) });
  }
  const say = seg(t, 0.38, 0.56);
  stand(stage, at(660, 318, 4), "ம்ம்.", say, { size: 92 });
  stand(stage, at(660, 386, 4), "Mm-hm.", say, { size: 38, weight: 600, color: SOFT });
  stand(stage, at(-138, 436, 4), "15 words.", seg(t, 0.7, 0.9), { size: 62, align: "left" });
  stand(stage, at(-138, 494, 4), "He understood 0.", seg(t, 0.86, 1.06), { size: 40, align: "left", weight: 700 });
}

const HINDI = "आज मैंने\nआम का अचार डाला है।\nबिल्कुल वैसा, जैसा\nतुम्हारे दादाजी को\nपसंद था।";
const TAMIL = "இன்று நான்\nமாங்காய் ஊறுகாய்\nபோட்டேன். உங்கள்\nதாத்தாவுக்குப் பிடித்த\nமாதிரியே.";
const ENGLISH = ["Today I made", "mango pickle,", "just the way", "your grandfather", "liked it."];

function lens(stage, t) {
  const r = 415, px = -470, y = 58, z = 130, dive = into(seg(t, 3.45, 4)), turn = soft(seg(t, 0, 3.6));
  // The yellow circle comes from beside the camera, crosses slowly while she is heard, and rests almost on top.
  const x = lerp(1900, 470, out(seg(t, 0, 0.75))) - 470 + lerp(470, px + 36, soft(seg(t, 0.35, 3.0))), talk = stage.level("lens", t + 6.5);
  stage.cam({
    ...aim(fly([-10, 4, 0, lerp(2330, 2140, turn)], [-455, y, z, 90], dive)),
    yaw: lerp(-20, 13, turn), pitch: lerp(9, -2, turn), roll: lerp(2, 0, turn), aperture: 7,
  });
  const over = [[x, 0, r, 1]], outside = [[x, 0, r, -1]];
  ENGLISH.forEach((line, i) => stage.text(at(60, -236 + i * 128, 1), line, { size: 112, align: "left", clip: [[x - 60, y + 236 - i * 128, r + 14, -1]], rect: [Math.max(-40, x - 60), -200, 1400, 200] }));
  dadi(stage, world, at(px, y, 40), r, { letter: null, size: 0.0001, squash: 0.02 * (1 - talk) });
  const words = at(px, y, 44), shift = (list) => list.map(([cx, cy, cr, keep]) => [cx - px, cy, cr, keep]);
  stage.text(words, HINDI, { size: 93, lh: 1.34, clip: shift(outside) });
  stage.text(words, TAMIL, { size: 70, lh: 1.55, clip: shift(over), a: 1 - dive * 1.2 });
  person(stage, world, at(x, y, 44 + (z - 44) * 0.02), r * (1 + talk * 0.012), YOURS, null, { shadow: 0.3 });
}

export const opening = [
  { id: "flood", start: 0, length: 4.75, draw: flood },
  { id: "quiet", start: 4.75, length: 1.75, draw: quiet },
  { id: "lens", start: 6.5, length: 4, draw: lens },
];
export { INK };
