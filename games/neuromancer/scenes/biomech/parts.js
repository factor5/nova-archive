/* Biomech's parts, as height maps for the kit (scenes/kit.js, makeMap): plates of bone, ribbed or with openings, a spine whose fluid
   shows between the vertebrae, wet muscle under them, shells of old bone, an eye behind claws, a heart, a honeycomb sac. Each fills in
   one point (x, y) of a part, lengths in cells; an edge is smoothed over one point of the map, so a part is made for one RES. Then the
   pictures made from them, a few a step (PARTS). A plate must be much darker than the spine, or its ribs swallow the line. */
import {TAU, bell, clamp, col, coverAt, frac, hash, lamplight, lampOn, lerp, makeMap, noise, paint, quarters, sdBox, sdSeg, shade, smin, soft, sstep, wireD} from '../kit.js';
import {brushPictures} from '../brush.js';

export const RES = 200;    // points a cell the parts are made at
export const BEND = .5;    // a bent line is a full quarter circle
export const LIVE = [178, 226, 26], PALE = [240, 255, 170], MIST = [112, 168, 235], RED = [255, 26, 16];   // as bytes
export const FONT = 'Georgia,"Noto Serif",serif';
export const CLAWS = 8, BASE = .4;   // the claws round an eye, and how far from its middle they grow
export const SHELL = .29;            // a shell's middle, across and down from the tile's
const GOLD = [255, 190, 100];
const LIVE_LIGHT = [.92, 1.25, .1], RED_LIGHT = [1.9, .03, .012], COLD_LIGHT = [.9, 1.1, 1.5];   // light on bone

/* Dusk in fog: a broad cold light above, a violet one on the right, a little warmth from below. Wet things mirror it softly. */
export function env(rx, ry, ro, out) {
  const w = .16 + ro * .6, k = 1 - .55 * ro, base = .1 + .2 * clamp(.4 - ry * .6);
  const A = 1.7 * k * bell((ry + .5 + rx * .3) / w), B = .55 * k * bell((rx - .75 + ry * .2) / w), C = .3 * k * bell((ry - .7) / (w * 1.4));
  out[0] = base * .95 + A * .92 + B * .72 + C; out[1] = base * .95 + A * .98 + B * .6 + C * .7; out[2] = base * 1.15 + A * 1.1 + B * 1.05 + C * .5;
}

/* ---- materials and shapes ---- */
const bone = (o, l = .3, ro = .4) => col(o, l * 1.1, l * .9, l * .66, .12, ro);
const flesh = (o, l = .1, ro = .3) => col(o, l * 1.12, l * .92, l * .98, .2, ro);
const metal = (o, l = .12, ro = .35) => col(o, l, l * 1.02, l * 1.12, 1, ro);
const skin = (o, ro) => col(o, .15, .175, .085, .25, ro);   // clear, over the fluid
const cover = coverAt(RES);
const round = (r, d) => Math.sqrt(Math.max(0, r * r - d * d));   // the height of a tube of radius r, d from its middle
/* A swollen edge: 0 outside, top once w inside, round all the way. */
const swell = (d, w, top) => { const t = clamp(-d / w); return top * Math.sqrt(1 - (1 - t) * (1 - t)); };

/* ---- the line: a spine ---- */
const TUBE = .096, KNOT = .142;
/* Where along a tile's line a point lies: one vertebra to every whole step. */
function stepAt(kind, x, y) {
  if (kind === 'L') return Math.atan2(y + .5, .5 - x) / (Math.PI / 2) * 7;
  return ((kind === 'I' || x < 0 || Math.abs(y) > x ? y : x) + .5) * 9;
}
const fromVertebra = a => Math.abs(frac(a) - .5);
/* The tube, d from its middle, at step a, on a surface at base: pale vertebrae with a clear skin between them. */
function spine(o, d, a, base) {
  if (d > TUBE + .012) return false;
  const t = fromVertebra(a), ring = sstep(.36, .22, t), r = TUBE - .02 + .03 * ring * (1 - .35 * (t / .3) ** 2);
  if (d > r) return false;
  o.h = base + .82 * round(r, d);
  if (ring > .5) { bone(o, .74, .32); if (d < .018) o.h += .008 * (1 - d / .018); } else skin(o, .14);
  return true;
}
/* The ring of bone where the three arms of a T meet, the fluid's skin in its middle. */
function knot(o, x, y) {
  const r = Math.hypot(x, y), h = .05 + .95 * round(KNOT, r);
  if (r > KNOT || h <= o.h) return;
  o.h = h; bone(o, .7, .32);
  if (r < .075) { o.h = h - .03 * sstep(.075, .06, r); skin(o, .12); }
}

