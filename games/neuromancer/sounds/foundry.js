/* Icebreaker, the voice of Foundry: heavy steel, clamps, hydraulics and an electric arc in a long hall (README 9.2). What a voice is: index.js. */
import {PLATE, PULL, bell, body, buf, creak, deep, dying, fall, filt, flat, growl, hit, hold, hump, loop, noise, osc, swell} from './kit.js';

const steel = body(PLATE.slice(0, 5)), clack = body([[1, 1, .05], [1.51, .6, .035], [2.76, .3, .02]]);
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.2 - .05 * l, .7]]) { deep(b, t, [175, 54], .26, g, 3 + 2 * l); clack(b, t, 140, g * (.2 + .3 * l), 2); } };

export const foundry = {
  id: 'foundry', room: {d: 1.56, dark: [4500, 500], pre: .02}, wet: .21,
  buzz: {lock: 14, join: 35, crack: 380, brk: 110, creep: 35, arm: [60, 340, 100, 300, 180, 200, 280], beat: l => [45 + 45 * l, 100, 30 + 35 * l], burn: 550,
    dead: [120, 830, 100, 1100, 80, 370, 40, 1460, 220], start: 280, best: 140},
  make: {
    release() { const b = buf(.12); clack(b, 0, 390); return b; },
    lock() { const b = buf(.5); deep(b, 0, [190, 60], .26); steel(b, 0, 215, .45, .28); return b; },
    join(l) { const b = buf(.7 + .9 * l); steel(b, 0, 147, 1, .6 + .9 * l, .02); steel(b, 0, 98, .3 + .6 * l, .6 + .9 * l, .03); return b; },
    run(d) { const b = buf(d); osc(b, 0, d, {f: [62, 185], saw: true, e: swell(1.2), shake: .01}); return filt(b, 'lp', [300, 4200], 1); },
    crack() { const b = buf(3.2); deep(b, 0, [230, 38], .9, 1.2, 5); hit(b, 0, 98, PLATE.slice(0, 6), {g: .5, len: 3}); return b; },
    grid() { const b = buf(1.2); deep(b, 0, [180, 48], .5, 1, 4); steel(b, 0, 131, .5, .8); return b; },
    strain() { const b = buf(.62); creak(b, 0, .62, {rate: [22, 60], tones: [290, 640], len: .06, e: swell(.6), wild: .15}); return b; },
    brk() { const b = buf(1); deep(b, 0, [220, 58], .3, .9, 4); hit(b, 0, 440, PLATE.slice(0, 6), {g: .7, len: .6}); return b; },
    creep() { const b = buf(.4); steel(b, 0, 262, 1, .3); return b; },
    shard() { const b = buf(1.4); osc(b, 0, PULL, {f: [98, 196], saw: true, e: swell(2), shake: .03}); filt(b, 'lp', [400, 4200], 1.1); deep(b, PULL, [220, 50], .4, 1, 4); steel(b, PULL, 165, .6, .8); return b; },
    gain() { const b = buf(.8); clack(b, 0, 330, .8, 1.4); steel(b, .09, 196, 1, .6); deep(b, .09, [190, 62], .25, .8); return b; },
    frost() { const b = buf(1.1); creak(b, 0, 1, {rate: [9, 26], tones: [520, 890], len: .09, e: bell(.8), wild: .35}); return b; },
    shake() { const b = buf(.4); hit(b, 0, 560, PLATE.slice(0, 4), {g: 1, len: .25}); noise(b, 0, .16, {f: [3200, 1400], q: .8, g: .6}); return b; },
    arm(d) { const b = buf(d); growl(b, 0, d, {f: [55, 110], am: [6, 22], form: [340, 1500], k: 2.5, air: .1, shake: .01}); return b; },
    deny() { const b = buf(.14); deep(b, 0, [180, 90], .12); clack(b, 0, 215, .4, .7); return b; },
    beat(l) { const b = buf(.6); beat(b, l); return b; },
    bed() { const b = buf(6.6); osc(b, 0, 6.6, {f: 49, saw: true, e: flat}); osc(b, 0, 6.6, {f: 98.3, saw: true, e: () => .6}); filt(b, 'lp', 340); return loop(b); },
    burn() { const b = buf(1.2); hit(b, 0, 180, PLATE, {g: .7, len: 1}); growl(b, 0, 1.2, {f: [140, 300], am: [60, 60], form: [1100, 3000], e: hold, k: 5, air: .5, shake: .04}); return b; },
    dead() { return dying(x => beat(x, 1), b => osc(b, 0, 3.8, {f: [180, 24], saw: true, e: hump(.03, 1.2), g: .3})); },
    click() { const b = buf(.08); clack(b, 0, 560, 1, .7); return b; },
    start() { const b = buf(2.2); deep(b, 0, [220, 42], .8, 1.1, 5); hit(b, 0, 110, PLATE.slice(0, 6), {g: .5, len: 1.6}); return b; },
    pause() { const b = buf(.5); noise(b, 0, .5, {type: 'lp', f: [2600, 500], e: fall(4)}); return b; },
    resume() { const b = buf(.4); steel(b, 0, 262, 1, .3); return b; },
    best() { const b = buf(1.5); deep(b, 0, [180, 52], .35, .8); steel(b, 0, 165, .7, 1.2); return b; },
    newbest() { const b = buf(3.2); deep(b, 0, [220, 42], .8, 1, 4); hit(b, 0, 98, PLATE.slice(0, 5), {g: .5, len: 2.6}); hit(b, 0, 147, PLATE.slice(0, 5), {g: .4, len: 2.6}); return b; },
  },
};
