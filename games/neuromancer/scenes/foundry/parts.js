/* Foundry's parts, as height maps for the kit (scenes/kit.js, makeMap): heavy steel plates with worn yellow paint in one machined case,
   copper bars on ceramic feet, clamps, a generator and a reactor. Each fills in one point (x, y) of a part, lengths in cells; an edge
   is smoothed over one point of the map, so a part is made for one RES. Then the pictures made from them, a few a step (PARTS). */
import {TAU, clamp, lamplight, makeMap, noise, paint, rise, sdBox, sdHex, shade, sstep, stencil, wireD} from '../kit.js';
import {brushPictures} from '../brush.js';

export const RES = 200;    // points a cell the parts are made at
export const BEND = .3;    // how round the corner of a bent line is, in cells
export const ARC = [120, 175, 255], WHITE = [226, 240, 255];   // the live line, as bytes
export const FONT = '"Roboto Condensed","Arial Narrow",sans-serif-condensed,sans-serif';
const ARC_LIGHT = [.42, .72, 1.5];                             // the same as light on steel
const YELLOW = [.60, .315, .022], BLACK = [.012, .013, .015], GREY = [.05, .062, .07], RED_PIPE = [.36, .055, .02];

/* The hall as steel sees it: cold tube lamps above, a little rust-warm floor below. */
export function env(rx, ry, ro, out) {
  const w = .07 + ro * .5, k = 1 - .62 * ro, a = (ry + .46 + rx * .12) / w, b = (ry - .03 + rx * .3) / (w * 1.3), base = .15 + .3 * clamp(.5 - ry * .7);
  const c = base + (a < 3 && a > -3 ? 1.9 * k * Math.exp(-a * a) : 0) + (b < 3 && b > -3 ? .62 * k * Math.exp(-b * b) : 0), f = Math.max(0, ry - .15) * .4;
  out[0] = c * .88 + f; out[1] = c * .97 + f * .55; out[2] = c * 1.1 + f * .2;
}

/* ---- materials ---- */
const col = (o, r, g, b, metal, rough) => { o.r = r; o.g = g; o.b = b; o.m = metal; o.ro = rough; };
const steel = (o, l = .34, ro = .36) => { col(o, l, l * 1.02, l * 1.07, 1, ro); o.p = 0; };
const copper = (o, ro = .25) => col(o, .93, .42, .18, 1, ro);
const coat = (o, c, p = 1, wear = 1) => { [o.pr, o.pg, o.pb] = c; o.p = p; o.w = wear; };
const hazard = (o, t, wear = 1) => coat(o, t - Math.floor(t) < .5 ? YELLOW : BLACK, 1, wear);   // diagonal black and yellow
const frac = v => (v % 1 + 1) % 1;
/* A hexagon bolt on its washer. */
function bolt(o, x, y, cx, cy, r, base, turn = 0) {
  const d = Math.hypot(x - cx, y - cy);
  if (d > r * 1.7) return;
  if (d < r * 1.5) { const h = base + rise(d - r * 1.5, .006, .009); if (h > o.h) { o.h = h; steel(o, .15, .5); } }
  const e = sdHex(x - cx, y - cy, r, turn);
  if (e < 0) { o.h = base + .009 + rise(e, r * .3, r * .62) - (d < r * .35 ? .004 : 0); steel(o, .24, .4); }
}
/* The outline of a plate and of a saw's bed: a square with its corners cut. */
const plateEdge = (x, y) => Math.max(sdBox(x, y, .47, .47, .02), (Math.abs(x) + Math.abs(y) - .805) * .707);
const cover = (o, e, res = RES) => { o.a = .5 - e * res; return o.a > 0; };

