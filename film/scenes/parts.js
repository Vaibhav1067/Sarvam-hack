/** The actors and the props: Dadi, Kavin, the phone, a tag. */
import { head } from "../sparrow.js";
import { INK, LINE, PINK, WHITE, YOURS, Place, at, clamp, lerp, out, back } from "../stage.js";

export const LANGUAGES = [
  ["अ", "नमस्ते"], ["A", "Hello"], ["அ", "வணக்கம்"], ["అ", "నమస్కారం"], ["ಅ", "ನಮಸ್ಕಾರ"], ["অ", "নমস্কার"], ["અ", "નમસ્તે"], ["ਅ", "ਸਤ ਸ੍ਰੀ\nਅਕਾਲ"], ["അ", "നമസ്കാരം"], ["ଅ", "ନମସ୍କାର"], ["अ", "नमस्कार"],
];
const joined = (base, place) => new Place(base.m).by(place.m);

/** A person is a circle with a letter. squash is from -0.3, tall, to 0.8, flat. A flat one spreads. */
export function person(stage, base, place, r, color, letter, { squash = 0, tilt = 0, shadow = 0.34, size = 0.95, sheen = 0.07, a = 1, letterX = 0 } = {}) {
  const wide = (1 - squash) ** -0.25, tall = Math.sqrt(1 - squash), body = place.s(wide, tall, 1);
  if (shadow) stage.shade(base, body, r * 2, r * 2, r, color, { a: shadow * a });
  stage.disc(joined(base, body), r, color, { sheen, a });
  if (letter) stage.text(joined(base, body.t(letterX, 0, 2).rz(tilt)), letter, { size: r * size, weight: 700, ink: true, a });
}
/** Dadi: her circle, and a smaller one behind it for the bun, which follows a moment late. */
export function dadi(stage, base, place, r, { bun = 1, late = 0, squash = 0, ...o } = {}) {
  if (bun > 0) {
    const knot = place.t(r * (0.46 + late * 0.35), -r * (0.94 * Math.sqrt(1 - squash) + 0.1 - Math.abs(late) * 0.1), -4);
    if (o.shadow !== 0) stage.shade(base, knot, r * 0.8, r * 0.8, r * 0.4, PINK, { a: 0.3 });
    stage.disc(joined(base, knot), r * 0.4 * bun, PINK, { sheen: 0.07, a: o.a ?? 1 });
  }
  person(stage, base, place, r, PINK, "अ", { squash, ...o });
}

/** The page of the video wish is scrolled down, so its head is not in the picture. */
const HEADLESS = ["wish"];

export const SCREEN = { w: 390, h: 844 };
/**
 * A phone as a solid thing. Returns the place of its screen, measured like the site, from the top left corner.
 * next and turn cross one picture into another.
 */
export function phone(stage, place, k, name, { next, turn = 0, ground = 0.42, tint = "#a884b5" } = {}) {
  const body = place.s(k), w = 416, h = 870;
  if (ground) {
    stage.shade(at(0), body, w, h, 62, tint, { a: ground, more: 90 });
    stage.shade(at(0), body, w * 0.94, h * 0.96, 60, tint, { a: ground * 0.8, more: 10 });
  }
  for (const [y, long] of [[-190, 60], [-90, 96]]) stage.slab(body.t(w / 2 + 1, y, -11), 7, long, 3, 12, "#4d1a58");
  stage.slab(body, w, h, 62, 30, "#2c0835");
  stage.box(body.t(0, 0, 0.4), w - 12, h - 12, 57, "#1c0423");
  stage.image(body.t(0, 0, 0.8), SCREEN.w, SCREEN.h, name, { r: 46 });
  if (next && turn > 0) stage.image(body.t(0, 0, 0.9), SCREEN.w, SCREEN.h, next, { r: 46, a: clamp(turn) });
  const screen = body.t(-SCREEN.w / 2, -SCREEN.h / 2, 1.2);
  if (!HEADLESS.includes(name)) head(stage, screen);
  return screen;
}

/** Aims the camera at a point of a place, from far to near by one even zoom. */
export const zoom = (from, to, k) => from * (to / from) ** k;
/**
 * The camera on its way between two views, [x, y, z, distance]. The distance shrinks by an even factor and the
 * aim follows it, so that what we fly to stays in the picture all the way.
 */