/* ---- a plate ---- */
const PORES = {   // its openings: x, y and radius, clear of the line
  I: [[-.29, -.2, .07], [-.27, .07, .046], [-.31, .27, .056], [.28, .21, .074], [.3, -.06, .05], [.26, -.28, .05]],
  L: [[-.2, .2, .1], [-.34, -.02, .046], [.02, .345, .046], [.335, -.335, .056], [-.35, .35, .04]],
  T: [[-.29, -.21, .07], [-.28, .06, .05], [-.31, .28, .056], [.29, .29, .068], [.29, -.29, .062]],
};
const plateEdge = (x, y) => sdBox(x, y, .458, .458, .2) + .006 * Math.cos(Math.atan2(y, x) * 20) * sstep(.36, .46, Math.hypot(x, y));
const onTile = (x, y) => Math.max(Math.abs(x), Math.abs(y)) < .497;
const SEAT = .035;   // how high the spine lies in its groove

function plateOf(kind, ribbed) {
  return (x, y, o) => {
    const d = wireD(kind, x, y, BEND), a = stepAt(kind, x, y), e = plateEdge(x, y), n = noise(x * 5 + 9, y * 5 + 9, 3), tube = onTile(x, y);
    o.pd = d; o.h = -.02;
    cover(o, e);
    if (tube && d < TUBE) o.a = 1;
    if (o.a <= 0) return;
    o.h = swell(e, .1, .1) + .008 * n; bone(o, .125 + .06 * n, .46);
    if (ribbed) ribs(o, kind, x, y, d, a, sstep(-.02, -.075, e), n); else cartilage(o, kind, x, y, d, n);
    o.h += .02 * soft(d - .15, .022);
    if (d < .15) { o.h = lerp(o.h, .012, .9 * clamp((.15 - d) / .035)); flesh(o, .06, .3); }
    if (tube) spine(o, d, a, SEAT);
    if (kind === 'T') knot(o, x, y);
  };
}
/* Ribs that leave the spine and bend with it; rim: 0 at the plate's edge to 1 inside. */
function ribs(o, kind, x, y, d, a, rim, n) {
  if (d <= .13) return;
  const s = kind === 'T' && x > 0 ? Math.hypot(x - .56, Math.abs(y) - .56) * 9.2 : kind === 'L' ? a + (Math.hypot(x - .5, y + .5) - .5) * 1.1 : a + d * d * 9 * (x > 0 ? 1 : -1);
  const rib = .5 + .5 * Math.cos((frac(s) - .5) * TAU), k = sstep(.13, .19, d) * rim;
  o.h += (.05 * rib ** .7 - .036) * k; bone(o, lerp(.14, .035 + .15 * rib, k) + .04 * n, .4); o.b *= 1 + .25 * (1 - rib);
}
/* Cartilage with openings, and mist inside them. */
function cartilage(o, kind, x, y, d, n) {
  let near = 9, size = 1;
  for (const [px, py, r] of PORES[kind]) { const q = Math.hypot((x - px) * 1.06, y - py) - r; if (q < near) { near = q; size = r; } }
  o.h += .006 * noise(x * 16 + 20, y * 16 + 20, 8) + .004 * Math.sin((d + .03 * n) * 95) * sstep(.17, .24, d) + .03 * soft(near - .012, .017);
  if (Math.abs(near) < .03) bone(o, .32, .32);
  if (near < 0) { const q = clamp(-near / size); o.h = .1 - .12 * sstep(0, .35, q); flesh(o, .05, .2); lampOn(o, MIST, .05 + .13 * q); }
}
/* Only the vertebrae of a tile's spine, and a T's ring, to lay over the light; thinner in the middle, so it shines through. */
const vertebraeOf = kind => (x, y, o) => {
  const d = wireD(kind, x, y, BEND), a = stepAt(kind, x, y), t = fromVertebra(a), r = Math.hypot(x, y);
  o.a = 0; o.h = -.02;
  if (onTile(x, y) && spine(o, d, a, SEAT) && t < .29) o.a = sstep(.29, .25, t) * lerp(.3, 1, sstep(.012, .06, d));
  if (kind === 'T' && r < KNOT) { knot(o, x, y); o.a = sstep(.07, .085, r) * sstep(KNOT, .136, r); }
};
/* The mist in the openings, to brighten and fade. */
const poreGlow = kind => (x, y) => {
  let a = 0;
  for (const [px, py, r] of PORES[kind]) { const q = Math.hypot(x - px, y - py) / r; a += .6 * Math.exp(-q * q * 1.8) + .12 * Math.exp(-q * q * .3); }
  return [...MIST, a];
};

