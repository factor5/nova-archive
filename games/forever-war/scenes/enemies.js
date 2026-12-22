/* Long Tour: the enemies' looks (README 4.11). Looks only: nothing here changes a rule, and the hit circles stay the
   simulation's (basic 9, fast 7, shielded 10, ranged 9, splitter 11, piece 6); the drawings stay close to them. The four
   design families come from the throwaway prototype on the branch prototype/long-tour-enemies. A run meets one family:
   familyFor picks it from the run's seed through the looks generator (its own salt), so the same seed always meets the same
   family, and the whole run keeps it.

   Enemy units are world units, nose along +x (towards the player). Each family draws the five types and the splitter's piece
   at three stages (Mk I, II, III, by the run's total years). The colours drift with the years (look.js ENEMY). Shared by every
   family: the shield's hex bubble that cracks (idea 48), the ranged enemy's turning barrel and red warning (49), the
   splitter's glowing seam (50) and the alive motion (52): rocking, blinking lights, spinning rotors and rings, beating wings
   and mandibles, a pulsing core. With reduced motion none of it moves and the lights stay lit. Numbers are in ../tuning.js
   (C.enemy), the shared parts' rates included; each family's own motion (a rotor's spin, a wing's beat) is part of its
   drawing, like its shapes. How they look is checked by the author's playtests, not by tests.

   Round 2, enemies with depth (strong): each family painted in its own material (scenes/enemyShading.js), the light fixed to
   the enemy. A drawing is made of three things, in order:
   - still layers, drawn with o.d: painted once into a texture per family, kind, mark, colour step and half, and turned with
     the enemy. Everything drawn with o.d between two parts is one layer, so o.d must never use the time, the aim, the warning
     or the shield, and parts must be called whatever those are: the painter (paintLayer) runs the same drawing with them at
     rest and keeps only the layer it paints;
   - parts (o.part): a turning or beating piece (a barrel, a spinning hexagon, a rotor, wings at a pose) painted into its own
     texture, by its name, and turned with it; a lit one is painted at the nearest of C.enemy.shade.turnSteps angles to the
     light, so its light stays fixed to the enemy as it turns; a beating one is painted at one of shade.phases poses;
   - lights on top: the glows of lamps and cores (o.fx, the field's soft glow images, added) and their dots, the cores and
     the warning's tip (o.top, the flat pen on the field's Graphics over the enemies).
   Phaser is never imported: the field passes in out ({sprite, glow, g}) and paints the textures when they are first needed. */
import {C, ENEMY, looks, mix} from './look.js';
import {pen} from './pen.js';
import {enemyPen} from './enemyShading.js';

const WHITE = 0xffffff, TAU = Math.PI * 2;
const ngon = (n, r, rot = 0, cx = 0, cy = 0) => Array.from({length: n}, (_, i) => [cx + Math.cos(rot + i / n * TAU) * r, cy + Math.sin(rot + i / n * TAU) * r]);
/* Points along an ellipse from angle from to angle to (a part of it, for a band or an arc). */
const arc = (x, y, rx, ry, from = 0, to = TAU, n = 16) => Array.from({length: n + 1}, (_, i) => {
  const u = from + (to - from) * i / n;
  return [x + Math.cos(u) * rx, y + Math.sin(u) * ry];
});
/* Points along a quadratic curve from p0 to p1, pulled towards c (the prototype's quadraticCurveTo). */
const quad = ([x0, y0], [cx, cy], [x1, y1], n = 8) => Array.from({length: n + 1}, (_, i) => {
  const u = i / n, v = 1 - u;
  return [v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1];
});
/* A rectangle with rounded corners of radius r. */
const rrect = (x, y, w, h, r) => [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]]
  .flatMap(([cx, cy, a]) => arc(cx, cy, r, r, a, a + Math.PI / 2, 4));

/* ---------- shared parts. o: {d (still layers), part, fx (glows), top (lights' dots), P (palette), mk (mark 0 to 2: Mk I to
   III), live (moves: not reduced motion), t, seed, aim, warn (0 to 1), shield (2 whole, 1 cracked), crackAge (seconds since it
   cracked, Infinity if whole), half, K (C.enemy)} ---------- */

/* The sides of a splitter to draw: both, or one half alone (o.half 1 or -1) as its death moves them apart (README 4.14). */
const sides = o => o.half ? [o.half] : [1, -1];
/* A soft glow, added; a light's is dimmed to C.enemy.shade.dim, the cracked shield's flash (full) keeps its brightness. */
const glow = (o, x, y, r, c, a, full) => o.fx.glow(x, y, r, c, a, full);
/* A beating or flexing motion: sin(t rate + seed) times amp, at one of the painted poses (C.enemy.shade.phases; an odd count,
   so at rest it is 0). Returns {i: the pose, v: the value}. */
