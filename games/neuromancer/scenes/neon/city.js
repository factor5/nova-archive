/* Neon city's background: three depths of towers over water, each a picture of its own so that they can drift apart, with their lit
   windows and signs, the sky behind them and the water under them. Made once for each shape of play area (city), then coloured for how
   deep the run is (tinted). Painted with the browser's 2D canvas, out of focus; lengths are CSS pixels. */
import {canvasOf, hash, lerp, noise, paint, sstep} from '../kit.js';

export const OVER = 40;   // how much wider than the play area a depth is, to drift in
const MOST = 1200;        // points across a picture at most: it is out of focus
const DEPTHS = [   // from the farthest: how high it reaches (a share of the height), a tower's width, its colour, how much haze, a window's size, how sharp
  {y: .17, more: .13, wide: 34, tone: [30, 40, 84], fog: .62, cell: 3, seed: 2, sharp: .8, lit: .55},
  {y: .22, more: .13, wide: 46, tone: [20, 26, 60], fog: .42, cell: 3.4, seed: 9, sharp: .75, lit: .7},
  {y: .17, more: .2, wide: 70, tone: [10, 13, 34], fog: .22, cell: 3.9, seed: 17, sharp: .62, lit: .85},
];
const SIGNS = [[255, 40, 165], [40, 214, 255], [255, 170, 70], [150, 90, 255]];
const rgba = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;
const times = (c, k) => c.map(v => Math.min(255, v * k));
const context = c => { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return g; };
const shrunk = (c, w, h) => { const o = canvasOf(w, h); context(o).drawImage(c, 0, 0, o.width, o.height); return o; };

/* {sky, sea (where the water starts), depths: [{towers, glow}]}: glow is the soft light of a depth's windows and signs, to be added. */
export function* city(W, H) {
  const sea = H * .8, w = W + OVER, depths = [];
  for (let i = 0; i < DEPTHS.length; i++) {
    const L = DEPTHS[i], towers = canvasOf(w, H), lights = canvasOf(w, H), x = context(towers);
    yield* skyline(x, context(lights), W, H, sea, i);
    // haze: thick at the water, thinner up high, so each depth sinks into light
    const f = x.createLinearGradient(0, H * .1, 0, sea);
    f.addColorStop(0, `rgba(48,60,128,${L.fog * .45})`); f.addColorStop(.35, `rgba(84,66,160,${L.fog * .85})`); f.addColorStop(1, `rgba(150,70,170,${Math.min(1, L.fog * 1.3)})`);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = f; x.fillRect(0, 0, w, H);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = L.lit; x.drawImage(lights, 0, 0);
    const near = shrunk(lights, w / 4, H / 4), far = shrunk(near, w / 12, H / 12), glow = canvasOf(w / 4, H / 4), g = context(glow);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = .35; g.drawImage(near, 0, 0); g.globalAlpha = .65; g.drawImage(far, 0, 0, glow.width, glow.height);
    const k = Math.min(L.sharp, MOST / w);
    depths.push({towers: shrunk(towers, w * k, H * k), glow});
    yield;
  }
  const sky = yield* paint(120 / W, W, H, (x, y) => {   // and the light of the whole city in the air
    const v = y / H + .5, n = noise(x / W * 3 + 9, y / H * 7 + 3, 41) * .6 + noise(x / W * 8 + 9, y / H * 17 + 3, 42) * .4, k = sstep(-.05, .8, v), haze = Math.exp(-(((v - .36) / .22) ** 2)) * (.4 + .9 * n) * Math.exp(-((x / W * 1.5) ** 2));
    return [lerp(7, 70, k) + 74 * haze, lerp(9, 30, k) + 40 * haze, lerp(30, 104, k) + 104 * haze, 1];
  });
  return {sky: sky.c, sea, depths};
}

