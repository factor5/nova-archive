/* Wildward: the Guardian (README section 31) as it is drawn: a horned bull with plates, and its place on the map. It only reads the run. */
import {C, CREATURES, GUARD, MOOD, SHOWN} from '../tuning.js';

const TAU = Math.PI * 2, INK = 'rgb(29,18,9)';
const number = ([r, g, b]) => r << 16 | g << 8 | b;
function shape(c, fill, path, width = 1.3) { const p = new Path2D(path); c.fillStyle = fill; c.fill(p); c.strokeStyle = INK; c.lineWidth = width; c.lineJoin = 'round'; c.stroke(p); }
function oval(c, x, y, rx, ry, fill, ink) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); } }
const both = (c, draw) => { for (const k of [1, -1]) { c.save(); c.scale(1, k); draw(); c.restore(); } };

/* It looks to the right, its middle at (0, 0). what: 'guardian' or 'guardian-angry'; hurt: with cracked plates. */
export function guardianPicture(c, what, hurt = false) {
  const angry = what === 'guardian-angry';
  c.save(); c.scale(GUARD.size / 62, GUARD.size / 62);
  oval(c, 1, 3, 23, 13, 'rgba(10,8,4,.45)');
  both(c, () => { shape(c, '#4c4238', 'M-13 8l-3 8 7 1 2-8z'); shape(c, '#4c4238', 'M8 9l1 8 7-1-1-8z'); });
  c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.stroke(new Path2D('M-20 0q-7 4-10 0'));
  oval(c, -2, 0, 20, 12, '#6b5a48', 1.6);
  for (const x of [-14, -7, 0, 7]) shape(c, angry ? '#b4553a' : '#a08a74', `M${x} -10q7 10 0 20q-6-10 0-20z`);
  if (hurt) { c.strokeStyle = '#e05a48'; c.lineWidth = 2.2; for (const p of ['M-12-7l5 4-3 4 5 4', 'M3-8l3 5-3 3']) c.stroke(new Path2D(p)); }
  oval(c, 18, 0, 8, 7, '#5a4a3b', 1.6);
  both(c, () => { shape(c, '#eadfc4', 'M15 5q4 12 15 9q-7-3-8-11z'); oval(c, 21, 3.2, 1.9, 1.5, angry ? '#ff4a2a' : '#ffe278', 0.8); });
  c.restore();
}
/* Its marks: a growl, and its rage. */
const MARK = {
  growl(c) { for (const [w, f] of [[3.4, INK], [1.8, 'rgb(255,224,112)']]) { c.strokeStyle = f; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; for (const y of [-3.4, 2]) { c.beginPath(); c.moveTo(-5, y); c.lineTo(-2.4, y - 2.4); c.lineTo(0, y); c.lineTo(2.4, y - 2.4); c.lineTo(5, y); c.stroke(); } } },
  rage(c) { for (const [w, f] of [[4, INK], [2.2, 'rgb(255,74,42)']]) { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; for (const a of [0.3, 1.9, 3.4, 5]) { c.beginPath(); c.moveTo(Math.cos(a) * 2.4, Math.sin(a) * 2.4); c.lineTo(Math.cos(a) * 6, Math.sin(a) * 6); c.stroke(); } } },
};
export const guardianMark = (c, why) => MARK[why](c);

