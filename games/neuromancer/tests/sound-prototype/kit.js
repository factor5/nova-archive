/* PROTOTYPE, never merged. Icebreaker's theme sounds: the synthesis kit. Every sound is worked out as samples (Float32Array, mono)
   and played through the theme's own room (an impulse made here too). No Web Audio in this file, so Node can measure it. */
const SR = 44100, TAU = Math.PI * 2;
let _s = 1;
const reseed = n => { _s = (n * 2654435761) >>> 0 || 1; };
const rnd = () => { _s = (_s + 0x6D2B79F5) >>> 0; let t = _s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * rnd();
const buf = d => new Float32Array(Math.ceil(d * SR));
const ex = (a, b) => u => a * Math.pow(b / a, u);            // exponential glide
const li = (a, b) => u => a + (b - a) * u;
const fn = v => typeof v === 'function' ? v : Array.isArray(v) ? ex(v[0], v[1]) : () => v;
/* envelopes over u = 0..1 */
const dec = k => u => Math.min(1, u * 200) * Math.exp(-k * u) * Math.min(1, (1 - u) * 20);
const swell = p => u => Math.pow(u, p) * Math.min(1, (1 - u) * 40);
const bell = (p = 1) => u => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), p);
const hump = (a, k) => u => Math.min(1, u / a) * (u > a ? Math.exp(-k * (u - a)) : 1) * Math.min(1, (1 - u) * 12);

/* Struck body: decaying sines. parts: [ratio, amp, seconds to fall by 60 dB]. */
function hit(b, t, f, parts, {g = 1, len = 1, bend = 0, soft = .0008} = {}) {
  const s0 = Math.floor(t * SR);
  for (const [r, a, d] of parts) {
    const T = d * len, n = Math.min(b.length - s0, Math.floor(T * SR)), k = 6.9 / (T * SR), w = TAU * f * r / SR;
    if (w > 2.8 || n <= 0) continue;
    let ph = rnd() * .6;
    for (let i = 0; i < n; i++) { b[s0 + i] += g * a * Math.min(1, i / (soft * SR + 1)) * Math.exp(-k * i) * Math.sin(ph); ph += w * (1 + bend * Math.exp(-i / (.03 * SR))); }
  }
}
/* Materials. */
const PLATE = [[1, 1, 1], [1.51, .8, .85], [2.09, .7, .7], [2.76, .6, .6], [3.44, .5, .45], [4.37, .4, .36], [5.61, .3, .25], [7.2, .22, .18], [9.4, .15, .12]];
const BAR = [[1, 1, 1], [2.756, .7, .6], [5.404, .45, .35], [8.933, .25, .2]];
const BONE = [[1, 1, .09], [2.35, .8, .06], [3.9, .6, .04], [6.1, .4, .025], [9.3, .25, .015]];
const RELAY = [[1, 1, .022], [1.73, .8, .018], [2.9, .5, .012]];

