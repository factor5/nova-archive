/* Icebreaker, the voice of Biomech: cracking bone, stretched tendons and a huge slow breath (README 9.2). What a voice is: index.js. */
import {BONE, PULL, bell, body, buf, creak, deep, dying, fall, filt, growl, hold, hump, loop, noise, swell} from './kit.js';

const bone = body(BONE.slice(0, 4));
const air = (b, t, d, f, g, e) => noise(b, t, d, {f, q: 1.3, g, e});
const throat = (b, t, d, f, form, g, e) => growl(b, t, d, {f, am: [15, 19], form, g, e, k: 2.5, air: .15, shake: .03});
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.21 - .06 * l, .8]]) { deep(b, t, [125, 46], .28, g, 3 + 2 * l); noise(b, t, .09, {type: 'lp', f: 500, g: g * .4, e: fall(5)}); } };

export const biomech = {
  id: 'biomech', room: {d: 1.02, dark: [2600, 350], pre: .008}, wet: .182,
  buzz: {lock: 14, join: [22, 60, 34], crack: [120, 60, 420], brk: [40, 25, 80], creep: [14, 90, 20], arm: [70, 110, 90, 330, 90, 110, 130, 250, 260],
    beat: l => [55 + 45 * l, 120, 70 + 45 * l], burn: 520, dead: [110, 840, 120, 1080, 90, 360, 50, 1450, 300], start: [120, 90, 260], best: [60, 90, 160]},
  make: {
    release() { const b = buf(.1); bone(b, 0, 480, 1, .8); return b; },
    lock() { const b = buf(.36); bone(b, 0, 275, 1, 1.4); deep(b, 0, [150, 60], .22, .8); return b; },
    join(l) { const d = .6 + .8 * l, b = buf(d); throat(b, 0, d, [66, 58], [330 + 260 * l, 270], 1, hump(.15, 4)); return b; },
    run(d) { const b = buf(d); air(b, 0, d, [280, 1900], 1, swell(1.5)); return b; },
    crack() { const b = buf(3); deep(b, 0, [190, 38], .7, 1.1, 5); bone(b, 0, 210, 1.4, 1.8); throat(b, .08, 2.8, [88, 42], [700, 280], .9, hump(.06, 3.5)); return b; },
    grid() { const b = buf(1); bone(b, 0, 230, 1, 1.8); deep(b, 0, [140, 46], .45, 1); return b; },
    strain() { const b = buf(.62); creak(b, 0, .62, {rate: [14, 48], tones: [260, 600], len: .04, e: swell(.5), wild: .3}); return b; },
    brk() { const b = buf(.6); bone(b, 0, 250, 1.4, 2); bone(b, .012, 540, .8); deep(b, 0, [200, 60], .28, .9, 4); return b; },
    creep() { const b = buf(.3); bone(b, 0, 420); bone(b, .11, 300, 1, 1.4); return b; },
    shard() { const b = buf(1.1); air(b, 0, PULL, [300, 1700], 1, swell(2)); deep(b, PULL, [180, 46], .45, 1, 4); bone(b, PULL, 230, 1, 1.9); return b; },
    gain() { const b = buf(.7); bone(b, 0, 330, .9, 1.4); bone(b, .1, 230, 1.2, 1.8); deep(b, .1, [150, 54], .28, .9); return b; },
    frost() { const b = buf(1.1); creak(b, 0, 1, {rate: [7, 20], tones: [380, 720], len: .035, e: bell(.8), wild: .4}); return b; },
    shake() { const b = buf(.3); bone(b, 0, 520, 1.1, 1.2); noise(b, 0, .12, {f: 1500, q: .9, g: .5}); return b; },
    arm(d) { const b = buf(d); growl(b, 0, d, {f: [40, 74], am: [10, 24], form: [280, 800], k: 3, air: .15, shake: .04}); return b; },
    deny() { const b = buf(.14); bone(b, 0, 190, 1, 1.2); return filt(b, 'lp', 900); },
    beat(l) { const b = buf(.55); beat(b, l); return b; },
    bed() { const b = buf(6.6); for (const t of [0, 3]) { air(b, t, 1.4, [260, 420], 1, bell(1.5)); air(b, t + 1.5, 1.4, [400, 230], 1, bell(1.5)); } return loop(b); },
    burn() { const b = buf(1.2); bone(b, 0, 230, 1.4, 2); growl(b, 0, 1.2, {f: u => 120 + 260 * Math.sin(Math.min(1, u * 1.3) * 2.4), am: [40, 40], form: [900, 2300], e: hold, k: 5, air: .4, shake: .07}); return b; },
    dead() { return dying(x => beat(x, 1), b => air(b, .2, 3.4, [900, 200], .9, hump(.15, 2))); },
    click() { const b = buf(.06); bone(b, 0, 560); return b; },
    start() { const b = buf(2.4); air(b, 0, .9, [240, 1300], .6, swell(1.4)); deep(b, .9, [170, 40], .8, 1.1, 4); throat(b, .9, 1.4, [70, 44], [480, 260], .5, hump(.08, 4)); return b; },
    pause() { const b = buf(.6); air(b, 0, .6, [800, 260], 1, fall(3)); return b; },
    resume() { const b = buf(.5); air(b, 0, .5, [260, 800], 1, bell()); return b; },
    best() { const b = buf(1.4); bone(b, 0, 260, 1, 1.6); throat(b, .02, 1.3, [60, 50], [520, 300], .8, hump(.08, 4)); return b; },
    newbest() { const b = buf(3); deep(b, 0, [180, 40], .8, 1, 4); throat(b, 0, 2.9, [56, 70], [420, 700], .9, hump(.1, 3)); return b; },
  },
};
