/**
 * The engine: a list of soft shapes, a camera and lamps in, a picture out.
 * Units: about one unit is a metre and a bit. y is up, characters look along +z, the camera looks along -z.
 */
import { VERTEX, CLAY, CALM, PRINT, COLUMNS } from "./shader.js";

// ---- numbers ----------------------------------------------------------------------------------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => (Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], k)) : a + (b - a) * k);
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const soft = (x) => ((x = clamp(x)) * x * (3 - 2 * x));
export const back = (x, s = 1.4) => 1 + (s + 1) * (clamp(x) - 1) ** 3 + s * (clamp(x) - 1) ** 2;
export const rand = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** A slow wander between -1 and 1, different for every n. */
export const drift = (t, n = 0) => Math.sin(t * 1.3 + n * 2.1) * 0.6 + Math.sin(t * 2.17 + n * 5.3) * 0.4;
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const mul = (a, k) => a.map((x) => x * k);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a) => Math.sqrt(dot(a, a));
export const unit = (a) => mul(a, 1 / (len(a) || 1));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const known = new Map();
/** "#ff5c9a" as light. */
export const paint = (c) => {
  if (typeof c !== "string") return c;
  if (!known.has(c)) known.set(c, [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2));
  return known.get(c);
};

// ---- places -----------------------------------------------------------------------------------
const RAD = Math.PI / 180;
/** A place: three axes x, y, z and an origin o. */
export class Place {
  constructor(x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1], o = [0, 0, 0]) { Object.assign(this, { x, y, z, o }); }
  at(a = 0, b = 0, c = 0) { return [0, 1, 2].map((i) => this.o[i] + this.x[i] * a + this.y[i] * b + this.z[i] * c); }
  turn(a, b, c) { return [0, 1, 2].map((i) => this.x[i] * a + this.y[i] * b + this.z[i] * c); }
  t(a, b = 0, c = 0) { return new Place(this.x, this.y, this.z, this.at(a, b, c)); }
  s(a, b = a, c = a) { return new Place(mul(this.x, a), mul(this.y, b), mul(this.z, c), this.o); }
  rx(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return new Place(this.x, this.turn(0, c, s), this.turn(0, -s, c), this.o); }
  ry(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return new Place(this.turn(c, 0, -s), this.y, this.turn(s, 0, c), this.o); }
  rz(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return new Place(this.turn(c, s, 0), this.turn(-s, c, 0), this.z, this.o); }
  /** The same origin, with +y along a direction and z as near as possible to a hint. */
  static along(o, y, hint = [0, 0, 1]) { y = unit(y); let x = cross(y, hint); if (len(x) < 1e-4) x = cross(y, [1, 0, 0.1]); x = unit(x); return new Place(x, y, cross(x, y), o); }
}
export const at = (x, y, z) => new Place().t(x, y, z);

// ---- the list of shapes -----------------------------------------------------------------------
const TYPE = { ball: 0, limb: 1, box: 2, ring: 3, tube: 4, drum: 5 }, OP = { add: 0, cut: 1, keep: 2, paint: 3 };
/**
 * Options of every shape:
 *   c, c2       colours; c2 is used by the hem (band) or the pattern (mode)
 *   op, k       "add" | "cut" | "keep" | "paint", and how softly it melts in
 *   blend       0 = colours meet at a line, 1 = colours melt too
 *   trim        [nx, ny, nz, h] cuts the shape where n.p > h; trimK its softness; band a hem of c2 along it
 *   bend        curves the shape: y += bend * x * x
 *   ripple      [height, frequency along x, or minus the count around y, phase]
 *   rep         [step, count] repeats along x, count times to each side
 *   shell       keeps only a skin of this half thickness
 *   gloss, skin, emit   shine, warmth under the surface, own light
 *   mode        [1, step, part] stripes | [2, step] squares | [3, y0, y1] gradient | [4, w, h] the page
 */