/* ---- a plate: painted steel, its line in an insulated trench ---- */
const FEET = {I: [[0, -.25, 0], [0, .25, 0]], L: [[0, -.37, 0], [.37, 0, 1], [.088, -.088, 2]], T: [[0, -.31, 0], [0, .31, 0], [.31, 0, 1]]};
function plate(kind, style, marks) {
  const yellow = style === 'yellow';
  return (x, y, o) => {
    const e = plateEdge(x, y), d = wireD(kind, x, y, BEND);
    o.pd = d;
    if (!cover(o, e)) return;
    o.h = rise(e, .026, .1) + .0011 * noise(x * 7, y * 150, 3); steel(o, .3, .4);
    const rim = e > -.082, seam = Math.abs(e + .082);
    if (yellow) coat(o, YELLOW, 1, rim ? 1.1 : .97);
    else if (rim) coat(o, YELLOW, 1, 1.16);
    else coat(o, [.062, .072, .08], 1, 1.02);
    if (!rim && marks(x, y) > .5) { if (!yellow) coat(o, [.42, .43, .42], .85, 1.05); else if (d > .165) coat(o, BLACK, 1, 1); }
    if (seam < .011) { o.h -= .016 * (1 - sstep(.003, .011, seam)); o.p *= .4; }
    if (kind === 'L' && d > .17) slots(x, y, o);
    if (d < .152 && d > .112) {   // the guard round the trench, bare where hands and tools rub it
      o.h = Math.max(o.h, rise(e, .02, .1) + .013 * Math.min(clamp((.152 - d) / .009), 1)); steel(o, .17, .4);
    }
    if (d <= .117) trench(kind, x, y, o, e, d);
    if (d > .19) {
      for (const [bx, by, t] of [[-.29, -.29, .2], [.29, -.29, .9], [.29, .29, .5], [-.29, .29, 0]]) if (kind !== 'L' || bx > 0 || by < 0) bolt(o, x, y, bx, by, .033, .1, t);
      if (kind === 'L') for (const [bx, by] of [[-.33, -.33], [.33, .33]]) bolt(o, x, y, bx, by, .024, .1, .4);
    }
  };
}
/* Cooling slots in the free quarter of a bend. */
function slots(x, y, o) {
  const u = x + .16, v = y - .16;
  if (Math.abs(u) >= .13 || Math.abs(v) >= .115) return;
  const s = sdBox(u, (frac((v + .115) / .0575) - .5) * .0575, .125, .013, .012);
  if (s < 0) { o.h -= .05 * clamp(-s / .008); col(o, .03, .03, .035, 0, .9); o.p = 0; }
}
function trench(kind, x, y, o, e, d) {
  const deep = clamp((.117 - d) / .012);
  o.h = .113 - .092 * deep; steel(o, .2, .5);
  if (deep >= .9) col(o, .016, .017, .02, 0, .7);
  for (const [fx, fy, way] of FEET[kind]) {   // ceramic feet, ribbed
    let u = x - fx, v = y - fy;
    if (way === 2) [u, v] = [(u + v) * .707, (u - v) * .707];
    else if (way === 1) [u, v] = [v, u];
    const b = sdBox(u, v, .1, .036, .012);
    if (b < 0) { o.h = .021 + rise(b, .012, .05) - .008 * (.5 + .5 * Math.cos(v * 260)) * clamp(-b / .01); col(o, .66, .62, .54, 0, .22); }
  }
  const tip = e > -.062, half = tip ? .072 : .056;   // the copper bar, its ends in brass
  if (d < half) {
    o.h = Math.max(o.h, .03 + .058 * clamp((half - d) / .015)) + .001 * noise(x * 60, y * 60, 8);
    if (tip) col(o, .8, .74, .62, 1, .22); else col(o, .88, .30, .10, 1, .3);
    if (!tip && Math.abs(d - .02) < .0035) o.h -= .006;
  }
  if (kind === 'T') { const c = Math.hypot(x, y); if (c < .1) { o.h = .034 + rise(c - .1, .014, .066); copper(o); } bolt(o, x, y, 0, 0, .042, .1, .3); }
  if (kind === 'I') bolt(o, x, y, 0, 0, .026, .086, .2);
}

