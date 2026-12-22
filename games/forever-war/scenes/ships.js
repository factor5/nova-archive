/* Long Tour: the player's ship (README 4.10). Looks only: nothing here changes a rule, and the hit circle stays the
   simulation's (radius 9); a drawing may reach a little past it. The ten designs come from the throwaway prototype on the
   branch prototype/long-tour-ship. A run flies one ship: Random picks it from the run's seed through the looks generator
   (shipFor), so the same seed always flies the same ship.

   Ship units are world units, nose along +x, the hit circle radius 9. Each design has its colours (c), the hull drawing,
   and the places the extras hang from: engines and nav lights (top half, mirrored), the turret, the fins' root (rear x, half
   width) and five armour plate spots, nose to tail (top half, mirrored; README 4.17, placed by hand from the prototype's even
   spread). Sizes of the extras (flame, barrels, fins, glow) are in ../tuning.js (C.ship), the plates' in C.armour; first guesses for the author's playtests, not tested. Phaser is never imported here: the
   field passes in its Graphics, drawn on with the shared pen (pen.js), and the 2D canvases it paints textures on, painted
   with the shaded pen (shading.js, round 2). */
import {C, SKY, ARMOUR, looks, mix, toned} from './look.js';
import {pen} from './pen.js';
import {shadedPen} from './shading.js';
import {rgba} from './bodies.js';
import {plates} from './armour.js';
import T from '../sim/tuning.js';

const WHITE = 0xffffff;
/* Mirror a top half (points from the nose round to the tail, y >= 0) into a whole outline. */
const sym = top => [...top, ...top.slice().reverse().filter(([, y]) => y !== 0).map(([x, y]) => [x, -y])];
const mirror = pts => pts.flatMap(([x, y]) => y ? [[x, y], [x, -y]] : [[x, y]]);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

