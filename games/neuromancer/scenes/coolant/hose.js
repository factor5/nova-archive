/* Coolant's hose: the line on a tile, a clear hose in chrome fittings; three of them meet in a round manifold. Where a point lies on it,
   and the way the liquid takes through it. Numbers only; the pictures are made in parts.js. Lengths are cells. */
import {evenly} from '../line.js';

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

/* The point a share u of the way from side `from` to side `to`, in even steps, and which way it goes there (line.js, evenly). square:
   through the middle, as in a manifold. */
export const passage = (from, to, square, u) => evenly(from, to, square ? 0 : BEND, u);
