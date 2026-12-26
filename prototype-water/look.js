/* PROTOTYPE, throwaway: the flask, the device and the water of Spice Run (README 10.14), drawn in place of world.js's flat shapes.
   Question: which style of the pair, A (clean and smooth, like the buttons' pictures) or B (worn, dusty, half drifted over), and does the
   device keep a soft ring on its rock? P holds the switches; build.mjs patches this into the real game. */
import {COL, looks, mix} from '../games/dune/scenes/look.js';
import {inLight, shadeFall, lightOn} from '../games/dune/scenes/light.js';
import {vnoise} from '../games/dune/scenes/sand.js';
import {imagePool} from '../games/dune/scenes/worm.js';

export const P = {style: 'A', ring: false, slow: false};
const TAU = Math.PI * 2, WHITE = 0xffffff, BOX = 128, U = 28, FOOT = 24, TALL = 17;   // an item's cell: U units a side, its foot FOOT down
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const rgba = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
const DUST = 0xe0b67c, NIGHT = 0x98a7d8;

/* ---- pictures ---- */
const grad = (x, x0, y0, x1, y1, cols) => { const g = x.createLinearGradient(x0, y0, x1, y1); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g; };
const spot = (x, px, py, rx, ry, c, a) => { x.save(); x.translate(px, py); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, rgba(c, a)); g.addColorStop(0.5, rgba(c, a * 0.45)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(-rx, -rx, 2 * rx, 2 * rx); x.restore(); };
const box = (x, l, t, w, h, r, fill) => { x.fillStyle = fill; x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); };

