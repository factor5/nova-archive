/* Spice Run: the frame around the play area, a wind-worn rock ledge (README 10.11). Page only, no Phaser: it adds painted canvases to
   the engine's top bar, frame and corners (their places are in frame.css, .drk-*), and follows the run:
   - scenes/ledge.js paints each picture's layers (day, night and the storm's dust over each) once for a level and a size, a few
     milliseconds a frame so that nothing stalls: under the start screen, and the next level's under the vision card. Until a new
     set is ready the old one stays (stretched, if the phone was turned); before the first, frame.css shows plain rock.
   - The layers kept are blended into the canvases on the page only when the shared light source (scenes/light.js) has changed enough
     to see: night as it falls, the dust as the storm's front comes close.
   - The corner stars turn once when a level is cleared, and the bank of sand under the bar drifts (frame.css); neither with reduced motion.
   The canvases belong to the game screen: Play again keeps them, painted, and they go when the engine removes the screen. */
import {C as LOOK} from './tuning.js';
import {mix, css, FRAME} from './scenes/look.js';
import {sandPalette} from './scenes/light.js';
import {SIDE, STAR, BANK, wearAt, stuff, ledgeAt, starAt, barAt, bankAt, painter} from './scenes/ledge.js';

const OUT = 6;      // CSS pixels the ledge reaches past .gframe on every side (its margin; frame.css)
const STEPS = 64;   // night and dust are blended anew in steps this fine
const CORNERS = ['tl', 'tr', 'bl', 'br'], LAYERS = ['day', 'night', 'dustDay', 'dustNight'];
const clamp = v => Math.max(0, Math.min(1, v));
const shown = new WeakMap();   // the frame of each game screen

function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* The frame of a game screen root (made on its first run, kept for the next ones). */
export function rockFrame(root, {reducedMotion}) {
  let f = shown.get(root);
  if (!f) shown.set(root, f = makeFrame(root, reducedMotion));
  f.fresh();
  return f;
}