/* Oscillator with a pitch curve, an envelope and optional FM: fm = {r: ratio, i: index (curve)}. */
function osc(b, t, d, {f, g = 1, e = dec(5), type = 'sin', fm, shake = 0} = {}) {
  const F = fn(f), I = fm && fn(fm.i), s0 = Math.floor(t * SR), N = Math.floor(d * SR), n = Math.min(b.length - s0, N);
  let ph = 0, mp = 0, fr = 0, en = 0, ix = 0, jit = 0;
  for (let i = 0; i < n; i++) {
    if (i % 32 === 0) { const u = i / N; jit += (rnd() - .5) * shake - jit * .05; fr = F(u) * (1 + jit); en = e(u); if (fm) ix = I(u); }
    ph += fr / SR; let x;
    if (fm) { mp += fr * fm.r / SR; x = Math.sin(TAU * ph + ix * Math.sin(TAU * mp)); }
    else if (type === 'sin') x = Math.sin(TAU * ph);
    else {
      const p = ph - Math.floor(ph), dt = fr / SR;
      const blep = q => q < dt ? (q /= dt, q + q - q * q - 1) : q > 1 - dt ? (q = (q - 1) / dt, q * q + q + q + 1) : 0;
      x = 2 * p - 1 - blep(p);
      if (type === 'sq') { const h = (p + .5) % 1; x -= 2 * h - 1 - blep(h); }
    }
    b[s0 + i] += g * en * x;
  }
}
/* State variable filter over a whole buffer; f and q may be curves. */
function filt(b, type, f, q = .7) {
  const F = fn(f), Q = fn(q); let a = 0, c = 0, G = 0, k = 1, d = 1;
  for (let i = 0; i < b.length; i++) {
    if (i % 16 === 0) { const u = i / b.length; G = Math.tan(Math.PI * Math.min(18000, F(u)) / SR); k = 1 / Q(u); d = 1 / (1 + G * (G + k)); }
    const h = (b[i] - (G + k) * a - c) * d, bp = G * h + a, lp = G * bp + c; a = G * h + bp; c = G * bp + lp;
    b[i] = type === 'lp' ? lp : type === 'hp' ? h : bp * k;
  }
  return b;
}
/* Filtered noise. rough: how much a fast random flutter breaks it up; rate: its speed. */
function nz(b, t, d, {type = 'bp', f = 1000, q = 1, g = 1, e = dec(5), rough = 0, rate = 40} = {}) {
  const x = buf(d); let r = 1, to = 1;
  for (let i = 0; i < x.length; i++) { if (rough && i % Math.floor(SR / rate) === 0) to = 1 - rough * rnd(); r += (to - r) * .01; x[i] = (rnd() * 2 - 1) * r; }
  filt(x, type, f, q); put(b, x, t, g, e);
}
function put(b, x, t, g = 1, e) {
  const s0 = Math.floor(t * SR), n = Math.min(x.length, b.length - s0); let en = 1;
  for (let i = 0; i < n; i++) { if (e && i % 16 === 0) en = e(i / x.length); b[s0 + i] += x[i] * g * en; }
}
const drive = (b, k) => { const n = Math.tanh(k); let p = 0; for (const v of b) p = Math.max(p, Math.abs(v)); p = p || 1; for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] / p * k) / n; return b; };
const sub = (d, make) => { const x = buf(d); make(x); return x; };
/* Coarser samples and fewer steps: broken data. */
const crush = (b, hold, steps) => { let v = 0; for (let i = 0; i < b.length; i++) { if (i % hold === 0) v = Math.round(b[i] * steps) / steps; b[i] = v; } return b; };
/* Many small events: rate(u) a second; each calls make(time, u, i). */
function grains(t, d, rate, make) { const R = fn(rate); let x = 0, i = 0; while (x < d) { make(t + x, x / d, i++); x += (.35 + 1.3 * rnd()) / R(x / d); } }
/* Something under strain slips and sticks: uneven pulses that ring the body's own tones. */
function creak(b, t, d, {rate, tones, len = .05, g = 1, e = bell(.5), wild = .35}) {
  const R = fn(rate); let x = 0;
  while (x < d) { const u = x / d, a = g * e(u) * rr(.5, 1); for (const f of tones) hit(b, t + x, f * rr(.985, 1.015), [[1, a, len]], {soft: .0003}); x += (1 + (rnd() - .5) * 2 * wild) / R(u); }
}
/* A deep blow: pitch falls fast, with harmonics so a phone's speaker carries it. */
function thump(b, t, {f = [170, 50], d = .25, g = 1, k = 2.5, click = .3} = {}) {
  const x = sub(d, x => { osc(x, 0, d, {f: u => f[1] + (f[0] - f[1]) * Math.exp(-u * 9), e: dec(5)}); nz(x, 0, Math.min(d, .02), {type: 'lp', f: 2500, g: click, e: dec(4)}); });
  put(b, drive(x, k), t, g);
}
/* A throat, a blade, a machine: a rough saw through two moving formants. */
function growl(b, t, d, {f = [50, 90], am = [24, 38], forms = [[300, 700], [900, 1500]], g = 1, e = swell(1.4), k = 3, shake = .03, air = .15}) {
  const x = buf(d), A = fn(am); let ph = 0;
  osc(x, 0, d, {f, type: 'saw', e: () => 1, shake}); osc(x, 0, d, {f: u => fn(f)(u) * 1.007 / 2, type: 'saw', e: () => .8, shake});
  if (air) nz(x, 0, d, {type: 'lp', f: 5000, g: air * 3, e: () => 1});
  for (let i = 0; i < x.length; i++) { ph += A(i / x.length) / SR; x[i] *= .45 + .55 * Math.pow(.5 + .5 * Math.sin(TAU * ph), 1.5); }
  const out = buf(d);
  forms.forEach((F, i) => { const y = x.slice(); filt(y, 'bp', F, 2.2); put(out, y, 0, i ? .6 : 1); });
  const low = x.slice(); filt(low, 'lp', 220); put(out, low, 0, .5);
  put(b, drive(out, k), t, g, e);
}
/* The room: a stereo tail. dark: how dull it gets; size: first echoes, in seconds. */
function room({d, dark = [6000, 900], pre = .012, echoes = [], low = 1}) {
  return [0, 1].map(ch => {
    reseed(77 + ch); const b = buf(d + pre);
    nz(b, pre, d, {type: 'lp', f: dark, e: u => Math.exp(-6.2 * u) * Math.min(1, u * 60)});
    if (low < 1) { const x = b.slice(); filt(x, 'lp', 250); for (let i = 0; i < b.length; i++) b[i] -= x[i] * (1 - low); }
    for (const [t, g] of echoes) { const i = Math.floor(t * (ch ? 1.07 : 1) * SR); for (let j = 0; j < 90 && i + j < b.length; j++) b[i + j] += g * (rnd() * 2 - 1) * (1 - j / 90); }
    let en = 0; for (const v of b) en += v * v; en = Math.sqrt(en); for (let i = 0; i < b.length; i++) b[i] /= en; return b;
  });
}
/* As loud as a phone's small speaker plays it: nothing below about 220 Hz, the loudest 60 ms. */
function loud(b) {
  const x = b.slice(); filt(x, 'hp', 220); const w = Math.floor(.06 * SR); let s = 0, m = 0;
  for (let i = 0; i < x.length; i++) { s += x[i] * x[i]; if (i >= w) s -= x[i - w] * x[i - w]; m = Math.max(m, s); }
  return Math.sqrt(m / w);
}
/* Bring a sound to a loudness; peaks above full bend softly instead of clipping. */
function level(b, want, cut) {
  const k = want / (loud(b) || 1), n = b.length, fo = cut ? 60 : Math.min(n, 900);
  for (let i = 0; i < n; i++) { const v = b[i] * k; b[i] = (Math.abs(v) < .6 ? v : Math.sign(v) * (.6 + .38 * Math.tanh((Math.abs(v) - .6) / .38))) * Math.min(1, (n - i) / fo); }
  return b;
}
/* A loop without a seam: the end fades into the start. */
function loop(b, over = .6) { const o = Math.floor(over * SR), n = b.length - o, r = b.slice(0, n); for (let i = 0; i < o; i++) { const u = i / o; r[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); } return r; }