const DESIGNS = [
  {key: 'dart',   // slim arrowhead, off-white, amber spine
    c: {hull: 0xf0ece2, dark: 0x9a968e, trim: 0xffb02e, glass: 0x24303f, glow: 0xffb02e, nav: [0xffb02e, WHITE]},
    engines: [[-8, 3]], turret: [0, 0], lights: [[-8, 8]], fin: [-7, 6],
    plates: [[3.3, 3.1], [1.4, 3.9], [-0.5, 4.7], [-2.4, 5.5], [-4.2, 6.4]],
    hull(d, c) {
      d.poly(sym([[12, 0], [4, 2.6], [-4, 6.5], [-8, 8.5], [-9.5, 8], [-8, 3], [-9, 0]]), {f: c.hull, s: c.dark, lw: 0.8});
      d.line(10, 0, -8, 0, c.trim, 1.2); d.ell(5, 0, 2.8, 1.4, {f: c.glass});
    }},
  {key: 'delta',   // wide triangle wing, gunmetal, pale edge
    c: {hull: 0x5a6474, dark: 0x2e3540, trim: 0xd8dde6, glass: 0xb8d0ff, glow: 0xb8d0ff, nav: [0xffb02e, WHITE]},
    engines: [[-7, 4]], turret: [-1, 0], lights: [[-8.5, 11]], fin: [-6, 4],
    plates: [[0, 3.3], [-1.5, 4.4], [-3, 5.5], [-4.5, 6.6], [-6, 7.8]],
    hull(d, c) {
      d.poly(sym([[12, 0], [-8.5, 11.5], [-9.5, 10], [-7, 4], [-8, 0]]), {f: c.hull, s: c.trim, lw: 1});
      d.line(11, 0, -6, 0, c.dark, 2); d.ell(5, 0, 2.6, 1.3, {f: c.glass});
    }},
  {key: 'wedge',   // the stealth wedge: dark and faceted, pale blue lines
    c: {hull: 0x2c323c, dark: 0x1a1e25, trim: 0xa8c4ec, glass: 0xa8c4ec, glow: 0x9cc4ff, nav: [WHITE, WHITE]},
    engines: [[-8, 2.5]], turret: [0, 0], lights: [[-9, 9.5]], fin: [-6, 7],
    plates: [[2.3, 3.4], [0.4, 4.3], [-1.5, 5.3], [-3.4, 6.2], [-5.2, 7.1]],
    hull(d, c) {
      d.poly(sym([[12, 0], [-3, 8], [-10, 10], [-7, 4], [-9, 0]]), {f: c.hull, s: c.trim, lw: 1});
      d.line(12, 0, -3, 4.5, c.trim, 0.6, 0.7); d.line(12, 0, -3, -4.5, c.trim, 0.6, 0.7); d.line(-3, 4.5, -3, -4.5, c.trim, 0.6, 0.7);
      d.poly([[7, 0], [3, 1.6], [3, -1.6]], {f: c.glass});
    }},
  {key: 'twin',   // twin hull: two pods on a wing, pale blue-white
    c: {hull: 0xdfe8f4, dark: 0x7a8aa0, trim: 0xffb02e, glass: 0x24303f, glow: 0xb8d0ff, nav: [0xffb02e, WHITE]},
    engines: [[-10, 6]], turret: [1, 0], lights: [[10, 6]], fin: [-8, 9],
    plates: [[4.5, 9], [2.3, 9], [0, 9], [-2.2, 9], [-4.5, 9]],
    hull(d, c) {
      d.poly(rect(-6, -6, 9, 12), {f: c.dark});
      for (const y of [6, -6]) d.ell(0, y, 10, 2.8, {f: c.hull, s: c.dark, lw: 0.8});
      d.ell(3, 0, 5, 2.4, {f: c.hull, s: c.dark, lw: 0.8}); d.ell(5, 0, 2, 1.2, {f: c.glass});
      d.line(9, 6, 7, 6, c.trim, 1.4); d.line(9, -6, 7, -6, c.trim, 1.4);
    }},
  {key: 'needle',   // needle and ring: a long spine with a ring across it, white
    c: {hull: 0xeef2f8, dark: 0x8c98aa, trim: 0xffb02e, glass: 0x24303f, glow: WHITE, nav: [0xffb02e, WHITE]},
    engines: [[-11, 0]], turret: [5, 0], lights: [[-3, 9]], fin: [-9, 2],
    plates: [[2.8, 1.8], [0.1, 1.8], [-2.5, 1.8], [-5.1, 1.8], [-7.7, 1.8]],
    hull(d, c) {
      d.poly([[13, 0], [9, 1.6], [-10, 1.8], [-10, -1.8], [9, -1.6]], {f: c.hull, s: c.dark, lw: 0.7});
      d.poly(rect(-4.5, -9, 3, 18), {f: c.dark}); d.poly(rect(-4, -8.5, 2, 17), {f: c.hull});
      d.line(-3, 1.8, -3, -1.8, c.trim, 2); d.ell(10, 0, 1.6, 0.9, {f: c.glass});
    }},
  {key: 'gunship',   // heavy gunship: boxy, bone with amber hazard stripes
    c: {hull: 0xd6cbb0, dark: 0x6e6658, trim: 0xffb02e, glass: 0x1e2630, glow: 0xffb02e, nav: [0xffb02e, WHITE]},
    engines: [[-10, 4.5]], turret: [-1, 0], lights: [[-9, 9]], fin: [-9, 9],
    plates: [[4.5, 5.5], [2.3, 6.6], [0, 7.7], [-2.2, 8.1], [-4.5, 8.1]],   // the last two kept inside the flank (README 4.17)
    hull(d, c) {
      d.poly(sym([[11, 0], [11, 3], [6, 5], [6, 9], [-8, 9], [-10, 6], [-10, 0]]), {f: c.hull, s: c.dark, lw: 1});
      // the stripes on the flanks, kept inside the hull (the prototype clipped them; Graphics cannot)
      for (let x = -7.6; x + 2 <= 6; x += 2.4) for (const k of [1, -1]) d.line(x + 1 / 3, 9 * k, x + 2, 6.5 * k, c.trim, 0.9);
      d.poly(rect(6.5, -1.6, 3, 3.2), {f: c.glass});
    }},
  {key: 'swept',   // forward-swept: a slim body, wings swept forward, amber tips
    c: {hull: 0xf0ece2, dark: 0x8a867e, trim: 0xffb02e, glass: 0x24303f, glow: 0xffb02e, nav: [0xffb02e, WHITE]},
    engines: [[-9, 1.8]], turret: [3, 0], lights: [[3, 10.5]], fin: [-8, 3],
    plates: [[8, 2.1], [5, 2.3], [2, 2.4], [-1, 2.6], [-4, 2.7]],
    hull(d, c) {
      for (const k of [1, -1]) {
        d.poly([[-6, 2 * k], [2.5, 11 * k], [0, 11.5 * k], [-9, 3 * k]], {f: c.hull, s: c.dark, lw: 0.8});
        d.line(2.5, 11 * k, 0.5, 11.4 * k, c.trim, 1.4);
      }
      d.poly(sym([[12, 0], [7, 2], [-9, 2.2], [-10, 0]]), {f: c.hull, s: c.dark, lw: 0.8}); d.ell(7, 0, 2.4, 1.1, {f: c.glass});
    }},
  {key: 'crescent',   // a curved wing with a nose bump, pale blue
    c: {hull: 0xa8c4e8, dark: 0x4a6080, trim: WHITE, glass: 0x1e2a3a, glow: 0xb8d0ff, nav: [0xffb02e, WHITE]},
    engines: [[-4.5, 3]], turret: [2, 0], lights: [[-8, 11]], fin: [-5, 6],
    plates: [[1, 4.8], [-0.5, 5.9], [-2, 7], [-3.5, 8.1], [-5, 9.3]],
    hull(d, c) {
      d.poly(sym([[11, 0], [8, 2.5], [4, 4.5], [-1, 7.5], [-6, 11], [-8.5, 11.5], [-6, 7], [-4, 3], [-5, 0]]), {f: c.hull, s: c.trim, lw: 0.9});
      d.ell(6, 0, 2.4, 1.3, {f: c.glass});
    }},
  {key: 'pod',   // pod and prow: a round armoured pod, a long prow, gunmetal and white
    c: {hull: 0x4c5666, dark: 0x262c36, trim: 0xe8ecf2, glass: 0xb8d0ff, glow: 0xffb02e, nav: [0xffb02e, WHITE]},
    engines: [[-8, 3.5]], turret: [-1, 0], lights: [[-5, 7.8]], fin: [-6, 6],
    plates: [[3.5, 5.9], [2, 6.8], [0, 7.3], [-2.1, 7.3], [-4, 6.8]],   // pulled inside the pod's rim (README 4.17)
    hull(d, c) {
      d.poly([[13, 0], [5, 3], [5, -3]], {f: c.trim, s: c.dark, lw: 0.8}); d.circ(-1, 0, 8, {f: c.hull, s: c.trim, lw: 1});
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + 0.5, x = Math.cos(a), y = Math.sin(a);
        d.line(-1 + x * 4, y * 4, -1 + x * 7.5, y * 7.5, c.dark, 1);
      }
      d.circ(11.5, 0, 0.9, {f: C.amber});
    }},
  {key: 'vector',   // vector lines: a hollow outline, bright lines like an old vector screen
    c: {hull: 0x0e121a, dark: 0x0e121a, trim: 0xf0ece2, glass: 0xffb02e, glow: 0xf0ece2, nav: [0xffb02e, WHITE], vector: true},
    engines: [[-8, 3]], turret: [0, 0], lights: [[-9, 9]], fin: [-7, 6],
    plates: [[3.3, 3.4], [1.4, 4.3], [-0.5, 5.3], [-2.4, 6.2], [-4.2, 7.1]],
    hull(d, c) {
      const s = sym([[12, 0], [-9, 9.5], [-6, 3], [-8, 0]]);
      d.poly(s, {s: c.trim, lw: 3, sa: 0.25});   // the screen's bloom (the prototype's shadow blur)
      d.poly(s, {f: c.hull, fa: 0.85, s: c.trim, lw: 1.3});
      d.line(12, 0, -6, 3, c.trim, 0.6); d.line(12, 0, -6, -3, c.trim, 0.6);
    }},
];