function pose(o, rate, amp) {
  const n = o.K.shade.phases, v = o.live ? Math.sin(o.t * rate + o.seed) : 0, i = Math.round((v + 1) / 2 * (n - 1));
  return {i, v: (i / (n - 1) * 2 - 1) * amp};
}
/* A light's dot on top (p: the top pen, or one along a barrel): hot in the middle, mixed towards white. */
function dot(o, x, y, r, c, fa = 1, p = o.top) {
  const L = o.K.shade.lamp;
  p.circ(x, y, r, {f: c, fa});
  p.circ(x, y, r * L.hotR, {f: mix(c, WHITE, L.hot), fa});
}
/* A light that blinks (idea 52), each in its turn (i); with reduced motion it stays lit. */
function lamp(o, x, y, c, i, r = 0.9) {
  const lit = !o.live || Math.floor(o.t * o.K.blink + i * 0.5 + o.seed) % 2 === 0;
  if (lit) glow(o, x, y, r * 3, c, 0.55);
  dot(o, x, y, r, c, lit ? 1 : 0.3);
}
/* A glowing core that pulses; brighter at later stages; red and bigger while a ranged enemy warns. */
function core(o, x, y, r) {
  const w = o.warn, c = w ? mix(o.P.core, C.warn, Math.min(1, w * 1.6)) : o.P.core, pulse = o.live ? 0.85 + 0.15 * Math.sin(o.t * o.K.rate.core + o.seed) : 1;
  glow(o, x, y, r * (2.6 + 1.5 * w), c, 0.55 * pulse);
  dot(o, x, y, r * (1 + 0.5 * w), c);
}
/* A ranged enemy's barrel (idea 49): turned to o.aim in the enemy's frame, painted as a part; its tip glows red while it warns. */
function barrel(o, x, y, len, wd, twin) {
  o.part('barrel', x, y, o.aim, b => {
    for (const off of twin ? [-1.3, 1.3] : [0]) { b.line(0, off, len, off, C.ink, wd + 1); b.line(0, off, len, off, o.P.hi, wd); }
  }, {reach: len + 3});
  warnTip(o, o.top.sub(x, y, o.aim), len);
}
/* The red glow at the tip of a ranged enemy's barrel while it warns (b: a top pen along the barrel). */
function warnTip(o, b, len) {
  if (o.warn > 0) dot(o, len, 0, 0.8 + o.warn * 1.4, C.warn, 1, b);
}
/* The splitter's seam (idea 50): it glows and pulses, brighter at later stages. Its one hit point means it never widens. Two
   parts: its glow, whose alpha pulses, and its bright line. */
function seam(o, x0, x1, pts = [[x0, 0], [x1, 0]]) {
  if (o.half) return;
  const pulse = o.live ? 0.6 + 0.4 * Math.sin(o.t * o.K.rate.seam + o.seed) : 1, w = 0.8 + o.mk * 0.5;
  o.part('seam-glow', 0, 0, 0, b => b.path(pts, o.P.core, w * 3, 0.5, true), {lit: false, alpha: pulse});
  o.part('seam', 0, 0, 0, b => b.path(pts, mix(o.P.core, WHITE, 0.5), w, 1, true), {lit: false});
}
/* How far the shield's hex bubble sits out from the hit circle (its death shatters the same bubble, deaths.js). */
export const BUBBLE = 5;
/* The shield (idea 48), the same in every family: a hex bubble, an energy film with a faint honeycomb, while it is whole;
   after the first hit it cracks: two broken edges, cracks from where it was hit, a flash for a moment and a flicker. */
