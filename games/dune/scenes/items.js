/* Spice Run: the flask, the water and the device on the sand (README 10.14, ideas 110 to 115). Two parts, both the scenes' own, never
   rules:
   - itemLook(): the look state, worked out each frame from the run's state and events on the run's clock, with the scenes' seeded
     randomness: the glints and the ring on the device's rock; the puff and sparkle where something was picked up; the drops as water is
     poured, the puddle drying in its damp patch, which stays under a stuck worm; the device's thumps, their rings, the stake
     sinking, and the dent it leaves. All cleared at a new level.
   - itemLayers(): draws it as images of soft pictures painted once (itemart.js), from pools of its own: under the worms, but for the
     drops falling before the figure.
   The run's events come a frame after the state they changed, and are lost if you pause in between, so what lies there, and how it ends,
   follows the state; the events only add to it (the thumps, the pickups, water gone before it was ever drawn).
   Night, the storm's shadow and a surge fall on all of it, as on the rocks. Colours are in look.js (ITEM), the first-guess numbers in
   tuning.js; the shapes' numbers are the drawing, from the author's prototype (style B, worn and dusty). */
import {COL, ITEM, mix} from './look.js';
import {inLight, shadeFall, lightOn} from './light.js';
import {imagePool} from './worm.js';
import {itemTextures, ITEM_IMAGES, RING_IMAGES, CELL, FOOT, TALL, WET, ringStep} from './itemart.js';

const TAU = Math.PI * 2, WHITE = 0xffffff;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };

/* ---------------------------------------------------------------- the look state */

const LONG_AGO = -9;            // poured then: a puddle already lying there
const SETTLE = 3, DRIVEN = 8;   // how deep the planted stake stands at first, and how much deeper all its thumps drive it

/* The planted device in its beat: how deep the stake stands, how high its cap is lifted, and the sand heaped round it. */
function stakeAt(b, C, L, still) {
  const n = Math.max(1, Math.round(C.deviceBeat / C.deviceEvery)), beat = clamp(1 - Math.max(0, b.beat) / C.deviceEvery);
  const count = Math.round((C.deviceBeat - b.t + b.beat) / C.deviceEvery);   // thumps so far
  const into = count ? count - 1 + (still ? 1 : smooth(0, 0.16, beat)) : 0;
  const lift = still || !count ? 0 : 6.5 * power(b, L) * (beat < 0.78 ? smooth(0.2, 0.7, beat) : 1 - Math.pow((beat - 0.78) / 0.22, 2));
  return {x: b.x, y: b.y, deep: SETTLE + DRIVEN * into / n, lift, heap: 6.5 + 2.5 * count / n, there: 1};
}
/* How strong the device's thumps look: weaker as it runs out. */
const power = (b, L) => 0.3 + 0.7 * clamp(b.t / L.weakFor);

/* rnd: the scenes' seeded randomness; L: the look tuning. The state:
   flask, device: what lies there, {x, y, glintAt (when the glint showing now started, or null), next (when the next is due)}, or null; the
     device also has ring, how far its ring has spread (0 to 1);
   puddle: {x, y, phase ('water', 'worm': its damp patch under the stuck worm, 'fading'), at (when that began), born, spread (0 to 1), dry (0 to
     1), from and wet (how much water shows: as the phase began, and now), there (how much of the damp patch shows), ripple {t0, x, y} or
     null, next (when the next is due), worm}, or null;
   stake: the planted device, {x, y, deep, lift, heap, there}, or null; beacon: the device as the rules last had it, {x, y, t}, or null; gone: where it ran
     out, {x, y, t0, stake (as it stood)}, or null;
   waves: the thumps' rings, {x, y, t0, power}; bits: what flies, each with its kind, t0 and life.
   pours, ripples, thumps and glints count what came this run (for the tests). */