/* The ten ships' keys, in the prototype's order (Dart to Vector). A key is the ship's name in lower case: game.json's Ship
   setting offers the names, and the tour 1 banner shows the key in capitals. */
export const SHIPS = DESIGNS.map(d => d.key);
const BY_KEY = Object.fromEntries(DESIGNS.map(d => [d.key, d]));

/* Random: the run's ship from its seed, through the looks generator (its own salt, so it is not the stars' first roll). */
const SHIP_SALT = 0x2545f491;
export const shipFor = seed => SHIPS[Math.floor(looks((seed ^ SHIP_SALT) | 0)() * SHIPS.length)];

/* The ship's colour for its glow (the field draws the glow as an image under the ship). */
export const glowOf = key => BY_KEY[key].c.glow;

/* Ships with depth (README 4.10 round 2, style B, photographic). The hull, its speed fins and armour plates (4.17) are painted once
   per ship, speed steps and plate pattern into a texture (paintHull) and turned with the ship, as the light is fixed to it; the turret's
   base likewise (paintTurret), turned with the ship too. The flame is one shared texture (paintFlame), stretched to each
   engine's flame. Each frame the field draws on its Graphics the nozzles (under the hull), then the nav lights and barrels,
   then over the turret's base its fire-rate lights. The Settings picture paints the same parts on its canvas. */

