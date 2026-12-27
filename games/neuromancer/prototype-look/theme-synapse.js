/* PROTOTYPE, throwaway. Theme "Synapse" (round 3): dark cells in soft membranes, each with a neuron on it whose arms draw in, flow and
   reach out again when it is turned; orange impulses when live; frozen gel, a dead cell with red claws, an eye and a brain. See engine.js. */
const RES = 200, LOW = 116, LIVE = [255, 122, 20], LIVE1 = [1.5, .56, .07], PALE = [255, 226, 168], BLUE = [84, 158, 255], RED = [255, 22, 26];
const FONT = 'ui-rounded,"Avenir Next","Nunito","Segoe UI",system-ui,sans-serif', mod = (v, m = 1) => ((v % m) + m) % m, bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
/* Under water, in the dark: a soft blue light above, a fainter violet one from the right, a little teal from below. */
function env(rx, ry, ro, out) {
  const w = .15 + ro * .6, k = 1 - .55 * ro, A = 1.7 * k * bell((ry + .55 + rx * .35) / w), B = .6 * k * bell((rx - .8 + ry * .2) / w), C = .4 * k * bell((ry - .78) / (w * 1.3)), base = .07 + .15 * clamp(.4 - ry * .6);
  out[0] = base * .3 + A * .42 + B * .5 + C * .05; out[1] = base * .7 + A * .82 + B * .34 + C * .55; out[2] = base * 1.7 + A * 1.45 + B * 1.2 + C * .8;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const tissue = (o, l = .06, ro = .3) => col(o, l * .2, l * .58, l * 1.85, .3, ro * .8), lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
const swell = (d, w, top) => { const t = clamp(-d / w); return top * Math.sqrt(1 - (1 - t) * (1 - t)); };
/* Yarn: fine threads, wound in patches that cross each other. 0..1. */
const yarn = (x, y, f, s) => { const n = noise(x * f * .05 + 9, y * f * .05 + 9, s), w = .3 * n, a = .5 + .5 * Math.cos((x * .8 + y * .6 + w) * f), b = .5 + .5 * Math.cos((x * .5 - y * .87 + w) * f); return lerp(a, b, sstep(.44, .56, noise(x * f * .07 + 40, y * f * .07 + 40, s + 1))); };

/* ---- the neuron ----
   A body and its arms. `lift` 0..1 draws the arms in, `u` 0..1 lets them flow a quarter round, each a little after the one before.
   Canonical arms as in engine.js: I north-south, L north-east, T north-east-south; `rot` quarter turns. */
const ARMS = {I: [0, 2], L: [0, 1], T: [0, 1, 2]}, SOMA = {I: [0, 0], L: [.065, -.065], T: [.03, 0]}, STEPS = 8;
const TWIGS = {I: [[.86, .27], [1.2, .2], [2.88, .27], [3.2, .19]], L: [[2.1, .26], [2.52, .3], [3, .24]], T: [[2.72, .25], [3.06, .3], [3.4, .2]]};   // angle in quarter turns from north, length
const bez = (a, b, c, t) => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]], north = (q, r) => [Math.sin(q * Math.PI / 2) * r, -Math.cos(q * Math.PI / 2) * r];
function neuron(kind, lift = 0, u = 0) {
  const arms = [], S = SOMA[kind], turnS = Math.PI / 2 * turning(u), k0 = 1 - .75 * lift, S1 = [(S[0] * Math.cos(turnS) - S[1] * Math.sin(turnS)) * k0, (S[0] * Math.sin(turnS) + S[1] * Math.cos(turnS)) * k0], many = ARMS[kind].length;
  const add = (tip, mid, rad, twig) => { const p = [], r = []; for (let k = 0; k <= STEPS; k++) { p.push(bez(S1, mid, tip, k / STEPS)); r.push(rad(k / STEPS)); } arms.push({p, r, twig}); };
  ARMS[kind].forEach((a, j) => {   // the root of an arm goes first, its tip follows
    const lag = .22 * (1 - j / Math.max(1, many - 1)), root = turning(clamp(u * 1.55 - lag)), tip = turning(clamp(u * 1.55 - lag - .33)), len = lerp(.412, .245 + .03 * Math.sin(u * Math.PI), lift);
    add(north(a + tip, len), north(a + root, len * .56), t => lerp(lerp(.098, .056, sstep(0, .55, t)) + .026 * sstep(.66, 1, t), .085 - .035 * t, lift));
  });
  for (const [a, l] of TWIGS[kind]) { const q = a + turning(u); add(north(q + .16 * (1 - lift), l * (1 - .5 * lift) + .04), north(q - .1, l * .5), t => .036 * (1 - t) + .009, true); }
  return {arms, S: S1, r: .118 + .035 * lift};
}
/* Where a point lies: e below 0 inside; v across (-1..1) and t along the nearest arm, tw: on a twig. */
const at = {e: 0, v: 0, t: 0, tw: 0, s: 0};
function find(N, x, y) {
  const s = Math.hypot(x - N.S[0], y - N.S[1]) - N.r; let e = s, twig = 9, best = 9; at.v = at.t = 0; at.s = s;
  for (const A of N.arms) {
    let d = 9, v = 0, t = 0; const {p, r} = A;
    for (let k = 0; k < STEPS; k++) { const a = p[k], b = p[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy + 1e-9, f = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L), ox = x - a[0] - dx * f, oy = y - a[1] - dy * f, R = lerp(r[k], r[k + 1], f), q = Math.sqrt(ox * ox + oy * oy) - R; if (q < d) { d = q; v = (ox * -dy + oy * dx) / Math.sqrt(L) / R; t = (k + f) / STEPS; } }
    if (A.twig) twig = Math.min(twig, d); else { e = smin(e, d, .07); if (d < best) { best = d; at.v = clamp(v, -1, 1); at.t = t; } }
  }
  at.tw = twig < e ? 1 : 0; at.e = smin(e, twig, .035); return at.e;
}
/* How the bundle's fibres lie at that point: -1..1, twisting along the arm, wound round the body. */
const fibre = (x, y) => { const b = sstep(-.005, -.06, at.s), a = Math.cos(Math.asin(at.v) * 5 + at.t * 7), c = Math.cos((x * .75 + y * .66 + .25 * noise(x * 7 + 9, y * 7 + 9, 4)) * 85); return at.tw ? 0 : lerp(a, c * .8, b); };
function nerveFn(N, res) {
  return (x, y, o) => {
    const e = find(N, x, y); o.a = .5 - e * res; if (o.a <= 0) return; const f = fibre(x, y), k = sstep(0, -.04, e), l = at.tw ? .1 + .1 * k : .27 + .24 * k + .13 * f * k;
    o.h = .1 + swell(e, .125, .125) + .008 * f * k; col(o, l * .3, l * .7, l * 1.6, .2, .22); lampOn(o, BLUE, at.tw ? .02 : .05 * (1 - k) + .035);
  };
}
/* The same neuron while it fires: light from inside, fibre by fibre. */
const firing = N => paint(RES, 1, 1, (x, y) => { const e = find(N, x, y); if (e > .01) return [0, 0, 0, 0]; const f = fibre(x, y), k = sstep(.004, -.066, e) * (at.tw ? .62 : 1), l = clamp(k * (.84 + .2 * f) + .16 * sstep(.02, -.09, at.s)); return [lerp(168, 255, sstep(0, .35, l)), l < .6 ? lerp(40, 128, l / .6) : lerp(128, 226, (l - .6) / .4), l < .6 ? lerp(2, 22, l / .6) : lerp(22, 150, (l - .6) / .4), .5 - e * RES]; });
const shadeOf = (m, k) => { const r = Math.round(m.res * .035), b = blurred(m.a, m.W, m.H, r); return paint(m.res, m.w, m.h, (x, y) => [0, 2, 10, k * b[Math.min(m.H - 1, Math.floor((y + m.h / 2) * m.res)) * m.W + Math.min(m.W - 1, Math.floor((x + m.w / 2) * m.res))]]); };

