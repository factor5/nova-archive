/* Neon city's parts, as height maps for the kit (scenes/kit.js, makeMap): small dark modules full of chips, vents and lamps, frosted
   glass tubes in metal collars, a jack socket, a data vault, a spiked sentinel, cryo glass. Each fills in one point (x, y) of a part,
   lengths in cells; an edge is smoothed over one point of the map, so a part is made for one RES. Then the pictures made from them, a
   few a step (PARTS). Dark metal needs a dark room with few strong lights (env), or it looks milky. */
import {TAU, clamp, hash, lamplight, makeMap, noise, paint, rise, sdBox, sdHex, shade, sstep, wireD} from '../kit.js';
import {brushPictures} from '../brush.js';

export const RES = 200;    // points a cell the parts are made at
export const BEND = .5;    // a bent line is a full quarter circle
export const MAGENTA = [255, 24, 150], PALE = [255, 214, 240], CYAN = [60, 214, 255], AMBER = [255, 176, 80], RED = [255, 30, 26];   // as bytes
export const FONT = 'ui-monospace,"Roboto Mono",Menlo,monospace';
export const HOLE = .186;  // the vault's opening
const MAGENTA_LIGHT = [1.5, .05, .72], RED_LIGHT = [1.7, .015, .012];   // the same as light on metal

/* The street as metal sees it: a cold sign above, cyan on the left, violet on the right. */
export function env(rx, ry, ro, out) {
  const w = .08 + ro * .42, k = 1 - .5 * ro, a = (ry + .48 + rx * .16) / w, b = (rx + .62) / (w * 1.1), c = (rx - .6) / (w * 1.2), base = .05 + .13 * clamp(.4 - ry * .7);
  const lamp = (v, most) => v < 3 && v > -3 ? most * k * Math.exp(-v * v) : 0, A = lamp(a, 1.75), B = lamp(b, .75), C = lamp(c, .8);
  out[0] = base * .95 + A * .95 + B * .1 + C; out[1] = base + A * 1.12 + B * .85 + C * .3; out[2] = base * 1.45 + A * 1.35 + B * 1.15 + C * 1.3;
}

/* ---- materials and small parts ---- */
const col = (o, r, g, b, metal, rough) => { o.r = r; o.g = g; o.b = b; o.m = metal; o.ro = rough; };
const alloy = (o, l = .16, ro = .36) => col(o, l, l, l * 1.2, 1, ro);
const gold = (o, ro = .2) => col(o, .5, .36, .16, 1, ro);
const lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
const frac = v => (v % 1 + 1) % 1;
const cover = (o, e, res = RES) => { o.a = .5 - e * res; return o.a > 0; };
const round = (r, d) => Math.sqrt(Math.max(0, r * r - d * d));   // the height of a tube of radius r, d from its middle
function screw(o, x, y, cx, cy, r, base) {
  const u = x - cx, v = y - cy, d = Math.hypot(u, v);
  if (d > r * 1.35) return;
  if (d > r) { o.h -= .012; return; }
  o.h = base + rise(d - r, r * .5, .008); alloy(o, .24, .34);
  if (Math.abs(u + v) < r * .22 && d < r * .75) o.h -= .012;
}
/* Black epoxy with a line or two of print, silver legs along its long sides. */
function chip(o, x, y, cx, cy, hw, hh, base) {
  const u = x - cx, v = y - cy, e = sdBox(u, v, hw, hh, .008);
  if (e > 0) {
    if (sdBox(u, v, hw + .024, hh - .012) < 0 && frac(v / .034) > .5) { o.h = base + .014 - .5 * e; col(o, .5, .5, .54, 1, .3); }
    return;
  }
  o.h = base + rise(e, .012, .042); col(o, .018, .018, .026, 0, .3);
  if (Math.hypot(u + hw - .03, v + hh - .03) < .011) o.h -= .01;
  if (Math.abs(u) < hw - .035 && Math.abs(v) < hh * .32 && ((v + 1) / .03) % 1 < .4 && hash(Math.floor(u * 90), Math.floor((v + 1) / .03), 6) > .25) col(o, .22, .24, .3, 0, .6);
}
/* A capacitor, seen from above. */
function can(o, x, y, cx, cy, r, base) {
  const d = Math.hypot(x - cx, y - cy);
  if (d > r) return;
  o.h = base + rise(d - r, .01, .055); alloy(o, .42, .25);
  if (d < r * .7) { o.h -= .006; if (x - cx < -r * .25) col(o, .02, .05, .09, 0, .4); }
}
function led(o, x, y, cx, cy, c, r = .019) {
  const d = Math.hypot(x - cx, y - cy);
  if (d > r * 1.7) return;
  if (d > r) { o.h += .008; alloy(o, .2, .3); return; }
  o.h += .012; col(o, c[0] / 900, c[1] / 900, c[2] / 900, 0, .2); lampOn(o, c, .75 * (1.1 - d / r * .6));
}

