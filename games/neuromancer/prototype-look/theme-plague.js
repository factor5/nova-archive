/* PROTOTYPE, throwaway. Theme "Plague" (round 3): living, see-through cells in a glass culture tray, stained violet; a vein through each that
   breaks into small glowing viruses, swarms to its new sides and joins up again; a crimson infection when live; a hard capsule in two
   halves, a black hunter cell with cold mint light, a syringe and a nucleus; behind it dark plasma with a giant virus. See engine.js. */
const RES = 200, LOW = 116, BEND = .4, VEIN = .084, LIVE = [255, 24, 46], LIVE1 = [1.6, .1, .16], PALE = [255, 206, 190], LILAC = [150, 120, 255], MINT = [150, 255, 214];
const FONT = 'ui-monospace,"SF Mono","Roboto Mono","DejaVu Sans Mono",monospace', mod = (v, m = 1) => ((v % m) + m) % m, bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;
const smax = (a, b, k) => -smin(-a, -b, k), smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
/* Under a microscope: a cold round lamp above, a violet one from the right, a little rose from below. */
function env(rx, ry, ro, out) {
  const w = .12 + ro * .55, k = 1 - .55 * ro, A = 1.8 * k * bell(Math.hypot(rx + .34, ry + .56) / (w * 1.35)), B = .6 * k * bell((rx - .8 + ry * .2) / w), C = .4 * k * bell((ry - .75) / (w * 1.3)), base = .022 + .075 * clamp(.4 - ry * .6);
  out[0] = base * .9 + A * .86 + B * .62 + C * .75; out[1] = base * .72 + A * .88 + B * .4 + C * .28; out[2] = base * 1.5 + A * 1.15 + B * 1.15 + C * .6;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
const glass = (o, l = .04, ro = .12) => col(o, l * .62, l * .42, l * 1.25, .6, ro), swell = (d, w, top) => { const t = clamp(-d / w); return top * Math.sqrt(1 - (1 - t) * (1 - t)); };
const shadeOf = (m, k) => { const b = blurred(m.a, m.W, m.H, Math.round(m.res * .035)); return paint(m.res, m.w, m.h, (x, y) => [4, 0, 10, k * b[Math.min(m.H - 1, Math.floor((y + m.h / 2) * m.res)) * m.W + Math.min(m.W - 1, Math.floor((x + m.w / 2) * m.res))]]); };

/* ---- the vein: a soft tube. `p` 0..1 pinches it off into beads, and each bead becomes a virus. ---- */
const BEADS = {I: [[0, -.4], [0, -.215], [0, 0], [0, .215], [0, .4]], L: [[0, -.42], [.03, -.235], [.117, -.117], [.235, -.03], [.42, 0]], T: [[0, -.4], [0, -.215], [0, 0], [0, .215], [0, .4], [.215, 0], [.4, 0]]};
function veinE(kind, x, y, p = 0) {
  const end = .5 - Math.max(Math.abs(x), Math.abs(y)), sway = .012 * Math.sin((x + y) * 10) * sstep(0, .15, end), X = x + (kind === 'I' ? sway : 0), r = VEIN + .007 * Math.cos((x - y) * 23) + .03 * sstep(.11, 0, end);
  const d = kind === 'T' ? smin(Math.abs(X), x > 0 ? Math.abs(y) : Math.hypot(x, y), .13) : wireD(kind, X, y, BEND); let e = d - r * (1 - 1.3 * p);
  e = smax(e, .008 - end, .07);
  if (p > 0) { let b = 9; for (const q of BEADS[kind]) b = Math.min(b, Math.hypot(x - q[0], y - q[1])); e = smin(e, b - .088 * sstep(0, .55, p), .07); }
  return e;
}
function veinFn(kind, res, p = 0) {
  return (x, y, o) => {
    const e = veinE(kind, x, y, p); o.pd = Math.max(0, e + VEIN); o.a = .5 - e * res; if (o.a <= 0) return;
    const k = clamp(-e / VEIN), n = noise(x * 17 + 9, y * 17 + 9, 4), wall = sstep(.75, .12, k); o.h = .1 + swell(e, .095, .1) + .006 * n;   // a pale wall, a darker hollow
    const l = .022 + .2 * wall * wall + .03 * n; col(o, l * 1.2, l * .62, l * 1.2, .2, .13); lampOn(o, [226, 150, 255], .03 + .32 * wall ** 3); if (p < .5) o.a = Math.min(o.a, .62 + .38 * wall);
    if (p > 0) { o.r = lerp(o.r, .5, p); o.g *= 1 - .8 * p; o.b *= 1 - .7 * p; lampOn(o, LIVE, .4 * p); }
  };
}
/* The same vein full of infection: a hot pale core in crimson. */
const veinHot = kind => paint(RES, 1, 1, (x, y) => { const e = veinE(kind, x, y), k = clamp(-e / VEIN), n = noise(x * 21 + 5, y * 21 + 5, 6), l = clamp(k * (.86 + .3 * n)); return [lerp(150, 255, sstep(0, .3, l)), 214 * sstep(.42, 1, l) + 14 * l, lerp(18, 36, l) + 158 * sstep(.45, 1, l), .5 - e * RES]; });

/* ---- viruses: a ball with club-shaped spikes, seen from above ---- */
const balls = (N, seed) => Array.from({length: N}, (_, k) => { const z = 1 - (k + .5) / N * 1.42, a = k * 2.39996 + .5 * hash(k, 1, seed), r = Math.sqrt(Math.max(0, 1 - z * z)); return [Math.cos(a) * r, Math.sin(a) * r, z]; });
function virusFn(spikes, R, L, stem, knob, res, skin, ball = true) {   // R the ball, L how far the clubs stand off it
  return (x, y, o) => {
    const r = Math.hypot(x, y); let top = -9, what = 0, c = 0;
    if (r < R && ball) { top = Math.sqrt(R * R - r * r) + .05 * R * noise(x / R * 6 + 9, y / R * 6 + 9, 41); c = 1; }
    for (const [a, b, z] of spikes) {
      const bx = a * R * .94, by = b * R * .94, hx = a * (R + L), hy = b * (R + L), dx = hx - bx, dy = hy - by, q = dx * dx + dy * dy + 1e-9, f = clamp(((x - bx) * dx + (y - by) * dy) / q), sd = Math.hypot(x - bx - dx * f, y - by - dy * f), hd = Math.hypot(x - hx, y - hy), w = stem * (1.5 - .7 * f);
      if (sd < w) { const h = z * lerp(R * .94, R + L, f) + Math.sqrt(w * w - sd * sd); if (h > top) { top = h; what = .5 * f; c = Math.max(c, (w - sd) * res); } }
      if (hd < knob) { const h = z * (R + L) + Math.sqrt(knob * knob - hd * hd); if (h > top) { top = h; what = 1; c = Math.max(c, (knob - hd) * res); } }
    }
    o.a = clamp(c); if (o.a <= 0) return; o.h = top; o.pd = r; skin(o, what, r / R, x, y);
  };
}
const MITES = [...Array.from({length: 9}, (_, k) => [Math.cos(k * TAU / 9), Math.sin(k * TAU / 9), 0]), ...Array.from({length: 4}, (_, k) => [Math.cos(k * TAU / 4 + .3) * .5, Math.sin(k * TAU / 4 + .3) * .5, .86])];
const miteSkin = (o, what, r) => { const k = what > .9 ? 1 : 0; col(o, .6, .05 + .1 * k, .07 + .08 * k, .2, .22); lampOn(o, k ? [255, 84, 74] : LIVE, k ? .42 : .3 + .7 * clamp(1 - r) ** 1.3); };

/* ---- the cell: a double membrane, clear plasma with small bodies in it, and a nucleus to one side of the vein ---- */
const CORE = [[.27, -.265], [-.265, .27]], cellE = (x, y, v) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return sdBox(x, y, .477, .477, .34) + .009 * Math.cos(a * (v ? 5 : 3) + 1 + 2 * v) * sstep(.25, .45, r); };
const BITS = [0, 1].map(v => Array.from({length: 15}, (_, k) => { const a = k * 2.4 + v, r = .16 + .27 * Math.sqrt(hash(k, v, 61)); return [Math.cos(a) * r, Math.sin(a) * r, hash(k, v, 62) * Math.PI, .02 + .022 * hash(k, v, 63), hash(k, v, 64)]; }).filter(b => Math.hypot(b[0] - CORE[v][0], b[1] - CORE[v][1]) > .17 && Math.max(Math.abs(b[0]), Math.abs(b[1])) < .39));
function cellFn(v, res) {
  return (x, y, o) => {
    const e = cellE(x, y, v), n = noise(x * 4 + 9 + v * 5, y * 4 + 9, 3), f = noise(x * 24 + 9, y * 24 + 9, 8); o.a = .5 - e * res; if (o.a <= 0) return;
    const wall = bell((e + .032) / .024), out = clamp((x * .6 + y * .8) / .45) * sstep(-.24, -.05, e);   // light that went in at the top left leaves at the bottom right
    o.h = swell(e, .12, .12) + .022 * wall - .012 * bell((e + .075) / .022); const l = .014 + .014 * n + .008 * f + .07 * wall; col(o, l * 1, l * .5, l * 1.9, .2, .14); lampOn(o, [112, 58, 255], .012 + .045 * n + .15 * out + .1 * wall);
    const [cx, cy] = CORE[v], cr = Math.hypot(x - cx, y - cy), ce = cr - .112 - .007 * Math.cos(Math.atan2(y - cy, x - cx) * 3 + v);
    if (ce < .02) { const t = noise(x * 34, y * 34, 9), rim = bell(ce / .016), k = sstep(.02, -.01, ce), dot = sstep(.045, .03, Math.hypot(x - cx + .025, y - cy - .02)); o.h += .055 * Math.sqrt(clamp(-ce / .1)) + .012 * rim; const c = .035 + .04 * t + .08 * rim + .1 * dot; col(o, lerp(o.r, c * 1.6, k), lerp(o.g, c * .5, k), lerp(o.b, c * 1.7, k), .2, .24); lampOn(o, [200, 64, 220], .035 + .08 * rim + .09 * dot + .05 * t); }
    else for (const [bx, by, a, r, h] of BITS[v]) { const c = Math.cos(a), s = Math.sin(a), u = (x - bx) * c + (y - by) * s, w = (y - by) * c - (x - bx) * s, d = Math.hypot(u / (h < .5 ? 2 : 1), w) - r; if (d > 0) continue; const q = clamp(-d / r); o.h += .03 * Math.sqrt(q); lampOn(o, h < .5 ? [170, 74, 220] : [110, 90, 255], .06 + .1 * (1 - q) + (h < .5 ? .05 * Math.cos(u * 190) : 0)); }
  };
}
/* What an infected cell shows: its nucleus alight and small buds on its wall. */
const sickOf = v => paint(RES, 1, 1, (x, y) => {
  const e = cellE(x, y, v); if (e > .02) return [0, 0, 0, 0]; const a = Math.atan2(y, x), cr = Math.hypot(x - CORE[v][0], y - CORE[v][1]), t = mod(a / TAU * 13 + .3 * v) - .5, id = Math.floor(a / TAU * 13 + .3 * v), b = Math.hypot(t * TAU / 13 * Math.hypot(x, y), e + .045) / (.022 + .018 * hash(id, v, 66)), bud = b < 1 ? 1 - b * b : 0, wall = bell((e + .032) / .026);
  const k = clamp(.8 * sstep(.12, .02, cr) * (.6 + .5 * noise(x * 30, y * 30, 9)) + .9 * bud + .4 * wall + .5 * bell((cr - .112) / .02)); return [255, lerp(16, 120, bud), lerp(38, 100, bud), k * .8 * sstep(.012, -.004, e)];
});
function mediumFn(x, y, o) { const n = noise(x * 5 + 20, y * 5 + 20, 5); o.h = -.1 + .03 * n; glass(o, .02 + .016 * n, .16); lampOn(o, [70, 40, 170], .03 * n); }
/* Where two veins meet: a swollen ring. */
function ringFn(x, y, o) { const e = Math.hypot(x * 1.5, y) - .132; o.a = .5 - e * RES; if (o.a <= 0) return; const u = Math.abs(x); o.h = .16 + swell(e, .08, .09) - .02 * bell(u / .014); const l = .2 - .12 * bell(u / .014); col(o, l * 1.15, l * .7, l * 1.25, .15, .15); lampOn(o, [226, 150, 255], .06 + .14 * sstep(-.03, 0, e)); }

