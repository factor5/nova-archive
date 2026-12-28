/* Synapse's neuron: the line on a tile, as a shape that can change. It has a body and an arm to each side the tile opens to, with short
   thin twigs on the free sides. When its tile turns it is not turned like a wheel: the arms draw in, flow round to their new sides,
   roots first and tips after, and reach out again (README 11.2). Numbers only; the pictures are made in parts.js. Lengths are cells. */
import {TAU, clamp, lerp, noise, smin, sstep} from '../kit.js';
import {eased} from '../brush.js';

const QUARTER = TAU / 4;
const STEPS = 8;    // pieces an arm is made of
/* For each kind as motion.js has it unturned: where its arms go, in quarter turns from north; its body; and its twigs, [way, length]. */
const ARMS = {I: [0, 2], L: [0, 1], T: [0, 1, 2]}, BODY = {I: [0, 0], L: [.065, -.065], T: [.03, 0]};
const TWIGS = {I: [[.86, .27], [1.2, .2], [2.88, .27], [3.2, .19]], L: [[2.1, .26], [2.52, .3], [3, .24]], T: [[2.72, .25], [3.06, .3], [3.4, .2]]};

const way = (q, r) => [Math.sin(q * QUARTER) * r, -Math.cos(q * QUARTER) * r];
const turned = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/* A point of the curve from a to c that leans towards b. */
const bow = (a, b, c, t) => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]];
/* An arm: its points, how thick it is at each, and whether it is only a twig. */
const limb = (from, lean, to, thick, twig = false) => {
  const at = Array.from({length: STEPS + 1}, (_, k) => k / STEPS);
  return {points: at.map(t => bow(from, lean, to, t)), radii: at.map(thick), twig};
};

/* The neuron of a kind, its arms drawn in by lift and flowed round by part of a quarter turn (both 0 to 1). */
export function neuronOf(kind, lift = 0, part = 0) {
  const body = turned(BODY[kind], QUARTER * eased(part)).map(v => v * (1 - .75 * lift)), last = Math.max(1, ARMS[kind].length - 1);
  const arms = ARMS[kind].map((a, j) => {
    const late = .22 * (1 - j / last), root = eased(clamp(part * 1.55 - late)), tip = eased(clamp(part * 1.55 - late - .33));
    const long = lerp(.412, .245 + .03 * Math.sin(part * Math.PI), lift);
    return limb(body, way(a + root, long * .56), way(a + tip, long), t => lerp(lerp(.098, .056, sstep(0, .55, t)) + .026 * sstep(.66, 1, t), .085 - .035 * t, lift));
  });
  const twigs = TWIGS[kind].map(([a, long]) => {
    const q = a + eased(part);
    return limb(body, way(q - .1, long * .5), way(q + .16 * (1 - lift), long * (1 - .5 * lift) + .04), t => .036 * (1 - t) + .009, true);
  });
  return {arms: [...arms, ...twigs], body, radius: .118 + .035 * lift};
}
/* A nerve that leads from the middle of the entry point or the core to the grid: to the right (side 1) or the left (-1). */
export const leadOf = side => ({arms: [limb([0, 0], [side * .15, 0], [side * .3, 0], t => .062 + .03 * sstep(.6, 1, t) + .02 * sstep(.4, 0, t))], body: [0, 0], radius: .05});

/* Where a point lies on a neuron: e below 0 inside; across (-1..1) and along (0..1) the nearest arm; core below 0 in the body; twig,
   whether it is on one. One object, filled in anew each time, as this is asked for every point of a picture. */
const spot = {e: 0, across: 0, along: 0, core: 0, twig: false};
export function find(neuron, x, y) {
  const core = Math.hypot(x - neuron.body[0], y - neuron.body[1]) - neuron.radius;
  let e = core, twig = 9, best = 9;
  spot.core = core; spot.across = spot.along = 0;
  for (const {points, radii, twig: thin} of neuron.arms) {
    let near = 9, across = 0, along = 0;
    for (let k = 0; k < STEPS; k++) {
      const [ax, ay] = points[k], dx = points[k + 1][0] - ax, dy = points[k + 1][1] - ay, long = dx * dx + dy * dy + 1e-9;
      const f = clamp(((x - ax) * dx + (y - ay) * dy) / long), ox = x - ax - dx * f, oy = y - ay - dy * f, r = lerp(radii[k], radii[k + 1], f), d = Math.sqrt(ox * ox + oy * oy) - r;
      if (d < near) { near = d; across = (oy * dx - ox * dy) / Math.sqrt(long) / r; along = (k + f) / STEPS; }
    }
    if (thin) { twig = Math.min(twig, near); continue; }
    e = smin(e, near, .07);
    if (near < best) { best = near; spot.across = clamp(across, -1, 1); spot.along = along; }
  }
  spot.twig = twig < e; spot.e = smin(e, twig, .035);
  return spot;
}
/* How the bundle's fibres lie at the point just found, -1 to 1: they twist along an arm and wind round the body. */
export function fibreAt({across, along, core, twig}, x, y) {
  if (twig) return 0;
  const twist = Math.cos(Math.asin(across) * 5 + along * 7), wound = Math.cos((x * .75 + y * .66 + .25 * noise(x * 7 + 9, y * 7 + 9, 4)) * 85);
  return lerp(twist, wound * .8, sstep(-.005, -.06, core));
}

/* The way an impulse takes over a tile whose neuron lies rot quarter turns round: the point a share u of the way from the middle of side
   `from`, through the body, to the middle of side `to`. Sides are points too, in cells from the tile's middle. */
export function passage(kind, rot, from, to, u) {
  const body = turned(BODY[kind], rot % 4 * QUARTER), [x, y] = u < .5 ? from : to;
  return bow(body, [x / 2, y / 2], [x, y], Math.abs(u - .5) * 2);
}
/* The ways a neuron's arms point, in radians from the right, once it lies rot quarter turns round. */
export const reach = (kind, rot) => ARMS[kind].map(a => (a + rot - 1) * QUARTER);