/* How far the hull's and the turret's paintings reach from their centres (ship units): their textures' half sizes. */
export const HULL_REACH = 16, TURRET_REACH = 5;
/* The flame's texture spans x from -FLAME_LEN to FLAME_PAD and y from -1 - FLAME_PAD to 1 + FLAME_PAD, for a flame of length
   1 and half width 1: the clear margin keeps the hot nozzle end from bleeding onto the tip where a GPU wraps the texture. */
export const FLAME_LEN = 1.1, FLAME_PAD = 0.1;

/* The upgrade steps the ship shows, each capped at K.steps (by the simulation's keys). */
function steps(up, K) {
  const u = k => Math.min(K.steps, up[k] || 0);
  return {spread: u('spread'), damage: u('damage'), pierce: u('pierce'), rate: u('fire'), speed: u('speed')};
}
/* The gun's colours: the dead gun (idea 45) is grey. */
const gunOf = (c, dead) => dead
  ? {outer: C.deadGunDk, inner: C.deadGun, tip: C.deadGun, base: C.deadGunDk, rim: C.deadGun, lights: C.deadGun}
  : {outer: c.vector ? c.trim : c.dark, inner: c.vector ? c.hull : mix(c.hull, WHITE, 0.3), tip: c.trim, base: c.vector ? c.hull : c.dark,
    rim: c.trim, lights: C.amber};

/* The name of ship key's hull painting with these upgrades and plate spots (scenes/armour.js plates(): 'plate' or 'mount'
   each, nose to tail; a spot past the list shows nothing): one texture each. */
export const hullName = (key, up, spots, K) => `${key}-${steps(up, K).speed}-${spots.map(p => (p === 'plate' ? 'p' : 'm')).join('')}`;

/* Where ship key's plate spot i is on the flank k (1 or -1), in ship units: [x, y]. */
export const plateSpot = (key, i, k) => { const [x, y] = BY_KEY[key].plates[i]; return [x, k * y]; };

/* Paints ship key's hull with its speed fins (idea 27) and its armour (README 4.17) on ctx, in ship units with the ship's centre
   at (0, 0) and its nose along +x, lit from K.shade.light: a plate pair at each spot of spots that is 'plate', a bare mount at
   each 'mount'. A: C.armour. pxu: canvas pixels per ship unit. */
