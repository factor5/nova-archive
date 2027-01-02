/* Icebreaker: the shape of the live line as far as the light has run (README 11.5), for a theme to draw along. No Phaser, no page. */
import {clamp, lerp} from './kit.js';

export const SIDE = {1: [0, -.5], 2: [.5, 0], 4: [0, .5], 8: [-.5, 0]};   // the middle of each side, in cells from the tile's middle
const SIDES = [1, 2, 4, 8];
const STEPS = 6;   // points from a side to the middle of a straight line
const curves = new Map();

/* The sides a tile's light leaves by, for one tile o of motion.js's light. */
export const outsOf = o => SIDES.filter(b => o.m & b && b !== o.from);

/* The points of a line across a tile from side a to side b, round (0, 0), in cells. bend is how a corner goes: a number rounds it (0 a
   square one, .5 a quarter circle), {cut} cuts it off, straight across from `cut` before the middle to `cut` after it. */
function curve(a, b, bend) {
  const R = bend.cut ? 0 : bend, key = [a, b, R, bend.cut].join();
  if (curves.has(key)) return curves.get(key);
  const [ax, ay] = SIDE[a], [bx, by] = SIDE[b], out = [];
  if (bend.cut && ax !== -bx && ay !== -by) {
    const c = bend.cut * 2;   // only its four points, about as far apart: closer together, a wide glow would fold over itself inside the corner
    out.push([ax, ay], [ax * c, ay * c], [bx * c, by * c], [bx, by]);
  } else if ((ax === -bx && ay === -by) || R === 0) {
    for (let k = 0; k <= STEPS; k++) out.push([ax * (1 - k / STEPS), ay * (1 - k / STEPS)]);
    for (let k = 1; k <= STEPS; k++) out.push([bx * k / STEPS, by * k / STEPS]);
  } else {
    const A = [ax * 2, ay * 2], B = [bx * 2, by * 2], cx = (A[0] + B[0]) * R, cy = (A[1] + B[1]) * R, on = .25 + R / 2;
    if (R < .5) out.push([ax, ay], [A[0] * on, A[1] * on]);   // a quarter circle has no straight ends
    for (let k = 0; k <= 8; k++) { const u = k / 8 * Math.PI / 2; out.push([cx - B[0] * R * Math.cos(u) - A[0] * R * Math.sin(u), cy - B[1] * R * Math.cos(u) - A[1] * R * Math.sin(u)]); }
    if (R < .5) out.push([B[0] * on, B[1] * on], [bx, by]);
  }
  curves.set(key, out);
  return out;
}

/* The point a share u of the way from side a to side b, in cells from the tile's middle. */
export function along(a, b, bend, u) {
  const pts = curve(a, b, bend), f = clamp(u) * (pts.length - 1), k = Math.min(Math.floor(f), pts.length - 2), [p, q] = [pts[k], pts[k + 1]];
  return [lerp(p[0], q[0], f - k), lerp(p[1], q[1], f - k)];
}

/* The same in even steps, for what is carried along the line at one speed, and which way it goes there: [x, y, dx, dy]. bend: a corner's
   radius, 0 through the middle. */
export function evenly(a, b, bend, u) {
  const [ax, ay] = SIDE[a].map(v => v * 2), [bx, by] = SIDE[b].map(v => v * 2), R = ax === -bx && ay === -by ? 0 : bend, straight = .5 - R, arc = R * Math.PI / 2;
  const d = clamp(u) * (arc + 2 * straight), left = arc + 2 * straight - d;
  if (d < straight) return [ax * (.5 - d), ay * (.5 - d), -ax, -ay];
  if (left <= straight) return [bx * (.5 - left), by * (.5 - left), bx, by];
  const w = (d - straight) / R, c = Math.cos(w), s = Math.sin(w);
  return [(ax * (1 - s) + bx * (1 - c)) * R, (ay * (1 - s) + by * (1 - c)) * R, bx * s - ax * c, by * s - ay * c];
}

/* The live line as runs of points in CSS pixels, each as far as the light has come and with its tile as `cell`. No two runs lie on each other, so added light
   stays even: a T is its stem, then its two arms from the middle. X(cell), Y(cell): a tile's middle; bend: as for curve. */
export function liveRuns(light, {X, Y, cs}, bend) {
  const runs = [];
  for (const o of light.values()) {
    if (o.p <= 0) continue;
    const i = o.cell, outs = outsOf(o), place = ([x, y]) => [X(i) + x * cs, Y(i) + y * cs];
    const cut = (pts, from, end) => {   // the points from `from` to `end`, the last one part of the way
      const r = pts.slice(from, Math.floor(end) + 1).map(place), k = Math.floor(end), f = end - k;
      if (f > 0) { const [p, q] = [pts[k], pts[k + 1]]; r.push(place([lerp(p[0], q[0], f), lerp(p[1], q[1], f)])); }
      if (r.length > 1) { r.cell = i; runs.push(r); }
    };
    if (outs.length === 1) { const pts = curve(o.from, outs[0], bend); cut(pts, 0, o.p * (pts.length - 1)); continue; }
    const end = o.p * 2 * STEPS;
    cut(curve(o.from, outs[0], 0), 0, Math.min(end, STEPS));
    if (end > STEPS) for (const b of outs) cut(curve(o.from, b, 0), STEPS, end);
  }
  return runs;
}
