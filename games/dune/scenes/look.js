/* Spice Run: the colours, and the plain shapes drawn on a Graphics (README 12.6); the items on the sand and the HUD's buttons have
   pictures of their own (itemart.js, hudart.js). Phaser is never imported: the scenes pass in their Graphics. Same colours
   as the KAPLAY game; danger is shown by shape and motion, not only colour (worm rings, the storm's moving dust, LOUD label). */
const rgb = (r, g, b) => (r << 16) | (g << 8) | b;

export const COL = {
  ink: rgb(43, 28, 16),
  gold: rgb(255, 196, 120),
  // the sand's lit and shaded sides are worked out from the level's colour (SAND below, scenes/light.js) toward these: a pale
  // sunlit cream, a deep warm brown and a touch of cool violet in the shade; the details painted into it (README 10.7, idea 80):
  // bones a little paler than the sand, half-buried machinery (rusty iron, its dark shade and a bolt) and dry plants darker
  sandLight: rgb(255, 246, 228), sandDeep: rgb(70, 36, 24), sandCool: rgb(80, 60, 90),
  bone: rgb(255, 255, 250), rust: rgb(128, 96, 78), rustShade: rgb(54, 40, 34), bolt: rgb(70, 56, 48), stem: rgb(60, 40, 26),
  // the storm (README 10.7, build 3): its dust is the level's sand mixed toward a dark brown, darker still at the back, paler in
  // front, and toward stormNight at night; the lightning in it; its shadow on the sand ahead and a surge's tint (both multiplied)
  stormDust: rgb(74, 48, 32), stormDeep: rgb(34, 22, 16), stormPale: rgb(250, 232, 206), stormNight: rgb(20, 20, 40),
  flash: rgb(235, 236, 255), stormShade: rgb(150, 118, 104), surge: rgb(255, 192, 150), grain: rgb(255, 250, 240),
  // night: the worm's rings turn pale, the HUD text turns light (the sand itself is tinted by the light, DUSK below)
  ringNight: rgb(236, 222, 190), hudNight: rgb(244, 236, 218),
  // rocks (README 10.7, sandstone ledges): cool grey stone, its lit top, its middle and its dark side, so they stay clearly unlike
  // every sand colour (the light tints them as it tints the sand), and the shade the side wall's layers darken toward
  stoneLit: rgb(184, 180, 176), stone: rgb(128, 124, 122), stoneDark: rgb(62, 60, 64), stoneDeep: rgb(40, 36, 40),
  // the glints on the night sand (README 10.7, idea 87), brighter than the moonlight (moon, below)
  glint: rgb(230, 236, 255),
  // the water's pale blue: its light, its spray and rings, the flask's glow (its other colours are in ITEM below)
  waterHi: rgb(196, 230, 255),
  // steel: the device's pale glow, its ring and its arc, and the sparks as a worm swallows it
  steel: rgb(214, 222, 236),
  // visions: an amber haze at the screen's edges; each worm's route in its own shade (gold, then rose), with a dark rim for the day sand
  haze: rgb(236, 150, 48), vision: [rgb(255, 206, 96), rgb(255, 150, 186)],
  // the pale moonlight: on the player's edge (SUIT below), the sand's crests, the rocks' rims
  moon: rgb(206, 220, 255),
  // footprints and the puffs of sand kicked up at a run take the sand's own colours from the light (scenes/light.js); puffHi: the
  // lit side of a puff; the figure's shadow cast on the sand
  puffHi: rgb(255, 255, 255), figShadow: rgb(20, 10, 4),
  // the worm (README 10.6, 10.8): its body lit and in shade, a pale dusty yellow ochre by day and a moonlit blue-grey at night;
  // what its head is multiplied by while it hunts (darker); the mouth, the glow inside it while it hunts, the teeth (the sand it banks up and throws takes the sand's colours from the light), and the hump's
  // lit side by day
  wormLit: rgb(214, 186, 128), wormShade: rgb(118, 94, 60), wormLitNight: rgb(132, 128, 162), wormShadeNight: rgb(34, 32, 52),
  wormHuntTint: rgb(172, 162, 165), mouth: rgb(30, 16, 10), glow: rgb(255, 120, 30),
  tooth: rgb(238, 226, 200), humpHi: rgb(255, 245, 225),
};

/* The player's stillsuit (README 10.10), from the author's picture and prototype: the grey-tan ribbed suit and the dark of its ribs,
   the charcoal plates and their lighter parts, the hoses, the gloves and the boots' soles; skin, hair and its lighter strands, eyes; the pale edge
   toward the light by day (sun) and at night (moon); what all of it is multiplied by in daylight and, cooler and darker, at night. The hook
   lines on a ride, their dark and light sides and the steel hook's, each by day and at night. */
