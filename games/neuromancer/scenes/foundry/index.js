/* Icebreaker theme "Foundry" (README 11.2): plates in a machined case, a blue-white arc along the copper, a saw for black ICE, a machine
   hall behind. The pictures are made in parts.js and hall.js; this file says which sheets they make (sheets) and what is drawn when
   (scene). Colours are bytes, lengths of parts are cells (cs pixels each).
   What a theme is: scenes/board.js. */
import {TAU, canvasOf, clamp, hash, lerp, makeMap, noise, paint, sdBox, shade, sstep, stencil} from '../kit.js';
import {BRUSH_PICTURES, hot} from '../brush.js';
import {pack, single} from '../studio.js';
import {liveRuns} from '../line.js';
import {LOOK} from '../../tuning.js';
import {ARC, BEND, FONT, PARTS, RES, WHITE, caseOf, env, gaugeOf} from './parts.js';
import {hall, tinted} from './hall.js';

const WARM = [255, 186, 104], RED = [255, 44, 40], ICE = [190, 225, 255];
const GAUGE = 40;               // a unit of the gauge, in pixels
const LAMP = 46;                // a cell the icebreakers' lamps are drawn for, in pixels
const SIDE = .33;               // how far outside the grid the generator and the reactor sit
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

/* ---- sheets: what depends on the screen and the grid ---- */
const sheets = ({W, H, D, n, cs, step}) => {
  const res = Math.min(RES, cs * D);
  return [
    {key: ['foundry tiles', res].join(), make: function* (pics) {
      const own = new Set(BRUSH_PICTURES);
      return yield* pack(Object.entries(pics).filter(([, p]) => p.c).map(([name, pic]) => ({name, pic, u: own.has(name) ? Infinity : name === 'hexagon' ? LAMP * D : res})));
    }},
    {key: ['foundry case', n, res].join(), make: function* () {
      const signs = stencil(n, .4, x => { x.font = `700 .15px ${FONT}`; x.letterSpacing = '.03px'; x.fillText('DANGER  HIGH VOLTAGE', 0, 0); }, 120);
      const pic = yield* shade(yield* makeMap(res, n + 1.44, n + 1.06, caseOf(n, res, signs)), env);
      const shadow = yield* paint(12, n + 3, n + 3, (x, y) => [0, 0, 0, .8 * sstep(.62, -.35, sdBox(x, y, n / 2 + .5, n / 2 + .4, .3))]);
      return yield* pack([{name: 'case', pic, u: res}, {name: 'wash', pic: wash(pic, n), u: res}, {name: 'caseShadow', pic: shadow, u: 12}]);
    }},
    {key: ['foundry gauge', W, D].join(), make: function* () {
      const w = (W - 12) / GAUGE, h = 52 / GAUGE, res = GAUGE * D;
      return single('gauge', (yield* shade(yield* makeMap(res, w, h, gaugeOf(w, h, res)), env)).c, res);
    }},
    {key: ['foundry hall', W, H, step].join(), make: function* (pics) {
      const size = W + 'x' + H;
      if (!pics.hall || pics.hall.size !== size) pics.hall = {size, canvas: yield* hall(W, H)};
      const at = i => tinted(pics.hall.canvas, Math.max(0, i) / (LOOK.depthGrids - 1)), of = c => ({c, w: 1, h: c.height / c.width});
      return yield* pack([{name: 'hall', pic: of(at(step)), u: Infinity}, {name: 'hallBefore', pic: of(at(step - 1)), u: Infinity}]);
    }},
  ];
};
/* A large, slow change of light over the whole machine, so the tiles do not all shine alike: the case's outline, filled. */
function wash(pic, n) {
  const {c, w, h} = pic, o = canvasOf(c.width, c.height), g = o.getContext('2d'), u = c.width / w;
  g.drawImage(c, 0, 0);
  g.fillRect((w - n) / 2 * u - 2, (h - n) / 2 * u - 2, n * u + 4, n * u + 4);
  g.globalCompositeOperation = 'source-in'; g.translate(o.width / 2, o.height / 2); g.scale(u, u);
  const f = g.createLinearGradient(-n / 2, -n / 2 - 1, 0, n / 2 + 1);
  f.addColorStop(0, 'rgba(190,215,255,.13)'); f.addColorStop(.35, 'rgba(120,140,170,0)'); f.addColorStop(1, 'rgba(0,2,8,.36)');
  g.fillStyle = f; g.fillRect(-w / 2, -h / 2, w, h);
  return {c: o, w, h};
}

