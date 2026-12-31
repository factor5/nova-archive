/* Icebreaker: what every theme draws with (README 11.5), on Phaser. A theme draws its whole picture afresh from the state; the brush
   turns that into images kept in pools, so nothing is made or thrown away while playing. Lengths are CSS pixels, a picture's own size is
   in cells.
     layer(depth)    pictures and soft light: begin(), put(), glow(), tube(), end(); what is not drawn again between them goes away
     bent(depth)     pictures whose middle and rim are turned by different amounts: begin(), put(), end()
     plates(depth)   round pictures lying flat, seen from the side, the near or the far half of each: begin(), put(), end()
     strips(depth)   soft lines through points, such as an arc or a tube: begin(), draw(), end()
     veil(depth)     darkens what lies under it in rings round a point: draw()
     words(depth, …) a text
     sparks          the flying sparks: spray(), and draw(layer, dt) once a frame
   Phaser is passed in, never imported. */
import {TAU, clamp, hash, lerp, paint, sstep} from './kit.js';

const colour = ([r, g, b]) => (r << 16) | (g << 8) | b;
export const hot = (c, u) => c.map(v => Math.round(lerp(v, 255, u)));   // a colour on its way to white
const MOST_SPARKS = 260;
const RINGS_ROUND = 32;   // corners round a veil: too many to see, as its edges are soft
const HALF_ROUND = 24;   // corners along half of a plate's rim, an even number
const BENDS = 16;   // squares along a side of a bent picture: enough for a smooth curve
let brushes = 0;

/* The brush's own pictures, for a theme's parts: white, tinted as they are drawn. u: points a cell (they are stretched to size). */
export function* brushPictures(pics) {
  const white = (w, h, res, f) => paint(res, w, h, (x, y) => [255, 255, 255, f(x, y)]);
  const grain = (x, y) => (hash(Math.round(x * 999), Math.round(y * 999), 1) - .5) / 255;   // so faint light shows no steps
  pics.glow = yield* white(2, 2, 64, (x, y) => { const d = Math.hypot(x, y); return d < 1 ? (1 - d * d) ** 2.4 + grain(x, y) : 0; });
  pics.line = yield* white(.5, 2, 32, (x, y) => sstep(1, .3, Math.abs(y)));   // across a strip; its middle half is the line's width
  pics.streak = yield* white(2, 2, 32, (x, y) => sstep(1, 0, Math.abs(y)) * sstep(-1, .7, x) * sstep(1, .8, x));   // a spark, its head to the right
  pics.ring = yield* white(2, 2, 128, (x, y) => { const d = Math.hypot(x, y); return sstep(.76, .94, d) * sstep(1, .95, d); });
  /* A shard: a slim crystal, its left facets in the light, a bright ridge between them. */
  pics.shard = yield* paint(160, .4, .62, (x, y) => {
    const u = Math.abs(x) / .155, v = Math.abs(y) / .27, d = u + v, waist = y + .06 - .14 * u;
    if (d > 1.08) return [0, 0, 0, 0];
    const facet = (x < 0 ? .78 : .42) + (waist < 0 ? .2 : -.08), ridge = .5 * sstep(.15, 0, u) + .3 * sstep(.022, 0, Math.abs(waist)) + .4 * sstep(.8, .98, d), light = 255 * clamp(facet + ridge + .12 * (1 - v));
    return [light, light, light, .94 * sstep(1.06, .97, d)];
  });
  const round = d => sstep(1, .5, d);
  pics.tubeEnd = yield* white(1, 2, 32, (x, y) => round(Math.hypot(x - .5, y)));
  pics.tubeMid = yield* white(.25, 2, 32, (x, y) => round(Math.abs(y)));
}
/* The clock's light in a gauge, for the themes whose clock is a fluid: brightest at its end, 1 unit high for a tube about half as thick. */
export function* clockFluid() {
  return yield* paint(64, 4, 1, (x, y) => {
    const d = Math.abs(y) * 2, u = x / 4 + .5;
    return [255, 255, 255, (.3 + .7 * u) * sstep(0, .02, u) * (.22 * sstep(1, .6, d) + .5 * sstep(.68, .42, d) + .45 * sstep(.4, .16, d))];
  });
}
/* The greys from black to white, left to right: what a veil() is drawn with. */
export function* veilGreys() { return yield* paint(1, 256, 4, x => { const v = x + 127.5; return [v, v, v, 1]; }); }
export const BRUSH_PICTURES = ['glow', 'line', 'streak', 'ring', 'shard', 'tubeEnd', 'tubeMid'];

