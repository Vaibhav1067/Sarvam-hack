/** 10.5 to 26: the new site. The front page, the family room, recording, making the show, and the player. */
import {
  GREEN, INK, LINE, ORANGE, ORCHID, PINK, SOFT, WHITE, YOURS, Place, at, back, clamp, into, io, lerp, out, rand, seg, soft, wobble, world,
} from "../stage.js";
import { LANGUAGES, aim, dadi, fly, glow, person, phone, slam, stand, tag } from "./parts.js";

const RED = "#ff4818"; // Pink printed over yellow.
const cover = (stage, colour, a) => { if (a > 0) { stage.flatten(); stage.box(at(0), 2200, 1300, 0, colour, { a: clamp(a) }); } };

// ---- 10.5, the front page ------------------------------------------------------------------------
/** Middle, radius, colour and language, as measured on the page. */
const VOICES = [
  [97.5, 153.2, 89.7, PINK, 0], [230.1, 118.1, 70.2, YOURS, 1], [214.5, 242.9, 81.9, ORANGE, 2], [339.3, 161, 60.4, GREEN, 3], [109.2, 301.4, 64.4, ORCHID, 4],
  [335.4, 266.4, 60.4, YOURS, 5], [23.4, 266.3, 42.9, PINK, 6], [214.5, 359.9, 42.9, PINK, 7], [314, 356, 52.6, ORCHID, 8], [39, 363.9, 44.9, YOURS, 9],
];
function home(stage, t) {
  const leave = into(seg(t, 2.92, 3.5)), k = 1.02;
  const place = at(590, 0, 330).ry(lerp(-30, -17, soft(seg(t, 0, 3)))).rx(5).rz(lerp(5, 2, soft(seg(t, 0, 3))));
  const screen = place.s(k).t(-195, -422, 1.2), near = screen.at(177, 132), dadiAt = screen.at(97.5, 153), e = out(seg(t, 0, 1.25));
  stage.cam({
    ...aim(fly(fly([...near, 20], [0, 0, 0, 2300 - t * 45], e), [...dadiAt, 50], leave)),
    yaw: lerp(lerp(28, -5, e) + t * 3.4, 17, leave), pitch: lerp(4, 0, e), roll: lerp(-14, 0, e), aperture: lerp(3, 13, e) * (1 - leave),
  });
  glow(stage, 650, 300, 900, PINK, 0.12); glow(stage, -800, -500, 900, YOURS, 0.14);
  // The name rises from the paper, a letter-high wall of ink.
  const name = seg(t, 0.62, 1.05), tip = back(name, 1.2), foot = at(-870, 40, 0);
  if (name > 0) {
    stage.text(foot.t(24, 26), "Ghar FM", { size: 292, align: "left", color: "#ff9fc4", blur: 22, a: 0.5 * name });
    stage.text(foot.rx(-88 * (1 - tip)).t(0, -115, 40), "Ghar FM", { size: 292, align: "left", deep: 40, side: PINK, a: clamp(name * 5) });
  }
  stand(stage, at(-858, 122, 2), "Your family's own radio show,", seg(t, 1.05, 1.35), { size: 66, align: "left", weight: 700 });
  stand(stage, at(-858, 204, 2), "in everyone's language.", seg(t, 1.35, 1.65), { size: 66, align: "left", weight: 700 });
  phone(stage, place, k, "home");
  // The circles burst out of the screen, say hello on the four notes, and go back in.
  VOICES.forEach(([x, y, r, colour, language], i) => {
    const open = out(seg(t, 0.12 + i * 0.015, 0.95 + i * 0.03)) * (1 - io(seg(t, 2.35 + i * 0.03, 2.95))), wander = Math.sin(t * 1.9 + i * 2.1);
    const spread = 1 + open * 1.5, z = open * (90 + rand(i + 3) * 430) + 1.5, note = 1.05 + (i % 4) * 0.3, hello = t > note && t < 2.5;
    const flip = Math.abs(Math.cos(Math.PI * (seg(t, note - 0.09, note + 0.09) + seg(t, 2.42, 2.58)))), hop = 1 + 0.13 * Math.exp(-Math.max(0, t - note) * 7) * (t > note);
    const place = at(195 + (x - 195) * spread - open * 70, 240 + (y - 240) * (1 + open * 0.85) + wander * 14 * open, z).rz(wander * 7 * open).ry(open * wander * 16);
    stage.shade(screen, place, r * 2, r * 2, r, colour, { a: 0.36 * open });
    const own = new Place(screen.m).by(place.m).s(hop);
    stage.disc(own, r, colour, { sheen: 0.07 * open });
    const [letter, greeting] = LANGUAGES[language], word = hello ? greeting : letter;
    const size = hello ? Math.min(r * 0.62, (r * 1.62 * 100) / stage.wide(greeting, { size: 100 })) : r * 0.98;
    stage.text(own.t(0, 0, 1).s(1, flip), word, { size, weight: 700, ink: true, lh: 1.1 });
  });
}

