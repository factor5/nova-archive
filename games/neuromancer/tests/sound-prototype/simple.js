/* PROTOTYPE, round 2: "the effects became too cluttered". One idea per moment: each sound is one body, with at most one deep push under
   it. No chatter, no debris, no repeated clicks. Frequent sounds are nearly dry; only the big moments get the room (SEND). */
const SEND = {release: 0, spin: 0, lock: .12, join: .3, deny: 0, creep: .25, strain: .1, click: 0, pause: .3, resume: .3, beat: .15, bed: 0, run: .3};   // others: 1
const deep = (b, t, f, d, g = 1, k = 3) => thump(b, t, {f, d, g, k, click: .12});
const soft = parts => (b, t, f, g = 1, len = 1, s = .002) => hit(b, t, f * rr(.98, 1.02), parts, {g, len, soft: s});
const hold = u => Math.min(1, u * 12) * Math.min(1, (1 - u) * 12);

network.simple = (() => {
  const click = soft([[1, 1, .03], [1.73, .4, .02]]), pulse = (b, t, d, f, i, g, a = .04) => osc(b, t, d, {f, g, e: hump(a, 5), fm: {r: 1, i: [i, .3]}});
  const beat = (b, l) => { deep(b, 0, [150, 50], .28, 1, 3 + 2 * l); deep(b, .19 - .05 * l, [140, 46], .28, .7, 3 + 2 * l); };
  const tone = (b, d, f, lp, e) => { osc(b, 0, d, {f, type: 'saw', e}); filt(b, 'lp', lp, .8); };
  return {
    release() { const b = buf(.1); click(b, 0, 820); return b; },
    spin() { const b = buf(.3); tone(b, .3, [115, 165], 520, bell()); return b; },
    lock() { const b = buf(.36); deep(b, 0, [175, 60], .3); click(b, 0, 430, .35); return b; },
    join(l) { const d = .5 + .6 * l, b = buf(d); pulse(b, 0, d, 110, 1.6 + 2.6 * l, 1); pulse(b, 0, d, 55, 2 + 2 * l, .6); return b; },
    run(l, d) { const b = buf(d); osc(b, 0, d, {f: [55, 110], type: 'saw', e: swell(1.3)}); osc(b, 0, d, {f: [55.5, 111], type: 'saw', e: swell(1.3)}); return filt(b, 'lp', [220, 3200], .9); },
    crack() { const b = buf(3); deep(b, 0, [210, 36], 1.1, 1.2, 5); osc(b, 0, 2.9, {f: 87, e: dec(4.5), fm: {r: 1.414, i: [6, .2]}, g: .6}); return b; },
    grid() { const b = buf(1); deep(b, 0, [160, 46], .6, 1, 4); click(b, 0, 380, .4); return b; },
    strain() { const b = buf(.62); tone(b, .62, [82, 140], [400, 1300], swell(.7)); return b; },
    brk() { const b = buf(.9); deep(b, 0, [220, 52], .4, 1, 4); osc(b, 0, .5, {f: [760, 190], e: dec(6), fm: {r: 1.41, i: [3, .3]}, g: .5}); return b; },
    creep() { const b = buf(.5); osc(b, 0, .45, {f: [150, 128], e: dec(5), fm: {r: 1.41, i: [3, .4]}}); return b; },
    arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [48, 92], am: [7, 17], forms: [[260, 950]], k: 2.5, air: 0, shake: .01}); return b; },
    deny() { const b = buf(.14); deep(b, 0, [190, 100], .12); return b; },
    beat(l) { const b = buf(.55); beat(b, l); return b; },
    bed() { const b = buf(6.6); osc(b, 0, 6.6, {f: 60, type: 'saw', e: () => 1}); osc(b, 0, 6.6, {f: 60.4, type: 'saw', e: () => 1}); filt(b, 'lp', 360); return loop(b); },
    burn() { const b = buf(1.2); deep(b, 0, [240, 40], .6, 1.2, 5); growl(b, 0, 1.2, {f: [90, 380], am: [30, 30], forms: [[600, 2600]], e: hold, k: 5, air: 0, shake: .02}); return b; },
    dead() { return dying(x => beat(x, 1), b => osc(b, 0, 3.6, {f: [220, 30], type: 'saw', e: hump(.03, 1.5), g: .3})); },
    click() { const b = buf(.06); click(b, 0, 900); return b; },
    start() { const b = buf(2); osc(b, 0, .8, {f: [45, 100], type: 'saw', e: swell(1.5), g: .4}); filt(b, 'lp', [200, 1800]); deep(b, .8, [200, 40], .9, 1.1, 4); return b; },
    pause() { const b = buf(.5); tone(b, .5, [150, 60], 900, dec(4)); return b; },
    resume() { const b = buf(.4); tone(b, .4, [60, 150], 900, bell()); return b; },
    best() { const b = buf(1.3); pulse(b, 0, 1.2, 82.4, 4, 1, .02); deep(b, 0, [170, 50], .4, .8); return b; },
    newbest() { const b = buf(2.8); deep(b, 0, [200, 40], .9, 1, 4); [55, 82.4, 110].forEach(f => osc(b, 0, 2.7, {f, e: hump(.02, 4), fm: {r: 1, i: [4, .3]}, g: .5})); return b; },
  };
})();

