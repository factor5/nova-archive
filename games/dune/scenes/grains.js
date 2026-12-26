/* Spice Run: what the storm's wind carries over the field (README 10.7, build 3). Two parts, both the scenes' own, never rules:
   - blownLook(): the look state, worked out each frame from the run's state on its own clock, with the scenes' seeded randomness:
     the blown grains (78, 93, 96: thin streams down the field with the wind, more as the storm comes close, thrown ahead of its
     front, streaking across the field in a surge, blown back by the gust when spice pushes the storm back, 95); the dust devils
     (81: a few per level, by day only, always moving down the field with the wind, none with reduced motion); and what the storm
     took (97: spice, a rich piece, the flask, the device), going under with a small swirl. All swept away at a new level.
   - drawGrains(), drawSwirls(), drawDevils(): drawn as images of the worms' soft glow and puff (worm.js), one quad each, so nothing is a line.
   Colours are in look.js and the light, first-guess numbers in tuning.js; the shapes' numbers are the drawing. */
import {COL, SPICE, mix} from './look.js';
import {lightOn} from './light.js';
import {glow, puff} from './worm.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const FIELD = 360 * 640;   // the field the grains' numbers are for; a larger one gets more

/* The items lying on the sand that the storm can take: [{kind, x, y}]. */
function lying(s) {
  const at = (kind, p) => ({kind, x: p.x, y: p.y});
  return [...s.spice.map(p => at('spice', p)), ...(s.patch ? s.patch.pieces.map(p => at('rich', p)) : []),
    ...(s.flask ? [at('flask', s.flask)] : []), ...(s.device ? [at('device', s.device)] : []), ...(s.beacon ? [at('planted', s.beacon)] : [])];
}

/* What the storm took between two frames: what lay on the sand (before, from lying()), is gone now, and lies behind its front (what
   you pick up never does: the storm would have taken it first). */
function taken(before, now, storm) {
  return before.filter(p => p.y < storm && !now.some(q => q.kind === p.kind && q.x === p.x && q.y === p.y));
}

/* rnd: the scenes' seeded randomness; L: the look tuning. */
export function blownLook(rnd, L) {
  const k = {t: null, level: null, w: 0, h: 0, grains: [], devils: [], sunk: [], buried: 0, items: [], due: 0, nextDevil: 0, gusts: 0};
  const pick = ([a, b]) => a + rnd() * (b - a);

  function grain(li, x, y, speed) {
    const sp = speed * (0.7 + rnd() * 0.6), lean = li.wind.x / li.wind.y;
    k.grains.push({x, y, vx: sp * (lean + (rnd() - 0.5) * 0.5), vy: sp, age: 0, life: 0.6 + rnd() * 1.1});
  }

  function blow(s, {front, gale, gusts}, li, dt) {
    const size = s.w * s.h / FIELD, near = clamp((front - L.grainFront[0]) / (L.grainFront[1] - L.grainFront[0])), top = Math.max(0, front);
    const [calm, more, ahead] = L.grainSpeed, x = () => rnd() * (s.w + 60) - 60;   // they lean right as they fly, so some start off the left
    for (k.due += (L.grainCalm + L.grainNear * near + L.grainGale * gale) * size * dt; k.due >= 1; k.due--) {
      if (k.grains.length >= L.grainMax) { k.due = 0; break; }
      if (rnd() < L.grainAhead) grain(li, x(), top + rnd() * 10, calm + more * gale + ahead);
      else grain(li, x(), top + rnd() * (s.h - top), calm + more * gale);
    }
    // spice pushed the storm back: a gust blows sand up the field along its front
    if (gusts > k.gusts) for (let i = 0; i < L.gustGrains * s.w / 360 && front > 0; i++) grain(li, rnd() * s.w, front + rnd() * 8, -pick(L.gustSpeed));
    k.gusts = gusts;
    for (const g of k.grains) { g.age += dt; g.x += g.vx * dt; g.y += g.vy * dt; }
    k.grains = k.grains.filter(g => g.age < g.life && g.y < s.h + 20 && g.x < s.w + 20 && g.y > front - 40);
  }

  function devils(s, {front}, li, dt, off) {
    if (off) { k.devils.length = 0; return; }
    k.nextDevil -= dt;
    if (k.nextDevil <= 0 && k.devils.length < L.devilMax) {
      k.nextDevil = pick(L.devilEvery);
      k.devils.push({x: s.w * (0.1 + 0.8 * rnd()), y: Math.max(0, front) + 30, age: 0, spin: 0, sway: rnd() * TAU});
    }
    const [calm, more] = L.devilSpeed;
    for (const d of k.devils) {
      d.age += dt; d.spin += dt * 5;
      d.y += (calm + more * li.wind.strength) * dt;
      d.x += (Math.sin(d.age * 0.8 + d.sway) * 10 + 4 * li.wind.strength) * dt;
    }
    k.devils = k.devils.filter(d => d.y < s.h + 30 && d.y > front);
  }

  return {
    /* Follow the run to state s (once a frame). storm: storm.js's look; li: the light; night: whether the level is played at
       night; still: reduced motion. Returns the look: {grains, devils, sunk, buried (how many the storm took this run)}. */
    update(s, storm, li, night, still) {
      const fresh = k.t === null || s.t < k.t;
      if (fresh || s.level !== k.level) {
        if (fresh) k.buried = 0;
        Object.assign(k, {level: s.level, w: s.w, h: s.h, grains: [], devils: [], sunk: [], items: [], due: 0, nextDevil: pick(L.devilEvery) / 3, gusts: storm.gusts});
        k.t = s.t;
      }
      // the phone turned: everything scales with the world
      if (k.w !== s.w || k.h !== s.h) {
        const sx = s.w / k.w, sy = s.h / k.h;
        for (const p of [...k.grains, ...k.devils, ...k.sunk]) { p.x *= sx; p.y *= sy; }
        k.items = [];
        k.w = s.w; k.h = s.h;
      }
      const dt = s.t - k.t, now = lying(s);
      k.t = s.t;
      for (const p of taken(k.items, now, s.storm)) { k.sunk.push({...p, t0: s.t, a: rnd() * TAU}); k.buried++; }
      k.items = now;
      k.sunk = k.sunk.filter(p => s.t - p.t0 < L.buryLast);
      if (dt > 0) { blow(s, storm, li, dt); devils(s, storm, li, dt, night || still); }
      return k;
    },
  };
}

