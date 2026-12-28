/* The cassette as a lit 3D model, used only while it moves. Its faces are the same drawing as the still tape,
   so the two match when they swap. One world unit is one CSS pixel, and the tape's resting front face is at z = 0. */
const Tape3D = (() => {
  const K = 304 / 344, FAR = 1500, HALF = 15, W = 390, H = 500;
  let T, gl, scene, cam, tape, shade, faces, reelMat, streaks, pins, glints, canvas, ok = null;
  const cache = {};
  const svgImage = async (inner) => { const i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 0 344 220" width="1376" height="880">${DEFS.replace(/^<svg[^>]*>|<\/svg>$/g, "")}${inner}</svg>`); await i.decode(); return i; };
  const texture = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = gl.capabilities.getMaxAnisotropy(); t.repeat.set(1 / 344, 1 / 220); t.offset.set(.5, .5); return t; };
  const blank = () => Object.assign(document.createElement("canvas"), { width: 1376, height: 880 });
  /** The printed face. An SVG picture cannot use the page's fonts, so the words are written on afterwards. */
  async function face(label) {
    const id = JSON.stringify(label); if (cache[id]) return cache[id];
    const box = document.createElement("div"); box.innerHTML = shell(label); const words = [...box.querySelectorAll("text")];
    const list = words.map((w) => ({ w, hand: !!w.closest(".hand") })); words.forEach((w) => w.remove());
    const c = blank(), g = c.getContext("2d"); g.drawImage(await svgImage(box.firstChild.innerHTML), 0, 0); g.scale(4, 4); g.translate(1, 0);
    for (const { w, hand } of list) {
      const at = (n, d) => w.getAttribute(n) || d, x = +at("x"), y = +at("y"); g.save();
      const turn = at("transform", "").match(/rotate\((\S+) (\S+) (\S+)\)/); if (turn) { g.translate(+turn[2], +turn[3]); g.rotate(turn[1] * Math.PI / 180); g.translate(-turn[2], -turn[3]); }
      g.font = hand ? "700 18px Kalam" : `${at("font-weight", 600)} ${at("font-size")}px "Google Sans"`; g.fillStyle = hand ? "#2438B8" : at("fill"); g.textAlign = { middle: "center", end: "right" }[at("text-anchor")] || "left"; g.fillText(w.textContent, x, y); g.restore();
    }
    return (cache[id] = texture(c));
  }
  async function reels(el) {
    const win = el.querySelector(".win").cloneNode(true), hubs = [...win.querySelectorAll("[data-hub]")].map((h) => `<g transform="${h.getAttribute("transform")}">${h.querySelector(".spindle").outerHTML}</g>`).join(""); win.querySelectorAll(".spindle").forEach((s) => s.remove());
    const pin = blank(); pin.getContext("2d").drawImage(await svgImage(hubs), 0, 0); pins.map?.dispose(); pins.map = texture(pin); pins.needsUpdate = true;
    const c = blank(); c.getContext("2d").drawImage(await svgImage(`<rect x="70" y="80" width="202" height="70" fill="url(#bk)"/>${win.innerHTML}`), 0, 0); return texture(c);
  }
  const X = (x) => x - 171, Y = (y) => 110 - y;
  const round = (x, y, w, h, r, P = T.Shape) => { const s = new P(), l = X(x), t = Y(y), R = l + w, b = t - h; s.moveTo(l + r, t); s.lineTo(R - r, t); s.absarc(R - r, t - r, r, Math.PI / 2, 0, true); s.lineTo(R, b + r); s.absarc(R - r, b + r, r, 0, -Math.PI / 2, true); s.lineTo(l + r, b); s.absarc(l + r, b + r, r, -Math.PI / 2, -Math.PI, true); s.lineTo(l, t - r); s.absarc(l + r, t - r, r, Math.PI, Math.PI / 2, true); return s; };
  const slab = (shape, z0, z1, bevel, mats) => { const m = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: z1 - z0 - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 14 }), mats); m.position.z = z0 + bevel; return m; };

  function build() {
    T = window.THREE; canvas = document.createElement("canvas"); canvas.className = "gl"; canvas.setAttribute("aria-hidden", "true");
    gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); gl.setClearAlpha(0);
    scene = new T.Scene(); cam = new T.PerspectiveCamera(2 * Math.atan(1000 / FAR) * 180 / Math.PI, 1, 100, 4000); cam.position.z = FAR;
    /* A small photo studio to reflect: one big soft light above, a strip each side, and darkness behind the camera. */
    const room = new T.Scene(); room.background = new T.Color("#2a1c26");
    const lamp = (x, y, z, w, h, v, c = "#ffffff") => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    lamp(0, 9, 3, 12, 5, 7); lamp(-9, 2, 4, 2.2, 9, 6); lamp(9, 1, 3, 1.6, 9, 4.5, "#ffd3e2"); lamp(0, -9, 3, 10, 3, 1, "#ff9dbd"); lamp(4, 5, 8, 2.5, 2.5, 2);
    scene.environment = new T.PMREMGenerator(gl).fromScene(room, .025).texture;
    const sun = new T.DirectionalLight("#fff", 1.1); sun.position.set(-500, 900, 700); scene.add(sun);
    const plastic = new T.MeshPhysicalMaterial({ color: "#332e3e", side: T.DoubleSide, roughness: .4, envMapIntensity: .75 }), black = new T.MeshStandardMaterial({ color: "#07060a", roughness: .9 }), brown = new T.MeshStandardMaterial({ color: "#5e3928", roughness: .35 });
    reelMat = new T.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", roughness: .6 });
