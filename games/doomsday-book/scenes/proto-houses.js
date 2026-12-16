/* PROTOTYPE, throwaway (branch prototype/doomsday-map-houses, never merged): three looks for the places on the map
   (README 5.2 "The places on the map", improvement idea 22), picked with ?variant=A|B|C; no variant (or 0) is today's map.
   A: snowy clearings, plaster and thatch. B: frosted silhouettes, dark buildings with snow on the roofs.
   C: storybook three-quarter view, walls with a lit and a shaded side, snow roofs. */

export const VARIANTS = ['0', 'A', 'B', 'C', 'B1', 'B2', 'B3', 'B4'];
export const NAMES = {0: 'Today', A: 'Snowy clearings', B: 'Frosted silhouettes', C: 'Storybook 3/4', B1: 'B · lantern glow', B2: 'B · ornate ring', B3: 'B · iron corners', B4: 'B · ring family'};
export const variant = () => {
  const v = new URLSearchParams(location.search).get('variant');
  return VARIANTS.includes(v) ? v : '0';
};

const STYLE = {
  A: {wall: 0x958a73, wall2: 0x7d735f, timber: 0x3a2d21, roof: 0x6b5434, roofHi: 0x8a7148, stone: 0x7b8280, stone2: 0x5f6664,
    door: 0x24190f, win: 0x2a2620, snowRoof: null, ground: 0xc6d0ce},
  B: {wall: 0x1e2622, wall2: 0x171d1a, timber: null, roof: 0x141a17, roofHi: 0x141a17, stone: 0x252d29, stone2: 0x1c2320,
    door: 0x0b0f0d, win: 0x2b332f, snowRoof: 0xdbe4e2, ground: 0x8fa09c},
  C: {wall: 0xa69779, wall2: 0x73685a, timber: 0x4a3a2a, roof: 0xdde5e3, roofHi: 0xaebbb9, stone: 0x8a908d, stone2: 0x62696a,
    door: 0x2a1d12, win: 0x2b2a24, snowRoof: 0xdde5e3, ground: 0xd3dbd9},
};

