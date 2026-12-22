/* Long Tour: the field, as a Phaser scene (README 4.7 and 10.6). It only draws: the state comes from the glue (view.get()),
   and nothing here works out a rule. The camera shows the world with its shorter side 360 units (the engine's fit()), the
   same world the simulation plays in. Phaser is passed in by the engine, never imported (DI-17).
   The enemies (README 4.11, scenes/enemies.js): the run's family, its stage and colour drift by the years; each warps in, the
   ranged one turns its barrel and warns with a red sight line, the shield cracks. Worked out here from frame to frame by the
   enemy's id (marks), never in the simulation.
   The stars, the skies and the screen shake are looks only, from their own seeded generator (look.js), never the rules' streams.
   Skies (README 4.9): each tour's system (star, planets, nebulae) behind the field, in three depths that shift a
   little against the player (none with reduced motion or in a stasis tour, whose sky is drained to violet and frozen). While
   the ship travels to the next tour, the new star grows from a dot, the stars stream outwards and stop, and their blue shift
   fades; with reduced motion the new sky only fades in.
   Build 2, the story layer: the collapsar the ship heads for grows in a corner over the tour; the sky ages with the years
   (wreckage, then scorched planets and debris rings); the distant war flashes far off; some tours have a planet's edge
   along one side.
   Round 2, a colourful sky: rich colours under a dark veil, so the sky always stays darker than gameplay; planets lit from
   the star's side, a big planet in some systems, burning planets late in the war, a planet's or a base's edge, and a red
   tint as the jump card shows.
   Round 3, soft skies (style B, photographic): the star, the planets with their rings and moons, the collapsar and a planet's
   edge are smooth gradients (scenes/bodies.js), each painted once per system into a canvas texture and shown as an image.
   The player's ship (README 4.10, scenes/ships.js): the run's ship, its nose turned the way it moves and its turret aimed at
   the rifle's target (worked out here, not in the simulation), a flame with the move amount, its upgrades on it, a glow and
   nav lights; in travel it turns tail to the new star and brakes; in a stasis tour its gun is dead.
   Round 2, ships with depth (style B, photographic): the hull with its fins and plates, and the turret's base, are each
   painted once per ship and upgrade steps into a canvas texture (ship()) and turned with the ship; the flame is one shared
   texture stretched to each flame and added, with the shared glow as its bloom; the nozzles, barrels and lights stay on
   Graphics.
   The shots (README 4.12, scenes/shots.js): amber to white-hot by the shot upgrades taken, thicker with damage, longer with
   pierce, each with a soft glow, and a muzzle flash at each barrel tip when the rifle fires.
   Round 2, enemies with depth (strong): each enemy's still layers and parts are painted once into canvas textures and shown
   as images from a pool (enemySprite), the glows of its lights as added glow images from another, and its lights' dots on
   the enemies' own Graphics; the shots draw over them on theirs.
   Enemy deaths (README 4.14, scenes/deaths.js): each kill the glue hands over (view.kills) becomes a soft burst drawn over the
   enemies and shots, from the enemy's marks as it died (the way it faced, its barrel, its shield); they run on play time, so
   they freeze on pause and in a hit-stop, and finish under the jump card.
   Armour on the ship (README 4.17, scenes/armour.js): the flank plates show the armour points, painted with the hull; each hurt
   the glue hands over (view.hurts) breaks off the rearmost pair in pieces; a hex shimmer in the hurt grace, sparks at 1 armour,
   and a new pair's lock-on when travel starts, all on play time (armourLooks()). */
import * as S from '../sim/index.js';
import {C, SKY, ARMOUR, looks, mix, toned, system, stage, war} from './look.js';
import {rgba, paintStar, starExtent, paintPlanet, planetExtent, paintCollapsar, collapsarExtent, paintEdge} from './bodies.js';
import {glowOf, barrelTips, hullName, paintHull, plateSpot, paintPlate, turretName, paintTurret, turretAt, paintFlame, flames,
  drawNozzles, drawGuns, drawGunLights, HULL_REACH, TURRET_REACH, FLAME_LEN, FLAME_PAD} from './ships.js';
import {plates, broken, sparking, tracker, breakOff, sparks, age, drawBits, paintShimmer, shimmer, bandX, lockLook} from './armour.js';
import {pen} from './pen.js';
import {shotLook, drawShot, drawFlash} from './shots.js';
import {drawEnemy, palette, markOf, colourStep} from './enemies.js';
import {makeDeath, drawDeath} from './deaths.js';

const T = S.tuning;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
/* Angle a turned towards b by at most max (radians), the short way round. */
const turn = (a, b, max) => {
  const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return a + Math.max(-max, Math.min(max, d));
};
/* Glows (stars, the collapsar, fire, flashes) are one shared radial gradient texture (white at the centre to clear at the
   edge, GLOW_PX across), drawn as tinted images from a pool of GLOW_POOL, under the field's Graphics: one quad each, as
   stacked rings of see-through circles cost too much to fill on a slow GPU. */
const GLOW_PX = 128, GLOW_POOL = 24;
/* The strikes (README 4.8, soft billows) draw with the same texture from a pool of their own, between the sky and the field's
   Graphics: a live strike takes about 20 (9 fire puffs, their smoke, the heat and the flash), and two volleys can overlap. */
const STRIKE_POOL = 160;
/* Enemy deaths (README 4.14) draw their soft glows from a pool of their own, over the enemies and shots: a death takes up to 9
   (its flash, the ring's glow, 6 puffs, a splitter's seam), so this holds about seven at once; past it a glow is skipped. */
const DEATH_POOL = 64;
/* Enemies with depth (README 4.11 round 2): their painted layers and parts, and the glows of their lights, are images from
   pools that start this big and grow when a frame needs more. */
const ENEMY_POOL = 64;
/* A dying enemy's painting (a fade, a splitter's two halves) and its lights' glows start from pools this big, and grow too. */
const DEATH_ENEMY_POOL = 8;
/* A warning's arc is drawn as this many straight steps. */
const ARC_STEPS = 3;
/* A number from 0 to 1 for puff i of a strike with this seed, the same every frame (looks only). */
const rand = (i, seed) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
const easeOut = u => 1 - (1 - u) * (1 - u);
/* The value a share f of the way from a to b. */
const lerp = ([a, b], f) => a + (b - a) * f;
/* How far past the field a planet's edge is drawn (world units), so the parallax never shows where it stops. */
const EDGE_ROOM = 30;
/* The soft bodies' images (README 4.9 round 3): two systems (the last and this one, in travel) of a star, a collapsar, three
   planets and a big one; and two planet edges. */
const BODY_POOL = 12, EDGE_POOL = 2;
/* A body's texture is at most this many pixels across (the GPU's limit on phones); past it, it is painted coarser. */
const TEX_MAX = 4096;
/* A body's square box round its centre, E from it (world units). */
const centred = E => ({x: -E, y: -E, w: 2 * E, h: 2 * E});
/* The nebulae's texture reaches this far past the play area (world units), so the parallax never shows its edge. */
const NEBULA_MARGIN = 24;
/* The flame's shared texture (scenes/ships.js paintFlame), in pixels: its length and its height, margins included. */
const FLAME_PX = [128, 64];
/* Armour on the ship (README 4.17): the lone plate's texture reaches this far from its centre (ship units), and the broken
   pairs' and the lock-on's flashes are glows from a pool this big (two per flank at once; past it a glow is skipped). */