/* A mirror-like pane would flash white for one frame, so the glint is a soft band that slides across instead. */
    const layer = (more) => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...more }), band = blank(), bg = band.getContext("2d"), fade = bg.createLinearGradient(520, 0, 856, 120);
    [[0, 0], [.35, .55], [.5, .8], [.65, .55], [1, 0]].forEach(([at, v]) => fade.addColorStop(at, `rgba(255,255,255,${v})`)); bg.fillStyle = fade; bg.fillRect(0, 0, 1376, 880);
    pins = layer(); glints = [];
    streaks = layer(); tape = new T.Group(); tape.scale.setScalar(K); tape.rotation.order = "XYZ"; faces = [];
    for (const back of [0, 1]) {
      const print = new T.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", roughness: .72, envMapIntensity: .7 }), half = new T.Group(); faces.push(print);
      const body = round(1.2, 1.2, 339.6, 216.6, 14.8); body.holes.push(round(86.8, 89.8, 168.4, 48.4, 9.2, T.Path));
      const frame = round(79, 82, 184, 64, 13); frame.holes.push(round(87, 90, 168, 48, 9, T.Path));
      const nose = new T.Shape(); [[77, 210], [87.5, 169], [254.5, 169], [265, 210]].forEach(([x, y], i) => nose[i ? "lineTo" : "moveTo"](X(x), Y(y)));
      half.add(slab(body, 0, HALF, 1.2, [print, plastic]), slab(frame, HALF - 1, HALF + 2, 1, [print, plastic]), slab(nose, HALF - 1, HALF + 5, 1, [print, plastic]));
      const g = new T.PlaneGeometry(172, 52), uv = g.attributes.uv, ps = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i), ps.getY(i) + Y(114)); g.translate(0, Y(114), 0);
      const inside = new T.Mesh(g, reelMat); inside.position.z = HALF - 8; const glint = layer({ map: texture(band), blending: T.AdditiveBlending, opacity: .3 }); glints.push(glint);
      half.add(inside, ...[[pins, -7.9], [glint, .4], [streaks, .8]].map(([m, z], i) => { const p = new T.Mesh(g, m); p.position.z = HALF + z; p.renderOrder = i + 1; return p; }));
      half.rotation.y = back * Math.PI; tape.add(half);
    }
    const block = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); tape.add(b); };
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) block(1.6, 2.2, 21, s * 171, Y(72 + i * 5.4), 0, plastic);
    for (const [x, w] of [[0, 46], [-62, 26], [62, 26], [-106, 16], [106, 16]]) { block(w, 1, 15, x, Y(218.8), 0, black); block(w - 2, 1.4, 6, x, Y(218.8), 0, brown); }
    const c = Object.assign(document.createElement("canvas"), { width: 256, height: 176 }), g = c.getContext("2d"); g.filter = "blur(16px)"; g.fillStyle = "#000"; g.fillRect(40, 40, 176, 96);
    shade = new T.Mesh(new T.PlaneGeometry(304 * 1.7, 194 * 2.15), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); shade.position.z = -260; shade.renderOrder = -1;
    scene.add(shade, tape);
  }
  async function ready() {
    if (ok !== null) return ok;
    try { if (!window.THREE) return (ok = false); build(); await Promise.all([document.fonts.load("700 18px Kalam"), document.fonts.load('600 10px "Google Sans"')]); const c = blank(); c.getContext("2d").drawImage(await svgImage(GLASS.replace(/^<svg[^>]*>|<\/svg>$/g, "")), 0, 0); streaks.map = texture(c); ok = true; } catch { ok = false; }
    return ok;
  }
  return {
    ready, canvas: () => canvas,
    /** Get a tape ready to move. el is the still tape it stands in for. */
    async dress(el, front, back) {
      if (!(await ready())) return false;
      const [a, b, r] = await Promise.all([face(front), face(back), reels(el)]);
      faces[0].emissiveMap = a; faces[1].emissiveMap = b; reelMat.emissiveMap?.dispose(); reelMat.emissiveMap = r; [...faces, reelMat].forEach((m) => { m.needsUpdate = true; }); return true;
    },
    /** The lowest point of the tape on the phone screen, in pixels from its top. */
    low() { tape.updateMatrixWorld(); let m = -1e9; for (const x of [-171, 171]) for (const y of [-109, 109]) for (const z of [-20, 20]) m = Math.max(m, (1 - new T.Vector3(x, y, z).applyMatrix4(tape.matrixWorld).project(cam).y) / 2 * H); return m; },
    /** cx, cy: the middle of the resting tape inside the phone. */
    aim(cx, cy, zoom) { gl.setPixelRatio(Math.min(devicePixelRatio * Math.max(zoom, .6), 2.5)); gl.setSize(W, H, false); cam.setViewOffset(2000, 2000, 1000 - cx, 1000 - cy, W, H); },
    set({ x = 0, y = 0, s = 1, rx = 0, ry = 0, rz = 0, lift = 0, pin = 1 - lift * 7 }) {
      const r = Math.PI / 180, cos = Math.cos(ry * r) * Math.cos(rx * r);
      tape.position.set(x, -y, -HALF * K * s); tape.scale.setScalar(K * s); tape.rotation.set(-rx * r, ry * r, -rz * r);
      const dim = (c) => .5 + .5 * Math.max(0, c) ** .7; faces[0].emissiveIntensity = dim(cos); faces[1].emissiveIntensity = dim(-cos); reelMat.emissiveIntensity = dim(Math.abs(cos));
      /* No haze when it faces you, so it matches the still drawing at the swap. */
      const haze = Math.min(1, Math.abs(Math.sin(ry * r)) * 1.6 + lift * .15); [...faces, reelMat].forEach((m) => { m.specularIntensity = haze; });
      /* The player's pins stay behind as the tape lifts off them. */
      pins.opacity = Math.max(0, pin); pins.visible = pins.opacity > 0;
      glints.forEach((g, i) => { const a = ry - 180 * i; g.map.offset.x = .5 - (a < 0 ? -1 : 1) * (Math.abs(a) - 40) * 5 / 344; g.visible = Math.abs(a) < 90; });
      shade.position.x = (x + 10 * lift) * 1.17; shade.position.y = (-y - 8 - 20 * lift) * 1.17; shade.scale.set(s * (.16 + .84 * Math.abs(Math.cos(ry * r))), s, 1); shade.rotation.z = -rz * r; shade.material.opacity = .5 * lift;
      gl.render(scene, cam);
    },
  };
})();
