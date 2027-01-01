/* Icebreaker theme "Neon city" (README 11.2): small circuit modules that rise off a lit well to turn, frosted glass tubes that fill with
   magenta gas, a sentinel whose red eye follows you for black ICE, blocks of cryo glass, a city at night over water behind. The
   pictures are made in parts.js and city.js; this file says which sheets they make (sheets) and what is drawn when (scene). Colours are
   bytes, lengths of parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, hash, lerp, makeMap, noise, paint, sdBox, shade, sstep, wash} from '../kit.js';
import {facing, holdColour, hot, lampOf, putTurned} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {along, evenly, liveRuns, outsOf} from '../line.js';
import {CANON} from '../motion.js';
import {LOOK} from '../../tuning.js';
import {AMBER, BEND, CYAN, FONT, LED, MAGENTA, PALE, PARTS, PIECES, RED, RES, caseOf, env, gaugeOf} from './parts.js';
import {CHEVRONS} from './arrow.js';
import {OVER, city, searchlight, tinted} from './city.js';

const ARROW = {idle: [110, 236, 255], lit: [255, 255, 255], against: [255, 150, 30]};
const ICE = [150, 230, 255], PINK = [255, 70, 180], SIGN = 'N E O N  R O W';
const GAUGE = 40;               // a unit of the gauge, in pixels
const LAMP = 48;                // a cell the icebreakers' lamps are drawn for, in pixels
const JACK = .34, VAULT = .33;  // how far outside the grid the jack socket and the vault sit
const WASH = [[0, 'rgba(60,170,230,.13)'], [.45, 'rgba(60,60,140,0)'], [1, 'rgba(130,30,150,.14)']];   // the light over the case: cyan to violet

/* ---- sheets: what depends on the screen and the grid ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['neon tiles', res].join(), make: pics => packParts(pics, res, {pick: LAMP * D, beam: Infinity})},
    {key: ['neon case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .5}), env), over = wash(pic, n, n, [-n / 2, -n / 2 - 1], [n / 2, n / 2 + 1], WASH);
      signOn(pic, n, res);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [0, 0, 6, .85 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'wash', pic: over, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['neon gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .4}), env)).c, res);
    }},
    {key: ['neon city', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H, list = [], add = (name, c) => list.push({name, pic: {c, w: 1, h: c.height / c.width}, u: Infinity});
      if (!pics.city || pics.city.size !== size) pics.city = {size, ...yield* city(W, H)};
      for (const [when, at] of [['', step], ['Before', step - 1]]) {
        const {sky, towers, water} = yield* tinted(pics.city, W, H, Math.max(0, at) / (LOOK.depthGrids - 1));
        add('sky' + when, sky); add('water' + when, water); towers.forEach((c, i) => add(`towers${when}:${i}`, c));
      }
      pics.city.depths.forEach((d, i) => add('glow:' + i, d.glow));
      return yield* pack(list);
    }},
  ];
};
/* The words on the case: thin blue glass, never as bright as the line. */
function signOn({c, w, h}, n, res) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `600 .17px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(150,232,255,.9)'; g.shadowColor = '#28b4f0';
  for (const halo of [.16, .07]) { g.shadowBlur = halo * res; g.fillText(SIGN, 0, -n / 2 - .27); }
}

/* ---- what is drawn when ---- */
function scene(brush) {
  const ground = brush.layer(0), rest = brush.layer(10), lit = brush.layer(20), glass = brush.strips(30), haze = brush.strips(31), metal = brush.layer(35),
    ice = brush.layer(40), ring = brush.strips(45), air = brush.layer(50), arrows = brush.layer(46), arrowsUp = brush.layer(51), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, more) => brush.words(80, {size, font: FONT, weight: 600, shadow: 9, ...more});
  const words = {clock: text(16), number: text(14), arming: text(15)};
  /* How far a module is up, 0 to 1, and where it and how large it is drawn for that; y: its tile's middle. */
  const raised = (t, y, cs) => { const h = sstep(0, 1, t.lift); return {h, y: y - cs * .15 * h, scale: 1 + .12 * h}; };
  const quarter = Math.PI / 2, look = t => t.kind + (t.look < .5 ? ':board' : ':alloy');
  let grid = null, struck = [], eyes = [], watched = {cell: -1, at: -99};   // what is remembered of this grid: see begin()
  let current = 0;   // how far the data has run, in tiles: added up, as its speed changes

  /* A module at rest or on its way round. The light stays put while it turns, so two pictures lit for either end are mixed. */
  const module = (layer, t, x, y, scale) => putTurned(layer, 'module:' + look(t), t, x, y, scale);
  /* The gold sleeve that closes round two glass ends. */
  function sleeve(layer, l, x0, y0, cs) {
    const u = sstep(0, 1, l.shut);
    layer.put(l.across ? 'sleeve:0' : 'sleeve:1', x0 + l.x * cs, y0 + l.y * cs, {rot: l.across ? 0 : quarter, a: u, scale: lerp(1.5, 1, u)});
  }
  /* A new grid: when each tube last was dark, where each eye looks, and the module last turned. */
  function begin({tiles, now}) {
    grid = tiles; struck = tiles.map(() => now - 9); eyes = tiles.map(() => [0, 0]); watched = {cell: -1, at: -99};
  }

  return {
    /* Behind the grid: the towers drift apart, one small step more violet every grid. */
    ground({W, H, now, still, deepening, sinceCrack}) {
      const time = still ? 0 : now, sea = H * .8, blaze = still ? 0 : clamp(1 - sinceCrack / 2.2);   // the finished grid lights the signs up
      const both = (name, place, w, h, at) => {
        const [x, y] = place;
        if (deepening < 1) ground.stretch(at === undefined ? name + 'Before' : `${name}Before:${at}`, x, y, w, h);
        ground.stretch(at === undefined ? name : `${name}:${at}`, x, y, w, h, {a: deepening});
      };
      ground.begin();
      both('sky', [W / 2, H / 2], W + 2, H + 2);
      for (const [px, pace, wide] of [[.3, .11, .1], [.74, -.083, .075]]) {   // searchlights
        const a = -quarter + .42 * Math.sin((still ? 5 : now) * pace + px * 9), long = H * .62;
        ground.stretch('beam', W * px + Math.cos(a) * long / 2, H * .5 + Math.sin(a) * long / 2, long * wide * 3, long, {rot: a + quarter, a: .5, add: true});
      }
      for (let i = 0; i < 3; i++) {
        const x = W / 2 + (still ? 0 : (3 + i * 5) * Math.sin(now * .085 + i * .25)), w = W + OVER;
        both('towers', [x, H / 2], w, H, i);
        ground.stretch('glow:' + i, x, H / 2, w, H, {a: .85, add: true}); ground.stretch('glow:' + i, x, H / 2, w, H, {a: .65 * blaze, add: true});
        if (i < 2) traffic(i, W, H, time);
      }
      both('water', [W / 2, (sea + H) / 2], W + 2, H - sea);
      for (const [px, py, r, a, pace, c] of [[.2, .3, .75, .11, .06, [120, 60, 190]], [.8, .24, .65, .1, .045, [40, 110, 190]], [.5, .8, .9, .14, .05, [170, 60, 170]]])   // drifting haze
        ground.glow(W * (px + (still ? 0 : .13 * Math.sin(now * pace + px * 9))), H * py, W * r, c, a, W * r * .3);
      if (!still) for (let k = 0; k < 14; k++)   // glints on the water
        ground.glow(W * hash(k, 1, 71), sea + (H - sea) * hash(k, 2, 71) * .8, 14, k % 3 ? CYAN : [255, 90, 200], .3 * Math.max(0, Math.sin(now * (.7 + hash(k, 3, 71)) + k * 2)), 1.6);
      ground.glow(W / 2, H * .5, W * 1.1, MAGENTA, .3 * blaze ** 2, H * .6);
      ground.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest({X, Y, cs, n, x0, y0, tiles, links, entry}) {
      rest.begin();
      const cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('well', X(i), Y(i)));
      tiles.forEach((t, i) => {
        if (t.busy) return;
        rest.put('under', X(i), Y(i) + cs * .015);
        if (t.kind) module(rest, t, X(i), Y(i)); else rest.put('pit', X(i), Y(i));
      });
      rest.put('wash', cx, cy);
      for (const l of links) sleeve(rest, l, x0, y0, cs);
      rest.put('jack', x0 - JACK * cs, entry.y);
      rest.end();
    },

    /* Everything that lights up or moves over it. */
    live(v, dt) {
      if (v.tiles !== grid) begin(v);
      const {now, still, sinceStrike, sinceCrack} = v;
      const dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.1) * (hash(Math.floor(now * 26), 1, 1) > .45 ? 1 : .15);
      const surge = still ? 0 : clamp(1 - sinceCrack / 1.2), hum = still ? 1 : .95 + .05 * noise(now * 24, 0, 2), power = v.tiles.map((t, i) => strikes(t, i, v) * hum * dying);
      lit.begin(); glass.begin(); haze.begin(); metal.begin(); ice.begin(); ring.begin(); air.begin();
      lamps(v, power, dying, surge); tubes(v, power, dying, surge); fittings(v, dying); pulses(v, dt, dying, surge); vault(v, hum * dying, surge);
      sentinels(v, dt); locked(v); lifted(v); oneWay(v);
      lit.end(); glass.end(); haze.end(); metal.end(); ice.end(); ring.end(); air.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the poison as a tube that empties, the seconds, the grid's number and the icebreakers held. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      const w = W - 20 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, end = x + Math.max(4.1, w * clock.share - 4) + 4, col = clock.low ? [255, 150, 40] : CYAN;
      const beat = clock.low && !still ? .7 + .3 * Math.sin(now * 9) : 1;
      for (const [thick, a, c] of [[11, .2, col], [7, .5, col], [3, .85, hot(col, .4)]]) hud.tube(x + 4 - thick / 2, end - 4 + thick / 2, y, thick, c, a * beat);
      hud.glow(end - 4, y, 10, col, .8 * beat);
      const row = 32 + .2 * GAUGE + 1;
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffc27a' : '#b8f3ff', clock.low ? '#ff8a20' : '#20a8e0');
      words.number.say(number, cx, row, '#cfd0f2', '#5a4ad0');
      for (let i = 0; i < breakers.most; i++) {
        const hx = W - 6 - 1.12 * GAUGE + (i - 1) * 18, on = lampOf(breakers, i, 0);
        hud.put('pick', hx, row, {cell: LAMP, a: .4 + .6 * on});
        if (on) { hud.glow(hx, row, 13, CYAN, .6 * on); hud.glow(hx, row, 3.4, [220, 250, 255], .95 * on, 7); }
      }
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff6a58'); else words.arming.hide();
    },

    /* The moments that throw sparks. */
    moment(e, {X, Y, cs, n, x0, y0, tiles, light, core}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) spray(X(c) + a * cs * .47, Y(c) + b * cs * .47, 4, {speed: 85, col: CYAN, life: .24, size: .7, dir: Math.atan2(b, a) + quarter, fan: 5, fall: 0}); },
        joined() { const {a, b, x, y} = e.link; if (light.has(b) && (a < 0 || light.has(a))) spray(x0 + x * cs, y0 + y * cs, 9, {speed: 100, col: PINK, life: .36}); },
        crept() { spray(X(c), Y(c), 14, {speed: 110, col: ICE, fall: 0}); },
        broke() { spray(X(c), Y(c), 34, {speed: 210, col: ICE, life: .6}); },
        cracked() {
          const x = x0 + (n + VAULT) * cs;
          spray(x, core.y, 34, {speed: 240, col: [255, 80, 190], life: .8, fall: 60}); spray(x, core.y, 18, {speed: 200, col: CYAN, life: .8, fall: 60});
          for (const i of light.keys()) spray(X(i), Y(i), 4, {speed: 90, col: PINK, life: .5, fall: -80});
        },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 46, {speed: 270, col: [255, 60, 40], life: .8, size: 1.2, fall: 60}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* Air traffic between the towers, in two lanes for each of the far depths. */
  function traffic(depth, W, H, time) {
    const span = W + 60, size = 1 + depth;
    for (let k = 0; k < 9; k++) {
      const way = (k + depth) % 2 ? 1 : -1, gone = (hash(k, depth, 5) * span + time * (9 + 8 * depth) * (.8 + .5 * hash(k, depth, 3))) % span, x = way > 0 ? gone - 30 : W + 30 - gone;
      const y = H * (.185 + .05 * depth + (way > 0 ? .022 : 0) + .012 * hash(k, depth, 7)) + 2 * Math.sin(gone * .03), c = way > 0 ? [255, 214, 150] : [120, 225, 255];
      ground.glow(x, y, 2 + 3 * size, c, .55); ground.glow(x - way * 6, y, 7 + 4 * size, c, .22, 1.6); ground.glow(x, y, 1.1 + .5 * size, [255, 250, 240], .95);
    }
  }
  /* How well a tube burns, 0 to 1: the gas strikes with a stutter as the light arrives. */
  function strikes(t, i, {now, still}) {
    if (t.lit < .05) struck[i] = now;
    if (t.lit <= 0) return 0;
    const u = now - struck[i];
    return still || u > .3 || hash(Math.floor(now * 34), i, 5) <= u * 2.6 + .25 ? 1 : .35;
  }
  /* The modules' small lamps, the metal lit by its own line, and the jack, which always has gas behind it. */
  function lamps({tiles, X, Y, x0, cs, now, still, entry}, power, dying, surge) {
    tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return;
      const [a, b] = LED[t.kind], q = t.rot % 4, [lx, ly] = [[a, b], [-b, a], [-a, -b], [b, -a]][q], blink = still ? .5 : Math.sin(now * (1 + 2 * t.look) + t.look * 40) > .2 ? .8 : .22;
      lit.glow(X(i) + lx * cs, Y(i) + ly * cs, cs * .085, CYAN, blink);
      if (t.lit <= 0) return;
      lit.put('lamp:' + look(t), X(i), Y(i), {rot: q * quarter, a: t.lit * power[i], add: true});
      lit.put('spill:' + t.kind, X(i), Y(i), {rot: q * quarter, a: t.lit * power[i] * (.4 + .3 * surge), add: true});
    });
    const jx = x0 - JACK * cs, beat = (still ? .8 : .75 + .25 * Math.sin(now * 3.1)) * dying;
    lit.put('jackLit', jx, entry.y, {a: .8 * beat, add: true}); lit.glow(jx - .05 * cs, entry.y, cs * .3, MAGENTA, .6 * beat); lit.glow(jx - .05 * cs, entry.y, cs * .09, PALE, .9 * beat);
  }
  /* The gas: a full tube of colour with a pale heart laid over the glass, then its glow in the air. Added light alone would turn the pale
     glass white. */
  function tubes(v, power, dying, surge) {
    const {cs, n, x0, light, entry, core} = v, runs = liveRuns(light, v, BEND);
    if (!runs.length || dying <= 0) return;
    const dim = runs.filter(r => power[r.cell] < .5 * dying), full = runs.filter(r => !dim.includes(r)), wide = w => w * .65 * cs;
    full.unshift([[x0 - .08 * cs, entry.y], [x0, entry.y]]);
    if (core.lit > 0) full.push([[x0 + n * cs, core.y], [x0 + (n + .1) * cs, core.y]]);
    glass.draw(dim, wide(.1), [150, 0, 84], .8 * dying, false);
    for (const [w, c, a] of [[.112, [214, 0, 118], 1], [.086, [255, 26, 150], 1], [.05, [255, 118, 200], .9], [.024, [255, 236, 248], 1]]) glass.draw(full, wide(w), c, a * dying, false);
    for (const [w, a] of [[.42, .05], [.3, .08], [.2, .12]]) haze.draw(full, wide(w * (1 + .4 * surge)), MAGENTA, a * (1 + surge) * dying);
  }
  /* The metal in front of the light: collars and sleeves. */
  function fittings({tiles, links, X, Y, x0, y0, cs}, dying) {
    tiles.forEach((t, i) => { if (t.lit > 0 && t.kind && !t.busy) putTurned(metal, 'collar:' + t.kind, t, X(i), Y(i)); });
    const share = i => i < 0 ? 1 : tiles[i].lit;
    for (const l of links) {
      const a = Math.min(share(l.a), share(l.b)) * l.shut;
      if (a <= 0) continue;
      sleeve(metal, l, x0, y0, cs); metal.glow(x0 + l.x * cs, y0 + l.y * cs, cs * .13, MAGENTA, .55 * a * dying);
    }
  }
  /* Packets of data that run down the line, tile after tile. */
  function pulses({light, X, Y, cs, still}, dt, dying, surge) {
    if (still) return;
    current += dt * (4.5 + 5 * surge);
    const steps = new Map(), gap = surge > 0 ? 2 : 6;
    for (const [i, o] of light) {
      const step = o.parent >= 0 ? steps.get(o.parent) + 1 : 0;
      steps.set(i, step);
      const u = ((current - step) % gap + gap) % gap, outs = outsOf(o);
      if (o.p < 1 || u >= 1) continue;
      for (const b of outs) {
        const [x, y] = along(o.from, b, outs.length > 1 ? 0 : BEND, u);
        metal.glow(X(i) + x * cs, Y(i) + y * cs, cs * .3, [255, 90, 190], .55 * dying); metal.glow(X(i) + x * cs, Y(i) + y * cs, cs * .1, PALE, dying);
      }
    }
  }
  /* The vault: its two leaves slide apart when the line reaches it, and as it cracks squares of light run over the case, like a sign
     switching on. */
  function vault({cs, n, x0, X, Y, tiles, core, now, still, sinceCrack}, a, surge) {
    const x = x0 + (n + VAULT) * cs, y = core.y, open = sstep(0, 1, core.lit);
    metal.put('behind', x, y); metal.put('gas', x, y, {a: open * a});
    if (open > 0) {
      for (let k = 0; k < 5; k++) metal.glow(x, y + ((k / 5 + (still ? 0 : now * .5)) % 1 - .5) * cs * .4, cs * .2, PALE, .5 * open * a, cs * .02);
      metal.glow(x, y, cs * .17, PALE, open * a);
    }
    metal.put('leaf:0', x, y - open * cs * .165); metal.put('leaf:2', x, y + open * cs * .165, {rot: Math.PI});
    metal.put('vault', x, y); metal.put('vaultLit', x, y, {a: open * a, add: true});
    if (!still) metal.glow(x + Math.cos(now * 1.4) * cs * .222, y + Math.sin(now * 1.4) * cs * .222, cs * .1, CYAN, .8);
    metal.glow(x, y, cs * (.7 + .5 * surge), MAGENTA, .6 * open * a);
    if (still || sinceCrack > 1.1) return;
    tiles.forEach((t, i) => {
      const far = Math.max(Math.abs(X(i) - x), Math.abs(Y(i) - y)) / cs / (n + 1), u = (sinceCrack / .8 - far * 1.1) / .4;
      if (u > 0 && u < 1) metal.glow(X(i), Y(i), cs * .75, (i + Math.floor(i / n)) % 2 ? CYAN : MAGENTA, .5 * Math.sin(u * Math.PI));
    });
  }
  /* Black ICE: spikes that reach out while it arms, and an eye that wanders, or watches the module you turn. */
  function sentinels({tiles, X, Y, cs, now, still, armed, sinceArmed, sinceStrike}, dt) {
    const arming = armed < 1, power = arming ? armed : 0, beat = still ? .7 : .5 + .5 * Math.sin(now * (arming ? 14 : 2.4)), strike = sinceStrike === null ? 0 : still ? 1 : clamp(1 - sinceStrike / 1.5);
    const red = clamp(.6 + .15 * beat + (arming ? .15 + .2 * beat : 0) + (still ? 0 : clamp(1 - sinceArmed / .5) * .4) + strike), turning = tiles.findIndex(t => t.busy);
    if (turning >= 0) watched = {cell: turning, at: now};
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), glance = Math.floor(now / 1.9 + i * .37), watching = watched.at > now - 1.4;
      const way = watching ? Math.atan2(Y(watched.cell) - y, X(watched.cell) - x) : hash(glance, i, 3) * TAU, far = still ? 0 : watching ? .036 : hash(glance, i, 4) * .032;
      const eye = eyes[i], follow = 1 - Math.exp(-dt * 13);
      eye[0] += (Math.cos(way) * far - eye[0]) * follow; eye[1] += (Math.sin(way) * far - eye[1]) * follow;
      const ex = x + eye[0] * cs, ey = y + eye[1] * cs, scale = still ? 1 : .93 + .025 * Math.sin(now * 1.7 + i) + .12 * power + .1 * strike, rot = still ? 0 : .12 * Math.sin(now * .6 + i) + (arming ? .05 * Math.sin(now * 41) : 0);
      ice.put('dusk', x, y, {a: .8}); ice.put('pitRed', x, y, {a: red, add: true});
      ice.put('spikes', x, y, {scale, rot}); ice.put('spikesRed', x, y, {scale, rot, a: .5 + .5 * red, add: true});
      ice.put('head', x, y); ice.put('iris', ex, ey, {scale: .92 + .14 * power}); ice.put('headRed', x, y, {a: .55 * red, add: true}); ice.put('wet', x, y, {a: .8});
      ice.glow(x, y, cs * (.55 + .2 * power + .5 * strike), [205, 0, 4], (.2 + .22 * power + .3 * strike) * red); ice.glow(ex, ey, cs * .2, RED, .35 * red);
    });
  }
  /* Locked ICE: a block of cryo glass that grows from its pieces, cracks while held and flies apart. */
  function locked({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    const pieces = (x, y, u, a) => PIECES.forEach(([px, py], k) => {   // u: how far apart, 0 to 1
      const d = u * cs * (1.1 + hash(k, 4, 4)) * 2;
      ice.put('splinter:' + k, x + px * d, y + py * d + u * u * cs * .3, {a, rot: (hash(k, 5, 4) - .5) * 2.4 * u, scale: 1 - .25 * u});
    });
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i);
      if (cells[i].lock) {
        const shake = h && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .035 * h : 0;
        ice.put('cryo', x + shake, y); if (h) ice.put('cracks', x + shake, y, {a: .25 + .75 * h});
        if (!still) glint(x, y, cs, (now * .22 + hash(i, 1, 9)) % 1 / .3);
      } else if (!still && now - t.brokeAt < .5) { const u = (now - t.brokeAt) / .5; pieces(x, y, 1 - (1 - u) ** 2, (1 - u) ** 1.5); }
      if (h > 0) {   // how far the hold has come; amber if there is nothing to pay with
        const points = [];
        for (let k = 0, last = Math.ceil(48 * h); k <= last; k++) { const a = -quarter + TAU * Math.min(h, k / 48); points.push([x + Math.cos(a) * cs * .7, y + Math.sin(a) * cs * .7]); }
        for (const [w, a] of [[.18, .16], [.1, .35], [.04, 1]]) ring.draw([points], w * .78 * cs, holdColour(breakers, [120, 232, 255], AMBER), a);
      }
    });
  }
  /* A band of light that slides over the glass, u 0 to 1; only as long as the block is wide there. */
  function glint(x, y, cs, u) {
    if (u >= 1) return;
    const rot = -.6, off = (u - .5) * 1.8, cx = -Math.sin(rot) * off, cy = Math.cos(rot) * off, dx = Math.cos(rot), dy = Math.sin(rot), half = .47;
    const xs = [(-half - cx) / dx, (half - cx) / dx], ys = [(half - cy) / dy, (-half - cy) / dy], from = Math.max(xs[0], ys[0]), to = Math.min(xs[1], ys[1]);
    if (to > from) ice.stretch('glow', x + (cx + dx * (from + to) / 2) * cs, y + (cy + dy * (from + to) / 2) * cs, (to - from) * cs, .2 * cs, {rot, a: .26, add: true, col: [170, 230, 255]});
  }
  /* One-way tiles: chevrons along the tube, the way the line may pass, turning with their module. Cyan, white once the line runs through, and orange where
     it has come against them. */
  function oneWay({tiles, X, Y, cs, now, still}) {
    arrows.begin(); arrowsUp.begin();
    tiles.forEach((t, i) => {
      if (!t.out) return;
      const {h, y, scale} = raised(t, Y(i), cs), rot = facing(t), c = Math.cos(rot), s = Math.sin(rot), from = [1, 2, 4, 8].find(b => b !== t.out && CANON[t.kind] & b);
      const layer = t.busy ? arrowsUp : arrows, stopped = t.against === null || h > 0 ? 0 : t.against < 0 ? 1 : tiles[t.against].lit, col = ARROW[stopped > .5 ? 'against' : t.lit > .5 ? 'lit' : 'idle'];
      CHEVRONS.forEach((u, k) => {
        const [px, py, dx, dy] = evenly(from, t.out, BEND, u), at = [X(i) + (px * c - py * s) * cs * scale, y + (px * s + py * c) * cs * scale], lie = {rot: rot + Math.atan2(dy, dx), scale};
        const beat = still ? 1 : stopped > .5 ? .85 + .15 * Math.sin(now * 9) : .8 + .2 * Math.sin(now * 4 - k * 1.3);   // it runs along the arrow; stopped, all three blink at once
        layer.put('chevronDark', ...at, lie); layer.put('chevronGlow', ...at, {...lie, col, a: beat, add: true}); layer.put('chevron', ...at, {...lie, col, a: .5 + .5 * beat});
      });
    });
    arrows.end(); arrowsUp.end();
  }
  /* Modules in the air, over everything, each over the light of its well and thick enough to show its side. */
  function lifted({tiles, X, Y, cs}) {
    const up = tiles.map((t, i) => i).filter(i => tiles[i].busy);
    for (const i of up) air.glow(X(i), Y(i) + .06 * cs, cs * .85, CYAN, .5 * raised(tiles[i], 0, cs).h);
    for (const i of up) {
      const t = tiles[i], x = X(i), {h, y, scale} = raised(t, Y(i), cs), rot = facing(t);
      air.put('shadow', x, Y(i) + cs * .1 * h, {a: .3 + .3 * h});
      for (let k = 0; k < 7; k++) air.put(k ? 'side' : 'sideLit', x, y + cs * .085 * h * (1 - k / 7), {rot, scale});
      module(air, t, x, y, scale);
    }
  }
}

export const neon = {turn: LOOK.turn.neon, shard: [90, 232, 255], ice: ICE, parts: [...PARTS, searchlight], sheets, scene};
