/* PROTOTYPE, throwaway: the HUD of README 10.13 in two styles, drawn on a plain canvas over the game's own (style 0: today's HUD).
   A: carved stone and worn gold, painted by the frame's painter. B: sand and soft light, no solid plates. */
import * as S from './sim/index.js';
import * as W from './scenes/text.js';
import {C as LOOK} from './tuning.js';
import {COL, SPICE, mix} from './scenes/look.js';
import {hudScene as today, status} from './scenes/hud.js';
import {cl, sm, fbm, stuff, painter} from './scenes/ledge.js';

export const P = {style: 'A', meter: 'bars', loud: false, bestAt: -1e9, icon: 'rider', size: 23, labels: false};
const SERIF = "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif", SANS = 'system-ui,-apple-system,Roboto,sans-serif', TAU = Math.PI * 2;
const rgba = (c, a = 1) => `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${a})`;
const hex = (r, g, b) => (r << 16) | (g << 8) | b;
const AMBER = hex(255, 194, 104), HOT = hex(255, 112, 34), CREAM = hex(251, 233, 200), SILVER = hex(222, 230, 250), GOLD = hex(255, 206, 120), SMOKE = hex(34, 18, 10);
const RES = 2;
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

/* ---- stone, painted once, by day and at night: a shape(x, y) gives how deep inside it a place is (CSS pixels) ---- */
const m = stuff(1), lerp = (c, to, f) => { if (f > 0) for (let i = 0; i < 6; i++) c[i] += (to[i] - c[i]) * f; };
const box = (w, h, r, cx, cy) => (x, y) => { const qx = Math.abs(x - cx) - w / 2 + r, qy = Math.abs(y - cy) - h / 2 + r; return r - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0); };
const disc = (r, cx, cy) => (x, y) => r - Math.hypot(x - cx, y - cy);
function stone(w, h, shape, {groove, gold, rough = 1, hollow = 0, smooth = 0, open = 0} = {}) {
  const at = (x, y, o) => {
    const f = fbm(x * 0.6 + 3, y * 0.6), n = fbm(x * 0.13 + 5, y * 0.13), d = shape(x, y) + (fbm(x * 0.17, y * 0.17 + 4) - 0.5) * 2.6 * rough;
    o.a = sm(-0.5, 0.7, d); o.dust = 0; o.flat = 0; o.shine = 0; o.h = 0;
    for (let i = 0; i < 6; i++) o.c[i] = m.rock[i];
    if (o.a <= 0) return;
    lerp(o.c, m.dark, (0.15 + 0.4 * sm(0.35, 0.75, n)) * (1 - smooth * 0.6));
    o.h = 4.2 * sm(0, 5 + smooth * 12, d) + (n * 3.4 + f * 0.7) * (1 - smooth * 0.8);
    if (smooth) { const q = cl(1 - d / 19); o.h = 15 * Math.sqrt(Math.max(0, 1 - q * q)) + n * 1.2; for (let i = 0; i < 6; i++) o.c[i] += ((i < 3 ? [196, 160, 122] : [140, 146, 184])[i % 3] - o.c[i]) * 0.75; o.shine = 0.25; }
    if (hollow) { const k = sm(hollow, hollow + 4, d); o.h -= 2.2 * k; lerp(o.c, m.dark, 0.45 * k); }
    if (groove) { const k = sm(-0.8, 1.6, groove(x, y)); o.h = o.h * (1 - k) - 1.5 * k; for (let i = 0; i < 6; i++) o.c[i] += ((i < 3 ? [30, 17, 10] : [22, 20, 34])[i % 3] - o.c[i]) * 0.9 * k; }
    if (gold) {
      const k = sm(gold[1] / 2 + 0.6, gold[1] / 2 - 0.5, Math.abs(d - gold[0])), worn = 1 - 0.55 * sm(0.5, 0.72, f);
      o.h += 1.6 * k; o.shine = 0.7 * k * worn; for (let i = 0; i < 6; i++) o.c[i] += (m.gold[i] - o.c[i]) * k * worn;
      if (open) o.a *= k;
    }
  };
  const p = painter({at, m, W: Math.ceil(w * RES), H: Math.ceil(h * RES), res: RES}); while (p.step()) { /* all rows */ }
  const pic = k => { const c = canvasOf(w * RES, h * RES); c.getContext('2d').putImageData(new ImageData(p.out[k], c.width, c.height), 0, 0); return c; };
  return {w, h, day: pic('day'), night: pic('night')};
}
const plates = {}, plate = w => plates[w] ||= stone(w, 28, box(w - 4, 24, 8, w / 2, 14), {hollow: 4});
const lazy = make => { let v; return () => v || (v = make()); };
const MW = 164, MH = 28;
const pics = {
  meter: lazy(() => stone(MW + 4, MH + 4, box(MW, MH, 9, MW / 2 + 2, MH / 2 + 2), {groove: box(MW - 13, MH - 12, 6, MW / 2 + 2, MH / 2 + 2)})),
  badge: lazy(() => stone(38, 38, (x, y) => { const a = Math.abs(x - 19), b = Math.abs(y - 19); return 17 - Math.max(a, b, (a + b) * Math.SQRT1_2); }, {gold: [3.4, 2.2], rough: 0.4, hollow: 6})),
  ringB: lazy(() => stone(38, 38, disc(17, 19, 19), {gold: [2.6, 2.4], rough: 0.5, open: 1})),
  button: lazy(() => stone(62, 62, disc(28, 31, 31), {gold: [4, 1.8], rough: 0.7, hollow: 7})),
  thumb: lazy(() => stone(44, 44, disc(19, 22, 22), {rough: 0.3, smooth: 1})),
};

