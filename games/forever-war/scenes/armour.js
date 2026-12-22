/* Long Tour: armour on the ship (README 4.17, style A, hard metal). Looks only: nothing here changes a rule. The flank plates
   show the armour points left, one mirrored pair per point from nose to tail; a lost pair leaves a dark bolted mount, and a spot
   beyond the most armour the run has had shows nothing. A hit breaks off the rearmost pair in fragments; the hurt grace shows a
   hex shimmer in place of the old blink; at 1 armour sparks spit from a bare mount now and then; after the +1 armour upgrade the
   new pair slides in and locks on with a flash when travel starts. This file is the model the field draws from (plates,
   broken, sparking, tracker); the field (scenes/field.js) draws it, and scenes/ships.js paints the plates and mounts. */
import * as S from '../sim/index.js';
import {ARMOUR, mix} from './look.js';
import {rgba} from './bodies.js';

const T = S.tuning;
/* One plate spot per flank for each armour point a player can have. */
export const SLOTS = T.armourMax;

/* What each plate spot shows, nose to tail, for armour points left and the most the run has had: 'plate' or 'mount'. */
export function plates(armour, most) {
  const n = Math.min(SLOTS, Math.max(most, armour));
  return Array.from({length: n}, (_, i) => (i < armour ? 'plate' : 'mount'));
}

/* The spot whose pair a hurt event breaks off: the rearmost one left, so the plates empty from the tail towards the nose. */
export const broken = e => Math.max(0, e.armour);

/* Whether the ship spits sparks (idea 33): at 1 armour, while the ship is drawn (a fight or travel), until the run ends. */
export const sparking = s => s.player.armour === 1 && !s.end && (s.mode === 'fight' || s.mode === 'travel');

/* A run's armour marks, worked out from frame to frame: track(s, still) returns {most, lock}, the most armour the run has had
   and the lock-on under way ({slot, at}: the spot, and the play time it started, or null). A pair gained (the +1 armour
   upgrade, picked while the ship is not drawn) locks on from the first frame the ship is drawn again, travel's first, for
   K.lockSeconds of play time; a hit cancels it. With reduced motion (still) the new pair shows at once. */
export function tracker(K) {
  let armour = null, most = T.armour, lock = null;
  return (s, still) => {
    const a = Math.max(0, s.player.armour), drawn = s.mode === 'fight' || s.mode === 'travel';
    if (armour != null && a > armour) lock = still ? null : {slot: a - 1, at: null};
    else if (armour != null && a < armour) lock = null;
    armour = a; most = Math.max(most, a);
    if (lock && lock.at == null && drawn) lock.at = s.t;
    if (lock && lock.at != null && s.t - lock.at >= K.lockSeconds) lock = null;
    return {most, lock: lock && {...lock}};
  };
}

/* ---- Drawing (style A). Phaser is never imported: the field passes in its Graphics and a glow callback. Pieces live in world
   units and age on play time, so they freeze on pause and in a hit-stop. A: C.armour in ../tuning.js; colours: look.js ARMOUR. */

const lerp = ([a, b], f) => a + (b - a) * f;
const easeCubic = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
/* A unit direction (nx, ny) turned by a. */
const turned = (nx, ny, a) => [nx * Math.cos(a) - ny * Math.sin(a), nx * Math.sin(a) + ny * Math.cos(a)];

/* A hot streak from (x, y), thrown along (nx, ny) within spread, at a speed from range, keeping carry of the ship's velocity v. */
function streak(x, y, nx, ny, v, range, A, rnd) {
  const W = A.streaks, sp = lerp(range, rnd()), [dx, dy] = turned(nx, ny, (rnd() * 2 - 1) * W.spread);
  const life = lerp(W.life, rnd());
  return {kind: 'streak', x, y, vx: dx * sp + v.x * W.carry, vy: dy * sp + v.y * W.carry, life, max: W.life[1]};
}

/* The pieces of a pair breaking off (idea 31), one flank at a time: at each place {x, y, nx, ny} (the plate's spot and the
   flank's outward direction, world units), a flash, sharp shards and hot streaks. v: the ship's velocity; rnd: the scenes'
   looks generator. */
export function breakOff(places, v, A, rnd) {
  const out = [], D = A.shards;
  for (const {x, y, nx, ny} of places) {
    out.push({kind: 'flash', x, y, life: A.flash.seconds, max: A.flash.seconds});
    for (let i = 0; i < D.n; i++) {
      const sp = lerp(D.speed, rnd()), [dx, dy] = turned(nx, ny, (rnd() * 2 - 1) * D.spread);
      out.push({kind: 'shard', x, y, vx: dx * sp + v.x * D.carry, vy: dy * sp + v.y * D.carry, a: rnd() * 6.28,
        va: (rnd() * 2 - 1) * D.spin, size: lerp(D.size, rnd()), life: lerp(D.life, rnd()), max: D.life[1],
        pts: [[1, 0], [-0.4 - 0.4 * rnd(), 0.5 + 0.5 * rnd()], [-0.3 - 0.5 * rnd(), -0.4 - 0.6 * rnd()]]});
    }
    for (let i = 0; i < A.streaks.n; i++) out.push(streak(x, y, nx, ny, v, A.streaks.speed, A, rnd));
  }
  return out;
}