function bubble(o, r) {
  const {P} = o, R = r + BUBBLE, hexes = ngon(6, R, 0.52), blur = o.K.shade.lamp.edgeBlur;
  if (o.shield >= 2) {
    o.part('bubble', 0, 0, 0, d => {
      d.poly(hexes, {f: P.core, fa: 0.08, s: P.core, sa: 0.75, lw: 1.2});
      // the honeycomb: the cells that lie wholly inside the bubble
      for (let q = -3; q <= 3; q++) for (let k = -3; k <= 3; k++) {
        const x = q * 4.5, y = k * 5.2 + (q & 1) * 2.6;
        if (Math.hypot(x, y) + 2.6 <= R * 0.866) d.poly(ngon(6, 2.6, 0, x, y), {s: P.core, sa: 0.18, lw: 0.5});
      }
    }, {reach: R + 2});
    return;
  }
  const fresh = Math.max(0, 1 - o.crackAge / o.K.crackFlash), fl = o.live ? 0.55 + 0.25 * Math.sin(o.t * o.K.rate.crack) : 0.7;
  if (fresh) glow(o, 0, 0, R + 4, P.core, 0.5 * fresh, true);
  const lerp = (u, v, f) => [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f];
  o.part('cracked', 0, 0, 0, d => {
    hexes.forEach((u, i) => {   // two edges broken
      const v = hexes[(i + 1) % 6], [g0, g1] = i === 0 ? [0.2, 0.8] : i === 3 ? [0.45, 0.6] : [1, 1];
      d.path([u, lerp(u, v, g0)], P.core, 1, 1, blur);
      if (g1 < 1) d.path([lerp(u, v, g1), v], P.core, 1, 1, blur);
    });
    const hitAt = lerp(hexes[0], hexes[1], 0.5), inA = Math.atan2(-hitAt[1], -hitAt[0]);   // cracks from where the hit broke it
    for (const [da, l] of [[0, 0.55], [-0.6, 0.4], [0.55, 0.35]]) {
      const a = inA + da;
      d.path([hitAt, [hitAt[0] + Math.cos(a + 0.3) * R * l * 0.5, hitAt[1] + Math.sin(a + 0.3) * R * l * 0.5],
        [hitAt[0] + Math.cos(a) * R * l, hitAt[1] + Math.sin(a) * R * l]], P.core, 0.6, 1, blur);
    }
  }, {lit: false, alpha: fl, reach: R + 2});
}

