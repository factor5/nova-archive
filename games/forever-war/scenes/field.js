/* Long Tour: the field, as a Phaser scene (README 4.7 and 10.6). It only draws: the state comes from the glue (view.get()),
   and nothing here works out a rule. The camera shows the world with its shorter side 360 units (the engine's fit()), the
   same world the simulation plays in. Phaser is passed in by the engine, never imported (DI-17).
   Enemy traits are shown by shape as well as colour: diamond, arrowhead, ring, pulsing core, double body.
   The stars, the skies and the screen shake are looks only, from their own seeded generator (look.js), never the rules' streams.
   Skies (README 4.9): each tour's system (star, planets, nebulae) behind the field, quiet and dim, in three depths that shift a
   little against the player (none with reduced motion or in a stasis tour, whose sky is drained to violet and frozen). While
   the ship travels to the next tour, the new star grows from a dot, the stars stream outwards and stop, and their blue shift
   fades; with reduced motion the new sky only fades in. */
import * as S from '../sim/index.js';
import {C, SKY, looks, mix, system} from './look.js';

const T = S.tuning;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

export function fieldScene(Phaser, view) {
  return class FieldScene extends Phaser.Scene {
    constructor() { super('lt-field'); }

    create() {
      const rnd = looks(view.seed);
      this.rnd = rnd;
      this.stars = Array.from({length: 70}, () => ({x: rnd(), y: rnd(), s: 0.6 + rnd() * 1.4, p: rnd() * 6.28}));
      this.systems = new Map();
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
      const fight = s.mode === 'fight';
      this.sky(g, s, fight);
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
      if (s.mode === 'travel') this.thruster(g, s);
      // the player: blinks while the armour recovers from a hit; shown in a fight and while travelling
      if ((fight && !(p.hurtT > 0 && Math.floor(t * 12) % 2)) || s.mode === 'travel') {
        g.fillStyle(C.amber, 0.25); g.fillCircle(p.x, p.y, T.playerR + 3);
        g.fillStyle(C.player, 1); g.fillCircle(p.x, p.y, T.playerR);
        g.lineStyle(2.5, C.amber, 1); g.strokeCircle(p.x, p.y, T.playerR);
      }
    }

    system(tour) {
      if (!this.systems.has(tour)) this.systems.set(tour, system(view.seed, tour));
      return this.systems.get(tour);
    }

    /* Travel's progress, 0 to 1, and eased so it slows to a stop (1 outside travel). */
    travel(s) {
      const f = s.mode === 'travel' ? clamp01(s.travelT / T.travelSeconds) : 1;
      return {f, ease: 1 - (1 - f) * (1 - f)};
    }

    /* The new star's place, where travel heads (world units). */
    heading(s) {
      const st = this.system(s.tour).star;
      return {x: st.x * s.w, y: st.y * s.h};
    }

    /* The background: this tour's system and the stars (README 4.9). During the card and the choice the last tour's system
       stays; travel brings the next one in. */
    sky(g, s, fight) {
      const L = view.look, still = view.reducedMotion, frozen = s.stasis && fight, t = s.t;
      const travelling = s.mode === 'travel', {f, ease} = this.travel(s);
      // parallax: each depth shifts against the player's place, a few world units at most
      const px = frozen || still ? 0 : -(s.player.x - s.w / 2) / (s.w / 2), py = frozen || still ? 0 : -(s.player.y - s.h / 2) / (s.h / 2);
      const off = d => ({x: px * L.parallax[d], y: py * L.parallax[d]});
      const tint = c => frozen ? mix(c, SKY.drained, 0.75) : c;
      if (travelling && s.tour > 1) {   // the last tour's system goes as the new one comes
        const a = still ? 1 - f : 1 - f / L.travelFadeOut;
        if (a > 0) this.drawSystem(g, s, this.system(s.tour - 1), {a, starA: a, grow: 1, tint, o: off('mid')});
      }
      const a = travelling ? (still ? f : ease) : 1;
      this.drawSystem(g, s, this.system(s.tour), {a, starA: travelling && !still ? 1 : a, grow: travelling && !still ? 0.04 + 0.96 * ease : 1,
        tint, o: off('mid')});
      // the stars: twinkling (not in a stasis tour); while travelling they stream out from the heading, slow and stop, and
      // their blue shift fades
      const head = this.heading(s), stream = travelling && !still ? L.travelStream * (1 - ease) : 0;
      const color = tint(travelling ? mix(SKY.blueShift, C.star, ease) : C.star);
      for (const st of this.stars) {
        const o = off(st.s > L.nearStar ? 'near' : 'far');
        const x0 = st.x * s.w + o.x, y0 = st.y * s.h + o.y;
        const x = x0 + (head.x - x0) * stream, y = y0 + (head.y - y0) * stream;
        const alpha = frozen ? 0.375 : 0.25 + 0.25 * Math.sin(t * 1.3 + st.p);
        if (stream > 0) {   // a short streak back towards the heading, as long as the ship is fast
          g.lineStyle(st.s, color, alpha * 0.5);
          g.lineBetween(x, y, x + (head.x - x) * stream * 0.3, y + (head.y - y) * stream * 0.3);
        }
        g.fillStyle(color, alpha);
        g.fillCircle(x, y, st.s);
      }
      if (travelling && ease < 1) { g.fillStyle(SKY.blueShift, 0.05 * (1 - ease)); g.fillRect(0, 0, s.w, s.h); }
    }

    /* One system, dim: nebulae, the star, the planets. a fades the whole, starA the star, grow its size (travel). */
    drawSystem(g, s, sys, {a, starA, grow, tint, o}) {
      for (const n of sys.nebulae) {
        const x = n.x * s.w + o.x, y = n.y * s.h + o.y;
        g.fillStyle(tint(n.color), 0.035 * a);
        for (const b of n.blobs) g.fillCircle(x + b.x, y + b.y, b.r);
      }
      const st = sys.star, sx = st.x * s.w + o.x, sy = st.y * s.h + o.y, r = Math.max(0.8, st.r * grow), c = tint(SKY.stars[st.kind]);
      g.fillStyle(c, 0.05 * starA); g.fillCircle(sx, sy, r * 2.2);
      g.fillStyle(c, 0.08 * starA); g.fillCircle(sx, sy, r * 1.4);
      g.fillStyle(c, 0.3 * starA); g.fillCircle(sx, sy, r);
      for (const p of sys.planets) {
        const x = p.x * s.w + o.x, y = p.y * s.h + o.y, pc = tint(p.color);
        g.fillStyle(pc, 0.45 * a); g.fillCircle(x, y, p.r);
        g.fillStyle(C.space, 0.35 * a); g.fillCircle(x + p.r * 0.35, y + p.r * 0.25, p.r * 0.85);   // its night side
        if (p.ring != null) {   // a tilted ring: a flat ellipse turned by the tilt
          const pts = [];
          for (let i = 0; i <= 32; i++) {
            const u = i / 32 * Math.PI * 2, ex = Math.cos(u) * p.r * 1.9, ey = Math.sin(u) * p.r * 0.5;
            pts.push({x: x + ex * Math.cos(p.ring) - ey * Math.sin(p.ring), y: y + ex * Math.sin(p.ring) + ey * Math.cos(p.ring)});
          }
          g.lineStyle(1, pc, 0.4 * a); g.strokePoints(pts, false);
        }
        if (p.moon) {
          g.fillStyle(pc, 0.35 * a);
          g.fillCircle(x + Math.cos(p.moon.a) * p.moon.d * p.r, y + Math.sin(p.moon.a) * p.moon.d * p.r, p.moon.r);
        }
      }
    }

    /* While travelling the ship brakes: its thruster faces the way of travel, towards the new star, and dies down as it slows. */
    thruster(g, s) {
      const p = s.player, head = this.heading(s), {ease} = this.travel(s), F = view.look.thruster;
      const ang = Math.atan2(head.y - p.y, head.x - p.x), ux = Math.cos(ang), uy = Math.sin(ang);
      const len = T.playerR + F.base + F.burn * (1 - ease) + (view.reducedMotion ? 0 : Math.sin(s.t * 40));   // a flicker, none with reduced motion
      const bx = p.x + ux * (T.playerR - 2), by = p.y + uy * (T.playerR - 2);
      g.fillStyle(SKY.thruster, 0.55);
      g.fillTriangle(bx - uy * 4, by + ux * 4, bx + uy * 4, by - ux * 4, p.x + ux * len, p.y + uy * len);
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