/* ---- locked ICE: a hard capsule in two halves, a lid pushed over a cup along the diagonal. ---- */
const capE = (x, y) => sdBox(x, y, .488, .488, .38);
function capFn(lid) {
  return (x, y, o) => {
    const e = capE(x, y), s = (x + y) * .7071 * (lid ? 1 : -1), over = lid ? .075 : -.06, a = Math.min(.5 - e * RES, .5 - (s - over) * RES); if (a <= 0) { o.a = 0; return; }
    const rim = sstep(-.15, -.06, e), band = lid ? sstep(-.16, -.12, s - over) : 0, k = Math.max(rim, .2 * band), hi = bell((Math.hypot(x - .02, y - .02) - .335) / .03) * sstep(.1, .8, -(x * .6 + y * .8) / (Math.hypot(x, y) + .01)); o.h = .26 + swell(e, .2, .17) + (lid ? .012 + .02 * band * sstep(0, -.025, s - over) : 0);
    const l = .34 + .26 * rim; col(o, l * .9, l * .96, l * 1.22, .3, .1); lampOn(o, [190, 200, 255], .1 * rim + .5 * hi); o.a = clamp(a) * clamp((lid ? .25 : .08) + .8 * k + .6 * hi);
  };
}

/* ---- black ICE: a hunter cell. A wet black body, arms that reach, and a cold light in its three-lobed nucleus. ---- */
const ARMS = 8, HOLD = .1, LOBES = [[-.062, .03], [.012, -.066], [.07, .034]];
function armFn(rot, j) {   // its root at (0, 0), reaching out, with a soft foot at its end
  const c = Math.cos(rot), s = Math.sin(rot), L = .3 + .05 * (j % 2);
  return (x, y, o) => { const u = x * c + y * s, v = y * c - x * s, t = clamp(u / L), mid = (j % 3 ? 1 : -1) * .045 * Math.sin(t * 4.2 + j), w = .058 * (1 - t) ** .9 + .016 + .014 * bell((t - .93) / .09), e = Math.max(Math.abs(v - mid), 0) - w, q = Math.max(e, Math.hypot(u - L, v - mid) < w ? -1 : u - L, -u - .03); o.a = .5 - q * RES; if (o.a <= 0) return; o.h = .1 + .05 * Math.sin(t * 2.6) + Math.sqrt(Math.max(0, w * w - (v - mid) ** 2)); const edge = clamp(Math.abs(v - mid) / w); col(o, .004, .007, .007, .45, .13); lampOn(o, MINT, .05 * edge ** 4 + .5 * bell((t - .97) / .08)); };
}
const huntE = (x, y) => { const a = Math.atan2(y, x); return Math.hypot(x, y) - .192 - .018 * Math.cos(a * 5 + .7) - .01 * Math.cos(a * 9 + 2); }, lobeE = (x, y) => { let e = 9; for (const [a, b] of LOBES) e = smin(e, Math.hypot(x - a, y - b) - .05, .045); return e; };
function huntFn(x, y, o) { const e = huntE(x, y), n = noise(x * 21 + 9, y * 21 + 9, 17), l = lobeE(x, y); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .17 + swell(e, .15, .15) + .02 * n + .025 * sstep(.02, -.03, l); col(o, .004 + .004 * n, .006 + .006 * n, .007 + .006 * n, .45, .13); lampOn(o, MINT, .07 * sstep(-.03, 0, e) ** 2); }
const lobesOf = () => paint(RES, .5, .5, (x, y) => { const e = lobeE(x, y), k = clamp(-e / .045), n = noise(x * 40 + 9, y * 40 + 9, 18), l = clamp(k * (.75 + .5 * n)); return [lerp(60, 244, l), lerp(214, 255, l), lerp(168, 246, l), clamp(.96 * sstep(.004, -.012, e) + .38 * Math.exp(-Math.max(0, e) / .03) * sstep(.01, -.05, huntE(x, y)))]; });
function pitFn(x, y, o) { const e = cellE(x, y, 0), a = Math.atan2(y, x), r = Math.hypot(x, y), n = noise(x * 9 + 7, y * 9 + 7, 14); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = swell(e, .08, .1) - .13 * sstep(.45, .2, r + .03 * Math.cos(a * 7) + .05 * n); col(o, .008, .014, .018, .3, .2); lampOn(o, [70, 170, 150], .004 + .012 * n + .02 * sstep(.36, .16, r) + .06 * bell((e + .03) / .022)); }