export class Scene {
  constructor() { this.data = []; this.groups = []; this.lights = []; this.now = null; }
  group() { this.now = { shapes: [], paints: [] }; this.groups.push(this.now); return this; }
  add(type, M, dims, o = {}, extra) {
    const X = len(M.x), Y = len(M.y), Z = len(M.z), row = (v, l) => [...mul(v, 1 / (l * l)), -dot(v, M.o) / (l * l)];
    const trim = o.trim ? (() => { const l = len(o.trim); return [...o.trim.slice(0, 3).map((x) => x / l), o.trim[3]]; })() : null;
    const mod = o.bend || o.ripple || o.rep || o.shell;
    const code = TYPE[type] + (trim ? 8 : 0) + (mod ? 16 : 0) + OP[o.op ?? "add"] * 32;
    const [rh = 0, rf = 0, rp = 0] = o.ripple ?? [], [step = 0, count = 0] = o.rep ?? [];
    const c = paint(o.c ?? "#ffffff"), c2 = paint(o.c2 ?? o.c ?? "#ffffff"), mode = o.mode ?? [0, 0, 0];
    const values = [
      ...row(M.x, X), ...row(M.y, Y), ...row(M.z, Z), ...dims, ...Array(4 - dims.length).fill(0),
      code, Math.max(o.k ?? 0.004, 0.0005), Math.min(X, Y, Z), o.trimK ?? 0.012,
      ...(extra ?? trim ?? [0, 0, 0, 0]), o.bend ?? 0, rh, rf, step, count, o.shell ?? 0, rp, 0,
      ...c, o.gloss ?? 0.12, ...c2, o.band ?? 0, o.blend ?? 0, o.skin ?? 0, o.emit ?? 0, 0, mode[0], mode[1] ?? 0, mode[2] ?? 0, 0,
    ];
    // a ball that holds the shape
    const [a, b, d, e = 0] = dims, big = Math.max(X, Y, Z); let mid = [0, 0, 0], r = 0;
    if (type === "ball") r = Math.max(a, b, d);
    if (type === "limb") { mid = [0, d / 2, 0]; r = d / 2 + Math.max(a, b); }
    if (type === "box") r = Math.hypot(a, b, d);
    if (type === "ring") r = a + b;
    if (type === "drum") r = Math.hypot(a, Math.max(b, d)) + e;
    if (type === "tube") { const C = extra.slice(0, 3), B = dims.slice(0, 3); mid = mul(add(B, C), 1 / 3); r = Math.max(len(mid), len(sub(B, mid)), len(sub(C, mid))) + Math.max(dims[3], extra[3]); }
    r = (r + step * count + Math.abs(rh) + (o.shell ?? 0) + Math.abs(o.bend ?? 0) * (type === "box" || type === "ball" ? (a + step * count) ** 2 : 0)) * big;
    const one = { values, mid: M.at(...mid), r, op: o.op ?? "add" };
    const wide = r + values[17]; // 17 is k
    values.push(...one.mid, one.op === "add" ? wide : one.op === "keep" ? -1e3 : -wide);
    (one.op === "paint" ? this.now.paints : this.now.shapes).push(one);
    return this;
  }
  ball(M, r, o) { return this.add("ball", M, Array.isArray(r) ? r : [r, r, r], o); }
  box(M, half, round, o) { return this.add("box", M, [...half, round], o); }
  /** In the x-y plane; arc is how far it reaches to each side of +y, in degrees. */
  ring(M, R, r, arc, o) { return this.add("ring", M, [R, r, arc * RAD], o); }
  /** Along y, from -h to h, with the radius below and above. */
  drum(M, h, below, above, round, o) { return this.add("drum", M, [h - round, below - round, above - round, round], o); }
  /** From a to b, points of M. */
  limb(M, a, b, r1, r2, o = {}) {
    const A = M.at(...a), B = M.at(...b), v = sub(B, A), k = Math.cbrt(len(M.x) * len(M.y) * len(M.z));
    return this.add("limb", Place.along(A, v, M.z), [r1 * k, r2 * k, Math.max(len(v), Math.abs(r1 - r2) * k + 1e-3)], o);
  }
  /** A soft curve from a to c that leans to b. */
  tube(M, a, b, c, r1, r2 = r1, o = {}) {
    const A = M.at(...a), k = Math.cbrt(len(M.x) * len(M.y) * len(M.z));
    return this.add("tube", new Place(undefined, undefined, undefined, A), [...sub(M.at(...b), A), r1 * k], o, [...sub(M.at(...c), A), r2 * k]);
  }
  /** Something that shines: reach is how far, halo how large the glow in the air is. */
  light(p, colour, power, reach, halo = 0) { this.lights.push({ p, c: mul(paint(colour), power), reach, halo }); return this; }
  pack() {
    const shapes = [], groups = [];
    for (const g of this.groups) {
      if (!g.shapes.length) continue;
      const solid = g.shapes.filter((s) => s.op === "add"), low = [0, 1, 2].map((i) => Math.min(...solid.map((s) => s.mid[i] - s.r))), high = [0, 1, 2].map((i) => Math.max(...solid.map((s) => s.mid[i] + s.r)));
      const mid = mul(add(low, high), 0.5), r = Math.max(...solid.map((s) => len(sub(s.mid, mid)) + s.r + s.values[17] * 0.25)), from = shapes.length / (COLUMNS * 4);
      for (const s of [...g.shapes, ...g.paints]) for (const v of s.values) shapes.push(v);
      groups.push(...mid, r, from, from + g.shapes.length, from + g.shapes.length + g.paints.length, 0);
    }
    return { shapes: new Float32Array(shapes), groups: new Float32Array(groups) };
  }
}