/* What is under a plate: the socket with its lifting spindle, rails and spring contacts. */
function socket(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), m = Math.max(ax, ay), r = Math.hypot(x, y), wall = m - .482;
  steel(o, .16, .55); coat(o, [.03, .036, .042], 1, .95); o.h = -.12;
  if (wall > -.02) { o.h = -.12 + .19 * clamp((wall + .02) / .02); steel(o, .1, .5); return; }
  if (Math.min(Math.abs(ax - .27), Math.abs(ay - .27)) < .035) { o.h += .03; steel(o, .22, .45); }
  if ((ax > .34 && ay < .1) || (ay > .34 && ax < .1)) { o.h = -.05; col(o, .8, .38, .17, 1, .35); o.p = 0; }
  if (r < .19) { o.h = -.12 + rise(r - .19, .02, .05); steel(o, .3, .35); }
  if (r < .11) { o.h = -.07 + rise(r - .11, .012, .06); steel(o, .55, .16); }
  if (Math.min(ax, ay) < .014 && r < .1) o.h -= .03;
  for (let k = 0; k < 6; k++) bolt(o, x, y, Math.cos(k * TAU / 6) * .15, Math.sin(k * TAU / 6) * .15, .014, -.07);
}
/* One clamp finger for the bottom right corner: (0, 0) is the corner where four tiles meet, it reaches up and left. */
function finger(x, y, o) {
  const u = -(x + y) * .707, v = (x - y) * .707, wide = .052 - .1 * Math.max(0, u - .12), e = Math.max(Math.abs(v) - wide, u - .235, -u - .02);
  if (!cover(o, e)) return;
  o.h = rise(e, .016, .15); steel(o, .15, .42);
  if (u > .165) coat(o, YELLOW, 1, 1.15);
  if (Math.abs(u - .16) < .006) o.h -= .012;
  if (Math.abs(v) < .012 && u > .05 && u < .14) { o.h -= .03; col(o, .05, .05, .05, 0, .8); }
}
function hub(x, y, o) {
  const e = Math.hypot(x, y) - .088;
  if (!cover(o, e)) return;
  o.h = .12 + rise(e, .016, .05); steel(o, .12, .45); bolt(o, x, y, 0, 0, .047, .17, .26);
}
/* Half of a coupling, the upper one for a line that runs left to right; its lower edge closes on the bar. */
function jaw(x, y, o) {
  const e = sdBox(x, y, .078, .046, .012);
  if (!cover(o, e)) return;
  o.h = .05 + rise(e, .014, .1); steel(o, .15, .4);
  if (y > .02) { copper(o); o.h -= .012; }
  if (Math.abs(Math.abs(x) - .045) < .007 && y < .015) o.h -= .02;
  bolt(o, x, y, 0, -.012, .014, .15);
}

/* ---- ICE ---- */
/* Locked ICE: a striped clamp over the four corners. */
function bracket(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), e = Math.max(sdBox(x, y, .505, .505, .05), -sdBox(x, y, .325, .325, .03), .165 - Math.min(ax, ay));
  if (!cover(o, e)) return;
  o.h = .06 + rise(e, .02, .13); steel(o, .36, .34); hazard(o, (x + y * Math.sign(x * y)) * 4.6 + .2, .9);
  if (e > -.022) o.p *= .15;
  bolt(o, ax, ay, .425, .425, .036, .19, .5);
}
const frost = k => (x, y) => {
  const e = -sdBox(x, y, .49, .49, .05), a = noise(x * 5 + 40, y * 5 + 40, k);
  const ridge = 1 - Math.abs(2 * noise(x * 13 + a * 5 + 40, y * 13 - a * 4 + 40, k + 4) - 1), fine = 1 - Math.abs(2 * noise(x * 31 + a * 6 + 60, y * 31 + 60, k + 9) - 1);
  const cr = .55 * ridge ** 3 + .45 * fine ** 3, ice = 1 - sstep(0, .15 + .2 * a, e - .09 * cr), l = .72 + .28 * cr;
  return [205 * l, 228 * l, 250 * l, sstep(0, .03, e) * Math.min(.9, .1 + .08 * a + ice * (.3 + .5 * cr))];
};
/* Black ICE: a saw in its bed. */
function sawBed(x, y, o) {
  const e = plateEdge(x, y), r = Math.hypot(x, y);
  if (!cover(o, e)) return;
  o.h = rise(e, .026, .11); steel(o, .2, .42); coat(o, [.03, .031, .035], 1, 1.05);
  if (r < .445 && r > .41) { o.h = Math.max(o.h, .125); steel(o, .13, .45); }
  if (r < .41) { o.h = .11 - .15 * clamp((.41 - r) / .02); steel(o, .1, .5); o.p = 0; }
}
const TEETH = 14, HOLES = 5, CUTS = 7;
function saw(x, y, o) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), edge = .405 - .075 * frac(a / TAU * TEETH) ** .8;
  let hole = 9;
  for (let k = 0; k < HOLES; k++) { const b = k / HOLES * TAU + .3; hole = Math.min(hole, Math.hypot(x - Math.cos(b) * .225, y - Math.sin(b) * .225) - .042); }
  const cut = Math.abs(frac(a / TAU * CUTS) - .5) * r * .9 - .006 + (r > .27 ? 0 : 9), e = Math.max((r - edge) * .8, -hole, -cut);
  if (!cover(o, e)) return;
  const ring = noise(r * 95, 0, 4);
  o.h = rise(e, .02, .035) + .002 * ring; steel(o, .11 + .05 * ring, .42);
  if (r > .345) steel(o, .4, .3);
  if (r < .15) { o.h = .035 + rise(r - .15, .02, .03); steel(o, .08, .5); for (let k = 0; k < 5; k++) bolt(o, x, y, Math.cos(k * TAU / 5) * .115, Math.sin(k * TAU / 5) * .115, .015, .065); }
}
/* The spinning saw's extra layers: its teeth run together, a dark red under the light, and a shine that stands still. */
const sawBlur = (x, y) => { const r = Math.hypot(x, y), v = 48 + 40 * noise(r * 90, 1, 4); return [v, v * 1.02, v * 1.06, sstep(.405, .33, r) * sstep(.1, .16, r) * .92]; };
const sawDusk = (x, y) => [70, 0, 4, .62 * sstep(.42, .36, Math.hypot(x, y))];
const sawSheen = (x, y) => {
  const r = Math.hypot(x, y), a = Math.atan2(y, x) + 2.2, v = Math.abs(Math.cos(a)) ** 22 + .5 * Math.abs(Math.cos(a + 1.2)) ** 30;
  return [214, 230, 250, v * .34 * sstep(.385, .33, r) * sstep(.14, .17, r)];
};

