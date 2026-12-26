/**
 * The clay. One small shader reads every shape of a frame from a table and marches rays through it.
 *
 * The shader knows no character and no set, so it compiles once and quickly. Shapes are listed in groups:
 * inside a group they melt into each other in order, between groups they only touch. Each sample of a pixel
 * takes one place on the lens, one place on the lamp and one direction for the light of the room, and the
 * average of the samples gives focus, soft shadows, light that bounces and clean edges.
 */
export const COLUMNS = 13;

export const VERTEX = `#version 300 es
void main(){ gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), 0., 1.); }`;

export const CLAY = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D shapes, groups, page;
uniform int groupCount, lightCount; uniform uvec2 tile; uniform float near;
uniform vec2 size, seq[4]; uniform float seed, share;
uniform vec3 eye, right, up, ahead; uniform float zoom, lens, focus;
uniform vec3 keyDir, keyCol, rimDir, rimCol, zenith, horizon, ground, bounce, haze, sunCol, sunDir, skyTop, skyLow;
uniform float keySize, hazeFrom, hazeDepth;
uniform vec4 lightAt[12]; uniform vec4 lightCol[12];
layout(location = 0) out vec4 frag; layout(location = 1) out vec4 guide; layout(location = 2) out vec4 tint;
bool primary = false;

struct Clay { vec3 c; float gloss, skin, emit; };

