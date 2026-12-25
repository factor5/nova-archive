/* Spice Run: the figure of the player (README 10.10, ideas 149 to 151), a walker in a stillsuit seen from above at a slant: a small solid
   model of round limbs and plates, shaded softly pixel by pixel by the game's light, with no outlines. Pure pixels, no canvas and no Phaser:
   - poseOf(): the pose to draw, rounded to a few steps of each part (the way it faces, its speed, the step, the crouch, the ride), so
     the same picture serves again.
   - paint(): one picture of a pose: the figure over its own soft shadow on the sand, cropped, and where its hands are.
   - pictures(): the pictures kept for reuse, painted as they are first needed (a frame needs one).
   Colours are in look.js (SUIT); the shapes' numbers are the drawing. */
import {COL, SUIT} from './look.js';

const TAU = Math.PI * 2, PITCH = 48 * Math.PI / 180;   // looked at from 48 degrees above the sand
const CP = Math.cos(PITCH), SP = Math.sin(PITCH);
export const BOX = 64, FOOT = 0.68;   // the square a picture lies in, in world units, and where in it the feet stand, down from its top
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const lerp = (a, b, f) => a + (b - a) * f;
const wave = v => 0.5 + 0.5 * Math.sin(v);
const arr = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const mx = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
const {suit, suitDark, plate, plateLit, hose, skin, hair, hairLit, eye, sole, glove, sun, moon, day, night} =
  Object.fromEntries(Object.entries(SUIT).map(([k, c]) => [k, arr(c)]));
const SHADOW = arr(COL.figShadow);
const unit = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

/* ---------------------------------------------------------------- the pose */

const WAYS = 32, STEPS = 16, SWAYS = 8, PACES = [0, 0.07, 0.14, 0.3, 0.5, 0.75, 1], DARKS = 6;
const near = v => PACES.reduce((b, p) => (Math.abs(p - v) < Math.abs(b - v) ? p : b));

/* a: the way it faces; pace: its speed (0 to 1); step: the walk's phase (radians, two steps a turn); low: the crouch and ride: how far
   into the riding stance (0 to 1); steer: the ride's turn (-1 left to 1 right); sway: the ride's slow give of the knees (radians);
   dark: how far night has fallen. */
export function poseOf({a, pace, step, low, ride, steer, sway, dark}) {
  const q = (v, n) => Math.round(v * n) / n, turn = (v, n) => ((Math.round(v / TAU * n) % n) + n) % n / n * TAU, r = q(ride, 5);
  const p = r === 1 ? 0 : near(pace);
  return {a: turn(a, WAYS), pace: p, step: p ? turn(step, STEPS) : 0, low: r === 1 ? 0 : q(low, 4), ride: r, steer: r ? q(steer, 3) : 0,
    sway: r ? turn(sway, SWAYS) : 0, dark: q(dark, DARKS)};
}

/* One round of steps, walking silently and running, facing a: painted ahead under the start screen, so the first steps never stall
   (the first pictures are much the slowest, until the browser has learnt the painter). */
export function stepsAhead(a) {
  const round = o => Array.from({length: STEPS}, (_, i) => poseOf({a, step: i / STEPS * TAU, ride: 0, steer: 0, sway: 0, dark: 0, ...o}));
  return [...round({pace: 0.3, low: 1}), ...round({pace: 1, low: 0})];
}

/* ---------------------------------------------------------------- the model */

/* The parts of the figure in a pose: points are [forward, to its right, up], in world units, the feet round 0, 0, 0. A part is a round
   limb from a to b, ra to rb thick, or an egg (its middle c, its radii r, tilted forward by tilt). Each has its colour from the place on
   it, col(q): q.f, s, z the place; u how far along a limb; h, ff how far up and forward in an egg (h: the height on a limb); df, ds, dz the
   place from its middle (from a, for a limb). hands: where they are, by side (-1 left, 1 right). */
