/* Long Tour: the look (README 4.7 and 10.6), the same as the KAPLAY build: a cold palette, shapes drawn in code, the HUD's
   text in the frame's stencil capitals (README 4.16). Colours as numbers for Phaser Graphics and as CSS strings for Phaser Text. The HTML card's colours are in
   frame.css (the same values). */
import {C as LOOK} from '../tuning.js';
import T from '../sim/tuning.js';

export const C = {
  space: 0x0e121a, star: 0xdce4f0, player: 0xf0ece2, amber: 0xffb02e, ink: 0x080a0e,
  warn: 0xff5a5a,   // the enemy shots and the ranged enemy's warning; the enemies' own colours are ENEMY below
  stasis: 0x6e50a0, stasisLine: 0xb496e6, text: 0xe8eaee, dim: 0x969eaa, card: 0x262c38,
  strike: 0xffb02e,   // strikes: the frame's amber, which stands out against the cold palette (README 4.8)
  /* A strike's colour, one per strike (README 4.8, look): muted warm and plasma tones round the amber, never the enemy
     teal nor the enemy shots' bright red. Its glows, fire and smoke are tinted from it (the smoke darkened towards space). */
  blasts: [0xffb02e, 0xe0803e, 0xe6c47a, 0xd47a6a, 0xc8a0d8],   // amber, burnt orange, pale gold, dusty rose, pale lilac
  blastHot: 0xfff4e0,  // white-hot: every strike's flash, and its fire puffs as they start
  deadGun: 0x8a909a, deadGunDk: 0x4a4f58,   // the ship's dead gun in a stasis tour (README 4.10, idea 45): grey
};
/* The enemies' colours (README 4.11, idea 53), the same in every family: body, its dark, and the glowing core, at each of
   the drift's years (C.enemy.drift in ../tuning.js), blended in between. hi is how far the body's highlight is mixed to
   white. Never the ship's or the strikes' amber; red (C.warn) only for the ranged warning and the enemy shots. */
export const ENEMY = {
  stops: [{body: 0x60d6c4, dk: 0x1e5a54, core: 0xaaf0ff},    // teal, today's
    {body: 0x5cc4ee, dk: 0x1a4766, core: 0xd0f6ff},          // cyan
    {body: 0xb8acff, dk: 0x3a3070, core: 0xffffff}],         // white-violet
  hi: 0.45,
};
/* The player's shots (README 4.12, style A): the colour ramp by the count of shot upgrades, 0 to C.shot.rampMax in
   ../tuning.js: today's amber, gold, pale gold, white-hot. Never the enemy teal (nor its drift), the enemy shots' red or the
   stasis violet. white: what the core is mixed towards, and the pierce tip. */
export const SHOT = {
  ramp: [C.amber, 0xffbc38, 0xffc846, 0xffd45e, 0xffdf80, 0xffe9a8, 0xfff3d0],
  white: 0xffffff,
};
/* Enemy deaths (README 4.14, style B): the burst and the ring take the enemy's own drifting colours (ENEMY) with a white core,
   never the ship's amber nor the enemy shots' red. ring: how far the ring's core colour is mixed towards white. */
export const DEATH = {white: 0xffffff, ring: 0.3};
/* Armour on the ship (README 4.17, style A, hard metal): the plates' pale metal (edged in the ship's trim), a bare mount's dark
   socket, its grey edge and bolts; the shimmer's pale amber (never the enemies' teal, whose shields are teal hex bubbles); a
   broken pair's flash fades from white to flashEdge, and its streaks cool from white to sparkCool. */
export const ARMOUR = {
  metal: 0xd8dce2, mount: 0x1a1e25, bolt: 0x4a505a, boltDot: 0x8a909a, rivet: 0x05070b, white: 0xffffff,
  shimmer: 0xffd890, flashEdge: 0xffc070, sparkCool: 0xffa030,
};
/* The HUD's colours (README 4.16, style B): the bar's amber, stasis violet and late white come from C; the stencil font is the
   frame's (frame.css). */
export const HUD = {
  track: 0x07090d, trackA: 0.85, notch: 0x07090d, plate: 0x1a1f27, deadPlate: 0x1d2128, dead: 0x5a616c, heart: 0xff3c3c,
  font: "'Stencil','Impact','Arial Narrow Bold','Arial Black',sans-serif",
};
export const css = n => '#' + n.toString(16).padStart(6, '0');
/* A colour f of the way from a to b. */
export const mix = (a, b, f) => {
  const ch = (n, sh) => (n >> sh) & 255, m = sh => Math.round(ch(a, sh) + (ch(b, sh) - ch(a, sh)) * f);
  return (m(16) << 16) | (m(8) << 8) | m(0);
};
/* A colour toned down: mixed f of the way towards its own grey (the same hue, less saturated; README 4.9 round 3). */
export const toned = (c, f) => {
  const l = Math.round(0.3 * (c >> 16 & 255) + 0.59 * (c >> 8 & 255) + 0.11 * (c & 255));
  return mix(c, (l << 16) | (l << 8) | l, f);
};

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

/* Skies (README 4.9, round 2): the colours of the background. Colourful but behind: rich colours, kept darker than gameplay by
   a dark veil over the whole sky (C.sky.veil in ../tuning.js). The enemy teal is never here; amber, orange and red only muted
   and darker (stars, fire), never the strikes' full amber nor the enemy shots' bright red. */