// ---- 14, the family room -------------------------------------------------------------------------
const ROOM = [[78.4, PINK, "अ", "अचार", "pickle"], [195, ORANGE, "அ", "", ""], [311.7, ORCHID, "A", "a mango tree", ""]];
function room(stage, t) {
  const k = 1.42, dive = into(seg(t, 1.42, 2)), e = out(seg(t, 0, 0.8));
  const place = at(-430, 400, 60).rx(34).rz(-7 + t * 1.6), screen = place.s(k).t(-195, -422, 1.2);
  const from = screen.at(78.4, 197), him = screen.at(195, 197);
  stage.cam({ ...aim(fly(fly([...from, 120], [20, 40, 0, 2200 - t * 60], e), [...him, 80], dive)), yaw: lerp(lerp(-10, 9, e) - t * 5, 0, dive), pitch: lerp(lerp(-34, 0, e), -34, dive), roll: lerp(0, 7 - t * 1.6, dive), aperture: 14 * (1 - dive) + 2 });
  glow(stage, -700, -300, 900, ORCHID, 0.16); glow(stage, 800, 500, 900, ORANGE, 0.12);
  phone(stage, place, k, "room-dadi", { next: "room-you", turn: seg(t, 1.0, 1.1) });
  ROOM.forEach(([x, colour, letter], i) => {
    const lands = [-1, 9, 0.98][i], fall = seg(t, lands - 0.5, lands), here = at(x, 197), sit = 1 + wobble(t - lands, 26, 8) * 0.08;
    if (fall < 1) stage.ring(new Place(screen.m).by(here.m), 66.5 * (i === 1 ? 1 + Math.sin(t * 12) * 0.02 : 1), 6, colour);
    if (fall < 1) stage.text(new Place(screen.m).by(here.m), letter, { size: 56, weight: 700, color: SOFT, ink: true });
    if (fall > 0) stage.float(screen, here.t(0, (1 - out(fall)) * -160, (1 - fall ** 2) * 620 + 1).rx((1 - fall) * 70).s(sit), 66.5, colour, { sheen: 0.05 }), stage.text(new Place(screen.m).by(here.m).t(0, (1 - out(fall)) * -160, (1 - fall ** 2) * 620 + 2).rx((1 - fall) * 70).s(sit), letter, { size: 56, weight: 700, ink: true });
  });
  // What they said stands on the screen like a pop-up book.
  const up = (x, y, words, k0, colour, size) => { const e2 = back(k0, 1.3); if (k0 > 0) stage.text(new Place(screen.m).by(at(x, y, 2).rx(-78 * e2).t(0, -size * 0.42).m), words, { size, deep: 7, side: colour, a: clamp(k0 * 5) }); };
  up(70, 150, "अचार", seg(t, 0.3, 0.55), PINK, 74); up(330, 150, "mango tree", seg(t, 1.0, 1.25), ORCHID, 50);
  stand(stage, at(110, -60, 4), "Everyone leaves", seg(t, 0.3, 0.6), { size: 108, align: "left" });
  stand(stage, at(110, 60, 4), "one voice note.", seg(t, 0.5, 0.8), { size: 108, align: "left" });
  if (dive > 0.35) { const fill = out(seg(t, 1.76, 1.97)); stage.disc(new Place(screen.m).by(at(195, 197, 2).m), 66.5 * fill, ORANGE); }
  cover(stage, ORANGE, seg(t, 1.93, 1.99));
}