foundry.simple = (() => {
  const steel = soft(PLATE.slice(0, 5)), clack = soft([[1, 1, .05], [1.51, .6, .035], [2.76, .3, .02]]);
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.2 - .05 * l, .7]]) { deep(b, t, [175, 54], .26, g, 3 + 2 * l); clack(b, t, 140, g * (.2 + .3 * l), 2); } };
  return {
    release() { const b = buf(.12); clack(b, 0, 390); return b; },
    spin() { const b = buf(.3); nz(b, 0, .3, {type: 'lp', f: [500, 750], q: 1.4, e: bell()}); return b; },
    lock() { const b = buf(.5); deep(b, 0, [190, 60], .26); steel(b, 0, 215, .45, .28); return b; },
    join(l) { const b = buf(.7 + .9 * l); steel(b, 0, 147, 1, .6 + .9 * l, .02); steel(b, 0, 98, .3 + .6 * l, .6 + .9 * l, .03); return b; },
    run(l, d) { const b = buf(d); osc(b, 0, d, {f: [62, 185], type: 'saw', e: swell(1.2), shake: .01}); return filt(b, 'lp', [300, 4200], 1); },
    crack() { const b = buf(3.2); deep(b, 0, [230, 38], .9, 1.2, 5); hit(b, 0, 98, PLATE.slice(0, 6), {g: .5, len: 3}); return b; },
    grid() { const b = buf(1.2); deep(b, 0, [180, 48], .5, 1, 4); steel(b, 0, 131, .5, .8); return b; },
    strain() { const b = buf(.62); creak(b, 0, .62, {rate: [22, 60], tones: [290, 640], len: .06, e: swell(.6), wild: .15}); return b; },
    brk() { const b = buf(1); deep(b, 0, [220, 58], .3, .9, 4); hit(b, 0, 440, PLATE.slice(0, 6), {g: .7, len: .6}); return b; },
    creep() { const b = buf(.4); steel(b, 0, 262, 1, .3); return b; },
    arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [55, 110], am: [6, 22], forms: [[340, 1500]], k: 2.5, air: .1, shake: .01}); return b; },
    deny() { const b = buf(.14); deep(b, 0, [180, 90], .12); clack(b, 0, 215, .4, .7); return b; },
    beat(l) { const b = buf(.6); beat(b, l); return b; },
    bed() { const b = buf(6.6); osc(b, 0, 6.6, {f: 49, type: 'saw', e: () => 1}); osc(b, 0, 6.6, {f: 98.3, type: 'saw', e: () => .6}); filt(b, 'lp', 340); return loop(b); },
    burn() { const b = buf(1.2); hit(b, 0, 180, PLATE, {g: .7, len: 1}); growl(b, 0, 1.2, {f: [140, 300], am: [60, 60], forms: [[1100, 3000]], e: hold, k: 5, air: .5, shake: .04}); return b; },
    dead() { return dying(x => beat(x, 1), b => osc(b, 0, 3.8, {f: [180, 24], type: 'saw', e: hump(.03, 1.2), g: .3})); },
    click() { const b = buf(.08); clack(b, 0, 560, 1, .7); return b; },
    start() { const b = buf(2.2); deep(b, 0, [220, 42], .8, 1.1, 5); hit(b, 0, 110, PLATE.slice(0, 6), {g: .5, len: 1.6}); return b; },
    pause() { const b = buf(.5); nz(b, 0, .5, {type: 'lp', f: [2600, 500], e: dec(4)}); return b; },
    resume() { const b = buf(.4); steel(b, 0, 262, 1, .3); return b; },
    best() { const b = buf(1.5); deep(b, 0, [180, 52], .35, .8); steel(b, 0, 165, .7, 1.2); return b; },
    newbest() { const b = buf(3.2); deep(b, 0, [220, 42], .8, 1, 4); hit(b, 0, 98, PLATE.slice(0, 5), {g: .5, len: 2.6}); hit(b, 0, 147, PLATE.slice(0, 5), {g: .4, len: 2.6}); return b; },
  };
})();

