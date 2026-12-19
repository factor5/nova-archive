/* Long Tour: the field, as a Phaser scene (README 4.7 and 10.6). It only draws: the state comes from the glue (view.get()),
   and nothing here works out a rule. The camera shows the world with its shorter side 360 units (the engine's fit()), the
   same world the simulation plays in. Phaser is passed in by the engine, never imported (DI-17).
   Enemy traits are shown by shape as well as colour: diamond, arrowhead, ring, pulsing core, double body.
   The stars, the skies and the screen shake are looks only, from their own seeded generator (look.js), never the rules' streams.
   Skies (README 4.9): each tour's system (star, planets, nebulae) behind the field, quiet and dim, in three depths that shift a
   little against the player (none with reduced motion or in a stasis tour, whose sky is drained to violet and frozen). While
   the ship travels to the next tour, the new star grows from a dot, the stars stream outwards and stop, and their blue shift
   fades; with reduced motion the new sky only fades in.
   Build 2, the story layer: the collapsar the ship heads for grows in a corner over the tour; the sky ages with the years
   (wreckage, then scorched planets and debris rings); the distant war flashes far off; some tours have a dark planet's edge
   along one side. */
import * as S from '../sim/index.js';
import {C, SKY, looks, mix, system, stage, war} from './look.js';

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
      this.drift = 0;   // the wreckage's own clock: it stops in a stasis tour and with reduced motion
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
      if (!(s.stasis && fight) && !view.reducedMotion) this.drift += delta / 1000 * this.time.timeScale;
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
      // the years each shown system was fought at: on the card and the choice the jump has already added its years, and in
      // travel the last tour's system goes, so the finished tour's sky does not age on the card
      const before = s.jump ? s.years - s.jump.years : s.years, shownYears = s.mode === 'card' || s.mode === 'pick' ? before : s.years;
      const edges = [];   // planet edges, drawn last
      // parallax: each depth shifts against the player's place, a few world units at most
      const px = frozen || still ? 0 : -(s.player.x - s.w / 2) / (s.w / 2), py = frozen || still ? 0 : -(s.player.y - s.h / 2) / (s.h / 2);
      const off = d => ({x: px * L.parallax[d], y: py * L.parallax[d]});
      const tint = c => frozen ? mix(c, SKY.drained, 0.75) : c;
      if (travelling && s.tour > 1) {   // the last tour's system goes as the new one comes
        const a = still ? 1 - f : 1 - f / L.travelFadeOut;
        const last = this.system(s.tour - 1);
        if (a > 0) { this.drawSystem(g, s, last, {a, starA: a, grow: 1, hole: 1, years: before, tint, o: off('mid')}); if (last.edge) edges.push([last.edge, a]); }
      }
      const a = travelling ? (still ? f : ease) : 1;
      // the collapsar grows over the tour (frozen at its start in a stasis tour); on the card and the choice the ship is there
      const hole = travelling || frozen ? 0 : fight ? clamp01(s.tourT / T.tourSeconds) : 1;
      const sys = this.system(s.tour);
      this.drawSystem(g, s, sys, {a, starA: travelling && !still ? 1 : a, grow: travelling && !still ? 0.04 + 0.96 * ease : 1,
        hole, years: shownYears, tint, o: off('mid')});
      if (sys.edge) edges.push([sys.edge, a]);
      if (fight && !s.stasis && !still) this.distantWar(g, s, off('far'));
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
      // the planet edge is the nearest thing in the sky: over the stars, under the field
      for (const [e, al] of edges) this.planetEdge(g, s, e, al, tint, off('near'));
    }

    /* One system, dim: nebulae, the star, the collapsar, the planets, the wreckage. a fades the whole, starA the star, grow its
       size (travel), hole the collapsar's growth; years (the tour's) give the sky's age. */
    drawSystem(g, s, sys, {a, starA, grow, hole, years, tint, o}) {
      const aged = stage(years), K = view.look.sky;
      for (const n of sys.nebulae) {
        const x = n.x * s.w + o.x, y = n.y * s.h + o.y;
        g.fillStyle(tint(n.color), 0.035 * a);
        for (const b of n.blobs) g.fillCircle(x + b.x, y + b.y, b.r);
      }
      const st = sys.star, sx = st.x * s.w + o.x, sy = st.y * s.h + o.y, r = Math.max(0.8, st.r * grow), c = tint(SKY.stars[st.kind]);
      g.fillStyle(c, 0.05 * starA); g.fillCircle(sx, sy, r * 2.2);
      g.fillStyle(c, 0.08 * starA); g.fillCircle(sx, sy, r * 1.4);
      g.fillStyle(c, 0.3 * starA); g.fillCircle(sx, sy, r);
      this.collapsar(g, s, sys.collapsar, hole, a, tint, o);
      for (const p of sys.planets) {
        const x = p.x * s.w + o.x, y = p.y * s.h + o.y, pc = tint(aged >= 2 ? mix(p.color, SKY.scorched, 0.6) : p.color);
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
        if (aged >= 2) {   // a debris ring: a broken ring of specks around the scorched planet
          const D = K.debris;
          g.fillStyle(tint(SKY.wreck), 0.3 * a);
          for (let i = 0; i < D.specks; i++) {
            if ((i * 7 + Math.round(p.r * 10)) % 5 === 0) continue;   // gaps, the same each frame
            const u = i / D.specks * Math.PI * 2;
            g.fillCircle(x + Math.cos(u) * p.r * D.wide, y + Math.sin(u) * p.r * D.high, D.speck);
          }
        }
      }
      if (aged >= 1) {   // drifting wreckage: small dim shards, wrapping round the field
        g.fillStyle(tint(SKY.wreck), 0.3 * a);
        for (const w of sys.wreckage) {
          const x = ((w.x * s.w + w.vx * this.drift) % s.w + s.w) % s.w + o.x, y = ((w.y * s.h + w.vy * this.drift) % s.h + s.h) % s.h + o.y;
          const ang = w.a + w.spin * this.drift, pt = (u, d) => ({x: x + Math.cos(ang + u) * w.s * d, y: y + Math.sin(ang + u) * w.s * d});
          const p0 = pt(0, 1.4), p1 = pt(2.3, 0.8), p2 = pt(3.9, 1);
          g.fillTriangle(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y);
        }
      }
    }

    /* The collapsar the ship heads for (idea 72): a dark disc in a ring of pale glowing matter, f of the way through its
       growth. */
    collapsar(g, s, cs, f, a, tint, o) {
      const R = view.look.sky.collapsar.r, r = R[0] + (R[1] - R[0]) * f, x = cs.x * s.w + o.x, y = cs.y * s.h + o.y;
      const ring = tint(SKY.collapsar), tilt = -0.35;
      const arc = (from, to) => {
        const pts = [];
        for (let i = 0; i <= 24; i++) {
          const u = from + (to - from) * i / 24, ex = Math.cos(u) * r * 2, ey = Math.sin(u) * r * 0.55;
          pts.push({x: x + ex * Math.cos(tilt) - ey * Math.sin(tilt), y: y + ex * Math.sin(tilt) + ey * Math.cos(tilt)});
        }
        return pts;
      };
      g.fillStyle(ring, 0.05 * a); g.fillCircle(x, y, r * 1.5);           // the faint glow
      g.lineStyle(Math.max(1, r * 0.3), ring, 0.22 * a); g.strokePoints(arc(Math.PI, Math.PI * 2), false);   // the disc's far side
      g.fillStyle(SKY.hole, 0.9 * a); g.fillCircle(x, y, r);
      g.lineStyle(1, ring, 0.3 * a); g.strokeCircle(x, y, r * 1.05);       // the bright rim of light round the hole
      g.lineStyle(Math.max(1, r * 0.3), ring, 0.3 * a); g.strokePoints(arc(0, Math.PI), false);   // its near side, over the hole
    }

    /* The distant war (idea 76): far-off flashes and tracers, more often as the years add up. Each moment of the tour is the
       same for the seed (look.js war()). */
    distantWar(g, s, o) {
      const W = view.look.sky.war, chance = Math.min(W.max, W.chance * (1 + s.years / W.perYears)), now = s.tourT / W.slot;
      for (let slot = Math.floor(now) - 1; slot <= Math.floor(now); slot++) {
        if (slot < 0) continue;
        const e = war(view.seed, s.tour, slot);
        if (e.roll >= chance || Math.hypot(e.x - 0.5, e.y - 0.5) < view.look.sky.centreClear) continue;
        const age = (now - slot - e.at) * W.slot, life = e.kind === 'flash' ? W.flash : W.tracer;
        if (age < 0 || age > life) continue;
        const p = age / life, x = e.x * s.w + o.x, y = e.y * s.h + o.y, c = SKY.war[e.color];
        if (e.kind === 'flash') { g.fillStyle(c, 0.35 * (1 - p)); g.fillCircle(x, y, W.flashR * (0.4 + 0.6 * (1 - p))); }
        else {
          const ux = Math.cos(e.a), uy = Math.sin(e.a), d = W.tracerLen * p;
          g.lineStyle(1, c, 0.3); g.lineBetween(x + ux * d, y + uy * d, x + ux * (d + W.tracerSeg), y + uy * (d + W.tracerSeg));
        }
      }
    }

    /* The curved edge of a dark planet along one side (idea 77): part of a big circle that reaches in by depth, with the thin
       pale line of its air. */
    planetEdge(g, s, e, a, tint, o) {
      const short = Math.min(s.w, s.h), R = e.R * short, d = e.depth * short;
      const x = (e.side === 0 ? d - R : e.side === 1 ? s.w - d + R : s.w / 2) + o.x;
      const y = (e.side === 2 ? d - R : e.side === 3 ? s.h - d + R : s.h / 2) + o.y;
      g.fillStyle(tint(SKY.edge), 0.92 * a); g.fillCircle(x, y, R);
      g.lineStyle(1.5, tint(SKY.limb), 0.2 * a); g.strokeCircle(x, y, R);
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
