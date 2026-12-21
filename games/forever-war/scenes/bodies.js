/* Long Tour: the soft bodies of the sky (README 4.9, round 3, style B, photographic): the star, the planets with their rings
   and moons, the collapsar and a planet's edge, painted with canvas gradients into a 2D context whose units are world units.
   The field (scenes/field.js) paints each once per system, sky age, stasis and size into a canvas texture and shows it as an
   image, so a frame costs about what the flat bodies did. Every colour is passed in already toned, scorched and drained as
   the sky needs, and goes through v (the field's veil) as it is painted. Numbers: C.sky.soft in ../tuning.js. Looks only. */
import {SKY, mix, looks} from './look.js';

const TAU = Math.PI * 2;
/* A colour number as a CSS colour with alpha a (kept to 0 to 1), for canvas painting. */
export const rgba = (c, a) => `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${a < 0 ? 0 : a > 1 ? 1 : a})`;
const disc = (ctx, x, y, r, style) => { ctx.fillStyle = style; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
/* A radial gradient from r0 to r1 round (x, y) with stops [at, colour, alpha]. */
function radial(ctx, x, y, r0, r1, stops, v) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, c, a] of stops) g.addColorStop(at, rgba(v(c), a));
  return g;
}
/* A see-through layer the size of ctx's canvas, with the same units, for parts that need their own compositing; put() lays it
   over ctx. */
function layer(ctx) {
  const cv = document.createElement('canvas');
  cv.width = ctx.canvas.width; cv.height = ctx.canvas.height;
  const q = cv.getContext('2d');
  q.setTransform(ctx.getTransform());
  return q;
}
const put = (ctx, q) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(q.canvas, 0, 0); ctx.restore(); };
/* Half of a flat glowing band round (0, 0) (back: the far half), tilted by tilt and flattened by flat: a disc of radius out
   filled with style (a radial gradient from the context, so it is flattened with it). */
function halfBand(ctx, out, tilt, flat, back, style) {
  ctx.save(); ctx.rotate(tilt);
  ctx.beginPath(); ctx.rect(-out, back ? -out : 0, 2 * out, out); ctx.clip();
  ctx.scale(1, flat);
  disc(ctx, 0, 0, out, style(ctx));
  ctx.restore();
}

/* How far a star's painting reaches from its centre (its corona is the field's shared glow). */
export const starExtent = (r, K) => r * K.star.fade;

/* A star of radius r and colour c at (0, 0): a white-hot centre fading smoothly into its colour, with no hard outer edge. */
export function paintStar(ctx, r, c, v, K) {
  const S = K.star, e = S.full / S.fade;
  disc(ctx, 0, 0, r * S.fade, radial(ctx, 0, 0, 0, r * S.fade,
    [[0, SKY.light, 1], [e * S.mid, mix(c, SKY.light, S.light), 1], [e, c, S.a], [1, c, 0]], v));
}

/* How far a planet's painting reaches from its centre: its atmosphere, its ring, its moon. */
export function planetExtent(p, K) {
  let E = p.r * K.planet.atm.to;
  if (p.ring != null) E = Math.max(E, p.r * K.ring.to);
  if (p.moon) E = Math.max(E, p.moon.d * p.r + p.moon.r);
  return E + 1;
}

/* A planet p at (0, 0), lit from the angle light: the far half of its ring, the body (shaded, with a highlight), its burning
   cracks, its atmosphere on the lit side, the near half of its ring, then its moon.
   col: {c, moon, limb, fire} its colour, its moon's, the air's blue and the fire's (null unless it burns). */
export function paintPlanet(ctx, p, light, col, v, K) {
  const r = p.r, c = col.c;
  if (p.ring != null) ring(ctx, p, c, light, true, v, K);
  shaded(ctx, 0, 0, r, c, light, v, K.planet, 1, true);
  if (col.fire != null) cracks(ctx, p, light, col.fire, v, K.burn);
  atmosphere(ctx, r, c, light, col.limb, v, K.planet.atm);
  if (p.ring != null) ring(ctx, p, c, light, false, v, K);
  if (p.moon) {   // shaded like a tiny planet, lit from the star's side
    const m = p.moon;
    shaded(ctx, Math.cos(m.a) * m.d * r, Math.sin(m.a) * m.d * r, m.r, col.moon, light, v, K.planet, K.moon, false);
  }
}