biomech.simple = (() => {
  const bone = soft(BONE.slice(0, 4));
  const air = (b, t, d, f, g, e) => nz(b, t, d, {f, q: 1.3, g, e});
  const throat = (b, t, d, f, form, g, e) => growl(b, t, d, {f, am: [15, 19], forms: [form], g, e, k: 2.5, air: .15, shake: .03});
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.21 - .06 * l, .8]]) { deep(b, t, [125, 46], .28, g, 3 + 2 * l); nz(b, t, .09, {type: 'lp', f: 500, g: g * .4, e: dec(5)}); } };
  return {
    release() { const b = buf(.1); bone(b, 0, 480, 1, .8); return b; },
    spin() { const b = buf(.3); air(b, 0, .3, [420, 620], 1, bell()); return b; },
    lock() { const b = buf(.36); bone(b, 0, 275, 1, 1.4); deep(b, 0, [150, 60], .22, .8); return b; },
    join(l) { const d = .6 + .8 * l, b = buf(d); throat(b, 0, d, [66, 58], [330 + 260 * l, 270], 1, hump(.15, 4)); return b; },
    run(l, d) { const b = buf(d); air(b, 0, d, [280, 1900], 1, swell(1.5)); return b; },
    crack() { const b = buf(3); deep(b, 0, [190, 38], .7, 1.1, 5); bone(b, 0, 210, 1.4, 1.8); throat(b, .08, 2.8, [88, 42], [700, 280], .9, hump(.06, 3.5)); return b; },
    grid() { const b = buf(1); bone(b, 0, 230, 1, 1.8); deep(b, 0, [140, 46], .45, 1); return b; },
    strain() { const b = buf(.62); creak(b, 0, .62, {rate: [14, 48], tones: [260, 600], len: .04, e: swell(.5), wild: .3}); return b; },
    brk() { const b = buf(.6); bone(b, 0, 250, 1.4, 2); bone(b, .012, 540, .8); deep(b, 0, [200, 60], .28, .9, 4); return b; },
    creep() { const b = buf(.3); bone(b, 0, 420); bone(b, .11, 300, 1, 1.4); return b; },
    arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [40, 74], am: [10, 24], forms: [[280, 800]], k: 3, air: .15, shake: .04}); return b; },
    deny() { const b = buf(.14); bone(b, 0, 190, 1, 1.2); return filt(b, 'lp', 900); },
    beat(l) { const b = buf(.55); beat(b, l); return b; },
    bed() { const b = buf(6.6); for (const t of [0, 3]) { air(b, t, 1.4, [260, 420], 1, bell(1.5)); air(b, t + 1.5, 1.4, [400, 230], 1, bell(1.5)); } return loop(b); },
    burn() { const b = buf(1.2); bone(b, 0, 230, 1.4, 2); growl(b, 0, 1.2, {f: u => 120 + 260 * Math.sin(Math.min(1, u * 1.3) * 2.4), am: [40, 40], forms: [[900, 2300]], e: hold, k: 5, air: .4, shake: .07}); return b; },
    dead() { return dying(x => beat(x, 1), b => air(b, .2, 3.4, [900, 200], .9, hump(.15, 2))); },
    click() { const b = buf(.06); bone(b, 0, 560); return b; },
    start() { const b = buf(2.4); air(b, 0, .9, [240, 1300], .6, swell(1.4)); deep(b, .9, [170, 40], .8, 1.1, 4); throat(b, .9, 1.4, [70, 44], [480, 260], .5, hump(.08, 4)); return b; },
    pause() { const b = buf(.6); air(b, 0, .6, [800, 260], 1, dec(3)); return b; },
    resume() { const b = buf(.5); air(b, 0, .5, [260, 800], 1, bell()); return b; },
    best() { const b = buf(1.4); bone(b, 0, 260, 1, 1.6); throat(b, .02, 1.3, [60, 50], [520, 300], .8, hump(.08, 4)); return b; },
    newbest() { const b = buf(3); deep(b, 0, [180, 40], .8, 1, 4); throat(b, 0, 2.9, [56, 70], [420, 700], .9, hump(.1, 3)); return b; },
  };
})();

/* Vibration, simpler too: nothing while the light runs, and a few clear beats elsewhere. */
network.simpleBuzz = {join: 25, live: null, crack: [40, 60, 260], brk: 90, creep: [12, 60, 12], arm: [20, 330, 35, 280, 60, 230, 100], burn: 500, start: 200, best: 90};
foundry.simpleBuzz = {join: 35, live: null, crack: 380, brk: 110, creep: 35, arm: [60, 340, 100, 300, 180, 200, 280], burn: 550, start: 280, best: 140};
biomech.simpleBuzz = {lock: 14, join: [22, 60, 34], live: null, crack: [120, 60, 420], brk: [40, 25, 80], creep: [14, 90, 20], arm: [70, 110, 90, 330, 90, 110, 130, 250, 260], burn: 520, start: [120, 90, 260], best: [60, 90, 160]};