/* A burst of sparks at 1 armour (idea 33) from place {x, y, nx, ny}. */
export function sparks(place, v, A, rnd) {
  const [lo, hi] = A.sparks.n, n = lo + Math.floor(rnd() * (hi - lo + 1));
  return Array.from({length: n}, () => streak(place.x, place.y, place.nx, place.ny, v, A.sparks.speed, A, rnd));
}

/* Ages the pieces by dt (play time): they slow with their drag and spin; returns the ones still alive. */
export function age(bits, dt, A) {
  for (const p of bits) {
    p.life -= dt;
    if (p.vx != null) {
      const k = Math.exp(-(p.kind === 'shard' ? A.shards.drag : A.streaks.drag) * dt);
      p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    if (p.va) p.a += p.va * dt;
  }
  return bits.filter(p => p.life > 0);
}

/* Draws the pieces: the shards on under (under the ship), the streaks on top (added light), the flashes as glows
   (glow(x, y, r, colour, alpha), added). */
export function drawBits(under, top, glow, bits, A) {
  for (const p of bits) {
    const f = Math.max(0, p.life / p.max);
    if (p.kind === 'shard') {
      const c = Math.cos(p.a) * p.size, s = Math.sin(p.a) * p.size;
      const pts = p.pts.map(([x, y]) => ({x: p.x + x * c - y * s, y: p.y + x * s + y * c}));
      const D = A.shards;
      under.fillStyle(mix(ARMOUR.metal, ARMOUR.rivet, D.dark[0] + D.dark[1] * (1 - f)), Math.min(1, f * D.fade)); under.fillPoints(pts, true);
      under.lineStyle(D.line, ARMOUR.white, D.lineA * f); under.strokePoints(pts, true, true);
    } else if (p.kind === 'streak') {
      const W = A.streaks;
      top.lineStyle(W.w, mix(ARMOUR.white, ARMOUR.sparkCool, 1 - f), Math.min(1, f * W.fade));
      top.lineBetween(p.x, p.y, p.x - p.vx * W.len, p.y - p.vy * W.len);
    } else if (p.kind === 'flash') {
      glow(p.x, p.y, A.flash.r, ARMOUR.flashEdge, A.flash.edgeA * f);
      glow(p.x, p.y, A.flash.r * A.flash.core, ARMOUR.white, f);
    }
  }
}

/* The hex shimmer (idea 32), painted once on ctx at (0, 0) in ship units: with band null, the lattice inside the circle and the
   ring at its edge (their alphas relative: the field sets the image's alpha each frame); with band an x, the lattice stroked
   bright only in a soft band across x (one of the sweep's painted positions). */
export function paintShimmer(ctx, A, band) {
  const H = A.shimmer, R = H.r, r = H.cell, w = r * Math.sqrt(3), lattice = new Path2D();
  for (let row = -Math.ceil(R / (r * 1.5)) - 1; row <= Math.ceil(R / (r * 1.5)) + 1; row++) {
    for (let col = -Math.ceil(R / w) - 1; col <= Math.ceil(R / w) + 1; col++) {
      const cx = col * w + (row & 1 ? w / 2 : 0), cy = row * r * 1.5;
      if (Math.hypot(cx, cy) > R + r) continue;
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI / 6 + i * Math.PI / 3, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i) lattice.lineTo(x, y); else lattice.moveTo(x, y);
      }
    }
  }
  const col = a => rgba(ARMOUR.shimmer, a);
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
  if (band == null) {
    ctx.strokeStyle = col(H.latticeA); ctx.lineWidth = H.line; ctx.stroke(lattice);
    ctx.strokeStyle = col(H.ringA); ctx.lineWidth = H.ring; ctx.beginPath(); ctx.arc(0, 0, R - H.ringIn, 0, Math.PI * 2); ctx.stroke();
  } else {
    const B = H.band, g = ctx.createLinearGradient(band - B.w, 0, band + B.w, 0);
    g.addColorStop(0, col(0)); g.addColorStop(0.5, col(B.a)); g.addColorStop(1, col(0));
    ctx.strokeStyle = g; ctx.lineWidth = B.line; ctx.stroke(lattice);
  }
  ctx.restore();
}

/* The shimmer's look in the hurt grace: g the grace left (1 to 0), t play time. Its lattice's alpha, flickering fast and fading
   in the grace's last part (still with reduced motion), and which painted band position shows (null: none). */
export function shimmer(g, t, still, A) {
  const H = A.shimmer;
  if (still) return {a: H.still, band: null};
  const a = H.a * Math.min(1, g / H.fadeLast) * (H.low + (1 - H.low) * Math.sin(t * H.flicker));
  const at = ((1 - g) * H.band.sweeps) % 1;
  return {a: Math.max(0, a), band: Math.min(H.band.frames - 1, Math.floor(at * H.band.frames))};
}
/* The x (ship units) of the band's painted position i. */
export const bandX = (i, A) => -A.shimmer.r + (i + 0.5) / A.shimmer.band.frames * 2 * A.shimmer.r;

/* The lock-on (idea 34) at progress p (0 to 1): how far outside the flank the plate still is (ship units), and the flash's
   strength (0 before it starts). */
export function lockLook(p, A) {
  const L = A.lock;
  return {off: (1 - easeCubic(p / L.slideShare)) * L.slide, flash: p > L.flashAt ? 1 - (p - L.flashAt) / (1 - L.flashAt) : 0};
}
