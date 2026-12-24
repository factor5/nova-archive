/* Spice Run: the HUD over the world, as a Phaser scene (README 12.6): a vision's amber haze at the screen's edges, the noise meter
   with what the worm is doing under it, the level and its spice, the Pour, Plant, Ride and Dismount buttons, and the floating
   joystick. Its camera works in CSS pixels (zoom = the pixel ratio), so the HUD keeps its sizes on any screen and never shakes; text
   is drawn at the pixel ratio's resolution. It only draws: the state, the buttons and the joystick come from the glue (view). The
   buttons use the same flask and device drawings as the world, and a small worm's head of their own (look.js). */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {C as LOOK} from '../tuning.js';
import {COL, SPICE, mix, css, circle, rect, line, drawFlask, drawDevice, drawWormHead} from './look.js';

const FONT = 'monospace';
const HAZE_STEPS = 8;   // the haze's bands from each edge inward (8 steps of 4 strips: 32 rectangles)

/* What the line under the noise meter says (with two worms: stuck or searching if either is, under the sand only while both are). */
export function status(s) {
  const C = s.tuning;
  if (s.ride) return s.ride.t <= C.rideWarn ? W.STATUS.rideEnding : W.STATUS.riding;
  if (s.worms.some(w => w.stuck > 0)) return W.STATUS.stuck;
  if (s.beacon) return W.STATUS.device;
  if (s.noise > S.hearAt(s)) return W.STATUS.loud;
  if (s.worms.some(w => w.state === 'hunt')) return W.STATUS.searching;
  if (s.worms.every(w => w.dive !== 'up')) return W.STATUS.under;
  return W.STATUS.quiet;
}

