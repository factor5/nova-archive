/* PROTOTYPE. Biomech: cracking bone, stretched tendons, a huge slow breath. */
const biomech = (() => {
  const knock = (b, t, f, g = 1) => { hit(b, t, f * rr(.94, 1.06), BONE, {g}); nz(b, t, .012, {type: 'bp', f: f * 5, q: 1, g: g * .6}); };
  const snap = (b, t, f, g = 1) => { knock(b, t, f, g); for (let i = 1; i < 4; i++) knock(b, t + i * rr(.004, .013), f * rr(1.1, 2.4), g * rr(.3, .8)); };
  const breath = (b, t, d, f, g, e) => { nz(b, t, d, {f, q: 1.6, g, e, rough: .35, rate: 30}); nz(b, t, d, {f: u => fn(f)(u) * 2.7, q: 3, g: g * .4, e, rough: .5, rate: 24}); };
  const wet = (b, t, d, g, f = [420, 900]) => nz(b, t, d, {f, q: 4, g, rough: 1, rate: 70, e: bell(.7)});
  const beat = (b, l) => { for (const [t, g] of [[0, 1], [.21 - .06 * l, .8]]) { thump(b, t, {f: [120, 44], d: .28, g, k: 3 + 2.5 * l, click: .15}); nz(b, t, .11, {type: 'lp', f: [900 + 900 * l, 200], g: g * (.5 + .4 * l), e: dec(5)}); wet(b, t + .02, .09, g * .25); } };
  const roar = (b, t, d, f, g, e) => growl(b, t, d, {f, am: [19, 27], forms: [[620, 280], [1250, 780]], g, e, k: 5, shake: .09, air: .4});
  return {
    id: 'biomech', name: 'Biomech', voice: 'Cracking bone, stretched tendons, a huge slow breath', turn: [.165, .325, .135],
    room: {d: 1.7, dark: [2600, 350], pre: .008, echoes: [[.019, .6], [.037, .5], [.07, .3]]}, wet: .26,
    make: {
      release() { const b = buf(.26); creak(b, 0, .2, {rate: [70, 150], tones: [370, 890], len: .02, e: bell(.6)}); wet(b, .02, .2, .5); return b; },
      spin() { const b = buf(.34); wet(b, 0, .33, 1, u => 380 + 520 * Math.sin(u * 3.1)); creak(b, .03, .28, {rate: [90, 50], tones: [240, 560], len: .025, g: .5}); return b; },
      lock() { const b = buf(.6); snap(b, 0, rr(270, 330), 1); thump(b, .005, {f: [150, 60], d: .2, g: .9, k: 3, click: .1}); breath(b, .06, .5, [900, 380], .35, dec(3)); return b; },
      join(l) { const d = .5 + .9 * l, b = buf(d), n = 1 + Math.round(4 * l); for (let i = 0; i < n; i++) snap(b, i * .045, 330 - 30 * i, .5 + .5 * i / n); thump(b, 0, {f: [130, 48], g: .5 + .6 * l, d: .3, k: 3}); roar(b, .02, d - .05, [62, 52], .15 + .5 * l, hump(.2, 4)); return b; },
      run(l, d) { const b = buf(d); breath(b, 0, d, [260, 2100], 1.3, swell(1.4)); growl(b, 0, d, {f: [40, 105], am: [14, 34], forms: [[260, 800], [800, 1700]], g: .8, e: swell(1.6), k: 4}); grains(0, d, [6, 36], (t, u) => snap(b, t, 260 + 260 * u, .35 + .5 * u)); return drive(b, 1.6); },
      crack() { const b = buf(3.1); thump(b, 0, {f: [190, 34], d: .9, g: 1.4, k: 5, click: .8}); grains(0, .35, [150, 40], (t, u) => snap(b, t, rr(190, 620), 1 - .5 * u)); nz(b, .02, .5, {f: [2600, 400], q: 1.2, g: 1.1, rough: 1, rate: 110, e: dec(4)}); roar(b, .12, 2.7, [108, 41], 1.1, hump(.08, 3)); breath(b, .5, 2.4, [1100, 260], .8, hump(.1, 3)); return drive(b, 1.6); },
      grid() { const b = buf(1.9); breath(b, 0, 1.15, [280, 950], .9, bell(1.4)); [.95, 1.04, 1.1, 1.14].forEach((t, i) => snap(b, t, 360 - 40 * i, .4 + .2 * i)); thump(b, 1.14, {f: [140, 46], d: .4, g: 1, k: 3}); return b; },
      strain() { const b = buf(.62); creak(b, 0, .62, {rate: [16, 80], tones: [230, 520, 1130], len: .035, e: swell(.5), wild: .6}); osc(b, 0, .62, {f: [92, 158], type: 'saw', e: swell(1), g: .15, shake: .05}); return b; },
      brk() { const b = buf(1.3); snap(b, 0, 240, 1.6); snap(b, .035, 410, 1.4); thump(b, 0, {f: [210, 60], d: .3, g: 1, k: 5, click: 1}); grains(.05, .5, [60, 12], (t, u) => knock(b, t, rr(500, 1500), .5 * (1 - u))); hit(b, .03, 92, [[1, .5, .6], [2, .4, .5], [3, .35, .4], [4, .25, .3], [5, .2, .2]], {bend: .25}); wet(b, .05, .4, .6); return drive(b, 1.6); },
      creep() { const b = buf(.7); [0, .06, .13, .24].forEach((t, i) => knock(b, t, 520 - 80 * i, .5 + .17 * i)); wet(b, .22, .4, .5, [700, 280]); return b; },
      arm() { const b = buf(1.5); growl(b, 0, 1.5, {f: [38, 76], am: [13, 30], forms: [[290, 620], [780, 1500]], k: 6, shake: .1, air: .35}); return b; },
      deny() { const b = buf(.16); knock(b, 0, 210, 1); thump(b, 0, {f: [150, 80], d: .12, k: 3, click: .1}); return filt(b, 'lp', 1000); },
      beat(l) { const b = buf(.6); beat(b, l); return b; },
      bed() { const b = buf(7); for (const t of [0, 3.2]) { breath(b, t, 1.5, [260, 520], .9, bell(1.5)); breath(b, t + 1.65, 1.5, [480, 210], .9, bell(1.3)); } osc(b, 0, 7, {f: 43, type: 'saw', e: () => .5, shake: .02}); filt(b, 'lp', 1100); return loop(b); },
      burn() { const b = buf(1.35); thump(b, 0, {f: [240, 42], d: .6, g: 1.4, k: 6, click: 1}); growl(b, 0, 1.35, {f: u => 130 + 330 * Math.sin(Math.min(1, u * 1.4) * 2.6), am: [38, 74], forms: [[900, 1900], [2300, 3400]], e: u => .8 + .2 * u, k: 8, shake: .16, air: .6}); grains(0, 1.2, [50, 25], t => snap(b, t, rr(200, 800), .8)); nz(b, .05, 1.3, {f: [900, 3000], q: 1, g: .9, rough: 1, rate: 120, e: () => 1}); return drive(b, 2.6); },
      dead() { return dying(beat, b => { roar(b, .1, 1.7, [70, 38], .5, hump(.15, 2)); breath(b, 1.3, 2.7, [900, 180], 1, hump(.12, 2.5)); }); },
      click() { const b = buf(.08); knock(b, 0, 560); return b; },
      start() { const b = buf(2.6); breath(b, 0, 1.2, [220, 1500], 1, swell(1.3)); [.9, 1, 1.07, 1.12].forEach((t, i) => snap(b, t, 400 - 50 * i, .4 + .2 * i)); thump(b, 1.2, {f: [170, 36], d: .9, g: 1.3, k: 5}); roar(b, 1.2, 1.4, [72, 40], .8, hump(.08, 3)); return b; },
      pause() { const b = buf(.8); knock(b, 0, 300, .6); breath(b, .03, .7, [800, 250], .7, dec(3)); return b; },
      resume() { const b = buf(.7); breath(b, 0, .5, [250, 900], .7, swell(1)); snap(b, .5, 340, .7); return b; },
      best() { const b = buf(1.7); [0, .18, .36].forEach((t, i) => { snap(b, t, 350 - 50 * i, .6 + .3 * i); thump(b, t, {f: [140, 46], g: .5 + .3 * i, k: 3}); }); roar(b, .36, 1.3, [58, 44], .7, hump(.1, 3)); return b; },
      newbest() { const b = buf(3.4); breath(b, 0, .9, [220, 1700], .9, swell(1.5)); grains(.85, .3, 70, t => snap(b, t, rr(200, 500), .8)); thump(b, .9, {f: [180, 34], d: 1, g: 1.4, k: 5}); roar(b, .9, 2.4, [55, 72], 1, hump(.15, 2.5)); roar(b, .95, 2.3, [82, 108], .5, hump(.2, 2.5)); return drive(b, 1.4); },
    },
    buzz: {lock: [12, 14, 10], join: [22, 60, 34], live: [30, 90, 40, 70, 50, 50, 60, 30, 90], crack: [140, 40, 40, 25, 420], brk: [30, 12, 25, 12, 70], creep: [10, 50, 12, 60, 14, 90, 25], arm: [60, 130, 80, 110, 100, 90, 130, 60, 200, 30, 300], beat: l => [55 + 45 * l, 120, 70 + 45 * l], burn: [180, 15, 90, 15, 60, 15, 480], dead: [110, 840, 120, 1080, 90, 360, 50, 1450, 300], start: [120, 80, 160, 60, 260], best: [35, 145, 50, 130, 160]},
  };
})();