/* ---- the cell under it: yarn, or facets held in a web ---- */
const SITES = Array.from({length: 13}, (_, k) => { const a = k * 2.4, r = .47 * Math.sqrt((k + .3) / 13); return [Math.cos(a) * r + .07 * (hash(k, 1, 31) - .5), Math.sin(a) * r + .07 * (hash(k, 2, 31) - .5), hash(k, 3, 31) - .5, hash(k, 4, 31) - .5]; });
const near = {w: 0, k: 0};
function facet(x, y, sites) { let a = 9, b = 9; for (let k = 0; k < sites.length; k++) { const d = Math.hypot(x - sites[k][0], y - sites[k][1]); if (d < a) { b = a; a = d; near.k = k; } else if (d < b) b = d; } near.w = (b - a) / 2; return near; }
const cellE = (x, y, v) => sdBox(x, y, .474, .474, .25) + (v ? .008 : .01) * Math.cos(Math.atan2(y, x) * (v ? 7 : 5) + 1 + v) * sstep(.3, .45, Math.hypot(x, y));
function cellFn(v, res) {
  return (x, y, o) => {
    const e = cellE(x, y, v), n = noise(x * 4 + 9, y * 4 + 9, 3), rim = sstep(-.015, -.09, e); o.a = .5 - e * res; if (o.a <= 0) return; o.h = swell(e, .2, .15);
    if (v) { const t = yarn(x, y, 82, 21); o.h += (.013 * t - .006) * rim; tissue(o, .03 + .06 * t * rim + .02 * n, .3); }
    else { const {w, k} = facet(x + .03 * n, y - .03 * n, SITES), s = SITES[k], web = sstep(.036, .004, w) * rim; o.h += ((x - s[0]) * s[2] + (y - s[1]) * s[3]) * .5 * rim - .01 * sstep(.07, .02, w) + .024 * web; tissue(o, .026 + .022 * n + .075 * web, lerp(.14, .36, web)); }
    lampOn(o, BLUE, .09 * sstep(-.06, -.005, e));   // light held in the membrane's edge
  };
}
/* Between the cells: dark gel, with a small knot of thread at every corner. */
function gelFn(x, y, o) {
  const X = .5 - Math.abs(x), Y = .5 - Math.abs(y), k = Math.hypot(X, Y), n = noise(x * 6 + 20, y * 6 + 20, 5); tissue(o, .02 + .02 * n, .25); o.h = -.1;
  const r = .036 * Math.exp(-Math.max(X, Y) / .2) + .008, e = smin(smin(X, Y, .05) - r, k - .06, .06); if (e < 0) { o.h = -.05 + swell(e, .06, .09); tissue(o, .13, .3); lampOn(o, BLUE, .03 * sstep(.09, 0, k)); }
}
/* A synapse: two feet in one soft bulb. */
function jointFn(x, y, o) { const e = Math.hypot(x * 1.12, y) - .083 - .012 * Math.cos(Math.atan2(y, x) * 2); o.a = .5 - e * RES; if (o.a <= 0) return; const s = .5 + .5 * Math.cos(y * 105); o.h = .16 + swell(e, .08, .1) + .005 * s; col(o, .14 + .05 * s, .38 + .1 * s, .85 + .1 * s, .15, .18); lampOn(o, BLUE, .07); if (Math.abs(x) < .012) o.h -= .012; }

/* ---- locked ICE: a sheath of frozen gel. It breaks into the pieces it cracks along. ---- */
const SHARDS = Array.from({length: 9}, (_, k) => { const a = k * 2.4 + .5, r = k ? .38 * Math.sqrt(k / 8) : 0; return [Math.cos(a) * r, Math.sin(a) * r]; });
const frostN = (x, y) => .72 * noise(x * 6 + 30, y * 6 + 30, 7) + .28 * noise(x * 13 + 30, y * 13 + 30, 8);
function iceFn(piece) {
  return (x, y, o) => {
    const e = sdBox(x, y, .492, .492, .2) + .006 * Math.cos(Math.atan2(y, x) * 9), f = frostN(x, y), r = Math.hypot(x, y); let a = .5 - e * RES; if (a <= 0) { o.a = 0; return; }
    if (piece >= 0) { facet(x + .05 * f, y - .05 * f, SHARDS); if (near.k !== piece) { o.a = 0; return; } a = Math.min(a, near.w * RES * .7); }
    const edge = sstep(-.17, -.02, e), frost = sstep(.36, .68, f + .32 * edge); o.h = .24 + swell(e, .16, .14) + .07 * f; const l = .3 + .35 * f + .2 * edge; col(o, l * .42, l * .78, l * 1.45, .45, .1); lampOn(o, [110, 170, 255], .14 * edge); o.a = clamp(a) * clamp(.13 + .2 * frost + .52 * edge * (.6 + .6 * f) + .08 * sstep(.2, .45, r)) * (piece >= 0 ? 1.25 : 1);
  };
}

/* ---- black ICE: a dead cell, shrunken and split, with red claws ---- */
const CLAWS = 6, HOLD = .13;
function clawFn(rot) {   // its root at (0, 0), reaching out and hooking round; `rot` is its place, for the light
  const c = Math.cos(rot), s = Math.sin(rot);
  return (x, y, o) => { const u = x * c + y * s, v = y * c - x * s, t = clamp(u / .33), mid = .3 * u * u * 3.4 - .06 * Math.sin(t * Math.PI), w = .078 * (1 - t) ** .75 + .003, e = Math.max(Math.abs(v - mid) * .86 - w, u - .33, -u - .03); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 + .07 * Math.sin(t * 2.4) + Math.sqrt(Math.max(0, w * w - ((v - mid) * .86) ** 2)); const l = sstep(.1, .8, t); col(o, lerp(.1, .85, l), .012, .016, .8, .2); lampOn(o, [255, 8, 10], .03 + .3 * l); };
}
const huskE = (x, y) => { const a = Math.atan2(y, x); return Math.hypot(x, y) - .215 - .022 * Math.cos(a * 6 + .4) - .014 * Math.cos(a * 11 + 2); };
/* Distance to the nearest of five fissures that run out from the middle and close towards the rim, in widths: 0 in one, 1 at its lip. */
const split = (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x) + 1.1 * (noise(x * 9 + 50, y * 9 + 50, 15) - .5) + .3, st = TAU / 5, d = Math.abs(mod(a, st) - st / 2) * r, w = .034 * (1 - clamp(r / .2)) + .002; return d / w; };
function huskFn(x, y, o) { const e = huskE(x, y), n = noise(x * 13 + 9, y * 13 + 9, 17), c = split(x, y); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .16 + swell(e, .16, .16) + .03 * n - .05 * sstep(1.6, .4, c); col(o, .012 + .02 * n, .008 + .01 * n, .012 + .014 * n, .3, .2); }
function graveFn(x, y, o) { const e = cellE(x, y, 0), a = Math.atan2(y, x), r = Math.hypot(x, y), t = Math.cos(a * 17 + 4 * noise(x * 5 + 9, y * 5 + 9, 8)); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = swell(e, .1, .1) - .1 * sstep(.44, .12, r) + .014 * t * sstep(.12, .3, r); col(o, .03 + .02 * t, .004, .008, .75, .3); }

