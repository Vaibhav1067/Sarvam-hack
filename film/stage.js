/**
 * The stage: flat printed shapes in a real 3D space, drawn with WebGL2.
 *
 * One unit is one pixel of a 1920x1080 frame, measured on the paper (z = 0). y points down, z comes
 * towards the viewer. A frame is the average of many moments and many places on the lens, which gives
 * true motion blur, true focus and smooth edges. Everything depends on time alone.
 */
export const W = 1920, H = 1080;
const FAR = 2200;

export const INK = "#3b0a45", SOFT = "#6f4a78", LINE = "#e5d8e9", YOURS = "#ffc928", PINK = "#ff5c9a",
  GREEN = "#3ccb7f", ORANGE = "#ff8a3d", ORCHID = "#dd8bff", CALL = "#0b7a43", WHITE = "#ffffff";

// ---- numbers ----------------------------------------------------------------------------------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
/** How far t is from a to b, 0 to 1. */
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const out = (x) => 1 - (1 - clamp(x)) ** 4;
export const into = (x) => clamp(x) ** 3;
export const io = (x) => ((x = clamp(x)) < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
export const soft = (x) => ((x = clamp(x)) * x * (3 - 2 * x));
/** Arrives, goes a little past, settles. */
export const back = (x, s = 1.4) => 1 + (s + 1) * (clamp(x) - 1) ** 3 + s * (clamp(x) - 1) ** 2;
/** A wobble that dies away, starting at 0. */
export const wobble = (t, speed = 22, fade = 6) => (t <= 0 ? 0 : Math.sin(t * speed) * Math.exp(-t * fade));
export const rand = (n) => {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

// ---- matrices, column by column ---------------------------------------------------------------
const multiply = (a, b) => {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
  return o;
};
const RAD = Math.PI / 180;
export class Place {
  constructor(m) { this.m = m; }
  by(m) { return new Place(multiply(this.m, m)); }
  t(x, y = 0, z = 0) { return this.by([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  s(x, y = x, z = x) { return this.by([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]); }
  rx(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return this.by([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  ry(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return this.by([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  rz(d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return this.by([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  /** Where a point of this place is in the world. */
  at(x = 0, y = 0, z = 0) { const m = this.m; return [0, 1, 2].map((i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12]); }
}
export const world = new Place([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const at = (x, y = 0, z = 0) => world.t(x, y, z);

// ---- WebGL ------------------------------------------------------------------------------------
const FLAT_V = `#version 300 es
in vec2 q; uniform mat4 m; uniform vec2 ext, mid; out vec2 p;
void main(){ p = q*ext + mid; gl_Position = m*vec4(p,0.,1.); }`;
const FLAT_F = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform int kind, ink; uniform vec2 half_; uniform float r, blur, line, sheen; uniform vec4 color, uvr, rect, c0, c1;
uniform sampler2D tex;
float hole(vec4 c){ if(c.w==0.) return 1.; float d=length(p-c.xy)-c.z, a=max(fwidth(d)*.7,1e-4); float k=1.-smoothstep(-a,a,d); return c.w>0.?k:1.-k; }
void main(){
  float cov; vec3 rgb=color.rgb;
  if(kind==2){ cov=texture(tex,(p-uvr.xy)/uvr.zw).a; }
  else {
    vec2 k=abs(p)-half_+r; float d=length(max(k,0.))+min(max(k.x,k.y),0.)-r;
    if(line>0.) d=abs(d+line*.5)-line*.5;
    float a=max(length(vec2(dFdx(d),dFdy(d)))*.7,blur); cov=1.-smoothstep(-a,a,d);
    if(kind==1) rgb*=texture(tex,(p-uvr.xy)/uvr.zw).rgb;
  }
  if(rect.z>rect.x){ vec2 e=fwidth(p)*.7; cov*=smoothstep(rect.x-e.x,rect.x+e.x,p.x)*smoothstep(rect.y-e.y,rect.y+e.y,p.y)*(1.-smoothstep(rect.z-e.x,rect.z+e.x,p.x))*(1.-smoothstep(rect.w-e.y,rect.w+e.y,p.y)); }
  cov*=hole(c0)*hole(c1)*color.a;
  if(cov<.002) discard;
  rgb*=1.+sheen*dot(p/half_,vec2(-.45,-.8));
  o = ink==1 ? vec4(mix(vec3(1.),rgb,cov),1.) : vec4(rgb*cov,cov);
}`;
const WALL_V = `#version 300 es
in vec3 v,n; uniform mat4 m, model; out vec3 nn; void main(){ nn=mat3(model)*n; gl_Position=m*vec4(v,1.); }`;
const WALL_F = `#version 300 es
precision highp float; in vec3 nn; out vec4 o; uniform vec4 color;
void main(){ vec3 n=normalize(nn); float l=.62+.5*max(0.,dot(n,normalize(vec3(-.5,-.75,.45))))+.55*pow(max(0.,dot(n,normalize(vec3(.8,-.2,.55)))),5.); o=vec4(color.rgb*l,1.); }`;
/** Hundreds of printed circles in one call. place: x, y, z, radius. turn: tilt, spin, which letter, how much of it. */
const CROWD_V = `#version 300 es
in vec2 q; in vec4 place, turn, tint; uniform mat4 eye; uniform float under; out vec2 p; flat out vec4 c; flat out float letter, much, soft;
void main(){
  float r=place.w; c=tint; letter=turn.z; much=turn.w; soft=0.;
  vec3 v;
  if(under>0.){ soft=min(.9,(5.+place.z*.3)/max(r,1.)); p=q*(1.+soft); v=vec3(place.xy+place.z*vec2(.3,.45)+p*r,.2); c.a*=.34/(1.+place.z/500.)*step(1.,place.z); }
  else { p=q*1.08; float a=turn.x, b=turn.y; vec2 k=mat2(cos(b),sin(b),-sin(b),cos(b))*p*r; v=vec3(k.x,k.y*cos(a),k.y*sin(a))+place.xyz; }
  gl_Position=eye*vec4(v,1.);
}`;
const CROWD_F = `#version 300 es
precision highp float; in vec2 p; flat in vec4 c; flat in float letter, much, soft; out vec4 o; uniform sampler2D tex; uniform vec3 ink;
void main(){
  float d=length(p)-1., a=max(fwidth(d)*.7,soft), k=(1.-smoothstep(-a,a,d))*c.a;
  vec3 rgb=mix(vec3(1.),c.rgb,k);
  float t=texture(tex,(vec2(mod(letter,4.),floor(letter/4.))+clamp(p,-1.,1.)*.5+.5)/vec2(4.,3.)).a*much*c.a;
  if(soft==0.) rgb*=mix(vec3(1.),ink,t);
  o=vec4(rgb,1.);
}`;
const FULL_V = `#version 300 es
in vec2 q; out vec2 uv; void main(){ uv=q*.5+.5; gl_Position=vec4(q,0.,1.); }`;
const COPY_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex; uniform float k; void main(){ o=vec4(texture(tex,uv).rgb*k,1.); }`;
const LAST_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex; uniform float seed, dark;
float h(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
void main(){ vec3 c=texture(tex,uv).rgb; vec2 e=(uv-.5)*vec2(1.,.8); c*=1.-dark*smoothstep(.12,.55,dot(e,e)*1.6);
  float g=h(gl_FragCoord.xy+seed*61.7)+h(gl_FragCoord.xy*1.7+seed*17.3)-1.; o=vec4(c+g*.009,1.); }`;

const ICONS = {
  phone: { fill: ["M6.6 3.5h2.6l1.5 4.6-2 1.4a12 12 0 0 0 5.8 5.8l1.4-2 4.6 1.5v2.6a2.1 2.1 0 0 1-2.3 2.1C10.6 18.9 5.1 13.4 4.5 5.8a2.1 2.1 0 0 1 2.1-2.3Z"] },
  mic: { fill: ["M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Z"], stroke: ["M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"] },
  stop: { fill: ["M8.5 7h7A1.5 1.5 0 0 1 17 8.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 15.5v-7A1.5 1.5 0 0 1 8.5 7Z"] },
};
const DISPLAY = '"Anek Latin","Anek Devanagari","Anek Tamil","Anek Telugu","Anek Kannada","Anek Bangla","Anek Gujarati","Anek Gurmukhi","Anek Malayalam","Anek Odia"';

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = (this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }));
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("No float buffers");
    this.sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    this.flat_ = this.program(FLAT_V, FLAT_F);
    this.wall = this.program(WALL_V, WALL_F);
    this.many = this.program(CROWD_V, CROWD_F);
    this.copy = this.program(FULL_V, COPY_F);
    this.last = this.program(FULL_V, LAST_F);
    this.quad = gl.createVertexArray();
    gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.texts = new Map(); this.images = new Map(); this.slabs = new Map(); this.colours = new Map();
    this.moment = { x: 0, y: 0, lx: 0, ly: 0 };
    this.blank = this.texture(new ImageData(1, 1));
  }

  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, v === WALL_V ? "v" : "q"); gl.bindAttribLocation(p, 1, "n");
    gl.linkProgram(p);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }

  size(width, height) {
    const gl = this.gl;
    this.canvas.width = width; this.canvas.height = height;
    const target = (format) => {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    };
    this.one = target(gl.RGBA8); this.sum = target(gl.RGBA16F);
    gl.viewport(0, 0, width, height);
  }

  async load(base) {
    const css = await (await fetch(`${base}fonts/fonts.css`)).text();
    const style = document.createElement("style");
    style.textContent = css.replaceAll("./", `${base}fonts/`);
    document.head.append(style);
    await Promise.all([...document.fonts].map((font) => font.load()));
    const names = ["home", "room-quiet", "room-dadi", "room-you", "room-full", "record", "recording", "making", "player-host", "player-real", "player-yours", "letter", "letter-read", "wish", "call"];
    await Promise.all(names.map(async (name) => {
      const picture = await createImageBitmap(await (await fetch(`${base}screens/${name}.webp`)).blob());
      this.images.set(name, this.texture(picture));
    }));
    this.voice = await (await fetch(`${base}voices.json`)).json();
  }

  texture(source) {
    const gl = this.gl, tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (this.sharp) gl.texParameterf(gl.TEXTURE_2D, this.sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return tex;
  }

  /** Draws one finished frame. paint(t) is called once for every moment inside the exposure. */
  frame(t, { samples = 16, shutter = 0.5 / 30, seed = 0 }, paint) {
    const gl = this.gl;
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sum.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    this.dark = 0.05;
    for (let i = 0; i < samples; i++) {
      const angle = halton(i + 1, 5) * 2 * Math.PI, far = Math.sqrt(halton(i + 1, 7));
      this.moment = { x: ((halton(i + 1, 2) - 0.5) * 2) / this.canvas.width, y: ((halton(i + 1, 3) - 0.5) * 2) / this.canvas.height, lx: Math.cos(angle) * far, ly: Math.sin(angle) * far };
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.one.fbo);
      gl.bindTexture(gl.TEXTURE_2D, this.blank); // Never the picture that is being drawn.
      paint(t + ((i + 0.5) / samples - 0.5) * shutter);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sum.fbo);
      gl.blendFunc(gl.ONE, gl.ONE);
      this.full(this.copy, this.one.tex, { k: 1 / samples });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    this.full(this.last, this.sum.tex, { seed: seed % 97, dark: this.dark });
  }

  full({ p, u }, tex, values) {
    const gl = this.gl;
    gl.useProgram(p); gl.bindVertexArray(this.quad); gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const key in values) gl.uniform1f(u[key], values[key]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ---- what scenes use --------------------------------------------------------------------------

  paper(colour) {
    const [r, g, b] = this.rgb(colour);
    this.gl.clearColor(r, g, b, 1); this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  /** Looks at x, y, z from dist away. aperture 0 is sharp everywhere, 20 is a macro lens. focus is a distance. */
  cam({ x = 0, y = 0, z = 0, dist = FAR, yaw = 0, pitch = 0, roll = 0, focus = dist, aperture = 0 } = {}) {
    const { x: jx, y: jy, lx, ly } = this.moment, ax = lx * aperture, ay = ly * aperture;
    const view = world.t(0, 0, -dist).rz(roll).rx(pitch).ry(yaw).t(-x, -y, -z).m;
    // Clip space: x and y grow with the focal length, w is the depth. The lens leans about the focus.
    const f = FAR / (W / 2), g = -FAR / (H / 2);
    const lens = [f, 0, 0, 0, 0, g, 0, 0, -(ax / focus) * f - jx, -(ay / focus) * g - jy, 0, -1, -ax * f, -ay * g, 0, 0];
    this.eye = multiply(lens, view);
  }
  /** Straight on, for things that belong to the frame and not to the space. */
  flatten() { this.cam(); }

  rgb(colour) {
    let c = this.colours.get(colour);
    if (!c) this.colours.set(colour, (c = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255)));
    return c;
  }

  /** Every flat thing ends here. */
  shape(place, o) {
    const gl = this.gl, { p, u } = this.flat_, [r, g, b] = this.rgb(o.color ?? WHITE), a = o.a ?? 1;
    if (a <= 0.002) return;
    gl.useProgram(p); gl.bindVertexArray(this.quad);
    gl.uniformMatrix4fv(u.m, false, multiply(this.eye, place.m));
    const blur = o.blur ?? 0, pad = blur + 3;
    gl.uniform2f(u.mid, o.mx ?? 0, o.my ?? 0);
    gl.uniform2f(u.ext, o.w / 2 + (o.kind === 2 ? 0 : pad), o.h / 2 + (o.kind === 2 ? 0 : pad));
    gl.uniform2f(u.half_, o.w / 2, o.h / 2);
    gl.uniform1i(u.kind, o.kind ?? 0); gl.uniform1i(u.ink, o.print === false ? 0 : 1);
    gl.uniform1f(u.r, Math.min(o.r ?? 0, o.w / 2, o.h / 2)); gl.uniform1f(u.blur, blur); gl.uniform1f(u.line, o.line ?? 0); gl.uniform1f(u.sheen, o.sheen ?? 0);
    gl.uniform4f(u.color, r, g, b, a);
    gl.uniform4fv(u.uvr, o.uvr ?? [0, 0, 1, 1]); gl.uniform4fv(u.rect, o.rect ?? [0, 0, 0, 0]);
    gl.uniform4fv(u.c0, o.clip?.[0] ?? [0, 0, 0, 0]); gl.uniform4fv(u.c1, o.clip?.[1] ?? [0, 0, 0, 0]);
    if (o.tex) gl.bindTexture(gl.TEXTURE_2D, o.tex);
    if (o.print === false) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  disc(place, radius, color, o = {}) { this.shape(place, { w: radius * 2, h: radius * 2, r: radius, color, ...o }); }
  ring(place, radius, line, color, o = {}) { this.shape(place, { w: radius * 2, h: radius * 2, r: radius, line, color, ...o }); }
  box(place, w, h, r, color, o = {}) { this.shape(place, { w, h, r, color, print: false, ...o }); }
  image(place, w, h, name, o = {}) { this.shape(place, { w, h, kind: 1, tex: this.images.get(name), uvr: [-w / 2, -h / 2, w, h], print: false, ...o }); }

  /** Coloured light through something of this shape, on the plane z = floor of the space "base". */
  shade(base, place, w, h, r, color, { floor = 0, a = 0.3, more = 0 } = {}) {
    const z = place.at()[2] - floor;
    if (z < 0.5) return;
    const lx = 0.32, ly = 0.5;
    const down = new Place([1, 0, 0, 0, 0, 1, 0, 0, lx, ly, 0, 0, -lx * floor, -ly * floor, floor + 0.3, 1]);
    const scale = Math.hypot(place.m[0], place.m[1], place.m[2]) || 1;
    const blur = Math.min((4 + z * 0.3 + more) / scale, Math.min(w, h) * 0.9);
    this.shape(new Place(multiply(base.m, multiply(down.m, place.m))), { w, h, r, color, blur, a: a / (1 + z / 900) });
  }
  /** A disc in the air above "base", with its light on it. */
  float(base, place, radius, color, o = {}) {
    this.shade(base, place, radius * 2, radius * 2, radius, color, { a: o.shadow ?? 0.34, floor: o.floor ?? 0 });
    this.disc(new Place(multiply(base.m, place.m)), radius, color, o);
  }

  /** The middle of the text, or its left or right edge, is at the place. "ink" centres what is seen, for one letter. */
  text(place, words, { size = 100, weight = 800, color = INK, align = "center", lh = 1.18, ink = false, deep = 0, side = null, blur = 0, print = true, track = -0.015, body = false, ...o } = {}) {
    const raster = Math.min(520, Math.max(48, Math.ceil((size * 1.5) / 40) * 40));
    const key = `${words}|${raster}|${weight}|${align}|${lh}|${ink}|${blur}|${track}|${body}`;
    let made = this.texts.get(key);
    if (!made) this.texts.set(key, (made = this.write(words, { raster, weight, align, lh, ink, blur, track, body })));
    const k = size / raster, own = place.s(k), scaled = o.rect && { rect: o.rect.map((v) => v / k) };
    const clip = o.clip && { clip: o.clip.map(([x, y, r, keep]) => [x / k, y / k, r / k, keep]) };
    const look = { w: made.w, h: made.h, mx: made.x + made.w / 2, my: made.y + made.h / 2, kind: 2, tex: made.tex, uvr: [made.x, made.y, made.w, made.h], print, ...o, ...scaled, ...clip };
    if (deep) {
      const n = Math.max(4, Math.min(16, Math.round(deep / 2.5)));
      for (let i = 0; i < n; i++) this.shape(own.t(0, 0, (-deep * (1 - i / n)) / k), { ...look, color: side ?? color, print: false });
      this.shape(own, { ...look, color, print: false });
    } else this.shape(own, { ...look, color });
    return made.wide * k;
  }
  write(words, { raster, weight, align, lh, ink, blur, track, body }) {
    const lines = words.split("\n"), canvas = document.createElement("canvas"), c = canvas.getContext("2d");
    const font = `${weight} ${raster}px ${body ? '"Mukta","Mukta Malar"' : DISPLAY}`, space = `${(track * raster).toFixed(1)}px`;
    c.font = font; c.letterSpacing = space;
    const sizes = lines.map((line) => c.measureText(line)), wide = Math.max(...sizes.map((s) => s.width)), pad = raster * 0.3 + blur * 3;
    canvas.width = Math.ceil(wide + pad * 2); canvas.height = Math.ceil(lines.length * lh * raster + raster * 0.5 + pad * 2);
    c.font = font; c.letterSpacing = space; c.fillStyle = "#fff"; c.textBaseline = "alphabetic";
    if (blur) c.filter = `blur(${blur}px)`;
    const top = pad + raster * 0.25;
    lines.forEach((line, i) => c.fillText(line, align === "left" ? pad : align === "right" ? canvas.width - pad - sizes[i].width : (canvas.width - sizes[i].width) / 2, top + i * lh * raster + raster * (lh / 2 + 0.33)));
    let y = -(top + (lines.length * lh * raster) / 2), x = align === "left" ? -pad : align === "right" ? pad - canvas.width : -canvas.width / 2;
    if (ink) { const s = sizes[0]; y = -(top + raster * (lh / 2 + 0.33) + (s.actualBoundingBoxDescent - s.actualBoundingBoxAscent) / 2); x = -((canvas.width - s.width) / 2 + (s.actualBoundingBoxRight - s.actualBoundingBoxLeft) / 2); }
    return { tex: this.texture(canvas), w: canvas.width, h: canvas.height, x, y, wide };
  }

  /** One closed shape from an SVG path, in the units of its own drawing. round is the width of a line around it. */
  path(place, key, d, [x, y, w, h], round, color, o = {}) {
    let tex = this.texts.get(`path ${key}`);
    if (!tex) {
      const canvas = document.createElement("canvas"), c = canvas.getContext("2d"), k = 4;
      canvas.width = w * k; canvas.height = h * k;
      c.scale(k, k); c.translate(-x, -y); c.fillStyle = c.strokeStyle = "#fff"; c.lineWidth = round; c.lineJoin = c.lineCap = "round";
      c.fill(new Path2D(d)); if (round) c.stroke(new Path2D(d));
      this.texts.set(`path ${key}`, (tex = this.texture(canvas)));
    }
    this.shape(place, { w, h, mx: x + w / 2, my: y + h / 2, kind: 2, tex, uvr: [x, y, w, h], color, print: false, ...o });
  }
  /** Draws many circles at once from a list of twelve numbers each: place, turn and tint. */
  crowd(numbers, letters) {
    const gl = this.gl, { p, u } = this.many;
    if (!this.crowded) {
      const canvas = document.createElement("canvas"); canvas.width = 1024; canvas.height = 768;
      const c = canvas.getContext("2d"); c.font = `700 125px ${DISPLAY}`; c.fillStyle = "#fff";
      letters.forEach((one, i) => { const s = c.measureText(one); c.fillText(one, (i % 4) * 256 + 128 - (s.actualBoundingBoxRight - s.actualBoundingBoxLeft) / 2, Math.floor(i / 4) * 256 + 128 + (s.actualBoundingBoxAscent - s.actualBoundingBoxDescent) / 2); });
      const vao = gl.createVertexArray(), buffer = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      ["place", "turn", "tint"].forEach((name, i) => { const spot = gl.getAttribLocation(p, name); gl.enableVertexAttribArray(spot); gl.vertexAttribPointer(spot, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(spot, 1); });
      this.crowded = { vao, buffer, tex: this.texture(canvas) };
    }
    gl.useProgram(p); gl.bindVertexArray(this.crowded.vao); gl.bindTexture(gl.TEXTURE_2D, this.crowded.tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.crowded.buffer); gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(u.eye, false, this.eye); gl.uniform3fv(u.ink, this.rgb(INK));
    gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    for (const under of [1, 0]) { gl.uniform1f(u.under, under); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, numbers.length / 12); }
  }
  /** Points inside the drawn letters, in rows like a honeycomb. A point counts when most of its circle is on the letter. */
  points(words, size, step, r) {
    const canvas = document.createElement("canvas"), c = canvas.getContext("2d", { willReadFrequently: true });
    c.font = `800 ${size}px ${DISPLAY}`;
    const s = c.measureText(words), w = Math.ceil(s.actualBoundingBoxLeft + s.actualBoundingBoxRight), h = Math.ceil(s.actualBoundingBoxAscent + s.actualBoundingBoxDescent), list = [];
    canvas.width = w; canvas.height = h;
    c.font = `800 ${size}px ${DISPLAY}`; c.fillText(words, s.actualBoundingBoxLeft, s.actualBoundingBoxAscent);
    const { data } = c.getImageData(0, 0, w, h), on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(Math.round(y) * w + Math.round(x)) * 4 + 3] > 127;
    for (let row = 0; row * step * 0.866 < h; row++) for (let x = r * 0.7 + (row % 2) * step * 0.5; x < w; x += step) {
      const y = r * 0.7 + row * step * 0.866;
      let inside = 0;
      for (let i = 0; i < 8; i++) inside += on(x + Math.cos(i * 0.785) * r * 0.62, y + Math.sin(i * 0.785) * r * 0.62);
      if (on(x, y) && inside >= 7) list.push([x - w / 2, y - h / 2]);
    }
    return list;
  }

  /** How wide these words will be. */
  wide(words, { size = 100, weight = 800, track = -0.015 } = {}) {
    const c = (this.ruler ??= document.createElement("canvas").getContext("2d"));
    c.font = `${weight} 200px ${DISPLAY}`; c.letterSpacing = `${track * 200}px`;
    return (Math.max(...words.split("\n").map((line) => c.measureText(line).width)) * size) / 200;
  }
  /** How loud a line is at a moment of the film, 0 to 1. */
  level(key, moment) {
    const { at: begin, step, level } = this.voice[key], i = (moment - begin) / step;
    if (i < 0 || i >= level.length - 1) return 0;
    return lerp(level[Math.floor(i)], level[Math.floor(i) + 1], i % 1);
  }

  icon(place, name, size, color, o = {}) {
    const key = `icon ${name}`;
    let tex = this.texts.get(key);
    if (!tex) {
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = 512;
      const c = canvas.getContext("2d"); c.scale(512 / 24, 512 / 24); c.fillStyle = c.strokeStyle = "#fff"; c.lineWidth = 2.2; c.lineCap = c.lineJoin = "round";
      for (const d of ICONS[name].fill ?? []) { c.fill(new Path2D(d)); c.stroke(new Path2D(d)); }
      for (const d of ICONS[name].stroke ?? []) c.stroke(new Path2D(d));
      this.texts.set(key, (tex = this.texture(canvas)));
    }
    this.shape(place, { w: size, h: size, kind: 2, tex, uvr: [-size / 2, -size / 2, size, size], color, ...o });
  }

  /** A solid with round corners. Its front is at z = 0 and its body lies behind. */
  slab(place, w, h, r, depth, color) {
    const gl = this.gl, key = `${w}|${h}|${r}|${depth}`;
    let made = this.slabs.get(key);
    if (!made) {
      const v = [], corner = 14, edge = [];
      for (const [cx, cy, from] of [[w / 2 - r, h / 2 - r, 0], [r - w / 2, h / 2 - r, 90], [r - w / 2, r - h / 2, 180], [w / 2 - r, r - h / 2, 270]])
        for (let i = 0; i <= corner; i++) { const a = (from + (i / corner) * 90) * RAD; edge.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
      // A straight side with a bevel at the front, so that the edge catches the light.
      const rows = [[-depth, 0, -0.3], [-depth * 0.86, 1, 0], [-depth * 0.16, 1, 0], [0, 0, 0.95]];
      for (let row = 0; row < 3; row++) for (let i = 0; i <= edge.length; i++) {
        const [x, y, nx, ny] = edge[i % edge.length];
        for (const [z, grow, nz] of [rows[row], rows[row + 1]]) v.push(x + nx * grow * 5 - nx * 5, y + ny * grow * 5 - ny * 5, z, nx, ny, nz);
      }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      for (const [i, offset] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, offset); }
      this.slabs.set(key, (made = { vao, count: (edge.length + 1) * 2 }));
    }
    const { p, u } = this.wall;
    gl.useProgram(p); gl.bindVertexArray(made.vao);
    gl.uniformMatrix4fv(u.m, false, multiply(this.eye, place.m)); gl.uniformMatrix4fv(u.model, false, place.m); gl.uniform4f(u.color, ...this.rgb(color), 1);
    gl.blendFunc(gl.ONE, gl.ZERO); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
    for (let row = 0; row < 3; row++) gl.drawArrays(gl.TRIANGLE_STRIP, row * made.count, made.count);
    gl.disable(gl.CULL_FACE);
    this.box(place, w - 10, h - 10, r - 5, color);
  }
}
