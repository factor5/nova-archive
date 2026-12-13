/* Title cards over drifting mist ("Dawn · Day 3", "Dusk", "The net opens"), shown over the map area, and the reckoning
   (README 4.10, 5.2), as Phaser scenes. Both use the scene's clock, so pause stops them and the test hook's speed runs them faster. With reduced motion there
   are no title cards: the glue calls mid() and done() at once. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {C, SANS, SERIF} from './look.js';

const IN = 600, HOLD = 700, OUT = 600;   // ms at test speed 1

export function cardScene(Phaser, view) {
  return class CardScene extends Phaser.Scene {
    constructor() { super('db-card'); }
    create() { this.on = false; }

    /* Show a card; mid() runs when it covers the screen (the view changes behind it), done() when it has gone. */
    show(title, mid, done) {
      this.children.removeAll(true);
      this.tweens.killAll(); this.time.removeAllEvents();
      // over the map area only: the HTML panel sits above the canvas and would hide a card centred on the whole stage (issue #87)
      const box = view.boxes.map;
      const cam = view.fit(this.cameras.main, box && box.width >= 2 && box.height >= 2 ? box : undefined);
      const w = cam.width / cam.zoom, h = cam.height / cam.zoom;
      const root = this.add.container(0, 0).setAlpha(0);
      const g = this.add.graphics();
      for (let i = 10; i >= 0; i--) { g.fillStyle(0x040605, 0.97 - i * 0.04); g.fillEllipse(w / 2, h * 0.58, w * (0.6 + i * 0.25), h * (0.5 + i * 0.25)); }
      g.fillStyle(0x040605, 0.9); g.fillRect(0, 0, w, h);
      g.fillStyle(0x2e281e, 0.5); g.fillEllipse(w / 2, h * 0.6, w * 0.9, h * 0.5);
      const mist = this.add.graphics();
      for (let i = 0; i < 6; i++) { mist.fillStyle(0xaabeb4, 0.07); mist.fillEllipse(w * (i / 5), h * 0.52, w * 0.5, h * 0.12); }
      const t = this.add.text(w / 2, h / 2, title, {fontFamily: SERIF, fontSize: '30px', fontStyle: 'bold', color: C.accentS,
        resolution: Math.max(1, cam.zoom)}).setOrigin(0.5);
      if (t.width > w * 0.9) t.setFontSize(Math.floor(30 * w * 0.9 / t.width));   // a narrow map: shrink to fit
      t.setShadow(0, 0, 'rgba(207,148,66,.45)', 18, false, true);
      root.add([g, mist, t]);
      this.on = true; this.from = this.game.loop.frame; this.to = null;   // the frames it ran, for test failure messages
      this.tweens.add({targets: mist, x: w * 0.12, duration: IN + HOLD + OUT, ease: 'Linear'});
      this.tweens.add({targets: t, scale: {from: 1.08, to: 1}, duration: IN + HOLD});
      this.tweens.add({targets: root, alpha: 1, duration: IN, ease: 'Sine.easeOut', onComplete: () => {
        mid();
        this.time.delayedCall(HOLD, () => this.tweens.add({targets: root, alpha: 0, duration: OUT, ease: 'Sine.easeIn', onComplete: () => {
          this.children.removeAll(true); this.on = false; this.to = this.game.loop.frame; done();
        }}));
      }});
    }
  };
}

