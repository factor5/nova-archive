/* The places on the map (README 5.2, "The places on the map"; improvement idea 22): each place has its own building, drawn as
   a frosted silhouette (dark walls, snow on the roofs, amber windows lit while anyone there is alive) on a faint pale disc of
   snowy ground, and one family of ornate, half see-through rings: amber with diamonds for the chosen place, red with crosses
   for quarantine, broken grey for fled. Drawn in code, no image files. */
import {C} from './look.js';

const K = {wall: 0x1e2622, roof: 0x141a17, stone: 0x252d29, stone2: 0x1c2320, door: 0x0b0f0d, win: 0x2b332f, snow: 0xdbe4e2,
  ground: 0x8fa09c, lit: 0xf0b25a, glow: 0xe9a24a, chosen: 0xe9a24a, quar: 0xc0503f, fled: 0x8a8780, rope: 0x8a6a40};

export const DISC = 30;                // the snowy ground's radius: also how far a tap reaches
export const LABEL_DY = 33;            // the place name, below every ring
export const YOU = {dx: -38, dy: 10};  // "you" stands to the left of the place

/* Draws place `id` at p on graphics g; sig = {lit, ill, quarantined, fled, lantern, focus}. Lit windows and lanterns are
   pushed onto glows as [object, alpha] so the scene can flicker them with the sky. Returns where shrouded bodies go. */
export function drawPlace(g, add, glows, p, id, sig) {
  const base = p.y + 8;
  rings(g, p, sig);
  g.fillStyle(K.ground, 0.10); g.fillCircle(p.x, p.y, DISC);
  g.fillStyle(K.ground, 0.22); g.fillCircle(p.x, p.y, DISC - 6);
  g.lineStyle(1, K.ground, 0.35); g.strokeCircle(p.x, p.y, DISC - 6);

  const P = (pts, c, a = 1) => { g.fillStyle(c, a); g.fillPoints(pts.map(([x, y]) => ({x, y})), true); };
  const R = (x, y, w, h, c, a = 1) => { g.fillStyle(c, a); g.fillRect(x, y, w, h); };
  const glow = (x, y, r, c, a) => glows.push([add.circle(x, y, r, c, a), a]);
  const win = (x, y, w = 3.2, h = 3.2) => {
    R(x, y, w, h, sig.lit ? K.lit : K.win, sig.lit ? 0.95 : 1);
    if (sig.lit) glow(x + w / 2, y + h / 2, 5, K.glow, 0.22);
  };
  const sickMark = (x, y) => { if (sig.ill) { g.fillStyle(C.sick, 1); g.fillCircle(x, y, 2.4); } };
  const door = d => { R(d[0], d[1], 4, 6, K.door); sickMark(d[0] + 2, d[1] + 2.5); };
  // a flat-front house: x the centre, b the ground line, w the front width, h the wall height; snow on the roof
  const house = (x, b, w, h, o = {}) => {
    const rh = o.rh || h * 0.85, fx = x - w / 2;
    R(fx, b - h, w, h, o.stone ? K.stone : K.wall);
    P([[fx - 2.5, b - h + 1], [fx + w + 2.5, b - h + 1], [x, b - h - rh]], o.stone ? K.stone2 : K.roof);
    P([[x - w * 0.32, b - h - rh * 0.62], [x + w * 0.32, b - h - rh * 0.62], [x, b - h - rh]], K.snow, 0.95);
    return {fx, w, door: [x - 2, b - 6]};
  };

  if (id === 'church') {   // the nave and a tower with a snowy spire and a cross, on the left so it clears the Manor's name
    const m = house(p.x + 5, base, 22, 11, {stone: true});
    win(m.fx + 4, base - 8, 2.4, 4); win(m.fx + m.w - 7, base - 8, 2.4, 4);
    const tx = p.x - 20;
    R(tx, base - 22, 9, 22, K.stone); R(tx + 9, base - 22, 2, 22, K.stone2);
    P([[tx - 1, base - 22], [tx + 11, base - 22], [tx + 5, base - 34]], K.snow);
    g.lineStyle(1.2, K.snow, 1); g.lineBetween(tx + 5, base - 34, tx + 5, base - 39); g.lineBetween(tx + 3, base - 37.5, tx + 7, base - 37.5);
    win(tx + 3, base - 18, 3, 4); door([tx + 2.5, base - 7]);
  } else if (id === 'manor') {   // larger, with two chimneys
    const m = house(p.x, base, 32, 16, {rh: 11});
    R(m.fx + 5, base - 25, 3, 9, K.stone2); R(m.fx + m.w - 8, base - 25, 3, 9, K.stone2);
    for (const [dx, dy] of [[4, 13], [13, 13], [24, 13], [4, 7], [24, 7]]) win(m.fx + dx, base - dy);
    door(m.door);
  } else if (id === 'bakery') {   // a smoking chimney and the oven's glow
    const m = house(p.x, base, 22, 12);
    R(m.fx + m.w - 6, base - 22, 4, 10, K.stone2);
    for (let i = 0; i < 3; i++) { g.fillStyle(0x9aa3a1, 0.35 - i * 0.09); g.fillCircle(m.fx + m.w - 4 + i * 3, base - 25 - i * 4, 2.5 + i); }
    if (sig.lit) { glow(m.fx + 5, base - 3, 6, 0xe0702a, 0.35); R(m.fx + 2.5, base - 5, 5, 4, 0xe08a3a, 0.95); }
    win(m.fx + 13, base - 9); door(m.door);
  } else if (id === 'sick') {   // the barn, with a lantern while anyone lies there
    const m = house(p.x, base, 30, 11, {rh: 12});
    R(p.x - 5, base - 9, 10, 9, K.door);
    g.lineStyle(1, K.win, 1); g.lineBetween(p.x, base - 9, p.x, base); g.lineBetween(p.x - 5, base - 9, p.x + 5, base);
    sickMark(p.x + 2.5, base - 6);
    win(m.fx + 4, base - 8);
    if (sig.lantern) {
      g.lineStyle(1, 0x2a2018, 1); g.lineBetween(p.x + 18, base - 20, p.x + 18, base - 12);
      glow(p.x + 18, base - 11, 3.2, 0xffc070, 1);
    }
  } else if (id === 'farm') {   // a furrowed field, the farmhouse and a haystack
    const fx = p.x - 30, fy = base - 3;
    P([[fx, fy + 6], [fx + 22, fy + 6], [fx + 26, fy - 6], [fx + 4, fy - 6]], 0x26302b, 0.9);
    g.lineStyle(1, K.ground, 0.7);
    for (let i = 0; i < 4; i++) g.lineBetween(fx + 1 + i * 0.9, fy + 4 - i * 3, fx + 23 + i * 0.9, fy + 4 - i * 3);
    const m = house(p.x + 6, base, 20, 11);
    g.fillStyle(0x2a3029, 1); g.fillEllipse(p.x + 22, base - 3, 9, 8);
    win(m.fx + 3, base - 8); door(m.door);
  } else if (id === 'well') {   // a stone well under a small snowy roof
    g.fillStyle(K.stone2, 1); g.fillEllipse(p.x, base - 3, 20, 7);
    R(p.x - 10, base - 9, 20, 6, K.stone); g.fillStyle(K.door, 1); g.fillEllipse(p.x, base - 9, 18, 5);
    g.lineStyle(1.6, K.win, 1); g.lineBetween(p.x - 8, base - 9, p.x - 8, base - 22); g.lineBetween(p.x + 8, base - 9, p.x + 8, base - 22);
    P([[p.x - 12, base - 21], [p.x + 12, base - 21], [p.x, base - 29]], K.snow);
    g.lineStyle(1, 0x6b6458, 1); g.lineBetween(p.x, base - 21, p.x, base - 14); R(p.x - 2, base - 14, 4, 3, 0x5b4630);
  } else if (id === 'grave') {   // the Gravedigger's house and a spade
    const m = house(p.x - 2, base, 20, 11);
    win(m.fx + 3, base - 8); door(m.door);
    g.lineStyle(1.4, 0x6b5a44, 1); g.lineBetween(p.x + 13, base, p.x + 17, base - 13); R(p.x + 12, base - 1, 3, 3, 0x8a9290);
  } else {   // East Row, West Row, Brook End: three cottages, and a stream at Brook End
    for (const [dx, dy, w, h] of [[-13, 2, 14, 8], [1, -2, 16, 10], [15, 3, 13, 8]]) {
      const m = house(p.x + dx, base + dy, w, h);
      win(m.fx + 2, base + dy - h + 3, 2.8, 2.8); door([p.x + dx + 1, base + dy - 5]);
    }
    if (id === 'brook') {
      g.lineStyle(2, 0x5f7a80, 0.8); g.beginPath();
      g.moveTo(p.x - 30, base + 10); g.lineTo(p.x - 10, base + 7); g.lineTo(p.x + 8, base + 11); g.lineTo(p.x + 30, base + 8); g.strokePath();
    }
  }

  if (sig.quarantined) {   // a rope and stakes across the front (the red ring is drawn with the others)
    g.lineStyle(1.8, K.rope, 1); g.lineBetween(p.x - 20, base + 6, p.x + 20, base + 6);
    for (const sx of [-20, 0, 20]) g.lineBetween(p.x + sx, base + 2, p.x + sx, base + 10);
  }
  return {body: [p.x - 30, base + 6]};
}

