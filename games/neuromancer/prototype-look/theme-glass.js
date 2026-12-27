/* PROTOTYPE, throwaway. Theme "Black glass": round glossy rotors locked in one black slab, prism channels with cut corners, amber when
   live in a cyan-lit world, cages of hard light, black pyramids, a floor of light running to a dark horizon. See engine.js for the kit. */
const RES = 200, CUT = .2, RIM = .432, AMB = [255, 138, 18], AMB1 = [1.5, .6, .06], PALE = [255, 226, 160], CYAN = [70, 214, 245], ICE = [150, 226, 255], RED = [255, 26, 20];
const SANS = '"Helvetica Neue",Roboto,system-ui,sans-serif', mod = (v, m = 1) => ((v % m) + m) % m, bell = v => v < 3 && v > -3 ? Math.exp(-v * v) : 0;
/* A dark studio: one long cold light above, a cyan strip on the left, the glowing floor below. */
function env(rx, ry, ro, out) {
  const w = .05 + ro * .42, k = 1 - .5 * ro, A = 2.3 * k * bell((ry + .44 + rx * .2) / w), B = 1.1 * k * bell((rx + .56 - ry * .2) / w), C = .55 * k * bell((ry - .62) / (w * 1.5)), base = .05 + .12 * clamp(.3 - ry * .7);
  out[0] = base * .8 + A * .9 + B * .14 + C * .1; out[1] = base + A + B * .85 + C * .7; out[2] = base * 1.2 + A * 1.08 + B * 1.05 + C * .95;
}
const col = (o, r, g, b, m, ro) => { o.r = r; o.g = g; o.b = b; o.m = m; o.ro = ro; o.p = 0; };
const black = (o, l = .05, ro = .16) => col(o, l * .36, l * .42, l * .48, 1, ro), chrome = (o, l = .24, ro = .22) => col(o, l * .62, l * .68, l * .74, 1, ro);
const lampOn = (o, c, k = 1) => { o.er = c[0] / 255 * k; o.eg = c[1] / 255 * k; o.eb = c[2] / 255 * k; };
const sd8 = (x, y, a, c = .7071) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * c) - a;   // an octagon

/* ---- the line: a prism in a cut channel. Corners are mitred, not round. ---- */
function lineD(kind, x, y) {
  if (kind === 'I') return Math.abs(x);
  if (kind === 'T') return Math.min(Math.abs(x), x > 0 ? Math.abs(y) : 9);
  return Math.abs(Math.min(x, -y, (x - y - CUT) * .7071));
}
const ways = new Map();
function way(a, b, straight) {   // from side a to side b in 12 even steps
  const key = a + ',' + b + ',' + straight; let out = ways.get(key); if (out) return out;
  const A = SIDE[a], B = SIDE[b], c = straight || BACK[a] === b ? 0 : CUT * 2, P = [A, [A[0] * c, A[1] * c], [B[0] * c, B[1] * c], B], L = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L[0] + L[1] + L[2];
  out = []; let run = 0; P.forEach((p, i) => { if (i) { const m = Math.max(1, Math.round(L[i - 1] / all * 12)); if (L[i - 1] > 0) for (let k = 1; k <= m; k++) out.push([lerp(P[i - 1][0], p[0], k / m), lerp(P[i - 1][1], p[1], k / m)]); run += m; } else out.push([...p]); });
  ways.set(key, out); return out;
}
function channel(o, d, top) {   // true when the point belongs to the channel
  if (d > .104) return false;
  if (d > .084) { o.h = top + .012 * clamp((.104 - d) / .008); chrome(o, .3, .2); return true; }
  o.h = top - .06 * clamp((.084 - d) / .012); black(o, .03, .3);
  if (d < .062) { o.h = top - .055 + .95 * (.062 - d); if (d < .012) o.h = top - .0075; col(o, .12, .2, .235, .15, .1); lampOn(o, [70, 150, 175], .06); }
  return true;
}

/* ---- a rotor ---- */
function rotorFn(kind, v) {
  return (x, y, o) => {
    const r = Math.hypot(x, y), a = Math.atan2(y, x), d = lineD(kind, x, y), e = r - RIM; o.pd = d; o.a = .5 - e * RES; if (o.a <= 0) return;
    let top = rise(e, .018, .1); if (r < .372) top = .092 - .1 * r * r;
    o.h = top;
    if (r > .372) { chrome(o, .15, .26); if (r > .4) { const t = mod(a / TAU * 60); if (t < .4) o.h -= .012; } if (r < .382) { o.h -= .02; black(o, .02, .5); } }
    else {
      black(o, .055, .13);
      if (d > .125) {
        if (v) {   // turbine blades under the glass
          if (r > .15 && r < .335) { const t = mod(a / TAU * 28 + r * 5); o.h = top - .03 + .032 * t; col(o, .02, .042, .052, 1, .2); if (t < .1) { o.h = top - .045; black(o, .01, .6); } }
          if (Math.abs(r - .347) < .007 && mod(a / TAU * 8) < .62) lampOn(o, CYAN, .3);
        } else {   // stepped lens rings
          const t = mod(r / .046); o.h = top - .016 * t; col(o, .02, .032, .04, 1, .14);
          if (Math.abs(r - .3) < .008 && mod(a / TAU * 24) < .55) lampOn(o, CYAN, .28);
          if (r > .318 && r < .362 && mod(a / TAU * 12 + .5) < .36) { o.h = top + .012; chrome(o, .2, .24); }
        }
        if (d < .131) o.h -= .01;
      }
      if (kind === 'T' && d > .104 && Math.abs(x) + Math.abs(y) < .2) { o.h = top + .014; chrome(o, .24, .2); }
    }
    channel(o, d, kind === 'T' && r < .1 ? top + .004 : r > .372 ? .1 : top);
  };
}
/* The slab round a rotor: a round socket with a ring lamp, a stud where four cells meet. */
function socketFn(x, y, o) {
  const r = Math.hypot(x, y), ax = Math.abs(x), ay = Math.abs(y), s = 1 - ax - ay; black(o, .06, .14); o.h = .1;
  if (r > .458) { const lip = r - .458; if (lip < .014) { o.h = .1 + .012 * clamp(lip / .005) * clamp((.014 - lip) / .005); chrome(o, .2, .2); } if (s < .085) { o.h = .1 + rise(s - .085, .03, .024); chrome(o, .13, .2); if (s < .03) { o.h = .085; col(o, .02, .08, .1, 0, .2); lampOn(o, CYAN, .22); } } return; }
  o.h = .1 - .12 * clamp((.458 - r) / .006); black(o, .02, .5);
  if (r > .434 && r < .454) { o.h = -.01; col(o, .02, .1, .12, 0, .3); lampOn(o, CYAN, .3); }
  if (r < .42) { const t = mod(Math.atan2(y, x) / TAU * 32); o.h = -.05 - (t < .2 ? .02 : 0); black(o, .035, .4); if (r < .2) { o.h = -.03 + rise(r - .2, .02, .02); chrome(o, .16, .24); } }
}
/* A latch on the slab's diagonal, its tooth over the rotor's rim (points along -x). */
function latchFn(x, y, o) {
  const ay = Math.abs(y), e = Math.max(sdBox(x, y, .062, .046), (ay - x) * .7071 - .052); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 + rise(e, .012, .034); chrome(o, .15, .22);
  if (Math.abs(x - .02) < .006 && ay < .028) { o.h -= .012; col(o, .02, .1, .12, 0, .2); lampOn(o, CYAN, .45); }
}
function bridgeFn(x, y, o) {   // the prism that closes the gap between two rotors
  const ay = Math.abs(y), ax = Math.abs(x), e = Math.max(ax - .08, ay - .118, (ax + ay - .172) * .7071); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = .1 + rise(e, .01, .02); chrome(o, .2, .2); channel(o, ay, .115);
}

