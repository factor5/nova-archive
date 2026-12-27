/* PROTOTYPE, throwaway. Theme "Sewer" (round 3): wet brick with a rusted, split pipe on it; fungus grows in the split and spreads a web over
   the brick, which tears when the pipe turns and grows back; poison green when live; a crust of hard bracket fungus, a toadstool with
   red gills, a drain and a giant mushroom; behind it a sewer tunnel with a shaft of light and a slow green stream. See engine.js. */
const RES = 200, LOW = 116, BEND = .4, PIPE = .128, LIVE = [52, 255, 58], LIVE1 = [.22, 1.35, .16], PALE = [226, 255, 132], RED = [255, 24, 12], SKY = [170, 208, 255];
const FONT = '"Arial Black","Roboto Black",Roboto,system-ui,sans-serif', mod = (v, m = 1) => ((v % m) + m) % m, bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
/* Underground: one pale shaft of daylight from above, a weak blue one from the right, a breath of green from the water. */
function env(rx, ry, ro, out) {
  const w = .1 + ro * .55, k = 1 - .55 * ro, A = 1.9 * k * bell((ry + .52 + rx * .3) / w), B = .45 * k * bell((rx - .7 + ry * .2) / w), C = .35 * k * bell((ry - .7) / (w * 1.4)), base = .05 + .13 * clamp(.4 - ry * .6);
  out[0] = base * .85 + A * .86 + B * .42 + C * .3; out[1] = base + A * .96 + B * .62 + C * .9; out[2] = base * 1.15 + A * 1.04 + B * 1 + C * .4;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
const swell = (d, w, top) => { const t = clamp(-d / w); return top * Math.sqrt(1 - (1 - t) * (1 - t)); };
const shadeOf = (m, k) => { const b = blurred(m.a, m.W, m.H, Math.round(m.res * .035)); return paint(m.res, m.w, m.h, (x, y) => [0, 3, 4, k * b[Math.min(m.H - 1, Math.floor((y + m.h / 2) * m.res)) * m.W + Math.min(m.W - 1, Math.floor((x + m.w / 2) * m.res))]]); };
/* Noise pulled about by more noise: no square patches. */
const wn = (x, y, s) => noise(x + 1.1 * noise(x * 1.3 + 7, y * 1.3 + 3, s + 50) + .35 * noise(x * 4, y * 4 + 5, s + 51), y + 1.1 * noise(x * 1.3 + 2, y * 1.3 + 8, s + 52) + .35 * noise(x * 4 + 6, y * 4, s + 53), s);
const fine = (x, y, s) => .5 * wn(x * 7 + 9, y * 7 + 9, s) + .3 * noise(x * 23 + 9, y * 23 + 9, s + 1) + .2 * noise(x * 51 + 9, y * 51 + 9, s + 2);
function rust(o, x, y, l = 1, seed = 20) {   // old iron: dark where it still holds, orange-brown where it does not
  const n = fine(x + 5, y + 5, seed), k = sstep(.3, .72, n), p = .6 * sstep(.62, .8, noise(x * 31 + 9, y * 31 + 9, seed + 5)); col(o, l * lerp(.075, .3, k), l * lerp(.064, .125, k), l * lerp(.06, .045, k), lerp(.85, .15, k), lerp(.3, .6, k)); o.h += .008 * k * n - .009 * p; if (p > 0) { o.r *= 1 - .5 * p; o.g *= 1 - .5 * p; o.b *= 1 - .4 * p; }
}
const moss = (o, x, y, k) => { if (k <= 0) return; const n = noise(x * 44 + 9, y * 44 + 9, 31), l = .02 + .055 * n; o.r = lerp(o.r, l * .8, k); o.g = lerp(o.g, l * 1.45, k); o.b = lerp(o.b, l * .42, k); o.m *= 1 - k; o.ro = lerp(o.ro, .75, k); o.h += k * (.016 + .03 * n); };

/* ---- the brick: laid across or upright, dark and wet, moss in the joints, a puddle that mirrors the shaft ---- */
function bricks(o, x, y, v, l = 1) {
  const u = v ? y : x, w = v ? x : y, row = Math.floor(w * 4 + 40), off = row % 2 ? .25 : 0, cu = Math.floor((u + off) * 2 + 20), bu = mod(u + off, .5) - .25, bw = mod(w, .25) - .125, id = hash(row, cu, 41 + v), n = fine(x, y, 43 + v * 3);
  const e = sdBox(bu, bw, .239, .114, .03) + .008 * (n - .5), wet = sstep(.5, .66, wn(x * 2.7 + 9 + v * 7, y * 2.7 + 4, 47)); o.h = -.1 + swell(e, .03, .042) + .014 * n + .012 * (id - .5);
  if (e > 0) { col(o, .012 * l, .013 * l, .013 * l, .1, .6); o.h = -.1 + .008 * n; } else { const k = l * (.02 + .026 * n + .012 * id); col(o, k * 1.18, k * .82, k * .74, .1, lerp(.5, .2, wet)); }
  if (wet > 0) { o.h = lerp(o.h, -.074, .72 * wet); o.m = lerp(o.m, .45, wet); o.ro = lerp(o.ro, .1, wet); o.r *= 1 - .5 * wet; o.g *= 1 - .3 * wet; o.b *= 1 - .15 * wet; }
  return e;
}
function brickFn(v, pit) {
  return (x, y, o) => {
    const e = sdBox(x, y, .5, .5, .03), j = bricks(o, x, y, v, pit ? .45 : 1), n = wn(x * 5 + 30, y * 5 + 30 + v * 9, 49), rim = sstep(-.05, -.005, e); o.h -= .07 * rim; o.r *= 1 - .6 * rim; o.g *= 1 - .6 * rim; o.b *= 1 - .6 * rim;
    const c = sstep(.4, .64, Math.hypot(x, y) + .2 * (n - .5)); moss(o, x, y, clamp(c * sstep(.32, .6, n) * 1.3 + .6 * sstep(-.004, .006, j) * sstep(.5, .7, n)));
    if (pit) { const r = Math.hypot(x, y * 1.15 - .1) + .1 * (n - .5), k = sstep(.46, .3, r); o.h = lerp(o.h, -.1 + .03 * noise(x * 15 + 9, y * 15 + 9, 50), k); o.r = lerp(o.r, .02, k); o.g = lerp(o.g, .006, k); o.b = lerp(o.b, .006, k); o.ro = lerp(o.ro, .16, k); lampOn(o, RED, .05 * k); }
  };
}

/* ---- the pipe: rusted iron, split open along its top, with fungus living in the split ---- */
const pipeD = (kind, x, y) => kind === 'T' ? smin(Math.abs(x), x > 0 ? Math.abs(y) : Math.hypot(x, y), .1) : wireD(kind, x, y, BEND);
const endOf = (x, y) => .5 - Math.max(Math.abs(x), Math.abs(y));
const splitW = (x, y) => { const end = endOf(x, y); return .047 + .034 * (noise(x * 13 + 9, y * 13 + 9, 52) - .5) + .022 * (noise(x * 34 + 9, y * 34 + 9, 53) - .5) - .008 * sstep(.09, .03, end); };
const pipeR = (x, y) => PIPE + .03 * sstep(.078, .066, endOf(x, y));
const pipeTop = (d, r = PIPE) => .02 + .95 * Math.sqrt(Math.max(0, r * r - d * d));
function pipeFn(kind) {
  return (x, y, o) => {
    const d = pipeD(kind, x, y), end = endOf(x, y), r = pipeR(x, y), e = d - r; o.pd = d; o.a = Math.min(.5 - e * RES, (end - .003) * RES); if (o.a <= 0) return;
    o.h = pipeTop(d, r); const w = splitW(x, y), s = d - w; rust(o, x, y, 2, kind.charCodeAt(0));
    if (end < .09) { o.h += .006 * bell((end - .035) / .01); }
    const lip = bell((s - .012) / .012); o.h += .014 * lip; o.r += .1 * lip; o.g += .05 * lip; o.b += .025 * lip;
    if (s < 0) { const n = noise(x * 38 + 9, y * 38 + 9, 54), k = clamp(-s / .02); o.h = lerp(o.h, .055 + .03 * n, k); const l = .025 + .1 * n * k; col(o, l * .95, l * 1.12, l * .6, .1, .4); }
    else moss(o, x, y, .8 * sstep(.6, .74, noise(x * 7 + 19, y * 7 + 19, 55)) * sstep(.05, .09, d));
  };
}
/* The split full of living light: poison green, pale yellow in the middle, darker clots in it. */
const pipeHot = kind => paint(RES, 1, 1, (x, y) => { const d = pipeD(kind, x, y), w = splitW(x, y) + .006, e = d - w, k = clamp(-e / w), n = noise(x * 30 + 5, y * 30 + 5, 56), l = clamp(k * (.72 + .55 * n)); return [lerp(0, 40, sstep(0, .3, l)) + 205 * sstep(.36, .9, l), lerp(96, 255, sstep(0, .34, l)), lerp(20, 44, l) + 110 * sstep(.5, 1, l), Math.min(sstep(.008, -.008, e), (endOf(x, y) - .001) * RES)]; });

/* ---- the web: tapering threads that leave the split, climb over the pipe and spread on the brick ---- */
const ROOTS = {
  I: [[0, -.3, -2.6], [0, -.17, .25], [0, .12, 2.75], [0, .24, -.3], [0, .36, 2.5]],
  L: [[0, -.33, -2.8], [.04, -.19, 2.7], [.117, -.117, 2.25], [.22, -.03, 1.6], [.16, -.075, -.8], [.36, 0, 1.2]],
  T: [[0, -.3, -2.75], [0, 0, 2.95], [0, .29, 2.8], [.13, -.02, -.85], [.14, .02, .8], [.33, 0, 1.2]],
};
const WEBS = {}; for (const kind of ['I', 'L', 'T']) {
  const segs = [], grow = (x, y, a, len, w, t0, seed, fork) => {
    const N = 9; let px = x, py = y; for (let k = 0; k < N; k++) {
      const u = (k + 1) / N; a += (hash(seed, k, 57) - .5) * .5; const nx = px + Math.cos(a) * len / N, ny = py + Math.sin(a) * len / N; if (Math.max(Math.abs(nx), Math.abs(ny)) > .468) break;
      segs.push([px, py, nx, ny, lerp(t0, 1, k / N), lerp(t0, 1, u), w * (1 - .72 * k / N), w * (1 - .72 * u)]); px = nx; py = ny;
      if (fork && (k === 1 || k === 3 || k === 5)) grow(px, py, a + (k === 3 ? 1 : -1) * (seed % 2 ? 1 : -1) * (.85 + .25 * hash(seed, k, 60)), len * (.62 - .05 * k), w * .62, lerp(t0, 1, u), seed * 7 + k, 0);
    }
  };
  ROOTS[kind].forEach(([x, y, a], i) => grow(x, y, a, .34 + .13 * hash(i, 1, 58), .0165, 0, i + 11 * kind.charCodeAt(0), 1)); const G = 12, box = Array.from({length: G * G}, () => []);
  for (const s of segs) for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const cx = (i + .5) / G - .5, cy = (j + .5) / G - .5; if (sdSeg(cx, cy, s[0], s[1], s[2], s[3]) < .15) box[j * G + i].push(s); }
  WEBS[kind] = (x, y, from, to) => {   // distance to the threads, only what lies between `from` and `to` of their length
    const list = box[Math.min(G - 1, Math.max(0, Math.floor((y + .5) * G))) * G + Math.min(G - 1, Math.max(0, Math.floor((x + .5) * G)))]; let e = 9;
    for (const [ax, ay, bx, by, t0, t1, w0, w1] of list) { const dx = bx - ax, dy = by - ay, f = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), t = lerp(t0, t1, f), cut = Math.min((to - t) / .14, (t - from) / .14 + (from > 0 ? 0 : 1)); if (cut <= 0) continue; e = smin(e, Math.hypot(x - ax - dx * f, y - ay - dy * f) - lerp(w0, w1, f) * Math.min(1, .25 + cut), .02); }
    return e;
  };
}
function webFn(kind, res, from = 0, to = 1.2) {
  return (x, y, o) => {
    const e = WEBS[kind](x, y, from, to), film = .5 * sstep(PIPE - .01, PIPE + .02, pipeD(kind, x, y)) * sstep(.06, .008, e) * sstep(.25, .6, noise(x * 26 + 9, y * 26 + 9, 64)); o.a = Math.max(.5 - e * res, film); if (o.a <= .01) return; const d = pipeD(kind, x, y), n = noise(x * 60 + 9, y * 60 + 9, 59), out = sstep(.01, -.012, d - splitW(x, y)); o.pd = d;
    o.h = (d < PIPE ? pipeTop(d) : -.03) + 1.5 * Math.sqrt(Math.max(0, -e) * .02) + .004 * n; const l = (.1 + .085 * n) * (e > 0 ? .75 : 1); col(o, l * .98, l * 1.06, l * .7, .08, .42); o.a = clamp(o.a) * (1 - .5 * out);
  };
}
const webHot = (kind, from = 0, to = 1.2) => paint(from || to < 1 ? LOW : RES, 1, 1, (x, y) => { const e = WEBS[kind](x, y, from, to); if (e > .07) return [0, 0, 0, 0]; const k = clamp(-e / .01), film = .34 * sstep(.06, .008, e) * sstep(.25, .6, noise(x * 26 + 9, y * 26 + 9, 64)); return [lerp(20, 190, k), 255, lerp(40, 96, k), Math.max(sstep(.004, -.006, e) * .88, .12 * Math.exp(-Math.max(0, e) / .014) + film)]; });

