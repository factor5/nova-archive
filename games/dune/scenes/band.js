/* Spice Run: the storm (README 10.7, build 3), style A of the author's prototype, layered dust: a veil of dust, dark and dense at the
   back, whose front is a sharp change in how dense it is, never a drawn line; three layers of soft puffs over it, darker at the back,
   drifting at different speeds (91), so its motion stays a danger signal beside its colour; in a surge the front churns higher and
   darkens (with reduced motion it darkens without the churn). Lightning (92) lights the band only: a glow squeezed between the top
   and the front, and the puffs near it. And the storm's shadow on the sand ahead of it (94), multiplied over the sand. What moves (the
   gale, the dust's drift, the front, the flash) comes from storm.js, the colours from the light; it only draws.
   The veil and the shadow are images of soft gradients painted once, tinted; the puffs come from the worms' texture (worm.js). */
import {COL, looks, mix} from './look.js';
import {C as LOOK} from '../tuning.js';
import {shadeFall} from './light.js';
import {puff} from './worm.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const TEX = 'sr-storm', H = 128, COLW = 16;   // the gradients' texture: a column of COLW by H pixels each
const EDGE = 44, EDGE_OUT = 4, DARK = 66, DARK_OUT = 6;   // units: the veil's front strip and a surge's dark strip, and how far past the front they end

/* The layers of puffs, from the back: how many on 360 units of width, their size, how fast they drift sideways (units per second of
   storm.js's dust), where they lie from the front (from, to; the back layer reaches the top), how dense, whether they churn
   with the front, and whether they recoil in a gust (95). */
const LAYERS = [
  {c: 'back', n: 14, size: 90, v: 7, from: null, to: -50, a: 0.55},
  {c: 'mid', n: 18, size: 64, v: -12, from: -120, to: -14, a: 0.6, recoils: true},
  {c: 'light', n: 22, size: 44, v: 20, from: -46, to: 2, a: 0.42, front: true, recoils: true},
];

/* The storm's colours from the level's sand and the light: its back, middle and front dust, darker at night but less than the sand,
   so it still reads against it. */
export function bandColours(li) {
  const night = c => mix(c, mix(li.tint, COL.stormNight, 0.5), 0.5 * li.p), mid = mix(li.pal.base, COL.stormDust, 0.5);
  return {back: night(mix(mid, COL.stormDeep, 0.55)), mid: night(mid), light: night(mix(li.pal.base, COL.stormPale, 0.12))};
}

/* The gradients, once per game: white, only their strength changes from top to bottom. */
function textures(scene) {
  if (scene.textures.exists(TEX)) return;
  const names = ['solid', 'edge', 'dark', 'shade'], tex = scene.textures.createCanvas(TEX, names.length * COLW, H), ctx = tex.getContext();
  const fall = {
    solid: () => 1,
    edge: u => { const y = u * EDGE; return y < 28 ? 0.92 - 0.12 * y / 28 : 0.8 * (1 - (y - 28) / 16); },   // dense, then thinning fast at the front
    dark: u => u < 0.7 ? u / 0.7 : (1 - u) / 0.3,
    shade: u => shadeFall((u * (EDGE + LOOK.shadeReach) - EDGE) / LOOK.shadeReach),   // from under the band's front, where it is darkest
  };
  names.forEach((name, i) => {
    for (let y = 0; y < H; y++) { ctx.fillStyle = `rgba(255,255,255,${fall[name](clamp((y - 1) / (H - 3)))})`; ctx.fillRect(i * COLW, y, COLW, 1); }
    tex.add(name, 0, i * COLW + 4, 1, COLW - 8, H - 2);   // the column's middle, so neither its neighbours nor its other end bleed in as a line
  });
  tex.refresh();
}

/* An image of one gradient, stretched over a rectangle. */
function strip(scene, name) {
  const im = scene.add.image(0, 0, TEX, name).setOrigin(0, 0).setVisible(false);
  return {im, at(x, y, w, h) { im.setPosition(x, y).setDisplaySize(w, h).setVisible(w > 0 && h > 0); return im; }};
}

