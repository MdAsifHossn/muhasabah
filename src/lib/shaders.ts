/**
 * Fragment shaders (GLSL ES 1.00 / WebGL1) for the hero backgrounds. Everything is procedural: stars, Milky Way,
 * moon, dunes, aurora, water, skyline silhouettes … no images are downloaded. Each scene = COMMON + its own code.
 */
const COMMON = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uPrimary;
uniform vec3 uGold;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.3, 9.1);
    a *= 0.5;
  }
  return v;
}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}

float sdCapsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float cover(float d, float aa) {
  return 1.0 - smoothstep(-aa, aa, d);
}

vec2 rot(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

float starLayer(vec2 p, float scale, float density, float t) {
  vec2 g = p * scale;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash21(id);
  if (h < density) {
    return 0.0;
  }
  vec2 off = vec2(hash21(id + 3.1), hash21(id + 8.7)) - 0.5;
  float d = length(f - off * 0.6);
  float size = 0.035 + 0.05 * hash21(id + 5.5);
  float tw = 0.65 + 0.35 * sin(t * (1.2 + 3.0 * h) + h * 60.0);
  float core = 1.0 - smoothstep(0.0, size, d);
  return core * core * tw * (0.5 + 0.5 * hash21(id + 9.9));
}

vec3 moonLayer(vec2 p, vec2 mp, float radius, float on) {
  float dm = length(p - mp);
  float aa = 1.6 / uRes.y;
  float disc = cover(dm - radius, aa);
  float occl = cover(length(p - mp - vec2(radius * 0.42, radius * 0.12)) - radius * 0.93, aa);
  float lit = disc * (1.0 - occl);
  float tex = 0.82 + 0.28 * fbm((p - mp) / radius * 2.4 + 4.0);
  vec3 c = vec3(1.0, 0.96, 0.86) * lit * tex;
  c += vec3(0.05, 0.06, 0.09) * disc * (1.0 - lit);
  c += vec3(0.55, 0.65, 0.95) * exp(-dm / (radius * 3.2)) * 0.22;
  return c * on;
}

vec3 nightSky(vec2 uv, float aspect, float t, vec2 moonPos, float moonSize, float moonOn) {
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec3 horizon = vec3(0.07, 0.10, 0.20);
  vec3 zenith = vec3(0.008, 0.015, 0.05);
  vec3 col = mix(horizon, zenith, pow(clamp(uv.y, 0.0, 1.0), 0.6));

  vec2 q = rot(vec2(uv.x * aspect - 0.5 * aspect, uv.y - 0.55), 0.55);
  float band = exp(-(q.y * q.y) / 0.0289);
  float dust = fbm(q * vec2(2.2, 5.0) + 3.0);
  float lanes = smoothstep(0.52, 0.75, fbm(q * vec2(4.0, 9.0) + 11.0));
  vec3 mw = vec3(0.55, 0.60, 0.85) * band * (0.18 + 0.55 * dust) * (1.0 - 0.6 * lanes * band);
  mw += vec3(0.9, 0.8, 0.65) * exp(-pow(length(q - vec2(0.25, 0.0)) / 0.22, 2.0)) * 0.18 * dust;
  col += mw * 0.55;

  float s = starLayer(p, 38.0, 0.93, t) + starLayer(p + 7.0, 82.0, 0.88, t) * 0.8 + starLayer(p + 19.0, 150.0, 0.82, t) * (0.5 + 1.2 * band);
  col += vec3(0.95, 0.97, 1.0) * s * smoothstep(0.02, 0.3, uv.y);

  col += moonLayer(p, vec2(moonPos.x * aspect, moonPos.y), moonSize, moonOn);
  return col;
}

vec3 finish(vec3 col, vec2 uv, float aspect) {
  float vig = 1.0 - smoothstep(0.35, 1.25, length((uv - 0.5) * vec2(aspect * 0.8, 1.1)));
  col *= mix(0.62, 1.0, vig);
  col *= mix(0.74, 1.0, smoothstep(0.02, 0.7, uv.x));
  col = mix(col, col * (0.82 + 0.55 * uPrimary), 0.16);
  col += (hash21(gl_FragCoord.xy + vec2(fract(uTime), 0.0)) - 0.5) * 0.016;
  return clamp(col, 0.0, 1.0);
}
`;

/* ── night desert with a distant caravan ── */
const DESERT = `
float duneH(float x, float seed, float freq, float base, float amp) {
  float n = fbm(vec2(x * freq, seed));
  float s = 1.0 - abs(sin(x * freq * 2.2 + n * 3.5 + seed));
  return base + amp * (0.55 * n + 0.45 * pow(s, 1.6));
}

vec3 duneLayer(vec3 col, float x, float y, float seed, float freq, float base, float amp, vec3 sandDark, vec3 sandLit, float hazeAmt, vec3 haze, float aa, float t) {
  float h = duneH(x, seed, freq, base, amp);
  float hr = duneH(x + 0.004, seed, freq, base, amp);
  float slope = (hr - h) / 0.004;
  float mask = cover(y - h, aa);
  float facing = smoothstep(-0.2, 0.9, -slope * 3.0);
  float depth = clamp((h - y) * 6.0, 0.0, 1.0);
  float ripple = noise(vec2(x * 220.0, y * 60.0)) * 0.5 + noise(vec2(x * 90.0, y * 25.0)) * 0.5;
  vec3 sand = mix(sandDark, sandLit, facing * (0.55 + 0.45 * ripple));
  sand *= 0.65 + 0.35 * (1.0 - depth);
  sand = mix(sand, haze, hazeAmt);
  float crest = exp(-((y - h) * (y - h)) / 0.000144);
  float wind = noise(vec2(x * 60.0 - t * 0.9, y * 400.0));
  sand += sandLit * crest * smoothstep(0.62, 0.9, wind) * 0.35 * facing;
  return mix(col, sand, mask);
}

float camelSd(vec2 q, float t, float ph) {
  float sw = sin(t * 2.6 + ph);
  float d = sdCapsule(q, vec2(-0.40, 0.55), vec2(0.28, 0.55), 0.20);
  d = min(d, length(q - vec2(-0.08, 0.86)) - 0.16);
  d = min(d, sdCapsule(q, vec2(0.30, 0.62), vec2(0.50, 1.05), 0.075));
  d = min(d, sdCapsule(q, vec2(0.50, 1.05), vec2(0.68, 0.98), 0.07));
  d = min(d, sdCapsule(q, vec2(-0.30, 0.46), vec2(-0.30 + 0.12 * sw, 0.02), 0.045));
  d = min(d, sdCapsule(q, vec2(-0.18, 0.46), vec2(-0.18 - 0.12 * sw, 0.02), 0.045));
  d = min(d, sdCapsule(q, vec2(0.12, 0.46), vec2(0.12 - 0.12 * sw, 0.02), 0.045));
  d = min(d, sdCapsule(q, vec2(0.22, 0.46), vec2(0.22 + 0.12 * sw, 0.02), 0.045));
  return d;
}

float riderSd(vec2 q) {
  float d = sdCapsule(q, vec2(-0.08, 1.02), vec2(-0.08, 1.30), 0.07);
  d = min(d, length(q - vec2(-0.08, 1.40)) - 0.065);
  return d;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  vec2 par = uMouse * 0.006;
  vec3 col = nightSky(uv + par * 0.3, aspect, t, vec2(0.80, 0.74), 0.045, 1.0);
  float x = uv.x * aspect + par.x * 2.0;
  float y = uv.y;
  float aa = 1.5 / uRes.y;
  vec3 haze = vec3(0.07, 0.10, 0.19);
  vec3 darkSand = vec3(0.045, 0.05, 0.085);
  vec3 litSand = vec3(0.55, 0.47, 0.40);

  col = duneLayer(col, x, y, 1.7, 1.6, 0.30, 0.10, darkSand, litSand * 0.7, 0.55, haze, aa, t);
  col = duneLayer(col, x, y, 4.3, 2.1, 0.22, 0.12, darkSand, litSand * 0.85, 0.30, haze, aa, t);

  float travel = fract(t * 0.010);
  float baseX = -0.3 + travel * (aspect + 0.7);
  float camScale = 0.030;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float cx = baseX - fi * 0.085;
    float cy = duneH(cx, 4.3, 2.1, 0.22, 0.12) + 0.002;
    vec2 q = (vec2(x, y) - vec2(cx, cy)) / camScale;
    float d = camelSd(q, t, fi * 1.7);
    if (i == 0) {
      d = min(d, riderSd(q));
    }
    float m = cover(d, aa / camScale);
    vec3 sil = mix(vec3(0.012, 0.014, 0.025), haze, 0.28);
    col = mix(col, sil, m);
  }

  col = duneLayer(col, x, y, 8.9, 2.6, 0.08, 0.13, darkSand * 0.7, litSand, 0.0, haze, aa, t);
  gl_FragColor = vec4(finish(col, uv, aspect), 1.0);
}
`;

/* ── Milky Way over mountains, shooting stars ── */
const MILKY = `
float shoot(vec2 p, float t, float seed) {
  float period = 9.0 + seed * 5.0;
  float tt = (t + seed * 17.0) / period;
  float ph = fract(tt);
  float dur = 0.06;
  if (ph > dur) {
    return 0.0;
  }
  float k = ph / dur;
  float r = hash21(vec2(seed, floor(tt)));
  vec2 a = vec2(0.15 + r * 1.1, 0.78 + 0.15 * seed);
  vec2 dir = normalize(vec2(1.0, -0.45));
  vec2 head = a + dir * k * 0.55;
  float along = dot(p - head, -dir);
  float across = length((p - head) + dir * along);
  float line = exp(-across * across * 220000.0) * step(0.0, along) * step(along, 0.16) * (1.0 - along / 0.16);
  float glow = exp(-length(p - head) * 160.0);
  return (line * 0.9 + glow) * (1.0 - k);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  vec2 par = uMouse * 0.008;
  vec3 col = nightSky(uv + par * 0.4, aspect, t, vec2(0.84, 0.80), 0.038, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);
  col += vec3(0.95, 0.97, 1.0) * (shoot(p, t, 0.0) + shoot(p, t, 1.0) * 0.9 + shoot(p, t, 2.0) * 0.8);

  float x = uv.x * aspect + par.x * 3.0;
  float aa = 1.5 / uRes.y;
  float farR = 0.17 + 0.12 * fbm(vec2(x * 1.6, 2.0)) + 0.05 * fbm(vec2(x * 6.0, 8.0));
  float nearR = 0.09 + 0.10 * fbm(vec2(x * 2.4 + 9.0, 5.0)) + 0.04 * fbm(vec2(x * 9.0, 3.0));
  vec3 haze = vec3(0.06, 0.09, 0.17);
  col = mix(col, haze * 0.55, cover(uv.y - farR, aa));
  col = mix(col, vec3(0.006, 0.010, 0.018), cover(uv.y - nearR, aa));
  gl_FragColor = vec4(finish(col, uv, aspect), 1.0);
}
`;

/* ── twilight over a mosque skyline ── */
const MOSQUE = `
vec3 twilightSky(vec2 uv, float aspect, float t) {
  float y = uv.y;
  vec3 glow = vec3(0.95, 0.52, 0.30);
  vec3 mid = vec3(0.50, 0.28, 0.44);
  vec3 top = vec3(0.04, 0.08, 0.20);
  vec3 col = mix(glow, mid, smoothstep(0.10, 0.38, y));
  col = mix(col, top, smoothstep(0.30, 0.85, y));
  vec2 sp = vec2(0.55 * aspect, 0.05);
  float sd = length(vec2(uv.x * aspect, y * 1.5) - vec2(sp.x, sp.y * 1.5));
  col += vec3(1.0, 0.62, 0.32) * exp(-sd * 2.6) * 0.55;
  float c = fbm(vec2(uv.x * aspect * 2.0 + t * 0.01, y * 6.0));
  float cloudMask = smoothstep(0.5, 0.8, c) * (1.0 - smoothstep(0.1, 0.55, y)) * smoothstep(0.08, 0.2, y);
  col = mix(col, col * 1.25 + vec3(0.12, 0.05, 0.05), cloudMask * 0.35);
  vec2 p = vec2(uv.x * aspect, y);
  float s = starLayer(p, 60.0, 0.9, t) + starLayer(p + 5.0, 120.0, 0.86, t) * 0.7;
  col += vec3(1.0) * s * smoothstep(0.35, 0.8, y);
  col += moonLayer(p, vec2(0.78 * aspect, 0.74), 0.04, smoothstep(0.3, 0.7, y));
  return col;
}

