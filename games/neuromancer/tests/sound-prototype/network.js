/* PROTOTYPE. Network: relays and deep data pulses in a huge cold server hall. */
const network = (() => {
  const relay = (b, t, f = 1900, g = 1) => { hit(b, t, f * rr(.96, 1.04), RELAY, {g}); hit(b, t + .004, f * .31, [[1, .7, .03]], {g}); };
  const pulse = (b, t, d, f, i, g = 1) => osc(b, t, d, {f, g, e: dec(5), fm: {r: 1.003, i: [i, .15]}});
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.19 - .05 * l, .75]]) { thump(b, t, {f: [150, 48], d: .3, g, k: 3 + 3 * l}); pulse(b, t, .22, 73, 5 + 7 * l, g * (.3 + .4 * l)); relay(b, t, 900, .12 + .2 * l); } };
  const data = (b, t, d, rate, g) => grains(t, d, rate, (x, u) => osc(b, x, .035, {f: 110 * [2, 3, 4, 5, 7][Math.floor(rnd() * 5)], g: fn(g)(u) * rr(.4, 1), e: dec(4), fm: {r: 2.41, i: 3}}));
  return {
    id: 'network', name: 'Network', voice: 'Relays and deep data pulses in a huge cold server hall', turn: [.15, .295, .18],
    room: {d: 3.4, dark: [7000, 1100], pre: .03, echoes: [[.041, .5], [.083, .35], [.137, .25]]}, wet: .34,
    make: {
      release() { const b = buf(.2); relay(b, 0, rr(2100, 2500)); relay(b, .035, 1500, .7); pulse(b, 0, .16, [180, 90], 2, .5); return b; },
      spin() { const b = buf(.32); for (let i = 0; i < 3; i++) { osc(b, i * .085, .12, {f: [150 + 40 * i, 210 + 50 * i], type: 'saw', e: bell(), g: .5}); relay(b, i * .085, 2600 - 300 * i, .25); } filt(b, 'lp', 2200, 1.2); return b; },
      lock() { const b = buf(.5); relay(b, 0, rr(1300, 1500), .8); relay(b, .022, 1900, .6); relay(b, .05, 950, 1); thump(b, .05, {f: [190, 62], d: .3, g: 1, k: 3}); pulse(b, .05, .32, rr(96, 100), 4, .6); return b; },
      join(l) { const d = .5 + .7 * l, b = buf(d); for (let i = 0; i < 1 + Math.round(4 * l); i++) pulse(b, i * .012, d - .1, 55 * [1, 2, 1.5, 3, 4][i] * (1 + i * .002), 5 + 5 * l, 1 / (1 + i * .5)); thump(b, 0, {f: [160, 50], g: .5 + .5 * l, d: .3}); data(b, .03, .25 + .3 * l, 30, .12 + .2 * l); return drive(b, 1.5 + l); },
      run(l, d) { const b = buf(d); osc(b, 0, d, {f: [55, 118], type: 'saw', e: swell(1.2), g: .7}); osc(b, 0, d, {f: [55.6, 120], type: 'saw', e: swell(1.2), g: .7}); osc(b, 0, d, {f: [220, 940], e: swell(2.5), g: .35, fm: {r: .5, i: 3}}); filt(b, 'lp', [260, 6500], 1.4); data(b, 0, d, [16, 90], li(.1, .6)); nz(b, 0, d, {f: [500, 5000], q: 1.5, g: .5, e: swell(3)}); return drive(b, 2); },
      crack() { const b = buf(3.2); thump(b, 0, {f: [230, 32], d: 1.3, g: 1.3, k: 5, click: 1}); osc(b, 0, 3.1, {f: [87, 82], e: dec(4), fm: {r: 1.414, i: [9, .3]}, g: .8}); osc(b, .02, 2.6, {f: 130.4, e: dec(5), fm: {r: 2.76, i: [6, .2]}, g: .45}); nz(b, 0, .9, {type: 'lp', f: [9000, 300], e: dec(6), g: .9}); grains(.12, 1.9, [55, 5], (t, u) => relay(b, t, rr(900, 2600), .3 * (1 - .7 * u))); return drive(b, 1.8); },
      grid() { const b = buf(1.7); [0, .2, .4, .6].forEach((t, i) => { thump(b, t, {f: [140, 45 + 6 * i], d: .3, g: .5 + .17 * i, k: 3}); relay(b, t, 700 + 90 * i, .5); }); osc(b, .55, 1.1, {f: [60, 61], type: 'saw', e: hump(.15, 4), g: .5}); data(b, .65, .6, 25, .12); filt(b, 'lp', [1600, 5000]); return b; },
      strain() { const b = buf(.62); osc(b, 0, .62, {f: [88, 150], type: 'sq', e: swell(.7), g: .7, shake: .04}); data(b, 0, .6, [20, 70], .3); filt(b, 'bp', [500, 1900], .8); crush(drive(b, 3), 5, 9); return b; },
      brk() { const b = buf(1.5); thump(b, 0, {f: [220, 48], d: .45, g: 1.1, k: 4, click: 1}); for (let i = 0; i < 9; i++) osc(b, i * .032, .3, {f: [1500 / (1 + i * .45), 500 / (1 + i * .45)], g: .4, e: dec(6), fm: {r: 3.13, i: [5, .5]}}); grains(.03, .7, [70, 12], (t, u) => hit(b, t, rr(2200, 6000), BAR, {g: .28 * (1 - u), len: .12})); nz(b, 0, .25, {type: 'hp', f: 1500, g: .7, e: dec(7)}); return drive(b, 1.6); },
      creep() { const b = buf(.7); [0, .09, .22].forEach((t, i) => relay(b, t, 1100 - 230 * i, .6 + .2 * i)); osc(b, .2, .48, {f: [146, 131], e: dec(5), fm: {r: 1.06, i: [5, 1]}, g: .6}); return b; },
      arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [48, 98], am: [18, 46], forms: [[260, 800], [900, 2300]], k: 5}); let on = 1; const st = Math.floor(.032 * SR); for (let i = 0; i < b.length; i++) { if (i % st === 0) on = rnd() < .3 * i / b.length ? .1 : 1; b[i] *= on; } return b; },
      deny() { const b = buf(.16); thump(b, 0, {f: [190, 95], d: .12, k: 3, click: .8}); relay(b, 0, 620, .6); return filt(b, 'lp', 1400); },
      beat(l) { const b = buf(.6); beat(b, l); return b; },
      bed() { const b = buf(6.6); for (const f of [60, 60.5, 120.3, 180.2, 241]) osc(b, 0, 6.6, {f, type: 'saw', e: () => 1, g: 60 / f, shake: .002}); filt(b, 'lp', u => 420 + 220 * Math.sin(u * TAU * 3), 1.5); nz(b, 0, 6.6, {f: 380, q: 2, g: .5, e: () => 1}); return loop(b); },
      burn() { const b = buf(1.35); growl(b, 0, 1.35, {f: [95, 420], am: [30, 90], forms: [[700, 2600], [1500, 4200]], e: u => .5 + .5 * u, k: 8, air: .5}); crush(b, 6, 7); thump(b, 0, {f: [260, 38], d: .8, g: 1.6, k: 6, click: 1}); nz(b, 0, 1.35, {type: 'hp', f: 900, g: .7, rough: 1, rate: 45, e: u => 1 - .3 * u}); const st = Math.floor(.05 * SR); for (let i = st * 12; i < b.length; i++) b[i] = b[st * 12 + (i % st)] * 1.1; return drive(b, 3); },
      dead() { return dying(beat, b => { osc(b, 0, 3.6, {f: [240, 26], type: 'saw', e: hump(.02, 1.5), g: .35}); osc(b, 0, 3.6, {f: [243, 27], type: 'saw', e: hump(.02, 1.5), g: .35}); grains(.1, 2.6, [18, 2], t => relay(b, t, rr(600, 1200), .3)); }); },
      click() { const b = buf(.08); relay(b, 0, 1700); return b; },
      start() { const b = buf(2.2); osc(b, 0, 1.1, {f: [40, 110], type: 'saw', e: swell(1.5), g: .6}); filt(b, 'lp', [300, 3500]); thump(b, 1, {f: [200, 38], d: .9, g: 1.2, k: 4, click: 1}); pulse(b, 1, 1.1, 55, 8, .8); [0, .25, .45, .6, .7, .78, .85].forEach(t => relay(b, t, 1200, .3)); return b; },
      pause() { const b = buf(.7); osc(b, 0, .6, {f: [160, 45], type: 'saw', e: dec(3)}); filt(b, 'lp', [2500, 200]); relay(b, 0, 900, .5); return b; },
      resume() { const b = buf(.6); osc(b, 0, .45, {f: [45, 160], type: 'saw', e: swell(1)}); filt(b, 'lp', [200, 2500]); relay(b, .45, 1300, .7); return b; },
      best() { const b = buf(1.5); [0, .16, .32].forEach((t, i) => { pulse(b, t, 1.1, 82.4, 5 + 3 * i, .6 + .2 * i); thump(b, t, {f: [170, 50], g: .5 + .25 * i}); }); data(b, .35, .8, [50, 10], .2); return b; },
      newbest() { const b = buf(3); osc(b, 0, .8, {f: [55, 110], type: 'saw', e: swell(2), g: .5}); filt(b, 'lp', [300, 4000]); [55, 82.4, 110, 164.8, 220].forEach((f, i) => osc(b, .8, 2.2, {f: f * (1 + .002 * i), e: dec(3.5), fm: {r: 1.002, i: [7, .5]}, g: .5})); thump(b, .8, {f: [220, 40], d: 1, g: 1.2, k: 4}); return drive(b, 1.4); },
    },
    buzz: {lock: 10, join: [12, 30, 12], live: [15, 60, 15, 40, 15, 25, 15, 15, 20, 15, 30], crack: [30, 30, 30, 30, 260], brk: [15, 20, 15, 20, 90], creep: [12, 60, 12, 100, 12], arm: [20, 180, 20, 140, 25, 100, 30, 70, 40, 40, 60, 20, 120], beat: l => [25 + 30 * l, 110, 18 + 25 * l], burn: [40, 20, 40, 20, 40, 20, 420, 30, 60], dead: [90, 860, 70, 1130, 50, 400, 25, 1480, 160], start: [15, 235, 15, 185, 15, 135, 15, 385, 200], best: [30, 130, 40, 120, 90]},
  };
})();
