/* Wildward: the creatures on the map (README section 7): each a small picture painted in code with a ring in the colour of its
   mood, which runs down like a clock with its patience, a thin line along the paths to its goal, a sign when it changes its mind, and the meadows going bare as they are eaten. It only reads the simulation. */
import {pathLine} from '../sim/map.js';
import {C, CREATURES, MOOD, PATH_WIDE, RING, SHOWN} from '../tuning.js';

const TAU = Math.PI * 2;
const css = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`, number = ([r, g, b]) => r << 16 | g << 8 | b;
const oval = (c, x, y, rx, ry, colour) => { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
function curve(c, colour, width, from, by, to) { c.strokeStyle = colour; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.moveTo(...from); c.quadraticCurveTo(...by, ...to); c.stroke(); }

/* One animal seen from above, its middle at (0, 0), facing right, in the map's units. */
const BODY = {
  grazers: {size: 14, paint(c) {
    oval(c, 0.4, 1, 5.4, 3.6, 'rgba(10,8,4,.45)');
    oval(c, 0, 0, 5.2, 3.3, css(C.horn)); oval(c, 0, 0, 4.6, 2.8, css(C.hide)); oval(c, -1.4, 0, 2.6, 1.5, css(C.hideDark, 0.55));
    oval(c, 4.6, 0, 2, 1.6, css(C.horn)); oval(c, 4.5, 0, 1.5, 1.1, css(C.hideDark));
    for (const k of [-1, 1]) curve(c, css(C.horn), 0.9, [4.2, k], [4.6, 3.4 * k], [6.4, 2.6 * k]);
  }},
  hunter: {size: 28, paint(c) {
    oval(c, 0.6, 1.4, 8.6, 3.8, 'rgba(10,8,4,.45)');
    curve(c, css(C.peltDark), 2.4, [-6, 0], [-10, 3], [-12.6, -1]);
    for (const [x, k] of [[-4.6, -1], [-4.6, 1], [3.6, -1], [3.6, 1]]) curve(c, css(C.peltDark), 2, [x, 2 * k], [x + 0.6, 4.6 * k], [x + 3, 5.4 * k]);
    oval(c, 0, 0, 8, 3.6, css(C.peltDark)); oval(c, -0.2, 0, 7.2, 2.8, css(C.pelt));
    for (const x of [-4.4, -1.8, 0.8, 3.4]) curve(c, css(C.peltLit), 0.9, [x, -2.1], [x + 1.2, 0], [x, 2.1]);
    c.fillStyle = css(C.peltDark); c.beginPath(); c.moveTo(6, -3.6); c.lineTo(13, -1.3); c.lineTo(11.2, 0); c.lineTo(13, 1.3); c.lineTo(6, 3.6); c.closePath(); c.fill();
    for (const k of [-1, 1]) oval(c, 8.2, 1.5 * k, 0.9, 0.7, 'rgb(255,226,120)');
  }},
};
/* Where the animals of a herd stand, from its middle; the first is the last to be caught. */
const HERD = [[0, 0], [8, 3], [-7, 4.5], [1, -7.5], [-8, -4], [1, 8.5]];

/* Why a creature changed its mind: a round sign with its picture, 20 across, the middle at (0, 0). */
const INK = css(C.outline);
const SIGN = {
  patience(c) {   // a yawn: eyes shut, mouth wide open
    for (const k of [-1, 1]) curve(c, INK, 1.4, [3.2 * k - 1.8, -3], [3.2 * k, -1.2], [3.2 * k + 1.8, -3]);
    oval(c, 0, 3, 2.7, 3.4, INK); oval(c, 0, 4.6, 1.5, 1.3, css(C.siren));
  },
  prey(c) {   // an open eye
    c.fillStyle = 'rgb(255,255,255)'; c.strokeStyle = INK; c.lineWidth = 1.4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(0, -8, 7, 0); c.quadraticCurveTo(0, 8, -7, 0); c.closePath(); c.fill(); c.stroke();
    oval(c, 0, 0, 2.6, 2.6, INK); oval(c, 0.9, -0.9, 0.8, 0.8, 'rgb(255,255,255)');
  },
  siren(c) {   // an ear and the sound that reaches it
    c.strokeStyle = INK; c.lineWidth = 1.5; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-3.4, -1.6); c.bezierCurveTo(-3.6, -8, 4.6, -8, 4.4, -1.8); c.bezierCurveTo(4.3, 1.4, 1.6, 1.8, 1.4, 4.4); c.bezierCurveTo(1.2, 7.2, -2.6, 7, -2.8, 4.2); c.stroke();
    c.beginPath(); c.moveTo(-0.9, -1.4); c.bezierCurveTo(-0.8, -4.8, 2.2, -4.4, 1.8, -1.6); c.quadraticCurveTo(1.4, 0, -0.4, 1.4); c.stroke();
    c.strokeStyle = css(C.siren); c.lineWidth = 1.3;
    for (const r of [2.4, 4.6]) { c.beginPath(); c.arc(-4.4, 0, r, Math.PI * 0.72, Math.PI * 1.28); c.stroke(); }
  },
};
function signed(c, why) {
  c.scale(SHOWN.wide / 24, SHOWN.wide / 24);
  oval(c, 0.4, 0.8, 11, 11, 'rgba(10,8,4,.4)'); oval(c, 0, 0, 10.8, 10.8, INK); oval(c, 0, 0, 9.6, 9.6, css(C.sign));
  SIGN[why](c);
}

/* A ring and a line are drawn twice, dark and then in the mood's colour, so that they show on any ground: [width, alpha]. */
const DARK = [12, 14, 10], RIM = {dark: [3.4, 0.8], mood: [1.8, 1], leaving: [0.9, 0.9], fill: 0.3};
function ring(c, r, mood) {
  oval(c, 0, 0, r, r, css(MOOD[mood], RIM.fill));
  for (const [w, colour] of [[RIM.dark[0], css(DARK, RIM.dark[1])], [RIM.mood[0], css(MOOD[mood], RIM.mood[1])]]) { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
}
/* The key's pictures, in the middle of a canvas in the map's units: a creature, a mood or the line to a goal. */
export function portrait(c, what) {
  if (what === 'goal') {
    for (const [w, colour] of [[4, css(DARK, 0.8)], [2, css(MOOD.calm)]]) curve(c, colour, w, [-12, 8], [-2, -6], [8, -6]);
    oval(c, 9, -6, 5, 5, css(DARK, 0.8)); oval(c, 9, -6, 3.6, 3.6, css(MOOD.calm));
  } else if (MOOD[what]) ring(c, 12, what);
  else if (what === 'hunter') BODY.hunter.paint(c);
  else for (const [x, y] of HERD.slice(0, 5)) { c.save(); c.translate(x, y); BODY.grazers.paint(c); c.restore(); }
}

/* Draws the simulation's `world` into the container `land`, on a map of `size`; `name` begins the names of the textures. */
export function drawCreatures(scene, world, size, land, name) {
  const lines = scene.add.graphics(), rings = scene.add.graphics(), bodies = scene.add.container(0, 0), signs = scene.add.container(0, 0), bare = [], shown = new Map(), made = new Set();
  land.add([lines, rings, bodies, signs]);

  function texture(id, width, height, px, paint) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), key = `${name}-${id}`;
    canvas.width = Math.ceil(width * px); canvas.height = Math.ceil(height * px);
    c.scale(px, px); c.translate(width / 2, height / 2);
    paint(c);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, canvas);
    made.add(key);
    return key;
  }
  const drop = s => { s.bodies.forEach(b => b.destroy()); s.meal?.destroy(); s.sign?.destroy(); };
  function forget() { for (const s of shown.values()) drop(s); shown.clear(); bare.splice(0).forEach(b => b.destroy()); }

  return {
    /* New pictures, `px` canvas pixels to a unit. */
    paint(map, px) {
      forget();
      for (const [id, b] of Object.entries(BODY)) texture(id, b.size, b.size, px, b.paint);
      for (const why of Object.keys(SIGN)) texture(`sign-${why}`, SHOWN.wide, SHOWN.wide, px, c => signed(c, why));
      map.meadow.forEach((m, i) => {
        const w = m.rx * 2, h = m.ry * 2, key = texture(`bare${i}`, w, h, px, c => {
          const fade = c.createRadialGradient(0, 0, 0.75, 0, 0, 1);
          fade.addColorStop(0, css(C.bare, 0.85)); fade.addColorStop(1, css(C.bare, 0));
          c.save(); c.scale(m.rx, m.ry); c.fillStyle = fade; c.fillRect(-1, -1, 2, 2); c.restore();
          c.globalCompositeOperation = 'destination-out';   // the paths stay as they are
          c.lineWidth = PATH_WIDE + 4; c.lineCap = c.lineJoin = 'round';
          for (const p of map.paths) { c.beginPath(); for (const [x, y] of pathLine(map, p)) c.lineTo(x - m.x, y - m.y); c.stroke(); }
        });
        const image = scene.add.image(m.x, m.y, key).setDisplaySize(w, h);
        land.addAt(image, 1);
        bare.push(image);
      });
      this.draw(1);
    },

    draw(between) {
      const {ways, meadows, t} = world, up = -land.rotation;   // up: the map may lie on its side; a clock starts and a sign stands at the top of the screen
      bare.forEach((b, i) => b.setAlpha(1 - meadows[i].grass));
      lines.clear(); rings.clear();
      for (const [id, s] of shown) if (!world.creatures.some(c => c.id === id)) { drop(s); shown.delete(id); }
      for (const c of world.creatures) {
        const lit = c.goal?.kind === 'light' && !c.legs.length, at = {x: c.was.x + (c.x - c.was.x) * between, y: c.was.y + (c.y - c.was.y) * between}, mood = number(MOOD[c.mood]), moving = c.legs.length > 0;
        const way = moving ? [at, ...ways.trace(c.legs).slice(1)] : [], end = way.at(-1);
        for (const [w, colour, alpha] of [[3.4, number(DARK), 0.55], [1.7, mood, 0.95]]) if (end) {
          lines.lineStyle(w, colour, alpha); lines.beginPath(); way.forEach((p, i) => i ? lines.lineTo(p.x, p.y) : lines.moveTo(p.x, p.y)); lines.strokePath();
          lines.fillStyle(colour, 1); lines.fillCircle(end.x, end.y, w + 1.8);
        }
        let s = shown.get(c.id);
        if (!s) shown.set(c.id, s = {bodies: [], meal: null, sign: null, turn: null, round: lit ? 1 : 0, t});
        const step = (t - s.t) * 2;
        s.round = Math.max(0, Math.min(1, s.round + (lit ? step : -step)));   // 0: a herd on its way; 1: it stands round the lamp

        // what is left of its patience is what is left of the ring; one that leaves has only a thin ring
        const r = RING[c.species] + (SHOWN.round - 6) * s.round, leaving = c.fed || c.patience <= 0 || c.state === 'leaving', left = c.patience / CREATURES[c.species].patience;
        if (!leaving) { rings.fillStyle(mood, RIM.fill); rings.fillCircle(at.x, at.y, r); }
        rings.lineStyle(leaving ? 2 : RIM.dark[0], number(DARK), RIM.dark[1]); rings.strokeCircle(at.x, at.y, r);
        rings.lineStyle(...(leaving ? [RIM.leaving[0], mood, RIM.leaving[1]] : [RIM.mood[0], mood, RIM.mood[1]]));
        if (leaving) rings.strokeCircle(at.x, at.y, r);
        else if (left > 0) { const top = up - TAU / 4; rings.beginPath(); rings.arc(at.x, at.y, r, top + (1 - left) * TAU, top + TAU); rings.strokePath(); }

        const why = c.sign && t - c.sign.t < SHOWN.sign ? c.sign.why : null;
        if (s.sign && s.why !== why) { s.sign.destroy(); s.sign = null; }
        if (why) {
          if (!s.sign) { signs.add(s.sign = scene.add.image(0, 0, `${name}-sign-${why}`).setDisplaySize(SHOWN.wide, SHOWN.wide)); s.why = why; }
          const high = r + SHOWN.wide / 2, half = SHOWN.wide / 2, within = (v, most) => Math.max(half, Math.min(most - half, v));
          s.sign.setPosition(within(at.x + Math.sin(up) * high, size.width), within(at.y - Math.cos(up) * high, size.height)).setRotation(up);
        }
        while (s.bodies.length < c.count) { const {size} = BODY[c.species], b = scene.add.image(0, 0, `${name}-${c.species}`).setDisplaySize(size, size); bodies.add(b); s.bodies.push(b); }
        while (s.bodies.length > c.count) s.bodies.pop().destroy();
        if (c.busy > 0 && !s.meal) { const {size} = BODY.grazers; bodies.addAt(s.meal = scene.add.image(0, 0, `${name}-grazers`).setDisplaySize(size, size), 0); }
        if (!c.busy && s.meal) { s.meal.destroy(); s.meal = null; }
        // turn towards the way it goes, the short way round
        const next = way.find(p => Math.hypot(p.x - at.x, p.y - at.y) > 3) || end, wish = next ? Math.atan2(next.y - at.y, next.x - at.x) : s.turn ?? 0;
        const short = Math.atan2(Math.sin(wish - (s.turn ?? wish)), Math.cos(wish - (s.turn ?? wish)));
        s.turn = s.turn === null ? wish : s.turn + short * Math.min(1, (t - s.t) * 9);
        s.t = t;
        const cos = Math.cos(s.turn), sin = Math.sin(s.turn), busy = c.state === 'eating' || c.state === 'attacking';
        if (s.meal) s.meal.setPosition(at.x + 13 * cos, at.y + 13 * sin).setRotation(s.turn + Math.PI / 2);   // the one it caught, in front of it
        s.bodies.forEach((b, i) => {
          const [x, y] = c.species === 'hunter' ? [0, 0] : HERD[i % HERD.length], beat = t * (moving ? 11 : busy ? 6 : 2) + i * 2.1;
          if (s.round) {   // round the lamp, heads towards it, grazing; restless shortly before it leaves
            const uneasy = lit && c.patience < SHOWN.restless ? 1 : 0, a = s.turn + Math.PI + i * TAU / c.count + Math.sin(t * 0.6 + i) * 0.12, far = SHOWN.round + Math.sin(t * (uneasy ? 9 : 3) + i * 2.1) * (uneasy ? 2.4 : 1);
            const mix = (from, to) => from + (to - from) * s.round, looks = a + Math.PI + Math.sin(t * (uneasy ? 5 : 1.1) + i * 1.7) * (uneasy ? 1.3 : 0.15), turn = s.turn + Math.atan2(Math.sin(looks - s.turn), Math.cos(looks - s.turn)) * s.round;
            return void b.setPosition(mix(at.x + x * cos - y * sin, at.x + far * Math.cos(a)), mix(at.y + x * sin + y * cos, at.y + far * Math.sin(a))).setRotation(turn);
          }
          const u = x + Math.sin(beat) * (busy ? 1.6 : 0.7), v = y + Math.cos(beat * 0.5) * 0.6;
          b.setPosition(at.x + u * cos - v * sin, at.y + u * sin + v * cos).setRotation(s.turn + Math.sin(beat) * 0.08);
        });
      }
    },

    destroy() { for (const key of made) if (scene.textures.exists(key)) scene.textures.remove(key); },
  };
}
