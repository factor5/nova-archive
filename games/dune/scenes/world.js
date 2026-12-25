/* Spice Run: the world, as a Phaser scene (README 12.6): the sand in the light (light.js, sand.js), rocks, spice and the rich patch (spice.js), the water,
   the device, the worms (their bodies sunk in the sand, rings and the hunting mark), near-miss sprays, a vision's routes,
   the player and the storm.
   It only draws: the state comes from the glue (view.get()), and nothing here works out a rule; drawn rule numbers (the worm's size,
   the puddle and device radii, the sink and warning-ring times) come from the state's tuning, look numbers from tuning.js. The camera
   shows the world with its shorter side 360 units (the engine's fit()); lines and sizes are in world units, as in the KAPLAY game.
   Look state lives here, never in the simulation: the light (night's fade and the ripples' drift, light.js) and the level's sand
   texture with its details and its moonlight (sand.js), the rocks' painted images (rocks.js), the worms' looks (worm.js: their trails, mouths, coils, arches,
   craters and dives, worked out from their positions and state each frame, README 10.6), the game-over shake, and the player's facing, pose, footprints and puffs (figure.js, worked out from how
   the player moves). The player is a painted figure (stillsuit.js) in a canvas texture of its own (README 10.10). Over all of it lie the wind and the
   storm (README 10.7): the band and its shadow on the sand (band.js), the blown grains, the dust devils and what the storm buries
   (grains.js), and what flies as spice comes and goes is in spice.js (README 10.9); how the storm moves comes from the glue (view.storm, ../storm.js). */
import * as S from '../sim/index.js';
import {C as LOOK} from '../tuning.js';
import {COL, mix, looks, circle, line, drawFlask, drawDevice} from './look.js';
import {lightLook, lightOn, shadowAt} from './light.js';
import {sandDetails, sandGlints, paintSand, paintRipples, RIPPLE} from './sand.js';
import {paintRock, ROCK_BOX} from './rocks.js';
import {stormShade, stormBand} from './band.js';
import {blownLook, drawGrains, drawSwirls, drawDevils} from './grains.js';
import {spiceLook, spiceSeen, spiceTextures, drawSpice, drawAir, drawFly, SPICE_IMAGES} from './spice.js';
import {walker, track, stand, stepPhase, pulled, drawPrints, drawPuffs, drawLines} from './figure.js';
import {poseOf, stepsAhead, pictures, BOX as FIG_BOX, FOOT} from './stillsuit.js';
import {wormLook, trackWorm, surfaced, swallowed, stepBits, drawGround, drawBody, drawRise, drawRings, drawHead, drawBits, backAt, hookSides, wormSeen,
  wormTextures, imagePool} from './worm.js';

let scenes = 0;   // each world scene's textures get their own keys (Play again adds a new scene before the old one is gone)
const MARGIN = 20;  // units of sand painted round the field, under the game-over shake

