/* PROTOTYPE, round 3: the other seven themes, simple from the start (the rules are in simple.js and README 9.1). Each theme has one
   signature that no other uses, so it can be named with closed eyes. The turn is a click and a thunk, so there is no spin. */
const muffle = (b, f, q = .7) => filt(b, 'lp', f, q);
/* The end's vibration follows dying(): beats at these moments (ms), each theme with its own weights. */
const deadBuzz = w => { const at = [0, 950, 2150, 2600, 4100], out = []; at.forEach((t, i) => { out.push(w[i]); if (i < 4) out.push(at[i + 1] - t - w[i]); }); return out; };

/* NEON CITY. Signature: the steady mains buzz of high voltage. Glass tubes are thin and high; thunder only for the largest moments. */
const neon = (() => {
  const TUBE = [[1, 1, .09], [2.71, .6, .06], [5.15, .35, .035]], tube = soft(TUBE);
  const volt = (b, t, d, g, e, lp = 3200, f = 120) => { const x = buf(d); osc(x, 0, d, {f, type: 'sq', e: () => 1}); osc(x, 0, d, {f: u => fn(f)(u) * 2.005, type: 'saw', e: () => .7}); filt(x, 'hp', 420, .8); filt(x, 'lp', lp, 1.5); put(b, x, t, g, e); };
  const thunder = (b, t, d, g) => nz(b, t, d, {type: 'lp', f: u => 130 + 3200 * Math.exp(-u * 11), q: .8, g, rough: .8, rate: 14, e: dec(4)});
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.19 - .05 * l, .7]]) { deep(b, t, [160, 52], .26, g, 3 + 2 * l); volt(b, t, .13, g * (.12 + .12 * l), bell(.6), 1800); } };
  return {id: 'neon', name: 'Neon city', voice: 'Buzzing high voltage, glass tubes, thunder far over the city', turn: [.2, .25, .175],
    room: {d: 2.8, dark: [5200, 500], pre: .05}, wet: .28,
    buzz: {lock: 10, join: [10, 25, 10, 25, 30], live: null, crack: [25, 40, 25, 40, 280], brk: [15, 25, 80], creep: [10, 30, 10, 30, 10], arm: [15, 330, 25, 290, 40, 240, 60, 170, 110], beat: l => [30 + 30 * l, 105, 20 + 28 * l], burn: [60, 20, 60, 20, 460], dead: deadBuzz([80, 60, 50, 25, 170]), start: [20, 60, 20, 60, 220], best: [20, 40, 90]},
    simple: {
      release() { const b = buf(.12); tube(b, 0, 1850); return b; },
      lock() { const b = buf(.36); deep(b, 0, [180, 62], .26); volt(b, 0, .2, .75, dec(2.5), 3000); return b; },
      join(l) { const d = .5 + .7 * l, b = buf(d); volt(b, 0, d, 1, hump(.06, 3), 1500 + 2600 * l); return b; },
      run(l, d) { const b = buf(d); volt(b, 0, d, 1, swell(1.3), [700, 6500]); return b; },
      crack() { const b = buf(3.2); deep(b, 0, [220, 38], .9, 1.1, 5); thunder(b, 0, 3.1, 2.2); return b; },
      grid() { const b = buf(1); deep(b, 0, [170, 48], .5, 1, 4); volt(b, 0, .9, .3, hump(.04, 4), 2200); return b; },
      strain() { const b = buf(.62); volt(b, 0, .62, 1, swell(.6), [900, 5200], [120, 176]); return b; },
      brk() { const b = buf(.9); hit(b, 0, 1250, [[1, 1, .5], [1.53, .8, .4], [2.41, .7, .3], [3.67, .5, .2], [5.2, .4, .12]], {g: .8}); nz(b, 0, .12, {type: 'hp', f: 2200, g: .8, e: dec(5)}); deep(b, 0, [200, 60], .28, .7, 4); return b; },
      creep() { const b = buf(.4); volt(b, 0, .36, 1, dec(3), [3800, 500]); return b; },
      arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [60, 120], am: [8, 26], forms: [[700, 2600]], k: 3, air: 0, shake: .005}); return b; },
      deny() { const b = buf(.14); deep(b, 0, [190, 95], .12); volt(b, 0, .09, .3, dec(3), 1200); return b; },
      beat(l) { const b = buf(.55); beat(b, l); return b; },
      bed() { const b = buf(6.6); volt(b, 0, 6.6, 1, () => 1, 1100); return loop(b); },
      burn() { const b = buf(1.2); deep(b, 0, [240, 50], .4, .8, 5); volt(b, 0, 1.2, 1.6, hold, [7000, 4200], [120, 240]); nz(b, 0, 1.2, {type: 'hp', f: 2600, g: .6, rough: 1, rate: 120, e: hold}); return drive(b, 2.5); },
      dead() { return dying(x => beat(x, 1), b => volt(b, 0, 3.6, .5, hump(.03, 1.4), 3000, [120, 38])); },
      click() { const b = buf(.08); tube(b, 0, 2300); return b; },
      start() { const b = buf(2.2); volt(b, 0, .8, .5, swell(1.4), [600, 4200]); deep(b, .8, [200, 42], .7, 1, 4); thunder(b, .8, 1.4, 1.1); return b; },
      pause() { const b = buf(.4); volt(b, 0, .36, 1, dec(4), [2600, 500], [120, 62]); return b; },
      resume() { const b = buf(.4); volt(b, 0, .36, 1, bell(), [500, 2600], [62, 120]); return b; },
      best() { const b = buf(1.3); deep(b, 0, [170, 52], .35, .7); volt(b, 0, 1.2, .5, hump(.05, 3), 3600, 180); return b; },
      newbest() { const b = buf(2.8); deep(b, 0, [200, 42], .8, 1, 4); volt(b, 0, 2.7, .5, hump(.05, 3), [2000, 4200], 120); volt(b, 0, 2.7, .35, hump(.05, 3), [2000, 4200], 180); return b; },
    }};
})();