// ---- 16, recording: his page on orange paper, and too much salt --------------------------------------
const GRAINS = Array.from({ length: 260 }, (_, i) => ({ x: rand(i) * 2300 - 1150, z: rand(i + 500) * 1300 - 60, late: rand(i + 900) * 1.5, spin: rand(i + 1300) * 700, size: 9 + rand(i + 1700) * 14 }));
function record(stage, t) {
  stage.paper(ORANGE);
  const k = 1.0, e = out(seg(t, 0, 0.75)), leave = into(seg(t, 2.55, 3)), going = seg(t, 0.5, 0.62), level = stage.level("salt", t + 16);
  const place = at(-590, 0, 300).ry(lerp(26, 15, soft(t / 3))).rx(lerp(10, 3, soft(t / 3))).rz(-4), screen = place.s(k).t(-195, -422, 1.2), mic = screen.at(195, 396);
  stage.cam({ ...aim(fly([...mic, 70], [0, 0, 0, 2230 - t * 50], e)), yaw: lerp(-15, 4, e) - t * 2, pitch: lerp(-3, 1, e), aperture: 10 * e });
  glow(stage, 700, -500, 1000, YOURS, 0.5); glow(stage, -900, 600, 900, PINK, 0.35);
  // The voice leaves the phone and runs across the paper.
  for (let i = 0; i < 7; i++) {
    const born = 0.55 + i * 0.32, age = t - born;
    if (age > 0) stage.ring(at(mic[0], mic[1], 1), 160 + age * 900, 34 * Math.exp(-age * 0.5), "#ff6a3d", { a: 0.42 * Math.exp(-age * 1.5) });
  }
  phone(stage, place, k, "record", { next: "recording", turn: going, tint: "#a03a2a" });
  const lift = 60 * going + level * 60, own = new Place(screen.m).by(at(195, 395.9).m), press = 1 - 0.1 * Math.sin(Math.PI * seg(t, 0.42, 0.62));
  if (going > 0) {
    stage.disc(own.t(0, 0, 1), 112 * (1.12 + level * 0.34 + 0.05 * Math.sin(t * 9)), ORANGE, { a: 0.2 * going });
    stage.disc(own.t(0, 0, 2), 112 * (1.07 + level * 0.18), ORANGE, { a: 0.45 * going });
  }
  for (const [x, y, colour, letter] of [[51.5, 325.3, PINK, "अ"], [338.5, 460.6, ORCHID, "A"]]) {
    const p = new Place(screen.m).by(at(x, y, 1).m).s(1 + level * 0.12);
    stage.ring(p, 28, 4, colour); stage.text(p, letter, { size: 24, weight: 700, ink: true });
  }
  stage.shade(screen, at(195, 395.9, lift + 1), 224, 224, 112, "#c98a6a", { a: 0.4 });
  const disc = own.t(0, 0, lift + 3).s(press * (1 + level * 0.06));
  stage.box(disc, 224, 224, 112, ORANGE, { sheen: 0.05 });
  stage.icon(disc.t(0, going > 0.5 ? -14 : -24, 1), going > 0.5 ? "stop" : "mic", going > 0.5 ? 80 : 64, INK);
  stage.text(disc.t(0, going > 0.5 ? 34 : 34, 1), going > 0.5 ? "Stop" : "Record", { size: 30 });
  if (going > 0) {
    // The seconds roll like an old counter.
    const left = 30 - Math.max(0, t - 0.55), whole = Math.ceil(left), roll = back(seg(whole - left, 0, 0.25)), p = new Place(screen.m).by(at(170, 201, 2).m);
    for (const [n, y] of [[whole, (1 - roll) * -70], [whole + 1, roll * 70]]) if (n <= 30) stage.text(p.t(0, y), String(n), { size: 72, align: "right", rect: [-200, -38 - y, 20, 40 - y], a: going });
    stage.text(p.t(11, 15), "seconds left", { size: 24, weight: 600, align: "left", a: going });
  }
  // கொஞ்சம் உப்பு அதிகம்!
  const said = [["கொஞ்சம்", 1.0, -190, 0], ["உப்பு", 1.42, -190, 1], ["அதிகம்!", 1.82, -20, 0]], one = stage.wide("கொஞ்சம் ", { size: 150 });
  for (const [word, from, y, column] of said) slam(stage, at(-255 + column * one, y, 30), word, seg(t, from - 0.2, from + 0.12), { size: 150, align: "left", deep: 26, side: "#c2405e", from: 800, spin: 25, shadow: 0 });
  stand(stage, at(-248, 118, 6), "A little too much salt!", seg(t, 1.35, 1.65), { size: 74, align: "left", weight: 700 });
  tag(stage, at(-248, 250, 8), "Saaras writes his words down", ORANGE, seg(t, 1.9, 2.15), 42);
  const salt = seg(t, 1.42, 1.5);
  if (salt > 0) for (const { x, z, late, spin, size } of GRAINS) {
    const age = t - 1.42 - late;
    if (age > 0 && age < 1.6) stage.box(at(x + age * 40, -760 + 620 * age + 780 * age * age, z).rz(spin * age).rx(spin * age * 0.7), size, size, 2, WHITE);
  }
  if (leave > 0) { stage.flatten(); stage.box(at(lerp(-590, 0, leave), 0), 2600 * leave, 2600 * leave, 1300, ORANGE); }
}

