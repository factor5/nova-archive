/* Spice Run: how the player's figure moves (README 10.5 and 10.10): the look state, worked out each frame from how the player moves
   (walker(), track(), stand(): the facing, the steps, the crouch of a silent walk, the riding stance and which line it pulls, where it
   is drawn, the footprints and the puffs of sand), and drawPrints(), drawPuffs() and drawLines() on the world's Graphics. It reads the state
   and never changes it; the catch distance stays the rules' playerR. The figure itself is painted by stillsuit.js.
   Colours are in look.js, the first-guess numbers (size, turn, strides, fades, moves between poses) in tuning.js. */
import {COL, LINE, mix} from './look.js';
import {glow} from './worm.js';

const TAU = Math.PI * 2;
// the light comes from the top left, as the rocks are lit (a unit vector towards it), fixed in the world
const LIGHT = {x: -0.6, y: -0.8};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ang = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;

/* ---------------------------------------------------------------- the look state */

/* A fresh look state: facing up, standing, nothing on the sand. steps counts every footprint laid (the tests read it); stride: how
   far into the next one (0 to 1); pace, low, ride: how fast it is drawn moving, how far it crouches and how far into the riding stance
   (0 to 1 each); worm: the one it rides (-1 on foot), wdir: the way that one faced, steer: how hard it turns (-1 left to 1 right);
   sway: the ride's slow give of the knees; noise: yours at the last frame; move: the way from one place to stand to another as it mounts or gets off (stand()). */
export function walker() {
  return {a: -Math.PI / 2, x: null, y: null, t: null, w: 0, h: 0, level: 0, stride: 0, side: 1, noise: 0, steps: 0, prints: [], puffs: [],
    pace: 0, low: 0, ride: 0, worm: -1, wdir: 0, steer: 0, sway: 0, at: null, move: null};
}

/* The step's phase for the drawing: the foot whose print is laid stands under the body as it is laid. */
export const stepPhase = k => Math.PI * (k.steps + Math.min(1, k.stride));

