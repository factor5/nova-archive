/* Icebreaker, the voice of Hollow: stone that grinds on stone, tearing roots and a drip in a very deep cave (README 9.2). What a voice is: index.js. */
import {PULL, SR, TAU, bell, between, body, buf, creak, curve, deep, drive, dying, fall, flat, growl, hit, hold, hump, loop, noise, osc, put, swell} from './kit.js';

const stone = body([[1, 1, .075], [1.42, .8, .06], [2.13, .6, .04], [3.3, .3, .025]]);
/* Stone on stone: it catches about rate times a second, never evenly. */
function grind(b, t, d, g, e, f, rate = 34) {
  const x = buf(d), R = curve(rate);
  let left = 0, now = 0, to = 0;
  noise(x, 0, d, {f, q: .8, e: flat});
  for (let i = 0; i < x.length; i++) {
    if (left-- <= 0) { to = .1 + Math.pow(between(0, 1), 2) * 1.6; left = SR / R(i / x.length) * between(.4, 1.6); }
    now += (to - now) * .006; x[i] *= now;
  }
  put(b, x, t, g, e);
}
const drip = (b, t, f, g = 1) => { osc(b, t, .09, {f: [f * .72, f * 1.25], g, e: fall(5)}); hit(b, t + .004, f, [[1, .3, .12]], {g}); };
const root = (b, t, d, rate, g, e) => creak(b, t, d, {rate, tones: [430, 1010], len: .022, e: u => g * e(u), wild: .75});
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.22 - .06 * l, .75]]) { deep(b, t, [130, 44], .3, g, 3 + 2 * l); grind(b, t, .13, g * (.6 + .6 * l), fall(4), 340); } };

export const hollow = {
  id: 'hollow', room: {d: 3.24, dark: [2400, 320], pre: .06}, wet: .294,
  buzz: {lock: 16, join: 50, crack: [90, 30, 130, 30, 320], brk: [30, 20, 30, 20, 90], creep: [18, 24, 18], arm: [50, 240, 70, 210, 100, 170, 140, 120, 300],
    beat: l => [50 + 45 * l, 130, 35 + 38 * l], burn: [90, 15, 90, 15, 440], dead: [130, 820, 100, 1100, 80, 370, 40, 1460, 260], start: [60, 30, 90, 30, 250], best: [40, 30, 140]},
  make: {
    release() { const b = buf(.14); stone(b, 0, 760, .5, .6); grind(b, 0, .07, 2, fall(3), 1500, 200); return b; },
    lock() { const b = buf(.4); deep(b, 0, [150, 50], .3); stone(b, 0, 205, .8, 1.6); grind(b, 0, .22, 3, fall(3), 900, 90); return b; },
    join(l) { const d = .5 + .7 * l, b = buf(d); grind(b, 0, d, 1, hump(.08, 3), 520 - 170 * l, [40, 26]); return b; },
    run(d) { const b = buf(d); grind(b, 0, d, 1, swell(1.2), [240, 900], [16, 60]); return b; },
    crack() { const b = buf(3.3); deep(b, 0, [190, 34], 1.1, 1.2, 5); grind(b, .02, 3.2, 1.6, hump(.03, 4), [620, 150], [44, 10]); return b; },
    grid() { const b = buf(1.1); grind(b, 0, .5, .8, swell(1.2), 420, 30); deep(b, .48, [150, 44], .5, 1, 4); stone(b, .48, 185, .6, 2); return b; },
    strain() { const b = buf(.62); root(b, 0, .62, [24, 90], 1, swell(.5)); return b; },
    brk() { const b = buf(.8); root(b, 0, .42, [240, 60], 2.2, fall(2)); stone(b, 0, 240, .9, 2); deep(b, 0, [190, 52], .35, 1, 4); return b; },
    creep() { const b = buf(.36); root(b, 0, .32, [60, 130], 1, bell(.6)); return b; },
    shard() { const b = buf(1.2); grind(b, 0, PULL, 1, swell(2), [300, 900], [20, 70]); deep(b, PULL, [180, 44], .5, 1.1, 4); stone(b, PULL, 185, .8, 2); return b; },
    gain() { const b = buf(.7); stone(b, 0, 430, .7); stone(b, .1, 215, 1, 2); deep(b, .1, [150, 52], .3, .9); return b; },
    frost() { const b = buf(1.1); root(b, 0, 1.05, [9, 26], 1, bell(.8)); return b; },
    shake() { const b = buf(.3); stone(b, 0, 540, .8, .8); grind(b, 0, .16, 1.6, fall(3), 1800, 150); return b; },
    arm(d) { const b = buf(d); grind(b, 0, d, 1.1, swell(1.3), [280, 700], [12, 40]); growl(b, 0, d, {f: [36, 70], am: [9, 20], form: [260, 620], k: 3, air: .2, shake: .08, g: .5}); return b; },
    deny() { const b = buf(.14); stone(b, 0, 160, 1, 1.2); deep(b, 0, [150, 85], .12, .5); return b; },
    beat(l) { const b = buf(.6); beat(b, l); return b; },
    bed() { const b = buf(6.6); noise(b, 0, 6.6, {f: u => 240 + 60 * Math.sin(TAU * 2.2 * u), q: 3, e: flat}); drip(b, 1.2, 980, .5); drip(b, 4.3, 1240, .4); return loop(b); },
    burn() { const b = buf(1.2); deep(b, 0, [230, 40], .7, 1, 5); grind(b, 0, 1.2, 2, hold, [500, 1600], 70); root(b, 0, 1.2, [120, 160], .6, hold); return drive(b, 3); },
    dead() { return dying(x => beat(x, 1), b => grind(b, 0, 3.6, 1.2, hump(.04, 1.6), [700, 150], [40, 8])); },
    click() { const b = buf(.08); stone(b, 0, 820, 1, .6); return b; },
    start() { const b = buf(2.4); grind(b, 0, 1, .9, swell(1.3), [260, 700], [18, 50]); deep(b, 1, [180, 36], 1, 1.2, 5); stone(b, 1, 170, .8, 2.5); return b; },
    pause() { const b = buf(.3); drip(b, 0, 860); return b; },
    resume() { const b = buf(.3); drip(b, 0, 1240); return b; },
    best() { const b = buf(1.2); deep(b, 0, [160, 46], .4, .9); stone(b, 0, 220, .8, 2); grind(b, 0, 1.1, .6, hump(.05, 4), 480); return b; },
    newbest() { const b = buf(2.8); deep(b, 0, [190, 36], 1, 1.1, 5); grind(b, 0, 2.7, .9, hump(.04, 3), [300, 640], [16, 44]); return b; },
  },
};