/* One depth of towers on x, and its lights on z. */
function* skyline(x, z, W, H, sea, depth) {
  const L = DEPTHS[depth], u = Math.max(.75, Math.min(1.5, H / 750));
  for (let px = -10, k = 0; px < W + OVER + 10; k++) {
    const r = q => hash(k, q, L.seed), w = L.wide * u * (.7 + .8 * r(1)), off = Math.abs((px + w / 2 - OVER / 2) / W - .5) * 2, left = r(5) < .5;
    // the nearest towers stand aside, and one of the farthest rises in the gap
    const top = H * (depth === 2 ? (off < .55 ? .34 + .1 * r(2) : .07 + L.more * r(2)) : depth === 0 && off < .3 ? .1 + .05 * r(2) : L.y + L.more * r(2));
    const tiers = 1 + Math.floor(r(3) * 3), side = w * (.2 + .15 * r(4));
    let y = top;
    for (let t = 0; t < tiers; t++) {
      const f = tiers === 1 ? 1 : .55 + .45 * t / (tiers - 1), tw = w * f;
      tier(px + (w - tw) / 2, y, tw, side * f, t < tiers - 1 ? y + H * .035 : sea, t);
      y += H * (.018 + .03 * r(8 + t));
    }
    if (r(12) < .55) {   // a mast with its lamp
      const h = H * (.02 + .035 * r(13));
      x.fillStyle = rgba(times(L.tone, 1.3)); x.fillRect(px + w / 2 - .7, top - h, 1.5, h);
      z.fillStyle = 'rgba(200,235,255,.9)'; z.fillRect(px + w / 2 - 1, top - h - 1, 2, 2);
    }
    if (r(14) < (depth ? .75 : .35)) sign();
    px += w * (depth === 2 ? 1.05 : .86 + .3 * r(19));
    yield;

    /* One storey of a tower: a lit face and a dark side, ribs, and windows down to `end`. */
    function tier(tx, ty, tw, dark, end, t) {
      const g = x.createLinearGradient(tx, 0, tx + tw, 0), s = dark / tw, stops = [[0, .55], [s, .66], [Math.min(1, s + .02), 1.5], [1, 1]];
      for (const [at, tone] of stops) g.addColorStop(left ? at : 1 - at, rgba(times(L.tone, tone)));
      x.fillStyle = g; x.fillRect(tx, ty, tw, sea - ty);
      x.fillStyle = rgba(times(L.tone, 2.4), .5); x.fillRect(tx, ty, tw, 1);
      for (let i = 0, ribs = Math.max(1, Math.floor(tw / (7 * u))); i <= ribs; i++) { x.fillStyle = i % 2 ? 'rgba(130,140,230,.07)' : 'rgba(0,0,10,.2)'; x.fillRect(tx + i * tw / ribs, ty, 1.6 * u, sea - ty); }
      const cell = L.cell * u, across = Math.floor(tw / cell), glass = r(7) < .55 ? [255, 206, 142] : [150, 218, 255];
      for (let wy = ty + cell, row = 0; wy < end - 2; wy += cell * 1.35, row++) {
        if (row % 9 === 8) { x.fillStyle = rgba(times(L.tone, .55), .8); x.fillRect(tx, wy, tw, cell * .8); continue; }
        const floor = hash(row, k * 7 + t, L.seed + 1), lit = (floor > .88 ? .85 : .12 + .8 * noise(k * 5 + 9, wy / 26, 8) * r(6)) * lerp(1, .55, depth / 2);
        if (floor < .12) continue;
        for (let i = 0; i < across; i++) {
          if (hash(i, row + t * 99, L.seed + k * 13) > lit) continue;
          const h = hash(i, row, L.seed + k), shade = left === i * cell < dark ? .4 : 1;
          z.fillStyle = rgba(h > .93 ? [255, 120, 210] : glass, (.25 + .6 * h) * shade * (depth ? .85 : .55));
          z.fillRect(tx + (i + .22) * cell, wy, cell * (.4 + .5 * hash(row, k, 6)), cell * .5);
        }
      }
    }
    /* A sign down its side: soft bars of light, like characters, on a dim board. */
    function sign() {
      const c = SIGNS[Math.floor(r(15) * 4)], sw = (5 + 6 * r(16)) * u * (1 + depth * .35), sh = sw * (4 + 3 * r(17)), sx = left ? px + w - sw * .8 : px - sw * .2, sy = Math.max(top + 8, H * (.12 + .15 * r(18)));
      const g = z.createRadialGradient(sx + sw / 2, sy + sh / 2, 0, sx + sw / 2, sy + sh / 2, sh);
      g.addColorStop(0, rgba(c, .3)); g.addColorStop(.4, rgba(c, .1)); g.addColorStop(1, rgba(c, 0));
      z.fillStyle = g; z.fillRect(sx - sh, sy - sh, sh * 3, sh * 3);
      z.fillStyle = rgba(c, .3); z.fillRect(sx, sy, sw, sh);
      z.fillStyle = rgba(c.map(v => lerp(v, 255, .35)), .85);
      for (let q = 0; q * sw < sh - sw * .6; q++) {
        const cy = sy + sw * (q + .18);
        for (let b = 0; b < 3; b++) if (hash(q, b, k + L.seed) > .25) z.fillRect(sx + sw * .2, cy + b * sw * .24, sw * (.35 + .28 * hash(q, b, k)), Math.max(1, sw * .1));
        if (hash(q, 5, k) > .4) z.fillRect(sx + sw * (.25 + .4 * hash(q, 6, k)), cy, Math.max(1, sw * .11), sw * .6);
      }
    }
  }
}

