/* Icebreaker: how a theme's sounds are made (README 9.2). Each sound is worked out as samples, a mono Float32Array at SR a second, so
   nothing here knows Web Audio or the page, and Node tests it. A voice (network.js) puts its sounds together from the parts below; a
   part adds itself to a buffer b from t seconds on, and a pitch or an envelope is a function of u, how far the part has come (0 to 1). */
import {SOUND} from '../tuning.js';

export const SR = 44100;
export const TAU = Math.PI * 2;
/* Every voice's shard is pulled in for so long (s) before it is caught: sounds.js brings the catch to where the light takes it. */
export const PULL = .5;

/* The kit's own dice, set afresh for every sound, so a sound always comes out the same. */
let dice = 1;
const reseed = n => { dice = (n * 2654435761) >>> 0 || 1; };
const rnd = () => { dice = (dice + 0x6D2B79F5) >>> 0; let t = dice; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const between = (a, b) => a + (b - a) * rnd();

export const buf = seconds => new Float32Array(Math.ceil(seconds * SR));
export const curve = v => typeof v === 'function' ? v : Array.isArray(v) ? u => v[0] * Math.pow(v[1] / v[0], u) : () => v;   // [from, to] glides

/* ---- envelopes ---- */
export const flat = () => 1;
export const fall = k => u => Math.min(1, u * 200) * Math.exp(-k * u) * Math.min(1, (1 - u) * 20);
export const swell = p => u => Math.pow(u, p) * Math.min(1, (1 - u) * 40);
export const bell = (p = 1) => u => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), p);
export const hump = (a, k) => u => Math.min(1, u / a) * (u > a ? Math.exp(-k * (u - a)) : 1) * Math.min(1, (1 - u) * 12);
export const hold = u => Math.min(1, u * 12) * Math.min(1, (1 - u) * 12);

/* ---- parts ---- */
/* A struck body rings out: parts are [ratio to f, loudness, seconds to fall by 60 dB]. */
export function hit(b, t, f, parts, {g = 1, len = 1, soft = .0008} = {}) {
  const from = Math.floor(t * SR);
  for (const [r, a, d] of parts) {
    const T = d * len, n = Math.min(b.length - from, Math.floor(T * SR)), k = 6.9 / (T * SR), w = TAU * f * r / SR;
    if (w > 2.8 || n <= 0) continue;
    let ph = rnd() * .6;
    for (let i = 0; i < n; i++) { b[from + i] += g * a * Math.min(1, i / (soft * SR + 1)) * Math.exp(-k * i) * Math.sin(ph); ph += w; }
  }
}
export const PLATE = [[1, 1, 1], [1.51, .8, .85], [2.09, .7, .7], [2.76, .6, .6], [3.44, .5, .45], [4.37, .4, .36], [5.61, .3, .25], [7.2, .22, .18], [9.4, .15, .12]];
export const BONE = [[1, 1, .09], [2.35, .8, .06], [3.9, .6, .04], [6.1, .4, .025], [9.3, .25, .015]];
/* A body of one material, struck softly and never twice quite the same. */
export const body = parts => (b, t, f, g = 1, len = 1, soft = .002) => hit(b, t, f * between(.98, 1.02), parts, {g, len, soft});

