/* Dadi's half of the film. Every shot sets the whole stage again (stage) and the whole body again (D), so any frame can be drawn alone. */
export default (C) => {
  const { K, THREE, V, M, G, clamp, mix, sm, out, spring, wob, E, PI, SIT, plan, mouth, reach, handAt, view, mv, calm, spin, screen, PH, DARK, clips } = C;
  const HOME = V(-0.55, 0.585, -0.02), TOP = 0.617, dbg = location.search.includes('dbg');

  /* ------------------------------------------------ timing */
  /** Key poses: key(t, [time, value], ...). A third item 'b' lands with a little overshoot, 'o' lands softly from a fast start. */
  const key = (t, ...f) => {
    if (t <= f[0][0]) return f[0][1];
    for (let i = 1; i < f.length; i++) if (t < f[i][0]) {
      const [a, u] = f[i - 1], [b, v, e] = f[i], x = clamp((t - a) / (b - a)), k = e === 'b' ? E(x) + 6 * x * x * (1 - x) ** 2 : e === 'o' ? 1 - (1 - x) ** 3 : E(x);
      return Array.isArray(u) ? mv(k, u, v) : mix(u, v, k);
    }
    return f.at(-1)[1];
  };
  const pulse = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d));

  /* ------------------------------------------------ things this half adds to the house, once */
  const HAND = { rest: [0.35, 0.3, 0.36, 0.42, 0.48], open: [0, 0.06, 0.03, 0.06, 0.1], point: [0.9, 0.02, 1, 1, 1], fist: [0.8, 0.95, 1, 1, 1], grip: [0.35, 0.62, 0.62, 0.62, 0.62], cup: [0.1, 0.16, 0.16, 0.18, 0.22], hold: [0.25, 0.4, 0.42, 0.46, 0.5] };
  function hand(side) {
    const g = new THREE.Group(), skin = K.Ms('#d29a6c'), q = side === 'R' ? 1 : -1, F = [];
    const bone = (r, l) => { const c = new THREE.CapsuleGeometry(r * 1.08, l, 6, 16); c.translate(0, l / 2, 0); const m = new THREE.Mesh(c, skin); m.castShadow = m.receiveShadow = true; return m; };
    for (let i = 0; i < 5; i++) {
      const th = i === 0, L = [0.02, 0.024, 0.028, 0.026, 0.019][i], a = new THREE.Group(), b = new THREE.Group(); a.add(bone(th ? 0.0112 : 0.0098, L)); b.position.y = L; b.add(bone(th ? 0.0098 : 0.0086, L * 0.86)); a.add(b);
      if (th) { a.position.set(q * 0.024, -0.008, 0.008); a.rotation.z = -q * 0.85; } else { a.position.set(q * (2.5 - i) * 0.0172, 0.029 - Math.abs(i - 2.2) * 0.003, 0); a.rotation.z = -q * (2.5 - i) * 0.085; }
      g.add(a); F.push([a, b]);
    }
    { const w = new THREE.Mesh(new THREE.SphereGeometry(0.0312, 28, 20), skin); w.position.y = -0.024; w.castShadow = w.receiveShadow = true; g.add(w); } return { g, F };
  }
  const page = (draw) => new THREE.MeshBasicMaterial({ map: K.canvasTex(330, 710, draw), color: new THREE.Color(0.72, 0.72, 0.72) });
  function dress(o) {
    const day = o.cup2.visible, A = o.A = { L: hand('L'), R: hand('R') }; o.dadi.g.add(A.L.g, A.R.g);
    /* iron bars in the window */
    const w = new THREE.Group(), iron = M('#5b3a26'); for (let i = 0; i < 6; i++) w.add(K.box(0.024, 0.96, 0.024, iron, -2.55 - 0.42 + i * 0.168, 1.62, -1.1)); w.add(K.box(1.1, 0.03, 0.03, iron, -2.55, 1.62, -1.1)); o.s.add(w);
    if (day) { /* by day: a curtain behind the bars, and a dial that does not shine like a lamp */ for (let i = 0; i < 11; i++) w.add(K.box(0.104, 0.95, 0.012, i % 2 ? '#c98a5e' : '#d79c6d', -3.05 + i * 0.1, 1.62, -1.124 + (i % 2) * 0.006, { r: [0, i % 2 ? 0.3 : -0.3, 0] })); }
    o.phone.g.traverse((m) => { if (m.isMesh && (m.material === M('#f4ead8') || m.material === K.Ms('#f4ead8'))) m.material = K.Ms('#c9bda6'); });
    A.lids = [-1, 1].map((q) => { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.0182, 36, 18, 0, PI * 2, 0, PI / 2), K.Ms('#c98f62', { side: THREE.DoubleSide })); p.add(m); o.dadi.head.add(p); return p; });
    A.fill = C.S.lamp('#ffe0c4', 0, 0, 1.3, 2, 4.5); A.glow = C.S.lamp('#ff9ec2', 0, 0, 1, 0, 1.4); o.s.add(A.fill, A.glow);
    /* the sari lies over her left shoulder */
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.083, 48, 28, 0, PI * 2, 0, PI * 0.52), K.Ms('#ffc23d', { roughness: 0.62, side: THREE.DoubleSide })), hem = new THREE.Mesh(new THREE.CylinderGeometry(0.0835, 0.085, 0.016, 48, 1, true), K.Ms('#c2185b', { side: THREE.DoubleSide })); hem.position.y = -0.008; const sh = K.group(cap, hem); sh.position.set(0.158, 0.392, -0.004); sh.rotation.z = -0.22; sh.scale.set(1.05, 1, 1.12); cap.castShadow = hem.castShadow = true; o.dadi.body.add(sh);
    /* the screens of her phone */
    const face = (g, dark) => { const k = g.createLinearGradient(0, 0, 0, 710); k.addColorStop(0, '#ffd3e2'); k.addColorStop(1, '#ff8fb4'); g.fillStyle = k; g.fillRect(0, 0, 330, 710); };
    A.scr = {
      off: new THREE.MeshStandardMaterial({ color: '#17101a', roughness: 0.18, metalness: 0.2 }),
      shop: page((g) => { g.fillStyle = '#fff6ee'; g.fillRect(0, 0, 330, 710); g.fillStyle = '#c2185b'; g.beginPath(); g.roundRect(105, 130, 120, 120, 30); g.fill(); g.fillStyle = '#fff'; g.font = '700 74px "Google Sans"'; g.textAlign = 'center'; g.fillText('?', 165, 217); g.fillStyle = '#2a1723'; g.font = '700 42px "Google Sans"'; g.fillText('Install app?', 165, 330); g.fillStyle = '#c2185b'; g.beginPath(); g.roundRect(40, 400, 250, 92, 46); g.fill(); g.fillStyle = '#fff'; g.font = '700 40px "Google Sans"'; g.fillText('Install', 165, 460); g.fillStyle = '#e8d9d4'; g.fillRect(70, 540, 190, 14); g.fillRect(100, 572, 130, 14); }),
      msg: page((g) => { face(g); g.fillStyle = '#2a1723'; g.textAlign = 'center'; g.font = '700 84px "Google Sans"'; g.fillText('9:41', 165, 170); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(18, 250, 294, 190, 34); g.fill(); g.fillStyle = '#c2185b'; g.beginPath(); g.arc(66, 304, 27, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 32px "Google Sans"'; g.fillText('M', 66, 316); g.textAlign = 'left'; g.fillStyle = '#2a1723'; g.font = '700 36px "Google Sans"'; g.fillText('Meera', 108, 316); g.font = '500 29px "Google Sans"'; g.fillText('Dadi, a question', 40, 376); g.fillText('for you!', 40, 412); }),
      talk: page((g) => { g.fillStyle = '#fff1f6'; g.fillRect(0, 0, 330, 710); g.fillStyle = '#ff5c9a'; g.beginPath(); g.arc(165, 430, 118, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(143, 366, 44, 84, 22); g.fill(); g.fillRect(160, 470, 10, 26); g.fillStyle = '#2a1723'; g.fillRect(50, 130, 230, 20); g.fillRect(80, 168, 170, 20); }) };
    /* the message that arrives: the same paper plane that left Meera's phone in shot 4, with its tail of sound */
    const tri = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide, flatShading: true, emissive: c, emissiveIntensity: 0.22 })); }, n = [0, 0, 0.62], l = [-0.36, 0.05, -0.38], rt = [0.36, 0.05, -0.38], a = [-0.045, 0.045, -0.38], b = [0.045, 0.045, -0.38], k = [0, -0.17, -0.36];
    A.plane = K.group(tri([n, l, a, n, b, rt], '#fff7fb'), tri([n, a, k, n, k, b], '#ff5c9a')); A.trail = [...Array(26)].map((_, i) => { const m = new THREE.Mesh(new K.RoundedBoxGeometry(0.0105, 1, 0.0105, 2, 0.005), G(K.WAVES[Math.floor(i / 3) % 3], 1.25)); o.s.add(m); return m; }); A.pop = K.halo('#ff9ec2', 0.6, 0); o.s.add(A.plane, A.pop);
    return A;
  }

  /** Puts every movable thing back in its place. mob: false (away), or [x, z, turn] on the table. */
  function stage(o, { mob = [-0.06, 0.44, -2.1], scr = 'off', tea2 = false, cup = [0.2, 0.55], fill = 0, at = [0.3, 1.25, 1.6] } = {}) {
    const A = o.A ?? dress(o); o.kettle.visible = o.pour.visible = false; o.dadi.g.visible = true; o.dadi.g.position.copy(HOME); o.dadi.g.rotation.set(0, 0.32, 0);
    o.phone.g.position.set(0.05, TOP, 0.2); o.phone.g.rotation.set(0, 0.12, 0); const r = o.phone.receiver; if (r.parent !== o.phone.g) o.phone.g.add(r); r.position.set(0, 0.115, -0.012); r.rotation.set(0, 0, 0);
    if (o.cup.parent !== o.s) o.s.add(o.cup); o.cup.position.set(cup[0], TOP + 0.003, cup[1]); o.cup.rotation.set(0, -0.6, 0); o.steam.position.set(cup[0], TOP + 0.013, cup[1]); o.steam.visible = true; o.cup2.visible = o.steam2.visible = tea2; o.cup2.position.set(0.42, TOP + 0.003, 0.5); o.steam2.position.set(0.42, TOP + 0.013, 0.5);
    const m = o.mobile; if (m.g.parent !== o.s) o.s.add(m.g); m.g.visible = !!mob; if (mob) { m.g.position.set(mob[0], TOP + 0.0055, mob[1]); m.g.rotation.set(-PI / 2, 0, mob[2], 'XYZ'); } m.screen.material = A.scr[scr];
    A.fill.intensity = fill; A.fill.position.set(...at); A.glow.intensity = 0; A.plane.visible = A.pop.visible = false; A.trail.forEach((q) => { q.visible = false; }); if (A.rib) A.rib.m.visible = A.rib.sp.visible = false; spin(o, 0, 0); return A;
  }

  /** Dadi's whole pose. Beside the rig's own values: gx gy (look), wide (eyes), lids (0 open, 0.6 not impressed), blinks (seconds), bl br (her left and right eyebrow), smirk, and L / R = [fingers, where they point, where the palm looks]. */
  function D(o, p, t) {
    o.dadi.hands.L.g.visible = o.dadi.hands.R.g.visible = false; const d = o.dadi, A = o.A, { gx = 0, gy = 0, wide = 1, bl = 0, br = 0, smirk = 0, lids = 0, blinks = [], L, R, up = 0, ...q } = p, sh = Math.max(0, ...blinks.map((b) => 1 - Math.abs(t - b) / 0.085)); d.g.position.y = HOME.y + up;
    d.pose({ ...calm, ...SIT, hl: [0.12, 0.115, 0.27], hr: [-0.12, 0.115, 0.27], mouth: 'smile', ...q }, t); const h = d.head.children, RR = 0.155;
    for (const [i, s] of [[4, -1], [8, 1]]) { const x = s * 0.055 + gx * 0.017, y = 0.022 + gy * 0.014, z = 0.158 * 0.905 + Math.sqrt(RR * RR - x * x) - Math.sqrt(RR * RR - 0.055 * 0.055); h[i].position.set(x, y, z); h[i].scale.x = 0.95 * wide; h[i].scale.y = 1.2 * wide * mix(1, 0.1, Math.min(1, sh * 1.6)); h[i + 1].position.set(x + 0.006, y + (lids > 0.35 ? 0.001 : 0.008), z + 0.0095); h[i + 1].visible = h[i].visible && sh < 0.35; const ld = A.lids[s < 0 ? 0 : 1]; ld.visible = h[i].visible && lids > 0.02 && sh < 0.5; ld.position.set(s * 0.055, 0.022, 0.131); ld.scale.set(1.58 * wide, 1.86 * wide, 1.24); ld.children[0].rotation.x = mix(-1.1, 0.55, lids); const b = s < 0 ? br : bl; h[i + 3].position.y += b * 0.017; h[i + 3].rotation.z += -s * b * 0.16; }
    h[12].rotation.z += smirk * 0.3; h[12].position.x = smirk * 0.008; h[14].position.x = h[15].position.x = smirk * 0.007; h[14].rotation.z = h[15].rotation.z = smirk * 0.16;
    for (const [s, e] of [['L', L], ['R', R]]) {
      const [c, dir, pal] = e ?? [HAND.rest, [s === 'L' ? -0.35 : 0.35, -0.12, 1], [0, -1, -0.1]], y = V(...dir).normalize(), z = V(...pal); z.addScaledVector(y, -z.dot(y)).normalize(); const x = y.clone().cross(z), m = new THREE.Matrix4().makeBasis(x, y, z), hd = d.parts['ha' + s], g = A[s].g; g.quaternion.setFromRotationMatrix(m); g.position.copy(hd.position); hd.quaternion.copy(g.quaternion); hd.scale.set(0.92, 1.0, 0.62);
      A[s].F.forEach(([a, b], i) => { a.rotation.x = c[i] * (i ? 1.45 : 0.5); b.rotation.x = c[i] * (i ? 1.75 : 1.1); if (!i) a.rotation.y = (s === 'R' ? -1 : 1) * c[i] * 1.1; });
    }
    if (dbg) for (const s of ['L', 'R']) { const w = V(...d.S['h' + s.toLowerCase()]), sh = V((s === 'L' ? 1 : -1) * 0.178, 0.395, 0).applyMatrix4(d.body.matrix), n = w.distanceTo(sh); if (n > 0.527) console.log('reach', t.toFixed(2), s, n.toFixed(3)); }
  }
  /** Her phone in a hand: the back of the phone lies on the palm. */
  const hold = (o, s, along = 0.045, off = 0.02, roll = 0) => { const m = o.mobile.g, g = o.A[s].g; if (m.parent !== o.dadi.g) o.dadi.g.add(m); m.visible = true; m.position.copy(g.position).add(V(0, along, off).applyQuaternion(g.quaternion)); m.quaternion.copy(g.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), roll)); };
  const L0 = [HAND.rest, [-0.35, -0.12, 1], [0, -1, -0.1]], R0 = [HAND.rest, [0.35, -0.12, 1], [0, -1, -0.1]];
  const hk = (t, ...f) => [0, 1, 2].map((i) => key(t, ...f.map(([a, v, e]) => [a, v[i], e])));
  const say = (id, t) => { const e = mouth(id, t, plan.voices[id]); return e < 0.12 ? 0 : 0.12 + e * 0.78; };
  const giggle = (t, a, b, f = 9.5) => pulse(t, a, a + 0.15, b - 0.15, b) * (0.45 + 0.55 * Math.abs(Math.sin((t - a) * f)));


  /* world points and directions, in Dadi's own space */
  const dl = (x, y, z) => { const c = Math.cos(0.32), n = Math.sin(0.32); return [x * c - z * n, y, x * n + z * c]; };
  const tip = (o, p, dir, len = 0.105) => { const w = o.dadi.g.position, q = dl(p[0] - w.x, p[1] - w.y, p[2] - w.z), n = Math.hypot(...dir); return q.map((v, i) => v - dir[i] / n * len); };
  /** The receiver at her left ear, with the hand that follows her head. */
  function onCall(o, p, t) {
    D(o, p, t); const r = o.phone.receiver, h = o.dadi.head; if (r.parent !== h) h.add(r); r.position.set(0.182, -0.05, 0.05); r.rotation.set(0.3, 0, -PI / 2, 'XYZ'); o.dadi.g.updateMatrixWorld(true);
    const w = o.dadi.g.worldToLocal(h.localToWorld(V(0.218, -0.075, 0.012))); D(o, { ...p, hl: w.toArray(), el: [0.8, -0.75, 0.05], L: [[0.55, 0.62, 0.66, 0.7, 0.74], [-0.12, 0.12, 1], [-1, 0, -0.12]] }, t);
  }
  const PHA = (t, a, press = 0) => { const k = a === null ? 1 : out(t, a, a + 0.65); PH(mix(2.4, 0.98, k), 0, 0.91 - press * 0.012, -0.24 + 0.04 * Math.sin(t * 0.9), 0.02, -0.01); };
  /* the phone in her right hand, held up so that she can see it */
  const SEE = [HAND.hold, [0.12, 1, 0.05], [0, 0.25, -1]];

  /* ------------------------------------------------ 1. The app she never installed */
  function one(o, t) {
    const lit = t > 2.45, see = key(t, [2.55, 0], [2.95, 1]), poke = pulse(t, 3.45, 3.72, 4.14, 4.42), jab = pulse(t, 3.76, 3.9, 4.06, 4.3), pat = sm(t, 4.2, 4.5), go = out(t, 3.87, 4.75), cam = sm(t, 4.22, 4.5);
    const mx = mix(-0.06, 0.2, go), mz = mix(0.44, 0.6, go);
    stage(o, { fill: 1.3, at: [0.9, 1.2, 1.9], scr: lit ? 'shop' : 'off', mob: [mx, mz, -2.1 - go * 0.55], cup: [0.36, 0.5] }); spin(o, t); if (lit) { o.A.glow.intensity = 0.12 * sm(t, 2.45, 2.6); o.A.glow.position.set(mx, TOP + 0.14, mz); }
    const hum = 1 - see, dir = dl(0.86, -0.24, 0.5), P = tip(o, [mix(-0.18, -0.072, jab), TOP + 0.014, mix(0.326, 0.388, jab)], dir), tap = Math.abs(Math.sin((t - 4.45) * 9)) * (1 - sm(t, 5.0, 5.2)) * 0.022;
    const rec = dl(0.02 - HOME.x, TOP + 0.175 + tap * pat - HOME.y, 0.2 - HOME.z), rest = [0.12, 0.115 + hum * 0.012 * Math.max(0, Math.sin(t * 6.4)), 0.28];
    D(o, {
      lean: 0.02 + see * 0.1 + poke * 0.26 + pat * 0.1 - cam * 0.04, side: hum * Math.sin(t * 3.2) * 0.03 - poke * 0.17 - pat * 0.1, nod: hum * (0.06 + Math.sin(t * 6.4) * 0.03) + see * 0.3 - cam * 0.26, turn: see * 0.62 - cam * 0.5, tilt: hum * Math.sin(t * 3.2) * 0.12 - see * 0.05 + cam * 0.1,
      hl: pat > 0 ? mv(pat, mv(poke, rest, P), rec) : mv(Math.max(poke, 0), rest, P), hr: [-0.12, 0.115, 0.27], el: [0.75, -0.55, -0.5],
      L: pat > 0.35 ? [HAND.cup, dl(0.9, -0.12, 0.25), [0, -1, 0]] : [mv(sm(t, 3.35, 3.6), HAND.rest, HAND.point), mv(sm(t, 3.4, 3.7), [-0.35, -0.12, 1], dir), [0, -1, -0.1]],
      eyes: t < 2.62 ? 'shut' : 'open', mouth: t < 2.8 || t > 4.3 ? 'smile' : 'flat', gx: see * 0.5 - cam * 0.35, gy: -see * 0.9 + cam * 0.95, lids: see * 0.52 - sm(t, 4.35, 4.6) * 0.34, bl: see * 0.9 + sm(t, 4.55, 4.68) * 0.6 * (1 - sm(t, 4.95, 5.1)), br: -see * 0.3 + cam * 0.2, smirk: cam, blinks: [4.3],
    }, t);
  }

  /* ------------------------------------------------ 5. A message, and the big button */
  function wake(o, t) {
    const buzz = t > 21.9 && t < 22.42 ? 1 : 0, j = key(t, [21.93, 0], [22.1, 1.12], [22.24, 1], [22.32, 1], [22.7, 0]), see = sm(t, 22.1, 22.3), lit = t > 21.92, x = -0.06, z = 0.43;
    const A = stage(o, { fill: 0.5, at: [0.6, 1.25, 2.0], scr: lit ? 'msg' : 'off', mob: [x + buzz * Math.sin(t * 190) * 0.004, z, -2.1 + buzz * Math.sin(t * 150) * 0.05], cup: [0.36, 0.5] }); if (buzz) o.mobile.g.position.y += Math.abs(Math.sin(t * 110)) * 0.006;
    /* it comes in from the right, dips over the table and dives into the phone */
    const go0 = clamp((t - 21.44) / 0.48), path = (u) => { const q = clamp(u, -0.2, 1); return V(mix(1.35, x, q), mix(1.62, TOP + 0.02, q ** 1.7) + Math.sin(q * PI) * 0.1, mix(0.75, z, q)); }; if (t < 21.93) { A.plane.visible = true; A.plane.position.copy(path(go0)); A.plane.lookAt(path(go0 + 0.03).add(V(0, go0 > 0.96 ? -0.05 : 0, 0))); A.plane.scale.setScalar(0.24 * (1 - go0 ** 3 * 0.6)); A.plane.rotateZ(Math.sin(go0 * 5) * 0.5); }
    if (t < 22.15) A.trail.forEach((m, i) => { const v = Math.min(1, (t - 21.44) / 0.48) - (i + 3) * 0.02 * (1 - sm(t, 21.92, 22.15)), on = sm(v, -0.1, 0.05) * (1 - sm(i, 14, 27)) * (1 - sm(t, 21.95, 22.15)); m.visible = on > 0.02; m.position.copy(path(v)); m.scale.set(on, (0.02 + 0.07 * Math.abs(Math.sin(i * 1.1 + t * 7))) * on, on); });
    A.pop.visible = lit; A.pop.position.set(x, TOP + 0.06, z); const q = out(t, 21.92, 22.5); A.pop.scale.setScalar(0.2 + q * 0.6); A.pop.material.opacity = 0.75 * (1 - q); A.glow.position.set(x + 0.08, TOP + 0.2, z + 0.02); A.glow.intensity = lit ? 0.05 + 0.12 * (1 - q) : 0;
    const go = sm(t, 22.55, 22.95), dir = dl(0.75, -0.35, 0.55);
    D(o, {
      up: j * 0.045, lean: 0.06 * (1 - see) - j * 0.12 + see * 0.12 + go * 0.2, side: -go * 0.14, nod: 0.3 * (1 - sm(t, 21.95, 22.05)) - j * 0.1 + see * 0.26, turn: 0.04 + see * 0.5, tilt: (1 - sm(t, 21.95, 22.05)) * 0.22 + see * 0.06,
      hl: mv(go, mv(j, [0.12, 0.115, 0.27], [0.36, 0.5, 0.2]), tip(o, [x - 0.02, TOP + 0.05, z - 0.02], dir, 0.06)), hr: mv(sm(t, 22.28, 22.7), mv(j, [-0.12, 0.115, 0.27], [-0.36, 0.52, 0.2]), [-0.16, 0.36, 0.3]), el: [0.8, -0.7, -0.4],
      L: [mv(Math.max(0, j), HAND.rest, HAND.open), hk(t, [21.98, [-0.35, -0.12, 1]], [22.1, [0.25, 1, 0.1]], [22.5, [0.25, 1, 0.1]], [22.85, dir]), hk(t, [21.98, [0, -1, -0.1]], [22.1, [0, 0, 1]], [22.5, [0, 0, 1]], [22.8, [0, -1, 0]])],
      R: [mv(Math.max(0, j), HAND.rest, HAND.open), hk(t, [21.98, [0.35, -0.12, 1]], [22.1, [-0.25, 1, 0.1]], [22.35, [-0.25, 1, 0.1]], [22.8, [0.2, 0.9, 0.3]]), hk(t, [21.98, [0, -1, -0.1]], [22.1, [0, 0, 1]], [22.35, [0, 0, 1]], [22.8, [0, 0, 1]])],
      eyes: t < 21.97 ? 'shut' : 'open', wide: 1 + 0.32 * pulse(t, 21.97, 22.05, 22.5, 22.8), mouth: t > 21.97 && t < 22.5 ? 'flat' : 'smile', open: 0.85 * pulse(t, 21.96, 22.04, 22.32, 22.5), brow: 2.2 * pulse(t, 21.98, 22.08, 22.6, 23), gx: see * 0.6, gy: -see * 0.9, blinks: [22.62],
    }, t);
  }
  /* She holds the phone and talks into it, 22.9 to 34.3 */
  function answer(o, t) {
    const far = pulse(t, 22.84, 23.12, 24.7, 25.1), think = pulse(t, 25.7, 26.15, 27.5, 27.9), p1 = pulse(t, 22.3, 22.62, 22.82, 23.15), press = Math.max(p1, pulse(t, 28.75, 29.2, 29.42, 29.75)), down = pulse(t, 22.64, 22.7, 22.8, 22.88) + pulse(t, 29.24, 29.3, 29.4, 29.48), sp = sm(t, 29.5, 29.95), e = say('d1', t);
    stage(o, { fill: 0.55, at: [0.5, 1.2, 1.9], scr: 'talk', mob: false, cup: [0.36, 0.5] }); o.A.glow.position.set(-0.45, 1.05, 0.2); o.A.glow.intensity = 0.05;
    /* sorting letters in the air */ const s1 = pulse(t, 30.75, 30.9, 30.95, 31.1) + pulse(t, 31.12, 31.27, 31.32, 31.47) + pulse(t, 31.5, 31.65, 31.75, 32.0), gest = pulse(t, 29.95, 30.3, 32.05, 32.4), heart = sm(t, 32.35, 32.8);
    const hrv = mv(sp, mv(far, [-0.05, 0.31, 0.37], [-0.04, 0.36, 0.45]), [-0.07, 0.33, 0.3]), pd = mv(sp, [0.12, 1, 0.05], [0.16, 0.95, -0.28]), pp = mv(sp, [0, 0.25, -1], [0, 0.6, -1]);
    const P = [hrv[0] + 0.012 + 0.066, hrv[1] + 0.055, hrv[2] - 0.05 - 0.085 + down * 0.012], pdr = [-0.42, 0.22, 0.86], sorter = [0.15 + 0.2 * s1, 0.3 + 0.07 * Math.sin(s1 * PI) + 0.03 * s1, 0.38 - 0.08 * s1];
    const look = 1 - think, up = sp * (1 - heart), gl = pulse(t, 33.62, 33.72, 33.92, 34.0) - pulse(t, 33.98, 34.08, 34.3, 34.4);
    D(o, {
      lean: 0.04 - far * 0.08 - sp * 0.03 + heart * 0.03 + press * 0.06, twist: 0.02 * wob(t, 3), side: heart * 0.03, nod: 0.2 * look - far * 0.2 - think * 0.1 - sp * 0.13 + press * 0.13 + down * 0.05 + e * 0.035 + wob(t, 3, 1.4) * 0.02 + 0.08 * pulse(t, 28.1, 28.25, 28.3, 28.5),
      turn: 0.02 + think * 0.16 + wob(t, 6, 0.8) * 0.03 + s1 * 0.1, tilt: far * 0.07 - pulse(t, 24.8, 25.2, 25.7, 26.0) * 0.12 + think * 0.16 + heart * 0.13 + wob(t, 1, 0.9) * 0.025,
      hr: hrv, er: [-0.8, -0.7, 0], R: [HAND.hold, pd, pp],
      hl: t < 23.2 ? mv(p1, [0.12, 0.115, 0.27], P) : t < 28.7 ? mv(think, [0.12, 0.115, 0.27], [0.055, 0.455, 0.19]) : t < 29.8 ? mv(press, [0.12, 0.115, 0.27], P) : mv(heart, mv(gest, [0.12, 0.115, 0.27], sorter), [0.05, 0.3, 0.185]), el: [0.75, -0.75, -0.2],
      L: t < 23.2 ? [mv(p1, HAND.rest, HAND.point), mv(p1, [-0.35, -0.12, 1], pdr), [0, -1, -0.1]] : t < 28.7 ? [mv(think, HAND.rest, HAND.point), hk(t, [25.7, [-0.35, -0.12, 1]], [26.0, [-0.35, 0.9, 0.1]], [27.55, [-0.35, 0.9, 0.1]], [27.9, [-0.35, -0.12, 1]]), hk(t, [25.7, [0, -1, -0.1]], [26.0, [-0.2, 0, -1]], [27.55, [-0.2, 0, -1]], [27.9, [0, -1, -0.1]])]
        : t < 29.8 ? [mv(press, HAND.rest, HAND.point), mv(press, [-0.35, -0.12, 1], pdr), [0, -1, -0.1]]
          : [mv(heart, mv(gest, HAND.rest, HAND.open), HAND.cup), hk(t, [29.95, [-0.35, -0.12, 1]], [30.25, [0.2, 0.35, 1]], [32.35, [0.2 + s1 * 0.9, 0.35, 1]], [32.7, [-0.92, 0.3, 0.05]]), hk(t, [29.95, [0, -1, -0.1]], [30.3, [-0.5, 1, 0]], [32.3, [-0.5, 1, 0]], [32.6, [0, 0, -1]])],
      mouth: 'smile', open: Math.max(e, 0.45 * pulse(t, 22.84, 22.94, 23.3, 23.5)), eyes: (t > 23.75 && t < 24.75 && false) || (t > 32.55 && t < 33.55) ? 'happy' : 'open', wide: 1 + 0.24 * pulse(t, 22.84, 22.92, 23.35, 23.6), lids: 0.38 * pulse(t, 23.7, 23.9, 24.6, 24.9) + 0.12 * sp, brow: 0.5 + 1.4 * pulse(t, 22.84, 22.94, 23.5, 23.8) + 0.6 * think + sp * 0.4, worry: 0.5 * think + 0.35 * heart,
      gx: 0.05 - think * 0.75 + gl * 0.95 + s1 * 0.6, gy: -0.8 * look * (1 - sp) - press * 0.45 + think * 0.95 + sp * 0.1, smirk: pulse(t, 33.5, 33.7, 34.3, 34.5), blinks: [23.72, 25.65, 28.05, 29.6, 31.05, 32.5, 33.58],
    }, t); hold(o, 'R');
  }
  /** "I always read them first!" */
  function secret(o, t) {
    const lean = key(t, [34.3, 0.02], [34.62, 0.2, 'b'], [35.85, 0.2], [36.15, 0.08], [36.6, 0.05]), hush = key(t, [34.3, 0.25], [34.58, 1, 'b'], [35.95, 1], [36.25, 0]), e = say('d1', t) * 0.85, lg = giggle(t, 35.95, 37.2, 11), gl = pulse(t, 34.3, 34.32, 34.42, 34.5) * 1 - pulse(t, 34.46, 34.53, 34.62, 34.7) * 0;
    stage(o, { fill: 0.7, at: [0.1, 1.25, 1.5], scr: 'talk', mob: false, cup: [0.36, 0.5] });
    D(o, {
      up: lg * 0.012, lean: lean + lg * 0.03, side: -0.03, twist: 0, nod: 0.02 - lean * 0.25 + e * 0.03 + pulse(t, 35.95, 36.1, 37, 38) * 0.1, turn: 0.1 - pulse(t, 34.3, 34.34, 34.44, 34.56) * 0.2, tilt: 0.1 * hush + pulse(t, 35.9, 36.2, 37, 38) * -0.12,
      hl: mv(hush, [0.05, 0.36, 0.2], [0.128, 0.545, 0.325]), el: [1, -0.75, -0.1], L: [mv(hush, HAND.cup, [0.1, 0.12, 0.1, 0.12, 0.16]), mv(hush, [-0.8, 0.5, 0.1], [-0.02, 1, -0.12]), mv(hush, [0, 0, -1], [-1, 0, -0.42])],
      hr: [-0.09, 0.27, 0.31], er: [-0.8, -0.7, 0], R: [HAND.hold, [0.16, 0.95, -0.28], [0, 0.6, -1]],
      mouth: 'smile', open: Math.max(e, lg * 0.6), smirk: 0.6 + 0.3 * hush, eyes: t > 35.92 ? 'happy' : 'open', lids: 0.36 * pulse(t, 34.55, 34.75, 35.9, 36), bl: 1.1 * sm(t, 34.5, 34.68), br: 0.1, brow: 0.3, gx: gl * -1 + pulse(t, 34.44, 34.5, 34.55, 34.62) * 1, gy: 0.05, blinks: [34.66],
    }, t); hold(o, 'R');
    /* the last words leave her phone and carry us to the next shot */
    if (t > 35.95) { o.dadi.g.updateMatrixWorld(true); const p0 = o.mobile.g.getWorldPosition(V()), c = new THREE.CatmullRomCurve3([p0.clone().add(V(0.04, 0.1, 0.0)), V(-0.25, 1.06, 0.3), V(-0.08, 1.13, 0.28), V(0.1, 1.3, 0.2), V(0.36, 1.56, 0.1)]); o.A.trail.forEach((m, i) => { const u = sm(t, 35.9, 37.2) * 1.75 - i * 0.034, on = sm(u, 0.12, 0.3) * (1 - sm(i, 18, 28)); m.visible = on > 0.02 && u < 1; if (m.visible) { m.position.copy(c.getPointAt(clamp(u))); m.scale.set(on * 0.62, (0.014 + 0.05 * Math.abs(Math.sin(i * 1.1 + t * 7))) * on, on * 0.62); } }); }
  }

  /* ------------------------------------------------ 9. The fall she makes small */
  function brave(o, t) {
    const e = say('d2', t) * 0.92, wave = pulse(t, 56.25, 56.6, 57.75, 58.1), fl = Math.sin((t - 56.6) * 11.5) * wave, rub = 1 - wave, low = sm(t, 58.05, 58.5), end = sm(t, 60.0, 60.35), win = pulse(t, 55.55, 55.7, 55.95, 56.2), r = Math.sin(t * 5.2) * 0.028 * rub * (1 - pulse(t, 58.3, 58.6, 59.2, 59.6) * 0.6);
    stage(o, { fill: 2.1, at: [0.7, 1.2, 1.9], scr: 'talk', mob: false, cup: [0.36, 0.5] }); o.A.glow.position.set(-0.45, 1.05, 0.2); o.A.glow.intensity = 0.03;
    D(o, {
      lean: 0.1 + win * 0.06 - wave * 0.08 + low * 0.03, side: -0.03 + low * -0.02, nod: 0.1 + win * 0.1 - wave * 0.12 + low * 0.1 + end * 0.08 + e * 0.03, turn: 0.04 + wave * 0.02 + low * 0.16 * (1 - end * 0.4), tilt: 0.05 + wave * 0.08 * Math.sin(t * 5) + low * 0.1,
      hr: [-0.07, 0.32, 0.31], er: [-0.8, -0.7, 0], R: [HAND.hold, [0.16, 0.95, -0.28], [0, 0.6, -1]],
      hl: mv(wave, [0.115, 0.12, 0.33 + r], [0.335 + fl * 0.02, 0.43 + fl * 0.03, 0.29]), el: [0.8, -0.7, -0.3], L: [mv(wave, [0.3, 0.3, 0.34, 0.38, 0.42], HAND.open), mv(wave, [-0.2, -0.12, 1], [0.12, 0.55 + fl * 0.75, 0.8]), mv(wave, [0, -1, -0.1], [0, -0.7, 0.75])],
      mouth: win > 0.4 ? 'sad' : t > 60.17 ? 'flat' : 'smile', open: e, eyes: win > 0.45 ? 'shut' : t > 56.9 && t < 57.8 ? 'happy' : 'open', brow: 0.4 + wave * 0.8 - low * 0.2, worry: win * 0.9 + low * 0.6 + end * 0.4, lids: low * 0.12 + end * 0.2, gx: low * 0.8 * (1 - pulse(t, 59.25, 59.4, 60.0, 60.2)), gy: -low * 0.45 * (1 - pulse(t, 59.25, 59.4, 60.0, 60.2)) - end * 0.3, blinks: [56.75, 58.02, 59.3, 60.15],
    }, t); hold(o, 'R');
  }

  /* ------------------------------------------------ 10. The call */
  const ringing = (t) => (t > 66.1 && t < 66.72) || (t > 66.95 && t < 67.6 ? 1 : 0) ? 1 : 0;
  function ring(o, t) {
    const see = sm(t, 66.18, 66.42), joy = sm(t, 66.75, 66.95), go = sm(t, 67.1, 67.55), lift = key(t, [67.62, 0], [68.2, 1]), q = ringing(t) * (1 - sm(t, 67.5, 67.62));
    stage(o, { fill: 0.5, at: [0.6, 1.2, 1.9], mob: [0.13, 0.62, -2.5], cup: [0.42, 0.44] }); const tp = o.phone.g, r = o.phone.receiver; tp.rotation.z = q * Math.sin(t * 95) * 0.03; tp.position.y += q * Math.abs(Math.sin(t * 60)) * 0.004; r.position.y = 0.115 + q * Math.abs(Math.sin(t * 72)) * 0.012; r.rotation.z = q * Math.sin(t * 88) * 0.05;
    const G0 = V(0.05, TOP + 0.15, 0.19), grab = dl(G0.x - HOME.x - 0.022, G0.y - HOME.y + 0.035, G0.z - HOME.z - 0.02), ear = [0.213, 0.59, 0.06], hl = lift > 0 ? mv(lift, grab, ear) : mv(go, mv(joy, [0.12, 0.115, 0.27], [0.07, 0.34, 0.27]), grab); if (lift > 0 && lift < 1) { hl[2] += Math.sin(lift * PI) * 0.1; hl[0] += Math.sin(lift * PI) * 0.05; }
    const dn = [HAND.grip, dl(0.7, -0.2, 0.6), [0, -1, 0]], up = [[0.55, 0.62, 0.66, 0.7, 0.74], [-0.12, 0.12, 1], [-1, 0, -0.12]], cl = pulse(t, 66.72, 66.9, 67.1, 67.35);
    D(o, {
      up: joy * (1 - go) * 0.012 * Math.abs(Math.sin(t * 12)), lean: 0.04 + go * 0.24 - lift * 0.24, side: -go * 0.14 * (1 - lift), nod: 0.14 - see * 0.02 + go * 0.12 - lift * 0.16, turn: see * 0.62 - lift * 0.5, tilt: 0.05 + joy * 0.06 - lift * 0.16,
      hl, hr: mv(cl, [-0.12, 0.115, 0.27], [-0.03, 0.34, 0.27]), el: [0.85, -0.6, -0.2], L: lift > 0 ? [mv(lift, dn[0], up[0]), mv(lift, dn[1], up[1]), mv(lift, dn[2], up[2])] : go > 0.02 ? [mv(go, HAND.open, dn[0]), mv(go, [-0.45, 0.85, 0.3], dn[1]), mv(go, [-0.9, 0, -0.3], dn[2])] : [mv(joy, HAND.rest, HAND.open), mv(joy, [-0.35, -0.12, 1], [-0.45, 0.85, 0.3]), mv(joy, [0, -1, -0.1], [-0.9, 0, -0.3])],
      R: [mv(cl, HAND.rest, HAND.open), mv(cl, [0.35, -0.12, 1], [0.45, 0.85, 0.3]), mv(cl, [0, -1, -0.1], [0.9, 0, -0.3])],
      mouth: 'smile', open: Math.max(0.5 * pulse(t, 66.28, 66.4, 66.8, 67.0), 0.55 * joy * (1 - sm(t, 67.5, 67.9)), 0.3 * sm(t, 68.2, 68.35)), eyes: (t > 66.95 && t < 67.45) || t > 68.05 ? 'happy' : 'open', wide: 1 + 0.25 * pulse(t, 66.22, 66.34, 66.8, 66.95), brow: 0.4 + see * 1.4, gx: see * 0.7 * (1 - lift), gy: -see * 0.6 * (1 - lift), blinks: [66.2, 67.52],
    }, t);
    if (lift > 0) { /* the receiver goes with the hand, from its cradle to her ear */ const g = o.A.L.g, h = o.dadi.head; o.s.updateMatrixWorld(true); const a = tp.localToWorld(V(0, 0.115, -0.012)), qa = tp.getWorldQuaternion(new THREE.Quaternion()), b = h.localToWorld(V(0.182, -0.05, 0.05)), qb = h.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, -PI / 2, 'XYZ'))), hp = g.getWorldPosition(V()), h0 = o.dadi.g.localToWorld(V(...grab)), h1 = h.localToWorld(V(0.21, -0.062, 0.02)); if (r.parent !== o.s) o.s.add(r); r.position.copy(hp).add(a.sub(h0).lerp(b.clone().sub(h1), E(lift))).lerp(b, sm(lift, 0.7, 1)); r.quaternion.copy(qa).slerp(qb, sm(lift, 0.05, 0.9)); }
  }
  function every(o, t) {
    const e = say('d3', t), wag = pulse(t, 72.22, 72.46, 73.4, 73.75), w = Math.sin((t - 72.4) * 12) * wag, come = pulse(t, 73.72, 73.95, 74.6, 74.85), c2 = 0.5 + 0.5 * Math.sin((t - 73.95) * 15), tea = pulse(t, 74.62, 74.95, 75.5, 75.8), lg = giggle(t, 75.45, 79.2, 9);
    stage(o, { fill: 0.75, at: [-0.7, 1.25, 1.7], mob: [0.13, 0.62, -2.5], cup: [0.36, 0.5] });
    onCall(o, {
      up: lg * 0.01 + tea * 0.012, lean: 0.03 + wag * 0.05 + come * 0.05 + tea * 0.06 + lg * 0.03, side: -tea * 0.05, nod: 0.0 - wag * 0.09 + e * 0.05 + come * 0.04 + tea * 0.03, turn: -0.1 + w * 0.04 + tea * 0.1, tilt: 0.06 + come * 0.07 + wob(t, 4) * 0.03 - w * 0.03,
      hr: key(t, [72.2, [-0.13, 0.13, 0.28]], [72.46, [-0.245, 0.48, 0.3], 'b'], [73.4, [-0.245, 0.48, 0.3]], [73.92, [-0.2, 0.36, 0.38]], [74.6, [-0.2, 0.36, 0.38]], [74.95, [0.03, 0.33, 0.42]], [75.45, [0.03, 0.33, 0.42]], [75.85, [-0.03, 0.29, 0.19]]).map((v, i) => v + (i === 0 ? w * 0.022 : 0)), er: [-0.85, -0.7, -0.1],
      R: [t < 73.72 ? key(t, [72.2, HAND.rest], [72.42, HAND.point], [73.42, HAND.point], [73.7, HAND.cup]) : mv(come, HAND.cup, [0.3, 0.75 * c2 + 0.05, 0.75 * c2 + 0.08, 0.75 * c2 + 0.12, 0.75 * c2 + 0.16]), hk(t, [72.2, [0.2, 0, 1]], [72.42, [0, 1, 0.12]], [73.45, [0, 1, 0.12]], [73.9, [-0.1, 0.45, 1]], [74.6, [-0.1, 0.45, 1]], [74.95, [0.9, 0.12, 0.5]], [75.45, [0.9, 0.12, 0.5]], [75.8, [0.92, 0.3, 0.05]]).map((v, i) => v + (i === 0 ? w * 0.3 : 0)), hk(t, [72.2, [0, -1, 0]], [72.42, [0, 0, 1]], [73.45, [0, 0, 1]], [73.9, [0, 1, -0.4]], [74.6, [0, 1, -0.4]], [74.95, [-0.1, 0.9, 0.4]], [75.45, [-0.1, 0.9, 0.4]], [75.75, [0, 0, -1]])],
      mouth: 'smile', open: Math.max(e, lg * 0.65), eyes: (t > 73.02 && t < 73.74) || t > 75.3 ? 'happy' : 'open', brow: 0.7, br: 1.0 * wag, bl: 0.2 * wag, lids: 0.2 * wag, gx: -0.15 + tea * 1.0, gy: 0.05 - tea * 0.5, smirk: -0.4, blinks: [72.98, 73.85, 74.7],
    }, t);
  }

  /* ------------------------------------------------ 11. The star of the show */
  function ribbon(o, t) {
    const A = o.A; if (!A.rib) {
      const c = new THREE.CatmullRomCurve3([V(-0.42, 1.3, 0.35), V(-0.15, 1.55, 1.5), V(0.7, 2.15, 2.9), V(2.3, 3.7, 3.3), V(4.6, 5.9, 0.6), V(8.6, 8.6, -7), V(15, 12.5, -24)]), n = 300, m = new THREE.InstancedMesh(new K.RoundedBoxGeometry(0.036, 1, 0.036, 2, 0.018), new THREE.MeshBasicMaterial({ color: '#fff' }), n); m.frustumCulled = false; const cs = ['#ff3d85', '#ff8a2e', '#ffc23d'].map((w) => new THREE.Color(w).multiplyScalar(1.35)), w = (i) => 0.5 + 0.5 * Math.sin(i * 0.075); for (let i = 0; i < n; i++) m.setColorAt(i, cs[0].clone().lerp(cs[1], w(i)).lerp(cs[2], Math.max(0, w(i) - 0.72) * 2)); o.s.add(m);
      const p = c.getSpacedPoints(n - 1), N = 70, sp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(1.5) }), N), rr = K.rnd(9); sp.frustumCulled = false; o.s.add(sp); A.rib = { p, n, m, sp, q: [...Array(N)].map(() => [rr(), rr() - 0.5, rr() - 0.5, rr() * 6.3]) };
    }
    const q = A.rib, d = new THREE.Object3D(), head = sm(t, 76.35, 79.7) * 1.12, thick = 1 + sm(t, 77, 79.5) * 0.9; q.m.visible = q.sp.visible = true;
    for (let i = 0; i < q.n; i++) { const u = i / q.n, on = sm(head - u, 0, 0.06) * sm(u, 0, 0.03), s = (0.45 + u * 4.2) * on * thick + 1e-4, a = 0.35 + 0.65 * Math.abs(Math.sin(t * 4.6 - u * 34)), e = Math.abs(Math.sin(i * 0.9 + t * 6)) * 0.2 + Math.abs(Math.sin(i * 0.37 - t * 4)) * 0.24; d.position.copy(q.p[i]); d.position.y += Math.sin(i * 0.07 - t * 2.2) * 0.07 * (0.3 + u * 5); d.rotation.set(0, 0, 0); d.scale.set(s, (0.07 + e * a) * s * 1.15 + 1e-4, s); d.updateMatrix(); q.m.setMatrixAt(i, d.matrix); }
    q.q.forEach(([u, a, b, c], i) => { const on = sm(head - u, 0.02, 0.12), g = 0.4 + u * 3.4; d.position.copy(q.p[Math.floor(u * (q.n - 1))]); d.position.x += a * g + Math.sin(t * 0.9 + c) * 0.08 * g; d.position.y += b * g + Math.sin(t * 1.3 + c * 2) * 0.1 * g; d.rotation.set(t + c, t * 1.4 + c, 0); d.scale.setScalar((0.012 + 0.026 * u) * (1 + u * 1.6) * on * (0.45 + 0.55 * Math.abs(Math.sin(t * 2.4 + c))) + 1e-4); d.updateMatrix(); q.sp.setMatrixAt(i, d.matrix); }); q.m.instanceMatrix.needsUpdate = q.sp.instanceMatrix.needsUpdate = true;
  }
  /* carries on from the last pose of every(), without a cut */
  let warmth = 0;
  function star(o, t) {
    warmth = sm(t, 76.6, 79.2);
    const lg = giggle(t, 75.45, 79.2, 9) + giggle(t, 79.4, 82, 8) * 0.8, b = sm(t, 76, 77); stage(o, { fill: 0.75 * (1 - sm(t, 76.4, 79)), at: [-0.7, 1.25, 1.7], mob: [0.13, 0.62, -2.5], cup: [0.36, 0.5] }); spin(o, t - 76);
    onCall(o, { up: lg * 0.01, lean: 0.03 + lg * mix(0.03, 0.06, b), nod: b * (-0.03 + lg * 0.08 + wob(t, 2, 1.4) * 0.05), turn: -0.1 + b * (0.06 + wob(t, 5) * 0.08), tilt: 0.06 + wob(t, 4) * 0.03 + b * 0.03, hr: [-0.03, 0.29, 0.19], er: [-0.85, -0.7, -0.1], R: [HAND.cup, [0.92, 0.3, 0.05], [0, 0, -1]], mouth: 'smile', open: lg * mix(0.65, 0.8, b), eyes: 'happy', brow: 0.7 + b * 0.3, smirk: -0.4 }, t); ribbon(o, t);
  }

  /* the films of the app, set against the voices: the question is heard at 22.8, the big button goes down at 29.3 */
  const bolo = (t) => screen('bolo', t - 22.8 + (clips.bolo?.snd?.[0]?.[0] ?? 1.287)), speak = (t) => screen('speak', t - 29.3 + (clips.speak?.taps?.[0]?.[0] ?? 0.315));
  /* the light of the last shot turns to gold while the camera goes back; star() sets the moment */
  const sunset = { get ex() { return mix(1.06, 0.95, warmth); }, get hl() { return mv(warmth, [1.04, 1, 0.95], [1.08, 0.97, 0.8]); }, get bloom() { return mix(0.42, 0.26, warmth); }, get sat() { return mix(1.02, 1.08, warmth); } };
  const dusk = { set: 'dusk', look: 'dusk' }, gold = { set: 'gold', look: 'gold' };
  return [
    { a: 0, b: 3.1, ...dusk, bar: 1, fadeIn: 0.45, act: one, cam: (k, t) => view(mv(E(k), [0.35, 1.2, 7.3], [0.2, 1.22, 5.4]), mv(E(k), [-0.05, 1.42, 0], [-0.12, 1.25, 0]), 33, t) },
    { a: 3.1, b: 3.74, ...dusk, bar: 1, act: one, cam: (k, t) => view(mv(k, [0.34, 1.1, 1.42], [0.3, 1.1, 1.34]), mv(k, [-0.36, 1.07, 0.08], [-0.36, 1.07, 0.08]), 30, t, 0.6) },
    { a: 3.74, b: 4.36, ...dusk, bar: 1, act: one, cam: (k, t) => view(mv(k, [-0.42, 1.12, 0.2], [-0.4, 1.12, 0.21]), mv(E(k), [-0.02, 0.62, 0.43], [0.04, 0.62, 0.47]), 32, t, 0.5) },
    { a: 4.36, b: 5.2, ...dusk, bar: 1, act: one, cam: (k, t) => view(mv(E(k), [0.66, 1.27, 2.02], [0.6, 1.25, 1.9]), mv(E(k), [-0.2, 0.965, 0.12], [-0.22, 0.975, 0.1]), 33, t, 0.6) },
    { a: 21.6, b: 22.45, ...gold, act: wake, cam: (k, t) => view(mv(E(k), [0.62, 1.2, 1.95], [0.5, 1.16, 1.75]), mv(E(k), [-0.24, 0.98, 0.1], [-0.26, 0.96, 0.12]), 34, t) },
    { a: 22.45, b: 26.4, ...gold, act: answer, cam: (k, t) => view(mv(E(k), [0.62, 1.24, 1.8], [0.5, 1.2, 1.62]), mv(E(k), [0.0, 1.03, 0], [-0.04, 1.045, 0]), 34, t), async over(t) { DARK(); await bolo(t); PHA(t, 22.47, pulse(t, 22.66, 22.72, 22.8, 22.9)); } },
    { a: 26.4, b: 29.8, ...gold, act: answer, cam: (k, t) => view(mv(E(k), [0.12, 1.22, 1.62], [0.16, 1.18, 1.5]), mv(E(k), [-0.2, 1.06, 0], [-0.18, 1.045, 0]), 33, t), async over(t) { DARK(); if (t < 29) await bolo(t); else await speak(t); PHA(t, null, pulse(t, 29.24, 29.3, 29.4, 29.5)); } },
    { a: 29.8, b: 34.3, ...gold, act: answer, cam: (k, t) => view(mv(E(k), [0.75, 1.22, 2.0], [0.5, 1.2, 1.62]), mv(E(k), [0.07, 1.03, 0], [-0.02, 1.05, 0]), 34, t), async over(t) { DARK(); await speak(t); PHA(t, null); } },
    { a: 34.3, b: 36.6, ...gold, act: secret, cam: (k, t) => view(mv(E(k), [0.0, 1.2, 1.24], [-0.06, 1.19, 1.1]), mv(E(k), [-0.42, 1.165, 0.05], [-0.42, 1.18, 0.06]), 29, t, 0.6) },
    { a: 55.6, b: 57.98, ...dusk, act: brave, cam: (k, t) => view(mv(E(k), [0.52, 1.2, 1.78], [0.4, 1.18, 1.6]), mv(E(k), [-0.36, 0.975, 0.06], [-0.38, 1.0, 0.06]), 33, t) },
    { a: 57.98, b: 60.5, ...dusk, act: brave, cam: (k, t) => view(mv(E(k), [0.18, 1.16, 1.5], [0.1, 1.15, 1.32]), mv(E(k), [-0.42, 1.08, 0.04], [-0.43, 1.09, 0.04]), 30, t, 0.7) },
    { a: 65.8, b: 66.78, ...gold, act: ring, cam: (k, t) => view(mv(E(k), [0.24, 0.8, 1.16], [0.2, 0.79, 1.04]), mv(E(k), [-0.2, 0.97, 0.05], [-0.2, 0.98, 0.05]), 42, t, 0.6) },
    { a: 66.78, b: 68.4, ...gold, act: ring, cam: (k, t) => view(mv(E(k), [0.5, 1.22, 2.0], [0.32, 1.2, 1.75]), mv(E(k), [-0.26, 0.98, 0.08], [-0.34, 1.02, 0.06]), 34, t) },
    { a: 72.2, b: 73.76, ...gold, act: every, cam: (k, t) => view(mv(E(k), [-0.5, 1.2, 1.5], [-0.54, 1.19, 1.36]), mv(E(k), [-0.5, 1.1, 0.04], [-0.51, 1.11, 0.04]), 31, t, 0.7) },
    { a: 73.76, b: 76, ...gold, act: every, cam: (k, t) => view(mv(E(k), [-0.8, 1.26, 1.86], [-0.74, 1.24, 1.72]), mv(E(k), [-0.24, 1.0, 0.06], [-0.27, 1.02, 0.06]), 33, t) },
    { a: 76, b: 81, ...gold, bar: (t) => sm(t, 76.2, 77.4), act: star, cam: (k, t) => { const e = E(clamp(k * 1.02)), f = e ** 1.12; view([mix(-0.74, -1.5, f), mix(1.24, 2.3, f), mix(1.72, 11.4, f)], [mix(-0.27, 1.15, e), mix(1.02, 2.5, e), mix(0.06, 0, e)], mix(33, 36, e), t); }, grade: sunset },
  ];
};
