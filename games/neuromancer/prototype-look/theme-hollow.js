/* PROTOTYPE, throwaway. Theme "Hollow" (round 3, a second take on Sewer): slabs of old wall with the pipe laid into them, one piece of stone,
   iron and moss that turns as a whole over a hole; ghost fungus, tan on top and glowing green from its gills, in patches here and there;
   black ICE is a hole broken into the wall with red fungus growing in it; behind it a flooded hall of pillars. See engine.js. */
const RES = 200, LOW = 116, BEND = .4, PIPE = .118, LIVE = [40, 255, 48], LIVE1 = [.16, 1.3, .14], PALE = [214, 255, 120], RED = [255, 34, 12], SKY = [190, 226, 214];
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
const shadeOf = (m, k, soft = 1) => { const b = blurred(m.a, m.W, m.H, Math.round(m.res * .035)); return paint(m.res, m.w, m.h, (x, y) => [0, 3, 4, k * (soft ? sstep(0, .07, Math.min(m.w / 2 - Math.abs(x), m.h / 2 - Math.abs(y))) : 1) * b[Math.min(m.H - 1, Math.floor((y + m.h / 2) * m.res)) * m.W + Math.min(m.W - 1, Math.floor((x + m.w / 2) * m.res))]]); };
/* Noise pulled about by more noise: no square patches. */
const wn = (x, y, s) => noise(x + 1.1 * noise(x * 1.3 + 7, y * 1.3 + 3, s + 50) + .35 * noise(x * 4, y * 4 + 5, s + 51), y + 1.1 * noise(x * 1.3 + 2, y * 1.3 + 8, s + 52) + .35 * noise(x * 4 + 6, y * 4, s + 53), s);
const fine = (x, y, s) => .5 * wn(x * 7 + 9, y * 7 + 9, s) + .3 * noise(x * 23 + 9, y * 23 + 9, s + 1) + .2 * noise(x * 51 + 9, y * 51 + 9, s + 2);
function rust(o, x, y, l = 1, seed = 20) {   // old iron: dark where it still holds, orange-brown where it does not
  const n = fine(x + 5, y + 5, seed), k = sstep(.3, .72, n), p = .6 * sstep(.62, .8, noise(x * 31 + 9, y * 31 + 9, seed + 5)); col(o, l * lerp(.075, .3, k), l * lerp(.064, .125, k), l * lerp(.06, .045, k), lerp(.85, .15, k), lerp(.3, .6, k)); o.h += .008 * k * n - .009 * p; if (p > 0) { o.r *= 1 - .5 * p; o.g *= 1 - .5 * p; o.b *= 1 - .4 * p; }
}
const moss = (o, x, y, k) => { if (k <= 0) return; const n = noise(x * 44 + 9, y * 44 + 9, 31), l = .012 + .042 * n; o.r = lerp(o.r, l * .8, k); o.g = lerp(o.g, l * 1.45, k); o.b = lerp(o.b, l * .42, k); o.m *= 1 - k; o.ro = lerp(o.ro, .75, k); o.h += k * (.016 + .03 * n); };

/* ---- the wall: old brick, or cast concrete with stains running down it ---- */
function bricks(o, x, y, l = 1) {
  const row = Math.floor(y * 4 + 40), off = row % 2 ? .25 : 0, cu = Math.floor((x + off) * 2 + 20), bu = mod(x + off, .5) - .25, bw = mod(y, .25) - .125, id = hash(row, cu, 41), n = fine(x, y, 43), gone = sstep(.62, .7, wn(x * 3 + 5, y * 3 + 5, 44));
  const e = sdBox(bu, bw, .238, .113, .035) + .016 * (n - .5) + .03 * gone; o.h = -.03 + swell(e, .035, .032 - .02 * gone) + .016 * n + .01 * (id - .5);
  if (e > 0) { col(o, .016 * l, .017 * l, .014 * l, .05, .7); o.h = -.03 + .01 * n; } else { const k = l * (.028 + .04 * n + .02 * id); col(o, k * 1.16, k * .86, k * .72, .05, .5); }
  return e;
}
function concrete(o, x, y, l = 1) {
  const n = fine(x + 3, y + 3, 45), big = wn(x * 1.9 + 9, y * 1.9 + 9, 46), run = noise(x * 13 + 9, y * 1.6 + 9, 47), pit = .6 * sstep(.72, .9, wn(x * 15 + 9, y * 15 + 9, 48)), q = Math.abs(wn(x * 1.7 + 30, y * 1.7 + 30, 49) - .5), crack = sstep(.012, .002, q) * sstep(.45, .6, big);
  o.h = .012 * n - .012 * pit - .02 * crack; const k = l * (.034 + .034 * n + .03 * big) * (1 - .45 * sstep(.5, .75, run)) * (1 - .6 * crack) * (1 - .4 * pit); col(o, k, k * 1.02, k * .84, .05, .55);
}
const wet = (o, k) => { o.r *= 1 - .45 * k; o.g *= 1 - .35 * k; o.b *= 1 - .3 * k; o.ro = lerp(o.ro, .14, k); o.m = lerp(o.m, .3, k); };

