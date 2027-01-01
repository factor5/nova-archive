/* Icebreaker, the voice of Coolant: pressure under water, hollow pipes that groan and waver, and ice that cracks with a falling chirp (README 9.2). What a voice is: index.js. */
import {PULL, TAU, bell, body, buf, curve, deep, drive, dying, fall, filt, flutter, growl, hold, hump, loop, osc, swell, throb} from './kit.js';

const pipe = body([[1, 1, .3], [3.02, .9, .22], [5.07, .6, .14], [7.1, .3, .09]]);   // only the odd overtones, as in a closed tube
function groan(b, t, d, f, g, e, w = 5) {
  const F = curve(f), waver = u => 1 + .035 * Math.sin(TAU * w * u * d / 2 + Math.sin(TAU * u * 1.3));
  for (const [r, a] of [[1, 1], [3, .95], [5, .6], [7, .25]]) osc(b, t, d, {f: u => F(u) * r * waver(u), g: g * a, e});
}
const ice = (b, t, g, hi, lo, d) => osc(b, t, d, {f: u => lo + (hi - lo) * Math.exp(-u * 11), g, e: fall(4)});
const bubble = (b, t, d, f) => osc(b, t, d, {f, e: bell(.7)});
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.21 - .06 * l, .75]]) { deep(b, t, [140, 50], .3, g, 3 + 2 * l); pipe(b, t, 124, g * (.16 + .2 * l), .8); } };

export const coolant = {
  id: 'coolant', room: {d: 1.44, dark: [1500, 260], pre: .015}, wet: .28,
  buzz: {lock: 12, join: [40, 50, 25], crack: [240, 90, 140, 90, 70], brk: [20, 40, 100], creep: [25, 50, 12], arm: [40, 260, 60, 230, 90, 190, 130, 130, 240],
    beat: l => [45 + 40 * l, 115, 30 + 34 * l], burn: [300, 40, 260], dead: [110, 840, 90, 1110, 70, 380, 40, 1460, 220], start: [80, 60, 220], best: [50, 60, 100]},
  make: {
    release() { const b = buf(.2); pipe(b, 0, 311, 1, .6); return b; },
    lock() { const b = buf(.42); deep(b, 0, [165, 58], .28); pipe(b, 0, 247, 1.1, 1.25); return b; },
    join(l) { const d = .6 + .8 * l, b = buf(d); groan(b, 0, d, [104, 92 - 14 * l], 1, hump(.14, 3.5)); return b; },
    run(d) { const b = buf(d); groan(b, 0, d, [70, 196], 1, swell(1.3), 7); return b; },
    crack() { const b = buf(3.2); ice(b, 0, .9, 6500, 180, .5); deep(b, 0, [200, 36], 1, 1.1, 5); groan(b, .1, 2.9, [98, 58], .45, hump(.08, 3)); return b; },
    grid() { const b = buf(1.1); deep(b, 0, [150, 46], .5, 1, 4); pipe(b, 0, 196, 1.3, 3); return b; },
    strain() { const b = buf(.62); groan(b, 0, .62, [165, 262], 1, swell(.6), 14); return b; },
    brk() { const b = buf(.8); ice(b, 0, 1.2, 7000, 260, .45); deep(b, 0, [200, 58], .3, .8, 4); return b; },
    creep() { const b = buf(.35); ice(b, 0, 1, 3800, 420, .3); return b; },
    shard() { const b = buf(1.3); groan(b, 0, PULL, [98, 220], .9, swell(2), 9); deep(b, PULL, [190, 48], .45, 1.1, 4); pipe(b, PULL, 165, 1.1, 2); return b; },
    gain() { const b = buf(.8); pipe(b, 0, 370, .7, .5); pipe(b, .1, 220, 1.2, 1.6); deep(b, .1, [160, 58], .28, .8); return b; },
    frost() { const b = buf(1.1); groan(b, 0, 1.05, [262, 233], 1, bell(1.2), 9); return b; },
    shake() { const b = buf(.3); ice(b, 0, 1, 5600, 700, .22); return b; },
    arm(d) { const b = buf(d); groan(b, 0, d, [62, 124], 1, swell(1.3), 9); return drive(throb(b, u => 6 + 14 * u, flutter(.35)), 3); },
    deny() { const b = buf(.16); deep(b, 0, [170, 95], .12); pipe(b, 0, 139, .5, .4); return b; },
    beat(l) { const b = buf(.6); beat(b, l); return b; },
    bed() { const b = buf(6.6); groan(b, 0, 6.6, 73, 1, u => .75 + .25 * Math.sin(TAU * 2.2 * u), 1.5); return filt(loop(b), 'lp', 700); },
    burn() { const b = buf(1.2); ice(b, 0, 1, 7500, 300, .4); growl(b, 0, 1.2, {f: [150, 330], am: [26, 44], form: [450, 1500], e: hold, k: 5, air: 0, shake: .04}); groan(b, 0, 1.2, [150, 330], .4, hold, 20); return b; },
    dead() { return dying(x => beat(x, 1), b => groan(b, 0, 3.8, [147, 40], .5, hump(.05, 1.4), 3)); },
    click() { const b = buf(.08); pipe(b, 0, 740, 1, .16); return b; },
    start() { const b = buf(2.3); groan(b, 0, .9, [62, 131], .6, swell(1.4)); deep(b, .9, [180, 40], .9, 1.1, 4); pipe(b, .9, 110, .5, 4); return b; },
    pause() { const b = buf(.5); bubble(b, 0, .4, [420, 170]); return b; },
    resume() { const b = buf(.45); bubble(b, 0, .36, [170, 420]); return b; },
    best() { const b = buf(1.4); deep(b, 0, [160, 50], .35, .8); groan(b, 0, 1.3, [110, 123], .7, hump(.06, 3)); return b; },
    newbest() { const b = buf(3); deep(b, 0, [190, 40], .9, 1, 4); groan(b, 0, 2.9, [82, 98], .55, hump(.05, 2.6)); groan(b, 0, 2.9, [123, 147], .35, hump(.05, 2.6)); return b; },
  },
};
