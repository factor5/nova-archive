/* Icebreaker theme "Biomech" (README 11.2): plates of bone and cartilage held by tendons in a metal frame, a spine whose fluid glows
   yellow-green, shells of old bone, a red eye behind claws, a heart and a honeycomb sac, a ribbed hall in fog behind. The pictures are
   made in parts.js and hall.js; this file says which sheets they make (sheets) and what is drawn when (scene). Colours are bytes,
   lengths of parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, frac, hash, lerp, makeMap, paint, sdBox, shade, sstep, wash} from '../kit.js';
import {eased, facing, holdColour, lampOf, putHold, putWrung} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {along, liveRuns, outsOf} from '../line.js';
import {LOOK} from '../../tuning.js';
import {BASE, BEND, CLAWS, FONT, LIVE, MIST, PALE, PARTS, RED, RES, SHELL, caseOf, env, gaugeOf} from './parts.js';
import {putSpikes, putStone} from './brittle.js';
import {HALL_END, fogOf, hall, tinted} from './hall.js';

const SIGN = [...'HOST BODY'].join('\u2009\u200a');
const DUST = [190, 200, 235], HOLD = [175, 208, 255], ORANGE = [255, 150, 74];
const GAUGE = 40;               // a unit of the gauge, in pixels
const LAMP = 50;                // a cell the icebreakers' lamps are drawn for, in pixels
const HEART = .34, SAC = .33;   // how far outside the grid the heart and the sac sit
const QUARTER = TAU / 4;
const DARK = {from: .4, col: [18, 4, 30], a: .34};   // the dark end of the light over the case
const SHADE = [[0, 'rgba(160,185,240,.15)'], [DARK.from, 'rgba(110,100,150,0)'], [1, `rgba(${DARK.col},${DARK.a})`]];   // that light: cold above, dark below
const shadeLine = n => [[-n / 2, -n / 2 - 1], [n * .2, n / 2 + 1]];   // where it starts and ends, in cells from the middle of a grid of n
const GROWTHS = [   // far to near: where it hangs upright and on a phone on its side (shares of the play area), its size, its own time
  {tall: [.5, .3], side: [.5, .3], size: .2, late: 0, a: .5},
  {tall: [.17, .225], side: [.1, .36], size: .27, late: 2.4, a: .7},
  {tall: [.84, .25], side: [.9, .34], size: .33, late: 4.6, a: .9},
];

/* ---- sheets: what depends on the screen and the grid ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['biomech tiles', res].join(), make: pics => packParts(pics, res, {pick: LAMP * D, cap: Infinity, capSac: Infinity, bead: 20, fluid: Infinity})},
    {key: ['biomech case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .8}), env), over = wash(pic, n, n, ...shadeLine(n), SHADE);
      signOn(pic, n, res);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [2, 0, 6, .9 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'wash', pic: over, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['biomech gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .6}), env)).c, res);
    }},
    {key: ['biomech hall', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H, list = [];
      if (!pics.hall || pics.hall.size !== size) pics.hall = {size, picture: yield* hall(W, H)};
      for (const [name, at] of [['hall', step], ['hallBefore', step - 1]]) {
        const c = tinted(pics.hall.picture, Math.max(0, at) / (LOOK.depthGrids - 1));
        list.push({name, pic: {c, w: 1, h: c.height / c.width}, u: Infinity});
        yield;
      }
      return yield* pack(list);
    }},
  ];
};
/* The words on the case, in pale bone. */
function signOn({c, w, h}, n, res) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `400 .16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(222,212,190,.85)'; g.shadowColor = '#7f9ad8'; g.shadowBlur = .1 * res;
  g.fillText(SIGN, 0, -n / 2 - .27);
}

/* ---- what is drawn when ---- */
function scene(brush) {
  const ground = brush.layer(0), rest = brush.layer(10), breathing = brush.layer(12), over = brush.layer(14), lit = brush.layer(20), fluid = brush.strips(30), haze = brush.strips(31), front = brush.layer(35),
    ice = brush.layer(40), hauled = brush.layer(50), wrung = brush.bent(51), marks = brush.layer(55), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, weight = 400) => brush.words(80, {size, font: FONT, weight, shadow: 7});
  const words = {clock: text(17), number: text(14), arming: text(15, 700)};
  const look = t => t.kind + (t.look < .5 ? ':ribs' : ':pores');
  let grid = null, settled = [], eyes = [], spikes = [];   // when each plate last settled, where each eye looks, and how far a brittle plate's spikes are out, in spikes: see begin()
  let beats = 0;                              // how often the heart has beaten: added up, as its speed changes

  /* A picture of tile t that is not on its way round, lit for the way it lies. */
  const lying = (layer, name, t, x, y, more) => layer.put(`${name}:${t.rot % 4}`, x, y, {rot: facing(t), ...more});
  /* Four strands of muscle from the knuckles to a plate. They haul it round (u, 0 to 1 of a quarter), let go and take the next hold. */
  function tendons(layer, x, y, cs, u = 0, lift = 0) {
    const hold = u < .62 ? eased(u / .62) * .62 : .62 * (1 - sstep(.62, 1, u)), pull = Math.sin(u * Math.PI), r = (.5 - .06 * pull) * cs, thick = cs * .2 * (1 + .5 * lift + .3 * pull);
    for (let k = 0; k < 4; k++) {
      const a = (k + .5) * QUARTER, b = a + hold * QUARTER, ax = Math.cos(a) * .665 * cs, ay = Math.sin(a) * .665 * cs, bx = Math.cos(b) * r, by = Math.sin(b) * r;
      layer.stretch('strand', x + (ax + bx) / 2, y + (ay + by) / 2, Math.hypot(bx - ax, by - ay), thick, {rot: Math.atan2(by - ay, bx - ax)});
    }
  }
  /* The ring of cartilage that grows where two spines meet. */
  function joint(layer, l, {x0, y0, cs}, light = 0) {
    if (l.shut <= 0) return;
    const u = sstep(0, 1, l.shut), q = l.across ? 0 : 1, x = x0 + l.x * cs, y = y0 + l.y * cs, o = {rot: q * QUARTER, scale: lerp(.45, 1, u) + .16 * Math.sin(u * Math.PI)};
    layer.put('joint:' + q, x, y, {...o, a: u});
    layer.put('jointLit', x, y, {...o, a: u * light, add: true});
  }
  function begin({tiles, cells, now}) { grid = tiles; settled = tiles.map(() => now - 9); eyes = tiles.map(() => [0, 0]); spikes = cells.map(c => c.left ?? 0); }

  return {
    /* Behind the grid: growths drift in the hall's fog, one small step more violet every grid. */
    ground({W, H, now, still, depth, deepening, sinceCrack}) {
      const t = still ? 4 : now, fog = fogOf(depth), blaze = still ? 0 : clamp(1 - sinceCrack / 2.4), S = Math.min(W, H * .62), end = H * HALL_END;
      ground.begin();
      if (deepening < 1) ground.stretch('hallBefore', W / 2, H / 2, W, H);
      ground.stretch('hall', W / 2, H / 2, W, H, {a: deepening});
      ground.glow(W / 2, end, S * .5, fog, .12 + .03 * Math.sin(t * .5), S * .3);
      GROWTHS.forEach((g, i) => {
        const [px, py] = W > H ? g.side : g.tall;
        growth(W * px + S * .02 * Math.sin(t * .21 + g.late), H * py + S * .018 * Math.sin(t * .43 + g.late), S * g.size, t, g, blaze);
        if (i < 2) ground.glow(W * (.5 + .2 * Math.sin(t * .05 + i)), end + S * .06, S * .75, fog, .13, S * .22);   // fog between them
      });
      for (const [px, py, r, a, pace] of [[.2, .36, .8, .07, .06], [.85, .5, .7, .06, .045], [.5, .9, .9, .1, .05]])
        ground.glow(W * (px + .14 * Math.sin(t * pace + px * 9)), H * (py + .02 * Math.sin(t * pace * 1.7)), W * r, fog, a, S * r * .3);
      const lit = DUST.map((c, i) => Math.round(lerp(c, LIVE[i], blaze)));
      for (let k = 0; k < 26; k++) {   // dust, half of which lights up as the core cracks
        const z = .4 + hash(k, 3, 8), x = frac(hash(k, 1, 8) + t * .006 * z + .02 * Math.sin(t * .3 + k)) * W, y = frac(hash(k, 2, 8) - t * .011 * z) * H;
        ground.glow(x, y, 1.6 + 2.6 * z * z, k % 2 ? lit : DUST, (.3 + .3 * Math.sin(t * .8 + k * 2)) * .8 + .4 * blaze);
      }
      ground.glow(W / 2, H * .4, W * 1.1, LIVE, .2 * blaze ** 2, H * .5);
      ground.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest(v) {
      const {X, Y, cs, n, x0, y0, tiles, links, entry, core} = v, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.begin(); over.begin();
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('well', X(i), Y(i)));
      tiles.forEach((t, i) => { if (!t.busy) tendons(rest, X(i), Y(i), cs); });
      tiles.forEach((t, i) => {
        if (t.busy) return;
        rest.put('under', X(i), Y(i) + cs * .02);
        if (t.kind) lying(rest, 'plate:' + look(t), t, X(i), Y(i)); else rest.put('den', X(i), Y(i));
      });
      over.put('wash', cx, cy);   // over the plates that breathe too
      for (const l of links) joint(over, l, v);
      over.put('under', x0 - HEART * cs, entry.y, {scale: .74, a: .55}); over.put('under', x0 + (n + SAC) * cs, core.y, {scale: .74, a: .55});
      rest.end(); over.end();
    },

    /* Everything that lights up or moves over it. */
    live(v, dt) {
      if (v.tiles !== grid) begin(v);
      const {still, sinceStrike, sinceCrack} = v, dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.3) ** 1.5, surge = still ? 0 : clamp(1 - sinceCrack / 1.5);
      beats += dt * (1.05 + .85 * surge);
      const at = frac(beats), beat = still ? .3 : knock(at, .12, .07) + .6 * knock(at, .34, .08), breath = v.tiles.map((t, i) => breathOf(t, i, v));
      const layers = [breathing, lit, fluid, haze, front, ice, hauled, wrung, marks];
      for (const l of layers) l.begin();
      plates(v, breath, beat, dying, surge); line(v, dying, surge); bones(v, breath, dying); pulses(v, dying); heart(v, beat, dying); sac(v, dying, surge);
      dens(v, dt); brittle(v, dt); shells(v); puffs(v); turning(v);
      for (const l of layers) l.end();
      sparks.begin(); spores(v, surge); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the poison as misty fluid with bubbles, the seconds, the grid's number and the icebreakers held. Low, it turns orange:
       yellow-green is the line's and red is black ICE's. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      const w = W - 22 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, long = Math.max(4, w * clock.share), col = clock.low ? ORANGE : [138, 182, 240], beat = clock.low && !still ? .65 + .35 * Math.sin(now * 9) : 1;
      hud.stretch('fluid', x + long / 2, y, long, 9, {a: beat, add: true, col});
      if (!still) for (let k = 0; k < 7; k++) hud.glow(x + frac(hash(k, 1, 2) + now * 7 / w) * long, y + 1.4 * Math.sin(now * 2 + k), 2.6, [225, 236, 255], .6 * beat);
      hud.glow(x + long - 3, y, 8, [215, 230, 255], .8 * beat);
      const row = 32 + .2 * GAUGE + 1;
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffc08c' : '#e2eaff', '#3a4f80');
      words.number.say(number, cx, row, '#dcd2bd');
      for (let i = 0; i < breakers.most; i++) hud.put('pick', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP, a: lampOf(breakers, i, .18)});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff7262'); else words.arming.hide();
    },

    /* The moments that throw drops and splinters, and a plate that settles. */
    moment(e, {X, Y, cs, n, x0, y0, now, tiles, light, core}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() { settled[c] = now; },
        joined() { const {a, b, x, y} = e.link; if (light.has(b) && (a < 0 || light.has(a))) spray(x0 + x * cs, y0 + y * cs, 6, {speed: 70, col: LIVE, size: .9, fall: 160}); },
        crept() { spray(X(c), Y(c), 8, {speed: 80, col: [215, 205, 180], fall: 200}); },
        broke() { spray(X(c), Y(c), 26, {speed: 190, col: [225, 214, 188], life: .55, fall: 320}); },
        snapped() { spray(X(c), Y(c) - cs * .38, 9, {speed: 130, col: [235, 224, 196], life: .5, fall: 420}); },
        freed() { spray(X(c), Y(c), 30, {speed: 180, col: [205, 200, 188], life: .55, fall: 360}); },
        cracked() { spray(x0 + (n + SAC) * cs, core.y, 26, {speed: 200, col: LIVE, life: .8, fall: 120}); },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: [255, 40, 24], life: .8, size: 1.3, fall: 300}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* A growth, S pixels a cell: tendrils of beads that sway, the honeycomb, and the cap that opens and closes like a bell. */
  function growth(x, y, S, t, {late, a}, blaze) {
    const bell = Math.sin(t * .9 + late), wide = 1 + .035 * bell, BEADS = 26;
    for (let k = 0; k < 7; k++) {
      const u = (k - 3) / 3, long = S * (.95 + .5 * hash(k, 1, 4 + Math.floor(late)));
      for (let j = 0; j < BEADS; j++) {
        const v = j / BEADS, sway = Math.sin(t * .8 + late + k * 1.3 - v * 3.2) * .1 * v + Math.sin(t * .37 + k) * .06 * v, size = 2 * S * (.034 * (1 - v) ** .7 + .007) * (j % 2 ? 1 : .82);
        ground.stretch('bead', x + S * (u * .33 * wide * (1 - .25 * v) + sway), y + long * v * .9 + S * .02, size, size, {a});
      }
    }
    const squeezed = (name, w, h, dy, k) => ground.stretch(name, x, y + dy * S, w * S * k, h * S / k, {a});
    squeezed('capSac', .8, .7, .1, 1 + .02 * bell);
    ground.glow(x, y + S * .13, S * .36, LIVE, a * (.2 + .06 * bell + .5 * blaze));
    squeezed('cap', 1.04, .7, -.1, wide);
  }
  /* One of the heart's two knocks: 0 to 1 at a point of its beat. */
  function knock(at, when, long) { return Math.exp(-(((at - when) / long) ** 2)); }
  /* How much larger a plate is for a moment: it breathes out as it settles, and all of them do, one after another from the core, when
     the grid cracks. */
  function breathOf(t, i, {X, Y, cs, n, x0, core, now, still, sinceCrack}) {
    if (still || !t.kind || t.busy) return 0;
    const u = (now - settled[i]) / .42, far = Math.hypot(X(i) - x0 - (n + SAC) * cs, Y(i) - core.y) / cs / (n + 1), w = clamp((sinceCrack / .95 - far) / .35);
    return (u < 1 ? .088 * Math.sin(u * Math.PI) * (1 - u) : 0) + .05 * Math.sin(w * Math.PI);
  }
  /* Plates that breathe, the mist in their openings, and the live line's light on the bone. */
  function plates({tiles, X, Y, now, still}, breath, beat, dying, surge) {
    tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return;
      const x = X(i), y = Y(i), rot = facing(t), scale = 1 + breath[i], a = t.lit * dying;
      if (breath[i] > .001) lying(breathing, 'plate:' + look(t), t, x, y, {scale});
      if (t.look >= .5) lit.put('pore:' + t.kind, x, y, {rot, scale, a: (still ? .5 : .5 + .26 * Math.sin(now * 1.1 + t.look * 40)) + 5 * breath[i], add: true});
      lit.put('lamp:' + look(t), x, y, {rot, scale, a: a * (.86 + .14 * beat), add: true});
      lit.put('spill:' + t.kind, x, y, {rot, a: a * (.42 + .3 * surge), add: true});
    });
  }
  /* The fluid, laid over the skin between the vertebrae, then a little of its light in the air. */
  function line(v, dying, surge) {
    const {cs, n, x0, light, entry, core} = v, runs = liveRuns(light, v, BEND), wide = w => w * .72 * cs;
    if (!runs.length || dying <= 0) return;
    runs.unshift([[x0 - .1 * cs, entry.y], [x0, entry.y]]);
    if (core.lit > 0) runs.push([[x0 + n * cs, core.y], [x0 + (n + .1) * cs, core.y]]);
    for (const [w, c, a] of [[.165, [70, 96, 0], .9], [.14, [120, 162, 0], 1], [.105, [168, 214, 10], 1], [.066, [206, 242, 60], .9], [.028, [242, 255, 176], .9]]) fluid.draw(runs, wide(w), c, a * dying, false);
    for (const [w, a] of [[.42, .045], [.3, .07]]) haze.draw(runs, wide(w * (1 + .4 * surge)), LIVE, a * (1 + surge) * dying);
  }
  /* The bone in front of the light: vertebrae, and the joints between them. */
  function bones(v, breath, dying) {
    const {tiles, links, X, Y} = v, share = i => i < 0 ? 1 : tiles[i].lit;
    tiles.forEach((t, i) => { if (t.lit > 0 && t.kind && !t.busy) lying(front, 'vertebrae:' + t.kind, t, X(i), Y(i), {scale: 1 + breath[i], a: .92}); });
    for (const l of links) { const a = Math.min(share(l.a), share(l.b)) * dying; if (a > 0 || breath[l.a] > 0 || breath[l.b] > 0) joint(front, l, v, a); }
  }
  /* What the heart sends down the line: with every beat a swelling of pale fluid that passes from plate to plate. */
  function pulses({light, X, Y, cs, still}, dying) {
    if (still) return;
    const steps = new Map(), apart = 5;   // tiles between two of them
    for (const [i, o] of light) {
      const step = o.parent >= 0 ? steps.get(o.parent) + 1 : 0, u = frac((beats - .12) - step / apart) * apart, outs = outsOf(o);
      steps.set(i, step);
      if (o.p < 1 || u >= 1) continue;
      for (const b of outs) {
        const [x, y] = along(o.from, b, outs.length > 1 ? 0 : BEND, u);
        front.glow(X(i) + x * cs, Y(i) + y * cs, cs * .3, LIVE, .6 * dying); front.glow(X(i) + x * cs, Y(i) + y * cs, cs * .13, PALE, .95 * dying);
      }
    }
  }
  /* The entry point: it always beats. */
  function heart({x0, cs, entry}, beat, dying) {
    const x = x0 - HEART * cs, y = entry.y, scale = .97 + .06 * beat;
    front.put('heart', x, y, {scale}); front.put('heartLit', x, y, {scale, a: (.25 + .5 * beat) * dying, add: true}); front.put('veins', x, y, {scale, a: (.22 + .55 * beat) * dying, add: true});
    front.glow(x, y, cs * .5, LIVE, (.2 + .25 * beat) * dying);
  }
  /* The core: a sac that sleeps, a few cells stirring, and fills with light when the line arrives. */
  function sac({cs, n, x0, now, still, core, sinceCrack}, dying, surge) {
    const x = x0 + (n + SAC) * cs, y = core.y, on = core.lit * dying, scale = 1 + .05 * on + (still ? 0 : .012 * Math.sin(now * 1.6) + .13 * Math.sin(clamp(sinceCrack / .5) * Math.PI));
    front.put('sac', x, y, {scale}); front.put('cells', x, y, {scale, a: .16 + (still ? 0 : .05 * Math.sin(now * 1.6)) + .84 * on}); front.put('sacLit', x, y, {scale, a: on, add: true});
    front.glow(x, y, cs * (.62 + .5 * surge), LIVE, .1 + .45 * on); front.glow(x, y, cs * .2, PALE, .35 * on);
  }
  /* Black ICE: the claws part as it arms, close to a slit when armed, and fly open when it kills. The eye looks about, or towards the
     plate being turned. */
  function dens({tiles, X, Y, cs, now, still, armed, sinceArmed, sinceStrike}, dt) {
    const arming = armed < 1, strike = sinceStrike === null ? 0 : still ? 1 : clamp(sinceStrike / .18), busy = tiles.findIndex(t => t.busy), since = long => still ? 0 : clamp(1 - sinceArmed / long);
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), beat = still ? .6 : .5 + .5 * Math.sin(now * (arming ? 13 : 2.3) + i), red = clamp(.6 + .2 * beat + .4 * since(.5) + strike);
      const parted = arming ? .15 + .55 * armed * (.7 + .3 * beat) : .34 + (still ? 0 : .12 * Math.sin(now * 1.1 + i * 2)), open = clamp(parted + .4 * since(.4) + strike, 0, 1.25);
      const eye = eyes[i], follow = 1 - Math.exp(-dt * 12), way = busy < 0 ? 0 : Math.atan2(Y(busy) - y, X(busy) - x);
      const to = still ? [0, 0] : busy < 0 ? [.02 * Math.sin(now * .7 + i * 2), .02 * Math.sin(now * .9 + i)] : [.045 * Math.cos(way), .045 * Math.sin(way)];
      eye[0] += (to[0] - eye[0]) * follow; eye[1] += (to[1] - eye[1]) * follow;
      const ex = eye[0] * cs, ey = eye[1] * cs;
      ice.put('denRed', x, y, {a: red, add: true}); ice.put('eye', x + ex, y + ey); ice.put('wet', x + ex * .4, y + ey * .4);
      for (let k = 0; k < CLAWS; k++) {
        const a = k * TAU / CLAWS, px = x + Math.cos(a) * BASE * cs, py = y + Math.sin(a) * BASE * cs, rot = .1 - .75 * open;
        ice.put('claw:' + k, px, py, {rot}); ice.put('clawRed:' + k, px, py, {rot, a: red, add: true});
      }
      ice.glow(x, y, cs * (.62 + .2 * strike), [215, 6, 0], (.24 + (arming ? .3 * armed * beat : 0) + .4 * strike) * red); ice.glow(x + ex, y + ey, cs * .17, RED, .4 * red);
    });
  }
  /* Brittle plates: a rim of bone with a spike for every turn left. One snaps off with each turn, and the plate turns to stone with the last;
     freed, it grows three new ones. */
  function brittle({tiles, cells, X, Y, cs, still}, dt) {
    cells.forEach(({left}, i) => {
      if (left === null) return;
      spikes[i] = still || left < spikes[i] ? left : Math.min(left, spikes[i] + dt * 7);
      putStone(ice, X(i), Y(i), tiles[i].set, tiles[i].lit); putSpikes(marks, X(i), Y(i), cs, spikes[i], 1 - tiles[i].set);
    });
  }
  /* Locked ICE: four shells that close, strain while held and break away. */
  function shells({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    const four = (x, y, apart, a, hot, spin = 0) => {
      for (let q = 0; q < 4; q++) {
        const way = (q + .5) * QUARTER, far = (SHELL * Math.SQRT2 + apart) * cs, px = x + Math.cos(way) * far, py = y + Math.sin(way) * far, o = {rot: q * QUARTER + spin * (hash(q, 3, 7) - .5), scale: 1 - .2 * clamp(spin)};
        ice.put('shell:' + q, px, py, {...o, a}); ice.put('shellHot', px, py, {...o, a: a * hot, add: true});
      }
    };
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i);
      if (cells[i].lock) {
        const strain = h && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .035 * h : 0;
        ice.put('film', x, y, {a: 1 - .6 * h}); four(x + strain, y, .05 * h, 1, h); ice.glow(x, y, cs * .45, MIST, .55 * h);
      } else if (!still && now - t.brokeAt < .5) { const u = (now - t.brokeAt) / .5, k = 1 - (1 - u) ** 2; four(x, y, .05 + .42 * k, (1 - u) ** 1.2, 1 - u, 2.4 * k); }
      if (h > 0) putHold(ice, x, y, cs, h, holdColour(breakers, HOLD, [235, 235, 235]));
    });
  }
  /* A breath of mist round a plate that has just settled. */
  function puffs({tiles, X, Y, cs, now, still}) {
    if (still) return;
    tiles.forEach((t, i) => {
      const u = (now - settled[i]) / .6;
      if (!t.kind || t.busy || u >= 1) return;
      for (let k = 0; k < 10; k++) {
        const a = (k + hash(i, k, 3)) * TAU / 10, r = cs * (.44 + .24 * Math.sqrt(u));
        ice.glow(X(i) + Math.cos(a) * r, Y(i) + Math.sin(a) * r - cs * .06 * u, cs * (.12 + .16 * u), MIST, .34 * (1 - u) ** 1.6);
      }
    });
  }
  /* Plates being wrung round: drawn in, and hauled by their tendons. */
  function turning({tiles, X, Y, x0, y0, n, cs}) {
    tiles.forEach((t, i) => {
      if (!t.busy) return;
      const x = X(i), y = Y(i), h = sstep(0, 1, t.lift), scale = 1 + .1 * h - .13 * Math.sin(t.part * Math.PI);
      hauled.put('under', x, y, {a: .5 * (1 - t.lift)}); tendons(hauled, x, y, cs, t.part, h);
      hauled.put('shadow', x + cs * .06 * h, y + cs * .11 * h, {a: .35 + .45 * h, scale});
      putWrung(wrung, 'plate:' + look(t), t, x, y - cs * .03 * h, scale, dusk((x - x0) / cs, (y - y0) / cs, n, h));
    });
  }
  /* The dark of the wash (SHADE) at a point of a grid of n, in cells from its corner, as a tint: a lifted plate rises out of it, by h. */
  function dusk(x, y, n, h) {
    const [[ax, ay], [bx, by]] = shadeLine(n), dx = bx - ax, dy = by - ay, u = clamp(((x - n / 2 - ax) * dx + (y - n / 2 - ay) * dy) / (dx * dx + dy * dy));
    const a = DARK.a * clamp((u - DARK.from) / (1 - DARK.from)) * (1 - h);
    return DARK.col.map(c => Math.round(lerp(255, c, a)));
  }
  /* The cracked core sends spores over the case. */
  function spores({x0, y0, n, cs, core, sinceCrack}, surge) {
    if (surge <= 0) return;
    const x = x0 + (n + SAC) * cs, y = core.y;
    for (let k = 0; k < 46; k++) {
      const u = sinceCrack - hash(k, 1, 9) * .5;
      if (u <= 0 || u >= 1) continue;
      const far = u ** .6;
      sparks.glow(lerp(x, x0 + hash(k, 2, 9) * n * cs, far), lerp(y, y0 + hash(k, 3, 9) * n * cs, far) - cs * .5 * u, cs * (.05 + .07 * hash(k, 4, 9)), k % 3 ? LIVE : PALE, .9 * Math.sin(u * Math.PI));
    }
  }
}

export const biomech = {turn: LOOK.turn.biomech, shard: [90, 170, 255], ice: HOLD, parts: PARTS, sheets, scene};
