/* Plague's parts, as height maps for the kit (scenes/kit.js, makeMap): see-through violet cells with a nucleus, the hollow vein in each
   (vein.js), viruses, a hard capsule in two halves, a black hunter cell with a mint light, a syringe, a nucleus full of pores. Each fills
   in one point (x, y) of a part, lengths in cells; an edge is smoothed over one point of the map, so a part is made for one RES. Then the
   pictures made from them, a few a step (PARTS). Light surfaces turn milky fast here, so the room's own light is very low. */
import {TAU, bell, clamp, col, coverAt, frac, hash, lamplight, lampOn, lerp, makeMap, noise, paint, quarters, sdBox, shade, shadowOf, smin, sstep, stencil, swell, wireAt} from '../kit.js';
import {brushPictures, clockFluid} from '../brush.js';
import {frostPictures} from '../frost.js';
import {shardPictures} from '../shard.js';
import {shard} from './shard.js';
import {VEIN, veinAt} from './vein.js';

export const RES = 200;   // points a cell the parts are made at
const LOW = 116;          // the same for soft light
const TORN_RES = 150;     // and for a vein seen only as it breaks up
export const LIVE = [255, 24, 46], PALE = [255, 206, 190], LILAC = [150, 120, 255], MINT = [150, 255, 214];   // as bytes
export const FONT = 'ui-monospace,"SF Mono","Roboto Mono","DejaVu Sans Mono",monospace';
export const TORN = [.3, .62, 1];         // how far a vein is broken in each of its pictures on the way to beads
export const ARMS = 8, SHOULDER = .1;     // the hunter's arms, and how far from its middle they start
export const BARREL = .15;                // half as wide as the syringe's barrel
const LIVE_LIGHT = [1.6, .1, .16];        // the live line's light on what lies round it
const WALL = [226, 150, 255];             // the glow of a vein's wall

/* Under a microscope: a cold round lamp above, a violet one from the right, a little rose from below. */
export function env(rx, ry, ro, out) {
  const w = .12 + ro * .55, k = 1 - .55 * ro, base = .022 + .075 * clamp(.4 - ry * .6);
  const A = 1.8 * k * bell(Math.hypot(rx + .34, ry + .56) / (w * 1.35)), B = .6 * k * bell((rx - .8 + ry * .2) / w), C = .4 * k * bell((ry - .75) / (w * 1.3));
  out[0] = base * .9 + A * .86 + B * .62 + C * .75; out[1] = base * .72 + A * .88 + B * .4 + C * .28; out[2] = base * 1.5 + A * 1.15 + B * 1.15 + C * .6;
}

/* ---- materials ---- */
const cover = coverAt(RES);
const glass = (o, l = .04, ro = .12) => col(o, l * .62, l * .42, l * 1.25, .6, ro);
/* The height of a round rod or ball of radius r, d from its middle. */
const round = (r, d) => Math.sqrt(Math.max(0, r * r - d * d));

/* ---- the vein ---- */
function veinOf(kind, res, broken = 0) {
  return (x, y, o) => {
    const e = veinAt(kind, x, y, broken);
    if (!cover(o, e, res)) return;
    const k = clamp(-e / VEIN), n = noise(x * 17 + 9, y * 17 + 9, 4), wall = sstep(.75, .12, k), l = .022 + .2 * wall * wall + .03 * n;   // a pale wall, a darker hollow
    o.h = .1 + swell(e, .095, .1) + .006 * n;
    col(o, l * 1.2, l * .62, l * 1.2, .2, .13); lampOn(o, WALL, .03 + .32 * wall ** 3);
    if (broken < .5) o.a = Math.min(o.a, .62 + .38 * wall);
    if (broken > 0) { o.r = lerp(o.r, .5, broken); o.g *= 1 - .8 * broken; o.b *= 1 - .7 * broken; lampOn(o, LIVE, .4 * broken); }
  };
}
/* The same vein full of infection: a hot pale core in crimson. */
const infected = kind => (x, y) => {
  const e = veinAt(kind, x, y), l = clamp(clamp(-e / VEIN) * (.86 + .3 * noise(x * 21 + 5, y * 21 + 5, 6)));
  return [lerp(150, 255, sstep(0, .3, l)), 214 * sstep(.42, 1, l) + 14 * l, lerp(18, 36, l) + 158 * sstep(.45, 1, l), .5 - e * RES];
};
/* Where two veins meet: a swollen ring, drawn for a line that runs left to right. */
function ring(x, y, o) {
  const e = Math.hypot(x * 1.5, y) - .132, seam = bell(Math.abs(x) / .014), l = .2 - .12 * seam;
  if (!cover(o, e)) return;
  o.h = .16 + swell(e, .08, .09) - .02 * seam;
  col(o, l * 1.15, l * .7, l * 1.25, .15, .15); lampOn(o, WALL, .06 + .14 * sstep(-.03, 0, e));
}
const ringLit = (x, y) => { const k = clamp(1 - (Math.hypot(x * 1.5, y) / .136) ** 2); return [255, 20 + 210 * k * k, 44 + 160 * k * k, sstep(0, .2, k)]; };