/* ---------- the four families: each type is f(o) ---------- */
const DESIGNS = [
  {key: 'geometry',   // hard geometry (idea 47 as written): polished metal; later stages add inner lines, lights and a core
    basic(o) {
      const {d, P, mk} = o;
      d.poly(mk ? [[11, 0], [-7, 8.5], [-4.5, 0], [-7, -8.5]] : [[11, 0], [-7, 8.5], [-7, -8.5]], {f: P.body, s: C.ink, lw: 1});
      if (mk >= 1) { d.poly([[6, 0], [-3, 3.8], [-3, -3.8]], {s: P.dk, lw: 1}); lamp(o, -6, 7.2, P.core, 0); lamp(o, -6, -7.2, P.core, 1); }
      if (mk >= 2) { d.line(11, 0, -7, 8.5, P.hi, 0.6); d.line(11, 0, -7, -8.5, P.hi, 0.6); core(o, 1, 0, 1.6); }
    },
    fast(o) {
      const {d, P, mk} = o;
      d.poly(mk ? [[13, 0], [-6, 3.6], [-9, 5.5], [-6, 0], [-9, -5.5], [-6, -3.6]] : [[13, 0], [-8, 3.4], [-5, 0], [-8, -3.4]],
        {f: P.body, s: C.ink, lw: 0.9});
      if (mk >= 1) d.line(10, 0, -5, 0, P.dk, 1);
      if (mk >= 2) {
        glow(o, -7, 0, 6, P.core, 0.5); d.line(-6, 0, -12, 0, P.core, 1.4, 0.6);
        lamp(o, -8.5, 5, P.core, 0, 0.7); lamp(o, -8.5, -5, P.core, 1, 0.7);
      }
    },
    shielded(o) {   // a turning hexagon, its inner ring turning the other way
      const {d, P, mk} = o, spin = o.live ? o.t * 0.3 : 0;
      o.part('hex', 0, 0, spin, b => b.poly(ngon(6, 10), {f: P.dk, s: P.body, lw: 1.6}), {sym: 6});
      if (mk >= 1) o.part('inner', 0, 0, o.live ? -o.t * 0.5 : 0, b => b.poly(ngon(6, 5.5), {s: P.body, lw: 1}), {sym: 6, reach: 8});
      if (mk >= 2) { core(o, 0, 0, 1.8); ngon(6, 8.2, spin).forEach(([x, y], i) => lamp(o, x, y, P.core, i, 0.6)); }
      else d.circ(0, 0, 2.2, {f: P.body});
    },
    ranged(o) {
      const {d, P, mk} = o;
      d.poly(ngon(8, 8.5, 0.39), {f: P.dk, s: P.body, lw: 1.2});
      if (mk >= 1) for (const a of [2.2, 3.14, 4.08]) d.line(Math.cos(a) * 8.5, Math.sin(a) * 8.5, Math.cos(a) * 11, Math.sin(a) * 11, P.body, 1.6);
      barrel(o, 0, 0, 10, 2.2, mk >= 2);
      d.circ(0, 0, 4.2, {f: P.body, s: C.ink, lw: 0.8}); core(o, 0, 0, mk >= 2 ? 1.8 : 1.3);
    },
    splitter(o) {
      const {d, P, mk} = o, half = k => [[11, 0.6 * k], [5.5, 9.5 * k], [-5.5, 9.5 * k], [-11, 0.6 * k]];
      for (const k of sides(o)) d.poly(half(k), {f: P.body, s: C.ink, lw: 1});
      seam(o, -10, 10);
      for (const k of sides(o)) {
        if (mk >= 1) for (const x of [-6, 0, 6]) d.circ(x, 3 * k, 0.8, {f: P.dk});
        if (mk >= 2) lamp(o, 0, 7.5 * k, P.core, k > 0 ? 0 : 1);
      }
    },
    piece(o) {
      const {d, P, mk} = o;
      d.poly([[6, 0], [3, -5.5], [-3, -5.5], [-6, 0]], {f: P.body, s: C.ink, lw: 0.9}); d.line(-5.5, 0, 5.5, 0, P.core, 1.4);
      if (mk >= 2) lamp(o, 0, -3.5, P.core, 0, 0.6);
    }},

  {key: 'carapace',   // living ships, glossy chitin: shells, mandibles, glowing eyes; later stages grow plates, more eyes
    basic(o) {
      const {d, P, mk} = o, m = pose(o, 6, 0.6);
      o.part(`mandibles-${m.i}`, 0, 0, 0, b => {
        for (const k of [1, -1]) b.path(quad([7, 3.5 * k], [13, (2.5 + m.v) * k], [11.5, (0.6 + m.v * 0.4) * k]), P.body, 1.6);
      });
      d.ell(-1, 0, 9, 7.5, {f: P.body, s: C.ink, lw: 1});
      if (mk >= 1) { d.line(7.5, 0, -9.5, 0, P.dk, 0.9); for (const x of [-2, -6]) d.path(arc(x + 3, 0, 2.5, 7, 1.75, -1.75), P.dk, 0.7); }
      if (mk >= 2) {
        lamp(o, 5.5, 2.4, P.core, 0, 0.8); lamp(o, 5.5, -2.4, P.core, 0, 0.8);
        lamp(o, -4, 5.6, P.core, 1, 0.5); lamp(o, -4, -5.6, P.core, 1, 0.5);
      } else d.circ(6, 0, 1, {f: C.ink});
    },
    fast(o) {
      const {d, P, mk} = o, f = pose(o, 14, 0.8);   // beating wings
      o.part(`wings-${f.i}`, 0, 0, 0, b => {
        for (const k of [1, -1]) {
          const out = quad([4, 1.2 * k], [-2, (8 + f.v) * k], [-9, (6.5 + f.v) * k]), back = quad([-9, (6.5 + f.v) * k], [-4, 2.5 * k], [-6, 0.8 * k]);
          b.poly([...out, ...back.slice(1)], {f: P.body, fa: mk >= 1 ? 0.75 : 1, s: C.ink, lw: 0.7});
        }
      });
      d.ell(1, 0, 10, 2.2, {f: P.body, s: C.ink, lw: 0.8});
      if (mk >= 1) for (const x of [-2, -5]) d.line(x, 1.8, x, -1.8, P.dk, 0.6);
      if (mk >= 2) { glow(o, -9, 0, 6, P.core, 0.55); d.circ(-9, 0, 1.1, {f: P.core}); lamp(o, 8, 0, P.core, 0, 0.6); }
    },
    shielded(o) {
      const {d, P, mk} = o, bands = mk >= 1 ? 4 : 3;
      d.circ(0, 0, 10, {f: P.dk, s: C.ink, lw: 1});
      for (let i = 0; i < bands; i++) {
        const x = 6 - i * (14 / bands);
        d.path(arc(x, 0, 3.5, Math.sqrt(Math.max(0, 100 - x * x)) * 0.98, -Math.PI / 2, Math.PI / 2), P.body, 1.6);
      }
      if (mk >= 2) { core(o, 7, 0, 1.2); lamp(o, -2, 7, P.core, 0, 0.6); lamp(o, -2, -7, P.core, 1, 0.6); }
      else d.circ(7.5, 0, 1.1, {f: C.ink});
    },
    ranged(o) {
      const {d, P, mk} = o, sw = pose(o, 3, 0.3);
      o.part(`legs-${sw.i}`, 0, 0, 0, b => { for (const k of [1, -1]) b.line(-3, 4 * k, -8, (8 + sw.v) * k, P.dk, 1.6); });
      d.ell(-2, 0, 7.5, 6.5, {f: P.body, s: C.ink, lw: 1});
      if (mk >= 1) d.ell(-3, 0, 4.5, 3.8, {s: P.dk, lw: 0.8});
      barrel(o, 2, 0, 10, mk >= 2 ? 1.8 : 1.4, false);
      core(o, -3, 0, mk >= 2 ? 2.4 : 1.6);
    },
    splitter(o) {   // a dividing cell
      const {d, P, mk} = o, p = pose(o, 2.5, 0.5);
      o.part(`cells-${p.i}`, 0, 0, 0, b => {
        for (const k of sides(o)) { b.ell(0, 4.8 * k, 9.5 + p.v, 6.2, {f: P.body, fa: 0.9, s: C.ink, lw: 1}); b.circ(1, 4.8 * k, 2.2, {f: P.dk}); }
      });
      for (const k of sides(o)) if (mk >= 2) lamp(o, 1, 4.8 * k, P.core, k > 0 ? 0 : 1, 1);
      seam(o, -8, 8);
      if (mk >= 1) for (const k of sides(o)) for (const x of [-5, 6]) d.circ(x, 6.5 * k, 0.7, {f: P.dk});
    },
    piece(o) {
      const {d, P, mk} = o;
      d.ell(0, 0, 6, 4.8, {f: P.body, fa: 0.9, s: C.ink, lw: 0.9}); d.circ(0.5, 0, 1.6, {f: mk >= 2 ? P.core : P.dk});
      d.line(-5, 3.6, 5, 3.6, P.core, 1.1);
    }},

  {key: 'drones',   // machines, matte paint and gunmetal: rotors, a turning ring, clamps; later stages add lights, a lens eye
    basic(o) {
      const {d, P, mk} = o, r = o.live ? o.t * 18 : 0.4;
      const arms = (mk >= 2 ? [0.785, 2.356, 3.927, 5.498] : [1.571, 4.712]).map(a => [Math.cos(a) * 7, Math.sin(a) * 7]);
      for (const [x, y] of arms) { d.line(0, 0, x, y, P.dk, 1.6); d.circ(x, y, 3, {f: P.body, fa: 0.25, s: P.body, lw: 0.7}); }
      for (const [x, y] of arms) o.part('rotor', x, y, r, b => b.line(-3, 0, 3, 0, P.hi, 0.7), {lit: false, reach: 4});
      d.poly([[8, 0], [0, 5], [-6, 0], [0, -5]], {f: P.body, s: C.ink, lw: 1});
      if (mk >= 1) { lamp(o, -5, 0, P.core, 0, 0.6); d.circ(3, 0, 1.6, {f: C.ink}); }
      if (mk >= 2) core(o, 3, 0, 1.1);
    },
    fast(o) {
      const {d, P, mk} = o;
      d.poly([[12, 0], [2, 2], [-8, 2.2], [-8, -2.2], [2, -2]], {f: P.body, s: C.ink, lw: 0.8});
      for (const k of [1, -1]) d.poly([[-2, 2 * k], [-8, 6 * k], [-9, 6 * k], [-7, 2 * k]], {f: P.dk, s: P.body, lw: 0.6});
      glow(o, -9, 0, 5, P.core, 0.6); d.circ(-8.5, 0, 1.2, {f: P.core});
      if (mk >= 1) d.line(9, 0, -6, 0, P.dk, 0.8);
      if (mk >= 2) { lamp(o, -8.5, 6, P.core, 0, 0.6); lamp(o, -8.5, -6, P.core, 1, 0.6); lamp(o, 10, 0, P.core, 2, 0.5); }
    },
    shielded(o) {   // a turning ring with shield nodes
      const {d, P, mk} = o, r = o.live ? o.t * 0.8 : 0, n = mk >= 1 ? 6 : 3;
      d.circ(0, 0, 8, {s: P.body, lw: 4}); d.circ(0, 0, 8, {s: C.ink, lw: 0.6});
      o.part('nodes', 0, 0, r, b => {
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU;
          b.poly(ngon(4, 2, a, Math.cos(a) * 9.5, Math.sin(a) * 9.5), {f: P.dk, s: P.body, lw: 0.7});
        }
      }, {sym: n});
      d.circ(0, 0, 3.5, {f: P.dk, s: P.body, lw: 0.8});
      if (mk >= 2) core(o, 0, 0, 1.6); else d.circ(0, 0, 1.3, {f: P.body});
    },
    ranged(o) {   // a three-legged turret
      const {d, P, mk} = o;
      for (const a of [2.1, 4.18, 0]) {
        const x = Math.cos(a) * 9, y = Math.sin(a) * 9;
        d.line(0, 0, x, y, P.dk, 2); d.circ(x, y, 1.6, {f: P.body});
        if (mk >= 1) lamp(o, x, y, P.core, a | 0, 0.5);
      }
      d.poly(ngon(3, 6.5, 3.14), {f: P.body, s: C.ink, lw: 1});
      barrel(o, 0, 0, 11, 1.8, mk >= 2);
      d.circ(0, 0, 3.6, {f: P.dk, s: P.body, lw: 0.8}); core(o, 0, 0, 1.2);
    },
    splitter(o) {   // two capsules clamped together
      const {d, P, mk} = o;
      for (const k of sides(o)) {
        d.poly(rrect(-10, k > 0 ? 1 : -9.5, 20, 8.5, 4), {f: P.body, s: C.ink, lw: 1});
        if (mk >= 1) d.line(-6, 5.3 * k, 6, 5.3 * k, P.dk, 1);
        if (mk >= 2) { lamp(o, 8, 5.3 * k, P.core, k > 0 ? 0 : 1, 0.6); lamp(o, -8, 5.3 * k, P.core, k > 0 ? 1 : 0, 0.6); }
      }
      seam(o, -9, 9);
      const top = o.half ? Math.max(0, o.half) * 2.6 : 2.6, bottom = o.half ? Math.min(0, o.half) * 2.6 : -2.6;   // a half keeps half a clamp
      for (const x of [-5, 5]) d.poly([[x - 1.4, bottom], [x + 1.4, bottom], [x + 1.4, top], [x - 1.4, top]], {f: P.dk, s: P.hi, lw: 0.6});
    },
    piece(o) {
      const {d, P, mk} = o;
      d.poly(rrect(-6.5, -4.5, 13, 7, 3), {f: P.body, s: C.ink, lw: 0.9}); d.line(-5, 3, 5, 3, P.core, 1.2);
      if (mk >= 2) lamp(o, 4.5, -1, P.core, 0, 0.5);
    }},

  {key: 'crystal',   // grown, not built: glass shards lit from inside; today's diamond is the basic shard
    basic(o) {
      const {d, P, mk} = o, pts = mk ? [[11, 0], [2, 6.5], [-3, 7], [-8, 0], [-3, -7], [2, -6.5]] : [[11, 0], [0, 7], [-8, 0], [0, -7]];
      d.poly(pts, {f: P.body, fa: 0.8, s: P.hi, lw: 0.9});
      for (const [x, y] of pts) d.line(mk >= 2 ? 0.5 : 0, 0, x, y, P.hi, 0.5, mk ? 0.7 : 0.4);
      if (mk >= 2) core(o, 0.5, 0, 1.6);
    },
    fast(o) {
      const {d, P, mk} = o;
      d.poly([[14, 0], [-1, 2.6], [-9, 0], [-1, -2.6]], {f: P.body, fa: 0.8, s: P.hi, lw: 0.8}); d.line(14, 0, -9, 0, P.hi, 0.5, 0.6);
      if (mk >= 1) for (const k of [1, -1]) d.poly([[-3, 2 * k], [-10, 4.5 * k], [-6, 1 * k]], {f: P.body, fa: 0.6, s: P.hi, lw: 0.5});
      if (mk >= 2) { glow(o, 2, 0, 5, P.core, 0.6); d.circ(2, 0, 0.9, {f: P.core}); }
    },
    shielded(o) {   // shards turning round a hexagonal heart
      const {d, P, mk} = o, n = mk >= 1 ? 5 : 3, r = o.live ? o.t * 0.4 : 0;
      o.part('shards', 0, 0, r, b => {
        for (let i = 0; i < n; i++) b.sub(0, 0, i / n * TAU).poly([[10.5, 0], [5, 2.6], [3, 0], [5, -2.6]], {f: P.body, fa: 0.7, s: P.hi, lw: 0.6});
      }, {sym: n});
      d.poly(ngon(6, 5, 0.5), {f: P.dk, fa: 0.9, s: P.hi, lw: 0.9});
      if (mk >= 2) core(o, 0, 0, 1.6);
    },
    ranged(o) {
      const {d, P, mk} = o, tri = ngon(3, 8.5, 3.14);
      d.poly(tri, {f: P.body, fa: 0.7, s: P.hi, lw: 0.9});
      for (const [x, y] of tri) d.line(0, 0, x, y, P.hi, 0.5, 0.5);
      o.part('barrel', 0, 0, o.aim, b => {   // its barrel is a shard
        b.poly([[11, 0], [3, 1.8], [-1, 0], [3, -1.8]], {f: P.core, fa: 0.75, s: P.hi, lw: 0.6});
        if (mk >= 2) b.poly([[9, 0], [5, 0.9], [3, 0], [5, -0.9]], {f: P.core});
      }, {reach: 14});
      warnTip(o, o.top.sub(0, 0, o.aim), 11);
      core(o, 0, 0, mk >= 1 ? 1.6 : 1.1);
    },
    splitter(o) {   // cracked along a zigzag
      const {d, P, mk} = o, zig = Array.from({length: 9}, (_, i) => [-10 + i * 2.5, i % 2 ? 0.9 : -0.9]);
      for (const k of sides(o)) {
        const shell = [[11, 0], [4, 9.5 * k], [-4, 9.5 * k], [-11, 0]];
        d.poly(shell, {f: P.body, fa: 0.75, s: P.hi, lw: 0.9});
        for (const [x, y] of shell.slice(1, 3)) d.line(0, 0, x, y, P.hi, 0.5, 0.4);
        if (mk >= 2) lamp(o, 0, 5.5 * k, P.core, k > 0 ? 0 : 1, 0.7);
      }
      seam(o, -10, 10, zig);
    },
    piece(o) {
      const {d, P, mk} = o;
      d.poly([[6, 0], [2, -5.5], [-2, -5.5], [-6, 0]], {f: P.body, fa: 0.75, s: P.hi, lw: 0.8}); d.line(-5.5, 0, 5.5, 0, P.core, 1.2);
      if (mk >= 2) d.circ(0, -2.5, 0.8, {f: P.core});
    }},
];

