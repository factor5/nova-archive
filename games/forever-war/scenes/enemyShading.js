/* Long Tour: the enemies' shading (README 4.11 round 2, strong, from the prototype on the branch
   prototype/long-tour-enemy-depth): a pen with the drawing calls of pen.js (poly, ell, circ, line, path, sub), which paints each
   shape on a 2D canvas context in its family's material, the light fixed to the enemy from its nose side: Geometry polished
   metal, Carapace glossy chitin, Drones matte paint with gunmetal parts, Crystal glass lit from inside. A part is known by its
   place in the palette (body, dark, core, highlight, ink, warning); a style or a line marked e gives light (a lamp, a core, the
   seam, the shield's cracks); a line's e may be its glow's blur in units (else C.enemy.shade.lamp.lineBlur). The field
   paints each enemy's still parts with it once into textures (enemies.js). Numbers: K, C.enemy.shade in ../tuning.js; colours
   from look.js. Looks only. */
import {C, SKY, mix, toned} from './look.js';
import {rgba} from './bodies.js';

const WHITE = SKY.light, NIGHT = SKY.night, TAU = Math.PI * 2;
const bw = v => v ? WHITE : NIGHT;   // a stop's colour in tuning: 1 white, 0 night

/* A shaded pen on ctx (enemy units) for family fam with palette P, lit from the angle light in ctx's frame. pxu: canvas pixels
   per unit (for blurs, which the canvas does not scale). Returns at(ox, oy, a): a pen placed at (ox, oy) and turned by a. */
