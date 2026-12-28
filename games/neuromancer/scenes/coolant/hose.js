/* Coolant's hose: the line on a tile, a clear hose in chrome fittings; three of them meet in a round manifold. Where a point lies on it,
   and the way the liquid takes through it. Numbers only; the pictures are made in parts.js. Lengths are cells. */
import {SIDE} from '../line.js';

export const TUBE = .088;    // half as wide as the hose
export const HUB = .165;     // the manifold's radius
export const FITTING = .12;  // how far from a tile's side the fittings hide the liquid
const BEND = .3;             // a corner's radius
const ARC = BEND * Math.PI / 2, STRAIGHT = .5 - BEND;

/* For each kind as motion.js has it unturned: how far a point is across the hose from its middle, and how far along it. One object,
   filled in anew each time, as this is asked for every point of a picture. */
const spot = {across: 0, along: 0};
export function find(kind, x, y) {
  const R = BEND, put = (across, along) => { spot.across = across; spot.along = along; return spot; };
  if (kind === 'I') return put(x, y);
  if (kind === 'T') return x > 0 && Math.abs(y) <= x ? put(y, x) : put(x, y);
  if (y <= -R && Math.abs(x) < R) return put(x, y + R);
  if (x >= R) return put(-y, ARC + x - R);
  return put(R - Math.hypot(x - R, y + R), R * Math.atan2(y + R, R - x));
}

/* The point a share u of the way from side `from` to side `to`, in even steps, and which way it goes there: [x, y, dx, dy], in cells
   from the tile's middle. square: through the middle, as in a manifold. */
export function passage(from, to, square, u) {
  const [ax, ay] = SIDE[from].map(v => v * 2), [bx, by] = SIDE[to].map(v => v * 2);
  if (square || ax === -bx && ay === -by) return u < .5 ? [ax * (.5 - u), ay * (.5 - u), -ax, -ay] : [bx * (u - .5), by * (u - .5), bx, by];
  const d = u * (ARC + 2 * STRAIGHT), left = ARC + 2 * STRAIGHT - d;
  if (d < STRAIGHT) return [ax * (.5 - d), ay * (.5 - d), -ax, -ay];
  if (left < STRAIGHT) return [bx * (.5 - left), by * (.5 - left), bx, by];
  const a = (d - STRAIGHT) / BEND, c = Math.cos(a), s = Math.sin(a);
  return [(ax * (1 - s) + bx * (1 - c)) * BEND, (ay * (1 - s) + by * (1 - c)) * BEND, bx * s - ax * c, by * s - ay * c];
}