/* ---- what is drawn when ---- */
function scene(brush) {
  const ground = brush.layer(0), rest = brush.layer(10), lit = brush.layer(20), arc = brush.strips(30), ice = brush.layer(40), ring = brush.strips(45),
    air = brush.layer(50), sparks = brush.layer(60), hud = brush.layer(70);
  const text = (size, more) => brush.words(80, {size, font: FONT, ...more});
  const words = {clock: text(17), number: text(15), arming: text(15, {shadow: 8})};
  const quarter = Math.PI / 2, look = t => t.kind + ':' + (t.look < .42 ? 'yellow' : 'grey');
  let rotor = 0, saw = 0;

  /* A plate at rest or on its way round. The light stays put while it turns, so two pictures lit for either end are mixed. */
  const eased = u => (u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2) + .035 * Math.sin(clamp((u - .6) / .4) * Math.PI);   // a little too far, and back
  function plate(layer, t, x, y, scale = 1) {
    const u = t.part ? eased(t.part) : 0, q = t.rot % 4, rot = (q + u) * quarter, name = `plate:${look(t)}:`;
    layer.put(name + q, x, y, {rot, scale});
    if (u > 0) layer.put(name + (q + 1) % 4, x, y, {rot, scale, a: u});
  }
  /* The four clamps on a tile's corners, drawn back as it lifts. */
  function clamps(layer, t, x, y, cs) {
    const out = cs / 2 + sstep(0, .7, t.lift) * .081 * cs;
    CORNERS.forEach(([a, b], q) => layer.put('finger:' + q, x + a * out, y + b * out, {rot: q * quarter}));
  }

  return {
    /* Behind the grid: the hall, one small step more violet every grid. */
    ground({W, H, now, still, sinceStart, sinceCrack}) {
      ground.begin();
      const cover = [W / 2, H / 2, W * 1.02, H * 1.02], change = still ? 1 : clamp(sinceStart / LOOK.depthSeconds);
      if (change < 1) ground.stretch('hallBefore', ...cover);
      ground.stretch('hall', ...cover, {a: change});
      if (!still) {
        for (const [px, py, r, a, pace] of [[.2, .2, .7, .1, .07], [.85, .3, .6, .08, .05], [.5, .82, .8, .07, .06]])   // drifting haze
          ground.glow(W * (px + .12 * Math.sin(now * pace + px * 9)), H * (py + .03 * Math.sin(now * pace * 1.4)), W * r, [90, 120, 180], a, W * r * .34);
        const w = Math.floor(now / 5.3), t = now - w * 5.3;   // a welder somewhere far down the hall
        if (t < 1.5 && hash(Math.floor(now * 22), w, 4) > .35) { const x = W * (hash(w, 1, 9) < .5 ? .37 : .63), y = H * .3; ground.glow(x, y, 34, [150, 190, 255], .5); ground.glow(x, y, 7, WHITE, .9); }
        if (sinceCrack < 2) ground.glow(W / 2, H * .42, W * 1.1, ARC, .34 * (1 - sinceCrack / 2) ** 2, H * .7);   // the finished grid lights the hall
      }
      ground.end();
    },

    /* The case and every part at rest; called only when one of them has left or taken its place. */
    rest({X, Y, cs, n, x0, y0, tiles, links, entry, core}) {
      rest.begin();
      const cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
      rest.put('caseShadow', cx, cy + cs * .15); rest.put('case', cx, cy);
      tiles.forEach((t, i) => rest.put('socket', X(i), Y(i)));
      tiles.forEach((t, i) => {
        if (t.busy) return;
        rest.put('under', X(i), Y(i) + cs * .015);
        if (t.kind) plate(rest, t, X(i), Y(i)); else rest.put('bed', X(i), Y(i));
      });
      rest.put('wash', cx, cy);
      for (const l of links) {
        const gap = lerp(.142, .046, sstep(0, 1, l.shut)) * cs, x = x0 + l.x * cs, y = y0 + l.y * cs;
        if (l.across) { rest.put('jaw:0', x, y - gap); rest.put('jaw:2', x, y + gap, {rot: Math.PI}); }
        else { rest.put('jaw:1', x + gap, y, {rot: quarter}); rest.put('jaw:3', x - gap, y, {rot: -quarter}); }
      }
      tiles.forEach((t, i) => { if (!t.busy) clamps(rest, t, X(i), Y(i), cs); });
      for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) rest.put('hub', x0 + c * cs, y0 + r * cs);
      rest.put('gen', x0 - SIDE * cs, entry.y); rest.put('rea', x0 + (n + SIDE) * cs, core.y);
      rest.end();
    },

    /* Everything that lights up or moves over it. */
    live(v, dt) {
      const {now, still, sinceStrike, sinceCrack} = v;
      const flicker = still ? 1 : .86 + .14 * noise(now * 19, 0, 2) + .1 * noise(now * 47, 3, 2);
      const dying = sinceStrike === null ? 1 : still ? 0 : clamp(1 - sinceStrike / .9) * (hash(Math.floor(now * 30), 1, 1) > .4 ? 1 : .2);
      const surge = still ? 1 : 1 + .8 * clamp(1 - sinceCrack / .8);
      lit.begin(); arc.begin(); ice.begin(); ring.begin(); air.begin();
      lamps(v, flicker * dying, surge); machines(v, dt, flicker, surge); arcs(v, flicker * dying, surge); black(v, dt); locked(v); lifted(v);
      lit.end(); arc.end(); ice.end(); ring.end(); air.end();
      sparks.begin(); brush.sparks.draw(sparks, dt); sparks.end();
    },

    /* The gauge: the poison as a lamp that burns down, the seconds, the grid's number and the icebreakers held. */
    hud({W, H, now, still, cx, cs, n, x0, y0, clock, number, breakers, arming}) {
      hud.begin();
      hud.put('gauge', cx, 32, {cell: GAUGE});
      const w = W - 20 - .84 * GAUGE, x = cx - w / 2, y = 32 - .37 * GAUGE, end = x + Math.max(4.1, w * clock.share - 4) + 4, col = clock.low ? [255, 70, 56] : [255, 178, 66];
      const beat = clock.low && !still ? .7 + .3 * Math.sin(now * 9) : 1;
      for (const [thick, a, c] of [[11, .22, col], [7, .55, col], [3, .95, hot(col, .65)]]) hud.tube(x + 4 - thick / 2, end - 4 + thick / 2, y, thick, c, a * beat);
      const row = 32 + .22 * GAUGE;
      words.clock.say(clock.text, 6 + 1.12 * GAUGE, row, clock.low ? '#ff6a58' : '#ffd08a');
      words.number.say(number, cx, row, '#c3d0dc');
      for (let i = 0; i < breakers.most; i++) {
        const hx = W - 6 - 1.12 * GAUGE + (1 - i) * 19, on = i < breakers.held;
        hud.put('hexagon', hx, row, {cell: LAMP, a: on ? 1 : .5});
        if (on) { hud.glow(hx, row, 12, [150, 215, 255], .7); hud.glow(hx, row, 5, WHITE, .9); }
      }
      hud.end();
      const under = y0 + (n + .5) * cs + 20, right = x0 + (n + .72) * cs;   // under the case, or beside it on a phone on its side
      if (!arming) words.arming.hide();
      else if (under < H - 8) words.arming.say(arming, cx, under, '#ff6a58');
      else words.arming.say(arming, (right + W) / 2, H * .6, '#ff6a58');
    },

    /* The moments that throw sparks. */
    moment(e, {X, Y, cs, n, x0, y0, tiles, light, core}) {
      const {spray} = brush.sparks, all = f => tiles.forEach((t, i) => f(t, X(i), Y(i), i)), c = e.cell;
      const moments = {
        landed() { for (const [a, b] of CORNERS) spray(X(c) + a * cs * .42, Y(c) + b * cs * .42, 3, {speed: 75, col: WARM, life: .26, size: .8, dir: Math.atan2(b, a), fan: 1.6}); },
        joined() { const {a, b, x, y} = e.link; if (light.has(b) && (a < 0 || light.has(a))) spray(x0 + x * cs, y0 + y * cs, 9, {speed: 110, col: ARC, life: .34}); },
        crept() { spray(X(c), Y(c), 14, {speed: 120, col: ICE}); },
        broke() { spray(X(c), Y(c), 26, {speed: 190, col: ICE, life: .55}); spray(X(c), Y(c), 12, {speed: 150, col: WARM}); },
        cracked() { spray(x0 + (n + SIDE) * cs, core.y, 40, {speed: 230, col: [170, 210, 255], life: .8}); all((t, x, y, i) => { if (light.has(i)) spray(x, y, 5, {speed: 120, col: ARC, life: .5}); }); },
        struck() { all((t, x, y) => { if (!t.kind) spray(x, y, 46, {speed: 260, col: [255, 110, 70], life: .8, size: 1.2}); }); },
      };
      if (moments[e.type]) moments[e.type]();
    },
  };

  /* Steel lit by its own line. */
  function lamps({tiles, X, Y}, a, surge) {
    tiles.forEach((t, i) => {
      if (t.lit <= 0 || !t.kind || t.busy) return;
      const rot = t.rot % 4 * quarter;
      lit.put('lamp:' + look(t), X(i), Y(i), {rot, a: t.lit * a, add: true});
      lit.put('spill:' + t.kind, X(i), Y(i), {rot, a: t.lit * a * .42 * surge, add: true});
    });
  }
  /* The generator always runs; the reactor is dark until the line reaches it, then its rotor runs up. */
  function machines({cs, n, x0, y0, entry, core, now, still, sinceCrack}, dt, flicker, surge) {
    const gx = x0 - SIDE * cs, gy = entry.y, rx = x0 + (n + SIDE) * cs, ry = core.y, on = core.lit;
    const hum = still ? .8 : .72 + .28 * Math.sin(now * 9) * Math.sin(now * 2.3);
    lit.put('genLit', gx, gy, {a: .75 * hum, add: true}); lit.glow(gx - cs * .02, gy, cs * .34, ARC, .4 * hum);
    if (!still) for (let k = 0; k < 3; k++) { const u = (now * 1.3 + k / 3) % 1; lit.glow(gx + (u - .5) * cs * .44, gy, cs * .07, WHITE, .6 * Math.sin(u * Math.PI), cs * .2); }
    if (!still) rotor += dt * (.6 + 22 * on);
    lit.put('rotor', rx, ry, {rot: rotor, a: .8}); lit.put('reaLit', rx, ry, {a: on * flicker, add: true});
    lit.glow(rx, ry, cs * .2, ARC, .22 + (still ? 0 : .1 * Math.sin(now * 2)) + .7 * on); lit.glow(rx, ry, cs * (.75 + .5 * (surge - 1)), ARC, .75 * on); lit.glow(rx, ry, cs * .16, WHITE, on);
    if (sinceCrack < .9 && !still) {   // a wave of light over the case as the core cracks
      const u = sinceCrack / .9, box = {x: x0 - .69 * cs, y: y0 - .5 * cs, w: (n + 1.38) * cs, h: (n + 1) * cs}, r = cs * (.4 + 7 * u);
      lit.ring(rx, ry, r + cs * .3, ARC, .42 * (1 - u), box); lit.ring(rx, ry, r, WHITE, .4 * (1 - u), box);
    }
  }
  /* The arc: a few strands that jump about the copper, with the same shift where two tiles meet. */
  function arcs(v, a, surge) {
    const {cs, n, x0, now, still, light, entry, core} = v, runs = liveRuns(light, v, BEND);
    if (!runs.length || a <= 0) return;
    runs.unshift([[x0 - .16 * cs, entry.y], [x0, entry.y]]);
    if (core.lit > 0) runs.push([[x0 + n * cs, core.y], [x0 + (n + .2) * cs, core.y]]);
    for (const [w, k] of [[.3, .05], [.2, .07], [.12, .09]]) arc.draw(runs, w * .65 * (.8 + .2 * surge) * cs, ARC, k * surge * a);
    const f = still ? 3 : now * 17, k = Math.floor(f), u = sstep(0, 1, f - k);
    const strand = (seed, amp) => runs.map(r => r.map(([x, y]) => {
      const i = Math.round(x * 2), j = Math.round(y * 2), off = q => (lerp(hash(i, j, seed + q + k * 7), hash(i, j, seed + q + k * 7 + 7), u) - .5) * amp * cs;
      return [x + off(1), y + off(2)];
    }));
    const [A, B, C] = [strand(1, .1), strand(90, .21), strand(300, .13)], thin = w => Math.max(.6, w * cs * .65);
    for (const [runs, w, col, k] of [[A, .075, ARC, .3], [A, .03, WHITE, 1], [B, .035, ARC, .4], [B, .013, WHITE, .75], [C, .016, WHITE, .7]]) arc.draw(runs, thin(w), col, k * a);
  }
  /* Black ICE: a saw that runs up while it arms, and flares when it strikes. */
  function black({tiles, X, Y, cs, now, still, armed, sinceArmed, sinceStrike}, dt) {
    const arming = armed < 1, beat = still ? .7 : .5 + .5 * Math.sin(now * (arming ? 13 : 3.2)), strike = sinceStrike === null ? 0 : clamp(1 - sinceStrike / 1.5);
    const red = clamp((arming ? .2 + .6 * beat * armed : .72 + .2 * beat) + clamp(1 - sinceArmed / .5) * .5 + strike), blur = still ? 0 : sstep(.35, .9, armed) * .42;
    if (!still) saw += dt * (1 + 15 * armed * armed);
    tiles.forEach((t, i) => {
      if (t.kind) return;
      const x = X(i), y = Y(i), rot = saw + i;
      ice.put('bedRed', x, y, {a: red, add: true}); ice.put('saw', x, y, {rot}); ice.put('sawBlur', x, y, {a: blur}); ice.put('sawSheen', x, y, {add: true});
      ice.put('sawDusk', x, y, {a: .3 + .5 * red}); ice.put('sawRed', x, y, {rot, a: red, add: true});
      ice.glow(x, y, cs * (.62 + .8 * strike), [200, 0, 6], .5 * red); ice.glow(x, y, cs * .2, [255, 14, 12], red); ice.glow(x, y, cs * .07, [255, 190, 170], red);
    });
  }
  /* Locked ICE: a striped clamp and frost; it shakes while held, and flies apart when it breaks. */
  function locked({tiles, X, Y, cs, now, still, cells, held, breakers}) {
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), h = held(i), frost = 'frost:' + i % 3;
      if (cells[i].lock) {
        const u = still ? 1 : clamp((now - t.lockAt) / .16), grown = still ? 1 : sstep(.1, 1, now - t.lockAt), shake = h && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * h : 0;
        ice.put(frost, x, y, {a: grown * (1 - .6 * h)}); ice.put('bracket', x + shake, y, {scale: lerp(1.5, 1, u * u) + .05 * h, a: u});
      } else if (!still && now - t.brokeAt < .4) {
        const u = (now - t.brokeAt) / .4, a = (1 - u) ** 2;
        ice.put('bracket', x, y, {scale: 1 + .5 * u, a, rot: .15 * u}); ice.put(frost, x, y, {scale: 1 + .15 * u, a});
      }
      if (h > 0) {   // how far the hold has come; red if there is no icebreaker to spend
        const points = [];
        for (let k = 0, last = Math.ceil(48 * h); k <= last; k++) { const a = -quarter + TAU * Math.min(h, k / 48); points.push([x + Math.cos(a) * cs * .68, y + Math.sin(a) * cs * .68]); }
        for (const [w, a] of [[.2, .16], [.12, .3], [.05, 1]]) ring.draw([points], w * .78 * cs, breakers.held ? [255, 196, 120] : RED, a);
      }
    });
  }
  /* Tiles in the air, over everything, with their open clamps under them. */
  function lifted({tiles, X, Y, cs}) {
    const up = tiles.map((t, i) => i).filter(i => tiles[i].busy);
    for (const i of up) { clamps(air, tiles[i], X(i), Y(i), cs); for (const [a, b] of CORNERS) air.put('hub', X(i) + a * cs / 2, Y(i) + b * cs / 2); }
    for (const i of up) {
      const t = tiles[i], x = X(i), y = Y(i), h = sstep(0, 1, t.lift);
      air.put('shadow', x + cs * .1 * h, y + cs * .17 * h, {a: .35 + .55 * h, scale: 1 + .06 * h}); plate(air, t, x, y - cs * .05 * h, 1 + .13 * h);
    }
  }
}

export const foundry = {name: 'foundry', turn: LOOK.turn.foundry, parts: PARTS, sheets, scene};
