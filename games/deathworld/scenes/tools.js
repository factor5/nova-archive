/* Wildward: the player's tools and the gates on the map (README section 7): the lights, the sirens, the barricade and the trap where they stand, the
   stretches of path they reach, a ring that runs out from the siren at a blast, the red waves (section 33), the turret and its shots, the electric gate, and what is left of a damaged gate. It only reads
   the run (sim/run.js). */
import {reaches} from '../sim/tools.js';
import {C, CREATURES, MOOD, RED_WAVE, TOOL} from '../tuning.js';
import {pictured, toolPicture, turretPicture} from './built.js';

const TAU = Math.PI * 2;
const number = ([r, g, b]) => r << 16 | g << 8 | b;

const BEHIND = 15;   // how far behind its gate a turret stands, in the map's units
const GOES_DARK = 0.35, DIM = 0x5a5a62;   // the time between one tool and the next, in seconds, and the tint of one that is off
const SHOT = 0.4;   // how long a turret's shot is seen, in seconds
const SIDE = TOOL * 3.4, LARGE = 1.25;   // how many units a picture's canvas shows, and how much larger it stands on the map

/* Draws the run's tools and gates into the container `land`, under what is added to it later; `name` begins the textures' names.
   showing(tool) -> the junction at which the player is placing this tool, so that its whole reach shows there, or null. */