/* ---- a module: a circuit board, or violet alloy with vents or a fan, and its glass tube in a dark trough ---- */
export const LED = {I: [.3, .3], L: [-.31, -.29], T: [-.29, .32]};   // where its small lamp sits
const edgeOf = (x, y) => sdBox(x, y, .472, .472, .1);
/* only: just the metal in front of the glass, to lay over the light. */
function moduleOf(kind, board, only) {
  return (x, y, o) => {
    const e = edgeOf(x, y), d = wireD(kind, x, y, BEND), p = sdBox(x, y, .405, .405, .065);
    o.pd = d;
    if (!cover(o, e)) return;
    let collar = false;
    o.h = rise(e, .034, .1) + .0009 * noise(x * 130, y * 6, 3); alloy(o, board ? .085 : .13, .36);
    if (Math.abs(p) < .007) o.h -= .012;
    if (p < 0 && d > .132) (board ? circuit : violet)(kind, x, y, o, p, d);
    if (d <= .132) collar = tube(kind, x, y, o, e, d);
    if (only && !collar) o.a = 0;
  };
}
const BASE = .084;   // how high the parts of a module stand
function circuit(kind, x, y, o, p, d) {
  o.h = .1 - .016 * clamp(-p / .01); col(o, .008, .062, .078, 0, .32);
  const q = (d - .14) / .026, n = Math.floor(q), f = q % 1;   // gold tracks beside the tube
  if (n < 7 && f > .36 && f < .7 && Math.sin(Math.atan2(y, x) * 3 + n * 1.7) > -.72) { o.h += .003; col(o, .42, .27, .09, 1, .35); }
  if (kind === 'L') { chip(o, x, y, -.14, .15, .15, .16, BASE); for (const [cx, cy] of [[-.33, -.08], [.12, .33], [.21, .33]]) can(o, x, y, cx, cy, .032, BASE); }
  else chip(o, x, y, -.275, -.02, .078, .17, BASE);
  if (kind === 'I') { chip(o, x, y, .28, .06, .06, .1, BASE); for (const [cx, cy] of [[.215, -.29], [.215, -.2], [.33, -.25]]) can(o, x, y, cx, cy, .034, BASE); }
  if (kind === 'T') chip(o, x, y, .28, .27, .055, .06, BASE);
  fittings(kind, x, y, o);
}
function violet(kind, x, y, o, p) {
  o.h = .1 - .016 * clamp(-p / .01) + .001 * noise(x * 5, y * 160, 4); col(o, .1, .072, .17, 1, .42);
  if (kind === 'L') fan(x + .13, y - .13, o);
  else for (const s of kind === 'I' ? [-1, 1] : [-1]) {   // vents
    const v = y - (s > 0 ? -.06 : -.02), b = sdBox(x - s * .275, v, .1, s > 0 ? .2 : .25, .02);
    if (b >= 0) continue;
    if (Math.abs(frac(v / .05) - .5) < .24) { o.h = .125; alloy(o, .17, .3); } else { o.h = .03; col(o, .008, .008, .014, 0, .8); }
  }
  if (kind === 'T') screw(o, x, y, .31, .31, .028, BASE);
  fittings(kind, x, y, o);
}
function fittings(kind, x, y, o) {
  if (kind === 'L') screw(o, x, y, .345, -.345, .026, BASE);
  if (kind === 'T') screw(o, x, y, .31, -.31, .028, BASE);
  const [lx, ly] = LED[kind];
  led(o, x, y, lx, ly, CYAN); led(o, x, y, lx + (kind === 'I' ? -.075 : .075), ly, AMBER, .012);
}
/* A small fan behind a ring. */
function fan(u, v, o) {
  const r = Math.hypot(u, v);
  if (r < .222) { o.h = .1 + rise(r - .222, .014, .022); alloy(o, .16, .3); }
  if (r < .19) {
    const f = frac(Math.atan2(v, u) / TAU * 7 + r * 2.4);
    o.h = .03 + .045 * f; col(o, .06, .055, .09, 1, .4);
    if (f < .12) { o.h = .01; col(o, .004, .004, .008, 0, .9); }
  }
  if (r < .06) { o.h = .1 + rise(r - .06, .02, .018); alloy(o, .2, .26); }
}
/* The trough, a dark mirror behind the glass, the glass, and its metal: returns whether this point is metal in front of it. */
function tube(kind, x, y, o, e, d) {
  let metal = false;
  if (d > .108) { o.h = (.1 + .012 * clamp((.132 - d) / .008)) * clamp(-e / .03); alloy(o, .2, .28); }
  else { o.h = .1 - .072 * clamp((.108 - d) / .035); alloy(o, .07, .22); }
  if (d < .054) { o.h = .04 + 1.15 * round(.054, d); if (d < .02) col(o, .56, .52, .66, 0, .1); else col(o, .4, .36, .5, 0, .1); }
  const middle = kind === 'I' ? Math.abs(y) : kind === 'L' ? Math.abs(x + y) * .707 : 9;   // a collar half way
  if (middle < .042 && d < .072) { o.h = .05 + 1.15 * round(.072, d); alloy(o, .26, .26); if (Math.abs(middle - .022) < .006) o.h -= .012; metal = true; }
  if (kind === 'T') {   // a round joint with a window
    const c = Math.hypot(x, y);
    if (c < .098) {
      o.h = .05 + .9 * round(.098, c); alloy(o, .24, .25); metal = true;
      if (c > .062 && c < .07) o.h -= .014;
      if (c < .044) { col(o, .52, .47, .6, 0, .1); metal = false; }
    }
  }
  if (e > -.092 && d < .08) {   // the ends
    o.h = .045 + 1.1 * round(.08, d); alloy(o, .27, .26); metal = true;
    if (Math.abs(-e - .03) < .007 || Math.abs(-e - .06) < .007) { o.h -= .014; alloy(o, .1, .4); }
  }
  return metal;
}

