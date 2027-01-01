/* Icebreaker, the voice of Neon city: buzzing high voltage, glass tubes and thunder far over the city (README 9.2). What a voice is: index.js. */
import {PULL, bell, body, buf, curve, deep, drive, dying, fall, filt, flat, growl, hit, hold, hump, loop, noise, osc, put, swell} from './kit.js';

const tube = body([[1, 1, .09], [2.71, .6, .06], [5.15, .35, .035]]);
/* The mains buzz: 120 times a second. */
function volt(b, t, d, g, e, lp = 3200, f = 120) {
  const x = buf(d), F = curve(f);
  osc(x, 0, d, {f, square: true, e: flat}); osc(x, 0, d, {f: u => F(u) * 2.005, saw: true, e: () => .7});
  filt(x, 'hp', 420, .8); filt(x, 'lp', lp, 1.5); put(b, x, t, g, e);
}
const thunder = (b, t, d, g) => noise(b, t, d, {type: 'lp', f: u => 130 + 3200 * Math.exp(-u * 11), q: .8, g, rough: .8, rate: 14, e: fall(4)});
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.19 - .05 * l, .7]]) { deep(b, t, [160, 52], .26, g, 3 + 2 * l); volt(b, t, .13, g * (.12 + .12 * l), bell(.6), 1800); } };

export const neon = {
  id: 'neon', room: {d: 1.68, dark: [5200, 500], pre: .05}, wet: .196,
  buzz: {lock: 10, join: [10, 25, 10, 25, 30], crack: [25, 40, 25, 40, 280], brk: [15, 25, 80], creep: [10, 30, 10, 30, 10], arm: [15, 330, 25, 290, 40, 240, 60, 170, 110],
    beat: l => [30 + 30 * l, 105, 20 + 28 * l], burn: [60, 20, 60, 20, 460], dead: [80, 870, 60, 1140, 50, 400, 25, 1475, 170], start: [20, 60, 20, 60, 220], best: [20, 40, 90]},
  make: {
    release() { const b = buf(.12); tube(b, 0, 1850); return b; },
    lock() { const b = buf(.36); deep(b, 0, [180, 62], .26); volt(b, 0, .2, .75, fall(2.5), 3000); return b; },
    join(l) { const d = .5 + .7 * l, b = buf(d); volt(b, 0, d, 1, hump(.06, 3), 1500 + 2600 * l); return b; },
    run(d) { const b = buf(d); volt(b, 0, d, 1, swell(1.3), [700, 6500]); return b; },
    crack() { const b = buf(3.2); deep(b, 0, [220, 38], .9, 1.1, 5); thunder(b, 0, 3.1, 2.2); return b; },
    grid() { const b = buf(1); deep(b, 0, [170, 48], .5, 1, 4); volt(b, 0, .9, .3, hump(.04, 4), 2200); return b; },
    strain() { const b = buf(.62); volt(b, 0, .62, 1, swell(.6), [900, 5200], [120, 176]); return b; },
    brk() { const b = buf(.9); hit(b, 0, 1250, [[1, 1, .5], [1.53, .8, .4], [2.41, .7, .3], [3.67, .5, .2], [5.2, .4, .12]], {g: .8}); noise(b, 0, .12, {type: 'hp', f: 2200, g: .8, e: fall(5)}); deep(b, 0, [200, 60], .28, .7, 4); return b; },
    creep() { const b = buf(.4); volt(b, 0, .36, 1, fall(3), [3800, 500]); return b; },
    shard() { const b = buf(1.1); volt(b, 0, PULL, .8, swell(2), [900, 4600], [60, 180]); deep(b, PULL, [200, 50], .45, 1.1, 4); tube(b, PULL, 620, .6, 2); return b; },
    gain() { const b = buf(.8); tube(b, 0, 980, .8, 1.4); volt(b, .09, .5, .7, fall(3), 2600); deep(b, .09, [170, 60], .25, .8); return b; },
    frost() { const b = buf(1.1); volt(b, 0, 1, 1, bell(1.2), [700, 2400], [90, 120]); return b; },
    shake() { const b = buf(.3); tube(b, 0, 1450); volt(b, 0, .16, .4, fall(4), [4200, 900]); return b; },
    arm(d) { const b = buf(d); growl(b, 0, d, {f: [60, 120], am: [8, 26], form: [700, 2600], k: 3, air: 0, shake: .005}); return b; },
    deny() { const b = buf(.14); deep(b, 0, [190, 95], .12); volt(b, 0, .09, .3, fall(3), 1200); return b; },
    beat(l) { const b = buf(.55); beat(b, l); return b; },
    bed() { const b = buf(6.6); volt(b, 0, 6.6, 1, flat, 1100); return loop(b); },
    burn() { const b = buf(1.2); deep(b, 0, [240, 50], .4, .8, 5); volt(b, 0, 1.2, 1.6, hold, [7000, 4200], [120, 240]); noise(b, 0, 1.2, {type: 'hp', f: 2600, g: .6, rough: 1, rate: 120, e: hold}); return drive(b, 2.5); },
    dead() { return dying(x => beat(x, 1), b => volt(b, 0, 3.6, .5, hump(.03, 1.4), 3000, [120, 38])); },
    click() { const b = buf(.08); tube(b, 0, 2300); return b; },
    start() { const b = buf(2.2); volt(b, 0, .8, .5, swell(1.4), [600, 4200]); deep(b, .8, [200, 42], .7, 1, 4); thunder(b, .8, 1.4, 1.1); return b; },
    pause() { const b = buf(.4); volt(b, 0, .36, 1, fall(4), [2600, 500], [120, 62]); return b; },
    resume() { const b = buf(.4); volt(b, 0, .36, 1, bell(), [500, 2600], [62, 120]); return b; },
    best() { const b = buf(1.3); deep(b, 0, [170, 52], .35, .7); volt(b, 0, 1.2, .5, hump(.05, 3), 3600, 180); return b; },
    newbest() { const b = buf(2.8); deep(b, 0, [200, 42], .8, 1, 4); volt(b, 0, 2.7, .5, hump(.05, 3), [2000, 4200], 120); volt(b, 0, 2.7, .35, hump(.05, 3), [2000, 4200], 180); return b; },
  },
};