/* ---- the entry point and the core ---- */
/* The generator on the left: a ribbed housing with copper windings showing, its output bar to the right. */
function generator(x, y, o) {
  const e = sdBox(x, y, .29, .54, .06), ay = Math.abs(y), round = Math.sqrt(Math.max(0, 1 - (x / .3) ** 2));
  o.pd = Math.hypot(x, y);
  if (!cover(o, e)) return;
  o.h = rise(e, .03, .16) + .14 * round; steel(o, .3, .36); coat(o, YELLOW, 1, 1.02);
  if (ay > .27 && ay < .46) { o.h -= .05 * sstep(.3, .5, Math.abs(frac((ay - .27) / .038) - .5) + .12); coat(o, [.06, .07, .078], 1, 1); }
  if (ay < .22) { o.h = .1 + .16 * round; steel(o, .4, .28); }
  if (ay < .175 && Math.abs(x) < .235) {
    const w = frac((x + y * .35) / .036);
    o.h = .06 + .12 * round + .02 * Math.sin(w * Math.PI);
    if (w < .12) col(o, .03, .02, .02, 0, .8); else col(o, .9, .37, .14, 1, .3);
  }
  if (ay < .1 && x > .1) { o.h = .3; steel(o, .36, .3); }
  if (ay < .058 && x > .13) { o.h = .27; copper(o); }
  for (const by of [-.5, .5]) for (const bx of [-.21, .21]) bolt(o, x, y, bx, by, .026, o.h, .3);
}
/* The reactor on the right: a round vessel with magnets round a window. */
function reactor(x, y, o) {
  const r = Math.hypot(x, y), e = Math.min(r - .335, sdBox(x, y, .29, .54, .06)), ay = Math.abs(y);
  o.pd = r;
  if (!cover(o, e)) return;
  o.h = rise(e, .03, .14); steel(o, .3, .36); coat(o, YELLOW, 1, 1.03);
  if (ay > .37 && ay < .5 && Math.abs(x) < .2 && frac((x + .2) / .05) > .3) { o.h -= .06; col(o, .03, .03, .035, 0, .9); o.p = 0; }
  if (r < .325) { o.h = .15 + rise(r - .325, .025, .07); steel(o, .34, .3); }
  const k = Math.round(Math.atan2(y, x) / TAU * 8) / 8 * TAU, u = x * Math.cos(k) + y * Math.sin(k), v = -x * Math.sin(k) + y * Math.cos(k), b = sdBox(u - .252, v, .045, .052, .01);
  if (b < 0) { o.h = .22 + rise(b, .015, .05); if (frac(v / .021) < .2) col(o, .05, .03, .02, 0, .8); else col(o, .92, .4, .16, 1, .3); }
  if (r < .19) { o.h = .22 + rise(r - .19, .015, .04); steel(o, .5, .2); }
  if (r < .16) { o.h = .1 + .06 * Math.sqrt(1 - (r / .16) ** 2); col(o, .012, .02, .035, 0, .08); }
  if (x < -.2 && ay < .058) { o.h = .27; copper(o); }
}
/* The reactor's three blades. */
function rotor(x, y, o) {
  const r = Math.hypot(x, y), blade = Math.abs(frac(Math.atan2(y, x) / TAU * 3 + r * 1.6) - .5) * r * 2 - .055;
  if (!cover(o, Math.max(r - .15, r < .05 ? -1 : blade))) return;
  o.h = .03; steel(o, .4, .3);
}