/* What is under a module: a well with its lift, a ring lamp round it and gold pins. */
function well(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), r = Math.hypot(x, y), e = sdBox(x, y, .485, .485, .1);
  alloy(o, .06, .5); o.h = .02;
  if (e > 0) { o.h = .05; if (Math.hypot(ax - .5, ay - .5) < .03) { o.h = .07; alloy(o, .2, .3); } return; }
  o.h = .05 - .16 * clamp(-e / .02);
  if (e > -.03) return;
  col(o, .02, .02, .035, 1, .5);
  if (r > .3 && r < .33) { o.h += .02; col(o, .02, .1, .13, 0, .3); lampOn(o, CYAN, .5); }
  if ((ax > .36 && ay < .09 || ay > .36 && ax < .09) && (Math.min(ax, ay) / .045) % 1 < .6) { o.h = -.05; col(o, .55, .36, .12, 1, .3); }
  if (r < .22) { o.h = -.09 + rise(r - .22, .02, .03); alloy(o, .16, .35); }
  if (r < .15) { o.h = -.06 + rise(r - .15, .012, .05); alloy(o, .42, .16); }
  if (r < .09) { o.h = -.01 + rise(r - .09, .012, .04); alloy(o, .5, .14); }
}
/* The gold sleeve that closes round two glass ends, for a line that runs left to right. */
function sleeve(x, y, o) {
  const r = .088, d = Math.abs(y);
  if (!cover(o, Math.max(Math.abs(x) - .062, d - r))) return;
  o.h = .06 + 1.05 * round(r, d) - (Math.abs(x) > .05 ? .012 : 0); col(o, .34, .26, .2, 1, .22);
  if (Math.abs(x) < .012) { o.h -= .012; alloy(o, .08, .3); }
}