export function drawTools(scene, run, map, land, name, showing) {
  const {world} = run, {ways} = world, marks = scene.add.graphics(), shots = scene.add.graphics(), images = run.tools.map(() => null), made = new Set();
  let paths = {};
  land.add([marks, shots]);
  let guns = {};   // each gate's turret; it points to where it shot last
  let blasts = run.tools.map(t => t.blasts), rings = [];   // rings: {x, y, from: seconds}

  /* The stretches of path that a tool of this kind reaches from a junction, as lines. */
  function reached(kind, node) {
    return paths[kind + node] ||= ways.paths.flatMap(({line}) => {
      const parts = [];
      let part = null;
      for (const [x, y] of line) {
        if (!reaches(world.map, kind, map.nodes[node], {x, y}, CREATURES[kind].reach)) { part = null; continue; }
        if (!part) parts.push(part = []);
        part.push({x, y});
      }
      return parts.filter(p => p.length > 1);
    });
  }

  function glow(kind, node, colour, width, alpha) {
    for (const part of reached(kind, node)) { marks.lineStyle(width, colour, alpha); marks.beginPath(); part.forEach((p, i) => i ? marks.lineTo(p.x, p.y) : marks.moveTo(p.x, p.y)); marks.strokePath(); }
  }

  /* Round the closed barricade, how much of its time is left; while it closes, the ring fills. */
  function drawTime({x, y}) {
    const {shut, t} = world;
    if (!shut) return;
    const left = t < shut.closes ? 1 - (shut.closes - t) / CREATURES.barricade.closes : (shut.opens - t) / CREATURES.barricade.lasts;
    for (const [width, colour, share] of [[6, C.outline, 1], [3.4, t < shut.closes ? C.shock : C.siren, left]]) { marks.lineStyle(width, number(colour), 1); marks.beginPath(); marks.arc(x, y, 24, -TAU / 4, -TAU / 4 + TAU * share); marks.strokePath(); }
  }

  /* What the Grazer in the trap sounds like: small rings, one after another. */
  function drawCries({x, y}) {
    for (const late of [0, 0.5]) { const f = (world.t / 1.6 + late) % 1; marks.lineStyle(2.4, number(C.sign), 0.9 * (1 - f)).strokeCircle(x, y, 18 + 26 * f); }
  }

  /* A red wave: some rings one after another, as far as it reaches. */
  function drawRed({x, y, reach, t}) {
    for (let i = 0; i < RED_WAVE.rings; i++) {
      const f = (world.t - t - i * RED_WAVE.apart) / RED_WAVE.runs;
      if (f > 0 && f < 1) shots.lineStyle(6 * (1 - f) + 1.5, number(MOOD.angry), 0.95 - f * 0.6).strokeCircle(x, y, reach * f);
    }
  }

  /* It stands behind its gate, on the town's side. */
  function gunAt(id) { const g = map.nodes[id], t = map.town, far = Math.hypot(t.x - g.x, t.y - g.y); return {x: g.x + (t.x - g.x) / far * BEHIND, y: g.y + (t.y - g.y) / far * BEHIND}; }
  function drawGun(id, {turret, strength, shot}) {
    const gun = guns[id], at = gunAt(id), out = Math.atan2(at.y - map.town.y, at.x - map.town.x), age = shot ? world.t - shot.t : Infinity;
    gun.setVisible(turret).setAlpha(strength > 0 ? 1 : 0.5).setRotation(shot ? Math.atan2(shot.y - at.y, shot.x - at.x) : out);
    if (!turret || age > SHOT || run.phase !== 'wave') return;
    const f = age / SHOT, hot = number(C.lamp);
    shots.lineStyle(5 * (1 - f) + 1, hot, 1 - f).lineBetween(at.x, at.y, shot.x, shot.y);
    shots.fillStyle(hot, 0.9 * (1 - f)).fillCircle(shot.x, shot.y, 7 + 12 * f);
  }

  /* Lightning between the posts of an electric gate; while it charges only a short piece that grows. A shock is a flash. */
  function drawElectric(id, {electric, strength, charged, shock}) {
    if (!electric || strength <= 0) return;
    const {x, y} = map.nodes[id], t = map.town, across = Math.atan2((y - t.y) / t.ry ** 2, (x - t.x) / t.rx ** 2) + TAU / 4, blue = number(C.shock);
    const full = run.phase === 'wave' ? 1 - Math.max(0, charged - world.t) / CREATURES.electric.charges : 1, wide = 15 * full, beat = Math.floor(world.t * 9);
    const at = (along, off) => [x + Math.cos(across) * along - Math.sin(across) * off, y + Math.sin(across) * along + Math.cos(across) * off];
    for (const [width, colour, alpha] of [[5, number(C.outline), 0.7], [full < 1 ? 1.6 : 2.6, blue, full < 1 ? 0.6 : 1]]) {
      shots.lineStyle(width, colour, alpha); shots.beginPath();
      for (let i = 0; i <= 6; i++) { const p = at(wide * (i / 3 - 1), i % 6 ? 4 * ((i + beat) % 2 ? 1 : -1) : 0); if (i) shots.lineTo(...p); else shots.moveTo(...p); }
      shots.strokePath();
    }
    const age = shock ? world.t - shock.t : Infinity;
    if (age > SHOT || run.phase !== 'wave') return;
    shots.fillStyle(blue, 0.8 * (1 - age / SHOT)).fillCircle(shock.x, shock.y, 14 + 16 * age / SHOT);
  }

  return {
    /* New pictures, `px` canvas pixels to a unit, as people build them at this age (built.js). */
    paint(px, age) {
      images.splice(0).forEach(i => i?.destroy());
      for (const g of Object.values(guns)) g.destroy();
      paths = {};   // the land may have changed
      for (const what of ['light', 'dark', 'siren', 'barricade', 'barred', 'trap', 'trap-grazers', 'trap-hunter', 'trap-guardian', 'turret']) {
        const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), key = `${name}-${what}`;
        canvas.width = canvas.height = Math.ceil(SIDE * LARGE * px);
        c.scale(px * LARGE, px * LARGE); c.translate(SIDE / 2, SIDE / 2);
        if (what === 'turret') turretPicture(c, age, 0); else toolPicture(c, what, age);
        if (scene.textures.exists(key)) scene.textures.remove(key);
        scene.textures.addCanvas(key, canvas);
        made.add(key);
      }
      for (const _ of run.tools) { const image = scene.add.image(0, 0, `${name}-dark`).setDisplaySize(SIDE * LARGE, SIDE * LARGE).setVisible(false); land.addAt(image, land.getIndex(marks) + 1); images.push(image); }
      guns = Object.fromEntries(Object.keys(world.gates).map(id => { const {x, y} = gunAt(id), g = scene.add.image(x, y, `${name}-turret`).setDisplaySize(SIDE * LARGE, SIDE * LARGE).setVisible(false); land.add(g); return [id, g]; }));
    },

    draw() {
      marks.clear();
      if (run.phase === 'fled') { shots.clear(); for (const i of [...images, ...Object.values(guns)]) i.setVisible(false); return; }   // the land itself shows that nothing is left
      const n = run.tools.length, dark = i => run.down !== null && world.t - run.down > i * GOES_DARK;   // at the turn everything goes dark, one after another
      if (run.down !== null) { const {x, y, rx, ry} = map.town; marks.fillStyle(0x08080d, 0.55 * Math.max(0, Math.min(1, world.t - run.down - n * GOES_DARK))).fillEllipse(x, y, 2 * rx + 12, 2 * ry + 12); }   // the town's own lights last
      run.tools.forEach((t, i) => {
        const image = images[i], at = map.nodes[t.at] ?? run.spots[t.at], flat = t.kind === 'barricade', trap = t.kind === 'trap', placing = showing(t), lit = t.kind === 'light' && (t.on || run.down !== null && t.dims) && !dark(i), colour = number(t.kind === 'light' ? C.lamp : C.siren);
        image.setVisible(!!at);
        if (placing && !flat && !trap) { const {x, y} = map.nodes[placing], {reach} = CREATURES[t.kind]; marks.fillStyle(colour, 0.1).fillCircle(x, y, reach).lineStyle(1.6, colour, 0.7).strokeCircle(x, y, reach); glow(t.kind, placing, colour, 6, 0.75); }
        if (!at) return;
        image.setPosition(at.x, at.y).setTexture(`${name}-${t.kind === 'light' && run.down !== null ? lit ? 'light' : 'dark' : pictured(t)}`).setTint(t.kind !== 'light' && dark(i) ? DIM : 0xffffff).setDisplaySize(SIDE * LARGE, SIDE * LARGE).setRotation(flat ? at.turn - Math.PI / 2 : -land.rotation);   // it stands upright, however the map lies; the barricade lies across its path
        if (flat) return drawTime(at);
        if (trap) return t.held === 'grazers' && run.phase === 'wave' && drawCries(at);
        if (lit && placing !== t.at) glow(t.kind, t.at, colour, 5, 0.4);
        if (t.kind !== 'siren') return;
        if (t.blasts < blasts[i] && !world.feels) rings.push({...at, from: world.t});
        blasts[i] = t.blasts;
      });
      rings = run.phase === 'wave' ? rings.filter(r => world.t - r.from < 0.9) : [];
      for (const r of rings) { const f = (world.t - r.from) / 0.9; marks.lineStyle(5 * (1 - f) + 1, number(C.siren), 1 - f * 0.7).strokeCircle(r.x, r.y, CREATURES.siren.reach * f); }
      shots.clear();
      if (run.phase === 'wave') for (const w of world.redWaves) drawRed(w);
      land.bringToTop(shots);
      for (const [id, gate] of Object.entries(world.gates)) { drawGun(id, gate); guns[id].setTint(dark(n) ? DIM : 0xffffff); if (!dark(n)) drawElectric(id, gate); }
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
