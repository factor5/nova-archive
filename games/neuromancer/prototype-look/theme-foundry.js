/* PROTOTYPE, throwaway. Theme "Foundry": heavy steel plates with worn yellow paint in one machined chassis, copper bars on ceramic
   insulators, a blue-white electric arc, a generator and a reactor, a machine hall behind. See engine.js for the kit. */
const RES = 200, BEND = .3, ARC = [120, 175, 255], ARC1 = [.42, .72, 1.5], WHITE = [226, 240, 255], RED = [255, 44, 40], WARM = [255, 186, 104];
const YEL = [.60, .315, .022], INK = [.012, .013, .015];
/* The hall as steel sees it: cold tube lamps above, a little rust-warm floor below. */
function env(rx, ry, ro, out) {
  const w = .07 + ro * .5, k = 1 - .62 * ro, a = (ry + .46 + rx * .12) / w, b = (ry - .03 + rx * .3) / (w * 1.3), base = .15 + .3 * clamp(.5 - ry * .7);
  const c = base + (a < 3 && a > -3 ? 1.9 * k * Math.exp(-a * a) : 0) + (b < 3 && b > -3 ? .62 * k * Math.exp(-b * b) : 0), f = Math.max(0, ry - .15) * .4;
  out[0] = c * .88 + f; out[1] = c * .97 + f * .55; out[2] = c * 1.1 + f * .2;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; };
const steel = (o, l = .34, ro = .36) => { col(o, l, l * 1.02, l * 1.07, 1, ro); o.p = 0; };
const coat = (o, c, p = 1, wear = 1) => { [o.pr, o.pg, o.pb] = c; o.p = p; o.w = wear; };
function bolt(o, x, y, cx, cy, r, base, turn = 0) {
  const d = Math.hypot(x - cx, y - cy); if (d > r * 1.7) return;
  if (d < r * 1.5) { const h = base + rise(d - r * 1.5, .006, .009); if (h > o.h) { o.h = h; steel(o, .15, .5); } }
  const x6 = sdHex(x - cx, y - cy, r, turn); if (x6 < 0) { o.h = base + .009 + rise(x6, r * .3, r * .62) - (d < r * .35 ? .004 : 0); steel(o, .24, .4); }
}
/* Diagonal black and yellow. */
const hazard = (o, t, wear = 1) => coat(o, (t - Math.floor(t)) < .5 ? YEL : INK, 1, wear);