/* ---- viruses ---- */
/* A ball of radius R seen from above, with club-shaped spikes that stand L off it: spikes are directions [x, y, z], stem and knob how
   thick a club's two parts are. skin(o, what, r, x, y) colours a point: what is 0 on the ball, to .5 along a stem, 1 on a knob; r is its
   distance from the middle in balls. ball false: only the clubs. */
export function virus(spikes, {R, L, stem, knob, res, ball = true}, skin) {
  const at = z => (1 - z) * R * .94 + z * (R + L);
  return (x, y, o) => {
    const r = Math.hypot(x, y);
    let top = -9, what = 0, seen = 0;
    if (r < R && ball) { top = round(R, r) + .05 * R * noise(x / R * 6 + 9, y / R * 6 + 9, 41); seen = 1; }
    for (const [a, b, z] of spikes) {
      const bx = a * at(0), by = b * at(0), hx = a * at(1), hy = b * at(1), dx = hx - bx, dy = hy - by;
      const f = clamp(((x - bx) * dx + (y - by) * dy) / (dx * dx + dy * dy + 1e-9)), side = Math.hypot(x - bx - dx * f, y - by - dy * f), tip = Math.hypot(x - hx, y - hy), w = stem * (1.5 - .7 * f);
      if (side < w) { const h = z * at(f) + round(w, side); if (h > top) { top = h; what = .5 * f; seen = Math.max(seen, (w - side) * res); } }
      if (tip < knob) { const h = z * at(1) + round(knob, tip); if (h > top) { top = h; what = 1; seen = Math.max(seen, (knob - tip) * res); } }
    }
    o.a = clamp(seen);
    if (o.a <= 0) return;
    o.h = top; o.pd = r;
    skin(o, what, r / R, x, y);
  };
}
const CLUBS = [
  ...Array.from({length: 9}, (_, k) => [Math.cos(k * TAU / 9), Math.sin(k * TAU / 9), 0]),
  ...Array.from({length: 4}, (_, k) => [Math.cos(k * TAU / 4 + .3) * .5, Math.sin(k * TAU / 4 + .3) * .5, .86]),
];
const MITE_RES = 300;   // small, so it is made finer
const mite = virus(CLUBS, {R: .088, L: .052, stem: .014, knob: .023, res: MITE_RES}, (o, what, r) => {
  const k = what > .9 ? 1 : 0;
  col(o, .6, .05 + .1 * k, .07 + .08 * k, .2, .22); lampOn(o, k ? [255, 84, 74] : LIVE, k ? .42 : .3 + .7 * clamp(1 - r) ** 1.3);
});
/* An icebreaker held: a pale virus of the player's own. */
const breaker = virus(CLUBS, {R: .15, L: .09, stem: .024, knob: .042, res: RES}, (o, what, r) => { col(o, .5, .42, .8, .2, .2); lampOn(o, [190, 160, 255], .3 + (what > .9 ? .3 : 0) + .3 * clamp(1 - r)); });