const ROCK_SHADOWS = 4;   // a rock's shadow is its blurred silhouette laid this many times along its length, so it fades out soft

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
      const n = ++scenes;
      // the sand: the level's texture painted once (sand.js) and the wind's ripples over it, both tinted by the light (light.js),
      // then the moonlight on its crests and its glints, shown as night falls; the footprints; the rocks (rocks.js: each one's
      // shadow, the rock tinted by the light, its moonlit rim), over the footprints, which stay hidden on stone
      this.n = n;
      this.light = lightLook(LOOK);
      this.sandKey = `dune-sand-${n}`; this.rippleKey = `dune-ripples-${n}`; this.moonKey = `dune-moon-${n}`;
      this.sandWas = null; this.sandLevel = null; this.details = 0; this.glints = 0;
      this.sand = this.add.image(0, 0, '__WHITE').setOrigin(0, 0);
      this.ripples = this.add.tileSprite(0, 0, 8, 8, '__WHITE').setOrigin(0, 0);
      this.moon = this.add.image(0, 0, '__WHITE').setOrigin(0, 0).setBlendMode(Phaser.BlendModes.SCREEN).setVisible(false);
      this.prints = this.add.graphics();
      this.rockLayer = this.add.container(0, 0);
      this.rocks = [];                       // per rock of the level: {o, shadows, img, rim, keys}
      this.shade = stormShade(Phaser, this, MARGIN);   // the storm's shadow, on the sand and the rocks only
      // spice (spice.js, README 10.9): its stains and pale glows, the warm glow at night, the pieces, what shines on them; over the
      // things on the sand but under the worms, its dust in the air; over everything, below, the grains flying to the counter
      // (room for every piece at once, for a patch's blow and grains, and for a whole patch picked up at once)
      spiceTextures(this);
      const spicePool = (n, blend) => imagePool(this, n, {...SPICE_IMAGES, blend}), {NORMAL, ADD} = Phaser.BlendModes;
      this.spice = spiceLook(looks(view.seed ^ 0x5bd1e995), LOOK);
      this.spicePools = {under: spicePool(24, NORMAL), warm: spicePool(24, ADD), dust: spicePool(24, NORMAL), shine: spicePool(24, ADD)};
      this.g = this.add.graphics();
      this.air = spicePool(480, NORMAL);
      // the worms (README 10.6), as images of soft painted textures from two pools made here, so they keep their place: one under
      // the heads (what lies on the sand, the bodies, the rings, coming up) and one over (the heads, the flying bits); the hunting mark
      // and the ride's glow on a Graphics between them; the ridden worm's rim, the near-miss sprays, a vision's routes and the player's
      // puffs on a Graphics over all of it
      wormTextures(this);
      this.wormLo = imagePool(this, LOOK.wormPoolLo);
      this.mid = this.add.graphics();
      this.wormHi = imagePool(this, LOOK.wormPoolHi);
      this.over = this.add.graphics();
      // the player: a canvas that takes the figure's picture whenever its pose changes, shown as an image over the world, under the storm;
      // the hook lines of a ride behind it or before it
      this.walker = walker();
      this.figKey = `dune-figure-${n}`;
      this.figPx = 0;
      this.pictures = pictures(LOOK.figKeep, dark => shadowAt(dark, LOOK));
      this.linesBehind = this.add.graphics();
      this.fig = this.add.image(0, 0, '__WHITE').setOrigin(0.5, FOOT).setVisible(false);
      this.linesBefore = this.add.graphics();
      // the wind and the storm over all of it: the dust devils, the storm's band (its veil, then its puffs), and over the band the
      // blown grains and the swirls where it takes something
      this.blown = blownLook(looks(view.seed ^ 0x1f83d9ab), LOOK);
      this.devils = imagePool(this, LOOK.devilMax * 17);
      this.band = stormBand(this, MARGIN);
      this.dust = imagePool(this, 170);
      this.grains = imagePool(this, LOOK.grainMax + LOOK.gustGrains * 3 + 90);
      this.fly = spicePool(180, NORMAL);
      this.worms = [];                       // per worm index: its look (worm.js)
      this.bits = [];                        // the worms' flying bits: pouring sand, grains, spray, sparks (worm.js)
      this.bitsT = null;                     // the run time the bits last moved on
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
        for (const key of [this.figKey, this.sandKey, this.rippleKey, this.moonKey, ...this.rocks.flatMap(r => r.keys)]) if (this.textures.exists(key)) this.textures.remove(key);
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

    update() {
      const s = view.get(), C = s.tuning, g = this.g, t = s.t, rm = view.reducedMotion;
      g.clear();
      this.prints.clear();
      this.mid.clear();
      this.over.clear();
      this.linesBehind.clear();
      this.linesBefore.clear();
      this.worms.length = Math.min(this.worms.length, s.worms.length);
      // the light (light.js): night fades in through dusk at the start of a level (at once with reduced motion), never mid-level;
      // the wind follows the storm's gale; the sand in it
      const li = this.light.update(s, S.night(s), view.storm.gale, rm, view.storm.front), dark = view.dark = li.dark;
      view.light = li;   // for the frame (frame.js)
      this.drawSand(s, li);
      this.shade.draw(li, s.w);
      const blown = this.blown.update(s, view.storm, li, S.night(s), rm);
      const ringCol = mix(COL.ink, COL.ringNight, dark);
      // the player's look state, and the footprints on the sand (under the rocks, which hide any left on stone)
      const k = track(this.walker, s, LOOK, this.rnd, rm);
      view.look = {facing: k.a, steps: k.steps, crouched: k.low > 0.5, lines: null, worms: [], light: {level: li.level, sand: li.pal.base, dark, wind: li.wind, drift: li.drift,
        details: this.details, glints: this.glints, shadow: li.shadow.len, moon: this.moon.visible ? this.moon.alpha : 0, rocks: this.drawRocks(li)},
      storm: {dust: view.storm.dust, front: view.storm.front, gusts: view.storm.gusts, flashes: view.storm.flashes,
        grains: blown.grains.length, devils: blown.devils.length, buried: blown.buried}};
      drawPrints(this.prints, k, t, li, LOOK);
      // spice: its look follows the run and this frame's pickups, then the pieces, the patch's stain and its dust in the air (spice.js)
      const sp = this.spice.update(s, view.events, rm), pools = [...Object.values(this.spicePools), this.air, this.fly];
      view.look.spice = spiceSeen(sp);
      for (const p of pools) p.begin();
      drawSpice(this.spicePools, sp, s, li, LOOK, rm);
      drawAir(this.air, sp, t, li);
      const perPx = s.w / (this.scale.width / view.dpr());   // units of the field a CSS pixel, in which the HUD says where its counter is
      drawFly(this.fly, sp, t, {x: view.counter.x * perPx, y: view.counter.y * perPx});
      for (const p of pools) p.end();
      this.drawSunk(g, s, blown.sunk);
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
      const humps = s.worms.map((w, i) => drawGround(this.wormLo, looks[i], w, s, LOOK, lightOn(li, w.y), rm));
      const seen = s.worms.map((w, i) => this.drawWorm(this.mid, s, i, w, looks[i], {li: lightOn(li, w.y), ringCol, canRide}));
      drawBits(this.wormHi, this.over, this.bits, li, LOOK);
      this.drawFigure(s, k, li, seen[k.worm] || []);   // here, as its lines' shadows lie on the worm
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
      // the puffs the player kicks up at a run, under the figure
      drawPuffs(this.over, k, t, lightOn(li, s.player.y), LOOK);
      // the wind and the storm (band.js, grains.js), over everything on the field
      this.devils.begin(); this.dust.begin(); this.grains.begin();
      drawDevils(this.devils, blown, s.h, li);
      this.band.draw(this.dust, view.storm, li, s.w, t, rm);
      drawSwirls(this.grains, blown, t, li, LOOK);
      drawGrains(this.grains, blown, view.storm.gale, li);
      this.devils.end(); this.dust.end(); this.grains.end();
    }

    /* A canvas texture under key, made afresh at w x h pixels (any image showing it must have let go of it first). */
    newCanvas(key, w, h) {
      if (this.textures.exists(key)) this.textures.remove(key);
      return this.textures.createCanvas(key, Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
    }

    /* The same for the texture an image shows: the image lets go of it first. */
    canvasTex(key, w, h, img) {
      img.setTexture('__WHITE');
      return this.newCanvas(key, w, h);
    }

    /* The sand (sand.js): the level's texture and its moonlight, painted again only for a new level, a new size of the field
       (turning the phone) or a new zoom, with the level's rocks (rocks.js); the ripples' tile over it, moved along the wind by how
       far they have drifted; the sand and the ripples tinted by the light, the moonlight shown as night falls. */
    drawSand(s, li) {
      const zoom = this.cameras.main.zoom || 1, k = Math.min(LOOK.sandRes, Math.max(0.5, Math.ceil(zoom * 4) / 4)), m = MARGIN;
      const key = `${s.level}|${Math.round(s.w)}|${Math.round(s.h)}|${k}|${s.rocks.map(o => `${Math.round(o.x)},${Math.round(o.y)}`).join(';')}`;
      if (key !== this.sandWas) {
        this.sandWas = key;
        const details = sandDetails(view.seed, s.level, s.rocks, s.w, s.h, LOOK), glints = sandGlints(view.seed, s.level, s.rocks, s.w, s.h, LOOK);
        this.details = details.length; this.glints = glints.length;
        const W = (s.w + 2 * m) * k, H = (s.h + 2 * m) * k, tex = this.canvasTex(this.sandKey, W, H, this.sand), moon = this.canvasTex(this.moonKey, W, H, this.moon);
        paintSand(tex.context, {w: s.w, h: s.h, m, k, pal: li.pal, seed: view.seed, level: s.level, details, moon: moon.context, glints, L: LOOK});
        tex.refresh(); moon.refresh();
        this.sand.setTexture(this.sandKey).setPosition(-m, -m).setDisplaySize(s.w + 2 * m, s.h + 2 * m);
        this.moon.setTexture(this.moonKey).setPosition(-m, -m).setDisplaySize(s.w + 2 * m, s.h + 2 * m);
        this.paintRocks(s, li, k);
        if (this.sandLevel !== s.level) {   // the ripples' tile takes the level's colours
          this.sandLevel = s.level;
          const rk = 2;   // the ripples' pixels a unit
          this.ripples.setTexture('__WHITE');
          if (this.textures.exists(this.rippleKey)) this.textures.remove(this.rippleKey);
          const rt = this.textures.createCanvas(this.rippleKey, RIPPLE.w * rk, RIPPLE.h * rk);
          paintRipples(rt.context, rk, li.pal, LOOK);
          rt.refresh();
          this.ripples.setTexture(this.rippleKey).setTileScale(RIPPLE.scale / rk);
        }
        this.ripples.setPosition(-m, -m).setSize(s.w + 2 * m, s.h + 2 * m);
      }
      this.sand.setTint(li.tint);
      this.ripples.setTint(li.tint);
      this.moon.setVisible(li.dark > 0).setAlpha(li.dark);
      const px = 2 / RIPPLE.scale;   // the tile's pixels a unit of the field
      this.ripples.tilePositionX = -li.wind.x * li.drift * px;
      this.ripples.tilePositionY = -li.wind.y * li.drift * px;
    }

    /* The level's rocks (rocks.js), each painted once into its own three canvas textures (the rock, its shadow, its moonlit rim)
       at k pixels a unit, shown as images in the rocks' layer: the shadow laid ROCK_SHADOWS times along its length, the rock, the
       rim over it (screened, as the moonlight). */
    paintRocks(s, li, k) {
      for (const r of this.rocks) {
        r.shadows.forEach(im => im.destroy()); r.img.destroy(); r.rim.destroy();
        for (const key of r.keys) if (this.textures.exists(key)) this.textures.remove(key);
      }
      this.rockLayer.removeAll();
      this.rocks = s.rocks.map((o, i) => {
        const size = o.r * ROCK_BOX, keys = ['img', 'shadow', 'rim'].map(p => `dune-rock-${this.n}-${i}-${p}`);
        const tex = keys.map(key => this.newCanvas(key, size * k, size * k));
        paintRock({img: tex[0].context, shadow: tex[1].context, rim: tex[2].context}, o, {seed: view.seed, level: s.level, i, k, pal: li.pal, L: LOOK});
        for (const t of tex) t.refresh();
        const at = (key, blend) => this.add.image(o.x, o.y, key).setDisplaySize(size, size).setBlendMode(blend);
        const shadows = Array.from({length: ROCK_SHADOWS}, () => at(keys[1], Phaser.BlendModes.NORMAL));
        const img = at(keys[0], Phaser.BlendModes.NORMAL), rim = at(keys[2], Phaser.BlendModes.SCREEN);
        this.rockLayer.add([...shadows, img, rim]);
        return {o, shadows, img, rim, keys};
      });
    }

    /* The rocks in the light (README 10.7): the shadow to the lower right, long by day, shorter and fainter at night; the
       rock tinted as the sand is; its moonlit rim as night falls. Returns how many were drawn (for the tests). */
    drawRocks(li) {
      const sh = li.shadow;
      for (const {o, shadows, img, rim} of this.rocks) {
        const len = o.r * (LOOK.rockShadow + (LOOK.rockShadowNight - LOOK.rockShadow) * li.dark);   // as the prototype's, shorter than the others' at night
        shadows.forEach((im, j) => {
          const f = (j + 1) / ROCK_SHADOWS;
          im.setPosition(o.x + len * 0.6 * f, o.y + len * 0.8 * f).setAlpha(LOOK.rockShadowA * sh.alpha);
        });
        img.setTint(li.tint);
        rim.setVisible(li.dark > 0).setAlpha(LOOK.rockRim * li.dark);
      }
      return this.rocks.length;
    }

    /* The figure (README 10.10), its picture (stillsuit.js) put into its canvas texture, made afresh when the zoom changes, only when it changes
       (a standing figure costs nothing more); its shadow follows the light (li.shadow). On foot its feet stand at the player's place; riding, on
       the worm's back, segs: that worm's segments drawn, with a line from each hand to a hook in the worm's side by its head. */
    drawFigure(s, k, li, segs) {
      const box = FIG_BOX * LOOK.figSize, zoom = this.cameras.main.zoom || 1, res = zoom * LOOK.figSize * LOOK.figRes, px = Math.ceil(FIG_BOX * res);
      if (px !== this.figPx) {
        this.figTex = this.canvasTex(this.figKey, px, px, this.fig);
        this.figPx = px;
        this.figWas = null;
        this.fig.setTexture(this.figKey);
        if (!this.stepped) for (const pose of stepsAhead(k.a)) this.pictures.get(pose, res);   // once, under the start screen
        this.stepped = true;
      }
      const pic = this.pictures.get(poseOf({a: k.a, pace: k.pace, step: stepPhase(k), low: k.low, ride: k.ride, steer: k.steer, sway: k.sway, dark: li.dark}), res);
      if (pic !== this.figWas) {
        this.figWas = pic;
        this.figTex.context.clearRect(0, 0, px, px);
        this.figTex.context.putImageData(new ImageData(pic.data, pic.w, pic.h), pic.x, pic.y);
        this.figTex.refresh();
      }
      const place = stand(k, segs.length ? backAt(segs, LOOK.rideBack) : s.player, LOOK);
      this.fig.setPosition(place.x, place.y).setDisplaySize(box, box).setVisible(true);
      if (!segs.length) return;
      // the lines, reaching out to the hooks as it mounts; behind the figure when it faces up the field, before it when it faces down
      const hands = {}, hooks = {}, side = hookSides(segs[0], s.worms[k.worm].dir, LOOK.hookBack);
      for (const sd of [-1, 1]) {
        const h = hands[sd] = {x: place.x + pic.hands[sd].x * LOOK.figSize, y: place.y + pic.hands[sd].y * LOOK.figSize}, to = side[sd];
        hooks[sd] = {x: h.x + (to.x - h.x) * k.ride, y: h.y + (to.y - h.y) * k.ride, a: to.a};
      }
      drawLines(Math.sin(k.a) < 0 ? this.linesBehind : this.linesBefore, this.wormHi, hands, hooks, k.steer, li);
      view.look.lines = {pulled: pulled(k)};
    }

    /* The flask and the device the storm took (97), shrinking as they go under (spice: spice.js); the swirl over them is drawn above
       the band (grains.js). */
    drawSunk(g, s, sunk) {
      const C = s.tuning;
      for (const p of sunk) {
        const k = 1 - Math.min(1, (s.t - p.t0) / LOOK.buryLast);
        if (k < 0.05) continue;
        if (p.kind === 'flask') drawFlask(g, p.x, p.y, LOOK.flaskR * k);
        else if (p.kind === 'device') drawDevice(g, p.x, p.y, C.deviceR * k);
      }
    }

    /* A worm (README 10.6): its body sunk in the sand (10.8), then the soft rings round its head (one slow ring while it roams, three faster ones
       while it hunts; pale at night), then its head and mouth. Under the sand only the hump shows (drawGround); coming up, a mound of
       sand swells inside a ring of soft puffs closing in on the place. The second worm is drawn like the first. Returns the body's segments drawn. */
    drawWorm(g, s, i, w, k, {li, ringCol, canRide}) {
      const C = s.tuning, t = s.t, rm = view.reducedMotion;
      const segs = drawBody(this.wormLo, k, w, s, LOOK, li, rm);
      // coming up: a mound of sand swells where it will burst out, inside a ring of soft puffs closing in on it (worm.js)
      drawRise(this.wormLo, w, s, LOOK, li, rm, ringCol);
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
      // its rings, soft and faint; stuck at a puddle, coiled inside splashing rings of water, with spray rising (worm.js)
      drawRings(this.wormLo, w, s, li, ringCol);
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
      const head = drawHead(this.wormLo, this.wormHi, k, w, s, segs, LOOK, li, {op, shake});
      if (head && ridden) circle(this.over, head.x, head.y, head.r, {line: COL.gold, lw: 3, op: head.alpha * op});
      return segs;
    }
  };
}
