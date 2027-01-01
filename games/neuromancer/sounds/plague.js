/* Icebreaker, the voice of Plague: wet and swarming, insect whines that slide about, a rasp of legs and a squelch (README 9.2). What a voice is: index.js. */
import {PULL, TAU, bell, between, buf, curve, deep, drive, dying, fall, filt, flat, growl, hit, hold, hump, loop, noise, osc, put, swell, throb} from './kit.js';

/* n flies as one body: whines that wander, each on its own. */
function swarm(b, t, d, f, g, e, n) {
  const F = curve(f), x = buf(d);
  for (let i = 0; i < n; i++) {
    const a = between(.86, 1.16), w = between(2, 5), p = between(0, TAU);
    osc(x, 0, d, {f: u => F(u) * a * (1 + .09 * Math.sin(p + w * u * d * 4)), saw: true, e: u => .6 + .4 * Math.sin(p + 3 * w * u * d * 2), shake: .03});
  }
  filt(x, 'bp', u => 1500 + 500 * Math.sin(9 * u), .9); put(b, x, t, g, e);
}
const rasp = (b, t, d, rate, g, e, f = 3600) => { const x = buf(d); noise(x, 0, d, {f, q: 3.5, e: flat}); put(b, throb(x, rate, p => Math.exp(-6 * p)), t, g, e); };
const squelch = (b, t, d, f, g = 1) => noise(b, t, d, {f: u => f[0] + (f[1] - f[0]) * Math.sin(Math.PI * Math.min(1, u * 1.2)), q: 5, g, e: fall(3)});
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.18 - .05 * l, .75]]) { deep(b, t, [140, 54], .24, g, 3 + 2 * l); squelch(b, t, .16, [320, 900], g * (.8 + l)); } };

export const plague = {
  id: 'plague', room: {d: .66, dark: [3200, 600], pre: .006}, wet: .168,
  buzz: {lock: [6, 14, 6], join: [8, 16, 8, 16, 8, 16, 8], crack: [12, 16, 12, 16, 12, 16, 260], brk: [10, 12, 10, 12, 60], creep: [6, 18, 6, 18, 6], arm: [8, 180, 8, 40, 10, 170, 10, 34, 14, 150, 14, 26, 20, 120, 20, 20, 160],
    beat: l => [24 + 26 * l, 90, 18 + 24 * l], burn: [15, 10, 15, 10, 15, 10, 15, 10, 420], dead: [70, 880, 55, 1145, 45, 405, 25, 1475, 150], start: [8, 16, 8, 16, 8, 60, 200], best: [8, 16, 8, 16, 70]},
  make: {
    release() { const b = buf(.1); squelch(b, 0, .06, [1500, 2600]); hit(b, 0, 1300, [[1, .25, .015]]); return b; },
    lock() { const b = buf(.36); deep(b, 0, [155, 62], .24); squelch(b, 0, .24, [420, 1700], 3); return b; },
    join(l) { const d = .5 + .7 * l, b = buf(d); swarm(b, 0, d, [170, 205], 1, bell(.8), 3 + Math.round(3 * l)); return b; },
    run(d) { const b = buf(d); swarm(b, 0, d, [130, 370], 1, swell(1.3), 6); return b; },
    crack() { const b = buf(3); deep(b, 0, [180, 42], .7, 1.1, 5); squelch(b, 0, .6, [250, 1700], 2.6); swarm(b, .1, 2.8, [310, 170], .55, hump(.08, 3), 7); return b; },
    grid() { const b = buf(1); deep(b, 0, [150, 50], .45, 1, 4); squelch(b, 0, .5, [300, 1500], 3.2); return b; },
    strain() { const b = buf(.62); rasp(b, 0, .62, [28, 95], 1, swell(.5)); return b; },
    brk() { const b = buf(.7); noise(b, 0, .16, {f: [3200, 900], q: 1, g: 1.6, rough: 1, rate: 160, e: fall(3)}); squelch(b, .02, .5, [300, 1600], 2); deep(b, 0, [200, 62], .28, .8, 4); return b; },
    creep() { const b = buf(.4); rasp(b, 0, .36, 58, 1, bell(.5)); return b; },
    shard() { const b = buf(1.1); swarm(b, 0, PULL, [120, 330], 1, swell(2), 5); deep(b, PULL, [180, 50], .4, 1.1, 4); squelch(b, PULL, .4, [300, 1500], 2.8); return b; },
    gain() { const b = buf(.6); squelch(b, 0, .1, [900, 2100], 2); squelch(b, .1, .36, [330, 1300], 2.8); deep(b, .1, [160, 56], .28, .9); return b; },
    frost() { const b = buf(1.1); rasp(b, 0, 1.05, [13, 32], 1, bell(.8)); return b; },
    shake() { const b = buf(.26); rasp(b, 0, .22, [150, 60], 1, fall(3)); return b; },
    arm(d) { const b = buf(d); swarm(b, 0, d, [95, 235], .9, swell(1.3), 5); growl(b, 0, d, {f: [70, 140], am: [22, 46], form: [600, 1900], k: 3, air: .1, shake: .06, g: .5}); return b; },
    deny() { const b = buf(.14); deep(b, 0, [180, 95], .12); squelch(b, 0, .08, [420, 700], .8); return b; },
    beat(l) { const b = buf(.55); beat(b, l); return b; },
    bed() { const b = buf(6.6); swarm(b, 0, 6.6, 150, 1, u => .6 + .4 * Math.sin(TAU * 2.2 * u), 4); return loop(b); },
    burn() { const b = buf(1.2); squelch(b, 0, .4, [400, 2400], 2.5); swarm(b, 0, 1.2, [260, 520], 1.4, hold, 9); rasp(b, 0, 1.2, [90, 130], .8, hold, 2800); return drive(b, 2.5); },
    dead() { return dying(x => beat(x, 1), b => swarm(b, 0, 3.6, [240, 70], .5, hump(.05, 1.6), 6)); },
    click() { const b = buf(.06); squelch(b, 0, .045, [2000, 3000]); hit(b, 0, 1700, [[1, .25, .012]]); return b; },
    start() { const b = buf(2.1); swarm(b, 0, .9, [120, 290], .6, swell(1.4), 6); deep(b, .9, [180, 44], .7, 1.1, 4); squelch(b, .9, .6, [260, 1500], 2); return b; },
    pause() { const b = buf(.45); swarm(b, 0, .42, [230, 110], 1, fall(3), 3); return b; },
    resume() { const b = buf(.4); swarm(b, 0, .38, [110, 230], 1, bell(), 3); return b; },
    best() { const b = buf(1.3); deep(b, 0, [160, 54], .35, .8); swarm(b, 0, 1.2, [200, 250], .7, hump(.08, 3), 5); return b; },
    newbest() { const b = buf(2.7); deep(b, 0, [180, 44], .8, 1, 4); swarm(b, 0, 2.6, [150, 270], .7, hump(.1, 2.4), 8); return b; },
  },
};