/* ---- the cell: a double membrane, clear plasma with small bodies in it, and a nucleus to one side of the vein. Two of them, v 0 and 1 ---- */
const CELLS = [0, 1];
const CORE = [[.27, -.265], [-.265, .27]];
const cellAt = (x, y, v) => sdBox(x, y, .477, .477, .34) + .009 * Math.cos(Math.atan2(y, x) * (v ? 5 : 3) + 1 + 2 * v) * sstep(.25, .45, Math.hypot(x, y));
const BODIES = CELLS.map(v => Array.from({length: 15}, (_, k) => {
  const a = k * 2.4 + v, r = .16 + .27 * Math.sqrt(hash(k, v, 61)), turned = hash(k, v, 62) * Math.PI;
  return {x: Math.cos(a) * r, y: Math.sin(a) * r, c: Math.cos(turned), s: Math.sin(turned), r: .02 + .022 * hash(k, v, 63), long: hash(k, v, 64) < .5};
}).filter(b => Math.hypot(b.x - CORE[v][0], b.y - CORE[v][1]) > .17 && Math.max(Math.abs(b.x), Math.abs(b.y)) < .39));
function cellOf(v, res = RES) {
  const [cx, cy] = CORE[v];
  return (x, y, o) => {
    const e = cellAt(x, y, v);
    if (!cover(o, e, res)) return;
    const n = noise(x * 4 + 9 + v * 5, y * 4 + 9, 3), f = noise(x * 24 + 9, y * 24 + 9, 8), wall = bell((e + .032) / .024), l = .014 + .014 * n + .008 * f + .07 * wall;
    const out = clamp((x * .6 + y * .8) / .45) * sstep(-.24, -.05, e);   // light that went in at the top left leaves at the bottom right
    o.h = swell(e, .12, .12) + .022 * wall - .012 * bell((e + .075) / .022);
    col(o, l, l * .5, l * 1.9, .2, .14); lampOn(o, [112, 58, 255], .012 + .045 * n + .15 * out + .1 * wall);
    const ce = Math.hypot(x - cx, y - cy) - .112 - .007 * Math.cos(Math.atan2(y - cy, x - cx) * 3 + v);
    if (ce < .02) nucleus(o, x, y, ce); else for (const b of BODIES[v]) body(o, x, y, b);
  };
  function nucleus(o, x, y, e) {
    const t = noise(x * 34, y * 34, 9), rim = bell(e / .016), k = sstep(.02, -.01, e), dot = sstep(.045, .03, Math.hypot(x - cx + .025, y - cy - .02)), c = .035 + .04 * t + .08 * rim + .1 * dot;
    o.h += .055 * Math.sqrt(clamp(-e / .1)) + .012 * rim;
    col(o, lerp(o.r, c * 1.6, k), lerp(o.g, c * .5, k), lerp(o.b, c * 1.7, k), .2, .24); lampOn(o, [200, 64, 220], .035 + .08 * rim + .09 * dot + .05 * t);
  }
  function body(o, x, y, b) {
    const u = (x - b.x) * b.c + (y - b.y) * b.s, w = (y - b.y) * b.c - (x - b.x) * b.s, d = Math.hypot(b.long ? u / 2 : u, w) - b.r, q = clamp(-d / b.r);
    if (d > 0) return;
    o.h += .03 * Math.sqrt(q);
    lampOn(o, b.long ? [170, 74, 220] : [110, 90, 255], .06 + .1 * (1 - q) + (b.long ? .05 * Math.cos(u * 190) : 0));
  }
}
/* What an infected cell shows: its nucleus alight and small buds on its wall. */
const sickOf = v => (x, y) => {
  const BUDS = 13, e = cellAt(x, y, v);
  if (e > .02) return [0, 0, 0, 0];
  const a = Math.atan2(y, x) / TAU * BUDS + .3 * v, core = Math.hypot(x - CORE[v][0], y - CORE[v][1]), wall = bell((e + .032) / .026);
  const b = Math.hypot((frac(a) - .5) * TAU / BUDS * Math.hypot(x, y), e + .045) / (.022 + .018 * hash(Math.floor(a), v, 66)), bud = b < 1 ? 1 - b * b : 0;
  const k = clamp(.8 * sstep(.12, .02, core) * (.6 + .5 * noise(x * 30, y * 30, 9)) + .9 * bud + .4 * wall + .5 * bell((core - .112) / .02));
  return [255, lerp(16, 120, bud), lerp(38, 100, bud), k * .8 * sstep(.012, -.004, e)];
};
/* The dark red laid over an infected cell first: added red light alone turns pink on violet. */
const duskOf = v => (x, y) => [40, 0, 10, .72 * sstep(0, -.05, cellAt(x, y, v))];
/* What the cells lie in. */
function medium(x, y, o) { const n = noise(x * 5 + 20, y * 5 + 20, 5); o.h = -.1 + .03 * n; glass(o, .02 + .016 * n, .16); lampOn(o, [70, 40, 170], .03 * n); }