/* ---- ghost fungus: wavy fans on a short foot, one over the other; gills on the open side, a tan brown lip curling over ---- */
const fan = (x, y, deg, R, tier, cap = 0) => ({x, y, a: deg * Math.PI / 180, R, tier, cap});
const F0 = {h: 0, f: 0, g: 0, lip: 0, cap: 0, e: 9, tier: 0, w: 0};
function fansAt(list, x, y) {   // the top one at this point, into F0; false outside all of them
  let top = -9; F0.e = 9;
  for (let i = 0; i < list.length; i++) {
    const p = list[i], u = x - p.x, v = y - p.y, r = Math.hypot(u, v); if (r > p.R * 1.25) continue; const w = mod(Math.atan2(v, u) - p.a + Math.PI, TAU) - Math.PI, c = Math.cos(w * .8); if (c <= .05) continue;
    const s = i * 1.7 + p.R * 40, E = p.R * c ** .42 * (1 + .1 * Math.sin(w * 1.7 + s) + .06 * Math.cos(w * 4.6 + s) + .022 * Math.cos(w * 11 + s * 2)), e = r - E; F0.e = Math.min(F0.e, e); if (e > 0) continue;
    const f = r / E, fold = .17 * Math.sin(w * 3.3 + s) * f * f, h = p.tier + p.R * (.5 * f ** 1.5 + fold - .1 * sstep(.88, 1, f) ** 2); if (h <= top) continue; top = h;
    const N = Math.max(16, 90 * p.R + 8), gill = .5 + .5 * Math.cos(w * N + 1.5 * Math.sin(f * 5 + s) + (f > .5 ? .9 * Math.sin(w * N * .5) : 0)), lip = sstep(.8, .99, f + .1 * Math.sin(w * 2.3 + s * 1.3)); F0.h = h + (p.cap ? .004 * gill * f : .007 * gill * (1 - lip)); F0.f = f; F0.g = gill; F0.lip = p.cap ? 1 : lip; F0.cap = p.cap; F0.tier = p.tier; F0.w = w;
  }
  return top > -9;
}
/* Its skin when nothing feeds it: tan and brown above, cream and dull between the gills. `dead` is the hard, bleached kind. */
function fanSkin(o, x, y, l = 1, dead = 0) {
  const n = noise(x * 21 + 9, y * 21 + 9, 61), {f, g, lip} = F0, foot = sstep(.0, .3, f); o.h = F0.h + .004 * n;
  const tan = l * (.075 + .07 * n) * (1 - .55 * sstep(.9, 1, f)), cream = l * (.045 + .06 * g) * (.3 + .7 * foot); if (dead) { const k = l * (.15 + .11 * n + .05 * g) * (.4 + .6 * foot) * (1 + .15 * lip); col(o, k * 1.06, k * .95, k * .76, .04, .6); return; }
  col(o, lerp(cream, tan * 1.25, lip), lerp(cream * .98, tan * .82, lip), lerp(cream * .66, tan * .5, lip), .05, lerp(.45, .34, lip));
}
/* The same awake: the light sits deep between the gills and fades towards the lip, which stays dark in front of it. */
const fanGlow = (hot = 0) => { const {f, g, lip, cap} = F0, k = clamp((1.16 - f) ** 1.25 * (.62 + .5 * g) * sstep(-.1, .22, f)) * (1 - .85 * lip) * (cap ? 0 : 1); return hot ? [lerp(40, 255, sstep(0, .62, k)), lerp(0, 150, k ** 2.8), lerp(0, 60, k ** 3), .96 * sstep(0, .5, k)] : [lerp(4, 190, k ** 2.2), lerp(50, 255, sstep(0, .66, k)), lerp(6, 84, k ** 2), .96 * sstep(0, .5, k)]; };
const fansFn = (list, dead) => (x, y, o) => { if (!fansAt(list, x, y)) { o.a = clamp(.5 - F0.e * RES); if (o.a <= 0) return; o.a = 0; return; } o.a = clamp(-F0.e * RES); fanSkin(o, x, y, 1, dead); if (dead) { const e = slabE(x, y) + .006; o.a = Math.min(o.a, clamp(-e * RES)); o.h -= .09 * sstep(-.06, 0, e) ** 2; } };
const fansHot = (list, w, h, red) => paint(RES, w, h, (x, y) => { if (!fansAt(list, x, y)) return [0, 0, 0, 0]; const c = fanGlow(red); c[3] *= clamp(-F0.e * RES); return c; });
/* Where patches grow on a slab: in the corners its pipe leaves free. */
const at3 = (x, y, d, k) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), q = (u, v, e, R, h, cap) => fan(x + (u * c - v * s) * k, y + (u * s + v * c) * k, d + e, R * k, h, cap); return [q(.05, .03, 14, .19, 0), q(.03, -.05, -24, .18, .012), q(-.02, .07, 44, .15, .035), q(-.02, -.01, -6, .15, .05), q(-.05, -.08, -48, .12, .055)]; };
const PATCH = {I: [at3(.455, .3, 200, 1.05), [], at3(-.45, -.26, 20, .8)], L: [at3(-.42, .43, -45, 1.35), [], at3(.44, -.44, 135, .72)], T: [at3(-.455, -.06, 0, 1.1), [], at3(.43, .43, 225, .8)]};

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
/* ---- the pipe, laid into the slab: rusted iron, split open along its top, fungus living in the split ---- */
const pipeD = (kind, x, y) => kind === 'T' ? smin(Math.abs(x), x > 0 ? Math.abs(y) : Math.hypot(x, y), .1) : wireD(kind, x, y, BEND);
const endOf = (x, y) => .5 - Math.max(Math.abs(x), Math.abs(y));
const splitW = (x, y) => .05 + .036 * (noise(x * 13 + 9, y * 13 + 9, 52) - .5) + .026 * (noise(x * 34 + 9, y * 34 + 9, 53) - .5);
const slabE = (x, y) => sdBox(x, y, .494, .494, .045) + .02 * (wn(x * 5 + 9, y * 5 + 9, 54) - .5) * sstep(.1, .0, endOf(x, y));
function slabFn(kind, v, res) {
  const list = PATCH[kind][v];
  return (x, y, o) => {
    const e = slabE(x, y), d = pipeD(kind, x, y), end = endOf(x, y), through = d < PIPE && end > .002; o.pd = d; o.a = Math.max(.5 - e * res, through ? 1 : 0); if (o.a <= 0) return;
    if (v === 2) concrete(o, x, y, 1.1); else bricks(o, x + v * .25, y + v * .125); const m = wn(x * 3.2 + 20 + v * 7, y * 3.2 + 20, 55), n = noise(x * 30 + 9, y * 30 + 9, 56), edge = PIPE + .035 + .05 * (wn(x * 5 + 40, y * 5 + 40 + v * 5, 57) - .35);   // the bed was broken out by hand, and has silted up since
    o.h -= .1 * sstep(-.05, .0, e) ** 2; const bed = sstep(edge + .012, edge - .012, d); if (bed > 0) { o.h = lerp(o.h, -.062 + .02 * n, bed); const k = .012 + .014 * n; o.r = lerp(o.r, k * 1.1, bed); o.g = lerp(o.g, k, bed); o.b = lerp(o.b, k * .7, bed); wet(o, .5 * bed); }
    wet(o, .8 * sstep(.52, .68, wn(x * 2 + 60 + v * 9, y * 2 + 60, 58)) * (1 - bed));
    if (d < PIPE) {
      const w = splitW(x, y), s = d - w, under = sstep(.0, .035, PIPE - d); const ph = -.062 + .98 * Math.sqrt(Math.max(0, PIPE * PIPE - d * d)) + .01 * bell((end - .05) / .012); if (ph > o.h) { const h0 = o.h; o.h = ph; rust(o, x, y, 1.45, kind.charCodeAt(0) + v); o.r *= .55 + .45 * under; o.g *= .55 + .45 * under; o.b *= .55 + .45 * under; const lip = bell((s - .01) / .011); o.h += .01 * lip; o.r += .06 * lip; o.g += .032 * lip; o.b += .016 * lip; }
      if (s < 0) { const k = clamp(-s / .018), g = sstep(.25, .8, .6 * noise(x * 31 + 9, y * 31 + 9, 59) + .4 * noise(x * 60 + 9, y * 60 + 9, 62)); o.h = lerp(o.h, -.02 + .016 * g + .02 * n, k); const l = .02 + .06 * g * k; col(o, l, l * 1.02, l * .6, .05, .5); }
    }
    // moss and silt creep over stone, bed and iron alike, so nothing lies on top of anything
    const creep = clamp(sstep(.58, .78, m) * 1.1 * sstep(.052, .085, d) + .9 * bell((d - PIPE - .012) / .035) * sstep(.42, .62, m) + .5 * sstep(-.09, -.01, e) * sstep(.4, .6, m)); moss(o, x, y, creep);
    const we = WEBS[kind](x, y, 0, 1.2); if (we < .02 && d > .05) { const k = sstep(.008, -.006, we); o.h += .014 * k; const l = .06 + .05 * n; o.r = lerp(o.r, l, .75 * k); o.g = lerp(o.g, l, .75 * k); o.b = lerp(o.b, l * .72, .75 * k); }
    if (list.length && fansAt(list, x, y) && e < -.004) { const hh = o.h; fanSkin(o, x, y); o.h += .02; const c = fanGlow(); lampOn(o, LIVE, .05 * c[3]); } else if (list.length && F0.e < .06) { const k = .75 * sstep(.06, 0, F0.e); o.r *= 1 - k; o.g *= 1 - k; o.b *= 1 - k; }
  };
}
/* The split alive: gills of light, deep green at the lips, pale only in the middle. */
const pipeHot = kind => paint(RES, 1, 1, (x, y) => { const d = pipeD(kind, x, y), w = splitW(x, y) + .004, e = d - w, k = clamp(-e / w), g = sstep(.25, .8, .6 * noise(x * 31 + 9, y * 31 + 9, 59) + .4 * noise(x * 60 + 9, y * 60 + 9, 62)), l = clamp(k * (.62 + .5 * g + .2 * noise(x * 30, y * 30, 60))); return [230 * sstep(.4, 1, l), lerp(74, 255, sstep(0, .42, l)), 14 + 120 * sstep(.5, 1, l), Math.min(sstep(.008, -.01, e), (endOf(x, y) - .001) * RES)]; });
const patchHot = (kind, v) => paint(RES, 1, 1, (x, y) => { if (!fansAt(PATCH[kind][v], x, y)) { const k = Math.exp(-Math.max(0, F0.e) / .05); return F0.e < 1 ? [...LIVE, .3 * k * sstep(.5, .4, Math.max(Math.abs(x), Math.abs(y)))] : [0, 0, 0, 0]; } return fanGlow(); });