float minaret(vec2 q, float x0, float h) {
  float cy = (0.10 + h - 0.06) * 0.5;
  float hy = (h - 0.16) * 0.5;
  float d = sdBox(q - vec2(x0, cy), vec2(0.012, hy));
  d = min(d, sdBox(q - vec2(x0, h - 0.10), vec2(0.022, 0.006)));
  float k = clamp((q.y - (h - 0.06)) / 0.10, 0.0, 1.0);
  float w = 0.016 * (1.0 - k);
  float dc = abs(q.x - x0) - w;
  dc = max(dc, max((h - 0.06) - q.y, q.y - (h + 0.04)));
  d = min(d, dc);
  d = min(d, sdCapsule(q, vec2(x0, h + 0.04), vec2(x0, h + 0.075), 0.003));
  return d;
}

float dome(vec2 q, vec2 c, vec2 r) {
  vec2 dq = q - c;
  float e = (length(dq / r) - 1.0) * min(r.x, r.y);
  return max(e, -dq.y);
}

float skylineSd(vec2 q) {
  float d = q.y - 0.10;
  d = min(d, sdBox(q - vec2(-0.50, 0.17), vec2(0.34, 0.07)));
  d = min(d, dome(q, vec2(-0.50, 0.24), vec2(0.16, 0.17)));
  d = min(d, sdCapsule(q, vec2(-0.50, 0.40), vec2(-0.50, 0.45), 0.004));
  d = min(d, dome(q, vec2(-0.74, 0.24), vec2(0.07, 0.075)));
  d = min(d, dome(q, vec2(-0.26, 0.24), vec2(0.07, 0.075)));
  d = min(d, minaret(q, -0.88, 0.50));
  d = min(d, minaret(q, -0.12, 0.44));
  float cell = floor(q.x * 14.0);
  float bh = 0.10 + 0.09 * hash21(vec2(cell, 1.7));
  float inCity = step(q.x, -1.0);
  d = min(d, (q.y - bh) + (1.0 - inCity) * 1.0);
  return d;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  vec3 col = twilightSky(uv, aspect, t);

  float z = max(1.0, 1.4 / aspect);
  vec2 q = vec2((uv.x - 1.0) * aspect, uv.y) * z;
  float aa = 1.5 / uRes.y * z;
  float d = skylineSd(q);
  float m = cover(d, aa);
  vec3 sil = vec3(0.028, 0.020, 0.042);
  sil = mix(sil, vec3(0.30, 0.14, 0.14), smoothstep(0.25, 0.0, q.y) * 0.25);
  col = mix(col, sil, m);

  float inCity = step(q.x, -1.0);
  float cell = floor(q.x * 14.0);
  float bh = 0.10 + 0.09 * hash21(vec2(cell, 1.7));
  vec2 wc = floor(vec2(q.x * 60.0, q.y * 60.0));
  float lit = step(0.86, hash21(wc)) * step(q.y, bh - 0.012) * step(0.115, q.y) * inCity;
  float flick = 0.75 + 0.25 * sin(t * 1.3 + hash21(wc) * 40.0);
  col += vec3(1.0, 0.72, 0.38) * lit * flick * 0.55;
  vec2 mw = floor(vec2(q.x * 90.0, q.y * 90.0));
  float hallLit = step(0.9, hash21(mw)) * step(abs(q.x + 0.5), 0.30) * step(q.y, 0.23) * step(0.11, q.y);
  col += vec3(1.0, 0.78, 0.45) * hallLit * 0.5;
  gl_FragColor = vec4(finish(col, uv, aspect), 1.0);
}
`;

/* ── aurora over dark ridges ── */
const AURORA = `
vec3 auroraLayer(vec2 uv, float aspect, float t, float fi) {
  float x = uv.x * aspect;
  float wave = sin(x * 1.7 + t * 0.12 + fi * 2.1) * 0.5 + sin(x * 3.9 - t * 0.17 + fi) * 0.25 + fbm(vec2(x * 1.3 + fi * 5.0, t * 0.05)) * 0.6;
  float y0 = 0.50 + 0.06 * fi + 0.08 * wave;
  float dy = uv.y - y0;
  float spread = dy > 0.0 ? 3.2 : 11.0;
  float body = exp(-(dy * dy * spread * spread));
  float rays = pow(noise(vec2(x * 70.0 + fi * 9.0, t * 0.15)), 2.2);
  float inten = body * (0.35 + 0.9 * rays) * smoothstep(0.0, 0.25, uv.y - 0.2);
  vec3 c = mix(vec3(0.10, 0.95, 0.55), vec3(0.45, 0.30, 0.95), smoothstep(0.0, 0.35, dy));
  return c * inten;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  vec3 col = nightSky(uv, aspect, t, vec2(0.5, 0.5), 0.03, 0.0);
  col += (auroraLayer(uv, aspect, t, 0.0) + auroraLayer(uv, aspect, t, 1.0) * 0.8 + auroraLayer(uv, aspect, t, 2.0) * 0.6) * 0.55;
  float x = uv.x * aspect;
  float aa = 1.5 / uRes.y;
  float ridge = 0.14 + 0.10 * fbm(vec2(x * 2.2, 4.0)) + 0.05 * fbm(vec2(x * 7.0, 9.0));
  col = mix(col, vec3(0.005, 0.010, 0.015), cover(uv.y - ridge, aa));
  gl_FragColor = vec4(finish(col, uv, aspect), 1.0);
}
`;

/* ── moonlit sea ── */
const OCEAN = `
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  float horizon = 0.42;
  vec2 mp = vec2(0.72, 0.70);
  vec3 col;
  if (uv.y > horizon) {
    col = nightSky(uv, aspect, t, mp, 0.05, 1.0);
    col = mix(col, vec3(0.10, 0.14, 0.26), exp(-(uv.y - horizon) * 14.0) * 0.8);
  } else {
    float yy = horizon - uv.y;
    float z = 1.0 / (yy + 0.035);
    vec2 wp = vec2((uv.x - 0.5) * aspect * z * 0.9, z * 1.6 - t * 0.35);
    float n = fbm(wp * 1.3);
    float n2 = fbm(wp * 3.1 + vec2(t * 0.2, 0.0));
    float ripple = n * 0.6 + n2 * 0.4;
    vec3 water = mix(vec3(0.015, 0.03, 0.06), vec3(0.05, 0.09, 0.17), exp(-yy * 6.0));
    float dx = (uv.x - mp.x) * aspect;
    float width = 0.03 + yy * 0.25;
    float streak = exp(-dx * dx / (width * width));
    float glit = pow(clamp(ripple * 1.5 - 0.35, 0.0, 1.0), 3.0);
    water += vec3(1.0, 0.93, 0.78) * streak * (0.10 + 1.6 * glit) * exp(-yy * 2.0);
    water = mix(water, vec3(0.10, 0.14, 0.26), exp(-yy * 25.0) * 0.7);
    col = water;
  }
  gl_FragColor = vec4(finish(col, uv, aspect), 1.0);
}
`;

/* ── golden light (rays + drifting dust) ── */
const GOLD = `
float bokeh(vec2 p, float scale, float speed, float t, float seed) {
  vec2 g = p * scale + vec2(0.0, -t * speed);
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash21(id + seed);
  vec2 off = vec2(hash21(id + seed + 2.3), hash21(id + seed + 6.1)) - 0.5;
  float r = 0.06 + 0.16 * h;
  float d = length(f - off * 0.5);
  float tw = 0.6 + 0.4 * sin(t * (0.6 + h * 2.0) + h * 30.0);
  return (1.0 - smoothstep(r * 0.55, r, d)) * step(0.55, h) * tw * (0.35 + 0.65 * h);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec3 gold = mix(uGold, vec3(1.0, 0.82, 0.45), 0.35);
  vec3 bg = mix(vec3(0.030, 0.022, 0.018), vec3(0.010, 0.012, 0.020), uv.y);
  vec2 src = vec2(0.82 * aspect, 1.12) + uMouse * 0.02;
  vec2 d = p - src;
  float r = length(d);
  float ang = atan(d.y, d.x);
  float wob = fbm(vec2(ang * 2.5, t * 0.04)) * 3.0;
  float rays = pow(0.5 + 0.5 * sin(ang * 22.0 + wob + t * 0.05), 5.0);
  rays *= 0.5 + 0.5 * sin(ang * 7.0 - t * 0.03 + wob);
  rays *= exp(-r * 1.1);
  vec3 col = bg + gold * rays * 0.55 + gold * exp(-r * 2.6) * 0.65 + vec3(1.0, 0.95, 0.85) * exp(-r * 9.0) * 0.4;
  float light = 0.25 + 1.5 * rays + 1.2 * exp(-r * 1.5);
  float dustSum = bokeh(p, 7.0, 0.05, t, 0.0) * 0.9 + bokeh(p, 13.0, 0.08, t, 11.0) * 0.7 + bokeh(p, 24.0, 0.12, t, 23.0) * 0.5;
  col += gold * dustSum * light * 0.5;
  gl_FragColor = vec4(finish(col, uv, aspect), 1.0);
}
`;

const VERTEX = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const SHADERS = {
  vertex: VERTEX,
  "night-desert": COMMON + DESERT,
  "milky-way": COMMON + MILKY,
  "twilight-mosque": COMMON + MOSQUE,
  aurora: COMMON + AURORA,
  ocean: COMMON + OCEAN,
  "golden-light": COMMON + GOLD,
} as const;

export type ShaderSceneId = Exclude<keyof typeof SHADERS, "vertex">;