vec4 T(int i, int r){ return texelFetch(shapes, ivec2(r, i), 0); }
float hash(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
vec2 dice(int d){ return fract(seq[d] + vec2(hash(vec3(gl_FragCoord.xy, seed + float(d)*7.)), hash(vec3(gl_FragCoord.yx + 91.7, seed + float(d)*7. + 3.)))); }

float smax(float a, float b, float k){ float h = max(k - abs(a - b), 0.)/k; return max(a, b) + h*h*k*.25; }

float ellipsoid(vec3 p, vec3 r){ float a = length(p/r), b = length(p/(r*r)); return b < 1e-5 ? -min(r.x, min(r.y, r.z)) : a*(a - 1.)/b; }
float limb(vec3 p, float r1, float r2, float h){
  vec2 q = vec2(length(p.xz), p.y); float b = (r1 - r2)/h, a = sqrt(max(1. - b*b, 0.)), k = dot(q, vec2(-b, a));
  return k < 0. ? length(q) - r1 : k > a*h ? length(q - vec2(0., h)) - r2 : dot(q, vec2(a, b)) - r1;
}
float drum(vec3 p, float h, float r1, float r2){
  vec2 q = vec2(length(p.xz), p.y), k1 = vec2(r2, h), k2 = vec2(r2 - r1, 2.*h);
  vec2 ca = vec2(q.x - min(q.x, q.y < 0. ? r1 : r2), abs(q.y) - h), cb = q - k1 + k2*clamp(dot(k1 - q, k2)/dot(k2, k2), 0., 1.);
  return (cb.x < 0. && ca.y < 0. ? -1. : 1.)*sqrt(min(dot(ca, ca), dot(cb, cb)));
}
float tube(vec3 p, vec3 B, vec3 C, float r1, float r2){
  vec3 a = B, b = C - 2.*B, c = a*2., d = -p;
  float kk = 1./max(dot(b, b), 1e-6), kx = kk*dot(a, b), ky = kk*(2.*dot(a, a) + dot(d, b))/3., kz = kk*dot(d, a);
  float o = ky - kx*kx, o3 = o*o*o, q = kx*(2.*kx*kx - 3.*ky) + kz, h = q*q + 4.*o3, t;
  if (h >= 0.) { h = sqrt(h); vec2 x = (vec2(h, -h) - q)*.5, uv = sign(x)*pow(abs(x), vec2(1./3.)); t = clamp(uv.x + uv.y - kx, 0., 1.); vec3 g = d + (c + b*t)*t; return length(g) - mix(r1, r2, t); }
  float z = sqrt(-o), v = acos(clamp(q/(o*z*2.), -1., 1.))/3., m = cos(v), n = sin(v)*1.732050808;
  vec2 s = clamp(vec2(m + m, -n - m)*z - kx, 0., 1.);
  vec3 g1 = d + (c + b*s.x)*s.x, g2 = d + (c + b*s.y)*s.y;
  return min(length(g1) - mix(r1, r2, s.x), length(g2) - mix(r1, r2, s.y));
}

// How far p is from shape i. q is p in the place of the shape.
float shape(int i, vec3 p, vec4 head, out vec3 q){
  int code = int(head.x), type = code & 7;
  vec4 P = vec4(p, 1.), d = T(i, 3); float r;
  q = vec3(dot(T(i, 0), P), dot(T(i, 1), P), dot(T(i, 2), P));
  vec4 m2 = vec4(0.), m = vec4(0.);
  if ((code & 16) != 0) {
    m = T(i, 6); m2 = T(i, 7);
    q.y -= m.x*q.x*q.x;
    if (m.w > 0.) q.x -= m.w*clamp(round(q.x/m.w), -m2.x, m2.x);
  }
  if (type == 0) r = ellipsoid(q, d.xyz);
  else if (type == 1) r = limb(q, d.x, d.y, d.z);
  else if (type == 2) { vec3 a = abs(q) - d.xyz + d.w; r = length(max(a, 0.)) + min(max(a.x, max(a.y, a.z)), 0.) - d.w; }
  else if (type == 3) { vec2 sc = vec2(sin(d.z), cos(d.z)); float x = abs(q.x), k = sc.y*x > sc.x*q.y ? dot(vec2(x, q.y), sc) : length(vec2(x, q.y)); r = sqrt(max(dot(q, q) + d.x*d.x - 2.*d.x*k, 0.)) - d.y; }
  else if (type == 4) { vec4 c = T(i, 5); return tube(q, d.xyz, c.xyz, d.w, c.w)*head.z; }
  else r = drum(q, d.x, d.y, d.z) - d.w;
  if (m.y != 0.) r += m.y*sin(m.z < 0. ? -m.z*atan(q.z, q.x) + m2.z : m.z*q.x + m2.z);
  if (m2.y > 0.) r = abs(r) - m2.y;
  if ((code & 8) != 0) { vec4 c = T(i, 5); r = smax(r, dot(q, c.xyz) - c.w, head.w); }
  return r*head.z;
}

float map(vec3 p){
  float d = 60.; vec3 q;
  for (int g = 0; g < groupCount; g++) {
    if (primary && ((g < 32 ? tile.x >> g : tile.y >> (g - 32)) & 1u) == 0u) continue;
    vec4 b = texelFetch(groups, ivec2(0, g), 0); float far = length(p - b.xyz) - b.w;
    if (far > d) continue;
    if (far > .16) { d = far; continue; }
    vec4 n = texelFetch(groups, ivec2(1, g), 0); float m = 60.;
    int end = int(n.y);
    for (int i = int(n.x); i < end; i++) {
      // the ball round the shape is wider by k; below zero it belongs to a shape that takes away
      vec4 ball = T(i, 12); float off = length(p - ball.xyz) - abs(ball.w);
      if (ball.w > 0. ? off > m : off + m > 0.) continue;
      vec4 head = T(i, 4); float k = head.y; int op = int(head.x) >> 5;
      float r = shape(i, p, head, q);
      if (op == 0) { float h = max(k - abs(m - r), 0.)/k; m = min(m, r) - h*h*k*.25; }
      else if (op == 1) m = smax(m, -r, k);
      else m = smax(m, r, k);
    }
    d = min(d, m);
  }
  return d;
}

Clay clayOf(int i, vec3 q, vec4 head){
  vec4 a = T(i, 8), b = T(i, 9), e = T(i, 10), s = T(i, 11); float w = 0.;
  int mode = int(s.x);
  if (mode == 0) { if (b.w > 0.) { vec4 c = T(i, 5); w = smoothstep(.004, -.004, abs(dot(q, c.xyz) - c.w + b.w*.5) - b.w*.5 - .003); } }
  else if (mode == 1) w = smoothstep(-.02, .02, abs(fract(q.x/s.y) - .5) - .5 + s.z*.5);
  else if (mode == 2) { vec2 f = q.xz/s.y; f = abs(fract(f*.5) - .5)*2. - .5; f = clamp(f/.03, -1., 1.); w = .5 - .5*f.x*f.y; }
  else if (mode == 3) w = smoothstep(s.y, s.z, q.y);
  else if (mode == 4) {
    vec2 uv = q.xy/(vec2(s.y, s.z)*2.) + .5;
    if (q.z > 0. && all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) return Clay(pow(texture(page, vec2(uv.x, 1. - uv.y)).rgb, vec3(2.2)), a.w, 0., e.z);
    return Clay(a.rgb, a.w, e.y, 0.);
  }
  return Clay(mix(a.rgb, b.rgb, w), a.w, e.y, e.z);
}
Clay blend(Clay a, Clay b, float w){ return Clay(mix(a.c, b.c, w), mix(a.gloss, b.gloss, w), mix(a.skin, b.skin, w), mix(a.emit, b.emit, w)); }

// The clay at a point of the surface.
Clay look(vec3 p){
  float d = 60.; vec3 q; Clay best = Clay(vec3(.5), 0., 0., 0.);
  for (int g = 0; g < groupCount; g++) {
    vec4 b = texelFetch(groups, ivec2(0, g), 0);
    if (length(p - b.xyz) - b.w > .05) continue;
    vec4 n = texelFetch(groups, ivec2(1, g), 0); float m = 60.; Clay c = best;
    int end = int(n.z);
    for (int i = int(n.x); i < end; i++) {
      vec4 head = T(i, 4), ball = T(i, 12); float k = head.y, w, off = length(p - ball.xyz) - abs(ball.w); int op = int(head.x) >> 5;
      if (op == 0 ? off > m : op == 1 ? off + m > 0. : op == 3 && off > 0.) continue;
      float r = shape(i, p, head, q);
      if (op == 0) { w = clamp(.5 + .5*(m - r)/k, 0., 1.); float h = max(k - abs(m - r), 0.)/k; m = min(m, r) - h*h*k*.25; }
      else if (op == 1) { w = clamp(.5 + .5*(-r - m)/k, 0., 1.); m = smax(m, -r, k); }
      else if (op == 2) { w = 0.; m = smax(m, r, k); }
      else w = smoothstep(k, -k, r);
      if (w <= 0.) continue;
      if (op < 3) { float s = max(T(i, 10).x*.5, .03); w = smoothstep(.5 - s, .5 + s, w); }
      c = blend(c, clayOf(i, q, head), w);
    }
    if (m < d) { d = m; best = c; }
  }
  return best;
}

float march(vec3 o, vec3 d, float t, float far, int steps, float close, out bool hit){
  hit = false;
  for (int i = 0; i < steps; i++) {
    float r = map(o + d*t);
    if (r < close*t) { hit = true; break; }
    t += r*.92; if (t > far) break;
  }
  return t;
}
float shadow(vec3 o, vec3 d, float far){
  float t = .012;
  for (int i = 0; i < 34; i++) { float r = map(o + d*t); if (r < .0015) return 0.; t += max(r, .008); if (t > far) break; }
  return 1.;
}
vec3 room(vec3 d){ return d.y > 0. ? mix(horizon, zenith, sqrt(d.y)) : mix(horizon, ground, sqrt(-d.y)); }
void basis(vec3 n, out vec3 a, out vec3 b){ a = normalize(abs(n.y) < .9 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0))); b = cross(n, a); }
vec3 lamp(vec3 d, float s, vec2 u){ vec3 a, b; basis(d, a, b); float r = sqrt(u.x)*s, f = 6.2831853*u.y; return normalize(d + (a*cos(f) + b*sin(f))*r); }