export function model({pace = 0, step = 0, low = 0, ride = 0, steer = 0, sway = 0}) {
  const m = Math.min(1, pace * 6), parts = [], HIP = 16, LEG = 7.3, roll = 0.24 * steer * ride;
  const lean = lerp((0.05 + 0.24 * pace) * m + 0.42 * low, 0.2 - 0.12 * Math.abs(steer), ride), give = 0.05 * Math.sin(sway);
  const limb = (a, b, ra, rb, col) => parts.push({a, b, ra, rb, col}), egg = (c, r, col, tilt = 0) => parts.push({c, r, col, tilt});
  const feet = [], hands = {};
  let lowest = 99;
  for (const sd of [-1, 1]) {
    // the legs swing against each other with the steps, bent in a crouch; riding, one foot well ahead with its knee bent
    const p = step + (sd > 0 ? Math.PI : 0);
    const th = lerp(m * (0.32 + 0.24 * pace) * Math.sin(p) + 0.04 + 0.62 * low, sd < 0 ? 0.98 + give : -0.5 - give, ride);
    const kn = lerp(m * (0.35 + 0.85 * pace) * Math.max(0, Math.cos(p)) + 0.08 + 1.15 * low, sd < 0 ? 1.1 + 2 * give : 0.16, ride);
    const hip = [0, sd * 2.1, HIP], knee = [Math.sin(th) * LEG, sd * 2.75, HIP - Math.cos(th) * LEG];
    const ankle = [knee[0] + Math.sin(th - kn) * LEG, sd * 3.1, knee[2] - Math.cos(th - kn) * LEG];
    lowest = Math.min(lowest, ankle[2]);
    feet.push({sd, hip, knee, ankle, kn});
  }
  const dz = 1.5 - lowest, up = p => [p[0], p[1], p[2] + dz];   // the lower foot stands on the sand
  // the body leans forward from the hips, and to the side it turns to on a ride
  const cl = Math.cos(lean), sl = Math.sin(lean), L = ([f, s, z]) => { const h = z - HIP; return up([f * cl + h * sl, s + h * roll, HIP + h * cl - f * sl]); };
  for (const {sd, hip, knee, ankle, kn} of feet) {
    const H = up(hip), K = up(knee), A = up(ankle), toe = [A[0] + 2.7, A[1] + sd * 0.35, A[2] - 0.25 - Math.min(1.2, kn)];
    limb(H, K, 2.35, 1.8, q => q.s * sd > 3.6 && q.u > 0.2 && q.u < 0.85 ? plate : mx(suit, suitDark, 0.45 * wave(q.u * 32 + q.f)));
    limb(K, A, 1.85, 1.45, q => mx(suit, suitDark, 0.4 * wave(q.u * 22 + q.s * 1.5)));
    egg([K[0] + 1, K[1], K[2]], [1.25, 1.5, 1.8], () => plate);
    limb([A[0] - 0.3, A[1], A[2]], toe, 1.5, 1.2, q => q.z < 0.75 ? sole : suitDark);
  }
  egg(L([0, 0, 17.6]), [2.8, 3.9, 4], q => mx(suit, suitDark, 0.5 * wave(q.h * 5.5)), lean);
  egg(L([0, 0, 18.4]), [3.15, 4.1, 1.05], () => plateLit, lean);                                                          // the belt and its plate
  egg(L([2.5, 0, 16.7]), [0.9, 1.7, 2.3], () => plate, lean);
  egg(L([0, 0, 23.6]), [3.35, 5.1, 4.9], q => mx(plate, plateLit, 0.4 * wave(q.h * 3.6) * (q.ff > 0 ? 1 : 0.6)), lean);    // the chest plate
  egg(L([2.6, 0, 22.2]), [1.3, 1.35, 3], q => mx(plateLit, sole, 0.8 * sstep(0.5, 0.9, wave(q.h * 4.4))), lean);           // its middle, with slots
  egg(L([-2.7, 0, 24]), [1.6, 2.7, 3.7], q => mx(plateLit, plate, sstep(0.3, 0.8, wave(q.h * 3.4))), lean);                // the pack on its back
  for (const sd of [-1, 1]) {
    limb(L([2.2, sd * 1.3, 28.2]), L([3.35, sd * 2.5, 25]), 0.5, 0.5, () => hose);
    limb(L([3.35, sd * 2.5, 25]), L([2.7, sd * 3.1, 21]), 0.5, 0.5, () => hose);
    limb(L([-1.4, sd * 1.6, 28.2]), L([-3.2, sd * 2.6, 25]), 0.5, 0.5, () => hose);
    // the arms swing against the legs, the elbows bent at a run; riding, each holds a line, pulled in on the side it turns to
    const p = step + (sd > 0 ? 0 : Math.PI), an = m * (0.3 + 0.55 * pace) * Math.sin(p), el = 0.18 + m * (0.25 + pace), U = 5.6;
    const sh = [0, sd * 5.5, 26.2];
    let eb = [Math.sin(an) * U, sd * (6.9 - 0.3 * m), 26.2 - Math.cos(an) * U];
    let ha = [eb[0] + Math.sin(an + el) * 5.4, sd * (7.5 - 1.3 * pace), eb[2] - Math.cos(an + el) * 5.4];
    if (ride > 0) {
      const pull = clamp(0.35 + 0.65 * steer * sd), rh = mx([8.6, sd * 4.6, 24.2], [0.2, sd * 7.6, 18.6], pull);
      const d = Math.hypot(rh[0] - sh[0], rh[1] - sh[1], rh[2] - sh[2]), b = Math.sqrt(Math.max(0.2, 30 - d * d / 4));
      const re = [(rh[0] + sh[0]) / 2 - b * 0.55, (rh[1] + sh[1]) / 2 + sd * b * 0.45, (rh[2] + sh[2]) / 2 - b * 0.7];
      ha = mx(ha, rh, ride); eb = mx(eb, re, ride);
    }
    hands[sd] = L(ha);
    limb(L(sh), L(eb), 1.85, 1.5, q => mx(suit, suitDark, 0.4 * wave(q.u * 26)));
    limb(L(eb), L(ha), 1.55, 1.2, q => q.u < 0.22 ? plate : mx(suit, suitDark, 0.4 * wave(q.u * 24)));
    egg(L([sh[0] + Math.sin(an) * (1 - ride), sd * 6.1, 25.4]), [1.95, 1.6, 2.4], () => plate, lean);
    egg(L([ha[0] + 0.2, ha[1], ha[2] - 0.6]), [1.35, 1.15, 1.5], () => glove);
  }
  limb(L([0, 0, 27.6]), L([0.3, 0, 29.4]), 2.6, 2.15, q => mx(suit, suitDark, 0.6 * wave(q.h * 5)));                        // the collar
  const neck = L([0, 0, 28.5]), hd = v => [neck[0] + v[0], neck[1] + v[1], neck[2] + v[2]];                                  // the head stays level
  egg(hd([2.3, 0, 1]), [1.25, 1.45, 1.25], () => plate);                                                                   // the mask at the chin
  egg(hd([0.6, 0, 4]), [2.75, 2.4, 3.2], q => {
    if (q.dz < -0.75 + 0.35 * Math.abs(q.ds)) return hair;                                                                 // the beard
    if (q.df <= 0) return skin;
    if (Math.hypot((Math.abs(q.ds) - 1) / 0.55, (q.dz - 0.55) / 0.38) < 1) return eye;
    return Math.hypot((Math.abs(q.ds) - 1.05) / 0.8, (q.dz - 1.3) / 0.2) < 1 ? hair : skin;                                // the brows
  });
  egg(hd([1, 0, 3.9]), [2.75, 0.5, 0.75], () => skin);                                                                     // the nose
  egg(hd([-0.35, 0, 4.9]), [2.95, 2.75, 3], q => mx(hair, hairLit, 0.7 * wave(q.ds * 5 + q.df * 1.7) * wave(q.df * 3)));
  return {parts, hands};
}