/* How loud each moment is, the same scale in every theme: the turn stays small, the big moments hit. */
const LOUD = {release: .05, spin: .035, lock: .11, join: [.1, .2], run: .2, crack: .36, grid: .17, strain: .13, brk: .3, creep: .1, arm: .22, deny: .09,
  beat: [.13, .3], bed: .035, burn: .42, dead: .26, click: .06, start: .24, pause: .1, resume: .1, best: .2, newbest: .28};

/* Every sound of a theme, by name; n tells variants or steps (lock 0..3, join 0..5, beat 0..9). run takes its seconds. */
const VARIANTS = {release: 3, spin: 3, lock: 5, creep: 2, deny: 2, join: 6, beat: 10};
function make(theme, name, n = 0, d, simple = false) {
  reseed(name.length * 131 + name.charCodeAt(0) * 7 + n * 17 + theme.id.length * 1009 + theme.id.charCodeAt(0));
  const N = VARIANTS[name] || 1, L = N > 1 && Array.isArray(LOUD[name]) ? n / (N - 1) : 0, want = LOUD[name];
  const b = (simple ? theme.simple : theme.make)[name](L, d);
  return level(b, Array.isArray(want) ? want[0] + (want[1] - want[0]) * L * (simple && name === 'beat' ? .4 : 1) : want, name === 'burn' || name === 'run');
}
/* The poison's end, for every theme: the heart stumbles, everything dulls, one last beat. down(b): the theme's own fading voice. */
function dying(beat, down) {
  const b = buf(5.2); down(b);
  [[0, 1], [.95, .9], [2.15, .75], [2.6, .35]].forEach(([t, g]) => { const x = buf(.9); beat(x, 1); put(b, drive(x, 1.5), t, g); });
  filt(b, 'lp', u => 5000 * Math.pow(.045, Math.min(1, u * 1.5)) + 60, .8);
  const last = buf(1.1); beat(last, .6); filt(last, 'lp', 700); put(b, drive(last, 1.6), 4.1, .9);
  return b;
}