/* ---- a plate: painted steel, its line in an insulated trench ---- */
const FEET = {I: [[0, -.25, 0], [0, .25, 0]], L: [[0, -.37, 0], [.37, 0, 1], [.088, -.088, 2]], T: [[0, -.31, 0], [0, .31, 0], [.31, 0, 1]]};
function plateFn(kind, style, marks) {
  const px = 1 / RES;
  return (x, y, o) => {
    const e = Math.max(sdBox(x, y, .47, .47, .02), (Math.abs(x) + Math.abs(y) - .805) * .707), d = wireD(kind, x, y, BEND);
    o.pd = d; o.a = .5 - e / px; if (o.a <= 0) return;
    o.h = rise(e, .026, .1); steel(o, .3, .4); o.h += .0011 * noise(x * 7, y * 150, 3);
    const rim = e > -.082, seam = Math.abs(e + .082);
    if (style === 'yellow') coat(o, YEL, 1, rim ? 1.1 : .97);
    else if (rim) coat(o, YEL, 1, 1.16);
    else coat(o, [.062, .072, .08], 1, 1.02);
    if (style === 'yellow' && !rim && d > .165 && marks(x, y) > .5) coat(o, INK, 1, 1);
    if (style !== 'yellow' && !rim && marks(x, y) > .5) coat(o, [.42, .43, .42], .85, 1.05);
    if (seam < .011) { o.h -= .016 * (1 - sstep(.003, .011, seam)); o.p *= .4; }
    // cooling slots in the free quarter of a bend
    if (kind === 'L' && d > .17) { const u = x + .16, v = y - .16; if (Math.abs(u) < .13 && Math.abs(v) < .115) { const t = ((v + .115) / .0575) % 1, s = sdBox(u, (t - .5) * .0575, .125, .013, .012); if (s < 0) { o.h -= .05 * clamp(-s / .008); col(o, .03, .03, .035, 0, .9); o.p = 0; } } }
    // the guard round the trench, bare where hands and tools rub it
    if (d < .152 && d > .112) { o.h = Math.max(o.h, rise(e, .02, .1) + .013 * Math.min(clamp((.152 - d) / .009), 1)); steel(o, .17, .4); }
    if (d <= .117) {
      const deep = clamp((.117 - d) / .012); o.h = .113 - .092 * deep - (e > -.03 ? 0 : 0); steel(o, .2, .5);
      if (deep >= .9) col(o, .016, .017, .02, 0, .7);
      for (const [fx, fy, way] of FEET[kind]) {   // ceramic feet, ribbed
        let u = x - fx, v = y - fy; if (way === 1) [u, v] = [v, u]; if (way === 2) [u, v] = [(u - v) * .707, (u + v) * .707]; if (way === 2) [u, v] = [v, u];
        const b = sdBox(u, v, .1, .036, .012); if (b < 0) { o.h = .021 + rise(b, .012, .05) - .008 * (.5 + .5 * Math.cos(v * 260)) * clamp(-b / .01); col(o, .66, .62, .54, 0, .22); }
      }
      const tip = e > -.062, half = tip ? .072 : .056;
      if (d < half) { const h = .03 + .058 * clamp((half - d) / .015); if (h > o.h || d < half - .006) { o.h = h; tip ? col(o, .8, .74, .62, 1, .22) : col(o, .88, .30, .10, 1, .3); o.h += .001 * noise(x * 60, y * 60, 8); if (!tip && Math.abs(d - .02) < .0035) o.h -= .006; } }
      if (kind === 'T') { const c = Math.hypot(x, y); if (c < .1) { o.h = .034 + rise(c - .1, .014, .066); col(o, .93, .42, .18, 1, .25); } bolt(o, x, y, 0, 0, .042, .1, .3); }
      if (kind === 'I') bolt(o, x, y, 0, 0, .026, .086, .2);
    }
    if (d > .19) for (const [bx, by, t] of [[-.29, -.29, .2], [.29, -.29, .9], [.29, .29, .5], [-.29, .29, 0]]) if (!(kind === 'L' && bx < 0 && by > 0)) bolt(o, x, y, bx, by, .033, .1, t);
    if (kind === 'L') for (const [bx, by] of [[-.33, -.33], [.33, .33]]) if (d > .19) bolt(o, x, y, bx, by, .024, .1, .4);
  };
}
/* What is under a plate: the socket with its lifting spindle, rails and spring contacts. */
function socketFn(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), m = Math.max(ax, ay), r = Math.hypot(x, y);
  steel(o, .16, .55); coat(o, [.03, .036, .042], 1, .95); o.h = -.12;
  const wall = m - .482; if (wall > -.02) { o.h = -.12 + .19 * clamp((wall + .02) / .02); steel(o, .1, .5); }
  if (wall < -.02) {
    if (Math.min(Math.abs(ax - .27), Math.abs(ay - .27)) < .035) { o.h += .03; steel(o, .22, .45); }
    if (ax > .34 && ay < .1 || ay > .34 && ax < .1) { o.h = -.05; col(o, .8, .38, .17, 1, .35); o.p = 0; }
    if (r < .19) { o.h = -.12 + rise(r - .19, .02, .05); steel(o, .3, .35); }
    if (r < .11) { o.h = -.07 + rise(r - .11, .012, .06); steel(o, .55, .16); }
    if (Math.min(ax, ay) < .014 && r < .1) o.h -= .03;
    for (let k = 0; k < 6; k++) bolt(o, x, y, Math.cos(k * TAU / 6) * .15, Math.sin(k * TAU / 6) * .15, .014, -.07);
  }
}
/* One clamp finger for the bottom right corner: (0, 0) is the corner where four tiles meet, it reaches up and left. */
function fingerFn(x, y, o) {
  const u = -(x + y) * .707, v = (x - y) * .707, wide = .052 - .1 * Math.max(0, u - .12), e = Math.max(Math.abs(v) - wide, u - .235, -u - .02);
  o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .016, .15); steel(o, .15, .42);
  if (u > .165) coat(o, YEL, 1, 1.15); if (Math.abs(u - .16) < .006) o.h -= .012; if (Math.abs(v) < .012 && u > .05 && u < .14) { o.h -= .03; col(o, .05, .05, .05, 0, .8); }
}
function hubFn(x, y, o) {
  const r = Math.hypot(x, y); o.a = .5 - (r - .088) * RES; if (o.a <= 0) return; o.h = .12 + rise(r - .088, .016, .05); steel(o, .12, .45); bolt(o, x, y, 0, 0, .047, .17, .26);
}
/* Half of a coupling, the upper one for a line that runs left to right; its lower edge closes on the bar. */
function jawFn(x, y, o) {
  const e = sdBox(x, y, .078, .046, .012); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .05 + rise(e, .014, .1); steel(o, .15, .4);
  if (y > .02) { col(o, .93, .42, .18, 1, .25); o.h -= .012; } if (Math.abs(Math.abs(x) - .045) < .007 && y < .015) o.h -= .02; bolt(o, x, y, 0, -.012, .014, .15);
}
function bracketFn(x, y, o) {
  const ax = Math.abs(x), ay = Math.abs(y), e = Math.max(sdBox(x, y, .505, .505, .05), -sdBox(x, y, .325, .325, .03), .165 - Math.min(ax, ay));
  o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .06 + rise(e, .02, .13); steel(o, .36, .34); hazard(o, (x + y * Math.sign(x * y)) * 4.6 + .2, .9);
  if (e > -.022) o.p *= .15; bolt(o, ax, ay, .425, .425, .036, .19, .5);
}
const holeAt = (x, y, n, r, s, t = 0) => { let b = 9; for (let k = 0; k < n; k++) { const a = k / n * TAU + t; b = Math.min(b, Math.hypot(x - Math.cos(a) * r, y - Math.sin(a) * r) - s); } return b; };
function sawBedFn(x, y, o) {
  const e = Math.max(sdBox(x, y, .47, .47, .02), (Math.abs(x) + Math.abs(y) - .805) * .707), r = Math.hypot(x, y); o.a = .5 - e * RES; if (o.a <= 0) return;
  o.h = rise(e, .026, .11); steel(o, .2, .42); coat(o, [.03, .031, .035], 1, 1.05);
  if (r < .445 && r > .41) { o.h = Math.max(o.h, .125); steel(o, .13, .45); }
  if (r < .41) { o.h = .11 - .15 * clamp((.41 - r) / .02); steel(o, .1, .5); o.p = 0; }
}
const TEETH = 14, sawEdge = a => { const t = ((a / TAU * TEETH) % 1 + 1) % 1; return .405 - .075 * t ** .8; };
function sawFn(x, y, o) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), e = Math.max((r - sawEdge(a)) * .8, -holeAt(x, y, 5, .225, .042, .3), -(Math.abs(((a / TAU * 7) % 1 + 1) % 1 - .5) * r * .9 - .006 + (r > .27 ? 0 : 9)));
  o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .02, .035); const ring = noise(r * 95, 0, 4); steel(o, .11 + .05 * ring, .42); o.h += .002 * ring;
  if (r > .345) steel(o, .4, .3); if (r < .15) { o.h = .035 + rise(r - .15, .02, .03); steel(o, .08, .5); } if (r < .15) for (let k = 0; k < 5; k++) bolt(o, x, y, Math.cos(k * TAU / 5) * .115, Math.sin(k * TAU / 5) * .115, .015, .065);
}
/* The generator on the left: a ribbed housing with copper windings showing, its output bar to the right. */
function generatorFn(x, y, o) {
  const e = sdBox(x, y, .29, .54, .06); o.pd = Math.hypot(x, y); o.a = .5 - e * RES; if (o.a <= 0) return;
  const cyl = Math.sqrt(Math.max(0, 1 - (x / .3) ** 2)); o.h = Math.min(rise(e, .03, .16), .16) + .14 * cyl; steel(o, .3, .36); coat(o, YEL, 1, 1.02);
  const ay = Math.abs(y); if (ay > .27 && ay < .46) { const t = ((ay - .27) / .038) % 1; o.h -= .05 * sstep(.3, .5, Math.abs(t - .5) * 1.0 + .12); coat(o, [.06, .07, .078], 1, 1); }
  if (ay < .22) { o.h = .1 + .16 * cyl; steel(o, .4, .28); }
  if (ay < .175 && Math.abs(x) < .235) { const w = ((x + y * .35) / .036 % 1 + 1) % 1; o.h = .06 + .12 * cyl + .02 * Math.sin(w * Math.PI); col(o, .9, .37, .14, 1, .3); if (w < .12) col(o, .03, .02, .02, 0, .8); }
  if (Math.abs(y) < .1 && x > .1) { o.h = .3; steel(o, .36, .3); } if (Math.abs(y) < .058 && x > .13) { o.h = .27; col(o, .93, .42, .18, 1, .25); }
  for (const by of [-.5, .5]) for (const bx of [-.21, .21]) bolt(o, x, y, bx, by, .026, o.h, .3);
}
/* The reactor on the right: a round vessel with magnets round a window. */
function reactorFn(x, y, o) {
  const r = Math.hypot(x, y), e = Math.min(r - .335, sdBox(x, y, .29, .54, .06)); o.pd = r; o.a = .5 - e * RES; if (o.a <= 0) return;
  o.h = rise(e, .03, .14); steel(o, .3, .36); coat(o, YEL, 1, 1.03); const ay = Math.abs(y);
  if (ay > .37 && ay < .5 && Math.abs(x) < .2) { const t = ((x + .2) / .05) % 1; if (t > .3) { o.h -= .06; col(o, .03, .03, .035, 0, .9); o.p = 0; } }
  if (r < .325) { o.h = .15 + rise(r - .325, .025, .07); steel(o, .34, .3); }
  const k = Math.round(Math.atan2(y, x) / TAU * 8) / 8 * TAU, u = x * Math.cos(k) + y * Math.sin(k), v = -x * Math.sin(k) + y * Math.cos(k), b = sdBox(u - .252, v, .045, .052, .01);
  if (b < 0) { o.h = .22 + rise(b, .015, .05); const t = (v / .021 % 1 + 1) % 1; col(o, .92, .4, .16, 1, .3); if (t < .2) col(o, .05, .03, .02, 0, .8); }
  if (r < .19) { o.h = .22 + rise(r - .19, .015, .04); steel(o, .5, .2); }
  if (r < .16) { o.h = .1 + .12 * Math.sqrt(1 - (r / .16) ** 2) * .5; col(o, .012, .02, .035, 0, .08); }
  if (x < -.2 && ay < .058) { o.h = .27; col(o, .93, .42, .18, 1, .25); }
}
const rotorFn = (x, y, o) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), v = ((a / TAU * 3 + r * 1.6) % 1 + 1) % 1; o.a = Math.min(.5 - (r - .15) * RES, .5 - (Math.abs(v - .5) * r * 2 - .055) * RES); if (r < .05) o.a = 1; if (o.a <= 0) return; o.h = .03; steel(o, .4, .3); };
/* The chassis round the grid: beams above and below, pipes down the sides. */
function chassisFn(n, signs) {
  const g = n / 2;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), in0 = sdBox(x, y, g, g); if (in0 < -.02) { o.a = 0; return; }
    const e = Math.max(sdBox(x, y, g + .69, g + .5, .03), (ax + ay - 2 * g - 1.03) * .707); o.a = .5 - e * chassisFn.res; if (o.a <= 0) return;
    o.h = rise(e, .035, .17); steel(o, .3, .4); coat(o, [.05, .062, .07], 1, .98);
    if (in0 < .055) { o.h = .1 + .05 * clamp(in0 / .02); steel(o, .16, .42); return; }
    if (in0 < .07) { o.h -= .03; return; }
    if (ay > g) {
      const v = ay - g; if (Math.abs(v - .1) < .006 || Math.abs(v - .42) < .006) o.h -= .014;
      if (y > 0 && v > .15 && v < .37 && ax < g - .1) { hazard(o, (x + y) * 2.6, 1.08); o.h += .004; }
      if (y < 0 && v > .15 && v < .37) { if (signs(x, y + g + .26) > .5) coat(o, [.55, .56, .54], .9, 1.05); const u = ax - (g - .55); if (u > 0 && u < .8) { const t = (u / .08) % 1; if (t > .45) { o.h -= .05; col(o, .02, .02, .025, 0, .9); o.p = 0; } } }
      const k = Math.round(x * 2) / 2; if (y > 0 && ax > g - .05) bolt(o, x, y, k, Math.sign(y) * (g + .26), .038, .17, k); else if (ax < g - .02) bolt(o, x, y, Math.round(x * 2 + .5) / 2 - .25, Math.sign(y) * (g + (y > 0 ? .455 : .455)), .02, .17, k);
    } else {
      const w = ax - g; o.h = .06; coat(o, [.028, .034, .04], 1, .9); if (w > .62) { o.h = .17; coat(o, [.05, .062, .07], 1, 1); }
      for (const [at, r, c] of [[.2, .085, [.055, .07, .08]], [.42, .11, [.36, .055, .02]]]) { const d = Math.abs(w - at); if (d < r) { o.h = .04 + Math.sqrt(r * r - d * d) * 1.15; steel(o, .3, .4); coat(o, c, 1, 1.0); } }
      const f = Math.abs(y - Math.round(y)); if (f < .06 && w < .6 && w > .08) { o.h = .16 + rise(f - .06, .015, .03); steel(o, .32, .35); for (const b of [.1, .31, .57]) bolt(o, x, y, Math.sign(x) * (g + b), Math.round(y), .02, .19); }
    }
  };
}

