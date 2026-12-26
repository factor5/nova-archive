/* Long Tour: the joystick's looks (README 4.18, variant B, the thruster). Looks only: the drag, the dead zone, the curve and the
   base following the thumb are input.js's. The thumb is a bead of the ship's flame with a soft flame running back to the centre;
   two rings of light spread where the thumb lands, the ring lights up at full speed on the side pushed towards, a stasis tour
   turns it violet and freezes its flicker, and letting go draws the flame back to the centre as it fades.
   tracker() works out what to show from frame to frame, on play time, so it stops on pause; paint() makes the textures once; and
   draw() lists the images of one frame, back to front. The HUD (scenes/hud.js) owns the images. Soft gradients only, no
   outlines. K: C.joystick in ../tuning.js; colours: look.js JOYSTICK. */
import {JOYSTICK, SKY, mix, toned} from './look.js';
import {rgba} from './bodies.js';
import {glowOf} from './ships.js';

const WHITE = SKY.light;

/* A run's joystick, worked out from frame to frame. The function it returns takes the joystick held now (input.js joystick(),
   or null) and {fight, stasis, t}, and returns what to draw, or null:
     {ox, oy, ux, uy, m, amount}   its centre, the push direction, the thumb's distance from the centre and the move amount
     flick, full, alpha            how far the flame reaches, the full speed glow's level, everything's alpha
     stasis                        whether it is violet
     rings: [{x, y, f}]            the landing rings showing, each with its progress
   It is drawn only while a tour is fought; one let go, by the thumb or by the jump card, dies back to the end unless a
   new touch in the fight takes over. */
export function tracker(K, joyR, still) {
  let landed = null;   // the latest touch: {touch, x, y, t}
  let shown = null;    // the joystick as last held in a fight
  let from = null;     // the touch it came from
  let left = null;     // when it was let go
  let full = 0, last = 0;

  return (joy, {fight, stasis, t}) => {
    const dt = Math.max(0, t - last);
    last = t;
    if (joy && (!landed || landed.touch !== joy.touch)) landed = {touch: joy.touch, x: joy.ox, y: joy.oy, t};
    if (joy && fight) {
      if (from !== landed) { from = landed; full = 0; }   // a new touch takes over at once from one still dying back
      const len = Math.hypot(joy.dx, joy.dy);
      left = null;
      shown = {ox: joy.ox, oy: joy.oy, ux: len ? joy.dx / len : 0, uy: len ? joy.dy / len : 0, m: Math.min(len, joyR), amount: joy.amount, stasis};
    } else if (shown && left == null) left = t;
    if (!shown) return null;

    const p = left == null ? 0 : (t - left) / K.letGo;
    if (p >= 1) { shown = null; return null; }
    const m = still ? shown.m : shown.m * (1 - p) ** 2;
    full += ((m >= K.full.from * joyR ? 1 : 0) - full) * Math.min(1, dt * K.full.ease);

    const F = K.flicker, ft = still || shown.stasis ? 0 : t;
    const flick = 1 - F.depth * (1 + Math.sin(F.rates[0] * ft) * Math.sin(F.rates[1] * ft));

    const q = (t - from.t) / K.land.seconds;
    const rings = still || q >= 1 ? [] : [0, K.land.second].filter(at => q >= at).map(at => ({x: from.x, y: from.y, f: (q - at) / (1 - at)}));
    return {...shown, m, flick, full, alpha: 1 - p, rings};
  };
}

/* The colours for a ship, in a rifle and in a stasis tour: the flame's main and deep, the landing rings', and the thumb's own
   main and deep, leaning towards the ship's glow. */
function colours(K, ship, stasis) {
  const turn = c => (stasis ? mix(c, JOYSTICK.stasis, K.stasisMix) : c);
  const glow = toned(glowOf(ship), K.ship.tone), lean = c => mix(c, glow, K.ship.mix);
  const main = turn(JOYSTICK.main), deep = turn(JOYSTICK.deep);
  return {main, deep, land: turn(JOYSTICK.land), thumb: lean(main), thumbDeep: lean(deep)};
}

/* A soft band of light round the radius r, w[0] wide inside it and w[1] outside, from the colour mid at its middle to edge; kept
   by angle to the power pow round the direction 0, if given; gone at reach widths from its middle. On a square 2D canvas,
   centred, a pixel per CSS pixel. */
const bandHalf = (r, w, reach) => Math.ceil(r + reach * w[1]) + 1;
function band(c, r, w, reach, mid, edge, pow = 0) {
  const n = c.canvas.width, img = c.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2, len = Math.hypot(dx, dy), d = Math.abs(len - r) / w[len < r ? 0 : 1];
    if (d > reach) continue;
    const f = Math.exp(-d * d), i = (y * n + x) * 4, col = mix(edge, mid, f);
    for (let k = 0; k < 3; k++) img.data[i + k] = (col >> (16 - 8 * k)) & 255;
    img.data[i + 3] = 255 * f * (pow ? ((1 + dx / len) / 2) ** pow : 1);
  }
  c.putImageData(img, 0, 0);
}