/* ---- black ICE: a sentinel, spikes round a head with one eye, in its pit ---- */
function pit(x, y, o) {
  const e = edgeOf(x, y), r = Math.hypot(x, y);
  if (!cover(o, e)) return;
  o.h = rise(e, .034, .1); alloy(o, .05, .4);
  if (r < .44) { o.h = .1 - .13 * clamp((.44 - r) / .06); if (frac(Math.atan2(y, x) / TAU * 24) < .12) o.h -= .02; alloy(o, .012, .6); }
}
function spikes(x, y, o) {
  const r = Math.hypot(x, y), t = Math.atan2(y, x) / TAU * 10, k = Math.round(t), v = Math.abs(Math.sin((t - k) / 10 * TAU)) * r, long = k % 2 ? .35 : .46, w = .062 * clamp((long - r) / (long - .14)) ** .8;
  if (!cover(o, Math.max(v - w, r - long, .1 - r))) return;
  o.h = .02 + 1.5 * Math.max(0, w - v) + .1 * (1 - r / long); col(o, .17, .13, .15, 1, .26);
  if (Math.abs(r - .29) < .008 && k % 2 === 0) o.h -= .02;
}
function head(x, y, o) {
  const r = Math.hypot(x, y);
  if (!cover(o, r - .235)) return;
  o.h = .08 + .8 * round(.24, r); alloy(o, .085, .24);
  if (Math.abs(frac(Math.atan2(y, x) / TAU * 5 + .25) - .5) * r < .006 && r > .15) o.h -= .02;
  if (Math.abs(r - .19) < .004) o.h -= .01;
  if (r < .15) { o.h = .24 + rise(r - .15, .01, .014); alloy(o, .22, .25); }
  if (r < .128) { o.h = .16; col(o, .01, .004, .006, 0, .1); }
}
const iris = (x, y) => {
  const r = Math.hypot(x, y) / .115, slit = Math.hypot(x / .022, y / .085), k = sstep(1.05, .75, r) * (.55 + .585 * noise(Math.atan2(y, x) * 9 + 40, r * 2.5, 5)), p = sstep(.8, 1.15, slit), rim = Math.exp(-(((slit - 1.25) / .5) ** 2));
  return [255 * clamp(k * 1.1) * p, 107 * rim * p * k, 40 * rim * p * k, sstep(1, .93, r)];
};
/* The shine on the wet eye, which stands still. */
const wet = (x, y) => [225, 238, 255, sstep(.034, .012, Math.hypot((x + .035) / 1.5, y + .062)) * .75 + .16 * sstep(.128, .11, Math.hypot(x, y)) * sstep(.02, .12, -y)];

