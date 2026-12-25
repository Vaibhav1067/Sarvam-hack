/**
 * Makes the whole sound track by code: the family's four lines, and music grown from the app's own jingle.
 *
 *   node film/sound.mjs tmp/film.wav [folder with the voices, tmp/lines]
 *
 * It also writes assets/voices.json, the loudness of every line, which the circles speak with.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { AT, FLOOD, PICK_UP, RINGS, SECONDS, VOICES } from "./timing.js";

const [out = "tmp/film.wav", folder = "tmp/lines"] = process.argv.slice(2);
const RATE = 48000, N = Math.round(RATE * SECONDS), TAU = Math.PI * 2;
const bus = () => [new Float32Array(N), new Float32Array(N)];
const music = bus(), effects = bus(), voices = bus(), room = new Float32Array(N);
let state = 7;
const noise = () => { state = (Math.imul(state, 1664525) + 1013904223) | 0; return state / 2147483648; };
const D = 293.66, hz = (steps) => D * 2 ** (steps / 12);

/** Writes sound(time since start) into a bus. */
function put(to, start, seconds, gain, pan, send, sound) {
  const first = Math.round(start * RATE), left = Math.cos((pan + 1) * Math.PI / 4), right = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = Math.max(0, -first); i < seconds * RATE && first + i < N; i++) {
    const v = sound(i / RATE) * gain * Math.min(1, (seconds - i / RATE) * 200);
    to[0][first + i] += v * left; to[1][first + i] += v * right; room[first + i] += v * send;
  }
}
/** A band of noise. centre and width may change with time. */
function hiss(to, start, seconds, gain, pan, send, centre, width, shape) {
  let low = 0, band = 0;
  put(to, start, seconds, gain, pan, send, (t) => {
    const f = 2 * Math.sin((Math.PI * Math.min(centre(t), 11000)) / RATE);
    low += f * band; band += f * (noise() - low - width * band);
    return band * shape(t);
  });
}
const wood = (t, f, g = 0.2, pan = 0, send = 0.3) => put(music, t, 1.4, g, pan, send, (x) =>
  Math.sin(TAU * f * x + 1.6 * Math.exp(-x * 38) * Math.sin(TAU * f * 3.99 * x)) * Math.exp(-x * 5.5) * Math.min(1, x * 900) + 0.25 * Math.sin(TAU * f * 0.5 * x) * Math.exp(-x * 7));
const bass = (t, f, seconds, g = 0.24) => put(music, t, seconds, g, 0, 0.04, (x) =>
  (Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * f * 2 * x) * Math.exp(-x * 6)) * Math.min(1, x * 120) * Math.exp(-x * 1.6) * Math.min(1, (seconds - x) * 30));
