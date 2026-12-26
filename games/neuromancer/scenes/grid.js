/* Icebreaker: the grid, as a Phaser scene in CSS pixels (README 4.6 and 10.6): the entry point and the data core outside its left
   and right edges, the tiles, black ICE, locks and the hold's bar. It only draws: the state, the layout and the motion come from
   the glue (view). */
import * as S from '../sim/index.js';
import {DIRS, solved} from '../sim/grid.js';
import {LOOK} from '../tuning.js';
import {COL, fillBox, strokeBox, line, shape, inCssPixels} from './look.js';

const T = S.tuning;

export function gridScene(Phaser, view) {
  return class GridScene extends Phaser.Scene {
    constructor() { super('ib-grid'); }

    create() {
      this.g = this.add.graphics();
      inCssPixels(this, view.dpr, () => this.draw());
    }

    draw() {
      const g = this.g.clear(), s = view.get(), {grid} = s, {n} = grid, {x0, y0, cs} = view.layout();
      const live = new Set(s.live), done = s.mode !== 'play' || solved(grid, live);
      const wire = Math.max(3, cs * 0.16), r = cs * 0.22;
      // the entry point, left of its row, and the data core, right of its row
      const ey = y0 + (grid.r0 + 0.5) * cs, entry = live.size ? COL.mag : COL.cyan;
      line(g, x0 - cs * 0.45, ey, x0 + 2, ey, wire, entry);
      shape(g, [[x0 - cs * 0.5 - r, ey - r], [x0 - cs * 0.5 + r * 0.6, ey], [x0 - cs * 0.5 - r, ey + r]], entry);
      const cy = y0 + (grid.r1 + 0.5) * cs, cx = x0 + n * cs + cs * 0.42, d = r * 1.3;
      line(g, x0 + n * cs - 2, cy, cx, cy, wire, done ? COL.mag : COL.dim);
      shape(g, [[cx, cy - d], [cx + d, cy], [cx, cy + d], [cx - d, cy]], done ? COL.mag : COL.ink, {width: 2.5, color: done ? COL.mag : COL.cyan});
      grid.cells.forEach((c, i) => {
        const x = x0 + (i % n) * cs, y = y0 + Math.floor(i / n) * cs;
        if (c.black) this.black(g, s, x, y, cs);
        else this.tile(g, s, c, i, x, y, cs, wire, live.has(i) ? COL.mag : COL.cyan);
      });
      grid.cells.forEach((c, i) => {
        const f = view.motion.flash(i, s.tick);
        if (f > 0) fillBox(g, x0 + (i % n) * cs + 2, y0 + Math.floor(i / n) * cs + 2, cs - 4, cs - 4, 4, COL.frost, 0.6 * f);
      });
    }

    /* Black ICE: a deep red cell with a cross, pulsing while it arms. */
    black(g, s, x, y, cs) {
      const armed = s.arming === 0, p = view.reducedMotion ? 1 : 0.5 + 0.5 * Math.sin(S.seconds(s.tick) * LOOK.pulseRate);
      const cx = x + cs / 2, cy = y + cs / 2, q = cs * 0.22;
      fillBox(g, x + 2, y + 2, cs - 4, cs - 4, 4, COL.red, armed ? 1 : 0.35 + 0.5 * p);
      line(g, cx - q, cy - q, cx + q, cy + q, 3, COL.redHi);
      line(g, cx + q, cy - q, cx - q, cy + q, 3, COL.redHi);
    }

    tile(g, s, c, i, x, y, cs, wire, color) {
      const cx = x + cs / 2, cy = y + cs / 2, reach = cs / 2 - 2;
      fillBox(g, x + 2, y + 2, cs - 4, cs - 4, 4, COL.tile);
      strokeBox(g, x + 2, y + 2, cs - 4, cs - 4, 4, 1, COL.edge);
      const a = -view.motion.left(i, s.tick) * Math.PI / 2, cos = Math.cos(a), sin = Math.sin(a);
      for (const [bit, dr, dc] of DIRS)
        if (c.m & bit) line(g, cx, cy, cx + (dc * cos - dr * sin) * reach, cy + (dc * sin + dr * cos) * reach, wire, color);
      g.fillStyle(color, 1).fillCircle(cx, cy, wire * 0.62);
      if (c.lock) {   // a frost outline with filled corners
        strokeBox(g, x + 3, y + 3, cs - 6, cs - 6, 4, 2.5, COL.frost);
        const k = cs * 0.16;
        for (const [px, py, sx, sy] of [[x + 5, y + 5, 1, 1], [x + cs - 5, y + 5, -1, 1], [x + 5, y + cs - 5, 1, -1], [x + cs - 5, y + cs - 5, -1, -1]])
          shape(g, [[px, py], [px + k * sx, py], [px, py + k * sy]], COL.frost);
      }
      if (s.held && s.held.cell === i) {   // how far the hold has come; red if there is no icebreaker to spend
        const share = Math.min(1, S.seconds(s.held.ticks) / T.holdBreak);
        fillBox(g, x + 2, y + cs - 6, (cs - 4) * share, 4, 0, s.breakers > 0 ? COL.frost : COL.redHi);
      }
    }
  };
}
