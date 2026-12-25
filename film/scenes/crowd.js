/** 34 to 38: one family becomes all families. A field of circles dances, becomes the word घर, and runs back into one. */
import { AT, LENGTH } from "../timing.js";
import { GREEN, ORANGE, ORCHID, PINK, YOURS, at, back, clamp, into, io, lerp, out, rand, seg, soft, wobble, world } from "../stage.js";
import { LANGUAGES, person, stand } from "./parts.js";

const COLOURS = [PINK, ORANGE, ORCHID, GREEN], SMALL = 22, LARGE = 80, HIT = 2, GO = 3.1, UP = -58;

/** Who stands where: first in the field, then in the word. Made once, from the drawn letters. */
let people = null;
function gather(stage) {
  if (people) return people;
  const word = stage.points("घर", 1230, 31, SMALL), n = word.length, step = Math.sqrt((Math.PI * 2500 * 1750) / (n * 0.866)), field = [];
  for (let row = -40; row <= 40; row++) for (let column = -60; column <= 60; column++) field.push([(column + (row & 1) * 0.5) * step, row * step * 0.866]);
  field.sort((a, b) => Math.hypot(a[0] / 2500, a[1] / 1750) - Math.hypot(b[0] / 2500, b[1] / 1750)); field.length = n;
  // Both are read in columns from left to right, so that neighbours stay neighbours.
  const columns = (list) => { const order = list.map((_, i) => i).sort((a, b) => list[a][0] - list[b][0]), all = []; for (let i = 0; i < n; i += 26) all.push(...order.slice(i, i + 26).sort((a, b) => list[a][1] - list[b][1])); return all; };
  const from = columns(field), to = columns(word);
  people = from.map((f, i) => {
    const [x, y] = field[f], [wx, wy] = word[to[i]], first = f === 0;
    return { x, y, wx, wy: wy + UP, far: Math.hypot(x, y), first, tint: stage.rgb(first ? YOURS : COLOURS[Math.floor(rand(i + 3) * 4)]), letter: first ? 2 : Math.floor(rand(i + 400) * 11), shown: first || rand(i + 800) < 0.42 ? 1 : 0, high: 0.6 + rand(i + 1200) * 0.8, late: rand(i + 1600) };
  });
  return people;
}
const beat = (t) => Math.exp(-((((t * 2) % 1) + 1) % 1) * 3.4);

function crowd(stage, t) {
  const all = gather(stage), whip = io(seg(t, 1.38, 1.98)), low = soft(seg(t, 0, 1.6)), hit = t > HIT ? Math.exp(-(t - HIT) * 7) : 0;
  stage.cam({
    y: lerp(lerp(0, -620, low), 0, whip), dist: lerp(lerp(1500, 1240, out(seg(t, 0, 0.7))), 2230 - 90 * seg(t, HIT, GO), whip) + Math.sin(Math.PI * whip) * 700 - hit * 130,
    pitch: lerp(lerp(38, 59, out(seg(t, 0, 0.8))), 0, back(seg(t, 1.38, 2.02), 0.8)), yaw: lerp(Math.sin(t * 2.2) * 9, 0, whip), roll: lerp(Math.sin(t * 2.2) * 7, 0, whip) + 16 * Math.sin(Math.PI * whip), aperture: lerp(11, 2, whip),
  });
  // The sound itself, on the ground: one wave on every beat.
  for (const born of [0.12, 0.5, 1.0]) { const age = t - born; if (age > 0 && whip < 1) stage.ring(at(0, 0, 0), 60 + age * 2300, 130 * Math.exp(-age), YOURS, { a: 0.75 * Math.exp(-age * 1.1) * (1 - whip) }); }
  for (const born of [HIT, HIT + 0.5, HIT + 1]) { const age = t - born; if (age > 0 && t < GO + 0.3) stage.ring(at(0, UP, 0), 480 + age * 1500, 60 * Math.exp(-age * 2), born === HIT ? PINK : ORCHID, { a: 0.5 * Math.exp(-age * 3.2) }); }
  const numbers = new Float32Array(all.length * 12);
  let n = 0;
  for (const { x, y, wx, wy, far, first, tint, letter, shown, high, late } of all) {
    if (first && t >= GO) continue; // From here on he is himself.
    const wakes = 0.14 + far / 2300, awake = first ? 1 : back(seg(t, wakes, wakes + 0.24), 2), move = io(seg(t, 1.36 + late * 0.12, 1.9 + late * 0.08)), home = into(seg(t, GO + late * 0.08, GO + 0.42));
    // They land on the beat, those further away a little later, so that the jump itself runs across the field.
    const own = t - far / 5200, air = Math.sin(Math.PI * ((((own * 2) % 1) + 1) % 1)), loud = beat(own), jump = clamp(awake) * (1 - move) * (first ? 0.6 : high);
    const ripple = t > HIT ? wobble(t - HIT - Math.hypot(wx, wy) / 3600, 17, 4) : 0, pulse = t > HIT ? beat(t - Math.hypot(wx, wy) / 5000) : 0;
    let px = lerp(x, wx, move), py = lerp(y, wy, move);
    const pz = jump * air * 135 + Math.sin(Math.PI * move) * (260 + late * 380) + Math.max(0, ripple) * 70;
    if (home > 0) { const angle = home * 1.9, k = 1 - home, c = Math.cos(angle), s = Math.sin(angle); [px, py] = [(px * c - py * s) * k, (px * s + py * c) * k]; }
    const r = lerp(LARGE * lerp(0.4, 1 + 0.2 * loud, awake), SMALL * (1 + 0.16 * pulse + 0.14 * hit), move) * (1 - 0.55 * home), pale = first ? 0 : lerp(lerp(0.72, 0.26 - 0.16 * loud, clamp(awake)), 0, move); // Lighter while they crowd each other, so that no overlap turns black.
    const a = lerp(1, clamp((Math.hypot(px, py) - 30) / 150) * 0.6, seg(home, 0.02, 0.5)) * clamp((3100 - far) / 500 + move);
    numbers.set([px, py, pz, r, -jump * air * 0.6 + move * Math.PI * 2, Math.sin(own * 5 + late * 6) * 0.3 * (1 - move), letter, shown * clamp(awake) * (1 - seg(move, 0.4, 0.9)), ...tint.map((v) => lerp(v, 1, pale)), a], n++ * 12);
  }
  stage.crowd(numbers.subarray(0, n * 12), LANGUAGES.map(([one]) => one));
  if (t >= GO) {
    const he = all.find((one) => one.first), k = io(seg(t, GO, GO + 0.36)), full = seg(t, GO + 0.2, GO + 0.46);
    person(stage, world, at(he.wx * (1 - k), he.wy * (1 - k), 40 * k), lerp(SMALL, 64, k) * (1 + 0.22 * wobble(t - GO - 0.42, 26, 9)), YOURS, "அ", { shadow: 0.3 * k, size: 0.95 * Math.max(0.01, full) });
  }
  stage.flatten();
  stand(stage, at(-50, 440), "Ghar means home.", seg(t, 2.12, 2.34) * (1 - seg(t, GO + 0.02, GO + 0.16)), { size: 68 });
}

export const all = [{ id: "crowd", start: AT.crowd, length: LENGTH.crowd, label: 1, draw: crowd }];
