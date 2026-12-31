/* Wildward: how far a light and the siren reach (README sections 3 and 5): a circle, less what lies behind something that
   blocks them. No Phaser and no page (DI-19). */

/* Does the straight line from a to b touch the oval? */
function touches(a, b, o) {
  const p = {x: (a.x - o.x) / o.rx, y: (a.y - o.y) / o.ry}, d = {x: (b.x - a.x) / o.rx, y: (b.y - a.y) / o.ry};
  const f = Math.max(0, Math.min(1, -(p.x * d.x + p.y * d.y) / (d.x ** 2 + d.y ** 2 || 1)));
  return Math.hypot(p.x + d.x * f, p.y + d.y * f) < 1;
}

/* Does a tool of this kind, 'light' or 'siren', at `from` reach the point `to`? Forest blocks light until it is burnt, rock blocks sound. */
export function reaches(map, kind, from, to, reach) {
  return Math.hypot(to.x - from.x, to.y - from.y) < reach && !(kind === 'light' ? map.forest : map.rock).some(o => !o.burnt && touches(from, to, o));
}