/* ---- start and finish ---- */
const EYE = .235, almond = (x, y, open = 1) => { const q = clamp(1 - (x / .262) ** 2); return Math.abs(y) - .185 * open * q ** .75; };
function lidFn(open) {
  return (x, y, o) => { const e = Math.hypot(x, y * .88) - .32 + .008 * Math.cos(Math.atan2(y, x) * 9), a = open ? almond(x, y) : 1; o.a = Math.min(.5 - e * RES, .5 + a * RES); if (o.a <= 0) return; const lip = Math.exp(-(((a - .02) / .02) ** 2)), t = yarn(x, y, 90, 25); o.h = .1 + swell(e, .15, .17) + (open ? .035 * lip : .05 * Math.exp(-((Math.abs(y - .05 + x * x * .8) / .022) ** 2)) * sstep(.26, .2, Math.abs(x))) + .008 * t; tissue(o, .1 + .05 * t + .08 * lip * open, .28); };
}
const eyeBall = () => paint(RES, .56, .56, (x, y) => {
  const r = Math.hypot(x, y) / EYE, a = Math.atan2(y, x), ball = Math.sqrt(Math.max(0, 1 - r * r)), l = (.22 + .78 * ball) * clamp(.82 - (x + y) * 1.1), iris = sstep(.66, .57, r), f = .6 + .6 * noise(mod(a / TAU * 46, 46) + 2, r * 4, 5), ring = Math.exp(-(((r - .34) / .1) ** 2)), dark = sstep(.44, .62, r);
  return [lerp(196 * l, (46 + 190 * ring) * f * (1 - .5 * dark), iris), lerp(214 * l, (150 + 40 * ring) * f * (1 - .5 * dark), iris), lerp(240 * l, (245 - 120 * ring) * f * (1 - .35 * dark), iris), sstep(1, .95, r)];
});
/* The brain, seen from above: two halves of deep folds. */
const brainE = (x, y) => Math.hypot(x * 1.12, y * .87) - .315 + .012 * Math.cos(Math.atan2(y, x) * 9 + 1) + .04 * Math.exp(-((x / .035) ** 2)) * sstep(.2, .34, Math.abs(y));
const folds = (x, y) => { const X = Math.abs(x), n = noise(X * 8.5 + 3, y * 8.5 + 40, 33) + .35 * noise(X * 17 + 9, y * 17 + 20, 34); return .5 + .5 * Math.cos(n * 15); };   // 1 on a crest, 0 in a groove
function brainFn(x, y, o) { const e = brainE(x, y); o.pd = Math.hypot(x, y); o.a = .5 - e * RES; if (o.a <= 0) return; const f = folds(x, y) ** .6, mid = Math.exp(-((x / .016) ** 2)); o.h = .06 + swell(e, .24, .22) + .042 * f - .07 * mid; const l = .1 + .26 * f; col(o, l * .8, l * .9, l * 1.35, .1, .26); lampOn(o, BLUE, .02 + .02 * f); }
function leadFn(s, res) { const N = {arms: [{p: Array.from({length: STEPS + 1}, (_, k) => [s * .3 * k / STEPS, 0]), r: Array.from({length: STEPS + 1}, (_, k) => .062 + .03 * sstep(.6, 1, k / STEPS) + .02 * sstep(.4, 0, k / STEPS))}], S: [0, 0], r: .05}; return N; }

/* The case: a skin of dark tissue; braids of nerve run round it, knotted at the corners. */
function braid(s, w, o, k, big = 1) {   // s along, w across from its middle
  let top = -9; for (let j = 0; j < 4; j++) {
    const ph = j * TAU / 4 + (j % 2) * .5, q = s * 1.9 + ph, c = Math.sin(q) * .15 * big, r = (.062 + .026 * Math.sin(s * 1.3 + j * 2.2)) * big, u = (w - c) / r; if (Math.abs(u) >= 1) continue;
    const h = .04 + .05 * Math.cos(q) + 1.1 * r * Math.sqrt(1 - u * u); if (h > top) { top = h; const f = .5 + .5 * Math.cos(Math.asin(u) * 5 + s * 9); o.h = .07 + h + .006 * f; tissue(o, .085 + .075 * f + .04 * k + (j === 1 ? .05 : 0), .3); }
  } return top > -9;
}
function caseFn(n, res) {
  const g = n / 2, tag = Math.min(1.45, g * .6);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const e = sdBox(x, y, g + .68, g + .49, .34) + .012 * Math.sin((ay > g ? x : y) * 5 + 1) + .008 * Math.sin((ay > g ? x : y) * 11), k = noise(x * 2.2 + 30, y * 2.2 + 30, 5); o.a = .5 - e * res; if (o.a <= 0) return;
    o.h = swell(e, .16, .13); tissue(o, .035 + .03 * k, .3); lampOn(o, BLUE, .06 * sstep(-.05, 0, e));
    if (i0 < .06) { o.h = .07 + .05 * Math.sin(clamp(i0 / .06) * Math.PI); tissue(o, .11, .28); return; }
    const kx = ax - g - .37, ky = ay - g - .2, kr = Math.hypot(kx, ky);
    if (kr < .25) { const t = yarn(x + 3, y + 5, 74, 27); o.h = .1 + 1 * Math.sqrt(.25 ** 2 - kr * kr) + .013 * t; tissue(o, .07 + .13 * t, .32); return; }
    if (ay > g) { const v = ay - g - .275; if (Math.abs(v) < .2) braid(x * (y < 0 ? 1 : -1) + 3, v, o, k, .82); if (y < 0) { const p = sdBox(x, v, tag, .135, .135); if (p < .04) { o.h = .16 + swell(p - .04, .045, .06); tissue(o, .13, .25); } if (p < 0) { o.h = .2 - .07 * clamp(-p / .05); tissue(o, .014, .14); } } }
    else { const v = ax - g - .35; if (Math.abs(v) < .27) braid(y + (x > 0 ? 2 : 0), v, o, k, 1.12); }
  };
}