const kick = (t, g = 0.5) => put(music, t, 0.4, g, 0, 0.05, (x) => Math.sin(TAU * (46 * x + (90 / 32) * (1 - Math.exp(-x * 32)))) * Math.exp(-x * 11));
const clap = (t, g = 0.2) => { for (const [d, k] of [[0, 0.5], [0.011, 0.6], [0.024, 1]]) hiss(music, t + d, 0.22, g * k, 0.1, 0.5, () => 1500, 0.7, (x) => Math.exp(-x * (k === 1 ? 22 : 90))); };
const shaker = (t, g = 0.05, pan = 0.35) => hiss(music, t, 0.09, g, pan, 0.1, () => 8000, 0.8, (x) => Math.min(1, x * 90) * Math.exp(-x * 45));
/** Two strokes of a small hand drum: a ringing one, and a deep one that bends upwards. */
const na = (t, g = 0.13, pan = -0.25) => put(music, t, 0.3, g, pan, 0.25, (x) => (Math.sin(TAU * 587 * x) + 0.6 * Math.sin(TAU * 883 * x)) * Math.exp(-x * 26) + noise() * 0.5 * Math.exp(-x * 160));
const ge = (t, g = 0.3) => put(music, t, 0.5, g, -0.1, 0.12, (x) => Math.sin(TAU * (92 * x + 26 * x * x * 2.2)) * Math.exp(-x * 9) * Math.min(1, x * 400));
const pad = (t, seconds, steps, g = 0.05, attack = 1) => steps.forEach((s, i) => put(music, t, seconds, g, (i % 2 ? 1 : -1) * 0.5, 0.5, (x) => {
  let v = 0;
  for (let h = 1; h <= 5; h++) v += (Math.sin(TAU * hz(s) * h * 1.0018 * x) + Math.sin(TAU * hz(s) * h * 0.9982 * x + i)) / h ** (1.7 + 0.5 * Math.cos(x * 0.8));
  return v * Math.min(1, x / attack) * Math.min(1, (seconds - x) / 0.7);
}));
const whoosh = (t, seconds = 0.6, g = 0.22, up = true) => hiss(effects, t, seconds, g, 0, 0.3, (x) => 300 + 3800 * (up ? x / seconds : 1 - x / seconds) ** 2, 0.5, (x) => Math.sin((Math.PI * x) / seconds) ** 2);
const pop = (t, f = 420, g = 0.24, pan = 0) => put(effects, t, 0.16, g, pan, 0.3, (x) => Math.sin(TAU * (f * x + f * 3.2 * x * x)) * Math.exp(-x * 32) * Math.min(1, x * 900));
const tap = (t, g = 0.35) => { hiss(effects, t, 0.05, g, 0, 0.15, () => 2600, 0.5, (x) => Math.exp(-x * 130)); put(effects, t, 0.09, g * 0.7, 0, 0.1, (x) => Math.sin(TAU * 170 * x) * Math.exp(-x * 60)); };
const thud = (t, f, g, pan) => { put(effects, t, 0.5, g, pan, 0.18, (x) => Math.sin(TAU * (f * x + 1.6 * (1 - Math.exp(-x * 45)))) * Math.exp(-x * 13)); hiss(effects, t, 0.05, g * 0.5, pan, 0.1, () => 900, 0.6, (x) => Math.exp(-x * 90)); };

