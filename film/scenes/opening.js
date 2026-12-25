/** 0 to 10.5: Dadi talks, Kavin is flattened, then his circle slides over hers. */
import { AT, FLOOD, LENGTH } from "../timing.js";
import { INK, PINK, SOFT, YOURS, at, back, clamp, io, lerp, out, rand, seg, soft, wobble, world, into } from "../stage.js";
import { aim, dadi, fly, iris, person, rush as through, stand, zoom } from "./parts.js";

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

function flood(stage, moment) {
  // Frame 0 stands still, sharp and complete, because it is the picture people see before they press play.
  const t = moment < 0.02 ? 0 : moment, list = paragraph(stage), talk = Math.max(stage.level("flood", t), 0.75 * (1 - seg(t, 0, 0.2))), before = stage.level("flood", t - 0.07);
  const hit = list.reduce((sum, { land }) => sum + wobble(t - land, 34, 9), 0);
  const pull = soft(seg(t, 0.02, 0.5));
  stage.cam({
    x: lerp(-330, 0, pull), y: lerp(-40, 0, pull) + hit * 7, dist: zoom(1340, 2230, pull) - t * 12,
    yaw: lerp(-14, 5, soft(seg(t, 0, 4.7))), pitch: lerp(5, 2, soft(seg(t, 0, 4))), roll: lerp(-5, 0, pull), aperture: 9 * seg(t, 0, 0.3), focus: lerp(1300, 2200, pull),
  });
  kavin(stage, t, list, { tilt: Math.sin(t * 3) * 6 + hit * 3 });
  names(stage, t);
  dadi(stage, world, at(home.x, home.y + talk * 8, 60 + talk * 40).rz(Math.sin(t * 5.3) * 3), home.r * (1 + talk * 0.05), { squash: 0.13 - talk * 0.3, late: (before - 0.4) * 0.5 });
  for (const { text, land, line, x, wide, i } of list) {
    const k = seg(t, land - 0.42, land);
    if (k <= 0) continue;
    if (i === 0) {
      // The first word is already in the air.
      const e = soft(seg(t, 0.03, 0.4)), z = 90 * (1 - e) + Math.sin(Math.PI * e) * 120;
      stage.text(at(lerp(-20, x + wide / 2, e), lerp(-60, LINES[0], e), z).rz(-7 * (1 - e)).ry(-10 * (1 - e)).s(lerp(1.5, 1, e) * (1 + wobble(t - 0.4, 30, 10) * 0.07)), text, { size: SIZE, deep: z > 4 ? 22 : 0, side: PINK, print: z <= 4 });
      continue;
    }
    // Out of her mouth, over our heads, down onto the page.
    const e = k ** 1.25, far = Math.sin(Math.PI * Math.min(1, e * 1.02)), spin = (rand(i) - 0.5) * 80;
    const cx = lerp(home.x + 120, x + wide / 2, e), cy = lerp(home.y + 60, LINES[line], e) - far * (140 + rand(i + 9) * 160);
    const bounce = 1 + wobble(t - land, 30, 10) * 0.07, z = far * (820 + rand(i + 4) * 260);
    if (z > 4) stage.text(at(cx + z * 0.32, cy + z * 0.5, 0.5), text, { size: SIZE, color: "#a884b5", blur: 24, a: 0.45 });
    stage.text(at(cx, cy, z).rz(spin * far).ry(spin * 0.8 * far).s(lerp(0.25, 1, out(k * 1.4)) * bounce), text, { size: SIZE, deep: z > 4 ? 22 : 0, side: PINK, print: z <= 4 });
  }
}

/** For whoever watches without sound: who these two are. */
function names(stage, t) {
  stand(stage, at(-890, 344, 4), "Dadi speaks Hindi.", seg(t, 0.55, 0.8), { size: 52, align: "left" });
  stand(stage, at(-890, 402, 4), "Her grandson speaks Tamil.", seg(t, 0.95, 1.2), { size: 52, align: "left" });
}

