/* Wildward: the creatures on the map (README section 7): each a small picture painted in code with a ring in the colour of its
   mood, which runs down like a clock with its patience, a thin line along the paths to its goal, a sign when it changes its mind, and the meadows going bare as they are eaten. It only reads the simulation. */
import {pathLine} from '../sim/map.js';
import {C, CREATURES, MOOD, PATH_WIDE, RING, SHOWN} from '../tuning.js';
import {guardianPicture} from './guardian.js';
import {wormPicture} from './burrower.js';
import {figure} from './sam.js';
import {giantPicture, questionMark, shadowPicture} from './giant.js';

const TAU = Math.PI * 2;
const css = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`, number = ([r, g, b]) => r << 16 | g << 8 | b;
const oval = (c, x, y, rx, ry, colour) => { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
function curve(c, colour, width, from, by, to) { c.strokeStyle = colour; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.moveTo(...from); c.quadraticCurveTo(...by, ...to); c.stroke(); }

/* One animal seen from above, its middle at (0, 0), facing right, in the map's units; C: the colours. */
const BODY = {
  grazers: {size: 14, paint(c, C) {
    oval(c, 0.4, 1, 5.4, 3.6, 'rgba(10,8,4,.45)');
    oval(c, 0, 0, 5.2, 3.3, css(C.horn)); oval(c, 0, 0, 4.6, 2.8, css(C.hide)); oval(c, -1.4, 0, 2.6, 1.5, css(C.hideDark, 0.55));
    oval(c, 4.6, 0, 2, 1.6, css(C.horn)); oval(c, 4.5, 0, 1.5, 1.1, css(C.hideDark));
    for (const k of [-1, 1]) curve(c, css(C.horn), 0.9, [4.2, k], [4.6, 3.4 * k], [6.4, 2.6 * k]);
  }},
  hunter: {size: 28, paint(c, C) {
    oval(c, 0.6, 1.4, 8.6, 3.8, 'rgba(10,8,4,.45)');
    curve(c, css(C.peltDark), 2.4, [-6, 0], [-10, 3], [-12.6, -1]);
    for (const [x, k] of [[-4.6, -1], [-4.6, 1], [3.6, -1], [3.6, 1]]) curve(c, css(C.peltDark), 2, [x, 2 * k], [x + 0.6, 4.6 * k], [x + 3, 5.4 * k]);
    oval(c, 0, 0, 8, 3.6, css(C.peltDark)); oval(c, -0.2, 0, 7.2, 2.8, css(C.pelt));
    for (const x of [-4.4, -1.8, 0.8, 3.4]) curve(c, css(C.peltLit), 0.9, [x, -2.1], [x + 1.2, 0], [x, 2.1]);
    c.fillStyle = css(C.peltDark); c.beginPath(); c.moveTo(6, -3.6); c.lineTo(13, -1.3); c.lineTo(11.2, 0); c.lineTo(13, 1.3); c.lineTo(6, 3.6); c.closePath(); c.fill();
    for (const k of [-1, 1]) oval(c, 8.2, 1.5 * k, 0.9, 0.7, 'rgb(255,226,120)');
  }},
};
/* One animal as it stands in the trap (built.js). */
export const animal = (c, species) => species === 'guardian' ? guardianPicture(c, species) : BODY[species].paint(c, C);
/* Where the animals of a herd stand, from its middle; the first is the last to be caught. */
const HERD = [[0, 0], [8, 3], [-7, 4.5], [1, -7.5], [-8, -4], [1, 8.5]];

/* Why a creature changed its mind: a small cartoon mark beside its head, up and to the right of it, the middle at (0, 0). */
const INK = css(C.outline);
function strokes(c, colour, width, ...lines) { for (const [w, f] of [[width + 1.5, INK], [width, colour]]) for (const [from, to] of lines) curve(c, f, w, from, from, to); }
const SIGN = {
  patience(c) { for (const [x, y, r] of [[-4.4, 4.2, 1.2], [-1.2, 1.4, 1.9], [3.4, -2, 2.7]]) { oval(c, x, y, r + 0.7, r + 0.7, INK); oval(c, x, y, r, r, css(C.sign)); } },   // it puffs
  prey(c) { strokes(c, css(C.lamp), 2, [[0.8, -5], [0, 0.6]], [[-0.4, 4.6], [-0.4, 4.7]]); },   // !
  shock(c) { strokes(c, css(C.shock), 1.8, [[2, -5.4], [-2, 0.2], [2, 0.2], [-1.6, 5.4]]); },   // a flash of lightning
  anger(c) { strokes(c, css(MOOD.angry), 1.6, ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([x, y]) => [[[5.4 * x, 1.5 * y], [1.9 * x, 1.7 * y]], [[1.9 * x, 1.7 * y], [1.7 * x, 5.4 * y]]])); },   // a throbbing vein
  siren(c) { strokes(c, css(C.siren), 1.5, [[-3.6, -1.6], [-2.2, -5.6]], [[-0.8, 0.8], [2.6, -2.2]], [[0.8, 4], [5.2, 3]]); },   // it starts
};

/* A ring and a line are drawn twice, dark and then in the mood's colour, so that they show on any ground: [width, alpha]. */
const DARK = [12, 14, 10], RIM = {dark: [3.4, 0.8], mood: [1.8, 1], leaving: [0.9, 0.9], fill: 0.3};
function ring(c, r, mood) {
  oval(c, 0, 0, r, r, css(MOOD[mood], RIM.fill));
  for (const [w, colour] of [[RIM.dark[0], css(DARK, RIM.dark[1])], [RIM.mood[0], css(MOOD[mood], RIM.mood[1])]]) { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
}
/* One of the small marks, as it stands by a creature's head. */
export const mark = (c, why) => SIGN[why](c);
/* The key's pictures, in the middle of a canvas in the map's units: a creature, a mood or the line to a goal. */
export function portrait(c, what, colours = C) {
  if (what === 'goal') {
    for (const [w, colour] of [[4, css(DARK, 0.8)], [2, css(MOOD.calm)]]) curve(c, colour, w, [-12, 8], [-2, -6], [8, -6]);
    oval(c, 9, -6, 5, 5, css(DARK, 0.8)); oval(c, 9, -6, 3.6, 3.6, css(MOOD.calm));
  } else if (MOOD[what]) { ring(c, 12, what); if (what === 'angry') mark(c, 'anger'); }
  else if (what === 'guardian') { c.save(); c.scale(0.66, 0.66); guardianPicture(c, what); c.restore(); }
  else if (what === 'burrower') { c.save(); c.scale(0.62, 0.62); wormPicture(c); c.restore(); }
  else if (what === 'giant') { c.save(); c.scale(0.17, 0.17); giantPicture(c); c.restore(); }
  else if (what === 'shadow') { c.save(); c.scale(0.17, 0.17); shadowPicture(c); c.restore(); questionMark(c, 17); }
  else if (what === 'sam') figure(c);
  else if (what === 'hunter') BODY.hunter.paint(c, colours);
  else for (const [x, y] of HERD.slice(0, 5)) { c.save(); c.translate(x, y); BODY.grazers.paint(c, colours); c.restore(); }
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
    /* New pictures, `px` canvas pixels to a unit, in the colours of the land (landAt in ../tuning.js). */
    paint(map, px, colours) {
      forget();
      for (const [id, b] of Object.entries(BODY)) texture(id, b.size, b.size, px, c => b.paint(c, colours));
      for (const why of Object.keys(SIGN)) texture(`sign-${why}`, SHOWN.wide, SHOWN.wide, px, SIGN[why]);
      map.meadow.forEach((m, i) => {
        const w = m.rx * 2, h = m.ry * 2, key = texture(`bare${i}`, w, h, px, c => {
          const fade = c.createRadialGradient(0, 0, 0.75, 0, 0, 1);
          fade.addColorStop(0, css(colours.bare, 0.85)); fade.addColorStop(1, css(colours.bare, 0));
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
      bare.forEach((b, i) => b.setAlpha(1 - (meadows[i]?.grass ?? 1)));
      lines.clear(); rings.clear();
      for (const [id, s] of shown) if (!world.creatures.some(c => c.id === id)) { drop(s); shown.delete(id); }
      for (const c of world.creatures) {
        const lit = c.goal?.kind === 'light' && !c.legs.length, at = {x: c.was.x + (c.x - c.was.x) * between, y: c.was.y + (c.y - c.was.y) * between}, shows = world.anger.shows(c), angry = shows === 'angry', mood = number(MOOD[shows]), moving = c.legs.length > 0;
        const way = moving ? [at, ...ways.trace(c.legs).slice(1)] : [], end = way.at(-1);
        for (const [w, colour, alpha] of [[3.4, number(DARK), 0.55], [1.7, mood, 0.95]]) if (end) {
          lines.lineStyle(w, colour, alpha); lines.beginPath(); way.forEach((p, i) => i ? lines.lineTo(p.x, p.y) : lines.moveTo(p.x, p.y)); lines.strokePath();
          lines.fillStyle(colour, 1); lines.fillCircle(end.x, end.y, w + 1.8);
        }
        let s = shown.get(c.id);
        if (!s) shown.set(c.id, s = {bodies: [], meal: null, sign: null, turn: null, round: lit ? 1 : 0, t});
        const passed = Math.max(0, t - s.t), step = passed * 2;   // after the dark ending the time goes back
        s.round = Math.max(0, Math.min(1, s.round + (lit ? step : -step)));   // 0: a herd on its way; 1: it stands round the lamp

        // what is left of its patience is what is left of the ring; one that leaves has only a thin ring
        const r = RING[c.species] + (SHOWN.round - 6) * s.round, leaving = c.fed || c.patience <= 0 || c.state === 'leaving', left = c.patience / CREATURES[c.species].patience;
        if (angry) for (const [far, alpha] of [[9, 0.14], [5, 0.2]]) { rings.fillStyle(mood, alpha); rings.fillCircle(at.x, at.y, r + far + Math.sin(t * 8)); }   // it glows
        if (!leaving || angry) { rings.fillStyle(mood, RIM.fill); rings.fillCircle(at.x, at.y, r); }
        rings.lineStyle(leaving ? 2 : RIM.dark[0], number(DARK), RIM.dark[1]); rings.strokeCircle(at.x, at.y, r);
        rings.lineStyle(...(leaving ? [RIM.leaving[0], mood, RIM.leaving[1]] : [RIM.mood[0], mood, RIM.mood[1]]));
        if (leaving) rings.strokeCircle(at.x, at.y, r);
        else if (left > 0) { const top = up - TAU / 4; rings.beginPath(); rings.arc(at.x, at.y, r, top + (1 - left) * TAU, top + TAU); rings.strokePath(); }

        // the way it goes
        const next = way.find(p => Math.hypot(p.x - at.x, p.y - at.y) > 3) || end, wish = next ? Math.atan2(next.y - at.y, next.x - at.x) : s.turn ?? 0;
        const sign = angry ? {why: 'anger', t: c.roused, lasts: c.angry - c.roused} : {...c.sign, lasts: SHOWN.sign}, why = sign.why && t - sign.t < sign.lasts ? sign.why : null;   // anger stands for all else, for as long as it lasts
        if (s.sign && s.why !== why) { s.sign.destroy(); s.sign = null; }
        if (why) {
          if (!s.sign) { signs.add(s.sign = scene.add.image(0, 0, `${name}-sign-${why}`)); s.why = why; s.side = Math.cos(wish - up) < -0.1 ? -1 : 1; }   // on the side it faces
          const age = t - sign.t, half = SHOWN.wide / 2, within = (v, most) => Math.max(half, Math.min(most - half, v));
          const a = up + (s.side > 0 ? -TAU / 8 : -TAU * 3 / 8), far = r + 4 + (why === 'patience' ? age * 2.5 : 0);   // puffs drift away
          const wide = SHOWN.wide * (age < 0.12 ? age / 0.12 * 1.3 : age < 0.24 ? 1.3 - (age - 0.12) / 0.12 * 0.3 : 1 + (why === 'patience' ? 0 : Math.sin(age * 12) * 0.06));   // it pops up
          s.sign.setPosition(within(at.x + Math.cos(a) * far, size.width), within(at.y + Math.sin(a) * far, size.height)).setRotation(up).setDisplaySize(wide, wide).setFlipX(why !== 'prey' && s.side < 0).setAlpha(Math.min(1, (sign.lasts - age) / 0.4));
        }
        while (s.bodies.length < c.count) { const {size} = BODY[c.species], b = scene.add.image(0, 0, `${name}-${c.species}`).setDisplaySize(size, size); bodies.add(b); s.bodies.push(b); }
        while (s.bodies.length > c.count) s.bodies.pop().destroy();
        if (c.busy > 0 && !s.meal) { const {size} = BODY.grazers; bodies.addAt(s.meal = scene.add.image(0, 0, `${name}-grazers`).setDisplaySize(size, size), 0); }
        if (!c.busy && s.meal) { s.meal.destroy(); s.meal = null; }
        // turn towards it, the short way round
        const short = Math.atan2(Math.sin(wish - (s.turn ?? wish)), Math.cos(wish - (s.turn ?? wish)));
        s.turn = s.turn === null ? wish : s.turn + short * Math.min(1, passed * 9);
        s.t = t;
        const cos = Math.cos(s.turn), sin = Math.sin(s.turn), busy = ['eating', 'attacking', 'sniffing'].includes(c.state);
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
