/* Icebreaker: the picture of the run, as one Phaser scene in CSS pixels (README 11.5): the background, the grid and the HUD, drawn by the
   theme. This file knows the state (sim/) and the motion (motion.js) and tells the theme what there is to see; the theme never reads
   the rules. It draws nothing until the theme's pictures for this grid are made.
   A theme (scenes/foundry/, listed in themes.js) is {turn, shard, ice, parts, sheets, scene}: turn is its {up, turn, down} in seconds,
   shard the colour of its shard's light, not the live line's: the shard is drawn here, from the pictures `shard` and `shardShadow`
   (shard.js); ice the colour of its locked ICE, for the light of frost (frost.js); parts and sheets say how its pictures are made (studio.js), and scene(brush) returns what draws them (brush.js):
     ground(v)      the background, every frame
     rest(v)        every part at rest, only when one of them changes
     live(v, dt)    all that lights up or moves, every frame; dt stops with the run
     hud(v)         the clock, the grid's number, the icebreakers held and the warning while black ICE arms, every frame
     moment(e, v)   something happened: landed, joined, crept, broke, snapped, freed, cracked or struck (motion.js); never with reduced motion
   v is the view, worked out in viewOf below. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {LOOK} from '../tuning.js';
import {createBrush, facing, putTurned} from './brush.js';
import {putFrost} from './frost.js';
import {TAU, clamp, lerp} from './kit.js';

const FROST = 62, SHARDS = 65;   // their depth: over the tiles and the sparks, under the HUD

export function boardScene(Phaser, {key, theme, dpr, size, layout, get, motion, pictures, reducedMotion}) {
  return class BoardScene extends Phaser.Scene {
    constructor() { super(key); }

    create() {
      this.brush = createBrush(Phaser, this);
      this.look = null; this.drawn = null; this.last = motion.now;
      // the camera's zoom is the pixel ratio; drawn before every render, also while the engine has paused the scene
      const refit = () => this.cameras.main.setViewport(0, 0, this.scale.width, this.scale.height).setOrigin(0, 0).setZoom(dpr()).setScroll(0, 0), draw = () => this.draw();
      refit();
      this.scale.on('resize', refit);
      this.game.events.on('poststep', draw);
      // 'destroy', not 'shutdown': the glue removes its scene, and Phaser does not shut a removed scene down first
      this.events.once('destroy', () => { this.scale.off('resize', refit); this.game.events.off('poststep', draw); this.brush.destroy(); });
    }

    draw() {
      const set = pictures(), moments = motion.takeMoments();
      this.cameras.main.setVisible(!!set);
      if (!set) return;
      const v = viewOf(), dt = motion.now - this.last;
      this.last = motion.now;
      this.brush.use(set, v.D, v.cs);
      if (!this.look) { this.look = theme.scene(this.brush); this.frost = this.brush.layer(FROST); this.shards = this.brush.layer(SHARDS); }
      if (!reducedMotion) for (const e of moments) this.look.moment(e, v);
      this.look.ground(v);
      const now = [set.key, motion.stirred, v.x0, v.y0].join();
      if (this.drawn !== now) { this.look.rest(v); this.drawn = now; }
      this.look.live(v, dt);
      this.look.hud(v);
      drawFrost(this.frost, v);
      drawShard(this.shards, v);
    }
  };

  /* Frost: the board's own locked ICE growing over a tile from the locked one beside it, with a light at its edge that beats faster as its
     time runs out; and a flash as it locks. */
  function drawFrost(layer, {cells, tiles, X, Y, cs, now, still}) {
    layer.begin();
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), from = t.frostFrom, flash = still ? 0 : clamp(1 - (now - t.lockAt) / .35);
      if (cells[i].lock) { if (flash) layer.glow(x, y, cs * .75, theme.ice, .8 * flash ** 2); return; }
      if (!t.frost) return;
      const u = t.frost, beat = still ? .7 : .6 + .4 * Math.sin(TAU * (1.2 * u + 3.3 * u * u)), dx = (X(from) - x) / cs, dy = (Y(from) - y) / cs, edge = lerp(.5, -.3, u) * cs;
      putFrost(layer, x, y, u, dx, dy);
      layer.glow(x + dx * edge, y + dy * edge, cs * .42, theme.ice, (.3 + .4 * u) * beat);
    });
    layer.end();
  }

  /* The grid's shard, on its tile and turning with it: it breathes, shines once the line runs through it, and rises and fades as the core cracks if the
     line has won it. */
  function drawShard(layer, {shard, tiles, X, Y, cs, now, still, sinceCrack}) {
    layer.begin();
    if (shard.cell >= 0) {
      const t = tiles[shard.cell], gone = shard.won ? still ? 1 : clamp(sinceCrack / .7) : 0, a = 1 - gone, lit = t.lit, beat = still ? .5 : .5 + .5 * Math.sin(now * 2.4);
      const x = X(shard.cell), y = Y(shard.cell) - (.1 * t.lift + .7 * gone) * cs, scale = 1 + .1 * t.lift + .6 * gone;
      layer.glow(x, y, cs * (.43 + .05 * beat + .25 * lit) * scale, theme.shard, (.45 + .2 * beat + .35 * lit) * a);
      layer.put('shardShadow', x + .02 * cs, y + (.035 + .1 * t.lift + .7 * gone) * cs, {a: a * (1 - .6 * lit), rot: facing(t), scale});
      putTurned(layer, 'shard', t, x, y, scale, 0, a);
      layer.glow(x, y, cs * .3 * scale, theme.shard, (.06 + .08 * beat + .24 * lit) * a);
    }
    layer.end();
  }

  function viewOf() {
    const s = get(), T = S.tuningOf(s), {w, h} = size(), {x0, y0, cs} = layout(), {n, cells, r0, number} = s.grid, left = S.seconds(s.clock);
    const cores = motion.cores.map(({cell, lit}) => ({y: y0 + (Math.floor(cell / n) + .5) * cs, lit}));
    const step = Math.min(number, LOOK.depthGrids) - 1, deepening = number > LOOK.depthGrids || reducedMotion ? 1 : Math.min(1, motion.sinceStart / LOOK.depthSeconds);
    return {
      W: w, H: h, D: dpr(), n, x0, y0, cs, cx: w / 2,
      X: i => x0 + (i % n + .5) * cs, Y: i => y0 + (Math.floor(i / n) + .5) * cs,   // a tile's middle
      now: motion.now, still: reducedMotion,
      cells, tiles: motion.tiles, links: motion.links, light: motion.light,         // cells: the rules' tiles, for their locks
      entry: {y: y0 + (r0 + .5) * cs}, core: cores[0], cores,                       // cores: all of them, for the board that can have two
      deepening, depth: Math.max(0, step - 1 + deepening) / (LOOK.depthGrids - 1),   // this grid's step into the violet, 0 to 1, and how deep the run is by now, 0 to 1
      sinceCrack: motion.sinceCrack, sinceArmed: motion.sinceArmed, sinceStrike: motion.sinceStrike,
      armed: 1 - S.seconds(s.arming) / T.blackArm,                                  // black ICE, 0 to 1
      held: i => s.held && s.held.cell === i ? Math.min(1, S.seconds(s.held.ticks) / T.holdBreak) : 0,
      clock: {share: left / T.clockMax, low: left <= T.beatFrom, text: W.HUD.clock(Math.ceil(left))},
      number: W.HUD.grid(number), breakers: {held: s.breakers, most: T.breakersMax, filled: s.spare / (T.breakerPrice / S.TICK), pays: S.pays(s)},
      shard: {cell: cells.findIndex(c => c.shard), won: s.mode === 'card' && s.card.shard},
      arming: s.mode === 'play' && !s.end && s.arming > 0 ? {text: W.HUD.arming, ...warningAt(w, h, x0, y0, n, cs)} : null,
    };
  }
  /* The warning's place: under the case, or beside it on a phone on its side. */
  function warningAt(w, h, x0, y0, n, cs) {
    const under = y0 + (n + .5) * cs + 20;
    return under < h - 8 ? {x: w / 2, y: under} : {x: (x0 + (n + .72) * cs + w) / 2, y: h * .6};
  }
}