/* BLACK GLASS. Signature: pure tones and nothing else, no noise at all: struck or stroked glass, and a bass that drops away under it. */
const glass = (() => {
  const RING = [[1, 1, 1], [2.32, .28, .55], [4.25, .1, .25]], ring = (b, t, f, g = 1, len = 1, s = .004) => hit(b, t, f, RING, {g, len, soft: s});
  const stroke = (b, t, d, f, g, e) => { osc(b, t, d, {f, g, e}); osc(b, t, d, {f: u => fn(f)(u) * 1.004, g: g * .8, e}); osc(b, t, d, {f: u => fn(f)(u) * 2.32, g: g * .14, e}); };
  const drop = (b, t, f, d, g = 1) => { const x = buf(d); osc(x, 0, d, {f, e: dec(3.2)}); put(b, drive(x, 1.6), t, g); };
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.2 - .05 * l, .7]]) { drop(b, t, [230, 62], .28, g); ring(b, t, 262, g * (.12 + .15 * l), .22); } };
  return {id: 'glass', name: 'Black glass', voice: 'Almost silent; deep, pure glass tones and a sub-bass drop', turn: [.125, .36, .14],
    room: {d: 4.6, dark: [3000, 700], pre: .04}, wet: .3,
    buzz: {lock: 8, join: 15, live: null, crack: 600, brk: 60, creep: 15, arm: [15, 440, 25, 420, 40, 380, 180], beat: l => [22 + 30 * l, 130, 14 + 24 * l], burn: 700, dead: deadBuzz([60, 50, 40, 20, 260]), start: 350, best: 120},
    simple: {
      release() { const b = buf(.14); ring(b, 0, 1050, 1, .12, .002); return b; },
      lock() { const b = buf(.42); drop(b, 0, [210, 64], .3); ring(b, 0, 523, 1.3, .4); return b; },
      join(l) { const d = .7 + .9 * l, b = buf(d); stroke(b, 0, d, 294, 1, hump(.12, 4)); if (l) stroke(b, 0, d, 147, 1.6 * l, hump(.12, 4)); return b; },
      run(l, d) { const b = buf(d); stroke(b, 0, d, [196, 392], 1, swell(1.6)); return b; },
      crack() { const b = buf(3.4); drop(b, 0, [420, 34], 2.4, 1.5); ring(b, 0, 311, .95, 3.2, .01); return b; },
      grid() { const b = buf(1.5); ring(b, 0, 220, 1, 1.4, .01); return b; },
      strain() { const b = buf(.62); osc(b, 0, .62, {f: [880, 1180], g: 1, e: swell(.7)}); osc(b, 0, .62, {f: [894, 1240], g: .8, e: swell(.7)}); return b; },
      brk() { const b = buf(1.2); ring(b, 0, 830, 1, 1, .0008); ring(b, 0, 1174, .7, .8, .0008); drop(b, 0, [260, 50], .45, .9); return b; },
      creep() { const b = buf(.7); ring(b, 0, 587, 1, .6); ring(b, 0, 622, .8, .6); return b; },
      arm() { const b = buf(1.5); let p = 0; osc(b, 0, 1.5, {f: [98, 208], e: swell(1.3), fm: {r: .5, i: [.8, 3]}}); for (let i = 0; i < b.length; i++) { p += (7 + 14 * i / b.length) / SR; b[i] *= .5 + .5 * Math.sin(TAU * p); } return b; },
      deny() { const b = buf(.16); osc(b, 0, .15, {f: [240, 150], e: dec(6)}); return b; },
      beat(l) { const b = buf(.6); beat(b, l); return b; },
      bed() { const b = buf(6.6); stroke(b, 0, 6.6, 233, .6, () => 1); stroke(b, 0, 6.6, 247, .5, () => 1); return loop(b); },
      burn() { const b = buf(1.2); for (const f of [523, 554, 1175, 1245]) osc(b, 0, 1.2, {f: [f, f * 1.12], e: hold, fm: {r: 1.006, i: [.4, 2.5]}}); drop(b, 0, [300, 40], 1, 2.5); return drive(b, 2.2); },
      dead() { return dying(x => beat(x, 1), b => stroke(b, 0, 3.8, [330, 70], .5, hump(.05, 1.3))); },
      click() { const b = buf(.1); ring(b, 0, 1318, 1, .08, .002); return b; },
      start() { const b = buf(2.4); ring(b, 0, 294, .7, 2.2, .01); drop(b, 0, [300, 40], 1.6, 1.2); return b; },
      pause() { const b = buf(.7); ring(b, 0, 392, 1, .6); return b; },
      resume() { const b = buf(.7); ring(b, 0, 523, 1, .6); return b; },
      best() { const b = buf(1.7); ring(b, 0, 440, 1, 1.6, .008); drop(b, 0, [200, 55], .5, .7); return b; },
      newbest() { const b = buf(3.2); ring(b, 0, 220, .8, 3, .01); ring(b, 0, 330, .7, 3, .01); drop(b, 0, [260, 42], 1.4, 1); return b; },
    }};
})();

