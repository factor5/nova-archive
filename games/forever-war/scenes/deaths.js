/* Long Tour: enemy deaths and hit-stop (README 4.14, style B, the soft burst, from the prototype on the branch
   prototype/long-tour-deaths). Looks only: nothing here changes a rule or a hit circle, and hit-stop pauses the game without
   changing what happens in it. A kill shows a white core flash, a soft puff in the enemy's own drifting colour, a ring that
   grows and fades (56) and a few fragments in the run's family's look (57); the shielded enemy's bubble shatters into its
   edges and small hex cells; the splitter's two halves move apart to where its pieces appear, its seam flashing, and the pieces
   show as the halves reach them (the field holds them back). Size by the
   hit circle; a later mark only slightly brighter. With reduced motion only the killed enemy fading out. Everything in a death
   is fixed at its start from its own looks generator. Sizes and times in ../tuning.js (C.death), colours in look.js (DEATH).
   Phaser is never imported: the field passes in its Graphics, drawn on with the shared pen (pen.js), its own soft glows
   (the shared glow texture, from a pool of its own) and the killed enemy's painting (enemies.js, with depth: README 4.11). The hit-stop's clock is the glue's (../hitstop.js). */
import {DEATH, C as COL, looks, mix} from './look.js';
import {pen} from './pen.js';
import {drawEnemy, BUBBLE} from './enemies.js';

const TAU = Math.PI * 2;
const ease = f => 1 - Math.pow(1 - Math.min(1, Math.max(0, f)), 3);
/* How far a thing that starts at speed v and slows with drag k has moved after t seconds. */
const drift = (v, t, k) => v * (1 - Math.exp(-k * t)) / k;
const ngon = (n, r, rot = 0) => Array.from({length: n}, (_, i) => [Math.cos(rot + i / n * TAU) * r, Math.sin(rot + i / n * TAU) * r]);
const between = ([a, b], u) => a + (b - a) * u;

/* A death that starts at play time t. o: the enemy as it died: {id, kind, family, r (its hit circle), x, y, a (the way it
   faced), aim (a ranged one's barrel), mk, step, P (its mark, colour step and palette), shield (its bubble: 2 whole, 1
   cracked, 0 none), crackAge, seed (the run's), to (a splitter's: where its two pieces appear, [x, y] each)}. */
export function makeDeath(o, t, K) {
  const r = looks((o.seed ^ Math.imul(o.id + 1, 0x9e3779b1)) | 0), sc = o.r / 9, F = K.frag, Pf = K.puff;
  const d = {...o, t0: t, sc, b: 1 + K.mark * o.mk, frags: [], puffs: [], shards: [], cells: [], to: o.to || []};
  if (d.to.length === 2) {   // half 1 (the side at +y of its seam) goes to the piece that lies more on that side
    const side = ([x, y]) => -(x - o.x) * Math.sin(o.a) + (y - o.y) * Math.cos(o.a);
    if (side(d.to[0]) < side(d.to[1])) d.to = [d.to[1], d.to[0]];
  }
  for (let i = 0; i < F.n; i++) d.frags.push({ang: (i + r() * 0.8) / F.n * TAU, v: between(F.v, r()) * sc, spin: (r() - 0.5) * F.spin,
    rot: r() * TAU, size: between(F.size, r()) * sc, kind: i % 3, life: K.life * between(F.life, r())});
  for (let i = 0; i < Pf.n; i++) d.puffs.push({ang: r() * TAU, v: between(Pf.v, r()) * sc, r0: between(Pf.r, r()) * sc});
  if (o.kind === 'shielded') {
    const S = K.shield, hx = ngon(6, o.r + BUBBLE, 0.52);   // the bubble's edges, as enemies.js draws it
    hx.forEach((u, i) => {
      const v = hx[(i + 1) % 6];
      d.shards.push({u, v, out: Math.atan2(u[1] + v[1], u[0] + v[0]), v0: between(S.v, r()), spin: (r() - 0.5) * S.spin});
    });
    for (let i = 0; i < S.cells; i++) d.cells.push({ang: r() * TAU, d0: r() * S.cellOut, v: between(S.cellV, r()), spin: (r() - 0.5) * S.cellSpin});
  }
  return d;
}

/* A fragment of size s in the family's look (57), drawn with pen f (which carries its alpha). */
function fragment(f, family, kind, s, P) {
  if (family === 'geometry') {   // straight-edged shards
    f.poly([[s, 0], [-s * 0.6, s * 0.55], [-s * 0.35, -s * 0.6]], {f: P.body, s: COL.ink, lw: 0.6}); f.line(s * 0.6, 0, -s * 0.4, 0, P.hi, 0.4);
  } else if (family === 'carapace') {   // shell bits
    const pts = Array.from({length: 9}, (_, i) => { const u = 3.5 + 2.4 * i / 8; return [Math.cos(u) * s * 1.1, Math.sin(u) * s * 0.8]; });
    f.poly(pts, {f: P.body, s: P.dk, lw: 0.6});
  } else if (family === 'drones') {   // parts and rotors
    if (kind === 0) { f.circ(0, 0, s * 0.8, {s: P.body, lw: 0.6}); f.line(-s * 0.8, 0, s * 0.8, 0, P.hi, 0.5); }
    else {
      f.poly([[-s * 0.7, -s * 0.4], [s * 0.7, -s * 0.4], [s * 0.7, s * 0.4], [-s * 0.7, s * 0.4]], {f: P.dk, s: P.body, lw: 0.6});
      if (kind === 1) f.circ(0, 0, s * 0.18, {f: P.core});
    }
  } else {   // crystal: see-through shards
    f.poly([[s * 1.1, 0], [-s * 0.5, s * 0.5], [-s * 0.5, -s * 0.5]], {f: P.body, fa: 0.7, s: P.hi, lw: 0.5});
    f.line(s * 1.1, 0, -s * 0.5, 0, P.hi, 0.4, 0.5);
  }
}