/* Height y moved to the nearest edge between two screen pixels, so two strips that meet there show no seam. */
const onPixel = (scene, y) => { const c = scene.cameras.main, z = c.zoom || 1, top = c.worldView.y; return top + Math.round((y - top) * z) / z; };

/* The storm's shadow, made where it should lie: over the sand and the rocks, under everything else. m: the margin round the field. */
export function stormShade(Phaser, scene, m) {
  textures(scene);
  // it starts EDGE units under the band, whose front thins, so no line shows where it starts
  const {im, at} = strip(scene, 'shade');
  im.setBlendMode(Phaser.BlendModes.MULTIPLY);
  return {draw(li, w) {
    const {y, reach, color} = li.shade;
    if (color === 0xffffff) im.setVisible(false);
    else at(-m, y - EDGE, w + 2 * m, EDGE + reach).setTint(color);
  }};
}

/* The band. pool: worm.js's imagePool, made right after this, so its puffs lie over the veil; m: the margin round the field. */
export function stormBand(scene, m) {
  textures(scene);
  const back = strip(scene, 'solid'), edge = strip(scene, 'edge'), dark = strip(scene, 'dark'), R = looks(5);
  // where each puff lies is fixed (enough of them for a wide field); only the wind moves them
  const puffs = LAYERS.map(l => Array.from({length: l.n * 3}, () => ({x: R(), y: R(), ph: R() * TAU})));
  return {
    /* storm: storm.js's look; w: the field's width; t: the run's clock; still: reduced motion. */
    draw(pool, storm, li, w, t, still) {
      const {gale, dust, front: st, lift, flash} = storm;
      for (const s of [back, edge, dark]) s.im.setVisible(false);
      if (st <= -20) return;   // still out of sight above the field
      const col = bandColours(li), churn = still ? 0 : gale, W = w + 2 * m, split = onPixel(scene, st - EDGE + EDGE_OUT);
      if (split > -m) back.at(-m, -m, W, split + m).setTint(col.back, col.back, col.mid, col.mid).setAlpha(0.97, 0.97, 0.92, 0.92);
      edge.at(-m, split, W, EDGE).setTint(col.mid);
      // the front darkens in a surge; by day a little darker in a calm too, so it stands out from the pale sand (at night the sand is
      // the darker of the two)
      const calm = LOOK.frontDark[0] * (1 - li.dark), dense = calm + (LOOK.frontDark[1] - calm) * gale;
      if (dense > 0) dark.at(-m, st - DARK + DARK_OUT, W, DARK).setTint(col.back).setAlpha(dense);
      // lightning: round it, but never past the front, so it lights the band and not the field
      const lit = flash ? flash.glow * LOOK.flashA : 0;
      if (lit > 0) { const r = Math.min(LOOK.flashReach, st - flash.y); puff(pool, flash.x, flash.y, LOOK.flashReach, COL.flash, lit, r); }
      LAYERS.forEach((l, j) => {
        const n = Math.min(puffs[j].length, Math.round(l.n * w / 360)), span = w + l.size, size = l.size * (1 + 0.25 * churn);
        const from = l.from ?? -Math.max(st, 60);
        for (let i = 0; i < n; i++) {
          const p = puffs[j][i], x = ((p.x * span + l.v * dust) % span + span) % span - l.size / 2;
          const y = st + from + (l.to - from) * p.y + Math.sin(t * 0.9 + p.ph) * (2 + 8 * churn) - (l.front ? 10 * churn : 0) - (l.recoils ? 10 * lift : 0);
          if (y + size / 2 < -m) continue;
          const f = lit > 0 ? lit * clamp(1 - Math.hypot(x - flash.x, y - flash.y) / LOOK.flashReach) : 0;
          puff(pool, x, y, size / 2, mix(col[l.c], COL.flash, f), l.a);
        }
      });
    },
  };
}