export function itemLook(rnd, L) {
  const none = {flask: null, device: null, puddle: null, stake: null, beacon: null, gone: null, waves: [], bits: []}, counts = {pours: 0, ripples: 0, thumps: 0, glints: 0};
  const k = {t: null, level: null, w: 0, h: 0, ...none, ...counts};
  const pick = (a, b) => a + rnd() * (b - a);

  /* A bit of a kind, flying from x, y by dx, dy, up to h high on the way, its size from r0 to r1. key: its picture; color: 'sand' (darker at
     night), 'spray' (paler), or a colour; late: seconds before it starts; front: before the figure. */
  const bit = ({late = 0, ...o}) => k.bits.push({dx: 0, dy: 0, h: 0, r1: o.r0, a: 1, key: 'dot', front: false, ...o, t0: k.t + late});

  /* Sand thrown up all round x, y. */
  function puff(x, y, {n, far, a, r}) {
    for (let i = 0; i < n; i++) {
      const an = i / n * TAU + pick(-0.3, 0.3), d = far * pick(0.6, 1);
      bit({kind: 'puff', key: 'glow', color: 'sand', x: x + Math.cos(an) * 3, y: y + Math.sin(an) * 2, dx: Math.cos(an) * d, dy: Math.sin(an) * d * 0.7 - 2, r0: 2.5, r1: r * pick(0.8, 1.2), a, life: pick(...L.sandPuff)});
    }
  }

  /* Picked up: a small puff of sand and a short sparkle where it lay. */
  function taken(p, color) {
    puff(p.x, p.y + 2, {n: 8, far: 9, a: 0.55, r: 6});
    for (let i = 0; i < 9; i++) {
      const an = i / 9 * TAU + pick(-0.3, 0.3), d = pick(9, 18);
      bit({kind: 'sparkle', color, x: p.x, y: p.y, dx: Math.cos(an) * d, dy: Math.sin(an) * d, r0: 2, r1: 0.8, life: L.sparkLast * pick(0.75, 1.1)});
    }
    bit({kind: 'sparkle', key: 'glint', color: WHITE, x: p.x, y: p.y - 2, r0: 6, r1: 12, life: L.sparkLast * 0.8});
  }

  /* Poured: drops fall from the figure all over the puddle, each with its splash. */
  function pour(p, R) {
    const n = 26, last = L.pourLast;
    k.pours++;
    for (let i = 0; i < n; i++) {
      const an = i * 2.4, d = R * 0.85 * Math.sqrt((i + 0.5) / n), x = p.x + Math.cos(an) * d, y = p.y + Math.sin(an) * d * 0.95;
      const late = (0.5 * i / n + pick(0, 0.1)) * last, life = pick(0.4, 0.56) * last, sx = p.x + pick(-3, 3), sy = p.y - 13;
      bit({kind: 'drop', color: ITEM.drop, x: sx, y: sy, dx: x - sx, dy: y - sy, h: 5, r0: 1.7, r1: 1.9, late, life, front: y > p.y - 2});
      if (i % 2) bit({kind: 'splash', key: 'soft', color: ITEM.drop, x, y, r0: 1.5, r1: 8, a: 0.4, late: late + life, life: 0.7 * last});
      for (let j = 0; j < 2; j++) bit({kind: 'drop', color: ITEM.drop, x, y, dx: pick(-6, 6), dy: pick(-4, 4), h: pick(3, 6), r0: 1, r1: 0.7, late: late + life, life: 0.5 * last, front: y > p.y});
    }
  }

  /* What lies there, keeping its glints. */
  function lying(was, p, still) {
    if (!p) return null;
    const o = was || {glintAt: null, next: k.t + pick(0.6, 2)};
    o.x = p.x; o.y = p.y;
    if (still) return o;
    if (o.glintAt !== null && k.t - o.glintAt >= L.itemGlintLast) { o.glintAt = null; o.next = k.t + pick(...L.itemGlintEvery); }
    else if (o.glintAt === null && k.t >= o.next) { o.glintAt = k.t; k.glints++; }
    return o;
  }

  const phase = (p, name) => Object.assign(p, {phase: name, at: k.t, from: p.wet, ripple: null});

  function puddle(s, events, quiet, still) {
    const t = k.t, C = s.tuning, now = s.puddle;
    const water = ({x, y}, poured) => {
      k.puddle = {x, y, phase: 'water', at: t, born: poured ? t : LONG_AGO, dry: 0, from: 1, wet: 1, there: 1, ripple: null, next: t + pick(...L.rippleEvery)};
      if (poured) pour(k.puddle, C.puddleR);
    };
    if (now && (!k.puddle || k.puddle.phase !== 'water')) water(now, !quiet && !still);
    if (now) Object.assign(k.puddle, {x: now.x, y: now.y, dry: clamp(1 - now.t / C.puddleLast)});
    else if (!k.puddle) for (const e of events) if (e.type === 'poured') water(e, !still);   // poured by a worm it caught before it was ever drawn
    const p = k.puddle;
    if (!p) return;
    if (!now && p.phase === 'water') {   // dry, lost to the storm, or used up by the worm now held in it
      const worm = s.worms.findIndex(w => w.stuck > 0 && Math.hypot(w.x - p.x, w.y - p.y) < C.puddleR + C.wormR);
      phase(p, worm < 0 ? 'fading' : 'worm').worm = worm;
    }
    if (p.phase === 'worm' && !(s.worms[p.worm] && s.worms[p.worm].stuck > 0)) phase(p, 'fading');
    const q = clamp((t - p.at) / L.dampOut);
    p.spread = still ? 1 : 0.15 + 0.85 * smooth(0.1, 1, (t - p.born) / L.pourLast);
    p.there = p.phase === 'fading' ? 1 - q : 1;
    p.wet = p.phase === 'water' ? 1 - 0.5 * smooth(0.6, 1, p.dry) : p.phase === 'worm' ? p.from * (1 - 0.75 * q) : p.from * (1 - q);
    if (p.there <= 0) { k.puddle = null; return; }
    if (still || p.phase !== 'water') return;
    if (p.ripple && t - p.ripple.t0 >= L.rippleLast) { p.ripple = null; p.next = t + pick(...L.rippleEvery) + L.rippleDry * p.dry; }
    else if (!p.ripple && t >= p.next) { p.ripple = {t0: t, x: pick(-5, 5), y: pick(-5, 5)}; k.ripples++; }
  }

  /* passed: seconds since the last frame. */
  function planted(s, events, still, flies, passed) {
    const t = k.t, b = s.beacon;
    if (b) { k.stake = stakeAt(b, s.tuning, L, still); k.beacon = {x: b.x, y: b.y, t: b.t}; k.gone = null; }
    else if (k.beacon) {   // run out if its time was up; else swallowed (the worm's sparks, worm.js) or taken by the storm (sinking() below): no dent
      const {x, y, t: left} = k.beacon;
      k.gone = left <= passed + 1e-6 ? {x, y, t0: t, stake: {...k.stake, lift: 0}} : null;
      k.beacon = k.stake = null;
    }
    for (const e of events) if (e.type === 'deviceBeat') {
      const f = power(b || {t: 0}, L), {x, y} = b || e;   // where it stands now, should the phone have turned
      k.thumps++;
      k.waves.push({x, y, t0: t, power: f});
      if (!flies) continue;
      puff(x, y + 1, {n: 11, far: 11 * f + 3, a: 0.7 * f + 0.1, r: 7.5});
      for (let i = 0; i < Math.round(7 * f); i++) {
        const an = pick(0, TAU), d = pick(7, 15) * f;
        bit({kind: 'spray', color: 'spray', x, y, dx: Math.cos(an) * d, dy: Math.sin(an) * d * 0.7, h: pick(5, 11) * f, r0: 1.1, r1: 0.9, a: 0.95, life: pick(0.3, 0.45)});
      }
    }
    k.waves = k.waves.filter(w => t - w.t0 < L.thumpLast);
    if (!k.gone) return;
    const q = still ? 1 : clamp((t - k.gone.t0) / L.sinkLast), was = k.gone.stake;
    k.stake = q < 1 ? {...was, x: k.gone.x, y: k.gone.y, deep: was.deep + (TALL + 5 - was.deep) * q * q, heap: 9, there: 1 - 0.8 * q} : null;
    if (t - k.gone.t0 >= L.sinkLast + L.dentStay + L.dentFade) k.gone = null;
  }

  return {
    /* Follow the run to state s (once a frame). events: this frame's; still: reduced motion. Returns the look state. */
    update(s, events, still) {
      const fresh = k.t === null || s.t < k.t, quiet = fresh || s.level !== k.level, passed = s.t - k.t;
      if (fresh) Object.assign(k, counts);
      if (quiet) Object.assign(k, none, {level: s.level, w: s.w, h: s.h, waves: [], bits: []});
      if (k.w !== s.w || k.h !== s.h) {
        const sx = s.w / k.w, sy = s.h / k.h;
        for (const p of [k.puddle, k.stake, k.beacon, k.gone, ...k.waves, ...k.bits]) if (p) { p.x *= sx; p.y *= sy; }
        k.w = s.w; k.h = s.h;
      }
      k.t = s.t;
      // what comes with the pickup that clears the level throws nothing up: the clock has stopped with it, so it could never move
      const flies = !still && s.mode === 'play';
      k.flask = lying(k.flask, s.flask, still);
      k.device = lying(k.device, s.device, still);
      if (k.device) k.device.ring = still ? 0.4 : (s.t / L.rockRing) % 1;
      if (flies) for (const e of events) if (e.type === 'flaskTaken' || e.type === 'deviceTaken') taken(e, e.type === 'flaskTaken' ? COL.waterHi : COL.steel);
      puddle(s, events, quiet, still);
      planted(s, events, still, flies, passed);
      k.bits = k.bits.filter(b => s.t - b.t0 < b.life);
      return k;
    },
  };
}

