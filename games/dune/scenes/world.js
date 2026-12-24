/* Spice Run: the world, as a Phaser scene (README 12.6): the sand and night, dune lines, rocks, spice and the rich patch, the water,
   the device, the worms (their ridged bodies, the sand round them, rings and the hunting mark), near-miss sprays, a vision's routes,
   the player and the storm.
   It only draws: the state comes from the glue (view.get()), and nothing here works out a rule; drawn rule numbers (the worm's size,
   the puddle and device radii, the sink and warning-ring times) come from the state's tuning, look numbers from tuning.js. The camera
   shows the world with its shorter side 360 units (the engine's fit()); lines and sizes are in world units, as in the KAPLAY game.
   Look state lives here, never in the simulation: the night's fade, the worms' looks (worm.js: their trails, furrows, mouths, coils,
   craters and dives, worked out from their positions and state each frame, README 10.6), the rocks' outlines and the dune lines (the
   scenes' own seeded randomness), the game-over shake, and the player's facing, footprints and puffs (figure.js, worked out from how
   the player moves). The player is a painted figure in a canvas texture of its own, between the world's Graphics and the storm's
   (README 10.5). */
import * as S from '../sim/index.js';
import {C as LOOK} from '../tuning.js';
import {COL, mix, circle, rect, line, path, poly, diamond, drawFlask, drawDevice} from './look.js';
import {walker, track, drawPrints, drawPuffs, paintFigure, FIG_BOX} from './figure.js';
import {wormLook, trackWorm, surfaced, swallowed, stepBits, drawGround, drawBody, drawHead, drawBits, wormSeen, wormTextures, imagePool} from './worm.js';

let figures = 0;   // each world scene's figure texture gets its own key (Play again adds a new scene before the old one is gone)


