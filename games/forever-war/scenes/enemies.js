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
   drawing, like its shapes. How they look is checked by the author's playtests, not by tests. Phaser is never imported: the field passes
   in its Graphics, drawn on with the shared pen (pen.js). */
import {C, ENEMY, looks, mix} from './look.js';
import {pen} from './pen.js';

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

/* ---------- shared parts. o: {d (the pen), P (palette), mk (mark 0 to 2: Mk I to III), live (moves: not reduced motion), t, seed, aim,
   warn (0 to 1), shield (2 whole, 1 cracked), crackAge (seconds since it cracked, Infinity if whole), K (C.enemy)} ---------- */

/* The sides of a splitter to draw: both, or one half alone (o.half 1 or -1) as its death moves them apart (README 4.14). */
const sides = o => o.half ? [o.half] : [1, -1];
/* A soft glow (the pen's). */
const glow = ({d}, x, y, r, c, a) => d.glow(x, y, r, c, a);
/* A light that blinks (idea 52), each in its turn (i); with reduced motion it stays lit. */
function lamp(o, x, y, c, i, r = 0.9) {
  const lit = !o.live || Math.floor(o.t * o.K.blink + i * 0.5 + o.seed) % 2 === 0;
  if (lit) glow(o, x, y, r * 3, c, 0.55);
  o.d.circ(x, y, r, {f: c, fa: lit ? 1 : 0.3});
}
/* A glowing core that pulses; brighter at later stages; red and bigger while a ranged enemy warns. */
function core(o, x, y, r) {
  const w = o.warn, c = w ? mix(o.P.core, C.warn, Math.min(1, w * 1.6)) : o.P.core, pulse = o.live ? 0.85 + 0.15 * Math.sin(o.t * o.K.rate.core + o.seed) : 1;
  glow(o, x, y, r * (2.6 + 1.5 * w), c, 0.55 * pulse);
  o.d.circ(x, y, r * (1 + 0.5 * w), {f: c});
}
/* A ranged enemy's barrel (idea 49): turned to o.aim in the enemy's frame; its tip glows red while it warns. */
function barrel(o, x, y, len, wd, twin) {
  const b = o.d.sub(x, y, o.aim);
  for (const off of twin ? [-1.3, 1.3] : [0]) { b.line(0, off, len, off, C.ink, wd + 1); b.line(0, off, len, off, o.P.hi, wd); }
  warnTip(o, b, len);
}
/* The red glow at the tip of a ranged enemy's barrel while it warns (b: a pen along the barrel). */
function warnTip(o, b, len) {
  if (o.warn > 0) b.circ(len, 0, 0.8 + o.warn * 1.4, {f: C.warn});
}
/* The splitter's seam (idea 50): it glows and pulses, brighter at later stages. Its one hit point means it never widens. */
function seam(o, x0, x1, pts = [[x0, 0], [x1, 0]]) {
  if (o.half) return;
  const pulse = o.live ? 0.6 + 0.4 * Math.sin(o.t * o.K.rate.seam + o.seed) : 1, w = 0.8 + o.mk * 0.5;
  o.d.path(pts, o.P.core, w * 3, 0.5 * pulse);
  o.d.path(pts, mix(o.P.core, WHITE, 0.5), w);
}
/* How far the shield's hex bubble sits out from the hit circle (its death shatters the same bubble, deaths.js). */
export const BUBBLE = 5;
/* The shield (idea 48), the same in every family: a hex bubble with a faint honeycomb while it is whole; after the first hit it
   cracks: two broken edges, cracks from where it was hit, a flash for a moment and a flicker. */
