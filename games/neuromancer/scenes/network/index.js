/* Icebreaker theme "Network" (README 11.8), the default: wafers of circuits in a switch, which come apart in three layers to turn, a ribbon
   of five fibres of light from turquoise to violet that carries packets of data to a quantum computer, cipher rings for locked ICE, a
   block of black cubes that glitches for black ICE, and one huge processor behind it all. The pictures are made in parts.js, circuits.js and
   mainboard.js; this file says which sheets they make (sheets) and what is drawn when (scene). Colours are bytes, lengths of parts are
   cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, frac, hash, lerp, makeMap, paint, sdBox, shade, sstep, wash} from '../kit.js';
import {eased, holdColour, hot, lampOf, putHold} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {evenly, outsOf} from '../line.js';
import {LOOK} from '../../tuning.js';
import {BEND, EMBER, FIBRES, FONT, GAP, ICE, LAMPS, PARTS, RES, RINGS, SKY, WHITE, caseOf, env, gaugeOf, plateOf} from './parts.js';
import {airOf, boardOf, boardPicture, deepened, onTrack} from './mainboard.js';

const SIGN = 'BACKBONE';                                 // the words on the case (README 11.5)
const AMBER = [255, 176, 60], NO_BREAKER = [235, 240, 245], MINT = [90, 255, 200];
const RIBBON = [16, 34, 120];                            // the dark colour under the fibres
const GAUGE = 40, LAMP = 50;                             // a unit of the gauge, and a cell the icebreakers' lamps are drawn for, in pixels
const ENDS = .34;                                        // how far outside the grid the port and the core sit
const QUARTER = TAU / 4;
const SHADE = [[0, 'rgba(120,190,255,.1)'], [.45, 'rgba(90,120,255,.02)'], [.7, 'rgba(0,0,20,.04)'], [1, 'rgba(0,0,16,.3)']];   // the room's light over the case
/* The layers of a wafer from the lowest: from which lift to which each rises, how high, how much larger, and when in the quarter it turns. */
const LAYERS = [{from: .42, to: 1, up: .03, grow: 0, late: .3}, {from: .2, to: 1, up: .15, grow: .05, late: .15}, {from: 0, to: .86, up: .27, grow: .1, late: 0}];
const OPEN = {I: [-1, 1], L: [-1, 0], T: [-1, 0, 1]};    // the ends of each kind's line, in quarter turns from the right
/* Of the packets on each fibre: how fast they go, how far apart they are, and how long, in tiles. */
const DATA = [{pace: 1, gap: 1.3, long: .26}, {pace: 1.35, gap: 1.7, long: .17}, {pace: .8, gap: 1.1, long: .32}, {pace: 1.2, gap: 1.5, long: .2}, {pace: .9, gap: 1.9, long: .28}];

/* ---- sheets: what depends on the screen and the grid; a key names everything its sheet depends on ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['network tiles', res, D].join(), make: pics => packParts(pics, res, {breaker: LAMP * D})},
    {key: ['network case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .2}), env), over = wash(pic, n, n, [-n / 2 - 1, -n / 2 - 1], [n / 2, n / 2], SHADE);
      signOn(pic, n, res);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [0, 0, 8, .85 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'wash', pic: over, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['network gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .15}), env)).c, res);
    }},
    {key: ['network board', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H;
      if (!pics.board || pics.board.size !== size) pics.board = {size, canvas: yield* boardPicture(W, H)};   // no .c, so packParts leaves it out
      const at = i => { const c = deepened(pics.board.canvas, Math.max(0, i) / (LOOK.depthGrids - 1)); return {c, w: 1, h: c.height / c.width}; };
      return yield* pack([{name: 'board', pic: at(step), u: Infinity}, {name: 'boardBefore', pic: at(step - 1), u: Infinity}]);
    }},
  ];
};
function signOn({c, w, h}, n, res) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `600 .15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(196,226,255,.9)'; g.shadowColor = '#2f7dff'; g.shadowBlur = .12 * res;
  g.fillText(SIGN.split('').join('\u2009\u200a'), 0, -n / 2 - .265);
}

/* ---- what is drawn when ---- */
const laneKey = (cell, k, n) => cell + k * n * n;        // of motion.js's light, for lane k of a crossing tile's `lanes`
const across = side => side < 4 ? side * 4 : side / 4;   // the side opposite this one
/* A colour u of the way through a list that starts again after its last. */
const mixed = (list, u) => { const k = Math.floor(u), a = list[k % list.length], b = list[(k + 1) % list.length]; return a.map((v, i) => lerp(v, b[i], sstep(0, 1, u - k))); };