/* A quarter turn on its way: a little too far, and back. */
export const eased = u => (u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2) + .035 * Math.sin(clamp((u - .6) / .4) * Math.PI);
/** How far tile t is turned as drawn, in radians. */
export const facing = t => (t.rot % 4 + (t.part ? eased(t.part) : 0)) * Math.PI / 2;
/** Tile t's picture `name` (kit.js `quarters`) as it turns: the next quarter's light fades in over this one's. askew: radians
    it is out of line by, as it shakes. */
export function putTurned(layer, name, t, x, y, scale = 1, askew = 0) {
  const q = t.rot % 4, rot = facing(t) + askew;
  layer.put(`${name}:${q}`, x, y, {rot, scale});
  if (t.part) layer.put(`${name}:${(q + 1) % 4}`, x, y, {rot, scale, a: eased(t.part)});
}

/** The same for a tile that is wrung round like flesh, on a bent() layer: its middle goes first and the rim follows. */
export function putWrung(layer, name, t, x, y, scale = 1, tint = undefined) {
  const q = t.rot % 4, turn = far => (q + (t.part ? eased(clamp(t.part * 1.5 - .5 * far)) : 0)) * Math.PI / 2;
  layer.put(`${name}:${q}`, x, y, turn, {scale, tint});
  if (t.part) layer.put(`${name}:${(q + 1) % 4}`, x, y, turn, {scale, tint, a: eased(t.part)});
}

/** How far a hold on locked ICE has come, h 0 to 1: a ring of drops round the tile. col: holdColour(). */
export function putHold(layer, x, y, cs, h, col) {
  const DROPS = 24;
  for (let k = 0; k < DROPS; k++) {
    const f = clamp(h * DROPS - k), a = -TAU / 4 + (k + .5) * TAU / DROPS;
    layer.glow(x + Math.cos(a) * cs * .7, y + Math.sin(a) * cs * .7, cs * (.08 + .05 * f), col, .22 + .78 * f);
  }
}

/* What the ring of a hold shows it will spend: the theme's own colour for an icebreaker, one colour in every theme for the clock's
   time, the theme's `none` if there is nothing to spend. */
const PAY_TIME = [196, 255, 40];
export const holdColour = (breakers, own, none) => ({breaker: own, time: PAY_TIME})[breakers.pays] || none;
/** How bright icebreaker i of the HUD is: 1 if it is held, else dim, and brighter as time over the clock's limit fills the next one. */
export const lampOf = (breakers, i, dim) => i < breakers.held ? 1 : dim + (i === breakers.held ? .55 * breakers.filled : 0);

