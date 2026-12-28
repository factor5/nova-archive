/* Icebreaker theme "Station" (README 11.8): modules of a space station berthed in an open truss, which undock and spin on jets of gas, a
   glazed corridor whose lamps come on and carry cars of white light to a domed bridge, plates of ice for locked ICE, a small black hole
   for black ICE, and behind it all a station still being built over a planet at sunrise. The pictures are made in parts.js, starbase.js
   and planet.js; this file says which sheets they make (sheets) and what is drawn when (scene). Colours are bytes, lengths of parts are
   cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, frac, hash, lerp, makeMap, paint, sdBox, shade, sstep, wash} from '../kit.js';
import {eased, facing, putHold, putTurned} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {evenly, outsOf} from '../line.js';
import {LOOK} from '../../tuning.js';
import {BEND, FONT, GAS, ICE, LAMP, LINE, PARTS, PLATES, RED, RES, SKY, UNDER, WARM, WHITE, WINDOW, caseOf, env, gaugeOf, signOf} from './parts.js';
import {deepened, skyOf, skyPictures, steady, turnedBy} from './planet.js';
import {GAP, HALF_GAP, HIGH, WIDE, fromGap, seenAt, starbasePictures} from './starbase.js';

const SIGN = 'HIGH ORBIT';                               // the words on the case (README 11.5)
const ORANGE = [255, 126, 60], NO_BREAKER = [235, 240, 245], MINT = [120, 255, 210], EMBER = [255, 130, 80];
const GAUGE = 40, LAMP_CELL = 50;                        // a unit of the gauge, and a cell the icebreakers' stars are drawn for, in pixels
const ENDS = .35;                                        // how far outside the grid the shuttle and the bridge sit
const QUARTER = TAU / 4;
const SHADE = [[0, 'rgba(255,226,190,.1)'], [.4, 'rgba(120,150,255,.02)'], [.65, 'rgba(0,4,30,.08)'], [1, 'rgba(0,4,34,.38)']];   // sunlight over the case; its far corner lies in the planet's shade
const CARS = .8, CAR = .32;                              // from one car of light to the next, and how long it is, in tiles
const OPEN = {I: [-1, 1], L: [-1, 0], T: [-1, 0, 1]};    // the ends of each kind's corridor, in quarter turns from the right
const MOST_BASE = 700;                                   // points a unit of the far station, at most: its picture has to fit a sheet
const LIGHTS = 72;                                       // lamps round the far station's ring

/* ---- sheets: what depends on the screen and the grid; a key names everything its sheet depends on ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D), size = W + 'x' + H, whole = (name, c) => ({name, pic: {c, w: 1, h: c.height / c.width}, u: Infinity});
  const sky = function* (pics) {   // no .c, so packParts leaves it out
    if (!pics.sky || pics.sky.size !== size) pics.sky = {size, at: yield* skyPictures(W, H)};
    return pics.sky.at;
  };
  return [
    {key: ['station tiles', res, D].join(), make: pics => packParts(pics, res, {breaker: LAMP_CELL * D, fluid: Infinity, car: Infinity})},
    {key: ['station case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .25}), env), over = wash(pic, n, n, [-n / 2 - 1, -n / 2 - 1], [n / 2, n / 2], SHADE);
      signOn(pic, n, res);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [0, 0, 8, .85 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'wash', pic: over, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['station gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .2}), env)).c, res);
    }},
    {key: ['station base', size, D].join(), make: function* () {
      const [base, windows] = yield* starbasePictures(Math.min(MOST_BASE, skyOf(W, H).base.u * D));
      return yield* pack([{name: 'base', pic: base, u: Infinity}, {name: 'windows', pic: windows, u: Infinity}]);
    }},
    {key: ['station night', size].join(), make: function* (pics) { return yield* pack([whole('night', (yield* sky(pics)).night)]); }},
    // this grid's step into the violet and the one before, each picture on a sheet of its own, as they are large
    ...['sky', 'ground', 'air'].flatMap(what => ['', 'Before'].map((when, before) => ({key: ['station', what + when, size, step].join(), make: function* (pics) {
      return yield* pack([whole(what + when, deepened[what](yield* sky(pics), Math.max(0, step - before) / (LOOK.depthGrids - 1)))]);
    }}))),
  ];
};
function signOn({c, w, h}, n, res) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `600 .15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,240,214,.92)'; g.shadowColor = '#ffb45a'; g.shadowBlur = .1 * res;
  g.fillText(SIGN.split('').join('\u2009\u200a'), 0, -n / 2 - .265);
}

/* ---- what is drawn when ---- */
const across = side => side < 4 ? side * 4 : side / 4;   // the side opposite this one
const deckName = t => t.kind + (t.look < .42 ? ':cells' : ':quarters');
const smooth = u => sstep(0, 1, u);