/* ---- the machine hall: marched in 3D once, small, as it is out of focus ---- */
const seg3 = (x, y, z, a, b, r) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - r; };
const box3 = (x, y, z, a, b, c) => { const u = Math.abs(x) - a, v = Math.abs(y) - b, w = Math.abs(z) - c; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0); };
let hit = 0;
function hallD(x, y, z) {
  const X = Math.abs(x), bay = Math.floor(z / 7), zr = z - bay * 7 - 3.5; let d = y; hit = 1;
  const see = (v, id) => { if (v < d) { d = v; hit = id; } };
  see(12 - y, 2); see(7.6 - X, 2);
  see(Math.max(box3(X - 6.7, y - 6, zr, .42, 6, .5), -box3(X - 6.7, y - 6, Math.abs(zr) - .4, .3, 7, .3)), 3);                      // I-beam columns
  see(box3(x, y - 10.4, zr, 7, .5, .22), 3); see(box3(X - 3.6, y - 9.7, 0, .16, .4, 99), 3);                                         // roof beams, crane rails
  see(Math.hypot(X - 6.9, y - 4.6) - .34, 4); see(Math.hypot(X - 6.6, y - 5.5) - .18, 5); see(Math.hypot(X - 5.6, y - 9) - .5, 4);  // pipes along the hall
  see(box3(X - 5.6, y - .7, Math.abs(zr) - 2.2, .8, .7, .8), 3);
  if (X > 1 && X < 6 && y < 6) { const s = x > 0 ? 1 : -1, w = hash(bay, s, 3) * 1.2 - .6, e = [3.5, 4 + w, .2 + w], f = [2.1, 3.1 + w, -.7]; see(seg3(X, y, zr, [4.5, 0, 0], [4.5, .9, 0], .62), 3); see(seg3(X, y, zr, [4.5, 1, 0], e, .34), 6); see(seg3(X, y, zr, e, f, .24), 6); see(seg3(X, y, zr, f, [1.9, 2.3 + w, -.8], .13), 3); }
  if (bay === 3) see(box3(x + 1.2, y - 8.9, zr, 1.5, .55, .9), 6);
  return d;
}
const lampD = (x, y, z) => { const zr = z - Math.floor(z / 7) * 7 - 3.5; return Math.hypot(Math.abs(x) - 2.3, y - 9.3, Math.max(0, Math.abs(zr) - 2.3)); };
function march(ox, oy, oz, dx, dy, dz, far, steps, out) {
  let t = .05, haze = 0, id = 0, tube = 0;
  for (let k = 0; k < steps && t < far; k++) {
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, l = lampD(x, y, z), d = hallD(x, y, z); if (l < .11 + t * .002) { tube = 3.2 * Math.exp(-t * .02); break; } const st = Math.max(.03, Math.min(d * .92, .25 + l * .6));
    haze += st * .016 / (.05 + l * l) * Math.exp(-t * .022); if (d < .012 + t * .0012) { id = hit; break; } t += st;
  }
  const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; let r = 0, g = 0, b = 0, nx = 0, ny = 1, nz = 0;
  if (id) {
    const e = .02, d0 = hallD(x, y, z); nx = hallD(x + e, y, z) - d0; ny = hallD(x, y + e, z) - d0; nz = hallD(x, y, z + e) - d0; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    let li = .035; for (const s of [-1, 1]) { const vx = s * 2.3 - x, vy = 9.3 - y, L = Math.hypot(vx, vy); li += Math.max(0, (nx * vx + ny * vy) / L * .85 + .12) * 5.2 / (3 + L * L * .8); }
    const ao = clamp(hallD(x + nx * .5, y + ny * .5, z + nz * .5) * 1.7, .15, 1), grime = .55 + .6 * noise(x * .9 + z * .5, y * .9 + z * .3, 21) * noise(z * 2.1, (x + y) * 2.1, 22) * 1.6;
    const c = {1: [.13, .13, .135], 2: [.12, .135, .15], 3: [.17, .185, .2], 4: [.2, .22, .24], 5: [.5, .13, .05], 6: [.85, .47, .05]}[id]; li *= ao * grime;
    if (id === 1 && Math.abs(Math.abs(x) - 1.55) < .1) { r = .8 * li; g = .46 * li; b = .05 * li; } else { r = c[0] * li; g = c[1] * li; b = c[2] * li; }
  }
  haze += tube; const f = Math.exp(-t * .03), q = .1 * (1 - f); out[0] = r * 1.5 * f + q * .3 + haze * .8; out[1] = g * 1.5 * f + q * .42 + haze * .96; out[2] = b * 1.5 * f + q * .56 + haze * 1.12;
  out[3] = id === 1 ? 1 : 0; out[4] = x; out[5] = z; out[6] = t;
}
function* hall(W, H) {
  const w = 240, h = Math.round(w * H / W), c = canvasOf(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), o = [], m = [], asp = Math.max(1, H / W), k0 = asp > 1 ? .68 : .6 * W / H;
  for (let j = 0, i = 0; j < h; j++) {
    for (let k = 0; k < w; k++, i += 4) {
      let dx = ((k + .5) / w - .5) * 2 * k0, dy = -((j + .5) / h - .27) * 2 * k0 * H / W, dz = 1; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      march(0, 4.3, 1, dx, dy, dz, 90, 110, o);
      if (o[3]) { const wob = (noise(o[4] * 2.5, o[5] * 1.2, 31) - .5) * .05, wet = .22 + .5 * sstep(.4, .7, noise(o[4] * .5 + 7, o[5] * .25, 32)); march(o[4], .03, o[5], dx + wob, -dy, dz, 50, 46, m); for (let r = 0; r < 3; r++) o[r] += m[r] * wet * (.35 + .65 * (1 + dy) ** 3); }
      for (let r = 0; r < 3; r++) im.data[i + r] = toByte(o[r] * .62) + (hash(k, j, r) - .5) * 2; im.data[i + 3] = 255;
    }
    if (j % 6 === 5) yield;
  }
  x.putImageData(im, 0, 0);   // out of focus: the mean of a small ring of shifted copies
  const f = canvasOf(w * 2, h * 2), y = f.getContext('2d'); y.imageSmoothingQuality = 'high';
  for (let k = 0; k < 13; k++) { const a = k * 2.4, d = 1.75 * Math.sqrt(k / 12); y.globalAlpha = 1 / (k + 1); y.drawImage(c, Math.cos(a) * d - 2, Math.sin(a) * d - 2, w * 2 + 4, h * 2 + 4); }
  return f;
}