/* A ring of loose sand grains, lit and shaded, so it shows on sand by day and at night. */
const rings = {};
function sandRing(R, wide, count, soft, size = 1.5) {
  return rings[[R, wide, count]] ||= (() => {
    const M = R + wide * 3 + 4, c = canvasOf(M * 2 * RES, M * 2 * RES), x = c.getContext('2d'); x.scale(RES, RES); x.translate(M, M);
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = () => rnd() + rnd() + rnd() - 1.5;
    if (soft) for (const [dr, col, a] of [[wide * 0.7, SMOKE, 0.34], [-wide * 0.5, hex(255, 240, 212), 0.5]]) {
      const g = x.createRadialGradient(0, 0, R + dr - wide * 1.7, 0, 0, R + dr + wide * 1.7); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, M, 0, TAU); x.fill();
    }
    for (let i = 0; i < count; i++) {
      const a = rnd() * TAU, r = R + gauss() * wide, px = Math.cos(a) * r, py = Math.sin(a) * r, s = size * (0.45 + 0.55 * rnd());
      x.fillStyle = rgba(SMOKE, 0.45); x.beginPath(); x.arc(px + 0.6, py + 0.7, s, 0, TAU); x.fill();
      x.fillStyle = rgba(mix(hex(255, 238, 205), hex(214, 156, 92), rnd()), 0.95); x.beginPath(); x.arc(px, py, s, 0, TAU); x.fill();
    }
    return {c, M};
  })();
}

