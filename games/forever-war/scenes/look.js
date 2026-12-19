/* Long Tour: the look (README 4.7 and 10.6), the same as the KAPLAY build: a cold palette, shapes drawn in code, text in
   monospace. Colours as numbers for Phaser Graphics and as CSS strings for Phaser Text. The HTML card's colours are in
   frame.css (the same values). */
import {C as LOOK} from '../tuning.js';
import T from '../sim/tuning.js';

export const C = {
  space: 0x0e121a, star: 0xdce4f0, player: 0xf0ece2, amber: 0xffb02e, ink: 0x080a0e,
  enemy: 0x60d6c4, enemyDk: 0x1e5a54, shield: 0xaaf0ff, warn: 0xff5a5a,
  stasis: 0x6e50a0, stasisLine: 0xb496e6, text: 0xe8eaee, dim: 0x969eaa, card: 0x262c38,
  strike: 0xffb02e,   // strikes: the frame's amber, which stands out against the cold palette (README 4.8)
};
export const css = n => '#' + n.toString(16).padStart(6, '0');
/* A colour f of the way from a to b. */
export const mix = (a, b, f) => {
  const ch = (n, sh) => (n >> sh) & 255, m = sh => Math.round(ch(a, sh) + (ch(b, sh) - ch(a, sh)) * f);
  return (m(16) << 16) | (m(8) << 8) | m(0);
};
export const FONT = 'monospace';

/* A small seeded generator for looks only (stars, the screen shake, the skies): seeded from the run's seed, never the rules'
   streams. */