/* ---------------------------------------------------------------- the picture */

// the light, as the rest of the game's from the top left: [across, down the field, up], and as the slanted view sees it, coming round
// a little so the figure's front is never dark; which way is up in that view
const LIGHT = (() => { const [x, y, z] = unit([-0.6, -0.42, 0.85]); return unit([x, y * SP - z * CP, Math.max(0.6, z * SP + y * CP)]); })();
const UP = [0, -CP, SP];
const FAR = -1e9;
const MEET = 1.5;   // how far round a pixel, in world units, a nearer part shades it

// the painter's own pixels, made once for a size and used again for every picture: the depth, the way each faces, how far along a limb,
// and the part it shows
let buf = {n: 0};
function buffers(n) {
  if (buf.n !== n) buf = {n, z: new Float32Array(n * n), nx: new Float32Array(n * n), ny: new Float32Array(n * n), nz: new Float32Array(n * n), u: new Float32Array(n * n), id: new Uint8Array(n * n)};
  buf.z.fill(FAR);
  return buf;
}

/* The shadow the parts lay on the sand to the lower right, len long (1: the day's) and soft: a grid of cells, blurred, from x, y (world
   units from the feet) on. */
function castShadow(parts, ca, sa, {len, soft}) {
  const cell = 0.5 * soft, lie = 0.27 * len, lay = ([f, s, z]) => [f * ca - s * sa + z * lie, f * sa + s * ca + z * lie];
  const rods = parts.map(p => (p.c ? [lay([p.c[0], p.c[1], p.c[2] - p.r[2] * 0.6]), lay([p.c[0], p.c[1], p.c[2] + p.r[2] * 0.6]), Math.min(p.r[0], p.r[1])]
    : [lay(p.a), lay(p.b), p.ra]));
  let x0 = 99, y0 = 99, x1 = -99, y1 = -99;
  for (const [a, b, r] of rods) { x0 = Math.min(x0, a[0] - r, b[0] - r); x1 = Math.max(x1, a[0] + r, b[0] + r); y0 = Math.min(y0, a[1] - r, b[1] - r); y1 = Math.max(y1, a[1] + r, b[1] + r); }
  x0 -= 4 * cell; y0 -= 4 * cell;   // room for the blur
  const w = Math.ceil((x1 - x0) / cell) + 5, h = Math.ceil((y1 - y0) / cell) + 5;
  let g = new Float32Array(w * h), to = new Float32Array(w * h);
  for (const [a, b, r] of rods) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dd = dx * dx + dy * dy || 1;
    const i0 = Math.floor((Math.min(a[0], b[0]) - r - x0) / cell), i1 = Math.ceil((Math.max(a[0], b[0]) + r - x0) / cell);
    const j0 = Math.floor((Math.min(a[1], b[1]) - r - y0) / cell), j1 = Math.ceil((Math.max(a[1], b[1]) + r - y0) / cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = x0 + i * cell - a[0], py = y0 + j * cell - a[1], t = clamp((px * dx + py * dy) / dd), ex = px - dx * t, ey = py - dy * t;
      if (ex * ex + ey * ey < r * r) g[j * w + i] = 1;
    }
  }
  for (let pass = 0; pass < 6; pass++) {   // three soft passes across and down
    const d = pass % 2 ? w : 1;
    for (let o = d; o < w * h - d; o++) to[o] = (g[o - d] + g[o] + g[o + d]) / 3;
    [g, to] = [to, g];
  }
  return {g, w, h, x: x0, y: y0, cell};
}

