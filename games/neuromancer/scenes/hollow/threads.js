/* The Hollow theme's threads: the web that leaves a slab's split pipe and spreads over the stone, the frayed threads round a slab that is
   torn out of the wall, and the knots grown round the joint between two pipes. Shapes only; the pictures are made in parts.js. */
import {clamp, hash, lerp, noise, sdSeg, smin} from '../kit.js';

/* ---- the web ---- */
/* Where threads leave the pipe, for the three kinds of line unturned: x, y and the direction in radians. */
const ROOTS = {
  I: [[0, -.3, -2.6], [0, -.17, .25], [0, .12, 2.75], [0, .24, -.3], [0, .36, 2.5]],
  L: [[0, -.33, -2.8], [.04, -.19, 2.7], [.117, -.117, 2.25], [.22, -.03, 1.6], [.16, -.075, -.8], [.36, 0, 1.2]],
  T: [[0, -.3, -2.75], [0, 0, 2.95], [0, .29, 2.8], [.13, -.02, -.85], [.14, .02, .8], [.33, 0, 1.2]],
};
const BOXES = 12;   // squares along a tile's side: a point looks only at the threads near its own
const boxOf = v => Math.min(BOXES - 1, Math.max(0, Math.floor((v + .5) * BOXES)));

function webOf(kind) {
  const parts = [], PIECES = 9;
  function grow(x, y, a, long, wide, seed, forks) {
    for (let k = 0; k < PIECES; k++) {
      a += (hash(seed, k, 57) - .5) * .5;
      const nx = x + Math.cos(a) * long / PIECES, ny = y + Math.sin(a) * long / PIECES;
      if (Math.max(Math.abs(nx), Math.abs(ny)) > .468) return;   // it stays on its slab
      parts.push([x, y, nx, ny, wide * (1 - .72 * k / PIECES), wide * (1 - .72 * (k + 1) / PIECES)]);
      x = nx; y = ny;
      if (forks && (k === 1 || k === 3 || k === 5)) grow(x, y, a + (k === 3 ? 1 : -1) * (seed % 2 ? 1 : -1) * (.85 + .25 * hash(seed, k, 60)), long * (.62 - .05 * k), wide * .62, seed * 7 + k, false);
    }
  }
  ROOTS[kind].forEach(([x, y, a], i) => grow(x, y, a, .34 + .13 * hash(i, 1, 58), .0165, i + 11 * kind.charCodeAt(0), true));
  const boxes = Array.from({length: BOXES * BOXES}, (_, b) => parts.filter(p => sdSeg((b % BOXES + .5) / BOXES - .5, (Math.floor(b / BOXES) + .5) / BOXES - .5, ...p.slice(0, 4)) < .15));
  return (x, y) => {
    let e = 9;
    for (const [ax, ay, bx, by, w0, w1] of boxes[boxOf(y) * BOXES + boxOf(x)]) {
      const dx = bx - ax, dy = by - ay, f = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
      e = smin(e, Math.hypot(x - ax - dx * f, y - ay - dy * f) - lerp(w0, w1, f), .02);
    }
    return e;
  };
}
/* How far a point is from the web on a slab of this kind, below 0 on a thread. */
export const WEB = {I: webOf('I'), L: webOf('L'), T: webOf('T')};

/* ---- the frayed threads, from the edge of a slab to the rim of its hole ---- */
const FRAY = Array.from({length: 28}, (_, k) => {
  const u = (Math.floor(k / 4) + .5 + .6 * (hash(k, 1, 76) - .5)) / 7 - .5, out = .54 + .06 * hash(k, 2, 76), v = u + .09 * (hash(k, 3, 76) - .5);
  return [...[[u, -.45, v, -out], [.45, u, out, v], [u, .45, v, out], [-.45, u, -out, v]][k % 4], .011 + .008 * hash(k, 4, 76)];
});
export function frayEdge(x, y) {
  let e = 9;
  for (const [ax, ay, bx, by, w] of FRAY) {
    const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    e = smin(e, Math.hypot(x - ax - dx * t, y - ay - dy * t) - w * (1 - .7 * t), .025);
  }
  return e;
}

/* ---- the knot round a joint, for a line left to right, in two halves that tear apart ---- */
export function knotEdge(x, y) {
  const far = Math.abs(x), t = clamp((far - .05) / .08), waist = .158 - .3 * Math.max(0, far - .05) - .05 * t * t * (3 - 2 * t) * (.5 + .5 * Math.cos(y * 88 + 1));
  return Math.max(Math.abs(y) - waist, far - .172 - .036 * Math.cos(y * 88 + 1) - .02 * Math.cos(y * 47));
}
/* How far inside its half (0 the left, 1 the right) a point is; the tear between them is jagged. */
export const halfOf = (half, x, y) => (half ? x : -x) + .013 * Math.cos(y * 70);
/* The threads it is wound of, 0 between two of them to 1 on top of one. */
export function strand(x, y) {
  const a = .5 + .5 * Math.cos(y * 62 + 34 * x + 1.2 * Math.sin(x * 17 + 1)), b = .5 + .5 * Math.cos(y * 58 - 38 * x + 1.4 * Math.sin(x * 14 + 4));
  return Math.max(a ** 1.6, .85 * b ** 1.6) * (.75 + .35 * noise(x * 24 + 9, y * 24 + 9, 65));
}
