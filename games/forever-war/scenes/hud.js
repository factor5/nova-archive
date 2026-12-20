/* Long Tour: the HUD, the tour banner and the joystick, as a Phaser scene over the field (README 10.5 and 10.6). Its camera
   works in CSS pixels (zoom = the pixel ratio), so the HUD keeps today's sizes on any screen and never shakes.
   It only draws: the state and the joystick come from the glue (view.get(), view.joystick()). While the ship travels to the
   next tour it shows one travel line (README 4.9). */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {C, css, FONT, system} from './look.js';

const T = S.tuning;
const EDGE = 24;   // CSS pixels: clear of the frame's corner ornaments

export function hudScene(Phaser, view) {
  return class HudScene extends Phaser.Scene {
    constructor() { super('lt-hud'); }

    create() {
      const d = view.dpr();
      const text = (x, y, size, color) => this.add.text(x, y, '', {fontFamily: FONT, fontSize: size + 'px', color: css(color), resolution: d});
      this.g = this.add.graphics();
      this.tourText = text(EDGE, EDGE + 18, 12, C.dim);
      this.bladeText = text(EDGE, EDGE + 34, 12, C.stasisLine).setText(W.HUD.blade);
      this.banner = text(0, 0, 22, C.text).setOrigin(0.5, 0.5).setAlign('center');
      this.travelText = text(0, 0, 14, C.dim).setOrigin(0.5, 0.5).setAlign('center');
      this.refit = () => {
        const dd = view.dpr(), w = this.scale.width / dd, h = this.scale.height / dd;
        this.cameras.main.setViewport(0, 0, this.scale.width, this.scale.height).setOrigin(0, 0).setZoom(dd).setScroll(0, 0);
        this.banner.setPosition(w / 2, h * 0.3).setWordWrapWidth(Math.max(40, w - 40));
        this.travelText.setPosition(w / 2, h * 0.3).setWordWrapWidth(Math.max(40, w - 40));
      };
      this.refit();
      this.scale.on('resize', this.refit);
      this.events.once('shutdown', () => this.scale.off('resize', this.refit));
    }

    set(obj, value) { if (obj.text !== value) obj.setText(value); }

    update() {
      const s = view.get(), g = this.g, fight = s.mode === 'fight';
      g.clear();
      // armour, tour and time left, the weapon
      for (let i = 0; i < Math.max(s.player.armour, 0); i++) {
        g.fillStyle(C.amber, 1); g.fillRoundedRect(EDGE + i * 16, EDGE, 12, 12, 2);
        g.lineStyle(1.5, C.ink, 1); g.strokeRoundedRect(EDGE + i * 16, EDGE, 12, 12, 2);
      }
      this.set(this.tourText, W.HUD.tour(s.tour, fight ? Math.max(0, Math.ceil(T.tourSeconds - s.tourT)) : null));
      this.bladeText.setVisible(fight && s.stasis);
      // the tour banner at the start of each tour
      const banner = fight && s.tourT < view.look.bannerSeconds;
      this.banner.setVisible(banner);
      if (banner && this.bannerFor !== s.tour) {   // set once per tour: changing a text's style redraws its texture
        this.bannerFor = s.tour;
        this.banner.setFontSize(s.stasis ? 20 : 22).setColor(css(s.stasis ? C.stasisLine : C.text));
        this.set(this.banner, s.stasis ? W.HUD.stasisBanner : W.HUD.banner(s.tour, s.tour === 1 ? view.ship : null));
      }
      // while travelling (README 4.9): one line, picked by the next tour's system
      const travelling = s.mode === 'travel';
      this.travelText.setVisible(travelling);
      if (travelling && this.travelFor !== s.tour) {
        this.travelFor = s.tour;
        this.set(this.travelText, W.TRAVEL[system(view.seed, s.tour).line]);
      }
      // the floating joystick
      const j = view.joystick();
      if (j && fight) {
        const {joyR} = view.look, len = Math.hypot(j.dx, j.dy), m = Math.min(len, joyR);
        const kx = len ? j.ox + j.dx / len * m : j.ox, ky = len ? j.oy + j.dy / len * m : j.oy;
        g.lineStyle(2, C.dim, 0.5); g.strokeCircle(j.ox, j.oy, joyR);
        g.lineStyle(3, C.dim, 0.6); g.strokeCircle(kx, ky, 16);
      }
    }
  };
}