/* The four families' keys: geometry, carapace, drones, crystal (the prototype's A to D). Never shown to the player. */
export const FAMILIES = DESIGNS.map(d => d.key);
const BY_KEY = Object.fromEntries(DESIGNS.map(d => [d.key, d]));

/* The run's family from its seed, through the looks generator (its own salt, not the ship's nor the stars'). */
const FAMILY_SALT = 0x6a09e667;
export const familyFor = seed => FAMILIES[Math.floor(looks((seed ^ FAMILY_SALT) | 0)() * FAMILIES.length)];

/* The mark (idea 46): 0, 1 or 2 (Mk I, II, III) by the run's total years. */
export const markOf = (years, K) => years < K.marks[0] ? 0 : years < K.marks[1] ? 1 : 2;

/* The colour step of the run's total years: the drift is painted in steps of C.enemy.shade.colourStep years. */
export const colourStep = (years, K) => Math.round(years / K.shade.colourStep);

/* The enemies' colours at years (idea 53): blended between the drift's stops. With a step (colourStep), at that step's years. */
export function palette(years, K, step) {
  if (step != null) years = step * K.shade.colourStep;
  const Y = K.drift, S = ENEMY.stops;
  let i = 0;
  while (i < Y.length - 1 && years >= Y[i + 1]) i++;
  const a = S[i], b = S[i + 1] || a, f = S[i + 1] ? (years - Y[i]) / (Y[i + 1] - Y[i]) : 0;
  const body = mix(a.body, b.body, f);
  return {body, dk: mix(a.dk, b.dk, f), core: mix(a.core, b.core, f), hi: mix(body, WHITE, ENEMY.hi)};
}

