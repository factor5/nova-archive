/* Long Tour: the player's ship (README 4.10). Looks only: nothing here changes a rule, and the hit circle stays the
   simulation's (radius 9); a drawing may reach a little past it. The ten designs come from the throwaway prototype on the
   branch prototype/long-tour-ship. A run flies one ship: Random picks it from the run's seed through the looks generator
   (shipFor), so the same seed always flies the same ship.

   Ship units are world units, nose along +x, the hit circle radius 9. Each design has its colours (c), the hull drawing,
   and the places the extras hang from: engines and nav lights (top half, mirrored), the turret, the fins' root (rear x, half
   width) and two armour plate spots (top half, mirrored). Sizes of the extras (flame, barrels, fins, plates, glow, blink)
   are in ../tuning.js (C.ship); first guesses for the author's playtests, not tested. Phaser is never imported here: the
   field passes in its Graphics, drawn on with the shared pen (pen.js). */
import {C, SKY, looks, mix} from './look.js';
import {pen} from './pen.js';

const WHITE = 0xffffff;
/* Mirror a top half (points from the nose round to the tail, y >= 0) into a whole outline. */
const sym = top => [...top, ...top.slice().reverse().filter(([, y]) => y !== 0).map(([x, y]) => [x, -y])];
const mirror = pts => pts.flatMap(([x, y]) => y ? [[x, y], [x, -y]] : [[x, y]]);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