// ---- 19, making the show: four sheets of colour in the air become one picture -------------------------
const PEOPLE = [[PINK, "अ", "Sarvam 105B writes the show"], [ORANGE, "அ", "Mayura translates"], [ORCHID, "A", "Bulbul speaks"]];
function making(stage, t) {
  const joinedAt = [0.5, 1.0, 1.5], open = out(seg(t, 0, 0.55)) * (1 - io(seg(t, 1.7, 2.35))), k = 1.02, leave = into(seg(t, 2.6, 3));
  const place = at(-470, 0, 200).rx(lerp(0, 2, open)), screen = place.s(k).t(-195, -422, 1.2), arrive = out(seg(t, 0, 0.5)), middle = screen.at(195, 299);
  stage.cam({
    ...aim(fly(fly([...middle, 700], [lerp(0, 40, open), 0, 330 * open, lerp(2180, 2100, open)], arrive), [...middle, 100], leave)),
    yaw: 52 * open + 5 * (1 - open) * (1 - leave), pitch: -16 * open, roll: 5 * open, aperture: 9,
  });
  glow(stage, -700, -400, 1000, YOURS, 0.22); glow(stage, 900, 500, 800, ORCHID, 0.14);
  phone(stage, place, k, "making");
  const parts = clamp((t - 0.25) / 2.0), done = Math.round(parts * 9), p = (x, y, z = 1) => new Place(screen.m).by(at(x, y, z).m);
  stage.box(p(195, 543.3), 350, 12, 6, LINE); stage.box(p(20 + (350 * parts) / 2, 543.3, 2), Math.max(12, 350 * parts), 12, 6, YOURS);
  stage.text(p(195, 565.3), `${done} of 9 parts ready`, { size: 16, weight: 400, body: true, color: SOFT, track: 0 });
  stage.text(p(195, 498), t < 0.95 ? "Writing the script" : done < 9 ? "Translated Dadi into Tamil" : "Your episode is ready", { size: 24, weight: 600 });
  const beat = 1 + 0.03 * Math.sin(t * Math.PI * 4);
  stage.float(screen, at(195, 298.9, 2 + 60 * open).s(beat), 57.6 * (1 + open * 0.5), YOURS, { sheen: 0.05 });
  PEOPLE.forEach(([colour, letter, words], i) => {
    const angle = ((i / 3) * 2 - 0.75) * Math.PI + (1 - seg(t, 0, 2.3)) ** 2 * 3.4, inside = back(seg(t, joinedAt[i], joinedAt[i] + 0.45), 1.6), far = lerp(115.2, 70.4, inside) * (1 + open * 0.35), r = 44.8 * (1 + open * 0.45);
    const spot = at(195 + Math.cos(angle) * far, 298.9 + Math.sin(angle) * far, 4 + open * (170 + i * 185) * lerp(1.25, 1, inside));
    stage.shade(screen, spot, r * 2, r * 2, r, colour, { a: 0.34 });
    if (inside < 0.1) stage.ring(new Place(screen.m).by(spot.m), r, 4 * (1 + open), colour); else stage.disc(new Place(screen.m).by(spot.m).s(0.9 + 0.1 * inside), r, colour, { sheen: 0.06 });
    stage.text(new Place(screen.m).by(spot.t(0, 0, 1).m), letter, { size: r * 0.64 * 1.1, weight: 700, ink: true });
  });
  stage.text(p(195, 298.9, 6 + 760 * open * 0), "அ", { size: 45 * (1 + open * 0.4), weight: 700, ink: true });
  // Captions belong to the frame, so they stay readable while the camera flies.
  stage.flatten();
  stand(stage, at(120, -205), "It becomes", seg(t, 0.2, 0.45), { size: 108, align: "left" });
  stand(stage, at(120, -85), "one radio show.", seg(t, 0.35, 0.6), { size: 108, align: "left" });
  PEOPLE.forEach(([colour, , words], i) => tag(stage, at(122, 70 + i * 100, 2), words, colour, seg(t, joinedAt[i], joinedAt[i] + 0.25) * (1 - seg(t, 2.75, 2.9)), 44));
  cover(stage, YOURS, seg(t, 2.93, 2.99));
}