export function paintHull(ctx, key, up, spots, K, A, pxu) {
  const v = BY_KEY[key], c = v.c, vec = !!c.vector, {speed} = steps(up, K);
  ctx.save(); ctx.lineJoin = 'round';
  const d = shadedPen(ctx, c, K.shade.light, K.shade, pxu)(0, 0, 0);
  for (let i = 0; i < speed; i++) for (const k of [1, -1]) {   // speed: fins at the rear
    const [fx, fy] = v.fin, b = i * K.fin * 0.6;
    d.poly([[fx + 1.5 - b, k * fy], [fx - 2.5 - b, k * (fy + 1.8 + i * 0.4)], [fx - 1.5 - b, k * fy * 0.85]],
      {f: vec ? null : c.dark, s: c.trim, lw: 0.6});
  }
  v.hull(d, c);
  spots.forEach((what, i) => {
    for (const k of [1, -1]) {
      const [x, y] = plateSpot(key, i, k);
      if (what === 'plate') paintPlate(ctx, key, x, y, K, A, pxu);
      else paintMount(ctx, d, x, y, A);
    }
  });
  ctx.restore();
}

/* A bare mount (a lost plate's) at (x, y) of pen d on ctx: a dark socket, a grey edge, two grey bolts. */
function paintMount(ctx, d, x, y, A) {
  const [pw, ph] = A.plate, M = A.mount;
  d.poly(rect(x - pw / 2, y - ph / 2, pw, ph), {f: ARMOUR.mount, s: ARMOUR.bolt, lw: M.edge});
  dots(ctx, x, y, pw * M.at, M.bolt, rgba(ARMOUR.boltDot, M.a));
}

/* Two dots of radius r and colour col, dx either side of (x, y) along the ship: a plate's rivets, a mount's bolts. */
function dots(ctx, x, y, dx, r, col) {
  ctx.fillStyle = col;
  for (const bx of [-dx, dx]) { ctx.beginPath(); ctx.arc(x + bx, y, r, 0, Math.PI * 2); ctx.fill(); }
}

/* An armour plate of ship key centred on (x, y) on ctx (ship units, nose along +x): pale metal with the ship's trim as its
   edge, two dark rivets and a thin white highlight along its top, lit as the hull. The field also paints one alone into a
   texture for the lock-on's sliding plate. A: C.armour. */
export function paintPlate(ctx, key, x, y, K, A, pxu) {
  const c = BY_KEY[key].c, [pw, ph] = A.plate, Rv = A.rivet, Sh = A.shine;
  ctx.save(); ctx.lineJoin = 'round';
  shadedPen(ctx, c, K.shade.light, K.shade, pxu)(0, 0, 0)
    .poly(rect(x - pw / 2, y - ph / 2, pw, ph), {f: ARMOUR.metal, s: c.trim, lw: A.edge});
  dots(ctx, x, y, pw * Rv.at, Rv.r, rgba(ARMOUR.rivet, Rv.a));
  const [ix, iy] = Sh.inset;
  ctx.fillStyle = rgba(ARMOUR.white, Sh.a);
  ctx.fillRect(x - pw / 2 + ix, y - ph / 2 + iy, pw - 2 * ix, Sh.w);
  ctx.restore();
}

/* The name of ship key's turret base painting: damage thickens it, and the dead gun is grey. */
export const turretName = (key, up, dead, K) => `${key}-${steps(up, K).damage}-${dead ? 1 : 0}`;

/* Paints ship key's turret base on ctx at (0, 0), in the hull's frame and light (ship units). */
export function paintTurret(ctx, key, up, dead, K, pxu) {
  const c = BY_KEY[key].c, B = K.barrel, gun = gunOf(c, dead);
  ctx.save();
  shadedPen(ctx, c, K.shade.light, K.shade, pxu)(0, 0, 0)
    .circ(0, 0, B.base + steps(up, K).damage * B.basePerDamage, {f: gun.base, s: gun.rim, lw: 0.8});
  ctx.restore();
}

/* Where ship key's turret sits, drawn at (x, y) with heading h. */
export const turretAt = (key, x, y, h) => pen(null, x, y, h).P(...BY_KEY[key].turret);

/* Paints the flame (idea 26) on ctx for a flame of length 1 and half width 1 from (0, 0) back along -x: an outer teardrop
   of the thruster colour fading to a deeper blue, and a white-hot core, added together. The field stretches it to each
   engine's flame; its bloom at the nozzle is the field's shared glow. */