function quiet(stage, t) {
  const list = paragraph(stage), pop = t - 1.5, rush = into(seg(t, 1.72, 1.99)), close = out(seg(t, 0, 0.32));
  stage.cam({ x: lerp(0, 366, close), y: lerp(0, 395, close), dist: lerp(2120, 1240, close) - t * 34, yaw: lerp(5, -6, close), pitch: lerp(2, 8, close), aperture: 12 });
  // When he pops back, the whole paragraph is thrown off him.
  for (const { text, line, x, wide, i } of list) {
    const up = Math.max(0, pop - line * -0.012 - 0.03) * (1 + rand(i));
    stage.text(at(x + wide / 2 + up * (rand(i + 5) - 0.5) * 1800, LINES[line] - up * 3600, 1 + up * 2400).rz(up * (rand(i + 7) - 0.5) * 300), text, { size: SIZE });
  }
  if (pop < 0) kavin(stage, 9, list, { tilt: 0 });
  else {
    const e = back(seg(pop, 0, 0.3), 2.2);
    person(stage, world, at(lerp(KX, 366, rush), lerp(FLOOR - lerp(56, R, e) - Math.sin(Math.PI * seg(pop, 0, 0.4)) * 90, 395, rush), 60 * e + rush * 1040), R, YOURS, "அ", { squash: lerp(0.9, 0, e), tilt: -24 * out(seg(pop, 0.1, 0.4)) });
  }
  const say = seg(t, 0.3, 0.46);
  stand(stage, at(660, 286, 4), "ம்ம்.", say, { size: 92 });
  stand(stage, at(660, 352, 4), "Mm-hm.", say, { size: 38, weight: 600, color: SOFT });
  stand(stage, at(-156, 436, 4), "15 words.", seg(t, 0.62, 0.8), { size: 62, align: "left" });
  stand(stage, at(-156, 494, 4), "He understood 0.", seg(t, 0.74, 0.92), { size: 40, align: "left", weight: 700 });
  if (rush > 0) { stage.flatten(); stage.box(at(250 * (1 - rush), -130 * (1 - rush)), 2600 * rush, 2600 * rush, 1300, YOURS); }
}

const HINDI = "आज मैंने\nआम का अचार डाला है।\nबिल्कुल वैसा, जैसा\nतुम्हारे दादाजी को\nपसंद था।";
const TAMIL = "இன்று நான்\nமாங்காய் ஊறுகாய்\nபோட்டேன். உங்கள்\nதாத்தாவுக்குப் பிடித்த\nமாதிரியே.";
const ENGLISH = ["Today I made", "mango pickle,", "just the way", "your grandfather", "liked it."];

function lens(stage, t) {
  const r = 415, px = -470, y = 58, z = 130, dive = into(seg(t, 3.2, 3.75)), turn = soft(seg(t, 0, 3.4)), sweep = 1 - out(seg(t, 0, 0.7));
  // The yellow circle comes from beside the camera, crosses slowly while she is heard, and rests almost on top.
  const x = lerp(480, px + 8, soft(seg(t, 0.35, 2.8))) * (1 - sweep), high = 1900 * sweep, under = x + high * 4, talk = stage.level("lens", t + 6.75);
  stage.cam({
    ...aim(fly([-10, 4, 0, lerp(2330, 2140, turn)], [-455, y, z, 90], dive)),
    yaw: lerp(-20, 13, turn), pitch: lerp(9, -2, turn), roll: lerp(2, 0, turn), aperture: 7,
  });
  const over = [[under, 0, r, 1]], outside = [[under, 0, r, -1]];
  ENGLISH.forEach((line, i) => stage.text(at(60, -236 + i * 128, 1), line, { size: 112, align: "left", clip: [[under - 60, y + 236 - i * 128, r + 14, -1]], rect: [Math.max(-40, under - 60), -200, 9999, 200] }));
  dadi(stage, world, at(px, y, 40), r, { letter: null, size: 0.0001, squash: 0.02 * (1 - talk) });
  const words = at(px, y, 44), shift = (list) => list.map(([cx, cy, cr, keep]) => [cx - px, cy, cr, keep]);
  stage.text(words, HINDI, { size: 87, lh: 1.42, clip: shift(outside) });
  stage.text(words, TAMIL, { size: 67, lh: 1.6, clip: shift(over), a: 1 - seg(dive, 0.85, 1) });
  person(stage, world, at(x, lerp(y, 0, sweep), 46 + high), r * (1 + talk * 0.012), YOURS, null, { shadow: 0.3 });
  iris(stage, YOURS, t, 0.3, -300, 0);
  through(stage, t - 3.75, [YOURS, PINK, "#ff7a1a"]);
}

export const opening = [
  { id: "flood", start: AT.flood, length: LENGTH.flood, draw: flood },
  { id: "quiet", start: AT.quiet, length: LENGTH.quiet, draw: quiet },
  { id: "lens", start: AT.lens, length: LENGTH.lens, draw: lens },
];
export { INK };