/* Draws one place on graphics g at p; returns where "you", bodies and the label go. */
export function drawPlace(v0, g, add, p, id, sig) {
  const v = v0[0], mark = v0[1] || '', base = p.y + 8;
  const st = STYLE[v];
  if (mark === '4') rings(g, p, sig);
  else if (sig.focus && mark) focusMark(mark, g, add, p, sig);
  const P = (pts, c, a = 1) => { g.fillStyle(c, a); g.fillPoints(pts.map(([x, y]) => ({x, y})), true); };
  const R = (x, y, w, h, c, a = 1) => { g.fillStyle(c, a); g.fillRect(x, y, w, h); };
  const win = (x, y, w = 3.2, h = 3.2) => {
    R(x, y, w, h, sig.lit ? 0xf0b25a : st.win, sig.lit ? 0.95 : 1);
    if (sig.lit) { const o = add.circle(x + w / 2, y + h / 2, 5, 0xe9a24a, 0.22); sig.glows.push([o, 0.22]); }
  };

  // the ground: a pale patch of snow under the place
  if (v === 'A') {
    g.fillStyle(st.ground, 0.16); g.fillEllipse(p.x, base, 74, 34);
    g.fillStyle(st.ground, 0.42); g.fillEllipse(p.x, base, 60, 24);
  } else if (v === 'B') {
    g.fillStyle(st.ground, 0.10); g.fillCircle(p.x, p.y, 30);
    g.fillStyle(st.ground, 0.22); g.fillCircle(p.x, p.y, 24);
    g.lineStyle(1, st.ground, 0.35); g.strokeCircle(p.x, p.y, 24);
  } else {
    g.fillStyle(st.ground, 0.22); g.fillEllipse(p.x + 2, base + 2, 76, 32);
    g.fillStyle(st.ground, 0.62); g.fillEllipse(p.x - 6, base + 1, 46, 18); g.fillEllipse(p.x + 10, base + 3, 44, 16);
    g.fillStyle(0x9aa6a3, 0.5); g.fillEllipse(p.x + 4, base + 9, 16, 4);   // a trodden path to the door
  }

  // a flat-front house (A, B) or a three-quarter house (C); x is the centre, w the front width, h the wall height
  const house = (x, b, w, h, o = {}) => {
    const rh = o.rh || h * 0.85, wall = o.stone ? st.stone : st.wall;
    if (v === 'C') {
      const d = o.d || w * 0.45, fx = x - (w + d) / 2, dy = d * 0.45;
      P([[fx + w, b], [fx + w + d, b - dy], [fx + w + d, b - h - dy], [fx + w, b - h]], o.stone ? st.stone2 : st.wall2);   // side wall
      R(fx, b - h, w, h, wall);                                                                                             // front wall
      P([[fx, b - h], [fx + w, b - h], [fx + w / 2, b - h - rh]], wall);                                                    // gable
      if (st.timber && !o.stone) { g.lineStyle(1, st.timber, 0.9); g.lineBetween(fx, b - h, fx + w, b - h); g.lineBetween(fx + w / 2, b - h - rh + 2, fx + w / 2, b - h); }
      P([[fx + w / 2, b - h - rh], [fx + w + 1.5, b - h + 1], [fx + w + d + 1.5, b - h - dy + 1], [fx + w / 2 + d, b - h - rh - dy]], st.roof);
      P([[fx - 1.5, b - h + 1], [fx + w / 2, b - h - rh], [fx + w / 2 + 1.2, b - h - rh + 2.2], [fx + 0.8, b - h + 1]], st.roofHi);
      return {fx, w, b, h, door: [fx + w / 2 - 2, b - 6]};
    }
    const fx = x - w / 2;
    R(fx, b - h, w, h, wall);
    if (st.timber && !o.stone) {
      g.lineStyle(1, st.timber, 0.9); g.strokeRect(fx, b - h, w, h);
      g.lineBetween(fx + w / 3, b - h, fx + w / 3, b); g.lineBetween(fx + 2 * w / 3, b - h, fx + 2 * w / 3, b);
    }
    if (v === 'A' && !o.slate) {   // thatch: a thick rounded roof with straw lines
      P([[fx - 3, b - h + 1.5], [fx + w + 3, b - h + 1.5], [fx + w - 2, b - h - rh], [fx + 2, b - h - rh]], st.roof);
      g.lineStyle(1, st.roofHi, 0.8);
      for (let i = 1; i < 4; i++) { const yy = b - h + 1.5 - (rh + 1.5) * i / 4, k = 3 + (5 - 3) * i / 4; g.lineBetween(fx - 3 + k * 0.9, yy, fx + w + 3 - k * 0.9, yy); }
    } else {
      P([[fx - 2.5, b - h + 1], [fx + w + 2.5, b - h + 1], [x, b - h - rh]], o.stone ? st.stone2 : st.roof);
      if (st.snowRoof) P([[x - w * 0.32, b - h - rh * 0.62], [x + w * 0.32, b - h - rh * 0.62], [x, b - h - rh]], st.snowRoof, 0.95);
    }
    return {fx, w, b, h, door: [x - 2, b - 6]};
  };
  const door = d => { R(d[0], d[1], 4, 6, st.door); if (sig.ill) { g.fillStyle(0xb5603a, 1); g.fillCircle(d[0] + 2, d[1] + 2.5, 2.4); } };

  let main;
  if (id === 'church') {
    main = house(p.x - 5, base, 22, 11, {stone: true});
    win(main.fx + 4, base - 8, 2.4, 4); win(main.fx + main.w - 7, base - 8, 2.4, 4);
    const tx = p.x + 9;   // the tower and its spire
    R(tx, base - 22, 9, 22, st.stone); R(tx + 9, base - 22, 2, 22, st.stone2);
    P([[tx - 1, base - 22], [tx + 11, base - 22], [tx + 5, base - 34]], v === 'B' ? st.snowRoof : st.stone2);
    g.lineStyle(1.2, v === 'B' ? 0xdbe4e2 : 0x5a5244, 1); g.lineBetween(tx + 5, base - 34, tx + 5, base - 39); g.lineBetween(tx + 3, base - 37.5, tx + 7, base - 37.5);
    win(tx + 3, base - 18, 3, 4); door([tx + 2.5, base - 7]);
  } else if (id === 'manor') {
    main = house(p.x, base, 32, 16, {rh: 11, slate: true});
    R(main.fx + 5, base - 16 - 9, 3, 9, st.stone2); R(main.fx + main.w - 8, base - 16 - 9, 3, 9, st.stone2);   // two chimneys
    win(main.fx + 4, base - 13); win(main.fx + 13, base - 13); win(main.fx + 24, base - 13); win(main.fx + 4, base - 7); win(main.fx + 24, base - 7);
    door(main.door);
  } else if (id === 'bakery') {
    main = house(p.x, base, 22, 12);
    R(main.fx + main.w - 6, base - 12 - 10, 4, 10, st.stone2);   // the oven chimney, smoking
    for (let i = 0; i < 3; i++) { g.fillStyle(0x9aa3a1, 0.35 - i * 0.09); g.fillCircle(main.fx + main.w - 4 + i * 3, base - 25 - i * 4, 2.5 + i); }
    if (sig.lit) { const o = add.circle(main.fx + 5, base - 3, 6, 0xe0702a, 0.35); sig.glows.push([o, 0.35]); R(main.fx + 2.5, base - 5, 5, 4, 0xe08a3a, 0.95); }
    win(main.fx + 13, base - 9); door(main.door);
  } else if (id === 'sick') {   // the barn
    main = house(p.x, base, 30, 11, {rh: 12});
    R(p.x - 5, base - 9, 10, 9, st.door); g.lineStyle(1, v === 'B' ? 0x2b332f : 0x5b4630, 1); g.lineBetween(p.x, base - 9, p.x, base); g.lineBetween(p.x - 5, base - 9, p.x + 5, base);
    if (sig.ill) { g.fillStyle(0xb5603a, 1); g.fillCircle(p.x + 2.5, base - 6, 2.4); }
    win(main.fx + 4, base - 8);
    if (sig.lantern) { g.lineStyle(1, 0x2a2018, 1); g.lineBetween(p.x + 18, base - 20, p.x + 18, base - 12); const l = add.circle(p.x + 18, base - 11, 3.2, 0xffc070, 1); sig.glows.push([l, 1]); }
  } else if (id === 'farm') {
    const fx0 = p.x - 30, fy = base - 3;   // a snowy field with furrows to the left
    P([[fx0, fy + 6], [fx0 + 22, fy + 6], [fx0 + 26, fy - 6], [fx0 + 4, fy - 6]], v === 'B' ? 0x26302b : 0x4b4434, 0.9);
    g.lineStyle(1, st.ground, 0.7); for (let i = 0; i < 4; i++) g.lineBetween(fx0 + 1 + i * 0.9, fy + 4 - i * 3, fx0 + 23 + i * 0.9, fy + 4 - i * 3);
    main = house(p.x + 6, base, 20, 11);
    g.fillStyle(v === 'B' ? 0x2a3029 : 0x9a8048, 1); g.fillEllipse(p.x + 22, base - 3, 9, 8);   // a haystack
    win(main.fx + 3, base - 8); door(main.door);
  } else if (id === 'well') {
    g.fillStyle(st.stone2, 1); g.fillEllipse(p.x, base - 3, 20, 7);
    R(p.x - 10, base - 9, 20, 6, st.stone); g.fillStyle(0x0b0f0d, 1); g.fillEllipse(p.x, base - 9, 18, 5);
    g.lineStyle(1.6, v === 'B' ? 0x2b332f : 0x4a3a2a, 1); g.lineBetween(p.x - 8, base - 9, p.x - 8, base - 22); g.lineBetween(p.x + 8, base - 9, p.x + 8, base - 22);
    P([[p.x - 12, base - 21], [p.x + 12, base - 21], [p.x, base - 29]], v === 'B' ? st.snowRoof : st.roof);
    g.lineStyle(1, 0x6b6458, 1); g.lineBetween(p.x, base - 21, p.x, base - 14); R(p.x - 2, base - 14, 4, 3, 0x5b4630);
  } else if (id === 'grave') {
    main = house(p.x - 2, base, 20, 11);
    win(main.fx + 3, base - 8); door(main.door);
    g.lineStyle(1.4, 0x6b5a44, 1); g.lineBetween(p.x + 13, base, p.x + 17, base - 13); R(p.x + 12, base - 1, 3, 3, 0x8a9290);   // a spade
  } else {   // East Row, West Row, Brook End: a little row of cottages
    const hs = [[-13, 2, 14, 8], [1, -2, 16, 10], [15, 3, 13, 8]];
    for (const [dx, dy, w, h] of hs) { const m = house(p.x + dx, base + dy, w, h); win(m.fx + 2, base + dy - h + 3, 2.8, 2.8); door([p.x + dx + 1, base + dy - 5]); }
    if (id === 'brook') { g.lineStyle(2, 0x5f7a80, 0.8); g.beginPath(); g.moveTo(p.x - 30, base + 10); g.lineTo(p.x - 10, base + 7); g.lineTo(p.x + 8, base + 11); g.lineTo(p.x + 30, base + 8); g.strokePath(); }
  }

  if (sig.quarantined) {   // a rope and stakes across the front
    g.lineStyle(1.8, 0x8a6a40, 1); g.lineBetween(p.x - 20, base + 6, p.x + 20, base + 6);
    for (const sx of [-20, 0, 20]) g.lineBetween(p.x + sx, base + 2, p.x + sx, base + 10);
    if (mark !== '4') { g.lineStyle(1.5, 0xa8473a, 0.9); g.strokeEllipse(p.x, base, 64, 28); }
  }
  if (sig.fled && mark !== '4') { g.lineStyle(1.8, 0x6d6a64, 0.8); g.lineBetween(p.x - 18, base - 22, p.x + 18, base + 6); }
  if (sig.focus && !mark) { g.lineStyle(2, 0xe9a24a, 1); g.strokeEllipse(p.x, base - 2, 72, 40); }
  return {label: mark === '4' ? p.y + 31 : base + 15, body: [p.x - 30, base + 6], you: {x: p.x - 38, y: base + 2}};
}

