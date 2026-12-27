/* Long Tour: the HUD, the tour banner and the joystick, as a Phaser scene over the field (README 10.5 and 10.6). Its camera
   works in CSS pixels (zoom = the pixel ratio), so the HUD keeps its sizes on any screen and never shakes.
   It only draws: the state and the joystick come from the glue (view.get(), view.joystick()). While the ship travels to the
   next tour it shows one travel line (README 4.9).
   The HUD's looks are style B, stencil military (README 4.16): a timer bar along the top edge, "TOUR n" in the corner, the
   upgrade icons top right, a striped banner sliding in at a tour's start, and a red heartbeat vignette at 1 armour. What it
   shows comes from hudModel(); the icons and the banner are painted once into small canvas textures, as the field does with
   its glows, and the vignette is one soft texture whose alpha pulses on play time, so it stops on pause.
   The joystick's looks (README 4.18) are scenes/joystick.js's; this scene owns its images. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {C as LOOK} from '../tuning.js';
import {C, HUD, css, system} from './look.js';
import {SHOT_UPGRADES} from './shots.js';
import * as J from './joystick.js';

const T = S.tuning, H = LOOK.hud;
const EDGE = 24;   // CSS pixels: clear of the frame's corner ornaments
const ICONS = ['fire', 'damage', 'pierce', 'spread', 'speed'];   // left to right; armour has none (the frame's lamps show it)
const SHOTS = new Set(SHOT_UPGRADES);   // grey while a stasis tour is fought: the gun is dead
const RES = 2;     // the icons' textures: pixels per CSS pixel (the pixel ratio is at most 2)
const VIG = 4;     // the vignette's texture: CSS pixels per pixel (it is soft, so a small texture is enough)

/* What the HUD shows for a state (README 4.16): the timer bar (null when hidden) with the share of the tour left and its tone,
   the upgrade icons taken in their order (each with its count and whether it is dead: in a stasis tour's fight, not on the
   card, the choice or travel), and whether the heartbeat is on (at 1 armour, until the run ends). */
export function hudModel(s) {
  const left = T.tourSeconds - s.tourT;
  return {
    bar: s.mode === 'fight'
      ? {left: Math.max(0, Math.min(1, left / T.tourSeconds)), tone: left <= H.lateSeconds ? 'late' : s.stasis ? 'stasis' : 'rifle'}
      : null,
    icons: ICONS.filter(k => s.upgrades[k] > 0).map(k => ({kind: k, count: s.upgrades[k], dead: s.stasis && s.mode === 'fight' && SHOTS.has(k)})),
    heart: s.player.armour === 1 && !s.end,
  };
}

const TONE = {rifle: C.amber, stasis: C.stasisLine, late: C.text};
const font = (size, px = Math.round(size * H.textScale)) => 'bold ' + px + 'px ' + HUD.font;
const gauss = x => Math.exp(-Math.pow(x / H.heart.beatWidth, 2));

/* An upgrade's glyph in a box of size sz centred on (x, y), on a 2D canvas (from the prototype). */
function glyph(c, kind, x, y, sz) {
  const h = sz / 2;
  c.beginPath();
  if (kind === 'fire') {   // three bullets between two rails
    for (let i = 0; i < 3; i++) { const bx = x - h * 0.7 + i * h * 0.7; c.moveTo(bx - h * 0.18, y); c.lineTo(bx + h * 0.18, y); }
    c.moveTo(x - h * 0.85, y - h * 0.55); c.lineTo(x + h * 0.85, y - h * 0.55); c.moveTo(x - h * 0.85, y + h * 0.55); c.lineTo(x + h * 0.85, y + h * 0.55);
  } else if (kind === 'damage') {   // an eight-ray burst
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? h * 0.45 : h * 0.9; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  } else if (kind === 'pierce') {   // an arrow through a plate
    c.moveTo(x - h * 0.9, y); c.lineTo(x + h * 0.9, y); c.moveTo(x + h * 0.45, y - h * 0.4); c.lineTo(x + h * 0.9, y); c.lineTo(x + h * 0.45, y + h * 0.4);
    c.moveTo(x - h * 0.05, y - h * 0.85); c.lineTo(x - h * 0.05, y - h * 0.25); c.moveTo(x - h * 0.05, y + h * 0.25); c.lineTo(x - h * 0.05, y + h * 0.85);
  } else if (kind === 'spread') {   // three fanned lines
    for (const a of [-0.55, 0, 0.55]) { c.moveTo(x, y + h * 0.85); c.lineTo(x + Math.sin(a) * h * 1.6, y + h * 0.85 - Math.cos(a) * h * 1.6); }
  } else if (kind === 'speed') {   // a double chevron
    for (const dx of [-h * 0.45, h * 0.3]) { c.moveTo(dx + x - h * 0.3, y - h * 0.7); c.lineTo(dx + x + h * 0.25, y); c.lineTo(dx + x - h * 0.3, y + h * 0.7); }
  }
  c.stroke();
}