export const SUIT = {
  suit: rgb(168, 157, 140), suitDark: rgb(134, 123, 108), plate: rgb(84, 91, 102), plateLit: rgb(122, 129, 140), hose: rgb(164, 166, 168),
  glove: rgb(162, 151, 135), sole: rgb(40, 40, 44), skin: rgb(214, 166, 132), hair: rgb(46, 32, 25), hairLit: rgb(92, 66, 50), eye: rgb(40, 52, 92),
  sun: rgb(255, 240, 214), moon: COL.moon, day: rgb(255, 245, 230), night: rgb(152, 167, 216),
};
export const LINE = {dark: [rgb(74, 58, 44), rgb(44, 44, 62)], lit: [rgb(201, 183, 156), rgb(154, 164, 196)],
  hook: [rgb(52, 54, 63), rgb(34, 36, 46)], hookLit: [rgb(214, 222, 236), rgb(168, 180, 214)]};

/* Spice (README 10.9): rose gold, the even mix of violet and gold, the same on every level. A piece's and a rich piece's dark, middle
   and light tones; the stain hardly seen under a piece and the one under a rich patch (two shades); the pale glow by day and the
   warm one at night; the dust in the air, its paler part and what it darkens toward at night; the sparkles, glints and flying
   grains; the HUD's counter with one left to gather, by day and at night (or over the dark storm). From the author's prototype. */
export const SPICE = {
  piece: [rgb(122, 44, 76), rgb(206, 100, 104), rgb(255, 214, 170)], rich: [rgb(140, 48, 88), rgb(236, 126, 112), rgb(255, 232, 194)],
  stain: rgb(104, 44, 60), patch: [rgb(166, 82, 98), rgb(222, 142, 122)], halo: rgb(255, 238, 214), warm: rgb(255, 128, 120),
  dust: rgb(206, 112, 110), dustPale: rgb(246, 172, 144), nightDust: rgb(30, 24, 48), spark: rgb(255, 222, 176),
  leftDay: rgb(126, 30, 66), leftNight: rgb(255, 192, 160),
};

/* The flask, the water and the device (README 10.14), worn and dusty: the dust and sand on them; the flask's glass, the light through it
   (colour and alpha, from the top left) and gathered low in it, its cork, its strap with its scuffs and its loose end (dark, light); the stake's rusty shaft and its
   collar, the rod, the dull cap and its dents; the water at its shore and deep, and its drops; what the night's light on them is
   mixed toward, so they stay readable. From the author's prototype (style B). */
export const ITEM = {
  dust: rgb(224, 182, 124),
  glass: rgb(63, 113, 152), glassLight: [[rgb(150, 190, 210), 0.75], [rgb(60, 110, 150), 0.25], [rgb(18, 40, 66), 0.85]], glassGlow: rgb(143, 208, 255),
  cork: [rgb(143, 113, 80), rgb(107, 79, 54)], strap: [rgb(74, 49, 34), rgb(138, 100, 68), rgb(58, 37, 26)], scuff: rgb(216, 180, 140), strapEnd: [rgb(56, 36, 26), rgb(110, 76, 52)],
  shaft: [rgb(124, 116, 112), rgb(90, 80, 78), rgb(39, 34, 38)], collar: [rgb(160, 154, 150), rgb(123, 118, 116), rgb(64, 60, 64)], rust: rgb(154, 90, 52),
  rod: [rgb(232, 237, 248), rgb(105, 113, 138)], cap: [rgb(174, 176, 180), rgb(134, 136, 142), rgb(76, 77, 86)], dents: [rgb(216, 218, 222), rgb(60, 58, 64)],
  water: [rgb(93, 111, 112), rgb(47, 121, 184)], drop: rgb(162, 206, 241), night: rgb(152, 167, 216),
};

/* The sand's colour by level (README 10.7, idea 79 with 144): warm colours only, a little darker each level, from pale gold at
   level 1 to deep orange at level 10 and on; between two stops the colour is mixed. From the author's prototype (round 2). */
export const SAND = [[1, rgb(228, 198, 142)], [4, rgb(224, 180, 116)], [7, rgb(220, 162, 96)], [10, rgb(214, 142, 80)]];

/* The light's colour (README 10.7, ideas 86 and 88): by day white, then through dusk (orange, violet) to the night's blue. The
   sand and what lies on it are tinted by it (multiplied), never the player, the spice, the rings or the HUD. */
export const DUSK = [rgb(255, 255, 255), rgb(255, 176, 118), rgb(178, 128, 186), rgb(80, 86, 142)];