/* SYNAPSE. Signature: everything is heard from inside a skull, dull, and swells up only to stop dead, the reverse of a struck sound.
   After the hardest blows the ears ring. */
const synapse = (() => {
  const press = (b, t, d, f, g, e) => { const x = buf(d); osc(x, 0, d, {f, type: 'saw', e: () => 1, shake: .015}); osc(x, 0, d, {f: u => fn(f)(u) * 1.5, type: 'saw', e: () => .5, shake: .015}); muffle(x, 520, 1.6); put(b, x, t, g, e); };
  const snap = (b, t, g = 1, f = 230) => { const x = buf(.05); nz(x, 0, .012, {type: 'lp', f: 3000, e: dec(5)}); hit(x, 0, f, [[1, .6, .03]]); muffle(x, f * 1.5, 1.4); put(b, x, t, g); };
  const ears = (b, t, d, g) => osc(b, t, d, {f: 3150, g, e: hump(.15, 3)});
  const up = p => u => Math.pow(u, p) * Math.min(1, (1 - u) * 60);
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.22 - .06 * l, .75]]) deep(b, t, [135, 58], .3, g, 2.5 + 2 * l); muffle(b, 480 + 260 * l, 1.2); };
  return {id: 'synapse', name: 'Synapse', voice: 'Muffled, inside a skull; nerve snaps, swelling pressure', turn: [.165, .31, .15],
    room: {d: .5, dark: [700, 250], pre: .002}, wet: .4,
    buzz: {lock: 9, join: [8, 35, 14, 35, 26], live: null, crack: [20, 50, 35, 40, 340], brk: [12, 30, 70], creep: [8, 40, 22], arm: [12, 260, 22, 230, 36, 190, 55, 140, 80, 90, 120], beat: l => [40 + 45 * l, 125, 28 + 36 * l], burn: [30, 20, 60, 20, 420], dead: deadBuzz([110, 85, 65, 35, 230]), start: [20, 90, 50, 70, 190], best: [15, 40, 30, 40, 70]},
    simple: {
      release() { const b = buf(.08); snap(b, 0); return b; },
      lock() { const b = buf(.34); deep(b, 0, [150, 84], .28, 1, 2); muffle(b, 340, 1.1); return b; },
      join(l) { const d = .42 + .4 * l, b = buf(d + .06); press(b, 0, d, [98, 124], 1, up(1.5)); snap(b, d - .01, .25 + .3 * l); return b; },
      run(l, d) { const b = buf(d); press(b, 0, d, [66, 178], 1, up(1.6)); return b; },
      crack() { const b = buf(3.2); const x = buf(1.2); deep(x, 0, [170, 44], 1.1, 1, 5); muffle(x, 620, 1.2); put(b, x, 0, 1); ears(b, .05, 3.1, .13); return b; },
      grid() { const b = buf(.9); press(b, 0, .5, [82, 110], .8, up(2)); const x = buf(.4); deep(x, 0, [150, 56], .38, 1, 3); muffle(x, 560, 1.2); put(b, x, .49); return b; },
      strain() { const b = buf(.62); press(b, 0, .62, [130, 232], 1, up(.7)); return b; },
      brk() { const b = buf(.8); const x = buf(.4); deep(x, 0, [210, 70], .35, 1, 5); muffle(x, 900, 1.3); put(b, x, 0); snap(b, 0, 1.4, 900); ears(b, 0, .8, .07); return b; },
      creep() { const b = buf(.36); press(b, 0, .3, [165, 139], 1, up(1)); snap(b, .29, .5); return b; },
      arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [52, 104], am: [5, 13], forms: [[240, 560]], k: 2.5, air: 0, shake: .03}); return muffle(b, 760, 1.4); },
      deny() { const b = buf(.14); deep(b, 0, [160, 100], .12, 1, 2.5); return muffle(b, 480, 1); },
      beat(l) { const b = buf(.6); beat(b, l); return b; },
      bed() { const b = buf(6.6); press(b, 0, 6.6, 73, 1, u => .7 + .3 * Math.sin(TAU * 4.4 * u)); return loop(b); },
      burn() { const b = buf(1.2); for (const f of [2790, 3150, 3420]) osc(b, 0, 1.2, {f, g: .3, e: hold}); growl(b, 0, 1.2, {f: [110, 300], am: [18, 34], forms: [[500, 1100]], e: hold, k: 6, air: 0, shake: .05}); return b; },
      dead() { return dying(x => beat(x, 1), b => { press(b, 0, 2.4, [150, 60], .5, hump(.05, 2)); ears(b, .3, 3.6, .12); }); },
      click() { const b = buf(.06); snap(b, 0, 1, 820); return b; },
      start() { const b = buf(2); press(b, 0, 1, [58, 132], .9, up(1.7)); const x = buf(.9); deep(x, 0, [170, 48], .85, 1.2, 4); muffle(x, 640, 1.2); put(b, x, .99); return b; },
      pause() { const b = buf(.45); press(b, 0, .42, [139, 82], 1, dec(4)); return b; },
      resume() { const b = buf(.42); press(b, 0, .4, [82, 139], 1, up(1.2)); return b; },
      best() { const b = buf(1.2); press(b, 0, .55, [98, 147], .9, up(1.4)); const x = buf(.6); deep(x, 0, [160, 58], .5, 1, 3); muffle(x, 640, 1.2); put(b, x, .54); return b; },
      newbest() { const b = buf(2.6); press(b, 0, 1.3, [73, 147], .9, up(1.6)); const x = buf(1.2); deep(x, 0, [180, 50], 1.1, 1.2, 4); muffle(x, 680, 1.2); put(b, x, 1.29); ears(b, 1.3, 1.3, .05); return b; },
    }};
})();

