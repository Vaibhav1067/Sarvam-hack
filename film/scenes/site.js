/** 10.5 to 25.3: the new site. The front page, the family room, recording, making the show, and the player. */
import {
  GREEN, INK, LINE, ORANGE, ORCHID, PINK, SOFT, WHITE, YOURS, Place, at, back, clamp, into, io, lerp, out, rand, seg, soft, wobble, world,
} from "../stage.js";
import { sparrow } from "../sparrow.js";
import { AT, LENGTH } from "../timing.js";
import { LANGUAGES, aim, dadi, fly, glow, person, phone, slam, stand, iris, tag, rush } from "./parts.js";

const RED = "#ff4818"; // Pink printed over yellow.
const cover = (stage, colour, a) => { if (a > 0) { stage.flatten(); stage.box(at(0), 2200, 1300, 0, colour, { a: clamp(a) }); } };

// ---- 10.5, the front page ------------------------------------------------------------------------
/** Middle, radius, colour and language, as measured on the page. */
const VOICES = [
  [97.5, 153.2, 89.7, PINK, 0], [230.1, 118.1, 70.2, YOURS, 1], [214.5, 242.9, 81.9, ORANGE, 2], [339.3, 161, 60.4, GREEN, 3], [109.2, 301.4, 64.4, ORCHID, 4],
  [335.4, 266.4, 60.4, YOURS, 5], [23.4, 266.3, 42.9, PINK, 6], [214.5, 359.9, 42.9, PINK, 7], [314, 356, 52.6, ORCHID, 8], [39, 363.9, 44.9, YOURS, 9],
];
/**
 * Where the circles stand while they say hello: x, y and radius as seen in the frame, and how near they are.
 * None of them stands on the name, on the lines under it or on the words of the page.
 */