function flaskShape(x) {
  x.beginPath(); x.moveTo(-2.4, -9); x.lineTo(2.4, -9); x.quadraticCurveTo(2.3, -4.5, 6, -2); x.quadraticCurveTo(9, 8.5, 3, 9); x.lineTo(-3, 9);
  x.quadraticCurveTo(-9, 8.5, -6, -2); x.quadraticCurveTo(-2.3, -4.5, -2.4, -9); x.closePath();
}
/* Lying on its side, its middle at 0, 0. */
const flask = worn => x => {
  const turn = worn ? -1.05 : 1.12, k = 0.84;
  const strap = (pts, w, dark, mid) => { x.lineCap = 'round'; for (const [ww, c, dy] of [[w, dark, 0.25], [w * 0.62, mid, -0.12]]) { x.lineWidth = ww; x.strokeStyle = c; x.beginPath(); x.moveTo(pts[0], pts[1] + dy); x.bezierCurveTo(pts[2], pts[3] + dy, pts[4], pts[5] + dy, pts[6], pts[7] + dy); x.stroke(); } };
  if (worn) strap([-5.5, -3, -13, 0, -11, 6, -4, 7], 1.9, '#38241a', '#6e4c34'); else strap([5.6, -2.4, 13, 1.5, 10, 8.5, 1, 8], 1.4, '#7a4f2c', '#c08a52');
  x.save(); x.rotate(turn); x.scale(k, k);
  box(x, -2.6, -12.6, 5.2, 5, 1.3, grad(x, -2.6, 0, 2.6, 0, worn ? ['#8f7150', '#6b4f36'] : ['#dcb27c', '#a87845']));
  flaskShape(x); x.fillStyle = worn ? '#3f7198' : '#3c88cc'; x.fill(); x.clip();
  x.rotate(-turn);   // the light stays at the top left, however it lies
  x.fillStyle = grad(x, -5, -8, 5, 8, worn ? ['rgba(150,190,210,.75)', 'rgba(60,110,150,.25)', 'rgba(18,40,66,.85)'] : ['rgba(178,222,255,.95)', 'rgba(70,150,220,.2)', 'rgba(16,58,112,.9)']); x.fillRect(-15, -15, 30, 30);
  spot(x, 1, 4.6, 7, 2.2, 0x8fd0ff, worn ? 0.25 : 0.6);       // light gathered low in the glass
  spot(x, -2.5, -3.6, worn ? 3.4 : 4.4, worn ? 0.9 : 1.3, WHITE, worn ? 0.5 : 1);
  if (worn) {   // a wide scuffed strap round it, and dust
    x.rotate(turn); box(x, -10, 0.2, 20, 3.8, 0, grad(x, -8, 0, 8, 0, ['#4a3122', '#8a6444', '#3a251a']));
    const R = looks(5); for (let i = 0; i < 9; i++) spot(x, R() * 14 - 7, 0.8 + R() * 2.6, 0.5 + R() * 1.6, 0.22, 0xd8b48c, 0.75);
    x.rotate(-turn); for (let i = 0; i < 16; i++) spot(x, R() * 18 - 9, R() * 14 - 6, 1.2 + R() * 2.4, 0.8 + R(), DUST, 0.3);
  } else { x.rotate(turn); box(x, -3, -8, 6, 1.5, 0, 'rgba(150,96,52,.95)'); }
  x.restore();
};
/* The stake, its foot at 0, 0: the iron shaft, and the cap with the rod it rides on. */
const shaft = worn => x => {
  box(x, -2.4, -TALL + 0.4, 4.8, TALL + 1, [0, 0, 1.6, 1.6], grad(x, -2.4, 0, 2.4, 0, worn ? ['#7c7470', '#5a504e', '#272226'] : ['#9a9fb4', '#5c6074', '#2a2c38']));
  box(x, -3.4, -10.6, 6.8, 2, 0.9, grad(x, -3.4, 0, 3.4, 0, worn ? ['#a09a96', '#7b7674', '#403c40'] : ['#ffffff', '#cdd5e6', '#707a92']));
  if (!worn) { box(x, -1.7, -15.5, 0.7, 4.2, 0.35, 'rgba(255,255,255,.4)'); return; }
  const R = looks(9); x.save(); x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 12; i++) spot(x, R() * 5 - 2.5, -R() * TALL, 0.8 + R() * 1.4, 1 + R() * 1.6, 0x9a5a34, 0.5);
  spot(x, 0, 0, 4.5, 5.5, DUST, 0.75); x.restore();
};
const cap = worn => x => {
  box(x, -1.1, -TALL - 1, 2.2, 9, 0.5, grad(x, -1.1, 0, 1.1, 0, ['#e8edf8', '#69718a']));
  if (!worn) { box(x, -6.2, -TALL - 4.2, 12.4, 4.9, 2.1, grad(x, -6.2, 0, 6.2, 0, ['#ffffff', '#d3dbea', '#7c869c'])); spot(x, -2.4, -TALL - 3.4, 4.2, 0.9, WHITE, 0.9); return; }
  x.fillStyle = grad(x, -6, -20, 6, -17, ['#aeb0b4', '#86888e', '#4c4d56']);
  x.beginPath(); x.moveTo(-5.4, -20.6); x.quadraticCurveTo(-2, -21.4, 0.8, -20.7); x.quadraticCurveTo(3, -20, 5.6, -20.4); x.quadraticCurveTo(7, -19, 6.1, -16.6); x.quadraticCurveTo(0, -15.9, -6, -16.4); x.quadraticCurveTo(-7, -19, -5.4, -20.6); x.fill();
  const R = looks(3); x.save(); x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 7; i++) spot(x, R() * 11 - 5.5, -20 + R() * 3, 0.6 + R() * 1.5, 0.3 + R() * 0.5, i % 2 ? 0x3c3a40 : 0xd8dade, 0.55);
  spot(x, 1.5, -20.6, 5.5, 1.3, DUST, 0.85); x.restore();
};