/* ---- behind it all: a network out of focus, in three depths ---- */
function soften(c, f) { let s = c; const steps = Math.round(Math.log2(f)), sizes = []; for (let k = 0; k < steps; k++) { sizes.push([s.width, s.height]); const t = canvasOf(s.width / 2, s.height / 2), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, t.width, t.height); s = t; } while (sizes.length) { const [w, h] = sizes.pop(), t = canvasOf(w, h), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h); s = t; } return s; }
/* Grow cells with branches: roots [x, y, r of the body, branches]. Returns the stamps and the paths the sparks run on. */
function grow(roots, seed, reach) {
  const stamps = [], paths = []; let id = 0;
  const limb = (x, y, a, r, len, gen, path) => { const k0 = ++id, N = Math.ceil(len / Math.max(1.2, r * .28)), bendy = (hash(k0, 1, seed) - .5) * 1.5; let q = a; for (let k = 0; k < N; k++) { const f = k / N, R = Math.max(.9, r * (gen ? 1 - .45 * f : .42 + .58 * Math.exp(-f * 6) - .1 * f)); q = a + bendy * f + .5 * (noise(f * 3 + k0 * 7, 1, seed) - .5); x += Math.cos(q) * len / N; y += Math.sin(q) * len / N; stamps.push([x, y, R]); if (k % 3 === 0) path.push([x, y]); }
    if (gen < 3) { const more = hash(k0, 2, seed) < .3 ? 3 : 2; for (let m = 0; m < more; m++) limb(x, y, q + (m - (more - 1) / 2) * (.75 + .3 * hash(k0, 3 + m, seed)), r * (gen ? .52 : .3), len * (.5 + .3 * hash(k0, 6 + m, seed)), gen + 1, m ? [...path.slice(-1)] : path); } paths.push(path); };
  for (const [x, y, r, n] of roots) { const a0 = hash(x | 0, y | 0, seed) * TAU; for (let k = 0; k < n; k++) { const a = a0 + (k + .5 * hash(k, 9, seed + r | 0)) * TAU / n; limb(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, a, r * .62, reach * (.8 + .5 * hash(k, 8, seed)), 0, [[x, y]]); } stamps.push([x, y, r]); }
  return {stamps, paths: paths.filter(p => p.length > 8)};
}
function weave(w, h, stamps, cols) { const c = canvasOf(w, h), x = c.getContext('2d'); for (const [f, off, i] of [[1, 0, 0], [.78, .14, 1], [.5, .3, 2], [.24, .42, 3]]) { x.fillStyle = cols[i]; x.beginPath(); for (const [px, py, r] of stamps) { const R = r * f; x.moveTo(px - r * off * .7 + R, py - r * off); x.arc(px - r * off * .7, py - r * off, R, 0, TAU); } x.fill(); } return c; }
/* The cell in the middle of the view: dark facets wrapped in an orange web. */
const DIRS3 = Array.from({length: 46}, (_, k) => { const z = 1 - (k + .2 + .9 * hash(k, 5, 44)) / 46 * 1.5, a = k * 2.39996 + 1.5 * hash(k, 1, 44), r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, Math.sin(a) * r, z, hash(k, 2, 44) - .5, hash(k, 3, 44) - .5]; }), CORE = .42;
function wrap(x, y) { const r = Math.hypot(x, y) / CORE, z = Math.sqrt(Math.max(0, 1 - r * r)), X = x / CORE, Y = y / CORE; let a = -9, b = -9, q = 0; for (let k = 0; k < DIRS3.length; k++) { const s = DIRS3[k], d = X * s[0] + Y * s[1] + z * s[2]; if (d > a) { b = a; a = d; q = k; } else if (d > b) b = d; } near.w = Math.acos(Math.min(1, b)) - Math.acos(Math.min(1, a)); near.k = q; return z; }
function coreFn(x, y, o) { const e = Math.hypot(x, y) - CORE; o.a = clamp(.5 - e * 60); if (o.a <= 0) return; const z = wrap(x, y), {w, k} = near, s = DIRS3[k], th = .5 + 1.1 * noise(x * 7 + 9, y * 7 + 9, 45), web = sstep(.12 * th, .02 * th, w); o.h = CORE * .8 * z + (x * s[3] + y * s[4]) * .3 + .035 * web; tissue(o, .05, .16); if (web > 0) { col(o, lerp(o.r, .5, web), lerp(o.g, .15, web), lerp(o.b, .03, web), .1, .4); lampOn(o, LIVE, .1 * web * z); } }