const OPEN = [[-800, -385, 128, 560], [-565, -455, 88, 260], [-335, -350, 112, 380], [-95, -440, 96, 700], [120, -335, 88, 420], [310, -455, 84, 640], [560, -225, 62, 300], [735, -120, 60, 260], [770, -330, 84, 420], [884, -215, 56, 340]];
/** More voices, which rise from below: x, y, radius, nearness, colour, language. */
const BELOW = [[-838, 392, 104, 330, ORANGE, 5], [-650, 372, 72, 120, PINK, 3], [-420, 418, 96, 420, ORCHID, 0], [-170, 402, 104, 520, YOURS, 7], [75, 392, 86, 200, GREEN, 8], [292, 438, 92, 460, ORANGE, 2]];
function home(stage, t) {
  const leave = into(seg(t, 2.92, 3.5)), k = 1.02;
  const tilt = [lerp(-30, -17, soft(seg(t, 0, 3))), 5, lerp(5, 2, soft(seg(t, 0, 3)))], place = at(590, 0, 330).ry(tilt[0]).rx(tilt[1]).rz(tilt[2]);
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
  // The sparrow lands beside the name, and the name jumps up.
  const comes = seg(t, 0.36, 0.7), leaves = into(seg(t, 2.5, 2.88)), lands = wobble(t - 0.7, 20, 7), hopping = Math.abs(Math.sin(Math.PI * seg(t, 1.62, 1.92))) * 34;
  if (comes > 0 && leaves < 1) sparrow(stage, world, at(lerp(-420, 290, soft(comes)) + leaves * 260, -78 - Math.sin(Math.PI * comes) * 330 * (1 - comes * 0.4) - hopping - leaves * 640, 60).rz(lerp(-22, 0, comes) - 9 * leaves).s(1 + 0.12 * lands, 1 - 0.12 * lands, 1), 146, { flap: comes < 1 || leaves > 0 ? Math.sin(t * 60) * 0.7 : 0, sing: 0.9 * Math.sin(Math.PI * seg(t, 1.05, 1.5)), blink: Math.sin(Math.PI * seg(t, 2.1, 2.24)), shadow: 0.3 });
  const seen = (x, y, z) => { const k = 1 - z / 2230; return [x * k, y * k, z]; };
  BELOW.forEach(([x, y, r, z, colour, language], i) => {
    const come = back(seg(t, 0.3 + i * 0.05, 0.8 + i * 0.05), 1.3), go = into(seg(t, 2.45 + i * 0.03, 2.85 + i * 0.03)), sway = Math.sin(t * 1.7 + i * 1.9);
    if (come <= 0 || go >= 1) return;
    const [wx, wy, wz] = seen(x, y + (1 - come + go) * 620 + sway * 10, z), note = 1.05 + (i % 4) * 0.3, words = LANGUAGES[language][1], own = r * (1 - z / 2230);
    const p = at(wx, wy, wz).rz(sway * 7).ry(sway * 12).s(1 + 0.1 * Math.exp(-Math.max(0, t - note) * 7) * (t > note));
    stage.float(world, p, own, colour, { sheen: 0.07 });
    stage.text(p.t(0, 0, 1), words, { size: Math.min(own * 0.6, (own * 166) / stage.wide(words, { size: 100 })), weight: 700, lh: 1.15, ink: !words.includes("\n") });
  });
  // The circles burst out of the screen, say hello on the four notes, and go back in.
  VOICES.forEach(([x, y, r, colour, language], i) => {
    const open = out(seg(t, 0.12 + i * 0.015, 0.85 + i * 0.03)) * (1 - io(seg(t, 2.4 + i * 0.025, 2.92))), wander = Math.sin(t * 1.9 + i * 2.1), note = 1.05 + (i % 4) * 0.3, hello = t > note && t < 2.5;
    const flip = Math.abs(Math.cos(Math.PI * (seg(t, note - 0.09, note + 0.09) + seg(t, 2.42, 2.58)))), hop = 1 + 0.1 * Math.exp(-Math.max(0, t - note) * 7) * (t > note);
    const [ax, ay, ar, az] = OPEN[i], from = screen.at(x, y, 1.5), to = seen(ax, ay + wander * 12, az), own = lerp(r * k, ar * (1 - az / 2230), open);
    const p = at(lerp(from[0], to[0], open), lerp(from[1], to[1], open) - Math.sin(Math.PI * open) * 60, lerp(from[2], to[2], open)).rz(lerp(tilt[2], wander * 7, open)).ry(lerp(tilt[0], wander * 14, open)).rx(5 * (1 - open)).s(hop);
    if (open > 0.02) stage.shade(world, p, own * 2, own * 2, own, colour, { a: 0.34 * open });
    stage.disc(p, own, colour, { sheen: 0.07 * open });
    const [letter, greeting] = LANGUAGES[language], word = hello ? greeting : letter;
    stage.text(p.t(0, 0, 1).s(1, flip), word, { size: hello ? Math.min(own * 0.62, (own * 162) / stage.wide(greeting, { size: 100 })) : own * 0.98, weight: 700, ink: true, lh: 1.1 });
  });
  rush(stage, t, [YOURS, PINK, "#ff7a1a"]);
}

