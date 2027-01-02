/* Icebreaker theme "Synapse" (README 11.2): dark blue cells with a neuron on each, whose arms draw in, flow to their new sides and reach
   out again when its tile turns, orange impulses that run from an eye to a brain, sheaths of frozen gel, dead cells with red claws, a
   network out of focus behind. The pictures are made in parts.js and net.js, the neuron's shape is in neuron.js; this file says which
   sheets they make (sheets) and what is drawn when (scene). Colours are bytes, lengths of parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, frac, hash, lerp, makeMap, paint, sdBox, shade, sstep, wash} from '../kit.js';
import {eased, holdColour, lampOf, putHold} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {SIDE, outsOf} from '../line.js';
import {LOOK} from '../../tuning.js';
import {BASE, BLUE, CLAWS, DRAWN, FLOWN, FONT, LIVE, PALE, PARTS, RED, RES, SHARDS, caseOf, env, gaugeOf} from './parts.js';
import {passage, reach} from './neuron.js';
import {OVER, backdrop, coloured, fogOf, netPictures, networkOf} from './net.js';

const SIGN = [...'DEEP SIGNAL'].join('\u2009\u200a');
const FROST = [190, 224, 255], HOLD = [160, 210, 255], WHITE = [236, 240, 255];
const GAUGE = 40;                // a unit of the gauge, in pixels
const LAMP = 38;                 // a cell the icebreakers' lamps are drawn for, in pixels
const ENDS = .35;                // how far outside the grid the eye and the brain sit
const QUARTER = TAU / 4;
const SHADE = [[0, 'rgba(70,140,255,.07)'], [.45, 'rgba(60,80,170,0)'], [1, 'rgba(6,2,34,.3)']];   // the light over the case: blue above, dark below
const APART = 3.4;               // tiles between two impulses

/* ---- sheets: what depends on the screen and the grid ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D), some = (pics, wanted) => Object.fromEntries(Object.entries(pics).filter(([name]) => name.startsWith('morph:') === wanted));
  return [
    {key: ['synapse tiles', res].join(), make: pics => packParts(some(pics, false), res, {pick: LAMP * D, ball: Infinity, ballWeb: Infinity, fluid: Infinity})},
    {key: ['synapse turns', res].join(), make: pics => packParts(some(pics, true), res)},
    {key: ['synapse case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .5}), env), over = wash(pic, n, n, [-n / 2, -n / 2 - 1], [n * .2, n / 2 + 1], SHADE);
      signOn(pic, n, res);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [0, 2, 12, .9 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'wash', pic: over, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['synapse gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .4}), env)).c, res);
    }},
    {key: ['synapse net', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H, list = [];
      if (!pics.net || pics.net.size !== size) pics.net = {size, ...yield* netPictures(W, H)};
      for (const [name, at] of [['', step], ['Before', step - 1]]) {
        const deep = Math.max(0, at) / (LOOK.depthGrids - 1);
        for (const [depth, c] of [['back', backdrop(pics.net.far, deep)], ['mid', coloured(pics.net.mid, deep, 30)], ['near', coloured(pics.net.near, deep, 10)]]) list.push({name: depth + name, pic: {c, w: 1, h: c.height / c.width}, u: Infinity});
        yield;
      }
      return yield* pack(list);
    }},
  ];
};
/* The words on the case, in pale blue light. */
function signOn({c, w, h}, n, res) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `500 .15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(190,216,255,.9)'; g.shadowColor = '#4a8cff'; g.shadowBlur = .12 * res;
  g.fillText(SIGN, 0, -n / 2 - .275);
}

/* ---- what is drawn when ---- */
function scene(brush) {
  // a cell being turned stays in its place and under the light over the case (over), so its tone does not change as it leaves and lands
  const ground = brush.layer(0), rest = brush.layer(10), flowing = brush.layer(12), over = brush.layer(14), lit = brush.layer(20), ice = brush.layer(40), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, weight = 500) => brush.words(80, {size, font: FONT, weight, shadow: 7});
  const words = {clock: text(17), number: text(14), arming: text(15, 700)};
  const cellOf = t => t.look < .5 ? 'web' : 'yarn';
  let grid = null, settled = [];    // when each neuron last took hold: see begin()
  let gaze = [.035, 0];             // where the eye looks
  let run = 0, stir = 0, throb = 0; // how far the impulses have run, and the dead cells' claws and glow: added up, as their speed changes

  /* A neuron lying still, with its shadow. */
  function nerve(layer, t, x, y, cs, scale = 1) {
    const q = t.rot % 4, o = {rot: q * QUARTER, scale};
    layer.put(`nerve:${t.kind}:shadow`, x + cs * .022, y + cs * .04, o); layer.put(`nerve:${t.kind}:${q}`, x, y, o);
  }
  /* A synapse where two neurons meet; light: only its light, this strong. */
  function joint(layer, l, {x0, y0, cs}, light = 0) {
    if (l.shut <= 0) return;
    const u = sstep(0, 1, l.shut), q = l.across ? 0 : 1, x = x0 + l.x * cs, y = y0 + l.y * cs, o = {rot: q * QUARTER, scale: lerp(.4, 1, u) + .2 * Math.sin(u * Math.PI)};
    if (!light) { layer.put('joint:' + q, x, y, {...o, a: u}); return; }
    layer.put('jointLit', x, y, {...o, a: u * light}); layer.glow(x, y, cs * .24, LIVE, .42 * light * l.shut);
  }
  function begin({tiles, now}) { grid = tiles; settled = tiles.map(() => now - 9); }

  return {
    /* Behind the grid: three depths of the network that drift apart, one small step more violet every grid. */
    ground({W, H, now, still, depth, deepening, sinceCrack}) {
      const t = still ? 4 : now, blaze = still ? 0 : clamp(1 - sinceCrack / 2.6), S = Math.min(W, H * .62), fog = fogOf(depth), {focus: [fx, fy, size], far, mid} = networkOf(W, H);
      const drift = k => [W * .05 * k * Math.sin(t * .09 + k), H * .03 * k * Math.sin(t * .13 + 2 * k)];
      const depthOf = (name, [dx, dy]) => {   // the step before goes only once this one has come, so the depth never thins out between them
        const at = [W / 2 + dx, H / 2 + dy, W * OVER.w, H * OVER.h];
        if (deepening < 1) ground.stretch(name + 'Before', ...at, {a: Math.min(1, 2 - 2 * deepening)});
        ground.stretch(name, ...at, {a: Math.min(1, 2 * deepening)});
      };
      const back = drift(.35), middle = drift(.6), x = fx + middle[0], y = fy + middle[1], swell = Math.sin(t * .8), R = size * (1 + .012 * swell), rot = .05 * Math.sin(t * .17);
      ground.begin();
      depthOf('back', back);
      ground.glow(fx, fy, S * .75, fog, .45 + .05 * Math.sin(t * .6), S * .55);
      farImpulses(far.paths, back, t, 9, 5 * S / 380, [150, 200, 255], .5, blaze, sinceCrack);
      for (const [px, py, a, pace] of [[.2, .3, .18, .06], [.8, .7, .16, .05]]) ground.glow(W * (px + .12 * Math.sin(t * pace + px * 9)), H * py, W * .6, fog, a, S * .24);
      depthOf('mid', middle);
      farImpulses(mid.paths, middle, t, 12, 8 * S / 380, LIVE, .95, blaze, sinceCrack);
      ground.glow(x, y, R * .95, LIVE, .13 + .03 * swell + .4 * blaze);
      ground.stretch('ball', x, y, R, R, {rot}); ground.stretch('ballWeb', x, y, R, R, {rot, add: true, a: .2 + .07 * swell + .8 * blaze});
      depthOf('near', drift(1));
      ground.glow(W / 2, H * .4, W * 1.1, LIVE, .16 * blaze ** 2, H * .5);
      ground.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest(v) {
      const {X, Y, cs, n, x0, y0, tiles, links} = v, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.begin(); over.begin();
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('gel', X(i), Y(i), {scale: 1.03}));
      tiles.forEach((t, i) => {
        rest.put('under', X(i), Y(i) + cs * .015, {a: .6});
        if (!t.kind) rest.put('pit', X(i), Y(i)); else if (!t.busy) rest.put('cell:' + cellOf(t), X(i), Y(i));
      });
      tiles.forEach((t, i) => { if (t.kind && !t.busy) nerve(rest, t, X(i), Y(i), cs); });
      over.put('wash', cx, cy);
      for (const l of links) joint(over, l, v);
      rest.end(); over.end();
    },

    /* Everything that lights up or moves over it. */
    live(v, dt) {
      if (v.tiles !== grid) begin(v);
      const {still, sinceStrike, sinceCrack, armed} = v, dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.3) ** 1.5, surge = still ? 0 : clamp(1 - sinceCrack / 1.5);
      run += dt * (6.2 + 4.8 * surge); stir += dt * (armed < 1 ? 9 : 1.3); throb += dt * (armed < 1 ? 14 : 2.1);
      const heat = v.tiles.map((t, i) => t.kind && !t.busy ? Math.max(t.lit * dying, waveOf(i, v)) : 0), settle = v.tiles.map((t, i) => settleOf(t, i, v));
      for (const l of [flowing, lit, ice]) l.begin();
      v.tiles.forEach((t, i) => { if (settle[i] > .01) nerve(flowing, t, v.X(i), v.Y(i), v.cs, 1 + .07 * settle[i]); });
      turning(v); fires(v, heat, settle, dying, surge); impulses(v, dying); eye(v, dt, dying); v.cores.forEach((core, i) => brain(core, i, v, dying, surge)); holds(v);
      deadCells(v); frozen(v);
      for (const l of [flowing, lit, ice]) l.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the poison as blue light with impulses in it, the seconds, the grid's number and the icebreakers held. Low, it turns
       white: orange is the line's and red is black ICE's. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      const w = W - 22 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, long = Math.max(8, w * clock.share), col = clock.low ? WHITE : [70, 150, 255], beat = clock.low && !still ? .6 + .4 * Math.sin(now * 9) : 1;
      hud.stretch('fluid', x + long / 2, y, long, 9, {a: beat, add: true, col});
      if (!still) for (let k = 0; k < 3; k++) { const u = frac(now * .22 + k / 3); hud.glow(x + u * (long - 4), y, 7, [190, 222, 255], .8 * beat * Math.sin(u * Math.PI)); }
      hud.glow(x + long - 3, y, 8, [205, 228, 255], .9 * beat);
      const row = 32 + .2 * GAUGE + 1;
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffffff' : '#cfe3ff', '#2a66c8');
      words.number.say(number, cx, row, '#bcd2f6');
      for (let i = 0; i < breakers.most; i++) hud.put('pick', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP, a: lampOf(breakers, i, .2)});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff6a72'); else words.arming.hide();
    },

    /* The moments that throw sparks and splinters, and a neuron that takes hold. */
    moment(e, {X, Y, cs, n, x0, y0, now, tiles, light, cores}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() { settled[c] = now; },
        joined() { const {a, b, x, y} = e.link; if (light.has(b) && (a < 0 || light.has(a))) spray(x0 + x * cs, y0 + y * cs, 7, {speed: 85, col: LIVE, life: .35, size: .9, fall: 0}); },
        crept() { spray(X(c), Y(c), 8, {speed: 70, col: FROST, fall: 60}); },
        broke() { spray(X(c), Y(c), 24, {speed: 190, col: FROST, life: .5}); },
        cracked() { for (const {y} of cores) spray(x0 + (n + ENDS) * cs, y, 28, {speed: 220, col: LIVE, life: .8, fall: 0}); },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: [255, 36, 40], life: .8, size: 1.3, fall: 60}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* Impulses far off: each runs down one branch with a short tail, then picks another. A cracked core sends out more, which fade. */
  function farImpulses(paths, [dx, dy], t, count, size, col, a, blaze, sinceCrack) {
    const MORE = 18, TAIL = 5;
    for (let k = 0; k < count + (blaze > 0 ? MORE : 0); k++) {
      const extra = k >= count, pace = .22 + .16 * hash(k, 1, 51), u = (extra ? sinceCrack * (pace + .35) : t * pace) + hash(k, 2, 51), f = frac(u), path = paths[Math.floor(hash(k, Math.floor(u), 52) * paths.length)];
      const bright = a * Math.sqrt(Math.sin(f * Math.PI)) * (extra ? clamp(MORE * blaze - (k - count)) : 1);
      for (let q = 0; q < TAIL; q++) {
        const at = Math.max(0, f - q * .012) * (path.length - 1), i = Math.floor(at), [ax, ay] = path[i], [bx, by] = path[Math.min(path.length - 1, i + 1)];
        ground.glow(lerp(ax, bx, at - i) + dx, lerp(ay, by, at - i) + dy, size * (q ? 1 : 1.5) * (1 - q * .12), q ? col : [255, 214, 160], bright * (1 - q / TAIL) * (q ? .7 : .9));
      }
    }
  }
  /* How strongly a neuron fires by itself: when the core cracks they all do, one after another, outwards from the brains. */
  function waveOf(i, {X, Y, cs, n, x0, cores, still, sinceCrack}) {
    if (still || sinceCrack > 1.9) return 0;
    const far = Math.min(...cores.map(({y}) => Math.hypot(X(i) - x0 - (n + ENDS) * cs, Y(i) - y))) / cs / (n + 1), u = (sinceCrack - far * .85) / .6;
    return u > 0 && u < 1 ? Math.sin(u ** .6 * Math.PI) : 0;
  }
  /* How much larger a neuron is for a moment as it takes hold. */
  function settleOf(t, i, {now, still}) {
    const u = (now - settled[i]) / .32;
    return still || !t.kind || t.busy || u >= 1 ? 0 : Math.sin(u * Math.PI) * (1 - u);
  }
  /* Tiles being turned: the cell gives a little, and its neuron goes from shape to shape: drawn in, flowing round, reaching out. */
  function turning({tiles, X, Y, cs}) {
    tiles.forEach((t, i) => {
      if (!t.busy) return;
      const x = X(i), y = Y(i), h = sstep(0, 1, t.lift), give = .045 * h * Math.cos(2 * QUARTER * (t.rot + eased(t.part)));   // longer one way, shorter the other
      flowing.stretch('cell:' + cellOf(t), x, y, cs * (1 + give), cs * (1 - give));
      flowing.glow(x, y, cs * .52, BLUE, .3 * h);
      const at = t.part > 0 ? DRAWN + t.part * FLOWN : t.lift * DRAWN, k = Math.floor(at), f = at - k;
      shape(t, k, x, y, cs, 1);
      if (f > .02) shape(t, k + 1, x, y, cs, f);
      flowing.glow(x, y, cs * .2, [150, 205, 255], .34 * h);
    });
  }
  /* Shape k of a turn: 0 lies still; the last is the first of the flow again, a quarter turn on. */
  function shape(t, k, x, y, cs, a) {
    const on = k >= DRAWN + FLOWN, q = (t.rot + (on ? 1 : 0)) % 4, name = k ? `morph:${t.kind}:${on ? DRAWN : k}` : `nerve:${t.kind}`, o = {rot: q * QUARTER, a};
    flowing.put(`${name}:shadow`, x + cs * .022, y + cs * .04, o); flowing.put(`${name}:${q}`, x, y, o);
  }
  /* Neurons on fire, their light on the cells, the nerves at both ends and the synapses between. */
  function fires({tiles, links, X, Y, cs, n, x0, y0, now, still, entry, cores}, heat, settle, dying, surge) {
    const beat = still ? .5 : .5 + .5 * Math.sin(now * 5), xIn = x0 - ENDS * cs, xOut = x0 + (n + ENDS) * cs;
    tiles.forEach((t, i) => {
      const a = heat[i], q = t.rot % 4;
      if (a <= 0) return;
      lit.put('dusk:' + cellOf(t), X(i), Y(i), {a}); lit.put(`lamp:${cellOf(t)}:${t.kind}:${q}`, X(i), Y(i), {a: a * (.86 + .14 * beat), add: true});
      lit.put('spill:' + t.kind, X(i), Y(i), {rot: q * QUARTER, a: a * (.6 + .4 * surge), add: true});
    });
    lit.put('leadIn', xIn, entry.y); lit.put('leadInLit', xIn, entry.y, {a: dying});
    for (const core of cores) { lit.put('leadOut', xOut, core.y); lit.put('leadOutLit', xOut, core.y, {a: core.lit * dying}); }
    tiles.forEach((t, i) => { if (heat[i] > 0) lit.put('fire:' + t.kind, X(i), Y(i), {rot: t.rot % 4 * QUARTER, a: heat[i], scale: 1 + .05 * settle[i]}); });
    for (const l of links) { const a = Math.min(l.a < 0 ? dying : heat[l.a], l.b < 0 ? dying : heat[l.b]); if (a > 0) joint(lit, l, {x0, y0, cs}, a); }
  }
  /* Impulses: bright heads with a tail, one after another down the line; and the head of the light where it still runs. */
  function impulses({light, tiles, X, Y, cs, still}, dying) {
    if (still || dying <= 0) return;
    const steps = new Map();
    for (const [i, o] of light) {
      const step = o.parent >= 0 ? steps.get(o.parent) + 1 : 0, outs = outsOf(o), t = tiles[i];
      steps.set(i, step);
      if (o.p <= 0 || t.busy) continue;
      const at = (to, u) => { const [x, y] = passage(t.kind, t.rot, SIDE[o.from], SIDE[to], u); return [X(i) + x * cs, Y(i) + y * cs]; };
      const head = o.p < 1 ? o.p : frac((run - step) / APART) * APART;   // how far the light has got, or where the last impulse is (past 1: in a later cell)
      outs.forEach((to, j) => {
        const own = u => u >= 0 && u < 1 && (!j || u >= .5);   // the arms of a T share the way in
        if (o.p < 1) { if (own(head)) lit.glow(...at(to, head), cs * .42, PALE, .9); return; }
        for (let q = 0; q < 5; q++) {
          const u = head - q * .09;
          if (own(u)) lit.glow(...at(to, u), cs * (q ? .15 : .19) * (1 - q * .1), q ? [255, 176, 84] : [255, 244, 214], (q ? .5 : 1) * (1 - q * .17) * dying);
        }
        if (own(head)) lit.glow(...at(to, head), cs * .42, LIVE, .5 * dying);
      });
    }
  }
  /* The entry point: an eye that watches the cell being turned. It blinks, and it closes for good when black ICE strikes. */
  function eye({x0, cs, X, Y, tiles, now, still, sinceCrack, sinceStrike, entry}, dt, dying) {
    const x = x0 - ENDS * cs, y = entry.y, busy = tiles.findIndex(t => t.busy), way = busy < 0 ? 0 : Math.atan2(Y(busy) - y, X(busy) - x), follow = 1 - Math.exp(-dt * 13);
    const to = still ? [.035, 0] : busy < 0 ? [.035 + .02 * Math.sin(now * .5), .035 * Math.sin(now * .37)] : [.06 * Math.cos(way), .06 * Math.sin(way)];
    gaze = gaze.map((g, k) => g + (to[k] - g) * follow);
    const blink = sinceStrike !== null ? still ? 1 : clamp((sinceStrike - .5) / .3) : still ? 0 : Math.exp(-(((now % 4.7 - 4.4) / .07) ** 2)), wide = still ? 1 : 1 + .5 * clamp(1 - sinceCrack / 1.2) + .08 * Math.sin(now * 1.7);
    const [gx, gy] = gaze.map(g => g * cs);
    lit.put('socket', x, y); lit.put('eyeball', x + gx, y + gy); lit.put('pupil', x + gx * 1.15, y + gy * 1.15, {scale: .62 * wide});
    lit.put('lidShade', x, y); lit.put('wet', x + gx * .4, y + gy * .4);
    lit.put('lid', x, y); lit.put('shut', x, y, {a: blink});
    lit.glow(x + .3 * cs, y, cs * .22, LIVE, .4 * dying); lit.glow(x, y, cs * .5, BLUE, .16 * (1 - blink));
  }
  /* A core, number i: a brain asleep, a thought now and then, and all of it alight when the line arrives. */
  function brain(core, i, {cs, n, x0, now, still, sinceCrack}, dying, surge) {
    const x = x0 + (n + ENDS) * cs, y = core.y, on = core.lit * dying, scale = 1 + .04 * on + (still ? 0 : .01 * Math.sin(now * 1.4) + .14 * Math.sin(clamp(sinceCrack / .5) * Math.PI));
    lit.put('brain', x, y, {scale}); lit.put('brainLit', x, y, {scale, a: on, add: true}); lit.put('thought', x, y, {scale, a: on * (still ? 1 : .88 + .12 * Math.sin(now * 9))});
    if (!still) for (let k = 0; k < 3; k++) {
      const u = now * .45 + k / 3, a = hash(k + 3 * i, Math.floor(u), 61) * TAU, r = .2 * hash(k + 3 * i, Math.floor(u), 62) * cs;
      lit.glow(x + Math.cos(a) * r, y + Math.sin(a) * r, cs * .1, [130, 190, 255], .6 * (1 - on) * Math.sin(frac(u) * Math.PI) ** 4);
    }
    lit.glow(x, y, cs * .6, BLUE, .12 * (1 - on)); lit.glow(x, y, cs * (.6 + .5 * surge), LIVE, .52 * on); lit.glow(x, y, cs * .2, PALE, .3 * on + .5 * surge);
  }
  /* Each tip lights up blue as it takes hold. */
  function holds({tiles, X, Y, cs, now, still}) {
    if (still) return;
    tiles.forEach((t, i) => {
      const u = (now - settled[i]) / .4;
      if (!t.kind || t.busy || u >= 1) return;
      for (const way of reach(t.kind, t.rot)) lit.glow(X(i) + Math.cos(way) * .45 * cs, Y(i) + Math.sin(way) * .45 * cs, cs * (.1 + .14 * u), BLUE, .75 * (1 - u) ** 1.5);
    });
  }
  /* Black ICE: the claws flex; as it arms they stretch and the splits burn; when it kills they lash out. */
  function deadCells({tiles, X, Y, cs, still, armed, sinceArmed, sinceStrike}) {
    const arming = armed < 1, strike = sinceStrike === null ? 0 : still ? 1 : clamp(sinceStrike / .16), jolt = still ? 0 : clamp(1 - sinceArmed / .4);
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), beat = still ? .6 : .5 + .5 * Math.sin(throb + i), hot = clamp(.62 + .2 * beat + .4 * jolt + strike), power = arming ? armed * beat : 0, scale = 1 + (arming ? .04 * beat : 0);
      ice.glow(x, y, cs * (.6 + .3 * strike), [190, 0, 4], .42 * hot);
      for (let k = 0; k < CLAWS; k++) {
        const a = k * TAU / CLAWS, flex = still ? 0 : Math.sin(stir + k * 2.1 + i), long = .92 + .1 * jolt + .14 * power + .4 * strike;
        ice.put('claw:' + k, x + Math.cos(a) * BASE * cs, y + Math.sin(a) * BASE * cs, {rot: .13 * flex - .25 * strike, scale: long * (1 + (still ? 0 : .05 * Math.sin(stir * 1.3 + k * 1.9)))});
      }
      ice.put('husk', x, y, {scale}); ice.put('splits', x, y, {scale, a: hot, add: true});
      ice.glow(x, y, cs * .3, RED, (.12 + .2 * power + .5 * strike) * hot);
    });
  }
  /* Locked ICE: it freezes over, cracks while held, and bursts. */
  function frozen({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i);
      if (cells[i].lock) {
        const strain = h && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * h : 0;
        ice.put('ice', x + strain, y); ice.put('cracks', x + strain, y, {a: sstep(0, .75, h)});
      } else if (!still && now - t.brokeAt < .55) {
        const u = (now - t.brokeAt) / .55, k = 1 - (1 - u) ** 2;
        SHARDS.forEach(([sx, sy], s) => {
          const a = s ? Math.atan2(sy, sx) : 1, far = cs * k * (.3 + .35 * hash(s, 1, 71));
          ice.put('splinter:' + s, x + Math.cos(a) * far, y + Math.sin(a) * far + cs * .2 * u * u, {a: (1 - u) ** 1.1, rot: (hash(s, 2, 71) - .5) * 1.1 * k, scale: 1 - .15 * u});
        });
      }
      if (h > 0) putHold(ice, x, y, cs, h, holdColour(breakers, HOLD, [235, 235, 235]));
    });
  }
}

export const synapse = {turn: LOOK.turn.synapse, shard: [225, 170, 255], ice: FROST, parts: PARTS, sheets, scene};