function bubble(o, r) {
  const {d, P} = o, R = r + BUBBLE, hexes = ngon(6, R, 0.52);
  if (o.shield >= 2) {
    d.poly(hexes, {f: P.core, fa: 0.08, s: P.core, sa: 0.75, lw: 1.2});
    // the honeycomb: the cells that lie wholly inside the bubble (Graphics cannot clip, as the prototype did)
    for (let q = -3; q <= 3; q++) for (let k = -3; k <= 3; k++) {
      const x = q * 4.5, y = k * 5.2 + (q & 1) * 2.6;
      if (Math.hypot(x, y) + 2.6 <= R * 0.866) d.poly(ngon(6, 2.6, 0, x, y), {s: P.core, sa: 0.18, lw: 0.5});
    }
    return;
  }
  const fresh = Math.max(0, 1 - o.crackAge / o.K.crackFlash), fl = o.live ? 0.55 + 0.25 * Math.sin(o.t * o.K.rate.crack) : 0.7;
  if (fresh) glow(o, 0, 0, R + 4, P.core, 0.5 * fresh);
  const lerp = (u, v, f) => [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f];
  hexes.forEach((u, i) => {   // two edges broken
    const v = hexes[(i + 1) % 6], [g0, g1] = i === 0 ? [0.2, 0.8] : i === 3 ? [0.45, 0.6] : [1, 1];
    d.path([u, lerp(u, v, g0)], P.core, 1, fl);
    if (g1 < 1) d.path([lerp(u, v, g1), v], P.core, 1, fl);
  });
  const hitAt = lerp(hexes[0], hexes[1], 0.5), inA = Math.atan2(-hitAt[1], -hitAt[0]);   // cracks from where the hit broke it
  for (const [da, l] of [[0, 0.55], [-0.6, 0.4], [0.55, 0.35]]) {
    const a = inA + da;
    d.path([hitAt, [hitAt[0] + Math.cos(a + 0.3) * R * l * 0.5, hitAt[1] + Math.sin(a + 0.3) * R * l * 0.5],
      [hitAt[0] + Math.cos(a) * R * l, hitAt[1] + Math.sin(a) * R * l]], P.core, 0.6, fl);
  }
}