export function paintFlame(ctx, K) {
  const F = K.shade.flame;
  const drop = (len, w) => {
    ctx.beginPath(); ctx.moveTo(0, -w);
    ctx.quadraticCurveTo(-len * 0.35, -w * 1.05, -len, 0); ctx.quadraticCurveTo(-len * 0.35, w * 1.05, 0, w); ctx.closePath();
  };
  const along = (len, stops) => {
    const g = ctx.createLinearGradient(0, 0, -len, 0);
    for (const [at, c, a] of stops) g.addColorStop(at, rgba(c, a));
    return g;
  };
  const [ol, ow, oa] = F.outer, [cl, cw] = F.core;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  drop(ol, ow); ctx.fillStyle = along(ol, [[0, SKY.thruster, oa], [0.5, mix(SKY.thruster, SKY.flameDeep, 0.4), 0.3], [1, SKY.flameDeep, 0]]); ctx.fill();
  drop(cl, cw); ctx.fillStyle = along(cl, [[0, WHITE, 1], [0.4, mix(SKY.thruster, WHITE, 0.7), 0.75], [1, SKY.thruster, 0]]); ctx.fill();
  ctx.restore();
}

/* Ship key's flames drawn at (x, y) with heading h: one per engine, [{x, y, L, w}], the nozzle's place, the flame's length
   and half width; none below a flame of 0.02. Longer with the move amount (flame, 0 to 1) and a little with speed steps; a
   flicker on play time t, none with reduced motion (still). */
export function flames(key, {x, y, h, flame, up, t, still}, K) {
  if (flame <= 0.02) return [];
  const v = BY_KEY[key], F = K.flame, speed = steps(up, K).speed, d = pen(null, x, y, h);
  return mirror(v.engines).map(([ex, ey]) => {
    const flick = still ? 1 : 1 - F.flicker / 2 + F.flicker * Math.abs(Math.sin(t * F.flickerSpeed + ey));
    return {...d.P(ex, ey), L: (F.base + F.burn * flame) * (1 + F.perSpeed * speed) * flick, w: F.w + F.wPerSpeed * speed};
  });
}

/* Draws ship key's engine nozzles on g (under the hull): a dark nozzle at each engine, its mouth lit while the flame burns.
   The vector ship has none. */
export function drawNozzles(g, key, {x, y, h, flame, up}, K) {
  const v = BY_KEY[key], c = v.c, Z = K.shade.nozzle;
  if (c.vector) return;
  const d = pen(g, x, y, h), w = K.flame.w + K.flame.wPerSpeed * steps(up, K).speed;
  const dark = mix(toned(c.dark, K.shade.tone), SKY.night, Z.dark), mouth = mix(SKY.thruster, WHITE, 0.5);
  for (const [ex, ey] of mirror(v.engines)) {
    d.poly(rect(ex - Z.back, ey - w * Z.w / 2, Z.len, w * Z.w), {f: dark});
    d.poly(rect(ex - Z.back, ey - w / 2, Z.mouth, w), {f: mouth, fa: Z.lit[0] + Z.lit[1] * Math.min(1, flame)});
  }
}

/* A small light (barrel tips, fire-rate lights) of colour col and radius r at (x, y) of pen d: a soft halo, the colour mixed
   towards white. */
function small(d, x, y, r, col, S) {
  d.glow(x, y, r * S.halo, mix(col, WHITE, S.haloMix), S.haloA);
  d.circ(x, y, r, {f: mix(col, WHITE, S.white)});
}

/* A barrel's line along +x of pen d from 0 to len, lw wide, round ended, lit from la (an angle in d's frame): a highlight on
   the light's side and a shadow on the other. The vector ship's bright lines get a faint wide bloom. */