/* One picture of a pose at res pixels a world unit; shadow: the light's (light.js: its length, blur and strength against the day's).
   Returns {x, y, w, h, data}: its pixels (RGBA) and where they lie in the BOX square, and hands: where each is from the feet, in
   world units on the screen. */
export function paint(pose, res, shadow) {
  const N = Math.ceil(BOX * res), half = N / 2, foot = N * FOOT, {z: Z, nx: NX, ny: NY, nz: NZ, u: U, id: ID} = buffers(N);
  const ca = Math.cos(pose.a), sa = Math.sin(pose.a), {parts, hands} = model(pose);
  // from the figure's own [forward, right, up] to the view's [across, down the screen, toward the eye]
  const cam = ([f, s, z]) => { const x = f * ca - s * sa, y = f * sa + s * ca; return [x, y * SP - z * CP, z * SP + y * CP]; };
  let bx0 = N, by0 = N, bx1 = 0, by1 = 0;
  const pad = Math.ceil(MEET * res) + 1, inside = v => clamp(v, pad, N - 1 - pad);   // the figure stays this far from the square's edge, so looking round a pixel never leaves it
  const range = (x0, y0, x1, y1) => {
    const i0 = inside(Math.floor(x0 * res + half)), i1 = inside(Math.ceil(x1 * res + half)), j0 = inside(Math.floor(y0 * res + foot)), j1 = inside(Math.ceil(y1 * res + foot));
    bx0 = Math.min(bx0, i0); bx1 = Math.max(bx1, i1); by0 = Math.min(by0, j0); by1 = Math.max(by1, j1);
    return [i0, j0, i1, j1];
  };
  // every part laid into the pixels: at each, the part nearest the eye stays
  parts.forEach((P, id) => {
    if (P.c) {
      const c = cam(P.c), ct = Math.cos(P.tilt), st = Math.sin(P.tilt), [r0, r1, r2] = P.r, R = Math.max(r0, r1, r2);
      const [a0, a1, a2] = [cam([ct, 0, -st]).map(v => v / r0), cam([0, 1, 0]).map(v => v / r1), cam([st, 0, ct]).map(v => v / r2)];
      const A = a0[2] * a0[2] + a1[2] * a1[2] + a2[2] * a2[2], [i0, j0, i1, j1] = range(c[0] - R, c[1] - R, c[0] + R, c[1] + R);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = (i + 0.5 - half) / res - c[0], dy = (j + 0.5 - foot) / res - c[1];
        const u0 = a0[0] * dx + a0[1] * dy, u1 = a1[0] * dx + a1[1] * dy, u2 = a2[0] * dx + a2[1] * dy;
        const B = u0 * a0[2] + u1 * a1[2] + u2 * a2[2], q = B * B - A * (u0 * u0 + u1 * u1 + u2 * u2 - 1);
        if (q <= 0) continue;
        const D = (Math.sqrt(q) - B) / A, o = j * N + i;
        if (c[2] + D <= Z[o]) continue;
        const w0 = u0 + D * a0[2], w1 = u1 + D * a1[2], w2 = u2 + D * a2[2];
        const x = w0 * a0[0] + w1 * a1[0] + w2 * a2[0], y = w0 * a0[1] + w1 * a1[1] + w2 * a2[1], z = w0 * a0[2] + w1 * a1[2] + w2 * a2[2], l = Math.sqrt(x * x + y * y + z * z);
        Z[o] = c[2] + D; NX[o] = x / l; NY[o] = y / l; NZ[o] = z / l; ID[o] = id;
      }
      return;
    }
    const p = cam(P.a), q = cam(P.b), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], dr = P.rb - P.ra, R = Math.max(P.ra, P.rb), den = dx * dx + dy * dy - dr * dr;
    const [i0, j0, i1, j1] = range(Math.min(p[0], q[0]) - R, Math.min(p[1], q[1]) - R, Math.max(p[0], q[0]) + R, Math.max(p[1], q[1]) + R);
    const side = den > 1e-6 ? dz / Math.sqrt(den * (den + dz * dz)) : 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const ex = (i + 0.5 - half) / res - p[0], ey = (j + 0.5 - foot) / res - p[1];
      // the limb is a row of balls: the one nearest the eye here, t along it, and how far its surface stands toward the eye (squared, G)
      let t = dz > 0 ? 1 : 0;
      if (den > 1e-6) {
        const tm = (P.ra * dr + ex * dx + ey * dy) / den, G = P.ra * P.ra - ex * ex - ey * ey + den * tm * tm;
        if (G <= 0) continue;
        t = clamp(tm + side * Math.sqrt(G));
      }
      const r = P.ra + dr * t, x = ex - dx * t, y = ey - dy * t, G = r * r - x * x - y * y;
      if (G <= 0) continue;
      const g = Math.sqrt(G), D = p[2] + dz * t + g, o = j * N + i;
      if (D <= Z[o]) continue;
      Z[o] = D; NX[o] = x / r; NY[o] = y / r; NZ[o] = g / r; U[o] = t; ID[o] = id;
    }
  });
  // the crop: the figure and its shadow
  const sh = castShadow(parts, ca, sa, shadow), shadeA = 0.4 * shadow.alpha;
  bx0 = Math.max(0, Math.min(bx0, Math.floor(sh.x * res + half))); by0 = Math.max(0, Math.min(by0, Math.floor(sh.y * res + foot)));
  bx1 = Math.min(N - 1, Math.max(bx1, Math.ceil((sh.x + sh.w * sh.cell) * res + half))); by1 = Math.min(N - 1, Math.max(by1, Math.ceil((sh.y + sh.h * sh.cell) * res + foot)));
  const w = bx1 - bx0 + 1, h = by1 - by0 + 1, data = new Uint8ClampedArray(w * h * 4);
  const dark = pose.dark, tint = mx(day, night, dark).map(v => v / 255 * 1.04), rim = [0, 1, 2].map(k => dark * 120 * moon[k] / 255 + (1 - dark) * 70 * sun[k] / 255);
  // where parts meet it is darker: how much nearer the eye the pixels round this one are
  const ring = Int32Array.from({length: 12}, (_, i) => { const r = (i % 2 ? 1 : 0.5) * MEET * res; return Math.round(Math.cos(i / 12 * TAU) * r) + N * Math.round(Math.sin(i / 12 * TAU) * r); });
  const at = {f: 0, s: 0, z: 0, u: 0, h: 0, ff: 0, df: 0, ds: 0, dz: 0};
  for (let j = by0; j <= by1; j++) for (let i = bx0; i <= bx1; i++) {
    const o = j * N + i, to = ((j - by0) * w + i - bx0) * 4, X = (i + 0.5 - half) / res, Y = (j + 0.5 - foot) / res;
    // the shadow here, smoothly between its cells
    const gx = (X - sh.x) / sh.cell, gy = (Y - sh.y) / sh.cell, gi = Math.floor(gx), gj = Math.floor(gy);
    let s = 0;
    if (gi >= 0 && gj >= 0 && gi < sh.w - 1 && gj < sh.h - 1) {
      const c = gj * sh.w + gi, fx = gx - gi, fy = gy - gj;
      s = shadeA * lerp(lerp(sh.g[c], sh.g[c + 1], fx), lerp(sh.g[c + sh.w], sh.g[c + sh.w + 1], fx), fy);
    }
    let cover = 0;   // a soft edge: see-through where the figure ends
    if (Z[o] > FAR) { for (let v = -N; v <= N; v += N) for (let u = -1; u < 2; u++) if (Z[o + v + u] > FAR) cover++; cover = Math.min(1, cover / 8); }
    const alpha = cover + s * (1 - cover);
    if (alpha <= 0) continue;
    data[to + 3] = 255 * alpha;
    const under = s * (1 - cover) / alpha, over = cover / alpha;
    if (!cover) { data[to] = SHADOW[0]; data[to + 1] = SHADOW[1]; data[to + 2] = SHADOW[2]; continue; }
    const z = Z[o];
    let occ = 0;
    for (let k = 0; k < 12; k++) { const d = Z[o + ring[k]] - z - 0.35; if (d > 0) occ += d < 2 ? d / 2 : 1; }
    // the place on the part, back in the figure's own [forward, right, up]
    const P = parts[ID[o]], c = P.c || P.a, wy = Y * SP + z * CP;
    at.f = X * ca + wy * sa; at.s = -X * sa + wy * ca; at.z = z * SP - Y * CP;
    at.df = at.f - c[0]; at.ds = at.s - c[1]; at.dz = at.z - c[2];
    if (P.c) { const ct = Math.cos(P.tilt), st = Math.sin(P.tilt); at.u = 0; at.h = at.df * st + at.dz * ct; at.ff = at.df * ct - at.dz * st; } else { at.u = U[o]; at.h = at.z; at.ff = 0; }
    const col = P.col(at), nx = NX[o], ny = NY[o], nz = NZ[o], lit = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]), sky = 0.5 + 0.5 * (ny * UP[1] + nz * UP[2]);
    const lum = (0.4 + 0.24 * sky + 0.7 * lit) * (1 - 0.6 * occ / 12), edge = (1 - nz) * (1 - nz) * lit;
    for (let k = 0; k < 3; k++) data[to + k] = Math.min(255, col[k] * lum * tint[k] + edge * rim[k]) * over + SHADOW[k] * under;
  }
  const on = {};
  for (const sd of [-1, 1]) { const [x, y] = cam(hands[sd]); on[sd] = {x, y}; }
  return {x: bx0, y: by0, w, h, data, hands: on};
}

/* The pictures kept for reuse, keep of them at most (the longest unused goes first). shadowOf(dark): the light's shadow then. get(pose, res) gives a pose's picture, painted
   if it is not kept yet. */
export function pictures(keep, shadowOf) {
  const kept = new Map();
  let at = 0;
  return {
    get(pose, res) {
      if (res !== at) { kept.clear(); at = res; }   // the phone turned
      const key = Object.values(pose).map(v => v.toFixed(2)).join();
      let p = kept.get(key);
      if (p) kept.delete(key);
      else { p = paint(pose, res, shadowOf(pose.dark)); if (kept.size >= keep) kept.delete(kept.keys().next().value); }
      kept.set(key, p);
      return p;
    },
  };
}