/* Where two pipes meet: threads grown round the joint, in two halves that tear apart. */
const knotE = (x, y) => Math.abs(y) - (.158 - .3 * Math.max(0, Math.abs(x) - .05) - .05 * sstep(.05, .13, Math.abs(x)) * (.5 + .5 * Math.cos(y * 88 + 1))), knotX = (x, y) => .172 + .036 * Math.cos(y * 88 + 1) + .02 * Math.cos(y * 47) - Math.abs(x), strand = (x, y) => { const a = .5 + .5 * Math.cos(y * 62 + 34 * x + 1.2 * Math.sin(x * 17 + 1)), b = .5 + .5 * Math.cos(y * 58 - 38 * x + 1.4 * Math.sin(x * 14 + 4)); return Math.max(a ** 1.6, .85 * b ** 1.6) * (.75 + .35 * noise(x * 24 + 9, y * 24 + 9, 65)); };
function knotFn(half) { return (x, y, o) => { const e = Math.max(knotE(x, y), -knotX(x, y)), side = half ? x : -x, jag = side + .013 * Math.cos(y * 70); o.a = Math.min(.5 - e * RES, .5 + jag * RES); if (o.a <= 0) return; const f = strand(x, y), l = .05 + .12 * f; o.h = .04 + Math.sqrt(Math.max(0, .16 ** 2 - y * y)) + .022 * f; col(o, l * .98, l * 1.04, l * .7, .08, .4); }; }
const knotHot = half => paint(RES, .5, .4, (x, y) => { const e = Math.max(knotE(x, y), -knotX(x, y)), side = half ? x : -x, f = strand(x, y), k = clamp(f * (1 - Math.abs(y) / .19) * 1.35); return [lerp(4, 214, k * k), lerp(90, 255, k), lerp(16, 110, k * k), Math.min(sstep(.006, -.012, e), .5 + (side + .013 * Math.cos(y * 70)) * RES) * (.4 + .6 * k)]; });

