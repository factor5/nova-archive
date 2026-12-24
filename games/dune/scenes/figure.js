/* Spice Run: the player's look (README 10.5, ideas 55 to 60), a hooded walker seen from above, painted (style A of the prototype,
   slim, no outlines, no halo). Two parts, both the scenes' own, never rules:
   - walker() and track(): the look state worked out each frame from how the player moves (the facing, the cloak's speed, the
     footprints and the puffs of sand). It reads the state and never changes it; the catch distance stays the rules' playerR.
   - paintFigure(): the figure painted with Canvas 2D (gradients and a blurred shadow, which Phaser's Graphics cannot draw) into the
     world scene's canvas texture, and drawPrints() / drawPuffs() on the world's Graphics.
   Colours are in look.js, the first-guess numbers (size, turn, strides, fades) in tuning.js; the shapes' numbers are the drawing. */
import {COL, mix} from './look.js';

const TAU = Math.PI * 2;
// the light comes from the top left, as the rocks are lit (a unit vector towards it), fixed in the world
const LIGHT = {x: -0.6, y: -0.8};
// the figure's canvas, in world units at figSize 1: room for the longest flapping cloak, its shadow and the shadow's blur
export const FIG_BOX = 56;

const ang = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;

/* ---------------------------------------------------------------- the look state */

/* A fresh look state: facing up, nothing on the sand. steps counts every footprint laid (the tests read it). */
export function walker() {
  return {a: -Math.PI / 2, x: null, y: null, t: null, w: 0, h: 0, level: 0, dist: 0, side: 1, sp: 0, steps: 0, prints: [], puffs: []};
}

/* One frame: s is the simulation's state, L the look tuning, rnd the scenes' seeded randomness, still reduced motion. */
export function track(k, s, L, rnd, still) {
  const P = s.player, t = s.t, C = s.tuning;
  // a new run (the clock went back): start afresh; a new level: the sand is swept, the facing stays
  if (k.t === null || t < k.t) Object.assign(k, walker(), {t, x: P.x, y: P.y, w: s.w, h: s.h, level: s.level});
  if (k.level !== s.level) { k.level = s.level; k.prints.length = k.puffs.length = 0; k.dist = 0; }
  // the phone turned: everything on the sand scales with the world, so the jump is no step
  if (k.w !== s.w || k.h !== s.h) {
    const sx = s.w / k.w, sy = s.h / k.h;
    for (const p of [...k.prints, ...k.puffs]) { p.x *= sx; p.y *= sy; }
    k.x *= sx; k.y *= sy; k.w = s.w; k.h = s.h;
  }
  const dt = t - k.t;
  k.t = t;
  k.prints = k.prints.filter(p => t - p.t0 < L.printFade);
  k.puffs = k.puffs.filter(p => t - p.t0 < p.life);
  if (dt <= 0) return k;   // no tick this frame (paused, the vision card)
  const dx = P.x - k.x, dy = P.y - k.y, moved = Math.hypot(dx, dy);
  k.x = P.x; k.y = P.y;
  const speed = moved / dt, turn = want => { k.a += ang(want - k.a) * (1 - Math.exp(-dt / L.turn)); k.a = ang(k.a); };
  k.sp = Math.min(1, speed / C.maxSpeed);
  // riding: you face the worm's way, the cloak flaps in the wind, and you leave no footprints
  if (s.ride) {
    const w = s.worms[s.ride.worm];
    if (w) turn(w.dir);
    k.dist = 0;
    return k;
  }
  // a jump (mounting, getting off) is no walk
  if (moved > C.maxSpeed * dt * 1.5 + 1) { k.dist = 0; return k; }
  if (moved < 1e-6) return k;   // standing: the facing stays
  const run = speed > C.quietBelow * C.maxSpeed + 1e-6;
  turn(Math.atan2(dy, dx));
  k.dist += moved;
  if (k.dist < (run ? L.strideRun : L.strideWalk)) return k;
  // a step: a footprint a little to one side, the other foot next time; at a run a scuff and a puff of sand kicked back
  k.dist = 0; k.side = -k.side; k.steps++;
  const a = Math.atan2(dy, dx), f = L.figSize, x = P.x - Math.sin(a) * 2.2 * f * k.side, y = P.y + Math.cos(a) * 2.2 * f * k.side;
  k.prints.push({x, y, a, run, t0: t, spray: run ? Array.from({length: 3}, () => [-3.5 - rnd() * 3, (rnd() - 0.5) * 3, 0.35 + rnd() * 0.35]) : []});
  if (run && !still) for (let i = 0; i < 4; i++) {
    const q = (rnd() - 0.5) * 2;
    const [back, out] = L.puffSpeed;
    k.puffs.push({x, y, vx: -Math.cos(a) * back - Math.sin(a) * q * out, vy: -Math.sin(a) * back + Math.cos(a) * q * out, t0: t,
      life: L.puffLife[0] + rnd() * (L.puffLife[1] - L.puffLife[0])});
  }
  return k;
}