const webHot = (kind, from = 0, to = 1.2) => paint(from || to < 1 ? LOW : RES, 1, 1, (x, y) => { const e = WEBS[kind](x, y, from, to); if (e > .07) return [0, 0, 0, 0]; const k = clamp(-e / .01), film = .34 * sstep(.06, .008, e) * sstep(.25, .6, noise(x * 26 + 9, y * 26 + 9, 64)); return [lerp(20, 190, k), 255, lerp(40, 96, k), Math.max(sstep(.004, -.006, e) * .88, .12 * Math.exp(-Math.max(0, e) / .014) + film)]; });

/* Where two pipes meet: threads grown round the joint, in two halves that tear apart. */
const knotE = (x, y) => Math.abs(y) - (.158 - .3 * Math.max(0, Math.abs(x) - .05) - .05 * sstep(.05, .13, Math.abs(x)) * (.5 + .5 * Math.cos(y * 88 + 1))), knotX = (x, y) => .172 + .036 * Math.cos(y * 88 + 1) + .02 * Math.cos(y * 47) - Math.abs(x), strand = (x, y) => { const a = .5 + .5 * Math.cos(y * 62 + 34 * x + 1.2 * Math.sin(x * 17 + 1)), b = .5 + .5 * Math.cos(y * 58 - 38 * x + 1.4 * Math.sin(x * 14 + 4)); return Math.max(a ** 1.6, .85 * b ** 1.6) * (.75 + .35 * noise(x * 24 + 9, y * 24 + 9, 65)); };
function knotFn(half) { return (x, y, o) => { const e = Math.max(knotE(x, y), -knotX(x, y)), side = half ? x : -x, jag = side + .013 * Math.cos(y * 70); o.a = Math.min(.5 - e * RES, .5 + jag * RES); if (o.a <= 0) return; const f = strand(x, y), l = .03 + .075 * f; o.h = -.03 + Math.sqrt(Math.max(0, .15 ** 2 - y * y)) * .7 + .022 * f; col(o, l * .98, l * 1.04, l * .7, .08, .4); }; }
const knotHot = half => paint(RES, .5, .4, (x, y) => { const e = Math.max(knotE(x, y), -knotX(x, y)), side = half ? x : -x, f = strand(x, y), k = clamp(f * (1 - Math.abs(y) / .19) * 1.35); return [lerp(4, 214, k * k), lerp(90, 255, k), lerp(16, 110, k * k), Math.min(sstep(.006, -.012, e), .5 + (side + .013 * Math.cos(y * 70)) * RES) * (.4 + .6 * k)]; });

/* Threads from the edge of a slab to the rim of its hole; 1: the same, alight. */
const FRAY = Array.from({length: 28}, (_, k) => { const s = k % 4, u = ((k >> 2) + .5 + .6 * (hash(k, 1, 76) - .5)) / 7 - .5, L = .09 + .06 * hash(k, 2, 76), b = .09 * (hash(k, 3, 76) - .5), p = [[u, -.45, u + b, -.45 - L], [.45, u, .45 + L, u + b], [u, .45, u + b, .45 + L], [-.45, u, -.45 - L, u + b]][s]; return [...p, .011 + .008 * hash(k, 4, 76)]; });
const frayE = (x, y) => { let e = 9; for (const [a, b, c, d, w] of FRAY) { const dx = c - a, dy = d - b, t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)); e = smin(e, Math.hypot(x - a - dx * t, y - b - dy * t) - w * (1 - .7 * t), .025); } return e; };
const frayOf = hot => paint(RES, 1.24, 1.24, (x, y) => { const e = frayE(x, y), k = clamp(-e / .01); return hot ? [lerp(10, 190, k), 255, lerp(30, 90, k), sstep(.006, -.006, e) * .9 + .16 * Math.exp(-Math.max(0, e) / .02)] : [70 + 60 * k, 74 + 60 * k, 52 + 44 * k, .5 - e * RES]; });