/* ---- start and finish ---- */
const BAR = .15;
function syringeFn(x, y, o) {   // lying down: a collar, two flanges, a hub, a needle that goes into the first cell
  const ay = Math.abs(y), flange = sdBox(x + .215, y, .026, .25, .02), nose = sdBox(x - .19, y, .035, BAR + .012, .02), hub = Math.max(ay - lerp(.075, .036, clamp((x - .22) / .1)), .215 - x, x - .32), needle = Math.max(ay - .019, .3 - x, x - .5 + ay * 2), e = Math.min(flange, nose, hub, needle); o.a = .5 - e * RES; if (o.a <= 0) return;
  if (needle <= hub && needle <= nose) { o.h = .2 + Math.sqrt(Math.max(0, .019 ** 2 - y * y)); col(o, .62, .62, .74, 1, .16); } else if (hub < nose && hub < flange) { o.h = .13 + .8 * Math.sqrt(Math.max(0, .08 ** 2 - y * y)); col(o, .34, .3, .46, 1, .18); } else { const d = Math.min(flange, nose); o.h = .15 + swell(d, .022, .03) + .35 * Math.sqrt(Math.max(0, .26 ** 2 - y * y)); col(o, .2, .17, .3, 1, .16); }
}
const barrelOf = () => paint(RES, .5, .4, (x, y) => { const u = y / BAR, e = Math.max(Math.abs(u) - 1, (Math.abs(x + .01) - .19) * 6); if (e > 0) return [0, 0, 0, 0]; const rim = sstep(.72, 1, Math.abs(u)), hi = bell((u + .5) / .13), lo = .4 * bell((u - .62) / .1), t = mod((x + .2) / .062), tick = u > .05 && u < .5 ? bell((t - .5) / .1) * .5 : 0; return [lerp(150, 250, hi + lo), lerp(130, 240, hi + lo), 255, clamp(.45 * rim + .75 * hi + lo + tick)]; });
function plungerFn(x, y, o) { const ay = Math.abs(y), head = sdBox(x - .2, y, .035, BAR - .012, .015), rod = sdBox(x + .02, y, .2, .036, .01), thumb = sdBox(x + .235, y, .028, .15, .025), e = Math.min(head, rod, thumb); o.a = .5 - e * RES; if (o.a <= 0) return; if (head < 0) { o.h = .1 + .5 * Math.sqrt(Math.max(0, BAR * BAR - y * y)); col(o, .02, .016, .03, .2, .3); if (Math.abs(x - .2) < .007) o.h -= .012; } else if (rod < thumb) { o.h = .1 + .05 * clamp(1 - ay / .036) ; col(o, .24, .2, .36, 1, .2); } else { o.h = .16 + swell(thumb, .028, .05); col(o, .3, .26, .42, 1, .18); } }
/* The nucleus: a shell full of pores, open in front, its thread wound up inside. */
const SHELL = .325, PORES = balls(64, 71), mouth = (x, y) => Math.hypot(x + .02, y + .01) - .196 - .008 * Math.cos(Math.atan2(y, x) * 5), wound = (x, y) => { const n = noise(x * 10 + 3, y * 10 + 40, 33) + .4 * noise(x * 20 + 9, y * 20 + 20, 34); return .5 + .5 * Math.cos(n * 17); };
function shellFn(x, y, o) {
  const r = Math.hypot(x, y), e = r - SHELL, m = mouth(x, y); o.pd = r; o.a = .5 - e * RES; if (o.a <= 0) return; const z = Math.sqrt(Math.max(0, 1 - (r / SHELL) ** 2));
  if (m > 0) { let d = 9; for (const [a, b] of PORES) d = Math.min(d, Math.hypot(x / SHELL - a, y / SHELL - b)); const hole = sstep(.085, .045, d), lip = bell((d - .1) / .028), edge = bell((m - .018) / .016); o.h = .06 + .2 * z + .012 * lip - .02 * hole + .02 * edge; const l = .13 + .09 * lip + .16 * edge - .1 * hole; col(o, l * 1.25, l * .72, l * 1.8, .25, .2); lampOn(o, [170, 90, 255], .05 + .1 * sstep(.8, 1, r / SHELL) + .06 * edge); }
  else { const f = wound(x, y), dot = Math.hypot(x - .05, y - .045) - .07; o.h = .02 + .1 * z + .035 * f ** .7; const l = .05 + .17 * f; col(o, l * 1.2, l * .55, l * 1.6, .15, .24); lampOn(o, [160, 70, 230], .03 + .06 * f); if (dot < 0) { o.h = .15 + swell(dot, .07, .07); col(o, .3, .13, .4, .15, .16); lampOn(o, [200, 100, 255], .08); } }
}
const woundHot = () => paint(RES, .72, .72, (x, y) => { const m = mouth(x, y); if (m > .01) { const r = Math.hypot(x, y) / SHELL; if (r > 1) return [0, 0, 0, 0]; let d = 9; for (const [a, b] of PORES) d = Math.min(d, Math.hypot(x / SHELL - a, y / SHELL - b)); return [255, 90, 80, .95 * sstep(.085, .03, d)]; } const f = wound(x, y), dot = sstep(.075, .03, Math.hypot(x - .05, y - .045)), k = Math.max(dot, f * .8 * clamp(1.1 - Math.hypot(x, y) * 3)); return [255, lerp(10, 196, k * k), lerp(28, 170, k * k), sstep(.01, -.01, m) * Math.max(dot, .5 + .5 * f)]; });

/* ---- the tray: dark glass with a well of culture beside every row, and the sign that keeps people out ---- */
const TREFOIL = stencil(.44, .44, x => {
  const at3 = f => { for (let k = 0; k < 3; k++) { x.save(); x.rotate(k * TAU / 3); f(); x.restore(); } }, disc = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  at3(() => disc(0, -.085, .092)); x.globalCompositeOperation = 'destination-out'; at3(() => disc(0, -.108, .069)); at3(() => x.fillRect(-.013, -.24, .026, .1)); disc(0, 0, .02); at3(() => { x.save(); x.rotate(TAU / 6); x.fillRect(-.006, -.07, .012, .07); x.restore(); });
  x.globalCompositeOperation = 'source-over'; x.lineWidth = .02; x.strokeStyle = '#fff'; at3(() => { x.beginPath(); x.arc(0, .015, .085, Math.PI / 2 - .62, Math.PI / 2 + .62); x.stroke(); });
}, 500);
function trayFn(n, res) {
  const g = n / 2, tag = Math.min(1.45, g * .6), sign = tag + .42;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const e = sdBox(x, y, g + .69, g + .5, .3), k = noise(x * 1.7 + 30, y * 1.7 + 30, 5); o.a = .5 - e * res; if (o.a <= 0) return;
    o.h = swell(e, .15, .15) - .03 * sstep(-.1, -.15, e); glass(o, .035 + .012 * k, .1); lampOn(o, LILAC, .16 * sstep(-.055, 0, e) ** 2 + .05 * bell((e + .125) / .02));
    if (i0 < .055) { o.h = .1 + .05 * Math.sin(clamp(i0 / .055) * Math.PI); glass(o, .2, .12); lampOn(o, LILAC, .05); return; }
    if (ay > g) {
      const v = ay - g - .275;
      if (y < 0) { const p = sdBox(x, v, tag, .13, .06); if (p < .04) { o.h = .13 + swell(p - .04, .04, .04); glass(o, .19, .14); } if (p < 0) { o.h = .14 - .05 * clamp(-p / .035); glass(o, .016, .14); } if (g > 2.4 || n > 4) { let t = 0; for (let q = 0; q < 16; q++) t += TREFOIL(ax - sign + (q % 4 - 1.5) * .003, y + g + .275 + ((q >> 2) - 1.5) * .003) / 16; if (t > 0) { o.h += .022 * t; col(o, lerp(o.r, .5, t), lerp(o.g, .42, t), lerp(o.b, .66, t), .3, .3); lampOn(o, LILAC, .07 * t); } } }
      else { const p = sdBox(x, v, g - .35, .07, .07); if (p < .03) { o.h = .13 + swell(p - .03, .03, .03); glass(o, .16, .14); } if (p < 0) { const u = v / .07; o.h = .1 + .05 * Math.sqrt(Math.max(0, 1 - u * u)); col(o, .05, .025, .09, .4, .1); lampOn(o, [130, 70, 255], .05 + .17 * u * u); } }
      return;
    }
    const w = ax - g - .345, cy = Math.floor(y + g) + .5 - g, r = Math.hypot(w, y - cy), d = r - .232; if (d < .03) { o.h = .12 + .055 * Math.sin(clamp((.03 - d) / .06) * Math.PI); glass(o, .2, .12); lampOn(o, LILAC, .05); }
    if (d < -.028) { const id = Math.round(cy * 2) + (x > 0 ? 40 : 0), f = noise(x * 5 + 3, y * 5 + 3, 6); o.h = -.02 + .02 * f; col(o, .05, .024, .09, .3, .09); lampOn(o, [116, 62, 236], .07 + .1 * f * f + .16 * sstep(-.09, -.03, d) * clamp((w * Math.sign(x) * .6 + (y - cy) * .8) / .2)); for (let q = 0; q < 7; q++) { const a = q * 2.4 + id, R = .16 * Math.sqrt(hash(q, id, 73)), s = .016 + .03 * hash(q, id, 74), c = Math.hypot(w - Math.cos(a) * R, y - cy - Math.sin(a) * R) - s; if (c < 0) { o.h = .0 + swell(c, s, s); col(o, .26, .15, .4, .15, .3); lampOn(o, [186, 110, 255], .08); } } }
  };
}