/* A sawtooth at q of its way round, dt further with every sample; its jump is rounded off, or it would whistle. */
const ramp = (q, dt) => 2 * q - 1 - (q < dt ? (q /= dt, q + q - q * q - 1) : q > 1 - dt ? (q = (q - 1) / dt, q * q + q + q + 1) : 0);
/* A steady tone: a sine, a sawtooth (saw), a square wave (square), or a sine bent by another (fm: {r: its ratio to f, i: how far it bends}). */
export function osc(b, t, d, {f, g = 1, e = fall(5), saw = false, square = false, fm, shake = 0} = {}) {
  const F = curve(f), I = fm && curve(fm.i), from = Math.floor(t * SR), N = Math.floor(d * SR), n = Math.min(b.length - from, N);
  let ph = 0, mp = 0, now = 0, en = 0, ix = 0, jit = 0;
  for (let i = 0; i < n; i++) {
    if (i % 32 === 0) { const u = i / N; jit += (rnd() - .5) * shake - jit * .05; now = F(u) * (1 + jit); en = e(u); if (fm) ix = I(u); }
    ph += now / SR;
    let x;
    if (fm) { mp += now * fm.r / SR; x = Math.sin(TAU * ph + ix * Math.sin(TAU * mp)); }
    else if (!saw && !square) x = Math.sin(TAU * ph);
    else {
      const q = ph - Math.floor(ph), dt = now / SR;
      x = ramp(q, dt);
      if (square) x -= ramp((q + .5) % 1, dt);
    }
    b[from + i] += g * en * x;
  }
}
/* Filters a whole buffer in place: lp, hp or bp; f and q may glide. */
export function filt(b, type, f, q = .7) {
  const F = curve(f), Q = curve(q);
  let a = 0, c = 0, G = 0, k = 1, d = 1;
  for (let i = 0; i < b.length; i++) {
    if (i % 16 === 0) { const u = i / b.length; G = Math.tan(Math.PI * Math.min(18000, F(u)) / SR); k = 1 / Q(u); d = 1 / (1 + G * (G + k)); }
    const h = (b[i] - (G + k) * a - c) * d, bp = G * h + a, lp = G * bp + c;
    a = G * h + bp; c = G * bp + lp;
    b[i] = type === 'lp' ? lp : type === 'hp' ? h : bp * k;
  }
  return b;
}
/* Adds a part made on its own (x) to a buffer. */
export function put(b, x, t, g = 1, e) {
  const from = Math.floor(t * SR), n = Math.min(x.length, b.length - from);
  let en = 1;
  for (let i = 0; i < n; i++) { if (e && i % 16 === 0) en = e(i / x.length); b[from + i] += x[i] * g * en; }
}
/* Filtered noise: air, steam, a rush. rough: how far a flutter breaks it up (0 to 1), rate times a second. */
export function noise(b, t, d, {type = 'bp', f = 1000, q = 1, g = 1, e = fall(5), rough = 0, rate = 40} = {}) {
  const x = buf(d), every = Math.floor(SR / rate);
  let now = 1, to = 1;
  for (let i = 0; i < x.length; i++) {
    if (rough && i % every === 0) to = 1 - rough * rnd();
    now += (to - now) * .01; x[i] = (rnd() * 2 - 1) * now;
  }
  filt(x, type, f, q); put(b, x, t, g, e);
}
/* Harder and rougher, never above 1. */
export function drive(b, k) {
  let top = 0;
  for (const v of b) top = Math.max(top, Math.abs(v));
  const n = Math.tanh(k); top = top || 1;
  for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] / top * k) / n;
  return b;
}
/* Beats a whole buffer in place, rate times a second: shape gives its loudness by how far each beat has come (0 to 1). */
export function throb(b, rate, shape) {
  const R = curve(rate);
  let p = 0;
  for (let i = 0; i < b.length; i++) { p += R(i / b.length) / SR; b[i] *= shape(p % 1); }
  return b;
}
export const flutter = low => p => low + (1 - low) * Math.pow(.5 + .5 * Math.sin(TAU * p), 1.5);   // never quieter than low
/* Something under strain slips and sticks, and rings its own tones each time. */
export function creak(b, t, d, {rate, tones, len, e, wild}) {
  const R = curve(rate);
  let x = 0;
  while (x < d) {
    const u = x / d, a = e(u) * between(.5, 1);
    for (const f of tones) hit(b, t + x, f * between(.985, 1.015), [[1, a, len]], {soft: .0003});
    x += (1 + (rnd() - .5) * 2 * wild) / R(u);
  }
}
/* A deep push: the pitch falls fast from f[0] to f[1]; k gives it harmonics, so a phone's speaker carries it. */
export function deep(b, t, f, d, g = 1, k = 3) {
  const x = buf(d);
  osc(x, 0, d, {f: u => f[1] + (f[0] - f[1]) * Math.exp(-u * 9)});
  noise(x, 0, Math.min(d, .02), {type: 'lp', f: 2500, g: .12, e: fall(4)});
  put(b, drive(x, k), t, g);
}
/* A throat or a machine: a rough sawtooth, fluttering am times a second, through a moving opening (form). */
export function growl(b, t, d, {f, am, form, g = 1, e = swell(1.4), k, shake, air}) {
  const x = buf(d), F = curve(f);
  osc(x, 0, d, {f, saw: true, e: flat, shake}); osc(x, 0, d, {f: u => F(u) * 1.007 / 2, saw: true, e: () => .8, shake});
  if (air) noise(x, 0, d, {type: 'lp', f: 5000, g: air * 3, e: flat});
  throb(x, am, flutter(.45));
  const out = filt(x.slice(), 'bp', form, 2.2);
  put(out, filt(x, 'lp', 220), 0, .5);
  put(b, drive(out, k), t, g, e);
}
/* The poison's end, for every theme: the heart stumbles, everything dulls, one last beat. beat(b): the theme's heart at its heaviest;
   down(b): its own fading voice. */