// ---- voices ------------------------------------------------------------------------------------
const loudness = {};
for (const { key, file, at, tempo, from, to } of VOICES) {
  const cut = to === undefined ? [] : ["-ss", String(from), "-to", String(to)];
  const raw = execFileSync("ffmpeg", ["-loglevel", "error", ...cut, "-i", `${folder}/${file}.mp3`, "-af", `atempo=${tempo},highpass=f=90`, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const line = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  let peak = 0;
  for (const v of line) peak = Math.max(peak, Math.abs(v));
  put(voices, at, line.length / RATE, 0.92 / peak, key === "flood" ? -0.12 : 0, 0.035, (t) => (line[Math.round(t * RATE)] ?? 0) * Math.min(1, t * 80, (line.length / RATE - t) * 25));
  const step = 0.02, hop = step * RATE, level = [];
  for (let i = 0; i < line.length; i += hop) { let sum = 0; for (let j = i; j < Math.min(i + hop, line.length); j++) sum += line[j] ** 2; level.push(Math.sqrt(sum / hop)); }
  const top = Math.max(...level);
  let now = 0;
  loudness[key] = { at, step, level: level.map((v) => +(now += (v / top - now) * (v / top > now ? 0.6 : 0.25)).toFixed(3)) };
  console.log(key, `${at.toFixed(2)} to ${(at + line.length / RATE).toFixed(2)}`);
}
writeFileSync(new URL("./assets/voices.json", import.meta.url), JSON.stringify(loudness));

// ---- 0 to 10.5: no music while she talks, a real silence, then the first chord ---------------------
FLOOD.forEach(([, t, line], i) => thud(t, [73.4, 82.4, 92.5, 73.4, 61.7][line], i === FLOOD.length - 1 ? 0.75 : 0.4, 0.2));
pop(5.12, 190, 0.16); pop(6.25, 300, 0.3, 0.1);
whoosh(6.42, 0.6, 0.24);
pad(6.9, 4.0, [-24, -12, -5, 2], 0.05, 1.6); pad(8.6, 2.3, [4, 9], 0.035, 0.8);
[[7.0, 0], [7.5, 7], [8.0, 4], [8.5, 9], [9.0, 12], [9.5, 7], [10.0, 16]].forEach(([t, s], i) => wood(t, hz(s), 0.07, i % 2 ? 0.4 : -0.4, 0.7));
whoosh(10.0, 0.7, 0.3);

// ---- 10.5: the jingle of the app, as src/lib/player/jingle.ts plays it -----------------------------
{
  const at = 10.5; let phase = 0, wave = 0;
  put(music, at, 1.2, 0.16, 0, 0.15, (t) => {
    const middle = t < 0.5 ? 500 + 3400 * t : 2200 - ((t - 0.5) / 0.7) * 1500;
    const shaken = 1867 + 700 * Math.sign(Math.sin(TAU * 137 * t));
    wave += shaken / RATE; phase += (middle + 2600 * (2 * (wave % 1) - 1)) / RATE;
    return Math.sin(TAU * phase) * Math.min(1, t / 0.15, (1.2 - t) / 0.4) * 0.5;
  });
  let slide = 0;
  put(music, at + 0.2, 1, 0.09, 0, 0.3, (t) => { slide += (1800 * (587.33 / 1800) ** Math.min(1, t / 0.8)) / RATE; return Math.sin(TAU * slide) * Math.min(1, t / 0.2, (1 - t) / 0.4); });
  for (const [t, s, long] of [[1.05, 0, 0.5], [1.35, 7, 0.5], [1.65, 4, 0.5], [1.95, 9, 1.1]]) {
    put(music, at + t, long, 0.26, 0, 0.45, (x) => (2 / Math.PI) * Math.asin(Math.sin(TAU * hz(s) * x)) * Math.min(1, x / 0.03, (long - x) / 0.35));
    wood(at + t, hz(s + 12), 0.12, 0.2, 0.6); bass(at + t, hz(s - 24), long, 0.12);
  }
  kick(at + 1.95, 0.6); pad(at + 1.95, 1.7, [-12, -5, 4, 9], 0.04, 0.15);
}
whoosh(13.45, 0.6, 0.28);

// ---- 14 to 37: the groove, up to the great chord and one second more. A beat is half a second, a bar is two ---------------------------------
const CHORDS = [[0, 4, 7, 9], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 9]], ROOTS = [-24, -27, -31, -29];
const RIFF = [0, 2, 1, 3, 2, 1, 3, 2];
for (let step = 0; step < (AT.crowd + 3 - 14) * 8; step++) {
  const t = 14 + step / 8, bar = Math.floor(step / 16) % 4, place = step % 16;
  const peak = t >= AT.crowd, voice = (t > AT.player - 0.1 && t < AT.languages) || (t > 16.9 && t < 18.5), full = (t >= 19 && !voice) || t >= AT.languages;
  if (step % 2 === 0) wood(t, hz(CHORDS[bar][RIFF[(step / 2) % 8]] + (full && step % 8 === 6 ? 24 : 12)), voice ? 0.08 : 0.15, step % 4 ? 0.35 : -0.35, 0.35);
  if (place === 0 || place === 8 || (full && place === 11)) kick(t, voice ? 0.32 : 0.5);
  if ((place === 4 || place === 12) && t >= 16) clap(t, voice ? 0.08 : 0.17);
  if (place === 0 || place === 6 || place === 10) bass(t, hz(ROOTS[bar]) * 2, 0.6, voice ? 0.13 : 0.22);
  if (t >= 15) { if ([3, 7, 9, 14].includes(place)) na(t, voice ? 0.05 : 0.11); if ([2, 10, 13].includes(place)) ge(t, voice ? 0.1 : 0.22); }
  // The whole crowd claps, faster and faster, until the word stands there.
  if (peak && t < AT.crowd + 2) { if (place % 4 === 2 || t >= AT.crowd + 1 || (t >= AT.crowd + 0.5 && step % 2 === 0)) clap(t, 0.07 + 0.09 * (t - AT.crowd)); if (step % 4 === 0) { kick(t, 0.34); ge(t + 0.25, 0.25); } wood(t, hz(24 + CHORDS[bar][step % 4]), 0.05 + 0.03 * (t - AT.crowd), step % 2 ? 0.6 : -0.6, 0.5); }
  if (t >= 16) shaker(t, (step % 2 ? 0.05 : 0.09) * (t > 17 && t < 19 ? 2.4 : 1));
  if (place === 0) pad(t, 2.1, CHORDS[bar].slice(0, 3), full ? 0.028 : 0.016, 0.1);
}
// What the eye sees, the ear gets.
[[14.42, 520], [14.86, 620], [15.5, 780], [16.77, 300], [19.25, 440], [19.75, 520], [20.25, 620], [AT.player + 1.95, 360], [AT.wish + 0.8, 520]].forEach(([t, f]) => pop(t, f, 0.26));
tap(16.77); tap(AT.wish + 0.8); [16.05, 18.5, AT.player - 0.4, AT.player + 1.4, AT.languages - 0.4, AT.letter - 0.35, AT.wish - 0.35].forEach((t) => whoosh(t, 0.65, 0.24));
for (const t of [17.77, 18.77]) tap(t, 0.12);
// One note for every greeting, three to a beat, and the last one lands.
for (let i = 0; i < 11; i++) { const t = AT.languages + i / 6; wood(t, hz([0, 4, 7, 9, 7, 12, 9, 16, 12, 19, 24][i]), i % 3 === 1 ? 0.2 : 0.15, i % 2 ? 0.35 : -0.35, 0.4); tap(t, 0.1); }
pop(AT.languages + 10 / 6, 330, 0.26);
for (const t of [0.3, 0.8, 1.3, 1.8].map((s) => AT.wish + s)) { hiss(effects, t, 0.7, 0.17, noise() * 0.6, 0.6, () => 5200, 0.9, (x) => Math.exp(-x * 7)); wood(t, hz(24 + [0, 4, 7, 12][Math.round((t - AT.wish - 0.3) * 2)]), 0.12, 0, 0.8); }
whoosh(AT.crowd - 0.2, 0.5, 0.2, false);

// ---- 34 to 38: one circle, the wave, the crowd, the great chord on the word, and then nobody but him --------
{
  const hit = AT.crowd + 2;
  pop(AT.crowd, 300, 0.3); whoosh(AT.crowd + 0.1, 1.1, 0.22); whoosh(hit - 0.75, 0.8, 0.42);
  let turn = 0;
  put(effects, hit - 1, 1, 0.07, 0, 0.3, (x) => { turn += (220 * 4 ** x) / RATE; return Math.sin(TAU * turn) * x * x; });
  kick(hit, 1.0); clap(hit, 0.5); clap(hit + 0.02, 0.3); thud(hit, 36.7, 1.1, 0); ge(hit, 0.5);
  bass(hit, hz(-24), 1.1, 0.42); bass(hit, hz(-36), 1.1, 0.3); pad(hit, 1.25, [-24, -12, -5, 0, 4, 9, 12, 16], 0.055, 0.02);
  [0, 7, 4, 9].forEach((s, i) => { for (const up of [12, 24]) wood(hit + i * 0.125, hz(s + up), 0.24, i % 2 ? 0.4 : -0.4, 0.8); });
  hiss(effects, hit, 1.2, 0.2, 0, 0.7, () => 6000, 0.9, (x) => Math.exp(-x * 4));
  whoosh(AT.crowd + 3.02, 0.5, 0.3); pop(AT.crowd + 3.5, 240, 0.2);
}

// ---- 33.5 to the end: a tap, the ringing, her, and the last two notes --------------------------------
tap(AT.call + 0.8, 0.5);
for (const [t, g] of [[1.75, 0.12], [2.36, 0.16], [2.95, 0.2]]) { thud(AT.call + t, 49, g, 0.3); thud(AT.call + t + 0.13, 44, g * 0.7, 0.3); } // His heart, between the rings.
const ring = (t, g, cut = 9) => { for (const d of [0, 0.6]) put(effects, t + d, Math.min(0.4, Math.max(0.01, cut - d)), g, 0, 0.25, (x) => (Math.sin(TAU * 400 * x) + 0.4 * Math.sin(TAU * 425 * x) + 0.4 * Math.sin(TAU * 375 * x)) * Math.min(1, x * 120, (0.4 - x) * 90)); };
ring(RINGS[0], 0.13); ring(RINGS[1], 0.13, PICK_UP - RINGS[1]);
tap(PICK_UP, 0.3);
hiss(effects, PICK_UP, 2.7, 0.008, 0, 0, () => 1200, 1, (x) => Math.min(1, x * 8, (2.7 - x) * 2)); // The air of a room far away.
wood(AT.khana + 1.7, hz(0), 0.16, -0.2, 0.8); wood(AT.khana + 2.1, hz(7), 0.16, 0.2, 0.8);
whoosh(AT.end - 0.35, 0.6, 0.16);
pad(AT.end, 3.9, [-24, -12, -5, 4, 9], 0.036, 0.25);
[[0, 0], [0.5, 7], [1, 4], [1.5, 9], [2.25, 12]].forEach(([d, s]) => { const t = AT.end + d; wood(t, hz(s), 0.2, 0, 0.7); bass(t, hz(s - 24), 0.9, 0.12); });
kick(AT.end, 0.4); kick(AT.end + 1.5, 0.4);
/** A house sparrow, small and soft: a few quick slides of a whistle. */
const chirp = (t, g, notes) => notes.forEach(([d, from, to, long]) => { let turn = 0; put(effects, t + d, long, g, 0.35, 0.6, (x) => { const k = x / long; turn += (from + (to - from) * Math.sin(Math.PI * k * 0.8)) / RATE; return (Math.sin(TAU * turn) + 0.2 * Math.sin(TAU * 2 * turn)) * Math.sin(Math.PI * k) ** 1.5; }); });
chirp(11.55, 0.045, [[0, 2300, 3300, 0.09], [0.13, 2500, 3500, 0.08]]);
pop(AT.end + 1.32, 260, 0.14); chirp(AT.end + 2.24, 0.075, [[0, 2200, 3100, 0.1], [0.14, 2400, 3500, 0.09], [0.27, 2100, 2900, 0.2]]);

// ---- the mix -----------------------------------------------------------------------------------
const wet = bus();
[[1557, 1617, 1491, 1422, 1277], [1580, 1640, 1514, 1445, 1300]].forEach((times, side) => {
  const sum = new Float32Array(N);
  for (const length of times) { const line = new Float32Array(length); let i = 0, low = 0; for (let n = 0; n < N; n++) { const v = line[i]; low = v * 0.65 + low * 0.35; line[i] = room[n] + low * 0.83; sum[n] += v * 0.2; i = (i + 1) % length; } }
  for (const length of [225, 556]) { const line = new Float32Array(length); let i = 0; for (let n = 0; n < N; n++) { const v = line[i], x = sum[n]; line[i] = x + v * 0.5; sum[n] = v - x * 0.5; i = (i + 1) % length; } }
  wet[side] = sum;
});
const mix = Buffer.alloc(N * 8);
let speaking = 0;
for (let n = 0; n < N; n++) {
  const now = Math.abs(voices[0][n]) + Math.abs(voices[1][n]);
  speaking += (Math.min(1, now * 5) - speaking) * (now * 5 > speaking ? 0.002 : 0.00006);
  const duck = 1 - 0.5 * speaking;
  for (const side of [0, 1]) mix.writeFloatLE(Math.tanh(voices[side][n] * 0.8 + (music[side][n] * 0.85 + wet[side][n] * 0.55) * duck + effects[side][n] * 0.9), (n * 2 + side) * 4);
}
const raw = ["-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", "-"];
const heard = spawnSync("ffmpeg", ["-hide_banner", ...raw, "-af", "ebur128", "-f", "null", "-"], { input: mix, maxBuffer: 1 << 28 }).stderr.toString();
const loud = Number(heard.match(/I:\s+(-?[\d.]+) LUFS/g).at(-1).match(/-?[\d.]+/)[0]);
execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...raw, "-af", `volume=${(-15 - loud).toFixed(2)}dB,alimiter=limit=0.88:level=false`, "-c:a", "pcm_s16le", out], { input: mix });
console.log(`${out}: ${SECONDS} s, was ${loud} LUFS, now -15`);