/* B4, the ring family: one shape of ring, its colour and ornaments saying what it marks (README 5.2, the author's
   Q&A of 2026-12-16): the chosen place amber with diamonds; quarantine red with small crosses, inside the amber one when
   both; a fled household a broken grey ring with no ornaments. */
function rings(g, p, sig) {
  const ring = (r, c, a, orn) => {
    for (let i = 0; i < 36; i++) { const t = i / 36 * Math.PI * 2; g.fillStyle(c, a); g.fillCircle(p.x + Math.cos(t) * r, p.y + Math.sin(t) * r, 0.9); }
    g.lineStyle(1, c, a * 0.6); g.strokeCircle(p.x, p.y, r - 3);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const x = p.x + dx * r, y = p.y + dy * r;
      if (orn === 'diamond') { g.fillStyle(c, Math.min(1, a + 0.2)); g.fillPoints([{x, y: y - 3.5}, {x: x + 2.5, y}, {x, y: y + 3.5}, {x: x - 2.5, y}], true); }
      else { g.lineStyle(1.6, c, Math.min(1, a + 0.2)); g.lineBetween(x - 2.4, y - 2.4, x + 2.4, y + 2.4); g.lineBetween(x - 2.4, y + 2.4, x + 2.4, y - 2.4); }
    }
  };
  if (sig.fled) {   // broken into four arcs, faded: nobody lives here now
    g.lineStyle(1.6, 0x8a8780, 0.6);
    const r = sig.focus ? 21 : 25;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(p.x, p.y, r, k * Math.PI / 2 + 0.25, (k + 1) * Math.PI / 2 - 0.25); g.strokePath(); }
  }
  if (sig.quarantined) ring(sig.focus ? 21 : 26, 0xc0503f, 0.7, 'cross');
  if (sig.focus) ring(sig.quarantined ? 28 : 26, 0xe9a24a, 0.55, 'diamond');
}