/* Hazard stripes in colour on the dark ink, as a pattern for a 2D canvas. */
function stripes(c, color, size) {
  const p = document.createElement('canvas'), g = p.getContext('2d');
  p.width = p.height = size * 2;
  g.fillStyle = css(HUD.track); g.fillRect(0, 0, size * 2, size * 2); g.fillStyle = color;
  for (let k = -2; k < 4; k++) {
    g.beginPath(); g.moveTo(k * size, 0); g.lineTo(k * size + size, 0); g.lineTo(k * size - size, size * 2); g.lineTo(k * size - size * 2, size * 2);
    g.closePath(); g.fill();
  }
  return c.createPattern(p, 'repeat');
}

/* Text with the stencil look's dark outline, on a 2D canvas. */
function inked(c, str, x, y, size, color) {
  c.font = font(size); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = H.outline; c.lineJoin = 'round'; c.strokeStyle = css(HUD.track); c.strokeText(str, x, y);
  c.fillStyle = css(color); c.fillText(str, x, y);
}

export function hudScene(Phaser, view) {
  return class HudScene extends Phaser.Scene {
    constructor() { super('lt-hud'); }

    create() {
      const d = view.dpr();
      const text = (size, color) => this.add.text(0, 0, '', {fontFamily: HUD.font, fontStyle: 'bold', fontSize: Math.round(size * H.textScale) + 'px',
        color: css(color), stroke: css(HUD.track), strokeThickness: H.outline, resolution: d});
      this.keys = new Set();   // the textures this scene painted, let go with the scene
      this.paintIcons();
      this.gBar = this.add.graphics();
      this.tourText = text(12, C.dim).setOrigin(0, 0.5).setPosition(EDGE, EDGE);
      this.bladeText = text(12, C.stasisLine).setOrigin(0, 0.5).setPosition(EDGE, EDGE + 16).setText(W.HUD.blade);
      this.icons = ICONS.map(() => this.add.image(0, 0, '__DEFAULT').setScale(1 / RES).setVisible(false));
      this.counts = ICONS.map(() => text(H.count, C.dim).setOrigin(0.5, 0.5).setVisible(false));
      this.travelText = text(14, C.dim).setOrigin(0.5, 0.5).setAlign('center');
      this.banner = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0.5).setVisible(false);
      this.heart = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setVisible(false);
      this.gEdge = this.add.graphics();
      // the joystick, over everything: its textures, painted once for the run's ship, and a pool of images drawn in order
      this.joystick = J.tracker(LOOK.joystick, LOOK.joyR, view.reducedMotion);
      this.joyColours = J.paint((key, n, paint) => this.canvas(key, n, n, paint), LOOK.joystick, LOOK.joyR, view.ship);
      this.joyImgs = Array.from({length: J.imagesMax(LOOK.joystick, LOOK.joyR)}, () => this.add.image(0, 0, '__DEFAULT').setVisible(false));
      this.joyUsed = this.joyShown = 0;
      this.putJoy = (key, x, y, scale, alpha, {tint = 0xffffff, add = false, turn = 0}) => {
        const img = this.joyImgs[this.joyUsed++];
        if (!img) return;
        if (img.texture.key !== key) img.setTexture(key);
        img.setPosition(x, y).setScale(scale).setRotation(turn).setTint(tint).setAlpha(alpha)
          .setBlendMode(add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL).setVisible(true);
      };
      this.heartLevel = 0; this.lastT = 0;   // the heartbeat's level, fading in and out on play time
      this.refit = () => {
        const dd = view.dpr(), w = this.scale.width / dd, h = this.scale.height / dd;
        this.w = w; this.h = h;
        this.cameras.main.setViewport(0, 0, this.scale.width, this.scale.height).setOrigin(0, 0).setZoom(dd).setScroll(0, 0);
        this.travelText.setPosition(w / 2, h * 0.3).setWordWrapWidth(Math.max(40, w - 40));
        if (this.banner.visible) this.paintBanner(view.get());   // at the new width, at once: a paused scene has no update to do it
        this.paintHeart();
      };
      this.refit();
      this.scale.on('resize', this.refit);
      // 'destroy', not 'shutdown': Restart and Play again remove the scene, and Phaser does not shut a removed scene down first
      this.events.once('destroy', () => {
        this.scale.off('resize', this.refit);
        for (const k of this.keys) if (this.textures.exists(k)) this.textures.remove(k);
      });
    }

    /* A canvas texture of n by m pixels, painted by paint(ctx); kept until the scene goes unless let go. */
    canvas(key, n, m, paint) {
      if (this.textures.exists(key)) this.textures.remove(key);
      const tex = this.textures.createCanvas(key, Math.max(1, Math.ceil(n)), Math.max(1, Math.ceil(m)));
      paint(tex.getContext());
      tex.refresh();
      this.keys.add(key);
      return key;
    }

    drop(key) { if (key && this.textures.exists(key)) this.textures.remove(key); this.keys.delete(key); }

    /* Each upgrade's plate, lit and dead, once. */
    paintIcons() {
      const n = H.icon + 2 * H.iconPad;
      for (const kind of ICONS) for (const dead of [false, true]) {
        this.canvas(`lt-hud-${kind}-${dead ? 'dead' : 'lit'}`, n * RES, n * RES, c => {
          c.setTransform(RES, 0, 0, RES, 0, 0);
          c.fillStyle = css(dead ? HUD.deadPlate : HUD.plate); c.fillRect(H.iconPad, H.iconPad, H.icon, H.icon);
          c.strokeStyle = css(dead ? HUD.dead : C.amber); c.lineWidth = H.plateLine; c.strokeRect(H.iconPad, H.iconPad, H.icon, H.icon);
          c.lineWidth = H.glyphLine; c.lineCap = 'round'; c.lineJoin = 'round';
          glyph(c, kind, n / 2, n / 2, H.icon * H.glyph);
        });
      }
    }

    /* The vignette at full strength, for the play area's size: a red band of one width (H.heart.band, CSS pixels) along every
       edge, fading inwards (H.heart.curve), clear inside; no edge line (that is drawn on gEdge). Thinner since the playtest of
       2026-12-22: the old radial gradient reached far in at the top and bottom of an upright phone. */
    paintHeart() {
      const {w, h} = this, key = `lt-hud-heart-${Math.round(w)}x${Math.round(h)}`;
      if (key === this.heartKey) return;
      this.drop(this.heartKey);
      this.heartKey = this.canvas(key, w / VIG, h / VIG, c => {
        const pw = c.canvas.width, ph = c.canvas.height, img = c.createImageData(pw, ph);
        const [r, gg, b] = [16, 8, 0].map(k => (HUD.heart >> k) & 255), band = H.heart.band / VIG;
        for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
          const d = Math.min(x + 0.5, pw - x - 0.5, y + 0.5, ph - y - 0.5), i = (y * pw + x) * 4;   // to the nearest edge
          img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b;
          img.data[i + 3] = Math.round(255 * Math.pow(Math.max(0, 1 - d / band), H.heart.curve));
        }
        c.putImageData(img, 0, 0);
      });
      this.heart.setTexture(this.heartKey).setDisplaySize(w, h);
    }

    /* The banner for this tour at the play area's width: hazard stripes, a dark middle with ink rules, and the words. */
    paintBanner(s) {
      const {w} = this, d = view.dpr(), B = H.banner, key = `lt-hud-banner-${s.tour}-${s.stasis ? 's' : 'r'}-${Math.round(w)}@${d}`;
      if (key === this.bannerKey) return;
      this.drop(this.bannerKey);
      const accent = css(s.stasis ? C.stasisLine : C.amber), top = (B.h - B.middle) / 2;
      this.bannerKey = this.canvas(key, w * d, B.h * d, c => {
        c.setTransform(d, 0, 0, d, 0, 0);
        c.fillStyle = stripes(c, accent, B.stripe); c.fillRect(0, 0, w, B.h);
        c.fillStyle = css(HUD.plate); c.fillRect(0, top, w, B.middle);
        c.fillStyle = css(HUD.track); c.fillRect(0, top - 1, w, 1); c.fillRect(0, top + B.middle, w, 1);
        if (s.stasis) {
          const [title, sub] = W.HUD.stasisBanner.split('\n');
          inked(c, title, w / 2, B.h / 2 + B.titleY, B.stasisSize, C.stasisLine);
          inked(c, sub.toUpperCase(), w / 2, B.h / 2 + B.subY, B.subSize, C.text);
        } else inked(c, W.HUD.banner(s.tour, view.ship), w / 2, B.h / 2, B.size, C.text);
      });
      this.banner.setTexture(this.bannerKey).setDisplaySize(w, B.h);
    }

    set(obj, value) { if (obj.text !== value) obj.setText(value); }

    update() {
      const s = view.get(), fight = s.mode === 'fight', m = hudModel(s), {w, h} = this, rm = view.reducedMotion;
      // 20: the timer bar along the top edge, notched every few seconds (hidden on the jump card and while travelling)
      const gb = this.gBar.clear();
      if (m.bar) {
        gb.fillStyle(HUD.track, HUD.trackA).fillRect(0, 0, w, H.track);
        gb.fillStyle(TONE[m.bar.tone], 1).fillRect(0, 0, w * m.bar.left, H.bar);
        gb.fillStyle(HUD.notch, 1);
        for (let i = 1; i < T.tourSeconds / H.notchEvery; i++) gb.fillRect(w * i * H.notchEvery / T.tourSeconds - H.notch / 2, 0, H.notch, H.bar);
      }
      // the tour (its seconds are the bar now) and the weapon (the armour shows only in the frame's lamps, README 4.13)
      this.set(this.tourText, W.HUD.tour(s.tour));
      this.bladeText.setVisible(fight && s.stasis);
      // 21: the upgrade icons, top right, right-aligned in a fixed order; the shot icons grey in a stasis tour
      let x = w - EDGE - H.icon / 2;
      for (let i = 0; i < ICONS.length; i++) {
        const icon = m.icons[m.icons.length - 1 - i], img = this.icons[i], count = this.counts[i];
        img.setVisible(!!icon); count.setVisible(!!icon && icon.count > 1);
        if (!icon) continue;
        const key = `lt-hud-${icon.kind}-${icon.dead ? 'dead' : 'lit'}`;
        if (img.texture.key !== key) img.setTexture(key);
        img.setPosition(x, EDGE);
        if (icon.count > 1) {
          this.set(count, '×' + icon.count);
          const col = css(icon.dead ? HUD.dead : C.dim);
          if (count.style.color !== col) count.setColor(col);
          count.setPosition(x, EDGE + H.icon / 2 + H.countY);
        }
        x -= H.iconGap;
      }
      // 22: the banner at the start of each tour, sliding in from the left and fading out at its end (at once with reduced motion)
      const B = H.banner, banner = fight && s.tourT < LOOK.bannerSeconds;
      this.banner.setVisible(banner);
      if (banner) {
        this.paintBanner(s);
        const p = rm ? 1 : Math.min(1, s.tourT / B.slide), ease = 1 - Math.pow(1 - p, 3);
        const out = rm ? 1 : Math.max(0, Math.min(1, (LOOK.bannerSeconds - s.tourT) / B.slide));
        this.banner.setPosition(-w * (1 - ease), h * 0.3).setAlpha(out);
      }
      // while travelling (README 4.9): one line, picked by the next tour's system
      const travelling = s.mode === 'travel';
      this.travelText.setVisible(travelling);
      if (travelling && this.travelFor !== s.tour) {
        this.travelFor = s.tour;
        this.set(this.travelText, W.TRAVEL[system(view.seed, s.tour).line]);
      }
      // 23: the heartbeat at 1 armour, a double thump on play time (so it stops on pause); still with reduced motion
      const V = H.heart, dt = Math.max(0, s.t - this.lastT);
      this.lastT = s.t;
      const want = m.heart ? 1 : 0;
      this.heartLevel += Math.sign(want - this.heartLevel) * Math.min(Math.abs(want - this.heartLevel), dt / V.fade);
      const ge = this.gEdge.clear(), on = this.heartLevel > 0.001;
      this.heart.setVisible(on);
      if (on) {
        const p = (s.t % V.every) / V.every, beat = gauss(p) + V.secondAt * gauss(p - V.second / V.every) + gauss(p - 1);
        const a = this.heartLevel * (rm ? V.still : V.low + (V.high - V.low) * Math.min(1, beat));
        this.heart.setAlpha(a);
        ge.lineStyle(V.edge, HUD.heart, Math.min(1, a * V.edgeGain)).strokeRect(V.edge / 2, V.edge / 2, w - V.edge, h - V.edge);
      }
      // the floating joystick (README 4.18), dying back to its centre once let go, over the jump card's first moment too
      const joy = this.joystick(view.joystick(), {fight, stasis: s.stasis, t: s.t});
      this.joyUsed = 0;
      if (joy) J.draw(this.putJoy, joy, LOOK.joystick, this.joyColours);
      for (let i = this.joyUsed; i < this.joyShown; i++) this.joyImgs[i].setVisible(false);
      this.joyShown = this.joyUsed;
    }
  };
}
