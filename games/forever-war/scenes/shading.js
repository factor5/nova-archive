/* Long Tour: the ships' photographic shading (README 4.10 round 2, style B from the prototype on the branch
   prototype/long-tour-ship-depth): a pen with the same calls as pen.js (poly, ell, circ, line, sub, P), which paints each
   shape on a 2D canvas context with a metallic sheen, roundness, a sharp highlight, darkening inside the edge, a lit rim,
   panel lines and a lit outline; the canopy as glass and small lights glowing. The field paints the hull with it once into a
   texture per ship and upgrade steps (scenes/ships.js); the Settings picture paints with it directly. Numbers: K, C.ship.shade
   in ../tuning.js; colours from look.js. Looks only. */
import {C, SKY, mix, toned} from './look.js';
import {rgba} from './bodies.js';

const WHITE = SKY.light, NIGHT = SKY.night;
const bw = v => v ? WHITE : NIGHT;   // a stop's colour in tuning: 1 white, 0 night

/* A shaded pen on ctx (units: ship units) for a design's colours c, lit from the angle light in ctx's frame. pxu: canvas pixels
   per unit (for the vector ship's blur, which the canvas does not scale). Returns at(ox, oy, a): a pen placed at (ox, oy) and
   turned by a. */
export function shadedPen(ctx, c, light, K, pxu) {
  const vec = !!c.vector;
  const at = (ox, oy, a) => {
    const la = light - a, L = [Math.cos(la), Math.sin(la)], cs = Math.cos(a), sn = Math.sin(a);
    const P = (x, y) => ({x: ox + x * cs - y * sn, y: oy + x * sn + y * cs});
    const local = f => { ctx.save(); ctx.translate(ox, oy); ctx.rotate(a); f(); ctx.restore(); };
    return {
      P,
      sub(x, y, da) { const p = P(x, y); return at(p.x, p.y, a + da); },
      poly: (pts, st) => local(() => {
        const p = new Path2D();
        pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
        p.closePath();
        const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
        shape(p, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], st, L, false);
      }),
      ell: (x, y, rx, ry, st) => local(() => {
        const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        shape(p, [x - rx, y - ry, x + rx, y + ry], st, L, true);
      }),
      circ: (x, y, r, st) => local(() => {
        const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2);
        shape(p, [x - r, y - r, x + r, y + r], st, L, true);
      }),
      line: (x1, y1, x2, y2, col, lw, sa = 1) => local(() => line(x1, y1, x2, y2, col, lw, sa, L)),
    };
  };
  // hull and dark colours are toned down; the trim, amber, white and the glass keep theirs
  const tone = col => (col === c.trim || col === C.amber || col === WHITE || col === c.glass) ? col : toned(col, K.tone);
  const linear = (x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [p, col, al] of stops) g.addColorStop(p, rgba(col, al));
    return g;
  };
  const blur = col => { ctx.shadowColor = rgba(col, 0.9); ctx.shadowBlur = K.vectorBlur * pxu; };

  function shape(path, [x0, y0, x1, y1], {f, fa = 1, s, lw = 1, sa = 1}, L, round) {
    const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, e = Math.hypot(w, h) / 2;
    const all = () => ctx.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
    if (f != null) {
      const small = Math.max(w, h) < 2;
      if (small && (f === C.amber || f === c.trim)) {   // a small light: a halo, the colour mixed towards white
        const S = K.small, r = Math.max(w, h) / 2, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * S.halo);
        g.addColorStop(0, rgba(mix(f, WHITE, S.haloMix), S.haloA)); g.addColorStop(1, rgba(f, 0));
        ctx.fillStyle = g; ctx.fillRect(cx - r * S.halo, cy - r * S.halo, r * S.halo * 2, r * S.halo * 2);
        ctx.fillStyle = rgba(mix(f, WHITE, S.white), fa); ctx.fill(path);
      } else if (f === c.glass && !vec) {
        glass(path, cx, cy, w, h, L, f, fa);
      } else {
        ctx.fillStyle = rgba(tone(f), fa); ctx.fill(path);
        if (fa > 0.9 && !vec) {   // the vector ship's dark body has no shading
          ctx.save(); ctx.clip(path);
          ctx.fillStyle = linear(cx + L[0] * e, cy + L[1] * e, cx - L[0] * e, cy - L[1] * e, K.lit.map(([p, v, al]) => [p, bw(v), al]));
          all();
          const R = K.round;
          if (h > 1.2 && !small) {   // roundness across the width: dark sides, a ridge a little towards the light
            const ridge = 0.5 - L[1] * R.toLight;
            ctx.fillStyle = linear(0, y0, 0, y1, [[0, NIGHT, R.side], [Math.max(0.05, ridge - R.spread), NIGHT, 0],
              [ridge, WHITE, R.ridge], [Math.min(0.95, ridge + R.spread), NIGHT, 0], [1, NIGHT, R.side]]);
            all();
          }
          const Pn = K.panels;
          if (w > Pn.min) {   // panel lines: cuts across with a lit lip, a seam along the middle, small details at the rear
            ctx.lineWidth = Pn.w;
            for (let x = x0 + Pn.first; x < x1 - 1.8; x += Pn.gap) {
              ctx.strokeStyle = rgba(NIGHT, Pn.a); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x - Pn.slant, y1); ctx.stroke();
              ctx.strokeStyle = rgba(WHITE, Pn.lip);
              ctx.beginPath(); ctx.moveTo(x + 0.28, y0); ctx.lineTo(x + 0.28 - Pn.slant, y1); ctx.stroke();
            }
            if (y0 < -1.5 && y1 > 1.5 && !round) {
              ctx.strokeStyle = rgba(NIGHT, Pn.seam); ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.stroke();
            }
            ctx.fillStyle = rgba(NIGHT, Pn.detail);
            if (w > 8 && h > 4) for (const k of [1, -1]) ctx.fillRect(x0 + w * 0.18, k * h * 0.18 - 0.35, 1.4, 0.7);
          }
          const Sp = K.spec, sx = cx + L[0] * e * Sp.at, sy = cy + L[1] * e * Sp.at;   // the highlight
          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, e * Sp.r + 0.3);
          sg.addColorStop(0, rgba(WHITE, Sp.a)); sg.addColorStop(1, rgba(WHITE, 0));
          ctx.fillStyle = sg; all();
          for (const [ew, ea] of K.edge) { ctx.lineWidth = ew * 2; ctx.strokeStyle = rgba(NIGHT, ea); ctx.stroke(path); }
          ctx.lineWidth = K.rim.w * 2;   // the lit rim (clipped, so only its inner half shows)
          ctx.strokeStyle = linear(cx + L[0] * e, cy + L[1] * e, cx, cy, [[0, WHITE, K.rim.a], [1, WHITE, 0]]);
          ctx.stroke(path);
          ctx.restore();
        }
      }
    }
    if (s != null) outline(path, s, lw, sa, cx, cy, e, L);
  }

  function glass(path, cx, cy, w, h, L, f, fa) {
    const G = K.glass, r = Math.max(w, h) / 2, gx = cx + L[0] * r * 0.35, gy = cy + L[1] * r * 0.35;
    const g = ctx.createRadialGradient(gx, gy, 0, cx, cy, r);
    g.addColorStop(0, rgba(mix(f, WHITE, G.lit), fa)); g.addColorStop(0.6, rgba(f, fa)); g.addColorStop(1, rgba(mix(f, NIGHT, G.edge), fa));
    ctx.fillStyle = g; ctx.fill(path);
    ctx.save(); ctx.clip(path);
    const hx = cx + L[0] * w * 0.22, hy = cy + L[1] * h * 0.3;   // the sharp reflection
    const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.min(w, h) * 0.32);
    hg.addColorStop(0, rgba(WHITE, G.refl)); hg.addColorStop(0.5, rgba(WHITE, G.refl * 0.55)); hg.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = hg; ctx.fillRect(cx - w, cy - h, w * 2, h * 2);
    ctx.restore();
    ctx.lineWidth = 0.25; ctx.strokeStyle = rgba(NIGHT, G.rim); ctx.stroke(path);
  }

  function outline(path, s, lw, sa, cx, cy, e, L) {
    const col = s === c.dark ? tone(s) : s, O = K.outline;
    ctx.save();
    if (vec) {   // the vector ship: its lines glow like an old screen
      blur(s); ctx.lineWidth = lw; ctx.strokeStyle = rgba(col, sa); ctx.stroke(path);
    } else {   // a thin dark edge, then the design's own line lit on the light's side
      ctx.lineWidth = lw * 0.5 + 0.35; ctx.strokeStyle = rgba(NIGHT, O.dark * sa); ctx.stroke(path);
      ctx.lineWidth = lw * O.w;
      ctx.strokeStyle = linear(cx + L[0] * e, cy + L[1] * e, cx - L[0] * e, cy - L[1] * e, [[0, col, O.a * sa], [1, col, O.far * sa]]);
      ctx.stroke(path);
    }
    ctx.restore();
  }

  function line(x1, y1, x2, y2, col, lw, sa, L) {
    const c0 = col === c.dark ? tone(col) : col;
    ctx.save();
    ctx.lineCap = 'round';
    if (vec && col !== c.dark) blur(col);
    ctx.lineWidth = lw; ctx.strokeStyle = rgba(c0, sa);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
    if (lw >= 0.9) {   // a cylinder: a highlight on the light's side, a shadow on the other
      const Ln = K.line, dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
      const o = lw * 0.22 * (Math.sign(nx * L[0] + ny * L[1]) || 1);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = lw * Ln.w;
      ctx.strokeStyle = rgba(WHITE, Ln.a * sa);
      ctx.beginPath(); ctx.moveTo(x1 + nx * o, y1 + ny * o); ctx.lineTo(x2 + nx * o, y2 + ny * o); ctx.stroke();
      ctx.strokeStyle = rgba(NIGHT, Ln.shadow * sa);
      ctx.beginPath(); ctx.moveTo(x1 - nx * o, y1 - ny * o); ctx.lineTo(x2 - nx * o, y2 - ny * o); ctx.stroke();
      ctx.restore();
    }
  }
  return at;
}