/* COOLANT. Signature: hollow pipes (only the odd overtones, like a closed tube) that waver under water, and ice that cracks with the
   falling chirp of a frozen lake. */
const coolant = (() => {
  const TUBE = [[1, 1, .3], [3.02, .9, .22], [5.07, .6, .14], [7.1, .3, .09]], pipe = soft(TUBE);
  const groan = (b, t, d, f, g, e, w = 5) => { const F = fn(f); for (const [r, a] of [[1, 1], [3, .95], [5, .6], [7, .25]]) osc(b, t, d, {f: u => F(u) * r * (1 + .035 * Math.sin(TAU * w * u * d / 2 + Math.sin(TAU * u * 1.3))), g: g * a, e}); };
  const ice = (b, t, g = 1, hi = 5200, lo = 330, d = .22) => osc(b, t, d, {f: u => lo + (hi - lo) * Math.exp(-u * 11), g, e: dec(4)});
  const bubble = (b, t, d, f, g = 1) => osc(b, t, d, {f, g, e: bell(.7)});
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.21 - .06 * l, .75]]) { deep(b, t, [140, 50], .3, g, 3 + 2 * l); pipe(b, t, 124, g * (.16 + .2 * l), .8); } };
  return {id: 'coolant', name: 'Coolant', voice: 'Pressure under water, groaning pipes, cracking ice', turn: [.19, .26, .175],
    room: {d: 2.4, dark: [1500, 260], pre: .015}, wet: .4,
    buzz: {lock: 12, join: [40, 50, 25], live: null, crack: [240, 90, 140, 90, 70], brk: [20, 40, 100], creep: [25, 50, 12], arm: [40, 260, 60, 230, 90, 190, 130, 130, 240], beat: l => [45 + 40 * l, 115, 30 + 34 * l], burn: [300, 40, 260], dead: deadBuzz([110, 90, 70, 40, 220]), start: [80, 60, 220], best: [50, 60, 100]},
    simple: {
      release() { const b = buf(.2); pipe(b, 0, 311, 1, .6); return b; },
      lock() { const b = buf(.42); deep(b, 0, [165, 58], .28); pipe(b, 0, 247, 1.1, 1.25); return b; },
      join(l) { const d = .6 + .8 * l, b = buf(d); groan(b, 0, d, [104, 92 - 14 * l], 1, hump(.14, 3.5)); return b; },
      run(l, d) { const b = buf(d); groan(b, 0, d, [70, 196], 1, swell(1.3), 7); return b; },
      crack() { const b = buf(3.2); ice(b, 0, .9, 6500, 180, .5); deep(b, 0, [200, 36], 1, 1.1, 5); groan(b, .1, 2.9, [98, 58], .45, hump(.08, 3)); return b; },
      grid() { const b = buf(1.1); deep(b, 0, [150, 46], .5, 1, 4); pipe(b, 0, 196, 1.3, 3); return b; },
      strain() { const b = buf(.62); groan(b, 0, .62, [165, 262], 1, swell(.6), 14); return b; },
      brk() { const b = buf(.8); ice(b, 0, 1.2, 7000, 260, .45); deep(b, 0, [200, 58], .3, .8, 4); return b; },
      creep() { const b = buf(.35); ice(b, 0, 1, 3800, 420, .3); return b; },
      arm() { const b = buf(1.5); const x = buf(1.5); let p = 0; groan(x, 0, 1.5, [62, 124], 1, swell(1.3), 9); for (let i = 0; i < x.length; i++) { p += (6 + 14 * i / x.length) / SR; x[i] *= .35 + .65 * Math.pow(.5 + .5 * Math.sin(TAU * p), 1.5); } put(b, drive(x, 3), 0); return b; },
      deny() { const b = buf(.16); deep(b, 0, [170, 95], .12); pipe(b, 0, 139, .5, .4); return b; },
      beat(l) { const b = buf(.6); beat(b, l); return b; },
      bed() { const b = buf(6.6); groan(b, 0, 6.6, 73, 1, u => .75 + .25 * Math.sin(TAU * 2.2 * u), 1.5); return muffle(loop(b), 700); },
      burn() { const b = buf(1.2); ice(b, 0, 1, 7500, 300, .4); growl(b, 0, 1.2, {f: [150, 330], am: [26, 44], forms: [[450, 1500]], e: hold, k: 5, air: 0, shake: .04}); groan(b, 0, 1.2, [150, 330], .4, hold, 20); return b; },
      dead() { return dying(x => beat(x, 1), b => groan(b, 0, 3.8, [147, 40], .5, hump(.05, 1.4), 3)); },
      click() { const b = buf(.08); pipe(b, 0, 740, 1, .16); return b; },
      start() { const b = buf(2.3); groan(b, 0, .9, [62, 131], .6, swell(1.4)); deep(b, .9, [180, 40], .9, 1.1, 4); pipe(b, .9, 110, .5, 4); return b; },
      pause() { const b = buf(.5); bubble(b, 0, .4, [420, 170]); return b; },
      resume() { const b = buf(.45); bubble(b, 0, .36, [170, 420]); return b; },
      best() { const b = buf(1.4); deep(b, 0, [160, 50], .35, .8); groan(b, 0, 1.3, [110, 123], .7, hump(.06, 3)); return b; },
      newbest() { const b = buf(3); deep(b, 0, [190, 40], .9, 1, 4); groan(b, 0, 2.9, [82, 98], .55, hump(.05, 2.6)); groan(b, 0, 2.9, [123, 147], .35, hump(.05, 2.6)); return b; },
    }};
})();

