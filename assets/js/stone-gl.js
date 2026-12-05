/* ==========================================================================
   Al Kawakeb — Living Stone (WebGL)
   A small procedural stone library rendered in a fragment shader.
   Used live for the hero slab, and (offline) to pre-render the stone
   swatches in assets/img/stones so the whole site shares one look.
   ========================================================================== */
(function (global) {
  'use strict';

  // Index of each stone inside the shader
  var STONE_INDEX = {
    'black-galaxy': 0,
    'absolute-black': 1,
    'tan-brown': 2,
    'steel-grey': 3,
    'kashmir-white': 4,
    'calacatta': 5,
    'carrara': 6,
    'crema-marfil': 7,
    'emperador-dark': 8,
    'nero-marquina': 9,
    // names used by the current collection
    'black-marquino': 9,
    'calacatta-gold': 5
  };

  var VERT = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }'
  ].join('\n');

  var FRAG = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 uRes;',
    'uniform float uTime;',
    'uniform vec2 uLight;',
    'uniform float uLightI;',
    'uniform float uA;',
    'uniform float uB;',
    'uniform float uMix;',
    'uniform float uScale;',
    'uniform float uGloss;',
    'uniform float uVig;',
    'uniform float uFlow;',
    'varying vec2 vUv;',

    /* ---------- noise ---------- */
    'vec3 permute(vec3 x){ return mod(((x*34.0)+1.0)*x, 289.0); }',
    'float snoise(vec2 v){',
    '  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);',
    '  vec2 i = floor(v + dot(v, C.yy));',
    '  vec2 x0 = v - i + dot(i, C.xx);',
    '  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);',
    '  vec4 x12 = x0.xyxy + C.xxzz;',
    '  x12.xy -= i1;',
    '  i = mod(i, 289.0);',
    '  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));',
    '  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);',
    '  m = m*m; m = m*m;',
    '  vec3 x = 2.0 * fract(p * C.www) - 1.0;',
    '  vec3 h = abs(x) - 0.5;',
    '  vec3 ox = floor(x + 0.5);',
    '  vec3 a0 = x - ox;',
    '  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);',
    '  vec3 g;',
    '  g.x = a0.x * x0.x + h.x * x0.y;',
    '  g.yz = a0.yz * x12.xz + h.yz * x12.yw;',
    '  return 130.0 * dot(m, g);',
    '}',
    'float fbm(vec2 p){ float s = 0.0; float a = 0.5; for (int i = 0; i < 5; i++){ s += a * snoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }',
    'float fbm3(vec2 p){ float s = 0.0; float a = 0.5; for (int i = 0; i < 3; i++){ s += a * snoise(p); p = p * 2.07 + vec2(3.1, 7.7); a *= 0.5; } return s; }',
    'float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
    'vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }',
    // x: cell random, y: F2-F1 (edge distance), z: F1
    'vec3 voronoi(vec2 p){',
    '  vec2 n = floor(p); vec2 f = fract(p);',
    '  float f1 = 8.0; float f2 = 8.0; vec2 cid = vec2(0.0);',
    '  for (int j = -1; j <= 1; j++){ for (int i = -1; i <= 1; i++){',
    '    vec2 g = vec2(float(i), float(j));',
    '    vec2 o = hash22(n + g);',
    '    vec2 r = g + o - f;',
    '    float d = dot(r, r);',
    '    if (d < f1){ f2 = f1; f1 = d; cid = n + g; } else if (d < f2){ f2 = d; }',
    '  }}',
    '  return vec3(hash12(cid), sqrt(f2) - sqrt(f1), sqrt(f1));',
    '}',
    // marble vein mask (0..1): ridges of domain-warped noise
    'float veins(vec2 p, float freq, float sharp){',
    '  vec2 t = vec2(uTime * 0.010 * uFlow, -uTime * 0.006 * uFlow);',
    '  vec2 q = p + vec2(fbm3(p * 0.9 + t), fbm3(p * 0.9 + vec2(5.2, 1.3) - t)) * 1.35;',
    '  float r = 1.0 - abs(snoise(q * freq));',
    '  return pow(clamp(r, 0.0, 1.0), sharp);',
    '}',

    /* ---------- helpers ---------- */
    'mat2 rot(float a){ float c = cos(a); float s = sin(a); return mat2(c, s, -s, c); }',
    'float n01(vec2 p){ return 0.5 + 0.5 * snoise(p); }',
    // Ridged multifractal: each finer octave is weighted by the coarser one, so thin
    // veins branch off the main veins instead of forming closed contour loops.
    'float ridged(vec2 q, float gain){',
    '  float sum = 0.0; float amp = 1.0; float prev = 1.0; float norm = 0.0;',
    '  for (int i = 0; i < 4; i++){',
    '    float n = 1.0 - abs(snoise(q));',
    '    n *= n;',
    '    sum += n * amp * prev;',
    '    norm += amp;',
    '    prev = clamp(n * 1.25, 0.0, 1.0);',
    '    q = q * 2.07 + vec2(3.1, 1.7);',
    '    amp *= gain;',
    '  }',
    '  return sum / norm;',
    '}',
    // Anisotropic, domain-warped vein field (1 on a vein, falls off around it).
    'float veinR(vec2 p, float ang, float freq, float stretch, float warp, vec2 seed, float gain){',
    '  vec2 fl = vec2(uTime * 0.010, -uTime * 0.007) * uFlow;',
    '  vec2 q = rot(ang) * p;',
    '  q = vec2(q.x * freq, q.y * freq * stretch) + seed;',
    '  q += warp * vec2(fbm3(q * 0.30 + fl), fbm3(q * 0.30 + vec2(5.2, 1.3) - fl));',
    '  return ridged(q, gain);',
    '}',
    // Smooth anisotropic vein field with a little high-frequency jag; veins on n = 0.
    'float veinZ(vec2 p, float ang, float freq, float stretch, float warp, float jag, vec2 seed){',
    '  vec2 fl = vec2(uTime * 0.010, -uTime * 0.007) * uFlow;',
    '  vec2 q = rot(ang) * p;',
    '  q = vec2(q.x * freq, q.y * freq * stretch) + seed;',
    '  q += warp * vec2(fbm3(q * 0.28 + fl), fbm3(q * 0.28 + vec2(5.2, 1.3) - fl));',
    '  q += jag * vec2(snoise(q * 3.4 + 1.1), snoise(q * 3.4 + 6.7));',
    '  return snoise(q);',
    '}',
    // Distance (in pixels) from the zero set of n; fq is only used without derivatives.
    'float zdist(float n, float fq){',
    '#if HAS_DERIV',
    '  float g = length(vec2(dFdx(n), dFdy(n))) + 1e-6;',
    '#else',
    '  float g = 1.7 * fq * uScale / uRes.y;',
    '#endif',
    '  return abs(n) / g;',
    '}',
    // Exact distance to the nearest Voronoi border (after Inigo Quilez).
    // x: border distance, yz: border normal, w: random value shared by both cells of that border.
    'vec4 vborder(vec2 x, out float cell){',
    '  vec2 n = floor(x); vec2 f = fract(x);',
    '  vec2 mg = vec2(0.0); vec2 mr = vec2(0.0); float md = 8.0;',
    '  for (int j = -1; j <= 1; j++){ for (int i = -1; i <= 1; i++){',
    '    vec2 g = vec2(float(i), float(j));',
    '    vec2 r = g + 0.12 + 0.76 * hash22(n + g) - f;',
    '    float d = dot(r, r);',
    '    if (d < md){ md = d; mr = r; mg = g; }',
    '  }}',
    '  md = 8.0; vec2 nb = vec2(0.0, 1.0); vec2 gb = mg + vec2(1.0, 0.0);',
    '  for (int j = -1; j <= 1; j++){ for (int i = -1; i <= 1; i++){',
    '    vec2 g = mg + vec2(float(i), float(j));',
    '    vec2 r = g + 0.12 + 0.76 * hash22(n + g) - f;',
    '    vec2 dr = r - mr;',
    '    if (dot(dr, dr) > 0.00001){',
    '      vec2 nn = normalize(dr);',
    '      float d = dot(0.5 * (mr + r), nn);',
    '      if (d < md){ md = d; nb = nn; gb = g; }',
    '    }',
    '  }}',
    '  vec2 ca = n + mg; vec2 cb = n + gb;',
    '  cell = hash12(ca + 0.37);',
    '  return vec4(md, nb, hash12(ca + cb + abs(ca - cb) * 7.31 + 0.11));',
    '}',
    // Vein profile: crisp core with a feathered edge; fades out once thinner than a pixel,
    // so veins taper to a point instead of stopping abruptly.
    'float vein(float d, float w, float px){',
    '  return (1.0 - smoothstep(w * 0.72, w + px * 0.9, d)) * clamp(w / px, 0.0, 1.0);',
    '}',
    // A long meandering vein: the curve y = f(x) in a rotated frame, with a little jaggedness.
    // x: distance to the curve in device pixels, y: position along the vein.
    'float sweepF(float x, float y0, float amp, vec2 seed){',
    '  return y0 + amp * (snoise(vec2(x * 1.1, seed.x)) + 0.45 * snoise(vec2(x * 3.1, seed.y)) + 0.16 * snoise(vec2(x * 8.7, seed.x + 4.0)));',
    '}',
    'vec2 sweep(vec2 p, float ang, float y0, float amp, vec2 seed){',
    '  vec2 q = rot(ang) * p;',
    '  q += 0.012 * vec2(snoise(q * 6.0 + seed), snoise(q * 6.0 + seed + 3.7));',
    '  float f = sweepF(q.x, y0, amp, seed);',
    '  float s = (sweepF(q.x + 0.004, y0, amp, seed) - f) / 0.004;',
    '  return vec2(abs(q.y - f) / sqrt(1.0 + s * s) * uRes.y / uScale, q.x);',
    '}',
    // Crack-network veins on a stretched, domain-warped Voronoi field.
    // x: distance to the vein centre-line in device pixels, y: same distance in cell units,
    // z: random per vein segment, w: random per cell.
    'vec4 crack(vec2 p, float ang, float freq, float stretch, float warp, float jag, vec2 seed){',
    '  vec2 fl = vec2(uTime * 0.010, -uTime * 0.007) * uFlow;',
    '  vec2 q = rot(ang) * p;',
    '  q = vec2(q.x * freq, q.y * freq * stretch) + seed;',
    '  q += warp * vec2(fbm3(q * 0.35 + fl), fbm3(q * 0.35 + vec2(5.2, 1.3) - fl));',
    '  q += jag * vec2(snoise(q * 3.1 + 1.7), snoise(q * 3.1 + 8.3));',
    '  float cell;',
    '  vec4 b = vborder(q, cell);',
    '#if HAS_DERIV',
    '  float g = length(vec2(dot(dFdx(q), b.yz), dot(dFdy(q), b.yz))) + 1e-6;',
    '#else',
    '  float g = freq * uScale / uRes.y * length(vec2(b.y, b.z * stretch));',
    '#endif',
    '  return vec4(b.x / g, b.x, b.w, cell);',
    '}',
    // Organic crystal field: voronoi on lightly warped coordinates (rough grain edges).
    // x: cell random, y: distance to boundary, z: distance to cell centre
    'vec3 grains(vec2 p, float f, float warp, float seed){',
    '  vec2 q = p * f;',
    '  q += warp * vec2(snoise(q * 2.3 + seed), snoise(q * 2.3 + seed + 7.3));',
    '  return voronoi(q);',
    '}',

    /* ---------- granites ---------- */
    'vec3 stoneGalaxy(vec2 p, float spark){',
    '  vec3 col = vec3(0.028, 0.028, 0.032);',
    '  col += fbm3(p * 0.9) * 0.010;',
    '  vec3 v1 = voronoi(p * 34.0);',
    '  col += (v1.x - 0.5) * 0.020;',
    '  col -= smoothstep(0.06, 0.0, v1.y) * 0.008;',
    '  float tw = 0.55 + 0.45 * sin(uTime * 2.4 + v1.x * 80.0);',
    '  vec3 v2 = voronoi(p * 44.0 + 7.3);',
    '  float rad = 0.10 + 0.24 * fract(v2.x * 13.7);',
    '  float d2 = v2.z + 0.09 * snoise(p * 160.0);',
    '  float fl = step(0.80, v2.x) * smoothstep(rad, rad * 0.5, d2);',
    '  vec3 bronze = mix(vec3(0.38, 0.27, 0.15), vec3(0.84, 0.66, 0.40), fract(v2.x * 7.13));',
    '  float tw2 = 0.55 + 0.45 * sin(uTime * 2.1 + v2.x * 97.0);',
    '  col = mix(col, bronze * (0.70 + spark * 1.8 * tw2), fl);',
    '  vec3 v3 = voronoi(p * 96.0 + 3.1);',
    '  float fl2 = step(0.86, v3.x) * smoothstep(0.26, 0.1, v3.z + 0.08 * snoise(p * 260.0));',
    '  col = mix(col, vec3(0.36, 0.27, 0.16) * (0.75 + spark * 1.6 * tw), fl2 * 0.9);',
    '  return col;',
    '}',
    'vec3 stoneAbsolute(vec2 p){',
    '  vec3 col = vec3(0.036, 0.036, 0.039);',
    '  vec3 v = voronoi(p * 60.0);',
    '  col += (v.x - 0.5) * 0.016;',
    '  col += fbm3(p * 1.3) * 0.008;',
    '  return col;',
    '}',
    'vec3 stoneTan(vec2 p){',
    '  vec3 m = grains(p, 92.0, 0.10, 8.0);',
    '  vec3 c;',
    '  if (m.x < 0.58) c = vec3(0.030, 0.028, 0.026);',
    '  else if (m.x < 0.86) c = mix(vec3(0.10, 0.062, 0.045), vec3(0.18, 0.115, 0.080), fract(m.x * 17.0));',
    '  else c = vec3(0.24, 0.225, 0.21);',
    '  c *= 0.78 + 0.44 * n01(p * 260.0 + m.x * 31.0);',
    '  c *= 0.82 + 0.18 * smoothstep(0.0, 0.10, m.y);',
    '  vec3 b = grains(p, 17.0, 0.10, 3.0);',
    '  float rr = b.z + 0.08 * snoise(p * 70.0 + b.x * 9.0) + 0.04 * snoise(p * 210.0);',
    '  float big = step(b.x, 0.50) * smoothstep(0.42, 0.35, rr);',
    '  vec3 feld = mix(vec3(0.26, 0.115, 0.072), vec3(0.45, 0.215, 0.125), fract(b.x * 13.1));',
    '  feld *= 0.80 + 0.30 * n01(p * 120.0 + b.x * 20.0);',
    '  feld = mix(feld, vec3(0.035, 0.03, 0.028), step(0.80, n01(p * 240.0 + b.x * 5.0)) * 0.7);',
    '  c = mix(c, feld, big);',
    '  c *= 0.93 + 0.09 * fbm3(p * 2.2);',
    '  return c;',
    '}',
    'vec3 stoneSteel(vec2 p){',
    '  vec3 g = grains(p, 96.0, 0.10, 1.0);',
    '  float r = g.x; vec3 c;',
    '  if (r < 0.40) c = vec3(0.040, 0.040, 0.045);',
    '  else if (r < 0.72) c = vec3(0.17, 0.17, 0.185);',
    '  else if (r < 0.91) c = vec3(0.27, 0.27, 0.29);',
    '  else c = vec3(0.46, 0.46, 0.48);',
    '  c *= 0.80 + 0.36 * n01(p * 260.0 + r * 40.0);',
    '  c *= 0.84 + 0.16 * smoothstep(0.0, 0.12, g.y);',
    '  vec3 s = grains(p, 190.0, 0.10, 5.0);',
    '  float sd = s.z + 0.08 * snoise(p * 520.0);',
    '  c = mix(c, vec3(0.60, 0.60, 0.62), step(0.94, s.x) * smoothstep(0.32, 0.16, sd) * 0.85);',
    '  c *= 0.90 + 0.12 * fbm3(p * 2.0);',
    '  return c;',
    '}',
    'vec3 stoneKashmir(vec2 p){',
    '  vec3 g = grains(p, 58.0, 0.10, 2.0);',
    '  vec3 c = mix(vec3(0.888, 0.874, 0.840), vec3(0.950, 0.940, 0.912), g.x);',
    '  c = mix(c, vec3(0.80, 0.795, 0.78), step(0.84, fract(g.x * 7.3)) * 0.55);',
    '  c *= 0.95 + 0.06 * n01(p * 200.0 + g.x * 20.0);',
    '  c *= 0.965 + 0.035 * smoothstep(0.0, 0.10, g.y);',
    '  c *= 0.97 + 0.05 * fbm3(p * 1.6 + 4.0);',
    '  vec3 s = grains(p, 120.0, 0.12, 6.0);',
    '  float cluster = smoothstep(-0.1, 0.45, fbm3(p * 4.0 + 3.0));',
    '  float fleck = step(0.80, s.x) * smoothstep(0.40, 0.22, s.z + 0.10 * snoise(p * 420.0)) * cluster;',
    '  c = mix(c, mix(vec3(0.13, 0.125, 0.12), vec3(0.40, 0.39, 0.38), fract(s.x * 17.0)), fleck);',
    '  vec3 t = voronoi(p * 44.0 + 11.0);',
    '  float garnet = step(0.94, t.x) * smoothstep(0.14, 0.07, t.z + 0.03 * snoise(p * 500.0));',
    '  c = mix(c, vec3(0.44, 0.12, 0.13), garnet * 0.85);',
    '  return c;',
    '}',

    /* ---------- marbles ---------- */
    'vec3 stoneCalacatta(vec2 p){',
    '  float px = uRes.y / 900.0;',
    '  vec3 base = vec3(0.962, 0.957, 0.940);',
    '  base -= vec3(0.022, 0.024, 0.030) * smoothstep(-0.1, 0.9, fbm(p * 1.4 + 3.1));',
    // two dominant veins, each with a thin companion strand that drifts in and out
    '  vec2 s1 = sweep(p, 0.95, 0.30, 0.11, vec2(1.7, 9.2));',
    '  vec2 s1b = sweep(p, 0.95, 0.33, 0.12, vec2(1.7, 9.2));',
    '  vec2 s2 = sweep(p, 0.80, 0.86, 0.13, vec2(5.3, 2.1));',
    '  vec2 s2b = sweep(p, 0.80, 0.835, 0.14, vec2(5.3, 2.1));',
    '  float w1 = px * (0.6 + 15.0 * smoothstep(0.25, 0.95, n01(vec2(s1.y * 1.5, 3.3))));',
    '  float w2 = px * (0.5 + 10.0 * smoothstep(0.30, 0.95, n01(vec2(s2.y * 1.8, 7.7))));',
    '  float fray = px * 2.2 * snoise(p * 34.0) + px * 0.8 * snoise(p * 75.0);',
    '  float v1 = vein(s1.x + fray * clamp(w1 / (6.0 * px), 0.0, 1.0), w1, px);',
    '  float v2 = vein(s2.x + fray * clamp(w2 / (6.0 * px), 0.0, 1.0), w2, px);',
    '  float v1b = vein(s1b.x, px * 2.2 * smoothstep(0.35, 0.9, n01(vec2(s1b.y * 2.4, 1.1))), px);',
    '  float v2b = vein(s2b.x, px * 1.8 * smoothstep(0.35, 0.9, n01(vec2(s2b.y * 2.7, 5.5))), px);',
    '  float near = min(s1.x, s2.x);',
    '  float halo = exp(-near / (34.0 * px)) * 0.8 + exp(-near / (110.0 * px)) * 0.2;',
    // branching secondary veins and a faint hairline web
    '  vec4 c2 = crack(p, 0.55, 3.6, 1.6, 0.5, 0.08, vec2(7.1, 2.9));',
    '  float t2 = smoothstep(0.30, 0.90, n01(p * 2.6 + 1.0)) * (0.35 + 0.65 * exp(-near / (160.0 * px)));',
    '  float sec = vein(c2.x, px * 3.0 * t2 * c2.z, px);',
    '  vec4 c3 = crack(p, 1.20, 8.0, 1.3, 0.7, 0.10, vec2(3.3, 8.1));',
    '  float hair = vein(c3.x, px * 1.1 * c3.z * smoothstep(0.45, 0.9, n01(p * 3.4 + 6.0)), px);',
    '  vec3 grey = mix(vec3(0.52, 0.42, 0.27), vec3(0.72, 0.58, 0.36), n01(p * 2.6 + 4.0));',
    '  vec3 col = mix(base, vec3(0.885, 0.835, 0.73), halo * 0.42);',
    '  col = mix(col, vec3(0.70, 0.68, 0.64), hair * 0.16);',
    '  col = mix(col, vec3(0.68, 0.60, 0.48), sec * 0.50);',
    '  col = mix(col, grey * 1.12, max(v1b, v2b) * 0.70);',
    '  col = mix(col, grey, max(v1, v2) * 0.94);',
    '  return col;',
    '}',
    'vec3 stoneCarrara(vec2 p){',
    '  vec3 base = vec3(0.888, 0.893, 0.898);',
    '  base -= vec3(0.055, 0.050, 0.045) * smoothstep(-0.1, 0.9, fbm(p * 1.6 + 1.0));',
    '  base += 0.016 * snoise(p * 9.0);',
    '  float r1 = veinR(p, 0.75, 2.2, 2.0, 1.3, vec2(1.0, 4.0), 0.60);',
    '  float pres = smoothstep(-0.4, 0.4, fbm3(p * 0.8 + 5.0));',
    '  float soft = smoothstep(0.35, 0.75, r1) * pres;',
    '  float mid = smoothstep(0.66, 0.84, r1) * pres;',
    '  float r2 = veinR(p, 0.95, 4.2, 1.6, 1.5, vec2(7.0, 3.0), 0.55);',
    '  float thin = smoothstep(0.78, 0.90, r2) * smoothstep(-0.1, 0.6, fbm3(p * 1.3));',
    '  vec3 col = mix(base, vec3(0.73, 0.75, 0.78), soft * 0.50);',
    '  col = mix(col, vec3(0.53, 0.56, 0.60), mid * 0.60);',
    '  col = mix(col, vec3(0.62, 0.64, 0.67), thin * 0.40);',
    '  return col;',
    '}',
    'vec3 stoneCrema(vec2 p){',
    '  float px = uRes.y / 900.0;',
    '  vec3 base = vec3(0.885, 0.825, 0.712);',
    '  base = mix(base, vec3(0.845, 0.775, 0.655), smoothstep(-0.2, 0.8, fbm(p * 1.8 + 2.0)) * 0.7);',
    '  base += (n01(p * 26.0) - 0.5) * 0.018;',
    '  vec4 c1 = crack(p, 1.10, 3.0, 1.3, 0.6, 0.10, vec2(2.0, 6.0));',
    '  base -= vec3(0.010, 0.012, 0.014) * c1.w;',
    '  float t1 = smoothstep(0.25, 0.85, n01(p * 2.0 + 7.0)) * smoothstep(-0.4, 0.3, fbm3(p * 0.9 + 4.0));',
    '  float w1 = px * 3.2 * t1 * c1.z;',
    '  float dark = vein(c1.x, w1, px);',
    '  float soft = exp(-c1.x / (w1 * 3.0 + 6.0 * px)) * clamp(w1 / px, 0.0, 1.0);',
    '  vec4 c2 = crack(p, 0.40, 7.0, 1.2, 0.7, 0.10, vec2(5.0, 1.0));',
    '  float t2 = smoothstep(0.35, 0.90, n01(p * 3.3 + 8.0));',
    '  float light = vein(c2.x, px * 1.6 * t2 * c2.z, px);',
    '  vec3 col = mix(base, vec3(0.80, 0.72, 0.60), soft * 0.30);',
    '  col = mix(col, vec3(0.69, 0.60, 0.47), dark * 0.60);',
    '  col = mix(col, vec3(0.955, 0.93, 0.875), light * 0.60);',
    '  return col;',
    '}',
    'vec3 stoneEmperador(vec2 p){',
    '  float px = uRes.y / 900.0;',
    '  vec3 base = mix(vec3(0.268, 0.188, 0.132), vec3(0.140, 0.094, 0.067), smoothstep(-0.35, 0.45, fbm(p * 2.2 + 1.0)));',
    '  base = mix(base, vec3(0.33, 0.24, 0.17), smoothstep(0.35, 0.85, fbm3(p * 3.2 + 6.0)) * 0.45);',
    '  base += snoise(p * 30.0) * 0.010;',
    '  vec4 c1 = crack(p, 0.90, 2.2, 1.9, 0.35, 0.09, vec2(1.0, 2.0));',
    '  base *= 0.88 + 0.24 * c1.w;',
    '  vec4 c2 = crack(p, -0.50, 5.0, 1.3, 0.6, 0.10, vec2(6.0, 3.0));',
    '  vec4 c3 = crack(p, 0.20, 10.0, 1.2, 0.8, 0.10, vec2(3.0, 9.0));',
    '  vec4 c4 = crack(p, 1.30, 19.0, 1.1, 0.9, 0.10, vec2(8.0, 1.0));',
    '  float w1 = px * 2.8 * smoothstep(0.15, 0.85, n01(p * 1.6 + 2.0));',
    '  float v1 = vein(c1.x, w1, px) * (0.50 + 0.50 * c1.z);',
    '  float h1 = exp(-c1.x / (w1 * 2.0 + 6.0 * px)) * clamp(w1 / px, 0.0, 1.0);',
    '  float v2 = vein(c2.x, px * 1.8 * smoothstep(0.2, 0.8, n01(p * 3.0 + 5.0)), px) * (0.35 + 0.65 * c2.z);',
    '  float v3 = vein(c3.x, px * 1.3 * smoothstep(0.3, 0.8, n01(p * 4.0 + 8.0)), px) * (0.25 + 0.75 * c3.z);',
    '  float v4 = vein(c4.x, px * 1.0 * smoothstep(0.4, 0.9, n01(p * 6.0 + 4.0)), px) * c4.z;',
    '  vec3 vc = mix(vec3(0.70, 0.58, 0.44), vec3(0.86, 0.78, 0.66), smoothstep(0.6, 0.9, c1.z));',
    '  vec3 col = mix(base, vec3(0.38, 0.28, 0.20), h1 * 0.40);',
    '  col = mix(col, vc, v1 * 0.88);',
    '  col = mix(col, vec3(0.66, 0.54, 0.41), v2 * 0.72);',
    '  col = mix(col, vec3(0.60, 0.49, 0.37), v3 * 0.58);',
    '  col = mix(col, vec3(0.55, 0.45, 0.34), v4 * 0.48);',
    '  return col;',
    '}',
    'vec3 stoneNero(vec2 p){',
    '  vec3 base = vec3(0.040, 0.040, 0.045) + fbm(p * 1.4) * 0.018;',
    '  float r1 = veinR(p, 0.85, 1.35, 2.7, 1.0, vec2(4.0, 0.0), 0.45);',
    '  float pres = smoothstep(-0.7, 0.0, fbm3(p * 0.7 + 1.0));',
    '  float core = smoothstep(0.58, 0.74, r1) * pres;',
    '  float halo = smoothstep(0.40, 0.70, r1) * pres;',
    '  float r2 = veinR(p, 0.55, 3.0, 2.2, 1.2, vec2(2.0, 7.0), 0.5);',
    '  float sec = smoothstep(0.70, 0.84, r2) * smoothstep(-0.2, 0.4, fbm3(p * 1.3 + 6.0));',
    '  float r3 = veinR(p, 1.10, 6.0, 1.6, 1.4, vec2(8.0, 4.0), 0.5);',
    '  float hair = smoothstep(0.78, 0.90, r3) * smoothstep(0.1, 0.7, fbm3(p * 2.0 + 2.0));',
    '  vec3 white = vec3(0.91, 0.90, 0.87);',
    '  vec3 col = mix(base, vec3(0.24, 0.24, 0.24), halo * 0.35);',
    '  col = mix(col, white, core * 0.95);',
    '  col = mix(col, white * 0.82, sec * 0.65);',
    '  col = mix(col, white * 0.66, hair * 0.40);',
    '  return col;',
    '}',

    'vec3 stone(float id, vec2 p, float spark){',
    '  if (id < 0.5) return stoneGalaxy(p, spark);',
    '  if (id < 1.5) return stoneAbsolute(p);',
    '  if (id < 2.5) return stoneTan(p);',
    '  if (id < 3.5) return stoneSteel(p);',
    '  if (id < 4.5) return stoneKashmir(p);',
    '  if (id < 5.5) return stoneCalacatta(p);',
    '  if (id < 6.5) return stoneCarrara(p);',
    '  if (id < 7.5) return stoneCrema(p);',
    '  if (id < 8.5) return stoneEmperador(p);',
    '  return stoneNero(p);',
    '}',

    'void main(){',
    '  vec2 uv = vUv;',
    '  float aspect = uRes.x / uRes.y;',
    '  vec2 p = vec2(uv.x * aspect, uv.y) * uScale;',
    '  vec2 lp = vec2(uLight.x * aspect, uLight.y);',
    '  vec2 sp = vec2(uv.x * aspect, uv.y);',
    '  float ld = distance(sp, lp);',
    '  float spark = exp(-ld * ld * 9.0) * uLightI + 0.06;',
    '  vec3 col;',
    '  float s = uv.x + (uv.y - 0.5) * 0.35;',
    '  if (uMix <= 0.0) {',
    '    col = stone(uA, p, spark);',
    '  } else {',
    '    vec3 ca = stone(uA, p, spark);',
    '    vec3 cb = stone(uB, p, spark);',
    '    float e = uMix * 1.5 - 0.2;',
    '    float k = smoothstep(e - 0.002, e + 0.002, s);',
    '    col = mix(cb, ca, k);',
    '    float edge = exp(-abs(s - e) * 260.0) * sin(clamp(uMix, 0.0, 1.0) * 3.14159);',
    '    float dust = step(0.55, hash12(floor(uv * uRes / 2.0) + floor(uTime * 24.0))) * exp(-abs(s - e) * 70.0) * sin(clamp(uMix, 0.0, 1.0) * 3.14159);',
    '    col += edge * vec3(1.0, 0.94, 0.84) * 0.95 + dust * 0.10;',
    '  }',
    // polished-surface reflections
    '  float spec = exp(-ld * ld * 7.0) * 0.10 + exp(-ld * ld * 60.0) * 0.07;',
    '  col += spec * uLightI * uGloss;',
    '  float band = uv.x * 0.55 + uv.y * 0.85 - 0.62 + (uLight.x - 0.5) * 0.18;',
    '  col += smoothstep(0.0, 0.12, band) * smoothstep(0.34, 0.12, band) * 0.035 * uGloss;',
    '  float vig = length(uv - 0.5);',
    '  col *= 1.0 - vig * vig * 0.55 * uVig;',
    '  col += (hash12(uv * uRes + fract(uTime) * 91.7) - 0.5) * 0.012;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Shader compile failed: ' + log);
    }
    return sh;
  }

  /**
   * Create a stone renderer on a canvas.
   * opts: { stone, scale, gloss, vignette, flow, dprMax, live, preserve }
   */
  function StoneRenderer(canvas, opts) {
    opts = opts || {};
    this.canvas = canvas;
    this.opts = opts;
    var attrs = { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opts.preserve, powerPreference: 'low-power' };
    var gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;

    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    var deriv = gl.getExtension('OES_standard_derivatives');
    var head = deriv ? '#extension GL_OES_standard_derivatives : enable\n#define HAS_DERIV 1\n' : '#define HAS_DERIV 0\n';
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, head + FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('Program link failed');
    gl.useProgram(prog);
    this.prog = prog;

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var names = ['uRes', 'uTime', 'uLight', 'uLightI', 'uA', 'uB', 'uMix', 'uScale', 'uGloss', 'uVig', 'uFlow'];
    this.u = {};
    for (var i = 0; i < names.length; i++) this.u[names[i]] = gl.getUniformLocation(prog, names[i]);

    this.state = {
      a: STONE_INDEX[opts.stone] || 0, b: 0, mix: 0,
      time: opts.time || 0,
      light: [0.62, 0.68], lightTarget: [0.62, 0.68],
      lightI: opts.live ? 0.35 : 0, lightITarget: opts.live ? 0.35 : 0
    };
    this.scale = opts.scale || 1;
    this.gloss = opts.gloss == null ? 1 : opts.gloss;
    this.vig = opts.vignette == null ? 0 : opts.vignette;
    this.flow = opts.flow == null ? 1 : opts.flow;
    this.dprMax = opts.dprMax || 1.5;
  }

  StoneRenderer.prototype.resize = function () {
    var c = this.canvas;
    var dpr = Math.min(global.devicePixelRatio || 1, this.dprMax);
    var w = Math.max(1, Math.round(c.clientWidth * dpr));
    var h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.gl.viewport(0, 0, c.width, c.height);
  };

  StoneRenderer.prototype.setSize = function (w, h) {
    this.canvas.width = w; this.canvas.height = h;
    this.gl.viewport(0, 0, w, h);
  };

  StoneRenderer.prototype.render = function () {
    var gl = this.gl, u = this.u, s = this.state;
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.uTime, s.time);
    gl.uniform2f(u.uLight, s.light[0], s.light[1]);
    gl.uniform1f(u.uLightI, s.lightI);
    gl.uniform1f(u.uA, s.a);
    gl.uniform1f(u.uB, s.b);
    gl.uniform1f(u.uMix, s.mix);
    gl.uniform1f(u.uScale, this.scale);
    gl.uniform1f(u.uGloss, this.gloss);
    gl.uniform1f(u.uVig, this.vig);
    gl.uniform1f(u.uFlow, this.flow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  StoneRenderer.prototype.setStone = function (key) {
    this.state.a = STONE_INDEX[key] || 0;
    this.state.mix = 0;
  };

  StoneRenderer.prototype.destroy = function () {
    var ext = this.gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
  };

  global.AKStone = {
    StoneRenderer: StoneRenderer,
    STONE_INDEX: STONE_INDEX,
    supported: function () {
      try {
        var c = document.createElement('canvas');
        return !!(global.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
      } catch (e) { return false; }
    }
  };
})(window);
