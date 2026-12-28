/* PROTOTYPE, throwaway. Theme "Network" (README 11.8): wafers of circuits in one switch chassis, a ribbon of five light fibres that carries
   data, a turn that takes the wafer apart in three layers, cipher rings of ice, a block of black cubes that glitches, a network port, a
   quantum core, and one huge processor behind it all. The line's colour is open: LINES has three to choose from (?line=). */
const RES = 200, BEND = .34, HALF = .46, CUT = .82, FIB = [-2, -1, 0, 1, 2], GAP = .037, SKY = [96, 176, 255], EMBER = [255, 150, 70], RED = [255, 30, 26], ICE = [176, 222, 255];
const SANS = '"SF Pro Display","Segoe UI",Roboto,system-ui,sans-serif', mod = (v, m = 1) => ((v % m) + m) % m, bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;
/* c: the five fibres. body: the dark colour under them. lamps: what the line throws on its wafer. low: the clock when it runs out. */
const LINES = {
  spectrum: {name: 'Spectrum', c: [[60, 255, 226], [70, 200, 255], [120, 160, 255], [176, 120, 255], [236, 120, 255]], body: [16, 34, 120], lamps: [[50, 235, 225], [80, 130, 255], [180, 90, 255]], low: [255, 176, 60]},
  turquoise: {name: 'Turquoise', c: [[30, 226, 190], [60, 246, 206], [130, 255, 226], [60, 246, 206], [30, 226, 190]], body: [0, 74, 70], lamps: [[24, 235, 190], [40, 245, 205], [24, 225, 200]], low: [255, 176, 60]},
  gold: {name: 'Gold', c: [[255, 178, 40], [255, 204, 80], [255, 228, 130], [255, 204, 80], [255, 178, 40]], body: [104, 52, 0], lamps: [[255, 176, 50], [255, 196, 80], [255, 170, 60]], low: [255, 255, 255]},
};
const LN = () => LINES[ui.line] || LINES.spectrum;
/* A dark room: a long cold lamp above, a violet one at the left, a little blue from below. */
function env(rx, ry, ro, out) {
  const w = .06 + ro * .45, k = 1 - .5 * ro, A = 2.1 * k * bell((ry + .46 + rx * .24) / w), B = .9 * k * bell((rx + .58 - ry * .2) / w), C = .4 * k * bell((ry - .62) / (w * 1.5)), base = .03 + .08 * clamp(.3 - ry * .7);
  out[0] = base * .6 + A * .8 + B * .6 + C * .12; out[1] = base * .9 + A * .94 + B * .5 + C * .4; out[2] = base * 1.4 + A * 1.16 + B * 1.15 + C;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const metal = (o, l = .1, ro = .3) => col(o, l * .74, l * .86, l * 1.12, 1, ro), lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
const square = (x, y, a = HALF, c = CUT) => Math.max(Math.abs(x) - a, Math.abs(y) - a, (Math.abs(x) + Math.abs(y) - c) * .7071);
/* A picture in another colour: its own light and shade, tinted. */
const tints = new Map();
function tinted(p, c) {
  const k = (p.id || (p.id = ++sizedTo.n)) + ':' + c.join(); let t = tints.get(k); if (t) return t;
  const cv = canvasOf(p.c.width, p.c.height), x = cv.getContext('2d'); x.drawImage(p.c, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = rgba(c); x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(p.c, 0, 0);
  t = {c: cv, w: p.w, h: p.h}; tints.set(k, t); return t;
}

/* ---- the line's way across a tile, by its true length: a point and its left-hand side at t = 0..1 ---- */
function along(a, b, t) {
  const A = [SIDE[a][0] * 2, SIDE[a][1] * 2], B = [SIDE[b][0] * 2, SIDE[b][1] * 2];
  if (BACK[a] === b) return [A[0] * (.5 - t), A[1] * (.5 - t), A[1], -A[0]];
  const s = .5 - BEND, q = BEND * Math.PI / 2, l = t * (2 * s + q);
  if (l <= s) return [A[0] * (.5 - l), A[1] * (.5 - l), A[1], -A[0]];
  if (l >= s + q) { const d = BEND + l - s - q; return [B[0] * d, B[1] * d, -B[1], B[0]]; }
  const f = (l - s) / BEND, c = Math.cos(f), n = Math.sin(f), tx = B[0] * n - A[0] * c, ty = B[1] * n - A[1] * c;
  return [(A[0] + B[0]) * BEND - B[0] * BEND * c - A[0] * BEND * n, (A[1] + B[1]) * BEND - B[1] * BEND * c - A[1] * BEND * n, -ty, tx];
}

/* ---- a wafer in three layers: carrier, circuits, fibres. They lie on one another at rest and come apart in the air. ---- */
const LEVEL = {base: .02, face: .07, line: .1};
function carrierFn(x, y, o) {
  const e = square(x, y); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .03, LEVEL.base + .02); metal(o, .13, .28); if (e < -.045) { o.h = LEVEL.base; metal(o, .05, .5); const u = Math.abs(mod(x / .083 + .5) - .5), v = Math.abs(mod(y / .083 + .5) - .5); if (Math.max(u, v) < .27) { o.h += .012; col(o, .34, .2, .07, 1, .3); } }
}
let traces = null, die = null;
function drawTraces(x) {   // tracks that run straight and turn by 45 degrees, each ending in a pad
  x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#fff';
  for (let k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2);
    for (let i = 0; i < 9; i++) { const u = -.42 + i * .029, a = .05 + .03 * i + .03 * hash(k, i, 41), b = .09 + .012 * i, X = u + b, Y = -.44 + a + b, end = Y + .02 + .09 * hash(k, i, 43); x.lineWidth = .009; x.beginPath(); x.moveTo(u, -.45); x.lineTo(u, -.44 + a); x.lineTo(X, Y); x.lineTo(X, end); x.stroke(); x.beginPath(); x.arc(X, end, .0125, 0, TAU); x.fill(); }
    x.restore(); }
}
function dieAt(x, y) {   // a processor's floor plan: the square split again and again
  let a = -.41, b = -.41, c = .41, d = .41, id = 1;
  for (let k = 0; k < 6; k++) { const h = hash(id, k, 77), f = .32 + .36 * hash(id, k, 78); if ((c - a < .13 && d - b < .13) || (k > 3 && h < .3)) break; if (c - a > d - b) { const m = lerp(a, c, f); if (x < m) { c = m; id = id * 2; } else { a = m; id = id * 2 + 1; } } else { const m = lerp(b, d, f); if (y < m) { d = m; id = id * 2; } else { b = m; id = id * 2 + 1; } } }
  return {id, e: Math.min(x - a, c - x, y - b, d - y), x: x - a, y: y - b};
}
function faceFn(kind, v) {
  return (x, y, o) => {
    const e = square(x, y, HALF - .022, CUT - .04), d = wireD(kind, x, y, BEND); o.pd = d; o.a = .5 - e * RES; if (o.a <= 0) return;
    const top = LEVEL.face; o.h = LEVEL.base + rise(e, .012, top - LEVEL.base); col(o, .012, .024, .062, .3, .22);
    if (e > -.03) { metal(o, .17, .24); return; }
    if (d < .128) { o.h = top - .034 * clamp((.128 - d) / .016); col(o, .008, .012, .028, .4, .45); return; }
    if (d < .14) { o.h = top + .008; metal(o, .2, .22); return; }
    if (v) { const t = traces(x, y); const b = dieAt(y, x), h = hash(b.id, 3, 84), u = mod(x / .04 + .5) - .5, w = mod(y / .04 + .5) - .5, dot = sstep(.34, .2, Math.hypot(u, w)); col(o, .008 + .014 * h, .02 + .014 * h, .06 + .03 * h, .5, .26); if (b.e < .006) o.h -= .006; else if (h > .45 && t < .02) { o.h += .008 * dot; col(o, .02 + .07 * dot, .04 + .09 * dot, .09 + .13 * dot, .8, .24); }
      if (t > .02) { o.h = top + .008 * t; col(o, .02 + .05 * t, .04 + .12 * t, .09 + .23 * t, .8, .24); } }
    else {
      const b = dieAt(x, y), h = hash(b.id, 3, 79), g = hash(b.id, 5, 80), down = hash(b.id, 7, 81) < .5, s = mod((down ? b.x : b.y) / .026), q = mod((down ? b.y : b.x) / .07);   // a die shines in several colours at once
      const sheen = .5 + .5 * Math.sin(x * 5 + y * 7 + h * 6); if (b.e < .008) { o.h = top - .008; col(o, .01, .016, .03, .5, .5); }
      else { const l = .05 + .07 * g; col(o, l * lerp(.35, 1.25, h * sheen), l * lerp(1.05, .55, h), l * 2.1, .8, .2); o.h = top + (g > .3 && s < .42 ? -.007 : 0) - (q < .12 ? .004 : 0); }
    }
  };
}
function fibresFn(kind) {
  return (x, y, o) => {
    const d = wireD(kind, x, y, BEND), m = Math.max(Math.abs(x), Math.abs(y)), hub = kind === 'T' ? Math.max(Math.abs(x) - .16, Math.abs(y) - .16, (Math.abs(x) + Math.abs(y) - .24) * .7071) : 9; o.pd = d; o.a = 0; if (m > .485) return;
    if (hub < .004) { o.a = .5 - hub * RES; o.h = LEVEL.line + rise(hub, .018, .035); metal(o, .2, .24); if (hub < -.03) { o.h -= .012; col(o, .02, .03, .07, .6, .14); } if (hub < -.05) { const r = Math.hypot(x, y); o.h += .02 * clamp((.085 - r) / .02); if (r < .085) col(o, .2, .28, .4, .2, .12); } return; }
    if (m > .4 && m < .474 && d < .122) { const e = Math.max(d - .122, m - .474, .4 - m); o.a = .5 - e * RES; o.h = LEVEL.line + rise(e, .014, .034); metal(o, .24, .22); if (Math.abs(m - .437) < .007) { o.h -= .014; metal(o, .05, .5); } return; }
    if (d > .1) return; o.a = .5 - (d - .097) * RES;
    const k = Math.round(d / GAP), f = Math.abs(d - k * GAP), r = GAP / 2; o.h = LEVEL.line - .03 + 1.5 * Math.sqrt(Math.max(0, r * r - f * f)); const c = sstep(r, r * .45, f); col(o, .008 + .13 * c, .014 + .25 * c, .035 + .44 * c, .1, .1); lampOn(o, [90, 150, 255], .05 * c * c);
  };
}
function plugFn(x, y, o) { const ay = Math.abs(y), e = Math.max(Math.abs(x) - .062, ay - .135, (Math.abs(x) + ay - .175) * .7071); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .12 + rise(e, .014, .035); metal(o, .15, .26); if (ay < .1) { const f = Math.abs(ay - Math.round(ay / GAP) * GAP); if (Math.abs(x) < .034) { o.h -= .012; col(o, .02, .03, .06, .4, .3); if (f < .009) { o.h += .01; col(o, .3, .4, .52, .1, .2); } } } }