/* ---- locked ICE: a block of cryo glass, its lattice frozen in, that breaks into nine pieces ---- */
/* The nearest middle of a hexagon lattice: how far it is, and how much farther the next one. */
function lattice(x, y) {
  const s = .155, b = y / s * 1.1547, i = Math.round(x / s - b / 2), j = Math.round(b);
  let near = 9, next = 9;
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
    const d = Math.hypot(x - (i + u + (j + v) / 2) * s, y - (j + v) * s * .866);
    if (d < near) { next = near; near = d; } else if (d < next) next = d;
  }
  return [near, next - near];
}
const blockEdge = (x, y) => -sdBox(x, y, .488, .488, .06);
function cryo(x, y) {
  const e = blockEdge(x, y);
  if (e < -.004) return [0, 0, 0, 0];
  const [m, w] = lattice(x + .03 + .012 * noise(x * 9 + 9, y * 9 + 9, 3), y + .02 + .012 * noise(x * 9 + 9, y * 9 + 9, 4)), n = noise(x * 6 + 30, y * 6 + 30, 7), f = noise(x * 34 + 30, y * 34 + 30, 8);
  const face = clamp(.5 + (lattice(x + .012, y + .016)[0] - m) * 26), rib = Math.exp(-((w / .02) ** 2)) * (.35 + .65 * n), soft = Math.exp(-w / .05), rim = Math.exp(-e / .035), corner = clamp((-x - y) * 1.1 + .35), edge = Math.exp(-(((e - .035) / .007) ** 2)) * .6;
  const l = .3 + .55 * face + .2 * rib + .25 * corner + .3 * edge + .12 * f, a = .12 + .28 * n * f + .22 * rib + .14 * soft + .3 * face * soft + .08 * face + .5 * rim + .3 * edge + .16 * corner * (1 - m * 4);
  return [30 + 150 * l * l, 95 + 130 * l, 145 + 100 * l, Math.min(.85, a * .74) * sstep(-.004, .006, e)];
}
export const PIECES = Array.from({length: 9}, (_, k) => [(k % 3 - 1) * .32 + (hash(k, 1, 3) - .5) * .2, (Math.floor(k / 3) - 1) * .32 + (hash(k, 2, 3) - .5) * .2]);   // their middles
/* Which piece a point belongs to, and how far it is from the crack to the next one. */
function pieceAt(x, y) {
  const wx = x + .03 * noise(x * 14 + 9, y * 14 + 9, 2), wy = y + .03 * noise(x * 14 + 9, y * 14 + 9, 3);
  let near = 9, next = 9, piece = 0;
  PIECES.forEach(([px, py], i) => { const d = Math.hypot(wx - px, wy - py); if (d < near) { next = near; near = d; piece = i; } else if (d < next) next = d; });
  return [piece, next - near];
}
const shard = k => (x, y) => {
  const [piece, w] = pieceAt(x, y);
  if (piece !== k) return [0, 0, 0, 0];
  const p = cryo(x, y), r = Math.exp(-w / .02);
  return [Math.min(255, p[0] + 60 * r), Math.min(255, p[1] + 40 * r), p[2], Math.min(1, p[3] + .18 + .5 * r) * sstep(0, .012, w)];
};
const cracks = (x, y) => { const w = pieceAt(x, y)[1]; return [235, 250, 255, blockEdge(x, y) < 0 ? 0 : .95 * Math.exp(-((w / .009) ** 2)) + .25 * Math.exp(-w / .03)]; };