/* PLAGUE. Signature: wings and legs: an unsteady insect whine that slides about, a rasp of fast dry pulses, and something wet. */
const plague = (() => {
  /* many flies as one body: whines that wander, each on its own */
  const swarm = (b, t, d, f, g, e, n = 4) => { const F = fn(f), x = buf(d); for (let i = 0; i < n; i++) { const a = rr(.86, 1.16), w = rr(2, 5), p = rnd() * TAU; osc(x, 0, d, {f: u => F(u) * a * (1 + .09 * Math.sin(p + w * u * d * 4)), type: 'saw', e: u => .6 + .4 * Math.sin(p + 3 * w * u * d * 2), shake: .03}); } filt(x, 'bp', u => 1500 + 500 * Math.sin(9 * u), .9); put(b, x, t, g, e); };
  const rasp = (b, t, d, rate, g, e, f = 3600) => { const x = buf(d), R = fn(rate); let p = 0; nz(x, 0, d, {f, q: 3.5, e: () => 1}); for (let i = 0; i < x.length; i++) { p += R(i / x.length) / SR; x[i] *= Math.exp(-6 * (p % 1)); } put(b, x, t, g, e); };
  const squelch = (b, t, d, f, g = 1) => { nz(b, t, d, {f: u => f[0] + (f[1] - f[0]) * Math.sin(Math.PI * Math.min(1, u * 1.2)), q: 5, g, e: dec(3)}); };
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.18 - .05 * l, .75]]) { deep(b, t, [140, 54], .24, g, 3 + 2 * l); squelch(b, t, .16, [320, 900], g * (.8 + l)); } };
  return {id: 'plague', name: 'Plague', voice: 'Wet, swarming, skittering, insect-like', turn: [.165, .31, .15],
    room: {d: 1.1, dark: [3200, 600], pre: .006}, wet: .24,
    buzz: {lock: [6, 14, 6], join: [8, 16, 8, 16, 8, 16, 8], live: null, crack: [12, 16, 12, 16, 12, 16, 260], brk: [10, 12, 10, 12, 60], creep: [6, 18, 6, 18, 6], arm: [8, 180, 8, 40, 10, 170, 10, 34, 14, 150, 14, 26, 20, 120, 20, 20, 160], beat: l => [24 + 26 * l, 90, 18 + 24 * l], burn: [15, 10, 15, 10, 15, 10, 15, 10, 420], dead: deadBuzz([70, 55, 45, 25, 150]), start: [8, 16, 8, 16, 8, 60, 200], best: [8, 16, 8, 16, 70]},
    simple: {
      release() { const b = buf(.1); squelch(b, 0, .06, [1500, 2600]); hit(b, 0, 1300, [[1, .25, .015]]); return b; },
      lock() { const b = buf(.36); deep(b, 0, [155, 62], .24); squelch(b, 0, .24, [420, 1700], 3); return b; },
      join(l) { const d = .5 + .7 * l, b = buf(d); swarm(b, 0, d, [170, 205], 1, bell(.8), 3 + Math.round(3 * l)); return b; },
      run(l, d) { const b = buf(d); swarm(b, 0, d, [130, 370], 1, swell(1.3), 6); return b; },
      crack() { const b = buf(3); deep(b, 0, [180, 42], .7, 1.1, 5); squelch(b, 0, .6, [250, 1700], 2.6); swarm(b, .1, 2.8, [310, 170], .55, hump(.08, 3), 7); return b; },
      grid() { const b = buf(1); deep(b, 0, [150, 50], .45, 1, 4); squelch(b, 0, .5, [300, 1500], 3.2); return b; },
      strain() { const b = buf(.62); rasp(b, 0, .62, [28, 95], 1, swell(.5)); return b; },
      brk() { const b = buf(.7); nz(b, 0, .16, {f: [3200, 900], q: 1, g: 1.6, rough: 1, rate: 160, e: dec(3)}); squelch(b, .02, .5, [300, 1600], 2); deep(b, 0, [200, 62], .28, .8, 4); return b; },
      creep() { const b = buf(.4); rasp(b, 0, .36, 58, 1, bell(.5)); return b; },
      arm() { const b = buf(1.5); swarm(b, 0, 1.5, [95, 235], .9, swell(1.3), 5); growl(b, 0, 1.5, {f: [70, 140], am: [22, 46], forms: [[600, 1900]], k: 3, air: .1, shake: .06, g: .5}); return b; },
      deny() { const b = buf(.14); deep(b, 0, [180, 95], .12); squelch(b, 0, .08, [420, 700], .8); return b; },
      beat(l) { const b = buf(.55); beat(b, l); return b; },
      bed() { const b = buf(6.6); swarm(b, 0, 6.6, 150, 1, u => .6 + .4 * Math.sin(TAU * 2.2 * u), 4); return loop(b); },
      burn() { const b = buf(1.2); squelch(b, 0, .4, [400, 2400], 2.5); swarm(b, 0, 1.2, [260, 520], 1.4, hold, 9); rasp(b, 0, 1.2, [90, 130], .8, hold, 2800); return drive(b, 2.5); },
      dead() { return dying(x => beat(x, 1), b => swarm(b, 0, 3.6, [240, 70], .5, hump(.05, 1.6), 6)); },
      click() { const b = buf(.06); squelch(b, 0, .045, [2000, 3000]); hit(b, 0, 1700, [[1, .25, .012]]); return b; },
      start() { const b = buf(2.1); swarm(b, 0, .9, [120, 290], .6, swell(1.4), 6); deep(b, .9, [180, 44], .7, 1.1, 4); squelch(b, .9, .6, [260, 1500], 2); return b; },
      pause() { const b = buf(.45); swarm(b, 0, .42, [230, 110], 1, dec(3), 3); return b; },
      resume() { const b = buf(.4); swarm(b, 0, .38, [110, 230], 1, bell(), 3); return b; },
      best() { const b = buf(1.3); deep(b, 0, [160, 54], .35, .8); swarm(b, 0, 1.2, [200, 250], .7, hump(.08, 3), 5); return b; },
      newbest() { const b = buf(2.7); deep(b, 0, [180, 44], .8, 1, 4); swarm(b, 0, 2.6, [150, 270], .7, hump(.1, 2.4), 8); return b; },
    }};
})();

