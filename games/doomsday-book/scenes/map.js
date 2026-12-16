/* The village map and the header, as Phaser scenes (README 5.1, 5.2). They only draw: the state and the view come from the glue
   (view.get()), taps go back through view.onPlace. Phaser is passed in by the engine, never imported (DI-17).
   The map fits its camera to the HTML layer's map area (360 world units on its shorter side); the header's camera works in CSS
   pixels over the header area. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {C, SANS, SERIF, SKY, mixSky, ease, looks} from './look.js';
import * as PROTO from './proto-houses.js';   // PROTOTYPE: idea 22's looks

const PYRE = {x: 0.6, y: 0.47}, TORCHES = [{x: 0.43, y: 0.38}, {x: 0.61, y: 0.6}, {x: 0.4, y: 0.62}, {x: 0.8, y: 0.73}];
const GRAVES = {x: 0.22, y: 0.3};   // the churchyard, beside the Church
const WALK_MS = 280;                 // per road, at test speed 1

export function mapScene(Phaser, view) {
  return class MapScene extends Phaser.Scene {
    constructor() { super('db-map'); }

    create() {
      PROTO.switcher(() => { this.ver = -1; });
      this.ver = -1; this.walking = null; this.sky = {from: SKY.dawn, to: SKY.dawn, t: 1, dur: 1}; this.clock = 0;
      // one tap handler for the whole map: the nearest place within reach of the tap (no per-place zones to rebuild)
      this.input.on('pointerup', p => {
        if (!this.L) return;
        const w = this.cameras.main.getWorldPoint(p.x, p.y);
        let best = null, bd = 30 * 30;
        for (const pl of S.PLACES) {
          const q = this.L.P(pl), d = (q.x - w.x) ** 2 + (q.y - w.y) ** 2;
          if (d < bd) { bd = d; best = pl.id; }
        }
        if (best) view.onPlace(best);
      });
    }

    /* world size and a place's position, for the current map box */
    layout() {
      const b = view.boxes.map;
      if (!b || b.width < 2 || b.height < 2) return null;
      const m = Math.min(b.width, b.height), W0 = 360 * b.width / m, H0 = 360 * b.height / m;
      const pad = 30, top = 22, bot = 34;
      return {W: W0, H: H0, P: l => ({x: pad + (W0 - 2 * pad) * l.x, y: top + (H0 - top - bot) * l.y})};
    }

    rebuild() {
      this.children.removeAll(true);
      const L = this.layout();
      this.L = L;
      if (!L) return;
      view.fit(this.cameras.main, view.boxes.map);
      this.cameras.main.setBackgroundColor(C.bg);
      const {s, ui} = view.get();
      this.skyG = this.add.graphics();
      this.trees(L);
      this.fg = this.add.graphics();   // pyre, torches and crows: every frame
      const g = this.add.graphics();
      for (const [a, b, kind] of S.ROADS) {
        const p = L.P(S.PLACES.find(x => x.id === a)), q = L.P(S.PLACES.find(x => x.id === b));
        if (kind === 'far') {
          g.lineStyle(2, C.farRoad, 0.9);
          const n = 14;
          for (let i = 0; i < n; i += 2) g.lineBetween(p.x + (q.x - p.x) * i / n, p.y + (q.y - p.y) * i / n, p.x + (q.x - p.x) * (i + 1) / n, p.y + (q.y - p.y) * (i + 1) / n);
        } else { g.lineStyle(3, C.road, 0.9); g.lineBetween(p.x, p.y, q.x, q.y); }
      }
      this.graves(L, s);
      this.glows = [];
      const focus = ui.phase === 'reckoning' ? null : ui.sel || s.at;
      for (const pl of S.PLACES) this.place(L, s, ui, pl, focus);
      this.you(L, s);
      this.text(8, L.H - 16, `— ${W.UI.near}   - - ${W.UI.far}`, 9, C.faint);
    }

    text(x, y, t, size, color, o = {}) {
      const z = this.cameras.main.zoom || 1;
      const tx = this.add.text(x, y, t, {fontFamily: o.serif ? SERIF : SANS, fontSize: size + 'px', color, fontStyle: o.bold ? 'bold' : '',
        resolution: Math.max(1, z)});
      if (o.ox != null || o.oy != null) tx.setOrigin(o.ox || 0, o.oy || 0);
      return tx;
    }

    trees(L) {
      const rnd = looks(11), g = this.add.graphics(), perch = [];
      const tree = (x, y, len, ang, w, d) => {
        if (!d || len < 2) return;
        const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
        g.lineStyle(w, 0x040605, 0.96); g.lineBetween(x, y, x2, y2);
        if ((d === 4 || d === 3) && y2 > 20 && x2 > 12 && x2 < L.W - 12) perch.push({x: x2, y: y2});
        const n = 2 + (rnd() < 0.45 ? 1 : 0);
        for (let k = 0; k < n; k++) tree(x2, y2, len * (0.6 + rnd() * 0.16), ang + (rnd() - 0.5) * 1.35, Math.max(0.6, w * 0.6), d - 1);
      };
      tree(2, L.H, L.H * 0.27, -Math.PI / 2 - 0.25, 6, 7);
      tree(L.W - 4, L.H, L.H * 0.24, -Math.PI / 2 + 0.22, 5.5, 7);
      const v = this.add.graphics();
      v.fillGradientStyle(0, 0, 0, 0, 0, 0, 0.45, 0.45); v.fillRect(0, L.H * 0.7, L.W, L.H * 0.3);
      this.perch = perch;
    }

    graves(L, s) {
      const n = s.people.filter(v => v.state === 'dead' && v.buried).length;
      if (!n) return;
      const g = this.add.graphics(), c = L.P(GRAVES);
      for (let i = 0; i < n; i++) {
        const x = c.x + (i % 6) * 7 - 18, y = c.y + Math.floor(i / 6) * 6;
        g.fillStyle(C.mound, 1); g.fillEllipse(x, y, 6, 3.4);
        g.lineStyle(1, 0x6b6458, 0.9); g.lineBetween(x, y - 2, x, y - 6); g.lineBetween(x - 1.6, y - 4.8, x + 1.6, y - 4.8);
      }
    }

    place(L, s, ui, pl, focus) {
      const p = L.P(pl), id = pl.id, g = this.add.graphics();
      const hh = s.households[id];
      const here = s.people.filter(v => S.placeOf(v) === id && S.alive(v));
      const ill = here.some(S.ill);
      const lit = here.length > 0;
      if (PROTO.variant() !== '0') {   // PROTOTYPE
        const sig = {lit, ill, glows: this.glows, quarantined: hh && hh.quarantined, fled: hh && hh.fled, lantern: id === 'sick' && here.length > 0, focus: id === focus};
        const o = PROTO.drawPlace(PROTO.variant(), g, this.add, p, id, sig);
        const bodies = s.people.filter(v => S.body(v) && S.placeOf(v) === id).length;
        for (let i = 0; i < bodies; i++) { const bx = o.body[0] - i * 8, by = o.body[1]; g.fillStyle(C.shroud, 0.9); g.fillEllipse(bx, by, 10, 4); g.fillCircle(bx - 5, by - 0.4, 2); }
        this.text(p.x, o.label, W.PLACE[id], 12, id === focus ? C.accentS : C.dim, {ox: 0.5});
        return;
      }
      if (lit) {   // a lit window while anyone there is alive
        const a = this.add.circle(p.x, p.y, 24, C.accent, 0.12), b = this.add.circle(p.x, p.y, 18, C.accent, 0.2);
        this.glows.push([a, 0.12], [b, 0.2]);
      }
      if (id === focus) { g.lineStyle(2, C.accent, 1); g.strokeCircle(p.x, p.y, 20); }
      g.fillStyle(id === 'sick' ? 0x24171a : id === 'well' ? 0x15201e : C.place, 1); g.fillCircle(p.x, p.y, 14);
      g.lineStyle(1.5, C.ring, 1); g.strokeCircle(p.x, p.y, 14);
      // a small house: roof and a window, lit while anyone there lives
      if (id !== 'well') {
        g.fillStyle(0x1b211e, 1); g.fillTriangle(p.x - 8, p.y - 1, p.x + 8, p.y - 1, p.x, p.y - 8);
        g.fillStyle(0x161b18, 1); g.fillRect(p.x - 6, p.y - 1, 12, 8);
        g.fillStyle(lit ? C.accent : 0x26302b, lit ? 0.95 : 1); g.fillRect(p.x - 4, p.y + 1, 3, 3);
        g.fillStyle(0x0b0f0d, 1); g.fillRect(p.x + 1, p.y + 2, 3, 5);   // the door
      } else { g.lineStyle(2, C.ring, 1); g.strokeCircle(p.x, p.y, 5); }
      if (ill) { g.fillStyle(C.sick, 1); g.fillCircle(p.x + 2.5, p.y + 1.5, 2); }   // a sickness mark on the door
      if (hh && hh.quarantined) {   // a rope and stakes across the door
        g.lineStyle(2, C.quar, 1); g.strokeCircle(p.x, p.y, 14);
        g.lineStyle(1.5, 0x8a6a40, 1); g.lineBetween(p.x - 9, p.y + 8, p.x + 9, p.y + 8);
        g.lineBetween(p.x - 9, p.y + 5, p.x - 9, p.y + 11); g.lineBetween(p.x + 9, p.y + 5, p.x + 9, p.y + 11);
      }
      if (id === 'sick' && here.length) {   // a lantern while anyone lies there
        g.lineStyle(1, 0x2a2018, 1); g.lineBetween(p.x + 12, p.y - 14, p.x + 12, p.y - 6);
        const l = this.add.circle(p.x + 12, p.y - 5, 3, 0xffc070, 1); this.glows.push([l, 1]);
      }
      if (hh && hh.fled) { g.lineStyle(1.5, C.fled, 0.8); g.lineBetween(p.x - 10, p.y - 10, p.x + 10, p.y + 10); }
      // shrouded bodies where they died, until buried
      const bodies = s.people.filter(v => S.body(v) && S.placeOf(v) === id).length;
      for (let i = 0; i < bodies; i++) {
        const bx = p.x - 16 - i * 7, by = p.y + 12;
        g.fillStyle(C.shroud, 0.85); g.fillEllipse(bx, by, 9, 3.6); g.fillCircle(bx - 4.5, by - 0.4, 1.8);
      }
      this.text(p.x, p.y + 17, W.PLACE[id], 10, id === focus ? C.accentS : C.dim, {ox: 0.5});
    }

    you(L, s) {
      const at = L.P(S.PLACES.find(x => x.id === s.at));
      this.youAt = PROTO.variant() !== '0' ? {x: at.x - 38, y: at.y + 10} : {x: at.x - 15, y: at.y + 10};
      this.youDot = this.add.circle(this.youAt.x, this.youAt.y, 5, C.accent, 1);
      this.youTxt = this.text(this.youAt.x - 8, this.youAt.y, W.UI.you, 9, C.accentS, {ox: 1, oy: 0.5, bold: true});
    }

    /* Walk "you" along the way, then call done (at once with reduced motion). */
    walk(path, done) {
      const L = this.L;
      if (!L || view.reducedMotion || path.length < 2) { done(); return; }
      const pts = path.map(id => L.P(S.PLACES.find(x => x.id === id))).map(p => (PROTO.variant() !== '0' ? {x: p.x - 38, y: p.y + 10} : {x: p.x - 15, y: p.y + 10}));
      this.walking = true;
      const chain = pts.slice(1).map(p => ({targets: [this.youDot], x: p.x, y: p.y, duration: WALK_MS, ease: 'Sine.easeInOut',
        onUpdate: () => this.youTxt.setPosition(this.youDot.x - 8, this.youDot.y)}));
      this.tweens.chain({tweens: chain, onComplete: () => { this.walking = false; done(); }});
    }

    /* The screen point of a place, in CSS pixels of the page (for the test hook that taps the map). */
    pointOf(id) {
      if (!this.L) return null;
      const p = this.L.P(S.PLACES.find(x => x.id === id)), cam = this.cameras.main, d = view.dpr();
      const r = view.canvas.getBoundingClientRect();
      return {x: r.left + (cam.x + (p.x - cam.scrollX) * cam.zoom) / d, y: r.top + (cam.y + (p.y - cam.scrollY) * cam.zoom) / d};
    }

    update(time, delta) {
      if (view.version !== this.ver && !this.walking) {
        this.ver = view.version;
        const target = this.skyTarget();
        if (target !== this.sky.key) { this.sky = {from: this.skyNow(), to: SKY[target] || target, key: target, t: 0, dur: view.reducedMotion ? 1 : 2400}; }
        this.rebuild();
      }
      this.clock += delta;
      this.sky.t = Math.min(this.sky.dur, this.sky.t + delta);
      if (this.L && this.skyG) this.drawSky();
    }

    skyTarget() {
      const {s, ui} = view.get();
      if (ui.phase === 'dawn') return 'dawn';
      if (ui.phase === 'dusk') return 'dusk';
      if (ui.phase === 'reckoning') return 'night';
      const spent = 1 - s.hours / (S.tuning.hours * 2);
      return mixSky(SKY.morning, SKY.evening, Math.round(spent * 8) / 8);
    }
    skyNow() { return mixSky(this.sky.from, this.sky.to, ease(this.sky.t / this.sky.dur)); }

    drawSky() {
      const g = this.skyG, {W: w, H: h} = this.L, k = this.skyNow(), T = view.reducedMotion ? 0 : this.clock / 1000;
      const rnd = looks(11);
      const wrap = (x, ww) => -ww / 2 + ((((x + ww / 2) % (w + ww)) + (w + ww)) % (w + ww));
      g.clear();
      g.fillGradientStyle(k.top, k.top, k.bot, k.bot, 1); g.fillRect(0, 0, w, h);
      for (let i = 5; i >= 1; i--) { g.fillStyle(k.hz, k.hzA / 5); g.fillEllipse(w * 0.5, h * 0.98, w * 0.45 * i, h * 0.09 * i); }
      for (let i = 0; i < 10; i++) {
        const ww = w * (0.3 + rnd() * 0.45), x = wrap(rnd() * w + T * (3 + i % 3), ww);
        g.fillStyle(k.cl, k.clA); g.fillEllipse(x, rnd() * h * 0.28, ww, h * (0.07 + rnd() * 0.08));
      }
      for (let i = 0; i < 8; i++) {
        const ww = w * (0.5 + rnd() * 0.6), x = wrap(rnd() * w - T * (5 + i * 1.7), ww), y = h * (0.38 + rnd() * 0.58);
        g.fillStyle(k.fog, k.fogA * (0.75 + 0.25 * Math.sin(T * 0.4 + i))); g.fillEllipse(x, y, ww, h * 0.09);
      }
      this.drawFg(k, T);
      for (const [o, base] of this.glows || []) o.setAlpha(base * k.win * (view.reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(T * 2.3 + base * 40)));
    }

    drawFg(k, T) {
      const g = this.fg, L = this.L, a = k.fire;
      g.clear();
      const flame = (x, y, h, i, al) => {
        const fl = 0.82 + 0.14 * Math.sin(T * 11 + i * 1.7) + 0.08 * Math.sin(T * 23 + i * 3.1);
        g.fillStyle(0xcf7a2a, 0.09 * al); g.fillCircle(x, y - h * 0.5, h * 2.6);
        g.fillStyle(0xe09040, 0.13 * al); g.fillCircle(x, y - h * 0.5, h * 1.3);
        g.fillStyle(0xe0702a, 0.92 * al); g.fillEllipse(x + Math.sin(T * 7 + i) * h * 0.06, y - h * fl * 0.5, h * 0.55, h * fl);
        g.fillStyle(0xffd27a, 0.95 * al); g.fillEllipse(x, y - h * fl * 0.36, h * 0.26, h * fl * 0.55);
      };
      TORCHES.forEach((t, i) => { const p = L.P(t); g.lineStyle(1.6, 0x1c1712, 1); g.lineBetween(p.x, p.y + 9, p.x, p.y); if (a > 0.03) flame(p.x, p.y, 6.5, i, a); });
      const p = L.P(PYRE);
      g.lineStyle(3, 0x1a120c, 1); g.lineBetween(p.x - 14, p.y + 3, p.x + 12, p.y - 5); g.lineBetween(p.x - 12, p.y - 5, p.x + 14, p.y + 3);
      if (a > 0.03) {
        g.fillStyle(0xcf7a2a, 0.1 * a); g.fillEllipse(p.x, p.y, 90, 34);
        [[-7, 11], [0, 16], [7, 12], [-2, 9], [4, 8]].forEach(([dx, hh], i) => flame(p.x + dx, p.y - 2, hh * (a < 0.5 ? a * 1.6 : 1), i + 5, Math.min(1, a * 1.2)));
        for (let i = 0; i < 16; i++) {
          const q = (T * 0.45 + i * 0.37) % 1;
          g.fillStyle(0xffc070, (1 - q) * a * 0.9); g.fillCircle(p.x + Math.sin(i * 3 + T * 2) * 7 * q + (i % 5 - 2) * 3, p.y - 10 - q * 46, 0.9);
        }
      }
      // one or two crows in the bare trees, a different branch for each phase
      const per = this.perch || [], ph = ['dawn', 'day', 'dusk', 'reckoning'].indexOf(view.get().ui.phase);
      if (per.length && ph >= 0) {
        for (let j = 0; j < [1, 2, 1, 2][ph]; j++) {
          const b = per[(ph * 7 + j * 13 + 3) % per.length], f = (ph + j) % 2 ? 1 : -1, c = 1.35;
          const X = dx => b.x + dx * c, Y = dy => b.y + dy * c;
          g.fillStyle(C.ink0, 1); g.fillEllipse(X(0), Y(-4), 10 * c, 6 * c); g.fillCircle(X(4.2 * f), Y(-8), 2.7 * c);
          g.fillTriangle(X(6.6 * f), Y(-8.6), X(10 * f), Y(-7.7), X(6.6 * f), Y(-7));
          g.fillTriangle(X(-4 * f), Y(-5.5), X(-10 * f), Y(-0.5), X(-3 * f), Y(-2.5));
        }
      }
      // now and then a flock crosses the sky
      if (view.reducedMotion) return;
      const period = 13, kk = Math.floor(T / period), into = T - kk * period, dur = 8.5;
      if (into < dur && kk > 0) {
        const rnd = looks(kk * 7919 + 17), dir = kk % 2 ? 1 : -1, n = 3 + Math.floor(rnd() * 4), baseY = L.H * (0.08 + rnd() * 0.22), prog = into / dur;
        for (let i = 0; i < n; i++) {
          const dx = (rnd() - 0.5) * 70, dy = (rnd() - 0.5) * 26, sc = 0.8 + rnd() * 0.5, phw = T * (9 + rnd() * 3) + i;
          const x = dir > 0 ? -60 + prog * (L.W + 120) + dx : L.W + 60 - prog * (L.W + 120) + dx, y = baseY + dy + Math.sin(T * 1.3 + i) * 3;
          const wy = -4 * sc * Math.sin(phw);
          g.lineStyle(1.6 * sc, 0x050606, 1); g.beginPath(); g.moveTo(x - 7 * sc, y + wy); g.lineTo(x - 3 * sc, y - wy * 0.3 - sc); g.lineTo(x, y);
          g.lineTo(x + 3 * sc, y - wy * 0.3 - sc); g.lineTo(x + 7 * sc, y + wy); g.strokePath();
        }
      }
    }
  };
}

