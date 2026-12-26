/* Spice Run: the HUD over the world, as a Phaser scene (README 10.13 and 12.6), in sand and soft light, with no solid plates: a vision's
   amber haze at the screen's edges, the noise meter with what the worm is doing under it, the level and its spice, the Pour, Plant,
   Ride and Dismount buttons, and the floating joystick. Its camera works in CSS pixels (zoom = the pixel ratio), so the HUD keeps its
   sizes on any screen and never shakes; text is drawn at the pixel ratio's resolution. It only draws: the state, the buttons and the
   joystick come from the glue (view), what shows and when from hudlook.js, the pictures from hudart.js. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {C as LOOK} from '../tuning.js';
import {COL, HUD, SPICE, mix, css, rect} from './look.js';
import {hudLook} from './hudlook.js';
import {imagePool} from './worm.js';
import {hudTextures, stickTexture, barCell, ATLAS, BOX, STRIP, CELL, METER, RIPPLE_R, OWN_SCALE} from './hudart.js';

const SERIF = "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif";   // the frame title's (frame.css)
const PLAIN = 'system-ui,-apple-system,Roboto,sans-serif';
const HAZE_STEPS = 8;   // the haze's bands from each edge inward (8 steps of 4 strips: 32 rectangles)
const PAD = 8;          // room round the words for their halo
const PALE_STEPS = 24;  // the words' colours turn pale in steps this fine (each step draws the text anew)
const clamp = v => Math.max(0, Math.min(1, v));

export function hudScene(Phaser, view) {
  return class HudScene extends Phaser.Scene {
    constructor() { super('dune-hud'); }

    create() {
      hudTextures(this, LOOK.btnR);
      const pool = n => imagePool(this, n, {atlas: ATLAS, box: BOX});   // put() with a size of CELL draws a picture at its own size
      this.g = this.add.graphics();
      this.under = pool(4);    // the soft lights under the meter and the count
      this.strip = this.add.image(0, 0, STRIP).setScale(OWN_SCALE);
      this.pics = pool(64);    // the bars, the hearing mark, the diamond, the ring, the buttons
      this.lines = {old: this.words(12.5, PLAIN, 600, 0), now: this.words(12.5, PLAIN, 600, 0)};
      this.count = this.words(17, SERIF, 700);
      this.level = this.words(17, SERIF, 700);
      this.labels = Array.from({length: 3}, () => this.words(9.5, PLAIN, 600));
      // the joystick, over everything
      const inner = LOOK.joyDead + (view.joyR - LOOK.joyDead) * Math.pow(view.get().tuning.quietBelow, 1 / LOOK.joyCurve);   // where you walk silently, at this run's quietBelow
      const ring = (R, silent, a) => this.add.image(0, 0, stickTexture(this, R, silent)).setScale(OWN_SCALE).setAlpha(a).setVisible(false);
      this.rings = [ring(view.joyR, false, 0.55), ...(view.ring ? [ring(inner, true, 0.6)] : [])];
      this.top = pool(4);      // the ripple and the thumb
      this.look = hudLook(LOOK, {still: view.reducedMotion, best: view.best});
      this.refit = () => {
        const dd = view.dpr();
        this.w = this.scale.width / dd; this.h = this.scale.height / dd;
        this.cameras.main.setViewport(0, 0, this.scale.width, this.scale.height).setOrigin(0, 0).setZoom(dd).setScroll(0, 0);
      };
      this.refit();
      this.scale.on('resize', this.refit);
      const done = () => this.scale.off('resize', this.refit);
      this.events.once('shutdown', done);
      this.events.once('destroy', done);
      this.update();   // the first picture, under the start screen
    }

    /* Words with a soft halo, their middle at y (at: 0 from x on, 0.5 centred on x). */
    words(size, fontFamily, weight, at = 0.5) {
      const t = this.add.text(0, 0, '', {fontFamily, fontSize: size + 'px', fontStyle: String(weight), resolution: view.dpr(), padding: {x: PAD, y: PAD}});
      t.shown = '';
      return t.setOrigin(at, 0.5);
    }
    /* Show words: drawn anew only when they or their colours change. ink: a colour, or a gradient that changes every frame. */
    say(t, words, x, y, ink, halo) {
      const look = typeof ink === 'number' ? [ink, halo].join() : null;
      if (look === null || t.shown !== look) {
        t.shown = look;
        t.style.setShadow(0, 0, css(halo), 5 * view.dpr(), false, true);
        t.setColor(look === null ? ink : css(ink));
      }
      return t.setText(words).setPosition(x - (t.originX ? 0 : PAD), y);
    }

    update() {
      const s = view.get(), dark = view.dark || 0, stick = view.joystick(), shown = view.buttons(), k = this.look.update(s, shown.map(b => b.id), stick);
      // the words turn pale at night, and once the storm's dark band lies under the top of the screen
      const [from, to] = LOOK.hudUnder, pale = Math.round(Math.max(dark, clamp((view.storm.front - from) / (to - from))) * PALE_STEPS) / PALE_STEPS;
      const e = {s, k, shown, dark, pale, ink: mix(COL.ink, COL.hudNight, pale), halo: mix(...HUD.halo, pale)};
      for (const p of [this.under, this.pics, this.top]) p.begin();
      this.haze(s); this.meter(e); this.spice(e); this.buttons(e); this.stick(e, stick);
      for (const p of [this.under, this.pics, this.top]) p.end();
    }

    /* A vision: a soft amber haze at the screen's edges, pulsing gently (still with reduced motion). */
    haze(s) {
      const g = this.g.clear(), {w, h} = this, vd = S.visionDepth(s);
      if (vd <= 0) return;
      const b = Math.min(w, h) * 0.16, th = b / HAZE_STEPS, pulse = view.reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(s.vision.t * 3);
      for (let i = 0; i < HAZE_STEPS; i++) {
        const e = th * i, op = 0.32 * (1 - i / HAZE_STEPS) * vd * pulse, side = Math.max(0, h - 2 * e - 2 * th);
        rect(g, 0, e, w, th, {fill: COL.haze, op});
        rect(g, 0, h - e - th, w, th, {fill: COL.haze, op});
        rect(g, e, e + th, th, side, {fill: COL.haze, op});
        rect(g, w - e - th, e + th, th, side, {fill: COL.haze, op});
      }
    }

    /* The noise meter (top left): its sound-wave bars, the mark where the worm hears you, and the line under it. */
    meter({s, k, ink, halo}) {
      const l = 10, y = 31, x0 = l + METER.in, span = METER.w - 2 * METER.in, mid = l + METER.w / 2, n = k.bars.length, col = mix(mix(HUD.bar, HUD.hot, k.hot), 0xffffff, 0.12);
      this.under.put('glow-wide', mid, y, METER.w * 1.32, 76, HUD.hot, 0.75 * k.hot);
      this.strip.setPosition(mid, y);
      k.bars.forEach((u, i) => {
        const [cell, tall] = barCell(u);
        this.pics.put(cell, x0 + (i + 0.5) * span / n, y, CELL, CELL * tall, u > 0 ? col : 0xffffff, u > 0 ? 0.35 + 0.65 * clamp(s.noise * n - i) : 1);
      });
      const mark = x0 + span * S.hearAt(s);
      this.pics.put('notch', mark, y, CELL, CELL);
      this.pics.put('head', mark, y - 15, CELL, CELL);
      this.pics.put('head-hot', mark, y - 15, CELL, CELL, 0xffffff, k.hot);
      const {old, now} = this.lines;
      this.say(now, k.words, l + 3, y + 26, ink, halo).setAlpha(k.fade);
      this.say(old, k.old, l + 3, y + 26, ink, halo).setAlpha(1 - k.fade).setVisible(k.fade < 1);
      view.hud = {hot: k.hot, bars: k.bars, mark, words: now.text, ripples: k.ripples, shimmers: k.shimmers, buttons: []};
    }

    /* The level in its ring of worn gold and its spice beside it (top right). With one left to gather the count turns rose, deep by day
       and pale at night or over the storm, with one small pulse as it changes (README 10.9); the gold shimmer crosses it as you pass
       your best. */
    spice({s, k, dark, pale, ink, halo}) {
      const target = S.target(s), y = 27, ringX = this.w - 28, right = ringX - 23, one = k.oneLeft, base = one ? mix(SPICE.leftDay, SPICE.leftNight, pale) : ink;
      this.count.setText(W.spiceCount(s.levelSpice, target));
      const tw = this.count.width - 2 * PAD, x = right - tw / 2, gemX = right - tw - 11;
      if (one) this.under.put('glow', (gemX + right) / 2, y, 100, 44, HUD.left, 0.45);
      let fill = base;
      if (k.shimmer !== null) {
        const at = -25 + (tw + 39) * k.shimmer;   // across the diamond and the count, from the count's left end
        this.under.put('glow', right - tw + at, y, 68, 40, HUD.gold, 0.95 * Math.sin(k.shimmer * Math.PI));
        fill = this.count.context.createLinearGradient(at - 20, 0, at + 20, 0);
        fill.addColorStop(0, css(base)); fill.addColorStop(0.5, css(HUD.shine)); fill.addColorStop(1, css(base));
      }
      this.say(this.count, this.count.text, x, y + 1, fill, halo).setScale(k.pulse);
      this.pics.put(one ? 'gem-left' : 'gem', gemX, y, CELL * k.pulse, CELL * k.pulse);
      this.pics.put('ring-day', ringX, y, CELL, CELL);
      this.pics.put('ring-night', ringX, y, CELL, CELL, 0xffffff, dark);
      this.say(this.level, String(s.level), ringX, y + 1, ink, halo);
      view.counter = {x, y, oneLeft: one};
      Object.assign(view.hud, {level: this.level.text, count: this.count.text});
    }

    /* The buttons (levels-spec.md 2.11 and 2.13): Pour and Plant dimmed on rock, where they do nothing; a button's word shows under its
       picture the first time it appears in a run. */
    buttons({k, shown}) {
      this.labels.forEach(l => l.setVisible(false));
      shown.forEach(({id, x, y, r}, i) => {
        const {off, label, glow} = k.buttons[i], ride = id === 'ride' || id === 'dismount', q = r * (ride ? 2.7 : 2.5), size = CELL * r / 23 * (label ? 0.85 : 1.1);
        const near = r / LOOK.btnR * CELL;
        this.pics.put('glow-button', x, y, q, q, ride ? HUD.ride : HUD.gold, 0.65 * glow);
        this.pics.put('hollow', x, y, near, near, 0xffffff, off ? 0.42 : 1);
        this.pics.put('grains', x, y, near, near, 0xffffff, off ? 0.3 : 0.8);
        this.pics.put(id, x, label ? y - r * 0.2 : y, size, size, 0xffffff, off ? 0.42 : 1);
        if (label) {
          const l = this.labels[i], font = (id === 'dismount' ? 8 : 9.5) + 'px';   // the longest word, smaller so that it fits the button
          if (l.style.fontSize !== font) l.setFontSize(font);
          this.say(l, W.BUTTONS[id], x, y + r * 0.62, HUD.rest, HUD.smoke).setAlpha(off ? 0.6 : 1).setVisible(true);
        }
        view.hud.buttons.push({id, glow, word: this.labels[i].visible ? this.labels[i].text : ''});
      });
    }

    /* The floating joystick: a ring of sand, the silent ring (the Silent ring setting) and the thumb; a ripple where it first lands. */
    stick({k, dark}, j) {
      if (k.ripple) for (const lag of [0, 0.22]) {
        const f = clamp((k.ripple.p - lag) / (1 - lag)), size = CELL * (14 + 46 * f) / RIPPLE_R;
        if (f > 0) this.top.put('ripple', k.ripple.x, k.ripple.y, size, size, 0xffffff, 0.75 * (1 - f));
      }
      for (const ring of this.rings) ring.setVisible(!!j);
      if (!j) return;
      for (const ring of this.rings) ring.setPosition(j.ox, j.oy);
      const len = Math.hypot(j.dx, j.dy), m = len ? Math.min(len, view.joyR) / len : 0, x = j.ox + j.dx * m, y = j.oy + j.dy * m;
      this.top.put('thumb-day', x, y, CELL, CELL, 0xffffff, 1 - dark);
      this.top.put('thumb-night', x, y, CELL, CELL, 0xffffff, dark);
    }
  };
}