/* ---- locked ICE: a hard capsule in two halves, a milky lid pushed over a clear cup along the diagonal ---- */
const capsuleAt = (x, y) => sdBox(x, y, .488, .488, .38);
const halfOf = lid => (x, y, o) => {
  const e = capsuleAt(x, y), s = (x + y) * Math.SQRT1_2 * (lid ? 1 : -1) - (lid ? .075 : -.06), a = Math.min(.5 - e * RES, .5 - s * RES);   // s: past its open end
  o.a = clamp(a);
  if (a <= 0) return;
  const rim = sstep(-.15, -.06, e), band = lid ? sstep(-.16, -.12, s) : 0, l = .34 + .26 * rim;
  const shine = bell((Math.hypot(x - .02, y - .02) - .335) / .03) * sstep(.1, .8, -(x * .6 + y * .8) / (Math.hypot(x, y) + .01));
  o.h = .26 + swell(e, .2, .17) + (lid ? .012 + .02 * band * sstep(0, -.025, s) : 0);
  col(o, l * .9, l * .96, l * 1.22, .3, .1); lampOn(o, [190, 200, 255], .1 * rim + .5 * shine);
  o.a *= clamp((lid ? .25 : .08) + .8 * Math.max(rim, .2 * band) + .6 * shine);
};
/* The light that breaks through between them. */
const slit = (x, y) => { const s = (x + y) * Math.SQRT1_2; return [236, 240, 255, sstep(-.01, -.06, capsuleAt(x, y)) * (.95 * bell(s / .018) + .35 * bell(s / .07))]; };

/* ---- black ICE: a hunter cell. A wet black body, arms that reach, and a cold light in its three-lobed nucleus ---- */
const LOBES = [[-.062, .03], [.012, -.066], [.07, .034]];
const hunterAt = (x, y) => { const a = Math.atan2(y, x); return Math.hypot(x, y) - .192 - .018 * Math.cos(a * 5 + .7) - .01 * Math.cos(a * 9 + 2); };
const lobesAt = (x, y) => LOBES.reduce((e, [a, b]) => smin(e, Math.hypot(x - a, y - b) - .05, .045), 9);
/* Arm j: its root in the middle, reaching out, with a soft foot at its end. */
function armOf(j) {
  const c = Math.cos(j * TAU / ARMS), s = Math.sin(j * TAU / ARMS), long = .3 + .05 * (j % 2);
  return (x, y, o) => {
    const u = x * c + y * s, v = y * c - x * s, t = clamp(u / long), off = Math.abs(v - (j % 3 ? 1 : -1) * .045 * Math.sin(t * 4.2 + j)), w = .058 * (1 - t) ** .9 + .016 + .014 * bell((t - .93) / .09);
    const e = Math.max(off - w, Math.hypot(u - long, off) < w ? -1 : u - long, -u - .03);
    if (!cover(o, e)) return;
    o.h = .1 + .05 * Math.sin(t * 2.6) + round(w, off);
    col(o, .004, .007, .007, .45, .13); lampOn(o, MINT, .05 * clamp(off / w) ** 4 + .5 * bell((t - .97) / .08));
  };
}
function hunter(x, y, o) {
  const e = hunterAt(x, y), n = noise(x * 21 + 9, y * 21 + 9, 17);
  if (!cover(o, e)) return;
  o.h = .17 + swell(e, .15, .15) + .02 * n + .025 * sstep(.02, -.03, lobesAt(x, y));
  col(o, .004 + .004 * n, .006 + .006 * n, .007 + .006 * n, .45, .13); lampOn(o, MINT, .07 * sstep(-.03, 0, e) ** 2);
}
const lobes = (x, y) => {
  const e = lobesAt(x, y), l = clamp(clamp(-e / .045) * (.75 + .5 * noise(x * 40 + 9, y * 40 + 9, 18)));
  return [lerp(60, 244, l), lerp(214, 255, l), lerp(168, 246, l), clamp(.96 * sstep(.004, -.012, e) + .38 * Math.exp(-Math.max(0, e) / .03) * sstep(.01, -.05, hunterAt(x, y)))];
};
/* The emptied cell it sits in. */
function pit(x, y, o) {
  const e = cellAt(x, y, 0), r = Math.hypot(x, y), n = noise(x * 9 + 7, y * 9 + 7, 14);
  if (!cover(o, e)) return;
  o.h = swell(e, .08, .1) - .13 * sstep(.45, .2, r + .03 * Math.cos(Math.atan2(y, x) * 7) + .05 * n);
  col(o, .008, .014, .018, .3, .2); lampOn(o, [70, 170, 150], .004 + .012 * n + .02 * sstep(.36, .16, r) + .06 * bell((e + .03) / .022));
}

