/** 10.5 to 26: the new site. The front page, the family room, recording, making the show, and the player. */
import {
  GREEN, INK, LINE, ORANGE, ORCHID, PINK, SOFT, WHITE, YOURS, Place, at, back, clamp, into, io, lerp, out, rand, seg, soft, wobble, world,
} from "../stage.js";
import { LANGUAGES, aim, dadi, fly, glow, person, phone, slam, stand, iris, tag } from "./parts.js";

const RED = "#ff4818"; // Pink printed over yellow.
const cover = (stage, colour, a) => { if (a > 0) { stage.flatten(); stage.box(at(0), 2200, 1300, 0, colour, { a: clamp(a) }); } };

// ---- 10.5, the front page ------------------------------------------------------------------------
/** Middle, radius, colour and language, as measured on the page. */
const VOICES = [
  [97.5, 153.2, 89.7, PINK, 0], [230.1, 118.1, 70.2, YOURS, 1], [214.5, 242.9, 81.9, ORANGE, 2], [339.3, 161, 60.4, GREEN, 3], [109.2, 301.4, 64.4, ORCHID, 4],
  [335.4, 266.4, 60.4, YOURS, 5], [23.4, 266.3, 42.9, PINK, 6], [214.5, 359.9, 42.9, PINK, 7], [314, 356, 52.6, ORCHID, 8], [39, 363.9, 44.9, YOURS, 9],
];
/** More voices than fit on the page: where they fly to around the name, how high, how large. */
const AROUND = [[-790, -400, 260, 104, PINK, 2], [-500, -330, 90, 62, ORCHID, 6], [-250, -440, 420, 92, YOURS, 4], [60, -330, 150, 78, ORANGE, 9], [-880, 420, 330, 96, ORANGE, 5], [-560, 400, 120, 74, PINK, 3], [-250, 470, 520, 100, ORCHID, 0], [90, 380, 200, 84, GREEN, 8], [-60, -150, 900, 64, PINK, 7], [-900, -120, 700, 70, YOURS, 10]];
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
    stage.text(foot.t(24, 26), "Ghar FM", { size: 292, align: "left", color: "#ff9fc4", blur: 22, a: 0.36 * name });
    stage.text(foot.rx(-88 * (1 - tip)).t(0, -115, 40), "Ghar FM", { size: 292, align: "left", deep: 40, side: PINK, a: clamp(name * 5) });
  }
  stand(stage, at(-858, 122, 2), "Your family's own radio show,", seg(t, 1.05, 1.35), { size: 66, align: "left", weight: 700 });
  stand(stage, at(-858, 204, 2), "in everyone's language.", seg(t, 1.35, 1.65), { size: 66, align: "left", weight: 700 });
  phone(stage, place, k, "home");
  AROUND.forEach(([x, y, z, r, colour, language], i) => {
    const open = out(seg(t, 0.25 + i * 0.03, 1.05 + i * 0.05)) * (1 - io(seg(t, 2.3 + i * 0.02, 2.95))), from = screen.at(195, 240, 2), sway = Math.sin(t * 1.7 + i * 1.9);
    if (open <= 0.01) return;
    const p = at(lerp(from[0], x, open), lerp(from[1], y, open) + sway * 16, lerp(from[2], z, open) + Math.sin(Math.PI * open) * 260).rz(sway * 8).ry(sway * 14), note = 1.05 + (i % 4) * 0.3;
    const hop = 1 + 0.14 * Math.exp(-Math.max(0, t - note) * 7) * (t > note), words = LANGUAGES[language][1];
    stage.float(world, p.s(hop * lerp(0.3, 1, open)), r, colour, { sheen: 0.07 });
    stage.text(p.t(0, 0, 1).s(hop * lerp(0.3, 1, open)), words, { size: Math.min(r * 0.6, (r * 166) / stage.wide(words, { size: 100 })), weight: 700, lh: 1.15, ink: !words.includes("\n") });
  });
  // The circles burst out of the screen, say hello on the four notes, and go back in.
  VOICES.forEach(([x, y, r, colour, language], i) => {
    const open = out(seg(t, 0.12 + i * 0.015, 0.95 + i * 0.03)) * (1 - io(seg(t, 2.35 + i * 0.03, 2.95))), wander = Math.sin(t * 1.9 + i * 2.1);
    const spread = 1 + open * 2.1, z = open * [620, 260, 380, 900, 480, 980, 760, 220, 300, 640][i] + 1.5, note = 1.05 + (i % 4) * 0.3, hello = t > note && t < 2.5;
    const flip = Math.abs(Math.cos(Math.PI * (seg(t, note - 0.09, note + 0.09) + seg(t, 2.42, 2.58)))), hop = 1 + 0.13 * Math.exp(-Math.max(0, t - note) * 7) * (t > note);
    const place = at(195 + (x - 195) * spread - open * (150 + 30 * Math.sin(t * 1.1 + i)), 240 + (y - 240) * (1 + open * 1.5) + wander * 26 * open, z).rz(wander * 7 * open).ry(open * wander * 16);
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
  const k = 2.6, lean = 57, dive = into(seg(t, 1.4, 2)), e = out(seg(t, 0, 0.85)), flat = Math.max(1 - e, dive);
  const place = at(0, 130, 0).rx(lean), screen = place.s(k).t(-195, -422, 1.2), p = (x, y, z = 2) => new Place(screen.m).by(at(x, y, z).m);
  stage.cam({
    ...aim(fly(fly([...screen.at(78.4, 197), 170], [40 * t, -250, -330, 1560 - t * 60], e), [...screen.at(195, 197), 150], dive)),
    yaw: lerp((5 - t * 6) * e, 0, dive), pitch: -lean * flat, roll: lerp(-14, 2.5 - t * 2, e) * (1 - dive), aperture: 7 * (1 - flat) + 2,
  });
  glow(stage, -1100, -700, 1200, ORCHID, 0.2); glow(stage, 1100, 300, 1200, ORANGE, 0.16);
  // The headline stands on the horizon, behind the phone.
  const far = at(0, -600, -1080);
  stand(stage, far, "Everyone leaves one voice note.", seg(t, 0.28, 0.62), { size: 126, deep: 16, side: PINK });
  phone(stage, place, k, "room-dadi", { next: "room-you", turn: seg(t, 1.0, 1.1), ground: 0.3 });
  ROOM.forEach(([x, colour, letter], i) => {
    const lands = [0.42, 9, 1.0][i], fall = i === 0 && t < 0.02 ? 1 : seg(t, lands - 0.46, lands), sit = 1 + wobble(t - lands, 26, 8) * 0.09;
    const up = i === 0 ? Math.sin(Math.PI * fall) * 130 : (1 - fall ** 2) * 420, roll = i === 0 ? 360 * io(fall) : (1 - fall) * 100;
    if (i > 0 && fall < 1) { stage.ring(p(x, 197), 66.5 * (i === 1 ? 1 + Math.sin(t * 12) * 0.025 : 1), 6, colour); stage.text(p(x, 197), letter, { size: 56, weight: 700, color: SOFT, ink: true }); }
    if (i === 1 || fall <= 0) return;
    const coin = at(x, 197, up + 1).rx(-roll).s(sit);
    stage.shade(screen, coin, 133, 133, 66.5, colour, { a: 0.4 });
    stage.disc(new Place(screen.m).by(coin.m), 66.5, colour, { sheen: 0.06 });
    stage.text(new Place(screen.m).by(coin.t(0, 0, 1).m), letter, { size: 56, weight: 700, ink: true });
  });
  // What they said stands up like a pop-up book.
  for (const [x, words, from, colour, size] of [[195, "", 0.6, WHITE, 38], [78.4, "अचार", 0.44, PINK, 38], [311.7, "mango tree", 1.02, ORCHID, 27]]) {
    const up = back(seg(t, from, from + 0.28), 1.5);
    if (up <= 0) continue;
    const card = p(x, 126, 3).rx(-lean * up).t(0, -26), wide = words ? Math.max(134, stage.wide(words, { size }) + 30) : 106;
    stage.box(card.t(0, 0, -3), wide, 52, 26, INK); stage.box(card, wide, 52, 26, colour);
    // Three dots: he has not said anything yet.
    if (!words) for (let i = -1; i <= 1; i++) stage.disc(card.t(i * 18, -5 * Math.max(0, Math.sin(t * 11 - i)), 0.5), 5.5, ORANGE, { print: false });
    else stage.text(card.t(0, 0, 0.5), words, { size, print: false });
  }
  if (dive > 0.3) stage.disc(p(195, 197, 3), 66.5 * out(seg(t, 1.72, 1.96)), ORANGE);
  cover(stage, ORANGE, seg(t, 1.93, 1.99));
}

// ---- 16, recording: his page on orange paper, and too much salt --------------------------------------
const GRAINS = Array.from({ length: 420 }, (_, i) => ({ x: rand(i) * 2300 - 1150, z: rand(i + 500) * 1300 - 60, late: rand(i + 900) * 1.5, spin: rand(i + 1300) * 700, size: 10 + rand(i + 1700) * 18 }));
function record(stage, t) {
  stage.paper(ORANGE);
  const k = 1.0, e = out(seg(t, 0, 0.75)), leave = into(seg(t, 2.55, 3)), going = seg(t, 0.5, 0.62), level = stage.level("salt", t + 16);
  const place = at(lerp(-40, -590, back(seg(t, 0.86, 1.2), 1.1)), 0, 300).ry(lerp(26, 15, soft(t / 3))).rx(lerp(10, 3, soft(t / 3))).rz(-4 - 6 * (wobble(t - 1.1, 24, 6) + wobble(t - 1.52, 24, 6) + 1.4 * wobble(t - 1.92, 24, 6))), screen = place.s(k).t(-195, -422, 1.2), mic = screen.at(195, 396);
  stage.cam({ ...aim(fly([...mic, 70], [0, 0, 0, 2230 - t * 50], e)), yaw: lerp(-15, 4, e) - t * 2, pitch: lerp(-3, 1, e), aperture: 10 * e });
  glow(stage, 700, -500, 1000, YOURS, 0.5); glow(stage, -900, 600, 900, PINK, 0.35);
  // The voice leaves the phone and runs across the paper.
  for (let i = 0; i < 9; i++) {
    const born = 0.52 + i * 0.25, age = t - born;
    if (age > 0) stage.ring(at(mic[0], mic[1], 1), 160 + age * 900, 46 * Math.exp(-age * 0.4), "#ff5a3a", { a: 0.8 * Math.exp(-age * 1.5) });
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
  const said = [["கொஞ்சம்", 1.0, -190, 0], ["உப்பு", 1.42, -190, 1], ["அதிகம்!", 1.82, -20, 0]], one = stage.wide("கொஞ்சம் ", { size: 138 });
  for (const [word, from, y, column] of said) slam(stage, at(-290 + column * one, y, 30), word, seg(t, from - 0.2, from + 0.12), { size: 138, align: "left", deep: 26, side: "#c2405e", from: 800, spin: 25, shadow: 0 });
  stand(stage, at(-284, 112, 6), "A little too much salt!", seg(t, 1.35, 1.65), { size: 74, align: "left", weight: 700 });
  tag(stage, at(-284, 244, 8), "Saaras writes his words down", ORANGE, seg(t, 1.9, 2.15), 42);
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
  const place = at(500, 0, 200).rx(lerp(0, 2, open)), screen = place.s(k).t(-195, -422, 1.2), arrive = out(seg(t, 0, 0.5)), middle = screen.at(195, 299);
  stage.cam({
    ...aim(fly(fly([...middle, 700], [lerp(150, -20, open), lerp(-60, 0, open), 330 * open, lerp(1560, 2000, open)], arrive), [...middle, 100], leave)),
    yaw: -52 * open - 5 * (1 - open) * (1 - leave), pitch: -15 * open, roll: -5 * open, aperture: 9,
  });
  glow(stage, 700, -400, 1000, YOURS, 0.24); glow(stage, -900, 500, 900, ORCHID, 0.16);
  phone(stage, place, k, "making");
  const parts = clamp((t - 0.25) / 2.0), done = Math.round(parts * 9), p = (x, y, z = 1) => new Place(screen.m).by(at(x, y, z).m);
  stage.box(p(195, 543.3), 350, 12, 6, LINE); stage.box(p(20 + (350 * parts) / 2, 543.3, 2), Math.max(12, 350 * parts), 12, 6, YOURS);
  stage.text(p(195, 565.3), `${done} of 9 parts ready`, { size: 16, weight: 400, body: true, color: SOFT, track: 0 });
  stage.text(p(195, 498), t < 0.95 ? "Writing the script" : done < 9 ? "Translated Dadi into Tamil" : "Your episode is ready", { size: 24, weight: 600 });
  const beat = 1 + 0.03 * Math.sin(t * Math.PI * 4);
  stage.float(screen, at(195, 298.9, 2 + 60 * open).s(beat), 57.6 * (1 + open * 0.8), YOURS, { sheen: 0.05 });
  PEOPLE.forEach(([colour, letter, words], i) => {
    const angle = ((i / 3) * 2 - 0.75) * Math.PI + (1 - seg(t, 0, 2.3)) ** 2 * 3.4, inside = back(seg(t, joinedAt[i], joinedAt[i] + 0.45), 1.6), far = lerp(115.2, 70.4, inside) * (1 + open * 0.4), r = 44.8 * (1 + open * 0.8);
    const spot = at(195 + Math.cos(angle) * far, 298.9 + Math.sin(angle) * far, 4 + open * (180 + i * 150) * lerp(1.25, 1, inside));
    stage.shade(screen, spot, r * 2, r * 2, r, colour, { a: 0.34 });
    if (inside < 0.1) stage.ring(new Place(screen.m).by(spot.m), r, 4 * (1 + open), colour); else stage.disc(new Place(screen.m).by(spot.m).s(0.9 + 0.1 * inside), r, colour, { sheen: 0.06 });
    stage.text(new Place(screen.m).by(spot.t(0, 0, 1).m), letter, { size: r * 0.64 * 1.1, weight: 700, ink: true });
  });
  stage.text(p(195, 298.9, 6 + 760 * open * 0), "அ", { size: 45 * (1 + open * 0.4), weight: 700, ink: true });
  iris(stage, ORANGE, t, 0.4);
  // Captions belong to the frame, so they stay readable while the camera flies.
  stage.flatten();
  stand(stage, at(-850, -205), "It becomes", seg(t, 0.2, 0.45), { size: 108, align: "left" });
  stand(stage, at(-850, -85), "one radio show.", seg(t, 0.35, 0.6), { size: 108, align: "left" });
  PEOPLE.forEach(([colour, , words], i) => tag(stage, at(-848, 70 + i * 100, 2), words, colour, seg(t, joinedAt[i], joinedAt[i] + 0.25) * (1 - seg(t, 2.75, 2.9)), 44));
  cover(stage, YOURS, seg(t, 2.93, 2.99));
}

// ---- 22, the player: her voice, then your language ---------------------------------------------------
const SAID = { hers: ["आज", "मैंने", "आम का", "अचार", "डाला है।"], yours: ["இன்று", "நான்", "மாங்காய்", "ஊறுகாய்", "போட்டேன்."] };
/** Words on a ring around the phone. The half behind it is drawn first. */
function ringOfWords(stage, t, words, turn, k0, size, side, behind) {
  words.forEach((word, i) => {
    const angle = turn + (i / words.length) * 360, depth = Math.cos((angle * Math.PI) / 180), k = seg(k0, i * 0.12, i * 0.12 + 0.45);
    if (depth < 0 !== behind || k <= 0) return;
    const p = at(0, 74, 230).rx(-9).rz(-7).ry(angle).t(0, 0, 690).ry(behind ? 180 : 0).s(lerp(0.4, 1, back(k)));
    stage.text(p, word, { size, deep: 20, side, a: clamp(k * 4) * clamp((depth + 1.25) * 1.1) });
  });
}
function player(stage, t) {
  const k = 1.42, swap = 2.0, e = out(seg(t, 0, 0.75)), land = seg(t, swap - 0.45, swap + 0.06), yours = back(seg(t, swap - 0.05, swap + 0.4), 1.5), leave = into(seg(t, 3.5, 4));
  const place = at(0, 150, 160).ry(lerp(-20, 13, soft(t / 3.6))).rx(6).rz(lerp(-5, 2, soft(t / 3.6))), screen = place.s(k).t(-195, -422, 1.2), p = (x, y, z = 1) => new Place(screen.m).by(at(x, y, z).m);
  const hers = stage.level("hers", t + 22), his = stage.level("yours", t + 22), talk = Math.max(hers, his), jolt = wobble(t - swap, 30, 7);
  const yx = lerp(351.2, 247.8, yours), end = screen.at(296, 317.7, 150);
  stage.cam({
    ...aim(fly(fly([...screen.at(195, 318), 150], [0, 10 + jolt * 14, 60, 2240 - t * 60], e), [...end, 30], leave)),
    yaw: lerp(lerp(20, -5, e) + soft(t / 4) * 9, -13, leave), pitch: lerp(-6, 1, soft(t / 4)), roll: jolt * 0.8, aperture: 12 * (1 - leave),
  });
  glow(stage, -900, 200, 1000, PINK, 0.24); glow(stage, 850, 0, 1100, YOURS, 0.4 * seg(t, swap - 0.2, swap + 0.3));
  const spin = -30 + t * 74, fresh = seg(t, 0.05, 1.0), after = seg(t, swap - 0.02, swap + 0.75), words = (behind) => {
    if (t < swap) ringOfWords(stage, t, SAID.hers, spin, fresh, 150, PINK, behind);
    else ringOfWords(stage, t, SAID.yours, spin, after, 118, YOURS, behind);
  };
  words(true);
  phone(stage, place, k, "player-real", { next: "player-yours", turn: seg(t, swap - 0.04, swap + 0.06) });
  const lift = lerp(20, 62, e) + talk * 26;
  dadi(stage, screen, at(lerp(195, 142.3, yours), 317.7, lift).rz(jolt * 5), 105.5 * (1 + talk * 0.04), { bun: out(seg(t, 0.35, 0.7)), late: hers - 0.4, squash: 0.05 - hers * 0.14, letterX: lerp(0, -46.4, yours), size: 0.72, shadow: 0.4 });
  // Yellow waits small at the edge, then sweeps past the camera and lands over her.
  const sweep = Math.sin(Math.PI * land), flick = t > 3 ? Math.floor((t - 3) / 0.125) + 2 : 2, letter = LANGUAGES[flick % 10][0];
  const flip = t > 3 ? Math.abs(Math.cos(Math.PI * (((t - 3) / 0.125) % 1))) ** 0.5 : 1;
  const yellow = at(yx + sweep * 170, 317.7 - sweep * 110, lift + 40 + sweep * 640).rz(-sweep * 60);
  person(stage, screen, yellow, lerp(44.3, 105.5 * (1 + his * 0.04), yours), YOURS, null, { shadow: 0.36 });
  stage.text(new Place(screen.m).by(yellow.t(48.5 * yours, 0, 2).s(1, flip).m), letter, { size: lerp(32, 76, yours), weight: 700, ink: true, a: 1 - seg(t, 3.75, 3.9) });
  words(false);
  // Captions belong to the frame: hers on the left, yours on the right.
  const gone = 1 - seg(t, 3.5, 3.7);
  stage.flatten();
  if (gone > 0) {
    stand(stage, at(-890, -400), "Her voice", seg(t, 0.15, 0.4) * gone, { size: 104, align: "left" }); stand(stage, at(-890, -286), "first.", seg(t, 0.28, 0.53) * gone, { size: 104, align: "left" });
    const k0 = seg(t, swap - 0.05, swap + 0.2) * gone;
    if (k0 > 0) stage.box(at(674, -342).s(out(k0), 1, 1), 480, 264, 60, YOURS);
    stand(stage, at(674, -398), "Then your", k0, { size: 96 }); stand(stage, at(674, -292), "language.", k0, { size: 96 });
    stand(stage, at(-886, -186), "Today I made", seg(t, 0.5, 0.75) * gone, { size: 50, weight: 600, align: "left", color: SOFT }); stand(stage, at(-886, -128), "mango pickle.", seg(t, 0.58, 0.83) * gone, { size: 50, weight: 600, align: "left", color: SOFT });
  }
  cover(stage, YOURS, seg(t, 3.92, 3.985));
  iris(stage, YOURS, t, 0.3);
}

export const site = [
  { id: "home", start: 10.5, length: 3.5, draw: home },
  { id: "room", start: 14, length: 2, label: 1, draw: room },
  { id: "record", start: 16, length: 3, label: 1, draw: record },
  { id: "making", start: 19, length: 3, draw: making },
  { id: "player", start: 22, length: 4, draw: player },
];
export { RED };