/* A body of radius r at (x, y): its night side, the day side blending in towards the light and lit at its limb, a highlight
   (planets only), and limb darkening at strength times the planet's. */
function shaded(ctx, x, y, r, c, light, v, P, strength, highlight) {
  const ex = Math.cos(light), ey = Math.sin(light);
  disc(ctx, x, y, r, rgba(v(mix(c, SKY.night, P.night)), 1));
  const day = ctx.createLinearGradient(x - ex * r, y - ey * r, x + ex * r, y + ey * r);
  day.addColorStop(0, rgba(v(c), 0)); day.addColorStop(Math.max(0, P.mid - P.term / 2), rgba(v(c), 0));
  day.addColorStop(Math.min(1, P.mid + P.term / 2), rgba(v(c), 1)); day.addColorStop(1, rgba(v(mix(c, SKY.light, P.lit)), 1));
  disc(ctx, x, y, r, day);
  if (highlight) {
    const hx = x + ex * r * P.hl.at, hy = y + ey * r * P.hl.at, hc = mix(c, SKY.light, P.hl.mix);
    disc(ctx, x, y, r, radial(ctx, hx, hy, 0, r * P.hl.r, [[0, hc, P.hl.a], [1, hc, 0]], v));
  }
  disc(ctx, x, y, r, radial(ctx, x, y, r * P.limb.from, r, [[0, SKY.night, 0], [1, SKY.night, P.limb.a * strength]], v));
}

/* The atmosphere: a thin glow round the rim, shown only on the lit side. */
function atmosphere(ctx, r, c, light, limb, v, A) {
  const q = layer(ctx), air = mix(mix(c, limb, A.limb), SKY.light, A.light), ex = Math.cos(light), ey = Math.sin(light);
  const rim = (1 - A.from) / (A.to - A.from);
  disc(q, 0, 0, r * A.to, radial(q, 0, 0, r * A.from, r * A.to, [[0, air, 0], [rim, air, A.a], [1, air, 0]], v));
  q.globalCompositeOperation = 'destination-in';   // keep it on the lit side only
  const side = q.createLinearGradient(-ex * r, -ey * r, ex * r, ey * r);
  side.addColorStop(A.side[0], 'rgba(0,0,0,0)'); side.addColorStop(A.side[1], 'rgba(0,0,0,1)');
  q.fillStyle = side; q.fillRect(-r * A.to, -r * A.to, 2 * r * A.to, 2 * r * A.to);
  put(ctx, q);
}

/* Half a ring (back: the far half), flattened and tilted as the flat rings were: a see-through band, brightest in the middle and
   fading to both edges; the far half darkened where the planet's shadow falls, away from the star, with soft sides. */
function ring(ctx, p, c, light, back, v, K) {
  const R = K.ring, r = p.r, out = r * R.to + 1, rc = mix(c, SKY.light, R.light), q = layer(ctx);
  halfBand(q, out, p.ring, 0.5 / 1.9, back,
    c2 => radial(c2, 0, 0, r * R.from, r * R.to, [[0, rc, 0], ...R.stops.map(([at, a]) => [at, rc, a]), [1, rc, 0]], v));
  if (back) {
    const S = R.shadow, w = r * S.w / 2;
    q.globalCompositeOperation = 'source-atop';
    q.save(); q.rotate(light + Math.PI);
    const sh = q.createLinearGradient(0, -w, 0, w), n = rgba(v(SKY.night), S.a), clear = rgba(v(SKY.night), 0);
    sh.addColorStop(0, clear); sh.addColorStop(S.soft, n); sh.addColorStop(1 - S.soft, n); sh.addColorStop(1, clear);
    q.fillStyle = sh; q.fillRect(r * 0.2, -w, out * 1.5, 2 * w);
    q.restore();
  }
  put(ctx, q);
}

