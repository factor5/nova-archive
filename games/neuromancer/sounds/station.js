/* Icebreaker, the voice of Station: hull groans, airlock thuds and jets of air shut off at once, with almost no echo, as outside there is nothing (README 9.2). What a voice is: index.js. */
import {PULL, TAU, bell, body, buf, deep, drive, dying, fall, filt, flat, growl, hold, hump, loop, noise, osc, put, swell} from './kit.js';

const hatch = body([[1, 1, .09], [1.34, .7, .07], [2.2, .4, .04]]);
const jet = (b, t, d, g, e, f = 4200) => noise(b, t, d, {type: 'hp', f, q: .6, g, e});
const gate = u => Math.min(1, u * 14) * Math.min(1, (1 - u) * 22);   // a valve opens and shuts
const hull = (b, t, d, f, g, e) => { const x = buf(d); osc(x, 0, d, {f, saw: true, e: flat, shake: .012}); put(b, filt(x, 'bp', u => 330 + 170 * Math.sin(u * 5), 3), t, g, e); };
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.2 - .05 * l, .7]]) { deep(b, t, [145, 50], .24, g, 3 + 2 * l); jet(b, t + .02, .07, g * (.1 + .12 * l), gate); } };

export const station = {
  id: 'station', room: {d: .21, dark: [1800, 500], pre: .004}, wet: .154,
  buzz: {lock: 13, join: [30, 80, 10], crack: [320, 220, 50], brk: [70, 60, 12], creep: [22, 60, 8], arm: [30, 300, 45, 270, 70, 220, 100, 150, 220],
    beat: l => [40 + 38 * l, 110, 24 + 30 * l], burn: 600, dead: [100, 850, 80, 1120, 60, 390, 30, 1470, 200], start: [120, 160, 180], best: [30, 90, 110]},
  make: {
    release() { const b = buf(.1); jet(b, 0, .045, .5, fall(3)); hatch(b, 0, 700, .4, .3); return b; },
    lock() { const b = buf(.36); deep(b, 0, [155, 52], .26); hatch(b, 0, 235, .7); jet(b, .03, .12, .16, gate); return b; },
    join(l) { const d = .32 + .5 * l, b = buf(d + .05); deep(b, 0, [150, 54], .25, .5 + .5 * l); jet(b, .03, d, .55, gate, 3600 - 1200 * l); return b; },
    run(d) { const b = buf(d); jet(b, 0, d, 1, swell(1.4), [5200, 900]); return b; },
    crack() { const b = buf(3); deep(b, 0, [200, 34], .8, 1.2, 5); noise(b, 0, .95, {f: [5200, 900], q: .7, g: 2, e: fall(2.2)}); hull(b, 1, 1.9, [62, 47], .22, bell(1)); return b; },
    grid() { const b = buf(.9); deep(b, 0, [150, 44], .45, 1, 4); hatch(b, 0, 180, .7, 1.8); jet(b, .06, .4, .22, gate); return b; },
    strain() { const b = buf(.62); hull(b, 0, .62, [88, 150], 1, swell(.6)); return b; },
    brk() { const b = buf(.7); hatch(b, 0, 300, 1, 1.8); deep(b, 0, [200, 56], .3, .9, 4); jet(b, 0, .42, 1, gate, 2600); return b; },
    creep() { const b = buf(.45); hull(b, 0, .42, [131, 104], 1, fall(3)); return b; },
    shard() { const b = buf(1.1); hull(b, 0, PULL, [66, 165], 1, swell(2)); deep(b, PULL, [190, 46], .45, 1.1, 4); hatch(b, PULL, 210, .8, 2); return b; },
    gain() { const b = buf(.7); jet(b, 0, .07, .4, gate); hatch(b, .09, 250, 1, 1.5); deep(b, .09, [160, 56], .28, .8); return b; },
    frost() { const b = buf(1.1); hull(b, 0, 1.05, [98, 131], 1, bell(1.2)); return b; },
    shake() { const b = buf(.26); jet(b, 0, .14, .8, fall(3), 3200); hatch(b, 0, 420, .5, .6); return b; },
    arm(d) { const b = buf(d); growl(b, 0, d, {f: [44, 88], am: [4, 12], form: [240, 520], k: 2.5, air: 0, shake: .01}); jet(b, 0, d, .3, swell(1.4), 3000); return b; },
    deny() { const b = buf(.14); hatch(b, 0, 165, 1, 1.2); deep(b, 0, [160, 90], .12, .6); return b; },
    beat(l) { const b = buf(.55); beat(b, l); return b; },
    bed() { const b = buf(6.6); hull(b, 0, 6.6, u => 52 + 3 * Math.sin(TAU * 2.2 * u), 1, u => .7 + .3 * Math.sin(TAU * 1.1 * u)); return loop(b); },
    burn() { const b = buf(1.2); deep(b, 0, [240, 40], .7, 1.2, 5); jet(b, 0, 1.2, 1.4, hold, [700, 3800]); hull(b, 0, 1.2, [120, 260], 1.2, hold); return drive(b, 2.4); },
    dead() { return dying(x => beat(x, 1), b => jet(b, 0, 2.6, .5, hump(.02, 2.2), [900, 4800])); },
    click() { const b = buf(.06); hatch(b, 0, 880, 1, .35); return b; },
    start() { const b = buf(2.1); jet(b, 0, .75, .5, gate, 3400); deep(b, .85, [190, 38], .9, 1.2, 5); hatch(b, .85, 170, .8, 2); return b; },
    pause() { const b = buf(.4); jet(b, 0, .3, 1, fall(4), [1800, 5200]); return b; },
    resume() { const b = buf(.36); jet(b, 0, .28, 1, gate, [5200, 1800]); return b; },
    best() { const b = buf(1.1); deep(b, 0, [165, 50], .35, .9); jet(b, .05, .35, .35, gate); hull(b, .05, 1, [73, 82], .7, hump(.1, 3)); return b; },
    newbest() { const b = buf(2.6); deep(b, 0, [190, 38], .9, 1.1, 5); hull(b, 0, 2.5, [55, 82], .9, hump(.08, 2.6)); jet(b, .05, .9, .3, gate); return b; },
  },
};