/* ---- the entry point: a syringe lying down, its needle in the first cell ---- */
function syringe(x, y, o) {
  const ay = Math.abs(y), flange = sdBox(x + .215, y, .026, .25, .02), nose = sdBox(x - .19, y, .035, BARREL + .012, .02);
  const hub = Math.max(ay - lerp(.075, .036, clamp((x - .22) / .1)), .215 - x, x - .32), needle = Math.max(ay - .019, .3 - x, x - .5 + ay * 2);
  if (!cover(o, Math.min(flange, nose, hub, needle))) return;
  if (needle <= hub && needle <= nose) { o.h = .2 + round(.019, y); col(o, .62, .62, .74, 1, .16); }
  else if (hub < nose && hub < flange) { o.h = .13 + .8 * round(.08, y); col(o, .34, .3, .46, 1, .18); }
  else { o.h = .15 + swell(Math.min(flange, nose), .022, .03) + .35 * round(.26, y); col(o, .2, .17, .3, 1, .16); }
}
const barrel = (x, y) => {   // clear glass: only its edges, two reflections and the marks of a scale
  const u = y / BARREL, shine = bell((u + .5) / .13) + .4 * bell((u - .62) / .1), mark = u > .05 && u < .5 ? .5 * bell((frac((x + .2) / .062) - .5) / .1) : 0;
  if (Math.abs(u) > 1 || Math.abs(x + .01) > .19) return [0, 0, 0, 0];
  return [lerp(150, 250, shine), lerp(130, 240, shine), 255, clamp(.45 * sstep(.72, 1, Math.abs(u)) + .75 * shine + mark)];
};
function plunger(x, y, o) {
  const ay = Math.abs(y), head = sdBox(x - .2, y, .035, BARREL - .012, .015), rod = sdBox(x + .02, y, .2, .036, .01), thumb = sdBox(x + .235, y, .028, .15, .025);
  if (!cover(o, Math.min(head, rod, thumb))) return;
  if (head < 0) { o.h = .1 + .5 * round(BARREL, y) - (Math.abs(x - .2) < .007 ? .012 : 0); col(o, .02, .016, .03, .2, .3); }
  else if (rod < thumb) { o.h = .1 + .05 * clamp(1 - ay / .036); col(o, .24, .2, .36, 1, .2); }
  else { o.h = .16 + swell(thumb, .028, .05); col(o, .3, .26, .42, 1, .18); }
}
/* The infection in it, seen across: hot in the middle. */
const serum = (x, y) => { const k = Math.abs(y) * 2, l = sstep(.95, .05, k); return [lerp(122, 255, sstep(1, .45, k)), 32 * l + 160 * l ** 3, lerp(20, 56, l) + 118 * l ** 3, 1]; };
function mount(x, y, o) {
  const e = sdBox(x, y, .29, .33, .12);
  if (!cover(o, e)) return;
  o.h = .1 + swell(e, .05, .06); glass(o, .16, .14);
  if (e < -.05) { o.h = .16 - .1 * clamp((-e - .05) / .05); glass(o, .016, .14); }
}