/* ---- the socket under a wafer: a field of gold pins ---- */
function socketFn(x, y, o) {
  const e = square(x, y, .478, .86); metal(o, .07, .3); o.h = .06; if (e > 0) { const s = 1 - Math.abs(x) - Math.abs(y); if (s < .09) { o.h += rise(s - .09, .02, .02); metal(o, .14, .24); if (s < .035) { o.h -= .012; col(o, .02, .03, .06, .2, .3); } } return; }
  o.h = .06 - .12 * clamp(-e / .012); metal(o, .025, .6); const u = mod(x / .083 + .5) - .5, v = mod(y / .083 + .5) - .5, r = Math.hypot(u, v); if (r < .32 && e < -.05) { o.h += .1 * Math.sqrt(.1024 - r * r); col(o, .5, .3, .1, 1, .24); }
}

/* ---- ICE ---- */
const RINGS = [[.395, .052], [.285, .045], [.183, .04]];
function ringFn(R, w) { return (x, y, o) => { const r = Math.hypot(x, y), d = Math.abs(r - R) - w; o.a = clamp(.5 - d * RES); if (o.a <= 0) return; const n = noise(x * 21 + 9, y * 21 + 5, 51), q = clamp(-d / w); o.h = .16 + .06 * Math.sqrt(q * (2 - q)) + .012 * n; col(o, .1 + .14 * n, .22 + .2 * n, .42 + .24 * n, .1, .14 + .25 * n); o.a *= .3 + .5 * (1 - q) ** 1.5 + .14 * n; }; }
function cubeFn(v) {
  return (x, y, o) => { const e = sdBox(x, y, .078, .078, .012), m = Math.max(Math.abs(x), Math.abs(y)); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .02, .09); col(o, .03, .024, .03, 1, .2); if (e < -.02) { if (v === 1 && Math.abs(m - .036) < .006) o.h -= .012; if (v === 2) { const t = mod(y / .03); if (t < .3 && Math.abs(x) < .045) o.h -= .012; } } if (e > -.012) lampOn(o, RED, .32); };
}
function pitFn(x, y, o) { const e = square(x, y, .45, .8); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 - .17 * clamp(-e / .05); col(o, .05, .04, .05, 1, .32); if (e < -.06 && Math.abs(mod(e / .05) - .5) < .12) o.h -= .02; }

/* ---- start and finish ---- */
function portFn(x, y, o) {   // the face of a network port: eight gold contacts, the notch for the latch, two lamps
  const e = sdBox(x, y, .29, .37, .035); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .03, .15); metal(o, .24, .26);
  const hole = Math.min(sdBox(x + .02, y + .035, .19, .165, .012), sdBox(x + .02, y - .16, .115, .06, .01), sdBox(x + .02, y - .235, .062, .05, .008)); if (hole < .022) { o.h += .012; metal(o, .16, .22); }
  if (hole < 0) { o.h = .15 - .14 * clamp(-hole / .02); col(o, .012, .015, .03, .5, .5); if (y < -.035 && y > -.185) { const t = mod((x + .02) / .042 + .5) - .5; if (Math.abs(t) < .26 && Math.abs(x + .02) < .168) { o.h = .05 + .05 * clamp((-y - .03) / .15); col(o, .95, .6, .2, 1, .2); } } }
  for (const s of [-1, 1]) { const l = sdBox(x + .02 - s * .15, y + .285, .055, .028, .012); if (l < 0) { o.h = .165; col(o, .1, .12, .14, .1, .2); } }
  if (x > .18 && Math.abs(y) < .12) { o.h = .15; if (Math.abs(y) < .1) { const f = Math.abs(Math.abs(y) - Math.round(Math.abs(y) / GAP) * GAP); o.h = .13 + 1.2 * Math.sqrt(Math.max(0, .00034 - f * f)); col(o, .3, .38, .5, .1, .15); } }
}
/* The quantum core, seen from below: gold plates one above the other, loops of cable between them, a chip in the middle. */
function coreFn(x, y, o) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x), box = square(x, y, .35, .58), e = Math.min(box, sdBox(x, y, .25, .47, .03)); o.pd = r; o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .03, .13); metal(o, .13, .28);
  const gold = (l, ro = .24) => col(o, l, l * .66, l * .32, 1, ro);
  if (box > -.012) { const t = mod(x / .06); if (Math.abs(y) > .38 && Math.abs(y) < .44 && Math.abs(x) < .2 && t < .6) { o.h += .014; gold(.4); } return; }
  if (r < .325) { o.h = .1; col(o, .015, .018, .035, .6, .4); }
  if (r < .315 && r > .262) { o.h = .16 + rise(Math.abs(r - .288) - .026, .01, .02); gold(.42); if (mod(a / TAU * 24) < .2) o.h -= .02; }
  if (r < .262 && r > .19) { const t = Math.abs(mod(a / TAU * 20) - .5) * TAU * .226 / 20; if (t < .015) { o.h = .13 + 1.6 * Math.sqrt(Math.max(0, .000225 - t * t)) + .05 * Math.sin((r - .19) / .072 * Math.PI); col(o, .62, .46, .3, 1, .2); } }
  if (r < .19) { o.h = .2 + rise(r - .19, .012, .02); gold(.5); if (r < .176 && r > .14 && mod(a / TAU * 12) < .34) { o.h -= .03; gold(.1, .5); } }
  if (r < .125) { o.h = .2; col(o, .02, .024, .05, .7, .2); const s = square(x, y, .078, .13); if (s < 0) { o.h = .235; col(o, .06, .09, .2, .8, .12); if (Math.abs(mod(x / .032) - .5) > .4 || Math.abs(mod(y / .032) - .5) > .4) o.h -= .01; } }
  if (x < -.22 && Math.abs(y) < .1) { const f = Math.abs(Math.abs(y) - Math.round(Math.abs(y) / GAP) * GAP); if (r > .3) { o.h = .15 + 1.2 * Math.sqrt(Math.max(0, .00034 - f * f)); col(o, .3, .38, .5, .1, .15); } }
}
/* The case: a switch in a rack. Rows of ports' lamps above and below, bundles of fibre in glass down the sides. */
function caseFn(n, res) {
  const g = n / 2;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const e = Math.max(sdBox(x, y, g + .69, g + .5, .05), (ax + ay - 2 * g - 1.02) * .7071); o.a = .5 - e * res; if (o.a <= 0) return; o.h = rise(e, .04, .15); metal(o, .085 + .02 * noise(x * 2, y * 60, 6), .32);
    if (i0 < .04) { o.h = .1 + .05 * clamp(i0 / .03); metal(o, .17, .22); return; }
    if (ay > g) {
      const v = ay - g - .27, len = y < 0 ? Math.min(1.15, g * .5) : 0;
      if (y < 0 && ax < len) { const s = sdBox(x, v, len - .02, .13, .03); if (s < .02) { o.h += .01; metal(o, .16, .22); } if (s < 0) { o.h = .15 - .05 * clamp(-s / .02); col(o, .012, .016, .034, .6, .16); } return; }
      if (ax > g - .1 + (y > 0 ? .1 : 0)) { const q = Math.hypot(ax - g - .33, v); if (q < .07) { o.h += rise(q - .07, .016, .02); metal(o, .2, .22); if (q < .035) o.h -= .03; } return; }
      const t = mod(x / .2) - .5, s = sdBox(t * .2, v, .07, .052, .01); if (s < .012) { o.h += .008; metal(o, .13, .24); } if (s < 0) { o.h = .15 - .05 * clamp(-s / .014); col(o, .01, .012, .024, .5, .4); if (v < -.012 && Math.abs(t * .2) < .05 && mod(t * .2 / .017) < .5) { o.h += .02; col(o, .4, .25, .09, 1, .3); } }
    } else {
      const w = ax - g - .33, s = Math.abs(w) - .19; if (s < .02) { o.h += .01; metal(o, .16, .24); }
      if (s < 0) { const wob = w + .02 * Math.sin(y * 2.1 + (x > 0 ? 1 : 4)), k = Math.round(wob / .045), f = wob - k * .045; o.h = .03 + 1.4 * Math.sqrt(Math.max(0, .00049 - f * f)); const h = hash(k, x > 0 ? 1 : 2, 91); col(o, lerp(.03, .11, h), .07 + .05 * h, .2 + .1 * hash(k, 4, 92), .2, .22); if (k % 3 === 0) lampOn(o, SKY, .05); }
      const f = Math.abs(y - Math.round(y)); if (f < .055 && s < .02) { o.h = .14 + rise(f - .055, .014, .024); metal(o, .15, .22); }
    }
  };
}