/* Under a plate: wet muscle round a dark throat, in a thin metal frame with a bone knuckle at each corner. */
function well(x, y, o) {
  const r = Math.hypot(x, y), an = Math.atan2(y, x) / TAU, wall = Math.max(Math.abs(x), Math.abs(y)) - .474, k = Math.hypot(.5 - Math.abs(x), .5 - Math.abs(y));
  const f = noise(frac(an) * 34 + 3, r * 5, 5), fibre = frac(an * 44 + 1.6 * r + .4 * f) - .5;
  flesh(o, .07 + .06 * f, .28); o.r *= 1.25; o.h = -.13 + .11 * sstep(.12, .46, r) + .018 * Math.sqrt(1 - 4 * fibre * fibre) * sstep(.1, .2, r);
  if (r < .13) { o.h = -.16; flesh(o, .02, .3); lampOn(o, MIST, .22 * (1 - r / .13)); }
  if (wall > 0) { o.h = -.01 + .05 * Math.sqrt(clamp(wall / .02)); metal(o, .1, .4); }
  if (k < .092) { o.h = Math.max(o.h, .02 + 1.05 * round(.092, k)); bone(o, .24, .36); if (k < .034) { o.h -= .026; metal(o, .16, .3); } }
}
/* A strand of muscle between a knuckle and a plate, 1 cell long, stretched to fit; its ends sink into the bone. */
function strand(x, y) {
  const w = .042 + .046 * (Math.abs(x) * 2) ** 3, v = y / w, fibre = .72 + .28 * Math.sin(v * 7 + 3 * noise(x * 4 + 9, 1, 2));
  const l = (.35 + .65 * clamp(.62 - v * .5)) * fibre * Math.sqrt(Math.max(0, 1 - v * v));
  return [168 * l + 26, 122 * l + 14, 118 * l + 20, sstep(1, .84, Math.abs(v)) * sstep(.5, .4, Math.abs(x))];
}
/* Where two spines join: a swollen ring of cartilage, for a line that runs left to right. */
function joint(x, y, o) {
  const e = Math.hypot(Math.max(0, Math.abs(y) - .06), x * 1.35) - .068;
  if (!cover(o, e)) return;
  o.h = .06 + swell(e, .06, .09); bone(o, .52, .3);
  if (Math.abs(x) < .011) { o.h -= .02; flesh(o, .09, .25); }
}