/* A pen that draws nothing; sub and P give pens and points that draw nothing either. note() is called on every drawing call
   (to know whether a still layer has anything in it). */
const blank = (note = () => {}) => {
  const b = {P: () => ({x: 0, y: 0}), sub: () => b, glow() {}};
  for (const m of ['poly', 'ell', 'circ', 'line', 'path']) b[m] = note;
  return b;
};
const NONE = blank();

/* Paints still layer n of an enemy (family, kind, mark mk, palette P, half) on ctx, in enemy units with its centre at (0, 0)
   and its nose along +x, lit from C.enemy.shade.light: the same drawing as drawEnemy, at rest, keeping only that layer.
   pxu: canvas pixels per unit. K: C.enemy. */
export function paintLayer(ctx, pxu, family, kind, n, {mk, P, half = 0}, K) {
  let layer = 0;
  const gate = p => {
    const q = {sub: (...a) => gate(p.sub(...a))};
    for (const m of ['poly', 'ell', 'circ', 'line', 'path']) q[m] = (...a) => { if (layer === n) p[m](...a); };
    return q;
  };
  ctx.save(); ctx.lineJoin = 'round';
  const o = {d: gate(enemyPen(ctx, family, P, K.shade.light, K.shade, pxu)(0, 0, 0)), top: NONE, fx: NONE, part: () => { layer++; },
    P, mk, live: false, t: 0, seed: 0, aim: 0, warn: 0, shield: 0, crackAge: Infinity, half, K};
  BY_KEY[family][kind](o);
  ctx.restore();
}