/* The header: day, phase, hours left, food, medicine, cooperation and able hands, and on a portrait phone, where frame.css makes
   the strip taller and hides the top bar's score (issue #90), a third line with the living and the best. Works in CSS pixels. */
export function headerScene(Phaser, view) {
  return class HeaderScene extends Phaser.Scene {
    constructor() { super('db-hdr'); }
    create() { this.ver = -1; }
    update() {
      if (view.version === this.ver) return;
      this.ver = view.version;
      this.children.removeAll(true);
      const b = view.boxes.hdr, d = view.dpr();
      if (!b || b.width < 2) return;
      const cam = this.cameras.main;
      cam.setViewport(Math.round(b.x * d), Math.round(b.y * d), Math.max(1, Math.round(b.width * d)), Math.max(1, Math.round(b.height * d)));
      cam.setOrigin(0, 0).setZoom(d).setScroll(0, 0).setBackgroundColor(C.panel);
      const {s, ui} = view.get();
      const w = b.width;
      const T = (x, y, t, size, color, o = {}) => {
        const tx = this.add.text(x, y, t, {fontFamily: o.serif ? SERIF : SANS, fontSize: size + 'px', color, fontStyle: o.bold ? 'bold' : '', resolution: d});
        if (o.ox) tx.setOrigin(o.ox, 0);
        return tx;
      };
      const day = ui.phase === 'dusk' ? ui.dusk.day : s.end ? s.end.day : s.day;
      T(10, 5, W.UI.day(day), 15, C.ink, {serif: true, bold: true});
      const sub = ui.phase === 'dawn' ? W.UI.dawnSub : ui.phase === 'day' ? W.UI.at(s.at) : ui.phase === 'dusk' ? W.UI.duskSub : W.END[s.end ? s.end.reason : 'net'];
      T(10, 25, sub, 11, C.dim);
      if (b.height >= 56) T(10, 43, `${W.UI.living} ${S.living(s)}  ·  ${W.UI.best} ${view.best}`, 11, C.ink);
      let right = w - 10;
      if (ui.phase === 'day' || ui.phase === 'dawn') {
        T(right, 3, W.fmtH(s.hours), 20, C.accentS, {serif: true, bold: true, ox: 1});
        T(right, 27, W.UI.hoursLeft, 10, C.dim, {ox: 1});
        right -= 76;
      }
      const narrow = right < 300;
      T(right, 7, `${W.UI.food} ${s.granary}   ${W.UI.medicine} ${s.medicine}`, narrow ? 10 : 11, C.ink, {ox: 1});
      T(right, 24, `${narrow ? 'Coop' : W.UI.coop} ${s.coop}/${S.tuning.coop.max}   ${narrow ? 'Hands' : W.UI.hands} ${S.ableHands(s)}`, narrow ? 10 : 11, C.ink, {ox: 1});
    }
  };
}
