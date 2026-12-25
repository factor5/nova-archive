/* Deadly Zone: the field, as one Phaser scene (README section 5). It only draws: the state comes from the glue (view.get()), taps
   go back through view.onGate and view.onJungle. Phaser is passed in by the engine, never imported (DI-17). Everything is an image
   of a texture painted once (paint.js); the world's (0, 0) is the city's centre, in the middle of the field's box. */
import * as S from '../sim/index.js';
import {C} from '../tuning.js';
import * as P from './paint.js';

let runs = 0;   // each scene's textures get their own keys: Play again adds a new scene before the old one is gone
const T = S.tuning, PIECES = 5, HOT = [0, 1, 2, 3], METER = 13;   // METER: how far outside a wall its meter lies
const ANGLE = [0, Math.PI / 2, Math.PI, -Math.PI / 2];   // a wall piece's turn at each gate
const ease = (v, to, dt, pace) => v + (to - v) * (1 - Math.exp(-dt * pace));
const mix = (a, b, f) => [16, 8, 0].reduce((n, s) => n | Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * f) << s, 0);

export function fieldScene(Phaser, view) {
  return class FieldScene extends Phaser.Scene {
    constructor() { super('dz-field'); }

    create() {
      this.id = 'dz' + runs++; this.keys = []; this.size = ''; this.clock = 0; this.fx = []; this.animals = new Map(); this.vines = new Map(); this.people = new Map(); this.rings = [0, 0, 0, 0]; this.puff = [0, 0, 0, 0];
      const add = Phaser.BlendModes.ADD;
      for (const o of S.ORDERS) this.paint('o-' + o, P.badge(o));
      for (const a of [0, 1]) for (const d of [0, 1]) { this.paint(`swarm${a}${d}`, P.swarm(a, d)); this.paint(`predator${a}${d}`, P.predator(a, d)); }
      for (const f of [0, 1]) { this.paint('vine' + f, P.vine(f)); this.paint('bud' + f, P.bud(f)); }
      for (const [k, p] of Object.entries({glow: P.glow(), pool: P.pool(), mood: P.mood(), ring: P.ring(), streak: P.streak(), drone: P.drone(), defender: P.defender(), minus: P.minusOne(), trough: P.trough(), fill: P.fill(), piece: P.wallPiece(), rubble: P.rubble(), city: P.city(view.seed)})) this.paint(k, p);

      // depths: ground 0, lamps 1, vines 3, city 4, walls 5, the drone's light 5.2, animals 6, people 6.2 (each mood just under its creature), light 7, canopy 9,
      // the chosen wall 10.5, meters 11, signs 12, marks and -1 12 to 13, drone 14
      this.pic('city', 0, 0, 4).setScale(1 / P.PX);
      this.pic('glow', 0, 0, 1).setBlendMode(add).setTint(0xffb060).setDisplaySize(180, 180).setAlpha(0.25);
      this.windows = P.HOUSES.map(([x, y]) => this.pic('glow', x, y, 5).setBlendMode(add).setTint(0xffc878).setDisplaySize(15, 15));
      this.gates = S.GATES.map((g, i) => {
        const at = S.gateAt(i);
        const pieces = Array.from({length: PIECES}, (_, n) => {
          const p = S.outside(i, 0, (n - 2) * 0.4);
          return {on: this.pic('piece', p.x, p.y, 5).setScale(1 / P.PX).setRotation(ANGLE[i]), off: this.pic('rubble', p.x, p.y, 5).setScale(1 / P.PX).setRotation(ANGLE[i]).setVisible(false)};
        });
        const bar = S.outside(i, METER, 0);
        return {pieces,
          trough: this.pic('trough', bar.x, bar.y, 11).setScale(1 / P.PX).setRotation(g.x ? Math.PI / 2 : 0),
          fill: this.pic('fill', bar.x, bar.y, 11.1).setScale(1 / P.PX).setRotation(g.x ? Math.PI / 2 : 0), hurt: 0, was: T.wall,
          lamp: this.pic('pool', at.x, at.y, 1).setBlendMode(add).setTint(C.lamp).setDisplaySize(T.range.lit * 2, T.range.lit * 2).setAlpha(0),
          bulb: this.pic('glow', at.x, at.y, 7).setBlendMode(add).setTint(C.lamp).setDisplaySize(26, 26).setAlpha(0),
          pick: [[94, 34], [78, 14]].map(([w, h]) => this.pic('glow', at.x, at.y, 10.5).setBlendMode(add).setTint(0xfff2cf).setDisplaySize(w, h).setRotation(ANGLE[i]).setAlpha(0)),
          badge: this.pic('o-kill', at.x, at.y, 12).setScale(1 / P.PX)};
      });
      this.drones = view.get().drones.map(() => ({
        pool: this.pic('pool', 0, 0, 5.2).setBlendMode(add).setTint(C.drone).setDisplaySize(T.drone.light * 2, T.drone.light * 2).setAlpha(C.droneA),
        body: this.pic('drone', 0, 0, 14).setScale(C.droneSize / P.PX)}));
      this.marks = [];
      this.input.on('pointerup', p => this.tap(p));
      this.events.once('shutdown', () => this.wipe());
      this.events.once('destroy', () => this.wipe());
      this.layout();   // the scene does not update before play: the start screen shows the jungle too
    }

    paint(name, p) {
      const key = this.id + name;
      if (this.textures.exists(key)) this.textures.remove(key); else this.keys.push(key);
      const t = this.textures.createCanvas(key, p.w, p.h);
      p.draw(t.getContext());
      t.refresh();
      return key;
    }
    pic(name, x, y, depth) { return this.add.image(x, y, this.id + name).setDepth(depth); }
    wipe() { for (const k of this.keys) if (this.textures.exists(k)) this.textures.remove(k); this.keys = []; }

    tap(p) {
      if (!view.box) return;
      const w = this.cameras.main.getWorldPoint(p.x, p.y), {x, y} = w;
      if (Math.abs(x) > this.W / 2 || Math.abs(y) > this.H / 2) return;   // below the field: the controls' side
      let g = -1;   // anywhere on a side of the city, its wall and its meter chooses that side
      if (Math.max(Math.abs(x), Math.abs(y)) < S.WALL + METER + 8) g = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : (y > 0 ? 2 : 0);
      if (g >= 0) view.onGate(g); else view.onJungle(x, y);
    }

    /* The box changed (the phone turned): fit the camera, paint the jungle to the new size. */
    layout() {
      const cv = this.game.canvas, b = view.box || {x: 0, y: 0, width: cv.clientWidth, height: cv.clientHeight};   // the whole stage until play shows the layer
      if (b.width < 2 || b.height < 2) return false;
      const key = [b.x, b.y, b.width, b.height, this.scale.width, this.scale.height].join();
      if (key === this.size) return true;
      this.size = key;
      const m = Math.min(b.width, b.height), cam = this.cameras.main, k = m / 360, px = Math.min(4, k * this.scale.width / cv.clientWidth);   // px: the screen's pixels a unit
      this.W = 360 * b.width / m; this.H = 360 * b.height / m;
      view.fit(cam);
      cam.setScroll(-this.W / 2, -this.H / 2);
      const jungle = [this.W, this.H, px].join();
      if (jungle !== this.jungle) {
        this.jungle = jungle;
        for (const i of [this.floor, this.leaves]) if (i) i.destroy();
        this.paint('ground', P.ground(this.W + 8, this.H + 8, view.seed, px));
        this.paint('canopy', P.canopy(this.W + 24, this.H + 24, view.seed, C.canopyFrom, px));
        this.floor = this.pic('ground', 0, 0, 0).setScale(1 / px); this.leaves = this.pic('canopy', 0, 0, 9).setScale(1 / px);
        this.leafScale = 1 / px;
      }
      // the gates' and a jungle point's place on the page, for the tests
      const c = this.game.canvas.getBoundingClientRect(), on = (x, y) => ({x: c.left + b.x + b.width / 2 + x * k, y: c.top + b.y + b.height / 2 + y * k});
      view.points = {gates: HOT.map(i => { const at = S.gateAt(i); return on(at.x, at.y); }), jungle: on(-130, -130)};
      return true;
    }

    update(_, ms) {
      if (!this.layout()) return;
      const s = view.get(), dt = Math.min(0.1, ms / 1000), still = view.reducedMotion;
      this.clock += dt;
      if (!still) this.leaves.setScale(this.leafScale * (1 + C.sway * Math.sin(this.clock * 0.8)), this.leafScale * (1 + C.sway * Math.sin(this.clock * 0.63 + 1)));
      this.drawCity(s, dt);
      this.drawVines(s, dt);
      this.drawAnimals(s, dt);
      this.drawPeople(s, dt);
      this.drawDrones(s);
      if (view.box) this.drawMarks(s);
      const events = view.events; view.events = [];
      for (const e of events.slice(-60)) this.happen(e, s);
      this.fx = this.fx.filter(f => { f.t += dt; const p = f.t / f.dur; if (p >= 1) { f.img.destroy(); return false; } f.step(f.img, p); return true; });
    }

    drawCity(s, dt) {
      const lit = Math.ceil(s.people / T.people * this.windows.length);
      this.windows.forEach((w, i) => w.setAlpha(ease(w.alpha, i < lit ? 0.26 : 0, dt, 3)));   // fewer people, fewer windows
      s.gates.forEach((g, i) => {
        const v = this.gates[i], left = Math.ceil(g.wall / T.wall * PIECES), f = g.wall / T.wall;
        if (g.wall < v.was) v.hurt = 1;
        v.was = g.wall; v.hurt = Math.max(0, v.hurt - dt * 4);
        const tint = mix(mix(0x9a5a44, 0xffffff, f), 0xff8a66, v.hurt * 0.4);
        [2, 1, 3, 0, 4].forEach((n, k) => { const on = k >= PIECES - left; v.pieces[n].on.setVisible(on).setTint(tint); v.pieces[n].off.setVisible(!on); });
        v.lamp.setAlpha(ease(v.lamp.alpha, g.lit ? C.lampA : 0, dt, 9));
        v.bulb.setAlpha(ease(v.bulb.alpha, g.lit ? 0.9 : 0, dt, 9));
        const on = view.sel() === i, [low, half, whole] = C.meter;
        v.fill.setTint(f > 0.5 ? mix(half, whole, f * 2 - 1) : mix(low, half, f * 2)).setScale(f / P.PX, 1 / P.PX).setAlpha(v.hurt > 0 && !view.reducedMotion ? 0.7 + 0.3 * Math.sin(this.clock * 14) : 1);
        v.pick.forEach(p => p.setAlpha(ease(p.alpha, on ? C.picked : 0, dt, 14)));
        v.badge.setTexture(this.id + 'o-' + (g.next || g.order)).setAlpha(g.next ? 0.45 + 0.35 * Math.sin(this.clock * 12) : s.power <= 0 && S.POWERED.includes(g.order) ? 0.3 : on ? 1 : C.others).setScale((on ? 0.9 : 0.72) / P.PX);
      });
    }

    /* The mood below a creature: red beats, pale is steady, nothing where no lamp or drone looks (README 4.5). */
    mood(img, s, c, dt) {
      const red = c.attacker, beat = red && !view.reducedMotion ? 1 - C.beatDepth + C.beatDepth * Math.sin(this.clock * C.beat + c.id) : red ? 1 : C.pale;
      img.shown = ease(img.shown || 0, S.seen(s, c) ? 1 : 0, dt, 8);
      img.setTint(red ? C.attacker : C.passer).setAlpha(img.shown * C.glow * beat);
    }
    /* A small ellipse, lying below a body of radius r on the screen. */
    moodLight(r, depth) {
      const w = r * C.mood.wide, img = this.pic('mood', 0, 0, depth).setDisplaySize(w, w * C.mood.flat);
      img.below = r * C.mood.below;
      return img;
    }

    drawAnimals(s, dt) {
      const seen = new Set();
      for (const c of s.creatures) {
        seen.add(c.id);
        let b = this.animals.get(c.id);
        if (!b) {
          const a = c.traits.includes('armoured') ? 1 : 0, d = c.traits.includes('deaf') ? 1 : 0;
          b = {x: c.x, y: c.y, body: this.pic(`${c.kind}${a}${d}`, c.x, c.y, 6).setScale(C.size / P.PX), glow: this.moodLight(T[c.kind].r, 5.5)};
          b.body.rotation = Math.atan2(-c.y, -c.x);
          this.animals.set(c.id, b);
        }
        const dx = c.x - b.x, dy = c.y - b.y;
        let turn = b.body.rotation;
        if (c.mode === 'attack') turn = Math.atan2(-S.GATES[c.gate].y, -S.GATES[c.gate].x);
        else if (Math.hypot(dx, dy) > 0.05) turn = Math.atan2(dy, dx);
        b.x = c.x; b.y = c.y;
        b.body.rotation = Phaser.Math.Angle.RotateTo(b.body.rotation, turn, dt * 7);
        const lunge = c.mode === 'attack' ? 2 + 2 * Math.sin(this.clock * 9 + c.id) : 0;   // it throws itself at the wall
        b.body.setPosition(c.x + Math.cos(turn) * lunge, c.y + Math.sin(turn) * lunge);
        b.glow.setPosition(c.x, c.y + b.glow.below);
        this.mood(b.glow, s, c, dt);
      }
      for (const [id, b] of this.animals) if (!seen.has(id)) { b.body.destroy(); b.glow.destroy(); this.animals.delete(id); }
    }

    drawVines(s, dt) {
      const seen = new Set(), N = 15;
      for (const v of s.vines) {
        seen.add(v.id);
        let b = this.vines.get(v.id);
        const f = v.traits.includes('fireproof') ? 1 : 0;
        if (!b) {
          b = {parts: Array.from({length: N}, () => this.pic('vine' + f, 0, 0, 3).setScale(C.size * 1.15 / P.PX)), bud: this.pic('bud' + f, 0, 0, 5.6).setScale(C.size / P.PX), glow: this.moodLight(5.5, 5.5)};
          this.vines.set(v.id, b);
        }
        // a winding path from the jungle to the tip
        const out = S.GATES[v.gate], at = u => { const p = S.vineAt(v, u), w = Math.sin(u * 9 + v.id) * 10 * Math.max(0, 1 - u); return {x: p.x - out.y * w, y: p.y + out.x * w}; };
        b.parts.forEach((img, i) => {
          const u = (i + 0.5) / N, show = u < v.reach;
          img.setVisible(show);
          if (show) { const p = at(u), q = at(u + 0.04); img.setPosition(p.x, p.y).setRotation(Math.atan2(q.y - p.y, q.x - p.x)).setAlpha(v.wither ? 0.6 : 1); }
        });
        const t = at(v.reach), q = at(v.reach + 0.03);
        b.bud.setPosition(t.x, t.y).setRotation(Math.atan2(q.y - t.y, q.x - t.x));
        b.glow.setPosition(t.x, t.y + b.glow.below);
        this.mood(b.glow, s, v, dt);
      }
      for (const [id, b] of this.vines) if (!seen.has(id)) { b.parts.forEach(p => p.destroy()); b.bud.destroy(); b.glow.destroy(); this.vines.delete(id); }
    }

    /* The people out fighting (README 4.10): each faces what they fight and thrusts at it. */
    drawPeople(s, dt) {
      const seen = new Set();
      for (const m of s.defenders) {
        seen.add(m.id);
        let b = this.people.get(m.id);
        if (!b) { b = this.pic('defender', m.x, m.y, 6.2).setScale(1 / P.PX).setAlpha(0); b.was = {x: m.x, y: m.y}; this.people.set(m.id, b); }
        const foe = s.creatures.find(c => c.id === m.foe) || s.vines.find(v => v.id === m.foe), at = foe && (foe.kind === 'vines' ? S.tip(foe) : foe);
        const dx = at ? at.x - m.x : m.x - b.was.x, dy = at ? at.y - m.y : m.y - b.was.y, still = Math.hypot(m.x - b.was.x, m.y - b.was.y) < 0.01;
        if (Math.hypot(dx, dy) > 0.01) b.rotation = Math.atan2(dy, dx);
        const thrust = at && still && !view.reducedMotion ? 1.2 * Math.max(0, Math.sin(this.clock * 11 + m.id)) : 0;
        b.setPosition(m.x + Math.cos(b.rotation) * thrust, m.y + Math.sin(b.rotation) * thrust).setAlpha(ease(b.alpha, 1, dt, 8));
        b.was = {x: m.x, y: m.y};
      }
      for (const [id, b] of this.people) if (!seen.has(id)) { b.destroy(); this.people.delete(id); }
    }

    drawDrones(s) {
      s.drones.forEach((d, i) => {
        const v = this.drones[i], bob = view.reducedMotion ? 0 : Math.sin(this.clock * 3 + i) * 1.5;
        v.pool.setPosition(d.x, d.y);
        const dx = d.x - (v.x ?? d.x), dy = d.y - (v.y ?? d.y);
        if (Math.hypot(dx, dy) > 0.02) v.body.rotation = Phaser.Math.Angle.RotateTo(v.body.rotation, Math.atan2(dy, dx), 0.12);   // it looks where it flies
        v.x = d.x; v.y = d.y;
        v.body.setPosition(d.x, d.y + bob);
      });
    }

    /* Before a wave: at the field's edge, which creatures come from which side (README 4.8). */
    drawMarks(s) {
      const f = S.forecast(s), low = view.cardH / Math.min(view.box.width, view.box.height) * 360, key = JSON.stringify(f) + this.size + low;
      if (key === this.marked) return;
      this.marked = key;
      this.marks.forEach(m => m.destroy());
      this.marks = [];
      const top = -this.H / 2 + 24, bottom = this.H / 2 - low - 22, side = this.W / 2 - 26;
      f.forEach((kinds, g) => kinds.forEach((k, i) => {
        const o = (i - (kinds.length - 1) / 2) * 40, x = g === 1 ? side : g === 3 ? -side : o, y = g === 0 ? top : g === 2 ? bottom : o;
        this.marks.push(this.pic('glow', x, y, 12).setDisplaySize(64, 64).setTint(0x0a0805).setAlpha(0.95), this.pic('glow', x, y, 12).setDisplaySize(46, 46).setTint(0xffd9a0).setAlpha(0.3),
          this.pic(k === 'vines' ? 'bud0' : k + '00', x, y, 13).setScale({swarm: 1.35, predator: 0.62, vines: 0.95}[k] / P.PX).setRotation(Math.atan2(-S.GATES[g].y, -S.GATES[g].x)));
      }));
    }

    spark(name, x, y, dur, depth, tint, step) {
      const img = this.pic(name, x, y, depth).setBlendMode(Phaser.BlendModes.ADD).setTint(tint);
      step(img, 0);
      this.fx.push({img, t: 0, dur, step});
    }

    happen(e, s) {
      const at = e.gate != null ? S.gateAt(e.gate) : null;
      if (e.type === 'fired') {
        const d = Math.hypot(e.x - at.x, e.y - at.y), a = Math.atan2(e.y - at.y, e.x - at.x);
        this.spark('streak', at.x, at.y, 0.12, 8, C.shot, (i, p) => i.setOrigin(0, 0.5).setRotation(a).setDisplaySize(d, 3.5).setAlpha(0.9 * (1 - p)));
        this.spark('glow', e.x, e.y, 0.16, 8, C.shot, (i, p) => i.setDisplaySize(12, 12).setAlpha(0.8 * (1 - p)));
      } else if (e.type === 'burnt') {
        if (this.clock < this.puff[e.gate]) return;
        this.puff[e.gate] = this.clock + 0.05;
        for (const n of [0, 1, 2]) {   // tongues of fire all along the wall
          const from = S.outside(e.gate, 2, Math.sin(this.clock * 23 + n * 2.1)), to = S.outside(e.gate, T.range.burn * (0.6 + 0.3 * Math.sin(this.clock * 31 + n)), Math.sin(this.clock * 23 + n * 2.1));
          this.spark('glow', from.x, from.y, 0.45, 8, C.flame, (i, p) => i.setPosition(from.x + (to.x - from.x) * p, from.y + (to.y - from.y) * p).setDisplaySize(9 + 26 * p, 9 + 26 * p).setTint(mix(0xffe0a0, 0xd8401c, p)).setAlpha(0.6 * (1 - p * p)));
        }
      } else if (e.type === 'siren') {
        if (this.clock < this.rings[e.gate]) return;
        this.rings[e.gate] = this.clock + 0.55;
        this.spark('ring', at.x, at.y, 1.1, 8, C.siren, (i, p) => i.setDisplaySize(20 + T.range.siren * 2 * p, 20 + T.range.siren * 2 * p).setAlpha(0.5 * (1 - p)));
      } else if (e.type === 'killed' || e.type === 'cutBack') {
        this.spark('glow', e.x, e.y, 0.4, 7, e.kind === 'swarm' || e.kind === 'predator' ? 0xe8c8a0 : 0xc8d890, (i, p) => i.setDisplaySize(16 + 26 * p, 16 + 26 * p).setAlpha(0.6 * (1 - p)));
      } else if (e.type === 'lost') {
        const img = this.pic('minus', e.x, e.y, 13);
        this.fx.push({img, t: 0, dur: 1.1, step: (i, p) => i.setPosition(e.x, e.y - 12 * p).setScale((1 + 0.25 * p) / P.PX).setAlpha(Math.min(1, 1.6 * (1 - p)))});
      } else if (e.type === 'broke') {
        this.spark('glow', at.x, at.y, 0.9, 8, 0xff7a50, (i, p) => i.setDisplaySize(60 + 120 * p, 60 + 120 * p).setAlpha(0.8 * (1 - p)));
        if (!view.reducedMotion) this.cameras.main.shake(280, 0.006);
      }
    }
  };
}