THEMES.synapse = {
  name: 'Synapse', bend: .4, motion: {up: .165, turn: .31, down: .15},
  *bake() {
    const P = this.pic; P.nerve = {}; P.fire = {}; P.drop = {}; P.morph = {}; P.lamp = {}; P.spill = {};
    P.cell = []; for (const v of [0, 1]) { P.cell.push(shade(makeMap(RES, 1, 1, cellFn(v, RES), {dirt: .4}), env)); yield; }
    for (const kind of ['I', 'L', 'T']) {
      const N = neuron(kind), m = makeMap(RES, 1, 1, nerveFn(N, RES), {dirt: .25}); P.nerve[kind] = []; for (let q = 0; q < 4; q++) { P.nerve[kind].push(shade(m, env, {q})); yield; } P.drop[kind] = shadeOf(m, .85); P.fire[kind] = firing(N); yield;
      P.spill[kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), e = Math.max(0, find(N, clamp(x, -.5, .5), clamp(y, -.5, .5))), d = Math.hypot(e, out); return [...LIVE, .36 * Math.exp(-d * d * 22) * sstep(.5, .15, out)]; }); yield;
      // the morph, frame by frame: 4 drawing in, then 9 flowing round
      P.morph[kind] = []; for (let k = 1; k <= 13; k++) { const M = makeMap(LOW, 1, 1, nerveFn(k <= 4 ? neuron(kind, k / 4) : neuron(kind, 1, (k - 4) / 10), LOW), {dirt: .2}); P.morph[kind].push({q: [0, 1, 2, 3].map(q => shade(M, env, {q})), drop: shadeOf(M, .85)}); yield; }
    }
    for (const v of [0, 1]) { const m = makeMap(LOW, 1, 1, cellFn(v, LOW), {dirt: .4}); for (const kind of ['I', 'L', 'T']) { const N = neuron(kind); P.lamp[kind + v] = []; for (let q = 0; q < 4; q++) { for (let j = 0, i = 0; j < m.H; j++) for (let k = 0; k < m.W; k++, i++) { let x = (k + .5) / LOW - .5, y = (j + .5) / LOW - .5; for (let r = 0; r < q; r++) [x, y] = [y, -x]; m.pd[i] = Math.max(0, find(N, x, y) + .05); } P.lamp[kind + v].push(lamplight(m, LIVE1, {up: .16, reach: .1, power: 1.5})); } yield; } }
    P.gel = shade(makeMap(RES, 1, 1, gelFn, {dirt: .3}), env); { const m = makeMap(RES, .24, .24, jointFn, {dirt: 0}); P.joint = [shade(m, env), shade(m, env, {q: 1})]; } P.jointLit = paint(RES, .24, .24, (x, y) => { const r = Math.hypot(x * 1.12, y) / .092, k = clamp(1 - r * r); return [255, lerp(96, 238, k), lerp(8, 190, k * k), sstep(1, .82, r)]; }); yield;
    P.ice = shade(makeMap(RES, 1, 1, iceFn(-1), {dirt: 0}), env); yield; P.shard = []; for (let k = 0; k < SHARDS.length; k++) { P.shard.push(shade(makeMap(LOW, 1, 1, iceFn(k), {dirt: 0}), env)); yield; }
    P.crack = paint(RES, 1, 1, (x, y) => { const f = frostN(x, y), {w} = facet(x + .05 * f, y - .05 * f, SHARDS), e = sdBox(x, y, .48, .48, .19); return [225, 242, 255, sstep(0, -.03, e) * (.95 * Math.exp(-((w / .009) ** 2)) + .3 * Math.exp(-((w / .035) ** 2)))]; }); yield;
    P.dusk = [0, 1].map(v => paint(RES, 1, 1, (x, y) => [44, 12, 2, .74 * sstep(0, -.05, cellE(x, y, v))])); P.grave = shade(makeMap(RES, 1, 1, graveFn, {dirt: .4}), env); { const m = makeMap(RES, .6, .6, huskFn, {dirt: .3}); P.husk = shade(m, env); } P.splits = paint(RES, .6, .6, (x, y) => { const c = split(x, y), e = huskE(x, y); return [255, lerp(6, 96, Math.exp(-c * c * 2)), lerp(8, 52, Math.exp(-c * c * 2)), sstep(0, -.05, e) * (.95 * Math.exp(-c * c * .8) + .3 * Math.exp(-c * .5))]; }); yield;
    P.claw = []; for (let k = 0; k < CLAWS; k++) { P.claw.push(shade(makeMap(RES, .8, .8, clawFn(k * TAU / CLAWS), {dirt: .1}), env)); yield; }
    P.lid = shade(makeMap(RES, .72, .8, lidFn(1), {dirt: .3}), env); P.shut = shade(makeMap(RES, .72, .8, lidFn(0), {dirt: .3}), env); yield; P.eye = eyeBall(); P.pupil = paint(RES, .3, .3, (x, y) => [3, 5, 14, sstep(.1, .088, Math.hypot(x, y))]); P.wet = paint(RES, .56, .56, (x, y) => { const r = Math.hypot(x, y) / EYE, a = almond(x, y); return [225, 238, 255, .9 * sstep(1, .3, Math.hypot((x + .07) / .045, (y + .075) / .034)) + .3 * sstep(1, .2, Math.hypot((x - .07) / .05, (y - .08) / .02)) * sstep(1, .9, r)]; }); P.lidShade = paint(RES, .56, .56, (x, y) => [0, 4, 16, .75 * sstep(-.075, .0, almond(x, y - .03)) * sstep(1.02, .98, Math.hypot(x, y) / EYE)]); yield;
    { const m = makeMap(RES, .8, .84, brainFn, {dirt: .6}); P.brain = shade(m, env); P.brainLit = lamplight(m, LIVE1, {at: [0, 0], up: .5, reach: .26, power: 1.1}); } P.thought = paint(RES, .8, .84, (x, y) => { const e = brainE(x, y), f = folds(x, y), k = sstep(.45, .95, f), l = clamp(1 - Math.hypot(x, y) * 1.3); return [255, lerp(84, 214, k * l), lerp(8, 130, k * l), sstep(0, -.05, e) * (.35 + .65 * k) * (.6 + .4 * l)]; }); yield;
    P.lead = {}; for (const s of [1, -1]) { const N = leadFn(s); P.lead[s] = shade(makeMap(RES, 1, .3, nerveFn(N, RES), {dirt: .2}), env); P.lead[s + 'lit'] = (() => { const f = firing(N), c = canvasOf(RES, .3 * RES); c.getContext('2d').drawImage(f.c, 0, -.35 * RES); return {c, w: 1, h: .3}; })(); } yield;
    P.core = shade(makeMap(230, 1, 1, coreFn, {dirt: .4}), env); P.web = paint(230, 1, 1, (x, y) => { const e = Math.hypot(x, y) - CORE; if (e > 0) return [0, 0, 0, 0]; const z = wrap(x, y), w = near.w; return [255, lerp(110, 200, sstep(.06, 0, w)), lerp(14, 90, sstep(.06, 0, w)), (.95 * Math.exp(-((w / .07) ** 2)) + .25 * Math.exp(-((w / .2) ** 2))) * (.35 + .65 * z) * sstep(0, -.02, e)]; }); yield;
    P.bubble = paint(RES, .5, .5, (x, y) => { const r = Math.hypot(x, y) / .2, k = Math.exp(-r * r * 5), rim = sstep(.55, .95, r); return [lerp(70, 235, k), lerp(150, 248, k), 255, sstep(1, .93, r) * clamp(.22 + .75 * rim + k + .6 * Math.exp(-(((x + .07) ** 2 + (y + .08) ** 2) / .0011)))]; });
    P.pool = paint(60, 1.2, 1.2, (x, y) => [0, 2, 10, .8 * sstep(.05, -.05, sdBox(x, y, .46, .46, .24))]); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H;
    if (this.netFor !== size) {   // three depths, each a little larger than the screen, so it can drift
      const side = W > H, S = Math.min(W, H * .62), fx = side ? .13 : .5, fy = side ? .4 : .222, w = Math.round(W * 1.16), h = Math.round(H * 1.1), ox = W * .08, oy = H * .05, at2 = (x, y) => [ox + W * x, oy + H * y]; this.focus = [fx, fy, S * (side ? .4 : .31)];
      const far = grow([[...at2(.16, .12), S * .035, 6], [...at2(.84, .1), S * .03, 6], [...at2(.9, .36), S * .04, 6], [...at2(.08, .34), S * .034, 6], [...at2(.3, .62), S * .04, 6], [...at2(.75, .8), S * .04, 6], [...at2(.2, .92), S * .034, 5]], 3, S * .2); yield;
      const mid = grow([[...at2(fx, fy), S * .12, 7], [...at2(.93, .55), S * .05, 6], [...at2(.05, .8), S * .06, 6], [...at2(.6, .97), S * .05, 6]], 11, S * .3); yield;
      const nearer = grow([[...at2(-.06, .1), S * .13, 7], [...at2(1.07, .9), S * .16, 7], [...at2(-.05, .97), S * .11, 6]], 23, S * .34); yield;
      this.layers = [soften(weave(w, h, far.stamps, ['#16407c', '#2a66b4', '#4a8edb', '#8cc0f4']), 8), soften(weave(w, h, mid.stamps, ['#081a3a', '#143c74', '#2f6cb2', '#6fabe6']), 4), soften(weave(w, h, nearer.stamps, ['#030a1a', '#061530', '#0d2850', '#1c4680']), 16)]; yield;
      this.paths = mid.paths.map(p => p.map(([x, y]) => [x - ox, y - oy])); this.farPaths = far.paths.map(p => p.map(([x, y]) => [x - ox, y - oy])); this.netFor = size; this.tintFor = null;
    }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .5}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .27), sdBox(x, y - .2, 1.05, .27, .27), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .27));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .5) + .012 * Math.sin(x * 4) + .008 * Math.sin(x * 9 + y), s = slot(x, y), t = yarn(x, y, 44, 29); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = swell(e, .2, .17) + .016 * t * sstep(.05, .16, s); tissue(o, .05 + .075 * t, .32); lampOn(o, BLUE, .06 * sstep(-.06, 0, e)); if (s < .07) { o.h = .16 + swell(s - .07, .07, .05); tissue(o, .13, .26); } if (s < 0) { o.h = .18 - .1 * clamp(-s / .06); tissue(o, .012, .12); } }, {dirt: .4}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack}) {
    const step = Math.round(depth * 24), key = this.netFor + step;
    if (this.tintFor !== key) {   // clear blue at first, violet by grid 13
      this.tintFor = key; const d = step / 24, hue = this.hue = lerp(212, 268, d); this.fog = d < .5 ? [40, 104, 220] : [Math.round(lerp(60, 116, d * 2 - 1)), Math.round(lerp(92, 62, d * 2 - 1)), 226];
      this.tinted = this.layers.map((l, i) => { const c = this.tinted?.[i]?.width === l.width && this.tinted[i].height === l.height ? this.tinted[i] : canvasOf(l.width, l.height), x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(l, 0, 0); if (d > 0) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `hsla(${hue},75%,${[46, 30, 10][i]}%,${.62 * d})`; x.fillRect(0, 0, c.width, c.height); } return c; });
      const b = this.tinted[0], B = canvasOf(b.width, b.height), y = B.getContext('2d', {alpha: false}), f = y.createLinearGradient(0, b.height * .045, 0, b.height * .955);   /* the far depth goes into the backdrop: one picture less to draw */ f.addColorStop(0, `hsl(${hue},72%,10%)`); f.addColorStop(.27, `hsl(${hue},76%,24%)`); f.addColorStop(.62, `hsl(${hue},74%,11%)`); f.addColorStop(1, `hsl(${hue},72%,6%)`); y.fillStyle = f; y.fillRect(0, 0, b.width, b.height); y.globalAlpha = .75; y.drawImage(b, 0, 0); this.back = B;
    }
    const t = still ? 4 : now, blaze = clamp(1 - sinceCrack / 2.6), S = Math.min(W, H * .62), [fx, fy, fr] = this.focus, add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    const drift = k => [W * .05 * k * Math.sin(t * .09 + k), H * .03 * k * Math.sin(t * .13 + 2 * k)], layer = (i, k) => { const [dx, dy] = drift(k); g.drawImage(i ? this.tinted[i] : this.back, -W * .08 + dx, -H * .05 + dy, W * 1.16, H * 1.1); };
    layer(0, .35); add(() => glow(g, W * fx, H * fy, S * .75, this.fog, .45 + .05 * Math.sin(t * .6), S * .55));
    this.sparks(g, this.farPaths, drift(.35), t, 9, 5, [150, 200, 255], .5, blaze, S); add(() => { for (const [px, py, r, a, sp] of [[.2, .3, .6, .18, .06], [.8, .7, .6, .16, .05]]) glow(g, W * (px + .12 * Math.sin(t * sp + px * 9)), H * py, W * r, this.fog, a, S * r * .4); });
    layer(1, .6); const [dx, dy] = drift(.6), x = W * fx + dx, y = H * fy + dy, b = Math.sin(t * .8), R = fr * (1 + .012 * b), P = this.pic; this.sparks(g, this.paths, [dx, dy], t, 12, 8, LIVE, .95, blaze, S);
    add(() => glow(g, x, y, R * .95, LIVE, .13 + .03 * b + .4 * blaze)); g.save(); g.translate(x, y); g.rotate(.05 * Math.sin(t * .17)); g.drawImage(sizedTo(P.core, fr * D), -R / 2, -R / 2, R, R); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(.2 + .07 * b + .8 * blaze); g.drawImage(sizedTo(P.web, fr * D), -R / 2, -R / 2, R, R); g.restore();
    layer(2, 1); if (blaze > 0) add(() => glow(g, W / 2, H * .4, W * 1.1, LIVE, .16 * blaze ** 2, H * .5));
  },
  /* Impulses far off: each runs down one branch, with a short tail, and picks another. */
  sparks(g, paths, [dx, dy], t, count, size, c, a, blaze, S) {
    g.save(); g.globalCompositeOperation = 'lighter'; const N = count + Math.round(18 * blaze);
    for (let k = 0; k < N; k++) { const pace = .22 + .16 * hash(k, 1, 51) + .5 * blaze * (k >= count), u = t * pace + hash(k, 2, 51), p = paths[Math.floor(hash(k, Math.floor(u), 52) * paths.length)], f = mod(u); for (let q = 0; q < 5; q++) { const at = Math.max(0, (f - q * .012)) * (p.length - 1), i = Math.floor(at), A = p[i], B = p[Math.min(p.length - 1, i + 1)], w = Math.sin(f * Math.PI) ** .5 * (1 - q / 5); glow(g, lerp(A[0], B[0], at - i) + dx, lerp(A[1], B[1], at - i) + dy, size * S / 380 * (q ? 1 : 1.5) * (1 - q * .12), q ? c : [255, 214, 160], a * w * (q ? .7 : .9)); } }
    g.restore();
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(0,2,12,.9)'; g.shadowBlur = cs * .55 * D; g.shadowOffsetY = cs * .16 * D; g.fillStyle = '#050a18'; g.beginPath(); g.roundRect(cx - (n / 2 + .5) * cs, cy - (n / 2 + .3) * cs, (n + 1) * cs, (n + .6) * cs, cs * .3); g.fill(); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, P.gel, X(i), Y(i), cs, {scale: 1.03}));
    tiles.forEach((t, i) => { put(g, P.pool, X(i), Y(i) + cs * .015, cs, {a: .6}); if (t.kind) { if (!t.busy) put(g, P.cell[t.v < .5 ? 0 : 1], X(i), Y(i), cs); } else put(g, P.grave, X(i), Y(i), cs); });
    tiles.forEach((t, i) => { if (t.kind && !t.busy) this.nerve(g, t, X(i), Y(i), cs); });
    g.save(); g.globalCompositeOperation = 'source-atop'; const f = g.createLinearGradient(x0, y0 - cs, x0 + n * cs * .7, y0 + (n + 1) * cs); f.addColorStop(0, 'rgba(70,140,255,.07)'); f.addColorStop(.45, 'rgba(60,80,170,0)'); f.addColorStop(1, 'rgba(6,2,34,.3)'); g.fillStyle = f; g.fillRect(x0 - cs, y0 - cs, (n + 2) * cs, (n + 2) * cs); g.restore();
    for (const l of links) this.joint(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    g.save(); g.font = `500 ${cs * .155}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(190,216,255,.9)'; g.shadowColor = '#4a8cff'; g.shadowBlur = cs * .12 * D; g.fillText('SIMSTIM'.split('').join('\u2009\u2009\u200a'), cx, y0 - .275 * cs); g.restore();
  },
  nerve(g, t, x, y, cs, scale = 1) { const q = t.rot % 4, rot = q * Math.PI / 2; put(g, this.pic.drop[t.kind], x + cs * .022, y + cs * .04, cs, {rot, scale}); put(g, this.pic.nerve[t.kind][q], x, y, cs, {rot, scale}); },
  /* The neuron between two shapes: drawing in, flowing round, reaching out. */
  morph(g, t, x, y, cs) {
    const P = this.pic, q = t.rot % 4, rot = q * Math.PI / 2, at = t.part > 0 ? 4 + t.part * 10 : t.lift * 4, k = Math.floor(at), f = at - k, one = (k, a) => { let r = rot, Q = q; if (k >= 14) { k = 4; r += Math.PI / 2; Q = (q + 1) % 4; } const m = k ? P.morph[t.kind][k - 1] : null; put(g, m ? m.drop : P.drop[t.kind], x + cs * .022, y + cs * .04, cs, {rot: r, a}); put(g, m ? m.q[Q] : P.nerve[t.kind][Q], x, y, cs, {rot: r, a}); };
    one(k, 1); if (f > .02) one(t.part > 0 ? k + 1 : Math.min(4, k + 1), f);
  },
  joint(g, l, x, y, cs, lit = 0) { if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut), o = {rot: l.across ? 0 : Math.PI / 2, a: u, scale: lerp(.4, 1, u) + .2 * Math.sin(u * Math.PI)}; if (lit < 1) put(g, this.pic.joint[l.across ? 0 : 1], x, y, cs, o); if (lit > 0) put(g, this.pic.jointLit, x, y, cs, {...o, a: u * lit}); },

  live(g, v, dt) {
    const {X, Y, cs, n, x0, y0, tiles, links, s, now, still, coreGlow, sinceLost, sinceCrack} = v, P = this.pic, jx = x0 - .35 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .35) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const dying = s.end ? clamp(1 - sinceLost / 1.3) ** 1.5 : 1, surge = clamp(1 - sinceCrack / 1.5), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    // when the core cracks, every neuron fires, one after another, outwards from the brain
    const wave = i => { if (still || sinceCrack > 1.9 || sinceCrack < 0) return 0; const u = (sinceCrack - Math.hypot(X(i) - vx, Y(i) - vy) / cs / (n + 1) * .85) / .6; return u > 0 && u < 1 ? Math.sin(u ** .6 * Math.PI) : 0; };
    const settle = t => { const u = (now - t.at) / .32; return still || u >= 1 || u < 0 ? 0 : Math.sin(u * Math.PI) * (1 - u); };
    tiles.forEach((t, i) => { if (!t.kind || t.busy) return; const k = settle(t); if (k > .01 && t.lit < 1) this.nerve(g, t, X(i), Y(i), cs, 1 + .07 * k); });
    const heat = tiles.map((t, i) => t.kind && !t.busy ? Math.max(t.lit * dying, wave(i)) : 0), beat = still ? .5 : .5 + .5 * Math.sin(now * 5);
    tiles.forEach((t, i) => { const a = heat[i]; if (a <= 0) return; const q = t.rot % 4, rot = q * Math.PI / 2; put(g, P.dusk[t.v < .5 ? 0 : 1], X(i), Y(i), cs, {a}); put(g, P.lamp[t.kind + (t.v < .5 ? 0 : 1)][q], X(i), Y(i), cs, {a: a * (.86 + .14 * beat), add: true}); put(g, P.spill[t.kind], X(i), Y(i), cs, {rot, a: a * (.6 + .4 * surge), add: true}); });
    const L = P.lead; put(g, L[1], jx, jy, cs); put(g, L['1lit'], jx, jy, cs, {a: dying}); put(g, L[-1], vx, vy, cs); if (coreGlow > 0) put(g, L['-1lit'], vx, vy, cs, {a: coreGlow * dying});
    tiles.forEach((t, i) => { if (heat[i] > 0) put(g, P.fire[t.kind], X(i), Y(i), cs, {rot: t.rot % 4 * Math.PI / 2, a: heat[i], scale: 1 + .05 * settle(t)}); });
    for (const l of links) { const a = Math.min(l.a < 0 ? 1 : heat[l.a], l.b < 0 ? 1 : heat[l.b]) * (l.b < 0 || l.a < 0 ? dying : 1); if (a > 0) { this.joint(g, l, x0 + l.x * cs, y0 + l.y * cs, cs, a); add(() => glow(g, x0 + l.x * cs, y0 + l.y * cs, cs * .24, LIVE, .42 * a * l.shut)); } }
    this.impulses(g, v, dying, surge); this.eye(g, v, jx, jy, dying); this.brain(g, v, vx, vy, dying, surge); this.dead(g, v); this.frozen(g, v);
    // cells being turned: the membrane gives, the neuron flows
    tiles.forEach((t, i) => {
      if (!t.busy) return; const x = X(i), y = Y(i), h = sstep(0, 1, t.lift), a = (t.rot + turning(t.part)) * Math.PI / 2, k = .045 * h * (still ? 0 : 1);
      g.save(); g.translate(x, y); g.rotate(a); g.scale(1 + k, 1 - k); g.rotate(-a); g.translate(-x, -y); put(g, P.cell[t.v < .5 ? 0 : 1], x, y, cs, {scale: 1.0001}); g.restore();
      add(() => { glow(g, x, y, cs * .52, BLUE, .3 * h); }); this.morph(g, t, x, y, cs); add(() => glow(g, x, y, cs * .2, [150, 205, 255], .34 * h));
    });
    if (!still) add(() => tiles.forEach((t, i) => { const u = (now - t.at) / .4; if (!t.kind || t.busy || u >= 1 || u < 0) return; for (const b of sides(s.grid.cells[i].m)) glow(g, X(i) + SIDE[b][0] * .9 * cs, Y(i) + SIDE[b][1] * .9 * cs, cs * (.1 + .14 * u), BLUE, .75 * (1 - u) ** 1.5); }));   // each tip lights as it takes hold
  },
  /* A point on the live line in tile i: f 0..1 from the side it comes in by, through the body, to side b. */
  along(t, from, b, f) { let [x, y] = SOMA[t.kind]; for (let k = 0; k < t.rot % 4; k++) [x, y] = [-y, x]; const d = SIDE[f < .5 ? from : b], u = Math.abs(f - .5) * 2; return bez([x, y], [d[0] * .5, d[1] * .5], d, u); },
  /* Impulses: bright heads with a tail, one after another down the line. */
  impulses(g, v, dying, surge) {
    if (v.still || dying <= 0) return; const {X, Y, cs, lit, now, tiles} = v, order = new Map(), gap = 3.4; g.save(); g.globalCompositeOperation = 'lighter';
    for (const [i, o] of lit) {
      const k = o.parent >= 0 ? order.get(o.parent) + 1 : 0; order.set(i, k); if (o.p <= 0 || tiles[i].busy) continue; const outs = sides(o.m).filter(b => b !== o.from);
      if (o.p < 1) { const [x, y] = this.along(tiles[i], o.from, outs[0], o.p); glow(g, X(i) + x * cs, Y(i) + y * cs, cs * .42, PALE, .9); continue; }
      const f0 = mod(now * (surge > 0 ? 11 : 6.2) - k, gap); for (const b of outs) for (let q = 0; q < 5; q++) { const f = f0 - q * .09; if (f < 0 || f >= 1) continue; const [x, y] = this.along(tiles[i], o.from, b, f); glow(g, X(i) + x * cs, Y(i) + y * cs, cs * (q ? .15 : .19) * (1 - q * .1), q ? [255, 176, 84] : [255, 244, 214], (q ? .5 : 1) * (1 - q * .17) * dying); if (!q) glow(g, X(i) + x * cs, Y(i) + y * cs, cs * .42, LIVE, .5 * dying); }
    }
    g.restore();
  },
  /* The start: an eye that watches the cell being turned. It blinks. */
  eye(g, {cs, X, Y, tiles, now, still, sinceCrack, sinceLost, s}, x, y, dying) {
    const P = this.pic, busy = tiles.findIndex(t => t.busy), o = this.gaze ||= [.03, 0]; let ex = .035 + (still ? 0 : .02 * Math.sin(now * .5)), ey = still ? 0 : .035 * Math.sin(now * .37); if (busy >= 0 && !still) { const dx = X(busy) - x, dy = Y(busy) - y, L = Math.hypot(dx, dy) || 1; ex = dx / L * .06; ey = dy / L * .06; } o[0] += (ex - o[0]) * .2; o[1] += (ey - o[1]) * .2;
    const u = mod(now, 4.7), blink = still ? 0 : s.end ? clamp((sinceLost - .5) / .3) : Math.exp(-(((u - 4.4) / .07) ** 2)), wide = 1 + .5 * clamp(1 - sinceCrack / 1.2) + (still ? 0 : .08 * Math.sin(now * 1.7));
    g.save(); g.beginPath(); g.ellipse(x, y, .262 * cs, .2 * cs, 0, 0, TAU); g.fillStyle = '#0a1430'; g.fill(); g.clip(); put(g, P.eye, x + o[0] * cs, y + o[1] * cs, cs); put(g, P.pupil, x + o[0] * 1.15 * cs, y + o[1] * 1.15 * cs, cs, {scale: .62 * wide}); put(g, P.lidShade, x, y, cs); put(g, P.wet, x + o[0] * .4 * cs, y + o[1] * .4 * cs, cs); g.restore();
    put(g, P.lid, x, y, cs); put(g, P.shut, x, y, cs, {a: blink}); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x + .3 * cs, y, cs * .22, LIVE, .4 * dying); glow(g, x, y, cs * .5, BLUE, .16 * (1 - blink)); g.restore();
  },
  /* The finish: a brain asleep, a thought now and then, and all of it alight when the line arrives. */
  brain(g, {cs, now, still, coreGlow, sinceCrack}, x, y, dying, surge) {
    const P = this.pic, on = coreGlow * dying, sc = 1 + (still ? 0 : .01 * Math.sin(now * 1.4)) + .04 * on + .14 * (still ? 0 : Math.sin(clamp(sinceCrack / .5) * Math.PI)); put(g, P.brain, x, y, cs, {scale: sc}); if (on > 0) { put(g, P.brainLit, x, y, cs, {scale: sc, a: on, add: true}); put(g, P.thought, x, y, cs, {scale: sc, a: on * (still ? 1 : .88 + .12 * Math.sin(now * 9))}); }
    g.save(); g.globalCompositeOperation = 'lighter'; if (!still && on < 1) for (let k = 0; k < 3; k++) { const u = now * .45 + k / 3, a = hash(k, Math.floor(u), 61) * TAU, r = .2 * hash(k, Math.floor(u), 62); glow(g, x + Math.cos(a) * r * cs, y + Math.sin(a) * r * cs, cs * .1, [130, 190, 255], .6 * Math.sin(mod(u) * Math.PI) ** 4); } glow(g, x, y, cs * (.6 + .5 * surge), on > 0 ? LIVE : BLUE, .12 + .4 * on); glow(g, x, y, cs * .2, PALE, .3 * on + .5 * surge); g.restore();
  },
  /* Black ICE: the claws flex; arming they stretch and the splits burn; killing they lash out. */
  dead(g, v) {
    const {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost} = v, P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 1, lost = s.end ? clamp(sinceLost / .16) : 0, jolt = clamp(1 - sinceArmed / .4);
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), beat = still ? .6 : .5 + .5 * Math.sin(now * (arming ? 14 : 2.1) + i), hot = clamp(.62 + .2 * beat + .4 * jolt + lost), reach = .92 + .1 * jolt + (arming ? .14 * power * beat : 0) + .4 * lost;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.6 + .3 * lost), [190, 0, 4], .42 * hot); g.restore();
      for (let c = 0; c < CLAWS; c++) { const a = c * TAU / CLAWS, w = still ? 0 : .13 * Math.sin(now * (arming ? 9 : 1.3) + c * 2.1 + i), px = x + Math.cos(a) * HOLD * cs, py = y + Math.sin(a) * HOLD * cs; put(g, P.claw[c], px, py, cs, {rot: w - .25 * lost, scale: reach * (still ? 1 : 1 + .05 * Math.sin(now * 1.7 + c * 1.9))}); }
      put(g, P.husk, x, y, cs, {scale: 1 + .04 * (arming ? beat : 0)}); put(g, P.splits, x, y, cs, {a: hot, add: true, scale: 1 + .04 * (arming ? beat : 0)}); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .3, RED, (.12 + .2 * (arming ? power * beat : 0) + .5 * lost) * hot); g.restore();
    });
  },
  /* Locked ICE: it freezes over, cracks while held, and bursts. */
  frozen(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic;
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i);
      if (s.grid.cells[i].lock) { const u = still ? 1 : clamp((now - t.lockAt) / .35), k = u * u * (3 - 2 * u), j = held && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * held : 0; put(g, P.ice, x + j, y, cs, {a: k, scale: 1.12 - .12 * k}); if (held > 0) put(g, P.crack, x + j, y, cs, {a: sstep(0, .75, held)}); }
      else if (!still && now - t.brokeAt < .55) { const u = (now - t.brokeAt) / .55, k = 1 - (1 - u) ** 2; P.shard.forEach((p, c) => { const [sx, sy] = SHARDS[c], a = c ? Math.atan2(sy, sx) : 1, d = cs * k * (.3 + .35 * hash(c, 1, 71)); put(g, p, x + Math.cos(a) * d, y + Math.sin(a) * d + cs * .2 * u * u, cs, {a: (1 - u) ** 1.1, rot: (hash(c, 2, 71) - .5) * 1.1 * k, scale: 1 - .15 * u}); }); }
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const c = s.breakers ? [160, 210, 255] : [235, 235, 235]; for (let k = 0; k < 24; k++) { const f = clamp(held * 24 - k), a = -Math.PI / 2 + (k + .5) * TAU / 24; glow(g, x + Math.cos(a) * cs * .7, y + Math.sin(a) * cs * .7, cs * (.08 + .05 * f), c, .22 + .78 * f); } g.restore(); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 10, x = cx - w / 2, y = 32 - .37 * U; put(g, this.fitted.gauge, cx, 32, U);
    const c = low ? [236, 240, 255] : [70, 150, 255], k = low && !still ? .6 + .4 * Math.sin(now * 9) : 1, len = Math.max(8, w * left / T.clockMax);   // white when low: orange is the line's, red is black ICE's
    g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; const f = g.createLinearGradient(x, 0, x + len, 0); f.addColorStop(0, rgba(c, .3 * k)); f.addColorStop(1, rgba(c, k)); g.strokeStyle = f; for (const [t, a] of [[8, .22], [5.5, .5], [3, .7]]) { g.lineWidth = t; g.globalAlpha = a; g.beginPath(); g.moveTo(x + 3, y); g.lineTo(x + len - 3, y); g.stroke(); } g.globalAlpha = 1; if (!still) for (let b = 0; b < 3; b++) { const u = mod(now * .22 + b / 3); glow(g, x + u * (len - 4), y, 7, [190, 222, 255], .8 * k * Math.sin(u * Math.PI)); } glow(g, x + len - 3, y, 8, [205, 228, 255], .9 * k); g.restore();
    const say = (t, x, y, size, c, halo = '#000', wt = 500) => { g.save(); g.font = `${wt} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 17, low ? '#ffffff' : '#cfe3ff', '#2a66c8'); say('GRID ' + s.grid.number, cx, ty, 14, '#bcd2f6'); for (let i = 0; i < T.breakersMax; i++) put(g, this.pic.bubble, W - 6 - 1.12 * U + (i - 1) * 18, ty, 38, {a: i < s.breakers ? 1 : .2});
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000', 700); say(t, cx, y, size, c, '#000', 700); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 16, '#ff7a80'); tell('Tap to try this grid again', my + 21, 13, '#dbe6fa'); } else if (s.mode === 'card') tell(words, my, 17, '#ffe2b8'); else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#ff6a72');
  },

  landed() {},
  joined(l, {x0, y0, cs, lit}) { if (lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b)) spray(x0 + l.x * cs, y0 + l.y * cs, 7, {speed: 85, col: LIVE, life: .35, size: .9, fall: 0}); },
  crept(i, {X, Y, cs}) { spray(X(i), Y(i), 8, {speed: 70, col: [190, 224, 255], life: .4, fall: 60}); },
  broke(i, {X, Y, cs}) { spray(X(i), Y(i), 24, {speed: 190, col: [190, 224, 255], life: .5, fall: 260}); },
  cracked({x0, y0, n, cs, s}) { spray(x0 + (n + .35) * cs, y0 + (s.grid.r1 + .5) * cs, 28, {speed: 220, col: LIVE, life: .8, fall: 0}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: [255, 36, 40], life: .8, size: 1.3, fall: 60}); }); },
};