/* ---- the case round the grid, and the gauge above it ---- */
/* Beams above and below, pipes down the sides; signs(x, y): the words on the upper beam. */
export function caseOf(n, res, signs) {
  const g = n / 2;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), inner = sdBox(x, y, g, g), e = Math.max(sdBox(x, y, g + .69, g + .5, .03), (ax + ay - 2 * g - 1.03) * .707);
    if (inner < -.02) { o.a = 0; return; }
    if (!cover(o, e, res)) return;
    o.h = rise(e, .035, .17); steel(o, .3, .4); coat(o, GREY, 1, .98);
    if (inner < .055) { o.h = .1 + .05 * clamp(inner / .02); steel(o, .16, .42); return; }
    if (inner < .07) { o.h -= .03; return; }
    if (ay > g) beam(x, y, ay - g); else pipes(x, y, ax - g);

    function beam(x, y, v) {
      if (Math.abs(v - .1) < .006 || Math.abs(v - .42) < .006) o.h -= .014;
      if (v > .15 && v < .37) {
        if (y > 0) { if (ax < g - .1) { hazard(o, (x + y) * 2.6, 1.08); o.h += .004; } }
        else {
          if (signs(x, y + g + .26) > .5) coat(o, [.55, .56, .54], .9, 1.05);
          const u = ax - (g - .55);
          if (u > 0 && u < .8 && frac(u / .08) > .45) { o.h -= .05; col(o, .02, .02, .025, 0, .9); o.p = 0; }
        }
      }
      const k = Math.round(x * 2) / 2, side = Math.sign(y);
      if (y > 0 && ax > g - .05) bolt(o, x, y, k, side * (g + .26), .038, .17, k);
      else if (ax < g - .02) bolt(o, x, y, Math.round(x * 2 + .5) / 2 - .25, side * (g + .455), .02, .17, k);
    }
    function pipes(x, y, w) {
      o.h = .06; coat(o, [.028, .034, .04], 1, .9);
      if (w > .62) { o.h = .17; coat(o, GREY, 1, 1); }
      for (const [at, r, c] of [[.2, .085, [.055, .07, .08]], [.42, .11, RED_PIPE]]) {
        const d = Math.abs(w - at);
        if (d < r) { o.h = .04 + Math.sqrt(r * r - d * d) * 1.15; steel(o, .3, .4); coat(o, c, 1, 1); }
      }
      const f = Math.abs(y - Math.round(y));
      if (f < .06 && w < .6 && w > .08) { o.h = .16 + rise(f - .06, .015, .03); steel(o, .32, .35); for (const b of [.1, .31, .57]) bolt(o, x, y, Math.sign(x) * (g + b), Math.round(y), .02, .19); }
    }
  };
}
/* The gauge, w x h units: a steel panel with a long window for the lamp and three small ones for the words. */
export function gaugeOf(w, h, res) {
  const windows = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .14, .13), sdBox(x + w / 2 - 1.12, y - .22, .7, .27, .06), sdBox(x, y - .22, 1.05, .27, .06), sdBox(x - w / 2 + 1.12, y - .22, .82, .27, .06));
  return (x, y, o) => {
    const e = Math.max(sdBox(x, y, w / 2 - .02, h / 2 - .02, .05), (Math.abs(x) + Math.abs(y) - w / 2 - h / 2 + .2) * .707), s = windows(x, y);
    if (!cover(o, e, res)) return;
    o.h = rise(e, .05, .14); steel(o, .3, .4); coat(o, GREY, 1, .98);
    if (s < .055) { o.h += .02; steel(o, .34, .32); }
    if (s < 0) { o.h = .16 - .14 * clamp(-s / .03); col(o, .012, .015, .018, 0, .25); }
    for (const sx of [-1, 1]) for (const by of [-.4, .42]) bolt(o, x, y, sx * (w / 2 - .2), by, .055, .14, by);
  };
}
/* The lamp of an icebreaker held. */
function hexagon(x, y, o) {
  const e = sdHex(x, y, .15);
  if (!cover(o, e)) return;
  o.h = rise(e, .03, .08); steel(o, .4, .28);
  if (sdHex(x, y, .09) < 0) { o.h = .05; col(o, .02, .03, .04, 0, .3); }
}