// ---- drawing ----------------------------------------------------------------------------------
export function studio(canvas, width, height) {
  canvas.width = width; canvas.height = height;
  const gl = canvas.getContext("webgl2", { powerPreference: "high-performance", preserveDrawingBuffer: true, antialias: false });
  if (!gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) throw new Error("No float pictures");
  const info = gl.getExtension("WEBGL_debug_renderer_info"), renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  const program = (fragment) => {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const names = new Map();
    return { p, u: (n) => { if (!names.has(n)) names.set(n, gl.getUniformLocation(p, n)); return names.get(n); } };
  };
  const begin = performance.now(), clay = program(CLAY), print = program(PRINT), calm = program(CALM), compile = performance.now() - begin;
  const table = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); return t; };
  const shapes = table(), groups = table();
  const sheet = () => { const t = table(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null); return t; };
  const onto = (...sheets) => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    sheets.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(sheets.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f;
  };
  const sum = sheet(), guide = sheet(), tint = sheet(), other = sheet(), target = onto(sum, guide, tint), toSum = onto(sum), toOther = onto(other);
  const pages = new Map();
  const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 240, 246, 255]));
  const fill = (unit, tex, wide, data) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, wide, data.length / wide / 4, 0, gl.RGBA, gl.FLOAT, data); };
  const ACROSS = 16, DOWN = 9, STEP = [0.7548776662, 0.5698402910, 0.8191725134, 0.6710436067, 0.6180339887, 0.4142135624, 0.3247179572, 0.7320508076];

  /** Which groups can be seen in which part of the picture, and from how far. */
  const cull = (camera, groups, ahead, right, up) => {
    const zoom = Math.tan((camera.fov / 2) * RAD), focus = camera.focus ? dot(sub(camera.focus, camera.from), ahead) : len(sub(camera.to, camera.from)), list = [];
    const balls = Array.from({ length: groups.length / 8 }, (_, i) => { const v = sub([...groups.subarray(i * 8, i * 8 + 3)], camera.from), r = groups[i * 8 + 3], z = dot(v, ahead); return { x: dot(v, right), y: dot(v, up), z, r: r + (camera.lens ?? 0.03) * Math.abs((z + r) / focus - 1) + (camera.lens ?? 0.03) * 0.2 + 0.01, far: len(v) - r }; });
    for (let j = 0; j < DOWN; j++) for (let i = 0; i < ACROSS; i++) {
      const [x, x2] = [i, i + 1].map((n) => Math.floor((width * n) / ACROSS)), [y, y2] = [j, j + 1].map((n) => Math.floor((height * n) / DOWN)), k = (2 * zoom) / height;
      const l = (x - 2 - width / 2) * k, r = (x2 + 2 - width / 2) * k, b = (y - 2 - height / 2) * k, t = (y2 + 2 - height / 2) * k, bits = [0, 0]; let near = 60;
      balls.forEach((o, n) => {
        if (o.z < -o.r || (l * o.z - o.x) / Math.hypot(1, l) > o.r || (o.x - r * o.z) / Math.hypot(1, r) > o.r || (b * o.z - o.y) / Math.hypot(1, b) > o.r || (o.y - t * o.z) / Math.hypot(1, t) > o.r) return;
        bits[n >> 5] |= 1 << (n & 31); near = Math.min(near, o.far);
      });
      list.push({ x, y, w: x2 - x, h: y2 - y, bits: bits.map((v) => v >>> 0), near: Math.max(0.5, near - 0.2) });
    }
    return list;
  };

  return {
    gl, renderer, compile,
    async page(name, url) {
      if (pages.has(name)) return;
      const image = new Image(); image.src = url; await image.decode();
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      pages.set(name, t);
    },
    /** moment(t) gives { scene, camera, lamps, page }. shutter is in seconds. */
    draw(moment, t, { samples = 16, shutter = 0, seed = 0 } = {}) {
      gl.useProgram(clay.p); gl.viewport(0, 0, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.clearColor(0, 0, 0, 0); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST);
      const u = clay.u; let last, tiles;
      gl.uniform1i(u("shapes"), 0); gl.uniform1i(u("groups"), 1); gl.uniform1i(u("page"), 2);
      gl.uniform2f(u("size"), width, height); gl.uniform1f(u("share"), 1 / samples); gl.uniform1f(u("seed"), seed % 97);
      for (let i = 0; i < samples; i++) {
        if (i === 0 || shutter) {
          last = moment(t + shutter * ((i + 0.5) / samples - 0.5));
          const { scene, camera, lamps } = last, data = scene.pack();
          fill(0, shapes, COLUMNS, data.shapes); fill(1, groups, 2, data.groups);
          gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, pages.get(last.page) ?? blank);
          gl.uniform1i(u("groupCount"), data.groups.length / 8);
          const ahead = unit(sub(camera.to, camera.from)), roll = (camera.roll ?? 0) * RAD, r0 = unit(cross(ahead, [0, 1, 0])), u0 = cross(r0, ahead);
          tiles = cull(camera, data.groups, ahead, add(mul(r0, Math.cos(roll)), mul(u0, Math.sin(roll))), add(mul(u0, Math.cos(roll)), mul(r0, -Math.sin(roll))));
          gl.uniform3fv(u("eye"), camera.from); gl.uniform3fv(u("ahead"), ahead);
          gl.uniform3fv(u("right"), add(mul(r0, Math.cos(roll)), mul(u0, Math.sin(roll)))); gl.uniform3fv(u("up"), add(mul(u0, Math.cos(roll)), mul(r0, -Math.sin(roll))));
          gl.uniform1f(u("zoom"), Math.tan((camera.fov / 2) * RAD)); gl.uniform1f(u("lens"), camera.lens ?? 0.03);
          gl.uniform1f(u("focus"), camera.focus ? dot(sub(camera.focus, camera.from), ahead) : len(sub(camera.to, camera.from)));
          for (const n of ["keyCol", "rimCol", "zenith", "horizon", "ground", "bounce", "haze", "sunCol", "skyTop", "skyLow"]) gl.uniform3fv(u(n), mul(paint(lamps[n][0]), lamps[n][1]));
          for (const n of ["keyDir", "rimDir", "sunDir"]) gl.uniform3fv(u(n), unit(lamps[n]));
          gl.uniform1f(u("keySize"), lamps.keySize ?? 0.15); gl.uniform1f(u("hazeFrom"), lamps.hazeFrom ?? 8); gl.uniform1f(u("hazeDepth"), lamps.hazeDepth ?? 0);
          const lights = scene.lights.slice(0, 12); gl.uniform1i(u("lightCount"), lights.length);
          if (lights.length) { gl.uniform4fv(u("lightAt"), lights.flatMap((l) => [...l.p, l.reach])); gl.uniform4fv(u("lightCol"), lights.flatMap((l) => [...l.c, l.halo])); }
        }
        gl.uniform2fv(u("seq"), STEP.map((s, n) => (0.5 + s * (i + 1) + n * 0.137) % 1));
        for (const { x, y, w, h, bits, near } of tiles) { gl.scissor(x, y, w, h); gl.uniform2ui(u("tile"), bits[0], bits[1]); gl.uniform1f(u("near"), near); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        gl.flush();
        if (i % 4 === 3) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); // lets Windows breathe
      }
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
      gl.useProgram(calm.p); ["sum", "guide", "tint"].forEach((n, i) => gl.uniform1i(calm.u(n), i));
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, guide); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tint); gl.activeTexture(gl.TEXTURE0);
      const passes = height > 700 ? 4 : 2;
      for (let i = 0; i < passes; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, i % 2 ? toSum : toOther); gl.bindTexture(gl.TEXTURE_2D, i % 2 ? other : sum);
        gl.uniform1i(calm.u("leap"), 1 << i); gl.uniform1f(calm.u("grain"), 2.6 / Math.sqrt(samples) / 2 ** (i * 0.5)); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(print.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sum);
      gl.uniform1i(print.u("sum"), 0); gl.uniform2f(print.u("size"), width, height); gl.uniform1f(print.u("seed"), seed % 61);
      gl.uniform1f(print.u("exposure"), last.lamps.exposure ?? 1); gl.uniform1f(print.u("vignette"), last.lamps.vignette ?? 0.5);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