THEMES.foundry = {
  name: 'Foundry', bend: BEND, motion: {up: .105, turn: .18, down: .09},
  *bake() {
    const P = this.pic, all = (m, o) => [0, 1, 2, 3].map(q => shade(m, env, {...o, q}));
    const font = (x, s, w = 700) => { x.font = `${w} ${s}px "Roboto Condensed","Arial Narrow",sans-serif-condensed,sans-serif`; };
    P.plate = {}; P.lamp = {};
    const sets = {I: [['07', -.24, 0], ['IB', .24, 0]], L: [], T: [['24', -.24, .02]]};
    for (const kind of ['I', 'L', 'T']) for (const style of ['yellow', 'grey']) {
      const marks = stencil(1, 1, x => { font(x, .13); for (const [t, a, b] of sets[kind]) { x.save(); x.translate(a, b); if (style === 'grey' && kind === 'I') x.rotate(Math.PI / 2); x.fillText(style === 'grey' ? {'07': 'B-11', IB: '400V', H3: 'K9', 24: '16'}[t] : t, 0, 0); x.restore(); } });
      const m = makeMap(RES, .98, .98, plateFn(kind, style, marks)); yield;
      P.plate[kind + style] = []; for (let q = 0; q < 4; q++) { P.plate[kind + style].push(shade(m, env, {q})); yield; }
      P.lamp[kind + style] = lamplight(m, ARC1, {hot: [.07, .16, .5], up: .16, reach: .15, power: 1.5}); yield;
    }
    for (const kind of ['I', 'L', 'T']) { P['spill' + kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .8, out); return [...ARC, .62 * Math.exp(-d * d * 13) * sstep(.5, .2, out)]; }); }
    yield; P.socket = shade(makeMap(RES, 1, 1, socketFn), env); yield;
    P.finger = all(makeMap(RES, .5, .5, fingerFn)); P.hub = shade(makeMap(RES, .2, .2, hubFn), env); P.jaw = all(makeMap(RES, .18, .12, jawFn)); yield;
    P.bracket = shade(makeMap(RES, 1.04, 1.04, bracketFn), env); yield;
    P.frost = [1, 2, 3].map(k => paint(RES, 1, 1, (x, y) => {
      const e = -sdBox(x, y, .49, .49, .05), a = noise(x * 5 + 40, y * 5 + 40, k), rid = 1 - Math.abs(2 * noise(x * 13 + a * 5 + 40, y * 13 - a * 4 + 40, k + 4) - 1), fine = 1 - Math.abs(2 * noise(x * 31 + a * 6 + 60, y * 31 + 60, k + 9) - 1);
      const cr = .55 * rid ** 3 + .45 * fine ** 3, reach = .15 + .2 * a, ice = 1 - sstep(0, reach, e - .09 * cr), v = .1 + .08 * a + ice * (.3 + .5 * cr), l = .72 + .28 * cr;
      return [205 * l, 228 * l, 250 * l, sstep(0, .03, e) * Math.min(.9, v)];
    })); yield;
    const bed = makeMap(RES, .98, .98, sawBedFn), saw = makeMap(RES, .86, .86, sawFn); P.bed = shade(bed, env); P.bedRed = lamplight(bed, [1.9, .02, .012], {at: [0, 0], up: .12, reach: .17, power: 1.2}); yield;
    P.saw = shade(saw, env, {flat: true, sun: .9}); P.sawRed = lamplight(saw, [1.7, .02, .012], {at: [0, 0], up: .2, reach: .085, power: 1.5}); yield;
    P.blur = paint(RES, .86, .86, (x, y) => { const r = Math.hypot(x, y), v = 48 + 40 * noise(r * 90, 1, 4); return [v, v * 1.02, v * 1.06, sstep(.405, .33, r) * sstep(.1, .16, r) * .92]; });
    P.dusk = paint(80, .86, .86, (x, y) => [70, 0, 4, .62 * sstep(.42, .36, Math.hypot(x, y))]);
    P.sheen = paint(RES, .86, .86, (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x) + 2.2, v = Math.abs(Math.cos(a)) ** 22 + .5 * Math.abs(Math.cos(a + 1.2)) ** 30; return [214, 230, 250, v * .34 * sstep(.385, .33, r) * sstep(.14, .17, r)]; }); yield;
    const gen = makeMap(RES, .62, 1.14, generatorFn), rea = makeMap(RES, .7, 1.14, reactorFn);
    P.gen = shade(gen, env); P.genLit = lamplight(gen, ARC1, {at: [0, 0], up: .34, reach: .22, power: 1.8}); yield;
    P.rea = shade(rea, env); P.reaLit = lamplight(rea, ARC1, {at: [0, 0], up: .34, reach: .24, power: 2.4}); yield;
    P.rotor = shade(makeMap(RES, .34, .34, rotorFn), env, {flat: true});
    P.shadow = paint(60, 1.7, 1.7, (x, y) => [0, 0, 0, .8 * sstep(.2, -.14, sdBox(x, y, .46, .46, .1))]);
    P.under = paint(80, 1.2, 1.2, (x, y) => [0, 0, 0, .75 * sstep(.05, -.04, sdBox(x, y, .47, .47, .08))]);
    P.hex = shade(makeMap(RES, .4, .4, (x, y, o) => { const e = sdHex(x, y, .15); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .03, .08); steel(o, .4, .28); if (sdHex(x, y, .09) < 0) { o.h = .05; col(o, .02, .03, .04, 0, .3); } }), env); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted; if (this.hallFor !== W + 'x' + H) { this.hallC = yield* hall(W, H); this.hallFor = W + 'x' + H; this.tintFor = null; }
    chassisFn.res = Math.min(RES, cs * D);
    const signs = stencil(n, .4, x => { x.font = '700 .15px "Roboto Condensed","Arial Narrow",sans-serif-condensed,sans-serif'; x.letterSpacing = '.03px'; x.fillText('DANGER  HIGH VOLTAGE', 0, 0); }, 120); yield;
    const key = n + ',' + chassisFn.res; if (this.chFor !== key) { const m = makeMap(chassisFn.res, n + 1.44, n + 1.06, chassisFn(n, signs)); yield; this.ch = shade(m, env); this.chFor = key; } F.chassis = this.ch; yield;
    // the gauge above: a steel panel with a long window for the lamp and three small ones for the words, in 40 px units
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .14, .13), sdBox(x + w / 2 - 1.12, y - .22, .7, .27, .06), sdBox(x, y - .22, 1.05, .27, .06), sdBox(x - w / 2 + 1.12, y - .22, .82, .27, .06));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => {
      const e = Math.max(sdBox(x, y, w / 2 - .02, h / 2 - .02, .05), (Math.abs(x) + Math.abs(y) - w / 2 - h / 2 + .2) * .707), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return;
      o.h = rise(e, .05, .14); steel(o, .3, .4); coat(o, [.05, .062, .07], 1, .98); if (s < .055) { o.h += .02; steel(o, .34, .32); } if (s < 0) { o.h = .16 - .14 * clamp(-s / .03); col(o, .012, .015, .018, 0, .25); }
      for (const sx of [-1, 1]) for (const by of [-.4, .42]) bolt(o, x, y, sx * (w / 2 - .2), by, .055, .14, by);
    }), env); this.U = U; yield;
  },

  ground(g, {W, H, depth, now, still, sinceCrack}) {
    const step = Math.round(depth * 24), key = this.hallFor + step + D;
    if (this.tintFor !== key) {   // cold blue at first, deep violet by grid 13
      this.tintFor = key; const c = this.tint = canvasOf(W * D, H * D), x = c.getContext('2d'), d = step / 24, hue = d < .5 ? lerp(206, 236, d * 2) : lerp(236, 268, d * 2 - 1);
      x.imageSmoothingQuality = 'high'; x.drawImage(this.hallC, 0, 0, c.width, c.height);
      x.globalCompositeOperation = 'color'; x.globalAlpha = .34; x.fillStyle = `hsl(${hue},45%,50%)`; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .42; x.fillStyle = `hsl(${hue},75%,30%)`; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1;
    }
    g.drawImage(this.tint, 0, 0, W, H); g.save(); g.globalCompositeOperation = 'lighter';
    if (!still) {
      for (const [px, py, r, a, sp] of [[.2, .2, .7, .1, .07], [.85, .3, .6, .08, .05], [.5, .82, .8, .07, .06]]) glow(g, W * (px + .12 * Math.sin(now * sp + px * 9)), H * (py + .03 * Math.sin(now * sp * 1.4)), W * r, [90, 120, 180], a, W * r * .34);   // drifting haze
      const w = Math.floor(now / 5.3), t = now - w * 5.3, on = t < 1.5 && hash(Math.floor(now * 22), w, 4) > .35 ? 1 : 0;   // a welder somewhere far down the hall
      if (on) { const sx = W * (hash(w, 1, 9) < .5 ? .37 : .63), sy = H * .3; glow(g, sx, sy, 34, [150, 190, 255], .5); glow(g, sx, sy, 7, WHITE, .9); }
    }
    if (sinceCrack < 2) glow(g, W / 2, H * .42, W * 1.1, ARC, .34 * (1 - sinceCrack / 2) ** 2, H * .7);   // the finished grid lights the hall
    g.restore();
  },

  /* chassis, resting tiles, couplings */
  still(g, {X, Y, cs, n, x0, y0, tiles, links, s, H}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = cs * .4 * D; g.shadowOffsetY = cs * .15 * D; g.fillStyle = '#0a0c0f'; g.fillRect(cx - (n / 2 + .5) * cs, cy - (n / 2 + .4) * cs, (n + 1) * cs, (n + .8) * cs); g.restore();
    put(g, this.fitted.chassis, cx, cy, cs);
    tiles.forEach((t, i) => put(g, P.socket, X(i), Y(i), cs));
    tiles.forEach((t, i) => {
      if (t.busy) return; put(g, P.under, X(i), Y(i) + cs * .015, cs);
      if (!t.kind) put(g, P.bed, X(i), Y(i), cs); else this.plate(g, t, X(i), Y(i), cs);
    });
    // a large, slow change of light over the whole machine, so the tiles do not all shine alike
    const f = g.createLinearGradient(x0, y0 - cs, x0 + n * cs * .5, y0 + (n + 1) * cs); f.addColorStop(0, 'rgba(190,215,255,.13)'); f.addColorStop(.35, 'rgba(120,140,170,0)'); f.addColorStop(1, 'rgba(0,2,8,.36)');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = f; g.fillRect(x0 - cs, y0 - cs, (n + 2) * cs, (n + 2) * cs); g.restore();
    for (const l of links) { const u = l.shut * l.shut * (3 - 2 * l.shut), o = lerp(.142, .046, u) * cs, x = x0 + l.x * cs, y = y0 + l.y * cs; if (l.across) { put(g, P.jaw[0], x, y - o, cs); put(g, P.jaw[2], x, y + o, cs, {rot: Math.PI}); } else { put(g, P.jaw[1], x + o, y, cs, {rot: Math.PI / 2}); put(g, P.jaw[3], x - o, y, cs, {rot: -Math.PI / 2}); } }
    tiles.forEach((t, i) => { if (!t.busy) this.fingers(g, t, X(i), Y(i), cs); });
    for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) put(g, P.hub, x0 + c * cs, y0 + r * cs, cs);
    put(g, P.gen, x0 - .33 * cs, y0 + (s.grid.r0 + .5) * cs, cs); put(g, P.rea, x0 + (n + .33) * cs, y0 + (s.grid.r1 + .5) * cs, cs);
  },
  key: t => t.kind + (t.v < .42 ? 'yellow' : 'grey'),
  /* A plate at rest or on its way round: the light stays put while it turns, so two pictures lit for either end are mixed. */
  plate(g, t, x, y, cs, scale = 1) {
    const set = this.pic.plate[this.key(t)], u = t.part ? turning(t.part) : 0, q = t.rot % 4, rot = (t.rot + u) * Math.PI / 2;
    put(g, set[q], x, y, cs, {rot, scale}); if (u > 0) put(g, set[(q + 1) % 4], x, y, cs, {rot, scale, a: u});
  },
  fingers(g, t, x, y, cs) {
    const out = sstep(0, .7, t.lift) * .115 * cs;
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], q) => put(g, this.pic.finger[q], x + a * (cs / 2 + out * .707), y + b * (cs / 2 + out * .707), cs, {rot: q * Math.PI / 2}));
  },

  live(g, v, dt) {
    const {X, Y, cs, n, x0, y0, tiles, s, now, still, coreGlow, sinceArmed, sinceLost, sinceCrack} = v, P = this.pic, gx = x0 - .33 * cs, gy = y0 + (s.grid.r0 + .5) * cs, rx = x0 + (n + .33) * cs, ry = y0 + (s.grid.r1 + .5) * cs;
    const flick = still ? 1 : .86 + .14 * noise(now * 19, 0, 2) + .1 * noise(now * 47, 3, 2), dying = s.end ? clamp(1 - sinceLost / .9) * (hash(Math.floor(now * 30), 1, 1) > .4 ? 1 : .2) : 1, surge = 1 + .8 * clamp(1 - sinceCrack / .8);
    // steel lit by its own line
    tiles.forEach((t, i) => { if (t.lit <= 0 || !t.kind || t.busy) return; const a = t.lit * flick * dying, rot = t.rot % 4 * Math.PI / 2; put(g, P.lamp[this.key(t)], X(i), Y(i), cs, {rot, a, add: true}); put(g, P['spill' + t.kind], X(i), Y(i), cs, {rot, a: a * .42 * surge, add: true}); });
    // the generator always runs
    const hum = still ? .8 : .72 + .28 * Math.sin(now * 9) * Math.sin(now * 2.3); put(g, P.genLit, gx, gy, cs, {a: .75 * hum, add: true});
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, gx - cs * .02, gy, cs * .34, ARC, .4 * hum);
    if (!still) for (let k = 0; k < 3; k++) { const u = (now * 1.3 + k / 3) % 1; glow(g, gx + (u - .5) * cs * .44, gy, cs * .07, WHITE, .6 * Math.sin(u * Math.PI), cs * .2); } g.restore();
    // the reactor: dark until the line reaches it, then its rotor runs up
    this.spin = (this.spin || 0) + dt * (still ? 0 : .6 + 22 * coreGlow); put(g, P.rotor, rx, ry, cs, {rot: this.spin, a: .8});
    if (coreGlow > 0) put(g, P.reaLit, rx, ry, cs, {a: coreGlow * flick, add: true});
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, rx, ry, cs * .2, ARC, .22 + .1 * (still ? 0 : Math.sin(now * 2)) + .7 * coreGlow); glow(g, rx, ry, cs * (.75 + .5 * (surge - 1)), ARC, .75 * coreGlow); glow(g, rx, ry, cs * .16, WHITE, coreGlow);
    if (sinceCrack < .9 && !still) { const u = sinceCrack / .9, r = cs * (.4 + 7 * u); g.beginPath(); g.rect(x0 - .69 * cs, y0 - .5 * cs, (n + 1.38) * cs, (n + 1) * cs); g.clip(); const f = g.createRadialGradient(rx, ry, Math.max(0, r - cs * 1.5), rx, ry, r + cs * .3); f.addColorStop(0, rgba(ARC, 0)); f.addColorStop(.75, rgba(ARC, .42 * (1 - u))); f.addColorStop(.86, rgba(WHITE, .5 * (1 - u))); f.addColorStop(1, rgba(ARC, 0)); g.fillStyle = f; g.fillRect(0, 0, v.W, v.H); }
    g.restore();
    if (dying > 0) this.arcs(g, v, dying * flick, surge);
    // black ICE: the saw runs up while it arms
    const arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 1, beat = still ? .7 : .5 + .5 * Math.sin(now * (arming ? 13 : 3.2)), hot = clamp((arming ? .2 + .6 * beat * power : .72 + .2 * beat) + clamp(1 - sinceArmed / .5) * .5 + (s.end ? clamp(1 - sinceLost / 1.5) : 0));
    this.saw = (this.saw || 0) + dt * (still ? 0 : 1 + 15 * power * power);
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), fast = still ? 0 : sstep(.35, .9, power) * .42;
      put(g, P.bedRed, x, y, cs, {a: hot, add: true}); put(g, P.saw, x, y, cs, {rot: this.saw + i}); put(g, P.blur, x, y, cs, {a: fast}); put(g, P.sheen, x, y, cs, {add: true}); put(g, P.dusk, x, y, cs, {a: .3 + .5 * hot}); put(g, P.sawRed, x, y, cs, {rot: this.saw + i, a: hot, add: true});
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .62, [200, 0, 6], .5 * hot); glow(g, x, y, cs * .2, [255, 14, 12], hot); glow(g, x, y, cs * .07, [255, 190, 170], hot); g.restore();
    });
    // locked ICE: a striped steel clamp, and frost
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i);
      if (s.grid.cells[i].lock) { const u = still ? 1 : clamp((now - t.lockAt) / .16), grow = still ? 1 : sstep(.1, 1, now - t.lockAt); put(g, P.frost[i % 3], x, y, cs, {a: grow * (1 - .6 * held)}); const j = held && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * held : 0; put(g, P.bracket, x + j, y, cs, {scale: lerp(1.5, 1, u * u) + .05 * held, a: u}); }
      else if (!still && now - t.brokeAt < .4) { const u = (now - t.brokeAt) / .4; put(g, P.bracket, x, y, cs, {scale: 1 + .5 * u, a: (1 - u) ** 2, rot: .15 * u}); put(g, P.frost[i % 3], x, y, cs, {scale: 1 + .15 * u, a: (1 - u) ** 2}); }
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [w, a] of [[.2, .16], [.12, .3], [.05, 1]]) { g.strokeStyle = rgba(s.breakers ? [255, 196, 120] : RED, a); g.lineWidth = cs * w; g.beginPath(); g.arc(x, y, cs * .68, -Math.PI / 2, -Math.PI / 2 + TAU * held); g.stroke(); } g.restore(); }
    });
    // tiles in the air, above everything, and their open clamps under them
    tiles.forEach((t, i) => { if (!t.busy) return; this.fingers(g, t, X(i), Y(i), cs); for (const a of [-.5, .5]) for (const b of [-.5, .5]) put(g, P.hub, X(i) + a * cs, Y(i) + b * cs, cs); });
    tiles.forEach((t, i) => {
      if (!t.busy) return; const x = X(i), y = Y(i), h = sstep(0, 1, t.lift); put(g, P.shadow, x + cs * .1 * h, y + cs * .17 * h, cs, {a: .35 + .55 * h, scale: 1 + .06 * h}); this.plate(g, t, x, y - cs * .05 * h, cs, 1 + .13 * h);
    });
  },
  /* The arc: a few strands that jump about the copper, the same shift where two tiles meet. */
  arcs(g, v, a, surge) {
    const {cs, now, still, x0, y0, s, n, coreGlow} = v, runs = liveRuns(v); if (!runs.length) return;
    runs.unshift([[x0 - .16 * cs, y0 + (s.grid.r0 + .5) * cs], [x0, y0 + (s.grid.r0 + .5) * cs]]); if (coreGlow > 0) runs.push([[x0 + n * cs, y0 + (s.grid.r1 + .5) * cs], [x0 + (n + .2) * cs, y0 + (s.grid.r1 + .5) * cs]]);
    const f = still ? 3 : now * 17, k = Math.floor(f), u = sstep(0, 1, f - k), strand = (seed, amp) => {
      const p = new Path2D(), wob = (x, y, q) => { const i = Math.round(x * 2), j = Math.round(y * 2); return (lerp(hash(i, j, seed + q + k * 7), hash(i, j, seed + q + k * 7 + 7), u) - .5) * amp * cs; };
      for (const r of runs) r.forEach(([x, y], i) => { const c = [x + wob(x, y, 1), y + wob(x, y, 2)]; i ? p.lineTo(...c) : p.moveTo(...c); }); return p;
    };
    const base = new Path2D(); for (const r of runs) r.forEach((p, i) => i ? base.lineTo(...p) : base.moveTo(...p));
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.lineCap = 'round';
    const line = (p, w, c, al) => { g.lineWidth = w * cs; g.strokeStyle = rgba(c, clamp(al * a)); g.stroke(p); };
    for (const [w, al] of [[.3, .04], [.2, .06], [.12, .08]]) line(base, w * (.8 + .2 * surge), ARC, al * surge);
    const A = strand(1, .1), B = strand(90, .21), C = strand(300, .13); line(A, .075, ARC, .3); line(A, .03, WHITE, 1); line(B, .035, ARC, .4); line(B, .013, WHITE, .75); line(C, .016, WHITE, .7);
    g.restore();
  },

  hud(g, {W, s, x0, y0, n, cs, words, now, still}) {
    const cx = W / 2, F = '"Roboto Condensed","Arial Narrow",sans-serif-condensed,sans-serif', left = sec(s.clock), low = left <= T.beatFrom, w = W - 12 - .84 * this.U - 8, x = cx - w / 2, y = 6 + 26 - .37 * this.U;
    put(g, this.fitted.gauge, cx, 32, this.U);
    const c = low ? [255, 70, 56] : [255, 178, 66], k = low && !still ? .7 + .3 * Math.sin(now * 9) : 1, len = w * left / T.clockMax;   // the poison: a lamp that burns down
    g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; for (const [t, a, q] of [[9, .22, c], [6, .55, c], [2.4, .95, c.map(v => Math.round(lerp(v, 255, .65)))]]) { g.lineWidth = t; g.strokeStyle = rgba(q, a * k); g.beginPath(); g.moveTo(x + 4, y); g.lineTo(x + Math.max(4.1, len - 4), y); g.stroke(); } g.restore();
    const say = (t, x, y, size, c, al = 'center') => { g.font = `700 ${size}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); }, ty = 32 + .22 * this.U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * this.U, ty, 17, low ? '#ff6a58' : '#ffd08a'); say('GRID ' + s.grid.number, cx, ty, 15, '#c3d0dc');
    for (let i = 0; i < T.breakersMax; i++) { const hx = W - 6 - 1.12 * this.U + (1 - i) * 19, on = i < s.breakers; put(g, this.pic.hex, hx, ty - 1, 46, {a: on ? 1 : .5}); if (on) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, hx, ty - 1, 12, [150, 215, 255], .7); glow(g, hx, ty - 1, 5, WHITE, .9); g.restore(); } }
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { g.save(); g.shadowColor = '#000'; g.shadowBlur = 8 * D; say(t, cx, y, size, c); g.restore(); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 17, '#ff7a6a'); tell('Tap to try this grid again', my + 21, 14, '#c3d0dc'); } else if (s.mode === 'card') tell(words, my, 18, '#eaf3ff'); else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#ff6a58');
  },

  landed(i, {X, Y, cs}) { for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) spray(X(i) + a * cs * .42, Y(i) + b * cs * .42, 3, {speed: 75, col: WARM, life: .26, size: .8, dir: Math.atan2(b, a), fan: 1.6}); },
  joined(l, {x0, y0, cs, lit}) { if (lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b)) spray(x0 + l.x * cs, y0 + l.y * cs, 9, {speed: 110, col: ARC, life: .34}); },
  crept(i, {X, Y, cs}) { spray(X(i), Y(i), 14, {speed: 120, col: [190, 225, 255], life: .4}); },
  broke(i, {X, Y, cs}) { spray(X(i), Y(i), 26, {speed: 190, col: [190, 225, 255], life: .55}); spray(X(i), Y(i), 12, {speed: 150, col: WARM, life: .4}); },
  cracked({x0, y0, n, cs, s, lit, X, Y}) { spray(x0 + (n + .33) * cs, y0 + (s.grid.r1 + .5) * cs, 40, {speed: 230, col: [170, 210, 255], life: .8}); for (const i of lit.keys()) spray(X(i), Y(i), 5, {speed: 120, col: ARC, life: .5}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 46, {speed: 260, col: [255, 110, 70], life: .8, size: 1.2}); }); },
};