/* ---- mushrooms, seen a little from below: a cap, its gills, a stem in front ---- */
function shroom({R, H, G, y0, L, sw}, cap, gill, stem, res) {
  return (x, y, o) => {
    const Y = y - y0, dome = Math.hypot(x / R, Y / (Y < 0 ? H : G)) + .05 * Math.cos(x / R * 7 + 1) * sstep(-.5, .4, Y / G) + .012 * Math.cos(x / R * 13), gr = Math.hypot(x / (R * .93), Y / (G * .9)), f = clamp(Y / L), w = sw * (1.05 - .35 * Math.sin(f * 2.4) + .75 * f * f), st = Math.max(Math.abs(x - .03 * L * Math.sin(f * 3)) - w, -Y - .01, Y - L), ed = (dome - 1) * Math.min(H, G, R); o.a = .5 - Math.min(ed, st) * res; if (o.a <= 0) return;
    if (st < 0) { const u = (x - .03 * L * Math.sin(f * 3)) / w; o.h = .2 + w * Math.sqrt(Math.max(0, 1 - u * u)) + .004 * Math.cos(u * 14); stem(o, u, f, x, y); return; }
    if (gr < 1) { const a = Math.atan2(Y / G, x / R), q = Math.cos(a * 30), k = sstep(.12, .3, gr); o.h = .1 - .05 * gr + .016 * q * k; gill(o, gr, (.5 + .5 * q) * k, x, y); return; }
    const z = Math.sqrt(Math.max(0, 1 - dome * dome)); o.h = .12 + H * .9 * z; cap(o, dome, x / R, Y / H);
  };
}
const spotsOf = (N, seed) => Array.from({length: N}, (_, k) => [Math.cos(k * 2.4) * .92 * Math.sqrt((k + .5) / N) + .1 * (hash(k, 1, seed) - .5), -.42 + Math.sin(k * 2.4) * .46 * Math.sqrt((k + .5) / N), .05 + .08 * hash(k, 3, seed)]), WARTS = spotsOf(11, 62), LAMPS = spotsOf(26, 66).map(([a, b, r]) => [a * 1.1, b, r * .55]);
const wart = (list, u, v) => { let d = 9; for (const [a, b, r] of list) d = Math.min(d, Math.hypot(u - a, (v - b) * 1.15) / r); return d; };
const TOAD = {R: .37, H: .3, G: .17, y0: -.075, L: .43, sw: .062}, BIG = {R: .36, H: .4, G: .12, y0: .0, L: .4, sw: .07};
const toadFn = shroom(TOAD, (o, r, u, v) => { const w = wart(WARTS, u, v), k = sstep(1, .7, w), n = noise(u * 9 + 9, v * 9 + 9, 63); o.h += .022 * Math.sqrt(clamp(1 - w)) + .02 * n; col(o, lerp(.012 + .012 * n, .09, k), lerp(.005, .055, k), lerp(.006, .048, k), .3, lerp(.13, .5, k)); lampOn(o, RED, .22 * sstep(.8, 1, r) ** 2); }, (o, r, q) => { col(o, .1 * q + .01, .006, .005, .2, .3); lampOn(o, RED, .1 + .12 * q); }, (o, u, f) => { const l = .03 + .035 * f; col(o, l * 1.2, l * .72, l * .66, .1, .3); lampOn(o, RED, .42 * (1 - f) ** 3 * (1 - .6 * u * u)); }, RES);
const gillsHot = S => paint(RES, 1, 1, (x, y) => { const Y = y - S.y0, r = Math.hypot(x / (S.R * .93), Y / (S.G * .9)); if (r > 1.12) return [0, 0, 0, 0]; const q = .5 + .5 * Math.cos(Math.atan2(Y / S.G, x / S.R) * 30), st = Y > 0 && Math.abs(x) < S.sw ? 0 : 1, k = clamp((1.15 - r) * (.1 + 1 * q)); return [lerp(90, 255, sstep(0, .4, k)), lerp(0, 170, k ** 2.4), lerp(2, 90, k ** 3), st * sstep(1.02, .9, r) * (.25 + .75 * q)]; });
const bigFn = shroom(BIG, (o, r, u, v) => { const w = wart(LAMPS, u, v), k = sstep(1, .75, w), n = noise(u * 7 + 9, v * 7 + 9, 67); o.h += .012 * k; col(o, lerp(.06 + .04 * n, .2, k), lerp(.1 + .05 * n, .27, k), lerp(.085, .15, k), .2, .16); lampOn(o, LIVE, .015 + .05 * sstep(.7, 1, r) + .04 * k); }, (o, r, q) => { const l = .04 + .14 * q; col(o, l * .8, l * 1.1, l * .7, .1, .4); lampOn(o, LIVE, .03 * q); }, (o, u, f) => { const l = .2 + .05 * f; col(o, l * .9, l, l * .74, .1, .4); }, RES);
/* The same mushroom awake: light through the cap, brightest at its spots and gills. */
const awake = (S, res, w) => { const m = {}; const f = shroom(S, (o, r, u, v) => { const k = sstep(1.5, .5, wart(LAMPS, u, v)), z = .5 + .5 * Math.cos(u * 34 / (.35 + Math.sqrt(Math.max(0, 1 - v * v)))), l = clamp(.25 + .6 * r ** 3 + .2 * (v + 1) + .12 * z * r); m.c = [lerp(4 + 110 * l * l, 236, k), lerp(70 + 185 * l, 255, k), lerp(26 + 30 * l, 150, k), .84 + .16 * k]; }, (o, r, q) => { const k = q * (1.1 - .5 * r); m.c = [lerp(20, 235, k), lerp(130, 255, k), lerp(20, 130, k), 1]; }, (o, u, f) => { const k = (1 - f) * (1 - u * u); m.c = [lerp(40, 220, k), lerp(150, 255, k), lerp(40, 130, k), .85 - .5 * f]; }, res); return paint(res, w, w, (x, y) => { const o = {a: 0, h: 0}; f(x, y, o); if (o.a <= 0) return [0, 0, 0, 0]; const c = m.c; return [c[0], c[1], c[2], c[3] * clamp(o.a)]; }); };
const LITTLE = {R: .15, H: .13, G: .06, y0: -.05, L: .2, sw: .03};

/* ---- locked ICE: hard bracket fungus grown in tiers from the corners, and a dry crust between them ---- */
const SHELVES = [[.5, -.5, 3, .36, 0], [-.5, .5, 1, .36, 0], [-.5, -.5, 0, .45, 0], [.5, .5, 2, .45, 0], [.5, -.5, 3, .22, 1], [-.5, .5, 1, .22, 1], [-.5, -.5, 0, .29, 1], [.5, .5, 2, .29, 1]].map(([x, y, q, R, tier], i) => ({x, y, a: Math.atan2(-y, -x), R, tier, i}));
const shelfFn = ({x: ax, y: ay, a, R, tier, i}) => (x, y, o) => {
  const u = x - ax, v = y - ay, r = Math.hypot(u, v), t = Math.atan2(v, u) - a, w = mod(t + Math.PI, TAU) - Math.PI, n = noise(x * 8 + 9 + i, y * 8 + 9, 70), E = R * (1 + .055 * Math.cos(w * 9 + i * 2) + .1 * (n - .5)), e = Math.max(r - E, Math.max(Math.abs(x), Math.abs(y)) - .485); o.a = .5 - e * RES; if (o.a <= 0) return;
  const f = r / E, z = Math.cos(f * 17 + 5 * n), pale = sstep(.84, .97, f); o.h = .2 + tier * .045 + .06 * f + swell(e, .03, .035) + .0045 * z + .008 * n; const q = sstep(-1, .8, z), l = .1 + .055 * q + .2 * pale + .1 * (fine(x, y, 74) - .4); col(o, l * lerp(1.3, 1.12, q), l * lerp(.86, .98, q), l * lerp(.5, .72, Math.max(q, pale)), .06, .5);
};
function crustFn(x, y, o) { const e = sdBox(x, y, .485, .485, .1), n = wn(x * 6 + 60, y * 6 + 60, 71), f = fine(x + 9, y + 9, 72), q = Math.abs(wn(x * 3.4 + 80, y * 3.4 + 80, 73) - .5), crack = sstep(.05, .015, q); o.a = clamp(.5 - e * RES) * clamp(.1 + .3 * sstep(.4, .7, n) + .1 * f) * (1 - .55 * crack); o.h = .17 + .05 * f - .03 * crack; const l = .2 + .16 * f; col(o, l * 1.06, l, l * .74, .05, .6); }

/* ---- start: a cast drain in the wall with a lip that pours into the first pipe ---- */
function drainFn(x, y, o) {
  const r = Math.hypot(x, y), lip = Math.max(Math.abs(y) - .125, -x, x - .5), e = Math.min(r - .325, lip); o.a = .5 - e * RES; if (o.a <= 0) return; o.pd = r; rust(o, x, y, .95, 81);
  if (lip < 0 && r > .235) { o.h = .1 + .9 * Math.sqrt(Math.max(0, .14 ** 2 - y * y)); const s = Math.abs(y) - .06; if (s < 0) { o.h = .07; col(o, .02, .03, .015, .2, .3); } return; }
  o.h = .12 + swell(r - .325, .05, .07); if (r < .235) { const bar = Math.abs(mod(x * .7071 - y * .7071 + .06, .12) - .06) - .017; o.h = -.05; col(o, .01, .014, .01, .1, .3); if (r > .205) { o.h = .1; rust(o, x, y, .7, 82); } else if (bar < 0) { o.h = .1 + Math.sqrt(Math.max(0, .017 ** 2 - (bar + .017) ** 2)); rust(o, x, y, .9, 83); } }
  else for (let k = 0; k < 8; k++) { const a = (k + .5) * TAU / 8, d = Math.hypot(x - Math.cos(a) * .28, y - Math.sin(a) * .28) - .026; if (d < 0) o.h += .8 * Math.sqrt(Math.max(0, .026 ** 2 - (d + .026) ** 2)); }
}
const drainHot = () => paint(RES, 1.1, .8, (x, y) => { const r = Math.hypot(x, y), bar = Math.abs(mod(x * .7071 - y * .7071 + .06, .12) - .06) - .017, trough = x > .2 && Math.abs(y) < .06 && x < .5, n = noise(x * 20 + 9, y * 20 + 9, 84); if (!trough && (r > .205 || bar < 0)) return [0, 0, 0, 0]; const k = trough ? (1 - Math.abs(y) / .06) * (.7 + .5 * n) : clamp(1 - r / .24) * (.6 + .6 * n), l = clamp(k); return [lerp(4, 226, l * l), lerp(120, 255, l), lerp(20, 120, l * l), trough ? sstep(0, .25, k) : sstep(0, .015, Math.min(bar, .205 - r))]; });
const wheelFn = (x, y, o) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), sp = Math.abs(r * Math.sin(mod(a, TAU / 5) - TAU / 10)) - .028, e = Math.min(Math.abs(r - .2) - .042, Math.max(sp, r - .2), r - .07); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 + swell(e, .04, .05); col(o, .62, .66, .7, .9, .24); };   // a valve wheel, for ICE breakers

