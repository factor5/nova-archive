/* Spice Run: the look of the engine's panels, weathered parchment (README 10.12). Page only, no Phaser: the engine calls panelLook each
   time it has drawn a panel (../engine/README.md, "The panels' look"); the canvases it adds here are placed by frame.css (.dpn-*).
   - scenes/parchment.js paints each picture once for a panel's width, a few milliseconds a frame so that nothing stalls: first what the
     open panel needs, then the rest ahead, under the start screen and in play. Until a panel's pictures are ready, frame.css shows it
     as plain parchment.
   - One sheet, as tall as a panel can be, serves every panel: its top part and its foot are joined softly at the panel's height, under
     the fold. Buttons are cut from four tiles the same way. The endings' bites and drift are laid over the sheet.
   - Nothing moves but a button pressing in (frame.css) and one glint over a new best score, not with reduced motion.
   The pictures belong to the game screen and go with it; what lies round a panel goes when the panel does. */
import {C as LOOK} from './tuning.js';
import {DIED} from './scenes/text.js';
import * as P from './scenes/parchment.js';

const JOIN = 28;            // CSS pixels over which two parts of a picture fade into each other
const SLACK = 40;           // the sheet is painted for heights in steps this large, so a small change of the screen paints nothing anew
const TILE = {w: 312, h: 64};   // the tiles the buttons are cut from; a larger button stretches them
const SHADOW = {sheet: [9, 4, 0.6], tile: [3, 2, 0.5], seal: [4, 3, 0.55], gem: [2, 1.5, 0.5], plaque: [4, 2, 0.5]};   // blur, drop, strength
const TILES = ['plainUp', 'plainDown', 'hotUp', 'hotDown'];
const NEEDS = {start: ['seal'], settings: ['wave'], over: ['plaque', 'gemOn', 'gemOff'], worm: ['cutTop', 'rimTop', 'cutSide', 'rimSide'], storm: ['drift']};
const BASE = ['sheet', 'fold', ...TILES], ALL = [...BASE, ...Object.values(NEEDS).flat()];
const shown = new WeakMap();   // the panels' look of each game screen

function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const ctx = c => c.getContext('2d');

/* The engine's hook: dress the panel el it has just drawn. Returns what takes the look off again. */
export function panelLook(el, info) {
  const root = el.closest('.game');
  if (!shown.has(root)) shown.set(root, makeLook(root, el));
  return shown.get(root)(info);
}

/* A picture with a soft shadow to its lower right. */
function shadowed(pic, [blur, drop, strength], r) {
  const c = canvasOf(pic.width, pic.height), x = ctx(c);
  x.shadowColor = `rgba(20,8,2,${strength})`; x.shadowBlur = blur * r; x.shadowOffsetX = drop * r / 2; x.shadowOffsetY = drop * r;
  x.drawImage(pic, 0, 0);
  return c;
}

/* A picture at another length along one side: its two ends kept as they are, faded into each other in the middle; stretched if it is
   too short. */
function joined(pic, size, upright, band) {
  const have = upright ? pic.height : pic.width;
  if (have === size) return pic;
  const make = () => (upright ? canvasOf(pic.width, size) : canvasOf(size, pic.height)), c = make(), x = ctx(c);
  if (have < size) { x.drawImage(pic, 0, 0, c.width, c.height); return c; }
  const half = Math.min(band, size / 2) / 2, end = make(), y = ctx(end);
  const fade = (x, from, to) => {
    const g = upright ? x.createLinearGradient(0, size / 2 - half, 0, size / 2 + half) : x.createLinearGradient(size / 2 - half, 0, size / 2 + half, 0);
    g.addColorStop(0, `rgba(0,0,0,${from})`); g.addColorStop(1, `rgba(0,0,0,${to})`);
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  };
  x.drawImage(pic, 0, 0); fade(x, 1, 0);
  y.drawImage(pic, upright ? 0 : size - have, upright ? size - have : 0); fade(y, 0, 1);
  x.globalCompositeOperation = 'lighter'; x.drawImage(end, 0, 0);
  return c;
}