/* The grains: thin soft streaks along their way, longer in a gale, each fading in and out; fainter at night. */
export function drawGrains(pool, k, gale, li) {
  const c = mix(li.pal.lit, COL.grain, 0.3), len = 0.02 + 0.03 * gale, op = (0.4 + 0.25 * gale) * (1 - 0.4 * li.dark);
  for (const g of k.grains) {
    const l = Math.hypot(g.vx, g.vy) * len / 2 + 0.9;
    glow(pool, g.x, g.y, l, c, Math.sin(clamp(g.age / g.life) * Math.PI) * op, 0.9, Math.atan2(g.vy, g.vx));
  }
}

/* The swirl of sand closing over what the storm took (of rose gold dust over spice, 10.9): as pale as the grains, or the band would
   hide it at night. */
export function drawSwirls(pool, k, t, li, L) {
  const op = 0.6 * (1 - 0.4 * li.dark);
  for (const p of k.sunk) {
    const q = clamp((t - p.t0) / L.buryLast), r = 10 * (1 - q), c = p.kind === 'spice' || p.kind === 'rich' ? SPICE.dustPale : li.pal.lit;
    for (let i = 0; i < 9; i++) {
      const a = p.a + i / 9 * TAU + q * 7;
      glow(pool, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 4.5, c, op * (1 - q));
    }
  }
}

/* The dust devils: a pale, soft spiral seen from above, two arms trailing the way it turns round a middle that turns faster; it
   fades in, and out again at the field's lower edge. */
export function drawDevils(pool, k, h, li) {
  for (const d of k.devils) {
    const c = lightOn(li, d.y).sand.lit;   // in the storm's shadow near its front
    const fade = clamp(d.age / 1.2) * clamp((h + 30 - d.y) / 60);
    const at = (a, r, size, op) => puff(pool, d.x + Math.cos(a) * r, d.y + Math.sin(a) * r * 0.85, size, c, op * fade);
    for (let i = 0; i < 3; i++) at(d.spin * 1.8 + i / 3 * TAU, 2.2, 4, 0.45);
    for (const arm of [0, Math.PI]) for (let i = 0; i < 7; i++) at(d.spin + arm - i * 0.42, 4 + i * 2.2, 4 + i * 0.7, 0.55 - i * 0.055);
  }
}