/* ---- the entry point and the core ---- */
/* The jack socket on the left, its lead to the right. */
function jack(x, y, o) {
  const e = sdBox(x, y, .29, .5, .12), r = Math.hypot(x + .05, y), ay = Math.abs(y);
  o.pd = r;
  if (!cover(o, e)) return;
  o.h = rise(e, .04, .17); alloy(o, .11, .32);
  if (Math.abs(sdBox(x, y, .235, .445, .08)) < .007) o.h -= .014;
  if (ay > .29 && ay < .41 && Math.abs(x) < .17 && (ay / .04) % 1 < .5) { o.h -= .05; col(o, .006, .006, .012, 0, .9); }
  if (r < .235) { const nut = sdHex(x + .05, y, .2, .26); o.h = .17 + rise(nut, .02, .05); if (nut < 0) alloy(o, .4, .22); }
  if (r < .16) { o.h = .22 + rise(r - .16, .012, .03); gold(o); }
  if (r < .115) { o.h = .1; col(o, .02, .01, .02, 0, .2); }
  if (x > .02 && ay < .085) { o.h = .18 + 1.2 * round(.085, y); alloy(o, .28, .24); if ((x / .045) % 1 < .22) o.h -= .02; }
  for (const s of [-1, 1]) led(o, x, y, .17, s * .23, CYAN, .016);
}
/* The data vault on the right: a round door in a ring of lamps; its opening is cut out, for what is behind. */
function vault(x, y, o) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), e = Math.min(r - .34, sdBox(x, y, .29, .52, .05)), ay = Math.abs(y);
  o.pd = r;
  if (!cover(o, Math.max(e, HOLE - r))) return;
  o.h = rise(e, .035, .14); alloy(o, .1, .34);
  if (ay > .37 && ay < .48 && Math.abs(x) < .2 && ((x + .2) / .08) % 1 > .22) { o.h += .025; alloy(o, .2, .28); }
  if (r < .325) {
    o.h = .15 + rise(r - .325, .025, .08); alloy(o, .34, .26);
    if (Math.hypot((frac(a / TAU * 12) - .5) * TAU / 12 * r, r - .285) < .021) { o.h += .02; gold(o, .22); }
  }
  if (r < .24) { o.h = .2; col(o, .02, .08, .1, 0, .3); if (frac(a / TAU * 16) > .16) lampOn(o, CYAN, .55); }
  if (r < .205) { o.h = .235; alloy(o, .22, .25); }
  if (x < -.18 && ay < .08) { o.h = .16 + 1.1 * round(.08, y); alloy(o, .28, .24); if (Math.abs(x + .25) < .008) o.h -= .02; }
}
/* The upper leaf of its door. */
function leaf(x, y, o) {
  const r = Math.hypot(x, y);
  if (!cover(o, Math.max(r - .19, y + .006 - (Math.abs(x) < .06 ? .03 : 0)))) return;
  o.h = .1 + rise(Math.max(r - .19, y + .006 - (Math.abs(x) < .06 ? .03 : 0)), .012, .06); alloy(o, .3, .26);
  if (Math.abs(r - .12) < .006) o.h -= .015;
  if (y > -.05 && Math.abs(x) < .04) gold(o, .22);
  if (y < -.06 && y > -.15 && Math.abs(frac(x / .036) - .5) < .16 && r < .15) o.h -= .02;
}