export const SKY = {
  stars: {redDwarf: 0xc8553d, orange: 0xd98a4a, yellow: 0xf0d88a, white: 0xeef3ff, blueGiant: 0x80b0ff},   // the star kinds' colours
  planets: [0x3f7cc4, 0x8a5cc8, 0xb8743e, 0x6e9a3e, 0xc46a8a, 0xd0b070, 0x4a9ad0, 0xa04a4a],
  nebulae: [0x3a5aff, 0x9a3ad0, 0xd04a8a, 0x2a7ad0],   // blue, violet, magenta, deep blue
  blueShift: 0x9cbcff,                       // the stars' colour at the start of travel (idea 80)
  redShift: 0xff3a3a,                        // the tint over the field as the jump card shows (idea 80)
  thruster: 0xb8d0ff,                        // the ship's flame (README 4.10)
  flameDeep: 0x6f8fff,                       // the deeper blue the flame's outer teardrop fades to (4.10 round 2)
  drained: 0x7a64b0,                         // a stasis tour's sky is drained towards this violet (idea 78)
  light: 0xffffff, night: 0x05070b,          // a lit body's highlight, and its night side
  // build 2 (README 4.9)
  collapsar: 0xe6f0ff, collapsarHot: 0x9cc4ff,   // the collapsar's ring of glowing matter and its glow: blue-white, never orange (idea 72)
  hole: 0x000000,                            // its dark disc, darker than space
  wreck: 0x9aa6b8, wreckEdge: 0xdfe6f0,      // drifting wreckage and its lit edge (idea 75)
  scorched: 0x1c1a1c,                        // the scorched planets are darkened towards this (idea 75)
  fire: 0xc8582a,                            // a burning planet's cracks and glow: muted, darker than the strikes' amber (idea 75)
  war: [0xffffff, 0xb8d0ff],                 // the distant war's flashes and tracers: white and pale blue only (idea 76)
  limb: 0xa8d0ff,                            // the planet edge's pale line of air (idea 77)
  base: 0x222a36, steel: 0x3a4656, baseLine: 0x8aa0bc,   // a base's edge: its body, its panels and masts, its rim (idea 77)
  baseLights: [0xcfe0ff, 0xffffff],          // its slow lights: pale blue and white, never amber
};
/* The joystick's colours (README 4.18, variant B, the thruster): the ship's flame, the landing rings' blue-white, and the violet a
   stasis tour turns them towards. */
export const JOYSTICK = {main: SKY.thruster, deep: SKY.flameDeep, land: SKY.collapsarHot, stasis: C.stasisLine};
export const TRAVEL_LINES = 8;   // travel lines in text.js; a system names one by index

/* The system of one tour (README 4.9): from the run's seed and the tour number through the looks generator, so the same seed
   always shows the same skies. Positions are fractions of the play area (0 to 1, outside it for the star's off-screen part),
   so a system keeps its place when the phone turns; sizes are world units. Sizes, counts and chances: C.sky in ../tuning.js.
     star:    {kind, x, y, r}       near an edge or a corner and partly off-screen, never behind the centre
     planets: [{x, y, r, color, ring, moon, burn}]   0 to 3; a ring is a tilt, a moon {a, d, r} an angle, a distance and a
                                   radius; burn (0 to 1) whether it burns once the sky is scorched (below C.sky.burn)
     nebulae: [{x, y, r, color, blobs: [{x, y, r}]}]   none in some tours, else one or two large soft clouds
     line:    the travel line's index (text.js TRAVEL)
   Build 2 (round 2 changed the rolls, so every seed shows new skies since then; a seed still always shows the same ones):
     collapsar: {x, y}             the next collapsar, in the corner farthest from the star (not the HUD's)
     wreckage:  [{x, y, s, a, spin, vx, vy}]   shown from stage 1 (stage()); s a size, a an angle, v a drift in world units/s
     edge:      {kind, side, depth, R, color, lights} or null   a planet's or a base's edge along one side (0 left, 1 right,
                                               2 top, 3 bottom), never the star's or the collapsar's; depth and R are fractions
                                               of the short side; lights a base's (0 to 1 each, its masts' heights and blinks)
   Round 2:
     big:       {x, y, r, color, ring, burn} or null   one big planet, partly off the field on the side away from the star,
                                               on the near depth */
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
      moon: rnd() < K.moonChance ? {a: between(0, 6.28), d: between(1.8, 2.8), r: between(...K.moonR)} : null, burn: rnd()});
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
  const edgeRoll = rnd(), edgeKind = edgeRoll < K.edge.planet ? 'planet' : edgeRoll < K.edge.planet + K.edge.base ? 'base' : null;
  if (edgeKind) {   // a planet's or a base's edge, never both
    // never the star's side, nor one the collapsar's corner touches (the edge is drawn over it)
    const sides = [0, 1, 2, 3].filter(sd => sd !== side && sd !== (cx ? 1 : 0) && sd !== (cy ? 3 : 2));
    edge = {kind: edgeKind, side: pick(sides), depth: between(...K.edge.depth), R: between(...K.edge.R), color: pick(SKY.planets),
      lights: Array.from({length: K.edge.lights}, () => rnd())};
  }

  // one big planet in some systems: in the half away from the star, partly off the field
  const big = rnd() < K.big.chance ? {
    x: star.x < 0.5 ? between(0.75, 1.05) : between(-0.05, 0.25), y: star.y < 0.5 ? between(0.6, 0.85) : between(0.15, 0.4),
    r: between(...K.big.r), color: pick(SKY.planets), ring: rnd() < K.big.ringChance ? between(-0.5, 0.5) : null, burn: rnd()} : null;

  return {star, planets, nebulae, line, collapsar, wreckage, edge, big};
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