export function createBrush(Phaser, scene) {
  const {ADD, MULTIPLY, NORMAL} = Phaser.BlendModes, known = new Set(), own = `ib${++brushes}:`;   // own: a run's textures never meet those of the run before
  let set = null, D = 1, cs = 1;
  const frame = name => { const f = set.frames[name]; if (!f) throw new Error(`no picture "${name}"`); return f; };

  /* Draw with this set from now on. Its canvases become textures, and those of sets that are gone go. */
  function use(next, ratio, cell) {
    D = ratio; cs = cell;
    if (next === set) return;
    const before = set;
    set = next;
    for (const [key, {canvas, frames}] of set.sheets) if (!known.has(key)) {
      const t = scene.textures.create(own + key, canvas, canvas.width, canvas.height);
      for (const [name, f] of Object.entries(frames)) t.add(name, 0, f.x, f.y, f.w, f.h);
      known.add(key);
    }
    for (const key of known) if (!set.sheets.has(key) && !(before && before.sheets.has(key))) { scene.textures.remove(own + key); known.delete(key); }
  }

  /* Things made once with make() and handed out again from the first at every begin(); end() hides what was not asked for. */
  function pooled(make) {
    const pool = [];
    let used = 0;
    return {
      next() { const o = pool[used] || (pool[used] = make()); used++; return o; },
      begin() { used = 0; },
      end() { for (let i = used; i < pool.length && pool[i].visible; i++) pool[i].setVisible(false); },
    };
  }

  function layer(depth) {
    const pool = pooled(() => scene.add.image(0, 0, '__WHITE').setDepth(depth));
    const next = (name, f) => {
      const im = pool.next();
      if (im.shows !== f) { im.setTexture(own + f.sheet, name); im.shows = f; im.setOrigin(.5, .5); if (im.isCropped) im.setCrop(); }
      return im;
    };
    const place = (im, x, y, sx, sy, rot, a, add, tint) => im.setPosition(x, y).setScale(sx, sy).setRotation(rot).setAlpha(Math.min(1, a)).setBlendMode(add ? ADD : NORMAL).setTint(tint).setVisible(true);
    const L = {
      begin: pool.begin, end: pool.end,
      /* A picture with its middle at x, y; tinted if given a colour. cell: the size of a cell it is drawn for (default the grid's). At
         rest it sits on whole points of the screen, so it stays sharp. */
      put(name, x, y, {a = 1, rot = 0, scale = 1, add = false, cell = cs, col = null} = {}) {
        if (a <= .003) return;
        const f = frame(name), im = next(name, f), k = f.cw * cell / f.w * scale, still = scale === 1 && Math.abs(k * D - 1) < .02;
        if (still && Math.abs(rot % (Math.PI / 2)) < 1e-6) { x = (Math.round(x * D - f.w / 2) + f.w / 2) / D; y = (Math.round(y * D - f.h / 2) + f.h / 2) / D; }
        place(im, x, y, still ? 1 / D : k, still ? 1 / D : k, rot, a, add, col ? colour(col) : 0xffffff);
      },
      /* A picture stretched over w x h, its middle at x, y; tinted if given a colour. */
      stretch(name, x, y, w, h, {a = 1, rot = 0, add = false, col = null} = {}) {
        if (a <= .003 || w <= 0 || h <= 0) return null;
        const f = frame(name);
        return place(next(name, f), x, y, w / f.w, h / f.h, rot, a, add, col ? colour(col) : 0xffffff);
      },
      /* Added light: a round soft glow of radius r (ry: an oval). */
      glow(x, y, r, col, a = 1, ry = r) { L.stretch('glow', x, y, 2 * r, 2 * ry, {a, add: true, col}); },
      /* Added light: a tube h thick from x1 to x2 along y, with round ends. */
      tube(x1, x2, y, h, col, a) {
        const r = h / 2, from = x1 + r, to = Math.max(from, x2 - r), o = {a, add: true, col};
        L.stretch('tubeEnd', from - r / 2, y, r, h, o); L.stretch('tubeMid', (from + to) / 2, y, to - from, h, o); L.stretch('tubeEnd', to + r / 2, y, r, h, {...o, rot: Math.PI});
      },
      /* Added light: a ring of light of radius r that shows only inside the box {x, y, w, h}. */
      ring(x, y, r, col, a, box) {
        const im = L.stretch('ring', x, y, 2 * r, 2 * r, {a, add: true, col});
        if (!im) return;
        const k = im.frame.width / (2 * r), left = clamp((box.x - x + r) * k, 0, im.frame.width), top = clamp((box.y - y + r) * k, 0, im.frame.height);
        im.setCrop(left, top, clamp((box.x + box.w - x + r) * k, 0, im.frame.width) - left, clamp((box.y + box.h - y + r) * k, 0, im.frame.height) - top);
        im.shows = null;   // so the next picture on this image sets it up afresh
      },
    };
    return L;
  }

  /* A picture on a net of BENDS x BENDS squares; every knot of the net is turned on its own. */
  function bent(depth) {
    const pool = pooled(() => {
      const mesh = scene.add.mesh2d(0, 0, '__WHITE', [], []).setDepth(depth), I = [], row = BENDS + 1;
      for (let j = 0; j < BENDS; j++) for (let i = 0; i < BENDS; i++) { const k = j * row + i; I.push(k, k + 1, k + row, 0, k + 1, k + row, k + row + 1, 0); }
      mesh.indicesOrdered = I;
      return mesh.setUseOrderedIndices(true);
    });
    return {
      begin: pool.begin, end: pool.end,
      /* turn(far): the angle in radians, far 0 in the middle to 1 near the rim. tint: a colour to darken it by. */
      put(name, x, y, turn, {a = 1, scale = 1, tint = [255, 255, 255]} = {}) {
        if (a <= .003) return;
        const f = frame(name), mesh = pool.next();
        if (mesh.shows !== f) { mesh.setTexture(own + f.sheet, name); mesh.shows = f; }
        const {u0, u1, v0, v1} = mesh.frame, V = mesh.vertices, w = f.cw * cs * scale, h = f.ch * cs * scale;
        let v = 0;
        for (let j = 0; j <= BENDS; j++) for (let i = 0; i <= BENDS; i++) {
          const p = i / BENDS - .5, q = j / BENDS - .5, way = turn(Math.min(1, Math.hypot(p, q) / .62)), c = Math.cos(way), s = Math.sin(way);
          V[v++] = x + (p * c) * w - (q * s) * h; V[v++] = y + (p * s) * w + (q * c) * h; V[v++] = lerp(u0, u1, i / BENDS); V[v++] = lerp(v0, v1, j / BENDS);
        }
        mesh.setTint(colour(tint)).setAlpha(Math.min(1, a)).setBlendMode(NORMAL).setVisible(true);
      },
    };
  }

  /* A round picture turned about its own middle, then squashed and tilted: an image can only be turned last. */
  function plates(depth) {
    const pool = pooled(() => {
      const mesh = scene.add.mesh2d(0, 0, '__WHITE', [], []).setDepth(depth), I = [];
      for (let k = 1; k < HALF_ROUND; k += 2) I.push(k, 0, k + 1, 0, 0, k + 1, k + 2, 0);   // Phaser draws triangles in pairs that share a side
      mesh.indicesOrdered = I;
      return mesh.setUseOrderedIndices(true);
    });
    return {
      begin: pool.begin, end: pool.end,
      /* near: the half towards you (the lower one) or the other. spin: how far it is turned about its middle, tilt: how far its longer
         side leans, in radians. flat: its height for its width, 0 to 1. Nothing of the picture outside its largest circle shows. */
      put(name, x, y, near, {spin = 0, tilt = 0, flat = 1, scale = 1, a = 1, add = false} = {}) {
        if (a <= .003) return;
        const f = frame(name), mesh = pool.next();
        if (mesh.shows !== f) { mesh.setTexture(own + f.sheet, name); mesh.shows = f; }
        const {u0, u1, v0, v1} = mesh.frame, V = mesh.vertices, R = f.cw * cs * scale / 2, c = Math.cos(tilt), s = Math.sin(tilt);
        let v = 0;
        V[v++] = x; V[v++] = y; V[v++] = (u0 + u1) / 2; V[v++] = (v0 + v1) / 2;
        for (let k = 0; k <= HALF_ROUND; k++) {
          const way = (near ? 0 : Math.PI) + k / HALF_ROUND * Math.PI, p = Math.cos(way) * R, q = Math.sin(way) * R * flat;
          V[v++] = x + p * c - q * s; V[v++] = y + p * s + q * c; V[v++] = lerp(u0, u1, .5 + .5 * Math.cos(way - spin)); V[v++] = lerp(v0, v1, .5 + .5 * Math.sin(way - spin));
        }
        mesh.setAlpha(Math.min(1, a)).setBlendMode(add ? ADD : NORMAL).setVisible(true);
      },
    };
  }

  function strips(depth) {
    const pool = pooled(() => scene.add.mesh2d(0, 0, '__WHITE', [], []).setDepth(depth));
    return {
      begin: pool.begin, end: pool.end,
      /* Along runs of points [[x, y], …], w wide with soft sides: added light, or with add false a colour laid over what is there.
         picture: another one than `line`, as high as the strip is wide; a point [x, y, u] then shows it u of the way along, 0 to 1, so a
         strip can change colour or fade from point to point. */
      draw(runs, w, col, a, add = true, picture = 'line') {
        if (a <= .003 || !runs.length) return;
        const f = frame(picture), mesh = pool.next();
        if (mesh.shows !== f) { mesh.setTexture(own + f.sheet, picture); mesh.shows = f; }
        const {u0, u1, v0, v1} = mesh.frame, V = mesh.vertices, I = mesh.indices;
        let v = 0, t = 0;
        for (const r of runs) for (let i = 0; i < r.length; i++) {   // two corners at each point, square to the way the run goes there
          const [x, y, at = .5] = r[i], u = lerp(u0, u1, at), [px, py] = r[Math.max(0, i - 1)], [nx, ny] = r[Math.min(r.length - 1, i + 1)], dx = nx - px, dy = ny - py, len = Math.hypot(dx, dy) || 1, ox = -dy / len * w, oy = dx / len * w, k = v / 4;
          V[v++] = x + ox; V[v++] = y + oy; V[v++] = u; V[v++] = v0; V[v++] = x - ox; V[v++] = y - oy; V[v++] = u; V[v++] = v1;
          if (i) { I[t++] = k - 2; I[t++] = k - 1; I[t++] = k; I[t++] = 0; I[t++] = k - 1; I[t++] = k; I[t++] = k + 1; I[t++] = 0; }
        }
        V.length = v; I.length = t; mesh.indicesOrdered = I;
        mesh.setUseOrderedIndices(true).setTint(colour(col)).setAlpha(Math.min(1, a)).setBlendMode(add ? ADD : NORMAL).setVisible(true);
      },
    };
  }

  /* One net of rings; it needs the picture `greys` (veilGreys). */
  function veil(depth) {
    let mesh = null, rings = 0;
    return {
      /* Round x, y out to radius r: levels, evenly from the middle outwards, say how much is left of what lies under it, 0 none to 1 all. */
      draw(x, y, r, levels) {
        const f = frame('greys'), row = RINGS_ROUND + 1;
        if (!mesh) mesh = scene.add.mesh2d(0, 0, '__WHITE', [], []).setDepth(depth).setBlendMode(MULTIPLY);
        if (mesh.shows !== f) { mesh.setTexture(own + f.sheet, 'greys'); mesh.shows = f; }
        if (rings !== levels.length) {
          const I = [];
          rings = levels.length;
          for (let j = 0; j < rings - 1; j++) for (let i = 0; i < RINGS_ROUND; i++) { const k = j * row + i; I.push(k, k + 1, k + row, 0, k + 1, k + row, k + row + 1, 0); }
          mesh.indicesOrdered = I; mesh.setUseOrderedIndices(true);
        }
        const {u0, u1, v0, v1} = mesh.frame, V = mesh.vertices, far = r / Math.cos(Math.PI / RINGS_ROUND);   // its flat sides lie outside r
        let v = 0;
        for (let j = 0; j < rings; j++) for (let i = 0; i < row; i++) {
          const a = i / RINGS_ROUND * TAU, d = far * j / (rings - 1);
          V[v++] = x + Math.cos(a) * d; V[v++] = y + Math.sin(a) * d; V[v++] = lerp(u0, u1, (clamp(levels[j]) * 255 + .5) / 256); V[v++] = (v0 + v1) / 2;
        }
        V.length = v;
      },
    };
  }

  /* shadow: how far a soft shadow, or a halo in the colour given to say(), reaches. */
  const words = (depth, {size, font, weight = 700, shadow = 0}) => {
    const t = scene.add.text(0, 0, '', {fontFamily: font, fontStyle: String(weight), fontSize: size + 'px', color: '#fff', resolution: D}).setOrigin(.5, .5).setDepth(depth);
    if (shadow) t.setPadding(shadow).setShadow(0, 0, '#000', shadow, true, true);
    return {
      say(text, x, y, col, halo = '#000') { if (t.style.resolution !== D) t.setResolution(D); if (t.text !== text) t.setText(text); if (t.style.color !== col) t.setColor(col); if (shadow && t.style.shadowColor !== halo) t.setShadowColor(halo); t.setPosition(x, y).setVisible(true); },
      hide() { t.setVisible(false); },
    };
  };

  const flying = [], sparks = {
    /* count sparks from x, y: speed in pixels a second, towards dir within fan (default all round), falling by fall. */
    spray(x, y, count, {speed = 90, col = [255, 190, 110], life = .4, size = 1, dir = 0, fan = TAU, fall = 260} = {}) {
      for (let i = 0; i < count && flying.length < MOST_SPARKS; i++) {
        const way = dir + (Math.random() - .5) * fan, v = speed * (.3 + .9 * Math.random());
        flying.push({x, y, vx: Math.cos(way) * v, vy: Math.sin(way) * v, t: 0, life: life * (.5 + .8 * Math.random()), col, size, fall});
      }
    },
    draw(layer, dt) {
      for (let i = flying.length - 1; i >= 0; i--) {
        const p = flying[i];
        p.t += dt;
        if (p.t > p.life) { flying.splice(i, 1); continue; }
        const drag = Math.max(0, 1 - 2 * dt);
        p.vx *= drag; p.vy = (p.vy + p.fall * dt) * drag; p.x += p.vx * dt; p.y += p.vy * dt;
        const a = 1 - p.t / p.life, long = Math.max(2, Math.hypot(p.vx, p.vy) * .022), way = Math.atan2(p.vy, p.vx);
        layer.glow(p.x, p.y, 4.5 * p.size, p.col, .5 * a);
        layer.stretch('streak', p.x - Math.cos(way) * long / 2, p.y - Math.sin(way) * long / 2, long + 1, 2.2 * p.size, {a, rot: way, add: true, col: hot(p.col, .6 * a)});
      }
    },
  };
  return {use, layer, bent, plates, strips, veil, words, sparks, destroy() { for (const key of known) scene.textures.remove(own + key); known.clear(); }};
}