/* Three ways to mark the chosen place, drawn under the building (B1, B2) or around it (B3). */
function focusMark(m, g, add, p, sig) {
  const A = 0xe9a24a;
  if (m === '1') {   // lantern glow: soft amber light pooled on the snow, flickering with the windows
    for (const [r, a] of [[38, 0.07], [31, 0.09], [25, 0.12]]) { const o = add.circle(p.x, p.y, r, A, a); sig.glows.push([o, a]); }
    g.lineStyle(1.2, A, 0.55); g.strokeCircle(p.x, p.y, 25);
  } else if (m === '2') {   // ornate ring: a thin dotted amber ring with four small diamonds at the compass points
    const r = 29;
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; g.fillStyle(A, 0.55); g.fillCircle(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 0.9); }
    g.lineStyle(1, A, 0.35); g.strokeCircle(p.x, p.y, r - 3);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const x = p.x + dx * r, y = p.y + dy * r;
      g.fillStyle(A, 0.75); g.fillPoints([{x, y: y - 3.5}, {x: x + 2.5, y}, {x, y: y + 3.5}, {x: x - 2.5, y}], true);
    }
  } else {   // iron corners: four bracket corners like the frame's, amber and half see-through, with a rivet each
    const h = 28, l = 9;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = p.x + sx * h, y = p.y + 2 + sy * h * 0.9;
      g.lineStyle(2.2, A, 0.6); g.lineBetween(x, y, x - sx * l, y); g.lineBetween(x, y, x, y - sy * l);
      g.fillStyle(0xffd9a0, 0.7); g.fillCircle(x - sx * 3, y - sy * 3, 1.2);
    }
  }
}

/* The floating switcher: a pill at the bottom of the page, with arrows and the variant's name. */
export function switcher(onChange) {
  if (document.getElementById('protoSw')) return;
  const el = document.createElement('div');
  el.id = 'protoSw';
  el.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:99999;display:flex;gap:8px;align-items:center;' +
    'background:#fff;color:#000;border-radius:20px;padding:6px 10px;font:600 13px system-ui;box-shadow:0 2px 10px rgba(0,0,0,.6)';
  const go = d => {
    const i = (VARIANTS.indexOf(variant()) + d + VARIANTS.length) % VARIANTS.length, u = new URL(location.href);
    u.searchParams.set('variant', VARIANTS[i]); history.replaceState(null, '', u); paint(); onChange();
  };
  const paint = () => { el.querySelector('span').textContent = `${variant()} · ${NAMES[variant()]}`; };
  el.innerHTML = '<button style="all:unset;padding:0 6px;cursor:pointer">◀</button><span></span><button style="all:unset;padding:0 6px;cursor:pointer">▶</button>';
  el.children[0].onclick = () => go(-1); el.children[2].onclick = () => go(1);
  document.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  document.body.appendChild(el); paint();
}