/* ---- the case: brick on both sides, cast iron above and below, moss that has been there for years ---- */
function caseFn(n, res) {
  const g = n / 2, tag = Math.min(1.25, g * .55);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const m = wn(x * 1.6 + 30, y * 1.6 + 30, 5), ragged = .02 * (noise(x * 6 + 9, y * 6 + 9, 6) - .5), e = sdBox(x, y, g + .69, g + .5, .1) + ragged; o.a = .5 - e * res; if (o.a <= 0) return;
    if (ay < g + .03) { const j = bricks(o, x - Math.sign(x) * (g + .06), y, 0, 1.35); o.h += .14 + .5 * swell(e, .05, .05); moss(o, x, y, clamp(sstep(.52, .72, m) * sstep(.3, .6, wn(x * 5, y * 5, 7)) * 1.4 + .8 * sstep(-.004, .006, j) * sstep(.4, .6, m))); }
    else {
      o.h = .1 + swell(e, .1, .1); rust(o, x, y, .42, 90); const v = ay - g - .275;
      if (y < 0) { const p = sdBox(x, v, tag, .135, .03), dots = .5 + .5 * Math.cos(x * 46) * Math.cos(y * 46); if (p > .05 && ax < g + .3) o.h += .018 * sstep(.6, .85, dots) * sstep(.2, .15, Math.abs(v)); if (p < .03) o.h += .03 * sstep(.03, .01, p); if (p < 0) { o.h -= .035 * clamp(-p / .03); o.r *= .4; o.g *= .4; o.b *= .4; } }
      else { const p = sdBox(x, v, g - .3, .075, .06); if (p < .035) o.h += .03 * sstep(.035, .01, p); if (p < 0) { o.h = .04 + .008 * m; col(o, .012, .02, .014, .3, .12); } }
      for (const bx of [g + .5]) { const d = Math.hypot(ax - bx, v) - .07; if (d < 0) o.h += .8 * Math.sqrt(Math.max(0, .07 ** 2 - (d + .07) ** 2)); }
      moss(o, x, y, sstep(.6, .78, m) * sstep(.35, .6, wn(x * 5, y * 5, 7)));
    }
    if (i0 < .06) { o.h = .1 + .05 * Math.sin(clamp(i0 / .06) * Math.PI); rust(o, x, y, .55, 91); }
  };
}

/* ---- behind it all: a round brick sewer, a shaft of daylight far down it, the stream between two ledges ---- */
const FLOOR = .52, SHAFT = 3.1;
function tunnel(X, Y) {   // a ray from the eye down the middle of a pipe of radius 1; -> [light, green, sky], 0..1
  const r = Math.hypot(X, Y) + 1e-4; let z = 1 / r, kind = 0; if (Y * z > FLOOR) { z = FLOOR / Y; kind = Math.abs(X * z) > .5 ? 1 : 2; }
  const x = X * z, y = Y * z, a = Math.atan2(X, -Y), far = sstep(9, 4, z), fog = .05 * sstep(1.2, 4, z) * sstep(11, 4, z); let nx = -x, ny = -y, al = .3, nz = 0;
  if (!kind) {
    const pw = Math.abs(a), u = (pw - 1.42) / .15, u2 = (pw - 1.08) / .05, arch = sstep(.3, .24, mod(z + .3, 1.55)), row = Math.floor(a / .115 + 50), bz = mod(z / .34 + (row % 2) / 2), ba = mod(a / .115), n = noise(a * 9 + 20, z * 7, 101), j = Math.min(Math.min(ba, 1 - ba) * .115, Math.min(bz, 1 - bz) * .34);
    al = lerp(.3, (.2 + .3 * hash(row, Math.floor(z / .34 + (row % 2) / 2), 102)) * (.6 + .8 * n) * lerp(.3, 1, sstep(.004, .016, j)), far) * (1 + .5 * arch) * (1 - .55 * bell((mod(z + .3, 1.55) - .34) / .06));
    for (const [q, k] of [[u, .34], [u2, .22]]) if (Math.abs(q) < 1) { const c = Math.sqrt(1 - q * q), sg = Math.sign(a) * q; al = k * (.7 + .6 * n) * (1 + .7 * sstep(.13, .1, mod(z, .8))); nx = -x * c + Math.cos(a) * sg * .8; ny = -y * c + Math.sin(a) * sg * .8; }
  } else if (kind === 1) { nx = 0; ny = -1; al = .24 * (.5 + noise(x * 8 + 9, z * 6, 103)); } else { nx = 0; ny = -1; al = .06; }
  let l = 0; for (const [lx, ly, lz, k] of [[0, -.75, SHAFT, 1.5], [0, .35, SHAFT, .9], [0, -.2, .3, .02]]) { const dx = lx - x, dy = ly - y, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz + .06, c = Math.max(.12, (nx * dx + ny * dy) / Math.sqrt(d2)); l += k * c / d2; }
  l = l * al + fog; let green = 0; if (kind === 2) { const rip = .5 + .5 * noise(x * 14 + 9, z * 9, 104); l += .9 * bell(x / .32) * bell((z - SHAFT) / 1.1) * rip + .1 * rip * bell((z - 1.4) / 1.4) * bell(x / .3); green = (.3 + .4 * rip * sstep(.5, .3, Math.abs(x))) * sstep(5.5, 2.2, z); }
  if (!kind && y < 0 && Math.hypot(x / .34, (z - SHAFT) / .42) < 1) l += 1.3 * sstep(1, .7, Math.hypot(x / .34, (z - SHAFT) / .42));   // the hole the daylight comes through
  return [l * sstep(.0, .5, z), green];
}
const leafOf = () => shade(makeMap(150, .6, .6, (x, y, o) => { let top = -9, q = 0; for (let k = 0; k < 7; k++) { const a = k * 2.4, r = .1 * Math.sqrt(k), u = x - Math.cos(a) * r, v = y - Math.sin(a) * r, c = Math.cos(a), s = Math.sin(a), p = u * c + v * s, w = v * c - u * s, d = 1 - (p / .15) ** 2 - (w / .075) ** 2; if (d > 0 && .02 * k + .07 * Math.sqrt(d) > top) { top = .02 * k + .07 * Math.sqrt(d); q = d; } } o.a = clamp(q * 5); if (o.a <= 0) return; o.h = top; col(o, .006, .017, .017, .2, .5); }, {dirt: 0}), env, {amb: .12});

