/* Icebreaker theme "Black glass" (README 11.2): round glossy rotors locked in one black slab, prisms with cut corners that fill with
   amber light in a cyan-lit world, cages of hard light, black pyramids with red edges, a floor of light running to a dark horizon
   behind. The pictures are made in parts.js and plain.js; this file says which sheets they make (sheets) and what is drawn when (scene).
   Colours are bytes, lengths of parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, frac, hash, lerp, makeMap, paint, sdBox, shade, sstep, wash} from '../kit.js';
import {facing, holdColour, hot, lampOf, putTurned} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {liveRuns, outsOf} from '../line.js';
import {LOOK} from '../../tuning.js';
import {AMBER, BEND, CYAN, FACES, FONT, ICE, PALE, PANE, PARTS, RED, RES, RIM, caseOf, env, gaugeOf} from './parts.js';
import {putShutter} from './iris.js';
import {LANE, airOf, fades, floorLine, floorOf, plain, tinted} from './plain.js';

const SIGN = [...'BLACK VAULT'].join('\u2009\u200a');
const GAUGE = 40;                // a unit of the gauge, in pixels
const LAMP = 48;                 // a cell the icebreakers' lamps are drawn for, in pixels
const GATE = .34, BEACON = .33;  // how far outside the grid the ring of light and the beacon sit
const WASH = [[0, 'rgba(150,225,245,.17)'], [.34, 'rgba(150,225,245,.05)'], [.4, 'rgba(150,225,245,0)'], [.75, 'rgba(60,150,190,0)'], [1, 'rgba(60,150,190,.1)']];   // one long reflection across the slab

/* ---- sheets: what depends on the screen and the grid ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['glass tiles', res].join(), make: pics => packParts(pics, res, {pick: LAMP * D, beams: 40, beamsLive: 40, across: Infinity, fuse: Infinity})},
    {key: ['glass case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .15}), env), over = wash(pic, n, n, [-n / 2 - 1, -n / 2 - 1], [n / 2, n / 2], WASH);
      signOn(pic, n, res);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [1, 2, 3, .9 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'wash', pic: over, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['glass gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D, pic = yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .15}), env);
      sheenOn(pic, W);
      return single('gauge', pic.c, res);
    }},
    {key: ['glass plain', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H, list = [], add = (name, c) => list.push({name, pic: {c, w: 1, h: c.height / c.width}, u: Infinity});
      if (!pics.plain || pics.plain.size !== size) pics.plain = {size, ...yield* plain(W, H)};
      for (const [when, at] of [['', step], ['Before', step - 1]]) {
        const [floor, slabs] = yield* tinted(pics.plain, Math.max(0, at) / (LOOK.depthGrids - 1));
        add('floor' + when, floor); add('slabs' + when, slabs);
      }
      return yield* pack(list);
    }},
  ];
};
/* The words on the case: small, thin and wide apart. */
function signOn({c, w, h}, n, res) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `400 .145px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(176,226,238,.8)'; g.shadowColor = '#1c9cc4'; g.shadowBlur = .1 * res;
  g.fillText(SIGN, 0, -n / 2 - .265);
}
/* The studio's light on the gauge: one long reflection from its upper left. */
function sheenOn({c}, W) {
  const g = c.getContext('2d'), k = c.width / (W - 12), f = g.createLinearGradient(0, 0, W * .5 * k, 52 * k);
  for (const [at, a] of [[0, .2], [.56, .05], [.6, 0]]) f.addColorStop(at, `rgba(180,235,250,${a})`);
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = f; g.beginPath();
  [[0, 0], [W, 0], [W, 18], [0, 40]].forEach(([x, y], i) => i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k));
  g.fill(); g.restore();
}

/* ---- what is drawn when ---- */
function scene(brush) {
  const ground = brush.layer(0), rest = brush.layer(10), lit = brush.layer(20), prism = brush.strips(30), haze = brush.strips(31), tower = brush.layer(35),
    ice = brush.layer(40), ring = brush.strips(45), sunk = brush.layer(50), shut = brush.layer(52), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, weight = 400) => brush.words(80, {size, font: FONT, weight, shadow: 7});
  const words = {clock: text(17), number: text(14), arming: text(15, 600)};
  const look = t => t.kind + (t.look < .5 ? ':blades' : ':lens');
  let grid = null, came = [], locked = [];   // when the light came to each rotor, and when each last locked: see begin()
  let spin = 0, sweep = 0, current = 0;      // how far the pyramids and the beacon have turned, and the current has run along the line

  /* A rotor, at rest or on its way round. The light on its glass never turns with it. */
  function rotor(layer, t, x, y, scale = 1) {
    putTurned(layer, 'rotor:' + look(t), t, x, y, scale);
    layer.put('gloss', x, y, {scale, add: true});
  }
  /* The four latches over its rim; open: 0 to 1. */
  function latches(layer, x, y, cs, open) {
    for (let k = 0; k < 4; k++) { const a = (k + .5) * TAU / 4, r = (.462 + .05 * open) * cs; layer.put('latch:' + k, x + Math.cos(a) * r, y + Math.sin(a) * r); }
  }
  function begin({tiles, now}) { grid = tiles; came = tiles.map(() => now - 9); locked = tiles.map(() => now - 9); }

  return {
    /* Behind the grid: the floor comes slowly nearer, one small step more violet every grid. */
    ground({W, H, now, still, depth, deepening, sinceCrack}) {
      const {horizon, F, R, cx, cy} = floorOf(W, H), t = still ? 3 : now, air = airOf(depth), blaze = still ? 0 : clamp(1 - sinceCrack / 2);
      const both = name => { if (deepening < 1) ground.stretch(name + 'Before', W / 2, H / 2, W, H); ground.stretch(name, W / 2, H / 2, W, H, {a: deepening}); };
      ground.begin();
      both('floor');
      for (let k = 1; k < 34; k++) {   // the lines across it
        const z = k * LANE + .3 - frac(t * .11 / LANE) * LANE, y = horizon + F / z, thick = F / (z * z) * .007, high = Math.max(1.1, thick) * 11;
        if (y < H + 20) ground.stretch('across', cx, y, W * 1.5, high, {a: Math.min(1, fades(z) * Math.min(1, (thick / 1.1) ** .5) * (.85 + .8 * blaze)) * sstep(13.4, 11, z), add: true, col: hot(air, .4)});
      }
      if (!still) for (let k = 0; k < 9; k++) {   // light runs away down the others
        const run = t * (.05 + .05 * hash(k, 1, 5)) + hash(k, 2, 5), p = frac(run), z = .7 + 9 * p * p, lane = Math.round((hash(k, 3, 5 + Math.floor(run)) - .5) * 9), x = cx + F * lane * LANE / z, y = horizon + F / z, a = Math.sin(p * Math.PI);
        ground.glow(x, y, 30 / z + 3, air, .55 * a, 12 / z + 2); ground.glow(x, y, 7 / z + 1.2, [215, 240, 255], .8 * a, 4 / z + 1);
      }
      ground.glow(cx, horizon, W * .9, air, .3 * blaze ** 2, H * .16);
      if (!still) for (let k = 0; k < 16; k++) {   // a light goes round the standing ring, and its twin in the floor
        const a = t * .32 - k * .05, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, fade = 1 - k / 16;
        if (y >= horizon) continue;
        ground.glow(x, y, 13 - k * .5, air, .34 * fade); ground.glow(x, 2 * horizon - y, 10, air, .12 * fade);
        if (k < 5) ground.glow(x, y, 3.4, [225, 245, 255], .5 * (1 - k / 5));
      }
      ground.glow(cx, horizon, W * .7, air, .2 + (still ? 0 : .05 * Math.sin(t * .4)), H * .035);
      both('slabs');
      ground.end();
    },

    /* The slab and every part at rest; called only when one of them has left or taken its place. */
    rest({X, Y, cs, n, x0, y0, tiles, links, entry, core}) {
      rest.begin();
      const cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('socket', X(i), Y(i)));
      rest.put('wash', cx, cy);
      tiles.forEach((t, i) => {
        if (t.busy) return;
        if (!t.kind) { rest.put('pit', X(i), Y(i)); return; }
        rest.put('under', X(i), Y(i) + cs * .01); rotor(rest, t, X(i), Y(i)); latches(rest, X(i), Y(i), cs, 0);
      });
      for (const l of links) { const u = sstep(0, 1, l.shut), q = l.across ? 0 : 1; rest.put('bridge:' + q, x0 + l.x * cs, y0 + l.y * cs, {rot: q * TAU / 4, a: u, scale: lerp(.6, 1, u)}); }
      rest.put('gate', x0 - GATE * cs, entry.y); rest.put('beacon', x0 + (n + BEACON) * cs, core.y);
      rest.end();
    },

    /* Everything that lights up or moves over it. */
    live(v, dt) {
      if (v.tiles !== grid) begin(v);
      const {now, still, sinceStrike, sinceCrack} = v;
      const dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.1) * (hash(Math.floor(now * 22), 1, 1) > .4 ? 1 : .2), surge = still ? 0 : clamp(1 - sinceCrack / 1.3);
      lit.begin(); prism.begin(); haze.begin(); tower.begin(); ice.begin(); ring.begin(); sunk.begin(); shut.begin();
      if (!still) shafts(v);
      lamps(v, dt, dying, surge); gate(v, dying); line(v, dying, surge); locks(v); beacon(v, dt, dying, surge); pyramids(v, dt); cages(v); turning(v); wave(v); dark(v);
      lit.end(); prism.end(); haze.end(); tower.end(); ice.end(); ring.end(); sunk.end(); shut.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the poison as a fuse of light, the seconds, the grid's number and the icebreakers held. Low, it turns white: amber is
       the line's. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      const w = W - 22 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, long = Math.max(3, w * clock.share), col = clock.low ? [235, 245, 250] : CYAN, beat = clock.low && !still ? .6 + .4 * Math.sin(now * 9) : 1;
      hud.stretch('fuse', x + long / 2, y, long, 10, {a: beat, add: true, col});
      hud.glow(x + long, y, 12, col, .8 * beat, 6); hud.glow(x + long, y, 4, [240, 252, 255], beat, 5);
      const row = 32 + .2 * GAUGE + 1;
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffffff' : '#d8f6ff', clock.low ? '#ffffff' : '#1fa8d0');
      words.number.say(number, cx, row, '#c3d6dd', '#0a3a48');
      for (let i = 0; i < breakers.most; i++) hud.put('pick', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP, a: lampOf(breakers, i, .16)});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff6654'); else words.arming.hide();
    },

    /* The moments that throw sparks, and the flash of a rotor that locks. */
    moment(e, {X, Y, cs, n, x0, y0, now, tiles, light, core}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() {
          locked[c] = now;
          for (let k = 0; k < 4; k++) { const a = (k + .5) * TAU / 4; spray(X(c) + Math.cos(a) * cs * .46, Y(c) + Math.sin(a) * cs * .46, 2, {speed: 60, col: CYAN, life: .2, size: .6, dir: a, fan: 1.2, fall: 0}); }
        },
        joined() {
          const {a, b, x, y, across} = e.link;
          if (light.has(b) && (a < 0 || light.has(a))) for (const way of [0, Math.PI]) spray(x0 + x * cs, y0 + y * cs, 4, {speed: 120, col: [255, 170, 70], life: .26, size: .8, dir: way + (across ? TAU / 4 : 0), fan: .7, fall: 0});
        },
        crept() { spray(X(c), Y(c), 12, {speed: 120, col: ICE, life: .35, fall: 0}); },
        broke() { spray(X(c), Y(c), 34, {speed: 230, col: ICE, life: .5, fall: 0}); },
        cracked() {
          spray(x0 + (n + BEACON) * cs, core.y, 40, {speed: 260, col: [255, 176, 70], life: .8, fall: 0});
          for (const i of light.keys()) spray(X(i), Y(i), 3, {speed: 80, col: [255, 160, 50], life: .5, fall: 0});
        },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 46, {speed: 280, col: [255, 50, 34], life: .8, size: 1.2, fall: 0}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* Light climbs one of the shafts at the sides and sinks down the other, but not across the gate or the beacon. */
  function shafts({x0, y0, n, cs, now, entry, core}) {
    for (let k = 0; k < 6; k++) {
      const left = k % 2, p = frac(now * (.07 + .03 * hash(k, 1, 3)) + hash(k, 2, 3)), y = y0 + n * cs * (left ? 1 - p : p), clear = sstep(.62, .95, Math.abs(y - (left ? entry : core).y) / cs);
      lit.glow(left ? x0 - .33 * cs : x0 + (n + .33) * cs, y, cs * .09, CYAN, .75 * Math.sin(p * Math.PI) * clear, cs * .42);
    }
  }
  /* The live rotors: lit glass, and an amber ring lamp that beats as the current passes. */
  function lamps({tiles, light, X, Y, now, still}, dt, dying, surge) {
    current += dt * (4 + 7 * surge);
    const order = new Map();
    for (const [i, o] of light) order.set(i, o.parent >= 0 ? order.get(o.parent) + 1 : 0);
    tiles.forEach((t, i) => {
      if (t.lit < .05) came[i] = now;
      if (t.lit <= 0 || !t.kind || t.busy) return;
      const rot = facing(t), a = t.lit * dying, gap = surge > 0 ? 3 : 7, flash = still ? 0 : Math.exp(-(now - came[i]) * 5) * t.lit;
      const beat = still ? .4 : Math.max(0, 1 - frac((current - (order.get(i) || 0)) / gap) * gap / 2.2) ** 2;
      lit.put('lamp:' + look(t), X(i), Y(i), {rot, a: a * (.8 + .2 * beat), add: true}); lit.put('spill:' + t.kind, X(i), Y(i), {rot, a: a * (.4 + .1 * beat + .2 * surge), add: true});
      lit.put('ringLive', X(i), Y(i), {a: a * clamp(.22 + .45 * beat + .6 * flash + .3 * surge), add: true});
    });
  }
  /* The entry point: a ring that always burns, with a light going round it. */
  function gate({x0, cs, now, still, entry}, dying) {
    const x = x0 - GATE * cs, y = entry.y, beat = (still ? .85 : .84 + .16 * Math.sin(now * 2.2)) * dying;
    lit.put('gateLit', x, y, {a: .8 * beat, add: true}); lit.put('gateRing', x, y, {a: beat}); lit.glow(x, y, cs * .5, AMBER, .3 * beat);
    if (!still) lit.glow(x + Math.cos(now * 2) * cs * .17, y + Math.sin(now * 2) * cs * .17, cs * .09, PALE, .9 * dying);
  }
  /* The light in the prisms: full amber with a pale ridge laid over the glass, then a little of it in the air. */
  function line(v, dying, surge) {
    const {cs, n, x0, light, entry, core} = v, runs = liveRuns(light, v, BEND).map(r => endingAtRims(r, v));
    if (!runs.length || dying <= 0) return;
    runs.unshift([[x0 - .13 * cs, entry.y], [x0, entry.y]]);
    if (core.lit > 0) runs.push([[x0 + n * cs, core.y], [x0 + (n + .09) * cs, core.y]]);
    for (const [w, c, a] of [[.126, [150, 58, 0], .95], [.108, [232, 104, 4], 1], [.074, [255, 150, 26], 1], [.044, [255, 192, 84], .9], [.02, [255, 240, 200], 1]]) prism.draw(runs, w * .72 * cs, c, a * dying, false);
    for (const [w, a] of [[.44, .045], [.31, .07], [.2, .1]]) haze.draw(runs, w * .65 * (1 + .4 * surge) * cs, AMBER, a * (1 + surge) * dying);
  }
  /* A run of points that stops at its rotor's rim on the sides where no bridge is shut. */
  function endingAtRims(run, {links, light, X, Y, cs}) {
    const i = run.cell, x = X(i), y = Y(i), far = RIM * cs, open = side => outsOf(light.get(i)).includes(side) && !links.some(l => l.shut >= 1 && (l.a === i ? side === (l.across ? 2 : 4) : l.b === i && side === (l.across ? 8 : 1)));
    const [top, right, bottom, left] = [1, 2, 4, 8].map(open), out = [];
    for (const [px, py] of run) {
      const p = [clamp(px, left ? x - far : -Infinity, right ? x + far : Infinity), clamp(py, top ? y - far : -Infinity, bottom ? y + far : Infinity)], last = out[out.length - 1];
      if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > .01) out.push(p);
    }
    return out;
  }
  /* Where a rotor has just locked, its ring flashes and runs outwards. */
  function locks({tiles, X, Y, now}) {
    tiles.forEach((t, i) => {
      const u = (now - locked[i]) / .42;
      if (!t.kind || t.busy || u >= 1) return;
      tower.put('ringLit', X(i), Y(i), {a: (1 - u) ** 1.5, add: true}); tower.put('ringLit', X(i), Y(i), {a: .5 * (1 - u) ** 2, scale: 1 + .22 * u, add: true});
    });
  }
  /* The core: a lens whose beams turn, pale cyan while it waits, amber once the line arrives; as it cracks they sweep over the slab. */
  function beacon({cs, n, x0, still, core}, dt, dying, surge) {
    const x = x0 + (n + BEACON) * cs, y = core.y, on = core.lit * dying;
    sweep = still ? .6 : sweep + dt * (.72 + 3 * core.lit + 5.4 * surge);
    tower.put('beams', x, y, {rot: sweep, scale: .2, a: .8 * (1 - on), add: true});
    tower.put('beaconLit', x, y, {a: on, add: true}); tower.put('beamsLive', x, y, {rot: sweep, scale: .34 + 1.5 * surge, a: on * (.75 - .25 * surge), add: true});
    tower.glow(x, y, cs * .17, CYAN, .55 * (1 - on)); tower.glow(x, y, cs * (.6 + .4 * surge), AMBER, .5 * on); tower.glow(x, y, cs * .2, [255, 190, 90], .8 * on); tower.glow(x, y, cs * .09, PALE, on);
  }
  /* Black ICE: it turns slowly, and faster and higher as it arms. */
  function pyramids({tiles, X, Y, cs, now, still, armed, sinceArmed, sinceStrike}, dt) {
    const arming = armed < 1, power = arming ? armed : 0, beat = still ? .6 : .5 + .5 * Math.sin(now * (arming ? 13 : 1.9)), strike = sinceStrike === null ? 0 : still ? 1 : clamp(1 - sinceStrike / 1.5);
    const red = clamp(.55 + .2 * beat + (arming ? .25 : 0) + (still ? 0 : clamp(1 - sinceArmed / .5) * .4) + strike), face = TAU / 4 / FACES;
    spin = still ? .25 : spin + dt * (.28 + 3.4 * power + 5 * strike);
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), turned = (spin * (i % 2 ? 1 : -1) + i) / face, k = Math.floor(turned), u = turned - k, up = (still ? 0 : .012 * Math.sin(now * 1.3 + i)) + .03 * power, scale = 1 + 2 * up + .1 * strike;
      const at = j => 'pyramid:' + ((j % FACES) + FACES) % FACES;
      ice.put('pitRed', x, y, {a: red, add: true}); ice.put('dusk', x + cs * .02, y + cs * (.04 + up), {a: .9});
      ice.put(at(k), x, y - up * cs, {rot: u * face, scale}); ice.put(at(k + 1), x, y - up * cs, {rot: (u - 1) * face, scale, a: u});   // between two of its pictures
      ice.glow(x, y, cs * (.6 + .2 * power), [215, 0, 4], (.03 + .3 * power + .3 * strike) * red); ice.glow(x, y - up * cs, cs * .1, RED, .6 * red);
    });
  }
  /* Locked ICE: a cage whose panes fold in, tremble while held and scatter. */
  function cages({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    const panes = (x, y, u, a) => {   // u: how far apart, 0 to 1
      for (let k = 0; k < 8; k++) { const way = k * TAU / 8, far = (PANE + u * (.5 + .5 * hash(k, 4, 4))) * cs; ice.put('pane', x + Math.cos(way) * far, y + Math.sin(way) * far, {rot: way + (hash(k, 5, 4) - .5) * 2.2 * u, scale: 1 - .45 * u, a}); }
      ice.put('lid', x, y, {scale: 1 + .8 * u, a: a * (1 - u)});
    };
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i);
      if (cells[i].lock) {
        const shake = h && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * h : 0, a = still ? 1 : h ? (hash(Math.floor(now * 30), i, 2) < h * .55 ? .4 : 1) : .93 + .07 * Math.sin(now * 2.1 + i);
        ice.put('cage', x + shake, y, {a}); ice.put('cageHot', x + shake, y, {a: h * a, add: true});
        if (!still) {   // a glint that runs out along one of its edges after another
          const at = now * .9 + i, way = (Math.floor(at) % 8 + .5) * TAU / 8, r = lerp(.2, .465, frac(at)) * cs;
          ice.glow(x + Math.cos(way) * r, y + Math.sin(way) * r, cs * .1, [220, 248, 255], .8 * Math.sin(frac(at) * Math.PI));
        }
      } else if (!still && now - t.brokeAt < .5) { const u = (now - t.brokeAt) / .5; panes(x, y, 1 - (1 - u) ** 2, (1 - u) ** 1.4); }
      if (h > 0) holding(x, y, cs, h, holdColour(breakers, ICE, [235, 240, 245]));
    });
  }
  /* How far a hold has come: eight lamps in a ring, one after another; white if there is nothing to pay with. */
  function holding(x, y, cs, h, col) {
    const eighth = TAU / 8, arc = (k, share) => Array.from({length: 7}, (_, j) => { const a = -TAU / 4 + k * eighth + .06 + share * (eighth - .12) * j / 6; return [x + Math.cos(a) * cs * .7, y + Math.sin(a) * cs * .7]; });
    const on = [], off = [];
    for (let k = 0; k < 8; k++) { const share = clamp(h * 8 - k); if (share > 0) on.push(arc(k, share)); else off.push(arc(k, 1)); }
    for (const [w, a] of [[.17, .14], [.1, .3], [.045, 1]]) { ring.draw(on, w * .78 * cs, col, a); ring.draw(off, w * .78 * cs, col, a * .16); }
  }
  /* Rotors being turned: unlatched and sunk into the slab, two lights racing round the socket. */
  function turning({tiles, X, Y, cs}) {
    tiles.forEach((t, i) => {
      if (!t.busy) return;
      const x = X(i), y = Y(i), h = sstep(0, 1, t.lift);
      sunk.put('ringLit', x, y, {a: .75 * h, add: true}); rotor(sunk, t, x, y, 1 - .085 * h); sunk.put('deep', x, y, {a: .75 * h});
      sunk.put('comets', x, y, {rot: facing(t) * 2, a: h, add: true}); latches(sunk, x, y, cs, h);
    });
  }
  /* Dark tiles: a shutter under the rotor's own latches, which opens from its middle. */
  function dark({tiles, X, Y, cs}) {
    tiles.forEach((t, i) => { if (t.shutter) { putShutter(shut, X(i), Y(i), t.shutter); latches(shut, X(i), Y(i), cs, sstep(0, 1, t.lift)); } });
  }
  /* The cracked core sends a wave of rings through the rotors that are not on the line. */
  function wave({tiles, light, X, Y, cs, n, x0, core, still, sinceCrack}) {
    if (still || sinceCrack > 1.5) return;
    tiles.forEach((t, i) => {
      const u = sinceCrack / .75 - Math.hypot(X(i) - x0 - (n + BEACON) * cs, Y(i) - core.y) / cs / (n + 1);
      if (t.kind && !light.has(i) && u > 0 && u < .6) sunk.put('ringLit', X(i), Y(i), {a: Math.sin(u / .6 * Math.PI), scale: 1.02, add: true});
    });
  }
}

export const glass = {turn: LOOK.turn.glass, shard: [120, 225, 255], ice: ICE, parts: [...PARTS, floorLine], sheets, scene};
