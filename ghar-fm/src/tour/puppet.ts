/**
 * Runner, the tape with little legs who shows people around. It is a set of numbers: how far it leans, how open its mouth
 * is, how its loose tape bends. An act only says where the numbers should go, and springs carry them there, each at its own
 * speed. What comes out is a list of flat shapes, so that a browser and a phone can draw the same Runner.
 */
export type Act = "hello" | "talk" | "point" | "listen" | "cheer";
export type Shape = { d: string; fill?: string; stroke?: string; width?: number };
type P = [number, number, number?];
type Nums = Record<keyof typeof REST, number>;

const INK = "#1A1626", PINK = "#F0437F", WHITE = "#FFFFFF", YELLOW = "#FFCF4A", AMBER = "#EDB52A", ORANGE = "#FF8A3D";
const TAU = Math.PI * 2, HIGH = 150, FLOOR = 24;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const env = (t: number, a: number, b: number, c: number, d: number) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));
const n1 = (v: number) => Math.round(v * 10) / 10;

const REST = { x: 0, sq: 1, lean: 0, tilt: 0, yaw: 0, pitch: 0, gx: 0, gy: 0, lid: 1, joy: 0, wide: 0, mo: 0, mw: 1, ms: 0.65, mr: 0 };
/** How quick each number is, and how much it swings before it rests. */
const FEEL: Record<keyof typeof REST, [number, number]> = {
  x: [2.5, 0.7], sq: [4.4, 0.28], lean: [2.5, 0.34], tilt: [2.7, 0.4], yaw: [2.7, 0.62], pitch: [2.7, 0.55], gx: [9, 0.9], gy: [9, 0.9], lid: [13, 1], joy: [16, 1], wide: [6, 0.6], mo: [13, 0.72], mw: [12, 0.8], ms: [6, 0.75], mr: [12, 0.85],
};
/** Mouth shapes of speech: how open, how wide, how round. */
const SAY = { a: [1, 0.95, 0], e: [0.42, 1.2, 0], i: [0.28, 1.25, 0], o: [0.72, 0.62, 1], u: [0.34, 0.46, 1], m: [0, 0.86, 0.1], f: [0.14, 0.95, 0], l: [0.5, 0.92, 0], rest: [0.03, 0.95, 0] } as const;
type Sound = keyof typeof SAY;
const LONG: Record<Act, number> = { hello: 2.5, talk: 4, point: 3.1, listen: 3.4, cheer: 2.7 };