/* ---- the core: a nucleus, its shell full of pores and open in front, its thread wound up inside ---- */
const SHELL = .325;
const PORES = Array.from({length: 64}, (_, k) => { const z = 1 - (k + .5) / 64 * 1.42, a = k * 2.39996 + .5 * hash(k, 1, 71), r = Math.sqrt(Math.max(0, 1 - z * z)); return [Math.cos(a) * r, Math.sin(a) * r]; });
const mouth = (x, y) => Math.hypot(x + .02, y + .01) - .196 - .008 * Math.cos(Math.atan2(y, x) * 5);
const thread = (x, y) => .5 + .5 * Math.cos((noise(x * 10 + 3, y * 10 + 40, 33) + .4 * noise(x * 20 + 9, y * 20 + 20, 34)) * 17);
const poreAt = (x, y) => PORES.reduce((d, [a, b]) => Math.min(d, Math.hypot(x / SHELL - a, y / SHELL - b)), 9);
function shell(x, y, o) {
  const r = Math.hypot(x, y), m = mouth(x, y), z = Math.sqrt(Math.max(0, 1 - (r / SHELL) ** 2));
  o.pd = r;
  if (!cover(o, r - SHELL)) return;
  if (m > 0) {
    const d = poreAt(x, y), hole = sstep(.085, .045, d), lip = bell((d - .1) / .028), edge = bell((m - .018) / .016), l = .13 + .09 * lip + .16 * edge - .1 * hole;
    o.h = .06 + .2 * z + .012 * lip - .02 * hole + .02 * edge;
    col(o, l * 1.25, l * .72, l * 1.8, .25, .2); lampOn(o, [170, 90, 255], .05 + .1 * sstep(.8, 1, r / SHELL) + .06 * edge);
    return;
  }
  const f = thread(x, y), dot = Math.hypot(x - .05, y - .045) - .07, l = .05 + .17 * f;
  o.h = .02 + .1 * z + .035 * f ** .7;
  col(o, l * 1.2, l * .55, l * 1.6, .15, .24); lampOn(o, [160, 70, 230], .03 + .06 * f);
  if (dot < 0) { o.h = .15 + swell(dot, .07, .07); col(o, .3, .13, .4, .15, .16); lampOn(o, [200, 100, 255], .08); }
}
/* Its thread alight, and the light that comes out of the pores. */
const threadLit = (x, y) => {
  const m = mouth(x, y), r = Math.hypot(x, y);
  if (m > .01) return r > SHELL ? [0, 0, 0, 0] : [255, 90, 80, .95 * sstep(.085, .03, poreAt(x, y))];
  const f = thread(x, y), dot = sstep(.075, .03, Math.hypot(x - .05, y - .045)), k = Math.max(dot, f * .8 * clamp(1.1 - r * 3));
  return [255, lerp(10, 196, k * k), lerp(28, 170, k * k), sstep(.01, -.01, m) * Math.max(dot, .5 + .5 * f)];
};