THEMES.sewer = {
  name: 'Sewer', bend: BEND, motion: {up: .175, turn: .28, down: .17},
  *bake() {
    const P = this.pic, kinds = ['I', 'L', 'T']; for (const k of ['pipe', 'drop', 'web', 'grow', 'stub', 'left', 'stubHot', 'leftHot', 'hot', 'webHot', 'lamp', 'spill']) P[k] = {};
    P.brick = []; const low = []; for (const v of [0, 1]) { P.brick.push(shade(makeMap(RES, 1, 1, brickFn(v), {dirt: .5}), env)); low.push(makeMap(LOW, 1, 1, brickFn(v), {dirt: .5})); yield; } P.pit = shade(makeMap(RES, 1, 1, brickFn(0, 1), {dirt: .5}), env); yield;
    for (const kind of kinds) {
      const m = makeMap(RES, 1, 1, pipeFn(kind), {dirt: .5}), w = makeMap(RES, 1, 1, webFn(kind, RES), {dirt: 0}); P.pipe[kind] = []; P.web[kind] = []; for (let q = 0; q < 4; q++) { P.pipe[kind].push(shade(m, env, {q})); P.web[kind].push(shade(w, env, {q})); yield; }
      P.drop[kind] = shadeOf(m, .95); P.webDrop = P.webDrop || {}; P.webDrop[kind] = shadeOf(w, .7); P.hot[kind] = pipeHot(kind); P.webHot[kind] = webHot(kind); yield;
      const part = (a, b) => { const M = makeMap(LOW, 1, 1, webFn(kind, LOW, a, b), {dirt: 0}); return [0, 1, 2, 3].map(q => shade(M, env, {q})); }; P.grow[kind] = [part(0, .3)]; yield; P.grow[kind].push(part(0, .55)); yield; P.grow[kind].push(part(0, .8)); yield; P.stub[kind] = part(0, .74); P.stubHot[kind] = webHot(kind, 0, .74); yield; P.left[kind] = part(.5, 1.2); P.leftHot[kind] = webHot(kind, .5, 1.2); yield;
      P.spill[kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(pipeD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5)), out); return [...LIVE, .4 * Math.exp(-d * d * 20) * sstep(.5, .15, out)]; });
      // the brick and the pipe lit by the pipe's own light, one picture for each way it can lie
      const own = lamplight(m, LIVE1, {up: .13, reach: .1, power: 1.5}); for (const v of [0, 1]) { const M = low[v]; P.lamp[kind + v] = []; for (let q = 0; q < 4; q++) { for (let j = 0, i = 0; j < M.H; j++) for (let k = 0; k < M.W; k++, i++) { let x = (k + .5) / LOW - .5, y = (j + .5) / LOW - .5; for (let r = 0; r < q; r++) [x, y] = [y, -x]; M.pd[i] = pipeD(kind, x, y); } const L = lamplight(M, LIVE1, {up: .22, reach: .14, power: 3.2}), c = canvasOf(RES, RES), x = c.getContext('2d'); x.drawImage(L.c, 0, 0, RES, RES); x.translate(RES / 2, RES / 2); x.rotate(q * Math.PI / 2); x.globalCompositeOperation = 'destination-out'; x.drawImage(P.pipe[kind][0].c, -RES / 2, -RES / 2); x.globalCompositeOperation = 'source-over'; x.drawImage(own.c, -RES / 2, -RES / 2); P.lamp[kind + v].push({c, w: 1, h: 1}); } yield; }
    }
    P.knot = [0, 1].map(h => { const m = makeMap(RES, .5, .4, knotFn(h), {dirt: .3}); return [shade(m, env), shade(m, env, {q: 1})]; }); P.knotHot = [0, 1].map(knotHot); yield;
    P.shelf = []; for (const s of SHELVES) { P.shelf.push(shade(makeMap(RES, 1, 1, shelfFn(s), {dirt: .3}), env)); if (s.i % 2) yield; } P.crust = shade(makeMap(RES, 1, 1, crustFn, {dirt: .6}), env); yield;
    P.fissure = paint(RES, 1, 1, (x, y) => { const q = Math.abs(wn(x * 3.4 + 80, y * 3.4 + 80, 73) - .5), e = sdBox(x, y, .485, .485, .1); return [255, 250, 214, sstep(0, -.05, e) * (.75 * sstep(.045, 0, q) ** 2 + .4 * sstep(.16, 0, q)) * (.35 + .9 * noise(x * 6 + 9, y * 6 + 9, 75))]; });
    { const m = makeMap(RES, 1, 1, toadFn, {dirt: 0}); P.toad = shade(m, env); P.toadDrop = shadeOf(m, .8); P.gills = gillsHot(TOAD); } yield; { const m = makeMap(RES, 1, 1, bigFn, {dirt: 0}); P.big = shade(m, env); P.bigDrop = shadeOf(m, .8); P.bigHot = awake(BIG, RES, 1); } yield;
    { const f = shroom(LITTLE, (o, r) => { col(o, .01, .05, .008, .1, .4); lampOn(o, [30, 255, 34], .3 + .9 * r * r); }, (o, r, q) => { col(o, .1, .2, .06, .1, .3); lampOn(o, [150, 255, 60], .2 + .7 * q); }, o => { col(o, .1, .18, .07, .1, .4); lampOn(o, LIVE, .3); }, 260); P.little = shade(makeMap(260, .44, .44, f, {dirt: 0}), env); } yield;
    { const m = makeMap(RES, 1.1, .8, drainFn, {dirt: .5}); P.drain = shade(m, env); P.drainDrop = shadeOf(m, .9); P.drainHot = drainHot(); } P.icon = shade(makeMap(RES, .56, .56, wheelFn, {dirt: 0}), env); P.leaf = {c: sizedTo(leafOf(), 80)}; yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H;
    if (this.tunnelFor !== size) {
      const side = W > H, S = Math.min(W, H * .62), fx = side ? .16 : .5, fy = side ? .4 : .245, Z = S * .86; this.focus = [fx, fy, S, Z]; const c = canvasOf(W, H), x = c.getContext('2d'), im = x.createImageData(c.width, c.height), gr = this.greenC = canvasOf(W, H), gx = gr.getContext('2d'), gi = gx.createImageData(c.width, c.height);
      for (let j = 0, i = 0; j < c.height; j++) { for (let k = 0; k < c.width; k++, i += 4) { let l = 0, green = 0; for (const [a, b] of [[.15, .4], [.6, .15], [.85, .6], [.4, .85]]) { const p = tunnel((k + a - W * fx) / Z, (j + b - H * fy) / Z); l += Math.min(p[0], 1.6) / 4; green += p[1] / 4; } l = .62 * l ** 1.45; const dith = hash(k, j, 105) - .5; im.data[i] = toByte(l * .42) + dith; im.data[i + 1] = toByte(l * .74 + .003) + dith; im.data[i + 2] = toByte(l * 1.25 + .008) + dith; im.data[i + 3] = 255; gi.data[i] = 24; gi.data[i + 1] = 170; gi.data[i + 2] = 60; gi.data[i + 3] = 255 * clamp(green); } if (j % 120 === 119) yield; }
      x.putImageData(im, 0, 0); gx.putImageData(gi, 0, 0); this.base = c; this.tunnelFor = size; this.tintFor = null; yield;
    }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .6}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .1), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .06), sdBox(x, y - .2, 1.05, .27, .06), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .06));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const n = wn(x * 1.8 + 9, y * 1.8 + 9, 5), e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .12) + .02 * (n - .5), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = swell(e, .1, .11); rust(o, x * .6, y * .6, .36, 95); if (s < .05) o.h = .13 + swell(s - .05, .05, .04); if (s < 0) { o.h = .14 - .09 * clamp(-s / .05); col(o, .008, .012, .012, .4, .14); } else moss(o, x, y, .85 * sstep(.62, .84, n) * sstep(.02, .1, s)); }, {dirt: .5}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack}) {
    const step = Math.round(depth * 24), key = this.tunnelFor + step, [fx, fy, S, Z] = this.focus, P = this.pic, t = still ? 5 : now, d = step / 24;
    if (this.tintFor !== key) {   // the daylight and the brick: blue at first, violet by grid 13; the stream stays green
      this.tintFor = key; const c = this.tint = canvasOf(this.base.width, this.base.height), x = c.getContext('2d'); x.drawImage(this.base, 0, 0); if (d) { x.globalCompositeOperation = 'hue'; x.globalAlpha = Math.min(1, d * 1.6); x.fillStyle = `hsl(${lerp(214, 270, d)},80%,50%)`; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; } x.globalAlpha = .4; x.drawImage(this.greenC, 0, 0);
      this.sky = [Math.round(lerp(120, 176, d)), Math.round(lerp(180, 140, d)), 255]; this.shaft = paint(100, 1, 2, (x, y) => { const v = (y + 1) / 2, w = .12 + .2 * v; return [...this.sky, .5 * bell(x / w) * sstep(0, .12, v) * sstep(1, .72, v) * (.88 + .12 * Math.cos(x * 23 + 2))]; }).c;
    }
    const blaze = still ? 0 : clamp(1 - sinceCrack / 2.6), cx = W * fx, cy = H * fy, at = (x, y, z) => [cx + x / z * Z, cy + y / z * Z], add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    g.imageSmoothingQuality = 'high'; g.drawImage(this.tint, 0, 0, W, H);
    add(() => {
      // the stream: slow patches of scum and light coming towards the eye
      for (let k = 0; k < 26; k++) { const u = mod(hash(k, 1, 111) - t * .022 * (.8 + .4 * hash(k, 4, 111))), z = .25 + 4.4 * u * u, x = (hash(k, 2, 111) - .5) * .8 + .04 * Math.sin(t * .5 + k), [px, py] = at(x, FLOOR, z), r = Z / z * (.05 + .1 * hash(k, 3, 111)); glow(g, px, py, r * 1.7, k % 3 ? [30, 190, 60] : [150, 220, 60], (.28 + .14 * Math.sin(t * .7 + k * 2) + .5 * blaze) * sstep(0, .12, u) * sstep(1, .8, u), r * .3); }
      // the shaft of daylight, wavering as something passes above, and what floats in it
      const [sx, sy] = at(0, -1, SHAFT), h = 1.52 / SHAFT * Z, w = h * 1; g.globalAlpha = .8 + .12 * Math.sin(t * .37) + .06 * Math.sin(t * 1.1); g.drawImage(this.shaft, sx - w / 2, sy, w, h); g.globalAlpha = 1; const [wx, wy] = at(0, FLOOR, SHAFT); glow(g, wx, wy, S * .19, this.sky, .5 + .08 * Math.sin(t * 1.3), S * .045); glow(g, sx, sy + h * .5, S * .36, this.sky, .16);
      for (let k = 0; k < 20; k++) { const u = mod(hash(k, 1, 113) + t * .018 * (.5 + hash(k, 2, 113))), x = (hash(k, 3, 113) - .5) * .46 + .03 * Math.sin(t * .4 + k * 2); glow(g, sx + x * w * (1 + u), sy + h * u, 1.5 + 1.4 * hash(k, 4, 113), [225, 240, 255], .6 * Math.sin(u * Math.PI) * (.6 + .4 * Math.sin(t + k))); }
      // fungus on the walls, a dull glow until the core cracks
      for (let k = 0; k < 11; k++) { const s = k % 2 ? 1 : -1, z = 1.15 + 2.6 * hash(k, 1, 115), a = s * (.75 + 1.1 * hash(k, 2, 115)), [px, py] = at(Math.sin(a) * .97, -Math.cos(a) * .97, z), r = Z / z * .1; for (let q = 0; q < 4; q++) { const b = q * 2.4 + k, e = r * .55 * Math.sqrt(q); glow(g, px + Math.cos(b) * e, py + Math.sin(b) * e, r * (.7 + .4 * hash(k, q, 116)) * (1 + .5 * blaze), LIVE, .15 + .05 * Math.sin(t * .8 + k) + .24 * blaze); } }
    });
    // vines hang from the vault and sway
    for (let k = 0; k < 7; k++) { const s = (k - 3) / 3, z = 1.5 + .9 * hash(k, 1, 117), [vx, vy] = at(s * .82, -Math.sqrt(1 - (s * .82) ** 2), z), len = Z / z * (.45 + .55 * hash(k, 2, 117)) * (.55 + .5 * Math.abs(s)), N = 24, sz = Z / z * .1; for (let j = 0; j < N; j++) { const v = j / N, sw = Math.sin(t * .5 + k * 1.7 - v * 2) * .07 * v * v * len; g.save(); g.globalAlpha = .92; g.translate(vx + sw + .018 * len * Math.sin(j * 2.3 + k), vy + len * v); g.rotate(j * 2.1 + k + .1 * Math.sin(t * .8 + j)); const r = sz * (1 - .55 * v); g.drawImage(P.leaf.c, -r / 2, -r / 2, r, r); g.restore(); } }
    add(() => { for (let k = 0; k < 14; k++) { const x = mod(hash(k, 1, 119) + .02 * Math.sin(t * .3 + k)) * W, y = mod(hash(k, 2, 119) - t * .012 * (.5 + hash(k, 3, 119))) * H; glow(g, x, y, 2 + 2 * hash(k, 4, 119), LIVE, .35 + .25 * Math.sin(t * .9 + k * 2) + .4 * blaze); } if (blaze > 0) glow(g, W / 2, H * .4, W * 1.1, LIVE, .2 * blaze ** 2, H * .5); });
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links, s}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(0,4,6,.92)'; g.shadowBlur = cs * .5 * D; g.shadowOffsetY = cs * .16 * D; g.fillStyle = '#060a0a'; g.beginPath(); g.roundRect(cx - (n / 2 + .55) * cs, cy - (n / 2 + .36) * cs, (n + 1.1) * cs, (n + .72) * cs, cs * .1); g.fill(); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, t.kind ? P.brick[t.v < .5 ? 0 : 1] : P.pit, X(i), Y(i), cs, {scale: 1.004}));
    tiles.forEach((t, i) => { if (t.kind && !t.busy) this.part(g, t, X(i), Y(i), cs); }); for (const l of links) this.knot(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    g.save(); g.font = `800 ${cs * .16}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const T1 = 'NINSEI'.split('').join('\u2009\u2009'), ty = y0 - .272 * cs; g.fillStyle = '#000'; g.fillText(T1, cx + .6, ty + 1.1); g.fillStyle = '#a99d8c'; g.fillText(T1, cx, ty); g.restore();
  },
  part(g, t, x, y, cs) { const P = this.pic, q = t.rot % 4, rot = q * Math.PI / 2; put(g, P.drop[t.kind], x + cs * .025, y + cs * .04, cs, {rot}); put(g, P.pipe[t.kind][q], x, y, cs, {rot}); put(g, P.webDrop[t.kind], x + cs * .01, y + cs * .016, cs, {rot}); put(g, P.web[t.kind][q], x, y, cs, {rot}); },
  knot(g, l, x, y, cs, lit = 0) {
    if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut), rot = l.across ? 0 : Math.PI / 2, off = (1 - u) * .13 * cs, P = this.pic;   // two halves that reach for each other, or let go
    for (const h of [0, 1]) { const s = h ? off : -off, o = {rot, a: Math.sqrt(u), scale: lerp(.72, 1, u) + .1 * Math.sin(u * Math.PI)}, px = x + (l.across ? s : 0), py = y + (l.across ? 0 : s); if (lit < 1) put(g, P.knot[h][l.across ? 0 : 1], px, py, cs, o); if (lit > 0) put(g, P.knotHot[h], px, py, cs, {...o, a: o.a * lit}); }
  },
  way(from, b, straight, f) {
    const key = from + ',' + b + straight; let w = (this.ways ||= new Map()).get(key); if (!w) { const p = curve(from, b, straight ? 0 : BEND), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.ways.set(key, w = {p, L}); }
    const {p, L} = w, d = f * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const q = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return [lerp(p[i - 1][0], p[i][0], q), lerp(p[i - 1][1], p[i][1], q)];
  },

  live(g, v) {
    const {X, Y, cs, n, x0, y0, tiles, links, s, now, still, coreGlow, sinceLost, sinceCrack} = v, P = this.pic, jx = x0 - .36 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .36) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const dying = s.end ? clamp(1 - sinceLost / 1.3) ** 1.5 : 1, surge = still ? 0 : clamp(1 - sinceCrack / 1.5), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); }, beat = still ? .5 : .5 + .5 * Math.sin(now * 3.1);
    // once the core has cracked every web in the sewer wakes, outwards from the mushroom
    const wave = i => { if (sinceCrack < 0 || sinceCrack > 60) return 0; return .8 * (still ? 1 : sstep(0, .45, sinceCrack - Math.hypot(X(i) - vx, Y(i) - vy) / cs / (n + 1) * .9)); }, heat = tiles.map(t => t.kind && !t.busy ? t.lit * dying : 0), rot = t => t.rot % 4 * Math.PI / 2;
    this.gutter(g, v, dying, surge);
    tiles.forEach((t, i) => { const a = heat[i]; if (a <= 0) return; put(g, P.lamp[t.kind + (t.v < .5 ? 0 : 1)][t.rot % 4], X(i), Y(i), cs, {a: a * (.84 + .16 * beat), add: true}); put(g, P.spill[t.kind], X(i), Y(i), cs, {rot: rot(t), a: a * (.6 + .4 * surge), add: true}); });
    tiles.forEach((t, i) => { if (!t.kind || t.busy) return; const pulse = still ? .8 : .72 + .2 * Math.sin(now * 2.2 - i * .9), fresh = still ? 0 : clamp(1 - (now - t.at) / .55), a = Math.max(heat[i] * pulse, wave(i), .75 * fresh ** 1.5); if (a > 0) put(g, P.webHot[t.kind], X(i), Y(i), cs, {rot: rot(t), a}); });
    tiles.forEach((t, i) => { const o = v.lit.get(i); if (heat[i] > 0 && (!o || o.p >= 1 || o.p <= 0)) put(g, P.hot[t.kind], X(i), Y(i), cs, {rot: rot(t), a: heat[i]}); });
    this.filling(g, v, dying);
    for (const l of links) { const a = Math.min(l.a < 0 ? 1 : heat[l.a], l.b < 0 ? coreGlow : heat[l.b]) * (l.b < 0 || l.a < 0 ? dying : 1), x = x0 + l.x * cs, y = y0 + l.y * cs; if (l.shut > 0 && a < 1 && ((l.a >= 0 && heat[l.a] > 0) || (l.b >= 0 && heat[l.b] > 0) || sinceCrack < 60 && sinceCrack >= 0)) this.knot(g, l, x, y, cs); if (a > 0) { this.knot(g, l, x, y, cs, a); add(() => glow(g, x, y, cs * .27, LIVE, .4 * a * l.shut)); } }
    this.flow(g, v, dying, surge); this.sprouts(g, v, heat, surge); this.drain(g, v, jx, jy, dying, surge); this.giant(g, v, vx, vy, dying, surge); this.toadstool(g, v); this.crust(g, v);
    tiles.forEach((t, i) => { if (t.torn && !still) this.left(g, t, X(i), Y(i), cs, now); }); tiles.forEach((t, i) => { if (t.busy) this.turn(g, t, X(i), Y(i), cs, i, v); });
    if (!still) add(() => tiles.forEach((t, i) => { const u = (now - t.at) / .45; if (!t.kind || t.busy || u >= 1 || u < 0) return; for (const b of sides(s.grid.cells[i].m)) glow(g, X(i) + SIDE[b][0] * .88 * cs, Y(i) + SIDE[b][1] * .88 * cs, cs * (.1 + .16 * u), LIVE, .7 * (1 - u) ** 1.5); }));
    this.spores(g, v, heat, surge);
  },
  /* The turn: the pipe is pulled up, the web stretches and tears, the pipe turns with its rags trailing, comes down, and the threads grow back. */
  turn(g, t, x, y, cs, i, {now}) {
    const P = this.pic, q = t.rot % 4, q1 = (q + 1) % 4, h = t.lift, rising = t.owed && t.part === 0, SNAP = .5, base = (t.rot + (t.owed ? turning(t.part) : 0)) * Math.PI / 2, shake = rising ? .03 * Math.sin(now * 70) * h * (h < SNAP ? 1 : .3) : 0, rot = base + shake, sc = 1 + .13 * h, lift = -.035 * cs * h;
    if (rising && h >= SNAP && !t.ripped) { t.ripped = true; t.torn = {rot: t.rot, at: now}; spray(x, y, 9, {speed: 95, col: [170, 230, 110], life: .45, size: .8, fall: 60}); } if (!t.owed) t.ripped = false;
    const o = {rot, scale: sc}, sh = cs * (.03 + .1 * h); put(g, P.drop[t.kind], x + sh * .7, y + sh, cs, {rot, scale: 1 + .06 * h, a: 1 - .3 * h}); if (!t.ripped && t.owed) put(g, P.web[t.kind][q], x, y, cs, {rot: base, scale: 1 + .05 * h}); put(g, P.pipe[t.kind][q], x, y + lift, cs, o); if (t.part > 0) put(g, P.pipe[t.kind][q1], x, y + lift, cs, {...o, a: t.part});
    if (t.owed) {
      if (!t.ripped) { put(g, P.web[t.kind][q], x, y + lift * .5, cs, {rot: rot + shake, scale: 1 + .1 * h}); put(g, P.webHot[t.kind], x, y + lift * .5, cs, {rot: rot + shake, scale: 1 + .1 * h, a: .5 * h / SNAP}); }   // strained, about to go
      else { const lag = -.3 * Math.sin(t.part * Math.PI) + .05 * Math.sin(now * 31), curl = rising ? lerp(1.08, .96, (h - SNAP) / (1 - SNAP)) : .96, k = rising ? 1 : 1 - t.part * .35, r = {rot: rot + lag, scale: sc * curl}; put(g, P.stub[t.kind][q], x, y + lift, cs, {...r, a: k}); put(g, P.stubHot[t.kind], x, y + lift, cs, {...r, a: rising ? .9 : .9 - .35 * Math.sin(t.part * Math.PI)}); g.save(); g.globalCompositeOperation = 'lighter'; const B = sides(rotN(CANON[t.kind], 0)); for (const b of B) { const a = rot, [px, py] = SIDE[b], c = Math.cos(a), d = Math.sin(a); glow(g, x + (px * c - py * d) * .92 * cs * sc, y + lift + (px * d + py * c) * .92 * cs * sc, cs * .15, LIVE, .4); } g.restore(); }
    } else {   // growing back, the tips bright
      const u = clamp((1 - h) * 1.05), k = Math.min(3, .35 + u * 2.65), a = Math.floor(k), f = k - a, one = (j, al) => put(g, j < 3 ? P.grow[t.kind][j][q] : P.web[t.kind][q], x, y + lift, cs, {rot, scale: sc, a: al}); one(a, 1); if (f > .02 && a < 3) one(a + 1, f); put(g, P.webHot[t.kind], x, y + lift, cs, {rot, scale: sc * lerp(.8, 1, u), a: .75 * u ** 1.5});
    }
  },
  /* What the torn web leaves on the brick: it shrivels and goes. */
  left(g, t, x, y, cs, now) { const u = (now - t.torn.at) / (.42 * ui.pace); if (u >= 1) { t.torn = null; return; } const q = t.torn.rot % 4; const o = {rot: q * Math.PI / 2 + .05 * Math.sin(u * 9) * (1 - u), scale: 1 + .07 * Math.sin(Math.min(1, u * 3) * Math.PI / 2)}; put(g, this.pic.left[t.kind][q], x, y, cs, {...o, a: (1 - u) ** .6}); put(g, this.pic.leftHot[t.kind], x, y, cs, {...o, a: .95 * (1 - u) ** 1.4}); },
  filling(g, {X, Y, cs, lit, tiles}, dying) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [i, o] of lit) {
      if (o.p <= 0 || o.p >= 1 || tiles[i].busy) continue; const outs = sides(o.m).filter(b => b !== o.from), T3 = outs.length > 1;
      for (const b of outs) { g.beginPath(); for (let k = 0; k <= 10; k++) { const [x, y] = this.way(o.from, b, T3, .03 + .94 * o.p * k / 10); g[k ? 'lineTo' : 'moveTo'](X(i) + x * cs, Y(i) + y * cs); } for (const [w, c, a] of [[.12, '#0a7a18', .8], [.085, '#38ff40', .9], [.04, '#e6ff90', .9]]) { g.strokeStyle = c; g.globalAlpha = a * dying; g.lineWidth = w * cs; g.stroke(); } g.globalAlpha = 1; const [x, y] = this.way(o.from, b, T3, .03 + .94 * o.p); g.globalCompositeOperation = 'lighter'; glow(g, X(i) + x * cs, Y(i) + y * cs, cs * .36, LIVE, .9 * dying); glow(g, X(i) + x * cs, Y(i) + y * cs, cs * .15, PALE, .9 * dying); g.globalCompositeOperation = 'source-over'; }
    }
    g.restore();
  },
  /* What shows it moving: clots of light creeping through the split, from the drain to the mushroom. */
  flow(g, v, dying, surge) {
    if (dying <= 0) return; const {X, Y, cs, lit, tiles, still} = v, now = still ? 1 : v.now, order = new Map(), speed = surge > 0 ? 3.6 : 1.3; g.save(); g.globalCompositeOperation = 'lighter';
    for (const [i, o] of lit) { const k = o.parent >= 0 ? order.get(o.parent) + 1 : 0; order.set(i, k); if (o.p < 1 || tiles[i].busy) continue; const outs = sides(o.m).filter(b => b !== o.from), T3 = outs.length > 1; outs.forEach((b, w) => { for (let q = 0; q < 2; q++) { const u = now * speed * .5 + q / 2 - k, f = mod(u); if (T3 && w && f < .5) continue; for (let e = 0; e < 3; e++) { const p = f - e * .055; if (p < 0) continue; const [x, y] = this.way(o.from, b, T3, p); glow(g, X(i) + x * cs, Y(i) + y * cs, cs * (.17 - .035 * e), e ? LIVE : PALE, (.8 - .22 * e) * dying); } } }); }
    g.restore();
  },
  /* Small mushrooms come up beside a pipe once it is alive, and a crowd of them when the core cracks. */
  sprouts(g, v, heat, surge) {
    const {tiles, X, Y, cs, now, still, s, sinceCrack} = v, P = this.pic, SPOT = {I: [[.3, .16], [-.31, -.22], [.27, -.3], [-.28, .3]], L: [[-.25, .24], [.33, -.35], [-.33, -.08], [.12, .33]], T: [[-.29, .02], [.3, .31], [-.31, -.32], [.3, -.32]]};
    tiles.forEach((t, i) => { const on = heat[i] > .98 && !s.grid.cells[i].lock; if (!on) { t.up = heat[i] > 0 && t.up ? t.up : 0; if (!t.up) return; } else if (!t.up) t.up = now; const all = sinceCrack >= 0 && sinceCrack < 60; SPOT[t.kind].forEach(([a, b], k) => { if (k && !all) return; const from = k ? now - sinceCrack + .12 * k + .3 * hash(i, k, 121) : t.up + .25 * hash(i, 9, 121), u = still ? 1 : clamp((now - from) / .42); if (u <= 0) return; const c = u < 1 ? 1 - (1 - u) ** 3 + .28 * Math.sin(u * Math.PI) : 1; let [x, y] = [a, b]; for (let r = 0; r < t.rot % 4; r++) [x, y] = [-y, x]; const sz = (.62 + .24 * hash(i, k, 122)) * c, px = X(i) + x * cs, py = Y(i) + y * cs; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, px, py, cs * .22 * c, LIVE, (k ? .1 : .32) * heat[i]); g.restore(); put(g, P.little, px, py - .06 * cs * c, cs, {scale: sz, a: heat[i], rot: still ? 0 : .06 * Math.sin(now * 1.4 + i + k)}); }); });
  },
  spores(g, {tiles, X, Y, cs, now, still}, heat, surge) {   // they rise from whatever is alive
    if (still) return; g.save(); g.globalCompositeOperation = 'lighter'; tiles.forEach((t, i) => { if (heat[i] <= .5) return; for (let k = 0; k < (surge > 0 ? 6 : 2); k++) { const c = now * (.32 + .16 * hash(i, k, 123)) * (surge > 0 ? 1.6 : 1) + hash(i, k, 124), u = mod(c), id = Math.floor(c) & 63, x = (hash(id, i * 9 + k, 125) - .5) * .7, y = (hash(id, i * 9 + k, 126) - .5) * .6; glow(g, X(i) + (x + .07 * Math.sin(u * 7 + k + i)) * cs, Y(i) + (y - .75 * u) * cs, cs * (.035 + .03 * hash(id, k, 127)), PALE, .85 * Math.sin(u * Math.PI) * heat[i]); } }); g.restore();
  },
  gutter(g, {x0, y0, n, cs, now, still}, dying, surge) {   // the drain under the grid: the same slow green stream
    const y = y0 + (n + .275) * cs, w = (n - .72) * cs, x = x0 + n * cs / 2 - w / 2, t = still ? 3 : now; g.save(); g.beginPath(); g.roundRect(x, y - .065 * cs, w, .13 * cs, .05 * cs); g.clip(); g.fillStyle = 'rgba(16,92,34,.55)'; g.fillRect(x, y - .1 * cs, w, .2 * cs); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 2 * n; k++) { const u = mod(hash(k, 1, 129) + t * .02 * (.7 + .6 * hash(k, 2, 129))); glow(g, x + u * w, y + (hash(k, 3, 129) - .5) * .07 * cs, cs * (.16 + .2 * hash(k, 4, 129)), k % 3 ? [40, 190, 60] : [170, 220, 70], .32 + .5 * surge, cs * .035); } g.restore();
  },
  drain(g, {cs, now, still}, x, y, dying, surge) {
    const P = this.pic, b = still ? .5 : .5 + .5 * Math.sin(now * 2.6); put(g, P.drainDrop, x + cs * .02, y + cs * .05, cs); put(g, P.drain, x, y, cs); put(g, P.drainHot, x, y, cs, {a: dying * (.86 + .14 * b)}); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.42 + .3 * surge), LIVE, (.3 + .1 * b) * dying); if (!still) for (let k = 0; k < 4; k++) { const u = mod(now * (.8 + surge) + k / 4); glow(g, x + lerp(.05, .56, u) * cs, y + .015 * cs * Math.sin(k * 5 + u * 6), cs * .1, PALE, .8 * Math.sin(u * Math.PI) * dying); } g.restore();
  },
  /* The finish: a giant mushroom, asleep; the line lights it from inside. */
  giant(g, {cs, now, still, coreGlow, sinceCrack}, x, y, dying, surge) {
    const P = this.pic, on = coreGlow * dying, b = still ? 0 : Math.sin(now * 1.4), pop = still ? 0 : Math.sin(clamp(sinceCrack / .55) * Math.PI), sc = 1.04 + .012 * b + .02 * on * (still ? 0 : Math.sin(now * 6)) + .3 * pop, py = y - .1 * cs * pop, add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    add(() => glow(g, x, py, cs * (.62 + .9 * surge), LIVE, .1 + .03 * b + .45 * on)); for (const [dx, dy, k] of [[-.25, .25, .34], [.24, .29, .27]]) { put(g, P.big, x + dx * cs, py + dy * cs, cs, {scale: k}); if (on > 0) put(g, P.bigHot, x + dx * cs, py + dy * cs, cs, {scale: k, a: on}); }
    put(g, P.bigDrop, x + cs * .03, py + cs * .05, cs, {scale: sc}); put(g, P.big, x, py, cs, {scale: sc}); if (on > 0) put(g, P.bigHot, x, py, cs, {scale: sc, a: on * (still ? 1 : .86 + .14 * Math.sin(now * 5))}); add(() => { glow(g, x, py - .1 * cs, cs * .4, LIVE, .3 * on); if (surge > 0) glow(g, x, py, cs * .5, PALE, .75 * surge ** 2); });
    if (surge > 0) add(() => { for (let k = 0; k < 40; k++) { const a = k * 2.4, d = cs * (.2 + (1.2 + 4.6 * hash(k, 1, 131)) * (1 - surge ** 1.6)); glow(g, x + Math.cos(a) * d, py + Math.sin(a) * d * .9 - cs * .8 * (1 - surge), cs * (.06 + .08 * hash(k, 2, 131)), k % 3 ? LIVE : PALE, .9 * surge ** .8); } });   // a cloud of spores over the whole grid
  },
  /* Black ICE: it breathes; arming, it swells and its gills burn; killing, it throws its spores over everything. */
  toadstool(g, v) {
    const {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost} = v, P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 0, lost = s.end ? clamp(sinceLost / .18) : 0, jolt = clamp(1 - sinceArmed / .4), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), b = still ? .6 : .5 + .5 * Math.sin(now * (arming ? 14 : 1.7) + i), hot = clamp(.5 + .22 * b + .4 * jolt + .3 * power + lost), sw = still ? 0 : .035 * Math.sin(now * .9 + i) + .05 * power * Math.sin(now * 37), sc = 1 + .02 * b + .1 * jolt + .13 * power + .4 * lost;
      add(() => glow(g, x, y, cs * (.6 + .5 * lost), RED, .16 + .3 * power * b + .4 * lost));
      for (const [dx, dy, k, r] of [[-.29, .2, .42, -.16], [.3, .23, .34, .2], [0, .015, 1, 0]]) { const o = {scale: sc * k, rot: r + sw * (k < 1 ? -1.6 : 1)}, px = x + dx * cs, py = y + dy * cs; put(g, P.toadDrop, px + cs * .025, py + cs * .04, cs, o); put(g, P.toad, px, py, cs, o); put(g, P.gills, px, py, cs, {...o, a: hot}); }
      add(() => { glow(g, x, y - .03 * cs, cs * .36, RED, (.2 + .35 * power * b + .5 * lost) * hot, cs * .2); if (!still) for (let k = 0; k < (arming ? 9 : 3); k++) { const u = mod(now * (arming ? .9 : .28) + k / (arming ? 9 : 3) + hash(i, k, 133)); glow(g, x + (hash(i, k, 134) - .5) * .6 * cs + .04 * cs * Math.sin(u * 6 + k), y + (.05 + .4 * u) * cs * (k % 2 ? 1 : .7), cs * .045, [255, 90, 50], .8 * Math.sin(u * Math.PI)); } });
    });
  },
  /* Locked ICE: hard shelves over the pipe; held, they work loose; they break off one by one. */
  crust(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic;
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i);
      if (s.grid.cells[i].lock) { const all = still ? 1 : clamp((now - t.lockAt) / .5); put(g, P.crust, x, y, cs, {a: all}); if (held > 0) put(g, P.fissure, x, y, cs, {a: sstep(0, .7, held), add: true}); SHELVES.forEach((f, k) => { const u = clamp(all * 1.9 - k * .11), e = u * u * (3 - 2 * u), j = held && !still ? (hash(Math.floor(now * 40), i * 9 + k, 1) - .5) * .035 * held : 0, off = .07 * held * sstep(k / 12, 1, held); if (e > 0) put(g, P.shelf[k], x + (f.x * (off + .5 * (1 - e)) + j) * cs, y + (f.y * (off + .5 * (1 - e)) + j) * cs, cs, {a: e, scale: lerp(.6, 1, e), rot: j}); }); }
      else if (!still && now - t.brokeAt < .7) { const u0 = now - t.brokeAt; put(g, P.crust, x, y, cs, {a: clamp(1 - u0 / .22), scale: 1 + .3 * u0}); put(g, P.fissure, x, y, cs, {a: clamp(1 - u0 / .25), add: true}); SHELVES.forEach((f, k) => { const u = clamp((u0 - .02 * (7 - k)) / .54), e = 1 - (1 - u) ** 2; if (u < 1) put(g, P.shelf[k], x + f.x * cs * (.07 + 1.1 * e), y + f.y * cs * (.07 + 1.1 * e) + .5 * cs * u * u, cs, {a: (1 - u) ** .9, rot: (k % 2 ? 1 : -1) * 1.1 * e, scale: 1 - .3 * u}); }); }
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const c = s.breakers ? [255, 236, 170] : [235, 235, 235]; for (let k = 0; k < 24; k++) { const f = clamp(held * 24 - k), a = -Math.PI / 2 + (k + .5) * TAU / 24; glow(g, x + Math.cos(a) * cs * .7, y + Math.sin(a) * cs * .7, cs * (.08 + .05 * f), c, .22 + .78 * f); } g.restore(); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 10, x = cx - w / 2, y = 32 - .37 * U, P = this.pic; put(g, this.fitted.gauge, cx, 32, U);
    const len = Math.max(10, w * left / T.clockMax), k = low && !still ? .7 + .3 * Math.sin(now * 9) : 1, bar = low ? ['#5a2a00', '#ff9a1e', '#ffe2a0'] : ['#123048', '#6fa8d8', '#e4f3ff'];   // daylight; amber when low: green is the line's, red is black ICE's
    g.save(); const f = g.createLinearGradient(0, y - 4.5, 0, y + 4.5); f.addColorStop(0, bar[1]); f.addColorStop(.28, bar[2]); f.addColorStop(.5, bar[1]); f.addColorStop(1, bar[0]); g.globalAlpha = k; g.fillStyle = f; g.beginPath(); g.roundRect(x, y - 4, len, 8, 3); g.fill(); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x + len - 4, y, 12, low ? [255, 176, 60] : SKY, .7 * k); g.restore();
    const say = (t, x, y, size, c, halo = '#000', wt = 700) => { g.save(); g.font = `${wt} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 16, low ? '#ffc266' : '#e2f0fa', low ? '#a05000' : '#3a78a8'); say('GRID ' + s.grid.number, cx, ty, 13, '#c9c2b2'); for (let i = 0; i < T.breakersMax; i++) put(g, P.icon, W - 6 - 1.12 * U + (i - 1) * 18, ty, 28, {a: i < s.breakers ? 1 : .2});
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000', 800); say(t, cx, y, size, c, '#000', 800); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 15, '#ff8a72'); tell('Tap to try this grid again', my + 21, 12, '#e6e6da'); } else if (s.mode === 'card') tell(words, my, 15, '#d8ff9a'); else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#ff8a72');
  },

  landed(i, {X, Y, cs}) { spray(X(i), Y(i), 7, {speed: 70, col: [150, 240, 90], life: .5, size: .7, fall: -40}); },
  joined(l, {x0, y0, cs, lit}) { if (lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b)) spray(x0 + l.x * cs, y0 + l.y * cs, 8, {speed: 70, col: LIVE, life: .45, size: .9, fall: -60}); },
  crept(i, {X, Y, cs}) { spray(X(i), Y(i), 6, {speed: 60, col: [220, 206, 160], life: .4, fall: 60}); },
  broke(i, {X, Y, cs}) { spray(X(i), Y(i), 22, {speed: 180, col: [236, 220, 170], life: .5, fall: 260}); },
  cracked({x0, y0, n, cs, s}) { spray(x0 + (n + .36) * cs, y0 + (s.grid.r1 + .5) * cs, 28, {speed: 220, col: LIVE, life: .9, fall: -30}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: RED, life: .8, size: 1.3, fall: 40}); }); },
};
