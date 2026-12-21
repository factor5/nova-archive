/* Long Tour: a pen that draws shapes in their own units on Phaser Graphics g (README 4.10 and 4.11): placed at (ox, oy),
   turned by a, scaled by k (a warping-in enemy grows), with every alpha times al (it fades in). The player's ship
   (ships.js) and the enemies (enemies.js) are drawn with it, nose along +x. Phaser is never imported: the field passes in its
   Graphics, and ships.js a canvas stand-in for the Settings picture. Styles: f fill, fa its alpha, s line, lw its width (in
   shape units), sa its alpha. Points are [x, y] in shape units. */
export function pen(g, ox, oy, a, k = 1, al = 1) {
  const cs = Math.cos(a) * k, sn = Math.sin(a) * k;
  const P = (x, y) => ({x: ox + x * cs - y * sn, y: oy + x * sn + y * cs});
  const paint = (pts, {f, fa = 1, s, lw = 1, sa = 1}) => {
    if (f != null) { g.fillStyle(f, fa * al); g.fillPoints(pts, true); }
    if (s != null) { g.lineStyle(lw * k, s, sa * al); g.strokePoints(pts, true, true); }
  };
  return {
    P,
    /* A pen at (x, y) of this one, turned a further da: for parts that turn on their own (a barrel, a shard). */
    sub(x, y, da) { const p = P(x, y); return pen(g, p.x, p.y, a + da, k, al); },
    poly: (pts, st) => paint(pts.map(([x, y]) => P(x, y)), st),
    ell: (x, y, rx, ry, st) => paint(Array.from({length: 20}, (_, i) => {
      const u = i / 20 * Math.PI * 2;
      return P(x + Math.cos(u) * rx, y + Math.sin(u) * ry);
    }), st),
    circ(x, y, r, {f, fa = 1, s, lw = 1, sa = 1}) {
      const p = P(x, y);
      if (f != null) { g.fillStyle(f, fa * al); g.fillCircle(p.x, p.y, r * k); }
      if (s != null) { g.lineStyle(lw * k, s, sa * al); g.strokeCircle(p.x, p.y, r * k); }
    },
    line(x1, y1, x2, y2, c, lw, sa = 1) {
      const p = P(x1, y1), q = P(x2, y2);
      g.lineStyle(lw * k, c, sa * al); g.lineBetween(p.x, p.y, q.x, q.y);
    },
    /* A soft glow of radius r: three see-through circles, about alpha a at the middle (the prototypes' radial gradient;
       small, so cheap to fill, and no glow image from the field's pool). */
    glow(x, y, r, c, a) {
      const p = P(x, y);
      g.fillStyle(c, a / 3 * al);
      for (const f of [1, 0.66, 0.33]) g.fillCircle(p.x, p.y, r * f * k);
    },
    /* An open line through pts. */
    path(pts, c, lw, sa = 1) {
      g.lineStyle(lw * k, c, sa * al); g.strokePoints(pts.map(([x, y]) => P(x, y)), false);
    },
  };
}