/* Draws it into the container `land`: its place, and itself above that. */
export function drawGuardian(scene, world, land, name) {
  const place = scene.add.graphics(), lines = scene.add.graphics(), rings = scene.add.graphics(), made = [], images = {};
  let turn = 0, last = world.t;
  land.add([place, lines, rings]);

  function texture(id, wide, px, paint) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), key = `${name}-${id}`;
    cv.width = cv.height = Math.ceil(wide * px);
    c.scale(px, px); c.translate(wide / 2, wide / 2);
    paint(c);
    images[id]?.destroy();
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, cv);
    made.push(key);
    land.add(images[id] = scene.add.image(0, 0, key).setDisplaySize(wide, wide).setVisible(false));
  }

  /* Trampled ground with the marks of its claws, and round it a line: broken while the Guardian is hurt, pale while it lies aside. */
  function drawPlace({lair: {r}, home: {x, y}, hurt, state, warned, anger}) {
    const amber = number(C.in), off = state === 'aside' || state === 'held', parts = hurt ? 14 : 1;
    place.fillStyle(0x46280f, off ? 0.16 : 0.34).fillCircle(x, y, r);
    place.lineStyle(1.6, 0x1c140e, off ? 0.3 : 0.6);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.35, cx = x + Math.cos(a) * (r - 9), cy = y + Math.sin(a) * (r - 9); for (const d of [-4, 0, 4]) place.lineBetween(cx + Math.cos(a) * -4 - Math.sin(a) * d, cy + Math.sin(a) * -4 + Math.cos(a) * d, cx + Math.cos(a) * 4 - Math.sin(a) * d, cy + Math.sin(a) * 4 + Math.cos(a) * d); }
    for (const [w, colour, alpha] of [[4.4, number(C.outline), 0.6], [2, anger > 0 ? number(MOOD.alarmed) : amber, off ? 0.45 : 1]]) for (let i = 0; i < parts; i++) {
      place.lineStyle(w, colour, alpha); place.beginPath(); place.arc(x, y, r, i * TAU / parts, (i + (parts > 1 ? 0.55 : 1)) * TAU / parts); place.strokePath();
    }
    if (warned > 0) { place.lineStyle(4, number(MOOD.alarmed), 1); place.beginPath(); place.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * warned / CREATURES.guardian.warns); place.strokePath(); }   // how near it is to its rage
  }

  return {
    paint(px) {
      texture('guardian', GUARD.size, px, c => guardianPicture(c, 'guardian'));
      texture('guardian-hurt', GUARD.size, px, c => guardianPicture(c, 'guardian', true));
      texture('guardian-angry', GUARD.size, px, c => guardianPicture(c, 'guardian-angry'));
      for (const why of Object.keys(MARK)) texture(`guardian-${why}`, SHOWN.wide * 1.25, px, c => { c.scale(1.25, 1.25); MARK[why](c); });
      images['guardian-shock']?.destroy();
      land.add(images['guardian-shock'] = scene.add.image(0, 0, `${name}-sign-shock`).setDisplaySize(SHOWN.wide * 1.25, SHOWN.wide * 1.25).setVisible(false));   // painted with the creatures' signs
    },
    draw(between) {
      const g = world.guardian, t = world.t, up = -land.rotation;
      place.clear(); lines.clear(); rings.clear();
      for (const i of Object.values(images)) i.setVisible(false);
      if (!g) return;
      drawPlace(g);
      if (g.state === 'held') return;   // it stands in the trap (built.js)
      const at = {x: g.was.x + (g.x - g.was.x) * between, y: g.was.y + (g.y - g.was.y) * between}, moving = g.legs.length > 0 || Math.hypot(g.x - g.was.x, g.y - g.was.y) > 0.01;
      const to = g.target && Math.hypot(g.target.x - g.x, g.target.y - g.y) < 30 ? g.target : world.ways.trace(g.legs).find(p => Math.hypot(p.x - g.x, p.y - g.y) > 3);
      const wish = to ? Math.atan2(to.y - g.y, to.x - g.x) : turn, short = Math.atan2(Math.sin(wish - turn), Math.cos(wish - turn));
      turn += short * Math.min(1, Math.max(0, t - last) * 8); last = t;
      const roused = g.anger > 0 || g.warned > 0, mood = number(MOOD[world.feels ? roused ? 'angry' : 'calm' : roused || g.target ? 'alarmed' : 'calm']);   // from wave 10 red is only for anger
      const way = g.target && g.legs.length ? [at, ...world.ways.trace(g.legs).slice(1)] : [], end = way.at(-1);   // what it goes for, as for every creature (creatures.js)
      for (const [w, colour, alpha] of [[3.4, 0x0c0e0a, 0.55], [1.7, mood, 0.95]]) if (end) {
        lines.lineStyle(w, colour, alpha).beginPath(); way.forEach((p, i) => i ? lines.lineTo(p.x, p.y) : lines.moveTo(p.x, p.y)); lines.strokePath();
        lines.fillStyle(colour, 1).fillCircle(end.x, end.y, w + 1.8);
      }
      const limp = g.hurt && moving ? Math.abs(Math.sin(t * 5)) * 2.4 : 0, beat = Math.sin(t * (g.anger > 0 ? 16 : moving ? 10 : 1.6));
      const image = images[g.anger > 0 ? 'guardian-angry' : g.hurt ? 'guardian-hurt' : 'guardian'];
      if (g.state !== 'aside') for (const [w, colour, alpha] of [[3.4, 0x0c0e0a, 0.8], [1.8, mood, 1]]) rings.lineStyle(w, colour, alpha).strokeCircle(at.x, at.y, GUARD.ring);
      image.setVisible(true).setAlpha(g.state === 'aside' ? 0.75 : 1).setPosition(at.x - Math.sin(turn) * limp, at.y + Math.cos(turn) * limp).setRotation(turn + beat * (moving ? 0.06 : 0.015)).setDisplaySize(GUARD.size * (1 + beat * 0.012), GUARD.size * (1 - beat * 0.012));
      const why = g.sign?.why, age = g.sign ? t - g.sign.t : Infinity, mark = images[`guardian-${why}`];
      if (mark && age < SHOWN.sign) mark.setVisible(true).setRotation(up).setPosition(at.x + Math.cos(up - TAU / 8) * (GUARD.ring + 7), at.y + Math.sin(up - TAU / 8) * (GUARD.ring + 7)).setAlpha(Math.min(1, (SHOWN.sign - age) / 0.4));
    },
    destroy() { for (const key of made) if (scene.textures.exists(key)) scene.textures.remove(key); },
  };
}