function makeLook(root, el) {
  const stage = el.parentNode, pics = {};
  const dpr = Math.max(1, window.devicePixelRatio || 1), sheetRes = Math.min(LOOK.sheetRes, dpr), res = Math.min(LOOK.pieceRes, dpr);
  let open = null, size = null, job = null, loop = 0;

  // ---------------------------------------------------------------- painting
  /* How each picture is painted at the size now: its place function, its box in CSS pixels, pixels per CSS pixel, and key, which
     tells whether the one kept still fits. */
  function plan(name) {
    const {w, h} = size, {top, side} = P.BITES;
    const tile = (hot, down) => ({at: P.tileAt(TILE.w, TILE.h, hot, down), w: TILE.w + 2 * P.TILE_PAST, h: TILE.h + 2 * P.TILE_PAST, shadow: down ? null : SHADOW.tile});
    const bite = (at, b) => ({at, w: P.biteBox(b), h: P.biteBox(b), res: sheetRes});
    switch (name) {
      case 'sheet': return {at: P.sheetAt(w, h), w: w + 2 * P.PAST, h: h + 2 * P.PAST, res: sheetRes, key: [w, h].join()};
      case 'fold': return {at: P.foldAt, w: w + 2 * P.PAST, h: P.FOLD, res: sheetRes, over: true, key: String(w)};
      case 'drift': return {at: P.driftAt(w), w: w + 2 * P.PAST, h: P.DRIFT.up + P.DRIFT.down, res: sheetRes, key: String(w)};
      case 'cutTop': return bite(P.cutAt(top), top);
      case 'cutSide': return bite(P.cutAt(side), side);
      case 'rimTop': return {...bite(P.rimAt(top), top), over: true};
      case 'rimSide': return {...bite(P.rimAt(side), side), over: true};
      case 'plainUp': return tile(false, false);
      case 'plainDown': return tile(false, true);
      case 'hotUp': return tile(true, false);
      case 'hotDown': return tile(true, true);
      case 'seal': return {at: P.sealAt, w: P.SEAL, h: P.SEAL, shadow: SHADOW.seal};
      case 'gemOn': return {at: P.gemAt(true), ...P.GEM, shadow: SHADOW.gem};
      case 'gemOff': return {at: P.gemAt(false), ...P.GEM};
      case 'plaque': return {at: P.plaqueAt, w: P.PLAQUE.w + 2 * P.PLAQUE.past, h: P.PLAQUE.h + 2 * P.PLAQUE.past, shadow: SHADOW.plaque};
      case 'wave': return {at: P.waveAt(TILE.w), w: TILE.w, h: P.WAVE};
    }
  }
  const keyOf = name => plan(name).key || '';
  const stale = name => !pics[name] || pics[name].key !== keyOf(name);
  const needed = () => [...BASE, ...(NEEDS[open.kind] || []), ...(NEEDS[open.end] || [])].sort((a, b) => canWait(a) - canWait(b));
  // a panel can show before its pressed-in tiles are there, all but the chosen one in Settings
  const canWait = name => name === 'plainDown' || (name === 'hotDown' && open.kind !== 'settings');
  const ready = () => needed().every(name => pics[name] || canWait(name));

  /* Paint for up to ms milliseconds, the open panel's pictures first. Returns the names of those of its that came ready. */
  function work(ms) {
    const until = performance.now() + ms;
    const came = [];
    do {
      const want = open ? needed() : [], name = want.find(stale) || ALL.find(stale);
      if (!name) return came;
      if (!job || job.name !== name || job.key !== keyOf(name)) {
        const p = plan(name), r = p.res || res, W = Math.round(p.w * r), H = Math.round(p.h * r);
        job = {name, key: p.key || '', W, H, r, shadow: p.shadow, painter: P.painter({at: p.at, W, H, res: r, over: p.over})};
      }
      if (job.painter.step()) continue;
      const c = canvasOf(job.W, job.H);
      ctx(c).putImageData(new ImageData(job.painter.out, job.W, job.H), 0, 0);
      pics[name] = {pic: job.shadow ? shadowed(c, job.shadow, job.r) : c, key: job.key, cut: {}};   // cut: the buttons' tiles already cut from it, by size
      job = null;
      if (want.includes(name)) came.push(name);
    } while (performance.now() < until);
    return came;
  }

  function tick() {
    loop = 0;
    if (!root.isConnected) return;
    const came = work(LOOK.panelPaint[!open ? 0 : ready() ? 1 : 2]);
    if (came.length && open && ready()) { if (open.laid && came.every(name => TILES.includes(name))) buttons(); else lay(); }
    if (ALL.some(stale)) loop = requestAnimationFrame(tick);
  }

  /* The panel's width and the tallest it can be. True if it changed. */
  function measure() {
    const w = el.offsetWidth, h = Math.max(SLACK, Math.ceil(stage.clientHeight / SLACK) * SLACK);
    if (!w || (size && size.w === w && size.h === h)) return false;
    size = {w, h};
    if (!loop) loop = requestAnimationFrame(tick);
    return true;
  }

  // ---------------------------------------------------------------- laying it out
  /* The parchment for a panel of w x h, with its ending's marks. */
  function parchment(w, h, end) {
    const r = sheetRes, W = Math.round((w + 2 * P.PAST) * r), H = Math.round((h + 2 * P.PAST) * r), foot = end === 'storm' ? (P.DRIFT.down - P.PAST) * r : 0;
    const c = canvasOf(W, H + foot), x = ctx(c);
    x.drawImage(joined(joined(pics.sheet.pic, W, false, JOIN * r), H, true, JOIN * 2 * r), 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.drawImage(pics.fold.pic, 0, H / 2 - P.FOLD * r / 2, W, P.FOLD * r);
    if (end === 'worm') {
      for (const [b, name, bx, by] of [[P.BITES.top, 'Top', w, 0], [P.BITES.side, 'Side', 0, h * 0.47]]) {
        const s = P.biteBox(b) * r, X = (bx + b.cx + P.PAST) * r - s / 2, Y = (by + b.cy + P.PAST) * r - s / 2;
        x.globalCompositeOperation = 'source-atop'; x.drawImage(pics['rim' + name].pic, X, Y);
        x.globalCompositeOperation = 'destination-out'; x.drawImage(pics['cut' + name].pic, X, Y);
      }
    }
    if (end === 'storm') {
      const {pic} = pics.drift, Y = (h + P.PAST - P.DRIFT.up) * r, high = (P.DRIFT.up + P.DRIFT.down) * r;
      x.shadowColor = 'rgba(40,20,10,.5)'; x.shadowBlur = 14 * r; x.shadowOffsetY = -4 * r;   // the drift's soft shade on the sheet
      x.drawImage(pic, 0, Y, W, high);
      x.shadowColor = 'transparent'; x.globalCompositeOperation = 'source-over';
      x.drawImage(pic, 0, Y, W, high);
    }
    return shadowed(c, SHADOW.sheet, r);
  }

  const place = (c, name, left, top, w, h, into) => {
    c.className = 'dpn-' + name; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px`;
    into.append(c);
    return c;
  };
  const copy = pic => { const c = canvasOf(pic.width, pic.height); ctx(c).drawImage(pic, 0, 0); return c; };

  /* A button's tiles: raised and pressed in; a choice in Settings also has the chosen one. frame.css shows the one that fits its state. */
  function buttons() {
    const list = [...el.querySelectorAll('.gbtn')].map(b => ({b, w: b.offsetWidth, h: b.offsetHeight}));
    for (const {b, w, h} of list) {
      for (const c of b.querySelectorAll('canvas')) c.remove();
      const main = b.classList.contains('big'), choice = b.hasAttribute('aria-pressed'), past = P.TILE_PAST;
      const tile = (name, state) => {
        const W = Math.round((w + 2 * past) * res), H = Math.round((h + 2 * past) * res);
        const from = pics[name] || pics[name.replace('Down', 'Up')], pic = from.cut[[W, H]] ||= joined(joined(from.pic, W, false, JOIN * res), H, true, JOIN / 2 * res);
        place(copy(pic), 'tile', -past, -past, w + 2 * past, h + 2 * past, b).dataset.state = state;
      };
      tile(main ? 'hotUp' : 'plainUp', 'up'); tile(main ? 'hotDown' : 'plainDown', 'down');
      if (choice) tile('hotDown', 'chosen');
    }
  }

  /* Everything on and round the panel as it lies now. */
  function lay() {
    const w = el.offsetWidth, h = el.offsetHeight, left = el.offsetLeft - w / 2, top = el.offsetTop - h / 2, {kind, end, extra} = open;
    open.laid = [w, h, stage.clientHeight].join();
    el.classList.add('dpn-on');
    const c = parchment(w, h, end), under = extra.under;
    under.replaceChildren();
    place(c, 'sheet', left - P.PAST, top - P.PAST, w + 2 * P.PAST, c.height / sheetRes, under);
    if (kind === 'start' && !extra.seal) extra.seal = place(copy(pics.seal.pic), 'seal', 0, 0, P.SEAL, P.SEAL, stage);
    if (extra.seal) { extra.seal.style.left = left + w / 2 - P.SEAL / 2 + 'px'; extra.seal.style.top = top - 24 + 'px'; }
    buttons();
    const once = (sel, has, fn) => { for (const p of el.querySelectorAll(sel)) if (!p.querySelector(has)) fn(p); };
    once('.gpane.ggame', '.dpn-wave', p => place(copy(pics.wave.pic), 'wave', 0, -8, p.offsetWidth, P.WAVE, p));
    once('.gstep', 'canvas', p => p.append(copy(pics[p.hasAttribute('data-on') ? 'gemOn' : 'gemOff'].pic)));
    once('.gbest', 'canvas', p => {
      p.prepend(place(copy(pics.plaque.pic), 'plaque', -P.PLAQUE.past, -P.PLAQUE.past, P.PLAQUE.w + 2 * P.PLAQUE.past, P.PLAQUE.h + 2 * P.PLAQUE.past, p));
      if (!open.glint) return;
      const g = document.createElement('i'); g.className = 'dpn-glint'; g.setAttribute('aria-hidden', 'true'); p.append(g);
    });
  }

  /* The panel's own size changed (a phone turned, a line wrapped): lay it out again. */
  new ResizeObserver(() => {
    if (!open || !el.offsetWidth) return;
    measure();
    if (ready() && open.laid !== [el.offsetWidth, el.offsetHeight, stage.clientHeight].join()) lay();
  }).observe(el);
  new ResizeObserver(() => { if (open && el.offsetWidth) { measure(); if (ready()) lay(); } }).observe(stage);

  return function dress({kind, reason, isNew, first, reducedMotion}) {
    const end = kind === 'over' ? (reason === DIED.worm ? 'worm' : reason === DIED.storm ? 'storm' : '') : '';
    const under = document.createElement('div');
    under.className = 'dpn-under'; under.setAttribute('aria-hidden', 'true');
    el.before(under);
    const me = open = {kind, end, glint: !!isNew && first && !reducedMotion, laid: '', extra: {under, seal: null}};
    if (end) el.dataset.end = end;
    measure();
    const undo = () => {
      under.remove();
      if (me.extra.seal) me.extra.seal.remove();
      el.classList.remove('dpn-on'); delete el.dataset.end;
      if (open === me) open = null;
    };
    try { if (ready()) lay(); }
    catch (e) { undo(); throw e; }   // back to plain parchment; the engine says so in the console
    if (!loop && ALL.some(stale)) loop = requestAnimationFrame(tick);
    return undo;
  };
}