export function hudScene(Phaser, view) {
  return class HudScene extends Phaser.Scene {
    constructor() { super('dune-hud'); }

    create() {
      const d = view.dpr();
      const text = size => this.add.text(0, 0, '', {fontFamily: FONT, fontSize: size + 'px', color: css(COL.ink), resolution: d});
      this.g = this.add.graphics();
      this.statusText = text(12).setOrigin(0, 0);
      this.levelText = text(14).setOrigin(1, 0);
      this.labels = Array.from({length: 3}, () => text(11).setOrigin(0.5, 0.5).setVisible(false));
      this.oneLeftSince = null;   // one spice left to gather: the run time the counter began to show it
      this.gTop = this.add.graphics();   // the joystick, over everything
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

    update() {
      const s = view.get(), C = s.tuning, g = this.g.clear(), top = this.gTop.clear(), w = this.w, h = this.h;
      const dark = view.dark || 0, hud = mix(COL.ink, COL.hudNight, dark);
      // the text at the top turns light too once the storm's dark band lies under it
      const [from, to] = LOOK.hudUnder, band = Math.min(1, Math.max(0, (view.storm.front - from) / (to - from)));
      const words = mix(hud, COL.hudNight, band);
      // a vision: a soft amber haze at the screen's edges, pulsing gently (still with reduced motion)
      const vd = S.visionDepth(s);
      if (vd > 0) {
        const b = Math.min(w, h) * 0.16, th = b / HAZE_STEPS, pulse = view.reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(s.vision.t * 3);
        for (let i = 0; i < HAZE_STEPS; i++) {
          const e = th * i, op = 0.32 * (1 - i / HAZE_STEPS) * vd * pulse, side = Math.max(0, h - 2 * e - 2 * th);
          rect(g, 0, e, w, th, {fill: COL.haze, op});
          rect(g, 0, h - e - th, w, th, {fill: COL.haze, op});
          rect(g, e, e + th, th, side, {fill: COL.haze, op});
          rect(g, w - e - th, e + th, th, side, {fill: COL.haze, op});
        }
      }
      // the noise meter (top left); at night its background turns brighter, so its dark fill stays easy to read
      const mw = Math.min(160, w * 0.42), mx = 12, my = 12, heard = S.hearAt(s), loud = s.noise > heard;
      rect(g, mx, my, mw, 14, {fill: COL.quiet, line: COL.ink, lw: 2, op: 0.55 + 0.35 * dark, radius: 4});
      rect(g, mx + 2, my + 2, Math.max(0, (mw - 4) * s.noise), 10, {fill: loud ? COL.ink : COL.meter, op: loud ? 1 : 0.6, radius: 3});
      line(g, mx + 2 + (mw - 4) * heard, my - 3, mx + 2 + (mw - 4) * heard, my + 17, COL.ink, 2);
      this.statusText.setText(status(s)).setColor(css(words)).setPosition(mx, my + 18);
      // the level and its spice (top right); with one left to gather it turns rose, deep by day and pale at night or over the storm,
      // with one small pulse as it changes (README 10.9; no pulse with reduced motion)
      const target = S.target(s), oneLeft = target - s.levelSpice === 1, levelWords = W.levelLine(s.level, s.levelSpice, target);
      if (!oneLeft) this.oneLeftSince = null;
      else if (this.oneLeftSince === null) this.oneLeftSince = s.t;
      const beat = oneLeft && !view.reducedMotion ? Math.min(1, (s.t - this.oneLeftSince) / LOOK.leftPulse) : 1;
      this.levelText.setText(levelWords).setPosition(w - 12, my).setScale(1 + 0.22 * Math.sin(beat * Math.PI))
        .setColor(css(oneLeft ? mix(mix(SPICE.leftDay, SPICE.leftNight, dark), SPICE.leftNight, band) : words));
      const share = `${s.levelSpice}/${target}`.length / levelWords.length;   // of the line, that is the counter (monospace, at its right end)
      view.counter = {x: w - 12 - this.levelText.width * share / 2, y: my + this.levelText.height / 2, oneLeft};
      // the buttons (levels-spec.md 2.11 and 2.13): Pour and Plant dimmed on rock, where they do nothing; Ride and Dismount show a
      // worm's head with a gold rim
      const onRock = S.onRock(s), buttons = view.buttons();
      this.labels.forEach((l, i) => l.setVisible(i < buttons.length));
      buttons.forEach((b, i) => {
        const item = b.id === 'water' || b.id === 'device', op = onRock && item ? 0.45 : 1;
        circle(g, b.x, b.y, b.r, {fill: COL.btn, line: item ? COL.hudNight : COL.gold, lw: 2, op: 0.55 * op});
        if (b.id === 'water') drawFlask(g, b.x, b.y - 6, LOOK.flaskR, 1, 1.5);
        else if (b.id === 'device') drawDevice(g, b.x, b.y - 6, C.deviceR, 1, 1.5);
        else drawWormHead(g, b.x, b.y - 6, 9, {rim: COL.gold, lw: 2.25});
        this.labels[i].setText(W.BUTTONS[b.id]).setFontSize(b.id === 'dismount' ? 9 : 11).setColor(css(COL.hudNight))
          .setAlpha(op).setPosition(b.x, b.y + b.r * 0.62);
      });
      // the floating joystick; its inner ring (the Silent ring setting) marks where you walk silently, at this run's quietBelow
      const j = view.joystick();
      if (j) {
        const R = view.joyR;
        circle(top, j.ox, j.oy, R, {line: hud, lw: 2, op: 0.5});
        if (view.ring) circle(top, j.ox, j.oy, LOOK.joyDead + (R - LOOK.joyDead) * Math.pow(C.quietBelow, 1 / LOOK.joyCurve), {line: hud, lw: 1.5, op: 0.35});
        const len = Math.hypot(j.dx, j.dy), m = Math.min(len, R);
        const kx = len ? j.ox + j.dx / len * m : j.ox, ky = len ? j.oy + j.dy / len * m : j.oy;
        circle(top, kx, ky, 16, {line: hud, lw: 3, op: 0.45});
      }
    }
  };
}