function scene(brush) {
  const ground = brush.layer(0), rest = brush.layer(10), lit = brush.layer(20), line = brush.strips(30), cars = brush.strips(31), metal = brush.layer(35), aura = brush.strips(36), ends = brush.layer(37),
    pit = brush.layer(40), far = brush.plates(41), hole = brush.layer(42), near = brush.plates(43), ice = brush.layer(44), air = brush.layer(50), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, weight = 600) => brush.words(80, {size, font: FONT, weight, shadow: 7});
  const words = {clock: text(17), number: text(14), arming: text(15, 700)};
  // How far everything has come whose speed changes: added up from dt, never the time times a speed.
  let flow = .4, spin = .6, whirl = 1, heat = 0;
  let grid = null, woke = [], landed = [], holds = [];   // of this grid: when each module's light arrived, when it last docked, and how far its ice is lifted

  function begin({tiles, now}) { grid = tiles; woke = tiles.map(() => now - 9); landed = tiles.map(() => now - 9); holds = tiles.map(() => 0); }
  const facingOf = t => t.rot % 4 * QUARTER;   // how far a module at rest is turned

  /* A docking collar in two halves: each slides out of its own module, and they meet in the middle. */
  function collar(layer, l, {x0, y0, cs}, on = 1) {
    if (l.shut <= 0) return;
    const u = smooth(l.shut), q = l.across ? 0 : 1, x = x0 + l.x * cs, y = y0 + l.y * cs, d = (1 - u) * .075 * cs, rot = q * QUARTER;
    if (u >= 1) { layer.put('collar:' + q, x, y, {rot, a: on}); return; }
    for (const half of [0, 1]) layer.put(`collar:${q}:${half}`, x + (l.across ? (half ? d : -d) : 0), y + (l.across ? 0 : (half ? d : -d)), {rot, a: Math.min(1, u * 2) * on});
  }

  return {
    /* Behind the grid: the planet turns under its air, the sun stands on its rim, and the station is at work: its windows, its beacons, the
       welders on the open quarter, light running round the ring, ships coming and going. */
    ground({W, H, now, still, deepening, sinceCrack, core}) {
      const S = skyOf(W, H), t = still ? 8 : now, blaze = still ? 0 : clamp(1 - sinceCrack / 2.2), on = Math.max(blaze, .3 * core.lit), turn = still ? steady : turnedBy(t);
      const over = (name, x, y, w, h, o) => ground.stretch(name, x, y, w, h, o), glow = ground.glow;
      ground.begin();
      const c = Math.cos(turn), s = Math.sin(turn), gx = S.ground.x - S.cx, gy = S.ground.y - S.cy, land = [S.cx + gx * c - gy * s, S.cy + gx * s + gy * c, S.ground.w, S.ground.h];
      for (const [name, a] of [['Before', deepening < 1 ? 1 : 0], ['', deepening]]) over('sky' + name, W / 2, H / 2, W, H, {a});
      for (const [name, a] of [['Before', deepening < 1 ? 1 : 0], ['', deepening]]) over('ground' + name, ...land, {a, rot: turn});
      over('night', W / 2, H / 2, W, H);
      for (const [name, a] of [['Before', 1 - deepening], ['', deepening]]) over('air' + name, W / 2, H / 2, W, H, {a, add: true});

      const {x: sx, y: sy} = S.sun, beat = still ? 1 : 1 + .03 * Math.sin(t * .8);
      glow(sx, sy - 1, W * .4 * beat, [255, 150, 90], .4, W * .17); glow(sx, sy - 2, W * .5, [255, 214, 170], .5, 5); glow(sx, sy - 2, 30 * beat, [255, 226, 180], .9); glow(sx, sy - 2, 12, [255, 255, 246]);

      const {x: bx, y: mid, u} = S.base, by = mid + (still ? 0 : 1.6 * Math.sin(t * .23)), w = WIDE * u, h = HIGH * u;
      over('base', bx, by, w, h); over('windows', bx, by, w, h, {a: .8 + .2 * on, add: true}); over('windows', bx, by, w, h, {a: .7 * on, add: true});
      const lamp = (x, y, z, r, col, a) => { const p = seenAt(x, y, z); glow(bx + p[0] * u, by + p[1] * u, r, col, a); }, blink = (every, late) => still ? .7 : Math.exp(-frac((t + late) / every) * every * 5);
      lamp(0, 1.02, 0, 9, [235, 245, 255], blink(1.9, 0)); lamp(0, -.74, 0, 7, SKY, blink(1.9, .9));
      for (const side of [-1, 1]) lamp(1.3 * side, -.6, 0, 6, SKY, blink(2.6, side));
      const lead = still ? 1 : t * .22;
      for (let k = 0; k < LIGHTS; k++) {   // round the ring, and at the crack over the open quarter too
        const a = k / LIGHTS * TAU, p = seenAt(1.075 * Math.cos(a), .085, 1.075 * Math.sin(a)), f = frac((a - lead) / TAU * 3);
        if (p[2] < -.1) continue;
        const built = fromGap(a) >= HALF_GAP;
        if (built) glow(bx + p[0] * u, by + p[1] * u, 2.4 + 2 * on, SKY, (.12 + .7 * f ** 5) * (1 - blaze));
        glow(bx + p[0] * u, by + p[1] * u, 2.4 + 2 * on, LINE[1], (.92 + .7 * f ** 5) * blaze);
      }
      if (blaze > 0) glow(bx, by, w * .6, LAMP, .28 * blaze ** 2, h * .55);
      if (!still) {
        for (let k = 0; k < 3; k++) {
          const a = GAP + (k - 1) * .36, flicker = Math.floor(t * 17);
          if (hash(Math.floor(t * .7 + k * .37), k, 111) < .5 && hash(flicker, k, 112) < .6) { lamp(Math.cos(a), .06, Math.sin(a), 10, [190, 220, 255], .8); lamp(Math.cos(a), .06, Math.sin(a), 3.2, WHITE, 1); }
        }
        for (let k = 0; k < 4; k++) ship(k, t, W, H, bx, by);
      }
      ground.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest(v) {
      const {X, Y, cs, n, x0, y0, tiles, links, entry, core} = v, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.begin();
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('berth', X(i), Y(i)));
      tiles.forEach((t, i) => {
        if (t.busy) return;
        if (!t.kind) { rest.put('well', X(i), Y(i)); return; }
        putTurned(rest, 'deck:' + deckName(t), t, X(i), Y(i)); putTurned(rest, 'tube:' + t.kind, t, X(i), Y(i));
      });
      for (const l of links) collar(rest, l, v);
      rest.put('shuttle', x0 - ENDS * cs, entry.y); rest.put('bridge', x0 + (n + ENDS) * cs, core.y);
      rest.put('wash', cx, cy);
      rest.end();
    },

    /* Everything that lights up or moves over it, every frame. */
    live(v, dt) {
      if (v.tiles !== grid) begin(v);
      const {tiles, now, still, sinceStrike, sinceCrack, armed, core} = v;
      const dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.1) * (hash(Math.floor(now * 22), 1, 1) > .4 ? 1 : .25);   // the light flickers out once black ICE strikes
      const surge = still ? 0 : clamp(1 - sinceCrack / 1.3), burst = sinceStrike === null ? 0 : still ? .6 : Math.sin(clamp(sinceStrike / 1.1) * Math.PI) ** .7, power = armed < 1 ? armed : 0;
      heat = still ? power : heat + (power - heat) * (1 - Math.exp(-dt * 7));
      if (!still) { flow += sinceStrike === null ? dt * (1.5 + 5 * surge) : 0; spin += dt * (.35 + 1.3 * core.lit * dying + 4 * surge); whirl += dt * (.8 + 4 * heat + 6 * burst); }
      tiles.forEach((t, i) => { if (t.lit < .05) woke[i] = now; if (t.busy) landed[i] = now; });
      const layers = [lit, line, cars, metal, aura, ends, pit, far, hole, near, ice, air];
      for (const l of layers) l.begin();
      truss(v); modules(v, dying, surge); corridor(v, dying, surge); shuttle(v, dying); bridge(v, dying, surge);
      holes(v, burst); plates(v, dt); flights(v); waves(v);
      for (const l of layers) l.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the clock as air left in a tank, the seconds, the grid's number and the icebreakers held. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      const w = W - 22 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, row = 32 + .2 * GAUGE + 1, long = Math.max(3, w * clock.share);
      const c = clock.low ? ORANGE : SKY, beat = clock.low && !still ? .65 + .35 * Math.sin(now * 9) : 1;
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      hud.stretch('fluid', x + long / 2, y, long, 9, {a: beat, add: true, col: c});
      hud.glow(x + long / 2, y, long * .62, c, .24 * beat, 10); hud.glow(x + long - 2, y, 12, c, .9 * beat, 8); hud.glow(x + long - 2, y, 4, WHITE, beat);
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ff7e3c' : '#eef6ff', clock.low ? '#7a2c08' : '#3f8cff');
      words.number.say(number, cx, row, '#e6dcc8', '#5c3a0a');
      for (let i = 0; i < breakers.most; i++) hud.put('breaker', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP_CELL, a: i < breakers.held ? 1 : .16});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff6654'); else words.arming.hide();
    },

    /* The moments that throw sparks; nothing falls out here. */
    moment(e, {X, Y, cs, n, x0, y0, tiles, light, core}) {
      const c = e.cell, spray = (x, y, count, o) => brush.sparks.spray(x, y, count, {fall: 0, ...o});
      const moments = {
        landed() { for (let k = 0; k < 4; k++) { const a = (k + .5) * QUARTER; spray(X(c) + Math.cos(a) * cs * .5, Y(c) + Math.sin(a) * cs * .5, 3, {speed: 80, col: GAS, life: .3, size: .6, dir: a, fan: 1.6}); } },
        joined() {
          const {a, b, x, y} = e.link, on = light.has(b) && (a < 0 || light.has(a));
          for (const side of [0, Math.PI]) spray(x0 + x * cs, y0 + y * cs, on ? 6 : 2, {speed: 120, col: on ? LINE[1] : GAS, life: .3, size: .7, dir: side + (e.link.across ? QUARTER : 0), fan: .7});
        },
        crept() { spray(X(c), Y(c), 14, {speed: 110, col: ICE}); },
        broke() { spray(X(c), Y(c), 40, {speed: 220, col: ICE, life: .7}); },
        cracked() {
          LINE.forEach((col, k) => spray(x0 + (n + ENDS) * cs, core.y, 18, {speed: 190 + 60 * k, col, life: 1}));
          for (const i of light.keys()) spray(X(i), Y(i), 3, {speed: 90, col: LINE[i % 3], life: .6});
        },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 250, col: [255, 80, 44], life: .8, size: 1.1}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* A ship on its way to the station: it slows down as it comes in, now from one side, now from the other. */
  function ship(k, t, W, H, bx, by) {
    const f = t / (26 + 9 * k) + hash(k, 1, 113), run = Math.floor(f), u = f - run, left = (1 - u) ** 1.6, side = hash(k, run, 114) < .5 ? -1 : 1, slope = hash(k, run, 115) - .6;
    const x = bx + side * W * .8 * left, y = by + slope * H * .2 * left + 8 * (k - 1.5), a = sstep(0, .06, u) * sstep(1, .93, u);
    for (let j = 0; j < 6; j++) ground.glow(x + side * j * 2.6 * (.3 + left), y + slope * j * .6, 2.6 - j * .3, GAS, .4 * a * (1 - j / 6));
    ground.glow(x, y, 1.9, WHITE, a); ground.glow(x, y, 7, SKY, .8 * a * Math.exp(-frac((t * 1.1 + k * .4)) * 9));
  }
  /* The case lives: windows in its decks go on and off, and a slow wave runs through the lamps in the truss's nodes. */
  function truss({x0, y0, cs, n, now, still}) {
    const many = Math.round(n / WINDOW), from = (Math.floor(-n / 2 / WINDOW) + .5) * WINDOW;
    for (let k = 0; k <= many; k++) for (const top of [1, 0]) {
      const x = from + k * WINDOW, h = hash(k, top, 95);
      if (Math.abs(x) > n / 2 - .08 || (top && Math.abs(x) < signOf(n) + .07)) continue;
      if (still ? h > .45 : hash(k, Math.floor(now * .13 + h * 9), 96 + top) > .45) lit.glow(x0 + (x + n / 2) * cs, top ? y0 - .27 * cs : y0 + (n + .27) * cs, cs * .055, WARM, .34 + .3 * h, cs * .065);
    }
    for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) lit.glow(x0 + c * cs, y0 + r * cs, cs * .06, SKY, .3 + .6 * (still ? .5 : Math.max(0, Math.sin(now * 1.3 - (r + c) * .55)) ** 6));
  }
  /* The modules at rest: lit by their corridor, their windows awake as the light arrives and as they dock. Else a few people are up, and the
     sun slides over the solar cells. */
  function modules({tiles, X, Y, now, still}, dying, surge) {
    tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return;
      const x = X(i), y = Y(i), rot = facingOf(t), deck = deckName(t), a = t.lit * dying, since = (now - landed[i]) / .6;
      const flash = still ? 0 : Math.exp(-(now - woke[i]) * 3.5), idle = t.look >= .42 ? .18 + .16 * hash(i, 4, 97) : still ? .1 : .3 * Math.max(0, Math.sin(now * .5 + x * .012 + y * .02)) ** 8;
      const wake = a => lit.put('wake:' + deck, x, y, {rot, a, add: true});
      lit.put('lamp:' + deck, x, y, {rot, a: a * (.4 + .3 * flash + .15 * surge), add: true, col: LAMP}); lit.put('spill:' + t.kind, x, y, {rot, a: a * (.34 + .14 * surge), add: true, col: LAMP});
      wake(lerp(idle * dying, clamp(.4 + .6 * flash + .3 * surge) * dying, t.lit));
      if (!still && since < 1) wake((1 - since) ** 1.4);
    });
  }
  /* The light under the glass: warm at its edge, white at its heart, with cars of white light running to the bridge; over it the ribs, and
     the hull itself glows, so the corridor is the brightest thing on the board. Then the collars it runs through. */
  function corridor(v, dying, surge) {
    const {light, tiles, links, X, Y, x0, y0, cs, n, entry, core} = v, all = [], bright = [], steps = new Map();
    if (light.size && dying > 0) {
      all.push([[x0 - .05 * cs, entry.y], [x0, entry.y]]);
      if (core.lit > 0) all.push([[x0 + n * cs, core.y], [x0 + (n + .05) * cs, core.y]]);
    }
    for (const [i, o] of light) {
      const outs = outsOf(o), step = o.parent >= 0 ? steps.get(o.parent) + 1 : 0, legs = outs.length === 1 ? [[o.from, outs[0], 0, 1]] : [[o.from, across(o.from), 0, .5], ...outs.map(b => [across(b), b, .5, 1])];
      steps.set(i, step);
      for (const [a, b, start, stop] of legs) {
        const end = Math.min(stop, o.p), at = u => { const [x, y] = evenly(a, b, BEND, u); return [X(i) + x * cs, Y(i) + y * cs]; };
        const way = (from, to, share = () => .5) => { const many = across(a) === b ? 1 : Math.max(1, Math.ceil((to - from) * 14)); return Array.from({length: many + 1}, (_, k) => { const u = lerp(from, to, k / many); return [...at(u), share(u)]; }); };
        if (end - start < .002) continue;
        all.push(way(start, end));
        for (let z = -frac((step - flow) / CARS) * CARS; z < end; z += CARS) {   // z: where a car begins, in tiles from this tile's edge
          const from = Math.max(start, z), to = Math.min(end, z + CAR);
          if (to - from > .002) bright.push(way(from, to, u => clamp((u - z) / CAR, .01, .99)));
        }
        if (o.p < 1 && o.p > start && o.p <= stop) { const [x, y] = at(o.p); ends.glow(x, y, cs * .45, LINE[0], .8 * dying); ends.glow(x, y, cs * .17, WHITE, dying); }
      }
    }
    line.draw(all, .1 * cs, UNDER, dying, false);
    for (const [w, c, a] of [[.085, 0, .9], [.06, 0, .8], [.045, 1, .6], [.024, 1, .8]]) line.draw(all, w * cs, LINE[c], a * dying, false);
    cars.draw(bright, .1 * cs, LINE[2], .6 * dying, true, 'car'); cars.draw(bright, .065 * cs, WHITE, dying, true, 'car');
    tiles.forEach((t, i) => {
      if (!t.lit || !t.kind || t.busy) return;
      metal.put(`ribs:${t.kind}:${t.rot % 4}`, X(i), Y(i), {rot: facingOf(t), a: Math.min(1, t.lit * 3)});
      if (t.kind === 'T') { metal.glow(X(i), Y(i), cs * .2, LINE[0], .8 * t.lit * dying); metal.glow(X(i), Y(i), cs * .1, LINE[2], .8 * t.lit * dying); }
    });
    for (const [runs, w, c, a] of [[all, .35 * (1 + .4 * surge), 0, .06 * (1 + surge)], [all, .2, 0, .08], [all, .155, 0, .24], [all, .1, 0, .1]]) aura.draw(runs, w * cs, LINE[c], a * dying * (1 + .4 * surge));
    aura.draw(bright, .2 * cs, LINE[1], .3 * dying * (1 + .4 * surge), true, 'car');
    const share = i => i === -1 ? 1 : i === -2 ? core.lit : tiles[i].lit;
    for (const l of links) {
      const on = light.size ? Math.min(share(l.a), share(l.b)) : 0, x = x0 + l.x * cs, y = y0 + l.y * cs, a = .8 * dying * l.shut * on;
      if (on <= 0 || l.shut <= 0) continue;
      collar(ends, l, v, on);
      for (const s of [-.1, .1]) ends.glow(x + (l.across ? 0 : s * cs), y + (l.across ? s * cs : 0), cs * .06, LINE[1], a);
      ends.glow(x, y, cs * (l.across ? .05 : .13), LINE[1], a, cs * (l.across ? .13 : .05));
    }
  }
  /* The shuttle: its engines idle, its cockpit is lit, a strobe on each wing. */
  function shuttle({x0, cs, now, still, entry}, dying) {
    const x = x0 - ENDS * cs, y = entry.y, idle = still ? 1 : .8 + .2 * Math.sin(now * 13) * Math.sin(now * 5);
    for (const s of [-1, 1]) {
      ends.glow(x - .33 * cs, y + .1 * s * cs, cs * .09 * idle, SKY, .85 * dying, cs * .05); ends.glow(x + .125 * cs, y + .035 * s * cs, cs * .05, WARM, .8);
      ends.glow(x - .2 * cs, y + .33 * s * cs, cs * .08, s < 0 ? SKY : MINT, still ? .7 : Math.exp(-frac((now + (s < 0 ? 0 : .6)) / 1.5) * 9));
    }
    ends.glow(x + .285 * cs, y, cs * .07, LINE[1], .8 * dying, cs * .15);
  }
  /* The bridge: three rings of windows under a dome. The line lights them one by one, and a lighthouse beam goes round; as the core cracks it
     sweeps over everything. */
  function bridge({x0, y0, n, cs, now, still, core, sinceCrack}, dying, surge) {
    const x = x0 + (n + ENDS) * cs, y = core.y, on = core.lit * dying, wide = Math.sin(surge * Math.PI / 2) * sstep(0, .2, sinceCrack);
    ends.put('bridgeLit', x, y, {a: .9 * on, add: true, col: LAMP});
    for (let k = 0; k < 3; k++) {
      const u = clamp(on * 3 - k);
      ends.put('ring:' + k, x, y, {a: (.3 + (still ? 0 : .12 * Math.sin(now * 1.1 + k * 2))) * (1 - u), add: true, col: SKY}); ends.put('ring:' + k, x, y, {a: u, add: true, col: LINE[1]});
    }
    for (const side of [0, Math.PI]) for (const [col, a] of [[SKY, .35 * (1 - on)], [LAMP, .75 * on]]) (surge > 0 ? air : ends).put('beam', x, y, {rot: spin + side, scale: lerp(.36, .75, on) + (n + 1) * 1.1 * wide, a, add: true, col});
    ends.glow(x, y, cs * (.6 + .6 * surge), LINE[0], .5 * on); ends.glow(x, y, cs * .11, SKY, .6 * (1 - on)); ends.glow(x, y, cs * .11, LINE[2], on);
    if (surge <= 0) return;
    const u = clamp(sinceCrack / 1.1), box = {x: x0 - .69 * cs, y: y0 - .5 * cs, w: (n + 1.38) * cs, h: (n + 1) * cs};   // a ring of light out from it, over the case
    for (const [more, a] of [[1.2, .3], [1.05, .22]]) air.ring(x, y, u * (n + 2) * cs * more, LINE[1], a * (1 - u) ** 1.4, box);
  }
  /* Black ICE: a small black hole in a wrung-out berth. Its disc of red-hot matter turns, faster as it arms, when it draws in what is near;
     when it strikes it swells over its neighbours. */
  function holes({tiles, X, Y, cs, now, still, sinceArmed}, burst) {
    const hot = clamp(.72 + .28 * heat + (still ? 0 : .3 * clamp(1 - sinceArmed / .5)) + burst), scale = 1.02 + .1 * heat + 1.15 * burst, flat = .36 + .1 * heat;
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), tilt = -.42 + (still ? 0 : .1 * Math.sin(now * .6 + i));
      pit.put('under', x, y, {cell: cs * .66, a: .75}); pit.put('wellRed', x, y, {a: .7 * hot, add: true}); pit.glow(x, y, cs * .5 * scale, RED, .3 * hot);
      pit.put('under', x, y, {scale: 1.2 * scale, a: .8 * burst});
      for (const [layer, side] of [[far, false], [near, true]]) {
        layer.put('disc', x, y, side, {spin: whirl + i, tilt, flat, scale, a: hot});
        layer.put('disc', x, y, side, {spin: whirl * 1.7 + i + 2, tilt, flat, scale: scale * .86, a: .8 * hot, add: true});
      }
      hole.put('hole', x, y, {scale}); hole.put('lens', x, y, {rot: tilt, scale, a: hot, add: true});
      if (!still) for (let k = 0; k < 14; k++) {
        const f = whirl * .22 + hash(k, i, 131), run = Math.floor(f), u = 1 - f + run, a = hash(k, run, 132) * TAU + (1 - u) * 5, r = (.16 + .62 * u * (1 + burst)) * cs;
        ice.glow(x + Math.cos(a) * r, y + Math.sin(a) * r, cs * .045, EMBER, Math.sin(u * Math.PI) * Math.max(heat, burst));
      }
    });
  }
  /* Locked ICE: seven plates of ice over a module, its corridor still to be seen through them. Held, they lift off and shake one after
     another; then they drift apart. */
  function plates({tiles, X, Y, cs, now, still, cells, held, breakers}, dt) {
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i), since = (now - t.brokeAt) / .8;
      if (!cells[i].lock && (still || since >= 1)) { holds[i] = 0; return; }
      holds[i] = Math.max(h, still ? 0 : holds[i] - dt * 5);   // let go, they sink back
      const draw = (open, all, lifted, form) => PLATES.forEach(([px, py], k) => {
        const u = smooth(lifted * 2.6 - k * .24), f = clamp(form * 2 - k / 6), out = 1 + .1 * u + open * (1.3 + hash(i, k, 73)) + (1 - f) * .5, a = all * f, scale = 1 + .1 * u + .3 * open;
        const rot = (hash(i, k, 74) - .5) * (open * 5 + (1 - f) * 2) + (still ? 0 : .16 * u * Math.sin(now * 26 + k * 2)), px2 = x + px * out * cs, py2 = y + (py * out - .05 * u) * cs, glint = still ? 0 : Math.max(0, Math.sin(now * .8 - (px + py) * 2.4 + i)) ** 20;
        ice.put('under', px2 + .02 * cs, py2 + .06 * cs, {cell: cs * .32, a: .5 * u * a});
        ice.put('plate:' + (k + i) % 3, px2, py2, {rot, scale, a}); ice.put('rim', px2, py2, {rot, scale, a: a * clamp(.16 + .5 * glint + .8 * u), add: true, col: ICE});
      });
      if (cells[i].lock) {
        const form = still ? 1 : clamp((now - t.lockAt) / .5);
        draw(0, 1, holds[i], form);
        if (t.kind) ice.put(`tube:${t.kind}:${t.rot % 4}`, x, y, {rot: facingOf(t), a: .3 * form * (1 - t.lit)});
        ice.glow(x, y, cs * .5, ICE, .4 * holds[i]);
      } else { draw(1 - (1 - since) ** 2, (1 - since) ** 1.3, 1, 1); ice.glow(x, y, cs * .7, ICE, .8 * (1 - since) ** 4); }
      if (h > 0) putHold(ice, x, y, cs, h, breakers.held ? ICE : NO_BREAKER);
    });
  }
  /* The modules in flight, over everything: air escapes from the collars, the module floats up off its berth, is thrown round by the jets in
     its corners, caught by them again, and drawn in. */
  function flights({tiles, X, Y, x0, y0, cs, n, now}) {
    tiles.forEach((t, i) => {
      if (!t.busy) return;
      const x = X(i), y = Y(i), h = smooth(t.lift), rot = facing(t), high = y - .15 * h * cs, scale = 1 + .13 * h, deckY = y - .1275 * h * cs, name = deckName(t);
      const dark = 1 - .28 * sstep(.75, 1.9, (x - x0 + y - y0) / (n * cs)), tone = [dark, dark, lerp(1, dark, .8)].map(v => 255 * v);   // the light over the case, as `wash` lays it over what rests
      const push = t.part <= 0 ? 0 : t.part < .5 ? sstep(0, .08, t.part) * sstep(.5, .3, t.part) : -sstep(.5, .62, t.part) * sstep(1, .86, t.part);   // one way, then the other
      air.glow(x, y, cs * .3, LAMP, .55 * t.lift);
      for (let k = 0; k < 4; k++) {
        const c = Math.cos(k * QUARTER), s = Math.sin(k * QUARTER), r = (.46 + .2 * t.lift) * cs;
        for (let j = 0; j < 3; j++) air.glow(x + c * (.2 + .1 * j) * cs, y + s * (.2 + .1 * j) * cs, cs * .05, LINE[1], t.lift * (.25 + .75 * frac(now * 3.2 + j / 3)));   // the berth's lamps lead inwards
        if (t.owed > 0 && t.lift < 1) air.put('puff', x + c * r, y + s * r, {cell: cs * .5, rot: k * QUARTER + i, scale: .5 + .8 * t.lift, a: .75 * Math.sin(t.lift * Math.PI), add: true});
      }
      air.put('under', x + cs * .05 * t.lift, y + cs * .1 * t.lift, {a: .85 * t.lift, scale: 1 + .04 * t.lift});
      jets(true);
      const turned = t.part ? eased(t.part) : 0, q = t.rot % 4, base = {scale: 1 + .05 * h, col: tone};   // the next quarter's light fades in over this one's
      air.put('chassis', x, y - .045 * h * cs, {...base, rot: turned * QUARTER, a: Math.min(1, h * 8)}); if (turned > 0) air.put('chassis', x, y - .045 * h * cs, {...base, rot: (turned - 1) * QUARTER, a: turned});
      for (const [part, at, size] of [['deck:' + name, deckY, scale - .02 * h], ['tube:' + t.kind, high, scale]]) { air.put(`${part}:${q}`, x, at, {rot, scale: size, col: tone}); if (turned > 0) air.put(`${part}:${(q + 1) % 4}`, x, at, {rot, scale: size, col: tone, a: turned}); }
      jets(false);
      air.put('wake:' + name, x, deckY, {rot, scale, a: .75 * t.lift, add: true}); air.put('edge', x, deckY, {rot, scale, a: .28 * t.lift, add: true, col: GAS});
      for (const end of OPEN[t.kind]) {   // the open ends stay lit, so the eye can follow them
        const a = end * QUARTER + rot, c = Math.cos(a), s = Math.sin(a), r = .46 * cs * scale;
        for (const k of [-.1, 0, .1]) air.glow(x + c * r - s * k * cs, high + s * r + c * k * cs, cs * (k ? .06 : .13), LINE[1], (k ? .9 : .6) * t.lift);
      }

      /* The jets sit in the four scooped corners: the gas behind the module, then its glow over it. */
      function jets(behind) {
        if (push) for (let k = 0; k < 4; k++) {
          const a = rot + (k + .5) * QUARTER, dir = a - Math.sign(push) * QUARTER * .66, px = x + Math.cos(a) * .47 * scale * cs, py = high + Math.sin(a) * .47 * scale * cs, fire = Math.abs(push) * (.8 + .2 * hash(Math.floor(now * 40), k, 121));
          air.put('jet', px + Math.cos(dir) * .4625 * cs, py + Math.sin(dir) * .4625 * cs, {rot: dir, a: behind ? fire : .5 * fire, scale: 1.17 + .08 * fire, add: true});
          if (!behind) { air.glow(px, py, cs * .14, GAS, .9 * fire); air.glow(px, py, cs * .05, WHITE, fire); }
        }
      }
    });
  }
  /* Over the modules at rest: gas pressed out from under one that has just docked while its seal lights up all round, and a wave from the
     bridge as the core cracks, in which every module wakes. */
  function waves({tiles, cells, X, Y, x0, cs, n, now, still, core, sinceCrack}) {
    if (still) return;
    tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return;
      const x = X(i), y = Y(i), u = (now - landed[i]) / .5, away = Math.hypot(x - x0 - (n + ENDS) * cs, y - core.y) / cs / (n + 1), w = (sinceCrack / .8 - away) / .55;
      if (u < 1) {
        air.put('edge', x, y, {a: (1 - u) ** 1.4, add: true, col: LAMP});
        for (let k = 0; k < 4; k++) { const a = (k + .5) * QUARTER, r = (.5 + .3 * (1 - (1 - u) ** 2)) * cs; air.put('puff', x + Math.cos(a) * r, y + Math.sin(a) * r, {cell: cs * .62, rot: a + i, scale: .5 + u, a: .5 * (1 - u) ** 1.5, add: true}); }
      }
      if (w > 0 && w < 1 && !cells[i].lock) { const a = Math.sin(w * Math.PI); air.put('wake:' + deckName(t), x, y, {rot: facingOf(t), a, add: true}); air.put('edge', x, y, {a: .55 * a, add: true, col: LAMP}); }
    });
  }
}

export const station = {strip: ['#1d3a78', '#9fb2cf', '#c08a48', '#ffe9c4'], turn: LOOK.turn.station, parts: PARTS, sheets, scene};