const DESIGNS = [
  {key: 'dart',   // slim arrowhead, off-white, amber spine
    c: {hull: 0xf0ece2, dark: 0x9a968e, trim: 0xffb02e, glass: 0x24303f, glow: 0xffb02e, nav: [0xffb02e, WHITE]},
    engines: [[-8, 3]], turret: [0, 0], lights: [[-8, 8]], fin: [-7, 6], plates: [[2, 3.6], [-3, 5.8]],
    hull(d, c) {
      d.poly(sym([[12, 0], [4, 2.6], [-4, 6.5], [-8, 8.5], [-9.5, 8], [-8, 3], [-9, 0]]), {f: c.hull, s: c.dark, lw: 0.8});
      d.line(10, 0, -8, 0, c.trim, 1.2); d.ell(5, 0, 2.8, 1.4, {f: c.glass});
    }},
  {key: 'delta',   // wide triangle wing, gunmetal, pale edge
    c: {hull: 0x5a6474, dark: 0x2e3540, trim: 0xd8dde6, glass: 0xb8d0ff, glow: 0xb8d0ff, nav: [0xffb02e, WHITE]},
    engines: [[-7, 4]], turret: [-1, 0], lights: [[-8.5, 11]], fin: [-6, 4], plates: [[-1, 4], [-5, 7]],
    hull(d, c) {
      d.poly(sym([[12, 0], [-8.5, 11.5], [-9.5, 10], [-7, 4], [-8, 0]]), {f: c.hull, s: c.trim, lw: 1});
      d.line(11, 0, -6, 0, c.dark, 2); d.ell(5, 0, 2.6, 1.3, {f: c.glass});
    }},
  {key: 'wedge',   // the stealth wedge: dark and faceted, pale blue lines
    c: {hull: 0x2c323c, dark: 0x1a1e25, trim: 0xa8c4ec, glass: 0xa8c4ec, glow: 0x9cc4ff, nav: [WHITE, WHITE]},
    engines: [[-8, 2.5]], turret: [0, 0], lights: [[-9, 9.5]], fin: [-6, 7], plates: [[1, 4], [-4, 6.5]],
    hull(d, c) {
      d.poly(sym([[12, 0], [-3, 8], [-10, 10], [-7, 4], [-9, 0]]), {f: c.hull, s: c.trim, lw: 1});
      d.line(12, 0, -3, 4.5, c.trim, 0.6, 0.7); d.line(12, 0, -3, -4.5, c.trim, 0.6, 0.7); d.line(-3, 4.5, -3, -4.5, c.trim, 0.6, 0.7);
      d.poly([[7, 0], [3, 1.6], [3, -1.6]], {f: c.glass});
    }},
  {key: 'twin',   // twin hull: two pods on a wing, pale blue-white
    c: {hull: 0xdfe8f4, dark: 0x7a8aa0, trim: 0xffb02e, glass: 0x24303f, glow: 0xb8d0ff, nav: [0xffb02e, WHITE]},
    engines: [[-10, 6]], turret: [1, 0], lights: [[10, 6]], fin: [-8, 9], plates: [[3, 9], [-3, 9]],
    hull(d, c) {
      d.poly(rect(-6, -6, 9, 12), {f: c.dark});
      for (const y of [6, -6]) d.ell(0, y, 10, 2.8, {f: c.hull, s: c.dark, lw: 0.8});
      d.ell(3, 0, 5, 2.4, {f: c.hull, s: c.dark, lw: 0.8}); d.ell(5, 0, 2, 1.2, {f: c.glass});
      d.line(9, 6, 7, 6, c.trim, 1.4); d.line(9, -6, 7, -6, c.trim, 1.4);
    }},
  {key: 'needle',   // needle and ring: a long spine with a ring across it, white
    c: {hull: 0xeef2f8, dark: 0x8c98aa, trim: 0xffb02e, glass: 0x24303f, glow: WHITE, nav: [0xffb02e, WHITE]},
    engines: [[-11, 0]], turret: [5, 0], lights: [[-3, 9]], fin: [-9, 2], plates: [[1, 1.8], [-6, 1.8]],
    hull(d, c) {
      d.poly([[13, 0], [9, 1.6], [-10, 1.8], [-10, -1.8], [9, -1.6]], {f: c.hull, s: c.dark, lw: 0.7});
      d.poly(rect(-4.5, -9, 3, 18), {f: c.dark}); d.poly(rect(-4, -8.5, 2, 17), {f: c.hull});
      d.line(-3, 1.8, -3, -1.8, c.trim, 2); d.ell(10, 0, 1.6, 0.9, {f: c.glass});
    }},
  {key: 'gunship',   // heavy gunship: boxy, bone with amber hazard stripes
    c: {hull: 0xd6cbb0, dark: 0x6e6658, trim: 0xffb02e, glass: 0x1e2630, glow: 0xffb02e, nav: [0xffb02e, WHITE]},
    engines: [[-10, 4.5]], turret: [-1, 0], lights: [[-9, 9]], fin: [-9, 9], plates: [[3, 6.2], [-3, 9.2]],
    hull(d, c) {
      d.poly(sym([[11, 0], [11, 3], [6, 5], [6, 9], [-8, 9], [-10, 6], [-10, 0]]), {f: c.hull, s: c.dark, lw: 1});
      // the stripes on the flanks, kept inside the hull (the prototype clipped them; Graphics cannot)
      for (let x = -7.6; x + 2 <= 6; x += 2.4) for (const k of [1, -1]) d.line(x + 1 / 3, 9 * k, x + 2, 6.5 * k, c.trim, 0.9);
      d.poly(rect(6.5, -1.6, 3, 3.2), {f: c.glass});
    }},
  {key: 'swept',   // forward-swept: a slim body, wings swept forward, amber tips
    c: {hull: 0xf0ece2, dark: 0x8a867e, trim: 0xffb02e, glass: 0x24303f, glow: 0xffb02e, nav: [0xffb02e, WHITE]},
    engines: [[-9, 1.8]], turret: [3, 0], lights: [[3, 10.5]], fin: [-8, 3], plates: [[6, 2.2], [-2, 2.6]],
    hull(d, c) {
      for (const k of [1, -1]) {
        d.poly([[-6, 2 * k], [2.5, 11 * k], [0, 11.5 * k], [-9, 3 * k]], {f: c.hull, s: c.dark, lw: 0.8});
        d.line(2.5, 11 * k, 0.5, 11.4 * k, c.trim, 1.4);
      }
      d.poly(sym([[12, 0], [7, 2], [-9, 2.2], [-10, 0]]), {f: c.hull, s: c.dark, lw: 0.8}); d.ell(7, 0, 2.4, 1.1, {f: c.glass});
    }},
  {key: 'crescent',   // a curved wing with a nose bump, pale blue
    c: {hull: 0xa8c4e8, dark: 0x4a6080, trim: WHITE, glass: 0x1e2a3a, glow: 0xb8d0ff, nav: [0xffb02e, WHITE]},
    engines: [[-4.5, 3]], turret: [2, 0], lights: [[-8, 11]], fin: [-5, 6], plates: [[0, 5.5], [-4, 8.5]],
    hull(d, c) {
      d.poly(sym([[11, 0], [8, 2.5], [4, 4.5], [-1, 7.5], [-6, 11], [-8.5, 11.5], [-6, 7], [-4, 3], [-5, 0]]), {f: c.hull, s: c.trim, lw: 0.9});
      d.ell(6, 0, 2.4, 1.3, {f: c.glass});
    }},
  {key: 'pod',   // pod and prow: a round armoured pod, a long prow, gunmetal and white
    c: {hull: 0x4c5666, dark: 0x262c36, trim: 0xe8ecf2, glass: 0xb8d0ff, glow: 0xffb02e, nav: [0xffb02e, WHITE]},
    engines: [[-8, 3.5]], turret: [-1, 0], lights: [[-5, 7.8]], fin: [-6, 6], plates: [[3, 7.4], [-3, 7.8]],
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
    engines: [[-8, 3]], turret: [0, 0], lights: [[-9, 9]], fin: [-7, 6], plates: [[2, 4], [-3, 6.5]],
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

/* Draw ship key on g at (x, y). h: the nose's heading; aim: the turret's angle; flame: 0 to 1 (the move amount, or travel's
   braking); up: upgrade counts by the simulation's keys; t: play time (the flame's flicker and the nav lights' blink);
   still: reduced motion (no flicker, the nav lights hold still); dead: a stasis tour's dead gun (the turret points along
   the nose, grey). K: C.ship from ../tuning.js. */
export function drawShip(g, key, {x, y, h, aim, flame, up, t, still, dead}, K) {
  const v = BY_KEY[key], c = v.c, vec = !!c.vector;
  const u = k => Math.min(K.steps, up[k] || 0);   // each upgrade shows up to K.steps steps, then stops growing
  const spread = u('spread'), damage = u('damage'), pierce = u('pierce'), rate = u('fire'), speed = u('speed'), armour = u('armour');
  const d = pen(g, x, y, h);

  // the thruster (idea 26): longer with the move amount and a little with speed upgrades; a flicker, none with reduced motion
  const F = K.flame;
  if (flame > 0.02) for (const [ex, ey] of mirror(v.engines)) {
    const flick = still ? 1 : 1 - F.flicker / 2 + F.flicker * Math.abs(Math.sin(t * F.flickerSpeed + ey));
    const L = (F.base + F.burn * flame) * (1 + F.perSpeed * speed) * flick, w = F.w + F.wPerSpeed * speed;
    d.poly([[ex, ey - w], [ex - L, ey], [ex, ey + w]], {f: SKY.thruster, fa: 0.7});
    d.poly([[ex, ey - w * 0.5], [ex - L * 0.55, ey], [ex, ey + w * 0.5]], {f: WHITE, fa: 0.9});
  }
  // speed (idea 27): fins at the rear
  for (let i = 0; i < speed; i++) for (const k of [1, -1]) {
    const [fx, fy] = v.fin, b = i * K.fin * 0.6;
    d.poly([[fx + 1.5 - b, k * fy], [fx - 2.5 - b, k * (fy + 1.8 + i * 0.4)], [fx - 1.5 - b, k * fy * 0.85]],
      {f: vec ? null : c.dark, s: c.trim, lw: 0.6});
  }
  v.hull(d, c);
  // armour (idea 27): plates on the flanks
  const plate = mix(c.hull, WHITE, 0.25), [pw, ph] = K.plate;
  for (let i = 0; i < armour; i++) {
    const [px, py] = v.plates[Math.min(i, 1)], dx = i === 2 ? -K.plateBack : 0;   // the third sits behind the second
    for (const k of [1, -1]) d.poly(rect(px + dx - pw / 2, k * py - ph / 2, pw, ph), {f: vec ? null : plate, s: c.trim, lw: 0.6});
  }
  // nav lights (idea 29): at the tips, blinking in turn; with reduced motion both hold still, lit
  const N = K.nav, on = Math.floor(t * N.blink) % 2;
  for (const [lx, ly] of v.lights) for (const [k, n] of [[1, 0], [-1, 1]]) {
    const lit = still || n === on ? 1 : 0.25, col = c.nav[n];
    d.circ(lx, k * ly, N.r, {f: col, fa: 0.22 * lit}); d.circ(lx, k * ly, N.r * 0.6, {f: col, fa: 0.35 * lit});
    d.circ(lx, k * ly, N.dot, {f: col, fa: 0.5 + 0.5 * lit});
  }
  // the turret (ideas 25 and 27): it aims; spread adds barrels, damage thickens them and the turret, pierce lengthens them
  // with a point, fire rate adds amber lights. The dead gun (idea 45) is grey and points along the nose (aim is h then).
  const B = K.barrel, at = d.P(...v.turret), wd = B.w + damage * B.perDamage;
  const gun = dead ? {outer: C.deadGunDk, inner: C.deadGun, tip: C.deadGun, base: C.deadGunDk, rim: C.deadGun, lights: C.deadGun}
    : {outer: vec ? c.trim : c.dark, inner: vec ? c.hull : mix(c.hull, WHITE, 0.3), tip: c.trim, base: vec ? c.hull : c.dark,
      rim: c.trim, lights: C.amber};
  for (const {a, len, point} of barrels(spread, pierce, aim, B)) {
    const b = pen(g, at.x, at.y, a);
    b.line(0, 0, len, 0, gun.outer, wd + 0.8); b.line(0, 0, len, 0, gun.inner, wd); b.circ(len, 0, wd * 0.45, {f: gun.tip});
    if (point) b.poly([[len, -wd / 2], [len + point, 0], [len, wd / 2]], {f: gun.tip});
  }
  const turret = pen(g, at.x, at.y, aim);
  turret.circ(0, 0, B.base + damage * B.basePerDamage, {f: gun.base, s: gun.rim, lw: 0.8});
  for (let i = 0; i < rate; i++) turret.circ((i - 1) * B.lightGap, 0, B.light, {f: gun.lights});
}

/* The turret's barrels with spread and pierce steps (already capped at K.steps), aimed at aim: [{a, len, point}], a the
   barrel's angle, len its length, point the length of pierce's point past it (0: none). B: K.barrel. drawShip() draws them
   and barrelTips() finds their tips from the same list, so the muzzle flash stays on the barrels. */
function barrels(spread, pierce, aim, B) {
  const n = 1 + spread, len = B.len + pierce * B.perPierce, point = pierce ? B.point + pierce * B.pointPerPierce : 0;
  // fanned evenly round the aim on purpose: the shots fly straight first (sim), the barrels stay as they were (README 4.15)
  return Array.from({length: n}, (_, i) => ({a: aim + (i - (n - 1) / 2) * B.spread, len, point}));
}

/* Where ship key's barrel tips are, drawn at (x, y) with heading h, turret angle aim and upgrade counts up, as drawShip()
   draws them (past pierce's point): [{x, y, a}], a the barrel's angle. For the muzzle flash (README 4.12). */
export function barrelTips(key, {x, y, h, aim, up}, K) {
  const u = k => Math.min(K.steps, up[k] || 0), at = pen(null, x, y, h).P(...BY_KEY[key].turret);
  return barrels(u('spread'), u('pierce'), aim, K.barrel).map(({a, len, point}) =>
    ({x: at.x + Math.cos(a) * (len + point), y: at.y + Math.sin(a) * (len + point), a}));
}

/* A canvas version of the pen's Graphics (README 4.10, the Ship stepper): the few calls pen() and drawShip() make, on a 2D
   canvas context, so the Settings picture draws from the same designs as the field. */
const css = (c, a) => `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${a})`;
function canvasGraphics(ctx) {
  const path = (pts, close) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (close) ctx.closePath();
  };
  const arc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };
  return {
    fillStyle(c, a = 1) { ctx.fillStyle = css(c, a); },
    lineStyle(w, c, a = 1) { ctx.lineWidth = w; ctx.strokeStyle = css(c, a); },
    fillPoints(pts, close) { path(pts, close); ctx.fill(); },
    strokePoints(pts, close) { path(pts, close); ctx.stroke(); },
    fillCircle(x, y, r) { arc(x, y, r); ctx.fill(); },
    strokeCircle(x, y, r) { arc(x, y, r); ctx.stroke(); },
    lineBetween(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); },
  };
}

/* The Settings picture of ship key on a 2D canvas: nose up, still, no upgrades, filling the canvas (ship units span about
   26 across). Random is a "?" plate. K: C.ship from ../tuning.js. */
export function drawShipPicture(cv, key, K) {
  const ctx = cv.getContext('2d'), s = Math.min(cv.width, cv.height) / 28;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(s, 0, 0, s, cv.width / 2, cv.height / 2);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (!BY_KEY[key]) {   // Random: a faint plate with a question mark (the prototype's)
    ctx.strokeStyle = css(C.amber, 0.35); ctx.lineWidth = 1.4;
    ctx.strokeRect(-6, -9, 12, 18);
    ctx.strokeStyle = css(C.amber, 1);
    ctx.stroke(new Path2D('M-3.5 -3.5 a3.5 3.5 0 1 1 3.5 3.5 v2.5'));
    ctx.fillStyle = css(C.amber, 1); ctx.beginPath(); ctx.arc(0, 6, 0.9, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const up = -Math.PI / 2;
  drawShip(canvasGraphics(ctx), key, {x: 0, y: 0, h: up, aim: up, flame: 0, up: {}, t: 0, still: true, dead: false}, K);
}