/* A burning planet's cracks on its night side (the same five as the flat ones, the same each time), each a wide faint glow, a
   narrower one and the crack, kept to the disc. */
function cracks(ctx, p, light, fire, v, B) {
  const r = p.r, rr = looks(Math.round(r * 1000) ^ p.color), lines = [];
  for (let i = 0; i < 5; i++) {
    const an = light + Math.PI + (rr() - 0.5) * 2, d0 = r * rr() * 0.4, d1 = r * (0.6 + rr() * 0.35);
    lines.push([Math.cos(an) * d0, Math.sin(an) * d0, Math.cos(an + 0.3) * d1, Math.sin(an + 0.3) * d1]);
  }
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip(); ctx.lineCap = 'round';
  B.glows.forEach(([w, a], i) => {
    ctx.strokeStyle = rgba(v(i === B.glows.length - 1 ? mix(fire, SKY.light, B.hot) : fire), a); ctx.lineWidth = Math.max(0.5, r * w);
    for (const [x0, y0, x1, y1] of lines) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  });
  ctx.restore();
}

/* How far a collapsar of radius r reaches from its centre (its glow is the field's shared one). */
export const collapsarExtent = (r, K) => r * K.collapsar.band[1];

/* A collapsar of radius r at (0, 0): its disc's far half, the hole fading out at its edge, the hole's rim of light, the near
   half. The disc: a smooth glowing band, brightest at its inner edge (ring) and fading outwards through hot. */
export function paintCollapsar(ctx, r, ring, hot, v, K) {
  const Q = K.collapsar, out = r * Q.band[1], tilt = -0.35;
  const [s0, s1, s2] = Q.stops, colours = [ring, mix(ring, hot, 0.5), hot];
  const half = back => halfBand(ctx, out, tilt, 0.6 / 2.1, back, c2 => radial(c2, 0, 0, r * Q.band[0], out,
    [[0, ring, 0], [s0[0], colours[0], s0[1]], [s1[0], colours[1], s1[1]], [s2[0], colours[2], s2[1]], [1, hot, 0]], v));
  half(true);
  disc(ctx, 0, 0, r * Q.hole[1], radial(ctx, 0, 0, r * Q.hole[0], r * Q.hole[1], [[0, SKY.hole, 1], [1, SKY.hole, 0]], v));
  disc(ctx, 0, 0, r * Q.rim[1], radial(ctx, 0, 0, r * Q.rim[0], r * Q.rim[1], [[0, ring, 0], [Q.rimAt, ring, Q.rimA], [1, ring, 0]], v));
  half(false);
}

/* A planet's edge: the circle round (x, y) of radius R that reaches depth d into the field, painted from room past its depth to
   the rim: darker inwards and lit towards the rim, in soft blended cloud bands, with the air as a soft glow over the rim. */
export function paintEdge(ctx, x, y, R, d, room, c, air, v, K) {
  const E = K.edge, N = 14, g = ctx.createRadialGradient(x, y, R - d - room, x, y, R);
  for (let i = 0; i <= N; i++) {
    const t = i / N, base = mix(mix(c, SKY.night, E.night), mix(c, SKY.light, E.lit), Math.pow(t, E.pow));
    const w = E.waves.reduce((s, [n, ph, amp]) => s + Math.sin(t * Math.PI * n + ph) * amp, 0);
    g.addColorStop(t, rgba(v(mix(base, w > 0 ? SKY.light : SKY.night, Math.abs(w) * E.bands)), 0.97));
  }
  disc(ctx, x, y, R, g);
  const [a0, a1] = E.air;
  disc(ctx, x, y, R + a1, radial(ctx, x, y, R - a0, R + a1, [[0, air, 0], [a0 / (a0 + a1), air, E.airA], [1, air, 0]], v));
}