/* HOLLOW. Signature: stone that grinds on stone, dry and gritty, and one drop of water in a very deep cave. */
const hollow = (() => {
  const STONE = [[1, 1, .075], [1.42, .8, .06], [2.13, .6, .04], [3.3, .3, .025]], stone = soft(STONE, .001);
  const grind = (b, t, d, g, e, f = 420, rate = [34, 34]) => { const x = buf(d), R = fn(rate); let left = 0, a = 0, to = 0; nz(x, 0, d, {f, q: .8, e: () => 1}); for (let i = 0; i < x.length; i++) { if (left-- <= 0) { to = .1 + Math.pow(rnd(), 2) * 1.6; left = SR / R(i / x.length) * rr(.4, 1.6); } a += (to - a) * .006; x[i] *= a; } put(b, x, t, g, e); };
  const drip = (b, t, f = 1150, g = 1) => { osc(b, t, .09, {f: [f * .72, f * 1.25], g, e: dec(5)}); hit(b, t + .004, f, [[1, .3, .12]], {g}); };
  const root = (b, t, d, rate, g, e) => creak(b, t, d, {rate, tones: [430, 1010], len: .022, g, e, wild: .75});
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.22 - .06 * l, .75]]) { deep(b, t, [130, 44], .3, g, 3 + 2 * l); grind(b, t, .13, g * (.6 + .6 * l), dec(4), 340); } };
  return {id: 'hollow', name: 'Hollow', voice: 'Grinding stone, tearing roots, drips in a deep cave', turn: [.175, .28, .17],
    room: {d: 5.4, dark: [2400, 320], pre: .06}, wet: .42,
    buzz: {lock: 16, join: 50, live: null, crack: [90, 30, 130, 30, 320], brk: [30, 20, 30, 20, 90], creep: [18, 24, 18], arm: [50, 240, 70, 210, 100, 170, 140, 120, 300], beat: l => [50 + 45 * l, 130, 35 + 38 * l], burn: [90, 15, 90, 15, 440], dead: deadBuzz([130, 100, 80, 40, 260]), start: [60, 30, 90, 30, 250], best: [40, 30, 140]},
    simple: {
      release() { const b = buf(.14); stone(b, 0, 760, .5, .6); grind(b, 0, .07, 2, dec(3), 1500, 200); return b; },
      lock() { const b = buf(.4); deep(b, 0, [150, 50], .3); stone(b, 0, 205, .8, 1.6); grind(b, 0, .22, 3, dec(3), 900, 90); return b; },
      join(l) { const d = .5 + .7 * l, b = buf(d); grind(b, 0, d, 1, hump(.08, 3), 520 - 170 * l, [40, 26]); return b; },
      run(l, d) { const b = buf(d); grind(b, 0, d, 1, swell(1.2), [240, 900], [16, 60]); return b; },
      crack() { const b = buf(3.3); deep(b, 0, [190, 34], 1.1, 1.2, 5); grind(b, .02, 3.2, 1.6, hump(.03, 4), [620, 150], [44, 10]); return b; },
      grid() { const b = buf(1.1); grind(b, 0, .5, .8, swell(1.2), 420, 30); deep(b, .48, [150, 44], .5, 1, 4); stone(b, .48, 185, .6, 2); return b; },
      strain() { const b = buf(.62); root(b, 0, .62, [24, 90], 1, swell(.5)); return b; },
      brk() { const b = buf(.8); root(b, 0, .42, [240, 60], 2.2, dec(2)); stone(b, 0, 240, .9, 2); deep(b, 0, [190, 52], .35, 1, 4); return b; },
      creep() { const b = buf(.36); root(b, 0, .32, [60, 130], 1, bell(.6)); return b; },
      arm() { const b = buf(1.5); grind(b, 0, 1.5, 1.1, swell(1.3), [280, 700], [12, 40]); growl(b, 0, 1.5, {f: [36, 70], am: [9, 20], forms: [[260, 620]], k: 3, air: .2, shake: .08, g: .5}); return b; },
      deny() { const b = buf(.14); stone(b, 0, 160, 1, 1.2); deep(b, 0, [150, 85], .12, .5); return b; },
      beat(l) { const b = buf(.6); beat(b, l); return b; },
      bed() { const b = buf(6.6); nz(b, 0, 6.6, {f: u => 240 + 60 * Math.sin(TAU * 2.2 * u), q: 3, e: () => 1}); drip(b, 1.2, 980, .5); drip(b, 4.3, 1240, .4); return loop(b); },
      burn() { const b = buf(1.2); deep(b, 0, [230, 40], .7, 1, 5); grind(b, 0, 1.2, 2, hold, [500, 1600], 70); root(b, 0, 1.2, [120, 160], .6, hold); return drive(b, 3); },
      dead() { return dying(x => beat(x, 1), b => grind(b, 0, 3.6, 1.2, hump(.04, 1.6), [700, 150], [40, 8])); },
      click() { const b = buf(.08); stone(b, 0, 820, 1, .6); return b; },
      start() { const b = buf(2.4); grind(b, 0, 1, .9, swell(1.3), [260, 700], [18, 50]); deep(b, 1, [180, 36], 1, 1.2, 5); stone(b, 1, 170, .8, 2.5); return b; },
      pause() { const b = buf(.3); drip(b, 0, 860); return b; },
      resume() { const b = buf(.3); drip(b, 0, 1240); return b; },
      best() { const b = buf(1.2); deep(b, 0, [160, 46], .4, .9); stone(b, 0, 220, .8, 2); grind(b, 0, 1.1, .6, hump(.05, 4), 480); return b; },
      newbest() { const b = buf(2.8); deep(b, 0, [190, 36], 1, 1.1, 5); grind(b, 0, 2.7, .9, hump(.04, 3), [300, 640], [16, 44]); return b; },
    }};
})();