export function dying(beat, down) {
  const b = buf(5.2);
  down(b);
  for (const [t, g] of [[0, 1], [.95, .9], [2.15, .75], [2.6, .35]]) { const x = buf(.9); beat(x); put(b, drive(x, 1.5), t, g); }
  filt(b, 'lp', u => 5000 * Math.pow(.045, Math.min(1, u * 1.5)) + 60, .8);
  const last = buf(1.1);
  beat(last); filt(last, 'lp', 700); put(b, drive(last, 1.6), 4.1, .9);
  return b;
}
/* A loop without a seam: its end fades into its start. */
export function loop(b, over = .6) {
  const o = Math.floor(over * SR), n = b.length - o, r = b.slice(0, n);
  for (let i = 0; i < o; i++) { const u = i / o; r[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); }
  return r;
}

/* ---- whole sounds ---- */
/* How loud a phone's small speaker plays it: nothing below about 220 Hz, the loudest 60 ms. */
function loudness(b) {
  const x = filt(b.slice(), 'hp', 220), w = Math.floor(.06 * SR);
  let sum = 0, most = 0;
  for (let i = 0; i < x.length; i++) { sum += x[i] * x[i]; if (i >= w) sum -= x[i - w] * x[i - w]; most = Math.max(most, sum); }
  return Math.sqrt(most / w);
}
/* Bring a sound to a loudness; what would go over the top bends softly. abrupt: it stops dead instead of fading out. */
function level(b, want, abrupt) {
  const k = want / (loudness(b) || 1), n = b.length, fade = abrupt ? 60 : Math.min(n, 900);
  for (let i = 0; i < n; i++) { const v = b[i] * k; b[i] = (Math.abs(v) < .6 ? v : Math.sign(v) * (.6 + .38 * Math.tanh((Math.abs(v) - .6) / .38))) * Math.min(1, (n - i) / fade); }
  return b;
}
/* The sounds that come in steps (join and beat grow, the others only differ a little) or in lengths (run); the rest are one sound. */
export const stepsOf = name => name === 'run' ? SOUND.runs.length : SOUND.steps[name] || 1;

/* How loud a sound is, u (0 to 1) of the way from its first step to its last. */
export const loudAt = (name, u) => { const w = SOUND.loud[name]; return Array.isArray(w) ? w[0] + (w[1] - w[0]) * u : w; };

/* One sound of a voice, step n of stepsOf(name). arming: how long black ICE takes to arm, for the growl that lasts as long. */
export function make(voice, name, n, arming) {
  reseed(name.length * 131 + name.charCodeAt(0) * 7 + n * 17 + voice.id.length * 1009 + voice.id.charCodeAt(0));
  const u = Array.isArray(SOUND.loud[name]) ? n / (stepsOf(name) - 1) : 0;
  const b = name === 'run' ? voice.make.run(SOUND.runs[n]) : name === 'arm' ? voice.make.arm(arming) : voice.make[name](u);
  return level(b, loudAt(name, u), name === 'burn' || name === 'run');
}

/* A voice's space, as the two ears hear its echo, at rate samples a second: the browser refuses an echo that is not at the device's own
   rate (48,000 on most phones). d: seconds; dark: how dull it gets; pre: seconds before it answers. */
export function room({d, dark, pre}, rate) {
  return [0, 1].map(ear => {
    reseed(77 + ear);
    const b = buf(d + pre), k = SR / rate;
    noise(b, pre, d, {type: 'lp', f: dark, e: u => Math.exp(-6.2 * u) * Math.min(1, u * 60)});
    let en = 0;
    for (const v of b) en += v * v;
    const g = Math.sqrt(k / en), r = new Float32Array(Math.floor((b.length - 1) / k));
    for (let i = 0; i < r.length; i++) { const x = i * k, j = Math.floor(x); r[i] = (b[j] + (b[j + 1] - b[j]) * (x - j)) * g; }
    return r;
  });
}