// ---- 14, the family room -------------------------------------------------------------------------
const ROOM = [[78.4, PINK, "अ", "अचार", "pickle"], [195, ORANGE, "அ", "", ""], [311.7, ORCHID, "A", "a mango tree", ""]];
function room(stage, t) {
  const k = 2.6, lean = 57, dive = into(seg(t, 1.92, 2.5)), e = out(seg(t, 0, 0.8)), flat = Math.max(1 - e, dive);
  const place = at(0, 130, 0).rx(lean), screen = place.s(k).t(-195, -422, 1.2), p = (x, y, z = 2) => new Place(screen.m).by(at(x, y, z).m);
  stage.cam({
    ...aim(fly(fly([...screen.at(78.4, 197), 170], [30 * t, -6, -330, 2080 - t * 30], e), [...screen.at(195, 197), 150], dive)),
    yaw: lerp((5 - t * 6) * e, 0, dive), pitch: -lean * flat, roll: lerp(-14, 2.5 - t * 2, e) * (1 - dive), aperture: 7 * (1 - flat) + 2,
  });
  glow(stage, -1100, -700, 1200, ORCHID, 0.2); glow(stage, 1100, 300, 1200, ORANGE, 0.16);
  // The headline stands on the horizon, behind the phone.
  const far = at(0, -600, -1080);
  stand(stage, far, "Everyone leaves one voice note.", seg(t, 0.28, 0.62), { size: 126, deep: 16, side: PINK });
  const full = t > 1.3;
  phone(stage, place, k, full ? "room-you" : "room-dadi", { next: full ? "room-full" : "room-you", turn: full ? seg(t, 1.5, 1.6) : seg(t, 0.85, 0.95), ground: 0.3 });
  ROOM.forEach(([x, colour, letter], i) => {
    const lands = [0.42, 1.5, 0.86][i], fall = i === 0 && t < 0.02 ? 1 : seg(t, lands - 0.46, lands), sit = 1 + wobble(t - lands, 26, 8) * 0.09;
    const up = i === 0 ? Math.sin(Math.PI * fall) * 130 : (1 - fall ** 2) * 420, roll = i === 0 ? 360 * io(fall) : (1 - fall) * 100;
    if (i > 0 && fall < 1) { stage.ring(p(x, 197), 66.5 * (i === 1 ? 1 + Math.sin(t * 12) * 0.03 : 1), 6, colour); stage.text(p(x, 197), letter, { size: 56, weight: 700, color: SOFT, ink: true }); }
    if (fall <= 0) return;
    const coin = at(x, 197, up + 1).rx(-roll).s(sit);
    stage.shade(screen, coin, 133, 133, 66.5, colour, { a: 0.4 });
    stage.disc(new Place(screen.m).by(coin.m), 66.5, colour, { sheen: 0.06 });
    stage.text(new Place(screen.m).by(coin.t(0, 0, 1).m), letter, { size: 56, weight: 700, ink: true });
  });
  // What they said stands beside the phone, so that nothing on the page is covered.
  for (const [x, words, from, colour, size] of [[-62, "अचार", 0.5, PINK, 36], [452, "mango\ntree", 0.94, ORCHID, 27]]) {
    const up = back(seg(t, from, from + 0.28), 1.5);
    if (up <= 0) continue;
    const high = words.includes("\n") ? 74 : 56, card = p(x, 232, 3).rx(-lean * up).t(0, -high / 2), wide = stage.wide(words.split("\n")[0], { size }) + 32;
    stage.box(card.t(0, 0, -3), wide, high, 24, INK); stage.box(card, wide, high, 24, colour);
    stage.text(card.t(0, 0, 0.5), words, { size, print: false, lh: 1.05 });
  }
  // His circle was the empty one. When it lands, the whole page rings.
  for (let i = 0; i < 3; i++) { const age = t - 1.5 - i * 0.1; if (age > 0) stage.ring(p(195, 197, 1), 66.5 + age * 330, 7, ORANGE, { a: 0.8 * Math.exp(-age * 4) }); }
  if (dive > 0.3) stage.disc(p(195, 197, 3), 66.5 * out(seg(t, 2.22, 2.46)), ORANGE);
  cover(stage, ORANGE, seg(t, 2.43, 2.49));
}

