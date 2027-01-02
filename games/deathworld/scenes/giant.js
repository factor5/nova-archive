/* Wildward: the giant (README section 34) as it is drawn: a walking hill with a forest on its back, the ground that shakes round it, its
   shadow at its way in before it comes, and the calm wave that runs out from the town at the turn. It only reads the run. */
import {C, CREATURES, GIANT, MOOD, SHOWN} from '../tuning.js';

const TAU = Math.PI * 2, INK = '#14120f', SKIN = '#6d6a58', FACE = '#7d7a66', CLAW = '#c9c2a6';
const number = ([r, g, b]) => r << 16 | g << 8 | b;
function oval(c, x, y, rx, ry, fill, ink = 2.2) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); } }
function shape(c, path, fill, ink = 2.2, edge = INK) { const p = new Path2D(path); c.lineJoin = c.lineCap = 'round'; if (fill) { c.fillStyle = fill; c.fill(p); } c.strokeStyle = edge; c.lineWidth = ink; c.stroke(p); }

/* Its parts, all looking down, each with its middle at (0, 0); [x, y, turn] is where a leg stands, in degrees. */
const LEGS = [[-42, -32, 35], [42, -32, -35], [-44, 26, 20], [44, 26, -20]];
function leg(c) { oval(c, 0, 0, 11, 14, SKIN); for (const x of [-6, 0, 6]) oval(c, x, 12, 2.6, 3.6, CLAW, 1.3); }
function head(c) {
  shape(c, 'M-17-20Q-20 14-9 22Q0 27 9 22Q20 14 17-20z', FACE);
  for (const x of [-9, 9]) { oval(c, x, 8, 2.8, 3.4, '#ffd45e', 1.3); oval(c, x, 9, 1.1, 2, INK, 0); }
  shape(c, 'M-10 16Q0 22 10 16', null, 1.3);
}
function shell(c) {
  shape(c, 'M-9-58Q0-88 9-58z', SKIN);
  oval(c, 0, 0, 42, 58, '#575a4c');
  shape(c, 'M0-57V57M-40-16H40M-40 18H40M-28-42L-14-16M28-42L14-16M-28 42L-14 18M28 42L14 18', null, 2.4, '#35382f');
  oval(c, 0, -2, 33, 47, '#4f6b3a', 1.3); oval(c, -8, -14, 17, 16, '#6b8a46', 0); oval(c, 10, 16, 16, 18, '#64823f', 0);
  for (const [x, y, r] of [[-18, -28, 9], [2, -36, 8], [18, -22, 10], [-4, -16, 8], [-20, 2, 9], [20, 6, 8], [4, 10, 10], [-12, 24, 9], [12, 32, 8]]) { oval(c, x, y, r, r, '#2c5233', 1.3); oval(c, x - r / 4, y - r / 4, r * 0.55, r * 0.55, '#4b7d4a', 0); }
  for (const [x, y] of [[8, -8], [-8, 8], [-4, 36], [24, -8]]) oval(c, x, y, 1.8, 1.8, '#f4a0c4', 0);
}
const HEAD = 68;   // how far in front of its middle the head is
/* All of it, looking down, its middle at (0, 0), about 120 wide and 180 long. */
export function giantPicture(c) {
  for (const [x, y, turn] of LEGS) { c.save(); c.translate(x, y); c.rotate(turn * Math.PI / 180); leg(c); c.restore(); }
  c.save(); c.translate(0, HEAD); head(c); c.restore();
  shell(c);
}
/* What is known of it before it comes: its shadow. */
export function shadowPicture(c) {
  const black = 'rgb(12,12,16)', blot = (x, y, rx, ry) => oval(c, x, y, rx, ry, black, 0);
  for (const [x, y] of LEGS) blot(x, y, 14, 17);
  blot(0, 0, 44, 60); blot(0, HEAD, 19, 25); shape(c, 'M-9-58Q0-88 9-58z', black, 2, black);
}
export function questionMark(c, size) {
  c.font = `800 ${size}px Inter,"Segoe UI",Roboto,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size / 5; c.strokeStyle = INK; c.strokeText('?', 0, 0); c.fillStyle = `rgb(${C.in})`; c.fillText('?', 0, 0);
}

/* run: sim/run.js. Draws it all into the container `land`, above what is there. */
export function drawGiant(scene, run, map, land, name) {
  const {world} = run, k = GIANT.size, ground = scene.add.graphics(), body = scene.add.container(0, 0), calm = scene.add.graphics(), made = [];
  const entry = map.nodes[map.giant.way[0]];
  let parts = null, turn = Math.PI / 2, last = world.t, steps = 0, lowered = 0, known = null;   // parts: the pictures; steps: how far it has walked; lowered: its head, 0 to 1; known: the giant that was drawn last
  land.add([ground, body, calm]);
  function image(id, wide, px, paint) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), key = `${name}-${id}`;
    cv.width = cv.height = Math.ceil(wide * px);
    c.scale(px, px); c.translate(wide / 2, wide / 2); paint(c);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, cv);
    made.push(key);
    return scene.add.image(0, 0, key).setDisplaySize(wide, wide);
  }
  const wipe = () => { if (!parts) return; for (const i of [...parts.legs, parts.head, parts.shell, parts.shadow, parts.mark, parts.anger]) i.destroy(); parts = null; };

  return {
    paint(px) {
      wipe();
      const scaled = paint => c => { c.scale(k, k); paint(c); };
      parts = {
        legs: LEGS.map((_, i) => image(`giant-leg${i}`, 40 * k, px, scaled(leg))), head: image('giant-head', 60 * k, px, scaled(head)), shell: image('giant-shell', 180 * k, px, scaled(shell)),
        shadow: image('giant-shadow', 200 * k, px, scaled(shadowPicture)).setAlpha(0.72).setPosition(entry.x, entry.y - GIANT.peeps), mark: image('giant-unknown', 40, px, c => questionMark(c, 26)).setPosition(entry.x, entry.y + 30),
        anger: scene.add.image(0, 0, `${name}-sign-anger`).setVisible(false),   // painted with the creatures' signs
      };
      body.add([...parts.legs, parts.head, parts.shell]);
      land.addAt(parts.shadow, 1); land.addAt(parts.mark, 2); land.add(parts.anger);
    },
    draw(between) {
      const {giant: g, t, peace} = world, up = -land.rotation, awaited = run.expected().flat().some(c => c.species === 'giant');
      ground.clear(); calm.clear();
      parts.shadow.setVisible(awaited); parts.mark.setVisible(awaited).setRotation(up);
      body.setVisible(!!g); parts.anger.setVisible(false);
      const passed = Math.max(0, t - last); last = t;
      if (g) {
        const at = {x: g.was.x + (g.x - g.was.x) * between, y: g.was.y + (g.y - g.was.y) * between}, gate = map.nodes[g.gate], waits = g.far >= g.stop, back = g.state === 'returning', far = Math.hypot(g.x - g.was.x, g.y - g.was.y);
        const [next] = g.ahead(g.far + (back ? -30 : 30), 1).slice(1), to = g.state === 'bowing' ? map.sam : waits && !back ? gate : next, wish = Math.atan2(to.y - at.y, to.x - at.x), short = Math.atan2(Math.sin(wish - turn), Math.cos(wish - turn));
        turn = known === g ? turn + short * Math.min(1, passed * 1.6) : wish;
        known = g;
        steps += far * 60 * passed;
        const pushes = g.state === 'pushing' || g.state === 'standing' ? Math.abs(Math.sin(t * 2.4)) * 7 : 0, bow = g.state === 'bowing' ? 1 : 0, angry = world.anger.is(g), mood = number(MOOD[angry ? 'angry' : 'calm']);
        lowered += (bow - lowered) * Math.min(1, passed * 2.5);
        body.setPosition(at.x + Math.cos(turn) * pushes, at.y + Math.sin(turn) * pushes).setRotation(turn - TAU / 4 + Math.sin(steps / 9) * 0.03);
        LEGS.forEach(([x, y, a], i) => parts.legs[i].setPosition(x * k, (y + Math.sin(steps / 9 + (i % 3 ? Math.PI : 0)) * 8) * k).setRotation(a * Math.PI / 180));
        parts.head.setPosition(Math.sin(t * 0.9) * 1.5, (HEAD + lowered * 9) * k).setDisplaySize(60 * k, 60 * k * (1 - lowered * 0.18));
        if (!peace) {   // where it goes, as for every creature, and the shaking ground
          for (const [w, colour, alpha] of [[3.4, 0x0c0e0a, 0.55], [1.7, mood, 0.95]]) if (!waits) {
            ground.lineStyle(w, colour, alpha).beginPath(); [...g.ahead(g.stop), gate].forEach((p, i) => i ? ground.lineTo(p.x, p.y) : ground.moveTo(p.x, p.y)); ground.strokePath();
            ground.fillStyle(colour, 1).fillCircle(gate.x, gate.y, w + 1.8);
          }
          for (const late of [0, 0.5]) { const f = (t / 1.4 + late) % 1; ground.lineStyle(3 * (1 - f) + 0.5, number(C.in), 0.7 * (1 - f)).strokeCircle(at.x, at.y, 60 + (CREATURES.giant.fears - 60) * f); }
        }
        if (angry) {
          for (const [r, alpha] of [[78, 0.16], [66, 0.22]]) ground.fillStyle(mood, alpha).fillCircle(at.x, at.y, r + Math.sin(t * 8) * 2);
          const a = turn + 0.5; parts.anger.setVisible(true).setRotation(up).setDisplaySize(SHOWN.wide * 1.5, SHOWN.wide * 1.5).setPosition(Math.max(14, Math.min(map.width - 14, at.x + Math.cos(a) * 84)), Math.max(14, at.y + Math.sin(a) * 84));
        }
      }
      if (peace) {   // the calm wave
        const r = (t - peace.t) * CREATURES.calm.speed, most = Math.hypot(map.width, map.height);
        for (const [i, late] of [0, 60, 120].entries()) { const own = r - late; if (own > 0 && own < most) calm.lineStyle(6 - i * 1.5, GIANT.calm, (0.9 - i * 0.25) * (1 - own / most)).strokeCircle(peace.x, peace.y, own); }
        if (r < most) calm.fillStyle(GIANT.calm, 0.16 * (1 - r / most)).fillCircle(peace.x, peace.y, r);
      }
    },
    destroy() { for (const key of made) if (scene.textures.exists(key)) scene.textures.remove(key); },
  };
}
