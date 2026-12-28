/* Icebreaker theme "Hollow" (README 11.2): slabs of old wall with a rusted pipe laid into each, ghost fungus in the free corners. To turn
   one, the whole slab is pulled up out of the wall: the threads at its edges stretch and tear, it grinds round over a hole lit green from
   below, drops back, and they knit again. A poison green light in the pipes' split from a drain to a great clump of fungus, dead fungus
   over locked slabs, red fungus in holes broken into the wall, a flooded hall behind. The pictures are made in parts.js and hall.js, of
   what is in stone.js, fungus.js and threads.js; this file says which sheets they make (sheets) and what is drawn when (scene).
   Colours are bytes, lengths of parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, frac, hash, lerp, makeMap, paint, sdBox, shade, sstep} from '../kit.js';
import {facing, putHold, putTurned} from '../brush.js';
import {pack, packParts, single} from '../studio.js';
import {SIDE, evenly, liveRuns, outsOf} from '../line.js';
import {LOOK} from '../../tuning.js';
import {BEND, FONT, GUTTER, LIVE, PALE, PARTS, RED, RES, caseOf, env, gaugeOf, hasPatch, slabOf} from './parts.js';
import {CORNERS} from './fungus.js';
import {BACK, FLOOR, daylight, deepened, hallPictures, hallView, shaft} from './hall.js';

const SIGN = [...'UNDERCITY'].join('\u2009\u2009');
const SPORE = [150, 240, 90], EMBER = [255, 96, 50], BONE = [236, 220, 170];                // what flies off: slabs, black ICE, dead fungus
const DAY = [111, 168, 216], DAY_HOT = [228, 243, 255], AMBER = [255, 150, 30], AMBER_HOT = [255, 226, 160];   // the clock, and when it is low
const HOLD = [255, 236, 170], NO_BREAKER = [235, 235, 235];
const GAUGE = 40;                // a unit of the gauge, in pixels
const LAMP = 28;                 // a cell the icebreakers' wheels are drawn for, in pixels
const DRAIN = .37, CLUMP = .36;  // how far outside the grid the drain and the great clump sit
const QUARTER = TAU / 4;
const TORN = .5;                 // how high a slab is when its threads tear
const AWAKE_FOR = 60;            // seconds every patch stays alight once the core has cracked: longer than any grid card
const FLARE = .15;               // seconds in which a slab's split takes over from the light that ran through it

/* ---- sheets: what depends on the screen and the grid ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['hollow tiles', res].join(), make: pics => packParts(pics, res, {breaker: LAMP * D, shaft: Infinity})},
    {key: ['hollow case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res), {dirt: .6}), env);
      signOn(pic, n);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [0, 4, 4, .92 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['hollow gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res), {dirt: .5}), env)).c, res);
    }},
    {key: ['hollow hall', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H;
      if (!pics.hall || pics.hall.size !== size) pics.hall = {size, ...yield* hallPictures(W, H)};   // no .c, so packParts leaves it out
      const at = i => { const c = deepened(pics.hall, Math.max(0, i) / (LOOK.depthGrids - 1)); return {c, w: 1, h: c.height / c.width}; };
      return yield* pack([{name: 'hall', pic: at(step), u: Infinity}, {name: 'hallBefore', pic: at(step - 1), u: Infinity}]);
    }},
  ];
};
/* The words on the case, worn letters on the iron plate. */
function signOn({c, w, h}, n) {
  const g = c.getContext('2d'), y = -n / 2 - .272;
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `800 .15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#000'; g.fillText(SIGN, .009, y + .016); g.fillStyle = '#9c927e'; g.fillText(SIGN, 0, y);
}

/* ---- what is drawn when ---- */
function scene(brush) {
  // lit: the light on slabs at rest; over: the joints, the line's glow, both ends and the ICE; lifted: slabs on their way, over all of them
  const ground = brush.layer(0), rest = brush.layer(10), lit = brush.layer(20), stream = brush.strips(22), over = brush.layer(24), lifted = brush.layer(45), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, weight = 700) => brush.words(80, {size, font: FONT, weight, shadow: 7});
  const words = {clock: text(16), number: text(13), arming: text(15, 800)};
  let grid = null, landed = [], torn = [], shine = [], splitOn = [];   // when each slab last came down, whether its threads are torn, how bright its patch and web are as drawn, how far its split has taken over from the light in it: see begin()
  // how far everything has come whose speed changes, added up; and how far black ICE has swollen, on its way to where it should be
  let flow = .3, seep = 0, rise = 0, breath = 0, embers = 0, swollen = 0;

  function begin({tiles, now}) { grid = tiles; landed = tiles.map(() => now - 9); torn = tiles.map(() => false); shine = tiles.map(() => ({patch: 0, web: 0})); splitOn = tiles.map(() => 0); swollen = 0; }
  const nameOf = t => `${t.kind}:${slabOf(t.look)}`;

  /* The knot of threads round a joint: two halves that reach for each other, or let go. light: only its light, this strong. */
  function knot(layer, l, {x0, y0, cs}, light = 0) {
    if (l.shut <= 0) return;
    const u = sstep(0, 1, l.shut), q = l.across ? 0 : 1, x = x0 + l.x * cs, y = y0 + l.y * cs, apart = (1 - u) * .13 * cs, o = {rot: q * QUARTER, scale: lerp(.72, 1, u) + .1 * Math.sin(u * Math.PI)};
    for (const half of [0, 1]) {
      const off = half ? apart : -apart, px = l.across ? x + off : x, py = l.across ? y : y + off;
      if (light) layer.put('knotLit:' + half, px, py, {...o, a: Math.sqrt(u) * light}); else layer.put(`knot:${half}:${q}`, px, py, {...o, a: Math.sqrt(u)});
    }
    if (light) layer.glow(x, y, cs * .27, LIVE, .4 * light * l.shut);
  }

  return {
    /* Behind the grid: the hall, its light a small step more violet every grid; mist, glints and far fungus on the water, spores in the air. */
    ground({W, H, now, still, depth, deepening, sinceCrack}) {
      const t = still ? 5 : now, blaze = still ? 0 : clamp(1 - sinceCrack / 2.6), {S, Z, at} = hallView(W, H), sky = daylight(depth);
      ground.begin();
      if (deepening < 1) ground.stretch('hallBefore', W / 2, H / 2, W, H);
      ground.stretch('hall', W / 2, H / 2, W, H, {a: deepening});
      const [ox, oy] = at(0, -.06, BACK);
      ground.glow(ox, oy, S * .3, sky, .3 + .05 * Math.sin(t * .4), S * .22);
      for (const [x, z, k, wide] of [[-1, 2.35, 1, .85], [1.3, 3.4, .6, 1]]) { const [sx, sy] = at(x, -1, z), h = 1.46 / z * Z; ground.stretch('shaft', sx, sy + h / 2, h * wide, h, {a: k * (.85 + .12 * Math.sin(t * .37 + z)), add: true, col: sky}); }
      for (let k = 0; k < 4; k++) ground.glow(W * (.5 + .45 * Math.sin(t * .045 + k * 1.7)), at(0, FLOOR - .05, 1.5 + k * .8)[1], S * .55, [40, 150, 70], .11, S * .07);   // mist
      for (let k = 0; k < 22; k++) {   // glints that drift towards the eye
        const u = frac(hash(k, 1, 111) - t * .016 * (.7 + .6 * hash(k, 4, 111))), z = .27 + 4 * u * u, [x, y] = at((hash(k, 2, 111) - .5) * 2.4 + .05 * Math.sin(t * .4 + k), FLOOR, z), r = Z / z * (.05 + .1 * hash(k, 3, 111));
        ground.glow(x, y, r * 1.9, k % 3 ? [30, 190, 50] : [160, 220, 70], (.24 + .14 * Math.sin(t * .8 + k * 2) + .5 * blaze) * sstep(0, .12, u) * sstep(1, .8, u), r * .24);
      }
      for (let k = 0; k < 8; k++) {   // fungus far off is only its light: at the feet of the pillars, up their sides and on the water
        const s = k % 2 ? 1 : -1, z = 1.32 + .95 * (k >> 1), b = .3 + .1 * Math.sin(t * .7 + k * 2) + .5 * blaze, r = Z / z, [x, y] = at(s * .86, FLOOR - .08, z);
        ground.glow(x, y, r * .2, LIVE, .5 * b, r * .13); ground.glow(x + s * r * .03, y - r * (.2 + .12 * hash(k, 1, 118)), r * .12, LIVE, .36 * b, r * .16); ground.glow(x, y + r * .12, r * .3, LIVE, .4 * b, r * .045);
      }
      for (let k = 0; k < 20; k++) {   // spores, fading in and out at the edges they leave and come in by
        const u = frac(hash(k, 2, 119) - t * .01 * (.5 + hash(k, 3, 119)));
        ground.glow((hash(k, 1, 119) + .02 * Math.sin(t * .3 + k)) * W, u * H, 1.8 + 2 * hash(k, 4, 119), k % 3 ? LIVE : PALE, (.35 + .25 * Math.sin(t * .9 + k * 2) + .4 * blaze) * sstep(0, .04, u) * sstep(1, .96, u));
      }
      ground.glow(W / 2, H * .4, W * 1.1, LIVE, .2 * blaze ** 2, H * .5);
      ground.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest(v) {
      const {X, Y, cs, n, x0, y0, tiles, links, entry, core} = v, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.begin();
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('well', X(i), Y(i), {scale: 1.01}));
      tiles.forEach((t, i) => { if (!t.kind) rest.put('hole:' + nestOf(t), X(i), Y(i)); else if (!t.busy) putTurned(rest, 'slab:' + nameOf(t), t, X(i), Y(i)); });
      for (const l of links) knot(rest, l, v);
      rest.put('drain', x0 - DRAIN * cs, entry.y); rest.put('den', x0 + (n + DRAIN) * cs, core.y);
      rest.end();
    },

    /* Everything that lights up or moves over it, every frame. */
    live(v, dt) {
      const {tiles, light, still, sinceStrike, sinceCrack, armed} = v;
      if (grid !== tiles) begin(v);
      const dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.3) ** 1.5, surge = still ? 0 : clamp(1 - sinceCrack / 1.5);
      const arming = armed < 1 ? armed : 0, fast = armed < 1 || sinceStrike !== null;
      swollen = still ? arming : swollen + (arming - swollen) * Math.min(1, dt * 9);
      if (!still) {
        const going = sinceStrike === null ? 1 : dying;   // what the line drives stops when black ICE strikes
        flow += dt * (.65 + 1.4 * surge) * going; seep += dt * (.8 + surge) * going; rise += dt * (1 + .6 * surge) * going;
        breath += dt * (fast ? 14 : 1.5); embers += dt * (fast ? .9 : .26);
      }
      tiles.forEach((t, i) => {
        const o = light.get(i);
        if (still) splitOn[i] = 1;
        else if (t.busy || !t.lit || (o && o.p > 0 && o.p < 1)) splitOn[i] = 0;   // dark, or the light is still on its way
        else if (o && o.p >= 1) splitOn[i] = Math.min(1, splitOn[i] + dt / FLARE);
      });
      const layers = [lit, stream, over, lifted];
      for (const l of layers) l.begin();
      const heat = tiles.map(t => t.kind && !t.busy ? t.lit * dying : 0);   // how bright its own line makes each slab
      gutter(v, surge); slabs(v, heat, surge); running(v, dying); joints(v, heat, dying); clots(v, dying);
      drain(v, dying, surge); greatClump(v, dying, surge); blackIce(v); lockedIce(v); spores(v, heat, surge); turning(v, dt); landings(v);
      for (const l of layers) l.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the clock as a bar of daylight, amber when low (green is the line's, red is black ICE's), the seconds, the grid's number and the icebreakers held. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      const w = W - 22 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, long = Math.max(10, w * clock.share), row = 32 + .2 * GAUGE + 1;
      const [c, bright] = clock.low ? [AMBER, AMBER_HOT] : [DAY, DAY_HOT], beat = clock.low && !still ? .7 + .3 * Math.sin(now * 9) : 1;
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      hud.tube(x, x + long, y, 11, c, .8 * beat); hud.tube(x + 2, x + long - 2, y - 1, 5, bright, .6 * beat); hud.glow(x + long - 4, y, 12, bright, .7 * beat);
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffc266' : '#e2f0fa', clock.low ? '#a05000' : '#3a78a8');
      words.number.say(number, cx, row, '#c9c2b2');
      for (let i = 0; i < breakers.most; i++) hud.put('breaker', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP, a: i < breakers.held ? 1 : .2});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff8a72'); else words.arming.hide();
    },

    /* Moments, for sparks; never called with reduced motion. */
    moment(e, {X, Y, cs, n, x0, y0, tiles, light, core, now}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() { landed[c] = now; spray(X(c), Y(c), 7, {speed: 70, col: SPORE, life: .5, size: .7, fall: -40}); },
        joined() { const {a, b, x, y} = e.link; if (light.has(b) && (a < 0 || light.has(a))) spray(x0 + x * cs, y0 + y * cs, 8, {speed: 70, col: LIVE, life: .45, size: .9, fall: -60}); },
        crept() { spray(X(c), Y(c), 6, {speed: 60, col: [220, 206, 160], life: .4, fall: 60}); },
        broke() { spray(X(c), Y(c), 22, {speed: 180, col: BONE, life: .5, fall: 260}); },
        cracked() { spray(x0 + (n + CLUMP) * cs, core.y, 28, {speed: 220, col: LIVE, life: .9, fall: -30}); },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: RED, life: .8, size: 1.3, fall: 40}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* The gutter under the tiles: a slow green stream. */
  function gutter({x0, y0, n, cs, now, still}, surge) {
    const y = y0 + (n + GUTTER.y) * cs, wide = (n - 2 * GUTTER.side) * cs, t = still ? 3 : now;
    for (let k = 0; k < 2 * n; k++) {
      const u = frac(hash(k, 1, 129) + t * .02 * (.7 + .6 * hash(k, 2, 129))), r = cs * (.16 + .2 * hash(k, 4, 129)), x = x0 + GUTTER.side * cs + r + u * (wide - 2 * r);   // never past its ends
      lit.glow(x, y + (hash(k, 3, 129) - .5) * .07 * cs, r, k % 3 ? [40, 190, 60] : [170, 220, 70], (.32 + .5 * surge) * sstep(0, .08, u) * sstep(1, .92, u), cs * .045);
    }
  }

  /* The slabs at rest: lit by their own split, with threads and patches that wake with the line, for a moment as they land, and all of them,
     outwards from the core, once it has cracked. */
  function slabs(v, heat, surge) {
    const {tiles, X, Y, cs, n, x0, now, still, core, sinceCrack} = v, beat = still ? .5 : .5 + .5 * Math.sin(now * 3.1);
    const awake = i => sinceCrack > AWAKE_FOR ? 0 : .8 * (still ? 1 : sstep(0, .45, sinceCrack - Math.hypot(X(i) - x0 - (n + CLUMP) * cs, Y(i) - core.y) / cs / (n + 1) * .9));
    tiles.forEach((t, i) => {
      if (!t.kind || t.busy) return;
      const a = heat[i], x = X(i), y = Y(i), rot = facing(t), wave = awake(i), fresh = still ? 0 : clamp(1 - (now - landed[i]) / .55);
      lit.put('lamp:' + nameOf(t), x, y, {rot, a: a * (.86 + .14 * beat), add: true}); lit.put('spill:' + t.kind, x, y, {rot, a: a * (.6 + .4 * surge), add: true});
      shine[i].web = Math.max(a * (still ? .7 : .6 + .2 * Math.sin(now * 2.2 - i * .9)), wave, .7 * fresh ** 1.5);
      shine[i].patch = Math.max(still ? .16 : .15 + .05 * Math.sin(now * .9 + i * 1.9), a * (.88 + .12 * beat), wave, .5 * fresh);
      lit.put('web:' + t.kind, x, y, {rot, a: shine[i].web});
      if (hasPatch(t.kind, slabOf(t.look))) lit.put('patch:' + nameOf(t), x, y, {rot, a: shine[i].patch});
      lit.put('split:' + t.kind, x, y, {rot, a: a * splitOn[i]});
    });
  }
  /* The light on its way through a slab, with a bright head; the slab's own split takes over behind it. */
  function running(v, dying) {
    const {tiles, light, X, Y, cs} = v, way = new Map([...light].filter(([i, o]) => o.p > 0 && !tiles[i].busy && (o.p < 1 || splitOn[i] < 1)));
    for (const run of liveRuns(way, v, BEND)) {
      const a = dying * (1 - splitOn[run.cell]);
      stream.draw([run], .12 * cs, [10, 122, 24], .8 * a, false); stream.draw([run], .085 * cs, [56, 255, 64], .9 * a, false); stream.draw([run], .04 * cs, [230, 255, 144], .9 * a, false);
    }
    for (const [i, o] of way) {
      const outs = outsOf(o), a = .9 * dying * (o.p < 1 ? 1 : 1 - splitOn[i]);
      for (const to of outs) { const [x, y] = evenly(o.from, to, outs.length > 1 ? 0 : BEND, o.p), px = X(i) + x * cs, py = Y(i) + y * cs; over.glow(px, py, cs * .36, LIVE, a / (o.p < .5 ? outs.length : 1)); over.glow(px, py, cs * .15, PALE, a / (o.p < .5 ? outs.length : 1)); }
    }
  }
  /* The joints beside a lit slab, drawn again over its light, and alight where the line runs through them. */
  function joints(v, heat, dying) {
    const {links, core, sinceCrack} = v;
    for (const l of links) {
      const a = l.a < 0 ? dying : heat[l.a], b = l.b < 0 ? core.lit * dying : heat[l.b], on = Math.min(a, b);
      if (on < 1 && ((l.a >= 0 && a > 0) || (l.b >= 0 && b > 0) || sinceCrack < AWAKE_FOR)) knot(over, l, v);
      if (on > 0) knot(over, l, v, on);
    }
  }
  /* What shows that the line flows: clots of light that creep through the split from the drain to the core, each with a tail. */
  function clots({tiles, light, X, Y, cs}, dying) {
    for (const [i, o] of light) {
      if (o.p < 1 || tiles[i].busy) continue;
      const outs = outsOf(o);
      outs.forEach((to, second) => {
        for (const first of [0, .5]) for (let e = 0; e < 3; e++) {
          const u = frac(flow + first - e * .055);
          if (second && u < .5) continue;   // the arms of a T share the way in
          const [x, y] = evenly(o.from, to, outs.length > 1 ? 0 : BEND, u);
          over.glow(X(i) + x * cs, Y(i) + y * cs, cs * (.17 - .035 * e), e ? LIVE : PALE, (.8 - .22 * e) * dying * splitOn[i]);
        }
      });
    }
  }
  /* Spores that rise from whatever is alight, more of them as the core cracks. */
  function spores({tiles, X, Y, cs, still}, heat, surge) {
    if (still) return;
    tiles.forEach((t, i) => {
      if (heat[i] <= .3) return;
      for (let k = 0; k < (surge > 0 ? 6 : 2); k++) {
        const c = rise * (.32 + .16 * hash(i, k, 123)) + hash(i, k, 124), u = frac(c), id = Math.floor(c) & 63, x = (hash(id, i * 9 + k, 125) - .5) * .7 + .07 * Math.sin(u * 7 + k + i), y = (hash(id, i * 9 + k, 126) - .5) * .6 - .75 * u;
        over.glow(X(i) + x * cs, Y(i) + y * cs, cs * (.035 + .03 * hash(id, k, 127)), PALE, .85 * Math.sin(u * Math.PI) * sstep(.3, 1, heat[i]) * (k < 2 ? 1 : sstep(0, .3, surge)));
      }
    });
  }

  /* The entry point: poison green behind the drain's bars, running out into the first pipe. */
  function drain({x0, cs, now, still, entry}, dying, surge) {
    const x = x0 - DRAIN * cs, y = entry.y, b = still ? .5 : .5 + .5 * Math.sin(now * 2.6);
    over.put('drainLit', x, y, {a: dying * (.84 + .16 * b)}); over.glow(x, y, cs * (.4 + .3 * surge), LIVE, (.2 + .1 * b) * dying);
    if (!still) for (let k = 0; k < 4; k++) { const u = frac(seep + k / 4); over.glow(x + lerp(-.05, .5, u) * cs, y + .02 * cs * Math.sin(k * 5 + u * 6), cs * .09, PALE, .7 * Math.sin(u * Math.PI) * dying); }
  }
  /* The core: a great clump in a hole of its own, asleep until the line lights its gills; it swells and throws out spores as it cracks. */
  function greatClump({x0, n, cs, now, still, core, sinceCrack}, dying, surge) {
    const x = x0 + (n + CLUMP) * cs, y = core.y + .035 * cs, on = core.lit * dying, b = still ? 0 : Math.sin(now * 1.2), pop = still ? 0 : Math.sin(clamp(sinceCrack / .55) * Math.PI), o = {scale: .8 + .01 * b + .3 * pop};
    over.put('clump:shadow', x + cs * .02, y + cs * .045, o); over.put('clump', x, y, o);
    over.put('clump:lit', x, y, {...o, a: .14 + .03 * b + .86 * on * (still ? 1 : .9 + .1 * Math.sin(now * 5))}); over.glow(x, y, cs * (.62 + .9 * surge), LIVE, .06 + .42 * on);
    if (surge <= 0) return;
    over.glow(x, y, cs * .5, PALE, .6 * surge ** 2);
    for (let k = 0; k < 44; k++) { const a = k * 2.4, d = cs * (.2 + (1.2 + 4.6 * hash(k, 1, 131)) * (1 - surge ** 1.6)); over.glow(x + Math.cos(a) * d, y + Math.sin(a) * d * .9 - cs * .8 * (1 - surge), cs * (.06 + .08 * hash(k, 2, 131)), k % 3 ? LIVE : PALE, .9 * surge ** .8); }
  }

  /* Black ICE: red fungus deep in its hole, breathing; it swells up over the edge as it arms, and bursts out when it strikes. */
  function blackIce({tiles, X, Y, cs, now, still, sinceArmed, sinceStrike}) {
    const strike = sinceStrike === null ? 0 : still ? 1 : clamp(sinceStrike / .18), jolt = still ? 0 : clamp(1 - sinceArmed / .4);
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), name = 'nest:' + nestOf(t), b = still ? .6 : .5 + .5 * Math.sin(breath + i), hot = clamp(.6 + .22 * b + .4 * jolt + .3 * swollen + strike);
      const o = {scale: .93 + .02 * b + .08 * jolt + .2 * swollen + .55 * strike, rot: still ? 0 : .025 * Math.sin(now * .8 + i) + .05 * swollen * Math.sin(now * 37)};
      over.glow(x, y, cs * (.5 + .6 * strike + .2 * swollen), RED, .2 + .3 * swollen * b + .4 * strike);
      over.put(name + ':shadow', x + cs * .02, y + cs * .04, o); over.put(name, x, y, o); over.put(name + ':lit', x, y, {...o, a: hot});
      over.glow(x, y, cs * .34, RED, (.16 + .35 * swollen * b + .5 * strike) * hot);
      if (!still) for (let k = 0; k < 9; k++) {   // embers, more of them as it arms
        const u = frac(embers + k * .382 + hash(i, k, 133));
        over.glow(x + (hash(i, k, 134) - .5) * .5 * cs + .04 * cs * Math.sin(u * 6 + k), y + (.15 - .5 * u) * cs, cs * .042, EMBER, .8 * Math.sin(u * Math.PI) * (k < 3 ? 1 : clamp(swollen * 3 + strike)));
      }
    });
  }
  /* Locked ICE: the same fungus long dead, bleached and hard, clamped over the slab from its corners; a hold cracks it, and it breaks off in four pieces. */
  function lockedIce({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    const piece = (k, x, y, o) => { over.put(`shell:${k}:shadow`, x + cs * .025, y + cs * .04, o); over.put('shell:' + k, x, y, o); };
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i), since = now - t.brokeAt;
      if (cells[i].lock) {
        const grown = still ? 1 : clamp((now - t.lockAt) / .5);
        CORNERS.forEach(({a, b}, k) => {
          const u = sstep(0, 1, grown * 1.6 - k * .2), strain = h && !still ? (hash(Math.floor(now * 40), i * 9 + k, 1) - .5) * .04 * h : 0, off = .05 * h * h + .4 * (1 - u);
          if (u > 0) piece(k, x + (a * off + strain) * cs, y + (b * off + strain) * cs, {a: u, scale: lerp(.6, 1, u), rot: strain});
        });
        over.put('fissure', x, y, {a: sstep(0, .7, h), add: true});
      } else if (!still && since < .7) {
        over.put('fissure', x, y, {a: clamp(1 - since / .25), add: true});
        CORNERS.forEach(({a, b}, k) => {
          const u = clamp((since - .03 * k) / .58), e = 1 - (1 - u) ** 2, off = .05 + .6 * e;
          if (u < 1) piece(k, x + a * off * cs, y + (b * off + .5 * u * u) * cs, {a: (1 - u) ** .9, rot: (k % 2 ? 1 : -1) * .9 * e, scale: 1 - .3 * u});
        });
      }
      if (h > 0) putHold(over, x, y, cs, h, breakers.held ? HOLD : NO_BREAKER);
    });
  }

  /* Slabs on their way. First every hole they leave, with its light, then the threads, then the slabs, so that two side by side never cover each other. */
  function turning({tiles, X, Y, cs, now}, dt) {
    const busy = tiles.flatMap((t, i) => {
      if (!t.busy) { torn[i] = false; return []; }
      const up = sstep(0, 1, t.lift), round = Math.sin(t.part * Math.PI), rising = t.owed > 0 && t.part === 0;
      if (!torn[i] && t.lift >= TORN) { torn[i] = true; brush.sparks.spray(X(i), Y(i), 12, {speed: 130, col: SPORE, life: .45, size: .8, fall: 60}); }
      // it shakes until its threads tear, and grinds as it goes round, a little smaller, so its corners clear the slabs beside it
      const shake = rising && !torn[i] ? .02 * Math.sin(now * 70) * t.lift : .012 * Math.sin(now * 61) * round;
      return [{t, i, x: X(i), y: Y(i), up, round, shake, rot: facing(t) + shake, scale: 1 + .06 * up - .2 * round}];
    });
    for (const {x, y, up} of busy) {
      lifted.put('well', x, y, {scale: 1.01}); lifted.put('wellLit', x, y, {a: up}); lifted.put('wellLit', x, y, {a: .7 * up, rot: Math.PI, add: true}); lifted.glow(x, y, cs * .85, LIVE, .4 * up);
    }
    for (const {t, i, x, y, round, rot, scale} of busy) {
      // stretched from the wall to the slab, then torn and trailing behind it, and reaching out again as it drops
      const o = !torn[i] ? {a: clamp(t.lift * 4), scale: 1 + .04 * t.lift, rot}
        : t.part === 0 ? {a: sstep(0, .3, t.lift), scale: lerp(1.03, .986, t.lift), rot}
        : {a: 1 - .3 * round, scale: scale * .93, rot: rot - .16 * round};
      lifted.put('fray', x, y, o); lifted.put('frayLit', x, y, {...o, a: .85 * o.a});
    }
    for (const {t, i, x, y, up, shake, rot, scale} of busy) {
      const off = cs * (.02 + .09 * up), py = y - .05 * cs * up, o = {rot, scale};
      lifted.put('slabShadow', x + off * .7, y + off, {rot, scale: scale * .98, a: .35 + .65 * up}); putTurned(lifted, 'slab:' + nameOf(t), t, x, py, scale, shake);
      // the light in them follows from what it was at rest, or when a tap caught the slab on its way down, without a jump
      const soon = Math.min(1, dt * 16);
      shine[i].patch += ((t.owed ? .2 + .6 * up : lerp(.5, .8, up)) - shine[i].patch) * soon; shine[i].web += ((t.owed ? .35 * up : lerp(.7, .35, up)) - shine[i].web) * soon;
      if (hasPatch(t.kind, slabOf(t.look))) lifted.put('patch:' + nameOf(t), x, py, {...o, a: shine[i].patch});
      lifted.put('web:' + t.kind, x, py, {...o, a: shine[i].web});
    }
  }
  /* A slab that has just come down: a breath of light at each end of its pipe. */
  function landings({tiles, cells, X, Y, cs, now, still}) {
    if (still) return;
    tiles.forEach((t, i) => {
      const u = (now - landed[i]) / .45;
      if (!t.kind || t.busy || u >= 1) return;
      for (const [side, [dx, dy]] of Object.entries(SIDE)) if (cells[i].m & side) lifted.glow(X(i) + dx * .88 * cs, Y(i) + dy * .88 * cs, cs * (.1 + .16 * u), LIVE, .7 * (1 - u) ** 1.5);
    });
  }
}
/* Which of the two kinds of hole and nest black ICE is. */
const nestOf = t => t.look < .5 ? 0 : 1;

export const hollow = {strip: ['#23292a', '#7d7f70', '#a5622f', '#5cff4a'], turn: LOOK.turn.hollow, parts: [...PARTS, function* (pics) { pics.shaft = yield* shaft(); }], sheets, scene};