function pixels(x, x0, y0, n, f) {
  const d = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [c, a] = f((i + 0.5) / n * 2 - 1, (j + 0.5) / n * 2 - 1), o = (j * n + i) * 4; d.data[o] = c >> 16; d.data[o + 1] = (c >> 8) & 255; d.data[o + 2] = c & 255; d.data[o + 3] = 255 * clamp(a); }
  x.putImageData(d, x0, y0);
}
/* A sheet of cells, n pixels each, 8 across. */
function sheet(scene, key, n, cells) {
  if (scene.textures.exists(key)) return;
  const names = Object.keys(cells), tex = scene.textures.createCanvas(key, 8 * n, Math.ceil(names.length / 8) * n), x = tex.getContext();
  names.forEach((name, i) => { const l = i % 8 * n, t = Math.floor(i / 8) * n; cells[name](x, l, t, n); tex.add(name, 0, l, t, n, n); });
  tex.refresh();
}
const white = f => (x, l, t, n) => pixels(x, l, t, n, (u, v) => [WHITE, f(Math.hypot(u, v), u, v)]);
const WET = 1.3;    // a puddle's cell reaches this many of its radii
const shore = (u, v, s) => Math.hypot(u, v) * WET + 0.13 * (vnoise(u * 2.2 + 9, v * 2.2 + 9, s) - 0.5) + 0.05 * (vnoise(u * 9 + 9, v * 9 + 9, s) - 0.5);
const STEPS = 16, R0 = 7, R1 = 50, SPAN = 60;   // the thump's ring: its pictures from radius R0 to R1, each showing SPAN units each way
const ringR = i => R0 + (R1 - R0) * i / (STEPS - 1);

