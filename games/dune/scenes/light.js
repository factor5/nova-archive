/* Spice Run: the one light source for the whole world (README 10.7), worked out each frame and read by the sand, the footprints and
   puffs, the worms (the sand they bank up, churn and throw), the rocks, the figure's night colours and the rings, instead of each
   mixing its own day and night colours.
   - The light stays fixed at the top left, for the sun by day and the moon at night (shadows fall to the lower right).
   - The level's sand colour (SAND in look.js) gives the sand's base, lit and shaded colours.
   - Night is a tint of the sand and what lies on it (multiplied, as the sand image's tint is): it fades in at the start of a level,
     through dusk (DUSK: orange, then violet, then night blue), never mid-level; at once with reduced motion.
   - Shadows (84) fall to the lower right, longer by day, shorter, softer and fainter at night (shadow: what the player, the worms
     and the rocks scale their own shadows by); the moon's light (88, 87) on the crests, the rocks' rims and the glints follows dark.
   - One wind, blowing from the storm (the top) down the field, its strength following the storm's gale (storm.js); the sand's
     ripples drift with it (none with reduced motion).
   - The storm darkens the sand ahead of its front (94: shade, laid over the sand by the world; lightOn() gives the light at a place
     for what is drawn over it), and a surge tints all of it a dusty red (96, part of the tint). Never the player, the spice, the
     rings or the HUD.
   Phaser is never imported; lightAt(), lightOn() and sandPalette() are pure, lightLook() follows a run frame by frame on the run's own time (state.t), as storm.js does. */
import {COL, SAND, DUSK, mix} from './look.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const WHITE = 0xffffff;
const ch = (c, s) => (c >> s) & 255;

/* Colour c in light of colour t: each channel multiplied, as a Phaser tint multiplies an image. */
export function inLight(c, t) {
  const m = s => Math.round(ch(c, s) * ch(t, s) / 255);
  return (m(16) << 16) | (m(8) << 8) | m(0);
}

/* The level's sand: its base colour, mixed between the stops of SAND (the last stop's past level 10), and its lit and shaded sides. */
export function sandPalette(level) {
  const lv = clamp(level, SAND[0][0], SAND[SAND.length - 1][0]);
  let base = SAND[0][1];
  for (let i = 1; i < SAND.length; i++) {
    const [l0, c0] = SAND[i - 1], [l1, c1] = SAND[i];
    if (lv <= l1) { base = mix(c0, c1, (lv - l0) / (l1 - l0)); break; }
  }
  return {base, lit: mix(base, COL.sandLight, 0.5), shade: mix(mix(base, COL.sandDeep, 0.5), COL.sandCool, 0.12)};
}

/* The light's colour as night falls (p: 0 day, 1 night): white, through dusk's orange and violet, to night blue. */
export function duskTint(p) {
  const f = clamp(p) * (DUSK.length - 1), i = Math.min(DUSK.length - 2, Math.floor(f));
  return mix(DUSK[i], DUSK[i + 1], f - i);
}

/* How long, how blurred and how strong every shadow is against the day's (1, 1, 1), dark: 0 by day to 1 at night. */
export const shadowAt = (dark, L) => ({len: 1 - (1 - L.shadowNight) * dark, soft: 1 + (L.shadowSoft - 1) * dark, alpha: 1 - L.shadowFaint * dark});

/* The light for a level, p of the way into night, with the storm's gale (0 calm to 1 surging) and its front (y); L: the look values (tuning.js).
   dark (0 day, 1 night) comes late in the fade, once the dusk colours have passed, and is what the night colours of the figure,
   the worms' night colours, the rings and the HUD follow, and the moonlight on the crests, the rocks' rims and the glints. sand: the
   sand's colours in this light. shadow: how long (len), how blurred (soft) and how strong (alpha) every shadow is, against the
   day's (1, 1, 1). shade: the storm's shadow ahead of its front (y): its colour, to multiply by, at the front, fading out over
   reach. cast: the storm's own light on what lies on the sand but keeps its own night colours (the worms). wind: the direction it blows (a
   unit vector, down the field) and its strength (0 to 1). */
export function lightAt(level, p, gale, L, front = 0) {
  const cast = mix(WHITE, COL.surge, L.surgeTint * clamp(gale)), near = clamp((front - L.shadeFront[0]) / (L.shadeFront[1] - L.shadeFront[0]));
  const shadeA = (L.shadeA[0] + (L.shadeA[1] - L.shadeA[0]) * near) * clamp(front / 60);   // it comes with the storm, from the top edge in
  const pal = sandPalette(level), tint = inLight(duskTint(p), cast), n = Math.hypot(L.windLean, 1), dark = smooth(L.duskDark, 1, p);
  return {
    level, pal, p, tint, dark, cast,
    shade: {y: front, reach: L.shadeReach, color: mix(WHITE, COL.stormShade, shadeA)},
    shadow: shadowAt(dark, L),
    sand: {ground: inLight(pal.base, tint), lit: inLight(pal.lit, tint), shade: inLight(pal.shade, tint)},
    wind: {x: L.windLean / n, y: 1 / n, strength: L.windCalm + (1 - L.windCalm) * clamp(gale)},
  };
}

/* How much of the storm's shadow falls u of its reach ahead of the front (1 at the front and under the storm, 0 past its reach). */
export const shadeFall = u => 1 - smooth(0, 1, u);

/* The light at height y of the field: the sand's colours and cast in the storm's shadow there. */
export function lightOn(li, y) {
  const c = mix(WHITE, li.shade.color, shadeFall((y - li.shade.y) / li.shade.reach)), {ground, lit, shade} = li.sand;
  if (c === WHITE) return li;
  return {...li, cast: inLight(li.cast, c), sand: {ground: inLight(ground, c), lit: inLight(lit, c), shade: inLight(shade, c)}};
}

/* Follows a run (once a frame): night's fade toward the level's day or night (at once with reduced motion, and from day at a new
   run), and how far the ripples have drifted with the wind (units along it; not with reduced motion). */
export function lightLook(L) {
  let t = null, p = 0, drift = 0;
  return {
    /* s: the state; night: whether its level is played at night; gale and front: the storm's (storm.js); still: reduced motion. */
    update(s, night, gale, still, front = 0) {
      const want = night ? 1 : 0, fresh = t === null || s.t < t, dt = fresh ? 0 : s.t - t;
      if (fresh) { p = 0; drift = 0; }
      t = s.t;
      p = still ? want : want > p ? Math.min(want, p + dt / L.nightFade) : Math.max(want, p - dt / L.nightFade);
      const li = lightAt(s.level, p, gale, L, front);
      if (!still) drift += (L.driftCalm + L.driftWind * li.wind.strength) * dt;
      li.drift = drift;
      return li;
    },
  };
}
