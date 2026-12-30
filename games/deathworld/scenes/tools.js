/* Wildward: the player's tools and the gates on the map (README section 7): the lights and the siren where they stand, the
   stretches of path they reach, a ring that runs out from the siren at a blast, and what is left of a damaged gate. It only reads
   the run (sim/run.js). */
import {reaches} from '../sim/tools.js';
import {C, CREATURES, TOOL} from '../tuning.js';
import {toolPicture} from './built.js';

const TAU = Math.PI * 2;
const number = ([r, g, b]) => r << 16 | g << 8 | b;

const SIDE = TOOL * 3.4, LARGE = 1.25;   // how many units a picture's canvas shows, and how much larger it stands on the map

/* Draws the run's tools and gates into the container `land`, under what is added to it later; `name` begins the textures' names.
   showing(tool) -> the junction at which the player is placing this tool, so that its whole reach shows there, or null. */
export function drawTools(scene, run, map, land, name, showing) {
  const {world} = run, {ways} = world, marks = scene.add.graphics(), images = run.tools.map(() => null), made = new Set(), paths = {};
  land.add(marks);
  let blasts = run.tools.map(t => t.blasts), rings = [];   // rings: {x, y, from: seconds}

  /* The stretches of path that a tool of this kind reaches from a junction, as lines. */
  function reached(kind, node) {
    return paths[kind + node] ||= ways.paths.flatMap(({line}) => {
      const parts = [];
      let part = null;
      for (const [x, y] of line) {
        if (!reaches(map, kind, map.nodes[node], {x, y}, CREATURES[kind].reach)) { part = null; continue; }
        if (!part) parts.push(part = []);
        part.push({x, y});
      }
      return parts.filter(p => p.length > 1);
    });
  }

  function glow(kind, node, colour, width, alpha) {
    for (const part of reached(kind, node)) { marks.lineStyle(width, colour, alpha); marks.beginPath(); part.forEach((p, i) => i ? marks.lineTo(p.x, p.y) : marks.moveTo(p.x, p.y)); marks.strokePath(); }
  }

  return {
    /* New pictures, `px` canvas pixels to a unit, as people build them at this age (built.js). */
    paint(px, age) {
      images.splice(0).forEach(i => i?.destroy());
      for (const what of ['light', 'dark', 'siren']) {
        const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), key = `${name}-${what}`;
        canvas.width = canvas.height = Math.ceil(SIDE * LARGE * px);
        c.scale(px * LARGE, px * LARGE); c.translate(SIDE / 2, SIDE / 2);
        toolPicture(c, what, age);
        if (scene.textures.exists(key)) scene.textures.remove(key);
        scene.textures.addCanvas(key, canvas);
        made.add(key);
      }
      for (const _ of run.tools) { const image = scene.add.image(0, 0, `${name}-dark`).setDisplaySize(SIDE * LARGE, SIDE * LARGE).setVisible(false); land.addAt(image, land.getIndex(marks) + 1); images.push(image); }
    },

    draw() {
      marks.clear();
      run.tools.forEach((t, i) => {
        const image = images[i], at = map.nodes[t.at], placing = showing(t), lit = t.kind === 'light' && t.on, colour = number(t.kind === 'light' ? C.lamp : C.siren);
        image.setVisible(!!at);
        if (placing) { const {x, y} = map.nodes[placing], {reach} = CREATURES[t.kind]; marks.fillStyle(colour, 0.1).fillCircle(x, y, reach).lineStyle(1.6, colour, 0.7).strokeCircle(x, y, reach); glow(t.kind, placing, colour, 6, 0.75); }
        if (!at) return;
        image.setPosition(at.x, at.y).setTexture(`${name}-${t.kind === 'siren' ? 'siren' : lit ? 'light' : 'dark'}`).setDisplaySize(SIDE * LARGE, SIDE * LARGE).setRotation(-land.rotation);   // it stands upright, however the map lies
        if (lit && placing !== t.at) glow(t.kind, t.at, colour, 5, 0.4);
        if (t.kind !== 'siren') return;
        if (t.blasts < blasts[i]) rings.push({...at, from: world.t});
        blasts[i] = t.blasts;
      });
      rings = run.phase === 'wave' ? rings.filter(r => world.t - r.from < 0.9) : [];
      for (const r of rings) { const f = (world.t - r.from) / 0.9; marks.lineStyle(5 * (1 - f) + 1, number(C.siren), 1 - f * 0.7).strokeCircle(r.x, r.y, CREATURES.siren.reach * f); }
      for (const [id, {strength, hit}] of Object.entries(world.gates)) if (strength < 1) {
        const {x, y} = map.nodes[id];
        if (strength > 0 && run.phase === 'wave' && world.t - hit < 0.2) marks.fillStyle(number(C.flash), 0.65 * (0.5 + 0.5 * Math.sin(world.t * TAU * 1.5))).fillCircle(x, y, 26);   // under attack
        marks.lineStyle(6, number(C.outline), 0.9).strokeCircle(x, y, 21);
        if (strength > 0) { marks.lineStyle(3.6, number(strength > 0.5 ? C.gate : C.siren), 1); marks.beginPath(); marks.arc(x, y, 21, -Math.PI / 2, -Math.PI / 2 + TAU * strength); marks.strokePath(); }
        else {
          marks.fillStyle(number(C.outline), 1).fillCircle(x, y, 13);
          marks.lineStyle(4, number(C.siren), 1);
          for (const k of [-1, 1]) marks.lineBetween(x - 7, y - 7 * k, x + 7, y + 7 * k);
        }
      }
    },

    destroy() { for (const key of made) if (scene.textures.exists(key)) scene.textures.remove(key); },
  };
}
