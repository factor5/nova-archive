/* PROTOTYPE. Foundry: heavy steel, clamps, hydraulics, electric arc, a long hall echo. */
const foundry = (() => {
  const clang = (b, t, f, g = 1, len = 1) => { hit(b, t, f * rr(.985, 1.015), PLATE, {g: g * .6, len}); nz(b, t, .03, {type: 'hp', f: 2000, g: g * .7, e: dec(6)}); };
  const zap = (b, t, d, g) => nz(b, t, d, {type: 'hp', f: 1800, g, rough: 1, rate: 160, e: dec(3)});
  const buzz = (b, t, d, f, g, e) => { osc(b, t, d, {f, type: 'saw', g, e}); osc(b, t, d, {f: u => fn(f)(u) * 2.003, type: 'sq', g: g * .4, e}); };
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.2 - .05 * l, .7]]) { thump(b, t, {f: [175, 52], d: .26, g, k: 3 + 2 * l, click: .7}); clang(b, t, 128, g * (.12 + .4 * l), .35 + .3 * l); } };
  return {
    id: 'foundry', name: 'Foundry', voice: 'Heavy steel, clamps, hydraulics, electric arc, a long hall echo', turn: [.175, .3, .15],
    room: {d: 2.6, dark: [4500, 500], pre: .02, echoes: [[.029, .7], [.061, .6], [.112, .45], [.19, .3]]}, wet: .3,
    make: {
      release() { const b = buf(.3); clang(b, 0, rr(400, 460), .6, .1); clang(b, .03, 610, .4, .08); nz(b, .03, .25, {type: 'hp', f: [3500, 1800], g: .5, e: dec(4)}); return b; },
      spin() { const b = buf(.32); osc(b, 0, .32, {f: [68, 98], type: 'saw', e: bell(.6), g: .6}); filt(b, 'lp', 900, 1.5); for (let i = 0; i < 9; i++) hit(b, i * .034, 1150 * rr(.95, 1.05), BAR, {g: .2, len: .035}); return b; },
      lock() { const b = buf(.75); thump(b, 0, {f: [200, 58], d: .24, g: 1, k: 4, click: 1}); clang(b, 0, rr(205, 235), .8, .4); clang(b, .058, rr(320, 350), .45, .22); hit(b, .058, 900, BAR, {g: .25, len: .12}); return b; },
      join(l) { const d = .55 + .8 * l, b = buf(d); thump(b, 0, {f: [170, 50], g: .5 + .6 * l, d: .3, k: 3}); buzz(b, 0, d, 100, .35 + .3 * l, dec(4)); clang(b, 0, 147, .4 + .6 * l, .5 + .9 * l); if (l > .4) clang(b, .02, 98, .7 * l, 1.2 * l); zap(b, 0, .12 + .35 * l, .3 + .3 * l); return drive(b, 1.4 + l); },
      run(l, d) { const b = buf(d); buzz(b, 0, d, [62, 190], .6, swell(1)); filt(b, 'lp', [500, 7000], 1.3); osc(b, 0, d, {f: [210, 1150], type: 'saw', e: swell(3), g: .3}); grains(0, d, [10, 60], (t, u) => zap(b, t, .03, .25 + .6 * u)); creak(b, 0, d, {rate: [9, 34], tones: [310, 730], g: .3, e: swell(1.5)}); return drive(b, 2.2); },
      crack() { const b = buf(3.4); thump(b, 0, {f: [250, 34], d: 1.1, g: 1.5, k: 6, click: 1.5}); hit(b, 0, 98, PLATE, {g: .6, len: 3}); hit(b, .006, 143, PLATE, {g: .5, len: 2.2}); hit(b, 0, 331, BAR, {g: .35, len: 1.5}); nz(b, 0, .8, {type: 'lp', f: [8000, 250], g: 1.2, e: dec(6)}); zap(b, 0, .5, .6); grains(.35, 1.6, [14, 4], (t, u) => clang(b, t, rr(380, 1300), .3 * (1 - u), .2)); return drive(b, 2); },
      grid() { const b = buf(1.8); for (let i = 0; i < 11; i++) clang(b, i * .055, rr(700, 900), .16 + .015 * i, .07); nz(b, 0, .6, {f: [300, 700], q: 2, g: .5, e: swell(1)}); thump(b, .66, {f: [190, 45], d: .5, g: 1.1, k: 4, click: 1}); clang(b, .66, 131, .9, .9); return b; },
      strain() { const b = buf(.62); creak(b, 0, .62, {rate: [26, 85], tones: [285, 660, 1480], len: .045, e: swell(.5)}); nz(b, 0, .62, {type: 'hp', f: 2500, g: .12, e: swell(1)}); return drive(b, 2); },
      brk() { const b = buf(1.6); thump(b, 0, {f: [240, 55], d: .35, g: 1, k: 5, click: 1.4}); clang(b, 0, 470, 1.1, .7); clang(b, .012, 262, .8, .9); grains(.02, .6, [80, 10], (t, u) => hit(b, t, rr(2800, 6500), BAR, {g: .3 * (1 - u), len: .1})); clang(b, .38, 640, .35, .25); clang(b, .55, 700, .2, .2); return drive(b, 1.8); },
      creep() { const b = buf(.7); grains(0, .4, [30, 60], t => hit(b, t, rr(2500, 5000), BAR, {g: .15, len: .03})); clang(b, .4, 250, .8, .2); thump(b, .4, {f: [150, 60], d: .2, g: .6}); return b; },
      arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [52, 104], am: [16, 52], forms: [[320, 900], [1100, 2600]], k: 4, air: .3}); osc(b, 0, 1.5, {f: [190, 860], e: swell(2), g: .22, fm: {r: 1.51, i: 2}}); return drive(b, 1.5); },
      deny() { const b = buf(.18); thump(b, 0, {f: [180, 85], d: .13, k: 3, click: 1}); hit(b, 0, 215, PLATE, {g: .4, len: .06}); return filt(b, 'lp', 1500); },
      beat(l) { const b = buf(.8); beat(b, l); return b; },
      bed() { const b = buf(6.6); osc(b, 0, 6.6, {f: 49, type: 'saw', e: () => 1, shake: .004}); osc(b, 0, 6.6, {f: 98.4, type: 'saw', e: () => 1, g: .6}); filt(b, 'lp', u => 380 + 160 * Math.sin(u * TAU * 5), 1.2); nz(b, 0, 6.6, {type: 'lp', f: 500, g: .5, rough: .6, rate: 6, e: () => 1}); creak(b, 1, 1.6, {rate: [7, 16], tones: [140, 330], len: .12, g: .3}); creak(b, 4, 1.2, {rate: [14, 6], tones: [120, 290], len: .14, g: .3}); return loop(b); },
      burn() { const b = buf(1.3); thump(b, 0, {f: [280, 40], d: .7, g: 1.6, k: 6, click: 2}); growl(b, 0, 1.3, {f: [130, 330], am: [55, 120], forms: [[900, 2400], [2100, 4300]], e: u => .7 + .3 * u, k: 8, air: .7, shake: .1}); osc(b, 0, 1.3, {f: u => 1150 - 350 * Math.sin(u * 5), type: 'saw', e: () => 1, g: .3, shake: .12}); clang(b, 0, 180, 1, 1); clang(b, .45, 240, .9, .8); zap(b, .05, 1.2, .8); return drive(b, 3); },
      dead() { return dying(beat, b => { osc(b, 0, 3.8, {f: [420, 24], type: 'saw', e: hump(.02, 1.2), g: .3}); osc(b, 0, 3.8, {f: [105, 20], type: 'sq', e: hump(.02, 1), g: .3}); creak(b, 1.6, 2, {rate: [22, 4], tones: [170, 390], len: .12, g: .35}); }); },
      click() { const b = buf(.1); hit(b, 0, 640, BAR, {len: .05}); nz(b, 0, .02, {type: 'hp', f: 2500, g: .4}); return b; },
      start() { const b = buf(2.4); clang(b, 0, 300, .7, .3); osc(b, .1, 1, {f: [38, 100], type: 'saw', e: swell(1.2), g: .6}); filt(b, 'lp', [600, 3000]); thump(b, 1.1, {f: [220, 40], d: .8, g: 1.3, k: 5, click: 1.2}); clang(b, 1.1, 110, 1, 1.2); zap(b, 1.1, .4, .5); return b; },
      pause() { const b = buf(.7); clang(b, 0, 240, .6, .25); nz(b, .05, .6, {type: 'hp', f: [4000, 1200], g: .5, e: dec(4)}); return b; },
      resume() { const b = buf(.6); osc(b, 0, .4, {f: [45, 110], type: 'saw', e: swell(1), g: .5}); filt(b, 'lp', 1200); clang(b, .36, 270, .8, .25); return b; },
      best() { const b = buf(1.7); [0, .2, .4].forEach((t, i) => { clang(b, t, 165, .5 + .3 * i, .5 + .4 * i); thump(b, t, {f: [180, 50], g: .5 + .3 * i, k: 3}); }); zap(b, .4, .3, .3); return b; },
      newbest() { const b = buf(3.4); buzz(b, 0, .85, [50, 150], .5, swell(2)); filt(b, 'lp', [400, 5000]); thump(b, .85, {f: [240, 38], d: 1, g: 1.4, k: 5, click: 1.3}); [98, 147, 196].forEach(f => hit(b, .85, f, PLATE, {g: .5, len: 2.4})); clang(b, 1.25, 294, .5, 1); zap(b, .85, .6, .4); return drive(b, 1.6); },
    },
    buzz: {lock: 14, join: 35, live: [20, 40, 25, 35, 30, 30, 40, 25, 60, 20, 120], crack: 380, brk: [90, 40, 30], creep: [10, 20, 10, 20, 10, 250, 35], arm: [30, 90, 40, 80, 50, 70, 70, 60, 90, 45, 120, 30, 260], beat: l => [45 + 45 * l, 100, 30 + 35 * l], burn: [500, 20, 250], dead: [120, 830, 100, 1100, 80, 370, 40, 1460, 220], start: [40, 1060, 280], best: [45, 155, 60, 140, 140]},
  };
})();