/* ---- behind it all: dark plasma, drifting cells, a giant virus, code too far off to read ---- */
function soften(c, f) { let s = c; const sizes = []; for (let k = f; k > 1; k /= 2) { sizes.push([s.width, s.height]); const t = canvasOf(s.width / 2, s.height / 2), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, t.width, t.height); s = t; } while (sizes.length) { const [w, h] = sizes.pop(), t = canvasOf(w, h), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h); s = t; } return s; }
const GIANT = balls(58, 77), giantSkin = (o, what, r, x, y) => { const n = noise(x * 16 + 9, y * 16 + 9, 42), k = what > .9 ? 1 : 0, l = .03 + .04 * n + .06 * k; col(o, l * 1.5, l * .2, l * .75, .2, k ? .24 : .3); lampOn(o, k ? [190, 14, 40] : [130, 4, 26], k ? .1 : .03 + .12 * what + .16 * sstep(.7, 1, r)); };
function floaterFn(kind) {   // 0 a dished blood cell, 1 a cell with a nucleus
  return (x, y, o) => { const r = Math.hypot(x, y * (kind ? 1 : 1.25)) + .012 * Math.cos(Math.atan2(y, x) * 3), e = r - .42; o.a = .5 - e * 40; if (o.a <= 0) return; const n = noise(x * 6 + 9, y * 6 + 9, 51); if (kind) { const c = Math.hypot(x - .1, y + .05) - .16; o.h = swell(e, .3, .2) + swell(c, .16, .08); const l = c < 0 ? .12 : .045; col(o, l * .4, l * .6, l * 1.8, .2, .3); lampOn(o, [40, 80, 220], .05 + .22 * sstep(-.09, 0, e) + (c < 0 ? .08 : 0)); } else { o.h = .16 * bell((r - .27) / .17); col(o, .035, .05, .17 + .05 * n, .2, .34); lampOn(o, [40, 70, 220], .06 + .08 * sstep(-.1, 0, e)); } };
}