/* ---------------------------------------------------------------- footprints and puffs, on the world's Graphics */

/* A filled ellipse turned by a. */
function ellipse(g, x, y, rx, ry, a, c, op) {
  const pts = [], ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < 12; i++) {
    const u = i / 12 * TAU, px = Math.cos(u) * rx, py = Math.sin(u) * ry;
    pts.push({x: x + px * ca - py * sa, y: y + px * sa + py * ca});
  }
  g.fillStyle(c, op);
  g.fillPoints(pts, true);
}

/* The footprints: a dent with a lit lip on the side away from the light; a run's longer, with a scuff behind and kicked-up grains.
   They fade over printFade; in the sand's own shaded and lit colours, in the light (li, light.js). */
export function drawPrints(g, k, t, li, L) {
  const dent = li.sand.shade, lip = li.sand.lit, f = L.figSize;
  for (const p of k.prints) {
    const op = Math.min(1, (1 - (t - p.t0) / L.printFade) * 1.6), ca = Math.cos(p.a), sa = Math.sin(p.a);
    if (op <= 0) continue;
    if (p.run) {
      ellipse(g, p.x - 2.6 * f * ca, p.y - 2.6 * f * sa, 2.6 * f, 0.9 * f, p.a, dent, 0.28 * op);
      g.fillStyle(lip, 0.7 * op);
      for (const [dx, dy, r] of p.spray) g.fillCircle(p.x + (dx * ca - dy * sa) * f, p.y + (dx * sa + dy * ca) * f, r * f);
    }
    const rx = (p.run ? 2.1 : 1.6) * f, ry = (p.run ? 1.15 : 0.95) * f;
    ellipse(g, p.x - LIGHT.x * 0.45 * f, p.y - LIGHT.y * 0.45 * f, rx, ry, p.a, lip, 0.75 * op);
    ellipse(g, p.x + LIGHT.x * 0.25 * f, p.y + LIGHT.y * 0.25 * f, rx, ry, p.a, dent, 0.7 * op);
  }
}

/* The puffs: small clouds of sand thrown back from a running step, each with its faint shadow, growing as they fade. */
export function drawPuffs(g, k, t, li, L) {
  const shade = li.sand.shade, c = mix(li.sand.ground, li.sand.lit, 0.6), hi = mix(c, COL.puffHi, 0.3), f = L.figSize;
  for (const p of k.puffs) {
    const q = (t - p.t0) / p.life;
    if (q < 0 || q >= 1) continue;
    const x = p.x + p.vx * q * p.life, y = p.y + p.vy * q * p.life, r = (1 + 3 * q) * f, op = 0.6 * (1 - q);
    ellipse(g, x + 0.7 * f * li.shadow.len, y + f * li.shadow.len, r, r * 0.8, 0, shade, op * 0.45);
    g.fillStyle(c, op * 0.45); g.fillCircle(x, y, r);
    g.fillStyle(hi, op * 0.7); g.fillCircle(x - r * 0.2, y - r * 0.25, r * 0.55);
  }
}

/* ---------------------------------------------------------------- the figure, painted with Canvas 2D */

const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

/* A closed curve through the points (Catmull-Rom as Béziers; ten below 1 gives firmer corners). */
function smooth(ctx, pts, ten) {
  const n = pts.length, d = 6 / ten;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / d, p1[1] + (p2[1] - p0[1]) / d, p2[0] - (p3[0] - p1[0]) / d, p2[1] - (p3[1] - p1[1]) / d, p2[0], p2[1]);
  }
  ctx.closePath();
}
function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
function rad(ctx, x0, y0, r0, x1, y1, r1, stops) { const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }

/* The figure's shape in its own units (the front along +x, the middle at 0, 0): slim, narrow shoulders, a small hood a little longer
   than wide, a long cloak ending in a point behind, whose hem trails further and flaps faster and wider the faster you go (sp 0 to
   1); still: it hangs still. */
function shape(sp, t, still) {
  const Wd = 6.2, hr = 4.2, hx = 3.2, back = -11, point = 2.8;
  const trail = 1 + 3.4 * sp, amp = still ? 0 : (0.15 + 1.5 * Math.pow(sp, 1.3)) * Math.min(1, sp * 6), fr = 7 + 9 * sp;
  const side = [[4.6, 2.4], [2.6, 4.8], [-1.6, Wd], [-6.8, Wd - 0.4]], cloak = [[5.6, 0], ...side], n = 7;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), y = (Wd - 1.8) * (1 - 2 * u), mid = 1 - Math.abs(1 - 2 * u);
    cloak.push([back - trail * (0.7 + 0.3 * mid) - point * mid + amp * 0.7 * Math.sin(t * fr * 1.3 + i * 0.7),
      y + amp * Math.sin(t * fr + i * 1.1) * (0.4 + 0.6 * (1 - mid * 0.3))]);
  }
  cloak.push(...side.slice().reverse().map(([x, y]) => [x, -y]));
  const hood = [];
  for (let i = 0; i <= 10; i++) { const a = -2.2 + 4.4 * i / 10; hood.push([hx + Math.cos(a) * hr * 1.12, Math.sin(a) * hr * 0.92]); }
  hood.push([hx - hr - 3.2, 0]);
  return {cloak, hood, hx, hr, Wd, back: back - trail};
}

/* A shape's shadow on the sand: drawn far off the canvas with only its shadow brought back, so it blurs on every browser. off is
   in the figure's units, fixed in the world (the light does not turn with the figure). */
function castShadow(ctx, path, base, unit, off, blur, alpha) {
  const far = 4000;
  ctx.save();
  ctx.setTransform(unit, 0, 0, unit, base.x - far, base.y);
  ctx.rotate(base.a);
  ctx.shadowColor = rgba(COL.figShadow, alpha); ctx.shadowBlur = blur * unit;
  ctx.shadowOffsetX = far + off.x * unit; ctx.shadowOffsetY = off.y * unit;
  ctx.fillStyle = '#000'; path(); ctx.fill();
  ctx.restore();
}

/* A pale edge on the side towards the light: warm by day, cool moonlight and stronger at night. */
function rim(ctx, path, L, cl, w) {
  ctx.save(); path(); ctx.clip(); path();
  ctx.strokeStyle = lin(ctx, L.x * 10, L.y * 10, -L.x * 4, -L.y * 4, [[0, rgba(cl.rim, cl.rimA)], [0.6, rgba(cl.rim, cl.rimA * 0.4)], [1, rgba(cl.rim, 0)]]);
  ctx.lineWidth = w * 2; ctx.stroke();
  ctx.restore();
}

/* Paint the figure on a cleared canvas, its middle at (cx, cy) in canvas pixels, unit: canvas pixels per figure unit, facing a; sp: how fast
   it moves (0 to 1), t: the clock for the cloak's flapping, dark: how far night has fallen, shadow: the light's (light.js: its
   length, blur and strength against the day's), still: reduced motion. */