/* ---- the case round the grid, and the gauge above it ---- */
const CABLES = [[.13, .042, [.02, .16, .2], 1], [.235, .05, [.07, .035, .16], 2], [.35, .058, [.018, .018, .03], 3], [.465, .042, [.2, .1, .02], 4], [.55, .034, [.02, .16, .2], 5]];
/* A lacquered case: a sign above (its words are laid on later), a row of lamps below, cables down the sides. */
export function caseOf(n, res) {
  const g = n / 2;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), inner = sdBox(x, y, g, g), e = sdBox(x, y, g + .69, g + .5, x * y > 0 ? .32 : .06);
    if (inner < -.02) { o.a = 0; return; }
    if (!cover(o, e, res)) return;
    o.h = rise(e, .05, .17) + .0009 * noise(x * 4, y * 90, 5); alloy(o, .1, .34);
    if (inner < .05) { o.h = .1 + .05 * clamp(inner / .02); alloy(o, .17, .3); return; }
    if (inner < .066) { o.h -= .03; return; }
    if (ay > g) beam(x, y, ay - g); else cables(x, y, ax - g);

    function beam(x, y, v) {
      if (Math.abs(sdBox(x, v - .275, g + .1, .15, .07)) < .007) o.h -= .016;
      if (y < 0) {
        const board = sdBox(x, v - .275, Math.min(1.45, g * .62), .125, .1), u = ax - (g - .5);
        if (board < 0) { o.h = .15 - .07 * clamp(-board / .03); col(o, .012, .012, .022, 0, .22); }
        if (u > 0 && u < .5 && v > .19 && v < .36 && (u / .07) % 1 > .45) { o.h -= .05; col(o, .006, .006, .012, 0, .9); }
      } else if (ax < g - .1) {
        const k = Math.round(x * 4), on = hash(k + 50, n, 8);
        if (sdBox(x - k / 4, v - .275, .085, .035, .015) < 0) { o.h -= .02; col(o, .01, .02, .03, 0, .3); if (on > .45) lampOn(o, on > .88 ? AMBER : CYAN, .16 + .3 * on); }
      }
    }
    function cables(x, y, w) {
      o.h = .02; col(o, .012, .012, .022, 1, .5);
      if (w > .62) { o.h = .17; alloy(o, .1, .34); return; }
      for (const [at, r, c, k] of CABLES) {
        const d = Math.abs(w - at - .022 * Math.sin(y * (1.3 + k * .37) + k * 2 + (x > 0 ? 2 : 0))), h = .03 + .02 * Math.sin(y * 1.9 + k * 1.9) + 1.2 * round(r, d);
        if (d < r && h > o.h) { o.h = h; col(o, ...c, 0, .26); }
      }
      const f = y - Math.round(y);   // a clip over them at every tile
      if (Math.abs(f) < .045 && w < .61 && w > .07) { o.h = .13 + rise(Math.abs(f) - .045, .015, .03); alloy(o, .2, .3); for (const b of [.11, .57]) screw(o, w, f, b, 0, .02, .16); }
    }
  };
}
/* The gauge, w x h units: a panel with a long window for the lamp and three for the words. */
export function gaugeOf(w, h, res) {
  const windows = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .13, .13), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .13), sdBox(x, y - .2, 1.05, .27, .13), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .13));
  return (x, y, o) => {
    const e = sdBox(x, y, w / 2 - .02, h / 2 - .02, x * y > 0 ? .34 : .08), s = windows(x, y);
    if (!cover(o, e, res)) return;
    o.h = rise(e, .05, .14); alloy(o, .11, .34);
    if (s < .04) { o.h += .016; alloy(o, .22, .28); }
    if (s < 0) { o.h = .14 - .12 * clamp(-s / .05); col(o, .01, .01, .02, 0, .2); }
  };
}
/* The lamp of an icebreaker held: a thin lozenge. */
function pick(x, y, o) {
  const e = (Math.abs(x) * 1.9 + Math.abs(y) - .19) * .5;
  if (!cover(o, e)) return;
  o.h = .04 + rise(e, .06, .08); alloy(o, .3, .25);
}

/* ---- the pictures, one or a few a step; a part that turns has one for each quarter turn, so the light always falls from the top left ---- */
const KINDS = ['I', 'L', 'T'];
const map = (w, h, fn, dirt) => makeMap(RES, w, h, fn, {dirt});
function* quarters(pics, name, m) { for (const q of [0, 1, 2, 3]) pics[`${name}:${q}`] = yield* shade(m, env, {q}); }
const redLight = (m, up, reach, power) => lamplight(m, RED_LIGHT, {at: [0, 0], up, reach, power});