/* ---- locked ICE: four shells of old bone that leave a cross free, so the spine still shows ---- */
/* The lower right one. */
function shell(px, py, o) {
  const x = px + SHELL, y = py + SHELL, e = Math.max(sdBox(x - .295, y - .295, .2, .2, .1), .25 - Math.hypot(x, y));
  if (!cover(o, e)) return;
  const r = Math.hypot(x - .53, y - .53), t = .5 + .5 * Math.cos(r / .075 * TAU), fan = Math.cos(Math.atan2(.53 - y, .53 - x) * 12), l = (.27 + .23 * t) * (1 + .5 * sstep(.36, .16, r));
  o.h = .13 + swell(e, .07, .1) + .012 * t + .01 * fan * sstep(.06, .2, r); col(o, l, l * .93, l * .84, .12, .3);
}
/* The frosted skin under them, thickest along their edges. */
function film(x, y) {
  const n = noise(x * 6 + 30, y * 6 + 30, 7), f = noise(x * 21 + 30, y * 21 + 30, 8), r = Math.hypot(x, y), a = Math.min(Math.abs(x), Math.abs(y));
  const near = Math.max(Math.exp(-Math.max(0, .115 - a) / .03) * sstep(.2, .3, r), Math.exp(-Math.max(0, .29 - r) / .04));
  return [178 + 50 * n, 200 + 40 * n, 228 + 20 * n, sstep(0, -.02, sdBox(x, y, .485, .485, .1)) * (.1 + .4 * n * f + .34 * near)];
}

/* ---- black ICE: a wet red eye behind eight claws ---- */
function den(x, y, o) {
  const r = Math.hypot(x, y), e = plateEdge(x, y), an = Math.atan2(y, x);
  if (!cover(o, e)) return;
  o.h = swell(e, .07, .09) - .015 * Math.max(0, -Math.cos(an * CLAWS * 2)) * sstep(.4, .3, -e); flesh(o, .055, .28);
  if (r < .36) { o.h = .08 - .16 * sstep(.36, .27, r) + .01 * Math.sin(an * 40); flesh(o, .03, .2); }
}
/* A claw, its base at (0, 0), curling to its tip; way: where round the eye it grows. */
function clawAt(way) {
  const c = Math.cos(way), s = Math.sin(way);
  return (x, y, o) => {
    const u = -(x * c + y * s), v = y * c - x * s, t = clamp((u + .03) / .34), off = v - (.884 * u * u - .02 * t), w = .062 * (1 - t) ** .75 + .004;
    if (!cover(o, .9 * Math.max(Math.abs(off) - w, u - .315, -u - .055 + v * v * 4))) return;
    o.h = .1 + .06 * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2) + 1.05 * round(w, off); bone(o, lerp(.13, .3, t), .26);
    if (t < .5 && frac(u / .038) < .25) { o.h -= .008; bone(o, .07, .4); }
  };
}
const EYE = .29;
function eye(x, y) {
  const r = Math.hypot(x, y) / EYE, ball = Math.sqrt(Math.max(0, 1 - r * r)), iris = sstep(.62, .52, r), open = 1 - sstep(.2, .15, r);
  const vein = sstep(.07, .01, Math.abs(noise(x * 17 + 30, y * 17 + 30, 3) - .5)) * sstep(.45, .8, r), f = .55 + .75 * noise(frac(Math.atan2(y, x) / TAU) * 40 + 2, r * 3, 5);
  const l = (.25 + .75 * ball) * clamp(.75 - (x + y) * 1.2);
  return [lerp(118 * l + 60 * vein * l, 255 * f * (1 - .35 * r), iris) * open, lerp(30 * l, 60 * f * soft(r - .24, .13) + 6, iris) * open, lerp(30 * l, 10, iris) * open, sstep(1, .95, r)];
}
/* The light on its wet front, which hardly moves as it looks about. */
function wet(x, y) {
  const r = Math.hypot(x, y) / EYE, rim = sstep(1, .9, r) * sstep(.6, 1, r) * clamp(-x - y + .1);
  return [225, 232, 255, .75 * sstep(1, .3, Math.hypot((x + .075) / .05, (y + .1) / .032)) + .48 * rim];
}