/* ---- black ICE: a floating pyramid, baked at six angles so its facets catch the light as it turns ---- */
const STEPS = 6;
function pitFn(x, y, o) { const r = Math.hypot(x, y); o.a = .5 - (r - .44) * RES; if (o.a <= 0) return; const q = clamp((.44 - r) / .1); o.h = .1 - .14 * q; black(o, .04, .3); const t = mod(Math.atan2(y, x) / TAU * 16); if (r > .33 && t < .08) o.h -= .02; if (r > .41) { o.h = .1; chrome(o, .12, .24); } }
function pyramidFn(k) {
  const c = Math.cos(k * Math.PI / 2 / STEPS), s = Math.sin(k * Math.PI / 2 / STEPS);
  return (x, y, o) => {
    const u = x * c + y * s, v = y * c - x * s, p = Math.abs(u), q = Math.abs(v), m = Math.max(p, q), e = Math.max(m - .285, (p + q) * .7071 - .355); o.a = .5 - e * RES; if (o.a <= 0) return;
    // two glass tiers and a hot tip; the upper one overhangs a lit gap
    const up = m < .17, top = up ? .2 + 1.15 * (.17 - m) : .05 + .62 * (.285 - m); o.h = top; col(o, .04, .034, .038, 1, .16); if (m > .17 && m < .188) { o.h = .06; col(o, .02, 0, 0, 0, .4); }
    const w = Math.abs(p - q), ridge = Math.exp(-((w / .009) ** 2)) + .08 * Math.exp(-w / .03), foot = Math.exp(-((e / .012) ** 2)), gap = Math.exp(-(((m - .179) / .012) ** 2)) + .12 * Math.exp(-Math.abs(m - .179) / .025), tip = Math.exp(-((m / .035) ** 2));
    const l = Math.max(ridge * (up ? .8 : .5), foot * .55, gap * .5); o.er = l + 1.5 * tip; o.eg = .01 * l + .2 * tip; o.eb = .01 * l + .1 * tip;
    const fu = p > q ? Math.sign(u) : 0, fv = p > q ? 0 : Math.sign(v), sh = Math.max(0, -.62 * (fu * c - fv * s) - .78 * (fu * s + fv * c)) ** 3 * (.3 + .7 * clamp((up ? m / .17 : (m - .19) / .1))) * .16; o.er += sh * .8; o.eg += sh; o.eb += sh * 1.15;   // one facet at a time takes the studio's light
  };
}

/* ---- start and finish ---- */
function gateFn(x, y, o) {   // a light ring in an eight-sided block
  const r = Math.hypot(x, y), e = sd8(x, y * .78, .3, .72), ay = Math.abs(y); o.pd = Math.abs(r - .17); o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .04, .16); black(o, .07, .16); if (Math.abs(e + .055) < .006) o.h -= .012;
  if (r < .235) { o.h = .16 + rise(r - .235, .016, .03); chrome(o, .2, .2); if (r > .212 && mod(Math.atan2(y, x) / TAU * 24) < .3) o.h -= .014; } if (r < .2) { o.h = .1; black(o, .03, .3); }
  if (r < .195 && r > .145) { o.h = .1 + 1.2 * Math.sqrt(Math.max(0, .025 ** 2 - (r - .17) ** 2)); col(o, .42, .34, .22, 0, .1); }
  if (r < .13) { o.h = .1 + .7 * Math.sqrt(.14 ** 2 - r * r); black(o, .06, .1); }
  if (x > .19 && ay < .104) channel(o, ay, .17);
}
function beaconFn(x, y, o) {   // a lens tower
  const r = Math.hypot(x, y), a = Math.atan2(y, x), e = Math.min(sd8(x, y, .335), sdBox(x, y, .27, .47)); o.pd = r; o.a = .5 - e * RES; if (o.a <= 0) return; o.h = rise(e, .035, .14); black(o, .07, .16); const ay = Math.abs(y);
  if (ay > .36 && ay < .43 && Math.abs(x) < .18) { o.h -= .02; col(o, .02, .08, .1, 0, .2); if (mod((x + .18) / .09) < .7) lampOn(o, CYAN, .26); }
  if (r < .3) { o.h = .15 + rise(r - .3, .02, .06); chrome(o, .2, .2); if (r > .262 && mod(a / TAU * 16) < .35) { o.h -= .03; black(o, .02, .4); } }
  if (r < .245) { const t = mod(r / .041); o.h = .2 + .03 * (1 - t) + .1 * (1 - r / .245); col(o, .1, .15, .17, .7, .1); if (r < .06) { o.h = .34; col(o, .3, .36, .38, .3, .08); } }
  if (x < -.24 && ay < .104) channel(o, ay, .18);
}
/* The case: a black slab with cut corners, fins of glass and a shaft of light down each side. */
function caseFn(n, res) {
  const g = n / 2;
  return (x, y, o) => {
    const ax = Math.abs(x), ay = Math.abs(y), i0 = sdBox(x, y, g, g); if (i0 < -.02) { o.a = 0; return; }
    const e = Math.max(ax - g - .69, ay - g - .5, (ax + ay - 2 * g - .87) * .7071); o.a = .5 - e * res; if (o.a <= 0) return; o.h = rise(e, .06, .17); black(o, .075, .15);
    if (Math.abs(e + .1) < .008) o.h -= .012; if (i0 < .045) { o.h = .1 + .06 * clamp(i0 / .03); chrome(o, .15, .2); return; } if (i0 < .06) { o.h -= .03; return; }
    if (ay > g) {
      const v = ay - g - .27, len = y < 0 ? Math.min(1.7, g * .7) : g - .35, s = Math.max(ax - len, Math.abs(v) - (y < 0 ? .13 : .05), (ax + Math.abs(v) - len - (y < 0 ? .06 : .02)) * .7071);
      if (s < .02) { o.h += .012; chrome(o, .16, .2); } if (s < 0) { o.h = .16 - .06 * clamp(-s / .025); black(o, .025, .12); if (y > 0) { const l = Math.exp(-((v / .017) ** 2)) * sstep(0, -.12, s) * (.35 + .65 * Math.exp(-((x / (g * .55)) ** 2))); lampOn(o, CYAN, .42 * l); } }
      if (y < 0 && ax > len + .15 && ax < g + .1 && Math.abs(v) < .07) { const t = mod((ax - len) / .085); if (t < .55) { o.h -= .04; black(o, .02, .4); } }
    } else {
      const w = ax - g; if (w > .6) return; const u = Math.abs(w - .33), t = mod(y * 7 + (x > 0 ? 1 : -1) * w * 2.2); o.h = .035 + .085 * t; black(o, .1, .16); if (t < .12) { o.h = .02; black(o, .01, .6); }
      if (u < .075) { o.h = .12 - .07 * clamp((.06 - u) / .012); chrome(o, .15, .2); if (u < .05) { col(o, .02, .09, .11, 0, .2); lampOn(o, CYAN, .34 * Math.exp(-((u / .022) ** 2)) * (.45 + .55 * noise(y * 1.7 + 30, x > 0 ? 3 : 9, 4))); } }
      const f = Math.abs(y - Math.round(y)); if (f < .05) { o.h = .14 + rise(f - .05, .014, .024); chrome(o, .12, .2); }
    }
  };
}

