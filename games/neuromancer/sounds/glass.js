/* Icebreaker, the voice of Black glass: almost silent, deep, pure glass tones and a bass that drops away, no noise at all (README 9.2). What a voice is: index.js. */
import {PULL, TAU, bell, buf, curve, drive, dying, fall, flat, hit, hold, hump, loop, osc, put, swell, throb} from './kit.js';

const ring = (b, t, f, g = 1, len = 1, soft = .004) => hit(b, t, f, [[1, 1, 1], [2.32, .28, .55], [4.25, .1, .25]], {g, len, soft});
const stroke = (b, t, d, f, g, e) => { const F = curve(f); for (const [r, a] of [[1, 1], [1.004, .8], [2.32, .14]]) osc(b, t, d, {f: u => F(u) * r, g: g * a, e}); };
const drop = (b, t, f, d, g = 1) => { const x = buf(d); osc(x, 0, d, {f, e: fall(3.2)}); put(b, drive(x, 1.6), t, g); };
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.2 - .05 * l, .7]]) { drop(b, t, [230, 62], .28, g); ring(b, t, 262, g * (.12 + .15 * l), .22); } };

export const glass = {
  id: 'glass', room: {d: 2.76, dark: [3000, 700], pre: .04}, wet: .21,
  buzz: {lock: 8, join: 15, crack: 600, brk: 60, creep: 15, arm: [15, 440, 25, 420, 40, 380, 180],
    beat: l => [22 + 30 * l, 130, 14 + 24 * l], burn: 700, dead: [60, 890, 50, 1150, 40, 410, 20, 1480, 260], start: 350, best: 120},
  make: {
    release() { const b = buf(.14); ring(b, 0, 1050, 1, .12, .002); return b; },
    lock() { const b = buf(.42); drop(b, 0, [210, 64], .3); ring(b, 0, 523, 1.3, .4); return b; },
    join(l) { const d = .7 + .9 * l, b = buf(d); stroke(b, 0, d, 294, 1, hump(.12, 4)); if (l) stroke(b, 0, d, 147, 1.6 * l, hump(.12, 4)); return b; },
    run(d) { const b = buf(d); stroke(b, 0, d, [196, 392], 1, swell(1.6)); return b; },
    crack() { const b = buf(3.4); drop(b, 0, [420, 34], 2.4, 1.5); ring(b, 0, 311, .95, 3.2, .01); return b; },
    grid() { const b = buf(1.5); ring(b, 0, 220, 1, 1.4, .01); return b; },
    strain() { const b = buf(.62); osc(b, 0, .62, {f: [880, 1180], g: 1, e: swell(.7)}); osc(b, 0, .62, {f: [894, 1240], g: .8, e: swell(.7)}); return b; },
    brk() { const b = buf(1.2); ring(b, 0, 830, 1, 1, .0008); ring(b, 0, 1174, .7, .8, .0008); drop(b, 0, [260, 50], .45, .9); return b; },
    creep() { const b = buf(.7); ring(b, 0, 587, 1, .6); ring(b, 0, 622, .8, .6); return b; },
    shard() { const b = buf(1.6); stroke(b, 0, PULL, [165, 330], 1, swell(2)); drop(b, PULL, [300, 48], .6, 1.1); ring(b, PULL, 330, .8, 1); return b; },
    gain() { const b = buf(1); ring(b, 0, 740, .7, .25, .001); ring(b, .1, 440, 1, .8); drop(b, .1, [200, 62], .3, .8); return b; },
    frost() { const b = buf(1.1); stroke(b, 0, 1.1, [587, 622], 1, bell(1.2)); return b; },
    shake() { const b = buf(.4); ring(b, 0, 1174, 1, .3, .0008); return b; },
    arm(d) { const b = buf(d); osc(b, 0, d, {f: [98, 208], e: swell(1.3), fm: {r: .5, i: [.8, 3]}}); return throb(b, u => 7 + 14 * u, p => .5 + .5 * Math.sin(TAU * p)); },
    deny() { const b = buf(.16); osc(b, 0, .15, {f: [240, 150], e: fall(6)}); return b; },
    beat(l) { const b = buf(.6); beat(b, l); return b; },
    bed() { const b = buf(6.6); stroke(b, 0, 6.6, 233, .6, flat); stroke(b, 0, 6.6, 247, .5, flat); return loop(b); },
    burn() { const b = buf(1.2); for (const f of [523, 554, 1175, 1245]) osc(b, 0, 1.2, {f: [f, f * 1.12], e: hold, fm: {r: 1.006, i: [.4, 2.5]}}); drop(b, 0, [300, 40], 1, 2.5); return drive(b, 2.2); },
    dead() { return dying(x => beat(x, 1), b => stroke(b, 0, 3.8, [330, 70], .5, hump(.05, 1.3))); },
    click() { const b = buf(.1); ring(b, 0, 1318, 1, .08, .002); return b; },
    start() { const b = buf(2.4); ring(b, 0, 294, .7, 2.2, .01); drop(b, 0, [300, 40], 1.6, 1.2); return b; },
    pause() { const b = buf(.7); ring(b, 0, 392, 1, .6); return b; },
    resume() { const b = buf(.7); ring(b, 0, 523, 1, .6); return b; },
    best() { const b = buf(1.7); ring(b, 0, 440, 1, 1.6, .008); drop(b, 0, [200, 55], .5, .7); return b; },
    newbest() { const b = buf(3.2); ring(b, 0, 220, .8, 3, .01); ring(b, 0, 330, .7, 3, .01); drop(b, 0, [260, 42], 1.4, 1); return b; },
  },
};