/* ---- holes: what is under a slab, and black ICE, a hole broken into the wall ---- */
const holeR = (a, s) => .405 + .05 * Math.cos(a * 3 + s) + .035 * Math.cos(a * 5 + 2 * s) + .1 * (noise(Math.cos(a) * 3 + 9 + s, Math.sin(a) * 3 + 9, 63) - .5) + .03 * (noise(Math.cos(a) * 11 + 20, Math.sin(a) * 11 + 20 + s, 64) - .5);
function holeFn(s) {
  return (x, y, o) => {
    const e = slabE(x, y), r = Math.hypot(x, y), a = Math.atan2(y, x), R = holeR(a, s), d = R - r; o.a = .5 - e * RES; if (o.a <= 0) return; if (s % 2) bricks(o, x, y); else concrete(o, x, y, 1.1); o.h -= .1 * sstep(-.05, 0, e) ** 2;
    const n = fine(x + s, y, 65), chip = sstep(-.075, -.02, d + .05 * (n - .5)); if (d < 0) { o.h -= .035 * chip * (.4 + n); const k = lerp(1, .8 + .9 * n, chip); o.r *= k; o.g *= k; o.b *= k; moss(o, x, y, sstep(.5, .7, wn(x * 3 + 70 + s, y * 3 + 70, 66)) * (1 - .6 * chip)); return; }
    // inside: broken courses of the wall going down, dark, lit only on the side that faces the light
    const down = clamp(d / .2), st = Math.floor(down * 3.2 + .5 * (noise(a * 5 + 9, 3, 67) - .5)), face = clamp((x * .6 + y * .8) / Math.max(.1, r)), l = (.045 * (1 - down) ** 1.6 * (.25 + 1 * face) + .003) * (.6 + .8 * n) * (1 - .25 * (st % 2)); o.h = -.05 - .07 * st - .05 * down + .012 * n; col(o, l * 1.1, l * .9, l * .72, .1, .5); wet(o, .5 * down);
  };
}
const wellHot = () => paint(LOW, 1, 1, (x, y) => { const n = wn(x * 5 + 9, y * 5 + 9, 68), e = Math.max(Math.abs(x), Math.abs(y)); return [30, 255, 50, .5 * sstep(.35, .75, n) * sstep(.52, .3, e) + .22 * sstep(.5, .1, e)]; });
const wellFn = (x, y, o) => { const e = sdBox(x, y, .5, .5, .05), n = fine(x + 8, y + 8, 69); o.h = -.12 - .16 * sstep(0, -.12, e) + .03 * n; const l = .006 + .02 * n * sstep(-.14, 0, e); col(o, l, l * 1.1, l * .8, .1, .3); };
/* What grows in a black hole: fans from every side of it, leaning in and up. */
const NEST = [0, 1].map(s => { const m = s ? -1 : 1, f = (x, y, d, R, h, cap) => fan(x * m, y, m > 0 ? d : 180 - d, R, h - .1, cap); return [f(-.27, -.03, -20, .2, 0), f(-.3, .1, -34, .22, .03), f(.29, .0, -165, .19, .0), f(.02, .16, -84, .27, .02), f(-.12, .2, -112, .25, .05), f(.17, .17, -62, .25, .045), f(.29, .15, -140, .19, .075), f(-.2, .27, -118, .2, .1), f(.04, .27, -92, .21, .11), f(.18, .29, -66, .17, .13), f(-.07, .32, -100, .14, .15), f(-.26, .25, -60, .12, .15, 1)]; });
/* The finish: one great clump, as wide as the wall allows. */
const CLUMP = [fan(-.07, .08, -108, .36, -.03), fan(.1, .06, -68, .34, -.025), fan(-.17, .16, -130, .3, .02), fan(.2, .15, -46, .27, .02), fan(.02, .16, -88, .29, .03), fan(-.2, .28, -142, .26, .07), fan(.12, .24, -72, .24, .075), fan(-.07, .29, -106, .26, .085), fan(.24, .28, -38, .2, .1), fan(.05, .34, -84, .2, .125), fan(-.17, .36, -128, .17, .14), fan(.17, .37, -58, .16, .15), fan(.29, .2, -70, .13, .12, 1)];
const CORNER = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => { const d = Math.atan2(-b, -a) * 180 / Math.PI, x = a * .47, y = b * .47; return {a, b, list: [fan(x, y, d - 30, .36, .0), fan(x, y, d + 29, .37, .01), fan(x, y, d + 3, .36, .03), fan(x, y, d - 24, .26, .07), fan(x, y, d + 22, .25, .085), fan(x, y, d - 2, .17, .12)]}; });
const wallPatch = (inner, w, h) => (x, y, o) => { const fade = clamp((.5 - Math.max(Math.abs(x) / w, Math.abs(y) / h)) * 9); concrete(o, x + 5, y + 3, 1.15); o.h += .1; o.a = fade; inner(x, y, o); };
/* The start: a drain mouth set deep in the wall, silted green, running out through a broken channel. */
function mouthFn(x, y, o) {
  const r = Math.hypot(x, y), n = fine(x, y, 81), g = Math.abs(y) - .062 - .025 * (n - .5), chan = x > 0 ? g : 9, ring = r - .29 - .02 * (n - .5); if (chan < .03 && r > .2) { const k = sstep(.03, -.01, chan); o.h = lerp(o.h, .0, k); o.r *= 1 - .8 * k; o.g *= 1 - .75 * k; o.b *= 1 - .8 * k; if (r > .28) return; }
  if (ring < 0) { const ir = r - .225; if (ir > 0 && !(chan < 0)) { o.h = .1 + .035 * Math.sin(clamp(ir / .06) * Math.PI); rust(o, x, y, .75, 82); } else if (ir <= 0) { const bar = Math.abs(mod(x + .055, .11) - .055) - .015; if (bar < 0 && x < .12) { o.h = -.0 + Math.sqrt(Math.max(0, .015 ** 2 - (bar + .015) ** 2)); rust(o, x, y, .6, 83); } else { o.h = -.16; col(o, .006, .009, .006, .1, .3); } } }
  moss(o, x, y, sstep(.45, .65, wn(x * 4 + 90, y * 4 + 90, 84)) * bell((r - .3) / .07));
}
const mouthHot = () => paint(RES, 1, .9, (x, y) => { const r = Math.hypot(x, y), n = noise(x * 16 + 9, y * 16 + 9, 85), chan = x > .1 && Math.abs(y) < .06, bar = Math.abs(mod(x + .055, .11) - .055) - .015; if (!chan && (r > .22 || bar < 0)) return [...LIVE, .22 * Math.exp(-Math.max(0, r - .2) / .07) * sstep(.45, .35, Math.max(Math.abs(x), Math.abs(y)))]; const l = clamp(chan ? (1 - Math.abs(y) / .06) * (.7 + .5 * n) : (.3 + .7 * clamp((y + .2) / .4)) * (.5 + .6 * n)); return [214 * l ** 2.4, lerp(50, 255, l), 110 * l ** 2.4, chan ? sstep(0, .3, l) : .95]; });
const denFn = (x, y, o) => { const a = Math.atan2(y, x), R = holeR(a, 4) * .9, r = Math.hypot(x * 1.04, y * .84), d = R - r, n = fine(x, y, 86); if (d < 0) { const c = sstep(-.06, 0, d); o.h -= .04 * c * n; moss(o, x, y, sstep(.45, .65, wn(x * 4 + 95, y * 4 + 95, 87)) * sstep(-.14, -.03, d)); return; } const k = clamp(d / .16); o.h = .08 - .22 * k + .02 * n; const l = .05 * (1 - k) * (.3 + n) + .004; col(o, l, l * .95, l * .75, .1, .5); };
const wheelFn = (x, y, o) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), sp = Math.abs(r * Math.sin(mod(a, TAU / 5) - TAU / 10)) - .028, e = Math.min(Math.abs(r - .2) - .042, Math.max(sp, r - .2), r - .07); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 + swell(e, .04, .05); col(o, .62, .66, .7, .9, .24); };   // a valve wheel, for ICE breakers

/* ---- the case: the wall itself, cast concrete, with an iron name plate ---- */
function caseFn(n, res) {
  const g = n / 2, tag = Math.min(1.25, g * .55);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const m = wn(x * 1.6 + 30, y * 1.6 + 30, 5), e = sdBox(x, y, g + .69, g + .5, .1) + .03 * (wn(x * 4 + 9, y * 4 + 9, 6) - .5); o.a = .5 - e * res; if (o.a <= 0) return; concrete(o, x, y, 1.15); o.h += .1 + swell(e, .09, .06);
    const v = ay - g - .275; if (ay < g) { const s = Math.abs(mod(y - g + .5, 1) - .5); o.h -= .03 * bell((s - .5) / .014); const k = .6 * bell((s - .5) / .03); o.r *= 1 - k; o.g *= 1 - k; o.b *= 1 - k; }
    if (ay > g && y < 0) { const p = sdBox(x, v, tag, .135, .03); if (p < .02) { o.h = .14 + swell(p - .02, .025, .03); rust(o, x, y, .42, 90); } if (p < -.02) { o.h -= .018; o.r *= .55; o.g *= .55; o.b *= .55; } }
    if (ay > g && y > 0) { const p = sdBox(x, v, g - .3, .08, .06) + .03 * (wn(x * 6, y * 6, 7) - .5); if (p < 0) { o.h = .02; col(o, .01, .016, .01, .3, .12); } }
    wet(o, .7 * sstep(.5, .7, wn(x * 1.1 + 50, y * 1.1 + 50, 8)) * sstep(.02, .1, i0)); moss(o, x, y, clamp(sstep(.55, .74, m) * sstep(.35, .6, wn(x * 5, y * 5, 7)) * 1.3)); if (i0 < .07) { const k = sstep(.07, 0, i0); o.h -= .06 * k; o.r *= 1 - .7 * k; o.g *= 1 - .7 * k; o.b *= 1 - .7 * k; }
  };
}