/* The sky, the towers (from the farthest) and the water in the colour of how deep the run is, 0 to 1: steel blue at first, then violet.
   The signs are not tinted: their light is added on top. */
export function* tinted({sky, sea, depths}, W, H, deep) {
  const hue = deep < .5 ? lerp(208, 236, deep * 2) : lerp(236, 276, deep * 2 - 1), out = [];
  for (const p of [sky, ...depths.map(d => d.towers)]) {
    const c = canvasOf(p.width, p.height), x = context(c);
    x.drawImage(p, 0, 0);
    x.globalCompositeOperation = 'color'; x.globalAlpha = .42; x.fillStyle = `hsl(${hue},62%,50%)`; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(p, 0, 0);
    out.push(c);
    yield;
  }
  // the water: the towers upside down, broken by ripples
  const k = Math.min(1, MOST / W), water = canvasOf(W * k, (H - sea) * k), y = context(water);
  y.scale(k, k);
  for (let r = 0; r < H - sea; r++) {
    const from = Math.max(0, sea - 1 - r * 2.6 - 3 * Math.sin(r * .9)), shift = (hash(r >> 1, 3, 1) - .5) * (2 + 9 * r / (H - sea));
    for (const c of out.slice(1)) { const u = c.width / (W + OVER), v = c.height / H; y.drawImage(c, (OVER / 2 + shift) * u, from * v, W * u, v, 0, r, W, 1); }
  }
  const f = y.createLinearGradient(0, 0, 0, H - sea);
  f.addColorStop(0, `hsla(${hue},60%,60%,.3)`); f.addColorStop(.12, `hsla(${hue},60%,16%,.35)`); f.addColorStop(1, `hsla(${hue},60%,5%,.82)`);
  y.fillStyle = f; y.fillRect(0, 0, W, H - sea);
  return {sky: out[0], towers: out.slice(1), water};
}

/* A searchlight, standing on its narrow end: 90 x 300, for any size. */
export function* searchlight(pics) {
  pics.beam = yield* paint(1, 90, 300, (x, y) => { const v = .5 - y / 300, d = x / (4 + 34 * v); return [130, 175, 255, .55 * Math.exp(-d * d * 3) * (1 - v) ** 1.6 * sstep(0, .06, v)]; });
}