/* ---- the entry point: a heart, with the spine leaving on its right ---- */
const upper = (x, y) => Math.hypot((x + .01) / .92, (y + .055) / 1.04) - .19, lower = (x, y) => Math.hypot(x + .035, (y - .1) * .92) - .155;
/* Its veins, two sizes of them: the distance to the nearest, 0 on it. */
const veins = (x, y) => [Math.abs(noise(x * 6 + 40, y * 6 + 40, 9) - .5), Math.abs(noise(x * 10 + 60, y * 8 + 60, 12) - .5)];
function heart(x, y, o) {
  let e = smin(upper(x, y), lower(x, y), .12);
  for (const [ax, ay, bx, by, r, k] of [[-.08, -.18, -.14, -.36, .058, .06], [.05, -.2, .09, -.38, .05, .05], [-.06, .2, -.1, .38, .045, .07], [.1, 0, .32, 0, .072, .07]]) e = smin(e, sdSeg(x, y, ax, ay, bx, by) - r, k);
  o.pd = Math.hypot(x, y);
  if (!cover(o, e)) return;
  const n = noise(x * 7 + 20, y * 7 + 20, 4), [v, w] = veins(x, y), vein = Math.max(sstep(.05, .015, v), .7 * sstep(.05, .015, w));
  o.h = swell(e, .17, .24) + .01 * n + .014 * vein; col(o, lerp(.24 + .06 * n, .3, vein * .6), lerp(.15, .32, vein * .6), lerp(.15, .1, vein * .6), .16, .22);
  if (Math.abs(y) > .23 && frac(y / .042) < .6) { o.h += .016; bone(o, .34, .34); }   // rings round its vessels
  if (x > .17 && Math.abs(y) < .1) spine(o, Math.abs(y), (x + .02) * 9, .1);
}
/* The fluid in the veins, to brighten with every beat. */
function veinGlow(x, y) {
  const [v, w] = veins(x, y);
  return [205, 240, 70, sstep(.01, -.06, Math.min(upper(x, y), lower(x, y))) * (.8 * soft(v, .025) + .45 * soft(w, .025) + .08)];
}

/* ---- the core: a honeycomb sac in a rim of bone, with the spine arriving on its left ---- */
const SAC_R = .232, HONEY = .088, sacEdge = (x, y) => Math.hypot(x, y * .84) - SAC_R;
/* A honeycomb, s from cell to cell, at a point: {wall: how far to the nearest wall, middle: how far to the cell's middle, id: the cell's own number, 0..1}. */
function comb(x, y, s) {
  let m1 = 9, m2 = 9, id = 0;
  const b = Math.round(y / s * 1.1547), a = Math.round(x / s - b / 2);
  for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) {
    const d = Math.hypot(x - (i + j / 2) * s, y - j * s * .866);
    if (d < m1) { m2 = m1; m1 = d; id = hash(i + 20, j + 20, 6); } else if (d < m2) m2 = d;
  }
  return {wall: (m2 - m1) / 2, middle: m1, id};
}
function sac(x, y, o) {
  const s = sacEdge(x, y), t = Math.cos(Math.atan2(y * .84, x) * 14), e = smin(Math.hypot(x * 1.04, y * .8) - .335 + .012 * t, sdBox(x + .3, y, .08, .1, .03), .05);
  o.pd = Math.hypot(x, y);
  if (!cover(o, e)) return;
  o.h = swell(e, .07, .15) + .022 * t * sstep(.02, .06, s); bone(o, .26 + .1 * t, .36);
  if (s < .012) {
    const {wall, id} = comb(x, y, HONEY);
    o.h = .08 + .2 * Math.sqrt(Math.max(0, 1 - ((s + SAC_R) / (SAC_R + .012)) ** 2)) + .022 * sstep(.017, .004, wall);
    if (wall < .011) bone(o, .3, .24); else { col(o, .12, .14, .05, .3, .1); lampOn(o, LIVE, .03 + .07 * id); }
  }
  if (x < -.24 && Math.abs(y) < .1) spine(o, Math.abs(y), (x + .02) * 9, .1);
}
/* Its cells full of light. */
function cells(x, y) {
  const {wall, middle, id} = comb(x, y, HONEY), k = soft(middle, .04), l = .55 + .45 * id;
  return [lerp(140, 250, k * l), lerp(190, 255, k * l), lerp(8, 160, k * l), sstep(0, -.03, sacEdge(x, y)) * sstep(.006, .02, wall) * l];
}

