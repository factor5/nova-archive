/* Icebreaker, the voice of Network: relays and deep data pulses in a huge cold server hall (README 9.2). What a voice is: index.js. */
import {PULL, bell, body, buf, deep, dying, fall, filt, flat, growl, hold, hump, loop, osc, swell} from './kit.js';

const click = body([[1, 1, .03], [1.73, .4, .02]]), pulse = (b, t, d, f, i, g, a = .04) => osc(b, t, d, {f, g, e: hump(a, 5), fm: {r: 1, i: [i, .3]}});
const beat = (b, l) => { deep(b, 0, [150, 50], .28, 1, 3 + 2 * l); deep(b, .19 - .05 * l, [140, 46], .28, .7, 3 + 2 * l); };
const tone = (b, d, f, lp, e) => { osc(b, 0, d, {f, saw: true, e}); filt(b, 'lp', lp, .8); };

export const network = {
  id: 'network', room: {d: 2.04, dark: [7000, 1100], pre: .03}, wet: .238,
  buzz: {lock: 10, join: 25, crack: [40, 60, 260], brk: 90, creep: [12, 60, 12], arm: [20, 330, 35, 280, 60, 230, 100], beat: l => [25 + 30 * l, 110, 18 + 25 * l], burn: 500,
    dead: [90, 860, 70, 1130, 50, 400, 25, 1480, 160], start: 200, best: 90},
  make: {
    release() { const b = buf(.1); click(b, 0, 820); return b; },
    lock() { const b = buf(.36); deep(b, 0, [175, 60], .3); click(b, 0, 430, .35); return b; },
    join(l) { const d = .5 + .6 * l, b = buf(d); pulse(b, 0, d, 110, 1.6 + 2.6 * l, 1); pulse(b, 0, d, 55, 2 + 2 * l, .6); return b; },
    run(d) { const b = buf(d); osc(b, 0, d, {f: [55, 110], saw: true, e: swell(1.3)}); osc(b, 0, d, {f: [55.5, 111], saw: true, e: swell(1.3)}); return filt(b, 'lp', [220, 3200], .9); },
    crack() { const b = buf(3); deep(b, 0, [210, 36], 1.1, 1.2, 5); osc(b, 0, 2.9, {f: 87, e: fall(4.5), fm: {r: 1.414, i: [6, .2]}, g: .6}); return b; },
    grid() { const b = buf(1); deep(b, 0, [160, 46], .6, 1, 4); click(b, 0, 380, .4); return b; },
    strain() { const b = buf(.62); tone(b, .62, [82, 140], [400, 1300], swell(.7)); return b; },
    brk() { const b = buf(.9); deep(b, 0, [220, 52], .4, 1, 4); osc(b, 0, .5, {f: [760, 190], e: fall(6), fm: {r: 1.41, i: [3, .3]}, g: .5}); return b; },
    creep() { const b = buf(.5); osc(b, 0, .45, {f: [150, 128], e: fall(5), fm: {r: 1.41, i: [3, .4]}}); return b; },
    shard() { const b = buf(1.1); osc(b, 0, PULL, {f: [90, 240], saw: true, e: swell(2)}); filt(b, 'lp', [500, 3600], .9); deep(b, PULL, [210, 50], .5, 1.1, 4); click(b, PULL, 430, .4); return b; },
    gain() { const b = buf(.9); click(b, 0, 620, .8); osc(b, .07, .8, {f: 146, e: hump(.03, 5), fm: {r: 1, i: [3, .3]}}); deep(b, .07, [170, 60], .25, .5); return b; },
    frost() { const b = buf(1.1); osc(b, 0, 1.1, {f: [128, 152], e: bell(1.2), fm: {r: 1.41, i: [.4, 3]}}); return b; },
    shake() { const b = buf(.35); osc(b, 0, .3, {f: [420, 160], e: fall(7), fm: {r: 1.41, i: [3, .2]}}); return b; },
    arm(d) { const b = buf(d); growl(b, 0, d, {f: [48, 92], am: [7, 17], form: [260, 950], k: 2.5, air: 0, shake: .01}); return b; },
    deny() { const b = buf(.14); deep(b, 0, [190, 100], .12); return b; },
    beat(l) { const b = buf(.55); beat(b, l); return b; },
    bed() { const b = buf(6.6); osc(b, 0, 6.6, {f: 60, saw: true, e: flat}); osc(b, 0, 6.6, {f: 60.4, saw: true, e: flat}); filt(b, 'lp', 360); return loop(b); },
    burn() { const b = buf(1.2); deep(b, 0, [240, 40], .6, 1.2, 5); growl(b, 0, 1.2, {f: [90, 380], am: [30, 30], form: [600, 2600], e: hold, k: 5, air: 0, shake: .02}); return b; },
    dead() { return dying(x => beat(x, 1), b => osc(b, 0, 3.6, {f: [220, 30], saw: true, e: hump(.03, 1.5), g: .3})); },
    click() { const b = buf(.06); click(b, 0, 900); return b; },
    start() { const b = buf(2); osc(b, 0, .8, {f: [45, 100], saw: true, e: swell(1.5), g: .4}); filt(b, 'lp', [200, 1800]); deep(b, .8, [200, 40], .9, 1.1, 4); return b; },
    pause() { const b = buf(.5); tone(b, .5, [150, 60], 900, fall(4)); return b; },
    resume() { const b = buf(.4); tone(b, .4, [60, 150], 900, bell()); return b; },
    best() { const b = buf(1.3); pulse(b, 0, 1.2, 82.4, 4, 1, .02); deep(b, 0, [170, 50], .4, .8); return b; },
    newbest() { const b = buf(2.8); deep(b, 0, [200, 40], .9, 1, 4); [55, 82.4, 110].forEach(f => osc(b, 0, 2.7, {f, e: hump(.02, 4), fm: {r: 1, i: [4, .3]}, g: .5})); return b; },
  },
};