/* What the tests read of it (what shows and what came this run, never sizes or colours). */
export const itemsSeen = k => ({flask: !!k.flask, ring: k.device ? k.device.ring : null, puddle: k.puddle && k.puddle.phase, stake: k.stake && {deep: k.stake.deep, lift: k.stake.lift},
  dent: !!k.gone && !k.stake, waves: k.waves.length, flying: k.bits.length, pours: k.pours, ripples: k.ripples, thumps: k.thumps, glints: k.glints});

/* ---------------------------------------------------------------- drawing */

/* The light on an item at height y, as on the player and the rocks: the sand's, a little paler at night, and the storm's shadow. */
const tintAt = (li, y) => inLight(mix(li.tint, ITEM.night, 0.5 * li.dark), mix(WHITE, li.shade.color, shadeFall((y - li.shade.y) / li.shade.reach)));

const LEAN = [0.2, 0.07];   // how far the stake leans (radians): on its rock, and planted
const ON_ROCK = 8;          // on its rock its foot stands this far below its place, so its middle is there
const STAKES = 4;           // drawn at once at most: on its rock, planted or sinking, and two the storm takes

/* The images, made where they lie in the scene: from the bottom up what lies flat (the shadows, the glows, the water, the arc), the thumps' rings, the
   stakes, then the flask, the heaped sand and what flies; and, from over(), called once the figure is made, the drops before it. */