/* The scenes' own seeded randomness (mulberry32), apart from the simulation's streams: looks never change a rule. */
export function looks(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A rock's drawn shape, relative to its middle: an irregular outline close to r, and a couple of cracks. The same rock of the same
   run always gets the same shape. */
export function rockShape(seed, level, i, r) {
  const R = looks((seed ^ Math.imul(level + 1, 0x9E3779B1) ^ Math.imul(i + 1, 0x85EBCA77)) >>> 0), rnd = (a, b) => a + R() * (b - a);
  const m = 7 + Math.floor(R() * 3), a0 = R() * 6.28;
  const pts = Array.from({length: m}, (_, k) => {
    const a = a0 + k / m * 6.28 + rnd(-0.2, 0.2), f = rnd(0.9, 1.06);
    return {x: Math.cos(a) * r * f, y: Math.sin(a) * r * f};
  });
  const cracks = Array.from({length: 2}, () => {
    const a = R() * 6.28, b = a + rnd(-0.6, 0.6);
    return [{x: Math.cos(a) * r * 0.15, y: Math.sin(a) * r * 0.15}, {x: Math.cos(b) * r * 0.7, y: Math.sin(b) * r * 0.7}];
  });
  return {pts, cracks};
}

/* A vision's dots along one worm's route (points a tick apart): one every visionDot units, the first a worm's radius out. */
export function routeDots(route, dot, start) {
  const out = [];
  let acc = -start;
  for (let i = 1; i < route.length; i++) {
    acc += Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
    if (acc >= dot) { acc -= dot; out.push(route[i]); }
  }
  return out;
}

export function worldScene(Phaser, view) {
  return class WorldScene extends Phaser.Scene {
    constructor() { super('dune-world'); }

    create() {
      this.rnd = looks(view.seed);
      const rnd = this.rnd;
      this.dunes = Array.from({length: 14}, () => ({y: rnd(), a: 4 + rnd() * 10, f: 0.006 + rnd() * 0.01, p: rnd() * 6.28}));
      this.g = this.add.graphics();
      // the worms (README 10.6), as images of soft painted textures from two pools made here, so they keep their place: under the
      // worms' rings (what lies on the sand, the bodies) and over them (the heads, the flying bits); the rings, the hunting mark and
      // the ride's glow on a Graphics between them; the ridden worm's rim, the near-miss sprays, a vision's routes and the player's
      // puffs on a Graphics over all of it
      wormTextures(this);
      this.wormLo = imagePool(this, LOOK.wormPoolLo);
      this.mid = this.add.graphics();
      this.wormHi = imagePool(this, LOOK.wormPoolHi);
      this.over = this.add.graphics();
      // the player: a canvas the figure is painted into each frame, shown as an image over the world, under the storm
      this.walker = walker();
      this.figKey = `dune-figure-${++figures}`;
      this.figPx = 0;
      this.fig = this.add.image(0, 0, '__WHITE').setVisible(false);
      this.top = this.add.graphics();
      this.dark = null; this.lastT = null;   // how far night has fallen (0 day, 1 night), and the run time it was last moved on
      this.worms = [];                       // per worm index: its look (worm.js)
      this.bits = [];                        // the worms' flying bits: pouring sand, grains, spray, sparks (worm.js)
      this.bitsT = null;                     // the run time the bits last moved on
      this.shapes = new Map();               // rock outlines by level and index
      this.shake = 0;
      this.sprays = [];                      // near misses' sprays of sand: {x, y, dir, t: the run time it started, level}
      this.refit = () => view.fit(this.cameras.main);
      this.refit();
      this.scale.on('resize', this.refit);
      // the frame's events and the game-over shake run before every render, also once the engine has paused the scene at game over
      this.onPre = () => { this.takeEvents(); this.shakeFrame(this.game.loop.delta / 1000); };
      this.game.events.on('prerender', this.onPre);
      // a removed scene (Restart, Play again) is destroyed without a shutdown first, so let go on either
      const done = () => {
        this.scale.off('resize', this.refit); this.game.events.off('prerender', this.onPre);
        if (this.textures.exists(this.figKey)) this.textures.remove(this.figKey);
      };
      this.events.once('shutdown', done);
      this.events.once('destroy', done);
      this.update();   // the first picture, under the start screen (the engine pauses the scene until play)
    }

    /* The events the glue handed on since the last render: a near miss starts a spray of sand, death the shake (neither with
       reduced motion). The worms' events were read in update(), which runs first. */
    takeEvents() {
      const events = view.events.splice(0), s = view.get();
      if (view.reducedMotion) return;
      for (const e of events) {
        if (e.type === 'nearMiss') this.sprays.push({x: e.x, y: e.y, dir: e.dir, t: s.t, level: s.level});
        else if (e.type === 'died') this.shake = LOOK.shakeTime;
      }
    }

    /* The game-over shake, on real time, from the scenes' seeded randomness. */
    shakeFrame(dt) {
      const cam = this.cameras && this.cameras.main;
      if (!cam) return;
      if (this.shake <= 0) { if (cam.scrollX || cam.scrollY) cam.setScroll(0, 0); return; }
      this.shake = Math.max(0, this.shake - dt);
      const px = LOOK.shakePx * this.shake / LOOK.shakeTime, perUnit = view.dpr() / (cam.zoom || 1);   // CSS pixels to world units
      cam.setScroll((this.rnd() - 0.5) * px * perUnit, (this.rnd() - 0.5) * px * perUnit);
    }

    /* The worms' events, read (not taken) at the start of a frame's drawing, a frame after they happened: the second worm bursts out
       of a crater as it surfaces (a worm coming up from a dive does so as its state changes, worm.js), and a worm that swallows the
       device shuts its mouth over it. */
    wormEvents(s) {
      for (const e of view.events) {
        const w = s.worms[e.worm];
        if (!w) continue;
        const k = this.look(s, e.worm, w);
        if (e.type === 'wormSurfaced' && s.t - k.surfacedAt > 0.25) surfaced(k, e, s, this.bits, this.rnd, view.reducedMotion);
        else if (e.type === 'deviceSwallowed') swallowed(k, e, s, this.bits, this.rnd, view.reducedMotion);
      }
    }

    /* Each worm's look (worm.js), made afresh when a worm is somewhere new (a new run or level, the second worm). */
    look(s, i, w) {
      const key = `${s.level}:${i}:${w.sx},${w.sy}`;
      if (!this.worms[i] || this.worms[i].key !== key || s.t < this.worms[i].t) this.worms[i] = wormLook(key, s, w);
      return this.worms[i];
    }

    shape(s, i, o) {
      const key = `${s.level}:${i}`;
      if (!this.shapes.has(key)) {
        if (this.shapes.size > 12) this.shapes.clear();
        this.shapes.set(key, rockShape(view.seed, s.level, i, o.r));
      }
      return this.shapes.get(key);
    }

    update() {
      const s = view.get(), C = s.tuning, g = this.g, t = s.t, W = s.w, H = s.h, rm = view.reducedMotion;
      g.clear();
      this.mid.clear();
      this.over.clear();
      this.top.clear();
      this.worms.length = Math.min(this.worms.length, s.worms.length);
      // night (levels-spec.md 2.4): it fades in at the start of a level (at once with reduced motion), never mid-level
      const want = S.night(s) ? 1 : 0;
      if (this.dark === null || this.lastT === null || t < this.lastT) this.dark = 0;
      const dt = this.lastT === null || t < this.lastT ? 0 : t - this.lastT;
      this.lastT = t;
      this.dark = rm ? want : want > this.dark ? Math.min(want, this.dark + dt / LOOK.nightFade) : Math.max(want, this.dark - dt / LOOK.nightFade);
      const dark = view.dark = this.dark;
      if (dark > 0) rect(g, -20, -20, W + 40, H + 40, {fill: COL.night, op: 0.88 * dark});
      const duneCol = mix(COL.dune, COL.duneNight, dark), ringCol = mix(COL.ink, COL.ringNight, dark);
      for (const d of this.dunes) {
        const y0 = d.y * H, pts = [];
        for (let x = 0; x <= W + 20; x += 20) pts.push({x, y: y0 + Math.sin(x * d.f + d.p) * d.a});
        path(g, pts, duneCol, 1.5, 0.7);
      }
      // the player's look state, and the footprints on the sand (under the rocks, which hide any left on stone)
      const k = track(this.walker, s, LOOK, this.rnd, rm);
      view.look = {facing: k.a, steps: k.steps, worms: []};
      drawPrints(g, k, t, dark, LOOK);
      // rocks: hard shapes with an edge, a lighter facet and cracks, clearly unlike sand by day and at night
      const rockCol = mix(COL.rock, COL.rockNight, dark), rockHi = mix(COL.rockHi, COL.rockHiNight, dark), rockEdge = mix(COL.ink, COL.rockEdgeNight, dark);
      s.rocks.forEach((o, i) => {
        const {pts, cracks} = this.shape(s, i, o);
        poly(g, pts.map(p => ({x: o.x + p.x + 2, y: o.y + p.y + 3})), {fill: COL.ink, op: 0.25});
        poly(g, pts.map(p => ({x: o.x + p.x, y: o.y + p.y})), {fill: rockCol, line: rockEdge, lw: 3});
        poly(g, pts.map(p => ({x: o.x - o.r * 0.18 + p.x * 0.5, y: o.y - o.r * 0.22 + p.y * 0.5})), {fill: rockHi, op: 0.8});
        for (const c of cracks) line(g, o.x + c[0].x, o.y + c[0].y, o.x + c[1].x, o.y + c[1].y, rockEdge, 1.5, 0.7);
      });
      for (const p of s.spice) {
        const k = 1 + 0.15 * Math.sin(t * 5 + p.x);
        circle(g, p.x, p.y, C.spiceR * 1.9 * k, {fill: COL.spiceHi, op: 0.35});
        poly(g, diamond(p.x, p.y, C.spiceR), {fill: COL.spice});
      }
      this.drawPatch(g, s, ringCol);
      // water: the puddle (a dark wet patch with a blue sheen that fades as it dries) and the flask on the sand
      if (s.puddle) {
        const pd = s.puddle, left = Math.min(1, pd.t / 3), ph = (t * 0.8) % 1;
        circle(g, pd.x, pd.y, C.puddleR, {fill: COL.wet, op: 0.45 * left});
        circle(g, pd.x, pd.y, C.puddleR * 0.8, {fill: COL.water, line: COL.waterHi, lw: 2, op: 0.55 * left});
        circle(g, pd.x, pd.y, C.puddleR * (0.3 + 0.4 * ph), {line: COL.waterHi, lw: 1.5, op: 0.6 * left * (1 - ph)});
      }
      if (s.flask) drawFlask(g, s.flask.x, s.flask.y, LOOK.flaskR, 1 + 0.12 * Math.sin(t * 4));
      // the device on its rock: a steel ring pulses out from it, so it stands out against the stone by day and at night
      if (s.device) {
        const ph = (t * 0.8) % 1;
        circle(g, s.device.x, s.device.y, C.deviceR * (1.6 + 1.6 * ph), {line: COL.steel, lw: 2, op: 0.9 * (1 - ph)});
        drawDevice(g, s.device.x, s.device.y, C.deviceR, 1 + 0.12 * Math.sin(t * 4 + 1));
      }
      // the planted device: a ring goes out on every thump, and an arc around it shrinks with the time it still beats
      if (s.beacon) {
        const b = s.beacon, ph = 1 - Math.max(0, b.beat) / C.deviceEvery, left = Math.max(0, b.t / C.deviceBeat);
        circle(g, b.x, b.y, C.deviceR + 4 + ph * 34, {line: ringCol, lw: 3, op: 0.85 * (1 - ph)});
        if (left > 0) {
          g.lineStyle(2.5, COL.steel, 0.9);
          g.beginPath();
          g.arc(b.x, b.y, C.deviceR + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left, false);
          g.strokePath();
        }
        drawDevice(g, b.x, b.y, C.deviceR, rm ? 1 : 1 + 0.25 * (1 - ph));
      }
      // the worms: first what lies on the sand under all of them, then each worm, then their flying bits
      this.wormEvents(s);
      const dtBits = this.bitsT === null || t < this.bitsT ? 0 : t - this.bitsT;
      this.bitsT = t;
      this.bits = stepBits(this.bits, dtBits, s.level);
      const canRide = S.rideable(s), looks = s.worms.map((w, i) => trackWorm(this.look(s, i, w), s, w, LOOK, this.bits, this.rnd, rm));
      this.wormLo.begin(); this.wormHi.begin();
      const humps = s.worms.map((w, i) => drawGround(this.wormLo, looks[i], w, s, LOOK, dark, rm));
      const seen = s.worms.map((w, i) => this.drawWorm(this.mid, s, i, w, looks[i], {dark, ringCol, canRide}));
      drawBits(this.wormHi, this.over, this.bits, dark, LOOK);
      this.wormLo.end(); this.wormHi.end();
      view.look.worms = s.worms.map((w, i) => wormSeen(looks[i], seen[i], humps[i]));   // for the tests
      // near misses: a brief spray of sand thrown out ahead and to the sides of the worm's head (none with reduced motion)
      this.sprays = this.sprays.filter(sp => sp.level === s.level && t - sp.t < LOOK.nearSpray && t >= sp.t);
      for (const sp of this.sprays) {
        const q = (t - sp.t) / LOOK.nearSpray;
        for (let i = 0; i < 10; i++) {
          const a = sp.dir + (i / 9 - 0.5) * 2.4, r = C.wormR * 0.8 + 28 * q * (0.6 + 0.4 * ((i * 0.37) % 1));
          circle(this.over, sp.x + Math.cos(a) * r, sp.y + Math.sin(a) * r, 2.2 * (1 - q * 0.5), {fill: ringCol, op: 0.85 * (1 - q)});
        }
      }
      // a vision's routes: dots along each worm's route ahead, smaller and fainter where it is under the sand; they fade in, then out
      if (s.vision) {
        const v = s.vision, op = Math.max(0, Math.min(1, v.t / 0.25, (C.visionLast - v.t) / C.visionEase));
        v.paths.forEach((route, j) => {
          if (!route) return;   // the worm you ride goes where you steer it
          const c = COL.vision[Math.min(j, COL.vision.length - 1)];
          for (const q of routeDots(route, LOOK.visionDot, C.wormR)) circle(this.over, q.x, q.y, q.under ? 1.8 : 2.6, {fill: c, line: COL.ink, lw: 1, op: op * (q.under ? 0.7 : 1)});
        });
      }
      // the player: the puffs kicked up at a run, then the figure
      drawPuffs(this.over, k, t, dark, LOOK);
      this.drawFigure(s, k, dark);
      this.drawStorm(this.top, s);
    }

    /* The figure (README 10.5), painted into its canvas texture at the camera's pixels per unit, made afresh when the zoom changes. */
    drawFigure(s, k, dark) {
      const box = FIG_BOX * LOOK.figSize, zoom = this.cameras.main.zoom || 1, px = Math.max(8, Math.ceil(box * zoom));
      if (px !== this.figPx) {
        if (this.textures.exists(this.figKey)) this.textures.remove(this.figKey);
        this.figTex = this.textures.createCanvas(this.figKey, px, px);
        this.figPx = px;
        this.figWas = null;
        this.fig.setTexture(this.figKey);
      }
      // painted again only when it changes: a standing figure (its cloak still) costs nothing more
      const still = view.reducedMotion, flaps = k.sp > 0 && !still, key = `${px}|${k.a}|${k.sp}|${dark}|${flaps ? s.t : 0}`;
      if (key !== this.figWas) {
        this.figWas = key;
        const ctx = this.figTex.context, f = px / box;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, px, px);
        paintFigure(ctx, {cx: px / 2, cy: px / 2, unit: f * LOOK.figSize, a: k.a, sp: k.sp, t: s.t, dark, still});
        this.figTex.refresh();
      }
      this.fig.setPosition(s.player.x, s.player.y).setDisplaySize(box, box).setVisible(true);
    }

    /* The rich patch: pieces like spice but larger and brighter, each in a soft glow with a pale rim (clear on the night sand too); a
       sparkle as it appears (none with reduced motion); they fade over the last patchFade seconds. */
    drawPatch(g, s, ringCol) {
      if (!s.patch) return;
      const C = s.tuning, t = s.t, op = Math.min(1, Math.max(0, s.patch.t) / LOOK.patchFade), r = C.richR, age = C.patchLast - s.patch.t;
      for (const q of s.patch.pieces) {
        const k = 1 + 0.2 * Math.sin(t * 6 + q.x);
        circle(g, q.x, q.y, r * 2.6 * k, {fill: COL.richHi, op: 0.3 * op});
        circle(g, q.x, q.y, r * 1.6, {fill: COL.richHi, op: 0.45 * op});
        poly(g, diamond(q.x, q.y, r), {fill: COL.rich, line: ringCol, lw: 1.5, op});
        circle(g, q.x - r * 0.25, q.y - r * 0.4, r * 0.22, {fill: COL.player, op: 0.9 * op});
        if (!view.reducedMotion && age < 1) {
          const len = r * (1.5 + 3 * age);
          for (let i = 0; i < 4; i++) {
            const a = i * Math.PI / 2 + age * 1.5;
            line(g, q.x + Math.cos(a) * r * 1.2, q.y + Math.sin(a) * r * 1.2, q.x + Math.cos(a) * len, q.y + Math.sin(a) * len, COL.richHi, 2, 1 - age);
          }
          circle(g, q.x, q.y, r * (1.5 + 4 * age), {line: COL.richHi, lw: 2, op: 0.8 * (1 - age)});
        }
      }
    }

    /* A worm (README 10.6): its ridged body, then the rings round its head (one slow ring while it roams, three faster, thicker ones
       while it hunts; pale at night and as clear as by day), then its head and mouth. Under the sand only the hump shows (drawGround);
       coming up, a ring on the sand closes in on the place. The second worm is drawn like the first. Returns the body's segments drawn. */
    drawWorm(g, s, i, w, k, {dark, ringCol, canRide}) {
      const C = s.tuning, t = s.t, rm = view.reducedMotion;
      const segs = drawBody(this.wormLo, k, w, s, LOOK, dark, rm);
      // how much of the rings shows: they fade as it starts to sink, and none while it is under
      const vis = w.dive === 'up' ? 1 : w.dive === 'sink' ? Math.max(0, w.diveT / C.diveSink) : 0;
      // coming up: a ring on the sand closes in on the place, which darkens, with grains thrown up around it
      if (w.dive === 'rise') {
        const q = 1 - Math.max(0, w.diveT) / C.surfaceWarn;
        circle(g, w.rx, w.ry, C.wormR * (0.4 + 0.8 * q), {fill: COL.worm, op: 0.15 + 0.35 * q});
        circle(g, w.rx, w.ry, C.wormR + 6 + 28 * (1 - q), {line: ringCol, lw: 3, op: 0.9});
        for (let j = 0; j < 8; j++) {
          const a = j / 8 * 6.28 + t * 2, r = C.wormR + 4 + 10 * ((t * 3 + j * 0.37) % 1);
          circle(g, w.rx + Math.cos(a) * r, w.ry + Math.sin(a) * r, 1.6, {fill: ringCol, op: 0.7 * q});
        }
      }
      // hunting (if the Hunting mark setting shows it): where it last heard you, a ring with a cross, and a dotted line from its head
      // (none while it is under the sand, where it would give away where the worm is)
      const hunt = w.state === 'hunt';
      if (hunt && view.mark) {
        const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
        if (w.dive !== 'under') for (let j = 14; j < d - 12; j += 9) circle(g, w.x + dx / d * j, w.y + dy / d * j, 1.4, {fill: ringCol, op: 0.45});
        const pr = 11 + 1.5 * Math.sin(t * 8);
        circle(g, w.tx, w.ty, pr, {line: ringCol, lw: 2, op: 0.75});
        line(g, w.tx - pr * 0.6, w.ty - pr * 0.6, w.tx + pr * 0.6, w.ty + pr * 0.6, ringCol, 2, 0.75);
        line(g, w.tx - pr * 0.6, w.ty + pr * 0.6, w.tx + pr * 0.6, w.ty - pr * 0.6, ringCol, 2, 0.75);
      }
      // stuck at a puddle: coiled (worm.js), inside splashing rings of water, with spray rising (none with reduced motion)
      if (w.stuck > 0) for (let r = 0; r < 3; r++) { const ph = (t * 3 + r / 3) % 1; circle(g, w.x, w.y, C.wormR + ph * 22, {line: COL.waterHi, lw: 2.5, op: (1 - ph) * 0.9}); }
      const rings = hunt ? 3 : 1;
      if (w.dive !== 'rise' && !(w.stuck > 0)) for (let r = 0; r < rings; r++) {
        const ph = (t * (hunt ? 2.4 : 1.5) + r / rings) % 1;
        circle(g, w.x, w.y, C.wormR + ph * 26, {line: ringCol, lw: hunt ? 3 : 2, op: (1 - ph) * 0.8 * vis});
      }
      // a worm you can mount (level 10 on): a pale gold glow pulses round its head
      if (canRide === i) {
        const ph = (t * 2) % 1;
        circle(g, w.x, w.y, C.wormR * 1.7, {fill: COL.gold, op: 0.35 + 0.15 * Math.sin(t * 6)});
        circle(g, w.x, w.y, C.wormR + 4 + ph * 14, {line: COL.gold, lw: 2.5, op: 0.9 * (1 - ph)});
      }
      // the worm you ride: a gold rim, its head flickering over the ride's last rideWarn before it dives; the head thrashes while it is
      // stuck (not with reduced motion)
      const ridden = !!s.ride && s.ride.worm === i, warn = ridden && s.ride.t <= C.rideWarn;
      const op = warn && Math.sin(t * (rm ? 8 : 20)) < 0 ? 0.45 : 1;
      const shake = w.stuck > 0 && !rm ? Math.sin(t * 40) * 2 : 0;
      const head = drawHead(this.wormLo, this.wormHi, k, w, s, segs, LOOK, dark, {op, shake});
      if (head && ridden) circle(this.over, head.x, head.y, head.r, {line: COL.gold, lw: 3, op: head.alpha * op});
      return segs;
    }

    /* The storm: a band with moving stripes and a ragged front; from level 8, as a surge gathers and runs (gale), the front churns
       higher and darkens and the stripes race (levels-spec.md 2.10); with reduced motion it darkens without the churn. */
    drawStorm(g, s) {
      if (s.storm <= 0) return;
      const W = s.w, st = s.storm, t = s.t, rm = view.reducedMotion, {gale, stripes} = view.storm;
      rect(g, 0, 0, W, st, {fill: COL.storm, op: 0.85});
      for (let y = st - 6 - (stripes % 14); y > 0; y -= 14) line(g, 0, y, W, y + 6, COL.stormLine, 2, 0.5);
      if (gale > 0) rect(g, 0, Math.max(0, st - 46), W, Math.min(st, 46), {fill: COL.ink, op: 0.35 * gale});
      const amp = 3 + (rm ? 0 : 7 * gale), spin = t * (4 + (rm ? 0 : 5 * gale)), pts = [];
      for (let x = 0; x <= W + 12; x += 12) pts.push({x, y: st + Math.sin(x * 0.15 + spin) * amp + (rm ? 0 : Math.sin(x * 0.41 - spin * 1.3) * amp * 0.5 * gale)});
      path(g, pts, COL.ink, 3 + 2 * gale);
    }
  };
}