/* ---- the case round the grid, and the gauge above it ---- */
/* Cartilage grown over a metal frame: ribs above and below, bundles of segmented tubes down the sides, a knuckle in each corner. */
export function caseOf(n, res) {
  const g = n / 2, tag = Math.min(1.5, g * .62);
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), inner = sdBox(x, y, g, g), e = sdBox(x, y, g + .68, g + .49, .3) + .012 * Math.cos((ay > g ? x : y) * TAU * 4), k = noise(x * 2.4 + 30, y * 2.4 + 30, 5);
    if (inner < -.02) { o.a = 0; return; }
    if (!cover(o, e, res)) return;
    o.h = swell(e, .14, .15); flesh(o, .1 + .05 * k, .36);
    if (inner < .05) { o.h = .08 + .045 * clamp(inner / .03); metal(o, .13, .34); return; }
    if (inner < .068) { o.h -= .05; return; }
    const kx = ax - g - .36, ky = ay - g - .2, kr = Math.hypot(kx, ky);
    if (kr < .235) {   // a knuckle, grown in a spiral
      const groove = frac(kr / .062 + Math.atan2(ky, kx) / TAU) < .24;
      o.h = .13 + .55 * round(.235, kr) - (groove ? .022 : 0); bone(o, groove ? .14 : .3, .36);
    } else if (ay > g) ribbing(ay - g - .27); else tubes(ax - g);

    function ribbing(v) {
      const l = Math.abs(v) / .2, s = x + Math.sign(y) * v * v * 1.5 * clamp(x * 2, -1, 1), t = frac(s / .125) - .5, rib = round(1, t / .41) * round(1, l);
      if (rib > 0) { o.h = .1 + .085 * rib; bone(o, .13 + .15 * rib + .05 * k, .4); } else { o.h -= .03; flesh(o, .045, .3); }
      if (y > 0) return;
      const p = sdBox(x, v, tag, .135, .13);   // the plate for the words
      if (p < .035) { o.h = .13 + swell(p - .035, .035, .05); bone(o, .27, .34); }
      if (p < 0) { o.h = .17 - .05 * clamp(-p / .03); flesh(o, .045, .2); }
    }
    function tubes(w) {
      o.h = .02; flesh(o, .04, .3);
      for (const [c, r, f, l] of [[.17, .078, 11, .26], [.34, .092, 8, .17], [.52, .085, 10, .22]]) {
        const u = w - c - .022 * Math.sin(y * 2.1 + c * 20 + (x > 0 ? 2 : 0)), t = frac(y * f + c * 7) - .5, q = r * (.84 + .16 * Math.sqrt(1 - 4 * t * t));
        if (Math.abs(u) < q) { o.h = .03 + 1.15 * round(q, u); bone(o, Math.abs(t) < .36 ? l + .06 * k : l * .4, .36); }
      }
      const f = Math.abs(y - Math.round(y));
      if (f < .055 && w < .63) {   // a clasp round them, with a small gold lamp
        o.h = .13 + swell(f - .055, .025, .035); metal(o, .15, .34);
        if (Math.hypot(w - .34, f) < .03) { o.h += .012; col(o, .3, .2, .1, 0, .2); lampOn(o, GOLD, .6); }
      }
    }
  };
}
/* The gauge, w x h units: ribbed bone with a long opening for the fluid and three for the words. */
export function gaugeOf(w, h, res) {
  const openings = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .12, .12), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .26), sdBox(x, y - .2, 1.05, .27, .26), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .26));
  return (x, y, o) => {
    const e = sdBox(x, y, w / 2 - .03, h / 2 - .03, .42) + .015 * Math.cos(x * 16), s = openings(x, y), t = Math.cos(x * 25 + 3 * (y - .2) * Math.sign(x));
    if (!cover(o, e, res)) return;
    o.h = swell(e, .16, .16) + .022 * t * sstep(.05, .14, s); bone(o, .16 + .05 * t, .4);
    if (s < .06) { o.h = .15 + swell(s - .06, .05, .045); bone(o, .27, .34); }
    if (s < 0) { o.h = .16 - .1 * clamp(-s / .05); flesh(o, .03, .16); }
  };
}
/* The lamp of an icebreaker held: a drop of cold fluid. */
function pick(x, y, o) {
  const e = y > .06 ? Math.hypot(x, y - .06) - .11 : Math.abs(x) - .11 * clamp((y + .19) / .3) ** 1.3;
  if (!cover(o, Math.max(e, -y - .2))) return;
  o.h = swell(e, .09, .12); col(o, .3, .5, .72, .2, .12); lampOn(o, MIST, .3);
}