/** A soft line through points. A third value of 1 makes that point a corner. */
function curve(points: P[], closed: boolean, k = 0.35): string {
  const n = points.length, at = (i: number) => (closed ? points[(i + n) % n]! : points[clamp(i, 0, n - 1)]!);
  const dir = (i: number) => { const a = at(i - 1), b = at(i + 1), x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return at(i)[2] ? [0, 0] : [x / l, y / l]; };
  let d = `M${n1(points[0]![0])} ${n1(points[0]![1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) * k, u = dir(i), v = dir(i + 1);
    d += `C${n1(a[0] + u[0]! * l)} ${n1(a[1] + u[1]! * l)} ${n1(b[0] - v[0]! * l)} ${n1(b[1] - v[1]! * l)} ${n1(b[0])} ${n1(b[1])}`;
  }
  return closed ? `${d}Z` : d;
}
/** Even steps along a soft line. */
function walk(points: [number, number][], steps = 6): [number, number][] {
  const out: [number, number][] = [], n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!, p1 = points[i]!, p2 = points[i + 1]!, p3 = points[Math.min(n - 1, i + 2)]!;
    for (let s = 0; s < steps + (i === n - 2 ? 1 : 0); s++) {
      const t = s / steps, f = (j: 0 | 1) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}

export class Puppet {
  private v: Nums = { ...REST };
  private speed: Nums = Object.fromEntries(Object.keys(REST).map((k) => [k, 0])) as Nums;
  private t: number;
  private act: Act | null = null;
  private at = 0;
  private long = 0;
  /** How long its mouth moves, for a voice that is heard. */
  private speak = 0;
  private aim: [number, number] = [1, 0.35];
  private y = 0;
  private lift = 0;
  private blink = 1;
  private blinking = -1;
  private nextBlink = 1.2;
  private nextLook = 0;
  private gaze: [number, number] = [0, 0];
  private vx = 0;
  private vy = 0;
  private side = 1;
  private warm = 0;
  private tape = { a: Array<number>(9).fill(0), v: Array<number>(9).fill(0) };
  private script: [number, Sound, boolean][] = [];
  constructor(private rand: () => number = Math.random) { this.t = rand() * 9; }

  /** `aim` is where to point, in steps to the right and down. */
  play(act: Act, { aim, long, speak = 0 }: { aim?: [number, number]; long?: number; speak?: number } = {}) {
    this.act = act;
    this.at = 0;
    if (aim) this.aim = aim;
    this.long = long ?? LONG[act];
    this.speak = act === "talk" ? this.long : speak;
    if (this.speak) this.write(this.speak);
  }
  /** A few syllables, then a breath. */
  private write(long: number) {
    const { rand } = this, pick = (from: string) => from[Math.floor(rand() * from.length)] as Sound;
    this.script = [];
    let t = 0.05;
    while (t < long - 0.35) {
      const n = 4 + Math.floor(rand() * 5);
      for (let i = 0; i < n && t < long - 0.3; i++) { const d = 0.075 + rand() * 0.055, stress = i % 3 === 0; this.script.push([t, pick("mfl"), false]); t += d * 0.7; this.script.push([t, pick("aeioua"), stress]); t += d * (stress ? 1.6 : 1.05); }
      this.script.push([t, "rest", false]);
      t += 0.2 + rand() * 0.16;
    }
    this.script.push([t, "rest", false]);
  }
  private sound(t: number) { let now: [number, Sound, boolean] = [0, "rest", false]; for (const s of this.script) { if (s[0] > t) break; now = s; } return now; }

  step(dt: number) { for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 120) this.tick(Math.min(left, 1 / 120)); }

  /** Where this act wants the numbers to be, `t` seconds in. */
  private direct(T: Nums) {
    const t = Math.min(this.at, this.act === "talk" ? 1e9 : LONG[this.act!]);
    if (this.act === "hello") {
      const k = env(t, 0.17, 0.3, 2.1, 2.45), w = Math.sin(t * 9) * env(t, 0.2, 0.4, 1.9, 2.4);
      T.ms = 1; T.mo = t < 0.95 ? 0.75 : 0.32 * k; T.joy = t > 1.15 && t < 1.65 ? 1 : 0; T.gx = T.gy = T.yaw = 0; T.lean = 0.128 * w; T.sq = t < 0.17 ? 0.93 : 1.03 + 0.06 * Math.abs(w);
    } else if (this.act === "talk") {
      const [, sound, stress] = this.sound(this.at), way = Math.floor(this.at / 0.95) % 2 ? -1 : 1;
      [T.mo, T.mw, T.mr] = SAY[sound]; T.ms = 0.5; T.sq = 1 + (stress ? 0.017 : 0) - 0.005; T.pitch = stress ? 0.3 : -0.08; T.lean = way * 0.074; T.yaw = Math.sin(this.at * 0.9) * 0.3; T.gx = T.gy = 0;
    } else if (this.act === "point") {
      const [ax, ay] = this.aim, s = ax < 0 ? -1 : 1, l = Math.hypot(ax, ay) || 1, end = 1 - smooth((t - this.long + 0.5) / 0.4), away = t < 1.15 || (t > 2 && t % 3.4 < 1.3);
      T.lean = 0.18 * s * end; T.x = 4.5 * s * end; T.sq = t < 0.2 ? 0.96 : 1.02; T.yaw = (away ? 0.85 : 0.12) * s * end; T.gx = away ? ax / l : 0; T.gy = away ? ay / l : 0; T.pitch = away ? 0.35 * (ay / l) : 0; T.ms = 0.95; T.mo = away ? 0.12 : 0.42;
      if (this.at < this.speak) { const [, sound, stress] = this.sound(this.at); [T.mo, T.mw, T.mr] = SAY[sound]; T.ms = 0.5; T.sq = 1 + (stress ? 0.017 : 0); }
    } else if (this.act === "listen") {
      const k = env(t, 0, 0.3, 3, 3.4);
      T.lean = 0.23 * k; T.yaw = -0.35 * k; T.gx = 0.75 * k; T.gy = -0.35 * k; T.pitch = (t > 1.3 ? 0.18 * Math.sin(t * 4.6) : 0) * k; T.ms = 0.7; T.mw = 0.72; if (t > 2.05 && t < 2.6) { T.joy = 1; T.ms = 1; }
    } else if (this.act === "cheer") {
      const hop = (a: number, up: number, high: number) => { const u = (t - a) / up; return u > 0 && u < 1 ? 4 * u * (1 - u) * high : 0; }, y = hop(0.24, 0.56, 57) + hop(1.06, 0.46, 36), fly = y > 0, k = 1 - smooth((t - 2.3) / 0.35);
      this.lift = y; T.ms = 1; T.gx = 0; T.gy = -0.1; T.mo = t < 0.24 ? 0.2 : 0.95 * (t < 1.62 ? 1 : k * 0.65);
      if (t < 1.62) { T.sq = fly ? 1.08 : 0.86; T.joy = fly ? 1 : 0; T.lean = t < 0.24 ? 0 : t < 0.9 ? 0.05 : -0.067; T.pitch = fly ? -0.3 : 0.25; } else T.lean = 0.04 * Math.sin(t * 15) * k;
    }
  }
  private tick(dt: number) {
    const T: Nums = { ...REST }, t = (this.t += dt), { v } = this;
    // Standing still is never still: breath, weight from foot to foot, a look around.
    T.sq += 0.0085 * Math.sin(t * 2.3); T.lean += 0.031 * Math.sin(t * 0.83) + 0.02 * Math.sin(t * 0.83 - 0.9) + 0.026 * Math.sin(t * 1.9);
    if (t > this.nextLook) { this.nextLook = t + 1.3 + this.rand() * 2.6; this.gaze = this.rand() < 0.45 ? [0, 0] : [this.rand() * 1.7 - 0.85, this.rand() * 0.9 - 0.5]; }
    [T.gx, T.gy] = this.gaze; T.yaw = T.gx * 0.55; T.pitch = T.gy * 0.35;
    this.lift = 0;
    if (this.act) { this.at += dt; this.direct(T); if (this.at > this.long) this.act = null; }
    if (t > this.nextBlink) { this.blinking = 0; this.nextBlink = t + (this.rand() < 0.18 ? 0.28 : 1.7 + this.rand() * 3.2); }
    if (this.blinking >= 0) { const b = (this.blinking += dt); this.blink = b < 0.07 ? 1 - b / 0.07 : b < 0.11 ? 0 : clamp((b - 0.11) / 0.13); if (b > 0.26) { this.blinking = -1; this.blink = 1; } }
    const was = v.lean * HIGH * 0.7 + v.x, y0 = this.y;
    for (const k of Object.keys(REST) as (keyof typeof REST)[]) { const [f, z] = FEEL[k], w = TAU * f; this.speed[k] = (this.speed[k] + w * w * (T[k] - v[k]) * dt) / (1 + 2 * z * w * dt); v[k] += this.speed[k] * dt; }
    this.y = this.lift;
    if (y0 > 0 && !this.y) this.speed.sq = -3;
    this.vx = mix(this.vx, (v.lean * HIGH * 0.7 + v.x - was) / dt, 0.25);
    this.vy = mix(this.vy, (this.y - y0) / dt, 0.3);
    const glad = this.act === "hello" || this.act === "cheer" || v.joy > 0.5 ? 1 : 0;
    this.warm = mix(this.warm, glad, 1 - Math.exp(-dt * 7));
    this.wave(dt);
  }
  /** The loose tape is its arm. It hangs, waves and points, and every joint gets there after the one before. */
  private wave(dt: number) {
    const { t, act, at, aim, tape } = this, q = Math.atan2(aim[1], Math.abs(aim[0])), quick = act === "point" ? 3.6 : 2.9;
    this.side = mix(this.side, act === "point" && aim[0] < 0 ? -1 : 1, 1 - Math.exp(-dt * 10));
    for (let i = 0; i < 9; i++) {
      const want = act === "hello" ? (i ? -0.1 : -0.42) + 0.065 * Math.sin(at * 9.5 - i * 0.35) * (0.4 + i * 0.1)
        : act === "cheer" ? (i ? -0.1 : -0.6) + 0.26 * Math.sin(at * 15 - i * 0.9)
          : act === "talk" ? (i ? -0.2 + (i > 4 ? 0.34 : 0) : 0) + 0.2 * Math.sin(at * 5 - i * 0.7)
            : act === "listen" ? (i ? -0.3 : -0.2) + 0.03 * Math.sin(t * 2 - i)
              : act === "point" ? (i === 0 ? 0.35 : i < 4 ? (q - 0.35) / 3 : 0) + (i > 5 ? 0.03 * Math.sin(at * 7) : 0)
                : [0.1, -0.15, -0.3, -0.36, -0.3, -0.05, 0.2, 0.35, 0.35][i]! + 0.09 * Math.sin(t * 1.9 - i * 0.7);
      const w = TAU * quick * mix(1, 0.55, i / 9), goal = want + (clamp(-this.vx * 0.0025, -0.6, 0.6) + clamp(this.vy * 0.0009, -0.5, 0.5)) / 3;
      tape.v[i] = (tape.v[i]! + w * w * (goal - tape.a[i]!) * dt) / (1 + 2 * 0.62 * w * dt);
      tape.a[i]! += tape.v[i]! * dt;
    }
  }

  /** The floor is at 0 and up is minus. It is about 145 tall and 184 wide, and the loose tape reaches 95 further. */
  draw(): Shape[] {
    const { v } = this, out: Shape[] = [], s = v.sq, f = 1 / Math.sqrt(s), co = Math.cos(v.lean * 0.95), si = Math.sin(v.lean * 0.95), py = FLOOR * s, open = clamp(v.lid * this.blink);
    /** A tape is solid: it does not bend, it tips over its own corner and rocks back. */
    const S = (x: number, y: number, z = 0): [number, number] => { const X = (x + v.yaw * z) * f + y * v.lean * 0.12, Y = (y - v.pitch * z * 0.35) * s - py; return [v.x + X * co + Y * si, -(py - X * si + Y * co) - this.y]; };
    const fill = (d: string, color: string) => out.push({ d, fill: color }), stroke = (d: string, width: number, color: string) => out.push({ d, stroke: color, width });
    const oval = (x: number, y: number, rx: number, ry: number, z: number) => curve(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return S(x + Math.cos(a) * rx, y + Math.sin(a) * ry, z); }), true);
    const box = (x: number, y: number, w: number, h: number, r: number, z = 0) => {
      const p: P[] = [];
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], q) => { for (let j = 0; j <= 4; j++) { const a = (q + j / 4) * (Math.PI / 2); p.push(S(x + sx! * (w / 2 - r) + Math.cos(a) * r, y + sy! * (h / 2 - r) + Math.sin(a) * r, z)); } });
      // Between two corners the line is straight.
      let d = `M${n1(p[0]![0])} ${n1(p[0]![1])}`;
      for (let i = 1; i <= p.length; i++) { const a = p[(i - 1) % p.length]!, b = p[i % p.length]!; if (i % 5 === 0) { d += `L${n1(b[0])} ${n1(b[1])}`; continue; } const k = 1.03, c = S(x, y, z), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; d += `Q${n1(c[0] + (mx - c[0]) * k)} ${n1(c[1] + (my - c[1]) * k)} ${n1(b[0])} ${n1(b[1])}`; }
      return `${d}Z`;
    };
    // The loose tape, behind the body, with a pink end.
    const from = S(80 * this.side, FLOOR + 28), arm: [number, number][] = [[from[0], from[1]]];
    let angle = v.lean * 0.6 * this.side, ax = 0, ay = 0;
    for (const turn of this.tape.a) { angle += turn; ax += Math.cos(angle) * (98 / 9); ay += Math.sin(angle) * (98 / 9); arm.push([from[0] + ax * this.side, from[1] + ay]); }
    const line = walk(arm).map(([x, y]) => [x, Math.min(y, 1)] as P), thin = (list: P[]) => list.filter((_, i) => i % 3 === 0 || i === list.length - 1);
    stroke(curve(thin(line), false), 9, INK);
    stroke(curve(thin(line.slice(Math.round(line.length * 0.8))), false), 9, PINK);
    // Legs hold on to the ground until the body really leaves it.
    for (const side of [-1, 1]) {
      const h = 40 * s, lean = Math.abs(v.lean) < 1e-3 ? 1e-3 : v.lean * 1.5, R = HIGH / lean, th = (h * lean) / HIGH, X = 34 * side * f, hip = [R * (1 - Math.cos(th)) + X * Math.cos(th) + v.x, -R * Math.sin(th) + X * Math.sin(th) - this.y] as const;
      const up = Math.max(0, this.y - 4), tap = this.act ? 0 : Math.max(0, Math.sin(this.t * 3.1 + (side > 0 ? 0 : Math.PI))) * 3.5, foot = [34 * side + v.x * 0.9 + (up ? v.lean * 50 : 0), -up - 8.5 - tap] as const;
      stroke(curve([[hip[0], hip[1]], [mix(hip[0], foot[0], 0.5) + side * 2, mix(hip[1], foot[1], 0.5)], [foot[0], foot[1]]], false), 17, INK);
    }
    fill(box(0, FLOOR + 60, 184, 120, 24), YELLOW);
    fill(curve(([[-53, FLOOR, 1], [-45, FLOOR + 16], [-41, FLOOR + 20], [41, FLOOR + 20], [45, FLOOR + 16], [53, FLOOR, 1]] as P[]).map(([x, y, k]) => [...S(x, y, 2), k] as P), true, 0.3), AMBER);
    for (const side of [-1, 1]) fill(oval(side * 76, FLOOR + 104, 3.6, 3.6, 2), AMBER);
    // The window is its face, and the two reels are its eyes.
    fill(box(0, FLOOR + 76, 130, 46, 23, 8), INK);
    for (const side of [-1, 1]) {
      const r = 13, x = side * 34 + v.gx * r * 0.55, y = FLOOR + 76 - v.gy * r * 0.55, z = 12.4;
      if (v.joy > 0.5) stroke(curve([-1, -0.72, -0.38, 0, 0.38, 0.72, 1].map((k) => S(x + k * r * 1.05, y - r * 0.45 + r * 1.05 * Math.sqrt(Math.max(0, 1 - k * k * 0.98)), z)), false), r * 0.5, WHITE);
      else fill(oval(x, y, r * (1 + (1 - open) * 0.16), r * Math.max(0.16, open) * 1.12 * (1 + v.wide * 0.1), z), WHITE);
    }
    if (this.warm > 0.03) for (const side of [-1, 1]) fill(oval(side * 46, FLOOR + 36, 9 * this.warm, 6 * this.warm, 12), ORANGE);
    const w = 14, W = w * v.mw * (1 - 0.25 * v.mr), o = Math.max(0, v.mo) * 13, m = v.ms * w * 0.5, my = FLOOR + 37, mouth = (list: [number, number][]) => list.map(([a, b]) => S(a, my + b, 16) as P);
    if (o < 1.7) stroke(curve(mouth([[-W, m * 0.5], [-W * 0.5, -m * 0.28], [0, -m * 0.5], [W * 0.5, -m * 0.28], [W, m * 0.5]]), false), 5, INK);
    else fill(curve(mouth([[-W, m * 0.4], [-W * 0.5, m * 0.4 + v.mr * o * 0.2], [0, m * 0.4 + v.mr * o * 0.3], [W * 0.5, m * 0.4 + v.mr * o * 0.2], [W, m * 0.4], [W * 0.7, -o * 0.62], [0, -o * 0.92], [-W * 0.7, -o * 0.62]]), true), INK);
    return out;
  }
}

/** What Runner should do now. A new `key` starts the act again. */
export type Cue = { act: Act; aim?: [number, number]; long?: number; /** Seconds of a voice, for its mouth. */ speak?: number; key: string | number };
/** The part of the drawing that has to fit: from left to right, and from the top of a jump to the floor. */
export const STAGE = { left: -205, top: -240, width: 410, height: 250, body: 165 };