export const PARTS = [
  brushPictures,
  ...KINDS.flatMap(kind => [true, false].map(board => function* (pics) {
    const m = yield* map(.98, .98, moduleOf(kind, board), .5), name = kind + (board ? ':board' : ':alloy');
    yield* quarters(pics, `module:${name}`, m);
    pics[`lamp:${name}`] = yield* lamplight(m, MAGENTA_LIGHT, {up: .14, reach: .15, power: 1.7});
  })),
  ...KINDS.map(kind => function* (pics) {
    yield* quarters(pics, `collar:${kind}`, yield* map(.98, .98, moduleOf(kind, false, true), .3));
    pics[`spill:${kind}`] = yield* paint(60, 2, 2, (x, y) => {   // a live line's light on the modules round its own
      const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .8, out);
      return [...MAGENTA, .6 * Math.exp(-d * d * 12) * sstep(.5, .2, out)];
    });
  }),
  function* (pics) { pics.well = yield* shade(yield* map(1, 1, well), env); },
  function* (pics) { yield* quarters(pics, 'sleeve', yield* map(.2, .2, sleeve, .3)); },
  function* (pics) {   // a module's side, seen as it rises, and its lowest slice in the well's light
    pics.side = yield* paint(RES, .98, .98, (x, y) => [16, 14, 28, .5 - edgeOf(x, y) * RES]);
    pics.sideLit = yield* paint(RES, .98, .98, (x, y) => [30, 92, 124, .5 - edgeOf(x, y) * RES]);
  },
  function* (pics) { const m = yield* map(.98, .98, pit); pics.pit = yield* shade(m, env); pics.pitRed = yield* redLight(m, .2, .15, .9); },
  function* (pics) { const m = yield* map(.98, .98, spikes, .3); pics.spikes = yield* shade(m, env); pics.spikesRed = yield* redLight(m, .3, .15, 1.1); },
  function* (pics) { const m = yield* map(.5, .5, head, .3); pics.head = yield* shade(m, env); pics.headRed = yield* redLight(m, .36, .1, 1.1); },
  function* (pics) {
    pics.iris = yield* paint(RES, .25, .25, iris); pics.wet = yield* paint(RES, .3, .3, wet);
    pics.dusk = yield* paint(80, 1, 1, (x, y) => [14, 0, 3, .8 * sstep(.47, .3, Math.hypot(x, y))]);   // darkens the pit, so red light on it stays red
  },
  function* (pics) { pics.cryo = yield* paint(RES, 1, 1, cryo); },
  function* (pics) { pics.cracks = yield* paint(RES, 1, 1, cracks); },
  ...PIECES.map((_, k) => function* (pics) { pics[`shard:${k}`] = yield* paint(110, 1, 1, shard(k)); }),
  function* (pics) { const m = yield* map(.62, 1.06, jack, .4); pics.jack = yield* shade(m, env); pics.jackLit = yield* lamplight(m, MAGENTA_LIGHT, {at: [-.05, 0], up: .3, reach: .18, power: 1.7}); },
  function* (pics) { const m = yield* map(.72, 1.1, vault, .4); pics.vault = yield* shade(m, env); pics.vaultLit = yield* lamplight(m, MAGENTA_LIGHT, {at: [0, 0], up: .34, reach: .24, power: 2.2}); },
  function* (pics) { const m = yield* map(.42, .42, leaf, .3); pics['leaf:0'] = yield* shade(m, env); pics['leaf:2'] = yield* shade(m, env, {q: 2}); },
  function* (pics) {
    pics.behind = yield* paint(RES, .42, .42, (x, y) => [5, 4, 12, .5 - (Math.hypot(x, y) - .2) * RES]);     // behind the vault's door: dark,
    pics.gas = yield* paint(RES, .42, .42, (x, y) => [210, 10, 120, .5 - (Math.hypot(x, y) - .2) * RES]);    // then full of gas
    pics.shadow = yield* paint(60, 1.8, 1.8, (x, y) => [0, 0, 4, .85 * sstep(.24, -.16, sdBox(x, y, .46, .46, .12))]);   // under a lifted module
    pics.under = yield* paint(80, 1.2, 1.2, (x, y) => [0, 0, 4, .8 * sstep(.05, -.04, sdBox(x, y, .47, .47, .1))]);      // under a resting one
    pics.pick = yield* shade(yield* map(.5, .5, pick), env);
  },
];