/* ---- a growth that hangs in the fog behind (hall.js): a ribbed cap over a glowing honeycomb, and a bead of its tendrils ---- */
function cap(x, y, o) {
  const top = y + .16, dome = Math.hypot(x / .47, Math.min(0, top - .16) / .36) - 1, skirt = .012 * Math.cos(x * 60) + .05 * Math.cos(x * 3.2);
  if (!cover(o, Math.max(dome * .36, y - .06 - skirt), 70)) return;   // its edge is soft, as it is far away
  const u = clamp(x / .47 / Math.sqrt(Math.max(.05, 1 - Math.min(1, ((top - .16) / .36) ** 2))), -1, 1), rib = Math.cos(Math.asin(u) * 13);
  o.h = .3 * Math.sqrt(Math.max(0, 1 - Math.min(1, (dome + 1) ** 2))) + .014 * rib; bone(o, .2 + .07 * rib, .4); o.b *= 1.5;
}
function capSac(x, y) {
  const e = Math.hypot(x / .27, y / .25) - 1, {wall, middle, id} = comb(x + .02 * Math.sin(y * 9), y, .078), k = soft(middle, .035) * (.45 + .55 * id), dome = clamp(1 - (e + 1) ** 2 * .7);
  return [lerp(66, 226, k) * dome, lerp(74, 238, k) * dome, lerp(30, 96, k) * dome, sstep(0, -.1, e) * lerp(.72, .95, sstep(.012, .004, wall))];
}
function bead(x, y) {
  const l = clamp(.55 - (x * .8 + y * .7)) + .12;
  return [168 * l, 156 * l, 178 * l, sstep(1, .7, Math.hypot(x, y) * 2)];
}

/* ---- the pictures, one or a few a step; a part that turns has one for each quarter turn, so the light always falls from the top left ---- */
const map = (w, h, fn, dirt = .5) => makeMap(RES, w, h, fn, {dirt});