/* One frame: s is the simulation's state, L the look tuning, rnd the scenes' seeded randomness, still reduced motion. */
export function track(k, s, L, rnd, still) {
  const P = s.player, t = s.t, C = s.tuning;
  // a new run (the clock went back): start afresh; a new level: the sand is swept and it stands on foot, the facing stays
  if (k.t === null || t < k.t) Object.assign(k, walker(), {t, x: P.x, y: P.y, w: s.w, h: s.h, level: s.level});
  if (k.level !== s.level) { k.prints.length = k.puffs.length = 0; Object.assign(k, {level: s.level, stride: 0, pace: 0, low: 0, ride: 0, worm: -1, steer: 0, at: null, move: null}); }
  // the phone turned: everything on the sand scales with the world, so the jump is no step
  if (k.w !== s.w || k.h !== s.h) {
    const sx = s.w / k.w, sy = s.h / k.h;
    for (const p of [...k.prints, ...k.puffs, k.at, k.move]) if (p) { p.x *= sx; p.y *= sy; }
    k.x *= sx; k.y *= sy; k.w = s.w; k.h = s.h;
  }
  const dt = t - k.t;
  k.t = t;
  k.prints = k.prints.filter(p => t - p.t0 < L.printFade);
  k.puffs = k.puffs.filter(p => t - p.t0 < p.life);
  if (dt <= 0) return k;   // no tick this frame (paused, the vision card)
  const dx = P.x - k.x, dy = P.y - k.y, moved = Math.hypot(dx, dy), ease = T => 1 - Math.exp(-dt / T);
  k.x = P.x; k.y = P.y;
  const turn = want => { k.a = ang(k.a + ang(want - k.a) * ease(L.turn)); };
  // riding or on foot; a ride the level's end or death cuts short stays as it was (the picture holds under the card or the last screen)
  const on = s.ride ? s.ride.worm : s.end || s.mode === 'card' ? k.worm : -1, w = s.worms[on];
  if (on !== k.worm) { k.worm = on; k.steer = 0; k.move = k.at && {...k.at, t0: t}; if (w) k.wdir = w.dir; }
  // a jump (mounting, getting off) is no walk
  const jump = moved > C.maxSpeed * dt * 1.5 + 1, speed = w || jump ? 0 : moved / dt, run = speed > C.quietBelow * C.maxSpeed + 1e-6;
  k.pace += (Math.min(1, speed / C.maxSpeed) - k.pace) * ease(L.poseFor);
  // the crouch says you are silent, so none while your noise rises or holds (running against the field's edge moves you slowly, but loudly)
  const loud = s.noise > 0 && s.noise >= k.noise;
  k.noise = s.noise;
  k.low += ((speed > 0 && !run && !loud ? 1 : 0) - k.low) * ease(L.poseFor);
  k.ride = clamp(k.ride + (w ? dt : -dt) / L.mountFor);
  // riding: you face the worm's way, pull in the line on the side it turns to, and leave no footprints
  if (w) {
    k.steer += (clamp(ang(w.dir - k.wdir) / (C.rideTurn * dt), -1, 1) - k.steer) * ease(L.steerFor);
    k.wdir = w.dir;
    if (!still) k.sway += dt * L.swaySpeed;
    turn(w.dir);
    return k;
  }
  if (jump || moved < 1e-6) return k;   // standing: the facing stays
  turn(Math.atan2(dy, dx));
  k.stride += moved / (run ? L.strideRun : L.strideWalk);
  if (k.stride < 1) return k;
  // a step: a footprint a little to one side, the other foot next time; at a run a scuff and a puff of sand kicked back
  k.stride = 0; k.side = -k.side; k.steps++;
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

/* Where the figure stands as it is drawn: at to (the player's place, or the ridden worm's back), going there smoothly from where it
   stood as it mounts or gets off (README 10.10: only the drawing moves, never the rules' place). */
export function stand(k, to, L) {
  const m = k.move, q = m ? clamp((k.t - m.t0) / L.mountFor) : 1, f = q * q * (3 - 2 * q);
  if (q >= 1) k.move = null;
  k.at = m ? {x: m.x + (to.x - m.x) * f, y: m.y + (to.y - m.y) * f} : {x: to.x, y: to.y};
  return k.at;
}

/* Which line the figure pulls in: the one on the side its worm turns to, neither while it goes straight. */
export const pulled = k => (Math.abs(k.steer) < 0.25 ? null : k.steer > 0 ? 'right' : 'left');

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

/* ---------------------------------------------------------------- the hook lines of a ride */

const DOTS = 12;

/* The two lines from the hands to the steel hooks in the worm's sides (README 10.10), the one it pulls in taut, the other slack: a soft
   shadow on the worm from the pool, and on g the line with its light side and the hook. hands, hooks: by side (-1 left, 1 right), {x, y}
   and, for a hook, a: the way it points; steer: as the figure's. */
export function drawLines(g, pool, hands, hooks, steer, li) {
  const c = pair => mix(pair[0], pair[1], li.dark);
  for (const sd of [-1, 1]) {
    const a = hands[sd], b = hooks[sd], sag = 3 * (1 - clamp(0.5 + 0.5 * steer * sd)), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + sag;
    const pts = Array.from({length: DOTS + 1}, (_, i) => { const u = i / DOTS, v = 1 - u; return {x: v * v * a.x + 2 * u * v * mx + u * u * b.x, y: v * v * a.y + 2 * u * v * my + u * u * b.y}; });
    for (let i = 0; i < DOTS; i++) {
      const p = pts[i], q = pts[i + 1], off = 2.6 * (1 - (i + 0.5) / DOTS) * li.shadow.len;   // the hook's end lies on the worm, the hand's is above it
      glow(pool, (p.x + q.x) / 2 + off * 0.6, (p.y + q.y) / 2 + off * 0.8, Math.hypot(q.x - p.x, q.y - p.y) / 2 + 1.3, COL.figShadow, 0.35 * li.shadow.alpha, 1.3, Math.atan2(q.y - p.y, q.x - p.x));
    }
    g.lineStyle(1.05, c(LINE.dark), 1); g.strokePoints(pts);
    g.lineStyle(0.4, c(LINE.lit), 1); g.strokePoints(pts.map(p => ({x: p.x - 0.15, y: p.y - 0.2})));
    const hx = b.x + Math.cos(b.a) * 3.2, hy = b.y + Math.sin(b.a) * 3.2;
    g.lineStyle(1.7, c(LINE.hook), 1); g.lineBetween(b.x, b.y, hx, hy);
    g.lineStyle(0.6, c(LINE.hookLit), 1); g.lineBetween(b.x, b.y, hx, hy);
  }
}