export function fly(a, b, k) {
  const dist = zoom(a[3], b[3], k), w = Math.abs(b[3] - a[3]) < 1 ? k : (dist - a[3]) / (b[3] - a[3]);
  return [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w), dist];
}
export const aim = ([x, y, z, dist]) => ({ x, y, z, dist });
export const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

/** A small dark label with a coloured dot, for the names of the models. */
export function tag(stage, place, words, dot, k = 1, size = 40) {
  if (k <= 0) return;
  const wide = stage.wide(words, { size, weight: 700 }) + size * 2.5, p = place.s(lerp(0.5, 1, back(k)));
  stage.shade(at(0), p.t(wide / 2, 0), wide, size * 1.8, size, "#a884b5", { a: 0.3 * clamp(k) });
  stage.box(p.t(wide / 2, 0), wide, size * 1.8, size * 0.9, INK, { a: clamp(k * 3) });
  stage.disc(p.t(size * 0.95, 0, 1), size * 0.3, dot, { print: false, a: clamp(k * 3) });
  stage.text(p.t(size * 1.6, 0, 1), words, { size, weight: 700, color: WHITE, align: "left", print: false, a: clamp(k * 3) });
}

/** Words that stand up out of the paper, as in a pop-up book. k from 0 to 1. */
export function stand(stage, place, words, k, { size = 120, up = true, ...o } = {}) {
  if (k <= 0) return;
  const lines = words.split("\n").length, half = (size * 1.18 * lines) / 2, e = back(k, 1.1);
  const p = place.t(0, up ? half : -half).rx((up ? -1 : 1) * (1 - e) * 88).t(0, up ? -half : half);
  stage.text(p, words, { size, ...o, a: clamp(k * 6) });
}
/** Words that fall into place from near the camera. */
export function slam(stage, place, words, k, { size = 120, from = 900, spin = 0, dx = 0, dy = 0, shadow = 0.3, ...o } = {}) {
  if (k <= 0) return;
  const e = 1 - out(k), p = place.t(dx * e, dy * e, from * e).rz(spin * e).rx(-30 * e);
  if (shadow && e > 0.004) stage.text(place.t(dx * e + from * e * 0.32, dy * e + from * e * 0.5, 0.5), words, { size, ...o, deep: 0, color: "#b79bc2", blur: 26, a: 0.5 * k, print: true });
  stage.text(p, words, { size, ...o, a: clamp(k * 5) });
}
/**
 * Circles that rush out of the middle and past us while one colour fills the frame, so that a cut is never empty.
 * u is the time from the cut, below 0 before it. The scenes on both sides call it, and it runs on through the cut.
 */
export function rush(stage, u, colours) {
  if (u < -0.24 || u > 0.4) return;
  stage.flatten();
  for (let i = 0; i < 12; i++) {
    const age = u + 0.24 - i * 0.024;
    if (age <= 0) continue;
    const turn = i * 2.4 + 0.6, far = 70 * Math.exp(age * 9), r = far * (0.3 + (i % 3) * 0.07), p = at(Math.cos(turn) * far * 1.25, Math.sin(turn) * far * 0.85);
    if (far > 2400) continue;
    stage.box(p, r * 2, r * 2, r, colours[i % colours.length], { a: clamp(age * 25) });
    stage.text(p.rz(Math.sin(i * 5) * 20 + age * 60), LANGUAGES[(i * 3) % 11][0], { size: r, weight: 700, print: false, a: clamp(age * 25) });
  }
}
/** The colour that filled the frame opens like an eye, and the next place is behind it. */
export function iris(stage, colour, t, seconds = 0.36, x = 0, y = 0) {
  if (t >= seconds) return;
  stage.flatten();
  stage.box(at(0), 2200, 1300, 0, colour, { clip: [[x, y, 1450 * clamp(t / seconds) ** 1.6 + 0.01, -1]] });
}
/** Coloured light lying on the paper. */
export const glow = (stage, x, y, r, color, a = 0.12) => stage.disc(at(x, y, 0), r, color, { blur: r * 0.85, a });
export { INK, LINE, YOURS };
