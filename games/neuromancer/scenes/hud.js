/* Icebreaker: the HUD, as a Phaser scene in CSS pixels over the grid (README 10.6): the clock as a draining bar and in seconds, the
   grid's number, the icebreakers held, and the warning while black ICE arms. It only draws the state. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {COL, FONT, css, fillBox, strokeBox, shape, inCssPixels} from './look.js';

const T = S.tuning;
const EDGE = 26;   // CSS pixels: clear of the frame's corner ornaments
const ROW = 40;    // the line of words and icebreakers under the clock's bar

export function hudScene(Phaser, view) {
  return class HudScene extends Phaser.Scene {
    constructor() { super('ib-hud'); }

    create() {
      const text = (size, color, originX) => this.add.text(0, 0, '', {fontFamily: FONT, fontSize: size + 'px', color: css(color),
        resolution: view.dpr()}).setOrigin(originX, 0.5);
      this.g = this.add.graphics();
      this.clock = text(14, COL.text, 0);
      this.clockLow = text(16, COL.redHi, 0);   // the last seconds: larger and red
      this.number = text(12, COL.mute, 0.5);
      this.arming = text(12, COL.redHi, 0.5).setText(W.HUD.arming);
      inCssPixels(this, view.dpr, () => this.draw());
    }

    draw() {
      const g = this.g.clear(), s = view.get(), {w, h} = view.size(), left = S.seconds(s.clock), low = left <= T.beatFrom;
      const bar = w - 2 * EDGE;
      fillBox(g, EDGE, 14, bar, 8, 4, COL.tile);
      strokeBox(g, EDGE, 14, bar, 8, 4, 1, COL.edge);
      fillBox(g, EDGE, 14, bar * left / T.clockMax, 8, 4, low ? COL.redHi : COL.cyan);
      (low ? this.clockLow : this.clock).setText(W.HUD.clock(Math.ceil(left))).setPosition(EDGE, ROW);
      this.clock.setVisible(!low); this.clockLow.setVisible(low);
      this.number.setText(W.HUD.grid(s.grid.number)).setPosition(w / 2, ROW);
      for (let i = 0; i < T.breakersMax; i++) {   // a hexagon for each icebreaker you can hold, filled for each one held
        const x = w - EDGE - 8 - i * 20, corners = [0, 1, 2, 3, 4, 5].map(k => k * Math.PI / 3 + Math.PI / 6);
        shape(g, corners.map(a => [x + Math.cos(a) * 7, ROW + Math.sin(a) * 7]), i < s.breakers ? COL.frost : COL.ink, {width: 1.5, color: COL.frost});
      }
      const {y0, cs} = view.layout(), under = y0 + s.grid.n * cs + 16;   // under the grid, or over it on a short screen
      this.arming.setVisible(s.mode === 'play' && s.arming > 0).setPosition(w / 2, under < h - 8 ? under : y0 - 8);
    }
  };
}