export function paintFigure(ctx, {cx, cy, unit, a, sp, t, dark, shadow = {len: 1, soft: 1, alpha: 1}, still}) {
  const g = shape(sp, t, still), m = (d, n) => mix(COL[d], COL[n], dark);
  const cl = {cloak: m('cloak', 'cloakNight'), shade: m('cloakShade', 'cloakShadeNight'), lit: m('cloakLit', 'cloakLitNight'),
    hem: m('hem', 'hemNight'), face: m('face', 'faceNight'), rim: m('cloakLit', 'moon'), rimA: 0.55 + 0.35 * dark};
  // the light in the figure's own turned frame
  const L = {x: LIGHT.x * Math.cos(-a) - LIGHT.y * Math.sin(-a), y: LIGHT.x * Math.sin(-a) + LIGHT.y * Math.cos(-a)};
  const cloakPath = () => smooth(ctx, g.cloak, 0.55), hoodPath = () => smooth(ctx, g.hood, 0.55), base = {x: cx, y: cy, a};
  // the soft shadow on the sand to the lower right: long by day, shorter, softer and fainter at night (84)
  const sA = 0.42 * shadow.alpha, sl = shadow.len, sb = 2.6 * shadow.soft;
  castShadow(ctx, cloakPath, base, unit, {x: 2 * sl, y: 2.8 * sl}, sb, sA);
  castShadow(ctx, hoodPath, base, unit, {x: 2.6 * sl, y: 3.64 * sl}, sb, sA * 0.7);
  ctx.save();
  ctx.setTransform(unit, 0, 0, unit, cx, cy);
  ctx.rotate(a);
  const lit = rgba(cl.lit), mid = rgba(cl.cloak), dk = rgba(mix(cl.cloak, cl.shade, 0.75));
  // the cloak: one soft gradient along the light
  cloakPath();
  ctx.fillStyle = lin(ctx, L.x * 11, L.y * 11, -L.x * 11 - 3, -L.y * 11, [[0, lit], [0.42, mid], [1, dk]]); ctx.fill();
  ctx.save(); cloakPath(); ctx.clip();
  // the hem darker, as cloth folding under
  ctx.fillStyle = lin(ctx, -4, 0, g.back, 0, [[0, rgba(cl.hem, 0)], [1, rgba(cl.hem, 0.6)]]); ctx.fillRect(g.back - 3, -12, 12, 24);
  // folds: soft wide shading from the shoulders back, each with a lit side
  for (const sd of [-1, 1]) for (const f of [0.35, 0.7]) {
    const y0 = sd * g.Wd * f;
    ctx.beginPath(); ctx.moveTo(0, y0 * 0.7); ctx.quadraticCurveTo(-5, y0 * 1.05, g.back + 1.5, y0 * 1.1);
    ctx.strokeStyle = rgba(cl.shade, 0.16); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.3, y0 * 0.7 - 0.6 * sd); ctx.quadraticCurveTo(-4.7, y0 * 1.05 - 0.6 * sd, g.back + 1.8, y0 * 1.1 - 0.6 * sd);
    ctx.strokeStyle = rgba(cl.lit, 0.2); ctx.lineWidth = 1.2; ctx.stroke();
  }
  // the hood's soft shade on the shoulders
  const sx = g.hx - L.x * 2.2, sy = -L.y * 2.2;
  ctx.fillStyle = rad(ctx, sx, sy, 0, sx, sy, g.hr * 1.6, [[0, rgba(cl.shade, 0.45)], [1, rgba(cl.shade, 0)]]);
  ctx.fillRect(-12, -12, 24, 24);
  ctx.restore();
  rim(ctx, cloakPath, L, cl, 0.9);
  // the hood: a soft highlight towards the light, the dark opening of the face at the front, its fold down the back
  hoodPath();
  ctx.fillStyle = rad(ctx, g.hx + L.x * g.hr * 0.45, L.y * g.hr * 0.45, 0.3, g.hx, 0, g.hr * 1.5, [[0, lit], [0.45, mid], [1, dk]]); ctx.fill();
  ctx.save(); hoodPath(); ctx.clip();
  const fx = g.hx + g.hr * 0.66;
  ctx.fillStyle = rad(ctx, fx + 0.6, 0, 0.2, fx + 0.2, 0, g.hr * 0.6, [[0, rgba(cl.face, 0.855)], [0.7, rgba(cl.face, 0.675)], [1, rgba(cl.face, 0)]]);
  ctx.beginPath(); ctx.ellipse(fx + 0.3, 0, g.hr * 0.42, g.hr * 0.6, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(g.hx - g.hr * 0.1, 0); ctx.lineTo(g.hx - g.hr - 2, 0);
  ctx.strokeStyle = rgba(cl.shade, 0.35); ctx.lineWidth = 0.8; ctx.stroke();
  ctx.restore();
  rim(ctx, hoodPath, L, cl, 0.8);
  ctx.restore();
}