function gunLine(d, len, col, lw, la, K, bloom) {
  const Ln = K.shade.line;
  if (bloom) d.line(0, 0, len, 0, col, lw + K.shade.vectorBlur, 0.3);
  d.line(0, 0, len, 0, col, lw); d.circ(0, 0, lw / 2, {f: col}); d.circ(len, 0, lw / 2, {f: col});
  if (lw < 0.9) return;
  const o = lw * 0.22 * (Math.sin(la) < 0 ? -1 : 1);
  d.line(0, o, len, o, WHITE, lw * Ln.w, Ln.a); d.line(0, -o, len, -o, SKY.night, lw * Ln.w, Ln.shadow);
}

/* Draws ship key's nav lights (idea 29) and barrels (ideas 25 and 27) on g at (x, y): h the nose's heading, aim the turret's
   angle (along the nose for the dead gun), up the upgrade counts, t play time (the nav lights blink in turn; with reduced
   motion, still, both hold lit). halo(x, y, r, c, a): an added soft glow, the nav lights' halo. */
export function drawGuns(g, key, {x, y, h, aim, up, t, still, dead}, K, halo) {
  const v = BY_KEY[key], c = v.c, d = pen(g, x, y, h), N = K.nav, Fl = K.shade.navFlare, on = Math.floor(t * N.blink) % 2;
  for (const [lx, ly] of v.lights) for (const [k, n] of [[1, 0], [-1, 1]]) {
    const lit = still || n === on ? 1 : 0.25, col = c.nav[n], p = d.P(lx, k * ly);
    halo(p.x, p.y, N.r, col, 0.5 * lit);
    if (lit > 0.5) {   // a small cross flare, square to the screen
      g.lineStyle(Fl.lw, mix(col, WHITE, 0.5), Fl.a);
      g.lineBetween(p.x - Fl.w, p.y, p.x + Fl.w, p.y); g.lineBetween(p.x, p.y - Fl.h, p.x, p.y + Fl.h);
    }
    g.fillStyle(col, 0.5 + 0.5 * lit); g.fillCircle(p.x, p.y, N.dot);
    g.fillStyle(WHITE, 0.4 + 0.5 * lit); g.fillCircle(p.x, p.y, N.dot * 0.45);
  }
  const u = steps(up, K), B = K.barrel, at = d.P(...v.turret), wd = B.w + u.damage * B.perDamage, gun = gunOf(c, dead);
  const light = h + K.shade.light, outer = gun.outer === c.dark ? toned(c.dark, K.shade.tone) : gun.outer;
  for (const {a, len, point} of barrels(u.spread, u.pierce, aim, B)) {
    const b = pen(g, at.x, at.y, a), la = light - a;
    gunLine(b, len, outer, wd + 0.8, la, K, !!c.vector && !dead);
    gunLine(b, len, gun.inner, wd, la, K, false);
    if (dead) {
      b.circ(len, 0, wd * 0.45, {f: gun.tip});
      if (point) b.poly([[len, -wd / 2], [len + point, 0], [len, wd / 2]], {f: gun.tip});
      continue;
    }
    small(b, len, 0, wd * 0.45, gun.tip, K.shade.small);
    if (point) {
      b.glow(len + point / 2, 0, Math.max(point, wd) / 2 * K.shade.small.halo, mix(gun.tip, WHITE, K.shade.small.haloMix), K.shade.small.haloA);
      b.poly([[len, -wd / 2], [len + point, 0], [len, wd / 2]], {f: mix(gun.tip, WHITE, K.shade.small.white)});
    }
  }
}

/* Draws ship key's fire-rate lights (idea 27) on g, over the turret's base: amber, grey on the dead gun. */
export function drawGunLights(g, key, {x, y, h, aim, up, dead}, K) {
  const c = BY_KEY[key].c, B = K.barrel, at = turretAt(key, x, y, h), tu = pen(g, at.x, at.y, aim), rate = steps(up, K).rate;
  for (let i = 0; i < rate; i++) {
    if (dead) tu.circ((i - 1) * B.lightGap, 0, B.light, {f: gunOf(c, true).lights});
    else small(tu, (i - 1) * B.lightGap, 0, B.light, C.amber, K.shade.small);
  }
}

