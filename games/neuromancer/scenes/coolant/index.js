/* Icebreaker theme "Coolant" (README 11.2): tanks of dark liquid in black chrome with a clear hose in each, which sinks, fades, turns down
   there, comes up and couples when its tile turns; white-blue liquid with bubbles that a piston presses to a core in a glass sphere,
   crystals of ice, red pumps, hoses running into a burst of light behind. The pictures are made in parts.js and wall.js, the hose's
   shape is in hose.js; this file says which sheets they make (sheets) and what is drawn when (scene). Colours are bytes, lengths of
   parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, bell, clamp, frac, hash, lerp, makeMap, paint, sdBox, shade, sstep} from '../kit.js';
import {eased, facing, putHold} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {SIDE, outsOf} from '../line.js';
import {LOOK} from '../../tuning.js';
import {BARREL, BLUE, FONT, LIVE, PALE, PARTS, RED, RES, SPIKES, TANKS, VANES, VANE_STEPS, caseOf, env, gaugeOf} from './parts.js';
import {FITTING, HUB, passage} from './hose.js';
import {airOf, burstOf, deepened, wallPictures} from './wall.js';

const SIGN = [...'SUBZERO'].join('\u2009\u2009');
const FROST = [200, 230, 255], HOLD = [120, 205, 255], NO_BREAKER = [235, 235, 235];
const GAUGE = 40;                // a unit of the gauge, in pixels
const LAMP = 44;                 // a cell the icebreakers' lamps are drawn for, in pixels
const ENDS = .36;                // how far outside the grid the pump and the core sit
const QUARTER = TAU / 4;
const STROKE = .235;             // how far up from its middle the piston starts
const BUBBLES = 5;               // in a tile's hose at a time
const LEVELS = 40;               // steps from the burst outwards in which the ripples of light are worked out
const BLAZE = 2.4;               // seconds the burst flares when the core cracks

/* ---- sheets: what depends on the screen and the grid ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['coolant tiles', res].join(), make: pics => packParts(pics, res, {pick: LAMP * D, bubble: res / 2, poison: Infinity, poisonLow: Infinity, greys: Infinity})},
    {key: ['coolant case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .2}), env);
      signOn(pic, n, res);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [0, 2, 10, .95 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['coolant gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .2}), env)).c, res);
    }},
    {key: ['coolant wall', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H, list = [];
      if (!pics.wall || pics.wall.size !== size) pics.wall = {size, ...yield* wallPictures(W, H)};
      for (const [when, at] of [['', step], ['Before', step - 1]]) for (const name of ['dark', 'bright']) {
        const c = deepened(pics.wall[name], Math.max(0, at) / (LOOK.depthGrids - 1));
        list.push({name: name + when, pic: {c, w: 1, h: c.height / c.width}, u: Infinity});
        yield;
      }
      return yield* pack(list);
    }},
  ];
};
/* The words on the case, in blue light. */
function signOn({c, w, h}, n, res) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `600 .16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(176,214,255,.92)'; g.shadowColor = '#2f86ff'; g.shadowBlur = .12 * res;
  g.fillText(SIGN, 0, -n / 2 - .27);
}

/* ---- what is drawn when ---- */
function scene(brush) {
  // behind the grid: the hoses as the burst of light lights them, how much of that shows, and over it the same hoses in the dark
  const bright = brush.layer(0), ripples = brush.veil(1), ground = brush.layer(2);
  const rest = brush.layer(10), sunk = brush.layer(12), lit = brush.layer(20), filling = brush.strips(22), flowing = brush.layer(24), over = brush.layer(30), ice = brush.layer(40), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, weight = 600) => brush.words(80, {size, font: FONT, weight, shadow: 7});
  const words = {clock: text(18), number: text(15), arming: text(16, 700)};
  const tankOf = t => TANKS[t.look < .5 ? 0 : 1];
  let grid = null, landed = [];                       // when each hose last came up: see begin()
  let run = 0, stroke = 0, spin = 0, stir = 0, blades = 0, throb = 0, rush = 0;   // how far the liquid, the piston, the core, its bubbles, the impellers, their glow and the burst's bubbles have come: added up, as their speed changes

  function begin({tiles, now}) { grid = tiles; landed = tiles.map(() => now - 9); }
  /* A picture with its soft shadow. */
  function shadowed(layer, shadow, name, x, y, cs, o = {}) { layer.put(shadow + ':shadow', x + cs * .02, y + cs * .045, o); layer.put(name, x, y, o); }
  /* The coupling between two tiles, which slides shut over their nuts; light: only its light, this strong. */
  function sleeve(layer, l, {x0, y0, cs}, light = 0) {
    if (l.shut <= 0) return;
    const u = sstep(0, 1, l.shut), q = l.across ? 0 : 1, x = x0 + l.x * cs, y = y0 + l.y * cs, o = {rot: q * QUARTER, a: Math.min(1, u * 1.5), scale: lerp(1.35, 1, u)};
    if (!light) { layer.put('sleeve:shadow', x + cs * .015, y + cs * .03, o); layer.put('sleeve:' + q, x, y, o); return; }
    layer.put('sleeveLit', x, y, {...o, a: u * light}); layer.glow(x, y, cs * .26, LIVE, .4 * light * l.shut);
  }

  return {
    /* Behind the grid: ripples of light that run outwards over the hoses, one small step more violet every grid. */
    ground({W, H, now, still, depth, deepening, sinceCrack}) {
      const t = still ? 3 : now, {x, y, S} = burstOf(W, H), blaze = still ? 0 : clamp(1 - sinceCrack / BLAZE), breath = .5 + .5 * Math.sin(t * .7), air = airOf(depth);
      const both = (layer, name, add) => { layer.stretch(name + 'Before', W / 2, H / 2, W, H, {a: add ? 1 - deepening : 1, add}); layer.stretch(name, W / 2, H / 2, W, H, {a: deepening, add}); };
      bright.begin(); both(bright, 'bright', false); bright.end();
      ripples.draw(x, y, Math.hypot(Math.max(x, W - x), Math.max(y, H - y)), Array.from({length: LEVELS + 1}, (_, i) => {
        const r = i / LEVELS, wave = Math.sin(frac(r * 5.2 - t * .2) * Math.PI) ** 8 * (1 - .45 * r), boom = blaze > 0 ? bell((r - (1 - blaze) * 1.7) / .13) * blaze ** .5 * 1.4 : 0;
        return .1 + .5 * Math.exp(-r * 7) * (.85 + .15 * breath) + wave + boom;
      }));
      ground.begin();
      both(ground, 'dark', true);
      ground.glow(x, y, S * (.5 + .04 * breath), air, .3 + .4 * blaze); ground.glow(x, y, S * (.19 + .02 * breath + .12 * blaze), [90, 180, 255], .6); ground.glow(x, y, S * (.075 + .06 * blaze), [225, 244, 255], .7);
      for (let i = 0; i < 26; i++) {   // bubbles that stream out of it
        const h = k => hash(i, k, 91), u = frac(t * (.035 + .05 * h(1)) + .7 * h(5) * rush + h(2)), a = h(3) * TAU + u * (h(4) - .5), r = S * (.06 + 1.1 * u);
        ground.glow(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.6 + 5 * u * h(6), [150, 210, 255], .75 * Math.sin(u * Math.PI));
      }
      ground.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest(v) {
      const {X, Y, cs, n, x0, y0, tiles, links} = v, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2, floor = t => t.kind ? 'tank:' + tankOf(t) : 'housing';
      rest.begin();
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put(floor(t), X(i), Y(i), {scale: 1.03}));   // a little larger underneath, so no gap shows between two
      tiles.forEach((t, i) => rest.put(floor(t), X(i), Y(i)));
      tiles.forEach((t, i) => { const q = t.rot % 4; if (t.kind && !t.busy) shadowed(rest, 'hose:' + t.kind, `hose:${t.kind}:${q}`, X(i), Y(i), cs, {rot: q * QUARTER}); });
      for (const l of links) sleeve(rest, l, v);
      rest.end();
    },

    /* Everything that lights up or moves over it. */
    live(v, dt) {
      if (v.tiles !== grid) begin(v);
      const {still, sinceStrike, sinceCrack, armed, core} = v, dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.3) ** 1.5, surge = still ? 0 : clamp(1 - sinceCrack / 1.5);
      const arming = armed < 1, on = core.lit * dying, killing = sinceStrike === null ? 0 : clamp(1.6 - sinceStrike);
      if (!still) { run += dt * (1.3 + 2 * surge); rush += dt * clamp(1 - sinceCrack / BLAZE) * 2 / BLAZE; }
      if (sinceStrike === null) stroke += dt * (.8 + 1.2 * surge);
      spin += dt * (.25 + .9 * on); stir += dt * (.25 + .5 * on);
      blades += dt * (1.5 + (arming ? 6 + 9 * armed : 0) + 14 * killing); throb += dt * (arming ? 13 : 1.9);
      const heat = v.tiles.map(t => t.kind && !t.busy ? t.lit * dying : 0), layers = [sunk, lit, filling, flowing, over, ice];
      for (const l of layers) l.begin();
      turning(v); liquids(v, heat, dying, surge); flow(v, dying); pump(v, dying, surge); sphere(v, on, surge); waves(v); impellers(v); frozen(v); trapped(v);
      for (const l of layers) l.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the poison as liquid in a hose, the seconds, the grid's number and the icebreakers held. Low, it turns amber: nothing
       else here is. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      const w = W - 22 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, long = Math.max(10, w * clock.share), beat = clock.low && !still ? .7 + .3 * Math.sin(now * 9) : 1;
      hud.stretch(clock.low ? 'poisonLow' : 'poison', x + long / 2, y, long, 10, {a: beat});
      if (!still) for (let b = 0; b < 8; b++) { const u = frac(now * (.05 + .04 * hash(b, 1, 131)) + b / 8); if (u * w < long - 5) hud.put('bubble', x + 3 + u * w, y + (hash(b, 2, 131) - .5) * 3, {cell: 20, scale: .5 + .6 * hash(b, 3, 131), a: .9 * sstep(0, .04, u)}); }
      hud.glow(x + long - 4, y, 12, clock.low ? [255, 170, 70] : LIVE, .6 * beat);
      const row = 32 + .2 * GAUGE + 1;
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffc070' : '#d2ebff', clock.low ? '#c06000' : '#1c70e0');
      words.number.say(number, cx, row, '#b8d6f6');
      for (let i = 0; i < breakers.most; i++) hud.put('pick', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP, a: i < breakers.held ? 1 : .2});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff6a72'); else words.arming.hide();
    },

    /* The moments that throw drops and splinters, and a hose that has come up. */
    moment(e, {X, Y, cs, n, x0, y0, now, tiles, light, core}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() { landed[c] = now; },
        joined() { const {a, b, x, y} = e.link; if (light.has(b) && (a < 0 || light.has(a))) spray(x0 + x * cs, y0 + y * cs, 6, {speed: 70, col: [120, 200, 255], life: .35, size: .9, fall: 120}); },
        crept() { spray(X(c), Y(c), 8, {speed: 60, col: FROST, fall: 40}); },
        broke() { spray(X(c), Y(c), 22, {speed: 180, col: FROST, life: .5, fall: 300}); },
        cracked() { spray(x0 + (n + ENDS) * cs, core.y, 30, {speed: 230, col: [130, 205, 255], life: .8, fall: 160}); },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: [255, 30, 34], life: .8, size: 1.3, fall: 200}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* Hoses on their way: down, fading and going soft; round; up again. Rings run out where one goes under and where it breaks the
     surface, and bubbles rise while it is down. A faint shape stays in sight, so the eye can follow it. */
  function turning({tiles, X, Y, cs}) {
    tiles.forEach((t, i) => {
      if (!t.busy) return;
      const x = X(i), y = Y(i), h = sstep(0, 1, t.lift), deep = y + cs * .02 * h, o = {rot: facing(t), scale: 1 - .32 * h}, round = Math.sin(t.part * Math.PI);
      sunk.put(`hose:${t.kind}:shadow`, x + cs * .02, y + cs * .045, {...o, a: 1 - h}); sunk.put('deep:' + t.kind, x, deep, {...o, a: .85 * sstep(0, .5, h)}); sunk.put(`hose:${t.kind}:${t.rot % 4}`, x, deep, {...o, a: clamp(1 - h * 1.15)});
      sunk.put('skin', x, y, {a: .8 * h}); sunk.glow(x, y, cs * .5, BLUE, .14 * h);
      const out = t.owed ? t.lift : 1 - t.lift;   // 0 to 1 on its way down, and again on its way up
      sunk.put('ripple', x, y, {a: .8 * Math.sin(out * Math.PI), scale: .35 + .6 * out}); sunk.put('ripple', x, y, {a: .5 * round, scale: .15 + .5 * t.part}); sunk.put('ripple', x, y, {a: .4 * round, scale: .5 + .5 * t.part});
      for (let k = 0; k < 7; k++) {
        const a = hash(k, i, 97) * TAU + eased(t.part), r = (.1 + .26 * hash(k, i, 98)) * cs, f = frac(t.part + t.lift * .5 + k / 7);
        sunk.put('bubble', x + Math.cos(a) * r, y + Math.sin(a) * r - f * cs * .06, {scale: .2 + .5 * f * hash(k, i, 99), a: h * Math.sin(f * Math.PI)});
      }
    });
  }
  /* The liquid in the hoses: a full tile is a picture; the one being filled is drawn as far as the liquid has come, with a bright head. */
  function liquids(v, heat, dying, surge) {
    const {tiles, links, light, X, Y, cs, now, still} = v, beat = still ? .5 : .5 + .5 * Math.sin(now * 3.2);
    tiles.forEach((t, i) => {
      const a = heat[i], q = t.rot % 4, o = light.get(i);
      if (a <= 0) return;
      lit.put(`lamp:${tankOf(t)}:${t.kind}:${q}`, X(i), Y(i), {a: a * (.88 + .12 * beat), add: true}); lit.put('spill:' + t.kind, X(i), Y(i), {rot: q * QUARTER, a: a * (.7 + .3 * surge), add: true});
      if (!o || o.p >= 1 || o.p <= 0) lit.put('liquid:' + t.kind, X(i), Y(i), {rot: q * QUARTER, a});
    });
    const runs = [], long = 1 - 2 * FITTING;
    for (const [i, o] of light) {
      if (o.p <= 0 || o.p >= 1 || tiles[i].busy) continue;
      const outs = outsOf(o), square = outs.length > 1, front = FITTING + long * o.p, at = (to, u) => { const [x, y] = passage(o.from, to, square, u); return [X(i) + x * cs, Y(i) + y * cs]; };
      outs.forEach((to, j) => {
        const parts = square ? [...(j ? [] : [[FITTING, .5 - HUB]]), [.5 + HUB, 1 - FITTING]] : [[FITTING, 1 - FITTING]];   // not over the manifold; the arms of a T share the way in
        for (const [from, end] of parts) { const upTo = Math.min(end, front); if (upTo > from) runs.push(Array.from({length: 11}, (_, k) => at(to, lerp(from, upTo, k / 10)))); }
        if (!j || front > .5) flowing.glow(...at(to, front), cs * .27, PALE, .8 * dying);
      });
    }
    for (const [w, c, a] of [[.17, [10, 88, 255], .9], [.12, [70, 180, 255], .9], [.06, [234, 250, 255], 1]]) filling.draw(runs, w * .75 * cs, c, a * dying, false);
    for (const l of links) { const a = Math.min(l.a < 0 ? dying : heat[l.a], l.b < 0 ? dying : heat[l.b]); if (a > 0) sleeve(flowing, l, v, a); }
  }
  /* What shows it moving: bubbles and darker swirls carried along from tile to tile, out of sight while they pass under the fittings. */
  function flow({light, tiles, X, Y, cs}, dying) {
    if (dying <= 0) return;
    const steps = new Map();
    for (const [i, o] of light) {
      const step = o.parent >= 0 ? steps.get(o.parent) + 1 : 0, outs = outsOf(o), square = outs.length > 1;
      steps.set(i, step);
      if (o.p < 1 || tiles[i].busy) continue;
      for (let q = 0; q < BUBBLES; q++) {
        const u = run + q / BUBBLES - step, f = frac(u), id = Math.floor(u) * BUBBLES + q, seen = sstep(.13, .2, f) * sstep(.87, .8, f) * dying, off = (hash(id, 1, 101) - .5) * .085;
        if (seen > 0) outs.forEach((to, j) => {
          if (j && f < .5) return;   // the arms of a T share the way in
          const [x, y, dx, dy] = passage(o.from, to, square, f), px = X(i) + (x - dy * off) * cs, py = Y(i) + (y + dx * off) * cs;
          if (id % 2) flowing.glow(px, py, cs * .1, [0, 84, 230], .75 * seen);
          flowing.put('bubble', px, py, {scale: .2 + .3 * hash(id, 2, 101), a: seen});
        });
      }
    }
  }
  /* The entry point: a glass barrel, its piston pressing the liquid out. It stops for good when black ICE strikes. */
  function pump({x0, cs, now, still, entry, sinceStrike}, dying, surge) {
    const x = x0 - ENDS * cs, y = entry.y, u = frac(stroke), push = still ? .5 : u < .72 ? sstep(0, .72, u) : 1 - sstep(.72, 1, u), low = y + .29 * cs, top = y + lerp(.03 - STROKE, -.05, push) * cs, wide = 2 * BARREL * cs;
    flowing.put('barrel:shadow', x + cs * .02, y + cs * .05); flowing.stretch('barrelBack', x, y, wide, .58 * cs); flowing.stretch('column', x, (top + low) / 2, wide, low - top, {a: .2 + .8 * dying});
    if (!still) for (let k = 0; k < 5; k++) { const h = j => hash(k, j, 111), f = frac(now * (.35 + .2 * h(1)) + k / 5); flowing.put('bubble', x + (h(2) - .5) * wide * .65, lerp(y + .26 * cs, top + .06 * cs, f), {scale: .2 + .25 * h(3), a: dying * Math.sin(f * Math.PI)}); }
    flowing.put('piston', x, top); flowing.put('barrelGlass', x, y); flowing.put('barrel', x, y);
    flowing.glow(x, y + .1 * cs, cs * .5, LIVE, (.2 + .16 * Math.sin(push * Math.PI) + .2 * surge) * dying);
  }
  /* The core: six-sided plates asleep in a glass sphere of dark liquid. The line wakes it. */
  function sphere({cs, n, x0, now, still, core, sinceCrack}, on, surge) {
    const x = x0 + (n + ENDS) * cs, y = core.y, bob = still ? 0 : .012 * cs * Math.sin(now * 1.3), o = {rot: still ? 0 : spin, scale: 1 + (still ? 0 : .05 * on * Math.sin(now * 7) + .3 * Math.sin(clamp(sinceCrack / .5) * Math.PI))};
    flowing.put('cradle:shadow', x + cs * .02, y + cs * .05); flowing.put('sphereBack', x, y); flowing.glow(x, y, cs * .3, on > 0 ? LIVE : BLUE, .3 + .5 * on);
    flowing.put('plates', x, y + bob, o); flowing.put('platesLit', x, y + bob, {...o, a: on});
    if (!still) for (let k = 0; k < 6; k++) { const h = j => hash(k, j, 121), a = k * 2.4 + now * .8, r = (.17 + .07 * h(1)) * cs; flowing.put('bubble', x + Math.cos(a) * r, y + Math.sin(a) * r, {scale: .14 + .2 * h(2), a: (.35 + .65 * on) * Math.sin(frac(stir + k / 6) * Math.PI)}); }
    flowing.glow(x, y, cs * .24, PALE, .5 * on); flowing.put('sphereGlass', x, y); flowing.put('cradle', x, y); flowing.put('cradleLit', x, y, {a: on, add: true});
    flowing.glow(x, y, cs * (.85 + .6 * surge), LIVE, .42 * on + .3 * surge); flowing.glow(x, y, cs * .5, PALE, .8 * surge ** 2);
  }
  /* A ring runs out where a hose has come up, and each of its open ends lights up. When the core cracks, a wave runs from it
     through every tank. */
  function waves({tiles, X, Y, cells, cs, n, x0, core, now, still, sinceCrack}) {
    if (still) return;
    tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return;
      const x = X(i), y = Y(i), u = (now - landed[i]) / .45, w = (sinceCrack - Math.hypot(x - x0 - (n + ENDS) * cs, y - core.y) / cs / (n + 1) * .9) / .6;
      if (u < 1) {
        over.put('ripple', x, y, {a: .55 * (1 - u) ** 1.4, scale: .55 + .5 * u});
        for (const [bit, [dx, dy]] of Object.entries(SIDE)) if (cells[i].m & bit) over.glow(x + dx * .88 * cs, y + dy * .88 * cs, cs * (.12 + .12 * u), LIVE, .7 * (1 - u) ** 1.6);
      }
      if (w > 0 && w < 1) { const a = Math.sin(w * Math.PI); over.put('ripple', x, y, {a: .6 * a, scale: .45 + .6 * w}); over.glow(x, y, cs * .7, LIVE, .5 * a); }
    });
  }
  /* Black ICE: the impeller idles; as it arms it races and the red light swells; when it kills, it floods. */
  function impellers({tiles, X, Y, cs, still, armed, sinceArmed, sinceStrike}) {
    const power = armed < 1 ? armed : 0, strike = sinceStrike === null ? 0 : still ? 1 : clamp(sinceStrike / .2), jolt = still ? 0 : clamp(1 - sinceArmed / .4), step = TAU / VANES / VANE_STEPS;
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), turned = ((still ? .2 : blades) + i) / step, k = Math.floor(turned), u = turned - k, beat = still ? .5 : .5 + .5 * Math.sin(throb + i), hot = .5 + .18 * beat + .35 * power + .3 * jolt + strike;
      ice.glow(x, y, cs * .3, RED, .4 * hot);
      ice.put('vanes:' + k % VANE_STEPS, x, y, {rot: u * step}); ice.put('vanes:' + (k + 1) % VANE_STEPS, x, y, {rot: (u - 1) * step, a: u});   // between two of its pictures
      ice.put('port', x, y); ice.glow(x, y, cs * (.62 + .5 * strike), [200, 0, 6], .36 * hot); ice.glow(x, y, cs * .26, RED, .4 * (power * beat + strike));
    });
  }
  /* Locked ICE: the crystals grow in from the corners, crack while held, and break away one by one. */
  function frozen({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i);
      if (cells[i].lock) {
        const u = still ? 1 : sstep(0, 1, (now - t.lockAt) / .4), strain = h && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * h : 0;
        ice.put('rime', x, y, {a: u});
        for (let q = 0; q < 4; q++) {
          const rot = q * QUARTER, way = rot + 2.5 * QUARTER, far = cs * .3 * (1 - u), px = x + strain + Math.cos(way) * far, py = y + Math.sin(way) * far;
          ice.put('spikes:shadow', px + cs * .015, py + cs * .03, {rot, a: u}); ice.put('spikes:' + q, px, py, {rot, a: u});
        }
        ice.put('cracks', x + strain, y, {a: sstep(0, .75, h)});
      } else if (!still && now - t.brokeAt < .6) {
        const u = (now - t.brokeAt) / .6;
        ice.put('rime', x, y, {a: (1 - u) ** 3});
        for (let q = 0; q < 4; q++) SPIKES.forEach(([, , lean], k) => {
          const f = clamp((u - .25 * hash(k, q, 73)) / .75), far = cs * (1 - (1 - f) ** 2) * (.2 + .5 * hash(k, q, 71)), way = q * QUARTER + 2.5 * QUARTER + (lean - .785) * .9;
          ice.put('spike:' + k, x + Math.cos(way) * far, y + Math.sin(way) * far + cs * .25 * f * f, {a: (1 - f) ** 1.1, rot: q * QUARTER + (hash(k, q, 72) - .5) * 1.2 * f, scale: 1 - .2 * f});
        });
      }
      if (h > 0) putHold(ice, x, y, cs, h, breakers.held ? HOLD : NO_BREAKER);
    });
  }
  /* Bubbles that drift through the long window under the grid. */
  function trapped({x0, y0, n, cs, now, still}) {
    if (still) return;
    for (let k = 0; k < 9; k++) { const h = j => hash(k, j, 95), u = frac(now * (.03 + .02 * h(1)) + k / 9); over.put('bubble', x0 + (.4 + u * (n - .8)) * cs, y0 + (n + .275 + (h(2) - .5) * .05) * cs, {scale: .16 + .2 * h(3), a: .75 * Math.sqrt(Math.sin(u * Math.PI))}); }
  }
}

export const coolant = {strip: ['#0a1422', '#8fb6dc', '#2f86ff', '#e2f7ff'], turn: LOOK.turn.coolant, parts: PARTS, sheets, scene};