export function hudScene(Phaser, view) {
  return class ProtoHud extends today(Phaser, view) {
    create() {
      this.cv = document.createElement('canvas'); this.cv.id = 'hud2';
      document.querySelector('#gCanvas').after(this.cv);
      this.x = this.cv.getContext('2d'); this.words = ''; this.old = null; this.wordsAt = 0; this.land = null; this.held = false; this.hot = 0; this.phase = 0; this.last = 0;
      this.events.once('destroy', () => this.cv.remove());
      super.create();
    }

    update() {
      const s = view.get(), W1 = this.w, H1 = this.h, k = Math.min(3, devicePixelRatio || 1), cv = this.cv, x = this.x;
      if (P.loud && !s.ride) s.noise = 1;
      if (cv.width !== Math.round(W1 * k) || cv.height !== Math.round(H1 * k)) { cv.width = Math.round(W1 * k); cv.height = Math.round(H1 * k); }
      x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W1, H1);
      const plain = P.style === '0';
      for (const o of [this.g, this.gTop, this.statusText, this.levelText]) o.setVisible(plain);
      if (plain) return super.update();
      this.labels.forEach(l => l.setVisible(false));
      const now = performance.now() / 1000, dt = Math.min(0.1, now - this.last); this.last = now;
      const A = P.style === 'A', still = view.reducedMotion, dark = view.dark || 0, [f0, f1] = LOOK.hudUnder, band = cl((view.storm.front - f0) / (f1 - f0));
      const e = {s, x, w: W1, h: H1, now, dt, A, still, dark, pale: Math.max(dark, band)};
      this.haze(e); this.meter(e); this.level(e); if (P.style === 'C') this.buttons2(e); else this.buttons(e); this.stick(e);
    }

    pic(x, p, cx, cy, dark, a = 1) {
      x.globalAlpha = a; x.drawImage(p.day, cx - p.w / 2, cy - p.h / 2, p.w, p.h);
      if (dark > 0) { x.globalAlpha = a * dark; x.drawImage(p.night, cx - p.w / 2, cy - p.h / 2, p.w, p.h); }
      x.globalAlpha = 1;
    }
    glow(x, cx, cy, rx, ry, c, a, mid = 0.45) {
      if (a <= 0) return;
      x.save(); x.translate(cx, cy); x.scale(rx, ry);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba(c, a)); g.addColorStop(mid, rgba(c, a * 0.55)); g.addColorStop(1, rgba(c, 0));
      x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
    }
    pill(x, l, t, w, h) { x.beginPath(); x.roundRect(l, t, Math.max(0, w), h, Math.min(h, Math.max(0, w)) / 2); }
    /* Words on the sand: dark by day, pale at night and under the storm, with a soft halo of the other. */
    ink({pale}) { return [mix(COL.ink, COL.hudNight, pale), mix(hex(255, 238, 206), hex(16, 12, 20), pale)]; }
    text(x, t, px, py, font, fill, halo, align = 'left', a = 1) {
      x.font = font; x.textAlign = align; x.textBaseline = 'middle'; x.globalAlpha = a;
      if (halo != null) { x.shadowColor = rgba(halo, 0.9); x.shadowBlur = 5 * x.getTransform().a; x.fillStyle = fill; x.fillText(t, px, py); x.fillText(t, px, py); x.shadowBlur = 0; x.shadowColor = 'transparent'; }
      x.fillStyle = fill; x.fillText(t, px, py); x.globalAlpha = 1;
    }

    haze({s, x, w, h, still}) {
      const v = S.visionDepth(s); if (v <= 0) return;
      const a = 0.34 * v * (still ? 1 : 0.85 + 0.15 * Math.sin(s.vision.t * 3)), b = Math.min(w, h) * 0.18;
      for (const [x0, y0, x1, y1] of [[0, 0, 0, b], [0, h, 0, h - b], [0, 0, b, 0], [w, 0, w - b, 0]]) {
        const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, rgba(COL.haze, a)); g.addColorStop(1, rgba(COL.haze, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h);
      }
    }

    meter(e) {
      const {s, x, A, still, now, dt, dark} = e, l = 10, t = 17, cy = t + MH / 2, heard = S.hearAt(s), loud = s.noise > heard, bars = P.meter === 'bars';
      this.hot = loud ? Math.min(1, this.hot + dt * 6) : Math.max(0, this.hot - dt * 3);
      this.phase += dt * (3 + 8 * s.noise);
      const gl = l + 9, gw = MW - 18, hot = this.hot, col = mix(AMBER, HOT, hot), at = f => gl + gw * f;
      if (hot > 0) this.glow(x, l + MW / 2, cy, MW * 0.66, 38, HOT, 0.75 * hot, 0.6);
      if (A) this.pic(x, pics.meter(), l + MW / 2, cy, dark);
      else { x.save(); x.filter = 'none'; x.shadowColor = rgba(SMOKE, 0.75); x.shadowBlur = 9 * x.getTransform().a; x.fillStyle = rgba(SMOKE, 0.5); this.pill(x, l + 5, cy - 8, MW - 10, 16); x.fill(); x.restore(); }
      if (bars) {
        const N = 25, step = gw / N;
        for (let i = 0; i < N; i++) {
          const on = cl(s.noise * N - i), wave = still ? 0.55 + 0.45 * Math.abs(Math.sin(i * 1.7)) : 0.35 + 0.65 * Math.abs(Math.sin(i * 0.75 - this.phase) * Math.cos(i * 0.31 + this.phase * 0.45));
          const hh = 3 + on * 13 * wave * (0.45 + 0.55 * s.noise), bx = gl + (i + 0.5) * step;
          x.fillStyle = on > 0 ? rgba(mix(col, 0xffffff, 0.12), 0.35 + 0.65 * on) : rgba(CREAM, 0.3);
          if (on > 0 && !A) { x.shadowColor = rgba(col, 0.9); x.shadowBlur = 5 * x.getTransform().a; }
          this.pill(x, bx - 1.7, cy - hh / 2, 3.4, hh); x.fill(); x.shadowBlur = 0;
        }
      } else {
        const fw = gw * s.noise, hh = A ? 11 : 9;
        if (!A) { x.fillStyle = rgba(CREAM, 0.16); this.pill(x, gl, cy - hh / 2, gw, hh); x.fill(); }
        if (fw > 1) {
          const g = x.createLinearGradient(0, cy - hh / 2, 0, cy + hh / 2); g.addColorStop(0, rgba(mix(col, 0xffffff, 0.45))); g.addColorStop(0.45, rgba(col)); g.addColorStop(1, rgba(mix(col, SMOKE, 0.35)));
          x.save(); x.shadowColor = rgba(col, 0.8); x.shadowBlur = (A ? 4 : 8) * x.getTransform().a; x.fillStyle = g; this.pill(x, gl, cy - hh / 2, fw, hh); x.fill(); x.restore();
        }
      }
      // where the worm hears you: a fine notch across the meter under a small worm's head
      const mx = at(heard), g = x.createLinearGradient(0, cy - 13, 0, cy + 11); g.addColorStop(0, rgba(CREAM)); g.addColorStop(1, rgba(CREAM, 0.55));
      x.fillStyle = rgba(SMOKE, 0.75); this.pill(x, mx - 1.8, cy - 12, 3.6, 23); x.fill(); x.fillStyle = g; this.pill(x, mx - 0.8, cy - 11.5, 1.6, 22); x.fill();
      this.head(x, mx, t - 1, 8, hot);
      // the line under it: a soft fade, the warning at once
      let words = status(s); if (words === W.STATUS.quiet && s.level > 2) words = '';
      if (words !== this.words) { this.old = words === W.STATUS.loud ? null : this.words; this.words = words; this.wordsAt = now; }
      const f = words === W.STATUS.loud || still ? 1 : cl((now - this.wordsAt) / 0.35), [ink, halo] = this.ink(e), font = `600 12.5px ${SANS}`;
      if (this.old && f < 1) this.text(x, this.old, l + 3, t + MH + 12, font, rgba(ink), halo, 'left', 1 - f);
      if (words) this.text(x, words, l + 3, t + MH + 12, font, rgba(ink), halo, 'left', f);
    }

    /* The worm's head seen from above, its round mouth toward the meter; it glows while the worm hears you. */
    head(x, cx, cy, r, hot = 0, night = 0) {
      this.glow(x, cx + 0.8, cy + 1.4, r * 1.5, r * 1.5, SMOKE, 0.7);
      const g = x.createRadialGradient(cx - r * 0.4, cy - r * 0.5, r * 0.1, cx, cy, r); g.addColorStop(0, rgba(mix(0xf4dcaa, 0xc6c8e6, night))); g.addColorStop(0.6, rgba(mix(0xc09a60, 0x8480a4, night))); g.addColorStop(1, rgba(mix(0x6e4e2c, 0x3a3850, night)));
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
      const q = x.createRadialGradient(cx, cy + r * 0.12, 0, cx, cy + r * 0.12, r * 0.66); q.addColorStop(0, rgba(mix(0x1c0e08, 0xffa040, hot))); q.addColorStop(0.75, rgba(mix(0x2a140c, HOT, hot * 0.8))); q.addColorStop(1, rgba(0x2a140c, 0.2));
      x.fillStyle = q; x.beginPath(); x.arc(cx, cy + r * 0.12, r * 0.66, 0, TAU); x.fill();
      x.fillStyle = rgba(COL.tooth, 0.95);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, c = Math.cos(a), d = Math.sin(a), R = r * 0.64, ox = cx, oy = cy + r * 0.12; x.beginPath(); x.moveTo(ox + c * R - d * r * 0.13, oy + d * R + c * r * 0.13); x.lineTo(ox + c * R + d * r * 0.13, oy + d * R - c * r * 0.13); x.lineTo(ox + c * r * 0.33, oy + d * r * 0.33); x.fill(); }
    }

    level(e) {
      const {s, x, w, A, still, now, dark, pale} = e, target = S.target(s), one = target - s.levelSpice === 1, cy = 27, bx = w - 28;
      if (!one) this.oneAt = null; else if (this.oneAt == null) this.oneAt = now;
      const pulse = one && !still ? 1 + 0.2 * Math.sin(cl((now - this.oneAt) / LOOK.leftPulse) * Math.PI) : 1;
      const right = bx - 23, words = `${s.levelSpice}/${target}`, font = `700 17px ${SERIF}`;
      x.font = font; const tw = x.measureText(words).width, cx = right - tw / 2, gx = right - tw - 11, [ink, halo] = this.ink(e);
      if (A) { const pw = Math.ceil((bx - gx + 16) / 6) * 6; this.pic(x, plate(pw), bx - pw / 2, cy, dark); }
      const rose = A ? SPICE.leftNight : mix(SPICE.leftDay, SPICE.leftNight, pale), base = one ? rose : A ? mix(CREAM, SILVER, dark) : ink;
      if (one) this.glow(x, (gx + right) / 2, cy, 50, 22, hex(255, 110, 120), A ? 0.5 : 0.45);
      const p = still ? 2 : (performance.now() - P.bestAt) / 1100, shining = p < 1;
      let fill = rgba(base);
      if (shining) {
        const a = Math.sin(cl(p) * Math.PI), sx = gx - 14 + (right - gx + 28) * p; this.glow(x, sx, cy, 34, 20, GOLD, 0.95 * a);
        fill = x.createLinearGradient(sx - 20, 0, sx + 20, 0); fill.addColorStop(0, rgba(base)); fill.addColorStop(0.5, rgba(0xfff3c4)); fill.addColorStop(1, rgba(base));
      }
      x.save(); x.translate(cx, cy); x.scale(pulse, pulse); this.text(x, words, 0, 1, font, fill, A ? null : halo, 'center'); x.restore();
      this.gem(x, gx, cy, 6.5 * pulse, one);
      this.pic(x, A ? pics.badge() : pics.ringB(), bx, cy, dark);
      if (A) this.text(x, String(s.level), bx, cy + 1, `700 17px ${SERIF}`, rgba(mix(GOLD, SILVER, dark)), null, 'center');
      else this.text(x, String(s.level), bx, cy + 1, `700 17px ${SERIF}`, rgba(ink), halo, 'center');
      view.counter = {x: cx - 6, y: cy, oneLeft: one};
    }
    gem(x, cx, cy, r, one) {
      this.glow(x, cx, cy, r * 2.1, r * 2.1, one ? hex(255, 130, 130) : SMOKE, one ? 0.95 : 0.45);
      const [d, mid, lit] = SPICE[one ? 'rich' : 'piece'], tri = (pts, c) => { x.fillStyle = rgba(c); x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](cx + a * r, cy + b * r)); x.fill(); };
      const g = x.createLinearGradient(cx - r * 0.7, cy - r, cx + r * 0.7, cy + r); g.addColorStop(0, rgba(lit)); g.addColorStop(0.5, rgba(mid)); g.addColorStop(1, rgba(d));
      x.fillStyle = g; x.beginPath(); x.moveTo(cx, cy - r); x.quadraticCurveTo(cx + r * 0.42, cy - r * 0.42, cx + r * 0.82, cy); x.quadraticCurveTo(cx + r * 0.42, cy + r * 0.42, cx, cy + r); x.quadraticCurveTo(cx - r * 0.42, cy + r * 0.42, cx - r * 0.82, cy); x.quadraticCurveTo(cx - r * 0.42, cy - r * 0.42, cx, cy - r); x.fill();
      this.glow(x, cx - r * 0.22, cy - r * 0.3, r * 0.4, r * 0.4, 0xffffff, 0.8);
    }

    /* Round 2: smaller, a fainter glow, no labels, a new Ride icon. */
    buttons2({s, x, still, dark}) {
      const rock = S.onRock(s);
      for (const b of view.buttons()) {
        const item = b.id === 'water' || b.id === 'device', off = rock && item, r = b.r;
        const beat = item || still ? 0.5 : 0.5 + 0.5 * Math.cos(s.t * 1.5 * TAU);
        if (!off) this.glow(x, b.x, b.y, r * (item ? 1.25 : 1.28 + 0.1 * beat), r * (item ? 1.25 : 1.28 + 0.1 * beat), item ? GOLD : mix(GOLD, HOT, 0.3), item ? 0.38 : 0.3 + 0.35 * beat, 0.78);
        x.globalAlpha = off ? 0.42 : 1;
        const g = x.createRadialGradient(b.x, b.y, r * 0.3, b.x, b.y, r * 1.04); g.addColorStop(0, rgba(SMOKE, 0.62)); g.addColorStop(0.74, rgba(SMOKE, 0.5)); g.addColorStop(1, rgba(SMOKE, 0)); x.fillStyle = g; x.beginPath(); x.arc(b.x, b.y, r * 1.04, 0, TAU); x.fill();
        const q = sandRing(r - 1, 1.1, Math.round(r * 6.5), false, 0.9); x.globalAlpha = off ? 0.3 : 0.8; x.drawImage(q.c, b.x - q.M, b.y - q.M, q.M * 2, q.M * 2);
        x.globalAlpha = off ? 0.42 : 1; x.save(); x.translate(b.x, b.y - (P.labels ? r * 0.2 : 0)); const k = r / 23 * (P.labels ? 0.85 : 1.1); x.scale(k, k);
        if (b.id === 'water') this.flask(x, 0, 1.5); else if (b.id === 'device') this.stake(x, 0, 0.8); else if (b.id === 'dismount') this.getOff(x, dark); else this[P.icon](x, dark);
        x.restore(); x.globalAlpha = 1;
        if (P.labels) this.text(x, W.BUTTONS[b.id], b.x, b.y + r * 0.62, `600 ${b.id === 'dismount' ? 8 : 9.5}px ${SANS}`, rgba(CREAM), hex(24, 12, 8), 'center', off ? 0.6 : 1);
      }
    }
    tube(x, pts, w, dark) {   // a soft round body along a curve, lit from above
      const [a, b, c, d] = pts, path = o => { x.beginPath(); x.moveTo(a[0], a[1] + o); x.bezierCurveTo(b[0], b[1] + o, c[0], c[1] + o, d[0], d[1] + o); };
      x.lineCap = 'round';
      for (const [k, o, day, night] of [[1, 0, 0x7c5a34, 0x4a4868], [0.82, -0.4, 0xb08a54, 0x77749c], [0.52, -1, 0xd8b87c, 0xa3a2c8], [0.22, -1.7, 0xf6e0b0, 0xd0d2ee]]) { x.lineWidth = w * k; x.strokeStyle = rgba(mix(day, night, dark * 0.7)); path(o); x.stroke(); }
    }
    maw(x, cx, cy, r, turn) {
      x.save(); x.translate(cx, cy); x.rotate(turn); x.scale(0.62, 1);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#ff9a3c'); g.addColorStop(0.45, '#7a2c10'); g.addColorStop(0.85, '#1c0d07'); g.addColorStop(1, '#e8cc92'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
      x.fillStyle = '#fff3d8'; for (let i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * TAU); x.beginPath(); x.moveTo(r * 0.9, -r * 0.2); x.lineTo(r * 0.9, r * 0.2); x.lineTo(r * 0.45, 0); x.fill(); x.restore(); }
      x.restore();
    }
    drift(x, y, w) { const g = x.createLinearGradient(0, y - 3, 0, y + 4); g.addColorStop(0, '#f0d49a'); g.addColorStop(1, 'rgba(190,140,80,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, y + 1.5, w, 3.4, 0, 0, TAU); x.fill(); }
    man(x, px, py, k = 1, lean = 0) {   // a small standing figure, its feet at (px, py)
      x.save(); x.translate(px, py); x.rotate(lean); x.scale(k, k); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#f7f1e4'; x.fillStyle = '#f7f1e4';
      x.lineWidth = 2; x.beginPath(); x.moveTo(-2, 0); x.lineTo(-0.4, -5); x.lineTo(2, 0); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(-0.3, -5.4); x.lineTo(0, -8.6); x.stroke(); x.beginPath(); x.arc(0.3, -12, 1.9, 0, TAU); x.fill(); x.restore();
    }
    /* Ride 1: a rider standing on an arched worm, a line to its head. */
    rider(x, dark) {
      this.tube(x, [[-12, 11], [-9, -1], [3, -1], [9, 5]], 9, dark); this.maw(x, 11.2, 7, 4.6, 0.7); this.drift(x, 12.5, 14);
      this.man(x, -3, -1.2, 0.95, -0.12); x.strokeStyle = '#f7f1e4'; x.lineWidth = 1; x.beginPath(); x.moveTo(-3, -9); x.quadraticCurveTo(4, -8, 7, 0.5); x.stroke();
    }
    /* Ride 2: the two hooks that hold a worm. */
    hooks(x) {
      for (const f of [-1, 1]) {
        x.save(); x.scale(f, 1); x.rotate(0.5); x.lineCap = 'round';
        for (const [w, c, o] of [[3.4, '#5a6074', 0], [2.2, '#c2cadb', -0.3], [0.9, '#ffffff', -0.7]]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(o, 13); x.lineTo(o, -7); x.bezierCurveTo(o, -14, 9 + o, -14, 8.5 + o, -6.5); x.stroke(); }
        x.lineWidth = 3.8; x.strokeStyle = '#b07a44'; x.beginPath(); x.moveTo(0, 13); x.lineTo(0, 6.5); x.stroke(); x.restore();
      }
    }
    /* Ride 3: the worm rearing out of the sand, its mouth open. */
    rearing(x, dark) { this.tube(x, [[-8, 13], [-11, -2], [-6, -9], [3, -6]], 11, dark); this.maw(x, 5.4, -4.8, 6.4, 0.45); this.drift(x, 12, 13); }
    /* Ride 4: a leather saddle from the side: the high back, the seat, the horn at the front, the flap and a stirrup. */
    saddle(x) {
      const fill = (y0, y1, stops, draw) => { const g = x.createLinearGradient(-6, y0, 4, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); x.fillStyle = g; x.beginPath(); draw(); x.fill(); };
      x.lineCap = x.lineJoin = 'round';
      // the blanket under it
      fill(-3, 7, ['#e2694a', '#a83a2c'], () => { x.moveTo(-13, -2.5); x.quadraticCurveTo(0, 3, 12.5, -3.5); x.lineTo(13, 3.5); x.quadraticCurveTo(0, 8.5, -13.5, 4.5); x.closePath(); });
      // the stirrup on its strap
      x.strokeStyle = '#8a5228'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(0.5, 4); x.lineTo(0.5, 9); x.stroke();
      for (const [w, c] of [[2.4, '#6d7488'], [1.2, '#f2f5fb']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(0.5, 8.6); x.quadraticCurveTo(-3.6, 10, -3.4, 14); x.lineTo(4.4, 14); x.quadraticCurveTo(4.6, 10, 0.5, 8.6); x.stroke(); }
      // the flap
      fill(-3, 9, ['#d08a4c', '#a5622f', '#74401d'], () => { x.moveTo(-7, -3); x.quadraticCurveTo(-7.5, 6, -3.5, 8); x.quadraticCurveTo(1, 9.4, 5, 7.6); x.quadraticCurveTo(8, 5, 7.5, -3.5); x.closePath(); });
      // the seat, from the high back down and up to the horn
      fill(-12, 3, ['#ffd9a0', '#d9924f', '#8a4d22'], () => { x.moveTo(-13.5, -10.5); x.quadraticCurveTo(-11.5, -12.6, -9.6, -10); x.quadraticCurveTo(-6.5, -3.6, 0, -4); x.quadraticCurveTo(5, -4.4, 6.8, -9.4); x.lineTo(6.2, -11.6); x.quadraticCurveTo(8.6, -13.6, 11, -11.8); x.quadraticCurveTo(11.4, -10.4, 9.8, -9.6); x.quadraticCurveTo(10.4, -5.5, 13, -3); x.quadraticCurveTo(6, 1.8, -1, 1.4); x.quadraticCurveTo(-9, 1.4, -13, -1.6); x.quadraticCurveTo(-12, -6, -13.5, -10.5); });
      this.glow(x, -3.5, -2.6, 6, 1.5, 0xfff0d0, 0.75);
    }
    /* Dismount: the figure stepping down to the sand. */
    getOff(x) {
      this.man(x, -4.5, 10, 1.25); this.drift(x, 11.5, 13); x.strokeStyle = rgba(GOLD); x.lineWidth = 2.2; x.lineCap = x.lineJoin = 'round';
      x.beginPath(); x.moveTo(6, -9); x.lineTo(6, 5); x.moveTo(2.4, 1.6); x.lineTo(6, 5.4); x.lineTo(9.6, 1.6); x.stroke();
    }

    buttons(e) {
      const {s, x, A, still, dark} = e, rock = S.onRock(s);
      for (const b of view.buttons()) {
        const item = b.id === 'water' || b.id === 'device', off = rock && item, a = off ? 0.42 : 1, cy = b.y - 7;
        // Ride: the worm's own beat (its rings: 1.5 a second while it roams)
        const beat = item || still ? 0.7 : 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(s.t * 1.5 * TAU));
        if (!off) {
          const c = item ? GOLD : mix(GOLD, HOT, b.id === 'ride' ? 0.45 : 0), R = b.r * (item ? 1.42 : 1.4 + 0.25 * beat);
          this.glow(x, b.x, b.y, R, R, c, item ? 0.85 : 0.6 + 0.4 * beat, 0.72);
        }
        if (A) this.pic(x, pics.button(), b.x, b.y, dark, off ? 0.55 : 0.96);
        else {
          const g = x.createRadialGradient(b.x, b.y, b.r * 0.3, b.x, b.y, b.r * 1.04); g.addColorStop(0, rgba(SMOKE, 0.62 * a)); g.addColorStop(0.72, rgba(SMOKE, 0.5 * a)); g.addColorStop(1, rgba(SMOKE, 0)); x.fillStyle = g; x.beginPath(); x.arc(b.x, b.y, b.r * 1.04, 0, TAU); x.fill();
          const q = sandRing(b.r - 1, 1.5, 210, false, 1); x.globalAlpha = off ? 0.3 : 0.85; x.drawImage(q.c, b.x - q.M, b.y - q.M, q.M * 2, q.M * 2); x.globalAlpha = 1;
        }
        x.globalAlpha = a;
        if (b.id === 'water') this.flask(x, b.x, cy); else if (b.id === 'device') this.stake(x, b.x, cy); else { x.save(); this.head(x, b.x, cy - 1, 11, b.id === 'ride' && !still ? beat : 0.6, dark); x.restore(); }
        x.globalAlpha = 1;
        this.text(x, W.BUTTONS[b.id], b.x, b.y + b.r * 0.55, `600 ${b.id === 'dismount' ? 9.5 : 11}px ${SANS}`, rgba(A ? mix(CREAM, SILVER, dark) : CREAM), hex(24, 12, 8), 'center', off ? 0.6 : 1);
      }
    }
    flask(x, cx, cy) {
      const g = x.createLinearGradient(cx - 7, 0, cx + 7, 0); g.addColorStop(0, '#9fd4ff'); g.addColorStop(0.4, '#4794d8'); g.addColorStop(1, '#1f4f86');
      x.fillStyle = g; x.beginPath(); x.moveTo(cx - 2.6, cy - 9); x.lineTo(cx + 2.6, cy - 9); x.quadraticCurveTo(cx + 2.4, cy - 4.5, cx + 6, cy - 2); x.quadraticCurveTo(cx + 9, cy + 8.5, cx + 3, cy + 9); x.lineTo(cx - 3, cy + 9); x.quadraticCurveTo(cx - 9, cy + 8.5, cx - 6, cy - 2); x.quadraticCurveTo(cx - 2.4, cy - 4.5, cx - 2.6, cy - 9); x.fill();
      x.fillStyle = '#c99a62'; this.pill(x, cx - 3, cy - 12.5, 6, 4.5); x.fill();
      this.glow(x, cx - 2.8, cy + 1.5, 2.2, 5, 0xffffff, 0.85);
    }
    stake(x, cx, cy) {
      const bar = (l, t, w, h, r, a, b, c) => { const g = x.createLinearGradient(l, 0, l + w, 0); g.addColorStop(0, a); g.addColorStop(0.35, b); g.addColorStop(1, c); x.fillStyle = g; x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); };
      bar(cx - 3, cy - 5, 6, 15, [0, 0, 3, 3], '#8d92a6', '#5c6074', '#2a2c38'); bar(cx - 8, cy - 11.5, 16, 6.5, 3, '#ffffff', '#d3dbea', '#7c869c'); bar(cx - 4.6, cy - 1, 9.2, 2.6, 1.3, '#ffffff', '#c6cfe0', '#7c869c');
    }

    stick(e) {
      const {x, now, A, still, dark, s} = e, j = view.joystick();
      if (j && !this.held) this.land = {x: j.ox, y: j.oy, t: now};
      this.held = !!j;
      // the thumb lands: one faint ripple in the sand
      if (this.land && !still) {
        const p = (now - this.land.t) / 0.7;
        if (p < 1) for (const lag of [0, 0.22]) { const f = cl((p - lag) / (1 - lag)); if (f <= 0) continue; const r = 14 + 46 * f, q = sandRing(60, 4, 0, true); x.globalAlpha = 0.75 * (1 - f); x.drawImage(q.c, this.land.x - q.M * r / 60, this.land.y - q.M * r / 60, q.M * 2 * r / 60, q.M * 2 * r / 60); x.globalAlpha = 1; }
      }
      if (!j) return;
      const R = view.joyR, inner = LOOK.joyDead + (R - LOOK.joyDead) * Math.pow(s.tuning.quietBelow, 1 / LOOK.joyCurve);
      const ring = (q, a) => { x.globalAlpha = a; x.drawImage(q.c, j.ox - q.M, j.oy - q.M, q.M * 2, q.M * 2); x.globalAlpha = 1; };
      ring(A ? sandRing(R, 3.4, 1500, true) : sandRing(R, 2.2, 420, true), A ? 0.62 : 0.55);
      if (view.ring) ring(sandRing(inner, 0.5, A ? 150 : 110, false, 1.1), 0.6);
      const len = Math.hypot(j.dx, j.dy), g = Math.min(len, R), kx = j.ox + (len ? j.dx / len * g : 0), ky = j.oy + (len ? j.dy / len * g : 0);
      if (A) { this.glow(x, kx + 2, ky + 3, 25, 25, SMOKE, 0.4); this.pic(x, pics.thumb(), kx, ky, dark, 0.72); }
      else { this.glow(x, kx + 1.5, ky + 2.5, 24, 24, SMOKE, 0.45); const q = x.createRadialGradient(kx - 6, ky - 7, 1, kx, ky, 18); q.addColorStop(0, rgba(mix(0xfff6e2, 0xe6ecff, dark), 0.75)); q.addColorStop(0.7, rgba(mix(0xe8cfa2, 0xaab4dc, dark), 0.5)); q.addColorStop(1, rgba(mix(0xb98f5c, 0x6a719c, dark), 0.3)); x.fillStyle = q; x.beginPath(); x.arc(kx, ky, 18, 0, TAU); x.fill(); }
    }
  };
}