function textures(scene) {
  const pic = (paint, y = FOOT) => { const c = document.createElement('canvas'); c.width = c.height = BOX; const x = c.getContext('2d'), k = BOX / U; x.setTransform(k, 0, 0, k, BOX / 2, y * k); paint(x); return c; };
  /* Its pale edge toward the light: the silhouette in moonlight less itself moved to the lower right. */
  const rim = p => { const c = document.createElement('canvas'); c.width = c.height = BOX; const x = c.getContext('2d'); x.drawImage(p, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = rgba(COL.moon); x.fillRect(0, 0, BOX, BOX); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 0.5; for (const d of [2, 3.5, 5.5]) x.drawImage(p, d * 0.7, d); return c; };
  const cells = {
    glow: white(r => Math.pow(1 - Math.min(1, r * r), 2)),
    dot: white(r => smooth(1, 0.35, r)),
    thin: white(r => Math.exp(-Math.pow((r - 0.8) / 0.07, 2))),
    soft: white(r => Math.exp(-Math.pow((r - 0.62) / 0.17, 2)) * smooth(1, 0.85, r)),
    glint: white((r, u, v) => { const end = smooth(1, 0.2, r); return Math.exp(-r * r * 60) + end * 0.7 * (Math.exp(-u * u * 900) + Math.exp(-v * v * 900)) * Math.exp(-r * 2.2); }),
    damp: white((r, u, v) => smooth(1.12, 0.8, shore(u, v, 4))),
    edge: white((r, u, v) => { const d = shore(u, v, 4); return smooth(1.12, 0.88, d) * smooth(0.55, 0.92, d); }),
    water: (x, l, t, n) => pixels(x, l, t, n, (u, v) => {
      const d = shore(u, v, 21), deep = smooth(1, 0.35, d), sky = clamp(0.5 - 0.55 * (u * 0.6 + v * 0.8) + 0.25 * (vnoise(u * 2 + 5, v * 5 + 5, 8) - 0.5));
      return [mix(mix(0x5d6f70, 0x2f79b8, deep), COL.waterHi, sky * 0.5 * deep), smooth(1.01, 0.86, d) * (0.62 + 0.3 * deep)];
    }),
    sheen: white((r, u, v) => { const w = vnoise(u * 2.4 + 3, v * 9 + 3, 31); return smooth(0.62, 0.1, Math.hypot(u + 0.2, (v + 0.25) * 1.5)) * smooth(0.5, 0.8, w); }),
  };
  for (const [s, worn] of [['A', false], ['B', true]]) for (const [n, paint, y] of [['flask', flask(worn), U / 2], ['shaft', shaft(worn)], ['cap', cap(worn)]]) {
    const p = pic(paint, y);
    cells[`${n}-${s}`] = (x, l, t) => x.drawImage(p, l, t); cells[`${n}-${s}-rim`] = (x, l, t) => x.drawImage(rim(p), l, t);
  }
  sheet(scene, 'pw', BOX, cells);
  const swell = (R, lit) => (x, l, t, n) => pixels(x, l, t, n, (u, v) => {
    const px = u * SPAN, py = v * SPAN, r = Math.hypot(px, py) || 1, bend = 2.4 * (vnoise(px / 15 + 20, py / 15 + 20, 6) - 0.5), broken = 0.55 + 0.6 * vnoise(px / 6 + 40, py / 6 + 40, 12);
    let h = 0, dh = 0;
    for (const [j, a] of [[0, 1], [1, 0.6], [2, 0.32]]) { const q = R - j * 5.6; if (q < 3) continue; const z = (r + bend - q) / 2.3, e = a * Math.exp(-z * z); h += e; dh += -2 * z * e; }
    const face = dh * (px * 0.6 + py * 0.8) / r;   // its side toward the top left
    return [WHITE, broken * (lit ? 0.5 * h + 0.75 * Math.max(0, face) : 0.12 * h + 0.75 * Math.max(0, -face))];
  });
  const rings = {glow: white(r => 1 - r)};
  for (let i = 0; i < STEPS; i++) { rings[`lit-${i}`] = swell(ringR(i), true); rings[`dark-${i}`] = swell(ringR(i), false); }
  sheet(scene, 'pw-ring', 224, rings);
}

/* ---- the look, frame by frame ---- */
export function waterDevice(scene, view) {
  textures(scene);
  const rnd = looks(view.seed ^ 0x77aa11), pick = (a, b) => a + rnd() * (b - a), own = {atlas: 'pw', box: BOX};
  const lo = imagePool(scene, 260, own), rings = imagePool(scene, 24, {atlas: 'pw-ring', box: 224});
  const img = () => scene.add.image(0, 0, 'pw', 'glow').setOrigin(0.5, FOOT / U).setVisible(false);
  const stakes = Array.from({length: 5}, () => ({cap: img(), capRim: img(), shaft: img(), shaftRim: img()}));
  const mid = imagePool(scene, 260, own);
  let top = null, used = 0;
  const fresh = () => ({t: null, level: null, w: 0, h: 0, pud: null, waves: [], bits: [], dents: [], gone: null, glint: {}, count: 0});
  let k = fresh();
  const put = (pool, key, x, y, rx, c, a, ry = rx, rot = 0) => { if (a > 0.004) pool.put(key, x, y, rx * 2, ry * 2, c, a, rot); };
  /* A flying bit: from x, y by dx, dy in life seconds, up to h high on the way. c: 'sand', 'water' or a colour. */
  const bit = o => k.bits.push({dx: 0, dy: 0, h: 0, r0: 1, r1: 1, a: 1, key: 'glow', c: 'sand', late: 0, front: false, ...o, t0: k.t + (o.late || 0)});
  const dust = (x, y, n, far, a, r) => { for (let i = 0; i < n; i++) { const an = i / n * TAU + pick(-0.3, 0.3), d = far * pick(0.6, 1); bit({x: x + Math.cos(an) * 3, y: y + Math.sin(an) * 2, dx: Math.cos(an) * d, dy: Math.sin(an) * d * 0.7 - 2, r0: 2.5, r1: r * pick(0.8, 1.2), a, life: pick(0.4, 0.65)}); } };
  const spray = (x, y, n, power) => { for (let i = 0; i < n; i++) { const an = pick(0, TAU), d = pick(7, 15) * power; bit({x, y, dx: Math.cos(an) * d, dy: Math.sin(an) * d * 0.7, h: pick(5, 11) * power, r0: 1.1, r1: 0.9, a: 0.95, key: 'dot', c: 'lit', life: pick(0.3, 0.45)}); } };

  function events(s, list, rm) {
    for (const e of list) {
      if (e.type === 'poured') {
        k.pud = {x: e.x, y: e.y, born: rm ? -9 : s.t, state: 'live', next: s.t + 1.2, ripple: null};
        if (!rm) for (let i = 0; i < 26; i++) {
          const an = i * 2.4, d = s.tuning.puddleR * 0.85 * Math.sqrt((i + 0.5) / 26), late = 0.26 * i / 26 + pick(0, 0.05), x = e.x + Math.cos(an) * d, y = e.y + Math.sin(an) * d * 0.95, life = pick(0.2, 0.28), sx = e.x + pick(-3, 3), sy = e.y - 13;
          bit({x: sx, y: sy, dx: x - sx, dy: y - sy, h: 5, r0: 1.7, r1: 1.9, key: 'dot', c: 'water', late, life, front: y > e.y - 2});
          if (i % 2) bit({x, y, r0: 1.5, r1: 8, key: 'soft', c: 'water', a: 0.4, late: late + life, life: 0.36});
          for (let j = 0; j < 2; j++) bit({x, y, dx: pick(-6, 6), dy: pick(-4, 4), h: pick(3, 6), r0: 1, r1: 0.7, key: 'dot', c: 'water', late: late + life, life: 0.26, front: y > e.y});
        }
      } else if (e.type === 'wormStuck') { if (k.pud) Object.assign(k.pud, {state: 'worm', worm: e.worm, at: s.t}); }
      else if (e.type === 'deviceBeat' && s.beacon) {
        const f = 0.35 + 0.65 * clamp(s.beacon.t / 2.2);   // the last thumps are weaker
        k.waves.push({x: e.x, y: e.y, t0: s.t, f});
        if (!rm) { dust(e.x, e.y + 1, 11, 11 * f + 3, 0.7 * f + 0.1, 7.5); spray(e.x, e.y, Math.round(7 * f), f); }
      } else if (e.type === 'deviceEnded' && e.by === 'time') k.gone = {x: e.x, y: e.y, t0: s.t};
      else if (e.type === 'flaskTaken' || e.type === 'deviceTaken') {
        if (rm) continue;
        dust(e.x, e.y + 2, 8, 9, 0.55, 6);
        for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + pick(-0.3, 0.3), d = pick(9, 18); bit({x: e.x, y: e.y, dx: Math.cos(an) * d, dy: Math.sin(an) * d, r0: 2, r1: 0.8, key: 'dot', c: e.type === 'flaskTaken' ? COL.waterHi : COL.steel, life: pick(0.3, 0.45)}); }
        bit({x: e.x, y: e.y - 2, r0: 6, r1: 12, key: 'glint', c: WHITE, life: 0.32});
      }
    }
  }

  /* The light on an item, as on the player and the rocks: the sand's tint, a little less blue, and the storm's shadow. */
  const tintAt = (li, y) => inLight(mix(li.tint, NIGHT, 0.5 * li.dark), mix(WHITE, li.shade.color, shadeFall((y - li.shade.y) / li.shade.reach)));

  /* The stake with its foot at x, y: z units of it under the sand, its cap lifted, leaning. */
  function stake(x, y, li, {z = 0, lift = 0, rot = 0, size = 1, a = 1} = {}) {
    const st = stakes[used++], tint = tintAt(li, y), sh = li.shadow, len = Math.max(0, TALL + 3 - z) * 0.8 * sh.len * size;
    if (!st) return;
    put(lo, 'glow', x + len * 0.32, y + len * 0.42, len * 0.62 + 2.5, COL.figShadow, 0.42 * sh.alpha * a, 3.6 * sh.soft, 0.93);
    put(lo, 'glow', x + 0.6, y + 0.6, 6 * size, COL.figShadow, 0.35 * a, 3 * size);
    for (const [part, d] of [['cap', z - lift], ['shaft', z]]) for (const rim of [false, true]) {
      const im = st[part + (rim ? 'Rim' : '')], cut = clamp((FOOT + 0.6 - d) / U) * BOX, al = a * (rim ? 0.8 * li.dark : 1);
      if (al <= 0.01 || cut < 1) continue;
      im.setFrame(`${part}-${P.style}${rim ? '-rim' : ''}`, false, false).setOrigin(0.5, FOOT / U).setCrop(0, 0, BOX, cut).setPosition(x - Math.sin(rot) * d * size, y + Math.cos(rot) * d * size)
        .setScale(U / BOX * size).setRotation(rot).setTint(rim ? WHITE : tint).setAlpha(al).setVisible(true);
    }
  }
  /* Sand heaped at something's foot. */
  const heap = (x, y, r, li, a, rock = false) => { const d0 = lightOn(li, y).sand, up = c => mix(c, COL.moon, rock ? 0.3 * li.dark : 0), sd = {lit: up(d0.lit), ground: up(d0.ground), shade: d0.shade}; put(mid, 'glow', x + 1, y + 1.4, r * 1.2, sd.shade, 0.55 * a, r * 0.5); put(mid, 'glow', x - 0.4, y + 0.4, r, sd.lit, 0.95 * a, r * 0.42); put(mid, 'glow', x, y + 0.8, r, sd.ground, 0.9 * a, r * 0.42); };
  function flaskAt(x, y, li, size = 1) {
    const sh = li.shadow, side = U * size;
    put(lo, 'glow', x + 2.6 * sh.len, y + 3.4 * sh.len + 1.5, 10.5 * size, COL.figShadow, 0.5 * sh.alpha, 6 * size * sh.soft, 0.1);
    mid.put(`flask-${P.style}`, x, y, side, side, tintAt(li, y), 1);
    mid.put(`flask-${P.style}-rim`, x, y, side, side, WHITE, 0.85 * li.dark);
    if (size < 1) return;
    if (P.style === 'B') { heap(x + 4, y + 7.4, 9.5, li, 1); heap(x - 5, y + 7.6, 5.5, li, 0.8); } else heap(x - 2, y + 8.2, 7, li, 0.5);
  }
  function halo(x, y, c, t, li, rm, a = 1) { put(lo, 'glow', x, y, 19 * (rm ? 1 : 1 + 0.05 * Math.sin(t * 2.2 + x)), c, (0.42 - 0.12 * li.dark) * a); }
  function glint(id, x, y, t, rm) {
    const g = k.glint[id] || (k.glint[id] = {next: t + pick(0.6, 2)});
    if (rm) return;
    const q = (t - g.next) / 0.55;
    if (q >= 1) g.next = t + pick(3, 7.5); else if (q > 0) put(mid, 'glint', x, y, 9 * (0.6 + 0.4 * Math.sin(q * Math.PI)), WHITE, Math.sin(q * Math.PI));
  }

  function puddle(s, li, rm) {
    const t = s.t, p = k.pud, C = s.tuning;
    if (s.puddle && (!p || p.state !== 'live' || p.x !== s.puddle.x || p.y !== s.puddle.y)) { k.pud = {x: s.puddle.x, y: s.puddle.y, born: -9, state: 'live', next: t + 1, ripple: null}; return puddle(s, li, rm); }
    if (!p) return;
    if (p.state === 'live' && !s.puddle) Object.assign(p, {state: 'going', at: t});
    if (p.state === 'worm' && !(s.worms[p.worm] && s.worms[p.worm].stuck > 0)) Object.assign(p, {state: 'going', at: t, wet: 0});
    if (s.puddle) p.dry = 1 - s.puddle.t / C.puddleLast;
    const dry = p.dry || 0, fade = p.state === 'going' ? 1 - clamp((t - p.at) / 0.8) : 1;
    if (fade <= 0) { k.pud = null; return; }
    const grow = rm ? 1 : 0.15 + 0.85 * smooth(0.05, 0.5, t - p.born), show = rm ? 1 : smooth(0.05, 0.2, t - p.born), R = C.puddleR * WET, sd = lightOn(li, p.y).sand, tint = tintAt(li, p.y);
    const wet = p.state === 'worm' ? 1 - 0.75 * clamp((t - p.at) / 0.8) : p.state === 'going' ? (p.wet === 0 ? 0.25 : 0.5) * fade : 1 - 0.5 * smooth(0.6, 1, dry);
    put(lo, 'damp', p.x, p.y, R * grow, mix(sd.shade, COL.figShadow, 0.3 - 0.15 * li.dark), (0.6 - 0.12 * li.dark) * show * fade);
    put(lo, 'edge', p.x, p.y, R * grow, mix(sd.shade, COL.figShadow, 0.65), (0.12 + 0.5 * dry) * (1 - 0.35 * li.dark) * show * fade);
    const r = 0.9 - 0.3 * dry;
    put(lo, 'water', p.x, p.y, R * grow * r, tint, wet * show);
    put(lo, 'sheen', p.x + (rm ? 0 : Math.sin(t * 0.9) * 1.2), p.y, R * grow * r, li.dark > 0.5 ? COL.moon : WHITE, (0.45 + 0.15 * li.dark) * wet * show);
    if (rm || p.state !== 'live') return;
    if (p.ripple === null && t >= p.next && wet > 0.4) p.ripple = {t0: t, x: pick(-5, 5), y: pick(-5, 5)};
    if (p.ripple) {
      const q = (t - p.ripple.t0) / 1.3;
      if (q >= 1) { p.ripple = null; p.next = t + pick(0.7, 1.4) + 3.5 * dry; }
      else for (const lag of [0, 0.25]) { const f = clamp((q - lag) / (1 - lag)); put(lo, 'soft', p.x + p.ripple.x, p.y + p.ripple.y, (4 + 13 * f) * r, li.dark > 0.5 ? COL.moon : COL.waterHi, 0.42 * wet * (1 - f) * smooth(0, 0.2, f)); }
    }
  }

  function planted(s, li, rm) {
    const b = s.beacon, C = s.tuning, t = s.t, every = C.deviceEvery;
    // each thump's ring: a low swell of sand running out, lit on its side toward the light
    k.waves = k.waves.filter(w => t - w.t0 < 0.95 && t >= w.t0);
    for (const w of k.waves) {
      const q = (t - w.t0) / 0.95, sd = lightOn(li, w.y).sand;
      if (rm) { put(lo, 'thin', w.x, w.y, 24 / 0.8, mix(sd.lit, COL.moon, 0.5 * li.dark), 0.6 * (1 - q)); continue; }
      const r = R0 + (R1 - R0) * (1 - Math.pow(1 - q, 1.6)), i = Math.round((r - R0) / (R1 - R0) * (STEPS - 1)), half = SPAN * r / ringR(i), a = w.f * Math.pow(1 - q, 0.9) * smooth(0, 0.08, q);
      put(rings, `dark-${i}`, w.x, w.y, half, mix(sd.shade, COL.figShadow, 0.35), 0.95 * a);
      put(rings, `lit-${i}`, w.x, w.y, half, mix(mix(sd.lit, WHITE, 0.35), COL.ringNight, 0.55 * li.dark), a);
    }
    const settle = 3, deep = 8, n = Math.round(C.deviceBeat / every);
    if (b) {
      const ph = clamp(1 - Math.max(0, b.beat) / every), count = Math.max(1, Math.round((C.deviceBeat - b.t + b.beat) / every)), f = 0.3 + 0.7 * clamp(b.t / 2.2);
      const z = settle + deep * (count - 1 + (rm ? 1 : smooth(0, 0.16, ph))) / n;
      const lift = rm ? 0 : 6.5 * f * (ph < 0.78 ? smooth(0.2, 0.7, ph) : 1 - Math.pow((ph - 0.78) / 0.22, 2));
      k.last = z;
      // the time left: a soft arc of light round its foot
      const left = clamp(b.t / C.deviceBeat), N = 72, on = left * N;
      for (const [r, c, a] of [[3.6, COL.figShadow, 0.05], [2.6, COL.steel, 0.24]]) for (let i = 0; i < on; i++) { const an = -Math.PI / 2 + TAU * i / N; put(lo, 'glow', b.x + Math.cos(an) * 17, b.y + Math.sin(an) * 17, r, c, a * Math.min(1, on - i)); }
      stake(b.x, b.y, li, {z, lift, rot: P.style === 'B' ? 0.07 : 0});
      heap(b.x, b.y + 0.6, 6.5 + 2.5 * count / n, li, 1);
    }
    if (k.gone) {   // it sinks out of sight, and the sand closes into a small dent
      const g = k.gone, q = clamp((t - g.t0) / 0.6), z0 = k.last || settle + deep;
      if (q < 1) { stake(g.x, g.y, li, {z: z0 + (TALL + 5 - z0) * (rm ? 1 : q * q), rot: P.style === 'B' ? 0.07 : 0}); heap(g.x, g.y + 0.6, 9, li, 1 - q * 0.8); }
      const a = smooth(0.3, 1, q) * (1 - clamp((t - g.t0 - 1.4) / 2)), sd = lightOn(li, g.y).sand;
      put(lo, 'glow', g.x + 1.6, g.y + 1.8, 10, mix(sd.lit, COL.moon, 0.25 * li.dark), 0.85 * a, 7); put(lo, 'glow', g.x - 0.8, g.y - 0.9, 8.5, mix(sd.shade, COL.figShadow, 0.35), 0.85 * a, 5.6);
      if (t - g.t0 > 3.5) k.gone = null;
    }
  }

  return {
    top() { top = imagePool(scene, 90, own); },
    draw(s, list, li, rm, sunk) {
      if (k.t === null || s.t < k.t || s.level !== k.level || s.w !== k.w) k = Object.assign(fresh(), {level: s.level, w: s.w});
      k.t = s.t; used = 0;
      for (const p of [lo, rings, mid, top]) p.begin();
      for (const st of stakes) for (const im of Object.values(st)) im.setVisible(false);
      if (P.style !== '0') {
        const t = s.t;
        events(s, list, rm);
        puddle(s, li, rm);
        if (s.flask) { const f = s.flask; halo(f.x, f.y, COL.waterHi, t, li, rm); flaskAt(f.x, f.y, li); glint('flask', f.x - 3, f.y - 3, t, rm); }
        if (s.device) {
          const d = s.device, y = d.y + 8;
          if (P.ring) { const ph = rm ? 0.4 : (t * 0.45) % 1; put(lo, 'thin', d.x, d.y + 1, (12 + 14 * ph) / 0.8, COL.steel, rm ? 0.5 : 0.75 * Math.sin(Math.PI * Math.sqrt(ph))); }
          halo(d.x, d.y, COL.steel, t, li, rm);
          stake(d.x, y, li, {rot: P.style === 'B' ? 0.2 : 0});
          if (P.style === 'B') { heap(d.x - 1, y, 8, li, 1, true); heap(d.x + 4, y + 1.6, 6, li, 0.8, true); } else heap(d.x, y + 0.6, 4.5, li, 0.45, true);
          glint('device', d.x + (P.style === 'B' ? 0.5 : -3.5), y - TALL - 3, t, rm);
        }
        planted(s, li, rm);
        for (const p of sunk) { const f = 1 - clamp((t - p.t0) / 0.9); if (f < 0.05) continue; if (p.kind === 'flask') flaskAt(p.x, p.y, li, f * 0.99); else if (p.kind === 'device') stake(p.x, p.y + 6, li, {size: f, z: 14 * (1 - f)}); }
        k.bits = k.bits.filter(b => t - b.t0 < b.life);
        for (const b of k.bits) {
          const q = (t - b.t0) / b.life; if (q < 0) continue;
          const puffy = b.key === 'glow', e = puffy ? 1 - Math.pow(1 - q, 2.2) : q, sd = lightOn(li, b.y).sand, x = b.x + b.dx * e, y = b.y + b.dy * e - b.h * 4 * q * (1 - q);
          const c = b.c === 'sand' || b.c === 'lit' ? mix(sd.lit, COL.ringNight, (b.c === 'lit' ? 0.6 : 0.34) * li.dark) : b.c === 'water' ? mix(COL.waterHi, COL.water, 0.25) : b.c;
          const a = b.a * (puffy ? Math.min(1, q * 8) * Math.pow(1 - q, 1.2) : b.h || b.c === 'water' && b.key === 'dot' ? 1 : 1 - q);
          put(b.front ? top : mid, b.key, x, y, b.r0 + (b.r1 - b.r0) * e, c, a);
        }
      }
      for (const p of [lo, rings, mid, top]) p.end();
    },
  };
}