// ---- 16, recording: his page on orange paper, and too much salt --------------------------------------
const GRAINS = Array.from({ length: 420 }, (_, i) => ({ x: rand(i) * 2300 - 1150, z: rand(i + 500) * 1300 - 60, late: rand(i + 900) * 1.5, spin: rand(i + 1300) * 700, size: 10 + rand(i + 1700) * 18 }));
function record(stage, late) {
  const t = late + 0.5; // It starts half a second in: the room before it needs the time.
  stage.paper(ORANGE);
  const k = 1.0, e = out(seg(t, 0.5, 1.1)), leave = into(seg(t, 2.55, 3)), going = seg(t, 0.75, 0.85), level = stage.level("salt", t + 16);
  const place = at(lerp(-40, -590, back(seg(t, 0.86, 1.2), 1.1)), 0, 300).ry(lerp(26, 15, soft(t / 3))).rx(lerp(10, 3, soft(t / 3))).rz(-4 - 6 * (wobble(t - 1.1, 24, 6) + wobble(t - 1.52, 24, 6) + 1.4 * wobble(t - 1.92, 24, 6))), screen = place.s(k).t(-195, -422, 1.2), mic = screen.at(195, 396);
  stage.cam({ ...aim(fly([...mic, 70], [0, 0, 0, 2230 - t * 50], e)), yaw: lerp(-15, 4, e) - t * 2, pitch: lerp(-3, 1, e), aperture: 10 * e });
  glow(stage, 700, -500, 1000, YOURS, 0.5); glow(stage, -900, 600, 900, PINK, 0.35);
  // The voice leaves the phone and runs across the paper.
  for (let i = 0; i < 9; i++) {
    const born = 0.78 + i * 0.24, age = t - born;
    if (age > 0) stage.ring(at(mic[0], mic[1], 1), 160 + age * 900, 46 * Math.exp(-age * 0.4), "#ff5a3a", { a: 0.8 * Math.exp(-age * 1.5) });
  }
  phone(stage, place, k, "record", { next: "recording", turn: going, tint: "#a03a2a" });
  const lift = 60 * going + level * 60, own = new Place(screen.m).by(at(195, 395.9).m), press = 1 - 0.1 * Math.sin(Math.PI * seg(t, 0.66, 0.86));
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
    const left = 30 - Math.max(0, t - 0.77), whole = Math.ceil(left), roll = back(seg(whole - left, 0, 0.25)), p = new Place(screen.m).by(at(170, 201, 2).m);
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
  const joinedAt = [0.25, 0.75, 1.25], open = out(seg(t, 0, 0.5)) * (1 - io(seg(t, 1.35, 1.95))), k = 1.02, leave = into(seg(t, 2.12, 2.5));
  const place = at(500, 0, 200).rx(lerp(0, 2, open)), screen = place.s(k).t(-195, -422, 1.2), arrive = out(seg(t, 0, 0.5)), middle = screen.at(195, 299);
  stage.cam({
    ...aim(fly(fly([...middle, 700], [lerp(150, -20, open), lerp(-60, 0, open), 330 * open, lerp(1560, 2000, open)], arrive), [...middle, 100], leave)),
    yaw: -52 * open - 5 * (1 - open) * (1 - leave), pitch: -15 * open, roll: -5 * open, aperture: 9,
  });
  glow(stage, 700, -400, 1000, YOURS, 0.24); glow(stage, -900, 500, 900, ORCHID, 0.16);
  phone(stage, place, k, "making");
  const parts = clamp((t - 0.2) / 1.7), done = Math.round(parts * 9), p = (x, y, z = 1) => new Place(screen.m).by(at(x, y, z).m);
  stage.box(p(195, 543.3), 350, 12, 6, LINE); stage.box(p(20 + (350 * parts) / 2, 543.3, 2), Math.max(12, 350 * parts), 12, 6, YOURS);
  stage.text(p(195, 565.3), `${done} of 9 parts ready`, { size: 16, weight: 400, body: true, color: SOFT, track: 0 });
  stage.text(p(195, 498), t < 0.75 ? "Writing the script" : done < 9 ? "Translated Dadi into Tamil" : "Your episode is ready", { size: 24, weight: 600 });
  const beat = 1 + 0.03 * Math.sin(t * Math.PI * 4);
  stage.float(screen, at(195, 298.9, 2 + 60 * open).s(beat), 57.6 * (1 + open * 0.8), YOURS, { sheen: 0.05 });
  PEOPLE.forEach(([colour, letter, words], i) => {
    const angle = ((i / 3) * 2 - 0.75) * Math.PI + (1 - seg(t, 0, 1.9)) ** 2 * 3.4, inside = back(seg(t, joinedAt[i], joinedAt[i] + 0.45), 1.6), far = lerp(115.2, 70.4, inside) * (1 + open * 0.4), r = 44.8 * (1 + open * 0.8);
    const spot = at(195 + Math.cos(angle) * far, 298.9 + Math.sin(angle) * far, 4 + open * (180 + i * 150) * lerp(1.25, 1, inside));
    stage.shade(screen, spot, r * 2, r * 2, r, colour, { a: 0.34 });
    if (inside < 0.1) stage.ring(new Place(screen.m).by(spot.m), r, 4 * (1 + open), colour); else stage.disc(new Place(screen.m).by(spot.m).s(0.9 + 0.1 * inside), r, colour, { sheen: 0.06 });
    stage.text(new Place(screen.m).by(spot.t(0, 0, 1).m), letter, { size: r * 0.64 * 1.1, weight: 700, ink: true });
  });
  stage.text(p(195, 298.9, 6 + 760 * open * 0), "அ", { size: 45 * (1 + open * 0.4), weight: 700, ink: true });
  iris(stage, ORANGE, t, 0.3);
  // Captions belong to the frame, so they stay readable while the camera flies.
  stage.flatten();
  stand(stage, at(-850, -205), "It becomes", seg(t, 0.2, 0.45), { size: 108, align: "left" });
  stand(stage, at(-850, -85), "one radio show.", seg(t, 0.35, 0.6), { size: 108, align: "left" });
  PEOPLE.forEach(([colour, , words], i) => tag(stage, at(-848, 70 + i * 100, 2), words, colour, seg(t, joinedAt[i], joinedAt[i] + 0.25) * (1 - seg(t, 2.27, 2.42)), 44));
  cover(stage, YOURS, seg(t, 2.43, 2.49));
}

