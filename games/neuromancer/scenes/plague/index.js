/* Icebreaker theme "Plague" (README 11.2): see-through violet cells with a vein through each, which breaks into small glowing viruses when
   its tile turns; they swarm to the new sides, join up again, and one leaps into each neighbour. A crimson infection that a syringe
   presses to a nucleus, hard capsules in two halves, a black hunter cell with a mint light, dark plasma with a giant virus behind. The
   pictures are made in parts.js and plasma.js, the vein's shape is in vein.js; this file says which sheets they make (sheets) and what is
   drawn when (scene). Colours are bytes, lengths of parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, frac, hash, lerp, makeMap, paint, sdBox, shade, sstep} from '../kit.js';
import {eased, facing, putHold} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {SIDE, outsOf} from '../line.js';
import {LOOK} from '../../tuning.js';
import {ARMS, BARREL, FONT, LILAC, LIVE, MINT, PALE, PARTS, RES, SHOULDER, TORN, caseOf, env, gaugeOf} from './parts.js';
import {BEADS, passage} from './vein.js';
import {DRIFTERS, OVER, deepened, drifters, giant, giantOf, plasmaPicture} from './plasma.js';

const SIGN = [...'STRAIN 11'].join('\u2009');
const MILK = [214, 206, 255], HOLD = [200, 184, 255], NO_BREAKER = [235, 235, 235], SULPHUR = [255, 214, 70];
const GAUGE = 40;                // a unit of the gauge, in pixels
const LAMP = 27;                 // a cell the icebreakers' viruses are drawn for, in pixels
const ENDS = .36;                // how far outside the grid the syringe and the nucleus sit
const QUARTER = TAU / 4;
const BLAZE = 2.6;               // seconds the giant glows when the core cracks
const TAKEN_FOR = 60;            // seconds the cells stay infected after it: longer than any grid card

/* ---- sheets: what depends on the screen and the grid ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['plague tiles', res].join(), make: pics => packParts(pics, res, {breaker: LAMP * D, giant: Infinity, rage: Infinity, fluid: Infinity})},
    {key: ['plague case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .1}), env);
      signOn(pic, n, res);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [4, 0, 12, .92 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['plague gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .1}), env)).c, res);
    }},
    {key: ['plague plasma', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H, list = [];
      if (!pics.plasma || pics.plasma.size !== size) pics.plasma = {size, canvas: yield* plasmaPicture(W, H, pics.drift)};
      for (const [when, at] of [['', step], ['Before', step - 1]]) for (const [name, from] of [['plasma', pics.plasma.canvas], ...DRIFTERS.map(d => [d, pics.drift.out[d]])]) {
        const c = deepened(from, Math.max(0, at) / (LOOK.depthGrids - 1));
        list.push({name: name + when, pic: {c, w: 1, h: c.height / c.width}, u: Infinity});
        yield;
      }
      return yield* pack(list);
    }},
  ];
};
/* The words on the case, in lilac light. */
function signOn({c, w, h}, n, res) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `600 .15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(214,196,255,.92)'; g.shadowColor = '#8a5cff'; g.shadowBlur = .12 * res;
  g.fillText(SIGN, 0, -n / 2 - .272);
}

/* ---- what is drawn when ---- */
function scene(brush) {
  // the cells keep their place; what moves in and between them lies above: cells (shaken or infected), blood (the live line), swarms
  const ground = brush.layer(0), rest = brush.layer(10), cells = brush.layer(20), filling = brush.strips(22), blood = brush.layer(24), ice = brush.layer(40), swarms = brush.layer(45), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, weight = 600) => brush.words(80, {size, font: FONT, weight, shadow: 7});
  const words = {clock: text(16), number: text(13), arming: text(15, 700)};
  const cellOf = t => t.look < .5 ? 0 : 1;
  let grid = null, landed = [], leaps = [];   // when each vein last joined up, and the viruses that leap from each tile as drawn, {out, seen}: see begin()
  let run = .85, stroke = 0, stir = 0, throb = 0;   // how far the viruses in the line, the plunger, the hunters' arms and their light have come: added up, as their speed changes

  function begin({tiles, now}) { grid = tiles; landed = tiles.map(() => now - 9); leaps = tiles.map(() => ({out: 0, seen: 0})); }
  /* A vein lying still, with its shadow; o: rot is added to its own. */
  function vein(layer, t, x, y, cs, {rot = 0, scale = 1} = {}) {
    const q = t.rot % 4, o = {rot: q * QUARTER + rot, scale};
    layer.put(`vein:${t.kind}:shadow`, x + cs * .02, y + cs * .035, o); layer.put(`vein:${t.kind}:${q}`, x, y, o);
  }
  /* The ring where two veins meet, which swells shut; light: only its light, this strong. */
  function ring(layer, l, {x0, y0, cs}, light = 0) {
    if (l.shut <= 0) return;
    const u = sstep(0, 1, l.shut), q = l.across ? 0 : 1, x = x0 + l.x * cs, y = y0 + l.y * cs, o = {rot: q * QUARTER, scale: lerp(.4, 1, u) + .2 * Math.sin(u * Math.PI)};
    if (!light) { layer.put('ring:' + q, x, y, {...o, a: u}); return; }
    layer.put('ringLit', x, y, {...o, a: u * light}); layer.glow(x, y, cs * .25, LIVE, .42 * light * l.shut);
  }
  /* The tiles next to tile i: [tile, dx, dy]. */
  function beside(i, n) {
    const r = Math.floor(i / n), c = i % n;
    return [[r > 0, i - n, 0, -1], [c < n - 1, i + 1, 1, 0], [r < n - 1, i + n, 0, 1], [c > 0, i - 1, -1, 0]].filter(([there]) => there).map(([, ...to]) => to);
  }
  /* How far the point x, y is from the core, 0 to about 1. */
  const farFrom = ({x0, n, cs, core}, x, y) => Math.hypot(x - x0 - (n + ENDS) * cs, y - core.y) / cs / (n + 1);

  return {
    /* Behind the grid: the plasma, code, blood cells at three depths and the giant with its young, one small step more violet every grid. */
    ground({W, H, now, still, deepening, sinceCrack}) {
      const t = still ? 5 : now, blaze = still ? 0 : clamp(1 - sinceCrack / BLAZE), {x, y, S} = giantOf(W, H), breath = Math.sin(t * .8);
      // the step before fades out as this one comes, so that both together always cover as much as one of them, a
      const both = (name, px, py, w, h, {a = 1, ...o} = {}) => {
        const on = a * deepening;
        if (deepening < 1) ground.stretch(name + 'Before', px, py, w, h, {...o, a: o.add ? a - on : (a - on) / (1 - on)});
        ground.stretch(name, px, py, w, h, {...o, a: on});
      };
      const float = (depth, k, seed, size, pace, a) => {
        const h = i => hash(k, i, seed), u = frac(h(1) + t * pace * (.6 + .8 * h(2))), wide = 2 * S * size * (.7 + .6 * h(4));
        both(`${depth}:${k % 3 === 1 ? 1 : 0}`, (u * 1.5 - .25) * W, (h(3) + .04 * Math.sin(t * .2 + k * 2)) * H, wide, wide * (.72 + .28 * Math.sin(t * .13 + k * 1.7)), {a, rot: k + t * .06 * (k % 2 ? 1 : -1)});
      };
      ground.begin();
      both('plasma', W / 2 + W * .04 * Math.sin(t * .07), H / 2 + H * .03 * Math.sin(t * .1 + 1), W * OVER.w, H * OVER.h);
      for (const [cx, w, pace, a] of [[W - S * .2, S * .4, 5, .17], [S * .16, S * .32, -3.5, .1]]) {   // code that scrolls by, near and far
        const h = w * 2.13, from = frac(t * pace / h) * h;
        for (let top = from - h; top < H; top += h) both('code', cx, top + h / 2, w, h, {a, add: true});
      }
      for (let k = 0; k < 8; k++) float('mid', k, 101, .09, .012, .85);
      // the giant: red smoke round it, dull until the core cracks
      for (let k = 0; k < 3; k++) ground.glow(x + S * .12 * Math.sin(t * .21 + k * 2.1), y + S * .07 * Math.cos(t * .17 + k * 2.6), S * (.42 + .3 * blaze), [150, 6, 40], .26 + .3 * blaze, S * (.3 + .2 * blaze));
      const R = S * .46 * (1 + .012 * breath + .05 * blaze * Math.sin(t * 16)), rot = .3 * Math.sin(t * .12);   // it only sways, or its light would turn with it
      ground.stretch('giant', x, y, R, R, {rot}); ground.stretch('rage', x, y, R, R, {rot, add: true, a: .1 + .05 * breath + .85 * blaze});
      for (let k = 0; k < 6; k++) {   // its young
        const u = frac(t * (.035 + .02 * hash(k, 1, 103)) + k / 6), a = k * 2.4 + u * 1.2, d = S * (.16 + .5 * u);
        ground.put('mite', x + Math.cos(a) * d, y + Math.sin(a) * d * .8, {cell: S * .1, rot: t * .5 + k, scale: .5 + .6 * u, a: .6 * Math.sin(u * Math.PI)});
      }
      ground.glow(W / 2, H * .4, W * 1.1, LIVE, .18 * blaze ** 2, H * .5);
      for (let k = 0; k < 3; k++) float('near', k, 107, .42, .02, .6);
      ground.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest(v) {
      const {X, Y, cs, n, x0, y0, tiles, links, entry} = v, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.begin();
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('medium', X(i), Y(i), {scale: 1.012}));   // a little larger, so no gap shows between two
      tiles.forEach((t, i) => { if (!t.kind) rest.put('pit', X(i), Y(i)); else if (!t.busy) { rest.put('cell:' + cellOf(t), X(i), Y(i)); vein(rest, t, X(i), Y(i), cs); } });
      rest.put('mount', x0 - .345 * cs, entry.y);
      for (const l of links) ring(rest, l, v);
      rest.end();
    },

    /* Everything that lights up or moves over it. */
    live(v, dt) {
      if (v.tiles !== grid) begin(v);
      const {still, sinceStrike, sinceCrack, armed} = v, dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.3) ** 1.5, surge = still ? 0 : clamp(1 - sinceCrack / 1.5);
      const arming = armed < 1, shiver = shivers(v), layers = [cells, filling, blood, ice, swarms];
      if (!still) { stir += dt * (arming ? 10 : 1.2); throb += dt * (arming ? 15 : 1.8); }
      if (!still && sinceStrike === null) { run += dt * (.85 + 1.15 * surge); stroke += dt * (.42 + .9 * surge); }   // black ICE stops the line
      for (const l of layers) l.begin();
      infection(v, shiver, dying, surge); front(v, dying); swimmers(v, dying); syringe(v, dying); nucleus(v, dying, surge);
      hunters(v); capsules(v); turning(v, dt); flares(v, surge);
      for (const l of layers) l.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the poison as lilac light, the seconds, the grid's number and the icebreakers held. Low, it turns sulphur yellow: crimson
       is the line's and mint is black ICE's. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      const w = W - 22 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, long = Math.max(10, w * clock.share), col = clock.low ? SULPHUR : LILAC, beat = clock.low && !still ? .7 + .3 * Math.sin(now * 9) : 1;
      hud.stretch('fluid', x + long / 2, y, long, 10, {a: beat, add: true, col}); hud.glow(x + long - 4, y, 12, col, .7 * beat);
      const row = 32 + .2 * GAUGE + 1;
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffe27a' : '#e6dcff', clock.low ? '#a08000' : '#6a40e0');
      words.number.say(number, cx, row, '#cdbff0');
      for (let i = 0; i < breakers.most; i++) hud.put('breaker', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP, a: i < breakers.held ? 1 : .2});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#a8ffdc'); else words.arming.hide();
    },

    /* The moments that throw sparks, and a vein that has joined up. */
    moment(e, {X, Y, cs, n, x0, y0, now, tiles, light, core}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() { landed[c] = now; },
        joined() { const {a, b, x, y} = e.link; if (light.has(b) && (a < 0 || light.has(a))) spray(x0 + x * cs, y0 + y * cs, 6, {speed: 75, col: LIVE, life: .35, size: .9, fall: 0}); },
        crept() { spray(X(c), Y(c), 6, {speed: 60, col: MILK, fall: 0}); },
        broke() { spray(X(c), Y(c), 20, {speed: 180, col: MILK, life: .5, fall: 200}); },
        cracked() { spray(x0 + (n + ENDS) * cs, core.y, 26, {speed: 220, col: LIVE, life: .8, fall: 0}); },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: MINT, life: .8, size: 1.3, fall: 40}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* A tile being turned sends a virus into each neighbour (turning): how strongly each of them shivers and flushes, 0 to 1. A look only;
     black ICE does not catch it. */
  function shivers({tiles, n, now, still}) {
    const out = tiles.map(() => 0);
    if (!still) tiles.forEach((t, i) => {
      const k = !t.kind ? 0 : t.busy ? sstep(.2, 1, t.lift) : clamp(1 - (now - landed[i]) / .5);
      if (k > 0) for (const [j] of beside(i, n)) if (tiles[j].kind && !tiles[j].busy) out[j] = Math.max(out[j], k);
    });
    return out;
  }
  /* The infected cells and the live line in them; also those that a neighbour has infected for a moment, and once the core has cracked
     every cell, outwards from the nucleus. */
  function infection(v, shiver, dying, surge) {
    const {tiles, links, light, X, Y, cs, now, still, core, sinceCrack} = v, beat = still ? .5 : .5 + .5 * Math.sin(now * 4.2);
    const taken = i => sinceCrack > TAKEN_FOR ? 0 : .75 * (still ? 1 : sstep(0, .5, sinceCrack - farFrom(v, X(i), Y(i)) * .9));
    const heat = tiles.map(t => t.kind && !t.busy ? t.lit * dying : 0), ill = tiles.map((t, i) => t.kind && !t.busy ? Math.max(heat[i], .62 * shiver[i], taken(i)) : 0);
    const jog = tiles.map((_, i) => { const k = shiver[i]; return k > 0 ? {rot: .045 * k * Math.sin(now * 46 + i * 2), scale: 1 + .022 * k + .02 * k * Math.sin(now * 39 + i)} : {}; });
    tiles.forEach((t, i) => { if (shiver[i] > 0) cells.put('medium', X(i), Y(i)); });   // over the cell at rest, which stays drawn underneath
    // one after another over the whole grid, as the line's light falls on the cells round it too
    tiles.forEach((t, i) => { if (shiver[i] > 0) { cells.put('cell:' + cellOf(t), X(i), Y(i), jog[i]); vein(cells, t, X(i), Y(i), cs, jog[i]); } });
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), kind = cellOf(t);
      if (ill[i] <= 0) return;
      cells.put('dusk:' + kind, x, y, {...jog[i], a: ill[i]}); cells.put('sick:' + kind, x, y, {...jog[i], a: ill[i] * (.62 + .2 * beat)});
    });
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), kind = cellOf(t), a = heat[i], q = t.rot % 4;
      if (a > 0) { cells.put(`lamp:${kind}:${t.kind}:${q}`, x, y, {...jog[i], a: a * (.86 + .14 * beat), add: true}); cells.put('spill:' + t.kind, x, y, {rot: q * QUARTER, a: a * (.65 + .35 * surge), add: true}); }
      if (ill[i] > a && a < 1) vein(cells, t, x, y, cs, jog[i]);   // its own vein is not infected
    });
    tiles.forEach((t, i) => {
      const o = light.get(i);
      if (heat[i] > 0 && (!o || o.p >= 1 || o.p <= 0)) blood.put('hot:' + t.kind, X(i), Y(i), {rot: t.rot % 4 * QUARTER + (jog[i].rot || 0), a: heat[i]});
    });
    for (const l of links) {
      const a = Math.min(l.a < 0 ? dying : heat[l.a], l.b < 0 ? core.lit * dying : heat[l.b]);
      if (a < 1 && (ill[l.a] > 0 || ill[l.b] > 0)) ring(blood, l, v);   // what was just drawn covers it
      if (a > 0) ring(blood, l, v, a);
    }
  }
  /* The front of the infection, running into an empty vein. */
  function front({light, tiles, X, Y, cs}, dying) {
    const runs = [];
    for (const [i, o] of light) {
      if (o.p <= 0 || o.p >= 1 || tiles[i].busy) continue;
      const outs = outsOf(o), square = outs.length > 1, head = .04 + .92 * o.p, at = (to, u) => { const [x, y] = passage(o.from, to, square, u); return [X(i) + x * cs, Y(i) + y * cs]; };
      outs.forEach((to, j) => {
        const from = j ? .5 : .04;   // the arms of a T share the way in
        if (head <= from) return;
        runs.push(Array.from({length: 11}, (_, k) => at(to, lerp(from, head, k / 10))));
        blood.glow(...at(to, head), cs * .34, LIVE, .9 * dying); blood.glow(...at(to, head), cs * .15, PALE, .9 * dying);
      });
    }
    for (const [w, c, a] of [[.16, [160, 0, 24], .85], [.11, [255, 32, 56], .9], [.05, [255, 200, 184], .9]]) filling.draw(runs, w * .75 * cs, c, a * dying, false);
  }
  /* What shows it moving: viruses carried along the vein, two to a tile, from the syringe to the nucleus. */
  function swimmers({light, tiles, X, Y, cs}, dying) {
    const steps = new Map();
    for (const [i, o] of light) {
      const step = o.parent >= 0 ? steps.get(o.parent) + 1 : 0, outs = outsOf(o), square = outs.length > 1;
      steps.set(i, step);
      if (o.p < 1 || tiles[i].busy) continue;
      for (let q = 0; q < 2; q++) {
        const u = run + q / 2 - step, f = frac(u), id = Math.floor(u) * 2 + q;
        outs.forEach((to, j) => {
          if (j && f < .5) return;
          const [x, y] = passage(o.from, to, square, f), px = X(i) + x * cs, py = Y(i) + y * cs;
          blood.glow(px, py, cs * .26, LIVE, .5 * dying); blood.put('mite', px, py, {rot: run * 3 + id, scale: .62 + .14 * hash(id, 1, 121), a: dying});
        });
      }
    }
  }
  /* The entry point: a syringe on its side; its plunger presses the infection in, a little at a time. It stops when black ICE strikes. */
  function syringe({x0, cs, now, still, entry}, dying) {
    const x = x0 - ENDS * cs, y = entry.y, u = frac(stroke), push = still ? .4 : u < .8 ? sstep(0, .8, u) : 1 - sstep(.8, 1, u), rod = x + lerp(-.34, -.2, push) * cs, left = x - .2 * cs, right = x + .18 * cs, from = Math.max(left, rod + .2 * cs), high = 2 * BARREL * cs;
    blood.put('syringe:shadow', x + cs * .02, y + cs * .05); blood.stretch('barrelBack', (left + right) / 2, y, right - left, high); blood.stretch('serum', (from + right) / 2, y, right - from, high, {a: .22 + .78 * dying});
    blood.put('plunger', rod, y);
    if (!still) for (let k = 0; k < 2; k++) { const f = frac(stroke * 1.2 + k / 2); blood.put('mite', lerp(from, right, f), y + (hash(k, 1, 131) - .5) * BARREL * cs, {rot: stroke * 5 + k, scale: .5, a: dying * Math.sin(f * Math.PI)}); }
    blood.put('barrel', x, y); blood.put('syringe', x, y);
    blood.glow(x, y, cs * .45, LIVE, .28 * dying); blood.glow(x + .5 * cs, y, cs * .17, LIVE, (.45 + .4 * Math.sin(push * Math.PI)) * dying);
  }
  /* The core: a nucleus asleep; the line sets its thread alight, and as it cracks new viruses burst from it. */
  function nucleus({cs, n, x0, now, still, core, sinceCrack}, dying, surge) {
    const x = x0 + (n + ENDS) * cs, y = core.y, on = core.lit * dying, scale = 1 + (still ? 0 : .012 * Math.sin(now * 1.5) + .025 * on * Math.sin(now * 8) + .16 * Math.sin(clamp(sinceCrack / .5) * Math.PI));
    blood.put('shell:shadow', x + cs * .02, y + cs * .05); blood.put('shell', x, y, {scale}); blood.put('shellLit', x, y, {scale, a: on, add: true}); blood.put('threadLit', x, y, {scale, a: on * (still ? 1 : .88 + .12 * Math.sin(now * 9))});
    const breath = still ? .16 : .15 + .05 * Math.sin(now * 1.5);
    blood.glow(x, y, cs * .6, LILAC, breath * (1 - on)); blood.glow(x, y, cs * (.6 + .6 * surge), LIVE, (breath + .36) * on); blood.glow(x, y, cs * .4, PALE, .7 * surge ** 2);
    if (surge > 0) for (let k = 0; k < 14; k++) { const a = k * 2.4, d = cs * (.25 + (2.2 + 2.5 * hash(k, 1, 141)) * (1 - surge) ** .7); swarms.put('mite', x + Math.cos(a) * d, y + Math.sin(a) * d, {rot: now * 5 + k, scale: 1.1, a: surge ** .7}); }
  }
  /* The turn: the vein is pinched into beads, the beads are viruses, they swarm round to the new sides and join up. One leaps into each
     neighbour and sinks in there. */
  function turning({tiles, X, Y, cs, n, now}, dt) {
    tiles.forEach((t, i) => {
      if (!t.busy) { leaps[i].out = leaps[i].seen = 0; return; }
      const x = X(i), y = Y(i), h = t.lift, q = t.rot % 4, rot = q * QUARTER, kind = cellOf(t), give = .035 * Math.sin(now * 34) * h * Math.cos(2 * facing(t));   // longer one way, shorter the other
      cells.stretch('cell:' + kind, x, y, cs * (1 + give), cs * (1 - give)); cells.stretch('dusk:' + kind, x, y, cs * (1 + give), cs * (1 - give), {a: .6 * h});
      const beads = clamp((h - .55) / .3);   // how far the viruses have come out of it
      if (t.part === 0 && beads < 1) {
        const at = Math.min(TORN.length - .001, h * (TORN.length + 1)), k = Math.floor(at), f = at - k, one = (j, a) => cells.put(j ? `torn:${t.kind}:${j}:${q}` : `vein:${t.kind}:${q}`, x, y, {rot, a: a * (1 - beads)});
        cells.put(`vein:${t.kind}:shadow`, x + cs * .02, y + cs * .035, {rot, a: 1 - sstep(0, .6, h)});
        one(k, Math.min(1, 2 - 2 * f)); one(k + 1, Math.min(1, 2 * f));   // one goes only once the next has come
      }
      leap(t, i, x, y, tiles, cs, n, now, dt);
      if (beads <= 0) return;
      const wild = Math.sin(t.part * Math.PI);
      const at = ([bx, by], j, u) => {   // where virus j is: each starts a little later, swings out and circles on its way
        const go = eased(clamp(u * 1.3 - .3 * hash(j, i, 111))), a = rot + go * QUARTER, s = Math.sin(clamp(go) * Math.PI), far = 1 + .16 * s * (hash(j, i, 112) - .4), c = Math.cos(a), d = Math.sin(a), e = j * 2.4 + now * 17;
        return [x + ((bx * c - by * d) * far + .07 * s * Math.cos(e)) * cs, y + ((bx * d + by * c) * far + .07 * s * Math.sin(e)) * cs];
      };
      swarms.glow(x, y, cs * .62, LIVE, .22 * beads);
      BEADS[t.kind].forEach((b, j) => {
        swarms.glow(...at(b, j, t.part), cs * .2, LIVE, .5 * beads);
        for (const [late, size] of [[.07, .16], [.14, .12], [.21, .08]]) if (t.part > late) swarms.glow(...at(b, j, t.part - late), cs * size, LIVE, .45 * wild);   // its trail
      });
      BEADS[t.kind].forEach((b, j) => {
        const [px, py] = at(b, j, t.part), r = cs * .17;
        swarms.stretch('glow', px, py, 2 * r, 2 * r, {col: [28, 0, 8], a: .95 * beads});   // dark round it, so it stands out
        swarms.put('mite', px, py, {rot: j + now * 5 * (j % 2 ? 1 : -1), a: beads, scale: (.5 + .24 * beads) * (.92 + .16 * hash(j, i, 113))});
      });
    });
  }
  /* The viruses that leap from tile i: out as it turns, sinking in as it drops. They follow a little late, so a quick tap that starts the
     turn again draws them back and never makes them jump. */
  function leap(t, i, x, y, tiles, cs, n, now, dt) {
    const l = leaps[i], follow = 1 - Math.exp(-dt * 30);
    l.out += ((t.owed ? sstep(.1, 1, t.part) : 1) - l.out) * follow; l.seen += ((t.owed ? sstep(0, .25, t.part) : t.lift) - l.seen) * follow;
    for (const [j, dx, dy] of beside(i, n)) if (tiles[j].kind) {
      const d = lerp(.3, .72, l.out) * cs, sway = .09 * cs * Math.sin(l.out * 5 + j);
      swarms.put('mite', x + dx * d + dy * sway, y + dy * d + dx * sway, {rot: now * 6 + j, scale: .7, a: l.seen});
    }
  }
  /* Each open end of a vein flares as it takes hold. When the core cracks, a wave runs through the wells beside the rows. */
  function flares({tiles, cells: grid, X, Y, cs, n, x0, y0, now, still, core, sinceCrack}, surge) {
    if (still) return;
    tiles.forEach((t, i) => {
      const u = (now - landed[i]) / .4;
      if (!t.kind || t.busy || u >= 1) return;
      for (const [bit, [dx, dy]] of Object.entries(SIDE)) if (grid[i].m & bit) swarms.glow(X(i) + dx * .86 * cs, Y(i) + dy * .86 * cs, cs * (.12 + .14 * u), LIVE, .85 * (1 - u) ** 1.5);
    });
    if (surge > 0) for (let r = 0; r < n; r++) for (const x of [x0 - ENDS * cs, x0 + (n + ENDS) * cs]) {
      const y = y0 + (r + .5) * cs, w = (sinceCrack - farFrom({x0, n, cs, core}, x, y) * .9) / .6;
      if (w > 0 && w < 1) swarms.glow(x, y, cs * .3, LIVE, .8 * Math.sin(w * Math.PI));
    }
  }
  /* Black ICE: the hunter feels about; as it arms it stretches and its light races; when it kills, it lashes out. */
  function hunters({tiles, X, Y, cs, now, still, armed, sinceArmed, sinceStrike}) {
    const power = armed < 1 ? armed : 0, strike = sinceStrike === null ? 0 : still ? 1 : clamp(sinceStrike / .16), jolt = still ? 0 : clamp(1 - sinceArmed / .4), sway = (pace, k) => still ? 0 : Math.sin(now * pace + k);
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i) + .02 * cs * sway(1.1, i), y = Y(i) + .02 * cs * sway(.9, i + 1.6), beat = still ? .6 : .5 + .5 * Math.sin(throb + i), hot = clamp(.72 + .18 * beat + .3 * jolt + strike);
      ice.glow(X(i), Y(i), cs * (.55 + .5 * strike), [40, 190, 150], (.05 + .28 * power * beat + .4 * strike) * hot);
      for (let k = 0; k < ARMS; k++) {
        const a = k * TAU / ARMS, feel = 1 + .1 * sway(1.5, k * 1.7 + i);
        ice.put('arm:' + k, x + Math.cos(a) * SHOULDER * cs, y + Math.sin(a) * SHOULDER * cs, {rot: still ? 0 : .16 * Math.sin(stir + k * 2.3 + i), scale: .96 * feel + .1 * jolt + .2 * power * beat + .7 * strike});
      }
      const scale = 1 + .03 * sway(2, i) + .06 * power * beat + .12 * strike;
      ice.put('hunter', x, y, {scale}); ice.put('lobes', x, y, {scale: scale * (1 + .06 * beat), a: hot, rot: .3 * sway(.4, i)});
      ice.glow(x, y, cs * (.24 + .3 * strike), MINT, (.3 + .3 * power * beat + .5 * strike) * hot);
    });
  }
  /* Locked ICE: two halves close over the cell; held, they are forced apart; then they fly open. */
  function capsules({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    const halves = (x, y, apart, {rot = 0, ...o}) => { ice.put('capsule:0', x + apart, y + apart, {...o, rot}); ice.put('capsule:1', x - apart, y - apart, {...o, rot: -rot}); };
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i);
      if (cells[i].lock) {
        const u = still ? 1 : sstep(0, 1, (now - t.lockAt) / .35), strain = h && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * h : 0;
        halves(x + strain, y, cs * (.26 * (1 - u) + .035 * h), {a: u}); ice.put('slit', x + strain, y, {a: sstep(0, .75, h), add: true});
      } else if (!still && now - t.brokeAt < .55) {
        const u = (now - t.brokeAt) / .55, k = 1 - (1 - u) ** 2;
        halves(x, y, cs * .5 * k, {a: (1 - u) ** 1.1, rot: .7 * k, scale: 1 - .12 * u}); ice.put('slit', x, y, {a: (1 - u) ** 3, add: true});
      }
      if (h > 0) putHold(ice, x, y, cs, h, breakers.held ? HOLD : NO_BREAKER);
    });
  }
}

export const plague = {strip: ['#1f1338', '#6d4bb0', '#cdb8ff', '#ff1e36'], turn: LOOK.turn.plague, parts: [...PARTS, giant, drifters], sheets, scene};