/* The frame (README 10.11), each by day and at night: the ledge's rock and its dark hollows, worn gold, the spice stones, the storm's
   dust and what it darkens toward, and the ledge's shade on the field; the sand lying on it at night (by day it is the level's own);
   the bar's words, by day under the storm's dust too; the light and the pale rim on its buttons; the glint on the gold (red, green
   and blue shares). From the author's prototype (style C). */
export const FRAME = {
  rock: [rgb(116, 86, 66), rgb(62, 62, 88)], dark: [rgb(70, 42, 26), rgb(30, 29, 48)], gold: [rgb(232, 180, 92), rgb(134, 144, 176)],
  spice: [rgb(206, 100, 84), rgb(196, 116, 128)], sandNight: rgb(82, 84, 122),
  dust: [rgb(112, 74, 50), rgb(66, 50, 54)], dustDeep: [rgb(34, 22, 16), rgb(34, 22, 16)], shade: [rgb(20, 10, 6), rgb(20, 10, 6)],
  ink: [rgb(251, 227, 180), rgb(223, 230, 251)], inkDust: rgb(226, 200, 162), lit: rgb(255, 240, 220), rim: [rgb(255, 226, 170), rgb(200, 215, 255)],
};
export const FRAME_GLINT = [[1, 0.88, 0.6], [0.8, 0.9, 1.1]];

/* The HUD (README 10.13): the meter's bars, amber and hot while the worm hears you, at rest and its notch cream; gold for the buttons'
   glow and the shimmer (its brightest on the letters), a warmer one for Ride; the soft dark under it all; the halo round the words by day, and at night or
   over the storm; the glow behind the count with one left to gather, and round its diamond; the grains of the rings, light to dark;
   the hearing mark's head and its mouth, cold and hot; the joystick's thumb, light to dark, by day and at night. From the author's prototype (style B). */
export const HUD = {
  bar: rgb(255, 194, 104), hot: rgb(255, 112, 34), rest: rgb(251, 233, 200), gold: rgb(255, 206, 120), shine: rgb(255, 243, 196), ride: rgb(255, 178, 94),
  smoke: rgb(34, 18, 10), halo: [rgb(255, 238, 206), rgb(16, 12, 20)], left: rgb(255, 110, 120), gem: rgb(255, 130, 130),
  grain: [rgb(255, 238, 205), rgb(214, 156, 92)], ringLit: rgb(255, 240, 212),
  head: [rgb(244, 220, 170), rgb(192, 154, 96), rgb(110, 78, 44)], maw: [rgb(28, 14, 8), rgb(42, 20, 12)], mawHot: rgb(255, 160, 64),
  thumb: [[rgb(255, 246, 226), rgb(232, 207, 162), rgb(185, 143, 92)], [rgb(230, 236, 255), rgb(170, 180, 220), rgb(106, 113, 156)]],
};

/* The scenes' own seeded randomness (mulberry32), apart from the simulation's streams: looks never change a rule. */
export function looks(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Colour a to b by f (0 to 1). */
export function mix(a, b, f) {
  if (f <= 0) return a;
  if (f >= 1) return b;
  const ch = (c, s) => (c >> s) & 255, m = s => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * f);
  return rgb(m(16), m(8), m(0));
}

/* A CSS colour for Phaser Text. */
export const css = c => '#' + c.toString(16).padStart(6, '0');

/* A circle filled, outlined, or both, as KAPLAY's drawCircle: op multiplies both. */
export function circle(g, x, y, r, {fill, line, lw = 1, op = 1}) {
  if (r <= 0) return;
  if (fill != null) { g.fillStyle(fill, op); g.fillCircle(x, y, r); }
  if (line != null) { g.lineStyle(lw, line, op); g.strokeCircle(x, y, r); }
}

/* A rectangle from its top left corner, optionally rounded, as KAPLAY's drawRect. */
export function rect(g, x, y, w, h, {fill, line, lw = 1, op = 1, radius = 0}) {
  if (w <= 0 || h <= 0) return;
  const r = Math.min(radius, w / 2, h / 2);
  if (fill != null) { g.fillStyle(fill, op); if (r > 0) g.fillRoundedRect(x, y, w, h, r); else g.fillRect(x, y, w, h); }
  if (line != null) { g.lineStyle(lw, line, op); if (r > 0) g.strokeRoundedRect(x, y, w, h, r); else g.strokeRect(x, y, w, h); }
}

export function line(g, x1, y1, x2, y2, c, lw, op = 1) { g.lineStyle(lw, c, op); g.lineBetween(x1, y1, x2, y2); }
