/* Wildward: the Burrowers (README section 32) as they are drawn: a mound of earth that moves along the soft soil and leaves smaller ones
   behind it, and at the gate the worm itself. It only reads the run. */
import {C, CREATURES, MOOD, WORM} from '../tuning.js';

const TAU = Math.PI * 2, INK = 'rgb(29,18,9)', css = ([r, g, b]) => `rgb(${r},${g},${b})`, number = ([r, g, b]) => r << 16 | g << 8 | b;
function oval(c, x, y, rx, ry, fill, ink = 1.6) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); } }

/* The worm looks to the right, its middle at (0, 0), in the map's units. open: how wide its mouth is, 0 to 1. */
export function wormPicture(c, open = 1) {
  c.save(); c.scale(WORM.size / 58, WORM.size / 58);
  [-22, -14, -6, 2].forEach((x, i) => oval(c, x, 0, 8, 8 + i * 1.5, i % 2 ? '#a8543c' : '#8b4632'));
  oval(c, 13, 0, 14, 14, '#b85f45'); oval(c, 16, 0, 10, 10.5, '#2a0f12');
  for (let i = 0; i < 12; i++) {
    c.save(); c.translate(16, 0); c.rotate(i * TAU / 12);
    c.fillStyle = '#f0e6cc'; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(10.5, -2.6); c.lineTo(8 - 6 * open, 0); c.lineTo(10.5, 2.6); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  for (const y of [-10.5, 10.5]) oval(c, 3, y, 1.8, 1.4, '#ffe278', 0.8);
  c.restore();
}
/* Turned-up earth, cracked along its back. */
function moundPicture(c) {
  oval(c, 0, 1.5, 15, 10, 'rgba(20,8,6,.5)', 0); oval(c, 0, 0, 13, 8.6, css(C.soilLit), 1.4);
  c.strokeStyle = INK; c.lineWidth = 1.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-9, 1); c.lineTo(-4, -2); c.lineTo(-1, 2); c.lineTo(4, -3); c.lineTo(9, 0); c.stroke();
}

/* Draws them into the container `land`. */
export function drawBurrowers(scene, world, land, name) {
  const marks = scene.add.graphics(), bodies = scene.add.container(0, 0), made = new Set(), shown = new Map();
  land.add([marks, bodies]);
  function texture(id, wide, px, paint) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), key = `${name}-${id}`;
    cv.width = cv.height = Math.ceil(wide * px);
    c.scale(px, px); c.translate(wide / 2, wide / 2); paint(c);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, cv);
    made.add(key);
  }
  const image = (id, wide) => { const i = scene.add.image(0, 0, `${name}-${id}`).setDisplaySize(wide, wide).setVisible(false); bodies.add(i); return i; };
  const drop = s => { for (const i of [...s.trail, s.head, s.shut]) i.destroy(); };

  return {
    paint(px) {
      for (const s of shown.values()) drop(s);
      shown.clear();
      texture('mound', WORM.mound, px, moundPicture);
      texture('worm', WORM.size, px, c => wormPicture(c, 1));
      texture('worm-shut', WORM.size, px, c => wormPicture(c, 0.35));
    },
    draw(between) {
      const {t, burrowers} = world;
      marks.clear();
      for (const [id, s] of shown) if (!burrowers.all.some(c => c.id === id)) { drop(s); shown.delete(id); }
      for (const c of burrowers.all) {
        let s = shown.get(c.id);
        if (!s) shown.set(c.id, s = {trail: Array.from({length: WORM.trail + 1}, () => image('mound', WORM.mound)), head: image('worm', WORM.size), shut: image('worm-shut', WORM.size), past: []});
        const at = {x: c.was.x + (c.x - c.was.x) * between, y: c.was.y + (c.y - c.was.y) * between}, gnaws = c.state === 'gnawing', back = c.state === 'driven' || c.state === 'leaving';
        const way = burrowers.way(c), end = way.at(-1), next = way.find(p => Math.hypot(p.x - at.x, p.y - at.y) > 3) ?? end, shows = world.anger.shows(c), mood = number(MOOD[shows]);
        if (shows === 'angry') for (const [far, alpha] of [[22, 0.2], [16, 0.35]]) marks.fillStyle(mood, alpha).fillCircle(at.x, at.y, far + Math.sin(t * 8));   // it glows, also through the ground
        // the shaking ground: rings that run out to where herds feel it
        for (const d of [0, 0.5]) { const f = (t * 0.7 + d) % 1; marks.lineStyle(2.4 * (1 - f) + 0.5, number(C.in), 0.75 * (1 - f)).strokeCircle(at.x, at.y, 12 + (CREATURES.burrower.shakes - 12) * f); }
        if (!gnaws) for (const [w, colour, alpha] of [[3.4, 0x0c0e0a, 0.55], [1.7, mood, 0.95]]) {   // where it is going, as for every creature (creatures.js)
          marks.lineStyle(w, colour, alpha).beginPath(); [at, ...way.slice(1)].forEach((p, i) => i ? marks.lineTo(p.x, p.y) : marks.moveTo(p.x, p.y)); marks.strokePath();
          marks.fillStyle(colour, 1).fillCircle(end.x, end.y, w + 1.8);
        }
        // the mounds it has left: one every few units, each smaller than the one after it
        const last = s.past.at(-1);
        if (!last || Math.hypot(last.x - at.x, last.y - at.y) > WORM.apart) { s.past.push(at); if (s.past.length > WORM.trail) s.past.shift(); }
        const turn = Math.atan2(next.y - at.y, next.x - at.x);
        s.trail.forEach((i, n) => {
          const p = n === WORM.trail ? at : s.past.at(n - WORM.trail), f = n === WORM.trail ? 1.25 + Math.sin(t * 9) * 0.06 : 0.45 + 0.5 * n / WORM.trail;
          i.setVisible(!!p);
          if (p) i.setPosition(p.x, p.y).setDisplaySize(WORM.mound * f, WORM.mound * f);
          if (n === WORM.trail) i.setRotation(turn);
        });
        // at the gate its head comes out and bites
        const gate = gnaws && world.map.nodes[burrowers.gate], bites = Math.sin(t * 10) > 0, faces = gate ? Math.atan2(gate.y - at.y, gate.x - at.x) : 0;
        for (const [i, on] of [[s.head, gnaws && bites], [s.shut, gnaws && !bites]]) i.setVisible(on).setPosition(at.x, at.y).setRotation(faces + Math.sin(t * 5) * 0.1);
      }
    },
    destroy() { for (const key of made) if (scene.textures.exists(key)) scene.textures.remove(key); },
  };
}