export function enemyPen(ctx, fam, P, light, K, pxu) {
  const role = c => c === P.body ? 'body' : c === P.dk ? 'dark' : c === P.core ? 'core' : c === P.hi ? 'hi' : c === C.ink ? 'ink'
    : c === C.warn ? 'warn' : 'other';
  const tone = c => toned(c, K.tone);
  const lin = (x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [p, c, a] of stops) g.addColorStop(p, rgba(c, a));
    return g;
  };
  const rad = (x0, y0, r0, x1, y1, r1, stops) => {
    const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    for (const [p, c, a] of stops) g.addColorStop(p, rgba(c, a));
    return g;
  };
  const ring = (x, y, r, n = 16) => Array.from({length: n}, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]);

  const at = (ox, oy, a) => {
    const la = light - a, L = [Math.cos(la), Math.sin(la)];
    const local = f => { ctx.save(); ctx.translate(ox, oy); ctx.rotate(a); f(); ctx.restore(); };
    const polyPath = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
    return {
      sub(x, y, da) {
        const c = Math.cos(a), s = Math.sin(a);
        return at(ox + x * c - y * s, oy + x * s + y * c, a + da);
      },
      poly: (pts, st) => local(() => shape(polyPath(pts), pts, st, L, false)),
      ell: (x, y, rx, ry, st) => local(() => {
        const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, TAU);
        shape(p, Array.from({length: 16}, (_, i) => [x + Math.cos(i / 16 * TAU) * rx, y + Math.sin(i / 16 * TAU) * ry]), st, L, true);
      }),
      circ: (x, y, r, st) => local(() => {
        const p = new Path2D(); p.arc(x, y, r, 0, TAU);
        shape(p, ring(x, y, r), st, L, true);
      }),
      line: (x1, y1, x2, y2, c, lw, sa = 1, e) => local(() => stroke([[x1, y1], [x2, y2]], c, lw, sa, e, L)),
      path: (pts, c, lw, sa = 1, e) => local(() => stroke(pts, c, lw, sa, e, L)),
    };
  };

  function shape(path, pts, {f, fa = 1, s, lw = 1, sa = 1, e}, L, round) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const w = box[2] - box[0], h = box[3] - box[1];
    const G = {path, pts, box, w, h, cx: (box[0] + box[2]) / 2, cy: (box[1] + box[3]) / 2, ext: Math.hypot(w, h) / 2, L, round};
    if (f != null) {
      const r = role(f);
      if (r === 'core' && fa < 0.3) film(G, f, fa);
      else if (e || r === 'core' || r === 'warn' || (r === 'hi' && fam !== 'crystal')) emissive(G, f, fa);
      else if (r === 'ink') eye(G, fa);
      else MAT[fam](G, f, fa, r);
    }
    if (s != null) outline(G, s, lw, sa);
  }

  /* overlays: clipped to the shape, at its alpha */
  const over = (G, fa, fn) => { ctx.save(); ctx.clip(G.path); ctx.globalAlpha *= fa; fn(); ctx.restore(); };
  const fillBox = (G, style) => { ctx.fillStyle = style; ctx.fillRect(G.box[0] - 1, G.box[1] - 1, G.w + 2, G.h + 2); };
  const along = (G, stops) => lin(G.cx + G.L[0] * G.ext, G.cy + G.L[1] * G.ext, G.cx - G.L[0] * G.ext, G.cy - G.L[1] * G.ext, stops);
  const spec = (G, {r, a, at}) => {
    const x = G.cx + G.L[0] * G.ext * at, y = G.cy + G.L[1] * G.ext * at;
    fillBox(G, rad(x, y, 0, x, y, G.ext * r + 0.3, [[0, WHITE, a], [1, WHITE, 0]]));
  };
  const edge = (G, list) => { for (const [ew, ea] of list) { ctx.lineWidth = ew * 2; ctx.strokeStyle = rgba(NIGHT, ea); ctx.stroke(G.path); } };
  const rim = (G, {w, a}, col = WHITE, far = false) => {   // inside the edge, on the light's side (or the far side), fading to the middle
    const k = far ? -1 : 1;
    ctx.lineWidth = w * 2;
    ctx.strokeStyle = lin(G.cx + k * G.L[0] * G.ext, G.cy + k * G.L[1] * G.ext, G.cx, G.cy, [[0, col, a], [1, col, 0]]);
    ctx.stroke(G.path);
  };
  const roundness = (G, [side, ridgeA]) => {   // dark at the sides, a ridge towards the light (across the shape's width)
    if (G.h < 1.2) return;
    const ridge = 0.5 - G.L[1] * 0.18;
    fillBox(G, lin(0, G.box[1], 0, G.box[3], [[0, NIGHT, side], [Math.max(0.05, ridge - 0.25), NIGHT, 0], [ridge, WHITE, ridgeA],
      [Math.min(0.95, ridge + 0.25), NIGHT, 0], [1, NIGHT, side]]));
  };
  const centroid = pts => pts.reduce(([x, y], p) => [x + p[0] / pts.length, y + p[1] / pts.length], [0, 0]);
  const facets = (G, a, dark) => {   // a bevel: each edge's triangle to the middle, lit by how it faces the light
    if (G.round || G.pts.length < 3) return;
    const [mx, my] = centroid(G.pts);
    G.pts.forEach((p, i) => {
      const q = G.pts[(i + 1) % G.pts.length], ex = q[0] - p[0], ey = q[1] - p[1], n = Math.hypot(ex, ey) || 1;
      let nx = ey / n, ny = -ex / n;
      if (nx * ((p[0] + q[0]) / 2 - mx) + ny * ((p[1] + q[1]) / 2 - my) < 0) { nx = -nx; ny = -ny; }
      const d = nx * G.L[0] + ny * G.L[1];
      ctx.fillStyle = d > 0 ? rgba(WHITE, d * a) : rgba(NIGHT, -d * a * dark);
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill();
    });
  };
  const panels = G => {   // fine cuts across the hull with a lit lip, and a seam along it
    const Pn = K.panels;
    if (G.w <= Pn.min) return;
    ctx.lineWidth = Pn.w;
    for (let x = G.box[0] + Pn.first; x < G.box[2] - 1.8; x += Pn.gap) {
      ctx.strokeStyle = rgba(NIGHT, Pn.a); ctx.beginPath(); ctx.moveTo(x, G.box[1]); ctx.lineTo(x - Pn.slant, G.box[3]); ctx.stroke();
      ctx.strokeStyle = rgba(WHITE, Pn.lip);
      ctx.beginPath(); ctx.moveTo(x + 0.28, G.box[1]); ctx.lineTo(x + 0.28 - Pn.slant, G.box[3]); ctx.stroke();
    }
    if (G.box[1] < -1.5 && G.box[3] > 1.5 && !G.round) {
      ctx.strokeStyle = rgba(NIGHT, Pn.seam); ctx.beginPath(); ctx.moveTo(G.box[0], 0); ctx.lineTo(G.box[2], 0); ctx.stroke();
    }
  };
  const rivets = G => {   // near the corners: a dark dot with a lit point
    const Rv = K.paint.rivet, [mx, my] = centroid(G.pts), step = Math.max(1, Math.floor(G.pts.length / 6));
    for (let i = 0; i < G.pts.length; i += step) {
      const [px, py] = G.pts[i], dx = mx - px, dy = my - py, n = Math.hypot(dx, dy) || 1;
      if (n < 2.5) continue;
      const x = px + dx / n * Rv.in, y = py + dy / n * Rv.in;
      ctx.fillStyle = rgba(NIGHT, Rv.a); ctx.beginPath(); ctx.arc(x, y, Rv.r, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(WHITE, Rv.lit); ctx.beginPath(); ctx.arc(x + G.L[0] * 0.1, y + G.L[1] * 0.1, Rv.r * 0.43, 0, TAU); ctx.fill();
    }
  };

  /* polished metal: the player ship's style B, crisper */
  function metal(G, f, fa, dark) {
    const M = K.metal;
    ctx.fillStyle = rgba(tone(f), fa); ctx.fill(G.path);
    over(G, fa, () => {
      fillBox(G, along(G, M.lit.map(([p, v, al]) => [p, bw(v), al])));
      if (G.round) roundness(G, M.round); else facets(G, M.facets, M.darkSide);
      if (!dark) panels(G);
      spec(G, M.spec);
      edge(G, M.edge); rim(G, M.rim);
    });
  }
  const MAT = {
    geometry: (G, f, fa, r) => metal(G, f, fa, r === 'dark'),
    carapace(G, f, fa) {   // glossy chitin: a dome, growth rings, wet highlights, a living glow inside the edge
      const H = K.chitin, base = tone(f), x = G.cx + G.L[0] * G.ext * H.at, y = G.cy + G.L[1] * G.ext * H.at;
      ctx.fillStyle = rad(x, y, 0, G.cx, G.cy, G.ext, [[0, mix(base, WHITE, H.lit), fa], [0.5, base, fa], [1, mix(base, NIGHT, H.dark), fa]]);
      ctx.fill(G.path);
      over(G, fa, () => {
        for (const sc of H.rings) {
          ctx.save(); ctx.translate(G.cx, G.cy); ctx.scale(sc, sc); ctx.translate(-G.cx, -G.cy);
          ctx.lineWidth = H.ringW / sc; ctx.strokeStyle = rgba(NIGHT, H.ringA); ctx.stroke(G.path); ctx.restore();
        }
        rim(G, H.glow, P.core, true);   // the living glow on the shadow side
        edge(G, H.edge);
        const S = H.streak, a = Math.atan2(G.L[1], G.L[0]) + Math.PI / 2, sx = G.cx + G.L[0] * G.ext * S.at, sy = G.cy + G.L[1] * G.ext * S.at;
        ctx.fillStyle = rgba(WHITE, S.a);
        ctx.beginPath(); ctx.ellipse(sx, sy, Math.max(0.5, G.ext * S.len), Math.max(0.18, G.ext * S.w), a, 0, TAU); ctx.fill();
        const Gl = H.glint;
        ctx.fillStyle = rgba(WHITE, Gl.a);
        ctx.beginPath(); ctx.arc(G.cx + G.L[0] * G.ext * Gl.at, G.cy + G.L[1] * G.ext * Gl.at, Math.max(0.2, G.ext * Gl.r), 0, TAU); ctx.fill();
      });
    },
    drones(G, f, fa, r) {   // matte paint on the body; the dark parts are gunmetal
      if (r === 'dark' || r === 'other') return metal(G, f, fa, true);
      const D = K.paint;
      ctx.fillStyle = rgba(tone(f), fa); ctx.fill(G.path);
      over(G, fa, () => {
        fillBox(G, along(G, D.lit.map(([p, v, al]) => [p, bw(v), al])));
        panels(G); rivets(G);
        edge(G, D.edge);
        ctx.setLineDash(D.worn.dash); rim(G, D.worn); ctx.setLineDash([]);   // worn paint at the lit edge
      });
    },
    crystal(G, f, fa) {   // glass lit from its heart
      const X = K.glass, [mx, my] = G.round ? [G.cx, G.cy] : centroid(G.pts);
      ctx.fillStyle = rad(mx, my, 0, mx, my, G.ext, [[0, mix(P.core, WHITE, X.heart[0]), fa * X.heart[1]],
        [0.5, mix(f, P.core, X.mid[0]), fa * X.mid[1]], [1, mix(f, NIGHT, X.edge[0]), fa * X.edge[1]]]);
      ctx.fill(G.path);
      over(G, 1, () => {
        facets(G, X.facets, K.metal.darkSide);
        const B = X.band;   // a refraction band across it
        ctx.save(); ctx.translate(G.cx, G.cy); ctx.rotate(Math.atan2(G.L[1], G.L[0]) + B.turn);
        ctx.fillStyle = lin(0, -G.ext * 0.35, 0, G.ext * 0.05, [[0, WHITE, 0], [0.5, WHITE, B.a], [1, WHITE, 0]]);
        ctx.fillRect(-G.ext, -G.ext * 0.35, G.ext * 2, G.ext * 0.4); ctx.restore();
      });
      const Sp = X.sparkle;
      if (!G.round && G.ext > Sp.min) {   // a sparkle on the most lit point
        let best = G.pts[0], bd = -1e9;
        for (const p of G.pts) { const d = (p[0] - mx) * G.L[0] + (p[1] - my) * G.L[1]; if (d > bd) { bd = d; best = p; } }
        sparkle(best[0], best[1], Sp.s, Sp.a);
      }
    },
  };
  function sparkle(x, y, s, a) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rad(x, y, 0, x, y, s * 0.6, [[0, WHITE, a], [1, WHITE, 0]]); ctx.fillRect(x - s, y - s, s * 2, s * 2);
    ctx.strokeStyle = rgba(WHITE, a * 0.6); ctx.lineWidth = 0.16;
    ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s * 0.7); ctx.lineTo(x, y + s * 0.7); ctx.stroke();
    ctx.restore();
  }
  function emissive(G, f, fa) {   // a part that gives light: hot in the middle
    ctx.fillStyle = rad(G.cx, G.cy, 0, G.cx, G.cy, G.ext, [[0, mix(f, WHITE, K.lamp.hot), fa], [0.7, f, fa], [1, mix(f, NIGHT, 0.15), fa]]);
    ctx.fill(G.path);
  }
  function eye(G, fa) {   // a small dark part (an eye, a lens): wet
    const E = K.chitin.eye, r = Math.min(G.w, G.h) / 2;
    ctx.fillStyle = rgba(mix(C.ink, P.dk, 0.3), fa); ctx.fill(G.path);
    ctx.fillStyle = rgba(WHITE, E.a);
    ctx.beginPath(); ctx.arc(G.cx + G.L[0] * r * 0.35, G.cy + G.L[1] * r * 0.35, r * E.r, 0, TAU); ctx.fill();
  }
  function film(G, f, fa) {   // the shield's bubble: an energy film, brighter towards its edge, with a faint highlight
    const F = K.film;
    ctx.fillStyle = rad(G.cx, G.cy, 0, G.cx, G.cy, G.ext, [[0, f, fa * F.mid], [0.75, f, fa * 1.2], [1, f, fa * F.edge]]); ctx.fill(G.path);
    over(G, 1, () => spec(G, {r: 0.5, a: F.spec, at: 0.55}));
  }
  function outline(G, s, lw, sa) {
    const r = role(s), O = K.outline;
    ctx.save(); ctx.lineJoin = 'round';
    if (fam === 'crystal' && r !== 'ink') {   // glowing glass edges
      ctx.shadowColor = rgba(P.hi, 0.9); ctx.shadowBlur = K.glass.blur * pxu;
      ctx.lineWidth = lw * 0.85; ctx.strokeStyle = rgba(mix(s, WHITE, K.glass.edgeMix), sa); ctx.stroke(G.path);
    } else if (r === 'core') {   // an energy edge
      ctx.shadowColor = rgba(s, 0.9 * sa); ctx.shadowBlur = K.lamp.edgeBlur * pxu;
      ctx.lineWidth = lw * 0.8; ctx.strokeStyle = along(G, [[0, mix(s, WHITE, 0.5), sa], [1, s, sa * 0.45]]);
      ctx.stroke(G.path);
    } else if (r === 'ink') {   // a thin dark edge
      ctx.lineWidth = lw * 0.6 + 0.25; ctx.strokeStyle = rgba(NIGHT, (fam === 'carapace' ? O.chitin : O.dark) * sa); ctx.stroke(G.path);
    } else {   // a part's own line over a dark edge, lit on the light's side
      const col = tone(s);
      ctx.lineWidth = lw * 0.5 + 0.3; ctx.strokeStyle = rgba(NIGHT, 0.4 * sa); ctx.stroke(G.path);
      ctx.lineWidth = lw * 0.8;
      ctx.strokeStyle = along(G, [[0, mix(col, WHITE, O.lit), sa], [1, col, sa * O.far]]); ctx.stroke(G.path);
    }
    ctx.restore();
  }
  function stroke(pts, c, lw, sa, e, L) {
    const r = role(c), p = new Path2D();
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const glass = fam === 'crystal' && r === 'hi';
    if (e || r === 'core' || r === 'warn' || glass) {   // a line that gives light
      ctx.shadowColor = rgba(c, 0.8 * sa); ctx.shadowBlur = (typeof e === 'number' ? e : K.lamp.lineBlur) * pxu;
      ctx.lineWidth = lw; ctx.strokeStyle = rgba(mix(c, WHITE, K.lamp.lineMix), sa * (glass ? 0.8 : 1)); ctx.stroke(p);
      ctx.restore(); return;
    }
    ctx.lineWidth = lw; ctx.strokeStyle = rgba(r === 'hi' ? c : tone(c), sa); ctx.stroke(p);
    if (lw >= 0.9) {   // a rod: a highlight on the light's side, a shadow on the other
      const Rd = K.rod, [x1, y1] = pts[0], [x2, y2] = pts[pts.length - 1], dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy) || 1;
      const nx = -dy / n, ny = dx / n, side = Math.sign(nx * L[0] + ny * L[1]) || 1, o = lw * 0.22 * side;
      const hi = fam === 'carapace' ? Rd.chitin : fam === 'drones' && r === 'body' ? Rd.paint : Rd.a;
      ctx.lineWidth = lw * Rd.w;
      ctx.translate(nx * o, ny * o); ctx.strokeStyle = rgba(WHITE, hi * sa); ctx.stroke(p);
      ctx.translate(-2 * nx * o, -2 * ny * o); ctx.strokeStyle = rgba(NIGHT, Rd.shadow * sa); ctx.stroke(p);
    }
    ctx.restore();
  }
  return at;
}