/* ---- behind it: one huge processor on a board that runs out of focus, its tracks leaving on all sides ---- */
function board(W, H) {
  const K = 1.5, yh = -.1 * H, F = .325 * H, S = Math.min(W * .235, H * .2), cx = W / 2, at = (u, v) => { const z = Math.max(.12, 1 - .17 * v); return [cx + u * S / z, yh + F / z, 1 / z]; };
  const tracks = [], add = (side, list, reach) => { list.forEach((s, i) => { const o = Math.abs(s), sg = Math.sign(s) || 1, a = 1.12 + .55 * (1 - o) + .06, b = o * reach + .12 * hash(i, side, 61), P = [[s, 1], [s, a], [s + sg * b, a + b], [s + sg * b, a + b + 7]]; if (i % 5 === 2) P[3][1] = a + b + .3 + 2.2 * hash(i, side, 62); tracks.push(P.map(([p, q]) => side === 0 ? [p, q] : side === 1 ? [q * 1.0, p] : side === 2 ? [p, -q] : [-q, p])); }); };
  const row = (n, w) => Array.from({length: n}, (_, i) => (i / (n - 1) * 2 - 1) * w); add(0, row(28, .92), 1.5); add(1, row(22, .9), 2.4); add(2, row(28, .92), 3.4); add(3, row(22, .9), 2.4);
  for (let k = 0; k < 26; k++) { const u = (hash(k, 1, 63) - .5) * 9, v = -9 + 12 * hash(k, 2, 63), s = u > 0 ? 1 : -1, m = 3 + Math.floor(4 * hash(k, 3, 63)); if (Math.abs(u) < 2.4 && v > -3) continue; for (let j = 0; j < m; j++) { const p = u + s * j * .11, l = 1 + 1.4 * hash(k, 4, 63); tracks.push([[p, v], [p, v + l - j * .046 * 1], [p + s * .8, v + l + .8 - j * .046], [p + s * .8, v + l + 3 + hash(k, j, 64)]]); } }
  const lay = canvasOf(W * K, H * K), x = lay.getContext('2d'); x.scale(K, K); let gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0d2348'); gr.addColorStop(.12, '#081630'); gr.addColorStop(.4, '#040b1c'); gr.addColorStop(1, '#02050f'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.save(); x.globalCompositeOperation = 'lighter'; glow(x, cx, yh + F, S * 3.1, [30, 90, 210], .5, H * .24); x.restore();
  const seg = (P, w, c, dy = 0) => { x.strokeStyle = c; x.lineCap = 'butt'; for (let i = 1; i < P.length; i++) { const N = Math.max(1, Math.ceil(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / .7)); for (let k = 0; k < N; k++) { const a = at(lerp(P[i - 1][0], P[i][0], k / N), lerp(P[i - 1][1], P[i][1], k / N)), b = at(lerp(P[i - 1][0], P[i][0], (k + 1.04) / N), lerp(P[i - 1][1], P[i][1], (k + 1.04) / N)); if (Math.max(a[1], b[1]) < -20 || Math.min(a[1], b[1]) > H + 20) continue; x.lineWidth = Math.max(.35, w * S * (a[2] + b[2]) / 2); x.beginPath(); x.moveTo(a[0], a[1] + dy * a[2]); x.lineTo(b[0], b[1] + dy * b[2]); x.stroke(); } } };
  for (const P of tracks) { seg(P, .04, 'rgba(0,2,10,.5)', 1.6); seg(P, .036, 'rgba(24,74,160,.2)'); seg(P, .022, 'rgba(44,112,205,.32)'); seg(P, .008, 'rgba(140,200,255,.26)', -.3); }
  const ends = tracks.map(P => P[3]).filter(p => { const a = at(...p); return a[0] > -9 && a[0] < W + 9 && a[1] > 0 && a[1] < H; });
  for (const p of ends) { const a = at(...p); glow(x, a[0], a[1], .1 * S * a[2], [70, 150, 235], .9, .05 * S * a[2] * 1.2); }
  // small parts lying about
  for (let k = 0; k < 46; k++) { const u = (hash(k, 1, 65) - .5) * 8, v = -7 + 11 * hash(k, 2, 65); if (Math.abs(u) < 1.5 && Math.abs(v) < 1.7) continue; const w = .1 + .22 * hash(k, 3, 65), h = .14 + .3 * hash(k, 4, 65), up = (.05 + .1 * hash(k, 5, 65)) * S, q = [at(u - w, v - h), at(u + w, v - h), at(u + w, v + h), at(u - w, v + h)]; slab(x, q, up, '#17345f', '#0a1a36', '#050c1c'); }
  function slab(x, q, up, hi, mid, side) { const t = q.map(p => [p[0], p[1] - up * p[2]]), face = (l, f) => { x.fillStyle = f; x.beginPath(); l.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); }; x.save(); x.shadowColor = '#000'; x.shadowBlur = up * 2 * K; face([t[3], t[2], q[2], q[3]], side); x.restore(); const s = q[0][0] < cx ? [t[1], t[2], q[2], q[1]] : [t[0], t[3], q[3], q[0]]; face(s, side); const g = x.createLinearGradient(t[0][0], t[0][1], t[2][0], t[2][1]); g.addColorStop(0, hi); g.addColorStop(.6, mid); g.addColorStop(1, mid); face(t, g); return t; }
  // the processor: a carrier, a lid, and on the lid its rings
  const Q = r => [at(-r, -r), at(r, -r), at(r, r), at(-r, r)]; slab(x, Q(1), .1 * S, '#1d3c74', '#0b1c3e', '#030814'); const t = slab(x, Q(.72).map(p => [p[0], p[1] - .1 * S * p[2], p[2]]), .1 * S, '#3a5f9c', '#0f2550', '#061029');
  const top = [(t[0][0] + t[1][0] + t[2][0] + t[3][0]) / 4, (t[0][1] + t[3][1]) / 2], rx = S * .5, ry = (t[3][1] - t[0][1]) * .35;
  // focus: sharp round the processor, soft towards the horizon and towards you
  const small = (d) => { const c = canvasOf(lay.width / d, lay.height / d), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; let s = lay; for (let f = 2; f < d; f *= 2) { const m = canvasOf(lay.width / f, lay.height / f), y = m.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(s, 0, 0, m.width, m.height); s = m; } q.drawImage(s, 0, 0, c.width, c.height); const b = canvasOf(lay.width, lay.height), z = b.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(c, 0, 0, b.width, b.height); return b; };
  const mask = (c, st) => { const y = c.getContext('2d'); y.globalCompositeOperation = 'destination-in'; const f = y.createLinearGradient(0, 0, 0, c.height); st.forEach(([p, a]) => f.addColorStop(p, `rgba(0,0,0,${a})`)); y.fillStyle = f; y.fillRect(0, 0, c.width, c.height); return c; };
  const soft = mask(small(4), [[0, 1], [.09, .9], [.17, 0], [.36, 0], [.6, .9], [1, 1]]), far = mask(small(10), [[0, 1], [.05, .7], [.11, 0], [.72, 0], [1, .9]]); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(soft, 0, 0); x.drawImage(far, 0, 0);
  const shade_ = x.createRadialGradient(cx * K, (yh + F) * K, S * K, cx * K, (yh + F) * K, Math.max(W, H * .8) * K); shade_.addColorStop(0, 'rgba(0,0,0,0)'); shade_.addColorStop(1, 'rgba(0,1,8,.62)'); x.fillStyle = shade_; x.fillRect(0, 0, lay.width, lay.height);
  return {lay, tracks: tracks.filter(P => { const a = at(...P[1]); return a[0] > -30 && a[0] < W + 30 && a[1] > -10 && a[1] < H; }), ends, at, S, top, rx, ry, yh, F, cx};
}