function makeFrame(root, still) {
  const bar = root.querySelector('.gbar'), box = root.querySelector('.gframe');
  const show = (name, into) => { const c = canvasOf(1, 1); c.className = 'drk drk-' + name; c.setAttribute('aria-hidden', 'true'); into.append(c); return c; };
  const bank = document.createElement('div');
  bank.className = 'drk-bank'; bank.setAttribute('aria-hidden', 'true');
  const stars = CORNERS.map(k => show('star', box.querySelector('.gc.' + k)));
  const views = {bar: show('bar', bar), top: show('top', box), left: show('left', box), right: show('right', box), bottom: show('bottom', box), bank: show('sand', bank)};
  stars.forEach((c, i) => { views['star' + i] = c; });
  bar.append(bank);

  let size = null, set = null, job = null, blend = '', fade = null, turns = 0, spins = [];
  const measure = () => { size = {w: box.clientWidth + 2 * OUT, h: box.clientHeight + 2 * OUT, bw: bar.clientWidth, bh: bar.clientHeight}; };
  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(box); ro.observe(bar);

  /* A level's set of pictures at the size now: what tells it from another, and its painting, one row at a time (a generator that
     returns the set). */
  const sizeNow = () => [size.w, size.h, size.bw, size.bh].join();
  const res = () => Math.min(LOOK.frameRes, Math.max(1, window.devicePixelRatio || 1));
  const keyOf = level => [wearAt(level, LOOK.frameWear), sandPalette(level).base, sizeNow(), res()].join();
  function* paint(level) {
    const {w, h, bw, bh} = size, made = sizeNow(), r = res(), m = stuff(level), wear = wearAt(level, LOOK.frameWear), ledge = ledgeAt(m, wear, w, h), pics = {};
    const tall = h - SIDE.top - SIDE.bottom + 1;   // a pixel under the bottom strip, so no seam shows
    const plan = [
      ['top', ledge, w, SIDE.top], ['bottom', ledge, w, SIDE.bottom, 0, h - SIDE.bottom],
      ['left', ledge, SIDE.left, tall, 0, SIDE.top], ['right', ledge, SIDE.right, tall, w - SIDE.right, SIDE.top],
      ...CORNERS.map((_, i) => ['star' + i, starAt(m, wear, i), STAR, STAR]),
      ['bar', barAt(m), bw, bh + 8], ['bank', bankAt(m), BANK.tile, BANK.h],
    ];
    for (const [name, at, cw, ch, x0, y0] of plan) {
      const W = Math.max(1, Math.round(cw * r)), H = Math.max(1, Math.round(ch * r)), p = painter({at, m, W, H, res: r, x0, y0});
      while (p.step()) yield;
      pics[name] = {};
      for (const k of LAYERS) {
        const c = canvasOf(W, H);
        c.getContext('2d').putImageData(new ImageData(p.out[k], W, H), 0, 0);
        pics[name][k] = c;
      }
      yield;
    }
    return {level, pics, size: made};
  }

  /* Paint for up to ms milliseconds; a set that is ready waits in job until its level starts. */
  function work(level, ms) {
    const key = keyOf(level);
    if (set && set.key === key) { if (job && job.key !== key) job = null; return; }
    if (!job || job.key !== key) job = {key, rows: paint(level), set: null};
    const until = performance.now() + ms;
    while (!job.set && performance.now() < until) {
      const {done, value} = job.rows.next();
      if (done) job.set = {...value, key};
    }
  }

  /* Show the set that is ready: the one shown before fades into it, unless the size changed. */
  function swap(t) {
    fade = null;
    if (set && !still && set.size === job.set.size) {
      const old = {};
      for (const k in views) { old[k] = canvasOf(views[k].width, views[k].height); old[k].getContext('2d').drawImage(views[k], 0, 0); }
      fade = {old, t0: t};
    }
    set = job.set; job = null; blend = '';
    for (const k in views) {
      const v = views[k], {width, height} = set.pics[k].day, n = k === 'bank' ? Math.ceil(size.bw / BANK.tile) + 1 : 1;   // the bank: a tile more than fits, to drift by
      v.width = width * n; v.height = height;
      if (k === 'bank') v.style.width = n * BANK.tile + 'px';
    }
    root.classList.add('drk-on');
  }

  /* Blend the kept layers: dark and dust 0 to 1, a new set shown by in (0 to 1). */
  function draw(dark, dust, shownBy) {
    for (const k in views) {
      const v = views[k], x = v.getContext('2d'), p = set.pics[k], W = p.day.width;
      const lay = (pic, a, how) => {
        if (a <= 0) return;
        x.globalAlpha = a; x.globalCompositeOperation = how;
        for (let i = 0; i < v.width; i += W) x.drawImage(pic, i, 0);
      };
      x.clearRect(0, 0, v.width, v.height);
      lay(p.day, 1 - dark, 'source-over'); lay(p.night, dark, 'lighter');
      lay(p.dustDay, dust * (1 - dark), 'source-over'); lay(p.dustNight, dust * dark, 'source-over');
      if (shownBy < 1) {
        x.globalAlpha = shownBy; x.globalCompositeOperation = 'destination-in'; x.fillRect(0, 0, v.width, v.height);
        x.globalAlpha = 1 - shownBy; x.globalCompositeOperation = 'lighter'; x.drawImage(fade.old[k], 0, 0);
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
    // the bar's buttons, smooth stone in the same light, and its words
    const of = ([a, b]) => mix(a, b, dark), rock = mix(of(FRAME.rock), of(FRAME.dust), 0.45 * dust), put = (n, c) => bar.style.setProperty('--drk-' + n, css(c));
    put('lit', mix(rock, FRAME.lit, 0.12)); put('low', mix(rock, of(FRAME.dark), 0.55));
    put('rim', mix(rock, of(FRAME.rim), 0.4)); put('ink', mix(mix(FRAME.ink[0], FRAME.inkDust, dust), FRAME.ink[1], dark));
  }

  let light = {dark: 0, dust: 0};
  return {
    /* A new run: stars still turning from the last one stop. */
    fresh() { turns = 0; for (const a of spins) a.cancel(); spins = []; },

    /* Every frame, paused or not. s: the state; li: the world's light (light.js), null before the world's first frame. */
    follow(s, li) {
      const t = performance.now(), card = s.mode === 'card', playing = root.dataset.phase === 'play';
      // on the card the next level's set is painted ahead and waits, unless the phone was turned: then this level's comes first
      const ahead = card && set && set.size === sizeNow();
      if (size.w > 40 && size.h > 80) work(ahead ? s.level + 1 : s.level, LOOK.framePaint[card || !playing ? 1 : 0]);
      if (job && job.set && !ahead) swap(t);
      for (const a of spins) if (playing ? a.playState === 'paused' : a.playState === 'running') playing ? a.play() : a.pause();
      if (!set) return;
      const [far, near] = LOOK.frameDust, step = v => Math.round(clamp(v) * STEPS) / STEPS;
      light = {dark: step(li ? li.dark : 0), dust: step(li ? (li.shade.y - far) / (near - far) : 0)};
      const shownBy = fade ? clamp((t - fade.t0) / 1000 / LOOK.frameFade) : 1, want = [light.dark, light.dust, shownBy].join();
      if (want === blend) return;
      blend = want;
      draw(light.dark, light.dust, shownBy);
      if (shownBy >= 1) fade = null;
    },

    /* The frame's events: a cleared level turns the stars once, all the way round, so their light ends where it began. */
    events(list) {
      for (const e of list) {
        if (e.type !== 'levelCleared' || still) continue;
        turns++;
        spins = stars.map(c => c.animate([{transform: 'rotate(0deg)'}, {transform: 'rotate(360deg)'}], {duration: LOOK.starTurn * 1000, easing: 'cubic-bezier(.3,.1,.2,1)'}));
      }
    },

    /* For the tests: the level painted (0 before the first), how dark and dusty it is shown, how often the stars have
       turned in this run, and whether it is painted for the screen as it is now (not stretched). */
    state: () => ({level: set ? set.level : 0, dark: light.dark, dust: light.dust, turns, fits: !!set && set.size === sizeNow()}),
  };
}