THEMES.plague = {
  name: 'Plague', bend: BEND, motion: {up: .165, turn: .31, down: .15},
  *bake() {
    const P = this.pic, kinds = ['I', 'L', 'T']; P.vein = {}; P.hot = {}; P.drop = {}; P.torn = {}; P.lamp = {}; P.spill = {};
    P.cell = []; P.sick = []; P.dusk = []; for (const v of [0, 1]) { P.cell.push(shade(makeMap(RES, 1, 1, cellFn(v, RES), {dirt: 0}), env)); P.sick.push(sickOf(v)); P.dusk.push(paint(RES, 1, 1, (x, y) => [40, 0, 10, .72 * sstep(0, -.05, cellE(x, y, v))])); yield; }
    for (const kind of kinds) {
      const m = makeMap(RES, 1, 1, veinFn(kind, RES), {dirt: .1}); P.vein[kind] = []; for (let q = 0; q < 4; q++) { P.vein[kind].push(shade(m, env, {q})); yield; } P.drop[kind] = shadeOf(m, .75); P.hot[kind] = veinHot(kind); yield;
      P.torn[kind] = []; for (const p of [.3, .62, 1]) { const M = makeMap(LOW, 1, 1, veinFn(kind, LOW, p), {dirt: 0}); P.torn[kind].push([0, 1, 2, 3].map(q => shade(M, env, {q}))); yield; }
      P.spill[kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), e = Math.max(0, veinE(kind, clamp(x, -.5, .5), clamp(y, -.5, .5))), d = Math.hypot(e, out); return [...LIVE, .4 * Math.exp(-d * d * 22) * sstep(.5, .15, out)]; }); yield;
    }
    for (const v of [0, 1]) { const m = makeMap(LOW, 1, 1, cellFn(v, LOW), {dirt: 0}); for (const kind of kinds) { P.lamp[kind + v] = []; for (let q = 0; q < 4; q++) { for (let j = 0, i = 0; j < m.H; j++) for (let k = 0; k < m.W; k++, i++) { let x = (k + .5) / LOW - .5, y = (j + .5) / LOW - .5; for (let r = 0; r < q; r++) [x, y] = [y, -x]; m.pd[i] = Math.max(0, veinE(kind, x, y) + .05); } P.lamp[kind + v].push(lamplight(m, LIVE1, {up: .16, reach: .13, power: 2.6})); } yield; } }
    P.mite = shade(makeMap(300, .36, .36, virusFn(MITES, .088, .052, .014, .023, 300, miteSkin), {dirt: 0}), env); P.medium = shade(makeMap(RES, 1, 1, mediumFn, {dirt: .2}), env); yield;
    { const m = makeMap(RES, .26, .3, ringFn, {dirt: 0}); P.ring = [shade(m, env), shade(m, env, {q: 1})]; } P.ringHot = paint(RES, .26, .3, (x, y) => { const k = clamp(1 - (Math.hypot(x * 1.5, y) / .136) ** 2); return [255, 20 + 210 * k * k, 44 + 160 * k * k, sstep(0, .2, k)]; }); yield;
    P.cap = []; for (const lid of [0, 1]) { P.cap.push(shade(makeMap(RES, 1, 1, capFn(lid), {dirt: 0}), env)); yield; } P.slit = paint(RES, 1, 1, (x, y) => { const s = (x + y) * .7071, e = capE(x, y); return [236, 240, 255, sstep(-.01, -.06, e) * (.95 * bell(s / .018) + .35 * bell(s / .07))]; });
    P.pit = shade(makeMap(RES, 1, 1, pitFn, {dirt: 0}), env); P.hunt = shade(makeMap(RES, .56, .56, huntFn, {dirt: 0}), env); P.lobes = lobesOf(); yield; P.arm = []; for (let k = 0; k < ARMS; k++) { P.arm.push(shade(makeMap(RES, .8, .8, armFn(k * TAU / ARMS, k), {dirt: 0}), env)); yield; }
    { const m = makeMap(RES, 1.1, .6, syringeFn, {dirt: .1}); P.syringe = shade(m, env); P.syringeDrop = shadeOf(m, .8); } P.barrel = barrelOf(); P.mount = shade(makeMap(RES, .62, .72, (x, y, o) => { const e = sdBox(x, y, .29, .33, .12); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 + swell(e, .05, .06); glass(o, .16, .14); if (e < -.05) { o.h = .16 - .1 * clamp((-e - .05) / .05); glass(o, .016, .14); } }, {dirt: .1}), env); P.plunger = shade(makeMap(RES, .6, .4, plungerFn, {dirt: 0}), env); yield;
    { const m = makeMap(RES, .72, .72, shellFn, {dirt: .2}); P.shell = shade(m, env); P.shellLit = lamplight(m, LIVE1, {at: [0, 0], up: .4, reach: .3, power: 1.5}); P.shellDrop = shadeOf(m, .8); } P.woundHot = woundHot(); yield;
    const G = makeMap(260, 1, 1, virusFn(GIANT, .285, .13, .013, .034, 260, giantSkin), {dirt: 0}); yield; P.giant = shade(makeMap(260, 1, 1, virusFn([], .285, .13, .013, .034, 260, giantSkin), {dirt: 0}), env, {sun: .5, amb: .08}); yield;
    P.giant.c.getContext('2d').drawImage(shade(makeMap(260, 1, 1, virusFn(GIANT, .285, .13, .013, .034, 260, giantSkin, false), {dirt: 0}), env, {sun: .5, amb: .08}).c, 0, 0); yield;   // the ball and its clubs lit apart, or the clubs' shadows cut it in stripes
    P.rage = lamplight(G, [1.7, .12, .2], {at: [0, 0], up: .1, reach: .5, power: 1.3}); { const c = P.rage.c.getContext('2d'); c.globalCompositeOperation = 'lighter'; const f = c.createRadialGradient(130, 130, 0, 130, 130, 78); f.addColorStop(0, 'rgba(255,90,70,.7)'); f.addColorStop(.6, 'rgba(255,20,40,.42)'); f.addColorStop(1, 'rgba(200,0,30,0)'); c.fillStyle = f; c.fillRect(0, 0, 260, 260); } yield;
    P.float = [0, 1].map(k => shade(makeMap(150, 1, 1, floaterFn(k), {dirt: 0}), env).c); yield;
    const lil = virusFn(MITES, .15, .09, .024, .042, RES, (o, what, r) => { const k = what > .9 ? 1 : 0; col(o, .5, .42, .8, .2, .2); lampOn(o, [190, 160, 255], .3 + .3 * k + .3 * clamp(1 - r)); }); P.icon = shade(makeMap(RES, .6, .6, lil, {dirt: 0}), env); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H;
    if (this.plasmaFor !== size) {
      const side = W > H, S = Math.min(W, H * .62), fx = side ? .13 : .5, fy = side ? .42 : .228; this.focus = [fx, fy, S];
      const fog = (x, y) => { const a = noise(x * 2.1 + 5, y * 2.1 + 5, 91), b = noise(x * 2.1 + 40, y * 2.1 + 9, 92); return .5 * noise(x * 2.6 + 2.2 * a, y * 2.6 + 2.2 * b, 93) + .3 * noise(x * 6 + 3 * b, y * 6 + 3 * a, 94) + .2 * noise(x * 13 + 4 * a, y * 13 + 4 * b, 95); }, w = W * 1.12 / S, h = H * 1.08 / S;
      const base = paint(200, w, h, (x, y) => { const X = x / w, Y = y / h, f = fog(x + 4, y + 4), d = Math.hypot((X + .5 - fx) * w, (Y + .5 - fy) * h), l = clamp((f - .28) * 1.9) ** 1.5 * (.3 + .9 * Math.exp(-d * d * 3)) + .16 * Math.exp(-d * d * 5); return [2 + 26 * l, 4 + 66 * l, 14 + 196 * l, 1]; }); yield;
      const far = canvasOf(base.c.width, base.c.height), x = far.getContext('2d'); x.drawImage(base.c, 0, 0); for (let k = 0; k < 22; k++) { const r = 200 * (.1 + .13 * hash(k, 1, 96)), px = hash(k, 2, 96) * far.width, py = (k + hash(k, 3, 96)) / 22 * far.height; x.save(); x.translate(px, py); x.rotate(hash(k, 4, 96) * TAU); x.scale(1, .55 + .45 * hash(k, 5, 96)); x.globalAlpha = .3 + .3 * hash(k, 6, 96); x.drawImage(this.pic.float[k % 3 ? 0 : 1], -r, -r, 2 * r, 2 * r); x.restore(); } this.far = soften(far, 8); yield;
      this.mids = this.pic.float.map((c, k) => { const pad = canvasOf(190, 190); pad.getContext('2d').drawImage(c, 20, 20); return soften(pad, 4); }); this.nears = this.pic.float.map(c => { const pad = canvasOf(300, 300); pad.getContext('2d').drawImage(c, 75, 75); return soften(pad, 16); });
      const cw = 150, ch = 320, code = canvasOf(cw * 2, ch * 2), q = code.getContext('2d'); q.scale(2, 2); q.font = `600 11px ${FONT}`; q.fillStyle = '#7fa8ff'; for (let k = 0; k < 20; k++) for (let j = 0, u = 6 + 14 * Math.floor(4 * hash(k, 1, 97)); j < 7 && u < cw - 10; j++) { const l = 8 + 30 * hash(k, j + 2, 97); q.globalAlpha = .25 + .75 * hash(k, j + 20, 97); let t = ''; while (t.length * 6.6 < l) t += '01{}<>;=/+ACGT'[Math.floor(hash(k * 9 + j, t.length, 98) * 14)]; q.fillText(t, u, 13 + k * 16); u += l + 8; } this.code = soften(code, 8); this.plasmaFor = size; this.tintFor = null; yield;
    }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.trayKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, trayFn(n, res), {dirt: .1}); yield; this.trayC = shade(m, env); this.trayKey = key; } F.box = this.trayC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .2), sdBox(x, y - .2, 1.05, .27, .2), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .2));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .42), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = swell(e, .13, .14); glass(o, .05 + .015 * noise(x * 2, y * 2, 5), .12); lampOn(o, LILAC, .16 * sstep(-.055, 0, e) ** 2); if (s < .045) { o.h = .14 + swell(s - .045, .045, .04); glass(o, .2, .13); } if (s < 0) { o.h = .15 - .09 * clamp(-s / .05); glass(o, .013, .13); } }, {dirt: .1}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack}) {
    const step = Math.round(depth * 24), key = this.plasmaFor + step, [fx, fy, S] = this.focus, P = this.pic, t = still ? 5 : now;
    if (this.tintFor !== key) {   // blue plasma at first, violet by grid 13
      this.tintFor = key; const d = step / 24, hue = lerp(216, 268, d), tint = c => { if (!d) return c; const o = canvasOf(c.width, c.height), x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'hue'; x.globalAlpha = Math.min(1, d * 1.6); x.fillStyle = `hsl(${hue},80%,50%)`; x.fillRect(0, 0, o.width, o.height); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(c, 0, 0); return o; };
      this.T = {far: tint(this.far), mids: this.mids.map(tint), nears: this.nears.map(tint), code: tint(this.code)};
    }
    const T1 = this.T, blaze = still ? 0 : clamp(1 - sinceCrack / 2.6), x = W * fx, y = H * fy, b = Math.sin(t * .8), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    g.drawImage(T1.far, -W * .06 + W * .04 * Math.sin(t * .07), -H * .04 + H * .03 * Math.sin(t * .1 + 1), W * 1.12, H * 1.08);
    add(() => { for (const [cx, w, sp, k] of [[W - S * .2, S * .4, 5, 0], [S * .16, S * .32, -3.5, 1]]) { const h = w * 2.13, o = mod(t * sp, h); g.globalAlpha = k ? .1 : .17; for (let q = -1; q * h + o < H; q++) g.drawImage(T1.code, cx - w / 2, q * h + o, w, h); } });
    const float = (pic, k, seed, size, pace, a) => { const u = mod(hash(k, 1, seed) + t * pace * (.6 + .8 * hash(k, 2, seed))), px = (u * 1.5 - .25) * W, py = (hash(k, 3, seed) + .04 * Math.sin(t * .2 + k * 2)) * H, r = S * size * (.7 + .6 * hash(k, 4, seed)); g.save(); g.globalAlpha = a; g.translate(px, py); g.rotate(k + t * .06 * (k % 2 ? 1 : -1)); g.scale(1, .72 + .28 * Math.sin(t * .13 + k * 1.7)); g.drawImage(pic[k % 3 === 1 ? 1 : 0], -r, -r, 2 * r, 2 * r); g.restore(); };
    for (let k = 0; k < 8; k++) float(T1.mids, k, 101, .09, .012, .85);
    // the giant: red smoke round it, dull until the core cracks
    add(() => { for (let k = 0; k < 3; k++) glow(g, x + S * .12 * Math.sin(t * .21 + k * 2.1), y + S * .07 * Math.cos(t * .17 + k * 2.6), S * (.42 + .3 * blaze), [150, 6, 40], .26 + .3 * blaze, S * (.3 + .2 * blaze)); });
    const R = S * .46 * (1 + .012 * b + .05 * blaze * Math.sin(t * 16)), rot = t * .035, one = (p, a, add2) => { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = clamp(a); if (add2) g.globalCompositeOperation = 'lighter'; g.drawImage(sizedTo(p, S * .46 * D), -R / 2, -R / 2, R, R); g.restore(); };
    one(P.giant, 1); one(P.rage, .1 + .05 * b + .85 * blaze, true);
    for (let k = 0; k < 6; k++) { const u = mod(t * (.035 + .02 * hash(k, 1, 103)) + k / 6), a = k * 2.4 + u * 1.2, d = S * (.16 + .5 * u); put(g, P.mite, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, S * .1, {rot: t * .5 + k, scale: .5 + .6 * u, a: .6 * Math.sin(u * Math.PI)}); }   // its young
    if (blaze > 0) add(() => glow(g, W / 2, H * .4, W * 1.1, LIVE, .18 * blaze ** 2, H * .5));
    for (let k = 0; k < 3; k++) float(T1.nears, k, 107, .42, .02, .6);
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links, s}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(4,0,12,.92)'; g.shadowBlur = cs * .55 * D; g.shadowOffsetY = cs * .16 * D; g.fillStyle = '#080512'; g.beginPath(); g.roundRect(cx - (n / 2 + .5) * cs, cy - (n / 2 + .3) * cs, (n + 1) * cs, (n + .6) * cs, cs * .3); g.fill(); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, P.medium, X(i), Y(i), cs, {scale: 1.012}));
    tiles.forEach((t, i) => { if (!t.kind) put(g, P.pit, X(i), Y(i), cs); else if (!t.busy) { put(g, P.cell[t.v < .5 ? 0 : 1], X(i), Y(i), cs); this.vein(g, t, X(i), Y(i), cs); } });
    put(g, P.mount, x0 - .345 * cs, y0 + (s.grid.r0 + .5) * cs, cs); for (const l of links) this.ring(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    g.save(); g.font = `600 ${cs * .15}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(214,196,255,.92)'; g.shadowColor = '#8a5cff'; g.shadowBlur = cs * .12 * D; g.fillText('KUANG MK 11'.split('').join('\u2009'), cx, y0 - .272 * cs); g.restore();
  },
  vein(g, t, x, y, cs, o = {}) { const q = t.rot % 4, rot = q * Math.PI / 2 + (o.rot || 0); put(g, this.pic.drop[t.kind], x + cs * .02, y + cs * .035, cs, {...o, rot}); put(g, this.pic.vein[t.kind][q], x, y, cs, {...o, rot}); },
  ring(g, l, x, y, cs, lit = 0) { if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut), o = {rot: l.across ? 0 : Math.PI / 2, a: u, scale: lerp(.4, 1, u) + .2 * Math.sin(u * Math.PI)}; if (lit < 1) put(g, this.pic.ring[l.across ? 0 : 1], x, y, cs, o); if (lit > 0) put(g, this.pic.ringHot, x, y, cs, {...o, a: u * lit}); },
  /* A point on the way through a tile, f 0..1, in even steps. */
  way(from, b, straight, f) {
    const key = from + ',' + b + straight; let w = (this.ways ||= new Map()).get(key); if (!w) { const p = curve(from, b, straight ? 0 : BEND), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.ways.set(key, w = {p, L}); }
    const {p, L} = w, d = f * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const q = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return [lerp(p[i - 1][0], p[i][0], q), lerp(p[i - 1][1], p[i][1], q)];
  },

  live(g, v) {
    const {X, Y, cs, n, x0, y0, tiles, links, s, now, still, coreGlow, sinceLost, sinceCrack} = v, P = this.pic, jx = x0 - .36 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .36) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const dying = s.end ? clamp(1 - sinceLost / 1.3) ** 1.5 : 1, surge = still ? 0 : clamp(1 - sinceCrack / 1.5), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); }, beat = still ? .5 : .5 + .5 * Math.sin(now * 4.2);
    // a cell being turned sends a virus into each neighbour: a flush of red there, and a shiver
    const flush = tiles.map(() => 0), shiver = tiles.map(() => 0);
    if (!still) tiles.forEach((t, i) => { if (!t.kind) return; const k = t.busy ? sstep(.2, 1, t.lift) : clamp(1 - (now - t.at) / .5); if (k <= 0) return; for (const [j] of this.beside(i, n)) if (tiles[j].kind && !tiles[j].busy) { flush[j] = Math.max(flush[j], .62 * k); shiver[j] = Math.max(shiver[j], k); } });
    const jog = i => { const k = shiver[i]; return k > 0 ? {rot: .045 * k * Math.sin(now * 46 + i * 2), scale: 1 + .022 * k + .02 * k * Math.sin(now * 39 + i)} : {}; }, jogs = tiles.map((_, i) => jog(i));
    tiles.forEach((t, i) => { if (!shiver[i]) return; const {rot, scale} = jogs[i]; g.save(); g.translate(X(i), Y(i)); g.rotate(rot); g.scale(scale, scale); g.drawImage(stillC, (X(i) - cs / 2) * D, (Y(i) - cs / 2) * D, cs * D, cs * D, -cs / 2, -cs / 2, cs, cs); g.restore(); });
    // once the core has cracked the plague takes every cell, outwards from the nucleus
    const taken = i => { if (sinceCrack < 0 || sinceCrack > 60) return 0; return .75 * (still ? 1 : sstep(0, .5, sinceCrack - Math.hypot(X(i) - vx, Y(i) - vy) / cs / (n + 1) * .9)); };
    const heat = tiles.map(t => t.kind && !t.busy ? t.lit * dying : 0), ill = tiles.map((t, i) => t.kind && !t.busy ? Math.max(heat[i], flush[i], taken(i)) : 0);
    tiles.forEach((t, i) => { const a = ill[i], w = t.v < .5 ? 0 : 1; if (a > 0) { put(g, P.dusk[w], X(i), Y(i), cs, {...jogs[i], a}); put(g, P.sick[w], X(i), Y(i), cs, {...jogs[i], a: a * (.62 + .2 * beat)}); } });
    tiles.forEach((t, i) => { const a = heat[i], q = t.rot % 4, w = t.v < .5 ? 0 : 1; if (a > 0) { put(g, P.lamp[t.kind + w][q], X(i), Y(i), cs, {...jogs[i], a: a * (.86 + .14 * beat), add: true}); put(g, P.spill[t.kind], X(i), Y(i), cs, {rot: q * Math.PI / 2, a: a * (.65 + .35 * surge), add: true}); } if (ill[i] > a && a < 1) this.vein(g, t, X(i), Y(i), cs, jogs[i]); });
    tiles.forEach((t, i) => { const o = v.lit.get(i); if (heat[i] > 0 && (!o || o.p >= 1 || o.p <= 0)) put(g, P.hot[t.kind], X(i), Y(i), cs, {rot: t.rot % 4 * Math.PI / 2 + (jogs[i].rot || 0), a: heat[i]}); });
    this.filling(g, v, dying);
    for (const l of links) { const a = Math.min(l.a < 0 ? 1 : heat[l.a], l.b < 0 ? coreGlow : heat[l.b]) * (l.b < 0 || l.a < 0 ? dying : 1), x = x0 + l.x * cs, y = y0 + l.y * cs; if ((shiver[l.a] || shiver[l.b] || ill[l.a] || ill[l.b]) && a < 1) this.ring(g, l, x, y, cs); if (a > 0) { this.ring(g, l, x, y, cs, a); add(() => glow(g, x, y, cs * .25, LIVE, .42 * a * l.shut)); } }
    this.swimmers(g, v, dying, surge); this.syringe(g, v, jx, jy, dying, surge); this.nucleus(g, v, vx, vy, dying, surge); this.hunter(g, v); this.capsule(g, v);
    tiles.forEach((t, i) => { if (t.busy) this.swarm(g, t, X(i), Y(i), cs, i, v); });
    if (!still) { add(() => tiles.forEach((t, i) => { const u = (now - t.at) / .4; if (!t.kind || t.busy || u >= 1 || u < 0) return; for (const b of sides(s.grid.cells[i].m)) glow(g, X(i) + SIDE[b][0] * .86 * cs, Y(i) + SIDE[b][1] * .86 * cs, cs * (.12 + .14 * u), LIVE, .85 * (1 - u) ** 1.5); }));   // each end flares as it takes hold
      if (surge > 0) add(() => { for (let r = 0; r < n; r++) for (const side of [-1, 1]) { const w = (sinceCrack - Math.hypot(side < 0 ? n + .7 : 0, r - s.grid.r1) / (n + 1) * .9) / .6; if (w > 0 && w < 1) glow(g, side < 0 ? jx : vx, y0 + (r + .5) * cs, cs * .3, LIVE, .8 * Math.sin(w * Math.PI)); } }); }
  },
  beside(i, n) { const r = Math.floor(i / n), c = i % n, out = []; if (r) out.push([i - n, 0, -1]); if (c < n - 1) out.push([i + 1, 1, 0]); if (r < n - 1) out.push([i + n, 0, 1]); if (c) out.push([i - 1, -1, 0]); return out; },
  /* The turn: the vein pinches off into beads, the beads are viruses, they swarm round to the new sides and join up. */
  swarm(g, t, x, y, cs, i, {now, n, tiles}) {
    const P = this.pic, q = t.rot % 4, rot = q * Math.PI / 2, h = t.lift, sq = .035 * Math.sin(now * 34) * h, a0 = (t.rot + turning(t.part)) * Math.PI / 2;
    g.save(); g.translate(x, y); g.rotate(a0); g.scale(1 + sq, 1 - sq); g.rotate(-a0); g.translate(-x, -y); put(g, P.cell[t.v < .5 ? 0 : 1], x, y, cs, {scale: 1.0001}); put(g, P.dusk[t.v < .5 ? 0 : 1], x, y, cs, {scale: 1.0001, a: .6 * h}); g.restore();
    const k = Math.min(2.999, h * 4), stage = Math.floor(k), f = k - stage, form = clamp((h - .55) / .3);   // whole, pinched, nearly apart, beads
    if (t.part === 0 && form < 1) { const one = (j, a) => put(g, j ? P.torn[t.kind][j - 1][q] : P.vein[t.kind][q], x, y, cs, {rot, a: a * (1 - form)}); one(stage, 1); if (f > .02) one(stage + 1, f); }
    const wild = Math.sin(t.part * Math.PI), B = BEADS[t.kind]; if (form <= 0) return;
    const at = (b, j, u) => { const go = turning(clamp(u * 1.3 - .3 * hash(j, i, 111))), a = rot + go * Math.PI / 2, s = Math.sin(go * Math.PI), k = 1 + .16 * s * (hash(j, i, 112) - .4), [px, py] = b, c = Math.cos(a), d = Math.sin(a), e = j * 2.4 + now * 17; return [x + ((px * c - py * d) * k + .07 * s * Math.cos(e)) * cs, y + ((px * d + py * c) * k + .07 * s * Math.sin(e)) * cs]; };
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .62, LIVE, .22 * form); B.forEach((b, j) => { const [px, py] = at(b, j, t.part); glow(g, px, py, cs * .2, LIVE, .5 * form); if (t.part > .06) { const [ox, oy] = at(b, j, t.part - .13); glow(g, ox, oy, cs * .13, LIVE, .5 * wild); } }); g.restore();
    B.forEach((b, j) => { const [px, py] = at(b, j, t.part); glow(g, px, py, cs * .17, [28, 0, 8], .95 * form); put(g, P.mite, px, py, cs, {rot: j + now * 5 * (j % 2 ? 1 : -1), a: form, scale: (.5 + .24 * form) * (.92 + .16 * hash(j, i, 113))}); });
    const out = clamp(t.part + (t.owed ? 0 : 1 - h)), go = t.owed ? t.part : 1; if (go > 0) for (const [j, dx, dy] of this.beside(i, n)) { if (!tiles[j].kind) continue; const u = t.owed ? sstep(.1, 1, t.part) : 1, a = Math.sin(clamp(out * .92 + .04) * Math.PI) ** .6 * (t.owed ? 1 : h); if (a <= .02) continue; const d = lerp(.3, .72, u) * cs, w = .09 * cs * Math.sin(u * 5 + j); put(g, P.mite, x + dx * d + dy * w, y + dy * d + dx * w, cs, {rot: now * 6 + j, scale: .7, a}); }   // one leaps into each neighbour
  },
  /* The front of the infection, running into an empty vein. */
  filling(g, {X, Y, cs, lit, tiles}, dying) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [i, o] of lit) {
      if (o.p <= 0 || o.p >= 1 || tiles[i].busy) continue; const outs = sides(o.m).filter(b => b !== o.from), T3 = outs.length > 1;
      for (const b of outs) { g.beginPath(); for (let k = 0; k <= 10; k++) { const [x, y] = this.way(o.from, b, T3, .04 + .92 * o.p * k / 10); g[k ? 'lineTo' : 'moveTo'](X(i) + x * cs, Y(i) + y * cs); } for (const [w, c, a] of [[.16, '#a00018', .85], [.11, '#ff2038', .9], [.05, '#ffc8b8', .9]]) { g.strokeStyle = c; g.globalAlpha = a * dying; g.lineWidth = w * cs; g.stroke(); } g.globalAlpha = 1; const [x, y] = this.way(o.from, b, T3, .04 + .92 * o.p); g.globalCompositeOperation = 'lighter'; glow(g, X(i) + x * cs, Y(i) + y * cs, cs * .34, LIVE, .9 * dying); glow(g, X(i) + x * cs, Y(i) + y * cs, cs * .15, PALE, .9 * dying); g.globalCompositeOperation = 'source-over'; }
    }
    g.restore();
  },
  /* What shows it moving: viruses carried along the vein, from the syringe to the nucleus. */
  swimmers(g, v, dying, surge) {
    if (dying <= 0) return; const {X, Y, cs, lit, tiles, still} = v, now = still ? 1 : v.now, order = new Map(), P = this.pic, speed = surge > 0 ? 4 : 1.7;
    for (const [i, o] of lit) {
      const k = o.parent >= 0 ? order.get(o.parent) + 1 : 0; order.set(i, k); if (o.p < 1 || tiles[i].busy) continue; const outs = sides(o.m).filter(b => b !== o.from), T3 = outs.length > 1;
      outs.forEach((b, w) => { for (let q = 0; q < 2; q++) { const u = now * speed * .5 + q / 2 - k, f = mod(u), id = Math.floor(u) * 2 + q; if (T3 && w && f < .5) continue; const [x, y] = this.way(o.from, b, T3, f), px = X(i) + x * cs, py = Y(i) + y * cs; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, px, py, cs * .26, LIVE, .5 * dying); g.restore(); put(g, P.mite, px, py, cs, {rot: now * 2.5 + id, scale: .62 + .14 * hash(id & 7, k, 121), a: dying}); } });
    }
  },
  /* The start: a syringe on its side; its plunger presses the infection in, a little at a time. */
  syringe(g, {cs, now, still, s}, x, y, dying, surge) {
    const P = this.pic, u = mod(now * (.42 + (surge > 0 ? .9 : 0))), push = still || s.end ? .4 : u < .8 ? sstep(0, .8, u) : 1 - sstep(.8, 1, u), px = x + lerp(-.34, -.2, push) * cs, r = BAR * cs, L = x - .2 * cs, R = x + .18 * cs;
    put(g, P.syringeDrop, x + cs * .02, y + cs * .05, cs); g.save(); g.fillStyle = '#0a0412'; g.fillRect(L, y - r, R - L, 2 * r); const f = g.createLinearGradient(0, y - r, 0, y + r); for (const [k, c] of [[0, '#7a0014'], [.25, '#ff2038'], [.48, '#ffc0ae'], [.72, '#ff2038'], [1, '#7a0014']]) f.addColorStop(k, c); g.globalAlpha = .22 + .78 * dying; g.fillStyle = f; const from = Math.max(L, px + .2 * cs); g.fillRect(from, y - r, R - from, 2 * r); g.restore();
    put(g, P.plunger, px, y, cs); if (!still) for (let k = 0; k < 2; k++) { const q = mod(now * .5 + k / 2), a = from + (R - from) * q; put(g, P.mite, a, y + (hash(k, 1, 131) - .5) * r, cs, {rot: now * 2 + k, scale: .5, a: dying * Math.sin(q * Math.PI)}); }
    put(g, P.barrel, x, y, cs); put(g, P.syringe, x, y, cs); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .45, LIVE, .28 * dying); glow(g, x + .5 * cs, y, cs * .17, LIVE, (.45 + .4 * Math.sin(push * Math.PI)) * dying); g.restore();
  },
  /* The finish: the nucleus, asleep; the line sets its thread alight. */
  nucleus(g, {cs, now, still, coreGlow, sinceCrack}, x, y, dying, surge) {
    const P = this.pic, on = coreGlow * dying, sc = 1 + (still ? 0 : .012 * Math.sin(now * 1.5) + .025 * on * Math.sin(now * 8)) + .16 * (still ? 0 : Math.sin(clamp(sinceCrack / .5) * Math.PI)), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    put(g, P.shellDrop, x + cs * .02, y + cs * .05, cs); put(g, P.shell, x, y, cs, {scale: sc}); if (on > 0) { put(g, P.shellLit, x, y, cs, {scale: sc, a: on, add: true}); put(g, P.woundHot, x, y, cs, {scale: sc, a: on * (still ? 1 : .88 + .12 * Math.sin(now * 9))}); }
    add(() => { glow(g, x, y, cs * (.6 + .6 * surge), on > 0 ? LIVE : LILAC, (still ? .16 : .15 + .05 * Math.sin(now * 1.5)) + .36 * on); if (surge > 0) glow(g, x, y, cs * .4, PALE, .7 * surge ** 2); });
    if (surge > 0) for (let k = 0; k < 14; k++) { const a = k * 2.4, d = cs * (.25 + (2.2 + 2.5 * hash(k, 1, 141)) * (1 - surge) ** .7); put(g, P.mite, x + Math.cos(a) * d, y + Math.sin(a) * d, cs, {rot: now * 5 + k, scale: 1.1, a: surge ** .7}); }   // it bursts: new viruses everywhere
  },
  /* Black ICE: the hunter feels about; arming it stretches and its light races; killing, it lashes out. */
  hunter(g, v) {
    const {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost} = v, P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 0, lost = s.end ? clamp(sinceLost / .16) : 0, jolt = clamp(1 - sinceArmed / .4), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), beat = still ? .6 : .5 + .5 * Math.sin(now * (arming ? 15 : 1.8) + i), hot = clamp(.72 + .18 * beat + .3 * jolt + lost), wx = still ? 0 : .02 * cs * Math.sin(now * 1.1 + i), wy = still ? 0 : .02 * cs * Math.cos(now * .9 + i);
      add(() => glow(g, x, y, cs * (.55 + .5 * lost), [40, 190, 150], (.05 + .28 * power * beat + .4 * lost) * hot));
      for (let c = 0; c < ARMS; c++) { const a = c * TAU / ARMS, w = still ? 0 : .16 * Math.sin(now * (arming ? 10 : 1.2) + c * 2.3 + i), feel = still ? 1 : 1 + .1 * Math.sin(now * 1.5 + c * 1.7 + i); put(g, P.arm[c], x + wx + Math.cos(a) * HOLD * cs, y + wy + Math.sin(a) * HOLD * cs, cs, {rot: w, scale: .96 * feel + .1 * jolt + .2 * power * beat + .7 * lost}); }
      const sc = 1 + .03 * Math.sin((still ? 0 : now) * 2 + i) + .06 * power * beat + .12 * lost; put(g, P.hunt, x + wx, y + wy, cs, {scale: sc}); put(g, P.lobes, x + wx, y + wy, cs, {scale: sc * (1 + .06 * beat), a: hot, rot: still ? 0 : .3 * Math.sin(now * .4 + i)}); add(() => glow(g, x + wx, y + wy, cs * (.24 + .3 * lost), MINT, (.3 + .3 * power * beat + .5 * lost) * hot));
    });
  },
  /* Locked ICE: two halves close over the cell; held, they are forced apart; they fly open. */
  capsule(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic, half = (x, y, d, o) => { put(g, P.cap[0], x + d, y + d, cs, o); put(g, P.cap[1], x - d, y - d, cs, {...o, rot: -(o.rot || 0)}); };
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i);
      if (s.grid.cells[i].lock) { const u = still ? 1 : clamp((now - t.lockAt) / .35), k = u * u * (3 - 2 * u), j = held && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * held : 0; half(x + j, y, cs * (.26 * (1 - k) + .035 * held), {a: k}); if (held > 0) put(g, P.slit, x + j, y, cs, {a: sstep(0, .75, held), add: true}); }
      else if (!still && now - t.brokeAt < .55) { const u = (now - t.brokeAt) / .55, k = 1 - (1 - u) ** 2; half(x, y, cs * .5 * k, {a: (1 - u) ** 1.1, rot: .7 * k, scale: 1 - .12 * u}); put(g, P.slit, x, y, cs, {a: (1 - u) ** 3, add: true}); }
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const c = s.breakers ? [200, 184, 255] : [235, 235, 235]; for (let k = 0; k < 24; k++) { const f = clamp(held * 24 - k), a = -Math.PI / 2 + (k + .5) * TAU / 24; glow(g, x + Math.cos(a) * cs * .7, y + Math.sin(a) * cs * .7, cs * (.08 + .05 * f), c, .22 + .78 * f); } g.restore(); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 10, x = cx - w / 2, y = 32 - .37 * U, P = this.pic; put(g, this.fitted.gauge, cx, 32, U);
    const len = Math.max(10, w * left / T.clockMax), k = low && !still ? .7 + .3 * Math.sin(now * 9) : 1, bar = low ? ['#4a3a00', '#e8c020', '#fff2a8'] : ['#241058', '#7a56e0', '#d8c6ff'];   // sulphur yellow when low: crimson is the line's, mint is black ICE's
    g.save(); const f = g.createLinearGradient(0, y - 4.5, 0, y + 4.5); f.addColorStop(0, bar[1]); f.addColorStop(.28, bar[2]); f.addColorStop(.5, bar[1]); f.addColorStop(1, bar[0]); g.globalAlpha = k; g.fillStyle = f; g.beginPath(); g.roundRect(x, y - 4, len, 8, 4); g.fill(); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x + len - 4, y, 12, low ? [255, 214, 70] : LILAC, .7 * k); g.restore();
    const say = (t, x, y, size, c, halo = '#000', wt = 600) => { g.save(); g.font = `${wt} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 16, low ? '#ffe27a' : '#e6dcff', low ? '#a08000' : '#6a40e0'); say('GRID ' + s.grid.number, cx, ty, 13, '#cdbff0'); for (let i = 0; i < T.breakersMax; i++) put(g, P.icon, W - 6 - 1.12 * U + (i - 1) * 18, ty, 27, {a: i < s.breakers ? 1 : .2});
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000', 700); say(t, cx, y, size, c, '#000', 700); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 15, '#a8ffdc'); tell('Tap to try this grid again', my + 21, 12, '#e6dcff'); } else if (s.mode === 'card') tell(words, my, 15, '#ffd2c6'); else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#a8ffdc');
  },

  landed() {},
  joined(l, {x0, y0, cs, lit}) { if (lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b)) spray(x0 + l.x * cs, y0 + l.y * cs, 6, {speed: 75, col: LIVE, life: .35, size: .9, fall: 0}); },
  crept(i, {X, Y, cs}) { spray(X(i), Y(i), 6, {speed: 60, col: [206, 196, 255], life: .4, fall: 0}); },
  broke(i, {X, Y, cs}) { spray(X(i), Y(i), 20, {speed: 180, col: [214, 206, 255], life: .5, fall: 200}); },
  cracked({x0, y0, n, cs, s}) { spray(x0 + (n + .36) * cs, y0 + (s.grid.r1 + .5) * cs, 26, {speed: 220, col: LIVE, life: .8, fall: 0}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: MINT, life: .8, size: 1.3, fall: 40}); }); },
};