/* ---- the pictures, one or a few a step; a part that turns has one for each quarter turn, so the light always falls from the top left ---- */
const KINDS = ['I', 'L', 'T'], STYLES = ['yellow', 'grey'], QUARTERS = [0, 1, 2, 3];
/* The marks painted on a plate: [words on yellow, words on grey, x, y]. */
const MARKS = {I: [['07', 'B-11', -.24, 0], ['IB', '400V', .24, 0]], L: [], T: [['24', '16', -.24, .02]]};
const marksOn = (kind, style) => stencil(1, 1, x => {
  x.font = `700 .13px ${FONT}`;
  for (const [yellow, grey, at, down] of MARKS[kind]) {
    x.save(); x.translate(at, down);
    if (style === 'grey' && kind === 'I') x.rotate(Math.PI / 2);
    x.fillText(style === 'grey' ? grey : yellow, 0, 0); x.restore();
  }
});
const map = (w, h, fn) => makeMap(RES, w, h, fn);
function* quarters(pics, name, m) { for (const q of QUARTERS) pics[`${name}:${q}`] = yield* shade(m, env, {q}); }

export const PARTS = [
  brushPictures,
  ...KINDS.flatMap(kind => STYLES.map(style => function* (pics) {
    const m = yield* map(.98, .98, plate(kind, style, marksOn(kind, style)));
    yield* quarters(pics, `plate:${kind}:${style}`, m);
    pics[`lamp:${kind}:${style}`] = yield* lamplight(m, ARC_LIGHT, {hot: [.07, .16, .5], up: .16, reach: .15, power: 1.5});
  })),
  ...KINDS.map(kind => function* (pics) {   // a live line's light on the tiles round its own
    pics[`spill:${kind}`] = yield* paint(60, 2, 2, (x, y) => {
      const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .8, out);
      return [...ARC, .62 * Math.exp(-d * d * 13) * sstep(.5, .2, out)];
    });
  }),
  function* (pics) { pics.socket = yield* shade(yield* map(1, 1, socket), env); },
  function* (pics) { yield* quarters(pics, 'finger', yield* map(.5, .5, finger)); },
  function* (pics) { yield* quarters(pics, 'jaw', yield* map(.18, .12, jaw)); pics.hub = yield* shade(yield* map(.2, .2, hub), env); },
  function* (pics) { pics.bracket = yield* shade(yield* map(1.04, 1.04, bracket), env); },
  ...[1, 2, 3].map(k => function* (pics) { pics[`frost:${k - 1}`] = yield* paint(RES, 1, 1, frost(k)); }),
  function* (pics) { const m = yield* map(.98, .98, sawBed); pics.bed = yield* shade(m, env); pics.bedRed = yield* lamplight(m, [1.9, .02, .012], {at: [0, 0], up: .12, reach: .17, power: 1.2}); },
  function* (pics) { const m = yield* map(.86, .86, saw); pics.saw = yield* shade(m, env, {flat: true, sun: .9}); pics.sawRed = yield* lamplight(m, [1.7, .02, .012], {at: [0, 0], up: .2, reach: .085, power: 1.5}); },
  function* (pics) { pics.sawBlur = yield* paint(RES, .86, .86, sawBlur); pics.sawDusk = yield* paint(80, .86, .86, sawDusk); pics.sawSheen = yield* paint(RES, .86, .86, sawSheen); },
  function* (pics) { const m = yield* map(.62, 1.14, generator); pics.gen = yield* shade(m, env); pics.genLit = yield* lamplight(m, ARC_LIGHT, {at: [0, 0], up: .34, reach: .22, power: 1.8}); },
  function* (pics) { const m = yield* map(.7, 1.14, reactor); pics.rea = yield* shade(m, env); pics.reaLit = yield* lamplight(m, ARC_LIGHT, {at: [0, 0], up: .34, reach: .24, power: 2.4}); },
  function* (pics) {
    pics.rotor = yield* shade(yield* map(.34, .34, rotor), env, {flat: true}); pics.hexagon = yield* shade(yield* map(.4, .4, hexagon), env);
    pics.shadow = yield* paint(60, 1.7, 1.7, (x, y) => [0, 0, 0, .8 * sstep(.2, -.14, sdBox(x, y, .46, .46, .1))]);   // under a lifted plate
    pics.under = yield* paint(80, 1.2, 1.2, (x, y) => [0, 0, 0, .75 * sstep(.05, -.04, sdBox(x, y, .47, .47, .08))]);  // under a resting one
  },
];