const PLATE_REACH = 2, ARMOUR_GLOWS = 12;
export function fieldScene(Phaser, view) {
  /* A sky colour under the veil (README 4.9 round 2): darkened towards space, so the sky stays darker than gameplay. */
  const veiled = c => mix(c, C.space, view.look.sky.veil);
  return class FieldScene extends Phaser.Scene {
    constructor() { super('lt-field'); }

    create() {
      const rnd = looks(view.seed);
      this.rnd = rnd;
      this.stars = Array.from({length: 70}, () => ({x: rnd(), y: rnd(), s: 0.6 + rnd() * 1.4, p: rnd() * 6.28}));
      this.systems = new Map();
      this.drift = 0;   // the wreckage's own clock: it stops in a stasis tour and with reduced motion
      // the nebulae, under everything else: drawn once per system into a canvas texture (nebulae()), not every frame, as a
      // few large soft clouds cost the most to fill; one image for the last tour's system as it goes in travel, one for this
      this.nebulaKeys = new Set();
      this.nebulaImgs = [0, 1].map(() => this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false));
      if (!this.textures.exists('lt-glow')) {
        const tex = this.textures.createCanvas('lt-glow', GLOW_PX, GLOW_PX), ctx = tex.getContext(), h = GLOW_PX / 2;
        const gr = ctx.createRadialGradient(h, h, 0, h, h, h);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, GLOW_PX, GLOW_PX);
        tex.refresh();
      }
      this.glows = Array.from({length: GLOW_POOL}, () => this.add.image(0, 0, 'lt-glow').setVisible(false));
      // the soft bodies, over their glows and under the sky's Graphics (wreckage, debris and stars show over them); a body's
      // texture is painted once per system (bake()) and kept for this tour and the last
      this.baked = new Map();   // texture key: its tour
      this.bodies = {imgs: Array.from({length: BODY_POOL}, () => this.add.image(0, 0, '__DEFAULT').setVisible(false)), used: 0};
      // the sky draws on its own Graphics, under the field's: each colour set on it is darkened towards space by the veil
      // (C.sky.veil). Blending is linear over a background of space, so this gives the same pixels as a veil drawn over the
      // whole sky, without filling the screen once more.
      this.skyG = this.add.graphics();
      for (const m of ['fillStyle', 'lineStyle']) {
        const raw = this.skyG[m].bind(this.skyG), last = m === 'fillStyle' ? 0 : 1;   // the colour's place in the arguments
        this.skyG[m] = (...args) => { args[last] = veiled(args[last]); return raw(...args); };
      }
      // the planet edges are the nearest thing in the sky: over the stars
      this.edges = {imgs: Array.from({length: EDGE_POOL}, () => this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false)), used: 0};
      // the strikes' glows, over the sky and under the field's Graphics (so enemies and shots show over them)
      this.strikeGlows = Array.from({length: STRIKE_POOL}, () => this.add.image(0, 0, 'lt-glow').setVisible(false));
      this.strikeLo = 0; this.strikeHi = STRIKE_POOL; this.strikeTick = 0;   // the pool's smoke from the bottom, fire from the top
      this.strikeMarks = new Map();   // each strike's looks by when it showed: colour, seed, place and age, kept while its smoke fades
      this.g = this.add.graphics();
      // the enemies (README 4.11 round 2), over the field's Graphics: their painted layers and parts, the glows of their
      // lights (added), and on their own Graphics the lights' dots, the cores and the warning's tip; then the shots over them
      const ADD = Phaser.BlendModes.ADD;
      this.enemySprites = this.pool(ENEMY_POOL, () => this.add.image(0, 0, '__DEFAULT'));
      this.enemyGlows = this.pool(ENEMY_POOL, () => this.add.image(0, 0, 'lt-glow').setBlendMode(ADD));
      this.enemyTop = this.add.graphics();
      this.enemyKeys = new Set();   // the enemies' painted textures, dropped when the family, colour step or field's size changes
      this.enemyOut = {g: this.enemyTop, glow: (x, y, r, c, a) => this.enemyGlow(this.enemyGlows, x, y, r, c, a),
        sprite: (...args) => this.enemySprite(this.enemySprites, ...args)};
      this.shotG = this.add.graphics();
      // enemy deaths, over the enemies and shots: their glows, the killed enemy's painting (a splitter's halves, a fading enemy)
      // and its lights' glows (added, as a live enemy's), then their rings and fragments
      this.deathGlows = Array.from({length: DEATH_POOL}, () => this.add.image(0, 0, 'lt-glow').setVisible(false));
      this.deathSprites = this.pool(DEATH_ENEMY_POOL, () => this.add.image(0, 0, '__DEFAULT'));
      this.deathLights = this.pool(DEATH_ENEMY_POOL, () => this.add.image(0, 0, 'lt-glow').setBlendMode(ADD));
      this.deathG = this.add.graphics();
      this.deathOut = {g: this.deathG, glow: (x, y, r, c, a) => this.deathGlow(x, y, r, c, a),
        light: (x, y, r, c, a) => this.enemyGlow(this.deathLights, x, y, r, c, a),
        sprite: (...args) => this.enemySprite(this.deathSprites, ...args)};
      this.deaths = [];
      // the ship (README 4.10 round 2): its glow over the field (so it is always easy to find), then its flames (each a bloom
      // and the shared flame texture, added), the nozzles, the hull's painting, the nav lights' halos, the nav lights and
      // barrels, the turret's base, and over it the fire-rate lights and the muzzle flash
      this.shipGlow = this.add.image(0, 0, 'lt-glow').setVisible(false);
      if (!this.textures.exists('lt-flame')) {
        const [w, h] = FLAME_PX, tex = this.textures.createCanvas('lt-flame', w, h), ctx = tex.getContext();
        ctx.setTransform(w / (FLAME_LEN + FLAME_PAD), 0, 0, h / (2 + 2 * FLAME_PAD), w * FLAME_LEN / (FLAME_LEN + FLAME_PAD), h / 2);
        paintFlame(ctx, view.look.ship);
        tex.refresh();
      }
      this.flameImgs = [0, 1].map(() => ({bloom: this.add.image(0, 0, 'lt-glow').setBlendMode(ADD).setVisible(false),
        flame: this.add.image(0, 0, 'lt-flame').setOrigin(FLAME_LEN / (FLAME_LEN + FLAME_PAD), 0.5).setBlendMode(ADD).setVisible(false)}));
      this.armourUnder = this.add.graphics();   // a broken pair's shards, under the ship (README 4.17)
      this.shipUnder = this.add.graphics();
      this.hullImg = this.add.image(0, 0, '__DEFAULT').setVisible(false);
      this.navHalos = [0, 1].map(() => this.add.image(0, 0, 'lt-glow').setBlendMode(ADD).setVisible(false));
      this.shipG = this.add.graphics();
      this.turretImg = this.add.image(0, 0, '__DEFAULT').setVisible(false);
      this.shipTop = this.add.graphics();
      // armour (README 4.17), over the ship: the lock-on's sliding plates, the hurt grace's hex shimmer and its sweeping band
      // (added), then the streaks and the lock-on's brackets, and the flashes (all added)
      this.lockImgs = [0, 1].map(() => this.add.image(0, 0, '__DEFAULT').setVisible(false));
      this.shimmerImg = this.add.image(0, 0, '__DEFAULT').setBlendMode(ADD).setVisible(false);
      this.bandImg = this.add.image(0, 0, '__DEFAULT').setBlendMode(ADD).setVisible(false);
      this.armourTop = this.add.graphics().setBlendMode(ADD);
      this.armourGlows = Array.from({length: ARMOUR_GLOWS}, () => this.add.image(0, 0, 'lt-glow').setBlendMode(ADD).setVisible(false));
      this.armour = tracker(view.look.armour);   // the most armour the run has had, and a lock-on under way
      this.bits = [];                            // the pieces flying: shards, streaks, flashes (world units)
      this.bitsT = null; this.sparkAt = null;    // the play time the pieces last aged, and when the next sparks spit
      this.was = null;                           // the ship's last place and play time, for its velocity
      this.shipKeys = new Set();   // the ship's painted textures (hull and turret base), dropped when the field's size changes
      this.helm = {h: -Math.PI / 2, aim: -Math.PI / 2, flame: 0};   // nose up at the start of a run
      this.marks = new Map();   // each enemy's looks by its id: {born, x, y, hd, aim, at, crack, seen, showAt (a splitter's piece)}
      this.frame = 0;
      this.shake = 0; this.shakes = view.shakes;
      this.refit = () => view.fit(this.cameras.main);
      this.refit();
      this.scale.on('resize', this.refit);
      this.events.once('shutdown', () => {
        this.scale.off('resize', this.refit);
        for (const k of this.nebulaKeys) this.textures.remove(k);
        for (const k of this.baked.keys()) this.textures.remove(k);
        for (const k of this.shipKeys) this.textures.remove(k);
        for (const k of this.enemyKeys) this.textures.remove(k);
      });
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

      g.clear(); this.skyG.clear(); this.shipUnder.clear(); this.armourUnder.clear(); this.armourTop.clear(); this.shipG.clear(); this.shipTop.clear(); this.deathG.clear();
      this.enemyTop.clear(); this.shotG.clear();
      for (const p of this.enemyPools()) p.used = 0;
      this.glowsUsed = 0;
      const fight = s.mode === 'fight', dt = view.stopped() ? 0 : delta / 1000 * this.time.timeScale;   // nothing turns in a hit-stop
      if (!(s.stasis && fight) && !view.reducedMotion) this.drift += dt;
      this.sky(this.skyG, s, fight);
      for (let i = this.glowsUsed; i < GLOW_POOL; i++) this.glows[i].setVisible(false);
      if (s.stasis && fight) {
        g.fillStyle(C.stasis, 0.22);
        g.fillRect(0, 0, s.w, s.h);
        g.lineStyle(1, C.stasisLine, 0.18);
        for (let x = ((t * 8) % 30) - 30; x < s.w; x += 30) g.lineBetween(x, 0, x, s.h);
      }
      this.strikes(g, s, t);
      for (const b of s.enemyShots) {
        g.fillStyle(C.warn, 0.25); g.fillCircle(b.x, b.y, 7);
        g.fillStyle(C.warn, 1); g.fillCircle(b.x, b.y, 3.5);
      }
      this.frame++;
      const EK = view.look.enemy, step = colourStep(s.years, EK), look = {mk: markOf(s.years, EK), step, P: palette(s.years, EK, step)};
      this.enemyTextures(step);
      this.died(s, view.kills.splice(0), look);   // before the marks of the enemies gone this frame are dropped
      for (const e of s.enemies) this.enemy(g, s, e, t, look);
      for (const [id, m] of this.marks) if (m.seen !== this.frame) this.marks.delete(id);
      // the shots (README 4.12): coloured by the shot upgrades taken, shaped by damage and pierce, each with a soft glow
      const SK = view.look.shot, shot = shotLook(s.upgrades, SK);
      for (const b of s.shots) drawShot(this.shotG, b.x, b.y, b.vx, b.vy, shot, SK);
      this.deathGlowsUsed = 0;
      this.deaths = this.deaths.filter(d => drawDeath(this.deathOut, d, t, view.reducedMotion, view.look.death, EK));
      for (let i = this.deathGlowsUsed; i < DEATH_POOL; i++) this.deathGlows[i].setVisible(false);
      for (const p of this.enemyPools()) for (let i = p.used; i < p.imgs.length; i++) p.imgs[i].setVisible(false);
      const p = s.player;
      if (s.swungAt != null) {
        const f = 1 - (t - s.swungAt) / view.look.swingShow;
        if (f > 0) { this.shotG.lineStyle(3 + 4 * f, C.player, f); this.shotG.strokeCircle(p.x, p.y, S.reach(s)); }
      }
      // the player's ship, shown in a fight and while travelling; while the armour recovers from a hit a hex shimmer shows over
      // it in place of the old blink, and its glow stays (README 4.17)
      this.steer(s, dt);
      const shown = fight || s.mode === 'travel', K = view.look.ship;
      this.shipGlow.setVisible(shown);
      if (shown) this.shipGlow.setPosition(p.x, p.y).setDisplaySize(K.glow.r * 2, K.glow.r * 2).setTint(glowOf(view.ship)).setAlpha(K.glow.a);
      const arm = this.armour(s, view.reducedMotion);
      this.ship(shown, {...this.helm, x: p.x, y: p.y, up: s.upgrades, t, still: view.reducedMotion, dead: s.stasis && fight, arm}, K);
      this.armourLooks(s, shown, arm);
      // the muzzle flash (README 4.12) at each barrel tip, over the ship; never in a stasis tour (no shots) nor with reduced
      // motion (the glue counts no shots then)
      const flash = view.firedAt == null ? 0 : 1 - (t - view.firedAt) / SK.flash.seconds;
      if (shown && fight && flash > 0 && flash <= 1) for (const b of barrelTips(view.ship, {...this.helm, x: p.x, y: p.y, up: s.upgrades}, K))
        drawFlash(this.shipTop, b.x, b.y, b.a, flash, shot, SK);
    }

    /* The run's ship (README 4.10 round 2) in state st ({x, y, h, aim, flame, up, t, still, dead}), or none when not shown:
       its painted hull and turret base as images turned with the ship, its flames, and the rest on its Graphics. */
    ship(shown, st, K) {
      const key = view.ship, imgs = [this.hullImg, this.turretImg, ...this.navHalos, ...this.flameImgs.flatMap(f => [f.bloom, f.flame]),
        ...this.lockImgs];
      for (const img of imgs) img.setVisible(false);
      if (!shown) return;
      const fl = flames(key, st, K), F = K.shade.flame;
      fl.slice(0, 2).forEach(({x, y, L, w}, i) => {
        const {bloom, flame} = this.flameImgs[i], r = w * F.bloom;
        bloom.setPosition(x, y).setDisplaySize(r * 2, r * 2).setTint(SKY.light).setAlpha(F.bloomA).setVisible(true);
        flame.setPosition(x, y).setRotation(st.h).setDisplaySize(L * (FLAME_LEN + FLAME_PAD), w * (2 + 2 * FLAME_PAD)).setVisible(true);
      });
      drawNozzles(this.shipUnder, key, st, K);
      const tex = (img, k) => (img.texture.key === k ? img : img.setTexture(k));
      const A = view.look.armour, lock = st.arm.lock, spots = plates(Math.max(0, view.get().player.armour), st.arm.most);
      if (lock && lock.at != null) spots[lock.slot] = 'mount';   // the new pair slides in over its mount (armourLooks())
      tex(this.hullImg, this.shipTexture(`hull-${hullName(key, st.up, spots, K)}`, HULL_REACH,
        (ctx, pxu) => paintHull(ctx, key, st.up, spots, K, A, pxu)))
        .setPosition(st.x, st.y).setRotation(st.h).setDisplaySize(HULL_REACH * 2, HULL_REACH * 2).setVisible(true);
      let halos = 0;
      drawGuns(this.shipG, key, st, K, (x, y, r, c, a) => {
        if (a > 0 && halos < this.navHalos.length) this.navHalos[halos++].setPosition(x, y).setDisplaySize(r * 2, r * 2).setTint(c).setAlpha(a).setVisible(true);
      });
      const at = turretAt(key, st.x, st.y, st.h);
      tex(this.turretImg, this.shipTexture(`turret-${turretName(key, st.up, st.dead, K)}`, TURRET_REACH,
        (ctx, pxu) => paintTurret(ctx, key, st.up, st.dead, K, pxu)))
        .setPosition(at.x, at.y).setRotation(st.h).setDisplaySize(TURRET_REACH * 2, TURRET_REACH * 2).setVisible(true);
      drawGunLights(this.shipTop, key, st, K);
    }

    /* Armour on the ship (README 4.17, style A), each frame after the ship: the pair a hit breaks off flies off in pieces, the
       sparks at 1 armour, the hex shimmer in the hurt grace and the lock-on of a new pair. Everything runs on play time (s.t),
       so it freezes on pause and in a hit-stop; with reduced motion nothing flies, and the shimmer is still. */
    armourLooks(s, shown, arm) {
      const A = view.look.armour, K = view.look.ship, key = view.ship, p = s.player, h = this.helm.h, still = view.reducedMotion;
      const dt = this.bitsT == null ? 0 : Math.max(0, s.t - this.bitsT), was = this.was;
      const v = was && s.t > was.t ? {x: (p.x - was.x) / (s.t - was.t), y: (p.y - was.y) / (s.t - was.t)} : {x: 0, y: 0};
      if (!was || s.t > was.t) this.was = {x: p.x, y: p.y, t: s.t};
      this.bitsT = s.t;
      // spot i on flank k in the world, with the flank's outward direction
      const place = (i, k) => {
        const [sx, sy] = plateSpot(key, i, k), q = pen(null, p.x, p.y, h).P(sx, sy);
        return {x: q.x, y: q.y, nx: -Math.sin(h) * k, ny: Math.cos(h) * k};
      };
      // idea 31: each hit breaks off the rearmost pair, the run's last hit included
      for (const e of view.hurts.splice(0)) if (!still) this.bits.push(...breakOff([1, -1].map(k => place(broken(e), k)), v, A, this.rnd));
      // idea 33: at 1 armour, sparks now and then from a random bare mount on a random flank (the front spot if there is none)
      if (!still && shown && sparking(s)) {
        if (this.sparkAt == null) this.sparkAt = s.t + this.span(A.sparks.every);
        if (s.t >= this.sparkAt) {
          const from = arm.most > 1 ? 1 + Math.floor(this.rnd() * (arm.most - 1)) : 0;
          this.bits.push(...sparks(place(from, this.rnd() < 0.5 ? 1 : -1), v, A, this.rnd));
          this.sparkAt = s.t + this.span(A.sparks.every);
        }
      } else this.sparkAt = null;
      this.bits = age(this.bits, dt, A);
      let glows = 0;
      const glow = (x, y, r, c, a) => {
        if (a > 0 && glows < ARMOUR_GLOWS) this.armourGlows[glows++].setPosition(x, y).setDisplaySize(r * 2, r * 2).setTint(c).setAlpha(Math.min(1, a)).setVisible(true);
      };
      drawBits(this.armourUnder, this.armourTop, glow, this.bits, A);
      // idea 32: the hex shimmer while the armour recovers, turned with the ship
      const grace = shown && p.hurtT > 0 ? p.hurtT / T.hurtGrace : 0;
      this.shimmerImg.setVisible(false); this.bandImg.setVisible(false);
      if (grace > 0) {
        const sh = shimmer(grace, s.t, still, A), E = A.shimmer.r + 1, keys = this.shimmerTextures(E, A);
        this.shimmerImg.setTexture(keys.lattice).setPosition(p.x, p.y).setRotation(h).setDisplaySize(E * 2, E * 2).setAlpha(sh.a).setVisible(true);
        if (sh.band != null) this.bandImg.setTexture(keys.band, sh.band).setPosition(p.x, p.y).setRotation(h).setDisplaySize(E * 2, E * 2).setVisible(true);
      }
      // idea 34: the new pair slides in from outside the flank, then clamps with a white flash and two bracket marks
      const lock = arm.lock;
      if (shown && lock && lock.at != null) {
        const {off, flash} = lockLook((s.t - lock.at) / A.lockSeconds, A), L = A.lock, [pw, ph] = A.plate, d = pen(this.armourTop, p.x, p.y, h);
        const plate = this.shipTexture(`plate-${key}`, PLATE_REACH, (ctx, pxu) => paintPlate(ctx, key, 0, 0, K, A, pxu));
        [1, -1].forEach((k, j) => {
          const [sx, sy] = plateSpot(key, lock.slot, k), q = d.P(sx, sy + k * off);
          this.lockImgs[j].setTexture(plate).setPosition(q.x, q.y).setRotation(h).setDisplaySize(PLATE_REACH * 2, PLATE_REACH * 2).setVisible(true);
          if (flash <= 0) return;
          const c = d.P(sx, sy);
          glow(c.x, c.y, L.flashR, ARMOUR.white, 0.95 * flash);
          for (const e of [-1, 1]) {
            const [a, b] = L.bracketGap.map(gap => sx + e * (pw / 2 + gap));
            d.path([[b, sy - ph], [a, sy - ph], [a, sy + ph], [b, sy + ph]], ARMOUR.white, L.bracket, flash);
          }
        });
      }
      for (let i = glows; i < ARMOUR_GLOWS; i++) this.armourGlows[i].setVisible(false);
    }

    /* A number between lo and hi from the scenes' looks generator. */
    span([lo, hi]) { return lo + (hi - lo) * this.rnd(); }

    /* The shimmer's textures (README 4.17), painted once at the camera's pixels per unit and dropped with the ship's when the
       field's size changes: the lattice with its ring, and a sheet of the band's painted positions (frame i each). E: their half
       size (ship units). */
    shimmerTextures(E, A) {
      const lattice = this.shipTexture('shimmer', E, ctx => paintShimmer(ctx, A, null));
      const px = this.cameras.main.zoom, band = `lt-ship-band@${px.toFixed(3)}`, F = A.shimmer.band.frames;
      if (!this.textures.exists(band)) {
        const n = Math.max(1, Math.ceil(2 * E * px)), tex = this.textures.createCanvas(band, n * F, n), ctx = tex.getContext();
        for (let i = 0; i < F; i++) {
          ctx.setTransform(n / (2 * E), 0, 0, n / (2 * E), n * i + n / 2, n / 2);
          paintShimmer(ctx, A, bandX(i, A));
          tex.add(i, 0, n * i, 0, n, n);
        }
        tex.refresh();
        this.shipKeys.add(band);
      }
      return {lattice, band};
    }

    /* A texture of the ship, named name: painted once by paint into a square canvas reaching E from its centre (ship units,
       at the camera's pixels per world unit), and kept while the field keeps its size. paint gets the context, with (0, 0)
       at the centre, and its pixels per unit. Returns the texture's key. */
    shipTexture(name, E, paint) {
      const px = this.cameras.main.zoom, size = px.toFixed(3), key = `lt-ship-${name}@${size}`;
      if (this.textures.exists(key)) return key;
      for (const k of this.shipKeys) if (!k.endsWith(`@${size}`)) { this.textures.remove(k); this.shipKeys.delete(k); }
      const n = Math.max(1, Math.ceil(2 * E * px)), tex = this.textures.createCanvas(key, n, n), ctx = tex.getContext();
      ctx.setTransform(n / (2 * E), 0, 0, n / (2 * E), n / 2, n / 2);
      paint(ctx, n / (2 * E));
      tex.refresh();
      this.shipKeys.add(key);
      return key;
    }

    /* The ship's heading, turret and flame, worked out from frame to frame (dt in game seconds). In a fight the nose turns the
       way the ship moves and keeps its heading when it stops; the turret turns to the rifle's target, or in a stasis tour
       points along the nose (the dead gun). In travel the ship turns tail to the new star, braking, its turret along the nose,
       and its flame dies down as it slows. */
    steer(s, dt) {
      const H = this.helm, K = view.look.ship, p = s.player;
      if (s.mode === 'travel') {
        const head = this.heading(s), r = K.travelTurn * dt;
        H.h = turn(H.h, Math.atan2(p.y - head.y, p.x - head.x), r);
        H.aim = turn(H.aim, H.h, r);
        H.flame = 1 - this.travel(s).ease;
        return;
      }
      if (s.mode !== 'fight') return;
      const m = view.move();
      if (m.amount > 0) H.h = turn(H.h, Math.atan2(m.y, m.x), K.turn * dt);
      if (s.stasis) H.aim = H.h;
      else {
        const e = S.target(s);
        if (e) H.aim = turn(H.aim, Math.atan2(e.y - p.y, e.x - p.x), K.turretTurn * dt);
      }
      H.flame += (m.amount - H.flame) * Math.min(1, dt * K.flameEase);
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
       stays; travel brings the next one in. Round 2: colourful, then a dark veil over the whole sky keeps it behind gameplay. */
    sky(g, s, fight) {
      const L = view.look, K = L.sky, still = view.reducedMotion, frozen = s.stasis && fight, t = s.t;
      const travelling = s.mode === 'travel', {f, ease} = this.travel(s);
      // the years each shown system was fought at: on the card and the choice the jump has already added its years, and in
      // travel the last tour's system goes, so the finished tour's sky does not age on the card
      const before = s.jump ? s.years - s.jump.years : s.years, shownYears = s.mode === 'card' || s.mode === 'pick' ? before : s.years;
      const edges = [];   // planet and base edges, drawn last
      // parallax: each depth shifts against the player's place, a few world units at most
      const px = frozen || still ? 0 : -(s.player.x - s.w / 2) / (s.w / 2), py = frozen || still ? 0 : -(s.player.y - s.h / 2) / (s.h / 2);
      const off = d => ({x: px * L.parallax[d], y: py * L.parallax[d]});
      const tint = c => frozen ? mix(c, SKY.drained, 0.75) : c;
      const depth = {mid: off('mid'), near: off('near')};
      for (const img of this.nebulaImgs) img.setVisible(false);
      for (const pool of [this.bodies, this.edges]) { for (const img of pool.imgs) img.setVisible(false); pool.used = 0; }
      this.texAt = {tour: s.tour, size: `${Math.round(s.w)}x${Math.round(s.h)}@${this.cameras.main.zoom.toFixed(3)}`};
      if (travelling && s.tour > 1) {   // the last tour's system goes as the new one comes
        const a = still ? 1 - f : 1 - f / L.travelFadeOut;
        const last = this.system(s.tour - 1);
        if (a > 0) {
          this.nebulae(this.nebulaImgs[0], s, s.tour - 1, a, frozen, depth.mid);
          this.drawSystem(g, s, last, {tour: s.tour - 1, a, starA: a, grow: 1, hole: 1, years: before, tint, frozen, depth});
          if (last.edge) edges.push([last.edge, a, s.tour - 1]);
        }
      }
      const a = travelling ? (still ? f : ease) : 1;
      // the collapsar grows over the tour (frozen at its start in a stasis tour); on the card and the choice the ship is there
      const hole = travelling || frozen ? 0 : fight ? clamp01(s.tourT / T.tourSeconds) : 1;
      const sys = this.system(s.tour);
      this.nebulae(this.nebulaImgs[1], s, s.tour, a, frozen, depth.mid);
      this.drawSystem(g, s, sys, {tour: s.tour, a, starA: travelling && !still ? 1 : a, grow: travelling && !still ? 0.04 + 0.96 * ease : 1,
        hole, years: shownYears, tint, frozen, depth});
      if (sys.edge) edges.push([sys.edge, a, s.tour]);
      // the next tour's system, painted unseen while the upgrade choice shows (the field is still then), so travel starts
      // without a slow frame; a stasis tour's drained sky is painted as its fight starts, where the whole sky changes anyway
      if (s.mode === 'pick') {
        const next = this.system(s.tour + 1);
        this.drawSystem(g, s, next, {tour: s.tour + 1, a: 0, starA: 0, grow: 1, hole: 0, years: s.years, tint: c => c, frozen: false, depth});
        if (next.edge && next.edge.kind === 'planet') this.planetEdge(g, s, next.edge, 0, c => c, depth.near, false, s.tour + 1);
      }
      if (fight && !s.stasis && !still) this.distantWar(g, s, off('far'));
      // the stars: twinkling (not in a stasis tour); while travelling they stream out from the heading, slow and stop, and
      // their blue shift fades
      const head = this.heading(s), stream = travelling && !still ? L.travelStream * (1 - ease) : 0;
      const color = tint(travelling ? mix(SKY.blueShift, C.star, ease) : C.star);
      for (const st of this.stars) {
        const o = off(st.s > L.nearStar ? 'near' : 'far');
        const x0 = st.x * s.w + o.x, y0 = st.y * s.h + o.y;
        const x = x0 + (head.x - x0) * stream, y = y0 + (head.y - y0) * stream;
        const alpha = frozen ? 0.6 : 0.4 + 0.35 * Math.sin(t * 1.3 + st.p);
        if (stream > 0) {   // a short streak back towards the heading, as long as the ship is fast
          g.lineStyle(st.s, color, alpha * 0.5);
          g.lineBetween(x, y, x + (head.x - x) * stream * 0.3, y + (head.y - y) * stream * 0.3);
        }
        g.fillStyle(color, alpha);
        g.fillCircle(x, y, st.s);
      }
      // the edges are the nearest thing in the sky: over the stars, under the field
      for (const [e, al, tour] of edges) (e.kind === 'base' ? this.baseEdge : this.planetEdge).call(this, g, s, e, al, tint, depth.near, frozen, tour);
      // over the veiled sky, on the field's Graphics: travel's blue shift
      const top = this.g;
      if (travelling && ease < 1) { top.fillStyle(SKY.blueShift, 0.05 * (1 - ease)); top.fillRect(0, 0, s.w, s.h); }
      // the red shift (idea 80): a red tint as the jump card shows, fading over its first seconds
      if (s.mode === 'card' && s.cardT < K.redShift.seconds) {
        top.fillStyle(SKY.redShift, K.redShift.a * (1 - s.cardT / K.redShift.seconds)); top.fillRect(0, 0, s.w, s.h);
      }
    }

    /* A soft glow of colour c from r1 in to r0, about alpha a at r0 (the gradient is a fraction 1 - r0/r1 there, so a is
       scaled up to match). Under everything the Graphics draws, so a body over its glow covers the glow's middle. */
    glow(x, y, r0, r1, c, a) {
      if (a <= 0 || r1 <= 0 || this.glowsUsed >= GLOW_POOL) return;
      this.glows[this.glowsUsed++].setPosition(x, y).setDisplaySize(r1 * 2, r1 * 2).setTint(veiled(c))
        .setAlpha(Math.min(1, a / Math.max(0.2, 1 - r0 / r1))).setVisible(true);
    }

    /* The texture of one soft body (README 4.9 round 3), named name in tour: painted once by paint into a canvas the size of
       box (world units, at the camera's pixels per unit) and kept while its tour is the last, this or the next one and the
       field keeps its size. paint gets the canvas's context in world units (box's corner at box.x, box.y). Returns the texture's key. */
    bake(name, tour, box, paint) {
      const {tour: now, size} = this.texAt, key = `lt-sky-${tour}-${name}-${size}`;
      if (this.textures.exists(key)) return key;
      for (const [k, t] of this.baked) if (Math.abs(t - now) > 1 || !k.endsWith(size)) {
        this.textures.remove(k); this.baked.delete(k);
      }
      const px = Math.min(this.cameras.main.zoom, TEX_MAX / Math.max(box.w, box.h));
      const tex = this.textures.createCanvas(key, Math.max(1, Math.ceil(box.w * px)), Math.max(1, Math.ceil(box.h * px))), ctx = tex.getContext();
      ctx.setTransform(px, 0, 0, px, -box.x * px, -box.y * px);
      paint(ctx);
      tex.refresh();
      this.baked.set(key, tour);
      return key;
    }

    /* Shows a baked texture from a pool ({imgs, used}: its images and how many are used this frame) at (x, y), w by h world
       units, with alpha a; none once the pool is used up. */
    shown(pool, key, x, y, w, h, a) {
      if (a <= 0 || pool.used >= pool.imgs.length) return;
      pool.imgs[pool.used++].setTexture(key).setPosition(x, y).setDisplaySize(w, h).setAlpha(Math.min(1, a)).setVisible(true);
    }

    /* A system's nebulae (idea 73), shown on img: soft clouds with real radial gradients, drawn once per tour, drained or
       not, and size of the play area into a canvas texture (world units, a pixel each: the clouds are soft), then moved with the mid
       depth and faded by a. Only this tour's and the last tour's textures are kept. */
    nebulae(img, s, tour, a, frozen, o) {
      const sys = this.system(tour);
      if (!sys.nebulae.length) return;
      const M = NEBULA_MARGIN, w = Math.round(s.w), h = Math.round(s.h), key = `lt-nebulae-${tour}-${frozen ? 1 : 0}-${w}x${h}`;
      if (!this.textures.exists(key)) {
        const keep = k => k.endsWith(`-${w}x${h}`) && (k.startsWith(`lt-nebulae-${s.tour}-`) || k.startsWith(`lt-nebulae-${s.tour - 1}-`));
        for (const k of this.nebulaKeys) if (!keep(k)) {
          this.textures.remove(k); this.nebulaKeys.delete(k);
        }
        const tex = this.textures.createCanvas(key, w + 2 * M, h + 2 * M), ctx = tex.getContext(), A = view.look.sky.nebulaA;
        for (const n of sys.nebulae) {
          const c = veiled(frozen ? mix(n.color, SKY.drained, 0.75) : n.color);
          for (const b of n.blobs) {
            const x = n.x * w + b.x + M, y = n.y * h + b.y + M, gr = ctx.createRadialGradient(x, y, 0, x, y, b.r);
            gr.addColorStop(0, rgba(c, A)); gr.addColorStop(1, rgba(c, 0));
            ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.fill();
          }
        }
        tex.refresh();
        this.nebulaKeys.add(key);
      }
      img.setTexture(key).setPosition(o.x - M, o.y - M).setDisplaySize(w + 2 * M, h + 2 * M).setAlpha(a).setVisible(true);
    }

    /* One system of tour (its nebulae are in nebulae()): the star, the collapsar, the planets, the big planet, the wreckage. a
       fades the whole, starA the star, grow its size (travel), hole the collapsar's growth; years (the tour's) give the sky's age;
       frozen: a stasis tour's drained sky. */
    drawSystem(g, s, sys, {tour, a, starA, grow, hole, years, tint, frozen, depth}) {
      const aged = stage(years), K = view.look.sky, SK = K.soft, o = depth.mid, drained = frozen ? 1 : 0;   // in the textures' names
      // the star: a soft corona (the shared glow) under its painting, which grows with it in travel
      const st = sys.star, sx = st.x * s.w + o.x, sy = st.y * s.h + o.y, r = Math.max(1, st.r * grow);
      const c = tint(toned(SKY.stars[st.kind], SK.tone)), E = starExtent(st.r, SK);
      this.glow(sx, sy, r * SK.star.corona[0], r * SK.star.corona[1], c, SK.star.coronaA * starA);
      const star = this.bake(`star-${drained}`, tour, centred(E), ctx => paintStar(ctx, st.r, c, veiled, SK));
      this.shown(this.bodies, star, sx, sy, 2 * E * r / st.r, 2 * E * r / st.r, starA);
      this.collapsar(s, sys.collapsar, hole, a, tint, o, tour, drained);
      const lightFrom = (x, y) => Math.atan2(st.y * s.h - y, st.x * s.w - x);   // planets are lit from the star's side
      sys.planets.forEach((p, i) =>
        this.planet(g, {...p, x: p.x * s.w + o.x, y: p.y * s.h + o.y}, lightFrom(p.x * s.w, p.y * s.h), aged, a, tint, tour, `planet${i}-${drained}`));
      if (sys.big) {   // the big planet, on the near depth
        const b = sys.big, n = depth.near;
        this.planet(g, {...b, x: b.x * s.w + n.x, y: b.y * s.h + n.y}, lightFrom(b.x * s.w, b.y * s.h), aged, a, tint, tour, `big-${drained}`);
      }
      if (aged >= 1 && a > 0) {   // drifting wreckage: metal shards with a lit edge, wrapping round the field
        for (const w of sys.wreckage) {
          const x = ((w.x * s.w + w.vx * this.drift) % s.w + s.w) % s.w + o.x, y = ((w.y * s.h + w.vy * this.drift) % s.h + s.h) % s.h + o.y;
          const ang = w.a + w.spin * this.drift, pt = (u, d) => ({x: x + Math.cos(ang + u) * w.s * d, y: y + Math.sin(ang + u) * w.s * d});
          const p0 = pt(0, 1.4), p1 = pt(2.3, 0.8), p2 = pt(3.9, 1);
          g.fillStyle(tint(SKY.wreck), 0.75 * a); g.fillTriangle(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y);
          g.lineStyle(0.6, tint(SKY.wreckEdge), 0.5 * a); g.lineBetween(p0.x, p0.y, p1.x, p1.y);
        }
      }
    }

    /* A planet lit from the star's side (light, an angle), painted once into its texture (scenes/bodies.js): smooth shading
       from day to night with limb darkening and a thin atmosphere on the lit side, a soft see-through ring with the planet's
       shadow on its far half, a shaded moon. From stage 2 it is scorched with a debris ring, and some burn: soft glowing cracks
       on the night side and a faint glow. name: the texture's, with its stasis. */
    planet(g, p, light, aged, a, tint, tour, name) {
      const K = view.look.sky, SK = K.soft, {x, y, r} = p, scorched = aged >= 2, burning = scorched && p.burn < K.burn;
      const base = toned(p.color, SK.tone), c = tint(scorched ? mix(base, SKY.scorched, 0.55) : base);
      if (burning) this.glow(x, y, r * 0.8, r * 1.4, tint(SKY.fire), SK.burn.glowA * a);
      const E = planetExtent(p, SK), col = {c, moon: mix(c, SKY.light, 0.2), limb: tint(SKY.limb), fire: burning ? tint(SKY.fire) : null};
      const key = this.bake(`${name}-${scorched ? 2 : 0}`, tour, centred(E), ctx => paintPlanet(ctx, p, light, col, veiled, SK));
      this.shown(this.bodies, key, x, y, 2 * E, 2 * E, a);
      if (scorched && a > 0) {   // a debris ring: a broken ring of specks around the scorched planet
        const D = K.debris;
        g.fillStyle(tint(SKY.wreck), 0.6 * a);
        for (let i = 0; i < D.specks; i++) {
          if ((i * 7) % 5 === 0) continue;   // gaps, the same each frame
          const u = i / D.specks * Math.PI * 2;
          g.fillCircle(x + Math.cos(u) * r * D.wide, y + Math.sin(u) * r * D.high, D.speck);
        }
      }
    }

    /* The collapsar the ship heads for (idea 72), f of the way through its growth: a dark hole in a smooth glowing band of
       matter, brightest at its inner edge, with one soft line of light round the hole, and a glow. Painted once at its full
       size (scenes/bodies.js) and shown smaller as it grows. */
    collapsar(s, cs, f, a, tint, o, tour, drained) {
      const K = view.look.sky, R = K.collapsar.r, r = R[0] + (R[1] - R[0]) * f, x = cs.x * s.w + o.x, y = cs.y * s.h + o.y;
      const ring = tint(SKY.collapsar), hot = tint(SKY.collapsarHot), E = collapsarExtent(R[1], K.soft);
      this.glow(x, y, r, r * 3, hot, 0.35 * a);
      const key = this.bake(`collapsar-${drained}`, tour, centred(E), ctx => paintCollapsar(ctx, R[1], ring, hot, veiled, K.soft));
      this.shown(this.bodies, key, x, y, 2 * E * r / R[1], 2 * E * r / R[1], a);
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
        if (e.kind === 'flash') { const fr = W.flashR * (0.4 + 0.6 * (1 - p)); this.glow(x, y, 0, fr * 2, c, 0.9 * (1 - p)); }
        else {
          const ux = Math.cos(e.a), uy = Math.sin(e.a), d = W.tracerLen * p;
          g.lineStyle(1.5, c, 0.8);
          for (const j of [0, 10]) g.lineBetween(x + ux * (d - j), y + uy * (d - j) + j * 0.3, x + ux * (d - j + W.tracerSeg), y + uy * (d - j + W.tracerSeg) + j * 0.3);
        }
      }
    }

    /* A planet's edge along one side (idea 77): part of a big circle that reaches in by depth, in soft blended cloud bands, lit
       towards its rim, with a soft glow of air. Painted once into a texture of the strip it covers (scenes/bodies.js), moved
       with the near depth. */
    planetEdge(g, s, e, a, tint, o, frozen, tour) {
      const SK = view.look.sky.soft, short = Math.min(s.w, s.h), R = e.R * short, d = e.depth * short, M = EDGE_ROOM;
      const x = e.side === 0 ? d - R : e.side === 1 ? s.w - d + R : s.w / 2, y = e.side === 2 ? d - R : e.side === 3 ? s.h - d + R : s.h / 2;
      const reach = d + SK.edge.air[1] + 1;   // how far into the field it shows, its air included
      const box = [{x: -M, y: -M, w: M + reach, h: s.h + 2 * M}, {x: s.w - reach, y: -M, w: reach + M, h: s.h + 2 * M},
        {x: -M, y: -M, w: s.w + 2 * M, h: M + reach}, {x: -M, y: s.h - reach, w: s.w + 2 * M, h: reach + M}][e.side];
      const c = tint(toned(e.color, SK.tone)), air = tint(SKY.limb);
      const key = this.bake(`edge-${frozen ? 1 : 0}`, tour, box, ctx => paintEdge(ctx, x, y, R, d, M, c, air, veiled, SK));
      this.shown(this.edges, key, box.x + o.x, box.y + o.y, box.w, box.h, a);
    }

    /* A base's edge along one side (idea 77): a steel band with panels, masts and slow pale blue and white lights (never
       amber); they hold still in a stasis tour and with reduced motion. */
    baseEdge(g, s, e, a, tint, o, frozen) {
      const short = Math.min(s.w, s.h), d = e.depth * short, L = e.side < 2 ? s.h : s.w;
      // (u along the side, v in from it) to the field
      const at = (u, v) => e.side === 2 ? {x: u + o.x, y: v + o.y} : e.side === 3 ? {x: s.w - u + o.x, y: s.h - v + o.y}
        : e.side === 1 ? {x: s.w - v + o.x, y: u + o.y} : {x: v + o.x, y: s.h - u + o.y};
      const rect = (u, v, w, h) => [at(u, v), at(u + w, v), at(u + w, v + h), at(u, v + h)];
      const steel = tint(SKY.steel);
      g.fillStyle(tint(SKY.base), 0.97 * a); g.fillPoints(rect(-30, -30, L + 60, d + 30), true);
      g.fillStyle(steel, 0.95 * a);
      for (let u = 0; u < L; u += 34) g.fillPoints(rect(u + 2, d * 0.25, 30, d * 0.55), true);
      const r0 = at(-30, d), r1 = at(L + 30, d);
      g.lineStyle(1.5, tint(SKY.baseLine), 0.6 * a); g.lineBetween(r0.x, r0.y, r1.x, r1.y);
      const t = s.t, still = frozen || view.reducedMotion;
      e.lights.forEach((l, i) => {
        const u = (i + 0.5) / e.lights.length * L, h = d * (0.3 + l * 0.6), m0 = at(u, d), m1 = at(u, d + h);
        g.lineStyle(2, steel, 0.95 * a); g.lineBetween(m0.x, m0.y, m1.x, m1.y);
        const on = still ? 0.8 : 0.5 + 0.5 * Math.sin(t * (1 + l) * 2 + i);
        g.fillStyle(tint(SKY.baseLights[l < 0.5 ? 0 : 1]), on * a); g.fillCircle(m1.x, m1.y, 2);
      });
    }

    /* The strikes (README 4.8, soft billows, style C): every part a soft round glow from the strikes' pool, never a flat shape
       or a full ring. While warning, a glow over the circle that pulses faster and brighter as it nears going live, and four
       short arcs at the diagonals so its edge still reads. Live, a white flash, a faint heat glow, and fire puffs going off one
       after another, each cooling from white-hot to the strike's colour and on to smoke, the fire additive, over a dark smoke
       glow that swells and rises; the last puffs fade a little after the strike stops being live (looks only: it hurts for its
       live second). With reduced motion: the warning still at full strength, and a still billow while live. Each strike's
       colour and seed come from its place when it first shows (looks only, never the rules' streams). Drawn in two passes, the
       normal glows then the additive ones, so the blending changes twice a frame however many strikes there are. */
    strikes(g, s, t) {
      const K = T.strike, R = K.r, B = view.look.blast, still = view.reducedMotion, M = this.strikeMarks;
      // the rules clear the strikes at a tour's end (no smoke over the jump card), and a new run starts its ticks again
      if (s.mode !== 'fight' || s.tick < this.strikeTick) M.clear();
      this.strikeTick = s.tick;
      let born = null, inVolley = 0;
      for (const k of s.strikes) {
        // the rules clone their state every tick, so a strike is known by the tick it showed on and its place in its volley
        const at = s.tick - k.ticks;
        inVolley = at === born ? inVolley + 1 : 0; born = at;
        const key = at + ':' + inVolley;
        let m = M.get(key);
        if (!m) {
          const h = (Math.imul(Math.round(k.x * 16) ^ 0x9e37, 0x85ebca6b) ^ Math.imul(Math.round(k.y * 16), 0xc2b2ae35)) >>> 0;
          m = {col: C.blasts[h % C.blasts.length], seed: (h >>> 8) % 1000};
          M.set(key, m);
        }
        m.x = k.x; m.y = k.y; m.age = S.strikeAge(k); m.at = t;
      }
      const NORMAL = Phaser.BlendModes.NORMAL, ADD = Phaser.BlendModes.ADD;
      const heat = (c, u) => u < B.hot ? mix(C.blastHot, c, u / B.hot)   // a puff cooling: white-hot, its colour, then embers
        : mix(c, mix(c, C.space, B.ember), (u - B.hot) / (1 - B.hot));
      const lo = this.strikeLo, hi = this.strikeHi;
      this.strikeLo = 0; this.strikeHi = STRIKE_POOL;
      for (const pass of [ADD, NORMAL]) {   // the fire first, so a full pool drops smoke before fire
        for (const [k, m] of M) {
          const age = m.age + (t - m.at), live = age - K.warn, f = live / K.live;
          if (live < 0) {   // the warning
            if (pass === ADD) continue;
            const p = still ? 1 : age / K.warn, pulse = still ? 1 : 1 - B.warn.depth + B.warn.depth * Math.sin(age * B.warn.pulse * (1 + p));
            this.soft(m.x, m.y, R * B.warn.r, m.col, lerp(B.warn.a, p) * pulse, NORMAL);
            g.lineStyle(B.warn.arcW, m.col, lerp(B.warn.arcA, p));
            for (let i = 0; i < 4; i++) {
              const a = (i + 0.5) * Math.PI / 2;
              for (let step = 0; step < ARC_STEPS; step++) {   // a few straight steps: cheaper to stroke than a path
                const a0 = a + B.warn.arc * (step / ARC_STEPS - 0.5), a1 = a0 + B.warn.arc / ARC_STEPS;
                g.lineBetween(m.x + Math.cos(a0) * R, m.y + Math.sin(a0) * R, m.x + Math.cos(a1) * R, m.y + Math.sin(a1) * R);
              }
              g.fillStyle(m.col, lerp(B.warn.arcA, p));   // round ends
              for (const e of [-0.5, 0.5]) g.fillCircle(m.x + Math.cos(a + B.warn.arc * e) * R, m.y + Math.sin(a + B.warn.arc * e) * R, B.warn.arcW / 2);
            }
            continue;
          }
          if (still) {   // a still billow while live
            if (f > 1) { M.delete(k); continue; }
            if (pass === NORMAL) continue;
            const V = B.still;
            for (let i = 0; i < V.puffs; i++) {
              const a = i * 2 * Math.PI / V.puffs + m.seed;
              this.soft(m.x + Math.cos(a) * R * V.out, m.y + Math.sin(a) * R * V.out, R * V.r, m.col, V.a, ADD);
            }
            this.soft(m.x, m.y, R * V.heart, C.blastHot, V.heartA, ADD);
            continue;
          }
          let going = f < 1;
          for (let i = 0; i < B.puffs; i++) {
            const h = rand(i, m.seed), u = (live - i * B.gap) / lerp(B.life, h);
            if (u < 1) going = true;
            if (u <= 0 || u >= 1) continue;
            const a = h * 2 * Math.PI + i, d = i === 0 ? 0 : R * lerp(B.out, rand(i + 5, m.seed));
            const r = R * lerp(B.size, h) * easeOut(clamp01(u / B.grow)) * (1 + B.swell * u);
            const x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d - B.smoke.rise * u * u;   // the smoke rises
            if (pass === NORMAL) this.soft(x, y, r * B.smoke.r, mix(m.col, C.space, B.smoke.dark), B.smoke.a * Math.sin(Math.PI * u), NORMAL);
            else this.soft(x, y, r, heat(m.col, u), B.fireA * Math.pow(1 - u, B.fade), ADD);
          }
          if (!going) { M.delete(k); continue; }
          if (pass === NORMAL) continue;
          if (f < 1) this.soft(m.x, m.y, R * B.heat.r, m.col, B.heat.a * (1 - f), ADD);
          if (live < B.flash.seconds) this.soft(m.x, m.y, R * B.flash.r, C.blastHot, B.flash.a * (1 - live / B.flash.seconds), ADD);
        }
      }
      // hide what showed last frame and not now (the two ends can cross from frame to frame)
      for (let i = this.strikeLo; i < Math.min(lo, this.strikeHi); i++) this.strikeGlows[i].setVisible(false);
      for (let i = Math.max(hi, this.strikeLo); i < this.strikeHi; i++) this.strikeGlows[i].setVisible(false);
    }

    /* One soft glow of radius r for the strikes, colour c, alpha a, blending as blend; none once the pool is used up. The
       additive ones fill the pool from the top, the others from the bottom, so the fire draws over the smoke. */
    soft(x, y, r, c, a, blend) {
      if (a <= 0 || r <= 0 || this.strikeLo >= this.strikeHi) return;
      this.strikeGlows[blend === Phaser.BlendModes.ADD ? --this.strikeHi : this.strikeLo++].setPosition(x, y).setDisplaySize(r * 2, r * 2).setTint(c).setAlpha(Math.min(1, a))
        .setBlendMode(blend).setVisible(true);
    }

    /* One enemy (README 4.11): the run's family at the years' stage and colour (look). Its marks, kept by its id: when and where it
       came in (the warp-in grows its drawing and shows a ripple there; a splitter's piece comes from a kill and shows at once),
       a ranged one's hull heading (the way it came in) and barrel angle (turned to the player at C.enemy.barrelTurn), and when
       its shield cracked. The rules do not wait for the warp-in: the enemy can be shot from its first frame. */
    enemy(g, s, e, t, {mk, step, P}) {
      const K = view.look.enemy, still = view.reducedMotion, a = Math.atan2(s.player.y - e.y, s.player.x - e.x);
      let m = this.marks.get(e.id);
      if (!m) { m = {born: e.kind === 'piece' ? -Infinity : t, x: e.x, y: e.y, hd: a, aim: a, at: t, crack: null}; this.marks.set(e.id, m); }
      m.seen = this.frame;
      if (e.kind === 'shielded' && e.hp < e.maxHp && m.crack == null) m.crack = t;
      const age = t - m.born, k = still ? 1 : clamp01(age / K.warpIn);
      if (!still && age < K.ripple.seconds) {   // the warp ripple: two rings in its colour where it came in
        const R = K.ripple, f = age / R.seconds;
        for (const lag of [0, R.gap]) {
          const ff = f - lag;
          if (ff > 0 && ff < 1) { g.lineStyle(R.lw, P.core, 0.7 * (1 - ff)); g.strokeCircle(m.x, m.y, R.from + R.grow * ff); }
        }
      }
      let face = a, aim = 0, warn = 0;
      if (e.kind === 'ranged') {
        m.aim = turn(m.aim, a, K.barrelTurn * Math.max(0, t - m.at));
        face = m.hd; aim = m.aim - m.hd;
        if (!s.stasis && e.fireT < T.ranged.warn) {   // the warning: a red dashed sight line to the player
          warn = 1 - e.fireT / T.ranged.warn;
          this.dashed(g, e.x, e.y, s.player.x, s.player.y, C.warn, 0.15 + 0.5 * warn, K.sight);
        }
      }
      m.at = t;
      const seed = (e.id * 2.399) % 9;   // its own phase for the alive motion (the golden angle spreads them apart)
      drawEnemy(this.enemyOut, view.family, e.kind, {r: e.r, x: e.x, y: e.y, a: face, k, mk, step, P, t, seed, still, aim, warn,
        shield: e.kind === 'shielded' ? e.hp : 0, crackAge: m.crack == null ? Infinity : t - m.crack, fade: t < (m.showAt ?? -Infinity) ? 0 : 1}, K);
    }

    /* The kills since the last frame (the glue's killed events, with the play time each came at) become deaths, each from its
       enemy's marks as it died: the way it faced and a ranged one's barrel, and whether its shield had cracked; a splitter's
       death also gets where its pieces appear, whose marks are made here so they show only once its halves reach them. */
    died(s, kills, {mk, step, P}) {
      const K = view.look.death;
      for (const e of kills) {
        const m = this.marks.get(e.enemy) || {}, ranged = e.kind === 'ranged' && m.hd != null, cracked = m.crack != null;
        // a splitter's pieces: where they appear, and held back until its halves reach them (shown at once with reduced motion)
        const pieces = (e.pieces || []).map(id => s.enemies.find(q => q.id === id)).filter(Boolean);
        for (const q of pieces) this.marks.set(q.id, {born: -Infinity, x: q.x, y: q.y, hd: 0, aim: 0, at: e.t, crack: null,
          showAt: view.reducedMotion ? -Infinity : e.t + K.split.seconds * K.split.pieces});
        this.deaths.push(makeDeath({id: e.enemy, kind: e.kind, family: view.family, r: T[e.kind].r, x: e.x, y: e.y,
          a: ranged ? m.hd : Math.atan2(s.player.y - e.y, s.player.x - e.x), aim: ranged ? m.aim - m.hd : 0, mk, step, P, seed: view.seed,
          shield: e.kind === 'shielded' ? (cracked ? 1 : 2) : 0, crackAge: cracked ? e.t - m.crack : Infinity,
          to: pieces.map(q => [q.x, q.y])}, e.t, K));
      }
    }

    /* A pool of images made by make, n to start with, in the display list where it is made; grown in place (pooled()). */
    pool(n, make) {
      const imgs = Array.from({length: n}, () => make().setVisible(false));
      return {imgs, used: 0, make, end: this.add.image(0, 0, '__DEFAULT').setVisible(false)};   // end: never shown, marks its place
    }
    /* The pool's next image this frame: a new one, put just under the pool's end, once all are used. */
    pooled(p) {
      if (p.used === p.imgs.length) {
        const img = p.make();
        this.children.moveBelow(img, p.end);
        p.imgs.push(img);
      }
      return p.imgs[p.used++];
    }

    /* The pools of the enemies' and their deaths' images. */
    enemyPools() { return [this.enemySprites, this.enemyGlows, this.deathSprites, this.deathLights]; }

    /* The enemies' textures (README 4.11 round 2) are kept for the run's family, this colour step and the field's size, and
       dropped when one of them changes (a death of the last step paints its own again); the images that showed them let go
       of them first. */
    enemyTextures(step) {
      const tag = `${view.family}-${step}@${this.cameras.main.zoom.toFixed(3)}`;
      if (tag === this.enemyTag) return;
      for (const img of [...this.enemySprites.imgs, ...this.deathSprites.imgs]) img.setTexture('__DEFAULT').setVisible(false);
      for (const k of this.enemyKeys) this.textures.remove(k);
      this.enemyKeys.clear();
      this.enemyTag = tag;
    }
    /* An enemy's painted layer or part from pool p (enemies.js drawEnemy's out.sprite): the texture named name, painted by
       paint into a square reaching E from its centre (enemy units, at the camera's pixels per world unit) the first time it
       is needed, shown at (x, y) turned by a, scaled by k, at alpha al. */
    enemySprite(p, name, E, paint, x, y, a, k, al) {
      if (al <= 0 || k <= 0) return;
      const px = this.cameras.main.zoom, key = `lt-en-${name}@${px.toFixed(3)}`;
      if (!this.textures.exists(key)) {
        const n = Math.max(1, Math.ceil(2 * E * px)), tex = this.textures.createCanvas(key, n, n), ctx = tex.getContext();
        ctx.setTransform(n / (2 * E), 0, 0, n / (2 * E), n / 2, n / 2);
        paint(ctx, n / (2 * E));
        tex.refresh();
        this.enemyKeys.add(key);
      }
      const img = this.pooled(p);
      if (img.texture.key !== key) img.setTexture(key);
      img.setPosition(x, y).setRotation(a).setDisplaySize(2 * E * k, 2 * E * k).setAlpha(Math.min(1, al)).setVisible(true);
    }
    /* A soft glow of an enemy's light from pool p, added. */
    enemyGlow(p, x, y, r, c, a) {
      if (a <= 0 || r <= 0) return;
      this.pooled(p).setPosition(x, y).setDisplaySize(r * 2, r * 2).setTint(c).setAlpha(Math.min(1, a)).setVisible(true);
    }

    /* One soft glow for the deaths; none once their pool is used up. */
    deathGlow(x, y, r, c, a) {
      if (a <= 0 || r <= 0 || this.deathGlowsUsed >= DEATH_POOL) return;
      this.deathGlows[this.deathGlowsUsed++].setPosition(x, y).setDisplaySize(r * 2, r * 2).setTint(c).setAlpha(Math.min(1, a)).setVisible(true);
    }

    /* A dashed line from (x1, y1) to (x2, y2): dashes and gaps D.dash long. */
    dashed(g, x1, y1, x2, y2, c, al, D) {
      const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / (L || 1), uy = (y2 - y1) / (L || 1);
      g.lineStyle(D.lw, c, al);
      for (let u = 0; u < L; u += D.dash * 2) {
        const v = Math.min(L, u + D.dash);
        g.lineBetween(x1 + ux * u, y1 + uy * u, x1 + ux * v, y1 + uy * v);
      }
    }
  };
}