/* The turret's barrels with spread and pierce steps (already capped at K.steps), aimed at aim: [{a, len, point}], a the
   barrel's angle, len its length, point the length of pierce's point past it (0: none). B: K.barrel. drawGuns() draws them
   and barrelTips() finds their tips from the same list, so the muzzle flash stays on the barrels. */
function barrels(spread, pierce, aim, B) {
  const n = 1 + spread, len = B.len + pierce * B.perPierce, point = pierce ? B.point + pierce * B.pointPerPierce : 0;
  // fanned evenly round the aim on purpose: the shots fly straight first (sim), the barrels stay as they were (README 4.15)
  return Array.from({length: n}, (_, i) => ({a: aim + (i - (n - 1) / 2) * B.spread, len, point}));
}

/* Where ship key's barrel tips are, drawn at (x, y) with heading h, turret angle aim and upgrade counts up, as drawGuns()
   draws them (past pierce's point): [{x, y, a}], a the barrel's angle. For the muzzle flash (README 4.12). */
export function barrelTips(key, {x, y, h, aim, up}, K) {
  const u = steps(up, K), at = turretAt(key, x, y, h);
  return barrels(u.spread, u.pierce, aim, K.barrel).map(({a, len, point}) =>
    ({x: at.x + Math.cos(a) * (len + point), y: at.y + Math.sin(a) * (len + point), a}));
}

/* A canvas version of the pen's Graphics (README 4.10, the Ship stepper): the few calls pen() and the per-frame drawing make, on a 2D
   canvas context, so the Settings picture draws from the same designs as the field. */
function canvasGraphics(ctx) {
  const path = (pts, close) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (close) ctx.closePath();
  };
  const arc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };
  return {
    fillStyle(c, a = 1) { ctx.fillStyle = rgba(c, a); },
    lineStyle(w, c, a = 1) { ctx.lineWidth = w; ctx.strokeStyle = rgba(c, a); },
    fillPoints(pts, close) { path(pts, close); ctx.fill(); },
    strokePoints(pts, close) { path(pts, close); ctx.stroke(); },
    fillCircle(x, y, r) { arc(x, y, r); ctx.fill(); },
    strokeCircle(x, y, r) { arc(x, y, r); ctx.stroke(); },
    lineBetween(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); },
  };
}

/* The Settings picture of ship key on a 2D canvas: nose up, still, no upgrades, the starting armour's plate pairs (README
   4.17), filling the canvas (ship units span about 26 across). Random is a "?" plate. K: C.ship, A: C.armour from
   ../tuning.js. */
export function drawShipPicture(cv, key, K, A) {
  const ctx = cv.getContext('2d'), s = Math.min(cv.width, cv.height) / 28;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(s, 0, 0, s, cv.width / 2, cv.height / 2);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (!BY_KEY[key]) {   // Random: a faint plate with a question mark (the prototype's)
    ctx.strokeStyle = rgba(C.amber, 0.35); ctx.lineWidth = 1.4;
    ctx.strokeRect(-6, -9, 12, 18);
    ctx.strokeStyle = rgba(C.amber, 1);
    ctx.stroke(new Path2D('M-3.5 -3.5 a3.5 3.5 0 1 1 3.5 3.5 v2.5'));
    ctx.fillStyle = rgba(C.amber, 1); ctx.beginPath(); ctx.arc(0, 6, 0.9, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // the same parts as the field, in its order, painted straight onto the canvas (s: canvas pixels per ship unit)
  const up = -Math.PI / 2, st = {x: 0, y: 0, h: up, aim: up, flame: 0, up: {}, t: 0, still: true, dead: false}, g = canvasGraphics(ctx);
  drawNozzles(g, key, st, K);
  ctx.save(); ctx.rotate(up); paintHull(ctx, key, {}, plates(T.armour, T.armour), K, A, s); ctx.restore();
  drawGuns(g, key, st, K, (x, y, r, c, a) => {   // the nav lights' halos, added
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
  });
  const at = turretAt(key, 0, 0, up);
  ctx.save(); ctx.translate(at.x, at.y); ctx.rotate(up); paintTurret(ctx, key, {}, false, K, s); ctx.restore();
  drawGunLights(g, key, st, K);
}
