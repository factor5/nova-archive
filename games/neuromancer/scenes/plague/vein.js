/* Plague's vein: the line on a tile, a soft hollow tube that can break into beads, each of which becomes a virus when the tile turns.
   Numbers only; the pictures are made in parts.js. Lengths are cells. */
import {smin, sstep, wireD} from '../kit.js';
import {evenly} from '../line.js';

export const VEIN = .084;   // half as wide as the vein
const BEND = .4;            // a corner's radius

/* Where a vein breaks into beads, for each kind as motion.js has it unturned. */
export const BEADS = {
  I: [[0, -.4], [0, -.215], [0, 0], [0, .215], [0, .4]],
  L: [[0, -.42], [.03, -.235], [.117, -.117], [.235, -.03], [.42, 0]],
  T: [[0, -.4], [0, -.215], [0, 0], [0, .215], [0, .4], [.215, 0], [.4, 0]],
};
const smax = (a, b, k) => -smin(-a, -b, k);

/* How far (x, y) is from the vein's wall, negative inside. broken: 0 whole to 1 all beads. */
export function veinAt(kind, x, y, broken = 0) {
  const end = .5 - Math.max(Math.abs(x), Math.abs(y)), sway = kind === 'I' ? .012 * Math.sin((x + y) * 10) * sstep(0, .15, end) : 0;
  const middle = kind === 'T' ? smin(Math.abs(x), x > 0 ? Math.abs(y) : Math.hypot(x, y), .13) : wireD(kind, x + sway, y, BEND);
  const thick = VEIN + .007 * Math.cos((x - y) * 23) + .03 * sstep(.11, 0, end);   // uneven, and wider where it meets the next
  let e = smax(middle - thick * (1 - 1.3 * broken), .008 - end, .07);
  if (broken > 0) {
    let bead = 9;
    for (const [bx, by] of BEADS[kind]) bead = Math.min(bead, Math.hypot(x - bx, y - by));
    e = smin(e, bead - .088 * sstep(0, .55, broken), .07);
  }
  return e;
}

/* The point a share u of the way from side `from` to side `to`, in even steps (line.js, evenly). square: through the middle, as in a T. */
export const passage = (from, to, square, u) => evenly(from, to, square ? 0 : BEND, u);