function scene(brush) {
  const ground = brush.layer(0), dial = brush.strips(1), rest = brush.layer(10), lit = brush.layer(20), ribbon = brush.strips(30), fibres = brush.strips(31), aura = brush.strips(32), data = brush.strips(33),
    metal = brush.layer(35), ice = brush.layer(40), air = brush.layer(50), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, weight = 600) => brush.words(80, {size, font: FONT, weight, shadow: 7});
  const words = {clock: text(17), number: text(14), arming: text(15, 700)};
  // How far everything has come whose speed changes: added up from dt, never the time times a speed.
  let flow = .4, spin = .6, glitch = 3.2, hum = 3, seen = null, heat = 0;
  let grid = null, woke = [], landed = [], places = [], locks = [];   // of this grid: when each wafer's light arrived, when it last landed, its place along the line (a crossing's second lane after all the wafers, as in motion.js's light), and its cipher rings {spun, h}: see begin()

  function begin({tiles, now}) { grid = tiles; woke = tiles.map(() => now - 9); landed = tiles.map(() => now - 9); places = tiles.map(() => 0); locks = tiles.map(() => ({spun: 0, h: 0})); }
  const look = t => t.kind === 'X' ? 'X:plate' : t.kind + (t.look < .5 ? ':tracks' : ':die');
  const facingOf = t => t.rot % 4 * QUARTER;

  function plug(layer, l, {x0, y0, cs}, on = 1) {
    if (l.shut <= 0) return;
    const u = sstep(0, 1, l.shut);
    layer.put(l.across ? 'plug:0' : 'plug:1', x0 + l.x * cs, y0 + l.y * cs, {rot: l.across ? 0 : QUARTER, a: Math.min(1, u * 1.6) * on, scale: lerp(1.35, 1, u)});
  }

  return {
    /* Behind the grid: lamps at the ends of the tracks, data on its way to the processor and from it, rings of light on its lid. */
    ground({W, H, now, still, depth, deepening, sinceCrack, core}) {
      const B = boardOf(W, H), t = still ? 3 : now, blaze = still ? 0 : clamp(1 - sinceCrack / 2), sky = airOf(depth), focus = y => Math.abs(y - B.middle[1]) / H;
      if (!still && seen !== null) hum += clamp(now - seen, 0, .05) * (1 + 5 * blaze);
      seen = now;
      ground.begin(); dial.begin();
      if (deepening < 1) ground.stretch('boardBefore', W / 2, H / 2, W, H);
      ground.stretch('board', W / 2, H / 2, W, H, {a: deepening});
      B.ends.forEach((p, i) => {   // softer the farther from where it is sharp
        const h = hash(i, 1, 66);
        if (h > .55) return;
        const [x, y, z] = B.at(...p), off = focus(y), a = still ? .7 : .55 + .45 * Math.sin(t * (.5 + h * 2) + i * 2.4), r = (.05 + .2 * off) * B.S * z * .7;
        ground.glow(x, y, r * 2.6, EMBER, .34 * a, r * 2); ground.glow(x, y, r * .8 + .6, [255, 206, 150], (.8 - .5 * clamp(off * 2)) * a, r * .6 + .5);
      });
      if (!still) for (let k = 0; k < 54; k++) {   // the last twenty only while the finished grid blazes
        const bright = k < 34 ? 1 : blaze, f = hum * (.1 + .13 * hash(k, 1, 67)) + hash(k, 2, 67), run = Math.floor(f), P = B.tracks[Math.floor(hash(k, run, 68) * B.tracks.length)], out = hash(k, run, 69) < .6;
        if (bright <= 0 || !P) continue;
        for (let j = 0; j < 6; j++) {
          const [x, y, z] = onTrack(B, P, (out ? f - run : 1 - f + run) + (out ? -1 : 1) * j * .009), off = clamp(focus(y) * 2.4), r = (.035 + .09 * off) * B.S * z, a = Math.sin((f - run) * Math.PI) * (1 - j / 6) * bright;
          ground.glow(x, y, r * 2.4, sky, .5 * a * (1 - .5 * off), r * 1.8);
          if (j < 2) ground.glow(x, y, r * .9 + .5, [220, 240, 255], .9 * a * (1 - .6 * off), r * .7 + .4);
        }
      }
      const {x, y, rx, ry} = B.lid, beat = still ? .6 : .6 + .4 * Math.sin(t * .9), bright = Math.max(blaze, .25 * core.lit);
      ground.glow(x, y, rx * (1.5 + blaze), sky, .4 + .2 * beat + .4 * bright, ry * (1.7 + blaze)); ground.glow(x, y, rx * .3, [214, 236, 255], .5 + .3 * beat, ry * .34);
      const arcs = [];
      for (let k = 0; k < 3; k++) {
        const R = .42 + .27 * k, way = k % 2 ? -1 : 1, parts = 2 + k, from = way * hum * (.34 - .07 * k) + k * 2;
        for (let p = 0; p < parts; p++) arcs.push(Array.from({length: 15}, (_, j) => { const a = from + way * (p + j / 14) * TAU / parts; return [x + Math.cos(a) * rx * R, y + Math.sin(a) * ry * R, j / 14]; }));
      }
      dial.draw(arcs, rx * .07, hot(sky, .65), .75 + .25 * bright, true, 'arc');
      if (blaze > 0) ground.glow(x, y, W * (1.1 - .3 * blaze), sky, .55 * blaze ** 2, H * .3);
      ground.end(); dial.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest(v) {
      const {X, Y, cs, n, x0, y0, tiles, links, entry, core} = v, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.begin();
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('socket', X(i), Y(i)));
      tiles.forEach((t, i) => {
        if (t.busy) return;
        if (!t.kind) { rest.put('pit', X(i), Y(i)); return; }
        for (const name of ['carrier', 'face:' + look(t), 'fibres:' + t.kind]) rest.put(`${name}:${t.rot % 4}`, X(i), Y(i), {rot: facingOf(t)});
      });
      for (const l of links) plug(rest, l, v);
      rest.put('port', x0 - ENDS * cs, entry.y); rest.put('core', x0 + (n + ENDS) * cs, core.y);
      rest.put('wash', cx, cy);
      rest.end();
    },

    /* Everything that lights up or moves over it, every frame. */
    live(v, dt) {
      if (v.tiles !== grid) begin(v);
      const {tiles, now, still, sinceStrike, sinceCrack, armed, core, light} = v;
      const dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.1) * (hash(Math.floor(now * 22), 1, 1) > .4 ? 1 : .25);   // the light flickers out once black ICE strikes
      const surge = still ? 0 : clamp(1 - sinceCrack / 1.3), burst = sinceStrike === null ? 0 : still ? .6 : Math.sin(clamp(sinceStrike / 1.1) * Math.PI) ** .7, power = armed < 1 ? armed : 0;
      heat = still ? power : heat + (power - heat) * (1 - Math.exp(-dt * 7));
      if (!still) { flow += sinceStrike === null ? dt * (2.1 + 6 * surge) : 0; spin += dt * (.5 + 2.6 * core.lit * dying + 7 * surge); glitch += dt * (.9 + 4.6 * heat + 5 * burst); }
      tiles.forEach((t, i) => { if (t.lit < .05) woke[i] = now; if (t.busy) landed[i] = now; });
      const steps = new Map();
      for (const [key, o] of light) steps.set(key, o.parent >= 0 ? steps.get(o.parent) + 1 : 0);
      for (const [key, step] of steps) places[key] = step;   // kept while the light of a cut line fades, so its colour does not jump
      const layers = [lit, ribbon, fibres, aura, data, metal, ice, air];
      for (const l of layers) l.begin();
      rack(v); wafers(v, dying, surge); line(v, steps, dying, surge); fittings(v, dying); port(v, dying); quantum(v, dying, surge);
      cubes(v, burst); rings(v, dt); flights(v); waves(v);
      for (const l of layers) l.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the clock as a row of cells, the seconds, the grid's number and the icebreakers held. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      const w = W - 18 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, row = 32 + .2 * GAUGE + 1, long = w * clock.share, count = Math.round(w / 7), one = w / count;
      const c = clock.low ? AMBER : SKY, beat = clock.low && !still ? .65 + .35 * Math.sin(now * 9) : 1;
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      for (let i = 0; i < count; i++) {   // the last one partly spent
        const full = clamp(long / one - i);
        hud.stretch('cell', x + (i + .5) * one, y, one - .6, 6.6, {a: .07 + .85 * beat * full * lerp(.4, 1, clamp(i / Math.max(1, long / one))), add: true, col: c});
      }
      hud.glow(x + long / 2, y, long * .62, c, .22 * beat, 10); hud.glow(x + long, y, 13, c, .8 * beat, 8);
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffb03c' : '#e2f1ff', clock.low ? '#7a4600' : '#2f7dff');
      words.number.say(number, cx, row, '#c2d6f0', '#0a2a5c');
      for (let i = 0; i < breakers.most; i++) hud.put('breaker', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP, a: lampOf(breakers, i, .16)});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff6654'); else words.arming.hide();
    },

    /* The moments that throw sparks. */
    moment(e, {X, Y, cs, n, x0, y0, tiles, light, core}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() { for (let k = 0; k < 8; k++) { const a = (k + .5) * TAU / 8; spray(X(c) + Math.cos(a) * cs * .46, Y(c) + Math.sin(a) * cs * .46, 2, {speed: 85, col: FIBRES[k % 5], life: .26, size: .6, dir: a, fan: .9, fall: 0}); } },
        joined() {
          const {a, b, x, y} = e.link, lane = i => tiles[i]?.lanes ? laneKey(i, +!e.link.across, n) : i, on = light.has(lane(b)) && (a < 0 || light.has(lane(a)));
          for (const side of [0, 1]) spray(x0 + x * cs, y0 + y * cs, on ? 6 : 2, {speed: 130, col: on ? FIBRES[side ? 1 : 3] : SKY, life: .28, size: .7, dir: side * Math.PI + (e.link.across ? QUARTER : 0), fan: .7, fall: 0});
        },
        crept() { spray(X(c), Y(c), 14, {speed: 110, col: ICE, fall: 0}); },
        broke() { spray(X(c), Y(c), 40, {speed: 240, col: ICE, life: .55, fall: 0}); },
        cracked() {
          FIBRES.forEach((col, k) => spray(x0 + (n + ENDS) * cs, core.y, 12, {speed: 200 + 40 * k, col, life: .9, fall: 0}));
          for (const {cell} of light.values()) spray(X(cell), Y(cell), 3, {speed: 90, col: FIBRES[cell % 5], life: .6, fall: 0});
        },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 46, {speed: 280, col: [255, 50, 34], life: .8, size: 1.2, fall: 0}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* The rack at work: the lamps over its small ports, and light in the bundles at its sides. */
  function rack({x0, y0, cs, n, now, still, entry, core}) {
    const off = frac(n / 2 / .2) * .2;
    for (let k = 0; k < Math.floor(n / .2); k++) for (const top of [1, 0]) {
      const at = (k + .5) * .2 + off, h = hash(k, top, 95), on = still ? h > .4 : hash(k, Math.floor(now * (2 + 7 * h) + h * 9), 96 + top) > .42;
      if (at > n - .15 || (top && Math.abs(at - n / 2) < plateOf(n) + .12)) continue;
      lit.glow(x0 + at * cs, top ? y0 - .34 * cs : y0 + (n + .34) * cs, cs * .05, h > .82 ? EMBER : SKY, on ? .95 : .15);
    }
    if (!still) for (let k = 0; k < 8; k++) {
      const left = k % 2, p = frac(now * (.1 + .08 * hash(k, 1, 3)) + hash(k, 2, 3)), y = y0 + n * cs * (hash(k, 6, 3) < .5 ? 1 - p : p), clear = sstep(.5, .75, Math.abs(y - (left ? entry : core).y) / cs);   // not over the port or the core
      lit.glow(x0 + ((left ? -.33 : n + .33) + (hash(k, 5, 3) - .5) * .28) * cs, y, cs * .035, SKY, .8 * Math.sin(p * Math.PI) * clear, cs * .3);
    }
  }
  /* The wafers at rest: lit by their line in its colours, their circuits awake for a moment as the light arrives and as they land. */
  function wafers({tiles, X, Y, n, now, still}, dying, surge) {
    tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return;
      const x = X(i), y = Y(i), rot = facingOf(t), wake = a => lit.put('wake:' + look(t), x, y, {rot, a, add: true}), since = (now - landed[i]) / .5;
      if (t.lit > 0) {
        const glow = (spill, much, place, rot) => {
          const a = much * dying, col = mixed(LAMPS, frac((place * .34 - (still ? 0 : now * .5)) / 3) * 3);
          lit.put('lamp:' + look(t), x, y, {rot, a: a * (.72 + .28 * surge), add: true, col}); lit.put('spill:' + spill, x, y, {rot, a: a * (.55 + .3 * surge), add: true, col});
        };
        if (t.lanes) t.lanes.forEach((on, k) => { if (on > 0) glow('I', on, places[laneKey(i, k, n)], k ? 0 : QUARTER); });   // each lane lights its own sides only
        else glow(t.kind, t.lit, places[i], rot);
        wake(t.lit * dying * clamp(.2 + .8 * (still ? 0 : Math.exp(-(now - woke[i]) * 4)) + .5 * surge));
      } else if (!still) wake(.22 * Math.max(0, Math.sin(now * .7 + t.look * 40)) ** 12);
      if (!still && since < 1) wake((1 - since) ** 1.5);
    });
  }
  /* The light in the fibres. Each has its own colour, which wanders slowly through its neighbours', and packets of data at a speed of its
     own that run to the core. */
  function line({tiles, light, X, Y, x0, y0, cs, n, now, still, entry, core}, steps, dying, surge) {
    if (!light.size || dying <= 0) return;
    const shift = still ? 0 : now * .7, all = [], middle = [], packets = FIBRES.map(() => []);
    const colourAt = (k, x, y) => {   // where on the spectrum fibre k is at this point: back and forth between its ends, so it never jumps
      const far = ((x - x0) * .9 + (y - y0) * .7) / (n * cs * 1.3), p = Math.abs(k + 1.4 * Math.sin(far * 6.4 - shift + k * .3));
      return clamp((p > 4 ? 8 - p : p) / 4, .01, .99);
    };
    const straight = (xa, xb, y) => FIBRES.forEach((_, k) => { const at = y + (k - 2) * GAP * cs, run = [xa, xb].map(x => [x, at, colourAt(k, x, at)]); all.push(run); if (k === 2) middle.push(run); });
    straight(x0 - .1 * cs, x0, entry.y);
    if (core.lit > 0) straight(x0 + n * cs, x0 + (n + .1) * cs, core.y);
    for (const [key, o] of light) {
      const i = o.cell, outs = outsOf(o), step = steps.get(key), under = tiles[i].kind === 'X' && (o.from === 1 || o.from === 4);   // the lane from top to bottom runs under the bridge
      const legs = under ? [[o.from, outs[0], 0, .35], [o.from, outs[0], .65, 1]] : outs.length === 1 ? [[o.from, outs[0], 0, 1]] : [[o.from, across(o.from), 0, .5], ...outs.map(b => [across(b), b, .5, 1])];
      for (const [a, b, start, stop] of legs) {
        const end = Math.min(stop, o.p), each = across(a) === b ? 6 : 14;
        if (end - start < .002) continue;
        const way = (from, to, k, u) => {
          const pieces = Math.max(1, Math.ceil((to - from) * each));
          return Array.from({length: pieces + 1}, (_, q) => {
            const t = lerp(from, to, q / pieces), [px, py, dx, dy] = evenly(a, b, BEND, t), side = (k - 2) * GAP, x = X(i) + (px - dy * side) * cs, y = Y(i) + (py + dx * side) * cs;
            return [x, y, u ? u(t) : colourAt(k, x, y)];
          });
        };
        DATA.forEach(({pace, gap, long}, k) => {
          const run = way(start, end, k);
          all.push(run); if (k === 2) middle.push(run);
          for (let z = -frac((step - flow * pace + k * .37) / gap) * gap; z < end; z += gap) {   // z: where a packet begins, in tiles from this tile's edge
            const from = Math.max(start, z), to = Math.min(end, z + long);
            if (to - from > .002) packets[k].push(way(from, to, k, t => clamp((t - z) / long, .01, .99)));
          }
        });
        if (o.p < 1 && o.p > start && o.p <= stop) {
          const [px, py] = evenly(a, b, BEND, o.p);
          metal.glow(X(i) + px * cs, Y(i) + py * cs, cs * .42, FIBRES[1], .7 * dying); metal.glow(X(i) + px * cs, Y(i) + py * cs, cs * .17, WHITE, dying);
        }
      }
    }
    ribbon.draw(middle, .15 * cs, RIBBON, .92 * dying, false);
    fibres.draw(all, .023 * cs, WHITE, dying, false, 'spectrum');
    aura.draw(middle, .3 * cs * (1 + .1 * surge), WHITE, .22 * (1 + .8 * surge) * dying, true, 'aura');
    packets.forEach((runs, k) => data.draw(runs, .05 * cs, FIBRES[k], .55 * dying, true, 'packet'));
    data.draw(packets.flat(), .022 * cs, WHITE, dying, true, 'packet');
  }
  /* The metal in front of the light: the clamps, the hub of a T with its lens, and the plugs. */
  function fittings(v, dying) {
    const {tiles, links, X, Y, x0, y0, cs, core} = v, share = (i, across) => i === -1 ? 1 : i === -2 ? core.lit : tiles[i].lanes ? tiles[i].lanes[+!across] : tiles[i].lit;
    tiles.forEach((t, i) => {
      if (!t.lit || !t.kind || t.busy) return;
      metal.put(`clamps:${t.kind}:${t.rot % 4}`, X(i), Y(i), {rot: facingOf(t), a: t.lit});
      if (t.kind === 'T') { metal.glow(X(i), Y(i), cs * .12, FIBRES[1], .9 * t.lit * dying); metal.glow(X(i), Y(i), cs * .05, WHITE, .9 * t.lit * dying); }
    });
    for (const l of links) {
      const on = Math.min(share(l.a, l.across), share(l.b, l.across));
      if (on <= 0 || l.shut <= 0) continue;
      plug(metal, l, v, on); metal.glow(x0 + l.x * cs, y0 + l.y * cs, cs * (l.across ? .05 : .17), FIBRES[2], .85 * dying * l.shut * on, cs * (l.across ? .17 : .05));
    }
  }
  /* The port: its two lamps, and the light in its throat. */
  function port({x0, cs, now, still, entry}, dying) {
    const x = x0 - ENDS * cs, y = entry.y, busy = still || hash(Math.floor(now * 11), 3, 98) > .35, linked = still || frac(now * .8) < .6;
    metal.glow(x - .17 * cs, y - .285 * cs, cs * .09, EMBER, busy ? .95 : .2, cs * .06); metal.glow(x + .13 * cs, y - .285 * cs, cs * .09, MINT, linked ? .95 : .3, cs * .06);
    metal.glow(x - .02 * cs, y + .02 * cs, cs * .2, FIBRES[1], (.55 + (still ? 0 : .12 * Math.sin(now * 3))) * dying, cs * .16);
  }
  /* The core: orbits of light round the plates. Asleep they barely move; the line wakes them, and the crack throws them open. */
  function quantum({x0, n, cs, now, still, core, sinceCrack}, dying, surge) {
    const x = x0 + (n + ENDS) * cs, y = core.y, on = core.lit * dying;
    metal.put('coreLit', x, y, {a: on, add: true, col: LAMPS[1]});
    [[.88, 1], [.62, -1.5], [.38, 2.1]].forEach(([scale, pace], k) => metal.put(pace > 0 ? 'orbit:on' : 'orbit:back', x, y, {rot: spin * pace, scale, a: .3 + .7 * on, add: true, col: SKY.map((v, i) => lerp(v, LAMPS[k][i], on))}));
    metal.glow(x, y, cs * .12, SKY, .5 * (still ? 1 : .85 + .15 * Math.sin(now * 2)) * (1 - on)); metal.glow(x, y, cs * (.62 + .5 * surge), LAMPS[1], .55 * on);
    metal.glow(x, y, cs * .22, FIBRES[1], .8 * on); metal.glow(x, y, cs * .1, WHITE, on);
    if (surge > 0) for (let k = 0; k < 5; k++) {
      const u = clamp(clamp(sinceCrack / .9) * 1.5 - k * .11);
      if (u > 0 && u < 1) air.put(k % 2 ? 'orbit:back' : 'orbit:on', x, y, {rot: spin * (k % 2 ? -1 : 1) + k, scale: .9 + u * (n + 2) * 1.5, a: (1 - u) ** 1.5 * .8, add: true, col: LAMPS[k % 3]});
    }
  }
  /* Black ICE: sixteen black cubes over a red light. They shift like a broken picture, more as it arms, and burst over their neighbours. */
  function cubes({tiles, X, Y, cs, still, sinceArmed}, burst) {
    const beat = still ? .5 : .5 + .5 * Math.sin(glitch * 2.3), red = clamp(.5 + .2 * beat + .4 * heat + (still ? 0 : clamp(1 - sinceArmed / .5) * .4) + burst), stir = still ? 0 : heat, far = .05 + .14 * stir;   // with reduced motion only their light says that they arm
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), list = [];
      ice.put('pitRed', x, y, {a: red, add: true}); ice.glow(x, y, cs * (.4 + .12 * heat + .5 * burst), [255, 14, 10], .85 * red); ice.glow(x, y, cs * .22, [255, 110, 70], (.2 + .5 * heat + .5 * burst) * red);
      for (let k = 0; k < 16; k++) {
        const f = glitch * (.6 + .5 * hash(k, i, 31)) + hash(k, i, 32) * 9, run = Math.floor(f), u = sstep(0, .28, f - run);
        const place = r => { const h = hash(k + 16 * i, r, 33), much = sstep(h - .06, h + .06, .3 + .5 * stir); return [(hash(k, r, 34) - .5) * far * much, (hash(k, r, 35) - .5) * far * much, hash(k, r, 36) * (.09 + .16 * stir) * much]; };
        const a = place(run - 1), b = place(run), cx = k % 4 - 1.5, cy = (k >> 2) - 1.5, apart = .176 + .022 * beat + .03 * stir + burst * (.12 + .2 * hash(k, i, 37));
        list.push({x: cx * apart + lerp(a[0], b[0], u), y: cy * apart + lerp(a[1], b[1], u), h: .03 + lerp(a[2], b[2], u) + .05 * (1 - Math.hypot(cx, cy) / 2.2) + .2 * burst * hash(k, i, 38), kind: Math.floor(hash(k, i, 39) * 3)});
      }
      for (const c of list.sort((a, b) => a.h - b.h)) { ice.put('under', x + (c.x + c.h * .3) * cs, y + (c.y + c.h * .45) * cs, {cell: cs * .19, a: .8}); ice.put('cube:' + c.kind, x + c.x * cs, y + (c.y - c.h * .5) * cs, {scale: 1 + c.h * .9}); }
    });
  }
  /* Locked ICE: three frosted cipher rings over the wafer, its line still to be seen through them. Held, they turn until their notches stand
     in one line; then they spring open. */
  function rings({tiles, X, Y, cs, now, still, cells, held, breakers}, dt) {
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i), o = locks[i], since = now - t.brokeAt;
      if (!cells[i].lock && (still || since >= .6)) { o.h = 0; return; }
      o.h = Math.max(h, still ? 0 : o.h - dt * 5);   // let go, they turn back
      if (!still && o.h === 0) o.spun += dt * .16;
      const draw = (open, a, near) => {
        ice.put('frost', x, y, {a: a * (1 - .5 * near)});
        RINGS.forEach((_, k) => {
          const way = k % 2 ? -1 : 1, home = clamp(near * 1.25 - (2 - k) * .12), rot = -QUARTER + way * (frac((o.spun + 1.1 + hash(i, k, 73) * 3) / TAU) * TAU * (1 - sstep(0, 1, home)) + 3 * open), scale = 1 + open * (.75 - .18 * k);
          ice.put('ring:' + k, x, y, {scale, a}); ice.put('marks:' + k, x, y, {rot, scale, a: a * (.42 + .58 * near), add: true, col: ICE.map((v, q) => lerp(hot(ICE, .5)[q], FIBRES[1][q], sstep(.9, 1, home)))});
        });
        if (t.kind) ice.put(`fibres:${t.kind}:${t.rot % 4}`, x, y, {rot: facingOf(t), a: .78 * a * (1 - t.lit) * clamp(1 - 3 * open)});
      };
      if (cells[i].lock) { draw(0, 1, o.h); ice.glow(x, y, cs * .5, ICE, .4 * o.h); } else { const u = since / .6; draw(1 - (1 - u) ** 2, (1 - u) ** 1.5, 1); ice.glow(x, y, cs * .7, ICE, .8 * (1 - u) ** 3); }
      if (h > 0) putHold(ice, x, y, cs, h, holdColour(breakers, ICE, NO_BREAKER));
    });
  }
  /* The wafers in the air, over everything. The three layers rise to three heights, held together by threads of light, and turn one after
     another, the fibres first; then they close again from below. */
  function flights({tiles, X, Y, x0, y0, cs, n}) {
    tiles.forEach((t, i) => {
      if (!t.busy) return;
      const x = X(i), y = Y(i), high = sstep(0, 1, t.lift), dark = 1 - .28 * sstep(.75, 1.9, (x - x0 + y - y0) / (n * cs)), tone = [dark, dark, lerp(1, dark, .9)].map(v => 255 * v);   // the room's light, as `wash` lays it over what rests
      const L = LAYERS.map(({from, to, up, grow, late}) => { const u = sstep(from, to, t.lift), turned = t.part ? eased(clamp((t.part - late) / .7)) : 0; return {y: y - u * up * cs, scale: 1 + u * grow, turned, rot: (t.rot % 4 + turned) * QUARTER}; });
      const lay = (name, l) => {   // the next quarter's light fades in over this one's
        const q = t.rot % 4, how = {rot: l.rot, scale: l.scale, col: tone};
        air.put(`${name}:${q}`, x, l.y, how); if (l.turned > 0) air.put(`${name}:${(q + 1) % 4}`, x, l.y, {...how, a: l.turned});
      };
      const rim = (l, a) => air.put('edge', x, l.y, {rot: l.rot, scale: l.scale, a: a * high, add: true, col: LAMPS[1]});
      const at = (l, k) => { const [a, b] = k % 2 ? [.27, .4] : [.4, .27], w = l.rot + (k >> 1) * QUARTER, c = Math.cos(w) * l.scale * cs, s = Math.sin(w) * l.scale * cs; return [x + a * c - b * s, l.y + a * s + b * c]; };
      const threads = (low, up) => {
        for (let k = 0; k < 8; k++) {
          const [ax, ay] = at(low, k), [bx, by] = at(up, k), long = Math.hypot(bx - ax, by - ay), rot = Math.atan2(by - ay, bx - ax), col = FIBRES[k % 5];
          for (const [wide, a, c] of [[.12, .3, col], [.04, .6, hot(col, .5)]]) air.stretch('line', (ax + bx) / 2, (ay + by) / 2, long, wide * cs, {rot, a: a * high, add: true, col: c});
          air.glow(ax, ay, cs * .07, col, .7 * high);
        }
      };
      air.put('under', x + cs * .03 * high, y + cs * (.03 + .06 * high), {a: .9 * high}); air.glow(x, y, cs * .56, LAMPS[1], .3 * high);
      lay('carrier', L[0]); rim(L[0], .5); threads(L[0], L[1]);
      lay('face:' + look(t), L[1]); air.put('wake:' + look(t), x, L[1].y, {rot: L[1].rot, scale: L[1].scale, a: .85 * high, add: true}); rim(L[1], .45);
      air.put('cast:' + t.kind, x + cs * .04 * high, L[1].y + cs * .06 * high, {rot: L[2].rot, scale: L[1].scale, a: .8 * high}); threads(L[1], L[2]);
      lay('fibres:' + t.kind, L[2]);
      for (const end of OPEN[t.kind]) { const a = end * QUARTER + L[2].rot, far = .47 * cs * L[2].scale; air.glow(x + Math.cos(a) * far, L[2].y + Math.sin(a) * far, cs * .13, FIBRES[2], .85 * high); }   // the open ends glow, so the eye can follow them
    });
  }
  /* Light over the wafers at rest: pressed out at the edge of one that has just closed, and a wave from the core as it cracks. */
  function waves({tiles, cells, X, Y, x0, cs, n, now, still, core, sinceCrack}) {
    if (still) return;
    tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return;
      const x = X(i), y = Y(i), u = (now - landed[i]) / .45, far = Math.hypot(x - x0 - (n + ENDS) * cs, y - core.y) / cs / (n + 1), w = (sinceCrack / .8 - far) / .55;
      if (u < 1) { air.put('edge', x, y, {a: (1 - u) ** 1.4, add: true, col: LAMPS[1]}); air.put('edge', x, y, {a: .6 * (1 - u) ** 2, scale: 1 + .24 * (1 - (1 - u) ** 2), add: true, col: LAMPS[1]}); }
      if (w > 0 && w < 1 && !cells[i].lock) { const a = Math.sin(w * Math.PI); air.put('wake:' + look(t), x, y, {rot: facingOf(t), a, add: true}); air.put('edge', x, y, {a: .8 * a, add: true, col: LAMPS[i % 3]}); }
    });
  }
}

export const network = {turn: LOOK.turn.network, shard: [255, 186, 84], ice: ICE, parts: PARTS, sheets, scene};