export function itemLayers(scene, L) {
  itemTextures(scene);
  const flat = imagePool(scene, 260, ITEM_IMAGES), rings = imagePool(scene, 24, RING_IMAGES);
  const image = () => scene.add.image(0, 0, ITEM_IMAGES.atlas, 'glow').setOrigin(0.5, FOOT / CELL).setVisible(false);
  const stakes = Array.from({length: STAKES}, () => ({cap: image(), capRim: image(), shaft: image(), shaftRim: image()}));
  const things = imagePool(scene, 260, ITEM_IMAGES);
  let front = null, used = 0;

  /* An image of a cell, rx by ry from its middle to its edges. */
  const put = (pool, key, x, y, rx, c, a, ry = rx, rot = 0) => { if (a > 0.004) pool.put(key, x, y, rx * 2, ry * 2, c, a, rot); };

  /* The stake with its foot at x, y: deep units of it under the sand, its cap lifted, leaning. */
  function stake(x, y, li, {deep = 0, lift = 0, lean = 0, size = 1}) {
    const st = stakes[used++];
    if (!st) return;
    const tint = tintAt(li, y), sh = li.shadow, len = Math.max(0, TALL + 3 - deep) * 0.8 * sh.len * size;
    put(flat, 'glow', x + len * 0.32, y + len * 0.42, len * 0.62 + 2.5, COL.figShadow, 0.42 * sh.alpha, 3.6 * sh.soft, 0.93);
    put(flat, 'glow', x + 0.6, y + 0.6, 6 * size, COL.figShadow, 0.35, 3 * size);
    for (const [part, d] of [['cap', deep - lift], ['shaft', deep]]) for (const rim of [false, true]) {
      const a = rim ? 0.8 * li.dark : 1, shows = clamp((FOOT + 0.6 - d) / CELL) * ITEM_IMAGES.box;   // its picture is cut off at the sand
      if (a <= 0.01 || shows < 1) continue;
      st[part + (rim ? 'Rim' : '')].setFrame(part + (rim ? '-rim' : ''), false, false).setOrigin(0.5, FOOT / CELL).setCrop(0, 0, ITEM_IMAGES.box, shows)
        .setPosition(x - Math.sin(lean) * d * size, y + Math.cos(lean) * d * size).setScale(CELL / ITEM_IMAGES.box * size).setRotation(lean).setTint(rim ? WHITE : tint).setAlpha(a).setVisible(true);
    }
  }

  /* Sand heaped at something's foot, r wide (on a rock a little paler at night, as the rock's rim). */
  function heap(x, y, r, li, a, rock = false) {
    const {lit, ground, shade} = lightOn(li, y).sand, pale = c => mix(c, COL.moon, rock ? 0.3 * li.dark : 0);
    put(things, 'glow', x + 1, y + 1.4, r * 1.2, shade, 0.55 * a, r * 0.5);
    put(things, 'glow', x - 0.4, y + 0.4, r, pale(lit), 0.95 * a, r * 0.42);
    put(things, 'glow', x, y + 0.8, r, pale(ground), 0.9 * a, r * 0.42);
  }

  function flask(x, y, li, size = 1) {
    const sh = li.shadow, side = CELL * size;
    put(flat, 'glow', x + 2.6 * sh.len, y + 3.4 * sh.len + 1.5, 10.5 * size, COL.figShadow, 0.5 * sh.alpha, 6 * size * sh.soft, 0.1);
    things.put('flask', x, y, side, side, tintAt(li, y), 1);
    things.put('flask-rim', x, y, side, side, WHITE, 0.85 * li.dark);
  }

  /* The faint pale glow by which it is found, and its glint. */
  function halo({x, y}, c, t, li, still) { put(flat, 'glow', x, y, 19 * (still ? 1 : 1 + 0.05 * Math.sin(t * 2.2 + x)), c, 0.42 - 0.12 * li.dark); }
  function glint(o, x, y, t) {
    if (o.glintAt === null) return;
    const f = Math.sin(clamp((t - o.glintAt) / L.itemGlintLast) * Math.PI);
    put(things, 'glint', x, y, 9 * (0.6 + 0.4 * f), WHITE, f);
  }

  function lying(k, li, still) {
    const {flask: f, device: d, t} = k;
    if (f) {
      halo(f, COL.waterHi, t, li, still);
      flask(f.x, f.y, li);
      heap(f.x + 4, f.y + 7.4, 9.5, li, 1);
      heap(f.x - 5, f.y + 7.6, 5.5, li, 0.8);
      glint(f, f.x - 3, f.y - 3, t);
    }
    if (d) {
      const y = d.y + ON_ROCK;
      put(flat, 'thin', d.x, d.y + 1, (12 + 14 * d.ring) / 0.8, COL.steel, still ? 0.5 : 0.75 * Math.sin(Math.PI * Math.sqrt(d.ring)));
      halo(d, COL.steel, t, li, still);
      stake(d.x, y, li, {lean: LEAN[0]});
      heap(d.x - 1, y, 8, li, 1, true);
      heap(d.x + 4, y + 1.6, 6, li, 0.8, true);
      glint(d, d.x + 0.5, y - TALL - 3, t);
    }
  }

  /* The damp patch keeps the trap's full size (C.puddleR), its edge darker as it dries; the water in it shrinks a little. */
  function puddle(p, C, t, li, still) {
    const {x, y, dry, wet} = p, {shade} = lightOn(li, y).sand, night = li.dark > 0.5, R = C.puddleR * WET * p.spread, r = 0.9 - 0.3 * dry;
    const there = p.there * (still ? 1 : smooth(0.1, 0.4, (t - p.born) / L.pourLast));
    put(flat, 'damp', x, y, R, mix(shade, COL.figShadow, 0.3 - 0.15 * li.dark), (0.6 - 0.12 * li.dark) * there);
    put(flat, 'edge', x, y, R, mix(shade, COL.figShadow, 0.65), (0.12 + 0.5 * dry) * (1 - 0.35 * li.dark) * there);
    put(flat, 'water', x, y, R * r, tintAt(li, y), wet * there);
    put(flat, 'sheen', x + (still ? 0 : Math.sin(t * 0.9) * 1.2), y, R * r, night ? COL.moon : WHITE, (0.45 + 0.15 * li.dark) * wet * there);
    if (!p.ripple) return;
    const q = (t - p.ripple.t0) / L.rippleLast;
    for (const lag of [0, 0.25]) {
      const f = clamp((q - lag) / (1 - lag));
      put(flat, 'soft', x + p.ripple.x, y + p.ripple.y, (4 + 13 * f) * r, night ? COL.moon : COL.waterHi, 0.42 * wet * (1 - f) * smooth(0, 0.2, f));
    }
  }

  /* A thump's ring: a low swell of sand running out, lit on its side toward the light; with reduced motion one plain soft ring. */
  function wave(w, t, li, still) {
    const q = (t - w.t0) / L.thumpLast, {lit, shade} = lightOn(li, w.y).sand;
    if (still) { put(flat, 'thin', w.x, w.y, 24 / 0.8, mix(lit, COL.moon, 0.5 * li.dark), 0.6 * (1 - q)); return; }
    const {step, half} = ringStep(1 - Math.pow(1 - q, 1.6)), a = w.power * Math.pow(1 - q, 0.9) * smooth(0, 0.08, q);
    put(rings, `dark-${step}`, w.x, w.y, half, mix(shade, COL.figShadow, 0.35), 0.95 * a);
    put(rings, `lit-${step}`, w.x, w.y, half, mix(mix(lit, WHITE, 0.35), COL.ringNight, 0.55 * li.dark), a);
  }

  /* The time the planted device has left (0 to 1): a soft arc round its foot. */
  function arc({x, y}, left) {
    const n = 72, on = left * n;
    for (const [r, c, a] of [[3.6, COL.figShadow, 0.05], [2.6, COL.steel, 0.24]]) for (let i = 0; i < on; i++) {
      const an = -Math.PI / 2 + TAU * i / n;
      put(flat, 'glow', x + Math.cos(an) * 17, y + Math.sin(an) * 17, r, c, a * Math.min(1, on - i));
    }
  }

  /* Where the device ran out: a small dent, which fades. */
  function dent(g, t, li, still) {
    const open = still ? 1 : smooth(0.3, 1, (t - g.t0) / L.sinkLast), a = 0.85 * open * (1 - clamp((t - g.t0 - L.sinkLast - L.dentStay) / L.dentFade)), {lit, shade} = lightOn(li, g.y).sand;
    put(flat, 'glow', g.x + 1.6, g.y + 1.8, 10, mix(lit, COL.moon, 0.25 * li.dark), a, 7);
    put(flat, 'glow', g.x - 0.8, g.y - 0.9, 8.5, mix(shade, COL.figShadow, 0.35), a, 5.6);
  }

  function bit(b, t, li) {
    const q = (t - b.t0) / b.life;
    if (q < 0) return;
    const {lit} = lightOn(li, b.y).sand, puff = b.kind === 'puff', e = puff ? 1 - Math.pow(1 - q, 2.2) : q;
    const c = b.color === 'sand' ? mix(lit, COL.ringNight, 0.34 * li.dark) : b.color === 'spray' ? mix(lit, COL.ringNight, 0.6 * li.dark) : b.color;
    const a = b.a * (puff ? Math.min(1, q * 8) * Math.pow(1 - q, 1.2) : b.h ? 1 : 1 - q);
    put(b.front ? front : things, b.key, b.x + b.dx * e, b.y + b.dy * e - b.h * 4 * q * (1 - q), b.r0 + (b.r1 - b.r0) * e, c, a);
  }

  /* What the storm took (97, grains.js), shrinking as it goes under; the swirl over it is drawn above the band. */
  function sinking({kind, x, y, t0}, t, li) {
    const size = 1 - clamp((t - t0) / L.buryLast), down = 14 * (1 - size);
    if (size < 0.05) return;
    if (kind === 'flask') flask(x, y, li, size);
    else if (kind === 'device') stake(x, y + ON_ROCK, li, {deep: down, lean: LEAN[0], size});
    else if (kind === 'planted') stake(x, y, li, {deep: SETTLE + down, lean: LEAN[1], size});
  }

  return {
    over() { front = imagePool(scene, 90, ITEM_IMAGES); },
    /* k: the look state; s: the run's state; li: the light; sunk: what the storm is burying (grains.js); still: reduced motion. */
    draw(k, s, li, sunk, still) {
      const pools = [flat, rings, things, front], t = k.t;
      used = 0;
      for (const p of pools) p.begin();
      for (const st of stakes) for (const im of Object.values(st)) im.setVisible(false);
      if (k.puddle) puddle(k.puddle, s.tuning, t, li, still);
      lying(k, li, still);
      for (const w of k.waves) wave(w, t, li, still);
      if (s.beacon) arc(s.beacon, clamp(s.beacon.t / s.tuning.deviceBeat));
      if (k.gone) dent(k.gone, t, li, still);
      if (k.stake) {
        stake(k.stake.x, k.stake.y, li, {...k.stake, lean: LEAN[1]});
        heap(k.stake.x, k.stake.y + 0.6, k.stake.heap, li, k.stake.there);
      }
      for (const p of sunk) sinking(p, t, li);
      for (const b of k.bits) bit(b, t, li);
      for (const p of pools) p.end();
    },
  };
}
