/* Icebreaker theme "Starter": the smallest whole theme, in plain grey, to copy from (scenes/THEMES.md says how); players never see it.
   The pictures are made in parts.js and wall.js; this file says which sheets they make (sheets) and what is drawn when (scene).
   Colours are bytes, lengths of parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, clamp, hash, lerp, makeMap, paint, sdBox, shade, sstep} from '../../scenes/kit.js';
import {facing, putHold, putTurned} from '../../scenes/brush.js';
import {pack, packParts, single} from '../../scenes/studio.js';
import {along, liveRuns, outsOf} from '../../scenes/line.js';
import {LOOK} from '../../tuning.js';
import {BEND, FONT, LIVE, PARTS, RED, RES, WHITE, caseOf, env, gaugeOf} from './parts.js';
import {deepened, wallPicture} from './wall.js';

const SIGN = 'STARTER';                                  // the words on the case (README 11.5)
const AMBER = [255, 170, 70], PALE = [200, 230, 255], NO_BREAKER = [235, 235, 235];
const GAUGE = 40, LAMP = 46;                             // a unit of the gauge, and a cell the icebreakers' lamps are drawn for, in pixels
const ENDS = .36;                                        // how far outside the grid the entry point and the core sit
const QUARTER = TAU / 4;

/* ---- sheets: what depends on the screen and the grid; a key names everything its sheet depends on ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['starter tiles', res].join(), make: pics => packParts(pics, res, {breaker: LAMP * D})},
    {key: ['starter case', n, res].join(), make: function* () {
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res)), env);
      signOn(pic, n);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [0, 0, 0, .8 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['starter gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res)), env)).c, res);
    }},
    {key: ['starter wall', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H;
      if (!pics.wall || pics.wall.size !== size) pics.wall = {size, canvas: yield* wallPicture(W, H)};   // no .c, so packParts leaves it out
      const at = i => { const c = deepened(pics.wall.canvas, Math.max(0, i) / (LOOK.depthGrids - 1)); return {c, w: 1, h: c.height / c.width}; };
      return yield* pack([{name: 'wall', pic: at(step), u: Infinity}, {name: 'wallBefore', pic: at(step - 1), u: Infinity}]);
    }},
  ];
};
function signOn({c, w, h}, n) {
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h); g.translate(w / 2, h / 2);
  g.font = `600 .16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(200,220,240,.85)';
  g.fillText(SIGN, 0, -n / 2 - .27);
}

/* ---- what is drawn when ---- */
function scene(brush) {
  // from the back to the front; the numbers are only their order
  const ground = brush.layer(0), rest = brush.layer(10), lit = brush.layer(20), line = brush.strips(30), over = brush.layer(35), ice = brush.layer(40), sparks = brush.layer(60), hud = brush.layer(70);
  const text = size => brush.words(80, {size, font: FONT, weight: 600, shadow: 7});
  const words = {clock: text(17), number: text(15), arming: text(16)};
  // How far everything has come whose speed changes: added up from dt. Never the time times a speed: that jumps when the speed changes.
  let flow = 0, spin = 0;

  /* A coupling between two tiles, sliding shut. l.x and l.y are cells from the grid's corner. */
  function coupling(l, {x0, y0, cs}) {
    if (l.shut <= 0) return;
    const u = sstep(0, 1, l.shut), q = l.across ? 0 : 1;
    rest.put('clamp:' + q, x0 + l.x * cs, y0 + l.y * cs, {rot: q * QUARTER, a: Math.min(1, u * 1.5), scale: lerp(1.35, 1, u)});
  }

  return {
    /* Behind the grid, every frame. The new grid's step into the violet fades in over the one before. */
    ground({W, H, now, still, deepening, sinceCrack}) {
      const t = still ? 0 : now, blaze = still ? 0 : clamp(1 - sinceCrack / 2) ** 2;
      ground.begin();
      if (deepening < 1) ground.stretch('wallBefore', W / 2, H / 2, W, H);
      ground.stretch('wall', W / 2, H / 2, W, H, {a: deepening});
      ground.glow(W * (.5 + .1 * Math.sin(t * .1)), H * .25, W * .7, [90, 120, 200], .2 + .4 * blaze);
      ground.end();
    },

    /* The case and every part at rest: called only when a part has left or taken its place, so nothing here may move by itself. */
    rest(v) {
      const {X, Y, cs, n, x0, y0, tiles, links} = v, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.begin();
      rest.put('caseShadow', cx, cy + cs * .16); rest.put('case', cx, cy);
      tiles.forEach((t, i) => { if (!t.kind) rest.put('pit', X(i), Y(i)); else if (!t.busy) putTurned(rest, 'plate:' + t.kind, t, X(i), Y(i)); });
      for (const l of links) coupling(l, v);
      rest.end();
    },

    /* Everything that lights up or moves over it, every frame. */
    live(v, dt) {
      const {still, sinceStrike, sinceCrack, armed, core, x0, n, cs, entry} = v;
      const dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / 1.3) ** 1.5;   // the light goes out once black ICE strikes
      const surge = still ? 0 : clamp(1 - sinceCrack / 1.5);                                      // the core has just cracked
      if (!still) { flow += dt * (1.3 + 2 * surge); spin += dt * (1.2 + (armed < 1 ? 5 + 8 * armed : 0) + (sinceStrike === null ? 0 : 12)); }
      const layers = [lit, line, over, ice];
      for (const l of layers) l.begin();
      light(v, dying, surge);
      end(x0 - ENDS * cs, entry.y, cs, dying); end(x0 + (n + ENDS) * cs, core.y, cs, core.lit * dying, surge);
      turning(v); blackIce(v); lockedIce(v);
      for (const l of layers) l.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the clock as a rod of light, the seconds, the grid's number and the icebreakers held. */
    hud({W, now, still, cx, clock, number, breakers, arming}) {
      const w = W - 22 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, long = Math.max(10, w * clock.share), row = 32 + .2 * GAUGE + 1;
      const c = clock.low ? AMBER : LIVE, beat = clock.low && !still ? .7 + .3 * Math.sin(now * 9) : 1;
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      hud.tube(x, x + long, y, 9, c, beat); hud.glow(x + long - 4, y, 12, c, .6 * beat);
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ffc070' : '#dceaf8');
      words.number.say(number, cx, row, '#c0d0e0');
      for (let i = 0; i < breakers.most; i++) hud.put('breaker', W - 6 - 1.12 * GAUGE + (i - 1) * 18, row, {cell: LAMP, a: i < breakers.held ? 1 : .2});
      hud.end();
      if (arming) words.arming.say(arming.text, arming.x, arming.y, '#ff6a72'); else words.arming.hide();
    },

    /* Moments, for sparks; never called with reduced motion. */
    moment(e, {X, Y, cs, n, x0, y0, tiles, light, core}) {
      const {spray} = brush.sparks, c = e.cell;
      const moments = {
        landed() {},   // tile c is down
        joined() { const {a, b, x, y} = e.link; if (light.has(b) && (a < 0 || light.has(a))) spray(x0 + x * cs, y0 + y * cs, 6, {speed: 70, col: LIVE, life: .35, size: .9}); },
        crept() { spray(X(c), Y(c), 8, {speed: 60, col: PALE, fall: 40}); },
        broke() { spray(X(c), Y(c), 22, {speed: 180, col: PALE, life: .5}); },
        cracked() { spray(x0 + (n + ENDS) * cs, core.y, 30, {speed: 230, col: LIVE, life: .8, fall: 160}); },
        struck() { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 40, {speed: 240, col: RED, life: .8, size: 1.3, fall: 200}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* The live line: each full tile lit by its own line, the light as far as it has run, and a bead on every tile to show it flows. */
  function light(v, dying, surge) {
    const {tiles, light, X, Y, cs} = v, runs = liveRuns(light, v, BEND);
    tiles.forEach((t, i) => { if (t.kind && !t.busy && t.lit * dying > 0) lit.put('lamp:' + t.kind, X(i), Y(i), {rot: facing(t), a: t.lit * dying, add: true}); });
    for (const [w, c, a] of [[.2, LIVE, .25 + .3 * surge], [.07, LIVE, .8], [.03, WHITE, 1]]) line.draw(runs, w * cs, c, a * dying);
    for (const [i, o] of light) {
      if (o.p < 1 || tiles[i].busy) continue;
      for (const to of outsOf(o)) { const [x, y] = along(o.from, to, outsOf(o).length > 1 ? 0 : BEND, flow % 1); over.glow(X(i) + x * cs, Y(i) + y * cs, cs * .12, WHITE, .8 * dying); }
    }
  }
  /* The entry point or the core, lit this much. */
  function end(x, y, cs, on, surge = 0) { over.put('socket', x, y); over.glow(x, y, cs * (.3 + .5 * surge), LIVE, .9 * on); over.glow(x, y, cs * .13, WHITE, on); }

  /* Tiles on their way: up, round, down. t.lift is 0 at rest to 1 up; putTurned keeps the light on them at the top left. */
  function turning({tiles, X, Y, cs}) {
    tiles.forEach((t, i) => {
      if (!t.busy) return;
      const h = sstep(0, 1, t.lift);
      over.put('shadow', X(i) + cs * .05 * h, Y(i) + cs * .09 * h, {rot: facing(t), a: h}); putTurned(over, 'plate:' + t.kind, t, X(i), Y(i) - cs * .04 * h, 1 + .06 * h);
    });
  }
  /* Black ICE: it idles, races while it arms (armed: 0 to 1, and 1 again at rest), and floods when it strikes. */
  function blackIce({tiles, X, Y, cs, now, still, armed, sinceStrike}) {
    const power = armed < 1 ? armed : 0, strike = sinceStrike === null ? 0 : still ? 1 : clamp(sinceStrike / .2);
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const beat = still ? .5 : .5 + .5 * Math.sin(now * 1.9 + i);
      ice.glow(X(i), Y(i), cs * .34, RED, .5 + .2 * beat + .3 * power + strike);
      ice.put('wheel', X(i), Y(i), {rot: spin + i});
      ice.glow(X(i), Y(i), cs * (.5 + .5 * strike), RED, .2 + .3 * power + .5 * strike);
    });
  }
  /* Locked ICE: it grows in, cracks while held, and breaks. */
  function lockedIce({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i);
      if (cells[i].lock) {
        const u = still ? 1 : sstep(0, 1, (now - t.lockAt) / .4), strain = h && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * h : 0;
        ice.put('lid', x + strain, y, {a: .85 * u, scale: lerp(1.3, 1, u)}); ice.put('cracks', x + strain, y, {a: sstep(0, .75, h)});
      } else if (!still && now - t.brokeAt < .5) { const u = (now - t.brokeAt) / .5; ice.put('lid', x, y, {a: .85 * (1 - u) ** 2, scale: 1 + .3 * u}); }
      if (h > 0) putHold(ice, x, y, cs, h, breakers.held ? LIVE : NO_BREAKER);
    });
  }
}

export const starter = {strip: ['#20262e', '#6f7f90', '#5abeff', '#f0faff'], turn: {up: .165, turn: .31, down: .15}, parts: PARTS, sheets, scene};   // a real theme's turn is in tuning.js: LOOK.turn