export function looks(seed) {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* Skies (README 4.9): the colours of the background. All dim and cold where they can be, and never the strikes' amber, the
   enemy shots' red or the enemy teal: the field drawing keeps their alphas low, so gameplay reads first. */
export const SKY = {
  stars: {redDwarf: 0xb0705c, orange: 0xc89a78, yellow: 0xd8cc9a, white: 0xdce2ee, blueGiant: 0x96b2e8},   // the star kinds' colours
  planets: [0x56657c, 0x665a72, 0x4c6462, 0x726a5e, 0x5a5048, 0x6a7484],
  nebulae: [0x3a5aa8, 0x5c46a4, 0x4e6a62],   // blue, violet, grey-green
  blueShift: 0x9cbcff,                       // the stars' colour at the start of travel (idea 80)
  thruster: 0xb8d0ff,
  drained: 0x7a64b0,                         // a stasis tour's sky is drained towards this violet (idea 78)
  // build 2 (README 4.9)
  collapsar: 0xd8e6ff,                       // the collapsar's ring of glowing matter: pale blue-white, never orange (idea 72)
  hole: 0x05070b,                            // its dark disc, darker than space
  wreck: 0x8a92a0,                           // drifting wreckage (idea 75)
  scorched: 0x1c1a1c,                        // the scorched planets are darkened towards this (idea 75)
  war: [0xf4f6fa, 0xb8d0ff],                 // the distant war's flashes and tracers: white and pale blue only (idea 76)
  edge: 0x141a24, limb: 0x8aa4c8,            // the planet edge: its dark body and the thin pale line of its air (idea 77)
};
export const TRAVEL_LINES = 8;   // travel lines in text.js; a system names one by index

/* The system of one tour (README 4.9): from the run's seed and the tour number through the looks generator, so the same seed
   always shows the same skies. Positions are fractions of the play area (0 to 1, outside it for the star's off-screen part),
   so a system keeps its place when the phone turns; sizes are world units. Sizes, counts and chances: C.sky in ../tuning.js.
     star:    {kind, x, y, r}       near an edge or a corner and partly off-screen, never behind the centre
     planets: [{x, y, r, color, ring, moon}]   0 to 3; a ring is a tilt, a moon {a, d, r} an angle, a distance and a radius
     nebulae: [{x, y, r, color, blobs: [{x, y, r}]}]   none in some tours, else one or two large soft clouds
     line:    the travel line's index (text.js TRAVEL)
   Build 2 (drawn after the ones above, so a seed keeps its build 1 skies):
     collapsar: {x, y}             the next collapsar, in the corner farthest from the star (not the HUD's)
     wreckage:  [{x, y, s, a, spin, vx, vy}]   shown from stage 1 (stage()); s a size, a an angle, v a drift in world units/s
     edge:      {side, depth, R} or null       the curved edge of a dark planet along one side (0 left, 1 right, 2 top,
                                               3 bottom), never the star's or the collapsar's; depth and R are fractions of
                                               the short side */
const tourSeed = (seed, tour) => seed + Math.imul(tour, 0x85ebca6b);   // one tour's looks seed

export function system(seed, tour) {
  const rnd = looks(tourSeed(seed, tour) | 0), K = LOOK.sky;
  const pick = list => list[Math.floor(rnd() * list.length)];
  const between = (a, b) => a + rnd() * (b - a);

  const kind = pick(Object.keys(SKY.stars)), r = K.starR[kind];
  // a side (0 left, 1 right, 2 top, 3 bottom) and a place along it, near a corner or along the edge
  const side = Math.floor(rnd() * 4), along = rnd() < K.cornerChance ? between(0, 0.15) + (rnd() < 0.5 ? 0 : 0.85) : between(0.15, 0.85);
  const out = between(...K.starOut);
  const star = {kind, r,
    x: side === 0 ? -out : side === 1 ? 1 + out : along,
    y: side === 2 ? -out : side === 3 ? 1 + out : along};

  const planets = [];
  for (let i = 0, n = Math.floor(rnd() * (K.planetsMax + 1)); i < n; i++) {
    let x, y;
    do { x = between(0.08, 0.92); y = between(0.08, 0.92); } while (Math.hypot(x - 0.5, y - 0.5) < K.centreClear);   // clear of the centre
    planets.push({x, y, r: between(...K.planetR), color: pick(SKY.planets),
      ring: rnd() < K.ringChance ? between(-0.6, 0.6) : null,
      moon: rnd() < K.moonChance ? {a: between(0, 6.28), d: between(1.8, 2.8), r: between(1, 2)} : null});
  }

  const nebulae = [];
  for (let i = 0, n = rnd() < K.noNebulaChance ? 0 : 1 + Math.floor(rnd() * K.nebulaeMax); i < n; i++) {
    const x = between(0, 1), y = between(0, 1), nr = between(...K.nebulaR);
    nebulae.push({x, y, r: nr, color: pick(SKY.nebulae),
      blobs: Array.from({length: 5}, () => ({x: between(-0.5, 0.5) * nr, y: between(-0.5, 0.5) * nr, r: between(0.4, 0.8) * nr}))});
  }

  const line = Math.floor(rnd() * TRAVEL_LINES);

  // the collapsar: the corner farthest from the star, never the top left, where the HUD is (then the next farthest)
  let cx = star.x < 0.5 ? 1 : 0, cy = star.y < 0.5 ? 1 : 0;
  if (!cx && !cy) { if (Math.abs(star.x - 0.5) > Math.abs(star.y - 0.5)) cy = 1; else cx = 1; }
  const inset = K.collapsar.inset;
  const collapsar = {x: cx ? 1 - inset : inset, y: cy ? 1 - inset : inset};

  const wreckage = Array.from({length: Math.round(between(...K.wreck.count))}, () => {
    const ang = between(0, 6.28), v = between(...K.wreck.drift);
    return {x: rnd(), y: rnd(), s: between(...K.wreck.size), a: between(0, 6.28), spin: between(-K.wreck.spin, K.wreck.spin),
      vx: Math.cos(ang) * v, vy: Math.sin(ang) * v};
  });

  let edge = null;
  if (rnd() < K.edge.chance) {
    // never the star's side, nor one the collapsar's corner touches (the edge is drawn over it)
    const sides = [0, 1, 2, 3].filter(sd => sd !== side && sd !== (cx ? 1 : 0) && sd !== (cy ? 3 : 2));
    edge = {side: pick(sides), depth: between(...K.edge.depth), R: between(...K.edge.R)};
  }

  return {star, planets, nebulae, line, collapsar, wreckage, edge};
}

/* How far the sky has aged (idea 75), at the enemy traits' years: 0 calm, 1 drifting wreckage from the shielded enemies' years,
   2 scorched dark planets and debris rings from the splitters'. */
export const stage = years => years >= T.unlock.splitter ? 2 : years >= T.unlock.shielded ? 1 : 0;

/* The distant war (idea 76) at one moment of a tour: the tour's time is cut into slots (C.sky.war.slot seconds), and each slot
   holds at most one far-off fight, here if roll is below that tour's chance (the field drawing decides, from the years).
     {roll, kind: 'flash' or 'tracer', x, y (fractions of the play area), a (a tracer's angle), at (when in the slot, 0 to 1),
      color (an index into SKY.war)} */
export function war(seed, tour, slot) {
  const rnd = looks((tourSeed(seed, tour) + Math.imul(slot + 1, 0xc2b2ae35)) | 0);
  return {roll: rnd(), kind: rnd() < 0.55 ? 'flash' : 'tracer', x: rnd(), y: rnd(), a: rnd() * 6.28, at: rnd(),
    color: Math.floor(rnd() * SKY.war.length)};
}