export const PARTS = [
  brushPictures,
  ...['I', 'L', 'T'].flatMap(kind => [
    ...[true, false].map(ribbed => function* (pics) {
      const m = yield* map(1, 1, plateOf(kind, ribbed), .8), name = kind + (ribbed ? ':ribs' : ':pores');
      yield* quarters(pics, `plate:${name}`, m, env);
      pics[`lamp:${name}`] = yield* lamplight(m, LIVE_LIGHT, {up: .13, reach: .085, power: 1.15});
    }),
    function* (pics) { yield* quarters(pics, `vertebrae:${kind}`, yield* map(1, 1, vertebraeOf(kind), .3), env); },
    function* (pics) {
      pics[`pore:${kind}`] = yield* paint(100, 1, 1, poreGlow(kind));
      pics[`spill:${kind}`] = yield* paint(60, 2, 2, (x, y) => {   // a live line's light on the plates round its own
        const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .85, out);
        return [...LIVE, .3 * Math.exp(-d * d * 15) * sstep(.5, .18, out)];
      });
    },
  ]),
  function* (pics) { pics.well = yield* shade(yield* map(1, 1, well), env); pics.strand = yield* paint(160, 1, .2, strand); },
  function* (pics) {
    const m = yield* map(.2, .3, joint, .3);
    for (const q of [0, 1]) pics[`joint:${q}`] = yield* shade(m, env, {q});
    pics.jointLit = yield* lamplight(m, LIVE_LIGHT, {at: [0, 0], up: .3, reach: .1, power: 1.2});
  },
  function* (pics) {
    const m = yield* map(.5, .5, shell, .7);
    yield* quarters(pics, 'shell', m, env);
    pics.shellHot = yield* lamplight(m, COLD_LIGHT, {at: [-.2, -.2], up: .25, reach: .16, power: 1.8});
  },
  function* (pics) { pics.film = yield* paint(RES, 1, 1, film); },
  function* (pics) { const m = yield* map(1, 1, den, .4); pics.den = yield* shade(m, env); pics.denRed = yield* lamplight(m, RED_LIGHT, {at: [0, 0], up: .2, reach: .16, power: 1.05}); },
  ...Array.from({length: CLAWS}, (_, k) => function* (pics) {
    const way = k * TAU / CLAWS, m = yield* map(.8, .8, clawAt(way), .4);
    pics[`claw:${k}`] = yield* shade(m, env);
    pics[`clawRed:${k}`] = yield* lamplight(m, RED_LIGHT, {at: [-BASE * Math.cos(way), -BASE * Math.sin(way)], up: .1, reach: .13, power: .8});
  }),
  function* (pics) { pics.eye = yield* paint(RES, .64, .64, eye); pics.wet = yield* paint(RES, .64, .64, wet); },
  function* (pics) { const m = yield* map(.72, .9, heart); pics.heart = yield* shade(m, env); pics.heartLit = yield* lamplight(m, LIVE_LIGHT, {at: [0, 0], up: .42, reach: .13, power: .55}); pics.veins = yield* paint(RES, .72, .9, veinGlow); },
  function* (pics) { const m = yield* map(.8, .96, sac); pics.sac = yield* shade(m, env); pics.sacLit = yield* lamplight(m, LIVE_LIGHT, {at: [0, 0], up: .5, reach: .24, power: 1.6}); pics.cells = yield* paint(RES, .6, .7, cells); },
  function* (pics) {   // the dark a lifted plate throws, and the dark round one at rest
    pics.shadow = yield* paint(60, 1.7, 1.7, (x, y) => [2, 0, 4, .8 * sstep(.22, -.14, sdBox(x, y, .44, .44, .2))]);
    pics.under = yield* paint(80, 1.2, 1.2, (x, y) => [2, 0, 4, .8 * sstep(.05, -.04, sdBox(x, y, .46, .46, .2))]);
  },
  function* (pics) { pics.cap = yield* shade(yield* makeMap(190, 1.04, .7, cap, {dirt: .5}), env); pics.capSac = yield* paint(190, .8, .7, capSac); pics.bead = yield* paint(60, 1, 1, bead); },
  function* (pics) {
    pics.pick = yield* shade(yield* map(.5, .5, pick, 0), env);
    pics.fluid = yield* paint(64, 4, 1, (x, y) => {   // the clock's light: brightest at its end, 1 unit high for a tube about half as thick
      const d = Math.abs(y) * 2, u = x / 4 + .5;
      return [255, 255, 255, (.3 + .7 * u) * sstep(0, .02, u) * (.22 * sstep(1, .6, d) + .5 * sstep(.68, .42, d) + .45 * sstep(.4, .16, d))];
    });
  },
];