/* ---------- the four families: each type is f(o) ---------- */
const DESIGNS = [
  {key: 'geometry',   // hard geometry (idea 47 as written): flat and crisp; later stages add inner lines, lights and a core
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
    shielded(o) {
      const {d, P, mk} = o, spin = o.live ? o.t * 0.3 : 0;
      d.poly(ngon(6, 10, spin), {f: P.dk, s: P.body, lw: 1.6});
      if (mk >= 1) d.poly(ngon(6, 5.5, o.live ? -o.t * 0.5 : 0), {s: P.body, lw: 1});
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

  {key: 'carapace',   // living ships: shells, mandibles, glowing eyes; later stages grow plates, more eyes, a lit underbelly
    basic(o) {
      const {d, P, mk} = o, m = o.live ? Math.sin(o.t * 6 + o.seed) * 0.6 : 0;
      for (const k of [1, -1]) d.path(quad([7, 3.5 * k], [13, (2.5 + m) * k], [11.5, (0.6 + m * 0.4) * k]), P.body, 1.6);   // mandibles
      d.ell(-1, 0, 9, 7.5, {f: P.body, s: C.ink, lw: 1});
      if (mk >= 1) { d.line(7.5, 0, -9.5, 0, P.dk, 0.9); for (const x of [-2, -6]) d.path(arc(x + 3, 0, 2.5, 7, 1.75, -1.75), P.dk, 0.7); }
      if (mk >= 2) {
        lamp(o, 5.5, 2.4, P.core, 0, 0.8); lamp(o, 5.5, -2.4, P.core, 0, 0.8);
        lamp(o, -4, 5.6, P.core, 1, 0.5); lamp(o, -4, -5.6, P.core, 1, 0.5);
      } else d.circ(6, 0, 1, {f: C.ink});
    },
    fast(o) {
      const {d, P, mk} = o, f = o.live ? Math.sin(o.t * 14 + o.seed) * 0.8 : 0;   // beating wings
      for (const k of [1, -1]) {
        const out = quad([4, 1.2 * k], [-2, (8 + f) * k], [-9, (6.5 + f) * k]), back = quad([-9, (6.5 + f) * k], [-4, 2.5 * k], [-6, 0.8 * k]);
        d.poly([...out, ...back.slice(1)], {f: P.body, fa: mk >= 1 ? 0.75 : 1, s: C.ink, lw: 0.7});
      }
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
      const {d, P, mk} = o, sw = o.live ? Math.sin(o.t * 3 + o.seed) * 0.3 : 0;
      for (const k of [1, -1]) d.line(-3, 4 * k, -8, (8 + sw) * k, P.dk, 1.6);
      d.ell(-2, 0, 7.5, 6.5, {f: P.body, s: C.ink, lw: 1});
      if (mk >= 1) d.ell(-3, 0, 4.5, 3.8, {s: P.dk, lw: 0.8});
      barrel(o, 2, 0, 10, mk >= 2 ? 1.8 : 1.4, false);
      core(o, -3, 0, mk >= 2 ? 2.4 : 1.6);
    },
    splitter(o) {   // a dividing cell
      const {d, P, mk} = o, p = o.live ? Math.sin(o.t * 2.5 + o.seed) * 0.5 : 0;
      for (const k of sides(o)) {
        d.ell(0, 4.8 * k, 9.5 + p, 6.2, {f: P.body, fa: 0.9, s: C.ink, lw: 1}); d.circ(1, 4.8 * k, 2.2, {f: P.dk});
        if (mk >= 2) lamp(o, 1, 4.8 * k, P.core, k > 0 ? 0 : 1, 1);
      }
      seam(o, -8, 8);
      if (mk >= 1) for (const k of sides(o)) for (const x of [-5, 6]) d.circ(x, 6.5 * k, 0.7, {f: P.dk});
    },
    piece(o) {
      const {d, P, mk} = o;
      d.ell(0, 0, 6, 4.8, {f: P.body, fa: 0.9, s: C.ink, lw: 0.9}); d.circ(0.5, 0, 1.6, {f: mk >= 2 ? P.core : P.dk});
      d.line(-5, 3.6, 5, 3.6, P.core, 1.1);
    }},

  {key: 'drones',   // machines with moving parts: rotors, a turning ring, clamps; later stages add lights, a lens eye, rotors
    basic(o) {
      const {d, P, mk} = o, r = o.live ? o.t * 18 : 0.4;
      const arms = mk >= 2 ? [0.785, 2.356, 3.927, 5.498] : [1.571, 4.712];
      for (const a of arms) {
        const x = Math.cos(a) * 7, y = Math.sin(a) * 7;
        d.line(0, 0, x, y, P.dk, 1.6); d.circ(x, y, 3, {f: P.body, fa: 0.25, s: P.body, lw: 0.7});
        d.line(x - Math.cos(r) * 3, y - Math.sin(r) * 3, x + Math.cos(r) * 3, y + Math.sin(r) * 3, P.hi, 0.7);   // the rotor
      }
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
      for (let i = 0; i < n; i++) {
        const a = r + i / n * TAU;
        d.poly(ngon(4, 2, a, Math.cos(a) * 9.5, Math.sin(a) * 9.5), {f: P.dk, s: P.body, lw: 0.7});
      }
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

  {key: 'crystal',   // grown, not built: see-through faceted shards lit from inside; today's diamond is the basic shard
    basic(o) {
      const {d, P, mk} = o, pts = mk ? [[11, 0], [2, 6.5], [-3, 7], [-8, 0], [-3, -7], [2, -6.5]] : [[11, 0], [0, 7], [-8, 0], [0, -7]];
      d.poly(pts, {f: P.body, fa: 0.8, s: P.hi, lw: 0.9});
      if (mk >= 2) core(o, 0.5, 0, 1.6);
      for (const [x, y] of pts) d.line(mk >= 2 ? 0.5 : 0, 0, x, y, P.hi, 0.5, mk ? 0.7 : 0.4);
    },
    fast(o) {
      const {d, P, mk} = o;
      d.poly([[14, 0], [-1, 2.6], [-9, 0], [-1, -2.6]], {f: P.body, fa: 0.8, s: P.hi, lw: 0.8}); d.line(14, 0, -9, 0, P.hi, 0.5, 0.6);
      if (mk >= 1) for (const k of [1, -1]) d.poly([[-3, 2 * k], [-10, 4.5 * k], [-6, 1 * k]], {f: P.body, fa: 0.6, s: P.hi, lw: 0.5});
      if (mk >= 2) { glow(o, 2, 0, 5, P.core, 0.6); d.circ(2, 0, 0.9, {f: P.core}); }
    },
    shielded(o) {   // shards turning round a hexagonal heart
      const {d, P, mk} = o, n = mk >= 1 ? 5 : 3, r = o.live ? o.t * 0.4 : 0;
      for (let i = 0; i < n; i++) d.sub(0, 0, r + i / n * TAU).poly([[10.5, 0], [5, 2.6], [3, 0], [5, -2.6]], {f: P.body, fa: 0.7, s: P.hi, lw: 0.6});
      d.poly(ngon(6, 5, 0.5), {f: P.dk, fa: 0.9, s: P.hi, lw: 0.9});
      if (mk >= 2) core(o, 0, 0, 1.6);
    },
    ranged(o) {
      const {d, P, mk} = o, tri = ngon(3, 8.5, 3.14);
      d.poly(tri, {f: P.body, fa: 0.7, s: P.hi, lw: 0.9});
      for (const [x, y] of tri) d.line(0, 0, x, y, P.hi, 0.5, 0.5);
      const b = d.sub(0, 0, o.aim);   // its barrel is a shard
      b.poly([[11, 0], [3, 1.8], [-1, 0], [3, -1.8]], {f: P.core, fa: 0.75, s: P.hi, lw: 0.6});
      if (mk >= 2) b.poly([[9, 0], [5, 0.9], [3, 0], [5, -0.9]], {f: P.core});
      warnTip(o, b, 11);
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

/* The enemies' colours at years (idea 53): blended between the drift's stops. */
export function palette(years, K) {
  const Y = K.drift, S = ENEMY.stops;
  let i = 0;
  while (i < Y.length - 1 && years >= Y[i + 1]) i++;
  const a = S[i], b = S[i + 1] || a, f = S[i + 1] ? (years - Y[i]) / (Y[i + 1] - Y[i]) : 0;
  const body = mix(a.body, b.body, f);
  return {body, dk: mix(a.dk, b.dk, f), core: mix(a.core, b.core, f), hi: mix(body, WHITE, ENEMY.hi)};
}

/* Draw one enemy of family on g. kind: the simulation's (basic, fast, shielded, ranged, splitter, piece); r its hit circle
   (the shield's bubble sits round it); x, y its place; a the way it faces; k its size (warping in, 0 to 1, also its alpha);
   mk its mark and P its palette (markOf, palette); t play time; seed its own, for the alive motion; still: reduced motion;
   aim: a ranged enemy's barrel, in its own frame; warn: its warning, 0 to 1; shield: hit points left of a shielded one;
   crackAge: seconds since its shield cracked (Infinity while whole); fade: every alpha times this (a death fading out); half:
   a splitter's one half alone, 1 or -1 (its death, README 4.14). K: C.enemy from ../tuning.js. */
export function drawEnemy(g, family, kind, {r, x, y, a, k = 1, mk, P, t, seed, still, aim = 0, warn = 0, shield = 0, crackAge = Infinity,
  fade = 1, half = 0}, K) {
  if (k <= 0 || fade <= 0) return;
  const live = !still;
  if (live) {   // alive (idea 52): a slight rock and drift
    const W = K.wobble;
    a += Math.sin(t * W.rates[0] + seed) * W.turn;
    x += Math.sin(t * W.rates[1] + seed) * W.drift * k; y += Math.cos(t * W.rates[2] + seed) * W.drift * k;
  }
  const o = {d: pen(g, x, y, a, k, k * fade), P, mk, live, t, seed, aim, warn, shield, crackAge, half, K};
  BY_KEY[family][kind](o);
  if (kind === 'shielded' && shield) bubble(o, r);
}