// ---- 22, the player: her voice, then your language ---------------------------------------------------
function player(stage, t) {
  const k = 1.03, swap = 2.0, e = out(seg(t, 0, 0.7)), land = seg(t, swap - 0.42, swap + 0.06), yours = back(seg(t, swap - 0.05, swap + 0.4), 1.5), leave = into(seg(t, 3.55, 4));
  const place = at(-590, 0, 300).ry(lerp(34, 16, soft(t / 3.4))).rx(5).rz(lerp(-9, -3, soft(t / 3.4))), screen = place.s(k).t(-195, -422, 1.2), p = (x, y, z = 1) => new Place(screen.m).by(at(x, y, z).m);
  const hers = stage.level("hers", t + 22), his = stage.level("yours", t + 22), talk = Math.max(hers, his), jolt = wobble(t - swap, 30, 7);
  const wait = 70 + 10 * Math.sin(t * 2.4), yx = lerp(351.2, 247.8, yours), end = screen.at(247.8, 317.7, 110);
  stage.cam({
    ...aim(fly(fly([...screen.at(195, 318), 150], [0, jolt * 10, 0, 2260 - t * 45], e), [...end, 34], leave)),
    yaw: lerp(lerp(-30, -6, e) + soft(t / 4) * 16, -16, leave), pitch: lerp(-3, 3, soft(t / 4)), aperture: 11 * (1 - leave),
  });
  glow(stage, -900, 200, 900, PINK, 0.16); glow(stage, 700, 100, 1000, YOURS, 0.26 * seg(t, swap - 0.2, swap + 0.3));
  // What is heard is printed big on the paper beside the phone. It turns over like a card.
  const turn = seg(t, swap - 0.12, swap + 0.2), front = turn < 0.5, card = at(-200, 40, 40).rx(front ? -180 * turn : 180 - 180 * turn);
  const big = (words, y, k0, size) => slam(stage, card.t(0, y), words, k0, { size, align: "left", from: 500, spin: 12, shadow: 0 });
  if (front) { big("आज मैंने", -90, seg(t, 0.12, 0.4), 168); big("आम का अचार डाला है।", 90, seg(t, 0.62, 0.95), 104); }
  else { stage.text(card.t(0, -90), "இன்று நான்", { size: 128, align: "left" }); stage.text(card.t(0, 60), "மாங்காய் ஊறுகாய்", { size: 108, align: "left" }); stage.text(card.t(0, 180), "போட்டேன்.", { size: 108, align: "left" }); }
  stand(stage, at(-200, 330, 4), "Today I made mango pickle.", seg(t, 0.75, 1.0), { size: 56, weight: 600, align: "left", color: SOFT });
  stand(stage, at(-200, -270, 4), "Her voice first.", seg(t, 0.1, 0.35) * (t < swap - 0.05 ? 1 : 0), { size: 96, align: "left" });
  if (t >= swap - 0.05) {
    const wide = stage.wide("Then your language.", { size: 96 }), k0 = seg(t, swap - 0.05, swap + 0.22);
    stage.box(at(-200 + wide / 2, -272, 3).s(out(k0), 1, 1), wide + 70, 132, 66, YOURS);
    stand(stage, at(-200, -270, 5), "Then your language.", k0, { size: 96, align: "left" });
  }
  phone(stage, place, k, "player-real", { next: "player-yours", turn: seg(t, swap - 0.04, swap + 0.06) });
  // The time line runs on.
  const at0 = lerp(0.42, 0.62, clamp(t / 4));
  stage.box(p(20 + 350 * at0, 747, 3), 5, 22, 2, INK);
  const lift = lerp(30, wait, e) + talk * 26;
  dadi(stage, screen, at(lerp(195, 142.3, yours), 317.7, lift).rz(jolt * 5), 105.5 * (1 + talk * 0.04), { bun: out(seg(t, 0.35, 0.7)), late: hers - 0.4, squash: 0.05 - hers * 0.14, letterX: lerp(0, -46.4, yours), size: 0.72, shadow: 0.4 });
  // Yellow waits small at the edge, then sweeps past the camera and lands over her.
  const sweep = Math.sin(Math.PI * land), flick = t > 3 ? Math.floor((t - 3) / 0.125) + 2 : 2, letter = LANGUAGES[flick % 10][0];
  const flip = t > 3 ? Math.abs(Math.cos(Math.PI * (((t - 3) / 0.125) % 1))) ** 0.5 : 1;
  const yellow = at(yx + sweep * 190, 317.7 - sweep * 120, lift + 46 + sweep * 760).rz(-sweep * 60);
  person(stage, screen, yellow, lerp(44.3, 105.5 * (1 + his * 0.04), yours), YOURS, null, { shadow: 0.36 });
  stage.text(new Place(screen.m).by(yellow.t(48.5 * yours, 0, 2).s(1, flip).m), letter, { size: lerp(32, 76, yours), weight: 700, ink: true, a: 1 - leave });
  cover(stage, YOURS, seg(t, 3.92, 3.985));
}

export const site = [
  { id: "home", start: 10.5, length: 3.5, draw: home },
  { id: "room", start: 14, length: 2, label: 1, draw: room },
  { id: "record", start: 16, length: 3, label: 1, draw: record },
  { id: "making", start: 19, length: 3, label: 1, draw: making },
  { id: "player", start: 22, length: 4, label: 1, draw: player },
];
export { RED };