/* ---- the plain: a floor of light, a standing ring, a few black slabs. Colours are laid on later, with the run's depth. ---- */
const GAP = .4;
function plain(W, H) {
  const side = W > H, hor = H * .275, F = H * .55, cx = W / 2, R = side ? H * .66 : Math.min(W * .25, H * .115), ry = hor - R * .62;
  const ringAt = (x, y, soft) => { const r = Math.hypot(x - cx, y - ry), d = r - R; return .85 * Math.exp(-((d / (1.3 + soft)) ** 2)) + .3 * Math.exp(-Math.abs(d) / (7 + soft)) + .1 * Math.exp(-Math.abs(d) / 34) + (soft ? 0 : .13 * sstep(-1, -4, d) * sstep(-13, -6, d)); };
  const floor = paint(1.5, W, H, (px, py) => {
    const x = px + W / 2, y = py + H / 2; let l, w = 0;
    if (y < hor) { const up = (hor - y) / H, haze = Math.exp(-up * 15); l = .035 + .1 * haze * (.5 + .7 * noise(x / W * 3 + 5, up * 24, 31)) + .05 * noise(x / W * 2 + 3, up * 9, 32) * Math.exp(-up * 5) + ringAt(x, y, 0); w = .5 * Math.exp(-(((Math.hypot(x - cx, y - ry) - R) / 1.4) ** 2)); }
    else {
      const dy = Math.max(.3, y - hor), z = F / dy, u = (x - cx) * z / F / GAP, d = Math.abs(u - Math.round(u)) * GAP, sg = Math.max(.007, .75 * z / F), fog = Math.exp(-z / 6.5);
      const line = Math.exp(-((d / sg) ** 2)) * Math.min(1, (.007 / sg) ** .55) + .24 * Math.exp(-d / .035);
      l = .022 + .55 * fog * line + .06 * Math.exp(-dy / 26);
      const my = hor - dy * 1.05, wob = (1.5 * Math.sin(dy * .42) + .8 * Math.sin(dy * .97)) * clamp(dy / 40) * (side ? .6 : 1); l += .5 * ringAt(x + wob, my, 2 + dy * .05) * Math.exp(-dy / (R * 1.5)); l += .1 * Math.exp(-(((x - cx) / (R * (1.1 + dy / 260))) ** 2)) * Math.exp(-dy / 190); w = .25 * fog * Math.exp(-((d / sg) ** 2));
    }
    l += (hash(x | 0, y | 0, 3) - .5) * .012; l = clamp(l); return [255 * clamp(l * .45 + w * .35), 255 * clamp(l * .86 + w * .1), 255 * clamp(l * 1.1), 1];
  }).c;
  // black slabs, far to near, each with its reflection
  const slabs = canvasOf(W * 1.5, H * 1.5), x = slabs.getContext('2d'); x.scale(1.5, 1.5); const refl = canvasOf(W * 1.5, H * 1.5), rx = refl.getContext('2d'); rx.scale(1.5, 1.5);
  const wide = side ? 5.4 : 1;
  for (const [wx, z, hw0, hh, dd] of [[-2.9, 11, .42, 3.6, 1.2], [2.6, 10, .34, 4.3, 1.1], [-1.9, 7, .24, 2.6, .8], [1.95, 6.6, .3, 2.0, .8], [-1.55, 4.6, .2, 2.05, .55], [1.5, 4.5, .15, 2.35, .5]]) {
    const at = (X, Y, Z) => [cx + F * X / Z, hor + F * (.55 - Y) / Z * .55], s = Math.sign(wx), hw = hw0 * (side ? 2 : 1), X = wx * wide, a = X - hw, b = X + hw, inn = s < 0 ? b : a, back = z + dd;
    for (const [k, up] of [[rx, -1], [x, 1]]) {
      const y0 = at(0, 0, z)[1], q = (X, Y, Z) => at(X, Y * up, Z), poly = p => { k.beginPath(); p.forEach((c, i) => i ? k.lineTo(...c) : k.moveTo(...c)); k.closePath(); }, topY = q(0, hh, z)[1], cutTop = hh * .86;
      const front = [q(a, 0, z), q(a, s < 0 ? cutTop : hh, z), q(b, s < 0 ? hh : cutTop, z), q(b, 0, z)], flank = [q(inn, 0, z), q(inn, hh, z), q(inn, hh, back), q(inn, 0, back)];
      let gr = k.createLinearGradient(0, topY, 0, y0); gr.addColorStop(0, '#0a171d'); gr.addColorStop(.5, '#04090c'); gr.addColorStop(1, '#10272f'); k.fillStyle = gr; poly(front); k.fill();
      gr = k.createLinearGradient(front[0][0], topY, front[3][0], topY + (y0 - topY) * .5); gr.addColorStop(.2, 'rgba(120,220,245,0)'); gr.addColorStop(.52, 'rgba(120,220,245,.16)'); gr.addColorStop(.56, 'rgba(120,220,245,.02)'); k.fillStyle = gr; poly(front); k.fill();
      gr = k.createLinearGradient(0, topY, 0, y0); gr.addColorStop(0, '#0b1d24'); gr.addColorStop(.55, '#123440'); gr.addColorStop(1, '#2f7f95'); k.fillStyle = gr; poly(flank); k.fill();
      k.save(); k.globalCompositeOperation = 'lighter'; k.shadowColor = '#5ce0ff'; for (const [lw, al, bl] of [[3, .1, 14], [1.1, .3, 6]]) { k.lineWidth = lw; k.shadowBlur = bl * 1.5; k.strokeStyle = `rgba(150,235,255,${al})`; k.beginPath(); k.moveTo(...q(inn, 0, z)); k.lineTo(...q(inn, hh, z)); k.lineTo(...q(s < 0 ? a : b, cutTop, z)); k.stroke(); } k.restore();
    }
  }
  const f = floor.getContext('2d'); f.setTransform(1.5, 0, 0, 1.5, 0, 0); rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'destination-in'; const fade = rx.createLinearGradient(0, hor * 1.5, 0, (hor + H * .3) * 1.5); fade.addColorStop(0, 'rgba(0,0,0,.6)'); fade.addColorStop(1, 'rgba(0,0,0,0)'); rx.fillStyle = fade; rx.fillRect(0, 0, W * 1.5, H * 1.5);
  const low = canvasOf(W * .5, H * .7), lx = low.getContext('2d'); lx.imageSmoothingQuality = 'high'; lx.drawImage(refl, 0, 0, low.width, low.height); f.imageSmoothingQuality = 'high'; f.drawImage(low, 0, 0, W, H);
  const strip = paint(1, 256, 64, (px, py) => { const v = py / 32, u = px / 128; return [170, 240, 255, (.8 * Math.exp(-((v / .09) ** 2)) + .24 * Math.exp(-Math.abs(v) / .16)) * sstep(1, .6, Math.abs(v)) * (.3 + .7 * Math.exp(-u * u * 2.2))]; }).c;
  return {floor, slabs, strip, hor, F, R, ry, cx};
}