/* Draw one enemy of family on out: {sprite(key, reach, paint, x, y, a, k, alpha), the field's painted texture named key,
   painted when first needed by paint(ctx, pxu) in a square reaching reach from its centre, shown at (x, y) turned by a,
   scaled by k, at alpha; glow(x, y, r, colour, alpha), a soft glow, added; g, the Graphics over them for the lights}.
   kind: the simulation's (basic, fast, shielded, ranged, splitter, piece); r its hit circle (the shield's bubble sits round
   it); x, y its place; a the way it faces; k its size (warping in, 0 to 1, also its alpha); mk its mark, step its colour step
   and P its palette (markOf, colourStep, palette at that step); t play time; seed its own, for the alive motion; still:
   reduced motion; aim: a ranged enemy's barrel, in its own frame; warn: its warning, 0 to 1; shield: hit points left of a
   shielded one; crackAge: seconds since its shield cracked (Infinity while whole); fade: every alpha times this (a death
   fading out); half: a splitter's one half alone, 1 or -1 (its death, README 4.14). K: C.enemy from ../tuning.js. */
export function drawEnemy(out, family, kind, {r, x, y, a, k = 1, mk, step, P, t, seed, still, aim = 0, warn = 0, shield = 0,
  crackAge = Infinity, fade = 1, half = 0}, K) {
  if (k <= 0 || fade <= 0) return;
  const live = !still, S = K.shade;
  if (live) {   // alive (idea 52): a slight rock and drift
    const W = K.wobble;
    a += Math.sin(t * W.rates[0] + seed) * W.turn;
    x += Math.sin(t * W.rates[1] + seed) * W.drift * k; y += Math.cos(t * W.rates[2] + seed) * W.drift * k;
  }
  const al = k * fade, base = `${family}-${kind}-${mk}-${step}-${half}`, top = pen(out.g, x, y, a, k, al);
  let layer = 0, has = false;
  const flush = () => {
    if (has) {
      const n = layer;
      out.sprite(`${base}-L${n}`, S.reach, (ctx, pxu) => paintLayer(ctx, pxu, family, kind, n, {mk, P, half}, K), x, y, a, k, al);
    }
    has = false;
  };
  const o = {d: blank(() => { has = true; }), top, P, mk, live, t, seed, aim, warn, shield, crackAge, half, K,
    fx: {glow(gx, gy, gr, c, ga, full) { const p = top.P(gx, gy); out.glow(p.x, p.y, gr * k, c, ga * (full ? 1 : S.dim) * al); }},
    /* A part named name at (px, py) of the enemy, turned pa, drawn by draw(pen) in its own frame. sym: how many ways round it
       looks the same; lit: false for a part the light does not change (it is painted once); alpha; reach: its texture's. */
    part(name, px, py, pa, draw, {sym = 1, lit = true, alpha = 1, reach = S.reach} = {}) {
      flush();
      let r0 = 0, rot = a + pa;
      if (lit) {   // painted at the nearest step to the light; shown turned so its shape sits where it is
        const st = TAU / S.turnSteps, per = TAU / sym, q = Math.round(pa / st) * st;
        r0 = ((q % per) + per) % per; rot = a + pa - (q - r0);
      }
      const p = top.P(px, py), rk = r0.toFixed(3);
      if (alpha > 0) out.sprite(`${base}-${name}-${rk}`, reach, (ctx, pxu) => {
        ctx.save(); ctx.lineJoin = 'round'; draw(enemyPen(ctx, family, P, S.light - r0, S, pxu)(0, 0, 0)); ctx.restore();
      }, p.x, p.y, rot, k, alpha * al);
      layer++;
    }};
  BY_KEY[family][kind](o);
  if (kind === 'shielded' && shield) bubble(o, r);
  flush();
}