/* Draw death d at play time t on out: {g, the field's Graphics for the deaths; glow(x, y, r, colour, alpha), its soft glow;
   sprite and light, the killed enemy's painting and its lights' glows (enemies.js drawEnemy)}. still: reduced motion. EK: C.enemy. Returns false once it is over, so
   the field can drop it. */
export function drawDeath(out, d, t, still, K, EK) {
  const age = t - d.t0, {P, b} = d, R0 = d.r, {g, glow} = out;
  const enemy = (o = {}) => drawEnemy({g, sprite: out.sprite, glow: out.light}, d.family, d.kind, {r: d.r, x: d.x, y: d.y, a: d.a, mk: d.mk, step: d.step, P, t, seed: 0, still: true,
    aim: d.aim, shield: d.shield, crackAge: d.crackAge + age, ...o}, EK);
  if (still) {   // reduced motion: the enemy fades out where it died, nothing else
    if (age >= K.fade) return false;
    enemy({fade: 1 - age / K.fade});
    return true;
  }
  if (age >= K.life) return false;
  const Rg = K.ring;
  if (age < Rg.seconds) {   // the ring (56), and a soft glow under it
    const f = age / Rg.seconds, e = ease(f);
    glow(d.x, d.y, R0 * between(Rg.glow, e), P.core, Rg.glowA * b * (1 - f));
    g.lineStyle(between(Rg.lw, f) * d.sc, mix(P.core, DEATH.white, DEATH.ring), Math.min(1, Rg.a * b * (1 - f)));
    g.strokeCircle(d.x, d.y, R0 * (1 + Rg.grow * e));
  }
  const Fl = K.flash;
  if (age < Fl.seconds) {   // the white core flash
    const f = 1 - age / Fl.seconds;
    glow(d.x, d.y, R0 * Fl.r, DEATH.white, Fl.a * b * f);
    g.fillStyle(DEATH.white, Math.min(1, b * f)); g.fillCircle(d.x, d.y, R0 * Fl.dot * f);
  }
  const Pf = K.puff;
  if (age < Pf.seconds) {   // the soft puff in the enemy's colour, cooling from its core colour to its body colour
    const f = age / Pf.seconds, dd = p => drift(p.v, age, Pf.drag);
    for (const p of d.puffs) glow(d.x + Math.cos(p.ang) * dd(p), d.y + Math.sin(p.ang) * dd(p), p.r0 * (1 + Pf.grow * ease(f)),
      mix(P.core, P.body, f), Pf.a * b * (1 - f));
  }
  d.frags.forEach((fr, i) => {   // the fragments (57); a splitter keeps half, its halves are the show
    if (age >= fr.life || (d.kind === 'splitter' && i % 2)) return;
    const k = age / fr.life, dd = drift(fr.v, age, K.frag.drag);
    const f = pen(g, d.x + Math.cos(fr.ang) * dd, d.y + Math.sin(fr.ang) * dd, fr.rot + fr.spin * dd / Math.max(1, fr.v) * 3, 1,
      Math.min(1, b * (1 - k * k)));
    fragment(f, d.family, fr.kind, fr.size, P);
  });
  const S = K.shield;
  if (d.kind === 'shielded' && age < S.seconds) {   // the bubble shatters: its edges fly out, its hex cells drift with them
    const f = age / S.seconds, o = pen(g, d.x, d.y, d.a);
    for (const s of d.shards) {
      const dd = drift(s.v0, age, S.drag);
      o.sub(Math.cos(s.out) * dd, Math.sin(s.out) * dd, s.spin * age).line(s.u[0], s.u[1], s.v[0], s.v[1], P.core, S.lw, Math.min(1, S.a * b * (1 - f)));
    }
    for (const c of d.cells) {
      const dd = c.d0 + drift(c.v, age, S.drag);
      o.sub(Math.cos(c.ang) * dd, Math.sin(c.ang) * dd, c.spin * age).poly(ngon(6, S.cellR),
        {f: P.core, fa: S.cellFill * (1 - f), s: P.core, sa: Math.min(1, S.cellA * b * (1 - f)), lw: S.cellLw});
    }
  }
  const Sp = K.split;
  if (d.kind === 'splitter' && age < Sp.fadeBy) {   // the halves move apart to where its pieces appear, then fade
    const e = ease(age / Sp.seconds), al = age < Sp.seconds ? 1 : 1 - (age - Sp.seconds) / (Sp.fadeBy - Sp.seconds);
    [1, -1].forEach((k, i) => {   // each half towards its piece (or Sp.apart along the seam if the piece is not known)
      const [tx, ty] = d.to[i] || [d.x - Math.sin(d.a) * Sp.apart * k, d.y + Math.cos(d.a) * Sp.apart * k];
      enemy({x: d.x + (tx - d.x) * e, y: d.y + (ty - d.y) * e, half: k, fade: Math.max(0, al)});
    });
    if (age < Sp.seconds) {   // the seam flashing white
      const f = 1 - age / Sp.seconds, o = pen(g, d.x, d.y, d.a);
      glow(d.x, d.y, Sp.glow, P.core, Sp.glowA * b * f);
      o.line(-R0, 0, R0, 0, DEATH.white, Sp.lw, Math.min(1, b * f));
    }
  }
  return true;
}