THEMES.network = {
  name: 'Network', bend: BEND, motion: {up: .15, turn: .295, down: .18}, lines: LINES,
  *bake() {
    const P = this.pic; traces = stencil(1, 1, drawTraces); P.face = {}; P.lamp = {}; P.fib = {}; P.fibLit = {}; P.wake = {};
    { const m = makeMap(RES, .96, .96, carrierFn, {dirt: .2}); P.base = []; for (let q = 0; q < 4; q++) P.base.push(shade(m, env, {q})); } yield;
    for (const kind of ['I', 'L', 'T']) {
      for (const v of [1, 0]) {
        const m = makeMap(RES, .96, .96, faceFn(kind, v), {dirt: .15}); yield; P.face[kind + v] = []; for (let q = 0; q < 4; q++) { P.face[kind + v].push(shade(m, env, {q})); if (q % 2) yield; }
        P.lamp[kind + v] = lamplight(m, [1.15, 1.15, 1.15], {up: .1, reach: .15, power: 2}); yield;
        P.wake[kind + v] = paint(RES, .96, .96, (x, y) => { const d = wireD(kind, x, y, BEND), e = square(x, y, HALF - .022, CUT - .04); if (d < .14 || e > -.03) return [0, 0, 0, 0]; let l; if (v) l = traces(x, y); else { const b = dieAt(x, y); l = b.e < .012 ? .25 : .75 * hash(b.id, 9, 82) ** 2 * (mod((hash(b.id, 7, 81) < .5 ? b.x : b.y) / .026) < .5 ? 1 : .55); } return [90 + 90 * l, 190, 255, l]; }); yield;
      }
      const f = makeMap(RES, .98, .98, fibresFn(kind), {dirt: .05}); P.fib[kind] = []; for (let q = 0; q < 4; q++) P.fib[kind].push(shade(f, env, {q})); yield;
      P['spill' + kind] = paint(50, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(wireD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5), BEND) * .85, out); return [255, 255, 255, .42 * Math.exp(-d * d * 13) * sstep(.5, .15, out)]; }); yield;
    }
    { const m = makeMap(RES, .4, .4, (x, y, o) => { fibresFn('T')(x, y, o); if (Math.max(Math.abs(x) - .16, Math.abs(y) - .16, (Math.abs(x) + Math.abs(y) - .24) * .7071) > .004) o.a = 0; }, {dirt: .05}); P.hub = [0, 1, 2, 3].map(q => shade(m, env, {q})); }
    P.ends = {}; for (const kind of ['I', 'L', 'T']) { const m = makeMap(RES, .98, .98, (x, y, o) => { fibresFn(kind)(x, y, o); const a = Math.max(Math.abs(x), Math.abs(y)); if (a < .4 || a > .474) o.a = 0; }, {dirt: .05}); P.ends[kind] = [0, 1, 2, 3].map(q => shade(m, env, {q})); yield; }   // the clamps, put back over the light
    P.socket = shade(makeMap(RES, 1.02, 1.02, socketFn, {dirt: .25}), env); yield;
    { const m = makeMap(RES, .16, .3, plugFn, {dirt: .1}); P.plug = [shade(m, env), shade(m, env, {q: 1})]; }
    P.edge = paint(RES, 1.3, 1.3, (x, y) => { const e = square(x, y), k = Math.exp(-((e / .013) ** 2)); return [255, 255, 255, .85 * k + .4 * Math.exp(-Math.abs(e) / .045) * sstep(.18, .05, Math.abs(e))]; }); yield;
    P.under = paint(60, 1.5, 1.5, (x, y) => [0, 1, 6, .8 * sstep(.13, -.14, square(x, y, .47, .82))]);
    P.rings = RINGS.map(([R, w]) => shade(makeMap(RES, 1, 1, ringFn(R, w), {dirt: 0}), env)); yield;
    P.marks = RINGS.map(([R, w], k) => paint(RES, 1, 1, (x, y) => {   // the cipher on each ring: one key notch, and signs of different lengths
      const r = Math.hypot(x, y), N = [40, 30, 20][k], t = mod(Math.atan2(y, x) / TAU) * N, i = Math.floor(t), f = Math.abs(t - i - .5) * TAU * R / N, l = w * (.2 + .55 * hash(i, k, 71)), key = i === 0, d = Math.max(f - (key ? .013 : .006), Math.abs(r - R) - (key ? w * .9 : l)); if (!key && hash(i, k, 72) < .25) return [0, 0, 0, 0]; return [214, 240, 255, (key ? 1 : .6) * (sstep(.005, -.003, d) + .3 * Math.exp(-Math.max(0, d) / .014))]; })); yield;
    P.frost = paint(RES, 1, 1, (x, y) => { const e = square(x, y, .465, .84), n = noise(x * 9 + 4, y * 9 + 7, 52) * .5 + noise(x * 27, y * 27, 53) * .5, d = Math.max(Math.abs(x), Math.abs(y)); return [lerp(120, 200, n), lerp(176, 226, n), 246, sstep(.01, -.01, e) * (.05 + .5 * sstep(.3, .5, d) * n + .05 * n)]; }); yield;
    P.cube = [0, 1, 2].map(v => shade(makeMap(RES, .19, .19, cubeFn(v), {dirt: 0}), env)); { const m = makeMap(RES, .96, .96, pitFn, {dirt: .2}); P.pit = shade(m, env); P.pitRed = lamplight(m, [1.7, .014, .012], {at: [0, 0], up: .2, reach: .3, power: 1.1}); } yield;
    const pt = makeMap(RES, .66, .82, portFn, {dirt: .15}), co = makeMap(RES, .76, 1, coreFn, {dirt: .12}); P.port = shade(pt, env); yield; P.core = shade(co, env); P.coreLit = lamplight(co, [1.3, 1.3, 1.3], {at: [0, 0], up: .35, reach: .24, power: 2}); yield;
    P.orbit = paint(RES, 1, 1, (x, y) => { const r = Math.hypot(x, y), t = mod(Math.atan2(y, x) / TAU * 3), k = (1 - t) ** 2.2 * sstep(0, .03, t); return [255, 255, 255, k * (Math.exp(-(((r - .33) / .012) ** 2)) + .35 * Math.exp(-Math.abs(r - .33) / .035) * sstep(.17, .08, Math.abs(r - .33)))]; });
    P.key = paint(RES, .5, .5, (x, y) => { const r = Math.hypot(x, y), t = Math.atan2(y, x), a = Math.abs(r - .12) - .017, gap = Math.abs(Math.atan2(Math.sin(t + .9), Math.cos(t + .9))) < .42, b = r - .05, l = gap ? 0 : sstep(.01, -.008, a), c = sstep(.01, -.01, b); return [lerp(120, 230, c), lerp(200, 246, c), 255, Math.min(1, l + c + .3 * Math.exp(-Math.max(0, r - .12) / .035) * sstep(.24, .15, r))]; }); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H; if (this.boardFor !== size) { yield; this.board = board(W, H); this.boardFor = size; this.tintFor = null; yield; }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .2}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, slot = (x, y) => Math.min(sdBox(x, y + .37, w / 2 - .42, .11, .03), sdBox(x + w / 2 - 1.12, y - .2, .72, .27, .06), sdBox(x, y - .2, 1.05, .27, .06), sdBox(x - w / 2 + 1.12, y - .2, .8, .27, .06));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const e = Math.max(sdBox(x, y, w / 2 - .02, h / 2 - .02, .08), (Math.abs(x) + Math.abs(y) - w / 2 - h / 2 + .24) * .7071), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = rise(e, .04, .14); metal(o, .1, .3); if (s < .03) { o.h += .012; metal(o, .19, .22); } if (s < 0) { o.h = .14 - .09 * clamp(-s / .03); col(o, .01, .014, .03, .6, .16); } }, {dirt: .15}), env); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack, coreGlow}) {
    const B = this.board, step = Math.round(depth * 24), key = this.boardFor + step, d = step / 24;
    if (this.tintFor !== key) {   // blue at first, violet by grid 13
      this.tintFor = key; const c = this.tint = canvasOf(B.lay.width, B.lay.height), x = c.getContext('2d'); x.drawImage(B.lay, 0, 0); x.globalCompositeOperation = 'color'; x.globalAlpha = .8; x.fillStyle = `hsl(${lerp(212, 268, d)},78%,56%)`; x.fillRect(0, 0, c.width, c.height);
      this.air = [Math.round(lerp(50, 136, d)), Math.round(lerp(140, 92, d)), 255];
    }
    const t = still ? 3 : now, blaze = clamp(1 - sinceCrack / 2), air = this.air, dt = still ? 0 : Math.min(.05, now - (this.was || now)); this.was = now; this.hum = (this.hum || 0) + dt * (1 + 5 * blaze);
    g.drawImage(this.tint, 0, 0, W, H); g.save(); g.globalCompositeOperation = 'lighter';
    // orange lamps at the ends of the tracks, softer the farther from focus
    B.ends.forEach((p, i) => { const a = B.at(...p), h = hash(i, 1, 66); if (h > .55) return; const off = Math.abs(a[1] - B.yh - B.F) / H, tw = still ? .7 : .55 + .45 * Math.sin(t * (.5 + h * 2) + i * 2.4), r = (.05 + .2 * off) * B.S * a[2] * .7; glow(g, a[0], a[1], r * 2.6, EMBER, .34 * tw, r * 2); glow(g, a[0], a[1], r * .8 + .6, [255, 206, 150], (.8 - .5 * clamp(off * 2)) * tw, r * .6 + .5); });
    // data on its way to the processor and from it
    const N = still ? 0 : 34 + Math.round(20 * blaze);
    for (let k = 0; k < N; k++) {
      const f = this.hum * (.1 + .13 * hash(k, 1, 67)) + hash(k, 2, 67), run = Math.floor(f), T_ = B.tracks[Math.floor(hash(k, run, 68) * B.tracks.length)], out = hash(k, run, 69) < .6, L = [0, 1, 2].map(i => Math.hypot(T_[i + 1][0] - T_[i][0], T_[i + 1][1] - T_[i][1])), all = Math.min(6, L[0] + L[1] + L[2]), u = out ? f - run : 1 - f + run;
      for (let j = 0; j < 7; j++) { let l = clamp(u + (out ? -1 : 1) * j * .008) * all, i = 0; while (i < 2 && l > L[i]) l -= L[i++]; const q = Math.min(1, l / L[i]), a = B.at(lerp(T_[i][0], T_[i + 1][0], q), lerp(T_[i][1], T_[i + 1][1], q)), off = clamp(Math.abs(a[1] - B.yh - B.F) / H * 2.4), r = (.035 + .09 * off) * B.S * a[2], al = Math.sin((f - run) * Math.PI) * (1 - j / 7); glow(g, a[0], a[1], r * 2.4, air, .5 * al * (1 - .5 * off), r * 1.8); if (j < 2) glow(g, a[0], a[1], r * .9 + .5, [220, 240, 255], .9 * al * (1 - .6 * off), r * .7 + .4); }
    }
    // the processor's lid: rings of light that turn, a heart that beats slowly
    const [x, y] = B.top, beat = still ? .6 : .6 + .4 * Math.sin(t * .9), hot = Math.max(blaze, .25 * coreGlow); glow(g, x, y, B.rx * (1.5 + blaze), air, .4 + .2 * beat + .4 * hot, B.ry * (1.7 + blaze)); glow(g, x, y, B.rx * .3, [214, 236, 255], .5 + .3 * beat, B.ry * .34);
    for (let k = 0; k < 3; k++) for (let j = 0; j < 40; j++) { const R = .42 + .27 * k, sp = (k % 2 ? -1 : 1) * this.hum * (.34 - .07 * k) + k * 2, an = sp + j / 40 * TAU, f = mod(j / 40 * (2 + k)); glow(g, x + Math.cos(an) * B.rx * R, y + Math.sin(an) * B.ry * R, B.rx * .075, j % 9 ? air : [210, 235, 255], (.12 + .75 * f * f) * (.7 + .5 * hot), B.ry * .1); }
    if (blaze > 0) { glow(g, x, y, W * (1.1 - .3 * blaze), air, .55 * blaze ** 2, H * .3); }
    g.restore();
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links, s}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(0,0,8,.9)'; g.shadowBlur = cs * .5 * D; g.shadowOffsetY = cs * .18 * D; g.fillStyle = '#02040a'; g.fillRect(cx - (n / 2 + .4) * cs, cy - (n / 2 + .25) * cs, (n + .8) * cs, (n + .5) * cs); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, P.socket, X(i), Y(i), cs));
    tiles.forEach((t, i) => { if (t.busy) return; if (!t.kind) put(g, P.pit, X(i), Y(i), cs); else this.wafer(g, t, X(i), Y(i), cs); });
    for (const l of links) this.plug(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    put(g, P.port, x0 - .34 * cs, y0 + (s.grid.r0 + .5) * cs, cs); put(g, P.core, x0 + (n + .34) * cs, y0 + (s.grid.r1 + .5) * cs, cs);
    // the room's light over the whole case, soft
    g.save(); g.globalCompositeOperation = 'source-atop'; const f = g.createLinearGradient(x0 - cs, y0 - cs, x0 + n * cs, y0 + n * cs); f.addColorStop(0, 'rgba(120,190,255,.13)'); f.addColorStop(.45, 'rgba(90,120,255,.03)'); f.addColorStop(.7, 'rgba(0,0,20,.04)'); f.addColorStop(1, 'rgba(0,0,16,.3)'); g.fillStyle = f; g.fillRect(x0 - cs, y0 - cs, (n + 2) * cs, (n + 2) * cs); g.restore();
    g.save(); g.font = `600 ${cs * .15}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(196,226,255,.9)'; g.shadowColor = '#2f7dff'; g.shadowBlur = cs * .12 * D; g.fillText('BACKBONE'.split('').join('\u2009\u200a'), cx, y0 - .265 * cs); g.restore();
  },
  key: t => t.kind + (t.v < .5 ? 1 : 0),
  /* Three layers with their own height and their own turn: at rest they are one part. */
  layers(t) {
    const h = [[.42, 1], [.2, 1], [0, .86]].map(([a, b]) => { const u = clamp((t.lift - a) / (b - a)); return u * u * (3 - 2 * u); }), u = [.3, .15, 0].map(d => { const p = clamp((t.part - d) / .7); return t.part ? turning(p) : 0; });
    return [0, 1, 2].map(k => ({up: h[k] * [.03, .15, .27][k], sc: 1 + h[k] * [.0, .05, .1][k], u: u[k], rot: (t.rot + u[k]) * Math.PI / 2}));
  },
  wafer(g, t, x, y, cs, only = null) {
    const P = this.pic, L = this.layers(t), q = t.rot % 4, mix = (set, l, a = 1) => { put(g, set[q], x, y - l.up * cs, cs, {rot: l.rot, scale: l.sc, a}); if (l.u > 0) put(g, set[(q + 1) % 4], x, y - l.up * cs, cs, {rot: l.rot, scale: l.sc, a: l.u * a}); };
    if (only === null || only === 0) mix(P.base, L[0]); if (only === null || only === 1) mix(P.face[this.key(t)], L[1]); if (only === null || only === 2) mix(P.fib[t.kind], L[2]); return L;
  },
  plug(g, l, x, y, cs) { if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut); put(g, this.pic.plug[l.across ? 0 : 1], x, y, cs, {rot: l.across ? 0 : Math.PI / 2, a: Math.min(1, u * 1.6), scale: lerp(1.35, 1, u)}); },

  live(g, v, dt) {
    const {X, Y, cs, n, x0, y0, tiles, links, lit, s, now, still, coreGlow, sinceLost, sinceCrack} = v, P = this.pic, ln = LN(), jx = x0 - .34 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .34) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const lost = s.end ? clamp(1 - sinceLost / 1.1) : 1, dying = s.end ? lost * (hash(Math.floor(now * 22), 1, 1) > .4 ? 1 : .25) : 1, surge = clamp(1 - sinceCrack / 1.3), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    if (this.cameFor !== s.grid.number) { this.came = tiles.map(() => -9); this.cameFor = s.grid.number; } this.flow = still ? .4 : (this.flow || 0) + dt * (s.end ? 0 : 2.1 + 6 * surge);
    // the chassis works: lamps over the ports, light in the fibres at the sides
    add(() => {
      const g2 = n / 2, m = Math.floor(n / .2); for (let k = 0; k < m; k++) { const x = x0 + (k + .5) * .2 * cs + mod(n / 2, .2) * cs; for (const top of [1, 0]) { if (top && Math.abs(x - x0 - g2 * cs) < Math.min(1.15, g2 * .5) * cs + .12 * cs) continue; if (x > x0 + n * cs - .15 * cs) continue; const h = hash(k, top, 95), on = still ? h > .4 : hash(k, Math.floor(now * (2 + 7 * h) + h * 9), 96 + top) > .42; glow(g, x, top ? y0 - .34 * cs : y0 + n * cs + .34 * cs, cs * .05, h > .82 ? EMBER : SKY, on ? .95 : .15); } }
      if (!still) for (let k = 0; k < 8; k++) { const left = k % 2, x = (left ? x0 - .33 * cs : x0 + (n + .33) * cs) + (hash(k, 5, 3) - .5) * .28 * cs, p = mod(now * (.1 + .08 * hash(k, 1, 3)) + hash(k, 2, 3)), y = y0 + n * cs * (hash(k, 6, 3) < .5 ? 1 - p : p); if (Math.abs(y - (left ? jy : vy)) < cs * .56) continue; glow(g, x, y, cs * .035, SKY, .8 * Math.sin(p * Math.PI), cs * .3); }
    });
    const order = this.order = new Map(); for (const [i, o] of lit) order.set(i, o.parent >= 0 ? order.get(o.parent) + 1 : 0);
    // the lit wafers: their circuits take the line's colour and wake for a moment as the light arrives
    tiles.forEach((t, i) => {
      if (t.lit < .05) this.came[i] = now; if (!t.kind || t.busy) return; const rot = t.rot % 4 * Math.PI / 2, hue = ln.lamps[Math.floor(mod((order.get(i) ?? 0) * .34 - (still ? 0 : now * .5), 3))], land = still ? 9 : now - t.at;
      if (t.lit > 0) { const a = t.lit * dying, flash = still ? 0 : Math.exp(-(now - this.came[i]) * 4) * t.lit; put(g, tinted(P.lamp[this.key(t)], hue), X(i), Y(i), cs, {rot, a: a * (.72 + .28 * surge), add: true}); put(g, tinted(P['spill' + t.kind], hue), X(i), Y(i), cs, {rot, a: a * (.55 + .3 * surge), add: true}); put(g, P.wake[this.key(t)], X(i), Y(i), cs, {rot, a: a * clamp(.2 + .8 * flash + .5 * surge), add: true}); }
      else if (!still) { const w = Math.max(0, Math.sin(now * .7 + hash(i, 2, 97) * 40)) ** 12; put(g, P.wake[this.key(t)], X(i), Y(i), cs, {rot, a: .22 * w, add: true}); }
      if (land < .5) { const u = land / .5; put(g, P.wake[this.key(t)], X(i), Y(i), cs, {rot, a: (1 - u) ** 1.5, add: true}); }   // it starts up again
    });
    this.line(g, v, dying, surge, jx, jy, vx, vy);
    tiles.forEach((t, i) => { if (!t.lit || !t.kind || t.busy) return; const rot = t.rot % 4 * Math.PI / 2; put(g, P.ends[t.kind][t.rot % 4], X(i), Y(i), cs, {rot, a: t.lit}); if (t.kind === 'T') { put(g, P.hub[t.rot % 4], X(i), Y(i), cs, {rot, a: t.lit}); add(() => { glow(g, X(i), Y(i), cs * .12, ln.c[1], .9 * t.lit * dying); glow(g, X(i), Y(i), cs * .05, [255, 255, 255], .9 * t.lit * dying); }); } });
    for (const l of links) if (l.shut > 0 && (lit.get(l.a)?.p >= 1 || l.a === -1) && lit.has(l.b) || l.b === -2 && coreGlow > 0) { this.plug(g, l, x0 + l.x * cs, y0 + l.y * cs, cs); add(() => glow(g, x0 + l.x * cs, y0 + l.y * cs, cs * (l.across ? .05 : .17), ln.c[2], .85 * dying * l.shut, cs * (l.across ? .17 : .05))); }
    // the port: its two lamps, light in its throat
    add(() => { const b1 = still || hash(Math.floor(now * 11), 3, 98) > .35, b2 = still || mod(now * .8) < .6; glow(g, jx - .17 * cs, jy - .285 * cs, cs * .09, EMBER, b1 ? .95 : .2, cs * .06); glow(g, jx + .13 * cs, jy - .285 * cs, cs * .09, [90, 255, 200], b2 ? .95 : .3, cs * .06); glow(g, jx - .02 * cs, jy + .02 * cs, cs * .2, ln.c[1], (.55 + (still ? 0 : .12 * Math.sin(now * 3))) * dying, cs * .16); });
    this.core(g, v, dt, vx, vy, dying, surge); this.cubes(g, v, dt); this.rings(g, v, dt);
    // wafers in the air
    tiles.forEach((t, i) => { if (t.busy) this.flight(g, t, X(i), Y(i), cs, ln); });
    // landed: the light between the layers is pressed out at the edge
    if (!still) tiles.forEach((t, i) => { const u = (now - t.at) / .45; if (t.kind && !t.busy && u < 1) { const e = tinted(P.edge, ln.lamps[1]); put(g, e, X(i), Y(i), cs, {a: (1 - u) ** 1.4, add: true}); put(g, e, X(i), Y(i), cs, {a: .6 * (1 - u) ** 2, scale: 1 + .24 * (1 - (1 - u) ** 2), add: true}); } });
    if (surge > 0 && !still) { g.save(); g.beginPath(); g.rect(x0 - .69 * cs, y0 - .5 * cs, (n + 1.38) * cs, (n + 1) * cs); g.clip(); tiles.forEach((t, i) => { const d = Math.hypot(X(i) - vx, Y(i) - vy) / cs / (n + 1), u = (sinceCrack / .8 - d) / .55; if (t.kind && !t.busy && !s.grid.cells[i].lock && u > 0 && u < 1) { const b = Math.sin(u * Math.PI); put(g, P.wake[this.key(t)], X(i), Y(i), cs, {rot: t.rot % 4 * Math.PI / 2, a: b, add: true}); put(g, tinted(P.edge, ln.lamps[i % 3]), X(i), Y(i), cs, {a: .8 * b, add: true}); } }); g.restore(); }
  },
  /* A wafer coming apart: carrier, circuits and fibres at three heights, turning one after another, held together by threads of light. */
  flight(g, t, x, y, cs, ln) {
    const P = this.pic, L = this.layers(t), h = sstep(0, 1, t.lift), rot = t.rot % 4, add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    put(g, P.under, x + cs * .03 * h, y + cs * (.03 + .06 * h), cs, {a: .9 * h}); add(() => glow(g, x, y, cs * .56, ln.lamps[1], .3 * h));
    const pins = (a, b) => add(() => { g.lineCap = 'round'; for (let k = 0; k < 8; k++) { const c = [[.4, .27], [.27, .4]][k % 2], at = l => { const an = l.rot + (k >> 1) * Math.PI / 2, X = c[0] * l.sc, Y = c[1] * l.sc; return [x + (X * Math.cos(an) - Y * Math.sin(an)) * cs, y - l.up * cs + (X * Math.sin(an) + Y * Math.cos(an)) * cs]; }, p = at(a), q = at(b), cc = ln.c[k % 5]; for (const [w, al] of [[.08, .1], [.045, .22], [.02, .5]]) { g.lineWidth = w * cs; g.strokeStyle = rgba(w < .03 ? cc.map(v => Math.round(lerp(v, 255, .5))) : cc, al * h); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); } glow(g, ...p, cs * .07, cc, .7 * h); } });
    const rim = (l, a) => put(g, tinted(P.edge, ln.lamps[1]), x, y - l.up * cs, cs, {rot: l.rot, scale: l.sc, a: a * h, add: true});
    this.wafer(g, t, x, y, cs, 0); rim(L[0], .5); pins(L[0], L[1]); this.wafer(g, t, x, y, cs, 1); put(g, P.wake[this.key(t)], x, y - L[1].up * cs, cs, {rot: L[1].rot, scale: L[1].sc, a: .85 * h, add: true}); rim(L[1], .45); pins(L[1], L[2]);
    g.save(); g.globalAlpha = .5 * h; put(g, P.under, x, y - L[1].up * cs, cs * .3); g.restore(); this.wafer(g, t, x, y, cs, 2);
    add(() => { for (const b of sides(CANON[t.kind])) { const a = Math.atan2(SIDE[b][1], SIDE[b][0]) + L[2].rot; glow(g, x + Math.cos(a) * .47 * cs * L[2].sc, y - L[2].up * cs + Math.sin(a) * .47 * cs * L[2].sc, cs * .13, ln.c[2], .85 * h); } });   // the open ends glow, so the eye can follow them
  },
  /* The light in the fibres. Each has its own colour and its own speed; short packets of data run along it to the core. */
  line(g, v, dying, surge, jx, jy, vx, vy) {
    const {cs, x0, y0, n, coreGlow, X, Y, lit, now, still} = v, ln = LN(); if (!lit.size || dying <= 0) return;
    const paths = FIB.map(() => new Path2D()), data = FIB.map(() => new Path2D()), heads = [];
    const run = (p, i, a, b, j, t0, t1) => { if (t1 - t0 < .002) return; const N = BACK[a] === b ? 1 : Math.max(1, Math.ceil((t1 - t0) * 14)); for (let k = 0; k <= N; k++) { const q = along(a, b, lerp(t0, t1, k / N)), o = j * GAP; k ? p.lineTo(X(i) + (q[0] + q[2] * o) * cs, Y(i) + (q[1] + q[3] * o) * cs) : p.moveTo(X(i) + (q[0] + q[2] * o) * cs, Y(i) + (q[1] + q[3] * o) * cs); } };
    for (const [i, o] of lit) {
      if (o.p <= 0) continue; const outs = sides(o.m).filter(b => b !== o.from), at = this.order.get(i), legs = outs.length === 1 ? [[o.from, outs[0], 0, 1]] : [[o.from, BACK[o.from], 0, .5], ...outs.map(b => [BACK[b], b, .5, 1])];
      for (const [a, b, t0, t1] of legs) { const e = Math.min(t1, o.p); if (e <= t0) continue;
        FIB.forEach((j, k) => { run(paths[k], i, a, b, j, t0, e); const sp = [1, 1.35, .8, 1.2, .9][k], gap = [1.3, 1.7, 1.1, 1.5, 1.9][k], long = [.2, .12, .26, .15, .22][k], f = mod(at - this.flow * sp + k * .37, gap); for (let z = -f; z < 1; z += gap) { const p = Math.max(t0, z), q = Math.min(e, z + long); if (q > p) run(data[k], i, a, b, j, p, q); } });
        if (o.p < 1 && o.p > t0 && o.p <= t1) { const q = along(a, b, o.p); heads.push([X(i) + q[0] * cs, Y(i) + q[1] * cs]); }
      }
    }
    FIB.forEach((j, k) => { const y = j * GAP * cs; paths[k].moveTo(jx + .24 * cs, jy + y); paths[k].lineTo(x0, jy + y); if (coreGlow > 0) { paths[k].moveTo(x0 + n * cs, vy + y); paths[k].lineTo(x0 + (n + .06) * cs, vy + y); } });
    // the colours wander slowly over the whole line: each fibre passes on through its neighbours' colours
    const shift = still ? 0 : now * .35, ink = (k, white) => { const f = g.createLinearGradient(x0, y0, x0 + n * cs * .9, y0 + n * cs * .7); for (let z = 0; z <= 8; z++) { const p = mod(k + 2 * Math.sin(z * .8 - shift * 2 + k * .3) * .7, 5), a = ln.c[Math.floor(p)], b = ln.c[Math.min(4, Math.ceil(p))]; f.addColorStop(z / 8, rgba(a.map((c, q) => Math.round(lerp(lerp(c, b[q], p % 1), 255, white))))); } return f; };
    const stroke = (p, w, c, a) => { g.lineWidth = w * cs; g.strokeStyle = c; g.globalAlpha = clamp(a * dying); g.stroke(p); };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'butt'; stroke(paths[2], .205, rgba(ln.body), .92);
    FIB.forEach((j, k) => { stroke(paths[k], .034, ink(k, 0), 1); stroke(paths[k], .011, ink(k, .4), .8); });
    g.globalCompositeOperation = 'lighter'; const halo = ink(2, 0); for (const [w, a] of [[.52, .04], [.36, .06], [.25, .07]]) stroke(paths[2], w * (1 + .4 * surge), halo, a * (1 + surge));
    g.lineCap = 'round'; FIB.forEach((j, k) => { stroke(data[k], .06, ink(k, .1), .4); stroke(data[k], .026, 'rgb(255,255,255)', .95); }); g.globalAlpha = 1;
    for (const [x, y] of heads) { glow(g, x, y, cs * .42, ln.c[1], .7 * dying); glow(g, x, y, cs * .17, [255, 255, 255], dying); } g.restore();
  },
  /* The finish: orbits of light round the plates. Asleep they barely move; the line wakes them, and the crack throws them open. */
  core(g, {cs, x0, y0, n, now, still, coreGlow, sinceCrack}, dt, x, y, dying, surge) {
    const P = this.pic, ln = LN(), on = coreGlow * dying, a = this.spin = still ? .6 : (this.spin || 0) + dt * (.5 + 2.6 * coreGlow + 7 * surge), burst = clamp(sinceCrack / .9), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    if (on > 0) put(g, tinted(P.coreLit, ln.lamps[1]), x, y, cs, {a: on, add: true});
    [[.88, 1, 0], [.62, -1.5, 1], [.38, 2.1, 2]].forEach(([k, sp, c]) => put(g, tinted(P.orbit, on > .3 ? ln.lamps[c] : SKY), x, y, cs, {rot: a * sp, scale: k, a: .3 + .7 * on, add: true}));
    add(() => { const b = still ? 1 : .85 + .15 * Math.sin(now * 2); glow(g, x, y, cs * .12, SKY, .5 * b * (1 - on)); glow(g, x, y, cs * (.62 + .5 * surge), ln.lamps[1], .55 * on); glow(g, x, y, cs * .22, ln.c[1], .8 * on); glow(g, x, y, cs * .1, [255, 255, 255], on); });
    if (surge > 0 && !still) { g.save(); g.beginPath(); g.rect(x0 - .69 * cs, y0 - .5 * cs, (n + 1.38) * cs, (n + 1) * cs); g.clip(); for (let k = 0; k < 5; k++) { const u = clamp(burst * 1.5 - k * .11); if (u > 0 && u < 1) put(g, tinted(P.orbit, ln.lamps[k % 3]), x, y, cs, {rot: a * (k % 2 ? -1 : 1) + k, scale: .9 + u * (n + 2) * 1.5, a: (1 - u) ** 1.5 * .8, add: true}); } g.restore(); }
  },
  /* Black ICE: sixteen black cubes over a red light. They shift like a broken picture, more as it arms, and burst over their neighbours. */
  cubes(g, {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost}, dt) {
    const P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 0, lost = s.end ? clamp(sinceLost / 1.5) : 0, burst = s.end ? Math.sin(clamp(sinceLost / 1.1) * Math.PI) ** .7 : 0; this.tick = still ? 3.2 : (this.tick || 0) + dt * (.9 + 4.6 * power + 5 * burst);
    const beat = still ? .5 : .5 + .5 * Math.sin(this.tick * 2.3), hot = clamp(.5 + .2 * beat + .4 * power + clamp(1 - sinceArmed / .5) * .4 + burst);
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i); put(g, P.pitRed, x, y, cs, {a: hot, add: true}); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.4 + .12 * power + .5 * burst), [255, 14, 10], .85 * hot); glow(g, x, y, cs * .22, [255, 110, 70], (.2 + .5 * power + .5 * burst) * hot); g.restore();
      const list = []; for (let k = 0; k < 16; k++) { const f = this.tick * (.6 + .5 * hash(k, i, 31)) + hash(k, i, 32) * 9, r = Math.floor(f), u = sstep(.0, .28, f - r), step = q => { const h = hash(k + 16 * i, r + q, 33); return h < .3 + .5 * power ? [(hash(k, r + q, 34) - .5) * (.05 + .14 * power), (hash(k, r + q, 35) - .5) * (.05 + .14 * power), hash(k, r + q, 36) * (.09 + .16 * power)] : [0, 0, 0]; }, a = step(-1), b = step(0), cx = k % 4 - 1.5, cy = (k >> 2) - 1.5, sp = .176 + .022 * beat + .03 * power + burst * (.12 + .2 * hash(k, i, 37)); list.push({x: cx * sp + lerp(a[0], b[0], u), y: cy * sp + lerp(a[1], b[1], u), h: .03 + lerp(a[2], b[2], u) + .05 * (1 - Math.hypot(cx, cy) / 2.2) + .2 * burst * hash(k, i, 38), v: Math.floor(hash(k, i, 39) * 3)}); }
      list.sort((a, b) => a.h - b.h); for (const c of list) { put(g, P.under, x + (c.x + c.h * .3) * cs, y + (c.y + c.h * .45) * cs, cs * .19, {a: .8}); put(g, P.cube[c.v], x + c.x * cs, y + (c.y - c.h * .5) * cs, cs, {scale: 1 + c.h * .9}); }
    });
  },
  /* Locked ICE: three frosted cipher rings. Held, they turn until their notches stand in one line; then they spring open. */
  rings(g, v, dt) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic, ln = LN(), up = -Math.PI / 2; this.idle = still ? 1.3 : (this.idle || 0) + dt * .16;
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i), lock = s.grid.cells[i].lock;
      const draw = (open, a, k0 = held) => { put(g, P.frost, x, y, cs, {a: a * (1 - .5 * k0)}); RINGS.forEach((_, k) => { const from = up + (k % 2 ? -1 : 1) * (this.idle + 1.1 + hash(i, k, 73) * 3), f = clamp(k0 * 1.25 - (2 - k) * .12), rot = lerp(from, up, f * f * (3 - 2 * f)) + open * (k % 2 ? -3 : 3), sc = 1 + open * (.75 - .18 * k); put(g, P.rings[k], x, y, cs, {scale: sc, a}); put(g, f >= 1 ? tinted(P.marks[k], ln.c[1]) : P.marks[k], x, y, cs, {rot, scale: sc, a: a * (.42 + .58 * k0), add: true}); }); if (open < .3) put(g, P.fib[t.kind][t.rot % 4], x, y, cs, {rot: t.rot % 4 * Math.PI / 2, a: .78 * a * (1 - t.lit)}); };   // the line shows through
      if (lock) {
        const u = still ? 1 : clamp((now - t.lockAt) / .4); draw((1 - u) ** 2, u);
        if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .5, ICE, .4 * held); const c = s.breakers ? ICE : [235, 240, 245]; for (const [w, a] of [[.15, .14], [.085, .3], [.035, 1]]) { g.lineWidth = cs * w; g.strokeStyle = rgba(c, a * .16); g.beginPath(); g.arc(x, y, cs * .7, 0, TAU); g.stroke(); g.strokeStyle = rgba(c, a); g.beginPath(); g.arc(x, y, cs * .7, up, up + TAU * held); g.stroke(); } g.restore(); }
      } else if (!still && now - t.brokeAt < .6) { const u = (now - t.brokeAt) / .6; draw(1 - (1 - u) ** 2, (1 - u) ** 1.5, 1); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .7, ICE, .8 * (1 - u) ** 3); g.restore(); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const ln = LN(), cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 6, x = cx - w / 2, y = 32 - .37 * U; put(g, this.fitted.gauge, cx, 32, U);
    // the clock: a row of cells, the last one partly spent
    const c = low ? ln.low : SKY, k = low && !still ? .65 + .35 * Math.sin(now * 9) : 1, len = w * left / T.clockMax, N = Math.round(w / 7), one = w / N; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(c);
    for (let i = 0; i < N; i++) { const f = clamp(len / one - i); g.globalAlpha = .07 + .85 * k * f * lerp(.4, 1, i / Math.max(1, len / one)); g.beginPath(); g.roundRect(x + i * one + 1, y - 2.6, one - 2, 5.2, 1.2); g.fill(); } g.globalAlpha = 1; glow(g, x + len / 2, y, len * .62, c, .22 * k, 10); glow(g, x + len, y, 13, c, .8 * k, 8); g.restore();
    const say = (t, x, y, size, c, halo, wt = 600) => { g.save(); g.font = `${wt} ${size}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 17, low ? rgba(ln.low) : '#e2f1ff', low ? rgba(ln.low) : '#2f7dff'); say('GRID ' + s.grid.number, cx, ty, 14, '#c2d6f0', '#0a2a5c');
    for (let i = 0; i < T.breakersMax; i++) put(g, this.pic.key, W - 6 - 1.12 * U + (i - 1) * 18, ty, 50, {a: i < s.breakers ? 1 : .16});
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000', 700); say(t, cx, y, size, c, '#000', 700); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 16, '#ff7466'); tell('Tap to try this grid again', my + 21, 13, '#d3e4fa'); } else if (s.mode === 'card') { say(words, cx, my, 17, '#fff', '#000', 700); say(words, cx, my, 17, '#fff', rgba(ln.lamps[1]), 700); } else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#ff6654');
  },

  landed(i, {X, Y, cs}) { const c = LN().c; for (let k = 0; k < 8; k++) { const a = (k + .5) * TAU / 8; spray(X(i) + Math.cos(a) * cs * .46, Y(i) + Math.sin(a) * cs * .46, 2, {speed: 85, col: c[k % 5], life: .26, size: .6, dir: a, fan: .9, fall: 0}); } },
  joined(l, {x0, y0, cs, lit}) { const on = lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b), c = LN().c; for (const s of [0, Math.PI]) spray(x0 + l.x * cs, y0 + l.y * cs, on ? 6 : 2, {speed: 130, col: on ? c[s ? 1 : 3] : SKY, life: .28, size: .7, dir: s + (l.across ? Math.PI / 2 : 0), fan: .7, fall: 0}); },
  crept(i, {X, Y}) { spray(X(i), Y(i), 14, {speed: 110, col: ICE, life: .4, fall: 0}); },
  broke(i, {X, Y}) { spray(X(i), Y(i), 40, {speed: 240, col: ICE, life: .55, fall: 0}); },
  cracked({x0, y0, n, cs, s, lit, X, Y}) { const c = LN().c; for (let k = 0; k < 5; k++) spray(x0 + (n + .34) * cs, y0 + (s.grid.r1 + .5) * cs, 12, {speed: 200 + 40 * k, col: c[k], life: .9, fall: 0}); for (const i of lit.keys()) spray(X(i), Y(i), 3, {speed: 90, col: c[i % 5], life: .6, fall: 0}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 46, {speed: 280, col: [255, 50, 34], life: .8, size: 1.2, fall: 0}); }); },
};