THEMES.glass = {
  name: 'Black glass', bend: 0, motion: {up: .075, turn: .215, down: .085},
  *bake() {
    const P = this.pic, oct = (x, y, k) => { const a = Math.atan2(y, x) + Math.PI / 8, s = Math.floor(mod(a, TAU) / (TAU / 8)), m = (s + .5) * TAU / 8 - Math.PI / 8, r = Math.hypot(x, y), t = Math.atan2(y, x) - m; return {s, m, ap: r * Math.cos(t), side: r * Math.sin(TAU / 16 - Math.abs(Math.atan2(Math.sin(t), Math.cos(t))))}; };
    P.rotor = {}; P.lamp = {};
    for (const kind of ['I', 'L', 'T']) {
      for (const v of [1, 0]) { const m = makeMap(RES, .88, .88, rotorFn(kind, v), {dirt: .15}); yield; P.rotor[kind + v] = []; for (let q = 0; q < 4; q++) { P.rotor[kind + v].push(shade(m, env, {q})); yield; } P.lamp[kind + v] = lamplight(m, AMB1, {up: .13, reach: .12, power: 1.5}); yield; }
      P['spill' + kind] = paint(60, 2, 2, (x, y) => { const out = Math.max(0, Math.abs(x) - .5, Math.abs(y) - .5), d = Math.hypot(lineD(kind, clamp(x, -.5, .5), clamp(y, -.5, .5)) * .85, out); return [...AMB, .5 * Math.exp(-d * d * 14) * sstep(.5, .15, out)]; }); yield;
    }
    P.socket = shade(makeMap(RES, 1.03, 1.03, socketFn, {dirt: .2}), env); yield;
    { const l = makeMap(RES, .16, .13, latchFn, {dirt: .1}), b = makeMap(RES, .18, .26, bridgeFn, {dirt: .2}); P.bridge = [shade(b, env), shade(b, env, {q: 1})];
      P.latch = [0, 1, 2, 3].map(k => { const an = (k + .5) * Math.PI / 2, c = Math.cos(an), s = Math.sin(an); return shade(makeMap(RES, .2, .2, (x, y, o) => latchFn(x * c + y * s, y * c - x * s, o), {dirt: .1}), env); }); } yield;
    // gloss: the studio's light on the glass. It never turns with the rotor.
    P.gloss = paint(RES, .9, .9, (x, y) => { const r = Math.hypot(x, y), inside = sstep(.372, .355, r), cut = Math.hypot(x - .16, y - .5) - .53, win = sstep(0, .03, cut) * (.1 + .3 * clamp((-y - x * .35 + .02) * 1.9)), rim = .3 * Math.exp(-(((r - .355) / .012) ** 2)) * clamp((-x - y) * 1.6), low = .16 * Math.exp(-(((r - .345) / .02) ** 2)) * clamp((x + y) * 1.7 - .3); return [185 - 90 * low * 5, 232, 250, inside * (win + rim + low)]; });
    const ring = (c, w) => paint(RES, 1.2, 1.2, (x, y) => { const d = Math.hypot(x, y) - .444; return [...c.map(v => lerp(v, 255, .35 * Math.exp(-((d / .009) ** 2)))), .8 * Math.exp(-((d / .011) ** 2)) + w * Math.exp(-Math.abs(d) / .035) * sstep(.155, .05, Math.abs(d))]; });
    P.ringC = ring(CYAN, .4); P.ringA = ring(AMB, .4); yield;
    P.comet = paint(RES, 1.2, 1.2, (x, y) => { const d = Math.hypot(x, y) - .444, t = mod(-Math.atan2(y, x) / Math.PI), k = (1 - t) ** 3 * sstep(0, .04, t); return [200, 246, 255, k * (Math.exp(-((d / .013) ** 2)) + .4 * Math.exp(-Math.abs(d) / .04) * sstep(.155, .05, Math.abs(d)))]; });
    P.deep = paint(RES, .94, .94, (x, y) => { const r = Math.hypot(x, y), s = Math.hypot(x - .05, y - .07); return [0, 2, 4, sstep(.462, .452, r) * (.3 + .7 * sstep(.3, .47, s))]; });
    P.under = paint(80, 1.1, 1.1, (x, y) => [0, 0, 0, .7 * sstep(.47, .41, Math.hypot(x, y))]); yield;
    // the cage: eight panes and a lid of light
    const D0 = .19, D1 = .43, face = m => .5 + .5 * Math.cos(m + Math.PI * .72);
    const pane = (x, y, hot) => {
      const {m, ap, side} = oct(x, y); if (ap > D1 + .05) return [0, 0, 0, 0]; const lid = ap < D0, f = lid ? .55 + .6 * clamp(-x - y) : face(m), grad = lid ? .4 : clamp((ap - D0) / (D1 - D0));
      const bar = Math.max(Math.exp(-(((ap - D1) / .022) ** 2)), .85 * Math.exp(-(((ap - D0) / .021) ** 2)), lid ? 0 : .8 * Math.exp(-((side / .02) ** 2)) * sstep(D1 + .02, D1, ap)), halo = Math.max(Math.exp(-Math.abs(ap - D1) / .035), .7 * Math.exp(-Math.abs(ap - D0) / .03), lid || ap > D1 ? 0 : .7 * Math.exp(-side / .03));
      const body = ap < D1 ? (.04 + .46 * f * f * (.2 + .8 * grad)) : 0, l = clamp(bar * (.55 + .6 * f) + (hot ? .3 : 0)); return [lerp(70, 226, l), lerp(178, 250, l), lerp(222, 255, l), Math.min(.94, bar * (.26 + .4 * f) + halo * .24 + body) * sstep(D1 + .05, D1 + .015, ap)];
    };
    P.cage = paint(RES, 1, 1, (x, y) => pane(x, y)); P.cageHot = paint(RES, 1, 1, (x, y) => { const p = pane(x, y, 1), n = noise(x * 26 + 30, y * 26 + 30, 4); return [235, 252, 255, p[3] * p[3] * (.5 + n)]; }); yield;
    P.pane = paint(RES, .5, .5, (x, y) => { const X = x + .31, o = oct(X, y); return o.s ? [0, 0, 0, 0] : pane(X, y); }); P.lid = paint(RES, .5, .5, (x, y) => oct(x, y).ap < D0 + .02 ? pane(x, y) : [0, 0, 0, 0]); yield;
    P.pyr = []; for (let k = 0; k < STEPS; k++) { P.pyr.push(shade(makeMap(RES, .76, .76, pyramidFn(k), {dirt: 0}), env)); yield; }
    { const p = makeMap(RES, .9, .9, pitFn, {dirt: .2}); P.pit = shade(p, env); P.pitRed = lamplight(p, [1.6, .012, .01], {at: [0, 0], up: .16, reach: .2, power: .8}); }
    P.pyrShade = paint(80, 1, 1, (x, y) => [6, 0, 0, .85 * sstep(.4, .2, Math.hypot(x, y))]); yield;
    const gt = makeMap(RES, .66, .82, gateFn, {dirt: .15}), bc = makeMap(RES, .72, 1, beaconFn, {dirt: .15});
    P.gate = shade(gt, env); P.gateLit = lamplight(gt, AMB1, {up: .12, reach: .07, power: 1.6}); yield; P.beacon = shade(bc, env); P.beaconLit = lamplight(bc, AMB1, {at: [0, 0], up: .4, reach: .24, power: 2}); yield;
    P.halo = paint(RES, .7, .7, (x, y) => { const d = Math.hypot(x, y) - .17, k = Math.exp(-((d / .012) ** 2)); return [255, lerp(138, 236, k), lerp(18, 180, k), Math.min(1, Math.exp(-((d / .02) ** 2)) + .32 * Math.exp(-Math.abs(d) / .045) * sstep(.17, .08, Math.abs(d)))]; });
    const beam = c => paint(60, 6, 6, (x, y) => { const r = Math.hypot(x, y) / 3, t = Math.atan2(y, x), one = Math.exp(-((t / .2) ** 2)), two = Math.exp(-(((Math.PI - Math.abs(t)) / .2) ** 2)); return [...c, (one + two) * clamp(1 - r) ** 2.2 * sstep(0, .03, r)]; });
    P.beamA = beam([255, 176, 70]); P.beamC = beam(CYAN); yield;
    P.pick = paint(RES, .5, .5, (x, y) => { const e = sd8(x, y, .13), l = Math.exp(-((e / .022) ** 2)), c = sd8(x, y, .05); return [lerp(80, 220, l), lerp(205, 248, l), 255, Math.min(1, l * .95 + .3 * Math.exp(-Math.abs(e) / .04) * sstep(.12, .05, e) + .75 * sstep(.012, -.012, c))]; }); yield;
  },
  *fit({W, H, D, n, cs}) {
    const F = this.fitted, size = W + 'x' + H; if (this.plainFor !== size) { this.plain = plain(W, H); this.plainFor = size; this.tintFor = null; yield; }
    const res = Math.min(RES, cs * D), key = n + ',' + res; if (this.caseKey !== key) { const m = makeMap(res, n + 1.44, n + 1.06, caseFn(n, res), {dirt: .15}); yield; this.caseC = shade(m, env); this.caseKey = key; } F.box = this.caseC; yield;
    const U = 40, w = (W - 12) / U, h = 52 / U, cut = (x, y, hw, hh, c) => Math.max(Math.abs(x) - hw, Math.abs(y) - hh, (Math.abs(x) + Math.abs(y) - hw - hh + c) * .7071), slot = (x, y) => Math.min(cut(x, y + .37, w / 2 - .42, .12, .1), cut(x + w / 2 - 1.12, y - .2, .72, .27, .14), cut(x, y - .2, 1.05, .27, .14), cut(x - w / 2 + 1.12, y - .2, .8, .27, .14));
    F.gauge = shade(makeMap(U * D, w, h, (x, y, o) => { const e = cut(x, y, w / 2 - .02, h / 2 - .02, .26), s = slot(x, y); o.a = .5 - e * U * D; if (o.a <= 0) return; o.h = rise(e, .05, .14); black(o, .085, .15); if (s < .035) { o.h += .014; chrome(o, .2, .2); } if (s < 0) { o.h = .14 - .1 * clamp(-s / .04); black(o, .02, .12); } }, {dirt: .15}), env);
    const c = F.sheen = canvasOf(W, 52), x = c.getContext('2d'), q = x.createLinearGradient(0, 0, W * .5, 52); q.addColorStop(0, 'rgba(180,235,250,.2)'); q.addColorStop(.56, 'rgba(180,235,250,.05)'); q.addColorStop(.6, 'rgba(180,235,250,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(12, 2); x.lineTo(W - 12, 2); x.lineTo(W - 8, 24); x.lineTo(8, 44); x.lineTo(8, 10); x.fill(); this.U = U; yield;
  },

  ground(g, {W, H, D, depth, now, still, sinceCrack, coreGlow}) {
    const C = this.plain, step = Math.round(depth * 24), key = this.plainFor + step;
    if (this.tintFor !== key) {   // blue at first, violet by grid 13
      this.tintFor = key; const d = step / 24, hue = d < .5 ? lerp(200, 226, d * 2) : lerp(226, 274, d * 2 - 1);
      this.tint = [C.floor, C.slabs, C.strip].map((p, i) => { const c = canvasOf(p.width, p.height), x = c.getContext('2d'); x.drawImage(p, 0, 0); x.globalCompositeOperation = 'color'; x.globalAlpha = .82; x.fillStyle = `hsl(${hue},84%,56%)`; x.fillRect(0, 0, c.width, c.height); if (i) { x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(p, 0, 0); } return c; });
      this.air = d < .5 ? [40, 130, 230] : [Math.round(lerp(60, 140, d * 2 - 1)), Math.round(lerp(110, 60, d * 2 - 1)), 235];
    }
    const [floor, slabs, strip] = this.tint, t = still ? 3 : now, blaze = clamp(1 - sinceCrack / 2), {hor, F, R, ry, cx} = C, rowY = z => hor + F / z;
    g.drawImage(floor, 0, 0, W, H); g.save(); g.globalCompositeOperation = 'lighter';
    const slide = mod(t * .11, GAP);   // the floor comes towards you, slowly
    for (let k = 1; k < 34; k++) { const z = k * GAP + .3 - slide, y = rowY(z); if (y > H + 20) continue; const thick = F / (z * z) * .007, hgt = Math.max(1.1, thick) * 11; g.globalAlpha = Math.min(1, Math.exp(-z / 6.5) * Math.min(1, (thick / 1.1) ** .5) * (.85 + .8 * blaze)) * sstep(13.4, 11, z); g.drawImage(strip, -W * .25, y - hgt / 2, W * 1.5, hgt); }
    // light runs away down the floor's lines
    if (!still) for (let k = 0; k < 9; k++) { const p = mod(t * (.05 + .05 * hash(k, 1, 5)) + hash(k, 2, 5)), z = .7 + 9 * p * p, lane = Math.round((hash(k, 3, 5 + Math.floor(t * .07 + k)) - .5) * 9), x = cx + F * lane * GAP / z, y = rowY(z), a = Math.sin(p * Math.PI); glow(g, x, y, 30 / z + 3, this.air, .55 * a, 12 / z + 2); glow(g, x, y, 7 / z + 1.2, [215, 240, 255], .8 * a, 4 / z + 1); }
    if (blaze > 0) glow(g, cx, hor, W * .9, this.air, .3 * blaze ** 2, H * .16);
    // a light goes round the standing ring, and its twin in the floor
    if (!still) for (let k = 0; k < 16; k++) { const a = t * .32 - k * .05, x = cx + Math.cos(a) * R, y = ry + Math.sin(a) * R; if (y < hor) { glow(g, x, y, 13 - k * .5, this.air, .34 * (1 - k / 16)); if (k < 5) glow(g, x, y, 3.4, [225, 245, 255], .5 * (1 - k / 5)); glow(g, x, 2 * hor - y, 10, this.air, .12 * (1 - k / 16)); } }
    glow(g, cx, hor, W * .7, this.air, .2 + (still ? 0 : .05 * Math.sin(t * .4)), H * .035); g.restore(); g.drawImage(slabs, 0, 0, W, H);
  },

  still(g, {X, Y, cs, n, x0, y0, tiles, links, s}) {
    const P = this.pic, cx = x0 + n * cs / 2, cy = y0 + n * cs / 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = cs * .5 * D; g.shadowOffsetY = cs * .18 * D; g.fillStyle = '#030506'; g.fillRect(cx - (n / 2 + .4) * cs, cy - (n / 2 + .25) * cs, (n + .8) * cs, (n + .5) * cs); g.restore();
    put(g, this.fitted.box, cx, cy, cs); tiles.forEach((t, i) => put(g, P.socket, X(i), Y(i), cs));
    // one long reflection across the whole slab
    g.save(); g.globalCompositeOperation = 'source-atop'; const f = g.createLinearGradient(x0 - cs, y0 - cs, x0 + n * cs, y0 + n * cs); f.addColorStop(0, 'rgba(150,225,245,.17)'); f.addColorStop(.34, 'rgba(150,225,245,.05)'); f.addColorStop(.4, 'rgba(150,225,245,0)'); f.addColorStop(.75, 'rgba(60,150,190,0)'); f.addColorStop(1, 'rgba(60,150,190,.1)'); g.fillStyle = f; g.fillRect(x0 - cs, y0 - cs, (n + 2) * cs, (n + 2) * cs); g.restore();
    tiles.forEach((t, i) => { if (t.busy) return; if (!t.kind) { put(g, P.pit, X(i), Y(i), cs); return; } put(g, P.under, X(i), Y(i) + cs * .01, cs); this.rotor(g, t, X(i), Y(i), cs); this.latches(g, X(i), Y(i), cs, 0); });
    for (const l of links) this.bridge(g, l, x0 + l.x * cs, y0 + l.y * cs, cs);
    put(g, P.gate, x0 - .34 * cs, y0 + (s.grid.r0 + .5) * cs, cs); put(g, P.beacon, x0 + (n + .33) * cs, y0 + (s.grid.r1 + .5) * cs, cs);
    g.save(); g.font = `400 ${cs * .145}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(176,226,238,.8)'; g.shadowColor = '#1c9cc4'; g.shadowBlur = cs * .1 * D; g.fillText((n > 4 ? 'TESSIER-ASHPOOL' : 'T-A').split('').join('\u2009\u200a'), cx, y0 - .265 * cs); g.restore();
  },
  key: t => t.kind + (t.v < .5 ? 1 : 0),
  rotor(g, t, x, y, cs, scale = 1) {
    const set = this.pic.rotor[this.key(t)], u = t.part ? turning(t.part) : 0, q = t.rot % 4, rot = (t.rot + u) * Math.PI / 2; put(g, set[q], x, y, cs, {rot, scale}); if (u > 0) put(g, set[(q + 1) % 4], x, y, cs, {rot, scale, a: u}); put(g, this.pic.gloss, x, y, cs, {scale, add: true});
  },
  latches(g, x, y, cs, open) { for (let k = 0; k < 4; k++) { const a = (k + .5) * Math.PI / 2, r = (.462 + .05 * open) * cs; put(g, this.pic.latch[k], x + Math.cos(a) * r, y + Math.sin(a) * r, cs); } },
  bridge(g, l, x, y, cs) { if (l.shut <= 0) return; const u = l.shut * l.shut * (3 - 2 * l.shut); put(g, this.pic.bridge[l.across ? 0 : 1], x, y, cs, {rot: l.across ? 0 : Math.PI / 2, a: u, scale: lerp(.6, 1, u)}); },

  live(g, v, dt) {
    const {X, Y, cs, n, x0, y0, tiles, links, lit, s, now, still, coreGlow, sinceLost, sinceCrack} = v, P = this.pic, jx = x0 - .34 * cs, jy = y0 + (s.grid.r0 + .5) * cs, vx = x0 + (n + .33) * cs, vy = y0 + (s.grid.r1 + .5) * cs;
    const dying = s.end ? clamp(1 - sinceLost / 1.1) * (hash(Math.floor(now * 22), 1, 1) > .4 ? 1 : .2) : 1, surge = clamp(1 - sinceCrack / 1.3), add = f => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
    if (!this.came || this.cameFor !== s.grid.number) { this.came = tiles.map(() => -9); this.cameFor = s.grid.number; }
    // light climbs the shafts at the sides
    if (!still) add(() => { for (let k = 0; k < 6; k++) { const left = k % 2, x = left ? x0 - .33 * cs : x0 + (n + .33) * cs, p = mod(now * (.07 + .03 * hash(k, 1, 3)) + hash(k, 2, 3)), y = y0 + n * cs * (left ? 1 - p : p); if (Math.abs(y - (left ? jy : vy)) < cs * .62) continue; glow(g, x, y, cs * .09, CYAN, .75 * Math.sin(p * Math.PI), cs * .42); } });
    // the live rotors: lit glass, an amber ring lamp that beats as the current passes
    const order = new Map(); for (const [i, o] of lit) order.set(i, o.parent >= 0 ? order.get(o.parent) + 1 : 0);
    tiles.forEach((t, i) => {
      if (t.lit < .05) this.came[i] = now; if (t.lit <= 0 || !t.kind || t.busy) return; const flash = still ? 0 : Math.exp(-(now - this.came[i]) * 5) * t.lit, rot = t.rot % 4 * Math.PI / 2, a = t.lit * dying, w = still ? .4 : Math.max(0, 1 - mod(now * (4 + 7 * surge) - (order.get(i) || 0), surge > 0 ? 3 : 7) / 2.2) ** 2;
      put(g, P.lamp[this.key(t)], X(i), Y(i), cs, {rot, a: a * (.8 + .2 * w), add: true}); put(g, P['spill' + t.kind], X(i), Y(i), cs, {rot, a: a * (.4 + .1 * w + .2 * surge), add: true}); put(g, P.ringA, X(i), Y(i), cs, {a: a * clamp(.22 + .45 * w + .6 * flash + .3 * surge), add: true});
    });
    // the start: a ring that always burns
    const beat = still ? .85 : .84 + .16 * Math.sin(now * 2.2); put(g, P.gateLit, jx, jy, cs, {a: .8 * beat * dying, add: true}); put(g, P.halo, jx, jy, cs, {a: beat * dying}); add(() => { glow(g, jx, jy, cs * .5, AMB, .3 * beat * dying); if (!still) { const a = now * 2; glow(g, jx + Math.cos(a) * cs * .17, jy + Math.sin(a) * cs * .17, cs * .09, PALE, .9 * dying); } });
    this.line(g, v, dying, surge);
    // where a rotor has just locked: its ring flashes and runs outwards
    if (!still) tiles.forEach((t, i) => { const u = (now - t.at) / .42; if (t.kind && !t.busy && u < 1) { put(g, P.ringC, X(i), Y(i), cs, {a: (1 - u) ** 1.5, add: true}); put(g, P.ringC, X(i), Y(i), cs, {a: .5 * (1 - u) ** 2, scale: 1 + .22 * u, add: true}); } });
    this.beacon(g, v, vx, vy, dying, surge); this.pyramids(g, v, dt); this.cages(g, v);
    // rotors being turned: unlatched, sunk into the slab, a light racing round the socket
    tiles.forEach((t, i) => {
      if (!t.busy) return; const x = X(i), y = Y(i), h = sstep(0, 1, t.lift), u = t.part ? turning(t.part) : 0; put(g, P.ringC, x, y, cs, {a: .75 * h, add: true}); this.rotor(g, t, x, y, cs, 1 - .085 * h); put(g, P.deep, x, y, cs, {a: .75 * h});
      const a = (t.rot + u) * Math.PI; put(g, P.comet, x, y, cs, {rot: a, a: h, add: true}); put(g, P.comet, x, y, cs, {rot: a + Math.PI, a: h, add: true}); this.latches(g, x, y, cs, h);
    });
    if (surge > 0 && !still) add(() => { g.beginPath(); g.rect(x0 - .69 * cs, y0 - .5 * cs, (n + 1.38) * cs, (n + 1) * cs); g.clip(); tiles.forEach((t, i) => { const d = Math.hypot(X(i) - vx, Y(i) - vy) / cs / (n + 1), u = sinceCrack / .75 - d; if (t.kind && !lit.has(i) && u > 0 && u < .6) put(g, P.ringC, X(i), Y(i), cs, {a: Math.sin(u / .6 * Math.PI), scale: 1.02, add: true}); }); });
  },
  /* The light in the prisms: amber through the glass, a pale ridge, a little of it in the air. It stops at the rim when nothing joins. */
  line(g, v, dying, surge) {
    const {cs, x0, y0, s, n, coreGlow, X, Y, lit, links} = v; if (!lit.size || dying <= 0) return;
    const open = new Set(), jy = y0 + (s.grid.r0 + .5) * cs, vy = y0 + (s.grid.r1 + .5) * cs, p = new Path2D(), draw = r => r.forEach((c, i) => i ? p.lineTo(...c) : p.moveTo(...c)); for (const l of links) if (l.shut < 1) { open.add(l.a + ',' + (l.across ? 2 : 4)); open.add(l.b + ',' + (l.across ? 8 : 1)); }
    draw([[x0 - .13 * cs, jy], [x0, jy]]); if (coreGlow > 0) draw([[x0 + n * cs, vy], [x0 + (n + .09) * cs, vy]]);
    for (const [i, o] of lit) { if (o.p <= 0) continue; const outs = sides(o.m).filter(b => b !== o.from);
      for (const b of outs) { const w = way(o.from, b, outs.length > 1), end = o.p * (w.length - 1), lim = open.has(i + ',' + b) ? RIM : .5, r = []; for (let k = 0; k <= Math.ceil(end); k++) { const f = Math.min(1, end - k + 1), q = w[k], z = w[Math.max(0, k - 1)]; let x = lerp(z[0], q[0], f), y = lerp(z[1], q[1], f); if (k > w.length / 2) { x = clamp(x, -lim, lim); y = clamp(y, -lim, lim); } r.push([X(i) + x * cs, Y(i) + y * cs]); } draw(r); } }
    const line = (w, c, a) => { g.lineWidth = w * cs; g.strokeStyle = rgba(c, clamp(a * dying)); g.stroke(p); }; g.save(); g.lineCap = 'butt'; g.lineJoin = 'miter';
    line(.126, [150, 58, 0], .95); line(.108, [232, 104, 4], 1); line(.074, [255, 150, 26], 1); line(.044, [255, 192, 84], .9); line(.02, [255, 240, 200], 1);
    g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; for (const [w, a] of [[.44, .045], [.31, .07], [.2, .1]]) line(w * (1 + .4 * surge), AMB, a * (1 + surge)); g.restore();
  },
  /* The finish: a lens that turns, pale cyan while it waits, amber when the line arrives. */
  beacon(g, {cs, x0, y0, n, now, still, coreGlow, sinceCrack}, x, y, dying, surge) {
    const P = this.pic, a = this.turn = still ? .6 : (this.turn || 0) + (.012 + .05 * coreGlow + .09 * surge), on = coreGlow * dying; g.save(); g.beginPath(); g.rect(x0 - .69 * cs, y0 - .5 * cs, (n + 1.38) * cs, (n + 1) * cs); g.clip();
    put(g, P.beamC, x, y, cs, {rot: a, scale: .2, a: .8 * (1 - on), add: true}); if (on > 0) { put(g, P.beaconLit, x, y, cs, {a: on, add: true}); put(g, P.beamA, x, y, cs, {rot: a, scale: .34 + 1.5 * surge, a: on * (.75 - .25 * surge), add: true}); } g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * .17, CYAN, .55 * (1 - on)); glow(g, x, y, cs * (.6 + .4 * surge), AMB, .5 * on); glow(g, x, y, cs * .2, [255, 190, 90], .8 * on); glow(g, x, y, cs * .09, PALE, on); g.restore();
  },
  /* Black ICE: it turns slowly, and faster and higher as it arms. */
  pyramids(g, {tiles, X, Y, cs, s, now, still, sinceArmed, sinceLost}, dt) {
    const P = this.pic, arming = s.arming > 0, power = arming ? 1 - sec(s.arming) / T.blackArm : 0, beat = still ? .6 : .5 + .5 * Math.sin(now * (arming ? 13 : 1.9)), lost = s.end ? clamp(1 - sinceLost / 1.5) : 0, hot = clamp(.55 + .2 * beat + (arming ? .25 : 0) + clamp(1 - sinceArmed / .5) * .4 + lost); this.spin = still ? .25 : (this.spin || 0) + dt * (.28 + 3.4 * power + 5 * lost);
    tiles.forEach((t, i) => {
      if (t.kind) return; const x = X(i), y = Y(i), q = Math.PI / 2 / STEPS, a = this.spin * (i % 2 ? 1 : -1) + i, k = Math.floor(a / q), u = a / q - k, up = (still ? 0 : .012 * Math.sin(now * 1.3 + i)) + .03 * power, sc = 1 + 2 * up + .1 * lost;
      put(g, P.pitRed, x, y, cs, {a: hot, add: true}); put(g, P.pyrShade, x + cs * .02, y + cs * (.04 + up), cs, {a: .9});
      put(g, P.pyr[mod(k, STEPS)], x, y - up * cs, cs, {rot: u * q, scale: sc}); put(g, P.pyr[mod(k + 1, STEPS)], x, y - up * cs, cs, {rot: (u - 1) * q, scale: sc, a: u});
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, cs * (.6 + .2 * power), [215, 0, 4], (.03 + .3 * power + .3 * lost) * hot); glow(g, x, y - up * cs, cs * .1, RED, .6 * hot); g.restore();
    });
  },
  /* Locked ICE: the cage. Its panes fold in, tremble while held and scatter. */
  cages(g, v) {
    const {tiles, X, Y, cs, s, now, still} = v, P = this.pic, parts = (x, y, u, a) => { for (let k = 0; k < 8; k++) { const an = k * TAU / 8, d = .31 + u * (.5 + .5 * hash(k, 4, 4)); put(g, P.pane, x + Math.cos(an) * d * cs, y + Math.sin(an) * d * cs, cs, {rot: an + (hash(k, 5, 4) - .5) * 2.2 * u, scale: 1 - .45 * u, a}); } put(g, P.lid, x, y, cs, {scale: 1 + .8 * u, a: a * (1 - u)}); };
    tiles.forEach((t, i) => {
      const x = X(i), y = Y(i), held = v.held(i), lock = s.grid.cells[i].lock;
      if (lock) {
        const u = still ? 1 : clamp((now - t.lockAt) / .32); if (u < 1) { parts(x, y, (1 - u) ** 2, u); return; }
        const j = held && !still ? (hash(Math.floor(now * 40), i, 1) - .5) * cs * .03 * held : 0, flick = still ? 1 : held ? (hash(Math.floor(now * 30), i, 2) < held * .55 ? .4 : 1) : .93 + .07 * Math.sin(now * 2.1 + i);
        put(g, P.cage, x + j, y, cs, {a: flick}); if (held) put(g, P.cageHot, x + j, y, cs, {a: held * flick, add: true});
        if (!still) { g.save(); g.globalCompositeOperation = 'lighter'; const a = now * .9 + i, k = Math.floor(mod(a, 8)), f = mod(a, 1), an = (k + .5) * TAU / 8, r = lerp(.2, .465, f) * cs; glow(g, x + Math.cos(an) * r, y + Math.sin(an) * r, cs * .1, [220, 248, 255], .8 * Math.sin(f * Math.PI)); g.restore(); }
      } else if (!still && now - t.brokeAt < .5) { const u = (now - t.brokeAt) / .5; parts(x, y, 1 - (1 - u) ** 2, (1 - u) ** 1.4); }
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const c = s.breakers ? ICE : [235, 240, 245]; for (let k = 0; k < 8; k++) { const f = clamp(held * 8 - k), a0 = -Math.PI / 2 + k * TAU / 8 + .06; for (const [w, a] of [[.17, .14], [.1, .3], [.045, 1]]) { g.lineWidth = cs * w; g.strokeStyle = rgba(c, a * (f > 0 ? 1 : .16)); g.beginPath(); g.arc(x, y, cs * .7, a0, a0 + (f > 0 ? f : 1) * (TAU / 8 - .12)); g.stroke(); } } g.restore(); }
    });
  },

  hud(g, {W, s, y0, n, cs, words, now, still}) {
    const cx = W / 2, left = sec(s.clock), low = left <= T.beatFrom, U = this.U, w = W - 12 - .84 * U - 10, x = cx - w / 2, y = 32 - .37 * U; put(g, this.fitted.gauge, cx, 32, U); g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(this.fitted.sheen, 0, 6); g.restore();
    const c = low ? [235, 245, 250] : CYAN, k = low && !still ? .6 + .4 * Math.sin(now * 9) : 1, len = Math.max(3, w * left / T.clockMax);   // low: white, as amber is the line's
    g.save(); g.globalCompositeOperation = 'lighter'; g.beginPath(); g.rect(x, y - 5, w, 10); g.clip(); const f = g.createLinearGradient(x, 0, x + len, 0); f.addColorStop(0, rgba(c, .12 * k)); f.addColorStop(1, rgba(c, .9 * k)); g.fillStyle = f; for (const [t, a] of [[8, .28], [5, .45], [2, .9]]) { g.globalAlpha = a; g.fillRect(x, y - t / 2, len, t); } g.globalAlpha = 1; glow(g, x + len, y, 14, c, .8 * k, 7); glow(g, x + len, y, 4, [240, 252, 255], k, 6); g.restore();
    const say = (t, x, y, size, c, halo, wt = 400) => { g.save(); g.font = `${wt} ${size}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.shadowColor = halo; g.shadowBlur = 7 * D; g.fillText(t, x, y); g.restore(); }, ty = 32 + .2 * U + 1;
    say(Math.ceil(left) + ' s', 6 + 1.12 * U, ty, 17, low ? '#fff' : '#d8f6ff', low ? '#fff' : '#1fa8d0'); say('GRID ' + s.grid.number, cx, ty, 14, '#c3d6dd', '#0a3a48');
    for (let i = 0; i < T.breakersMax; i++) put(g, this.pic.pick, W - 6 - 1.12 * U + (i - 1) * 18, ty, 48, {a: i < s.breakers ? 1 : .16});
    const my = y0 + (n + .5) * cs + 20, tell = (t, y, size, c) => { say(t, cx, y, size, c, '#000', 600); say(t, cx, y, size, c, '#000', 600); };
    if (s.end) { tell('BURNED BY BLACK ICE', my, 16, '#ff7466'); tell('Tap to try this grid again', my + 21, 13, '#d3e4ea'); } else if (s.mode === 'card') { say(words, cx, my, 17, '#fff', '#000', 600); say(words, cx, my, 17, '#fff', '#ff9a20', 600); } else if (s.arming > 0) tell('BLACK ICE ARMING', my, 15, '#ff6654');
  },

  landed(i, {X, Y, cs}) { for (let k = 0; k < 4; k++) { const a = (k + .5) * Math.PI / 2; spray(X(i) + Math.cos(a) * cs * .46, Y(i) + Math.sin(a) * cs * .46, 2, {speed: 60, col: CYAN, life: .2, size: .6, dir: a, fan: 1.2, fall: 0}); } },
  joined(l, {x0, y0, cs, lit}) { if (lit.has(l.a) && lit.has(l.b) || l.a === -1 && lit.has(l.b)) for (const s of [0, Math.PI]) spray(x0 + l.x * cs, y0 + l.y * cs, 4, {speed: 120, col: [255, 170, 70], life: .26, size: .8, dir: s + (l.across ? Math.PI / 2 : 0), fan: .7, fall: 0}); },
  crept(i, {X, Y, cs}) { spray(X(i), Y(i), 12, {speed: 120, col: ICE, life: .35, fall: 0}); },
  broke(i, {X, Y, cs}) { spray(X(i), Y(i), 34, {speed: 230, col: ICE, life: .5, fall: 0}); },
  cracked({x0, y0, n, cs, s, lit, X, Y}) { spray(x0 + (n + .33) * cs, y0 + (s.grid.r1 + .5) * cs, 40, {speed: 260, col: [255, 176, 70], life: .8, fall: 0}); for (const i of lit.keys()) spray(X(i), Y(i), 3, {speed: 80, col: [255, 160, 50], life: .5, fall: 0}); },
  burned({tiles, X, Y}) { tiles.forEach((t, i) => { if (!t.kind) spray(X(i), Y(i), 46, {speed: 280, col: [255, 50, 34], life: .8, size: 1.2, fall: 0}); }); },
};