void main(){
  vec2 j = dice(0), l = dice(1), at = (gl_FragCoord.xy + (seq[0] - .5)*1.3 - size*.5)/size.y*2.;
  vec3 d = normalize(ahead + (right*at.x + up*at.y)*zoom), o = eye;
  float f = 6.2831853*j.y; vec3 on = eye + d*(focus/dot(d, ahead));
  o += (right*cos(f) + up*sin(f))*sqrt(j.x)*lens; d = normalize(on - o);
  bool hit; primary = true; float t = march(o, d, near, 60., 150, .0004, hit); primary = false;
  vec3 c, n = vec3(0.), base = vec3(0.); float shine = 0.;
  if (!hit) {
    c = mix(skyLow, skyTop, sqrt(clamp(d.y*2.2, 0., 1.))); float s = max(dot(d, sunDir), 0.);
    c += sunCol*(pow(s, 40.)*.25 + pow(s, 6.)*.12);
    t = 60.;
  } else {
    vec3 p = o + d*t;
    for (int i = 0; i < 4; i++) { vec3 e = .5773*(2.*vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.); n += e*map(p + e*.0016); }
    n = normalize(n); if (dot(n, d) > 0.) n = normalize(n - d*dot(n, d)*1.01);
    Clay m = look(p);
    float nv = clamp(-dot(n, d), 0., 1.), edge = pow(1. - nv, 4.);
    // the light of the room, by one ray
    vec2 u = dice(2); float z = 1. - 2.*u.x, a = 6.2831853*u.y; vec3 g = normalize(n + .999*vec3(sqrt(1. - z*z)*vec2(cos(a), sin(a)), z));
    vec3 q = p + n*.004; float s = .02, open = 1., r = 1.;
    for (int i = 0; i < 12; i++) { r = map(q + g*s); open = min(open, r/(s*.3 + .004)); if (r < .003) break; s += max(r, .015); if (s > 3.2) break; }
    open = clamp(open, 0., 1.);
    vec3 fill = room(g);
    if (open < .98) { Clay h = look(q + g*s); fill = mix(h.c*(bounce + h.emit*1.5), fill, open); }
    // the key lamp and the lamp behind
    vec3 k = lamp(keyDir, keySize, l), warm = mix(vec3(.12, .10, .10), vec3(.42, .22, .14), m.skin);
    float nk = dot(n, k), lit = nk > -.35 ? shadow(p + n*(.006 + .05*m.skin), k, 9.) : 0.;
    vec3 diff = pow(max(vec3(0.), (nk + warm)/(1. + warm)), vec3(1.15));
    vec3 light = fill + keyCol*diff*lit;
    vec3 k2 = lamp(rimDir, .2, dice(3)); float nr = dot(n, k2), behind = 0.;
    if (nr > 0. && dot(rimCol, rimCol) > .001) { behind = shadow(p + n*.006, k2, 4.); light += rimCol*nr*behind; }
    vec3 h2 = normalize(k2 - d);
    for (int i = 0; i < lightCount; i++) {
      vec3 v = lightAt[i].xyz - p; float e = length(v); v /= e;
      light += lightCol[i].rgb*max(0., (dot(n, v) + .25)/1.25)/(1. + e*e/(lightAt[i].w*lightAt[i].w))*mix(1., open, .75);
    }
    base = m.c;
    c = base*light;
    // skin and cloth glow a little at the edge, wax shines a little
    c += mix(base, vec3(1.), .25)*edge*(fill*.5 + rimCol*behind*.6)*(.35 + .5*m.skin);
    vec3 h = normalize(k - d); float rough = mix(.55, .07, m.gloss), r2 = rough*rough, nh = max(dot(n, h), 0.), den = nh*nh*(r2 - 1.) + 1.;
    float fres = .04 + .96*pow(1. - max(dot(h, -d), 0.), 5.);
    shine = keyCol.r*lit*max(nk, 0.)*min(r2/(3.14159*den*den)*fres*.25/max(.15, nv), 6.); c += keyCol/keyCol.r*shine;
    vec3 mir = reflect(d, n); float window = smoothstep(.80, .9, dot(mir, normalize(keyDir + vec3(-.5, .25, .25))));
    c += (room(mir) + keyCol*window*1.4)*(.04 + .5*edge)*m.gloss*mix(1., open, .6);
    c = mix(c, base*(1.05 + .35*nv), clamp(m.emit, 0., 1.)) + base*max(m.emit - 1., 0.);
    if (hazeDepth > 0.) c = mix(c, haze, 1. - exp(-max(t - hazeFrom, 0.)/hazeDepth));
  }
  // the air around things that glow
  for (int i = 0; i < lightCount; i++) if (lightCol[i].w > 0.) {
    vec3 v = lightAt[i].xyz - o; float tc = dot(v, d); if (tc > t + .35) continue;
    float e = length(v - d*tc)/lightCol[i].w; c += lightCol[i].rgb*.16*exp(-e*e*1.1);
  }
  frag = vec4(min(c, vec3(5.))*share, 1.); guide = vec4(n, 6./t)*share; tint = vec4(sqrt(base), min(shine, 2.))*share;
}`;

export const PRINT = `#version 300 es
precision highp float; uniform sampler2D sum; uniform vec2 size; uniform float exposure, seed, vignette; out vec4 frag;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
void main(){
  vec3 c = texelFetch(sum, ivec2(gl_FragCoord.xy), 0).rgb*exposure; vec2 v = gl_FragCoord.xy/size - .5;
  c *= 1. - vignette*dot(v, v)*1.3;
  // colours stay as they are up to the shoulder, then bend softly to white
  vec3 x = max(c - .55, 0.); c = min(c, .55) + .45*(1. - exp(-x/.45));
  c = pow(c, vec3(1./2.2)); c = mix(c, c*c*(3. - 2.*c), .22);
  frag = vec4(c + (hash(gl_FragCoord.xy + seed) - .5)/160., 1.);
}`;

/** Takes the grain out: looks at neighbours that are the same clay, face the same way and lie as far. */
export const CALM = `#version 300 es
precision highp float; uniform sampler2D sum, guide, tint; uniform int leap; uniform float grain; out vec4 frag;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(sum, 0) - 1; vec4 c = texelFetch(sum, p, 0), g = texelFetch(guide, p, 0), a = texelFetch(tint, p, 0), s = vec4(0.); float all = 0.;
  float own = dot(c.rgb, vec3(.3, .5, .2));
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 q = clamp(p + ivec2(x, y)*leap, ivec2(0), top); vec4 c2 = texelFetch(sum, q, 0), g2 = texelFetch(guide, q, 0) - g, a2 = texelFetch(tint, q, 0) - a;
    float l = (dot(c2.rgb, vec3(.3, .5, .2)) - own)/(grain*(.25 + own));
    float w = exp(-float(x*x + y*y)*.3 - dot(g2.xyz, g2.xyz)*28. - g2.w*g2.w*900. - dot(a2.rgb, a2.rgb)*350. - a2.w*a2.w*60. - l*l);
    s += c2*w; all += w;
  }
  frag = s/all;
}`;
