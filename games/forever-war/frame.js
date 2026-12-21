/* Long Tour: the frame that reacts to play (README 4.13). It fills the engine's strip (games/engine/README.md, "The frame's
   strip and marks") with three instruments: the armour lamps on the left, the split-flap "years at home" counter in the middle
   and the tech-gap gauge on the right. It sets the marks frame.css styles: hit (the red edge and a lamp's flicker), stasis (the
   violet tint), jump (the spirals' spin), tour (the wear on the steel) and armour. It only shows the state: the glue hands it
   each frame's events and the state (game.js). The engine empties the strip and the marks before every run. */
import * as S from './sim/index.js';
import {FRAME} from './scenes/text.js';
import {C} from './tuning.js';

const LAMPS = S.tuning.armourMax;   // a fixed slot for the most armour a player can have, so the counter never moves
const DIGITS = 5;

/* The gauge's lit segments: YOU one per upgrade taken, FOE one per foeYears years at home; once either passes the bar's
   segments, both drop by the same amount, so the gap still shows. */
export function gaugeCounts(upgradesTaken, years, f = C.frame) {
  const you = upgradesTaken, foe = Math.floor(years / f.foeYears);
  const over = Math.max(0, you - f.segments, foe - f.segments);
  return {you: Math.max(0, you - over), foe: Math.max(0, foe - over)};   // a gap wider than a bar: the behind bar is empty
}

/* The upgrades taken (the gauge's YOU) and the counter's digits; the tests use them too. */
export const taken = s => Object.values(s.upgrades).reduce((a, b) => a + b, 0);
export const digitsOf = n => String(Math.min(10 ** DIGITS - 1, Math.max(0, n))).padStart(DIGITS, '0');

export function createFrame({strip, set}, {reducedMotion}) {
  const f = C.frame;
  const el = (tag, cls, parent, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };

  // the armour lamps: lit, dark (lost) or an empty socket beyond the most armour this run has had
  const lamps = el('div', 'ltf-lamps');
  lamps.setAttribute('role', 'img');
  const lampEls = Array.from({length: LAMPS}, () => el('i', 'ltf-lamp', lamps));
  // the split-flap counter: five cells, each rolling forward a digit at a time to the new years
  const years = el('div', 'ltf-years');
  years.setAttribute('role', 'img');
  const lab = el('span', 'ltf-lab', years);
  lab.append(FRAME.years[0], el('br'), FRAME.years[1]);
  const cellBox = el('span', 'ltf-cells', years);
  const cells = Array.from({length: DIGITS}, () => ({el: el('b', 'ltf-cell', cellBox, '0'), cur: 0, to: 0, next: 0}));
  // the tech-gap gauge: YOU above FOE
  const gauge = el('div', 'ltf-gauge');
  gauge.setAttribute('role', 'img');
  const bar = (cls, label) => {
    const b = el('div', 'ltf-bar ' + cls, gauge);
    el('span', 'ltf-bl', b, label);
    return Array.from({length: f.segments}, () => el('i', '', b));
  };
  const you = bar('you', FRAME.you), foe = bar('foe', FRAME.foe);
  strip.append(lamps, years, gauge);

  let had = S.tuning.armour, lost = -1, hitAt = null, jumpAt = null, shown = {};
  const marks = {};
  const mark = (name, value) => { if (marks[name] !== value) { marks[name] = value; set(name, value); } };
  const once = (key, value, fn) => { if (shown[key] !== value) { shown[key] = value; fn(); } };

  function setYears(n, now) {
    const d = digitsOf(n);
    years.setAttribute('aria-label', FRAME.counter(n));
    cells.forEach((c, i) => {
      c.to = +d[i];
      if (reducedMotion) { c.cur = c.to; c.el.textContent = d[i]; }   // with reduced motion the digits change at once
      else c.next = now + i * f.flapStagger;
    });
  }

  function roll(now) {
    for (const c of cells) {
      if (c.cur === c.to || now < c.next) continue;
      c.cur = (c.cur + 1) % 10;
      c.el.textContent = String(c.cur);
      c.next = now + f.flapMs;
      if (c.el.animate) c.el.animate([{transform: 'scaleY(1)'}, {transform: 'scaleY(.15)'}, {transform: 'scaleY(1)'}], f.flapMs);
    }
  }

  return {
    /* The frame's events, in order: an armour hit, a jump. */
    events(events, s) {
      for (const e of events) {
        if (e.type === 'hurt') { hitAt = s.t; lost = Math.max(0, e.armour); }
        else if (e.type === 'jumped') { jumpAt = s.t; setYears(e.total, performance.now()); }
      }
    },
    draw(s) {
      const armour = Math.max(0, s.player.armour);
      had = Math.max(had, armour);
      if (armour > lost) lost = -1;   // the lost lamp lit again by an armour upgrade
      once('lamps', armour + '/' + had + '/' + lost, () => {
        lampEls.forEach((l, i) => {
          l.dataset.lamp = i < armour ? 'on' : i < had ? 'off' : 'socket';
          l.classList.toggle('lost', i === lost);
        });
        lamps.setAttribute('aria-label', FRAME.lamps(armour, LAMPS));
      });
      const g = gaugeCounts(taken(s), s.years);
      once('gauge', g.you + '/' + g.foe, () => {
        you.forEach((i, k) => i.classList.toggle('on', k < g.you));
        foe.forEach((i, k) => i.classList.toggle('on', k < g.foe));
        gauge.setAttribute('aria-label', FRAME.gauge(g.you, g.foe));
      });
      once('years', -1, () => setYears(s.years, performance.now()));   // the first frame: no roll from nothing
      roll(performance.now());
      mark('hit', hitAt != null && s.t - hitAt < f.hitSeconds);
      mark('jump', jumpAt != null && s.t - jumpAt < f.jumpSeconds);
      mark('stasis', !!s.stasis);
      mark('tour', s.tour);
      mark('armour', armour);
    },
  };
}