/* ---- the case round n x n cells and the gauge at the top, made for the screen in index.js ---- */
/* The sign for a biological danger, as a mask. */
function trefoil(g) {
  const thrice = f => { for (let k = 0; k < 3; k++) { g.save(); g.rotate(k * TAU / 3); f(); g.restore(); } }, disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  thrice(() => disc(0, -.085, .092));
  g.globalCompositeOperation = 'destination-out';
  thrice(() => disc(0, -.108, .069)); thrice(() => g.fillRect(-.013, -.24, .026, .1)); disc(0, 0, .02);
  thrice(() => { g.rotate(TAU / 6); g.fillRect(-.006, -.07, .012, .07); });
  g.globalCompositeOperation = 'source-over'; g.lineWidth = .02; g.strokeStyle = '#fff';
  thrice(() => { g.beginPath(); g.arc(0, .015, .085, Math.PI / 2 - .62, Math.PI / 2 + .62); g.stroke(); });
}
/* A tray of dark glass with a well of culture beside every row, a slot for the words above and a long tube below. */
export function caseOf(n, res) {
  const g = n / 2, slot = Math.min(1.45, g * .6), sign = stencil(.44, .44, trefoil, 500);
  const signAt = (x, y) => { let t = 0; for (let q = 0; q < 16; q++) t += sign(x + (q % 4 - 1.5) * .003, y + ((q >> 2) - 1.5) * .003); return t / 16; };   // its edge smoothed
  return (x, y, o) => {
    const inner = sdBox(x, y, g, g), e = sdBox(x, y, g + .69, g + .5, .3);
    if (inner < -.02) { o.a = 0; return; }
    if (!cover(o, e, res)) return;
    o.h = swell(e, .15, .15) - .03 * sstep(-.1, -.15, e);
    glass(o, .035 + .012 * noise(x * 1.7 + 30, y * 1.7 + 30, 5), .1); lampOn(o, LILAC, .16 * sstep(-.055, 0, e) ** 2 + .05 * bell((e + .125) / .02));
    if (inner < .055) { o.h = .1 + .05 * Math.sin(clamp(inner / .055) * Math.PI); glass(o, .2, .12); lampOn(o, LILAC, .05); }
    else if (y < -g) above(x, y + g + .275, o); else if (y > g) below(sdBox(x, y - g - .275, g - .35, .07, .07), (y - g - .275) / .07, o); else beside(x, y, o);
  };
  function above(x, v, o) {
    const p = sdBox(x, v, slot, .13, .06);
    if (p < .04) { o.h = .13 + swell(p - .04, .04, .04); glass(o, .19, .14); }
    if (p < 0) { o.h = .14 - .05 * clamp(-p / .035); glass(o, .016, .14); }
    const t = n > 4 ? signAt(Math.abs(x) - slot - .42, v) : 0;   // no room for it on the smallest grid
    if (t > 0) { o.h += .022 * t; col(o, lerp(o.r, .5, t), lerp(o.g, .42, t), lerp(o.b, .66, t), .3, .3); lampOn(o, LILAC, .07 * t); }
  }
  function below(p, u, o) {
    if (p < .03) { o.h = .13 + swell(p - .03, .03, .03); glass(o, .16, .14); }
    if (p < 0) { o.h = .1 + .05 * round(1, u); col(o, .05, .025, .09, .4, .1); lampOn(o, [130, 70, 255], .05 + .17 * u * u); }
  }
  function beside(x, y, o) {
    const w = Math.abs(x) - g - .345, row = Math.floor(y + g), v = y - row - .5 + g, d = Math.hypot(w, v) - .232, f = noise(x * 5 + 3, y * 5 + 3, 6), id = 2 * row - n + 1 + (x > 0 ? 40 : 0);
    if (d < .03) { o.h = .12 + .055 * Math.sin(clamp((.03 - d) / .06) * Math.PI); glass(o, .2, .12); lampOn(o, LILAC, .05); }
    if (d >= -.028) return;
    o.h = -.02 + .02 * f; col(o, .05, .024, .09, .3, .09); lampOn(o, [116, 62, 236], .07 + .1 * f * f + .16 * sstep(-.09, -.03, d) * clamp((w * Math.sign(x) * .6 + v * .8) / .2));
    for (let q = 0; q < 7; q++) {   // colonies in the culture
      const a = q * 2.4 + id, R = .16 * Math.sqrt(hash(q, id, 73)), s = .016 + .03 * hash(q, id, 74), c = Math.hypot(w - Math.cos(a) * R, v - Math.sin(a) * R) - s;
      if (c < 0) { o.h = swell(c, s, s); col(o, .26, .15, .4, .15, .3); lampOn(o, [186, 110, 255], .08); }
    }
  }
}
export function gaugeOf(w, h, res) {   // the clock's slot above, three windows below: the seconds, the grid's number, the icebreakers
  const openings = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .2), sdBox(x, y - .2, 1.05, .27, .2), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .2));
  return (x, y, o) => {
    const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .42), s = openings(x, y);
    if (!cover(o, e, res)) return;
    o.h = swell(e, .13, .14); glass(o, .05 + .015 * noise(x * 2, y * 2, 5), .12); lampOn(o, LILAC, .16 * sstep(-.055, 0, e) ** 2);
    if (s < .045) { o.h = .14 + swell(s - .045, .045, .04); glass(o, .2, .13); }
    if (s < 0) { o.h = .15 - .09 * clamp(-s / .05); glass(o, .013, .13); }
  };
}

