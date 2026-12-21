/* Long Tour: the player's shots and the muzzle flash (README 4.12, style A from the prototype). Looks only: nothing here
   changes a rule or a hit circle. One colour ramp by the count of shot upgrades taken (fire rate, damage, pierce and spread),
   amber to white-hot; damage thickens the shot, into a plasma bolt at 3 steps; pierce lengthens it with a white tip; every
   shot has a soft glow of the same size; a short flash at each barrel tip on each shot. Sizes are first guesses in
   ../tuning.js (C.shot), colours in look.js (SHOT), checked by the author's playtests, not by tests. Phaser is never
   imported: the field passes in its Graphics, drawn on with the shared pen (pen.js). */
import {SHOT, mix} from './look.js';
import {pen} from './pen.js';

/* The upgrades that count towards the shots' colour, by the simulation's keys (tests/sim/shots.test.js checks they are
   among them); move speed and armour do not change the shots. */
export const SHOT_UPGRADES = ['fire', 'damage', 'pierce', 'spread'];

/* How the run's shots look with upgrade counts up (the simulation's keys): their colour, core colour, width, length, whether
   they are a plasma bolt, and the pierce tip's radius (0: none). The same for every shot of a frame. K: C.shot. */
export function shotLook(up, K) {
  const count = Math.min(K.rampMax, SHOT_UPGRADES.reduce((sum, k) => sum + (up[k] || 0), 0));
  const d = Math.min(K.steps, up.damage || 0), p = Math.min(K.steps, up.pierce || 0);
  const col = SHOT.ramp[Math.round(count / K.rampMax * (SHOT.ramp.length - 1))];
  return {
    count, col, core: mix(col, SHOT.white, K.core.from + K.core.by * count / K.rampMax),
    w: K.w + d * K.perDamage, len: K.len + p * K.perPierce, bolt: d >= K.bolt.at,
    tip: p ? K.tip.r + p * K.tip.perPierce : 0,
  };
}

/* One shot, its head at (x, y), flying along (vx, vy); look from shotLook(). */
export function drawShot(g, x, y, vx, vy, look, K) {
  const d = pen(g, x, y, Math.atan2(vy, vx)), len = look.len;
  d.glow(-len / 2, 0, K.glow.r, look.col, K.glow.a);   // the same size at every level, at the shot's middle
  if (look.bolt) {   // a rounded plasma bolt with a bright core
    const ry = look.w * K.bolt.h;
    d.ell(-len / 2, 0, len / 2, ry, {f: look.col});
    d.ell(-len / 2 + len * 0.1, 0, len * 0.32, ry * 0.5, {f: look.core});
  } else {
    d.line(0, 0, -len, 0, look.col, look.w);
    if (look.count) d.line(-0.5, 0, -len + 1, 0, look.core, look.w * K.core.w);   // a thinner, whiter core from the first upgrade on
  }
  if (look.tip) {   // pierce: a white tip with a small glow
    d.glow(0.5, 0, look.tip * K.tip.glow, look.core, K.tip.a);
    d.circ(0.5, 0, look.tip, {f: SHOT.white});
  }
}

/* The muzzle flash at a barrel tip (x, y) pointing along a, f from 1 (just fired) to 0, look from shotLook(): a glow, three
   short spikes and a dot. */
export function drawFlash(g, x, y, a, f, look, K) {
  const F = K.flash, d = pen(g, x, y, a, 1, f);
  d.glow(1, 0, F.r, look.col, F.a);
  for (const [dx, dy, l] of [[1, 0, F.fwd], [0.5, 0.8, F.side], [0.5, -0.8, F.side]]) d.line(0, 0, dx * l, dy * l, look.core, 1);
  d.circ(0.5, 0, F.dot, {f: look.core});
}