/* STATION. Signature: compressed air, bright and clean, that is shut off at once, then no echo at all: outside there is nothing.
   Under it the airlock's dull thud, and the long low groan of the hull. */
const station = (() => {
  const HATCH = [[1, 1, .09], [1.34, .7, .07], [2.2, .4, .04]], hatch = soft(HATCH, .001);
  const jet = (b, t, d, g, e, f = 4200) => nz(b, t, d, {type: 'hp', f, q: .6, g, e});
  const gate = u => Math.min(1, u * 14) * Math.min(1, (1 - u) * 22);   // a valve opens and shuts
  const hull = (b, t, d, f, g, e) => { const x = buf(d); osc(x, 0, d, {f, type: 'saw', e: () => 1, shake: .012}); filt(x, 'bp', u => 330 + 170 * Math.sin(u * 5), 3); put(b, x, t, g, e); };
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.2 - .05 * l, .7]]) { deep(b, t, [145, 50], .24, g, 3 + 2 * l); jet(b, t + .02, .07, g * (.1 + .12 * l), gate); } };
  return {id: 'station', name: 'Station', voice: 'Hull groans, airlock thuds, jets, then the dead quiet of space', turn: [.17, .285, .17],
    room: {d: .35, dark: [1800, 500], pre: .004}, wet: .22,
    buzz: {lock: 13, join: [30, 80, 10], live: null, crack: [320, 220, 50], brk: [70, 60, 12], creep: [22, 60, 8], arm: [30, 300, 45, 270, 70, 220, 100, 150, 220], beat: l => [40 + 38 * l, 110, 24 + 30 * l], burn: 600, dead: deadBuzz([100, 80, 60, 30, 200]), start: [120, 160, 180], best: [30, 90, 110]},
    simple: {
      release() { const b = buf(.1); jet(b, 0, .045, .5, dec(3)); hatch(b, 0, 700, .4, .3); return b; },
      lock() { const b = buf(.36); deep(b, 0, [155, 52], .26); hatch(b, 0, 235, .7); jet(b, .03, .12, .16, gate); return b; },
      join(l) { const d = .32 + .5 * l, b = buf(d + .05); deep(b, 0, [150, 54], .25, .5 + .5 * l); jet(b, .03, d, .55, gate, 3600 - 1200 * l); return b; },
      run(l, d) { const b = buf(d); jet(b, 0, d, 1, swell(1.4), [5200, 900]); return b; },
      crack() { const b = buf(3); deep(b, 0, [200, 34], .8, 1.2, 5); nz(b, 0, .95, {type: 'bp', f: [5200, 900], q: .7, g: 2, e: dec(2.2)}); hull(b, 1, 1.9, [62, 47], .22, bell(1)); return b; },
      grid() { const b = buf(.9); deep(b, 0, [150, 44], .45, 1, 4); hatch(b, 0, 180, .7, 1.8); jet(b, .06, .4, .22, gate); return b; },
      strain() { const b = buf(.62); hull(b, 0, .62, [88, 150], 1, swell(.6)); return b; },
      brk() { const b = buf(.7); hatch(b, 0, 300, 1, 1.8); deep(b, 0, [200, 56], .3, .9, 4); jet(b, 0, .42, 1, gate, 2600); return b; },
      creep() { const b = buf(.45); hull(b, 0, .42, [131, 104], 1, dec(3)); return b; },
      arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [44, 88], am: [4, 12], forms: [[240, 520]], k: 2.5, air: 0, shake: .01}); jet(b, 0, 1.5, .3, swell(1.4), 3000); return b; },
      deny() { const b = buf(.14); hatch(b, 0, 165, 1, 1.2); deep(b, 0, [160, 90], .12, .6); return b; },
      beat(l) { const b = buf(.55); beat(b, l); return b; },
      bed() { const b = buf(6.6); hull(b, 0, 6.6, u => 52 + 3 * Math.sin(TAU * 2.2 * u), 1, u => .7 + .3 * Math.sin(TAU * 1.1 * u)); return loop(b); },
      burn() { const b = buf(1.2); deep(b, 0, [240, 40], .7, 1.2, 5); jet(b, 0, 1.2, 1.4, hold, [700, 3800]); hull(b, 0, 1.2, [120, 260], 1.2, hold); return drive(b, 2.4); },
      dead() { return dying(x => beat(x, 1), b => jet(b, 0, 2.6, .5, hump(.02, 2.2), [900, 4800])); },
      click() { const b = buf(.06); hatch(b, 0, 880, 1, .35); return b; },
      start() { const b = buf(2.1); jet(b, 0, .75, .5, gate, 3400); deep(b, .85, [190, 38], .9, 1.2, 5); hatch(b, .85, 170, .8, 2); return b; },
      pause() { const b = buf(.4); jet(b, 0, .3, 1, dec(4), [1800, 5200]); return b; },
      resume() { const b = buf(.36); jet(b, 0, .28, 1, gate, [5200, 1800]); return b; },
      best() { const b = buf(1.1); deep(b, 0, [165, 50], .35, .9); jet(b, .05, .35, .35, gate); hull(b, .05, 1, [73, 82], .7, hump(.1, 3)); return b; },
      newbest() { const b = buf(2.6); deep(b, 0, [190, 38], .9, 1.1, 5); hull(b, 0, 2.5, [55, 82], .9, hump(.08, 2.6)); jet(b, .05, .9, .3, gate); return b; },
    }};
})();