/* ---- behind it all: a flooded hall, pillars on both sides, a great round tunnel at its end, daylight from the left ---- */
const FLOOR = .46, BACK = 4.6, HA = 1.75, HY = -.3, HB = .72, PILLARS = []; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) PILLARS.push([s * .92, 1.35 + k * .95]);
const LIGHTS = [[-1.0, -.75, 2.35, .95], [0, -.05, BACK - .35, .55], [1.3, -.7, 3.4, .35]];
function hall(oy, X, Y) {   // a ray from (0, oy, 0); -> its light, before the water. HIT: where it went
  let z = BACK, nx = 0, ny = 0, nz = -1, kind = 0; const wz = HA / (Math.abs(X) + 1e-5); let hz = 99;
  if (oy + Y * wz >= HY) hz = wz; else { const c = oy - HY, A = X * X / HA / HA + Y * Y / HB / HB, B = c * Y / HB / HB, C = c * c / HB / HB - 1, q = B * B - A * C; if (q > 0) hz = (-B + Math.sqrt(q)) / A; }
  if (hz < z) { z = hz; const y = oy + Y * z; if (y >= HY) { nx = -Math.sign(X); ny = 0; } else { nx = -X * z / HA / HA; ny = -(y - HY) / HB / HB; const l = Math.hypot(nx, ny); nx /= l; ny /= l; } nz = 0; kind = 1; }
  for (const [cx, cz] of PILLARS) { const A = X * X + 1, B = -(X * cx + cz), C = cx * cx + cz * cz - .0289, q = B * B - A * C; if (q < 0) continue; const t = (-B - Math.sqrt(q)) / A; if (t > .2 && t < z) { z = t; nx = (X * t - cx) / .17; nz = (t - cz) / .17; ny = 0; kind = 2; } }
  const x = X * z, y = oy + Y * z, n = .6 * noise(x * 5 + z * 4 + 20, y * 5 + 20, 101) + .4 * noise(x * 17 + z * 15 + 20, y * 9 + 20, 102); let al = .16 + .2 * n, glow = 0;
  if (kind === 0) { const r = Math.hypot(x, y + .06); if (r < .5) { const f = r / .5, a = Math.atan2(y + .06, x); if (f < .5) glow = .9 - .4 * f; else { al = .3; const ring = .6 + .4 * Math.cos(f * 34); glow = (.16 + .5 * (1 - f)) * (.6 + .4 * Math.sin(a + .6)) * ring; } } else al *= r < .6 ? 1.7 : 1; }
  else if (kind === 1 && y > HY) { const q = mod(z - 1.35 - .475, .95) - .475, w = z < 1.6 ? 1 : Math.max(Math.abs(q) - .085, y - .22, -y - .1 + Math.max(0, .06 - Math.sqrt(Math.max(0, .0072 - q * q)))); if (w < 0) glow = .75; else al *= 1 + 1.2 * sstep(.06, 0, w); if (Math.abs(y + .22) < .03) al *= 1.7; }
  else if (kind === 1) al *= mod(z - 1.35 + .09, .95) < .18 ? 1.6 : .8 + .4 * n; else al *= mod(y + 2, .36) < .012 ? .4 : 1.15;
  let l = 0; for (const [lx, ly, lz, k] of LIGHTS) { const dx = lx - x, dy = ly - y, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz + .3; l += k * Math.max(.05, (nx * dx + ny * dy + nz * dz) / Math.sqrt(d2)) / d2; }
  HIT.z = z; HIT.g = .5 * al * Math.exp(-(FLOOR - y) * 3.2) * (.4 + clamp(-ny * 0 + .6)); const f = Math.exp(-z * .16); return (l * al + glow) * f + .05 * (1 - f);
}
const HIT = {z: 0, g: 0};
function scene(X, Y) {
  const wz = Y > 0 ? FLOOR / Y : 99; const l = hall(0, X, Y); if (HIT.z < wz) return [l, HIT.g];
  const x = X * wz, r1 = noise(x * 10 + 9, wz * 26 + 9, 103) - .5, r2 = noise(x * 24 + 9, wz * 60 + 9, 104) - .5, k = 1 / (1 + wz * .25), m = hall(2 * FLOOR, X + .05 * k * r1, -(Y + .09 * k * (r1 + .5 * r2)) ), sp = sstep(.12, .4, r1 + .5 * r2);
  return [m * .62 + .05 * sp, .05 + .16 * sstep(.3, .75, wn(x * 2.2 + 9, wz * 2.2 + 9, 105)) + .1 * sp + .3 * HIT.g];
}