/* ---- the pictures ---- */
const KINDS = ['I', 'L', 'T'];
const map = (w, h, fn, dirt = 0, res = RES) => makeMap(res, w, h, fn, {dirt});
const plain = (w, h, fn) => paint(RES, w, h, fn);
export const PARTS = [
  brushPictures, shardPictures(shard, env),
  ...CELLS.map(v => function* (pics) { pics[`cell:${v}`] = yield* shade(yield* map(1, 1, cellOf(v)), env); pics[`sick:${v}`] = yield* plain(1, 1, sickOf(v)); pics[`dusk:${v}`] = yield* plain(1, 1, duskOf(v)); }),
  ...KINDS.map(kind => function* (pics) {
    const m = yield* map(1, 1, veinOf(kind, RES), .1);
    yield* quarters(pics, `vein:${kind}`, m, env); pics[`vein:${kind}:shadow`] = yield* shadowOf(m, .75);
  }),
  ...KINDS.map(kind => function* (pics) {
    pics[`hot:${kind}`] = yield* plain(1, 1, infected(kind));
    pics[`spill:${kind}`] = yield* paint(60, 2, 2, (x, y) => {   // a live line's light on the cells round its own
      const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(Math.max(0, veinAt(kind, clamp(x, -.5, .5), clamp(y, -.5, .5))), out);
      return [...LIVE, .4 * Math.exp(-d * d * 22) * sstep(.5, .15, out)];
    });
  }),
  ...KINDS.flatMap(kind => TORN.map((broken, k) => function* (pics) { yield* quarters(pics, `torn:${kind}:${k + 1}`, yield* map(1, 1, veinOf(kind, TORN_RES, broken), 0, TORN_RES), env); })),
  // a live vein's light on its own cell; the cell does not turn with it, so there is one for each quarter turn
  ...CELLS.flatMap(v => KINDS.map(kind => function* (pics) {
    const m = yield* map(1, 1, cellOf(v, LOW), 0, LOW);
    for (let q = 0; q < 4; q++) {
      wireAt(m, q, (x, y) => Math.max(0, veinAt(kind, x, y) + .05));
      yield;
      pics[`lamp:${v}:${kind}:${q}`] = yield* lamplight(m, LIVE_LIGHT, {up: .16, reach: .13, power: 2.6});
    }
  })),
  function* (pics) {
    pics.mite = yield* shade(yield* map(.36, .36, mite, 0, MITE_RES), env, {flat: true});   // flat: they spin, so their light must not
    pics.breaker = yield* shade(yield* map(.6, .6, breaker), env);
    pics.medium = yield* shade(yield* map(1, 1, medium, .2), env); pics.fluid = yield* clockFluid();
  },
  function* (pics) {
    const m = yield* map(.26, .3, ring);
    for (const q of [0, 1]) pics[`ring:${q}`] = yield* shade(m, env, {q});
    pics.ringLit = yield* plain(.26, .3, ringLit);
  },
  function* (pics) { for (const lid of [0, 1]) pics[`capsule:${lid}`] = yield* shade(yield* map(1, 1, halfOf(lid)), env); pics.slit = yield* plain(1, 1, slit); },
  function* (pics) { pics.pit = yield* shade(yield* map(1, 1, pit), env); pics.hunter = yield* shade(yield* map(.56, .56, hunter), env); pics.lobes = yield* plain(.5, .5, lobes); },
  ...Array.from({length: ARMS}, (_, j) => function* (pics) { pics[`arm:${j}`] = yield* shade(yield* map(.8, .8, armOf(j)), env); }),
  function* (pics) {
    const m = yield* map(1.1, .6, syringe, .1);
    pics.syringe = yield* shade(m, env); pics['syringe:shadow'] = yield* shadowOf(m, .8); pics.barrel = yield* plain(.5, .4, barrel); pics.plunger = yield* shade(yield* map(.6, .4, plunger), env);
    pics.serum = yield* plain(.1, 1, serum); pics.barrelBack = yield* plain(.1, 1, () => [10, 4, 18, 1]); pics.mount = yield* shade(yield* map(.62, .72, mount, .1), env);
  },
  function* (pics) {
    const m = yield* map(.72, .72, shell, .2);
    pics.shell = yield* shade(m, env); pics.shellLit = yield* lamplight(m, LIVE_LIGHT, {at: [0, 0], up: .4, reach: .3, power: 1.5}); pics['shell:shadow'] = yield* shadowOf(m, .8);
    pics.threadLit = yield* plain(.72, .72, threadLit);
  },
  frostPictures(RES, [{name: 'capsule:0'}, {name: 'capsule:1'}]),
];