// ---- 21.5, the player: her voice, then your language ---------------------------------------------------
/** What is said, and when, in seconds of this scene. */
const HERS = [["आज मैंने", 0.12], ["आम का", 0.72], ["अचार", 1.0], ["डाला है।", 1.38]], YOU = [["இன்று நான்", 2.05], ["மாங்காய்", 2.42], ["ஊறுகாய்", 2.96], ["போட்டேன்.", 3.42]];
/**
 * Words on a ring that runs behind the phone. The one being spoken comes out on the right, nearest to us, and
 * stands still. The one before it stands on the left. Everything is drawn before the phone, so it can never cover it.
 */
function ringOfWords(stage, t, words, side, a, macro) {
  const steps = [...words.map(([, spoken]) => spoken), ...(words === HERS ? [2.08] : [])];
  const now = steps.reduce((sum, spoken) => sum + io(seg(t, spoken - 0.13, spoken + 0.05)), 0) - 1, R = lerp(585, 505, macro), L = -640;
  words.forEach(([word], i) => {
    const s = now - i, sway = Math.sin(t * 2 + i) * 6, size = Math.min(200, 48500 / stage.wide(word, { size: 100 }));
    if (s <= -1 || s >= 2 || a <= 0) return;
    let p;
    if (s < 0) p = at(lerp(R, 60, -s), lerp(40, -60, -s) + sway, lerp(150, -600, -s)).ry(-12 + 70 * s).s(lerp(1, 0.6, -s));
    else if (s < 1) p = at(lerp(R, L, s), lerp(40, 190, s) + sway, lerp(150, 0, s) - Math.sin(Math.PI * s) * 520).ry(lerp(-12, 14, s) + Math.sin(Math.PI * s) * 60).rz(-4 * s).s(lerp(1, 0.72, s));
    else p = at(lerp(L, -60, s - 1), lerp(190, 60, s - 1) + sway, lerp(0, -600, s - 1)).ry(14 + 70 * (s - 1)).rz(-4).s(0.72);
    stage.text(p.s(1 - 0.4 * macro), word, { size, deep: 18, side, a: a * clamp((s + 1) * 6) * clamp((2 - s) * 6) });
  });
}
function player(stage, t) {
  const k = 1.5, swap = 2.0, e = out(seg(t, 0, 0.75)), slide = seg(t, swap - 0.34, swap + 0.14), yours = back(slide ** 1.4, 0.9), leave = into(seg(t, 3.5, 23 / 6));
  const macro = io(seg(t, 1.4, 1.9)) * (1 - io(seg(t, 2.4, 2.95)));
  const place = at(0, 112, 160).ry(lerp(-20, 13, soft(t / 3.6))).rx(4).rz(lerp(-4, 1.5, soft(t / 3.6))), screen = place.s(k).t(-195, -422, 1.2), p = (x, y, z = 1) => new Place(screen.m).by(at(x, y, z).m);
  const loud = (T) => Math.max(stage.level("hers", T + AT.player), stage.level("yours", T + AT.player)), talk = loud(t), hers = stage.level("hers", t + AT.player), his = stage.level("yours", t + AT.player), jolt = wobble(t - swap - 0.05, 30, 7);
  const yx = lerp(351.2, 247.8, yours), dx = lerp(195, 142.3, yours), end = screen.at(296, 317.7, 150), heart = screen.at(195, 318, 0);
  // In close while yellow slides over pink, then out again.
  const wide = [0, 10 + jolt * 14, 60, 2240 - t * 60], close = [heart[0] + 205, heart[1] + 6 + jolt * 10, 100, 1190];
  stage.cam({
    ...aim(fly(fly(fly([...screen.at(195, 318), 150], wide, e), close, macro), [...end, 30], leave)),
    yaw: lerp(lerp(20, -5, e) + soft(t / 4) * 9 - macro * 7, -13, leave), pitch: lerp(-6, 1, soft(t / 4)) + macro * 3, roll: jolt * 0.8 - macro * 2.5, aperture: 12 * (1 - leave),
  });
  // The phone is a lamp: her pink, then your yellow, as bright as the voice is loud.
  const turned = seg(t, swap - 0.2, swap + 0.3);
  glow(stage, -620, 60, 1000, PINK, (0.2 + 0.3 * hers) * (1 - 0.45 * turned)); glow(stage, 620, 0, 1050, PINK, (0.1 + 0.34 * hers) * (1 - turned)); glow(stage, 640, 40, 1150, YOURS, (0.34 + 0.4 * his) * turned);
  // Every tenth of a second her voice sends out a ring, as wide as it was loud. It runs behind the phone and across the room.
  const rings = (draw) => { for (let i = 0, born = Math.floor(t * 10) / 10; i < 14; i++, born -= 0.1) { const was = loud(born); if (was > 0.2 && born > 0) draw(t - born, was, born < swap ? PINK : YOURS); } };
  rings((age, was, colour) => stage.ring(at(heart[0], heart[1], -30), 190 + age * 940, (8 + 46 * was) * Math.exp(-age * 0.8), colour, { a: 0.62 * was * Math.exp(-age * 1.5) * (1 - leave) }));
  // Hers leave as yours arrive. All of them pass behind the phone.
  ringOfWords(stage, t, HERS, PINK, 1 - seg(t, 2.35, 2.5), macro); ringOfWords(stage, t, YOU, YOURS, 1 - seg(t, 3.68, 3.8), macro);
  phone(stage, place, k, "player-real", { next: "player-yours", turn: seg(t, swap - 0.04, swap + 0.06), tint: t < swap ? "#f29cc0" : "#e6bb62", ground: 0.42 + 0.3 * talk });
  // A marker follows the line in the transcript.
  const mark = (x0, x1, y, from, to, colour) => { const done = seg(t, from, to); if (done > 0) stage.box(p((x0 + lerp(x0, x1, done)) / 2, y, 1.5), (x1 - x0) * done, 27, 7, colour, { print: true, a: 0.5 * (1 - leave) }); };
  if (t < swap) mark(16, 279, 574, 0.12, 1.92, "#ffc2da"); else { mark(16, 269, 573, 2.05, 2.94, "#ffe08a"); mark(16, 259, 604, 2.94, 3.72, "#ffe08a"); }
  // On the page the rings stay between her circle and her name.
  rings((age, was, colour) => { const r = 104 + age * 130; if (r < 136) stage.ring(p(dx, 317.7, 2), r, 3 + 7 * was, colour, { a: 0.8 * was * (1 - (r - 104) / 32) }); });
  const lift = lerp(20, 62, e) + talk * 26;
  dadi(stage, screen, at(dx, 317.7, lift).rz(jolt * 5), 105.5 * (1 + talk * 0.04), { bun: out(seg(t, 0.35, 0.7)), late: hers - 0.4, squash: 0.05 - hers * 0.14, letterX: lerp(0, -46.4, yours), size: 0.72, shadow: 0.4 });
  // Yellow waits small at the edge, then slides over her, close to the lens.
  const near = Math.sin(Math.PI * clamp(slide)), yellow = at(yx + near * 26, 317.7 - near * 10, lift + 34 + near * 90).rz(-near * 16);
  person(stage, screen, yellow, lerp(44.3, 105.5 * (1 + his * 0.04), clamp(yours * 1.25)), YOURS, null, { shadow: 0.4 });
  stage.text(new Place(screen.m).by(yellow.t(48.5 * yours, 0, 2).m), "அ", { size: lerp(32, 76, yours), weight: 700, ink: true, a: 1 - seg(t, 3.68, 3.8) });
  // Captions belong to the frame: hers on the left, yours on the right. Hers step aside for the close look.
  const gone = 1 - seg(t, 3.64, 3.78), aside = gone * clamp(1 - seg(t, 1.42, 1.58) + seg(t, 2.72, 2.92));
  stage.flatten();
  if (gone > 0) {
    stand(stage, at(-890, -400), "Her voice", seg(t, 0.15, 0.4) * aside, { size: 104, align: "left" }); stand(stage, at(-890, -286), "first.", seg(t, 0.28, 0.53) * aside, { size: 104, align: "left" });
    const k0 = seg(t, swap - 0.05, swap + 0.2) * gone;
    if (k0 > 0) stage.box(at(674, -342).s(out(k0), 1, 1), 480, 264, 60, YOURS);
    stand(stage, at(674, -398), "Then your", k0, { size: 96 }); stand(stage, at(674, -292), "language.", k0, { size: 96 });
    stand(stage, at(-886, -186), "Today I made", seg(t, 0.5, 0.75) * aside, { size: 50, weight: 600, align: "left", color: SOFT }); stand(stage, at(-886, -128), "mango pickle.", seg(t, 0.58, 0.83) * aside, { size: 50, weight: 600, align: "left", color: SOFT });
  }
  cover(stage, YOURS, seg(t, 3.77, 3.82));
  iris(stage, YOURS, t, 0.26);
}

export const site = [
  { id: "home", start: AT.home, length: LENGTH.home, draw: home },
  { id: "room", start: AT.room, length: LENGTH.room, label: 1, draw: room },
  { id: "record", start: AT.record, length: LENGTH.record, label: 1, draw: record },
  { id: "making", start: AT.making, length: LENGTH.making, draw: making },
  { id: "player", start: AT.player, length: LENGTH.player, draw: player },
];
export { RED };