export function reckonScene(Phaser, view) {
  return class ReckonScene extends Phaser.Scene {
    constructor() { super('db-reckon'); }
    create() { this.ver = -1; }
    update() {
      const {s, ui} = view.get();
      if (view.version === this.ver) return;
      this.ver = view.version;
      this.children.removeAll(true);
      const cam = this.cameras.main;
      if (ui.phase !== 'reckoning' || !s.end || !view.boxes.reckon || view.boxes.reckon.width < 2) { cam.setVisible(false); return; }
      cam.setVisible(true);
      const b = view.boxes.reckon, two = b.width > b.height * 1.1;
      const colW = 340, W0 = two ? colW * 2 + 36 : colW + 24;
      const d = reckoning(s);
      const objs = [];
      const T = (x, y, t, size, color, o = {}) => {
        const tx = this.add.text(x, y, t, {fontFamily: o.serif ? SERIF : SANS, fontSize: size + 'px', color, fontStyle: o.bold ? 'bold' : '',
          resolution: 3}).setOrigin(o.ox || 0, o.oy || 0);
        objs.push(tx); return tx;
      };
      const g = this.add.graphics();
      let y = 14;
      T(W0 / 2, y, W.RECKON.title(s.end.reason), 24, C.ink, {serif: true, bold: true, ox: 0.5}); y += 32;
      T(W0 / 2, y, W.RECKON.sub, 12, C.dim, {ox: 0.5}); y += 22;
      T(W0 / 2, y, String(d.living), 46, C.accentS, {serif: true, bold: true, ox: 0.5}); y += 54;
      T(W0 / 2, y, W.RECKON.living(d.dead, d.fled), 13, C.ink, {ox: 0.5}); y += 20;
      if (d.fled) { T(W0 / 2, y, W.RECKON.fledLine(d.fled, d.fledHomes), 11, C.dim, {ox: 0.5}); y += 18; }
      y += 8;
      const top = y, x = 12;
      T(x, y, W.RECKON.five, 14, C.ink, {serif: true, bold: true}); y += 22;
      for (const v of d.named) {
        g.fillStyle(C.panel2, 0.8); g.fillRect(x, y, colW, 26);
        const col = v.state === 'dead' ? C.dead : v.state === 'recovered' ? C.rec : S.ill(v) ? C.sick : C.healthy;
        g.fillStyle(col, 1); g.fillCircle(x + 12, y + 13, 5);
        T(x + 24, y + 13, `${W.NAME[v.named]}, ${W.ROLE[W.ROLE_OF[v.named]]}`, 12, C.ink, {bold: true, oy: 0.5});
        const fate = W.RECKON.fate[v.state];
        T(x + colW - 8, y + 13, typeof fate === 'function' ? fate(v.diedDay) : fate, 12, C.ink, {ox: 1, oy: 0.5});
        y += 30;
      }
      y += 6;
      T(x, y, W.RECKON.coop, 13, C.ink, {bold: true}); T(x + colW, y, W.RECKON.of10(s.coop), 13, C.ink, {ox: 1}); y += 20;
      const max = S.tuning.coop.max;
      for (let i = 0; i < max; i++) { g.fillStyle(i < s.coop ? C.accent : C.panel2, 1); g.fillRect(x + i * colW / max + 1, y, colW / max - 2, 8); }
      y += 18;
      T(x, y, `${W.RECKON.roles}: ${d.roles.length ? d.roles.map(r => W.ROLE[r]).join(', ') : W.RECKON.none}`, 12, C.dim); y += 26;
      let hx = x, hy = y;
      if (two) { hx = x + colW + 12; hy = top; }
      T(hx, hy, W.RECKON.households, 14, C.ink, {serif: true, bold: true});
      T(hx + colW, hy + 2, W.RECKON.whole(d.whole, d.homes.length), 11, C.dim, {ox: 1}); hy += 22;
      for (const h of d.homes) {
        g.fillStyle(C.panel2, 0.8); g.fillRect(hx, hy, colW, 28);
        T(hx + 8, hy + 14, W.PLACE[h.id], 12, C.ink, {oy: 0.5, bold: h.whole});
        let dx = hx + 130;
        for (let i = 0; i < h.living; i++) { g.fillStyle(C.healthy, 1); g.fillCircle(dx, hy + 14, 5); dx += 13; }
        for (let i = 0; i < h.dead; i++) { g.lineStyle(1.5, C.dead, 1); g.strokeCircle(dx, hy + 14, 5); g.lineBetween(dx - 3, hy + 11, dx + 3, hy + 17); dx += 13; }
        for (let i = 0; i < h.fled; i++) { g.lineStyle(1.5, C.fled, 1); g.strokeCircle(dx, hy + 14, 5); dx += 13; }
        T(hx + colW - 8, hy + 14, h.whole ? W.RECKON.isWhole : h.fled ? W.RECKON.fledN(h.fled) : W.RECKON.deadN(h.dead), 11, h.whole ? C.accentS : C.dim, {ox: 1, oy: 0.5});
        hy += 32;
      }
      T(hx, hy + 2, W.RECKON.legend, 10, C.faint); hy += 20;
      const H0 = Math.max(y, hy) + 10, dpr = view.dpr();
      const bw = b.width * dpr, bh = b.height * dpr, z = Math.min(bw / W0, bh / H0);
      cam.setViewport(Math.round(b.x * dpr), Math.round(b.y * dpr), Math.round(bw), Math.round(bh)).setOrigin(0, 0).setZoom(z)
        .setScroll(-(bw / z - W0) / 2, 0).setBackgroundColor(C.bg);
      for (const o of objs) o.setResolution(Math.max(1, z));
    }
  };
}

/* What the reckoning shows, worked out from the final state with the simulation's helpers. */
export function reckoning(s) {
  const P = s.people;
  const homes = S.HOUSEHOLDS.map(id => {
    const {living, dead, fled} = S.tally(s, id);
    return {id, living, dead, fled, whole: !dead && !fled};
  });
  const roles = S.NAMED.filter(n => S.alive(S.named(s, n.id))).map(n => n.role);   // a living holder keeps the role
  return {
    living: S.living(s), dead: P.filter(v => v.state === 'dead').length, fled: P.filter(v => v.state === 'fled').length,
    fledHomes: S.HOUSEHOLDS.filter(h => s.households[h].fled), named: S.NAMED.map(n => S.named(s, n.id)), roles, homes,
    whole: homes.filter(h => h.whole).length,
  };
}