/* The ring family: dots on a circle with a thin line inside, the colour and ornaments saying what it marks. Quarantine and fled
   rings sit inside the amber one when the place is also chosen. */
function rings(g, p, sig) {
  const ring = (r, c, a, orn) => {
    g.fillStyle(c, a);
    for (let i = 0; i < 36; i++) { const t = i / 36 * Math.PI * 2; g.fillCircle(p.x + Math.cos(t) * r, p.y + Math.sin(t) * r, 0.9); }
    g.lineStyle(1, c, a * 0.6); g.strokeCircle(p.x, p.y, r - 3);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const x = p.x + dx * r, y = p.y + dy * r, o = Math.min(1, a + 0.2);
      if (orn === 'diamond') { g.fillStyle(c, o); g.fillPoints([{x, y: y - 3.5}, {x: x + 2.5, y}, {x, y: y + 3.5}, {x: x - 2.5, y}], true); }
      else { g.lineStyle(1.6, c, o); g.lineBetween(x - 2.4, y - 2.4, x + 2.4, y + 2.4); g.lineBetween(x - 2.4, y + 2.4, x + 2.4, y - 2.4); }
    }
  };
  if (sig.fled) {   // broken into four arcs, faded: nobody lives here now
    const r = sig.focus ? 21 : 25;
    g.lineStyle(1.6, K.fled, 0.6);
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(p.x, p.y, r, k * Math.PI / 2 + 0.25, (k + 1) * Math.PI / 2 - 0.25); g.strokePath(); }
  }
  if (sig.quarantined) ring(sig.focus ? 21 : 26, K.quar, 0.7, 'cross');
  if (sig.focus) ring(sig.quarantined ? 28 : 26, K.chosen, 0.55, 'diamond');
}