/* A round gradient over a whole square 2D canvas; stops are [at, colour, alpha]. */
function round(c, stops) {
  const h = c.canvas.width / 2, gr = c.createRadialGradient(h, h, 0, h, h, h);
  for (const [at, col, a] of stops) gr.addColorStop(at, rgba(col, a));
  c.fillStyle = gr; c.fillRect(0, 0, 2 * h, 2 * h);
}

const key = (name, stasis) => `lt-hud-joy-${name}${stasis ? '-stasis' : ''}`;
const RES = 2;   // the thumb's and the lights' textures: pixels per CSS pixel; the wide soft bands need only 1

/* Paint every texture once for a run's ship, through canvas(key, size, paint). The soft light and the ring are white, tinted as
   they are drawn; the rest hold two colours each, so they are painted for a rifle and for a stasis tour. Returns the colours of
   both, for draw(). */
export function paint(canvas, K, joyR, ship) {
  const size = r => 2 * r * RES;
  canvas(key('light'), size(K.light.r), c => round(c, K.light.stops.map(([at, a]) => [at, WHITE, a])));
  canvas(key('ring'), 2 * bandHalf(joyR, K.ring.w, K.reach), c => band(c, joyR, K.ring.w, K.reach, WHITE, WHITE));
  const palettes = {rifle: colours(K, ship, false), stasis: colours(K, ship, true)}, hot = c => mix(c, WHITE, K.hot);
  for (const stasis of [false, true]) {
    const col = stasis ? palettes.stasis : palettes.rifle;
    canvas(key('full', stasis), 2 * bandHalf(joyR, K.full.w, K.reach), c => band(c, joyR, K.full.w, K.reach, hot(col.main), col.main, K.full.pow));
    canvas(key('land', stasis), 2 * bandHalf(K.land.r, K.land.w, K.reach), c => band(c, K.land.r, K.land.w, K.reach, hot(col.land), col.land));
    canvas(key('bead', stasis), size(K.bead.r), c => round(c, K.bead.stops.map(([at, white, a]) => [at, mix(col.thumb, WHITE, white), a])));
  }
  return palettes;
}

/* The most images one frame draws: the flame's lights and their white hearts, and the rest. */
export const imagesMax = (K, joyR) => 2 * (Math.ceil(joyR / K.flame.step) + 1) + 7;

/* One frame of the joystick j (from tracker()), back to front, through put(key, x, y, scale, alpha, {tint, add, turn}), in the
   colours paint() returned. The flame is a row of the one soft light, all added: many images, but small ones in one texture, so the renderer sends them together. */
export function draw(put, j, K, palettes) {
  const {ox, oy, ux, uy, m, amount: amt, alpha, stasis} = j, col = stasis ? palettes.stasis : palettes.rifle;
  const light = (x, y, s, a, tint) => put(key('light'), x, y, s / RES, a * alpha, {tint, add: true});
  const x = ox + ux * m, y = oy + uy * m;

  for (const r of j.rings) put(key('land', stasis), r.x, r.y, K.land.from + 1 - (1 - r.f) ** 2, K.land.a * K.land.fade * (1 - r.f) * alpha, {add: true});
  put(key('ring'), ox, oy, 1, K.ring.a * alpha, {tint: col.main});
  if (j.full > 0.001) put(key('full', stasis), ox, oy, 1, K.full.a * j.full * alpha, {add: true, turn: Math.atan2(uy, ux)});
  light(ox, oy, K.centre.s, K.centre.a, col.deep);

  const F = K.flame, n = Math.ceil(m / F.step);
  for (let i = 0; i <= n; i++) {
    const u = n ? i / n : 0, at = m * (1 - u * j.flick), fx = ox + ux * at, fy = oy + uy * at;
    const s = (F.s[0] + F.s[1] * amt) * (1 - u) ** F.taper + F.tail;
    light(fx, fy, s, (F.a[0] + F.a[1] * amt) * (1 - F.fade * u), u < F.deepFrom ? col.main : col.deep);
    if (u < F.white.to) light(fx, fy, s * F.white.s, F.white.a * amt * (1 - u / F.white.to), WHITE);
  }

  const G = K.glow, B = K.bead;
  light(x, y, G.s[0] + G.s[1] * amt, G.a[0] + G.a[1] * amt, col.thumbDeep);
  put(key('bead', stasis), x, y, (B.s[0] + B.s[1] * amt) / RES, B.a * alpha, {});
}
