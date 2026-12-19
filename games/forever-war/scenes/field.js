/* Long Tour: the field, as a Phaser scene (README 4.7 and 10.6). It only draws: the state comes from the glue (view.get()),
   and nothing here works out a rule. The camera shows the world with its shorter side 360 units (the engine's fit()), the
   same world the simulation plays in. Phaser is passed in by the engine, never imported (DI-17).
   Enemy traits are shown by shape as well as colour: diamond, arrowhead, ring, pulsing core, double body.
   The stars and the screen shake are looks only, from their own seeded generator (look.js), never the rules' streams. */
import * as S from '../sim/index.js';
import {C, looks} from './look.js';

const T = S.tuning;

export function fieldScene(Phaser, view) {
  return class FieldScene extends Phaser.Scene {
    constructor() { super('lt-field'); }

    create() {
      const rnd = looks(view.seed);
      this.rnd = rnd;
      this.stars = Array.from({length: 70}, () => ({x: rnd(), y: rnd(), s: 0.6 + rnd() * 1.4, p: rnd() * 6.28}));
      this.g = this.add.graphics();
      this.shake = 0; this.shakes = view.shakes;
      this.refit = () => view.fit(this.cameras.main);
      this.refit();
      this.scale.on('resize', this.refit);
      this.events.once('shutdown', () => this.scale.off('resize', this.refit));
    }

    update(time, delta) {
      const s = view.get(), g = this.g, t = s.t, cam = this.cameras.main;
      // the screen shake: a hurt starts it, it fades over shakeSeconds and never moves the HUD (another scene)
      if (view.shakes !== this.shakes) { this.shakes = view.shakes; this.shake = view.look.shakeSeconds; }
      let ox = 0, oy = 0;
      if (this.shake > 0) {
        this.shake = Math.max(0, this.shake - delta / 1000 * this.time.timeScale);   // the engine sets timeScale to the test speed
        const px = view.look.shakePx * this.shake / view.look.shakeSeconds, perUnit = view.dpr() / (cam.zoom || 1);   // CSS pixels to world units
        ox = (this.rnd() - 0.5) * px * perUnit; oy = (this.rnd() - 0.5) * px * perUnit;
      }
      cam.setScroll(ox, oy);

      g.clear();
      for (const st of this.stars) {
        g.fillStyle(C.star, 0.25 + 0.25 * Math.sin(t * 1.3 + st.p));
        g.fillCircle(st.x * s.w, st.y * s.h, st.s);
      }
      const fight = s.mode === 'fight';
      if (s.stasis && fight) {
        g.fillStyle(C.stasis, 0.22);
        g.fillRect(0, 0, s.w, s.h);
        g.lineStyle(1, C.stasisLine, 0.18);
        for (let x = ((t * 8) % 30) - 30; x < s.w; x += 30) g.lineBetween(x, 0, x, s.h);
      }
      for (const k of s.strikes) this.strike(g, k, t);
      for (const b of s.enemyShots) {
        g.fillStyle(C.warn, 0.25); g.fillCircle(b.x, b.y, 7);
        g.fillStyle(C.warn, 1); g.fillCircle(b.x, b.y, 3.5);
      }
      for (const e of s.enemies) this.enemy(g, s, e, t);
      g.lineStyle(2.5, C.amber, 1);
      for (const b of s.shots) {
        const l = Math.hypot(b.vx, b.vy) || 1;
        g.lineBetween(b.x, b.y, b.x - b.vx / l * 8, b.y - b.vy / l * 8);
      }
      const p = s.player;
      if (s.swungAt != null) {
        const f = 1 - (t - s.swungAt) / view.look.swingShow;
        if (f > 0) { g.lineStyle(3 + 4 * f, C.player, f); g.strokeCircle(p.x, p.y, S.reach(s)); }
      }
      // the player: blinks while the armour recovers from a hit
      if (fight && !(p.hurtT > 0 && Math.floor(t * 12) % 2)) {
        g.fillStyle(C.amber, 0.25); g.fillCircle(p.x, p.y, T.playerR + 3);
        g.fillStyle(C.player, 1); g.fillCircle(p.x, p.y, T.playerR);
        g.lineStyle(2.5, C.amber, 1); g.strokeCircle(p.x, p.y, T.playerR);
      }
    }

    /* A strike (README 4.8): while warning, a thin amber ring that fills inwards (with reduced motion it only shows); then,
       live, a solid glowing amber zone. */
    strike(g, k, t) {
      const K = T.strike, R = K.r;
      if (!S.isLive(k)) {
        g.lineStyle(1.5, C.strike, 0.9); g.strokeCircle(k.x, k.y, R);
        if (!view.reducedMotion) {
          const w = R * Math.min(1, S.strikeAge(k) / K.warn);   // the filled band grows from the edge to the centre
          if (w > 0.5) { g.lineStyle(w, C.strike, 0.22); g.strokeCircle(k.x, k.y, R - w / 2); }
        }
        return;
      }
      g.fillStyle(C.strike, 0.16); g.fillCircle(k.x, k.y, R + 6);
      g.fillStyle(C.strike, 0.42); g.fillCircle(k.x, k.y, R);
      g.lineStyle(2.5, C.strike, 1); g.strokeCircle(k.x, k.y, R);
    }

    enemy(g, s, e, t) {
      const r = e.r, a = Math.atan2(s.player.y - e.y, s.player.x - e.x);
      const shape = (pts, fill, line) => {
        g.fillStyle(fill, 1); g.fillPoints(pts, true);
        g.lineStyle(1.5, line, 1); g.strokePoints(pts, true, true);
      };
      const disc = (x, y, rr, fill, line) => {
        g.fillStyle(fill, 1); g.fillCircle(x, y, rr);
        g.lineStyle(1.5, line, 1); g.strokeCircle(x, y, rr);
      };
      const at = (ang, d) => ({x: e.x + Math.cos(ang) * d, y: e.y + Math.sin(ang) * d});
      if (e.kind === 'fast') shape([at(a, r * 1.5), at(a + 2.5, r), at(a - 2.5, r)], C.enemy, C.ink);
      else if (e.kind === 'shielded') {
        disc(e.x, e.y, r, C.enemyDk, C.enemy);
        if (e.hp > 1) { g.lineStyle(2.5, C.shield, 1); g.strokeCircle(e.x, e.y, r + 4); }
      } else if (e.kind === 'ranged') {
        shape([0, 1, 2, 3, 4, 5].map(i => at(i * 1.047, r)), C.enemyDk, C.enemy);
        const warn = !s.stasis && e.fireT < T.ranged.warn;   // a pulsing red core before a shot
        g.fillStyle(warn ? C.warn : C.enemy, 1);
        g.fillCircle(e.x, e.y, warn ? 3 + 3 * (1 - e.fireT / T.ranged.warn) + Math.sin(t * 30) : 3);
      } else if (e.kind === 'splitter') {
        disc(e.x - r * 0.35, e.y, r * 0.7, C.enemy, C.ink);
        disc(e.x + r * 0.35, e.y, r * 0.7, C.enemy, C.ink);
      } else if (e.kind === 'piece') disc(e.x, e.y, r, C.enemy, C.ink);
      else shape([{x: e.x, y: e.y - r * 1.2}, {x: e.x + r, y: e.y}, {x: e.x, y: e.y + r * 1.2}, {x: e.x - r, y: e.y}], C.enemy, C.ink);
    }
  };
}