THEMES.hollow = {
  name: 'Hollow', bend: BEND, motion: {up: .175, turn: .28, down: .17},
  *bake() {
    const P = this.pic, kinds = ['I', 'L', 'T']; for (const k of ['slab', 'hot', 'webHot', 'lamp', 'spill', 'patch']) P[k] = {};
    for (const kind of kinds) {
      P.slab[kind] = []; P.lamp[kind] = []; P.patch[kind] = []; for (const v of [0, 1, 2]) { const m = makeMap(RES, 1, 1, slabFn(kind, v, RES), {dirt: .7}); P.slab[kind].push([]); for (let q = 0; q < 4; q++) { P.slab[kind][v].push(shade(m, env, {q})); if (q % 2) yield; } P.lamp[kind].push(lamplight(m, LIVE1, {up: .14, reach: .13, power: 2.7})); P.patch[kind].push(PATCH[kind][v].length ? patchHot(kind, v) : null); yield; }
      P.hot[kind] = pipeHot(kind); P.webHot[kind] = webHot(kind); yield;
      P.spill[kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(pipeD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5)), out); return [...LIVE, .32 * Math.exp(-d * d * 20) * sstep(.5, .15, out)]; });
    }
    P.well = shade(makeMap(RES, 1, 1, wellFn, {dirt: .5}), env); P.wellHot = wellHot(); P.slabDrop = paint(LOW, 1.5, 1.5, (x, y) => [0, 3, 2, .8 * sstep(.13, -.1, sdBox(x, y, .5, .5, .08))]); P.fray = [frayOf(0), frayOf(1)]; yield;
    P.knot = [0, 1].map(h => { const m = makeMap(RES, .5, .4, knotFn(h), {dirt: .4}); return [shade(m, env), shade(m, env, {q: 1})]; }); P.knotHot = [0, 1].map(knotHot); yield;
    P.hole = []; P.nest = []; P.nestDrop = []; P.nestHot = []; for (const s of [0, 1]) { P.hole.push(shade(makeMap(RES, 1, 1, holeFn(s + 1), {dirt: .7}), env)); yield; const m = makeMap(RES, 1, 1, fansFn(NEST[s]), {dirt: .5}); P.nest.push(shade(m, env)); P.nestDrop.push(shadeOf(m, .9)); P.nestHot.push(fansHot(NEST[s], 1, 1, 1)); yield; }
    P.shell = []; P.shellDrop = []; for (const c of CORNER) { const m = makeMap(RES, 1, 1, fansFn(c.list, 1), {dirt: .5}); P.shell.push(shade(m, env)); P.shellDrop.push(shadeOf(m, .9)); yield; }
    P.fissure = paint(RES, 1, 1, (x, y) => { const q = Math.abs(wn(x * 3.4 + 80, y * 3.4 + 80, 73) - .5), e = sdBox(x, y, .485, .485, .1); return [255, 246, 214, sstep(0, -.08, e) * (.7 * sstep(.045, 0, q) ** 2 + .4 * sstep(.16, 0, q)) * (.35 + .9 * noise(x * 6 + 9, y * 6 + 9, 75))]; });
    { const m = makeMap(RES, 1, 1, fansFn(CLUMP), {dirt: .5}); P.clump = shade(m, env); P.clumpDrop = shadeOf(m, .95); P.clumpHot = fansHot(CLUMP, 1, 1); } yield; 
    P.mouth = shade(makeMap(RES, 1, .9, wallPatch(mouthFn, .78, .9), {dirt: .6}), env); P.mouthHot = mouthHot(); P.den = shade(makeMap(RES, 1, 1, wallPatch(denFn, .8, 1), {dirt: .6}), env); P.icon = shade(makeMap(RES, .56, .56, wheelFn, {dirt: 0}), env); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H;
    if (this.hallFor !== size) {
      const side = W > H, S = Math.min(W, H * .62), fx = side ? .17 : .5, fy = side ? .42 : .27, Z = S * .72; this.focus = [fx, fy, S, Z]; const c = canvasOf(W, H), x = c.getContext('2d'), im = x.createImageData(c.width, c.height), gr = this.greenC = canvasOf(W, H), gx = gr.getContext('2d'), gi = gx.createImageData(c.width, c.height);
      for (let j = 0, i = 0; j < c.height; j++) { for (let k = 0; k < c.width; k++, i += 4) { let l = 0, gn = 0; for (const [a, b] of [[.15, .4], [.6, .15], [.85, .6], [.4, .85]]) { const p = scene((k + a - W * fx) / Z, (j + b - H * fy) / Z); l += Math.min(p[0], 1.4) / 4; gn += p[1] / 4; } l = 1.05 * l ** 1.5; const dith = hash(k, j, 105) - .5; im.data[i] = toByte(l * .46) + dith; im.data[i + 1] = toByte(l * .86 + .002) + dith; im.data[i + 2] = toByte(l * .98 + .004) + dith; im.data[i + 3] = 255; gi.data[i] = toByte(gn * .02); gi.data[i + 1] = toByte(gn * .2); gi.data[i + 2] = toByte(gn * .03); gi.data[i + 3] = 255; } if (j % 60 === 59) yield; }
      x.putImageData(im, 0, 0); gx.putImageData(gi, 0, 0); this.base = c; this.hallFor = size; this.tintFor = null; yield;
    }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .6}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .1), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .06), sdBox(x, y - .2, 1.05, .27, .06), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .06));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const n = wn(x * 1.8 + 9, y * 1.8 + 9, 5), e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .12) + .02 * (n - .5), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = swell(e, .1, .11); concrete(o, x * .6, y * .6, 1.1); o.h += swell(e, .1, .11); if (s < .05) o.h = .13 + swell(s - .05, .05, .04); if (s < 0) { o.h = .14 - .09 * clamp(-s / .05); col(o, .008, .012, .012, .4, .14); } else moss(o, x, y, .9 * sstep(.6, .8, n) * sstep(.02, .1, s)); }, {dirt: .5}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack}) {
    const step = Math.round(depth * 24), key = this.hallFor + step, [fx, fy, S, Z] = this.focus, P = this.pic, t = still ? 5 : now, d = step / 24;
    if (this.tintFor !== key) {   // the daylight: sea green at first, blue, violet by grid 13; the water stays poison green
      this.tintFor = key; const c = this.tint = canvasOf(this.base.width, this.base.height), x = c.getContext('2d'); x.drawImage(this.base, 0, 0); if (d) { x.globalCompositeOperation = 'hue'; x.globalAlpha = Math.min(1, d * 1.6); x.fillStyle = `hsl(${lerp(188, 268, d)},80%,50%)`; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1; } x.globalCompositeOperation = 'lighter'; x.drawImage(this.greenC, 0, 0);
      this.sky = [Math.round(lerp(120, 170, d)), Math.round(lerp(226, 140, d)), Math.round(lerp(214, 255, d))]; this.shaft = paint(100, 1, 2, (x, y) => { const v = (y + 1) / 2, w = .1 + .22 * v; return [...this.sky, .5 * bell((x + .1 - .2 * v) / w) * sstep(0, .1, v) * sstep(1, .6, v)]; }).c;
    }
    const blaze = still ? 0 : clamp(1 - sinceCrack / 2.6), cx = W * fx, cy = H * fy, at = (x, y, z) => [cx + x / z * Z, cy + y / z * Z], add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    g.imageSmoothingQuality = 'high'; g.drawImage(this.tint, 0, 0, W, H);
    add(() => {
      const [ox, oy] = at(0, -.06, BACK); glow(g, ox, oy, S * .3, this.sky, .3 + .05 * Math.sin(t * .4), S * .22);   // light in the great tunnel
      for (const [lx, z, k, w] of [[-1.0, 2.35, 1, .85], [1.3, 3.4, .6, 1]]) { const [sx, sy] = at(lx, -1.0, z), h = 1.46 / z * Z; g.globalAlpha = k * (.85 + .12 * Math.sin(t * .37 + z)); g.drawImage(this.shaft, sx - h * w * .5, sy, h * w, h); g.globalAlpha = 1; }
      for (let k = 0; k < 4; k++) glow(g, W * (.5 + .45 * Math.sin(t * .045 + k * 1.7)), at(0, FLOOR - .05, 1.5 + k * .8)[1], S * .55, [40, 150, 70], .11, S * .07);   // mist on the water
      for (let k = 0; k < 22; k++) { const u = mod(hash(k, 1, 111) - t * .016 * (.7 + .6 * hash(k, 4, 111))), z = .27 + 4 * u * u, x = (hash(k, 2, 111) - .5) * 2.4 + .05 * Math.sin(t * .4 + k), [px, py] = at(x, FLOOR, z), r = Z / z * (.05 + .1 * hash(k, 3, 111)); glow(g, px, py, r * 1.9, k % 3 ? [30, 190, 50] : [160, 220, 70], (.24 + .14 * Math.sin(t * .8 + k * 2) + .5 * blaze) * sstep(0, .12, u) * sstep(1, .8, u), r * .24); }
    });
    // fungus far off is only its light: at the feet of the pillars and up their sides, on the stone and on the water
    add(() => { for (let k = 0; k < 8; k++) { const s = k % 2 ? 1 : -1, z = 1.32 + .95 * (k >> 1), b = .3 + .1 * Math.sin(t * .7 + k * 2) + .5 * blaze, r = Z / z, [x, y] = at(s * .86, FLOOR - .08, z); glow(g, x, y, r * .2, LIVE, .5 * b, r * .13); glow(g, x + s * r * .03, y - r * (.2 + .12 * hash(k, 1, 118)), r * .12, LIVE, .36 * b, r * .16); glow(g, x, y + r * .12, r * .3, LIVE, .4 * b, r * .045); } });
    add(() => { for (let k = 0; k < 20; k++) { const x = mod(hash(k, 1, 119) + .02 * Math.sin(t * .3 + k)) * W, y = mod(hash(k, 2, 119) - t * .01 * (.5 + hash(k, 3, 119))) * H; glow(g, x, y, 1.8 + 2 * hash(k, 4, 119), k % 3 ? LIVE : PALE, .35 + .25 * Math.sin(t * .9 + k * 2) + .4 * blaze); } if (blaze > 0) glow(g, W / 2, H * .4, W * 1.1, LIVE, .2 * blaze ** 2, H * .5); });
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links, s}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(0,4,4,.92)'; g.shadowBlur = cs * .5 * D; g.shadowOffsetY = cs * .16 * D; g.fillStyle = '#040706'; g.beginPath(); g.roundRect(cx - (n / 2 + .55) * cs, cy - (n / 2 + .36) * cs, (n + 1.1) * cs, (n + .72) * cs, cs * .1); g.fill(); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, P.well, X(i), Y(i), cs, {scale: 1.01})); tiles.forEach((t, i) => { if (!t.kind) put(g, P.hole[t.v < .5 ? 0 : 1], X(i), Y(i), cs); else if (!t.busy) this.part(g, t, X(i), Y(i), cs); }); for (const l of links) this.knot(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    put(g, P.mouth, x0 - .37 * cs, y0 + (s.grid.r0 + .5) * cs, cs); put(g, P.den, x0 + (n + .37) * cs, y0 + (s.grid.r1 + .5) * cs, cs);
    g.save(); g.font = `800 ${cs * .15}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const T1 = 'CHIBA CITY'.split('').join('\u2009\u2009'), ty = y0 - .272 * cs; g.fillStyle = '#000'; g.fillText(T1, cx + .6, ty + 1.1); g.fillStyle = '#9c927e'; g.fillText(T1, cx, ty); g.restore();
  },
  kindOf: t => t.v < .42 ? 0 : t.v < .7 ? 1 : 2,
  part(g, t, x, y, cs, o = {}) { const q = t.rot % 4; put(g, this.pic.slab[t.kind][this.kindOf(t)][q], x, y, cs, {rot: q * Math.PI / 2, ...o}); },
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
    tiles.forEach((t, i) => { const a = heat[i], o = v.lit.get(i); if (!t.kind || t.busy) return; const k = this.kindOf(t), w = wave(i), r = {rot: rot(t)}, fresh = still ? 0 : clamp(1 - (now - t.at) / .55), breath = still ? .16 : .15 + .05 * Math.sin(now * .9 + i * 1.9);
      if (a > 0) { put(g, P.lamp[t.kind][k], X(i), Y(i), cs, {...r, a: a * (.86 + .14 * beat), add: true}); put(g, P.spill[t.kind], X(i), Y(i), cs, {...r, a: a * (.6 + .4 * surge), add: true}); }
      const wa = Math.max(a * (still ? .7 : .6 + .2 * Math.sin(now * 2.2 - i * .9)), w, .7 * fresh ** 1.5); if (wa > 0) put(g, P.webHot[t.kind], X(i), Y(i), cs, {...r, a: wa}); if (P.patch[t.kind][k]) put(g, P.patch[t.kind][k], X(i), Y(i), cs, {...r, a: Math.max(breath, a * (.88 + .12 * beat), w, .5 * fresh)});
      if (a > 0 && (!o || o.p >= 1 || o.p <= 0)) put(g, P.hot[t.kind], X(i), Y(i), cs, {...r, a}); });
    this.filling(g, v, dying);
    for (const l of links) { const a = Math.min(l.a < 0 ? 1 : heat[l.a], l.b < 0 ? coreGlow : heat[l.b]) * (l.b < 0 || l.a < 0 ? dying : 1), x = x0 + l.x * cs, y = y0 + l.y * cs; if (l.shut > 0 && a < 1 && ((l.a >= 0 && heat[l.a] > 0) || (l.b >= 0 && heat[l.b] > 0) || sinceCrack < 60 && sinceCrack >= 0)) this.knot(g, l, x, y, cs); if (a > 0) { this.knot(g, l, x, y, cs, a); add(() => glow(g, x, y, cs * .27, LIVE, .4 * a * l.shut)); } }
    this.flow(g, v, dying, surge); this.drain(g, v, jx, jy, dying, surge); this.giant(g, v, vx, vy, dying, surge); this.nest(g, v); this.crust(g, v);
    tiles.forEach((t, i) => { if (t.busy) this.turn(g, t, X(i), Y(i), cs, i, v); });
    if (!still) add(() => tiles.forEach((t, i) => { const u = (now - t.at) / .45; if (!t.kind || t.busy || u >= 1 || u < 0) return; for (const b of sides(s.grid.cells[i].m)) glow(g, X(i) + SIDE[b][0] * .88 * cs, Y(i) + SIDE[b][1] * .88 * cs, cs * (.1 + .16 * u), LIVE, .7 * (1 - u) ** 1.5); }));
    this.spores(g, v, heat, surge);
  },
  /* The turn: the slab is pulled up out of the wall, threads stretch from its edges and tear, it grinds round over the lit hole, drops, and they knit again. */
  turn(g, t, x, y, cs, i, {now}) {
    const P = this.pic, q = t.rot % 4, q1 = (q + 1) % 4, k = this.kindOf(t), h = t.lift, rising = t.owed && t.part === 0, SNAP = .5, up = h * h * (3 - 2 * h), grind = t.part > 0 ? .012 * Math.sin(now * 61) * Math.sin(t.part * Math.PI) : 0, shake = rising && h < SNAP ? .02 * Math.sin(now * 70) * h : 0, rot = (t.rot + (t.owed ? turning(t.part) : 0)) * Math.PI / 2 + shake + grind, wild = Math.sin(t.part * Math.PI), sc = 1 + .06 * up - .2 * wild, py = y - .05 * cs * up;
    if (rising && h >= SNAP && !t.ripped) { t.ripped = true; spray(x, y, 12, {speed: 130, col: [150, 240, 90], life: .45, size: .8, fall: 60}); } if (!t.owed) t.ripped = false;
    put(g, P.well, x, y, cs, {scale: 1.01}); put(g, P.wellHot, x, y, cs, {a: up}); g.save(); g.globalCompositeOperation = 'lighter'; put(g, P.wellHot, x, y, cs, {a: .7 * up, rot: Math.PI}); glow(g, x, y, cs * .85, LIVE, .4 * up); g.restore();
    const fr = (a, s, r) => { put(g, P.fray[0], x, y, cs, {a, scale: s, rot: r}); put(g, P.fray[1], x, y, cs, {a: a * .85, scale: s, rot: r}); }; if (t.owed) { if (!t.ripped) fr(clamp(h * 4), 1 + .04 * h, shake); else if (rising) fr(1, lerp(1.02, .93, (h - SNAP) / (1 - SNAP)), rot + .03); else fr(1 - .3 * wild, sc * .93, rot - .16 * wild); } else fr(sstep(0, .3, h), lerp(1.03, .92, h), rot);
    const sh = cs * (.02 + .09 * up); put(g, P.slabDrop, x + sh * .7, y + sh, cs, {rot, scale: sc * .98, a: .35 + .65 * up}); put(g, P.slab[t.kind][k][q], x, py, cs, {rot, scale: sc}); if (t.part > 0) put(g, P.slab[t.kind][k][q1], x, py, cs, {rot, scale: sc, a: t.part});
    if (P.patch[t.kind][k]) put(g, P.patch[t.kind][k], x, py, cs, {rot, scale: sc, a: .2 + .6 * up}); put(g, P.webHot[t.kind], x, py, cs, {rot, scale: sc, a: t.owed ? .35 * up : .7 * (1 - h)});
  },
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
  spores(g, {tiles, X, Y, cs, now, still}, heat, surge) {   // they rise from whatever is alive
    if (still) return; g.save(); g.globalCompositeOperation = 'lighter'; tiles.forEach((t, i) => { if (heat[i] <= .5) return; for (let k = 0; k < (surge > 0 ? 6 : 2); k++) { const c = now * (.32 + .16 * hash(i, k, 123)) * (surge > 0 ? 1.6 : 1) + hash(i, k, 124), u = mod(c), id = Math.floor(c) & 63, x = (hash(id, i * 9 + k, 125) - .5) * .7, y = (hash(id, i * 9 + k, 126) - .5) * .6; glow(g, X(i) + (x + .07 * Math.sin(u * 7 + k + i)) * cs, Y(i) + (y - .75 * u) * cs, cs * (.035 + .03 * hash(id, k, 127)), PALE, .85 * Math.sin(u * Math.PI) * heat[i]); } }); g.restore();
  },
  gutter(g, {x0, y0, n, cs, now, still}, dying, surge) {   // the drain under the grid: the same slow green stream
    const y = y0 + (n + .275) * cs, w = (n - .72) * cs, x = x0 + n * cs / 2 - w / 2, t = still ? 3 : now; g.save(); g.beginPath(); g.roundRect(x, y - .065 * cs, w, .13 * cs, .05 * cs); g.clip(); g.fillStyle = 'rgba(16,92,34,.55)'; g.fillRect(x, y - .1 * cs, w, .2 * cs); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 2 * n; k++) { const u = mod(hash(k, 1, 129) + t * .02 * (.7 + .6 * hash(k, 2, 129))); glow(g, x + u * w, y + (hash(k, 3, 129) - .5) * .07 * cs, cs * (.16 + .2 * hash(k, 4, 129)), k % 3 ? [40, 190, 60] : [170, 220, 70], .32 + .5 * surge, cs * .035); } g.restore();
  },
  drain(g, {cs, now, still}, x, y, dying, surge) {
    x = x - .01 * cs; const P = this.pic, b = still ? .5 : .5 + .5 * Math.sin(now * 2.6); put(g, P.mouthHot, x, y, cs, {a: dying * (.84 + .16 * b)}); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.4 + .3 * surge), LIVE, (.2 + .1 * b) * dying); if (!still) for (let k = 0; k < 4; k++) { const u = mod(now * (.8 + surge) + k / 4); glow(g, x + lerp(-.05, .5, u) * cs, y + .02 * cs * Math.sin(k * 5 + u * 6), cs * .09, PALE, .7 * Math.sin(u * Math.PI) * dying); } g.restore();
  },
  /* The finish: a great clump in a hole of its own, asleep; the line lights its gills one after another. */
  giant(g, {cs, now, still, coreGlow, sinceCrack}, x, y, dying, surge) {
    const P = this.pic, on = coreGlow * dying, b = still ? 0 : Math.sin(now * 1.2), pop = still ? 0 : Math.sin(clamp(sinceCrack / .55) * Math.PI), o = {scale: .8 + .01 * b + .3 * pop}, py = y + .035 * cs, add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    put(g, P.clumpDrop, x + cs * .02, py + cs * .045, cs, o); put(g, P.clump, x, py, cs, o); put(g, P.clumpHot, x, py, cs, {...o, a: .14 + .03 * b + .86 * on * (still ? 1 : .9 + .1 * Math.sin(now * 5))}); add(() => { glow(g, x, py, cs * (.62 + .9 * surge), LIVE, .06 + .42 * on); if (surge > 0) glow(g, x, py, cs * .5, PALE, .6 * surge ** 2); });
    if (surge > 0) add(() => { for (let k = 0; k < 44; k++) { const a = k * 2.4, d = cs * (.2 + (1.2 + 4.6 * hash(k, 1, 131)) * (1 - surge ** 1.6)); glow(g, x + Math.cos(a) * d, py + Math.sin(a) * d * .9 - cs * .8 * (1 - surge), cs * (.06 + .08 * hash(k, 2, 131)), k % 3 ? LIVE : PALE, .9 * surge ** .8); } });
  },
  /* Black ICE: red fungus deep in its hole, breathing; arming, it swells up over the edge; killing, it bursts out. */
  nest(g, v) {
    const {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost} = v, P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 0, lost = s.end ? clamp(sinceLost / .18) : 0, jolt = clamp(1 - sinceArmed / .4), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), k = t.v < .5 ? 0 : 1, b = still ? .6 : .5 + .5 * Math.sin(now * (arming ? 14 : 1.5) + i), hot = clamp(.6 + .22 * b + .4 * jolt + .3 * power + lost), o = {scale: .93 + .02 * b + .08 * jolt + .2 * power + .55 * lost, rot: still ? 0 : .025 * Math.sin(now * .8 + i) + .05 * power * Math.sin(now * 37)};
      add(() => glow(g, x, y, cs * (.5 + .6 * lost + .2 * power), RED, .2 + .3 * power * b + .4 * lost)); put(g, P.nestDrop[k], x + cs * .02, y + cs * .04, cs, o); put(g, P.nest[k], x, y, cs, o); put(g, P.nestHot[k], x, y, cs, {...o, a: hot});
      add(() => { glow(g, x, y, cs * .34, RED, (.16 + .35 * power * b + .5 * lost) * hot); if (!still) for (let c = 0; c < (arming ? 9 : 3); c++) { const u = mod(now * (arming ? .9 : .26) + c / (arming ? 9 : 3) + hash(i, c, 133)); glow(g, x + (hash(i, c, 134) - .5) * .5 * cs + .04 * cs * Math.sin(u * 6 + c), y + (.15 - .5 * u) * cs, cs * .042, [255, 96, 50], .8 * Math.sin(u * Math.PI)); } });
    });
  },
  /* Locked ICE: the same fungus long dead, bleached and hard, clamped over the slab from its corners; held, it cracks; it breaks off in four pieces. */
  crust(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic, piece = (c, x, y, o) => { put(g, P.shellDrop[c], x + cs * .025, y + cs * .04, cs, o); put(g, P.shell[c], x, y, cs, o); };
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i);
      if (s.grid.cells[i].lock) { const all = still ? 1 : clamp((now - t.lockAt) / .5); CORNER.forEach((f, k) => { const u = clamp(all * 1.6 - k * .2), e = u * u * (3 - 2 * u), j = held && !still ? (hash(Math.floor(now * 40), i * 9 + k, 1) - .5) * .04 * held : 0, off = .05 * held * held + .4 * (1 - e); if (e > 0) piece(k, x + (f.a * off + j) * cs, y + (f.b * off + j) * cs, {a: e, scale: lerp(.6, 1, e), rot: j}); }); if (held > 0) put(g, P.fissure, x, y, cs, {a: sstep(0, .7, held), add: true}); }
      else if (!still && now - t.brokeAt < .7) { const u0 = now - t.brokeAt; put(g, P.fissure, x, y, cs, {a: clamp(1 - u0 / .25), add: true}); CORNER.forEach((f, k) => { const u = clamp((u0 - .03 * k) / .58), e = 1 - (1 - u) ** 2; if (u < 1) piece(k, x + f.a * cs * (.05 + .6 * e), y + f.b * cs * (.05 + .6 * e) + .5 * cs * u * u, {a: (1 - u) ** .9, rot: (k % 2 ? 1 : -1) * .9 * e, scale: 1 - .3 * u}); }); }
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
