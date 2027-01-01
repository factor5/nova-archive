/* Icebreaker, the voice of Synapse: muffled, inside a skull, nerve snaps and a pressure that swells up only to stop dead; after the hardest blows the ears ring (README 9.2). What a voice is: index.js. */
import {PULL, TAU, bell, buf, curve, deep, dying, fall, filt, flat, growl, hit, hold, hump, loop, noise, osc, put} from './kit.js';

const muffle = (b, f, q) => filt(b, 'lp', f, q);
function press(b, t, d, f, g, e) {
  const x = buf(d), F = curve(f);
  osc(x, 0, d, {f, saw: true, e: flat, shake: .015}); osc(x, 0, d, {f: u => F(u) * 1.5, saw: true, e: () => .5, shake: .015});
  muffle(x, 520, 1.6); put(b, x, t, g, e);
}
const blow = (b, t, f, d, g, k, lp, q = 1.2) => { const x = buf(d + .05); deep(x, 0, f, d, g, k); put(b, muffle(x, lp, q), t); };
const snap = (b, t, g = 1, f = 230) => { const x = buf(.05); noise(x, 0, .012, {type: 'lp', f: 3000, e: fall(5)}); hit(x, 0, f, [[1, .6, .03]]); muffle(x, f * 1.5, 1.4); put(b, x, t, g); };
const ears = (b, t, d, g) => osc(b, t, d, {f: 3150, g, e: hump(.15, 3)});
const up = p => u => Math.pow(u, p) * Math.min(1, (1 - u) * 60);   // swells, then stops dead
const beat = (b, l) => { for (const [t, g] of [[0, 1], [.22 - .06 * l, .75]]) deep(b, t, [135, 58], .3, g, 2.5 + 2 * l); muffle(b, 480 + 260 * l, 1.2); };

export const synapse = {
  id: 'synapse', room: {d: .3, dark: [700, 250], pre: .002}, wet: .28,
  buzz: {lock: 9, join: [8, 35, 14, 35, 26], crack: [20, 50, 35, 40, 340], brk: [12, 30, 70], creep: [8, 40, 22], arm: [12, 260, 22, 230, 36, 190, 55, 140, 80, 90, 120],
    beat: l => [40 + 45 * l, 125, 28 + 36 * l], burn: [30, 20, 60, 20, 420], dead: [110, 840, 85, 1115, 65, 385, 35, 1465, 230], start: [20, 90, 50, 70, 190], best: [15, 40, 30, 40, 70]},
  make: {
    release() { const b = buf(.08); snap(b, 0); return b; },
    lock() { const b = buf(.34); deep(b, 0, [150, 84], .28, 1, 2); muffle(b, 340, 1.1); return b; },
    join(l) { const d = .42 + .4 * l, b = buf(d + .06); press(b, 0, d, [98, 124], 1, up(1.5)); snap(b, d - .01, .25 + .3 * l); return b; },
    run(d) { const b = buf(d); press(b, 0, d, [66, 178], 1, up(1.6)); return b; },
    crack() { const b = buf(3.2); blow(b, 0, [170, 44], 1.1, 1, 5, 620); ears(b, .05, 3.1, .13); return b; },
    grid() { const b = buf(.9); press(b, 0, .5, [82, 110], .8, up(2)); blow(b, .49, [150, 56], .38, 1, 3, 560); return b; },
    strain() { const b = buf(.62); press(b, 0, .62, [130, 232], 1, up(.7)); return b; },
    brk() { const b = buf(.8); blow(b, 0, [210, 70], .35, 1, 5, 900, 1.3); snap(b, 0, 1.4, 900); ears(b, 0, .8, .07); return b; },
    creep() { const b = buf(.36); press(b, 0, .3, [165, 139], 1, up(1)); snap(b, .29, .5); return b; },
    shard() { const b = buf(1.1); press(b, 0, PULL, [98, 262], .9, up(2)); blow(b, PULL, [180, 54], .5, 1.1, 5, 760); return b; },
    gain() { const b = buf(.6); snap(b, 0, 1, 420); blow(b, .1, [170, 66], .35, 1, 4, 820); return b; },
    frost() { const b = buf(1.1); press(b, 0, 1.05, [123, 165], 1, bell(1.2)); return b; },
    shake() { const b = buf(.2); snap(b, 0, 1, 700); snap(b, .05, .6, 400); return b; },
    arm(d) { const b = buf(d); growl(b, 0, d, {f: [52, 104], am: [5, 13], form: [240, 560], k: 2.5, air: 0, shake: .03}); return muffle(b, 760, 1.4); },
    deny() { const b = buf(.14); deep(b, 0, [160, 100], .12, 1, 2.5); return muffle(b, 480, 1); },
    beat(l) { const b = buf(.6); beat(b, l); return b; },
    bed() { const b = buf(6.6); press(b, 0, 6.6, 73, 1, u => .7 + .3 * Math.sin(TAU * 4.4 * u)); return loop(b); },
    burn() { const b = buf(1.2); for (const f of [2790, 3150, 3420]) osc(b, 0, 1.2, {f, g: .3, e: hold}); growl(b, 0, 1.2, {f: [110, 300], am: [18, 34], form: [500, 1100], e: hold, k: 6, air: 0, shake: .05}); return b; },
    dead() { return dying(x => beat(x, 1), b => { press(b, 0, 2.4, [150, 60], .5, hump(.05, 2)); ears(b, .3, 3.6, .12); }); },
    click() { const b = buf(.06); snap(b, 0, 1, 820); return b; },
    start() { const b = buf(2); press(b, 0, 1, [58, 132], .9, up(1.7)); blow(b, .99, [170, 48], .85, 1.2, 4, 640); return b; },
    pause() { const b = buf(.45); press(b, 0, .42, [139, 82], 1, fall(4)); return b; },
    resume() { const b = buf(.42); press(b, 0, .4, [82, 139], 1, up(1.2)); return b; },
    best() { const b = buf(1.2); press(b, 0, .55, [98, 147], .9, up(1.4)); blow(b, .54, [160, 58], .5, 1, 3, 640); return b; },
    newbest() { const b = buf(2.6); press(b, 0, 1.3, [73, 147], .9, up(1.6)); blow(b, 1.29, [180, 50], 1.1, 1.2, 4, 680); ears(b, 1.3, 1.3, .05); return b; },
  },
};
